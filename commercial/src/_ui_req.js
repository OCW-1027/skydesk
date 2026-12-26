/* ══════════ 업무 · 요청(3.46.0) — 하려는 일을 선택하면 필요한 칸만, 결재선은 규칙이 자동으로 ══════════
   기안문 · 품의서 · 시행문 같은 서식 문서(본문 편집기 · 내역 표 · 합계)와 기존 신청서(휴가 · 지출 …)를 한 화면에서 씀.
   보안 등급 · 보존 연한 · 수신 부서 · 관련 문서 · 첨부 · 임시 저장 · 나의 결재선 · 결재란이 찍힌 인쇄(브라우저의 PDF 저장 포함).
   드롭다운 없이 단추 · 칩만. 서식 본문은 정해진 덩어리(문단 · 제목 · 목록 · 표 · 구분선, 굵게 · 기울임 · 밑줄)로만 저장 — 붙여 넣은 글의 서식 · 그림은 버림 */
const RQ={forms:null,favs:[],tmps:[],form:'',q:'',st:null,seq:0};
const RQSEC={line:'결재선 한정',open:'부서 공개',conf:'대외비'},RQKEEP={1:'1년',3:'3년',5:'5년',10:'10년',0:'영구'};
const rqForm=()=>(RQ.forms||[]).find(f=>f.id===RQ.form),rqSpec=()=>(rqForm()||{}).spec||{fields:[]};
async function rqOpen(){if(!GS.on){$('rqMain').innerHTML=`<div class="wksec"><div class="wkempty">기안하려면 Garrula 계정으로 로그인하십시오.<br><br><button class="btn pri" data-rq="login">Garrula 로그인</button></div></div>`;return;}
  const [f,t]=await Promise.all([gApi('GET','gw/forms'),gApi('GET','gw/tmp')]);if(!f.ok){$('rqMain').innerHTML=`<div class="wksec"><div class="wkempty">${esc(f.err||'양식을 불러오지 못했습니다.')}</div></div>`;return;}
  RQ.forms=f.forms||[];RQ.favs=f.favs||[];RQ.file=f.file||{max:1500000,n:10,ext:[]};RQ.tmps=t.ok?t.rows||[]:[];
  if(RQ.pend){const P=RQ.pend;RQ.pend=null;if(RQ.forms.some(x=>x.id===P.form)){rqStart(P.form,{ttl:P.ttl,data:P.data});if(RQ.st){RQ.st.hrmv=P.hrmv;RQ.st.mtm=P.mtm;}if(RQ.st&&P.files&&P.files.length)rqUpload(P.files);return;}   /* 3.128.2: 영업 보고서 → 표 CSV 첨부 */noticeMsg(P.miss||'「인사 발령 품의」 양식이 없거나 숨겨져 있습니다. 양식 관리에서 확인해 주세요.',1);}   /* 3.62.0 인사 관리 → 발령 품의 */
  if(RQ.redo){const d=RQ.redo;RQ.redo=null;if(RQ.forms.some(x=>x.id===d.form)){rqStart(d.form,{ttl:d.ttl,data:{body:d.body,doc:d.doc||null,prev:d.id,sec:d.sec,keep:d.keep}});return;}}
  if(RQ.go){const g=RQ.go;RQ.go=null;if(g.tmp){const x=RQ.tmps.find(y=>y.id===g.tmp);if(x){rqStart(x.form,x);return;}}if(g.form&&RQ.forms.some(x=>x.id===g.form)){rqStart(g.form);return;}if(g.pick){RQ.st=null;rqPick();return;}}   // 그룹웨어 홈 · 결재 화면에서 바로 쓰기 · 이어 쓰기
  if(RQ.st&&rqForm())rqDraw();else rqPick();}
/* 반려 · 회수된 서식 문서를 고쳐서 재기안 → 이 화면에서(본문 · 표를 그대로 채움) */
function rqRedo(d){msgDlgX();RQ.redo=d;RQ.st=null;go('rq');}
/* ── 1. 고르기 ── */
function rqPick(){RQ.st=null;RQ.form='';const q=RQ.q.trim(),F=RQ.forms.filter(f=>!q||f.nm.includes(q)||(f.spec.cat||'').includes(q)),cats=[...new Set(F.map(f=>f.spec.cat||'기타'))].sort((a,b)=>{const O=['일반','지출','출장','근태','인사','총무','영업','운항 · 안전'],i=x=>{const n=O.indexOf(x);return n<0?99:n;};return i(a)-i(b);}),card=f=>`<button class="rqcard" data-rq="pick" data-id="${esc(f.id)}"><b>${esc(f.nm)}</b><small>${esc(rqDesc(f.spec))}</small></button>`;
  const fav=F.filter(f=>RQ.favs.includes(f.id));
  $('rqMain').innerHTML=`<div class="rqpick"><h3>양식 선택</h3><input class="rqq" id="rqQ" placeholder="양식 검색(예: 품의, 휴가, 출장)" value="${esc(RQ.q)}" aria-label="양식 검색">
    ${RQ.tmps.length?`<section class="wksec"><h3>임시 보관 문서 <span class="wkn">${RQ.tmps.length}</span></h3>${RQ.tmps.map(x=>{const f=RQ.forms.find(y=>y.id===x.form);return wkRow('',esc(x.ttl||'(제목 없음)'),`${esc(f?f.nm:'삭제된 양식')} · ${wkAgo(x.u)}`,`${f?`<button class="btn pri" data-rq="tmp" data-id="${esc(x.id)}">불러오기</button>`:''}<button class="btn" data-rq="tmpDel" data-id="${esc(x.id)}">삭제</button>`);}).join('')}</section>`:''}
    ${fav.length?`<h4>즐겨찾기</h4><div class="rqcards">${fav.map(card).join('')}</div>`:''}
    ${cats.map(c=>`<h4>${esc(c)}</h4><div class="rqcards">${F.filter(f=>(f.spec.cat||'기타')===c).map(card).join('')}</div>`).join('')||'<p class="msg">검색된 양식이 없습니다.</p>'}</div>`;
  const qi=$('rqQ');qi.addEventListener('input',()=>{RQ.q=qi.value;const p=qi.selectionStart;rqPick();const n=$('rqQ');n.focus();n.setSelectionRange(p,p);});}
const rqDesc=s=>{const F=s.fields||[];if(s.tpl==='gian')return '수신 · 본문 · 붙임 — 내부 결재';if(s.tpl==='pum')return '품의 사유 · 내역 · 금액별 전결';if(s.tpl==='sihang')return '대외 발송 공문';return F.slice(0,3).map(f=>f.label).join(' · ')+(F.length>3?' …':'');};
/* ── 2. 쓰기 ── */
function rqStart(id,from){const f=RQ.forms.find(x=>x.id===id);if(!f)return;RQ.form=id;const s=f.spec,d=from&&from.data||{};
  RQ.st={ttl:from?from.ttl||'':'',vals:Object.assign({},d.body||{}),sec:d.sec||s.sec||'line',keep:d.keep!=null?d.keep:(s.keep!=null?s.keep:5),recv:d.recv||(Array.isArray(s.recvDef)?s.recvDef.filter(x=>(GS.depts||[]).some(y=>y.nm===x)&&x!==(GS.me||{}).dept):[]),recvU:d.recvU||(s.noRecv?[]:(s.recvUDef||[]).filter(x=>x!==(GS.me||{}).id&&apvU(x))),ccD:d.ccD||(Array.isArray(s.ccDef)?s.ccDef.filter(x=>(GS.depts||[]).some(y=>y.nm===x)&&x!==(GS.me||{}).dept):[]),ccU:d.ccU||(s.noRecv?[]:(s.ccUDef||[]).filter(x=>x!==(GS.me||{}).id&&apvU(x))),rel:d.rel||[],files:d.files||[],line:d.line||rqLineDef(s),lineNm:d.lineNm||(!d.line&&rqLineDef(s)?'양식 기본 결재선':''),tmp:from&&from.id||'',auto:null,jeon:0,tm:0,prev:d.prev||'',doc:d.doc||null};if(s.noRecv){RQ.st.recv=[];RQ.st.recvU=[];RQ.st.ccD=[];RQ.st.ccU=[];}   /* W526-01: 수신 · 참조 지정을 끈 양식은 기본값 · 임시 문서 값도 비움 */
  if(d.mtm)RQ.st.mtm=d.mtm;if(d.hrmv)RQ.st.hrmv=d.hrmv;   /* W528-07: 임시 보관 · 이어 쓰기에도 발령 연결 유지 */
  (s.fields||[]).forEach(fd=>{if(fd.type==='table'&&!Array.isArray(RQ.st.vals[fd.k]))RQ.st.vals[fd.k]=(RQ.st.vals[fd.k]&&RQ.st.vals[fd.k].rows)||[{}];});rqDraw();rqLine();}
function rqDraw(){const f=rqForm(),s=f.spec,S=RQ.st,fav=RQ.favs.includes(f.id);
  const fld=fd=>{const lb=`<span class="rqlb">${esc(fd.label)}${fd.req?' <i class="apreq">필수</i>':''}</span>`,v=S.vals[fd.k]==null?'':S.vals[fd.k],a=`data-k="${esc(fd.k)}"`;
    if(fd.type==='rich')return `<div class="rqfld rqw rqx">${lb}${sedHtml(fd.k,v&&v.b?v:null,fd.label,{tpl:s.tpl||'',b0:s.body0&&(s.fields||[]).filter(x=>x.type==='rich')[0]===fd?s.body0:null})}</div>`;
    if(fd.type==='table'){const R=S.vals[fd.k]||[{}];return `<div class="rqfld rqw rqx">${lb}<table class="rqtbl" ${a}><tr>${fd.cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}<th></th></tr>${R.map((r,i)=>`<tr>${fd.cols.map(c=>`<td><input data-r="${i}" data-c="${esc(c.k)}" value="${esc(c.type==='num'?apvNumFmt(r[c.k]==null?'':r[c.k]):r[c.k]||'')}"${c.type==='num'?' inputmode="decimal" class="apnum"':''} aria-label="${esc(c.label)} ${i+1}"></td>`).join('')}<td><button class="mgsm" data-rx="${i}" aria-label="행 삭제">✕</button></td></tr>`).join('')}<tr class="rqsum">${fd.cols.map((c,j)=>`<td>${c.sum?`<b data-sum="${esc(c.k)}">${rqSum(R,c.k)}</b>`:j===0?'합계':''}</td>`).join('')}<td></td></tr></table><button class="btn sm" data-addrow="${esc(fd.k)}">＋ 행 추가</button></div>`;}
    if(fd.type==='sel')return `<div class="rqfld">${lb}<div class="wkchips" ${a}>${fd.opts.map(o=>`<button class="wkpick" data-sel="${esc(o)}" aria-pressed="${o===v}">${esc(o)}</button>`).join('')}</div></div>`;
    if(fd.type==='area')return `<label class="rqfld rqw">${lb}<textarea ${a} rows="3" maxlength="2000">${esc(v)}</textarea></label>`;
    if(fd.type==='date')return `<label class="rqfld">${lb}<input type="date" ${a} value="${esc(v)}"></label>`;
    if(fd.type==='num')return `<label class="rqfld">${lb}<input ${a} inputmode="decimal" maxlength="24" class="apnum" value="${esc(apvNumFmt(v))}"></label>`;
    return `<label class="rqfld rqw">${lb}<input ${a} maxlength="200" value="${esc(v)}"></label>`;};
  const chips=(k,O,cur)=>`<div class="wkchips" data-opt="${k}">${(k==='keep'?['1','3','5','10','0']:Object.keys(O)).map(x=>`<button class="wkpick" data-v="${esc(x)}" aria-pressed="${String(x)===String(cur)}">${esc(O[x])}</button>`).join('')}</div>`;
  const deps=(GS.depts||[]).map(d=>d.nm).filter(n=>n!==(GS.me||{}).dept);
  const me=GS.me||{},td=new Date(),day=`${td.getFullYear()}. ${td.getMonth()+1}. ${td.getDate()}.`;
  $('rqMain').innerHTML=`<div class="rqbox rqdoc"><div class="rqhd"><button class="btn" data-rq="back">← 양식 선택</button><h3>${esc(f.nm)}</h3><button class="btn sm" data-rq="fav" aria-pressed="${fav}">${fav?'★ 즐겨찾기':'☆ 즐겨찾기'}</button></div>
    ${S.prev?'<p class="msg">반려 · 회수된 문서를 수정하여 재기안합니다.</p>':''}
    <div class="rqgrid"><article class="rqpaper" aria-label="문서">
      <div class="rqph"><div class="rqpt">${esc(RQTPL[s.tpl]||f.nm)}</div><div class="rqstamp" id="rqStamp" aria-label="결재란"></div></div>
      <table class="rqinfo"><tr><th>문서 번호</th><td class="msg">상신 시 자동 부여</td><th>기안일</th><td>${day}</td></tr><tr><th>기안 부서</th><td>${esc(me.dept||'')}</td><th>기안자</th><td>${esc(me.nm||'')}${me.ttl?' '+esc(me.ttl):''}</td></tr><tr><th>보존 연한</th><td id="rqIK">${esc(RQKEEP[S.keep]||'')}</td><th>보안 등급</th><td id="rqIS">${esc(RQSEC[S.sec]||'')}</td></tr></table>
      <label class="rqfld rqw rqtt"><span class="rqlb">제목 <i class="apreq">필수</i></span><input id="rqT" maxlength="80" value="${esc(S.ttl)}" placeholder="문서 제목"></label>
      <div class="rqflds">${(s.fields||[]).map(fld).join('')}${(s.fields||[]).some(x=>x.type==='rich')?'':`<div class="rqfld rqw rqx"><span class="rqlb">본문</span>${sedHtml('__doc',S.doc&&S.doc.b&&S.doc.b.length?S.doc:null,'본문',{tpl:f.id,b0:s.body0||null})}</div>`}</div></article>
    <aside class="rqside">
    <section class="wksec rqpad"><h4>결재선</h4><div id="rqL"></div></section>
    <section class="wksec rqpad"><h4>문서 정보</h4><div class="rqfld rqw"><span class="rqlb">보안 등급</span>${chips('sec',RQSEC,S.sec)}<small class="msg">결재선 한정 = 기안자 · 결재선 · 회람 · 수신 부서만 열람 · 부서 공개 = 결재 완료 후 소속 부서원도 열람 · 대외비 = 회람 불가, 대장에서 제목 비공개</small></div>
      <div class="rqfld rqw"><span class="rqlb">보존 연한</span>${chips('keep',RQKEEP,S.keep)}</div>
      ${s.noRecv?'':rqRecvHtml(deps)}</section>
    <section class="wksec rqpad"><h4>관련 근거 · 첨부</h4><div class="rqfld rqw"><span class="rqlb">관련 문서</span><div class="rqrel">${S.rel.map(x=>`<span class="appl">${esc(x.no)} ${esc(x.ttl)}<button data-relx="${esc(x.id)}" aria-label="삭제">✕</button></span>`).join('')}<button class="btn sm" data-rq="rel">＋ 관련 문서 추가</button></div></div>
      ${s.files===0?'':`<div class="rqfld rqw"><span class="rqlb">첨부 <small class="msg">최대 ${RQ.file.n}개 · 파일당 ${(RQ.file.max/1e6).toFixed(1)}MB</small></span><div class="rqrel">${S.files.map(x=>`<span class="appl">📎 ${esc(x.nm)} <small>${Math.max(1,Math.round(x.size/1024))} KB</small><button data-filex="${esc(x.id)}" aria-label="삭제">✕</button></span>`).join('')}<label class="btn sm rqup">＋ 파일 첨부<input type="file" id="rqFile" multiple hidden></label></div></div>`}</section>
    <div class="rqfoot"><span class="msg" id="rqM"></span><button class="btn" data-rq="save">임시 보관</button><button class="btn" data-rq="print">미리보기 · 인쇄</button><button class="btn pri" data-rq="go">상신</button></div></aside></div></div>`;
  rqLineDraw();rqLv();if(s.link==='flex'){if(CK.d)rqFx();else ckLoad(0).then(rqFx);rqFx();}}
/* 3.166.0 휴가 신청: 선택한 기간이 며칠로 세어지는지 — 셈은 서버(wk/lvdays) */
const rqLvOn=()=>{const f=rqForm(),s=rqSpec();return !!f&&GS.on&&(f.id==='f_leave'||s.link==='leave')&&['kind','from','to'].every(k=>(s.fields||[]).some(x=>x.k===k));};
function rqLv(){if(!rqLvOn())return;const F=document.querySelector('#rqMain .rqflds');if(!F)return;let el=$('rqLv');if(!el){el=document.createElement('p');el.id='rqLv';el.className='msg rqw rqlv';el.setAttribute('role','status');const to=F.querySelector('[data-k="to"]');(to?to.closest('.rqfld'):F.lastElementChild).after(el);}
  const g=k=>(F.querySelector(`input[data-k="${k}"]`)||{}).value||'',kd=(F.querySelector('[data-k="kind"] [aria-pressed="true"]')||{dataset:{}}).dataset.sel||'',a=g('from'),b=g('to'),n=RQ.lvN=(RQ.lvN||0)+1;el.classList.remove('apwarn');
  if(!kd||![a,b].every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x))){el.textContent='';return;}if(b<a){el.classList.add('apwarn');el.textContent=tL('종료일이 시작일보다 빠릅니다.','The end date is before the start date.');return;}
  clearTimeout(RQ.lvT);RQ.lvT=setTimeout(async()=>{const [r,l]=await Promise.all([gApi('GET',`wk/lvdays?from=${a}&to=${b}&kind=${gE(kd)}`),gApi('GET','wk/leave')]);if(n!==RQ.lvN||!$('rqLv'))return;const e2=$('rqLv');if(!r.ok){e2.textContent='';return;}const ann=/연차|반차/.test(kd);
    if(ann&&!r.days){e2.classList.add('apwarn');e2.textContent=tL('선택한 기간이 모두 쉬는 날입니다.','Every day in this period is a day off.');return;}
    const D=[];if(r.off.length){const pb=r.off.filter(x=>!['토요일','일요일'].includes(x.nm)),wn=r.off.length-pb.length;if(wn)D.push(tL(`주말 ${wn}일`,`${wn} weekend day${wn>1?'s':''}`));pb.forEach(x=>D.push(`${+x.d.slice(5,7)}/${+x.d.slice(8)} ${holNm(x.nm)}`));}
    const left=ann&&l.ok&&!l.none&&a>=l.from&&b<l.to?   /* 지금 연차 연도 안의 휴가만 — 다음 연도나 경계를 걸친 휴가는 남는 일수를 말하지 않음 */
      Math.round((l.left-r.days)*100)/100:null;
    e2.innerHTML=`<b>${tL(`${r.days}일 사용`,`Uses ${r.days} day${r.days===1?'':'s'}`)}</b>${D.length?` · ${esc(tL('제외: '+D.join(', '),'Excluded: '+D.join(', ')))}`:''}${left!=null?` · ${tL(`승인되면 남는 연차 ${left}일`,`${left} days left if approved`)}`:''}`;if(left!=null&&left<0)e2.classList.add('apwarn');},250);}
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&['from','to'].includes(t.dataset.k)&&t.closest('#pRq'))rqLv();});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&['from','to'].includes(t.dataset.k)&&t.closest('#pRq'))rqLv();});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pRq [data-k="kind"] [data-sel]');if(b)setTimeout(rqLv,0);});
const rqSum=(R,k)=>{let q=0n;for(const r of R){const v=String(r[k]==null?'':r[k]).replace(/,/g,'').trim();if(/^\d{1,14}(\.\d{1,4})?$/.test(v)){const [a,b='']=v.split('.');q+=BigInt(a)*10000n+BigInt((b+'0000').slice(0,4));}}const a=q/10000n,b=(q%10000n).toString().padStart(4,'0').replace(/0+$/,'');return apvNumFmt(b?a+'.'+b:String(a));};
/* 서식 본문: 편집기 → 정해진 덩어리 */
const rqBlocks=ed=>sedBlocks(ed);   // 3.46.0: 문서 편집기(_ui_editor.js)가 읽음 — HTML · 텍스트 보기에서 고친 것도 함께
function rqVals(){const S=RQ.st,o={};(rqSpec().fields||[]).forEach(fd=>{const el=document.querySelector(`#rqMain [data-k="${CSS.escape(fd.k)}"]`);if(!el)return;
  if(fd.type==='rich')o[fd.k]=rqBlocks(el);else if(fd.type==='table')o[fd.k]=(S.vals[fd.k]||[]).filter(r=>Object.values(r).some(v=>String(v||'').trim()));else if(fd.type==='sel')o[fd.k]=S.vals[fd.k]||'';else o[fd.k]=el.value;});return o;}
function rqKeep(){const S=RQ.st;if(!S||!document.querySelector('#rqMain #rqT'))return;S.ttl=$('rqT').value;const v=rqVals();(rqSpec().fields||[]).forEach(fd=>{if(fd.type!=='table')S.vals[fd.k]=v[fd.k];});const de=document.querySelector('#rqMain [data-k="__doc"]');if(de)S.doc=sedBlocks(de);}   // 판 17: 양식 공통 본문
/* 결재선: 자동(금액이 바뀌면 다시) · 나의 결재선 적용 */
async function rqLine(){const S=RQ.st;if(!S)return;const k=++RQ.seq,r=await gApi('POST','apv/line',{form:RQ.form,body:rqVals()});if(k!==RQ.seq||RQ.st!==S)return;S.auto=r.ok?r.steps||[]:[];S.jeon=r.ok?r.jeon:0;S.self=r.ok?r.self||0:0;if(!RQ.lines){const L=await gApi('GET','gw/lines');RQ.lines=L.ok?L.rows||[]:[];}rqLineDraw();}
/* 종이 위 결재란(쓰는 중 미리보기): 기안 + 결재 · 합의 자리. 직책이 있으면 직책, 없으면 결재/합의 */
function rqStampDraw(L){const el=$('rqStamp');if(!el)return;const me=GS.me||{},seats=[{h:'기안',nm:me.nm||''}];(L||[]).filter(s=>s.kind!=='ref').forEach(s=>s.uids.forEach(id=>{const p=apvU(id)||{};seats.push({h:p.ttl||APKIND[s.kind],nm:p.nm||'',agr:s.kind==='agr'});}));
  el.innerHTML=L?`<table><tr>${seats.map(x=>`<th${x.agr?' class="agr"':''}>${esc(x.h)}</th>`).join('')}</tr><tr>${seats.map((x,i)=>`<td>${i?'':'<i class="rqsg">'}${esc(x.nm)}${i?'':'</i>'}</td>`).join('')}</tr></table>`:'';}
function rqLineDraw(){const box=$('rqL'),S=RQ.st;if(!box||!S)return;const L=S.self?S.auto:S.line||S.auto,edit=!!rqSpec().edit&&!S.self;rqStampDraw(L);
  if(S.self){box.innerHTML=`<p class="msg apself"><b>본인 전결</b> — 결재 없이 상신하면 바로 완료됩니다(사내 전결 규정).${L&&L.length?` 참조: ${L.flatMap(s=>s.uids).map(id=>wkWho(id)).join(', ')}`:''}</p>`;return;}
  if(!L){box.innerHTML='<p class="msg">결재선 지정 중…</p>';return;}
  box.innerHTML=(L.length?`<ol class="rqline">${L.map((s,i)=>`<li><b>${i+1}</b><span class="rqk">${APKIND[s.kind]}</span>${s.uids.map(id=>`<span class="appl">${wkWho(id)}</span>`).join('')}${s.uids.length>1&&s.kind!=='ref'?`<small class="msg">${s.rule==='any'?'1인 처리':'전원 처리'}</small>`:''}</li>`).join('')}</ol>`:'<p class="msg apwarn">조직도에 부서장이 지정되지 않아 결재선을 자동 지정할 수 없습니다.</p>')
    +`<p class="msg">${S.line&&S.lineNm==='직접 지정'?'결재선을 직접 지정하였습니다.':S.line?`나의 결재선 「${esc(S.lineNm)}」 적용`:S.jeon?'전결: 금액 기준에 따라 결재 단계가 조정되었습니다.':'조직도와 전결 규정에 따라 자동 지정되었습니다.'}</p>`
    +(edit?`<div class="wkchips"><button class="wkpick" data-ln="" aria-pressed="${!S.line}">자동 지정</button>${(RQ.lines||[]).map(x=>`<button class="wkpick" data-ln="${esc(x.id)}" aria-pressed="${S.lineNm===x.nm&&!!S.line}">${esc(x.nm)}</button>`).join('')}<button class="btn sm pri" data-rq="lineEd">결재선 지정</button><button class="btn sm" data-rq="lineSave">나의 결재선으로 저장</button></div>`:'<p class="msg">이 양식은 결재선이 고정되어 있습니다.</p>');}
/* 관련 문서 고르기: 내가 볼 수 있는 끝난 문서(내가 올린 것 · 내가 결재한 것) */
async function rqRelDlg(){const [a,b]=await Promise.all([gApi('GET','apv/docs?box=mine'),gApi('GET','apv/docs?box=done')]),M=new Map();[...(a.docs||[]),...(b.docs||[])].filter(d=>d.st==='done').forEach(d=>M.set(d.id,d));const S=RQ.st,L=[...M.values()].sort((x,y)=>y.u-x.u).slice(0,60);
  msgDlg('관련 문서 추가',L.length?`<p class="msg">본인이 기안 · 결재한 완료 문서만 추가할 수 있습니다(최대 10건).</p><div class="wkchips rqrelpick">${L.map(d=>`<button class="wkpick" data-id="${esc(d.id)}" data-no="${esc(d.no)}" data-t="${esc(d.ttl)}" aria-pressed="${S.rel.some(x=>x.id===d.id)}">${esc(d.no)} · ${esc(d.ttl)}</button>`).join('')}</div><div class="mgdf"><button class="btn pri" id="rqRelOk">추가</button></div>`:'<p class="msg">추가할 수 있는 완료 문서가 없습니다.</p>',el=>{
    el.querySelectorAll('.rqrelpick .wkpick').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))));
    const ok=el.querySelector('#rqRelOk');if(ok)ok.addEventListener('click',()=>{rqKeep();S.rel=[...el.querySelectorAll('.rqrelpick .wkpick[aria-pressed="true"]')].slice(0,10).map(b=>({id:b.dataset.id,no:b.dataset.no,ttl:b.dataset.t}));msgDlgX();rqDraw();});});}
async function rqUpload(files){const S=RQ.st,m=$('rqM');for(const f of files){if(S.files.length>=RQ.file.n){m.textContent=`첨부 파일은 최대 ${RQ.file.n}개까지 등록할 수 있습니다.`;break;}if(f.size>RQ.file.max){m.textContent=`「${f.name}」은(는) 허용 용량을 초과합니다.`;continue;}
  m.textContent=i18nMsgL(`「${f.name}」 업로드 중…`);const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gwUpB64(f,b64);
  if(!r.ok){m.textContent=r.err||`「${f.name}」을(를) 업로드하지 못했습니다.`;continue;}rqKeep();S.files.push({id:r.id,nm:r.nm,size:r.size});m.textContent='';}rqDraw();}
function rqData(){rqKeep();const S=RQ.st;return {hrmv:S.hrmv||'',mtm:S.mtm||'',body:rqVals(),doc:S.doc||null,sec:S.sec,keep:S.keep,recv:S.recv,recvU:S.recvU,ccD:S.ccD,ccU:S.ccU,rel:S.rel,files:S.files,line:S.line,lineNm:S.lineNm,prev:S.prev};}
async function rqSave(){const S=RQ.st,d=rqData(),r=await gApi('POST','gw/tmp',{id:S.tmp||undefined,form:RQ.form,ttl:S.ttl,data:d});if(!r.ok){$('rqM').textContent=r.err||'임시 보관하지 못했습니다.';return;}S.tmp=r.id;RQ.tmps=[{id:r.id,form:RQ.form,ttl:S.ttl,data:d,u:Date.now()}].concat(RQ.tmps.filter(x=>x.id!==r.id));noticeMsg('임시 보관되었습니다.');$('rqM').textContent='임시 보관 '+wkT(Date.now()).slice(10);}
async function rqGo(){const S=RQ.st,d=rqData(),m=$('rqM'),b=document.querySelector('#rqMain [data-rq="go"]');if(!S.ttl.trim()){m.textContent='제목을 입력하십시오.';$('rqT').focus();return;}
  b.disabled=true;const r=await gApi('POST','apv/docs',{reqId:S.reqId||=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('_'),form:RQ.form,ttl:S.ttl,body:d.body,doc:d.doc,sec:S.sec,keep:+S.keep,recv:S.recv,recvU:S.recvU,ccD:S.ccD,ccU:S.ccU,hrmv:S.hrmv||undefined,rel:S.rel.map(x=>x.id),files:S.files.map(x=>x.id),tmp:S.tmp,line:S.line,prev:S.prev});b.disabled=false;
  if(!r.ok){m.textContent=r.err||'상신하지 못했습니다.';return;}noticeMsg(`상신되었습니다 — ${r.no}`);if(S.mtm)gApi('POST',`mt/meet/${gE(S.mtm)}/apv`,{doc:r.id});RQ.st=null;RQ.tmps=RQ.tmps.filter(x=>x.id!==S.tmp);rqPick();apvAfter();}
/* 이벤트 */
document.addEventListener('click',async e=>{const root=e.target.closest('#pRq');if(!root)return;const b=e.target.closest('button');if(!b)return;const S=RQ.st,act=b.dataset.rq;
  if(act==='login'){go('msg');return;}if(act==='pick'){rqStart(b.dataset.id);return;}if(act==='back'){if(S&&!await ask('작성 중인 내용은 임시 보관하지 않으면 삭제됩니다. 양식 선택 화면으로 이동하시겠습니까?'))return;rqPick();return;}
  if(act==='tmp'){const x=RQ.tmps.find(y=>y.id===b.dataset.id);if(x)rqStart(x.form,x);return;}
  if(act==='tmpDel'){if(!await ask('임시 보관 문서를 삭제하시겠습니까?'))return;const r=await gApi('POST',`gw/tmp/${gE(b.dataset.id)}/del`);if(r.ok){RQ.tmps=RQ.tmps.filter(x=>x.id!==b.dataset.id);rqPick();}return;}
  if(!S)return;
  if(act==='fav'){const on=!RQ.favs.includes(RQ.form),r=await gApi('POST','gw/favs',{form:RQ.form,on:on?1:0});if(r.ok){RQ.favs=on?RQ.favs.concat(RQ.form):RQ.favs.filter(x=>x!==RQ.form);rqKeep();rqDraw();}return;}
  if(act==='pickU'){rqPickU(b.dataset.v);return;}if(act==='ux'){rqKeep();const [k,id]=b.dataset.v.split('|');S[k]=S[k].filter(x=>x!==id);rqDraw();return;}
  if(act==='rel'){rqRelDlg();return;}if(act==='save'){rqSave();return;}if(act==='go'){rqGo();return;}if(act==='print'){const d=rqData();wkPrint(rqPreviewDoc(d));return;}
  if(act==='lineEd'){apvLineDlg(S.line||S.auto||[],st=>{S.line=st;S.lineNm='직접 지정';rqLineDraw();});return;}
  if(act==='lineSave'){const L=S.line||S.auto;if(!L||!L.length)return;wkMemoDlg('나의 결재선 저장','현재 결재선에 이름을 지정하여 저장합니다. 다음 기안부터 바로 선택할 수 있습니다.','이름','저장',1,async v=>{const r=await gApi('POST','gw/lines',{nm:v,steps:L});if(!r.ok){noticeMsg(r.err||'저장하지 못했습니다.',1);return;}msgDlgX();RQ.lines=null;noticeMsg('나의 결재선이 저장되었습니다.');rqLine();});return;}
  if(b.dataset.ln!=null){const x=(RQ.lines||[]).find(y=>y.id===b.dataset.ln);S.line=x?x.steps:null;S.lineNm=x?x.nm:'';rqLineDraw();return;}
  if(b.dataset.sel!=null){const box=b.closest('[data-k]');S.vals[box.dataset.k]=b.dataset.sel;box.querySelectorAll('.wkpick').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));const sf=rqSpec().self;if(sf&&sf.k===box.dataset.k)rqLine();return;}   // 3.51.0 본인 전결 값을 선택하면 결재선 다시
  if(b.closest('[data-opt]')){const k=b.closest('[data-opt]').dataset.opt,v=b.dataset.v;if(k==='recv'||k==='ccD'){S[k]=S[k].includes(v)?S[k].filter(x=>x!==v):S[k].concat(v).slice(0,10);b.setAttribute('aria-pressed',String(S[k].includes(v)));}else{S[k]=k==='keep'?+v:v;b.parentNode.querySelectorAll('.wkpick').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));const ik=$('rqIK'),is=$('rqIS');if(ik)ik.textContent=RQKEEP[S.keep]||'';if(is)is.textContent=RQSEC[S.sec]||'';}return;}
  if(b.dataset.relx!=null){rqKeep();S.rel=S.rel.filter(x=>x.id!==b.dataset.relx);rqDraw();return;}
  if(b.dataset.filex!=null){rqKeep();const id=b.dataset.filex;S.files=S.files.filter(x=>x.id!==id);gApi('POST',`gw/files/${gE(id)}/del`);rqDraw();return;}
  if(b.dataset.addrow!=null){rqKeep();const k=b.dataset.addrow,fd=rqSpec().fields.find(x=>x.k===k);if(S.vals[k].length>=(fd.max||30)){$('rqM').textContent=`${fd.max||30}행까지 입력할 수 있습니다.`;return;}S.vals[k].push({});rqDraw();const t=document.querySelector(`#rqMain table[data-k="${CSS.escape(k)}"] tr:nth-last-child(2) input`);if(t)t.focus();return;}
  if(b.dataset.rx!=null){rqKeep();const k=b.closest('table').dataset.k;S.vals[k].splice(+b.dataset.rx,1);if(!S.vals[k].length)S.vals[k].push({});rqDraw();rqLine();return;}
});
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#pRq'))return;const S=RQ.st;if(!S)return;
  if(t.dataset.r!=null){const k=t.closest('table').dataset.k,fd=rqSpec().fields.find(x=>x.k===k),c=fd.cols.find(x=>x.k===t.dataset.c);S.vals[k][+t.dataset.r][t.dataset.c]=c.type==='num'?t.value.replace(/,/g,'').trim():t.value;
    fd.cols.filter(x=>x.sum).forEach(x=>{const s=t.closest('table').querySelector(`[data-sum="${CSS.escape(x.k)}"]`);if(s)s.textContent=rqSum(S.vals[k],x.k);});}
  const j=rqSpec().jeon;if(j&&!S.line){const key=j.k.split('.')[0];if(t.dataset.k===key||(t.closest('table')&&t.closest('table').dataset.k===key)){clearTimeout(S.tm);S.tm=setTimeout(rqLine,450);}}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='rqFile'){rqUpload([...t.files]);t.value='';return;}if(t.closest&&t.closest('#pRq')&&t.classList.contains('apnum'))t.value=apvNumFmt(t.value);});
/* ══ 인쇄(결재란이 찍힌 문서) — 쓰는 중인 문서의 미리보기 · 올라간 문서 모두 같은 틀. 브라우저의 「PDF로 저장」으로 PDF도 됨 ══ */
const RQTPL={gian:'기 안 문',pum:'품 의 서',sihang:'시 행 문'};
function rqPreviewDoc(d){const f=rqForm(),me=GS.me||{},L=(d.line||RQ.st.auto||[]);return {no:'(상신 시 자동 부여)',fnm:f.nm,ttl:RQ.st.ttl,tpl:f.spec.tpl||'',dept:me.dept||'',by:me.id,t:Date.now(),keep:d.keep,sec:d.sec,body:d.body,doc:d.doc,fields:f.spec.fields||[],steps:L.map(s=>({kind:s.kind,acts:s.uids.map(uid=>({uid,st:'wait'}))})),recvU:d.recvU,ccD:d.ccD,ccU:d.ccU,recv:d.recv,files:d.files,rel:d.rel,draft:1};}
function wkPrintVal(f,v){if(v==null||v==='')return '';if(f.type==='rich')return wkRich(v);if(f.type==='table'){const R=Array.isArray(v)?v:v.rows||[],sum=v.sum||{};return `<table class="wkptbl"><tr>${f.cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}</tr>${R.map(r=>`<tr>${f.cols.map(c=>`<td class="${c.type==='num'?'n':''}">${esc(c.type==='num'?apvNumFmt(r[c.k]==null?'':r[c.k]):r[c.k]||'')}</td>`).join('')}</tr>`).join('')}${f.cols.some(c=>c.sum)?`<tr class="sum">${f.cols.map((c,j)=>`<td class="${c.type==='num'?'n':''}">${c.sum?esc(apvNumFmt(sum[c.k]!=null?sum[c.k]:rqSum(R,c.k))):j===0?'합 계':''}</td>`).join('')}</tr>`:''}</table>`;}
  return f.type==='num'?esc(apvNumFmt(v)):esc(v).replace(/\n/g,'<br>');}
function wkPrint(d,who){who=who||{};const W=id=>who[id]||apvU(id)||{nm:'(알 수 없는 사용자)'},day=t=>{const x=new Date(t);return `${x.getFullYear()}.${x.getMonth()+1}.${x.getDate()}`;},by=W(d.by);
  const seats=[{ttl:'기안',nm:by.nm,pos:by.ttl||'',st:'ok',t:d.t}];(d.steps||[]).filter(s=>s.kind!=='ref').forEach(s=>s.acts.forEach(a=>{const p=W(a.uid),q=a.by?W(a.by):null;seats.push({ttl:s.kind==='agr'?'합의':'결재',nm:p.nm,pos:p.ttl||'',st:a.st,t:a.t,dae:q?q.nm:''});}));
  const last=[...seats].reverse().find(x=>x.ttl==='결재'),stamp=x=>x.st==='ok'?(x.dae?`<i class="dae">대결</i>${esc(x.dae)}`:esc(x.nm)):x.st==='rej'?'<i class="rej">반려</i>':x.st==='skip'?'—':x.st==='wait'?`<span class="wt">${esc(x.nm)}</span>`:'';
  const refs=(d.steps||[]).filter(s=>s.kind==='ref').flatMap(s=>s.acts.map(a=>W(a.uid).nm)),F=d.fields||[],B=d.body||{},has=k=>F.some(f=>f.k===k),tpl=d.tpl||'';
  const main=F.filter(f=>!['to','via','ref','att','sender'].includes(f.k)||!tpl).map(f=>(f.type==='rich'||f.type==='table')?`<div class="wkpsec">${f.type==='rich'&&tpl?'':`<h5>${esc(f.label)}</h5>`}${wkPrintVal(f,B[f.k])}</div>`:`<tr><th>${esc(f.label)}</th><td>${wkPrintVal(f,B[f.k])}</td></tr>`),rowsT=main.filter(x=>x.startsWith('<tr>')),blocks=main.filter(x=>!x.startsWith('<tr>')).concat(d.doc&&d.doc.b&&d.doc.b.length?[`<div class="wkpsec">${wkRich(d.doc)}</div>`]:[]);
  const html=`<div class="wkpaper">${d.draft?'<div class="wkpdraft">미리보기 — 상신 전 문서</div>':''}<h1>${esc(RQTPL[tpl]||d.fnm)}</h1>
    <table class="wkpstamp"><tr><th rowspan="3" class="v">${tL('결<br>재','Appr.')}</th>${seats.map(x=>`<td class="h">${esc(x.ttl)}${x===last&&d.jeon?' <i class="jeon">전결</i>':''}</td>`).join('')}</tr><tr>${seats.map(x=>`<td class="s">${stamp(x)}</td>`).join('')}</tr><tr>${seats.map(x=>`<td class="d">${esc(x.pos)}<br>${x.st==='ok'||x.st==='rej'?day(x.t||d.t):''}</td>`).join('')}</tr></table>
    <table class="wkpinfo"><tr><th>문서 번호</th><td>${esc(d.no)}</td><th>기안일</th><td>${day(d.t)}</td></tr><tr><th>기안 부서</th><td>${esc(d.dept)}</td><th>기안자</th><td>${esc(by.nm)}${by.ttl?' '+esc(by.ttl):''}</td></tr><tr><th>보존 연한</th><td>${esc(RQKEEP[d.keep]||'5년')}</td><th>보안 등급</th><td>${esc(RQSEC[d.sec]||'결재선 한정')}</td></tr>
      ${tpl&&has('to')?`<tr><th>수신</th><td colspan="3">${esc(B.to||'')}</td></tr>`:''}${tpl&&has('via')?`<tr><th>경유</th><td colspan="3">${esc(B.via||'')}</td></tr>`:''}${tpl&&has('ref')&&B.ref?`<tr><th>참조</th><td colspan="3">${esc(B.ref)}</td></tr>`:''}${refs.length?`<tr><th>참조</th><td colspan="3">${refs.map(esc).join(', ')}</td></tr>`:''}${(d.recv&&d.recv.length)||(d.recvU&&d.recvU.length)?`<tr><th>수신</th><td colspan="3">${(d.recv||[]).map(esc).concat((d.recvU||[]).map(id=>esc(W(id).nm||''))).join(', ')}</td></tr>`:''}${(d.ccD&&d.ccD.length)||(d.ccU&&d.ccU.length)?`<tr><th>참조</th><td colspan="3">${(d.ccD||[]).map(esc).concat((d.ccU||[]).map(id=>esc(W(id).nm||''))).join(', ')}</td></tr>`:''}
      <tr><th>제목</th><td colspan="3" class="ttl">${esc(d.ttl)}</td></tr></table>
    ${rowsT.length?`<table class="wkpflds">${rowsT.join('')}</table>`:''}${blocks.join('')}
    ${tpl&&has('att')&&B.att?`<p class="wkpatt">붙임 &nbsp;${esc(B.att).replace(/\n/g,'<br>')}&nbsp;&nbsp;끝.</p>`:''}${d.files&&d.files.length?`<p class="wkpatt">첨부 파일 ${d.files.map(x=>esc(x.nm)).join(', ')}</p>`:''}${d.rel&&d.rel.length?`<p class="wkpatt">관련 문서 ${d.rel.map(x=>esc(x.no)+' '+esc(x.ttl)).join(', ')}</p>`:''}
    ${tpl==='sihang'&&B.sender?`<p class="wkpsender">${esc(B.sender)}</p>`:''}<p class="wkpfoot">${esc(d.no)} · Liberaura · 출력 ${day(Date.now())}</p></div>`;
  let ov=$('wkPrn');if(!ov){ov=document.createElement('div');ov.id='wkPrn';ov.className='wkprn';document.body.appendChild(ov);}
  ov.innerHTML=`<div class="wkpbar"><b>인쇄 미리보기</b><span class="msg">인쇄 대상에서 「PDF로 저장」을 선택하면 PDF 파일로 저장됩니다.</span><button class="btn pri" id="wkPrGo">인쇄</button><button class="btn" id="wkPrX">닫기</button></div>${html}`;ov.hidden=false;document.body.classList.add('wkprinting');
  $('wkPrGo').onclick=()=>window.print();$('wkPrX').onclick=()=>{ov.hidden=true;document.body.classList.remove('wkprinting');};}
/* 올라간 문서 인쇄: 결재 문서 창의 「인쇄」 */
async function wkPrintDoc(d){const g=await gApi('GET','gw/docs/'+gE(d.id));const x=g.ok?g:{};wkPrint(Object.assign({},d,{sec:x.sec||d.sec,keep:x.keep!=null?x.keep:d.keep,jeon:x.jeon||d.jeon,recv:x.recvTo||[],recvU:x.recvU||[],ccD:x.ccD||[],ccU:x.ccU||[],files:x.files||[],rel:x.rel||[]}),x.who);}
window.__w={rqBlocks,rqPick,rqStart,apvDocDlg,apvNewDlg,wkPrint,wkRich,wkLoad};   // 시험용(화면 함수는 감싼 범위 안에 있음)

/* 3.56.0 수신 · 참조: 수신 부서 · 수신인(개인) · 참조 부서 · 참조인(개인). 결재가 끝나면 수신 부서는 수신함(접수), 수신인은 담당 수신함, 참조는 참조함으로 */
function rqRecvHtml(deps){const S=RQ.st,nm=id=>(apvU(id)||{}).nm||'(알 수 없음)',ppl=k=>`<div class="rqppl">${S[k].map(id=>{const w=apvU(id)||{};return `<span class="appl">${esc(nm(id))}${w.dept?` <small>${esc(w.dept)}</small>`:''}<button data-rq="ux" data-v="${k}|${esc(id)}" aria-label="빼기">✕</button></span>`;}).join('')}<button class="btn sm" data-rq="pickU" data-v="${k}">＋ ${k==='recvU'?'수신인':'참조인'}</button></div>`;
  const chipsD=k=>`<details class="rqdd"${S[k].length?' open':''}><summary>${S[k].length?S[k].map(esc).join(', '):'부서 선택'}</summary><div class="wkchips" data-opt="${k}">${deps.map(n=>`<button class="wkpick" data-v="${esc(n)}" aria-pressed="${S[k].includes(n)}">${esc(n)}</button>`).join('')||'<span class="msg">조직도에 다른 부서가 없습니다.</span>'}</div></details>`;
  return `<div class="rqfld rqw"><span class="rqlb">수신 부서 <small class="msg">결재 완료 후 부서 수신함으로 — 부서장이 접수 · 담당 지정</small></span>${chipsD('recv')}</div>
    <div class="rqfld rqw"><span class="rqlb">수신인 <small class="msg">결재 완료 후 그 사람의 담당 수신함으로</small></span>${ppl('recvU')}</div>
    <div class="rqfld rqw"><span class="rqlb">참조 부서 <small class="msg">결재 완료 후 부서원 모두 참조함에서 열람</small></span>${chipsD('ccD')}</div>
    <div class="rqfld rqw"><span class="rqlb">참조인 <small class="msg">결재 완료 후 참조함에서 열람 · 알림</small></span>${ppl('ccU')}</div>`;}
function rqPickU(k){rqKeep();const S=RQ.st,me=GS.me||{},P=(GS.users||[]).filter(u=>(!u.bot||GS.demo)&&u.id!==me.id),lim=200;
  msgDlg(k==='recvU'?'수신인 선택':'참조인 선택',`<div class="ctpick">${msgPick(P,{id:'\u0000'},S[k],true)}<div class="ctdlgb"><button class="btn" data-rqp="x">취소</button><button class="btn pri" data-rqp="go">확인</button></div></div>`,el=>{msgPickWire(el);
    el.querySelector('[data-rqp="x"]').onclick=()=>msgDlgX();el.querySelector('[data-rqp="go"]').onclick=()=>{const ids=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);if(ids.length>lim){noticeMsg(`${k==='recvU'?'수신인':'참조인'}은 ${lim}명까지 지정할 수 있습니다.`,1);return;}S[k]=ids;msgDlgX();rqDraw();};});}

/* 3.57.0 양식 기본 결재선: 결재선 수정를 허용한 양식만 · 기안자 본인과 없는 사람은 빼고, 빈 단계는 버림 */
function rqLineDef(s){if(!s||!s.edit||!Array.isArray(s.lineDef)||!s.lineDef.length)return null;const me=(GS.me||{}).id,L=s.lineDef.map(x=>({kind:x.kind,uids:(x.uids||[]).filter(id=>id!==me&&apvU(id))})).filter(x=>x.uids.length);return L.some(x=>x.kind==='apv')?L:null;}
window.__rq={RQ,rqStart};   // 시험용
