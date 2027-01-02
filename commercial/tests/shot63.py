# 근무표 예시 자료 지우기 · 이번 달 비우기(3.25.4)
import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];pg=await b.new_page(viewport={'width':1500,'height':900});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        await pg.evaluate("go('sft')");await pg.wait_for_timeout(300);await pg.click('#sfSample');await pg.wait_for_timeout(500)
        # 직접 입력한 직원 1명 + 근무 1칸
        await pg.click('#sfTab button[data-v="emp"]');await pg.click('#sfEmpAdd');await pg.wait_for_timeout(200)
        await pg.click('#sfTab button[data-v="ros"]');await pg.wait_for_timeout(300)
        rows=await pg.locator('#sfTbl tbody tr[data-eid]').count();print('rows before',rows,'btn visible',await pg.is_visible('#sfSmpClr'))
        mine=await pg.evaluate("[...document.querySelectorAll('#sfTbl tbody tr[data-eid]')].find(r=>r.innerText.includes('새 직원')).dataset.eid")
        await pg.click(f'#sfTbl tr[data-eid="{mine}"] td[data-d="2"]');await pg.click('#sfPal button[data-pc="D1"]');await pg.wait_for_timeout(200)
        # 이번 달 비우기 → 되돌리기
        await pg.click('#sfClrM');await pg.wait_for_timeout(200);await pg.click('#cfmOk');await pg.wait_for_timeout(300);print('clear month',await pg.inner_text('#sfMsg'))
        await pg.click('#sfUndo');await pg.wait_for_timeout(300);print('undo cell',await pg.inner_text(f'#sfTbl tr[data-eid="{mine}"] td[data-d="2"]'))
        # 예시 지우기: 직원 · 칸 지움, 패턴은 남김(취소)
        await pg.click('#sfSmpClr');await pg.wait_for_timeout(200);await pg.click('#cfmOk');await pg.wait_for_timeout(400)
        await pg.click('#cfmNo') if await pg.is_visible('#cfm') else None;await pg.wait_for_timeout(300)
        rows=await pg.locator('#sfTbl tbody tr[data-eid]').count();print('rows after',rows,'my cell',await pg.inner_text(f'#sfTbl tr[data-eid="{mine}"] td[data-d="2"]'),'btn visible',await pg.is_visible('#sfSmpClr'))
        await pg.click('#sfTab button[data-v="pat"]');await pg.wait_for_timeout(200);print('patterns kept',await pg.locator('#sf-pat tr[data-pat]').count())
        await pg.click('#sfTab button[data-v="need"]');await pg.wait_for_timeout(200);print('need cleared',await pg.evaluate("[...document.querySelectorAll('#sf-need input')].filter(i=>i.value!=='').length"))
        # 다시 열어도 그대로
        await pg.reload();await pg.wait_for_timeout(1500);await pg.evaluate("go('sft')");await pg.wait_for_timeout(300);await pg.click('#sfTab button[data-v="ros"]');await pg.wait_for_timeout(300)
        print('after reload rows',await pg.locator('#sfTbl tbody tr[data-eid]').count())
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
