/* SkyDesk Revenue v0.19.0 — 화면 분리(새 창, 보기 전용) — Commercial 3.44.x 방식 이식
   ① 원래 창 맨 위 「새 창」 → 지금 화면을 ?pop=<화면>으로 새 창에(같은 화면은 같은 창 하나 — 다시 누르면 앞으로만).
      새 창은 보기 전용: 메뉴 · 사용자 전환 · 조회 · 초기화를 숨기고, 처리 · 입력 창을 열지 않음. 저장(ui_core saveS) · 첨부(ui_dsr U.att)는 POP이면 쓰지 않음.
      그래도 화면 안 처리로 이 창의 상태가 바뀌면 저장본으로 되돌림
   ② 원래 창과 연결 — BroadcastChannel 'skydesk-rv-pop'(Commercial 'skydesk-pop'과 따로). 원래 창이 저장하면 {t:'saved'} → 새 창은 저장본을 다시 읽어 그 화면만 다시 그림.
      새 창에서 처리 · 입력이 필요하면 원래 창에 postMessage({sdrpop:'open',p,id}) → 원래 창은 출처 · 화면 이름 · 번호 형식을 확인한 뒤 열고 답(ack).
      답을 받은 뒤에만 「원래 창에서 열었습니다」, 1.5초 안에 답이 없으면 「원래 창에서 열어 주십시오」. file://(출처 'null')은 대상 '*' · 수신 'null'끼리만
   ③ 여러 본 탭 동시 사용은 그대로(v0.11.1부터의 「처리 직전 다른 탭 저장분 불러오기」 — 사용자 결정 2026-12-11, 탭 잠금 없음). 새 창은 탭 알림을 보내지 않음 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,ACT=U.ACT,{A,esc}=U,$=s=>document.querySelector(s);
const PO=window.RVPOP,POP=PO.on;
const BCN='skydesk-rv-pop';
/* 새 창으로 나누지 않는 화면 — 입력 · 설정이 중심인 화면(새 창은 저장하지 않으므로) */
const POPNO=U.POPNO=new Set(['in-up','dsr-my','ru-areq','ru-mst','ad-user','ad-role','ad-menu']);
let BC=null;try{BC=new BroadcastChannel(BCN);}catch(e){}
const ORG=()=>location.protocol==='file:'?'*':location.origin,orgOk=o=>o===location.origin||(location.protocol==='file:'&&o==='null');
const raw=()=>(location.hash||'#/dash').replace(/^#\/?/,'').split('?')[0]||'dash';
const base=r=>r.split('/')[0];
const NM=r=>{const b=base(r);if(b==='doc')return '거래 상세';if(b==='dsr')return '판매 보고';const v=U.MENU0&&U.MENU0.flatMap(m=>m.it).find(x=>x[0]===b);return v?v[1]:b;};
/* 원래 창이 받아 열 수 있는 화면인지 — 형식(화면 이름 · 번호) · 범위 · 지금 사용자의 조회 권한 */
const see=k=>U.canSeeAs?U.canSeeAs(A.S.me,k):U.canSee(k);
const routeOk=p=>{if(typeof p!=='string'||!/^[a-z][a-z0-9-]{1,15}(\/\d{1,7}(-\d{1,7})?)?$/.test(p)||!A.D)return false;const [b,arg]=p.split('/');
  if(b==='doc')return arg!=null&&/^\d+$/.test(arg)&&+arg<A.D.n&&see('tx');
  if(b==='dsr'){if(arg==null||!/^\d+-\d+$/.test(arg))return false;const [ag,end]=arg.split('-').map(Number);
    return ag<RV.AG.length&&Number.isInteger(end)&&RV.dnum(RV.dstr(end))===end&&end>A.D.T-800&&end<=A.D.T+60&&see('dsr-stat');}
  return arg==null&&see(b);};
U.popRouteOk=routeOk;

if(!POP){
  /* ── 원래 창 ── */
  const POPW={};
  ACT.popOpen=()=>{const r=raw(),b=base(r);if(POPNO.has(b)){U.toast('이 화면은 입력 · 설정 화면이라 새 창으로 열 수 없습니다. 이 창에서 사용하십시오.');return;}
    const q=new URLSearchParams(location.search);q.set('pop',b);const url=location.pathname+'?'+q.toString()+'#/'+r,nm='sdrpop_'+r.replace(/[^a-z0-9]/gi,'_');
    let w=POPW[nm];if(w&&!w.closed){try{w.focus();}catch(e){}return;}   /* 이미 열린 창은 다시 띄우지 않고 앞으로만 */
    const feat='popup=yes,width='+Math.min(1400,screen.availWidth||1400)+',height='+Math.min(900,screen.availHeight||900);
    w=window.open('',nm,feat);if(!w){U.toast('브라우저가 새 창을 차단했습니다. 주소창의 팝업 차단 표시를 선택해 이 사이트를 허용한 뒤 다시 선택하십시오.');return;}
    let blank=true;try{blank=!w.location.href||w.location.href==='about:blank';}catch(e){blank=false;}
    if(blank)w.location.href=url;POPW[nm]=w;try{w.focus();}catch(e){}};
  U.popSaved=()=>{try{if(BC)BC.postMessage({t:'saved'});}catch(e){}};
  /* 새 창의 「원래 창에서 열기」 — 같은 출처, 열 수 있는 화면만. 답(ack)을 보냄 */
  /* v0.20.3(R41-05): 새 창이 기다리다 끝낸(취소한) 요청은 저장이 끝난 뒤에도 열지 않음. 저장 대기 중이면 먼저 「대기」 답 */
  /* v0.20.4(R42-04): 같은 새 창이 다음 요청을 보내면 앞선 요청은 끝남(창마다 마지막 요청만 유효). 저장 대기에서 돌아왔을 때 요청 창이 닫혔으면 열지 않음 */
  const CXL=new Set(),LAST=new Map();
  window.addEventListener('message',e=>{const d=e.data;if(d&&d.sdrpop==='cancel'&&orgOk(e.origin))CXL.add(d.id);});
  window.addEventListener('message',async e=>{const d=e.data;if(!d||d.sdrpop!=='open'||!orgOk(e.origin))return;const src=e.source;if(src)LAST.set(src,d.id);
    /* v0.20.1(R39-09): 다른 탭 저장분 · 최신 메뉴를 먼저 반영해 검증하고, 요청한 화면이 실제로 열렸을 때만 성공 답
       v0.20.2(R40-06): 이 탭 저장이 끝나기 전이면 저장(다른 탭 저장분과 합치기)이 끝난 뒤 검증 */
    if(U.pend&&U.pend()>0){try{src&&src.postMessage({sdrpop:'wait',id:d.id},ORG());}catch(x){}try{await U.saveWait();}catch(x){}}
    if(CXL.has(d.id)){CXL.delete(d.id);return;}
    if(src&&(src.closed||LAST.get(src)!==d.id))return;   /* 닫힌 창 · 다음 요청으로 바뀐 요청 */
    if(src)LAST.delete(src);
    U.sync();let ok=routeOk(d.p);
    if(ok){if(!$('#sheet').hidden)U.sheetX();if(location.hash!=='#/'+d.p)location.hash='#/'+d.p;U.render();ok=raw()===d.p;if(ok)try{window.focus();}catch(x){}}
    try{src&&src.postMessage({sdrpop:'ack',id:d.id,ok},ORG());}catch(x){}});
  const btnSync=()=>{const b=$('#popBtn');if(!b)return;const r=raw(),no=POPNO.has(base(r));b.disabled=no;
    b.title=no?'입력 · 설정 화면은 새 창으로 열 수 없습니다':'현재 화면을 새 창으로 열기 — 다른 모니터에 함께 표시할 수 있습니다(보기 전용)';};
  const r0=U.render;U.render=(...a)=>{r0(...a);btnSync();};
}else{
  /* ── 보기 전용 창 ── */
  document.body.classList.add('popwin');try{sessionStorage.removeItem('sdr-tour');}catch(e){}   /* 원래 창에서 이어받은 시연 상태는 쓰지 않음 */
  const bar=document.createElement('div');bar.className='popbar';bar.id='popbar';
  bar.innerHTML='<b id="popNm"></b><span class="poptag">보기 전용 창</span><button type="button" class="btn sm" data-act="popMain">원래 창에서 열기</button><button type="button" class="btn sm q" data-act="popBack">원래 창으로</button><span class="popat"><span>기준일</span> <span id="popDay"></span> · <span id="popAt"></span></span>';
  document.body.insertBefore(bar,document.body.firstChild);{const e=bar.querySelector('#popDay');setTimeout(()=>{e.textContent=$('#asof').textContent;},0);}
  const NO='보기 전용 창입니다. 처리 · 입력은 원래 창에서 합니다 — 「원래 창에서 열기」를 선택하십시오.';
  let at=0;const note=()=>{const e=$('#popAt');if(e&&at){const d=new Date(at);e.textContent='반영 '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(x=>String(x).padStart(2,'0')).join(':');}};
  /* 처리 · 입력 창 · 사용자 전환 · 시연 · 초기화 · 실행 취소는 하지 않음 */
  const a0=U.act;U.act=()=>{U.toast(NO);};U.popA0=a0;
  /* 설명 · 용어 같은 읽기 창은 열고, 입력 칸이 있는 창은 열지 않음 */
  const s0=U.sheet;U.sheet=h=>{if(/<(form|input|textarea|select)\b/i.test(String(h)))U.toast(NO);else s0(h);};U.popS0=s0;
  ['setMe','who','login','loginTour','logout','reset','undo','tourStart','popOpen'].forEach(k=>{ACT[k]=()=>{U.toast(NO);};});
  U.tourBoot=()=>{try{sessionStorage.removeItem('sdr-tour');const u=new URL(location.href);if(u.searchParams.has('tour')){u.searchParams.delete('tour');history.replaceState(null,'',u.toString());}}catch(e){}};   /* 시연 주소로 와도 시작하지 않음 */
  /* v0.20.1(R39-06): 보기 동작만 실행 — 그 밖의 단추(업로드 · 삭제 · 처리)는 상태를 바꾸기 전에(캡처 단계) 막음 */
  const VIEW=new Set(['set','go','sheetX','term','why','introX','popMain','popBack','lang','print','calPrint','calGo','gridCsv','repCsv','glCsv','sampleCsv','masterDl','attView','dsrView','hvPlay','txClear','ccPick','bdOpen','hnOpen','cpCsv']);
  U.POPVIEW=VIEW;
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]');if(!b||VIEW.has(b.dataset.act))return;e.preventDefault();e.stopImmediatePropagation();U.toast(NO);},true);
  /* 그래도 화면 안 처리로 이 창의 상태가 바뀌면 저장본으로 되돌림(공용 저장소에는 쓰지 않았음) */
  const guard=()=>{if(!A.S)return;const snap=JSON.stringify(A.S);setTimeout(()=>{if(A.S&&JSON.stringify(A.S)!==snap){U.reloadS();U.render();U.toast(NO);}},0);};
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-act]'))guard();},true);
  document.addEventListener('submit',guard,true);
  document.addEventListener('change',e=>{const t=e.target;if(t&&t.type==='file'){e.stopImmediatePropagation();try{t.value='';}catch(x){}U.toast(NO);}},true);
  /* 원래 창 저장 알림 → 저장본을 다시 읽어 이 화면만 다시 그림(입력 중이면 1.5초 뒤로) */
  /* v0.20.1(R39-08): 저장본 읽기와 화면 다시 그리기를 따로 셈 — 그린 저장본 표지(shown)가 지금 표지와 다르면(입력 칸에 포커스가 있어 미뤘던 경우 포함) 다시 그림.
     반영 시각은 실제로 다시 그린 때. 포커스가 빠지면 미뤘던 화면을 그림 */
  let rt=0,shown=null,rn=0;const busy=()=>{const f=document.activeElement;return !!(f&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName));};
  /* v0.20.20(R58-04): 저장 알림을 받으면 확정 기록(IndexedDB)을 직접 읽어 그 값으로 — 공용 사본 쓰기가 실패해 사본이 이전 세대에 머물러도 최신 확정본을 표시(읽지 못하면 이전처럼 사본) */
  const reload=()=>{clearTimeout(rt);if(busy()){rt=setTimeout(reload,1500);return;}
    const fin=g=>{if(busy()){rt=setTimeout(reload,1500);return;}if(g&&typeof g==='object'){rn=0;U.sync(g);}else{U.sync();if(g!==null&&rn<5){rn++;rt=setTimeout(reload,1500);}}   /* v0.20.21: 확정 기록을 읽지 못했으면 몇 번 다시 */
      if(U.rev()!==shown){const sy=window.scrollY;U.render();window.scrollTo(0,sy);}};
    let pr=null;try{pr=U.sdb&&U.sdb.get?U.sdb.get():null;}catch(e){pr=null;}if(pr&&pr.then)pr.then(fin,()=>fin(false));else fin(null);};
  if(BC)BC.addEventListener('message',e=>{const d=e.data||{};if(d.t==='saved'){clearTimeout(rt);rt=setTimeout(reload,250);}});
  window.addEventListener('storage',e=>{if(e.key===null||e.key==='sdr-state-v5'){clearTimeout(rt);rt=setTimeout(reload,300);}});
  document.addEventListener('focusout',()=>{setTimeout(()=>{if(!busy()&&A.D&&U.rev()!==shown)reload();},60);});
  /* 원래 창에서 열기 — 원래 창의 답을 받은 뒤에만 「열었습니다」 */
  let ackT=0,ackId='';
  const expire=()=>{if(!ackId)return;const id=ackId;ackId='';try{const w=window.opener;w&&!w.closed&&w.postMessage({sdrpop:'cancel',id},ORG());}catch(x){}U.toast('원래 창에서 열어 주십시오. (원래 창이 응답하지 않았습니다)');};
  window.addEventListener('message',e=>{const d=e.data;if(!d||(d.sdrpop!=='ack'&&d.sdrpop!=='wait')||d.id!==ackId||!orgOk(e.origin)||e.source!==window.opener)return;
    clearTimeout(ackT);
    if(d.sdrpop==='wait'){U.toast('원래 창이 저장하는 중입니다. 저장이 끝나면 원래 창에서 엽니다.');ackT=setTimeout(expire,10000);return;}   /* R41-05: 대기 답 → 기다리는 시간 연장 */
    ackId='';ACKT=Date.now();U.toast(d.ok?'원래 창에서 열었습니다.':'원래 창에서 열 수 없는 화면입니다. 원래 창에서 직접 열어 주십시오.');});
  /* 열기 결과 안내 직후(3초) 원래 창 저장으로 생긴 「불러왔습니다」 안내가 결과를 덮지 않게 */
  let ACKT=0;{const t0=U.toast;U.toast=(m,...x)=>{if(ACKT&&Date.now()-ACKT<3000&&typeof m==='string'&&m.indexOf('저장한 내용을 불러왔습니다')>=0)return;return t0(m,...x);};}
  ACT.popMain=()=>{const w=window.opener;if(!w||w.closed){U.toast('원래 창이 없습니다. Liberaura Revenue 원래 창에서 이 화면을 열어 주십시오.');return;}
    if(ackId){try{w.postMessage({sdrpop:'cancel',id:ackId},ORG());}catch(e){}}   /* R42-04: 기다리던 앞 요청은 취소 */
    ackId=Math.random().toString(36).slice(2,10);try{w.postMessage({sdrpop:'open',p:raw(),id:ackId},ORG());}catch(e){}
    clearTimeout(ackT);ackT=setTimeout(expire,1500);};   /* 시간이 다 되면 원래 창에 취소를 보내 뒤늦게 열지 않게 */
  /* R42-04: 새 창을 닫거나 다른 문서로 떠나면 기다리던 요청을 취소 */
  window.addEventListener('pagehide',()=>{if(!ackId)return;try{const w=window.opener;w&&!w.closed&&w.postMessage({sdrpop:'cancel',id:ackId},ORG());}catch(x){}ackId='';clearTimeout(ackT);});
  ACT.popBack=()=>{const w=window.opener;if(w&&!w.closed){try{w.focus();}catch(e){}}else U.toast('원래 창이 없습니다.');};
  const r0=U.render;U.render=(...a)=>{r0(...a);const r=raw(),b=base(r);   /* 권한에 따른 이동이 끝난 실제 화면 기준 */
    if(POPNO.has(b)&&A.D)$('#pg').innerHTML=`<header class="ph"><h1>${esc(NM(r))}</h1></header><p class="note">이 화면은 입력 · 설정 화면이라 새 창에서는 표시되지 않습니다. 원래 창에서 사용하십시오.</p><p><button type="button" class="btn" data-act="popMain">원래 창에서 열기</button></p>`;
    if(A.D&&U.rev()!==shown){shown=U.rev();at=Date.now();note();}
    const n=$('#popNm');if(n)n.textContent=NM(r);if(A.D){const en=U.lang&&U.lang()==='en';document.title=(en?U.tr(NM(r)):NM(r))+(en?' (new window · view only)':' (새 창 · 보기 전용)')+' — Liberaura Revenue';}
    if(!at){at=Date.now();note();}};
}
})();
