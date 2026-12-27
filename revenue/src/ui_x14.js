/* SkyDesk Revenue — v0.14.0 화면
   ① 판매 보고: 부서장 부재 · 대결 등록, 대결 결재함, 전결 기준(본사), 결재 알림
   ② 기준 정보 변경: 노선 기준 운임 · 판매처 계약 수수료율 — 기안 · 결재 · 적용 예정 · 이력 */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,ROUTES,dstr,dnum}=RV;
const {esc,N,W,md,mdw,tbl,A,P,ACT}=U;
const DAY=24*3600*1000;
const uT=id=>U.uOf(id).nm,uFull=id=>{const u=U.uOf(id);return `${u.dept} ${u.title} ${u.nm}`;};
const err=(f,m)=>{const p=f.querySelector('.ferr');if(p){p.textContent=m;p.hidden=false;}};

/* ── 결재 알림(v0.14.0): 사용자 역할별로 지금 처리할 판매 보고 ── */
U.dsrAlerts=()=>{const {D,S,L}=A,me=U.me(),T0=D.T,out=[];
  if(me.unit!=null){const l=RV.dsrList(D,L,T0-21,T0-1,[me.unit]);
    if(me.role==='부서장'){const sub=l.filter(o=>o.st==='sub');if(sub.length){const old=Math.max(...sub.map(o=>T0-o.due));out.push({lv:old>0?'red':'amb',h:`결재 대기 ${sub.length}건`,p:old>0?`입금 기한이 지난 보고가 있습니다(최장 ${old}일 경과).`:'입금 기한 전입니다.',go:'dsr-apv'});}
      const dl=RV.AGS.BRL.filter(a=>a!==me.unit&&RV.dsrDlOf(D,S,a)===me.id);let dn=0;for(const a of dl)dn+=RV.dsrList(D,L,T0-21,T0-1,[a]).filter(o=>o.st==='sub').length;
      if(dl.length)out.push({lv:dn?'amb':'inf',h:`대결 지정 ${dl.length}개 부서 · 결재 대기 ${dn}건`,p:dl.map(a=>AG[a].nm).join(' · ')+' 부서장의 부재 기간에 결재를 대신합니다.',go:'dsr-apv'});
      const x=S.dl&&S.dl[me.unit];if(x&&!x.off&&x.until>=T0)out.push({lv:'inf',h:`부재 · 대결 등록 — ${md(x.from)} ~ ${md(x.until)}`,p:`대결자 ${esc(uFull(x.to))}`,go:'dsr-apv'});}
    else{const rt=l.filter(o=>o.st==='ret').length,od=l.filter(o=>(o.st==='none'||o.st==='draft')&&o.due<T0).length;
      if(rt)out.push({lv:'red',h:`반려된 보고 ${rt}건`,p:'반려 사유를 확인해 보완한 뒤 다시 상신합니다.',go:'dsr-my'});
      if(od)out.push({lv:'red',h:`입금 기한이 지난 미상신 보고 ${od}건`,p:'조속히 작성해 상신해 주십시오.',go:'dsr-my'});}}
  else if(U.lv('dsr')>=1){const op=U.dsrOpen(),wait=op.filter(o=>o.st==='sub'&&o.due<T0),old=op.filter(o=>o.st==='rcv'&&T0-o.due>=2);
    if(wait.length)out.push({lv:'amb',h:`부서장 결재 지연 ${wait.length}건`,p:wait.slice(0,4).map(o=>AG[o.ag].nm+' '+md(o.day)+(RV.dsrDlOf(D,S,o.ag)?' (대결 지정)':'')).join(' · ')+(wait.length>4?` 외 ${wait.length-4}건`:'')+'<br>입금 기한이 지났으나 부서장 결재 전입니다.',go:'dsr-stat'});
    if(old.length)out.push({lv:'red',h:`검증 대기 2일 이상 ${old.length}건`,p:'접수한 보고를 검증 · 승인합니다.',go:'dsr-chk'});}
  return out;};
const alertBox=()=>{const a=U.dsrAlerts();return a.length?`<div class="alerts">${a.map(x=>`<a class="alrt ${x.lv}" href="#/${x.go}"><b>${x.h}</b><span>${x.p}</span></a>`).join('')}</div>`:'';};

/* ── 결재함 확장: 대결 결재 대기 · 부재 · 대결 등록 ── */
const vApv0=U.DSR.vApv;
U.DSR.vApv=()=>{const {D,S,L}=A,me=U.me(),T0=D.T,ag=me.unit;
  const dl=RV.AGS.BRL.filter(a=>a!==ag&&RV.dsrDlOf(D,S,a)===me.id),dsub=[];for(const a of dl)for(const o of RV.dsrList(D,L,T0-21,T0-1,[a]))if(o.st==='sub')dsub.push(o);
  const dlH=dl.length?`<section><h2>대결 결재 대기 <span class="sm mut">부재 중인 부서장의 결재를 대신합니다</span></h2>${tbl([{h:'판매 부서'},{h:'영업일',a:'c'},{h:'입금 기한',a:'c'},{h:'현금 순수납액',a:'r'},{h:'원 결재자'},{h:'',a:'c'}],dsub.map(o=>({go:`dsr/${o.ag}-${o.day}`,c:[{raw:`<td class="hd" data-l="판매 부서"><b>${esc(AG[o.ag].nm)}</b></td>`},mdw(o.day),mdw(o.due),U.LC?U.LC(o.cashL,o.cur):N(o.cashL),esc(uFull('m'+o.ag)),`<a class="btn g sm" href="#/dsr/${o.ag}-${o.day}">결재</a>`]})),{empty:'대결로 결재할 보고가 없습니다.'})}</section>`:'';
  const x=S.dl&&S.dl[ag],act=x&&!x.off&&x.until>=T0?x:null,mgrs=RV.AGS.BRL.filter(a=>a!==ag).map(a=>U.USERS['m'+a]).filter(u=>u&&u.st==='on');
  const ab=me.role!=='부서장'?'':`<section><h2>부재 · 대결</h2>${act?`<p>${md(act.from)} ~ ${md(act.until)} 부재 — 대결자 <b>${esc(uFull(act.to))}</b> <span class="sm mut">(${md(act.at)} ${esc(uT(act.by))} 등록)</span></p><button type="button" class="btn g sm" data-act="dlEnd">대결 종료</button>`:
    `<form id="dlF" class="fgrid"><label class="fld2"><span>대결자</span><div><select name="to">${mgrs.map(u=>`<option value="${u.id}">${esc(u.dept)} ${esc(u.title)} ${esc(u.nm)}</option>`).join('')}</select></div><small>작성자와 결재자를 분리하기 위해 다른 판매 부서의 부서장만 지정합니다.</small></label>
      <label class="fld2"><span>시작일</span><div><input type="date" name="from" value="${dstr(T0)}" min="${dstr(T0)}"></div></label><label class="fld2"><span>종료일</span><div><input type="date" name="until" value="${dstr(T0+2)}" min="${dstr(T0)}"></div><small>최대 30일</small></label>
      <p class="ferr" hidden></p><div class="bar act"><button type="submit" class="btn">대결 등록</button></div></form>`}
    <p class="sm mut">대결자는 부재 기간에 이 부서의 결재 대기 보고만 열람 · 결재할 수 있으며, 처리 이력에 「대결 · 원 결재자」로 기록됩니다. 부서장도 그 기간에 직접 결재할 수 있습니다.</p></section>`;
  return alertBox()+dlH+vApv0()+ab;};
const vMy0=U.DSR.vMy;U.DSR.vMy=()=>alertBox()+vMy0();
const vStat0=U.DSR.vStat;U.DSR.vStat=()=>{const me=U.me();return (me.unit==null?alertBox():'')+vStat0();};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='dlF')return;e.preventDefault();const {D}=A,me=U.me(),ag=me.unit;if(ag==null||me.role!=='부서장'){U.toast('처리 권한이 없습니다.');return;}
  const to=f.elements.to.value,fr=f.elements.from.value,ut=f.elements.until.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(fr)||!/^\d{4}-\d{2}-\d{2}$/.test(ut)){err(f,'시작일과 종료일을 입력하십시오.');return;}
  const x={to,from:dnum(fr),until:dnum(ut)},T2=JSON.parse(JSON.stringify(A.S)),r=RV.dsrDlSet(D,T2,ag,x,me.id);if(r.err){err(f,r.err==='by'?'부재 · 대결은 그 부서의 부서장이 등록합니다.':r.err==='to'?'다른 판매 부서의 부서장을 대결자로 지정합니다.':'기간은 오늘부터, 종료일이 시작일 이후이고 30일 이내여야 합니다.');return;}
  U.act(`부재 · 대결을 등록했습니다(${md(x.from)} ~ ${md(x.until)} · 대결자 ${uT(to)}).`,S=>RV.dsrDlSet(D,S,ag,x,me.id));});
ACT.dlEnd=()=>{const me=U.me();if(me.unit==null||me.role!=='부서장')return;U.act('대결을 종료했습니다.',S=>RV.dsrDlEnd(A.D,S,me.unit,me.id));};

/* ── 전결 기준(본사 · 수입관리 팀장) ── */
const canDg=()=>{const me=U.me();return me.unit==null&&U.lv('dsr')>=2&&!!RV.APVF[me.role];};
const vChk0=U.DSR.vChk;
U.DSR.vChk=()=>{const g=A.S.cfg.dsrDg||{on:0,lim:3000000};
  const sec=`<section><h2>전결 기준 <span class="pill ${g.on?'ok':''}">${g.on?'사용':'사용 안 함'}</span></h2><p class="sm">사용하면 현금 순수납액(원화 환산)이 기준 이하이고 자동 대조(실사액 · 입금액 · 은행 입금 내역 · 증빙)가 모두 일치하는 보고는 상신과 동시에 부서장 결재를 생략하고 본사로 접수됩니다. 본사 검증 · 승인 절차는 그대로 적용합니다. 기준을 변경하면 이후 상신분부터 적용합니다.</p>
    ${canDg()?`<form id="dgF" class="fgrid"><label class="fld2"><span>사용</span><div><select name="on"><option value="0"${g.on?'':' selected'}>사용 안 함</option><option value="1"${g.on?' selected':''}>사용</option></select></div></label>
      <label class="fld2"><span>기준 금액</span><div><input type="number" name="lim" step="100000" min="100000" max="50000000" value="${g.lim}"><em>원</em></div><small>10만 ~ 5,000만 원, 10만 원 단위</small></label><p class="ferr" hidden></p><div class="bar act"><button type="submit" class="btn">저장</button></div></form>`:`<p class="sm mut">기준 금액 ${W(g.lim)} · 변경은 수입관리 팀장이 합니다.</p>`}</section>`;
  return alertBox()+vChk0()+sec;};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='dgF')return;e.preventDefault();if(!canDg()){U.toast('처리 권한이 없습니다.');return;}
  const on=+f.elements.on.value?1:0,lim=+f.elements.lim.value;if(!(lim>=100000&&lim<=50000000&&lim%100000===0)){err(f,'기준 금액은 10만 ~ 5,000만 원, 10만 원 단위로 입력하십시오.');return;}
  U.act(`전결 기준을 저장했습니다(${on?'사용':'사용 안 함'} · ${W(lim)}).`,S=>{S.cfg.dsrDg={on,lim};});});

/* ── 기준 정보 변경(v0.14.0) ── */
P.mst=P.mst||{k:'fare',st:'sub'};
const fareKeys=()=>ROUTES.map((r,k)=>[k,'인천 – '+U.apN(r.b)]),commKeys=()=>AG.map((a,k)=>[k,a]).filter(x=>x[1].cm!=null).map(x=>[x[0],x[1].nm+' ('+x[1].id+')']);
const keyNm=(k,key)=>k==='fare'?'인천 – '+U.apN(ROUTES[key].b):AG[key]?AG[key].nm:'—';
const valTx=(k,v)=>k==='fare'?W(v):v+'%';
const canReq=k=>{const me=U.me();return me.unit==null&&U.lv(RV.MK[k].rm)>=2;},canDec=k=>{const me=U.me();return me.unit==null&&me.role===RV.MK[k].ar&&me.st==='on';};
U.X14={vMst:()=>{const {D,S}=A,T0=D.T,k=P.mst.k,keys=k==='fare'?fareKeys():commKeys(),L=RV.mstList(S),me=U.me();
  const cur=tbl([{h:k==='fare'?'노선':'판매처'},{h:'적용 중',a:'r'},{h:'기본값',a:'r'},{h:'다음 변경',a:'r'},{h:'적용일',a:'c'}],keys.map(([key,nm])=>{const n=RV.mstNow(D,S,k,key),b=RV.mstBase(k,key);
    return [{raw:`<td class="hd" data-l="${k==='fare'?'노선':'판매처'}"><b>${esc(nm)}</b></td>`},valTx(k,n.cur),n.cur===b?'—':valTx(k,b),n.next?`<b>${valTx(k,n.next.val)}</b>`:'—',n.next?mdw(n.next.from):'—'];}));
  const form=canReq(k)?`<form id="mstF" class="fgrid" data-k="${k}"><label class="fld2"><span>${k==='fare'?'노선':'판매처'}</span><div><select name="key">${keys.map(([key,nm])=>`<option value="${key}">${esc(nm)}</option>`).join('')}</select></div></label>
      <label class="fld2"><span>${k==='fare'?'새 기준 운임':'새 수수료율'}</span><div><input type="number" name="val" step="${k==='fare'?100:0.5}" min="0"><em>${k==='fare'?'원':'%'}</em></div><small>${k==='fare'?'100원 단위 · 기본값의 50 ~ 200%':'0 ~ 20%, 0.5% 단위'}</small></label>
      <label class="fld2"><span>적용일</span><div><input type="date" name="from" value="${dstr(T0+1)}" min="${dstr(T0+1)}" max="${dstr(T0+365)}"></div><small>내일부터 1년 이내 — 이미 발권한 항공권에는 적용하지 않습니다.</small></label>
      <label class="fld2 w"><span>변경 사유</span><div><input type="text" name="why" maxlength="200" placeholder="예: 동계 성수기 운임 조정, 대리점 계약 갱신"></div></label><p class="ferr" hidden></p><div class="bar act"><button type="submit" class="btn">결재 상신</button></div></form>`:
    `<p class="sm mut">${k==='fare'?'운임 처리 권한이 있는 영업(운임 담당)':'정산 처리 권한이 있는 수입관리 담당'}이 기안하고 ${RV.MK[k].ar==='팀장'?'수입관리 팀장':'영업 팀장'}이 결재합니다.</p>`;
  const st=P.mst.st,list=L.filter(r=>r.k===k&&(st==='all'||r.st===st));
  const rows=list.map(r=>{const acts=[];if(r.st==='sub'&&canDec(r.k)&&r.by!==me.id)acts.push(`<button type="button" class="btn sm" data-act="mstOk" data-id="${r.id}">결재</button><button type="button" class="btn g sm" data-act="mstNo" data-id="${r.id}">반려</button>`);
      if(r.st==='sub'&&r.by===me.id)acts.push(`<button type="button" class="btn g sm" data-act="mstWd" data-id="${r.id}">회수</button>`);if(r.st==='ok'&&r.from>T0&&canDec(r.k))acts.push(`<button type="button" class="btn g sm" data-act="mstCan" data-id="${r.id}">적용 전 취소</button>`);
      return [{raw:`<td class="hd nw" data-l="문서 번호"><b>${r.id}</b></td>`},esc(keyNm(r.k,r.key)),valTx(r.k,r.old)+' → <b>'+valTx(r.k,r.val)+'</b>',mdw(r.from),esc(r.why),`${esc(uT(r.by))} · ${md(r.day)}`,`<span class="pill ${r.st==='ok'?'ok':r.st==='sub'?'amb':r.st==='ret'?'red':''}">${RV.MST_ST[r.st]}</span>${r.aby?`<br><span class="sm mut">${esc(uT(r.aby))} ${md(r.aday)}${r.awhy?' · '+esc(r.awhy):''}</span>`:''}${r.cby&&r.st==='can'?`<br><span class="sm mut">${esc(uT(r.cby))} ${md(r.cday)} 취소 · ${esc(r.cwhy||'')}</span>`:''}`,acts.join('')||'—'];});
  return `<div class="bar">${U.segSel('mst.k',[['fare','노선 기준 운임'],['comm','판매처 계약 수수료율']],k)}</div>
    <section><h2>현재 값 · 적용 예정</h2>${cur}<p class="sm mut">기준일 ${mdw(T0)} 현재 값입니다. 결재가 완료된 변경은 적용일부터 새로 발권하는 항공권에 적용됩니다(이미 발권한 항공권 · 장부 · 심사 기준은 변경하지 않음).</p></section>
    <section><h2>변경 기안</h2>${form}</section>
    <section><h2>변경 문서</h2><div class="bar">${U.segSel('mst.st',[['sub','결재 대기'],['ok','결재 완료'],['all','전체']],st)}</div>${tbl([{h:'문서 번호'},{h:'대상'},{h:'변경'},{h:'적용일',a:'c'},{h:'사유'},{h:'기안',cls:'nw'},{h:'상태'},{h:'처리',a:'c'}],rows,{empty:'해당하는 문서가 없습니다.'})}</section>`;}};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='mstF')return;e.preventDefault();const k=f.dataset.k,me=U.me();if(!canReq(k)){U.toast('처리 권한이 없습니다.');return;}
  const fr=f.elements.from.value,x={k,key:+f.elements.key.value,val:+f.elements.val.value,from:/^\d{4}-\d{2}-\d{2}$/.test(fr)?dnum(fr):NaN,why:f.elements.why.value};
  if(f.elements.val.value===''){err(f,'새 값을 입력하십시오.');return;}
  const T2=JSON.parse(JSON.stringify(A.S)),r=RV.mstReq(A.D,T2,x,me.id);
  if(r.err){const M={val:k==='fare'?'기준 운임은 100원 단위, 기본값의 50 ~ 200% 범위로 입력하십시오.':'수수료율은 0 ~ 20%, 0.5% 단위로 입력하십시오.',same:'적용일 전날 값과 같습니다.',from:'적용일은 내일부터 1년 이내로 입력하십시오.',why:'변경 사유를 입력하십시오.',dup:'이 항목에는 결재 대기 중인 변경 문서가 있습니다.',perm:'처리 권한이 없습니다.',key:'대상을 선택하십시오.'};err(f,r.err.map(c=>M[c]||c).join(' '));return;}
  U.act(`${keyNm(k,x.key)} ${RV.MK[k].nm} 변경을 결재 상신했습니다(${md(x.from)} 적용).`,S=>RV.mstReq(A.D,S,x,me.id));});
const mstDo=(id,fn,lab)=>{const r0=RV.mstList(A.S).find(r=>r.id===id);if(!r0)return;const T2=JSON.parse(JSON.stringify(A.S)),r=fn(T2);if(r.err){U.toast({ROLE:'처리 권한이 없습니다.',SELF:'기안자 본인은 결재할 수 없습니다.',ST:'이미 처리된 문서입니다.',FROM:'적용일이 지났습니다. 반려 후 다시 기안하십시오.',WHY:'사유를 입력하십시오.'}[r.err]||'처리하지 못했습니다.');return;}U.act(`${id} ${lab}`,fn);};
ACT.mstOk=d=>mstDo(d.id,S=>RV.mstDecide(A.D,S,d.id,U.me().id,true,''),'변경을 결재했습니다. 적용일부터 반영됩니다.');
const whyF=(id,mode,ttl)=>U.sheet(`<h2 id="sheetT">${ttl}</h2><form id="mstWF" data-id="${esc(id)}" data-mode="${mode}"><label class="fld2 w"><span>사유</span><div><input type="text" name="why" maxlength="200" required></div></label><p class="ferr" hidden></p><div class="bar act"><button type="submit" class="btn">${mode==='no'?'반려':'취소 처리'}</button></div></form>`);
ACT.mstNo=d=>whyF(d.id,'no',d.id+' 반려');
ACT.mstWd=d=>mstDo(d.id,S=>RV.mstCancel(A.D,S,d.id,U.me().id,''),'기안을 회수했습니다.');
ACT.mstCan=d=>whyF(d.id,'can',d.id+' 적용 전 취소');
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='mstWF')return;e.preventDefault();const id=f.dataset.id,w=f.elements.why.value.trim();if(!w){err(f,'사유를 입력하십시오.');return;}U.sheetX();
  if(f.dataset.mode==='no')mstDo(id,S=>RV.mstDecide(A.D,S,id,U.me().id,false,w),'변경을 반려했습니다.');else mstDo(id,S=>RV.mstCancel(A.D,S,id,U.me().id,w),'적용 전 변경을 취소했습니다.');});
})();
