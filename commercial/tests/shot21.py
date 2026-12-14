import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1500,'height':950});pg=await ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)+' @@ '+(e.stack or '')[:600]));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        # 기준일 기록 주입: 앞으로 45일 출발 ICN 편, 기준일 D-60..D-0 중 오늘 이전, + 작년 같은 편
        r=await pg.evaluate("""(()=>{const t=dnum(new Date().toISOString().slice(0,10));const L=genLegs((t-1)*1440,(t+46)*1440).filter(l=>!l.cnl&&l.kind!=='F'&&(l.from==='ICN'||l.to==='ICN')&&l.date>=dstr(t)).slice(0,160);let n=0;
          for(const l of L){const s=seatsOf(l),dd=dnum(l.date)-t,h={},hl={};for(const x of [90,60,45,30,21,14,7,3]){const sd=dnum(l.date)-x;const f=Math.max(.05,.9-x/110);if(sd<=t)h[dstr(sd)]={b:Math.round(s*f),u:Date.now(),by:'시험'};hl[dstr(sd-364)]={b:Math.round(s*(f-.06)),u:Date.now(),by:'시험'};}
            hl[dstr(dnum(l.date)-364)]={b:Math.round(s*.86),u:Date.now(),by:'시험'};if(Object.keys(h).length){DB.sales[l.id]=h;n++;}DB.sales[l.fn+'|'+dstr(dnum(l.date)-364)+'|'+l.from]=hl;}return n;})()""")
        print('0 injected legs',r)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(500)
        print('  tabs:',await pg.evaluate("[...document.querySelectorAll('#dsTab button')].filter(b=>!b.hidden).map(b=>b.textContent).join(',')"))
        await pg.select_option('#dsSpan','60');await pg.wait_for_timeout(300)
        await pg.click('#dsTab button[data-v="pace"]');await pg.wait_for_timeout(500)
        print('1 pace state:',await pg.inner_text('#dsState'))
        print('  pace N:',(await pg.inner_text('#pcN')).replace('\n',' | ')[:400])
        print('  pace tbl:',(await pg.inner_text('#pcTbl')).split('\n')[0:3])
        await pg.screenshot(path='/tmp/rw/pace.png',full_page=True)
        # 여행사
        await pg.click('#dsTab button[data-v="agy"]');await pg.wait_for_timeout(300)
        lm=await pg.evaluate("__tw.x.ymAdd(new Date().toISOString().slice(0,7),-1)")
        await pg.fill('#afAg','하나투어');await pg.fill('#afPax','420');await pg.fill('#afRev','96,600,000');await pg.fill('#afRt','icn nrt');await pg.click('#afSave');await pg.wait_for_timeout(200);print('2 agy save:',await pg.inner_text('#afMsg'))
        await pg.click('#agPaste');ly=await pg.evaluate("__tw.x.ymAdd(new Date().toISOString().slice(0,7),-13)")
        tsv=f"월\t여행사\t코드\t노선\t발권 인원\t매출\t메모\n{lm}\t모두투어\t\tICN-FUK\t185\t\"31,450,000\"\t\n{lm.replace('-','/')}\t노랑풍선\t\tNRT-ICN\t90\t15000000\t\n{ly}\t하나투어\t\tICN-NRT\t350\t70000000\t\n2026년 10월\t참좋은여행\t\t\t60\t\t\n잘못\t\t\t\t\t\t"
        await pg.fill('#agTxt',tsv);await pg.click('#agImp');await pg.wait_for_timeout(300);print('  import:',await pg.inner_text('#agImpMsg'))
        print('  agy tbl:',(await pg.inner_text('#agTbl')).replace('\t',' ').split('\n')[:5])
        print('  agy note:',await pg.inner_text('#agMsg2'))
        await pg.screenshot(path='/tmp/rw/agy.png',full_page=True)
        # 수익성
        await pg.click('#dsTab button[data-v="prof"]');await pg.wait_for_timeout(300)
        ins=await pg.query_selector_all('#pfCT .pfin');print('3 prof cost inputs:',len(ins))
        for k in range(len(ins)):
            i=(await pg.query_selector_all('#pfCT .pfin'))[k];await i.fill('3,500,000');await i.dispatch_event('change');await pg.wait_for_timeout(150)
        ri=await pg.query_selector('#pfCR .pfin')
        if ri:
            await ri.fill('4200000');await ri.dispatch_event('change');await pg.wait_for_timeout(200)
        print('  prof state:',await pg.inner_text('#dsState'));print('  prof tbl:',(await pg.inner_text('#pfTbl')).split('\n')[:3])
        # 보고서
        await pg.click('#dsTab button[data-v="rpt"]');await pg.wait_for_timeout(500)
        print('4 weekly heads:',await pg.evaluate("[...document.querySelectorAll('#rpView h3')].map(h=>h.textContent).join(' / ')"))
        await pg.fill('#rpMemo','12월 연말 수요 강세, 후쿠오카 노선 판촉 필요');await pg.wait_for_timeout(3000);print('  memo in view:',await pg.evaluate("document.querySelector('#rpView .rpmemo').innerText"))
        await pg.click('#rpCopy');await pg.wait_for_timeout(200);print('  copy msg:',await pg.inner_text('#rpMsg'))
        print('  mail text:',await pg.evaluate("__tw.x.rpBuild().txt"))
        await pg.screenshot(path='/tmp/rw/rpt_w.png',full_page=True)
        await pg.select_option('#rpK','M');await pg.wait_for_timeout(500);print('5 monthly heads:',await pg.evaluate("[...document.querySelectorAll('#rpView h3')].map(h=>h.textContent).join(' / ')"))
        await pg.emulate_media(media='print');await pg.evaluate("document.body.classList.add('rpron')");await pg.screenshot(path='/tmp/rw/rpt_print.png',full_page=True);await pg.evaluate("document.body.classList.remove('rpron')");await pg.emulate_media(media='screen')
        await pg.evaluate("document.querySelector('#dsTab button[data-v=main]').click()");await pg.wait_for_timeout(300);print('6 back main kpis:',(await pg.inner_text('#dsK'))[:60].replace('\n',' '))
        # 운임 주간 조사
        await pg.evaluate("go('fare')");await pg.wait_for_timeout(400)
        print('7 sv first:',(await pg.inner_text('#svGrid'))[:80].replace('\n',' '),'| cfg open:',await pg.evaluate("!document.getElementById('svCfg').hidden"))
        await pg.click('#svCfgBtn');await pg.wait_for_timeout(200)
        await pg.click('#svFill');await pg.wait_for_timeout(200);print('  fill:',await pg.inner_text('#svCfgMsg'))
        crs=await pg.query_selector_all('#svRts [data-sf$="|cr"]')
        for i,c in enumerate(crs[:3]):
            await c.fill(['KE, OZ, 7c','LJ,KE','zz9, BX'][i])
        await pg.fill('#svPts','30, 7, 60, abc');await pg.click('#svSave');await pg.wait_for_timeout(300);print('  save:',await pg.inner_text('#svProg'))
        print('  cfg:',await pg.evaluate("JSON.stringify(__tw.x.svCfg().rts.slice(0,3))+' pts '+__tw.x.svCfg().pts"))
        inps=await pg.query_selector_all('#svGrid .svin');print('  inputs:',len(inps))
        vals=['245000','289000','278000','165000']
        await inps[0].click();await inps[0].fill(vals[0]);await pg.keyboard.press('Tab');await pg.wait_for_timeout(150)
        for v in vals[1:]:
            await pg.keyboard.type(v);await pg.keyboard.press('Tab');await pg.wait_for_timeout(150)
        print('  focus now:',await pg.evaluate("document.activeElement.dataset.sv"),'| prog:',await pg.inner_text('#svProg'))
        print('  row1:',(await pg.inner_text('#svGrid table')).split('\n')[1][:200])
        # 지난 주 기록 넣어 추이
        await pg.evaluate("""(()=>{const c=__tw.x.svCfg(),r=c.rts[0],own=__tw.x.frOwn();for(let i=1;i<6;i++){const w=dstr(dnum(__tw.x.svWeek())-7*i),d=dstr(dnum(w)+c.pts[1]);planSave('far','T'+i,{id:'T'+i,fr:r.fr,to:r.to,d,cr:own,p:230000+i*5000,cur:'KRW',src:'주간 조사',ck:w,sv:w});planSave('far','U'+i,{id:'U'+i,fr:r.fr,to:r.to,d,cr:'KE',p:250000-i*3000,cur:'KRW',src:'주간 조사',ck:w,sv:w});}})()""")
        await pg.select_option('#svTp',await pg.evaluate("String(__tw.x.svCfg().pts[1])"));await pg.wait_for_timeout(300);print('8 trend:',(await pg.inner_text('#svTt')).replace('\n',' | ')[:300])
        await pg.screenshot(path='/tmp/rw/sv.png',full_page=True)
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(400);print('9 todo fs:',await pg.evaluate("[...document.querySelectorAll('.tcard h3')].map(h=>h.innerText.replace(/\\n/g,' ')).filter(t=>t.includes('운임')).join()"))
        await pg.evaluate("document.querySelector('#tdGrid [data-more]')&&document.querySelector('#tdGrid [data-more]').textContent.includes('나머지')&&document.querySelector('#tdGrid [data-more]').click()");await pg.wait_for_timeout(200);b2=await pg.query_selector('[data-tfs]')
        if b2:
            await b2.click();await pg.wait_for_timeout(300);print('  -> page tab:',await pg.evaluate("[...document.querySelectorAll('#frTab button')].find(b=>b.getAttribute('aria-pressed')==='true').dataset.v"))
        await pg.click('#frTab button[data-v="one"]');await pg.wait_for_timeout(300);print('  one ttl:',await pg.inner_text('#frTtl'))
        print('errs',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
