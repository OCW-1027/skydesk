import asyncio,re,sys
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        cx=await b.new_context(viewport={'width':1440,'height':900});pg=await cx.new_page()
        await pg.goto(URL);await pg.wait_for_timeout(1500)
        await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.click('#tmTab button[data-v="users"]')
        await pg.fill('#usNm','오창우');await pg.fill('#usDept','도쿄지사');await pg.click('#usSave');await pg.wait_for_timeout(400)
        for (w,h,n) in [(390,844,'a'),(360,640,'b'),(844,390,'c'),(768,1024,'d'),(1440,900,'e')]:
            await pg.set_viewport_size({'width':w,'height':h});await pg.reload();await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'ml_{n}.png')
            if n=='a':
                await pg.click('#lgForgotL');await pg.wait_for_timeout(200);await pg.screenshot(path='ml_a2.png',full_page=True)
        await b.close()
asyncio.run(main())
