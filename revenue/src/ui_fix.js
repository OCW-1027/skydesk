/* SkyDesk Revenue — 화면 ⑨(v0.7.1): 정정 · 결재
   원칙: 수신한 자료(예약 · 발권 시스템, BSP에서 넘어온 값)는 고치지 않는다. 잘못된 내용은 정정 요청으로 올려 사유와 증빙을 붙이고 결재를 받는다.
   결재가 완료되면 원래 값은 그대로 둔 채 정정 값을 겹쳐 판정하고, 화면에는 원래 값과 정정 값을 함께 보여 준다.
   요청은 심사 처리 권한이 있는 담당자, 결재는 수입관리 팀장. 요청자 본인은 결재할 수 없다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,dstr}=RV,AF=RV.AUTHF;
const {$,esc,N,md,segSel,A,P,ACT}=U;
P.fx={tab:'sub'};A.attTmp={};
const lv2=()=>U.me().unit==null&&U.lv('audit')>=2,canA=()=>lv2()&&!!U.APVF[U.me().role],canR=()=>lv2()&&!U.APVF[U.me().role];
const hq=()=>U.HQU.map(id=>U.USERS[id]).filter(u=>u.st==='on'&&U.permOf(u.role).audit===2),apvU=()=>hq().find(u=>U.APVF[u.role]),reqU=()=>hq().find(u=>!U.APVF[u.role]);
const sw=(u,what)=>u?`<div class="note demo"><b>다음 단계</b> ${esc(u.dept)} ${esc(u.title)} ${esc(u.nm)} — ${what}<br><button type="button" class="lnk" data-act="setMe" data-id="${u.id}" data-stay="1">이 사용자로 전환</button> <span class="sm mut">데모용 기능입니다. 실제 운영에서는 해당 사용자가 로그인해 처리합니다.</span></div>`:'';
const VP={1:'ok',2:'red',3:'red',4:'amb',5:'red',6:'blu'};
const sel=(nm,opts,cur)=>`<select name="${nm}">${opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;

/* 첨부 상자: 양식(시트) 안에서 쓰는 임시 목록 A.attTmp[key] */
const attRow=key=>(A.attTmp[key]||[]).map((a,ix)=>`<span class="attc">${a.type==='application/pdf'?'PDF':'그림'} · ${esc(a.nm)} <button type="button" class="lnk" data-act="attRm" data-key="${key}" data-ix="${ix}" aria-label="${esc(a.nm)} 삭제">삭제</button></span>`).join('')||'<span class="sm mut">첨부한 파일이 없습니다.</span>';
U.attBox=(key,need)=>`<div class="fld2 w"><span>증빙 첨부${need?'':' (선택)'}</span><div class="attb" id="attb-${key}">${attRow(key)}</div><div><label class="btn g up">파일 선택<input type="file" accept="image/*,application/pdf" data-attin="${key}"></label></div><small>그림(JPG · PNG) 또는 PDF 파일입니다. 이 브라우저에만 저장하며 서버로 전송하지 않습니다. 데모에서는 임의의 그림 파일을 사용하십시오.</small></div>`;
U.attChips=att=>(att||[]).map(a=>`<button type="button" class="attc" data-act="attView" data-id="${a.id}" data-nm="${esc(a.nm)}" data-type="${a.type}">${a.type==='application/pdf'?'PDF':'그림'} · <span data-noi18n>${esc(a.nm)}</span></button>`).join('');
document.addEventListener('change',async e=>{const t=e.target;if(!t||!t.dataset)return;
  if(t.name==='kind'&&t.form&&t.form.getAttribute('id')==='fxF'){const x=$('#fxTo');if(x)x.hidden=t.value!=='au';return;}
  if(!t.dataset.attin)return;const f=t.files&&t.files[0],k=t.dataset.attin;t.value='';if(!f)return;
  /* v0.11.5(GPT 19차 R19-01): 파일을 고른 양식의 첨부 목록을 기억하고, 저장이 끝났을 때 그 양식이 그대로일 때만 붙임(양식을 닫고 새로 열면 목록이 새로 만들어짐) */
  const lst=(A.attTmp[k]=A.attTmp[k]||[]),u0=A.S.me,g0=U.meGen;const a=await U.attAdd(f);if(!a)return;
  if(A.attTmp[k]!==lst||!t.isConnected||A.S.me!==u0||U.meGen!==g0){   /* v0.11.6: 다른 탭에서 사용자가 바뀌어도 붙이지 않음 · v0.11.8: 다른 탭 초기화도 같음, 붙이지 않은 파일은 저장소에서 지움 */U.att.del(a.id);U.toast('첨부 파일을 저장하는 동안 양식이 바뀌어 첨부하지 않았습니다. 다시 첨부하십시오.');return;}lst.push(a);const b=$('#attb-'+k);if(b)b.innerHTML=attRow(k);});
ACT.attRm=d=>{const l=A.attTmp[d.key];if(!l)return;l.splice(+d.ix,1);const b=$('#attb-'+d.key);if(b)b.innerHTML=attRow(d.key);};
ACT.attView=d=>U.attShow({id:d.id,nm:d.nm,type:d.type});

/* 정정 요청 */
ACT.fxNew=d=>{const D=A.D,i=+d.i;RV.audit(D);const v=D._av[i],k=RV.auOf(D,i),k0=D.au[i];if(!v)return;A.attTmp.fx=[];
  const regs=[];D.AUTH.forEach((a,j)=>{if(j&&!a.pend&&j!==k)regs.push([a.id,a.id+' '+a.nm]);});const exOk=v!==1&&v!==4&&v!==6,peers=RV.fixPeers(D,A.S,i);
  U.sheet(`<h2 id="sheetT">정정 요청</h2><p class="sm mut">수신한 자료는 수정하지 않습니다. 결재가 완료되면 원래 값은 유지하고 정정 값으로 판정합니다.</p>
  <form id="fxF" data-i="${i}" novalidate><div class="dsf">
    <div class="fld2 w ro tx"><span>항공권</span><div><output>${RV.docNo(D,i)} · ${esc(AG[D.ag[i]].nm)}</output></div></div>
    <div class="fld2 w ro tx"><span>수신 자료의 승인 번호 · 현재 판정</span><div><output>${k0?D.AUTH[k0].id:'없음'}${k!==k0?' → 정정 '+D.AUTH[k].id:''} · ${AF.AVN[v]}</output></div></div>
    <label class="fld2 w"><span>정정 내용</span><div>${sel('kind',[['au','번호 정정 — 다른 승인 번호로 판정']].concat(exOk?[['ex','예외 인정 — 사후 승인으로 인정']]:[]),'au')}</div><small>번호 정정: 판매처가 번호를 잘못 기재했거나 누락한 경우. 예외 인정: 조건에는 위반되나 영업이 사후에 승인한 경우.</small></label>
    <label class="fld2 w" id="fxTo"><span>적용할 승인 번호</span><div>${sel('to',regs,'')}</div></label>
    <label class="fld2 w"><span>사유</span><div><input name="why" maxlength="120" autocomplete="off" placeholder="예: 판매처가 번호를 잘못 기재 — 영업 확인"></div></label>
    ${peers.length?`<label class="fld2 w ck"><span>동일 예약의 항공권</span><div><input type="checkbox" name="grp" value="1" checked> <em>동일 예약의 위반 항공권 ${N(peers.length)}장에 일괄 적용</em></div><small>단체 1팀과 같이 동일 예약에서 동일 번호로 발권되어 동일 판정을 받은 항공권입니다. 1건의 정정으로 일괄 결재합니다.</small></label>`:''}
    ${U.attBox('fx',1)}</div>
    <p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">상신</button></div></form>`);};
document.addEventListener('submit',e=>{const f=e.target,fid=f.getAttribute('id');if(fid!=='fxF'&&fid!=='fxDF')return;e.preventDefault();const err=m=>{const p=f.querySelector('.ferr');p.textContent=m;p.hidden=false;},v=k=>(f.elements[k]?f.elements[k].value:'').trim();
  if(fid==='fxDF'){if(!canA()){U.toast('결재 권한이 없습니다.');return;}const why=v('why');if(!why)return err('사유를 입력해 주십시오.');const id=f.dataset.fid,rv=f.dataset.mode==='rev';U.sheetX();
    U.act(rv?`정정(${id})을 취소했습니다.`:`정정 요청(${id})을 반려했습니다.`,S=>{if(rv)RV.fixRevoke(A.D,S,id,S.me,why);else RV.fixDecide(A.D,S,id,S.me,0,why);});return;}
  if(!canR()){U.toast('정정 요청 권한이 없습니다.');return;}
  const x={i:+f.dataset.i,kind:v('kind'),to:v('to'),why:v('why'),att:(A.attTmp.fx||[]).slice(),grp:f.elements.grp&&f.elements.grp.checked?1:0},r=RV.fixSubmit(A.D,JSON.parse(JSON.stringify(A.S)),x,A.S.me);
  if(r.err)return err(r.err.map(k=>AF.FERR[k]).join(' '));
  U.sheetX();P.fx.tab='sub';let id='',n=1;U.act('정정 요청을 상신했습니다.',S=>{const z=RV.fixSubmit(A.D,S,x,S.me);id=z.fid;n=z.n;});A.attTmp.fx=[];U.toast(`정정 요청(${id})을 상신했습니다${n>1?`(항공권 ${N(n)}장)`:''}. 결재가 완료되면 판정에 반영합니다.`,true);});
ACT.fxApv=d=>{if(!canA())return;const q=A.S.fix.req[d.fid];if(!q)return;if(q.by===A.S.me){U.toast('요청자 본인은 결재할 수 없습니다.');return;}
  U.act(`정정(${d.fid})을 결재했습니다.`,S=>{RV.fixDecide(A.D,S,d.fid,S.me,1,'');});P.fx.tab='apv';U.render();const v=A.D._av[q.i];U.toast(`결재 완료 — 항공권 ${RV.docNo(A.D,q.i)}${q.more?` 외 ${N(q.more.length)}장`:''} 판정: ${AF.AVN[q.v0]} → ${AF.AVN[v]}`,true);};
const ask=(fid,mode)=>U.sheet(`<h2 id="sheetT">${mode==='rev'?'정정 취소':'정정 요청 반려'}</h2>${mode==='rev'?'<p class="sm mut">결재를 마친 정정의 적용을 해제합니다. 기록은 유지되며, 판정은 정정 전 상태로 복원됩니다.</p>':''}<form id="fxDF" data-fid="${esc(fid)}" data-mode="${mode}" novalidate><div class="dsf"><label class="fld2 w"><span>사유</span><div><input name="why" maxlength="80" autocomplete="off"></div></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">${mode==='rev'?'정정 취소':'반려'}</button></div></form>`);
ACT.fxRet=d=>ask(d.fid,'ret');ACT.fxRev=d=>ask(d.fid,'rev');
const none=()=>'none';
Object.assign(U.WR,{fxNew:()=>canR()?'':none(),fxApv:()=>canA()?'':none(),fxRet:()=>canA()?'':none(),fxRev:()=>canA()?'':none()});

/* 항공권 한 건의 정정 상태(다른 화면에서 사용): 결재 대기 · 적용 중 표시와 요청 단추 */
U.fxCell=i=>{const q=RV.fixList(A.D,A.S).filter(x=>RV.fixHas(x,i)),o=q.find(x=>x.st==='sub'),a=q.find(x=>x.st==='apv');
  return (a?` <a href="#/au-fix" data-act="go" data-to="au-fix" data-set="fx.tab=apv"><span class="pill blu">정정 ${a.fid}</span></a>`:'')+(o?` <a href="#/au-fix" data-act="go" data-to="au-fix" data-set="fx.tab=sub"><span class="pill amb">정정 결재 대기</span></a>`:` <button type="button" class="btn sm q" data-act="fxNew" data-i="${i}">정정 요청</button>`);};
/* 거래 상세에 넣는 승인 번호 판정 · 정정 내역 */
U.fxDoc=i=>{const D=A.D;RV.audit(D);const v=D._av[i];if(!v)return '';const k0=D.au[i],k=RV.auOf(D,i),q=RV.fixList(D,A.S).filter(x=>RV.fixHas(x,i));if(v===1&&!q.length&&!k0)return '';
  return `<section><h2>승인 번호 판정</h2><div class="kv"><span>수신 자료의 번호 <b>${k0?D.AUTH[k0].id:'없음'}</b></span>${k!==k0?`<span>정정 번호 <b>${D.AUTH[k].id}</b></span>`:''}<span>판정 <span class="pill ${VP[v]}">${AF.AVN[v]}</span></span></div>
    ${q.length?`<ul class="fxl">${q.map(x=>`<li><b>${x.fid}</b> ${AF.FXK[x.kind]}${x.kind==='au'?` ${x.from||'없음'} → ${x.to}`:''} <span class="pill ${x.st==='sub'?'amb':x.st==='apv'?'ok':''}">${x.st==='sub'?'결재 대기':x.st==='apv'?'결재 완료 · 적용':x.st==='ret'?'반려':'취소'}</span> <span class="sm mut"><span data-noi18n>${esc(x.why)}</span></span></li>`).join('')}</ul>`:''}
    <p class="sm mut">수신한 자료는 수정하지 않습니다. 번호에 오류가 있거나 사후 승인이 있으면 정정 요청으로 상신합니다. ${q.some(x=>x.st==='sub')?'':`<button type="button" class="btn sm q" data-act="fxNew" data-i="${i}">정정 요청</button>`} <a href="#/au-fix">정정 · 결재</a></p>
    ${lv2()&&!canR()&&!q.some(x=>x.st==='sub')?sw(reqU(),'정정 요청'):''}</section>`;};

/* 화면: 정정 · 결재 */
function vFix(){const D=A.D,S=A.S,Ap=canA(),me=U.me(),ls=RV.fixList(D,S),cnt={sub:0,apv:0,end:0},key=x=>x.st==='sub'?'sub':x.st==='apv'?'apv':'end';ls.forEach(x=>cnt[key(x)]++);RV.audit(D);
  if(!['sub','apv','end'].includes(P.fx.tab))P.fx.tab='sub';const list=ls.filter(x=>key(x)===P.fx.tab);
  const card=x=>{const i=x.i,by=U.uOf(x.by),ab=x.aby?U.uOf(x.aby):null,k0=D.au[i],v=D._av[i];
    return `<div class="card2 rq"><h3><b>${x.fid}</b> ${AF.FXK[x.kind]} <span class="pill ${x.st==='sub'?'amb':x.st==='apv'?'ok':x.st==='ret'?'red':''}">${x.st==='sub'?'결재 대기':x.st==='apv'?'결재 완료 · 적용 중':x.st==='ret'?'반려':'정정 취소'}</span></h3>
      <p class="sm mut">항공권 <a href="#/doc/${i}">${RV.docNo(D,i)}</a>${x.more?` 외 ${N(x.more.length)}장(동일 예약)`:''} · ${esc(AG[D.ag[i]].nm)} · 요청 ${esc(by.dept)} ${esc(by.nm)} ${md(x.day)}${x.ts?' '+U.tm(x.ts):''}${ab?` · 결재 ${esc(ab.title)} ${esc(ab.nm)} ${md(x.aday)}${x.ats?' '+U.tm(x.ats):''}`:''}</p>
      <div class="cmp2"><div><span>수신 자료(그대로 보존)</span><b>${k0?D.AUTH[k0].id:'승인 번호 미기재'}</b><em>${AF.AVN[x.v0]}</em></div><div class="${x.st==='apv'?'on':''}"><span>정정${x.st==='apv'?'(적용 중)':x.st==='sub'?'(결재 후 적용)':'(미적용)'}</span><b>${x.kind==='au'?x.to:'예외 인정'}</b><em>${x.kind==='ex'?(x.st==='apv'?'적발에서 제외':x.st==='sub'?'결재 후 적발에서 제외':'적용하지 않음'):x.st==='apv'?AF.AVN[v]:x.st==='sub'?'결재 후 재판정':'미적용'}</em></div></div>
      <p>사유: <span data-noi18n>${esc(x.why)}</span></p><p class="attl">증빙 ${U.attChips(x.att)}</p>${x.st==='ret'&&x.awhy?`<p class="sm">반려 사유: <span data-noi18n>${esc(x.awhy)}</span></p>`:''}${x.st==='can'?`<p class="sm">취소 사유: ${esc(x.cwhy||'')} <span class="mut">${md(x.cday)}${x.cts?' '+U.tm(x.cts):''}</span></p>`:''}
      ${x.st==='sub'&&Ap?`<div class="bar">${x.by===me.id?'<span class="sm mut">요청자 본인은 결재할 수 없습니다.</span>':`<button type="button" class="btn" data-act="fxApv" data-fid="${x.fid}">결재</button><button type="button" class="btn q" data-act="fxRet" data-fid="${x.fid}">반려</button>`}</div>`:''}
      ${x.st==='apv'&&Ap?`<div class="bar"><button type="button" class="btn q" data-act="fxRev" data-fid="${x.fid}">정정 취소</button></div>`:''}</div>`;};
  const hint=P.fx.tab==='sub'?(cnt.sub&&!Ap?sw(apvU(),'결재'):!cnt.sub&&!canR()&&lv2()?sw(reqU(),'정정 요청'):''):'';
  return `${U.sumBar([['결재 대기',N(cnt.sub)+'건',''],['결재 완료',N(cnt.apv)+'건','판정에 적용 중'],['반려 · 취소',N(cnt.end)+'건','']])}
    <div class="bar">${segSel('fx.tab',[['sub','결재 대기',cnt.sub],['apv','결재 완료',cnt.apv],['end','반려 · 취소',cnt.end]],P.fx.tab)}</div>${hint}
    ${list.length?list.map(card).join(''):`<p class="empty">${P.fx.tab==='sub'?'결재 대기 중인 정정 요청이 없습니다. 정정 요청은 「승인 번호 대조」의 항공권별 판정이나 거래 상세에서 상신합니다.':P.fx.tab==='apv'?'결재를 마친 정정이 없습니다.':'반려하거나 취소한 정정이 없습니다.'}</p>`}
    <section><h2>정정 원칙</h2><ol class="ol2"><li><b>수신 자료는 수정하지 않습니다.</b> 예약 · 발권 시스템과 BSP에서 수신한 값은 그대로 보존하고, 정정은 별도 기록으로 보존합니다.</li><li><b>사유와 증빙이 있어야 합니다.</b> 영업 확인서 · 승인 문서 등 근거 파일을 1개 이상 첨부합니다.</li><li><b>결재를 받아야 반영합니다.</b> 담당자가 요청하고 수입관리 팀장이 결재합니다. 요청자 본인은 결재할 수 없습니다.</li><li><b>원래 값과 정정 값을 함께 표시합니다.</b> 변경자 · 일시 · 사유가 기록되며, 정정을 취소하면 판정은 정정 전 상태로 복원됩니다.</li></ol>
      <p class="sm mut">정정 대상(현재 버전): 항공권의 승인 번호(다른 번호로 판정 · 예외 인정). 등록된 승인 번호의 조건을 변경할 때는 <a href="#/ru-auth">승인 번호</a>에서 「조건 변경」을 기안합니다. 금액 · 여정 등 다른 항목의 정정은 다음 단계에서 동일한 방식으로 확대합니다.</p></section>`;}
U.fxHint=()=>lv2()&&!canR()?sw(reqU(),'정정 요청'):'';
U.FIXV={vFix,canA,canR};
})();
