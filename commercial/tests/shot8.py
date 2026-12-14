import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[];pg=await b.new_page(viewport={'width':1500,'height':950})
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1000)
        await pg.evaluate("""(()=>{DB.ui.me='시험';const a=dnum('2026-12-01'),L=genLegs(a*1440,(a+31)*1440).filter(l=>l.from==='FUK'||l.to==='FUK');
          const snaps=['2026-10-01','2026-10-15','2026-11-01','2026-11-10','2026-11-20','2026-11-27'];L.forEach((l,i)=>{const s=seatsOf(l);snaps.forEach((sn,k)=>setBooked(l,{b:Math.round(s*(0.15+0.12*k+(i%7)*0.01)),fr:150000+i%5*8000},sn));});
          setTgt('FUK–ICN','2026-12',{lf:88,pax:40000,rev:7.2e9});})()""")
        await pg.evaluate("go('dash')");await pg.select_option('#dsSpan','m1');await pg.select_option('#dsStn','FUK');await pg.wait_for_timeout(500)
        print(await pg.inner_text('#dsState'));print((await pg.inner_text('#dsK')).replace('\n',' '))
        await pg.hover('#dsC3 .hit',position={'x':300,'y':80});await pg.wait_for_timeout(150);print('tip:',(await pg.inner_text('#dsTip')).replace('\n',' '))
        await pg.locator('#dsMain .dsgrid').screenshot(path='/tmp/d_curve.png')
        await pg.select_option('#dsGrp','month');await pg.wait_for_timeout(300);print('month row:',(await pg.locator('#dsTbl tr').nth(1).inner_text()).replace('\t',' | '))
        print('hdr:',(await pg.locator('#dsTbl tr').nth(0).inner_text()).replace('\t',' | ').replace('\n',''))
        print('errs:',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
