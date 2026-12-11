import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pm=await b.new_page(viewport={'width':412,'height':900},device_scale_factor=2);pm.on('pageerror',lambda e:E.append(str(e)))
        await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto('file:///home/claude/barchart2/dist/index.html#notour');await pm.wait_for_timeout(1500)
        await pm.evaluate("go('dash')");await pm.wait_for_timeout(500);await pm.evaluate("document.querySelector('#dsTab button[data-v=rpt]').click()");await pm.wait_for_timeout(700)
        r=await pm.evaluate("(()=>{const s=document.querySelector('.rpsheet').getBoundingClientRect(),w=document.querySelector('.rpwrap');return [s.left,s.right,innerWidth,w.scrollWidth,w.clientWidth,[...document.querySelectorAll('.rpsheet table.rpt')].map(t=>Math.round(t.getBoundingClientRect().right)).slice(0,4)]})()")
        print(r)
        await pm.evaluate("document.querySelector('.rpwrap').scrollIntoView()");await pm.screenshot(path='/tmp/rw/mob1.png')
        await pm.evaluate("document.querySelector('.rpreg').scrollIntoView()");await pm.screenshot(path='/tmp/rw/mob2.png')
        print('errs',E);await b.close()
asyncio.run(main())
