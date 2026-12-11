import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        cx=await b.new_context(viewport={'width':390,'height':700},device_scale_factor=1,is_mobile=True,has_touch=True)
        pg=await cx.new_page();pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)));pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1200)
        print('first page(mobile):',await pg.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.getAttribute('aria-selected')==='true').dataset.tab"));await pg.evaluate("go('chart')");await pg.wait_for_timeout(600)
        async def info(tag,sel):
            r=await pg.evaluate("""s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e);return {h:e.clientHeight,sh:e.scrollHeight,w:e.clientWidth,sw:e.scrollWidth,ov:c.overflowY}}""",sel);print(tag,sel,r)
        print('touch class:',await pg.evaluate("document.body.classList.contains('touch')"),'| doc w',await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]"))
        await info('chart','#chart')
        # 바를 손가락으로 쓸어도 선택 · 이동이 일어나지 않는지, 톡 치면 선택되는지
        box=await pg.locator('.bar').first.bounding_box();cxp=box['x']+box['width']/2;cyp=box['y']+box['height']/2
        await pg.touchscreen.tap(cxp,cyp);await pg.wait_for_timeout(300);print('tap selects:',await pg.locator('.bar.sel').count())
        await pg.evaluate("go('entry')");await pg.wait_for_timeout(400)
        print('modal lock:',await pg.evaluate("getComputedStyle(document.body).overflow"));await info('entry(collapsed)','#enIn');await info('entry(collapsed)','#enIn .entbl');await pg.screenshot(path='/tmp/m_entry.png')
        await pg.tap('#enCond');await pg.wait_for_timeout(200);await info('entry(open)','#enIn');await info('entry(open)','#enIn .entbl')
        await pg.evaluate("document.getElementById('enIn').scrollTo(0,9999)");await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/m_entry2.png')
        await pg.tap('#enCond');c=pg.locator('#enTbl input[data-c="0"]').first;await c.fill('88');await c.press('Enter');print('entry msg:',await pg.inner_text('#enMsg2'))
        await pg.tap('#enTab button[data-v="led"]');await pg.wait_for_timeout(300);await info('led','#enLed');await pg.evaluate("document.getElementById('enLed').scrollTo(0,400)");await pg.screenshot(path='/tmp/m_led.png')
        await pg.evaluate("go('chart')");print('unlock:',await pg.evaluate("getComputedStyle(document.body).overflow"))
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(500);await info('dash','#dsMain');await pg.screenshot(path='/tmp/m_dash.png');await pg.evaluate("document.getElementById('dsMain').scrollTo(0,700)");await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/m_dash2.png');await pg.evaluate("go('chart')")
        await pg.evaluate("go('sched');document.getElementById('cxForm').scrollIntoView()");await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/m_cx.png')
        print('doc w after:',await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]"));print('errs',errs);await b.close()
asyncio.run(main())
