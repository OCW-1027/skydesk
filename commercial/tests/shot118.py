# 3.43.3: GPT 42차 — S42-01 목록 503 중 자료 기준 전환 · S42-02 팀 환산 달 → 비교 다시 받기 · S42-03 목록 실패 때 첫 달 빠지면 보관분 안 씀 · S42-04 파일 기준 자동 범위 안내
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
 window.fetch=function(u){u=String(u);const X=__X;let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){X.n[m[1]]=(X.n[m[1]]||0)+1;const v=X.days[m[1]]||'full';return res(200,{days:mk(m[1],v==='29'?1:0,300)});}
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
          const ym=(2026-2013)*12+10;const kal=(mm)=>{const D=M.d;let p=0;for(let i=0;i<D.n;i++)if(D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[(D.a0||D.a)[i]]==='KAL'&&D.ym[i]===mm&&D.p[i]>0)p+=D.p[i];return p;};
          // S42-04: 11월 완결 → 파일 기준 자동 범위 없음
          __X.days={'2026-11':'full'};__X.months=['2026-11'];__X.to='2026-11-30';S.A.idx=null;M.pubSC={};M.supM={};M.supAt=Date.now();M.d=null;go('mkt');await __sleep(300);await idle();
          o.s4a={pubS:M.pubS,base:M.d.baseMx};document.getElementById('mkPubBtn').click();await __sleep(700);let dl=document.getElementById('mkpDlg');o.s4aTxt=dl?/자동으로 이어 붙/.test(dl.innerText)&&/2026-11 ~ 2026-11/.test(dl.innerText):null;if(dl)dl.hidden=true;
          __X.days={'2026-11':'full','2026-12':'full'};__X.months=['2026-11','2026-12'];__X.to='2026-12-31';S.A.idx=null;M.pubSC={};M.d=null;await F.mkLoad();await idle();
          o.s4b={pubS:M.pubS,p12:kal(ym+1)};document.getElementById('mkPubBtn').click();await __sleep(700);dl=document.getElementById('mkpDlg');o.s4bTxt=dl?(dl.innerText.match(/2026-1[12] ~ 2026-1[12]/g)||[]):null;if(dl)dl.hidden=true;
          // S42-03: 목록 실패 · 보관분 12월만
          M.pubSC={};M.pubSC['2026-12']=[[ 'ICN','NRT','KAL',ym+1,31,31,9300]];S.A.idx=null;__X.idx503=true;
          const a=await F.mkSupaRows('2026-10');const b=await F.mkSupaRows('2026-11');o.s3={a:a&&{f:a.from,t:a.to},b:b&&{f:b.from,t:b.to,n:b.rows.length}};
          M.pubSC['2026-11']=[[ 'ICN','NRT','KAL',ym,30,30,9000]];S.A.idx=null;const c=await F.mkSupaRows('2026-10');o.s3c=c&&{f:c.from,t:c.to};
          // S42-01: 목록 503 중 연속 전환
          __X.idx503=false;M.pubSC={};S.A.idx=null;let rel;__X.mgate=new Promise(r=>rel=r);__X.m503=true;M.supM=null;M.supAt=0;
          document.querySelector('#mkSrcMode button[data-v=pub]').click();await __sleep(200);document.querySelector('#mkSrcMode button[data-v=file]').click();await __sleep(200);
          o.mid=M.busy;rel();__X.mgate=null;await idle();await __sleep(800);await idle();
          o.s1={mode:M.srcMode,base:M.d&&M.d.baseMx,busy:M.busy,err:M.err,stale:M.stale,txt:document.getElementById('pMkt')?document.getElementById('pMkt').innerText.includes('여는 중'):null,tr:document.querySelectorAll('#pMkt table tr').length};
          // S42-02: 팀 환산 달 → 비교 다시 받기
          __X.m503=false;__X.days={'2026-11':'29','2026-12':'29'};__X.months=['2026-11','2026-12'];__X.to='2026-12-31';S.A.idx=null;M.pubSC={};M.supM={};M.supAt=Date.now();
          document.querySelector('#mkSrcMode button[data-v=pub]').click();await __sleep(300);await idle();
          document.getElementById('mkCmpBtn').click();await __sleep(600);await idle();o.c0=F.mkCmpAgg().m1;document.querySelector('#mkxDlg [data-x=close]').click();
          const C=DB.mkCfg||(DB.mkCfg={al:{},rt:{}});C.pubAdd=C.pubAdd||{};C.pubAdd['2026-11']={on:1,u:Date.now(),by:'team'};S.A.idx=null;
          document.getElementById('mkCmpBtn').click();await __sleep(500);await idle();await __sleep(800);const A=F.mkCmpAgg();let p11=0;for(const x of A.rows)if(x.k===String(ym))p11=x.pp;
          o.c1={m1:A.m1,p11,open:!document.getElementById('mkxDlg').hidden};delete C.pubAdd['2026-11'];
          window.fetch=window.__f0;return o;})()""")
        print(json.dumps(r,ensure_ascii=False)[:1800])
        ym=(2026-2013)*12+10
        ck(r['s4a']['pubS'] is None and r['s4a']['base']==166 and not r['s4aTxt'],'S42-04 파일이 11월까지 · 항공포털 11월 완결 → 자동 이어 붙인 범위 안내 없음',r['s4a'])
        ck(r['s4b']['pubS'] and r['s4b']['pubS']['from']=='2026-12' and r['s4b']['pubS']['to']=='2026-12' and r['s4b']['p12']==9300,'S42-04 11 · 12월 완결 → 안내 2026-12 ~ 2026-12, 실제 12월 9,300명',r['s4b'])
        ck(r['s3']['a'] is None and r['s3']['b'] and r['s3']['b']['f']=='2026-12','S42-03 목록 실패: 항공포털 쪽(10월 뒤)은 11월이 빠져 보관분 안 씀 · 파일 쪽(11월 뒤)은 12월 보관분 씀',r['s3'])
        ck(r['s3c'] and r['s3c']['f']=='2026-11' and r['s3c']['t']=='2026-12','S42-03 11 · 12월이 다 보관돼 있으면 두 달 차례로',r['s3c'])
        ck(r['mid'],'S42-01 시험 조건: 실측 월 목록 응답 대기 중 전환')
        s1=r['s1'];ck(s1['mode']=='file' and s1['base']==166 and not s1['busy'] and not s1['err'] and not s1['stale'] and s1['txt'] is False and s1['tr']>0,'S42-01 실측 월 목록 503이어도 마지막 기준(실적 파일)으로 표시 · 오류 없음',s1)
        ck(r['c0']==ym-1 and r['c1']['m1']==ym and r['c1']['p11']>0 and r['c1']['open'],'S42-02 팀 환산 달(11월) 받은 뒤 비교 창을 다시 열면 끝 달 11월 · 11월 포털 여객 반영',{'c0':r['c0'],'c1':r['c1']})
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    print(f'\n== shot118: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
