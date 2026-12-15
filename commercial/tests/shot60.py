# 사용법 영상 창(빌드 3.24.3): 휴대폰 손가락 밀기로 장 목록 끝까지 내려가는지 · 표지 카드 · 다음 장 · 태블릿 목록 스크롤
import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def drag(cdp,x,y,d):
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for i in range(1,21):
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-i*d/20}]});await asyncio.sleep(0.016)
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--touch-events=enabled']);E=[]
        for dev in ['Galaxy S9+','iPhone 13','Galaxy Tab S4 landscape']:
            cx=await b.new_context(**p.devices[dev]);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.goto(URL);await pg.wait_for_timeout(1500)
            await pg.click('#helpBtn');await pg.wait_for_timeout(300);await pg.click('#helpVid');await pg.wait_for_timeout(600)
            cdp=await cx.new_cdp_session(pg)
            card=await pg.locator('#vidBox .vidcard').count()
            for i in range(6):
                r=await pg.evaluate("(()=>{const r=document.getElementById('vidList').getBoundingClientRect();return [r.x+r.width/2,Math.min(innerHeight-60,r.bottom-20)]})()")
                await drag(cdp,r[0],r[1],300);await pg.wait_for_timeout(250)
            last=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#vidList button')].pop().getBoundingClientRect();return b.bottom<=innerHeight+1&&b.top>=0})()")
            print(dev,'| card',card,'| last chapter visible after swipe:',last)
            await cx.close()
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
