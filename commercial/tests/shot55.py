# 수익 관리(빌드 3.19.0): 탑승률 예측 · 노쇼 · 초과 예약 · 단체 · 인센티브 진행 관리
import asyncio,sys
from playwright.async_api import async_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1440
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':W,'height':1000});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1800)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelector('#dsTab button[data-v=fc]').click()");await pg.wait_for_timeout(1500)
        print('fc kpi:',(await pg.inner_text('#fcBody .kpis')).replace('\n',' | ')[:300])
        n=await pg.locator('#fcBody [data-rme]').count();print('low rows',n)
        await pg.select_option('#fcGrp','week');await pg.wait_for_timeout(800);print('grp week rows',await pg.locator('#fcBody table.rmt').first.locator('tr').count())
        if n:
            await pg.locator('#fcBody [data-rme]').first.click();await pg.wait_for_timeout(600);print('entry open',await pg.evaluate("!document.getElementById('entry').hidden"),await pg.input_value('#enQ'))
            await pg.evaluate("go('dash')");await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#dsTab button[data-v=ns]').click()");await pg.wait_for_timeout(1200)
        print('ns kpi:',(await pg.inner_text('#nsBody .kpis')).replace('\n',' | ')[:300])
        await pg.select_option('#nsRisk','1');await pg.wait_for_timeout(800);print('risk1 first row:',(await pg.inner_text('#nsBody table.rmt tr:nth-child(3)')).replace('\t',' ')[:160])
        await pg.screenshot(path=f'/tmp/s55_ns_{W}.png',full_page=True)
        await pg.evaluate("go('gpl')");await pg.wait_for_timeout(700)
        print('gp sample:',await pg.inner_text('#gpMsg0'))
        dis=await pg.evaluate("[...document.querySelectorAll('#gpTbl select')].filter(x=>x.disabled).length");await pg.select_option('#gpTbl select >> nth=0','cnf');await pg.wait_for_timeout(300);print('sample select disabled',dis,'→',await pg.evaluate("document.querySelector('#gpTbl select').value"))
        await pg.click('#gpTbl [data-gpe] >> nth=0');await pg.wait_for_timeout(300);print('sample view dlg',await pg.evaluate("!document.getElementById('gpDlg').hidden"),await pg.inner_text('#gpEditing'));await pg.click('#gpClose')
        await pg.click('#gpNew');await pg.wait_for_timeout(200)
        await pg.select_option('#gpFTy','I');await pg.fill('#gpNm','시험 인센티브');await pg.fill('#gpAg','가나투어')
        fk=await pg.evaluate("document.querySelector('#gpFn option').value");await pg.select_option('#gpFn',fk)
        d=await pg.evaluate("(k=>{const [fn,fr]=k.split('|');for(let x=20;x<80;x++){const d=__tw.day(x);if(__tw.fnOp(fn,fr,d))return d;}return ''})('"+fk+"')");d2=await pg.evaluate("(()=>{const t=new Date(Date.now()+2*864e5);return t.toISOString().slice(0,10)})()")
        await pg.fill('#gpF',d);await pg.fill('#gpS','30');await pg.fill('#gpFare','250000');await pg.select_option('#gpFSt','quo');await pg.fill('#gp_dq',d2);await pg.fill('#gpItg','25');await pg.fill('#gpIrb','10000');await pg.fill('#gpIfc','15')
        await pg.click('#gpFSave');await pg.wait_for_timeout(500);print('save: dlg closed',await pg.evaluate("document.getElementById('gpDlg').hidden"),'|',await pg.inner_text('#gpMsg0'))
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(1000)
        await pg.evaluate("document.querySelector('[data-more]')&&document.querySelector('[data-more]').textContent.includes('나머지')&&document.querySelector('[data-more]').click()");await pg.wait_for_timeout(300)
        g=await pg.query_selector('#tdGrid [data-tgp]');print('home gdl item',bool(g),await g.evaluate("e=>e.closest('.hmi').innerText.replace(/\\n/g,' ')") if g else '')
        if g:
            await g.click();await pg.wait_for_timeout(600);print('→ gpl visible',await pg.evaluate("!document.getElementById('pGpl').hidden"))
        else: await pg.evaluate("go('gpl')")
        await pg.wait_for_timeout(400)
        print('row:',(await pg.inner_text('#gpTbl tr:nth-child(2)')).replace('\n',' ').replace('\t',' ')[:200])
        await pg.select_option('#gpTbl [data-gps]','nam');await pg.wait_for_timeout(400);print('stage→명단 ok flag:',await pg.evaluate("Object.values(__tw.Store?{}:{}).length"),await pg.inner_text('#gpFun'))
        await pg.screenshot(path=f'/tmp/s55_gp_{W}.png',full_page=True)
        await pg.select_option('#gpSt button' if False else '#gpTy','I');await pg.wait_for_timeout(200)
        await pg.click('#gpSt button[data-v="all"]');await pg.wait_for_timeout(300);print('all rows',await pg.locator('#gpTbl tr').count()-1)
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(1200)
        print('home cats:',await pg.evaluate("[...new Set([...document.querySelectorAll('.hmc')].map(e=>e.textContent))].join('|')"))
        await pg.evaluate("document.querySelector('[data-more]')&&document.querySelector('[data-more]').textContent.includes('나머지')&&document.querySelector('[data-more]').click()");await pg.wait_for_timeout(300)
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(500);print('admin guest form hidden',await pg.evaluate("document.getElementById('gpForm').hidden"),await pg.evaluate("getComputedStyle(document.getElementById('gpForm')).display"))
        print('hscroll',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
        print('errs',E[:3]);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
