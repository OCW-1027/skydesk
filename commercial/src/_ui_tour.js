/* 처음 쓰는 사람용 안내(4단계). 화면을 막지 않는 떠 있는 카드 + 주황 테두리 */
const TOUR=()=>[
  {pg:null,el:'#grps',t:tL('맨 위 메뉴','Top menu'),d:tL('남색 줄에서 <b>그룹웨어 · 영업 · 운항</b> 같은 묶음을 누르면 바로 아래 흰 줄에 그 묶음의 화면이 표시됩니다. 주황 점과 숫자는 확인할 일이 있다는 뜻입니다.','Select a group such as <b>Groupware, Sales or Operations</b> in the navy bar to see its screens in the white bar below. An orange dot or number means something needs your attention.')},
  {pg:'chart',el:'#chart',t:tL('바차트 — 기재별 운항','Bar chart: flights by aircraft'),d:tL('기재마다 편이 바로 펼쳐집니다. <b>바를 누르면</b> 오른쪽 「선택 상세」에 시각 · 좌석 · 예약이 나오고, 끌면 시각이나 기재를 변경해 볼 수 있습니다(↶ 되돌리기). 기간과 확대는 위 도구 모음에서 변경합니다.','Each aircraft has its own row of flights. <b>Select a bar</b> to see times, seats and bookings under Selection details, or drag it to try another time or aircraft (↶ to undo). Change the period and zoom in the toolbar.')},
  {pg:'entry',el:'#enIn',t:tL('예약 입력','Booking Entry'),d:tL('기간과 공항을 선택한 뒤 편별 칸에 <b>예약 수(또는 예약률)</b>를 입력합니다. 입력하면 바로 저장되고, 바차트 · 대시보드 · 홈에 함께 반영됩니다.','Choose a period and airport, then enter <b>bookings (or the booking rate)</b> for each flight. Entries are saved at once and appear on the bar chart, dashboard and Home.')},
  {pg:'dash',el:'#dsTab',t:tL('영업 대시보드','Sales Dashboard'),d:tL('입력한 예약으로 <b>예약률 · 매출 · 목표 대비 · 전년 대비</b>가 계산됩니다. 「예약 추이」 「노선 수익성」 「보고서」도 여기에 있습니다.','Your bookings are turned into <b>booking rate, revenue, and comparisons with target and last year</b>. Booking trend, route profitability and reports are here too.')},
  {pg:null,el:'#helpBtn',t:tL('모를 때는 도움말','Help for every screen'),d:tL('「도움말」에 지금 보는 화면의 사용법이 그림과 영상으로 있습니다. 글자가 작으면 <b>「설정 → 글자 크기」</b>에서 키울 수 있습니다. 이 안내는 설정에서 다시 볼 수 있습니다.','Help explains the screen you are on with pictures and a video. If the text is small, enlarge it under <b>Settings → Text size</b>. You can replay this tour from Settings.')}];
let TS=null;
function tourOff(){try{return /notour/.test(location.hash)||(navigator.webdriver&&!/tour/.test(location.hash))||localStorage.getItem('sd-notour')==='1';}catch(e){return false;}}
/* 처음 열 때 큰 안내 카드를 바로 띄우지 않고, 왼쪽 아래에 작은 알림 한 줄만(빌드 3.20.0). 누르면 안내 시작, ✕ 또는 3번 보이면 다시 안 뜸 */
function tourMaybe(){if(tourOff()||u().tourDone||(u().tourHint||0)>=3)return;u().tourHint=(u().tourHint||0)+1;dirty();
  let c=$('tourHint');if(!c){c=document.createElement('div');c.id='tourHint';c.className='tourh';c.innerHTML='<button class="tourh-go" id="tourHintGo">'+tL('처음이면 화면 안내 보기 ▶','New here? Take the tour ▶')+'</button><button class="tourh-x" id="tourHintX" aria-label="닫기">✕</button>';document.body.appendChild(c);
    $('tourHintGo').onclick=()=>{c.hidden=true;tourStart();};$('tourHintX').onclick=()=>{c.hidden=true;u().tourDone=1;dirty();};}
  c.hidden=false;setTimeout(()=>{c.hidden=true;},12000);}
function tourStart(){const st=TOUR().filter(s=>!s.pg||canPage(s.pg));if(!st.length)return;TS={i:0,st,back:curPage()};
  let c=$('tourCard');if(!c){c=document.createElement('div');c.id='tourCard';c.className='tourc';c.setAttribute('role','dialog');c.setAttribute('aria-label',tL('처음 안내','First-time tour'));document.body.appendChild(c);
    const r=document.createElement('div');r.id='tourRing';r.className='tourr';document.body.appendChild(r);
    c.addEventListener('click',e=>{const b=e.target.closest('[data-tr]');if(!b)return;const a=b.dataset.tr;
      if(a==='next')tourGo(TS.i+1);else if(a==='prev')tourGo(TS.i-1);else if(a==='fz'){tourEnd(1);go('cfg');setTimeout(()=>{const f=$('segFz');if(f){f.scrollIntoView({block:'center'});f.classList.add('hflash');setTimeout(()=>f.classList.remove('hflash'),1600);}},150);}else tourEnd();});
    window.addEventListener('resize',()=>{if(TS)tourPos();});document.addEventListener('keydown',e=>{if(TS&&e.key==='Escape')tourEnd();},true);}
  c.hidden=false;$('tourRing').hidden=false;tourGo(0);}
function tourGo(i){if(!TS)return;const s=TS.st[i];if(!s){tourEnd();return;}TS.i=i;if(s.pg&&curPage()!==s.pg)go(s.pg);
  const n=TS.st.length,last=i===n-1;
  $('tourCard').innerHTML=`<div class="tch"><span class="tcn">${i+1} / ${n}</span><b>${s.t}</b><button class="tcx" data-tr="end" aria-label="${tL('안내 닫기','Close tour')}">✕</button></div><p>${s.d}</p>
   <div class="tcf"><div class="tcd">${TS.st.map((x,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
   ${i?'<button class="btn sm" data-tr="prev">이전</button>':'<button class="btn sm" data-tr="end">'+tL('건너뛰기','Skip')+'</button>'}
   ${last?'<button class="btn sm" data-tr="fz">'+tL('글자 크기 설정','Text size')+'</button><button class="btn sm pri" data-tr="end">'+tL('시작하기','Start')+'</button>':'<button class="btn sm pri" data-tr="next">다음</button>'}</div>`;
  [120,500,1200].forEach(t=>setTimeout(tourPos,t));}
function tourPos(){if(!TS)return;const s=TS.st[TS.i],el=document.querySelector(s.el),c=$('tourCard'),r=$('tourRing'),W=innerWidth,H=innerHeight;
  if(!el||!el.offsetParent){r.hidden=true;}else{const b=el.getBoundingClientRect(),y0=Math.max(b.top,0),y1=Math.min(b.bottom,H);r.hidden=false;Object.assign(r.style,{left:(b.left-4)+'px',top:(y0-4)+'px',width:(b.width+8)+'px',height:Math.max(24,y1-y0+8)+'px'});}
  if(W<=760){Object.assign(c.style,{left:'8px',right:'8px',top:'auto',bottom:'8px',width:'auto'});return;}
  const cw=Math.min(380,W-24);c.style.width=cw+'px';c.style.right='auto';c.style.bottom='auto';const ch=c.offsetHeight;
  if(!el||r.hidden){c.style.left=(W-cw)/2+'px';c.style.top=(H-ch)/2+'px';return;}
  const b=el.getBoundingClientRect();let top=b.bottom+12;if(top+ch>H-8)top=b.top-ch-12;if(top<8)top=Math.min(H-ch-8,Math.max(8,b.top+16));
  let left=Math.min(Math.max(8,b.left),W-cw-8);if(b.height>H*0.5){left=W-cw-24;top=H-ch-24;}
  c.style.left=left+'px';c.style.top=top+'px';}
function tourEnd(stay){if(!TS)return;const bk=TS.back;TS=null;$('tourCard').hidden=true;$('tourRing').hidden=true;if(!u().tourDone){u().tourDone=1;dirty();}if(!stay&&bk&&curPage()!==bk)go(bk);}
window.tourStart=tourStart;
