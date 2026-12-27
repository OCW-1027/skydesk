/* SkyDesk Revenue — v0.14.1 화면
   ① 무효 · 교환 발권 내역  ② ACM 관리  ③ 지불 거절 관리  ④ 타사 청구 이의  ⑤ 만료 수입 추정  ⑥ 예산 기안 · 결재(부서별 집계 › 예산 대비) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,ENT,EI,PRT,dstr,ymFirst,ymLast,ymOf,AI}=RV;
const {esc,N,W,WK,md,mdw,ymK,tbl,segSel,A,P,ACT}=U;
const uT=id=>U.uOf(id).nm,me=()=>U.me(),hq=()=>me().unit==null;
const canS=()=>hq()&&U.lv('settle')>=2,apvS=()=>canS()&&!!RV.APVF[me().role],canA=()=>hq()&&U.lv('acct')>=2,apvA=()=>canA()&&!!RV.APVF[me().role];
const err=(f,m)=>{const p=f.querySelector('.ferr');if(p){p.textContent=m;p.hidden=false;}};
const EM={ROLE:'처리 권한이 없습니다.',SELF:'기안자 본인은 결재할 수 없습니다.',ST:'이미 처리되었거나 현재 실행할 수 없는 처리입니다.',WHY:'사유를 입력하십시오.',LOCK:'이 회차는 차액을 일괄 손익 처리해 건별 처리가 잠겨 있습니다.',DL:'이의 제기 기한이 지났습니다.',BID:'이 회차는 이미 다른 방법으로 처리되었습니다.',FROM:'적용 시작 월이 지났거나 마감되었습니다. 반려 후 다시 기안하십시오.',PERM:'처리 권한이 없습니다.'};
/* 사본에서 먼저 실행해 보고, 문제가 없으면 실제 처리 */
const run=(fn,msg)=>{const T2=JSON.parse(JSON.stringify(A.S)),r=fn(T2);if(!r||r.err){U.toast(EM[r&&r.err]||'처리하지 못했습니다.');return false;}U.act(msg,S=>fn(S));return true;};
const tkF=t=>t.slice(0,3)+'-'+t.slice(3);
const pill=(c,t)=>`<span class="pill ${c}">${t}</span>`;
const perOf=b=>{const E=ENT[b.e];if(E.cyc==='D')return mdw(b.end);const s=E.cyc==='W'?b.end-6:[0,7,15,23].map(x=>ymFirst(Math.floor(b.key/4))+x)[b.key%4];return md(s)+' ~ '+md(b.end);};
/* 사유 입력 창: need = 필수 여부 */
let WCB=null;
const whyF=(ttl,btn,need,cb,lead,ph)=>{WCB={cb,need};U.sheet(`<h2 id="sheetT">${ttl}</h2>${lead?`<p class="sm">${lead}</p>`:''}<form id="x41W" novalidate><label class="fld2 w"><span>${need?'사유':'메모(선택)'}</span><div><input type="text" name="why" maxlength="200" placeholder="${ph||''}"></div></label><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">${btn}</button></div></form>`);};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='x41W')return;e.preventDefault();const w=f.elements.why.value.trim(),c=WCB;if(!c)return;if(c.need&&!w){err(f,'사유를 입력하십시오.');return;}WCB=null;U.sheetX();c.cb(w);});

/* ── ① 무효 · 교환 발권 내역 ── */
P.vd=P.vd||{m:0,k:'void'};
const vVoid=()=>{const D=A.D,ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push([m,ymK(m)]);if(!ms.some(x=>x[0]===+P.vd.m))P.vd.m=D.M0;const m=+P.vd.m,f=ymFirst(m),l=Math.min(ymLast(m),D.T),k=P.vd.k==='exch'?'exch':'void';
  const vl=RV.voidList(D,f,l),xl=RV.exchList(D,f,l),list=(k==='void'?vl:xl).sort((a,b)=>b.day-a.day||b.i-a.i),sd=RV.bspSeed(D);
  const rows=k==='void'?list.slice(0,P.gn).map(v=>[{raw:`<td class="hd nw" data-l="무효 항공권 번호"><b>${tkF(v.tk)}</b>${sd&&sd.i===v.i?' '+pill('red','BSP 발권 보고'):''}</td>`},esc(AG[v.ag].nm),ENT[v.e].nm,mdw(v.day),W(v.gross),`<a href="#/doc/${v.i}">${RV.docNo(D,v.i)}</a>`])
    :list.slice(0,P.gn).map(v=>[{raw:`<td class="hd nw" data-l="새 항공권 번호"><b>${tkF(v.tk)}</b></td>`},`<a href="#/doc/${v.i}">${tkF(v.rel)}</a>`,esc(AG[v.ag].nm),ENT[v.e].nm,mdw(v.day),v.fee?W(v.fee):'면제',v.adc?W(v.adc):'—']);
  return `<div class="bar">${segSel('vd.m',ms,m)}</div>${U.sumBar([['무효',N(vl.length)+'건','발권 당일 무효 — 판매로 수신하지 않음'],['무효 금액',WK(vl.reduce((s,v)=>s+v.gross,0)),'장부 반영 없음'],['교환 발권',N(xl.length)+'건','탑승일 변경으로 다시 발행'],['변경 수수료',WK(xl.reduce((s,v)=>s+v.fee,0)),'교환 발권분']])}
    <div class="bar">${segSel('vd.k',[['void','무효',vl.length],['exch','교환 발권',xl.length]],k)}</div>
    ${k==='void'?tbl([{h:'무효 항공권 번호',cls:'nw'},{h:'대리점'},{h:'정산처'},{h:'발권 · 무효일',a:'c'},{h:'발권 금액',a:'r'},{h:'다시 발권한 항공권',cls:'nw'}],rows,{empty:'해당 월의 무효 기록이 없습니다.'})
      :tbl([{h:'새 항공권 번호',cls:'nw'},{h:'원 항공권 번호',cls:'nw'},{h:'대리점'},{h:'정산처'},{h:'변경일',a:'c'},{h:'변경 수수료',a:'r'},{h:'운임 차액',a:'r'}],rows,{empty:'해당 월의 교환 발권이 없습니다.'})}${U.more(list.length)}
    <p class="sm mut">${k==='void'?'여행사가 발권 당일 무효 처리한 항공권입니다(이름 오기 등으로 다시 발권한 경우). 무효 항공권은 판매로 수신하지 않으므로 선수금 · 매출채권에 반영하지 않고 기록만 보관합니다. BSP가 이 번호를 발권으로 보고하면 대리점이 초과 정산한 것이므로 <a href="#/st-bsp">BSP 대조</a>에서 「무효 불일치」로 표시하고 <a href="#/st-acm">ACM</a>으로 환급합니다.'
      :'여행사에서 탑승일을 변경하면 항공권이 새 번호로 다시 발행되고(교환 발권) 원 항공권 번호가 함께 보고됩니다. 운임은 원 항공권과 같게 적용하며, 새 탑승일의 운임이 더 높으면 차액(운임 차액)이 교환 발권의 금액이 됩니다(없으면 0). 변경 수수료는 별도 거래(FEE)로 징수합니다. 항공권 조회와 장부는 원 항공권 번호를 기준으로 합니다.'} 번호 · 금액은 모두 가상입니다.</p>`;};

/* ── ② ACM 관리 ── */
ACT.acmNew=d=>{if(!canS()){U.toast('처리 권한이 없습니다.');return;}const b=A.L.batches.find(x=>x.id===d.bid);if(!b)return;
  U.sheet(`<h2 id="sheetT">ACM 기안</h2><p class="sm">${ENT[b.e].nm} ${perOf(b)} 판매분 — 청구액 ${W(b.exp)}, 입금액 ${W(b.dep)}, <b>초과 입금 ${W(b.diff)}</b>. 이 금액을 대리점에 환급하는 ACM을 기안합니다. 수입관리 팀장이 결재하면 발행됩니다.</p>
    <form id="acmF" data-bid="${esc(b.id)}" novalidate><div class="dsf"><label class="fld2"><span>환급 금액</span><div><input type="text" value="${N(b.diff)}" readonly><em>원</em></div><small>회차의 초과 입금액 전액</small></label>
      <label class="fld2"><span>관련 항공권 번호(선택)</span><div><input type="text" name="tk" maxlength="20" value="${esc(d.tk?tkF(d.tk):'')}"></div></label>
      <label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="200" value="${d.tk?'자사 무효 항공권의 BSP 발권 보고분 환급':''}" placeholder="예: 무효 항공권 발권 보고분 환급, 이중 정산분 환급"></div></label></div>
      <p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">결재 상신</button></div></form>`);};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='acmF')return;e.preventDefault();const x={bid:f.dataset.bid,why:f.elements.why.value,tk:f.elements.tk.value.trim()},T2=JSON.parse(JSON.stringify(A.S)),r=RV.acmReq(A.D,T2,A.L,x,me().id);
  if(r.err){err(f,{perm:'처리 권한이 없습니다.',bid:'ACM을 발행할 수 있는 초과 입금 회차가 아닙니다.',dup:'이 회차에는 진행 중인 ACM 문서가 있습니다.',why:'사유를 입력하십시오.'}[r.err[0]]);return;}U.sheetX();U.act(`${r.id} 기안을 상신했습니다.`,S=>RV.acmReq(A.D,S,A.L,x,me().id));});
ACT.acmOk=d=>run(S=>RV.acmDecide(A.D,S,d.id,me().id,true),`${d.id} 결재 — ACM을 발행했습니다.`);
ACT.acmNo=d=>whyF(d.id+' 반려','반려',1,w=>run(S=>RV.acmDecide(A.D,S,d.id,me().id,false,w),`${d.id} 기안을 반려했습니다.`));
ACT.acmWd=d=>run(S=>RV.acmCancel(A.D,S,d.id,me().id,''),`${d.id} 기안을 회수했습니다.`);
ACT.acmCan=d=>whyF(d.id+' 발행 취소','발행 취소',1,w=>run(S=>RV.acmCancel(A.D,S,d.id,me().id,w),`${d.id} 발행을 취소했습니다. 초과 입금은 미처리 상태로 돌아갑니다.`),'지급 확인 전에만 취소할 수 있습니다. 취소하면 매출채권 / ACM 미지급금 전표를 역분개합니다.');
ACT.acmPay=d=>run(S=>RV.acmPay(A.D,S,d.id,me().id),`${d.id} 지급을 확인했습니다.`);
const AST={sub:'amb',iss:'blu',paid:'ok',ret:'red',wd:'',can:''};
const vAcm=()=>{const {D,S,L}=A,T0=D.T,list=RV.acmList(S),E=canS(),V=apvS(),my=me().id,bOf=id=>L.batches.find(b=>b.id===id);
  const cand=L.batches.filter(b=>RV.acmEnt(b.e)&&b.st==='over'&&!b.res&&!RV.acmOf(S,b.id));
  const rf=A.fs.filter(f=>f.liable==='ADM'&&!RV.held(D,S,f.i)).map(f=>[f,RV.admState(D,S,f)]).filter(x=>x[1].st==='withdrawn'&&x[1].rfd).sort((a,b)=>(b[1].wday||0)-(a[1].wday||0));
  const rows=list.map(r=>{const b=bOf(r.bid),a=[];if(r.st==='sub'&&V&&r.by!==my)a.push(`<button type="button" class="btn sm" data-act="acmOk" data-id="${r.id}">결재</button><button type="button" class="btn g sm" data-act="acmNo" data-id="${r.id}">반려</button>`);
      if(r.st==='sub'&&r.by===my)a.push(`<button type="button" class="btn g sm" data-act="acmWd" data-id="${r.id}">회수</button>`);if(r.st==='iss'&&E)a.push(`<button type="button" class="btn sm" data-act="acmPay" data-id="${r.id}">지급 확인</button>`);if(r.st==='iss'&&V)a.push(`<button type="button" class="btn g sm" data-act="acmCan" data-id="${r.id}">발행 취소</button>`);
      return [{raw:`<td class="hd nw" data-l="문서 번호"><b>${r.id}</b></td>`},`${ENT[r.e].nm}${b?'<br><span class="sm mut">'+perOf(b)+'</span>':''}`,W(r.amt),esc(r.why)+(r.tk?`<br><span class="sm mut">${esc(r.tk)}</span>`:''),`${esc(uT(r.by))} · ${md(r.day)}`,
        pill(AST[r.st],RV.ACM_ST[r.st])+(r.aby?`<br><span class="sm mut">${r.st==='ret'?'반려':'결재'} ${esc(uT(r.aby))} ${md(r.aday)}${r.awhy?' · '+esc(r.awhy):''}</span>`:'')+(r.pday?`<br><span class="sm mut">지급 확인 ${esc(uT(r.pby))} ${md(r.pday)}</span>`:'')+(r.cwhy?`<br><span class="sm mut">취소 ${md(r.cday)} · ${esc(r.cwhy)}</span>`:''),{raw:`<td class="c" data-l="처리">${a.join(' ')||'—'}</td>`}];});
  const paidM=list.filter(r=>r.st==='paid'&&ymOf(r.pday)===D.M0).reduce((s,r)=>s+r.amt,0);
  return `${U.sumBar([['기안 대상',N(cand.length)+'건',cand.length?WK(cand.reduce((s,b)=>s+b.diff,0))+' 초과 입금':'초과 입금 회차 없음'],['결재 대기',N(list.filter(r=>r.st==='sub').length)+'건',''],['발행 · 지급 대기',W(L.ops.acm),`ACM 미지급금 · ${N(L.ops.acmN)}건`],['당월 지급 완료',W(paidM),ymK(D.M0)],['ADM 환급',N(rf.length)+'건','수금 후 철회']])}
    ${cand.length?`<section><h2>기안 대상 <span class="sm mut">BSP · 총판 회차의 초과 입금</span></h2>${tbl([{h:'정산처'},{h:'판매 기간',cls:'nw'},{h:'청구액',a:'r'},{h:'입금액',a:'r'},{h:'초과 입금',a:'r'},{h:'원인'},{h:'',a:'c'}],cand.map(b=>[{raw:`<td class="hd" data-l="정산처"><b>${ENT[b.e].nm}</b></td>`},perOf(b),W(b.exp),W(b.dep),`<b>${W(b.diff)}</b>`,b.vs?`자사 무효 항공권 ${tkF(b.vs.tk)}의 발권 보고 — <a href="#/st-bsp">BSP 대조</a>`:'<a href="#/st-rec">입금 대조</a>에서 확인',{raw:`<td class="c" data-l="처리">${E?`<button type="button" class="btn sm" data-act="acmNew" data-bid="${b.id}"${b.vs?` data-tk="${b.vs.tk}"`:''}>ACM 기안</button>`:'—'}</td>`}]))}</section>`:''}
    <section><h2>ACM 문서</h2>${tbl([{h:'문서 번호'},{h:'정산처 · 회차'},{h:'환급 금액',a:'r'},{h:'사유'},{h:'기안',cls:'nw'},{h:'상태'},{h:'처리',a:'c'}],rows,{empty:'작성한 ACM 문서가 없습니다.'})}
      <p class="sm mut">ACM(Agency Credit Memo)은 대리점에 환급할 금액을 확정하는 문서입니다. 정산 담당이 기안하고 수입관리 팀장이 결재하면 발행됩니다(기안자 본인 결재 불가). 발행일에 초과 입금으로 남아 있던 매출채권의 대변 잔액을 「ACM 미지급금」으로 대체하고, BSP의 다음 정산에서 차감된 것을 확인하면 「지급 확인」으로 미지급금을 정리합니다. 지급 확인 전에는 팀장이 사유를 기재하고 발행을 취소할 수 있습니다.</p></section>
    <section><h2>ADM 환급 내역 <span class="sm mut">수금한 ADM을 철회해 환급한 금액</span></h2>${tbl([{h:'항공권'},{h:'대리점'},{h:'사유'},{h:'환급 금액',a:'r'},{h:'수금일',a:'c'},{h:'환급일',a:'c'}],rf.slice(0,20).map(([f,s])=>({go:'doc/'+f.i,c:[{raw:`<td class="hd nw" data-l="항공권"><a href="#/doc/${f.i}">${RV.docNo(D,f.i)}</a></td>`},esc(AG[D.ag[f.i]].nm),RV.RULES[f.rule].nm,W(f.amt+f.fee),s.cday?md(s.cday):'—',s.wday?md(s.wday):'—']})),{empty:'수금 후 환급한 ADM이 없습니다.'})}
      <p class="sm mut">수금을 마친 ADM을 철회하면 그 금액을 ACM으로 환급합니다(ADM 수입 환입 / 현금). 처리는 <a href="#/au-adm">ADM 관리</a>에서 하며, 이 표는 조회용입니다${rf.length>20?` — 최근 20건(전체 ${N(rf.length)}건)`:''}.</p></section>`;};

/* ── ③ 지불 거절 관리 ── */
ACT.cbRep=d=>whyF(d.id+' 소명 제출','소명 제출',1,w=>run(S=>RV.cbAct(A.D,S,A.L,d.id,'rep',{memo:w},me().id),`${d.id} 소명 자료 제출을 기록했습니다.`),'카드사에 제출한 소명 자료를 기재합니다.','예: 탑승 기록 · 본인 인증 내역 · 전자 항공권 발행 확인서');
ACT.cbWon=d=>whyF(d.id+' 승소 등록','승소 등록',0,w=>run(S=>RV.cbAct(A.D,S,A.L,d.id,'won',{memo:w},me().id),`${d.id} 승소 — 재입금을 확인했습니다.`),'카드사가 소명을 수용해 차감한 금액을 다시 입금했습니다(현금 / 매출채권).');
ACT.cbLost=d=>whyF(d.id+' 패소 확정','손실 확정',1,w=>run(S=>RV.cbAct(A.D,S,A.L,d.id,'lost',{memo:w},me().id),`${d.id} 패소 — 지불 거절 손실로 확정했습니다.`),'차감된 금액을 지불 거절 손실로 확정합니다(지불 거절 손실 / 매출채권). 수입관리 팀장만 처리할 수 있습니다.','예: 카드사 최종 판정, 소명 자료 미비');
const CST={new:'amb',rep:'blu',won:'ok',lost:'red'};
const vCb=()=>{const {D,S,L}=A,T0=D.T,cs=L.ops.cb,E=canS(),V=apvS(),lock=L.ops.cbLock,b=L.batches.find(x=>x.id===L.ops.cbBid);
  if(!cs.length)return '<p class="empty">접수된 지불 거절 건이 없습니다.</p>';
  const open=cs.filter(c=>c.st==='new'||c.st==='rep'),rows=cs.map(c=>{const a=[],dd=c.due-T0;if(!lock){if(c.st==='new'&&E)a.push(`<button type="button" class="btn sm" data-act="cbRep" data-id="${c.id}">소명 제출</button>`);if(c.st==='rep'&&E)a.push(`<button type="button" class="btn sm" data-act="cbWon" data-id="${c.id}">승소 등록</button>`);if((c.st==='new'||c.st==='rep')&&V)a.push(`<button type="button" class="btn g sm" data-act="cbLost" data-id="${c.id}">패소 확정</button>`);}
    return [{raw:`<td class="hd nw" data-l="사건 번호"><b>${c.id}</b></td>`},`<a href="#/doc/${c.i}">${RV.docNo(D,c.i)}</a><br><span class="sm mut">${esc(AG[D.ag[c.i]].nm)} · 발권 ${md(D.iss[c.i])}</span>`,W(c.amt),RV.CB_RS[c.rs],md(c.nday),c.st==='new'||c.st==='rep'?`${md(c.due)} ${pill(dd<0?'red':dd<=7?'amb':'',dd<0?`${-dd}일 경과`:`${dd}일 남음`)}`:md(c.due),
      pill(CST[c.st],RV.CB_ST[c.st])+(c.pday?`<br><span class="sm mut">소명 ${esc(uT(c.pby))} ${md(c.pday)} · ${esc(c.pmemo)}</span>`:'')+(c.rday?`<br><span class="sm mut">${c.st==='won'?'재입금 확인':'손실 확정'} ${esc(uT(c.rby))} ${md(c.rday)}${c.rmemo?' · '+esc(c.rmemo):''}</span>`:''),{raw:`<td class="c" data-l="처리">${a.join(' ')||'—'}</td>`}];});
  return `${U.sumBar([['접수',N(cs.length)+'건',W(cs.reduce((s,c)=>s+c.amt,0))],['진행 중',N(open.length)+'건',W(L.ops.cbOpen)+' — 매출채권으로 유지'],['승소(재입금)',W(cs.filter(c=>c.st==='won').reduce((s,c)=>s+c.amt,0)),''],['패소(손실)',W(cs.filter(c=>c.st==='lost').reduce((s,c)=>s+c.amt,0)),'지불 거절 손실']])}
    ${lock?'<p class="note warn" role="alert"><b>건별 처리 잠금</b> 이 회차의 부족 입금을 입금 대조에서 「차액 손익 처리」로 일괄 정리했습니다. 건별로 처리하려면 그 처리를 실행 취소하십시오.</p>':''}
    <section><h2>지불 거절 건 <span class="sm mut">${b?ENT[b.e].nm+' '+perOf(b)+' 매입분':''}</span></h2>${tbl([{h:'사건 번호'},{h:'항공권'},{h:'금액',a:'r'},{h:'카드사 통지 사유'},{h:'통지일',a:'c'},{h:'소명 기한',a:'c',cls:'nw'},{h:'상태'},{h:'처리',a:'c'}],rows)}
      <p class="sm mut">지불 거절(차지백)은 카드 회원이 거래를 부인해 카드사가 매입 대금에서 그 금액을 차감하는 것입니다. 차감된 금액은 <a href="#/st-rec">입금 대조</a>의 부족 입금으로 나타나고, 결과가 나올 때까지 매출채권으로 유지됩니다. 정산 담당이 소명 자료(탑승 기록 · 본인 인증 내역 등)를 기한 안에 제출하고, 카드사가 수용하면 「승소 등록」(현금 / 매출채권), 수용하지 않으면 수입관리 팀장이 「패소 확정」(지불 거절 손실 / 매출채권 — 그 항공권 판매처의 관리 부서에 귀속)으로 정리합니다. 모든 건을 종결하면 그 회차의 입금 대조도 종결됩니다. 사건 · 사유는 가상입니다.</p></section>`;};

/* ── ④ 타사 청구 이의 ── */
P.rj=P.rj||{st:'open'};
const IST={new:'amb',rej:'blu',den:'red',acc:'ok',wo:'',skip:''};
const rjDo=(id,to,msg,memo)=>run(S=>RV.ichAct(A.D,S,A.L,id,to,{memo:memo||''},me().id),msg);
ACT.rjRej=d=>whyF(d.id+' 이의 제기','이의 제기',0,w=>rjDo(d.id,'rej',`${d.id} 이의를 제기했습니다.`,w),'청구서 금액이 자사 계산액보다 많은 구간입니다. 제휴 항공사에 이의(거절 통지)를 보냅니다.','예: 협정 요율표 대조 결과 첨부');
ACT.rjAcc=d=>rjDo(d.id,'acc',`${d.id} 상대 수용 — 차액 회수를 기록했습니다.`);
ACT.rjDen=d=>whyF(d.id+' 재거절 회신 등록','재거절 등록',0,w=>rjDo(d.id,'den',`${d.id} 상대 항공사의 재거절 회신을 등록했습니다.`,w),'제휴 항공사가 이의를 수용하지 않았습니다. 근거를 확인한 뒤 수입관리 팀장이 수용 · 종결합니다.');
ACT.rjWo=d=>whyF(d.id+' 수용 · 종결','수용 · 종결',1,w=>rjDo(d.id,'wo',`${d.id} 청구를 수용해 종결했습니다(타사 청구 조정 손실).`,w),'상대 항공사의 청구를 수용해 차액을 비용으로 확정합니다. 수입관리 팀장만 처리할 수 있습니다.');
ACT.rjSkip=d=>whyF(d.id+' 이의 없이 수용','수용',1,w=>rjDo(d.id,'skip',`${d.id} 청구를 이의 없이 수용했습니다(타사 청구 조정 손실).`,w),'청구서 금액이 타당하다고 판단해 이의를 제기하지 않습니다. 차액을 비용으로 확정하며 수입관리 팀장만 처리할 수 있습니다.');
const vRej=()=>{const {D,S,L}=A,T0=D.T,ls=L.ops.ich,E=canS(),V=apvS(),isO=l=>l.st==='new'||l.st==='rej'||l.st==='den',f=P.rj.st,list=ls.filter(l=>f==='all'||(f==='open'?isO(l):!isO(l)));
  const sum=k=>ls.filter(k).reduce((s,l)=>s+l.diff,0),ich=L.ich.filter(x=>x.dn);
  const rows=list.map(l=>{const g=RV.segInfo(D.sg[l.k][l.i]),a=[],dd=l.dl-T0;
    if(l.st==='new'){if(E&&dd>=0)a.push(`<button type="button" class="btn sm" data-act="rjRej" data-id="${l.id}">이의 제기</button>`);if(V)a.push(`<button type="button" class="btn g sm" data-act="rjSkip" data-id="${l.id}">이의 없이 수용</button>`);}
    if(l.st==='rej'&&E)a.push(`<button type="button" class="btn sm" data-act="rjAcc" data-id="${l.id}">상대 수용</button><button type="button" class="btn g sm" data-act="rjDen" data-id="${l.id}">재거절 회신</button>`);
    if((l.st==='rej'||l.st==='den')&&V)a.push(`<button type="button" class="btn g sm" data-act="rjWo" data-id="${l.id}">수용 · 종결</button>`);
    return [{raw:`<td class="hd nw" data-l="번호"><b>${l.id}</b></td>`},`${ymK(l.m)} · ${PRT[l.p].nm}`,`<a href="#/doc/${l.i}">${RV.docNo(D,l.i)}</a><br><span class="sm mut">${g.org}–${g.dst} ${g.flt} · ${md(D.dd[l.k][l.i])}</span>`,RV.ICH_TY[l.ty],W(l.ours),W(l.billed),`<b>${W(l.diff)}</b>`,
      pill(IST[l.st],RV.ICH_ST[l.st])+(l.st==='new'?`<br><span class="sm mut">이의 기한 ${md(l.dl)}${dd<0?' · 경과':dd<=14?` · ${dd}일 남음`:''}</span>`:'')+(l.rday&&l.st!=='new'&&l.st!=='skip'?`<br><span class="sm mut">이의 제기 ${md(l.rday)}</span>`:'')+(l.xday?`<br><span class="sm mut">${l.st==='den'?'재거절 회신':l.st==='acc'?'회수':'종결'} ${md(l.xday)}${l.why?' · '+esc(l.why):''}</span>`:'')+(l.paid&&isO(l)?'<br><span class="sm mut">정산 완료 — 이의 미수금</span>':''),{raw:`<td class="c" data-l="처리">${a.join(' ')||'—'}</td>`}];});
  return `${U.sumBar([['차이 구간',N(ls.length)+'건',W(sum(()=>true))+' 초과 청구'],['처리 대기',N(ls.filter(l=>l.st==='new').length)+'건','이의 제기 또는 수용'],['이의 진행 중',N(ls.filter(l=>l.st==='rej'||l.st==='den').length)+'건',W(sum(l=>l.st==='rej'||l.st==='den'))],['이의 미수금',W(L.ops.dsp),'정산 후 회수 대기'],['회수',W(sum(l=>l.st==='acc')),'상대 수용'],['수용 · 종결',W(sum(l=>l.st==='wo'||l.st==='skip')),'타사 청구 조정 손실']])}
    <section><h2>청구서 대조 <span class="sm mut">제휴 항공사가 자사에 청구한 금액(피청구) ↔ 자사 계산액</span></h2>${tbl([{h:'탑승 월',a:'c'},{h:'제휴 항공사'},{h:'자사 계산액',a:'r'},{h:'청구서 금액',a:'r'},{h:'차이',a:'r'},{h:'차이 구간',a:'c'},{h:'정산일',a:'c'},{h:'미해결 이의',a:'r'}],ich.map(x=>[`<b>${ymK(x.m)}</b>`,PRT[x.p].nm,W(x.in),W(x.inv),`<b>${W(x.inv-x.in)}</b>`,N(x.dn)+'건',`${md(x.day)} ${pill(x.paid?'ok':'',x.paid?'정산 완료':'정산 예정')}`,x.dsp?W(x.dsp):'—']),{empty:'수신한 청구서가 없습니다.'})}
      <p class="sm mut">청구서는 탑승 월의 다음 달 5일에 수신해 구간별로 자사 계산액(협정 요율의 운임 + 유류할증료 + 세금 − 연결 운송 수수료)과 대조합니다. 정산소(ICH)는 청구서 금액대로 다음 달 25일에 먼저 정산하므로, 그때까지 해결되지 않은 차이는 정산일에 「타사 청구 이의 미수금」으로 계상합니다. 청구서 · 차이 구간은 가상입니다.</p></section>
    <section><h2>차이 구간</h2><div class="bar">${segSel('rj.st',[['open','진행 중',ls.filter(isO).length],['done','종결',ls.length-ls.filter(isO).length],['all','전체']],f)}</div>
      ${tbl([{h:'번호'},{h:'탑승 월 · 항공사'},{h:'항공권 · 구간'},{h:'차이 유형'},{h:'자사 계산액',a:'r'},{h:'청구액',a:'r'},{h:'차이',a:'r'},{h:'상태'},{h:'처리',a:'c'}],rows,{empty:'해당하는 건이 없습니다.'})}
      <p class="sm mut">정산 담당이 수신 후 60일 안에 이의를 제기하고, 상대 항공사의 회신을 등록합니다. 상대가 수용하면 차액을 회수하고(현금 / 이의 미수금), 재거절한 건이나 이의를 제기하지 않을 건은 수입관리 팀장이 사유를 기재하고 수용 · 종결합니다(타사 청구 조정 손실 — 수입관리팀 귀속). 정산 전에 해결한 건은 정산 금액에 바로 반영합니다. 모든 처리는 처리일에 계상하므로 마감한 월은 바뀌지 않습니다.</p></section>`;};

/* ── ⑤ 만료 수입 추정 ── */
const BST={sub:'amb',ok:'ok',ret:'red',wd:''};
const brkTxt=r=>r.on?`사용 — 노쇼 후 ${r.age}일 경과분 × 만료율 ${r.rate}% × 반영 ${r.pct}%`:'사용 안 함';
ACT.brkOk=d=>run(S=>RV.brkDecide(A.D,S,d.id,me().id,true),`${d.id} 결재 — 만료 수입 추정 기준을 적용합니다.`);
ACT.brkNo=d=>whyF(d.id+' 반려','반려',1,w=>run(S=>RV.brkDecide(A.D,S,d.id,me().id,false,w),`${d.id} 기안을 반려했습니다.`));
ACT.brkWd=d=>run(S=>RV.brkCancel(A.D,S,d.id,me().id),`${d.id} 기안을 회수했습니다.`);
const vBrk=()=>{const {D,S,L}=A,T0=D.T,K=L.ops.brk,cur=RV.brkAt(S,D.M0),list=RV.brkList(S),E=canA(),V=apvA(),my=me().id,ms=[];for(let m=D.M0-1;m<=D.M0+1;m++)if(!RV.isClosed(D,S,m))ms.push(m);
  const g=(m,c)=>{const r=L.ma.get(m),v=r?-r[AI[c]]:0;return v===0?0:v;},ref={age:90,pct:80,rate:K.rates[90]};
  const rows=K.rows.map((r,j)=>{const prev=j>0&&K.rows[j-1].posted?K.rows[j-1].est:0,p=r.pol,e0=!p&&ref.rate!=null?RV.brkEst(D._base,r.end?ymLast(r.m):T0-1,ref):null;
    return [{raw:`<td class="hd c" data-l="월"><b>${ymK(r.m)}</b></td>`},p?N(r.n)+'건':'—',p?W(r.base):'—',p?(p.rate*p.pct/100).toFixed(1)+'%':'—',p?`<b>${W(r.est)}</b>`:e0?`<span class="mut">(${W(e0.est)})</span>`:'—',prev?W(-prev):'—',W(g(r.m,4310)),W(g(r.m,4300)),pill(r.posted?'ok':p?'amb':'',r.posted?'월말 인식':p?(r.end?'대상 없음':'월말 인식 예정'):'미적용')];});
  const form=E?`<form id="brkF" class="fgrid" novalidate><label class="fld2"><span>사용</span><div><select name="on"><option value="1">사용</option><option value="0">사용 안 함</option></select></div></label>
      <label class="fld2"><span>적용 시작 월</span><div><select name="from">${ms.map(m=>`<option value="${m}">${ymK(m)}</option>`).join('')}</select></div><small>마감하지 않은 전월 · 당월 · 익월</small></label>
      <label class="fld2"><span>노쇼 후 경과 일수</span><div><select name="age">${RV.BRK_AGE.map(a=>`<option value="${a}"${a===90?' selected':''}>${a}일 — 만료율 ${K.rates[a]==null?'—':K.rates[a]+'%'}</option>`).join('')}</select></div></label>
      <label class="fld2"><span>반영 비율</span><div><input type="number" name="pct" min="10" max="100" step="5" value="80"><em>%</em></div><small>10 ~ 100%, 5% 단위 — 추정의 불확실성을 고려해 낮게 설정합니다.</small></label>
      <label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="200" placeholder="예: 미행사 권리 추정 인식 도입, 만료율 재산정"></div></label><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">결재 상신</button></div></form>`
    :'<p class="sm mut">기준은 회계 · 마감 처리 권한이 있는 사용자가 기안하고 수입관리 팀장이 결재합니다.</p>';
  const docs=list.map(r=>{const a=[];if(r.st==='sub'&&V&&r.by!==my)a.push(`<button type="button" class="btn sm" data-act="brkOk" data-id="${r.id}">결재</button><button type="button" class="btn g sm" data-act="brkNo" data-id="${r.id}">반려</button>`);if(r.st==='sub'&&r.by===my)a.push(`<button type="button" class="btn g sm" data-act="brkWd" data-id="${r.id}">회수</button>`);
    return [{raw:`<td class="hd nw" data-l="문서 번호"><b>${r.id}</b></td>`},ymK(r.from),brkTxt(r),esc(r.why),`${esc(uT(r.by))} · ${md(r.day)}`,pill(BST[r.st],RV.DOC_ST[r.st])+(r.aby?`<br><span class="sm mut">${esc(uT(r.aby))} ${md(r.aday)}${r.awhy?' · '+esc(r.awhy):''}</span>`:''),{raw:`<td class="c" data-l="처리">${a.join(' ')||'—'}</td>`}];});
  return `${U.sumBar([['현재 기준',cur&&cur.on?'사용':'사용 안 함',cur&&cur.on?`${ymK(cur.from)} 시작 · 노쇼 후 ${cur.age}일 · 반영 ${cur.pct}%`:'만료일에만 인식'],['노쇼 미사용 쿠폰',WK(L.nsAmt),'선수금에 남아 있는 금액'],['과거 만료율',K.rates[90]==null?'—':K.rates[90]+'%','노쇼 후 90일 경과분 기준'],['당월 실제 만료 수입',W(g(D.M0,4300)),ymK(D.M0)]])}
    <section><h2>월별 추정 인식</h2>${tbl([{h:'월',a:'c'},{h:'대상 쿠폰',a:'r'},{h:'대상 금액',a:'r'},{h:'적용률',a:'r'},{h:'월말 추정액',a:'r'},{h:'전월분 환입',a:'r'},{h:'추정 인식 순액<br>(4310)',a:'r'},{h:'실제 만료 수입<br>(4300)',a:'r'},{h:'상태',a:'c'}],rows)}
      <p class="sm mut">노쇼 뒤 환불하지 않은 쿠폰은 유효기간 만료일(발권 후 1년)에 수익으로 전환됩니다. 추정 기준을 사용하면 그 전에, 노쇼 후 일정 기간이 지난 미환불 쿠폰 금액에 과거 만료율과 반영 비율을 곱한 금액을 <b>월말에 추정 인식</b>하고(선수금 / 만료 수입 추정 인식) <b>다음 달 1일에 환입</b>한 뒤 그 달 말에 다시 추정합니다. 실제 만료 · 환불은 종전대로 그 날짜에 처리하므로 선수금 잔액 검증은 그대로 성립하고, 월 손익에는 「월말 추정액 − 전월분 환입」만 반영됩니다. 괄호 안 금액은 기준을 사용하지 않는 달의 참고 값(90일 · 80%)입니다. 과거 만료율 = 노쇼 후 그 일수가 지나도록 환불하지 않은 쿠폰 가운데 이후에도 환불되지 않은 금액 비율(30일 ${K.rates[30]}% · 60일 ${K.rates[60]}% · 90일 ${K.rates[90]}% · 120일 ${K.rates[120]}%) — 가상 자료 기준이며, 기안 시점의 값으로 고정합니다.</p></section>
    <section><h2>기준 변경 기안</h2>${form}</section>
    <section><h2>기준 문서</h2>${tbl([{h:'문서 번호'},{h:'적용 시작',a:'c'},{h:'기준'},{h:'사유'},{h:'기안',cls:'nw'},{h:'상태'},{h:'처리',a:'c'}],docs,{empty:'기안한 문서가 없습니다 — 현재는 만료일에만 수익으로 인식합니다.'})}
      <p class="sm mut">회계 추정의 변경이므로 기안자와 결재자를 분리합니다. 결재한 기준은 적용 시작 월부터 다음 기준을 결재할 때까지 적용하며, 마감한 월에는 소급해 적용할 수 없습니다.</p></section>`;};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='brkF')return;e.preventDefault();if(!canA()){U.toast('처리 권한이 없습니다.');return;}const v=n=>f.elements[n].value,x={on:+v('on'),from:+v('from'),age:+v('age'),pct:+v('pct'),why:v('why')},T2=JSON.parse(JSON.stringify(A.S)),r=RV.brkReq(A.D,T2,A.L,x,me().id);
  if(r.err){err(f,{perm:'처리 권한이 없습니다.',from:'적용 시작 월은 마감하지 않은 전월 · 당월 · 익월 가운데 선택하십시오.',age:'경과 일수를 선택하십시오.',pct:'반영 비율은 10 ~ 100%, 5% 단위로 입력하십시오.',rate:'과거 만료율을 계산할 자료가 없습니다.',why:'사유를 입력하십시오.',ord:'이미 결재한 기준보다 이전 달로는 기안할 수 없습니다.',dup:'결재 대기 중인 기준 문서가 있습니다.',same:'현재 기준과 같습니다.'}[r.err[0]]);return;}
  U.act(`만료 수입 추정 기준(${r.id})을 결재 상신했습니다.`,S=>RV.brkReq(A.D,S,A.L,x,me().id));});

/* ── ⑥ 예산 기안 · 결재 ── */
const isHead=()=>hq()&&me().role==='본부장'&&me().st==='on';
ACT.ccBud=d=>{const D=A.D,x=RV.CC[RV.CCI[d.c]];if(!x)return;if(!canA()){U.toast('처리 권한이 없습니다.');return;}const b=RV.ccBudOf(A.S,x.c,D.M0),ms=[];for(let m=D.M0;m<=D.M0+6;m++)ms.push(m);
  U.sheet(`<h2 id="sheetT">${x.c} ${esc(x.nm)} 예산 기안</h2><p class="sm">${ymK(D.M0)} 현재 — 판매 목표 ${W(b.s)} · 할인 · 무상 한도 ${W(b.d)}. 기안한 예산은 본부장이 결재하면 대상 월부터 적용됩니다.</p>
    <form id="budF" data-c="${x.c}" novalidate><div class="dsf"><label class="fld2"><span>대상 월</span><div><select name="m">${ms.map(m=>`<option value="${m}">${ymK(m)}${m===D.M0?' (당월)':''}</option>`).join('')}</select></div></label>
      <label class="fld2"><span>적용 범위</span><div><select name="scope"><option value="m">그 달만</option><option value="f">그 달부터 계속</option></select></div></label>
      <label class="fld2"><span>월 판매 목표</span><div><input name="s" inputmode="numeric" autocomplete="off" value="${N(b.s)}"><em>원</em></div></label>
      <label class="fld2"><span>월 할인 · 무상 한도</span><div><input name="d" inputmode="numeric" autocomplete="off" value="${N(b.d)}"><em>원</em></div></label>
      <label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="200" placeholder="예: 성수기 목표 상향, 프로모션 한도 증액"></div></label></div>
      <p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">결재 상신</button></div></form>`);};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='budF')return;e.preventDefault();if(!canA()){U.toast('처리 권한이 없습니다.');return;}const v=n=>f.elements[n].value.trim(),num=t=>t===''?0:/^[\d,]+$/.test(t)?+t.replace(/,/g,''):NaN,c=f.dataset.c,x={c,m:+v('m'),scope:v('scope'),s:num(v('s')),d:num(v('d')),why:v('why')},T2=JSON.parse(JSON.stringify(A.S)),r=RV.budReq(A.D,T2,x,me().id);
  if(r.err){err(f,{perm:'처리 권한이 없습니다.',c:'예산을 설정할 수 없는 부서입니다.',m:'대상 월은 당월부터 6개월 뒤까지 선택하십시오.',amt:'금액은 0 이상의 숫자로 입력해 주십시오.',why:'사유를 입력하십시오.',dup:'이 부서에는 결재 대기 중인 예산 문서가 있습니다.',same:'대상 월의 현재 예산과 같습니다.'}[r.err[0]]);return;}
  U.sheetX();U.act(`${c} ${RV.ccNm(c)} 예산(${r.id})을 결재 상신했습니다.`,S=>RV.budReq(A.D,S,x,me().id));});
ACT.budOk=d=>run(S=>{const r=RV.budDecide(A.D,S,d.id,me().id,true);if(r.ok){const q=S.ops.bud[d.id],c=S.cfg;c.alog=c.alog||[];c.alog.push({t:Date.now(),u:S.me,k:'예산',tg:q.c+' '+RV.ccNm(q.c),b:`목표 ${W(q.s0)} · 한도 ${W(q.d0)}`,a:`목표 ${W(q.s)} · 한도 ${W(q.d)} · ${d.id} · ${ymK(q.m)} · ${q.scope==='f'?'그 달부터 계속':'그 달만'}`});if(c.alog.length>300)c.alog.splice(0,c.alog.length-300);}return r;},`${d.id} 결재 — 대상 월부터 예산을 적용합니다.`);        // 결재한 예산은 변경 이력에도 남김
ACT.budNo=d=>whyF(d.id+' 반려','반려',1,w=>run(S=>RV.budDecide(A.D,S,d.id,me().id,false,w),`${d.id} 기안을 반려했습니다.`));
ACT.budWd=d=>run(S=>RV.budCancel(A.D,S,d.id,me().id),`${d.id} 기안을 회수했습니다.`);
const budSec=()=>{const list=RV.budList(A.S),H=isHead(),my=me().id,dl=(a,b)=>a===b?W(b):`${W(a)} → <b>${W(b)}</b>`;
  const rows=list.map(r=>{const a=[];if(r.st==='sub'&&H&&r.by!==my)a.push(`<button type="button" class="btn sm" data-act="budOk" data-id="${r.id}">결재</button><button type="button" class="btn g sm" data-act="budNo" data-id="${r.id}">반려</button>`);if(r.st==='sub'&&r.by===my)a.push(`<button type="button" class="btn g sm" data-act="budWd" data-id="${r.id}">회수</button>`);
    return [{raw:`<td class="hd nw" data-l="문서 번호"><b>${r.id}</b></td>`},`${r.c} ${esc(RV.ccNm(r.c))}`,`${ymK(r.m)} ${pill('',r.scope==='f'?'그 달부터 계속':'그 달만')}`,dl(r.s0,r.s),dl(r.d0,r.d),esc(r.why),`${esc(uT(r.by))} · ${md(r.day)}`,pill(BST[r.st],RV.DOC_ST[r.st])+(r.aby?`<br><span class="sm mut">${esc(uT(r.aby))} ${md(r.aday)}${r.awhy?' · '+esc(r.awhy):''}</span>`:''),{raw:`<td class="c" data-l="처리">${a.join(' ')||'—'}</td>`}];});
  return `<section><h2>예산 문서 <span class="sm mut">기안 · 결재</span></h2>${tbl([{h:'문서 번호'},{h:'부서'},{h:'대상 월'},{h:'판매 목표',a:'r'},{h:'할인 · 무상 한도',a:'r'},{h:'사유'},{h:'기안',cls:'nw'},{h:'상태'},{h:'처리',a:'c'}],rows,{empty:'기안한 예산 문서가 없습니다.'})}
    <p class="sm mut">회계 · 마감 처리 권한이 있는 사용자가 부서 · 대상 월(당월 ~ 6개월 뒤)을 정해 기안하고, 본부장이 결재합니다(기안자 본인 결재 불가). 결재 전에는 예산이 변경되지 않습니다. 「그 달만」 예산이 「그 달부터 계속」 예산보다 우선하며, 결재한 할인 · 무상 한도는 운임 기안의 한도 초과 판정(2단계 결재선)에 바로 적용됩니다.</p></section>`;};
const vRep0=U.CCV.vRep;U.CCV.vRep=()=>vRep0()+(P.cc.v==='bud'?budSec():'');

/* 대시보드 · 인수인계의 「남아 있는 업무」에 새 업무를 더한다 */
const todos0=U.todos;U.todos=()=>{const t0=todos0(),{D,S,L}=A,O=L.ops,t=[];if(!O)return t0;
  const aq=RV.acmList(S).filter(r=>r.st==='sub').length;if(aq||O.acmN)t.push({lv:'amb',stp:'정산',go:'st-acm',h:`ACM ${aq?`결재 대기 ${N(aq)}건`:''}${aq&&O.acmN?' · ':''}${O.acmN?`지급 확인 대기 ${N(O.acmN)}건`:''}`,p:`대리점 환급 문서입니다${O.acm?` — ACM 미지급금 ${W(O.acm)}`:''}.`,b:'ACM 관리'});
  const co=O.cbLock?[]:O.cb.filter(c=>c.st==='new'||c.st==='rep');if(co.length){const od=co.filter(c=>c.due<D.T).length;t.push({lv:od?'red':'amb',stp:'정산',go:'st-cb',h:`지불 거절 ${N(co.length)}건 진행 중`,p:`${W(O.cbOpen)} — 소명 기한 ${md(Math.min(...co.map(c=>c.due)))}${od?` · 기한 경과 ${N(od)}건`:''}. 소명 자료를 제출하고 결과를 등록합니다.`,b:'지불 거절 관리'});}
  const iq=O.ich.filter(l=>l.st==='new'),id=O.ich.filter(l=>l.st==='den');if(iq.length+id.length)t.push({lv:'amb',stp:'정산',go:'st-rej',h:`타사 청구 차이 ${N(iq.length+id.length)}건 처리 대기`,p:[iq.length&&`이의 제기 여부 결정 ${N(iq.length)}건(${W(iq.reduce((s,l)=>s+l.diff,0))})`,id.length&&`재거절 회신 ${N(id.length)}건`].filter(Boolean).join(' · ')+'.',b:'타사 청구 이의'});
  const dq=RV.budList(S).filter(r=>r.st==='sub').length+RV.brkList(S).filter(r=>r.st==='sub').length;if(dq)t.push({lv:'amb',stp:'마감',go:RV.brkList(S).some(r=>r.st==='sub')?'ac-brk':'rp-cc',h:`예산 · 만료 수입 추정 기준 결재 대기 ${N(dq)}건`,p:'기안한 문서가 결재 대기 중입니다.',b:'문서 확인'});
  let k=-1;t0.forEach((x,j)=>{if(x.stp==='정산'||x.stp==='보고'||x.stp==='수신')k=j;});t0.splice(k+1,0,...t);return t0;};        // 정산 단계 업무 뒤에 넣는다

U.X141={vVoid,vAcm,vCb,vRej,vBrk};
})();
