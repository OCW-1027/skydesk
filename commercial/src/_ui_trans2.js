/* ═════════ 운송(빌드 3.27.0): 지점 성과 · 정기 업무 ═════════ */
const SKP={k:'M',d:'',st:'',rows:null};
/* 부대수입 증감: DSR 기록이 있으면 0원도 실제 값(4차 검수 S4-03). ancSt = ok · na(현재 DSR 없음) · pax0(승객 0) · na0(직전 DSR 없음) · p0(직전 0원 → 증감 계산 불가) */
function skpMetrics(S,S0){const pv=X=>X&&X.dsr&&X.dsr.nd&&X.pax>0?X.dsr.anc/X.pax:null,pp=pv(S),pp0=pv(S0);let anc=null,ancSt='ok';
  if(pp==null)ancSt=S.dsr&&S.dsr.nd?'pax0':'na';else if(pp0==null)ancSt='na0';else if(pp0>0)anc=(pp/pp0-1)*100;else if(pp===0)anc=0;else ancSt='p0';
  return {otp:S.otpG,mbr:S.mbr,self:S.self,anc,ancP:pp,ancP0:pp0,ancSt,ancSmp:!!(anc!=null&&((S.smp&&S.smp.dsr)||(S0&&S0.smp&&S0.smp.dsr)))};}
function skpAll(P){const M=trEv(P.a,P.b),sums={};for(const st in M)if(M[st].some(e=>e.k==='D'))sums[st]=trSum(st,M[st],P.a,P.b);
  const M0=trEv(P.pa,P.pb),C=skpCfg(),out=[];for(const st in sums){const S=sums[st];if(!S.dep)continue;const S0=trSum(st,M0[st]||[],P.pa,P.pb),m=skpMetrics(S,S0),sc=skpScore(m,C);out.push({st,S,S0,m,sc});}
  return out.sort((x,y)=>(y.sc.sc==null?-1:y.sc.sc)-(x.sc.sc==null?-1:x.sc.sc)||y.S.dep-x.S.dep);}
const skpBand=(k,C)=>{const b=C.b[k],up=SKPN[k][2];return SKPG.slice(0,4).map((g,i)=>`${g} ${up?'≥':'≤'}${b[i]}`).join(' · ')+' · D 그 밖';};
const skpV=(k,v)=>v==null||!isFinite(v)?'–':k==='mbr'?v.toFixed(2):k==='anc'?trSgn(v,1):v.toFixed(1);
const skpB=g=>g?`<span class="srg g${g}">${g}</span>`:'<span class="srg gx">–</span>';
function skpOpen(){if(!SKP.d)SKP.d=dstr(dnum(today().slice(0,8)+'01')-1);skpRender();}
function skpRender(){if($('pSkp').hidden)return;document.querySelectorAll('#skpK button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===SKP.k)));$('skpD').value=SKP.d.slice(0,7);
  const P=trPeriod(SKP.k,SKP.d),C=skpCfg(),rows=SKP.rows=skpAll(P),adm=myRole()==='A';if(!rows.some(r=>r.st===SKP.st))SKP.st=(rows.find(r=>(myStn()||[]).includes(r.st))||rows[0]||{}).st||'';
  $('skpLab').textContent=`${P.lab} · ${P.sub}`;const smp=rows.some(r=>trSmpL(r.S).length),smp0=rows.some(r=>r.m.ancSmp&&!r.S.smp.dsr);
  const cell=(r,k)=>`<td><span class="mono">${skpV(k,r.m[k])}</span> ${skpB(r.sc.g[k])}${k==='anc'&&r.m.ancSmp&&!r.S.smp.dsr?' <small class="srsmp" title="현재 또는 직전 기간 DSR에 예시값이 들어간 비교입니다">예시</small>':''}</td>`;
  let h=`<main class="srp srs"><header class="srh"><div><div class="kick">지점 성과</div><h1>${P.lab}<small>${P.sub} · 출발 편이 있는 지점 ${rows.length}곳</small></h1></div><div class="meta"><b>${today().slice(5)} 기준</b>배점 ${Object.keys(SKPN).map(k=>SKPN[k][0].replace(/ (비율|증감)$/,'')+' '+C.w[k]).join(' · ')}${smp?'<br><span class="srsmp">예시값 포함</span>':''}${smp0?'<br><span class="srsmp">부대수입 비교 기준(직전 기간)에 예시값</span>':''}</div></header>`;
  if(!rows.length)h+='<p class="lead">이 기간에 운항한 출발 편이 없습니다.</p>';
  else{h+=`<h2>지점 순위</h2><div class="srscr"><table class="srt rank"><thead><tr><th>순위</th><th>지점</th><th>출발</th><th>지상 원인 정시율(%)</th><th>수하물 사고율</th><th>셀프 체크인(%)</th><th>부대수입 증감(%)</th><th>총점</th><th>등급</th></tr></thead><tbody>${rows.map((r,i)=>`<tr data-skst="${r.st}" class="${r.st===SKP.st?'on':''}"><td>${i+1}</td><td class="l"><b>${r.st}</b> ${esc(DB.stn[r.st]?DB.stn[r.st].n:'')}</td><td class="mono">${num(r.S.dep)}</td>${cell(r,'otp')}${cell(r,'mbr')}${cell(r,'self')}${cell(r,'anc')}<td class="mono"><b>${r.sc.sc==null?'–':r.sc.sc.toFixed(1)}</b></td><td>${skpB(r.sc.all)}</td></tr>`).join('')}</tbody></table></div><p class="srnote">행을 누르면 아래에 그 지점의 상세가 표시됩니다. 자료가 없는 항목(–)은 제외하고 남은 항목의 배점으로 총점을 냅니다.</p>`;
    const r=rows.find(x=>x.st===SKP.st);if(r){const S=r.S,cu=S.dsr.cur,sub={otp:`출발 ${S.known}편 중 지점 책임 ${C.th}분 초과 ${S.lateG}편${S.need?' · 코드 미입력 '+S.need+'편':''}`,mbr:`수하물 사고 ${S.bag}건 ÷ 출발 ${num(S.brd||S.pax)}명 × 1,000`,self:S.scN?`셀프 ${num(S.sc)}명 ÷ 탑승 ${num(S.scB)}명(${S.scN}편 입력)`:'지점 현황 「인원」에서 셀프 체크인 인원을 입력하면 계산',anc:r.m.ancP!=null?`승객 1인당 ${trMon(r.m.ancP,cu)}${r.m.ancP0!=null?' (직전 '+trMon(r.m.ancP0,cu)+')':''} · 부대수입 ${trMon(S.dsr.anc,cu)}${r.m.ancSt==='na0'?' · 직전 기간 DSR 기록 없음':r.m.ancSt==='p0'?' · 직전 기간 부대수입 0 — 증감 계산 불가':''}${r.m.ancSmp?' · 예시값이 들어간 비교':''}`:r.m.ancSt==='pax0'?'승객 인원이 없어 1인당 값을 낼 수 없습니다':'DSR(항공권 제외 항목) 기록이 없습니다'};
      h+=`<h2>${r.st} ${esc(DB.stn[r.st]?DB.stn[r.st].n:'')} 상세 — 총점 ${r.sc.sc==null?'–':r.sc.sc.toFixed(1)} ${skpB(r.sc.all)}</h2><div class="srks four">${Object.keys(SKPN).map(k=>`<div class="srk"><div class="t">${SKPN[k][0]} <small>배점 ${C.w[k]}</small></div><div class="v">${skpV(k,r.m[k])}<small>${k==='mbr'?'':'%'}</small> ${skpB(r.sc.g[k])}</div><div class="d">${sub[k]}</div><div class="d bd">${skpBand(k,C)}</div></div>`).join('')}</div>
        <div class="srks four">${[[`전체 정시율(${otL()})`,trPct(S.otp15),'%',`출발 ${S.known}편 기준`],['탑승률',trPct(S.lf),'%',`${S.nF?'탑승':'예약'} ${num(S.pax)}명`],['노쇼율',trPct(S.nsr),'%',S.nsB?`노쇼 ${num(S.ns)}명`:'탑승 입력 없음'],['결항',S.cnl,'편',`운항 ${S.dep+S.arr}편`]].map(x=>`<div class="srk"><div class="t">${x[0]}</div><div class="v">${x[1]}<small>${x[2]}</small></div><div class="d">${x[3]}</div></div>`).join('')}</div>`;
      // 추이: 같은 길이 기간 6개(월) · 4개(분기) · 2개(반기)
      const nT=SKP.k==='M'?6:SKP.k==='Q'?4:2,T=[];let q=P;for(let i=0;i<nT;i++){const S1=trAgg(r.st,q.a,q.b),S2=trAgg(r.st,q.pa,q.pb),m=skpMetrics(S1,S2);if(S1.dep||!i)T.push({P:q,S:S1,m,sc:skpScore(m,C)});q=trPeriod(SKP.k,dstr(q.pa));}
      h+=`<h2>추이</h2><div class="srscr"><table class="srt"><thead><tr><th>기간</th><th>출발</th><th>지상 원인 정시율(%)</th><th>전체 정시율(%)</th><th>수하물 사고율</th><th>셀프 체크인(%)</th><th>부대수입</th><th>총점</th><th>등급</th></tr></thead><tbody>${T.reverse().map(x=>`<tr><td class="l">${x.P.lab}</td><td class="mono">${num(x.S.dep)}</td><td class="mono">${skpV('otp',x.m.otp)}</td><td class="mono">${trPct(x.S.otp15)}</td><td class="mono">${skpV('mbr',x.m.mbr)}</td><td class="mono">${skpV('self',x.m.self)}</td><td class="mono">${x.S.dsr.nd?trMon(x.S.dsr.anc,x.S.dsr.cur):'–'}</td><td class="mono">${x.sc.sc==null?'–':x.sc.sc.toFixed(1)}</td><td>${skpB(x.sc.all)}</td></tr>`).join('')}</tbody></table></div>`;}}
  h+=`<footer class="srf"><span>지상 원인 정시율 = 지연 코드 ${esc(C.codes)}의 분 합계가 ${C.th}분 이하인 출발 편 비율 · 수하물 사고율 = 비정상 보고 「수하물 사고」 건수 ÷ 출발 인원 × 1,000 · 셀프 체크인 = 온라인 · 키오스크 수속 인원 ÷ 탑승 인원 · 부대수입 증감 = 승객 1인당 부대수입(DSR에서 항공권 제외)의 직전 기간 대비 · 등급 점수 S 100 · A 90 · B 80 · C 70 · D 60</span><span>© ac-note.com</span></footer></main>`;
  $('skpDoc').innerHTML=h;
  $('skpSetLn').innerHTML=`<span class="msg">기준: 정시 ${otL()} · 지점 책임 코드 ${esc(C.codes)} · 허용 ${C.th}분 · 배점 ${Object.keys(SKPN).map(k=>SKPN[k][0].replace(/ (비율|증감)$/,'')+' '+C.w[k]).join(' · ')}</span>${adm?'<button class="btn sm" data-skcfg="1">기준 수정(설정 → 운송)</button>':'<span class="msg">기준은 관리자가 「설정 → 운송」에서 정합니다.</span>'}`;}
function skpWire(){$('skpK').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SKP.k=b.dataset.v;skpRender();});
  $('skpD').addEventListener('change',e=>{if(e.target.value){SKP.d=e.target.value+'-15';skpRender();}});
  $('skpPv').onclick=()=>{SKP.d=dstr(trPeriod(SKP.k,SKP.d).pa);skpRender();};$('skpNx').onclick=()=>{SKP.d=dstr(trPeriod(SKP.k,SKP.d).na);skpRender();};
  $('skpDoc').addEventListener('click',e=>{const r=e.target.closest('[data-skst]');if(r){SKP.st=r.dataset.skst;skpRender();}});
  $('skpPrint').onclick=()=>trPrint('지점 성과 '+$('skpLab').textContent,$('skpDoc').innerHTML,1);
  $('skpSetLn').addEventListener('click',e=>{if(e.target.closest('[data-skcfg]'))cfgOpen('tra','cfgSkpBox');});}

/* ═════════ 정기 업무: rtk[id] = 업무(주기 · 기준일 · 알림) · rtd[id|기한] = 완료 기록 ═════════ */
const RTK={st:'',v:'todo',ym:'',day:''};
const RTK_CAT=['운송','대관 · 인허가','안전 · 보안','총무 · 재무','교육 · 자격','기타'],RTK_CYC={D:'매일',W:'매주',M:'매월',Q:'분기마다',H:'반기마다',Y:'매년','1':'한 번'},RTK_LEAD={D:0,W:1,M:3,Q:7,H:14,Y:30,'1':7};
function rtkAll(st){plnInit();return Object.keys(DB.rtk).map(k=>DB.rtk[k]).filter(t=>t&&!t.del&&(!st||t.stn===st||t.stn==='*'));}
function rtkDue(t,a,b){const out=[],f=t.from?dnum(t.from):-1e9;a=Math.max(a,f);if(a>b)return out;const c=t.cyc;
  if(c==='1'){if(t.dt){const n=dnum(t.dt);if(n>=a&&n<=b)out.push(n);}return out;}
  if(c==='D'){for(let n=a;n<=b;n++)out.push(n);return out;}
  if(c==='W'){const w=Math.min(7,Math.max(1,+t.dow||1));for(let n=a+((w-isoDow(a)+7)%7);n<=b;n+=7)out.push(n);return out;}
  const len=c==='M'?1:c==='Q'?3:c==='H'?6:12,mon=Math.min(len,Math.max(1,+t.mon||1));let y=+dstr(a).slice(0,4),m=+dstr(a).slice(5,7);
  for(let i=0;i<600;i++){const first=dnum(y+'-'+pad(m)+'-01');if(first>b)break;if(((m-1)%len)+1===mon){const last=(m===12?dnum((y+1)+'-01-01'):dnum(y+'-'+pad(m+1)+'-01'))-first,n=first+(t.dom==='L'?last:Math.min(Math.max(1,+t.dom||1),last))-1;if(n>=a&&n<=b)out.push(n);}m++;if(m>12){m=1;y++;}}return out;}
const rtkDoneRec=(t,n)=>{const r=DB.rtd[t.id+'|'+dstr(n)];return r&&!r.del?r:null;};
const rtkLead=t=>t.lead!=null&&t.lead!==''?+t.lead:RTK_LEAD[t.cyc]||0;
function rtkOcc(st,a,b){plnInit();const o=[];for(const t of rtkAll(st))for(const n of rtkDue(t,a,b))o.push({t,n,date:dstr(n),done:rtkDoneRec(t,n)});return o.sort((x,y)=>x.n-y.n||x.t.nm.localeCompare(y.t.nm));}
/* 할 일: 업무마다 지난 기한 가운데 가장 최근 1건(미완료일 때) + 오늘부터 7일 안의 기한 모두 + 그 뒤 hz일 안은 다음 기한 하나 */
function rtkItems(st,hz){plnInit();const t0=dnum(today()),o=[];for(const t of rtkAll(st)){
    if(t.cyc!=='D'){const pv=rtkDue(t,t0-400,t0-1);if(pv.length){const n=pv[pv.length-1];if(!rtkDoneRec(t,n))o.push({t,n,date:dstr(n),dd:n-t0,done:null});}}
    let far=0;for(const n of rtkDue(t,t0,t.cyc==='D'?t0:t0+hz)){if(n-t0>7){if(far)break;far=1;}o.push({t,n,date:dstr(n),dd:n-t0,done:rtkDoneRec(t,n)});}}   // 7일 안 기한은 모두 + 그 뒤 다음 기한 1건(4차 검수 S4-04). 매일 업무는 오늘 것만
  return o.sort((x,y)=>x.dd-y.dd||x.t.nm.localeCompare(y.t.nm));}
function rtkDoneIn(st,a,b){plnInit();const o=[];for(const k in DB.rtd){const r=DB.rtd[k];if(!r||r.del||!r.at)continue;const d=Math.floor((r.at/60000+sOff(st||'ICN',r.at/60000))/1440);if(d<a||d>b)continue;const i=k.lastIndexOf('|'),t=DB.rtk[k.slice(0,i)];if(!t||t.del||(st&&t.stn!==st&&t.stn!=='*'))continue;o.push({t,n:dnum(k.slice(i+1)),r});}return o.sort((x,y)=>x.r.at-y.r.at);}
/* 홈 「확인 필요」: 기한 경과(주의) · 알림일 안(참고, 오늘이면 주의) */
function rtkAlerts(st){const o=[];for(const x of rtkItems(st,45)){if(x.done)continue;if(x.dd<0)o.push({x,sv:1,t:`<b>${esc(x.t.nm)}</b> · 기한 ${x.date.slice(5)} · ${-x.dd}일 지남`});else if(x.dd<=rtkLead(x.t))o.push({x,sv:x.dd===0?1:0,t:`<b>${esc(x.t.nm)}</b> · 기한 ${x.date.slice(5)} · ${x.dd===0?'오늘':'D-'+x.dd}`});}return o;}
function rtkBadge(){try{const b=$('rtkN');if(!b)return;const st=todoStnDef(),n=canPage('rtk')?rtkItems(st,0).filter(x=>!x.done&&x.dd<=0).length:0;b.hidden=!n;b.textContent=n>99?'99+':n;$('tabRtk').classList.toggle('due',!!n);}catch(e){}}
const rtkCan=t=>myRole()==='A'||(myRole()==='E'&&(t&&t.stn!=='*'?canEdit(t.stn,t.stn):RTK.st?canEdit(RTK.st,RTK.st):false));
const rtkRule=t=>{const c=t.cyc,d=t.dom==='L'?'말일':(+t.dom||1)+'일';return c==='D'?'매일':c==='W'?'매주 '+DOWK[Math.min(7,Math.max(1,+t.dow||1))]+'요일':c==='M'?'매월 '+d:c==='Q'?`분기 ${+t.mon||1}째 달 ${d}`:c==='H'?`반기 ${+t.mon||1}째 달 ${d}`:c==='Y'?`매년 ${+t.mon||1}월 ${d}`:(t.dt||'날짜 없음');};
function rtkOpen(){const stn=Object.keys(DB.stn).sort((a,b)=>(DB.stn[b].kr||0)-(DB.stn[a].kr||0)||(a<b?-1:1));
  if(!RTK.st||!DB.stn[RTK.st])RTK.st=(myStn()||[])[0]||(DB.stn[todoStnDef()]?todoStnDef():'')||(rtkAll('').find(t=>DB.stn[t.stn])||{}).stn||(typeof SRP!=='undefined'&&SRP.st)||stn[0]||'';
  $('rtkStn').innerHTML=stn.map(s=>`<option value="${s}"${s===RTK.st?' selected':''}>${s} ${esc(DB.stn[s].n)}</option>`).join('');if(!RTK.ym)RTK.ym=today().slice(0,7);rtkRender();}
function rtkRender(){if($('pRtk').hidden)return;if(RTK.v!=='cal')RTK.v='todo';$('rtkCfgBtn').hidden=!cfgAdm();document.querySelectorAll('#rtkV button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===RTK.v)));$('rtkCalNav').hidden=RTK.v!=='cal';
  const st=RTK.st,el=$('rtkBody'),all=rtkAll(st);rtkBadge();
  if(RTK.v==='todo'){const it=rtkItems(st,30),Q=typeof sfQualList==='function'?sfQualList(st,30):[],t0=dnum(today());
    const row=x=>`<tr class="${x.done?'done':x.dd<0?'od':''}"><td class="c nw rtkd">${x.done?'<span class="okc">완료</span>':x.dd<0?`<b class="neg">${-x.dd}일 지남</b>`:x.dd===0?'<b class="stw">오늘</b>':'D-'+x.dd}</td><td class="l"><b>${esc(x.t.nm)}</b>${x.t.memo?`<small>${esc(x.t.memo)}</small>`:''}</td><td class="c">${esc(x.t.cat||'')}</td><td class="c mono nw">${x.date.slice(5)} ${DOWK[isoDow(x.n)]}</td><td class="c">${esc(rtkRule(x.t))}</td><td class="c">${esc(x.t.who||'')}</td><td class="c nw">${x.done?`<small>${esc(x.done.by||'')} ${hTime(x.done.at).slice(5)}</small> <button class="btn sm" data-rtu="${esc(x.t.id)}|${x.date}" ${rtkCan(x.t)?'':'disabled'}>완료 취소</button>`:`<button class="btn sm pri" data-rtd="${esc(x.t.id)}|${x.date}" ${rtkCan(x.t)?'':'disabled'}>완료</button>`}</td></tr>`;
    const sec=(ttl,L)=>L.length?`<tr class="rtksec"><td colspan="7">${ttl} <span class="tcn">${L.length}</span></td></tr>`+L.map(row).join(''):'';
    const od=it.filter(x=>x.dd<0),td=it.filter(x=>x.dd===0),wk=it.filter(x=>x.dd>0&&x.dd<=7),mo=it.filter(x=>x.dd>7);
    const recent=rtkDoneIn(st,t0-14,t0).filter(x=>!it.some(y=>y.t.id===x.t.id&&y.n===x.n)).reverse().slice(0,10).map(x=>({t:x.t,n:x.n,date:dstr(x.n),dd:x.n-t0,done:x.r}));
    el.innerHTML=(Q.length?`<div class="form wide rtkq"><h3>자격 · 출입증 만료(30일 안) <small>근무표 「직원」에 넣은 만료일 기준 · 만료 후에는 그 자격이 필요한 근무조에 배치할 수 없습니다</small></h3><ul>${Q.map(x=>`<li>${x.dd<0?`<b class="neg">만료 ${-x.dd}일 지남</b>`:x.dd===0?'<b class="neg">오늘 만료</b>':`<b class="${x.dd<=7?'neg':'stw'}">D-${x.dd}</b>`} <b>${esc(x.what)}</b> · ${x.date} · ${esc(x.names.join(', '))}</li>`).join('')}</ul><div class="fields"><button class="btn sm" data-rtq="1">근무표 직원 정보 열기</button></div></div>`:'')
      +(all.length?`<div class="tscroll rtkscr"><table class="slt rtkt"><tr><th>기한까지</th><th>업무</th><th>구분</th><th>기한</th><th>주기</th><th>담당</th><th></th></tr>${sec('기한 경과',od)}${sec('오늘',td)}${sec('7일 안',wk)}${sec('30일 안',mo)}${sec('최근 완료(14일)',recent)}${it.length||recent.length?'':'<tr><td colspan="7" class="c">30일 안에 기한이 오는 업무가 없습니다.</td></tr>'}</table></div><p class="msg">업무마다 지난 기한은 가장 최근 것 하나만 표시합니다(다음 기한이 오면 그 기한으로 변경됨). 기한이 지났거나 알림일 안에 든 업무는 홈 「확인 필요」에도 표시됩니다.</p>`
        :`<div class="form wide"><p class="msg">${esc(st)} 지점에 등록한 정기 업무가 없습니다. ${cfgAdm()?'「설정 → 운송 → 정기 업무」에서 직접 등록하거나, 운송 지점에서 자주 사용하는 예시 업무를 추가한 후 수정해 사용하세요.':'정기 업무는 관리자가 「설정 → 운송」에서 등록합니다.'}</p>${cfgAdm()?'<div class="fields"><button class="btn pri" data-rtcfg="1">정기 업무 설정 열기</button></div>':''}</div>`);}
  else if(RTK.v==='cal'){const ym=RTK.ym,a=dnum(ym+'-01'),N=sfDays(ym),occ=rtkOcc(st,a,a+N-1),by={},t0=dnum(today());occ.forEach(x=>(by[x.n]=by[x.n]||[]).push(x));$('rtkYm').textContent=ym.replace('-','년 ')+'월';
    let h='<div class="rtkcal"><div class="rtkcw">'+[1,2,3,4,5,6,7].map(w=>`<span class="${w>=6?'we':''}">${DOWK[w]}</span>`).join('')+'</div><div class="rtkcg">';for(let i=1;i<isoDow(a);i++)h+='<div class="rtkc off"></div>';
    for(let n=a;n<a+N;n++){const L=by[n]||[],un=L.filter(x=>!x.done).length;h+=`<button class="rtkc${n===t0?' today':''}${dstr(n)===RTK.day?' on':''}${isoDow(n)>=6?' we':''}" data-rtday="${dstr(n)}"><b>${n-a+1}</b>${L.length?`<span class="rtkcn${un?(n<t0?' od':''):' ok'}">${L.length}</span>`:''}<span class="rtkcl">${L.slice(0,3).map(x=>`<i class="${x.done?'ok':n<t0?'od':''}">${esc(x.t.nm)}</i>`).join('')}${L.length>3?`<i class="more">+${L.length-3}</i>`:''}</span></button>`;}
    h+='</div></div>';const dn=RTK.day&&RTK.day.slice(0,7)===ym?dnum(RTK.day):null,DL=dn!=null?(by[dn]||[]):null;
    h+=DL?`<div class="form wide"><h3>${RTK.day} ${DOWK[isoDow(dn)]}요일 <small>${DL.length?DL.length+'건':'기한인 업무 없음'}</small></h3>${DL.length?`<ul class="rtkdl">${DL.map(x=>`<li><b>${esc(x.t.nm)}</b> <small>${esc(x.t.cat||'')} · ${esc(rtkRule(x.t))}${x.t.who?' · '+esc(x.t.who):''}</small> ${x.done?`<span class="okc">완료 ${esc(x.done.by||'')}</span> <button class="btn sm" data-rtu="${esc(x.t.id)}|${x.date}" ${rtkCan(x.t)?'':'disabled'}>완료 취소</button>`:`<button class="btn sm pri" data-rtd="${esc(x.t.id)}|${x.date}" ${rtkCan(x.t)?'':'disabled'}>완료</button>`}</li>`).join('')}</ul>`:''}</div>`:'<p class="msg">날짜를 누르면 그날 기한인 업무가 아래에 표시됩니다. 숫자는 그날 기한인 업무 수입니다(초록 = 모두 완료 · 빨강 = 지난 미완료).</p>';
    el.innerHTML=h;}
}
const RTK_SMP=[['지점 주간 보고','운송','W',{dow:1}],['DSR 주간 보고','운송','W',{dow:1}],['지점 월간 보고','운송','M',{dom:3}],['조업사 월간 회의','운송','M',{dom:5}],['조업 품질 점검표 제출','운송','M',{dom:10}],['대체 가방 · 양식 재고 점검','운송','M',{dom:25}],['비상 연락망 · 임무카드 점검','안전 · 보안','Q',{mon:1,dom:15}],['자체 보안 · 안전 점검','안전 · 보안','H',{mon:6,dom:15}],['보안 계획 연 1회 개정','안전 · 보안','Y',{mon:11,dom:'L'}],['하계 운항 허가 · 스케줄 인가 신청','대관 · 인허가','Y',{mon:2,dom:1}],['동계 운항 허가 · 스케줄 인가 신청','대관 · 인허가','Y',{mon:9,dom:1}],['전도금 정산','총무 · 재무','M',{dom:'L'}]];
function rtkSample(st){const from=dstr(dnum(today())-14);let n=0;const has=new Set(rtkAll(st).map(t=>t.nm));RTK_SMP.forEach((s,i)=>{if(has.has(s[0]))return;const id='T'+Date.now().toString(36)+i;planSave('rtk',id,Object.assign({id,nm:s[0],cat:s[1],cyc:s[2],stn:st,from,smp:1},s[3]));n++;});dirty();return n;}
function rtkWire(){$('rtkStn').addEventListener('change',e=>{RTK.st=e.target.value;RTK.day='';rtkRender();});
  $('rtkV').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;RTK.v=b.dataset.v;rtkRender();});
  $('rtkPv').onclick=()=>{RTK.ym=sfAddYm(RTK.ym,-1);rtkRender();};$('rtkNx').onclick=()=>{RTK.ym=sfAddYm(RTK.ym,1);rtkRender();};$('rtkNow').onclick=()=>{RTK.ym=today().slice(0,7);RTK.day=today();rtkRender();};
  $('rtkBody').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.rtd){const i=d.rtd.lastIndexOf('|');planSave('rtd',d.rtd,{id:d.rtd.slice(0,i),d:d.rtd.slice(i+1),at:Date.now()});dirty();rtkRender();noticeMsg('완료로 기록했습니다.');try{todoBadge();}catch(x){}return;}
    if(d.rtu){planSave('rtd',d.rtu,{del:1});dirty();rtkRender();try{todoBadge();}catch(x){}return;}
    if(d.rtday){RTK.day=d.rtday;rtkRender();return;}if(d.rtcfg){CFGD.rst=RTK.st;cfgOpen('tra','cfgRtkBox');return;}if(d.rtq){SF.stn=RTK.st;SF.tab='emp';go('sft');return;}});
  $('rtkCfgBtn').onclick=()=>{CFGD.rst=RTK.st;cfgOpen('tra','cfgRtkBox');};}

