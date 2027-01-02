# 3.30.9: GPT 11차 검수(S11-01) 재현값 고정
#  실시간 수집 날짜 목록의 중간 날짜가 바뀌어도(길이 · 마지막 날짜 같음) 새 목록으로 집계 · 제외 · 표를 다시 계산
#  + 같은 달을 기다리는 조회 둘이 월 자료를 한 번만 반영(다음 정기 개선 목록 확인)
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
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP)

        # ── S11-01: 실제 「새로 받기」로 목록 1 · 2 · 4일 → 1 · 3 · 4일(길이 · 마지막 날짜 같음), 네 날짜 파일 모두 받아 둔 상태 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),FL={'2026-12-01':1,'2026-12-02':9,'2026-12-03':1,'2026-12-04':1},o={};
          __prep({idx:{from:'2026-10-01',to:'2026-11-30',months:['2026-10','2026-11']},sm:'live',from:'2026-12-01',to:'2026-12-04',days:['2026-12-01','2026-12-02','2026-12-04'],cache:FL});
          const rows=()=>{const W=F.msupWin(),cur=new Set(W.cur),R=F.msupRecs().filter(x=>cur.has(x.d));let hl=0;for(const x of R)if(x.key==='ICN-NRT')hl+=x.f;return {cur:W.cur,xc:W.xc,recDays:[...new Set(R.map(x=>x.d))].sort(),hl};};
          __mock(()=>({v:'fail'}));F.supRender();let t=await __settle();o.before=Object.assign({wk:t.wk,src:t.src.slice(0,70),miss:t.miss},rows());__unmock();
          /* 목록만 1 · 3 · 4일로 변경됨 — 날짜 파일은 그대로 */
          window.__f0=window.__f0||window.fetch;let ni=0;window.fetch=function(u){u=String(u);if(u.includes('/sup/index.json')||(u.includes('index.json')&&!u.includes('/supa/'))){ni++;return Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify({days:['2026-12-01','2026-12-03','2026-12-04'],upd:'t2'})});}
            if(u.includes('/supa/'))return Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify(S.A.idx)});const m=u.match(/(\\d{4}-\\d{2}-\\d{2})\\.json/);if(m)return Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify(__lv(FL[m[1]]||1))});return Promise.reject(new Error('x'));};
          document.getElementById('spReload').click();await __sleep(300);t=await __settle();o.after=Object.assign({wk:t.wk,src:t.src.slice(0,70),miss:t.miss,ni,idx:S.idx.days},rows());window.fetch=window.__f0;
          /* 기번별 좌석 표 · 원자료 CSV 범위 */
          o.after.csvDays=[...new Set(F.msupWin().cur)];return o;})()""")
        b0,a0=r['before'],r['after']
        chk(b0['cur']==['2026-12-01','2026-12-02','2026-12-04'] and abs(b0['wk']-25.67)<0.5,'S11-01 변경하기 전: 목록 1 · 2 · 4일 집계, 주간 25.67편(1 + 9 + 1편 ÷ 3일 × 7, 화면 26)',b0)
        chk(a0['ni']>=1 and a0['idx']==['2026-12-01','2026-12-03','2026-12-04'] and a0['cur']==['2026-12-01','2026-12-03','2026-12-04'] and a0['xc']==['2026-12-02'] and a0['recDays']==['2026-12-01','2026-12-03','2026-12-04']
            and abs(a0['wk']-7)<0.01 and a0['hl']==3 and '실시간 수집 3일' in a0['src'] and '+ 제외 1일' in a0['src'] and '2026-12-02' in a0['miss'] and a0['csvDays']==a0['cur'],
            'S11-01 「새로 받기」 뒤: 새 목록 1 · 3 · 4일로 집계(주간 7편, ICN–NRT 3편), 12-02는 제외 · 받아 둔 파일이 있어도 집계 · 그래프 · 표 · CSV에서 빠짐',a0)

        # ── 다음 정기 개선 목록 확인: 같은 달을 기다리는 조회 둘 → 월 자료 반영 · 자료 버전 증가 1회 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();__prep({idx:{from:'2026-10-01',to:'2026-11-30',months:['2026-10','2026-11']},from:'2026-11-01',to:'2026-11-02',got:['2026-10'],days:[]});
          __mock(k=>k==='m'?{v:'ok',ms:200,days:{'2026-11-01':{'ICN|D':{'KE|NRT':[1,9]}}}}:{v:'fail'});const v0=S.ver;await Promise.all([F.msupAMonth('2026-11'),F.msupAMonth('2026-11'),F.msupEnsure(['2026-11-01'])]);const o={m:__n.m['2026-11'],dv:S.ver-v0,got:!!S.A.m['2026-11']};__unmock();return o;})()""")
        chk(r=={'m':1,'dv':1,'got':True},'같은 달을 기다리는 조회 셋: 월 파일 요청 1회 · 반영과 자료 버전 증가 1회',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot79' if not E and not bad else 'FAIL shot79')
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
