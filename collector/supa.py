# 항공포털 일자별 실적(노선) 매일 이어 붙이기 → supa-data 브랜치 supa/YYYY-MM.json
# 형식: {ver, src, days:{날짜:{"공항|D/A":{"항공사|상대":[운항, 여객]}}}} — 여객 0명(화물기 등)은 뺌, 코드는 IATA(없으면 ICAO)
# 사용: python collector/supa.py <supa 폴더> [며칠 전까지 다시 받기(기본 5)] · 지도표: supa_maps.json
import json, os, sys, time, datetime as dt, http.client, concurrent.futures as cf, threading
OUT = sys.argv[1]; BACK = int(sys.argv[2]) if len(sys.argv) > 2 else 5
HERE = os.path.dirname(os.path.abspath(__file__))
M = json.load(open(os.path.join(HERE, 'supa_maps.json'), encoding='utf-8'))
AP = M['ap']; AL = M['al']
KAP = {'RKSI': 'ICN', 'RKSS': 'GMP', 'RKPK': 'PUS', 'RKPC': 'CJU', 'RKTN': 'TAE', 'RKTU': 'CJJ', 'RKJJ': 'KWJ', 'RKNY': 'YNY'}
TL = threading.local()
def conn():
    c = getattr(TL, 'c', None)
    if c is None: c = http.client.HTTPSConnection('www.airportal.go.kr', timeout=30); TL.c = c
    return c
def q(t):
    body = json.dumps({'startDt': t[0], 'endDt': t[0], 'koreaAirport': t[1], 'airlineType': t[2]})
    err = ''
    for i in range(5):
        try:
            c = conn(); c.request('POST', '/stats/transport/selectDailyStatisticsByRoute.do', body=body,
                                  headers={'Content-Type': 'application/json; charset=UTF-8', 'User-Agent': 'Mozilla/5.0', 'Connection': 'keep-alive'})
            r = c.getresponse(); data = r.read()
            if r.status != 200: raise Exception('HTTP %s' % r.status)
            return t, json.loads(data).get('content') or [], ''
        except Exception as ex:
            err = str(ex)[:120]
            try: TL.c.close()
            except Exception: pass
            TL.c = None; time.sleep(2 * (i + 1))
    return t, None, err
now = dt.datetime.utcnow() + dt.timedelta(hours=9)
today = now.date()
if now.day == 5: BACK = max(BACK, 40)   # 매월 5일: 지난달 전체를 다시 받아 잠정치 수정분을 반영(월 1회 정밀 갱신)
days = [today - dt.timedelta(days=i) for i in range(BACK, 0, -1)]
tasks = [(d.strftime('%Y%m%d'), k, ty) for d in days for k in KAP for ty in 'ID']
got = {}; bad = []
with cf.ThreadPoolExecutor(6) as ex:
    for t, c, e in ex.map(q, tasks):
        if c is None: bad.append((t, e)); continue
        dd = got.setdefault(t[0], {})
        k = KAP[t[1]]
        for x in c:
            o = AP.get(str(x.get('ap_ROUTE'))) or str(x.get('ap_ROUTE')); al = AL.get(str(x.get('al_ICAO'))) or str(x.get('al_ICAO'))
            for io, fp, px in (('D', int(x.get('dep_FP') or 0), int(x.get('dep_PERSON') or 0)), ('A', int(x.get('arr_FP') or 0), int(x.get('arr_PERSON') or 0))):
                if fp <= 0: continue
                e2 = dd.setdefault(k + '|' + io, {}); key = al + '|' + o
                z = e2.get(key)
                if z: z[0] += fp; z[1] += px
                else: e2[key] = [fp, px]
for dd in got.values():   # 여객 0명(화물기 등)은 뺌. 그날 그 공항 · 방향 여객이 모두 0이면(원자료 누락) 운항만 [운항]
    for sk, e in dd.items():
        if sum(v[1] for v in e.values()) <= 0:
            for kk in list(e): e[kk] = [e[kk][0]]
        else:
            for kk in [kk for kk, v in e.items() if v[1] <= 0]: del e[kk]
os.makedirs(OUT, exist_ok=True)
badDays = {b[0][0] for b in bad}
done = []
for ds, dd in sorted(got.items()):
    if ds in badDays or not dd: continue          # 한 번이라도 빠진 날은 앞 자료를 그대로 둠
    d = f'{ds[:4]}-{ds[4:6]}-{ds[6:]}'; ym = d[:7]
    fn = os.path.join(OUT, ym + '.json')
    o = {'ver': 1, 'src': 'airportal', 'days': {}}
    if os.path.exists(fn):
        try: o = json.load(open(fn, encoding='utf-8'))
        except Exception: pass
    o['days'][d] = dd; o['days'] = dict(sorted(o['days'].items()))
    json.dump(o, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    done.append(d)
months = sorted(f[:7] for f in os.listdir(OUT) if f[:4].isdigit() and f.endswith('.json'))
alld = []
for ym in (months[:1] + months[-1:]):
    alld += list(json.load(open(os.path.join(OUT, ym + '.json'), encoding='utf-8')).get('days', {}).keys())
alld.sort()
idx = {'ver': 1, 'src': '항공포털 일자별 통계(노선)', 'airports': list(KAP.values()), 'months': months,
       'from': alld[0] if alld else '', 'to': alld[-1] if alld else '', 'upd': now.strftime('%Y-%m-%d %H:%M')}
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
msg = f"{now:%Y-%m-%d %H:%M} 받음 {len(done)}일 {done[:1]}~{done[-1:]} 실패 {len(bad)}건 {bad[:2]}"
open(os.path.join(OUT, 'log.txt'), 'a', encoding='utf-8').write(msg + '\n')
print(msg)
if not done: sys.exit(2)
