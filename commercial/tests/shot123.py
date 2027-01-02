# 3.44.4: GPT 44차 — S44-05 받는 중 변경된 환산 달 → 첫 비교 창에 반영 · S44-06 목록 실패 · 붙인 보관 월 0개면 「보관본으로 계산」 안내 없음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]));(OK if c else BAD).append(m)
MOCK=r"""(()=>{window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));window.__f0=window.__f0||window.fetch;
 window.__X={days:{'2026-11':'29','2026-12':'full'},months:['2026-11','2026-12'],to:'2026-12-31',gate:null,idx503:false,n:{}};
 const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
 const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
 window.fetch=function(u){u=String(u);const X=__X;let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){X.n[m[1]]=(X.n[m[1]]||0)+1;const v=X.days[m[1]]||'full',go=()=>res(200,{days:mk(m[1],v==='29'?1:0,300)});return X.sgate&&m[1]===X.sgm?X.sgate.then(go):go();}
  if(u.includes('/supa/index.json')){const go=()=>X.idx503?res(503,null):res(200,{from:'2024-09-01',to:X.to,months:X.months.slice()});return X.gate?X.gate.then(go):go();}
  if(u.includes('/m/index.json')){const go=()=>X.m503?res(503,null):res(200,{months:[]});return X.mgate?X.mgate.then(go):go();}return Promise.reject(new Error('blocked'));};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true;try{localStorage.removeItem("skd.mkSrc")}catch(e){}')
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(2500)
        await pg.evaluate(MOCK)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={};
          const idle=async()=>{for(let i=0;i<600&&(M.busy||!M.d)&&!M.err;i++)await __sleep(100);await __sleep(200);};
          const ym=(2026-2013)*12+10;
          // S44-06: 실적 파일 기준(11월까지) · 목록 503 · 보관본은 11월(파일 끝 이하)만 → 붙인 달 0
          __X.idx503=true;M.pubSC={};M.pubSC['2026-11']=[['ICN','NRT','KAL',ym,30,30,9000]];S.A.idx=null;M.supM={};M.supAt=Date.now();M.d=null;go('mkt');await __sleep(300);await idle();
          o.s6={mode:M.srcMode,pubS:M.pubS,stale:M.pubSStale};document.getElementById('mkPubBtn').click();await __sleep(700);let dl=document.getElementById('mkpDlg');const t=dl?dl.innerText:'';
          o.s6t={calc:/전에 받은 완결 자료로 계산/.test(t),lf:/자동 월 목록을 받지 못했습니다/.test(t)};if(dl)dl.hidden=true;
          // S44-05: 11월 29/30일 보류 · 12월 요청 지연 중 팀 환산 설정(11월) 도착 → 바로 비교
          __X.idx503=false;__X.days={'2026-11':'29','2026-12':'29'};__X.months=['2026-11','2026-12'];__X.to='2026-12-31';M.pubSC={};S.A.idx=null;
          const C=DB.mkCfg||(DB.mkCfg={al:{},rt:{}});C.pubAdd=C.pubAdd||{};delete C.pubAdd['2026-11'];
          let rel;__X.sgm='2026-12';__X.sgate=new Promise(r=>rel=r);M.d=null;const L=F.mkLoad();await __sleep(400);o.mid=M.busy;
          C.pubAdd['2026-11']={on:1,u:Date.now(),by:'team'};
          document.getElementById('mkCmpBtn').click();await __sleep(300);rel();__X.sgate=null;await L;
          for(let i=0;i<200&&document.getElementById('mkxDlg')&&document.getElementById('mkxDlg').hidden;i++)await __sleep(100);await idle();await __sleep(500);
          const A=F.mkCmpAgg();let p11=0;for(const x of A.rows)if(x.k===String(ym))p11=x.pp;o.s5={m1:A.m1,p11,open:!document.getElementById('mkxDlg').hidden};
          delete C.pubAdd['2026-11'];window.fetch=window.__f0;return o;})()""")
        print(json.dumps(r,ensure_ascii=False)[:1500])
        ym=(2026-2013)*12+10
        ck(r['s6']['pubS'] is None and r['s6']['stale'] and '목록' in r['s6']['stale'],'S44-06 시험 조건: 파일 기준 · 목록 실패 · 붙인 달 없음',r['s6'])
        ck(not r['s6t']['calc'] and r['s6t']['lf'],'S44-06 붙인 보관 월 0개면 「전에 받은 완결 자료로 계산」 안내 없음 · 목록 실패 안내만',r['s6t'])
        ck(r['mid'],'S44-05 시험 조건: 12월 요청 대기 중 환산 설정 도착')
        ck(r['s5']['open'] and r['s5']['m1']==ym and r['s5']['p11']==9000,'S44-05 받는 중 변경된 환산 달(11월) → 첫 비교 창에 11월 · 9,000명',r['s5'])
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    print(f'\n== shot123: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
