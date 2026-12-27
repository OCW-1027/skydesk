/* SkyDesk Revenue — v0.15.0 화면
   ① 공휴일 달력(기준 정보)  ② 운임 배분 명세(정산) + 항공권 상세의 배분 명세  ③ 화물 정산  ④ 마일리지 이연수익  ⑤ 상품권 선수금 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,AGS,ENT,EI,PRT,OSEG,ROUTES,CLS,CTRY,dstr,dnum,dowOf,ymFirst,ymLast,ymOf,segInfo}=RV;
const {esc,N,W,WK,md,mdw,ymK,tbl,segSel,A,P,ACT,apN,DW}=U;
const me=()=>U.me(),hq=()=>me().unit==null,uT=id=>U.uOf(id).nm;
const canAd=()=>hq()&&U.lv('adm')>=2,canS=()=>hq()&&U.lv('settle')>=2,canA=()=>hq()&&U.lv('acct')>=2;
const pill=(c,t)=>`<span class="pill ${c}">${t}</span>`,dw=d=>dstr(d)+' ('+DW[dowOf(d)]+')',csvBtn='<button type="button" class="btn g" data-act="gridCsv">CSV</button>';
const err=(f,m)=>{const p=f.querySelector('.ferr');if(p){p.textContent=m;p.hidden=false;}};
const EM={perm:'처리 권한이 없습니다.',cc:'대상 국가가 아닙니다.',day:'내일 이후 2027년 말까지의 날짜만 수정할 수 있습니다. 지난 날짜의 입금 기한은 변경하지 않습니다.',wk:'토요일 · 일요일은 이미 은행 휴무일입니다.',nm:'공휴일 이름을 입력하십시오.',why:'사유를 입력하십시오.',same:'이미 적용된 상태입니다.',
  none:'대상을 찾을 수 없습니다.',done:'이미 처리된 건입니다.',buyer:'구매처를 입력하십시오.',amt:'금액은 10만 원 이상 5억 원 이하, 만 원 단위로 입력하십시오.'};
const run=(fn,msg)=>{const T2=JSON.parse(JSON.stringify(A.S)),r=fn(T2);if(!r||r.err){U.toast(EM[r&&r.err]||'처리하지 못했습니다.');return false;}U.act(msg,S=>fn(S));return true;};
let WCB=null;
const whyF=(ttl,btn,cb,lead,ph)=>{WCB=cb;U.sheet(`<h2 id="sheetT">${ttl}</h2>${lead?`<p class="sm">${lead}</p>`:''}<form id="x15W" novalidate><label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="120" placeholder="${ph||''}"></div></label><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">${btn}</button></div></form>`);};
const hn=nm=>U.lang&&U.lang()==='en'&&RV.HOLE[nm]?RV.HOLE[nm]:nm;      /* 공휴일 이름: 영문 화면에서는 영문 표기 */
const months=(n)=>{const ms=[];for(let m=A.D.M0-(n||3);m<=A.D.M0;m++)ms.push([m,ymK(m)]);return ms;};
const segTxt=sg=>{const g=segInfo(sg);return apN(g.org)+' → '+apN(g.dst);};

/* ───────── ① 공휴일 달력 ───────── */
P.hol=P.hol||{c:'KR'};
const unitsOf=cc=>AGS.BRL.filter(k=>AG[k].pos===cc).map(k=>AG[k].nm);
U.holNote=(ag,day,due)=>{const cc=AG[ag].pos||'KR',ns=[];for(let d=day+1;d<due;d++){const w=dowOf(d),nm=RV.holName(cc,d);if(nm&&w!==0&&w!==6)ns.push(md(d)+' '+hn(nm));}return ns.length?` <span class="sm mut">현지 공휴일 제외</span> <span class="sm mut">${esc(ns.join(' · '))}</span>`:'';};
const vHol=()=>{const {D,S}=A,T0=D.T,cc=RV.HOLB[P.hol.c]?P.hol.c:'KR',E=canAd(),from=ymFirst(D.M0-1),to=Math.min(RV.HOL1,ymLast(D.M0+6)),list=RV.holList(S,cc,from,to),log=(S.ops&&S.ops.hol&&S.ops.hol.log)||[],us=unitsOf(cc);
  let n30=0;for(let d=T0;d<=T0+30;d++){const w=dowOf(d);if(w!==0&&w!==6&&RV.holName(cc,d))n30++;}
  const rows=list.map(x=>{const w=dowOf(x.d),wk=w===0||w===6,fut=x.d>T0;
    return [{raw:`<td class="hd nw" data-l="날짜"><b>${dw(x.d)}</b></td>`},esc(hn(x.nm)),x.off?pill('amb','해제 — 영업일'):x.base?(x.e?pill('blu','복원'):'기본 달력'):pill('blu','추가'),wk?'<span class="mut">주말(영향 없음)</span>':x.off?'<span class="mut">—</span>':fut?`다음 영업일 ${md(RV.holNext(cc,x.d))}`:'<span class="mut">지남</span>',
      E&&fut&&!wk?(x.off?`<button type="button" class="btn q" data-act="holOn" data-d="${x.d}">공휴일로 복원</button>`:x.base?`<button type="button" class="btn q" data-act="holOff" data-d="${x.d}">영업일로 변경</button>`:`<button type="button" class="btn q" data-act="holOff" data-d="${x.d}">삭제</button>`):''];});
  /* 앞으로 14일: 나라별 공휴일과 영향을 받는 판매 부서 */
  const soon=[];for(const c of RV.HOLC){const un=unitsOf(c);if(!un.length)continue;for(let d=T0;d<=T0+14;d++){const w=dowOf(d),nm=RV.holName(c,d);if(nm&&w!==0&&w!==6)soon.push({d,c:[{raw:`<td class="hd nw" data-l="날짜"><b>${mdw(d)}</b></td>`},CTRY[c],esc(hn(nm)),esc(un.join(' · ')),`${md(d)} → <b>${mdw(RV.holNext(c,d))}</b>`]});}}
  soon.sort((a,b)=>a.d-b.d);
  const form=E?`<form id="holF" data-cc="${cc}" novalidate><div class="dsf"><label class="fld2"><span>날짜</span><div><input type="date" name="d" min="${dstr(T0+1)}" max="${dstr(RV.HOL1)}"></div><small>내일 이후 평일</small></label>
      <label class="fld2"><span>공휴일 이름</span><div><input type="text" name="nm" maxlength="30" placeholder="예: 임시 공휴일, 은행 전산 점검 휴무"></div></label>
      <label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="120" placeholder="예: 현지 정부 임시 공휴일 지정 공고"></div></label></div>
      <p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">${CTRY[cc]} 공휴일 추가</button></div></form>`:'<p class="note">공휴일 추가 · 해제는 시스템 관리 권한이 있는 본사 사용자가 합니다.</p>';
  return `<div class="bar">${segSel('hol.c',RV.HOLC.map(c=>[c,CTRY[c]]),cc)}</div>
    ${U.sumBar([['대상 국가',N(RV.HOLC.length)+'개국','판매 부서가 있는 나라'],[CTRY[cc]+' 판매 부서',N(us.length)+'개',us.join(' · ')],['앞으로 30일',N(n30)+'일','평일 공휴일'],['달력 변경',N(log.length)+'건','추가 · 해제 이력']])}
    <section><h2>${CTRY[cc]} 공휴일 <span class="sm mut">${ymK(D.M0-1)} ~ ${ymK(ymOf(to))}</span></h2>
      ${tbl([{h:'날짜',cls:'nw'},{h:'이름'},{h:'구분',a:'c'},{h:'현금 입금 기한',a:'c'},{h:'처리',a:'c'}],rows,{empty:'이 기간에 등록된 공휴일이 없습니다.'})}</section>
    <section><h2>공휴일 추가</h2>${form}</section>
    <section><h2>앞으로 14일 — 지점 현지 공휴일</h2>${tbl([{h:'날짜',cls:'nw'},{h:'국가',a:'c'},{h:'공휴일'},{h:'판매 부서'},{h:'입금 기한 이동',a:'c'}],soon.map(x=>x.c),{empty:'앞으로 14일 안에 평일 공휴일이 없습니다.'})}</section>
    ${log.length?`<section><h2>변경 이력</h2>${tbl([{h:'처리일',a:'c',cls:'nw'},{h:'국가',a:'c'},{h:'대상 날짜',a:'c',cls:'nw'},{h:'내용',a:'c'},{h:'이름'},{h:'사유'},{h:'처리자'}],log.slice(0,30).map(l=>[mdw(l.at),CTRY[l.cc],dw(l.d),l.on?pill('blu','공휴일 지정'):pill('amb','영업일로'),esc(hn(l.nm||'')),esc(l.why),uT(l.by)]))}</section>`:''}
    <p class="sm mut">현금 · 계좌이체 수납분의 입금 기한은 판매 부서가 있는 나라의 <b>다음 은행 영업일</b>입니다. 토 · 일요일과 이 달력의 공휴일을 제외합니다. 본사의 「기준 영업일」(판매 보고 검증 대상일)은 한국 달력을 따릅니다. 기본 달력은 2026년 12월 현재 각국이 공고한 2026년 9월 ~ 2027년 공휴일을 등록한 것으로, 은행 휴무일은 지역 · 은행에 따라 다를 수 있으므로 지점에 확인한 뒤 수정해 사용합니다. 중국의 조정 근무일(주말 근무)은 반영하지 않습니다. 달력은 내일 이후 날짜만 수정할 수 있어, 이미 지난 입금 기한과 장부는 변경되지 않습니다. 정산 회차(BSP · ARC · 카드 · 간편결제 · 해외 카드 · 제휴 판매사 · 총판)의 입금 예정일은 <b>본사(한국) 달력</b>을 따라, 한국 달력에서 공휴일을 추가 · 해제하면 앞으로의 입금 예정일이 다음 영업일로 조정되거나 원래 날짜로 복원됩니다. 화물 회차는 한국 기본 달력(추가 · 해제 미반영), 타사 정산(익월 25일) · 세금 납부(익월 20일)는 고정일입니다.</p>`;};
ACT.holOff=d=>{if(!canAd()){U.toast(EM.perm);return;}const cc=P.hol.c,day=+d.d,nm=RV.holName(cc,day);whyF('영업일로 변경','영업일로 변경',w=>run(S=>RV.holAct(A.D,S,{cc,day,on:0,why:w},me().id),`공휴일을 영업일로 변경했습니다 — ${CTRY[cc]} ${dstr(day)}`),`<b>${CTRY[cc]} · ${dw(day)} · ${esc(hn(nm))}</b><br>현지 은행이 해당일에 영업하는 경우 영업일로 변경합니다. 변경하면 해당일도 입금 기한이 될 수 있습니다.`,'예: 현지 은행 영업 확인');};
ACT.holOn=d=>{if(!canAd()){U.toast(EM.perm);return;}const cc=P.hol.c,day=+d.d,x=RV.holList(A.S,cc,day,day)[0];if(!x)return;whyF('공휴일로 복원','공휴일로 복원',w=>run(S=>RV.holAct(A.D,S,{cc,day,on:1,nm:x.nm,why:w},me().id),`공휴일로 복원했습니다 — ${CTRY[cc]} ${dstr(day)}`),`<b>${CTRY[cc]} · ${dw(day)} · ${esc(hn(x.nm))}</b>`,'예: 변경 취소');};
document.addEventListener('submit',e=>{const f=e.target;
  if(f.id==='x15W'){e.preventDefault();const w=f.elements.why.value.trim(),c=WCB;if(!c)return;if(!w){err(f,EM.why);return;}WCB=null;U.sheetX();c(w);return;}
  if(f.id==='holF'){e.preventDefault();const cc=f.dataset.cc,v=f.elements.d.value,nm=f.elements.nm.value.trim(),why=f.elements.why.value.trim();if(!/^\d{4}-\d\d-\d\d$/.test(v)){err(f,'날짜를 선택하십시오.');return;}
    const o={cc,day:dnum(v),on:1,nm,why},T2=JSON.parse(JSON.stringify(A.S)),r=RV.holAct(A.D,T2,o,me().id);if(r.err){err(f,EM[r.err]||'처리하지 못했습니다.');return;}
    U.act(`공휴일로 등록했습니다 — ${CTRY[cc]} ${v}`,S=>RV.holAct(A.D,S,o,me().id));return;}
  if(f.id==='gvF'){e.preventDefault();const av=String(f.elements.amt.value).trim();if(!/^(\d{1,3}(,\d{3})+|\d+)$/.test(av)){err(f,EM.amt);return;}      /* 숫자만 또는 세 자리마다 쉼표(부호 · 소수 · 잘못된 쉼표는 거절, R30-02) */
    const o={buyer:f.elements.buyer.value,amt:+av.replace(/,/g,''),memo:f.elements.memo.value},T2=JSON.parse(JSON.stringify(A.S)),r=RV.gvSell(A.D,T2,o,me().id);if(r.err){err(f,EM[r.err]||'처리하지 못했습니다.');return;}
    U.sheetX();U.act(`상품권 판매를 등록했습니다 — ${W(o.amt)}`,S=>RV.gvSell(A.D,S,o,me().id));}});

/* ───────── ② 운임 배분 명세 ───────── */
const BASN={MPA:'MPA',SPA:'SPA',INT:'내부 배분'},BASP={MPA:'blu',SPA:'',INT:''};
const ruleOf=(s,r)=>r.virt?`PF ${N(r.pf)}`:s.basis==='MPA'?`PF ${N(r.pf)}`:s.basis==='INT'?`거리 ${N(r.km)}km`:r.fix?'정액(등급별)':r.pct?`정률 ${Math.round(r.pct*100)}%`:'공시 운임';
U.proDoc=i=>{const D=A.D,s=RV.proOf(D,i);if(!s)return '';const pn=s.p?PRT[s.p].nm:'';
  const body=s.comps.map((c,j)=>{const rows=c.rows.map(r=>{const g=segInfo(r.sg);return [{raw:`<td class="hd" data-l="구간"><b>${apN(g.org)} → ${apN(g.dst)}</b>${r.virt?' <span class="sm mut">발권 항공사 구간</span>':''}</td>`},r.own?'자사':esc(PRT[g.p].nm),N(r.km)+'km',ruleOf(s,r),W(r.amt),r.virt?'<span class="mut">—</span>':r.booked===r.amt?W(r.booked):`<span class="neg">${W(r.booked)}</span>`];});
    const sum=c.rows.reduce((t,r)=>t+r.amt,0);
    return `<h3>${s.comps.length>1?(s.it===3?`구간 ${j+1}`:j?'오는 편':'가는 편')+' — ':''}${c.tf?`통과 운임 ${W(c.tf)}`:'구간 운임'} <span class="sm mut">${mdw(c.day)} 탑승 기준</span></h3>${tbl([{h:'구간'},{h:'운항 항공사',a:'c'},{h:'거리',a:'r'},{h:'배분 기준',a:'c'},{h:'배분액',a:'r'},{h:'장부 운임',a:'r'}],rows,{cls:'plain',foot:c.tf?['합계','','','',W(sum),'']:null})}`;}).join('');
  const why=s.basis==='MPA'?`통과 운임을 구간 배분 계수(PF) 비례로 나눕니다. 타사 몫 = 통과 운임 × 타사 PF ÷ PF 합계(원 단위 반올림), 자사 몫 = 나머지.${s.it===3?' 발권 항공사의 통과 운임과 타사 구간은 수신 자료의 운임 계산란에서 읽은 것으로 가정한 가상 값입니다.':''}`
    :s.basis==='SPA'?(s.it===3?`${esc(pn)}와의 특별 배분 협정에 따라 자사 구간은 공시 기준 운임(K 등급)의 ${Math.round(RV.SPAK*100)}%를 받습니다.`:`${esc(pn)}와의 특별 배분 협정에 따라 타사 구간은 등급별 정액, 자사 구간은 공시 운임입니다.`)
    :'자사 구간끼리의 이원 운임은 타사 정산 대상이 아니며, 노선별 수입을 나누기 위해 거리 비례로 배분합니다.';
  return `<section><h2>운임 배분 명세 <span class="sm mut">${RV.PRON[s.basis]}${pn?' · '+esc(pn):''}</span> ${s.ok?pill('ok','장부와 일치'):s.vio?pill('red','운임 미달 발권 — 심사 대상'):pill('red','차이')}</h2>${body}
    <p class="sm mut">${why} 유류할증료 · 세금은 배분하지 않고 구간별 금액을 그대로 적용합니다. <span>${s.basis==='SPA'?'외화 판매분은 구간 운임마다 거래 통화 단위로 올림한 뒤 원화로 환산합니다.':'계산 순서: 통과 운임을 거래 통화 단위로 올림해 원화로 환산 → 구간별로 배분. 반올림 단수는 '+(s.basis==='MPA'?'자사 몫':'둘째 구간')+'에 포함합니다.'}</span>${!s.ok&&s.vio?' 이 항공권은 공시 운임보다 낮게 발권되어 장부 운임이 명세와 다르며, 차액은 심사 적발 건으로 청구합니다.':''} <a href="#/st-pro">운임 배분 명세</a></p></section>`;};
P.pro=P.pro||{m:0,t:'sum',b:''};
const vPro=()=>{const D=A.D,ms=months(3);if(!ms.some(x=>x[0]===+P.pro.m))P.pro.m=D.M0;const m=+P.pro.m,t=P.pro.t==='rate'?'rate':'sum',R=RV.proSum(D),bf=P.pro.b;
  const head=`<div class="bar">${segSel('pro.t',[['sum','배분 대조'],['rate','협정 · 계수']],t)}</div>`;
  if(t==='rate'){const mp=PRT.map((p,k)=>p&&p.pro==='MPA'?k:0).filter(Boolean),gate=new Set();OSEG.forEach(o=>{if(mp.includes(o.p))gate.add(o.a);});
    const pf=[];ROUTES.forEach(r=>{if(gate.has(r.b))pf.push(['인천 – '+apN(r.b),'자사',N(r.km)+'km',N(RV.pfOf(r.km)),(RV.pfOf(r.km)/r.km).toFixed(2)]);});OSEG.forEach(o=>{if(mp.includes(o.p))pf.push([apN(o.a)+' – '+apN(o.b),esc(PRT[o.p].nm),N(o.km)+'km',N(RV.pfOf(o.km)),(RV.pfOf(o.km)/o.km).toFixed(2)]);});
    const ag=PRT.slice(1).map(p=>[`<b>${esc(p.nm)}</b> <span class="sm mut">${p.kind}</span>`,p.pro==='MPA'?pill('blu','MPA'):pill('','SPA'),p.pro==='MPA'?'통과 운임 × PF 비례':'타사 구간 정액(등급별)',p.pro==='MPA'?'발권사 통과 운임 × PF 비례':`자사 공시 기준 운임(K 등급)의 ${Math.round(RV.SPAK*100)}%`,(p.isc*100).toFixed(0)+'%']);
    const sp=OSEG.filter(o=>PRT[o.p].pro==='SPA').map(o=>[apN(o.a)+' – '+apN(o.b),esc(PRT[o.p].nm),W(o.base),'기준 금액 × 등급 비율 × 승객 유형']);
    return `${head}<section><h2>제휴 항공사별 배분 기준</h2>${tbl([{h:'제휴 항공사'},{h:'협정',a:'c'},{h:'자사 발권 · 타사 구간'},{h:'타사 발권 · 자사 구간'},{h:'수수료율',a:'c'}],ag)}
      <p class="sm mut">특별 배분 협정(SPA)이 있는 항공사는 그 요율을 먼저 적용하고, 없으면 다자간 배분 협정(MPA)의 구간 배분 계수로 통과 운임을 나눕니다. 수수료율은 배분한 운임에 적용하는 타사 구간 판매 수수료 · 연결 운송 수수료(ISC)입니다.</p></section>
      <section><h2>MPA 구간 배분 계수(PF) <span class="sm mut">가상 계수</span></h2>${tbl([{h:'구간'},{h:'운항 항공사',a:'c'},{h:'거리',a:'r'},{h:'PF',a:'r'},{h:'km당',a:'r'}],pf)}
      <p class="sm mut">통과 운임 = (자사 구간 기준 운임 + 타사 구간 기준 운임) × ${Math.round(RV.THRU2*100)}% × 등급 비율 × 시즌 × 승객 유형. 타사 몫 = 통과 운임 × 타사 PF ÷ (자사 PF + 타사 PF). 계수는 거리의 0.75제곱에 비례하도록 만든 가상 값으로, 짧은 구간일수록 km당 계수가 커지는 성질만 실제 배분 계수와 같습니다. 실제 계수는 배분 기관이 구간별로 공시합니다.</p></section>
      <section><h2>SPA 타사 구간 정액</h2>${tbl([{h:'구간'},{h:'제휴 항공사'},{h:'기준 금액(K 등급 성인)',a:'r'},{h:'적용',a:'c'}],sp)}</section>`;}
  const gs=[...R.by.values()].filter(g=>g.m===m).sort((a,b)=>'MSI'.indexOf(a.basis[0])-'MSI'.indexOf(b.basis[0])||a.p-b.p),tot={n:0,tf:0,own:0,oal:0,diff:0};gs.forEach(g=>{tot.n+=g.n;tot.own+=g.own;tot.oal+=g.oal;tot.diff+=g.diff;});
  const list=[];for(let j=0;j<D.n&&list.length<400;j++){const i=A.ord[j];if(!D.it[i]||D.old[i]||ymOf(D.iss[i])!==m)continue;const s=RV.proOf(D,i);if(!s||(bf&&s.basis!==bf))continue;list.push(s);}
  const rows=list.slice(0,P.gn).map(s=>{const i=s.i;let tf=0,own=0,oal=0;for(const c of s.comps){tf+=c.tf;for(const r of c.rows){if(r.virt)continue;if(r.own)own+=r.booked;else oal+=r.booked;}}
    return {go:'doc/'+i,c:[{raw:`<td class="hd nw" data-l="항공권 번호"><a href="#/doc/${i}">${RV.docNo(D,i)}</a></td>`},md(D.iss[i]),RV.SMN[D.sm[i]],s.p?esc(PRT[s.p].nm):'—',pill(BASP[s.basis],BASN[s.basis]),tf?W(tf):'—',W(own),oal?W(oal):'—',s.ok?pill('ok','일치'):pill('red','운임 미달')]};});
  return `${head}<div class="bar">${segSel('pro.m',ms,m)}</div>
    ${U.sumBar([['대조 대상',N(R.n)+'건','타사 연결 · 타사 발권 · 자사 이원(전 기간)'],['장부와 일치',N(R.ok)+'건'],['운임 미달 발권',N(R.vio)+'건','심사 적발 건 — 명세와 다름'],['그 밖의 차이',N(R.bad)+'건',R.bad?'확인 필요':'없음']])}
    <section><h2>${ymK(m)} 발권분 — 협정 · 제휴 항공사별</h2>${tbl([{h:'배분 기준',a:'c'},{h:'제휴 항공사'},{h:'항공권',a:'r'},{h:'자사 몫',a:'r'},{h:'타사 몫',a:'r'},{h:'명세와 다른 건',a:'r'}],gs.map(g=>[pill(BASP[g.basis],BASN[g.basis]),g.p?esc(PRT[g.p].nm):'자사 구간끼리(이원)',N(g.n)+'건',W(g.own),g.oal?W(g.oal):'—',g.diff?`<span class="neg">${N(g.diff)}건</span>`:'0']),{foot:['합계','',N(tot.n)+'건',W(tot.own),W(tot.oal),N(tot.diff)+'건'],empty:'해당 월에 발권한 대상 항공권이 없습니다.'})}</section>
    <section><h2>항공권별 명세</h2><div class="bar">${segSel('pro.b',[['','전체'],['MPA','MPA'],['SPA','SPA'],['INT','내부 배분']],bf)}</div>
      ${tbl([{h:'항공권 번호',cls:'nw'},{h:'발권일',a:'c'},{h:'유형',a:'c'},{h:'제휴 항공사'},{h:'기준',a:'c'},{h:'통과 운임',a:'r'},{h:'자사 몫',a:'r'},{h:'타사 몫',a:'r'},{h:'대조',a:'c'}],rows,{empty:'해당 조건의 항공권이 없습니다.'})}${U.more(list.length)}</section>
    <p class="sm mut">타사와 운임을 나누는 항공권(타사 연결 · 타사 발권)과 자사 구간만 환승하는 이원 항공권을 대상으로, 협정 요율과 계수로 쿠폰 운임을 다시 계산해 장부의 쿠폰 운임과 건별로 대조합니다. 타사 몫은 탑승일에 <a href="#/st-ich">타사 정산</a> 미지급금이 되고, 타사 발권분의 자사 몫은 탑승일에 청구합니다. 제휴 항공사가 보낸 청구서가 이 계산과 다르면 <a href="#/st-rej">타사 청구 이의</a>에서 처리합니다. 행을 선택하면 항공권 상세의 배분 명세를 표시합니다. 협정 · 계수 · 금액은 모두 가상입니다.</p>`;};

/* ───────── ③ 화물 정산 ───────── */
P.cgo=P.cgo||{m:0,t:'bat'};
const chN=b=>b.ch==='CASS'?'CASS 한국':esc(RV.CGA[b.ag].nm);
const cgSt=(b,T0)=>b.st==='ok'?pill('ok','입금 완료'):b.st==='late'?pill('red',`미입금 ${N(T0-b.due)}일 경과`):pill('','입금 대기');
const vCgo=()=>{const {D,S,L}=A,T0=D.T,C=RV.cgo(D),X=L.x15.cg,ms=months(3);if(!ms.some(x=>x[0]===+P.cgo.m))P.cgo.m=D.M0;const m=+P.cgo.m,t=['bat','awb','cca'].includes(P.cgo.t)?P.cgo.t:'bat',E=canS();
  const aw=C.awbs.filter(a=>ymOf(a.day)===m),kg=aw.reduce((s,a)=>s+a.wt,0),rev=aw.reduce((s,a)=>s+a.wc+a.sur,0),op=X.ccas.filter(c=>c.st==='open');
  const head=`<div class="bar">${segSel('cgo.m',ms,m)}</div>${U.sumBar([[ymK(m)+' 운송장',N(aw.length)+'건',N(Math.round(kg/100)/10)+'톤'],['화물 수입',WK(rev),'운임 + 할증료 — 운송일 인식'],['화물 매출채권',WK(L.x15.cgAr),'입금 대기 · 미입금 회차'],['CCA 발행 대기',N(op.length)+'건',op.length?W(op.reduce((s,c)=>s+c.r.delta,0)):'없음']])}
    <div class="bar">${segSel('cgo.t',[['bat','정산 회차'],['awb','운송장',aw.length],['cca','재계량 · CCA',op.length||null]],t)}${t==='awb'?csvBtn:''}</div>`;
  if(t==='awb'){const rows=aw.slice().sort((a,b)=>b.day-a.day||(a.no<b.no?-1:1));A.gridCsv=[`Liberaura_Revenue_화물운송장_${RV.ymStr(m)}.csv`,[['운송장번호','운송일','구간','대리점','품목','중량kg','요율','운임','할증료','수수료']].concat(rows.map(a=>[a.no,dstr(a.day),segTxt(a.rt*2+a.dir),RV.CGA[a.ag].nm,RV.CGC[a.cm].nm,a.wt,a.rate,a.wc,a.sur,a.comm]))];
    return head+tbl([{h:'운송장 번호',cls:'nw'},{h:'운송일',a:'c'},{h:'구간'},{h:'대리점'},{h:'품목',a:'c'},{h:'중량',a:'r'},{h:'요율(kg)',a:'r'},{h:'운임',a:'r'},{h:'할증료',a:'r'},{h:'합계',a:'r'}],rows.slice(0,P.gn).map(a=>[{raw:`<td class="hd nw" data-l="운송장 번호"><b>${a.no}</b></td>`},md(a.day),`${ROUTES[a.rt].f[a.dir]}편 ${segTxt(a.rt*2+a.dir)}`,esc(RV.CGA[a.ag].nm),RV.CGC[a.cm].nm,N(a.wt)+'kg',N(a.rate),W(a.wc),W(a.sur),`<b>${W(a.wc+a.sur)}</b>`]),{empty:'해당 월의 운송장이 없습니다.'})+U.more(rows.length)+
      `<p class="sm mut">운임 = 중량 × kg당 요율 × 품목 계수(최저 ${W(RV.CG_MIN)}). 요율은 거리와 중량 단계(${RV.CGW.map(b=>b[0]+'kg 이상 '+Math.round(b[1]*100)+'%').join(' · ')})로 정하고 인천 도착편은 80%입니다. 할증료 = 유류할증료(거리별 kg당 330 · 660 · 990원) + 보안 수수료(kg당 ${N(RV.CG_SEC)}원) + 위험물 취급 수수료. 운송장 번호의 마지막 자리는 앞 7자리를 7로 나눈 나머지(검증 숫자)입니다. 모두 가상 자료입니다.</p>`;}
  if(t==='cca'){const rows=X.ccas.slice().sort((a,b)=>(a.st==='open'?0:1)-(b.st==='open'?0:1)||b.r.a.day-a.r.a.day).map(c=>{const r=c.r,a=r.a;
      return [{raw:`<td class="hd nw" data-l="운송장 번호"><b>${r.no}</b></td>`},md(a.day),esc(RV.CGA[a.ag].nm),`${N(a.wt)}kg → <b>${N(r.w2)}kg</b>`,W(a.wc+a.sur),`<b>${W(r.delta)}</b>`,c.st==='open'?pill('amb','발행 대기'):c.st==='issued'?pill('blu',`${c.id} · ${md(c.day)}`):pill('ok',`발행 ${md(c.day)}`),
        c.st==='open'?(E?`<button type="button" class="btn q" data-act="ccaGo" data-no="${r.no}">CCA 발행</button>`:''):c.st==='issued'&&c.day===T0&&E?`<button type="button" class="btn q" data-act="ccaX" data-no="${r.no}">취소</button>`:''];});
    return head+tbl([{h:'운송장 번호',cls:'nw'},{h:'운송일',a:'c'},{h:'대리점'},{h:'신고 → 재계량 중량',a:'c'},{h:'당초 청구',a:'r'},{h:'정정 차액',a:'r'},{h:'상태',a:'c'},{h:'처리',a:'c'}],rows,{empty:'재계량 차이 건이 없습니다.'})+
      `<p class="sm mut">터미널에서 재계량한 중량이 운송장의 신고 중량보다 크면 그 중량으로 운임 · 할증료를 다시 계산해 차액을 CCA(운임 정정 통지)로 대리점에 청구합니다. 발행일에 화물 매출채권과 화물 운임 수입을 차액만큼 늘리고, 발행한 날이 속한 CASS 회차의 청구에 포함합니다. 최근 20일 안의 건만 발행 대기로 표시하고, 그 이전 건은 재계량 5일 뒤 발행한 것으로 가정한 가상 자료입니다. 발행은 정산 처리 권한이 있는 본사 사용자가 하며, 발행 당일에만 취소할 수 있습니다.</p>`;}
  const rows=X.bat.filter(b=>ymOf(b.end)===m||b.st!=='ok').map(b=>[{raw:`<td class="hd" data-l="정산처"><b>${chN(b)}</b></td>`},md(b.from)+' ~ '+md(b.to),N(b.n)+'건',N(Math.round(b.kg/100)/10)+'톤',`<b>${W(b.amt)}</b>${b.cca?` <span class="sm mut">CCA ${W(b.cca)} 포함</span>`:''}`,b.comm?W(b.comm):'—',mdw(b.due),cgSt(b,T0)]);
  return head+tbl([{h:'정산처'},{h:'대상 기간',a:'c'},{h:'운송장',a:'r'},{h:'중량',a:'r'},{h:'청구액',a:'r'},{h:'판매 수수료',a:'r'},{h:'입금 예정일',a:'c'},{h:'상태',a:'c'}],rows,{empty:'해당 월에 마감하는 회차가 없습니다.'})+
    `<p class="sm mut">화물 수입은 운송일에 인식합니다(운송일: 화물 매출채권 / 화물 운임 수입 · 화물 할증료 수입). 인천 출발 화물은 CASS 한국을 통해 월 2회(1 ~ 15일 · 16 ~ 말일) 마감하고 마감 후 ${RV.CG_DUE}일째 입금되며, 인천 도착 화물은 해외 화물 총판이 월 단위로 마감해 판매 수수료 5%를 공제하고 다음 달 말일에 입금합니다. 해당 월에 마감하는 회차와, 아직 입금되지 않은 회차를 함께 표시합니다. 화물 손익은 <a href="#/rp-cc">부서별 집계</a>의 화물영업팀에 귀속합니다. 대리점 · 총판 · 요율은 모두 가상이며, 통화별 정산 · 화물 타사 정산 · 운송장 단위 수납은 포함하지 않습니다.</p>`;};
ACT.ccaGo=d=>{const r=RV.cgo(A.D).rw.find(x=>x.no===d.no);if(!r)return;run(S=>RV.ccaIssue(A.D,S,d.no,me().id),`CCA를 발행했습니다 — 운송장 ${d.no} · 정정 차액 ${W(r.delta)}`);};
ACT.ccaX=d=>{run(S=>RV.ccaCancel(A.D,S,d.no,me().id),`CCA 발행을 취소했습니다 — 운송장 ${d.no}`);};

/* ───────── ④ 마일리지 이연수익 ───────── */
const vMlg=()=>{const {D,L}=A,T0=D.T,B=D._base,X=L.x15.ml,M=X.M,G=RV.MLG,U1=G.unit,by=new Map();let bal=0;
  for(let k=0;k<T0-D.F0;k++){const m=ymOf(D.F0+k);let o=by.get(m);if(!o){o={m,acc:0,n:0,red:0,rn:0,bal:0};by.set(m,o);}o.acc+=B.mlD[k];o.n+=B.mlN[k];o.red+=M.red[k];o.rn+=M.redN[k];bal+=B.mlD[k]-M.red[k];o.bal=bal;}
  const rows=[...by.values()].map(o=>[{raw:`<td class="hd" data-l="월"><b>${ymK(o.m)}</b></td>`},N(o.n)+'건',N(o.acc),W(o.acc*U1),N(o.rn)+'건',N(o.red),W(o.red*U1),N(o.bal),`<b>${W(o.bal*U1)}</b>`]);
  const brm=B.mlBr[D.M0-1]||B.mlBr[D.M0]||{},brT=Object.values(brm).reduce((s,v)=>s+v,0)||1;
  const aw=M.aw.slice().sort((a,b)=>b.day-a.day||(a.mem<b.mem?-1:1)).slice(0,20).map(a=>[md(a.day),`${segInfo(a.sg).flt}편 ${segTxt(a.sg)}`,a.mem.slice(0,4)+'****'+a.mem.slice(8),N(a.mi),W(a.mi*U1)]);
  return `${U.sumBar([['잔여 마일',N(X.bal),'적립 − 사용'],['마일리지 이연수익',WK(L.x15.mlBal),`잔여 마일 × ${N(U1)}원`],['누적 이연',WK(X.acc*U1),'여객 수입에서 차감'],['누적 수익 전환',WK(X.use*U1),`사용률 ${X.acc?Math.round(X.use/X.acc*100):0}%`]])}
    <section><h2>월별 증감</h2>${tbl([{h:'월'},{h:'적립 탑승',a:'r'},{h:'적립 마일',a:'r'},{h:'이연액',a:'r'},{h:'보너스 탑승',a:'r'},{h:'사용 마일',a:'r'},{h:'수익 전환',a:'r'},{h:'월말 잔여 마일',a:'r'},{h:'이연수익 잔액',a:'r'}],rows)}</section>
    <div class="g2"><section><h2>적립 · 이연 기준 <span class="sm mut">가상</span></h2>${tbl([{h:'항목'},{h:'기준',a:'r'}],[['회원 비율(탑승객 대비)',G.mem+'%'],['적립률 — 플렉스 / 스탠다드 / 라이트 / 단체',`${G.earn.F*100}% / ${G.earn.S*100}% / ${G.earn.L*100}% / ${G.earn.G*100}%`],['마일당 공정가치',N(G.fv)+'원'],['소멸 예상률',G.brk+'%'],['마일당 이연 단가',`<b>${N(U1)}원</b>`],['편도 보너스 공제 마일 — 단 / 중 / 장거리',G.need.map(N).join(' / ')]],{cls:'plain'})}</section>
      <section><h2>${ymK(B.mlBr[D.M0-1]?D.M0-1:D.M0)} 운임 종류별 적립</h2>${tbl([{h:'운임 종류'},{h:'적립 마일',a:'r'},{h:'비중',a:'r'}],['F','S','L','G'].filter(k=>brm[k]).map(k=>[RV.BRN[k],N(brm[k]),Math.round(brm[k]/brT*100)+'%']),{cls:'plain',empty:'적립 내역이 없습니다.'})}</section></div>
    <section><h2>최근 보너스 항공권 탑승</h2>${tbl([{h:'탑승일',a:'c'},{h:'편 · 구간'},{h:'회원 번호',a:'c'},{h:'공제 마일',a:'r'},{h:'수익 전환액',a:'r'}],aw,{empty:'최근 탑승 내역이 없습니다.'})}</section>
    <p class="sm mut">회원이 유상 항공권으로 자사 편에 탑승하면 구간 거리 × 적립률만큼 마일을 적립합니다. 적립한 마일은 향후 보너스 항공권을 제공할 의무이므로, 탑승일에 적립 마일 × 이연 단가를 여객 수입에서 차감해 「마일리지 이연수익」(부채)으로 계상하고(계정: 마일리지 이연 — 여객 수입 차감), 보너스 항공권 탑승일에 공제 마일 × 이연 단가를 「마일리지 항공권 수입」으로 전환합니다. 이연 단가 = 마일당 공정가치 × (1 − 소멸 예상률). 타사 발권 · 무상 · 유아 항공권과 탑승 확인 대기 구간은 적립하지 않습니다. 손익은 <a href="#/rp-cc">부서별 집계</a>의 고객로열티팀에 귀속합니다. 보너스 항공권은 판매 자료에 없으므로 편별 보너스 탑승 수로 인식한 가상 자료이며, 자료 시작 전의 적립 잔액 · 제휴사 마일 판매 · 유효기간 소멸 처리 · 단가 재추정은 포함하지 않습니다.</p>`;};

/* ───────── ⑤ 상품권 선수금 ───────── */
const vGv=()=>{const {D,S,L}=A,T0=D.T,B=D._base,X=L.x15.gv,E=canA(),mT=ymOf(T0),all=X.lots.filter(l=>l.posted).map(l=>Object.assign({},l)).concat(X.mine.map(g=>Object.assign({m:ymOf(g.day),mine:1},g)));
  const ms=[...B.gvM.keys()],m0=Math.min(mT,...ms,...all.map(l=>l.m));let bal=0;const rf=[];for(let m=m0;m<=mT;m++){const sold=all.filter(l=>l.m===m).reduce((s,l)=>s+l.amt,0),use=B.gvM.get(m)||0;bal+=sold-use;if(m>=mT-5)rf.push([{raw:`<td class="hd" data-l="월"><b>${ymK(m)}</b></td>`},W(sold),W(use),`<b>${W(bal)}</b>`]);}
  const lots=all.sort((a,b)=>b.day-a.day||(a.id<b.id?1:-1)).filter(l=>l.day>=ymFirst(mT-2)||l.mine).map(l=>[{raw:`<td class="hd nw" data-l="판매 번호"><b>${l.id}</b></td>`},mdw(l.day),esc(l.buyer),`<b>${W(l.amt)}</b>`,l.mine?pill('blu','등록 — '+uT(l.by)):'<span class="mut">가상 자료</span>',l.mine&&l.day===T0&&E?`<button type="button" class="btn q" data-act="gvX" data-id="${l.id}">취소</button>`:'']);
  const use=[];for(let j=0;j<D.n&&use.length<30;j++){const i=A.ord[j];if(D.ent[i]!==EI.GV||RV.held(D,S,i))continue;use.push({go:'doc/'+i,c:[md(D.iss[i]),{raw:`<td class="hd nw" data-l="항공권 번호"><a href="#/doc/${i}">${RV.docNo(D,i)}</a></td>`},esc(AG[D.ag[i]].nm),U.tripTxt(D,i),W(D.pd[i]),D.rf[i]?pill('amb','환불 — 잔액 복원'):'']});}
  return `${U.sumBar([['상품권 선수금',WK(L.x15.gvBal),'미사용 잔액(부채)'],['누적 판매',WK(X.sold),'법인 판매 · 등록분'],['항공권 결제',WK(X.used),'환불 복원 차감 후'],['결제 항공권',N(X.n)+'건','홈페이지 · 모바일 앱']])}
    <div class="bar">${E?'<button type="button" class="btn" data-act="gvNew">상품권 판매 등록</button>':''}</div>
    <div class="g2"><section><h2>월별 증감</h2>${tbl([{h:'월'},{h:'판매',a:'r'},{h:'항공권 결제(순)',a:'r'},{h:'월말 잔액',a:'r'}],rf)}</section>
      <section><h2>판매 내역 <span class="sm mut">최근 3개월</span></h2>${tbl([{h:'판매 번호',cls:'nw'},{h:'판매일',a:'c'},{h:'구매처'},{h:'금액',a:'r'},{h:'구분',a:'c'},{h:'처리',a:'c'}],lots,{empty:'판매 내역이 없습니다.'})}</section></div>
    <section><h2>최근 상품권 결제 항공권</h2>${tbl([{h:'발권일',a:'c'},{h:'항공권 번호',cls:'nw'},{h:'판매처'},{h:'여정'},{h:'결제 금액',a:'r'},{h:'비고',a:'c'}],use,{empty:'결제 내역이 없습니다.'})}</section>
    <p class="sm mut">전자 상품권(잔액 차감형)은 판매일에 현금을 수납하고 「상품권 선수금」(부채)으로 계상합니다. 고객이 이 잔액으로 항공권을 구매하면 발권일에 상품권 선수금을 항공권 선수금(선수 여객 수입)으로 대체하며, 이후의 수익 인식은 다른 항공권과 같습니다(탑승일). 환불하면 환불액만큼 잔액을 복원합니다. 상품권 결제분은 카드 · 현금 수납이 아니므로 정산 회차와 입금 대조에 표시되지 않습니다. 법인 판매는 본사 계좌이체로 수납하는 것으로 가정했으며, 등록은 회계 처리 권한이 있는 본사 사용자가 하고 등록 당일에만 취소할 수 있습니다. 구매처 · 금액은 가상이며, 할인 판매 · 소멸시효 경과분의 수익 인식 · 지점 판매는 포함하지 않습니다.</p>`;};
ACT.gvNew=()=>{if(!canA()){U.toast(EM.perm);return;}U.sheet(`<h2 id="sheetT">상품권 판매 등록</h2><p class="sm">법인에 판매한 전자 상품권을 등록합니다. 오늘 날짜로 현금 / 상품권 선수금 전표가 반영됩니다.</p>
  <form id="gvF" novalidate><div class="dsf"><label class="fld2"><span>구매처</span><div><input type="text" name="buyer" maxlength="40" placeholder="예: 가나상사(주)"></div></label>
    <label class="fld2"><span>판매 금액</span><div><input type="text" name="amt" inputmode="numeric" maxlength="12" placeholder="예: 30,000,000"><em>원</em></div><small>10만 원 이상 · 만 원 단위</small></label>
    <label class="fld2 w"><span>메모(선택)</span><div><input type="text" name="memo" maxlength="120"></div></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">등록</button></div></form>`);};
ACT.gvX=d=>{run(S=>RV.gvCancel(A.D,S,d.id,me().id),`상품권 판매 등록을 취소했습니다 — ${d.id}`);};

/* ───────── 업무 달력 · 업무함 ───────── */
const calAdd=(R,T0,T1)=>{for(const c of RV.HOLC){const un=unitsOf(c);if(!un.length||c==='KR')continue;for(let d=T0;d<=T1;d++){const w=dowOf(d),nm=RV.holName(c,d);if(nm&&w!==0&&w!==6)R.push({day:d,k:'공휴일',h:`${hn(nm)} — ${CTRY[c]} · ${un.join(' · ')} 은행 휴무`,v:'',go:'ru-hol'});}}
  for(let d=T0;d<=T1;d++){const w=dowOf(d),nm=RV.holName('KR',d);if(nm&&w!==0&&w!==6)R.push({day:d,k:'공휴일',h:`${hn(nm)} — 한국 · 본사와 국내 판매 부서 은행 휴무`,v:'',go:'ru-hol'});}
  const X=A.L.x15;if(X)for(const b of X.cg.bat)if((b.st==='wait'||b.st==='late')&&b.due>=T0&&b.due<=T1)R.push({day:b.due,k:'화물 정산',h:`화물 회차 입금 예정 — ${b.ch==='CASS'?'CASS 한국':RV.CGA[b.ag].nm}`,v:WK(b.amt),go:'st-cgo'});};
const todos0=U.todos;U.todos=()=>{const t0=todos0(),X=A.L.x15,t=[];if(!X)return t0;
  const op=X.cg.ccas.filter(c=>c.st==='open');if(op.length)t.push({lv:'amb',stp:'정산',go:'st-cgo',h:`화물 재계량 차이 ${N(op.length)}건 — CCA 발행 대기`,p:`정정 차액 ${W(op.reduce((s,c)=>s+c.r.delta,0))}. 재계량 중량으로 다시 계산한 차액을 대리점에 청구합니다.`,b:'화물 정산'});
  const lt=X.cg.bat.filter(b=>b.st==='late');if(lt.length)t.push({lv:'red',stp:'정산',go:'st-cgo',h:`화물 총판 미입금 ${N(lt.length)}건 — ${W(lt.reduce((s,b)=>s+b.amt,0))}`,p:`입금 예정일이 지났습니다 — ${RV.CGA[lt[0].ag]?RV.CGA[lt[0].ag].nm:'CASS'}`,b:'화물 정산'});
  let k=-1;t0.forEach((x,j)=>{if(x.stp==='정산'||x.stp==='보고'||x.stp==='수신')k=j;});t0.splice(k+1,0,...t);return t0;};

U.X15={vHol,vPro,vCgo,vMlg,vGv,calAdd};
})();
