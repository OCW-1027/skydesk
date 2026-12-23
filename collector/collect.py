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
        'remark', 'rmkkor', 'aircraftregno', 'aircraftsubtype', 'gatenumber', 'gate', 'airportcode', 'city', 'airport', 'codeshare', 'io', 'line'}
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
# 한국공항공사 자료에는 공동운항 편이 항공사마다 따로 나옴(인천처럼 slave 표시가 없음) → 같은 상대 공항 · 계획 시각 · 탑승구 · 변경 시각이면 한 편으로 묶고 운항사 하나만 셈
# 운항사 고르기: 항공포털 최근 실적에서 그 노선을 실제로 띄운 항공사(supa_ops.json) → 대한항공 · 아시아나 5000번대 이상 등 판매 편명은 뒤로
SUP_OPS = {}
try: SUP_OPS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'supa_ops.json'), encoding='utf-8'))
except Exception: pass
KR_AL = {'KE', 'OZ', '7C', 'LJ', 'TW', 'BX', 'RS', 'ZE', 'RF', '4V', 'YP', '4H', 'KJ'}
def sup_dedup(s):
    rows = s['rows']
    if not rows or any('codeshare' in r for r in rows[:5]): return rows
    g = {}
    for r in rows:
        k = (str(r.get('city') or ''), str(r.get('std') or ''), str(r.get('gate') or ''), str(r.get('etd') or ''))
        g.setdefault(k, []).append(r)
    out = []
    for k, v in g.items():
        if len(v) == 1 or not k[1]: out += v; continue
        c = SUP_OPS.get(s['ap'] + '|' + s['io'] + '|' + k[0], {})
        def sc(r):
            fn = str(r.get('airFln') or '').replace(' ', '').upper(); al = fn[:2]; num = ''.join(ch for ch in fn[2:] if ch.isdigit())
            mk = 1 if (al in ('KE', 'OZ') and num and int(num) >= 5000) else 0
            return (0 if c.get(al) else 1, mk, -c.get(al, 0), fn)
        out.append(sorted(v, key=sc)[0])
    return out
def sup_rows(s):
    out = {}
    for r in sup_dedup(s):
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

# ── 공항 기상: wx/latest.json(METAR · TAF 최신) · wx/h/YYYY-MM-DD.json(UTC 날짜별 METAR 원문, 4일) — aviationweather.gov(NOAA), 키 없음 ──
WX_DEF = ('RKSI RKSS RKPC RKPK RKTN RKJJ RKNY RKTU RKJB RKPU RKJY RKNW RKTH RKPS RKJK '
          # 일본
          'RJTT RJAA RJBB RJOO RJFF RJCC RJGG ROAH RJFK RJFU RJOM RJOT RJSS RJBE RJNK RJFT RJFO RJCH RJOA RJSN RJSK RJSA RJEC RJCK RJCB RJCM RJNT RJNS RJBD RJOK RJOB RJOS RJOR RJOH RJFM RJFR RJKA ROMY ROIG RJDC RJSF RJSI RJNW RJTH '
          # 중국 · 대만 · 홍콩 · 마카오 · 몽골
          'ZSPD ZSSS ZBAA ZBAD ZGGG ZGSZ ZSQD ZYTL ZSHC ZYHB ZSYT ZYTX ZYCC ZYYJ ZSNJ ZSWX ZSNB ZSAM ZSFZ ZSJN ZBTJ ZBSJ ZHCC ZHHH ZUUU ZUTF ZUCK ZPPP ZLXY ZJSY ZJHK ZGHA ZGNN ZWWW ZSOF ZSWH '
          'RCTP RCSS RCKH RCMQ RCNN VHHH VMMC ZMCK ZMUB '
          # 동남아
          'VTBS VTBD VTCC VTSP VTSM VTCT VTUD RPLL RPVM RPLC RPMD RPVK RPSP WSSS WMKK WMKP WMKC WBKK WBGG WADD WIII WARR WIMM VVNB VVTS VVDN VVCR VVPQ VVCI VVDL VDPP VDSA VDTI VLVT VLLB VYYY WBSB RPLB '
          # 남아시아 · 중앙아 · 러시아 극동
          'VIDP VABB VOBL VOMM VECC VOHS VCBI VNKT VRMM VGHS OPKC OPLA UTTT UAAA UACC UAFM UHWW UHHH UUEE '
          # 중동
          'OMDB OMAA OMDW OTHH OERK OEJN OBBI OKKK LTFM LTAI LLBG '
          # 유럽
          'EGLL EGKK LFPG EDDF EDDM LIRF LIMC LEMD LEBL EHAM EBBR LSZH LOWW EKCH ESSA ENGM EFHK EPWA LKPR LHBP LPPT EIDW LGAV LIRN UUDD '
          # 북미 · 하와이 · 괌
          'KLAX KJFK KSFO KSEA KORD KATL KDFW KIAD KBOS KLAS KDEN KIAH KMIA KEWR KPHX KSAN KMSP KDTW KPDX PHNL PHOG PANC PGUM PGSN PGRO CYVR CYYZ CYUL CYYC MMMX MMUN '
          # 오세아니아 · 남미 · 아프리카
          'YSSY YMML YBBN YPPH YBCS NZAA NZCH NFFN PTRO PKMJ SBGR SCEL SAEZ SPJC FAOR HECA HAAB DNMM GMMN').split()
def wx_get(path):
    req = urllib.request.Request('https://aviationweather.gov/api/data/' + path, headers={'User-Agent': 'SkyDesk-Live/1.0 (ac-note.com)'})
    with urllib.request.urlopen(req, timeout=40) as r:
        t = r.read().decode('utf-8', 'replace')
    return json.loads(t) if t.strip() else []
def save_wx(now):
    if not CFG.get('wx_on', True): return
    ids = CFG.get('wx') or WX_DEF
    os.makedirs('out/wx/h', exist_ok=True)
    met, taf, hist = {}, {}, {}
    for i in range(0, len(ids), 40):
        part = ','.join(ids[i:i + 40])
        for m in wx_get(f'metar?ids={part}&format=json&hours=3'):
            ic = m.get('icaoId'); ot = m.get('obsTime') or 0
            if not ic: continue
            hist.setdefault(ic, {})[ot] = m.get('rawOb', '')
            if ic not in met or ot > met[ic]['t']:
                met[ic] = {'t': ot, 'raw': m.get('rawOb', ''), 'cat': m.get('fltCat'), 'wd': m.get('wdir'), 'ws': m.get('wspd'), 'wg': m.get('wgst'),
                           'vis': m.get('visib'), 'wx': m.get('wxString'), 'cl': [[c.get('cover'), c.get('base')] for c in (m.get('clouds') or [])], 'tp': m.get('temp')}
        for f in wx_get(f'taf?ids={part}&format=json'):
            ic = f.get('icaoId')
            if not ic: continue
            taf[ic] = {'raw': f.get('rawTAF', ''), 'from': f.get('validTimeFrom'), 'to': f.get('validTimeTo'),
                       'fc': [{'a': x.get('timeFrom'), 'b': x.get('timeTo'), 'ch': x.get('fcstChange'), 'p': x.get('probability'), 'wd': x.get('wdir'), 'ws': x.get('wspd'),
                               'wg': x.get('wgst'), 'vis': x.get('visib'), 'wx': x.get('wxString'), 'cl': [[c.get('cover'), c.get('base')] for c in (x.get('clouds') or [])]} for x in (f.get('fcsts') or [])]}
    json.dump({'upd': now.strftime('%Y-%m-%d %H:%M'), 'src': 'aviationweather.gov (NOAA)', 'metar': met, 'taf': taf},
              open('out/wx/latest.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    by = {}
    for ic, obs in hist.items():
        for ot, raw in obs.items():
            d = dt.datetime.fromtimestamp(ot, dt.timezone.utc).strftime('%Y-%m-%d')
            by.setdefault(d, {}).setdefault(ic, {})[str(ot)] = raw
    for d, add in by.items():
        fn = f'out/wx/h/{d}.json'; old = {}
        try: old = json.load(open(fn, encoding='utf-8'))
        except Exception: pass
        for ic, obs in add.items(): old.setdefault(ic, {}).update(obs)
        json.dump(old, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    cut = (now - dt.timedelta(days=4)).strftime('%Y-%m-%d')
    for f in os.listdir('out/wx/h'):
        if f.endswith('.json') and f[:10] < cut: os.remove(f'out/wx/h/{f}')
    log.append(f'기상 METAR {len(met)}곳 · TAF {len(taf)}곳')

# ── 한국 공항경보: wx/warn.json {at, src, L:[{ic, ty, tm, a, b, tx}]} — 기상청 항공기상전문 조회서비스(2026-12-24 활용신청 승인, 하루 10,000회). SkyDesk Ground의 공항 기상이 읽음
#    시각(tm 발표 · a 발효 시작 · b 발효 끝)은 세계시 yyyyMMddHHmm. 받지 못하면 앞 파일을 그대로 둠(at이 바뀌지 않아 화면이 3시간 뒤 스스로 버림)
def save_warn():
    o = json.loads(get('/1360000/AmmService/getWarning?pageNo=1&numOfRows=100&dataType=JSON'))
    r = o.get('response') or {}; h = r.get('header') or {}; c = str(h.get('resultCode', ''))
    if c not in ('00', '0000', '03'): raise RuntimeError(f"결과 코드 {c} {h.get('resultMsg')}")   # 03 = 발효 중인 경보 없음
    it = (((r.get('body') or {}).get('items') or {}) or {}); it = it.get('item') if isinstance(it, dict) else it
    it = [it] if isinstance(it, dict) else (it or []); L = []
    for x in it if c != '03' else []:
        g = lambda k: str(x.get(k) or '').strip()
        if not g('icaoCode'): continue
        e = {'ic': g('icaoCode'), 'ty': g('wrngType'), 'tm': g('tm'), 'a': g('validTm1'), 'b': g('validTm2'), 'tx': ' '.join(g('wrngMsg').split())[:400]}
        if e not in L: L.append(e)
    os.makedirs('out/wx', exist_ok=True)
    json.dump({'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'src': '기상청 항공기상전문 조회서비스(공공데이터포털)', 'L': L}, open('out/wx/warn.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    log.append(f'한국 공항경보 {len(L)}건')

# ── 수요 지표: dem/jnto.json(JNTO 방일 외래객 국적별 · 월별) · dem/fx.json(원/엔 · 엔/달러 월평균) — 하루 한 번 ──
def dem_due(fn, hours):   # 파일 안의 at(받은 시각, 초)로 판단(이어받기 복사로 파일 시각이 바뀌므로)
    try: return (time.time() - float(json.load(open(fn, encoding='utf-8')).get('at', 0))) > hours * 3600
    except Exception: return True
def save_dem(now):
    os.makedirs('out/dem', exist_ok=True)
    if dem_due('out/dem/fx.json', 20):
        try:
            req = urllib.request.Request(f'https://api.frankfurter.dev/v1/2013-01-01..{now.strftime("%Y-%m-%d")}?base=JPY&symbols=KRW,USD', headers={'User-Agent': 'SkyDesk-Live/1.0'})
            R = json.loads(urllib.request.urlopen(req, timeout=60).read().decode())['rates']; m = {}
            for day, v in R.items():
                k = (int(day[:4]) - 2013) * 12 + int(day[5:7]) - 1
                if k >= 0: m.setdefault(k, []).append(v)
            n = max(m) + 1
            krw = [round(sum(x['KRW'] for x in m[i]) / len(m[i]) * 100, 2) if i in m else -1 for i in range(n)]
            usd = [round(len(m[i]) / sum(x['USD'] for x in m[i]), 2) if i in m else -1 for i in range(n)]
            kmap = {}
            try:
                req2 = urllib.request.Request(f'https://api.frankfurter.dev/v1/2013-01-01..{now.strftime("%Y-%m-%d")}?base=KRW&symbols=JPY,USD,SGD,THB,HKD,CNY,PHP,AUD,MYR,IDR', headers={'User-Agent': 'SkyDesk-Live/1.0'})
                R2 = json.loads(urllib.request.urlopen(req2, timeout=60).read().decode())['rates']; m2 = {}
                for day, v in R2.items():
                    k = (int(day[:4]) - 2013) * 12 + int(day[5:7]) - 1
                    if k >= 0: m2.setdefault(k, []).append(v)
                n2 = max(m2) + 1; U = {'JPY': 100, 'IDR': 100}
                for cur in ['JPY', 'USD', 'SGD', 'THB', 'HKD', 'CNY', 'PHP', 'AUD', 'MYR', 'IDR']:
                    kmap[cur] = [round(sum(U.get(cur, 1) / x[cur] for x in m2[i] if x.get(cur)) / len(m2[i]), 2) if i in m2 else -1 for i in range(n2)]
            except Exception as e: log.append(f'통화별 환율 오류 - {e}')
            json.dump({'at': time.time(), 'upd': now.strftime('%Y-%m-%d'), 'src': '유럽중앙은행 기준환율(Frankfurter)', 'krw100jpy': krw, 'jpyusd': usd, 'krw': kmap}, open('out/dem/fx.json', 'w', encoding='utf-8'), ensure_ascii=False)
            log.append('환율 월평균 갱신')
        except Exception as e: log.append(f'환율 오류 - {e}')
    if dem_due('out/dem/sg.json', 20):
        try:
            ua = {'User-Agent': 'Mozilla/5.0 (compatible; SkyDesk-Live/1.0; +https://ac-note.com)', 'Accept': 'application/json'}
            SGR = [('1', 'ALL', '전체'), ('1.3.2', 'KR', '한국'), ('1.3.1', 'JP', '일본'), ('1.2.1', 'CN', '중국'), ('1.2.3', 'TW', '대만'), ('1.2.2', 'HK', '홍콩'), ('1.1.2', 'ID', '인도네시아'), ('1.1.3', 'MY', '말레이시아'), ('1.1.5', 'PH', '필리핀'), ('1.1.6', 'TH', '태국'), ('1.1.7', 'VN', '베트남'), ('1.4.2', 'IN', '인도'), ('1.6.2', 'US', '미국'), ('1.8.1', 'AU', '호주'), ('1.7.14', 'GB', '영국')]
            MON = {m: i for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
            c, upd = {}, ''
            for no, code, nm in SGR:
                d = json.loads(urllib.request.urlopen(urllib.request.Request(f'https://tablebuilder.singstat.gov.sg/api/table/tabledata/M550001?seriesNoORrowNo={no}&limit=3000', headers=ua), timeout=40).read().decode())['Data']
                upd = d.get('dataLastUpdated') or upd; arr = {}
                for col in d['row'][0]['columns']:
                    y, mo = col['key'].split(); k = (int(y) - 2013) * 12 + MON[mo]
                    try:
                        if k >= 0: arr[k] = int(float(col['value']))
                    except Exception: pass
                if arr: c[code] = [nm, [arr.get(i, -1) for i in range(max(arr) + 1)]]
                time.sleep(0.3)
            if '/' in upd: upd = '-'.join(reversed(upd.split('/')))
            json.dump({'at': time.time(), 'upd': upd, 'src': '싱가포르관광청(STB) · SingStat M550001', 'c': c}, open('out/dem/sg.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            log.append(f'싱가포르 방문객 갱신 {len(c)}개 국적')
        except Exception as e: log.append(f'싱가포르 방문객 오류 - {e}')
    if dem_due('out/dem/jnto.json', 20):
        try:
            import re, io, openpyxl
            ua = {'User-Agent': 'SkyDesk-Live/1.0'}
            page = urllib.request.urlopen(urllib.request.Request('https://www.jnto.go.jp/statistics/data/visitors-statistics/', headers=ua), timeout=40).read().decode('utf-8', 'replace')
            hit = re.search(r'href="(/statistics/data/_files/(\d{8})_1615-5\.xlsx)"', page)
            if not hit: raise RuntimeError('엑셀 링크 없음')
            raw = urllib.request.urlopen(urllib.request.Request('https://www.jnto.go.jp' + hit.group(1), headers=ua), timeout=60).read()
            wb = openpyxl.load_workbook(io.BytesIO(raw), read_only=True, data_only=True); c = {}
            for ws in wb.worksheets:
                if not ws.title.isdigit() or int(ws.title) < 2013: continue
                y = int(ws.title)
                for r in ws.iter_rows(values_only=True):
                    nm = r[0] if r else None
                    if not isinstance(nm, str) or '訪日' in nm or nm.startswith('＊'): continue
                    for i in range(12):
                        j = 2 + 2 * i
                        if j < len(r) and isinstance(r[j], (int, float)): c.setdefault(nm.strip(), {})[(y - 2013) * 12 + i] = int(r[j])
            json.dump({'at': time.time(), 'upd': hit.group(2), 'src': '일본정부관광국(JNTO)', 'c': c}, open('out/dem/jnto.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
            log.append(f'JNTO 방일객 갱신({hit.group(2)} 공표 파일)')
        except Exception as e: log.append(f'JNTO 오류 - {e}')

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
    try: save_wx(now)
    except Exception as e: log.append(f'기상 오류 - {e}')
    try: save_warn()
    except Exception as e: log.append(f'공항경보 오류 - {e}')
    try: save_dem(now)
    except Exception as e: log.append(f'수요 지표 오류 - {e}')
    # 받은 것이 전혀 없으면(모두 오류) 앞 파일을 덮지 않도록 실패로 끝냄
    ok = sum(len(s['rows']) for s in src)
    os.makedirs('out', exist_ok=True)
    json.dump(out, open('out/live.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    open('out/log.txt', 'w', encoding='utf-8').write(out['upd'] + ' 수집\n  ' + '\n  '.join(log) + '\n')
    print(out['upd'], '수집'); print('\n'.join('  ' + x for x in log))
    if ok == 0: sys.exit(2)

if __name__ == '__main__':
    main()
