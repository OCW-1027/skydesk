# 3.33.2: GPT 22차 검수(S22-01 · S22-02) 재현값 고정
#  S22-01 같은 시각 · 같은 직원 동률 병합에서 내용만 바뀌어도 대장 서명이 변경됨  S22-02 기종 메모에 # 이 있어도 뒤쪽 좌석 변경을 재진입 때 감지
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
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        await pg.evaluate(PREP);await pg.evaluate("go('mkt')");await pg.wait_for_function("!__tw.f().MK().busy&&!!__tw.f().MK().d",timeout=240000)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),o={};const me0=DB.ui.me;DB.ui.me='A';const cfg0=JSON.parse(JSON.stringify(DB.mkCfg||null));
          const L=()=>Object.values(F.hubFiles('A','d1')).find(x=>x.mkc);const sig=x=>x.n+':'+x.mu+':'+(x.h||0);
          /* S22-01: A의 KAL 321석(u 1000) · 노선 기록(u 1500) → 같은 직원 A의 340석(u 1000)을 받음 */
          DB.mkCfg={al:{KAL:{s:321,u:1000,by:'A'}},rt:{'KAL|ICN-NRT':{s:300,u:1500,by:'A'}}};const a=L(),s0=sig(a),s0b=sig(L());
          const n=F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:340,u:1000,by:'A'}}});const b2=L();o.a={n,stable:s0===s0b,taken:b2.mkc['al|KAL'].s,changed:sig(b2)!==s0,s0,s1:sig(b2)};
          /* 같은 내용을 다시 받으면 서명 그대로(쓸데없는 다시 쓰기 없음) */
          F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:340,u:1000,by:'A'}}});o.a.same2=sig(L())===sig(b2);
          /* S22-02: JJA 기종 메모 「A320 #1」 · KAL 321석으로 시장 분석 계산 → 팀에서 KAL 340석(u 1100) 받음 → 재진입 */
          DB.mkCfg={al:{JJA:{t:'A320 #1',u:900,by:'A'},KAL:{s:321,u:1000,by:'A'}},rt:{}};M.d=null;M.lfR=null;await F.mkLoad();for(let i=0;i<100&&(M.busy||!M.d);i++)await __sleep(100);
          const dv0=M.dv,d0=M.d;F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:340,u:1100,by:'B'}}});F.mkOpen();await __sleep(300);o.b={dv:M.dv>dv0,same:M.d===d0,s:DB.mkCfg.al.KAL.s};
          /* 메모의 # 뒤를 변경해도(좌석 그대로) 다시 계산됨 — 메모만 변경된 것도 좌석 지문 변화 */
          const dv1=M.dv;F.mergeShare({type:'tw-hub-data',mkc:{'al|JJA':{t:'A320 #2',u:1200,by:'B'}}});F.mkOpen();await __sleep(300);o.b.memo=M.dv>dv1;
          DB.mkCfg=cfg0;DB.ui.me=me0;M.d=null;return o;})()""")
        a,b2=r['a'],r['b']
        chk(a['n']==1 and a['taken']==340 and a['stable'],'S22-01 준비: 같은 직원 · 같은 시각 340석을 동률 규칙으로 채택 · 서명은 그 전까지 안정',a)
        chk(a['changed'],'S22-01 내용만 바뀌어도 대장 서명이 변경되어 다시 씀',a)
        chk(a['same2'],'S22-01 같은 내용을 다시 받으면 서명 그대로',a)
        chk(b2['s']==340 and b2['dv'] and b2['same'],'S22-02 기종 메모 「A320 #1」 뒤의 KAL 321 → 340석 수신 → 재진입 때 공급석 추정 다시(자료는 그대로)',b2)
        chk(b2['memo'],'S22-02 메모의 # 뒤만 바뀌어도 재진입 때 다시 계산',b2)
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot90' if not E and not bad else 'FAIL shot90')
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
