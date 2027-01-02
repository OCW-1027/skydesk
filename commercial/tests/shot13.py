import asyncio
from playwright.async_api import async_playwright
import os as _os
HERE=_os.path.dirname(_os.path.abspath(__file__))
URL='file://'+_os.path.abspath(_os.path.join(HERE,'..','dist','index.html')).replace('\\','/')
FAKE=open(_os.path.join(HERE,'shot6.py'),encoding='utf-8').read().split('FAKE="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[];cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script(FAKE);pg=await cx.new_page()
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None);pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL if URL.startswith('file:///') else URL.replace('file://','file:///'));await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(600)   # 3.33.1: 상대 경로 · DB 준비 대기(GPT 21차 — Windows)
        await pg.evaluate("DB.ui.me='김대리'");await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.wait_for_timeout(200)
        dev=await pg.evaluate("DB.ui.dev")
        # 예전 방식 내 파일 + 떠난 사람(박과장) 기록을 미리 넣어 둠
        await pg.evaluate("""d=>{window.__files['입력_김대리_'+d+'_2026-12.json']={txt:JSON.stringify({type:'tw-hub-data',ver:1,by:'김대리',dev:d,sales:{'TW203|2026-12-05|ICN':{'2026-11-01':{b:50,u:5,by:'김대리'}}},n:1,mu:5}),lm:Date.now()};
          DB.sales['TW401|2026-12-20|ICN']={'2026-11-02':{b:77,u:9,by:'박과장'}};}""",dev)
        await pg.click('#hbPick');await pg.wait_for_timeout(1500);await pg.click('#tmClose')
        f=sorted(await pg.evaluate("Object.keys(window.__files)"));print('after link:',f)
        # 하나 입력 → 그 달 기준 파일만 다시 쓰는지
        await pg.evaluate("""(()=>{window.__w=[];const o=window.__dir.getFileHandle;window.__dir.getFileHandle=async(n,x)=>{if(x&&x.create)window.__w.push(n);return o.call(window.__dir,n,x);};})()""")
        await pg.evaluate("go('entry')");await pg.select_option('#enStn','FUK');await pg.wait_for_timeout(200)
        c=pg.locator('#enTbl input[data-c="3"]').first;await c.fill('66');await c.press('Enter');await pg.wait_for_timeout(2500)
        print('written after one edit:',[x for x in await pg.evaluate("window.__w") if not x.startswith('접속_')])
        # 내 파일을 누가 삭제하면 다시 쓰는지
        mine=[k for k in await pg.evaluate("Object.keys(window.__files)") if k.startswith('입력_김대리_') and '기준' in k]
        await pg.evaluate("n=>{delete window.__files[n]}",mine[0]);await pg.evaluate("document.getElementById('hbNow').click()");await pg.wait_for_timeout(1500)
        print('healed:',mine[0] in await pg.evaluate("Object.keys(window.__files)"))
        # 제외된 직원 복구
        await pg.evaluate("go('cfg')");await pg.click('#recBtn');await pg.wait_for_timeout(1500);print('recover:',await pg.inner_text('#thinMsg'))
        print('files now:',sorted(k for k in await pg.evaluate("Object.keys(window.__files)") if not k.startswith('접속_')))
        print('errs:',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
