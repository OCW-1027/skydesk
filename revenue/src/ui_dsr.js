/* SkyDesk Revenue — 화면 ④(v0.4): 판매 보고(DSR) — 현황 · 작성 · 증빙 첨부 · 부서장 결재 · 수입관리 검증 · 과부족 · 은행 입금 내역 · 사용자 전환
   순서: 판매 담당 작성(증빙 첨부) → 부서장 결재 → 수입관리 담당자 검증 · 승인. 승인한 날 현금 입금이 장부에 확정된다.
   판매 부서가 입력하는 것은 현금(계좌이체 포함)뿐이다 — 카드 결제분은 카드 승인 자료에서 자동 반영한다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,AGS,ENT,EI,CUR,dstr,dnum,ymOf,ymFirst,ymLast,dowOf,MINU}=RV;
const {$,$$,esc,N,W,WK,md,mdw,ymK,ymL,T,tbl,segSel,A,P,ACT}=U;
const pad=n=>String(n).padStart(2,'0'),hmNow=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes());};
const LM=(v,c)=>{const a=Math.abs(v),s=v<0?'−':'';return s+(MINU(c)===1?a.toLocaleString('ko-KR'):(a/100).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2}));};
const LC=(v,c)=>c?CUR[c]+' '+LM(v,c):LM(v,0)+'원';U.LC=LC;
const sg=v=>v>0?'+':'';
const ST={nil:['실적 없음',''],none:['미작성','amb'],draft:['작성 중','amb'],sub:['결재 대기','blu'],rcv:['검증 대기','blu'],ret:['반려','red'],ok:['승인','ok']};
const isLate=o=>o.over>0&&(o.st==='none'||o.st==='draft');
const stPill=o=>`<span class="pill ${isLate(o)?'red':ST[o.st][1]}">${isLate(o)?'미제출':ST[o.st][0]}</span>`;
const dUrl=o=>`#/dsr/${o.ag}-${o.day}`;
const docNo=o=>'DSR-'+AG[o.ag].br+'-'+dstr(o.day).slice(2).replace(/-/g,'');
const KN={bank:'통장 사본 · 입금증',etc:'기타 증빙'};
const ACTN={submit:'결재 상신',resubmit:'보완 후 재상신',approve:'부서장 결재',reject:'부서장 반려',ok:'수입관리 승인',return:'수입관리 반려',dg:'전결(부서장 결재 생략)'};
const TN=['발권','변경','환불'],FOPN=['현금 · 계좌이체','카드'];
const RWHY={bank:'입금액 · 입금일이 은행 입금 내역과 일치하지 않습니다.',dep:'입금액이 현금 실사액과 다릅니다.',att:'필수 증빙이 첨부되지 않았습니다.',ev:'첨부한 증빙이 해당 영업일 · 금액과 일치하지 않습니다.',cash:'현금 과부족 사유가 충분하지 않습니다.',etc:'기타(검증 의견 참조)'};
const uT=id=>U.uOf(id).nm,uFull=id=>{const u=U.uOf(id);return `${u.dept} ${u.title} ${u.nm}`;};
const needB=o=>o.cashL>0;
const key2=k=>k.split('|').map(Number),docOf=k=>{const q=key2(k);return A.L.dsr(q[0],q[1]);};

/* ── 첨부 파일 보관: 이 브라우저의 IndexedDB(서버 전송 없음) ── */
U.att=(()=>{const mem=new Map();let dbp=null,swept=null;
  /* v0.20.1(R39-07): 보기 전용 창은 저장소를 새로 만들지 않음 — 없으면(만들기 단계가 열리면) 그 단계를 취소해 만들지 않고 빈 결과 */
  let dbErr=false;   /* v0.20.5(R43-05): 저장소 열기 실패(메모리만 쓰는 브라우저와 구분) */
  const db=()=>dbp||(dbp=new Promise(res=>{try{if(!window.indexedDB){dbErr=false;return res(null);}const r=indexedDB.open('sdr-att',1);
    r.onupgradeneeded=()=>{if(window.RVPOP&&window.RVPOP.on){try{r.transaction.abort();}catch(e){}return;}r.result.createObjectStore('f');};
    r.onsuccess=()=>{dbErr=false;res(r.result);};r.onerror=e=>{try{e.preventDefault();}catch(x){}dbErr=true;res(null);};r.onblocked=()=>{dbErr=true;res(null);};}catch(e){dbErr=true;res(null);}}).then(d=>{if(!d)dbp=null;return d;}));   /* R40-05 · v0.20.6(R44-05): 열지 못한 결과는 기억하지 않고 다음에 다시 열어 봄 */   /* R40-05: 새 창에서 저장소가 아직 없으면 기억하지 않고 다음 조회 때 다시 열어 봄 */
  /* v0.19.0: 보기 전용 창(새 창)은 첨부 저장소에 쓰거나 지우지 않음 — 연결을 기다린 뒤 실제로 쓰기 직전에 다시 확인 */
  const RO=()=>!!(window.RVPOP&&window.RVPOP.on);
  const tx=async(mode,fn)=>{if(mode==='readwrite'&&RO())return null;const d=await db();if(!d)return null;if(mode==='readwrite'&&RO())return null;return new Promise(res=>{try{const t=d.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>res(null);t.onabort=()=>res(null);}catch(e){res(null);}});};
  /* v0.11.4(GPT 18차 R17-01 잔여): put은 저장소 쓰기가 끝나야 true(실패하면 탭 메모리에도 남기지 않음).
     has는 탭 메모리를 거치지 않고 저장소에서 직접 확인 — 다른 탭의 초기화 등으로 지워졌으면 메모리 사본도 버림.
     저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 탭 메모리만 사용 */
  return {put:async(id,data)=>{if(RO())return false;const d=await db();if(RO())return false;if(!d){mem.set(id,data);return true;}const ok=(await tx('readwrite',s=>s.put(data,id)))!=null;if(ok)mem.set(id,data);else mem.delete(id);return ok;},
    get:async id=>mem.get(id)||await tx('readonly',s=>s.get(id)),
    has:async id=>{const d=await db();if(!d)return mem.has(id);const r=await tx('readonly',s=>s.get(id));if(r==null){mem.delete(id);return false;}return true;},
    del:id=>{if(RO())return Promise.resolve(null);mem.delete(id);return tx('readwrite',s=>s.delete(id));},   // v0.11.8: 붙이지 않은 파일 정리
    /* v0.20.4(R42-05): 지우기가 끝났는지 돌려줌 — 저장소 없음(메모리만) true, 트랜잭션 완료 true, 중단 · 오류 false */
    /* v0.20.5(R43-03 · 05): t0가 있으면 그 시각 이전에 저장한 첨부만 지움(초기화 뒤 다른 탭이 저장한 증빙은 남김 — 첨부 번호 f+시각, 자료 파일은 저장 시각 t).
       저장소를 열지 못하면(메모리만 쓰는 브라우저 제외) · 지우기가 중단되면 false */
    clear:async t0=>{if(RO())return false;mem.clear();const d=await db();if(RO())return false;if(!d)return !dbErr;
      const tOf=(k,v)=>{const m=/^f([0-9a-z]{8})/.exec(String(k));if(m){const t=parseInt(m[1],36);if(t>1.5e12&&t<4e12)return t;}if(v&&typeof v==='object'){const t=(v.meta&&v.meta.t)||v.t;if(typeof t==='number')return t;}return null;};
      return (await tx('readwrite',s=>{if(!t0){s.clear();return {result:true};}const q=s.openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;const t=tOf(c.key,c.value);if(t==null||t<t0)c.delete();c.continue();};return {result:true};}))===true;},
    /* v0.20.7(R45-06): 초기화 세대 rg의 「초기화 전 첨부 정리」 — 끝낸 세대는 표지(localStorage sdr-att-rg)를 남겨 한 번만. 초기화한 탭이 마치지 못해도 그 세대를 본 다른 탭 · 다음 부팅이 이어서 함
       (표지가 늦게 보여 한 번 더 하더라도 「그 시각 이전 첨부만 지움」이라 결과는 같음). 저장소를 쓸 수 없는 브라우저(탭 메모리만)는 이 탭 메모리만 비움 */
    sweep:async(rg,rt)=>{if(RO()||!rg||!rt)return true;if(swept===rg)return true;
      try{if(localStorage.getItem('sdr-att-rg')===rg){swept=rg;return true;}}catch(e){}
      const d=await db();if(RO())return true;
      if(!d){if(dbErr)return false;mem.clear();swept=rg;return true;}
      if(!(await U.att.clear(rt)))return false;
      try{localStorage.setItem('sdr-att-rg',rg);}catch(e){}swept=rg;return true;}};})();
const readUrl=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});
async function shrink(file){const url=await readUrl(file);return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*k));cv.height=Math.max(1,Math.round(im.height*k));
    const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);res(cv.toDataURL('image/jpeg',.78));};im.onerror=()=>res(null);im.src=url;});}
const toBlob=d=>{const [h,b]=d.split(','),bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:(h.match(/data:([^;]+)/)||[])[1]||'application/octet-stream'});};

/* ── 가상 증빙(견본): 가상 진행분 · 초기 자료의 통장 사본(입금증)을 그림으로 표시 ── */
function evSvg(o,a){const c=o.cur,nm=AG[o.ag].nm,r=o.rep||{};
  const frame=(title,rows)=>{const h=96+rows.length*34;return `<svg class="evs" viewBox="0 0 440 ${h}" role="img" aria-label="${title} 가상 견본"><rect x="1" y="1" width="438" height="${h-2}" rx="8" fill="#fff" stroke="#c9d2dd"/>
    <text x="220" y="${h/2+26}" class="wm" text-anchor="middle" transform="rotate(-16 220 ${h/2+10})">가상 견본</text>
    <text x="22" y="36" class="t1">${title}</text><text x="418" y="36" class="t3" text-anchor="end">데모용 가상 견본</text><line x1="22" y1="50" x2="418" y2="50" stroke="#172436" stroke-width="1.4"/>
    ${rows.map((x,k)=>`<text x="22" y="${78+k*34}" class="t3">${x[0]}</text><text x="418" y="${78+k*34}" class="${x[2]?'t2b':'t2'}" text-anchor="end">${esc(x[1])}</text><line x1="22" y1="${90+k*34}" x2="418" y2="${90+k*34}" stroke="#e3e8ee"/>`).join('')}</svg>`;};
  if(a.k==='bank'){let day=o.bank?o.bank.day:r.depDay,amt=o.bank?o.bank.amt:r.dep,sd=o.day;
    if(a.wrong){sd=o.day-1;day=RV.cashDue(sd,o.ag);const p=A.L.dsr(o.ag,sd);amt=p.cashL>0?p.cashL:Math.round((amt||0)*.8);}
    return frame('입금 확인증',[['수납 계좌',`벨라에어 ${nm} 수납 계좌`],['입금일',dstr(day)+' ('+U.DW[dowOf(day)]+')'],['입금액',LC(amt||0,c),1],['적요',`${nm} ${md(sd)} 판매분`]]);}
  return '';}
const evBox=(o,a,ix,edit)=>a.seed?`<figure class="evf">${evSvg(o,a)}<figcaption>${KN[a.k]} <span class="mut">가상 견본</span></figcaption></figure>`:
  `<figure class="evf"><button type="button" class="evb" data-act="dsrView" data-key="${o.key}" data-ix="${ix}"${edit?' data-edit="1"':''} aria-label="${esc(a.nm)} 크게 보기">${a.type==='application/pdf'?'<span class="pdf">PDF</span>':`<img alt="" data-attid="${a.id}">`}</button><figcaption>${KN[a.k]} <span class="mut">${esc(a.nm)}</span></figcaption></figure>`;
U.dsrAfter=()=>{$$('img[data-attid]').forEach(async im=>{const d=await U.att.get(im.dataset.attid);if(d)im.src=d;else im.replaceWith(Object.assign(document.createElement('span'),{className:'pdf',textContent:'파일 없음'}));});};

/* v0.14.0: 수납 계좌가 둘인 부서의 은행 입금 내역(계좌별) · 보고한 계좌별 금액과 대조 */
const acLines=o=>{const b=o.bank;if(!b||!b.lines||b.lines.length<2)return '';const ac=RV.dsrAccts(o.ag),c=o.cur,dp=o.rep&&o.rep.deps;
  return b.lines.map((l,k)=>`<br><span class="sm">${esc(ac[k].nm)} ${esc(l.no)} · ${LC(l.amt,c)}${l.usd!=null?` (은행 환전 USD ${l.usd.toFixed(2)} · 환율 ${l.rate})`:''}${dp?(dp[k]===l.amt?' <span class="pill ok">보고 일치</span>':` <span class="pill red">보고 ${LC(dp[k]||0,c)}</span>`):''}</span>`).join('');};
const depsTxt=(o,r)=>{if(!r||!r.deps||r.deps.length<2)return '';const ac=RV.dsrAccts(o.ag);return ` <span class="sm mut">(${r.deps.map((v,k)=>esc(ac[k]?ac[k].nm:'계좌')+' '+LC(v,o.cur)).join(' · ')})</span>`;};
/* ── 결재선 ── */
function apl(o){const W=U.USERS['w'+o.ag],M=U.USERS['m'+o.ag],last=a=>{for(let k=o.steps.length-1;k>=0;k--)if(a.includes(o.steps[k].a))return o.steps[k];return null;};
  const sb=last(['submit','resubmit']),ap0=last(['approve']),dg=last(['dg']),ap=dg&&(!ap0||o.steps.indexOf(dg)>o.steps.indexOf(ap0))?Object.assign({},dg,{u:''}):ap0,okS=last(['ok']),rt=o.st==='ret'?o.steps[o.steps.length-1]:null;
  const s1=o.st==='none'||o.st==='draft'||o.st==='ret'?'now':'done',s2=o.st==='sub'?'now':rt&&rt.a==='reject'?'ret':o.st==='rcv'||o.st==='ok'?'done':'wait',s3=o.st==='rcv'?'now':o.st==='ok'?'done':rt&&rt.a==='return'?'ret':'wait';
  const box=(ttl,who,stp,s)=>`<div class="ap ${s}"><span>${ttl}</span><b>${who}</b><em>${s==='done'&&stp?md(stp.day)+' '+stp.hm:s==='ret'&&stp?md(stp.day)+' '+stp.hm+' 반려':s==='now'?(o.st==='ret'?'보완 중':'진행 중'):'대기'}</em></div>`;
  return `<div class="apl" role="group" aria-label="결재선">${box('작성 · 판매 담당',s1==='done'&&sb?uT(sb.u):W.nm,sb,s1)}<i></i>${box('결재 · '+M.title,s2==='done'&&ap?(ap.a==='dg'?'전결 — 결재 생략':uT(ap.u)+(ap.dl?' (대결)':'')):s2==='ret'?uT(rt.u)+(rt.dl?' (대결)':''):M.nm+(o.st==='sub'&&RV.dsrDlOf(A.D,A.S,o.ag)?' · 대결 '+uT(RV.dsrDlOf(A.D,A.S,o.ag)):''),s2==='ret'?rt:ap,s2)}<i></i>${box('검증 · 승인 · 수입관리',okS&&s3==='done'?uT(okS.u):s3==='ret'?uT(rt.u):'수입관리팀',s3==='ret'?rt:okS,s3)}</div>`;}

/* ── 자동 대조 ── */
function chkH(o,hq){const r=RV.dsrCheck(o).filter(x=>hq||x.k!=='bank'),c=o.cur;if(!r.length)return '';
  return `<ul class="chk2">${r.map(x=>{const cls=x.ok?'ok':x.soft?'wn':'ng',d=!x.ok&&x.d?` <b class="nw">${x.k==='due'?x.d+'일 경과':sg(x.d)+LC(x.d,c)}</b>`:'';
    return `<li class="${cls}"><span class="ic" aria-hidden="true">${x.ok?'✓':x.soft?'!':'✕'}</span><span>${x.nm}${x.txt&&(!x.ok||x.k==='bank'||x.k==='att')?` <em>${x.txt}</em>`:''}${d}</span><span class="rs">${x.ok?(x.txt==='입금 대상 없음'?'해당 없음':'일치'):x.soft?(x.info?'참고':'과부족'):'불일치'}</span></li>`;}).join('')}
    <li class="au"><span class="ic" aria-hidden="true">↻</span><span>카드 결제분 <em>카드 승인 자료에서 자동 반영 — ${LC(o.cardL,c)}</em></span><span class="rs">자동</span></li></ul>`;}
const chkPill=o=>{const h=RV.dsrHard(o).length,s=RV.dsrSoft(o).length;return h?`<span class="pill red">불일치 ${h}</span>`:s?'<span class="pill amb">과부족</span>':'<span class="pill ok">일치</span>';};

/* ── 작성 화면(판매 부서) ── */
/* v0.11.2(GPT 16차): 작성 양식은 열 때의 보고 상태(base)를 기억하고, 저장 · 상신 직전에 최신 보고와 비교해 다르면 저장하지 않음(R16-01).
   저장하지 않은 작성 내용(입력값 · 첨부)은 다른 탭 · 다른 사용자가 보고를 먼저 바꿔도 이 탭에 보관하고 다시 불러올 수 있음(R16-03) */
const aid=a=>a.id||(a.seed?'seed':'');
const stampOf=o=>JSON.stringify([o.st,o.steps.length,o.rep||null,o.att.map(aid)]);
const vals=e=>JSON.stringify([e.cash,e.dep,e.dep2||'',e.depDay,e.why,e.memo,e.att.map(aid)]);
const dirty=e=>!!e&&vals(e)!==e.init;
/* v0.11.3(GPT 17차): 보관분에는 데모 초기화 표지(rs)를 붙여, 어느 탭에서든 초기화하면 무효(R17-01).
   부서장 결재 · 수입관리 검증 양식이 충돌로 저장되지 않으면 입력한 의견 · 반려 사유도 보관(R16-01 잔여) */
const KEEPK='sdr-dsrkeep',NOTEK='sdr-dsrnote';
/* v0.20.7(R45-06): 초기화 표지는 확정본의 초기화 세대(rg) — 초기화한 탭이 뒤처리를 마치지 못하고 떠나도 무효가 됨. 확정본을 읽기 전(undefined)에는 판정하지 않음 */
const RS=()=>U.rg?U.rg():undefined;
/* v0.11.13(26차 R26-01): 보관분 · 의견은 「보고 키@작성자」로 따로 보관 — 같은 보고라도 작성자마다 하나씩 */
const kk=(key,u)=>key+'@'+(u||A.S.me);U.kk=kk;
const loadK=k=>{try{const o=JSON.parse(sessionStorage.getItem(k)||'{}')||{},rs=RS();for(const x in o){if(rs!==undefined&&(o[x].rs||'')!==rs){delete o[x];continue;}if(!x.includes('@')){if(o[x].u)o[x+'@'+o[x].u]=o[x];delete o[x];}}return o;}catch(e){return {};}};
A.dsrKeep=loadK(KEEPK);A.dsrNote=loadK(NOTEK);
const keepSave=()=>{try{sessionStorage.setItem(KEEPK,JSON.stringify(A.dsrKeep));sessionStorage.setItem(NOTEK,JSON.stringify(A.dsrNote));}catch(e){}};
function park(e){const u=e.u||A.S.me;A.dsrKeep[kk(e.key,u)]={u,cash:e.cash,dep:e.dep,dep2:e.dep2||'',depDay:e.depDay,why:e.why,memo:e.memo,att:e.att.map(a=>Object.assign({},a)),t:Date.now(),rs:RS()||''};keepSave();}
/* 초기화(이 탭 · 다른 탭) 때 보관분 · 작성 중 내용 비움 */
/* v0.11.12(25차 R25-02): 사용자가 바뀌기 직전 작성 중인 판매 보고를 작성자 기준으로 보관(화면을 다시 그리기 전에) */
U.dsrPark=()=>{const e=A.dsrEdit;if(!e)return;grab();if(dirty(e))park(e);A.dsrEdit=null;};
U.dsrClear=()=>{A.dsrKeep={};A.dsrNote={};A.dsrEdit=null;keepSave();};
const fresh=()=>{const rs=RS();if(rs===undefined)return;let ch=0;for(const s of [A.dsrKeep,A.dsrNote])for(const x in s)if((s[x].rs||'')!==rs){delete s[x];ch=1;}if(ch)keepSave();};
/* 첨부 저장소에 실제 파일이 있는지(가상 견본은 파일 없음) */
const missing=async att=>{const r=[];for(const a of att){if(a.seed)continue;if(!a.id||!(await U.att.has(a.id)))r.push(a);}return r;};   // 탭 메모리가 아닌 저장소 기준(v0.11.4)
function editInit(o){const r=o.rep||{},mn=MINU(o.cur),f=v=>v==null?'':String(v/mn);
  A.dsrEdit={key:o.key,cash:f(r.cash),dep:f(r.dep),dep2:r.deps&&r.deps.length>1?f(r.deps[1]):'',depDay:dstr(r.depDay||Math.min(A.D.T,o.due)),why:r.why||'',memo:r.memo||'',att:o.att.map(a=>Object.assign({},a)),err:[],base:stampOf(o),u:A.S.me,g:U.meGen};A.dsrEdit.init=vals(A.dsrEdit);}
function grab(){const f=$('#dsrF'),e=A.dsrEdit;if(!f||!e||f.dataset.key!==e.key)return;for(const k of ['cash','dep','dep2','depDay','why','memo'])if(f.elements[k])e[k]=f.elements[k].value;}
U.dsrDirty=()=>{grab();return dirty(A.dsrEdit);};
/* 보관한 작성 내용 안내(작성자에게만) */
const NACT={approve:'결재',reject:'반려',ok:'승인',return:'반려'};
function noteH(o){const n=A.dsrNote[kk(o.key)];if(!n)return '';
  return `<div class="prob" role="status" id="dsrNote"><h3>저장하지 않은 의견</h3><p style="margin:4px 0 0">이 탭에서 입력한 의견을 저장하기 전에 다른 탭 또는 다른 사용자가 이 보고를 먼저 처리했습니다. 입력한 내용은 이 탭에 보관했습니다. 필요하면 복사해 다시 입력하십시오.</p>
    <dl><dt>구분</dt><dd>${n.f==='V'?'수입관리 검증':'부서장 결재'} · <span>${NACT[n.act]||'처리'}</span></dd>${n.why?`<dt>반려 구분</dt><dd>${esc(n.why)}</dd>`:''}<dt>입력한 의견</dt><dd><textarea id="dsrNoteT" rows="2" readonly style="width:100%">${esc(n.m)}</textarea></dd></dl>
    <div class="bar"><button type="button" class="btn g" data-act="dsrNoteCopy" data-key="${o.key}">의견 복사</button><button type="button" class="btn q" data-act="dsrNoteDrop" data-key="${o.key}">보관 내용 삭제</button></div></div>`;}
ACT.dsrNoteCopy=async d=>{const n=A.dsrNote[kk(d.key)];if(!n)return;let ok=false;try{await navigator.clipboard.writeText(n.m);ok=true;}catch(e){const t=$('#dsrNoteT');if(t){t.select();try{ok=document.execCommand('copy');}catch(e2){}}}U.toast(ok?'의견을 복사했습니다.':'복사하지 못했습니다. 상자의 글을 직접 선택해 복사하십시오.');};
ACT.dsrNoteDrop=d=>{delete A.dsrNote[kk(d.key)];keepSave();U.render();};
function keepH(o,edit){fresh();const k=A.dsrKeep[kk(o.key)];if(!k)return '';   /* 보관분은 작성한 사용자에게만(R24-01) */
  const c=o.cur,mn=MINU(c),num=v=>v===''||v==null||isNaN(+v)?'—':LC(Math.round(+v*mn),c),dd=/^\d{4}-\d{2}-\d{2}$/.test(k.depDay)?mdw(dnum(k.depDay)):'—';
  return `<div class="prob" role="status" id="dsrKeep"><h3>저장하지 않은 작성 내용</h3><p style="margin:4px 0 0">이 탭에서 작성하던 내용을 저장하기 전에 다른 탭 또는 다른 사용자가 이 보고를 먼저 저장 · 처리했습니다. 작성하던 내용은 이 탭에 보관했습니다.</p>
    <dl><dt>현금 실사액</dt><dd>${num(k.cash)}</dd><dt>입금일</dt><dd>${dd}</dd><dt>입금액</dt><dd>${num(k.dep)}</dd>${k.dep2?`<dt>${esc(RV.dsrAccts(o.ag)[1]?RV.dsrAccts(o.ag)[1].nm:'보조 계좌')} 입금액</dt><dd>${num(k.dep2)}</dd>`:''}${k.why?`<dt>차액 사유</dt><dd>${esc(k.why)}</dd>`:''}${k.memo?`<dt>비고</dt><dd>${esc(k.memo)}</dd>`:''}
      <dt>증빙</dt><dd>${k.att.length?k.att.map((a,ix)=>`<span class="fn">${a.seed?'가상 견본':esc(a.nm)}</span> <button type="button" class="lnk" data-act="dsrView" data-key="${o.key}" data-ix="${ix}" data-keep="1">보기</button>`).join(' · '):'없음'}</dd></dl>
    <div class="bar">${edit?`<button type="button" class="btn g" data-act="dsrKeepUse" data-key="${o.key}">작성하던 내용 다시 입력</button>`:'<span class="sm mut">보고가 반려되어 다시 작성할 수 있게 되면 작성하던 내용을 불러올 수 있습니다.</span>'}<button type="button" class="btn q" data-act="dsrKeepDrop" data-key="${o.key}">보관 내용 삭제</button></div></div>`;}
ACT.dsrKeepUse=async d=>{fresh();const K=kk(d.key),k=A.dsrKeep[K];if(!k)return U.render();const u0=A.S.me,g0=U.meGen,e0=A.dsrEdit,h0=location.hash;const miss=await missing(k.att);fresh();if(A.dsrKeep[K]!==k)return U.render();   // 기다리는 사이 초기화 · 다른 보관분으로 바뀌었으면 중단
  if(A.S.me!==u0||U.meGen!==g0){U.render();U.toast('사용자가 바뀌어 작성하던 내용을 불러오지 않았습니다. 작성한 사용자로 다시 불러오십시오.');return;}   /* v0.11.12(25차 R25-01): 첨부 확인 사이 사용자 전환 — 보관분은 그대로 */
  if(location.hash!==h0||A.dsrEdit!==e0){U.toast('다른 화면으로 이동해 작성하던 내용을 불러오지 않았습니다. 해당 보고에서 다시 불러오십시오.');return;}   /* v0.11.13(26차 R26-02): 첨부 확인 사이 다른 보고 · 양식으로 이동 — 지금 양식과 보관분 모두 그대로 */
  const q=key2(d.key),o=A.L.dsr(q[0],q[1]);if(!['none','draft','ret'].includes(o.st))return;
  if(miss.length)k.att=k.att.filter(a=>!miss.includes(a));{const f=$('#dsrF');if(f)f.dataset.key='';}/* 화면의 옛 입력값이 불러온 내용을 덮지 않게 */editInit(o);Object.assign(A.dsrEdit,{cash:k.cash,dep:k.dep,dep2:k.dep2||'',depDay:k.depDay,why:k.why,memo:k.memo,att:k.att.map(a=>Object.assign({},a))});
  delete A.dsrKeep[K];keepSave();if(miss.length)A.dsrEdit.err=[`첨부 파일 ${miss.length}개를 이 브라우저에서 찾을 수 없어 제외했습니다(데모 초기화 등으로 삭제됨). 필요한 증빙을 다시 첨부하십시오.`];
  U.render();U.toast(miss.length?'작성하던 내용을 다시 입력했습니다. 찾을 수 없는 첨부 파일은 다시 첨부하십시오.':'작성하던 내용을 다시 입력했습니다. 확인한 뒤 저장 또는 상신하십시오.');};
ACT.dsrKeepDrop=d=>{delete A.dsrKeep[kk(d.key)];keepSave();U.render();};
const conflict=e=>{if(dirty(e))park(e);A.dsrEdit=null;U.render();U.toast(dirty(e)?'다른 탭 또는 다른 사용자가 이 보고를 먼저 저장했습니다. 작성하던 내용은 보관했습니다.':'다른 탭 또는 다른 사용자가 이 보고를 먼저 저장했습니다. 최신 내용을 확인하십시오.');};
/* v0.14.0: 수납 계좌가 둘인 부서 — 두 번째 계좌(보조 · 외화 USD) 입금액을 따로 입력, 주 계좌 = 입금액 − 그 금액 */
const acIn=o=>{const ac=RV.dsrAccts(o.ag);if(ac.length<2)return '';const e=A.dsrEdit,c=o.cur,u=c?CUR[c]:'원',step=MINU(c)===1?'1':'0.01';
  return `<label class="fld2"><span>${ac[1].nm} 입금액</span><div><input type="number" inputmode="decimal" step="${step}" name="dep2" value="${esc(e.dep2||'')}"><em>${u}</em></div><small>${ac[1].usd?'현지 통화 원금 기준 — 은행이 USD로 환전해 입금합니다. ':''}주 계좌(${esc(ac[0].no)}) 입금액 = 입금액 − 이 금액</small></label>`;};
function formH(o){const e=A.dsrEdit,c=o.cur,u=c?CUR[c]:'원',step=MINU(c)===1?'1':'0.01';
  const inp=(k,lab,hint)=>`<label class="fld2"><span>${lab}</span><div><input type="number" inputmode="decimal" step="${step}" name="${k}" value="${esc(e[k])}"><em>${u}</em></div>${hint?`<small>${hint}</small>`:''}</label>`;
  return `<form id="dsrF" data-key="${o.key}" novalidate>
    ${e.err.length?`<div class="prob red" role="alert"><h3>상신 전 확인 사항</h3><ul class="errl">${e.err.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}
    <div class="dsf">${inp('cash','현금 실사액',`시스템 현금 순수납액 ${LC(o.cashL,c)} · 계좌이체 수납분 포함`)}<div class="fld2 ro"><span>카드 결제분</span><div><output>${LC(o.cardL,c)}</output><em class="pill">자동 반영</em></div><small>카드 승인 자료에서 자동으로 반영합니다. 입력하지 않습니다.</small></div>
      <label class="fld2"><span>입금일</span><div><input type="date" name="depDay" value="${esc(e.depDay)}" min="${dstr(o.day)}" max="${A.ASOF}"></div><small>입금 기한 ${mdw(o.due)}</small></label>${inp('dep','입금액','현금 실사액 전액을 부서 수납 계좌에 입금합니다.')}${acIn(o)}
      <label class="fld2 w"><span>차액 사유</span><div><input type="text" name="why" value="${esc(e.why)}" maxlength="120" placeholder="시스템 금액 · 실사액 · 입금액이 서로 다를 때 기재"></div></label>
      <label class="fld2 w"><span>비고</span><div><input type="text" name="memo" value="${esc(e.memo)}" maxlength="120"></div></label></div>
    <div class="bar"><button type="button" class="btn q" data-act="dsrFill" data-key="${o.key}">시스템 금액 입력</button><span class="sm mut">아래 판매 명세의 현금 · 계좌이체 건과 실제 수납 내역을 대조한 뒤 금액을 확인합니다.</span></div>
    <h3>증빙 첨부</h3>
    <div class="evg ed">${['bank','etc'].map(k=>{const as=e.att.map((a,ix)=>[a,ix]).filter(x=>x[0].k===k),need=k==='bank'&&needB(o);
      return `<div class="evc${as.length?'':' none'}"><b>${KN[k]}${need?' <span class="pill amb">필수</span>':''}</b>${as.map(x=>`<p><span class="fn">${x[0].seed?'가상 견본':esc(x[0].nm)}</span><button type="button" class="lnk" data-act="dsrView" data-key="${o.key}" data-ix="${x[1]}" data-edit="1">보기</button><button type="button" class="lnk" data-act="dsrDel" data-ix="${x[1]}">삭제</button></p>`).join('')||'<p class="mut sm">첨부한 파일이 없습니다.</p>'}
        <label class="btn g up">파일 선택<input type="file" accept="image/*,application/pdf" data-att="${k}"></label></div>`;}).join('')}</div>
    <p class="sm mut">통장 사본 또는 입금증을 그림(JPG · PNG)이나 PDF 파일로 첨부합니다. 첨부 파일은 이 브라우저에만 저장되며 서버로 전송되지 않습니다. 데모에서는 실제 통장 사본 대신 임의의 그림 파일을 사용하십시오.</p>
    <div class="bar act"><button type="submit" class="btn" value="submit">결재 상신</button><button type="submit" class="btn g" value="save">임시 저장</button></div></form>`;}
/* v0.11.5(GPT 19차 R19-01): 파일을 고른 보고의 작성 세션(A.dsrEdit 객체)을 기억하고, 저장이 끝났을 때 같은 세션일 때만 붙임.
   다른 보고 · 다른 영업일로 옮기거나 사용자를 바꾸면 세션이 바뀌므로 붙이지 않고 다시 첨부를 안내 */
/* v0.11.6(GPT 20차): 파일 하나만 두는 칸(통장 사본 등)은 그 칸의 마지막 선택만 반영(R20-01). 고를 때의 사용자도 기억해, 다른 탭에서 사용자가 바뀌어 동기화되면 붙이지 않음(R20-02) */
async function addFile(kind,file){let data,type=file.type;const e0=A.dsrEdit,k0=e0&&e0.key,u0=A.S.me,g0=U.meGen;if(!e0)return;
  if(file.size>12e6){U.toast('12MB 이하의 파일만 첨부할 수 있습니다.');return;}
  const img=/^image\//.test(type);if(!img&&type!=='application/pdf'){U.toast('그림(JPG · PNG) 또는 PDF 파일만 첨부할 수 있습니다.');return;}
  if(!img&&file.size>3e6){U.toast('PDF는 3MB 이하만 첨부할 수 있습니다.');return;}
  /* v0.11.9(23차 R23-03): 형식 · 크기 검사를 통과한 파일만 순서 번호를 받음 — 잘못된 파일을 골라도 앞서 고른 파일은 그대로 */
  const sq=e0.sq||(e0.sq={}),my=sq[kind]=(sq[kind]||0)+1;   /* 고른 순서(칸별) — 나중에 고른 파일이 우선 */
  if(img){data=await shrink(file);type='image/jpeg';if(!data){U.toast('그림 파일을 읽을 수 없습니다.');return;}}
  else data=await readUrl(file);
  const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);if(!(await U.att.put(id,data))){U.toast('첨부 파일을 이 브라우저에 저장하지 못했습니다. 다시 첨부하십시오.');return;}   // 저장 성공 뒤에만 첨부로 표시
  if(kind!=='etc'&&sq[kind]!==my){U.att.del(id);return;}   // 같은 칸에서 그 뒤에 다른 파일을 골랐으면 이 파일은 버림(나중 선택 우선)
  if(A.dsrEdit!==e0||e0.key!==k0||A.S.me!==u0||U.meGen!==g0){U.att.del(id);U.toast('첨부 파일을 저장하는 동안 화면이 바뀌어 첨부하지 않았습니다. 다시 첨부하십시오.');return;}
  grab();const e=e0;if(kind!=='etc')e.att=e.att.filter(a=>a.k!==kind);e.att.push({k:kind,nm:file.name,size:file.size,type,id});U.render();}
document.addEventListener('change',e=>{const i=e.target;if(i&&i.dataset&&i.dataset.att&&i.files&&i.files[0])addFile(i.dataset.att,i.files[0]);});
/* 다른 화면(정정 · 기안)에서 쓰는 첨부: 파일을 이 브라우저에 보관하고 {id,nm,size,type}을 돌려줌 · 보기 */
U.attAdd=async file=>{let data,type=file.type;if(file.size>12e6){U.toast('12MB 이하의 파일만 첨부할 수 있습니다.');return null;}
  if(/^image\//.test(type)){data=await shrink(file);type='image/jpeg';if(!data){U.toast('그림 파일을 읽을 수 없습니다.');return null;}}
  else if(type==='application/pdf'){if(file.size>3e6){U.toast('PDF는 3MB 이하만 첨부할 수 있습니다.');return null;}data=await readUrl(file);}
  else{U.toast('그림(JPG · PNG) 또는 PDF 파일만 첨부할 수 있습니다.');return null;}
  const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);if(!(await U.att.put(id,data))){U.toast('첨부 파일을 이 브라우저에 저장하지 못했습니다. 다시 첨부하십시오.');return null;}return {id,nm:file.name,size:file.size,type};};
/* v0.13.1(R27-02): 파일을 읽는 사이 사용자 · 화면이 바뀌면 보기 창을 열지 않음 */
const viewMark=()=>{const g=U.meGen,u=A.S.me,h=location.hash;return ()=>g!==U.meGen||u!==A.S.me||h!==location.hash;};
U.attShow=async a=>{const chg=viewMark(),data=await U.att.get(a.id);if(chg())return;
  if(!data){U.sheet(`<h2 id="sheetT">증빙</h2><p class="empty">이 브라우저에서 파일을 찾을 수 없습니다. 다른 기기에서 첨부했거나 저장 공간이 초기화된 경우입니다.</p>`);return;}
  if(a.type==='application/pdf'){const url=URL.createObjectURL(toBlob(data));U.sheet(`<h2 id="sheetT">증빙</h2><p>${esc(a.nm)}</p><p><a class="btn g" href="${url}" target="_blank" rel="noopener">PDF 열기</a></p>`);}
  else U.sheet(`<h2 id="sheetT">증빙</h2><img class="evi" src="${data}" alt="${esc(a.nm)}"><p class="sm mut">${esc(a.nm)}</p>`);};
ACT.dsrFill=d=>{const o=docOf(d.key),f=$('#dsrF'),mn=MINU(o.cur);if(!f)return;f.elements.cash.value=o.cashL/mn;f.elements.dep.value=Math.max(0,o.cashL)/mn;if(f.elements.dep2){const sp=RV.acSplit(o.ag,Math.max(0,o.cashL));f.elements.dep2.value=(sp[1]||0)/mn;}};
ACT.dsrDel=d=>{grab();if(A.dsrEdit){A.dsrEdit.att.splice(+d.ix,1);U.render();}};
ACT.dsrView=async d=>{const o=docOf(d.key),src=d.keep&&A.dsrKeep[kk(d.key)]?A.dsrKeep[kk(d.key)]:d.edit&&A.dsrEdit?A.dsrEdit:null,a=(src?src.att:o.att)[+d.ix];if(!a)return;
  if(a.seed){U.sheet(`<h2 id="sheetT">${KN[a.k]}</h2>${evSvg(o,a)}<p class="sm mut" style="margin-top:10px">초기 자료와 가상 진행분에 표시하는 견본입니다.</p>`);return;}
  const chg=viewMark(),data=await U.att.get(a.id);
  const now=d.keep?A.dsrKeep[kk(d.key)]:d.edit?A.dsrEdit:null,still=!src||(now&&now.att&&now.att[+d.ix]&&now.att[+d.ix].id===a.id);
  if(chg()||!still)return;   /* 사용자 전환 · 화면 이동 · 그 보관분(작성 중 증빙)에서 파일이 빠짐 → 보기 취소 */
  if(!data){U.sheet(`<h2 id="sheetT">${KN[a.k]}</h2><p class="empty">이 브라우저에서 파일을 찾을 수 없습니다. 다른 기기에서 첨부했거나 저장 공간이 초기화된 경우입니다.</p>`);return;}
  if(a.type==='application/pdf'){const url=URL.createObjectURL(toBlob(data));U.sheet(`<h2 id="sheetT">${KN[a.k]}</h2><p>${esc(a.nm)}</p><p><a class="btn g" href="${url}" target="_blank" rel="noopener">PDF 열기</a></p>`);}
  else U.sheet(`<h2 id="sheetT">${KN[a.k]}</h2><img class="evi" src="${data}" alt="${esc(a.nm)}"><p class="sm mut">${esc(a.nm)}</p>`);};

/* ── 문서 화면 ── */
function vDoc(arg){const q=String(arg||'').split('-').map(Number),ag=q[0],day=q[1],{D,S,L}=A,me=U.me(),T0=D.T;
  if(!(AG[ag]&&AG[ag].br)||!(day<T0)||!(day>=D.G0))return '<p class="empty">해당 판매 보고를 찾을 수 없습니다.</p>';
  if(me.unit!=null&&me.unit!==ag&&!(me.role==='부서장'&&RV.dsrDlOf(D,S,ag)===me.id&&L.dsr(ag,day).st==='sub'))return '<p class="empty">다른 부서의 판매 보고는 조회할 수 없습니다.</p>';   /* v0.14.0: 대결자는 그 부서의 결재 대기 보고만 */
  const o=L.dsr(ag,day),c=o.cur,s=o.sys,r=o.rep,nm=AG[ag].nm,canW=me.unit===ag,dlg=me.unit!==ag&&me.role==='부서장'&&RV.dsrDlOf(D,S,ag)===me.id,canM=(canW&&me.role==='부서장')||dlg,canV=U.canVerify(),hq=me.unit==null;
  if(o.st==='nil')return `<div class="dochd"><h1>${esc(nm)} · ${mdw(day)}</h1>${stPill(o)}</div><p class="empty">해당 영업일에 발권 · 변경 · 환불 실적이 없어 판매 보고 대상이 아닙니다.</p>`;
  if(A.dsrKey!==o.key){A.dsrKey=o.key;P.dsr.all=0;}
  const edit=canW&&(o.st==='none'||o.st==='draft'||o.st==='ret');
  {const e0=A.dsrEdit&&A.dsrEdit.key===o.key?A.dsrEdit:null;if(e0){grab();if(!edit||e0.base!==stampOf(o)||e0.u!==A.S.me||e0.g!==U.meGen){if(dirty(e0))park(e0);A.dsrEdit=null;}}}   // 보고가 바뀌었으면 작성 중인 내용 보관
  if(edit&&(!A.dsrEdit||A.dsrEdit.key!==o.key))editInit(o);
  const cnt=(t,f)=>s.ln.filter(l=>l[1]===t&&l[2]===f).length;
  const row=(lab,f,rv)=>{const net=RV.netL(s,f);return [{raw:`<td class="hd" data-l="결제 수단"><b>${lab}</b></td>`},`${N(cnt(0,f))}건 · ${LM(s.L[f],c)}`,cnt(1,f)?`${N(cnt(1,f))}건 · ${LM(s.L[2+f],c)}`:'—',cnt(2,f)?`${N(cnt(2,f))}건 · −${LM(s.L[4+f],c)}`:'—',`<b>${LM(net,c)}</b>`,f?'<span class="mut">입력 없음</span>':rv==null?'—':LM(rv,c),f?'<span class="pill">자동 반영</span>':rv==null?'—':rv===net?'<span class="pill ok">일치</span>':`<span class="pill red">${sg(rv-net)+LM(rv-net,c)}</span>`];};
  const sum=tbl([{h:'결제 수단'},{h:'발권',a:'r'},{h:'변경 수수료',a:'r'},{h:'환불',a:'r'},{h:'순수납액(시스템)',a:'r'},{h:'현금 실사액(보고)',a:'r'},{h:'대조',a:'c'}],[row(FOPN[0],0,r&&!edit?r.cash:null),row(FOPN[1],1,null)],
    {foot:['<b>합계</b>',`${N(s.n[0])}건`,s.n[1]?`${N(s.n[1])}건`:'—',s.n[2]?`${N(s.n[2])}건`:'—',`<b>${LM(o.cashL+o.cardL,c)}</b>`,'','']});
  const rt=o.st==='ret'?o.steps[o.steps.length-1]:null,ask=S.dsrq[o.key];
  const lines=s.ln.slice().sort((a,b)=>a[1]-b[1]||a[2]-b[2]),show=P.dsr.all?lines:lines.slice(0,10);
  const lt=tbl([{h:'구분',a:'c'},{h:'항공권 번호'},{h:'승객',cls:'nw'},{h:'여정'},{h:'결제 수단',a:'c'},{h:`금액${c?'('+CUR[c]+')':''}`,a:'r'}].concat(c?[{h:'원화 환산',a:'r'}]:[]),show.map(l=>{const i=l[0];return [TN[l[1]],{raw:`<td class="hd nw" data-l="항공권 번호">${hq?`<a href="#/doc/${i}">${RV.docNo(D,i)}</a>`:RV.docNo(D,i)}</td>`},esc(RV.paxName(D,i)),U.tripTxt(D,i),FOPN[l[2]],(l[1]===2?'−':'')+LM(l[4],c)].concat(c?[(l[1]===2?'−':'')+W(l[3])]:[]);}));
  A.gridCsv=[`Liberaura_Revenue_${docNo(o)}_판매명세.csv`,[['구분','항공권번호','승객','결제수단','통화','금액','원화환산']].concat(lines.map(l=>[TN[l[1]],RV.docNo(D,l[0]),RV.paxName(D,l[0]),FOPN[l[2]],c?CUR[c]:'KRW',(l[1]===2?-1:1)*l[4]/MINU(c),(l[1]===2?-1:1)*l[3]]))];
  const bk=o.bank,nxt=o.st==='none'||o.st==='draft'||o.st==='ret'?['w'+ag,o.st==='ret'?'보완 · 재상신':'작성 · 결재 상신',canW]:o.st==='sub'?['m'+ag,'결재',canM]:o.st==='rcv'?[(U.pick('dsr')||{}).id,'검증 · 승인',canV]:null;
  const hard=r?RV.dsrHard(o):[],soft=r?RV.dsrSoft(o):[];
  let act='';
  if(o.st==='sub'&&canM)act=`<section><h2>부서장 결재</h2><form id="dsrM" data-key="${o.key}" data-base="${esc(stampOf(o))}"><label class="fld2 w"><span>결재 의견</span><div><input type="text" name="m" maxlength="160" placeholder="반려할 때는 사유를 입력합니다"></div></label>
      <div class="bar act"><button type="submit" class="btn" value="approve">결재</button><button type="submit" class="btn g" value="reject">반려</button></div></form></section>`;
  else if(o.st==='rcv'&&canV)act=`<section><h2>검증 · 승인</h2>
      ${soft.length?`<div class="note"><b>현금 과부족 ${sg(r.cash-o.cashL)+LC(r.cash-o.cashL,c)}</b> — 승인하면 실제 입금액만 입금으로 확정하고, 차액은 「과부족 · 입금 미확정」으로 이관해 변상 입금 요청 또는 손익 처리합니다. 사유가 충분하지 않으면 반려합니다.</div>`:''}
      <form id="dsrV" data-key="${o.key}" data-base="${esc(stampOf(o))}"><label class="fld2 w"><span>반려 사유</span><div><select name="why">${Object.keys(RWHY).map(k=>`<option value="${k}"${(hard[0]?hard[0].k:soft[0]?'cash':'ev')===k?' selected':''}>${RWHY[k]}</option>`).join('')}</select></div><small>반려할 때만 적용합니다.</small></label>
      <label class="fld2 w"><span>검증 의견</span><div><input type="text" name="m" maxlength="160"></div></label>
      <div class="bar act"><button type="submit" class="btn" value="ok"${hard.length?' disabled':''}>${soft.length?'승인 · 과부족 이관':'승인'}</button><button type="submit" class="btn g" value="return">반려</button>${hard.length?'<span class="sm mut">자동 대조 불일치 항목이 있어 승인할 수 없습니다. 반려하여 보완을 요청합니다.</span>':'<span class="sm mut">증빙의 입금일 · 금액을 확인한 뒤 승인합니다.</span>'}</div></form></section>`;
  else if(hq&&canV&&o.open&&o.st!=='rcv'&&o.st!=='ret'&&o.due<=T0)act=`<div class="bar">${ask?`<span class="pill blu">${md(ask.day)} 제출 요청</span>`:`<button type="button" class="btn g" data-act="dsrAsk" data-key="${o.key}">판매 부서에 제출 요청</button>`}</div>`;
  const hint=nxt&&nxt[0]&&!nxt[2]&&U.uOf(nxt[0]).st==='on'?`<div class="note demo"><b>다음 단계</b> ${uFull(nxt[0])} — ${nxt[1]}${o.due>T0&&o.cashL>0&&nxt[0][0]==='w'?' (입금 기한 '+mdw(o.due)+')':''}<br><button type="button" class="lnk" data-act="setMe" data-id="${nxt[0]}" data-stay="1">이 사용자로 전환</button> <span class="sm mut">데모용 기능입니다. 실제 운영에서는 해당 사용자가 로그인해 처리합니다.</span></div>`:'';
  const dkv=r&&!edit?`<dl class="dkv"><dt>현금 실사액</dt><dd>${r.cash==null?'—':LC(r.cash,c)}</dd><dt>입금일</dt><dd>${r.cash>0&&r.depDay?mdw(r.depDay):'—'}</dd><dt>입금액</dt><dd>${r.cash>0?(r.dep==null?'—':`<b>${LC(r.dep,c)}</b>`):'입금 대상 없음'+(r.cash<0?` · 환불 지급 초과 ${LC(-r.cash,c)}`:'')}${r.cash>0?depsTxt(o,r):''}</dd><dt>수납 계좌</dt><dd>벨라에어 ${esc(nm)} 수납 계좌 <span class="sm mut">가상</span></dd>
      ${hq?`<dt>은행 입금 내역</dt><dd>${bk?`${mdw(bk.day)} · ${LC(bk.amt,c)}${acLines(o)} ${r.cash>0&&bk.amt===r.dep&&bk.day===r.depDay&&!RV.dsrHard(o).some(x=>x.k==='bank')?'<span class="pill ok">보고액과 일치</span>':'<span class="pill red">보고액과 불일치</span>'}`:r.cash>0?'<span class="pill red">미수신</span>':'—'}</dd>`:''}
      ${r.why?`<dt>차액 사유</dt><dd>${esc(r.why)}</dd>`:''}${r.memo?`<dt>비고</dt><dd>${esc(r.memo)}</dd>`:''}</dl>`:'';
  const evs=!edit&&r?`<div class="evg">${o.att.map((a,ix)=>evBox(o,a,ix)).join('')}${needB(o)&&!o.att.some(a=>a.k==='bank')?`<figure class="evf miss"><div>미첨부</div><figcaption>${KN.bank}</figcaption></figure>`:''}</div>`:'';
  return `<div class="dochd"><h1>${esc(nm)} 판매 보고 · ${mdw(day)}</h1>${stPill(o)}</div>
    <div class="kv"><span>문서 번호 <b>${docNo(o)}</b></span><span>통화 <b>${c?CUR[c]:'KRW'}</b></span><span>입금 기한 <b>${mdw(o.due)}</b>${U.holNote?U.holNote(o.ag,o.day,o.due):''}${o.over?` <span class="pill red">${o.over}일 경과</span>`:''}</span>${c?`<span>원화 환산 순수납액 <b>${W(o.cashK+o.cardK)}</b></span>`:''}</div>
    ${apl(o)}
    ${rt?`<div class="prob red"><h3>반려 — ${uFull(rt.u)}</h3><p style="margin:4px 0 0">${esc(rt.m||'사유가 기재되지 않았습니다.')}</p><p class="sm mut" style="margin:6px 0 0">${md(rt.day)} ${rt.hm} · 판매 담당이 보완한 뒤 재상신합니다.</p></div>`:''}
    ${hint}
    ${canW?keepH(o,edit):''}${noteH(o)}
    <section><h2>결제 수단별 집계 <span class="sm mut">단위 ${c?CUR[c]:'원'} · 예약 시스템 자료 기준</span></h2>${sum}<p class="sm mut">판매 부서는 현금 · 계좌이체 수납분만 실사해 보고합니다. 카드 결제분은 카드 승인 자료에서 자동으로 반영하며, 카드사 입금은 <b>정산 → 입금 대조</b>에서 대조합니다.</p></section>
    ${edit?`<section><h2>${o.st==='ret'?'보완 · 재상신':'보고 입력'}</h2>${formH(o)}</section>`:r?`<section><h2>입금 내역 · 증빙</h2><div class="g2 dg2"><div>${dkv}</div><div>${chkH(o,hq)}</div></div>${evs}</section>`:`<p class="empty">아직 작성되지 않았습니다.${hq?' 판매 부서의 작성 · 결재가 완료되면 검증할 수 있습니다.':''}</p>`}
    ${act}
    <section><h2>판매 명세 <span class="sm mut">${N(lines.length)}건</span></h2><div class="bar np"><button type="button" class="btn g" data-act="gridCsv">CSV</button><button type="button" class="btn q" data-act="print">인쇄</button></div>${lt}${lines.length>10?`<div class="bar"><button type="button" class="btn q" data-act="set" data-k="dsr.all" data-v="${P.dsr.all?0:1}">${P.dsr.all?'10건만 표시':'전체 '+N(lines.length)+'건 표시'}</button></div>`:''}</section>
    ${o.steps.length||ask?`<section><h2>처리 이력</h2><ol class="story">${o.steps.map(x=>`<li class="${x.a==='reject'||x.a==='return'?'bad':''}"><time>${md(x.day)} ${x.hm}</time><b>${ACTN[x.a]}${x.dl?' (대결)':''}</b> — ${x.a==='dg'?'시스템(전결 규정)':uFull(x.u)}${x.dl?` <span class="mut">· 원 결재자 ${esc(uFull(x.dl))}</span>`:''}${x.m?`<p>${esc(x.m)}</p>`:''}</li>`).join('')}${ask?`<li class="bad"><time>${md(ask.day)}</time><b>제출 요청</b> — ${uFull(ask.u)}</li>`:''}</ol></section>`:''}`;}

/* 상신 · 결재 · 검증 */
document.addEventListener('submit',e=>{const f=e.target;if(!f||!/^dsr[FMV]$/.test(f.id))return;e.preventDefault();dsrSubmit(f,(e.submitter&&e.submitter.value)||'');});
function dsrSubmit(f,act){
  const key=f.dataset.key,q=key2(key),ag=q[0],day=q[1],o=A.L.dsr(ag,day),D=A.D,lab=`${AG[ag].nm} ${md(day)} 판매 보고`;
  if(f.id==='dsrF'){grab();const ed0=A.dsrEdit;if(!ed0||ed0.key!==key){U.render();return;}
    if(ed0.u!==A.S.me||ed0.g!==U.meGen){const d0=dirty(ed0);if(d0)park(ed0);A.dsrEdit=null;U.render();U.toast(d0?'사용자가 바뀌어 저장 · 상신하지 않았습니다. 작성하던 내용은 작성한 사용자에게 보관했습니다.':'사용자가 바뀌어 저장 · 상신하지 않았습니다.');return;}   /* v0.11.11(24차 R24-01) — 첨부 확인 뒤 다시 들어올 때도 */
    if(ed0.base!==stampOf(o)||!['none','draft','ret'].includes(o.st)){conflict(ed0);return;}   // 다른 탭 · 다른 사용자가 먼저 저장 · 처리(R16-01)
    const ed=A.dsrEdit,mn=MINU(o.cur),num=v=>v===''||v==null||isNaN(+v)?null:Math.round(+v*mn),dn=/^\d{4}-\d{2}-\d{2}$/.test(ed.depDay)?dnum(ed.depDay):null;
    const rep={cash:num(ed.cash),dep:num(ed.dep),depDay:dn,why:ed.why.trim(),memo:ed.memo.trim()},att=ed.att,multi=RV.dsrAccts(o.ag).length>1,d2=multi?num(ed.dep2):null;
    if(multi&&rep.dep!=null&&rep.dep>0){const b2=d2==null?0:d2;rep.deps=[rep.dep-b2,b2];}
    /* 첨부 저장소에 실제 파일이 없는 첨부는 저장 · 상신하지 않고 다시 첨부를 요청(R17-01) */
    if(!ed.chk){missing(att).then(miss=>{
      /* v0.20.3(R41-02) · v0.20.4: 첨부 확인을 기다리는 사이 이 탭 저장이 대기 중이 되면(다른 탭 저장분을 아직 합치지 못함) 무엇보다 먼저 막고 알림 — 작성 내용은 그대로, 저장 뒤 최신 화면에서 다시 */
      if(U.pend&&U.pend()>0){U.pendNote();return;}
      if(A.dsrEdit!==ed)return;if(miss.length){ed.att=ed.att.filter(a=>!miss.includes(a));ed.err=[`첨부 파일 ${miss.length}개를 이 브라우저에서 찾을 수 없습니다(데모 초기화 등으로 삭제됨). 필요한 증빙을 다시 첨부하십시오.`];U.render();const el=$('#dsrF');if(el)el.scrollIntoView({block:'start'});return;}
      const f2=$('#dsrF');if(!f2||f2.dataset.key!==key)return;
      U.sync();ed.chk=1;try{dsrSubmit(f2,act);}finally{ed.chk=0;}});return;}
    if(multi&&rep.dep!=null&&d2!=null&&(d2<0||d2>rep.dep)){ed.err=[RV.dsrAccts(o.ag)[1].nm+' 입금액은 0 이상, 입금액 이하로 입력하십시오.'];U.render();return;}
    /* v0.20.7: 저장 단계에서 거절 · 실패하면(다른 탭이 같은 보고를 먼저 처리 등) 작성하던 내용을 보관분으로 남김 — 초기화로 거절된 경우는 남기지 않음 */
    const rs0=RS(),keepEd=()=>{if(RS()!==rs0)return;park(ed);U.render();};
    if(act==='save'){A.dsrEdit=null;U.act(lab+'를 임시 저장했습니다.',S=>RV.dsrAct(D,S,A.L,key,'save',{rep,att}),keepEd);return;}
    const er=[];
    if(rep.cash==null)er.push('현금 실사액을 입력하십시오. 현금 · 계좌이체 수납이 없으면 0을 입력합니다.');
    if(rep.cash>0){if(rep.dep==null)er.push('입금액을 입력하십시오.');if(multi&&rep.dep!=null&&d2!=null&&(d2<0||d2>rep.dep))er.push(RV.dsrAccts(o.ag)[1].nm+' 입금액은 0 이상, 입금액 이하로 입력하십시오.');if(dn==null)er.push('입금일을 입력하십시오.');else if(dn<day||dn>D.T)er.push('입금일은 해당 영업일부터 금일까지의 날짜여야 합니다.');if(!att.some(a=>a.k==='bank'))er.push('통장 사본(입금증)을 첨부하십시오.');}
    else if(rep.cash!=null){rep.dep=0;rep.depDay=Math.min(D.T,o.due);delete rep.deps;}
    if(rep.cash!=null&&(rep.cash!==o.cashL||(rep.cash>0&&rep.dep!=null&&rep.dep!==rep.cash))&&!rep.why)er.push('시스템 금액 · 실사액 · 입금액이 서로 다릅니다. 차액 사유를 입력하십시오.');
    if(er.length){ed.err=er;U.render();const el=$('#dsrF');if(el)el.scrollIntoView({block:'start'});return;}
    A.dsrEdit=null;U.act(lab+'를 결재 상신했습니다.',S=>RV.dsrAct(D,S,A.L,key,'submit',{rep,att,u:S.me,hm:hmNow()}),keepEd);return;}
  if(f.dataset.base!==stampOf(o)){const m0=(f.elements.m.value||'').trim(),why=f.id==='dsrV'&&act==='return'&&f.elements.why?RWHY[f.elements.why.value]:'';
    if(m0||why){A.dsrNote[kk(key)]={u:A.S.me,f:f.id==='dsrV'?'V':'M',act,m:m0,why,t:Date.now(),rs:RS()||''};keepSave();}
    U.render();U.toast(m0||why?'다른 탭 또는 다른 사용자가 이 보고를 먼저 처리했습니다. 입력한 의견은 보관했습니다.':'다른 탭 또는 다른 사용자가 이 보고를 먼저 처리했습니다. 최신 내용을 확인하십시오.');return;}
  const m=(f.elements.m.value||'').trim();
  /* v0.20.7: 결재 · 검증이 저장 단계에서 거절 · 실패하면 입력한 의견 · 반려 사유를 보관(R16-01과 같은 보관) */
  const rs1=RS(),K1=kk(key),u1=A.S.me,wy=f.id==='dsrV'&&act==='return'&&f.elements.why?RWHY[f.elements.why.value]:'',keepNote=()=>{if(RS()!==rs1||!(m||wy))return;A.dsrNote[K1]={u:u1,f:f.id==='dsrV'?'V':'M',act,m,why:wy,t:Date.now(),rs:RS()||''};keepSave();U.render();};
  if(f.id==='dsrM'){if(act==='reject'&&!m){U.toast('반려 사유를 입력하십시오.');f.elements.m.focus();return;}
    U.act(act==='approve'?lab+'를 결재했습니다. 본사 수입관리팀으로 접수됩니다.':lab+'를 반려했습니다.',S=>RV.dsrAct(D,S,A.L,key,act,{u:S.me,hm:hmNow(),m}),keepNote);return;}
  if(act==='ok'){if(RV.dsrHard(o).length)return;U.act(lab+'를 승인했습니다. 현금 입금을 장부에 확정했습니다.',S=>RV.dsrAct(D,S,A.L,key,'ok',{u:S.me,hm:hmNow(),m}),keepNote);}
  else U.act(lab+'를 반려했습니다. 판매 부서에 보완을 요청했습니다.',S=>RV.dsrAct(D,S,A.L,key,'return',{u:S.me,hm:hmNow(),m:RWHY[f.elements.why.value]+(m?' '+m:'')}),keepNote);}
ACT.print=()=>window.print();
ACT.dsrAsk=d=>{const o=docOf(d.key);U.act(`${AG[o.ag].nm} ${md(o.day)} 판매 보고 제출을 요청했습니다.`,S=>{S.dsrq[d.key]={day:A.D.T,u:S.me};});};
ACT.dsrAskAll=()=>{const l=U.dsrLate();if(!l.length)return;U.act(`입금 기한이 지난 판매 보고 ${l.length}건의 제출을 요청했습니다.`,S=>{for(const o of l)S.dsrq[o.key]={day:A.D.T,u:S.me};});};
ACT.dsrOkAll=()=>{if(!U.canVerify())return;const l=U.dsrRcv().filter(o=>!RV.dsrHard(o).length&&!RV.dsrSoft(o).length);if(!l.length)return;const hm=hmNow();
  U.act(`자동 대조가 일치한 판매 보고 ${l.length}건을 승인했습니다.`,S=>{for(const o of l)RV.dsrAct(A.D,S,A.L,o.key,'ok',{u:S.me,hm,m:'자동 대조 일치 — 일괄 승인'});});};
ACT.dsrSim=()=>{const n=U.dsrOpen().filter(o=>o.st!=='rcv'&&o.due<=A.D.T).length;if(!n){U.toast('가상으로 진행할 문서가 없습니다.');return;}
  U.act(`판매 부서 단계를 가상으로 진행했습니다(${n}건 → 검증 대기).`,S=>RV.dsrSim(A.D,S,A.L,hmNow()));};

/* ── 목록 화면 ── */
const demoTool=()=>{const n=U.dsrOpen().filter(o=>o.st!=='rcv'&&o.due<=A.D.T).length;return `<div class="note demo"><b>데모 도구</b> 판매 부서 단계(현금 실사액 입력 · 통장 사본 첨부 · 부서장 결재)를 가상으로 진행해 미결 문서 ${N(n)}건을 검증 대기로 전환합니다. 각 단계의 실제 화면은 오른쪽 위 사용자 이름을 선택해 사용자를 전환하면 확인할 수 있습니다.<br><button type="button" class="lnk" data-act="dsrSim"${n?'':' disabled'}>판매 부서 단계 가상 진행</button></div>`;};
function vStat(){const {D,L}=A,T0=D.T,me=U.me(),n=P.dsr.n,units=me.unit!=null?[me.unit]:AGS.BRL,from=T0-n,op=RV.dsrList(D,L,T0-21,T0-1,units).filter(o=>o.open);if(P.dsr.m==null)P.dsr.m=D.M0;
  const cnt=f=>op.filter(f).length,wr=o=>o.st==='none'||o.st==='draft';
  const tiles=[['검증 대기',N(cnt(o=>o.st==='rcv'))+'건','수입관리'],['결재 대기',N(cnt(o=>o.st==='sub'))+'건','부서장'],['미작성 · 작성 중',N(cnt(wr))+'건','기한 경과 '+N(cnt(o=>wr(o)&&o.over>0))+'건'],['반려',N(cnt(o=>o.st==='ret'))+'건','보완 대기'],['입금 미확정액',WK(op.reduce((s,o)=>s+Math.max(0,o.cashK),0)),'승인 전 현금 · 계좌이체']];
  const cl=[{h:'판매 부서'}];for(let d=from;d<T0;d++)cl.push({h:mdw(d).replace(' ','<br>'),a:'c',cls:d<T0-3?'old':''});
  const rows=units.map(ag=>[`<b>${esc(AG[ag].nm)}</b>${AG[ag].cur?` <span class="sm mut nw">${CUR[AG[ag].cur]}</span>`:''}`].concat(Array.from({length:n},(_,k)=>{const o=L.dsr(ag,from+k);
    return o.st==='nil'?'<span class="mut">—</span>':`<a class="stl" href="${dUrl(o)}" data-tip="${esc(AG[ag].nm)} ${mdw(o.day)} — 현금 ${LC(o.cashL,o.cur)} · 카드 ${LC(o.cardL,o.cur)}">${stPill(o)}</a>`;})));
  const m=P.dsr.m,f=ymFirst(m),l=Math.min(ymLast(m),T0-1);
  const sm=units.map(ag=>{let nd=0,nok=0,dep=0,depK=0,cardK=0,dq=0;const c=AG[ag].cur||0;for(let d=f;d<=l;d++){const o=L.dsr(ag,d);if(o.st==='nil')continue;nd++;cardK+=o.cardK;if(o.st==='ok'){nok++;dep+=o.rep.cash>0?o.rep.dep:o.rep.cash;depK+=o.depK;dq+=o.depK-o.cashK;}}
    return [{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[ag].nm)}</b></td>`},c?CUR[c]:'KRW',N(nd),N(nok),nd-nok?`<span class="pill amb">${N(nd-nok)}건</span>`:'<span class="pill ok">없음</span>',LM(dep,c),W(depK),W(cardK),dq?`<span class="pill red">${W(dq)}</span>`:'—'];});
  return `${U.sumBar(tiles)}
    <div class="bar">${segSel('dsr.n',[[7,'최근 7일'],[14,'최근 14일']],n)}</div>${tbl(cl,rows,{cls:'fit stm'})}
    <p class="sm mut">상태를 선택하면 해당 판매 보고가 표시됩니다. 「—」는 발권 · 변경 · 환불 실적이 없는 날입니다. 현금 · 계좌이체 수납분의 입금 기한은 판매 부서가 있는 나라의 다음 은행 영업일(주말 · 현지 공휴일 제외)이며, 기한이 지나도록 상신하지 않으면 「미제출」로 표시합니다. 휴대폰 화면에서는 최근 3일만 표시합니다.</p>
    <p class="lgd">${['none','draft','sub','rcv','ret','ok'].map(k=>`<span><i class="pill ${ST[k][1]}">${ST[k][0]}</i>${{none:'판매 담당 작성 전',draft:'임시 저장',sub:'부서장 결재 대기',rcv:'수입관리 검증 대기',ret:'보완 후 재상신 필요',ok:'입금 확정'}[k]}</span>`).join('')}</p>
    ${me.unit==null?demoTool():''}
    <section><h2>월별 집계</h2><div class="bar">${segSel('dsr.m',[[D.M0-1,ymK(D.M0-1)],[D.M0,ymK(D.M0)]],m)}</div>
      ${tbl([{h:'판매 부서'},{h:'통화',a:'c'},{h:'보고 대상',a:'r'},{h:'승인',a:'r'},{h:'미결',a:'c'},{h:'입금 확정액',a:'r'},{h:'원화 환산',a:'r'},{h:'카드 매출(원화)',a:'r'},{h:'과부족',a:'c'}],sm)}
      <p class="sm mut">보고 대상은 실적이 있는 영업일의 일수입니다. 입금 확정액은 수입관리 담당자가 승인한 판매 보고의 현금 · 계좌이체 입금액이며, 부서 통화 금액은 발권 월 적용 환율로 환산한 값입니다.</p></section>`;}
const docRow=o=>({go:`dsr/${o.ag}-${o.day}`,c:[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[o.ag].nm)}</b></td>`},mdw(o.day),stPill(o),LC(o.cashL,o.cur),o.rep&&o.rep.cash!=null?LC(o.rep.cash>0?o.rep.dep||0:0,o.cur):'—',`<span class="mut">${LC(o.cardL,o.cur)}</span>`,mdw(o.due)+(o.over?` <span class="pill red">${o.over}일 경과</span>`:'')]});
const docCols=[{h:'판매 부서'},{h:'영업일',a:'c',cls:'nw'},{h:'상태',a:'c'},{h:'현금 순수납액',a:'r'},{h:'입금액',a:'r'},{h:'카드(자동 반영)',a:'r'},{h:'입금 기한',a:'c'}];
function vChk(){const {D,S,L}=A,T0=D.T,canV=U.canVerify(),op=U.dsrOpen(),rc=op.filter(o=>o.st==='rcv').sort((a,b)=>(RV.dsrHard(b).length+RV.dsrSoft(b).length?1:0)-(RV.dsrHard(a).length+RV.dsrSoft(a).length?1:0)||a.day-b.day||a.ag-b.ag);
  const good=rc.filter(o=>!RV.dsrHard(o).length&&!RV.dsrSoft(o).length),rest=op.filter(o=>o.st!=='rcv').sort((a,b)=>a.due-b.due||a.ag-b.ag),late=U.dsrLate();
  const rows=rc.map(o=>{const r=o.rep,c=o.cur,b=o.bank,nb=needB(o)&&!o.att.some(a=>a.k==='bank');
    return {go:`dsr/${o.ag}-${o.day}`,c:[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[o.ag].nm)}</b> <span class="sm mut">${mdw(o.day)}</span></td>`},LC(o.cashL,c),LC(r.cash,c),r.cash>0?LC(r.dep,c):'—',b?LC(b.amt,c):r.cash>0?'<span class="pill red">미수신</span>':'—',nb?'<span class="pill red">통장 사본 미첨부</span>':o.att.length?`<span class="pill ok">${o.att.length}건</span>`:'<span class="mut">—</span>',`<span class="mut">${LC(o.cardL,c)}</span>`,chkPill(o),`<a class="btn g sm" href="${dUrl(o)}">검증</a>`]};});
  return `${U.sumBar([['검증 대기',N(rc.length)+'건'],['자동 대조 일치',N(good.length)+'건','일괄 승인 가능'],['확인 필요',N(rc.length-good.length)+'건','불일치 · 과부족'],['입금 확정 대기액',WK(rc.reduce((s,o)=>s+Math.max(0,o.cashK),0)),'승인 시 매출채권 감소']])}
    ${canV?'':'<div class="note">현재 사용자는 조회만 가능합니다. 검증 · 승인은 수입관리팀의 팀장 · 심사 담당 · 정산 담당이 처리합니다.</div>'}
    <div class="bar"><button type="button" class="btn" data-act="dsrOkAll"${good.length&&canV?'':' disabled'}>자동 대조 일치 ${N(good.length)}건 일괄 승인</button><span class="sm mut">시스템 현금 순수납액 · 현금 실사액 · 입금액 · 은행 입금 내역이 모두 일치하고 통장 사본이 첨부된 건입니다.</span></div>
    ${tbl([{h:'판매 부서 · 영업일'},{h:'현금 순수납액<br>(시스템)',a:'r'},{h:'현금 실사액',a:'r'},{h:'입금액',a:'r'},{h:'은행 입금',a:'r'},{h:'증빙',a:'c'},{h:'카드<br>(자동 반영)',a:'r'},{h:'자동 대조',a:'c'},{h:'',a:'c'}],rows,{empty:'검증 대기 중인 판매 보고가 없습니다.'})}
    <section><h2>판매 부서 처리 중 <span class="sm mut">${N(rest.length)}건</span></h2>
      ${late.length&&canV?`<div class="bar"><button type="button" class="btn g" data-act="dsrAskAll">기한 경과 ${N(late.length)}건 제출 요청</button></div>`:''}
      ${tbl([{h:'판매 부서'},{h:'영업일',a:'c',cls:'nw'},{h:'상태',a:'c'},{h:'현금 순수납액',a:'r'},{h:'입금 기한',a:'c'},{h:'조치',a:'c'}],rest.map(o=>{const q=S.dsrq[o.key];return {go:`dsr/${o.ag}-${o.day}`,c:[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[o.ag].nm)}</b></td>`},mdw(o.day),stPill(o),LC(o.cashL,o.cur),mdw(o.due)+(o.over?` <span class="pill red">${o.over}일 경과</span>`:o.due>T0?' <span class="pill">기한 전</span>':''),
        o.st==='ret'?'<span class="mut sm">보완 대기</span>':q?`<span class="pill blu">${md(q.day)} 요청</span>`:o.over>0&&canV?`<button type="button" class="btn g sm" data-act="dsrAsk" data-key="${o.key}">제출 요청</button>`:'<span class="mut sm">—</span>']};}),{empty:'판매 부서에서 처리 중인 문서가 없습니다.'})}
      ${demoTool()}</section>`;}
function vMy(){const {D,L}=A,T0=D.T,me=U.me(),ag=me.unit,all=RV.dsrList(D,L,T0-21,T0-1,[ag]).filter(o=>o.st!=='nil').sort((a,b)=>b.day-a.day),todo=all.filter(o=>o.st==='none'||o.st==='draft'||o.st==='ret').sort((a,b)=>a.day-b.day);
  const card=o=>`<div class="prob${o.st==='ret'||o.over?' red':''}"><h3>${mdw(o.day)} 판매 보고 ${stPill(o)}</h3><dl><dt>실적</dt><dd>발권 ${N(o.sys.n[0])}건 · 변경 ${N(o.sys.n[1])}건 · 환불 ${N(o.sys.n[2])}건 — 현금 ${LC(o.cashL,o.cur)} · 카드 ${LC(o.cardL,o.cur)}(자동 반영)</dd><dt>입금 기한</dt><dd>${mdw(o.due)}${o.over?` — ${o.over}일 경과`:o.due>T0&&o.cashL>0?' — 입금 후 상신합니다':''}</dd>${o.st==='ret'?`<dt>반려 사유</dt><dd>${esc(o.steps[o.steps.length-1].m||'')}</dd>`:''}</dl>
    <div class="bar"><a class="btn" href="${dUrl(o)}">${o.st==='ret'?'보완 · 재상신':o.st==='draft'?'작성 계속':'작성'}</a></div></div>`;
  return `${todo.length?todo.map(card).join(''):'<p class="done">작성하거나 보완할 판매 보고가 없습니다.</p>'}
    <section style="margin-top:30px"><h2>최근 판매 보고 <span class="sm mut">${esc(AG[ag].nm)} · 최근 3주</span></h2>${tbl(docCols.slice(1),all.map(o=>{const r=docRow(o);return {go:r.go,c:r.c.slice(1)};}),{empty:'최근 3주간 판매 보고 대상이 없습니다.'})}</section>`;}
function vApv(){const {D,L}=A,T0=D.T,me=U.me(),ag=me.unit,all=RV.dsrList(D,L,T0-21,T0-1,[ag]),sub=all.filter(o=>o.st==='sub'),done=all.filter(o=>o.steps.some(x=>x.a==='approve'||x.a==='reject')).sort((a,b)=>b.day-a.day).slice(0,10);
  return `${sub.length?tbl(docCols.slice(1).concat([{h:'',a:'c'}]),sub.map(o=>{const r=docRow(o);return {go:r.go,c:r.c.slice(1).concat([`<a class="btn g sm" href="${dUrl(o)}">결재</a>`])};})):'<p class="done">결재 대기 중인 판매 보고가 없습니다.</p>'}
    <section style="margin-top:30px"><h2>결재 이력</h2>${tbl(docCols.slice(1),done.map(o=>{const r=docRow(o);return {go:r.go,c:r.c.slice(1)};}),{empty:'결재 이력이 없습니다.'})}</section>`;}
const RESN={chase:'변상 입금 요청 중',pl:'손익 처리',next:'다음 정산 상계'};
function vDiff(){const {D,L}=A,T0=D.T,canV=U.canVerify(),cb=L.batches.filter(b=>b.e===EI.CASH),df=cb.filter(b=>b.st==='short'||b.st==='over').sort((a,b)=>(a.res?1:0)-(b.res?1:0)||b.end-a.end);
  const by=AGS.BRL.map(ag=>{const x={ag,w:0,wn:0,l:0,ln:0,mx:0};for(const b of cb){if(b.ag!==ag)continue;if(b.st==='wait'){x.w+=b.amt;x.wn++;}else if(b.st==='late'){x.l+=b.amt;x.ln++;x.mx=Math.max(x.mx,T0-b.due);}}return x;}).filter(x=>x.wn||x.ln);
  const tw=by.reduce((s,x)=>s+x.w,0),tl=by.reduce((s,x)=>s+x.l,0);
  return `<section><h2>현금 과부족</h2>${tbl([{h:'판매 부서'},{h:'영업일',a:'c',cls:'nw'},{h:'현금 순수납액',a:'r'},{h:'입금 확정액',a:'r'},{h:'차액',a:'r'},{h:'차액(원화)',a:'r'},{h:'사유'},{h:'처리',a:'c'}],df.map(b=>{const o=L.dsr(b.ag,b.end),c=o.cur,r=o.rep,dl=(r.cash>0?r.dep:r.cash)-o.cashL;
      return {go:`dsr/${b.ag}-${b.end}`,c:[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[b.ag].nm)}</b></td>`},mdw(b.end),LC(o.cashL,c),LC(o.cashL+dl,c),`<b>${sg(dl)+LC(dl,c)}</b>`,W(b.diff),esc(r.why||'—'),b.res?`<span class="pill ${b.res.why==='pl'?'ok':'blu'}">${RESN[b.res.why]}</span>`:canV?`<span class="acts"><button type="button" class="btn g sm" data-act="match" data-id="${b.id}" data-why="chase">변상 입금 요청</button><button type="button" class="btn g sm" data-act="match" data-id="${b.id}" data-why="pl">손익 처리</button></span>`:'<span class="pill amb">미처리</span>']};}),{empty:'현금 과부족 건이 없습니다.'})}
      <p class="sm mut">${T('과부족')}은 판매 보고를 승인할 때 실제 입금액과 시스템 현금 순수납액의 차이로 확정합니다. 변상 입금을 요청하면 매출채권으로 유지하고, 손익 처리하면 정산 차액 손익으로 계상합니다.</p></section>
    <section><h2>입금 미확정 현황 <span class="sm mut">승인 전 현금 · 계좌이체 수납분 · 원화 환산</span></h2>${U.sumBar([['입금 기한 전',WK(tw)],['입금 기한 경과',WK(tl),'DSR 미승인'],['합계',WK(tw+tl),'매출채권에 포함']])}
      ${tbl([{h:'판매 부서'},{h:'기한 전',a:'r'},{h:'금액',a:'r'},{h:'기한 경과',a:'r'},{h:'금액',a:'r'},{h:'최장 경과',a:'c'}],by.map(x=>[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[x.ag].nm)}</b></td>`},x.wn?N(x.wn)+'건':'—',x.wn?W(x.w):'—',x.ln?N(x.ln)+'건':'—',x.ln?W(x.l):'—',x.mx?`<span class="pill ${x.mx>1?'red':'amb'}">${x.mx}일</span>`:'—']),{empty:'입금 미확정 수납분이 없습니다.'})}
      <p class="sm mut">기한 경과분은 <a href="#/dsr-chk">접수 · 검증</a>에서 승인하면 입금으로 확정됩니다. 금일 영업분은 영업 마감 후 보고 대상이 됩니다.</p></section>`;}
function vBank(){const {D,L}=A,T0=D.T,recs=[];
  for(const ag of AGS.BRL)for(let d=T0-21;d<T0;d++){const o=L.dsr(ag,d);if(o.bank&&o.bank.day>T0-7)recs.push(o);}
  recs.sort((a,b)=>b.bank.day-a.bank.day||a.ag-b.ag||a.day-b.day);let tk=0;
  const rows=recs.map(o=>{const c=o.cur,b=o.bank,r=o.rep,k=Math.round(o.cashK*(b.amt/o.cashL));tk+=k;const same=r&&r.cash>0&&r.dep===b.amt&&r.depDay===b.day;
    const st=o.st==='ok'?'<span class="pill ok">승인 · 입금 확정</span>':o.st==='rcv'?(same?'<span class="pill blu">보고액 일치 · 검증 대기</span>':'<span class="pill red">보고액 불일치</span>'):o.st==='ret'?'<span class="pill red">반려 · 보완 대기</span>':o.st==='sub'?'<span class="pill blu">부서장 결재 대기</span>':'<span class="pill amb">판매 보고 미접수</span>';
    return {go:`dsr/${o.ag}-${o.day}`,c:[mdw(b.day),{raw:`<td class="hd" data-l="수납 계좌"><b>${esc(AG[o.ag].nm)}</b> 수납 계좌</td>`},c?CUR[c]:'KRW',`<b>${LM(b.amt,c)}</b>`,W(k),mdw(o.day),st]};});
  return `${U.sumBar([['입금 건수',N(recs.length)+'건','최근 7일'],['원화 환산 합계',WK(tk)],['판매 보고 미접수',N(recs.filter(o=>o.st==='none'||o.st==='draft').length)+'건','입금 후 미상신']])}
    ${tbl([{h:'입금일',a:'c',cls:'nw'},{h:'수납 계좌'},{h:'통화',a:'c'},{h:'입금액',a:'r'},{h:'원화 환산',a:'r'},{h:'대상 영업일',a:'c',cls:'nw'},{h:'판매 보고 대조',a:'c'}],rows.slice(0,P.gn),{empty:'최근 7일간 입금 내역이 없습니다.'})}${U.more(rows.length)}
    <p class="sm mut">거래 은행에서 매일 수신하는 판매 부서 수납 계좌의 입금 내역입니다(가상 자료). 판매 보고의 입금일 · 입금액과 자동 대조하며, 일치하지 않으면 승인할 수 없습니다. 원화 환산은 발권 월 적용 환율 기준입니다.</p>`;}

/* ── 사용자 전환(데모) ── */
ACT.who=()=>{const me=U.me(),SX={lock:'잠금',off:'사용 중지'},b=(u,full)=>`<button type="button" class="ub${u.id===me.id?' on':''}" data-act="setMe" data-id="${u.id}"${u.st!=='on'?' disabled':''}><b>${esc(u.nm)}</b><span>${full?`<i>${esc(u.dept)}</i> · `:''}<i>${esc(u.title)}</i>${u.st!=='on'?` · <i>${SX[u.st]}</i>`:''}</span></button>`;   /* v0.20.20(R58-08): 소속 · 직책 · 상태가 중간에서 갈라지지 않게 */
  U.sheet(`<div class="shh"><h2 id="sheetT">사용자 전환</h2><button type="button" class="btn sm q" data-act="logout">로그아웃</button></div><p class="sm mut">데모용 기능입니다. 실제 운영에서는 로그인한 사용자의 역할에 따라 메뉴와 처리 범위가 정해집니다. 본사 사용자는 역할의 권한 범위에서, 판매 부서 사용자는 자기 부서의 판매 보고만 처리합니다. 잠금 · 사용 중지 계정으로는 전환할 수 없습니다.</p>
    <h3>본사</h3><div class="ug">${U.HQU.map(id=>b(U.USERS[id],1)).join('')}</div>
    <h3>판매 부서</h3><div class="ut">${AGS.BRL.map(ag=>`<div><span>${esc(AG[ag].nm)}</span>${U.unitUsers(ag).sort((x,y)=>(x.role==='부서장')-(y.role==='부서장')).map(u=>b(u)).join('')}</div>`).join('')}</div>`);};
ACT.setMe=d=>{const u=U.USERS[d.id];if(!u)return;if(u.st!=='on'){U.toast('잠금 또는 사용 중지 상태의 계정으로는 전환할 수 없습니다.');return;}
  if(U.tourOn&&U.tourOn())U.tourStop();if(A.S.me!==u.id){U.dsrPark();U.meGen++;}A.S.me=u.id;A.dsrEdit=null;A.undo=null;{const a=A.S.cfg.acc;a.push({t:Date.now(),u:u.id});if(a.length>200)a.shift();}U.saveS();if(!$('#sheet').hidden)U.sheetX();
  if(d.stay)U.render();else U.go(u.unit!=null?'dsr-my':U.lv('home')>=1?'dash':'help');U.toast(`사용자를 ${u.dept} ${u.title} ${U.josa(u.nm,'으로/로')} 전환했습니다.`);};

U.DSR={vStat,vChk,vMy,vApv,vDiff,vBank,vDoc,LC,stPill};
})();
