# 글자 크기 설정 확인
import asyncio,sys
from playwright.async_api import async_playwright
FZ=sys.argv[1] if len(sys.argv)>1 else '1.25';W=int(sys.argv[2]) if len(sys.argv)>2 else 1280
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':W,'height':860});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('cfg')");await pg.click(f'#segFz button[data-v="{FZ}"]');await pg.wait_for_timeout(600)
        for t in ['todo','dash','chart','cfg','sched']:
            await pg.evaluate(f"go('{t}')");await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'/tmp/fz_{t}_{W}.png')
        await pg.click('#helpBtn');await pg.wait_for_timeout(1200);await pg.screenshot(path=f'/tmp/fz_help_{W}.png')
        print('fz',await pg.evaluate("getComputedStyle(document.body).fontSize"),'errs',E)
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
