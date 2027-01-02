# 3.33.1: GPT 21차 검수(S21-01 ~ 04) 재현값 고정
#  S21-01 같은 저장 시각 → 받는 순서와 무관하게 같은 값  S21-02 기기 시계가 늦어도 받은 값 뒤 수정 · 취소가 이김, 대장 파일 다시 쓰기 판단
#  S21-03 좌석 저장 후에도 받은 보류 월 설정이 재진입 때 반영  S21-04 열린 공급 동향은 팀 수신 즉시 다시 그림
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
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        await pg.evaluate(PREP);await pg.evaluate("go('mkt')");await pg.wait_for_function("!__tw.f().MK().busy&&!!__tw.f().MK().d",timeout=240000)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={},n={};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          const me0=DB.ui.me;DB.ui.me='A';const cfg0=JSON.parse(JSON.stringify(DB.mkCfg||null));const fresh=()=>{DB.mkCfg={al:{},rt:{}};};
          /* S21-01: 같은 u, 다른 사람 · 같은 u, 지움 대 수정 — 받는 순서 반대로 */
          const A1={s:321,u:1000,by:'A'},B1={s:340,u:1000,by:'B'},D1={del:1,u:1000,by:'A'};const run=(xs)=>{fresh();for(const x of xs)F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':x}});return JSON.stringify(DB.mkCfg.al.KAL);};
          o.t1=[run([A1,B1]),run([B1,A1])];o.t2=[run([A1,D1]),run([D1,A1])];o.t3=[run([A1,A1])];
          o.t4=(()=>{fresh();DB.mkCfg.al.KAL={s:321,u:1000,by:'A'};F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:100,by:'Z'}}});return DB.mkCfg.al.KAL.s;})();
          /* S21-02: 받은 B의 보류 월 추가(u = 지금 + 1억)를 A가 취소 → 시각이 그보다 큼 · 상대에서도 반영 */
          const far=Date.now()+1e8;fresh();DB.mkCfg.pubAdd={'2026-11':{have:29,need:30,at:'t',u:far,by:'B'}};
          const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
          window.fetch=function(u){u=String(u);let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m)return res(200,{days:mk(m[1],m[1]==='2026-11'?1:0,300)});if(u.includes('/m/index.json'))return res(200,{months:[]});return Promise.reject(new Error('x'));};
          S.A.idx={from:'2026-11-01',to:'2026-12-31',months:['2026-11','2026-12']};M.pubSC={};M.supM=null;M.supAt=0;M.supLF=0;
          await F.mkPubAddSet('2026-11',null);const c=DB.mkCfg.pubAdd['2026-11'];o.s1={del:c.del,later:c.u>far};
          const mine=JSON.parse(JSON.stringify(c));DB.mkCfg.pubAdd={'2026-11':{have:29,need:30,at:'t',u:far,by:'B'}};o.s2=F.mergeShare({type:'tw-hub-data',mkc:{'pubAdd|2026-11':mine}});o.s2b=!!DB.mkCfg.pubAdd['2026-11'].del;
          /* 대장 파일: 내 항목 중 가장 늦은 시각(far+5) 그대로, 다른 항목 시각만 바뀌어도 서명 달라짐 */
          fresh();DB.mkCfg.rt['KAL|ICN-NRT']={s:300,u:far+5,by:'A'};DB.mkCfg.al.KAL={s:321,u:1000,by:'A'};const sg=()=>{const h=F.hubFiles('A','d1'),L=Object.values(h).find(x=>x.mkc);return [L.n+':'+L.mu,L.n+':'+L.mu+':'+L.h];};
          const g1=sg();DB.mkCfg.al.KAL={s:340,u:F.__mkcU?0:1200,by:'A'};const g2=sg();o.s3={old:g1[0]===g2[0],neu:g1[1]!==g2[1]};
          /* S21-03: 시장 분석 열린 채 보류 월 추가를 받고 → 화면에서 항공사 좌석 저장 → 재진입 */
          fresh();M.d=null;M.lfR=null;await F.mkLoad();o.r0={hold:M.pubSHold&&M.pubSHold.map(h=>h.m)};
          F.mergeShare({type:'tw-hub-data',mkc:{'pubAdd|2026-11':{have:29,need:30,at:'t',u:Date.now()+10,by:'B'}}});
          F.mkcOpen('KAL');await __sleep(300);const ci=document.querySelector('#mkcDlg .mkci[data-k="s"][data-al="KAL"]')||document.querySelector('#mkcDlg .mkci[data-k="s"]');ci.value='277';ci.dispatchEvent(new Event('change'));await __sleep(200);document.getElementById('mkcDlg').hidden=true;
          F.mkOpen();for(let i=0;i<100&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(300);o.r1={est:M.pubSEst&&M.pubSEst.map(e=>e.m),hold:M.pubSHold};
          window.fetch=window.__f0;S.A.idx=null;M.pubSC={};
          /* S21-04: 공급 동향을 연 채 팀 좌석 수신 */
          go('sup');for(let i=0;i<300;i++){if(!S.busy&&!S.loadingW&&(!!S.idx||!!S.err))break;await __sleep(100);}await __sleep(800);
          const sr0=S.seatR,sig0=F.msupSeatSig();F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:188,u:Date.now()+20,by:'B'}}});
          if(typeof afterMerge==='function')afterMerge();else if(F.supOnMerge)F.supOnMerge();await __sleep(300);o.u1={changed:F.msupSeatSig()!==sig0,redrawn:S.seatR===F.msupSeatSig(),was:sr0===sig0};
          const sr1=S.seatR;if(F.supOnMerge)F.supOnMerge();o.u2={same:S.seatR===sr1};
          DB.mkCfg=cfg0;DB.ui.me=me0;M.d=null;return o;})()""")
        g=lambda k:r[k]
        chk(g('t1')[0]==g('t1')[1] and '"by":"B"' in g('t1')[0],'S21-01 같은 시각 A 321 · B 340 → 받는 순서와 무관하게 같은 값(B)',g('t1'))
        chk(g('t2')[0]==g('t2')[1],'S21-01 같은 시각 지움 · 수정 → 받는 순서와 무관하게 같은 값',g('t2'))
        chk(g('t4')==321,'옛 항목(u 없음)은 시각이 있는 항목을 덮지 않음(정책 유지)',g('t4'))
        chk(g('s1')=={'del':1,'later':True},'S21-02 받은 추가(지금 + 1억 ms)를 취소 → 내 취소 시각이 받은 시각보다 큼',g('s1'))
        chk(g('s2')==1 and g('s2b'),'S21-02 상대 기기(추가를 가진 쪽)에도 내 취소가 반영',[g('s2'),g('s2b')])
        chk(g('s3')=={'old':True,'neu':True},'S21-02 대장 파일: 최신 시각이 같아도(n:mu 같음) 다른 항목 시각이 변경되면 서명(n:mu:h)이 달라져 다시 씀',g('s3'))
        chk(g('r0')['hold']==['2026-11'] and g('r1')['est']==['2026-11'] and g('r1')['hold'] is None,'S21-03 보류 월 추가 수신 → 화면에서 좌석 저장 → 재진입 때 11월 추가 반영(가려지지 않음)',[g('r0'),g('r1')])
        chk(g('u1')['changed'] and g('u1')['redrawn'],'S21-04 공급 동향을 연 채 팀 좌석 수신 → 즉시 다시 그림(좌석 지문 반영)',g('u1'))
        chk(g('u2')['same'],'S21-04 좌석 지문이 그대로면 다시 그리지 않음',g('u2'))
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot89' if not E and not bad else 'FAIL shot89')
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
