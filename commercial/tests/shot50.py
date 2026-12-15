# 3.16.2: 항공포털 일자별 통계 가져오기 → 노선별 탑승률 · 지점 짝 보기
import os as _o,sys as _s
if not _o.path.exists('/tmp/grab.csv'):print('SKIP: 일회성 확인 시험 — 입력 파일(/tmp/grab.csv)이 없어 건너뜀(E3, 3.51.7)');_s.exit(0)
import asyncio,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':3000});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0]
            if '/sup/m/' in u: f='/tmp/ctest/out/sup/m/'+u.split('/sup/m/')[1]
            elif '/sup/' in u: f='/tmp/supfake2/'+u.split('/sup/')[1]
            else: return await r.continue_()
            if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
            return await r.fulfill(status=404)
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2000)
        await pg.evaluate("go('sup')");await pg.wait_for_timeout(5000)
        print('card0:',(await pg.inner_text('.spdpx'))[:150].replace('\n',' | '))
        await pg.click('#dpxOpen');await pg.wait_for_timeout(300)
        await pg.fill('#dpxF','2026-11-23');await pg.fill('#dpxT','2026-11-29')
        code=await pg.evaluate("decodeURIComponent(document.getElementById('dpxBm').getAttribute('href').slice(11))");print('grab code ok:',await pg.evaluate('c=>{try{new Function(c);return true}catch(e){return String(e)}}',code));await pg.set_input_files('#dpxFile','/tmp/grab.csv');await pg.wait_for_timeout(500)
        await pg.click('#dpxRead');await pg.wait_for_timeout(500)
        print('prev:',await pg.inner_text('#dpxMsg'))
        await pg.click('#dpxSave');await pg.wait_for_timeout(800);await pg.click('#dpxX');await pg.wait_for_timeout(800)
        print('card:',(await pg.inner_text('.spdpx'))[:700].replace('\n',' | '))
        await pg.locator('.spdpx').screenshot(path='/tmp/rw/dpx.png')
        await pg.evaluate("go('stn')");await pg.wait_for_timeout(800)
        print('stn pair head:',(await pg.inner_text('#stTbl'))[:160].replace('\n',' | '))
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(1000)
        await pg.evaluate("(document.querySelector('[data-sxv=rpt]')||[...document.querySelectorAll('#dash button')].find(b=>b.textContent.trim()==='보고서')).click()");await pg.wait_for_timeout(5000)
        t=await pg.inner_text('#rpView');i=t.find('노선 · 항공사별 탑승률(');print('rp msg:',t[i:i+200].replace('\n',' | '));j=t.find('노선 · 항공사별 탑승률(주간)');print('rp ax:',t[j:j+250].replace('\n',' | '))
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
