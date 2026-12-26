# 단체 · 인센티브: 가는 편 출발일 + 오는 편 도착일, 검증 · 오는 편 대장 연동 · 무료 좌석 매출 제외(3.25.5)
import asyncio,sys
from playwright.async_api import async_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 1440
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':W,'height':1000});E=[]
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1800)
        await pg.evaluate("go('gpl')");await pg.wait_for_timeout(600)
        print('sample row0:',(await pg.inner_text('#gpTbl tr:nth-child(2)')).replace('\n',' ').replace('\t',' ')[:170])
        await pg.click('#gpNew');await pg.wait_for_timeout(200)
        print('series fields hidden(new):',await pg.evaluate("getComputedStyle(document.getElementById('gpT').closest('.fld')).display"))
        # 가는 편: ICN 출발 국제선 하나
        fk=await pg.evaluate("[...document.querySelectorAll('#gpFn option')].map(o=>o.value).find(v=>v.endsWith('|ICN'))")
        await pg.select_option('#gpFn',fk)
        fn,fr=fk.split('|')
        d=await pg.evaluate(f"(()=>{{for(let x=20;x<80;x++){{const d=__tw.day(x);if(__tw.fnOp('{fn}','{fr}',d))return d;}}return ''}})()")
        await pg.fill('#gpNm','왕복 시험 인센티브');await pg.select_option('#gpFTy','I');await pg.fill('#gpF',d);await pg.fill('#gpS','32');await pg.fill('#gpFare','300000');await pg.select_option('#gpFSt','cnf')
        await pg.fill('#gpItg','30');await pg.fill('#gpIrb','10000');await pg.fill('#gpIfc','15')
        # 도착일: 4일 뒤 근처에서 오는 편이 운항하는 날
        await pg.evaluate("document.getElementById('gpR').value=document.getElementById('gpF').value;document.getElementById('gpR').dispatchEvent(new Event('change'))");await pg.wait_for_timeout(100)
        rk=await pg.input_value('#gpRFn');rfn,rfr=rk.split('|');print('auto return flight:',fk,'→',rk)
        r=await pg.evaluate(f"(()=>{{for(let x=24;x<90;x++){{const d=__tw.day(x);if(d>'{d}'&&__tw.fnOp('{rfn}','{rfr}',d))return d;}}return ''}})()")
        await pg.fill('#gpR',r);await pg.dispatch_event('#gpR','change');print('stay text:',await pg.inner_text('#gpStay'))
        # 검증: 출발일보다 늦은 기한
        late=await pg.evaluate(f"__tw.day(85)");await pg.fill('#gp_dt',late);await pg.click('#gpFSave');await pg.wait_for_timeout(200);print('late deadline msg:',await pg.inner_text('#gpFMsg'));await pg.fill('#gp_dt','')
        # 검증: 도착일이 출발일보다 빠름
        await pg.fill('#gpR',await pg.evaluate("__tw.day(5)"));await pg.click('#gpFSave');await pg.wait_for_timeout(200);print('early return msg:',await pg.inner_text('#gpFMsg'))
        # 검증: 운항 안 하는 날
        nod=await pg.evaluate(f"(()=>{{for(let x=20;x<80;x++){{const d=__tw.day(x);if(!__tw.fnOp('{fn}','{fr}',d))return d;}}return ''}})()")
        if nod:
            await pg.fill('#gpR',r);await pg.fill('#gpF',nod);await pg.click('#gpFSave');await pg.wait_for_timeout(200);print('no-op day msg:',await pg.inner_text('#gpFMsg'))
        await pg.fill('#gpF',d);await pg.fill('#gpR',r);await pg.dispatch_event('#gpR','change')
        await pg.screenshot(path=f'/tmp/s64_form_{W}.png')
        await pg.click('#gpFSave');await pg.wait_for_timeout(500);print('saved, dlg hidden',await pg.evaluate("document.getElementById('gpDlg').hidden"))
        G=await pg.evaluate("Object.values(__tw.DB().grp).filter(g=>!g.del).map(g=>({id:g.id,fn:g.fn,fr:g.fr,to:g.to,f:g.f,t:g.t,s:g.s,ok:g.ok,pid:g.pid||'',rt:g.rt||'',tl:g.tl}))")
        print('records:',G)
        print('row:',(await pg.inner_text('#gpTbl tr:nth-child(2)')).replace('\n',' ').replace('\t',' ')[:260])
        print('kpi:',(await pg.inner_text('#gpKpi')).replace('\n',' | '))
        # 단계 → 명단: 오는 편도 OK
        await pg.select_option('#gpTbl [data-gps]','nam');await pg.wait_for_timeout(300)
        print('ok after 명단:',await pg.evaluate("Object.values(__tw.DB().grp).filter(g=>!g.del).map(g=>g.ok+(g.pid?'R':'O')).join(',')"))
        # 관리대장 표시
        await pg.evaluate("openEntry&&openEntry()") if await pg.evaluate("typeof openEntry==='function'") else None
        # 수정: 편도로 변경하면 오는 편 기록 삭제
        await pg.click('#gpTbl [data-gpe]');await pg.wait_for_timeout(200)
        print('edit loads return:',await pg.input_value('#gpRFn'),await pg.input_value('#gpR'))
        await pg.select_option('#gpRFn','');await pg.fill('#gpR','');await pg.click('#gpFSave');await pg.wait_for_timeout(300)
        print('after one-way:',await pg.evaluate("Object.values(__tw.DB().grp).map(g=>(g.pid?'R':'O')+(g.del?'-del':'')).join(',')"),'|',(await pg.inner_text('#gpTbl tr:nth-child(2)')).replace('\n',' ').replace('\t',' ')[:120])
        # 다시 왕복으로 → 같은 오는 편 기록 되살림
        await pg.click('#gpTbl [data-gpe]');await pg.wait_for_timeout(200);await pg.fill('#gpR',r);await pg.dispatch_event('#gpR','change');await pg.click('#gpFSave');await pg.wait_for_timeout(300)
        print('back to round:',await pg.evaluate("Object.values(__tw.DB().grp).map(g=>(g.pid?'R':'O')+(g.del?'-del':'')).join(',')"))
        # 블록 시리즈 + 오는 편
        await pg.click('#gpNew');await pg.select_option('#gpFTy','B');await pg.wait_for_timeout(100);print('B → series on:',await pg.is_checked('#gpSer'))
        await pg.fill('#gpNm','시리즈 블록');await pg.select_option('#gpFn',fk);await pg.fill('#gpF',d);await pg.dispatch_event('#gpF','change')
        t2=await pg.evaluate(f"__tw.day(50)");await pg.fill('#gpT',t2);await pg.fill('#gpS','20')
        await pg.fill('#gpR',r);await pg.dispatch_event('#gpR','change');print('series stay:',await pg.inner_text('#gpStay'))
        await pg.click('#gpFSave');await pg.wait_for_timeout(300);print('series save:',await pg.inner_text('#gpFMsg') or 'ok')
        print('series rec:',await pg.evaluate("Object.values(__tw.DB().grp).filter(g=>!g.del&&g.nm==='시리즈 블록').map(g=>(g.pid?'R ':'O ')+g.fn+' '+g.f+'~'+g.t+' '+g.dow).join(' / ')"))
        # 삭제 → 오는 편도 삭제
        n0=await pg.evaluate("Object.values(__tw.DB().grp).filter(g=>!g.del).length")
        await pg.click('#gpSt button[data-v="all"]');await pg.wait_for_timeout(200)
        btn=pg.locator('#gpTbl [data-gpd]').first;await btn.click();await pg.wait_for_timeout(300)
        if await pg.is_visible('#cfm'):await pg.click('#cfmOk');await pg.wait_for_timeout(300)
        print('alive before/after delete:',n0,await pg.evaluate("Object.values(__tw.DB().grp).filter(g=>!g.del).length"))
        await pg.screenshot(path=f'/tmp/s64_list_{W}.png',full_page=True)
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
