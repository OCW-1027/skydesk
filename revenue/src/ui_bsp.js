/* SkyDesk Revenue — 화면 ⑦(v0.7): BSP 대조 — 여행사 판매 보고(BSP) 파일 ↔ 자사 항공권(항공권 번호 기준)
   일치 / 금액 차이 / 발권 기록 확인 불가 / BSP 기록 없음으로 나누고, 금액 차이는 심사 적발 내역과 연결한다. 파일 합계는 정산 회차 청구액과 맞춰 본다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,ENT,EI,dstr}=RV,BS=RV.BSP;
const {$,esc,N,W,md,ymK,tbl,segSel,A,P,ACT}=U;
P.bs={ent:'BSPKR',per:0,tab:'diff'};
const canE=()=>U.me().unit==null&&U.lv('settle')>=2;
const pers=()=>RV.bspPers(A.D,P.bs.ent,5);
const perN=p=>p.w?`${md(p.from)} ~ ${md(p.to)} 주간`:`${ymK(p.m)} ${p.p+1}회차(${+dstr(p.from).slice(8)} ~ ${+dstr(p.to).slice(8)}일)`;
const fname=(ent,p)=>`Liberaura_Revenue_가상BSP보고_${ent}_${dstr(p.from)}_${dstr(p.to)}.csv`;
const mb=b=>b>=1048576?(b/1048576).toFixed(1)+'MB':Math.max(1,Math.round(b/1024))+'KB';
function load(){if(A.bsp!==undefined||A.bsLoading)return;A.bsLoading=1;U.att.get('bsp').then(x=>{A.bsp=x&&x.B&&x.B.rows?Object.assign({},x,{B:RV.bspUp(x.B)}):null;A.bsLoading=0;U.render();});}
const logIt=m=>{(A.S.log=A.S.log||[]).push({t:Date.now(),m,u:A.S.me});if(A.S.log.length>300)A.S.log.shift();U.saveS();};
function take(text,name,size){if(!canE())return;A.bsErr='';let B;
  try{B=RV.bspParse(text);}catch(e){A.bsErr=e.message==='NOCOL'?'항공권 번호 · 거래 구분 · 순액에 해당하는 열을 찾지 못했습니다.':'열 이름 행을 찾지 못했습니다. 양식 안내의 열 이름을 확인해 주십시오.';U.render();return;}
  if(EI[B.meta.ent]==null||BS.BCUR[B.meta.ent]==null){A.bsErr='머리말의 「BSP:」 값을 확인할 수 없습니다. '+BS.BSPS.join(' · ')+' 중 하나여야 합니다.';U.render();return;}
  A.bsp={B,name,size,t:Date.now()};P.bs.tab='diff';U.att.put('bsp',A.bsp);logIt(`BSP 판매 보고 파일 「${name}」을 읽었습니다(${N(B.rows.length)}건).`);U.render();U.toast(`BSP 판매 보고 ${N(B.rows.length)}건을 읽어 대조했습니다.`);}
const cur=()=>{const ps=pers();return ps.find(p=>p.key===+P.bs.per)||ps[0];};
ACT.bspGen=()=>{const p=cur(),x=RV.bspExport(A.D,P.bs.ent,p.key),a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿',x.text],{type:'text/csv'}));a.download=fname(P.bs.ent,p);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);U.toast(`가상 BSP 판매 보고 파일을 다운로드했습니다(${N(x.rows)}건).`);};
ACT.bspGenUp=()=>{const p=cur(),x=RV.bspExport(A.D,P.bs.ent,p.key);take(x.text,fname(P.bs.ent,p),x.text.length);};
ACT.bspDel=()=>{const nm=A.bsp&&A.bsp.name;A.bsp=null;A.bsErr='';U.att.put('bsp',null);logIt(`BSP 판매 보고 파일 「${nm}」을 삭제했습니다.`);U.render();U.toast('업로드한 BSP 판매 보고를 삭제했습니다.');};
ACT.bspAsk=d=>U.act(d.k.indexOf('|bo|')>0?'발권 기록이 없는 BSP 보고 건의 확인을 대리점에 요청했습니다.':'BSP에 보고되지 않은 판매 건의 확인을 대리점에 요청했습니다.',S=>{(S.bspx=S.bspx||{})[d.k]={day:A.D.T,u:S.me};});
document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='bsFile')return;const f=t.files&&t.files[0];t.value='';if(!f||!canE())return;const buf=await f.arrayBuffer();let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(x){text=new TextDecoder('euc-kr').decode(buf);}take(text,f.name,f.size);});
Object.assign(U.WR,{bspGenUp:'settle',bspDel:'settle',bspAsk:'settle',bspAdm:'audit',bspAdmGo:'audit'});
/* v0.14.1 — 금액 차이 건의 ADM 일괄 발행: 대상 확인 → 발행 */
ACT.bspAdm=()=>{const R=A.bsR;if(!R)return;const pl=RV.bspAdmPlan(A.D,A.S,R);if(!pl.n){U.toast('발행할 대상이 없습니다.');return;}
  U.sheet(`<h2 id="sheetT">ADM 일괄 발행</h2><p>${ENT[EI[R.ent]].nm} ${dstr(R.from)} ~ ${dstr(R.to)} BSP 대조의 금액 차이 가운데 심사 적발액으로 모두 설명되는 대기 건입니다.</p>
    ${tbl([{h:'항공권 번호',cls:'nw'},{h:'거래',a:'c'},{h:'적발 사유'},{h:'운임 차액',a:'r'},{h:'행정 수수료',a:'r'}],pl.go.slice(0,12).map(g=>[g.tk.slice(0,3)+'-'+g.tk.slice(3),BS.TYN[g.ty],g.fs.map(f=>RV.RULES[f.rule].nm).join(' · '),W(g.fs.reduce((s,f)=>s+f.amt,0)),W(g.fs.reduce((s,f)=>s+f.fee,0))]),{cls:'plain',foot:[`<b>합계 ${N(pl.n)}건</b>`,'','',`<b>${W(pl.amt)}</b>`,`<b>${W(pl.fee)}</b>`]})}${pl.n>12?`<p class="sm mut">외 ${N(pl.n-12)}건</p>`:''}
    <p class="sm mut">발행하면 ADM 미수금 / ADM 수입으로 ${W(pl.amt+pl.fee)}을 금일 자로 계상하고, 각 건은 「ADM 관리」에서 소명 · 확정 · 수금을 이어서 처리합니다. 실행 취소 단추로 되돌릴 수 있습니다.</p>
    <div class="bar act"><button type="button" class="btn" data-act="bspAdmGo">${N(pl.n)}건 발행</button></div>`);};
ACT.bspAdmGo=()=>{const R=A.bsR;if(!R)return;const T2=JSON.parse(JSON.stringify(A.S)),r=RV.bspAdmIssue(A.D,T2,R,U.me().id);U.sheetX();if(r.err){U.toast(r.err==='PERM'?'처리 권한이 없습니다.':'발행할 대상이 없습니다.');return;}
  U.act(`BSP 대조의 금액 차이 ${N(r.n)}건에 ADM을 발행했습니다(${W(r.amt+r.fee)}).`,S=>RV.bspAdmIssue(A.D,S,R,U.me().id));};

const KN={amt:['금액 차이','red'],vd:['무효 불일치','red'],vs:['무효 불일치','red'],bo:['발권 기록 확인 불가','amb'],oo:['BSP 기록 없음','amb'],ok:['일치','ok']};
function vBsp(){load();if(!BS.BSPS.includes(P.bs.ent))P.bs.ent='BSPKR';const D=A.D,E=canE(),ps=pers(),p=cur(),X=A.bsp;
  const ctl=`<section><h2>가상 BSP 판매 보고 파일 <span class="sm mut">벨라에어(가상 항공사)</span></h2>
    <p>BSP와 정산 주기를 선택하면 해당 주기에 여행사가 보고한 발권 · 환불 · 변경 수수료를 파일로 생성합니다. 무효(VOID) · 교환 발권(EXCH) 거래도 함께 생성합니다. 시연을 위해 보고 누락 판매 3건, 발권 기록이 없는 보고 2건, 탑승일이 지난 항공권의 무효 보고 1건을 포함하며, 입금 대조의 초과 입금 회차에는 자사 무효 항공권의 발권 보고 1건이 포함됩니다.</p>
    <div class="bar">${segSel('bs.ent',BS.BSPS.map(id=>[id,ENT[EI[id]].nm.replace('BSP ','')]),P.bs.ent)}</div><div class="bar">${segSel('bs.per',ps.map(x=>[x.key,perN(x)]),p.key)}</div>
    <div class="bar"><button type="button" class="btn g" data-act="bspGen">가상 파일 다운로드</button>${E?`<button type="button" class="btn" data-act="bspGenUp">가상 파일 업로드</button><label class="btn g" for="bsFile">파일 선택</label><input type="file" id="bsFile" accept=".csv,.CSV,text/csv" class="vh">${X?'<button type="button" class="btn q" data-act="bspDel">업로드 파일 삭제</button>':''}`:''}</div>
    ${A.bsErr?`<p class="ferr" role="alert">${A.bsErr}</p>`:''}</section>`;
  if(A.bsp===undefined)return ctl+'<p class="empty">업로드 파일을 불러오는 중입니다.</p>';
  if(!X)return ctl+`<section><h2>양식 안내 <span class="sm mut">간이 양식 — 머리말 4행 · 열 이름 1행 · 11개 열</span></h2>
    ${tbl([{h:'열 이름',w:'30%'},{h:'내용'}],[['AgentCode · AgentName','대리점 번호와 이름'],['TransactionType','거래 구분 — SALE(발권) · REFUND(환불) · FEE(변경 수수료) · VOID(무효 — 금액 0) · EXCH(교환 발권 — 금액은 추가로 징수한 운임 차액, 없으면 0)'],['TicketNumber','항공권 번호 13자리 — 대조의 기준'],['TransactionDate','거래일'],['Currency','BSP 정산 통화'],['DocumentAmount','총액(운임 + 유류할증료 + 세금 · 공항료). 환불은 음수'],['CommissionAmount','판매 수수료'],['NetAmount','순 정산액 = 총액 − 수수료 — 필수'],['FormOfPayment','결제 구분(CA 현금 · CC 카드)'],['RelatedTicketNumber','교환 발권(EXCH)의 원 항공권 번호 — 없어도 처리합니다(이전 10개 열 양식)']].map(r=>[`<code>${r[0]}</code>`,r[1]]),{cls:'plain'})}
    <p class="sm mut">이 데모의 간이 양식입니다. 실제 BSP가 항공사에 제공하는 파일은 IATA의 공식 규격을 따르므로, 실제 적용에는 그 규격의 변환기가 필요합니다. 대조 기준과 결과 구분은 같습니다.</p></section>`;
  const B=X.B,R=RV.bspRecon(D,A.S,A.L,B);if(R.err)return ctl+'<p class="ferr">파일의 BSP 값을 확인할 수 없습니다.</p>';
  const s=R.sum,u=RV.MINU(R.c),LA=v=>(u===1?N(Math.round(v)):Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}))+' '+R.cur,bx=A.S.bspx||{},nd=s.amt+s.bo+s.oo+s.vd+s.vs,nVE=R.rows.filter(r=>r.ty==='VOID'||r.ty==='EXCH').length,pl=RV.bspAdmPlan(D,A.S,R),canAu=U.me().unit==null&&U.lv('audit')>=2;A.bsR=R;
  const tabs=[['diff','확인 필요',nd],['amt','금액 차이',s.amt],['vx','무효 불일치',s.vd+s.vs],['bo','발권 기록 확인 불가',s.bo],['oo','BSP 기록 없음',s.oo],['ok','일치',s.ok]];if(!tabs.some(t=>t[0]===P.bs.tab))P.bs.tab='diff';
  const ord={amt:0,vs:1,vd:2,bo:3,oo:4,ok:5},list=R.rows.filter(r=>P.bs.tab==='diff'?r.k!=='ok':P.bs.tab==='vx'?r.k==='vd'||r.k==='vs':r.k===P.bs.tab).sort((a,b)=>ord[a.k]-ord[b.k]||Math.abs(b.d)-Math.abs(a.d));
  const tkF=t=>t.slice(0,3)+'-'+t.slice(3),ask=(r,lab)=>{const k=`${R.ent}|${R.from}|${r.k}|${r.tk}${r.ty}`,q=bx[k];return lab+(q?` — <span class="pill blu">확인 요청 ${md(q.day)}</span>`:E?` <button type="button" class="btn sm g" data-act="bspAsk" data-k="${k}">확인 요청</button>`:'');},
  act=r=>{if(r.k==='ok')return r.hd?'<span class="pill amb">장부 보류</span>':r.ty==='EXCH'?`원 항공권 ${tkF(r.rel)}`:r.ty==='VOID'?'무효 기록 일치':'—';
    /* v0.14.1 — 무효 · 교환 발권 */
    if(r.k==='vs'){const b=R.bt,q=b?RV.acmOf(A.S,b.id):null,fit=b&&b.st==='over'&&Math.abs(b.diff-r.kK)<=1;return '자사 무효 항공권 — 대리점이 발권으로 보고해 초과 정산한 금액(ACM 대상)'+(q?` — <a href="#/st-acm"><span class="pill amb">${q.id} ${RV.ACM_ST[q.st]}</span></a>`:b&&b.res&&b.res.why==='acm'?' — <a href="#/st-acm">ACM 발행</a>':fit&&!b.res&&E?` <button type="button" class="btn sm" data-act="acmNew" data-bid="${b.id}" data-tk="${r.tk}">ACM 기안</button>`:fit?' — <a href="#/st-rec">입금 대조의 초과 입금</a>':'');}
    if(r.k==='vd')return ask(r,`BSP 무효 보고 — 자사 기록은 유효${r.fl?` · 탑승 ${r.fl}구간(무효 후 사용 — ADM 대상)`:''}`)+(r.hd?' <span class="pill amb">장부 보류</span>':'');
    if(r.ty==='EXCH'&&r.k==='amt'&&r.nt)return ask(r,(r.nt==='rel'?`새 번호와 원 번호가 서로 다른 거래 — 파일의 원 번호 ${tkF(r.rel)}, 자사 기록상 새 번호 ${tkF(r.tk)}의 원 항공권 ${tkF(r.xrel)}`:`새 항공권 번호가 자사 기록(${tkF(RV.exchNo(r.i).replace('-',''))})과 다름`)+' · ADM 일괄 발행 제외');      /* R32-01 · 02: 파일 · 자사 원 번호를 함께, 확인 요청 */
    if(r.ty==='EXCH'&&r.k==='amt')return r.f&&r.f.length?`운임 차액 과소 징수 — 기준 ${LA(r.x)}${r.d>0?' · ADM 대상':''}`:`교환 발권의 보고 금액 확인 필요(기준 ${LA(r.x)})`;
    if(r.ty==='VOID'&&r.k==='amt')return '무효 거래의 보고 금액 확인 필요(기준 0)';
    if(r.ty==='EXCH'&&r.k==='bo')return ask(r,'원 항공권의 변경 기록 없음');
    if((r.ty==='EXCH'||r.ty==='VOID')&&r.k==='oo')return ask(r,r.ty==='VOID'?'자사 무효 기록 — BSP 보고 누락':'자사 변경 기록 — BSP 교환 발권 보고 누락');
    if(r.k==='amt')return (r.f.length?r.f.map(f=>RV.RULES[f.rule].nm).join(' · ')+` — <a href="#/doc/${r.i}">심사 내역</a>`:'보고 금액 확인 필요')+(r.hd?' <span class="pill amb">장부 보류</span>':'');
    const k=`${R.ent}|${R.from}|${r.k}|${r.tk}${r.ty}`,q=bx[k];return (r.k==='bo'?'자사 발권 기록 없음':'BSP 보고 누락')+(q?` — <span class="pill blu">확인 요청 ${md(q.day)}</span>`:E?` <button type="button" class="btn sm g" data-act="bspAsk" data-k="${k}">확인 요청</button>`:'');};
  A.gridCsv=[`Liberaura_Revenue_BSP대조_${R.ent}_${dstr(R.from)}.csv`,[['구분','거래','항공권번호','대리점','거래일','BSP보고순액','기준순액','차이','통화','사유']].concat(R.rows.filter(r=>r.k!=='ok').map(r=>[KN[r.k][0],BS.TYN[r.ty],r.tk,r.agn,r.day?dstr(r.day):'',r.b,r.x==null?'':r.x,r.d,R.cur,r.f.map(f=>RV.RULES[f.rule].nm).join(' / ')]))];
  const is=Object.keys(B.iss),t=R.tie;
  return ctl+`<section><h2>대조 결과 <span class="sm mut"><span data-noi18n>${esc(X.name)}</span> · ${mb(X.size)}</span></h2>
    ${U.sumBar([['BSP 보고',N(B.rows.length)+'건',`${ENT[EI[R.ent]].nm} · ${dstr(R.from)} ~ ${dstr(R.to)}`],['일치',N(s.ok)+'건',''],['금액 차이',N(s.amt)+'건',s.adm?'ADM 대상 '+LA(s.adm):''],['무효 불일치',N(s.vd+s.vs)+'건',`무효 · 교환 발권 행 ${N(nVE)}건`],['발권 기록 확인 불가',N(s.bo)+'건','자사 발권 기록 없음'],['BSP 기록 없음',N(s.oo)+'건','BSP 보고 누락']])}
    ${B.meta.old?`<p class="note warn" role="alert"><b>이전 버전에서 읽은 파일</b> ${B.meta.curUnk?'모든 행의 통화 값이 비어 있어 통화 열 유무를 확인할 수 없습니다. 원본 파일을 다시 업로드해 주십시오.':'현재 기준(통화 검사 포함)으로 다시 검사했습니다.'+(B.iss.cur?` 통화 불일치 ${N(B.iss.cur.n)}건을 대조에서 제외했습니다.`:'')}</p>`:''}
    ${is.length?`<p class="note warn"><b>읽지 못한 행 ${N(B.meta.skip)}건</b> ${is.map(k=>BS.BISS[k]+' '+N(B.iss[k].n)+'건(행 '+B.iss[k].rows.join(' · ')+')').join(' / ')} — 대조에서 제외했습니다.</p>`:''}
    ${pl.n||pl.skip.none||pl.skip.part?`<p class="note"><b>ADM 일괄 발행</b> 과소 정산한 금액 차이 가운데 심사 적발액으로 모두 설명되는 대기 건은 ${N(pl.n)}건(${W(pl.amt+pl.fee)})입니다.${pl.skip.done?` 이미 발행했거나 처리한 건 ${N(pl.skip.done)}건,`:''}${pl.skip.none+pl.skip.part?` 적발 사유가 없거나 차이가 적발액과 달라 직접 확인할 건 ${N(pl.skip.none+pl.skip.part)}건,`:''}${pl.skip.held?` 장부 보류 ${N(pl.skip.held)}건`:''}${pl.n&&canAu?` <button type="button" class="btn sm" data-act="bspAdm">ADM 일괄 발행</button>`:pl.n?' — 발행은 심사 처리 권한이 있는 사용자가 합니다.':''}</p>`:''}
    ${pl.skip.nt?`<p class="note warn">번호 확인이 필요한 교환 발권 ${N(pl.skip.nt)}건은 ADM 일괄 발행에서 제외했습니다. 「금액 차이」 탭에서 대리점에 확인을 요청한 뒤 처리합니다.</p>`:''}
    ${U.bsNote(R,E)}
    <div class="bar">${segSel('bs.tab',tabs,P.bs.tab)}${nd?'<span class="sp"></span><button type="button" class="btn g" data-act="gridCsv">CSV</button>':''}</div>
    ${tbl([{h:'구분',a:'c'},{h:'거래',a:'c'},{h:'항공권 번호',cls:'nw'},{h:'대리점'},{h:'거래일',a:'c',cls:'nw'},{h:'BSP 보고 순액',a:'r'},{h:'기준 순액',a:'r'},{h:'차이',a:'r'},{h:'사유 · 조치'}],list.slice(0,P.gn).map(r=>[`<span class="pill ${KN[r.k][1]}">${KN[r.k][0]}</span>`,BS.TYN[r.ty],
      {raw:`<td class="hd nw" data-l="항공권 번호">${r.i!=null?`<a href="#/doc/${r.i}">${tkF(r.tk)}</a>`:tkF(r.tk)}</td>`},esc(r.agn),r.day?md(r.day):'—',r.k==='oo'?'—':LA(r.b),r.x==null?'—':LA(r.x),r.k==='ok'||r.k==='bo'||(r.k==='oo'&&(r.ty==='VOID'||r.ty==='EXCH'))?'—':`<b class="${r.d>0?'neg':''}">${LA(r.d)}</b>`,act(r)+U.bsTag(R,r)]),{empty:P.bs.tab==='ok'?'일치한 건이 없습니다.':'확인이 필요한 건이 없습니다.'})}${U.more(list.length)}
    <p class="sm mut">기준 순액 = 자사 항공권의 총액에서 계약 수수료를 차감한 금액(환불 · 변경은 규정상 수수료 기준). 차이 = 기준 순액 − BSP 보고 순액이며, 양수는 대리점이 과소 정산한 금액(ADM 대상), 음수는 과다 정산한 금액(ACM 대상)입니다. 심사 적발액으로 설명되는 금액 차이는 이 화면에서 ADM을 일괄 발행할 수 있고, 건별 처리는 <a href="#/au-new">심사 적발</a>에서 합니다. 교환 발권(EXCH) 행은 징수해야 할 운임 차액(없으면 0), 무효(VOID) 행은 금액 0이 기준이며 자사의 <a href="#/sale-void">무효 · 교환 발권 내역</a>과 번호로 대조합니다 — 자사에서 무효인 항공권을 발권으로 보고한 건은 ACM, 탑승한 항공권을 무효로 보고한 건은 대리점 확인 후 ADM 대상입니다.</p></section>
    ${t?`<section><h2>장부 대조 <span class="sm mut">${perN(R.per)} 정산 회차 청구액</span></h2>
      ${tbl([{h:'항목'},{h:'금액(원)',a:'r',w:'34%'}],[['파일의 순 정산액 합계'+(R.c?'(거래일 환율로 환산)':''),W(Math.round(s.fileK))],['− 발권 기록 확인 불가 건',W(-Math.round(s.boK))],['− 자사 무효 건(BSP 발권 보고)',W(-Math.round(s.vsK))],['+ BSP 기록 없음 건',W(Math.round(s.ooK))],['− 장부 보류분'+(s.heldN?` ${s.heldN}건`:''),W(-Math.round(s.heldK))],[{raw:'<td data-l="항목"><b>= 계산한 청구액</b></td>'},`<b>${W(Math.round(t.calc))}</b>`],['장부의 정산 회차 청구액',W(Math.round(t.batch))],
        [{raw:'<td data-l="항목"><b>차이</b></td>'},`<b>${W(Math.round(t.d))}</b> <span class="pill ${!t.ok?'red':B.meta.skip||B.meta.curUnk?'amb':'ok'}">${!t.ok?'불일치':B.meta.skip?'일치 — 제외 행 확인 필요':B.meta.curUnk?'일치 — 재업로드 필요':'일치'}</span>`]],{cls:'plain'})}
      ${t.ok&&B.meta.skip?`<p class="note warn"><b>제외 행 ${N(B.meta.skip)}건</b> 읽지 못한 행은 파일 합계에서 제외되고 해당 항공권은 「BSP 기록 없음」으로 분류되므로 계산상 차이는 0입니다. 제외 사유(통화 불일치 · 형식 오류 등)를 BSP에 확인한 뒤 수정된 파일을 다시 업로드해 주십시오.</p>`:''}
      <p class="sm mut">${R.c?`외화 정산이므로 환산 반올림 허용 범위(${W(t.tol)}) 이내이면 일치로 처리합니다. `:''}장부의 청구액은 <a href="#/st-batch">정산 회차별 내역</a>의 금액입니다. 장부 보류분은 <a href="#/in-err">수신 오류 · 보류</a>에서 반영하면 해소됩니다.</p></section>`
      :`<section><h2>장부 대조</h2><p class="note">파일의 기간이 정산 주기 하나와 일치하지 않아 정산 회차 청구액과는 대조하지 않았습니다.</p></section>`}`;}
U.BSPV={vBsp};
})();
