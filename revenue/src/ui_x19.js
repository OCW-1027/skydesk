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
const routeOk=p=>{if(typeof p!=='string'||!/^[a-z][a-z0-9-]{1,15}(\/\d{1,7}(-\d{1,7})?)?$/.test(p)||!A.D)return false;const [b,arg]=p.split('/');
  if(b==='doc')return arg!=null&&/^\d+$/.test(arg)&&+arg<A.D.n&&U.canSee('tx');
  if(b==='dsr'){if(arg==null||!/^\d+-\d+$/.test(arg))return false;const [ag,end]=arg.split('-').map(Number);
    return ag<RV.AG.length&&Number.isInteger(end)&&RV.dnum(RV.dstr(end))===end&&end>A.D.T-800&&end<=A.D.T+60&&U.canSee('dsr-stat');}
  return arg==null&&U.canSee(b);};
U.popRouteOk=routeOk;

if(!POP){
  /* ── 원래 창 ── */
  const POPW={};
  ACT.popOpen=()=>{const r=raw(),b=base(r);if(POPNO.has(b)){U.toast('이 화면은 입력 · 설정 화면이라 새 창으로 나누지 않습니다. 이 창에서 쓰십시오.');return;}
    const q=new URLSearchParams(location.search);q.set('pop',b);const url=location.pathname+'?'+q.toString()+'#/'+r,nm='sdrpop_'+r.replace(/[^a-z0-9]/gi,'_');
    let w=POPW[nm];if(w&&!w.closed){try{w.focus();}catch(e){}return;}   /* 이미 열린 창은 다시 띄우지 않고 앞으로만 */
    const feat='popup=yes,width='+Math.min(1400,screen.availWidth||1400)+',height='+Math.min(900,screen.availHeight||900);
    w=window.open('',nm,feat);if(!w){U.toast('브라우저가 새 창을 막았습니다. 주소창의 팝업 차단 표시를 눌러 이 사이트를 허용한 뒤 다시 누르십시오.');return;}
    let blank=true;try{blank=!w.location.href||w.location.href==='about:blank';}catch(e){blank=false;}
    if(blank)w.location.href=url;POPW[nm]=w;try{w.focus();}catch(e){}};
  U.popSaved=()=>{try{if(BC)BC.postMessage({t:'saved'});}catch(e){}};
  /* 새 창의 「원래 창에서 열기」 — 같은 출처, 열 수 있는 화면만. 답(ack)을 보냄 */
  window.addEventListener('message',e=>{const d=e.data;if(!d||d.sdrpop!=='open'||!orgOk(e.origin))return;
    const ok=routeOk(d.p);if(ok){U.sync();if(!$('#sheet').hidden)U.sheetX();U.go(d.p);try{window.focus();}catch(x){}}
    try{e.source&&e.source.postMessage({sdrpop:'ack',id:d.id,ok},ORG());}catch(x){}});
  const btnSync=()=>{const b=$('#popBtn');if(!b)return;const r=raw(),no=POPNO.has(base(r));b.disabled=no;
    b.title=no?'입력 · 설정 화면은 새 창으로 나누지 않습니다':'지금 화면을 새 창으로 — 다른 모니터로 옮겨 함께 볼 수 있습니다(보기 전용)';};
  const r0=U.render;U.render=(...a)=>{r0(...a);btnSync();};
}else{
  /* ── 보기 전용 창 ── */
  document.body.classList.add('popwin');try{sessionStorage.removeItem('sdr-tour');}catch(e){}   /* 원래 창에서 이어받은 시연 상태는 쓰지 않음 */
  const bar=document.createElement('div');bar.className='popbar';bar.id='popbar';
  bar.innerHTML='<b id="popNm"></b><span class="poptag">보기 전용 창</span><button type="button" class="btn sm" data-act="popMain">원래 창에서 열기</button><button type="button" class="btn sm q" data-act="popBack">원래 창으로</button><span class="popat" id="popAt"></span>';
  document.body.insertBefore(bar,document.body.firstChild);
  const NO='보기 전용 창입니다. 처리 · 입력은 원래 창에서 합니다 — 「원래 창에서 열기」를 누르십시오.';
  let at=0;const note=()=>{const e=$('#popAt');if(e&&at){const d=new Date(at);e.textContent='반영 '+[d.getHours(),d.getMinutes(),d.getSeconds()].map(x=>String(x).padStart(2,'0')).join(':');}};
  /* 처리 · 입력 창 · 사용자 전환 · 시연 · 초기화 · 실행 취소는 하지 않음 */
  const a0=U.act;U.act=()=>{U.toast(NO);};U.popA0=a0;
  const s0=U.sheet;U.sheet=()=>{U.toast(NO);};U.popS0=s0;
  ['setMe','who','reset','undo','tourStart','popOpen'].forEach(k=>{ACT[k]=()=>{U.toast(NO);};});
  /* 그래도 화면 안 처리로 이 창의 상태가 바뀌면 저장본으로 되돌림(공용 저장소에는 쓰지 않았음) */
  const guard=()=>{if(!A.S)return;const snap=JSON.stringify(A.S);setTimeout(()=>{if(A.S&&JSON.stringify(A.S)!==snap){U.reloadS();U.render();U.toast(NO);}},0);};
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-act]'))guard();},true);
  document.addEventListener('submit',guard,true);
  document.addEventListener('change',e=>{const t=e.target;if(t&&t.type==='file'){e.stopImmediatePropagation();try{t.value='';}catch(x){}U.toast(NO);}},true);
  /* 원래 창 저장 알림 → 저장본을 다시 읽어 이 화면만 다시 그림(입력 중이면 1.5초 뒤로) */
  let rt=0;const reload=()=>{const f=document.activeElement;if(f&&/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)){clearTimeout(rt);rt=setTimeout(reload,1500);return;}
    const sy=window.scrollY;if(U.sync()){U.render();window.scrollTo(0,sy);}at=Date.now();note();};
  if(BC)BC.addEventListener('message',e=>{const d=e.data||{};if(d.t==='saved'){clearTimeout(rt);rt=setTimeout(reload,250);}});
  window.addEventListener('storage',e=>{if(e.key===null||e.key==='sdr-state-v5'){at=Date.now();setTimeout(note,0);}});
  /* 원래 창에서 열기 — 원래 창의 답을 받은 뒤에만 「열었습니다」 */
  let ackT=0,ackId='';
  window.addEventListener('message',e=>{const d=e.data;if(!d||d.sdrpop!=='ack'||d.id!==ackId||!orgOk(e.origin)||e.source!==window.opener)return;
    clearTimeout(ackT);ackId='';U.toast(d.ok?'원래 창에서 열었습니다.':'원래 창에서 열 수 없는 화면입니다. 원래 창에서 직접 열어 주십시오.');});
  ACT.popMain=()=>{const w=window.opener;if(!w||w.closed){U.toast('원래 창이 없습니다. SkyDesk Revenue 원래 창에서 이 화면을 열어 주십시오.');return;}
    ackId=Math.random().toString(36).slice(2,10);try{w.postMessage({sdrpop:'open',p:raw(),id:ackId},ORG());}catch(e){}
    clearTimeout(ackT);ackT=setTimeout(()=>{if(ackId){ackId='';U.toast('원래 창에서 열어 주십시오. (원래 창이 응답하지 않았습니다)');}},1500);};
  ACT.popBack=()=>{const w=window.opener;if(w&&!w.closed){try{w.focus();}catch(e){}}else U.toast('원래 창이 없습니다.');};
  const r0=U.render;U.render=(...a)=>{const r=raw(),b=base(r);
    if(POPNO.has(b)&&A.D){r0(...a);$('#pg').innerHTML=`<header class="ph"><h1>${esc(NM(r))}</h1></header><p class="note">이 화면은 입력 · 설정 화면이라 새 창에서는 보이지 않습니다. 원래 창에서 쓰십시오.</p><p><button type="button" class="btn" data-act="popMain">원래 창에서 열기</button></p>`;}
    else r0(...a);
    const n=$('#popNm');if(n)n.textContent=NM(r);if(A.D){const en=U.lang&&U.lang()==='en';document.title=(en?U.tr(NM(r)):NM(r))+(en?' (new window · view only)':' (새 창 · 보기 전용)')+' — SkyDesk Revenue';}
    if(!at){at=Date.now();note();}};
}
})();
