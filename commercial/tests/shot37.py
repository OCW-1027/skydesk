# 처음 안내
import asyncio,sys
from playwright.async_api import async_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1280
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':W,'height':860});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#tour');await pg.wait_for_timeout(2600)
        print('hint',await pg.evaluate("!!document.getElementById('tourHint')&&!document.getElementById('tourHint').hidden"));await pg.click('#tourHintGo');await pg.wait_for_timeout(500)
        print('card',await pg.evaluate("!!document.getElementById('tourCard')&&!document.getElementById('tourCard').hidden"))
        for i in range(5):
            await pg.screenshot(path=f'/tmp/tour{i}_{W}.png')
            print(i,await pg.evaluate("document.querySelector('#tourCard b').textContent"),await pg.evaluate("document.querySelector('.tabs button[aria-selected=true]')?.textContent"))
            if i<4: await pg.click('#tourCard [data-tr=next]');await pg.wait_for_timeout(500)
        await pg.click('#tourCard .pri');await pg.wait_for_timeout(500)
        print('closed',await pg.evaluate("document.getElementById('tourCard').hidden"),await pg.evaluate("curPage?1:0") if 0 else '')
        await pg.reload();await pg.wait_for_timeout(2600)
        print('after reload shown',await pg.evaluate("!!document.getElementById('tourCard')&&!document.getElementById('tourCard').hidden"))
        await pg.evaluate("go('cfg')");await pg.click('#tourAgain');await pg.wait_for_timeout(400)
        print('again',await pg.evaluate("!document.getElementById('tourCard').hidden"))
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300)
        print('esc',await pg.evaluate("document.getElementById('tourCard').hidden"),'errs',E)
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
