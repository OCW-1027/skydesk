/* ── 화면에서 따라 하기(3.181.0) ── 실제 화면 위에 누를 곳을 테두리로 보여 주고, 누르거나 입력하면 다음으로 넘어감.
   단계: [선택자, 행동(c 누르기 · i 입력 · v 보기), 제목, 설명, 표시(f 실제로 저장 · 전송되는 단추, o 없으면 건너뜀), 더하기{r 테두리를 두를 묶음, p 먼저 짚을 것, ok 저장이 끝났는지}] */
const FLW=()=>{const crew=()=>['fc','cc'].includes(window.__job||''),D=id=>`#cwSide [data-v="${id}"]`;return [
 {id:'leave',pg:'rq',g:'rq',acc:'cabincrew',t:tL('휴가 신청하기','Request leave'),s:[
  ['.rqcard[data-id="f_leave"]','c',tL('휴가 신청서 열기','Open the leave form'),tL('양식 목록에서 「휴가 신청서」를 누릅니다. 이미 작성 화면이면 건너뜁니다.','Select the leave request form in the list.'),'o'],
  ['#rqT','i',tL('제목 적기','Enter a title'),tL('문서 목록에 보이는 이름입니다. 예: 연차 신청','This name appears in the document list, for example Annual leave.'),''],
  ['#rqMain .wkpick[data-sel]','c',tL('휴가 종류 선택','Choose the leave type'),tL('연차 · 반차 등 사용할 휴가를 누릅니다.','Select annual leave, half day or another type.'),'',{r:'.wkchips'}],
  ['#rqMain input[type="date"][data-k="from"]','i',tL('시작일 입력','Enter the first day'),tL('쉬기 시작하는 날을 선택한 후 「다음」을 누릅니다.','Choose the first day off, then select Next.'),''],
  ['#rqMain input[type="date"][data-k="to"]','i',tL('종료일 입력','Enter the last day'),tL('마지막 날을 선택하면 쉬는 날을 뺀 사용 일수가 아래에 계산되어 표시됩니다.','Choose the last day. The days used appear below, with days off left out.'),''],
  ['#rqMain textarea[data-k="why"],#rqMain input[data-k="why"]','i',tL('사유 적기','Enter the reason'),tL('결재자가 볼 내용입니다. 짧게 적어도 됩니다.','Your approver will read this. A short note is fine.'),''],
  ['#rqL','v',tL('결재선 확인','Check the approval line'),tL('누구에게 차례로 올라가는지 표시됩니다. 소속에 따라 자동으로 정해집니다.','This shows who will approve, in order. It is set from your department.'),''],
  ['#rqMain [data-rq="go"]','c',tL('상신','Submit'),tL('누르면 결재자에게 전달됩니다.','This sends the request to your approver.'),'f',{ok:()=>!document.querySelector('#rqMain [data-rq="go"]')}]]},
 {id:'approve',pg:'wk',g:'wk',acc:'purser',t:tL('결재 승인하기','Approve a document'),s:[
  ['[data-gw="box"][data-box="apv"]','c',tL('결재 대기 열기','Open documents to approve'),tL('「결재 대기」를 누릅니다. 내 차례인 문서만 모여 있습니다.','Select the box of documents waiting for your approval.'),''],
  ['#gwList [data-gw="doc"]','c',tL('문서 선택','Choose a document'),tL('목록에서 문서를 하나 누르면 내용이 열립니다. 목록이 비어 있으면 지금은 결재할 문서가 없는 것입니다.','Select a document to open it. An empty list means nothing is waiting for you.'),''],
  ['#gwMemo','v',tL('의견 적기','Add a comment'),tL('승인할 때는 비워 두어도 됩니다. 반려할 때는 사유를 반드시 입력해야 합니다.','Optional when approving. A reason is required when returning a document.'),''],
  ['[data-gw="act"][data-v="ok"]','c',tL('승인','Approve'),tL('누르면 다음 결재자에게 넘어가거나 결재가 끝납니다.','This passes the document to the next approver or completes it.'),'f',{ok:()=>!document.querySelector('[data-gw="act"][data-v="ok"]')}]]},
 {id:'chat',pg:'msg',g:'msg',acc:'cabincrew',t:tL('Garrula로 메시지 보내기','Send a message in Garrula'),s:[
  ['.mgci','c',tL('대화방 선택','Choose a conversation'),tL('채널이나 직원을 누릅니다. 「내 메모」는 나만 보므로 연습하기 좋습니다.','Select a channel or a person. My notes is private, so it is a good place to practise.'),'',{p:'[data-act="self"]'}],
  ['#mgIn:not([disabled])','i',tL('내용 쓰기','Write a message'),tL('아래 칸에 적습니다. @를 쓰면 직원을 지정할 수 있습니다.','Type in the box. Use @ to mention someone.'),''],
  ['#mgSend','c',tL('보내기','Send'),tL('누르면 이 대화방에 있는 직원 모두에게 보입니다.','Everyone in this conversation will see it.'),'f',{ok:()=>!($('mgIn')||{}).value}]]},
 {id:'slip',pg:'my',g:'my',acc:'cabincrew',t:tL('급여 명세서 보기','View your payslip'),s:[
  ['[data-my="slip"]','c',tL('명세서 열기','Open a payslip'),tL('볼 달의 「명세서」를 누릅니다. 목록이 없으면 아직 지급된 급여가 없는 것입니다.','Select the month. An empty list means no pay has been issued yet.'),''],
  ['.myslip','v',tL('지급 · 공제 확인','Check pay and deductions'),tL('위에는 지급 항목, 아래에는 공제 항목과 실제로 받는 금액이 표시됩니다. 다 보았으면 ✕를 눌러 닫습니다.','Earnings are at the top, with deductions and net pay below. Close the window when you are done.'),'']]},
 {id:'roster',pg:'crw',g:'crw',acc:'cabincrew',ok:crew,t:tL('내 스케줄 확인하기','Check your roster'),s:[
  [D('my'),'c',tL('내 스케줄 열기','Open My schedule'),tL('「내 스케줄」을 누릅니다.','Select My schedule.'),''],
  ['#cwMain .cwkpis','v',tL('요약 보기','See the summary'),tL('다음 근무 · 확인할 건수 · 최근 28일 비행 시간이 한 줄에 표시됩니다.','See your next duty, items to confirm and flight time in the last 28 days.'),''],
  ['#cwMain .cwduty:not(.past),#cwMain .cwduty','v',tL('근무 읽기','Read a duty'),tL('왼쪽 시각은 출근과 근무 종료입니다. 가운데에 편과 구간, 함께 근무하는 승무원이 표시됩니다.','Report and release times are on the left. Flights and crew are in the middle.'),'o'],
  ['[data-cw="ackall"]','c',tL('스케줄 확인','Confirm your roster'),tL('확정되거나 변경된 근무를 확인했음을 스케줄 담당자에게 알립니다.','This tells the scheduler that you have seen new or changed duties.'),'fo',{ok:()=>!document.querySelector('[data-cw="ackall"]')}]]},
 {id:'swap',pg:'crw',g:'crw',acc:'cabincrew',ok:crew,t:tL('근무 교환 요청하기','Request a duty swap'),s:[
  [D('my'),'c',tL('내 스케줄 열기','Open My schedule'),tL('교환할 근무를 여기에서 선택합니다.','You choose the duty to swap here.'),''],
  ['#cwMain [data-cw="give"]','c',tL('근무 선택','Choose a duty'),tL('변경하고 싶은 근무의 「근무 교환」을 누릅니다. 이미 시작한 근무에는 단추가 없습니다.','Select Swap on the duty. Duties that have started cannot be swapped.'),''],
  ['#cwMain [data-cw="gto"]','c',tL('상대 선택','Choose a colleague'),tL('같은 본부 · 같은 직군만 표시됩니다. 이름으로 찾을 수도 있습니다.','Only crew in the same division and role are listed. You can also search by name.'),'',{r:'.wkchips'}],
  ['#cwMain [data-cw="gth"]','c',tL('교환할 근무 선택','Choose their duty'),tL('상대의 근무를 선택하면 교환, 선택하지 않으면 양도로 처리됩니다.','Select their duty for a swap, or skip to only give yours away.'),'o',{r:'.cwths'}],
  ['#cwGw','i',tL('사유 적기','Enter the reason'),tL('상대와 스케줄 담당자가 함께 봅니다.','Your colleague and the scheduler will see this.'),''],
  ['#cwMain [data-cw="gsend"]','c',tL('요청 보내기','Send the request'),tL('상대가 수락하고 스케줄 담당자가 승인해야 변경됩니다. 승인 전까지는 기존 근무가 유지됩니다.','The swap needs your colleague to accept and the scheduler to approve. Until then nothing changes.'),'f',{ok:()=>!document.querySelector('[data-cw="gsend"]')}]]},
 {id:'bar',pg:'chart',g:'chart',acc:'control',t:tL('바차트에서 편 시각 변경','Change a flight time on the bar chart'),s:[
  ['#chart .bar.leg:not(.clipL):not(.clipR)','c',tL('편 선택','Choose a flight'),tL('바를 하나 누르면 「선택 상세」에 시각 · 좌석 · 예약이 표시됩니다.','Select a bar to see its times, seats and bookings.'),''],
  ['#dw-det .dl','v',tL('상세 확인','Check the details'),tL('출발 · 도착 시각과 점검 결과를 확인합니다.','Check the departure and arrival times and any warnings.'),''],
  ['[data-act="d15"]','c',tL('15분 늦추기','Delay by 15 minutes'),tL('누르면 바가 오른쪽으로 움직입니다. 바를 직접 끌어도 됩니다.','The bar moves to the right. You can also drag the bar.'),''],
  ['#dwTab [data-v="iss"]','c',tL('점검 결과 보기','Open the check results'),tL('시각을 변경해서 연결 시간이나 운항 제한에 해당하는 편이 있으면 여기에 표시됩니다.','Any connection or curfew problem caused by the change is listed here.'),''],
  ['#undo','c',tL('되돌리기','Undo'),tL('연습이므로 방금 변경한 시각을 되돌립니다. 여러 번 누르면 차례로 되돌아갑니다.','Undo the change you just made. Select it again to go further back.'),'']]},
 {id:'book',pg:'entry',g:'entry',acc:'sales',t:tL('예약 입력하기','Enter bookings'),s:[
  ['#enStn','v',tL('공항 선택','Choose an airport'),tL('담당 공항만 보려면 여기에서 선택합니다.','Choose an airport to see only its flights.'),''],
  ['#enQ','v',tL('편명으로 찾기','Find a flight'),tL('편명 일부만 적어도 찾습니다.','Part of a flight number is enough.'),''],
  ['#enUnit','v',tL('입력 단위 선택','Choose the unit'),tL('예약률(%)과 인원(명) 가운데 편한 쪽을 선택합니다.','Choose booking rate (%) or number of passengers.'),''],
  ['#enTbl input[data-k]','i',tL('칸에 입력','Fill in a cell'),tL('날짜와 편이 만나는 칸에 숫자를 적고 Enter를 누릅니다.','Type a number where the flight and date meet, then press Enter.'),'f'],
  ['#enHist','v',tL('변경 이력 보기','See the change history'),tL('마지막으로 선택한 칸을 누가 언제 변경했는지 볼 수 있고, 이전 값으로 되돌릴 수도 있습니다.','See who changed the last selected cell and when. You can also restore an earlier value.'),'']]},
 {id:'month',pg:'crw',g:'crw',acc:'schedule',ok:()=>CW.cfg?cwCan('plan'):!crew(),t:tL('월간 스케줄 편성하기','Build the monthly crew roster'),s:[
  [D('hm'),'c',tL('월간 작업 현황 열기','Open Monthly work status'),tL('「월간 작업 현황」을 누릅니다. 메뉴가 없으면 편성 권한이 없는 계정입니다.','Select Monthly work status. If it is missing, your account cannot plan rosters.'),''],
  ['#cwMain [data-cw="hmmv"][data-v="1"]','c',tL('월 선택','Choose the month'),tL('화살표를 눌러 편성할 월을 선택합니다.','Use the arrows to choose the month to plan.'),''],
  ['#cwMain .cwhsteps','v',tL('진행 단계 확인','See where the month stands'),tL('자동 편성 → 미해결 항목 처리 → 스케줄 확정 → 변경 · 당일 대응 순서로 진행합니다.','Auto-roster, resolve open items, publish, then handle changes.'),''],
  ['#cwMain [data-cw="hmau"]','v',tL('자동 편성','Auto-roster'),tL('누르면 페어링 생성부터 승무원 배정까지 한 번에 진행합니다. 결과는 「작성 중」으로 저장되며 승무원에게는 표시되지 않습니다.','Creates the pairings and assigns crew in one go. The result is a draft that crew cannot see.'),'o'],
  ['#cwMain .cwhlist','v',tL('미해결 항목 처리','Resolve open items'),tL('미배정 인원과 휴가 변동 등 처리할 항목의 건수입니다. 오른쪽 단추를 누르면 처리 화면이 열립니다.','Counts of open positions, leave changes and other items. The buttons on the right open the page to handle them.'),''],
  ['#cwMain [data-cw="hmpub"]','v',tL('스케줄 확정','Publish the roster'),tL('승무원에게 알림이 발송되는 단추입니다. 미해결 항목이 없을 때 표시됩니다.','Crew are notified when you publish. It appears when nothing is left to resolve.'),'o']]},
 {id:'account',pg:'adm',g:'adm',acc:'sysadmin',t:tL('직원 계정 발급하기','Issue an employee account'),s:[
  ['[data-ag="us"]','c',tL('계정 화면 열기','Open accounts'),tL('「계정 발급 · 수정」을 누릅니다.','Select Issue or edit accounts.'),''],
  ['#usLid','i',tL('로그인 ID 적기','Enter the login ID'),tL('회사 규칙에 맞는 ID를 적습니다. 비워 두면 번호가 자동으로 정해집니다.','Enter an ID that follows your company rule. Leave it blank to get a number automatically.'),'o'],
  ['#usNm','i',tL('이름 적기','Enter the name'),tL('조직도와 결재 문서에 표시되는 이름입니다.','This name appears in the directory and on documents.'),''],
  ['#usDpW [data-usd="h"]','c',tL('본부 선택','Choose the division'),tL('본부를 먼저 누르면 아래에 그 본부의 부서가 표시됩니다.','Select a division to see its departments below.'),'o',{r:'.wkchips'}],
  ['#usDpW [data-usd="d"]','c',tL('부서 선택','Choose the department'),tL('부서에 따라 볼 수 있는 메뉴와 결재선이 정해집니다.','The department sets the menus and approval line.'),'o',{r:'.wkchips'}],
  ['#usRole','v',tL('권한 확인','Check the role'),tL('보통 직원은 「입력」으로 둡니다. 「관리자」는 반드시 필요한 사람만 지정합니다.','Most staff only need to enter data. Choose administrator only when it is needed.'),''],
  ['#usSave','c',tL('ID 발급','Issue the ID'),tL('누르면 계정이 만들어지고 임시 비밀번호가 표시됩니다. 해당 직원은 첫 로그인 때 본인의 비밀번호로 변경합니다.','This creates the account and shows a temporary password. The employee changes it at the first sign-in.'),'f',{ok:()=>{const e=$('usIss');return !!e&&!e.hidden;}}]]}
];};
let FL=null;
const flwOk=f=>canPage(f.pg)&&(!f.ok||f.ok()),flwDemo=()=>typeof SD_CO!=='undefined'&&!!SD_CO,
 flwVis=e=>{if(!e||!e.getClientRects().length)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&!e.closest('#help');},
 flwEl=()=>{const s=FL&&FL.f.s[FL.i];if(!s)return null;if(FL.el&&FL.el.isConnected&&FL.el.matches(s[0])&&flwVis(FL.el))return FL.el;const L=[...document.querySelectorAll(s[0])].filter(flwVis),pf=s[5]&&s[5].p&&L.find(e=>e.matches(s[5].p));return FL.el=pf||L.find(e=>{const r=e.getBoundingClientRect();return r.top>=60&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;})||L[0]||null;};
/* 도움말 안 목록: 지금 화면에 해당하는 것(pg) 또는 전체 */
function flwList(pg){const L=FLW().filter(f=>!pg||f.pg===pg),A=L.filter(flwOk),B=flwDemo()?L.filter(f=>!flwOk(f)):[];if(!A.length&&!B.length)return '';
  return `<div class="flwl">${A.map(f=>`<button type="button" class="flwb" data-hg="flw" data-f="${f.id}"><b>${f.t}</b><span>${tL(`${f.s.length}단계`,`${f.s.length} steps`)}</span></button>`).join('')}${B.map(f=>`<div class="flwb off"><b>${f.t}</b><span>${tL(`${f.acc} 계정으로 로그인하면 할 수 있습니다`,`Sign in as ${f.acc} to try this`)}</span></div>`).join('')}</div>`;}
function flwStart(id){const f=FLW().find(x=>x.id===id);if(!f||!flwOk(f))return;if(typeof TS!=='undefined'&&TS)tourEnd(1);flwEnd();if(curPage()!==f.pg)go(f.pg);FL={f,i:0,n:0,miss:0,el:null,back:f.g};
  const c=document.createElement('div');c.id='flwCard';c.className='tourc flwc';c.setAttribute('role','dialog');c.setAttribute('aria-label',tL('화면에서 따라 하기','Follow along'));c.setAttribute('aria-live','polite');document.body.appendChild(c);
  const r=document.createElement('div');r.id='flwRing';r.className='flwr';r.hidden=true;document.body.appendChild(r);
  c.addEventListener('click',e=>{const b=e.target.closest('[data-fl]');if(!b||!FL)return;const k=b.dataset.fl;if(k==='x')flwEnd();else if(k==='nx')flwGo(FL.i+1);else if(k==='pv')flwGo(FL.i-1);else if(k==='pg'){go(FL.f.pg);FL.miss=0;flwDraw();}else if(k==='re')flwGo(0);else if(k==='bk'){const g=FL.back;flwEnd();helpOpen(g);}});
  FL.t=setInterval(flwTick,350);flwGo(0);}
function flwEnd(){if(!FL)return;clearInterval(FL.t);clearTimeout(FL.w);FL=null;['flwCard','flwRing'].forEach(i=>{const e=$(i);if(e)e.remove();});}
function flwGo(i){if(!FL)return;clearTimeout(FL.w);FL.i=Math.max(0,i);FL.miss=0;FL.el=null;FL.has=null;FL.sc=0;FL.wt=0;FL.bad=0;FL.cov=0;flwDraw();flwTick();}
const flwPg=()=>FL.f.pg===curPage();
function flwDraw(){if(!FL)return;const f=FL.f,s=f.s[FL.i],n=f.s.length,c=$('flwCard');
  if(!s){c.innerHTML=`<div class="tch"><b>${tL('마쳤습니다','All done')}</b><button type="button" class="tcx" data-fl="x" aria-label="${tL('닫기','Close')}">✕</button></div><p>${tL(`「${f.t}」를 끝까지 살펴봤습니다. 자세한 설명은 도움말에 있습니다.`,`That is the end of "${f.t}". The guide has more detail.`)}</p><div class="tcf"><button type="button" class="btn sm" data-fl="re">${tL('처음부터 다시','Start over')}</button><button type="button" class="btn sm" data-fl="bk">${tL('도움말 보기','Open the guide')}</button><button type="button" class="btn sm pri" data-fl="x">${tL('닫기','Close')}</button></div>`;return;}
  const fin=s[4].includes('f'),gone=FL.has===false,off=!flwPg(),a=s[1],
   warn=fin&&!gone&&!off?`<p class="flww">${flwDemo()?tL('실제로 저장되는 단계입니다. 이 사이트는 시연용이라 눌러 보셔도 됩니다.','This step really saves. This is a demo site, so you can try it.'):tL('실제로 저장되거나 전송되는 단계입니다. 연습만 하려면 여기에서 「끝내기」를 누르세요.','This step really saves or sends. To practise only, select End here.')}</p>`:'',
   lost0=off?tL('다른 화면으로 옮겼습니다. 이어서 하려면 돌아가세요.','You moved to another screen. Go back to continue.'):gone?tL('이 단계의 단추가 지금 화면에 없습니다. 자료가 없거나 권한이 없을 때 그렇습니다. 앞 단계를 확인하거나 건너뛰세요.','This step is not on the screen now. There may be no data, or your account may not have access. Check the previous step or skip.'):'';let lost=lost0;
  if(FL.cov)lost=tL('다른 창이 앞에 열려 있습니다. 그 창을 닫으면 이어서 할 수 있습니다.','Another window is open in front. Close it to continue.');if(FL.bad)lost=tL('아직 처리되지 않았습니다. 화면에 나온 안내 문구를 확인한 후 다시 누르세요.','This has not been saved yet. Check the message on the screen, then try again.');
  c.innerHTML=`<div class="tch"><span class="tcn">${FL.i+1} / ${n}</span><b>${s[2]}</b><button type="button" class="tcx" data-fl="x" aria-label="${tL('따라 하기 닫기','Close')}">✕</button></div><p>${s[3]}</p>${lost?`<p class="flww">${lost}</p>`:warn}
   <div class="tcf"><button type="button" class="btn sm" data-fl="x">${tL('끝내기','End')}</button><span class="flws"></span>${FL.i?`<button type="button" class="btn sm" data-fl="pv">${tL('이전','Back')}</button>`:''}${off?`<button type="button" class="btn sm pri" data-fl="pg">${tL('돌아가기','Go back')}</button>`:`<button type="button" class="btn sm${a==='c'||gone?'':' pri'}" data-fl="nx">${a==='c'||gone?tL('건너뛰기','Skip'):tL('다음','Next')}</button>`}</div>`;}
/* 0.35초마다 누를 곳을 다시 찾음(화면이 다시 그려져도 테두리가 따라감) */
function flwTick(){if(!FL)return;const s=FL.f.s[FL.i],r=$('flwRing'),c=$('flwCard');if(!c)return;if(!s){r.hidden=true;flwPlace(null);return;}
  if(FL.wt){let y=false;try{y=s[5].ok();}catch(x){}if(y){flwGo(FL.i+1);return;}if(!FL.bad&&Date.now()-FL.wt>5000){FL.bad=1;flwDraw();}}   /* 저장이 끝난 것을 보고 나서 마침 */
  const e=flwPg()?flwEl():null,has=!!e,k=has?1:0;
  if(!flwPg()){if(FL.st!=='off'){FL.st='off';FL.has=null;flwDraw();}}
  else{if(FL.st==='off'){FL.st='';FL.miss=0;flwDraw();}
    if(has){FL.miss=0;if(FL.has!==true){const was=FL.has;FL.has=true;if(was===false)flwDraw();if(!FL.sc){FL.sc=1;const b=e.getBoundingClientRect(),m=innerWidth<=760;if(b.top<70||b.bottom>innerHeight-(m?0:20)||m&&b.bottom>innerHeight*.55)e.scrollIntoView({block:'center',inline:'nearest'});}}}
    else if(!FL.wt&&++FL.miss>=(s[4].includes('o')?5:9)&&FL.has!==false){if(s[4].includes('o')){flwGo(FL.i+1);return;}FL.has=false;flwDraw();}}
  if(!k){r.hidden=true;flwPlace(null);return;}
  if(!FL.wt){const q=e.getBoundingClientRect(),h=document.elementFromPoint(Math.min(Math.max(q.left+q.width/2,1),innerWidth-1),Math.min(Math.max(q.top+q.height/2,1),innerHeight-1)),cv=h&&!e.contains(h)&&!h.contains(e)&&!h.closest('#flwCard')&&q.top>=0&&q.bottom<=innerHeight&&h.closest('[role="dialog"],.dlg,.gdlg,#gdlg,.modal')?1:0;if(cv!==FL.cov){FL.cov=cv;flwDraw();}if(cv){r.hidden=true;flwPlace(null);return;}}
  const b=(s[5]&&s[5].r&&e.closest(s[5].r)||e).getBoundingClientRect(),y0=Math.max(b.top,0),y1=Math.min(b.bottom,innerHeight),x0=Math.max(b.left,2),x1=Math.min(b.right,innerWidth-2);if(y1-y0<4||x1-x0<4){r.hidden=true;flwPlace(null);return;}
  r.hidden=false;Object.assign(r.style,{left:(x0-4)+'px',top:(y0-4)+'px',width:(x1-x0+8)+'px',height:(y1-y0+8)+'px'});flwPlace({x0,y0,x1,y1});}
/* 안내 창은 누를 곳을 가리지 않는 구석에 */
function flwPlace(b){const c=$('flwCard');if(!c)return;const W=innerWidth,H=innerHeight,h=c.offsetHeight,m=W<=760,w=m?W-16:Math.min(360,W-24),bt=document.querySelector('.mtab,.botnav'),bh=m&&flwVis(bt)?bt.offsetHeight:0;
  const P=m?[[8,H-h-8-bh],[8,8]]:[[W-w-20,H-h-20],[W-w-20,96],[20,H-h-20],[20,96]],hit=([x,y])=>b&&x<b.x1+10&&x+w>b.x0-10&&y<b.y1+10&&y+h>b.y0-10?Math.max(1,Math.min(x+w,b.x1)-Math.max(x,b.x0))*Math.max(1,Math.min(y+h,b.y1)-Math.max(y,b.y0)):0;
  let p=P.find(q=>!hit(q))||P.slice().sort((q,z)=>hit(q)-hit(z))[0];if(FL.pos!=null&&P[FL.pos]&&!hit(P[FL.pos]))p=P[FL.pos];FL.pos=P.indexOf(p);
  Object.assign(c.style,{width:w+'px',left:p[0]+'px',top:Math.max(8,p[1])+'px',right:'auto',bottom:'auto'});}
/* 누름 알아채기: 바차트처럼 누르는 순간 다시 그려지는 곳도 있어, 누르기 시작한 자리로 판단 */
const flwHit=e=>{if(!FL||!e.target.closest||e.target.closest('#flwCard'))return false;const s=FL.f.s[FL.i];if(!s||s[1]!=='c')return false;const t=e.target.closest(s[0]);return !!t&&!t.disabled;},
 flwDid=()=>{const i=FL.i,f=FL.f,s=f.s[i];clearTimeout(FL.w);FL.w=setTimeout(()=>{if(!FL||FL.f!==f||FL.i!==i)return;if(s[5]&&s[5].ok){FL.wt=Date.now();if(FL.bad){FL.bad=0;flwDraw();}}else flwGo(i+1);},450);};
document.addEventListener('pointerdown',e=>{if(FL)FL.dn=flwHit(e)?FL.i+1:0;},true);
document.addEventListener('pointerup',()=>{if(FL&&FL.dn===FL.i+1)flwDid();if(FL)FL.dn=0;},true);
document.addEventListener('pointercancel',()=>{if(FL)FL.dn=0;},true);
document.addEventListener('click',e=>{if(flwHit(e))flwDid();},true);
window.addEventListener('resize',()=>{if(FL){FL.pos=null;flwTick();}});
window.__fl={list:FLW,el:()=>flwEl(),start:flwStart,end:flwEnd,st:()=>FL&&{id:FL.f.id,i:FL.i,n:FL.f.s.length,has:FL.has}};

/* ── 3.184.0 시연 순서(가상 항공사 사이트에서만): 도움말 첫 화면 맨 위. 어느 계정으로 무엇을 보여 줄지 차례로 ── */
const DGO=()=>[
 {acc:'control',pg:'chart',f:'bar',t:tL('오늘 운항 상황 보기','See today\'s operation'),d:tL('바차트에서 출발 · 도착 · 지연이 지금 시각에 맞춰 변경되는 것을 보여 줍니다. 앞 편이 늦으면 같은 기재의 다음 편도 늦어집니다.','Show departures, arrivals and delays moving with the clock on the bar chart. A late inbound aircraft delays its next flight.')},
 {acc:'control',pg:'stn',t:tL('지점 현황과 지연 원인 입력','Station status and delay codes'),d:tL('공항을 선택해 편별 실제 시각을 봅니다. 「미입력」으로 나온 편에 지연 코드를 넣거나 실제 출발 시각을 수정하면 다음 편까지 다시 계산됩니다.','Choose an airport to see actual times. Add a delay code where one is missing, or change an actual departure time and the next flights are recalculated.')},
 {acc:'schedule',pg:'crw',v:'ap',t:tL('공항별 승무원 현황','Where every crew member is now'),d:tL('공항별 체류 · 근무 인원과 비행 중인 편의 승무원을 봅니다. 「3시간 후」를 누르면 이후 현황도 조회할 수 있습니다.','See crew at each airport and on every flight in the air. Move three hours ahead to see where they will be.')},
 {acc:'control',pg:'crw',v:'al',t:tL('편이 변경되었을 때 승무원 편성','Crew changes after a flight change'),d:tL('바차트에서 편 시각을 바꾸거나 결항으로 처리한 후 「편성 필요」에서 영향을 받은 근무를 확인합니다. 같은 브라우저에서 이어서 하세요.','Move or cancel a flight on the bar chart, then see the affected duties here. Use the same browser for both steps.')},
 {acc:'schedule',pg:'crw',v:'hm',f:'month',t:tL('다음 달 스케줄 편성','Build next month\'s roster'),d:tL('「자동 편성」을 누르면 한 달 스케줄이 한 번에 편성됩니다. 미배정 인원과 사유도 함께 보여 줍니다.','Auto-roster builds the whole month in one go, and shows any open positions with the reason.')},
 {acc:'cabincrew',pg:'crw',v:'my',f:'roster',t:tL('승무원 휴대폰에서 스케줄 확인','Check the roster on a phone'),d:tL('승무원 계정으로 휴대폰에서 로그인하면 가장 잘 보입니다. 근무 교환 요청도 이 화면에서 합니다.','Best shown by signing in on a phone. Duty swaps are requested on the same screen.')},
 {acc:'cabincrew',pg:'rq',f:'leave',t:tL('휴가 신청','Request leave'),d:tL('신청서를 상신하면 결재선이 자동으로 정해지고 결재자에게 알림이 발송됩니다.','The approval line is set automatically and the approver is notified.')},
 {acc:'purser',pg:'wk',f:'approve',t:tL('휴가 결재','Approve the request'),d:tL('사무장 계정으로 결재 대기 문서를 승인합니다. 승인된 휴가는 승무원 배정에서 자동으로 제외됩니다.','Approve it as the purser. Approved leave is kept out of crew assignment automatically.')},
 {acc:'hr',pg:'hrm',t:tL('인사 · 근태','Employees and attendance'),d:tL('직원 정보와 근태를 봅니다. 확정된 비행 시간이 근태와 수당으로 이어집니다.','Show employee records and attendance. Published flight hours flow into attendance and allowances.')},
 {acc:'sales',pg:'entry',f:'book',t:tL('예약 입력과 영업 화면','Bookings and sales'),d:tL('편별 예약을 입력하고 예약률과 매출이 변경되는 것을 보여 줍니다.','Enter bookings and show how load factor and revenue change.')},
 {acc:'sysadmin',pg:'adm',f:'account',t:tL('계정과 권한','Accounts and access'),d:tL('직원 계정을 발급하고 부서와 직책에 따라 보이는 메뉴가 달라지는 것을 설명합니다.','Issue an account and explain how department and role decide which menus appear.')}];
function dgoHtml(){if(!flwDemo())return '';const me=(typeof GS!=='undefined'&&GS.me)||{},F=Object.fromEntries(FLW().map(f=>[f.id,f]));
  return `<section class="hgcs"><h2>${tL('시연 순서','Demo walkthrough')}</h2><p class="hgno">${tL('고객에게 보여 줄 때 이 차례로 진행하면 편합니다. 지금 로그인한 계정으로 할 수 있는 단계에는 단추가 표시됩니다.','Follow this order when presenting. Steps you can do with your current account show buttons.')}</p><ol class="dgol">${DGO().map(x=>{const mine=canPage(x.pg)&&(x.v==null||x.v==='my'||!['fc','cc'].includes(window.__job||''))&&(me.mk||me.lid===x.acc||x.acc!=='cabincrew'&&x.acc!=='purser'),f=x.f&&F[x.f];
    return `<li><b>${x.t}</b><small>${tL(`${x.acc} 계정`,`Account: ${x.acc}`)}</small><p>${x.d}</p>${mine?`<div><button type="button" class="btn sm pri" data-hg="dgo" data-p="${x.pg}" data-v="${x.v||''}">${tL('화면 열기','Open the screen')}</button>${f&&flwOk(f)?`<button type="button" class="btn sm" data-hg="flw" data-f="${f.id}">${tL('따라 하기','Follow along')}</button>`:''}</div>`:''}</li>`;}).join('')}</ol></section>`;}
function dgoGo(p,v){helpHide();if(p==='crw'&&v){CW.view=v;CW.cand=null;}if(curPage()===p){if(p==='crw')cwLoad();}else go(p);}
