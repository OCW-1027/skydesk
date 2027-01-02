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
function lgSessSet(x,keep){if(TABOFF)return;   // 3.44.8(S46-02): 잠긴 탭은 공용 로그인 정보를 변경하지 않음
  const v=JSON.stringify({i:x.id,h:x.pin});try{sessionStorage.setItem('sdAuth',v);if(keep)localStorage.setItem('sdAuth',v);else localStorage.removeItem('sdAuth');}catch(e){}}
function lgSessClear(){if(TABOFF)return;try{sessionStorage.removeItem('sdAuth');localStorage.removeItem('sdAuth');}catch(e){}}
const lgKept=()=>{try{return !!localStorage.getItem('sdAuth');}catch(e){return false;}};
function lgFind(id){const k=String(id||'').trim();if(!k)return null;const K=k.toUpperCase(),xs=lgUsers();return xs.find(x=>(x.lid||'').toUpperCase()===K)||xs.find(x=>x.nm===k)||null;}
function lgMeLabel(x){return x?esc(x.nm)+(x.dept?` <small>· ${esc(SDL.lang==='en'&&typeof I18N_DEPT!=='undefined'&&I18N_DEPT[x.dept]||x.dept)}</small>`:''):'';}
/* 3.150.0 회사 통합 로그인: 서버가 로그인 화면으로 돌려보낸 결과(?sso=…)를 한 번 읽고 주소에서 지움 */
const LG_SSO=(()=>{try{const q=new URLSearchParams(location.search),v=q.get('sso')||'';if(q.has('sso')){q.delete('sso');const s=q.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}return /^[a-z0-9]{1,8}$/.test(v)?v:'';}catch(e){return '';}})();
const LG_SSOM={cancel:'로그인이 취소되었습니다.',retry:'로그인 시간이 지났거나 이미 처리되었습니다. 다시 로그인해 주세요.',wait:'회사 계정은 확인했지만, 아직 이 사이트의 직원 계정과 연결되지 않았습니다. 관리자에게 연결을 요청해 주세요.',multi:'같은 전자우편을 사용하는 직원 계정이 여러 개라 연결하지 못했습니다. 관리자에게 문의해 주세요.',limit:'로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.',full:'회사 계정은 확인했지만, 지금은 연결 요청을 접수할 수 없습니다. 관리자에게 문의해 주세요.',err:'회사 계정으로 로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.'};
/* 화면 전환 */
function lgShow(v,msg,ok){LG.view=v;const L=$('login');L.hidden=false;L.classList.remove('lgpre');L.removeAttribute('aria-busy');{const im=L.querySelector('.lgimg');if(im&&im.dataset.src&&!im.getAttribute('src'))im.src=im.dataset.src;}document.body.classList.add('lgon');
  for(const k of ['wait','setup','login','change','forgot','issued','sso2'])$('lg_'+k).hidden=k!==v;
  const m=$('lg_'+v).querySelector('.lgmsg');if(m){m.textContent=msg||'';m.classList.toggle('ok',!!ok);}
  if(v==='login'){$('lgId').value=$('lgId').value||'';$('lgKeep').checked=lgKept();$('lgN').textContent=i18nMsgL(`등록 계정 ${lgUsers().length}개`);}
  if(v==='change'&&LG.cur){$('lgChWho').innerHTML=`${esc(LG.cur.lid||'')} · ${lgMeLabel(LG.cur)}`;$('lgChWhy').textContent=LG.cur.pin?'관리자가 발급한 임시 비밀번호입니다. 사용할 새 비밀번호를 지정해 주세요.':'아직 비밀번호가 없는 계정입니다. 사용할 비밀번호를 지정해 주세요.';}
  document.querySelectorAll('.lghub').forEach(b=>b.hidden=!canDir());try{lgSrvUi(v);}catch(e){}
  setTimeout(()=>{const f=$('lg_'+v).querySelector('input:not([type=checkbox]):not([type=file])');const a=document.activeElement,typing=a&&a!==f&&a.tagName==='INPUT'&&$('lg_'+v).contains(a);if(f&&!typing&&!('ontouchstart' in window))f.focus();},50);}   /* 3.151.0 · 3.155.1: 이미 다른 칸을 누른 상태면 커서를 옮기지 않음(아직 비어 있어도) */
function lgHide(){if(!window.SD_DEMO)try{localStorage.removeItem('sdGateV');}catch(e){}   /* 직원으로 로그인한 기기는 시연으로 시작하지 않음 */
  const L=$('login');L.hidden=true;L.classList.remove('lgpre');L.removeAttribute('aria-busy');document.body.classList.remove('lgon');}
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
function lgLogout(){if(TABOFF)return;if(typeof psNudgeHide==='function')psNudgeHide();if(typeof psOffHere==='function')psOffHere().catch(()=>{});try{gLogout();}catch(e){}{const mm=$('meMenu');if(mm)mm.hidden=true;}if(typeof audLog==='function')audLog('logout',(()=>{try{return meUser();}catch(e){return null;}})()||{nm:u().me||''},'로그아웃');lgSessClear();if(!POP&&!TABOFF)try{POPBC&&POPBC.postMessage({t:'logout'});}catch(e){}AUTH.ok=false;AUTH.srv=0;LG.old='';u().pin='';u().uid='';LG.cur=null;dirty();
  ['team','dash','entry','help','gdlg'].forEach(id=>{const e=$(id);if(e)e.hidden=true;});document.body.classList.remove('modal');meBtnSet();try{pgGuard();}catch(e){}
  $('lgId').value='';try{ntcBar();}catch(e){}lgShow('login','로그아웃했습니다.',1);}
/* 처음 설정: 관리자 계정 */
async function lgSetup(){const nm=$('lgSuNm').value.trim(),dept=$('lgSuDept').value.trim(),p1=$('lgSuP1').value,p2=$('lgSuP2').value;
  if(!nm)return lgMsg('이름을 입력해 주세요.');if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  if(lgSrv())return lgSetupSrv(nm,dept,p1);
  const A=DB.adm=DB.adm||{on:0,u:0,users:{}};A.users=A.users||{};
  const ex=Object.values(A.users).find(x=>!x.del&&x.nm===nm);const id=ex?ex.id:lgNewId(),rc=lgGenRc();
  const x=A.users[id]=Object.assign(ex||{},{id,lid:(ex&&ex.lid)||lgNextLid(),nm,dept,role:'A',stn:'',rev:1,pin:'',u:Date.now()});delete x.tmp;delete x.del;delete x.pg;
  x.pin=await pinHash(id,p1);x.rc=await lgRcHash(x,rc);A.on=1;A.u=Date.now();dirty();
  LG.cur=x;LG.keep=false;$('lgIsBody').innerHTML=`<div class="lgkv"><span>ID</span><b class="mono">${esc(x.lid)}</b></div><div class="lgkv"><span>이름 · 부서</span><b>${lgMeLabel(x)}</b></div><div class="lgkv"><span>권한</span><b>관리자</b></div><div class="lgkv"><span>복구 코드</span><b class="mono">${rc}</b></div>`;
  LG.issued=`Liberaura 관리자 계정\nID: ${x.lid}\n복구 코드: ${rc}`;lgShow('issued');}
/* 로그인 */
async function lgLogin(){if($('lgGo').disabled||LG.submitting)return;
  LG.submitting=1;try{return await lgSubmitLogin();}finally{LG.submitting=0;}}
async function lgSubmitLogin(){const id=$('lgId').value.trim(),tfOn=!!(LG.tfPw&&$('lgTfW')&&!$('lgTfW').hidden&&LG.tfId===id),pw=$('lgPw').value||(tfOn?LG.tfPw:'');if(!tfOn&&$('lgTfW')&&!$('lgTfW').hidden){$('lgTfW').hidden=true;LG.tfPw='';}   /* 3.91.0 2단계 인증: 코드 입력 단계에서는 앞에서 넣은 비밀번호를 그대로 사용(메모리에만) */
  if(Date.now()<LG.until)return lgMsg(`잠시 후 다시 시도해 주세요(${Math.ceil((LG.until-Date.now())/1000)}초).`);
  if(!id)return lgMsg('ID를 입력해 주세요.');
  if(lgSrv())return lgLoginSrv(id,pw);
  const x=lgFind(id),bad=()=>{if(typeof audLog==='function')audLog('fail',x||{nm:id},'로그인 실패'+(LG.fail+1>=5?' · 30초 잠금':''));LG.fail++;$('lgPw').value='';if(LG.fail>=5){LG.fail=0;LG.until=Date.now()+30000;return lgMsg('5회 연속 일치하지 않아 30초 동안 로그인할 수 없습니다.');}lgMsg('ID 또는 비밀번호가 일치하지 않습니다.');};
  if(!x)return bad();if(x.srv){$('lgPw').value='';return lgMsg('서버 계정입니다. 서버에 연결된 사이트(인터넷 주소)에서 로그인해 주세요. 이 파일판에서는 사용할 수 없습니다.');}   /* 3.50.0: 서버 계정의 사본은 비밀번호가 없음 — 여기서 새로 정하지 못하게 */
  if(x.pin&&await pinHash(x.id,pw)!==x.pin){   /* 같은 로그인 ID가 둘 이상(다른 기기 · 탭 자료가 합쳐진 경우)이면 비밀번호가 맞는 쪽으로 */
    const K=String(id).trim().toUpperCase(),C=lgUsers().filter(y=>y!==x&&(y.lid||'').toUpperCase()===K);let hit=null;for(const y of C)if(y.pin&&await pinHash(y.id,pw)===y.pin){hit=y;break;}if(!hit)return bad();return lgAfterPw(hit,id,pw);}
  return lgAfterPw(x,id,pw);}
function lgAfterPw(x,id,pw){
  LG.fail=0;$('lgPw').value='';LG.keep=$('lgKeep').checked;try{if(!(x.id===LG_MAKER&&!x.glid))gAutoLogin(x.glid||x.lid||id,pw,LG.keep);}catch(e){}   /* 3.44.4(S44-07): 연결 ID 없는 메이커는 자동 서버 로그인 안 함(시연판) */   /* 3.39.0 Garrula: 같은 비밀번호면 함께 로그인 · 3.44.2: Garrula ID(glid)가 있으면 그 ID로 */
  if(!x.pin||x.tmp){LG.cur=x;return lgShow('change');}
  lgEnter(x,LG.keep);}
/* 첫 로그인 · 비밀번호 정하기 */
async function lgChange(){const x=LG.cur;if(!x)return lgShow('login');const p1=$('lgChP1').value,p2=$('lgChP2').value;
  if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  if(x.srv)return lgChangeSrv(p1);
  const h=await pinHash(x.id,p1);if(x.pin&&h===x.pin)return lgMsg('임시 비밀번호와 다른 비밀번호로 지정해 주세요.');
  if(typeof audLog==='function')audLog('pw',x,'비밀번호 설정 · 변경');x.pin=h;delete x.tmp;x.u=Date.now();$('lgChP1').value='';$('lgChP2').value='';dirty();saveNow();lgEnter(x,LG.keep);}
/* 비밀번호 재설정(관리자 복구 코드) */
async function lgForgot(){if(lgSrv())return lgForgotSrv();const x=lgFind($('lgFgId').value),rc=$('lgFgRc').value,p1=$('lgFgP1').value,p2=$('lgFgP2').value;
  if(!x||x.role!=='A'||!x.rc||await lgRcHash(x,rc)!==x.rc)return lgMsg('ID 또는 복구 코드가 일치하지 않습니다. 일반 사용자는 관리자에게 비밀번호 초기화를 요청하세요.');
  if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  if(typeof audLog==='function')audLog('recover',x,'복구 코드로 비밀번호 재설정');x.pin=await pinHash(x.id,p1);delete x.tmp;x.u=Date.now();dirty();saveNow();['lgFgRc','lgFgP1','lgFgP2'].forEach(k=>$(k).value='');$('lgId').value=x.lid||x.nm;lgShow('login');lgMsg('비밀번호를 재설정했습니다. 새 비밀번호로 로그인하세요.',1);}
/* 계정 받기: 팀 공유 폴더(읽기만) · 계정 파일 */
async function lgFromHub(fromTeam){try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'twhub'});let n=0;
    for await(const f of h.values()){if(f.kind==='file'&&/^_관리.*\.json$/.test(f.name)){try{const j=JSON.parse(await (await f.getFile()).text());n+=mergeAdm(j.adm||j);}catch(e){}}}
    LG.hub=h;try{await Store.set('hubH',h);}catch(e){}if(n)dirty();
    if(lgHasAcc()){if(fromTeam){$('team').hidden=true;}lgShow('login',`팀 공유 폴더에서 계정 ${lgUsers().length}개를 받았습니다. 발급받은 ID로 로그인하세요.`,1);}
    else{LG.hub=null;const t='이 폴더에서 계정 정보를 찾지 못했습니다. 팀 공유 폴더는 계정으로 함께 사용합니다. 관리자는 먼저 「사용자 · 권한」에서 본인을 등록해 관리자 ID를 발급받으세요.';if(fromTeam)teamUI(t,1);else lgMsg(t);}
  }catch(e){if(e&&e.name!=='AbortError'){const t='폴더를 열지 못했습니다. 쓰기 권한이 있는 폴더인지 확인해 주세요.';if(fromTeam)teamUI(t,1);else lgMsg(t);}}}
function lgFromFile(f){if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(j.type!=='skydesk-accounts'||!j.adm)throw 0;const n=mergeAdm(j.adm);if(n)dirty();
    if(lgHasAcc()){lgShow('login');lgMsg(`계정 파일에서 계정 ${lgUsers().length}개를 받았습니다. 발급받은 ID로 로그인하세요.`,1);}else lgMsg('파일에 사용할 수 있는 계정이 없습니다.');}catch(e){lgMsg('Liberaura 계정 파일(.json)이 아닙니다.');}};r.readAsText(f);}
function lgExport(){const A=DB.adm,o={type:'skydesk-accounts',ver:1,at:Date.now(),by:u().me||'',adm:{on:A.on,u:A.u,users:A.users,gp:A.gp}};
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=dlNm(`Liberaura_계정_${today()}.json`);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);return true;}catch(e){return false;}}
/* 내 계정 탭 */
function renderAcct(){if(typeof psDraw==='function')psDraw();if(typeof tfDraw==='function')tfDraw();if(typeof dvDraw==='function')dvDraw();const x=AUTH.ok?meUser():null;if(!x){$('acInfo').innerHTML='<div class="msg">로그인하지 않았습니다.</div>';return;}
  $('acInfo').innerHTML=`<div class="lgkv"><span>ID</span><b class="mono">${esc(x.lid||'–')}</b></div><div class="lgkv"><span>이름</span><b>${esc(x.nm)}</b></div><div class="lgkv"><span>부서</span><b>${esc(x.dept||'–')}</b></div><div class="lgkv"><span>권한</span><b>${x.srv&&typeof GS!=='undefined'&&GS.me&&GS.me.mk?'메이커(최상위 관리자 — 모든 기능)':ROLE[x.role]}</b></div><div class="lgkv"><span>담당 공항</span><b>${x.role==='E'?esc(x.stn||'전체'):'전체'}</b></div><div class="lgkv"><span>매출</span><b>${x.role==='A'||x.rev?'보기 · 입력':'보이지 않음'}</b></div><div class="lgkv"><span>로그인 유지</span><b>${lgKept()?'이 기기에서 유지':x.srv?'유지 안 함 — 사용을 마치면 로그아웃을 눌러 주세요':'창을 닫으면 로그아웃'}</b></div>`;
  {const sv=lgSrv(),f=$('acGF');if(f)f.hidden=sv;$('acRcF').hidden=sv||x.role!=='A';const pf=$('acPw').closest('.form');if(pf)pf.hidden=sv&&!x.srv;const pn=$('acSrvNote');if(pn){pn.hidden=!sv;pn.textContent=x.srv?'서버 계정입니다 — 어느 기기에서 로그인해도 같은 ID · 비밀번호를 사용합니다. 여기서 변경한 비밀번호는 Garrula(메신저) · 그룹웨어에도 그대로 적용되고, 다른 기기는 로그아웃됩니다.':'이 기기 시연 계정(메이커)입니다. 서버에 저장되지 않으며 다른 사용자와 주고받지 않습니다. 실제 업무는 발급받은 ID로 로그인해 주세요.';}}
  if(!lgSrv())$('acRcF').hidden=x.role!=='A';const gi=$('acGlid');if(gi&&document.activeElement!==gi)gi.value=x.glid||'';const gm=$('acGMsg');if(gm)gm.textContent=typeof GS!=='undefined'&&GS.on&&GS.me?`Garrula 로그인됨 · ${GS.me.nm}(${GS.me.lid||''})`:'Garrula 서버에는 아직 로그인하지 않았습니다.';
  const rf=$('acGRF');if(rf){const on=typeof GS!=='undefined'&&GS.cfg&&GS.cfg.on;rf.hidden=x.role!=='A'||!on;const ri=$('acGRid');if(ri&&!ri.value&&document.activeElement!==ri)ri.value=x.glid||(x.id===LG_MAKER?'':x.lid||'');const rm=$('acGRMsg');if(rm&&!rm.dataset.k)rm.textContent=on&&!GS.cfg.rec?'서버에 복구 키가 아직 없습니다 — Cloudflare에 G_RECOVERY(16자 이상)를 넣은 후 다시 배포해야 사용할 수 있습니다.':'';}}
/* 3.44.2: Garrula 연결 — 계정마다 Garrula 서버 ID(glid). Liberaura 로그인 때 glid(없으면 Liberaura ID)와 같은 비밀번호로 Garrula에도 로그인 */
function acGSave(){const x=meUser();if(!x)return;const v=$('acGlid').value.trim();if(v&&!/^[A-Za-z0-9._-]{1,30}$/.test(v)){$('acGMsg').textContent='Garrula ID는 영문 · 숫자 · . _ - 만 사용합니다.';return;}x.glid=v;delete x.auto;x.ed=1;x.u=Date.now();dirty();saveNow();$('acGMsg').textContent=v?`저장했습니다 — 다음 Liberaura 로그인부터 ${v}(같은 비밀번호)로 Garrula에도 함께 로그인합니다.`:'삭제했습니다 — Liberaura ID로 Garrula 로그인을 시도합니다.';}
/* 3.44.3: Garrula 관리자 복구(메이커 · 관리자) — 서버 /api/g/recover. 성공하면 그 ID로 Garrula 로그인, 내 계정에 Garrula ID가 없으면 연결해 둠 */
async function acGRec(){const x=meUser(),m=$('acGRMsg');if(!x||x.role!=='A'||POP)return;m.dataset.k='1';
  if(typeof GS==='undefined'||!GS.cfg||!GS.cfg.on){m.textContent='Garrula 서버에 연결되지 않았습니다.';return;}
  const key=$('acGRk').value,lid=$('acGRid').value.trim(),p1=$('acGRp1').value,p2=$('acGRp2').value;
  if(!key||!lid||!p1){m.textContent='복구 키 · 관리자 ID · 새 비밀번호를 입력해 주세요.';return;}
  if(!/^[A-Za-z0-9._-]{1,30}$/.test(lid)){m.textContent='관리자 ID는 영문 · 숫자 · . _ - 만 사용합니다.';return;}
  if(p1!==p2){m.textContent='새 비밀번호와 확인 입력이 일치하지 않습니다.';return;}
  const b=$('acGRb');b.disabled=true;m.textContent='처리하는 중입니다…';const r=await gApi('POST','recover',{key,lid,pw:p1});b.disabled=false;
  if(!r.ok){m.textContent=r.err||'복구하지 못했습니다.';return;}
  ['acGRk','acGRp1','acGRp2'].forEach(i=>{$(i).value='';});
  if(!x.glid&&String(x.lid||'').toLowerCase()!==r.lid.toLowerCase()){x.glid=r.lid;delete x.auto;x.ed=1;x.u=Date.now();dirty();saveNow();const gi=$('acGlid');if(gi)gi.value=r.lid;}
  GS.local=0;GS.mkAuto=0;GS.mkBack=1;if(GS.on)await gLogout();GS.me=null;await gAutoLogin(r.lid,p1,false);
  m.textContent=`복구했습니다 — ${r.nm}(${r.lid})${r.made?'계정을 관리자로 새로 등록했고':'계정은 관리자이며'}, ${GS.on?'새 비밀번호로 Garrula에 로그인했습니다':'Garrula 화면에서 새 비밀번호로 로그인하세요'}. Liberaura 비밀번호를 같게 해 두면 다음부터 함께 로그인됩니다.`;
  const gm=$('acGMsg');if(gm)gm.textContent=GS.on&&GS.me?`Garrula 로그인됨 · ${GS.me.nm}(${GS.me.lid||''})`:'Garrula 서버에는 아직 로그인하지 않았습니다.';try{gCfgInfo();msgBadge();}catch(e){}}
function acGNow(){const x=meUser();if(typeof GS!=='undefined'){GS.local=0;GS.mkAuto=0;GS.mkBack=1;}go('msg');setTimeout(()=>{const i=$('gLid');if(i&&x&&(x.glid||x.lid))i.value=x.glid||x.lid;const p=$('gPw');if(p)p.focus();},300);}
async function acPwChange(){const x=meUser(),m=$('acMsg');if(!x)return;const p0=$('acP0').value,p1=$('acP1').value,p2=$('acP2').value;
  if(x.srv){if(p1.length<8){m.textContent='새 비밀번호는 8자 이상으로 지정해 주세요.';return;}if(p1!==p2){m.textContent='새 비밀번호 확인이 일치하지 않습니다.';return;}const r=await gApi('POST','pw',{old:p0,pw:p1});if(!r.ok){m.textContent=r.err||'변경하지 못했습니다.';return;}['acP0','acP1','acP2'].forEach(k=>$(k).value='');if(typeof audLog==='function')audLog('pw',x,'비밀번호 변경(본인 · 서버)');m.textContent='비밀번호를 변경했습니다. 다른 기기는 모두 로그아웃되었습니다.';return;}
  if(x.pin&&await pinHash(x.id,p0)!==x.pin){m.textContent='현재 비밀번호가 일치하지 않습니다.';return;}if(p1.length<8){m.textContent='새 비밀번호는 8자 이상으로 지정해 주세요.';return;}if(p1!==p2){m.textContent='새 비밀번호 확인이 일치하지 않습니다.';return;}
  x.pin=await pinHash(x.id,p1);delete x.tmp;delete x.auto;x.ed=1;x.u=Date.now();u().pin=x.pin;lgSessSet(x,lgKept());if(typeof audLog==='function')audLog('pw',x,'비밀번호 변경(본인)');['acP0','acP1','acP2'].forEach(k=>$(k).value='');dirty();saveNow();m.textContent='비밀번호를 변경했습니다. 다음 로그인부터 새 비밀번호를 사용합니다.';}
async function acRcNew(){const x=meUser();if(!x||x.role!=='A')return;const rc=lgGenRc();x.rc=await lgRcHash(x,rc);x.u=Date.now();dirty();saveNow();$('acRcMsg').innerHTML=`새 복구 코드: <b class="mono">${rc}</b> — 이 화면을 닫으면 다시 볼 수 없습니다. 별도로 기록해 두세요. <button class="btn sm" id="acRcCp">복사</button>`;
  $('acRcCp').onclick=()=>clip(`Liberaura 관리자 복구 코드\nID: ${x.lid}\n복구 코드: ${rc}`).then(()=>{$('acRcCp').textContent='복사됨';}).catch(()=>{});}
function lgWire(){if(LG.wired)return;LG.wired=1;$('lgWaitGo').addEventListener('click',()=>{LG.wopen=1;});
  const ent=(ids,fn)=>ids.forEach(k=>$(k).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fn();}}));
  $('lgSuGo').addEventListener('click',lgSetup);ent(['lgSuNm','lgSuDept','lgSuP1','lgSuP2'],lgSetup);
  const intent=()=>{if(LG.off)LG.manual=true;};
  for(const id of ['lgId','lgPw','lgKeep'])$(id).addEventListener('input',intent);
  for(const id of ['lgGo','lgSso'])$(id).addEventListener('click',intent);
  $('lgGo').addEventListener('click',lgLogin);ent(['lgId','lgPw','lgTf'],lgLogin);
  {const g=$('lgSso');if(g)g.addEventListener('click',()=>{g.disabled=true;lgMsg('회사 계정 로그인 화면으로 이동합니다…',1);location.href='/api/g/sso/start?to='+encodeURIComponent(window.SD_APP==='g'?'/garrula/':'/');});}   /* 3.150.0 */
  $('lgS2Go').addEventListener('click',lgSso2);ent(['lgS2'],lgSso2);$('lgS2X').addEventListener('click',async()=>{try{await gApi('POST','sso/tf/cancel',{});}catch(e){}lgShow('login','로그인이 취소되었습니다.');});
  $('lgChGo').addEventListener('click',lgChange);ent(['lgChP1','lgChP2'],lgChange);$('lgChBack').addEventListener('click',()=>{LG.cur=null;lgShow('login');});
  $('lgCodeGo').addEventListener('click',lgCodeIn);ent(['lgCode'],lgCodeIn);
  $('lgFgGo').addEventListener('click',lgForgot);ent(['lgFgId','lgFgRc','lgFgP1','lgFgP2'],lgForgot);$('lgFgBack').addEventListener('click',()=>lgShow('login'));
  $('lgForgotL').addEventListener('click',()=>{$('lgFgId').value=$('lgId').value;lgShow('forgot');});
  $('lgIsGo').addEventListener('click',()=>{if(LG.cur&&LG.cur.srvMe){const me=LG.cur.srvMe;LG.cur=null;gStart(me);lgEnterSrv(me,false);return;}if(LG.cur)lgEnter(LG.cur,false);});
  {const b=$('lgSuBack');if(b)b.addEventListener('click',()=>lgShow('login'));const f=$('lgSuFirst');if(f)f.addEventListener('click',()=>lgShow('setup'));}
  $('lgIsCp').addEventListener('click',()=>clip(LG.issued||'').then(()=>{$('lgIsCp').textContent='복사됨';}).catch(()=>{}));
  document.querySelectorAll('.lghub').forEach(b=>b.addEventListener('click',()=>lgFromHub(false)));
  document.querySelectorAll('.lgfile').forEach(i=>i.addEventListener('change',()=>{lgFromFile(i.files[0]);i.value='';}));
  $('lgPwEye').addEventListener('click',()=>{const p=$('lgPw');p.type=p.type==='password'?'text':'password';$('lgPwEye').textContent=p.type==='password'?tL('보기','Show'):tL('숨김','Hide');});
  /* 3.37.3: 이름 단추 → 메뉴(내 계정 · 로그아웃) */
  const mm=$('meMenu'),mb=$('meBtn'),mClose=()=>{mm.hidden=true;mb.setAttribute('aria-expanded','false');};
  mb.addEventListener('click',e=>{e.stopPropagation();if(!mm.hidden){mClose();return;}const x=meUser();$('meHd').innerHTML=x?`<b>${esc(x.nm)}</b><span>ID ${esc(x.lid||'')} · ${ROLE[x.role]||''}${x.dept?' · '+esc(x.dept):''}</span>`:'';mm.hidden=false;{const B=mb.getBoundingClientRect(),W=document.documentElement.clientWidth;mm.style.top=Math.round(B.bottom+6)+'px';mm.style.right=Math.max(8,Math.min(Math.round(W-B.right),W-mm.offsetWidth-8))+'px';}/* 화면 밖으로 나가지 않게 */mb.setAttribute('aria-expanded','true');$('meAcct').focus();});
  $('meAcct').addEventListener('click',()=>{mClose();openTeam('acct');});$('meOut').addEventListener('click',()=>{mClose();lgLogout();});
  document.addEventListener('click',e=>{if(!mm.hidden&&!mm.contains(e.target))mClose();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!mm.hidden){mClose();mb.focus();}});window.addEventListener('resize',()=>{if(!mm.hidden)mClose();});window.addEventListener('scroll',()=>{if(!mm.hidden)mClose();},{passive:true});
  $('acOut').addEventListener('click',lgLogout);$('acPw').addEventListener('click',acPwChange);$('acRc').addEventListener('click',acRcNew);$('acGSave').addEventListener('click',acGSave);$('acGNow').addEventListener('click',acGNow);$('acGRb').addEventListener('click',acGRec);
}
/* ═════════ 3.50.0 로그인 하나로 ═════════
   서버(Garrula · D1)가 있는 사이트에서는 계정 · 비밀번호를 서버만 확인한다(POST login → 쿠키 세션). 어느 기기 · 어느 탭에서도 같은 ID · 비밀번호.
   · 로그인하면 서버가 준 내 정보(이름 · 부서 · 권한 · 담당 공항 · 매출 · 사용 화면)를 이 기기의 계정 목록에 「서버 계정 사본」(srv:1, 비밀번호 없음)으로 넣어 기존 권한 코드를 그대로 사용. 사본은 로그인 · 동기화 때마다 서버 값으로 덮음
   · 이 기기에만 있던 옛 계정(같은 ID)은 사용 중지. 옛 계정으로는 서버 사이트에 로그인할 수 없음(파일판 · 서버 없는 화면에서는 종전대로)
   · 예외 하나: 이 기기 시연 계정 「메이커」(ID 1) — 서버에 닿지 않는 시연판으로만 들어감. 관리자가 「사용자 · 권한」에서 끌 수 있음(서버 설정 demo)
   · 서버를 한 번이라도 쓴 주소에서 서버에 닿지 못하면(오프라인) 옛 계정으로 들어가지 못하게 로그인 화면에 머묾 */
const lgSrv=()=>!!(typeof GS!=='undefined'&&GS.cfg&&GS.cfg.on)||!!LG.off;
const lgSrvIn=()=>{try{const x=AUTH.ok&&!AUTH.test&&meUser();return !!(x&&x.srv);}catch(e){return false;}};
function lgMirror(me){const A=DB.adm=DB.adm||{on:0,u:0,users:{}};A.users=A.users||{};const id='G'+me.id,t=Date.now(),role=['A','E','V'].includes(me.role)?me.role:'E';
  const n={id,lid:me.lid||'',nm:me.nm||'',dept:me.dept||'',role,stn:String(me.stn||'').split(/[^A-Za-z]+/).filter(Boolean).join(', ').toUpperCase(),rev:role==='A'||me.rev?1:0,srv:1,pin:''};if(role!=='A'&&me.pg!=null&&me.pg!=='')n.pg=me.pg;
  const o=A.users[id],K=x=>JSON.stringify([x.lid,x.nm,x.dept,x.role,x.stn,x.rev?1:0,x.pg==null?null:x.pg,x.srv?1:0,x.del?1:0,x.pin||'']);let ch=false;
  if(!o||K(o)!==K(n)){A.users[id]=Object.assign(n,{u:t,ed:1});ch=true;}
  for(const k in A.users){const x=A.users[k];if(!x||x.del||x.srv||x.id===LG_MAKER||!x.lid||!n.lid||String(x.lid).toUpperCase()!==n.lid.toUpperCase())continue;   /* 같은 ID의 옛 계정(이 기기 전용)은 서버 계정으로 바뀜 */
    x.del=1;x.u=t;x.ed=1;ch=true;try{audLog('perm',x,'서버 계정으로 전환 — 이 기기의 옛 계정 사용 중지');}catch(e){}}
  if(!A.on){A.on=1;A.u=Math.max(A.u||0,t);ch=true;}if(ch)dirty();return A.users[id];}
function lgEnterSrv(me,keep,silent){const x=lgMirror(me);AUTH.srv=1;LG.off=0;if(typeof GS!=='undefined'){GS.local=0;GS.mkAuto=0;try{gLookApply();gCfgInfo();}catch(e){}}lgEnter(x,keep,silent);}
/* Garrula 화면에서 로그인했을 때: 사이트도 그 계정으로(한 계정) */
function lgSrvAdopt(me,keep){if(AUTH.test||!me)return;const was=AUTH.ok,x=was&&meUser();if(x&&x.id==='G'+me.id)return;lgEnterSrv(me,!!keep,was);if(was)try{noticeMsg(`${me.nm}(${me.lid||''}) 계정으로 로그인했습니다. 사이트 전체가 이 계정으로 변경되었습니다.`);}catch(e){}}
/* 동기화로 내 정보가 바뀌어 오면(관리자가 권한 · 담당 공항 · 사용 화면을 수정) 바로 반영 */
function lgSrvSync(me){if(!me||!lgSrvIn())return;const x=meUser();if(x.id!=='G'+me.id)return;const k=JSON.stringify([x.nm,x.dept,x.role,x.stn,x.rev,x.pg]),y=lgMirror(me);if(JSON.stringify([y.nm,y.dept,y.role,y.stn,y.rev,y.pg])===k)return;u().me=y.nm;meBtnSet();try{fillRev();pgGuard();refresh();}catch(e){}try{noticeMsg('관리자가 내 계정 정보(권한 · 담당 공항 · 사용 화면)를 변경해 화면에 반영했습니다.');}catch(e){}}
/* 서버 로그인이 끝났을 때(다른 기기에서 비밀번호 변경 · 관리자가 초기화 · 기한 만료): 사이트도 잠금 */
function lgSrvLost(msg){if(!lgSrvIn()||TABOFF)return;lgSessClear();AUTH.ok=false;AUTH.srv=0;u().pin='';u().uid='';LG.cur=null;
  ['team','dash','entry','help','gdlg'].forEach(id=>{const e=$(id);if(e)e.hidden=true;});document.body.classList.remove('modal');meBtnSet();try{pgGuard();}catch(e){}$('lgId').value='';try{ntcBar();}catch(e){}lgShow('login',msg||'로그인이 끝났습니다. 다시 로그인해 주세요.');}
/* 로그인 화면의 글 · 칸을 서버 방식에 맞춤 */
function lgSrvUi(v){const sv=lgSrv(),S=(id,fn)=>{const e=$(id);if(e)fn(e);},cfg=typeof GS!=='undefined'&&GS.cfg||{};
  document.querySelectorAll('#login .lgmore,#login .lgsep,#lg_setup .lgrow').forEach(e=>e.hidden=sv);
  S('lgSuIdW',e=>e.hidden=!sv);S('lgSuSeedW',e=>e.hidden=!sv);S('lgSuBack',e=>e.hidden=!sv);S('lgSuFirst',e=>e.hidden=!(sv&&cfg.setup));S('lgCodeW',e=>e.hidden=!/^https?:$/.test(location.protocol)||!!window.SD_APP);S('lgPwEye',e=>e.textContent=$('lgPw').type==='password'?tL('보기','Show'):tL('숨김','Hide'));S('lgSso',e=>{e.hidden=!(sv&&cfg.on&&cfg.ssoBtn&&!window.SD_DEMO);e.disabled=false;});
  S('lgSuP',e=>e.textContent=sv?'이 서버에 등록된 계정이 없습니다. 첫 관리자를 등록하면 이 화면은 다시 표시되지 않습니다. 등록한 ID와 비밀번호는 모든 기기에서 동일합니다.':'이 기기에 등록된 계정이 없습니다. 처음 사용한다면 관리자 계정을 만드세요. ID는 자동으로 발급됩니다.');
  S('lgFgP',e=>e.textContent=sv?LGC.TX[tL('ko','en')].h3p+' '+LGC.TX[tL('ko','en')].h3r:'관리자는 계정을 만들 때 받은 복구 코드로 비밀번호를 재설정할 수 있습니다. 일반 사용자는 관리자에게 비밀번호 초기화를 요청하세요.');
  S('lgFgRcL',e=>e.textContent=sv?'서버 복구 키':'복구 코드');S('lgFgRc',e=>{e.type=sv?'password':'text';e.placeholder=sv?'':'XXXX-XXXX-XXXX';if(sv){e.setAttribute('autocomplete','off');e.setAttribute('autocapitalize','off');}});S('lgIsP',e=>e.hidden=sv);S('lgIsPS',e=>e.hidden=!sv);
  if(v==='change'&&LG.cur&&LG.cur.srv)S('lgChWhy',e=>e.textContent='관리자가 발급한 임시 비밀번호입니다. 사용할 새 비밀번호(8자 이상)를 지정해 주세요.');}
async function lgLoginSrv(id,pw){const mk=DB.adm&&DB.adm.users&&DB.adm.users[LG_MAKER],cfg=typeof GS!=='undefined'&&GS.cfg;
  /* 이 기기 시연 계정(메이커): 서버에 묻지 않고 이 기기에서 확인 — 서버 계정이 아님 */
  /* 3.51.0: 「메이커」(ID 1)에 서버 비밀번호(8자 이상)를 입력하면 서버의 메이커 계정(최상위 관리자 — 모든 기능)으로 로그인. 짧은 시연 비밀번호면 이 기기 시연판 */
  const localMk=!!(mk&&!mk.del&&mk.pin&&String(mk.lid||'').toUpperCase()===id.toUpperCase()&&await pinHash(mk.id,pw)===mk.pin);
  if(localMk&&(pw.length<8||!(cfg&&cfg.on)))return lgDemoIn(mk);
  const r0=await lgLoginSrvCall(id,pw);if(r0!=='fail')return;if(localMk)return lgDemoIn(mk);lgMsg(LG.srvErr||'ID 또는 비밀번호가 일치하지 않습니다.');}
function lgDemoIn(mk){
    if(typeof GS!=='undefined'&&(!GS.boot||GS.cfgNet||LG.off)){$('lgPw').value='';return lgMsg('서버에 연결하지 못했습니다. 인터넷 연결을 확인한 후 다시 시도해 주세요.');}
    const cfg=typeof GS!=='undefined'&&GS.cfg;{$('lgPw').value='';
    let dOff=false;try{dOff=cfg&&cfg.on?cfg.demo===0:localStorage.getItem('sdDemo')==='0';}catch(e){}   /* 서버에 닿지 못할 때는 마지막으로 확인한 설정을 따름(문을 닫아 둔 사이트에서 연결을 끊고 들어가지 못하게) */
    if(dOff)return lgMsg('이 사이트는 시연 계정(메이커)을 사용하지 않습니다. 발급받은 ID로 로그인해 주세요.');
    LG.fail=0;LG.keep=$('lgKeep').checked;if(mk.tmp){LG.cur=mk;return lgShow('change');}return lgEnter(mk,LG.keep);}}
/* 서버 로그인 — 비밀번호가 틀려 거절되면 'fail'(메시지는 LG.srvErr), 그 밖에는 화면 처리까지 하고 'done' */
async function lgLoginSrvCall(id,pw){const cfg=typeof GS!=='undefined'&&GS.cfg;LG.srvErr='';
  const b=$('lgGo');b.disabled=true;lgMsg('확인하는 중입니다…',1);
  try{LG.manual=true; // 사용자가 선택한 계정으로만 진행한다.
    if(!cfg||!cfg.on){GS.boot=0;await gInit(1);}
    if(!GS.cfg||!GS.cfg.on){if(GS.cfgNet){GS.boot=0;gInit();lgLate();}$('lgPw').value='';lgMsg('서버에 연결하지 못했습니다. 인터넷 연결을 확인한 후 다시 시도해 주세요.');return 'done';}
    if(LG.off){LG.off=0;lgSrvUi('login');}
    LG.keep=$('lgKeep').checked;const tfc=$('lgTfW')&&!$('lgTfW').hidden?$('lgTf').value.trim():'',bd={lid:id,pw,keep:LG.keep};if(tfc)bd.code=tfc;const r=await gApi('POST','login',bd);$('lgPw').value='';if($('lgTf'))$('lgTf').value='';
    if(!r.ok&&r.need2fa){LG.tfPw=pw;LG.tfId=id;$('lgTfW').hidden=false;lgMsg(r.err||'인증 앱의 6자리 코드를 입력해 주세요.');setTimeout(()=>{try{$('lgTf').focus();}catch(_){}},30);return 'done';}   /* 3.91.0 */
    LG.tfPw='';if($('lgTfW'))$('lgTfW').hidden=true;
    if(!r.ok){if(r.status===429||r.net){lgMsg(r.err||'잠시 후 다시 시도해 주세요.');return 'done';}LG.srvErr=r.err||'ID 또는 비밀번호가 일치하지 않습니다.';lgMsg('');return 'fail';}
    lgMsg('');GS.local=0;GS.mkAuto=0;GS.msg='';GS.me=r.me;try{localStorage.setItem('sdSrv','1');}catch(e){}
    if(r.me.must_change){LG.cur={srv:1,lid:r.me.lid,nm:r.me.nm,dept:r.me.dept,pin:'tmp'};LG.old=pw;lgShow('change');return 'done';}
    gStart(r.me);lgEnterSrv(r.me,LG.keep);return 'done';
  }finally{b.disabled=false;}}
/* 3.150.0 회사 통합 로그인 뒤 2단계 인증: 코드를 확인한 뒤에야 서버가 세션을 만듦 */
/* 3.211.0 입장 코드(공통 로그인 화면과 같은 칸): 확인되면 시연 화면으로 다시 엶 */
async function lgCodeIn(){const b=$('lgCodeGo'),m=$('lgCodeM'),T=LGC.TX[tL('ko','en')],say=(k,v)=>m.textContent=T[k].replace('{0}',v==null?'':v),c=$('lgCode').value.trim();if(!c)return say('needc');b.disabled=true;say('wait');const r=await gApi('POST','gate/in',{code:c,sys:'works'});b.disabled=false;
  if(r.ok){try{sessionStorage.removeItem('sdVelaX');localStorage.setItem('sdGateV',String(r.exp));}catch(e){}location.reload();return;}say(r.e==='lock'?'lock':T[r.e]?r.e:'net',Math.ceil((r.wait||0)/60));}
async function lgSso2(){const b=$('lgS2Go'),code=$('lgS2').value.trim();if(!code)return lgMsg('인증 앱의 6자리 코드를 입력해 주세요.');b.disabled=true;lgMsg('확인하는 중입니다…',1);
  try{const r=await gApi('POST','sso/tf',{code});$('lgS2').value='';
    if(!r.ok){if(r.gone)return lgShow('login',r.err||'다시 로그인해 주세요.');return lgMsg(r.err||'입력한 인증 코드가 일치하지 않습니다.');}
    lgMsg('');GS.local=0;GS.mkAuto=0;GS.msg='';GS.me=r.me;try{localStorage.setItem('sdSrv','1');}catch(e){}LG.keep=false;gStart(r.me);lgEnterSrv(r.me,false);
  }finally{b.disabled=false;}}
async function lgChangeSrv(p1){const b=$('lgChGo');b.disabled=true;try{const r=await gApi('POST','pw',{old:LG.old||'',pw:p1});if(!r.ok)return lgMsg(r.status===401?'로그인이 끝났습니다. 임시 비밀번호로 다시 로그인해 주세요.':(r.err||'변경하지 못했습니다.'));
    LG.old='';LG.cur=null;$('lgChP1').value='';$('lgChP2').value='';const me=GS.me;if(!me)return lgShow('login','비밀번호를 정했습니다. 새 비밀번호로 로그인해 주세요.',1);me.must_change=0;gStart(me);lgEnterSrv(me,LG.keep);}finally{b.disabled=false;}}
async function lgForgotSrv(){const lid=$('lgFgId').value.trim(),key=$('lgFgRc').value,p1=$('lgFgP1').value,p2=$('lgFgP2').value;
  if(!lid||!key)return lgMsg('관리자 ID와 서버 복구 키를 입력해 주세요. 일반 사용자는 관리자에게 비밀번호 초기화를 요청해 주세요.');if(p1.length<8)return lgMsg('비밀번호는 8자 이상으로 지정해 주세요.');if(p1!==p2)return lgMsg('비밀번호 확인이 일치하지 않습니다.');
  if(!GS.cfg||!GS.cfg.on)return lgMsg('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
  const r=await gApi('POST','recover',{key,lid,pw:p1});['lgFgRc','lgFgP1','lgFgP2'].forEach(k=>$(k).value='');if(!r.ok)return lgMsg(r.err||'다시 정하지 못했습니다.');
  if(GS.cfg)GS.cfg.setup=false;$('lgId').value=r.lid||lid;lgShow('login');lgMsg('비밀번호를 재설정했습니다. 새 비밀번호로 로그인하세요.',1);}
async function lgSetupSrv(nm,dept,p1){const lid=(($('lgSuId')||{}).value||'').trim()||'SD0001';if(!/^[A-Za-z0-9._-]{1,30}$/.test(lid))return lgMsg('ID는 영문 · 숫자 · . _ - 로 30자 이내로 지정해 주세요.');
  if(!GS.cfg||!GS.cfg.on)return lgMsg('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.');
  const b=$('lgSuGo');b.disabled=true;try{const r=await gApi('POST','setup',{lid,nm,dept,pw:p1});if(!r.ok)return lgMsg(r.status===409?'이미 관리자가 있습니다. 「로그인 화면으로」를 눌러 로그인해 주세요.':(r.err||'생성하지 못했습니다.'));
    GS.cfg.setup=false;GS.me=r.me;['lgSuP1','lgSuP2'].forEach(k=>$(k).value='');try{localStorage.setItem('sdSrv','1');}catch(e){}
    if(($('lgSuSeed')||{}).checked)await gApi('POST','admin/seed');
    LG.cur={srvMe:r.me};LG.keep=false;$('lgIsBody').innerHTML=`<div class="lgkv"><span>ID</span><b class="mono">${esc(r.me.lid)}</b></div><div class="lgkv"><span>이름 · 부서</span><b>${lgMeLabel(r.me)}</b></div><div class="lgkv"><span>권한</span><b>관리자</b></div>`;
    LG.issued=`Liberaura Works 관리자 계정\nID: ${r.me.lid}`;lgShow('issued');}finally{b.disabled=false;}}
/* 3.150.4: 연결을 기다리다 로그인 화면을 직접 연 경우 — 답이 오면 이어서 처리(살아 있는 로그인은 그대로 들어가고, 통합 로그인 결과 안내도 표시).
   입력을 시작했거나 로그인하는 중이면 화면을 변경하지 않음. 서버가 켜져 있다고 답한 때만 — 끊김 · 오류 답이면 안내를 그대로 둠 */
function lgManual(){return LG.manual||!!(LG.off&&($('lgId').value||$('lgPw').value));}
async function lgLate(){const n=LG.lateN=(LG.lateN||0)+1;while(n===LG.lateN&&!GS.boot)await new Promise(r=>setTimeout(r,200));
  const cfg=GS.cfg;if(n!==LG.lateN||!GS.boot||!cfg||!cfg.on||!LG.off||$('login').hidden||LG.view!=='login'||$('lgGo').disabled||$('lgSso').disabled)return;
  if(lgManual()){
    LG.off=0;lgSrvUi('login'); // 입력 중인 칸의 초점과 로그인 유지 선택을 보존
    const m=LG_SSO&&!LG.ssoSeen&&LG_SSOM[LG_SSO];LG.ssoSeen=1;return lgMsg(m||'');
  }
  LG.off=0;
  return lgBoot();}
/* 사이트를 열 때: 서버 답을 기다렸다가 — 로그인이 살아 있으면 바로 들어가고, 아니면 로그인(또는 첫 관리자 만들기) 화면 */
async function lgBoot(){const t0=Date.now(),dm=!!window.SD_DEMO;LG.wopen=0;while(typeof GS!=='undefined'&&!GS.boot&&!(dm?Date.now()-t0>90000:LG.wopen)){const d=Date.now()-t0;
    if(!dm&&d>1500){if(LG.view!=='wait'){lgShow('wait');$('lgWaitL').hidden=true;$('lgWaitP').textContent='서버에 연결하고 있습니다. 연결되면 자동으로 이어집니다.';}if(GS.quota&&$('lgWaitP').textContent!==i18nMsgL(GS.quota)){$('lgWaitL').hidden=false;$('lgWaitP').textContent=i18nMsgL(GS.quota);}else if(!GS.quota&&d>8000&&$('lgWaitL').hidden){$('lgWaitL').hidden=false;$('lgWaitP').textContent='연결이 늦어지고 있습니다. 계속 다시 연결하고 있으니 이 화면을 그대로 두셔도 됩니다.';}}
    await new Promise(r=>setTimeout(r,50));}   /* 3.155.1: 답이 올 때까지 「연결하는 중」 — 로그인 화면은 서버가 로그인이 없다고 답했거나 직접 열었을 때만 */
  // cfg만 도착하고 me는 아직 기다리는 경우에도 직접 연 폼의 입력을 우선한다.
  if(typeof GS!=='undefined'&&!GS.boot){
    LG.off=1;lgLate();
    return lgShow('login','서버에 연결하지 못했습니다. 인터넷 연결을 확인한 후 다시 로그인해 주세요.');
  }
  const cfg=typeof GS!=='undefined'&&GS.cfg;
  if(cfg&&cfg.on){try{localStorage.setItem('sdSrv','1');localStorage.setItem('sdDemo',cfg.demo===0?'0':'1');}catch(e){}
    if(GS.me&&!GS.me.must_change)return lgEnterSrv(GS.me,lgKept(),true);
    if(GS.me)return lgShow('login','임시 비밀번호로 다시 로그인한 후 새 비밀번호를 지정해 주세요.');
    if(LG_SSO&&!LG.ssoSeen){LG.ssoSeen=1;if(LG_SSO==='2fa'&&cfg.sso)return lgShow('sso2');if(LG_SSOM[LG_SSO])return lgShow(cfg.setup?'setup':'login',LG_SSOM[LG_SSO]);}   /* 3.150.0 */
    return lgShow(cfg.setup?'setup':'login');}
  if(typeof GS!=='undefined'&&GS.cfgNet){LG.off=1;return lgShow('login','서버에 연결하지 못했습니다. 인터넷 연결을 확인한 후 다시 로그인해 주세요.');}   /* 연결이 안 될 때 옛 계정으로 들어가지 못하게 */
  authGo();}
/* 3.36.0: 기본 계정 「메이커」(관리자, ID 1) — 없으면 만들고 로그인 화면을 항상 띄움. 처음 비밀번호는 1(변경하면 변경한 값 유지 · 지운 계정은 다시 만들지 않음)
   서버 없는 화면 잠금이라 실제 보안 장치는 아님 */
const LG_MAKER='MAKER';
async function lgMakerEnsure(){if(!LG_MKDEF)LG_MKDEF=await pinHash(LG_MAKER,'1');const A=DB.adm=DB.adm||{on:0,u:0,users:{}};A.users=A.users||{};const o=A.users[LG_MAKER];
  if(o){if(!o.auto&&o.u>1&&admAutoLike(o)){o.u=1;o.auto=1;dirty();}const k=Object.keys(A.users);if(A.gp==null&&(A.u||0)>1&&k.every(i=>admAutoLike(A.users[i]))){A.u=1;dirty();}return false;}   /* 3.37.4(S29-03): 3.37.0이 만든 계정 사용 시각도 함께 1로(gp를 직접 저장했으면 유지) */   // 3.37.1: 3.37.0이 만든 손대지 않은 기본 계정도 시각 1로
  const x=A.users[LG_MAKER]={id:LG_MAKER,lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'',u:1,auto:1};x.pin=await pinHash(LG_MAKER,'1');if(!A.on){A.on=1;A.u=Math.max(A.u||0,1);}dirty();return true;}   // 3.37.1: 자동 생성분은 시각 1 — 공유 · 계정 파일의 실제 변경(비밀번호 · 삭제)이 항상 이김
function authStart(){lgWire();
  if(window.__SD_NOLOGIN__===true){AUTH.test=true;lgHide();pinHash(LG_MAKER,'1').then(h=>{LG_MKDEF=h;}).catch(()=>{});return;}   // 자동 시험용(브라우저 시작 전에 주입할 때만)
  lgMakerEnsure().catch(()=>{}).then(()=>/^https?:$/.test(location.protocol)?lgBoot():authGo());}
function authGo(){
  if(!lgHasAcc()){lgHide();return;}   // 계정이 없으면(기본 계정을 지운 경우 등) 로그인 없이 바로 시작
  const s=lgSessGet(),x=s&&DB.adm.users[s.i];
  if(x&&!x.del&&x.pin&&!x.tmp&&s.h===x.pin)return lgEnter(x,lgKept(),true);
  lgShow('login');}
/* ── 3.91.0 E8-② 2단계 인증(내 계정) — 인증 앱(Google Authenticator · Microsoft Authenticator 등)의 6자리 코드. 관리자 · 메이커 · 급여 책임자는 켜 두기를 권함 ── */
const TF={d:null,sec:'',uri:'',rc:null,msg:'',step:''};
async function tfDraw(){const f=$('acTfa'),box=$('tfBox');if(!f||!box)return;const on=typeof gSrv==='function'&&gSrv()&&typeof GS!=='undefined'&&GS.on;f.hidden=!on;if(!on)return;
  if(!TF.d){const r=await gApi('GET','tfa');TF.d=r.ok?r:{on:0,rc:0,need:0};}const D=TF.d,grp=s=>s.replace(/(.{4})/g,'$1 ').trim();
  let h='';
  if(TF.rc)h=`<div class="tfrc"><b>복구 코드 — 지금 한 번만 보입니다</b><p class="msg">휴대폰을 잃었을 때 인증 코드 대신 한 번씩 사용할 수 있습니다. 종이에 기록하거나 암호 관리자에 보관하세요. 이 화면을 닫으면 다시 볼 수 없습니다.</p><div class="tfcodes mono">${TF.rc.map(c=>`<span>${esc(c)}</span>`).join('')}</div><button class="btn sm" data-tf="rccopy">복사</button> <button class="btn sm pri" data-tf="rcok">기록했습니다</button></div>`;
  else if(D.on)h=`<p><span class="okc">켜져 있음</span> · 남은 복구 코드 ${D.rc}개${D.rc<=2?' <span class="ngc">— 재발급해 주세요</span>':''}</p><p class="msg">로그인할 때 비밀번호에 이어 인증 앱의 6자리 코드를 입력합니다.</p>
    <div class="tfrow"><input type="password" id="tfPw" placeholder="비밀번호" autocomplete="current-password"><input id="tfCode" inputmode="numeric" placeholder="인증 코드" maxlength="12" autocomplete="one-time-code"><button class="btn" data-tf="rcnew">복구 코드 재발급</button><button class="btn" data-tf="off">끄기</button></div>`;
  else if(TF.sec)h=`<ol class="tfsteps"><li>휴대폰 인증 앱(Google Authenticator · Microsoft Authenticator 등)에서 「설정 키 입력」을 선택하고 아래 키를 입력합니다(계정 이름은 Liberaura Works, 시간 기준).<div class="tfkey mono">${esc(grp(TF.sec))}</div><button class="btn sm" data-tf="copy">키 복사</button> <a class="btn sm" href="${esc(TF.uri)}">휴대폰에서 인증 앱으로 열기</a></li><li>앱에 표시된 6자리 코드를 입력하고 「켜기」를 선택합니다.<div class="tfrow"><input id="tfCode" inputmode="numeric" placeholder="6자리 코드" maxlength="6" autocomplete="one-time-code"><button class="btn pri" data-tf="on">켜기</button><button class="btn" data-tf="cancel">취소</button></div></li></ol>`;
  else h=`<p><span class="msg">꺼져 있음</span>${D.need?' — <b class="ngc">관리자 · 급여 책임자 계정은 2단계 인증 사용을 권장합니다.</b>':''}</p><p class="msg">비밀번호가 유출되어도 타인이 로그인하지 못하게, 로그인할 때 휴대폰 인증 앱의 6자리 코드를 한 번 더 확인합니다.</p><div class="tfrow"><input type="password" id="tfPw" placeholder="비밀번호 확인" autocomplete="current-password"><button class="btn pri" data-tf="setup">설정 시작</button></div>`;
  box.innerHTML=h+(TF.msg?`<p class="msg" id="tfMsg">${esc(TF.msg)}</p>`:'');}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-tf]');if(!b||!b.closest('#acTfa'))return;const k=b.dataset.tf,v=id=>($(id)&&$(id).value||'').trim();TF.msg='';
  if(k==='setup'){const r=await gApi('POST','tfa/setup',{pw:$('tfPw')?$('tfPw').value:''});if(r.ok){TF.sec=r.sec;TF.uri=r.uri;}else TF.msg=r.err||'시작하지 못했습니다.';return tfDraw();}
  if(k==='copy'){try{await navigator.clipboard.writeText(TF.sec);TF.msg='키를 복사했습니다.';}catch(_){TF.msg='복사하지 못했습니다. 직접 입력해 주세요.';}return tfDraw();}
  if(k==='cancel'){TF.sec='';TF.uri='';return tfDraw();}
  if(k==='on'){const r=await gApi('POST','tfa/on',{code:v('tfCode')});if(r.ok){TF.sec='';TF.uri='';TF.rc=r.rc;TF.d=null;TF.msg='2단계 인증을 켰습니다.';}else TF.msg=r.err||'켜지 못했습니다.';return tfDraw();}
  if(k==='rccopy'){try{await navigator.clipboard.writeText(TF.rc.join('\n'));TF.msg='복구 코드를 복사했습니다.';}catch(_){}return tfDraw();}
  if(k==='rcok'){TF.rc=null;return tfDraw();}
  if(k==='off'||k==='rcnew'){const r=await gApi('POST','tfa/'+(k==='off'?'off':'rc'),{pw:$('tfPw')?$('tfPw').value:'',code:v('tfCode')});if(r.ok){if(k==='off')TF.msg='2단계 인증을 껐습니다.';else{TF.rc=r.rc;TF.msg='복구 코드를 재발급했습니다. 이전 코드는 사용할 수 없습니다.';}TF.d=null;}else TF.msg=r.err||'처리하지 못했습니다.';return tfDraw();}});
/* ═════════ 3.178.0 로그인한 기기 — 내 계정 · Garrula 「내 계정 · 연락처」 같은 목록 ═════════ */
async function dvDraw(el,msg){const box=el||$('dvBox'),f=el?null:$('acDev');if(!box||(!el&&!f))return;if(f){const on=typeof gSrv==='function'&&gSrv()&&typeof GS!=='undefined'&&GS.on;f.hidden=!on;if(!on)return;}
  const r=await gApi('GET','sessions');if(!r.ok){box.innerHTML=`<p class="msg">${esc(r.err||'기기 목록을 불러오지 못했습니다.')}</p>`;return;}
  const n=r.rows.filter(x=>!x.cur).length;
  box.innerHTML=`<p class="msg">지금 이 계정으로 로그인된 기기입니다. 처음 보는 기기에서 로그인하면 Garrula 알림으로 알려 드립니다. 본인이 사용하지 않는 기기가 있으면 로그아웃하고 비밀번호를 변경해 주세요.</p>
    <ul class="dvl">${r.rows.map(x=>`<li><div><b>${esc(x.dev)}</b>${x.cur?' <small class="okc">현재 기기</small>':''}${x.sso?' <small class="msg">회사 계정</small>':''}<small class="dvt"><span>${tL('로그인','Signed in')} ${tsTxt(x.t)}</span><span>${tL('마지막 사용','Last used')} ${tsTxt(x.u)}</span></small></div>${x.cur?'':`<button class="btn sm" data-dv="${esc(x.id)}">로그아웃</button>`}</li>`).join('')}</ul>
    ${n>1?'<div class="dvall"><button class="btn" data-dv="all">다른 기기 모두 로그아웃</button></div>':''}${msg?`<p class="msg" role="status">${esc(msg)}</p>`:''}`;box.classList.add('dvbox');}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dv]');if(!b)return;const box=b.closest('.dvbox');if(!box)return;b.disabled=true;const all=b.dataset.dv==='all',r=all?await gApi('POST','sessions/clear'):await gApi('POST','sessions/end',{id:b.dataset.dv});
  dvDraw(box.id==='dvBox'?null:box,r.ok?(all?'다른 기기의 로그인을 모두 끝냈습니다.':'기기를 로그아웃했습니다.'):(r.err||'처리하지 못했습니다.'));});
/* ═════════ 3.150.0 회사 통합 로그인 — 관리자: 연결 요청 확인 · 연결 해제 · 사전 배정(설정 → 사용자 · 권한) ═════════ */
const SSOA={d:null,msg:'',nL:100};
function ssoBoxDraw(){const box=$('usSsoBox');if(!box)return;const on=!!(typeof GS!=='undefined'&&GS.cfg&&GS.cfg.sso&&usSrvAdm()&&!window.SD_DEMO);box.hidden=!on;if(!on||box.dataset.w)return;box.dataset.w='1';
  box.innerHTML=`<h3>회사 통합 로그인 <span class="msg" id="ssoSum"></span></h3><p class="msg">회사 계정으로 로그인한 사람을 이 사이트의 직원 계정과 연결합니다. 처음 로그인하는 직원은 사전 배정한 직원이거나 관리자가 확인한 후에만 연결됩니다.</p><button class="btn" id="ssoOpen">연결 관리</button>`;
  $('ssoOpen').addEventListener('click',ssoAdmOpen);ssoAdmLoad();}
async function ssoAdmLoad(){const r=await gApi('GET','admin/sso');SSOA.d=r.ok?r:null;const s=$('ssoSum');if(s)s.textContent=r.ok?i18nMsgL(`연결 ${r.links.length}명 · 요청 ${r.reqs.length}건 · 사전 배정 ${r.pre.length}명`):'';return r;}
function ssoAdmHtml(){const d=SSOA.d,U=(US.rows||[]).filter(x=>!x.bot),dt=t=>{if(!t)return '–';const x=new Date(t);return `${x.getFullYear()}-${pad(x.getMonth()+1)}-${pad(x.getDate())} ${pad(x.getHours())}:${pad(x.getMinutes())}`;},linked=new Set(d.links.map(x=>x.uid)),pre=new Set(d.pre),nm=x=>`${esc(x.nm)} · ${esc(x.lid||tL('ID 미발급','No ID'))}${x.dept?' · '+esc(x.dept):''}`;
  const opt=(L,sel)=>`<option value="">${tL('직원 선택','Select employee')}</option>`+L.map(x=>`<option value="${esc(x.id)}"${x.id===sel?' selected':''}>${nm(x)}</option>`).join(''),free=U.filter(x=>!linked.has(x.id)),can=free.filter(x=>!pre.has(x.id)),mail=can.filter(x=>x.email);
  const why=q=>q.unv?'전자우편 미확인':q.n>1?tL(`같은 전자우편 ${q.n}명`,`${q.n} employees share this email`):q.n===0?'일치하는 직원 없음':'사전 배정 없음';
  const rq=d.reqs.map(q=>`<tr><td class="c mono">${dt(q.t)}</td><td class="l">${esc(q.email)}<br><small style="overflow-wrap:anywhere">${tL('발급자','Issuer')} · ${esc(q.iss||tL('기록 없음','Not recorded'))}</small></td><td class="c mono">…${esc(q.sub6)}</td><td class="c">${why(q)}</td><td><select class="ssosel" data-sq="${esc(q.id)}" aria-label="연결할 직원">${opt(free,q.cand)}</select></td><td class="c"><button class="btn sm pri" data-ssook="${esc(q.id)}">승인</button> <button class="btn sm" data-ssono="${esc(q.id)}">반려</button></td></tr>`).join('');
  const lk=d.links.slice(0,SSOA.nL).map(x=>`<tr><td class="c mono">${esc(x.lid||'–')}</td><td class="l">${esc(x.nm||'–')}</td><td class="l">${esc(x.dept||'–')}</td><td class="c mono">${x.sub6?'…'+esc(x.sub6):'–'}</td><td class="c mono">${dt(x.t)}</td><td class="c">${x.how==='adm'?'관리자 확인':x.how==='pre'?'사전 배정':'–'}</td><td class="c">${x.half?'<span class="stw">확인 필요</span>':x.gone?'<span class="stw">퇴직 · 삭제</span>':'정상'}</td><td class="c"><button class="btn sm danger" data-ssoun="${esc(x.uid)}">연결 해제</button></td></tr>`).join('');
  const pr=U.filter(x=>pre.has(x.id)).map(x=>`<span class="ssochip"><span>${nm(x)}</span><button type="button" data-ssop0="${esc(x.id)}" aria-label="허용 취소">✕</button></span>`).join('');
  const lim=d.lim||{day:0,week:0},full=d.reqMax&&d.reqs.length>=d.reqMax;
  return `<div class="ssodlg"><div class="msg" id="ssoMsg" role="status">${esc(SSOA.msg||'')}</div>
   ${d.more?'<p class="msg stw" id="ssoMore">기록이 많아 앞 6,000행만 읽었습니다. 일부 연결 · 요청이 보이지 않을 수 있습니다.</p>':''}
   ${lim.week?`<p class="msg" id="ssoLim">${tL(`로그인 시작이 한도로 거절된 횟수: 오늘 ${lim.day}회 · 최근 7일 ${lim.week}회`,`Sign-in starts rejected by the limit: ${lim.day} today · ${lim.week} in the last 7 days`)}</p>`:''}
   <h4>연결 요청 <small class="msg">${d.reqs.length}</small></h4>${full?`<p class="msg stw" id="ssoFull">${tL(`요청이 ${d.reqMax}건으로 접수 한도에 도달했습니다. 새로 로그인한 직원의 요청은 접수되지 않으니 승인 · 반려로 정리해 주세요.`,`The request list is full (${d.reqMax}). New requests are not accepted until you approve or reject some.`)}</p>`:''}${rq?`<div class="tscroll"><table class="mgorg ssot"><tr><th>요청 시각</th><th>전자우편</th><th>회사 계정 번호 끝</th><th>사유</th><th>연결할 직원</th><th>처리</th></tr>${rq}</table></div><p class="msg">회사 계정의 전자우편과 번호 끝자리로 본인이 맞는지 확인한 후 승인해 주세요.</p>`:'<p class="msg">확인할 요청이 없습니다.</p>'}
   <h4>연결된 직원 <small class="msg">${d.links.length}</small></h4><p class="msg" id="ssoOut">${tL('직원이 퇴직하면 회사 계정 중지와 별도로 인사 관리에서 퇴직 발령을 처리해 주세요. 회사 계정만 중지하면 열려 있던 화면이 최대 12시간 남고 ID · 비밀번호 로그인도 됩니다. 「연결 해제」도 ID · 비밀번호 로그인은 막지 않습니다.','When an employee leaves, register the resignation in HR management as well as suspending the company account. If only the company account is suspended, open sessions can last up to 12 hours and sign-in with ID and password still works. Unlinking does not block sign-in with ID and password either.')}</p>${lk?`<div class="tscroll"><table class="mgorg ssot"><tr><th>ID</th><th>이름</th><th>부서</th><th>회사 계정 번호 끝</th><th>연결 시각</th><th>방식</th><th>상태</th><th>처리</th></tr>${lk}</table></div>${d.links.length>SSOA.nL?`<button class="btn sm" id="ssoMoreL">${tL(`100명 더 보기 (${SSOA.nL} / ${d.links.length})`,`Show 100 more (${SSOA.nL} / ${d.links.length})`)}</button>`:''}`:'<p class="msg">연결된 직원이 없습니다.</p>'}
   <h4>사전 배정 <small class="msg">${d.pre.length}</small></h4><p class="msg">허용한 직원은 회사 계정에서 확인된 전자우편이 직원 정보의 전자우편과 같으면 첫 로그인 때 바로 연결됩니다.</p>
   <div class="ssochips">${pr||''}</div><div class="ssorow"><select id="ssoPreSel" aria-label="사전 배정할 직원">${opt(can,'')}</select><button class="btn sm" id="ssoPreAdd">허용</button>${mail.length?`<button class="btn sm" id="ssoPreAll">${tL(`전자우편이 있는 직원 ${mail.length}명 모두 허용`,`Allow all ${mail.length} employees with an email`)}</button>`:''}</div></div>`;}
async function ssoAdmOpen(){const r=await ssoAdmLoad();if(!r.ok)return noticeMsg(r.err||'불러오지 못했습니다.',1);SSOA.msg='';SSOA.nL=100;msgDlg('회사 통합 로그인 — 연결 관리',ssoAdmHtml(),ssoAdmWire);}
async function ssoAdmRe(msg){SSOA.msg=msg||'';const r=await ssoAdmLoad();if(!r.ok||$('mgDlg').hidden)return;$('mgDc').innerHTML=ssoAdmHtml();ssoAdmWire($('mgDc'));}
function ssoAdmWire(el){const d=SSOA.d,U=US.rows||[],by=id=>U.find(x=>x.id===id)||{},who=x=>`「${x.nm||''}」(${x.lid||''})`,
  run=async(p,body,okMsg)=>{const r=await gApi('POST','admin/sso/'+p,body);await ssoAdmRe(r.ok?okMsg:(r.err||'처리하지 못했습니다.'));return r;};
  {const m=el.querySelector('#ssoMoreL');if(m)m.addEventListener('click',()=>{SSOA.nL+=100;$('mgDc').innerHTML=ssoAdmHtml();ssoAdmWire($('mgDc'));});}
  el.querySelectorAll('[data-ssook]').forEach(b=>b.addEventListener('click',async()=>{const q=d.reqs.find(x=>x.id===b.dataset.ssook),sel=el.querySelector(`select[data-sq="${b.dataset.ssook}"]`),x=by(sel&&sel.value);if(!q)return;if(!x.id){$('ssoMsg').textContent=i18nMsgL('연결할 직원을 선택해 주세요.');return;}
    if(!await ask(tL(`회사 계정 「${q.email}」(…${q.sub6})을 ${who(x)} 직원 계정과 연결합니다. 본인이 맞는지 확인한 후에만 진행해 주세요. 진행하시겠습니까?`,`Link company account "${q.email}" (…${q.sub6}) to employee ${who(x)}. Continue only after confirming the person's identity. Continue?`)))return;
    await run('approve',{id:q.id,uid:x.id},tL(`${who(x)} 연결했습니다.`,`Linked ${who(x)}.`));}));
  el.querySelectorAll('[data-ssono]').forEach(b=>b.addEventListener('click',async()=>{if(!await ask('이 연결 요청을 반려합니다. 해당 직원이 다시 로그인하면 요청이 새로 접수됩니다. 진행하시겠습니까?'))return;await run('reject',{id:b.dataset.ssono},'요청을 반려했습니다.');}));
  el.querySelectorAll('[data-ssoun]').forEach(b=>b.addEventListener('click',async()=>{const x=d.links.find(y=>y.uid===b.dataset.ssoun)||{};
    if(!await ask(tL(`${who(x)}의 회사 계정 연결을 해제합니다. 로그인해 있던 기기는 모두 끊기고, 다시 연결하려면 사전 배정이나 관리자 확인이 필요합니다. 진행하시겠습니까?`,`Unlink the company account of ${who(x)}. All signed-in devices are disconnected, and linking again needs pre-assignment or administrator confirmation. Continue?`)))return;
    await run('unlink',{uid:x.uid},tL(`${who(x)} 연결을 해제했습니다.`,`Unlinked ${who(x)}.`));}));
  el.querySelectorAll('[data-ssop0]').forEach(b=>b.addEventListener('click',()=>run('allow',{uids:[b.dataset.ssop0],on:0},'사전 배정을 취소했습니다.')));
  {const a=el.querySelector('#ssoPreAdd');if(a)a.addEventListener('click',()=>{const v=el.querySelector('#ssoPreSel').value;if(!v){$('ssoMsg').textContent=i18nMsgL('사전 배정할 직원을 선택해 주세요.');return;}run('allow',{uids:[v],on:1},'사전 배정했습니다.');});}
  {const a=el.querySelector('#ssoPreAll');if(a)a.addEventListener('click',async()=>{const L=new Set(d.links.map(x=>x.uid)),P=new Set(d.pre),ids=U.filter(x=>!x.bot&&x.email&&!L.has(x.id)&&!P.has(x.id)).map(x=>x.id);
    if(!ids.length||!await ask(tL(`전자우편이 있는 직원 ${ids.length}명에게 통합 로그인을 허용합니다. 진행하시겠습니까?`,`Allow company sign-in for ${ids.length} employees with an email. Continue?`)))return;let n=0,err='';for(let i=0;i<ids.length;i+=400){const r=await gApi('POST','admin/sso/allow',{uids:ids.slice(i,i+400),on:1});if(!r.ok){err=r.err||'처리하지 못했습니다.';break;}n+=r.n||0;}
    await ssoAdmRe(err||tL(`${n}명을 사전 배정했습니다.`,`Pre-assigned ${n} employees.`));});}}
