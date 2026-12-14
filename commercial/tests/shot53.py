# 3.18.0: 홈(현황 띠 · 확인 필요 · 오른쪽 요약) · 공항 기상 · 아침 브리핑 · 지점 현황 기상
import asyncio,os,sys
from playwright.async_api import async_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1440;H=int(sys.argv[2]) if len(sys.argv)>2 else 900
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':W,'height':H});pg=await ctx.new_page();E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        async def route(r):
            u=r.request.url.split('?')[0];base='/live-data/'
            if base in u:
                rel=u.split(base)[1]
                for root in ['/tmp/ctw/out/','/tmp/supfake2/../supfake2/']:
                    f=root+rel
                    if rel.startswith('sup/'): f='/tmp/supfake2/'+rel[4:]
                    if os.path.exists(f): return await r.fulfill(path=f,headers={'Access-Control-Allow-Origin':'*'})
                return await r.fulfill(status=404)
            await r.continue_()
        await pg.route('**/raw.githubusercontent.com/**',route)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(4500)
        print('page:',await pg.evaluate("document.querySelector('#tabs [aria-selected=true]')?.textContent"),'grp:',await pg.evaluate("document.querySelector('#grps [aria-pressed=true]')?.textContent"))
        print('kpi:',(await pg.inner_text('#hmKpi')).replace('\n',' | '))
        print('list:',(await pg.inner_text('#tdGrid'))[:600].replace('\n',' | '))
        print('side:',(await pg.inner_text('#hmSide'))[:500].replace('\n',' | '))
        print('scrollH',await pg.evaluate("document.documentElement.scrollHeight"),'viewport',H)
        await pg.screenshot(path=f'/tmp/rw/home_{W}.png',full_page=True)
        await pg.click('#hmBrief');await pg.wait_for_timeout(600)
        print('brief:',(await pg.inner_text('#brfBody'))[:900].replace('\n',' | '))
        await pg.locator('#brf .gbox').screenshot(path='/tmp/rw/brief.png')
        await pg.click('#brfClose')
        await pg.click('#hmRole button[data-v=ops]');await pg.wait_for_timeout(500)
        print('ops list:',(await pg.inner_text('#tdGrid'))[:300].replace('\n',' | '))
        await pg.evaluate("go('stn')");await pg.wait_for_timeout(1500)
        print('stnwx:',(await pg.inner_text('#stWx'))[:300].replace('\n',' | '))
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
