/* Liberaura Revenue v0.24.0 — 시연용 로그인 화면: 시연 계정을 누르면 그 역할로 시작. 비밀번호 확인 · 서버 저장 없음(문을 잠그는 기능이 아님)
   표시 여부는 body.html의 첫 스크립트가 정하고, 여기서는 내용과 들어가기 · 로그아웃을 맡음. 들어간 날짜만 이 브라우저에 저장(sdr-login) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,A=U.A,ACT=U.ACT,$=s=>document.querySelector(s),esc=U.esc||(x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));
if(window.RVPOP&&window.RVPOP.on)return;
const box=$('#login'),KEY='sdr-login',H=document.documentElement,day=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};
const LIST=[['u1','전체 업무 · 결재 · 월 마감'],['u2','심사 적발 · ADM'],['u3','입금 대조 · BSP · 지불 거절'],['u4','전표 · 마감 자료'],['w5','판매 보고 작성'],['m5','판매 보고 결재'],['u9','운임 기안 · 승인 번호'],['u7','계정 · 권한 관리']];
const REST=['header.top','#mnav','#pg','footer.foot'];let ready=false;
const on=()=>!box.hidden;
const draw=()=>{const en=RV.LANG==='en',dis=ready?'':' disabled';
  $('#lgC').innerHTML=`<div class="lg-g" data-noi18n><button type="button" data-lg="ko" class="${en?'':'on'}">한국어</button><button type="button" data-lg="en" class="${en?'on':''}">English</button></div>
    <h1 id="lgT">시연 계정 선택</h1><p>${ready?'계정을 선택하면 그 역할로 시작합니다. 역할에 따라 메뉴와 처리 범위가 다릅니다.':'가상 자료를 준비하고 있습니다. 잠시 기다려 주십시오.'}</p>
    <div class="lg-u">${LIST.map(([id,w])=>{const u=ready?U.USERS[id]:null;return ready&&!u?'':`<button type="button" data-act="login" data-id="${id}"${ready&&u.st==='on'?'':' disabled'}><b>${u?esc(u.nm):'—'}</b><span>${u?`<i style="font-style:normal">${esc(u.dept)}</i> · <i style="font-style:normal">${esc(u.title)}</i>`:'&nbsp;'}</span><small>${w}</small></button>`;}).join('')}</div>
    <button type="button" class="lg-b" id="lgGo" data-act="login"${dis}>바로 시작</button>
    <button type="button" class="lg-b g" data-act="loginTour"${dis}>시연 경로 따라가기</button>
    <p class="lg-f">비밀번호 없이 여는 시연용 화면입니다. 자료는 모두 가상이며, 처리 내용은 이 브라우저에만 저장됩니다. <span data-noi18n>© ac-note.com</span></p>`;};
const lock=v=>{H.classList.toggle('lgon',v);REST.forEach(s=>{const e=$(s);if(e)e.inert=v;});};
const open=()=>{box.hidden=false;lock(true);draw();const f=$('#lgGo');if(f&&ready)f.focus({preventScroll:true});box.scrollTop=0;};
const close=()=>{box.hidden=true;lock(false);try{localStorage.setItem(KEY,day());}catch(e){}
  try{const u=new URL(location.href);if(u.searchParams.get('login')==='1'){u.searchParams.delete('login');history.replaceState(null,'',u.toString());}}catch(e){}window.scrollTo(0,0);U.fitNav();const m=$('#pg');if(m)m.focus({preventScroll:true});};
U.loginOn=on;
/* id가 없으면(바로 시작) 지금 사용자 그대로 — 주소에 적힌 화면이 있으면 그 화면으로 */
ACT.login=d=>{if(!ready)return;const id=d&&d.id,want=location.hash;close();if(!id||id===A.S.me){U.render();return;}const t0=U.toast;U.toast=(m,...x)=>{if(!/전환했습니다\.$/.test(m))t0(m,...x);};try{ACT.setMe({id});}finally{U.toast=t0;}if(/^#\/[a-z]/.test(want)&&want!=='#/dash'&&U.canSee(want.slice(2).split('/')[0]))location.hash=want;};
ACT.loginTour=()=>{if(!ready)return;close();ACT.tourStart();};
ACT.logout=()=>{if(U.tourOn&&U.tourOn())U.tourStop();if(!$('#sheet').hidden)U.sheetX();try{localStorage.removeItem(KEY);}catch(e){}open();};
box.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lg]');if(b&&b.dataset.lg!==(RV.LANG==='en'?'en':'ko')){try{const u=new URL(location.href);u.searchParams.set('login','1');history.replaceState(null,'',u.toString());}catch(e){}ACT.lang({});}});   /* 언어를 바꿔도 로그인 화면에 머묾 */
/* 자료 준비가 끝나 첫 화면이 그려진 뒤 단추를 켬 */
const r0=U.render;U.render=(...a)=>{const r=r0(...a);if(!ready&&A.D&&A.S){ready=true;if(on())draw();}return r;};
if(on()){lock(true);draw();}
})();
