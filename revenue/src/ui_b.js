/* SkyDesk Revenue — 화면 ②: 심사 · 정산(입금 대조 · 타사 정산) · 선수금과 수익 (v0.2) */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{ROUTES,PRT,AG,AGT,ENT,EI,dstr,ymOf,ymFirst,ymLast,AI,ACC,RULES,ADMN}=RV;
const {esc,N,W,WK,md,mdw,ymK,ymL,pc,T,tbl,segSel,sel,band,A,P,PAGES,ACT}=U;

/* ── 심사 ── */
const TAB={new:'new',hold:'new',issued:'adm',disputed:'adm',upheld:'adm',asked:'int',done:'end',withdrawn:'end',fixed:'end',skip:'end'};
const STC={new:'amb',hold:'',issued:'blu',disputed:'red',upheld:'blu',asked:'blu',done:'ok',withdrawn:'',fixed:'ok',skip:''};
const NEXT={ // 상태별 단추: [다음 상태, 이름, 모양]
  'ADM:new':[['issued','ADM 발행',''],['skip','이상 없음','q'],['hold','보류','q']],'INT:new':[['asked','시정 요청',''],['skip','이상 없음','q'],['hold','보류','q']],
  'ADM:hold':[['new','재검토','g']],'INT:hold':[['new','재검토','g']],'ADM:skip':[['new','재검토','q']],'INT:skip':[['new','재검토','q']],
  'ADM:issued':[['done','수금 확인',''],['disputed','소명 접수','g']],'ADM:disputed':[['upheld','소명 기각 · 확정',''],['withdrawn','소명 인정 · 철회','g']],'ADM:upheld':[['done','수금 확인','']],
  'INT:asked':[['fixed','시정 완료','']]};
const MSG={issued:'ADM을 발행했습니다.',skip:'이상 없음으로 종결했습니다.',hold:'보류로 전환했습니다.',new:'처리 대기로 전환했습니다.',disputed:'소명 접수를 기록했습니다.',upheld:'소명을 기각하고 ADM을 확정했습니다.',withdrawn:'소명을 인정하여 ADM을 철회했습니다.',done:'수금을 확인했습니다.',asked:'담당 부서에 시정을 요청했습니다.',fixed:'시정 완료로 종결했습니다.'};
U.fdCard=(f,inDoc)=>{const {D}=A,s=U.fst(f),r=RULES[f.rule],a=AG[D.ag[f.i]],adm=f.liable==='ADM',comm=f.rule==='comm',nx0=NEXT[f.liable+':'+s.st]||[],rj=f.rj&&s.st!=='withdrawn'?f.rj:null,
    nx1=rj?nx0.concat(s.st==='done'?[['withdrawn','환급 처리','','r']]:s.st==='disputed'?[]:[['withdrawn','ADM 철회','g','w']]):nx0,nx=f.unk?(s.st==='done'||s.st==='withdrawn'?[]:nx1.filter(x=>x[0]==='withdrawn')):nx1;        // 금액 확인 필요: 미수 상태의 철회만(수금 완료 건은 금액 확인 전 환급 불가, v0.8.5)
  const cf=adm&&f.cf,cmp=f.unk?`<div class="t"><span>ADM 금액</span><b>확인 필요</b></div>`:cf?`<div><span>확정 전 장부 금액</span><b>${W(cf.amt0+cf.fee0)}</b></div><div><span>운임 차액(확정)</span><b>${W(f.amt)}</b></div><div><span>행정 수수료(확정)</span><b>${W(f.fee)}</b></div><div class="t"><span>ADM 금액(확정)</span><b>${W(f.amt+f.fee)}</b></div>`:f.rule==='dup'?`<div><span>행정 수수료</span><b>${W(f.fee)}</b></div>`:
    `<div><span>${comm?'계약 수수료':'기준 금액'}</span><b>${W(f.exp)}</b></div><div><span>${comm?'공제 수수료':'실제 징수액'}</span><b>${W(f.act)}</b></div><div class="d"><span>차액</span><b>${W(f.amt)}</b></div>${adm?`<div><span>행정 수수료</span><b>${W(f.fee)}</b></div><div class="t"><span>ADM 금액</span><b>${W(f.amt+f.fee)}</b></div>`:''}`;
  return `<article class="fd"><header><b>${r.nm}</b><span class="pill ${STC[s.st]}">${ADMN[s.st]}${s.rfd?' · 환급':''}</span>${rj?`<span class="pill amb">재판정 — ${rj.gone?'적발 해소':'금액 변동'}</span>`:''}${f.unk?'<span class="pill red">금액 확인 필요</span>':f.chk?'<span class="pill amb">발행 문서 대조 필요</span>':f.rb?'<span class="pill amb">이전 버전 기록 복원</span>':cf?'<span class="pill ok">금액 확정(발행 문서 대조)</span>':''}${inDoc?'':`<a href="#/doc/${f.i}">${RV.docNo(D,f.i)}</a>`}<span class="sm mut">${esc(a.nm)} · ${AGT[a.t]} · ${md(f.day)}${s.ts&&RV.admPday(s)?` · 처리 ${md(RV.admPday(s))} ${U.tm(s.ts)}`:''} · ${adm?'관리':'귀책'} 부서 ${RV.ccTag(RV.ccOfAg(D.ag[f.i]))}</span><span class="sp sm mut">${adm?'여행사 청구(ADM)':'내부 시정'}</span></header>
    <p class="whyx"><b>적발 사유</b>${r.why}${f.note?' — '+esc(f.note):''}</p>${rj?`<p class="note warn"><b>재판정 결과</b> ${rj.gone?'정정 결재 또는 승인 번호 조건 변경으로 이 적발 사유가 해소되었습니다.':`현재 조건으로 다시 계산한 ADM 금액은 ${W(rj.amt+rj.fee)}입니다.`} 발행한 ADM은 장부에 발행 금액 그대로 유지됩니다. ${s.st==='done'?'수금을 마친 건이므로 환급(ACM) 처리 시 환급일에 환입합니다.':'철회 처리 시 철회일에 환입합니다.'}</p>`:''}${f.unk?'<p class="note warn"><b>이전 버전 처리 기록</b> 이전 버전에서 저장한 기록에 발행 금액이 없고, 발행일 당시의 판정으로도 금액을 확정할 수 없는 건입니다(같은 날의 조건 변경 · 정정으로 발행 전후를 구분할 수 없고, 그에 따라 금액이 달라지는 경우 포함). 발행 문서 · 전표와 대조해 금액을 확인해 주십시오. 확인 전까지 장부에는 0원으로 계상합니다.'+(f.aid||f.aids?' 발행 당시 적용한 승인 번호'+(f.aids?' 후보('+esc(f.aids.join(' · '))+')':'('+esc(f.aid)+')')+'는 기록되어 있으므로 등록을 취소할 수 없습니다.':'')+(s.st==='done'?' 수금 완료 건은 금액을 확인하기 전에는 환급 처리를 할 수 없습니다.':'')+'</p>':f.rb?'<p class="note"><b>이전 버전 처리 기록</b> 저장 기록에 발행 금액이 없어, 발행일 당시의 승인 조건과 정정 상태로 다시 판정한 금액으로 복원했습니다. 발행 문서와 대조해 주십시오.</p>':''}${f.chk&&!f.unk?`<p class="note warn"><b>발행 문서 대조 필요</b> 이전 버전에서 저장한 ADM 금액 ${W(f.amt+f.fee)}${f.chk.amt!=null?`이 발행일 당시의 판정으로 다시 계산한 금액 ${W(f.chk.amt+f.chk.fee)}과 다릅니다.`:'이 발행일 당시의 판정으로는 확인되지 않습니다.'} 발행 시 고정한 금액인지 이전 버전에서 채운 금액인지 구분할 수 없어 저장 금액을 유지합니다. 발행 문서 · 전표와 대조해 주십시오.</p>`:''}${cf?U.cfNote(f):''}<div class="cmp">${cmp}</div>${adm&&RV.ADMFRZ[s.st]&&RV.admCfOk(D,A.S,f.id)?`<p class="sm"><button type="button" class="btn sm g" data-act="admCf" data-id="${f.id}">금액 확정</button> <span class="mut">결재권자가 발행 문서와 대조해 확정 금액 · 발행 번호를 입력합니다. 차액은 확정일 전표로 반영합니다.</span></p>`:''}
    ${nx.length?`<div class="bar" style="margin:0">${nx.map(x=>`<button type="button" class="btn ${x[2]}" data-act="adm" data-id="${f.id}" data-to="${x[0]}" data-from="${s.st}"${x[3]?` data-rj="${x[3]}"`:''}>${x[1]}</button>`).join('')}</div>`:''}</article>`;};
const RJM={w:'ADM을 철회했습니다. 철회일 기준으로 환입합니다.',r:'수금한 ADM을 환급 처리했습니다. 환급일 기준으로 환입합니다.'};
/* v0.20.5(R43-02): 단추를 그릴 때의 상태(from)와 지금 상태가 다르면(다른 탭이 먼저 처리) 처리하지 않고 최신 화면으로 */
ACT.adm=d=>{const f=A.fs.find(x=>x.id===d.id);if(!f)return;if(d.from&&U.fst(f).st!==d.from){U.render();U.toast('다른 탭에서 이 건의 상태가 바뀌었습니다. 최신 화면에서 다시 확인해 주십시오.');return;}U.act(d.rj?RJM[d.rj]:MSG[d.to],S=>RV.admSet(A.D,S,f,d.to));};   /* 저장 단계: 다른 탭이 같은 ADM을 먼저 바꿨으면 거절(v0.20.7 — 모든 기록 공통 규칙) */
ACT.admAll=()=>{const fs=auList().filter(f=>f.liable==='ADM'&&U.fst(f).st==='new');if(!fs.length)return;U.act(`ADM ${N(fs.length)}건을 발행했습니다.`,S=>fs.forEach(f=>RV.admSet(A.D,S,f,'issued')));};
/* 금액 확정 입력(v0.9.0): 이전 판에서 이관한 기록을 결재권자가 발행 문서와 대조해 확정 */
U.tm=ts=>{if(!ts)return '';const d=new Date(ts);return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
U.cfNote=f=>{const c=f.cf,by=U.uOf(c.by),dv=f.amt+f.fee-c.amt0-c.fee0,WAS={unk:'금액 확인 필요',chk:'발행 문서 대조 필요',rb:'이전 버전 기록 복원',m:'이전 버전 기록 이관','?':'출처 불명 이전 버전 기록'};
  return `<p class="note"><b>금액 확정</b> ${esc(WAS[c.was]||'이전 버전 기록')} → ${W(f.amt+f.fee)}${f.amt+f.fee===0?'(0원 확정)':''} · 발행 번호 ${f.aid?esc(f.aid):'없음'}${c.aid0!==f.aid||c.aids0?` <span class="mut">(확정 전 ${c.aids0?'후보 '+esc(c.aids0.join(' · ')):esc(c.aid0||'없음')})</span>`:''} · 발행 문서 <span data-noi18n>${esc(c.doc)}</span> · 사유 <span data-noi18n>${esc(c.why)}</span><br>확정 ${esc(by.dept||'')} ${esc(by.title||'')} ${esc(by.nm||c.by)} ${md(c.day)} ${U.tm(c.ts)} · ${dv?`차액 ${dv>0?'+':''}${W(dv)}은 확정일(${md(c.day)}) 전표로 반영 — 확정일 전의 전표는 확정 전 금액 그대로`:'장부 금액과 같아 차액 전표 없음'} <span class="attl">${U.attChips(c.att)}</span></p>`;};
ACT.admCf=d=>{const f=A.fs.find(x=>x.id===d.id);if(!f||!RV.admCfOk(A.D,A.S,f.id))return;if(!RV.cfCan(A.S,A.S.me)){U.toast('금액 확정은 결재권자(수입관리 팀장)가 처리합니다.');return;}A.attTmp.cf=[];
  /* 선택할 수 있는 번호 = 등록을 마친 번호 · 번호 없음(엔진 확인과 같은 기준). 미등록인 이전 후보는 참고로만 표시(v0.9.2) */
  const regs=[];A.D.AUTH.forEach((a,k)=>{if(k&&a&&!a.pend)regs.push(a.id);});const cand=[...new Set((f.aids||[]).concat(f.aid?[f.aid]:[]))],cR=cand.filter(x=>RV.cfReg(A.D,x)),cU=cand.filter(x=>!RV.cfReg(A.D,x)),
    opts=[['','번호 없음(승인 번호 미적용)']].concat(cR.map(x=>[x,x+' — 발행 당시 번호 후보'])).concat(regs.filter(x=>!cR.includes(x)).map(x=>[x,x]));
  const cur=cR.length===1&&!cU.length?cR[0]:'';
  U.sheet(`<h2 id="sheetT">금액 확정</h2><p class="sm mut">이전 버전에서 저장한 발행 기록입니다. 발행 문서(ADM 원본)와 대조해 발행한 금액과 발행 당시 승인 번호를 입력합니다. 확정 전 장부 금액은 그대로 보존하고, 차액은 오늘(${md(A.D.T)}) 전표로 반영합니다. 확정 후에는 다시 변경할 수 없습니다.</p>
  <form id="admCF" data-id="${esc(f.id)}" novalidate><div class="dsf">
    <div class="fld2 w ro tx"><span>대상</span><div><output>${RV.docNo(A.D,f.i)} · ${esc(RULES[f.rule].nm)} · 발행 ${md(U.fst(f).day||f.day)} · 현재 ${f.unk?'금액 확인 필요(0원)':W(f.amt+f.fee)}</output></div></div>
    <label class="fld2"><span>운임 차액(원)</span><div><input name="amt" inputmode="numeric" autocomplete="off" maxlength="16" value="${f.unk?'':f.amt}"></div></label>
    <label class="fld2"><span>행정 수수료(원)</span><div><input name="fee" inputmode="numeric" autocomplete="off" maxlength="16" value="${f.unk?'':f.fee}"></div><small>발행하지 않은 금액은 0을 입력합니다(0원 확정).</small></label>
    <label class="fld2 w"><span>발행 당시 승인 번호</span><div>${U.selH('aid',opts,cur)}</div>${cU.length?`<small>미등록 이전 후보(선택 불가 · 참고): ${esc(cU.join(' · '))}</small>`:''}</label>
    <label class="fld2 w"><span>발행 문서 번호</span><div><input name="doc" maxlength="40" autocomplete="off" placeholder="예: ADM-2611-0042"></div></label>
    <label class="fld2 w"><span>사유</span><div><input name="why" maxlength="120" autocomplete="off" placeholder="예: 발행 문서 · 전표와 대조"></div></label>
    ${U.attBox('cf',1)}</div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">확정</button></div></form>`);};
U.selH=(nm,opts,cur)=>`<select name="${nm}">${opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
document.addEventListener('submit',e=>{const fm=e.target;if(fm.getAttribute('id')!=='admCF')return;e.preventDefault();const err=m=>{const p=fm.querySelector('.ferr');p.textContent=m;p.hidden=false;},v=k=>(fm.elements[k]?fm.elements[k].value:'').trim();
  if(!RV.cfCan(A.S,A.S.me)){U.toast('금액 확정 권한이 없습니다.');return;}const id=fm.dataset.id,x={amt:v('amt'),fee:v('fee'),aid:v('aid'),doc:v('doc'),why:v('why'),att:(A.attTmp.cf||[]).slice()};
  const r=RV.admConfirm(A.D,JSON.parse(JSON.stringify(A.S)),id,x,A.S.me);if(r.err)return err(r.err.map(k=>RV.ADMCFE[k]).join(' '));
  U.sheetX();let dv=0;U.act('ADM 금액을 확정했습니다.',S=>{dv=RV.admConfirm(A.D,S,id,x,S.me).d||0;});A.attTmp.cf=[];U.toast(`금액을 확정했습니다. ${dv?`차액 ${dv>0?'+':''}${W(dv)}을 오늘 전표로 반영했습니다.`:'장부 금액과 같아 차액 전표는 없습니다.'}`,true);});
Object.assign(U.WR,{admCf:()=>RV.cfCan(A.S,A.S.me)?'':'none'});
function auList(){const F=P.au;return U.liveFs().filter(f=>TAB[U.fst(f).st]===F.tab&&(!F.rule||f.rule===F.rule));}
PAGES.audit=()=>{const F=P.au,all=U.liveFs(),ct={new:0,adm:0,int:0,end:0},rc={},a=A.adm;
  for(const f of all){const t=TAB[U.fst(f).st];ct[t]++;if(t===F.tab)rc[f.rule]=(rc[f.rule]||0)+1;}
  if(F.rule&&!rc[F.rule])F.rule='';
  const list=auList().sort((x,y)=>y.day-x.day||y.amt-x.amt),nAdm=list.filter(f=>f.liable==='ADM'&&U.fst(f).st==='new'),sumAdm=nAdm.reduce((s,f)=>s+f.amt+f.fee,0);
  const rjl=RV.admRj(A.D,A.S,all).sort((x,y)=>y.amt+y.fee-x.amt-x.fee);
  const pipe=[['처리 대기',a.sum.new,a.amt.new],['ADM 발행',a.sum.issued,a.amt.issued],['소명 접수',a.sum.disputed,a.amt.disputed],['확정',a.sum.upheld,a.amt.upheld],['수금 완료',a.sum.done,a.amt.done],['철회',a.sum.withdrawn,a.amt.withdrawn]];
  return `<section><h1>심사</h1><p class="lead">발권 · 변경 · 환불 건을 운임표와 규정에 따라 재계산하여 과소 징수 건을 적발합니다. 여행사 귀책 건은 ${T('ADM')}으로 청구하고, 직판 건은 담당 부서에 시정을 요청합니다.</p>
    <div class="pipe">${pipe.map(p=>`<div><span>${p[0]}</span><b>${N(p[1])}건</b><small>${WK(p[2])}</small></div>`).join('')}</div>
    ${F.tab==='adm'&&U.X20?U.X20.admFlow():''}
    ${F.tab==='adm'&&rjl.length?`<section id="auRj"><h2>재판정 후속 조치 <span class="sm mut">${N(rjl.length)}건 · ${W(rjl.reduce((s,f)=>s+f.amt+f.fee,0))}</span></h2><p class="note warn">ADM을 발행한 뒤 정정 결재 또는 승인 번호 조건 변경으로 판정이 달라진 건입니다. 발행한 ADM은 장부에 그대로 유지되며, 미수금은 「ADM 철회」, 수금분은 「환급 처리」를 실행한 날에 환입합니다. 마감한 월의 금액은 변경되지 않습니다. 「발행 문서 대조 필요」는 이전 버전에서 저장한 금액이 발행일 당시의 판정과 달라 확인이 필요한 건입니다.</p>${rjl.slice(0,10).map(f=>U.fdCard(f)).join('')}${rjl.length>10?`<p class="sm mut">금액이 큰 10건을 표시했습니다. 나머지 ${N(rjl.length-10)}건은 아래 목록과 「종결 내역」에서 「재판정」 표시로 확인할 수 있습니다.</p>`:''}</section>`:''}
    <div class="bar">${segSel('au.rule',[['','전체 규칙']].concat(Object.keys(RULES).filter(k=>rc[k]).map(k=>[k,RULES[k].nm,rc[k]])),F.rule)}</div>
    ${F.tab==='new'&&nAdm.length?`<div class="note"><b>${F.rule?RULES[F.rule].nm:'처리 대기 전체'}</b> — 여행사 청구 대상 ${N(nAdm.length)}건, ${W(sumAdm)}. <button type="button" class="lnk" data-act="admAll">${N(nAdm.length)}건 일괄 ADM 발행</button></div>`:''}
    ${list.length?list.slice(0,F.n).map(f=>U.fdCard(f)).join(''):`<p class="empty">${F.tab==='new'?'처리 대기 건이 없습니다.':'해당 건이 없습니다.'}</p>`}
    ${list.length>F.n?`<div class="bar"><button type="button" class="btn q" data-act="set" data-k="au.n" data-v="${F.n+30}">다음 30건 (잔여 ${N(list.length-F.n)}건)</button></div>`:''}</section>`;};

/* ── 정산 ── */
const perOf=b=>{const E=ENT[b.e];if(E.cyc==='D')return mdw(b.end);const s=E.cyc==='W'?b.end-6:[0,7,15,23].map(x=>ymFirst(Math.floor(b.key/4))+x)[b.key%4];return md(s)+' ~ '+md(b.end);};
const BST={wait:['입금 대기',''],ok:['일치','ok'],fx:['환율 차이 · 자동 처리','ok'],short:['부족 입금','red'],over:['초과 입금','amb'],late:['미입금','red']};
const RES={chase:'확인 요청 중',pl:'정산 차액 손익 처리',next:'다음 정산 상계 예정',acm:'ACM 발행',cb:'지불 거절 건별 종결'};
const CYC={D:'매일',W:'주 1회',P:'월 4회',M:'월 1회'};
ACT.match=d=>{const b=A.L.batches.find(x=>x.id===d.id);U.act(d.why==='pl'?'차액을 정산 차액 손익으로 처리했습니다.':d.why==='next'?'다음 정산에서 상계하도록 기록했습니다.':'확인 요청을 기록했습니다. 해당 금액은 매출채권으로 유지됩니다.',S=>{S.match[b.id]={why:d.why,day:A.D.T};});};
PAGES.settle=()=>{const {D,L}=A,T0=D.T,isC=b=>ENT[b.e].id==='CASH',bad=L.batches.filter(b=>!isC(b)&&(b.st==='short'||b.st==='over'||b.st==='late')),F=P.st,cl=L.batches.filter(b=>isC(b)&&b.st==='late'),BE=ENT.map((E,e)=>e).filter(e=>ENT[e].id!=='ICH'&&ENT[e].id!=='GV');      /* 전자 상품권 결제분은 회차 · 입금이 없다(v0.15.0) */
  const probs=bad.sort((x,y)=>(x.res?1:0)-(y.res?1:0)).map(b=>{const E=ENT[b.e],per=perOf(b);
    if(b.res)return `<div class="prob ok"><h3>${E.nm} ${per} — ${RES[b.res.why]}</h3><p class="sm mut" style="margin:0">${BST[b.st][0]} ${W(Math.abs(b.st==='late'?b.amt:b.diff))} · ${md(b.res.day)} 처리</p></div>`;
    if(b.st==='late')return `<div class="prob red"><h3>${E.nm} ${per} 판매분 미입금</h3><dl><dt>청구액</dt><dd>${W(b.exp)} — 입금 예정일 ${mdw(b.due)}, ${T0-b.due}일 경과</dd><dt>조치</dt><dd>총판에 입금 확인을 요청합니다. 입금 시까지 매출채권으로 유지됩니다.</dd></dl>
      <div class="bar"><button type="button" class="btn" data-act="match" data-id="${b.id}" data-why="chase">입금 확인 요청</button></div></div>`;
    if(b.st==='short'&&b.cbx)return `<div class="prob red"><h3>${E.nm} ${per} 매입분 — ${W(-b.diff)} 부족 입금 <span class="pill red">지불 거절 ${N(b.cbx.ix.length)}건</span></h3><dl><dt>청구액</dt><dd>${W(b.exp)} (판매 ${W(b.amt)} − 수수료 ${W(b.fee)})</dd><dt>입금액</dt><dd>${W(b.dep)} · ${mdw(b.due)}</dd><dt>조치</dt><dd>카드사가 지불 거절(차지백) 거래의 금액을 매입 대금에서 차감했습니다. 건별로 소명 자료를 제출하고 결과(승소 · 패소)에 따라 정리합니다${b.cbR?` — 종결 ${W(b.cbR)} · 남은 금액 ${W(-b.diff-b.cbR)}`:''}.</dd></dl>
      <div class="bar"><a class="btn" href="#/st-cb">지불 거절 관리</a></div></div>`;
    if(b.st==='short')return `<div class="prob red"><h3>${E.nm} ${per} 매입분 — ${W(-b.diff)} 부족 입금</h3><dl><dt>청구액</dt><dd>${W(b.exp)} (판매 ${W(b.amt)} − 수수료 ${W(b.fee)})</dd><dt>입금액</dt><dd>${W(b.dep)} · ${mdw(b.due)}</dd><dt>조치</dt><dd>지불 거절(차지백) 또는 수수료 차이인 경우 손익으로 처리하고, 원인이 불명확하면 카드사에 확인을 요청합니다.</dd></dl>
      <div class="bar"><button type="button" class="btn" data-act="match" data-id="${b.id}" data-why="pl">차액 손익 처리</button><button type="button" class="btn g" data-act="match" data-id="${b.id}" data-why="chase">카드사 확인 요청</button></div></div>`;
    if(RV.acmEnt(b.e)){const q=RV.acmOf(A.S,b.id);return `<div class="prob"><h3>${E.nm} ${per} 판매분 — ${W(b.diff)} 초과 입금</h3><dl><dt>청구액</dt><dd>${W(b.exp)}</dd><dt>입금액</dt><dd>${W(b.dep)} · ${mdw(b.due)}</dd><dt>조치</dt><dd>${b.vs?`<a href="#/st-bsp">BSP 대조</a>에서 원인을 확인합니다 — 자사에서 무효 처리된 항공권을 대리점이 발권으로 보고해 초과 정산한 금액입니다. `:''}대리점에 환급할 금액은 ACM을 발행해 환급합니다(기안 → 수입관리 팀장 결재).${q?` <span class="pill amb">${q.id} ${RV.ACM_ST[q.st]}</span>`:''}</dd></dl>
      <div class="bar">${q?'<a class="btn g" href="#/st-acm">ACM 관리</a>':`<button type="button" class="btn" data-act="acmNew" data-bid="${b.id}"${b.vs?` data-tk="${b.vs.tk}"`:''}>ACM 기안</button><button type="button" class="btn g" data-act="match" data-id="${b.id}" data-why="pl">차액 손익 처리</button>`}</div></div>`;}
    return `<div class="prob"><h3>${E.nm} ${per} 판매분 — ${W(b.diff)} 초과 입금</h3><dl><dt>청구액</dt><dd>${W(b.exp)}</dd><dt>입금액</dt><dd>${W(b.dep)} · ${mdw(b.due)}</dd><dt>조치</dt><dd>판매사에 다음 정산 시 상계를 요청하거나, 귀속을 확인할 수 없으면 손익으로 처리합니다.</dd></dl>
      <div class="bar"><button type="button" class="btn" data-act="match" data-id="${b.id}" data-why="next">다음 정산 상계</button><button type="button" class="btn g" data-act="match" data-id="${b.id}" data-why="pl">차액 손익 처리</button></div></div>`;}).join('');
  const sm=BE.map(e=>{const E=ENT[e],bs=L.batches.filter(b=>b.e===e);let w=0,is=0,last=null,m30=0;for(const b of bs){if(b.st==='wait')w+=b.amt;else{is+=RV.arOf(b);if(b.dep&&(!last||b.due>last.due))last=b;if(b.due>T0-30&&b.dep)m30+=b.dep;}}
    return [{raw:`<td class="hd" data-l="정산처"><b>${E.nm}</b> <span class="sm mut">${E.grp}</span></td>`},CYC[E.cyc]+` <span class="sm mut">+${E.due}일</span>`,E.fee?(E.fee*100).toFixed(1)+'%':'—',W(w),is?`<span class="pill ${is>0?'red':'amb'}">${W(is)}</span>`:'<span class="pill ok">없음</span>',W(m30),last?md(last.due):'—'];});
  const eSel=F.ent===''?EI.CARD:+F.ent,eC=ENT[eSel].id==='CASH',bl=L.batches.filter(b=>b.e===eSel).sort((x,y)=>y.end-x.end||x.ag-y.ag).slice(0,eC?24:10);
  let fxN=0,fxA=0;for(const b of L.batches)if(b.st==='fx'){fxN++;fxA+=b.diff;}
  const age=[0,0,0,0];for(const b of L.batches){const v=RV.arOf(b);if(!v)continue;age[U.ageK(b,T0)]+=v;}      /* 막대와 같은 구간 기준(R35-01) */
  const ich=L.ich.filter(x=>x.m>=D.M0-3);
  return `<section><h1>입금 대조</h1><p class="lead">${T('정산처')} 청구액과 실제 입금액을 대조합니다. 일치 건은 자동 처리하고 불일치 건만 표시합니다.</p>
    ${bad.some(b=>!b.res)?'':'<p class="done">정산 불일치 건이 없습니다.</p>'}${probs}
    ${cl.length?`<div class="prob"><h3>본사 · 지점 수납분 — 판매 보고(DSR) 미승인 ${N(cl.length)}건</h3><dl><dt>금액</dt><dd>${W(cl.reduce((s,b)=>s+b.amt,0))} — 입금 기한이 지났으나 수입관리 승인 전이므로 매출채권으로 유지됩니다.</dd><dt>조치</dt><dd>현금 · 계좌이체 수납분은 DSR의 입금 증빙을 검증해 승인하면 입금으로 확정됩니다.</dd></dl><div class="bar"><a class="btn g" href="#/dsr-chk">DSR 검증</a></div></div>`:''}</section>
  <section><h2>정산처별 현황</h2>${tbl([{h:'정산처'},{h:'주기',a:'c'},{h:'수수료율',a:'c'},{h:'입금 대기',a:'r'},{h:'미입금 · 차액',a:'c'},{h:'최근 30일 입금',a:'r'},{h:'최근 입금일',a:'c'}],sm)}
    <p class="sm mut">입금 예정일은 회차 마감일에 주기 옆의 일수를 더한 날이며, 그날이 본사(한국) 은행 휴무일이면 다음 영업일입니다. 본사 · 지점 수납분은 그 부서가 있는 나라의 다음 은행 영업일입니다.</p>
    <p class="sm mut">환율 변동으로 인한 소액 차이(±1% 이내)는 외환 차손익으로 자동 처리합니다 — 누계 ${N(fxN)}건, 순액 ${W(fxA)}. <button type="button" class="why" data-act="why" data-k="ar">매출채권 산출 근거</button></p></section>
  <section><h2>정산 회차별 내역</h2><div class="bar">${sel('st.ent',BE.map(e=>[e,ENT[e].nm]),eSel,'정산처')}</div>
    ${tbl([{h:'판매 기간'},{h:'청구액',a:'r'},{h:'수수료',a:'r'},{h:'입금 예정일',a:'c'},{h:'입금액',a:'r'},{h:'차이',a:'r'},{h:'상태',a:'c'}],bl.map(b=>[{raw:`<td class="hd nw" data-l="판매 기간">${perOf(b)}${eC?` · ${b.end<T0?`<a href="#/dsr/${b.ag}-${b.end}">${esc(AG[b.ag].nm)}</a>`:esc(AG[b.ag].nm)+' <span class="sm mut">영업 중</span>'}`:''}</td>`},W(b.amt),b.fee?W(b.fee):'—',md(b.due),b.dep==null?'—':W(b.dep),b.diff?W(b.diff):'—',`<span class="pill ${BST[b.st][1]}">${b.res?RES[b.res.why]:eC&&b.st==='late'?'DSR 미승인':BST[b.st][0]}</span>`]))}${eC?'<p class="sm mut">본사 · 지점 수납분은 부서 · 영업일 단위(DSR 1건)로 관리하며, 수입관리 담당자가 DSR을 승인한 날 입금으로 확정합니다.</p>':''}</section>
  <section><h2>매출채권 연령 분석</h2>${U.X17.ageChart()}${tbl([{h:'입금 예정일 미도래',a:'r'},{h:'경과 7일 이내',a:'r'},{h:'경과 8 ~ 30일',a:'r'},{h:'경과 31일 이상',a:'r'},{h:'합계',a:'r'}],[[W(age[0]),W(age[1]),W(age[2]),W(age[3]),`<b>${W(age[0]+age[1]+age[2]+age[3])}</b>`]])}</section>
  <section><h2>${T('타사 정산')} <span class="sm mut">인터라인 · 공동운항</span></h2>
    <p class="lead" style="margin-bottom:12px">타사 발권 승객이 자사 편에 탑승하면 발권 항공사에 청구하고, 자사 항공권으로 타사 운항 구간을 이용하면 운항 항공사가 자사에 청구합니다. 탑승 월의 다음 달 25일에 상계하여 순액만 정산합니다.</p>
    ${U.X24.ichChart()}
    ${tbl([{h:'탑승 월',a:'c'},{h:'제휴 항공사'},{h:'구분',a:'c'},{h:'청구액(수취 예정액)',a:'r'},{h:'피청구액(지급 예정액)',a:'r'},{h:'순액',a:'r'},{h:'정산일',a:'c'},{h:'상태',a:'c'},{h:'청구서 차이',a:'r'}],ich.map(x=>[`<b>${ymK(x.m)}</b>`,PRT[x.p].nm,PRT[x.p].kind,W(x.out),W(x.in),`<b>${W(x.net)}</b>`,md(x.day),`<span class="pill ${x.paid?'ok':''}">${x.paid?'정산 완료':'정산 예정'}</span>`,x.dn?`<a href="#/st-rej">${W(x.inv-x.in)}</a>${x.dsp?` <span class="pill amb">이의 ${W(x.dsp)}</span>`:''}`:'—']))}
    <p class="sm mut">미정산 잔액 — 타사 정산 미수금 ${W(L.bal[AI[1250]])} · 타사 정산 미지급금 ${W(-L.bal[AI[2300]])}. 청구액은 협정 요율의 자사 구간 운임 + 유류할증료 + 세금에서 연결 운송 수수료를 차감한 금액입니다. 피청구액은 자사 계산액이며, 제휴 항공사의 청구서가 이와 다른 구간은 「청구서 차이」에 표시하고 <a href="#/st-rej">타사 청구 이의</a>에서 건별로 처리합니다${L.ops&&L.ops.dsp?` — 타사 청구 이의 미수금 ${W(L.ops.dsp)}`:''}.</p></section>`;};

/* ── 선수금 · 수익 ── */
PAGES.unearned=()=>{const {D,L}=A,c=L.cons,ms=[];for(let m=D.M0-3;m<=D.M0;m++)ms.push(m);
  const rowsF=ms.map(m=>{const f=U.flowOf(m);return [{raw:`<td class="hd c" data-l="월"><b>${ymK(m)}</b>${m===D.M0?' <span class="sm mut">진행 중</span>':''}</td>`},W(f.open),W(f.sold),W(f.fl),W(f.oal),W(f.rf),W(f.ex),`<b>${W(f.close)}</b>`];});
  const rv=ms.map(m=>{const r=L.ma.get(m)||new Float64Array(ACC.length),g=k=>-r[AI[k]],oth=g(4200)+g(4220);return [{raw:`<td class="hd c" data-l="월"><b>${ymK(m)}</b></td>`},W(g(4100)),W(g(4110)),W(g(4210)),W(oth),W(g(4300)+g(4310)),W(g(4400)),W(g(4120)+g(4130)),W(g(4500)+g(4510)),`<b>${W(g(4100)+g(4110)+g(4210)+oth+g(4300)+g(4310)+g(4400)+g(4120)+g(4130)+g(4500)+g(4510))}</b>`];});
  const fut=[];let fmax=1;for(const [k,v] of L.un){const [um,st]=k.split('|');if(st==='O'){fut.push([+um,v]);if(v>fmax)fmax=v;}}fut.sort((a,b)=>a[0]-b[0]);
  const rem=L.remit.filter(r=>r.m>=D.M0-3),okEq=Math.abs(c.sold+c.cg-c.flown-c.oal-c.rf-c.exp-L.unBal)<1;
  return `<section><h1>선수금과 수익</h1><p class="lead">항공권 판매 대금은 ${T('선수금')}으로 계상한 뒤 탑승일에 수익으로 인식합니다. 이 화면에서 판매 대금 전액의 현재 상태를 확인할 수 있습니다.</p>
    <div class="eq"><div><span>누적 판매 · 변경 수납분</span><b>${WK(c.sold+c.cg)}</b></div><i>=</i><div><span><em class="op">=</em>탑승 수익</span><b>${WK(c.flown)}</b></div><i>+</i><div><span><em class="op">+</em>타사 운송분</span><b>${WK(c.oal)}</b></div><i>+</i><div><span><em class="op">+</em>환불</span><b>${WK(c.rf)}</b></div><i>+</i><div><span><em class="op">+</em>만료 수익</span><b>${WK(c.exp)}</b></div><i>+</i><div class="res"><span><em class="op">+</em>선수금 잔액</span><b>${WK(L.unBal)}</b></div></div>
    <p class="sm"><span class="pill ${okEq?'ok':'red'}">${okEq?'✓ 1원 단위까지 일치':'불일치'}</span> <button type="button" class="why" data-act="why" data-k="un">산출 근거</button></p></section>
  <section><h2>월별 선수금 증감</h2>${tbl([{h:'월',a:'c'},{h:'월초 잔액',a:'r'},{h:'+ 판매 · 변경 수납분',a:'r'},{h:'− 탑승(수익)',a:'r'},{h:'− 타사 운송분',a:'r'},{h:'− 환불',a:'r'},{h:'− 만료',a:'r'},{h:'= 월말 잔액',a:'r'}],rowsF)}
    <div class="bar">${segSel('flowM',ms.map(m=>[m,ymK(m)]),P.flowM)}</div>${U.X17.flowFall(P.flowM)}${U.flowBand(P.flowM)}</section>
  <section><h2>선수금 잔액 구성 <span class="sm mut">${WK(L.unBal)}</span></h2><div class="g2"><div><h3>탑승 예정 월별</h3>
    ${tbl([{h:'탑승 월',a:'c'},{h:'금액',a:'r'},{h:'비중'}],fut.map(x=>[`<b>${ymL(x[0])}</b>`,W(x[1]),`<div class="mini"><i style="width:${Math.max(2,x[1]/fmax*100)}%"></i></div>`]),{cls:'plain'})}</div>
    <div><h3>탑승일 경과 미사용분</h3>${tbl([{h:'구분'},{h:'금액',a:'r'}],[[`${T('노쇼')} 후 미환불 · 미만료 금액`,W(L.nsAmt)],['└ 60일 이내 만료 예정',W(L.expSoon)],[`${T('탑승 자료')} 수신 대기 금액`,L.wAmt?`<a href="#/in">${W(L.wAmt)}</a>`:W(0)]],{cls:'plain'})}
      <p class="sm mut">노쇼 금액은 승객이 환불을 요청하거나 유효기간(발권일부터 1년)이 만료될 때까지 선수금으로 유지합니다. 만료 시 ${T('만료 항공권 수입')}으로 전환합니다.</p></div></div></section>
  <section><h2>월별 수익 인식</h2>${tbl([{h:'월',a:'c'},{h:'여객 수입',a:'r'},{h:'유류할증료',a:'r'},{h:'부가서비스',a:'r'},{h:'수수료 수입',a:'r'},{h:'만료 항공권',a:'r'},{h:'ADM 수입',a:'r'},{h:'마일리지(순)',a:'r'},{h:'화물 수입',a:'r'},{h:'합계',a:'r'}],rv)}
    <p class="sm mut">마일리지(순) = 마일리지 항공권 수입 − 탑승분 이연액(<a href="#/ac-mlg">마일리지 이연수익</a>). 화물 수입 = 화물 운임 + 할증료(<a href="#/st-cgo">화물 정산</a>). 여객 수입에는 탑승일 변경 시 징수한 운임 차액이 변경된 구간의 탑승일에 포함됩니다.</p>
    <p class="sm mut">여객 수입 · 유류할증료 · 부가서비스는 탑승일, 변경 · 환불 수수료는 처리일, 타사 구간 판매 수수료는 타사 구간 이용일, 만료 항공권은 만료일, ADM은 발행일에 인식합니다. 여객 수입에는 타사 발권 승객의 자사 구간 정산분이 포함됩니다.</p></section>
  <section><h2>${T('예수금')} — 세금 · 공항료</h2>${tbl([{h:'탑승 월',a:'c',cls:'nw'},{h:'탑승분 세금 · 공항료',a:'r'},{h:'납부일',a:'c',cls:'nw'},{h:'상태',a:'c'}],rem.map(r=>[`<b>${ymL(r.m)}</b>`,W(r.amt),dstr(r.day),`<span class="pill ${r.paid?'ok':'amb'}">${r.paid?'납부 완료':'납부 예정'}</span>`]),{cls:'plain'})}
    <p class="sm mut">예수금 잔액 ${W(-L.bal[AI[2200]])}. <button type="button" class="why" data-act="why" data-k="tax">산출 근거</button></p></section>`;};
})();
