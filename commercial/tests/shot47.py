# 공급 동향(최신) 탭
import asyncio,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':5200});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0]
            if '/sup/' in u:
                f='/tmp/supfake/'+u.split('/sup/')[1]
                if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
                return await r.fulfill(status=404)
            await r.continue_()
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(4000)
        print('banner:',await pg.inner_text('.mksupbn'))
        await pg.click('#mkGoSup');await pg.wait_for_timeout(5000)
        print('tab on:',await pg.evaluate("document.getElementById('tabSup').getAttribute('aria-selected')"),'| src:',await pg.inner_text('#spSrc'))
        print('kpi:',(await pg.inner_text('.spk')).replace('\n',' | '))
        print('chg:',(await pg.inner_text('#spChg'))[:400].replace('\n',' | '))
        await pg.locator('#spBody').screenshot(path='/tmp/rw/sp_all.png')
        await pg.click('#spRtT tr[data-sprt]');await pg.wait_for_timeout(800)
        print('rd:',(await pg.inner_text('#spRd'))[:300].replace('\n',' | '))
        await pg.click('#spDays button[data-v=c]');await pg.wait_for_timeout(500)
        await pg.click('#spSc button[data-v=dom]');await pg.wait_for_timeout(500);print('dom kpi:',(await pg.inner_text('.spk'))[:80].replace('\n',' | '))
        await pg.evaluate("document.getElementById('helpBtn').click()");await pg.wait_for_timeout(500)
        print('help toc has sup:',await pg.evaluate("[...document.querySelectorAll('#help .htoc button, #help button')].some(b=>b.textContent.includes('공급 동향'))"))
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
