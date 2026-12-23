/* ═════════ 3.39.0: Garrula 서버 연결(1차) — 사이트판에서 /api/g 서버가 켜져 있으면 채널 · DM · 글이 다른 기기와 실제로 오감 ═════════
   PC 파일판(file://)이나 서버가 꺼진 사이트는 지금처럼 서버 없이 동작(업무 연락 1단계). 로그인은 서버 세션(쿠키, 화면에서 읽을 수 없음) */
const GS={depts:[],links:'',emoji:[],emv:'',saved:new Set(),view:null,cfg:null,on:false,me:null,users:[],chans:[],msgs:{},un:{},rd:{},loaded:{},ev:0,cv:'',demo:0,tm:0,busy:0,act:Date.now(),edit:'',local:0,msg:''};
const gE=encodeURIComponent;
/* 진행 중인 서버 요청 수(시험이 화면 갱신이 끝났는지 기다릴 때 씀 — W490-10) */
async function gApi(m,p,body){window.__gApiN=(window.__gApiN||0)+1;try{return await gApi0(m,p,body);}finally{window.__gApiN--;}}
async function gApi0(m,p,body){const o={method:m,credentials:'same-origin',headers:{}};
  if(m!=='GET'){o.headers['X-G']='1';if(m!=='DELETE'){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body||{});}}
  let r;try{r=await fetch('/api/g/'+p,o);}catch(e){return {ok:false,err:'서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',net:1};}
  let j={};try{j=await r.json();}catch(e){}
  if(r.status===401&&!/^(login|setup|pw)$/.test(p)&&GS.on)gLost('로그인이 끝났습니다. 다시 로그인해 주세요.');
  if(j.ok&&m==='POST'&&(j.botDue||p==='apv/auto'&&j.more))gBotLater();
  return Object.assign({status:r.status},j,{ok:r.ok&&j.ok!==false});}
const gSrv=()=>!!(GS.cfg&&GS.cfg.on&&!GS.local);   // 서버를 쓰는 화면(로그인 전 포함)
/* 3.50.0: GS.boot = 서버 확인이 끝났는지(로그인 화면이 기다림) · GS.cfgNet = 서버에 닿지 못함(꺼진 것과 구분) */
/* 3.155.1: 첫 물음(cfg · me)이 끊기거나 서버가 잠시 답하지 못하면(5xx · 429) 답이 올 때까지 다시 물음 — 로그인이 살아 있는데 로그인 화면이 뜨지 않게.
   간격 0.4 → 0.9 → 1.8 → 3 → 5초, 열두 번 뒤에는 30초(요청 한도). 창을 다시 보거나 인터넷이 돌아오면 바로. once = 로그인 단추를 누른 때(한 번만 물음). 서버가 없는 주소는 404라 기다리지 않음 */
const gNoAns=r=>!!(r.net||r.status===429||r.status>=500);
const gNap=ms=>new Promise(res=>{let t=0;const end=()=>{clearTimeout(t);removeEventListener('online',end);document.removeEventListener('visibilitychange',vis);res();},vis=()=>{if(document.visibilityState==='visible')end();};t=setTimeout(end,ms);addEventListener('online',end);document.addEventListener('visibilitychange',vis);});
async function gAsk(p,gen,once,stop){for(let i=0;;i++){const r=await gApi('GET',p);if(gen!==GS.initGen||!gNoAns(r)||once||(stop&&stop()))return r;await gNap(i<12?[400,900,1800,3000,5000][Math.min(i,4)]:30000);if(gen!==GS.initGen||(stop&&stop()))return r;}}
async function gInit(once){if(!/^https?:$/.test(location.protocol)){GS.boot=1;return;}
  const gen=GS.initGen=(GS.initGen||0)+1;
  const manual=()=>typeof lgManual==='function'&&lgManual();
  const r=await gAsk('cfg',gen,once);if(gen!==GS.initGen)return;GS.cfgNet=gNoAns(r)?1:0;try{if(typeof sysNtcShow==='function')sysNtcShow(r.ntc);}catch(_){}if(!r.ok||!r.on){GS.boot=1;return;}GS.cfg=r;window.__gsrv=gSrv();try{navSync();}catch(e){}
  if(!r.setup&&!manual()){const m=await gAsk('me',gen,once,manual);if(gen!==GS.initGen)return;
    if(!manual()&&m.ok&&m.me){GS.me=m.me;GS.boot=1;if(!m.me.must_change)await gStart(m.me);}}
  GS.boot=1;try{navSync();}catch(e){}gCfgInfo();if(!$('pgMsg').hidden)msgRender();msgBadge();}
async function gStart(me){GS.loginEpoch=(GS.loginEpoch||0)+1;gApi('GET','saved').then(r=>{if(r.ok)GS.saved=new Set((r.msgs||[]).map(x=>x.id));});GS.me=me;GS.on=true;GS.msg='';GS.ev=0;GS.cv='';GS.photoK='';gLookApply();gCfgInfo();GS.msgs={};GS.loaded={};GS.un={};GS.rd={};MSG.c='';MSG.th='';await gSync();gLoop();if(typeof psAfterLogin==='function')setTimeout(psAfterLogin,1500);}
function gLost(msg){GS.on=false;GS.me=null;if(typeof bcsShow==='function')bcsShow();clearTimeout(GS.tm);GS.msg=msg||'';GS.photoK='';gLookApply();gCfgInfo();if(!$('pgMsg').hidden)msgRender();msgBadge();try{lgSrvLost(msg);}catch(e){}}   /* 3.50.0: 서버 계정으로 들어와 있었으면 사이트도 로그인 화면으로 */
async function gLogout(){if(!gSrv())return;
  const epoch=GS.loginEpoch;
  clearTimeout(GS.tm);if(GS.on||GS.me)await gApi('POST','logout');
  if(GS.loginEpoch!==epoch)return;
  if(typeof bcsForget==='function'&&BCS.account){
    BCS.tok++;BCS.account='';
    // 정상 종료는 삭제까지 기다리되, 오래 걸리는 정리는 표시를 남기고 계속한다.
    BCS.clean=bcsForget();
    await Promise.race([BCS.clean,new Promise(resolve=>setTimeout(resolve,1000))]);
    if(GS.loginEpoch!==epoch)return; // 기다리는 동안 다시 로그인한 사람의 화면을 지우지 않는다.
  }
  GS.on=false;GS.me=null;if(typeof bcsShow==='function')bcsShow();if(window.__gadm||window.__hrLv||window.__gfm||window.__mods){window.__gadm=false;window.__gfm=false;window.__hrLv=0;window.__mktLv=0;window.__payLv=0;window.__attLv=0;window.__crewLv=0;window.__job='';window.__aclK='';window.__mods=null;GS.aclT=0;try{navSync();}catch(e){}}GS.msgs={};GS.chans=[];GS.users=[];GS.pres={};GS.photoK='';gLookApply();gCfgInfo();msgBadge();if(!$('pgMsg').hidden)msgRender();}
/* SkyDesk 로그인에 성공하면 같은 ID · 비밀번호로 Garrula에도 로그인해 봄(비밀번호가 같으면 한 번 로그인으로 둘 다) */
async function gAutoLogin(lid,pw,keep){try{let n=0;while(!GS.cfg&&n++<20)await new Promise(r=>setTimeout(r,250));if(!gSrv()||GS.on||!lid||!pw)return;
  const r=await gApi('POST','login',{lid,pw,keep:!!keep});if(r.ok&&r.me){GS.me=r.me;if(!r.me.must_change)await gStart(r.me);else if(!$('pgMsg').hidden)msgRender();}
  else if(!r.net){GS.msg=r.status===429&&r.err?'Garrula 자동 로그인: '+r.err:`SkyDesk 비밀번호로 Garrula(${lid}) 자동 로그인이 되지 않았습니다 — 아래에서 Garrula 비밀번호로 따로 로그인해 주세요.`;if(!$('pgMsg').hidden)msgRender();}}catch(e){}}   // 3.44.4(S44-09)
/* ── 동기화(짧은 주기) ── */
function gMap(m){const u=GS.users.find(x=>x.id===m.uid);return {id:m.id,c:m.ch,by:m.uid,nm:m.uid==='sys'?'SkyDesk':u?u.nm:'(알 수 없음)',x:m.x,p:m.p||'',cd:m.cd,t:m.t,ed:m.ed,del:m.del,ment:m.ment||'',mo:m.mo||'',re:m.re||{}};}
const gNarrow=()=>matchMedia('(max-width:760px)').matches;
const gIsOpen=ch=>!$('pgMsg').hidden&&document.visibilityState==='visible'&&MSG.c===ch&&!MSG.q&&!(MSG.mob==='list'&&gNarrow());
const gMent=m=>{const L=String(m.ment||'').split(',');return !!GS.me&&(L.includes(GS.me.id)||L.includes('*')||msgMyGroups(GS.me).some(t=>L.includes(t)));};
function gNotify(m){const c=GS.chans.find(x=>x.id===m.ch);if(!c)return;if(c.k==='apv'){if(m.cd&&m.cd.k==='apv')noticeMsg('🗂 '+String(m.cd.ttl||'결재 알림').slice(0,70));return;}const mention=gMent(m);if(!(c.k==='dm'&&!c.mute)&&!mention)return;
  const u=GS.users.find(x=>x.id===m.uid);noticeMsg(`💬 ${u?u.nm:''}${c.k==='dm'?'':' · '+msgPre(c)+c.nm}: ${String(m.x||'').slice(0,60)}`);}
function gBotLater(delay=3100){
  if(GS.botTimer)return;
  GS.botTimer=setTimeout(()=>{GS.botTimer=0;if(GS.on)gApi('POST','apv/auto');},delay);
}
async function gSync(){if(!GS.on||GS.busy)return;GS.busy=1;let ch=false;
  try{const open=!$('pgMsg').hidden?MSG.c:'',r=await gApi('GET',`sync?ev=${GS.ev}&cv=${gE(GS.cv)}${open?'&open='+gE(open):''}&idle=${gIdle()?1:0}`);if(!r.ok||!GS.on)return;
    if(r.botDue)gBotLater(0);
    if(r.fan&&!GS.draining){
      GS.draining=1;
      (async()=>{try{for(let i=0;i<24&&GS.on;i++){
        const d=await gApi('POST','push/drain');if(!d.ok||!d.more)break;
      }}finally{GS.draining=0;}})();
    }
    if(r.on){const k=JSON.stringify(r.on);if(k!==GS.presK){GS.pres=r.on;GS.presK=k;ch=true;}}
    if(r.chans){GS.me=r.me;try{lgSrvSync(r.me);}catch(e){}{const ad=!!(r.me&&(r.me.role==='A'||r.me.mk));if(ad!==!!window.__gadm){window.__gadm=ad;try{navSync();}catch(e){}}if(typeof hxPing==='function')hxPing();if(typeof gwFcfg==='function')gwFcfg().catch(()=>{});if(!GS.aclT||Date.now()-GS.aclT>120e3){GS.aclT=Date.now();gApi('GET','acl/me').then(x=>{const L=s=>x.ok&&x.acl&&x.acl[s]?x.acl[s].lvl:0,k=[L('hr'),L('pay'),L('att'),L('crew'),L('mkt'),x.job||'',x.fm?1:0,((x.acl||{}).att||{}).scope||'',JSON.stringify(x.mods||null)].join();if(k!==window.__aclK){window.__aclK=k;window.__mods=Array.isArray(x.mods)?x.mods:null;window.__gfm=!!x.fm;window.__hrLv=L('hr');window.__mktLv=L('mkt');window.__payLv=L('pay');window.__attLv=L('att');window.__attSc=((x.acl||{}).att||{}).scope||'';window.__crewLv=L('crew');window.__job=x.job||'';try{navSync();}catch(e){}}});}}GS.users=r.users||[];GS.chans=r.chans;GS.depts=r.depts||[];GS.links=r.links||'';if(r.emv!==GS.emv){GS.emv=r.emv;gApi('GET','emoji').then(e=>{if(e.ok){GS.emoji=e.emoji||[];if(!$('pgMsg').hidden)msgRender();}});}GS.un={};r.chans.forEach(c=>GS.un[c.id]=c.un||0);GS.demo=r.demo;GS.apv=r.apv||{todo:0};GS.cv=r.cv;ch=true;if(MSG.view==='apv')apvLoad();   /* 3차: 결재가 바뀌면 서버가 cv를 올림 → 결재함 목록도 다시 */
      for(const id in GS.msgs){const p=GS.msgs[id],u=GS.users.find(x=>x.id===p.by);if(u)p.nm=u.nm;}}
    const first=!GS.ev;
    for(const m of r.msgs||[]){const old=GS.msgs[m.id];GS.msgs[m.id]=gMap(m);ch=true;
      if(!old&&!first&&GS.me&&m.uid!==GS.me.id&&!m.del){if(!r.chans&&!m.p&&!gIsOpen(m.ch))GS.un[m.ch]=(GS.un[m.ch]||0)+1;/* S36-04: 같은 응답에 채널별 안 읽음 집계가 있으면 그 값만 */if(!gIsOpen(m.ch))gNotify(m);}}
    GS.ev=r.ev||GS.ev;if(r.more)setTimeout(gSync,50);}
  finally{GS.busy=0;}
  if(ch){if(!$('pgMsg').hidden)msgRender();msgBadge();}}
function gLoop(){clearTimeout(GS.tm);if(!GS.on)return;const vis=document.visibilityState==='visible',idle=Date.now()-GS.act>120e3,ms=!vis?60e3:idle?30e3:!$('pgMsg').hidden?3e3:10e3;GS.tm=setTimeout(async()=>{try{await gSync();}catch(e){}gLoop();},ms);}
async function gHist(cid){if(GS.loaded[cid])return;GS.loaded[cid]=1;const r=await gApi('GET','chans/'+gE(cid)+'/msgs');if(!r.ok){GS.loaded[cid]=0;return;}
  (r.msgs||[]).forEach(m=>{GS.msgs[m.id]=gMap(m);});GS.loaded[cid]=2;if(!$('pgMsg').hidden)msgRender();}
function gRead(cid){const L=gPosts(cid),t=L.length?L[L.length-1].t:0;GS.un[cid]=0;if(t&&t>(GS.rd[cid]||0)){GS.rd[cid]=t;gApi('POST','chans/'+gE(cid)+'/read',{t});}msgBadge();}
/* ── 자료를 업무 연락 화면 형식으로 ── */
function gPeople(){const H={};GS.depts.forEach(d=>{if(d.head)H[d.head]=d.nm;});return GS.users.map(u=>({id:u.id,nm:u.nm,dept:u.dept||'미지정',hq:u.hq||'',part:u.part||'',stn:u.stn||'',ttl:u.ttl||'',bot:u.bot,role:u.role,email:u.email||'',tel:u.tel||'',mob:u.mob||'',inv:u.inv,head:H[u.id]===u.dept,lid:u.lid||''}));}
function gMe(){const P=gPeople();return P.find(p=>p.id===(GS.me&&GS.me.id))||{id:GS.me?GS.me.id:'',nm:GS.me?GS.me.nm:'',dept:'',stn:'',ttl:''};}
function gChans(){const P=GS.users,all=P.map(u=>u.id),st=s=>String(s||'').split(/[,\s/]+/).map(x=>x.trim().toUpperCase());
  return GS.chans.map(c=>{const o={id:c.id,nm:c.nm,k:c.k,topic:c.topic||'',in:!!c.in,ro:!!c.ro,auto:!!c.auto,lt:c.lt||0};
    if(c.auto)o.mem=c.k==='apv'?[GS.me.id]:c.k==='hq'?P.filter(u=>u.hq===c.nm).map(u=>u.id):c.k==='dept'?P.filter(u=>u.dept===c.nm).map(u=>u.id):c.k==='part'?P.filter(u=>u.part&&gPk(u.dept,u.part)===c.id).map(u=>u.id):c.k==='stn'?P.filter(u=>st(u.stn).includes(c.nm)).map(u=>u.id):all;else o.mem=(c.mem||[]).slice();
    if(c.k==='stn')o.nm=c.nm+' '+((DB.stn[c.nm]||{}).n||'');return o;});}
function gPosts(cid){return Object.values(GS.msgs).filter(p=>p.c===cid&&!p.del).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));}
const gRe=(pid,k)=>{const p=GS.msgs[pid];return p&&p.re&&p.re[k]||[];};
function gReact(pid,k){const p=GS.msgs[pid];if(!p||!GS.me)return;const L=(p.re[k]=p.re[k]||[]),i=L.indexOf(GS.me.id);if(i>=0)L.splice(i,1);else L.push(GS.me.id);msgRender();gApi('POST','msgs/'+gE(pid)+'/react',{k}).then(r=>{if(!r.ok){noticeMsg(r.err||'반영하지 못했습니다.',1);GS.cv='';}gSync();});}
/* 언급: 글의 @ 자리에서 가장 긴 이름만. 같은 이름이 여럿이면 @ 목록에서 고른 것(picked) — 조직은 못 고르면 내 조직만. DM에서는 조직 없음(S36-05) */
/* 3.42.3(S38-01): 언급 대상은 「글 속 @ 자리」마다 — 고른 것 {at(@ 위치), nm, id}. 글을 고치면 gTrack이 위치를 옮기고, 그 자리를 지우면 그 고른 것도 지움.
   보낼 때 자리마다: 그 자리에 고른 것이 있으면 그것, 없으면 사람은 그 이름 모두 · 조직은 하나면 그것 · 여럿이면 내 조직만(DM에서는 조직 없음). mord = 자리별 고른 대상(글 수정할 때 복원) */
function gNames(dm){const P=gPeople(),G=dm?[]:msgGroups(P);return {P,G,names:P.map(p=>p.nm).concat(G.map(g=>g.nm))};}
function gMentOf(x,picks,dm){const {P,G,names}=gNames(dm),L=gAtListPos(x,names),pk=Array.isArray(picks)?picks:[],my=msgMyGroups(GS.me),out=[],mord=[];
  L.forEach(o=>{const ps=P.filter(p=>p.nm===o.nm),gs=G.filter(g=>g.nm===o.nm),ok=new Set(ps.map(p=>p.id).concat(gs.map(g=>g.tok))),z=pk.find(q=>q.at===o.at&&q.nm===o.nm&&ok.has(q.id));
    if(z){out.push(z.id);mord.push(z.id);return;}mord.push('');if(ps.length)ps.forEach(p=>out.push(p.id));else if(gs.length===1)out.push(gs[0].tok);else gs.filter(q=>my.includes(q.tok)).forEach(q=>out.push(q.tok));});
  return {ment:[...new Set(out)],mord};}
/* 글이 바뀔 때 고른 것의 자리를 옮김(앞부분 · 뒷부분이 같은 범위를 빼고 바뀐 곳과 겹치면 지움) */
function gTrack(inp){const o=inp._prev||'',n=inp.value;if(o===n){inp._bi=null;return;}const bi=inp._bi;inp._bi=null;let os=-1,oe=-1;const k=o.length-n.length;
  /* S39-01: 입력 직전(beforeinput)의 실제 선택 범위로 바뀐 곳을 정함 — 같은 이름이 연달아 있어도 어느 쪽을 지웠는지 구분. 맞지 않으면 앞 · 뒤가 같은 범위로 */
  if(bi&&bi.v===o){const cand=[];if(bi.e>bi.s)cand.push([bi.s,bi.e]);if(k>0){cand.push([bi.s-k,bi.s]);cand.push([bi.s,bi.s+k]);}cand.push([bi.s,bi.s]);
    for(const [a,b] of cand){if(a<0||b>o.length||a>b)continue;const ins=n.length-(o.length-(b-a));if(ins<0)continue;if(o.slice(0,a)===n.slice(0,a)&&o.slice(b)===n.slice(a+ins)){const R=o.slice(a,b),I=n.slice(a,a+ins),mm=Math.min(R.length,I.length);let cp=0;while(cp<mm&&R[cp]===I[cp])cp++;let cs=0;while(cs<mm-cp&&R[R.length-1-cs]===I[I.length-1-cs])cs++;os=a+cp;oe=b-cs;break;}   /* 바꾼 범위 안에서도 같은 앞 · 뒤는 그대로 둠(전체 선택 후 고쳐 쓰기 등) */}}
  if(os<0){let p=0;const mx=Math.min(o.length,n.length);while(p<mx&&o[p]===n[p])p++;let s=0;while(s<mx-p&&o[o.length-1-s]===n[n.length-1-s])s++;os=p;oe=o.length-s;}
  const d=n.length-o.length;inp._pick=(Array.isArray(inp._pick)?inp._pick:[]).filter(z=>{const e=z.at+1+z.nm.length;if(e<=os)return true;if(z.at>=oe){z.at+=d;return true;}return false;});inp._prev=n;}
function gTrackWire(inp){if(inp._tw)return;inp._tw=1;inp.addEventListener('beforeinput',()=>{inp._bi={s:inp.selectionStart,e:inp.selectionEnd,v:inp.value};});}
/* 저장된 글에서 고른 것 복원(글 수정 · 할 일 체크) — mord가 없던 옛 글은 언급 목록을 이름으로만 맞춤 */
function gPicksFromMsg(p){if(!p)return [];const c0=GS.chans.find(z=>z.id===p.c),dm=!!(c0&&c0.k==='dm'),{P,G,names}=gNames(dm),L=gAtListPos(p.x||'',names),mo=String(p.mo||'').split(','),nmOf=t=>{const a=P.find(q=>q.id===t);if(a)return a.nm;const b=G.find(q=>q.tok===t);return b?b.nm:'';};
  if(p.mo)return L.map((o,i)=>mo[i]&&nmOf(mo[i])===o.nm?{at:o.at,nm:o.nm,id:mo[i]}:null).filter(Boolean);
  const T=String(p.ment||'').split(',').filter(Boolean),out=[];L.forEach(o=>{const c=T.filter(t=>nmOf(t)===o.nm);if(c.length===1)out.push({at:o.at,nm:o.nm,id:c[0]});});return out;}
const gTrim=(x,picks)=>{const raw=String(x||''),lead=raw.length-raw.replace(/^\s+/,'').length;return {x:raw.trim(),picks:(picks||[]).map(z=>({at:z.at-lead,nm:z.nm,id:z.id}))};};function gSend(cid,x,par,inp){if(inp)gTrack(inp);const T0=gTrim(x,inp&&inp._pick);x=T0.x;if(!x||!GS.me)return null;const id='tmp'+Date.now().toString(36),t=Date.now(),c0=GS.chans.find(z=>z.id===cid),MO=gMentOf(x,T0.picks,!!(c0&&c0.k==='dm')),ment=MO.ment;
  GS.msgs[id]={id,c:cid,by:GS.me.id,nm:GS.me.nm,x,p:par||'',cd:null,t,re:{},pend:1};
  const c=gChans().find(z=>z.id===cid),out=c&&(c.k==='pub'||c.k==='priv')?ment.filter(u=>!/^[hdp]:/.test(u)&&!c.mem.includes(u)&&u!==GS.me.id):[];
  if(out.length)setTimeout(async()=>{const nm=out.map(u=>(GS.users.find(z=>z.id===u)||{}).nm).join(', ');if(await ask(`${nm}님은 이 채널에 없어 알림이 가지 않습니다. 채널에 초대할까요?`))gChAct(cid,'invite',{uids:out});},300);
  const data={ch:cid,x,p:par||'',ment,mord:MO.mord}, tag=JSON.stringify([GS.me.id,data]);
  const req=inp?._retry?.tag===tag?inp._retry.req:crypto.getRandomValues(new Uint32Array(4)).join('-');
  gApi('POST','msgs',{...data,req}).then(r=>{delete GS.msgs[id];if(r.ok&&r.msg){if(inp)delete inp._retry;GS.msgs[r.msg.id]=gMap(r.msg);GS.rd[cid]=r.msg.t;}else{noticeMsg(r.err||'보내지 못했습니다.',1);if(inp&&!inp.value&&MSG.c===cid){inp.value=x;inp._prev=x;inp._pick=T0.picks||[];inp._retry={tag,req};}}if(!$('pgMsg').hidden)msgRender();gSync();});
  return GS.msgs[id];}
async function gChAct(cid,act,body){const r=await gApi('POST','chans/'+gE(cid)+'/'+act,body||{});if(!r.ok)noticeMsg(r.err||'처리하지 못했습니다.',1);GS.cv='';await gSync();return r.ok;}
async function gOpenDm(uids){const r=await gApi('POST','dm',{uids});if(!r.ok){noticeMsg(r.err||'대화를 열지 못했습니다.',1);return;}GS.cv='';await gSync();MSG.c=r.id;MSG.th='';MSG.mob='chat';msgRender();}
async function gNewCh(nm,kind,topic,mem){const r=await gApi('POST','chans',{nm,kind,topic,mem});if(!r.ok)return r.err||'만들지 못했습니다.';GS.cv='';await gSync();MSG.c=r.id;MSG.th='';MSG.mob='chat';msgRender();return '';}
function gCard(stns,cd,key){const ln=(cd.ln||[]).filter(x=>!/^처리 /.test(x));gApi('POST','card',{stns:[...new Set(stns.filter(Boolean))],card:{k:cd.k,ttl:cd.ttl,ln,go:cd.go||''},key}).then(r=>{if(!r.ok)noticeMsg('업무 카드를 올리지 못했습니다: '+(r.err||''),1);gSync();setTimeout(gSync,4200);});}
async function gEdit(pid,x,picks){const o=GS.msgs[pid],c0=o&&GS.chans.find(z=>z.id===o.c),T0=gTrim(x,picks||gPicksFromMsg(o)),MO=gMentOf(T0.x,T0.picks,!!(c0&&c0.k==='dm')),r=await gApi('PATCH','msgs/'+gE(pid),{x:T0.x,ment:MO.ment,mord:MO.mord});if(!r.ok){noticeMsg(r.err||'고치지 못했습니다.',1);return false;}const p=GS.msgs[pid];if(p){if(gTick(p.x)!==gTick(x.trim()))p.ed=1;p.x=x.trim();}gSync();return true;}
async function gDel(pid){const r=await gApi('DELETE','msgs/'+gE(pid));if(!r.ok){noticeMsg(r.err||'지우지 못했습니다.',1);return;}const p=GS.msgs[pid];if(p)p.del=1;msgRender();gSync();}
/* ── 로그인 · 첫 관리자 · 비밀번호 화면 ── */
/* 3.44.1: SkyDesk 기본 계정 「메이커」(MAKER)는 Garrula 로그인 화면 없이 바로 이 기기 시연판으로(서버 계정이 아니므로). 「Garrula 로그인으로」를 누르면 그 뒤로는 로그인 화면 */
function gMakerIn(){const x=typeof meUser==='function'&&meUser(),mk=!!x&&x.id===LG_MAKER;if(GS.mkAuto&&GS.local&&!mk){GS.local=0;GS.mkAuto=0;GS.mkNote=0;gLookApply();gCfgInfo();}   // 다른 계정으로 바뀌면 자동 시연판을 풂
  if(!mk||x.glid||GS.on||GS.local||GS.mkBack||!gSrv()||(GS.cfg&&GS.cfg.setup))return false;   // 3.44.2: Garrula ID를 연결한 메이커는 시연판으로 돌리지 않음(로그인 화면 · 자동 로그인)
  GS.local=1;GS.mkAuto=1;GS.photoK='';gLookApply();gCfgInfo();if(!GS.mkNote){GS.mkNote=1;noticeMsg('메이커 계정은 Garrula에 바로 로그인됩니다(이 기기 시연판). 서버의 팀 메신저를 쓰려면 내 이름 메뉴 → 「Garrula 로그인으로」.');}return true;}
function gGate(){gMakerIn();const g=$('mgGate'),need=gSrv()&&!GS.on;g.hidden=!need;$('mgBox').hidden=need;if(!need)return false;
  const me=GS.me,setup=GS.cfg.setup&&!me,chg=me&&me.must_change,x=typeof meUser==='function'&&meUser(),msg=`<p class="msg gmsg" id="gMsg" role="alert">${esc(GS.msg||'')}</p>`;
  const fl=(id,lb,ty,v,ex)=>`<label class="fld"><span>${lb}</span><input id="${id}" type="${ty||'text'}" value="${esc(v||'')}" ${ex||''}></label>`;
  g.innerHTML=`<div class="ggate"><div class="glogo">Garrula</div><p class="gsub">항공사 사내 메신저 · 업무 연락</p>`+(setup?
    `<h3>처음 시작하기 — 관리자 만들기</h3><p class="msg">이 서버에 아직 계정이 없습니다. 첫 관리자를 만들면 이 화면은 다시 나오지 않습니다. 비밀번호는 8자 이상.</p>${fl('gLid','ID','text',x&&(x.glid||x.lid)||'','autocomplete="username" maxlength="30"')}${fl('gNm','이름','text',x&&x.nm||u().me||'','maxlength="40"')}${fl('gDept','부서','text',x&&x.dept||'영업기획팀','maxlength="40"')}${fl('gPw','비밀번호','password','','autocomplete="new-password"')}${fl('gPw2','비밀번호 확인','password','','autocomplete="new-password"')}<label class="chk"><input type="checkbox" id="gSeed" checked> 시연 자료(가상 직원 · 대화) 불러오기</label><button class="btn pri" id="gGo">관리자 만들고 시작</button>`
    :chg?`<h3>비밀번호 정하기</h3><p class="msg">${esc(me.nm)}님, 처음 로그인했습니다. 받은 임시 비밀번호를 넣고 새 비밀번호(8자 이상)를 지정해 주세요.</p>${fl('gOld','임시 비밀번호','password','','autocomplete="current-password"')}${fl('gPw','새 비밀번호','password','','autocomplete="new-password"')}${fl('gPw2','새 비밀번호 확인','password','','autocomplete="new-password"')}<button class="btn pri" id="gGo">정하고 시작</button>`
    :`<h3>로그인</h3><p class="msg">SkyDesk Works와 같은 계정입니다. 관리자가 발급한 ID와 비밀번호로 로그인하면 사이트 전체가 그 계정으로 바뀝니다.</p>${fl('gLid','ID','text',x&&(x.glid||x.lid)||'','autocomplete="username" maxlength="30"')}${fl('gPw','비밀번호','password','','autocomplete="current-password"')}<label class="chk"><input type="checkbox" id="gKeep"> 이 기기에서 로그인 유지(14일)</label><button class="btn pri" id="gGo">로그인</button>`)
    +msg+`<button class="mgsm glocal" id="gLocal">서버 없이 이 기기 시연판으로 보기</button></div>`;
  const go=async()=>{const v=id=>{const e=$(id);return e?e.value:'';},M=t=>{GS.msg=t;$('gMsg').textContent=t;},b=$('gGo');b.disabled=true;
    try{if(setup){if(v('gPw')!==v('gPw2'))return M('비밀번호와 확인 입력이 일치하지 않습니다.');const r=await gApi('POST','setup',{lid:v('gLid').trim(),nm:v('gNm').trim(),dept:v('gDept').trim(),pw:v('gPw')});if(!r.ok)return M(r.err||'만들지 못했습니다.');GS.cfg.setup=false;if($('gSeed').checked){GS.me=r.me;await gApi('POST','admin/seed');}GS.msg='';await gStart(r.me);try{lgSrvAdopt(r.me,false);}catch(e){}}
      else if(chg){if(v('gPw')!==v('gPw2'))return M('새 비밀번호와 확인 입력이 일치하지 않습니다.');const r=await gApi('POST','pw',{old:v('gOld'),pw:v('gPw')});if(!r.ok)return M(r.err||'바꾸지 못했습니다.');me.must_change=0;GS.msg='';await gStart(me);try{lgSrvAdopt(me,false);}catch(e){}}
      else{const r=await gApi('POST','login',{lid:v('gLid').trim(),pw:v('gPw'),keep:$('gKeep').checked});if(!r.ok){$('gPw').value='';return M(r.err||'로그인하지 못했습니다.');}GS.msg='';GS.me=r.me;if(r.me.must_change){msgRender();return;}const kp=$('gKeep').checked;await gStart(r.me);try{lgSrvAdopt(r.me,kp);}catch(e){}}}
    finally{const bb=$('gGo');if(bb)bb.disabled=false;}};
  $('gGo').addEventListener('click',go);g.querySelectorAll('input').forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();go();}}));
  $('gLocal').addEventListener('click',()=>{GS.local=1;GS.photoK='';gLookApply();gCfgInfo();msgOpen();noticeMsg('이 기기 시연판입니다. 다른 사람과 오가지 않습니다. 왼쪽 위 「Garrula 로그인으로」나 내 이름 메뉴로 돌아갑니다.');});
  const f=g.querySelector('input:not([value]),input[value=""]');if(f&&matchMedia('(pointer:fine)').matches)setTimeout(()=>f.focus(),30);return true;}
/* ── 사람 · 조직도(본부 → 부서 → 사람) · 연락처 검색 · 내 계정 · 관리자(서버) ── */
function gOrgTree(P){const me=gMe(),T={},ord={};GS.depts.forEach((d,i)=>ord[d.nm]=i);
  P.forEach(p=>{const h=p.hq||'본부 미지정';(T[h]=T[h]||{})[p.dept]=(T[h][p.dept]||[]).concat([p]);});
  const row=p=>`<div class="gp" data-s="${esc((p.nm+' '+p.dept+' '+p.hq+' '+(p.part||'')+' '+p.ttl+' '+p.stn+' '+p.email+' '+p.tel).toLowerCase())}">${msgAv(p,p.id)}<div class="gpn"><b>${esc(p.nm)}</b>${gStHtml(p.id)}${p.head?'<span class="ghead">부서장</span>':''}${p.bot?'<span class="gbot">시연</span>':''}${p.inv?'<span class="ginv">ID 미발급</span>':''}<small>${esc([p.ttl,p.part,p.stn].filter(Boolean).join(' · '))}${gPres(p.id)?' · '+gPresTxt(p.id).replace(/\(.*\)/,''):''}</small><small class="gct">${esc([p.email,p.tel,p.mob].filter(Boolean).join(' · '))}</small></div>${p.id===me.id?'<small>'+tL('나','Me')+'</small>':p.inv?'':`<button class="btn sm" data-dm="${esc(p.id)}">메시지</button>`}</div>`;
  return Object.keys(T).sort((a,b)=>(a==='본부 미지정')-(b==='본부 미지정')||a.localeCompare(b,'ko')).map(h=>`<details class="ghq" open><summary>${esc(h)} <small>${Object.values(T[h]).reduce((n,x)=>n+x.length,0)}명</small></summary>${Object.keys(T[h]).sort((a,b)=>(ord[a]??999)-(ord[b]??999)||a.localeCompare(b,'ko')).map(d=>`<div class="gdp"><div class="gdh">${esc(d)} <small>${T[h][d].length}명</small></div>${T[h][d].sort((x,y)=>(y.head-x.head)||x.nm.localeCompare(y.nm,'ko')).map(row).join('')}</div>`).join('')}</details>`).join('');}
function gOrgDlg(){const P=gPeople().filter(p=>!p.bot||GS.demo),me=gMe(),adm=GS.me&&GS.me.role==='A',u0=GS.users.find(x=>x.id===me.id)||{};
  msgDlg('조직도 · 연락처',`<input class="mgpq" id="gOq" type="search" placeholder="이름 · 부서 · 직책 · 공항 · 연락처로 찾기"><div class="gtree" id="gTree">${gOrgTree(P)}</div><p class="msg" id="gOn" hidden>찾는 사람이 없습니다.</p>
    <h4>내 계정 · 연락처</h4><div class="mgpv"><div class="gform"><label class="fld"><span>회사 메일</span><input id="gMe" maxlength="80" value="${esc(u0.email||'')}"></label><label class="fld"><span>내선 · 사무실</span><input id="gMt" maxlength="30" value="${esc(u0.tel||'')}"></label><label class="fld"><span>휴대폰</span><input id="gMm" maxlength="30" value="${esc(GS.me&&GS.me.mob||u0.mob||'')}"></label></div><label class="chk"><input type="checkbox" id="gMo"${GS.me&&GS.me.mob_open?' checked':''}> 휴대폰 번호를 직원에게 공개(끄면 나만 봄 — 관리자에게도 안 보임)</label><div class="mgdf"><span class="msg" id="gMs"></span><button class="btn" id="gMsv">연락처 저장</button></div></div>
    <div class="mgdf gacct"><span class="msg">${esc(me.nm)} · ID ${esc(GS.me&&GS.me.lid||'')}</span><button class="btn" id="gPwB">비밀번호 변경</button><button class="btn" id="gOut2">다른 기기 로그아웃</button><button class="btn" id="gOut">Garrula 로그아웃</button></div><div id="gPwF"></div>
    ${adm?`<h4>관리자 — 조직도 업로드</h4><div class="mgpv"><p class="msg">CSV(사번 · 이름 · 본부 · 부서 · 파트 · 직책 · 공항 · 이메일 · 내선 · 부서장)를 올리면 바뀔 내용을 먼저 보여 줍니다. 「적용」하면 본부 · 부서 · 공항 채널 인원이 자동으로 옮겨지고, 직접 만든 채널은 그대로입니다. 새 사람은 「ID 미발급」으로 들어가며 아래 사용자 목록에서 ID를 발급합니다.</p><div class="mgdf"><button class="btn" id="gOx">양식 다운로드(지금 조직도)</button><label class="btn pri">CSV 업로드<input type="file" id="gOf" accept=".csv,text/csv" hidden></label></div><div id="gOp"></div></div>
      <h4>관리자 — 사용자</h4><div id="gAdm"><p class="msg">불러오는 중…</p></div>
      <h4>관리자 — 결재 양식</h4><div id="gApF"><p class="msg">불러오는 중…</p></div>
      <h4>관리자 — 자료 링크 허용 주소</h4><div class="mgpv"><p class="msg">비워 두면 모든 https 주소가 링크로 보입니다. 정하면 그 주소(하위 포함)만 링크 · 자료 카드로 보이고, 나머지는 글자로만 보입니다. 예: drive.google.com, docs.google.com, sharepoint.com</p><div class="mgdf"><input class="mgpq glk" id="gLk" value="${esc(GS.links.split(',').filter(Boolean).join(', '))}" placeholder="쉼표로 나눠 입력"><button class="btn" id="gLkS">저장</button></div></div>
      <h4>관리자 — 시연 자료</h4><div class="mgdf"><span class="msg">가상 직원 124명(대표이사부터 전 부서 · 6개 본부) · 본부 · 부서 · 채널 · 대화 · 결재 문서 · 계약 · 자원 예약. 다시 불러오거나 삭제하면 시연 채널의 글과 가상 직원이 결재에 참여한 문서도 삭제됩니다.</span><button class="btn" id="gUnseed">삭제</button><button class="btn pri" id="gSeedB">${GS.demo?'다시 불러오기':'불러오기'}</button></div>`:''}`,el=>{
    el.querySelector('#gOq').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let n=0;el.querySelectorAll('.gp').forEach(r=>{const h=!!q&&!r.dataset.s.includes(q);r.hidden=h;if(!h)n++;});el.querySelectorAll('.gdp').forEach(d=>d.hidden=![...d.querySelectorAll('.gp')].some(x=>!x.hidden));el.querySelectorAll('.ghq').forEach(d=>{d.hidden=![...d.querySelectorAll('.gp')].some(x=>!x.hidden);if(q)d.open=true;});el.querySelector('#gOn').hidden=!!n;});
    el.querySelectorAll('[data-dm]').forEach(b=>b.addEventListener('click',()=>{msgDlgX();gOpenDm([b.dataset.dm]);}));
    el.querySelector('#gMsv').addEventListener('click',async()=>{const v=id=>el.querySelector(id).value.trim(),r=await gApi('POST','me/profile',{email:v('#gMe'),tel:v('#gMt'),mob:v('#gMm'),mob_open:el.querySelector('#gMo').checked});el.querySelector('#gMs').textContent=r.ok?'저장했습니다.':(r.err||'저장하지 못했습니다.');if(r.ok){GS.cv='';gSync();}});
    el.querySelector('#gOut').addEventListener('click',async()=>{msgDlgX();if(typeof lgSrvIn==='function'&&lgSrvIn()){lgLogout();return;}await gLogout();});   /* 3.50.0: 한 계정이므로 사이트도 함께 로그아웃 */
    el.querySelector('#gOut2').addEventListener('click',async()=>{const r=await gApi('POST','sessions/clear');noticeMsg(r.ok?'다른 기기의 로그인을 모두 끝냈습니다.':(r.err||'처리하지 못했습니다.'),!r.ok);});
    el.querySelector('#gPwB').addEventListener('click',()=>{const f=el.querySelector('#gPwF');f.innerHTML=`<div class="mgpv"><label class="fld"><span>지금 비밀번호</span><input type="password" id="gPo" autocomplete="current-password"></label><label class="fld"><span>새 비밀번호(8자 이상)</span><input type="password" id="gPn" autocomplete="new-password"></label><label class="fld"><span>새 비밀번호 확인</span><input type="password" id="gPn2" autocomplete="new-password"></label><div class="mgdf"><span class="msg" id="gPm"></span><button class="btn pri" id="gPs">변경</button></div></div>`;
      f.querySelector('#gPs').addEventListener('click',async()=>{const m=f.querySelector('#gPm');if(f.querySelector('#gPn').value!==f.querySelector('#gPn2').value){m.textContent='새 비밀번호와 확인 입력이 일치하지 않습니다.';return;}const r=await gApi('POST','pw',{old:f.querySelector('#gPo').value,pw:f.querySelector('#gPn').value});m.textContent=r.ok?'바꿨습니다. 다른 기기는 다시 로그인해야 합니다.':(r.err||'바꾸지 못했습니다.');if(r.ok)f.querySelectorAll('input').forEach(i=>i.value='');});});
    if(!adm)return;
    el.querySelector('#gOx').addEventListener('click',()=>{const H=GS.depts.reduce((o,d)=>(o[d.nm]=d,o),{}),rows=gPeople().filter(p=>!p.bot).map(p=>[p.lid,p.nm,p.hq,p.dept==='미지정'?'':p.dept,p.part,p.ttl,p.stn,p.email,p.tel,H[p.dept]&&H[p.dept].head===p.id?'Y':'']);
      const t='﻿사번,이름,본부,부서,파트,직책,공항,이메일,내선,부서장\n'+rows.map(r=>r.map(x=>/[",\n]/.test(x||'')?'"'+String(x).replace(/"/g,'""')+'"':(x||'')).join(',')).join('\n')+'\n',b=new Blob([t],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=dlNm('Garrula_조직도.csv');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);});
    el.querySelector('#gOf').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';const R0=msgCsv(await f.text());if(R0.length<2){el.querySelector('#gOp').innerHTML='<p class="msg">읽을 수 있는 줄이 없습니다.</p>';return;}
      const H=R0[0].map(x=>x.trim()),ix=k=>H.findIndex(h=>k.test(h)),c={lid:ix(/사번|^id$/i),nm:ix(/이름/),hq:ix(/본부/),dept:ix(/부서$|^부서/),part:ix(/파트|^part$/i),ttl:ix(/직책|직위/),stn:ix(/공항|지점 ?코드/),email:ix(/메일/),tel:ix(/내선|전화/),head:ix(/부서장/)};
      if(c.nm<0||c.dept<0){el.querySelector('#gOp').innerHTML='<p class="msg">첫 줄에 「이름」 · 「부서」 열이 있어야 합니다. 「양식 다운로드」로 받은 파일을 고쳐 올려 주세요.</p>';return;}
      const rows=R0.slice(1).map(r=>{const o={};for(const k in c)o[k]=c[k]>=0?String(r[c[k]]||'').trim():'';return o;});gOrgPreview(el,rows);});
    el.querySelector('#gLkS').addEventListener('click',async()=>{const r=await gApi('POST','admin/settings',{links:el.querySelector('#gLk').value});noticeMsg(r.ok?`허용 주소를 저장했습니다: ${r.links||'제한 없음'}`:(r.err||'저장하지 못했습니다.'),!r.ok);if(r.ok){el.querySelector('#gLk').value=(r.links||'').split(',').filter(Boolean).join(', ');GS.cv='';gSync();}});
    const sd=el.querySelector('#gSeedB'),rm=el.querySelector('#gUnseed');
    const changeDemo=async del=>{
      if(sd.disabled||rm.disabled)return;
      const btn=del?rm:sd,label=btn.textContent;
      sd.disabled=rm.disabled=true;
      btn.textContent=del?'빼는 중…':'넣는 중…';
      try{
        const r=await gApi('POST',del?'admin/unseed':'admin/seed');
        if(!r.ok)return noticeMsg(r.err||'시연 자료를 다시 확인해 주세요.',true);
        noticeMsg(del?'시연 자료를 지웠습니다.':'시연 자료를 넣었습니다.');
        GS.cv='';GS.loaded={};GS.msgs={};GS.ev=0;await gSync();
        if(sd.isConnected){msgDlgX();msgRender();}
      }finally{btn.textContent=label;sd.disabled=rm.disabled=false;}
    };
    sd.addEventListener('click',()=>changeDemo(false));
    rm.addEventListener('click',async()=>{if(await ask('시연 자료와 가상 직원이 결재에 참여한 문서를 지울까요?'))await changeDemo(true);});
    gAdmUsers(el.querySelector('#gAdm'));apvAdmForms(el.querySelector('#gApF'));});}
async function gOrgPreview(el,rows){const pv=el.querySelector('#gOp');pv.innerHTML='<p class="msg">확인 중…</p>';const d=await gApi('POST','admin/org',{rows,dry:1});if(!d.ok){pv.innerHTML=`<p class="msg">${esc(d.err||'확인하지 못했습니다.')}</p>`;return;}
  const li=(xs,f)=>xs.length?`<ul>${xs.slice(0,200).map(f).join('')}${xs.length>200?`<li>… 외 ${xs.length-200}명</li>`:''}</ul>`:'<p class="msg">없음</p>';
  pv.innerHTML=`<div class="gpvw"><p><b>본부 · 부서 ${d.depts}</b> · <b>이동 · 변경 ${d.move.length}</b> · <b>신규 ${d.add.length}</b> · 명단에 없음 ${d.out.length} · 그대로 ${d.same}${d.err.length?` · <span class="gerr">이름 · 부서가 빈 줄이나 겹친 사번 ${d.err.slice(0,10).join(', ')}행</span>`:''}${(d.hqErr||[]).length?` · <span class="gerr">같은 부서에 다른 본부 ${d.hqErr.slice(0,10).join(', ')}행</span>`:''}</p>
    <h5>이동 · 변경</h5>${li(d.move,x=>`<li>${esc(x.nm)}: ${esc(x.from||'–')} → <b>${esc(x.to)}</b></li>`)}<h5>신규(ID 미발급)</h5>${li(d.add,x=>`<li>${esc(x.nm)} — ${esc(x.to)}${x.lid?` · 사번 ${esc(x.lid)}`:''}</li>`)}<h5>부서장</h5>${li(d.heads,x=>`<li>${esc(x)}</li>`)}<h5>명단에 없음</h5>${li(d.out,x=>`<li>${esc(x.nm)} — ${esc(x.from)}</li>`)}
    ${d.out.length?'<label class="chk"><input type="checkbox" id="gRet"> 명단에 없는 사람을 퇴사 처리(로그인 차단, 쓴 글은 남음)</label>':''}
    <div class="mgdf"><button class="btn" id="gOc">취소</button><button class="btn pri" id="gOa"${d.err.length||(d.hqErr||[]).length?' disabled':''}>적용</button></div></div>`;
  pv.querySelector('#gOc').addEventListener('click',()=>{pv.innerHTML='';});
  pv.querySelector('#gOa').addEventListener('click',async()=>{const rt=pv.querySelector('#gRet');const r=await gApi('POST','admin/org',{rows,dry:0,retire:!!(rt&&rt.checked)});if(!r.ok){noticeMsg(r.err||'적용하지 못했습니다.',1);return;}noticeMsg(`조직도를 적용했습니다 — 이동 · 변경 ${r.move.length}명 · 신규 ${r.add.length}명.`);GS.cv='';await gSync();msgDlgX();msgRender();});
  pv.scrollIntoView({block:'nearest'});}
async function gAdmUsers(box){const r=await gApi('GET','admin/users');if(!r.ok){box.innerHTML=`<p class="msg">${esc(r.err||'불러오지 못했습니다.')}</p>`;return;}
  box.innerHTML=`<input class="mgpq" id="gaQ" type="search" placeholder="사용자 찾기"><div class="gutbl"><table class="mgorg"><tr><th>ID</th><th>이름</th><th>부서</th><th>권한</th><th>상태</th><th></th></tr>${r.users.map(x=>`<tr data-s="${esc((x.lid+' '+x.nm+' '+x.dept).toLowerCase())}"><td class="c mono">${esc(x.lid||'–')}</td><td class="c">${esc(x.nm)}</td><td class="c">${esc(x.dept||'–')}</td><td class="c">${esc(ROLE[x.role]||x.role)}</td><td class="c">${x.inv?'ID 미발급':x.sx?tL('회사 계정만','Company account only'):x.must_change?'임시 비밀번호':'사용 중'}</td><td class="c">${x.id===GS.me.id?'<small>'+tL('나','Me')+'</small>':`${!x.lid?`<input class="gilid" data-l="${esc(x.id)}" placeholder="사번" maxlength="30">`:''}<button class="btn sm" data-rs="${esc(x.id)}">${x.inv||!x.lid?'ID 발급':'비밀번호 초기화'}</button> <button class="btn sm" data-del="${esc(x.id)}">삭제</button>`}</td></tr>`).join('')}</table></div>
    <div class="mgpv"><b>ID 발급(한 명)</b><div class="gform"><label class="fld"><span>ID(사번)</span><input id="gaL" maxlength="30" placeholder="예: SD0102"></label><label class="fld"><span>이름</span><input id="gaN" maxlength="40"></label><label class="fld"><span>부서</span><input id="gaD" maxlength="40" list="gaDl"></label><label class="fld"><span>파트(선택)</span><input id="gaP" maxlength="40"></label><label class="fld"><span>직책</span><input id="gaT" maxlength="30"></label><label class="fld"><span>담당 공항</span><input id="gaS" maxlength="40" placeholder="예: NRT"></label><label class="fld"><span>권한</span><select id="gaR"><option value="E">입력</option><option value="V">조회</option><option value="A">관리자</option></select></label></div><datalist id="gaDl">${GS.depts.map(d=>`<option value="${esc(d.nm)}">`).join('')}</datalist><div class="mgdf"><span class="msg" id="gaM"></span><button class="btn pri" id="gaGo">ID 발급</button></div></div>`;
  box.querySelector('#gaQ').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();box.querySelectorAll('tr[data-s]').forEach(t=>t.hidden=!!q&&!t.dataset.s.includes(q));});
  const show=(m,tmp)=>{const e=box.querySelector('#gaM');e.innerHTML=tmp?`${esc(m)} 임시 비밀번호 <b class="mono">${esc(tmp)}</b> <button class="btn sm" id="gaCp">복사</button> — 이 화면을 닫으면 다시 볼 수 없습니다.`:esc(m);const c=box.querySelector('#gaCp');if(c)c.addEventListener('click',()=>{try{navigator.clipboard.writeText(tmp);noticeMsg('복사했습니다.');}catch(e){}});e.scrollIntoView({block:'nearest'});};
  box.querySelector('#gaGo').addEventListener('click',async()=>{const v=id=>box.querySelector(id).value;const r2=await gApi('POST','admin/users',{lid:v('#gaL').trim(),nm:v('#gaN').trim(),dept:v('#gaD').trim(),part:v('#gaP').trim(),ttl:v('#gaT').trim(),stn:v('#gaS').trim(),role:v('#gaR')});if(!r2.ok)return show(r2.err||'발급하지 못했습니다.');const nm=v('#gaN').trim(),lid=v('#gaL').trim();await gAdmUsers(box);show(`${nm}(${lid}) 발급.`,r2.tmp);GS.cv='';gSync();});
  box.querySelectorAll('[data-rs]').forEach(b=>b.addEventListener('click',async()=>{const li=box.querySelector(`.gilid[data-l="${b.dataset.rs}"]`),nm=b.closest('tr').children[1].textContent;const r2=await gApi('POST','admin/users/'+gE(b.dataset.rs)+'/reset',{lid:li?li.value.trim():''});if(!r2.ok)return show(r2.err||'처리하지 못했습니다.');await gAdmUsers(box);show(`${nm} — ${li?'ID 발급':'초기화'}.`,r2.tmp);GS.cv='';gSync();}));
  box.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',async()=>{if(!await ask('이 사용자를 삭제할까요? 더 이상 로그인할 수 없고, 쓴 글은 남습니다.'))return;const r2=await gApi('POST','admin/users/'+gE(b.dataset.del)+'/del');if(!r2.ok)return show(r2.err||'삭제하지 못했습니다.');await gAdmUsers(box);GS.cv='';gSync();}));}
/* 자료 공유: 드라이브 · 원드라이브 · SharePoint 링크를 붙여 보냄(파일은 회사 저장소에 그대로 — 열람 권한도 그쪽에서) */
function gClipDlg(){msgDlg('자료 공유',`<p class="msg">회사 드라이브(Google 드라이브 · OneDrive · SharePoint 등)에서 「링크 복사」한 주소를 붙여 넣습니다. 파일은 원래 저장소에 그대로 있고, 열람 권한도 그쪽 설정을 따릅니다.${GS.on&&GS.links?` 허용 주소: ${esc(GS.links.split(',').join(', '))}`:''}</p><label class="fld"><span>링크 주소(https)</span><input id="gCu" placeholder="https://drive.google.com/…"></label><label class="fld"><span>설명(선택)</span><input id="gCn" maxlength="80" placeholder="예: 1월 단체 명단"></label><div class="mgdf"><span class="msg" id="gCm"></span><button class="btn pri" id="gCo">추가</button></div>`,el=>{
  el.querySelector('#gCo').addEventListener('click',()=>{const u=el.querySelector('#gCu').value.trim(),n=el.querySelector('#gCn').value.trim(),i=msgLinkInfo(u);if(!i){el.querySelector('#gCm').textContent='https로 시작하는 주소를 입력해 주세요.';return;}if(!i.ok){el.querySelector('#gCm').textContent='관리자가 허용한 주소가 아닙니다.';return;}
    const inp=MSG.th&&!$('mgTh').hidden?$('mgThIn'):$('mgIn');inp.value=(inp.value?inp.value.replace(/\s*$/,'\n'):'')+`📎 ${n?n+' ':''}${u}`;inp.dispatchEvent(new Event('input'));msgDlgX();inp.focus();});setTimeout(()=>el.querySelector('#gCu').focus(),30);});}
/* ── 3.41: 상태 · 고정 · 저장 · 알림 끄기 · 언급/저장 모아 보기 · 회사 이모지 ── */
const GST={meet:['📅','회의 중'],out:['🚗','외근'],trip:['✈️','출장'],off:['🌴','휴가'],away:['⏸️','자리 비움'],focus:['🔕','집중 근무']};
const gMuted=cid=>{const c=GS.chans.find(x=>x.id===cid);return !!(c&&c.mute);};
const gStOf=uid=>{let st='',tx='';if(GS.on){const x=GS.users.find(y=>y.id===uid);if(x){st=x.st;tx=x.stt||'';}}else if(uid&&uid===GS.lme){const o=u().gSt||{};st=o.st;tx=o.txt||'';}else if(GSTDEMO[uid]){st=GSTDEMO[uid][0];tx=GSTDEMO[uid][1];}return st&&GST[st]?{ic:GST[st][0],nm:GST[st][1],txt:tx}:null;};   // 3.42: 시연판도 — 내 상태는 이 기기에
const gStHtml=uid=>{const s=gStOf(uid);return s?`<span class="gst" title="${esc(s.nm+(s.txt?' — '+s.txt:''))}">${s.ic}</span>`:'';};
function gStatusDlg(){const me=GS.on?GS.users.find(x=>x.id===GS.me.id)||{}:{st:(u().gSt||{}).st||'',stt:(u().gSt||{}).txt||''};
  msgDlg('내 상태',`<p class="msg">${GS.on?tL('이름 옆에 보여 동료가 바로 알 수 있습니다.','Shown next to your name so colleagues can see it.'):tL('시연판입니다 — 이 기기에서만 보입니다.','Demo — visible on this device only.')} 「상태 삭제」로 되돌립니다. 접속 · 자리 비움(10분 넘게 움직임 없음)은 저절로 표시됩니다.</p><div class="gstl">${Object.keys(GST).map(k=>`<button class="btn${me.st===k?' pri':''}" data-st="${k}">${GST[k][0]} ${GST[k][1]}</button>`).join('')}</div><label class="fld"><span>한 줄 설명(선택)</span><input id="gStT" maxlength="40" value="${esc(me.stt||'')}" placeholder="예: 15시까지 · 12/24 복귀"></label><div class="mgdf"><button class="btn" data-st="">상태 삭제</button></div>`,el=>{
    el.querySelectorAll('[data-st]').forEach(b=>b.addEventListener('click',async()=>{if(!GS.on){u().gSt={st:b.dataset.st,txt:b.dataset.st?el.querySelector('#gStT').value.trim().slice(0,40):''};dirty();msgDlgX();msgRender();return;}const r=await gApi('POST','me/status',{st:b.dataset.st,txt:b.dataset.st?el.querySelector('#gStT').value.trim():''});if(!r.ok){noticeMsg(r.err||'바꾸지 못했습니다.',1);return;}msgDlgX();GS.cv='';await gSync();}));});}
async function gPin(pid){const r=await gApi('POST','msgs/'+gE(pid)+'/pin');if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(r.on?'채널 위에 고정했습니다.':'고정을 풀었습니다.');GS.cv='';await gSync();}
async function gSave(pid){const r=await gApi('POST','msgs/'+gE(pid)+'/save');if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}if(r.on)GS.saved.add(pid);else GS.saved.delete(pid);noticeMsg(r.on?'나중에 보기에 저장했습니다.':'저장을 풀었습니다.');msgRender();}
async function gMute(cid,on){const r=await gApi('POST','chans/'+gE(cid)+'/mute',{on});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(on?'이 채널 알림을 껐습니다(나를 부른 글만 알림).':'이 채널 알림을 켰습니다.');GS.cv='';await gSync();}
async function gView(kind){MSG.view=kind;MSG.q='';$('mgQ').value='';MSG.mob='chat';GS.view={kind,msgs:null};msgRender();const r=await gApi('GET',kind==='ment'?'mentions':kind==='saved'?'saved':'chans/'+gE(MSG.c)+'/pins');GS.view={kind,msgs:r.ok?(r.msgs||[]).map(gMap):[]};msgRender();}
function gPinsOf(cid){const c=GS.chans.find(x=>x.id===cid);return c&&c.pins||[];}
/* 회사 이모지: 64px로 줄여 등록(PNG → 크면 WEBP · JPG) */
function gImgSmall(file){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,64/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);
  let d=c.toDataURL('image/png');if(d.length>22000)d=c.toDataURL('image/webp',0.85);if(d.length>22000||!/^data:image\/webp/.test(d)&&d.length>22000)d=c.toDataURL('image/jpeg',0.8);ok(d);};img.onerror=()=>{URL.revokeObjectURL(u);no();};img.src=u;});}
function gEmojiDlg(){const mine=GS.emoji.filter(e=>e.by_uid===GS.me.id||GS.me.role==='A');
  msgDlg('회사 이모지',`<p class="msg">직접 만든 그림을 반응으로 씁니다(회사 전체가 함께 씀). 그림은 64px로 줄여 저장됩니다.</p><div class="mgpv"><div class="gform"><label class="fld"><span>이름(2 ~ 20자)</span><input id="gEn" maxlength="20" placeholder="예: 정시출발"></label><label class="fld"><span>그림</span><input id="gEf" type="file" accept="image/png,image/jpeg,image/gif,image/webp"></label></div><div class="mgdf"><span class="msg" id="gEm"></span><img id="gEp" class="gemj" hidden alt=""><button class="btn pri" id="gEs">등록</button></div></div>
    <h4>등록된 이모지 ${GS.emoji.length}개</h4><div class="gelist">${GS.emoji.map(e=>`<span class="geit"><img class="gemj" src="${esc(e.img)}" alt="${esc(e.nm)}"><small>${esc(e.nm)}</small>${mine.includes(e)?`<button class="mgsm" data-ed="${esc(e.id)}">삭제</button>`:''}</span>`).join('')||'<p class="msg">아직 없습니다.</p>'}</div>`,el=>{
    let data='';el.querySelector('#gEf').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{data=await gImgSmall(f);const p=el.querySelector('#gEp');p.src=data;p.hidden=false;el.querySelector('#gEm').textContent='';}catch(x){data='';el.querySelector('#gEm').textContent='그림을 읽지 못했습니다.';}});
    el.querySelector('#gEs').addEventListener('click',async()=>{const nm=el.querySelector('#gEn').value.trim();if(!data){el.querySelector('#gEm').textContent='그림을 선택해 주세요.';return;}const r=await gApi('POST','emoji',{nm,img:data});if(!r.ok){el.querySelector('#gEm').textContent=r.err||'등록하지 못했습니다.';return;}GS.emv='';GS.cv='';await gSync();setTimeout(gEmojiDlg,300);});
    el.querySelectorAll('[data-ed]').forEach(b=>b.addEventListener('click',async()=>{if(!await ask('이 이모지를 지울까요? 이미 단 반응도 보이지 않게 됩니다.'))return;const r=await gApi('POST','emoji/'+gE(b.dataset.ed)+'/del');if(!r.ok){noticeMsg(r.err||'지우지 못했습니다.',1);return;}GS.emv='';GS.cv='';await gSync();setTimeout(gEmojiDlg,300);}));});}
/* ═════════ 3.42: 접속 표시 · 시연판 상태 · @본부/부서/파트 · 나에게 보내기 · 할 일 체크 · 꾸미기(이 기기에만 저장) ═════════ */
/* 접속 표시: 1 = 접속 중(초록), 2 = 자리 비움(10분 넘게 움직임 없음 · 창을 내려 둠, 노랑), 0 = 접속 안 함 */
const gIdle=()=>document.visibilityState!=='visible'||Date.now()-GS.act>600e3;
const gDemoN=id=>[...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0)%5;
function gPres(uid){if(!uid||uid==='sys')return 0;if(GS.on)return (GS.pres||{})[uid]||0;if(uid===GS.lme)return gIdle()?2:1;if(/^P\d\d$/.test(uid)){const n=gDemoN(uid);return n?(n===1?2:1):0;}return 0;}
const gPresDot=uid=>{const n=gPres(uid);return n?`<i class="gpd p${n}" title="${n===1?'접속 중':'자리 비움'}"></i>`:'';};
const gPresTxt=uid=>['접속 안 함','🟢 접속 중','🟡 자리 비움(10분 넘게 움직임 없음)'][gPres(uid)];
/* 시연판 상태: 내 상태는 이 기기(사용자 설정)에, 가상 직원은 정해진 상태 */
const GSTDEMO={P04:['meet','15시까지 동계 스케줄 회의'],P14:['trip','ICN 출장 · 금요일 복귀'],P18:['off','12/24까지 휴가'],P07:['focus','']};
/* @본부 · @부서(팀) · @파트 — 조직도에 있는 이름으로 그 조직 전원을 부름 */
const GKN={h:'본부',d:'부서 · 팀',p:'파트'};
const gDp=d=>d&&d!=='미지정'?d:'',gPk=(d,p)=>'p:'+gDp(d)+'›'+p;   // 3.42.1(S36-01): 파트 표시 = 부서 › 파트(다른 부서의 같은 이름 파트를 나눔)
function msgGroups(P){const G={},add=(k,t,nm,d)=>{if(!nm||nm==='미지정')return;(G[t]=G[t]||{tok:t,nm,k,n:0,dept:d||''}).n++;};(P||msgPeople()).forEach(p=>{add('h','h:'+p.hq,p.hq);add('d','d:'+p.dept,p.dept);if(p.part)add('p',gPk(p.dept,p.part),p.part,gDp(p.dept));});return Object.values(G);}
const msgMyGroups=me=>[me&&me.hq&&'h:'+me.hq,me&&gDp(me.dept)&&'d:'+me.dept,me&&me.part&&gPk(me.dept,me.part)].filter(Boolean);
/* 3.42.1(S36-03): @ 자리마다 아는 이름 중 가장 긴 것 하나만 — 서버 atHits와 같은 규칙 */
const GAT_SUF=/^(?:$|[\s.,!?;:)\]}>」』"'…·~&<\/\-]|(?:님|씨|께서|께|에게서|에게|한테|에서|에|의|은|는|이|가|을|를|과|와|도|만|이랑|랑|으로|로|부터|까지|처럼|보다|하고|이나|나|요|さん|様|さま|殿|へ|に|が|を|は|の|と|も|から|まで|より|で)+(?=$|[^가-힣A-Za-z0-9]))/;   /* 3.42.2(S37-02): 이름 뒤는 끝 · 띄어쓰기 · 문장부호 · 조사만 — 서버 AT_SUF와 같음 */
function gAtListPos(x,names){const out=[];x=String(x||'');let i=-1;while((i=x.indexOf('@',i+1))>=0){if(i>0&&!/[\s(]/.test(x[i-1]))continue;const rest=x.slice(i+1);let best='';for(const n of names)if(n&&n.length>best.length&&rest.startsWith(n)&&GAT_SUF.test(rest.slice(n.length)))best=n;if(best)out.push({at:i,nm:best});}return out;}
const gAtList=(x,names)=>gAtListPos(x,names).map(o=>o.nm);
const gAtHits=(x,names)=>new Set(gAtList(x,names));
function msgMentLocal(p,me,P){const x=p.x||'';if(!x||x.indexOf('@')<0)return false;if(/(^|\s)@채널(\s|$)/.test(x))return true;const G=msgGroups(P),h=gAtHits(x,P.map(q=>q.nm).concat(G.map(g=>g.nm)));if(me.nm&&h.has(me.nm))return true;const my=msgMyGroups(me);return G.some(g=>my.includes(g.tok)&&h.has(g.nm));}
/* 나에게 보내기: 나만 있는 대화(메모 · 할 일 · 링크 보관) */
const msgIsSelf=(c,me)=>!!(c&&c.k==='dm'&&c.mem.length===1&&me&&c.mem[0]===me.id);
function msgSelfId(me){if(GS.on){const c=gChans().find(x=>msgIsSelf(x,me));return c?c.id:'';}return 'dm:'+me.id;}
async function msgSelf(){const me=msgMe();MSG.view='';MSG.q='';MSG.th='';MSG.hl='';MSG.sf='';const q=$('mgQ');if(q)q.value='';msgDlgX();
  if(GS.on){let id=msgSelfId(me);if(!id){const r=await gApi('POST','dm',{self:true});if(!r.ok){noticeMsg(r.err||'열지 못했습니다.',1);return;}GS.cv='';await gSync();id=r.id;}MSG.c=id;}
  else{const M=msgD(),id='dm:'+me.id;if(!M.ch[id]||M.ch[id].del){const t=msgNow();M.ch[id]={id,nm:'',k:'dm',mem:[me.id],by:me.id,u:t,w:msgW()};dirty();}MSG.c=id;}
  MSG.mob='chat';msgRender();}
/* 할 일 체크: 줄 앞 「[ ]」 · 「[x]」 → 체크 칸(내 글만 누를 수 있음). 체크만 바꾸면 「수정됨」을 붙이지 않음 */
const gTick=v=>String(v||'').replace(/^(\s*)\[[ xX]\]/gm,'$1[ ]');
/* S39-03: 자리별 대상(mo)이 있는 글은 「이름의 n번째 @ → 대상」 표를 만들어 msgAt이 그 자리만 「나를 부름」으로 */
function gAtMap(p){if(!GS.on||!p||!p.mo)return null;const c0=GS.chans.find(z=>z.id===p.c),dm=!!(c0&&c0.k==='dm'),{names}=gNames(dm),L=gAtListPos(p.x||'',names),mo=String(p.mo).split(','),map={},cnt={};
  L.forEach((o,i)=>{const k=(cnt[o.nm]=(cnt[o.nm]||0)+1)-1;map[o.nm+'#'+k]=mo[i]||'';});return {map,cnt:{}};}
function msgBody(p,me,P){const x=p.x||'',mt=GS.on?(p.ment||''):null,tq=gAtMap(p);if(!/^\s*\[[ xX]\]/m.test(x))return msgAt(msgTx(x),P,me,mt,tq);const own=p.by===me.id&&!p.pend;
  return x.split('\n').map((ln,i)=>{const m=/^(\s*)\[([ xX])\]\s?(.*)$/.exec(ln);if(!m)return `<div class="gln">${msgAt(msgTx(ln),P,me,mt,tq)||'&nbsp;'}</div>`;const on=m[2]!==' ';
    return `<div class="gck${on?' on':''}">${own?`<button class="gckb" data-act="chk" data-ln="${i}" aria-pressed="${on}" aria-label="할 일 ${on?'끝남':'남음'}">${on?'☑':'☐'}</button>`:`<span class="gckb">${on?'☑':'☐'}</span>`}<span class="gckt">${msgAt(msgTx(m[3]),P,me,mt,tq)}</span></div>`;}).join('');}
function msgChk(pid,i){const p=GS.on?GS.msgs[pid]:msgD().ps[pid],me=msgMe();if(!p||p.by!==me.id)return;const L=String(p.x||'').split('\n');if(!L[i])return;
  L[i]=L[i].replace(/^(\s*)\[([ xX])\]/,(m0,sp,v)=>sp+(v===' '?'[x]':'[ ]'));const nx=L.join('\n');if(GS.on){const pk=gPicksFromMsg(p);p.x=nx;msgRender();gEdit(pid,nx,pk);}else msgEditDo(pid,nx).then(()=>msgRender());}
/* 내 이름 · 메뉴 */
function msgMeHtml(me){return `<button class="gmec" data-act="mepop" title="내 메뉴">${msgAv(me,me.id)}<span class="gmet"><b>${esc(me.nm||'나')}</b><small>${gStOf(me.id)?esc(gStOf(me.id).ic+' '+gStOf(me.id).nm):gPresTxt(me.id).replace(/\(.*\)/,'')}</small></span><i aria-hidden="true">▾</i></button>`;}
function msgMePop(anchor){const back=GS.local&&GS.cfg&&GS.cfg.on;
  msgPop(anchor,`<div class="mgmenu"><button data-m="self">📝 나에게 보내기</button><button data-m="st">● 상태 변경</button><button data-m="look">🎨 꾸미기(이 기기)</button><button data-m="prof">👤 내 프로필</button>${GS.on?'<button data-m="org">🏢 조직도 · 내 계정</button>':''}${back?'<button data-m="back">↩ Garrula 로그인으로 돌아가기</button>':''}</div>`,pop=>pop.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>{pop.hidden=true;const m=b.dataset.m;
    if(m==='self')msgSelf();else if(m==='st')gStatusDlg();else if(m==='look')gLookDlg();else if(m==='prof')msgProfDlg(msgMe().id,1);else if(m==='org')msgOrgDlg();else if(m==='back')gBackSrv();})));}
function gBackSrv(){GS.local=0;GS.mkBack=1;GS.mkAuto=0;GS.msg='';msgDlgX();MSG.c='';msgRender();msgBadge();gCfgInfo();noticeMsg('Garrula 로그인 화면으로 돌아왔습니다.');}
/* 설정 → 공통 → Garrula: 지금 상태 */
function gCfgInfo(){const e=$('cfGInfo');if(!e)return;const srv=GS.cfg&&GS.cfg.on;
  e.textContent=GS.on&&GS.me?tL(`서버 연결됨 · ${GS.me.nm}(${GS.me.lid||''}) 로그인`,`Connected · Signed in as ${GS.me.nm} (${GS.me.lid||''})`):srv&&GS.local?'이 기기 시연판으로 보는 중(서버 있음 · 로그인 전)':srv?(GS.cfg.setup?'서버 연결됨 · 아직 관리자가 없습니다(첫 관리자를 만들어 주세요)':'서버 연결됨 · 로그인 전'):'서버 없음 — 이 기기 시연판(PC 파일판 · 서버가 꺼진 사이트)';
  const b=$('cfGBack');if(b)b.hidden=!(srv&&GS.local);const s=$('cfMsgSeed');if(s)s.hidden=!!(GS.on||srv&&!GS.local);}
/* ── 꾸미기: 테마 · 내 색 · 배경 사진 · 글꼴 · 글자 크기 — 서버로 보내지 않고 이 기기 브라우저에만 저장 ── */
const GLK={base:['기본'],sky:['하늘','#eef6fc','#e1eef8','#2f7fb8','#1f2d3a','#d7e9f7'],mint:['민트','#eefaf5','#ddf3ea','#1f9a73','#1d3a30','#d2efe2'],peach:['복숭아','#fff5ef','#ffe7da','#d9653f','#4a2a1e','#ffdcca'],
  lav:['라벤더','#f6f3fd','#ebe5fa','#7457c4','#2e2645','#e3daf9'],lemon:['레몬','#fffbea','#fbf1c6','#b88a0c','#3d3410','#f6e9b0'],sakura:['벚꽃','#fff4f7','#fde4eb','#cf4f77','#4a2330','#fad6e1'],forest:['숲','#f2f7ef','#e1ecd9','#4b8538','#22311b','#d6e8cb'],
  cocoa:['코코아','#f8f2ec','#ecdfd2','#8a5a3b','#3a2a20','#e8d6c4'],night:['밤하늘','#161d2c','#0f1522','#7fb4ff','#e6ecf5','#24324d']};
const GFN={'':['사이트 기본',''],gowun:['고운돋움 — 부드러운','Gowun Dodum'],jua:['주아 — 동글동글','Jua'],gaegu:['개구 — 손글씨','Gaegu'],pen:['나눔펜 — 펜글씨','Nanum Pen Script',3],hi:['하이멜로디 — 귀여운','Hi Melody',3],batang:['고운바탕 — 명조','Gowun Batang'],dohyeon:['도현 — 또렷한','Do Hyeon'],sun:['해바라기 — 단정한','Sunflower:wght@500']};
const GFZ={s:['작게',13],m:['보통',14],l:['크게',16],xl:['아주 크게',18]};
const gLookKey=()=>'garrula.look.'+(GS.on&&GS.me?GS.me.id:'local');
function gLookGet(){try{const o=JSON.parse(localStorage.getItem(gLookKey())||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function gLookSet(o){try{localStorage.setItem(gLookKey(),JSON.stringify(o));}catch(e){}gLookApply();}
function gIdb(){return new Promise((ok,no)=>{try{const r=indexedDB.open('garrula',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}catch(e){no(e);}});}
const GKVO=new Map();   // 3.44.6(S45-01): 보기 전용 창 · 잠긴 탭은 쓰기 · 지우기를 이 창 메모리에만(읽기는 메모리 → 저장소)
async function gKv(k,v){if(POP||TABOFF){if(v!==undefined){GKVO.set(k,v);return;}if(GKVO.has(k))return GKVO.get(k);}const db=await gIdb();if((POP||TABOFF)&&v!==undefined){GKVO.set(k,v);return;}   // 3.44.8(S46-03): 기다리는 사이 잠겼으면 이 창 메모리에만
  if((POP||TABOFF)&&GKVO.has(k))return GKVO.get(k);return new Promise((ok,no)=>{const w=v!==undefined,tx=db.transaction('kv',w?'readwrite':'readonly'),st=tx.objectStore('kv'),rq=!w?st.get(k):v===null?st.delete(k):st.put(v,k);rq.onsuccess=()=>ok(rq.result);rq.onerror=()=>no(rq.error);});}
const gLum=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return 1;const n=parseInt(m[1],16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255;};
function gImgBlob(file,max){return new Promise((ok,no)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(),'image/jpeg',0.85);};img.onerror=()=>{URL.revokeObjectURL(u);no();};img.src=u;});}
async function gLookApply(){const pg=$('pgMsg');if(!pg)return;const L=gLookGet(),T=L.th&&L.th!=='custom'?GLK[L.th]:null,C=L.th==='custom'?[ '나만의 색',L.bg||'#ffffff',L.side||'#f7f9fb',L.ac||'#0d5f8a',L.ink||'#17212d',L.mine||'#e8f1f8']:T&&T.length>1?T:null;
  const on=!!C||!!L.photo,st=pg.style;pg.classList.toggle('glook',on);
  if(C){st.setProperty('--g-bg',C[1]);st.setProperty('--g-side',C[2]);st.setProperty('--g-ac',C[3]);st.setProperty('--g-ink',C[4]);st.setProperty('--g-mine',L.mine&&L.th!=='custom'?L.mine:C[5]);}
  else['--g-bg','--g-side','--g-ac','--g-ink','--g-mine'].forEach(k=>st.removeProperty(k));
  pg.classList.toggle('gdark',!!C&&gLum(C[1])<0.45);
  const f=GFN[L.font||''];pg.classList.toggle('gfont',!!(f&&f[1]));if(f&&f[1]){st.setProperty('--g-font',`'${f[1].split(':')[0]}'`);st.setProperty('--g-fadd',(f[2]||0)+'px');if(/^https?:$/.test(location.protocol)){let l=$('gFontL');if(!l){l=document.createElement('link');l.id='gFontL';l.rel='stylesheet';document.head.appendChild(l);}const href='https://fonts.googleapis.com/css2?family='+f[1].replace(/ /g,'+')+'&display=swap';if(l.href!==href)l.href=href;}}else{st.removeProperty('--g-font');st.setProperty('--g-fadd','0px');}
  st.setProperty('--g-fz',(GFZ[L.fz]||GFZ.m)[1]+'px');pg.classList.toggle('gfz',!!L.fz&&L.fz!=='m');
  pg.classList.toggle('gphoto',!!L.photo);st.setProperty('--g-blur',(+L.blur||0)+'px');st.setProperty('--g-dim',String((L.dim==null?55:+L.dim)/100));
  if(L.photo){const k=gLookKey();if(GS.photoK!==k){let b=null;try{b=await gKv('photo.'+k);}catch(e){}if(GS.photoU)URL.revokeObjectURL(GS.photoU);GS.photoU=b?URL.createObjectURL(b):'';GS.photoK=k;}if(GS.photoU)st.setProperty('--g-photo',`url("${GS.photoU}")`);else{pg.classList.remove('gphoto');}}else st.removeProperty('--g-photo');}
function gLookDlg(){const L=gLookGet(),cur=L.th||'base',C=L.th==='custom',v=(k,d)=>esc(L[k]||d);
  msgDlg('꾸미기 — 이 기기에만 저장',`<p class="msg">고른 색 · 사진 · 글꼴은 이 기기 브라우저에만 저장되고 서버로 올라가지 않습니다(다른 사람 화면은 그대로). 기기마다 따로 정할 수 있습니다.</p>
    <h4>테마</h4><div class="glkg">${Object.keys(GLK).map(k=>{const t=GLK[k];return `<button class="glks${cur===k?' on':''}" data-th="${k}" aria-pressed="${cur===k}"><span class="glkp" style="background:${t[1]||'#fff'}"><i style="background:${t[2]||'#f7f9fb'}"></i><i style="background:${t[3]||'#0d5f8a'}"></i><i style="background:${t[5]||'#e8f1f8'}"></i></span>${esc(t[0])}</button>`;}).join('')}</div>
    <h4>내가 만들기</h4><div class="glkc"><label>바탕<input type="color" data-c="bg" value="${v('bg','#ffffff')}"></label><label>왼쪽 목록<input type="color" data-c="side" value="${v('side','#f7f9fb')}"></label><label>강조색<input type="color" data-c="ac" value="${v('ac','#0d5f8a')}"></label><label>글자<input type="color" data-c="ink" value="${v('ink','#17212d')}"></label><label>내 글 말풍선<input type="color" data-c="mine" value="${v('mine','#e8f1f8')}"></label></div><p class="msg">색을 바꾸면 「나만의 색」 테마가 됩니다.${C?' (지금 나만의 색)':''}</p>
    <h4>배경 사진</h4><div class="mgpv"><p class="msg">가족사진 · 직접 찍은 사진을 대화 배경으로 씁니다. 긴 쪽 1600px로 줄여 이 기기에만 저장합니다.</p><div class="mgdf"><label class="btn">사진 선택<input type="file" id="gLkF" accept="image/*" hidden></label><button class="btn" id="gLkFx"${L.photo?'':' disabled'}>사진 삭제</button><span class="msg" id="gLkFm">${L.photo?'사진 사용 중':''}</span></div>
      <label class="glkr">흐리게 <input type="range" id="gLkB" min="0" max="12" value="${+L.blur||0}"></label><label class="glkr">글씨가 잘 보이게 덮기 <input type="range" id="gLkD" min="0" max="90" value="${L.dim==null?55:+L.dim}"></label></div>
    <h4>글꼴</h4><div class="mgdf"><select id="gLkFn">${Object.keys(GFN).map(k=>`<option value="${k}"${(L.font||'')===k?' selected':''}>${esc(GFN[k][0])}</option>`).join('')}</select><span class="glkfp" id="gLkFp">가나다 ABC 123 — 오늘도 정시 출발!</span></div><p class="msg">사이트 기본 외의 글꼴은 처음 고를 때 Google Fonts에서 받아 옵니다(인터넷 필요 · PC 파일판에서는 기본 글꼴).</p>
    <h4>글자 크기</h4><div class="seg" id="gLkZ">${Object.keys(GFZ).map(k=>`<button data-v="${k}" aria-pressed="${(L.fz||'m')===k}">${GFZ[k][0]}</button>`).join('')}</div>
    <div class="mgdf"><button class="btn" id="gLkR">처음대로</button><button class="btn pri" id="gLkOk">닫기</button></div>`,el=>{
    const save=o=>{const L2=Object.assign(gLookGet(),o);gLookSet(L2);return L2;};
    el.querySelectorAll('[data-th]').forEach(b=>b.addEventListener('click',()=>{save({th:b.dataset.th,mine:''});el.querySelectorAll('[data-th]').forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));});}));
    el.querySelectorAll('[data-c]').forEach(i=>i.addEventListener('input',()=>{const o={th:'custom'};el.querySelectorAll('[data-c]').forEach(x=>o[x.dataset.c]=x.value);save(o);el.querySelectorAll('[data-th]').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false');});}));
    el.querySelector('#gLkF').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const m=el.querySelector('#gLkFm');m.textContent='줄이는 중…';try{const b=await gImgBlob(f,1600);await gKv('photo.'+gLookKey(),b);GS.photoK='';save({photo:1});m.textContent='사진 사용 중';el.querySelector('#gLkFx').disabled=false;}catch(x){m.textContent='사진을 저장하지 못했습니다(이 브라우저의 저장 공간을 쓸 수 없음).';}});
    el.querySelector('#gLkFx').addEventListener('click',async()=>{try{await gKv('photo.'+gLookKey(),null);}catch(x){}GS.photoK='';save({photo:0});el.querySelector('#gLkFm').textContent='';el.querySelector('#gLkFx').disabled=true;});
    el.querySelector('#gLkB').addEventListener('input',e=>save({blur:+e.target.value}));el.querySelector('#gLkD').addEventListener('input',e=>save({dim:+e.target.value}));
    const fp=()=>{const f=GFN[el.querySelector('#gLkFn').value];el.querySelector('#gLkFp').style.fontFamily=f&&f[1]?`'${f[1].split(':')[0]}',sans-serif`:'';};fp();
    el.querySelector('#gLkFn').addEventListener('change',e=>{save({font:e.target.value});fp();});
    el.querySelectorAll('#gLkZ button').forEach(b=>b.addEventListener('click',()=>{save({fz:b.dataset.v});el.querySelectorAll('#gLkZ button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
    el.querySelector('#gLkR').addEventListener('click',async()=>{if(!await ask('꾸미기를 처음대로 되돌릴까요? 배경 사진도 이 기기에서 지웁니다.'))return;try{await gKv('photo.'+gLookKey(),null);}catch(x){}GS.photoK='';try{localStorage.removeItem(gLookKey());}catch(x){}gLookApply();gLookDlg();});
    el.querySelector('#gLkOk').addEventListener('click',msgDlgX);});}
function gWire(){const cl=$('mgClip');if(cl)cl.addEventListener('click',gClipDlg);document.addEventListener('pointerdown',()=>{const w=Date.now()-GS.act>120e3;GS.act=Date.now();if(w&&GS.on){gSync();gLoop();}},true);document.addEventListener('keydown',()=>{GS.act=Date.now();},true);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&GS.on){gSync();gLoop();}});
  gLookApply();
  window.__g={GS,sync:()=>gSync(),cur:()=>MSG.c,react:(i,k)=>gReact(i,k),dm:u=>gOpenDm(u),logout:()=>gLogout(),back:()=>gBackSrv(),auto:(l,p)=>gAutoLogin(l,p,false),kv:(k,v)=>gKv(k,v),gApi:(m,p,b)=>gApi(m,p,b)};   // 시험용
  gInit();}
