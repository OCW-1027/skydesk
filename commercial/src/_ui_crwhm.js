/* ═════════ 3.203.0 월간 작업 현황 — 승무원 스케줄 첫 화면(사장님 1/1 「UI · 인터페이스도 편하게」, 시안 확인 뒤)
   한 달의 진행 단계 · 다음 작업 단추 하나 · 처리가 필요한 항목만 · 배정 형평성 · 당일 현황을 한 화면에.
   새 자료를 저장하지 않음 — 월 정보(crew/month) · 그 달 페어링 · 명부 · 자격 요건 관리를 읽어 화면에서 계산 */
const HMV={all:0,qual:0,today:null,todayAt:0};
const hmBn=k=>i18nMsgL(String(CW_BNM[k]||k).split('(')[0]),hmDim=lo=>Math.round((cwMonth(lo,1)-lo)/cwDy);
async function cwHmLoad(k){if(!CW.hmYm)CW.hmYm=cwMonth(cwNow(),1);const lo=CW.hmYm,hi=cwMonth(lo,1);
  const [m,p,pp,c,hc]=await Promise.all([gApi('GET',`crew/month?ym=${cwIso(lo).slice(0,7)}`),cwPairs(lo-2*cwDy,hi+2*cwDy),CW.people?Promise.resolve({ok:true,rows:CW.people}):gApi('GET','crew/people'),gApi('GET','crew/cfg'),gApi('GET','crew/hrconf')]);if(k!==CW.seq)return;
  if(pp.ok)CW.people=pp.rows;if(c.ok)CW.cfg=c;const M=p.ok?p.rows.filter(x=>{const t=cwRefT(x);return t>=lo&&t<hi;}):null,MI=new Set((M||[]).map(x=>x.id));   /* GPT PR 18: 그 달의 근무 = 첫 운항편의 출발이 그 달인 것(월간 확정과 같은 기준) — 자정 직후 편은 출근이 전날일 수 있음 */
  CW.hm={lo,I:m.ok?m:null,pairs:M,cv:p.ok?cwAuUn(lo,p.rows):null,hc:hc.ok&&M?(hc.rows||[]).filter(x=>!x.q&&MI.has(x.pair)):null,err:p.ok?'':(p.err||'')};}
/* 그 달 페어링에서: 미배정 인원(베이스 · 자리별) · 자격 요건 미충족 · 사람별 승무시간 · 근무일 · 주말 근무 */
function cwHmCalc(){const H=CW.hm||{},P=(H.pairs||[]).filter(p=>p.st==='open'),U=new Map((CW.people||[]).map(x=>[x.uid,x])),RQ=cwReqSet(),gapG={},qual=[],S={};let gap=0,seats=0,asg=0,plan=0,pub=0,first=null;
  for(const p of P){const F=cwFill(p),crew=(p.crew||[]).filter(c=>c.st!=='cancel');
    CW_PO.forEach(k=>{const nd=p.need[k]||0;if(!nd)return;seats+=nd;const n=F.n[k]||0,g=Math.max(0,nd-n);asg+=Math.min(nd,n);if(g){gap+=g;const key=cwBaseOf(p.base||'')+'|'+k;gapG[key]=(gapG[key]||0)+g;if(!first||p.s<first.s)first=p;}});
    crew.forEach(c=>{if(c.st==='plan')plan++;else pub++;});
    if(RQ.length&&p.kind==='flt'){const d={kind:p.kind,e:p.e,acType:p.acType,legs:p.legs||[]};
      for(const c of crew){const ms=CREWR.reqMiss(RQ,d,c.pos,(U.get(c.uid)||{}).q||[]);if(ms.length)qual.push({p,nm:c.nm,pos:c.pos,q:ms.map(r=>rqQn(r.q))});}
      for(const r of CREWR.reqOneMiss(RQ,d,crew.map(c=>({pos:c.pos,q:(U.get(c.uid)||{}).q||[]}))))qual.push({p,nm:'',pos:'',q:[rqQn(r.q)],one:1});}
    for(const c of crew){const u=U.get(c.uid);if(!u)continue;const x=S[c.uid]=S[c.uid]||{u,ft:0,d:new Set(),w:new Set()};if(p.kind==='flt')x.ft+=p.ft||0;
      for(let t=cwStart(p.s);t<p.e;t+=cwDy){x.d.add(t);if([0,6].includes(new Date(t+cwTz()).getUTCDay()))x.w.add(t);}}}
  /* 형평성: 베이스 · 자리별 — 그 달 근무가 있는 사람의 최소 ~ 최대 · 평균. 근무가 없는 명부 인원은 따로 셈 */
  const G={};for(const x of Object.values(S)){if(!x.u.on)continue;const key=cwBaseOf(x.u.base||'')+'|'+(x.u.rank||'');(G[key]=G[key]||[]).push(x);}
  const none={};(CW.people||[]).forEach(u=>{if(u.on&&!S[u.uid]){const key=cwBaseOf(u.base||'')+'|'+(u.rank||'');none[key]=(none[key]||0)+1;}});
  const st=a=>{const mn=Math.min(...a),mx=Math.max(...a),av=a.reduce((s,v)=>s+v,0)/a.length;return {mn,mx,av,sp:mx-mn};};
  const fair=Object.entries(G).filter(([,a])=>a.length>=2).map(([key,a])=>{const [b,r]=key.split('|'),ft=st(a.map(x=>x.ft/3600e3)),dd=st(a.map(x=>x.d.size)),wk=st(a.map(x=>x.w.size));return {key,b,r,n:a.length,none:none[key]||0,ft,dd,wk,rel:ft.av?ft.sp/ft.av:0};}).sort((a,b)=>b.rel-a.rel||b.n-a.n);
  const V=H.cv,nF=V?V.n:0,un=V?V.un:[];   /* 3.204.0: 페어링에 들어가지 않은 운항편 — 전월에서 넘어온 페어링만 있는 달을 「생성 완료」로 보이지 않게 */
  return {gap,gapG,seats,asg,plan,pub,first,qual,fair,pairs:P.length,nF,un};}
/* 규정 점검 결과: 규정 점검 화면에서 같은 달을 점검한 적이 있으면 그 결과의 건수(위반이 있는 사람 수) */
function cwHmChk(lo){const A=CW.chkAt;if(!A||!CW.chk||A[0]!==lo||A[1]<hmDim(lo))return null;const R=CW.chk.rows||[];return {v:R.filter(r=>(r.findings||[]).some(f=>f.sev==='v')).length,w:R.filter(r=>(r.findings||[]).some(f=>f.sev!=='v')&&!(r.findings||[]).some(f=>f.sev==='v')).length,part:CW.chk.part};}
function cwHome(el){$('cwTtl').textContent=tL('월간 작업 현황','Monthly work status');$('cwBar').innerHTML='';const H=CW.hm,lo=CW.hmYm,ym=cwYm(lo);
  const nav=`<div class="cwhhead"><button class="btn sm" data-cw="hmmv" data-v="-1" aria-label="${tL('이전 달','Previous month')}">◀</button><h3><span>${ym}</span> <span>${tL('스케줄','schedule')}</span></h3><button class="btn sm" data-cw="hmmv" data-v="1" aria-label="${tL('다음 달','Next month')}">▶</button>`;
  if(!H||!H.pairs){el.innerHTML=`${nav}</div><div class="gwempty"><p>${esc((H&&H.err)||CW.err||tL('스케줄을 불러오지 못했습니다.','Could not load the schedule.'))}</p></div>`;return;}
  const I=H.I||{},C=cwHmCalc(),K=cwHmChk(lo),pubd=I.st==='pub',al=I.alerts||0,hcN=(H.hc||[]).length,dd=I.due?Math.ceil((Date.parse(I.due+'T00:00:00Z')-(cwNow()+cwTz()))/cwDy):null,can=cwCan('plan');
  const nUn=C.un.length,todo=C.gap+nUn+C.qual.length+hcN+al+(K?K.v:0);
  /* 단계: 1 자동 편성 · 2 미해결 항목 · 3 확정 · 4 변경과 당일 대응. 운항편의 5% 넘게 페어링이 없거나 배정이 절반이 안 되면 아직 1단계 */
  const s1=C.pairs>0&&nUn<=C.nF*.05&&C.asg>=C.seats*.5,cur=!s1&&!pubd?1:todo?2:!pubd?3:4;
  const stp=(i,nm,sub)=>{const done=i<cur||(i===3&&pubd),on=i===cur,lab=on?tL('진행 중','In progress'):done?tL('완료','Done'):i===4?tL('확정 후','After publishing'):tL('대기','Waiting');
    return `<li class="${on?'on':done?'done':''}"><small>${i} ${lab}</small><b>${nm}</b><span>${sub}</span></li>`;};
  const seg=`<div class="cwhseg" aria-hidden="true">${[1,2,3,4].map(i=>`<i class="${i===cur?'on':i<cur||(i===3&&pubd)?'done':''}"></i>`).join('')}</div>`;
  const steps=`<ol class="cwhsteps">${stp(1,tL('자동 편성','Auto-roster'),C.pairs||C.nF?`${C.nF?tL(`운항편 ${cwN(C.nF)}편 중 ${cwN(C.nF-nUn)}편 · `,`${cwN(C.nF-nUn)} of ${cwN(C.nF)} flights · `):''}${tL(`인원 ${cwN(C.seats)}명 중 ${cwN(C.asg)}명`,`${cwN(C.asg)} of ${cwN(C.seats)} crew`)}`:tL('페어링 생성 · 승무원 배정','Pairings and crew'))}${stp(2,tL('미해결 항목 처리','Resolve open items'),s1||pubd?(todo?tL(`잔여 ${cwN(todo)}건`,`${cwN(todo)} remaining`):tL('미해결 항목 없음','No open items')):tL('자동 편성 후','After auto-roster'))}${stp(3,tL('스케줄 확정','Publish'),pubd?tL('승무원에게 알림 완료','Crew notified'):tL('승무원에게 알림 발송','Notifies crew'))}${stp(4,tL('변경 · 당일 대응','Changes · day of operation'),tL('변경 편 · 미확인 관리','Changed flights · unacknowledged'))}</ol>`;
  /* 다음 작업: 단추 하나 */
  const nx=cur===1?[C.asg&&nUn?tL(`운항편 ${cwN(nUn)}편이 아직 편성되지 않았습니다. 「자동 편성」을 누르면 페어링 생성부터 승무원 배정까지 진행합니다.`,`${cwN(nUn)} flights are not rostered yet. Auto-roster creates the pairings and assigns crew.`):tL('「자동 편성」을 누르면 페어링 생성부터 승무원 배정까지 한 번에 진행합니다.','Auto-roster creates the pairings and assigns crew in one go.'),tL('자동 편성','Auto-roster'),'hmau','']
    :cur===2?[pubd?tL(`확정된 달에 미해결 항목 ${cwN(todo)}건이 있습니다. 처리 후 변경 내용을 확정하세요.`,`This published month has ${cwN(todo)} open items. Resolve them, then publish the changes.`):tL(`미해결 항목 ${cwN(todo)}건을 처리하세요. 처리를 완료하면 확정할 수 있습니다.`,`Resolve ${cwN(todo)} open items. You can publish once they are done.`),tL(`미해결 ${cwN(todo)}건 처리`,`Resolve ${cwN(todo)} items`),'hmdo','']
    :cur===3?[tL('편성을 완료했습니다. 확정하면 승무원에게 알림이 발송됩니다.','Rostering is complete. Publishing notifies the crew.'),tL('스케줄 확정','Publish schedule'),'hmpub','']
    :[tL('확정된 달입니다. 변경된 근무와 미확인 승무원을 확인하세요.','This month is published. Check changed duties and unacknowledged crew.'),tL('확정 후 변경 열기','Open post-publish changes'),'hmgo','cg'];
  const next=can||cur>=2&&cur!==3?`<div class="cwhnext"><p><b>${tL('다음 작업','Next step')}</b> ${nx[0]}</p><button class="btn pri" data-cw="${nx[2]}" data-v="${nx[3]}">${nx[1]}</button></div>`:'';
  const head=`${nav}<span class="gwpill ${pubd?'cw-pub':'cw-plan'}">${pubd?tL('확정','Published'):tL('작성 중','Draft')}</span>${I.due?`<small class="msg">${tL('확정 기한','Publish by')} ${esc(I.due)}${pubd?'':dd>=0?` · D-${dd}`:tL(` · ${-dd}일 경과`,` · ${-dd} days overdue`)}</small>`:''}</div>`;
  /* 미해결 항목 */
  const gTop=Object.entries(C.gapG).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>{const [b,r]=k.split('|');return `${hmBn(b)} ${i18nMsgL(CW_POS[r]||r)} ${cwN(n)}`;}).join(' · '),qN={};C.qual.forEach(x=>x.q.forEach(n=>qN[n]=(qN[n]||0)+1));
  const row=(n,cls,nm,sub,btn)=>`<div class="cwhrow"><b class="cwhn ${n?cls:'z'}">${n==null?'–':cwN(n)}</b><div><b>${nm}</b><span>${sub}</span></div>${btn}</div>`,bt=(k,l,v)=>`<button class="btn sm" data-cw="${k}" data-v="${v||''}">${l}</button>`;
  const qList=HMV.qual&&C.qual.length?`<div class="cwhql">${C.qual.slice(0,40).map(x=>`<button class="cwhqi" data-cw="hmpair" data-id="${esc(x.p.id)}"><b>${cwDay(x.p.s)} ${esc(x.p.code)}</b><span>${x.one?tL(`자격(${esc(x.q.join(' · '))}) 보유자 1명 이상 필요`,`Needs at least one person holding ${esc(x.q.join(' · '))}`):`${esc(x.nm)} · ${i18nMsgL(CW_POS[x.pos]||x.pos)} — ${tL('자격 없음 · 만료','missing or expired')}(${esc(x.q.join(' · '))})`}</span></button>`).join('')}${C.qual.length>40?`<p class="msg">${tL(`외 ${cwN(C.qual.length-40)}건`,`and ${cwN(C.qual.length-40)} more`)}</p>`:''}</div>`:'';
  const list=`<section class="mysec cwhlist"><h4>${tL('미해결 항목','Open items')}</h4>
    ${C.nF||nUn?row(nUn,'r',tL('미편성 운항편','Flights without pairings'),nUn?tL('페어링이 생성되지 않은 운항편입니다.','No pairing has been created for these flights.'):tL('모든 운항편에 페어링이 있습니다.','Every flight has a pairing.'),nUn?bt('hmun',HMV.un?tL('접기','Hide'):tL('운항편 조회','View flights'))+(can&&s1&&!pubd?bt('hmau',tL('자동 편성','Auto-roster')):''):''):''}${HMV.un&&nUn?`<div class="cwhql">${C.un.slice(0,40).map(l=>`<div class="cwhqi"><b>${cwDay(l.dep)} ${esc(l.fn)}</b><span>${esc(l.from)} → ${esc(l.to)} · ${cwHm(l.dep)}</span></div>`).join('')}${nUn>40?`<p class="msg">${tL(`외 ${cwN(nUn-40)}편`,`and ${cwN(nUn-40)} more`)}</p>`:''}</div>`:''}
    ${row(C.gap,'r',tL('미배정 인원','Unassigned crew'),C.gap?esc(gTop):C.seats?tL('필요 인원이 모두 배정되었습니다.','All positions are filled.'):tL('생성된 페어링이 없습니다.','No pairings yet.'),C.gap?bt('hmgap',tL('후보 조회','View candidates'))+(can&&s1&&!nUn&&!pubd?bt('hmau',tL('다시 편성','Roster again')):''):'')}
    ${cwReqSet().length?row(C.qual.length,'r',tL('자격 요건 미충족','Qualification not met'),C.qual.length?`${esc(Object.entries(qN).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n,c])=>`${n} ${c}`).join(' · '))} — ${tL('자격 요건 기준','per flight requirements')}`:tL('자격 요건을 모두 충족합니다.','No issues against flight requirements.'),C.qual.length?bt('hmqual',HMV.qual?tL('접기','Hide'):tL('근무 조회','View duties')):''):''}${qList}
    ${row(H.hc?hcN:null,'r',tL('인사 · 휴가 변동','HR and leave changes'),H.hc?(hcN?tL('휴가 · 휴직 등 배정 제외 기간에 배정된 근무입니다.','Duties assigned while the person is unavailable.'):tL('변경할 근무가 없습니다.','No duties to change.')):tL('건수를 확인할 수 없습니다.','Count unavailable.'),hcN?bt('hmgo',tL('교체 처리','Replace'),'al'):'')}
    ${row(K?K.v:null,'o',tL('규정 점검','Compliance check'),K?(K.v||K.w?tL(`위반 ${cwN(K.v)}명 · 확인 필요 ${cwN(K.w)}명`,`${cwN(K.v)} with violations · ${cwN(K.w)} to review`):tL('이상 없습니다.','No issues.'))+(K.part?tL(' (일부만 점검됨)',' (partly checked)'):''):pubd?tL('해당 월 전체의 규정 점검 결과가 없습니다.','This month has not been checked yet.'):tL('확정 전에 해당 월 전체의 규정을 점검하세요.','Check the whole month before publishing.'),bt('hmck',K?tL('결과 조회','View results'):tL('점검 실행','Run check')))}
    ${row(H.I?al:null,'o',tL('바차트 변경','Flight schedule changes'),H.I?(al?tL('편성 필요에서 처리하세요.','Handle them in Roster actions.'):tL('반영할 변경이 없습니다.','Nothing to apply.')):tL('건수를 확인할 수 없습니다.','Count unavailable.'),al?bt('hmgo',tL('변경 반영','Apply changes'),'al'):'')}</section>`;
  /* 배정 형평성 */
  const F=C.fair,gm={ft:Math.max(1,...F.map(g=>g.ft.mx)),dd:Math.max(1,...F.map(g=>g.dd.mx)),wk:Math.max(1,...F.map(g=>g.wk.mx))},hh=v=>(Math.round(v*10)/10).toLocaleString();
  const bar=(s,m,hot)=>`<i class="cwhbar" aria-hidden="true"><i class="${hot?'hot':''}" style="left:${(s.mn/m*100).toFixed(1)}%;width:${Math.max(2,s.sp/m*100).toFixed(1)}%"></i></i>`;
  const fg=g=>`<div class="cwhfg"><h5>${hmBn(g.b)} ${i18nMsgL(CW_POS[g.r]||g.r||'')} <small>${tL(`${cwN(g.n)}명`,`${cwN(g.n)} crew`)}${g.none?tL(` · 근무 없음 ${cwN(g.none)}명`,` · ${cwN(g.none)} without duty`):''}</small></h5>
    <div class="cwhfr"><span>${tL('승무시간','Block hours')}</span><b>${hh(g.ft.mn)} ~ ${hh(g.ft.mx)}${tL('시간','h')} · ${tL('평균','avg')} ${hh(g.ft.av)}</b>${bar(g.ft,gm.ft,g.rel>0.5)}</div>
    <div class="cwhfr"><span>${tL('근무일','Duty days')}</span><b>${g.dd.mn} ~ ${g.dd.mx}${tL('일','')}</b>${bar(g.dd,gm.dd,g.dd.sp>=10)}</div>
    <div class="cwhfr"><span>${tL('주말 근무','Weekend duty')}</span><b>${g.wk.mn} ~ ${g.wk.mx}${tL('일','')}</b>${bar(g.wk,gm.wk,g.wk.sp>=6)}</div></div>`;
  const fair=`<section class="mysec cwhfair"><h4>${tL('배정 형평성','Assignment balance')}</h4>${F.length?`${(HMV.all?F:F.slice(0,2)).map(fg).join('')}<p class="msg">${tL('해당 월에 근무가 있는 승무원을 베이스 · 직급별로 집계한 최소 ~ 최대값입니다. 편차가 큰 항목은 색상으로 표시합니다.','Minimum to maximum among crew with duty this month, by base and position. Large spreads are highlighted.')}</p>${F.length>2?`<button class="btn sm" data-cw="hmall">${HMV.all?tL('접기','Show less'):tL(`전체 ${F.length}개 그룹 조회`,`View all ${F.length} groups`)}</button>`:''} <button class="btn sm" data-cw="hmgo" data-v="eq">${tL('3개월 누적 비교','Compare over 3 months')}</button>`:`<p class="msg">${tL('배정된 근무가 없어 집계할 수 없습니다.','No assigned duties yet.')}</p>`}</section>`;
  /* 오늘: 당일 통제와 같은 계산(뒤에서 불러와 채움) */
  const T=HMV.today,today=`<section class="mysec cwhtoday"><h4>${tL('오늘','Today')} <small>${cwDay(cwNow())}</small></h4><p id="cwhToday">${T?(T.err?esc(T.err):tL(`지연 편 ${cwN(T.fl)} · 영향 승무원 ${cwN(T.crew)} · 규정 초과 예상 <b class="${T.v?'hot':''}">${cwN(T.v)}</b>`,`Delayed flights ${cwN(T.fl)} · affected crew ${cwN(T.crew)} · expected limit breaches <b class="${T.v?'hot':''}">${cwN(T.v)}</b>`)):tL('불러오는 중입니다.','Loading.')}</p><button class="btn sm" data-cw="hmgo" data-v="oc">${tL('당일 통제 열기','Open day-of control')}</button></section>`;
  el.innerHTML=`<section class="mysec cwhtop">${head}${seg}${steps}${next}</section>${cwAuHtml(lo)}<div class="cwhcols"><div class="cwhc1">${list}</div><div class="cwhc2">${fair}${today}</div></div>`;
  if(!T||HMV.todayAt<cwNow()-3*6e4)cwHmToday();}
async function cwHmToday(){if(HMV.busy)return;HMV.busy=1;const k=CW.seq;try{const t0=CW.apT;CW.apT=0;await cwApLoad(k);const R=cwOcCalc(cwNow(),[]);CW.apT=t0;HMV.today={fl:R.n.fl,crew:R.n.crew,v:R.n.v};}catch(e){HMV.today={err:tL('당일 현황을 계산하지 못했습니다. 당일 통제에서 확인하세요.','Could not calculate today’s status. Check Day-of control.')};}
  HMV.todayAt=cwNow();HMV.busy=0;if(CW.view==='hm'&&k===CW.seq&&CW.drawn===k)cwHome($('cwMain'));}
async function cwHmAct(k,v,id){const lo=CW.hmYm;
  if(k==='hmmv'){CW.hmYm=cwMonth(lo,+v);HMV.qual=0;HMV.un=0;return cwLoad();}
  if(k==='hmall'){HMV.all=HMV.all?0:1;return cwDraw();}
  if(k==='hmqual'){HMV.qual=HMV.qual?0:1;return cwDraw();}
  if(k==='hmau')return cwAuRun(lo);
  if(k==='hmaux'){AU.res=null;return cwDraw();}
  if(k==='hmun'){HMV.un=HMV.un?0:1;return cwDraw();}
  if(k==='hmaug'){const r=((AU.res||{}).open||{})[v],P=((CW.hm||{}).pairs||[]).filter(p=>p.st==='open'&&r&&r.rot.includes(p.rot||p.code)).sort((a,b)=>a.s-b.s)[0];if(!P)return cwHmAct('hmgap');return cwHmAct('hmpair','',P.id);}
  if(k==='hmaun'){CW.moYm=lo;CW.moScope='ALL';CW.moGen=null;CW.moOut=null;CW.view='mo';await cwLoad();if(CW.view==='mo'&&CW.moI)await cwMoGen();const t=document.querySelector('#cwMain .cwmtbl');if(t)t.scrollIntoView({block:'center'});return;}
  if(k==='hmpub'){const C=cwHmCalc();if(!await ask(tL(`${cwYm(lo)} 스케줄을 확정하시겠습니까?\n배정 ${cwN(C.plan)}건이 확정되고 승무원에게 알림이 발송됩니다.`,`Publish the ${i18nT(cwYm(lo))||cwYm(lo)} schedule?\n${cwN(C.plan)} assignments are published and crew are notified.`)))return;const r=await gApi('POST','crew/month',{ym:cwIso(lo).slice(0,7),act:'pub'});noticeMsg(r.ok?tL(`스케줄을 확정했습니다 — ${cwN(r.n)}건 · ${cwN(r.people)}명.`,`Published — ${cwN(r.n)} assignments, ${cwN(r.people)} crew.`):cwPubErr(r),r.ok?0:1);return cwLoad();}
  if(k==='hmdo'){const C=cwHmCalc();if(C.un.length&&!C.gap&&!HMV.un){HMV.un=1;cwDraw();const q=document.querySelector('#cwMain .cwhql');if(q)q.scrollIntoView({block:'center'});return;}if(C.gap)return cwHmAct('hmgap');if(C.qual.length){HMV.qual=1;cwDraw();const q=document.querySelector('#cwMain .cwhql');if(q)q.scrollIntoView({block:'center'});return;}if((CW.hm.I||{}).alerts||((CW.hm||{}).hc||[]).length)return cwHmAct('hmgo','al');return cwHmAct('hmck');}
  if(k==='hmgo'){if(v==='mo'){CW.moYm=lo;CW.moGen=null;CW.moOut=null;}if(v==='cg')CW.cgM=lo;if(v==='eq'){CW.ledYm=lo;LEDV.g='';}if(v==='oc')CW.apT=0;CW.view=v;return cwLoad();}
  if(k==='hmgap'){const C=cwHmCalc();CW.d0=cwStart(C.first?C.first.s:lo);if(!cwNarrow())CW.days=7;CW.empty=1;CW.dayI=null;CW.view='pl';return cwLoad();}
  if(k==='hmauto'){CW.d0=lo;const t=document.createElement('button');t.dataset.cw='bdauto';t.hidden=true;$('pCrw').appendChild(t);t.click();t.remove();return;}   /* 스케줄 계획의 「미배정 자동 배정」과 같은 처리(미리 보기 후 저장) */
  if(k==='hmck'){CW.ckM=CW.ckM||CW.days||7;CW.d0=lo;CW.days=hmDim(lo);CW.view='ck';return cwLoad();}
  if(k==='hmpair'){const p=((CW.hm||{}).pairs||[]).find(x=>x.id===id);if(!p)return;CW.pairs=CW.hm.pairs;CW.d0=cwStart(p.s);CW.back='hm';CW.sel=id;CW.cand=null;CW.pos='';CW.view='pd';cwSide();cwDraw();return;}}
