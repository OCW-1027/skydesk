# 3.31.2: GPT 14차 검수(S14-01 ~ S14-03) 재현값 고정
#  S14-01 실패한 실측 월을 1분 뒤 시장 분석 화면 재진입에서 다시 받고, 이미 받은 달은 유지
#  S14-02 실시간 편 배열의 맨 앞이 null이어도 정상 편이 남음
#  S14-03 정방향에 기종 설명만 있으면 반대 방향 수동 좌석을 씀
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
        await pg.route(re.compile(r'https://fonts\\.(googleapis|gstatic)\\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=90000)
        await pg.evaluate("go('sup')");await pg.wait_for_function(IDLE,timeout=240000);await pg.wait_for_timeout(500);await pg.wait_for_function(IDLE,timeout=240000);await pg.evaluate(PREP)

        # ── S14-01: 실측 월 첫 요청 503 → 1분 안 재진입은 요청 없음 → 61초 뒤 재진입에서 다시 받음, 이미 받은 10월은 유지 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={};const full=m=>{const n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=n;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,300]}};return d;};
          S.A.idx={from:'2026-09-01',to:'2026-11-30',months:['2026-10','2026-11']};const mon=m=>({upd:'t',month:m,days:[m+'-01'],src:{'ICN|D':{'KE|NRT':[4,0,{'388':4},{HL7611:4},2]}},regs:{HL7611:['KE','388']}});
          const n={};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          window.fetch=function(u){u=String(u);let m=u.match(/\\/supa\\/(\\d{4}-\\d{2})\\.json/);if(m)return res(200,{days:full(m[1])});if(u.includes('/m/index.json'))return res(200,{months:['2026-10','2026-11']});
            m=u.match(/\\/m\\/(\\d{4}-\\d{2})\\.json/);if(m){const k=m[1];n[k]=(n[k]||0)+1;if(k==='2026-11')return n[k]===1?res(503):res(200,mon(k));return n[k]===1?res(200,mon(k)):res(503);}return Promise.reject(new Error('x'));};
          const idle=async()=>{for(let i=0;i<100&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(100);};
          M.d=null;M.supM=null;M.supAt=0;await F.mkLoad();o.a={n:Object.assign({},n),got:Object.keys(M.supM||{}),skip:M.supSkip.slice(),due:F.mkRetryDue()};
          go('sup');await __sleep(100);go('mkt');await idle();o.b={n:Object.assign({},n),got:Object.keys(M.supM||{})};
          M.supAt-=61e3;go('sup');await __sleep(100);go('mkt');await __sleep(300);await idle();o.c={n:Object.assign({},n),got:Object.keys(M.supM||{}).sort(),skip:M.supSkip.slice(),d:!!M.d,txt:(document.getElementById('mkPubInfo')||{innerText:''}).innerText||''};
          window.fetch=window.__f0;return o;})()""")
        chk(r['a']['n']=={'2026-10':1,'2026-11':1} and r['a']['got']==['2026-10'] and r['a']['skip']==['2026-11'] and r['b']['n']==r['a']['n'] and r['c']['n']=={'2026-10':2,'2026-11':2} and r['c']['got']==['2026-10','2026-11'] and r['c']['skip']==[] and r['c']['d'],
            'S14-01 실측 월 11월 503 → 1분 안 재진입 요청 0회 → 61초 뒤 재진입에서 11월 받음 · 다시 받다 실패한 10월은 전에 받은 자료 유지',r)
        await pg.evaluate("(()=>{const M=__tw.f().MK();M.d=null;M.supM=null;M.supAt=0;})()")

        # ── S14-02: 실시간 편 배열 맨 앞 null ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),o={};const a=ROW,b=Object.assign({},ROW,{fid:'x2',flightId:'KE124'});const s=d=>({src:[{name:'인천공항 출발',ap:'ICN',io:'D',date:'2026-12-07',data:d}]});
          o.first=F.lvHubRows(s([null,a,b])).length;o.mid=F.lvHubRows(s([a,null,b])).length;o.last=F.lvHubRows(s([a,b,null])).length;o.junk=F.lvHubRows(s([5,'x',a])).length;o.nested=F.lvHubRows(s({items:[null,a]})).length;o.none=F.lvHubRows(s([null,5])).length;return o;})()""".replace('ROW',ROWJ))
        chk(r=={'first':2,'mid':2,'last':2,'junk':1,'nested':1,'none':0},'S14-02 실시간 편 배열: 맨 앞 · 가운데 · 끝의 null, 숫자 · 글자 행, 한 겹 안쪽 배열에서도 정상 편만 남음',r)

        # ── S14-03: 정방향 기종 설명만 · 반대 방향 좌석 ──
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),o={};const C0=DB.mkCfg;const q=()=>{const x=F.msupSeat('KE','ICN','NRT',{},1,null,{});return [Math.round(x.s),x.e];};
          DB.mkCfg={al:{},rt:{'KAL|ICN-NRT':{ty:'A380'},'KAL|NRT-ICN':{s:340}}};o.desc=q();DB.mkCfg={al:{},rt:{'KAL|ICN-NRT':{s:0,ty:'A380'},'KAL|NRT-ICN':{s:340}}};o.zero=q();
          DB.mkCfg={al:{},rt:{'KAL|ICN-NRT':{s:350},'KAL|NRT-ICN':{s:340}}};o.both=q();DB.mkCfg={al:{KAL:{s:330,all:1}},rt:{'KAL|ICN-NRT':{ty:'A380'}}};o.al=q();DB.mkCfg=C0;return o;})()""")
        chk(r['desc']==[340,'시장 분석 입력(노선)'] and r['zero']==[340,'시장 분석 입력(노선)'] and r['both']==[350,'시장 분석 입력(노선)'] and r['al']==[330,'시장 분석 입력(항공사)'],'S14-03 정방향에 기종 설명만(또는 0석)이면 반대 방향 340석 · 둘 다 있으면 정방향 350석 · 노선 좌석이 없으면 항공사(모든 노선) 330석',r)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot82' if not E and not bad else 'FAIL shot82')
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
