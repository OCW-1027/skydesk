# 3.32.0: 정기 개선 3 · 4순위
#  A 공급 동향 비교 요일 맞춤 — 자료가 누락된 날이 있으면 두 기간의 날 수 · 요일 구성을 같게(끄면 전과 같음)
#  B 시장 분석 보류한 달 직접 추가 — 날짜가 빠져 보류한 자동 월을 한 달로 환산해 추가 · 취소 · 다 차면 실제 자료로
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
        # 3.43.2(S41-03): 실적 파일이 2026-11까지 있어 실적 파일 기준에서는 11월 「한 달로 환산」이 나오지 않음 — 보류 달 추가는 「항공포털」 기준에서 확인
        await pg.add_init_script('window.__SD_NOLOGIN__=true;try{localStorage.setItem("skd.mkSrc","pub")}catch(e){}');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate(PREP);await pg.evaluate("go('mkt')");await pg.wait_for_function("!__tw.f().MK().busy&&!!__tw.f().MK().d",timeout=180000)

        # ── B. 보류한 달 직접 추가: 11월 29/30일(여객 8,700) · 12월 완결(9,300) ──
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={},n={};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          const X={d11:'29'};const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
          window.fetch=function(u){u=String(u);let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){n[m[1]]=(n[m[1]]||0)+1;const v=m[1]==='2026-11'?X.d11:'full';return v==='503'?res(503):res(200,{days:mk(m[1],v==='29'?1:0,v==='zero'?0:300)});}
            if(u.includes('/m/index.json'))return res(200,{months:[]});return Promise.reject(new Error('x'));};
          const ym=(2026-2013)*12+10;const rows=()=>{const D=M.d;let p=0,f=0,p12=0;for(let i=0;i<D.n;i++)if(D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[D.a[i]]==='KAL'){if(D.ym[i]===ym){if(D.p[i]>0)p+=D.p[i];if(D.f[i]>0)f+=D.f[i];}if(D.ym[i]===ym+1&&D.p[i]>0)p12+=D.p[i];}return {p,f,p12};};
          const dlg=async()=>{document.getElementById('mkPubBtn').click();await __sleep(500);const g=document.getElementById('mkpDlg');return g;};
          const snap=async()=>{const g=await dlg(),t=g.innerText,o2={r:rows(),hold:M.pubSHold&&M.pubSHold.map(h=>[h.m,h.have,h.need]),est:M.pubSEst&&M.pubSEst.map(e=>e.m),stale:M.pubSStale,pa:JSON.parse(JSON.stringify((DB.mkCfg||{}).pubAdd||null)),add:[...g.querySelectorAll('[data-pubadd]')].map(b=>b.textContent),del:[...g.querySelectorAll('[data-pubdel]')].map(b=>b.textContent),txt:t.includes('환산해 추가함(추정)')};return o2;};
          const reload=async()=>{M.d=null;M.lfR=null;await F.mkLoad();};
          S.A.idx={from:'2026-11-01',to:'2026-12-31',months:['2026-11','2026-12']};if(DB.mkCfg)delete DB.mkCfg.pubAdd;M.pubSC={};M.supM=null;M.supAt=0;M.supLF=0;await reload();o.a=await snap();
          document.querySelector('#mkpDlg [data-pubadd]').click();for(let i=0;i<100&&(M.busy||!M.d||M.pubSHold);i++)await __sleep(100);await __sleep(400);o.b=await snap();
          await reload();o.b2=await snap();
          document.querySelector('#mkpDlg [data-pubdel]').click();for(let i=0;i<100&&(M.busy||!M.d||!M.pubSHold);i++)await __sleep(100);await __sleep(400);o.c=await snap();
          await F.mkPubAddSet('2026-11',{have:29,need:30,at:'t'});o.d0=await snap();X.d11='full';await reload();o.d=await snap();
          X.d11='29';await reload();o.e=await snap();
          M.pubSC={};X.d11='zero';await reload();o.f=await snap();
          X.d11='503';await reload();o.g=await snap();
          document.getElementById('mkpDlg').hidden=true;window.fetch=window.__f0;if(DB.mkCfg)delete DB.mkCfg.pubAdd;S.A.idx=null;M.pubSC={};M.d=null;return o;})()""")
        g=lambda k:r[k]
        chk(g('a')['hold']==[['2026-11',29,30]] and g('a')['r']=={'p':0,'f':0,'p12':0} and g('a')['add']==['2026-11 29일 자료를 한 달로 환산해 추가'] and g('a')['pa'] is None,'보류: 11월 29/30일 → 11 · 12월 반영 없음 · 공개 자료 창에 「2026-11 29일 자료를 한 달로 환산해 추가」 단추',g('a'))
        chk(g('b')['hold'] is None and g('b')['r']=={'p':9000,'f':60,'p12':9300} and g('b')['est']==['2026-11'] and g('b')['pa'] and g('b')['pa'].get('2026-11',{}).get('have')==29 and g('b')['txt'] and g('b')['del']==['2026-11 추가 취소'],'추가: 11월 = 8,700 × 30 ÷ 29 = 9,000명 · 운항 60편(추정) · 12월 9,300명 이어 붙임 · 선택 저장(DB.mkCfg.pubAdd) · 「추가 취소」 단추',g('b'))
        chk(g('b2')['r']=={'p':9000,'f':60,'p12':9300} and g('b2')['est']==['2026-11'],'다시 만들어도 저장한 선택대로 같은 값(한 번만)',g('b2'))
        chk(g('c')['hold']==[['2026-11',29,30]] and g('c')['r']=={'p':0,'f':0,'p12':0} and (g('c')['pa'] or {}).get('2026-11',{}).get('del')==1 and g('c')['est'] is None,'추가 취소: 다시 보류 · 11 · 12월 반영 없음 · 저장한 선택은 지움 표시(3.33.0 팀 공유)',g('c'))
        chk(g('d')['r']=={'p':9000,'f':60,'p12':9300} and g('d')['est'] is None and g('d')['hold'] is None,'그 달 자료가 모두 모이면(30/30일) 실제 자료로 자동으로 바뀜(추정 표시 없음)',g('d'))
        chk(g('e')['r']['p']==9000 and g('e')['stale']==['2026-11'] and g('e')['est'] is None,'완결 보관본이 있으면 다시 29일이 와도 보관본(실제 자료)이 추정보다 우선',g('e'))
        chk(g('f')['hold']==[['2026-11',30,30]] and g('f')['add']==[] and g('f')['r']['p12']==0,'여객 값 없음으로 보류한 달은 추가 단추 없음 · 12월 붙이지 않음',g('f'))
        chk(g('g')['hold']==[['2026-11',0,30]] and g('g')['add']==[] and g('g')['r']['p12']==0,'받지 못해 보류한 달은 추가 단추 없음 · 12월 붙이지 않음',g('g'))

        # ── A. 비교 요일 맞춤(공급 동향) ──
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),S=F.MSUP(),o={};const dn=s=>Math.round(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5),ds=n=>new Date(n*864e5).toISOString().slice(0,10),wd=s=>((dn(s)%7)+7)%7;
          const kpi=()=>{const k=[...document.querySelectorAll('#spBody .kpi')].find(x=>(x.querySelector('span')||{}).textContent.startsWith('주간 운항'));return k?k.innerText.replace(/\s+/g,' '):'';};
          const nt=()=>{const w=document.getElementById('spWdN');return w?w.innerText:'';};
          const run=async(cfg)=>{__prep(cfg);__mock(()=>({v:'fail'}));F.supRender();const t=await __settle();__unmock();return {wk:t.wk,kpi:kpi(),note:nt(),miss:t.miss,chk:(document.getElementById('spWd')||{}).checked};};
          /* 52주 전: 선택 2026-11-01 ~ 14, 비교 2025-11-02 ~ 15. 11-04와 같은 요일은 10편, 나머지 1편. 비교 기간 2025-11-05(11-04의 짝) 자료 없음 */
          const H=wd('2026-11-04'),live={};for(let i=0;i<14;i++){const c=ds(dn('2026-11-01')+i),q=ds(dn(c)-364);live[c]=wd(c)===H?10:1;if(q!=='2025-11-05')live[q]=wd(q)===H?10:1;}
          const base={sm:'live',cmp:'yoy',dn:'c',from:'2026-11-01',to:'2026-11-14',cache:live,days:Object.keys(live)};
          S.wd=true;o.on=await run(base);S.wd=false;o.off=await run(base);S.wd=true;
          /* 빠진 날 없음 — 켬 · 끔 같음 */
          const full=Object.assign({},live,{'2025-11-05':10});o.f1=await run(Object.assign({},base,{cache:full,days:Object.keys(full)}));S.wd=false;o.f0=await run(Object.assign({},base,{cache:full,days:Object.keys(full)}));S.wd=true;
          /* 바로 앞 같은 기간: 선택 11-08 ~ 14, 비교 11-01 ~ 07, 비교 기간 11-03 자료 없음 → 선택 기간 11-10(같은 요일) 뺌 */
          const lv2={};for(let i=0;i<14;i++){const d=ds(dn('2026-11-01')+i);if(d!=='2026-11-03')lv2[d]=1;}o.pv=await run({sm:'live',cmp:'prev',dn:'c',from:'2026-11-08',to:'2026-11-14',cache:lv2,days:Object.keys(lv2)});
          /* 직접: 함수 */
          o.u=F.msupWdMatch(['2026-11-08','2026-11-09','2026-11-10'],['2026-11-01','2026-11-02'],7);
          /* 화면 단추 */
          __prep(base);__mock(()=>({v:'fail'}));F.supRender();await __settle();const cb=document.getElementById('spWd');cb.checked=false;cb.dispatchEvent(new Event('change'));await __settle();o.ui0={on:S.wd,note:nt()};cb.checked=true;cb.dispatchEvent(new Event('change'));await __settle();o.ui1={on:S.wd,note:!!nt()};__unmock();
          o.H=H;return o;})()""")
        on,off=r['on'],r['off']
        chk(on['chk'] and abs(on['wk']-22/13*7)<0.6 and '선택 기간 13일 (1일 뺌 — 2026-11-04)' in on['note'] and '비교 기간 13일' in on['note'] and '0.0%' in on['kpi'],'요일 맞춤 켬(52주 전): 비교 2025-11-05 자료 없음 → 선택 기간에서 짝 11-04 뺌 · 두 기간 13일 · 주간 운항 증감 0.0%',on)
        chk(not off['note'] and abs(off['wk']-16)<0.6 and '35.1%' in off['kpi'],'요일 맞춤 끔: 전과 같음(선택 14일 주간 16편 · 비교 13일, 증감 +35.1%)',off)
        chk(not r['f1']['note'] and r['f1']['kpi']==r['f0']['kpi'] and r['f1']['wk']==r['f0']['wk'],'빠진 날이 없으면 켬 · 끔 결과 같음 · 요일 맞춤 안내 없음',[r['f1'],r['f0']])
        chk('선택 기간 6일 (1일 뺌 — 2026-11-10)' in r['pv']['note'] and '비교 기간 6일' in r['pv']['note'],'바로 앞 같은 기간: 비교 11-03 자료 없음 → 선택 기간에서 같은 요일 11-10 뺌 · 두 기간 6일',r['pv'])
        chk(r['u']=={'cur':['2026-11-08','2026-11-09'],'pre':['2026-11-01','2026-11-02'],'dc':['2026-11-10'],'dp':[]},'함수: 짝 없는 날을 먼저 뺌(11-10 ↔ 11-03 없음)',r['u'])
        chk(r['ui0']=={'on':False,'note':''} and r['ui1']['on'] and r['ui1']['note'],'「요일 맞춤」 단추로 끄고 켬',[r['ui0'],r['ui1']])
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot86' if not E and not bad else 'FAIL shot86')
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
