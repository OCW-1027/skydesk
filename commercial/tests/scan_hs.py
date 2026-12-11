# 각 화면에서 가로 스크롤이 생기는 상자 찾기
import asyncio,sys,json,os
FZ=os.environ.get('FZ')
from playwright.async_api import async_playwright
W=[int(x) for x in sys.argv[1:]] or [1280]
JS=r"""()=>{const out=[];document.querySelectorAll('body *').forEach(el=>{if(!el.offsetParent&&getComputedStyle(el).position!=='fixed')return;const cs=getComputedStyle(el);if(!/(auto|scroll)/.test(cs.overflowX))return;const d=el.scrollWidth-el.clientWidth;if(d<=2||el.clientWidth<40)return;
 if(el.closest('#chart,#kpis,.tabs,.netmap,#help,#prn'))return;
 let p=[],e=el;for(let i=0;i<4&&e&&e!==document.body;i++){p.unshift(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):''));e=e.parentElement;}
 const t=el.querySelector('table');out.push({path:p.join(' > '),over:d,cw:el.clientWidth,tbl:t?(t.id||t.className):''});});return out;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for w in W:
            pg=await b.new_page(viewport={'width':w,'height':900});E=[]
            pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
            if FZ:
                await pg.evaluate("go('cfg')");await pg.click(f'#segFz button[data-v="{FZ}"]');await pg.wait_for_timeout(500)
            for t in ['todo','dash','entry','fare','net','slot','mkt','chart','stn','live','sched','fleet','cfg']:
                await pg.evaluate(f"go('{t}')");await pg.wait_for_timeout(1500 if t=='mkt' else 700)
                # 화면 안의 하위 탭도 차례로
                SUB={'net':'ntTab','slot':'slTab','fare':'frTab','entry':'enTab','dash':'dsTab'}.get(t)
                vs=[None]
                if SUB: vs=await pg.evaluate(f"[...document.querySelectorAll('#{SUB} button')].map(b=>b.dataset.v)")
                seen=set()
                for v in vs:
                    if v: await pg.click(f'#{SUB} button[data-v="{v}"]');await pg.wait_for_timeout(500)
                    for r in await pg.evaluate(JS):
                        k=r['path']
                        if k in seen:continue
                        seen.add(k);print(w,t,v or '',r)
            print(w,'errs',E);await pg.close()
        await b.close()
asyncio.run(main())
