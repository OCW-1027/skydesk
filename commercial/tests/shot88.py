# 3.33.0: 시장 분석 설정(공급석 추정표 · 보류 월 추가) 팀 공유
#  저장 때 u · by, 공유 파일 · 대장 파일에 mkc, 새 값이 이김, 지움 표시 전파, 옛 항목(u 없음)은 claimMine으로 내 것, 다른 사람 보류 월 추가 · 취소가 화면 재진입 때 반영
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
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&document.body&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        await pg.evaluate(PREP);await pg.evaluate("go('mkt')");await pg.wait_for_function("!__tw.f().MK().busy&&!!__tw.f().MK().d",timeout=240000)
        r=await pg.evaluate(r"""(async()=>{const F=__tw.f(),M=F.MK(),S=F.MSUP(),o={},n={};window.__f0=window.__f0||window.fetch;const res=(st,b)=>Promise.resolve({ok:st===200,status:st,text:async()=>st===200?JSON.stringify(b):''});
          const me0=DB.ui.me;DB.ui.me='A';const cfg0=JSON.parse(JSON.stringify(DB.mkCfg||null));DB.mkCfg={al:{},rt:{}};
          const mk=(m,cut,pax)=>{const k=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(),d={};for(let i=1;i<=k-cut;i++)d[m+'-'+String(i).padStart(2,'0')]={'ICN|D':{'KE|NRT':[2,pax]}};return d;};
          window.fetch=function(u){u=String(u);let m=u.match(/\/supa\/(\d{4}-\d{2})\.json/);if(m){n[m[1]]=(n[m[1]]||0)+1;return res(200,{days:mk(m[1],m[1]==='2026-11'?1:0,300)});}if(u.includes('/m/index.json'))return res(200,{months:[]});return Promise.reject(new Error('x'));};
          const ym=(2026-2013)*12+10;const p11=()=>{const D=M.d;let p=0;for(let i=0;i<D.n;i++)if(D.ym[i]===ym&&D.O[D.o[i]]==='ICN'&&D.D[D.d[i]]==='NRT'&&D.A[D.a[i]]==='KAL'&&D.p[i]>0)p+=D.p[i];return p;};
          S.A.idx={from:'2026-11-01',to:'2026-12-31',months:['2026-11','2026-12']};M.pubSC={};M.supM=null;M.supAt=0;M.supLF=0;M.d=null;M.lfR=null;await F.mkLoad();o.h0={hold:M.pubSHold&&M.pubSHold.map(h=>h.m),p:p11()};
          /* 1. 화면에서 노선 좌석 입력 → u · by */
          F.mkcOpen('KAL');await __sleep(300);const inp=[...document.querySelectorAll('#mkcDlg .mkcr[data-k="s"]')][0];const rk=inp&&inp.dataset.rk;const t0=Date.now();inp.value='321';inp.dispatchEvent(new Event('change'));await __sleep(200);
          const e1=DB.mkCfg.rt[rk];o.s1={rk,s:e1&&e1.s,by:e1&&e1.by,u:!!(e1&&e1.u>=t0)};
          const sd=F.shareData(),hf=F.hubFiles('A','d1'),L=Object.values(hf).find(x=>x.mkc);o.s2={share:!!sd.mkc['rt|'+rk],hub:!!(L&&L.mkc['rt|'+rk]),hubB:Object.keys(F.hubFiles('B','d2')).some(k=>(F.hubFiles('B','d2')[k].mkc||{})['rt|'+rk])};
          /* 2. 비우기 → 지움 표시 */
          const inp2=document.querySelector('#mkcDlg .mkcr[data-k="s"][data-rk="'+rk+'"]');inp2.value='';inp2.dispatchEvent(new Event('change'));await __sleep(200);const e2=DB.mkCfg.rt[rk];o.s3={del:e2&&e2.del,s:e2&&e2.s,by:e2&&e2.by,inShare:!!F.shareData().mkc['rt|'+rk]};
          document.getElementById('mkcDlg').hidden=true;
          /* 3. 병합: 새 값이 이김 · 옛 값은 무시 · 지움 표시 전파 */
          const now=Date.now(),sig0=F.msupSeatSig();
          o.m1=F.mergeShare({type:'tw-hub-data',mkc:{['rt|'+rk]:{s:280,u:now+1000,by:'B'},'al|KAL':{s:250,u:now,by:'B'}}});o.v1={s:DB.mkCfg.rt[rk].s,by:DB.mkCfg.rt[rk].by,al:DB.mkCfg.al.KAL&&DB.mkCfg.al.KAL.s,sigChanged:F.msupSeatSig()!==sig0};
          o.m2=F.mergeShare({type:'tw-hub-data',mkc:{['rt|'+rk]:{s:999,u:now-5000,by:'C'}}});o.v2=DB.mkCfg.rt[rk].s;
          o.m3=F.mergeShare({type:'tw-hub-data',mkc:{['rt|'+rk]:{del:1,u:now+2000,by:'B'},'zz|x':{s:1,u:now},'rt|':{s:1}}});o.v3={del:DB.mkCfg.rt[rk].del,s:DB.mkCfg.rt[rk].s,bad:!DB.mkCfg.zz};
          /* 4. 시장 분석 화면 재진입: 좌석만 변경되면 공급석 추정만 다시 */
          const dv0=M.dv,d0=M.d;F.mergeShare({type:'tw-hub-data',mkc:{'al|KAL':{s:260,u:now+3000,by:'B'}}});F.mkCfgCheck();o.c1={dv:M.dv>dv0,same:M.d===d0};
          /* 5. 다른 사람의 보류 월 추가 → 재진입 때 자료 다시 · 11월 9,000명, 취소 → 보류 */
          F.mergeShare({type:'tw-hub-data',mkc:{'pubAdd|2026-11':{have:29,need:30,at:'t',u:now+4000,by:'B'}}});F.mkOpen();for(let i=0;i<100&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(300);o.c2={est:M.pubSEst&&M.pubSEst.map(e=>e.m),hold:M.pubSHold,p:p11()};
          F.mergeShare({type:'tw-hub-data',mkc:{'pubAdd|2026-11':{del:1,u:now+5000,by:'B'}}});F.mkOpen();for(let i=0;i<100&&(M.busy||!M.d);i++)await __sleep(100);await __sleep(300);o.c3={est:M.pubSEst,hold:M.pubSHold&&M.pubSHold.map(h=>h.m),p:p11()};
          /* 6. 내 화면에서 추가 · 취소 → u · by · 지움 표시 */
          await F.mkPubAddSet('2026-11',{have:29,need:30,at:'t'});const q1=JSON.parse(JSON.stringify(DB.mkCfg.pubAdd['2026-11']));await F.mkPubAddSet('2026-11',null);const q2=JSON.parse(JSON.stringify(DB.mkCfg.pubAdd['2026-11']));o.c4={q1by:q1.by,q1u:!!q1.u,q1have:q1.have,q2del:q2.del,q2by:q2.by,inHub:!!Object.values(F.hubFiles('A','d1')).find(x=>x.mkc&&x.mkc['pubAdd|2026-11'])};
          /* 7. 옛 항목(u · by 없음): claimMine → 내 것, 들어온 옛 항목(u 없음)은 내 값을 덮지 않음 */
          DB.mkCfg.al.JJA={s:189};const cm=F.claimMine('A');o.c5={by:DB.mkCfg.al.JJA.by,cm:cm>=1};F.mergeShare({type:'tw-hub-data',mkc:{'al|JJA':{s:186}}});o.c5.s=DB.mkCfg.al.JJA.s;
          /* 8. 공유 폴더 복구 파일에도 */
          DB.mkCfg.al.TWB={s:189,u:now,by:'Z'};const rf=F.recoverFiles(new Set(['A','B']));o.c6=Object.values(rf).some(x=>x.mkc&&x.mkc['al|TWB']);
          window.fetch=window.__f0;DB.mkCfg=cfg0;DB.ui.me=me0;S.A.idx=null;M.pubSC={};M.d=null;return o;})()""")
        g=lambda k:r[k]
        chk(g('h0')['hold']==['2026-11'] and g('h0')['p']==0,'준비: 11월 29/30일 보류',g('h0'))
        chk(g('s1')['rk'] and g('s1')['s']==321 and g('s1')['by']=='A' and g('s1')['u'],'공급석 추정표에서 노선 좌석 321 저장 → u · by(A) 기록',g('s1'))
        chk(g('s2')=={'share':True,'hub':True,'hubB':False},'공유 파일(shareData.mkc)과 내 대장 파일(hubFiles)에 들어감 · 다른 사람 이름의 대장 파일에는 없음',g('s2'))
        chk(g('s3')['del']==1 and g('s3')['s'] is None and g('s3')['by']=='A' and g('s3')['inShare'],'칸을 비우면 지움 표시({del,u,by})로 남아 공유에 실림',g('s3'))
        chk(g('m1')==2 and g('v1')=={'s':280,'by':'B','al':250,'sigChanged':True},'병합: 더 새 값(B 280석 · 항공사 250석) 반영 · 공급 동향 지문 변경됨',[g('m1'),g('v1')])
        chk(g('m2')==0 and g('v2')==280,'병합: 더 옛 값(C 999석)은 무시',[g('m2'),g('v2')])
        chk(g('m3')==1 and g('v3')=={'del':1,'s':None,'bad':True},'병합: 지움 표시 전파 · 모르는 묶음 · 빈 키는 무시',[g('m3'),g('v3')])
        chk(g('c1')=={'dv':True,'same':True},'시장 분석 재진입: 좌석만 변경되면 자료는 그대로 두고 공급석 추정만 다시',g('c1'))
        chk(g('c2')['est']==['2026-11'] and g('c2')['hold'] is None and g('c2')['p']==9000,'다른 사람의 보류 월 추가가 들어오면 재진입 때 11월 9,000명(추정)',g('c2'))
        chk(g('c3')['est'] is None and g('c3')['hold']==['2026-11'] and g('c3')['p']==0,'다른 사람의 추가 취소(지움 표시)가 들어오면 다시 보류',g('c3'))
        chk(g('c4')=={'q1by':'A','q1u':True,'q1have':29,'q2del':1,'q2by':'A','inHub':True},'내 화면 추가 · 취소도 u · by · 지움 표시로 내 대장 파일에',g('c4'))
        chk(g('c5')=={'by':'A','cm':True,'s':189},'옛 항목(u · by 없음)은 claimMine으로 내 것 · 들어온 옛 항목이 내 값을 덮지 않음',g('c5'))
        chk(g('c6'),'공유 폴더 복구 파일에도 시장 분석 설정이 들어감',g('c6'))
        await pg.close()
        print('errs',E);print('BAD',bad);print('PASS shot88' if not E and not bad else 'FAIL shot88')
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
