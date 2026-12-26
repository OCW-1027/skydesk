# 3.30.6: GPT 8차 검수(S8-01 ~ S8-03) 재현값 고정 + 7차 보강 시험
#  S8-01 같은 날짜의 실시간 요청은 하나로 · 받은 자료를 뒤늦은 실패가 덮지 않음 · 404와 통신 실패의 재시도 구분
#  S8-02 받지 못한 달은 1분 동안 다시 요청하지 않고 실시간 대체만 요청(59초 · 61초 경계, 「새로 받기」는 바로)
#  S8-03 출처 · 알림은 실제로 쓴 자료 기준(대체 · 제외와 사유, 「항공포털 실적만」 · 「실시간 수집만」)
#  보강: 분할 비율 100.01% 허용과 현재 · 당시 조직 기준 합계, 조회 기간 확인(월 자료 36개 초과)
import asyncio,json,os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
# 처음 받는 자료(공급 동향 · 시장 분석)가 모두 끝난 뒤에 요청 수를 셈 — 정해진 초가 아니라 상태로 기다림
IDLE="(()=>{const F=__tw.f(),S=F.MSUP(),M=F.MK();return !S.busy&&!S.loadingW&&(!!S.idx||!!S.err)&&!M.busy&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
# 시험 자료로 바꿔 놓는 공통 준비. live = 실시간 수집 목록에 있는 날(값 = 편수), cached:false면 목록에만 있고 아직 받지 않은 상태
PREP="""(()=>{window.__prep=(o)=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];for(const k in S.A.d)delete S.A.d[k];for(const k in S.A.m)delete S.A.m[k];S.A.fail={};S.A.busy={};S.cb={};S.bigOk='';
  S.A.idx=o.idx;S.idx={days:Object.keys(o.live||{}).sort(),upd:'t'};S.at=Date.now();S.err='';S.sm=o.sm||'auto';S.route=null;S.cmp=o.cmp||'prev';S.days=o.days||'c';S.from=o.from||'';S.to=o.to||'';
  const ap=(f,p)=>({src:{'ICN|D':{'KE|NRT':[f,0,{},null,p]}},ap:1});window.__lv=f=>({src:{'ICN|D':{'KE|NRT':[f,0,{'388':f},{HL7611:f}]}},regs:{HL7611:['KE','388']}});
  for(const d in (o.a||{})){S.A.d[d]=ap(o.a[d][0],o.a[d][1]);}for(const m of (o.got||[]))S.A.m[m]=1;if(o.cached!==false)for(const d in (o.live||{}))S.c[d]={at:1,o:__lv(o.live[d])};S.ver++;S.rec=null;S.lfR=null;};
  /* 요청 흉내: day(d) · month(ym)가 'ok' | 'fail' | 'none' | 숫자(지연 ms 뒤 실패)를 돌려줌. 요청 수는 __n에 */
  window.__mock=(day,month)=>{const f0=window.__f0||(window.__f0=window.fetch);window.__n={d:{},m:{}};const res=(v,body)=>v==='ok'?Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify(body)}):v==='none'?Promise.resolve({ok:false,status:404,text:async()=>''}):Promise.reject(new Error('net'));
    window.fetch=function(u){u=String(u);const S=__tw.f().MSUP();let m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(m){__n.d[m[1]]=(__n.d[m[1]]||0)+1;return res(day(m[1],__n.d[m[1]]),__lv(2));}
      m=u.match(/(\\d{4}-\\d{2})\\.json/);if(m){__n.m[m[1]]=(__n.m[m[1]]||0)+1;return res(month(m[1],__n.m[m[1]]),{days:{}});}
      if(u.includes('index.json'))return Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify(u.includes('/supa/')?S.A.idx:S.idx)});return Promise.reject(new Error('blocked'));};};
  window.__unmock=()=>{if(window.__f0)window.fetch=window.__f0;};
  window.__settle=async()=>{for(let i=0;i<80;i++){await new Promise(r=>setTimeout(r,100));const S=__tw.f().MSUP();if(!S.loadingW&&!S.busy&&!document.getElementById('spBody').innerText.includes('받는 중'))break;}await new Promise(r=>setTimeout(r,200));
    const m=document.getElementById('spMiss');return {body:document.getElementById('spBody').innerText,miss:m?m.innerText:'',src:document.getElementById('spSrc').textContent};};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        async def page():
            pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000);return pg
        async def ok(pg):
            await pg.wait_for_timeout(150)
            if await pg.is_visible('#cfmOk'):await pg.click('#cfmOk');await pg.wait_for_timeout(200)

        pg=await page()
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP)

        # ── S8-01 가: 같은 날짜를 두 번 넘겨도 요청은 한 번(두 번째가 실패로 답하게 해 두어도 받은 자료 유지) ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-11-03';__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-12']},from:'2026-11-03',to:'2026-11-03',live:{[d]:2},cached:false,got:['2026-10']});
          __mock((x,n)=>n===1?'ok':'fail',()=>'fail');const need=F.msupLiveNeed([d,d]);await F.msupEnsure([d,d]);const a=!!F.msupGet(d),st=S.c[d]&&S.c[d].st,n1=__n.d[d]||0,again=F.msupNeedLoad([d,d]);
          /* 동시에 두 번 불러도 요청 하나를 같이 씀 */
          delete S.c[d];__mock(()=>'ok',()=>'fail');const q=await Promise.all([F.msupLiveDay(d),F.msupLiveDay(d),F.msupEnsure([d])]);const n2=__n.d[d]||0;__unmock();
          return {need,a,st:st||'',n1,again,q:q.slice(0,2),n2};})()""")
        chk(r['need']==['2026-11-03'] and r['a'] and r['n1']==1 and r['again'] is False and r['q']==['ok','ok'] and r['n2']==1,'S8-01 같은 날짜를 두 번 넘겨도 실시간 요청 1회 · 받은 자료 유지 · 동시 호출은 요청 하나를 같이 씀',r)

        # ── S8-01 나: 화면 — 1년 + 전년 같은 기간(겹치는 날 4일)이 실시간 대체일 때 날마다 1회 요청 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),L={};['2025-11-01','2025-11-02','2025-11-03','2025-11-04'].forEach(d=>L[d]=2);
          __prep({idx:{from:'2025-11-01',to:'2026-11-03',months:[]},from:'2025-11-01',to:'2026-11-03',cmp:'yoy',live:L,cached:false});__mock((x,n)=>n===1?'ok':'fail',()=>'fail');
          const W=F.msupWin(),ov=W.cur.filter(d=>W.pre.includes(d));F.supRender();const t=await __settle();__unmock();
          return {ov,n:__n.d,mreq:Object.keys(__n.m).length,got:Object.keys(L).map(d=>!!F.msupGet(d)),miss:t.miss,src:t.src,loading:t.body.includes('받는 중')};})()""")
        chk(len(r['ov'])==4 and all(v==1 for v in r['n'].values()) and len(r['n'])==4 and r['mreq']==0 and all(r['got']) and not r['loading'] and '실시간 수집으로 대체 4일(목록 누락 4일)' in r['miss'],
            'S8-01 화면: 선택 · 비교 기간이 겹치는 4일 — 날마다 1회만 요청, 받은 자료로 집계(대체 4일 · 목록 누락)',r)

        # ── S8-01 다: 요청이 가는 중에 다른 경로로 받은 자료를, 뒤늦게 온 실패가 덮지 않음 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-11-03';__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-12']},from:d,to:d,live:{[d]:2},cached:false,got:['2026-10']});
          const f0=window.fetch;window.fetch=()=>new Promise((_,rej)=>setTimeout(()=>rej(new Error('late')),300));const p=F.msupLiveDay(d);await new Promise(r=>setTimeout(r,80));S.c[d]={at:Date.now(),o:__lv(7)};const st=await p;window.fetch=f0;
          return {st,kept:!!(S.c[d]&&S.c[d].o),f:S.c[d].o.src['ICN|D']['KE|NRT'][0],busy:Object.keys(S.cb||{}).length};})()""")
        chk(r['st']=='ok' and r['kept'] and r['f']==7 and r['busy']==0,'S8-01 뒤늦은 실패 응답은 이미 받은 자료를 덮지 않음(결과 ok · 진행 중 요청 목록 비움)',r)

        # ── S8-01 라: 통신 실패는 1분 뒤 재시도 대상, 그날 파일 없음(404)은 「새로 받기」 전까지 다시 묻지 않음 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),a='2026-11-03',b='2026-11-04';__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-12']},from:a,to:b,live:{[a]:2,[b]:2},cached:false,got:['2026-10']});
          __mock(x=>x===a?'fail':'none',()=>'fail');const st=[await F.msupLiveDay(a),await F.msupLiveDay(b)];const n0=F.msupLiveNeed([a,b]);S.c[a].at=Date.now()-59e3;S.c[b].at=Date.now()-59e3;const n59=F.msupLiveNeed([a,b]);
          S.c[a].at=Date.now()-61e3;S.c[b].at=Date.now()-61e3;const n61=F.msupLiveNeed([a,b]);F.supRender();const t=await __settle();const cnt=Object.assign({},__n.d);__unmock();
          return {st,n0,n59,n61,cnt,miss:t.miss,loading:t.body.includes('받는 중')};})()""")
        chk(r['st']==['fail','none'] and r['n0']==[] and r['n59']==[] and r['n61']==['2026-11-03'] and r['cnt']=={'2026-11-03':2,'2026-11-04':1} and not r['loading'] and '실시간 수집 수신 실패' in r['miss'],
            'S8-01 통신 실패한 날은 59초까지 대기 · 61초에 1회 재요청, 404인 날은 다시 묻지 않음 · 조회 종료',r)

        # ── S8-02: 받지 못한 달 — 월 파일은 1회, 실시간 대체는 같은 흐름에서 요청. 59초 재조회 = 월 요청 없음 · 61초 = 1회 · 「새로 받기」 = 바로 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-11-05';__prep({idx:{from:'2026-11-01',to:'2026-12-04',months:['2026-11','2026-12']},from:'2026-11-03',to:'2026-11-07',live:{[d]:3},cached:false});
          __mock(()=>'ok',()=>'fail');F.supRender();const t=await __settle();const m1=__n.m['2026-11']||0,d1=__n.d[d]||0,get=!!F.msupGet(d);
          S.A.fail['2026-11']=Date.now()-59e3;F.supRender();await __settle();const m59=__n.m['2026-11']||0;
          S.A.fail['2026-11']=Date.now()-61e3;F.supRender();const t61=await __settle();const m61=__n.m['2026-11']||0,d61=__n.d[d]||0;
          document.getElementById('spReload').click();await new Promise(r=>setTimeout(r,300));const t2=await __settle();const mR=__n.m['2026-11']||0;__unmock();
          return {m1,d1,get,m59,m61,d61,mR,miss:t.miss,src:t.src,loading:t.body.includes('받는 중')||t61.body.includes('받는 중')||t2.body.includes('받는 중')};})()""")
        chk(r['m1']==1 and r['d1']==1 and r['get'] and r['m59']==1 and r['m61']==2 and r['d61']==1 and r['mR']==3 and not r['loading'] and '받지 못한 달 2026-11' in r['miss'] and '실시간 수집으로 대체 1일(수신 실패 1일)' in r['miss'],
            'S8-02 받지 못한 달: 월 요청 1회 + 실시간 대체 1회로 조회 종료 · 59초 재조회 0회 · 61초 1회 · 「새로 받기」는 대기 없이 1회',r)

        # ── S8-03 가: 수집 목록에 없는 달을 실시간 수집으로 모두 채운 기간 — 출처 · 알림에 드러남 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f();__prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-12']},from:'2026-11-01',to:'2026-11-03',live:{'2026-11-01':2,'2026-11-02':2,'2026-11-03':2},got:['2026-10']});
          __mock(()=>'fail',()=>'fail');F.supRender();const t=await __settle();__unmock();return {miss:t.miss,src:t.src,req:Object.keys(__n.d).length+Object.keys(__n.m).length,d3:t.body.includes('(3일)')};})()""")
        chk('실시간 수집 3일' in r['src'] and '이 중 항공포털 대체 3일' in r['src'] and '항공포털 실적' not in r['src'] and '실시간 수집으로 대체 3일(목록 누락 3일)' in r['miss'] and '수집 목록에 없는 달 2026-11' in r['miss'] and r['d3'],
            'S8-03 목록에 없는 달을 실시간 수집으로 다 채운 3일 — 출처 「실시간 수집 3일 · 대체 3일」, 알림에 목록 누락 달 표시',r)

        # ── S8-03 나: 항공포털 5일 + 날짜 누락 2일(하루는 실시간 대체, 하루는 제외) — 자동 · 항공포털 실적만 · 실시간 수집만 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),A={};for(let d=1;d<=5;d++)A['2026-11-0'+d]=[1,300];const o={idx:{from:'2026-11-01',to:'2026-11-07',months:['2026-11']},from:'2026-11-01',to:'2026-11-07',got:['2026-11'],a:A,live:{'2026-11-06':2,'2026-11-05':2}};
          const run=async sm=>{__prep(Object.assign({},o,{sm}));__mock(()=>'fail',()=>'fail');F.supRender();const t=await __settle();__unmock();return {miss:t.miss,src:t.src,of:['2026-11-05','2026-11-06','2026-11-07'].map(d=>F.msupSrcOf(d))};};
          return {auto:await run('auto'),ap:await run('ap'),live:await run('live')};})()""")
        a,ap,lv=r['auto'],r['ap'],r['live']
        chk('항공포털 실적 5일' in a['src'] and '실시간 수집 1일' in a['src'] and '이 중 항공포털 대체 1일' in a['src'] and '실시간 수집으로 대체 1일(날짜 누락 1일)' in a['miss'] and '제외 1일 (날짜 누락 1일 — 2026-11-07)' in a['miss']
            and [x['s'] for x in a['of']]==['A','S',''],'S8-03 자동: 항공포털 5일 + 실시간 대체 1일(날짜 누락) + 제외 1일 (날짜 누락, 날짜 표시) — 출처 · 알림 일치',a)
        chk('항공포털 실적 5일' in ap['src'] and '실시간 수집' not in ap['src'] and '제외 2일 (날짜 누락 2일' in ap['miss'] and '대체 1일' not in ap['miss'] and '「항공포털 실적만」 보기에서는' in ap['miss'],
            'S8-03 항공포털 실적만: 대체 없이 제외 2일 · 출처에 실시간 수집 없음 · 대체하지 않는다는 안내',ap)
        chk('실시간 수집 2일' in lv['src'] and '항공포털' not in lv['src'] and '대체' not in lv['src'] and '으로 대체' not in lv['miss'] and '제외 5일 (보유 범위 밖 4일 · 실시간 수집 없음 1일' in lv['miss'] and '선택 기간 7일' in lv['src'] and [x['s'] for x in lv['of']][:2]==['L','L'],
            'S8-03 실시간 수집만: 실시간 수집 2일 · 대체 표시 없음(항공포털을 사용하지 않는 보기) · 3.30.7부터 달력 7일 가운데 목록에 없는 5일은 제외로 표시',lv)

        # ── 조회 기간 확인: 새로 받을 월 자료가 36개를 넘으면 받기 전에 확인(1년 + 전년 = 24개는 그대로) ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),ms=[];for(let y=2019;y<=2026;y++)for(let m=1;m<=12;m++)ms.push(y+'-'+String(m).padStart(2,'0'));
          __prep({idx:{from:'2019-01-01',to:'2026-11-30',months:ms},from:'2019-01-01',to:'2026-11-30'});__mock(()=>'fail',()=>'fail');F.supRender();await new Promise(r=>setTimeout(r,300));
          const big=!!document.getElementById('spBig'),n0=Object.keys(__n.m).length,txt=big?document.getElementById('spBig').innerText:'';
          S.from='2025-11-01';F.supRender();const t=await __settle();const n1=Object.keys(__n.m).length,big1=!!document.getElementById('spBig');
          S.from='2019-01-01';F.supRender();await new Promise(r=>setTimeout(r,200));document.getElementById('spBigGo').click();await __settle();const n2=Object.keys(__n.m).length;__unmock();return {big,n0,txt,n1,big1,n2};})()""")
        chk(r['big'] and r['n0']==0 and '월 자료 95개' in r['txt'] and r['big1'] is False and 13<=r['n1']<=26 and r['n2']==95,'조회 기간 확인: 8년(월 자료 95개)은 받기 전에 확인 · 1년은 바로 조회 · 「이 기간 조회」를 누르면 받음',r)
        await pg.close()

        # ── 7차 보강: 분할 비율 100.01%는 허용 — 이어받기 비율 합 = 1, 현재 조직 기준 합계 = 당시 조직 기준 합계 ──
        pg=await page()
        await pg.evaluate("""(()=>{const F=__tw.f();const mk=(id,nm)=>F.stPut('org',id,{nm,kd:'',par:'',ord:0});mk('P1','분할 대상');mk('P2','수신 가');mk('P3','수신 나');F.dbBump();F.bdgPut('P1',2026,'b','pr',0,1000001);F.bdgPut('P1',2026,'b','lab',0,-333333);})()""")
        fy=await pg.evaluate("(()=>{const F=__tw.f();for(const y of [2026,2027]){const x=F.bdgGet('P1',y,'b');if(x&&x.pr)return y;}return 0;})()")
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(400)
        await pg.select_option('#orgReU','P1');await pg.select_option('#orgReK','s');await pg.fill('#orgReM','2027-06');await pg.dispatch_event('#orgReM','change');await pg.wait_for_timeout(200)
        await pg.select_option('.orgReS[data-i="0"]','P2');await pg.select_option('.orgReS[data-i="1"]','P3');await pg.fill('.orgReR[data-i="0"]','50');await pg.fill('.orgReR[data-i="1"]','50.01')
        if await pg.is_checked('#orgReB'):await pg.uncheck('#orgReB')
        await pg.click('#orgReGo');await ok(pg);await pg.wait_for_timeout(600)
        g=await pg.evaluate("""(()=>{const F=__tw.f(),T=F.orgTree(),o=T.by.P1,R=F.orgRes('P1',T),ms=[];for(let m=1;m<=12;m++)ms.push('2026-'+String(m).padStart(2,'0'));
          const s=bs=>{const x=F.bdgSum('',ms,T,bs).tot;return [x.r.b,x.c.b];},p=bs=>['P2','P3'].map(u=>{const x=F.bdgSum(u,ms,T,bs).tot;return x.r.b+x.c.b;});
          return {to:o.to||'',rs:R.map(x=>x[1]),sum:R.reduce((a,x)=>a+x[1],0),now:s('now'),then:s('then'),pNow:p('now'),pThen:p('then')};})()""")
        tn=sum(g['now']);tt=sum(g['then'])
        chk(g['to']=='2027-05' and abs(g['sum']-1)<1e-12 and abs(tn-tt)<1e-6 and abs(tt)>0 and abs(sum(g['pNow'])-tt)<1e-6 and sum(g['pThen'])==0,
            '7차 보강: 분할 50% : 50.01%(허용) — 이어받기 비율 합 = 1, 현재 조직 기준 합계 = 당시 조직 기준 합계(수신 두 조직의 합 = 원래 금액)',g)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot76' if not E and not bad else 'FAIL shot76')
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
