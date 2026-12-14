# 시장 분석 추가 분석: 회복률 · 공급 과잉 · 편당 공급석 · 수요 지수 · 도시로 묶기
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1440,'height':5000});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html#notour');await pg.wait_for_timeout(1500)
        await pg.evaluate("go('mkt')");await pg.wait_for_timeout(4000)
        #print('rec:',(await pg.inner_text('#mkRec'))[:300].replace('\n',' | '))
        print('over:',(await pg.inner_text('#mkOver'))[:400].replace('\n',' | '))
        #print('gauge:',(await pg.inner_text('#mkGauge'))[:300].replace('\n',' | '))
        await pg.select_option('#mkCmp','19');await pg.wait_for_timeout(2000)   # 3.17.1: 회복률 카드는 비교 2019년일 때만
        await pg.locator('#mkRec').screenshot(path='/tmp/rw/mk_rec.png')
        await pg.locator('#mkOver').screenshot(path='/tmp/rw/mk_over.png')
        await pg.locator('#mkGauge').screenshot(path='/tmp/rw/mk_gauge.png')
        await pg.click('#mkHmv button[data-v=idx]');await pg.wait_for_timeout(800)
        await pg.locator('#mkHm').screenshot(path='/tmp/rw/mk_idx.png')
        n0=await pg.inner_text('#mkRtN');await pg.fill('#mkQ','도쿄');await pg.wait_for_timeout(500);rk=await pg.evaluate("[...document.querySelectorAll('#mkRtT tr[data-mkrt]')].slice(0,6).map(r=>r.cells[0].innerText+' '+r.cells[1].innerText+' '+r.cells[6].innerText).join(' / ')")
        await pg.check('#mkCity');await pg.wait_for_timeout(1500)
        n1=await pg.inner_text('#mkRtN');await pg.fill('#mkQ','도쿄');await pg.wait_for_timeout(500);rk1=await pg.evaluate("[...document.querySelectorAll('#mkRtT tr[data-mkrt]')].slice(0,6).map(r=>r.cells[0].innerText+' '+r.cells[1].innerText+' '+r.cells[6].innerText).join(' / ')")
        print('routes',n0,'->',n1);print(rk);print(rk1)
        await pg.click('#mkQuick button[data-v=all]');await pg.wait_for_timeout(2000)
        print('new card(all, city):',(await pg.inner_text('#mkNew'))[:200].replace('\n',' | '))
        print('rec all:',(await pg.inner_text('#mkRec'))[:120].replace('\n',' | '))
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
