/* SkyDesk Revenue — 화면 ⑧(v0.7): 승인 번호 — 등록 · 기안/결재 · 항공권 자동 대조
   영업이 발행하는 승인 번호를 표준 양식 하나로 받는다. 화면에서 기안해 결재를 받거나(결재가 완료되면 등록 · 그룹웨어 전송 기록), 기존 발행분을 양식 파일로 한꺼번에 등록한다.
   등록된 조건으로 항공권을 자동 대조해 한 건마다 판정 하나(적합 · 조건 위반 · 승인 운임 미달 · 미등록 번호)로 보여 준다. 기안 · 등록은 「영업」, 결재는 「영업 팀장」 역할이 한다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{AG,AGT,CLS,ROUTES,CONT,CONTS,dstr}=RV,AF=RV.AUTHF;
const {$,esc,N,W,WK,md,tbl,segSel,A,P,ACT}=U;
P.an={tab:'all',code:'',only:0,rq:'sub'};
const apN=c=>RV.AP[c].nm,rtN=rt=>'인천 – '+apN(ROUTES[rt].b);
const canE=()=>U.me().unit==null&&U.lv('fare')>=2,canA=()=>canE()&&!!U.APVR[U.me().role];
/* v0.14.0 결재선: 2단계 기안은 단계별 결재 역할(영업 팀장 → 본부장)만 그 단계를 처리 */
const stepOf=r=>r.line&&r.line.n>1?(r.a1?1:0):-1,canStep=r=>{if(!canA())return false;const k=stepOf(r);return k<0?U.me().role!=='본부장':U.me().role===RV.AROLE[k];};
/* 상신 시점의 비용 부담 부서 한도 초과 여부(예산 대비와 같은 계산) */
const budOver=x=>{let c=x.cc;if(!c){const ai=AG.findIndex(a=>a.id===x.ag);if(ai<0)return 0;c=RV.ccOfAg(ai);}else{c=RV.ccParse(c);if(!c||c==='AG')return 0;}
  const B=RV.ccBudRep(A.D,A.S,A.L,A.D.M0),r=B.rows.find(q=>q.c===c),b=RV.ccBudOf(A.S,c,A.D.M0);return b.d&&r&&r.disc>=b.d?1:0;};
const stat=()=>{if(!A.anSt||A.anSt.v!==A.S.v||A.anSt.d!==A.D._aud){RV.audit(A.D);A.anSt=Object.assign(RV.authStat(A.D,A.S),{v:A.S.v,d:A.D._aud});}return A.anSt;};
const SRC={'':'기존 등록',file:'양식 등록',req:'결재 등록'};
/* 조건 요약(엔진 조건 a) */
const tgt=a=>(a.rt!=null?rtN(a.rt):a.conts?a.conts.map(c=>CONT[c]).join(' · '):'전 노선')+' / '+(a.ag!=null?AG[a.ag].nm:a.agt.length>=4?'전 판매처':a.agt.split('').map(t=>AGT[t]).join(' · '));
const fareT=a=>a.kk?'공시 운임의 '+Math.round(a.kk*100)+'%':a.k?'기준 운임의 '+Math.round(a.k*100)+'%':'무상';
const perT=a=>'<span class="nw">'+dstr(a.from)+' ~</span> <span class="nw">'+dstr(a.to)+'</span>'+(a.emb?' <span class="sm mut">성수기 제외</span>':'');
const ccT=a=>a.cc&&a.cc!=='AG'?RV.ccTag(a.cc):'판매처의 관리 부서';
const condLine=a=>`등급 ${a.cls.split('').join(' · ')} · ${tgt(a)} · <span data-tr>탑승 <span class="nw">${dstr(a.from)} ~</span> <span class="nw">${dstr(a.to)}</span></span>${a.emb?'(성수기 제외)':''} · ${fareT(a)}${a.max?' · 한도 '+N(a.max)+'장':''} · 비용 부담 ${ccT(a)}`;
const fname=()=>`Liberaura_Revenue_가상승인번호양식_${dstr(A.D.T)}.csv`;
const errT=B=>Object.keys(B.iss).map(k=>AF.AERR[k]+' '+N(B.iss[k].n)+'건(행 '+B.iss[k].rows.join(' · ')+')').join(' / ');

/* 양식 업로드: 읽어서 미리 보여 주고, 「등록」을 눌러야 반영 */
function take(text,name){if(!canE())return;A.anErr='';let B;
  try{B=RV.authParse(text,A.D,A.S);}catch(e){A.anUp=null;A.anErr=e.message==='NOCOL'?'승인 번호 · 예약 등급 · 탑승 기간 · 운임 기준에 해당하는 열을 찾지 못했습니다.':'열 이름 행을 찾지 못했습니다. 아래 표준 양식의 열 이름을 확인해 주십시오.';U.render();return;}
  A.anUp={B,name};U.render();U.toast(`양식을 읽었습니다 — ${N(B.meta.lines)}행 중 ${N(B.rows.length)}건을 등록할 수 있습니다.`);}
ACT.anGen=()=>{const x=RV.authExport(A.D),a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿',x.text],{type:'text/csv'}));a.download=fname();document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);U.toast(`가상 양식을 다운로드했습니다(${N(x.rows)}행).`);};
ACT.anGenUp=()=>take(RV.authExport(A.D).text,fname());
ACT.anDrop=()=>{A.anUp=null;A.anErr='';U.render();};
ACT.anReg=()=>{const X=A.anUp;if(!X||!X.B.rows.length)return;let n=0;const b0=stat().tot,st0=b0.pend,v0=b0.vio+b0.low;U.act(`승인 번호 ${N(X.B.rows.length)}건을 등록했습니다.`,S=>{n=RV.authRegFile(A.D,S,X.B.rows,S.me);});A.anUp=null;
  const t=stat().tot,nv=t.vio+t.low-v0;U.render();U.toast(`승인 번호 ${N(n)}건 등록 — 항공권 ${N(st0-t.pend)}건을 대조했습니다(위반 ${N(nv)}건).`,true);};
ACT.anUnreg=d=>{if(RV.authBusy(A.D,A.S,d.id)){U.toast('이 번호의 적발 건을 이미 처리하고 있어 등록을 취소할 수 없습니다.');return;}U.act(`승인 번호 ${d.id}의 등록을 취소했습니다.`,S=>{RV.authUnreg(A.D,S,d.id);});};
document.addEventListener('change',async e=>{const t=e.target;if(t.id!=='anFile')return;const f=t.files&&t.files[0];t.value='';if(!f||!canE())return;const buf=await f.arrayBuffer();let text;
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(x){text=new TextDecoder('euc-kr').decode(buf);}take(text,f.name);});

/* 기안 작성(화면 입력) — 양식 파일과 같은 틀 */
const sel=(nm,opts,cur)=>`<select name="${nm}">${opts.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(cur)?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
const form=rev=>{const T=A.D.T,r=rev?A.S.auth.rec[rev]:null,g=(k,d)=>r?r[k]:d;A.attTmp.an=[];U.sheet(`<h2 id="sheetT">${r?'승인 번호 조건 변경':'운임 기안'}</h2><p class="sm mut">${r?`등록된 ${rev}의 조건을 변경합니다. 근거가 되는 증빙을 첨부하여 상신하고, 영업 팀장이 결재하면 변경된 조건으로 다시 대조합니다. 이전 조건은 기안에 기록됩니다.`:'표준 양식의 항목을 그대로 입력합니다. 상신하면 번호를 부여하고, 영업 팀장이 결재하면 등록되어 심사에 적용됩니다.'}</p>
  <form id="anF" data-rev="${r?rev:''}" novalidate><div class="dsf">
    ${r?'':`<label class="fld2"><span>종류</span><div>${sel('ty',Object.keys(AF.ATY).map(k=>[k,AF.ATY[k]]),'GV')}</div></label>`}
    <label class="fld2"><span>명칭</span><div><input name="nm" maxlength="40" autocomplete="off" placeholder="예: 다낭 2월 단체" value="${esc(g('nm',''))}"></div></label>
    <label class="fld2"><span>예약 등급</span><div><input name="cls" maxlength="12" autocomplete="off" value="${r?r.cls.split('').join(' '):'G'}"></div><small>등급이 여러 개이면 띄어서 입력합니다. 등급: ${CLS.map(c=>c.c).join(' ')}</small></label>
    <label class="fld2"><span>지역</span><div>${r&&r.conts&&r.conts.length>1?`<input name="conts" value="${r.conts.map(c=>CONT[c]).join('/')}" autocomplete="off">`:sel('conts',[['','전체']].concat(CONTS.map(c=>[c,CONT[c]])),r&&r.conts?r.conts[0]:'')}</div></label>
    <label class="fld2"><span>노선</span><div>${sel('rt',[['','전체']].concat(ROUTES.map(q=>['ICN-'+q.b,'인천 – '+apN(q.b)])),r&&r.rt!=null?'ICN-'+ROUTES[r.rt].b:'')}</div></label>
    <label class="fld2"><span>판매처 유형</span><div>${r&&r.agt.length>1&&r.agt.length<4?`<input name="agt" value="${r.agt}" autocomplete="off">`:sel('agt',[['','전체'],['D','직판'],['B','BSP 여행사'],['G','총판(GSA)'],['A','제휴 판매사(API)']],r?(r.agt.length>=4?'':r.agt):'B')}</div></label>
    <label class="fld2 w"><span>판매처</span><div>${sel('ag',[['','유형 전체']].concat(AG.filter(a=>a.t!=='O'&&(a.t!=='D'||(r&&r.ag!=null&&AG[r.ag]===a))).map(a=>[a.id,a.nm])),r&&r.ag!=null?AG[r.ag].id:'')}</div><small>특정 판매처에만 허용할 때 선택합니다.</small></label>
    <label class="fld2"><span>탑승 시작일</span><div><input type="date" name="from" value="${dstr(g('from',T))}"></div></label>
    <label class="fld2"><span>탑승 종료일</span><div><input type="date" name="to" value="${dstr(g('to',T+90))}"></div></label>
    <label class="fld2"><span>운임 기준</span><div>${sel('fb',Object.keys(AF.AFB).map(k=>[k,AF.AFB[k]]),g('fb','P'))}</div><small>기준 운임 = 노선별 일반석 기준 금액</small></label>
    <label class="fld2"><span>운임율</span><div><input type="number" name="pct" min="1" max="100" value="${g('pct',80)||''}" inputmode="numeric"><em>%</em></div></label>
    <label class="fld2"><span>발권 한도</span><div><input type="number" name="max" min="1" inputmode="numeric" placeholder="없음" value="${g('max',0)||''}"><em>장</em></div></label>
    <label class="fld2"><span>성수기 사용</span><div>${sel('emb',[['N','허용'],['Y','제외']],g('emb',0)?'Y':'N')}</div></label>
    <label class="fld2 w"><span>비용 부담 부서</span><div>${sel('cc',[['','판매처의 관리 부서']].concat(RV.CC.filter(q=>q.t!=='H').map(q=>[q.c,q.c+' '+q.nm])),r&&r.cc&&r.cc!=='AG'?r.cc:'')}</div><small>할인 · 무상 제공 금액을 부담하는 부서입니다. 부서별 집계에 사용합니다.</small><small id="anBud" class="anBud" aria-live="polite"></small></label>
    <label class="fld2 w"><span>${r?'변경 사유':'기안 사유'}</span><div><input name="why" maxlength="120" autocomplete="off" placeholder="${r?'예: 단체 인원 증가로 한도 증량':'예: 2월 다낭 단체 시리즈 계약'}"></div></label>
    ${r?'':`<label class="fld2 w"><span>승인 번호</span><div><input name="code" maxlength="16" autocomplete="off" placeholder="미입력 시 자동 부여"></div><small>판매처에 안내한 번호가 있으면 그 번호를 입력합니다. 형식: 종류 머리글자-식별 번호(예: GV-2612-201)</small></label>`}
    ${U.attBox('an',r?1:0)}</div>
    <p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">상신</button></div></form>`);};
/* v0.13.0 — 기안 단계 한도 경고: 비용 부담 부서(미선택이면 판매처의 관리 부서)의 이번 달 할인 · 무상 한도 사용 현황을 기안 화면에 보여 준다. 결재를 막지 않는 안내 */
const budNote=f=>{const o=f&&f.querySelector('#anBud');if(!o)return;const v=k=>f.elements[k]?f.elements[k].value:'';let c=v('cc'),how='';
  if(!c){const ai=AG.findIndex(a=>a.id===v('ag'));if(ai<0){o.innerHTML='<span class="mut">판매처를 선택하거나 부서를 지정하면 그 부서의 이번 달 할인 · 무상 한도 사용 현황을 표시합니다.</span>';return;}c=RV.ccOfAg(ai);how=' (판매처의 관리 부서)';}
  if(!A.anBud||A.anBud.v!==A.S.v){const B=RV.ccBudRep(A.D,A.S,A.L,A.D.M0),by={};B.rows.forEach(r=>by[r.c]=r);A.anBud={v:A.S.v,by};}
  const b=RV.ccBudOf(A.S,c,A.D.M0),r=A.anBud.by[c]||{disc:0},u=Math.round(r.disc||0),nm=esc(RV.ccTag(c))+how;
  if(!b.d){o.innerHTML=`<span class="pill">한도 미설정</span> ${nm} — 이번 달 할인 · 무상 사용액 ${W(u)}`;return;}
  const rt=u/b.d,pl=rt>=1?'<span class="pill red">한도 초과</span>':rt>=.8?'<span class="pill amb">주의</span>':'<span class="pill ok">정상</span>';
  o.innerHTML=`${pl} ${nm} — 이번 달 할인 · 무상 한도 ${W(b.d)} 중 ${W(u)} 사용(${(rt*100).toFixed(1)}%)${rt>=1?'. 결재자에게 한도 초과 사유를 함께 설명해 주십시오.':rt>=.8?'. 한도에 근접했습니다.':''} <a href="#/rp-cc">부서별 집계</a>`;};
document.addEventListener('change',e=>{const t=e.target,f=t&&t.form;if(f&&f.id==='anF'&&(t.name==='cc'||t.name==='ag'))budNote(f);});
U.syncHooks.push(()=>{A.anBud=null;const f=$('#anF');if(f)budNote(f);});
ACT.anNew=()=>{form('');budNote($('#anF'));};ACT.anEdit=d=>{if(A.S.auth.rec[d.id]){form(d.id);budNote($('#anF'));}};
document.addEventListener('submit',e=>{const f=e.target,fid=f.getAttribute('id');if(fid!=='anF'&&fid!=='anRF')return;e.preventDefault();const err=m=>{const p=f.querySelector('.ferr');p.textContent=m;p.hidden=false;},v=k=>(f.elements[k]?f.elements[k].value:'').trim();
  if(fid==='anRF'){const q0=RV.authReqs(A.D,A.S).find(x=>x.rid===f.dataset.rid);if(!q0||!canStep(q0)){U.toast('결재 권한이 없습니다.');return;}const why=v('why');if(!why)return err('반려 사유를 입력해 주십시오.');const rid=f.dataset.rid;U.sheetX();U.act(`승인 번호 기안(${rid})을 반려했습니다.`,S=>{RV.authDecide(A.D,S,rid,S.me,0,why);});return;}
  if(!canE()){U.toast('처리 권한이 없습니다.');return;}
  const x={};for(const k of ['ty','nm','cls','conts','rt','agt','ag','from','to','fb','pct','max','emb','cc'])x[k]=v(k);x.id=v('code');const me=U.me(),rev=f.dataset.rev||'';x.dept=me.dept;x.by=me.nm;x.day=dstr(A.D.T);x.att=(A.attTmp.an||[]).slice();if(rev){x.rev=rev;x.ty=A.S.auth.rec[rev]?A.S.auth.rec[rev].ty:'';}
  if(!v('why'))return err(rev?'변경 사유를 입력해 주십시오.':'기안 사유를 입력해 주십시오.');
  const ov=budOver(x),S0=JSON.parse(JSON.stringify(A.S)),r=RV.authSubmit(A.D,S0,x,A.S.me,v('why'),{over:ov});
  if(r.err)return err('입력 내용을 확인해 주십시오 — '+r.err.map(k=>AF.AERR[k]).join(' · ')+'.');
  U.sheetX();P.an.rq='sub';U.act(`승인 번호 ${r.id} ${rev?'조건 변경':'기안'}을 상신했습니다.${r.line===2?' 결재선: 영업 팀장 → 본부장':''}`,S=>{RV.authSubmit(A.D,S,x,S.me,v('why'),{over:ov});});A.attTmp.an=[];if(rev)U.go('ru-areq');});
ACT.anApv=d=>{const q=RV.authReqs(A.D,A.S).find(x=>x.rid===d.rid);if(!q||!canStep(q))return;
  if(!q.rev&&RV.authRegd(A.D,A.S,q.rec.id)){U.toast(`승인 번호 「${q.rec.id}」는 이미 등록되어 있어 결재할 수 없습니다. 반려 후 번호를 변경해 다시 기안하도록 안내해 주십시오.`);return;}   /* v0.20.9(R47-04) · v0.20.10(R48-04): 1단계 결재 전에도 */
  if(stepOf(q)===0){if(q.by===A.S.me){U.toast('기안자 본인은 결재할 수 없습니다.');return;}U.act(`승인 번호(${q.rec.id})를 1단계 결재했습니다. 본부장 결재 대기로 전환합니다.`,S=>{RV.authDecide(A.D,S,d.rid,S.me,1,'');});return;}if(q.by===A.S.me){U.toast('기안자 본인은 결재할 수 없습니다.');return;}{const c=q.rec.cc;if(c&&c!=='AG'&&RV.ccParse(c)!==c){U.toast(`비용 부담 부서 ${c}${RV.ccNm(c)?' '+RV.ccNm(c):''}의 사용이 중지되어 결재할 수 없습니다. 반려 후 부서를 변경하여 다시 상신하도록 안내해 주십시오.`);return;}}const p0=stat().tot.pend;
  U.act(`승인 번호(${q.rec.id})를 결재했습니다.`,S=>{RV.authDecide(A.D,S,d.rid,S.me,1,'');});const n=p0-stat().tot.pend;P.an.rq='apv';U.render();U.toast(`결재 완료 — ${q.rec.id} 등록${n?`, 항공권 ${N(n)}건 대조`:''} · 그룹웨어 전송`,true);};
ACT.anRet=d=>U.sheet(`<h2 id="sheetT">기안 반려</h2><form id="anRF" data-rid="${esc(d.rid)}" novalidate><div class="dsf"><label class="fld2 w"><span>반려 사유</span><div><input name="why" maxlength="80" autocomplete="off"></div></label></div><p class="ferr" role="alert" hidden></p><div class="bar act"><button type="submit" class="btn">반려</button></div></form>`);
ACT.anPick=d=>{P.an.code=P.an.code===d.id?'':d.id;P.an.only=0;P.gn=60;U.render();const e=$('#anD');if(e&&P.an.code)e.scrollIntoView({block:'start'});};
Object.assign(U.WR,{anGenUp:'fare',anReg:'fare',anUnreg:'fare',anNew:'fare',anEdit:'fare',anApv:()=>canA()?'':'none',anRet:()=>canA()?'':'none'});

/* 화면 1: 승인 번호(기준 정보) — 등록 현황 · 미등록 번호 · 양식 업로드 */
function vReg(){const D=A.D,S=A.S,E=canE(),st=stat(),X=A.anUp,rq=RV.authReqs(D,S),sub=rq.filter(r=>r.st==='sub'),subId=new Set(sub.map(r=>r.rec.id));
  const reg=[],pend=[];D.AUTH.forEach((a,k)=>{if(!k)return;(a.pend?pend:reg).push([a,k]);});const pn=pend.reduce((s,x)=>s+st.st[x[1]].n,0);
  const top=U.sumBar([['등록된 번호',N(reg.length)+'건','기존 '+N(reg.filter(x=>!x[0].src).length)+' · 양식 '+N(reg.filter(x=>x[0].src==='file').length)+' · 결재 '+N(reg.filter(x=>x[0].src==='req').length)],['미등록 번호',N(pend.length)+'건',pend.length?'항공권 '+N(pn)+'건 판정 대기':'없음'],['결재 대기',N(sub.length)+'건',sub.length?'<a href="#/ru-areq">운임 기안 · 결재</a>':'']]);
  const pd=pend.length?`<section><h2>미등록 번호 <span class="sm mut">항공권에 기재되어 있으나 조건이 등록되지 않은 번호</span></h2>
    <p class="note warn"><b>판정 대기</b> 아래 번호로 발권된 항공권 ${N(pn)}건은 조건을 대조하지 못하고 있습니다. 양식을 업로드하거나 기안을 결재하면 바로 대조합니다.</p>
    ${tbl([{h:'승인 번호',cls:'nw'},{h:'발권',a:'r'},{h:'운임 합계',a:'r'},{h:'주요 판매처'},{h:'상태',a:'c'}],pend.map(([a,k])=>{let ag=-1;for(let i=0;i<D.n&&ag<0;i++)if(D.au[i]===k)ag=D.ag[i];
      return [{raw:`<td class="hd nw" data-l="승인 번호"><b>${a.id}</b></td>`},N(st.st[k].n)+'장',W(st.st[k].f),ag>=0?esc(AG[ag].nm):'—',subId.has(a.id)?'<a href="#/ru-areq"><span class="pill blu">결재 대기</span></a>':'<span class="pill amb">미등록</span>'];}))}</section>`:'';
  const up=`<section><h2>양식 업로드 <span class="sm mut">발행한 번호의 일괄 등록</span></h2>
    <p>영업이 발행한 승인 번호를 표준 양식(1행 1건)으로 업로드하면 조건을 읽어 등록합니다. 파일은 이 브라우저 안에서만 읽으며 서버로 전송하지 않습니다.</p>
    <div class="bar"><button type="button" class="btn g" data-act="anGen">가상 양식 다운로드</button>${E?`<button type="button" class="btn" data-act="anGenUp">가상 양식 업로드</button><label class="btn g" for="anFile">파일 선택</label><input type="file" id="anFile" accept=".csv,.CSV,text/csv" class="vh">`:''}</div>
    ${A.anErr?`<p class="ferr" role="alert">${A.anErr}</p>`:''}
    ${X?`<div class="card2"><h3><span data-noi18n>${esc(X.name)}</span> <span class="sm mut">읽은 행 ${N(X.B.meta.lines)} · 등록 가능 ${N(X.B.rows.length)} · 오류 ${N(X.B.meta.skip)}</span></h3>
      ${X.B.meta.skip?`<p class="note warn"><b>등록 제외 행 ${N(X.B.meta.skip)}건</b> ${errT(X.B)}</p>`:''}
      ${tbl([{h:'승인 번호',cls:'nw'},{h:'종류',a:'c',cls:'nw'},{h:'명칭'},{h:'조건'},{h:'발권된 항공권',a:'r',cls:'nw'}],X.B.rows.map(r=>{const a=RV.toAuth(r),k=D.AUTH.findIndex(q=>q&&q.id===r.id);return [{raw:`<td class="hd nw" data-l="승인 번호"><b>${r.id}</b></td>`},AF.ATY[r.ty],esc(r.nm),{raw:`<td class="full" data-l="조건">${condLine(a)}</td>`},k>0?N(st.st[k].n)+'장':'—'];}),{empty:'등록할 수 있는 행이 없습니다.'})}
      <div class="bar">${X.B.rows.length?`<button type="button" class="btn" data-act="anReg">${N(X.B.rows.length)}건 등록</button>`:''}<button type="button" class="btn q" data-act="anDrop">취소</button></div></div>`:''}</section>`;
  const list=`<section><h2>등록된 승인 번호 <span class="sm mut">${N(reg.length)}건</span></h2>
    ${tbl([{h:'승인 번호',cls:'nw'},{h:'종류',a:'c',cls:'nw'},{h:'명칭'},{h:'등급',a:'c',cls:'nw'},{h:'적용 대상'},{h:'탑승 기간',a:'c'},{h:'운임',a:'c'},{h:'한도',a:'r',cls:'nw'},{h:'비용 부담 부서'},{h:'등록',a:'c'}],reg.map(([a,k])=>[{raw:`<td class="hd nw" data-l="승인 번호"><a href="#/au-auth" data-act="go" data-to="au-auth" data-set="an.code=${a.id}"><b>${a.id}</b></a></td>`},AF.ATY[a.ty||a.id.slice(0,2)]||'—',esc(a.nm),a.cls.split('').join(' · '),tgt(a),perT(a),fareT(a),a.max?N(a.max)+'장':'—',a.cc&&a.cc!=='AG'?RV.ccTag(a.cc):'<span class="mut">판매처의 관리 부서</span>',
      `<span class="pill ${a.src?'blu':''}">${SRC[a.src||'']}</span>${a.reg?' <span class="sm mut">'+md(a.reg)+'</span>':''}${a.rec&&a.rec.ver>1?` <span class="pill">조건 변경 ${a.rec.ver-1}회</span>`:''}${a.src&&E?` <button type="button" class="btn sm q" data-act="anEdit" data-id="${a.id}">조건 변경</button> <button type="button" class="btn sm q" data-act="anUnreg" data-id="${a.id}">등록 취소</button>`:''}`]))}
    <p class="sm mut">번호를 선택하면 그 번호로 발권된 항공권의 판정을 조회합니다. 「기준 운임」은 노선별 일반석 기준 금액이며 <a href="#/ru-route">기준 정보 › 노선 · 운임</a>에서 확인합니다.</p></section>`;
  const form=`<section><h2>표준 양식 <span class="sm mut">열 이름 1행 · 19개 열 — 화면 기안과 같은 항목</span></h2>
    ${tbl([{h:'열 이름',w:'28%'},{h:'내용'},{h:'필수',a:'c',w:'12%'}],[['승인 번호','종류 머리글자(GV 단체 · PR 프로모션 · CP 상용 계약 · ST 우대 · 무상)-식별 번호. 항공권에 기재하는 번호와 같아야 합니다',1],['종류','단체 · 프로모션 · 상용 계약 · 우대 · 무상',1],['명칭','번호 식별용 명칭',0],['예약 등급','허용 등급(여러 개는 띄어 씀). 무상은 X 등급만',1],['지역 · 노선','허용 지역(아시아 · 대양주 · 미주 · 유럽) 또는 노선(ICN-KIX). 미입력 시 전체',0],
      ['판매처 유형 · 판매처 코드','직판 · BSP 여행사 · 총판 · 제휴 판매사, 또는 특정 판매처 코드. 미입력 시 전체',0],['탑승 시작일 · 종료일','이 기간에 탑승하는 항공권에만 허용',1],['운임 기준 · 운임율(%)','공시 운임 또는 기준 운임의 적용 가능한 최저 비율. 무상은 운임율 없음',1],['발권 한도','이 번호로 발권할 수 있는 최대 매수. 미입력 시 제한 없음',0],['성수기 제외','Y이면 성수기 탑승에 사용할 수 없음',0],['비용 부담 부서','할인 · 무상 제공 금액을 부담하는 부서(부서 코드 또는 이름). 미입력 시 그 항공권 판매처의 관리 부서',0],['발행 부서 · 발행자 · 발행일 · 비고','기록용',0]]
      .map(r=>[`<b>${r[0]}</b>`,r[1],r[2]?'<span class="pill amb">필수</span>':'<span class="pill">선택</span>']),{cls:'plain'})}
    <p class="sm mut">번호의 건수와 관계없이 심사는 이 항목만을 기준으로 항공권과 대조합니다. 항목에 없는 조건(예: 최소 인원, 사전 발권 기한)은 현재 버전에서 대조하지 않습니다.</p></section>`;
  return top+pd+up+list+form;}

/* 화면 2: 승인 번호 기안 · 결재 */
function vReq(){const D=A.D,S=A.S,E=canE(),Ap=canA(),me=U.me(),rq=RV.authReqs(D,S),cnt={sub:0,apv:0,ret:0};rq.forEach(r=>cnt[r.st]++);if(!cnt[P.an.rq]&&P.an.rq!=='sub')P.an.rq='sub';
  const list=rq.filter(r=>r.st===P.an.rq),nx=rq.find(r=>r.st==='sub'),need=nx&&stepOf(nx)===1?'본부장':'영업 팀장',apv=U.HQU.map(id=>U.USERS[id]).find(u=>u.st==='on'&&u.role===need&&U.permOf(u.role).fare===2);
  const hint=cnt.sub&&nx&&!canStep(nx)&&apv?`<div class="note demo"><b>다음 단계</b> ${esc(apv.dept)} ${esc(apv.title)} ${esc(apv.nm)} — 결재<br><button type="button" class="lnk" data-act="setMe" data-id="${apv.id}" data-stay="1">이 사용자로 전환</button> <span class="sm mut">데모용 기능입니다. 실제 운영에서는 해당 사용자가 로그인해 처리합니다.</span></div>`:'';
  const card=r=>{const a=RV.toAuth(r.rec),k=D.AUTH.findIndex(q=>q&&q.id===r.rec.id),n=k>0?stat().st[k].n:0,by=U.uOf(r.by),ab=r.aby?U.uOf(r.aby):null;
    return `<div class="card2 rq"><h3><b>${r.rec.id}</b> ${esc(r.rec.nm)} ${r.rev?'<span class="pill blu">조건 변경</span> ':''}<span class="pill ${r.st==='sub'?'amb':r.st==='apv'?'ok':'red'}">${r.st==='sub'?'결재 대기'+(D.T-r.day>0?' '+(D.T-r.day)+'일':''):r.st==='apv'?'결재 완료':'반려'}</span></h3>
      <p class="sm mut">문서 번호 ${r.rid} · 기안 ${esc(by.dept)} ${esc(by.nm)} ${md(r.day)}${r.a1?` · 1단계 결재 ${esc(U.uOf(r.a1.u).title)} ${esc(U.uOf(r.a1.u).nm)} ${md(r.a1.day)}`:''}${ab?` · ${r.line?'2단계 ':''}결재 ${esc(ab.title)} ${esc(ab.nm)} ${md(r.aday)}`:''}</p>
      ${r.line&&r.line.n>1?`<p class="sm"><span class="pill blu">결재선 2단계</span> 영업 팀장 → 본부장 — ${r.line.why.map(esc).join(' · ')}${r.st==='sub'?` <b>(${r.a1?'본부장':'영업 팀장'} 결재 차례)</b>`:''}</p>`:''}
      ${r.rev&&r.old?`<p class="sm mut">변경 전: ${condLine(RV.toAuth(r.old))}</p><p><b>변경 후</b>: ${condLine(a)}</p>`:`<p>${AF.ATY[r.rec.ty]} · ${condLine(a)}</p>`}${r.why?`<p class="sm">${r.rev?'변경':'기안'} 사유: ${esc(r.why)}</p>`:''}${r.att&&r.att.length?`<p class="attl">증빙 ${U.attChips(r.att)}</p>`:''}${r.st==='ret'&&r.awhy?`<p class="sm">반려 사유: ${esc(r.awhy)}</p>`:''}
      ${n&&r.st!=='apv'&&!r.rev?`<p class="note warn"><b>결재 전 발권</b> 이 번호로 이미 항공권 ${N(n)}장이 발권되었습니다. 결재가 완료되어야 조건을 대조합니다.</p>`:''}
      ${r.st==='apv'?`<p class="sm"><span class="pill ok">등록</span> 심사에 적용 중${n?` — 항공권 ${N(n)}장 대조 <a href="#/au-auth" data-act="go" data-to="au-auth" data-set="an.code=${r.rec.id}">판정 보기</a>`:''}${r.gw?` · <span class="pill blu">그룹웨어 전송</span> 문서 ${r.gw.no} <span class="mut">(데모: 전송 기록만 저장합니다)</span>`:''}</p>`:''}
      ${r.st==='sub'&&canStep(r)?`<div class="bar">${r.by===me.id||(r.a1&&r.a1.u===me.id)?'<span class="sm mut">기안자 본인은 결재할 수 없습니다.</span>':`<button type="button" class="btn" data-act="anApv" data-rid="${r.rid}">결재</button><button type="button" class="btn q" data-act="anRet" data-rid="${r.rid}">반려</button>`}</div>`:''}</div>`;};
  return `${U.sumBar([['결재 대기',N(cnt.sub)+'건',''],['결재 완료',N(cnt.apv)+'건','등록 · 그룹웨어 전송'],['반려',N(cnt.ret)+'건','']])}
    <div class="bar">${segSel('an.rq',[['sub','결재 대기',cnt.sub],['apv','결재 완료',cnt.apv],['ret','반려',cnt.ret]],P.an.rq)}<span class="sp"></span>${E?'<button type="button" class="btn" data-act="anNew">기안 작성</button>':''}</div>
    ${P.an.rq==='sub'?hint:''}${list.length?list.map(card).join(''):`<p class="empty">${P.an.rq==='sub'?'결재 대기 중인 기안이 없습니다.':P.an.rq==='apv'?'결재를 마친 기안이 없습니다.':'반려한 기안이 없습니다.'}</p>`}
    <section><h2>처리 순서</h2><ol class="ol2"><li><b>기안</b> 영업 담당이 표준 양식의 항목을 입력해 상신합니다. 번호는 상신할 때 부여합니다.</li><li><b>결재</b> 영업 팀장이 결재하거나 반려합니다. 무상 · 할인율 50% 이상이거나 비용 부담 부서의 이번 달 할인 · 무상 한도를 넘은 기안은 영업 팀장 결재 뒤 본부장이 추가로 결재합니다(2단계). 기안자 본인은 결재할 수 없습니다.</li><li><b>등록 · 적용</b> 결재가 완료되면 번호가 등록되고, 그 번호로 발권된 항공권을 바로 대조합니다.</li><li><b>그룹웨어 전송</b> 결재를 마친 문서를 그룹웨어 문서함으로 전송합니다. 이 데모는 전송 기록만 저장합니다.</li></ol></section>`;}

/* 화면 3: 승인 번호 대조(심사) — 번호별 사용 현황과 항공권별 판정 */
const VP={1:'ok',2:'red',3:'red',4:'amb',6:'blu'};
function vUse(){const D=A.D,S=A.S,st=stat(),t=st.tot,rows=[];D.AUTH.forEach((a,k)=>{if(k)rows.push([a,k,st.st[k]]);});
  const nv=x=>x[2].vio+x[2].low,tabs=[['all','전체',rows.length],['vio','위반',rows.filter(x=>nv(x)).length],['pend','미등록',rows.filter(x=>x[0].pend).length]];if(!tabs.some(x=>x[0]===P.an.tab))P.an.tab='all';
  const list=rows.filter(x=>P.an.tab==='vio'?nv(x):P.an.tab==='pend'?x[0].pend:true).sort((x,y)=>(y[0].pend?1:0)-(x[0].pend?1:0)||nv(y)-nv(x)||y[2].n-x[2].n);
  if(P.an.code&&!rows.some(x=>x[0].id===P.an.code))P.an.code='';
  const top=U.sumBar([['승인 번호 사용',N(t.n)+'건',N(rows.length)+'개 번호'],['적합',N(t.ok)+'건',''],['조건 위반',N(t.vio)+'건',t.exc+t.excN?'예외 인정 '+N(t.exc+t.excN)+'건 제외':''],['승인 운임 미달',N(t.low)+'건',''],['미등록 번호',N(t.pend)+'건',t.pend?'판정 대기':''],['번호 미기재 할인 · 무상',N(t.none)+'건','']]);
  const warn=t.pend?`<p class="note warn"><b>판정 대기</b> 미등록 번호 ${N(t.pendC)}개로 발권된 항공권 ${N(t.pend)}건은 대조하지 못했습니다. <a href="#/ru-auth">승인 번호 등록</a></p>`:'';
  const tb=tbl([{h:'승인 번호',cls:'nw'},{h:'명칭'},{h:'발권 / 한도',a:'r'},{h:'운임 합계',a:'r'},{h:'적합',a:'r'},{h:'위반',a:'r'},{h:'상태',a:'c'}],list.map(([a,k,s])=>({cls:a.id===P.an.code?'sel':'',c:[
    {raw:`<td class="hd nw" data-l="승인 번호"><button type="button" class="lnk" data-act="anPick" data-id="${a.id}" aria-expanded="${a.id===P.an.code}"><b>${a.id}</b></button></td>`},a.pend?'<span class="mut">조건 미등록</span>':esc(a.nm),N(s.n)+(a.max?' / '+N(a.max):'')+'장',W(s.f),a.pend?'—':N(s.ok),a.pend?'—':nv([a,k,s])?`<b class="neg">${N(nv([a,k,s]))}</b>`:'0',
    a.pend?'<span class="pill amb">미등록</span>':nv([a,k,s])?'<span class="pill red">위반</span>':s.n?'<span class="pill ok">적합</span>':'<span class="pill">미발권</span>']})),{empty:'해당하는 번호가 없습니다.'});
  let det='';if(P.an.code){const k=D.AUTH.findIndex(q=>q&&q.id===P.an.code),a=D.AUTH[k],av=D._av,fm=new Map();for(const f of RV.audit(D))if(f.rule==='auth'||f.rule==='fare'||f.rule==='foc')fm.set(f.i,f);
    const ix=[];for(let i=0;i<D.n;i++)if(av[i]&&RV.auOf(D,i)===k&&!RV.held(D,S,i)&&(!P.an.only||av[i]===2||av[i]===3))ix.push(i);ix.sort((x,y)=>(av[y]>1?1:0)-(av[x]>1?1:0)||D.iss[y]-D.iss[x]||y-x);
    A.gridCsv=[`Liberaura_Revenue_승인번호대조_${a.id}.csv`,[['항공권번호','판매처','발권일','탑승일','등급','운임','판정','사유']].concat(ix.map(i=>{let f=0;for(let q=0;q<D.nc[i];q++)f+=D.ff[q][i];const g=fm.get(i);return [RV.docNo(D,i),AG[D.ag[i]].nm,dstr(D.iss[i]),dstr(D.od[0][i]||D.dd[0][i]),CLS[D.ci[i]].c,f,AF.AVN[av[i]],g?g.note:''];}))];
    det=`<section id="anD"><h2>${a.id} 항공권별 판정 <span class="sm mut">${a.pend?'조건 미등록':esc(a.nm)}</span></h2>
      ${a.pend?'<p class="note warn"><b>미등록</b> 이 번호의 조건이 등록되지 않아 판정하지 못했습니다. <a href="#/ru-auth">승인 번호 등록</a></p>':`<p class="note">${condLine(a)}</p>`}
      <div class="bar">${a.pend?'':segSel('an.only',[[0,'전체',st.st[k].n],[1,'위반만',st.st[k].vio+st.st[k].low]],P.an.only)}<span class="sp"></span>${ix.length?'<button type="button" class="btn g" data-act="gridCsv">CSV</button>':''}</div>
      ${tbl([{h:'항공권 번호',cls:'nw'},{h:'판매처'},{h:'발권일',a:'c',cls:'nw'},{h:'탑승일',a:'c',cls:'nw'},{h:'등급',a:'c'},{h:'운임',a:'r'},{h:'판정'}],ix.slice(0,P.gn).map(i=>{let f=0;for(let q=0;q<D.nc[i];q++)f+=D.ff[q][i];const g=fm.get(i),v=av[i];
        return {go:'doc/'+i,c:[{raw:`<td class="hd nw" data-l="항공권 번호"><a href="#/doc/${i}">${RV.docNo(D,i)}</a></td>`},esc(AG[D.ag[i]].nm),md(D.iss[i]),md(D.od[0][i]||D.dd[0][i]),CLS[D.ci[i]].c,W(f),`<span class="pill ${VP[v]}">${AF.AVN[v]}</span>${g&&(v===2||v===3)?' <span class="sm">'+[v===2?esc(g.note.replace(/ 조건$/,'')):'',g.amt?'차액 '+W(g.amt):''].filter(Boolean).join(' · ')+'</span>':''}${v===2||v===3||v===6||D.au[i]!==k?U.fxCell(i):''}`]};}),{empty:'해당하는 항공권이 없습니다.'})}${U.more(ix.length)}
      ${a.pend?'':'<p class="sm mut">위반 건의 ADM 발행 · 내부 시정은 <a href="#/au-new">심사 적발</a>에서 처리합니다. 판매처가 번호를 잘못 기재했거나 영업의 사후 승인이 있으면 「정정 요청」으로 상신합니다 — 수신한 자료는 수정하지 않고, 결재를 받은 정정만 판정에 반영합니다. <a href="#/au-fix">정정 · 결재</a></p>'+U.fxHint()}</section>`;}
  return top+warn+`<div class="bar">${segSel('an.tab',tabs,P.an.tab)}</div>${tb}
    <p class="sm mut">번호를 선택하면 아래에 그 번호로 발권된 항공권의 판정이 표시됩니다. 판정 기준: 등록된 조건(등급 · 지역/노선 · 판매처 · 탑승 기간 · 성수기 · 한도)과 승인 운임. 「번호 미기재 할인 · 무상」은 승인 번호가 없는데 공시 운임보다 낮거나 무상으로 발권한 건이며 <a href="#/au-new">심사 적발</a>에 있습니다.</p>${det}`;}
U.AUTHV={vReg,vReq,vUse,stat,canE,canA};
})();
