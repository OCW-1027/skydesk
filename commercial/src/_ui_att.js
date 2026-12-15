/* ══════════ E-HR · 근태(3.46.1) — 서버 wk/leave · wk/duties · wk/month ══════════
   내 연차(발생 · 사용 · 예정 · 잔여, 입사일 기준 연차 연도) · 달력(근무 · 휴가 · 교대 · 대기) · 신청(휴가 · 연장/휴일 · 재택/외근 · 정정 · 휴가 취소 = 결재 양식으로) ·
   마감된 달의 집계. 신청은 결재가 끝나면 근태에 자동 반영(휴가) — 화면은 서버 값을 보여 주기만 함 */
const AT={ym:'',lv:null,du:null,mo:null,seq:0};
const AT_K={flt:'비행',dh:'편승',gnd:'지상 근무',trn:'교육',asb:'공항 대기',hsb:'자택 대기',off:'휴무',lv:'휴가',sh:'교대'},AT_FORMS=[['f_leave','휴가 신청'],['f_ot','연장 · 휴일 근무'],['f_remote','재택 · 외근'],['f_attfix','근태 정정'],['f_lvc','휴가 취소']];
const atYm=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
async function atOpen(){const el=$('atMain');if(!el)return;if(GS.on&&AT.view&&AT.view!=='my'&&(window.__attLv||0)>=2){atView();return;}if(!GS.on){el.innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-at="login">${tx('gw.loginBtn')}</button></div>`;return;}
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
  el.innerHTML=atTabs()+`<div class="atlay"><section class="atlv">${V.none?'<h4>연차</h4><p class="msg">인사 카드에 입사일이 없어 연차를 계산할 수 없습니다. 인사 담당자에게 문의해 주십시오.</p>':`<h4>연차 <small class="msg">${esc(V.from)} ~ ${esc(V.to)} · 근속 ${V.yrs}년 ${V.mon%12}개월</small></h4>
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
  if(k==='tab'){AT.view=b.dataset.v;atOpen();return;}
  if(k==='mv'){const [y,m]=AT.ym.split('-').map(Number);AT.ym=atYm(new Date(y,m-1+(+b.dataset.v),1));atOpen();return;}if(k==='now'){AT.ym=atYm(new Date());atOpen();return;}});
window.__at={AT,atOpen};   // 시험용

/* ── 3.64.0 부서 근태 현황 · 근태 마감(전 점검): 서버 wk/dept · wk/dchk · wk/precheck · wk/close · wk/reopen ──
   부서장 · 근태 담당(2 이상)은 「부서 근태」, 전사 근태 담당(3 이상 · 전사)은 「근태 마감」 탭이 보임 */
const AD={ym:'',dept:'',sum:null,d:null,pc:null,q:'',pg:0,seq:0};
const atAll=()=>(window.__attLv||0)>=3&&window.__attSc==='all';
function atTabs(){if((window.__attLv||0)<2)return '';const v=AT.view||'my',T=[['my','내 근태'],['dept','부서 근태'],...(atAll()?[['close','근태 마감']]:[])];
  return `<div class="wkchips attabs" role="tablist">${T.map(([k,l])=>`<button class="wkpick" role="tab" data-at="tab" data-v="${k}" aria-pressed="${v===k}">${l}</button>`).join('')}</div>`;}
const adH=n=>(Math.round((+n||0)/6)/10).toLocaleString('ko-KR'),adHm=n=>(Math.round((+n||0)/360000)/10).toLocaleString('ko-KR');   // 분 → 시간 · 밀리초 → 시간
const AD_NOW={flt:'비행',dh:'편승',gnd:'근무',trn:'교육',asb:'대기',hsb:'자택 대기',off:'휴무',lv:'휴가',sh:'근무'};
function adMonHd(){return `<div class="atmh"><button class="btn sm" data-ad="mv" data-v="-1" aria-label="이전 달">◀</button><h4>${AD.ym.replace('-','년 ')}월</h4><button class="btn sm" data-ad="mv" data-v="1" aria-label="다음 달">▶</button><button class="btn sm" data-ad="now">이번 달</button></div>`;}
async function atView(){const el=$('atMain');if(!AD.ym)AD.ym=AT.ym||atYm(new Date());if(AT.view==='close'&&!atAll())AT.view='dept';const k=++AD.seq;
  if(!el.querySelector('.attabs'))el.innerHTML=atTabs()+`<div id="adBox"><div class="gwempty">${tx('gw.load')}</div></div>`;else{el.querySelectorAll('.attabs [data-at=tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===AT.view)));if(!$('adBox'))el.insertAdjacentHTML('beforeend','<div id="adBox"></div>');el.querySelectorAll('.atlay').forEach(x=>x.remove());}
  if(AT.view==='close'){const r=await gApi('GET','wk/precheck?ym='+AD.ym);if(k!==AD.seq)return;AD.pc=r.ok?r:{err:r.err||'불러오지 못했습니다.'};adCloseDraw();return;}
  if(!AD.dept){const r=await gApi('GET','wk/dept?ym='+AD.ym);if(k!==AD.seq)return;AD.sum=r.ok?r:{err:r.err||'볼 수 있는 부서가 없습니다.'};if(r.ok&&r.rows.length===1){AD.dept=r.rows[0].dept;AD.one=1;}else{AD.one=0;adSumDraw();return;}}
  const r=await gApi('GET','wk/dept?ym='+AD.ym+'&dept='+gE(AD.dept));if(k!==AD.seq)return;AD.d=r.ok?r:{err:r.err||'불러오지 못했습니다.'};adDeptDraw();}
function adSumDraw(){const B=$('adBox'),S=AD.sum;if(!B)return;if(S.err){B.innerHTML=`<div class="gwempty"><p>${esc(S.err)}</p></div>`;return;}const n=v=>Number(v||0).toLocaleString('ko-KR');
  const nowTxt=o=>{const w=['flt','dh','gnd','trn','asb','sh'].reduce((a,k)=>a+(o[k]||0),0);return [w?`근무 ${w}`:'',o.lv?`휴가 ${o.lv}`:'',o.off?`휴무 ${o.off}`:''].filter(Boolean).join(' · ')||'—';};
  B.innerHTML=`<section class="mysec adsec">${adMonHd()}<p class="msg">${S.closed?'마감된 달입니다. 아래 숫자는 마감 때와 같은 셈법으로 다시 집계한 값입니다.':'마감 전 실시간 집계입니다. 부서를 누르면 사람별로 볼 수 있습니다.'} 시간 단위: 시간</p>
    <div class="hstw"><table class="mytbl hstbl adtbl"><thead><tr><th>부서</th><th>인원</th>${S.cur?'<th>오늘</th>':''}<th>근무</th><th>연장</th><th>야간</th><th>휴일</th><th>휴가(일)</th><th>결재 중</th><th>부서 확인</th></tr></thead><tbody>
    ${S.rows.map(x=>`<tr class="adrow" data-ad="dept" data-v="${esc(x.dept)}"><td><button class="adlink" data-ad="dept" data-v="${esc(x.dept)}">${esc(x.dept)}</button>${x.hq&&x.hq!==x.dept?`<small class="msg"> ${esc(x.hq)}</small>`:''}</td><td>${n(x.n)}</td>${S.cur?`<td class="nw">${nowTxt(x.now)}</td>`:''}<td>${adHm(x.duty)}</td><td>${adH(x.ot)}</td><td>${adH(x.night)}</td><td>${adH(x.hol)}</td><td>${x.lv||0}</td><td>${x.pend?`<span class="gwpill cw-un nw">${x.pend}건</span>`:'—'}</td><td>${x.ok?`<span class="gwpill p-ok nw">확인</span>`:'<span class="msg nw">미확인</span>'}</td></tr>`).join('')}</tbody></table></div></section>`;}
function adDeptDraw(){const B=$('adBox'),D=AD.d;if(!B)return;if(D.err){B.innerHTML=`<div class="gwempty"><p>${esc(D.err)}</p></div>`;return;}
  const q=AD.q.trim().toLowerCase(),L=D.rows.filter(x=>!q||[x.nm,x.eno,x.part,x.ttl].join(' ').toLowerCase().includes(q)),PS=200,np=Math.max(1,Math.ceil(L.length/PS));if(AD.pg>=np)AD.pg=np-1;
  const cnt={w:0,lv:0,off:0,none:0};D.rows.forEach(x=>{const k=x.now;if(!k)cnt.none++;else if(k==='lv')cnt.lv++;else if(k==='off'||k==='hsb')cnt.off++;else cnt.w++;});
  const pend=D.rows.reduce((a,x)=>a+x.pend,0),late=D.rows.reduce((a,x)=>a+(x.late||0),0),dt=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  B.innerHTML=`<section class="mysec adsec"><div class="adtop">${AD.one?'':'<button class="btn sm" data-ad="back">← 부서 목록</button>'}<h4>${esc(D.dept)}${D.hq&&D.hq!==D.dept?` <small class="msg">${esc(D.hq)}</small>`:''}</h4></div>${adMonHd()}
    ${D.cur?`<div class="hstiles adtiles"><div class="hstile"><b>${cnt.w}</b><small>오늘 근무</small></div><div class="hstile"><b>${cnt.lv}</b><small>휴가</small></div><div class="hstile"><b>${cnt.off}</b><small>휴무 · 대기</small></div><div class="hstile"><b>${cnt.none}</b><small>기록 없음</small></div><div class="hstile${pend?' warn':''}"><b>${pend}</b><small>결재 중인 신청</small></div></div>`:''}
    <div class="adok${D.ok2?' on':''}"><div><b>부서 근태 확인</b> ${D.ok2?`<span class="gwpill p-ok nw">확인 완료</span> <small class="msg nw">${dt(D.ok2.t)} ${esc(D.ok2.by)}</small>`:'<span class="msg">아직 확인하지 않았습니다.</span>'}<p class="msg">부서장이 그달 근무 · 휴가 기록을 확인하면 인사팀이 근태를 마감합니다.${D.closed?' 이 달은 마감되었습니다.':''}</p></div>
      ${D.canOk?`<button class="btn${D.ok2?'':' pri'}" data-ad="ok" data-v="${D.ok2?0:1}">${D.ok2?'확인 취소':'확인'}</button>`:''}</div>
    ${pend||late?`<p class="msg apwarn">${pend?`결재가 끝나지 않은 근태 신청이 ${pend}건 있습니다. `:''}${late?`마감 뒤 들어온 기록이 ${late}건 있습니다.`:''}</p>`:''}
    <div class="adtool"><input class="gwq" id="adQ" type="search" placeholder="이름 · 사번 · 파트 검색" aria-label="이름 · 사번 · 파트 검색" value="${esc(AD.q)}"><button class="btn sm" data-ad="csv">엑셀 다운로드(CSV)</button></div>
    <p class="msg">${L.length.toLocaleString()}명${np>1?` · ${AD.pg*PS+1}–${Math.min(L.length,(AD.pg+1)*PS)}번째`:''} · 시간 단위: 시간</p>
    <div class="hstw"><table class="mytbl hstbl adtbl"><thead><tr><th>이름</th>${D.cur?'<th>오늘</th>':''}<th>근무일</th><th>근무</th><th>연장</th><th>야간</th><th>휴일</th><th>휴가(일)</th><th>결재 중</th></tr></thead><tbody>
    ${L.slice(AD.pg*PS,(AD.pg+1)*PS).map(x=>`<tr><td><b>${esc(x.nm)}</b> <small class="msg nw">${esc(x.ttl||'')}${x.leave?' · 휴직':''}</small></td>${D.cur?`<td class="nw">${x.now?`<span class="atc k-${esc(x.now)}">${esc(AD_NOW[x.now]||x.now)}</span>`:'—'}</td>`:''}<td>${x.wd}</td><td>${adHm(x.duty)}</td><td>${adH(x.ot)}</td><td>${adH(x.night)}</td><td>${adH(x.hol)}</td><td>${x.lv||0}</td><td>${x.pend?`<span class="gwpill cw-un nw">${x.pend}건</span>`:'—'}</td></tr>`).join('')||`<tr><td colspan="9" class="msg">해당 직원이 없습니다.</td></tr>`}</tbody></table></div>
    ${np>1?`<div class="cwpager"><button class="btn sm" data-ad="pg" data-v="-1"${AD.pg?'':' disabled'}>이전</button><b>${AD.pg+1} / ${np}</b><button class="btn sm" data-ad="pg" data-v="1"${AD.pg<np-1?'':' disabled'}>다음</button></div>`:''}</section>`;}
function adCloseDraw(){const B=$('adBox'),P=AD.pc;if(!B)return;if(P.err){B.innerHTML=`<div class="gwempty"><p>${esc(P.err)}</p></div>`;return;}
  const nOk=P.depts.filter(x=>x.ok).length,dt=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`;},cur=atYm(new Date());
  B.innerHTML=`<section class="mysec adsec">${adMonHd()}
    <div class="hstiles adtiles"><div class="hstile${nOk<P.depts.length?' warn':''}"><b>${nOk} / ${P.depts.length}</b><small>부서 확인</small></div><div class="hstile${P.pend.length?' warn':''}"><b>${P.pend.length}${P.pend.length>=100?'+':''}</b><small>결재 중인 근태 신청</small></div><div class="hstile${P.late?' warn':''}"><b>${P.late}</b><small>마감 뒤 들어온 기록</small></div><div class="hstile"><b>${P.nore.length}${P.noreMore?'+':''}</b><small>근무 기록 없는 직원</small></div></div>
    <div class="adok${P.closed?' on':''}"><div><b>${P.closed?'마감됨':'마감 전'}</b><p class="msg">마감하면 그달 근무 기록을 수정할 수 없고, 급여 계산에 이 집계가 쓰입니다. 급여가 확정 요청 · 확정된 달은 다시 열 수 없습니다.</p></div>
      ${P.closed?'<button class="btn" data-ad="reopen">마감 해제</button>':`<button class="btn pri" data-ad="close"${AD.ym>=cur?' disabled title="아직 끝나지 않은 달입니다"':''}>근태 마감</button>`}</div>
    <h4 class="adh">부서 확인 현황</h4><div class="adgrid">${P.depts.map(x=>`<div class="adcell${x.ok?' on':''}"><b>${esc(x.dept)}</b><small class="msg nw">${x.ok?`확인 ${dt(x.ok.t)} ${esc(x.ok.by)}`:'미확인'}</small></div>`).join('')}</div>
    <h4 class="adh">결재 중인 근태 신청</h4>${P.pend.length?`<div class="gwrows">${P.pend.map(x=>`<div class="gwrow"><button class="gwrb" data-ad="doc" data-v="${esc(x.id)}"><span class="gwrm"><b>${esc(x.ttl||x.fnm)}</b><small>${esc(x.nm)} · ${esc(x.dept)} · ${esc(x.fnm)}</small></span><span class="gwrr"><small class="nw">${esc(x.dno)}</small></span></button></div>`).join('')}</div>`:'<p class="msg">없습니다.</p>'}
    <h4 class="adh">근무 기록 없는 직원 <small class="msg">재직 · 승무원 명부 제외</small></h4>${P.nore.length?`<p class="msg adnore">${P.nore.slice(0,100).map(x=>`${esc(x.nm)}<small>(${esc(x.dept)})</small>`).join(' · ')}${P.nore.length>100||P.noreMore?` 외 ${P.noreMore?'500명 이상':P.nore.length-100+'명'}`:''}</p>`:'<p class="msg">없습니다.</p>'}</section>`;}
function adCsv(){const D=AD.d;if(!D||!D.rows)return;admCSV(`SkyDesk_부서근태_${D.dept}_${D.ym}.csv`,['사번','이름','직급','파트','근무일','근무(시간)','연장(시간)','야간(시간)','휴일(시간)','휴가(일)','결재 중'],D.rows.map(x=>[x.eno,x.nm,x.ttl,x.part,x.wd,adHm(x.duty),adH(x.ot),adH(x.night),adH(x.hol),x.lv||0,x.pend]));}
document.addEventListener('input',e=>{if(e.target.id==='adQ'){AD.q=e.target.value;AD.pg=0;const p=e.target.selectionStart;adDeptDraw();const q=$('adQ');if(q){q.focus();try{q.setSelectionRange(p,p);}catch(x){}}}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ad]');if(!b||!b.closest('#pAtt'))return;const k=b.dataset.ad;
  if(k==='mv'){const [y,m]=AD.ym.split('-').map(Number);AD.ym=atYm(new Date(y,m-1+(+b.dataset.v),1));atView();return;}if(k==='now'){AD.ym=atYm(new Date());atView();return;}
  if(k==='dept'){AD.dept=b.dataset.v;AD.q='';AD.pg=0;atView();return;}if(k==='back'){AD.dept='';atView();return;}if(k==='pg'){AD.pg+=+b.dataset.v;adDeptDraw();return;}if(k==='csv'){adCsv();return;}
  if(k==='doc'){go('wk');setTimeout(()=>{try{gwDoc(b.dataset.v);}catch(x){}},600);return;}
  if(k==='ok'){const on=b.dataset.v==='1',D=AD.d,pend=D.rows.reduce((a,x)=>a+x.pend,0);if(on&&pend&&!await ask(`결재가 끝나지 않은 근태 신청이 ${pend}건 있습니다. 그래도 ${AD.ym} 부서 근태를 확인하시겠습니까?`))return;if(!on&&!await ask('부서 근태 확인을 취소하시겠습니까?'))return;
    b.disabled=true;const r=await gApi('POST','wk/dchk',{ym:AD.ym,dept:D.dept,on:on?1:0});b.disabled=false;if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(on?'부서 근태를 확인했습니다.':'부서 근태 확인을 취소했습니다.');atView();return;}
  if(k==='close'||k==='reopen'){const P=AD.pc,ym=AD.ym,nOk=P.depts.filter(x=>x.ok).length,w=[nOk<P.depts.length?`확인하지 않은 부서 ${P.depts.length-nOk}곳`:'',P.pend.length?`결재 중인 근태 신청 ${P.pend.length}건`:''].filter(Boolean).join(', ');
    if(!await ask(k==='close'?`${ym} 근태를 마감하시겠습니까?${w?`\n(${w}이 남아 있습니다)`:''}\n마감 후에는 그달 근무 기록을 수정할 수 없습니다.`:`${ym} 근태 마감을 해제하시겠습니까?`))return;b.disabled=true;
    const r=await gApi('POST','wk/'+k,{ym});b.disabled=false;if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(k==='close'?'근태를 마감했습니다.':'근태 마감을 해제했습니다.');atView();return;}});
window.__at.AD=AD;
