/* SkyDesk Revenue — 화면 ①: 오늘 · 수신(자료 · 본사/지점 판매 보고) · 거래 조회 · 거래 상세 (v0.2) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{ROUTES,OSEG,PRT,CLS,BRN,AG,AGT,ENT,EI,PTN,SMN,CONT,CONTS,dstr,ymOf,ymFirst,ymLast,AI,ACC,segInfo}=RV;
const {esc,N,W,WK,md,mdw,ymK,ymL,pc,T,tbl,segSel,sel,band,hbars,cols,apN,rtN,A,P,PAGES,ACT}=U;

/* ── 오늘 ── */
U.flowOf=m=>{const L=A.L;let open=0;for(const [mm,r] of L.ma)if(mm<m)open-=r[AI[2100]];const g=e=>L.evm.get(m+'|'+e)||0;
  const sold=g('iss')+g('chg'),fl=g('fl'),oal=g('ofl'),rf=g('rf'),ex=g('exp')+g('brk');/* 만료 = 실제 만료 + 추정 인식(월말) − 전월 추정분 환입(v0.14.1) */return {open,sold,fl,oal,rf,ex,close:open+sold-fl-oal-rf-ex};};
U.flowBand=m=>{const f=U.flowOf(m),cur=m===A.D.M0;
  return `<div class="mflow"><h3>${ymK(m)} 선수금 재원 <b>${WK(f.open+f.sold)}</b> = 월초 잔액 ${WK(f.open)} + 당월 판매 ${WK(f.sold)}</h3>${band([{nm:'월초 잔액',v:f.open},{nm:'당월 판매',v:f.sold}],{cls:'src',key:false,min:.2})}
    <p class="arrow">${cur?'현재':'월말'} 구성</p>
    ${band([{nm:'탑승 수익',v:f.fl,c:'rev'},{nm:'만료 수익',v:f.ex,c:'exp'},{nm:'타사 운송분',v:f.oal,c:'oal'},{nm:'환불',v:f.rf,c:'rf'},{nm:cur?'선수금 잔액':'월말 잔액',v:f.close,c:'un'}])}</div>`;};
U.dayChart=(n,h)=>{const {D,L}=A,pts=[];for(let d=D.T-n;d<=D.T-1;d++){const v=L.dayRev[d-D.F0]||0,dom=+dstr(d).slice(8);pts.push({v,tip:`${mdw(d)} ${W(v)}`,x:dom===1?md(d):dom>=28?'':(dom%10===0||(n<=45&&dom%5===0))?String(dom):''});}
  return cols(pts,{h:h||170,cls:n>45?'dense':''});};
PAGES.today=()=>{const {D,S,L}=A,td=U.todos(),d=new Date(A.ASOF+'T00:00:00'),m=P.flowM;
  let intro='';try{if(!localStorage.getItem('sdr-intro'))intro=`<div class="intro"><p><b>처음 이용하십니까?</b> 가상 항공사의 가상 자료로 동작하는 수입관리 재무 업무 관리 데모입니다. 업무를 위에서부터 차례로 처리하면 전월 마감까지 진행됩니다.</p><a class="btn g" href="#/help">이용 안내</a><button type="button" class="btn q" data-act="introX">닫기</button></div>`;}catch(e){}
  const todo=td.length?`<ul class="todo">${td.map(t=>`<li class="lv-${t.lv}"><span class="stp">${t.stp}</span><div><b>${t.h}</b><p>${t.p}</p></div><button type="button" class="btn${t.lv==='inf'?' q':' g'}" data-act="go" data-to="${t.go}"${t.set?` data-set="${t.set}"`:''}>${t.b}</button></li>`).join('')}</ul>`:'';
  const rM=L.ma.get(D.M0)||new Float64Array(ACC.length),rev=-(rM[AI[4100]]+rM[AI[4110]]+rM[AI[4210]]);
  const months=[];for(let k=D.M0-3;k<=D.M0;k++)months.push([k,ymK(k)]);
  const pm=D.M0-1,cc=RV.closeCheck(D,S,L,pm),closed=RV.isClosed(D,S,pm);
  return `${intro}<section><h1>${d.getMonth()+1}월 ${d.getDate()}일 ${U.DW[d.getDay()]}요일 — ${td.n?`처리할 업무 ${td.n}건`:'처리할 업무가 없습니다'}</h1>
    <p class="lead">업무 순서(수신 · 심사 · 정산 · 마감)에 따라 정리했습니다. 위에서부터 처리하면 ${ymK(pm)} 마감까지 완료할 수 있습니다.</p>
    ${td.n?'':`<p class="done">미처리 업무가 없습니다.${closed?' '+ymK(pm)+' 마감도 완료했습니다.':''}</p>`}${todo}</section>
  <section><h2>잔액 현황 <span class="sm mut">${md(D.T)} 기준</span></h2><div class="figs">
    <div><span>${T('선수금')}</span><strong>${WK(L.unBal)}</strong><small>미사용 쿠폰 ${N(L.cnt.O+L.cnt.N+L.cnt.W)}장</small><button type="button" class="why" data-act="why" data-k="un">산출 근거</button></div>
    <div><span>${T('매출채권')}</span><strong>${WK(L.bal[AI[1200]])}</strong><small>정산처 입금 대기</small><button type="button" class="why" data-act="why" data-k="ar">산출 근거</button></div>
    <div><span>${T('예수금')} <em>세금 · 공항료</em></span><strong>${WK(-L.bal[AI[2200]])}</strong><small>납부 대행 금액</small><button type="button" class="why" data-act="why" data-k="tax">산출 근거</button></div>
    <div><span>${ymK(D.M0)} 탑승 수익 <em>전일까지</em></span><strong>${WK(rev)}</strong><small>여객 ${WK(-rM[AI[4100]])} · 유류할증료 ${WK(-rM[AI[4110]])}</small><a class="why" href="#/report">보고서</a></div>
  </div></section>
  <section><h2>일별 탑승 수익 <span class="sm mut">최근 30일</span></h2>${U.dayChart(30)}<p class="sm mut">여객 수입 + 유류할증료 + 부가서비스 합계입니다. 막대에 커서를 올리면 일자별 금액이 표시됩니다. 대륙 · 노선 · 판매 지역별 그래프는 <a href="#/report">보고서</a>에 있습니다.</p></section>
  <section><h2>선수금 흐름</h2><div class="bar">${segSel('flowM',months,m)}</div>${U.flowBand(m)}</section>
  <section><h2>${ymK(pm)} 마감 준비</h2>${closed?`<p class="done">${ymL(pm)} 마감을 완료했습니다. <a href="#/close">마감 내역</a></p>`:
    `<div class="bar">${cc.map(x=>`<span class="pill ${x.ok?(x.warn?'amb':'ok'):'red'}">${x.ok?(x.warn?'!':'✓'):'✕'} ${x.nm}</span>`).join('')}<a class="btn g" href="#/close">월 마감</a></div>`}</section>`;};

/* ── 수신 ── */
const SRC=[['pss','판매','자사 예약 시스템','홈페이지 · 앱 · 본사 · 지점'],['bsp','판매','BSP · ARC 판매 보고','9개국 여행사 발권분'],['api','판매','제휴 판매사(API)','온라인 여행사 연동'],['gsa','판매','베트남 총판','총판 판매 보고'],
  ['oal','타사','제휴 항공사 탑승 통지','타사 발권 · 타사 운항 구간'],['lift','운항','탑승 자료','편별 탑승 · 노쇼 명단'],['pay','결제','카드 · 간편결제 매입','승인 · 매입 내역'],['bank','결제','은행 입금','정산처 입금 내역'],['fx','기준','환율','통화별 기준 환율']];
function inCounts(){if(A.inC)return A.inC;const D=A.D,T0=D.T-7,c={};SRC.forEach(s=>c[s[0]]=[0,0,0,0,0,0,0]);
  for(let i=0;i<D.n;i++){if(D.old[i])continue;const it=D.it[i];
    if(it===3||it===2)for(let k=0;k<D.nc[i];k++){const x=D.dd[k][i]-T0;if(x>=0&&x<=6&&(it===3||D.sg[k][i]>=100))c.oal[x]++;}
    const k=D.iss[i]-T0;if(k<0||k>6||it===3)continue;const a=AG[D.ag[i]],e=ENT[D.ent[i]].id;c[a.t==='D'?'pss':a.t==='A'?'api':a.t==='G'?'gsa':'bsp'][k]++;if(e==='CARD'||e==='EASY'||e==='PG')c.pay[k]++;}
  for(const b of A.L.batches){const k=b.due-T0;if(k>=0&&k<=6&&b.dep)c.bank[k]++;}
  for(let k=0;k<7;k++){let n=0;for(let rt=0;rt<ROUTES.length;rt++)if(RV.ops(rt,T0+k))n+=2;c.lift[k]=n;}
  return A.inC={T0,c};}
const holdSrc=h=>{const t=AG[h.ag].t;return t==='A'?'api':t==='G'?'gsa':'bsp';};
function pgData(){const {D,S,L}=A,{T0,c}=inCounts(),lm=D.liftMiss.filter(x=>!S.lift[x.id]),hs=D.holds.filter(h=>!S.rel[h.id]);
  const cl=[{h:'자료'},{h:'구분',a:'c'}];for(let k=0;k<7;k++)cl.push({h:mdw(T0+k).replace(' ','<br>'),a:'c',cls:k<4?'old':''});
  const rows=SRC.map(s=>{const r=[`<b>${s[2]}</b><br><span class="mut sm">${s[3]}</span>`,s[1]];
    for(let k=0;k<7;k++){const day=T0+k;let v,bad='';
      if(s[0]==='lift'){const ms=lm.filter(x=>x.day===day);v=(c.lift[k]-ms.length)+'편';if(ms.length)bad=`<br><span class="pill red">미수신 ${ms.length}</span>`;}
      else if(s[0]==='fx')v='<span class="mut">수신</span>';
      else{const hn=hs.filter(x=>x.day===day&&holdSrc(x)===s[0]).reduce((a,x)=>a+x.rows.length,0);v=N(c[s[0]][k])+'건';if(hn)bad=`<br><span class="pill amb">보류 ${hn}</span>`;}
      r.push(v+bad);}
    return r;});
  const liftP=D.liftMiss.map(x=>{const done=S.lift[x.id],g=segInfo(x.sg);let n=0,amt=0;if(!done)for(let i=0;i<D.n;i++){if(D.it[i]===3)continue;for(let k=0;k<D.nc[i];k++)if(RV.cst(D,S,i,k)==='W'&&RV.waitOf(D,S,i,k)===x){n++;amt+=RV.cval(D,i,k);}}
    return done?`<div class="prob ok"><h3>${x.flt}편 ${mdw(x.day)} 탑승 자료 수신 완료</h3><p class="sm mut" style="margin:0">탑승 쿠폰은 수익으로 전환하고, 미탑승 쿠폰은 노쇼로 확정했습니다.</p></div>`:
    `<div class="prob red"><h3>${x.flt}편 ${mdw(x.day)} ${apN(g.org)} → ${apN(g.dst)} — ${T('탑승 자료')} 미수신</h3>
      <dl><dt>영향</dt><dd>해당 편 쿠폰 ${N(n)}장(${W(amt)})의 수익 인식이 보류되어 선수금으로 유지되고 있습니다.</dd><dt>조치</dt><dd>공항 수속 시스템에서 해당 편의 탑승 명단을 재수신합니다.</dd></dl>
      <div class="bar"><button type="button" class="btn" data-act="lift" data-id="${x.id}">탑승 자료 재수신</button></div></div>`;}).join('');
  const holdP=D.holds.map(h=>{const done=S.rel[h.id],a=AG[h.ag],amt=h.rows.reduce((s,i)=>s+D.pd[i],0),c1=h.code===1;
    return done?`<div class="prob ok"><h3>${a.nm} ${mdw(h.day)} 판매 ${h.rows.length}건 장부 반영 완료</h3><p class="sm mut" style="margin:0">${c1?'판매처 등록 확인 후 반영했습니다.':'파일 재수신 후 합계 일치를 확인하고 반영했습니다.'}</p></div>`:
    `<div class="prob"><h3>${c1?'BSP 일본':'제휴 판매사'} ${mdw(h.day)} 파일 중 ${h.rows.length}건 보류</h3>
      <dl><dt>사유</dt><dd>${c1?`판매처 목록에 등록되지 않은 판매처 코드(<b>${a.id}</b>)입니다. 신규 계약 여행사이거나 코드 오류일 수 있습니다.`:`<b>${a.nm}</b> 파일의 합계 행 금액과 명세 합계가 일치하지 않습니다. 전송 중 파일이 손상되었을 가능성이 있습니다.`}</dd>
      <dt>영향</dt><dd>${W(amt)}이 선수금 · 매출채권에 반영되지 않았습니다.</dd><dt>조치</dt><dd>${c1?`코드 ${a.id}의 판매처가 「${a.nm}」인지 확인하고 판매처로 등록한 뒤 반영합니다.`:'파일을 재수신하여 합계가 일치하면 반영합니다.'}</dd></dl>
      <div class="bar"><button type="button" class="btn" data-act="rel" data-id="${h.id}">${c1?'판매처 등록 · 반영':'파일 재수신 · 반영'}</button><button type="button" class="btn q" data-act="go" data-to="tx" data-set="tx.st=H">보류 건 조회</button></div></div>`;}).join('');
  const feeds=[['판매 자료','자사 예약 시스템','매일','예약번호 · 발권일 · 판매처 · 승객 유형 · 구간 · 등급 · 운임 · 유류할증료 · 세금 · 결제 수단 · 승인 번호'],
    ['BSP · ARC 판매 보고','국가별 BSP · ARC','매일','항공권 번호 · 여행사 코드 · 운임 · 세금 · 수수료 · 환불 · ADM/ACM'],['제휴 판매사 주문','온라인 여행사','실시간 · 일괄','주문 번호 · 항공권 번호 · 결제 금액 · 취소'],
    ['GDS 발권 자료','GDS','매일','항공권 번호 · 운임 계산 내역 · 발권 여행사 · 예약 등급'],['제휴 항공사 탑승 통지 · 청구','제휴 항공사 · ICH','매일 · 월 1회','항공권 번호 · 쿠폰 · 탑승일 · 청구 금액'],
    ['판매 보고(DSR)','본사 발권 · 예약센터 · 지점','매일(익영업일)','현금 · 계좌이체 수납분의 실사액 · 입금일 · 입금액 · 증빙(통장 사본) — 카드 결제분은 자동 반영'],['탑승 자료','공항 수속 시스템','편별','편명 · 탑승일 · 항공권 번호 · 탑승 / 노쇼'],
    ['카드 매입 · 정산','카드사 · 결제 대행사','매일','승인 번호 · 매입 금액 · 수수료 · 취소 · 지불 거절'],['은행 입출금','거래 은행','매일','입금일 · 입금처 · 금액'],['환율','기준 환율 제공처','매일','통화 · 기준 환율']];
  return `${lm.length+hs.length?'':'<p class="done">전일까지의 자료가 모두 수신되었으며 보류 자료가 없습니다.</p>'}${liftP}${holdP}
  <section style="margin-top:34px"><h2>최근 7일 수신 현황</h2>${tbl(cl,rows,{cls:'fit'})}<p class="sm mut">판매 자료의 수치는 해당일에 발권한 항공권 장수입니다. 휴대폰 화면에서는 최근 3일만 표시합니다.</p></section>
  <section><h2>수신 자료 및 항목</h2><p class="lead" style="margin-bottom:12px">제공처와 관계없이 아래 항목을 갖추면 동일한 장부에 반영됩니다. GDS나 자체 API를 추가로 연결할 때도 이 양식에 따라 수신합니다.</p>
    ${tbl([{h:'자료'},{h:'제공처'},{h:'주기',a:'c'},{h:'주요 항목'}],feeds.map(f=>[{raw:`<td class="hd" data-l="자료"><b>${f[0]}</b></td>`},f[1],f[2],{raw:`<td class="full" data-l="주요 항목">${f[3]}</td>`}]))}
    <div class="bar"><button type="button" class="btn g" data-act="sampleCsv">판매 자료 표준 양식 (CSV)</button><span class="sm mut">가상 자료 30행 포함</span></div></section>`;}
U.pgData=pgData;
PAGES.in=()=>`<section><h1>자료 수신</h1><p class="lead">판매 · 결제 · 탑승 자료를 매일 수신합니다. 누락되었거나 오류가 있는 자료는 장부에 반영하지 않고 이 화면에 보류합니다.</p>${pgData()}</section>`;
ACT.lift=d=>{const x=A.D.liftMiss.find(y=>y.id===d.id);U.act(`${x.flt}편 탑승 자료를 수신하여 수익을 확정했습니다.`,S=>{S.lift[d.id]=1;});};
ACT.rel=d=>{const h=A.D.holds.find(y=>y.id===d.id);U.act(`${AG[h.ag].nm} 판매 ${h.rows.length}건을 장부에 반영했습니다.`,S=>{S.rel[d.id]=1;});};
ACT.sampleCsv=()=>{const D=A.D,rows=[['예약번호','항공권번호','발권일','판매처코드','판매처','정산처','판매유형','승객유형','여정','편명','탑승일','예약등급','통화','운임','유류할증료','세금공항료','부가서비스','결제금액','판매수수료','승인번호']];
  for(let j=0,k=0;j<D.n&&k<30;j+=53){const i=A.ord[j];if(D.old[i]||D.it[i]===3)continue;k++;const nc=D.nc[i],seg=[],fl=[],dy=[];let f=0,q=0,t=0,a=0;
    for(let c=0;c<nc;c++){const g=segInfo(D.sg[c][i]);if(!c)seg.push(g.org);seg.push(g.dst);fl.push(g.flt);dy.push(dstr(D.dd[c][i]));f+=D.ff[c][i];q+=D.qq[c][i];t+=D.tt[c][i];a+=D.aa[c][i];}
    rows.push([RV.pnrCode(D.pnr[i]),RV.docNo(D,i),dstr(D.iss[i]),AG[D.ag[i]].id,AG[D.ag[i]].nm,ENT[D.ent[i]].nm,SMN[D.sm[i]],RV.PTC[D.pt[i]],seg.join('-'),fl.join('/'),dy.join('/'),CLS[D.ci[i]].c,RV.CUR[D.cur[i]],f,q,t,a,D.pd[i],D.cm[i],D.au[i]?D.AUTH[D.au[i]].id:'']);}
  U.dl('Liberaura_Revenue_판매자료_표준양식.csv',rows);};

/* ── 거래 조회 ── */
const STP={O:'',F:'ok',R:'',N:'amb',X:'',W:'red'};
const cpPills=(D,S,i)=>{if(RV.held(D,S,i))return '<span class="pill amb">보류</span>';const c={};let h='';for(let k=0;k<D.nc[i];k++){const s=RV.cst(D,S,i,k);c[s]=(c[s]||0)+1;}for(const s in c)h+=`<span class="pill ${STP[s]}">${RV.STN[s]}${D.nc[i]>1?' '+c[s]:''}</span> `;return h;};
U.tripTxt=(D,i)=>{const h=RV.halfOf(D,i),p=[apN(segInfo(D.sg[0][i]).org)];for(let k=0;k<h;k++)p.push(apN(segInfo(D.sg[k][i]).dst));return p.join(' → ')+(D.ow[i]?' (편도)':' (왕복)');};
PAGES.tx=()=>{const {D,S}=A,F=P.tx,T0=D.T,f={};
  if(F.t)f.t=F.t;if(F.cont)f.cont=F.cont;if(F.rt!=='')f.rt=+F.rt;if(F.sm!=='')f.sm=+F.sm;if(F.st)f.st=F.st;
  if(F.per==='7')f.from=T0-6;else if(F.per==='m0')f.from=ymFirst(D.M0);else if(F.per==='m1'){f.from=ymFirst(D.M0-1);f.to=ymLast(D.M0-1);}
  const r=RV.search(D,S,F.q,f,F.n,A.ord);const qEl=document.getElementById('findQ');if(qEl&&qEl.value!==F.q)qEl.value=F.q;
  const rows=r.rows.map(i=>{const h=RV.halfOf(D,i);return {go:'doc/'+i,c:[{raw:`<td class="hd nw" data-l="항공권 번호"><a href="#/doc/${i}">${RV.docNo(D,i)}</a></td>`},esc(RV.paxName(D,i))+` <span class="mut sm">${PTN[D.pt[i]]}</span>`,
    U.tripTxt(D,i)+`<br><span class="mut sm">${md(D.dd[0][i])}${D.ow[i]?'':' ~ '+md(D.dd[h][i])} · ${CLS[D.ci[i]].c}등급${D.sm[i]?' · '+SMN[D.sm[i]]:''}</span>`,esc(AG[D.ag[i]].nm)+`<br><span class="mut sm">발권 ${md(D.iss[i])}</span>`,D.it[i]===3?'<span class="mut">타사 수납</span>':W(D.pd[i]),cpPills(D,S,i)]};});
  const any=F.q||F.t||F.cont||F.rt!==''||F.sm!==''||F.st||F.per;
  return `<section><h1>거래 조회</h1><p class="lead">예약번호 · 항공권 번호 · 승객 성 · 판매처 이름으로 조회합니다. 거래를 선택하면 발권부터 현재까지의 처리 이력을 순서대로 표시합니다.</p>
    <div class="bar">${sel('tx.t',[['','판매처 전체'],['D','직판'],['B','BSP 여행사'],['G','총판'],['A','제휴 판매사'],['O','타사 발권']],F.t,'판매처 유형')}
      ${sel('tx.cont',[['','대륙 전체']].concat(CONTS.map(c=>[c,CONT[c]])),F.cont,'대륙')}
      ${sel('tx.rt',[['','노선 전체']].concat(ROUTES.map((x,k)=>[k,rtN(k),x.cont]).filter(x=>!F.cont||x[2]===F.cont)),F.rt,'노선')}
      ${sel('tx.sm',[['','판매 유형 전체']].concat(SMN.map((x,k)=>[k,x])),F.sm,'판매 유형')}
      ${sel('tx.st',[['','상태 전체'],['O','사용 전'],['F','탑승'],['R','환불'],['N','노쇼(미사용)'],['X','유효기간 만료'],['W','탑승 확인 대기'],['H','보류']],F.st,'상태')}
      ${sel('tx.per',[['','발권일 전체'],['7','최근 7일'],['m0','당월'],['m1','전월']],F.per,'발권 기간')}
      ${any?'<button type="button" class="btn q" data-act="txClear">조건 초기화</button>':''}</div>
    <p class="sm mut">${F.q?`「${esc(F.q)}」 — `:''}${N(r.n)}건${r.n>r.rows.length?` 중 최근 발권 ${r.rows.length}건 표시`:''}</p>
    ${tbl([{h:'항공권 번호'},{h:'승객'},{h:'여정'},{h:'판매처'},{h:'결제 금액',a:'r'},{h:'쿠폰 상태',a:'c'}],rows,{empty:'조건에 해당하는 거래가 없습니다. 검색어를 줄이거나 조건을 초기화하십시오.'})}
    ${r.n>r.rows.length&&F.n<400?`<div class="bar"><button type="button" class="btn q" data-act="set" data-k="tx.n" data-v="${F.n+40}">다음 40건</button></div>`:''}</section>`;};
ACT.txClear=()=>{P.tx={q:'',t:'',cont:'',rt:'',sm:'',st:'',per:'',n:40};U.render();};

/* ── 거래 상세 ── */
const jr=posts=>{if(!posts.length)return '';return `<details class="jr"><summary>회계 처리</summary><table><thead><tr><th>계정</th><th>차변</th><th>대변</th></tr></thead><tbody>${posts.map(p=>`<tr><td>${ACC[p.acc][1]}</td><td class="num">${p.amt>0?N(p.amt):''}</td><td class="num">${p.amt<0?N(-p.amt):''}</td></tr>`).join('')}</tbody></table></details>`;};
const fltN=c=>c.own?c.flt+'편':c.cs?c.flt+'편('+PRT[c.p].nm+' 운항)':PRT[c.p].nm+' '+c.flt+'편';
PAGES.doc=arg=>{const {D,S}=A,i=+arg;if(!(i>=0&&i<D.n))return `<section><h1>거래를 찾을 수 없습니다</h1><p><a href="#/tx">거래 조회</a></p></section>`;
  const v=RV.docView(D,S,i),a=v.ag,ow=D.ow[i],nc=D.nc[i],h=v.h,m=v.m,au=D.au[i]?D.AUTH[D.au[i]]:null,it=D.it[i],halfN=k=>ow?'':k<h?'가는 편 ':'오는 편 ';
  const val=c=>c.f+c.q+c.a,seg=c=>`${fltN(c)} ${apN(c.org)} → ${apN(c.dst)}`;
  const li=(cls,day,html,posts)=>`<li class="${cls}"><time>${day?dstr(day)+' ('+U.DW[RV.dowOf(day)]+')':'예정'}</time>${html}${posts?jr(posts):''}</li>`;
  let st='';
  for(const e of v.ev){
    if(e.t==='iss'){let f=0,q=0,t=0,an=0;for(const c of v.cp){f+=c.f;q+=c.q;t+=c.t;an+=c.a;}
      if(it===3)st+=li('',e.day,`<p><b>${U.josa(esc(a.nm),'이/가')} 발권한 항공권입니다.</b> 대금은 발권 항공사가 수납했으며, 자사 편 탑승 시 협정 요율에 따라 발권 항공사에 청구합니다.</p><p class="sm mut">발권 시점에는 자사 회계 처리가 없습니다.</p>`);
      else st+=li('',e.day,`<p><b>${esc(a.nm)} 발권.</b> 운임 ${W(f)} + 유류할증료 ${W(q)} + 세금 · 공항료 ${W(t)}${an?' + 부가서비스 '+W(an):''} = ${W(v.tot)}${D.pd[i]<v.tot?` <span class="pill red">결제 금액 ${W(D.pd[i])} — ${W(v.tot-D.pd[i])} 부족</span>`:''}</p>
        <p class="sm mut">${a.t!=='D'?`${ENT[D.ent[i]].nm}에 ${W(D.pd[i]-D.cm[i])} 청구${D.cm[i]?`(판매 수수료 ${W(D.cm[i])} 공제)`:''}. `:`결제 수단: ${ENT[D.ent[i]].nm}. `}운임 · 유류할증료${an?' · 부가서비스':''}는 선수금, 세금 · 공항료는 예수금으로 계상합니다.${it===1?' 이원 운임(두 구간 공시 운임 합계의 '+Math.round(RV.THRU*100)+'%)을 적용하고 구간 거리에 비례해 쿠폰별로 배분했습니다. 인천 환승 구간은 한국 출발 세금이 면제됩니다.':''}${au?` 승인 번호 ${au.id}(${au.pend?'미등록 — 조건 대조 전':au.nm}) 적용.`:''}</p>`,v.posts.filter(p=>p.e==='iss'));}
    else if(e.t==='chg')st+=li('',e.day,`<p><b>${ow?'':e.hk===1?'가는 편 ':'오는 편 '}탑승일 변경.</b> ${md(e.from)} → ${md(e.to)}. 변경 수수료 ${W(e.amt)}${e.adc||e.xadc?` · 운임 차액 ${W(e.adc)}${e.adc<e.xadc?` <span class="pill red">기준 ${W(e.xadc)} — ${e.adc?'과소 징수':'미징수'}</span>`:''}`:''}${AG[D.ag[i]].t==='B'?` · 교환 발권 번호 <span class="nw">${RV.exchNo(i)}</span>`:''}${D.wv[i]&&!e.amt?` <span class="pill blu">면제: ${RV.WVN[D.wv[i]]}</span>`:''}</p>${e.amt?`<p class="sm mut">변경 수수료는 선수금으로 계상하고, 변경한 구간의 탑승일(환불 · 만료 시에는 그 일자)에 수익으로 인식합니다.${v.m.cgU?' 현재 미인식 상태입니다.':''}</p>`:''}${e.adc?`<p class="sm mut">운임 차액은 새 탑승일의 공시 운임이 원래 탑승일보다 높아 추가로 징수한 금액입니다(${RV.SEAN[RV.seasOf(e.from)]} → ${RV.SEAN[RV.seasOf(e.to)]}). 선수금으로 계상한 뒤 변경된 구간의 탑승일에 여객 수입으로 인식하며, 그 구간을 환불하면 함께 환급합니다.${v.m.adU?' 현재 미인식 상태입니다.':''}</p>`:''}`,v.posts.filter(p=>p.e==='chg'));
    else if(e.t==='fl'){const c=v.cp[e.k],ps=v.posts.filter(p=>p.k===e.k&&(p.e==='fl'||p.e==='ofl'||p.e==='ob'));
      if(it===3){const cc=Math.round(c.f*PRT[D.oal[i]].isc);st+=li('',e.day,`<p><b>${seg(c)} 탑승.</b> ${esc(a.nm)}에 ${W(c.f+c.q+c.t-cc)} 청구(운임 ${W(c.f)} + 유류할증료 ${W(c.q)} + 세금 · 공항료 ${W(c.t)} − 연결 운송 수수료 ${W(cc)}).</p>`,ps);}
      else if(c.own)st+=li('',e.day,`<p><b>${seg(c)} 탑승.</b> 선수금 ${W(val(c))}을 수익으로 전환했습니다.${v.m.adc&&c.k===(D.cgk[i]===1?0:v.h)?` <span class="sm mut">변경 시 징수한 운임 차액 ${W(v.m.adc)}도 이날 여객 수입으로 인식했습니다.</span>`:''}</p>`,ps);
      else{const cc=Math.round(c.f*PRT[c.p].isc);st+=li('',e.day,`<p><b>${seg(c)} 이용(타사 운항 구간).</b> 선수금 ${W(val(c))}과 세금 ${W(c.t)} 중 ${W(val(c)-cc+c.t)}을 타사 정산 미지급금으로 전환하고, 판매 수수료 ${W(cc)}을 수익으로 인식했습니다.</p>`,ps);}}
    else if(e.t==='ns'){let un=0;for(const c of v.cp)if(c.k>=e.k)un+=val(c);st+=li('bad',e.day,`<p><b>${seg(v.cp[e.k])} 미탑승(노쇼).</b> ${nc-e.k>1?'순차 사용 원칙에 따라 이후 쿠폰도 사용할 수 없습니다. ':''}미사용 금액 ${W(un)}은 환불하거나 유효기간이 만료될 때까지 선수금으로 유지합니다.</p>`);}
    else if(e.t==='wait')st+=li('bad',e.day,`<p><b>${seg(v.cp[e.k])} 탑승 자료 수신 대기.</b> 자료가 수신되면 탑승 또는 노쇼로 확정합니다. <a href="#/in">자료 수신</a></p>`);
    else if(e.t==='rf')st+=li('',e.day,`<p><b>${e.s===1||ow?'':'오는 편 '}환불.</b> 환불액 ${W(e.amt)}${e.adc?` <span class="sm mut">(운임 차액 ${W(e.adc)} 포함)</span>`:''}${e.pen||e.nsp?` (환불 수수료 ${W(e.pen)}${e.nsp?' · 노쇼 위약금 '+W(e.nsp):''} 공제)`:D.wv[i]?` <span class="pill blu">수수료 면제: ${RV.WVN[D.wv[i]]}</span>`:e.day-D.iss[i]<=1?' <span class="pill blu">발권 후 24시간 이내 — 수수료 없음</span>':''}</p>`,v.posts.filter(p=>p.e==='rf'));
    else if(e.t==='exp'){let un=0,tx=0;for(const c of v.cp)if(c.st==='X'){un+=val(c);tx+=c.t;}st+=li('',e.day,`<p><b>유효기간(발권일부터 1년) 만료.</b> 선수금 잔액 ${W(un)}을 만료 항공권 수입으로 전환했습니다. 세금 · 공항료 ${W(tx)}은 예수금으로 유지합니다.</p>`,v.posts.filter(p=>p.e==='exp'));}
  }
  for(const c of v.cp)if(c.st==='O')st+=li('fut',0,`<p><b>${seg(c)} ${md(c.day)} 탑승 예정.</b> ${it===3?'탑승 시 발권 항공사에 청구합니다.':c.own?`선수금 ${W(val(c))}을 탑승일에 수익으로 전환합니다.`:`탑승일에 타사 정산 미지급금으로 전환합니다.`}</p>`);
  {let un=0;for(const c of v.cp)if(c.st==='N')un+=val(c);if(un)st+=li('fut',0,`<p>미사용 금액 ${W(un)}은 ${dstr(D.iss[i]+365)}에 만료됩니다.</p>`);}
  const segs=[{nm:'수익',v:m.rev,c:'rev'},{nm:'만료 수익',v:m.exp,c:'exp'},{nm:'수수료 수입',v:Math.max(0,m.fee),c:'fee'},{nm:'타사 지급',v:m.oal,c:'oal'},{nm:'선수금',v:m.un,c:'un'},{nm:'세금 · 공항료',v:m.tax,c:'tax'},{nm:'환불',v:m.rf,c:'rf'}].filter(x=>x.v>0);
  const fsH=v.fs.map(f=>U.fdCard(f,true)).join('');
  const head=`<section><p class="sm"><a href="#/tx">← 거래 조회</a></p>
    <div class="dochd"><h1>${esc(RV.paxName(D,i))}</h1><span class="mut">${PTN[D.pt[i]]}${D.pt[i]?' · 탑승일 기준 만 '+D.age[i]+'세':''}</span><span class="pill ${it?'blu':''}">${SMN[D.sm[i]]}</span>${v.hd?'<span class="pill amb">보류 — 장부 미반영</span>':''}</div>
    <div class="kv"><span>항공권 번호 <b>${RV.docNo(D,i)}</b></span><span>예약번호 <b>${RV.pnrCode(D.pnr[i])}</b></span><span>여정 <b>${U.tripTxt(D,i)}</b></span><span>판매처 <b>${esc(a.nm)}</b> <span class="sm mut">${AGT[a.t]}</span></span><span>${T('정산처')} <b>${ENT[D.ent[i]].nm}</b></span><span>통화 <b>${RV.CUR[D.cur[i]]}</b></span><span>등급 <b>${CLS[D.ci[i]].c}</b> <span class="sm mut">${BRN[CLS[D.ci[i]].br]}</span></span></div>
    ${v.hd?'<p class="note">이 거래는 자료 수신 화면에서 보류 중이므로 선수금 · 매출채권에 반영하지 않았습니다. <a href="#/in">자료 수신</a></p>':
      it===3?`<p class="note">타사 발권 항공권입니다. 자사 구간 탑승분 ${W(m.rev+m.tax)}(세금 포함)을 ${esc(a.nm)}에 청구하며, ${T('타사 정산')}으로 회수합니다.</p>`:
      `<div class="mflow"><h3>결제 금액 <b>${W(m.paid)}</b>의 현재 구성</h3>${band(segs,{min:.2,fmt:W})}</div>`}</section>`;
  const cpS=`<section><h2>쿠폰</h2><div class="cps">${v.cp.map(c=>`<div class="cp"><header><h3 data-flt>${halfN(c.k)}${fltN(c)}<br><span class="sm mut">${apN(c.org)} → ${apN(c.dst)}</span></h3><span>${c.own?'':`<span class="pill blu">${c.cs?'공동운항':'타사 운항'}</span> `}<span class="pill ${STP[c.st]}">${RV.STN[c.st]}</span></span></header>
      <dl><dt>탑승일</dt><dd>${dstr(c.day)} (${U.DW[RV.dowOf(c.day)]})</dd><dt>운임</dt><dd>${W(c.f)}${m.adc&&c.k===(D.cgk[i]===1?0:v.h)?` <span class="sm mut">+ 차액 ${W(m.adc)}</span>`:''}</dd><dt>유류할증료</dt><dd>${W(c.q)}</dd>${c.a?`<dt>부가서비스</dt><dd>${W(c.a)}</dd>`:''}<dt>세금 · 공항료</dt><dd>${W(c.t)}</dd></dl></div>`).join('')}</div></section>`,X=U.X25,fx=U.fxDoc?U.fxDoc(i):'';
  /* v0.22.0: 요약 · 이력 · 회계 · 교환 · 배분 · 심사 탭(ui_x25.js) */
  return head+X.docTabs(i,[['sum','요약','',cpS],['his','이력','',`<section><h2>처리 이력</h2><ol class="story">${st}</ol></section>`],['gl','회계','',X.docGl(v)],['ex','교환','',X.docEx(i,v)],['pro','배분','',U.proDoc?U.proDoc(i):''],['aud','심사',v.fs.length||'',fx+(fsH?`<section><h2>심사 적발 내역</h2>${fsH}</section>`:'')]]);};
})();
