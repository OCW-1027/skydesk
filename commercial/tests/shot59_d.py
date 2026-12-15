import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)));await pg.add_init_script('window.__SD_NOLOGIN__=true')
        await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(3000)
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(300);await pg.click('#teamBtn');await pg.click('#tmTab button[data-v="users"]');await pg.wait_for_timeout(400)
        await pg.fill('#usNm','관리자');await pg.click('#usSave');await pg.wait_for_timeout(800)
        await pg.click('#tmTab button[data-v="users"]');await pg.fill('#usNm','김영업');await pg.fill('#usDept','영업');await pg.click('#usSave');await pg.wait_for_timeout(800)
        print(await pg.inner_text('#usAud'))
        print('errs',E)
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
