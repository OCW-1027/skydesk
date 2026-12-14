# 시장 분석 화면
import asyncio,time
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)));pg.on('console',lambda m:E.append('console:'+m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        t=time.time();await pg.evaluate("go('mkt')");await pg.wait_for_function("document.querySelector('#mkRtT tr')",timeout=20000);print('load',round(time.time()-t,2))
        print(await pg.inner_text('.kpis.mkk'))
        print(await pg.inner_text('#mkSrc'))
        await pg.screenshot(path='/tmp/m1.jpg',type='jpeg',quality=72,full_page=True)
        # 2019 비교 + 노선 클릭
        await pg.select_option('#mkCmp','19');await pg.wait_for_timeout(300)
        await pg.click('#mkRtT tr[data-mkrt]');await pg.wait_for_timeout(500)
        print('route',await pg.inner_text('.mknote'))
        await pg.locator('#mkRd').screenshot(path='/tmp/m2.jpg',type='jpeg',quality=72)
        t=time.time();await pg.click('#mkSc button[data-v="dom"]');await pg.wait_for_timeout(200);print('dom',round(time.time()-t,2),(await pg.inner_text('.kpis.mkk')).replace('\n',' | '))
        await pg.select_option('#mkYear','6');await pg.wait_for_timeout(300);print('2019 dom',(await pg.inner_text('.kpis.mkk')).replace('\n',' | '))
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
