/* ═════════ 화면 ═════════ */
(function(){
if(typeof document==='undefined')return;
const $=id=>document.getElementById(id),chart=$('chart'),tip=$('tip');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ws=0,we=0,H=0,ppm=.5,W=0,legs=[],V={issues:[],flag:{}},VI=[],visF=[],visK=[],sel=null,swap=null,drag=null,saveT=null,storeMode='none',editPid=null,curView='',big=false;
const u=()=>DB.ui;
const zone=()=>{const z=u().tz;return z==='UTC'?'UTC':z==='DEVICE'?-new Date().getTimezoneOffset():stz(z);};
const zlabel=()=>u().tz==='DEVICE'?'내 기기':u().tz;
const offTxt=o=>'UTC'+(o>=0?'+':'−')+(Math.abs(o)%60?dur(Math.abs(o)):Math.abs(o)/60);
const px=t=>(t-ws)*ppm;
const rkey=l=>[l.from,l.to].sort().join('–');
const sgn=v=>{const r=Math.round(v);return (r>0?'+':r<0?'−':'')+Math.abs(r).toLocaleString();};
const won=v=>v==null?'–':Math.round(v).toLocaleString();
const legById=id=>legs.find(l=>l.id===id);
const inWin=l=>l.dep>=ws&&l.dep<we;
/* 기간 집계(요약 칸 · 영업 표)는 계획 출발 시각으로 기간을 나눔 — 「실시간으로 보기」에서 시각이 옮겨져도 기간 경계의 편이 들고 나지 않게(3.29.7) */
const inWinP=l=>{const d=l.depP!=null?l.depP:l.dep;return d>=ws&&d<we;};
function fmtM(m,v){if(v==null)return '–';return m==='tgt'?sgn(v)+'%p':m==='yoy'?sgn(v)+'%':m==='pu'?sgn(v):Math.round(v)+'%';}
// 시즌 표시를 모든 화면에서 같게: 「W26 · 2026/27 동계 (26.10.25~27.03.27) · 진행 중」
const snDate=d=>d?d.slice(2).replace(/-/g,'.'):'';
function snLabel(s,short){if(!s)return '';const t=today(),cur=t&&s.from<=t&&t<=s.to;return `${s.id}${s.name?' · '+s.name:''}${short?'':` (${snDate(s.from)}~${snDate(s.to)})`}${cur?' · 진행 중':''}`;}
const snOpts=()=>DB.seasons.map(s=>`<option value="${esc(s.id)}">${esc(snLabel(s))}</option>`).join('');
function today(){const n=Date.now()/60000;return dstr(Math.floor((n+zoneOff(zone(),n))/1440));}

/* ── 저장 ── */
const Store={db:null,
  open(){return new Promise((res,rej)=>{try{const r=indexedDB.open('tw-barchart',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{Store.db=r.result;res();};r.onerror=()=>rej(r.error);}catch(e){rej(e);}});},
  get(k){return new Promise((res,rej)=>{const q=Store.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});},
  set(k,v){if(POP||TABOFF)return Promise.resolve(false);return new Promise((res,rej)=>{const tx=Store.db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});},
  // 여러 개를 한 번에 쓰고 삭제(한 거래로 묶어 중간에 끊겨도 반쯤 저장되지 않게)
  setMany(puts,dels,gen){if(TABOFF)return Promise.resolve(false);return new Promise((res,rej)=>{const tx=Store.db.transaction('kv','readwrite'),st=tx.objectStore('kv');let stale=false;
    const go=()=>{for(const k in puts)st.put(puts[k],k);(dels||[]).forEach(k=>st.delete(k));if(gen!==undefined)st.put(gen+1,'svg');};
    if(gen===undefined)go();else{const q=st.get('svg');q.onsuccess=()=>{if((q.result||0)!==gen){stale=true;try{tx.abort();}catch(e){}return;}go();};}   // 3.44.8(S46-01): 같은 거래 안에서 저장 세대 확인 — 그사이 다른 탭이 저장했으면 쓰지 않음
    tx.oncomplete=()=>res(true);tx.onerror=()=>rej(stale?STALE:tx.error);tx.onabort=()=>rej(stale?STALE:tx.error);});},
  // 3.44.9(S47-01): db · svg · sm: 를 읽기 거래 하나로 — 본문과 세대가 같은 시점
  snap(){return new Promise((res,rej)=>{const tx=Store.db.transaction('kv','readonly'),st=tx.objectStore('kv'),o={db:undefined,svg:0,sm:{}};
    const a=st.get('db'),g=st.get('svg'),c=st.openCursor(IDBKeyRange.bound('sm:','sm:\uffff'));a.onsuccess=()=>{o.db=a.result;};g.onsuccess=()=>{o.svg=g.result||0;};
    c.onsuccess=()=>{const r=c.result;if(r){o.sm[r.key]=r.value;r.continue();}};tx.oncomplete=()=>res(o);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});},
  range(prefix){return new Promise((res,rej)=>{const out={},q=Store.db.transaction('kv').objectStore('kv').openCursor(IDBKeyRange.bound(prefix,prefix+'\uffff'));q.onsuccess=()=>{const c=q.result;if(c){out[c.key]=c.value;c.continue();}else res(out);};q.onerror=()=>rej(q.error);});}};
const SMK=new Set();   // 이 컴퓨터에 저장돼 있는 출발 월 묶음
const STALE=new Error('stale');let TABGEN=0;   // 3.44.8(S46-01): 이 탭이 읽은(또는 마지막으로 쓴) 저장 세대
let LOADGEN=0,LOADLAST=null;   // 3.44.13: loadDB(true) = 세대를 변경하지 않고 읽기만(다른 창 저장 반영용 — 합친 뒤 popReload가 한 번에 맞춤)
async function loadDB(peek){
  if(window.SD_DEMO){storeMode='none';return null;}   // 3.138.0 G6 시연: 이 기기 저장을 읽지 않음(처음 자료에서 시작)
  try{await Store.open();const S=await Store.snap(),d=S.db;storeMode='idb';LOADGEN=S.svg;if(!peek)TABGEN=S.svg;if(d&&d.ver===2){const parts=S.sm;const ks=Object.keys(parts);
      if(ks.length){d.sales={};for(const k of ks){SMK.add(k);Object.assign(d.sales,parts[k]);}}else if(d.sales&&Object.keys(d.sales).length)salesFlag().SALL=true;   // 예전 방식(한 덩어리) → 다음 저장 때 나눔
      Object.defineProperty(d,'__g',{value:S.svg});return d;}return null;}catch(e){}   // 3.44.14(S52-05): 읽은 세대를 그 결과에 묶음
  try{const s=localStorage.getItem('tw-barchart-db');storeMode='ls';LOADGEN=lsGenOf(s);LOADLAST=s;if(!peek){TABGEN=LOADGEN;LSLAST=s;}if(s){const d=JSON.parse(s);if(d&&d.ver===2){Object.defineProperty(d,'__g',{value:lsGenOf(s)});Object.defineProperty(d,'__s',{value:s});return d;}}}catch(e){storeMode='none';}
  return null;
}
// 저장 상태는 맨 위 작은 글자, 경고 · 안내 문장은 화면 아래 알림 창(메뉴를 가리지 않음)
function saveMsg(t,warn){if(warn){noticeMsg(t,1);if(/자동 저장 불가/.test(t)){const el=$('saveState');el.textContent='자동 저장 불가';el.classList.add('warn');}return;}
  if(!/^(저장 중|자동 저장|불러오는)/.test(t)){noticeMsg(t);return;}const el=$('saveState');el.textContent=t;el.classList.remove('warn');}
let noticeT=0;
/* 3.158.1(사장님 12/24): 완료 · 안내는 화면 위쪽의 작고 밝은 알림, 확인이 필요한 것만 노란 테두리. 화면 내용을 덮지 않음
   모양: ok 처리 완료(초록 체크) · info 안내 · msg 새 메시지 · 결재(보낸 그림 글자 그대로) · warn 확인 필요(7초, 닫기 단추) */
const NOTI_IC={ok:'<path d="M5 10.5l3.4 3.4L15.2 7"/>',info:'<path d="M10 9.2v5M10 6.2v.1"/>',warn:'<path d="M10 5.6v5.6M10 14.2v.1"/>'};
const notiKind=(t,w)=>w?'warn':/^(🗂|💬|📣|🔔)/u.test(t)?'msg':/(되었습니다|했습니다|알렸습니다|보냈습니다|변경했습니다|옮겼습니다|만들었습니다|넣었습니다|삭제했습니다|됐습니다|켰습니다|껐습니다|풀었습니다|올렸습니다|Saved|Registered|Recorded|Sent|sent to|Deleted|Removed|Updated|Copied|Done|Completed|Applied|Added|Cancelled|Submitted|Approved)/.test(t)&&!/(없습니다|못했|않았|실패|오류|not |No )/.test(t)?'ok':'info';
function noticeMsg(t,warn){let n=$('toastBox');const shut=()=>{n.classList.remove('on');clearTimeout(noticeT);};if(!n){n=document.createElement('div');n.id='toastBox';n.className='toastbox';n.setAttribute('role','status');n.setAttribute('aria-live','polite');n.innerHTML='<i class="ni" aria-hidden="true"></i><span class="nt"></span><button class="nx" aria-label="알림 닫기">✕</button>';document.body.appendChild(n);n.querySelector('.nx').addEventListener('click',shut);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('on'))shut();});
    n.addEventListener('mouseenter',()=>clearTimeout(noticeT));n.addEventListener('mouseleave',()=>{if(n.classList.contains('on')){clearTimeout(noticeT);noticeT=setTimeout(shut,1500);}});}
  let x=String(i18nMsgL(t));const k=notiKind(x,warn),e=k==='msg'?/^(\p{Extended_Pictographic}\uFE0F?)\s*/u.exec(x):null;if(e)x=x.slice(e[0].length);n.querySelector('.ni').innerHTML=e?e[1]:`<svg viewBox="0 0 20 20">${NOTI_IC[k]||NOTI_IC.info}</svg>`;
  const h=$('appbar'),b=h&&h.offsetParent!==null?h.getBoundingClientRect().bottom:0;n.style.top=Math.max(14,Math.round(b)+12)+'px';n.querySelector('.nt').textContent=x;n.className='toastbox k-'+k+(warn?' warn':'');void n.offsetWidth;n.classList.add('on');clearTimeout(noticeT);noticeT=setTimeout(shut,warn?7000:Math.min(6000,2600+x.length*35));}
/* 3.44.0: 화면 분리 — 주소 ?pop=<화면>으로 연 창(분리 창). 팀 공유 · 실시간 설정 쓰기 등은 원래 창만. 3.44.13부터 분리 창도 입력 · 저장(아래 syncMerge로 창 사이 합치기) */
const POP=(()=>{try{const t=new URLSearchParams(location.search).get('pop')||'';return /^[a-z]{2,6}$/.test(t)?t:'';}catch(e){return '';}})();
const POPNO=new Set(['cfg','adm']),POPEDIT=new Set(['entry','sched','fleet','itg']);
const popNo=t=>POPNO.has(t)||(storeMode==='ls'&&POPEDIT.has(t));   // 3.44.15(S53-04): 대체 저장(분리 창 보기 전용)이면 입력 화면도 원래 창에서   // 3.44.13: 분리 창도 입력 · 저장(설정 · 관리자 화면만 원래 창에서)
let TABOFF=false;   // 3.44.5: 다른 탭이 열려 잠긴 탭(저장 안 함)
let POPBC=null;try{POPBC=new BroadcastChannel('skydesk-pop');}catch(e){}
/* 3.44.4(S44-01): 보기 전용 창은 localStorage(원래 창과 공유)에 쓰지 않음 — 쓰기 · 지우기는 이 창 메모리에만(자료 기준 · 합쳐 보기 같은 표시 설정은 이 창에서만 유지) */
const POPLS={ov:new Map(),gone:new Set()},LSDBK=new Set(['tw-barchart-db','tw-barchart-svg']);   // 3.44.13: 자료 본문은 분리 창도 같은 곳에 저장
if(POP){try{const LS=window.localStorage,P=Storage.prototype,sI=P.setItem,gI=P.getItem,rI=P.removeItem,cl=P.clear,O=POPLS;
  P.setItem=function(k,v){if(this===LS&&!LSDBK.has(String(k))){k=String(k);O.ov.set(k,String(v));O.gone.delete(k);return;}return sI.call(this,k,v);};
  P.getItem=function(k){if(this===LS&&!LSDBK.has(String(k))){k=String(k);if(O.ov.has(k))return O.ov.get(k);if(O.gone.has(k))return null;}return gI.call(this,k);};
  P.removeItem=function(k){if(this===LS&&!LSDBK.has(String(k))){k=String(k);O.ov.delete(k);O.gone.add(k);return;}return rI.call(this,k);};
  P.clear=function(){if(this===LS)return;return cl.call(this);};}catch(e){}}
const POPRO=()=>POP&&storeMode==='ls';   // 3.44.14(S52-03): 대체 저장(localStorage)은 따로 연 창 사이에 최신 본문이 늦게 보일 수 있어 분리 창은 보기 전용(원래 창만 저장)
function dirty(){dbBump();window.__bcEditT=Date.now();if(window.SD_APP||window.SD_DEMO)return;   // 3.87.0: Garrula 단독 앱은 이 기기의 Liberaura 자료를 저장하지 않음(같은 기기의 Liberaura 창 자료를 덮어쓰지 않게)
  if(POPRO()){popUndo();return;}if(TABOFF)return;saveMsg('저장 중…');clearTimeout(saveT);saveT=setTimeout(saveNow,600);if(!POP)shareLater();if(typeof bclKick==='function')bclKick();}
/* 3.44.14(S52-02): 한 창 안의 저장은 차례대로(앞 저장이 끝난 뒤 다음). 다른 창이 먼저 저장해 세대가 다르면 다시 읽어 합치고 다시 저장 — 최대 5번,
   그래도 겹치면 입력을 화면 자료에 둔 채 2초 뒤 다시 저장 */
let SAVEQ=Promise.resolve(),SAVESEQ=0,SAVEBAD=0;   // SAVEBAD: 마지막 저장이 끝나지 못함(용량 초과 등) — 다음 저장이 끝나면 0
function saveNow(){const p=SAVEQ.then(saveRun,saveRun);SAVEQ=p.catch(()=>{});return p;}
async function saveRun(){if(TABOFF||POPRO()||window.SD_APP||window.SD_DEMO)return;clearTimeout(saveT);saveT=0;SAVING++;SAVESEQ++;
  try{for(let i=0;;i++){try{await rvKeyCheck();let ok=false;if(storeMode==='idb')ok=await saveSplit();else if(storeMode==='ls'){try{await rvPass();}catch(e){}
          ok=await lsSave();}else throw 0;   // 3.44.9(S47-02) 기다린 뒤 잠겼으면 쓰지 않음 · 3.44.10(S48-01) 탭 사이 직렬화 + 세대 검사
        SAVEBAD=ok?0:1;if(!ok)return;   // 잠겨서 건너뜀 — 완료 안내 · 분리 창 방송 없음
        const d=new Date();saveMsg(`자동 저장됨 ${pad(d.getHours())}:${pad(d.getMinutes())}`);try{POPBC&&POPBC.postMessage({t:'saved',at:Date.now(),w:TABID});}catch(e){}if(typeof bclKick==='function')bclKick(150);return;}
      catch(e){if(e===STALE&&!TABOFF&&i<4){await tabResync();continue;}SAVEBAD=1;
        if(e===STALE){if(storeMode==='ls'){saveMsg('다른 탭이 먼저 저장해 이번 저장을 멈췄습니다 — 화면을 새로 고침해 주세요',1);return;}
          saveMsg('다른 창의 저장과 계속 겹쳐 잠시 후 다시 저장합니다(입력한 내용은 이 창에 남아 있음)',1);clearTimeout(saveT);saveT=setTimeout(saveNow,2000);return;}
        saveMsg('이 화면에서는 자동 저장 불가 — PC 파일로 열어 주세요',1);return;}}}
  finally{SAVING--;SAVESEQ++;}
}
/* 3.44.14(S52-04): 저장 · 반영 전에 매출 잠금 키가 지금 잠금 설정과 맞는지 확인 — 맞지 않으면 버리고(rvSync) 이 기기에 기억된 키를 다시 시도(rvBoot).
   키가 바뀌면 기록별 잠금 상태 기억(RVS)을 비워, 예전 키로 만든 암호문을 새 키로 다시 잠그게 함. 맞는 키가 없으면 새 암호문을 만들지 않음(내 입력은 이 기기에 평문으로 보존) */
async function rvKeyCheck(){try{if(!rvCfg())return;const had=RVK;await rvSync();if(rvOn()&&!RVK)await rvBoot();if(had!==RVK)rvReset();}catch(e){}}
/* 3.44.10(S48-01) · 3.44.11(S49-01): localStorage 대체 저장도 저장 세대를 둠 — 세대는 본문 안 맨 앞 `_g`(한 번의 setItem으로 본문 · 세대를 같이 바꿈,
   용량 초과 등으로 쓰기가 실패하면 둘 다 그대로). 저장은 탭 사이 잠금(navigator.locks) 안에서: 세대가 내가 읽은 것과 다르면(다른 탭이 그사이 저장)
   저장된 자료를 읽어 계정 · 기록 · 시장 분석 설정을 기록 단위로 합친 뒤 씀. 잠금 기능이 없는 브라우저는 세대가 다르면 쓰지 않고 새로 고침 안내 */
/* 3.44.12(S50-01): 세대만으로는 _g를 사용하지 않는 이전 빌드(3.44.9 이하) 탭의 저장을 알 수 없음 — 마지막으로 읽거나 저장한 본문 문자열(LSLAST)을 기억해
   저장 직전 본문과 다르면 세대가 같아도 충돌로 봄(합침 또는 차단) */
let LSLAST;
function lsGenOf(s){const m=/^\{"_g":(\d+)/.exec(s?s.slice(0,32):'');return m?+m[1]:0;}
function lsCur(){try{return localStorage.getItem('tw-barchart-db');}catch(e){return null;}}
function lsGen(){try{return lsGenOf(localStorage.getItem('tw-barchart-db'));}catch(e){return 0;}}
async function lsSave(){
  const run=()=>{if(TABOFF||POPRO())return false;const cur=localStorage.getItem('tw-barchart-db'),g=lsGenOf(cur);let merged=0,cf=0;
    if(g!==TABGEN||cur!==LSLAST){let d=null;try{d=JSON.parse(cur||'null');}catch(e){}
      if(d&&d.ver===2){cf=syncMerge(d);merged=1;}}
    const out=Object.assign({_g:g+1},rvOutData(DB,false));out._g=g+1;out.ui=uiOut();const nb=baseSnap(DB);
    const str=JSON.stringify(out);localStorage.setItem('tw-barchart-db',str);   // 실패하면 예외 — 본문 · 세대 모두 이전 그대로, TABGEN · LSLAST도 그대로
    TABGEN=g+1;LSLAST=str;BASE=nb;try{localStorage.removeItem('tw-barchart-svg');}catch(e){}
    if(merged)syncNote(cf);return true;};
  if(navigator.locks&&navigator.locks.request)return navigator.locks.request('skydesk-ls-save',run);
  if(lsGen()!==TABGEN||lsCur()!==LSLAST){saveMsg('다른 탭이 먼저 저장해 이번 저장을 멈췄습니다 — 화면을 새로 고침해 주세요',1);return false;}
  return run();}
/* 3.44.8(S46-01): 저장 직전에 다른 탭(앞서 쓰던 탭의 마지막 저장 등)이 먼저 쓴 것을 알면, 저장된 자료를 읽어 계정 · 기록을 기록 단위로 합친 뒤(새 것이 이김) 다시 저장 */
async function tabResync(){const d=await loadDB();if(!d)return;const cf=syncMerge(d);salesFlag().SALL=true;syncNote(cf);}
/* 3.44.13: 화면 분리 2단계 — 여러 창(원래 창 · 분리 창 · 다른 탭)이 모두 입력 · 저장. 기록 단위로 시각이 있는 자료(예약 · 메모 · 단체 · 목표 · 계약 · 계획 · 계정 · 시장 분석 설정)는
   기존처럼 기록마다 새 것이 이김. 그 밖의 자료(스케줄 · 기재 · 배정 · 블록 · 설정 등)는 「마지막으로 맞춘 내용(BASE)」을 기준으로 3방향 합치기:
   이 창이 안 변경한 부분은 저장된 것, 저장된 쪽이 안 바뀐 부분은 이 창 것, 둘 다 변경했으면 한 단계씩 내려가(항목 · id) 합치고, 같은 칸을 둘 다 변경했을 때만 이 창 것 + 안내 */
let BASE=null,SAVING=0,POPUI=null;   // POPUI: 분리 창이 저장할 때 쓰는 화면 설정(ui) — 저장된 것 그대로(분리 창의 확대 · 기간이 원래 창 설정을 덮지 않게)
const uiOut=()=>POP&&POPUI?POPUI:DB.ui;
const RECK=new Set(['_g','seq','ui','sales','memo','grp','tgt','chx','adm','mkCfg'].concat(PLN));
function baseSnap(o){const m=new Map();for(const k in o)if(!RECK.has(k)&&o[k]!==undefined)m.set(k,JSON.stringify(o[k]));return m;}
const J3=x=>x===undefined?'\u0000':JSON.stringify(x),PO=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const IDA=x=>Array.isArray(x)&&x.every(e=>PO(e)&&(typeof e.id==='string'||typeof e.id==='number'))&&new Set(x.map(e=>e.id)).size===x.length;
/* 3.44.16(S54-03): 목록을 항목 단위로 합칠 때의 키 칸 — 보통 id, 마이 바차트 보기(views)는 이름(name) */
const KFL=(x,dp)=>(dp===0&&M3KEY==='views'&&Array.isArray(x)&&x.every(e=>PO(e)&&typeof e.name==='string')&&new Set(x.map(e=>e.name)).size===x.length)?'name':IDA(x)?'id':null;   // 3.44.17(S55-02): views는 빈 목록이어도 name
let M3SEQ=0,M3KEY='';const M3MAP=new Map(),M3RENK=new Set(['pats','blocks']);   // 3.44.14(S52-01) · 3.44.15(S53-02): 새 번호는 앱이 준 순번(편 P · 블록 B)에만   // 3.44.14(S52-01): 합치는 동안 새 번호를 줄 때 쓰는 순번(두 쪽 seq 중 큰 값부터)
function m3(b,l,s,dp,jb,jl,js){jb=jb!==undefined?jb:J3(b);jl=jl!==undefined?jl:J3(l);js=js!==undefined?js:J3(s);
  if(jl===js||js===jb)return {v:l,c:0};if(jl===jb)return {v:s,c:0};
  if(dp<5&&PO(l)&&PO(s)){const o={},bb=PO(b)?b:{};let c=0;for(const k of new Set(Object.keys(l).concat(Object.keys(s)))){const r=m3(bb[k],l[k],s[k],dp+1);c+=r.c;if(r.v!==undefined)o[k]=r.v;}return {v:o,c};}
  const kf=KFL(l,dp);if(dp<5&&kf&&kf===KFL(s,dp)){const K=e=>e[kf],bm=new Map((KFL(b,dp)===kf?b:[]).map(e=>[K(e),e])),sm=new Map(s.map(e=>[K(e),e])),lm=new Map(l.map(e=>[K(e),e])),out=[];let c=0;
    const ren=[];
    for(const e of l){const se=sm.get(K(e));if(kf==='id'&&dp===0&&M3RENK.has(M3KEY)&&!bm.has(e.id)&&se&&JSON.stringify(se)!==JSON.stringify(e)&&/^[PB]\d+$/.test(String(e.id))){out.push(se);ren.push(e);continue;}   // 두 창이 같은 번호로 서로 다른 새 항목을 만듦 → 둘 다 남기고 이 창 것에 새 번호
      const r=m3(bm.get(K(e)),e,se,dp+1);c+=r.c;if(r.v!==undefined)out.push(r.v);}
    if(ren.length){const all=new Set(l.concat(s).map(e=>String(e.id)));for(const e of ren){const pre=String(e.id).replace(/\d+$/,'');let id;do{id=pre+(++M3SEQ);}while(all.has(id));all.add(id);out.push(Object.assign({},e,{id}));M3MAP.set(String(e.id),id);M3REN++;}}
    for(const e of s)if(!lm.has(K(e))){const r=m3(bm.get(K(e)),undefined,e,dp+1);c+=r.c;if(r.v!==undefined)out.push(r.v);}return {v:out,c};}
  return {v:l,c:1};}
// d = 저장된 자료(loadDB가 막 읽은 것). DB에 합치고 BASE를 그 저장본으로. 반환 = 두 창이 같은 칸을 수정한 수
let M3REN=0;
function syncMerge(d){const f=fillDefaults(d),nb=new Map();let cf=0;M3SEQ=Math.max(DB.seq||0,f.seq||0,seqSeen());M3REN=0;M3MAP.clear();try{POPUI=JSON.parse(JSON.stringify(f.ui||null));}catch(e){}
  const ks=new Set();for(const k in DB)if(!RECK.has(k))ks.add(k);for(const k in f)if(!RECK.has(k))ks.add(k);
  for(const k of ks){const js=J3(f[k]),jb=BASE&&BASE.has(k)?BASE.get(k):J3(undefined),jl=J3(DB[k]);if(f[k]!==undefined)nb.set(k,js);
    if(js===jb||js===jl)continue;
    if(jl===jb){if(f[k]===undefined)delete DB[k];else DB[k]=f[k];continue;}
    M3KEY=k;const r=m3(BASE&&BASE.has(k)?JSON.parse(jb):undefined,DB[k],f[k],0,jb,jl,js);M3KEY='';cf+=r.c;if(r.v===undefined)delete DB[k];else DB[k]=r.v;}
  BASE=nb;DB.seq=Math.max(M3SEQ,DB.seq||0,f.seq||0);seqCast(DB.seq);if(M3MAP.size)m3Remap();
  try{mergeAdm(d.adm||{});}catch(e){}try{mergeShare(Object.assign({},d,{sales:d.sales||{},mkc:mkcRecs(null,d.mkCfg||{})}),1);}catch(e){}   // 3.44.9(S47-03): mkc = 시장 분석 설정도 항목별로
  dbBump();return cf;}
/* 3.44.15(S53-01): 합치며 이 창 항목에 새 번호를 줬으면, 이 창에서 보고 있던 선택 · 편집 중인 편을 새 번호로 옮기고 상세를 다시 그림(옛 번호는 이제 다른 창의 항목) */
function m3Remap(){try{if(sel&&sel.kind==='blk'&&M3MAP.has(String(sel.id)))sel=Object.assign({},sel,{id:M3MAP.get(String(sel.id))});
    if(editPid&&M3MAP.has(String(editPid)))editPid=M3MAP.get(String(editPid));if(drag)drag=null;if(swap&&swap.blk&&M3MAP.has(String(swap.blk)))swap=null;
    if(sel)renderDetail();}catch(e){}}
/* 3.44.15(S53-04): 보기 전용 분리 창에서 바뀐 화면 자료는 저장본으로 되돌리고 안내(남은 바차트 끌기 · 상세 단추 등 어느 경로든 dirty를 거침) */
let popUndoT=0;function popUndo(){noticeMsg('이 창은 보기 전용입니다(이 브라우저는 대체 저장) — 입력 · 수정은 원래 창에서 해 주세요. 변경한 내용은 되돌립니다.',1);
  clearTimeout(popUndoT);popUndoT=setTimeout(async()=>{try{const d=await loadDB(true);if(!d)return;const ui=DB.ui;DB=fillDefaults(d);if(ui)DB.ui=ui;BASE=baseSnap(DB);TABGEN=d.__g||0;LSLAST=d.__s;sel=null;drag=null;swap=null;dbBump();
    const t=popCur();if(t==='chart')refresh();else if(t==='dash'){try{renderDash();}catch(e){}}else if(t!=='msg'&&t!=='live')go(t);try{renderDetail();}catch(e){}}catch(e){}},50);}
function syncNote(cf){if(POP&&!cf)return;noticeMsg(cf?`다른 창에서 저장된 자료를 합쳤습니다 — 두 창에서 같은 칸(${cf}곳)을 수정해 이 창의 내용을 남겼습니다.`:'다른 창에서 저장된 자료를 합쳐 저장했습니다.',cf?1:0);}
/* 바뀐 출발 월만 저장 · 나머지 설정 · 스케줄은 db 한 덩어리(작음) */
async function saveSplit(){try{const R=await rvPass();if(typeof rv!=='undefined')rv.pend=R.pend;}catch(e){}
  const F=salesFlag(),all=F.SALL,months=all?null:new Set(F.SDM);F.SDM.clear();F.SALL=false;
  try{const puts={db:Object.assign({},DB,{ui:uiOut(),sales:{},chx:rvOutMap(DB.chx,RVF.chx,false),tgt:rvOutMap(DB.tgt,RVF.tgt,false)})},dels=[];
    if(all||months.size){const by={};for(const k in DB.sales){const m=smon(k);if(months&&!months.has(m))continue;(by[m]=by[m]||{})[k]=DB.sales[k];}
      const target=all?new Set([...Object.keys(by).map(m=>'sm:'+m),...SMK]):new Set([...months].map(m=>'sm:'+m));
      for(const key of target){const m=key.slice(3);if(by[m]){puts[key]=rvOutSales(by[m],false);SMK.add(key);}else{dels.push(key);SMK.delete(key);}}}
    const nb=baseSnap(DB),ok=await Store.setMany(puts,dels,TABGEN);if(ok){TABGEN++;BASE=nb;}else{if(months)months.forEach(m=>F.SDM.add(m));if(all)F.SALL=true;}return ok;}
  catch(e){if(months)months.forEach(m=>F.SDM.add(m));if(all)F.SALL=true;throw e;}}
// 기재 번호 바꾸기: 배정 · 블록 · 마이 바차트의 참조도 함께
function tailRename(d,o,id){for(const k in d.inst){const s=d.inst[k];if(s.t===o)s.t=id;if(s.t0===o)s.t0=id;}(d.blocks||[]).forEach(b=>{if(b.tail===o)b.tail=id;});if(d.ui&&d.ui.fT)d.ui.fT=d.ui.fT.map(x=>x===o?id:x);(d.views||[]).forEach(v=>{if(v.fT)v.fT=v.fT.map(x=>x===o?id:x);});}
function schMig(d,f){f=f||defaultDB();/* 3.29.4: 2026-12-01 운항 시작 노선(인천 · 제주–마카오, 대구–간사이–괌) · 12-18 인천–고베 추가, 지난 · 칭다오 12월 시각 변경.
      ① 기본값과 편명 · 구간 · 요일 · 시각이 똑같은 기존 줄(출처 무관, 종료일 없음)에는 기본값의 종료일만 넣음.
      ② 날짜가 붙은 새 기본 줄만 더함(직접 지운 기본 줄을 복원하지 않음). id는 고정값(시즌 포함)이라 팀 공유에서 겹치지 않음.
      ③ 3.29.5(S5-02): 새 줄이 같은 시즌 · 편명 · 출발 공항에서 요일과 기간이 겹치는 기존 줄(직접 수정한 줄 등)과 만나면 더하지 않고 d.schCx에 남겨 홈 · 스케줄에서 확인하게 함 */
    const key=p=>[p.sn,p.fn,p.fr,p.to,p.dow,p.dep,p.arr].join('|'),ex=new Map((d.pats||[]).map(p=>[key(p),p])),add=[];
    for(const p of f.pats){const e=ex.get(key(p));
      if(e){if(!e.et&&p.et)e.et=p.et;continue;}
      if(p.ef)add.push(p);}
    const sR=sn=>(d.seasons||[]).find(x=>x.id===sn)||{},rng=(p,S)=>[p.ef||S.from||'0000',p.et||S.to||'9999'],cx=d.schCx||[];
    for(const p of add){const S=sR(p.sn),[a,b]=rng(p,S),id='PS'+p.sn+p.fn.replace(/\W/g,'')+p.fr+p.to+p.dow+p.dep;if(d.pats.some(q=>q.id===id))continue;
      const hit=d.pats.find(q=>q.sn===p.sn&&q.fn===p.fn&&q.fr===p.fr&&[...String(q.dow)].some(c=>String(p.dow).includes(c))&&(()=>{const [c,e]=rng(q,S);return c<=b&&a<=e;})());
      if(hit){if(!cx.some(x=>x.k===id))cx.push({k:id,fn:p.fn,fr:p.fr,to:p.to,dow:p.dow,dep:p.dep,arr:p.arr,ef:p.ef,et:p.et||'',sn:p.sn,with:hit.id});continue;}
      d.pats.push(Object.assign({},p,{id}));}
    if(cx.length)d.schCx=cx;
    ['MFM','GUM','UKB','KIX'].forEach(c=>{if(!d.stn[c]&&STN0[c])d.stn[c]={n:STN0[c][0],z:STN0[c][1],kr:STN0[c][2]?1:0};});
    d.schV=1;return d;}
/* 3.44.18(S56-02): 마이 바차트 보기 — 이름이 없거나 겹치는 항목(옛 백업 등)에 정해진 규칙으로 이름을 붙여, 어느 창에서 읽어도 같은 이름 → 보기 단위 합치기 유지 */
function viewsFix(v){if(!Array.isArray(v))return [];const L=v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)),ok=x=>typeof x.name==='string'&&!!x.name.trim();
  const keep=new Set(),seen=new Set();for(const x of L)if(ok(x)&&!seen.has(x.name)){seen.add(x.name);keep.add(x);}   // 3.44.19(S57-02): 사용자가 붙인 이름(각 이름의 첫 항목)을 먼저 모두 확보
  const out=[];let n=0;for(const x of L){if(keep.has(x)){out.push(x);continue;}const b=ok(x)?x.name:'이름 없는 보기';let nm;do{n++;nm=b+' ('+n+')';}while(seen.has(nm));seen.add(nm);out.push(Object.assign({},x,{name:nm}));}
  return out;}
function fillDefaults(d){
  const sv0=d.schV,f=defaultDB();for(const k in f)if(d[k]===undefined)d[k]=f[k];for(const k in f.cfg)d.cfg[k]=Object.assign({},f.cfg[k],d.cfg[k]);d.ui=Object.assign({},f.ui,d.ui);d.views=viewsFix(d.views);
  if(!d.rev){/* v2.0 → v2.1: A330-200 6대, B737-8 9대 */
    if(!d.tails.some(t=>t.id==='332-06')){const i=d.tails.map(t=>t.type).lastIndexOf('A332');d.tails.splice(i+1,0,{id:'332-06',type:'A332',seats:246,cab:[18,0,228],base:'ICN'});}
    const x=d.tails.find(t=>t.id==='7M8-10'&&!t.user&&!t.known);if(x){d.tails=d.tails.filter(t=>t!==x);for(const k in d.inst){const s=d.inst[k];if(s.t==='7M8-10')delete s.t;if(s.t0==='7M8-10')delete s.t0;}d.blocks=d.blocks.filter(b=>b.tail!=='7M8-10');}
    d.rev=21;}
  if(!d.regFix){/* v3.8.3: 임시 번호(333-01 · 738-01 등)를 실제 등록부호로, B737-8 3대 추가(51대) */
    const has=new Set(d.tails.map(t=>t.id));
    for(const t of d.tails){const n=REG_MAP[t.id];if(!n||t.user||t.known||has.has(n))continue;tailRename(d,t.id,n);has.delete(t.id);has.add(n);t.id=n;t.known=1;}
    REGS.B38M.forEach(r=>{if(!has.has(r)){const i=d.tails.map(t=>t.type).lastIndexOf('B38M');d.tails.splice(i+1,0,{id:r,type:'B38M',seats:189,cab:[0,0,189],base:'ICN',known:1});has.add(r);}});
    d.regFix=1;}
  if((sv0||0)<1)schMig(d,f);
  return d;
}

/* ── 기간 계산과 편 생성 ── */
function refresh(opt){
  todoSoon();try{lvHistWatch();}catch(e){}const U=u();ws=l2u(zone(),dnum(U.start),0);H=U.days*1440;we=ws+H;
  legs=genLegs(ws-LOOK,we);
  if(U.autoAsg){const r=autoAssign(legs);if(r.n)dirty();}
  try{legs=lvApply(legs);}catch(e){}
  render(opt);
}
function axis(off,dTop,hTop,step){
  let h='',s=ws;const first=ws+(((-(ws+off))%1440)+1440)%1440,segs=[];
  for(let b=first;b<we;b+=1440){if(b>ws)segs.push([s,b]);s=b;}segs.push([s,we]);
  for(const [a,b] of segs){const d=new Date((a+off)*60000);h+=`<div class="dcell" style="top:${dTop}px;left:${px(a)}px;width:${(b-a)*ppm}px">${(b-a)*ppm>=64?`<span>${pad(d.getUTCDate())}${MON[d.getUTCMonth()]} ${DOW[d.getUTCDay()]}</span>`:(b-a)*ppm>=40?`<span>${pad(d.getUTCDate())} ${DOWK[d.getUTCDay()||7]}</span>`:(b-a)*ppm>=17?`<span style="padding:0 1px">${d.getUTCDate()}</span>`:''}</div>`;}
  for(let t=ws+(((-(ws+off))%60)+60)%60;t<we;t+=60){const hr=Math.floor(((((t+off)%1440)+1440)%1440)/60);if(step<24&&hr%step===0)h+=`<div class="hcell" style="top:${hTop}px;left:${px(t)}px">${pad(hr)}</div>`;}
  return h;
}
function barHTML(l,off,opt){
  const U=u(),x1=Math.max(0,px(l.dep)),x2=Math.min(W,px(l.arr)),w=Math.max(3,x2-x1),sales=U.view==='sales',cls=['bar','leg'];
  const seats=seatsOf(l),r=sales?salesRec(l):null;
  if(sales){const v=mval(l,r,U.metric);cls.push('sv',mcls(U.metric,v,r&&r.b>seats));}else cls.push('c-'+catOf(l));
  if(l.kind&&l.kind!=='S'){cls.push('k'+l.kind);if(l.cst==='Q')cls.push('tent');}else if(l.src==='U')cls.push('usr');if(l.dep<ws)cls.push('clipL');if(l.arr>we)cls.push('clipR');if(l.memo)cls.push('memo');
  if(l.tail0&&l.tail&&l.tail!==l.tail0&&!opt.tray)cls.push('swp');if(l.cnl)cls.push('cnl');
  if(V.flag[l.id]==='e')cls.push('err');else if(V.flag[l.id]==='w')cls.push('warn');
  {const cf=window.__crFill&&window.__crFill[l.id];if(cf)cls.push(cf==='f'?'crF':'crO');}   /* 3.53.0 승무원 편성 상태(● 완료 · ● 빈 자리) */
  if(sel&&sel.kind==='leg'&&sel.id===l.id)cls.push('sel');
  if(opt.dim||(U.focus&&DB.stn[U.tz]&&l.from!==U.tz&&l.to!==U.tz))cls.push('dim');
  const od=U.tmode==='utc'?0:U.tmode==='sel'?off:sOff(l.from,l.dep),oa=U.tmode==='utc'?0:U.tmode==='sel'?off:sOff(l.to,l.arr),num=l.fn.replace(/^TW/,'');let inner;
  if(sales){const v=mval(l,r,U.metric),p=fmtM(U.metric,v),lf=r&&r.b!=null?r.b/seats*100:null;
    const g=lf==null?'':`<span class="gauge" style="width:${Math.min(100,lf)}%"></span>`;
    inner=g+(w<40?(w<18?'':`<span class="mid"><b>${v==null?num:p.replace(/%p?/,'')}</b></span>`):opt.one&&w<72?`<span class="mid"><b>${num}</b><i>${p}</i></span>`:opt.one&&w<196?`<span class="mid"><b>${l.fn}</b><i>${p}</i></span>`:w<104?`<span class="mid"><b>${l.fn}</b><i>${p}</i></span>`:`<span class="mid"><b>${l.fn} · ${p}</b><i>${l.from}–${l.to} ${r&&r.b!=null?r.b+'/'+seats:'자료 없음'}</i></span>`);}
  else if(w<18)inner='';
  else if(w<40)inner=`<span class="mid"><b>${num}</b></span>`;
  else if(w<100)inner=`<span class="mid"><b>${l.fn}</b></span>`;
  else if(w<176)inner=`<span class="mid"><b>${l.fn}</b><i>${l.from}–${l.to}</i></span>`;
  else inner=`<span class="t">${l.from}<small>${hm(l.dep,od)}</small></span><span class="mid"><b>${l.fn}</b><i>${dur(blk(l))}</i></span><span class="t" style="text-align:right">${l.to}<small>${hm(l.arr,oa)}</small></span>`;
  const d=l.dep-l.dep0,gs=grpSum(l),chip=(d&&w>=18?`<em>${d>0?'+':'−'}${Math.abs(d)}</em>`:'')+(gs.n&&w>=10?(gs.nn?`<em class="nn">N${w>=30?gs.nn:''}</em>`:`<em class="gok">G</em>`):'')+(l.kind&&l.kind!=='S'&&w>=14?`<em class="kd k${l.kind}">${w>=34?KSHORT[l.kind]:KSHORT[l.kind][0]}</em>`:'');
  const lvb=opt.prn?'':(()=>{try{return lvBadge(l,w);}catch(e){return '';}})(),lvs=opt.prn||opt.tray?'':(()=>{try{return lvBarExtra(l,x1,w);}catch(e){return '';}})();
  if(opt.prn)return `<div class="${cls.filter(c=>c!=='sel').join(' ')}" style="left:${x1}px;width:${w}px${opt.top!=null?';top:'+opt.top+'px':''}">${inner}${chip}</div>`;
  const title=`${l.fn} ${l.from}–${l.to} (${l.date})${l.cnl?' [결항]':''}${l.kind&&l.kind!=='S'?`\n${KIND[l.kind]}${l.cst==='Q'?' · 협의 중':''}${l.cn?' · '+l.cn:''}`:''}\n출발 ${dtx(l.dep,0)}Z · ${hm(l.dep,sOff(l.from,l.dep))} LT\n도착 ${dtx(l.arr,0)}Z · ${hm(l.arr,sOff(l.to,l.arr))} LT\n비행 ${dur(blk(l))}${gs.n?`\n블록·인센티브 ${gs.tot}석${gs.nn?' (노네임 '+gs.nn+'석: '+gs.nm.join(', ')+')':' · 명단 OK'}`:''}${l.memo?'\n메모: '+l.memo:''}`;
  return `<div class="${cls.join(' ')}" data-id="${esc(l.id)}" data-kind="leg" style="left:${x1}px;width:${w}px${opt.top!=null?';top:'+opt.top+'px':''}" title="${esc(title)}" tabindex="0">${inner}${chip}</div>${lvb?`<div class="lvbx" style="left:${x1+w}px${opt.top!=null?';top:'+(opt.top-6)+'px':''}">${lvb}</div>`:''}${lvs}`;
}
/* 기재 한 줄(화면 · 인쇄 공용). P가 있으면 인쇄용 */
function tailRow(t,byT,vis,pass,off,bg,P){const U=u(),fR=U.fR;const all=(byT[t.id]||[]).sort((a,b)=>a.dep-b.dep);let r='';
      for(const l of vis)if(l.tail0===t.id&&(l.tail!==t.id||l.dep!==l.dep0)&&pass(l)){const a=Math.max(0,px(l.dep0)),b=Math.min(W,px(l.arr0));if(b>a)r+=`<div class="ghost" style="left:${a}px;width:${Math.max(4,b-a)}px">${b-a>44?l.fn:''}</div>`;}
      for(const b of DB.blocks)if(b.tail===t.id){const a=Math.max(0,px(b.s)),e=Math.min(W,px(b.e));if(e<=a)continue;
        r+=`<div class="blk ${b.kind==='AOG'?'aog':b.kind==='STBY'?'stby':''} ${sel&&sel.kind==='blk'&&sel.id===b.id?'sel':''}" data-id="${b.id}" data-kind="blk" style="left:${a}px;width:${e-a}px" title="${esc(b.label)}\n${dtx(b.s,0)}Z – ${dtx(b.e,0)}Z">${esc(b.label)}</div>`;}
      const act=all.filter(l=>!l.cnl);const shw=U.cnlRow&&!P?all.filter(l=>!l.cnl):all;
      if(!(fR&&!U.dim))for(let i=1;i<act.length;i++){const p=act[i-1],n=act[i],gp=n.dep-p.arr,wp=gp*ppm;if(gp>0&&wp>=26&&gp<=1440){const short=gp<minTurn(p,n,t);r+=`<div class="gap ${short?'short':''}" style="left:${px(p.arr)}px;width:${wp}px">${dur(gp)}</div>`;}}
      for(const l of shw){const ok=pass(l);if(!ok&&!U.dim)continue;r+=barHTML(l,off,{dim:!ok,prn:P,one:P&&P.one});}
      if(U.tline&&!P)r+=tlineHTML(shw.filter(l=>pass(l)||U.dim),off);
      const bh=act.reduce((s,l)=>s+Math.max(0,Math.min(we,l.arr)-Math.max(ws,l.dep)),0)/60/U.days;
  if(P)return `<div class="row"><div class="rhead"><span class="l1"><span class="reg ${t.known||t.user?'':'tmp'}">${esc(t.id)}</span><span class="tc">${TYPES[t.type].code}</span><small>${t.seats}석</small></span></div><div class="track" style="width:${W}px;${bg}">${r}</div></div>`;
  return `<div class="row" data-tail="${esc(t.id)}"><div class="rhead ${sel&&sel.kind==='tail'&&sel.id===t.id?'sel':''} ${swap&&swap.tail!==t.id?'swap-target':''}" data-tail="${esc(t.id)}" title="${t.known?'등록부호 확인됨':t.user?'직접 추가한 기재':'등록부호 미확인 — 임시 번호'} · 누르면 기재 정보를 수정할 수 있습니다"><span class="l1"><span class="reg ${t.known||t.user?'':'tmp'}">${esc(t.id)}</span><span class="tc">${TYPES[t.type].code}</span></span><small>${t.seats}석 · ${t.base} · 1일 ${bh.toFixed(1)}h</small></div><div class="track" style="width:${W}px;${bg}">${r}</div></div>`;}
/* 3.35.0: 바 아래 시각 줄 — 줄마다 마지막으로 적은 날짜와 다르면 「/일」을 붙임(첫 시각은 항상) */
function tlineHTML(ls,off){const U=u(),it=[],ofs=(st,t)=>U.tmode==='utc'?0:U.tmode==='sel'?off:sOff(st,t),CW=5.6;
  const add=(t,o,right,x)=>{const n=4,a=right?x-n*CW:x,b=right?x:x+n*CW,L=it[it.length-1];   // 날짜 꼬리(/일)는 아래에서 붙이므로 먼저 시각 4자로 자리 판단
    if(L&&a<L.b+3){if(L.right&&!right)it.pop();else return;}const P=it[it.length-1];if(P&&a<P.b+3)return;it.push({t,o,right,x,a,b});};
  for(const l of ls.slice().sort((a,b)=>a.dep-b.dep)){const x1=px(l.dep),x2=px(l.arr);if(x2<=0||x1>=W)continue;if(x1>=0)add(l.dep,ofs(l.from,l.dep),0,x1);if(x2<=W&&x2-x1>=34)add(l.arr,ofs(l.to,l.arr),1,x2);}
  let r='',last=null;for(let k=0;k<it.length;k++){const q=it[k],d=Math.floor((q.t+q.o)/1440),nx=it[k+1],pv=it[k-1],room=q.right?(!pv||pv.b+3<q.a-3*CW):(!nx||q.b+3*CW+3<nx.a);   // 다음 시각과 겹치지 않을 때만 「/일」
    let dd='';if(d!==last&&room){dd='/'+pad(new Date((q.t+q.o)*60000).getUTCDate());last=d;}
    r+=`<span class="tl${q.right?' r':''}" style="${q.right?'left:'+(q.x-70)+'px;width:70px':'left:'+q.x+'px'}">${hm(q.t,q.o)}${dd}</span>`;}
  return r;}
/* 3.35.0: 기종 묶음 끝의 결항 줄 — 결항 편을 기재 줄에서 빼 모아 봄(누르면 선택 · 「결항 취소」 가능, 끌기 없음) */
function cnlRowHTML(ts,byT,pass,off,bg){const U=u(),ids=new Set(ts.map(t=>t.id)),cl=[];for(const id of ids)for(const l of byT[id]||[])if(l.cnl&&(pass(l)||U.dim))cl.push(l);
  if(!cl.length)return '';cl.sort((a,b)=>a.dep-b.dep);const lanes=[];let r='';for(const l of cl){let k=lanes.findIndex(e=>e<=l.dep);if(k<0){k=lanes.length;lanes.push(0);}lanes[k]=l.arr+5;r+=barHTML(l,off,{top:5+k*31,dim:!pass(l)});}
  return `<div class="row cnlrow" data-cnl="1" style="height:${Math.max(1,lanes.length)*31+7}px"><div class="rhead"><span class="l1"><span class="reg">결항</span></span><small>${cl.length}편</small></div><div class="track" style="width:${W}px;${bg}">${r}</div></div>`;}
function fitHeight(){const dw=$('drawer');if($('pgChart').hidden)return;
  if(!u().tall&&window.innerWidth>760){const top=chart.getBoundingClientRect().top+window.scrollY,ex=$('legend').offsetHeight+$('notice').offsetHeight+28,h=Math.max(320,Math.floor(window.innerHeight-top-ex));chart.style.maxHeight=h+'px';dw.style.height=(h+$('legend').offsetHeight+6)+'px';}
  else{chart.style.maxHeight='';dw.style.height='';}}
function render(opt){
  opt=opt||{};const U=u(),hw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hw'))||150;
  if(U.fit)U.pph=Math.max(window.innerWidth<=760?14:1.5,Math.min(130,(chart.clientWidth-hw-2)/(U.days*24)));   // 휴대폰에서는 바가 선이 되지 않게 하한을 두고 좌우로 넘겨 봄
  ppm=U.pph/60;W=Math.round(H*ppm);$('zoom').value=Math.round(U.pph);{const z=$('zmVal');if(z){const fp=Math.max(.1,(chart.clientWidth-hw-2)/(U.days*24));z.textContent=Math.round(U.pph/fp*100)+'%';}$('zmFit').classList.toggle('on',!!U.fit);}
  const off=zoneOff(zone(),ws+H/2),step=U.pph>=30?1:U.pph>=17?2:U.pph>=9?3:U.pph>=5?6:U.pph>=2.6?12:24;
  V=validate(legs,ws,we);
  const vis=legs.filter(l=>l.arr>ws&&l.dep<we),fR=U.fR,pass=l=>!fR||fR.indexOf(rkey(l))>=0,byT={};
  vis.forEach(l=>{const k=(l.tail&&l.tail!=='TRAY'&&tailById(l.tail))?l.tail:'TRAY';(byT[k]=byT[k]||[]).push(l);});
  const sm=step*60,bg=`background-size:${step*U.pph}px 100%;background-position-x:${px(ws+(((-ws)%sm)+sm)%sm)}px`;
  let h=`<div class="inner" style="width:calc(var(--hw) + ${W}px)"><div class="axis"><div class="corner"><div>UTC</div><div class="lt">LT ${esc(zlabel())} <small>${U.tz==='UTC'?'':offTxt(off)}</small></div></div><div class="axtrack" style="width:${W}px"><div class="ltband"></div>${axis(0,0,17,step)}${axis(off,52,35,step)}</div></div><div class="body">`;
  let ov='';for(let b=ws+(((-ws)%1440)+1440)%1440;b<we;b+=1440)if(b>ws)ov+=`<div class="vline" style="left:${px(b)}px"></div>`;
  if(off!==0)for(let b=ws+(((-(ws+off))%1440)+1440)%1440;b<we;b+=1440)if(b>ws)ov+=`<div class="vline loc" style="left:${px(b)}px"></div>`;
  h+=`<div class="overlay" style="width:${W}px">${ov}</div>`;
  const now=Math.floor(Date.now()/60000);if(now>ws&&now<we)h+=`<div class="overlay front" style="width:${W}px"><div class="vline now" style="left:${px(now)}px"><i>지금 ${hm(now,0)}Z</i></div></div>`;
  let shown=0;
  for(const g of GROUPS){if(U.hide.indexOf(g)>=0)continue;let ts=DB.tails.filter(t=>t.type===g&&(!U.fT||U.fT.indexOf(t.id)>=0));if(fR&&!U.dim)ts=ts.filter(t=>(byT[t.id]||[]).some(pass));if(!ts.length)continue;const T=TYPES[g];
    h+=`<div class="grow" style="width:calc(var(--hw) + ${W}px)"><div class="gl">${T.name} <span class="mono">(${T.code})</span> <small>· ${ts.length}대</small></div></div>`;
    for(const t of ts){shown++;h+=tailRow(t,byT,vis,pass,off,bg);}
    if(U.cnlRow)h+=cnlRowHTML(ts,byT,pass,off,bg);}
  const tr=(byT.TRAY||[]).filter(l=>pass(l)||U.dim).sort((a,b)=>a.dep-b.dep),lanes=[];let trh='';
  for(const l of tr){let k=lanes.findIndex(e=>e<=l.dep);if(k<0){k=lanes.length;lanes.push(0);}lanes[k]=l.arr+5;trh+=barHTML(l,off,{tray:1,top:5+k*31,dim:!pass(l)});}
  h+=`<div class="grow" style="width:calc(var(--hw) + ${W}px)"><div class="gl">미배정 <small>· 편을 이 줄로 끌어다 놓으면 기재 배정이 해제됩니다</small></div></div>`;
  h+=`<div class="row tray" data-tail="TRAY" style="height:${Math.max(1,lanes.length)*31+7}px"><div class="rhead"><span class="l1"><span class="reg">미배정</span></span><small>${tr.length}편</small></div><div class="track" style="width:${W}px;${bg}">${trh}</div></div></div></div>`;
  chart.innerHTML=h;
  chart.querySelectorAll('.bar[data-id],.blk[data-id]').forEach(el=>el.addEventListener('pointerdown',onDown));
  chart.querySelectorAll('.rhead[data-tail]').forEach(el=>el.addEventListener('click',()=>onTail(el.dataset.tail)));
  const flt=fR||U.fT||U.hide.length,inView=l=>{if(!pass(l))return false;const t=l.tail&&l.tail!=='TRAY'&&tailById(l.tail);if(!t)return true;return (!U.fT||U.fT.indexOf(t.id)>=0)&&U.hide.indexOf(t.type)<0;};
  visF=flt?vis.filter(inView):vis;visK=legs.filter(l=>inWinP(l)&&(!flt||inView(l)));
  if(flt){const ids=new Set(visF.map(l=>l.id));VI=V.issues.filter(i=>i.ids.some(x=>ids.has(x)));}else VI=V.issues;
  renderKPI(shown);renderIssues();renderDetail();renderSales();renderLegend();renderStn();if(typeof crFillTick==='function')crFillTick(ws,we);
  $('undo').disabled=!UNDO.length;$('redo').disabled=!REDO.length;
  const sn=DB.seasons.filter(s=>dnum(s.from)<=dnum(U.start)+U.days-1&&dnum(s.to)>=dnum(U.start));
  $('seasonTag').textContent='바차트 표시 기간 '+U.start+(U.days>1?' ~ '+dstr(dnum(U.start)+U.days-1).slice(5):'')+' ('+U.days+'일) · '+(sn.length?sn.map(s=>s.id).join(' · ')+' 시즌':'시즌 스케줄 없음');document.querySelector('.brand').title=$('seasonTag').textContent;$('seasonTag').title=sn.map(s=>s.id+(s.name?' '+s.name:'')+' '+s.from+' ~ '+s.to).join(' / ');
}
function renderKPI(shown){
  let nsN=0;
  const inw=visK,on=inw.filter(l=>l.tail&&l.tail!=='TRAY'&&!l.cnl),dl=on.filter(l=>l.dep!==l.dep0),sw=on.filter(l=>l.tail0&&l.tail!==l.tail0),cn=inw.filter(l=>l.cnl),tr=inw.filter(l=>(!l.tail||l.tail==='TRAY')&&!l.cnl);
  const e=VI.filter(i=>i.sev==='e').length,w=VI.length-e;let seats=0,bkd=0,rev=0,hit=0,smp=0,gt=0,gn=0;
  inw.forEach(l=>{if(!l.cnl){const g=grpSum(l);gt+=g.tot;gn+=g.nn;}const r=salesRec(l);if(!r||r.b==null)return;if(r.smp)smp=1;if(l.cnl||!l.tail||l.tail==='TRAY'||l.dep!==l.dep0)hit+=r.b;if(l.cnl)return;seats+=seatsOf(l);bkd+=r.b;rev+=(r.rev||0)+(r.anc||0);});
  const k=(c,b,s)=>`<div class="kpi ${c}"><b${String(b).length>11?' style="font-size:12.5px"':''}>${b}</b><span>${s}</span></div>`,ex=smp?' (예시 포함)':'';
  $('kpis').innerHTML=k('',shown+' / '+DB.tails.length+'대','표시 / 전체 기재')+k('',on.length.toLocaleString()+'편','운항 편'+((nsN=on.filter(l=>l.kind&&l.kind!=='S').length)?` (부정기·전세 ${nsN})`:''))
    +k('sales',seats.toLocaleString()+'석','공급석')+k('sales',bkd.toLocaleString()+'명','예약'+ex)+k('sales',seats?Math.round(bkd/seats*100)+'%':'–','평균 예약률'+ex)+k('sales',!canRev()?'권한 없음':rev?(rev/1e8).toFixed(1)+'억':'–','예상 매출'+ex)
    +k('sales'+(gn?' bad':''),gt.toLocaleString()+' · '+gn.toLocaleString()+'석','블록·인센티브 · 노네임')
    +k(dl.length+sw.length+cn.length+tr.length?'caution':'',(dl.length+sw.length)+' · '+cn.length+' · '+tr.length,'변경 · 결항 · 미배정')+k(e?'bad':w?'caution':'good',e+' · '+w,'점검 오류 · 주의')+k(hit?'bad':'',hit.toLocaleString()+'명','변경 · 결항 영향 승객');
}
function renderIssues(){
  const el=$('issues'),ne=VI.filter(i=>i.sev==='e').length,nb=$('dwIssN');nb.textContent=VI.length?VI.length:'';nb.classList.toggle('w',!ne);if(!VI.length){el.innerHTML='<li class="okmsg" style="cursor:default">사용 중인 점검 항목에 해당하는 편이 없습니다.</li>';return;}
  const s=[...VI].sort((a,b)=>(a.sev==='e'?0:1)-(b.sev==='e'?0:1)).slice(0,300);
  // 「실시간으로 보기」에서는 실제 지연 · 결항 때문에 생긴 점검 결과를 따로 표시
  const lvI=i=>{if(!lvView())return false;return i.ids.some(id=>{const o=LV.recs[id];return o&&(o.st==='CNL'||Math.abs(lvDelay(o))>=otpMin());});};
  el.innerHTML=(lvView()?'<li class="lvnote" style="cursor:default">실시간 시각 기준 점검입니다. 「실시간 지연」 표시는 실제 지연 · 결항 때문에 계획상 같은 기재의 다음 편과 겹치거나 지상시간이 부족하게 된 경우입니다(계획 자체의 오류가 아님).</li>':'')+s.map(i=>`<li data-id="${esc(i.ids[i.ids.length-1])}"><span class="tag ${i.sev}">${i.sev==='e'?'오류':'주의'}</span>${lvI(i)?'<span class="tag lvt">실시간 지연</span>':''}<span>${esc(i.msg)}</span></li>`).join('');
  el.querySelectorAll('li[data-id]').forEach(li=>li.addEventListener('click',()=>{sel={kind:'leg',id:li.dataset.id};render();reveal(li.dataset.id);}));
}
function reveal(id){const el=[...chart.querySelectorAll('[data-id]')].find(x=>x.dataset.id===id);if(!el)return;const row=el.closest('.row');chart.scrollTo({left:Math.max(0,parseFloat(el.style.left)-220),top:Math.max(0,row.offsetTop-140),behavior:'smooth'});}
function renderDetail(){
  if(sel&&sel!==lastSelD){lastSelD=sel;if($('dw-det').hidden)drawerTab('det');if(document.body.classList.contains('dwoff')&&window.innerWidth>760)drawerShow(true);}
  const el=$('detail');
  if(swap){const l=legById(swap.leg);el.innerHTML=`<p><b>${l?l.fn:''}</b>부터 이후 편 전체를 교환할 기재를 차트 왼쪽 기재 칸에서 선택하세요.</p><div class="acts"><button class="btn" data-act="swapCancel">교환 취소</button></div>`;bindActs(el);return;}
  if(!sel){el.innerHTML='<p class="msg">편을 누르면 시각·좌석·예약이 표시되고, 예약 수와 메모를 바로 입력할 수 있습니다.<br>바를 가로로 끌면 시각 변경, 다른 기재 줄로 끌면 기재 변경입니다.<br>차트 왼쪽 기재 칸을 누르면 등록부호·좌석을 수정할 수 있습니다.<br>자세한 사용법은 오른쪽 위 「도움말」에 있습니다.</p>';return;}
  if(sel.kind==='leg'){const l=legById(sel.id);if(!l){el.innerHTML='<p class="msg">이 편은 지금 기간 밖에 있습니다.</p>';return;}
    const off=zoneOff(zone(),l.dep),t=l.tail&&tailById(l.tail),seats=seatsOf(l),d=l.dep-l.dep0,r=salesRec(l),my=V.issues.filter(i=>i.ids.indexOf(l.id)>=0&&i.tail!=='TRAY'),cab=t?t.cab:pcab(l),en=enteredRec(l)||{};
    const zl=u().tz!=='UTC'?` · ${esc(zlabel())} `:'';let sh='';
    if(r){const pc=(a,b)=>b?Math.round(a/b*100)+'%':'–',row=(k,v)=>v==null||v===''?'':`<dt>${k}</dt><dd>${v}</dd>`;
      sh=row('예약',r.b==null?null:`${r.b} / ${seats}석 · ${pc(r.b,seats)} · 잔여 ${seats-r.b}석${r.au!=null?' · 판매가능 '+r.au:''}`)
       +row('클래스',[r.j!=null&&cab[0]?`비즈니스 ${r.j}/${cab[0]}`:'',r.w!=null&&cab[1]?`프리미엄 ${r.w}/${cab[1]}`:'',r.y!=null?`이코노미 ${r.y}/${cab[2]}`:''].filter(Boolean).join(' · ')||null)
       +row('구성',[r.g!=null?`단체 ${r.g}명(${pc(r.g,r.b)})`:'',r.con!=null?`환승 ${r.con}명`:'',r.wl?`대기 ${r.wl}명`:''].filter(Boolean).join(' · ')||null)
       +row('발권',r.tk==null?null:`${r.tk}명 · 발권률 ${pc(r.tk,r.b)}`)
       +row('판매 경로',r.dir==null&&r.agt==null?null:`직판 ${r.dir==null?'–':r.dir} · 간판 ${r.agt==null?'–':r.agt}`)
       +row('운임·매출',!canRev()||(r.fr==null&&r.rev==null)?null:`평균운임 ${won(r.fr)}원 · 여객 ${won(r.rev)}원${r.anc!=null?' · 부가 '+won(r.anc)+'원':''}`)
       +row('비교',[r.tg!=null?`목표 ${r.tg}% (${fmtM('tgt',mval(l,r,'tgt'))})`:'',r.ly!=null?`전년 ${r.ly}명 (${fmtM('yoy',mval(l,r,'yoy'))})`:'',r.pu!=null?`최근 7일 ${sgn(r.pu)}명`:''].filter(Boolean).join(' · ')||null)
       +row('자료 기준',r.smp?'예시값(임의 생성) — 아래에 입력하면 실제 값으로 변경됩니다':`${r.snap} 기준 · 누적 ${r.nsnap}회`);}
    el.innerHTML=`<dl class="dl">
      <dt>편</dt><dd><b>${l.fn}</b> ${l.from} ${esc(DB.stn[l.from].n)} → ${l.to} ${esc(DB.stn[l.to].n)} · ${l.date} ${DOWK[isoDow(dnum(l.date))]}${l.cnl?' · 결항':''}</dd>
      <dt>출발</dt><dd>${dtx(l.dep,0)}Z · ${l.from} ${hm(l.dep,sOff(l.from,l.dep))} LT${zl?zl+hm(l.dep,off):''}</dd>
      <dt>도착</dt><dd>${dtx(l.arr,0)}Z · ${l.to} ${hm(l.arr,sOff(l.to,l.arr))} LT${zl?zl+hm(l.arr,off):''}</dd>
      <dt>비행시간</dt><dd>${dur(blk(l))}${d?` · 계획 대비 ${d>0?'+':'−'}${Math.abs(d)}분`:''}</dd>
      <dt>기재</dt><dd>${t?esc(t.id)+' '+TYPES[t.type].name+' '+t.seats+'석':'미배정'}${l.tail0&&l.tail!==l.tail0?` (처음 배정 ${esc(l.tail0)})`:''} · 계획 기종 ${PTY[l.ty]}</dd>
      ${l.kind&&l.kind!=='S'?`<dt>운항 구분</dt><dd style="font-family:var(--f-ui)"><span class="kdtag k${l.kind}">${esc(kindNm(l))}</span> ${l.cst==='Q'?'<span class="st-nn">협의 중</span>':'확정'}${l.cn?' · 계약처 '+esc(l.cn):''}${l.kind==='C'?' · 계약 좌석 '+(l.cs!=null?l.cs+'석':'전 좌석'):''}${l.kind==='C'&&l.camt!=null&&canRev()?' · 계약 금액 '+won(l.camt)+'원':''}</dd>`:''}
      ${sh||`<dt>영업</dt><dd>${l.kind==='F'?`페리(승객 없음) — 승무원은 기장 · 부기장${l.fcc?' + 객실승무원':'만'}`:'자료 없음'}</dd>`}
      ${(()=>{const xs=grpFor(l);return xs.length?`<dt>블록·인센티브</dt><dd style="font-family:var(--f-ui)">${xs.map(x=>`${GTY[x.g.ty]} ${esc(x.g.nm||'(이름 없음)')} ${x.s}석 · ${x.ok?'<span class="st-ok">명단 OK</span>':'<span class="st-nn">노네임</span>'}`).join('<br>')}</dd>`:'';})()}
      ${l.memo?`<dt>메모</dt><dd style="font-family:var(--f-ui)">${esc(l.memo)}</dd>`:''}
      ${miniCurve(l)}
      ${lvDetail(l)}
      ${my.length?`<dt>점검</dt><dd style="font-family:var(--f-ui)">${my.map(i=>`<span class="tag ${i.sev}">${i.sev==='e'?'오류':'주의'}</span> ${esc(i.msg)}`).join('<br>')}</dd>`:''}
    </dl>
    <div id="crLegBox" class="crleg" data-k="${esc(l.id)}"></div>
    <div class="detail-edit">
      <div class="fields"><label class="fld"><span>예약(명)</span><input type="number" id="qB" min="0" value="${en.b==null?'':en.b}"></label><label class="fld"><span>목표(%)</span><input type="number" id="qT" min="0" max="130" value="${en.tg==null?'':en.tg}"></label><label class="fld fgrow"><span>메모</span><input type="text" id="qM" value="${esc(l.memo||'')}" placeholder="예: 기재 변경 예정"></label><button class="btn pri" data-act="lsave">저장</button><button class="btn" data-act="gopen">블록 · 인센티브</button></div>
      <div class="acts"><button class="btn sm" data-act="d-15">−15분</button><button class="btn sm" data-act="d15">+15분</button><button class="btn sm" data-act="d30">+30분</button><button class="btn sm" data-act="d60">+60분</button>
      <button class="btn sm" data-act="cnl">${l.cnl?tL('결항 취소','Undo cancellation'):tL('결항','Cancel flight')}</button><button class="btn sm" data-act="tray">미배정 처리</button>
      <button class="btn sm" data-act="hist">변경 이력</button><button class="btn sm" data-act="alt">대체편 조회</button>${canPage('fare')?'<button class="btn sm" data-act="fare">운임 조회</button>':''}<button class="btn sm" data-act="swap">이 편부터 기재 교환</button><button class="btn sm" data-act="orig">계획 복원</button></div></div>`;if(typeof crLegLoad==='function')crLegLoad(l);}
  else if(sel.kind==='blk'){const b=DB.blocks.find(x=>x.id===sel.id);if(!b){el.innerHTML='';return;}
    el.innerHTML=`<dl class="dl"><dt>블록</dt><dd>${esc(b.label)}</dd><dt>기재</dt><dd>${esc(b.tail)}</dd><dt>기간</dt><dd>${dtx(b.s,0)}Z – ${dtx(b.e,0)}Z (${dur(b.e-b.s)})</dd></dl><div class="acts"><button class="btn sm" data-act="b-60">1시간 줄이기</button><button class="btn sm" data-act="b60">1시간 늘리기</button><button class="btn sm" data-act="b1440">1일 늘리기</button><button class="btn sm danger" data-act="bdel">블록 삭제</button>${b.kind!=='STBY'?'<button class="btn sm pri" data-act="aog">AOG 대응안</button>':''}</div>`;}
  else{const t=tailById(sel.id);if(!t){el.innerHTML='';return;}const ls=legs.filter(l=>l.tail===t.id&&!l.cnl&&l.arr>ws&&l.dep<we).sort((a,b)=>a.dep-b.dep),c=t.chk||{};
    el.innerHTML=`<dl class="dl"><dt>기재</dt><dd><b>${esc(t.id)}</b> ${TYPES[t.type].name} · ${t.seats}석 · 베이스 ${t.base}</dd><dt>이 기간</dt><dd>${ls.length}편 · 비행 ${dur(ls.reduce((a,l)=>a+blk(l),0))}</dd><dt>동선</dt><dd>${ls.length?ls[0].from+' → '+ls.map(l=>l.to).join(' → '):'편 없음'}</dd></dl>
      <div class="detail-edit">
      <div class="fields"><label class="fld"><span>등록부호</span><input type="text" id="eReg" value="${esc(t.id)}"></label><label class="fld"><span>베이스</span><input type="text" id="eBase" value="${esc(t.base)}" maxlength="3" style="width:70px"></label>
        <label class="fld"><span>비즈니스</span><input type="number" id="eJ" value="${t.cab[0]}" min="0" style="width:74px"></label><label class="fld"><span>프리미엄</span><input type="number" id="eW" value="${t.cab[1]}" min="0" style="width:74px"></label><label class="fld"><span>이코노미</span><input type="number" id="eY" value="${t.cab[2]}" min="0" style="width:74px"></label></div>
      <div class="fields"><label class="fld"><span>도입일</span><input type="date" id="eIn" value="${t.in||''}"></label><label class="fld"><span>반납일</span><input type="date" id="eOut" value="${t.out||''}"></label><label class="fld"><span>정비 기준일</span><input type="date" id="eAs" value="${c.asOf||''}"></label><label class="fld"><span>누적 비행시간</span><input type="number" id="eFh" value="${c.fh==null?'':c.fh}" min="0"></label></div>
      <div class="acts"><button class="btn pri" data-act="tsave">기재 정보 저장</button><button class="btn" data-act="tonly">해당 기재만 표시</button><button class="btn" data-act="aog">AOG 대응안</button>${legs.some(l=>l.tail===t.id)?'':'<button class="btn danger" data-act="tdel">기재 삭제</button>'}<span class="msg" id="eMsg"></span></div></div>`;}
  bindActs(el);
}
function bindActs(el){el.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.act)));}
async function act(a){
  if(a==='bdel'&&!(await ask('이 정비 · 예비 블록을 '+DELQ)))return;if(a==='tdel'&&!(await ask(`기재 ${sel&&sel.id||''} — ${DELQ} 그 기재의 편은 다시 자동 배정됩니다.`)))return;
  if(a==='swapCancel'){swap=null;render();return;}if(!sel)return;
  if(a==='aog'){if(sel.kind==='blk'){const b=DB.blocks.find(x=>x.id===sel.id);if(b)openAog({tid:b.tail,s:b.s,e:b.e,blk:b.id});}else if(sel.kind==='tail')openAog({tid:sel.id});return;}
  if(sel.kind==='leg'){const l=legById(sel.id);if(!l)return;
    if(a==='gopen'){openG(l);return;}
    if(a==='alt'){openAlt(l);return;}
    if(a==='fare'){fareLeg=l;go('fare');return;}
    if(a==='hist'){openHist(l);return;}
    if(a==='swap'){if(!l.tail||l.tail==='TRAY')return;swap={leg:l.id,tail:l.tail};render();return;}
    if(a==='lsave'){if(!canEdit(l.from,l.to)){saveMsg('이 편은 입력 권한이 없습니다',1);return;}const b=$('qB').value,t=$('qT').value;const en0=enteredRec(l)||{},nb=b===''?null:Math.max(0,Math.round(+b)),nt=t===''?null:+t;if(nb!==(en0.b==null?null:en0.b)||nt!==(en0.tg==null?null:en0.tg)){if(!recCan('bkg')){saveMsg(recNo(),1);return;}setBooked(l,{b:nb,tg:nt},today());}const mm=$('qM').value.trim();if(mm!==(l.memo||'')){if(!recCan('memo')){saveMsg(recNo(),1);return;}DB.memo[l.id]={m:mm,u:mkcU(DB.memo[l.id]),by:u().me||''};}dirty();refresh();return;}
    if(lvView()&&/^(d-?\d+|cnl|tray|swap|orig)$/.test(a)){saveMsg('「실시간으로 보기」에서는 계획을 변경할 수 없습니다. 바차트 위 「실시간」을 「표시」로 변경한 후 수정하세요.',true);return;}
    begin();
    if(/^d-?\d+$/.test(a))moveLegs(legs,[l.id],Number(a.slice(1)),null);
    else if(a==='cnl')setI(l.id,{c:l.cnl?0:1});
    else if(a==='tray')setI(l.id,{t:'TRAY'});
    else if(a==='orig')setI(l.id,{dt:0,c:0,t:l.tail0&&tailById(l.tail0)?l.tail0:l.tail});
    end();dirty();refresh();if(a==='cnl'||/^d-?\d+$/.test(a)){try{msgLeg(a,l);}catch(e){}}   /* 3.38.0: 업무 연락 「운항 상황」 카드 */
    return;}
  if(sel.kind==='blk'){const b=DB.blocks.find(x=>x.id===sel.id);if(!b)return;begin();
    if(a==='bdel'){toTrash('blk',`정비 · 예비 블록 ${b.tail}`,b);DB.blocks=DB.blocks.filter(x=>x!==b);sel=null;}else if(a==='b60')b.e+=60;else if(a==='b1440')b.e+=1440;else if(a==='b-60')b.e=Math.max(b.s+60,b.e-60);
    end();dirty();refresh();return;}
  const t=tailById(sel.id);if(!t)return;
  if(a==='tonly'){u().fT=[t.id];fillPickers();dirty();refresh();return;}
  if(a==='tdel'){toTrash('tail',`기재 ${t.id}`,{t,blocks:DB.blocks.filter(x=>x.tail===t.id)});DB.tails=DB.tails.filter(x=>x!==t);sel=null;fillSelects();fillPickers();dirty();refresh();return;}
  if(a==='tsave'){const id=$('eReg').value.trim().toUpperCase(),m=$('eMsg'),base=$('eBase').value.trim().toUpperCase();
    if(!id||id==='TRAY'||(id!==t.id&&tailById(id))){m.textContent='등록부호가 비어 있거나 이미 등록되어 있습니다.';return;}if(!DB.stn[base]){m.textContent='베이스 공항 코드를 확인해 주세요.';return;}
    const cab=[+$('eJ').value||0,+$('eW').value||0,+$('eY').value||0];if(cab[0]+cab[1]+cab[2]<=0){m.textContent='좌석 수를 입력해 주세요.';return;}
    if(id!==t.id){const o=t.id;for(const k in DB.inst){const s=DB.inst[k];if(s.t===o)s.t=id;if(s.t0===o)s.t0=id;}DB.blocks.forEach(b=>{if(b.tail===o)b.tail=id;});if(u().fT)u().fT=u().fT.map(x=>x===o?id:x);DB.views.forEach(v=>{if(v.fT)v.fT=v.fT.map(x=>x===o?id:x);});t.id=id;t.known=1;UNDO.length=0;REDO.length=0;}
    t.base=base;t.cab=cab;t.seats=cab[0]+cab[1]+cab[2];t.in=$('eIn').value||'';t.out=$('eOut').value||'';
    t.chk=$('eAs').value?{asOf:$('eAs').value,fh:+$('eFh').value||0}:null;sel={kind:'tail',id:t.id};fillSelects();fillPickers();dirty();refresh();}
}
function onTail(tid){
  if(swap){if(tid!==swap.tail){begin();swapFrom(legs,swap.leg,tid);end();dirty();sel={kind:'leg',id:swap.leg};}swap=null;refresh();return;}
  sel={kind:'tail',id:tid};$('bTail').value=tid;render();
}
function renderLegend(){$('legend').innerHTML=legendHTML();}
// 실시간이 켜져 있으면 바 아래 색 띠 · 꼬리표의 뜻도 범례에
function lvLegend(){if(typeof lvMode!=='function'||!lvMode())return '';const st=c=>`<i class="lgs" style="background:${c}"></i>`,bd=(c,t)=>`<em class="lgb" style="background:${c}">${t}</em>`;
  return `<span class="lglv"><b>실시간${lvView()?'(실시간 시각으로 보기)':''}</b></span><span>${st('#2e9d62')}정시</span><span>${st('#e09a1a')}${otpMin()}분+ 지연</span><span>${st('#d0453b')}60분+ 지연</span><span>${st('repeating-linear-gradient(45deg,#d0453b 0 4px,transparent 4px 7px)')}결항</span><span>${bd('#e09a1a','+25')} 지연(분)</span><span>${bd('#d0453b','결항')}${bd('#d0453b','회항')}</span><span>${bd('#2e9d62','✓')} 출발 · 도착함</span><span>${bd('#6b4fbb','기재')} 실제 투입 항공기(등록부호)가 계획과 다름</span>`;}
function legendHTML(P){
  const sw=(c,b)=>`<span class="sw" style="background:${c};border-color:${b}"></span>`,U=u();
  if(U.view==='sales'){const M=METRICS[U.metric],th=M[2],un=M[1];
    return `<span><b>${M[0]}</b></span><span>${sw('#fbe3df','#de8c82')}${th[0]}${un} 미만</span><span>${sw('#fff0cf','#dcb14e')}${th[0]}~${th[1]}${un}</span><span>${sw('#e6f3d9','#93bd6a')}${th[1]}~${th[2]}${un}</span><span>${sw('#d6efdf','#55ab7e')}${th[2]}${un} 이상</span>${U.metric==='lf'?`<span>${sw('#e9e2fb','#8b6fd6')}좌석 초과</span>`:''}<span>${sw('#f1f3f6','#b8c0cc')}자료 없음</span><span>바 안의 진한 띠 = 예약률</span><span style="color:#c8281c">N숫자 = 노네임 좌석</span><span style="color:#177a55">G = 명단 OK 단체</span>${lvLegend()}${P?'':'<button class="btn sm lgh" data-hgo="bar">바 읽는 법 ?</button>'}`;}
  return `<span>${sw('var(--dom)','var(--dom-b)')}국내</span><span>${sw('var(--reg)','var(--reg-b)')}단거리(4시간 미만)</span><span>${sw('var(--mid)','var(--mid-b)')}중거리</span><span>${sw('var(--lh)','var(--lh-b)')}장거리(7시간 이상)</span><span>왼쪽 굵은 띠 = 계획에서 기재를 변경한 편</span><span>주황 숫자 = 변경 시간(분)</span><span>점선 빈 칸 = 원래 자리</span><span>검은 모서리 = 메모</span><span style="color:#c8281c">N숫자 = 노네임 좌석</span><span style="color:#177a55">G = 명단 OK 단체</span><span>바 사이 숫자 = 지상시간</span><span><b class="kdtag kC">전세</b> <b class="kdtag kX">부정기</b> <b class="kdtag kF">페리</b> = 부정기 · 전세 편(굵은 테두리, 빗금은 협의 중)</span><span>점선 세로줄 = 현지 자정</span>${P?'':'<span style="color:#e0457b">분홍 선 = 지금</span>'}${lvLegend()}${P?'':'<button class="btn sm lgh" data-hgo="bar">바 읽는 법 ?</button>'}${window.__crFill&&Object.keys(window.__crFill).length?'<span><i class="crdot f"></i>승무원 편성 완료</span><span><i class="crdot o"></i>승무원 빈 자리</span>':''}`;
}
function renderSales(){
  if($('entry').hidden||$('enXl').hidden)return;
  const U=u(),m={},keyf={fn:l=>l.fn+' '+l.from+'–'+l.to,route:l=>l.from+'–'+l.to,date:l=>l.date+' '+DOWK[isoDow(dnum(l.date))],type:l=>{const t=l.tail&&tailById(l.tail);return t?TYPES[t.type].name:'미배정';}}[U.grp]||(l=>l.fn);
  visK.filter(l=>!l.cnl).forEach(l=>{const k=keyf(l),a=m[k]=m[k]||{k,n:0,seats:0,b:0,tg:0,tgs:0,ly:0,lyb:0,pu:0,g:0,tk:0,rev:0,anc:0,frn:0,frs:0,gt:0,gn:0};a.n++;const gq=grpSum(l);a.gt+=gq.tot;a.gn+=gq.nn;const r=salesRec(l);if(!r||r.b==null)return;const s=seatsOf(l);a.seats+=s;a.b+=r.b;
    if(r.tg!=null){a.tg+=r.tg*s;a.tgs+=s;}if(r.ly!=null){a.ly+=r.ly;a.lyb+=r.b;}a.pu+=r.pu||0;a.g+=r.g||0;a.tk+=r.tk||0;a.rev+=r.rev||0;a.anc+=r.anc||0;if(r.fr!=null){a.frs+=r.fr*r.b;a.frn+=r.b;}});
  const lfO=r=>r.seats?r.b/r.seats*100:1e9,tgO=r=>r.tgs&&r.seats?r.b/r.seats*100-r.tg/r.tgs:1e9;
  const rows=Object.values(m).sort(U.srt==='lf'?(a,b)=>lfO(a)-lfO(b):U.srt==='tgt'?(a,b)=>tgO(a)-tgO(b):U.srt==='left'?(a,b)=>(b.seats-b.b)-(a.seats-a.b):(a,b)=>a.k<b.k?-1:1),tot={k:'합계',n:0,seats:0,b:0,tg:0,tgs:0,ly:0,lyb:0,pu:0,g:0,tk:0,rev:0,anc:0,frn:0,frs:0,gt:0,gn:0};
  rows.forEach(r=>{for(const k in tot)if(k!=='k')tot[k]+=r[k];});
  const rvS=canRev(),cl=v=>v==null?'':v<0?'neg':v>0?'pos':'',line=r=>{const lf=r.seats?r.b/r.seats*100:null,tgd=r.tgs&&lf!=null?lf-r.tg/r.tgs:null,yoy=r.ly?(r.lyb/r.ly-1)*100:null;
    return `<tr${r.k==='합계'?' style="font-weight:700;background:#f7f9fc"':''}><td>${esc(r.k)}</td><td>${r.n}</td><td>${r.seats.toLocaleString()}</td><td>${r.b.toLocaleString()}</td><td>${lf==null?'–':Math.round(lf)+'%'}</td><td>${r.seats?(r.seats-r.b).toLocaleString():'–'}</td><td class="${cl(tgd)}">${tgd==null?'–':sgn(tgd)+'%p'}</td><td class="${cl(yoy)}">${yoy==null?'–':sgn(yoy)+'%'}</td><td>${r.b?sgn(r.pu):'–'}</td><td>${r.gt||'–'}</td><td class="${r.gn?'neg':''}">${r.gn||'–'}</td><td>${r.b?Math.round(r.g/r.b*100)+'%':'–'}</td><td>${r.b?Math.round(r.tk/r.b*100)+'%':'–'}</td>${rvS?`<td>${r.frn?won(r.frs/r.frn):'–'}</td><td>${r.rev?(r.rev/1e6).toFixed(1):'–'}</td><td>${r.anc?(r.anc/1e6).toFixed(1):'–'}</td>`:''}</tr>`;};
  $('salesTbl').innerHTML=`<tr><th>${{fn:'편',route:'노선',date:'출발일(현지)',type:'기종'}[U.grp]}</th><th>편수</th><th>공급석</th><th>예약</th><th>예약률</th><th>잔여석</th><th>목표 대비</th><th>전년 대비</th><th>7일 예약 증감</th><th>블록·인센<br>(석)</th><th>노네임<br>(석)</th><th>단체 비중</th><th>발권률</th>${rvS?'<th>평균운임</th><th>여객매출<br>(백만원)</th><th>부가매출<br>(백만원)</th>':''}</tr>`+(rows.length?line(tot):'')+rows.map(line).join('');
  $('salesSrc').textContent=Object.keys(DB.sales).length?(U.sample?'— 입력 자료 + 미입력 편은 예시값':'— 입력 자료 기준'):(U.sample?'— 현재는 임의로 생성한 예시값입니다':'— 자료 없음');
}
/* 글자 복사: 새 방식이 막히면 예전 방식 */
function clip(txt){const old=()=>new Promise((ok,no)=>{try{const a=document.createElement('textarea');a.value=txt;a.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(a);a.select();const r=document.execCommand('copy');a.remove();r?ok():no();}catch(e){no(e);}});
  return navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt).catch(old):old();}
/* ── 예약 입력 창 ── */
const en={legs:[],rows:[]};
const SC={fr:1000,rev:10000,anc:10000};
function enUnitOf(){const it=$('enItem').value;return it==='b'?$('enUnit').value:it==='tg'?'pct':it==='fr'?'천원':SC[it]?'만원':'pax';}
const unitTxt=()=>{const x=enUnitOf();return x==='pct'?'%':x==='pax'?'명':x;};
function renderEntry(){
  if(!$('enLed').hidden){renderLed();return;}if(!$('enSt').hidden){renderEnSt();return;}
  const E=u().en,st=$('enStn').value,q=$('enQ').value.trim().toUpperCase(),rq=(m=>m?rkOf(m[1],m[2]):'')(/^([A-Z]{3})\s*[–\-~ ]\s*([A-Z]{3})$/.exec(q)),ty=$('enTy').value,start=$('enStart').value||u().start;let end=$('enEnd').value;
  if(!end||end<start){end=dstr(dnum(start)+13);$('enEnd').value=end;}
  const item=$('enItem').value,unit=enUnitOf(),tyCol=$('enTyCol').checked,grp=item==='grp',d0=dnum(start),days=dnum(end)-d0+1;
  Object.assign(E,{stn:st,ty,item,unit:$('enUnit').value,tyCol:tyCol?1:0});$('enUnit').disabled=item!=='b';$('enBulk').querySelectorAll('input,button').forEach(x=>x.disabled=grp);
  const dates=[];for(let i=0;i<days;i++)dates.push(dstr(d0+i));
  en.legs=genLegs((d0-1)*1440,(d0+days+1)*1440).filter(l=>l.date>=dates[0]&&l.date<=dates[days-1]);
  const rows={};en.legs.forEach(l=>{if(st&&l.from!==st&&l.to!==st)return;if(ty&&(ty==='W'?l.ty==='NB':l.ty!==ty))return;if(q&&(rq?rkOf(l.from,l.to)!==rq:(l.fn+' '+l.from+' '+l.to).indexOf(q)<0))return;
    const k=l.fn+'|'+l.from,r=rows[k]=rows[k]||{fn:l.fn,from:l.from,to:l.to,ty:l.ty,clk:hm(l.dep0,sOff(l.from,l.dep0)),by:{}};r.by[l.date]=l;});
  const other=r=>st?(r.from===st?r.to:r.from):[r.from,r.to].sort().join('');
  const dir=r=>st?(r.from===st?0:1):(isKR(r.from)&&!isKR(r.to)?0:isKR(r.to)&&!isKR(r.from)?1:0);   // 같은 노선은 한국 출발 → 한국 도착 순(3.25.6)
  en.rows=Object.values(rows).sort((a,b)=>other(a)<other(b)?-1:other(a)>other(b)?1:(dir(a)-dir(b))||(a.clk<b.clk?-1:a.clk>b.clk?1:0));
  const list=en.rows.slice(0,Math.max(5,Math.floor(9000/days)));let cnt=0,gN=0;
  const val=l=>{const v=enDisp(l,item,unit);if(v==null)return '';cnt++;return v;};en.dates=dates;en.list=list;en.item=item;en.unit=unit;
  const nowT=Date.now(),me=u().me,fresh=l=>{const e=enteredRec(l);return e&&e.u&&e.by&&e.by!==me&&nowT-e.u<600000?' fresh':'';};
  const role=myRole(),ms=myStn();$('enRo').hidden=role==='A'||(role==='E'&&!ms);$('enRo').textContent=role==='V'?'현재는 조회만 가능합니다. 입력하려면 오른쪽 「입력자」 단추를 눌러 등록된 이름으로 로그인하세요.':ms?`담당 공항(${ms.join(', ')}) 편만 입력할 수 있습니다. 다른 편은 잠겨 있습니다.`:'';
  const ph=l=>{if(item!=='b'||!u().sample)return '';const r=sampleRec(l);return unit==='pct'?Math.round(r.b/seatsOf(l)*100):r.b;};
  const who=l=>{const e=enteredRec(l);if(!e||!e.u)return '';const d=new Date(e.u);return `${e.by||'이름 없음'} · ${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())} 입력`;};
  const cell=(r,i,d,c)=>{const l=r.by[d];if(!l)return '<td class="c" style="color:#b8c0cc">·</td>';const g=grpSum(l);if(g.n)gN++;
    if(grp)return `<td class="c"><button class="gcell ${g.n?(g.nn?'nn':'ok'):''}" data-g="${esc(l.id)}" title="${g.n?esc(grpFor(l).map(x=>GTY[x.g.ty]+' '+(x.g.nm||'')+' '+x.s+'석 '+(x.ok?'OK':'노네임')).join(' / ')):'눌러서 블록 · 인센티브 포함'}" aria-label="${r.fn} ${d} 블록 인센티브">${g.n?g.tot+'석'+(g.nn?' N'+g.nn:' OK'):'＋'}</button></td>`;
    const v=val(l),gt=g.n?`블록·인센티브 ${g.tot}석${g.nn?' (노네임 '+g.nn+'석)':' · 명단 OK'}`:'',t=[who(l),gt].filter(Boolean).join(' / ');
    return `<td class="c ${g.n?'hg'+(g.nn?' nn':''):''}"><input type="text" inputmode="decimal" autocomplete="off" data-k="${esc(l.id)}" data-r="${i}" data-c="${c}" value="${v}" placeholder="${ph(l)}" class="${v===''?'':'has'}${fresh(l)}" title="${esc(t)}" aria-label="${r.fn} ${d}" ${canEdit(l.from,l.to)?'':'disabled'}></td>`;};
  $('enTbl').innerHTML=`<tr><th class="k k0">편명</th><th class="k k1">구간</th><th class="k k2">출발<br>(현지)</th>${tyCol?'<th class="k k3">기종</th>':''}<th>일괄</th>${dates.map(d=>{const w=isoDow(dnum(d));return `<th class="${w>=6?'we':''}">${d.slice(5)}<br>${DOWK[w]}</th>`;}).join('')}</tr>`+list.map((r,i)=>`<tr><td class="k k0">${r.fn}</td><td class="c mono k k1">${r.from}–${r.to}</td><td class="c mono k k2">${r.clk.slice(0,2)}:${r.clk.slice(2)}</td>${tyCol?`<td class="c k k3">${PTY[r.ty]||r.ty}</td>`:''}<td class="c">${grp?'–':`<input type="text" inputmode="decimal" autocomplete="off" data-row="${i}" data-r="${i}" data-c="-1" aria-label="${r.fn} 일괄" ${canEdit(r.from,r.to)?'':'disabled'}>`}</td>${dates.map((d,c)=>cell(r,i,d,c)).join('')}</tr>`).join('');
  $('enMsg').textContent=`${en.rows.length}편${en.rows.length>list.length?` 중 ${list.length}편 표시 — 기간이 길면 공항이나 편명으로 좁혀 주세요`:''} · ${dates[0]} ~ ${dates[days-1]} (${days}일) · `+(grp?`블록·인센티브가 있는 칸 ${gN}개 — 칸을 눌러 등록하거나 수정합니다`:`입력된 칸 ${cnt}개 · 단위 ${unitTxt()}`);$('enMsg2').textContent=$('enMsg').textContent;
}
function enDisp(l,item,unit){const e=enteredRec(l),v=e?e[item]:null;if(v==null)return null;return item==='b'&&unit==='pct'?Math.round(v/seatsOf(l)*100):SC[item]?+(v/SC[item]).toFixed(1):v;}
function enSet(l,raw){const item=$('enItem').value,unit=enUnitOf();if(item==='grp'||!canEdit(l.from,l.to)||!recCan('bkg')||(SC[item]&&!recRevW('bkg')))return false;const cv=cellVal(raw);if(cv.bad)return false;if(cv.e){const e0=enteredRec(l);if(!e0||e0[item]==null)return false;setBooked(l,{[item]:null},today());return true;}
  const base=cv.d!=null?enDisp(l,item,unit):0;if(cv.d!=null&&base==null)return false;   // 값이 없는 칸에는 더하지 않음
  const v=Math.max(0,cv.d!=null?base+cv.d:cv.v);if(!Number.isFinite(v))return false;setBooked(l,{[item]:item==='b'&&unit==='pct'?Math.round(seatsOf(l)*v/100):item==='tg'?v:Math.round(v*(SC[item]||1))},today());return true;}
function enTab(v){$('enIn').hidden=v!=='in';$('enLed').hidden=v!=='led';$('enXl').hidden=v!=='xl';$('enSt').hidden=v!=='st';if(v==='xl'){renderSales();return enTabMark(v);}if(v==='st'){renderEnSt();return enTabMark(v);}enTabMark(v);renderEntry();}
/* ── 입력 현황 ── */
const ago=t=>{if(!t)return '–';const m=Math.floor((Date.now()-t)/60000);if(m<60)return m<1?'방금':m+'분 전';const h=Math.floor(m/60);if(h<24)return h+'시간 전';const d=new Date(t);return Math.floor(h/24)+'일 전 ('+pad(d.getMonth()+1)+'-'+pad(d.getDate())+')';};
function renderEnSt(){const E=u().en,wk=+$('isSpan').value||8,st=$('isStn').value,low=$('isLow').checked;Object.assign(E,{isSpan:wk,isStn:st,isLow:low?1:0});
  const td=today(),d0=dnum(td),w0=wkStart(d0),d1=w0+wk*7-1,L=genLegs((d0-1)*1440,(d1+2)*1440).filter(l=>l.date>=td&&l.date<=dstr(d1)&&(!st||l.from===st||l.to===st));
  let R=entryStatus(L,td);const tot={n:0,ent:0,old:0};R.forEach(r=>{tot.n+=r.n;tot.ent+=r.ent;tot.old+=r.old;});
  const empt=r=>{let k=0;for(let i=0;i<wk;i++){const W=r.w[i];if(W&&W.n&&!W.e)k++;}return k;};if(low)R=R.filter(r=>empt(r)>0);
  const lv=W=>!W||!W.n?'wkn':!W.e?'wk0':W.e<W.n*.5?'wk1':W.e<W.n?'wk2':'wk3';
  const wh=[];for(let i=0;i<wk;i++){const a=w0+i*7;wh.push(`<th>${dstr(a).slice(5).replace('-','/')}<br><small>주</small></th>`);}
  $('isTbl').innerHTML=`<tr><th class="k">노선</th><th>편수</th><th>입력 편</th><th>비율</th><th>미입력 주</th><th>7일 이상<br>미갱신 편</th><th>마지막 입력</th><th>입력자</th>${wh.join('')}</tr>`+(R.length?R.map(r=>{const e=empt(r);return `<tr><td class="k mono">${r.k}</td><td>${r.n}</td><td>${r.ent}</td><td>${r.n?Math.round(r.ent/r.n*100)+'%':'–'}</td><td class="${e?'bad':''}">${e||''}</td><td class="${r.old?'warn':''}">${r.old||''}</td><td class="c">${ago(r.last)}</td><td class="c">${esc(r.by||(r.last?'이름 없음':'–'))}</td>${Array.from({length:wk},(_,i)=>{const W=r.w[i];return `<td class="c"><button class="wk ${lv(W)}" data-rk="${r.k}" data-w="${i}" title="${W&&W.n?`${W.e}/${W.n}편 입력`:'이 주에는 운항이 없습니다'}" ${W&&W.n?'':'disabled'}>${W&&W.n?Math.round(W.e/W.n*100)+'%':'·'}</button></td>`;}).join('')}</tr>`;}).join(''):`<tr><td colspan="${8+wk}" class="c">${low?'비어 있는 주가 있는 노선이 없습니다.':'이 기간에 정기편이 없습니다.'}</td></tr>`);
  $('isMsg').textContent=`${td} ~ ${dstr(d1)} · ${R.length}개 노선 · ${tot.n}편 중 ${tot.ent}편 입력(${tot.n?Math.round(tot.ent/tot.n*100):0}%)${tot.old?` · 7일 이상 미갱신 편 ${tot.old}`:''}`;
  const P=enterers().filter(p=>!st||!p.stn||p.stn==='전체'||p.stn.toUpperCase().indexOf(st)>=0||p.last);
  $('isWho').innerHTML='<tr><th class="k">입력자</th><th>담당 공항</th><th>마지막 입력</th><th>최근 7일<br>입력 항목 수</th><th>최근 30일<br>입력 항목 수</th></tr>'+(P.length?P.map(p=>`<tr><td class="k">${esc(p.nm||'이름 없음')}</td><td class="c">${esc(p.stn||'–')}</td><td class="c ${p.last&&Date.now()-p.last>TODO.stale*864e5?'warn':''}">${p.last?ago(p.last):'없음'}</td><td>${p.d7||''}</td><td>${p.d30||''}</td></tr>`).join(''):'<tr><td colspan="5" class="c">아직 입력 기록이 없습니다.</td></tr>');}
function isGo(rk,wi){const a=wkStart(dnum(today()))+wi*7,s0=Math.max(a,dnum(today()));$('enQ').value=rk;$('enStn').value='';$('enSpan').value='';$('enStart').value=dstr(s0);$('enEnd').value=dstr(a+6);if($('enItem').value==='grp')$('enItem').value='b';enTab('in');}
function enTabMark(v){$('enTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));}
function enCondSet(off){$('enIn').classList.toggle('condoff',off);$('enCond').textContent=off?'조건 · 일괄 입력 펴기':'조건 접기';$('enCond').setAttribute('aria-expanded',String(!off));}
const isSmall=()=>window.matchMedia('(max-width:760px),(max-height:560px)').matches;
function openEntry(tab){if(POP&&popNo('entry')){popMain('entry',tab);return;}if(!canPage('entry'))return;const E=u().en;if($('entry').hidden&&isSmall())enCondSet(true);$('enStn').value=E.stn||'';$('enTy').value=E.ty||'';$('enItem').value=E.item||'b';$('enUnit').value=E.unit||'pct';$('enTyCol').checked=!!E.tyCol;$('isStn').innerHTML=$('enStn').innerHTML;$('isStn').value=E.isStn||'';$('isSpan').value=String(E.isSpan||8);$('isLow').checked=!!E.isLow;fillRev();teamUI();if(!$('enStart').value){$('enStart').value=u().start;$('enEnd').value=dstr(dnum(u().start)+(E.span||14)-1);}$('entry').hidden=false;enTab(tab||'in');}
function closeEntry(){$('entry').hidden=true;refresh();}
/* ── 블록 · 인센티브: 편·날짜별 창 ── */
let gd=null;
const dowTxt=s=>s==='1234567'?'매일':s.split('').map(d=>DOWK[d]).join('');
function openG(l){gd={l};$('gdlg').hidden=false;renderG();}
function closeG(){$('gdlg').hidden=true;gd=null;if(!$('entry').hidden)renderEntry();else refresh();}
function renderG(){
  const l=gd.l,xs=grpFor(l),box=$('gbox'),seats=seatsOf(l),tot=xs.reduce((a,x)=>a+x.s,0);
  box.innerHTML=`<div class="ghead"><b>${l.fn} ${l.from}–${l.to} · ${l.date} ${DOWK[isoDow(dnum(l.date))]}</b><span class="msg">블록 · 인센티브 합계 ${tot}석 / 기재 ${seats}석</span><button class="btn pri" id="gClose">닫기</button></div>
  ${xs.length?`<div class="tscroll" style="max-height:none"><table><tr><th>종류</th><th>이름</th><th>좌석</th><th>명단</th><th>적용 기간</th><th>이 날짜</th></tr>${xs.map((x,i)=>`<tr><td class="c">${GTY[x.g.ty]}</td><td class="l">${esc(x.g.nm||'(이름 없음)')}</td><td class="c"><input type="number" min="0" value="${x.s}" data-gs="${i}" style="width:74px;height:28px" aria-label="좌석"></td><td class="c"><label class="chk"><input type="checkbox" data-gn="${i}" ${x.ok?'':'checked'}> 노네임</label> <span class="${x.ok?'st-ok':'st-nn'}">${x.ok?'OK':'명단 없음'}</span></td><td class="c">${x.g.f===x.g.t?'이 날짜만':`${x.g.f} ~ ${x.g.t} · ${dowTxt(x.g.dow)}`}</td><td class="c"><button class="btn sm danger" data-gx="${i}">${x.g.f===x.g.t?'삭제':'이 날짜에서 빼기'}</button></td></tr>`).join('')}</table></div>
  <label class="chk"><input type="checkbox" id="gAll"> 좌석 · 명단 상태를 수정할 때 그 블록의 모든 날짜에 함께 적용</label>`:'<p class="msg">이 편 · 이 날짜에 등록된 블록 · 인센티브가 없습니다. 아래에서 등록하세요.</p>'}
  <div class="gadd"><h3>신규 등록</h3>
    <div class="fields"><label class="fld"><span>종류</span><select id="gTy"><option value="B">블록</option><option value="I">인센티브</option><option value="G">단체</option></select></label><label class="fld fgrow"><span>이름(여행사 · 단체명)</span><input type="text" id="gNm" placeholder="예: OO여행사 블록"></label><label class="fld"><span>좌석 수</span><input type="number" id="gS" min="1"></label><label class="chk"><input type="checkbox" id="gNn" checked> 노네임(명단 미입력)</label></div>
    <div class="fields"><label class="chk"><input type="checkbox" id="gRange"> 여러 날짜에 적용</label><label class="fld"><span>시작일</span><input type="date" id="gF" value="${l.date}" disabled></label><label class="fld"><span>종료일</span><input type="date" id="gT" value="${l.date}" disabled></label><div class="fld"><span>요일</span><span class="dows" id="gDow">${[1,2,3,4,5,6,7].map(n=>`<label class="chk"><input type="checkbox" value="${n}" checked disabled>${DOWK[n]}</label>`).join('')}</span></div></div>
    <div class="fields"><button class="btn pri" id="gAdd">등록</button><button class="btn" id="gLed">좌석 블록 대장 열기</button><span class="msg" id="gMsg">명단이 접수되면 노네임 체크를 해제해 OK로 변경합니다.</span></div></div>`;
  $('gClose').addEventListener('click',closeG);
  if(!canEdit(l.from,l.to)||!recCan('grp')){box.querySelectorAll('input,select,button:not(#gClose)').forEach(e=>e.disabled=true);const m=$('gMsg');if(m)m.textContent=recCan('grp')?'이 편은 담당 공항이 아니거나 조회 권한이어서 수정할 수 없습니다.':recNo();}
  box.querySelectorAll('[data-gs]').forEach(e=>e.addEventListener('change',()=>{const x=xs[+e.dataset.gs],v=Math.max(0,Math.round(+e.value||0));grpSetDate(x.g,l.date,{s:v},$('gAll').checked);dirty();renderG();}));
  box.querySelectorAll('[data-gn]').forEach(e=>e.addEventListener('change',()=>{const x=xs[+e.dataset.gn];grpSetDate(x.g,l.date,{ok:e.checked?0:1},$('gAll').checked);dirty();renderG();}));
  box.querySelectorAll('[data-gx]').forEach(e=>arm(e,()=>{const g=xs[+e.dataset.gx].g;grpDropDate(g,l.date);dirty();renderG();},()=>{const g=xs[+e.dataset.gx].g,m=grpMate(g),rt=m?`\n왕복 단체입니다. ${g.pid?'가는 편':'오는 편'}(${m.fn})도 ${g.f===g.t?'함께 삭제됩니다':'같은 일정의 날짜('+grpMateDate(g,m,l.date)+')가 함께 제외됩니다'}.`:'';return (g.f===g.t?`${GTY[g.ty]} 「${g.nm}」 — ${DELQ}`:`${GTY[g.ty]} 「${g.nm}」 — 이 날짜(${l.date})에서 제외하시겠습니까?`)+rt;}));
  $('gRange').addEventListener('change',e=>{['gF','gT'].forEach(id=>$(id).disabled=!e.target.checked);$('gDow').querySelectorAll('input').forEach(c=>c.disabled=!e.target.checked);});
  $('gAdd').addEventListener('click',()=>{const nm=$('gNm').value.trim(),s=Math.round(+$('gS').value||0),rg=$('gRange').checked,f=rg?$('gF').value:l.date,t=rg?$('gT').value:l.date,dow=rg?[...$('gDow').querySelectorAll('input')].filter(c=>c.checked).map(c=>c.value).join(''):'1234567',m=$('gMsg');
    if(!nm){m.textContent='이름(여행사 · 단체명)을 입력해 주세요.';return;}if(s<=0){m.textContent='좌석 수를 입력해 주세요.';return;}if(!f||!t||f>t||!dow){m.textContent='적용 기간과 요일을 확인해 주세요.';return;}
    grpSave(grpNew({ty:$('gTy').value,nm,fn:l.fn,fr:l.from,to:l.to,f,t,dow,s,ok:$('gNn').checked?0:1}));dirty();renderG();});
  $('gLed').addEventListener('click',()=>{$('gdlg').hidden=true;gd=null;openEntry('led');});
}
/* ── 좌석 블록 대장(3.101.3 「블록 · 인센티브 관리대장」에서 이름 변경 — 편별 좌석 · 명단 운영. 건의 진행 · 기한 · 조건은 단체 · 인센티브 화면) ── */
let lgEdit=null,lgTok='';
function renderLed(){
  const st=$('lgStn').value,q=$('lgQ').value.trim().toUpperCase(),only=$('lgNN').checked,fl={};
  DB.pats.forEach(p=>{if(st&&p.fr!==st&&p.to!==st)return;const k=p.fn+'|'+p.fr;if(!fl[k])fl[k]={k,fn:p.fn,fr:p.fr,to:p.to,dep:p.dep};});
  const cur=$('lgFn').value,opts=Object.values(fl).sort((a,b)=>(a.fr+a.to)<(b.fr+b.to)?-1:(a.fr+a.to)>(b.fr+b.to)?1:a.dep-b.dep);
  $('lgFn').innerHTML=opts.map(f=>`<option value="${f.k}">${f.fn} ${f.fr}–${f.to} ${mmToClock(f.dep)}</option>`).join('');if(opts.some(f=>f.k===cur))$('lgFn').value=cur;
  let n=0,nnT=0;const rows=Object.values(DB.grp).filter(g=>!g.del&&(!st||g.fr===st||g.to===st)&&(!q||(g.nm+' '+g.fn+' '+g.fr+' '+g.to).toUpperCase().indexOf(q)>=0)).map(g=>({g,s:grpStat(g)})).filter(x=>!only||x.s.nn>0).sort((a,b)=>a.g.f<b.g.f?-1:a.g.f>b.g.f?1:a.g.fn<b.g.fn?-1:1);
  rows.forEach(x=>{n+=x.s.n;nnT+=x.s.nn;});
  $('lgCount').textContent=`${rows.length}행 · 적용 ${n}편 · 노네임 ${nnT}편`;
  $('lgTbl').innerHTML='<tr><th>종류</th><th>이름</th><th>영업 단계</th><th>편</th><th>적용 기간</th><th>요일</th><th>좌석</th><th>명단 상태</th><th>명단 마감</th><th>입력자</th><th>메모</th><th>수정</th></tr>'+(rows.map(({g,s})=>`<tr><td class="c lgk">${GTY[g.ty]}</td><td class="l lgn"><b>${esc(g.nm)}</b>${g.pid?' <span class="tag" title="왕복 단체의 오는 편 — 좌석 · 명단 · 삭제는 가는 편에도 함께 반영되고, 기간은 가는 편 기간 + 체류일로 맞춥니다">오는 편</span>':g.rt&&DB.grp[g.rt]&&!DB.grp[g.rt].del?' <span class="tag">가는 편</span>':''}</td><td class="c lgs">${(()=>{const m=g.pid&&DB.grp[g.pid]&&!DB.grp[g.pid].del?DB.grp[g.pid]:g;return `<button class="btn sm lnk" data-lgp="${m.id}" title="단체 · 인센티브 화면에서 이 건의 진행 · 기한 · 조건 보기">${GPN[gpStage(m)]||'확정'} ›</button>`;})()}</td><td class="c mono" data-l="${tL('편','Flight')}">${g.fn} ${g.fr}–${g.to||''}</td><td class="c" data-l="${tL('적용 기간','Period')}">${g.f===g.t?g.f:g.f+' ~ '+g.t}</td><td class="c" data-l="${tL('요일','Days')}">${dowTxt(g.dow)}</td><td data-l="${tL('좌석','Seats')}">${g.s}</td><td class="c" data-l="${tL('명단 상태','Name list')}">${s.n?(s.nn?`<span class="st-nn">노네임 ${s.nn}편</span> / 적용 ${s.n}편`:`<span class="st-ok">전부 OK</span> · ${s.n}편`):'적용되는 편 없음'}</td><td class="c" data-l="${tL('명단 마감','Name deadline')}">${g.tl!=null&&g.tl!==''?'출발 '+g.tl+'일 전':'기본값'}</td><td class="c" data-l="${tL('입력자','Entered by')}">${esc(g.by||'')}</td><td class="l${g.memo?'':' lgno'}" data-l="${tL('메모','Memo')}">${esc(g.memo||'')}</td><td class="c lgb"><button class="btn sm" data-le="${g.id}">수정</button> <button class="btn sm" data-lo="${g.id}">전체 OK</button> <button class="btn sm danger" data-ld="${g.id}">삭제</button></td></tr>`).join('')||'<tr><td colspan="12" class="c">등록된 좌석 블록이 없습니다. 위에서 편 · 기간 · 좌석을 입력해 저장하거나, 「영업 → 단체 · 인센티브」에서 건으로 등록하세요.</td></tr>');
  $('lgTbl').querySelectorAll('[data-lgp]').forEach(b=>b.addEventListener('click',()=>ledToGp(b.dataset.lgp)));   /* 3.101.3 좌석 블록 대장 → 단체 · 인센티브 건 */
  $('lgTbl').querySelectorAll('[data-le]').forEach(b=>b.addEventListener('click',()=>{const g=DB.grp[b.dataset.le];if(!g)return;lgEdit=g.id;lgTok=recTok('grp',g.id);const k=g.fn+'|'+g.fr;if(![...$('lgFn').options].some(o=>o.value===k)){$('lgStn').value='';renderLed();}$('lgFn').value=k;$('lgTy').value=g.ty;$('lgNm').value=g.nm;$('lgS').value=g.s;$('lgF').value=g.f;$('lgT').value=g.t;$('lgDow').querySelectorAll('input').forEach(c=>c.checked=g.dow.indexOf(c.value)>=0);$('lgNn').checked=!g.ok;$('lgTl').value=g.tl==null?'':g.tl;$('lgMemo').value=g.memo||'';$('lgEditing').textContent=i18nMsgL(`— ${g.nm} 수정 중`);$('lgNm').focus();}));
  $('lgTbl').querySelectorAll('[data-lo]').forEach(b=>b.addEventListener('click',()=>{const g=DB.grp[b.dataset.lo];if(!g)return;if(!recCan('grp')){$('lgMsg').textContent=recNo();return;}if(!canEdit(g.fr,g.to)){$('lgMsg').textContent='담당 공항이 아니어서 수정할 수 없습니다.';return;}grpSetDate(g,g.f,{ok:1},true);if(g.st&&['inq','quo','cnf'].includes(g.st)){g.st='nam';grpSave(g);const m=grpMate(g);if(m){m.st='nam';grpSave(m);}}dirty();renderLed();}));
  $('lgTbl').querySelectorAll('[data-ld]').forEach(b=>arm(b,()=>{const g=DB.grp[b.dataset.ld];if(!recCan('grp')){$('lgMsg').textContent=recNo();return;}if(g&&!canEdit(g.fr,g.to)){$('lgMsg').textContent='담당 공항이 아니어서 삭제할 수 없습니다.';}else if(g){grpDel(g);dirty();}renderLed();},()=>{const g=DB.grp[b.dataset.ld],m=g&&grpMate(g);return g?`${GTY[g.ty]} 「${g.nm}」(${g.fn} ${g.f===g.t?g.f:g.f+' ~ '+g.t}) — ${DELQ}`+(m?`\n왕복 단체입니다. ${g.pid?'가는 편':'오는 편'}(${m.fn})도 함께 삭제됩니다.`:''):DELQ;}));
}
/* ── 공유 ── */
/*@@MGMT@@*/
/*@@TEAM@@*/
/*@@PRINT@@*/
/*@@SCHED@@*/
/*@@LOCK@@*/
/*@@NET@@*/
/*@@SLOT@@*/
/*@@FARE@@*/
/*@@SALES@@*/
/*@@LIVE@@*/
/*@@MKT@@*/
/*@@GRL@@*/
/*@@HELP@@*/
/*@@TOUR@@*/
let fareLeg=null;
/* ── 지점 운송 현황 ── */
/* renderStn → _ui_stn.js */
/* ── 끌기 ── */
function onDown(e){
  if(e.button!==undefined&&e.button!==0)return;const el=e.currentTarget;
  drag={id:el.dataset.id,kind:el.dataset.kind,x0:e.clientX,y0:e.clientY,moved:false,dt:0,target:null,el,tap:(e.pointerType==='touch'&&!chart.classList.contains('tdrag'))||lvView()||!!el.closest('.cnlrow')};   // 터치는 기본으로 화면 넘기기에 쓰고, 「터치로 바 이동」을 켰을 때만 끌기
  if(!drag.tap)try{el.setPointerCapture(e.pointerId);}catch(_){}
  el.addEventListener('pointermove',onMove);el.addEventListener('pointerup',onUp);el.addEventListener('pointercancel',onUp);
}
function onMove(e){
  if(!drag||drag.tap)return;const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
  if(!drag.moved){if(Math.hypot(dx,dy)<5)return;
    if(drag.kind==='blk'){const b=DB.blocks.find(x=>x.id===drag.id);if(!b)return;drag.all=[b.id];drag.origin=b.tail;}
    else{drag.all=groupOf(legs,drag.id,u().mode).map(l=>l.id);const l0=legById(drag.id);drag.origin=l0.tail&&l0.tail!=='TRAY'&&tailById(l0.tail)?l0.tail:'TRAY';}
    const set=new Set(drag.all);drag.els=[...chart.querySelectorAll('[data-id]')].filter(x=>set.has(x.dataset.id));
    drag.rows=[...chart.querySelectorAll('.row[data-tail]')].map(r=>{const q=r.getBoundingClientRect();return {tail:r.dataset.tail,top:q.top,bottom:q.bottom};});
    drag.orow=drag.rows.find(r=>r.tail===drag.origin);drag.els.forEach(x=>x.classList.add('dragging'));drag.moved=true;}
  drag.dt=(e.shiftKey||Math.abs(dx)<8)?0:Math.round(dx/ppm/5)*5;
  let tr=drag.orow;if(drag.kind==='leg'){const hit=drag.rows.find(r=>e.clientY>=r.top&&e.clientY<r.bottom);if(hit)tr=hit;}
  drag.target=tr?tr.tail:drag.origin;const ty=tr&&drag.orow&&tr!==drag.orow?tr.top-drag.orow.top:0;
  drag.els.forEach(x=>x.style.transform=`translate(${drag.dt*ppm}px,${ty}px)`);
  let txt;if(drag.kind==='leg'){const l=legById(drag.id);txt=`${l.fn} ${hm(l.dep+drag.dt,0)}Z–${hm(l.arr+drag.dt,0)}Z`+(drag.dt?` (${drag.dt>0?'+':'−'}${Math.abs(drag.dt)}분)`:'')+(drag.target!==drag.origin?` · ${drag.origin==='TRAY'?'미배정':drag.origin} → ${drag.target==='TRAY'?'미배정':drag.target}`:'')+(drag.all.length>1?` · ${drag.all.length}편`:'');}
  else{const b=DB.blocks.find(x=>x.id===drag.id);txt=`${b.label} ${dtx(b.s+drag.dt,0)}Z부터`;}
  tip.textContent=txt;tip.style.display='block';tip.style.left=Math.min(window.innerWidth-280,e.clientX+14)+'px';tip.style.top=(e.clientY+18)+'px';
}
function onUp(e){
  if(!drag)return;const d=drag;drag=null;tip.style.display='none';
  d.el.removeEventListener('pointermove',onMove);d.el.removeEventListener('pointerup',onUp);d.el.removeEventListener('pointercancel',onUp);
  if(!d.moved){if(e.type!=='pointercancel'&&!(d.tap&&Math.hypot(e.clientX-d.x0,e.clientY-d.y0)>10)){sel={kind:d.kind,id:d.id};swap=null;render();}return;}
  if(e.type!=='pointercancel'&&(d.dt!==0||d.target!==d.origin)){begin();
    if(d.kind==='blk'){const b=DB.blocks.find(x=>x.id===d.id);b.s+=d.dt;b.e+=d.dt;}
    else moveLegs(legs,d.all,d.dt,d.target!==d.origin?d.target:null);
    end();dirty();sel={kind:d.kind,id:d.id};}
  refresh();
}

/* ── 도구 모음 · 패널 ── */
function seg(id,key){$(id).querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{u()[key]=b.dataset.v;syncSeg(id,key);dirty();render();}));}
function syncSeg(id,key){$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===u()[key])));}
function fillSelects(){
  const stn=Object.keys(DB.stn).sort((a,b)=>(DB.stn[b].kr||0)-(DB.stn[a].kr||0)||(a<b?-1:1)),keep=(el,v)=>{if([...el.options].some(o=>o.value===v))el.value=v;},nowM=Date.now()/60000;
  $('tzSel').innerHTML=`<option value="UTC">UTC</option><option value="DEVICE">내 기기 시각</option>`+stn.map(s=>`<option value="${s}">${s} ${esc(DB.stn[s].n)} (${offTxt(sOff(s,nowM))})</option>`).join('');keep($('tzSel'),u().tz);
  const so=stn.map(s=>`<option value="${s}">${s} ${esc(DB.stn[s].n)}</option>`).join(''),f=$('pFr').value||'ICN',t=$('pTo').value||'PRG',sv0=$('stSel').value||(DB.stn[u().tz]?u().tz:'ICN');
  $('pFr').innerHTML=so;$('pTo').innerHTML=so;keep($('pFr'),f);keep($('pTo'),t);$('stSel').innerHTML=so;keep($('stSel'),sv0);
  ['cxFr','cxTo'].forEach((id,i)=>{const v=$(id).value||(i?'DAD':'ICN');$(id).innerHTML=so;keep($(id),v);});
  const so3=`<option value="">전체 공항</option>`+Object.keys(DB.stn).sort((a,b)=>(DB.stn[a].kr||0)-(DB.stn[b].kr||0)||(a<b?-1:1)).map(c=>`<option value="${c}">${c} ${esc(DB.stn[c].n)}</option>`).join('');['enStn','lgStn'].forEach(id=>{const v=$(id).value;$(id).innerHTML=so3;keep($(id),v);});
  renderFleet();renderApt();
  const bt=$('bTail').value;$('bTail').innerHTML=DB.tails.map(x=>`<option value="${esc(x.id)}">${esc(x.id)} (${TYPES[x.type].code})</option>`).join('');keep($('bTail'),bt);
  $('aBase').innerHTML=stn.filter(s=>DB.stn[s].kr).map(s=>`<option>${s}</option>`).join('');
  $('typeChips').innerHTML=GROUPS.filter(g=>DB.tails.some(t=>t.type===g)).map(g=>`<button class="chip" data-g="${g}" aria-pressed="${u().hide.indexOf(g)<0}">${TYPES[g].code}</button>`).join('');
  $('typeChips').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const g=b.dataset.g,i=u().hide.indexOf(g);i>=0?u().hide.splice(i,1):u().hide.push(g);fillSelects();dirty();render();}));
  const so2=snOpts(),sv=$('snSel').value,cv=$('snCopy').value;$('snSel').innerHTML=so2;$('snCopy').innerHTML=so2;keep($('snSel'),sv);keep($('snCopy'),cv);
  $('viewSel').innerHTML=`<option value="">전체 (선택하지 않음)</option>`+DB.views.map(v=>`<option value="${esc(v.name)}">${esc(v.name)}</option>`).join('');keep($('viewSel'),curView);
  const nx=nextSeasonId();$('snNext').textContent=nx&&!DB.seasons.some(s=>s.id===nx)?`다음 시즌 추가 (${nx})`:'다음 시즌 추가';
}
function fillPickers(){
  const U=u();$('pickT').innerHTML=DB.tails.map(t=>`<label><input type="checkbox" data-t="${esc(t.id)}" ${!U.fT||U.fT.indexOf(t.id)>=0?'checked':''}>${esc(t.id)}</label>`).join('');
  const q=$('pickRq').value.trim().toUpperCase(),rs=[...new Set(DB.pats.map(p=>[p.fr,p.to].sort().join('–')))].sort();
  $('pickR').innerHTML=rs.filter(r=>!q||r.indexOf(q)>=0).map(r=>`<label><input type="checkbox" data-r="${r}" ${!U.fR||U.fR.indexOf(r)>=0?'checked':''}>${r}</label>`).join('');
  $('pickT').querySelectorAll('input').forEach(c=>c.addEventListener('change',()=>{const all=DB.tails.map(t=>t.id);let cur=U.fT?U.fT.slice():all.slice();const id=c.dataset.t;if(c.checked){if(cur.indexOf(id)<0)cur.push(id);}else cur=cur.filter(x=>x!==id);U.fT=cur.length===all.length?null:cur;dirty();render();}));
  $('pickR').querySelectorAll('input').forEach(c=>c.addEventListener('change',()=>{let cur=U.fR?U.fR.slice():rs.slice();const id=c.dataset.r;if(c.checked){if(cur.indexOf(id)<0)cur.push(id);}else cur=cur.filter(x=>x!==id);U.fR=cur.length===rs.length?null:cur;dirty();render();}));
  $('dimOther').checked=!!U.dim;
}
function syncControls(){
  const U=u(),C=DB.cfg.cnt;$('dDate').value=U.start;$('dDays').value=U.days;$('metricSel').value=U.metric;$('focusStn').checked=!!U.focus;$('tall').checked=!!U.tall;chart.classList.toggle('tall',!!U.tall);$('tline').checked=!!U.tline;chart.classList.toggle('tline',!!U.tline);$('cnlRow').checked=!!U.cnlRow;
  $('autoProp').checked=!!U.autoProp;$('autoAsg').checked=!!U.autoAsg;$('smpOn').checked=!!U.sample;$('grpSel').value=U.grp;$('srtSel').value=U.srt||'name';$('tzSel').value=U.tz;
  $('stIo').value=C.io;$('stIc').value=C.ic;$('stDo').value=C.do;$('stDc').value=C.dc;
  syncSeg('segView','view');syncSeg('segTm','tmode');syncSeg('segMode','mode');
}
function renderPats(){
  const sn=$('snSel').value,s=DB.seasons.find(x=>x.id===sn),q=$('pQ').value.trim().toUpperCase();if(!s){$('patTbl').innerHTML='';return;}
  const all=DB.pats.filter(p=>p.sn===sn),wk=all.reduce((a,p)=>a+p.dow.length,0);
  $('snInfo').textContent=`${s.from} ~ ${s.to}${s.open?' · 판매 개시 '+s.open:''} · ${all.length}행 · 주 ${wk.toLocaleString()}편`;
  if($('pMode').value==='cap'){const m={};all.forEach(p=>{const k=[p.fr,p.to].sort().join('–');if(q&&k.indexOf(q)<0)return;const a=m[k]=m[k]||{k,n:0,seats:0,ty:{}};a.n+=p.dow.length;a.seats+=p.dow.length*(PSEAT[p.ty]||189);a.ty[PTY[p.ty]||p.ty]=1;});
    const rows=Object.values(m).sort((a,b)=>b.seats-a.seats);$('pCount').textContent=`— ${rows.length}개 노선 · 왕복 양방향 합계`;
    $('patTbl').innerHTML='<tr><th>노선</th><th>주간 편수(편도)</th><th>주간 공급석</th><th>1일 평균 편수</th><th>투입 기종</th></tr>'+rows.map(r=>`<tr><td>${r.k}</td><td>${r.n}</td><td>${r.seats.toLocaleString()}</td><td>${(r.n/7).toFixed(1)}</td><td class="c">${Object.keys(r.ty).join(' · ')}</td></tr>`).join('');return;}
  const ps=all.filter(p=>!q||(p.fn+' '+p.fr+' '+p.to).indexOf(q)>=0).sort((a,b)=>a.fr<b.fr?-1:a.fr>b.fr?1:a.to<b.to?-1:a.to>b.to?1:a.dep-b.dep);
  $('pCount').textContent=`— ${ps.length}행 표시`;
  $('patTbl').innerHTML='<tr><th>편명</th><th>구간</th><th>출발(현지)</th><th>도착(현지)</th><th>요일</th><th>기종</th><th>적용 기간</th><th>자료</th><th>수정</th></tr>'+ps.slice(0,700).map(p=>`<tr><td>${esc(p.fn)}</td><td class="c mono">${p.fr}–${p.to}</td><td class="c">${mmToClock(p.dep)}</td><td class="c">${mmToClock(p.arr)}</td><td class="c">${p.dow==='1234567'?'매일':p.dow.split('').map(d=>DOWK[d]).join('')}</td><td class="c">${PTY[p.ty]||p.ty}</td><td class="c">${p.ef||p.et?(p.ef||'')+' ~ '+(p.et||''):'시즌 전체'}</td><td class="c">${p.src==='P'?'기본 스케줄':p.src==='I'?'붙여넣기':'직접 입력'}</td><td class="c"><button class="btn sm" data-pe="${p.id}">수정</button> <button class="btn sm danger" data-pd="${p.id}">삭제</button></td></tr>`).join('');
  $('patTbl').querySelectorAll('[data-pe]').forEach(b=>b.addEventListener('click',()=>{const p=DB.pats.find(x=>x.id===b.dataset.pe);if(!p)return;editPid=p.id;$('pFn').value=p.fn;$('pFr').value=p.fr;$('pTo').value=p.to;$('pDep').value=mmToClock(p.dep);$('pArr').value=mmToClock(p.arr);$('pTy').value=p.ty;$('pEf').value=p.ef||'';$('pEt').value=p.et||'';setDow(p.dow);$('pRt').checked=false;$('pEditing').textContent=i18nMsgL(`— ${p.fn} ${p.fr}–${p.to} 수정 중`);$('pFn').scrollIntoView({block:'center'});$('pFn').focus();}));
  $('patTbl').querySelectorAll('[data-pd]').forEach(b=>arm(b,()=>{const p=DB.pats.find(x=>x.id===b.dataset.pd);if(p)toTrash('pat',`${p.sn} 시즌 ${p.fn} ${p.fr}–${p.to}`,p);DB.pats=DB.pats.filter(x=>x.id!==b.dataset.pd);dirty();renderPats();fillPickers();refresh();},()=>{const p=DB.pats.find(x=>x.id===b.dataset.pd);return p?`${p.sn} 시즌 ${p.fn} ${p.fr}–${p.to} 편을 ${DELQ}`:DELQ;}));
}
function setDow(s){$('pDow').querySelectorAll('input').forEach(c=>c.checked=s.indexOf(c.value)>=0);}
function getDow(){return [...$('pDow').querySelectorAll('input')].filter(c=>c.checked).map(c=>c.value).join('');}
let cfmDone=null;
function ask(msg){return new Promise(res=>{$('cfmMsg').textContent=i18nMsgL(msg);$('cfm').hidden=false;cfmDone=v=>{$('cfm').hidden=true;cfmDone=null;res(v);};$('cfmOk').focus();});}
const DELQ='삭제하시겠습니까?';
function arm(btn,fn,q){btn.addEventListener('click',async()=>{const t=btn.textContent.trim(),m=typeof q==='function'?q():q||btn.dataset.q||(/삭제|\bDelete\b/i.test(t)?DELQ:`「${t}」 — 진행하시겠습니까?`);if(m===false)return;if(await ask(m))fn();});}
function renderCfg(){
  const C=DB.cfg,S=[['overlap','시간 겹침'],['turn','최소 지상시간',[['nd','B737 국내(분)'],['ni','B737 국제(분)'],['w','A330 · B777(분)'],['wl','장거리 출발 전(분)']]],['cont','지점 불연속'],['curfew','커퓨(아래 목록)'],['range','항속거리 초과',[['ri','항속거리 구분(1=첫째 칸)'],['max','B737 비행시간(분) · 항속거리 미입력 시']]],['type','기종 변경 알림'],['seat','좌석 초과 · 부족'],['cabin','클래스별 좌석 초과'],['block','정비 · AOG 블록 겹침'],['avail','도입 · 반납일 밖 배정'],['fdp','왕복 근무시간(간이)',[['max','한도(분)'],['rep','출근~출발(분)'],['mb','대상 왕복 비행(분)']]],['util','일 가동시간',[['max','한도(시간)']]],['mx','정비 주기(간이)',[['nb','B737 한도'],['wb','A330 · B777 한도'],['avg','일 평균 비행']]],['unas','미배정 편 알림'],['nn','노네임 단체 알림',[['days','출발 며칠 전부터']]]];
  $('cfgRows').innerHTML=S.map(([k,n,f])=>`<div class="cfgrow"><label class="chk"><input type="checkbox" data-ck="${k}" ${C[k].on?'checked':''}> ${n}</label>${(f||[]).map(([p,l])=>`<label class="fld"><span>${l}</span><input type="number" data-cv="${k}.${p}" value="${C[k][p]==null?'':C[k][p]}"></label>`).join('')}</div>`).join('');
  $('cfgRows').querySelectorAll('[data-ck]').forEach(c=>c.addEventListener('change',()=>{C[c.dataset.ck].on=c.checked?1:0;dirty();render();}));
  $('cfgRows').querySelectorAll('[data-cv]').forEach(c=>c.addEventListener('change',()=>{const [k,p]=c.dataset.cv.split('.'),n=Number(c.value);if(n>=0){C[k][p]=n;dirty();render();}}));
  $('cfCurfew').value=Object.entries(C.curfew.list).map(([s,c])=>`${s} ${pad(Math.floor(c[0]/60))}${pad(c[0]%60)}-${pad(Math.floor(c[1]/60))}${pad(c[1]%60)}`).join(', ');
}
function applyView(v){const U=u();if(!v){U.fT=null;U.fR=null;U.hide=[];U.dim=0;}else{U.fT=v.fT?v.fT.filter(x=>tailById(x)):null;U.fR=v.fR?v.fR.slice():null;U.hide=(v.hide||[]).slice();U.dim=v.dim||0;U.days=v.days||U.days;U.tz=v.tz&&(v.tz==='UTC'||v.tz==='DEVICE'||DB.stn[v.tz])?v.tz:U.tz;U.view=v.view||U.view;U.metric=v.metric||U.metric;}
  fillSelects();fillPickers();syncControls();dirty();refresh();}
/* ── 설정: 자료 상태 · 백업 알림 · 휴지통 ── */
const KTR={sched:'시즌 스케줄(전체)',pat:'스케줄 행',season:'시즌',tail:'기재',stn:'취항지',view:'마이 바차트',blk:'정비 · 예비 블록',grp:'블록 · 인센티브',chx:'부정기 · 전세',usr:'사용자'};
function bkDays(){return u().bkAt?dnum(today())-dnum(u().bkAt):null;}
function renderDataState(){const c=salesCount(),d=bkDays(),has=c.n>0||chxList().length||Object.keys(DB.grp).length;
  const due=has&&(d==null||d>=7);$('tabCfg').classList.toggle('due',due);$('tabCfg').title=due?'백업한 지 7일이 지났습니다':'';
  if(!$('bkInfo'))return;$('bkInfo').textContent=d==null?'아직 백업한 적이 없습니다.':`마지막 백업 ${u().bkAt} (${d}일 전)`;$('bkInfo').style.color=due?'var(--warn)':'';
  $('stInfo').textContent=`예약 기록 ${c.n.toLocaleString()}건(편 ${c.f.toLocaleString()}개) · 저장 단위 ${SMK.size}개(출발 월별) · 마지막 정리 ${u().thinAt||'없음'} · 휴지통 ${trashList().length}건`;}
function renderTrash(){if(!$('trTbl'))return;const xs=trashList();$('trCount').textContent=`${xs.length}건`;
  $('trTbl').innerHTML='<tr><th>종류</th><th>내용</th><th>삭제 일시</th><th>삭제자</th><th>복원</th></tr>'+(xs.map(x=>{const d=new Date(x.at);return `<tr><td class="c">${KTR[x.kind]||x.kind}</td><td class="l">${esc(x.label)}</td><td class="c mono">${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}</td><td class="c">${esc(x.by||'–')}</td><td class="c"><button class="btn sm" data-rs="${x.src}|${x.id}">복원</button></td></tr>`;}).join('')||'<tr><td colspan="5" class="c">비어 있습니다.</td></tr>');
  $('trTbl').querySelectorAll('[data-rs]').forEach(bn=>bn.addEventListener('click',()=>{const [src,id]=bn.dataset.rs.split('|'),err=(src==='grp'||src==='chx')&&!recCan(src)?recNo():restoreTrash(src,id);if(err){$('dataMsg').textContent=err;return;}
    fillSelects();fillPickers();renderPats();renderChx();renderFleet();renderApt();if(!$('team').hidden)renderTeam();dirty();refresh();renderTrash();renderDataState();$('dataMsg').textContent='복원했습니다. 기재는 다시 자동 배정됩니다.';}));}
function runThin(manual){if(DB.bkS&&typeof lgSrv==='function'&&lgSrv()){if(manual)$('thinMsg').textContent=tL('서버에서 함께 사용하는 예약 기록은 하루에 한 번 자동으로 정리됩니다.','Bookings shared from the server are tidied automatically once a day.');return {removed:0,kept:0};}const r=thinSales(today());u().thinAt=today();if(r.removed)dirty();renderDataState();if(manual)$('thinMsg').textContent=r.removed?`오래된 기준일 기록 ${r.removed.toLocaleString()}건을 정리했습니다. 남은 기록 ${r.kept.toLocaleString()}건.`:'정리할 기록이 없습니다.';return r;}

/* ── 작업 화면 탭 · 오른쪽 패널 · 보기 설정 ── */
const PG={sis:'pSis',prm:'pPrm',chart:'pgChart',todo:'pTodo',sched:'pSched',fleet:'pFleet',stn:'pStn',srp:'pSrp',skp:'pSkp',rtk:'pRtk',sft:'pSft',kpi:'pKpi',bud:'pBud',cfg:'pgCfg',itg:'pItg',adm:'pAdm',msg:'pgMsg',net:'pNet',slot:'pSlot',mkt:'pMkt',sup:'pSup',gpl:'pGpl',fare:'pFare',live:'pLive',gw:'pGw',wk:'pWk',rq:'pRq',gd:'pGd',og:'pOg',rs:'pRs',ct:'pCt',mt:'pMt',acl:'pAcl',bd:'pBd',fm:'pFm',sv:'pSy',my:'pMy',cert:'pCert',att:'pAtt',hrm:'pHrm',trn:'pTrn',eln:'pEln',tsc:'pTsc',qlf:'pQlf',cal:'pCal',aud:'pAud',wl:'pWl',pay:'pPay',crw:'pCrw'};
const GRP={home:['todo'],msg:['msg'],wk:['wk','rq','bd','sv','gd','ct','mt','wl','cal','aud','rs','og'],hr:['my','att','cert','hrm','pay'],edu:['trn','eln','tsc','qlf'],sal:['dash','sis','prm','entry','fare','gpl'],pln:['net','slot','mkt','sup'],ops:['chart','live','crw'],tra:['stn','srp','skp','rtk','sft'],mgt:['kpi','bud'],ref:['sched','fleet','cfg','itg','adm','acl','fm']},gLast={};const grpOf=t=>{for(const g in GRP)if(GRP[g].includes(t))return g;return 'sal';},curPage=()=>!$('entry').hidden?'entry':!$('dash').hidden?'dash':curTab;let curTab='chart',lastSelD=null;
function showPage(t){for(const k in PG)$(PG[k]).hidden=k!==t;}
function go(t){try{gxOrgX();}catch(e){}   // 3.157.1: 조직도 창이 열린 채 화면을 옮기면 창부터 닫아 조직도 화면을 제자리로(Ground 전달)
  if(POP&&popNo(t)&&POPDONE){popMain(t);return;}
  if(!canPage(t)){t=PAGES.find(canPage)||'chart';}setTimeout(()=>{try{popBtnSync();}catch(e){}},0);
  if(!$('prn').hidden)closePrn();
  $('optPop').hidden=true;$('optBtn').setAttribute('aria-expanded','false');
  if(!$('help').hidden){hgMute();$('help').hidden=true;}
  if(!$('team').hidden)closeTeam();
  if(t!=='entry'&&!$('entry').hidden)closeEntry();
  if(t!=='dash'&&!$('dash').hidden)closeDash();
  if(t==='entry'){if($('entry').hidden)openEntry();}
  else if(t==='dash'){if($('dash').hidden)openDash();}
  else{curTab=t;showPage(t);window.scrollTo(0,0);if(typeof GS!=='undefined')GS.reGo=GS.on&&GS.first?'':t;   // 3.157.1: 로그인 확인 · 첫 자료를 받기 전에 연 화면은 받은 뒤 한 번 다시 엶(gReGo)
    if(t==='chart')requestAnimationFrame(()=>{fitHeight();render();});
    else if(t==='stn')renderStn();
    else if(t==='sft')sfOpen();
    else if(t==='srp')srpOpen();
    else if(t==='skp')skpOpen();
    else if(t==='rtk')rtkOpen();
    else if(t==='kpi')kpiOpen();
    else if(t==='bud')budOpen();
    else if(t==='todo')renderTodo();
    else if(t==='net')netOpen();
    else if(t==='slot')slOpen();
    else if(t==='mkt')mkOpen();
    else if(t==='sup')supOpen();
    else if(t==='gpl')gplOpen();
    else if(t==='fare'){fareOpen(fareLeg);fareLeg=null;}
    else if(t==='live')liveOpen();
    else if(t==='sched'){fillSelects();renderPats();renderChx();}
    else if(t==='fleet')renderFleet();
    else if(t==='cfg'){renderCfg();renderDataState();renderTrash();cfgDeptShow();}
    else if(t==='itg')renderItg();
    else if(t==='adm')renderAdm();
    else if(t==='msg')msgOpen();
    else if(t==='sis')sisOpen();
    else if(t==='prm')prmOpen();
    else if(t==='gw'){setTimeout(()=>go('todo'),0);}   // 3.46.0: 그룹웨어 홈은 통합 홈으로
    else if(t==='gd')gdOpen();
    else if(t==='og')ogOpen();
    else if(t==='rs')rsOpen();
    else if(t==='bd')bdOpen();
    else if(t==='sv')syOpen();
    else if(t==='ct')ctOpen();
    else if(t==='mt')mtOpen();
    else if(t==='cal')caOpen();
    else if(t==='aud')qaOpen();
    else if(t==='wl')wjOpen();
    else if(t==='acl')acOpen();
    else if(t==='fm')fmOpen();
    else if(t==='my')myOpen();
    else if(t==='cert')ceOpen();
    else if(t==='att')atOpen();
    else if(t==='hrm')hmOpen();
    else if(t==='trn')tnOpen();
    else if(t==='eln')elOpen();
    else if(t==='tsc')tsOpen();
    else if(t==='qlf')qfOpen();
    else if(t==='crw')cwOpen();
    else if(t==='pay')pyOpen();
    else if(t==='wk')gwOpen();
    else if(t==='rq')rqOpen();}
  syncTabs();histPush('');}
/* ── 브라우저 「뒤로」: 화면 이동 · 도움말 · 영상을 방문 기록에 남겨, 뒤로 누르면 사이트를 나가지 않고 앞 화면으로 ── */
const HIST={on:0,pop:0,skip:0,n:0,cur:null};
function histPush(ov){if(!HIST.on||HIST.pop)return;try{const pg=curPage(),c=history.state||{};ov=ov||'';if(c.sd&&!c.root&&c.pg===pg&&(c.ov||'')===ov)return;const st={sd:1,pg,ov,i:++HIST.n,prv:c.sd?c.i:null};try{if(!ov&&typeof SUBV!=='undefined'&&SUBV[pg]){st.sv=SUBV[pg].get();setTimeout(()=>histSubFix(st.i),0);setTimeout(()=>histSubFix(st.i),900);}}catch(e){}history.pushState(st,'');HIST.cur=st;if(typeof HLOG!=='undefined')HLOG[st.i]=st;}catch(e){}}
function histOvOff(ov){if(HIST.pop)return;try{const c=history.state||{};if(c.sd&&c.ov===ov){HIST.skip=1;history.back();}}catch(e){}}
function helpHide(){hgMute();$('help').hidden=true;histOvOff('help');}
/* ── 겹친 창(3.45.3 · S62-03): 「뒤로」와 Esc는 지금 맨 위에 보이는 창 하나만 닫음 — 그 아래 창과 화면은 그대로 ──
   맨 위 = 열려 있는 창 가운데 z-index가 가장 큰 것(같으면 문서에서 뒤에 있는 것). 예약 입력 · 대시보드는 「화면」이라 뒤로에서는 창으로 집계하지 않음(화면 이동으로 처리) */
const OVC={help:()=>helpHide(),brf:()=>brfClose(),rrDlg:()=>rrClose(),gpDlg:()=>gpClose(),sfaDlg:()=>sfaClose(),team:()=>closeTeam(),prn:()=>closePrn(),histDlg:()=>closeHist(),altDlg:()=>closeAlt(),gdlg:()=>closeG(),aogDlg:()=>closeAog(),mkcDlg:()=>mkcClose(),mgDlg:()=>msgDlgX(),wkPrn:()=>{$('wkPrn').hidden=true;document.body.classList.remove('wkprinting');},cfm:()=>{if(typeof cfmDone==='function'&&cfmDone)cfmDone(false);},entry:()=>{closeEntry();histPush('');},dash:()=>{closeDash();histPush('');}},
  OVK={help:'help',brf:'brf',rrDlg:'rr',gpDlg:'gp',sfaDlg:'sfa'};   // 방문 기록에 남는 창: 창 id → 기록의 ov 값
function ovOpen(pages){return [...document.querySelectorAll('.help,.gdlg,.mgdlg,.hzbox,#wkPrn')].filter(e=>!e.hidden&&e.id&&(pages||(e.id!=='entry'&&e.id!=='dash'))).map((e,i)=>({e,i,z:+getComputedStyle(e).zIndex||0})).sort((a,b)=>a.z-b.z||a.i-b.i).map(x=>x.e);}   // 아래 → 위
function ovClose(e){const f=OVC[e.id];try{if(f)f();else e.hidden=true;}catch(err){console.error(err);}return e.hidden;}
/* Esc: 창이 둘 이상 겹쳐 있을 때 맨 위 창부터. 창이 하나일 때와 확인 창 · 둘러보기 · 로그인 화면 · 열린 작은 메뉴는 저마다의 처리에 맡김 */
function ovEsc(e){if(e.key!=='Escape'||e.defaultPrevented)return;try{if(!$('cfm').hidden||(typeof TS!=='undefined'&&TS)||!$('login').hidden||document.querySelector('.memenu:not([hidden]),.mgpop:not([hidden])'))return;
    const L=ovOpen(1);if(L.length<2&&!(L[0]&&(L[0].id==='aogDlg'||L[0].id==='gdlg')))return;e.stopImmediatePropagation();e.preventDefault();ovClose(L[L.length-1]);}catch(err){console.error(err);}}
function histInit(){try{const r={sd:1,root:1,i:0};history.replaceState(r,'');HIST.on=1;HIST.n=0;const st={sd:1,pg:curPage(),ov:'',i:++HIST.n};history.pushState(st,'');HIST.cur=st;}catch(e){return;}
  window.addEventListener('keydown',ovEsc,true);
  window.addEventListener('popstate',e=>{const s=e.state||{},prev=HIST.cur||{};HIST.bk=0;if(HIST.skip){HIST.skip=0;HIST.cur=s;return;}HIST.pop=1;
    try{const fwd=s.sd&&(s.i||0)>(prev.i||0);
      if(!fwd&&$('login').hidden){const L=ovOpen(),top=L[L.length-1],pid=prev.ov?Object.keys(OVK).find(k=>OVK[k]===prev.ov):'';
        if(pid&&$(pid).hidden){   /* 3.45.4(S63-03): 물러난 기록이 가리키는 창이 화면에 없음(앞으로에서 복원하지 못한 창 등) → 이 뒤로는 빈 기록만 치운 것이므로, 한 칸 더 물러나 지금 보이는 창 · 화면을 처리(헛도는 뒤로가 없게) */
          HIST.cur=s;if(s.root){noticeMsg('뒤로를 한 번 더 누르면 Liberaura가 종료됩니다.');return;}history.back();return;}
        if(top){   /* 열린 창이 있으면 맨 위 하나만 닫고 끝 — 화면은 옮기지 않음 */
          const own=OVK[top.id]&&prev.ov===OVK[top.id];ovClose(top);
          if(own){HIST.cur=s;return;}
          try{const A=window.SUBV&&SUBV[s.pg];if(A&&s.sd&&s.sv!=null&&s.pg===curPage()&&A.get()===s.sv){HIST.cur=s;return;}}catch(err){}   /* 3.51.1: 휴대폰에서 상세를 창으로 띄운 하위 위치 — 창을 닫은 것이 곧 앞 위치로 돌아간 것 */   /* 그 창을 열 때 남긴 기록에서 물러난 것 — 기록과 화면이 맞음 */
          try{history.pushState(prev.sd?prev:{sd:1,pg:curPage(),ov:'',i:++HIST.n},'');HIST.cur=history.state;}catch(err){}return;}}   /* 기록에 남기지 않는 창(설정 · 변경 이력 · 인쇄 미리 보기 등): 물러난 한 칸을 되돌려 지금 화면에 머묾 */
      else if(s.pg&&s.pg!==curPage())ovOpen().slice().reverse().forEach(x=>ovClose(x));   /* 「앞으로」로 다른 화면에 갈 때만 열린 창을 닫고 이동(같은 화면이면 창은 그대로 두고 기록의 창만 다시 엶) */
      HIST.cur=s;
      if(s.root){noticeMsg('뒤로를 한 번 더 누르면 Liberaura가 종료됩니다.');return;}
      if(!s.sd)return;
      if(window.histDraftSave)histDraftSave(prev);   /* W513-02: 떠나는 작성 화면의 내용 보관 */
      if(s.pg&&s.pg!==curPage())go(s.pg);
      if(typeof histSubRestore==='function')histSubRestore(s);   /* 3.51.1: 화면 안의 위치(메뉴 · 상세)도 되돌림 */
      /* 기록이 가리키는 창을 복원: 도움말 — 화면과 기록을 맞춰 다음 뒤로가 그 창을 닫게 */
      if(s.ov==='help'&&$('help').hidden)helpOpen();}
    catch(err){console.error(err);}finally{HIST.pop=0;}});}
/* ── 오늘 할 일 ── */
const td={more:{}};
function todoCalc(st){const t0=today(),d0=dnum(t0),L=genLegs((d0-1)*1440,(d0+TODO.ahead+2)*1440).filter(l=>l.date>=t0&&dnum(l.date)-d0<=TODO.ahead&&(!st||l.from===st||l.to===st));const T=todoList(L,t0,{stn:st});T.ovw=(u().ovw||[]).slice();T.n+=T.ovw.length;T.sl=canPage('slot')?sltDue(t0,30):[];T.n+=T.sl.length;T.rt=canPage('rtk')?rtkAlerts(st):[];T.ql=canPage('sft')?sfQualList(st):[];T.n+=T.rt.length+T.ql.length;T.fs=canPage('fare')&&svCfg()?svStat(svWeek(),1).rts.filter(x=>x.done<x.tot):[];T.n+=T.fs.length;T.dc=lvMode()?stNeedDc(st):[];T.n+=T.dc.length;T.spa=canPage('sup')&&typeof MSUP!=='undefined'&&MSUP.idx?msupAlerts(st?k=>k.split('-').includes(st):null):[];T.n+=T.spa.length;T.fc=canPage('dash')?rmHomeFc(st):[];T.gdl=gpHome(st);T.lv=lvMode()&&LV.upd&&Date.now()-LV.upd<3*3600e3?lvRows().filter(r=>(!st||r.l.from===st||r.l.to===st)&&((r.o&&(r.o.st==='CNL'||r.o.st==='DIV'))||r.d>=30||r.im)).slice(0,30):[];T.n+=T.lv.length;return T;}
function todoStnDef(){const ms=myStn();return u().tdStn!=null?u().tdStn:ms&&ms.length===1?ms[0]:'';}
function todoBadge(T){try{T=T||todoCalc(todoStnDef());const n=hmItems(T,WX.d?wxAps(todoStnDef()):[]).filter(x=>x.sv>0).length;T.n=n;try{rtkBadge();}catch(e){}const b=$('todoN');b.hidden=!n;b.textContent=n>99?'99+':n;try{navSync();}catch(e){}$('tabTodo').title=T.n?`확인 필요 ${T.n}건`:'확인할 항목이 없습니다';}catch(e){}}
let tdT=null;const todoSoon=()=>{clearTimeout(tdT);tdT=setTimeout(()=>{if(!drag)todoBadge();},2500);};
/* renderTodo(홈)는 _ui_home.js */
function todoLeg(id){const p=id.split('|');return genLegs((dnum(p[1])-1)*1440,(dnum(p[1])+2)*1440).find(l=>l.id===id);}
function todoEntry(l){if(POP&&popNo('entry')){popMain('entry','in',{fn:l.fn,date:l.date});return;}openEntry('in');$('enQ').value=l.fn;$('enStn').value='';$('enSpan').value='';$('enStart').value=l.date;$('enEnd').value=dstr(dnum(l.date)+13);$('enItem').value='b';renderEntry();syncTabs();}
// 처음 보이는 화면(PC별). 기본은 오늘 할 일(예전 tdFirst 설정은 쓰지 않음)
// 글자 크기(PC별): body.fz + --fz 배율. 생성 규칙은 tools/fz_css.py
const FZV=['1','1.12','1.25'];
function fzApply(v){v=FZV.includes(String(v))?String(v):'1';const b=document.body;b.classList.toggle('fz',v!=='1');b.style.setProperty('--fz',v);try{localStorage.setItem('sd-fz',v);}catch(e){}if(window.__g&&$('pgMsg'))gLookApply().catch(()=>{});
  const g=$('segFz');if(g)g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===v)));
  requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));try{fitHeight();render();}catch(e){}});}
try{const v=localStorage.getItem('sd-fz');if(v&&v!=='1'){document.body.classList.add('fz');document.body.style.setProperty('--fz',v);}}catch(e){}
function homePg(){if(window.SD_APP==='g')return 'msg';const h=u().home||'todo';return PGN[h]&&h!=='entry'?h:'todo';}
function homeFill(){const el=$('homePg');if(!el)return;if(!el.options.length)el.innerHTML=PAGES.filter(k=>k!=='entry').map(k=>`<option value="${k}">${PGN[k]}${k==='todo'?' (기본)':''}</option>`).join('');el.value=homePg();}
/* 선택한 편의 부킹 커브(이 편 vs 작년 같은 편) */
function miniCurve(l){if(l.kind==='F')return '';const h=salesHist(l),hl=lyHist(l);if(!hasRec(h)&&!hasRec(hl))return '';const s=seatsOf(l)||1,dep=dnum(l.date),W=250,Hh=92,ml=26,mr=8,mt=8,mb=16,pw=W-ml-mr,ph=Hh-mt-mb,X=x=>ml+(1-Math.min(120,x)/120)*pw,mx=Math.max(100,...[h,hl].flatMap(o=>o?Object.values(o).map(r=>r.b!=null?r.b/s*100:0):[])),Y=v=>mt+ph-v/mx*ph;
  const pts=(o,d0)=>o?Object.keys(o).sort().filter(k=>o[k].b!=null&&d0-dnum(k)<=120&&d0-dnum(k)>=0).map(k=>[X(d0-dnum(k)),Y(o[k].b/s*100),o[k].b/s*100]):[];const A=pts(h,dep),B=pts(hl,dep-364),pl=(P,c)=>P.length?`<path class="${c}" d="${P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join('')}"/>`:'';
  const smp=h&&Object.keys(h).length&&h[Object.keys(h)[0]].smp,ra=r=>{const t=tgtOf(l)!=null?tgtOf(l):(smp?smpTg(l):null);return t;},tg=ra();
  return `<dt>부킹 커브</dt><dd class="mcv"><svg width="${W}" height="${Hh}" role="img" aria-label="이 편의 부킹 커브">${[0,50,100].filter(v=>v<=mx).map(v=>`<line class="gr" x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="yl" x="${ml-4}" y="${Y(v)+3}">${v}</text>`).join('')}${tg!=null?`<line class="pctg" x1="${ml}" x2="${W-mr}" y1="${Y(tg)}" y2="${Y(tg)}"/>`:''}${pl(A,'pccu')}${pl(B,'pcly')}${A.length?`<circle class="pccud" cx="${A[A.length-1][0]}" cy="${A[A.length-1][1]}" r="3"/>`:''}${[120,60,30,0].map(x=>`<text class="xl" x="${X(x)}" y="${Hh-3}">${x?'D-'+x:'출발'}</text>`).join('')}</svg><small>${tL('실선 이 편','Solid: this flight')}${A.length?' '+Math.round(A[A.length-1][2])+'%':''} · ${tL('점선 작년 같은 편','dashed: same flight last year')}${B.length?tL(' 최종 ',', final ')+Math.round(B[B.length-1][2])+'%':''}${tg!=null?tL(' · 점 줄 목표 ',' · dotted: target ')+tg+'%':''}${smp?tL(' (예시)',' (sample)'):''}</small></dd>`;}
/* 선택 상세의 실시간 운항 줄 */
function lvDetail(l){try{if(!lvMode())return '';const o=LV.recs[l.id]||l.lv;if(!o)return '';const T=lvTimes(Object.assign({},l,{dep0:l.dep0,arr0:l.arr0}),o),f=(m,ap)=>m==null?'–':hm(m,sOff(ap,m)).replace(/^(\d\d)(\d\d)$/,'$1:$2'),d=lvDelay(o);
  return `<dt>${l.date<today()?'실적':'실시간'}</dt><dd style="font-family:var(--f-ui)"><span class="lvst s${o.st||'N'}">${LVS[o.st]||'예정'}</span> 출발 ${f(T.dep,l.from)}${o.atd!=null?'(실제)':o.etd!=null?'(예상)':''}${T.dd?' <b class="'+(T.dd>=otpMin()?'ngc':'')+'">'+(T.dd>0?'+':'−')+Math.abs(T.dd)+'분</b>':''} · 도착 ${f(T.arr,l.to)}${o.ata!=null?'(실제)':o.eta!=null?'(예상)':''}${o.reg?' · 등록부호 '+(l.tail&&o.reg!==l.tail?'<b class="ngc">'+esc(o.reg)+'</b>(계획 '+esc(l.tail)+')':esc(o.reg)):''}${o.gate?' · 게이트 '+esc(o.gate):''}<br><small>${esc(o.src||'')} · ${LV.upd?new Date(LV.upd).toTimeString().slice(0,5)+' 갱신':''}</small></dd>`;}catch(e){return '';}}
function syncTabs(){const a=curPage();document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===a)));navSync();const t=$('tabs'),x=t&&t.querySelector('[aria-selected=true]');if(x&&t.scrollWidth>t.clientWidth+4)t.scrollLeft=Math.max(0,x.offsetLeft-t.offsetLeft-(t.clientWidth-x.offsetWidth)/2);}   // 3.188.0 휴대폰: 지금 화면의 탭이 보이게
// 위쪽 메뉴: 그룹(운항 · 영업 · 기획 · 기준 정보) → 그 그룹의 화면 탭. 권한이 없는 화면은 숨김
function navSync(){const a=curPage(),cg=grpOf(a);gLast[cg]=a;document.body.classList.toggle('g-home',cg==='home');document.body.classList.toggle('g-msg',cg==='msg');{const ts=$('tabSt');if(ts){const on=['ops','sal','pln','tra','mgt','ref'].includes(cg);if(ts.hidden===on)ts.hidden=!on;document.body.classList.toggle('lvoff',a!=='chart'&&a!=='live');}}   /* 3.47.0: 바차트 · 자료 저장 상태는 상단 메뉴 줄에서 빼고 업무 화면(운항 · 영업 · 기획 · 운송 · 경영 · 기준 정보)의 둘째 줄 오른쪽에 — 실시간 운항 표시는 바차트 · 실시간 운항 화면에서만 */const sh=(el,v)=>{if(el.hidden!==v)el.hidden=v;};document.querySelectorAll('#tabs button').forEach(b=>sh(b,b.dataset.g!==cg||!canPage(b.dataset.tab)));
  document.querySelectorAll('#grps button').forEach(b=>{const g=b.dataset.g;b.setAttribute('aria-pressed',String(g===cg));sh(b,!GRP[g].some(canPage));b.classList.toggle('due',GRP[g].some(t=>{const x=document.querySelector('#tabs button[data-tab="'+t+'"]');return x&&(x.classList.contains('due')||(t==='todo'&&!$('todoN').hidden)||(t==='msg'&&!$('msgN').hidden));}));});
  try{setAbh();}catch(e){}}
function pgGuard(){if(!canPage(curPage())||!canPage(curTab))go(PAGES.find(canPage)||'chart');else navSync();}
window.go=go;window.__notice=noticeMsg;window.__tw={get Store(){return Store;},get LV(){return LV;},saveSplit:()=>saveSplit(),saveNow:()=>saveNow(),setStoreMode:m=>{storeMode=m;},storeMode:()=>storeMode,get TABGEN(){return TABGEN;},get SAVING(){return SAVING;},get sel(){return sel;},setSel:o=>{sel=o;renderDetail();},get SAVESEQ(){return SAVESEQ;},lgLogout:()=>lgLogout(),lgSessClear:()=>lgSessClear(),SMK,runThin:m=>runThin(m),fnOp:(fn,fr,d)=>fnOperates(fn,fr,dnum(d)),day:k=>dstr(dnum(today())+k),DB:()=>DB,f:()=>({mgKm,dbBump,dirty,planSave,shareData,setBooked,salesRec,applyCSV,salesFlag,kpiHtml,kpiData,schMig,fillDefaults,defaultDB,lvMatch,lvMissGroups,lvMissRender,lvMissAdd,grpNew,grpSave,grpSetDate,grpDropDate,grpDel,grpMate,grpRt,grpRtUp,grpFix,grpFor,mergeShare,restoreTrash,rmPool,rmNsOf,rmBd,rmMix,sfEval,sfCover,sfaPT,sfaModel,sfaCheck,sfQualList,opxRec,opxPut,opxOf,opxAuto,opdMerge,opxSmp,mgPeriod,mgAgg,mgSum,mgM,mgBudAlerts,mgCfg,legCost,orgTree,orgAll,orgSmp,bdgSum,bdgGet,bdgPut,accList,budBulk,mcl,mclSet,mclLast,orgOn,orgRes,orgReApply,orgReForm,bdgHas,cfgOrgRender,opxLv,opxPick,stTimes,skpMetrics,trSmpL,opxFromLive,trPeriod,trAgg,trEv,trSum,trNext,trIsoWeek,trRespSet,skpCfg,skpGrade,skpScore,skpAll,srpBuild,srpText,srpCsv,hmItems,todoCalc,stnGoDay,rtkDue,rtkItems,rtkOcc,rtkAlerts,rtkSample,otpMin,dcMin,hmCfg,cfgDeptShow,stPut,stRec,sfSetDefault,sfPatCalc,sltMin,sltMinStd,sltUse,sltRecon,sltSeg,sltDates,sltLegIndex,lvNorm,lvT,lvNear,msupAcc,msupAdd,msupOkA,msupWin,msupRecs,msupLiveSeat,msupSeat,msupRegSeat,msupExReg,alMrgOn,mkSupaRows,MSUP:()=>MSUP,MK:()=>MK,orgSplitAmt,stDel,msupPass,msupAcc,msupAdd,msupLf,mkLoad,mkSeatEst,mkMrgApply,mkSupAppend,mkSpfW,mkAo,mkLfBuild,mkLfQ,mkLf,mkAcc,mkAdd,mkcClose,MKP:()=>MKP,msupNeedLoad,msupEnsure,msupAMonth,msupGet,msupLiveDay,msupExRegLearn,msupPaxShare,supLfBuild,supRender,mkRender,msupLiveNeed,msupSrcOf,msupSrcCnt,msupLoad,msupFetchTx,msupAChk,msupAVal,msupSeatSig,msupWdMatch,mkPubAddSet,shareData,mergeShare,hubFiles,claimMine,recoverFiles,mkcRecs,mkCfgSig,mkCfgCheck,mkcOpen,mkcMerge,mkcCmp,supOnMerge,mkcHash,mkSeatEst,renderItg,itgRows,refresh,tlineHTML,cnlRowHTML,aogCalc,aogApply,aogTargets,openAog,closeAog,aogDelay,aogSwap,aogTyOk,AOGS:()=>AOG,pinHash,saveNow,lgMakerEnsure,canPage,loggedIn,mergeAdm,acPwChange,admCSV,lgLogout,audLog,meUser,admBr,pgGuard,openTeam,auth:()=>AUTH,renderAdm,sesTouch,ntcBar,ntcActive,errLog,errList,admDev,ADMS:()=>ADM,msupSeat,msupSeatFix,mkOpen,mkRetryDue,lvItems,mkSupaRows,mkSupFetch,mkSupChk,mkCmpAgg,mkCmpData,mkBuild,lvFetchJSON,lvHubRows,lvHistRows,netTx,dbVer,dnum,dstr,planSave,plnInit})};   // 점검용
function drawerTab(v){['det','iss','view'].forEach(k=>$('dw-'+k).hidden=k!==v);$('dwTab').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));}
function drawerShow(on){document.body.classList.toggle('dwoff',!on);$('dwBtn').setAttribute('aria-pressed',String(on));u().dwOff=on?0:1;requestAnimationFrame(()=>{fitHeight();render();});}
function initShell(){
  hmWire();rrWire();gplWire();rmDashWire();
  document.querySelectorAll('#tabs button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.tab)));
  document.querySelectorAll('#grps button').forEach(b=>b.addEventListener('click',()=>{const g=b.dataset.g,t=gLast[g]&&canPage(gLast[g])?gLast[g]:GRP[g].find(canPage);if(t)go(t);}));
  $('dwTab').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>drawerTab(b.dataset.v)));
  $('dwBtn').addEventListener('click',()=>{drawerShow(document.body.classList.contains('dwoff'));dirty();});
  if(u().dwOff)drawerShow(false);
  const pop=$('optPop'),ob=$('optBtn'),pclose=()=>{pop.hidden=true;ob.setAttribute('aria-expanded','false');};
  ob.addEventListener('click',e=>{e.stopPropagation();pop.hidden=!pop.hidden;ob.setAttribute('aria-expanded',String(!pop.hidden));
    if(!pop.hidden){pop.style.transform='';const r=pop.getBoundingClientRect(),w=document.documentElement.clientWidth,x=r.left<12?12-r.left:r.right>w-12?w-12-r.right:0;if(x)pop.style.transform=`translateX(${x}px)`;}});   /* 3.171.0 창이 화면 왼쪽 밖으로 잘리던 것 */
  document.addEventListener('click',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!ob.contains(e.target))pclose();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)pclose();});
  // 시각 칸: 930 · 0930 · 9:30 → 09:30 (24시간제)
  document.addEventListener('blur',e=>{const t=e.target;if(!t||!t.classList||!t.classList.contains('tm'))return;const d=t.value.replace(/\D/g,'');if(!d){t.classList.remove('bad');return;}
    const h=d.length<=2?+d:+d.slice(0,-2),m=d.length<=2?0:+d.slice(-2);if(h>23||m>59||d.length>4){t.classList.add('bad');t.title='00:00 ~ 23:59로 입력해 주세요';return;}t.classList.remove('bad');t.title='';t.value=pad(h)+':'+pad(m);},true);
  const setAbh=()=>document.documentElement.style.setProperty('--abh',$('appbar').offsetHeight+'px');setAbh();window.addEventListener('resize',setAbh);if(window.ResizeObserver)new ResizeObserver(setAbh).observe($('appbar'));
  syncTabs();
}
function setBig(on){big=on;document.body.classList.toggle('big',on);$('fsBtn').textContent=on?'전체 화면 종료':'전체 화면';if(on)window.scrollTo(0,0);requestAnimationFrame(()=>{fitHeight();render();});}
function addSeason(id,f,t,open,name){DB.seasons.push({id,name:name||'',from:f,to:t,open:open||''});DB.seasons.sort((a,b)=>a.from<b.from?-1:1);fillSelects();$('snSel').value=id;const prev=DB.seasons[DB.seasons.findIndex(s=>s.id===id)-1];if(prev)$('snCopy').value=prev.id;renderPats();dirty();}

async function init(){
  if(!POP&&!window.SD_APP&&!window.SD_DEMO)tabInit();   // 3.87.0: Garrula 단독 앱은 Liberaura 창과 함께 열어도 서로 잠그지 않음   // 3.44.8(S46-01): 자료를 읽기 전에 먼저 알려, 앞 탭이 잠긴 뒤의 자료를 읽음
  const d=await loadDB();DB=d?fillDefaults(d):defaultDB();BASE=d?baseSnap(DB):null;if(window.SD_DEMO){const st=$('saveState');if(st)st.textContent=(typeof SDL!=='undefined'&&SDL.lang==='en')?'Demo · not saved':'시연 · 저장하지 않음';const tb=$('teamBtn');if(tb)tb.hidden=true;}try{POPUI=JSON.parse(JSON.stringify(DB.ui));}catch(e){}await rvBoot();
  $('dDays').innerHTML=[1,2,3,4,5,6,7,10,14,21,28,31].map(n=>`<option value="${n}">${n}일</option>`).join('');
  $('metricSel').innerHTML=Object.keys(METRICS).map(k=>`<option value="${k}">${METRICS[k][0]}</option>`).join('');
  $('pTy').innerHTML=Object.keys(PTY).map(k=>`<option value="${k}">${PTY[k]}</option>`).join('');
  $('pDow').innerHTML=[1,2,3,4,5,6,7].map(n=>`<label class="chk"><input type="checkbox" value="${n}" checked>${DOWK[n]}</label>`).join('');
  $('aType').innerHTML=GROUPS.map(g=>`<option value="${g}">${TYPES[g].name}</option>`).join('');$('aType').value='A339';
  const setCab=()=>{const c=TYPES[$('aType').value].cab;$('aJ').value=c[0];$('aW').value=c[1];$('aY').value=c[2];};setCab();$('aType').addEventListener('change',setCab);
  try{mkInit();}catch(e){console.error(e);}
  try{supInit();}catch(e){console.error(e);}
  if(DB.ui)DB.ui.start=today();   // 바차트는 열 때마다 오늘(맨 위 「현지 시각」 기준 — 지점 현지 · UTC · 기기)부터 표시(3.23.0)
  fillSelects();fillPickers();syncControls();renderCfg();$('snSel').value=DB.seasons[0].id;renderPats();
  $('csvSnap').value=today();$('bDay').value=u().start;
  seg('segView','view');seg('segTm','tmode');seg('segMode','mode');
  const shift=n=>{u().start=dstr(dnum(u().start)+n);$('dDate').value=u().start;dirty();refresh();};
  $('dPrev').addEventListener('click',()=>shift(-1));$('dNext').addEventListener('click',()=>shift(1));
  $('dToday').addEventListener('click',()=>{u().start=today();$('dDate').value=u().start;dirty();refresh();});
  $('dDate').addEventListener('change',e=>{if(e.target.value){u().start=e.target.value;dirty();refresh();}});
  $('dDays').addEventListener('change',e=>{u().days=Number(e.target.value);u().fit=1;dirty();refresh();});
  $('metricSel').addEventListener('change',e=>{u().metric=e.target.value;u().view='sales';syncSeg('segView','view');dirty();render();});
  $('tzSel').addEventListener('change',e=>{u().tz=e.target.value;dirty();refresh();});
  $('focusStn').addEventListener('change',e=>{u().focus=e.target.checked?1:0;dirty();render();});
  $('tline').addEventListener('change',e=>{u().tline=e.target.checked?1:0;chart.classList.toggle('tline',e.target.checked);dirty();render();});
  $('cnlRow').addEventListener('change',e=>{u().cnlRow=e.target.checked?1:0;dirty();render();});
  $('zoom').addEventListener('input',e=>{u().pph=Number(e.target.value);u().fit=0;dirty();render();});
  $('fitBtn').addEventListener('click',()=>{u().fit=1;dirty();render();});
  // 도구 모음 확대 · 축소 — 기준 시각(가운데 또는 마우스 위치)을 유지
  const zmTo=(f,ax)=>{const U=u(),hw=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hw'))||150,o=U.pph;
    const n=Math.max(1.5,Math.min(130,o*f));if(Math.abs(n-o)<.01)return;
    const a=ax==null?(chart.clientWidth-hw)/2:Math.max(0,ax-hw),t=(chart.scrollLeft+a)/o;
    U.pph=n;U.fit=0;dirty();render();chart.scrollLeft=Math.max(0,t*n-a);};
  $('zmIn').addEventListener('click',()=>zmTo(1.25));
  $('zmOut').addEventListener('click',()=>zmTo(0.8));
  $('zmFit').addEventListener('click',()=>{u().fit=1;dirty();render();});
  chart.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=chart.getBoundingClientRect();zmTo(e.deltaY<0?1.15:1/1.15,e.clientX-r.left);},{passive:false});
  {let pd=0,pp=0;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    chart.addEventListener('touchstart',e=>{if(e.touches.length===2){pd=dist(e.touches);pp=u().pph;}},{passive:true});
    chart.addEventListener('touchmove',e=>{if(e.touches.length===2&&pd){e.preventDefault();const r=chart.getBoundingClientRect(),cx=(e.touches[0].clientX+e.touches[1].clientX)/2-r.left,f=(pp*dist(e.touches)/pd)/u().pph;if(Math.abs(f-1)>.04)zmTo(f,cx);}},{passive:false});
    chart.addEventListener('touchend',e=>{if(e.touches.length<2)pd=0;},{passive:true});}
  $('tall').addEventListener('change',e=>{u().tall=e.target.checked?1:0;chart.classList.toggle('tall',e.target.checked);fitHeight();dirty();});
  $('autoProp').addEventListener('change',e=>{u().autoProp=e.target.checked?1:0;dirty();});
  $('autoAsg').addEventListener('change',e=>{u().autoAsg=e.target.checked?1:0;dirty();if(e.target.checked)refresh();});
  $('asgBtn').addEventListener('click',()=>{begin();legs.forEach(l=>{if(l.tail==='TRAY'||(l.tail&&!tailById(l.tail)))l.tail=null;});const n0=legs.filter(l=>!l.tail).length;autoAssign(legs);end();dirty();refresh();const n1=legs.filter(l=>!l.tail).length;noticeMsg(n0?`미배정 ${n0}편 중 ${n0-n1}편을 배정했습니다.${n1?` 남은 ${n1}편은 조건에 맞는 기재가 없습니다.`:''}`:'미배정 편이 없습니다.');});   /* 3.45.2: 배정할 편이 없을 때도 결과를 알림(눌러도 반응이 없어 보이던 것) */
  $('undo').addEventListener('click',()=>{if(!UNDO.length)return;REDO.push(swapTx(UNDO.pop()));sel=null;swap=null;dirty();refresh();});
  $('redo').addEventListener('click',()=>{if(!REDO.length)return;UNDO.push(swapTx(REDO.pop()));sel=null;dirty();refresh();});
  $('viewSel').addEventListener('change',e=>{curView=e.target.value;applyView(DB.views.find(v=>v.name===curView));});
  // 전체 화면 · 도움말
  $('fsBtn').addEventListener('click',()=>{if(big){if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});setBig(false);return;}
    setBig(true);const el=document.documentElement;try{const p=el.requestFullscreen&&el.requestFullscreen();if(p&&p.catch)p.catch(()=>{});}catch(e){}});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&big)setBig(false);else setTimeout(()=>{fitHeight();render();},120);});
  // 맨 위 남색 바의 실제 높이(휴대폰은 두세 줄) — 도움말 · 대화 상자가 그 아래에서 시작하도록
  {const hd=()=>{const a=$('appbar');if(a)document.documentElement.style.setProperty('--hdrh',a.offsetHeight+'px');};hd();window.addEventListener('resize',hd);setTimeout(hd,800);if(window.ResizeObserver&&$('appbar'))new ResizeObserver(hd).observe($('appbar'));}
  $('helpBtn').addEventListener('click',()=>{if(!$('help').hidden){helpHide();return;}helpOpen();$('helpClose').focus();});   /* 3.45.2: 열려 있을 때 다시 누르면 닫힘 */
  $('legend').addEventListener('click',e=>{const b=e.target.closest('[data-hgo]');if(!b)return;if(lvMode()&&lvView())helpOpen('live');else helpOpen('chart',b.dataset.hgo);});
  $('helpClose').addEventListener('click',()=>{helpHide();$('helpBtn').focus();});
  // 나만의 바차트
  document.querySelectorAll('[data-pk]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.pk,U=u();if(k==='t-all')U.fT=null;else if(k==='t-none')U.fT=[];else if(k==='r-all')U.fR=null;else U.fR=[];fillPickers();dirty();render();}));
  $('pickRq').addEventListener('input',fillPickers);
  $('dimOther').addEventListener('change',e=>{u().dim=e.target.checked?1:0;dirty();render();});
  $('vSave').addEventListener('click',()=>{const n=$('vName').value.trim(),U=u();if(!n){$('vMsg').textContent='이름을 입력해 주세요.';return;}const v={name:n,fT:U.fT&&U.fT.slice(),fR:U.fR&&U.fR.slice(),hide:U.hide.slice(),dim:U.dim,days:U.days,tz:U.tz,view:U.view,metric:U.metric};const i=DB.views.findIndex(x=>x.name===n);i>=0?DB.views[i]=v:DB.views.push(v);curView=n;fillSelects();dirty();$('vMsg').textContent=`「${n}」 저장됨 — 위 「마이 바차트」에서 선택할 수 있습니다.`;});
  $('vDel').addEventListener('click',async()=>{if(!curView){$('vMsg').textContent=i18nMsgL('「마이 바차트」에서 삭제할 보기를 먼저 선택하세요.');return;}if(!(await ask(`마이 바차트 「${curView}」 — ${DELQ}`)))return;{const v=DB.views.find(x=>x.name===curView);if(v)toTrash('view',`마이 바차트 「${curView}」`,v);}DB.views=DB.views.filter(v=>v.name!==curView);$('vMsg').textContent=i18nMsgL(`「${curView}」 삭제됨`);curView='';applyView(null);});
  // 영업: 예약 입력 창
  $('enStn').innerHTML=`<option value="">전체 공항</option>`+Object.keys(DB.stn).sort((a,b)=>(DB.stn[a].kr||0)-(DB.stn[b].kr||0)||(a<b?-1:1)).map(c=>`<option value="${c}">${c} ${esc(DB.stn[c].n)}</option>`).join('');
  $('enClose').addEventListener('click',()=>{closeEntry();histPush('');});
  ['enStn','enTy','enItem','enUnit','enTyCol'].forEach(id=>$(id).addEventListener('change',()=>{renderEntry();dirty();}));$('enQ').addEventListener('input',renderEntry);
  const spanEnd=()=>{const v=$('enSpan').value,s=$('enStart').value||u().start;if(!v)return;if(v==='season'){const sn=DB.seasons.find(x=>x.from<=s&&x.to>=s);$('enEnd').value=sn?sn.to:dstr(dnum(s)+89);}else{$('enEnd').value=dstr(dnum(s)+(+v)-1);u().en.span=+v;}};
  $('enSpan').addEventListener('change',()=>{spanEnd();renderEntry();dirty();});
  $('enStart').addEventListener('change',()=>{if($('enSpan').value)spanEnd();else if($('enEnd').value<$('enStart').value)$('enEnd').value=dstr(dnum($('enStart').value)+13);renderEntry();});
  $('enEnd').addEventListener('change',()=>{$('enSpan').value='';renderEntry();});
  $('enTab').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>enTab(b.dataset.v)));
  ['isSpan','isStn','isLow'].forEach(id=>$(id).addEventListener('change',()=>{renderEnSt();dirty();}));
  $('isTbl').addEventListener('click',e=>{const b=e.target.closest('button.wk');if(b)isGo(b.dataset.rk,+b.dataset.w);});
  $('enTbl').addEventListener('click',e=>{const b=e.target.closest('.gcell');if(!b)return;const l=en.legs.find(x=>x.id===b.dataset.g);if(l)openG(l);});
  $('gdlg').addEventListener('click',e=>{if(e.target===$('gdlg'))closeG();});
  // 관리대장
  $('lgStn').innerHTML=$('enStn').innerHTML;$('lgDow').innerHTML=[1,2,3,4,5,6,7].map(n=>`<label class="chk"><input type="checkbox" value="${n}" checked>${DOWK[n]}</label>`).join('');
  $('lgStn').addEventListener('change',renderLed);$('lgQ').addEventListener('input',renderLed);$('lgNN').addEventListener('change',renderLed);
  const lgClear=()=>{lgEdit=null;$('lgEditing').textContent='';$('lgNm').value='';$('lgS').value='';$('lgMemo').value='';$('lgTl').value='';$('lgNn').checked=true;};
  $('lgNew').addEventListener('click',()=>{lgClear();$('lgMsg').textContent='새로 등록할 내용을 입력하고 「대장에 저장」을 누르세요.';});
  $('lgSave').addEventListener('click',()=>{const m=$('lgMsg'),k=$('lgFn').value,nm=$('lgNm').value.trim(),s=Math.round(+$('lgS').value||0),f=$('lgF').value,t=$('lgT').value,dow=[...$('lgDow').querySelectorAll('input')].filter(c=>c.checked).map(c=>c.value).join('');if(!recCan('grp')){m.textContent=recNo();return;}if(recStale('grp',lgEdit,lgTok)){m.textContent=recStaleT();return;}
    if(!k){m.textContent='편을 선택해 주세요.';return;}if(!nm){m.textContent='이름(여행사 · 단체명)을 입력해 주세요.';return;}if(s<=0){m.textContent='좌석 수를 입력해 주세요.';return;}if(!f||!t||f>t||!dow){m.textContent='적용 기간과 요일을 확인해 주세요.';return;}
    const [fn,fr]=k.split('|'),p=DB.pats.find(x=>x.fn===fn&&x.fr===fr);if(!canEdit(fr,p?p.to:'')){m.textContent='이 편은 담당 공항이 아니거나 조회 권한이어서 입력할 수 없습니다.';return;}const tl=$('lgTl').value===''?null:+$('lgTl').value,base={ty:$('lgTy').value,nm,fn,fr,to:p?p.to:'',f,t,dow,s,ok:$('lgNn').checked?0:1,tl,memo:$('lgMemo').value.trim()};
    const g=lgEdit&&DB.grp[lgEdit]?Object.assign(DB.grp[lgEdit],base):grpNew(base);grpSave(g);if(g.pid)grpRtUp(g);else if(g.rt)grpRt(g);const stt=grpStat(g);dirty();lgClear();renderLed();m.textContent=`「${nm}」 저장됨 — ${fn} ${stt.n}편에 적용됩니다.`;});

  let enBusy=false;$('enTbl').addEventListener('change',e=>{if(enBusy)return;const t=e.target;if(t.dataset.k){const l=en.legs.find(x=>x.id===t.dataset.k);if(!l)return;const raw=t.value;const cv0=cellVal(raw);if(cv0.d!=null&&enDisp(l,$('enItem').value,enUnitOf())==null){$('enMsg').textContent='값이 없는 칸에는 더하거나 제외할 수 없습니다. 숫자를 그대로 입력해 주세요.';t.value='';return;}if(cv0.bad){$('enMsg').textContent=`「${raw}」은 숫자가 아니어서 입력하지 않았습니다. 숫자, 또는 +5 · -3처럼 입력해 주세요.`;const v0=enDisp(l,$('enItem').value,enUnitOf());t.value=v0==null?'':v0;return;}enSet(l,raw);const v=enDisp(l,$('enItem').value,enUnitOf());t.value=v==null?'':v;t.classList.toggle('has',t.value!=='');dirty();}
    else if(t.dataset.row!==undefined){const r=en.rows[+t.dataset.row];if(!r)return;Object.values(r.by).forEach(l=>enSet(l,t.value));dirty();enBusy=true;try{renderEntry();}finally{enBusy=false;}}});
  $('enTbl').addEventListener('keydown',e=>{const t=e.target;if(t.tagName!=='INPUT'||!(e.key==='Enter'||e.key==='ArrowDown'||e.key==='ArrowUp'))return;e.preventDefault();const dir=e.key==='ArrowUp'?-1:1;let r=+t.dataset.r+dir;
    for(;r>=0&&r<en.rows.length;r+=dir){const n=$('enTbl').querySelector(`input[data-r="${r}"][data-c="${t.dataset.c}"]`);if(n){t.dispatchEvent(new Event('change',{bubbles:true}));n.focus();n.select();break;}}});
  $('enAllBtn').addEventListener('click',()=>{const v=$('enAll').value.trim(),m=$('enMsg');if(v===''){m.textContent='채울 값을 입력해 주세요.';return;}if(cellVal(v).bad){m.textContent='숫자, 또는 +5 · -3처럼 입력해 주세요.';return;}let n=0;en.rows.forEach(r=>Object.values(r.by).forEach(l=>{if(enSet(l,v))n++;}));dirty();renderEntry();$('enMsg').textContent=cellVal(v).d!=null?`${n}칸에 ${v}${unitTxt()}를 더했습니다. 값이 없던 칸은 그대로 유지했습니다.`:`${n}칸을 ${v}${unitTxt()}로 채웠습니다. 값을 아는 편만 수정해 입력하세요.`;});
  // 요일별로 채우기
  $('enDowBtn').addEventListener('click',()=>{const m=$('enMsg'),vs={};let any=0,bad=0;$('enDow').querySelectorAll('input').forEach(x=>{const t=x.value.trim();if(t==='')return;if(cellVal(t).bad){bad++;return;}vs[x.dataset.w]=t;any++;});
    if(bad){m.textContent='요일 칸에는 숫자, 또는 +5 · -3처럼 입력해 주세요.';return;}if(!any){m.textContent='요일 칸에 값을 하나 이상 입력해 주세요.';return;}
    let n=0;en.rows.forEach(r=>Object.values(r.by).forEach(l=>{const v=vs[isoDow(dnum(l.date))];if(v!=null&&enSet(l,v))n++;}));dirty();renderEntry();
    m.textContent=`${n}칸을 요일별 값으로 채웠습니다(${[1,2,3,4,5,6,7].filter(w=>vs[w]!=null).map(w=>DOWK[w]+' '+vs[w]).join(' · ')}${unitTxt()}). 비워 둔 요일은 그대로입니다.`;});
  $('enDowClr').addEventListener('click',()=>{$('enDow').querySelectorAll('input').forEach(x=>x.value='');});
  // 엑셀 범위 붙여넣기: 누른 칸을 왼쪽 위로 해서 칸마다 입력
  $('enTbl').addEventListener('paste',e=>{const t=e.target;if(t.tagName!=='INPUT'||t.dataset.r===undefined)return;const txt=(e.clipboardData||window.clipboardData).getData('text');const G=parseGrid(txt);if(!G.length||(G.length===1&&G[0].length===1))return;e.preventDefault();
    const r0=+t.dataset.r,c0=+t.dataset.c;let n=0,bad=0,skip=0,lock=0;
    G.forEach((row,i)=>{const R=en.list[r0+i];if(!R){skip+=row.length;return;}row.forEach((raw,j)=>{if(raw==='')return;const c=c0+j;if(c>=en.dates.length){skip++;return;}if(cellVal(raw).bad){bad++;return;}
      if(c<0){let k=0;Object.values(R.by).forEach(l=>{if(enSet(l,raw))k++;});k?n++:lock++;return;}const l=R.by[en.dates[c]];if(!l){skip++;return;}enSet(l,raw)?n++:lock++;});});
    dirty();renderEntry();$('enMsg').textContent=`붙여넣기: ${n}칸 입력`+(bad?` · 숫자가 아닌 ${bad}칸 건너뜀`:'')+(skip?` · 운항하지 않는 날이거나 표 밖이라 ${skip}칸 건너뜀`:'')+(lock?` · 잠긴 칸 ${lock}개`:'')+'.';});
  // 표를 엑셀로 복사(보이는 값 그대로)
  $('enCopy').addEventListener('click',()=>{if(!en.list||!en.list.length){$('enMsg').textContent='복사할 편이 없습니다.';return;}const it=$('enItem').value;if(it==='grp'){$('enMsg').textContent='블록 · 인센티브는 「좌석 블록 대장」 탭에서 확인해 주세요.';return;}
    const head=['편명','구간','출발(현지)','일괄'].concat(en.dates.map(d=>d.slice(5)+'('+DOWK[isoDow(dnum(d))]+')')),lines=[head.join('\t')].concat(en.list.map(r=>[r.fn,r.from+'–'+r.to,r.clk.slice(0,2)+':'+r.clk.slice(2),''].concat(en.dates.map(d=>{const l=r.by[d];if(!l)return '';const v=enDisp(l,it,enUnitOf());return v==null?'':v;})).join('\t')));
    clip(lines.join('\n')).then(()=>{$('enMsg').textContent=`${en.list.length}편 × ${en.dates.length}일을 복사했습니다(단위 ${unitTxt()}). 엑셀에서 수정한 후 숫자 부분만 선택해 복사하고 첫 날짜 칸에 붙여넣으면 그대로 입력됩니다.`;}).catch(()=>{$('enMsg').textContent='이 화면에서는 복사 기능을 사용할 수 없습니다. PC에 저장한 프로그램 파일로 열어 주세요.';});});
  arm($('enClr'),()=>{let n=0;en.rows.forEach(r=>Object.values(r.by).forEach(l=>{const e2=enteredRec(l);if(e2&&e2[$('enItem').value]!=null&&enSet(l,''))n++;}));dirty();renderEntry();$('enMsg').textContent=`${n}칸의 입력을 삭제했습니다.`;});
  // 영업: 공유
  $('shEx').addEventListener('click',async()=>{try{await rvPass();}catch(e){}const txt=JSON.stringify(rvOutData(shareData(),true)),name=`Liberaura_입력_${(u().me||'공유').replace(/[^\w가-힣]/g,'')}_${today()}.json`,m=$('shMsg2');try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=dlNm(name);document.body.appendChild(a);a.click();a.remove();m.textContent=`${name} 내보내기 완료 — 이 파일을 전달하면 받는 사람이 「수신 파일 병합」으로 합칩니다.`;}catch(e){m.textContent='이 화면에서는 다운로드 기능을 사용할 수 없습니다. PC에 저장한 프로그램 파일로 열어 주세요.';}});
  $('shIm').addEventListener('click',async()=>{const fs=[...$('shFile').files],m=$('shMsg2');if(!fs.length){m.textContent='받은 파일을 먼저 선택해 주세요.';return;}let n=0,bad=0;for(const f of fs){try{const o=JSON.parse(await f.text());if(o.type!=='tw-barchart-share')throw 0;n+=mergeShare(o);}catch(e){bad++;}}await rvAfter();dirty();refresh();supOnMerge();m.textContent=`${fs.length-bad}개 파일을 합쳤습니다 — 새로 반영된 기록 ${n}건${bad?`, ${bad}개는 이 프로그램의 공유 파일이 아니어서 건너뜀`:''}.`;});
  initMgmt();renderChx();initShell();initPrint();siInit();altInit();aogInit();admInit();try{msgWire();}catch(e){console.error(e);}rvInit();histDlgInit();netInit();slotInit();sfWire();sfaWire();srpWire();skpWire();rtkWire();cfgWire();mgtWire();fareInit();salesInit();liveInit();
  $('tdStn').addEventListener('change',()=>{u().tdStn=$('tdStn').value;dirty();renderTodo();});
  $('tdFirst').addEventListener('change',()=>{u().home=$('tdFirst').checked?'todo':'chart';dirty();homeFill();});
  homeFill();$('homePg').addEventListener('change',()=>{u().home=$('homePg').value;dirty();});
  if(window.SD_DEMO)try{
    const v=localStorage.getItem('sd-fz');
    if(FZV.includes(v))u().fz=v;
  }catch(e){}
  fzApply(u().fz||'1');$('tourAgain').addEventListener('click',()=>tourStart());$('segFz').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{u().fz=b.dataset.v;fzApply(b.dataset.v);dirty();}));
  const openSync=()=>{$('openAll').checked=openAll();$('openMsg').textContent=openAll()?'현재: 모든 권한 해제됨':'현재: 사용자 권한 적용';};openSync();
  $('openAll').addEventListener('change',e=>{if(e.target.checked&&(()=>{const A=DB.adm;if(!A||!A.on)return false;const x=loggedIn()?meUser():null;return !x||x.role!=='A';})()){e.target.checked=false;$('openMsg').textContent='관리자만 켤 수 있습니다.';return;}u().openAll=e.target.checked?1:0;dirty();openSync();try{pgGuard();fillRev();}catch(x){}refresh();});
  $('tdGrid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.more){td.more[d.more]=!td.more[d.more];renderTodo();return;}
    if(d.tsl){SL.sn=d.tsl;SL.tab='cal';go('slot');return;}
    if(d.tsch){go('sched');return;}
    if(d.tschx){DB.schCx=[];dirty();renderTodo();return;}
    if(d.tnr){go('live');setTimeout(()=>{const x=$('lvMiss');if(x&&!x.hidden)x.scrollIntoView({block:'start'});},300);return;}
    if(d.tbud){MG.bv='var';MG.bk='M';MG.bd=d.tbud+'-15';MG.bu=d.tbu||'';go('bud');return;}
    if(d.trt){if(DB.stn[d.trt])RTK.st=d.trt;RTK.v='todo';go('rtk');return;}if(d.tql){SF.stn=d.tql;SF.tab='emp';go('sft');return;}
    if(d.tdc){go('stn');$('stSel').value=d.tdcs;ST.dc=d.tdc;renderStn();if([...$('stDay').options].some(o=>o.value===d.tdcd)){$('stDay').value=d.tdcd;renderStn();}return;}
    if(d.tsp){MSUP.route=d.tsp;MSUP.sc='all';go('sup');return;}
    if(d.tspd){MSUP.cmpOpen=1;go('sup');setTimeout(()=>{const x=$('spCmpBox');if(x)x.scrollIntoView({block:'start'});},600);return;}
    if(d.tgp){GP.sel=d.tgp;GP.st='all';GP.past=true;go('gpl');return;}
    if(d.tfs){FR.tab='sv';go('fare');return;}
    if(b.id==='tdNone'){go('entry');enTab('st');return;}
    if(b.id==='tdOvAll'){u().ovw=[];dirty();renderTodo();return;}
    if(d.oh){const l=todoLeg(d.oh);if(l)openHist(l);else $('tdMsg').textContent='이 편은 지금 스케줄에 없습니다.';return;}
    if(d.ok){u().ovw=(u().ovw||[]).filter(o=>o.t+'|'+o.k+'|'+o.sn!==d.ok);dirty();renderTodo();return;}
    if(d.tx||d.ts){const x=DB.chx[d.tx||d.ts];if(!x)return;if(d.tx){const t0=today();gotoDate(x.ef<t0?t0:x.ef);}else{go('sched');const eb=document.querySelector(`#cxTbl [data-xe="${x.id}"]`);if(eb)eb.click();}return;}
    const id=d.tv||d.tg||d.te;if(!id)return;if(d.tv){gotoLeg(id);return;}const l=todoLeg(id);if(!l)return;if(d.tg)openG(l);else todoEntry(l);});
  $('thinBtn').addEventListener('click',()=>runThin(true));$('recBtn').addEventListener('click',()=>hubRecover());
  arm($('trEmpty'),()=>{DB.trash=[];dirty();renderTrash();renderDataState();$('dataMsg').textContent='휴지통을 비웠습니다. 블록 · 인센티브, 부정기 · 전세, 사용자는 다른 사용자 화면과의 동기화를 위해 삭제 후 90일 동안 목록에 남습니다.';});
  if(purgeTrash(90))dirty();renderDataState();
  if(u().thinAt!==today())setTimeout(()=>{if(!drag)runThin(false);},4000);   // 하루 한 번, 열고 조금 뒤에
  $('enCond').addEventListener('click',()=>enCondSet(!$('enIn').classList.contains('condoff')));
  if(navigator.maxTouchPoints>0)document.body.classList.add('touch');$('tdrag').addEventListener('change',e=>chart.classList.toggle('tdrag',e.target.checked));
  $('cfmOk').addEventListener('click',()=>cfmDone&&cfmDone(true));$('cfmNo').addEventListener('click',()=>cfmDone&&cfmDone(false));$('cfm').addEventListener('click',e=>{if(e.target===$('cfm')&&cfmDone)cfmDone(false);});
  const ovs=['entry','dash','team','help','gdlg','gpDlg','altDlg','histDlg','cfm','prn'].map($),lock=()=>{document.body.classList.toggle('modal',ovs.some(o=>!o.hidden));syncTabs();};new MutationObserver(lock).observe(document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});lock();
  initTeam();
  // 영업: 엑셀 · CSV
  for(const id of ['shFile','csvFile','imFile'])$(id).addEventListener('change',e=>{const f=[...e.target.files],m=document.querySelector(`.flnm[data-for="${id}"]`);if(m)m.textContent=f.length>1?tL(`${f[0].name} 외 ${f.length-1}개`,`${f[0].name} and ${f.length-1} more`):f.length?f[0].name:'';});
  $('csvFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$('csvText').value=String(r.result);};r.readAsText(f);});
  $('csvApply').addEventListener('click',()=>{const txt=$('csvText').value;if(!txt.trim()){$('csvMsg').textContent='붙여넣거나 파일을 선택한 후 눌러 주세요.';return;}const r=applyCSV(txt,$('csvSnap').value||today());
    $('csvMsg').textContent=r.ok?`${r.ok}행 반영(기준일 ${$('csvSnap').value||today()})${r.bad?`, ${r.bad}행은 편명·날짜가 맞지 않아 건너뜀`:''}${r.deny?`, ${r.deny}행은 입력할 권한이 없어 건너뜀`:''}. 자료가 없는 편은 회색으로 표시됩니다.`:(r.err||'일치하는 편이 없습니다. 편명과 출발일(출발지 현지 날짜, 예: 2026-11-27)을 확인해 주세요.');
    if(r.ok){u().view='sales';syncControls();dirty();}render();});
  $('csvTpl').addEventListener('click',()=>{const seen=new Set(),rows=['편명\t출발일\t예약\t비즈니스\t프리미엄\t이코노미\t단체\t대기\t발권\t평균운임\t부가매출\t직판\t간판\t환승\t목표\t전년'];visF.filter(inWin).forEach(l=>{const k=l.fn+'\t'+l.date;if(!seen.has(k)){seen.add(k);rows.push(k);}});const txt=rows.join('\n');
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>{$('csvMsg').textContent=`${rows.length-1}편 양식을 복사했습니다. 엑셀에 붙여넣어 작성한 후 표 전체를 복사해 다시 붙여넣으세요.`;}).catch(()=>{$('csvText').value=txt;$('csvMsg').textContent='복사 기능을 사용할 수 없어 위 입력란에 양식을 표시했습니다. 전체를 선택해 복사하세요.';});});
  $('smpOn').addEventListener('change',e=>{u().sample=e.target.checked?1:0;dirty();render();});
  $('grpSel').addEventListener('change',e=>{u().grp=e.target.value;dirty();renderSales();});
  $('srtSel').addEventListener('change',e=>{u().srt=e.target.value;dirty();renderSales();});
  // 지점 운송 현황
  $('stSel').addEventListener('change',()=>{ST.dc=null;ST.irr=null;renderStn();});$('stDay').addEventListener('change',()=>{ST.dc=null;ST.irr=null;renderStn();});try{stnInit();}catch(e){console.error(e);}
  [['stIo','io'],['stIc','ic'],['stDo','do'],['stDc','dc']].forEach(([id,k])=>$(id).addEventListener('change',e=>{const n=Number(e.target.value);if(n>=0){DB.cfg.cnt[k]=n;dirty();renderStn();}}));
  // 스케줄 · 시즌
  $('snSel').addEventListener('change',renderPats);$('pQ').addEventListener('input',renderPats);$('pMode').addEventListener('change',renderPats);
  $('snId').addEventListener('input',e=>{const sd=seasonDates(e.target.value.trim().toUpperCase());if(sd){$('snFrom').value=sd.from;$('snTo').value=sd.to;}});
  $('snAdd').addEventListener('click',()=>{const id=$('snId').value.trim().toUpperCase(),f=$('snFrom').value,t=$('snTo').value,m=$('snMsg');if(!id||!f||!t||f>t){m.textContent='시즌 이름과 시작·종료일을 확인해 주세요.';return;}if(DB.seasons.some(s=>s.id===id)){m.textContent='같은 이름의 시즌이 이미 있습니다.';return;}const sd=seasonDates(id);addSeason(id,f,t,$('snOpen').value,sd?sd.name:'');$('snId').value='';m.textContent=`${id} 추가됨 (${f} ~ ${t}). 아래에서 이전 시즌 스케줄을 복사해 올 수 있습니다.`;});
  $('snNext').addEventListener('click',()=>{const id=nextSeasonId(),m=$('snMsg'),sd=id&&seasonDates(id);if(!sd||DB.seasons.some(s=>s.id===id)){m.textContent='다음 시즌을 자동으로 정할 수 없습니다. 이름과 날짜를 직접 입력해 주세요.';return;}addSeason(id,sd.from,sd.to,'',sd.name);m.textContent=`${id} 추가됨 (${sd.from} ~ ${sd.to}). 아래 「복사」로 이전 시즌 스케줄을 가져오세요.`;});
  $('snCopyBtn').addEventListener('click',()=>{const to=$('snSel').value,fr=$('snCopy').value,m=$('snMsg');if(to===fr){m.textContent='같은 시즌으로는 복사할 수 없습니다. 「작업할 시즌」과 「가져올 시즌」을 다르게 선택해 주세요.';return;}const src=DB.pats.filter(p=>p.sn===fr);if(!src.length){m.textContent=`${fr}에 스케줄이 없습니다.`;return;}const have=new Set(DB.pats.filter(p=>p.sn===to).map(p=>p.fn+p.fr+p.dep+p.dow));let n=0;src.forEach(p=>{if(have.has(p.fn+p.fr+p.dep+p.dow))return;DB.pats.push(Object.assign({},p,{id:'P'+(seqNext()),sn:to,ef:'',et:'',src:'U'}));n++;});dirty();renderPats();fillPickers();refresh();m.textContent=`${fr} → ${to}: ${n}행 복사됨(이미 있는 행은 제외). 시즌에 맞게 시각·요일을 수정해 사용하세요.`;});
  $('pNew').addEventListener('click',()=>{editPid=null;$('pEditing').textContent='';$('pFn').value='';$('pMsg').textContent='';});
  $('pSave').addEventListener('click',()=>{const m=$('pMsg'),sn=$('snSel').value,fn=$('pFn').value.trim().toUpperCase().replace(/\s/g,''),fr=$('pFr').value,to=$('pTo').value,dow=getDow(),dep=$('pDep').value,arr=$('pArr').value;
    if(!fn||!dep||!arr||!dow){m.textContent='편명 · 출발/도착 시각 · 요일을 확인해 주세요.';return;}if(fr===to){m.textContent='출발지와 도착지가 같습니다.';return;}
    const mk=(fn,fr,to,dep,arr)=>({sn,fn,fr,to,dep:hhmm(dep),arr:hhmm(arr),dow,ty:$('pTy').value,ef:$('pEf').value||'',et:$('pEt').value||'',src:'U'});
    if(editPid){const p=DB.pats.find(x=>x.id===editPid);if(p)Object.assign(p,mk(fn,fr,to,dep,arr));m.textContent=i18nMsgL(`${fn} 수정됨`);}
    else{DB.pats.push(Object.assign({id:'P'+(seqNext())},mk(fn,fr,to,dep,arr)));m.textContent=i18nMsgL(`${sn} 시즌에 ${fn} ${fr}–${to} 추가됨`);
      if($('pRt').checked){const f2=$('pFn2').value.trim().toUpperCase().replace(/\s/g,'');if(f2&&$('pDep2').value&&$('pArr2').value){DB.pats.push(Object.assign({id:'P'+(seqNext())},mk(f2,to,fr,$('pDep2').value,$('pArr2').value)));m.textContent+=i18nMsgL(` · ${f2} ${to}–${fr} 추가됨`);}else m.textContent+=i18nMsgL(' (복편은 편명·시각이 비어 있어 등록하지 않음)');}}
    editPid=null;$('pEditing').textContent='';dirty();renderPats();fillPickers();refresh();});
  // 기재 · 블록
  $('bAdd').addEventListener('click',()=>{const m=$('bMsg'),tm=/^(\d{2}):(\d{2})$/.exec($('bTime').value),hrs=Number($('bHrs').value),tid=$('bTail').value,day=$('bDay').value;if(!tm||!(hrs>0)||!tailById(tid)||!day){m.textContent='기재 · 시작일 · 시각 · 길이를 확인해 주세요.';return;}
    const s=dnum(day)*1440+Number(tm[1])*60+Number(tm[2]),kind=$('bKind').value;begin();const id='B'+(seqNext());DB.blocks.push({id,tail:tid,s,e:s+hrs*60,kind,label:$('bLabel').value.trim()||(kind==='MX'?'정비':kind)});end();sel={kind:'blk',id};dirty();refresh();reveal(id);m.textContent='블록 추가됨 — 차트에서 확인하세요.';});
  // 점검 기준
  $('cfCurfewSave').addEventListener('click',()=>{const list={};let bad=0;$('cfCurfew').value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean).forEach(x=>{const k=/^([A-Za-z]{3})\s+(\d{2}):?(\d{2})\s*[-~]\s*(\d{2}):?(\d{2})$/.exec(x);if(k)list[k[1].toUpperCase()]=[+k[2]*60+ +k[3],+k[4]*60+ +k[5]];else bad++;});if(bad){$('cfMsg').textContent=i18nMsgL(`형식이 맞지 않는 항목이 ${bad}개 있어 저장하지 않았습니다. 예: GMP 2300-0600`);return;}DB.cfg.curfew.list=list;dirty();render();renderCfg();$('cfMsg').textContent=i18nMsgL(`커퓨 ${Object.keys(list).length}곳 저장됨`);});
  // 저장 · 백업
  $('exBtn').addEventListener('click',async()=>{try{await rvPass();}catch(e){}const txt=JSON.stringify(rvOutData(DB,true)),name=`Liberaura_백업_${today()}.json`,m=$('dataMsg');try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=dlNm(name);document.body.appendChild(a);a.click();a.remove();u().bkAt=today();dirty();renderDataState();m.textContent=`${name} 내보내기 완료 (${(txt.length/1024).toFixed(0)}KB). 다운로드 폴더를 확인하세요. 다운로드되지 않으면 PC에 저장한 프로그램 파일로 열어 다시 눌러 주세요.`;}catch(e){m.textContent='이 화면에서는 다운로드 기능을 사용할 수 없습니다. PC에 저장한 프로그램 파일로 열어 주세요.';}});
  $('imBtn').addEventListener('click',()=>{const f=$('imFile').files[0],m=$('dataMsg');if(!f){m.textContent='백업 파일(.json)을 먼저 선택해 주세요.';return;}const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(String(r.result));if(!d||d.ver!==2||!d.pats||!d.tails)throw 0;delete d.bcl;DB=fillDefaults(d);   /* 3.193.0: 서버 저장 순서 표식은 가져오지 않음 — 자료가 통째로 바뀐 것을 엔진이 알고 서버 자료로 다시 맞추며, 가져온 내용은 보관 목록에 둠 */
salesFlag(true);UNDO.length=0;REDO.length=0;sel=null;curView='';fillSelects();fillPickers();syncControls();renderCfg();renderPats();rvAfter().then(()=>{fillRev();dirty();refresh();});m.textContent='백업을 불러왔습니다.'+(rvOn()&&!RVK?' 이 백업은 매출이 암호로 잠겨 있습니다. 「팀 공유 → 사용자 · 권한」에서 암호를 입력하면 표시됩니다.':'');}catch(e){m.textContent='이 프로그램의 백업 파일이 아닙니다.';}};r.readAsText(f);});
  arm($('rsOps'),()=>{if(typeof bclLive==='function'&&bclLive())BCL.ask=1;DB.inst={};DB.blocks=[];UNDO.length=0;REDO.length=0;sel=null;dirty();refresh();$('dataMsg').textContent='변경한 시각·기재·결항·블록을 삭제하고 다시 자동 배정했습니다. 스케줄·기재·영업 자료·메모는 그대로 유지됩니다.';});
  arm($('rsAll'),()=>{DB=defaultDB();salesFlag(true);UNDO.length=0;REDO.length=0;sel=null;curView='';fillSelects();fillPickers();syncControls();renderCfg();$('snSel').value=DB.seasons[0].id;renderPats();dirty();refresh();$('dataMsg').textContent='처음 상태(공개 시간표 기본값)로 되돌렸습니다.';});
  // 키보드
  document.addEventListener('keydown',e=>{if(!$('cfm').hidden){if(e.key==='Escape'){e.preventDefault();cfmDone&&cfmDone(false);}return;}if(e.key==='Escape'&&!$('help').hidden){helpHide();return;}if(e.key==='Escape'&&!$('team').hidden){closeTeam();return;}if(e.key==='Escape'&&!$('gdlg').hidden){closeG();return;}if(e.key==='Escape'&&!$('dash').hidden){closeDash();histPush('');return;}if(!$('dash').hidden||!$('team').hidden)return;if(e.key==='Escape'&&!$('entry').hidden){closeEntry();histPush('');return;}if(!$('entry').hidden)return;if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return;}
    if(e.key==='Escape'){sel=null;swap=null;render();return;}
    if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&sel&&sel.kind==='leg'){const l=legById(sel.id);if(!l)return;e.preventDefault();begin();moveLegs(legs,[l.id],(e.key==='ArrowRight'?1:-1)*(e.shiftKey?30:5),null);end();dirty();refresh();}});
  let rz=null;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{fitHeight();if(u().fit&&!drag)render();},200);});
  refresh();fitHeight();window.addEventListener('load',()=>fitHeight());
  {const h=homePg();if(h!=='chart'||!canPage('chart'))go(canPage(h)?h:PAGES.find(canPage)||'chart');setTimeout(()=>todoBadge(),1200);setTimeout(()=>{try{if($('login').hidden)tourMaybe();}catch(e){}},1600);}
  histInit();
  const now=Date.now()/60000;if(now>ws&&now<we&&!u().fit)chart.scrollLeft=Math.max(0,px(now)-160);
  setInterval(()=>{if(!drag&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))render();},60000);
  if(d){$('saveState').textContent='';if(d.rev!==undefined)dirty();}else saveNow();
  if(!POP)startTeam();
  authStart();
  popInit();
}
/* 3.44.0: 화면 분리(여러 모니터) — 원래 창의 「새 창」 단추로 지금 화면만 새 창에. 같은 화면은 같은 창 하나(이름 sdpop_<화면>)로 다시 앞으로 */
function popCur(){return !$('entry').hidden?'entry':!$('dash').hidden?'dash':curTab;}
/* 3.46.0: 그룹웨어 화면 이름 · 「지금 보고 있는 것」(문서함 · 문서 · 계약 · 사규 쪽 · 예약 날짜 등)을 새 창에 그대로 */
const PGWN={wk:'결재',rq:'기안',gd:'사규 · 매뉴얼',ct:'계약',rs:'자원 예약',bd:'게시판',sv:'설문',my:'내 정보',att:'근태',cert:'제증명',hrm:'인사 관리',trn:'교육 관리대장',eln:'이러닝',tsc:'교육 일정 · 만료',qlf:'자격 관리',pay:'급여',crw:'승무원 스케줄',og:'조직도',acl:'권한 관리',fm:'양식 관리',gw:'홈',cal:'달력',aud:'수검 · 점검',wl:'일지 · 브리핑'},pgNm=t=>t==='entry'?'예약 입력':PGN[t]||PGWN[t]||t,POPSRV=new Set(['wk','rq','gd','ct','rs','og','acl','bd','fm','sv','my','cert','att','hrm','trn','eln','tsc','qlf','pay','crw','cal','aud','wl']);
function popState(t){try{if(t==='wk')return {box:GW.box,sel:GW.sel||''};if(t==='ct')return {box:CT.box,doc:CT.view==='doc'&&CT.doc&&CT.doc.doc?CT.doc.doc.id:''};if(t==='gd')return {sp:GD.sp||'',sel:GD.sel||''};
  if(t==='rs')return {mode:RS.mode,sel:RS.sel||'',d:RS.d||0,view:RS.view};if(t==='og')return {sel:OG.sel||''};if(t==='sv')return {box:SY.box,id:SY.view==='doc'&&SY.cur?SY.cur.sv.id:''};if(t==='bd')return {sel:BD.sel||'',post:BD.view==='post'&&BD.post?BD.post.post.id:''};if(t==='acl')return {sys:AC.sys,view:AC.view,uid:AC.uid||''};}catch(e){}return null;}
function popApply(t,s){if(!s||typeof s!=='object')return;const str=v=>typeof v==='string'&&v.length<80?v:'';try{
  if(t==='wk'){GW.box=str(s.box)||GW.box;GW.sel='';if(typeof gwOpen==='function')gwOpen();if(str(s.sel))setTimeout(()=>{try{gwDoc(str(s.sel));}catch(_){}} ,400);}
  else if(t==='ct'){if(str(s.box))CT.box=str(s.box);if(str(s.doc))ctDoc(str(s.doc));else{CT.view='list';ctLoad();}}
  else if(t==='gd'){if(str(s.sp))GD.sp=str(s.sp);gdOpen().then(()=>{if(str(s.sel))gdPage(str(s.sel));});}
  else if(t==='sv'){if(['todo','all','mine'].includes(s.box))SY.box=s.box;if(str(s.id))syDoc(str(s.id));else{SY.view='list';syOpen();}}
  else if(t==='bd'){BD.sel=str(s.sel);if(s.post){BD.view='post';bdOpen().then(()=>bdPost(str(s.post)));}else{BD.view='list';bdOpen();}}
  else if(t==='rs'){if(['grid','my','todo','adm'].includes(s.mode))RS.mode=s.mode;RS.sel=str(s.sel);if(Number.isFinite(s.d)&&s.d>0)RS.d=s.d;if(s.view==='week'||s.view==='day')RS.view=s.view;rsOpen();}
  else if(t==='og'){if(str(s.sel))ogFocus(str(s.sel),'');}
  else if(t==='acl'){if(AC_SYS.includes(s.sys))AC.sys=s.sys;if(['sys','user','req'].includes(s.view))AC.view=s.view;AC.uid=str(s.uid);acOpen();}}catch(e){}}
function popOpen(t){t=t||popCur();if(popNo(t)||!(PG[t]||t==='dash'||t==='entry')){noticeMsg('설정 · 관리자 화면은 새 창으로 나누지 않습니다 — 원래 창에서 사용해 주세요.',1);return;}
  const st=popState(t),url=location.pathname+'?pop='+t+(st?'&s='+encodeURIComponent(JSON.stringify(st)):''),feat='popup=yes,width='+Math.min(1400,screen.availWidth||1400)+',height='+Math.min(900,screen.availHeight||900);
  let w=POPW[t];if(w&&!w.closed){try{if(st)w.postMessage({sdpop:'nav',s:st},POPORG());w.focus();}catch(e){}return;}   // 이미 열린 창: 지금 보고 있는 것으로 옮기고 앞으로   // 3.44.4(S44-04): 이미 열린 창은 다시 띄우지 않고 앞으로만(날짜 · 위치 유지)
  w=window.open('','sdpop_'+t,feat);if(w){let blank=true;try{blank=!w.location.href||w.location.href==='about:blank';}catch(e){blank=false;}if(blank)w.location.href=url;else if(st){try{w.postMessage({sdpop:'nav',s:st},POPORG());}catch(e){}}POPW[t]=w;}   // 원래 창을 새로 고침한 뒤에도 같은 이름의 열린 창은 그대로
  if(!w){noticeMsg('브라우저가 새 창을 막았습니다 — 주소창 오른쪽의 팝업 차단 표시를 눌러 이 사이트를 허용한 후 다시 눌러 주세요.',1);return;}try{w.focus();}catch(e){}}
function popBtnSync(){const b=$('popBtn');if(!b)return;const t=popCur(),no=popNo(t);b.disabled=no;b.title=no?tL('설정 · 관리자 화면은 새 창으로 나누지 않습니다','Settings and admin screens cannot open in a new window'):tL(`「${pgNm(t)}」 화면을 새 창으로 — 다른 모니터로 옮겨 함께 사용할 수 있습니다(새 창에서도 입력 · 저장)`,`Open ${(typeof i18nT==='function'&&i18nT(pgNm(t)))||pgNm(t)} in a new window to use it on another monitor (entries are saved there too)`);}
let popRT=0,popRAt=0,popBusy=false,POPDONE=false;const POPW={};
/* 3.44.5: 같은 브라우저에서 Liberaura 본 창(탭)을 둘 이상 열면 마지막에 연 탭만 저장 — 앞서 연 탭은 잠금.
   저장은 자료 전체(db)를 한 번에 쓰므로, 오래된 탭이 저장하면 다른 탭에서 만든 계정 · 입력이 지워졌음(사용자 12/11 SD0001 사라짐) */
const TABID=Math.random().toString(36).slice(2,10),TABT=Date.now();
function tabOff(){if(TABOFF)return;TABOFF=true;clearTimeout(saveT);try{clearTimeout(hubT);}catch(e){}
  const o=document.createElement('div');o.id='tabLock';o.setAttribute('role','alertdialog');o.setAttribute('aria-modal','true');
  o.innerHTML='<div class="tabLockBox"><b>Liberaura가 다른 탭(창)에서 열렸습니다</b><p>같은 자료를 두 탭에서 수정하면 한쪽에서 만든 계정 · 입력이 지워질 수 있어 이 탭은 잠갔습니다. 이 탭에서 변경한 내용은 저장되지 않습니다.</p><button class="btn pri" id="tabLockGo">이 탭에서 계속 사용</button><p class="msg">누르면 이 탭이 최신 자료로 다시 열리고, 다른 탭이 잠깁니다.</p></div>';
  try{const a=document.activeElement;if(a&&a.blur)a.blur();}catch(e){}
  for(const el of [...document.body.children])if(el!==o)try{el.inert=true;el.setAttribute('aria-hidden','true');}catch(e){}   // 3.44.8(S46-02): 아래 화면은 키보드 · 마우스 · 화면 읽기에서 빠짐
  document.body.appendChild(o);$('tabLockGo').onclick=()=>location.reload();try{$('tabLockGo').focus();}catch(e){}
  document.addEventListener('keydown',e=>{if(TABOFF&&!o.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();try{$('tabLockGo').focus();}catch(_){}}},true);}
function tabInit(){if(POP||!POPBC)return;const hi=()=>{try{POPBC.postMessage({t:'tab-hi',id:TABID,at:TABT});}catch(e){}};
  POPBC.addEventListener('message',e=>{const d=e.data||{};if(d.t!=='tab-hi'||!d.id||d.id===TABID||TABOFF)return;
    if((d.at||0)>TABT||((d.at||0)===TABT&&d.id>TABID))tabOff();else hi();});   // 나중에 연 탭이 이김(같은 시각이면 ID로)
  hi();}
/* 3.44.4(S44-03): 보기 전용 창에서 입력 · 설정 화면으로 가는 길은 원래 창에서 열기(원래 창이 없으면 안내만) */
/* 3.44.6(S45-02): 원래 창이 실제로 열었다는 답(ack)을 받은 뒤에만 「열었습니다」. 파일(file://)판은 출처가 'null'이라 대상 '*' · 수신은 'null'끼리만 */
const POPORG=()=>location.protocol==='file:'?'*':location.origin,popOrgOk=o=>o===location.origin||(location.protocol==='file:'&&o==='null');
let popAckW=null;
function popMain(p,tab,todo){const nm=PGN[p]||(p==='entry'?'예약 입력':p),say=t=>noticeMsg(`「${nm}」은 ${t} — ${POPRO()?'이 창은 보기 전용이라 입력 · 설정 화면은':'설정 · 관리자 화면은'} 원래 창에서만 엽니다.`,1);
  let o=null;try{o=window.opener;if(!o||o.closed)o=null;}catch(e){o=null;}
  if(!o){say('원래 창에서 열어 주세요');return;}
  const id=Math.random().toString(36).slice(2,10);let done=false;
  popAckW={id,f:d=>{if(done)return;done=true;popAckW=null;say(d.ok?'원래 창에서 열었습니다':'원래 창에서 열지 못했습니다(권한 · 화면을 확인해 원래 창에서 열어 주세요)');}};
  try{o.postMessage({sdpop:'open',id,p,tab:tab||'',todo:todo||null},POPORG());try{o.focus();}catch(e){}}catch(e){}
  setTimeout(()=>{if(!done&&popAckW&&popAckW.id===id){done=true;popAckW=null;say('원래 창에서 열어 주세요');}},1500);}
function popLock(){try{sessionStorage.removeItem('sdAuth');}catch(e){}AUTH.ok=false;try{document.body.style.visibility='hidden';}catch(e){}location.reload();}   // 3.44.4(S44-02): 원래 창 로그아웃 · 계정 바뀜 → 이 창도 잠금
/* 3.44.13: 다른 창이 저장하면(원래 창 · 분리 창 모두) 저장된 자료를 읽어 이 창 자료에 합침(이 창에서 아직 저장 안 한 내용은 그대로 둠 — syncMerge) */
async function popReload(){if(popBusy||TABOFF)return;const act=document.activeElement,typing=act&&/INPUT|TEXTAREA|SELECT/.test(act.tagName);
  if(drag||typing||SAVING||saveT){clearTimeout(popRT);popRT=setTimeout(popReload,1500);return;}   // 입력 중 · 저장 중이면 잠시 뒤(저장이 먼저면 저장 쪽에서 합침)
  popBusy=true;const s0=SAVESEQ;try{const d=await loadDB(true);if(!d)return;
    if(SAVING||saveT||SAVESEQ!==s0||(d.__g||0)<TABGEN){clearTimeout(popRT);popRT=setTimeout(popReload,1500);return;}   // 3.44.14(S52-05): 읽는 사이 저장이 시작 · 끝났거나 이 창이 아는 세대보다 오래된 읽기면 버림(세대 · 화면 그대로)
    const ui=DB.ui,cf=syncMerge(d);TABGEN=d.__g||0;if(storeMode==='ls')LSLAST=d.__s;if(ui)DB.ui=ui;if(cf)noticeMsg(`다른 창에서 저장된 자료를 합쳤습니다 — 두 창에서 같은 칸(${cf}곳)을 수정해 이 창의 내용을 남겼습니다(이 창에서 저장하면 반영).`,1);
    await rvKeyCheck();if(RVK)try{await rvPass();}catch(e){}popRAt=Date.now();
    const t=popCur(),sy=window.scrollY,sl=chart.scrollLeft;
    if(t==='chart'){refresh();chart.scrollLeft=sl;}else if(t==='dash'){try{renderDash();}catch(e){}}else if(t==='entry'){refresh();}else if(t!=='msg'&&t!=='live'){go(t);window.scrollTo(0,sy);}
    try{todoBadge();}catch(e){}popNote();}catch(e){console.error(e);}finally{popBusy=false;}}
function winSyncOn(e){const d=e.data||{};if(d.t!=='saved'||(d.w&&d.w===TABID))return;clearTimeout(popRT);const w=Math.max(300,1500-(Date.now()-popRAt));popRT=setTimeout(popReload,w);}   // 연달아 저장해도 1.5초에 한 번만
function popNote(){const el=$('popAt');if(el){const d=new Date(popRAt||Date.now());el.textContent=i18nMsgL(`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} 반영`);}}
function popInit(){
  if(!POP){if(POPBC)POPBC.addEventListener('message',winSyncOn);const b=$('popBtn');if(b){b.hidden=false;b.addEventListener('click',()=>popOpen());}popBtnSync();
    document.addEventListener('click',()=>setTimeout(popBtnSync,0),true);document.addEventListener('keyup',e=>{if(e.key==='Escape')setTimeout(popBtnSync,0);});
    window.addEventListener('message',e=>{const d=e.data;if(!popOrgOk(e.origin)||!d||d.sdpop!=='open')return;const p=String(d.p||''),tb=/^[a-z]{1,8}$/.test(d.tab||'')?d.tab:undefined;   // 분리 창이 부탁한 입력 화면을 원래 창에서
      let ok=false;try{if(TABOFF){ok=false;}else if(p==='entry'){const t=d.todo,fnOk=t&&/^[A-Z0-9]{2,8}$/i.test(String(t.fn||'')),dOk=t&&/^\d{4}-\d{2}-\d{2}$/.test(String(t.date||''))&&!isNaN(dnum(t.date))&&dstr(dnum(t.date))===t.date;   // 3.44.8(S46-04): 달력에 있는 날짜만
          if(fnOk&&dOk)todoEntry({fn:String(t.fn).toUpperCase(),date:t.date});else openEntry(tb);ok=!$('entry').hidden;}   // 3.44.6(S45-02): 홈 할 일의 편명 · 날짜도(검증 후)
        else if(popNo(p)&&PG[p]&&canPage(p)){go(p);ok=true;}}catch(_){ok=false;}
      try{window.focus();}catch(_){}try{if(e.source&&d.id)e.source.postMessage({sdpop:'ack',id:String(d.id),ok},POPORG());}catch(_){}});return;}   // 예약 입력 · 대시보드를 닫을 때도 단추 상태 맞춤
  const t=popNo(POP)||!(PG[POP]||POP==='dash')?(PAGES.find(canPage)||'chart'):POP;
  document.body.classList.add('popwin');document.title=i18nMsgL(pgNm(POP==='entry'?'entry':t)+' — Liberaura Works (새 창)');
  const bar=document.createElement('div');bar.className='popbar';bar.setAttribute('role','note');
  bar.innerHTML=`<b>${esc(pgNm(POP==='entry'?'entry':t))}</b><span>${POPRO()?'보기 전용 창 — 이 브라우저는 대체 저장(IndexedDB를 사용할 수 없음)이라 새 창에서는 저장하지 않습니다. 자료 수정은 원래 창에서 하면 여기에 바로 반영됩니다':'새 창 — 여기서 수정한 내용도 저장되고, 다른 창에서 저장한 내용은 여기에 바로 반영됩니다'}</span><span class="popat" id="popAt"></span><button class="btn sm" id="popMain">원래 창으로</button>`;
  $('appbar').appendChild(bar);
  $('popMain').addEventListener('click',()=>{try{if(window.opener&&!window.opener.closed){window.opener.focus();return;}}catch(e){}window.open(location.pathname,'_blank');});
  /* 3.46.0: 그룹웨어 화면은 서버 연결(로그인 · 설정 읽기)이 끝난 뒤에야 열 수 있음 — 그 전에 열면 첫 화면으로 바뀌던 문제. 준비될 때까지(최대 20초) 기다렸다가 그 화면 + 보던 것을 엶 */
  const S0=(()=>{try{const v=new URLSearchParams(location.search).get('s');return v?JSON.parse(v):null;}catch(e){return null;}})();
  if(POPSRV.has(t)&&!canPage(t)){const pg=$(PG[t]);document.querySelectorAll('section.page').forEach(x=>x.hidden=x!==pg);if(pg)pg.hidden=false;const t0=Date.now(),iv=setInterval(()=>{if(canPage(t)&&(typeof GS==='undefined'||GS.on||t==='msg')){clearInterval(iv);go(t);popApply(t,S0);}else if(Date.now()-t0>20000){clearInterval(iv);go(t);}},200);}
  else{go(t);popApply(t,S0);}
  if(POP==='entry'&&!popNo('entry')&&canPage('entry'))openEntry();POPDONE=true;
  window.addEventListener('message',e=>{const d=e.data;if(!popOrgOk(e.origin)||!d||d.sdpop!=='nav')return;try{if(e.source!==window.opener)return;}catch(_){return;}if(curTab!==t)go(t);popApply(t,d.s);});
  window.addEventListener('message',e=>{const d=e.data;if(!popOrgOk(e.origin)||!d||d.sdpop!=='ack'||!popAckW||d.id!==popAckW.id)return;popAckW.f(d);});   // 3.44.6(S45-02)
  if(POPBC)POPBC.onmessage=e=>{const d=e.data||{};if(d.t==='logout'||(d.t==='auth'&&d.i&&d.i!==u().uid)){popLock();return;}winSyncOn(e);};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!POPBC)popReload();});}
/* 3.46.0: 입력 창 보호 — 등록 · 수정 · 예약처럼 입력 칸이 있는 창은 바깥 영역을 눌러도 닫히지 않음(정적 배경).
   입력한 내용이 있으면 Esc로도 닫히지 않음. 닫기 · 취소 단추로만 닫힘. 입력 칸이 없는 안내 · 보기 창과 조회 전용 창(data-free: 대체편 조회 · 변경 이력)은 종전대로 바깥을 누르면 닫힘. */
(function dlgGuard(){
  const isOv=t=>t&&t.nodeType===1&&t.id!=='cfm'&&!t.hasAttribute('data-free')&&(t.classList.contains('gdlg')||/Dlg$/.test(t.id||''));
  const FLD='input:not([type=hidden]):not([type=search]):not([readonly]):not([disabled]),textarea:not([readonly]):not([disabled]),[contenteditable="true"]';
  const hasFld=ov=>!!ov.querySelector('[data-keep]')||[...ov.querySelectorAll(FLD)].some(x=>x.getClientRects().length&&!x.closest('[hidden]'));
  const openOv=()=>[...document.querySelectorAll('.gdlg,[id$="Dlg"]')].filter(x=>isOv(x)&&!x.hidden&&x.getClientRects().length).pop();
  function hint(ov){const b=ov.querySelector('.gbox,[role=dialog]')||ov.firstElementChild||ov;b.classList.remove('dlgshake');void b.offsetWidth;b.classList.add('dlgshake');
    let h=ov.querySelector(':scope > .dlghint');if(!h){h=document.createElement('div');h.className='dlghint';h.setAttribute('role','status');ov.appendChild(h);}
    h.textContent='입력 중인 창은 바깥 영역을 눌러도 닫히지 않습니다. 「닫기」 또는 「취소」 단추를 눌러 주십시오.';clearTimeout(h._t);h._t=setTimeout(()=>h.remove(),2600);}
  window.addEventListener('click',e=>{const t=e.target;if(!isOv(t)||!hasFld(t))return;e.stopImmediatePropagation();e.preventDefault();hint(t);},true);
  window.addEventListener('mousedown',e=>{const t=e.target;if(isOv(t)&&hasFld(t))e.preventDefault();},true);
  window.addEventListener('input',e=>{const ov=e.target&&e.target.closest&&e.target.closest('.gdlg,[id$="Dlg"]');if(isOv(ov))ov.dataset.dirty='1';},true);
  window.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const c=document.getElementById('cfm');if(c&&!c.hidden)return;const ov=openOv();if(!ov||ov.dataset.dirty!=='1'||!hasFld(ov))return;e.stopImmediatePropagation();e.preventDefault();hint(ov);},true);
  try{new MutationObserver(L=>{for(const m of L){const t=m.target;if(isOv(t)&&t.hidden)delete t.dataset.dirty;}}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['hidden']});}catch(_){}
})();
init().catch(e=>{try{console.error(e);const L=$('login');if(L&&L.classList.contains('lgpre'))L.dataset.err='화면을 여는 중 문제가 생겼습니다 · 새로고침해 주세요';}catch(_){}});
})();
