#!/usr/bin/env python3
# 서버 파일(garrula_api.js) 안의 「넣은 파일」 구간을 원본(src/crew_rules.js)으로 다시 채움. 실행: python3 server/embed.py
import os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(ROOT, 'server', 'garrula_api.js')
s = open(F, encoding='utf-8').read()
pat = re.compile(r'(/\* >>> 넣은 파일: (src/[a-z_]+\.js)[^\n]*\*/\n)(.*?)(\n/\* <<< 넣은 파일 끝 \*/)', re.S)
n = 0
def sub(m):
    global n
    n += 1
    return m.group(1) + open(os.path.join(ROOT, m.group(2)), encoding='utf-8').read().rstrip('\n') + m.group(4)
out = pat.sub(sub, s)
if not n: sys.exit('넣을 구간을 찾지 못했습니다.')
if out != s: open(F, 'w', encoding='utf-8').write(out)
print('넣은 구간', n, '곳 —', '바뀜' if out != s else '그대로')
