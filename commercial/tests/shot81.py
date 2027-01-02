# 3.31.1: GPT 13차 검수(S13-01 ~ S13-05) 재현값 고정
#  S13-01 좌석 기록 수 · 최대 시각이 같아도 값이 변경되면 다시 계산
#  S13-02 시장 분석 좌석 설정(노선 · 항공사)을 기종 모르는 편에 반영, 기종 아는 편은 그대로
#  S13-03 시장 분석 화면의 8초 일괄 제한 제거 — 늦게 온 정상 월도 반영
#  S13-04 실시간 운항 · 지난 편: 형식이 틀린 행 · 날만 빠짐
#  S13-05 실측 월 HTTP 실패도 건너뛴 달로 안내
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

        # ── S13-01: 좌석 기록 수 · 최대 시각은 같고 값만 바뀜(팀 공유 병합 · 복원과 같은 상태) ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),o={};const R0=DB.rsc;DB.rsc={'T:KE|388':{s:380,u:100},'T:ZZ|320':{s:150,u:200}};
          __prep({idx:{from:'2026-10-01',to:'2026-11-30',months:['2026-10','2026-11']},sm:'live',from:'2026-12-01',to:'2026-12-01',live:{'2026-12-01':1}});
          const seat=()=>{const R=F.msupRecs().filter(x=>x.key==='ICN-NRT'&&x.al==='KE');return R.reduce((a,x)=>a+x.s,0)/Math.max(1,R.reduce((a,x)=>a+x.f,0));};
          F.supRender();let t=await __settle();o.a=seat();o.wa=t.wk;const sg=F.msupSeatSig();
          DB.rsc={'T:KE|388':{s:350,u:150},'T:ZZ|320':{s:150,u:200}};o.sigDiff=F.msupSeatSig()!==sg;o.b=seat();F.supRender();t=await __settle();o.scr=document.getElementById('spBody').innerText.includes('2,450');
          DB.rsc={'T:KE|388':{s:350,u:150,del:1},'T:ZZ|320':{s:150,u:200}};o.c=seat();DB.rsc=R0;return o;})()""")
        chk(abs(r['a']-380)<0.5 and r['sigDiff'] and abs(r['b']-350)<0.5 and r['scr'] and abs(r['c']-407)<0.5,'S13-01 기록 수 · 최대 시각이 같아도 값이 변경되면 다시 계산: 380 → 350(화면 주간 공급석 2,450석) → 삭제 표시 시 기본 407',r)

        # ── S13-02: 시장 분석 좌석 설정 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),o={};const C0=DB.mkCfg;const q=()=>F.msupSeatFix(F.msupSeat('KE','ICN','NRT',{},1,null,{}),'KE','ICN','NRT',1);
          DB.mkCfg={al:{},rt:{}};o.base=q();DB.mkCfg={al:{},rt:{'KAL|ICN-NRT':{s:350}}};o.rt=q();DB.mkCfg={al:{},rt:{'KAL|NRT-ICN':{s:340}}};o.rev=q();
          DB.mkCfg={al:{KAL:{s:330,all:1}},rt:{}};o.alAll=q();DB.mkCfg={al:{KAL:{s:330}},rt:{}};o.alOnly=q();o.alNew=F.msupSeat('KE','ICN','ZZZ',{},1,null,{});
          DB.mkCfg={al:{},rt:{'KAL|ICN-NRT':{s:350}}};o.typed=F.msupSeat('KE','ICN','NRT',{'388':1},1,null,{});
          /* 공급 동향 집계(항공포털 줄 = 기종 없음)도 변경됨 */
          __prep({idx:{from:'2026-11-01',to:'2026-11-30',months:['2026-11']},sm:'ap',from:'2026-11-02',to:'2026-11-02',got:['2026-11'],a:{'2026-11-02':[2,500]}});
          const sk=()=>{const R=F.msupRecs().filter(x=>x.key==='ICN-NRT'&&x.al==='KE');return R.reduce((a,x)=>a+x.s,0)/Math.max(1,R.reduce((a,x)=>a+x.f,0));};o.rec350=sk();DB.mkCfg={al:{},rt:{}};o.recBase=sk();DB.mkCfg=C0;return o;})()""")
        bs=r['base']['s']
        chk(abs(r['rt']['s']-350)<0.5 and r['rt']['e']=='시장 분석 입력(노선)' and abs(r['rev']['s']-340)<0.5 and abs(r['alAll']['s']-330)<0.5 and r['alAll']['e']=='시장 분석 입력(항공사)'
            and abs(r['alOnly']['s']-bs)<0.5 and abs(r['alNew']['s']-330)<0.5 and r['typed']['e']=='기종' and abs(r['typed']['s']-407)<0.5 and abs(r['rec350']-350)<0.5 and abs(r['recBase']-bs)<0.5,
            f'S13-02 시장 분석 좌석 설정: 노선 350 · 반대 방향 키 340 · 항공사(모든 노선) 330 / 항공사(실적 없는 노선만)는 실적 노선에 영향 없음({bs:.0f}) · 새 노선 330 / 기종 아는 편은 407 / 공급 동향 집계 350 → 되돌림',r)

        # ── S13-03: 시장 분석 화면 — 8초를 넘겨 도착한 정상 월도 반영 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={};const full=m=>{const n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=n;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,300]}};return d;};
          S.A.idx={from:'2026-09-01',to:'2026-11-30',months:['2026-10','2026-11']};const good={upd:'t',month:'2026-11',days:['2026-11-29','2026-11-30'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4},2]}},regs:{HL7611:['KE','388']}};
          window.__f0=window.__f0||window.fetch;const ok=(b,ms)=>new Promise(r=>setTimeout(()=>r({ok:true,status:200,text:async()=>JSON.stringify(b)}),ms));
          window.fetch=function(u){u=String(u);if(u.includes('/supa/2026-11.json'))return ok({days:full('2026-11')},9000);if(u.includes('/m/index.json'))return ok({months:['2026-11']},10);if(u.includes('/m/2026-11.json'))return ok(good,9000);return Promise.reject(new Error('x'));};
          M.d=null;M.supM=null;M.supAt=0;const t0=Date.now();await F.mkLoad();o.ms=Date.now()-t0;o.pubS=M.pubS;o.hold=M.pubSHold;o.supErr=M.supErr||'';o.supM=Object.keys(M.supM||{});o.skip=M.supSkip;o.pubSErr=M.pubSErr||'';window.fetch=window.__f0;return o;})()""")
        chk(r['ms']>8500 and r['pubS'] and r['pubS']['to']=='2026-11' and r['supM']==['2026-11'] and r['supErr']=='' and r['pubSErr']=='' and r['skip']==[],'S13-03 시장 분석 화면: 9초 뒤 도착한 정상 자동 월(2026-11) · 실측 월(2026-11)을 모두 반영(8초 일괄 제한 없음)',r)
        await pg.evaluate("(()=>{const M=__tw.f().MK();M.d=null;M.supM=null;M.supAt=0;})()")

        # ── S13-04: 실시간 운항 · 지난 편 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),L=__tw.LV,o={};const row=ROW;const src=(rows,date)=>({src:[{name:'인천공항 출발',ap:'ICN',io:'D',date,data:rows}]});
          o.one=F.lvHubRows(src([row],'2026-12-07')).length;o.withNull=F.lvHubRows(src([row,null,5,'x'],'2026-12-07')).length;
          o.mix=F.lvHubRows({src:[{name:'a',ap:'ICN',io:'D',date:'2026-12-07',data:[row,null]},{name:'b',ap:'ICN',io:'D',date:'2026-12-07',data:{bad:1}},{name:'c',ap:'ICN',io:'A',date:'2026-12-07',data:[Object.assign({},row,{fid:'x2',flightId:'KE124'})]}]}).length;
          return o;})()""".replace('ROW',ROWJ))
        chk(r['one']==1 and r['withNull']==1 and r['mix']>=2,'S13-04 실시간 운항: 정상 행 뒤에 null · 숫자 · 글자 행이 있어도 정상 행은 남고, 다른 출처의 정상 행도 남음',r)

        # ── S13-05: 실측 월 HTTP 실패 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={};S.tmo={m:300,i:300,d:300};const good={upd:'t',month:'2026-11',days:['2026-11-29'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4}]}},regs:{}};
          window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          window.fetch=function(u){u=String(u);if(u.includes('/m/index.json'))return res(200,{months:['2026-10','2026-11','2026-12']});if(u.includes('/m/2026-10.json'))return res(404);if(u.includes('/m/2026-11.json'))return res(200,good);if(u.includes('/m/2026-12.json'))return res(503);return Promise.reject(new Error('x'));};
          const out=await F.mkSupFetch();o.got=Object.keys(out);o.skip=M.supSkip;window.fetch=window.__f0;S.tmo=null;return o;})()""")
        chk(r['got']==['2026-11'] and r['skip']==['2026-10','2026-12'],'S13-05 실측 월: 404 · 503 달도 건너뛴 달로 기록(공개 자료 창 안내) · 정상 11월만 받음',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot81' if not E and not bad else 'FAIL shot81')
        await b.close()
ROWJ=json.dumps(json.loads('{"fid":"x1","codeshare":"Master","flightId":"KE123","airline":"대한항공","airport":"나리타","airportCode":"NRT","passengerOrCargo":"Passenger","scheduleDatetime":"202612070905","estimatedDatetime":"202612070910","remark":"출발","typeOfFlight":"I","aircraftSubtype":"388","aircraftRegNo":"HL7611"}'),ensure_ascii=False)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
