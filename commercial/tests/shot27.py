# 배포 사이트(https)로 열면 처음부터 GitHub 자동 수집 파일을 읽는지
import os as _o,sys as _s
if not _o.path.exists('/tmp/real/real.json'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/real/real.json)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
HTML=open('/home/claude/barchart2/dist/index.html',encoding='utf-8').read()
TXT=open('/tmp/real/real.json',encoding='utf-8').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[];U=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route('https://ocw-1027.github.io/**',lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=HTML))
        async def raw(r):
            U.append(r.request.url);await r.fulfill(status=200,content_type='text/plain; charset=utf-8',body=TXT,headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://raw.githubusercontent.com/**',raw)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('https://ocw-1027.github.io/skydesk/');await pg.wait_for_timeout(3000)
        print('chip:',await pg.inner_text('#lvChip'))
        await pg.evaluate("go('live')");await pg.wait_for_timeout(500)
        print('src:',await pg.input_value('#lvSrc'),'| msg:',await pg.inner_text('#lvMsg'))
        print('url:',U[:1])
        print('errs',E);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
