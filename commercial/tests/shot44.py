import asyncio,sys
from playwright.async_api import async_playwright
PAGES=sys.argv[1:] or ['net']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pm=await b.new_page(viewport={'width':393,'height':850},device_scale_factor=2.75,is_mobile=True,has_touch=True)
        await pm.add_init_script('window.__SD_NOLOGIN__=true');await pm.goto('file:///home/claude/barchart2/dist/index.html#notour');await pm.wait_for_timeout(1500)
        for g in PAGES:
            await pm.evaluate(f"go('{g}')");await pm.wait_for_timeout(1200)
            r=await pm.evaluate("""(()=>{const W=393,o=[];document.querySelectorAll('body *').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;const r=e.getBoundingClientRect();if(r.width>0&&r.right>W+1){let p=e.parentElement,clip=false;while(p&&p!==document.body){const s=getComputedStyle(p);if(/(auto|scroll|hidden)/.test(s.overflowX)&&p.getBoundingClientRect().right<=W+1){clip=true;break;}p=p.parentElement;}if(!clip)o.push((e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].join('.'))+' '+Math.round(r.right)+' w'+Math.round(r.width));}});return [document.documentElement.scrollWidth,W,o.slice(0,12)]})()""")
            print(g,r)
            await pm.screenshot(path=f'/tmp/rw/m_{g}.png')
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
