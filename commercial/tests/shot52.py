# 3.17.0: 내장 항공포털 2024-09~2026-10 → 시장 분석 기본 기간 · 탑승률 · 추정 공급석
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await (await b.new_context(viewport={'width':1440,'height':2600})).new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route('**/raw.githubusercontent.com/**',lambda r:r.fulfill(status=404))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(2500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(6000)
        print('pubB',await pg.evaluate("JSON.stringify((window.MK||{}).pubB||null)"))
        print('sel',await pg.evaluate("[...document.querySelectorAll('select')].filter(x=>x.offsetParent&&/^20\\d\\d-/.test(x.value)).map(x=>x.id+'='+x.value).join(' ')"))
        t=await pg.evaluate("(()=>{const c=document.querySelector('[data-tab=mkt]');const p=document.getElementById('pMkt')||document.querySelector('section.on')||document.body;const cl=p.cloneNode(true);cl.querySelectorAll('select,option,script,style').forEach(x=>x.remove());return cl.innerText})()")
        print(t[:2500].replace('\n',' | '))
        await pg.screenshot(path='/tmp/rw/mk52.png',full_page=False)
        print('errors',E[:3]);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
