# 근무표 자동 초안(3.26.0): 조건 준수 · 필요 인원 · 공평 · 희망 요청 · 범위 · 경계
import asyncio,json,sys
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
O={'mode':'redo','fN':1,'fE':1,'fW':1,'pO':1,'pS':1,'pri':'need','lvl':1}
def o(**k): d=dict(O);d.update(k);return json.dumps(d)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL);await pg.wait_for_timeout(1500)
        PRE='const {SF,sfRos,sfEditRos,sfRowIds,sfEmps,sfRec,sfPut,sfAddYm,sfSample}=sfaDbg.x,DB=__tw.DB(),sfStats=window.sfStats;'
        async def ev(js):
            return await pg.evaluate('(()=>{'+PRE+'return '+js+';})()')
        await ev("go('sft')");await pg.wait_for_timeout(300);await pg.click('#sfSample');await pg.wait_for_timeout(600)
        fmt=lambda r:f"막음 {r['before']['B']}→{r['after']['B']} 경고 {r['before']['W']}→{r['after']['W']} 부족 {r['before']['short']}→{r['after']['short']} 감독 {r['before']['sup']}→{r['after']['sup']} 희망 {r['after']['pM']}/{r['after']['pT']} 필수 {r['after']['mM']}/{r['after']['mT']} 빈칸 {r['after']['blank']} · {r['n']}칸 {r['ms']}ms hard {r['hard']}"
        # 1 화면 흐름: 빈칸 없음 → 다시 만들기 → 결과 → 되돌리기 → 다른 안
        await pg.click('#sfAuto');await pg.wait_for_timeout(300);print('1 fill disabled:',await pg.is_disabled('#sfaRun'))
        await pg.click('#sfaMode button[data-v="redo"]');await pg.wait_for_timeout(200)
        await pg.click('#sfaRun');await pg.wait_for_selector('#sfaRes:not([hidden])',timeout=90000);await pg.wait_for_timeout(200)
        print('1 kp:',(await pg.inner_text('#sfaRes .sfakp')).replace('\n',' '))
        print('1 unmet rows',await pg.locator('#sfaRes .sfaum tr[data-gd]').count(),'fair rows',await pg.locator('#sfaRes .sfafr tr').count())
        g1=await ev("JSON.stringify(sfRos(SF.ym,SF.stn).a)")
        await pg.click('#sfaAgain');await pg.wait_for_selector('#sfaRes:not([hidden])',timeout=90000);await pg.wait_for_timeout(300)
        g2=await ev("JSON.stringify(sfRos(SF.ym,SF.stn).a)");print('1 again differs',g1!=g2,'| stat',json.dumps(await ev("sfStats().c"),ensure_ascii=False))
        await pg.click('#sfaUndo');await pg.wait_for_timeout(300);print('1 undo → dlg hidden',await ev("document.getElementById('sfaDlg').hidden"),'warn back',await ev("Object.values(sfStats().c).reduce((a,b)=>a+b,0)"))
        # 현황 창
        await pg.click('#sfInsight');await pg.wait_for_timeout(300);print('1 insight unmet',await pg.locator('#sfaRes .sfaum tr[data-gd]').count(),(await pg.inner_text('#sfaRes .sfaum tr:nth-child(2)')).replace('\t',' | ') if await pg.locator('#sfaRes .sfaum tr[data-gd]').count() else '')
        await pg.click('#sfaRes .sfaum tr[data-gd] >> nth=0');await pg.wait_for_timeout(300);print('1 jump: dlg hidden',await ev("document.getElementById('sfaDlg').hidden"),'sel',await ev("SF.sel.length"))
        # 2 빈칸만 채우기 + 잠금 + 직접 입력한 칸 유지
        r=await ev("(()=>{const ids=sfRowIds();sfEditRos(R=>{for(const id of ids){const a=R.a[id];for(let d=11;d<=31;d++)delete a[d];}R.lk[ids[3]]={15:1};R.a[ids[3]][15]='T1';R.a[ids[5]][20]='D1';},'');const r=sfaDbg.run(%s,3);const R=sfRos(SF.ym,SF.stn);r.keep=[R.a[ids[3]][15],R.a[ids[5]][20],R.a[ids[0]][1]];return r;})()"%o(mode='fill'))
        print('2 fill:',fmt(r),'keep',r['keep'])
        # 3 부서만
        r=await ev("(()=>{SF.dept='램프 · 수하물';const b=JSON.stringify(sfRos(SF.ym,SF.stn).a);const r=sfaDbg.run(%s,5);const A=sfRos(SF.ym,SF.stn).a,B=JSON.parse(b);let other=0,mine=0;for(const e of sfEmps(SF.stn,''))for(let d=1;d<=31;d++)if((A[e.id]||{})[d]!==(B[e.id]||{})[d])e.dept===SF.dept?mine++:other++;SF.dept='';r.ch=[mine,other];return r;})()"%o())
        print('3 dept only:',fmt(r),'changed mine/other',r['ch'])
        # 4 야간 필요 인원 → 야간 공평 · 야간 다음 날
        r=await ev("(()=>{const k='need|'+SF.stn,n=JSON.parse(JSON.stringify(sfRec(k)));for(let w=1;w<=8;w++){for(const h of [22,23,0,1,2,3,4])n.h[w][h]=1;}sfPut(k,n);const r=sfaDbg.run(%s,7);r.f=sfaDbg.fair(SF.ym,SF.stn,'램프 · 수하물').map(x=>[x.nn,x.ne,x.ww,x.wd]);return r;})()"%o())
        print('4 night need:',fmt(r),'ramp [야간,이른,주말근무,근무일]',r['f'])
        # 5 희망 요청이 몰린 날: 필요 인원 우선 ↔ 희망 요청 우선
        await ev("(()=>{for(const e of sfEmps(SF.stn,'카운터')){const k='req|'+SF.ym+'|'+e.id,r=JSON.parse(JSON.stringify(sfRec(k)||{d:{}}));r.d[24]={t:'O',must:0};r.d[25]={t:'O',must:0};sfPut(k,r);}})()")
        r1=await ev("sfaDbg.run(%s,9)"%o());r2=await ev("sfaDbg.run(%s,9)"%o(pri='req'))
        print('5 need-first:',fmt(r1));print('5 req-first :',fmt(r2))
        um=await ev("sfaDbg.unmet(SF.ym,SF.stn,'').slice(0,4).map(u=>u.d+'일 '+u.nm+' '+u.lab+' → '+u.cur+' : '+u.why)");print('5 unmet sample:',um)
        # 6 필요 인원 없음 · 배정 가능 근무조 없는 직원 · 자동 배치 근무조 지정
        r=await ev("(()=>{const k='need|'+SF.stn,n=sfRec(k);sfPut(k,Object.assign({},n,{del:1}));const es=sfEmps(SF.stn,'사무'),e=JSON.parse(JSON.stringify(es[0]));e.pc='T1';sfPut('emp|'+e.id,e);const r=sfaDbg.run(%s,11);const A=sfRos(SF.ym,SF.stn).a;const cnt={};for(const x of sfEmps(SF.stn,''))for(let d=1;d<=31;d++){const c=(A[x.id]||{})[d]||'';cnt[c]=(cnt[c]||0)+1;}r.cnt=cnt;sfPut(k,n);e.pc='D1';sfPut('emp|'+e.id,e);return r;})()"%o())
        print('6 no need / noPat:',fmt(r),'noPat',r['noPat'],'codes',json.dumps(r['cnt'],ensure_ascii=False))
        # 7 다음 달: 앞 달 끝과 이어지는 조건(연속 근무 · 간격)
        r=await ev("(()=>{sfaDbg.run(%s,13);SF.ym=sfAddYm(SF.ym,1);const r=sfaDbg.run(%s,13);r.ym=SF.ym;r.st=sfStats().c;return r;})()"%(o(),o(mode='fill')))
        print('7 next month',r['ym'],fmt(r),json.dumps(r['st'],ensure_ascii=False))
        # 8 한국 지점(주 52시간 · 공휴일) · 직원 54명
        r=await ev("(()=>{SF.stn=Object.keys(DB.stn).find(c=>DB.stn[c].kr)||'ICN';SF.ym='2026-12';sfSample();sfSample();sfSample();const k='need|'+SF.stn,n=JSON.parse(JSON.stringify(sfRec(k)));for(let w=1;w<=8;w++)n.h[w]=n.h[w].map(v=>v===''?'':v*3);sfPut(k,n);const s0=sfStats().c;const r=sfaDbg.run(%s,17);r.stn=SF.stn;r.s0=s0;r.st=sfStats().c;r.emps=sfEmps(SF.stn,'').length;r.h=sfRos(SF.ym,SF.stn).a[sfEmps(SF.stn,'')[0].id][25];return r;})()"%o())
        print('8 KR',r['stn'],r['emps'],'명:',fmt(r),'12-25 code',r['h'],'| before',json.dumps(r['s0'],ensure_ascii=False),'after',json.dumps(r['st'],ensure_ascii=False))
        # 9 불가능한 조건: 같은 날 전원 필수 휴무
        r=await ev("(()=>{for(const e of sfEmps(SF.stn,'')){const k='req|'+SF.ym+'|'+e.id,q=JSON.parse(JSON.stringify(sfRec(k)||{d:{}}));q.d[10]={t:'O',must:1};sfPut(k,q);}const r=sfaDbg.run(%s,19);r.st=sfStats().c;return r;})()"%o(lvl=0))
        print('9 all must-off day:',fmt(r),json.dumps(r['st'],ensure_ascii=False))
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
