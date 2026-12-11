import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        m=await b.new_context(**p.devices['iPhone 13']);pg=await m.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        cdp=await m.new_cdp_session(pg);await cdp.send('Emulation.setCPUThrottlingRate',{'rate':6})
        await pg.goto('http://localhost:8765/',wait_until='commit');await pg.wait_for_timeout(250);await pg.screenshot(path='ml_s1.png')
        await pg.wait_for_timeout(5000);print('login hidden (no acc):',await pg.evaluate("document.getElementById('login').hidden"),await pg.evaluate("document.getElementById('login').className"))
        print('errs',E);await b.close()
asyncio.run(main())
