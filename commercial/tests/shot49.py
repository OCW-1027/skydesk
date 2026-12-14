# 3.16.x: 시장 분석 실측 월(sup/m) · 공개 실적과 합쳐 탑승률 · 보고서 타사 탑승률 · 보고서체
import asyncio,os,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':3000});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0]
            if '/sup/m/' in u:
                f='/tmp/ctest/out/sup/m/'+u.split('/sup/m/')[1]
            elif '/sup/' in u:
                f='/tmp/supfake2/'+u.split('/sup/')[1]
            else: return await r.continue_()
            if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
            return await r.fulfill(status=404)
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2000)
        ym=(2026-2013)*12+10
        rows=[['ICN','NRT','KAL',ym,3000,3000,600000],['ICN','NRT','TWB',ym,900,900,150000],['ICN','NRT','JJA',ym,1200,1200,200000],['ICN','KIX','TWB',ym,600,600,95000],['ICN','KIX','KAL',ym,700,700,120000]]
        await pg.evaluate("r=>window.__tw.Store.set('mktPub',{list:[{rows:r,k:1,src:'test',at:Date.now(),nm:'시험'}]})",rows)
        await pg.reload();await pg.wait_for_timeout(2500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(9000)
        opts=await pg.evaluate("[...document.getElementById('mkTo').options].slice(-3).map(o=>o.value+':'+o.text)");print('to opts',opts)
        await pg.select_option('#mkFrom',str(ym));await pg.select_option('#mkTo',str(ym));await pg.wait_for_timeout(1500)
        print('kpi',(await pg.inner_text('.mkk'))[:200].replace('\n',' | '))
        print('note',(await pg.inner_text('.mksm'))[:300] if await pg.locator('.mksm').count() else 'no note')
        await pg.fill('#mkQ','NRT') if await pg.locator('#mkQ').count() else None;await pg.wait_for_timeout(500)
        print('rt',(await pg.inner_text('#mkRtT'))[:400].replace('\n',' | ') if await pg.locator('#mkRtT').count() else '')
        await pg.locator('#mkBody').screenshot(path='/tmp/rw/mk49.png')
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(1000)
        await pg.evaluate("(document.querySelector('[data-sxv=rpt]')||[...document.querySelectorAll('#dash button')].find(b=>b.textContent.trim()==='보고서')).click()");await pg.wait_for_timeout(6000)
        t=await pg.inner_text('#rpView')
        i=t.find('핵심 메시지');print('msgs:',t[i:i+700].replace('\n',' | '))
        j=t.find('타사 탑승률 —');print('lf:',t[j:j+300].replace('\n',' | '))
        print('tone check:', '잘 팔리는' in t, '실적 우수 노선' in t)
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
