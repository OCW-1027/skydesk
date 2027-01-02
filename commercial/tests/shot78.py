# 3.30.8: GPT 10차 검수(S10-01 ~ S10-04) 재현값 고정
#  S10-01 모양이 맞지 않는 월 자료 → 그 달 전체를 받지 못한 달로(일부 날짜만 남기지 않음) · 1분 동안 다시 요청하지 않음
#  S10-02 실제 「새로 받기」 버튼이 화면 기간 밖의 통합 전 기번 수집 실패일을 바로 1회 다시 받음
#  S10-03 자료 목록이 비었거나 예전에 받은 날만 남은 경우 — 제외로 세고 주간 값의 분모에 넣지 않음
#  S10-04 조회 시작 때의 보기로 판정 · 화면 조건이 변경되면 앞 조회의 뒤 단계 요청을 보내지 않음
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
        async def page(init=''):
            pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
            await pg.add_init_script('window.__SD_NOLOGIN__=true;'+init);await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
            await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=180000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=180000);await pg.evaluate(PREP);return pg
        pg=await page()

        # ── S10-01: 모양이 맞지 않는 월 자료 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),o={};const I={from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']};
          const good={'2026-11-01':{'ICN|D':{'KE|NRT':[3,500]}}},badV=Object.assign({},good,{'2026-11-30':{'ICN|D':{'KE|NRT':null}}});
          const run=async(raw,days)=>{__prep({idx:I,from:'2026-11-01',to:'2026-11-03',got:['2026-10','2026-12'],days:[]});__mock((k,key)=>k==='m'&&key==='2026-11'?{v:'ok',raw,days}:{v:'fail'});F.supRender();const t=await __settle();
            const x={m:__n.m['2026-11']||0,fail:!!(S.A.fail||{})['2026-11'],got:!!S.A.m['2026-11'],partial:!!S.A.d['2026-11-01'],busy:Object.keys(S.A.busy).length,need:F.msupNeedLoad(['2026-11-01']),loading:t.loading,miss:t.miss};
            F.supRender();await __settle();x.m2=__n.m['2026-11']||0;S.A.fail['2026-11']=Date.now()-61e3;F.supRender();await __settle();x.m61=__n.m['2026-11']||0;__unmock();return x;};
          o.nullv=await run(null,badV);o.json=await run('{"days":{"2026-11-01":',null);o.nodays=await run('{"ver":1}',null);o.wrongday=await run(null,{'2026-10-31':{'ICN|D':{'KE|NRT':[1]}}});o.neg=await run(null,{'2026-11-02':{'ICN|D':{'KE|NRT':[-1,0]}}});
          /* 정상 월 자료(값 1칸 · 2칸 · 여객 null)는 받음 */
          __prep({idx:I,from:'2026-11-01',to:'2026-11-02',got:['2026-10','2026-12'],days:[]});__mock((k,key)=>k==='m'?{v:'ok',days:{'2026-11-01':{'ICN|D':{'KE|NRT':[3,500],'OZ|NRT':[2]},'GMP|A':{'KE|CJU':[1,null]}},'2026-11-02':{'ICN|D':{'KE|NRT':[3,480]}}}}:{v:'fail'});F.supRender();const t=await __settle();o.good={got:!!S.A.m['2026-11'],d1:!!S.A.d['2026-11-01'],src:t.src.slice(0,40)};__unmock();return o;})()""")
        ok1=all(v['m']==1 and v['fail'] and not v['got'] and not v['partial'] and v['busy']==0 and v['need'] is False and not v['loading'] and '받지 못한 달 2026-11' in v['miss'] and v['m2']==1 and v['m61']==2 for v in [r['nullv'],r['json'],r['nodays'],r['wrongday'],r['neg']])
        chk(ok1,'S10-01 모양이 맞지 않는 월 자료(값 null · 잘린 글 · days 없음 · 다른 달 날짜 · 음수) → 받지 못한 달 · 일부 날짜 남기지 않음 · 조회 종료 · 1분 안 재요청 0회 · 61초 뒤 1회',{k:{x:r[k][x] for x in ['m','fail','got','partial','need','loading','m2','m61']} for k in ['nullv','json','nodays','wrongday','neg']})
        chk(r['good']['got'] and r['good']['d1'] and '항공포털 실적 2일' in r['good']['src'],'S10-01 정상 월 자료(값 1칸 · 2칸 · 여객 null)는 그대로 받음',r['good'])

        # ── S10-03: 빈 목록 · 예전에 받은 날만 남은 경우 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),o={},I={from:'2026-10-01',to:'2026-11-30',months:['2026-10','2026-11']};
          __prep({idx:I,sm:'live',from:'2026-12-01',to:'2026-12-03',days:[]});__mock(()=>({v:'fail'}));const W0=F.msupWin();F.supRender();let t=await __settle();o.empty={cur:W0.cur.length,xc:W0.xc.length,src:t.src,miss:t.miss};
          __prep({idx:I,sm:'live',from:'2026-12-01',to:'2026-12-03',live:{'2026-12-01':1,'2026-12-03':1},cache:{'2026-12-02':1}});F.supRender();t=await __settle();const W=F.msupWin();o.cache={src:t.src,miss:t.miss,wk:t.wk,cur:W.cur,xc:W.xc};
          /* 같은 조건 — 2일이 목록에 있으면 3일 집계 · 주간 7편 */
          __prep({idx:I,sm:'live',from:'2026-12-01',to:'2026-12-03',live:{'2026-12-01':1,'2026-12-02':1,'2026-12-03':1}});F.supRender();t=await __settle();o.full={src:t.src,wk:t.wk};__unmock();return o;})()""")
        e,c,f=r['empty'],r['cache'],r['full']
        chk(e['cur']==0 and e['xc']==3 and '선택 기간 3일' in e['src'] and '제외 3일' in e['src'] and '보유 범위 밖 3일' in e['miss'],'S10-03 실시간 수집만 · 목록이 빈 경우: 선택 3일 = 제외 3일(보유 범위 밖)',e)
        chk('선택 기간 3일' in c['src'] and '실시간 수집 2일' in c['src'] and '+ 제외 1일' in c['src'] and '실시간 수집 없음 1일 — 2026-12-02' in c['miss'] and c['wk']==7 and c['cur']==['2026-12-01','2026-12-03'] and c['xc']==['2026-12-02'],
            'S10-03 예전에 받은 12-02만 목록에 없음: 실시간 2일 + 제외 1일, 주간 운항 7편(4.67편 아님)',c)
        chk(f['wk']==7 and '실시간 수집 3일' in f['src'],'S10-03 대조: 목록에 3일 모두 있으면 3일 집계 · 주간 7편',f)

        # ── S10-04: 조회 시작 때의 보기 고정 · 변경된 조건의 앞 조회 뒤 단계 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),o={},I={from:'2026-10-01',to:'2026-12-04',months:['2026-10','2026-11','2026-12']},D={'2026-11-30':{'ICN|D':{'KE|NRT':[3,500]}}};
          /* 가: 함수 — 자동 보기로 시작, 월 파일 대기 중 「실시간 수집만」으로 변경한 후 정상 월 파일 도착 → 앞 조회는 11-30 실시간 파일을 요청하지 않음 */
          __prep({idx:I,from:'2026-11-30',to:'2026-11-30',got:['2026-10','2026-12'],days:['2026-11-30']});__mock((k)=>k==='m'?{v:'ok',ms:300,days:D}:{v:'ok',f:2});
          let p=F.msupEnsure(['2026-11-30']);await __sleep(50);S.sm='live';await p;o.a={d:__n.d['2026-11-30']||0,m:__n.m['2026-11']||0,got:!!S.A.m['2026-11']};__unmock();
          /* 대조: 같은 상황에서 보기를 변경하지 않고 월 파일이 실패하면 → 빈 날을 실시간 수집으로 1회 */
          __prep({idx:I,from:'2026-11-30',to:'2026-11-30',got:['2026-10','2026-12'],days:['2026-11-30']});__mock((k)=>k==='m'?{v:'fail',ms:300}:{v:'ok',f:2});await F.msupEnsure(['2026-11-30']);o.ctl={d:__n.d['2026-11-30']||0};__unmock();
          /* 나: 화면 — 자동 보기로 11-30 조회(월 파일 실패 예정, 300ms) → 받는 중에 기간을 12-01 ~ 12-03(이미 받은 자료)로 바꿈 → 앞 조회는 11-30 실시간 요청을 보내지 않음 · 새 화면 유지 */
          __prep({idx:I,cmp:'yoy',from:'2026-11-30',to:'2026-11-30',got:['2026-10','2026-12'],days:['2026-11-30'],a:{'2026-12-01':[2,300],'2026-12-02':[2,300],'2026-12-03':[2,300]}});__mock((k)=>k==='m'?{v:'fail',ms:300}:{v:'ok',f:2});
          F.supRender();await __sleep(60);S.from='2026-12-01';S.to='2026-12-03';F.supRender();await __sleep(700);const t=__scr();o.b={d:__n.d['2026-11-30']||0,m:__n.m['2026-11']||0,src:t.src.slice(0,40),loading:t.loading,lw:S.loadingW};__unmock();
          /* 다: 조건을 오가도 같은 월 파일은 한 번만(공유) · 진행 목록 비움 */
          __prep({idx:I,from:'2026-11-03',to:'2026-11-05',got:['2026-10','2026-12'],days:[]});__mock((k)=>k==='m'?{v:'ok',ms:300,days:{'2026-11-03':{'ICN|D':{'KE|NRT':[1,9]}},'2026-11-04':{'ICN|D':{'KE|NRT':[1,9]}},'2026-11-05':{'ICN|D':{'KE|NRT':[1,9]}}}}:{v:'fail'});
          F.supRender();await __sleep(40);S.sm='ap';F.supRender();await __sleep(40);S.sm='auto';F.supRender();const t2=await __settle();o.c={m:__n.m['2026-11']||0,busy:Object.keys(S.A.busy).length,cb:Object.keys(S.cb||{}).length,src:t2.src.slice(0,40),loading:t2.loading};__unmock();return o;})()""")
        chk(r['a']=={'d':0,'m':1,'got':True} and r['ctl']['d']==1,'S10-04 함수: 월 파일 대기 중 보기를 변경해도 앞 조회는 시작 때 보기(자동)로 판정 — 정상 월 파일을 받은 날의 실시간 요청 0회(대조: 월 실패 시 1회)',r)
        chk(r['b']['d']==0 and r['b']['m']==1 and '항공포털 실적 3일' in r['b']['src'] and not r['b']['loading'],'S10-04 화면: 받는 중에 조건을 변경하면 앞 조회의 뒤 단계(빈 날 실시간 요청)를 보내지 않음 · 새 화면 유지',r['b'])
        chk(r['c']['m']==1 and r['c']['busy']==0 and r['c']['cb']==0 and '항공포털 실적 3일' in r['c']['src'] and not r['c']['loading'],'S10-04 조건을 자동 → 항공포털 실적만 → 자동으로 오가도 월 파일 1회 공유 · 진행 목록 비움',r['c'])
        await pg.close()

        # ── S10-02: 실제 「새로 받기」 버튼 — 화면 기간 밖의 통합 전 기번 수집 실패일 ──
        pg=await page("(()=>{const D=Date,off=new D('2026-12-18T03:00:00Z').getTime()-D.now();class X extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+off);}static now(){return D.now()+off;}}window.Date=X;})()")
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP();['sd-exreg-ok','sd-exreg-days','sd-exreg'].forEach(k=>localStorage.removeItem(k));
          __prep({idx:{from:'2026-10-01',to:'2026-12-17',months:['2026-10','2026-11','2026-12']},dn:'7',days:['2026-12-18'],got:['2026-10','2026-11','2026-12']});let mode='fail';
          __mock((k,key)=>k==='d'&&key==='2026-12-14'?(mode==='fail'?{v:'503'}:{v:'ok',f:1}):k==='d'&&key==='2026-12-18'?{v:'ok',f:2}:k==='d'?{v:'none'}:{v:'fail'});
          await F.msupExRegLearn();const a={n14:__n.d['2026-12-14']||0,ok:localStorage.getItem('sd-exreg-ok'),st:S.c['2026-12-14']&&S.c['2026-12-14'].st};
          mode='ok';const n0=__n.d['2026-12-14']||0;F.supRender();await __settle();document.getElementById('spReload').click();
          for(let i=0;i<60&&localStorage.getItem('sd-exreg-ok')!=='2026-12-17';i++)await __sleep(100);await __settle();
          const b={n14:(__n.d['2026-12-14']||0)-n0,ok:localStorage.getItem('sd-exreg-ok'),reg:!!F.msupExReg()['HL7611']};__unmock();return {a,b};})()""")
        chk(r['a']['n14']==1 and r['a']['ok'] is None and r['a']['st']=='fail' and r['b']['n14']==1 and r['b']['ok']=='2026-12-17','S10-02 화면 기간 밖(12-14)의 기번 수집 실패일 — 실제 「새로 받기」 버튼으로 바로 1회 다시 받아 완료',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot78' if not E and not bad else 'FAIL shot78')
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
