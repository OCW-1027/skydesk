/* SkyDesk Revenue v0.23.0 — 기능 묶음 2 화면: BSP 차이 관리 · 회계 전송 대조 · 업무 인수인계 · 마감 자료
   계산과 기록은 engine_x26.js(RV.X26). 네 기능 모두 처리 기록만 남기고 장부 금액은 바꾸지 않는다 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,X=RV.X26,{AG,ENT,EI,ACC,ymOf,ymLast,dstr,dnum}=RV,{esc,N,W,WK,md,mdw,ymK,ymL,tbl,segSel,A,P,ACT}=U;
const pill=(c,t)=>`<span class="pill ${c}">${t}</span>`,me=()=>U.me(),hq=()=>me().unit==null,canS=()=>hq()&&U.lv('settle')>=2,canB=()=>hq()&&U.lv('acct')>=2,uT=id=>esc(U.uOf(id).nm),uF=id=>{const u=U.uOf(id);return `${esc(u.nm)} <span class="sm mut">${esc(u.title)}</span>`;};
const LA=(c,cur,v)=>c?Number(v).toLocaleString('en-US',{minimumFractionDigits:RV.MINU(c)===1?0:2,maximumFractionDigits:RV.MINU(c)===1?0:2})+' '+cur:W(v);
const tkF=t=>t.slice(0,3)+'-'+t.slice(3),btn=(act,t,d,c)=>`<button type="button" class="btn sm ${c||''}" data-act="${act}"${Object.keys(d||{}).map(k=>` data-${k}="${esc(d[k])}"`).join('')}>${t}</button>`;
const EM={PERM:'처리 권한이 없습니다.',OWN:'담당자에게 정산 처리 권한이 없습니다.',DUE:'회신 기한은 오늘부터 90일 안의 날짜로 입력해 주십시오.',WHY:'사유를 선택해 주십시오.',NONE:'등록할 대상이 없습니다.',SAME:'변경한 내용이 없습니다.',MEMO:'내용을 입력해 주십시오.',HOW:'처리 방법을 선택해 주십시오.',AMT:'금액은 남은 금액 이하의 숫자로 입력해 주십시오.',ST:'이미 처리되었거나 현재 실행할 수 없는 처리입니다.',DONE:'이미 회신을 받은 전송입니다.',TO:'인수자를 선택해 주십시오.',TOP:'BSP 차이를 인계하려면 인수자에게 정산 처리 권한이 있어야 합니다.',DUP:'같은 인수자가 아직 수령하지 않은 인계서가 있습니다.',WHYT:'사유를 입력해 주십시오.',EMPTY:'인계할 업무를 선택하거나 의견을 입력해 주십시오.'};
const err=(f,m)=>{const p=f.querySelector('.ferr');if(p){p.textContent=m;p.hidden=false;}};
/* 사본에서 먼저 실행해 보고, 문제가 없으면 실제 처리 */
const dry=fn=>fn(JSON.parse(JSON.stringify(A.S)));
const rdo=(nm,opts,cur)=>`<div class="rdo" role="radiogroup">${opts.map(o=>`<label><input type="radio" name="${nm}" value="${esc(o[0])}"${String(o[0])===String(cur)?' checked':''}><span>${o[1]}</span></label>`).join('')}</div>`;
const fld=(t,h,o)=>`<div class="fld2 ${o&&o.w?'w':''}"><span>${t}</span>${h}${o&&o.s?`<small>${o.s}</small>`:''}</div>`;
const inT=(nm,v,ph,max)=>`<div><input type="text" name="${nm}" maxlength="${max||200}" value="${esc(v||'')}" placeholder="${esc(ph||'')}" aria-label="${esc(ph||nm)}"></div>`;
const form=(id,d,body,b)=>`<form id="${id}" novalidate${Object.keys(d||{}).map(k=>` data-${k}="${esc(d[k])}"`).join('')}><div class="dsf">${body}</div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">${b}</button></div></form>`;
const onSub=(id,fn)=>document.addEventListener('submit',e=>{const f=e.target;if(f.getAttribute('id')!==id)return;e.preventDefault();fn(f,k=>{const x=f.elements[k];return x?String(x.value||'').trim():'';});});
const dIn=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?dnum(s):NaN;

/* ── ① BSP 차이 관리 ── */
P.bd={f:'open'};
const KN={amt:['금액 차이','red'],vd:['무효 불일치','red'],vs:['무효 불일치','red'],bo:['발권 기록 확인 불가','amb'],oo:['BSP 기록 없음','amb']};
const bdSt=w=>w.ex?pill('red','초과 처리 · 확인 필요'):w.st==='done'?pill('ok',w.x.stl.length?'종결':'문서로 처리'):w.over?pill('red',`기한 ${N(w.over)}일 경과`):w.st==='ans'?pill('blu','회신 받음'):pill('amb','회신 대기');
const owns=()=>U.HQU.filter(id=>X.can(A.S,id,'settle'));
const krw=(x,v)=>x.c?v*RV.fxOf(x.c,ymOf(x.tday)):v;
U.bsNote=(R,E)=>{const g=(A.S.ops&&A.S.ops.bdc)||{},d=R.rows.filter(r=>r.k!=='ok'),n=d.filter(r=>g[X.bdKey(R,r)]).length;if(!d.length)return '';
  return `<p class="note" id="bdNote"><b>차이 관리</b> <span>확인이 필요한 ${N(d.length)}건 가운데 ${N(n)}건의 담당자와 회신 기한을 등록했습니다.</span> ${E&&n<d.length?btn('bdNew',`미등록 ${N(d.length-n)}건 등록`):''} <a href="#/st-bsx">BSP 차이 관리</a></p>`;};
U.bsTag=(R,r)=>{const x=r.k==='ok'?null:((A.S.ops&&A.S.ops.bdc)||{})[X.bdKey(R,r)];return x?`<br><span class="sm mut">담당 ${uT(x.ow)} · 회신 기한 ${md(x.due)}</span>`:'';};
ACT.bdNew=()=>{const R=A.bsR;if(!R)return;if(!canS()){U.toast(EM.PERM);return;}const g=(A.S.ops&&A.S.ops.bdc)||{},n=R.rows.filter(r=>r.k!=='ok'&&!g[X.bdKey(R,r)]).length;
  U.sheet(`<h2 id="sheetT">BSP 차이 등록</h2><p class="sm">${ENT[EI[R.ent]].nm} ${md(R.from)} ~ ${md(R.to)} 대조에서 아직 등록하지 않은 ${N(n)}건에 같은 담당자와 회신 기한을 지정합니다. 등록한 뒤 건별로 변경할 수 있습니다.</p>
    ${form('bdRegF',{},fld('담당자',rdo('ow',owns().map(id=>[id,uF(id)]),X.can(A.S,me().id,'settle')?me().id:''),{w:1})+fld('회신 기한',`<div><input type="date" name="due" value="${dstr(A.D.T+7)}" min="${dstr(A.D.T)}" max="${dstr(A.D.T+90)}" aria-label="회신 기한"></div>`)+fld('사유',rdo('why',[['auto','차이 유형에 따라 자동 지정']].concat(Object.entries(X.BD_WHY)),'auto'),{w:1})+fld('메모(선택)',inT('memo','','예: 대리점별로 정정 보고 요청'),{w:1}),`${N(n)}건 등록`)}`);};
onSub('bdRegF',(f,v)=>{const R=A.bsR;if(!R)return;const o={ow:v('ow'),due:dIn(v('due')),why:v('why'),memo:v('memo')},rows=R.rows,r=dry(S=>X.bdReg(A.D,S,R,rows,o,me().id));if(r.err)return err(f,EM[r.err]);U.sheetX();U.act(`BSP 차이 ${N(r.n)}건의 담당자와 회신 기한을 등록했습니다.`,S=>X.bdReg(A.D,S,R,rows,o,me().id));});
const HT={reg:'등록',own:'담당 · 기한 변경',ans:'회신 등록',stl:'처리 결과 등록',undo:'처리 취소',hnd:'인수인계'};
const hLine=(x,h)=>[h.t==='reg'?'':h.ow?`담당 ${uT(h.ow)}`:'',h.due?`기한 ${md(h.due)}`:'',h.how?X.BD_HOW[h.how]:'',h.amt!=null?LA(x.c,x.cur,Math.abs(h.amt)):'',h.id||'',h.m?`<span data-noi18n>${esc(h.m)}</span>`:''].filter(Boolean).map(t=>`<span>${t}</span>`).join(' · ')||'—';
const side=v=>v>0?'받을 금액':v<0?'환급할 금액':'금액 없음';
const bdOne=id=>X.bdList(A.D,A.S).find(w=>w.id===id);
ACT.bdOpen=d=>{const w=bdOne(d.id);if(!w)return;const x=w.x,L=v=>LA(x.c,x.cur,Math.abs(v)),E=canS();
  U.sheet(`<h2 id="sheetT">BSP 차이 — ${tkF(x.tk)}</h2><div class="bar">${pill(KN[x.k][1],KN[x.k][0])} ${bdSt(w)}</div>
    <dl class="dkv"><dt>정산처</dt><dd>${ENT[EI[x.ent]].nm} · ${md(x.from)} ~ ${md(x.to)}</dd><dt>대리점</dt><dd>${esc(x.agn)}</dd><dt>거래</dt><dd>${RV.BSP.TYN[x.ty]} · ${mdw(x.tday)}${x.i!=null?` · <a href="#/doc/${x.i}">거래 상세</a>`:''}</dd><dt>사유</dt><dd>${X.BD_WHY[x.why]}</dd><dt>담당자</dt><dd>${uF(x.ow)}</dd><dt>회신 기한</dt><dd>${mdw(x.due)}</dd>${x.ans?`<dt>회신 내용</dt><dd><span data-noi18n>${esc(x.ans.m)}</span> <span class="sm mut">${md(x.ans.d)}</span></dd>`:''}</dl>
    ${tbl([{h:'항목'},{h:'금액',a:'r'}],[[`차이 <span class="sm mut">${side(x.amt)}</span>`,L(x.amt)],[`${w.ref&&w.ref!=='ADM'?'ACM':'ADM · ACM'} 문서로 처리`+(w.ref&&w.ref!=='ADM'?` <span class="sm mut">${w.ref}</span>`:''),w.doc?'−'+L(w.doc):L(0)],['처리 결과로 등록',w.stl?'−'+L(w.stl):L(0)]],{cls:'plain',foot:[`<b>남은 금액</b>${w.left?` <span class="sm mut">${side(w.left)}</span>`:''}`,`<b>${L(w.left)}</b>`]})}
    ${w.ex?'<p class="note warn">문서로 처리한 금액과 처리 결과의 합이 차이보다 큽니다. 같은 금액이 두 번 처리되었는지 확인한 뒤, 처리 결과를 취소하거나 문서를 철회합니다.</p>':''}
    ${E?`<div class="bar act">${w.st!=='done'?btn('bdEd','담당 · 기한 변경',{id:w.id},'g')+btn('bdAns','회신 등록',{id:w.id},'g')+btn('bdStl','처리 결과 등록',{id:w.id}):''}${(x.stl||[]).length?btn('bdUn','마지막 처리 취소',{id:w.id},'g'):''}</div>`:''}
    <h3>이력</h3>${tbl([{h:'일자',a:'c'},{h:'처리',a:'c'},{h:'처리자',a:'c'},{h:'내용'}],x.hist.slice().reverse().map(h=>[md(h.d),HT[h.t],uT(h.u),{raw:`<td class="sm" data-l="내용">${hLine(x,h)}</td>`}]),{cls:'plain'})}`);};
const bdChk=d=>{if(!canS()){U.toast(EM.PERM);return null;}return bdOne(d.id);};
ACT.bdEd=d=>{const w=bdChk(d);if(!w)return;const x=w.x;U.sheet(`<h2 id="sheetT">담당 · 기한 변경 — ${tkF(x.tk)}</h2>${form('bdEdF',{id:w.id},fld('담당자',rdo('ow',owns().map(id=>[id,uF(id)]),x.ow),{w:1})+fld('회신 기한',`<div><input type="date" name="due" value="${dstr(Math.max(x.due,A.D.T))}" min="${dstr(A.D.T)}" max="${dstr(A.D.T+90)}" aria-label="회신 기한"></div>`,{s:'기한을 변경하면 회신 대기 상태로 돌아갑니다.'})+fld('사유',rdo('why',Object.entries(X.BD_WHY),x.why),{w:1})+fld('메모(선택)',inT('memo','','변경 사유'),{w:1}),'저장')}`);};
ACT.bdAns=d=>{const w=bdChk(d);if(!w)return;U.sheet(`<h2 id="sheetT">회신 등록 — ${tkF(w.x.tk)}</h2>${form('bdAnsF',{id:w.id},fld('회신 내용',inT('memo',w.x.ans?w.x.ans.m:'','예: 다음 회차에 정정 보고 예정'),{w:1}),'등록')}`);};
ACT.bdStl=d=>{const w=bdChk(d);if(!w)return;const x=w.x,z=!w.left;U.sheet(`<h2 id="sheetT">처리 결과 등록 — ${tkF(x.tk)}</h2><p class="sm"><span>남은 금액</span> <b>${LA(x.c,x.cur,Math.abs(w.left))}</b> · <span>${side(w.left)}</span></p><p class="sm mut">이 기록은 장부 금액을 변경하지 않습니다. 청구나 환급이 필요하면 ADM · ACM으로 처리합니다.</p>
    ${form('bdStlF',{id:w.id},fld('처리 방법',rdo('how',Object.entries(X.BD_HOW),'rep'),{w:1})+fld('처리 금액',`<div><input type="text" name="amt" inputmode="decimal" value="${Math.abs(w.left)}"${z?' readonly':''} aria-label="처리 금액"><em>${x.c?x.cur:'원'}</em></div>`,{s:z?'금액 차이가 없는 건입니다.':'일부만 처리하면 나머지가 남은 금액으로 표시됩니다.'})+fld('내용',inT('memo','','예: 11월 4회차 정정 보고로 확인'),{w:1}),'등록')}`);};
ACT.bdUn=d=>{const w=bdChk(d);if(!w||!w.x.stl.length)return;const y=w.x.stl[w.x.stl.length-1];U.sheet(`<h2 id="sheetT">마지막 처리 취소 — ${tkF(w.x.tk)}</h2><p class="sm"><span>${X.BD_HOW[y.how]}</span> <b>${LA(w.x.c,w.x.cur,Math.abs(y.amt))}</b></p><p class="sm mut">이 처리를 취소하면 해당 금액이 남은 금액으로 돌아옵니다.</p>${form('bdUnF',{id:w.id},fld('사유',inT('memo','','취소 사유'),{w:1}),'처리 취소')}`);};
const bdGo=(id,act,get,msg)=>onSub(id,(f,v)=>{const o=get(v),k=f.dataset.id,r=dry(S=>X.bdAct(A.D,S,k,act,o,me().id)),w=bdOne(k);if(r.err)return err(f,EM[r.err]);U.sheetX();U.act(msg(tkF(w.x.tk),r),S=>X.bdAct(A.D,S,k,act,o,me().id));});
bdGo('bdEdF','own',v=>({ow:v('ow'),due:dIn(v('due')),why:v('why'),memo:v('memo')}),t=>`BSP 차이 ${t}의 담당 · 기한을 변경했습니다.`);
bdGo('bdAnsF','ans',v=>({memo:v('memo')}),t=>`BSP 차이 ${t}의 회신을 등록했습니다.`);
bdGo('bdStlF','stl',v=>({how:v('how'),amt:/^[\d,]+(\.\d+)?$/.test(v('amt'))?+v('amt').replace(/,/g,''):NaN,memo:v('memo')}),(t,r)=>r.done?`BSP 차이(${t})를 종결했습니다.`:`BSP 차이 ${t}의 일부를 처리했습니다.`);
bdGo('bdUnF','undo',v=>({memo:v('memo')}),t=>`BSP 차이 ${t}의 마지막 처리를 취소했습니다.`);
function vBd(){const L=X.bdList(A.D,A.S),op=L.filter(w=>w.st!=='done'),F={open:op,over:op.filter(w=>w.over),mine:op.filter(w=>w.x.ow===me().id),done:L.filter(w=>w.st==='done'),all:L};if(!F[P.bd.f])P.bd.f='open';
  if(!L.length)return `<section><p class="empty">등록한 BSP 차이가 없습니다.</p><p class="sm mut">「BSP 대조」에서 여행사 판매 보고 파일을 대조한 뒤, 확인이 필요한 건의 담당자와 회신 기한을 등록하면 이 화면에서 처리 결과까지 관리합니다.</p><div class="bar"><button type="button" class="btn" data-act="go" data-to="st-bsp">BSP 대조</button></div></section>`;
  const s=f=>op.filter(f).reduce((a,w)=>a+Math.abs(krw(w.x,w.left)),0),l=F[P.bd.f];
  A.gridCsv=[`Liberaura_Revenue_BSP차이관리_${dstr(A.D.T)}.csv`,[['정산처','판매 기간','구분','거래','항공권번호','대리점','통화','차이','문서 처리','처리 결과','남은 금액','사유','담당자','회신 기한','상태']].concat(L.map(w=>[ENT[EI[w.x.ent]].nm,dstr(w.x.from)+' ~ '+dstr(w.x.to),KN[w.x.k][0],RV.BSP.TYN[w.x.ty],w.x.tk,w.x.agn,w.x.cur,w.x.amt,w.doc,w.stl,w.left,X.BD_WHY[w.x.why],U.uOf(w.x.ow).nm,dstr(w.x.due),w.ex?'초과 처리':w.st==='done'?'종결':w.over?'기한 경과':w.st==='ans'?'회신 받음':'회신 대기']))];
  return `${U.sumBar([['등록 건수',N(L.length)+'건',`종결 ${N(F.done.length)}건`],['처리 중',N(op.length)+'건',`회신 받음 ${N(op.filter(w=>w.st==='ans').length)}건`],['회신 기한 경과',N(F.over.length)+'건',''],['받을 금액(남음)',WK(s(w=>w.left>0)),'원화 환산'],['환급할 금액(남음)',WK(s(w=>w.left<0)),'원화 환산']])}
    <div class="bar">${segSel('bd.f',[['open','처리 중',op.length],['over','기한 경과',F.over.length],['mine','내 담당',F.mine.length],['done','종결',F.done.length],['all','전체',L.length]],P.bd.f)}<span class="sp"></span><button type="button" class="btn g" data-act="gridCsv">CSV</button></div>
    <div id="bdT">${tbl([{h:'항공권 번호',cls:'nw'},{h:'구분',a:'c'},{h:'대리점'},{h:'차이',a:'r'},{h:'남은 금액',a:'r'},{h:'담당자',a:'c'},{h:'회신 기한',a:'c'},{h:'상태',a:'c'},{h:'처리',a:'c'}],l.slice(0,P.gn).map(w=>{const x=w.x;return [{raw:`<td class="hd nw" data-l="항공권 번호">${x.i!=null?`<a href="#/doc/${x.i}">${tkF(x.tk)}</a>`:tkF(x.tk)}</td>`},pill(KN[x.k][1],KN[x.k][0]),esc(x.agn),`${LA(x.c,x.cur,Math.abs(x.amt))}<br><span class="sm mut">${side(x.amt)}</span>`,`<b>${LA(x.c,x.cur,Math.abs(w.left))}</b>${w.ex?`<br><span class="sm mut">${side(w.left)}</span>`:''}`,uT(x.ow),mdw(x.due),bdSt(w),btn('bdOpen','열기',{id:w.id},'g')];}),{empty:'해당하는 건이 없습니다.'})}</div>${U.more(l.length)}
    <p class="sm mut">차이 = 자사 기준 순액 − BSP 보고 순액입니다. 발권 기록이 없는 보고는 보고 금액 전체를 대상으로 합니다. 남은 금액은 차이에서 ADM · ACM 문서로 처리한 금액과 등록한 처리 결과를 차감한 값이고, 0이 되면 종결합니다. 문서를 철회하면 다시 남은 금액으로 돌아옵니다. 행정 수수료는 포함하지 않으며, 이 화면의 기록은 장부 금액을 변경하지 않습니다.</p>`;}

/* ── ② 회계 전송 대조 ── */
P.gs={m:null};
const GS={open:['','마감 전'],ready:['amb','전송 대기'],stale:['red','재전송 필요'],reopened:['amb','마감 취소'],wait:['blu','회신 대기'],ok:['ok','접수 완료'],part:['red','일부 반려'],na:['','기록 없음']};
ACT.glRep=d=>{const m=+d.m,k=d.kind==='part'?'part':'ok',r=dry(S=>X.glReply(A.D,S,A.L,m,k,me().id));if(r.err){U.toast(EM[r.err]);return;}U.act(r.st==='ok'?`전송 ${r.no}의 접수 회신을 받았습니다(가상) — 전체 접수.`:`전송 ${r.no}의 접수 회신을 받았습니다(가상) — ${N(r.n)}건 반려.`,S=>X.glReply(A.D,S,A.L,m,k,me().id));};
function vGs(){const {D,S,L}=A,ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push(m);if(!ms.includes(P.gs.m))P.gs.m=D.M0-1;const m=P.gs.m,Z=X.glStat(D,S,L,m),G=Z.G,q=G.sent,a=Z.a,H=X.glHist(S,m),h0=H[0],E=canB(),send=t=>E?btn('glSend',t,{m}):'<span class="sm mut">전송은 회계 · 마감 처리 권한이 있는 사용자가 수행합니다.</span>';
  const act=Z.st==='open'?'월 마감을 처리한 뒤 전송할 수 있습니다. <a href="#/close">월 마감</a>':Z.st==='na'?'이 데모에 전송 기록이 없는 월입니다. '+(E?send('회계 시스템 전송'):''):Z.st==='ready'?`<span>마감한 월입니다. 부서별 전표 ${N(G.n)}건을 전송할 수 있습니다.</span> ${send('회계 시스템 전송')}`:Z.st==='reopened'?'전송한 후 마감을 취소했습니다. 다시 마감한 후 전송해 주십시오.':Z.st==='stale'?`<span>전송한 후 부서별 전표가 변경되었습니다(전송 ${N(q.n)}건 → 현재 ${N(G.n)}건).</span> ${send('재전송')}`
    :Z.st==='wait'?`<span>회계 시스템의 접수 회신을 대기하고 있습니다.</span> ${E?btn('glRep','가상 회신 — 전체 접수',{m,kind:'ok'})+' '+btn('glRep','가상 회신 — 일부 반려',{m,kind:'part'},'g'):''}`:Z.st==='part'?`<span>${N(a.rj.length)}건이 반려되었습니다. 회계 시스템에 부서 코드를 등록한 뒤 전체를 다시 전송합니다. 이전 전송은 취소 전표로 상쇄합니다.</span> ${send('재전송')}`:'<span>전송한 전표가 모두 접수되었습니다.</span>';
  A.gridCsv=[`Liberaura_Revenue_회계전송대조_${RV.ymStr(m)}.csv`,[['전송 번호','전송일','전송 건수','차변','대변','접수 번호','접수 건수','접수 차변','접수 대변','반려 건수','취소 전표']].concat(H.map(r=>[r.no,dstr(r.day),r.n,r.dr==null?'':r.dr,r.cr==null?'':r.cr,r.a?r.a.ref:'',r.a?r.a.n:'',r.a?r.a.dr:'',r.a?r.a.cr:'',r.a?r.rn:'',r.cx||'']))];
  const z0=(n,x)=>x==null?'—':n(x),cmp=h0&&h0.a?[['전송 전표',h0.n,h0.dr,h0.cr],['접수 전표',h0.a.n,h0.a.dr,h0.a.cr],['반려 전표',h0.rn,h0.rd,h0.rc]]:null;
  return `<div class="bar">${segSel('gs.m',ms.map(k=>[k,ymK(k)]),m)}<span class="sp"></span>${H.length?'<button type="button" class="btn g" data-act="gridCsv">CSV</button>':''}</div>
    <div class="note" id="gsN">${pill(...GS[Z.st])} ${act}</div>
    ${cmp?`<section id="gsC"><h2>전송 금액과 접수 금액 <span class="sm mut">${h0.no} · ${h0.a.ref}</span></h2>${tbl([{h:'구분'},{h:'전표 건수',a:'r'},{h:'차변',a:'r'},{h:'대변',a:'r'}],cmp.map(r=>[r[0],N(r[1])+'건',z0(W,r[2]),z0(W,r[3])]),{foot:['<b>차이(전송 − 접수 − 반려)</b>',`<b>${N(h0.n-h0.a.n-h0.rn)}건</b>`,`<b>${W(h0.dr-h0.a.dr-h0.rd)}</b>`,`<b>${W(h0.cr-h0.a.cr-h0.rc)}</b>`]})}</section>`:''}
    ${h0&&h0.a&&h0.rn?`<section id="gsR"><h2>반려된 전표</h2>${tbl([{h:'계정'},{h:'부서'},{h:'차변',a:'r'},{h:'대변',a:'r'},{h:'반려 사유'}],h0.a.rj.map(l=>[`<span class="sm mut">${l.code}</span> <span>${(ACC.find(x=>x[0]===l.code)||[])[1]||''}</span>`,`${esc(RV.ccNm(l.cc))} <span class="sm mut">${l.cc}</span>`,l.dr?W(l.dr):'',l.cr?W(l.cr):'',X.GR_WHY[l.why]]))}</section>`:''}
    <section id="gsH"><h2>전송 이력</h2>${tbl([{h:'전송 번호',cls:'nw'},{h:'전송일',a:'c'},{h:'전송 담당',a:'c'},{h:'전표 건수',a:'r'},{h:'접수 건수',a:'r'},{h:'반려 건수',a:'r'},{h:'상태',a:'c'},{h:'취소 전표'}],H.map((r,k)=>[{raw:`<td class="hd nw" data-l="전송 번호"><b>${r.no}</b></td>`},md(r.day),uT(r.u),N(r.n)+'건',r.a?N(r.a.n)+'건':'—',r.a?N(r.rn)+'건':'—',r.cx?pill('','취소'):r.a?(r.rn?pill('red','일부 반려'):pill('ok','접수 완료')):pill('blu','회신 대기'),r.cx?`<span class="nw">${r.cx}</span> <span class="sm mut">재전송 ${r.nx}</span>`:'—']),{empty:'해당 월의 전송 기록이 없습니다.'})}
      <p class="sm mut">부서별 전표(손익 계정)를 회계 시스템으로 전송한 뒤 접수 회신을 전송 내용과 대조합니다. 반려가 있으면 다시 전송하고, 이전 전송은 취소 전표 번호로 연결합니다. 이 데모에는 연결된 회계 시스템이 없어 회신은 가상으로 생성합니다. 일부 반려를 선택하면 전표가 가장 적은 부서 하나가 반려됩니다.</p></section>`;}

/* ── ③ 업무 인수인계 ── */
P.hn={f:'all'};
const HC={sent:'amb',ack:'ok',ret:'red',wd:''},left=h=>{const t=U.todos();return h.items.map(x=>({...x,now:t.some(y=>y.stp===x.stp&&y.go===x.go)}));};
const myBd=()=>X.bdList(A.D,A.S).filter(w=>w.st!=='done'&&w.x.ow===me().id);
ACT.hnNew=()=>{if(!hq()){U.toast(EM.PERM);return;}const td=U.todos().filter(t=>t.stp!=='알림'),bd=myBd();if(bd.length)td.splice(0,td.length,...td.filter(t=>t.go!=='st-bsx'));
  U.sheet(`<h2 id="sheetT">인계서 작성</h2>${form('hnF',{},fld('인수자',rdo('to',U.HQU.filter(id=>id!==me().id&&X.hq(A.S,id)).map(id=>[id,uF(id)]),''),{w:1})+fld('사유',rdo('why',Object.entries(X.HN_WHY),'leave'),{w:1})
    +fld('인계할 업무',`<div class="cks">${td.map((t,k)=>`<label><input type="checkbox" name="it" value="${k}" checked><span><span>${t.stp}</span> · <span>${esc(t.h)}</span></span></label>`).join('')||'<span class="sm mut">현재 남아 있는 업무가 없습니다.</span>'}</div>`,{w:1})
    +(bd.length?fld('BSP 차이',`<div class="cks"><label><input type="checkbox" name="bd" value="1" checked><span>내가 담당하는 ${N(bd.length)}건의 담당자를 인수자로 변경</span></label></div>`,{w:1,s:'인수자가 수령하면 담당자가 변경됩니다.'}):'')
    +fld('의견',`<div><textarea name="memo" rows="3" maxlength="500" aria-label="의견" placeholder="진행 상황, 연락처, 주의 사항"></textarea></div>`,{w:1}),'인계')}`);A.hnTd=td.map(t=>({stp:t.stp,go:t.go,h:t.h}));A.hnBd=bd.map(w=>w.id);};
onSub('hnF',(f,v)=>{const o={to:v('to'),why:v('why'),memo:v('memo'),items:[...f.querySelectorAll('[name=it]:checked')].map(e=>A.hnTd[+e.value]).filter(Boolean),bs:f.querySelector('[name=bd]:checked')?A.hnBd:[]},r=dry(S=>X.hnReq(A.D,S,o,me().id));if(r.err)return err(f,EM[r.err==='NONE'?'EMPTY':r.err]);U.sheetX();U.act(`업무를 ${U.uOf(o.to).nm}에게 인계했습니다(${r.id}).`,S=>X.hnReq(A.D,S,o,me().id));});
ACT.hnOpen=d=>{const h=X.hnList(A.S).find(x=>x.id===d.id);if(!h)return;const my=me().id,it=left(h),bs=h.bs.map(bdOne).filter(Boolean);
  U.sheet(`<h2 id="sheetT">인계서 ${h.id}</h2><div class="bar">${pill(HC[h.st],X.HN_ST[h.st])}</div><dl class="dkv"><dt>인계자</dt><dd>${uF(h.by)}</dd><dt>인수자</dt><dd>${uF(h.to)}</dd><dt>사유</dt><dd>${X.HN_WHY[h.why]}</dd><dt>인계일</dt><dd>${mdw(h.day)}</dd>${h.memo?`<dt>의견</dt><dd data-noi18n>${esc(h.memo)}</dd>`:''}${h.aday&&h.st!=='wd'?`<dt>${h.st==='ack'?'수령일':'반환일'}</dt><dd>${mdw(h.aday)}${h.note?` · <span data-noi18n>${esc(h.note)}</span>`:''}</dd>`:''}</dl>
    ${it.length?`<h3>인계한 업무</h3>${tbl([{h:'단계',a:'c'},{h:'인계할 때의 업무'},{h:'지금',a:'c'}],it.map(x=>[x.stp,`<a href="#/${esc(x.go)}">${esc(x.h)}</a>`,x.now?pill('amb','남아 있음'):pill('ok','처리 완료')]),{cls:'plain'})}`:''}
    ${bs.length?`<h3>BSP 차이 ${N(bs.length)}건</h3>${tbl([{h:'항공권 번호'},{h:'남은 금액',a:'r'},{h:'담당자',a:'c'},{h:'상태',a:'c'}],bs.slice(0,10).map(w=>[tkF(w.x.tk),LA(w.x.c,w.x.cur,Math.abs(w.left)),uT(w.x.ow),bdSt(w)]),{cls:'plain'})}${bs.length>10?`<p class="sm mut">외 ${N(bs.length-10)}건</p>`:''}`:''}
    ${h.st==='sent'?`<div class="bar act">${h.to===my?btn('hnAck','수령 확인',{id:h.id})+btn('hnRet','반환',{id:h.id},'g'):''}${h.by===my?btn('hnWd','회수',{id:h.id},'g'):''}</div>`:''}`);};
const hnDo=(id,act,note,msg)=>{const r=dry(S=>X.hnAct(A.D,S,id,act,note,me().id));if(r.err){U.toast(EM[r.err]);return;}U.sheetX();U.act(msg(r),S=>X.hnAct(A.D,S,id,act,note,me().id));};
ACT.hnAck=d=>hnDo(d.id,'ack','',r=>r.n?`인계서(${d.id})를 수령했습니다. BSP 차이 ${N(r.n)}건의 담당자를 변경했습니다.`:`인계서(${d.id})를 수령했습니다.`);
ACT.hnWd=d=>hnDo(d.id,'wd','',()=>`인계서(${d.id})를 회수했습니다.`);
ACT.hnRet=d=>U.sheet(`<h2 id="sheetT">인계서 반환 — ${esc(d.id)}</h2>${form('hnRetF',{id:d.id},fld('사유',inT('memo','','예: 담당 업무가 아님, 진행 상황 보완 필요'),{w:1}),'반환')}`);
onSub('hnRetF',(f,v)=>{const id=f.dataset.id,r=dry(S=>X.hnAct(A.D,S,id,'ret',v('memo'),me().id));if(r.err)return err(f,EM[r.err]);const m=v('memo');U.sheetX();U.act(`인계서(${id})를 반환했습니다.`,S=>X.hnAct(A.D,S,id,'ret',m,me().id));});
function vHn(){const L=X.hnList(A.S),my=me().id,F={all:L,in:L.filter(h=>h.to===my),out:L.filter(h=>h.by===my)};if(!F[P.hn.f])P.hn.f='all';const l=F[P.hn.f],w=F.in.filter(h=>h.st==='sent');
  return `<div class="bar"><button type="button" class="btn" data-act="hnNew">인계서 작성</button><span class="sp"></span><a href="#/cal">업무 일정</a></div>
    ${w.length?`<p class="note warn"><b>수령 대기 ${N(w.length)}건</b> ${w.map(h=>btn('hnOpen',`${h.id} · ${uT(h.by)}`,{id:h.id},'g')).join(' ')}</p>`:''}
    <div class="bar">${segSel('hn.f',[['all','전체',L.length],['in','받은 인계',F.in.length],['out','보낸 인계',F.out.length]],P.hn.f)}</div>
    <div id="hnT">${tbl([{h:'문서 번호',cls:'nw'},{h:'인계자',a:'c'},{h:'인수자',a:'c'},{h:'사유',a:'c'},{h:'인계일',a:'c'},{h:'인계한 업무',a:'r'},{h:'남은 업무',a:'r'},{h:'BSP 차이',a:'r'},{h:'상태',a:'c'},{h:'처리',a:'c'}],l.map(h=>[{raw:`<td class="hd nw" data-l="문서 번호"><b>${h.id}</b></td>`},uT(h.by),uT(h.to),X.HN_WHY[h.why],mdw(h.day),N(h.items.length)+'건',N(left(h).filter(x=>x.now).length)+'건',h.bs.length?N(h.bs.length)+'건':'—',pill(HC[h.st],X.HN_ST[h.st]),btn('hnOpen','열기',{id:h.id},'g')]),{empty:'작성한 인계서가 없습니다.'})}</div>
    <p class="sm mut">업무함에 남아 있는 업무와 본인이 담당하는 BSP 차이를 선택해 다른 본사 사용자에게 인계합니다. 인수자가 수령을 확인해야 인계가 완료되며, 이때 BSP 차이의 담당자가 변경됩니다. 「남은 업무」는 인계한 업무 가운데 현재 업무함에 있는 건수입니다. 업무 권한은 함께 이전되지 않으므로 권한이 필요하면 「역할 · 권한」에서 지정합니다.</p>`;}

/* ── ④ 마감 자료 ── */
P.cp={m:null,v:0};
/* 마감 처리 때의 미결 항목(전 기간, 처리 시점 기준) */
const cpOpen=()=>{const {D,S,L}=A,o=[],p=(n,c,v)=>o.push([n,c,Math.round(v||0)]),sm=(a,f)=>a.reduce((s,x)=>s+f(x),0),fs=U.liveFs().map(f=>[f,U.fst(f).st]),nw=fs.filter(x=>x[1]==='new'),ad=fs.filter(x=>x[0].liable==='ADM'&&['issued','disputed','upheld'].includes(x[1])),fee=x=>x[0].amt+x[0].fee,mm=U.mism(),ds=U.dsrOpen().filter(x=>x.open),bd=X.bdList(D,S).filter(w=>w.st!=='done');
  p('입금 불일치 · 미입금 회차',mm.length,sm(mm,b=>Math.abs(b.st==='late'?b.amt:b.diff)));p('승인 전 판매 보고',ds.length,sm(ds,x=>x.cashK||0));p('심사 처리 대기',nw.length,sm(nw,fee));p('미회수 ADM',ad.length,sm(ad,fee));
  if(L.ops){const c=L.ops.cbLock?[]:L.ops.cb.filter(x=>x.st==='new'||x.st==='rep'),i=L.ops.ich.filter(x=>x.st==='new'||x.st==='den');p('지불 거절 진행',c.length,sm(c,x=>x.amt));p('타사 청구 차이',i.length,sm(i,x=>x.diff));}
  p('BSP 차이 처리 중',bd.length,sm(bd,w=>Math.abs(krw(w.x,w.left))));return o;};
U.cpOnClose=(S,m)=>X.cpMake(A.D,S,A.L,m,S.me,cpOpen());
const acN=c=>ACC.find(a=>a[0]===c)||[c,c,''],acC=c=>`<span class="sm mut">${c}</span> <span>${acN(c)[1]}</span>`,dc=v=>[v>0?W(v):'',v<0?W(-v):''];
ACT.cpCsv=d=>{const p=X.cpList(A.S,+d.m).find(x=>x.id===d.id);if(!p)return;const R=[['구분','코드','항목','장부 · 차변 · 건수','명세 · 대변 · 금액','결과'],['마감',p.v,ymL(p.m),dstr(p.day),U.uOf(p.u).nm,'']];
  p.chk.forEach(x=>R.push(['마감 점검','',x[0],x[2],'',['미충족','충족','확인 필요'][x[1]]]));p.ver.forEach(x=>R.push(['장부 검증','',x[0],x[1],x[2],x[3]?'일치':'불일치']));p.tr.forEach(x=>R.push(['전표 요약',x[0],acN(x[0])[1],x[1]>0?x[1]:'',x[1]<0?-x[1]:'','']));p.bal.forEach(x=>R.push(['월말 잔액',x[0],acN(x[0])[1],x[1]>0?x[1]:'',x[1]<0?-x[1]:'','']));p.open.forEach(x=>R.push(['미결 항목','',x[0],x[1],x[2],'']));
  U.dl(`Liberaura_Revenue_마감자료_${RV.ymStr(p.m)}_${p.v}.csv`,R);};
function vCp(){const {D,S,L}=A,ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push(m);if(!ms.includes(P.cp.m))P.cp.m=[...ms].reverse().find(m=>X.cpList(S,m).length)||D.M0-1;const m=P.cp.m,Q=X.cpList(S,m),cl=RV.isClosed(D,S,m),p=Q.find(x=>x.v===+P.cp.v)||Q[0],hd=`<div class="bar">${segSel('cp.m',ms.map(k=>[k,ymK(k)]),m)}</div>`;
  if(!p)return hd+`<section><p class="empty">${ymL(m)}의 마감 자료가 없습니다.</p><p class="sm mut">${cl?'이 데모를 시작하기 전에 마감한 월이거나 이전 버전에서 마감한 월이라 보관한 자료가 없습니다.':'월 마감을 처리하면 그 시점의 점검 결과, 장부 검증, 전표 요약, 월말 잔액, 미결 항목을 자동으로 보관합니다.'} <a href="#/close">월 마감</a></p></section>`;
  const df=X.cpDiff(L,p),nd=df.tr.length+df.bal.length,CK=[['red','미충족'],['ok','충족'],['amb','확인 필요']],t=(a,f)=>a.reduce((s,x)=>s+f(x),0),bt=rows=>[W(t(rows,x=>Math.max(0,x[1]))),W(t(rows,x=>Math.max(0,-x[1])))].map(x=>`<b>${x}</b>`),on=p.open.filter(x=>x[1]);
  return `${hd}${Q.length>1?`<div class="bar">${segSel('cp.v',Q.map(x=>[x.v,`${x.v}회차 · ${md(x.day)}`]),p.v)}</div>`:''}
    ${U.sumBar([['마감 처리',mdw(p.day),`${uT(p.u)} · ${p.v}회차${p.v===Q[0].v?'':' · 이후 다시 마감'}`],['장부 검증',p.ver.every(x=>x[3])?'일치':'불일치',`${N(p.ver.length)}개 항목`],['부서별 전표',N(p.gl[0])+'건','회계 시스템 전송 대상'],['미결 항목',N(t(on,x=>x[1]))+'건',`${N(on.length)}개 업무`],['현재 장부와 비교',nd?`${N(nd)}개 계정 변경`:'일치',cl?'마감 상태':'마감 취소됨']])}
    <div class="bar"><button type="button" class="btn g" data-act="cpCsv" data-m="${m}" data-id="${p.id}">다운로드(CSV)</button><button type="button" class="btn g" data-act="calPrint">인쇄</button></div>
    ${nd?`<section id="cpD"><h2>마감 후 변동 계정</h2>${tbl([{h:'구분',a:'c'},{h:'계정'},{h:'보관한 금액',a:'r'},{h:'현재 장부',a:'r'},{h:'차이',a:'r'}],df.tr.map(x=>['월 전표',...x]).concat(df.bal.map(x=>['월말 잔액',...x])).map(x=>[x[0],acC(x[1]),W(x[3]),W(x[4]),`<b>${W(x[4]-x[3])}</b>`]))}<p class="sm mut">금액은 차변이 양수, 대변이 음수입니다. 마감 후의 변동은 익월 조정 전표로 처리합니다.</p></section>`:''}
    <section><h2>마감 점검</h2>${tbl([{h:'점검 항목'},{h:'결과',a:'c'},{h:'내용'}],p.chk.map(x=>[x[0],pill(...CK[x[1]]),{raw:`<td class="sm" data-l="내용">${esc(x[2])}</td>`}]))}</section>
    <section id="cpO"><h2>미결 항목 <span class="sm mut">마감 처리 시점</span></h2>${tbl([{h:'업무'},{h:'건수',a:'r'},{h:'금액',a:'r'}],p.open.map(x=>[x[0],x[1]?N(x[1])+'건':'없음',x[1]?W(x[2]):'—']))}<p class="sm mut">대상 월에 한정하지 않고 마감을 처리한 날에 남아 있던 전체 건입니다.</p></section>
    <section id="cpT"><h2>전표 요약</h2>${tbl([{h:'계정'},{h:'차변',a:'r'},{h:'대변',a:'r'}],p.tr.map(x=>[acC(x[0]),...dc(x[1])]),{foot:['<b>합계</b>',...bt(p.tr)]})}</section>
    <section id="cpB"><h2>월말 잔액 <span class="sm mut">${md(ymLast(m))} 자산 · 부채</span></h2>${tbl([{h:'계정'},{h:'차변 잔액',a:'r'},{h:'대변 잔액',a:'r'}],p.bal.map(x=>[acC(x[0]),...dc(x[1])]),{foot:['<b>합계</b>',...bt(p.bal)]})}<p class="sm mut">차변과 대변 합계의 차이 ${W(Math.abs(t(p.bal,x=>x[1])))}은 월말까지 누적된 수익과 비용의 차이입니다.</p></section>
    <section><h2>장부 검증 <span class="sm mut">마감 처리 시점</span></h2>${tbl([{h:'검증 항목'},{h:'장부',a:'r'},{h:'명세 합계',a:'r'},{h:'결과',a:'c'}],p.ver.map(v=>[{raw:`<td class="full" data-l="검증 항목">${esc(v[0])}</td>`},W(v[1]),W(v[2]),v[3]?pill('ok','일치'):pill('red','불일치')]))}</section>`;}

/* 업무함 · 업무 일정에 더하는 줄 */
const todos0=U.todos;U.todos=()=>{const t=todos0(),{D,S}=A,o=S.ops||{},add=[];
  if(o.bdc&&Object.keys(o.bdc).length){const l=X.bdList(D,S).filter(w=>w.st!=='done'),ov=l.filter(w=>w.over).length;if(l.length)add.push({lv:ov?'red':'amb',stp:'정산',go:'st-bsx',h:`BSP 차이 ${N(l.length)}건 처리 중`,p:(ov?`회신 기한 경과 ${N(ov)}건. `:'')+'회신을 확인하고 처리 결과를 등록합니다.',b:'BSP 차이 관리'});}
  for(let m=D.M0-3;m<D.M0;m++){const q=S.glx&&S.glx[m],a=q&&o.glr&&o.glr[q.no];if(a&&a.st==='part')add.push({lv:'red',stp:'마감',go:'ac-snd',h:`${ymK(m)} 부서별 전표 ${N(a.rj.length)}건 반려`,p:'반려 사유를 확인하고 다시 전송합니다.',b:'회계 전송 대조'});}
  const u=me().id,hn=Object.values(o.hnd||{}).filter(h=>h.st==='sent'&&h.to===u);if(hn.length)add.push({lv:'amb',stp:'인계',go:'hand',h:`업무 인계 ${N(hn.length)}건 수령 대기`,p:hn.map(h=>U.uOf(h.by).nm).join(' · ')+' — 인수할 업무를 확인합니다.',b:'인계서'});
  if(!add.length)return t;let k=t.findIndex(x=>x.stp==='알림');if(k<0)k=t.length;t.splice(k,0,...add);t.n=(t.n||0)+add.length;return t;};
const cal0=U.X15.calAdd;U.X15.calAdd=(R,T0,T1)=>{cal0(R,T0,T1);const m=new Map();for(const w of X.bdList(A.D,A.S))if(w.st==='open'&&w.x.due>=T0&&w.x.due<=T1)m.set(w.x.due,(m.get(w.x.due)||0)+1);for(const [d,n] of m)R.push({day:d,k:'BSP 차이',h:'BSP 차이 회신 기한',v:N(n)+'건',go:'st-bsx'});};
Object.assign(U.WR,{bdNew:'settle',bdEd:'settle',bdAns:'settle',bdStl:'settle',bdUn:'settle',glRep:'acct'});
U.X26={vBd,vGs,vHn,vCp,cpOpen};
})();
