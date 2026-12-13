/* ══════════ E-HR · 근태(3.46.1) — 서버 wk/leave · wk/duties · wk/month ══════════
   내 연차(발생 · 사용 · 예정 · 잔여, 입사일 기준 연차 연도) · 달력(근무 · 휴가 · 교대 · 대기) · 신청(휴가 · 연장/휴일 · 재택/외근 · 정정 · 휴가 취소 = 결재 양식으로) ·
   마감된 달의 집계. 신청은 결재가 끝나면 근태에 자동 반영(휴가) — 화면은 서버 값을 보여 주기만 함 */
const AT={ym:'',lv:null,du:null,mo:null,seq:0};
const AT_K={flt:'비행',dh:'편승',gnd:'지상 근무',trn:'교육',asb:'공항 대기',hsb:'자택 대기',off:'휴무',lv:'휴가',sh:'교대'},AT_FORMS=[['f_leave','휴가 신청'],['f_ot','연장 · 휴일 근무'],['f_remote','재택 · 외근'],['f_attfix','근태 정정'],['f_lvc','휴가 취소']];
const atYm=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
async function atOpen(){const el=$('atMain');if(!el)return;if(!GS.on){el.innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-at="login">${tx('gw.loginBtn')}</button></div>`;return;}
  if(!AT.ym)AT.ym=atYm(new Date());const k=++AT.seq,[y,m]=AT.ym.split('-').map(Number),from=new Date(y,m-1,1).getTime(),to=new Date(y,m,1).getTime();el.innerHTML=AT.lv?el.innerHTML:`<div class="gwempty">${tx('gw.load')}</div>`;
  const [lv,du,mo]=await Promise.all([gApi('GET','wk/leave'),gApi('GET',`wk/duties?from=${from}&to=${to}&uid=${gE((GS.me||{}).id||'')}`),gApi('GET','wk/month?ym='+AT.ym)]);if(k!==AT.seq)return;
  AT.lv=lv.ok?lv:{none:1};AT.du=du.ok?(du.rows||[]).filter(r=>r.st!=='cancel'):[];AT.mo=mo.ok?mo:null;AT.from=from;AT.to=to;atDraw();}
function atCal(){const [y,m]=AT.ym.split('-').map(Number),first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),lead=first.getDay(),td=new Date();td.setHours(0,0,0,0);const cells=[];
  for(let i=0;i<lead;i++)cells.push('<div class="atd x"></div>');
  for(let d=1;d<=days;d++){const s=new Date(y,m-1,d).getTime(),e=s+864e5,L=AT.du.filter(r=>r.s<e&&r.e>s),dow=(lead+d-1)%7;
    cells.push(`<div class="atd${s===td.getTime()?' today':''}${dow===0?' sun':dow===6?' sat':''}"><b>${d}</b>${L.slice(0,3).map(r=>`<span class="atc k-${esc(r.kind)}" title="${esc(AT_K[r.kind]||r.kind)}${r.note?' · '+esc(r.note):''}">${esc(r.kind==='lv'?(r.note||'휴가'):AT_K[r.kind]||r.kind)}</span>`).join('')}${L.length>3?`<small>+${L.length-3}</small>`:''}</div>`);}
  return `<div class="atcal"><div class="atw">${['일','월','화','수','목','금','토'].map(x=>`<span>${x}</span>`).join('')}</div><div class="atg">${cells.join('')}</div></div>`;}
function atList(){const L=AT.du.slice().sort((a,b)=>a.s-b.s);if(!L.length)return '<p class="msg">이번 달 근태 기록이 없습니다.</p>';const z=n=>String(n).padStart(2,'0'),f=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}(${['일','월','화','수','목','금','토'][d.getDay()]})`;};
  return `<ul class="atlist">${L.map(r=>`<li><span class="atc k-${esc(r.kind)}">${esc(AT_K[r.kind]||r.kind)}</span><b>${f(r.s)}${r.e-r.s>864e5?' ~ '+f(r.e-1):''}</b><small>${r.kind==='lv'?esc(r.note||'')+(r.days?` · ${r.days}일`:''):`${z(new Date(r.s).getHours())}:${z(new Date(r.s).getMinutes())} ~ ${z(new Date(r.e).getHours())}:${z(new Date(r.e).getMinutes())}`}</small></li>`).join('')}</ul>`;}
function atDraw(){const el=$('atMain'),V=AT.lv||{},mo=AT.mo,me=(GS.me||{}).id,my=mo&&mo.rows?mo.rows.find(r=>r.uid===me):null,h=n=>(Math.round((+n||0)/6)/10).toLocaleString('ko-KR')+'시간',hm=n=>(Math.round((+n||0)/360000)/10).toLocaleString('ko-KR')+'시간';   // 근무(duty)는 밀리초, 연장 · 야간 · 휴일은 분
  const pct=V.grant?Math.min(100,Math.round((V.used+V.plan)/V.grant*100)):0,up=V.grant?Math.min(100,Math.round(V.used/V.grant*100)):0;
  el.innerHTML=`<div class="atlay"><section class="atlv">${V.none?'<h4>연차</h4><p class="msg">인사 카드에 입사일이 없어 연차를 계산할 수 없습니다. 인사 담당자에게 문의해 주십시오.</p>':`<h4>연차 <small class="msg">${esc(V.from)} ~ ${esc(V.to)} · 근속 ${V.yrs}년 ${V.mon%12}개월</small></h4>
      <div class="atnums"><div><small>발생</small><b>${V.grant}</b></div><div><small>사용</small><b>${V.used}</b></div><div><small>예정</small><b>${V.plan}</b></div><div class="left"><small>잔여</small><b>${V.left}</b></div></div>
      <div class="atbar" role="img" aria-label="사용 ${V.used}일, 예정 ${V.plan}일, 잔여 ${V.left}일"><i class="u" style="width:${up}%"></i><i class="p" style="width:${pct-up}%"></i></div>
      <p class="msg">연차 · 반차만 차감합니다(경조 휴가 · 병가 제외). 1년 미만은 다 채운 달마다 1일, 1년 이상은 15일에 3년차부터 2년마다 1일씩 더합니다(최대 25일).</p>`}
      <div class="atreq"><h4>신청</h4><div class="atfb">${AT_FORMS.map(([id,nm])=>`<button class="btn${id==='f_leave'?' pri':''}" data-at="form" data-id="${id}">${nm}</button>`).join('')}</div><small class="msg">결재가 끝나면 근태에 반영됩니다.</small></div></section>
    <section class="atmon"><div class="atmh"><button class="btn sm" data-at="mv" data-v="-1" aria-label="이전 달">◀</button><h4>${AT.ym.replace('-','년 ')}월</h4><button class="btn sm" data-at="mv" data-v="1" aria-label="다음 달">▶</button><button class="btn sm" data-at="now">이번 달</button></div>
      ${atCal()}<div class="atmob">${atList()}</div>
      <div class="atsum">${mo&&mo.closed&&my?`<h4>월 집계 <small class="msg">마감됨</small></h4><div class="atnums sm"><div><small>근무</small><b>${hm(my.duty)}</b></div><div><small>연장</small><b>${h(my.ot)}</b></div><div><small>야간</small><b>${h(my.night)}</b></div><div><small>휴일</small><b>${h(my.hol)}</b></div><div><small>휴가</small><b>${my.lv||0}일</b></div></div>`:`<p class="msg">${mo&&mo.closed?'이 달 집계에 내 기록이 없습니다.':'이 달은 아직 마감 전입니다. 마감 후 근무 · 연장 · 야간 · 휴일 시간이 표시됩니다.'}</p>`}</div></section>
    ${V.rows&&V.rows.length?`<section class="atlvl"><h4>연차 연도 휴가 내역</h4><ul class="atlist">${V.rows.map(r=>{const d=new Date(r.s);return `<li><span class="atc k-lv">${esc(r.note||'휴가')}</span><b>${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}</b><small>${r.days}일${r.ded?'':' · 차감 안 함'}${r.s>Date.now()?' · 예정':''}</small></li>`;}).join('')}</ul></section>`:''}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-at]');if(!b||!b.closest('#pAtt'))return;const k=b.dataset.at;
  if(k==='login'){go('msg');return;}if(k==='form'){RQ.go={form:b.dataset.id};go('rq');return;}
  if(k==='mv'){const [y,m]=AT.ym.split('-').map(Number);AT.ym=atYm(new Date(y,m-1+(+b.dataset.v),1));atOpen();return;}if(k==='now'){AT.ym=atYm(new Date());atOpen();return;}});
window.__at={AT,atOpen};   // 시험용
