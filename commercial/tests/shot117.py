# 3.43.2: GPT 41차 — S41-01 받는 중 자료 기준 연속 전환 · S41-02 공급석 설정 바뀌면 비교 다시 계산 · S41-03 실적 파일 뒤 달 따로 이어 붙임 · S41-04 비교는 순수 추정 · S41-05 도움말 산식
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]));(OK if c else BAD).append(m)
MOCK=r"""(()=>{window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));window.__f0=window.__f0||window.fetch;
 window.__X={days:{'2026-11':'29','2026-12':'full'},months:['2026-11','2026-12'],to:'2026-12-31',gate:null,n:{}};
 const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
 const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
 window.fetch=function(u){u=String(u);const X=__X;let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){X.n[m[1]]=(X.n[m[1]]||0)+1;const v=X.days[m[1]]||'full';const go=()=>res(200,{days:mk(m[1],v==='29'?1:0,300)});return X.gate?X.gate.then(go):go();}
  if(u.includes('/supa/index.json'))return res(200,{from:'2024-09-01',to:X.to,months:X.months.slice()});
  if(u.includes('/m/index.json'))return res(200,{months:[]});return Promise.reject(new Error('blocked'));};})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true;try{localStorage.removeItem("skd.mkSrc")}catch(e){}')
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(1200)
        await pg.evaluate(MOCK)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={};
          const idle=async()=>{for(let i=0;i<600&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(150);};
          const ym=(2026-2013)*12+10;const rows=()=>{const D=M.d;let p11=0,p12=0;for(let i=0;i<D.n;i++)if(D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[(D.a0||D.a)[i]]==='KAL'){if(D.ym[i]===ym&&D.p[i]>0)p11+=D.p[i];if(D.ym[i]===ym+1&&D.p[i]>0)p12+=D.p[i];}return {p11,p12};};
          const snap=()=>({mode:M.srcMode,base:M.d&&M.d.baseMx,mx:M.d&&M.d.mx,r:M.d?rows():null,hold:M.pubSHold&&M.pubSHold.map(h=>h.m),pubS:M.pubS,busy:M.busy});
          S.A.idx=null;M.d=null;M.supM={};M.supAt=Date.now();M.pubSC={};go('mkt');await __sleep(300);await idle();o.file=snap();o.dbg={err:M.pubSErr,idx:S.A.idx,n:Object.assign({},__X.n),fail:S.A.fail};
          document.getElementById('mkPubBtn').click();await __sleep(700);const dlg=document.getElementById('mkpDlg');o.fileDlg=dlg?dlg.innerText:'';o.fileAddBtn=!!(dlg&&dlg.querySelector('[data-mkpadd="2026-11"],[data-pa="2026-11"]'))||/2026-11[^\n]{0,60}한 달로 환산/.test(o.fileDlg);if(dlg)dlg.hidden=true;
          document.querySelector('#mkSrcMode button[data-v=pub]').click();await __sleep(300);await idle();o.pub=snap();
          // S41-01: 받는 중 연속 전환
          let rel;__X.gate=new Promise(r=>rel=r);M.pubSC={};S.A.idx=null;
          document.querySelector('#mkSrcMode button[data-v=file]').click();await __sleep(150);document.querySelector('#mkSrcMode button[data-v=pub]').click();await __sleep(150);document.querySelector('#mkSrcMode button[data-v=file]').click();await __sleep(300);
          o.mid={busy:M.busy,mode:M.srcMode};rel();__X.gate=null;await idle();await __sleep(500);await idle();
          o.after=snap();o.afterTxt=document.getElementById('pMkt')?document.getElementById('pMkt').innerText.includes('시장 자료를 여는 중'):null;o.afterTbl=document.querySelectorAll('#mkBody table tr, #pMkt table tr').length;
          o.pressed=[...document.querySelectorAll('#mkSrcMode button')].map(b=>b.dataset.v+':'+b.getAttribute('aria-pressed')).join(',');
          // S41-02 · 04
          const kal=()=>{const A=F.mkCmpAgg();let se=0,pp=0;for(const x of A.rows)if(x.k==='KAL'){se+=x.se;pp+=x.pp;}return {se,pp,m1:A.m1,sE:A.T.sE,pE:A.T.pE};};
          document.getElementById('mkCmpBtn').click();await __sleep(800);document.querySelector('#mkxDlg .seg[data-g=lv] button[data-v=a]').click();await __sleep(300);o.c0=kal();
          const Dc=F.mkCmpData();let e6=0;for(let i=Dc.Dp.pubAt;i<Dc.Dp.nPub;i++)if(Dc.Dp.e&&Dc.Dp.e[i]===6)e6++;o.e6=e6;o.nEq=Dc.Dp.nPub===Dc.Dp.n;
          document.querySelector('#mkxDlg [data-x=close]').click();
          const C=DB.mkCfg||(DB.mkCfg={al:{},rt:{}});C.al=C.al||{};const prev=C.al.KAL;C.al.KAL={s:432,all:1};F.mkSeatEst&&F.mkSeatEst(M.d);
          document.getElementById('mkCmpBtn').click();await __sleep(800);o.c1=kal();o.txt=document.querySelector('#mkxDlg').innerText.includes('추정 ÷ (실측 × 포털 탑승객 ÷ 파일 탑승객) − 1');
          document.querySelector('#mkxDlg [data-x=close]').click();if(prev)C.al.KAL=prev;else delete C.al.KAL;
          o.help=document.body.innerHTML.includes('추정 ÷ (실측 × 포털 탑승객 ÷ 파일 탑승객) − 1이고');o.helpOld=document.body.innerHTML.includes('추정 ÷ 실측 × 탑승객 비율 − 1');
          window.fetch=window.__f0;return o;})()""")
        print(json.dumps(r.get("dbg"),ensure_ascii=False)[:800])
        f,pu,a=r['file'],r['pub'],r['after']
        ck(f['mode']=='file' and f['base']==166 and f['r']['p12']==9300,'S41-03 실적 파일 기준: 11월(파일) 유지 · 항공포털 11월이 29/30일이어도 완결 12월 9,300명을 붙임',f)
        ck(not f['hold'] or all(h>'2026-11' for h in f['hold']),'S41-03 파일이 채운 11월은 보류 목록에 없음',f)
        ck(not r['fileAddBtn'],'S41-03 가져오기 창에 11월 「한 달로 환산」 없음')
        ck(pu['mode']=='pub' and pu['hold'] and pu['hold'][0]=='2026-11' and pu['r']['p12']==0,'S41-03 항공포털 기준은 앞 달 보류 규칙 그대로(11월 보류 · 12월 안 붙임)',pu)
        ck(r['mid']['busy'],'S41-01 시험 조건: 응답을 기다리는 동안 전환(받는 중)')
        ck(a['mode']=='file' and a['base']==166 and not a['busy'] and r['afterTxt'] is False and r['afterTbl']>0 and 'file:true' in r['pressed'],'S41-01 연속 전환 뒤 마지막 기준(실적 파일)으로 계산 · 「여는 중」 없음 · 표 · 단추 표시',{'a':a,'t':r['afterTxt'],'n':r['afterTbl'],'p':r['pressed']})
        ck(r['e6']==0 and r['nEq'],'S41-04 비교의 항공포털 쪽은 실측 월 환산 좌석 없이 순수 추정',{'e6':r['e6'],'nEq':r['nEq']})
        ck(r['c1']['se']>r['c0']['se']*1.2 and r['c1']['pp']==r['c0']['pp'],'S41-02 대한항공 편당 432석 저장 뒤 비교 창 다시 열면 새 좌석으로 계산(여객은 같음)',{'c0':r['c0'],'c1':r['c1']})
        ck(r['txt'] and r['help'] and not r['helpOld'],'S41-05 비교 창 · 도움말 산식 = 추정 ÷ (실측 × 포털 탑승객 ÷ 파일 탑승객) − 1')
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    print(f'\n== shot117: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
