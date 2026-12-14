import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true')
        await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(9000)
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(2500)
        print(await pg.inner_text('#hmKpi'))
        print(await pg.inner_text('.dsrc'))
        await pg.screenshot(path='/tmp/h1.png',full_page=True)
        await pg.click('[data-dsgo="dsrc"]');await pg.wait_for_timeout(500)
        print(await pg.inner_text('#dsrcB'))
        await pg.screenshot(path='/tmp/h2.png')
        await pg.click('#dsrcX')
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(1500)
        print(await pg.inner_text('#dsState'))
        print(await pg.evaluate("document.querySelector('#dsK .kpi').title"))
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
