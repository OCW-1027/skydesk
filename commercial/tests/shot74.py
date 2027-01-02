# 3.30.4: GPT 6차 검수(S6-01 ~ S6-12) 재현값 고정
#  수정: S6-01 분할 원 단위 합계 · S6-02 월 파일 완결성 · S6-04 합쳐 보기 좌석 재계산 · S6-06 실측 줄 상한 표시 · S6-07 찾기 카드 범위 · S6-10 기번 수집 재시도 · S6-12 빠진 날짜 로딩 반복
#  의도 고정(코드 유지 · 문서 정정): S6-03 좌석 배치는 기번 기준 · S6-05 화물기 대체 비율은 공항 × 구분 단위 · S6-09 가중치 합 기준 · S6-11 소형기 평균은 화물 운항 항공사 포함
import asyncio,json,os
import os
if os.getenv('SD_EXTERNAL') != '1':
    print('SKIP: 외부 자료 필요 — 건너뜀')
    raise SystemExit(0)
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
MKW="(()=>{const M=__tw.f().MK();return !!M.d&&!M.busy;})()"
SPW="(()=>{const S=__tw.f().MSUP();return !!S.idx&&!S.busy&&!S.loadingW&&!!document.querySelector('#spRtT tr');})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        async def page(init=''):
            pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true;try{localStorage.setItem("skd.mkSrc","pub")}catch(e){};'+init);await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_function("window.__tw&&document.body",timeout=30000);await pg.wait_for_timeout(1200);return pg   # 3.43.0: 2024-09 이후 항공포털 줄(옛 아시아나 100행 넘게)을 보는 시험이라 「항공포털」 기준
        async def ok(pg):
            await pg.wait_for_timeout(150)
            if await pg.is_visible('#cfmOk'):await pg.click('#cfmOk');await pg.wait_for_timeout(200)

        # ── S6-01: 분할로 옮긴 목표 · 예산의 원 단위 합계 ──
        pg=await page()
        u=await pg.evaluate("""(()=>{const f=__tw.f().orgSplitAmt;const C=[[1,[.5,.5]],[-1,[.5,.5]],[100,[.6,.4]],[10,[1/3,1/3,1/3]],[1234567,[.333,.333,.334]],[-7,[.6,.4]],[0,[.5,.5]],[999,[.25,.25,.25,.25]]];
          return C.map(([x,r])=>{const o=f(x,r);return [x,o,o.reduce((a,b)=>a+b,0)];});})()""")
        chk(all(r[2]==r[0] for r in u) and u[0][1]==[1,0] and u[1][1]==[-1,0] and u[3][1]==[4,3,3],'S6-01 orgSplitAmt: 몫의 합 = 원래 금액(음수 · 3분할 포함)',u)
        await pg.evaluate("""(()=>{const F=__tw.f();const mk=(id,nm)=>F.stPut('org',id,{nm,kd:'',par:'',ord:0});mk('P1','분할 대상');mk('P2','수신 가');mk('P3','수신 나');F.dbBump();
          F.bdgPut('P1',2027,'b','pr',0,1);F.bdgPut('P1',2027,'b','pr',1,101);F.bdgPut('P1',2027,'b','lab',1,-7);F.bdgPut('P2',2027,'b','pr',0,10);})()""")
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(400)
        await pg.select_option('#orgReU','P1');await pg.select_option('#orgReK','s');await pg.fill('#orgReM','2027-01');await pg.dispatch_event('#orgReM','change');await pg.wait_for_timeout(200)
        await pg.select_option('.orgReS[data-i="0"]','P2');await pg.select_option('.orgReS[data-i="1"]','P3');await pg.fill('.orgReR[data-i="0"]','50');await pg.fill('.orgReR[data-i="1"]','50')
        if not await pg.is_checked('#orgReB'):await pg.check('#orgReB')
        await pg.click('#orgReGo');await ok(pg);await pg.wait_for_timeout(600)
        g=await pg.evaluate("""(()=>{const F=__tw.f(),v=(u,a,i)=>{const x=F.bdgGet(u,2027,'b')[a];return x&&x[i]!=null?x[i]:0;};
          return {to:F.orgTree().by.P1.to||'',pr0:[v('P1','pr',0),v('P2','pr',0),v('P3','pr',0)],pr1:[v('P1','pr',1),v('P2','pr',1),v('P3','pr',1)],lab1:[v('P1','lab',1),v('P2','lab',1),v('P3','lab',1)]};})()""")
        chk(g['to']=='2026-12' and g['pr0'][0]==0 and g['pr0'][1]+g['pr0'][2]==11 and g['pr1'][1]+g['pr1'][2]==101 and g['lab1'][1]+g['lab1'][2]==-7 and g['pr1'][0]==0,'S6-01 화면 분할 50:50 — 1원 · 101원 · −7원이 합계 그대로 이전(기존 10원 포함 11원)',g)
        await pg.close()

        # ── S6-02: 일부 날짜만 있는 월 파일은 보류 ──
        pg=await page()
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();S.A.idx={from:'2006-12-01',to:'2026-12-04',upd:'t',months:['2026-10','2026-11','2026-12']};
          const day=(f,p)=>({'ICN|D':{'KE|NRT':[f,p]}}),part={days:{'2026-11-01':day(3,400),'2026-11-30':day(2,250)}},full={days:{}};for(let d=1;d<=30;d++)full.days['2026-11-'+String(d).padStart(2,'0')]=day(1,100);
          const mock=o=>{window.fetch=async u=>({ok:true,status:200,text:async()=>JSON.stringify(String(u).includes('2026-11')?o:{days:{}})});};
          mock(part);const a=(F.MK().pubSC={},await F.mkSupaRows('2026-10'));mock(full);const b2=(F.MK().pubSC={},await F.mkSupaRows('2026-10'));
          const gap={days:Object.assign({},full.days)};delete gap.days['2026-11-17'];mock(gap);const c=(F.MK().pubSC={},await F.mkSupaRows('2026-10'));
          return {a:[a.rows.length,a.hold],b:[b2.rows.length,b2.rows[0]&&b2.rows[0].slice(4),b2.hold,b2.from,b2.to],c:[c.rows.length,c.hold]};})()""")
        chk(r['a'][0]==0 and r['a'][1]==[{'m':'2026-11','have':2,'need':30}] and r['b'][0]==1 and r['b'][1]==[30,30,3000] and r['b'][2]==[] and r['b'][3]=='2026-11' and r['c'][0]==0 and r['c'][1][0]['have']==29,
            'S6-02 11월 파일에 이틀(또는 29일)만 있으면 보류, 30일이 다 있으면 30편 · 3,000명으로 추가 · 12월은 진행 중이라 제외',r)
        await pg.close()

        # ── S6-03(의도 고정) · S6-09(의도 고정) · S6-10 ──
        pg=await page("Date.now=()=>new Date('2026-12-18T03:00:00Z').getTime();")
        r=await pg.evaluate("""(()=>{const F=__tw.f();return {seat:[F.msupRegSeat('HL7625','KE','388')[0],F.msupRegSeat('HL7611','KE','388')[0],F.msupRegSeat('HL7625','OZ','388')[0]],
          w:[F.mkSpfW([[100,300,135.6],[100,300,135.6],[100,170,73.5],[100,170,73.5]],100,100),F.mkSpfW([[100,300,300],[100,300,300],[100,170,50],[100,170,50]],100,100),F.mkSpfW([[100,300,135.6]],100,100)]};})()""")
        chk(r['seat']==[495,407,495],'S6-03 좌석 배치는 기번 기준(옛 OZ 기체 HL7625 = 495석, 대한항공 기체 HL7611 = 407석 — 운항일과 무관)',r['seat'])
        chk(abs(r['w'][0]-245.32)<0.5 and r['w'][1]==170 and r['w'][2]==0,'S6-09 낱낱의 가중치는 1e-6 미만이어도 합이 1e-6을 넘으면 가중 평균(300 · 170석 → 245.3석), 합이 0에 가까우면 가장 가까운 달(170석), 실적 4달 미만은 0',r['w'])
        await pg.wait_for_function("(()=>{const S=__tw.f().MSUP();return !S.busy&&(!!S.idx||!!S.err);})()",timeout=60000);await pg.wait_for_timeout(2500)   # 화면이 열릴 때 스스로 도는 학습 · 수집이 끝난 후 시험
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];localStorage.removeItem('sd-exreg-ok');localStorage.removeItem('sd-exreg-days');localStorage.removeItem('sd-exreg');let n=0,failDay='2026-12-14',mode='fail';
          const live=d=>({src:{'ICN|D':{'OZ|NRT':[1,0,{'359':1},{['HLX'+d.slice(8)]:1}]}},regs:{['HLX'+d.slice(8)]:['OZ','359']}});
          window.fetch=async u=>{u=String(u);const m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(!m)return {ok:false,status:404,text:async()=>''};n++;
            if(m[1]===failDay&&mode==='fail')throw new Error('net');if(m[1]==='2026-12-10')return {ok:false,status:404,text:async()=>''};return {ok:true,status:200,text:async()=>JSON.stringify(live(m[1]))};};
          await F.msupExRegLearn();const a={ok:localStorage.getItem('sd-exreg-ok'),days:JSON.parse(localStorage.getItem('sd-exreg-days')||'[]'),n,has14:!!F.msupExReg()['HLX14'],has15:!!F.msupExReg()['HLX15']};
          n=0;await F.msupExRegLearn();const b={ok:localStorage.getItem('sd-exreg-ok'),n};
          /* 3.30.7(S9-03): 받지 못한 날은 1분 안에는 다시 받지 않음(b.n = 0) → 61초 뒤 다시 받음 */
          S.c[failDay].at=Date.now()-61e3;mode='ok';n=0;await F.msupExRegLearn();const c={ok:localStorage.getItem('sd-exreg-ok'),n,has14:!!F.msupExReg()['HLX14'],days:JSON.parse(localStorage.getItem('sd-exreg-days')||'[]').length};
          n=0;await F.msupExRegLearn();return {a,b,c,d:n};})()""")
        chk(r['a']['ok'] is None and len(r['a']['days'])==6 and '2026-12-14' not in r['a']['days'] and '2026-12-10' in r['a']['days'] and r['a']['has15'] and not r['a']['has14'] and r['b']['ok'] is None and r['b']['n']==0
            and r['c']['ok']=='2026-12-17' and r['c']['n']==1 and r['c']['has14'] and r['c']['days']==7 and r['d']==0,'S6-10 통합 전 7일 중 하루 실패 → 완료 표시 안 함 · 1분 안에는 다시 받지 않고 그 뒤 실패한 날만 다시 받음 · 다 받은 후 완료',r)
        await pg.close()

        # ── S6-05(의도 고정): 화물기 대체 비율은 그날 그 공항 · 구분의 실시간 자료가 없을 때 ──
        pg=await page()
        await pg.wait_for_function("(()=>{const S=__tw.f().MSUP();return !S.busy&&(!!S.idx||!!S.err);})()",timeout=60000);await pg.wait_for_timeout(1500)
        r=await pg.evaluate("""(()=>{const F=__tw.f(),S=F.MSUP(),ds=['2026-12-01','2026-12-02','2026-12-03','2026-12-04'];for(const k in S.c)delete S.c[k];for(const k in S.A.d)delete S.A.d[k];S.sm='auto';S.A.idx={from:'2026-12-01',to:'2026-12-04',months:['2026-12']};S.A.m['2026-12']=1;S.idx={days:ds};
          const ap=f=>({src:{'ICN|D':{'KE|NRT':[f,0,{},null,600]}},ap:1}),lv=(sk,f)=>({src:{[sk]:{'KE|NRT':[f,0,{'388':f},null]}},regs:{}});
          ds.forEach(d=>S.A.d[d]=ap(4));S.c['2026-12-01']={at:1,o:lv('ICN|A',4)};S.c['2026-12-02']={at:1,o:lv('ICN|D',2)};S.c['2026-12-03']={at:1,o:lv('ICN|D',2)};S.c['2026-12-04']={at:1,o:lv('ICN|D',4)};
          S.ver++;S.rec=null;const R=F.msupRecs().filter(x=>x.al==='KE'&&x.key==='ICN-NRT');const by={};R.forEach(x=>by[x.d]=[x.f,Math.round(x.s*100)/100,Math.round(x.fx*100)/100]);
          // 같은 날 그 공항 · 구분 자료는 있는데 그 줄만 없는 경우: 보정하지 않음
          S.c['2026-12-01']={at:2,o:{src:{'ICN|D':{'KE|KIX':[1,0,{'333':1},null]}},regs:{}}};S.ver++;S.rec=null;const x2=F.msupRecs().find(x=>x.al==='KE'&&x.key==='ICN-NRT'&&x.d==='2026-12-01');
          return {by,ps:F.msupPaxShare()['KE|ICN|NRT'],row:[x2.f,Math.round(x2.s*100)/100,x2.fx]};})()""")
        d1=r['by'].get('2026-12-01',[0,0,0])
        chk(d1[0]==4 and abs(d1[1]-1085.33)<0.01 and abs(d1[2]-1.33)<0.01 and r['by']['2026-12-02']==[4,814,2] and r['by']['2026-12-04'][1]==1628 and abs(r['ps'][0]-8/12)<1e-9 and r['ps'][1]==3 and r['row']==[4,1628,0],
            'S6-05 출발 쪽 실시간 자료가 없는 날 = 겹치는 3일 비율(8÷12) → 1,085.33석 · 편수 4 유지 / 같은 날 2편 = 814석 / 그 구분 자료는 있고 그 줄만 없으면 보정 없음(1,628석)',r)
        await pg.close()

        # ── 시장 분석(실자료): S6-04 · S6-06 · S6-07 · S6-11 ──
        pg=await page("localStorage.setItem('sd-almrg','1');")
        await pg.evaluate("go('mkt')");await pg.wait_for_function(MKW,timeout=90000);await pg.wait_for_timeout(800)
        r=await pg.evaluate("""(()=>{const F=__tw.f(),MK=F.MK(),D=MK.d,ia=D.A.indexOf('AAR'),ik=D.A.indexOf('KAL');let nA=0,nK=0,smCp=0,sm=0;
          for(let i=D.pubAt;i<D.n;i++){if(D.a0&&D.a0[i]===ia){nA++;if(D.a[i]===ik)nK++;}if(D.sm&&D.sm[i]){sm++;if(D.cp[i])smCp++;}}
          const s0=D.s.slice(0,D.n),e0=D.e.slice(0,D.n),c0=D.cp.slice(0,D.n);F.mkSeatEst(D);let ds=0,de=0,dc=0,ex=null;for(let i=0;i<D.n;i++){if(D.s[i]!==s0[i]){ds++;if(!ex)ex=[i,F.mkAo(D,i),D.A[D.a[i]],s0[i],D.s[i],e0[i],D.e[i]];}if(D.e[i]!==e0[i])de++;if(D.cp[i]!==c0[i])dc++;}
          // S6-06: 실측 줄에 상한 표시를 억지로 넣어도 다시 계산하면 지워짐
          let j=-1;for(let i=D.pubAt;i<D.n;i++)if(D.sm&&D.sm[i]){j=i;break;}if(j>=0){D.cp[j]=1;F.mkSeatEst(D);}
          return {mrg:!!D.mrg,a0:!!D.a0,nA,nK,ds,de,dc,ex,sm,smCp,cpJ:j>=0?D.cp[j]:-1,supErr:MK.supErr||'',mnKAL:!!(D.spfMN&&D.spfMN.KAL),mKAL:Object.keys(D.spfM||{}).filter(k=>k.startsWith('KAL|')).length,mN:Object.keys(D.spfM||{}).length,dv:MK.dv};})()""")
        print('mk',json.dumps(r,ensure_ascii=False))
        chk(r['mrg'] and r['a0'] and r['nA']>100 and r['nA']==r['nK'] and r['ds']==0 and r['de']==0 and r['dc']==0,'S6-04 합쳐 보기에서 좌석을 다시 계산해도 공급석 · 근거 · 상한 표시가 한 줄도 변경되지 않음(옛 아시아나 줄 '+str(r['nA'])+'개는 원래 항공사 기준)',r)
        if r['supErr']:print('  (실측 월 자료를 받지 못함 — S6-06 · S6-11 실자료 확인은 건너뜀:',r['supErr'],')')
        else:
            chk(r['sm']>0 and r['smCp']==0 and r['cpJ']==0,'S6-06 실측 공급석으로 변경한 줄 '+str(r['sm'])+'개에 97% 상한 표시 없음 · 다시 계산해도 지워짐',r)
            chk(r['mnKAL'] and r['mKAL']==0 and r['mN']>0,'S6-11 소형기 실측 평균은 화물 운항 항공사(대한항공) 포함, 노선별 실측(spfM)은 제외',r)
        # S6-07: 노선을 선택한 상태에서 조건 · 좌석 설정이 바뀌어도 찾기 카드는 전체 노선
        r=await pg.evaluate("""(()=>{const F=__tw.f(),MK=F.MK(),D=MK.d;MK.route=null;F.mkRender();const n0=MK.lfR.length,top=MK.lfR.slice().sort((a,b)=>(b.p||0)-(a.p||0))[0];MK.route=top.k;F.mkRender();const n1=MK.lfR.length;
          MK.f.from=MK.f.from+1;F.mkRender();const n2=MK.lfR.length,rows=MK.rows.length;
          // 좌석 설정 변경 → 카드 값이 따라 변경됨
          const lf0=MK.lfR.find(x=>x.k===top.k).lf,C=__tw.DB().mkCfg||(__tw.DB().mkCfg={al:{},rt:{}});let i0=-1;for(let i=D.pubAt;i<D.n;i++){if(F.MK().f&&D.ym[i]>=MK.f.from&&D.ym[i]<=MK.f.to&&!(D.sm&&D.sm[i])&&D.O[D.o[i]]+'-'+D.D[D.d[i]]===top.k&&D.pf[i]>0){i0=i;break;}}
          let lf1=null,rk='';if(i0>=0){rk=F.mkAo(D,i0)+'|'+top.k;C.rt[rk]={s:999};F.mkSeatEst(D);F.mkRender();lf1=MK.lfR.find(x=>x.k===top.k).lf;delete C.rt[rk];F.mkSeatEst(D);F.mkRender();}
          const lf2=MK.lfR.find(x=>x.k===top.k).lf;MK.route=null;return {n0,n1,n2,rows,top:top.k,lf0,lf1,lf2,rk};})()""")
        print('mk lf',json.dumps(r,ensure_ascii=False))
        chk(r['n0']>50 and r['n1']==r['n0'] and r['n2']>50 and r['rows']==1,'S6-07 시장 분석: 노선 선택 중 기간을 변경해도 찾기 카드 '+str(r['n2'])+'개 노선 유지(노선표는 선택한 1개)',r)
        chk(r['lf1'] is None or (abs(r['lf1']-r['lf0'])>0.01 and abs(r['lf2']-r['lf0'])<1e-6),'S6-07 시장 분석: 좌석 설정을 변경하면 선택 중에도 카드 탑승률이 따라 바뀌고, 되돌리면 원래 값',r)
        await pg.close()

        # ── 공급 동향(실자료): S6-07 · S6-12 ──
        pg=await page("localStorage.setItem('sd-almrg','0');")
        await pg.evaluate("go('sup')");await pg.wait_for_function(SPW,timeout=90000);await pg.wait_for_timeout(1500)
        r=await pg.evaluate("""(()=>{const F=__tw.f(),S=F.MSUP();const n0=S.lfR.length,k=S.rows.slice().sort((a,b)=>b.f-a.f)[0].k;S.route=k;F.supRender();const n1=S.lfR.length,rows1=S.rows.length;return {n0,n1,rows1,k};})()""")
        await pg.click('#spMrg');await pg.wait_for_timeout(2500);await pg.wait_for_function("!__tw.f().MSUP().loadingW",timeout=60000)
        r2=await pg.evaluate("(()=>{const S=__tw.f().MSUP();return {n:S.lfR.length,rows:S.rows.length,route:S.route,oz:S.lfR.some(x=>x.als.some(a=>a[0]==='OZ')),mrg:__tw.f().alMrgOn()};})()")
        print('sup lf',r,r2)
        chk(r['n0']>30 and r['n1']==r['n0'] and r['rows1']==1 and r2['mrg'] and r2['route']==r['k'] and r2['rows']==1 and r2['n']>30 and not r2['oz'],'S6-07 공급 동향: 노선 선택 중 합쳐 보기를 변경해도 찾기 카드 '+str(r2['n'])+'개 노선 유지 · 아시아나 줄 없음',[r,r2])
        await pg.click('#spMrg');await pg.wait_for_timeout(1500)
        # S6-12: 받은 달 안에서 날짜가 빠진 경우 — 로딩을 반복하지 않고 그날을 제외하고 표시
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();S.route=null;S.days='c';S.from='2026-11-10';S.to='2026-11-16';S.cmp='prev';F.supRender();
          await new Promise(r=>setTimeout(r,200));for(let t=0;t<200&&S.loadingW;t++)await new Promise(r=>setTimeout(r,100));
          delete S.A.d['2026-11-12'];S.ver++;S.rec=null;let n=0;const f0=window.fetch;window.fetch=function(u){n++;return f0.apply(this,arguments);};
          const W=F.msupWin(),need=F.msupNeedLoad(W.cur.concat(W.pre));F.supRender();await new Promise(r=>setTimeout(r,1200));
          const t=document.getElementById('spBody').innerText,m=document.getElementById('spMiss');window.fetch=f0;
          return {need,calls:n,loading:t.includes('받는 중'),miss:m?m.innerText:'',d6:t.includes('(6일)'),rows:!!document.querySelector('#spRtT tr')};})()""")
        chk(r['need'] is False and r['calls']==0 and not r['loading'] and '2026-11-12' in r['miss'] and '1일' in r['miss'] and r['d6'] and r['rows'],'S6-12 받은 달에서 하루가 빠져도 추가 요청 없이 집계 — 「자료가 없는 날 제외」 알림 · 6일 기준',r)
        # 받지 못한 달: 요청을 되풀이하지 않고 알림
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();delete S.A.m['2025-03'];Object.keys(S.A.d).filter(d=>d.startsWith('2025-03')).forEach(d=>delete S.A.d[d]);let n=0;const f0=window.fetch;
          window.fetch=function(u){if(String(u).includes('2025-03.json')){n++;return Promise.reject(new Error('net'));}return f0.apply(this,arguments);};
          S.days='c';S.from='2025-03-03';S.to='2025-03-09';S.cmp='prev';S.ver++;S.rec=null;F.supRender();await new Promise(r=>setTimeout(r,2500));
          const t=document.getElementById('spBody').innerText;window.fetch=f0;Object.assign(S,{days:7,from:'',to:''});return {calls:n,loading:t.includes('받는 중'),txt:t.slice(0,400)};})()""")
        chk(r['calls']==1 and not r['loading'] and '받지 못한 달 2025-03' in r['txt'],'S6-12 받지 못한 달은 한 번만 요청하고 알림(1분 뒤부터 재시도)',r)
        await pg.close()
        print('BAD',bad);print('E',E);await b.close()
        print('PASS shot74' if not bad and not E else 'FAIL shot74');raise SystemExit(1 if bad or E else 0)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
