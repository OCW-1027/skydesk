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
    # 받은 것이 전혀 없으면(모두 오류) 앞 파일을 덮지 않도록 실패로 끝냄
    ok = sum(len(s['rows']) for s in src)
    os.makedirs('out', exist_ok=True)
    json.dump(out, open('out/live.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open('out/log.txt', 'w', encoding='utf-8').write(out['upd'] + ' 수집\n  ' + '\n  '.join(log) + '\n')
    print(out['upd'], '수집'); print('\n'.join('  ' + x for x in log))
    if ok == 0: sys.exit(2)

if __name__ == '__main__':
    main()
