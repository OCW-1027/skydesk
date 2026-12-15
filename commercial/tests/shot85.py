# 3.31.5: GPT 17차 검수(S17-01) 재현값 추가 — 보관 자료 없는 무여객 11월은 보류 · 12월 요청 · 반영 0
# 3.31.4: GPT 16차 검수(S16-01) 재현값 고정
#  S16-01 완결 자동 월을 보관한 뒤 HTTP 200으로 29/30일만 오면 마지막 완결 자료 유지 · 1분 뒤 재진입에서 다시 받음 · 회복 때 한 번만
#  같은 규칙: 목록에서 그 달이 빠짐 · 날짜는 다 있으나 여객 값 없음 / 보관 자료가 없으면 보류하고 뒤 달을 붙이지 않음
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

        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={},n={i:0};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          const X={days:'full',months:['2026-11','2026-12'],to:'2026-11-30'};
          const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
          const mon=m=>({upd:'t',month:m,days:[m+'-01'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4},2]}},regs:{HL7611:['KE','388']}});
          window.fetch=function(u){u=String(u);let m;m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){n[m[1]+'a']=(n[m[1]+'a']||0)+1;const v=(X.d12&&m[1]==='2026-12')?'full':X.days;return v==='503'?res(503):res(200,{days:mk(m[1],v==='29'?1:0,v==='zero'?0:300)});}
            if(u.includes('/m/index.json')){n.i++;return res(200,{months:['2026-11','2026-12']});}
            m=u.match(/\/m\/(\d{4}-\d{2})\.json/);if(m){n[m[1]]=(n[m[1]]||0)+1;return m[1]==='2026-11'?res(200,mon(m[1])):res(503);}return Promise.reject(new Error('x'));};
          const ym=(2026-2013)*12+10;const rows=()=>{const D=M.d;let c=0,p=0,p12=0;for(let i=0;i<D.n;i++)if(D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[D.a[i]]==='KAL'){if(D.ym[i]===ym){c++;if(D.p[i]>0)p+=D.p[i];}if(D.ym[i]===ym+1&&D.p[i]>0)p12+=D.p[i];}return {c,p,p12};};
          const idle=async()=>{for(let i=0;i<150&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(100);};const re=async()=>{go('sup');await __sleep(100);go('mkt');await __sleep(300);await idle();};
          const snap=()=>({n:Object.assign({},n),r:rows(),stale:M.pubSStale,hold:M.pubSHold&&M.pubSHold.map(h=>[h.m,h.have,h.need]),due:F.mkRetryDue()});
          const idx=()=>{S.A.idx={from:'2026-11-01',to:X.to,months:X.months.slice()};};const age=()=>{M.pubSAt-=61e3;M.supAt-=61e3;};
          idx();M.d=null;M.supM=null;M.supAt=0;M.supLF=0;M.pubSC={};await F.mkLoad();o.a=snap();
          X.days='503';age();await re();o.b=snap();
          X.days='29';age();await re();o.c=snap();document.getElementById('mkPubBtn').click();await __sleep(600);o.txt=(document.getElementById('mkpDlg')||{innerText:''}).innerText.includes('전에 받은 완결 자료로 계산');document.getElementById('mkpDlg').hidden=true;
          await re();o.d=snap();
          X.days='full';age();await re();o.e=snap();
          X.months=['2026-12'];X.to='2026-12-31';idx();age();await re();o.f=snap();X.months=['2026-11','2026-12'];X.to='2026-11-30';idx();
          X.days='zero';age();await re();o.g=snap();
          X.days='full';age();await re();o.h=snap();
          M.pubSC={};X.days='29';X.to='2026-12-31';idx();age();await re();o.i=snap();
          M.pubSC={};X.days='zero';X.to='2026-12-31';X.d12=1;idx();age();await re();o.j=snap();o.jt=(()=>{document.getElementById('mkPubBtn').click();return 1;})();await __sleep(600);o.jtxt=(document.getElementById('mkpDlg')||{innerText:''}).innerText.includes('여객 값이 없어 보류');document.getElementById('mkpDlg').hidden=true;
          X.days='full';X.d12=0;M.pubSC={};age();await re();o.k=snap();X.days='zero';age();await re();o.l=snap();
          window.fetch=window.__f0;S.A.idx=null;M.d=null;M.supM=null;M.supAt=0;M.supLF=0;M.pubSC={};return o;})()""")
        g=lambda k:r[k]
        chk(g('a')['r']=={'c':1,'p':9000,'p12':0} and g('a')['stale'] is None,'처음 받기: 11월 ICN–NRT 대한항공 여객 9,000명 1개 행',g('a'))
        chk(g('b')['r']['p']==9000 and g('b')['stale']==['2026-11'],'61초 뒤 재진입 · 11월 503 → 9,000명 유지(15차 조건 대조)',g('b'))
        chk(g('c')['r']=={'c':1,'p':9000,'p12':0} and g('c')['stale']==['2026-11'] and g('c')['hold'] is None and r['txt'],'S16-01 61초 뒤 재진입 · HTTP 200에 29/30일 → 마지막 완결 9,000명 유지 · 보류 아님 · 안내 표시',g('c'))
        chk(g('d')['n']==g('c')['n'] and g('d')['r']['p']==9000,'S16-01 1분 안 재진입은 추가 요청 0회',g('d'))
        chk(g('e')['r']=={'c':1,'p':9000,'p12':0} and g('e')['stale'] is None,'S16-01 61초 뒤 30일 완결 회복 → 9,000명 한 번만 · 안내 지움',g('e'))
        chk(g('f')['r']['p']==9000 and g('f')['r']['c']==1 and g('f')['stale']==['2026-11'],'같은 규칙: 목록에서 11월이 빠져도 보관한 완결 자료 유지',g('f'))
        chk(g('g')['r']['p']==9000 and g('g')['r']['c']==1 and g('g')['stale']==['2026-11'],'같은 규칙: 30일이 다 있으나 여객 값이 없으면 보관한 완결 자료 유지',g('g'))
        chk(g('h')['r']=={'c':1,'p':9000,'p12':0} and g('h')['stale'] is None,'회복 → 9,000명 한 번만',g('h'))
        chk(g('i')['hold']==[['2026-11',29,30]] and g('i')['r']['p']==0 and g('i')['r']['p12']==0 and g('i')['n'].get('2026-12a',0)==g('h')['n'].get('2026-12a',0),'보관 자료 없음 · 29/30일 → 11월 보류 · 12월은 요청도 반영도 하지 않음',g('i'))
        chk(g('j')['hold']==[['2026-11',30,30]] and g('j')['r']['p']==0 and g('j')['r']['p12']==0 and g('j')['n'].get('2026-12a',0)==g('i')['n'].get('2026-12a',0) and r['jtxt'],'S17-01 보관 자료 없음 · 11월 30일 다 있으나 여객 값 없음 · 12월 완결(9,300명) → 11월 보류 · 12월 요청 0회 · 반영 0 · 안내 「여객 값이 없어 보류」',g('j'))
        chk(g('k')['r']['p']==9000 and g('k')['r']['c']==1 and g('l')['r']['p']==9000 and g('l')['r']['c']==1 and '2026-11' in (g('l')['stale'] or []) and g('l')['hold'] is None,'S17-01 대조: 11월 보관본이 있으면 무여객 응답에도 9,000명 유지(보류 아님)',[g('k'),g('l')])
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot85' if not E and not bad else 'FAIL shot85')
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
