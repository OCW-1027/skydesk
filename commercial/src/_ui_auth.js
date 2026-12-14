/* ═════════ 로그인 · ID 발급 ═════════
   계정 = DB.adm.users[id]: {id, lid(로그인 ID · SD0001), nm, dept(부서), role, stn, rev, pg, pin(비밀번호 해시), tmp(1=임시 비밀번호 · 첫 로그인 때 변경), rc(관리자 복구 코드 해시), u, del}
   서버 없이 화면에서 막는 방식. 세션: sessionStorage('sdAuth') · 로그인 유지면 localStorage에도 = {i:계정 id, h:비밀번호 해시} */
const LG={fail:0,until:0,view:'',cur:null,keep:false,hub:null};
const lgUsers=()=>Object.values((DB.adm||{}).users||{}).filter(x=>x&&!x.del);
const lgHasAcc=()=>!!(DB.adm&&DB.adm.on&&lgUsers().length);
function lgNextLid(){let n=0;for(const x of Object.values(DB.adm.users||{})){const m=/^SD(\d+)$/i.exec(x.lid||'');if(m)n=Math.max(n,+m[1]);}return 'SD'+String(n+1).padStart(4,'0');}
function lgRand(n,c){const a=new Uint32Array(n);try{crypto.getRandomValues(a);}catch(e){for(let i=0;i<n;i++)a[i]=Math.floor(Math.random()*4294967295);}return [...a].map(v=>c[v%c.length]).join('');}
const lgGenPw=()=>lgRand(8,'abcdefghjkmnpqrstuvwxyz23456789');
const lgGenRc=()=>lgRand(12,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789').replace(/(.{4})(?=.)/g,'$1-');
const lgRcHash=(x,rc)=>pinHash(x.id,'rc|'+String(rc).toUpperCase().replace(/[^A-Z0-9]/g,''));
const lgNewId=()=>'U'+Date.now().toString(36)+lgRand(3,'abcdefghijklmnopqrstuvwxyz0123456789');
function lgSessGet(){try{return JSON.parse(sessionStorage.getItem('sdAuth')||localStorage.getItem('sdAuth')||'null');}catch(e){return null;}}
function lgSessSet(x,keep){if(TABOFF)return;   // 3.44.8(S46-02): 잠긴 탭은 공용 로그인 정보를 바꾸지 않음
  const v=JSON.stringify({i:x.id,h:x.pin});try{sessionStorage.setItem('sdAuth',v);if(keep)localStorage.setItem('sdAuth',v);else localStorage.removeItem('sdAuth');}catch(e){}}
function lgSessClear(){if(TABOFF)return;try{sessionStorage.removeItem('sdAuth');localStorage.removeItem('sdAuth');}catch(e){}}
const lgKept=()=>{try{return !!localStorage.getItem('sdAuth');}catch(e){return false;}};
function lgFind(id){const k=String(id||'').trim();if(!k)return null;const K=k.toUpperCase(),xs=lgUsers();return xs.find(x=>(x.lid||'').toUpperCase()===K)||xs.find(x=>x.nm===k)||null;}
function lgMeLabel(x){return x?esc(x.nm)+(x.dept?` <small>· ${esc(x.dept)}</small>`:''):'';}
/* 화면 전환 */
function lgShow(v,msg,ok){LG.view=v;const L=$('login');L.hidden=false;L.classList.remove('lgpre');L.removeAttribute('aria-busy');{const im=L.querySelector('.lgimg');if(im&&im.dataset.src&&!im.getAttribute('src'))im.src=im.dataset.src;}document.body.classList.add('lgon');
  for(const k of ['setup','login','change','forgot','issued'])$('lg_'+k).hidden=k!==v;
  const m=$('lg_'+v).querySelector('.lgmsg');if(m){m.textContent=msg||'';m.classList.toggle('ok',!!ok);}
  if(v==='login'){$('lgId').value=$('lgId').value||'';$('lgKeep').checked=lgKept();$('lgN').textContent=`등록 계정 ${lgUsers().length}개`;}
  if(v==='change'&&LG.cur){$('lgChWho').innerHTML=`${esc(LG.cur.lid||'')} · ${lgMeLabel(LG.cur)}`;$('lgChWhy').textContent=LG.cur.pin?'관리자가 발급한 임시 비밀번호입니다. 사용할 새 비밀번호를 지정해 주세요.':'아직 비밀번호가 없는 계정입니다. 사용할 비밀번호를 지정해 주세요.';}
  document.querySelectorAll('.lghub').forEach(b=>b.hidden=!canDir());
  setTimeout(()=>{const f=$('lg_'+v).querySelector('input:not([type=checkbox]):not([type=file])');if(f&&!('ontouchstart' in window))f.focus();},50);}
function lgHide(){const L=$('login');L.hidden=true;L.classList.remove('lgpre');L.removeAttribute('aria-busy');document.body.classList.remove('lgon');}
function lgMsg(t,ok){const m=$('lg_'+LG.view).querySelector('.lgmsg');if(m){m.textContent=t;m.classList.toggle('ok',!!ok);}}
/* 로그인 완료 */
function lgEnter(x,keep,silent){AUTH.ok=true;if(!POP&&!TABOFF)try{POPBC&&POPBC.postMessage({t:'auth',i:x.id});}catch(e){}   // 3.44.4(S44-02): 분리 창에 계정 알림
  u().uid=x.id;u().me=x.nm;u().pin=x.pin;if(!silent&&typeof audLog==='function')audLog('login',x,keep?'로그인(이 기기 유지)':'로그인');   // 3.37.1: 신원을 먼저 정한 뒤 기록(처리한 사람 · 계정별 원장)
  lgSessSet(x,keep);lgHide();
  if(x.role==='A')lgMigrate();
  try{fillRev();pgGuard();}catch(e){}meBtnSet();dirty();
  if(LG.hub){const h=LG.hub;LG.hub=null;hubLink(h).catch(()=>{});}else if(hub){claimMine(x.nm);hubSync();}
  if(!silent){const h=homePg();go(canPage(h)?h:PAGES.find(canPage)||'chart');}
  refresh();try{teamUI();}catch(e){}try{sesTouch(!silent);ntcBar();}catch(e){}setTimeout(()=>{try{todoBadge();tourMaybe();}catch(e){}},1200);}
/* 기존 사용자(ID 없음)에게 ID 부여 — 관리자 로그인 때 한 번 */
function lgMigrate(){const xs=Object.values(DB.adm.users).filter(x=>!x.del&&!x.lid).sort((a,b)=>a.id<b.id?-1:1);if(!xs.length)return;for(const x of xs){x.lid=lgNextLid();x.u=Date.now();}dirty();}
function meBtnSet(){const b=$('meBtn'),x=AUTH.ok?meUser():null;b.hidden=!x;if(x)$('meNm').innerHTML=lgMeLabel(x);}
/* 로그아웃 */
function lgLogout(){if(TABOFF)return;try{gLogout();}catch(e){}{const mm=$('meMenu');if(mm)mm.hidden=true;}if(typeof audLog==='function')audLog('logout',(()=>{try{return meUser();}catch(e){return null;}})()||{nm:u().me||''},'로그아웃');lgSessClear();if(!POP&&!TABOFF)try{POPBC&&POPBC.postMessage({t:'logout'});}catch(e){}AUTH.ok=false;u().pin='';u().uid='';LG.cur=null;dirty();
  ['team','dash','entry','help','gdlg'].forEach(id=>{const e=$(id);if(e)e.hidden=true;});document.body.classList.remove('modal');meBtnSet();try{pgGuard();}catch(e){}
  $('lgId').value='';try{ntcBar();}catch(e){}lgShow('login','로그아웃했습니다.',1);}
/* 처음 설정: 관리자 계정 */
async function lgSetup(){const nm=$('lgSuNm').value.trim(),dept=$('lgSuDept').value.trim(),p1=$('lgSuP1').value,p2=$('lgSuP2').value;
  if(!nm)return lgMsg('이름을 입력해 주세요.');if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  const A=DB.adm=DB.adm||{on:0,u:0,users:{}};A.users=A.users||{};
  const ex=Object.values(A.users).find(x=>!x.del&&x.nm===nm);const id=ex?ex.id:lgNewId(),rc=lgGenRc();
  const x=A.users[id]=Object.assign(ex||{},{id,lid:(ex&&ex.lid)||lgNextLid(),nm,dept,role:'A',stn:'',rev:1,pin:'',u:Date.now()});delete x.tmp;delete x.del;delete x.pg;
  x.pin=await pinHash(id,p1);x.rc=await lgRcHash(x,rc);A.on=1;A.u=Date.now();dirty();
  LG.cur=x;LG.keep=false;$('lgIsBody').innerHTML=`<div class="lgkv"><span>ID</span><b class="mono">${esc(x.lid)}</b></div><div class="lgkv"><span>이름 · 부서</span><b>${lgMeLabel(x)}</b></div><div class="lgkv"><span>권한</span><b>관리자</b></div><div class="lgkv"><span>복구 코드</span><b class="mono">${rc}</b></div>`;
  LG.issued=`SkyDesk 관리자 계정\nID: ${x.lid}\n복구 코드: ${rc}`;lgShow('issued');}
/* 로그인 */
async function lgLogin(){const id=$('lgId').value.trim(),pw=$('lgPw').value;
  if(Date.now()<LG.until)return lgMsg(`잠시 후 다시 시도해 주세요(${Math.ceil((LG.until-Date.now())/1000)}초).`);
  if(!id)return lgMsg('ID를 입력해 주세요.');
  const x=lgFind(id),bad=()=>{if(typeof audLog==='function')audLog('fail',x||{nm:id},'로그인 실패'+(LG.fail+1>=5?' · 30초 잠금':''));LG.fail++;$('lgPw').value='';if(LG.fail>=5){LG.fail=0;LG.until=Date.now()+30000;return lgMsg('5회 연속으로 맞지 않아 30초 동안 로그인할 수 없습니다.');}lgMsg('ID 또는 비밀번호가 맞지 않습니다.');};
  if(!x)return bad();if(x.pin&&await pinHash(x.id,pw)!==x.pin){   /* 같은 로그인 ID가 둘 이상(다른 기기 · 탭 자료가 합쳐진 경우)이면 비밀번호가 맞는 쪽으로 */
    const K=String(id).trim().toUpperCase(),C=lgUsers().filter(y=>y!==x&&(y.lid||'').toUpperCase()===K);let hit=null;for(const y of C)if(y.pin&&await pinHash(y.id,pw)===y.pin){hit=y;break;}if(!hit)return bad();return lgAfterPw(hit,id,pw);}
  return lgAfterPw(x,id,pw);}
function lgAfterPw(x,id,pw){
  LG.fail=0;$('lgPw').value='';LG.keep=$('lgKeep').checked;try{if(!(x.id===LG_MAKER&&!x.glid))gAutoLogin(x.glid||x.lid||id,pw,LG.keep);}catch(e){}   /* 3.44.4(S44-07): 연결 ID 없는 메이커는 자동 서버 로그인 안 함(시연판) */   /* 3.39.0 Garrula: 같은 비밀번호면 함께 로그인 · 3.44.2: Garrula ID(glid)가 있으면 그 ID로 */
  if(!x.pin||x.tmp){LG.cur=x;return lgShow('change');}
  lgEnter(x,LG.keep);}
/* 첫 로그인 · 비밀번호 정하기 */
async function lgChange(){const x=LG.cur;if(!x)return lgShow('login');const p1=$('lgChP1').value,p2=$('lgChP2').value;
  if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  const h=await pinHash(x.id,p1);if(x.pin&&h===x.pin)return lgMsg('임시 비밀번호와 다른 비밀번호로 지정해 주세요.');
  if(typeof audLog==='function')audLog('pw',x,'비밀번호 설정 · 변경');x.pin=h;delete x.tmp;x.u=Date.now();$('lgChP1').value='';$('lgChP2').value='';dirty();saveNow();lgEnter(x,LG.keep);}
/* 비밀번호 재설정(관리자 복구 코드) */
async function lgForgot(){const x=lgFind($('lgFgId').value),rc=$('lgFgRc').value,p1=$('lgFgP1').value,p2=$('lgFgP2').value;
  if(!x||x.role!=='A'||!x.rc||await lgRcHash(x,rc)!==x.rc)return lgMsg('ID 또는 복구 코드가 맞지 않습니다. 일반 사용자는 관리자에게 비밀번호 초기화를 요청하세요.');
  if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  if(typeof audLog==='function')audLog('recover',x,'복구 코드로 비밀번호 재설정');x.pin=await pinHash(x.id,p1);delete x.tmp;x.u=Date.now();dirty();saveNow();['lgFgRc','lgFgP1','lgFgP2'].forEach(k=>$(k).value='');$('lgId').value=x.lid||x.nm;lgShow('login');lgMsg('비밀번호를 다시 정했습니다. 새 비밀번호로 로그인하세요.',1);}
/* 계정 받기: 팀 공유 폴더(읽기만) · 계정 파일 */
async function lgFromHub(fromTeam){try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'twhub'});let n=0;
    for await(const f of h.values()){if(f.kind==='file'&&/^_관리.*\.json$/.test(f.name)){try{const j=JSON.parse(await (await f.getFile()).text());n+=mergeAdm(j.adm||j);}catch(e){}}}
    LG.hub=h;try{await Store.set('hubH',h);}catch(e){}if(n)dirty();
    if(lgHasAcc()){if(fromTeam){$('team').hidden=true;}lgShow('login',`팀 공유 폴더에서 계정 ${lgUsers().length}개를 받았습니다. 발급받은 ID로 로그인하세요.`,1);}
    else{LG.hub=null;const t='이 폴더에서 계정 정보를 찾지 못했습니다. 팀 공유 폴더는 계정으로 함께 씁니다. 관리자는 먼저 「사용자 · 권한」에서 본인을 등록해 관리자 ID를 발급받으세요.';if(fromTeam)teamUI(t,1);else lgMsg(t);}
  }catch(e){if(e&&e.name!=='AbortError'){const t='폴더를 열지 못했습니다. 쓰기 권한이 있는 폴더인지 확인해 주세요.';if(fromTeam)teamUI(t,1);else lgMsg(t);}}}
function lgFromFile(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(j.type!=='skydesk-accounts'||!j.adm)throw 0;const n=mergeAdm(j.adm);if(n)dirty();
    if(lgHasAcc()){lgShow('login');lgMsg(`계정 파일에서 계정 ${lgUsers().length}개를 받았습니다. 발급받은 ID로 로그인하세요.`,1);}else lgMsg('파일에 사용할 수 있는 계정이 없습니다.');}catch(e){lgMsg('SkyDesk 계정 파일(.json)이 아닙니다.');}};r.readAsText(f);}
function lgExport(){const A=DB.adm,o={type:'skydesk-accounts',ver:1,at:Date.now(),by:u().me||'',adm:{on:A.on,u:A.u,users:A.users,gp:A.gp}};
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=`SkyDesk_계정_${today()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);return true;}catch(e){return false;}}
/* 내 계정 탭 */
function renderAcct(){const x=AUTH.ok?meUser():null;if(!x){$('acInfo').innerHTML='<div class="msg">로그인하지 않았습니다.</div>';return;}
  $('acInfo').innerHTML=`<div class="lgkv"><span>ID</span><b class="mono">${esc(x.lid||'–')}</b></div><div class="lgkv"><span>이름</span><b>${esc(x.nm)}</b></div><div class="lgkv"><span>부서</span><b>${esc(x.dept||'–')}</b></div><div class="lgkv"><span>권한</span><b>${ROLE[x.role]}</b></div><div class="lgkv"><span>담당 공항</span><b>${x.role==='E'?esc(x.stn||'전체'):'전체'}</b></div><div class="lgkv"><span>매출</span><b>${x.role==='A'||x.rev?'보기 · 입력':'보이지 않음'}</b></div><div class="lgkv"><span>로그인 유지</span><b>${lgKept()?'이 기기에서 유지':'창을 닫으면 로그아웃'}</b></div>`;
  $('acRcF').hidden=x.role!=='A';const gi=$('acGlid');if(gi&&document.activeElement!==gi)gi.value=x.glid||'';const gm=$('acGMsg');if(gm)gm.textContent=typeof GS!=='undefined'&&GS.on&&GS.me?`Garrula 로그인됨 · ${GS.me.nm}(${GS.me.lid||''})`:'Garrula 서버에는 아직 로그인하지 않았습니다.';
  const rf=$('acGRF');if(rf){const on=typeof GS!=='undefined'&&GS.cfg&&GS.cfg.on;rf.hidden=x.role!=='A'||!on;const ri=$('acGRid');if(ri&&!ri.value&&document.activeElement!==ri)ri.value=x.glid||(x.id===LG_MAKER?'':x.lid||'');const rm=$('acGRMsg');if(rm&&!rm.dataset.k)rm.textContent=on&&!GS.cfg.rec?'서버에 복구 열쇠가 아직 없습니다 — Cloudflare에 G_RECOVERY(16자 이상)를 넣은 뒤 다시 배포해야 쓸 수 있습니다.':'';}}
/* 3.44.2: Garrula 연결 — 계정마다 Garrula 서버 ID(glid). SkyDesk 로그인 때 glid(없으면 SkyDesk ID)와 같은 비밀번호로 Garrula에도 로그인 */
function acGSave(){const x=meUser();if(!x)return;const v=$('acGlid').value.trim();if(v&&!/^[A-Za-z0-9._-]{1,30}$/.test(v)){$('acGMsg').textContent='Garrula ID는 영문 · 숫자 · . _ - 만 씁니다.';return;}x.glid=v;delete x.auto;x.ed=1;x.u=Date.now();dirty();saveNow();$('acGMsg').textContent=v?`저장했습니다 — 다음 SkyDesk 로그인부터 ${v}(같은 비밀번호)로 Garrula에도 함께 로그인합니다.`:'지웠습니다 — SkyDesk ID로 Garrula 로그인을 시도합니다.';}
/* 3.44.3: Garrula 관리자 복구(메이커 · 관리자) — 서버 /api/g/recover. 성공하면 그 ID로 Garrula 로그인, 내 계정에 Garrula ID가 없으면 연결해 둠 */
async function acGRec(){const x=meUser(),m=$('acGRMsg');if(!x||x.role!=='A'||POP)return;m.dataset.k='1';
  if(typeof GS==='undefined'||!GS.cfg||!GS.cfg.on){m.textContent='Garrula 서버에 연결되지 않았습니다.';return;}
  const key=$('acGRk').value,lid=$('acGRid').value.trim(),p1=$('acGRp1').value,p2=$('acGRp2').value;
  if(!key||!lid||!p1){m.textContent='복구 열쇠 · 관리자 ID · 새 비밀번호를 입력해 주세요.';return;}
  if(!/^[A-Za-z0-9._-]{1,30}$/.test(lid)){m.textContent='관리자 ID는 영문 · 숫자 · . _ - 만 씁니다.';return;}
  if(p1!==p2){m.textContent='새 비밀번호 확인이 맞지 않습니다.';return;}
  const b=$('acGRb');b.disabled=true;m.textContent='처리하는 중입니다…';const r=await gApi('POST','recover',{key,lid,pw:p1});b.disabled=false;
  if(!r.ok){m.textContent=r.err||'복구하지 못했습니다.';return;}
  ['acGRk','acGRp1','acGRp2'].forEach(i=>{$(i).value='';});
  if(!x.glid&&String(x.lid||'').toLowerCase()!==r.lid.toLowerCase()){x.glid=r.lid;delete x.auto;x.ed=1;x.u=Date.now();dirty();saveNow();const gi=$('acGlid');if(gi)gi.value=r.lid;}
  GS.local=0;GS.mkAuto=0;GS.mkBack=1;if(GS.on)await gLogout();GS.me=null;await gAutoLogin(r.lid,p1,false);
  m.textContent=`복구했습니다 — ${r.nm}(${r.lid})${r.made?'을(를) 관리자로 새로 만들었고':'은(는) 관리자이며'}, ${GS.on?'새 비밀번호로 Garrula에 로그인했습니다':'Garrula 화면에서 새 비밀번호로 로그인하세요'}. SkyDesk 비밀번호를 같게 해 두면 다음부터 함께 로그인됩니다.`;
  const gm=$('acGMsg');if(gm)gm.textContent=GS.on&&GS.me?`Garrula 로그인됨 · ${GS.me.nm}(${GS.me.lid||''})`:'Garrula 서버에는 아직 로그인하지 않았습니다.';try{gCfgInfo();msgBadge();}catch(e){}}
function acGNow(){const x=meUser();if(typeof GS!=='undefined'){GS.local=0;GS.mkAuto=0;GS.mkBack=1;}go('msg');setTimeout(()=>{const i=$('gLid');if(i&&x&&(x.glid||x.lid))i.value=x.glid||x.lid;const p=$('gPw');if(p)p.focus();},300);}
async function acPwChange(){const x=meUser(),m=$('acMsg');if(!x)return;const p0=$('acP0').value,p1=$('acP1').value,p2=$('acP2').value;
  if(x.pin&&await pinHash(x.id,p0)!==x.pin){m.textContent='현재 비밀번호가 맞지 않습니다.';return;}if(p1.length<8){m.textContent='새 비밀번호는 8자 이상으로 지정해 주세요.';return;}if(p1!==p2){m.textContent='새 비밀번호 확인이 일치하지 않습니다.';return;}
  x.pin=await pinHash(x.id,p1);delete x.tmp;delete x.auto;x.ed=1;x.u=Date.now();u().pin=x.pin;lgSessSet(x,lgKept());if(typeof audLog==='function')audLog('pw',x,'비밀번호 변경(본인)');['acP0','acP1','acP2'].forEach(k=>$(k).value='');dirty();saveNow();m.textContent='비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 씁니다.';}
async function acRcNew(){const x=meUser();if(!x||x.role!=='A')return;const rc=lgGenRc();x.rc=await lgRcHash(x,rc);x.u=Date.now();dirty();saveNow();$('acRcMsg').innerHTML=`새 복구 코드: <b class="mono">${rc}</b> — 이 화면을 닫으면 다시 볼 수 없습니다. 따로 적어 두세요. <button class="btn sm" id="acRcCp">복사</button>`;
  $('acRcCp').onclick=()=>clip(`SkyDesk 관리자 복구 코드\nID: ${x.lid}\n복구 코드: ${rc}`).then(()=>{$('acRcCp').textContent='복사됨';}).catch(()=>{});}
function lgWire(){if(LG.wired)return;LG.wired=1;
  const ent=(ids,fn)=>ids.forEach(k=>$(k).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fn();}}));
  $('lgSuGo').addEventListener('click',lgSetup);ent(['lgSuNm','lgSuDept','lgSuP1','lgSuP2'],lgSetup);
  $('lgGo').addEventListener('click',lgLogin);ent(['lgId','lgPw'],lgLogin);
  $('lgChGo').addEventListener('click',lgChange);ent(['lgChP1','lgChP2'],lgChange);$('lgChBack').addEventListener('click',()=>{LG.cur=null;lgShow('login');});
  $('lgFgGo').addEventListener('click',lgForgot);ent(['lgFgId','lgFgRc','lgFgP1','lgFgP2'],lgForgot);$('lgFgBack').addEventListener('click',()=>lgShow('login'));
  $('lgForgotL').addEventListener('click',()=>{$('lgFgId').value=$('lgId').value;lgShow('forgot');});
  $('lgIsGo').addEventListener('click',()=>{if(LG.cur)lgEnter(LG.cur,false);});
  $('lgIsCp').addEventListener('click',()=>clip(LG.issued||'').then(()=>{$('lgIsCp').textContent='복사됨';}).catch(()=>{}));
  document.querySelectorAll('.lghub').forEach(b=>b.addEventListener('click',()=>lgFromHub(false)));
  document.querySelectorAll('.lgfile').forEach(i=>i.addEventListener('change',()=>{lgFromFile(i.files[0]);i.value='';}));
  $('lgPwEye').addEventListener('click',()=>{const p=$('lgPw');p.type=p.type==='password'?'text':'password';$('lgPwEye').textContent=p.type==='password'?'보기':'숨김';});
  /* 3.37.3: 이름 단추 → 메뉴(내 계정 · 로그아웃) */
  const mm=$('meMenu'),mb=$('meBtn'),mClose=()=>{mm.hidden=true;mb.setAttribute('aria-expanded','false');};
  mb.addEventListener('click',e=>{e.stopPropagation();if(!mm.hidden){mClose();return;}const x=meUser();$('meHd').innerHTML=x?`<b>${esc(x.nm)}</b><span>ID ${esc(x.lid||'')} · ${ROLE[x.role]||''}${x.dept?' · '+esc(x.dept):''}</span>`:'';mm.hidden=false;{const B=mb.getBoundingClientRect(),W=document.documentElement.clientWidth;mm.style.top=Math.round(B.bottom+6)+'px';mm.style.right=Math.max(8,Math.min(Math.round(W-B.right),W-mm.offsetWidth-8))+'px';}/* 화면 밖으로 나가지 않게 */mb.setAttribute('aria-expanded','true');$('meAcct').focus();});
  $('meAcct').addEventListener('click',()=>{mClose();openTeam('acct');});$('meOut').addEventListener('click',()=>{mClose();lgLogout();});
  document.addEventListener('click',e=>{if(!mm.hidden&&!mm.contains(e.target))mClose();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mm.hidden){mClose();mb.focus();}});window.addEventListener('resize',()=>{if(!mm.hidden)mClose();});window.addEventListener('scroll',()=>{if(!mm.hidden)mClose();},{passive:true});
  $('acOut').addEventListener('click',lgLogout);$('acPw').addEventListener('click',acPwChange);$('acRc').addEventListener('click',acRcNew);$('acGSave').addEventListener('click',acGSave);$('acGNow').addEventListener('click',acGNow);$('acGRb').addEventListener('click',acGRec);
}
/* 3.36.0: 기본 계정 「메이커」(관리자, ID 1) — 없으면 만들고 로그인 화면을 항상 띄움. 처음 비밀번호는 1(바꾸면 바꾼 값 유지 · 지운 계정은 다시 만들지 않음)
   서버 없는 화면 잠금이라 실제 보안 장치는 아님 */
const LG_MAKER='MAKER';
async function lgMakerEnsure(){if(!LG_MKDEF)LG_MKDEF=await pinHash(LG_MAKER,'1');const A=DB.adm=DB.adm||{on:0,u:0,users:{}};A.users=A.users||{};const o=A.users[LG_MAKER];
  if(o){if(!o.auto&&o.u>1&&admAutoLike(o)){o.u=1;o.auto=1;dirty();}const k=Object.keys(A.users);if(A.gp==null&&(A.u||0)>1&&k.every(i=>admAutoLike(A.users[i]))){A.u=1;dirty();}return false;}   /* 3.37.4(S29-03): 3.37.0이 만든 계정 사용 시각도 함께 1로(gp를 직접 저장했으면 유지) */   // 3.37.1: 3.37.0이 만든 손대지 않은 기본 계정도 시각 1로
  const x=A.users[LG_MAKER]={id:LG_MAKER,lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'',u:1,auto:1};x.pin=await pinHash(LG_MAKER,'1');if(!A.on){A.on=1;A.u=Math.max(A.u||0,1);}dirty();return true;}   // 3.37.1: 자동 생성분은 시각 1 — 공유 · 계정 파일의 실제 변경(비밀번호 · 삭제)이 항상 이김
function authStart(){lgWire();
  if(window.__SD_NOLOGIN__===true){AUTH.test=true;lgHide();pinHash(LG_MAKER,'1').then(h=>{LG_MKDEF=h;}).catch(()=>{});return;}   // 자동 시험용(브라우저 시작 전에 주입할 때만)
  lgMakerEnsure().catch(()=>{}).then(authGo);}
function authGo(){
  if(!lgHasAcc()){lgHide();return;}   // 계정이 없으면(기본 계정을 지운 경우 등) 로그인 없이 바로 시작
  const s=lgSessGet(),x=s&&DB.adm.users[s.i];
  if(x&&!x.del&&x.pin&&!x.tmp&&s.h===x.pin)return lgEnter(x,lgKept(),true);
  lgShow('login');}
