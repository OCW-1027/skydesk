# 구글 드라이브(웹 주소) 받기: Apps Script 주소 응답(수집 파일 그대로)
import os as _o,sys as _s
if not _o.path.exists('/tmp/real/real.json'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/real/real.json)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio
from playwright.async_api import async_playwright
TXT=open('/tmp/real/real.json',encoding='utf-8').read()
URL='https://script.google.com/macros/s/TESTID/exec'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1500,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route('https://script.google.com/**',lambda r:r.fulfill(status=200,content_type='application/json',body=TXT,headers={'Access-Control-Allow-Origin':'*'}))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('live')");await pg.select_option('#lvSrc','drive');await pg.wait_for_timeout(600)
        print('no url:',await pg.inner_text('#lvMsg'))
        await pg.fill('#lvDrv',URL);await pg.dispatch_event('#lvDrv','change');await pg.wait_for_timeout(1500)
        print('msg:',await pg.inner_text('#lvMsg'))
        print('box visible:',await pg.is_visible('#lvB-drive'),'| api hidden:',await pg.is_hidden('#lvB-api'))
        gs=await pg.evaluate("(async()=>{let t='';navigator.clipboard.writeText=async x=>{t=x};document.getElementById('lvDrvCopy').click();await new Promise(r=>setTimeout(r,200));return t})()")
        print('gs ok:', 'function doPost' in gs and 'function doGet' in gs, '| msg', await pg.inner_text('#lvDrvMsg'))
        await pg.screenshot(path='/tmp/rw/lv26.png')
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
