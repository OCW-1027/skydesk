# 3.16.0: 공급 동향 경쟁사 알림 · 기번 좌석표 · CSV · 주간 보고 실측 공급 · 오늘 할 일
import asyncio,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1440,'height':3000},accept_downloads=True);pg=await ctx.new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0]
            if '/sup/' in u:
                f='/tmp/supfake2/'+u.split('/sup/')[1]
                if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
                return await r.fulfill(status=404)
            await r.continue_()
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(3000)
        print('todo spa:',await pg.evaluate("[...document.querySelectorAll('#tdGrid .tcard h3')].map(h=>h.innerText.replace(/\\n/g,' ')).join(' / ')"))
        await pg.evaluate("go('sup')");await pg.wait_for_timeout(5000)
        print('alert:',(await pg.inner_text('.spal'))[:400].replace('\n',' | '))
        await pg.click('#spRegD summary');await pg.wait_for_timeout(800)
        print('reg:',(await pg.inner_text('#spRegB'))[:300].replace('\n',' | '))
        k1=await pg.inner_text('.spk')
        inp=pg.locator('#spRegB input[data-rsk^="T:KE|77W"]')
        print('ke77w inputs',await inp.count())
        if await inp.count():
            await inp.first.fill('291');await inp.first.dispatch_event('change');await pg.wait_for_timeout(800)
        print('kpi before/after:',k1[:60].replace('\n',' '),'||',(await pg.inner_text('.spk'))[:60].replace('\n',' '))
        print('reg open after:',await pg.evaluate("document.getElementById('spRegD').open"))
        async with pg.expect_download() as d: await pg.click('#spRawF')
        dl=await d.value;pth=await dl.path();print('raw csv:',dl.suggested_filename,open(pth,encoding='utf-8-sig').read()[:160].replace('\n',' | '))
        async with pg.expect_download() as d: await pg.click('#spCsvF')
        print('rt csv:',(await d.value).suggested_filename)
        await pg.locator('#spBody').screenshot(path='/tmp/rw/sp48.png')
        # 보고서
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(1500)
        await pg.evaluate("(document.querySelector('[data-sxv=rpt]')||[...document.querySelectorAll('#dash button')].find(b=>b.textContent.trim()==='보고서')).click()");await pg.wait_for_timeout(2500)
        t=await pg.inner_text('#rpView')
        i=t.find('시장 공급');print('report:',t[i:i+300].replace('\n',' | '))
        j=t.find('부록 6');print('ax6:',t[j:j+200].replace('\n',' | '))
        await pg.locator('#rpView').screenshot(path='/tmp/rw/rp48.png')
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
