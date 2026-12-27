/* SkyDesk Revenue — 시연 경로(v0.11.0, v0.11.1 보강): 「지점 판매 보고 → 입금 확정」 한 흐름을 차례로 보여 준다.
   영업 면담에서 시범 운영 범위(지점 · GSA 판매 보고 ↔ 입금 대조)만 짚어 보이기 위한 안내. 계산 · 처리 내용은 바꾸지 않고,
   단계마다 그 단계의 사용자로 전환하고 화면을 연다. 끝내면 시작할 때의 사용자로 돌아간다.
   들어가는 곳: 대시보드 상단 「시연 경로」 단추, 주소의 ?tour=dsr
   v0.11.1(GPT 15차): 저장 전 다른 탭의 최신 상태를 불러옴(R15-01) · 시작 전 실행 취소를 시작 사용자에게 보존(R15-02) ·
   직접 사용자 전환 · 데모 초기화 시 시연 종료, 새로 고침 · 주소 재진입 시 사용자 · 화면 · 단계를 함께 복원(R15-03) ·
   진행 중 다시 시작해도 처음 복귀 사용자 유지(R15-04) · 잠금 · 사용 중지 · 화면 권한 없음 단계는 열지 않고 건너뛰기 안내(R15-05)
   v0.11.2(GPT 16차): 화면 권한은 사용자를 바꾸기 전에 대상 사용자 · 최신 메뉴 설정으로 확인(R15-05 보완) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,AGS}=RV,{$,esc,A,ACT}=U;
const unit=()=>{const l=AGS.BRL;return l.find(ag=>AG[ag].id==='BR-NRT')??l[0];};
/* [사용자, 화면, 제목, 설명] — 사용자 'w'·'m'은 지점의 판매 담당 · 지점장, 그 밖은 본사 사용자 */
const STEPS=()=>{const g=unit(),nm=AG[g].nm;return [
  ['w'+g,'dsr-my',`${nm} 판매 담당 — 판매 보고 작성`,'영업일마다 현금 · 계좌이체 수납분의 실사액과 입금액을 입력하고 통장 사본을 첨부해 결재를 상신합니다. 판매 · 환불 건수와 금액은 예약 시스템 자료에서 채워지고, 카드 결제분은 입력하지 않습니다.'],
  ['m'+g,'dsr-apv',`${nm} 지점장 — 결재`,'판매 담당이 상신한 보고를 결재하거나 사유를 기재해 반려합니다. 작성자는 자기 보고를 결재할 수 없습니다.'],
  ['u1','dsr-stat','본사 수입관리 — 진행 현황','모든 판매 부서의 영업일별 보고가 어느 단계에 있는지 한 표로 표시합니다. 입금 기한이 지난 미작성 건은 제출을 요청합니다.'],
  ['u1','dsr-chk','본사 수입관리 — 접수 · 검증','시스템 현금 순수납액 · 실사액 · 입금액 · 은행 입금액을 자동으로 대조합니다. 모두 일치하고 통장 사본이 있는 보고는 일괄 승인하고, 불일치 건만 열어 확인합니다.'],
  ['u1','dsr-diff','본사 수입관리 — 과부족 · 입금 미확정','승인할 때 발생한 현금 과부족은 사유를 정해 변상 입금을 요청하거나 손익으로 처리합니다. 처리하기 전까지 목록에 남습니다.'],
  ['u1','dsr-bank','본사 수입관리 — 은행 입금 내역','판매 부서 수납 계좌의 입금 내역과 보고의 대조 상태입니다. 보고와 금액 · 날짜가 다른 입금을 찾습니다.'],
  ['u1','st-rec','정산 — 입금 대조','카드사 · BSP · 제휴 판매사 · 총판(GSA)이 보내야 할 금액과 실제 입금을 대조합니다. 일치 건은 자동으로 정리하고 부족 · 초과 · 미입금만 표시합니다.'],
  ['u1','ac-ver','회계 — 장부 검증','확정한 입금은 같은 장부에 반영되므로, 매출채권 · 선수금 등의 잔액이 명세와 일치하는지 매일 다시 검증합니다. 이것으로 시연을 마칩니다.']];};
let T=null;      // {i, from, v0, bl} — v0: 시작할 때 처리 번호, bl: 이 단계를 열 수 없는 이유 {k, u}
let UNDO=null,FP=null;   // 시작 전 실행 취소(시작 사용자 것)와 그때의 업무 상태 지문 — 이 탭 메모리에만
const fp=()=>{const o=Object.assign({},A.S);delete o.me;delete o.cfg;delete o._g;return JSON.stringify(o);};   // 사용자 · 설정(접속 기록 · 계정 상태) · 저장 세대 표시(_g, v0.20.8) 밖의 업무 상태
const SK='sdr-tour';
const keep=()=>{try{T?sessionStorage.setItem(SK,JSON.stringify({i:T.i,from:T.from,v0:T.v0})):sessionStorage.removeItem(SK);}catch(e){}};
const on=id=>!!(U.USERS[id]&&U.USERS[id].st==='on');
/* 사람 표시는 이름 · 부서 · 직함을 따로 그려 영어판에서 각각 옮김 */
const who=id=>{const u=U.USERS[id];return u?`<b>${esc(u.nm)}</b> <span class="sm">(<span>${esc(u.dept)}</span> · <span>${esc(u.title)}</span>)</span>`:`<b>${esc(id)}</b>`;};
const BL={none:'이 단계의 계정이 없어 열 수 없습니다.',lock:'계정이 잠금 상태라 이 단계를 열 수 없습니다.',off:'계정이 사용 중지 상태라 이 단계를 열 수 없습니다.',perm:'계정에 이 화면의 권한이 없어 열 수 없습니다.'};
/* 현재 사용자 · 접속 기록만 바꿔 저장 — 반드시 다른 탭의 최신 저장분을 먼저 불러온 뒤(R15-01). 사용자가 실제로 바뀔 때만 실행 취소를 비움(R15-02) */
const setUser=id=>{U.sync();if(A.S.me===id)return true;if(!on(id))return false;
  if(U.dsrPark)U.dsrPark();U.meGen++;A.S.me=id;A.dsrEdit=null;A.undo=null;{const a=A.S.cfg.acc;a.push({t:Date.now(),u:id});if(a.length>200)a.shift();}U.saveS();return true;};
const bar=()=>{let b=$('#tour');if(!T){if(b)b.remove();document.body.classList.remove('touring');return;}
  const st=STEPS(),s=st[T.i],n=st.length;
  if(!b){b=document.createElement('div');b.id='tour';b.setAttribute('role','region');b.setAttribute('aria-label','시연 경로');document.body.appendChild(b);}
  document.body.classList.add('touring');
  const off=!T.bl&&(A.S.me!==s[0]||location.hash!=='#/'+s[1]);   // 사용자가 다른 화면 · 사용자로 옮긴 경우
  const msg=T.bl?`<p class="tour-x" role="alert">${T.bl.k==='none'?'':who(T.bl.u)+' — '}<span>${BL[T.bl.k]}</span> <span>건너뛰거나 시연을 마칩니다.</span></p>`:off?'<p class="tour-x">현재 화면이 이 단계와 다릅니다.</p>':`<p>${esc(s[3])}</p>`;
  const nxt=T.i<n-1?`<button type="button" class="btn sm" data-act="tourGo" data-d="1">${T.bl?'건너뛰기':'다음'}</button>`:'<button type="button" class="btn sm" data-act="tourEnd">시연 마치기</button>';
  b.innerHTML=`<div class="tour-in"><div class="tour-t"><span class="tour-n">시연 ${T.i+1} / ${n}</span><b>${esc(s[2])}</b></div>${msg}
    <div class="tour-b"><button type="button" class="btn g sm" data-act="tourGo" data-d="-1"${T.i?'':' disabled'}>이전</button>${off?'<button type="button" class="btn g sm" data-act="tourGo" data-d="0">이 단계 다시 열기</button>':''}${nxt}<button type="button" class="btn q sm" data-act="tourEnd">닫기</button></div></div>`;};
U.tourBar=bar;
/* 단계 열기: 계정 상태와 화면 권한을 먼저 확인하고, 열 수 없으면 사용자 · 화면을 바꾸지 않고 이유를 표시(R15-05) */
const show=()=>{const s=STEPS()[T.i];U.sync();if(!$('#sheet').hidden)U.sheetX();T.bl=null;   /* v0.11.9(23차 R23-02): 단계 이동 때 열린 입력 창 닫기 */
  
  const u=U.USERS[s[0]];
  if(!u)T.bl={k:'none',u:s[0]};
  else if(u.st!=='on')T.bl={k:u.st==='lock'?'lock':'off',u:s[0]};
  else if(!U.canSeeAs(s[0],s[1]))T.bl={k:'perm',u:s[0]};   // 전환 전에 확인 — 열 수 없으면 사용자 · 화면 · 접속 기록 그대로(v0.11.2)
  else setUser(s[0]);
  keep();if(!T.bl){U.go(s[1]);window.scrollTo(0,0);}else U.render();bar();};
/* 시작: 진행 중이면 처음 단계로만 돌리고 처음 복귀 사용자 · 실행 취소는 유지(R15-04) */
const begin=()=>{if(T){T.i=0;}else{T={i:0,from:A.S.me,v0:A.S.v,bl:null};UNDO=A.undo;FP=UNDO?fp():null;}};
ACT.tourStart=()=>{U.sync();begin();show();};
ACT.tourGo=d=>{if(!T)return;const n=STEPS().length;T.i=Math.max(0,Math.min(n-1,T.i+(+d.d||0)));show();};
/* 마치기: 시작 사용자가 사용 중이면 그 사용자로, 아니면 현재 사용자, 그것도 아니면 사용 중인 첫 사용자로(R15-05).
   시연 동안 이 탭 · 다른 탭 모두 처리가 없었고(처리 번호 · 업무 상태 그대로) 시작 사용자로 돌아왔으면 시작 전 실행 취소를 되살림(R15-02) */
ACT.tourEnd=()=>{if(!T)return;U.sync();const from=T.from,v0=T.v0;T=null;keep();bar();
  const to=on(from)?from:on(A.S.me)?A.S.me:(U.HQU.find(on)||Object.keys(U.USERS).find(on));
  if(to&&A.S.me!==to)setUser(to);
  if(A.S.me===from&&A.S.v===v0&&UNDO&&FP===fp())A.undo=UNDO;UNDO=FP=null;
  U.go(U.lv('home')>=1?'dash':'help');
  U.toast(A.S.me===from?'시연 경로를 마쳤습니다.':'시연 경로를 마쳤습니다. 시작할 때의 계정을 사용할 수 없어 사용 중인 다른 계정으로 전환했습니다.');};
/* 사용자 직접 전환 · 데모 초기화 때: 사용자 · 화면은 그대로 두고 시연만 끝냄(R15-03) */
U.tourStop=()=>{if(!T)return;T=null;UNDO=FP=null;keep();bar();};
U.tourOn=()=>!!T;
window.addEventListener('hashchange',()=>{if(T)setTimeout(bar,0);});
/* 부팅: 주소의 ?tour=dsr은 처음 단계부터(진행 중이면 복귀 사용자 유지), 없으면 새로 고침 전 진행 단계를 사용자 · 화면까지 복원(R15-03).
   주소의 tour는 지워 새로 고침 때 다시 처음으로 돌아가지 않게 함 */
U.tourBoot=()=>{let q=null;try{const u=new URL(location.href);q=u.searchParams.get('tour');if(q!=null){u.searchParams.delete('tour');history.replaceState(null,'',u.toString());}}catch(e){}
  try{const v=JSON.parse(sessionStorage.getItem(SK)||'null');if(v&&Number.isInteger(v.i)&&v.i>=0&&v.i<STEPS().length&&typeof v.from==='string')T={i:v.i,from:v.from,v0:+v.v0||0,bl:null};}catch(e){}
  if(q==='dsr')begin();
  if(T)show();};
})();
