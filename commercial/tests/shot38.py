# 알림 창: 실시간 보기에서 바 조작 시 메뉴를 가리지 않는지
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':860});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        w0=await pg.evaluate("document.querySelector('.grps').getBoundingClientRect().width")
        await pg.evaluate("saveMsg") if 0 else None
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(600)
        await pg.select_option('#lvMode2','2');await pg.wait_for_timeout(800)
        await pg.click('.bar >> nth=3');await pg.wait_for_timeout(400)
        btn=pg.locator('[data-act="cnl"]:visible').first
        await btn.click();await pg.wait_for_timeout(400)
        on=await pg.evaluate("!!document.getElementById('toastBox')&&document.getElementById('toastBox').classList.contains('on')")
        txt=await pg.evaluate("document.getElementById('toastBox')?.textContent")
        sv=await pg.evaluate("document.getElementById('saveState').textContent")
        w1=await pg.evaluate("document.querySelector('.grps').getBoundingClientRect().width")
        await pg.screenshot(path='/tmp/notice.png')
        await pg.click('#toastBox .nx');await pg.wait_for_timeout(300)
        off=await pg.evaluate("!document.getElementById('toastBox').classList.contains('on')")
        print('btn',bool(btn),'on',on,'txt',txt,'save',sv,'grps',w0,w1,'closed',off,'errs',E)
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
