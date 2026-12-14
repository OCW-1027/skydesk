import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':1600,'height':1000})
        errs=[]
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1200);await pg.evaluate("go('chart')");await pg.fill('#dDate','2026-11-27');await pg.dispatch_event('#dDate','change');await pg.wait_for_timeout(300)
        await pg.evaluate("go('entry')")
        await pg.select_option('#enStn','FUK');await pg.select_option('#enSpan','90');await pg.wait_for_timeout(300)
        print('entry:',await pg.inner_text('#enMsg'))
        cell=pg.locator('#enTbl input[data-c="0"]').first;await cell.fill('91');await cell.press('Enter')
        await pg.select_option('#enItem','grp');await pg.wait_for_timeout(200)
        # open dialog on TW203 first date
        await pg.evaluate("(()=>{const b=[...document.querySelectorAll('.gcell')].find(x=>x.dataset.g==='TW203|2026-11-27|ICN');b.click();})()")
        await pg.fill('#gNm','하나여행 블록');await pg.fill('#gS','30');await pg.check('#gRange');await pg.fill('#gT','2026-12-31');
        for d in ['2','4','6','7']: await pg.uncheck(f'#gDow input[value="{d}"]')
        await pg.click('#gAdd');await pg.wait_for_timeout(200)
        await pg.select_option('#gTy','I');await pg.fill('#gNm','OO전자 인센티브');await pg.fill('#gS','45');await pg.uncheck('#gNn');await pg.click('#gAdd');await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/g_dialog.png')
        await pg.click('#gClose');await pg.wait_for_timeout(200)
        print('entry grp:',await pg.inner_text('#enMsg'))
        await pg.screenshot(path='/tmp/g_entry.png')
        # ledger tab: add entry
        await pg.click('#enTab button[data-v="led"]');await pg.select_option('#lgStn','FUK');await pg.select_option('#lgFn','TW204|FUK')
        await pg.fill('#lgNm','하나여행 블록(복편)');await pg.fill('#lgS','30');await pg.fill('#lgF','2026-12-01');await pg.fill('#lgT','2027-02-28');await pg.click('#lgSave');await pg.wait_for_timeout(200)
        print('ledger:',await pg.inner_text('#lgMsg'),'|',await pg.inner_text('#lgCount'))
        await pg.screenshot(path='/tmp/g_ledger.png')
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(400)
        print('kpi:',(await pg.inner_text('#kpis')).replace('\n',' ')[150:330])
        print('issues:',[t.replace('\n',' ') for t in await pg.locator('#issues li').all_inner_texts()][:4])
        await pg.click('#segView button[data-v="sales"]')
        await pg.evaluate("(()=>{const el=[...document.querySelectorAll('.bar')].find(x=>x.dataset.id==='TW203|2026-11-27|ICN');el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:5,clientY:5}));el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));})()")
        await pg.wait_for_timeout(200);t=(await pg.inner_text('#detail')).replace('\n',' ');i=t.find('블록·인센티브');print('detail:',t[i:i+90])
        print('chips N:',await pg.locator('.bar em.nn').count(),'G:',await pg.locator('.bar em.gok').count())
        await pg.locator('#drawer').screenshot(path='/tmp/g_detail.png')
        print('errs:',errs)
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
