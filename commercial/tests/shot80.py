# 3.31.0: 정기 개선 1 · 2순위
#  가. 공급 동향 밖에서 변경한 좌석(기준 정보 기재 · 좌석 입력 저장소 · 시장 분석 좌석 추정)을 공급 동향이 바로 반영
#  나. 시장 분석 · 실시간 운항 요청의 제한 시간과 형식 검사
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

        # ── 가: 좌석을 공급 동향 밖에서 바꿈 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),o={};
          __prep({idx:{from:'2026-10-01',to:'2026-11-30',months:['2026-10','2026-11']},sm:'live',from:'2026-12-01',to:'2026-12-03',live:{'2026-12-01':1,'2026-12-02':1,'2026-12-03':1}});
          const seat=()=>{const R=F.msupRecs().filter(x=>x.key==='ICN-NRT'&&x.al==='KE');return R.reduce((a,x)=>a+x.s,0)/Math.max(1,R.reduce((a,x)=>a+x.f,0));};
          F.supRender();await __settle();o.base=seat();
          /* ① 좌석 입력 저장소(rsc)를 공급 동향 화면 밖 경로로 바꿈 — 공급 동향의 자료 버전(MSUP.ver)은 그대로 */
          const v0=S.ver;F.stPut('rsc','T:KE|388',{s:380});o.rsc=seat();o.verSame=S.ver===v0;
          /* ② 기준 정보의 기재 좌석(기번 HL7611) */
          let t=DB.tails.find(x=>x.id==='HL7611');const added=!t;if(!t){t={id:'HL7611',type:'388',seats:0};DB.tails.push(t);}t.seats=399;o.tail=seat();
          /* ③ 화면도 바로 변경되는지 — 기번별 좌석 표의 계산 좌석 */
          F.supRender();await __settle();o.scr=document.getElementById('spBody').innerText.includes('2,793');
          /* 되돌림: 기번 좌석을 빼면 다시 380(항공사 × 기종 입력) */
          if(added)DB.tails.splice(DB.tails.indexOf(t),1);else t.seats=0;o.back=seat();F.stDel('rsc','T:KE|388');o.back2=seat();
          /* ④ 시장 분석 좌석 추정이 바뀜(MK.dv) → 집계를 다시 만듦 */
          const r1=F.msupRecs();const M=F.MK();M.dv=(M.dv||0)+1;o.mk=F.msupRecs()!==r1;o.same=F.msupRecs()===F.msupRecs();return o;})()""")
        chk(abs(r['base']-407)<0.5 and abs(r['rsc']-380)<0.5 and r['verSame'] and abs(r['tail']-399)<0.5 and r['scr'] and abs(r['back']-380)<0.5 and abs(r['back2']-407)<0.5 and r['mk'] and r['same'],
            '가. 공급 동향 밖에서 변경한 좌석 바로 반영: 기본 407 → 좌석 입력 380 → 기재 좌석 399(화면 주간 공급석 2,793석) → 되돌림 380 · 407, 시장 분석 좌석 추정 변경 시 다시 계산 · 변경된 것이 없으면 캐시 재사용',r)

        # ── 나-1: 시장 분석 자동 월 이어 붙이기 — 형식이 틀린 달은 「받지 못해 보류」, 앞 달은 붙음 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),o={};const full=m=>{const n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=n;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,300]}};return d;};
          S.A.idx={from:'2026-09-01',to:'2026-12-31',months:['2026-10','2026-11','2026-12']};S.tmo={m:300,i:300,d:300};
          __mock((k,key)=>k==='m'?(key==='2026-10'?{v:'ok',days:full('2026-10')}:key==='2026-11'?{v:'ok',raw:JSON.stringify({days:Object.assign(full('2026-11'),{'2026-11-30':{'ICN|D':{'KE|NRT':null}}})})}:{v:'hang'}):{v:'fail'});
          F.MK().pubSC={};const t0=Date.now(),R=await F.mkSupaRows('2026-09');o.ms=Date.now()-t0;o.from=R.from;o.to=R.to;o.n=R.rows.length;o.hold=R.hold;
          __mock((k,key)=>k==='m'?(key==='2026-10'?{v:'ok',days:full('2026-10')}:key==='2026-11'?{v:'ok',days:full('2026-11')}:{v:'hang'}):{v:'fail'});const R2=await F.mkSupaRows('2026-09');o.h2=R2.hold;o.to2=R2.to;__unmock();S.tmo=null;return o;})()""")
        chk(r['from']=='2026-10' and r['to']=='2026-10' and r['n']==1 and r['hold']==[{'m':'2026-11','have':0,'need':30,'fail':1}] and r['to2']=='2026-11' and r['h2']==[{'m':'2026-12','have':0,'need':31,'fail':1}] and r['ms']<3000,
            '나-1 시장 분석 자동 월: 값이 틀린 11월은 「받지 못해 보류」(10월은 붙음) · 답이 없는 12월은 제한 시간 뒤 보류',r)

        # ── 나-2: 시장 분석 실측 월 — 형식이 틀린 달은 건너뛰고 표시 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),S=F.MSUP(),M=F.MK(),o={};S.tmo={m:300,i:300,d:300};const good={upd:'t',month:'2026-11',days:['2026-11-29','2026-11-30'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4},2]}},regs:{HL7611:['KE','388']}};
          window.__f0=window.__f0||window.fetch;window.fetch=function(u){u=String(u);const ok=b=>Promise.resolve({ok:true,status:200,text:async()=>typeof b==='string'?b:JSON.stringify(b)});
            if(u.includes('/m/index.json'))return ok({months:['2026-11','2026-12','2027-01']});if(u.includes('/m/2026-11.json'))return ok(good);if(u.includes('/m/2026-12.json'))return ok({days:['2026-12-01'],src:{'ICN|D':{'KE|NRT':{bad:1}}}});if(u.includes('/m/2027-01.json'))return new Promise(()=>{});return Promise.reject(new Error('x'));};
          const t0=Date.now(),out=await F.mkSupFetch();o.ms=Date.now()-t0;o.got=Object.keys(out);o.skip=M.supSkip;
          window.fetch=u=>Promise.resolve({ok:true,status:200,text:async()=>JSON.stringify({months:'2026-11'})});try{await F.mkSupFetch();o.idxErr='';}catch(e){o.idxErr=e.message;}
          window.fetch=window.__f0;S.tmo=null;o.chk=[F.mkSupChk('2026-11',good),F.mkSupChk('2026-11',Object.assign({},good,{days:['2026-12-01']})),F.mkSupChk('2026-11',Object.assign({},good,{regs:[]}))];return o;})()""")
        chk(r['got']==['2026-11'] and r['skip']==['2026-12','2027-01'] and r['idxErr']=='목록 형식' and r['chk']==[True,False,False] and r['ms']<3000,'나-2 시장 분석 실측 월: 정상 11월만 받음 · 형식이 틀린 12월과 답이 없는 1월은 건너뛰고 기록 · 목록 형식 오류는 오류로',r)

        # ── 나-3: 실시간 운항 — 답이 없으면 제한 시간, 형식이 틀리면 오류 · 지난 편 실적 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),L=__tw.LV,o={};L.tmo=300;L.tmoH=300;window.__f0=window.__f0||window.fetch;
          window.fetch=()=>new Promise(()=>{});let t0=Date.now();try{await F.lvFetchJSON('https://example.test/live.json');o.hang='no error';}catch(e){o.hang=e.message;}o.ms=Date.now()-t0;
          window.fetch=()=>Promise.resolve({ok:true,status:200,text:async()=>'123'});try{await F.lvFetchJSON('https://example.test/live.json');o.num='no error';}catch(e){o.num=e.message;}
          window.fetch=()=>Promise.resolve({ok:true,status:200,text:async()=>'<html>'});try{await F.lvFetchJSON('https://example.test/live.json');o.html='no error';}catch(e){o.html=e.message.slice(0,12);}
          o.rows=[F.lvHubRows({src:{a:1}}).length,F.lvHubRows({src:[null,5,{name:'x',ap:'ICN',io:'D',date:'2026-12-07',data:[]}]}).length,F.lvHubRows(null).length];
          window.fetch=window.__f0;L.tmo=0;L.tmoH=0;return o;})()""")
        chk(r['hang']=='시간 초과' and r['ms']<3000 and r['num'].startswith('받은 내용이') and r['html']=='이 주소는 실시간 파일' and r['rows']==[0,0,0],'나-3 실시간 운항: 답이 없으면 시간 초과 · 숫자 · 웹 페이지는 오류 · src가 배열이 아니거나 항목이 객체가 아니면 건너뜀',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot80' if not E and not bad else 'FAIL shot80')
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
