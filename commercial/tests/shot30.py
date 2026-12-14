# 시장 분석: 국가(지역 묶음) · 도시(국가 묶음) 필터
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':900});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1200)
        await pg.evaluate("go('mkt')");await pg.wait_for_function("document.querySelector('#mkRtT tr')")
        print('cty groups',await pg.evaluate("[...document.querySelectorAll('#mkCty optgroup')].map(g=>g.label+':'+[...g.children].slice(0,4).map(o=>o.text).join('/')).join(' | ')"))
        print('ap groups',await pg.evaluate("[...document.querySelectorAll('#mkAp optgroup')].slice(0,4).map(g=>g.label+':'+[...g.children].slice(0,5).map(o=>o.text).join('/')).join(' | ')"))
        await pg.select_option('#mkCty','JP');await pg.wait_for_timeout(300)
        print('JP ap',await pg.evaluate("[...document.querySelectorAll('#mkAp option')].slice(0,8).map(o=>o.text).join('/')"))
        await pg.select_option('#mkAp','FUK');await pg.wait_for_timeout(300)
        print(await pg.inner_text('.mknote'));print((await pg.inner_text('.kpis.mkk')).replace('\n',' | ')[:200])
        await pg.click('#mkSc button[data-v="dom"]');await pg.wait_for_timeout(300)
        print('dom ap',await pg.evaluate("[...document.querySelectorAll('#mkAp option')].slice(0,10).map(o=>o.text).join('/')"))
        await pg.select_option('#mkAp','GMP');await pg.wait_for_timeout(300);print((await pg.inner_text('.kpis.mkk')).replace('\n',' | ')[:120])
        await pg.click('#mkSc button[data-v="intl"]');await pg.wait_for_timeout(300)
        await pg.click('#mkDim button[data-v="ap"]');await pg.wait_for_timeout(300);await pg.click('[data-mkq]');await pg.wait_for_timeout(300);print(await pg.inner_text('.mknote'))
        await pg.screenshot(path='/tmp/m4.jpg',type='jpeg',quality=70,clip={'x':0,'y':40,'width':1440,'height':330})
        print('errs',E);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
