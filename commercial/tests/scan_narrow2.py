import asyncio
from playwright.async_api import async_playwright
exec(open('tests/scan_narrow.py').read().split('async def main')[0])
STEPS=[("dash-pace","go('dash');document.querySelector('#dsTab button[data-v=pace]').click()"),
("dash-agy","document.querySelector('#dsTab button[data-v=agy]').click()"),
("dash-prof","document.querySelector('#dsTab button[data-v=prof]').click()"),
("dash-tgt","document.querySelector('#dsTab button[data-v=tgt]').click()"),
("dash-rpt-M","document.querySelector('#dsTab button[data-v=rpt]').click();document.getElementById('rpK').value='M';document.getElementById('rpK').dispatchEvent(new Event('change'))"),
("fare-one","document.getElementById('dsClose')&&document.getElementById('dsClose').click();go('fare');document.querySelector('#frTab button[data-v=one]').click()"),
("fare-cfg","document.querySelector('#frTab button[data-v=sv]').click();document.getElementById('svCfgBtn').click()"),
("mkt-cfg","go('mkt');document.getElementById('mkCfgBtn').click()"),
("mkt-pub","document.querySelectorAll('.gdlg:not([hidden]) .btn').forEach(b=>{if(/닫기/.test(b.textContent))b.click()});document.getElementById('mkPubBtn').click()"),
("team","document.querySelectorAll('.gdlg:not([hidden]) .btn').forEach(b=>{if(/닫기/.test(b.textContent))b.click()});go('todo');document.getElementById('teamBtn').click()"),
("chart-det","document.querySelectorAll('.gdlg:not([hidden]) .btn').forEach(b=>{if(/닫기/.test(b.textContent))b.click()});go('chart');document.querySelector('.bar').click()"),
("slot-use","go('slot');document.querySelector('#slTab button[data-v=use]').click()"),
("slot-chk","document.querySelector('#slTab button[data-v=chk]').click()"),
("net-rng","go('net');document.querySelectorAll('#ntTab button').forEach((b,i)=>{if(i==1)b.click()})"),
]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pm=await b.new_page(viewport={'width':393,'height':850},device_scale_factor=2,is_mobile=True,has_touch=True);E=[];pm.on('pageerror',lambda e:E.append(str(e)))
        await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto('file:///home/claude/barchart2/dist/index.html#notour');await pm.wait_for_timeout(1500)
        for nm,js in STEPS:
            try: await pm.evaluate(js)
            except Exception as e: print(nm,'STEP ERR',str(e)[:80]);continue
            await pm.wait_for_timeout(1200)
            r=await pm.evaluate(JS,nm);w=await pm.evaluate("document.documentElement.scrollWidth")
            print(nm,len(r),'sw',w);[print('   ',x) for x in r]
        print('errs',E[:3]);await b.close()
asyncio.run(main())
