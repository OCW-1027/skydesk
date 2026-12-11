import asyncio,sys
from playwright.async_api import async_playwright
U=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8765/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        cx=await b.new_context(**p.devices['Galaxy S9+']);pg=await cx.new_page()
        await pg.goto(U);await pg.wait_for_timeout(1500)
        await pg.click('#helpBtn');await pg.wait_for_timeout(300);await pg.click('#helpVid');await pg.wait_for_timeout(800)
        cdp=await cx.new_cdp_session(pg)
        S="(()=>{const v=document.getElementById('vid');const bx=v.querySelector('.vidbox');return [v.scrollTop,v.scrollHeight,v.clientHeight,bx.scrollTop,bx.scrollHeight,bx.clientHeight,getComputedStyle(v).overflowY,getComputedStyle(bx).overflowY].join(' ')})()"
        print('before',await pg.evaluate(S))
        for i in range(4):
            await cdp.send('Input.synthesizeScrollGesture',{'x':150,'y':600,'yDistance':-400,'gestureSourceType':'touch','speed':1200})
        await pg.wait_for_timeout(500);print('after',await pg.evaluate(S))
        await pg.screenshot(path='/tmp/vs.png')
        await b.close()
asyncio.run(main())
