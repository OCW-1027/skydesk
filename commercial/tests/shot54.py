# 3.18.0: 수요 지표(시장 분석) · 노선 검토서
import asyncio,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await (await b.new_context(viewport={'width':1440,'height':2200})).new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0]
            if '/live-data/' in u:
                rel=u.split('/live-data/')[1];f='/tmp/ctw/out/'+rel
                if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
                return await r.fulfill(status=404)
            await r.continue_()
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(6000)
        print('dem:',(await pg.inner_text('#mkDem'))[:700].replace('\n',' | '))
        await pg.locator('#mkDem').screenshot(path='/tmp/rw/dem.png')
        await pg.select_option('#dmCty','TW');await pg.wait_for_timeout(800)
        print('dem TW:',(await pg.inner_text('#dmBody'))[:200].replace('\n',' | '))
        await pg.click('#mkRtT tr[data-mkrt="ICN-NRT"]') if await pg.locator('#mkRtT tr[data-mkrt="ICN-NRT"]').count() else await pg.click('#mkRtT tr[data-mkrt]')
        await pg.wait_for_timeout(1500)
        await pg.click('#mkRrBtn');await pg.wait_for_timeout(800)
        print('rr:',(await pg.inner_text('#rrBody'))[:2000].replace('\n',' | '))
        await pg.fill('#rrWk','14');await pg.fill('#rrFare','220000');await pg.click('#rrCalc');await pg.wait_for_timeout(500)
        t=await pg.inner_text('#rrBody');i=t.find('수익성');print('rr2:',t[i:i+400].replace('\n',' | '))
        await pg.locator('#rrDlg .gbox').screenshot(path='/tmp/rw/rr.png')
        print('errors',E[:3]);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
