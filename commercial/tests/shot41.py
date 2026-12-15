# 경쟁사 남은 좌석 조사 → 예약률 추정, 보고서 반영
import asyncio
import os
from pathlib import Path
URL = os.getenv('SD_URL') or (Path(__file__).resolve().parents[1]/'dist/index.html').as_uri()
from playwright.async_api import async_playwright
async def main():
    Path('/tmp/rw').mkdir(exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':2400});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL+'#notour');await pg.wait_for_timeout(1500)
        r=await pg.evaluate("(()=>{const x=__tw.x;return 1})()")
        await pg.evaluate("go('fare')");await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('#frTab button[data-v=sv]')&&document.querySelector('#frTab button[data-v=sv]').click()");await pg.wait_for_timeout(600)
        print('lf cells:',await pg.evaluate("[...document.querySelectorAll('.svlf')].slice(0,4).map(x=>x.innerText).join(' || ')"))
        print('ls inputs:',await pg.evaluate("document.querySelectorAll('.svls').length"))
        await pg.locator('#svGrid .svcard').first.screenshot(path='/tmp/rw/sv_seat.png')
        # 보고서
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(500);await pg.click('#dsTab button[data-v="rpt"]');await pg.wait_for_timeout(700)
        print('msgs:',await pg.evaluate("document.querySelector('.rpmsg').innerText"))
        print('comp tbl rows:',await pg.evaluate("[...document.querySelectorAll('.rpapx table')].map(t=>t.rows.length).join(',')"))
        await pg.wait_for_selector('.rpapx section')
        rect=await pg.evaluate('''()=>{
          const e=[...document.querySelectorAll('.rpapx section')].at(-1);
          e.scrollIntoView({block:'center',behavior:'instant'});
          const {x,y,width,height}=e.getBoundingClientRect();
          return {x,y,width,height}}''')
        assert rect['height']>0
        await pg.screenshot(path='/tmp/rw/rp_comp.png',clip=rect)
        print('errs',E)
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
