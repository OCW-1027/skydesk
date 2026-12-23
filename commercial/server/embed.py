#!/usr/bin/env python3
# 서버 파일(garrula_api.js) 안의 「넣은 파일」 구간을 원본(src/crew_rules.js 등)으로 다시 채움. 실행: python3 server/embed.py
# 3.150.0: 바깥 라이브러리 사본(server/vendor/*.js)도 같은 방식으로 넣음 — 서버와 합쳐 한 파일(배포 · 시험 · 시연 사본이 같은 파일).
#          사본의 SHA-256이 server/vendor/jose.lock.json의 값과 다르면 멈춤(넣기 전 · 넣은 뒤 구간 모두 확인).
import os, re, sys, json, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(ROOT, 'server', 'garrula_api.js')
s = open(F, encoding='utf-8', newline='').read()
pat = re.compile(r'(/\* >>> 넣은 파일: ((?:src/[a-z_]+|server/vendor/[A-Za-z0-9_.-]+)\.js)[^\n]*\*/\n)(.*?)(\n/\* <<< 넣은 파일 끝 \*/)', re.S)
n = 0
LOCK = json.load(open(os.path.join(ROOT, 'server', 'vendor', 'jose.lock.json'), encoding='utf-8'))
def vendor(p):
    raw = open(os.path.join(ROOT, p), 'rb').read()
    if os.path.basename(p) != LOCK['bundle'] or hashlib.sha256(raw).hexdigest() != LOCK['bundle_sha256']:
        sys.exit('바깥 라이브러리 사본의 지문이 기록(server/vendor/jose.lock.json)과 다릅니다: ' + p)
    return raw.decode('utf-8')
def check_bundle(text):
    parts = [m for m in pat.finditer(text) if m.group(2).startswith('server/vendor/')]
    if len(parts) != 1 or parts[0].group(2) != 'server/vendor/' + LOCK['bundle']:
        sys.exit('기록과 일치하는 서버 라이브러리 구간이 정확히 하나 필요합니다.')
    if hashlib.sha256((parts[0].group(3) + '\n').encode('utf-8')).hexdigest() != LOCK['bundle_sha256']:
        sys.exit('서버 라이브러리 구간의 지문이 기록과 다릅니다.')
check_bundle(s)
def sub(m):
    global n
    n += 1
    if '<<< 넣은 파일' in m.group(3) or '>>> 넣은 파일' in m.group(3): sys.exit('넣은 파일 구간이 겹쳤습니다(빈 구간 금지): ' + m.group(2))
    txt = vendor(m.group(2)) if m.group(2).startswith('server/vendor/') else open(os.path.join(ROOT, m.group(2)), encoding='utf-8').read()
    return m.group(1) + txt.rstrip('\n') + m.group(4)
out = pat.sub(sub, s)
if not n: sys.exit('넣을 구간을 찾지 못했습니다.')
check_bundle(out)
if out != s: open(F, 'w', encoding='utf-8', newline='').write(out)
print('넣은 구간', n, '곳 —', '바뀜' if out != s else '그대로')
