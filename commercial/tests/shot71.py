# 3.29.5: GPT 5차 검수(S5-01 ~ S5-07) 재현값
import asyncio,json
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))   # 시험 파일 위치 기준(어디에 풀어도 실행)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
        # S5-01 실시간 결항 · 직접 입력 결항 → 경영 집계의 모든 지표에서 빠짐
        r=await pg.evaluate("""(()=>{const F=__tw.f(),D=__tw.DB(),d='2026-11-25';D.ui.sample=0;D.live=D.live||{};D.live.cfg=Object.assign(D.live.cfg||{},{src:'drive'});
          const L=genLegs(dnum(d)*1440-1440,dnum(d)*1440+2880).filter(x=>x.date===d&&x.from==='ICN');const l=L.find(x=>x.fn==='TW287')||L[0],l2=L.find(x=>x!==l);
          D.sales[l.id]={'2026-11-20':{b:100,rev:10000000,u:1,by:'t'}};F.dbBump();
          const rk=k=>{const R=F.mgAgg(dnum(d),dnum(d)),B=R.RM[k]||{n:0,pax:0,rev:0,ask:0};return [R.n,B.n,B.pax,B.rev,Math.round(B.ask)];},k=rkOf(l.from,l.to)+'|2026-11';
          const a=rk(k);__tw.LV.recs=__tw.LV.recs||{};__tw.LV.recs[l.id]={st:'CNL'};__tw.LV.upd='t1';const b=rk(k);
          delete __tw.LV.recs[l.id];__tw.LV.upd='t2';F.stPut('opx',l2.id,{st:'CNL'});F.dbBump();const k2=rkOf(l2.from,l2.to)+'|2026-11',c0=F.mgAgg(dnum(d),dnum(d)).n;
          return {fn:l.fn,a,b,c0,kpax:a[2]-b[2],krev:a[3]-b[3]};})()""")
        print('S5-01',json.dumps(r,ensure_ascii=False))
        if r['b'][0]!=r['a'][0]-1 or r['kpax']!=100 or r['krev']!=10000000 or r['c0']!=r['a'][0]-1:bad.append('S5-01')
        # S5-06 시각 경계: 저장 변경 없이 계획 출발을 지나면 다시 계산
        t=await pg.evaluate("""(()=>{const F=__tw.f(),D=__tw.DB(),d=__tw.day(0);const L=genLegs(dnum(d)*1440,dnum(d)*1440+1440).filter(x=>x.date===d&&x.dep>Date.now()/60000+5);if(!L.length)return null;
          const l=L.sort((x,y)=>x.dep-y.dep)[0];F.stPut('opx',l.id,{atd:l.dep-3,md:1});F.dbBump();const RN=Date.now;const kn=()=>{const R=F.mgAgg(dnum(d),dnum(d)),B=R.RM[rkOf(l.from,l.to)+'|'+d.slice(0,7)];return B?B.known:-1;};
          Date.now=()=>(l.dep-1)*60000;const a=kn();Date.now=()=>(l.dep+10)*60000;const b=kn();Date.now=RN;return [a,b];})()""")
        print('S5-06',t)
        if t is not None and (t[1]-t[0])!=1:bad.append('S5-06 %s'%t)
        # S5-05 공항 좌표를 수정하면 거리 다시 계산
        k=await pg.evaluate("""(()=>{const F=__tw.f(),D=__tw.DB();D.apx=D.apx||{};D.apx.ZZZ={pos:[0,0]};F.dbBump();const a=F.mgKm('ZZZ','ICN');D.apx.ZZZ={pos:[35,126]};F.dbBump();const b=F.mgKm('ZZZ','ICN');delete D.apx.ZZZ;F.dbBump();return [Math.round(a*10)/10,Math.round(b*10)/10];})()""")
        print('S5-05',k)
        if abs(k[1]-277.5)>0.2 or k[0]<10000:bad.append('S5-05 %s'%k)
        # S5-04 수동 입력 내보내기에 조직 · 예산 · 설정 포함 → 새 DB에 합치기
        s=await pg.evaluate("""(()=>{const F=__tw.f(),D=__tw.DB();F.stPut('org','OX1',{nm:'시험조직',kd:'부서',par:'',ord:0});F.stPut('bdg','OX1|2026|b',{v:{pr:[123,null,null,null,null,null,null,null,null,null,null,null]}});F.stPut('stc','mgt',{v:{fy:1,th:7,un:1000}});
          const o=JSON.parse(JSON.stringify(F.shareData()));const keys=['org','bdg','stc'].map(c=>!!(o[c]&&Object.keys(o[c]).length));
          const sv={org:D.org.OX1,bdg:D.bdg['OX1|2026|b'],stc:D.stc.mgt};delete D.org.OX1;delete D.bdg['OX1|2026|b'];delete D.stc.mgt;F.mergeShare(o);
          const back=[!!D.org.OX1,D.bdg['OX1|2026|b']&&D.bdg['OX1|2026|b'].v.pr[0],D.stc.mgt&&D.stc.mgt.v.th];delete D.org.OX1;delete D.bdg['OX1|2026|b'];delete D.stc.mgt;F.dbBump();return {keys,back};})()""")
        print('S5-04',s)
        if s['keys']!=[True,True,True] or s['back']!=[True,123,7]:bad.append('S5-04')
        # S5-02 직접 수정한 옛 기본 줄(TW607 11:40, src U)과 겹치는 새 기본 줄은 더하지 않고 보류 · 시각 그대로 src U만 변경된 줄(TW605 화)은 종료일 적용
        m=await pg.evaluate("""(()=>{const F=__tw.f(),DB=__tw.DB();const d=JSON.parse(JSON.stringify(DB));delete d.schV;delete d.schCx;
          d.pats=d.pats.filter(p=>!(p.ef==='2026-12-01'||(p.ef==='2026-12-18'&&/TW33[56]/.test(p.fn))));d.pats.forEach(p=>{if(p.et==='2026-11-30')p.et='';});
          const p7=d.pats.find(p=>p.fn==='TW607'&&p.dow==='123456');p7.dep+=5;p7.arr+=5;p7.src='U';const p5=d.pats.find(p=>p.fn==='TW605'&&p.dow==='2');p5.src='U';
          F.fillDefaults(d);const n1=d.pats.length;F.schMig(d);   // 다시 돌려도 그대로
          const save=DB.pats;DB.pats=d.pats;const L=genLegs(dnum('2026-12-01')*1440,dnum('2026-12-04')*1440);DB.pats=save;
          const c=(fn,dt)=>L.filter(l=>l.fn===fn&&l.date===dt&&l.from==='ICN').map(l=>hm(l.dep0,sOff('ICN',l.dep0)));
          return {t607:c('TW607','2026-12-01'),t607b:c('TW607','2026-12-02'),t605:c('TW605','2026-12-01'),cx:(d.schCx||[]).map(x=>x.fn+':'+x.dow),again:d.pats.length-n1,p5et:p5.et,p7et:p7.et,mfm:c('TW641','2026-12-01')};})()""")
        print('S5-02',json.dumps(m,ensure_ascii=False))
        if m['t607']!=['1140'] or m['t607b']!=['1140'] or m['t605']!=['1305'] or sorted(m['cx'])!=['TW607:1356','TW607:2','TW607:4'] or m['again']!=0 or m['p5et']!='2026-11-30' or m['p7et']!='' or m['mfm']!=['0650']:bad.append('S5-02')
        # 홈: 보류 알림
        await pg.evaluate("(()=>{const D=__tw.DB();D.schCx=[{k:'x',fn:'TW607',fr:'ICN',to:'TAO',dow:'1356',dep:155,arr:205,ef:'2026-12-01',sn:'W26'}];})()")
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(600)
        await pg.evaluate("(()=>{const m=document.querySelector('#tdGrid [data-more]');if(m)m.click();})()");await pg.wait_for_timeout(400)
        h=await pg.inner_text('#pTodo')
        if '보류 1건' not in h:bad.append('S5-02 home')
        await pg.evaluate("document.querySelector('[data-tschx]').click()");await pg.wait_for_timeout(300)
        if await pg.evaluate("(__tw.DB().schCx||[]).length")!=0:bad.append('S5-02 dismiss')
        # S5-03 이름이 같은 조직: 이름만이면 저장 안 함 + 알림, 「상위>이름」이면 저장
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(300)
        await pg.click('#orgSmp');await pg.wait_for_timeout(300)
        o=await pg.evaluate("""(()=>{const F=__tw.f(),D=__tw.DB(),T=F.orgTree(),id=n=>T.L.find(x=>x.nm===n).id,a=id('서울지점'),b=id('도쿄지점');
          D.org[a].nm='지점';D.org[b].nm='지점';F.dbBump();const T2=F.orgTree();return {a,b,pa:T2.by[T2.by[a].par].nm,pb:T2.by[T2.by[b].par].nm};})()""")
        print('org',o)
        await pg.evaluate("go('bud')");await pg.wait_for_timeout(300);await pg.click('#bdV button[data-v="in"]');await pg.wait_for_timeout(300);await pg.evaluate("document.querySelector('.bdbulk').open=true")
        await pg.fill('#bdBulk','지점\t여객매출\t1,234\n');await pg.click('#bdBulkGo');await pg.wait_for_timeout(300)
        b1=await pg.evaluate(f"(()=>{{const F=__tw.f(),D=__tw.DB(),y=F.mgPeriod('Y',__tw.day(0)).ms[0].slice(0,4),g=u=>{{const r=D.bdg[u+'|'+y+'|b']||D.bdg[u+'|'+(y-1)+'|b'];/* 화면 기준일은 어제 — 1월 1일에는 전년도 계획 */return r&&r.v&&r.v.pr?r.v.pr[0]:null;}};return [g('{o['a']}'),g('{o['b']}'),document.getElementById('bdMsg').textContent];}})()")
        print('S5-03 a',b1)
        if b1[0] is not None or b1[1] is not None or '이름이 같은 곳' not in b1[2]:bad.append('S5-03 ambiguous')
        await pg.fill('#bdBulk',f"{o['pb']}>지점\t여객매출\t1,234\n");await pg.click('#bdBulkGo');await pg.wait_for_timeout(300)
        b2=await pg.evaluate(f"(()=>{{const F=__tw.f(),D=__tw.DB(),y=F.mgPeriod('Y',__tw.day(0)).ms[0].slice(0,4),g=u=>{{const r=D.bdg[u+'|'+y+'|b']||D.bdg[u+'|'+(y-1)+'|b'];/* 화면 기준일은 어제 — 1월 1일에는 전년도 계획 */return r&&r.v&&r.v.pr?r.v.pr[0]:null;}};return [g('{o['a']}'),g('{o['b']}'),document.getElementById('bdMsg').textContent];}})()")
        print('S5-03 b',b2)
        if b2[0] is not None or b2[1]!=1234000:bad.append('S5-03 path')
        # S5-07 전년만 예시 → 전년 비교 기준 예시 표시
        await pg.evaluate("go('kpi')");await pg.wait_for_timeout(400)
        k7=await pg.evaluate("""(()=>{const F=__tw.f(),D=F.kpiData();D.M=Object.assign({},D.M,{smp:0,smpO:0,lf:60,otp:90});D.M0=Object.assign({},D.M0||D.M,{smp:3,smpO:1,lf:50,otp:80});return F.kpiHtml(D);})()""")
        if '전년 비교 기준에 예시값 포함' not in k7 or '(전년 예시)' not in k7:bad.append('S5-07')
        print('E',E);print('BAD',bad)
        print('PASS' if not bad and not E else 'FAIL')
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
