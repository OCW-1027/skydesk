# 3.30.5: GPT 7차 검수(S7-01 ~ S7-05) 재현값 고정
#  S7-01 분할 비율 허용 오차에서 원금 보존 · S7-02 수집 목록에 없는 달 뒤는 보류 · S7-03 목록에 없는 달 · 받지 못한 달의 로딩 종료와 실시간 대체
#  S7-04 공급 동향 좌석 저장 · 삭제가 노선표와 찾기 카드에 함께 반영 · S7-05 선택 · 비교 기간이 겹치는 날은 양쪽 합계에
import asyncio,json,os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
# 3.30.6: 처음 받는 자료(공급 동향 · 시장 분석)가 모두 끝난 뒤에 요청 수를 셈 — 정해진 초가 아니라 상태로 기다림(GPT 8차 시험 메모)
IDLE="(()=>{const F=__tw.f(),S=F.MSUP(),M=F.MK();return !S.busy&&!S.loadingW&&(!!S.idx||!!S.err)&&!M.busy&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
# 공급 동향을 시험 자료로 바꿔 놓는 공통 준비: 실제로 받은 자료를 비우고 항공포털 일자별(A) · 실시간(c) 자료를 넣음
PREP="""(()=>{window.__prep=(o)=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];for(const k in S.A.d)delete S.A.d[k];for(const k in S.A.m)delete S.A.m[k];S.A.fail={};S.A.busy={};
  S.A.idx=o.idx;S.idx={days:Object.keys(o.live||{}).sort()};S.at=Date.now();S.err='';S.sm='auto';S.route=null;S.cmp=o.cmp||'prev';S.days=o.days||'c';S.from=o.from||'';S.to=o.to||'';
  const ap=(f,p)=>({src:{'ICN|D':{'KE|NRT':[f,0,{},null,p]}},ap:1}),lv=f=>({src:{'ICN|D':{'KE|NRT':[f,0,{'388':f},{HL7611:f}]}},regs:{HL7611:['KE','388']}});
  for(const d in (o.a||{})){S.A.d[d]=ap(o.a[d][0],o.a[d][1]);}for(const m of (o.got||[]))S.A.m[m]=1;for(const d in (o.live||{}))S.c[d]={at:1,o:lv(o.live[d])};S.ver++;S.rec=null;S.lfR=null;};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        async def page(init=''):
            pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true;'+init);await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=180000);await pg.wait_for_function("window.__tw&&document.body",timeout=30000);await pg.wait_for_timeout(1200);return pg
        async def ok(pg):
            await pg.wait_for_timeout(150)
            if await pg.is_visible('#cfmOk'):await pg.click('#cfmOk');await pg.wait_for_timeout(200)

        # ── S7-01: 허용 오차 안의 분할 비율에서도 원금 보존 ──
        pg=await page()
        u=await pg.evaluate("""(()=>{const f=__tw.f().orgSplitAmt;const C=[[1000000,[.5,.50005]],[-1000000,[.5,.50005]],[1000000,[.25,.25,.25,.25005]],[1000000,[.5,.49995]],[999999,[.3333,.3333,.3334]],[7,[.50005,.5]],[1000000,[50,50.005]],[-3,[.25,.25,.25,.25]]];
          return C.map(([x,r])=>{const o=f(x,r);return [x,o,o.reduce((a,b)=>a+b,0)];});})()""")
        chk(all(r[2]==r[0] for r in u) and u[0][1]==[499975,500025] and u[1][1]==[-499975,-500025],'S7-01 orgSplitAmt: 비율 합이 100.005% · 99.995%여도 몫의 합 = 원래 금액(2 · 3 · 4분할, 음수)',u)
        await pg.evaluate("""(()=>{const F=__tw.f();const mk=(id,nm)=>F.stPut('org',id,{nm,kd:'',par:'',ord:0});mk('P1','분할 대상');mk('P2','수신 가');mk('P3','수신 나');mk('P4','분할 대상 2');F.dbBump();
          F.bdgPut('P1',2027,'b','pr',0,1000000);F.bdgPut('P1',2027,'b','lab',1,-1000000);F.bdgPut('P2',2027,'b','pr',0,10);F.bdgPut('P4',2027,'b','pr',0,500);})()""")
        async def split(u_,r1,r2):
            await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(400)
            await pg.select_option('#orgReU',u_);await pg.select_option('#orgReK','s');await pg.fill('#orgReM','2027-01');await pg.dispatch_event('#orgReM','change');await pg.wait_for_timeout(200)
            await pg.select_option('.orgReS[data-i="0"]','P2');await pg.select_option('.orgReS[data-i="1"]','P3');await pg.fill('.orgReR[data-i="0"]',r1);await pg.fill('.orgReR[data-i="1"]',r2)
            if not await pg.is_checked('#orgReB'):await pg.check('#orgReB')
            await pg.click('#orgReGo');await ok(pg);await pg.wait_for_timeout(600)
        await split('P1','50','50.005')
        g=await pg.evaluate("""(()=>{const F=__tw.f(),v=(u,a,i)=>{const x=F.bdgGet(u,2027,'b')[a];return x&&x[i]!=null?x[i]:0;},o=F.orgTree().by.P1;
          return {to:o.to||'',nx:(o.nx||[]).map(x=>x.r),sum:(o.nx||[]).reduce((s,x)=>s+x.r,0),pr0:[v('P1','pr',0),v('P2','pr',0),v('P3','pr',0)],lab1:[v('P1','lab',1),v('P2','lab',1),v('P3','lab',1)]};})()""")
        chk(g['to']=='2026-12' and abs(g['sum']-1)<1e-12 and g['pr0'][0]==0 and g['pr0'][1]+g['pr0'][2]==1000010 and g['lab1'][1]+g['lab1'][2]==-1000000,'S7-01 화면 분할 50% : 50.005% — 100만 원 · −100만 원이 합계 그대로 이전(기존 10원 포함), 이어받기 비율의 합 = 1',g)
        await split('P4','50','50.02')
        g=await pg.evaluate("({to:__tw.f().orgTree().by.P4.to||'',msg:(document.getElementById('orgReMsg')||{}).textContent||document.body.innerText.match(/비율 합계가[^\\n]*/)?.[0]||''})")
        chk(g['to']=='' and '100.02' in g['msg'],'S7-01 비율 합 100.02%는 허용 범위 밖 — 개편 거부 · 안내',g)
        await pg.close()

        # ── S7-02: 수집 목록에 없는 달이 중간에 있으면 그 달과 뒤 달을 보류 ──
        pg=await page()
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),day=(f,p)=>({'ICN|D':{'KE|NRT':[f,p]}}),full=(m,n)=>{const o={days:{}};for(let d=1;d<=n;d++)o.days[m+'-'+String(d).padStart(2,'0')]=day(1,100);return o;};
          const run=async(months,resp)=>{S.A.idx={from:'2006-12-01',to:'2026-12-31',upd:'t',months};window.fetch=async u=>{const m=String(u).match(/(\\d{4}-\\d{2})\\.json/);const v=m&&resp[m[1]];if(v==='fail')throw new Error('net');return {ok:!!v,status:v?200:404,text:async()=>JSON.stringify(v||{})};};
            F.MK().pubSC={};const x=await F.mkSupaRows('2026-10');return {n:x.rows.length,ms:[...new Set(x.rows.map(z=>z[3]))].length,pax:x.rows.reduce((s,z)=>s+z[6],0),hold:x.hold,from:x.from,to:x.to};};
          const n11=full('2026-11',30),n12=full('2026-12',31),p11=full('2026-11',29);
          return {gap:await run(['2026-10','2026-12'],{'2026-12':n12}),both:await run(['2026-10','2026-11','2026-12'],{'2026-11':n11,'2026-12':n12}),part:await run(['2026-10','2026-11','2026-12'],{'2026-11':p11,'2026-12':n12}),fail:await run(['2026-10','2026-11','2026-12'],{'2026-11':'fail','2026-12':n12})};})()""")
        chk(r['gap']['n']==0 and r['gap']['hold']==[{'m':'2026-11','have':0,'need':30,'none':1}] and r['both']['ms']==2 and r['both']['pax']==6100 and r['both']['hold']==[] and r['both']['to']=='2026-12'
            and r['part']['n']==0 and r['part']['hold'][0]['have']==29 and 'none' not in r['part']['hold'][0] and r['fail']['n']==0 and r['fail']['hold'][0]=={'m':'2026-11','have':0,'need':30,'fail':1},   # 3.31.0: 받지 못한 달은 fail 표시(「받지 못해 보류」)

            'S7-02 목록에 11월이 없으면 12월도 보류(none) · 둘 다 완결이면 3,000 + 3,100명 추가 · 11월 29일치 / 수신 실패도 12월까지 보류',r)
        await pg.close()

        # ── 공급 동향(시험 자료): S7-03 · S7-04 · S7-05 ──
        pg=await page()
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP)
        # S7-03 가: 수집 목록에 없는 달 — 로딩을 끝내고 알림, 그날 실시간 자료가 있으면 그것으로
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-12']},from:'2026-11-01',to:'2026-11-07',live:{'2026-11-03':2},got:['2026-10']});
          let n=0;const f0=window.fetch;window.fetch=function(u){if(/supa|sup\\//.test(String(u)))n++;return Promise.reject(new Error('blocked'));};
          const W=F.msupWin(),ds=W.cur.concat(W.pre),need0=F.msupNeedLoad(ds);await F.msupEnsure(ds);const need1=F.msupNeedLoad(ds);F.supRender();await new Promise(r=>setTimeout(r,800));
          const t=document.getElementById('spBody').innerText,m=document.getElementById('spMiss');window.fetch=f0;
          return {need0,need1,calls:n,loading:t.includes('받는 중'),miss:m?m.innerText:'',get3:!!F.msupGet('2026-11-03'),get4:F.msupGet('2026-11-04'),d1:t.includes('(1일)')};})()""")
        chk(r['need0'] is False and r['need1'] is False and r['calls']==0 and not r['loading'] and '수집 목록에 없는 달 2026-11' in r['miss'] and r['get3'] and r['get4'] is None and r['d1'],
            'S7-03 수집 목록에 없는 달: 요청 없이 조회 종료 · 알림, 실시간 수집이 있는 하루(11-03)만 집계',r)
        # S7-03 나: 받지 못한 달 — 한 번만 요청, 받아 둔 실시간 자료로 대체
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']},from:'2026-11-01',to:'2026-11-07',live:{'2026-11-05':3},got:[]});
          let n=0;const f0=window.fetch;window.fetch=function(u){if(String(u).includes('2026-11.json')||String(u).includes('2026-10.json'))n++;return Promise.reject(new Error('net'));};
          F.supRender();await new Promise(r=>setTimeout(r,2000));const t=document.getElementById('spBody').innerText,m=document.getElementById('spMiss');window.fetch=f0;
          return {calls:n,loading:t.includes('받는 중'),miss:m?m.innerText:'',get5:!!F.msupGet('2026-11-05'),get6:F.msupGet('2026-11-06')};})()""")
        chk(r['calls']<=2 and not r['loading'] and '받지 못한 달' in r['miss'] and '2026-11' in r['miss'] and r['get5'] and r['get6'] is None,'S7-03 받지 못한 달: 달마다 한 번만 요청 · 알림, 받아 둔 실시간 자료(11-05)는 사용',r)
        # S7-04: 좌석 저장 · 삭제가 노선표와 찾기 카드에 함께 반영(화면 입력 칸으로)
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();const A={},Lv={};for(let d=1;d<=11;d++){const k='2026-11-'+String(d).padStart(2,'0');if(d<=10)A[k]=[1,300];Lv[k]=1;}__prep({idx:{from:'2026-11-01',to:'2026-11-10',months:['2026-11']},from:'2026-11-01',to:'2026-11-11',got:['2026-11'],a:A,live:Lv});   // 11-11은 실시간 수집만 있는 날(기번 · 좌석 배치표에 기번이 나오게) — 여객 자료가 있는 날이 10/11이라 탑승률은 그 10일 기준
          S.regOpen=1;F.supRender();await new Promise(r=>setTimeout(r,500));S.route='ICN-NRT';F.supRender();await new Promise(r=>setTimeout(r,500));
          const lf=()=>[Math.round(S.rows[0].lf*100)/100,Math.round(S.lfR.find(x=>x.k==='ICN-NRT').lf*100)/100,S.rows.length];return {lf0:lf(),inp:!!document.querySelector('.spsi[data-rsk="T:KE|388"]')};})()""")
        async def seat(v,k='T:KE|388'):
            # 3.32.1: 입력 · 변경 이벤트를 한 번의 브라우저 호출로(GPT 19차 — 느린 환경에서 fill 대기 시간 초과)
            await pg.evaluate("([k,v])=>{const e=document.querySelector('.spsi[data-rsk=\"'+k+'\"]');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}",[k,v]);await pg.wait_for_timeout(700)
            return await pg.evaluate("(()=>{const S=__tw.f().MSUP();return [Math.round(S.rows[0].lf*100)/100,Math.round(S.lfR.find(x=>x.k==='ICN-NRT').lf*100)/100,S.rows.length];})()")
        a=r['lf0'];b1=await seat('500') if r['inp'] else None;c1=await seat('') if r['inp'] else None
        chk(r['inp'] and a==[73.71,73.71,1] and b1==[60,60,1] and c1==[73.71,73.71,1],'S7-04 노선 선택 중 대한항공 A380 좌석을 500석으로 저장 → 노선표 · 카드 모두 73.71% → 60%, 삭제하면 둘 다 73.71%',[a,b1,c1])
        hasR=await pg.evaluate("!!document.querySelector('.spsi[data-rsk=\"R:HL7611\"]')")
        d1=await seat('450','R:HL7611') if hasR else None;e1=await seat('','R:HL7611') if hasR else None
        chk(hasR and d1==[66.67,66.67,1] and e1==[73.71,73.71,1],'S7-04 기번(HL7611) 좌석을 450석으로 저장 → 둘 다 66.67%, 삭제하면 둘 다 73.71%',[d1,e1])
        # S7-05: 1년 + 52주 전 비교 — 두 기간이 겹치는 날은 양쪽 합계에
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),ms=[];for(let y=2024;y<=2026;y++)for(let m=1;m<=12;m++)ms.push(y+'-'+String(m).padStart(2,'0'));F.stPut('rsc','T:KE|388',{s:100});
          __prep({idx:{from:'2024-12-01',to:'2026-12-04',months:ms},days:365,cmp:'yoy',got:ms,a:{'2025-12-05':[1,100],'2025-06-01':[1,40]},live:{'2025-12-05':1,'2025-06-01':1}});S.wd=false;   /* 3.32.0: 겹치는 날 합산 검사이므로 요일 맞춤 끔(켜면 짝 없는 일요일 2025-06-01이 빠져 비교도 100%) */
          F.supRender();await new Promise(r=>setTimeout(r,900));const W=F.msupWin(),x=S.rows.find(z=>z.k==='ICN-NRT'),cdr=S.lfR.find(z=>z.k==='ICN-NRT'),t=document.getElementById('spBody').innerText;S.wd=true;F.supRender();await new Promise(r=>setTimeout(r,900));const t2=document.getElementById('spBody').innerText,wdk=(t2.match(/탑승률[\\s\\S]{0,60}/)||[''])[0].replace(/\\n/g,' '),wdn=!!document.getElementById('spWdN');F.stDel('rsc','T:KE|388');
          return {cur:[W.cur[0],W.cur[W.cur.length-1],W.cur.length],preHas:W.pre.includes('2025-12-05')&&W.pre.includes('2025-06-01'),curHas:W.cur.includes('2025-12-05'),row:x?[Math.round(x.lf*100)/100,Math.round(x.dlf*100)/100]:null,card:cdr?[Math.round(cdr.lf*100)/100,Math.round(cdr.dlf*100)/100]:null,kpi:(t.match(/탑승률[\\s\\S]{0,60}/)||[''])[0].replace(/\\n/g,' '),wdk,wdn};})()""")
        print('  1년 전년',json.dumps(r,ensure_ascii=False))
        chk(r['cur']==['2025-12-05','2026-12-04',365] and r['preHas'] and r['curHas'] and r['row']==[100,30] and r['card']==[100,30] and '30.0%p' in r['kpi'],'S7-05 겹치는 날(2025-12-05)이 비교 합계에도 들어감 — 선택 100% · 비교 70%(140명 ÷ 200석) → +30.0%p(노선표 · 카드 · 요약 일치)',r)
        chk(r.get('wdn') and '0.0%p' in r.get('wdk',''),'3.32.0 요일 맞춤 켬: 짝 없는 일요일(2025-06-01)을 빼 비교도 100% → 0.0%p · 안내 표시',r)
        await pg.close()
        print('BAD',bad);print('E',E);await b.close()
        print('PASS shot75' if not bad and not E else 'FAIL shot75');raise SystemExit(1 if bad or E else 0)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
