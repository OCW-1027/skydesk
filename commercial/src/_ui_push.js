/* ── 3.84.0 D6(Garrula 4-3) 웹 푸시 화면 — 서버 push API(4차 서버 12/13)와 서비스 워커 /sw.js.
   내 계정 → 「휴대폰 · PC 알림」: 이 기기 알림 켜기/끄기 · 받는 종류 · 내용 숨김 · 등록된 기기 · 시험 알림. 관리자: 키 상태 · 정책 · 키 만들기(브라우저 안에서만, 서버로 보내지 않음) ── */
const PS={d:null,busy:0,msg:'',key:''};
const psOk=()=>typeof window!=='undefined'&&location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const psSup=()=>psOk()&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const psIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)&&!(window.navigator.standalone||matchMedia('(display-mode: standalone)').matches);
const psB64=s=>{s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
const psU64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function psReg(){if(!psSup())return null;try{return await navigator.serviceWorker.register('/sw.js');}catch(_){return null;}}
async function psSub(){const r=await psReg();return r?await r.pushManager.getSubscription():null;}
async function psLoad(){if(!(typeof gSrv==='function'&&gSrv()&&GS.on))return;const r=await gApi('GET','push');PS.d=r&&r.ok?r:null;}
const psKeyOf=s=>{try{return psU64(s.options.applicationServerKey);}catch(_){return '';}};
async function psSend(s){const j=s.toJSON(),k=j.keys||{};return gApi('POST','push/sub',{ep:s.endpoint,p256dh:k.p256dh,auth:k.auth});}
/* 앱을 열 때: 허용 · 등록이 있으면 서버에 갱신(30일 기준), 키가 바뀌었으면 다시 등록 */
/* 3.85.0: 계정을 만들면 기본으로 알림 받기 — 이 브라우저가 이미 알림을 허용했고, 사람이 이 기기에서 직접 끄지 않았으면 묻지 않고 바로 등록 */
const psLS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){return null;}};
async function psRefresh(){if(!psSup()||Notification.permission!=='granted'||!(GS&&GS.on))return;if(psLS('sd_ps_off')==='1'){const s0=await psSub();if(s0){try{await s0.unsubscribe();}catch(_){}}return;}   /* W540-22 직접 끈 기기는 남은 구독이 있어도 다시 등록하지 않고 정리 */await psLoad();if(!PS.d||!PS.d.on||(PS.d.pol||{}).off)return;let s=await psSub();
  if(!s){if(psLS('sd_ps_off')==='1')return;try{const r=await psReg();if(!r)return;s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:psB64(PS.d.pk)});await psSend(s);await psLoad();}catch(_){}return;}
  if(psKeyOf(s)&&psKeyOf(s)!==PS.d.pk){try{await s.unsubscribe();}catch(_){}const r=await psReg(),n=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:psB64(PS.d.pk)});await psSend(n);}else await psSend(s);}
async function psOn(){if(PS.busy)return;PS.busy=1;PS.msg='';try{await psLoad();if(!PS.d||!PS.d.on){PS.msg='서버에 알림 키가 아직 없습니다. 관리자에게 문의해 주세요.';return;}
    if(psIOS()){PS.msg='아이폰 · 아이패드는 Safari 공유 단추 → 「홈 화면에 추가」로 연 앱에서만 알림을 켤 수 있습니다.';return;}
    const p=await Notification.requestPermission();if(p!=='granted'){PS.msg='브라우저에서 알림을 허용하지 않았습니다. 주소창 왼쪽 자물쇠 → 알림 → 허용으로 바꿔 주세요.';return;}
    const r=await psReg();if(!r){PS.msg='이 브라우저에서는 알림을 켤 수 없습니다.';return;}let s=await r.pushManager.getSubscription();if(s&&psKeyOf(s)!==PS.d.pk){try{await s.unsubscribe();}catch(_){}s=null;}
    if(!s)s=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:psB64(PS.d.pk)});const x=await psSend(s);if(x.ok){psLS('sd_ps_off',null);psNudgeHide();}PS.msg=x.ok?'이 기기에서 알림을 받습니다.':(x.err||'등록하지 못했습니다.');await psLoad();}
  catch(e){PS.msg='알림을 켜지 못했습니다: '+(e&&e.message||e);}finally{PS.busy=0;psDraw();}}
async function psOffHere(){const s=await psSub();if(!s)return {srv:1,br:1};let srv=0,br=0;try{const r=await gApi('POST','push/unsub',{ep:s.endpoint});srv=r&&r.ok?1:0;}catch(_){}try{br=(await s.unsubscribe())?1:0;}catch(_){}return {srv,br};}   /* W540-22 서버 · 브라우저 해제 결과를 따로 */
async function psDraw(){const box=$('psBox'),f=$('acPush');if(!box||!f)return;const on=typeof gSrv==='function'&&gSrv()&&typeof GS!=='undefined'&&GS.on;f.hidden=!on;if(!on)return;
  if(!PS.d)await psLoad();const D=PS.d;if(!D){box.innerHTML='<p class="msg">알림 설정을 불러오지 못했습니다.</p>';return;}
  const s=psSup()?await psSub():null,here=!!s&&Notification.permission==='granted',P=D.prefs||{},pol=D.pol||{},adm=D.set!=null;
  box.innerHTML=`${!D.on?'<p class="msg stw">서버에 알림 키가 아직 설정되지 않았습니다. 관리자가 키를 입력하면 켤 수 있습니다.</p>':''}${pol.off?'<p class="msg stw">관리자가 회사 전체 알림을 꺼 두었습니다.</p>':''}
    <div class="psrow"><b>이 기기</b> <span class="${here?'okc':'msg'}">${here?'알림 받는 중':!psSup()?'이 브라우저는 알림을 지원하지 않음':psIOS()?'홈 화면에 추가한 앱에서만 켤 수 있음':Notification.permission==='denied'?'브라우저에서 알림이 차단됨':'알림 꺼짐'}</span>
      ${here?'<button class="btn" data-ps="off">이 기기 알림 끄기</button><button class="btn" data-ps="test">시험 알림</button>':`<button class="btn pri" data-ps="on"${!D.on||!psSup()?' disabled':''}>이 기기에서 알림 받기</button>`}</div>
    <div class="psrow"><b>받을 알림</b>${[['dm','나에게 온 메시지'],['ment','나를 부른 글(@이름 · @채널 · @부서)'],['inv','채널 초대'],['apv','결재 · 업무 알림(결재 · 참조 · 계약 · 예약 · 근무 · 급여)'],['chp','내 채널의 모든 새 글(많을 수 있음)']].map(([k,l])=>`<label class="chk"><input type="checkbox" data-psp="${k}"${k==='chp'?(P.chp?' checked':''):P[k]!==0?' checked':''}> ${l}</label>`).join('')}<label class="chk"><input type="checkbox" data-psp="hide"${P.hide?' checked':''}${pol.hide?' disabled':''}> 내용 숨김(「새 알림이 있습니다」만)</label></div>
    <p class="msg">채널의 보통 글은 「내 채널의 모든 새 글」을 켠 경우에만 알립니다. 알림을 끈 채널은 오지 않습니다. 어느 기기에서든 Liberaura 화면을 보고 있는 동안에는 휴대폰 알림이 가지 않습니다(화면 알림이 뜸).${psIOS()?' 아이폰은 Safari 공유 → 「홈 화면에 추가」로 연 앱에서 켜 주세요.':''}</p>
    ${(D.subs||[]).length?`<table class="pstbl"><thead><tr><th>등록된 기기</th><th>등록</th><th>마지막 사용</th><th></th></tr></thead><tbody>${D.subs.map(x=>`<tr><td data-l="${tL('기기','Device')}">${esc(psUa(x.ua))}${x.cur?' <small class="okc">이 로그인</small>':''}${x.old?' <small class="ngc">옛 키 — 다시 켜 주세요</small>':''}</td><td class="nw" data-l="${tL('등록','Registered')}">${tsTxt(x.t)}</td><td class="nw" data-l="${tL('마지막 사용','Last used')}">${x.last?tsTxt(x.last):'–'}</td><td class="psbt"><button class="btn sm" data-ps="rm" data-id="${esc(x.id)}">해제</button></td></tr>`).join('')}</tbody></table>`:''}
    ${PS.msg?`<p class="msg" id="psMsg">${esc(PS.msg)}</p>`:''}
    ${adm?`<div class="psadm"><h4>관리자 — 알림 설정</h4><div class="psrow"><b>서버 키</b> ${D.set?(D.keyok?'<span class="okc">설정됨 · 정상</span>':'<span class="ngc">값은 있으나 모양이 올바르지 않음</span>'):'<span class="msg">없음</span>'}</div>
      <div class="psrow"><label class="chk"><input type="checkbox" data-psa="off"${pol.off?' checked':''}> 회사 전체 알림 끄기</label><label class="chk"><input type="checkbox" data-psa="hide"${pol.hide?' checked':''}> 모든 알림 내용 숨김</label></div>
      <details class="pskey"${PS.key?" open":""}><summary>알림 키 만들기 · 넣는 방법</summary><ol><li>아래 「키 만들기」를 누르면 이 브라우저 안에서 키 한 쌍을 만들어 한 줄로 보여 줍니다. 서버로 보내지 않습니다.</li><li>Cloudflare → Workers 및 Pages → liberaura-works → 설정 → 변수 및 비밀 → 「비밀(Secret)」로 이름 <b class="mono">G_PUSH_KEY</b>, 값에 그 한 줄을 붙여 넣고 저장합니다.</li><li>배포 목록에서 최신 배포를 「다시 배포」하면 적용됩니다. 이 화면의 「서버 키」가 「설정됨 · 정상」이 되면 끝입니다.</li><li>한 줄은 비밀번호처럼 다룹니다 — 채팅 · 메일 · 문서에 남기지 마세요. 키를 바꾸면 모든 기기가 알림을 다시 켜야 합니다.</li></ol>
        <button class="btn" data-ps="gen">키 만들기</button>${PS.key?`<div class="pskv"><input class="mono" id="psKey" readonly value="${esc(PS.key)}"><button class="btn sm" data-ps="copy">복사</button><button class="btn sm" data-ps="clr">지우기</button></div>`:''}</details></div>`:''}`;}
function psUa(u){u=String(u||'');const b=/Edg\//.test(u)?'Edge':/Chrome\//.test(u)?'Chrome':/Firefox\//.test(u)?'Firefox':/Safari\//.test(u)?'Safari':'브라우저',o=/Android/.test(u)?'Android':/iPhone|iPad/.test(u)?'iOS':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'Mac':'';return `${b}${o?' · '+o:''}`;}
async function psGen(){const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),j=await crypto.subtle.exportKey('jwk',k.privateKey),pub=await crypto.subtle.exportKey('raw',k.publicKey);PS.key=`${j.d}.${psU64(pub)}`;psDraw();}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ps]');if(!b||!b.closest('#acPush'))return;const k=b.dataset.ps;
  if(k==='on')return psOn();
  if(k==='off'){psLS('sd_ps_off','1');const o=await psOffHere();PS.msg=o.srv&&o.br?'이 기기 알림을 껐습니다.':!o.srv?'이 기기 알림을 껐습니다. 서버 등록 해제는 실패해 다음에 열 때 다시 정리합니다.':'이 기기 알림을 껐습니다. 브라우저 구독 해제가 끝나지 않아 다음에 열 때 다시 정리합니다.';await psLoad();return psDraw();}
  if(k==='test'){const r=await gApi('POST','push/test');PS.msg=r.ok?(r.sent?`시험 알림을 보냈습니다(${r.sent}대). 몇 초 안에 오지 않으면 브라우저 · 기기 알림 설정을 확인해 주세요.`:'보낼 기기가 없습니다.'):(r.err||'보내지 못했습니다.');return psDraw();}
  if(k==='rm'){const r=await gApi('POST','push/unsub',{id:b.dataset.id});PS.msg=r.ok?'기기를 해제했습니다.':(r.err||'해제하지 못했습니다.');await psLoad();return psDraw();}
  if(k==='gen')return psGen();
  if(k==='copy'){const i=$('psKey');if(i){i.select();try{await navigator.clipboard.writeText(i.value);PS.msg='복사했습니다. Cloudflare에 붙여 넣은 뒤 「지우기」를 눌러 주세요.';}catch(_){document.execCommand('copy');}}return psDraw();}
  if(k==='clr'){PS.key='';return psDraw();}});
document.addEventListener('change',async e=>{const c=e.target;if(!c.closest||!c.closest('#acPush'))return;
  if(c.dataset.psp){const P=Object.assign({dm:1,ment:1,apv:1,inv:1,chp:0,hide:0},(PS.d&&PS.d.prefs)||{});P[c.dataset.psp]=c.checked?1:0;const r=await gApi('POST','push/prefs',P);PS.msg=r.ok?'알림 설정을 저장했습니다.':(r.err||'저장하지 못했습니다.');await psLoad();return psDraw();}
  if(c.dataset.psa){const pol=Object.assign({off:0,hide:0},(PS.d&&PS.d.pol)||{});pol[c.dataset.psa]=c.checked?1:0;const r=await gApi('POST','admin/push',pol);PS.msg=r.ok?'회사 알림 정책을 저장했습니다.':(r.err||'저장하지 못했습니다.');await psLoad();return psDraw();}});
/* 알림을 눌러 연 주소(?ch= · ?g=apv) 또는 열린 창으로 온 알림 → Garrula의 그 대화 · 결재함 */
function psGoto(ch,k){if(typeof go!=='function')return;go('msg');setTimeout(()=>{try{if(k==='apv'){MSG.view='apv';}else if(ch){MSG.view='';MSG.c=ch;MSG.th='';MSG.mob='chat';}msgRender();}catch(_){}},300);}
if(psSup()){navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.sdpush===1)psGoto(d.ch,d.k);else if(d.sdpush==='resub')psRefresh();});}
function psBoot(){try{caches.open('sd-app').then(c=>c.put('/__sd_app',new Response(window.SD_APP==='g'?'g':'w'))).catch(()=>{});}catch(_){}   // 3.87.0: 알림을 눌렀을 때 열 화면(마지막에 쓴 쪽 — Garrula 앱 · Liberaura)
  try{const q=new URLSearchParams(location.search),op=q.get('op'),oid=q.get('id');if(op&&oid&&!window.SD_APP){history.replaceState(null,'',location.pathname);const t0=Date.now(),w=()=>{if(typeof GS!=='undefined'&&GS.on&&typeof AUTH!=='undefined'&&AUTH.ok)msgOpenTo(op,oid);else if(Date.now()-t0<30e3)setTimeout(w,500);};setTimeout(w,800);}}catch(_){}   // Garrula 앱 카드의 「계약 열기」 등 → Liberaura 그 화면
  try{const q=new URLSearchParams(location.search),ch=q.get('ch'),g=q.get('g');if(ch||g==='apv'){history.replaceState(null,'',location.pathname);const t0=Date.now(),w=()=>{if(typeof GS!=='undefined'&&GS.on)psGoto(ch,g);else if(Date.now()-t0<20e3)setTimeout(w,500);};w();}}catch(_){}
  const t0=Date.now(),w2=()=>{if(typeof GS!=='undefined'&&GS.on)psRefresh();else if(Date.now()-t0<60e3)setTimeout(w2,2000);};setTimeout(w2,3000);}
/* 화면이 가려지면 「보고 있는 중」을 바로 내림(알림이 가게) */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&typeof GS!=='undefined'&&GS.on){try{fetch('/api/g/me/away',{method:'POST',credentials:'include',keepalive:true,headers:{'X-G':'1','Content-Type':'application/json'},body:'{}'});}catch(_){}}});
setTimeout(psBoot,0);

/* 3.85.0: 로그인하면 이 기기에서 알림을 아직 켜지 않은 사람에게 아래쪽 안내 — 「알림 켜기」 한 번(브라우저 허용 창은 사람이 눌러야 뜸) */
function psNudgeHide(){const e=$('psNudge');if(e)e.remove();}
async function psAfterLogin(){try{await psRefresh();}catch(_){}psNudge();}
async function psNudge(){psNudgeHide();if(!(typeof GS!=='undefined'&&GS.on)||!psOk())return;if(!PS.d)await psLoad();const D=PS.d;if(!D||!D.on||(D.pol||{}).off)return;
  if(psLS('sd_ps_off')==='1')return;const sn=+psLS('sd_ps_snz')||0;if(sn>Date.now())return;
  const ios=psIOS();if(!ios&&!psSup())return;if(!ios&&Notification.permission!=='default')return;if(!ios&&await psSub())return;
  const d=document.createElement('div');d.id='psNudge';d.setAttribute('role','dialog');d.setAttribute('aria-label','알림 받기');
  d.innerHTML=ios?`<p><b>휴대폰 알림을 받으려면</b><br>Safari 아래 공유 단추 → 「홈 화면에 추가」로 연 Liberaura 앱에서 로그인해 주세요. 메시지 · 결재 알림이 옵니다.</p><div class="psnb"><button class="btn" data-psn="later">나중에</button></div>`
    :`<p><b>이 기기에서 알림을 받으시겠어요?</b><br>나에게 온 메시지 · 나를 부른 글 · 결재 요청이 오면 알려 드립니다. 다음 창에서 「허용」을 눌러 주세요.</p><div class="psnb"><button class="btn pri" data-psn="on">알림 켜기</button><button class="btn" data-psn="later">나중에</button></div>`;
  document.body.appendChild(d);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-psn]');if(!b)return;
  if(b.dataset.psn==='later'){psLS('sd_ps_snz',String(Date.now()+3*864e5));return psNudgeHide();}
  if(b.dataset.psn==='on'){b.disabled=true;await psOn();const d=$('psNudge');if(!d)return;if(await psSub()&&Notification.permission==='granted'){psNudgeHide();return;}
    d.innerHTML=`<p>${esc(PS.msg||'알림을 켜지 못했습니다.')}</p><div class="psnb"><button class="btn" data-psn="later">닫기</button></div>`;}});
