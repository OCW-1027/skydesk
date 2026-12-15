# 3.31.3: GPT 15차 검수(S15-01 · S15-02) 재현값 고정
#  S15-01 자동 월(항공포털 일자별 합계) 재수신이 실패해도 이미 반영한 달의 여객 유지 · 회복 때 한 번만 반영
#  S15-02 실측 월 목록 요청이 실패해도 전에 받은 실측 월로 집계 · 1분 뒤 재진입에서 다시 받음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
IDLE="(()=>{const F=__tw.f(),S=F.MSUP(),M=F.MK();return !S.busy&&!S.loadingW&&(!!S.idx||!!S.err)&&!M.busy&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
PREP="""(()=>{window.__lv=f=>({src:{'ICN|D':{'KE|NRT':[f,0,{'388':f},{HL7611:f}]}},regs:{HL7611:['KE','388']}});
  window.__prep=(o)=>{const F=__tw.f(),S=F.MSUP();for(const k in S.c)delete S.c[k];for(const k in S.A.d)delete S.A.d[k];for(const k in S.A.m)delete S.A.m[k];S.A.fail={};S.A.busy={};S.cb={};S.bigOk='';S.loadingW=0;S.busy=false;S.tmo=o.tmo||null;S.qk='';
    S.A.idx=o.idx||null;S.idx={days:(o.days||Object.keys(o.live||{})).slice().sort(),upd:'t'};S.at=Date.now();S.err='';S.sm=o.sm||'auto';S.route=null;S.cmp=o.cmp||'prev';S.days=o.dn||'c';S.from=o.from||'';S.to=o.to||'';S.sc='all';S.org='';S.reg='';S.grp='';
    const ap=(f,p)=>({src:{'ICN|D':{'KE|NRT':[f,0,{},null,p]}},ap:1});for(const d in (o.a||{}))S.A.d[d]=ap(o.a[d][0],o.a[d][1]);for(const m of (o.got||[]))S.A.m[m]=1;for(const d in (o.live||{}))S.c[d]={at:1,o:__lv(o.live[d])};for(const d in (o.cache||{}))S.c[d]={at:1,o:__lv(o.cache[d])};S.ver++;S.rec=null;S.lfR=null;};
  window.__mock=h=>{window.__f0=window.__f0||window.fetch;window.__n={d:{},m:{},i:0};const ans=(r,body)=>new Promise((res,rej)=>{if(r.v==='hang')return;setTimeout(()=>{r.v==='ok'?res({ok:true,status:200,text:async()=>(typeof r.raw==='string'?r.raw:JSON.stringify(body))}):r.v==='none'?res({ok:false,status:404,text:async()=>''}):r.v==='503'?res({ok:false,status:503,text:async()=>''}):rej(new Error('net'));},r.ms||0);});
    window.fetch=function(u){u=String(u);const S=__tw.f().MSUP();let m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(m){const k=m[1],n=__n.d[k]=(__n.d[k]||0)+1,r=h('d',k,n);return ans(r,__lv(r.f||2));}
      m=u.match(/(\\d{4}-\\d{2})\\.json/);if(m){const k=m[1],n=__n.m[k]=(__n.m[k]||0)+1,r=h('m',k,n);return ans(r,{days:r.days||{}});}
      if(u.includes('index.json')){__n.i++;return ans({v:'ok'},u.includes('/supa/')?S.A.idx:S.idx);}return Promise.reject(new Error('blocked'));};};
  window.__unmock=()=>{if(window.__f0)window.fetch=window.__f0;};window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));
  window.__scr=()=>{const m=document.getElementById('spMiss'),b=document.getElementById('spBody').innerText,w=b.match(/주간 운항\\(편, 출발\\+도착\\)\\s*([\\d,.]+)/);return {miss:m?m.innerText:'',src:document.getElementById('spSrc').textContent,loading:b.includes('받는 중'),wk:w?+w[1].replace(/,/g,''):null};};
  window.__settle=async(max)=>{for(let i=0;i<(max||80);i++){await __sleep(100);const S=__tw.f().MSUP();if(!S.loadingW&&!S.busy&&!__scr().loading)break;}await __sleep(200);return __scr();};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        from _shot_fixture import freeze
        await freeze(pg, market=True)
        await pg.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=240000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=240000);await pg.evaluate(PREP)

        common=r"""const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={},n={i:0,si:0};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          Object.assign(S,{sm:'live',days:'c',from:'2026-12-08',to:'2026-12-08'});
          const full=m=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,300]}};return d;};
          const mon=m=>({upd:'t',month:m,days:[m+'-01'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4},2]}},regs:{HL7611:['KE','388']}});
          const X={supa:'ok',supaIdx:'ok',list:'ok'};
          window.fetch=function(u){u=String(u);let m;if(u.includes('/supa/index.json')){n.si++;return X.supaIdx==='ok'?res(200,{from:'2026-11-01',to:'2026-11-30',months:['2026-11']}):res(503);}
            m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){n[m[1]+'a']=(n[m[1]+'a']||0)+1;return X.supa==='ok'?res(200,{days:full(m[1])}):res(503);}
            if(u.includes('/m/index.json')){n.i++;return X.list==='ok'?res(200,{months:['2026-11','2026-12']}):res(503);}
            m=u.match(/\/m\/(\d{4}-\d{2})\.json/);if(m){n[m[1]]=(n[m[1]]||0)+1;return m[1]==='2026-11'?res(200,mon(m[1])):res(503);}return Promise.reject(new Error('x'));};
          const ym=(2026-2013)*12+10;const rows=()=>{const D=M.d;let c=0,p=0,sm=0;for(let i=0;i<D.n;i++)if(D.ym[i]===ym&&D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[D.a[i]]==='KAL'){c++;if(D.p[i]>0)p+=D.p[i];if(D.sm&&D.sm[i])sm++;}return {c,p,sm};};
          const idle=async()=>{for(let i=0;i<150&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(100);};const re=async()=>{go('sup');await __sleep(100);go('mkt');await __sleep(300);await idle();};
          const snap=()=>({n:Object.assign({},n),r:rows(),stale:M.pubSStale,hold:M.pubSHold&&M.pubSHold.map(h=>h.m),lf:!!M.supLF,got:Object.keys(M.supM||{}).sort(),due:F.mkRetryDue()});
          S.A.idx={from:'2026-11-01',to:'2026-11-30',months:['2026-11']};M.d=null;M.supM=null;M.supAt=0;M.supLF=0;M.pubSC={};await F.mkLoad();o.a=snap();"""
        # ── S15-01: 자동 월 11월 정상 반영(여객 9,000) → 61초 뒤 재진입 · 11월 파일 503 → 9,000 유지(전에 받은 자료) → 1분 안 재진입 요청 없음 → 61초 뒤 회복 · 한 번만 반영 ──
        r=await pg.evaluate("(async()=>{"+common+r"""
          X.supa='503';M.supAt-=61e3;await re();o.b=snap();o.txt=(document.querySelector('#mkPubInfo,.mkpub')||{innerText:''}).innerText||'';
          await re();o.c=snap();
          M.pubSAt-=61e3;M.supAt-=61e3;X.supa='ok';await re();o.d=snap();
          S.A.idx=null;X.supaIdx='503';M.pubSAt-=61e3;M.supAt-=61e3;await re();o.e=snap();
          window.fetch=window.__f0;S.A.idx=null;X.supaIdx='ok';return o;})()""")
        A,B,C,D_,E_=r['a'],r['b'],r['c'],r['d'],r['e']
        chk(A['r']=={'c':1,'p':9000,'sm':1} and A['stale'] is None,'S15-01 처음 받기: 11월 ICN–NRT 대한항공 여객 9,000명 1개 행',A)
        chk(B['r']['p']==9000 and B['r']['c']==1 and B['stale']==['2026-11'] and B['hold'] is None and B['n']['2026-11a']==2 and B['due']==False,'S15-01 61초 뒤 재진입 · 자동 월 11월 503 → 전에 받은 9,000명 유지 · 보류 아님 · 1분 안에는 다시 받을 때 아님',B)
        chk(C['n']==B['n'],'S15-01 1분 안 재진입은 추가 요청 0회',C)
        chk(D_['r']=={'c':1,'p':9000,'sm':1} and D_['stale'] is None and D_['n']['2026-11a']==3,'S15-01 61초 뒤 회복 → 11월 9,000명 한 번만 반영 · 안내 지움',D_)
        chk(E_['r']['p']==9000 and E_['r']['c']==1 and E_['stale']==['목록'],'S15-01 자동 월 목록(index) 503 → 전에 받은 11월 9,000명 유지',E_)
        await pg.evaluate("(()=>{const M=__tw.f().MK();M.d=null;M.supM=null;M.supAt=0;M.supLF=0;M.pubSC={};})()")

        # ── S15-02: 실측 11월 성공 · 12월 실패 → 61초 뒤 재진입 · 실측 목록 503 → 11월 실측 행 유지 → 1분 안 재진입 요청 없음 → 61초 뒤 목록 회복 ──
        r=await pg.evaluate("(async()=>{"+common+r"""
          X.list='503';M.supAt-=61e3;await re();o.b=snap();o.b.err=M.supErr;
          await re();o.c=snap();
          M.supAt-=61e3;M.supLF-=61e3;M.pubSAt-=61e3;o.c.due2=F.mkRetryDue();X.list='ok';await re();o.d=snap();
          window.fetch=window.__f0;return o;})()""")
        A,B,C,D_=r['a'],r['b'],r['c'],r['d']
        chk(A['got']==['2026-11'] and A['r']['sm']==1 and A['n']['i']==1,'S15-02 처음 받기: 실측 11월 성공 · 12월 실패 · 11월 실측 행 1개',A)
        chk(B['n']['i']==2 and B['got']==['2026-11'] and B['r']['sm']==1 and B['r']['c']==1 and B['lf'] and B['due']==False,'S15-02 61초 뒤 재진입 · 실측 목록 503 → 11월 실측 행 1개 유지 · 목록 실패 기록',B)
        chk(C['n']==B['n'] and C['due2'],'S15-02 1분 안 재진입은 추가 요청 0회 · 61초 뒤에는 다시 받을 때',C)
        chk(D_['n']['i']==3 and D_['r']['sm']==1 and D_['r']['c']==1 and not D_['lf'],'S15-02 61초 뒤 목록 회복 → 11월 실측 행 1개(중복 없음) · 목록 실패 기록 지움',D_)
        await pg.evaluate("(()=>{const M=__tw.f().MK();M.d=null;M.supM=null;M.supAt=0;M.supLF=0;})()")
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot83' if not E and not bad else 'FAIL shot83')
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
