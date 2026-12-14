# 근무표(3.25.0): 예시 자료 · 격자 · 점검 · 코드 입력 · 요청 · 확정 · 규칙 · 휴대폰
import asyncio,json
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1600,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        await pg.click('#grps button[data-g="tra"]');await pg.click('#tabSft');await pg.wait_for_timeout(400)
        print('empty',await pg.locator('#sfSample').count(),'stn',await pg.input_value('#sfStn'),'set',await pg.inner_text('#sfSetNm'))
        await pg.click('#sfSample');await pg.wait_for_timeout(600)
        rows=await pg.locator('#sfTbl tbody tr[data-eid]').count();print('rows',rows,'chk',(await pg.inner_text('.sfchh')).replace('\n',' '))
        await pg.screenshot(path='/tmp/sf1.png')
        # 코드 입력: 첫 직원 3일에 N1 → 이른 근무 연속 · 간격 등 경고
        eid=await pg.get_attribute('#sfTbl tbody tr[data-eid]','data-eid')
        await pg.click(f'#sfTbl tr[data-eid="{eid}"] td[data-d="3"]');await pg.keyboard.type('N1');await pg.wait_for_timeout(300)
        print('cell3',await pg.inner_text(f'#sfTbl tr[data-eid="{eid}"] td[data-d="3"]'))
        await pg.click(f'#sfTbl tr[data-eid="{eid}"] td[data-d="4"]');await pg.click('#sfPal button[data-pc="E1"]');await pg.wait_for_timeout(300)
        t=await pg.get_attribute(f'#sfTbl tr[data-eid="{eid}"] td[data-d="4"]','title');print('cell4 title',t.replace('\n',' | ')[:200])
        # 범위 선택 + 지우기 + 되돌리기
        await pg.click(f'#sfTbl tr[data-eid="{eid}"] td[data-d="10"]');await pg.click(f'#sfTbl tr[data-eid="{eid}"] td[data-d="12"]',modifiers=['Shift'])
        print('sel',await pg.inner_text('#sfSelN'));await pg.keyboard.press('Delete');await pg.wait_for_timeout(200)
        print('cleared',repr(await pg.inner_text(f'#sfTbl tr[data-eid="{eid}"] td[data-d="11"]')));await pg.click('#sfUndo');await pg.wait_for_timeout(200)
        print('undo',repr(await pg.inner_text(f'#sfTbl tr[data-eid="{eid}"] td[data-d="11"]')))
        # 요청 모드
        await pg.click('#sfMode button[data-m="r"]');await pg.click(f'#sfTbl tr[data-eid="{eid}"] td[data-d="20"]');await pg.click('#sfPal button[data-rq="O1"]');await pg.wait_for_timeout(200)
        print('req class',await pg.get_attribute(f'#sfTbl tr[data-eid="{eid}"] td[data-d="20"]','class'))
        await pg.click('#sfMode button[data-m="w"]')
        # 확정 시도(막음이 있으면 거부)
        await pg.click('#sfFix');await pg.wait_for_timeout(300);print('fix msg',await pg.inner_text('#sfMsg'),'| st',await pg.inner_text('#sfSt'))
        # 직원 totals sample
        print('totals row1',(await pg.inner_text(f'#sfTbl tr[data-eid="{eid}"] td.sft >> nth=2')),'h')
        # 탭들
        for t in ['req','emp','pat','need','rule']:
            await pg.click(f'#sfTab button[data-v="{t}"]');await pg.wait_for_timeout(250);print('tab',t,await pg.locator(f'#sf-{t} tr').count())
        await pg.screenshot(path='/tmp/sf_rule.png',full_page=False)
        # 규칙: 연속 근무 6 → 4, 막음으로
        await pg.select_option('#sf-rule tr[data-rk="consec"] select','B');await pg.fill('#sf-rule tr[data-rk="consec"] input[data-rv]','4');await pg.press('#sf-rule tr[data-rk="consec"] input[data-rv]','Tab');await pg.wait_for_timeout(200)
        await pg.click('#sfTab button[data-v="pat"]');await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/sf_pat.png')
        await pg.click('#sfTab button[data-v="emp"]');await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/sf_emp.png')
        await pg.click('#sfTab button[data-v="ros"]');await pg.wait_for_timeout(300);print('after rule chk',(await pg.inner_text('.sfchh')).replace('\n',' '))
        # 직원 통상시급 넣고 금액 열
        await pg.click('#sfTab button[data-v="emp"]');await pg.fill('#sf-emp tr[data-emp] input[data-f="wage"] >> nth=0','2000');await pg.press('#sf-emp tr[data-emp] input[data-f="wage"] >> nth=0','Tab');await pg.wait_for_timeout(200)
        await pg.click('#sfTab button[data-v="ros"]');await pg.wait_for_timeout(300);print('pay col',await pg.locator('#sfTbl th:has-text("추가 지급")').count())
        await pg.screenshot(path='/tmp/sf2.png')
        # CSV
        async with pg.expect_download() as dl:await pg.click('#sfCsv')
        d=await dl.value;print('csv',d.suggested_filename)
        # 다음 달 · 지난달 복사
        await pg.click('#sfNext');await pg.wait_for_timeout(300);await pg.click('#sfCopyPrev');await pg.wait_for_timeout(300);print('copy',await pg.inner_text('#sfMsg'))
        # 휴대폰
        m=await b.new_context(**p.devices['Galaxy S9+']);mp=await m.new_page();mp.on('pageerror',lambda e:E.append(str(e)))
        await mp.add_init_script('window.__SD_NOLOGIN__=true');await mp.goto(URL);await mp.wait_for_timeout(1500)
        await mp.evaluate("go('sft')");await mp.wait_for_timeout(400);await mp.click('#sfSample');await mp.wait_for_timeout(500);await mp.screenshot(path='/tmp/sf_m.png')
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
