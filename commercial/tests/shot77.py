# 3.30.7: GPT 9차 검수(S9-01 ~ S9-04) 재현값 고정
#  S9-01 먼저 시작해 늦게 도착한 답(성공 · 실패)이 나중 요청이 받은 자료를 덮지 않음(최근 8일 새로 받기 포함)
#  S9-02 답이 오지 않는 요청은 제한 시간 뒤 실패로 끝내고 진행 상태를 풂 · 받는 중 조건을 변경하면 앞 요청을 기다리지 않음
#  S9-03 통합 전 기번 수집도 받지 못한 날의 1분 대기를 따름(「새로 받기」는 바로)
#  S9-04 직접 선택의 달력 날짜 가운데 자료 목록에 없는 날을 제외로 세어 날 수 합 = 선택 날 수
import asyncio,json,os
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
IDLE="(()=>{const F=__tw.f(),S=F.MSUP(),M=F.MK();return !S.busy&&!S.loadingW&&(!!S.idx||!!S.err)&&!M.busy&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
PREP="""(()=>{window.__lv=f=>({src:{'ICN|D':{'KE|NRT':[f,0,{'388':f},{HL7611:f}]}},regs:{HL7611:['KE','388']}});
  window.__prep=(o)=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];for(const k in S.A.d)delete S.A.d[k];for(const k in S.A.m)delete S.A.m[k];S.A.fail={};S.A.busy={};S.cb={};S.bigOk='';S.loadingW=0;S.busy=false;S.tmo=o.tmo||null;
    S.A.idx=o.idx||null;S.idx={days:(o.days||Object.keys(o.live||{})).slice().sort(),upd:'t'};S.at=Date.now();S.err='';S.sm=o.sm||'auto';S.route=null;S.cmp=o.cmp||'prev';S.days=o.dn||'c';S.from=o.from||'';S.to=o.to||'';
    const ap=(f,p)=>({src:{'ICN|D':{'KE|NRT':[f,0,{},null,p]}},ap:1});for(const d in (o.a||{}))S.A.d[d]=ap(o.a[d][0],o.a[d][1]);for(const m of (o.got||[]))S.A.m[m]=1;for(const d in (o.live||{}))S.c[d]={at:1,o:__lv(o.live[d])};S.ver++;S.rec=null;S.lfR=null;};
  /* 요청 흉내: h(종류 'd'|'m'|'i', 키, 그 키의 몇 번째 요청) → {v:'ok'|'fail'|'none'|'hang', ms:지연, f:편수}. 요청 수는 __n */
  window.__mock=h=>{window.__f0=window.__f0||window.fetch;window.__n={d:{},m:{},i:0};const ans=(r,body)=>new Promise((res,rej)=>{if(r.v==='hang')return;setTimeout(()=>{r.v==='ok'?res({ok:true,status:200,text:async()=>JSON.stringify(body)}):r.v==='none'?res({ok:false,status:404,text:async()=>''}):rej(new Error('net'));},r.ms||0);});
    window.fetch=function(u){u=String(u);const S=__tw.f().MSUP();let m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(m){const k=m[1],n=__n.d[k]=(__n.d[k]||0)+1,r=h('d',k,n);return ans(r,__lv(r.f||2));}
      m=u.match(/(\\d{4}-\\d{2})\\.json/);if(m){const k=m[1],n=__n.m[k]=(__n.m[k]||0)+1,r=h('m',k,n);return ans(r,{days:r.days||{}});}
      if(u.includes('index.json')){__n.i++;return ans({v:'ok'},u.includes('/supa/')?S.A.idx:S.idx);}return Promise.reject(new Error('blocked'));};};
  window.__unmock=()=>{if(window.__f0)window.fetch=window.__f0;};window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));
  window.__flt=d=>{const c=__tw.f().MSUP().c[d];return c&&c.o?c.o.src['ICN|D']['KE|NRT'][0]:null;};
  window.__scr=()=>{const m=document.getElementById('spMiss');return {body:document.getElementById('spBody').innerText,miss:m?m.innerText:'',src:document.getElementById('spSrc').textContent,big:!!document.getElementById('spBig'),loading:document.getElementById('spBody').innerText.includes('받는 중')};};
  window.__settle=async(max)=>{for(let i=0;i<(max||80);i++){await __sleep(100);const S=__tw.f().MSUP();if(!S.loadingW&&!S.busy&&!__scr().loading)break;}await __sleep(200);return __scr();};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        pg=await b.new_page(viewport={'width':1500,'height':950},timezone_id='Asia/Seoul');pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP)
        IDX="{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']}"

        # ── S9-01 가: 먼저 시작한 하루 요청(2편)이 늦게 성공해도, 뒤에 시작한 「새로 받기」의 최근 8일 자료(9편)를 덮지 않음 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-12-05';__prep({idx:%s,days:[d],from:d,to:d,got:['2026-10','2026-11','2026-12']});
          __mock((k,key,n)=>k==='d'?(n===1?{v:'ok',ms:500,f:2}:{v:'ok',ms:20,f:9}):{v:'fail'});const p1=F.msupLiveDay(d);await __sleep(30);await F.msupLoad(true);const mid=__flt(d);const st1=await p1;await __sleep(50);
          const out={mid,fin:__flt(d),st1,n:__n.d[d],busy:Object.keys(S.cb||{}).length};__unmock();return out;})()"""%IDX)
        chk(r['mid']==9 and r['fin']==9 and r['st1']=='ok' and r['n']==2 and r['busy']==0,'S9-01 먼저 시작해 늦게 온 성공(2편)이 새로 받은 자료(9편)를 덮지 않음 — 중간 9편 · 최종 9편',r)

        # ── S9-01 나: 먼저 시작한 요청이 늦게 실패 / 나중 요청이 실패했을 때는 먼저 시작한 성공을 받아들임(자료가 없는 것보다 나음) ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-12-05';const base={idx:%s,days:[d],from:d,to:d,got:['2026-10','2026-11','2026-12']};
          __prep(base);__mock((k,key,n)=>n===1?{v:'fail',ms:400}:{v:'ok',ms:20,f:9});let p1=F.msupLiveDay(d);await __sleep(30);const s2=await F.msupLiveDay(d,true);const s1=await p1;const a={s1,s2,f:__flt(d)};
          __prep(base);__mock((k,key,n)=>n===1?{v:'ok',ms:400,f:2}:{v:'fail',ms:20});p1=F.msupLiveDay(d);await __sleep(30);const t2=await F.msupLiveDay(d,true);const midSt=S.c[d]&&S.c[d].st;const t1=await p1;const b2={t1,t2,midSt:midSt||'',f:__flt(d)};
          __prep(base);__mock((k,key,n)=>n===1?{v:'fail',ms:400}:{v:'none',ms:20});p1=F.msupLiveDay(d);await __sleep(30);const u2=await F.msupLiveDay(d,true);const u1=await p1;const c={u1,u2,st:S.c[d].st};__unmock();return {a,b:b2,c};})()"""%IDX)
        chk(r['a']=={'s1':'ok','s2':'ok','f':9} and r['b']['t2']=='fail' and r['b']['midSt']=='fail' and r['b']['t1']=='ok' and r['b']['f']==2 and r['c']=={'u1':'none','u2':'none','st':'none'},
            'S9-01 늦게 온 실패는 새 자료를 덮지 않음 · 나중 요청이 실패한 경우 먼저 시작한 성공은 받아들임 · 늦게 온 실패가 나중의 「파일 없음」 기록을 변경하지 않음',r)

        # ── S9-02 가: 답이 오지 않는 하루 요청 — 제한 시간 뒤 실패로 끝나고 진행 목록 · 화면 로딩이 풀림, 1분 뒤 다시 받을 수 있음 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),d='2026-12-05';__prep({idx:%s,days:[d],from:d,to:d,got:['2026-10','2026-11','2026-12'],tmo:{d:300,m:300,i:300}});
          __mock((k,key,n)=>n===1?{v:'hang'}:{v:'ok',f:4});const t0=Date.now();F.supRender();const during={cb:Object.keys(S.cb||{}).length,loading:__scr().loading};const t=await __settle();const ms=Date.now()-t0;
          const o={during,ms,cb:Object.keys(S.cb||{}).length,lw:S.loadingW,st:S.c[d]&&S.c[d].st,need:F.msupNeedLoad([d]),loading:t.loading,miss:t.miss};S.c[d].at=Date.now()-61e3;F.supRender();const t2=await __settle();o.after=__flt(d);o.n=__n.d[d];o.loading2=t2.loading;__unmock();return o;})()"""%IDX)
        chk(r['during']=={'cb':1,'loading':True} and r['ms']<3000 and r['cb']==0 and not r['lw'] and r['st']=='fail' and r['need'] is False and not r['loading'] and '실시간 수집 수신 실패' in r['miss'] and r['after']==4 and r['n']==2 and not r['loading2'],
            'S9-02 답이 오지 않는 하루 요청: 제한 시간 뒤 수신 실패로 조회 종료 · 진행 목록 비움 · 1분 뒤 재조회에서 받음',r)

        # ── S9-02 나: 답이 오지 않는 월 요청 — 받지 못한 달로 끝나고 실시간 대체로 조회 종료 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();__prep({idx:%s,days:['2026-11-05'],from:'2026-11-03',to:'2026-11-07',got:['2026-10','2026-12'],tmo:{d:300,m:300,i:300}});
          __mock(k=>k==='m'?{v:'hang'}:{v:'ok',f:3});const t0=Date.now();F.supRender();const t=await __settle();const o={ms:Date.now()-t0,busy:Object.keys(S.A.busy).length,lw:S.loadingW,loading:t.loading,miss:t.miss,get:__flt('2026-11-05'),m:__n.m['2026-11']};__unmock();return o;})()"""%IDX)
        chk(r['ms']<3000 and r['busy']==0 and not r['lw'] and not r['loading'] and '받지 못한 달 2026-11' in r['miss'] and r['get']==3 and r['m']==1,'S9-02 답이 오지 않는 월 요청: 제한 시간 뒤 「받지 못한 달」 · 실시간 대체로 조회 종료',r)

        # ── S9-02 다: 받는 중에 조건을 변경하면 앞 요청(6초 대기)을 기다리지 않음 — 다른 기간은 바로 집계, 긴 기간은 바로 조회 기간 확인, 앞 요청이 끝나도 새 화면 유지 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),ms=[];for(let y=2019;y<=2026;y++)for(let m=1;m<=12;m++)ms.push(y+'-'+String(m).padStart(2,'0'));const D={};for(let i=1;i<=7;i++)D['2026-10-0'+i]={'ICN|D':{'KE|NRT':[5,900]}};
          __prep({idx:{from:'2019-01-01',to:'2026-12-04',months:ms},from:'2026-11-03',to:'2026-11-07',tmo:{d:6000,m:6000,i:6000}});
          __mock((k,key)=>k==='m'&&key==='2026-11'?{v:'hang'}:k==='m'&&key==='2026-10'?{v:'ok',ms:30,days:D}:{v:'fail'});F.supRender();await __sleep(150);const a={loading:__scr().loading,lw:!!S.loadingW};
          S.from='2019-01-01';S.to='2026-12-04';const t0=Date.now();F.supRender();await __sleep(100);const b={big:__scr().big,ms:Date.now()-t0,mreq:Object.keys(__n.m).length};
          S.from='2026-10-01';S.to='2026-10-07';const t1=Date.now();F.supRender();const t=await __settle(30);const c={ms:Date.now()-t1,loading:t.loading,has:t.body.includes('(7일)'),src:t.src.slice(0,60),hang:Object.keys(S.A.busy)};
          await __sleep(6300);const d2={still:__scr().body.includes('(7일)'),loading:__scr().loading,busy:Object.keys(S.A.busy).length,fail:!!(S.A.fail||{})['2026-11']};__unmock();return {a,b,c,d:d2};})()""")
        chk(r['a']=={'loading':True,'lw':True} and r['b']['big'] and r['b']['mreq']<=3 and r['c']['ms']<3500 and not r['c']['loading'] and r['c']['has'] and '2026-11' in r['c']['hang'] and r['d']=={'still':True,'loading':False,'busy':0,'fail':True},
            'S9-02 받는 중 조건 변경: 긴 기간은 바로 「조회 기간 확인」 · 다른 기간은 앞 요청을 기다리지 않고 집계 · 앞 요청이 시간 초과로 끝나도 새 화면 유지',r)

        # ── S9-04: 직접 선택의 달력 날짜 — 자료 목록에 없는 날을 제외로 세어 날 수 합 = 선택 날 수(요청은 하지 않음) ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),sum=t=>{const u=F.msupSrcCnt(F.msupWin().cur.concat(F.msupWin().xc));return u.A+u.L+u.S+u.X;};const o={};
          /* 실시간 수집만: 12-01 ~ 03 가운데 목록에 1일 · 3일만 */
          __prep({idx:%s,sm:'live',from:'2026-12-01',to:'2026-12-03',live:{'2026-12-01':2,'2026-12-03':2},got:['2026-12']});__mock(()=>({v:'fail'}));F.supRender();let t=await __settle();o.live={src:t.src,miss:t.miss,sum:sum(),req:Object.keys(__n.d).length+Object.keys(__n.m).length,cur:F.msupWin().cur.length,xc:F.msupWin().xc};
          /* 자동: 항공포털 12-03 · 04 + 실시간 12-05, 선택 12-03 ~ 05에서 12-05가 목록에 없음 → 실시간 수집 없음 */
          __prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']},from:'2026-12-03',to:'2026-12-05',got:['2026-12'],a:{'2026-12-03':[1,300],'2026-12-04':[1,300]},live:{'2026-12-04':2}});__mock(()=>({v:'fail'}));F.supRender();t=await __settle();o.auto={src:t.src,miss:t.miss,sum:sum()};
          /* 항공포털 실적만: 같은 기간 — 12-05는 항공포털 범위 밖 */
          __prep({idx:{from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']},sm:'ap',from:'2026-12-03',to:'2026-12-05',got:['2026-12'],a:{'2026-12-03':[1,300],'2026-12-04':[1,300]},live:{'2026-12-05':2}});__mock(()=>({v:'fail'}));F.supRender();t=await __settle();o.ap={src:t.src,miss:t.miss,sum:sum()};
          /* 보유 범위 앞 날짜부터 선택한 경우 + 끝 날이 오늘 이후(오늘까지만 셈) */
          __prep({idx:{from:'2026-12-01',to:'2026-12-04',months:['2026-12']},from:'2026-11-28',to:'2026-12-20',got:['2026-12'],a:{'2026-12-01':[1,300],'2026-12-02':[1,300],'2026-12-03':[1,300],'2026-12-04':[1,300]},live:{}});__mock(()=>({v:'fail'}));F.supRender();t=await __settle();o.out={src:t.src,miss:t.miss,sum:sum(),today:(d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'))(new Date())};
          /* 최근 7일(달력 기준이 아님)은 그대로 */
          __prep({idx:%s,dn:'7',got:['2026-11','2026-12']});o.d7=F.msupWin().xc.length;__unmock();return o;})()"""%(IDX,IDX))
        lv,au,ap,ou=r['live'],r['auto'],r['ap'],r['out']
        chk('선택 기간 3일' in lv['src'] and '실시간 수집 2일' in lv['src'] and '+ 제외 1일' in lv['src'] and '제외 1일 (실시간 수집 없음 1일 — 2026-12-02)' in lv['miss'] and lv['sum']==3 and lv['req']==0 and lv['cur']==2 and lv['xc']==['2026-12-02'],
            'S9-04 실시간 수집만 12-01 ~ 03(목록에 1 · 3일): 실시간 2일 + 제외 1일 = 선택 3일, 빠진 날은 요청하지 않음',lv)
        chk('선택 기간 3일' in au['src'] and '항공포털 실적 2일' in au['src'] and '+ 제외 1일' in au['src'] and '실시간 수집 없음 1일 — 2026-12-05' in au['miss'] and au['sum']==3,'S9-04 자동: 항공포털 2일 + 제외 1일 (실시간 수집 없음) = 3일',au)
        chk('선택 기간 3일' in ap['src'] and '항공포털 실적 2일' in ap['src'] and '+ 제외 1일' in ap['src'] and '보유 범위 밖 1일 — 2026-12-05' in ap['miss'] and ap['sum']==3,'S9-04 항공포털 실적만: 항공포털 범위 뒤 날짜는 「보유 범위 밖」으로 제외 = 3일',ap)
        # 3.31.0: 오늘 날짜에 따라 달라지는 부분(12-05 ~ 오늘)은 오늘 기준으로 기대값 계산 — 11-28 ~ min(12-20, 오늘)
        import datetime as _dt
        _t=_dt.date.fromisoformat(ou['today']) if ou.get('today') else _dt.date(2026,12,5);_e=min(_dt.date(2026,12,20),_t);_n=(_e-_dt.date(2026,11,28)).days+1;_x=_n-4;_live=_x-3
        chk(f'선택 기간 {_n}일' in ou['src'] and '항공포털 실적 4일' in ou['src'] and f'+ 제외 {_x}일' in ou['src'] and '보유 범위 밖 3일' in ou['miss'] and f'실시간 수집 없음 {_live}일' in ou['miss'] and ou['sum']==_n and r['d7']==0,
            'S9-04 보유 범위 앞 3일 + 오늘(자료 없음)까지 8일: 항공포털 4일 + 제외 4일 · 오늘 이후 날짜는 세지 않음 · 최근 7일은 달력 기준 아님',{'out':ou,'d7':r['d7']})
        await pg.close()

        # ── S9-03: 통합 전 기번 수집 — 받지 못한 날은 59초까지 다시 받지 않고 61초 뒤 1회, 「새로 받기」로 기록을 삭제하면 바로 ──
        pg=await b.new_page(viewport={'width':1500,'height':950},timezone_id='Asia/Seoul');pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script("window.__SD_NOLOGIN__=true;(()=>{const D=Date,off=new D('2026-12-18T03:00:00Z').getTime()-D.now();class X extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);}static now(){return D.now()+off;}}window.Date=X;})()")
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate("go('sup')");await pg.wait_for_function("(()=>{const S=__tw.f().MSUP();return !S.busy&&!S.loadingW&&(!!S.idx||!!S.err);})()",timeout=180000);await pg.wait_for_timeout(1500)
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];S.cb={};['sd-exreg-ok','sd-exreg-days','sd-exreg'].forEach(k=>localStorage.removeItem(k));let n=0,mode='fail';const bad='2026-12-14',f0=window.fetch;
          window.fetch=async u=>{u=String(u);const m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(!m)return {ok:false,status:404,text:async()=>''};n++;if(m[1]===bad)return mode==='fail'?{ok:false,status:503,text:async()=>''}:{ok:true,status:200,text:async()=>JSON.stringify({src:{'ICN|D':{'OZ|NRT':[1,0,{'359':1},{HLX14:1}]}},regs:{HLX14:['OZ','359']}})};return {ok:false,status:404,text:async()=>''};};
          await F.msupExRegLearn();const n1=n,ok1=localStorage.getItem('sd-exreg-ok');n=0;await F.msupExRegLearn();const n2=n;S.c[bad].at=Date.now()-59e3;n=0;await F.msupExRegLearn();const n59=n;
          S.c[bad].at=Date.now()-61e3;n=0;await F.msupExRegLearn();const n61=n,st=S.c[bad].st;
          /* 「새로 받기」가 하는 일(받지 못한 날 기록 지움) 뒤에는 바로 */
          for(const d in S.c)if(!S.c[d].o)delete S.c[d];mode='ok';n=0;await F.msupExRegLearn();const nR=n,ok2=localStorage.getItem('sd-exreg-ok');window.fetch=f0;return {today:new Date().toISOString().slice(0,10),n1,ok1,n2,n59,n61,st,nR,ok2};})()""")
        chk(r['n1']==7 and r['ok1'] is None and r['n2']==0 and r['n59']==0 and r['n61']==1 and r['st']=='fail' and r['nR']==1 and r['ok2']=='2026-12-17','S9-03 통합 전 기번 수집: 받지 못한 날은 즉시 · 59초 0회, 61초 1회, 받지 못한 기록을 삭제한 뒤(「새로 받기」)는 바로 1회 → 완료',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot77' if not E and not bad else 'FAIL shot77')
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
