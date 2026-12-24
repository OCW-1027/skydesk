# 3.32.1: GPT 19차 검수(S19-01 · S19-03) 재현값 고정
#  S19-01 두 기간에 같은 요일 자료가 없으면 맞추지 않고 안내 · 일별 추이 유지
#  S19-03 최근 N일에서 날 수가 같아도 기간 중간에 빠진 날이 있으면 요일 구성을 맞춤
#  대조: 빠진 날 없는 7일 · 1년(앞 기간, 빠진 날 없음 — 원래 요일 불균형은 건드리지 않음)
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
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),S=F.MSUP(),o={};const dn=s=>Math.round(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5),ds=n=>new Date(n*864e5).toISOString().slice(0,10);
          const kpi=()=>{const k=[...document.querySelectorAll('#spBody .kpi')].find(x=>(x.querySelector('span')||{}).textContent.startsWith('주간 운항'));return k?k.innerText.replace(/\s+/g,' '):'';};
          const nt=()=>{const w=document.getElementById('spWdN');return w?w.innerText:'';};
          const run=async(cfg,on)=>{S.wd=on;__prep(cfg);__mock(()=>({v:'fail'}));F.supRender();const t=await __settle();__unmock();const body=document.getElementById('spBody').innerText,day=document.getElementById('spDay');return {wk:t.wk,kpi:kpi(),note:nt(),empty:body.includes('선택한 기간에 자료가 없습니다'),day:!!day&&day.children.length>0};};
          /* S19-01: 직접 11-08 ~ 14 · 바로 앞, 선택 11-10만 4편 · 비교 11-02만 3편(공통 요일 없음) */
          const c1={'2026-11-10':4,'2026-11-02':3},b1={sm:'live',cmp:'prev',dn:'c',from:'2026-11-08',to:'2026-11-14',cache:c1,days:Object.keys(c1)};
          o.a1=await run(b1,true);o.a0=await run(b1,false);
          /* S19-03: 최근 7일 · 바로 앞, 10-30 ~ 11-13 중 11-09(월) 없음, 11-13(금) 10편 · 11-02(월) 8편 · 나머지 1편 */
          const c3={};for(let n=dn('2026-10-30');n<=dn('2026-11-13');n++){const d=ds(n);if(d==='2026-11-09')continue;c3[d]=d==='2026-11-13'?10:d==='2026-11-02'?8:1;}
          const b3={sm:'live',cmp:'prev',days:7,cache:c3,days_:Object.keys(c3)};b3.days=7;const b3x=Object.assign({},b3,{});
          o.b1=await run(Object.assign({sm:'live',cmp:'prev',dn:7,cache:c3,days:Object.keys(c3)}),true);o.b0=await run(Object.assign({sm:'live',cmp:'prev',dn:7,cache:c3,days:Object.keys(c3)}),false);
          /* 대조 1: 빠진 날 없는 14일(1편씩, 금요일만 3편) — 켬 · 끔 같음 */
          const c4={};for(let n=dn('2026-10-31');n<=dn('2026-11-13');n++){const d=ds(n);c4[d]=new Date(n*864e5).getUTCDay()===5?3:1;}
          o.c1=await run({sm:'live',cmp:'prev',dn:7,cache:c4,days:Object.keys(c4)},true);o.c0=await run({sm:'live',cmp:'prev',dn:7,cache:c4,days:Object.keys(c4)},false);
          /* 대조 2: 1년 · 앞 기간, 730일 빠짐없이(요일마다 다른 편수) — 원래 요일 불균형은 건드리지 않음 */
          const c5={};for(let n=dn('2026-11-13')-729;n<=dn('2026-11-13');n++){const d=ds(n);c5[d]=1+new Date(n*864e5).getUTCDay();}
          o.d1=await run({sm:'live',cmp:'prev',dn:365,cache:c5,days:Object.keys(c5)},true);o.d0=await run({sm:'live',cmp:'prev',dn:365,cache:c5,days:Object.keys(c5)},false);
          S.wd=true;return o;})()""")
        g=lambda k:r[k]
        chk(not g('a1')['empty'] and g('a1')['day'] and '요일 맞춤 안 함' in g('a1')['note'] and abs(g('a1')['wk']-28)<0.6 and g('a1')['kpi']==g('a0')['kpi'],'S19-01 공통 요일 없음 → 맞추지 않고 「요일 맞춤 안 함」 안내 · 「자료 없음」이 아님 · 일별 추이 표시 · 값은 끔과 같음(주간 28편)',[g('a1'),g('a0')])
        chk(not g('a0')['empty'] and g('a0')['day'] and not g('a0')['note'],'S19-01 대조: 끄면 전과 같음',g('a0'))
        chk('선택 기간 6일 (1일 뺌 — 2026-11-13)' in g('b1')['note'] and '비교 기간 6일 (1일 뺌)' in g('b1')['note'] and abs(g('b1')['wk']-7)<0.6 and '0.0%' in g('b1')['kpi'],'S19-03 최근 7일 · 11-09 빠짐 → 선택 11-13 · 비교 11-02 뺌 · 6일 대 6일 · 주간 7편 · 증감 0.0%',g('b1'))
        chk(not g('b0')['note'] and abs(g('b0')['wk']-16)<0.6 and '14.3%' in g('b0')['kpi'],'S19-03 대조: 끄면 전과 같음(주간 16편 · +14.3%)',g('b0'))
        chk(not g('c1')['note'] and g('c1')['kpi']==g('c0')['kpi'] and g('c1')['wk']==g('c0')['wk'],'대조: 빠진 날 없는 최근 7일은 켬 · 끔 같음 · 안내 없음',[g('c1'),g('c0')])
        chk(not g('d1')['note'] and g('d1')['kpi']==g('d0')['kpi'] and g('d1')['wk']==g('d0')['wk'],'대조: 1년 · 앞 기간 빠진 날 없음 → 원래 요일 불균형(53주째 요일)은 맞추지 않음 · 켬 · 끔 같음',[g('d1'),g('d0')])
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot87' if not E and not bad else 'FAIL shot87')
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
