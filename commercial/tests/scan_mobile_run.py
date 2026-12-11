import asyncio,json,sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'file:///home/claude/barchart2/dist/index.html'
W=int(sys.argv[2]) if len(sys.argv)>2 else 360
SCAN=open('/home/claude/barchart2/tests/scan_mobile.js').read()
PAGES=['todo','dash','entry','fare','gpl','net','slot','mkt','sup','chart','stn','srp','skp','rtk','sft','kpi','bud','live','sched','fleet','cfg']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();c=await b.new_context(viewport={'width':W,'height':780},device_scale_factor=1,is_mobile=True,has_touch=True);pg=await c.new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(2500)
        res={}
        async def scan(tag):
            r=await pg.evaluate(SCAN);res[tag]=r
        for pgid in PAGES:
            await pg.evaluate(f"go('{pgid}')");await pg.wait_for_timeout(1300)
            if pgid=='rtk':
                await pg.evaluate("(()=>{__tw.f().rtkSample(document.getElementById('rtkStn').value);go('todo');go('rtk');})()");await pg.wait_for_timeout(500)
            if pgid=='sft':
                await pg.evaluate("document.getElementById('sfSample')&&!document.getElementById('sfSample').hidden&&document.getElementById('sfSample').click()");await pg.wait_for_timeout(600)
            await scan(pgid)
            # 보기 전환 단추(.seg 안, data-v · data-t 등)
            segs=await pg.evaluate("""(()=>{const pgEl=[...document.querySelectorAll('#entry,#dash')].find(x=>!x.hidden)||document.querySelector('section.page:not([hidden])');if(!pgEl)return [];const L=[];pgEl.querySelectorAll('.seg').forEach((s,si)=>{if(!s.offsetParent)return;const bs=[...s.querySelectorAll(':scope>button')];if(bs.length<2||bs.length>9)return;bs.forEach((b,bi)=>{if(b.getAttribute('aria-pressed')!=='true')L.push([si,bi,(b.innerText||'').trim()]);});});return L.slice(0,40);})()""")
            for si,bi,tx in segs:
                ok=await pg.evaluate(f"""(()=>{{const pgEl=[...document.querySelectorAll('#entry,#dash')].find(x=>!x.hidden)||document.querySelector('section.page:not([hidden])');const s=[...pgEl.querySelectorAll('.seg')].filter(x=>x.offsetParent)[{si}];if(!s)return 0;const b=s.querySelectorAll(':scope>button')[{bi}];if(!b||b.disabled)return 0;b.click();return 1;}})()""")
                if not ok:continue
                await pg.wait_for_timeout(500);await scan(f'{pgid}/{tx}')
        print(json.dumps({'res':res,'E':E},ensure_ascii=False))
        await b.close()
asyncio.run(main())
