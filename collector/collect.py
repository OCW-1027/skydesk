"""SkyDesk Commercial — 실시간 운항 자동 수집(GitHub Actions용)
공공데이터포털: 인천국제공항공사 운항 현황 상세 조회 · 한국공항공사 실시간 항공기 운항정보(GW)
결과: live.json (PC 수집 스크립트와 같은 모양 {upd, by, src:[{name, ap, io, date, rows, err}]})
인증키는 저장소 Secrets 의 DATA_GO_KR_KEY 로만 받습니다(파일에 쓰지 않음).  © ac-note.com
"""
import json, os, sys, time, urllib.parse, urllib.request, datetime as dt

KEY = os.environ.get('DATA_GO_KR_KEY', '').strip()
CFG = json.load(open(os.path.join(os.path.dirname(__file__), 'config.json'), encoding='utf-8'))
KST = dt.timezone(dt.timedelta(hours=9))
BASE = 'https://apis.data.go.kr'
log = []

def get(path):
    url = BASE + path + '&serviceKey=' + urllib.parse.quote(KEY, safe='')
    last = None
    for i in range(3):   # 일시 오류(503 등)는 잠시 뒤 다시
        try:
            req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'SkyDesk-Live/1.0'})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            last = e; time.sleep(3 * (i + 1))
    raise last

def find_items(o):
    if isinstance(o, list):
        return o if (o and isinstance(o[0], dict)) else None
    if isinstance(o, dict):
        for k in ('response', 'body', 'items', 'item', 'data', 'list'):
            if k in o and o[k] is not None:
                r = find_items(o[k])
                if r is not None: return r
        if any(('flight' in k.lower() or 'fln' in k.lower() or 'flt' in k.lower()) for k in o): return [o]
    return None

def get_all(name, ap, io, date, path, per):
    rows, err, page = [], None, 1
    try:
        while True:
            txt = get(f'{path}&numOfRows={per}&pageNo={page}')
            if txt.lstrip().startswith('<'):
                err = 'JSON이 아닌 응답: ' + ' '.join(txt.split())[:220]; break
            o = json.loads(txt)
            if 'OpenAPI_ServiceResponse' in o:
                h = o['OpenAPI_ServiceResponse'].get('cmmMsgHeader', {})
                err = f"공공데이터포털 오류: {h.get('errMsg')} / {h.get('returnAuthMsg')} ({h.get('returnReasonCode')})"; break
            rc = (((o.get('response') or {}).get('header')) or {}).get('resultCode')
            if rc and rc != '00':
                err = f"결과 코드 {rc} {(o['response']['header'].get('resultMsg'))}"; break
            it = find_items(o) or []
            rows += it
            try: tc = int(o['response']['body']['totalCount'])
            except Exception: tc = 0
            if len(it) < per or (tc and len(rows) >= tc) or page >= 10: break
            page += 1
    except Exception as e:
        err = str(e)
    log.append(f"{name} {date}: " + (f'오류 - {err}' if err else f'{len(rows)}행'))
    return {'name': name, 'ap': ap, 'io': io, 'date': date, 'rows': rows, 'err': err}

# ── 지난 편 실적 보관: hist/YYYY-MM-DD.json (자사 편만, 화면이 쓰는 항목만, 90일) ──
KEEP = {'flightid', 'airfln', 'scheduledatetime', 'estimateddatetime', 'actualdatetime', 'std', 'etd', 'sta', 'eta', 'atd', 'ata',
        'remark', 'rmkkor', 'aircraftregno', 'gatenumber', 'gate', 'airportcode', 'city', 'airport', 'codeshare', 'io', 'line'}
def own_row(r, own):
    f = str(r.get('flightId') or r.get('airFln') or '').replace(' ', '').upper()
    if str(r.get('codeshare') or '').lower() == 'slave': return False
    return any(f.startswith(c) and f[len(c):len(c) + 1].isdigit() for c in own)
def save_hist(src, now):
    own = [c.upper() for c in CFG.get('own', [])]
    if not own: return
    os.makedirs('out/hist', exist_ok=True)
    by = {}
    for s in src:
        if s.get('err') or not s['rows']: continue          # 오류 난 수집은 앞 기록을 지우지 않음
        rows = [{k: v for k, v in r.items() if k.lower() in KEEP and v not in (None, '')} for r in s['rows'] if own_row(r, own)]
        by.setdefault(s['date'], {})[(s['ap'], s['io'])] = {'name': s['name'], 'ap': s['ap'], 'io': s['io'], 'date': s['date'], 'rows': rows}
    for d, part in by.items():
        fn = f'out/hist/{d}.json'; old = {}
        if os.path.exists(fn):
            try:
                for x in json.load(open(fn, encoding='utf-8')).get('src', []): old[(x['ap'], x['io'])] = x
            except Exception: pass
        old.update(part)
        json.dump({'upd': now.strftime('%Y-%m-%d %H:%M'), 'date': d, 'own': own, 'src': list(old.values())},
                  open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cut = (now - dt.timedelta(days=CFG.get('keep_days', 90))).strftime('%Y-%m-%d')
    for f in os.listdir('out/hist'):
        if f.endswith('.json') and f[:10] < cut: os.remove(f'out/hist/{f}')
    days = sorted(f[:10] for f in os.listdir('out/hist') if f.endswith('.json'))
    json.dump({'days': days, 'upd': now.strftime('%Y-%m-%d %H:%M')}, open('out/hist/index.json', 'w', encoding='utf-8'))

# ── 실측 공급 요약: sup/YYYY-MM-DD.json (모든 항공사, 공항 × 출발/도착별 「항공사|상대 공항」 → [운항, 결항, {기종: 편수}], 400일) ──
SUP_NAMES = {}
SUP_REGS = {}
def sup_rows(s):
    out = {}
    for r in s['rows']:
        if str(r.get('codeshare') or '').lower() == 'slave': continue
        fn = str(r.get('flightId') or r.get('airFln') or '').replace(' ', '').upper()
        if len(fn) < 3: continue
        al = fn[:2]
        nm = str(r.get('airline') or r.get('airlineKorean') or '').strip()
        if nm and al not in SUP_NAMES: SUP_NAMES[al] = nm
        oth = str(r.get('airportCode') or r.get('city') or '').upper()
        if not oth: continue
        rm = str(r.get('remark') or r.get('rmkKor') or '')
        k = al + '|' + oth
        z = out.setdefault(k, [0, 0, {}])
        if '결항' in rm: z[1] += 1; continue
        z[0] += 1
        t = str(r.get('aircraftSubtype') or '').strip().upper()
        if t: z[2][t] = z[2].get(t, 0) + 1
        g = str(r.get('aircraftRegNo') or '').replace('-', '').replace(' ', '').upper()
        if g:   # 기번(등록부호)별 운항 수 · 기번 → 항공사 · 기종(좌석 배치표용, 인천 자료만 있음)
            if len(z) < 4: z.append({})
            z[3][g] = z[3].get(g, 0) + 1
            SUP_REGS[g] = [al, t]
    return out
def save_sup(src, now):
    if not CFG.get('sup', True): return
    os.makedirs('out/sup', exist_ok=True)
    by = {}
    for s in src:
        if s.get('err') or not s['rows']: continue
        by.setdefault(s['date'], {})[s['ap'] + '|' + s['io']] = sup_rows(s)
    for d, part in by.items():
        fn = f'out/sup/{d}.json'; old = {}; regs = {}
        if os.path.exists(fn):
            try:
                o = json.load(open(fn, encoding='utf-8')); old = o.get('src', {}); regs = o.get('regs', {}) or {}
            except Exception: old = {}; regs = {}
        old.update(part)
        for rows in part.values():   # 그날 자료에 나온 기번만 기번 → [항공사, 기종]으로 남김
            for z in rows.values():
                for g in (z[3] if len(z) > 3 else {}):
                    if g in SUP_REGS: regs[g] = SUP_REGS[g]
        json.dump({'upd': now.strftime('%Y-%m-%d %H:%M'), 'date': d, 'src': old, 'names': SUP_NAMES, 'regs': regs}, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cut = (now - dt.timedelta(days=CFG.get('sup_keep_days', 400))).strftime('%Y-%m-%d')
    for f in os.listdir('out/sup'):
        if f.endswith('.json') and f[:4].isdigit() and f[:10] < cut: os.remove(f'out/sup/{f}')
    days = sorted(f[:10] for f in os.listdir('out/sup') if f.endswith('.json') and f[:4].isdigit())
    json.dump({'days': days, 'upd': now.strftime('%Y-%m-%d %H:%M')}, open('out/sup/index.json', 'w', encoding='utf-8'))
    save_sup_month(sorted({d[:7] for d in by}), now)

def save_sup_month(months, now):
    # 월별 묶음: 그달 일별 파일을 합친 sup/m/YYYY-MM.json — 시장 분석의 월별 실측(운항 · 결항 · 기종 · 기번)용, 지우지 않고 계속 쌓음
    os.makedirs('out/sup/m', exist_ok=True)
    for mo in months:
        src, regs, days = {}, {}, []
        for f in sorted(os.listdir('out/sup')):
            if not (f.endswith('.json') and f[:7] == mo): continue
            try: o = json.load(open(f'out/sup/{f}', encoding='utf-8'))
            except Exception: continue
            days.append(f[:10]); regs.update(o.get('regs') or {})
            for sk, rows in (o.get('src') or {}).items():
                S = src.setdefault(sk, {})
                for rk, z in rows.items():
                    t = S.setdefault(rk, [0, 0, {}, {}, 0])
                    t[0] += z[0]; t[1] += z[1]; t[4] += 1   # t[4] = 자료가 있는 날 수
                    for k, v in (z[2] or {}).items(): t[2][k] = t[2].get(k, 0) + v
                    for k, v in (z[3] if len(z) > 3 else {}).items(): t[3][k] = t[3].get(k, 0) + v
        if not days: continue
        json.dump({'upd': now.strftime('%Y-%m-%d %H:%M'), 'month': mo, 'days': days, 'src': src, 'names': SUP_NAMES, 'regs': regs},
                  open(f'out/sup/m/{mo}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ms = sorted(f[:7] for f in os.listdir('out/sup/m') if f.endswith('.json') and f[:4].isdigit())
    idx = {}
    for mo in ms:
        try: idx[mo] = len(json.load(open(f'out/sup/m/{mo}.json', encoding='utf-8')).get('days', []))
        except Exception: idx[mo] = 0
    json.dump({'months': ms, 'days': idx, 'upd': now.strftime('%Y-%m-%d %H:%M')}, open('out/sup/m/index.json', 'w', encoding='utf-8'))

def main():
    if not KEY:
        print('DATA_GO_KR_KEY 가 없습니다(저장소 Settings → Secrets and variables → Actions).'); sys.exit(1)
    now = dt.datetime.now(KST); src = []
    days = [now] + ([now + dt.timedelta(days=1)] if (now.hour % 3 == 0 and now.minute < 15) else [])   # 내일 편은 3시간에 한 번(인천 API 하루 500회 한도)
    if now.hour < 4 and now.minute < 15: days = [now - dt.timedelta(days=1)] + days   # 새벽에는 어제 편(늦게 도착한 편)의 실적을 한 시간에 한 번 마무리
    if CFG.get('icn', True):
        for d in days:
            ymd, iso = d.strftime('%Y%m%d'), d.strftime('%Y-%m-%d')
            q = f'searchDate={ymd}&searchdtCode=S&passengerOrCargo=P&type=json'
            src.append(get_all('인천공항 출발', 'ICN', 'D', iso, '/B551177/statusOfAllFltDeOdp/getFltDeparturesDeOdp?' + q, 1000))
            src.append(get_all('인천공항 도착', 'ICN', 'A', iso, '/B551177/statusOfAllFltDeOdp/getFltArrivalsDeOdp?' + q, 1000))
    for ap in CFG.get('kac', []):
        for io, t, nm in (('D', 'O', '출발'), ('A', 'I', '도착')):
            src.append(get_all(f'{ap} {nm}(한국공항공사)', ap, io, now.strftime('%Y-%m-%d'),
                               f'/B551178/flight-status/info?schAirCode={ap}&schIOType={t}&schStTime=0000&schEdTime=2359&type=json', 100))
    out = {'upd': now.strftime('%Y-%m-%d %H:%M'), 'by': 'SkyDesk 실시간 수집(GitHub)', 'src': [x for x in src if x['date'] >= now.strftime('%Y-%m-%d')]}
    os.makedirs('out', exist_ok=True); save_hist(src, now)
    try: save_sup(src, now)
    except Exception as e: log.append(f'실측 공급 요약 오류 - {e}')
    # 받은 것이 전혀 없으면(모두 오류) 앞 파일을 덮지 않도록 실패로 끝냄
    ok = sum(len(s['rows']) for s in src)
    os.makedirs('out', exist_ok=True)
    json.dump(out, open('out/live.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open('out/log.txt', 'w', encoding='utf-8').write(out['upd'] + ' 수집\n  ' + '\n  '.join(log) + '\n')
    print(out['upd'], '수집'); print('\n'.join('  ' + x for x in log))
    if ok == 0: sys.exit(2)

if __name__ == '__main__':
    main()
