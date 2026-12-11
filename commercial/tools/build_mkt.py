"""시장 분석 자료 만들기: 국제선 노선별 항공사별 월별 실적(엑셀 BD 시트) → src/data_mkt.js
사용: python3 tools/build_mkt.py <엑셀 파일>
- 열: 연도 · 월 · 공항(출발) · 코드(도착) · 항공사 · 운항 · CFG(공급석) · OBD(탑승객)
- 「소계」 줄과 공급석이 빈 칸(#VALUE!)은 공급석·탑승객 없음(-1)으로 처리, 같은 키는 합산
- gzip + base64 로 넣고 화면에서 DecompressionStream 으로 풉니다.  © ac-note.com
"""
import sys, json, gzip, base64, collections, datetime, openpyxl
src = sys.argv[1]
wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
ws = wb['BD']
st = lambda x: str(x).strip().strip("'") if x is not None else ''
num = lambda x: round(x) if isinstance(x, (int, float)) else -1
M = collections.defaultdict(lambda: [0, 0, 0, 0, 0])
for i, r in enumerate(ws.iter_rows(values_only=True)):
    if i < 2 or r[0] is None: continue
    al = st(r[4])
    if not al or al == '소계': continue
    y = int(float(st(r[0]))); y = y + 2000 if y < 100 else y
    m = int(st(r[1]).replace('월', ''))
    k = (st(r[2]).upper(), st(r[3]).upper(), al.upper(), (y - 2013) * 12 + m - 1)
    v = M[k]; f, s, p = num(r[5]), num(r[6]), num(r[7])
    v[0] += max(f, 0)
    if s >= 0: v[1] += s; v[3] = 1
    if p >= 0: v[2] += p; v[4] = 1
O = sorted({k[0] for k in M}); D = sorted({k[1] for k in M}); A = sorted({k[2] for k in M})
oi = {x: i for i, x in enumerate(O)}; di = {x: i for i, x in enumerate(D)}; ai = {x: i for i, x in enumerate(A)}
ser, ymd, F, S, P = [], [], [], [], []; cur = None; last = -1
for k in sorted(M):
    t = (oi[k[0]], di[k[1]], ai[k[2]])
    if t != cur: ser += [t[0], t[1], t[2], 0]; cur = t; last = -1
    ser[-1] += 1; ymd.append(k[3] - last - 1); last = k[3]
    v = M[k]; F.append(v[0]); S.append(v[1] if v[3] else -1); P.append(v[2] if v[4] else -1)
mx = max(k[3] for k in M)
meta = {'from': '2013-01', 'to': f'{2013 + mx // 12}-{mx % 12 + 1:02d}', 'n': len(M),
        'src': '국제선 노선별 항공사별 월별 실적(한국 출발, 국내선 포함)', 'made': datetime.date.today().isoformat()}
js = json.dumps({**meta, 'O': O, 'D': D, 'A': A, 'ser': ser, 'ym': ymd, 'f': F, 's': S, 'p': P}, separators=(',', ':'))
b = base64.b64encode(gzip.compress(js.encode(), 9)).decode()
open('src/data_mkt.js', 'w', encoding='utf-8').write(
    f'/* 자동 생성(tools/build_mkt.py) — {meta["src"]} {meta["from"]} ~ {meta["to"]}, {meta["n"]:,}행 */\n'
    f'const MKT_META={json.dumps(meta, ensure_ascii=False)};\nconst MKT_B64="{b}";\n')
print(meta, len(b))
