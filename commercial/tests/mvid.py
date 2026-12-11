import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        for nm,cfg,url in [('m',p.devices['Galaxy S9+'],'http://localhost:8765/'),('d',{'viewport':{'width':1440,'height':900}},'http://localhost:8765/'),('f',p.devices['Galaxy S9+'],'file:///home/claude/barchart2/dist/index.html')]:
            cx=await b.new_context(**cfg);pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.goto(url);await pg.wait_for_timeout(1500)
            await pg.click("#helpBtn");await pg.wait_for_timeout(300);await pg.click('#helpVid');await pg.wait_for_timeout(300)
            await pg.click('#vidList button[data-vk="2"]');await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'v_{nm}.png')
            if nm=='m':
                print('card href',await pg.get_attribute('.vidcard','href'),'| bar',(await pg.inner_text('#vidBar')).replace('\n',' / '))
                await pg.click('[data-vnext]');await pg.wait_for_timeout(300);print('next title',await pg.inner_text('#vidTitle'))
                await pg.click('[data-vinline]');await pg.wait_for_timeout(800);await pg.screenshot(path='v_m2.png');print('inline iframe',await pg.locator('#vidBox iframe').count())
                await pg.evaluate("window.scrollTo(0,0)");await pg.screenshot(path='v_m3.png',full_page=False)
            await cx.close()
        print('errs',E);await b.close()
asyncio.run(main())
