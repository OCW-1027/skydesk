/* ══════════ 업무 · 요청(3.46.0) — 하려는 일을 고르면 필요한 칸만, 결재선은 규칙이 자동으로 ══════════
   기안문 · 품의서 · 시행문 같은 서식 문서(본문 편집기 · 내역 표 · 합계)와 기존 신청서(휴가 · 지출 …)를 한 화면에서 씀.
   보안 등급 · 보존 연한 · 수신 부서 · 관련 문서 · 첨부 · 임시 저장 · 나의 결재선 · 결재란이 찍힌 인쇄(브라우저의 PDF 저장 포함).
   드롭다운 없이 단추 · 칩만. 서식 본문은 정해진 덩어리(문단 · 제목 · 목록 · 표 · 구분선, 굵게 · 기울임 · 밑줄)로만 저장 — 붙여 넣은 글의 서식 · 그림은 버림 */
const RQ={forms:null,favs:[],tmps:[],form:'',q:'',st:null,seq:0};
const RQSEC={line:'결재선만',open:'부서 공개',conf:'대외비'},RQKEEP={1:'1년',3:'3년',5:'5년',10:'10년',0:'영구'};
const rqForm=()=>(RQ.forms||[]).find(f=>f.id===RQ.form),rqSpec=()=>(rqForm()||{}).spec||{fields:[]};
async function rqOpen(){if(!GS.on){$('rqMain').innerHTML=`<div class="wksec"><div class="wkempty">문서를 쓰려면 Garrula 계정으로 로그인해야 합니다.<br><br><button class="btn pri" data-rq="login">Garrula에서 로그인</button></div></div>`;return;}
  const [f,t]=await Promise.all([gApi('GET','gw/forms'),gApi('GET','gw/tmp')]);if(!f.ok){$('rqMain').innerHTML=`<div class="wksec"><div class="wkempty">${esc(f.err||'양식을 불러오지 못했습니다.')}</div></div>`;return;}
  RQ.forms=f.forms||[];RQ.favs=f.favs||[];RQ.file=f.file||{max:1500000,n:10,ext:[]};RQ.tmps=t.ok?t.rows||[]:[];
  if(RQ.redo){const d=RQ.redo;RQ.redo=null;if(RQ.forms.some(x=>x.id===d.form)){rqStart(d.form,{ttl:d.ttl,data:{body:d.body,prev:d.id,sec:d.sec,keep:d.keep}});return;}}
  if(RQ.st&&rqForm())rqDraw();else rqPick();}
/* 반려 · 회수된 서식 문서를 고쳐서 다시 올리기 → 이 화면에서(본문 · 표를 그대로 채움) */
function rqRedo(d){msgDlgX();RQ.redo=d;RQ.st=null;go('rq');}
/* ── 1. 고르기 ── */
function rqPick(){RQ.st=null;RQ.form='';const q=RQ.q.trim(),F=RQ.forms.filter(f=>!q||f.nm.includes(q)||(f.spec.cat||'').includes(q)),cats=[...new Set(F.map(f=>f.spec.cat||'기타'))],card=f=>`<button class="rqcard" data-rq="pick" data-id="${esc(f.id)}"><b>${esc(f.nm)}</b><small>${esc(rqDesc(f.spec))}</small></button>`;
  const fav=F.filter(f=>RQ.favs.includes(f.id));
  $('rqMain').innerHTML=`<div class="rqpick"><h3>무엇을 하려고 하나요?</h3><input class="rqq" id="rqQ" placeholder="양식 찾기(예: 품의, 휴가, 기안)" value="${esc(RQ.q)}" aria-label="양식 찾기">
    ${RQ.tmps.length?`<section class="wksec"><h3>임시 저장한 문서 <span class="wkn">${RQ.tmps.length}</span></h3>${RQ.tmps.map(x=>{const f=RQ.forms.find(y=>y.id===x.form);return wkRow('',esc(x.ttl||'(제목 없음)'),`${esc(f?f.nm:'없어진 양식')} · ${wkAgo(x.u)}`,`${f?`<button class="btn pri" data-rq="tmp" data-id="${esc(x.id)}">이어 쓰기</button>`:''}<button class="btn" data-rq="tmpDel" data-id="${esc(x.id)}">지우기</button>`);}).join('')}</section>`:''}
    ${fav.length?`<h4>즐겨찾기</h4><div class="rqcards">${fav.map(card).join('')}</div>`:''}
    ${cats.map(c=>`<h4>${esc(c)}</h4><div class="rqcards">${F.filter(f=>(f.spec.cat||'기타')===c).map(card).join('')}</div>`).join('')||'<p class="msg">찾는 양식이 없습니다.</p>'}</div>`;
  const qi=$('rqQ');qi.addEventListener('input',()=>{RQ.q=qi.value;const p=qi.selectionStart;rqPick();const n=$('rqQ');n.focus();n.setSelectionRange(p,p);});}
const rqDesc=s=>{const F=s.fields||[];if(s.tpl==='gian')return '수신 · 본문 · 붙임 — 내부 결재 문서';if(s.tpl==='pum')return '품의 사유 · 내역 표 · 금액에 따라 전결';if(s.tpl==='sihang')return '대외 발송 공문';return F.slice(0,3).map(f=>f.label).join(' · ')+(F.length>3?' …':'');};
/* ── 2. 쓰기 ── */
function rqStart(id,from){const f=RQ.forms.find(x=>x.id===id);if(!f)return;RQ.form=id;const s=f.spec,d=from&&from.data||{};
  RQ.st={ttl:from?from.ttl||'':'',vals:Object.assign({},d.body||{}),sec:d.sec||s.sec||'line',keep:d.keep!=null?d.keep:(s.keep!=null?s.keep:5),recv:d.recv||[],rel:d.rel||[],files:d.files||[],line:d.line||null,lineNm:d.lineNm||'',tmp:from&&from.id||'',auto:null,jeon:0,tm:0,prev:d.prev||''};
  (s.fields||[]).forEach(fd=>{if(fd.type==='table'&&!Array.isArray(RQ.st.vals[fd.k]))RQ.st.vals[fd.k]=(RQ.st.vals[fd.k]&&RQ.st.vals[fd.k].rows)||[{}];});rqDraw();rqLine();}
function rqDraw(){const f=rqForm(),s=f.spec,S=RQ.st,fav=RQ.favs.includes(f.id);
  const fld=fd=>{const lb=`<span class="rqlb">${esc(fd.label)}${fd.req?' <i class="apreq">필수</i>':''}</span>`,v=S.vals[fd.k]==null?'':S.vals[fd.k],a=`data-k="${esc(fd.k)}"`;
    if(fd.type==='rich')return `<div class="rqfld rqw">${lb}<div class="rqtool" data-ed="${esc(fd.k)}"><button class="btn sm" data-cmd="bold"><b>굵게</b></button><button class="btn sm" data-cmd="italic"><i>기울임</i></button><button class="btn sm" data-cmd="underline"><u>밑줄</u></button><button class="btn sm" data-cmd="h2">제목</button><button class="btn sm" data-cmd="p">본문</button><button class="btn sm" data-cmd="ul">• 목록</button><button class="btn sm" data-cmd="ol">1. 번호</button><button class="btn sm" data-cmd="tbl">표</button><button class="btn sm" data-cmd="hr">구분선</button></div><div class="rqed wkdoc" contenteditable="true" ${a} role="textbox" aria-multiline="true" aria-label="${esc(fd.label)}">${v&&v.b?wkRich(v):'<p><br></p>'}</div></div>`;
    if(fd.type==='table'){const R=S.vals[fd.k]||[{}];return `<div class="rqfld rqw">${lb}<table class="rqtbl" ${a}><tr>${fd.cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}<th></th></tr>${R.map((r,i)=>`<tr>${fd.cols.map(c=>`<td><input data-r="${i}" data-c="${esc(c.k)}" value="${esc(c.type==='num'?apvNumFmt(r[c.k]==null?'':r[c.k]):r[c.k]||'')}"${c.type==='num'?' inputmode="decimal" class="apnum"':''} aria-label="${esc(c.label)} ${i+1}"></td>`).join('')}<td><button class="mgsm" data-rx="${i}" aria-label="줄 지우기">✕</button></td></tr>`).join('')}<tr class="rqsum">${fd.cols.map((c,j)=>`<td>${c.sum?`<b data-sum="${esc(c.k)}">${rqSum(R,c.k)}</b>`:j===0?'합계':''}</td>`).join('')}<td></td></tr></table><button class="btn sm" data-addrow="${esc(fd.k)}">＋ 줄 더하기</button></div>`;}
    if(fd.type==='sel')return `<div class="rqfld">${lb}<div class="wkchips" ${a}>${fd.opts.map(o=>`<button class="wkpick" data-sel="${esc(o)}" aria-pressed="${o===v}">${esc(o)}</button>`).join('')}</div></div>`;
    if(fd.type==='area')return `<label class="rqfld rqw">${lb}<textarea ${a} rows="3" maxlength="2000">${esc(v)}</textarea></label>`;
    if(fd.type==='date')return `<label class="rqfld">${lb}<input type="date" ${a} value="${esc(v)}"></label>`;
    if(fd.type==='num')return `<label class="rqfld">${lb}<input ${a} inputmode="decimal" maxlength="24" class="apnum" value="${esc(apvNumFmt(v))}"></label>`;
    return `<label class="rqfld rqw">${lb}<input ${a} maxlength="200" value="${esc(v)}"></label>`;};
  const chips=(k,O,cur)=>`<div class="wkchips" data-opt="${k}">${(k==='keep'?['1','3','5','10','0']:Object.keys(O)).map(x=>`<button class="wkpick" data-v="${esc(x)}" aria-pressed="${String(x)===String(cur)}">${esc(O[x])}</button>`).join('')}</div>`;
  const deps=(GS.depts||[]).map(d=>d.nm).filter(n=>n!==(GS.me||{}).dept);
  $('rqMain').innerHTML=`<div class="rqbox"><div class="rqhd"><button class="btn" data-rq="back">← 양식 고르기</button><h3>${esc(f.nm)}</h3><button class="btn sm" data-rq="fav" aria-pressed="${fav}">${fav?'★ 즐겨찾기':'☆ 즐겨찾기'}</button></div>
    ${S.prev?'<p class="msg">반려 · 회수된 문서를 고쳐서 다시 올립니다.</p>':''}
    <section class="wksec rqpad"><label class="rqfld rqw"><span class="rqlb">제목 <i class="apreq">필수</i></span><input id="rqT" maxlength="80" value="${esc(S.ttl)}"></label>${(s.fields||[]).map(fld).join('')}</section>
    <section class="wksec rqpad"><h4>문서 정보</h4><div class="rqfld"><span class="rqlb">보안 등급</span>${chips('sec',RQSEC,S.sec)}<small class="msg">결재선만 = 기안자 · 결재선 · 회람 · 수신 부서만 · 부서 공개 = 끝난 뒤 우리 부서원도 · 대외비 = 회람할 수 없고 대장에서 제목을 가림</small></div>
      <div class="rqfld"><span class="rqlb">보존 연한</span>${chips('keep',RQKEEP,S.keep)}</div>
      ${s.recv?`<div class="rqfld rqw"><span class="rqlb">수신 부서 <small class="msg">결재가 끝나면 그 부서로 전달됩니다</small></span><div class="wkchips" data-opt="recv">${deps.map(n=>`<button class="wkpick" data-v="${esc(n)}" aria-pressed="${S.recv.includes(n)}">${esc(n)}</button>`).join('')||'<span class="msg">조직도에 다른 부서가 없습니다.</span>'}</div></div>`:''}
      <div class="rqfld rqw"><span class="rqlb">관련 문서</span><div class="rqrel">${S.rel.map(x=>`<span class="appl">${esc(x.no)} ${esc(x.ttl)}<button data-relx="${esc(x.id)}" aria-label="빼기">✕</button></span>`).join('')}<button class="btn sm" data-rq="rel">＋ 끝난 문서 붙이기</button></div></div>
      ${s.files===0?'':`<div class="rqfld rqw"><span class="rqlb">첨부 <small class="msg">${RQ.file.n}개까지 · 한 개 ${(RQ.file.max/1e6).toFixed(1)}MB까지</small></span><div class="rqrel">${S.files.map(x=>`<span class="appl">📎 ${esc(x.nm)} <small>${Math.max(1,Math.round(x.size/1024))} KB</small><button data-filex="${esc(x.id)}" aria-label="빼기">✕</button></span>`).join('')}<label class="btn sm rqup">＋ 파일 올리기<input type="file" id="rqFile" multiple hidden></label></div></div>`}</section>
    <section class="wksec rqpad"><h4>결재선</h4><div id="rqL"></div></section>
    <div class="rqfoot"><span class="msg" id="rqM"></span><button class="btn" data-rq="save">임시 저장</button><button class="btn" data-rq="print">미리보기 · 인쇄</button><button class="btn pri" data-rq="go">올리기</button></div></div>`;
  rqLineDraw();}
const rqSum=(R,k)=>{let q=0n;for(const r of R){const v=String(r[k]==null?'':r[k]).replace(/,/g,'').trim();if(/^\d{1,14}(\.\d{1,4})?$/.test(v)){const [a,b='']=v.split('.');q+=BigInt(a)*10000n+BigInt((b+'0000').slice(0,4));}}const a=q/10000n,b=(q%10000n).toString().padStart(4,'0').replace(/0+$/,'');return apvNumFmt(b?a+'.'+b:String(a));};
/* 서식 본문: 편집기 → 정해진 덩어리 */
function rqBlocks(ed){const out=[],marks=n=>{let m='';for(let x=n;x&&x!==ed;x=x.parentNode){const t=x.nodeName;if(t==='B'||t==='STRONG')m+='b';if(t==='I'||t==='EM')m+='i';if(t==='U')m+='u';}return [...new Set(m)].sort().join('');};
  const runs=node=>{const R=[];const walk=n=>{for(const c of n.childNodes){if(c.nodeType===3){if(c.nodeValue)R.push([c.nodeValue.replace(/ /g,' '),marks(c)]);}else if(c.nodeName==='BR')R.push(['\n','']);else if(c.nodeType===1&&!/^(UL|OL|TABLE|HR|SCRIPT|STYLE|TEMPLATE|IMG|SVG|IFRAME|OBJECT)$/i.test(c.nodeName))walk(c);}};walk(node);
    const M=[];for(const [s,m] of R){const l=M[M.length-1];if(l&&l[1]===m)l[0]+=s;else M.push([s,m]);}while(M.length&&/^\n+$/.test(M[M.length-1][0]))M.pop();return M.map(([s,m])=>m?[s,m]:s);};
  let para=null;const flush=()=>{if(para){const x=runs(para);if(x.length)out.push({t:'p',x});para=null;}},BLK=/^(UL|OL|TABLE|HR|H[1-6]|P|DIV|BLOCKQUOTE|PRE)$/;
  const walkB=box=>{for(const c of [...box.childNodes]){const t=c.nodeName;
    if(/^(P|DIV|BLOCKQUOTE)$/.test(t)&&[...c.children].some(x=>BLK.test(x.nodeName))){flush();walkB(c);continue;}   // 편집기가 문단 안에 목록 · 표를 넣은 경우(크롬)
    if(c.nodeType===3||(c.nodeType===1&&/^(B|STRONG|I|EM|U|SPAN|A|FONT|BR)$/.test(t))){if(!para)para=document.createElement('div');para.appendChild(c.cloneNode(true));continue;}flush();if(c.nodeType!==1||/^(SCRIPT|STYLE|TEMPLATE|IMG|SVG|IFRAME|OBJECT)$/i.test(t))continue;
    const al=(c.style&&c.style.textAlign)||(c.className||'').replace(/^.*al-(c|r).*$/,'$1');const A=al==='center'||al==='c'?'c':al==='right'||al==='r'?'r':'';
    if(/^(P|DIV|H4|H5|H6|BLOCKQUOTE|PRE)$/.test(t)){const x=runs(c);if(x.length)out.push(Object.assign({t:'p',x},A?{al:A}:{}));}
    else if(/^H[1-3]$/.test(t)){const x=runs(c);if(x.length)out.push(Object.assign({t:t.toLowerCase(),x},A?{al:A}:{}));}
    else if(t==='UL'||t==='OL'){const it=[...c.children].filter(l=>l.nodeName==='LI').map(runs).filter(x=>x.length);if(it.length)out.push({t:t.toLowerCase(),x:it});}
    else if(t==='TABLE'){const rows=[...c.querySelectorAll('tr')].map(tr=>[...tr.children].filter(x=>/^T[DH]$/.test(x.nodeName)).map(runs));const w=Math.max(0,...rows.map(r=>r.length));if(w)out.push(Object.assign({t:'tbl',x:rows.map(r=>r.concat(Array(w-r.length).fill([])).slice(0,12)).slice(0,60)},c.querySelector('th')?{hd:1}:{}));}
    else if(t==='HR')out.push({t:'hr'});}};
  walkB(ed);flush();return {b:out};}
function rqVals(){const S=RQ.st,o={};(rqSpec().fields||[]).forEach(fd=>{const el=document.querySelector(`#rqMain [data-k="${CSS.escape(fd.k)}"]`);if(!el)return;
  if(fd.type==='rich')o[fd.k]=rqBlocks(el);else if(fd.type==='table')o[fd.k]=(S.vals[fd.k]||[]).filter(r=>Object.values(r).some(v=>String(v||'').trim()));else if(fd.type==='sel')o[fd.k]=S.vals[fd.k]||'';else o[fd.k]=el.value;});return o;}
function rqKeep(){const S=RQ.st;if(!S||!document.querySelector('#rqMain #rqT'))return;S.ttl=$('rqT').value;const v=rqVals();(rqSpec().fields||[]).forEach(fd=>{if(fd.type!=='table')S.vals[fd.k]=v[fd.k];});}
/* 결재선: 자동(금액이 바뀌면 다시) · 나의 결재선 적용 */
async function rqLine(){const S=RQ.st;if(!S)return;const k=++RQ.seq,r=await gApi('POST','apv/line',{form:RQ.form,body:rqVals()});if(k!==RQ.seq||RQ.st!==S)return;S.auto=r.ok?r.steps||[]:[];S.jeon=r.ok?r.jeon:0;if(!RQ.lines){const L=await gApi('GET','gw/lines');RQ.lines=L.ok?L.rows||[]:[];}rqLineDraw();}
function rqLineDraw(){const box=$('rqL'),S=RQ.st;if(!box||!S)return;const L=S.line||S.auto,edit=!!rqSpec().edit;
  if(!L){box.innerHTML='<p class="msg">결재선을 만드는 중…</p>';return;}
  box.innerHTML=(L.length?`<ol class="rqline">${L.map((s,i)=>`<li><b>${i+1}</b><span class="rqk">${APKIND[s.kind]}</span>${s.uids.map(id=>`<span class="appl">${wkWho(id)}</span>`).join('')}${s.uids.length>1&&s.kind!=='ref'?`<small class="msg">${s.rule==='any'?'한 명만':'모두'}</small>`:''}</li>`).join('')}</ol>`:'<p class="msg apwarn">조직도에 부서장이 없어 결재선을 자동으로 만들 수 없습니다.</p>')
    +`<p class="msg">${S.line?`나의 결재선 「${esc(S.lineNm)}」을 씁니다.`:S.jeon?'전결: 금액 기준에 따라 결재 단계를 줄였습니다.':'조직도와 전결 규칙에 따라 자동으로 정했습니다.'}</p>`
    +(edit?`<div class="wkchips"><button class="wkpick" data-ln="" aria-pressed="${!S.line}">자동</button>${(RQ.lines||[]).map(x=>`<button class="wkpick" data-ln="${esc(x.id)}" aria-pressed="${S.lineNm===x.nm&&!!S.line}">${esc(x.nm)}</button>`).join('')}<button class="btn sm" data-rq="lineSave">나의 결재선으로 저장</button></div>`:'<p class="msg">이 양식은 결재선이 정해져 있습니다.</p>');}
/* 관련 문서 고르기: 내가 볼 수 있는 끝난 문서(내가 올린 것 · 내가 결재한 것) */
async function rqRelDlg(){const [a,b]=await Promise.all([gApi('GET','apv/docs?box=mine'),gApi('GET','apv/docs?box=done')]),M=new Map();[...(a.docs||[]),...(b.docs||[])].filter(d=>d.st==='done').forEach(d=>M.set(d.id,d));const S=RQ.st,L=[...M.values()].sort((x,y)=>y.u-x.u).slice(0,60);
  msgDlg('관련 문서 붙이기',L.length?`<p class="msg">내가 올렸거나 결재한, 끝난 문서만 붙일 수 있습니다(10건까지).</p><div class="wkchips rqrelpick">${L.map(d=>`<button class="wkpick" data-id="${esc(d.id)}" data-no="${esc(d.no)}" data-t="${esc(d.ttl)}" aria-pressed="${S.rel.some(x=>x.id===d.id)}">${esc(d.no)} · ${esc(d.ttl)}</button>`).join('')}</div><div class="mgdf"><button class="btn pri" id="rqRelOk">붙이기</button></div>`:'<p class="msg">붙일 수 있는 끝난 문서가 없습니다.</p>',el=>{
    el.querySelectorAll('.rqrelpick .wkpick').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))));
    const ok=el.querySelector('#rqRelOk');if(ok)ok.addEventListener('click',()=>{rqKeep();S.rel=[...el.querySelectorAll('.rqrelpick .wkpick[aria-pressed="true"]')].slice(0,10).map(b=>({id:b.dataset.id,no:b.dataset.no,ttl:b.dataset.t}));msgDlgX();rqDraw();});});}
async function rqUpload(files){const S=RQ.st,m=$('rqM');for(const f of files){if(S.files.length>=RQ.file.n){m.textContent=`첨부는 ${RQ.file.n}개까지입니다.`;break;}if(f.size>RQ.file.max){m.textContent=`「${f.name}」은(는) 너무 큽니다.`;continue;}
  m.textContent=`「${f.name}」 올리는 중…`;const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gApi('POST','gw/files',{nm:f.name,b64});
  if(!r.ok){m.textContent=r.err||`「${f.name}」을(를) 올리지 못했습니다.`;continue;}rqKeep();S.files.push({id:r.id,nm:r.nm,size:r.size});m.textContent='';}rqDraw();}
function rqData(){rqKeep();const S=RQ.st;return {body:rqVals(),sec:S.sec,keep:S.keep,recv:S.recv,rel:S.rel,files:S.files,line:S.line,lineNm:S.lineNm,prev:S.prev};}
async function rqSave(){const S=RQ.st,d=rqData(),r=await gApi('POST','gw/tmp',{id:S.tmp||undefined,form:RQ.form,ttl:S.ttl,data:d});if(!r.ok){$('rqM').textContent=r.err||'임시 저장하지 못했습니다.';return;}S.tmp=r.id;RQ.tmps=[{id:r.id,form:RQ.form,ttl:S.ttl,data:d,u:Date.now()}].concat(RQ.tmps.filter(x=>x.id!==r.id));noticeMsg('임시 저장했습니다.');$('rqM').textContent='임시 저장 '+wkT(Date.now()).slice(10);}
async function rqGo(){const S=RQ.st,d=rqData(),m=$('rqM'),b=document.querySelector('#rqMain [data-rq="go"]');if(!S.ttl.trim()){m.textContent='제목을 입력해 주세요.';$('rqT').focus();return;}
  b.disabled=true;const r=await gApi('POST','apv/docs',{form:RQ.form,ttl:S.ttl,body:d.body,sec:S.sec,keep:+S.keep,recv:S.recv,rel:S.rel.map(x=>x.id),files:S.files.map(x=>x.id),tmp:S.tmp,line:S.line,prev:S.prev});b.disabled=false;
  if(!r.ok){m.textContent=r.err||'올리지 못했습니다.';return;}noticeMsg(`결재 문서를 올렸습니다 — ${r.no}`);RQ.st=null;RQ.tmps=RQ.tmps.filter(x=>x.id!==S.tmp);rqPick();apvAfter();}
/* 이벤트 */
document.addEventListener('click',async e=>{const root=e.target.closest('#pRq');if(!root)return;const b=e.target.closest('button');if(!b)return;const S=RQ.st,act=b.dataset.rq;
  if(act==='login'){go('msg');return;}if(act==='pick'){rqStart(b.dataset.id);return;}if(act==='back'){if(S&&!await ask('쓰던 내용은 임시 저장하지 않으면 사라집니다. 양식 고르기로 돌아갈까요?'))return;rqPick();return;}
  if(act==='tmp'){const x=RQ.tmps.find(y=>y.id===b.dataset.id);if(x)rqStart(x.form,x);return;}
  if(act==='tmpDel'){if(!await ask('임시 저장한 문서를 지울까요?'))return;const r=await gApi('POST',`gw/tmp/${gE(b.dataset.id)}/del`);if(r.ok){RQ.tmps=RQ.tmps.filter(x=>x.id!==b.dataset.id);rqPick();}return;}
  if(!S)return;
  if(act==='fav'){const on=!RQ.favs.includes(RQ.form),r=await gApi('POST','gw/favs',{form:RQ.form,on:on?1:0});if(r.ok){RQ.favs=on?RQ.favs.concat(RQ.form):RQ.favs.filter(x=>x!==RQ.form);rqKeep();rqDraw();}return;}
  if(act==='rel'){rqRelDlg();return;}if(act==='save'){rqSave();return;}if(act==='go'){rqGo();return;}if(act==='print'){const d=rqData();wkPrint(rqPreviewDoc(d));return;}
  if(act==='lineSave'){const L=S.line||S.auto;if(!L||!L.length)return;wkMemoDlg('나의 결재선 저장','지금 결재선을 이름을 붙여 저장합니다. 다음부터 칩 하나로 고를 수 있습니다.','이름','저장',1,async v=>{const r=await gApi('POST','gw/lines',{nm:v,steps:L});if(!r.ok){noticeMsg(r.err||'저장하지 못했습니다.',1);return;}msgDlgX();RQ.lines=null;noticeMsg('나의 결재선을 저장했습니다.');rqLine();});return;}
  if(b.dataset.ln!=null){const x=(RQ.lines||[]).find(y=>y.id===b.dataset.ln);S.line=x?x.steps:null;S.lineNm=x?x.nm:'';rqLineDraw();return;}
  if(b.dataset.sel!=null){const box=b.closest('[data-k]');S.vals[box.dataset.k]=b.dataset.sel;box.querySelectorAll('.wkpick').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));return;}
  if(b.closest('[data-opt]')){const k=b.closest('[data-opt]').dataset.opt,v=b.dataset.v;if(k==='recv'){S.recv=S.recv.includes(v)?S.recv.filter(x=>x!==v):S.recv.concat(v).slice(0,10);b.setAttribute('aria-pressed',String(S.recv.includes(v)));}else{S[k]=k==='keep'?+v:v;b.parentNode.querySelectorAll('.wkpick').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));}return;}
  if(b.dataset.relx!=null){rqKeep();S.rel=S.rel.filter(x=>x.id!==b.dataset.relx);rqDraw();return;}
  if(b.dataset.filex!=null){rqKeep();const id=b.dataset.filex;S.files=S.files.filter(x=>x.id!==id);gApi('POST',`gw/files/${gE(id)}/del`);rqDraw();return;}
  if(b.dataset.addrow!=null){rqKeep();const k=b.dataset.addrow,fd=rqSpec().fields.find(x=>x.k===k);if(S.vals[k].length>=(fd.max||30)){$('rqM').textContent=`${fd.max||30}줄까지 넣을 수 있습니다.`;return;}S.vals[k].push({});rqDraw();const t=document.querySelector(`#rqMain table[data-k="${CSS.escape(k)}"] tr:nth-last-child(2) input`);if(t)t.focus();return;}
  if(b.dataset.rx!=null){rqKeep();const k=b.closest('table').dataset.k;S.vals[k].splice(+b.dataset.rx,1);if(!S.vals[k].length)S.vals[k].push({});rqDraw();rqLine();return;}
  if(b.dataset.cmd){e.preventDefault();const ed=document.querySelector(`#rqMain .rqed[data-k="${CSS.escape(b.closest('[data-ed]').dataset.ed)}"]`);ed.focus();const c=b.dataset.cmd;
    if(c==='bold'||c==='italic'||c==='underline')document.execCommand(c);else if(c==='h2'||c==='p')document.execCommand('formatBlock',false,c==='h2'?'h2':'p');else if(c==='ul')document.execCommand('insertUnorderedList');else if(c==='ol')document.execCommand('insertOrderedList');
    else if(c==='hr')document.execCommand('insertHorizontalRule');else if(c==='tbl')document.execCommand('insertHTML',false,'<table><tr><th>구분</th><th>내용</th><th>비고</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><p><br></p>');}});
document.addEventListener('mousedown',e=>{if(e.target.closest('#pRq [data-cmd]'))e.preventDefault();});   // 단추를 눌러도 편집기의 선택이 풀리지 않게
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#pRq'))return;const S=RQ.st;if(!S)return;
  if(t.dataset.r!=null){const k=t.closest('table').dataset.k,fd=rqSpec().fields.find(x=>x.k===k),c=fd.cols.find(x=>x.k===t.dataset.c);S.vals[k][+t.dataset.r][t.dataset.c]=c.type==='num'?t.value.replace(/,/g,'').trim():t.value;
    fd.cols.filter(x=>x.sum).forEach(x=>{const s=t.closest('table').querySelector(`[data-sum="${CSS.escape(x.k)}"]`);if(s)s.textContent=rqSum(S.vals[k],x.k);});}
  const j=rqSpec().jeon;if(j&&!S.line){const key=j.k.split('.')[0];if(t.dataset.k===key||(t.closest('table')&&t.closest('table').dataset.k===key)){clearTimeout(S.tm);S.tm=setTimeout(rqLine,450);}}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='rqFile'){rqUpload([...t.files]);t.value='';return;}if(t.closest&&t.closest('#pRq')&&t.classList.contains('apnum'))t.value=apvNumFmt(t.value);});
document.addEventListener('paste',e=>{const ed=e.target.closest&&e.target.closest('#pRq .rqed');if(!ed)return;e.preventDefault();const tx=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,tx);});   // 붙여 넣기는 글만(서식 · 그림 · 스크립트를 버림)
/* ══ 인쇄(결재란이 찍힌 문서) — 쓰는 중인 문서의 미리보기 · 올라간 문서 모두 같은 틀. 브라우저의 「PDF로 저장」으로 PDF도 됨 ══ */
const RQTPL={gian:'기 안 문',pum:'품 의 서',sihang:'시 행 문'};
function rqPreviewDoc(d){const f=rqForm(),me=GS.me||{},L=(d.line||RQ.st.auto||[]);return {no:'(올리면 번호가 붙습니다)',fnm:f.nm,ttl:RQ.st.ttl,tpl:f.spec.tpl||'',dept:me.dept||'',by:me.id,t:Date.now(),keep:d.keep,sec:d.sec,body:d.body,fields:f.spec.fields||[],steps:L.map(s=>({kind:s.kind,acts:s.uids.map(uid=>({uid,st:'wait'}))})),recv:d.recv,files:d.files,rel:d.rel,draft:1};}
function wkPrintVal(f,v){if(v==null||v==='')return '';if(f.type==='rich')return wkRich(v);if(f.type==='table'){const R=Array.isArray(v)?v:v.rows||[],sum=v.sum||{};return `<table class="wkptbl"><tr>${f.cols.map(c=>`<th>${esc(c.label)}</th>`).join('')}</tr>${R.map(r=>`<tr>${f.cols.map(c=>`<td class="${c.type==='num'?'n':''}">${esc(c.type==='num'?apvNumFmt(r[c.k]==null?'':r[c.k]):r[c.k]||'')}</td>`).join('')}</tr>`).join('')}${f.cols.some(c=>c.sum)?`<tr class="sum">${f.cols.map((c,j)=>`<td class="${c.type==='num'?'n':''}">${c.sum?esc(apvNumFmt(sum[c.k]!=null?sum[c.k]:rqSum(R,c.k))):j===0?'합 계':''}</td>`).join('')}</tr>`:''}</table>`;}
  return f.type==='num'?esc(apvNumFmt(v)):esc(v).replace(/\n/g,'<br>');}
function wkPrint(d,who){who=who||{};const W=id=>who[id]||apvU(id)||{nm:'(없는 사용자)'},day=t=>{const x=new Date(t);return `${x.getFullYear()}.${x.getMonth()+1}.${x.getDate()}`;},by=W(d.by);
  const seats=[{ttl:'기안',nm:by.nm,pos:by.ttl||'',st:'ok',t:d.t}];(d.steps||[]).filter(s=>s.kind!=='ref').forEach(s=>s.acts.forEach(a=>{const p=W(a.uid),q=a.by?W(a.by):null;seats.push({ttl:s.kind==='agr'?'합의':'결재',nm:p.nm,pos:p.ttl||'',st:a.st,t:a.t,dae:q?q.nm:''});}));
  const last=[...seats].reverse().find(x=>x.ttl==='결재'),stamp=x=>x.st==='ok'?(x.dae?`<i class="dae">대결</i>${esc(x.dae)}`:esc(x.nm)):x.st==='rej'?'<i class="rej">반려</i>':x.st==='skip'?'—':x.st==='wait'?`<span class="wt">${esc(x.nm)}</span>`:'';
  const refs=(d.steps||[]).filter(s=>s.kind==='ref').flatMap(s=>s.acts.map(a=>W(a.uid).nm)),F=d.fields||[],B=d.body||{},has=k=>F.some(f=>f.k===k),tpl=d.tpl||'';
  const main=F.filter(f=>!['to','via','ref','att','sender'].includes(f.k)||!tpl).map(f=>tpl&&(f.type==='rich'||f.type==='table')?`<div class="wkpsec">${f.type==='rich'?'':`<h5>${esc(f.label)}</h5>`}${wkPrintVal(f,B[f.k])}</div>`:`<tr><th>${esc(f.label)}</th><td>${wkPrintVal(f,B[f.k])}</td></tr>`),rowsT=main.filter(x=>x.startsWith('<tr>')),blocks=main.filter(x=>!x.startsWith('<tr>'));
  const html=`<div class="wkpaper">${d.draft?'<div class="wkpdraft">미리보기 — 아직 올리지 않은 문서</div>':''}<h1>${esc(RQTPL[tpl]||d.fnm)}</h1>
    <table class="wkpstamp"><tr><th rowspan="3" class="v">결<br>재</th>${seats.map(x=>`<td class="h">${esc(x.ttl)}${x===last&&d.jeon?' <i class="jeon">전결</i>':''}</td>`).join('')}</tr><tr>${seats.map(x=>`<td class="s">${stamp(x)}</td>`).join('')}</tr><tr>${seats.map(x=>`<td class="d">${esc(x.pos)}<br>${x.st==='ok'||x.st==='rej'?day(x.t||d.t):''}</td>`).join('')}</tr></table>
    <table class="wkpinfo"><tr><th>문서 번호</th><td>${esc(d.no)}</td><th>기안일</th><td>${day(d.t)}</td></tr><tr><th>기안 부서</th><td>${esc(d.dept)}</td><th>기안자</th><td>${esc(by.nm)}${by.ttl?' '+esc(by.ttl):''}</td></tr><tr><th>보존 연한</th><td>${esc(RQKEEP[d.keep]||'5년')}</td><th>보안 등급</th><td>${esc(RQSEC[d.sec]||'결재선만')}</td></tr>
      ${tpl&&has('to')?`<tr><th>수신</th><td colspan="3">${esc(B.to||'')}</td></tr>`:''}${tpl&&has('via')?`<tr><th>경유</th><td colspan="3">${esc(B.via||'')}</td></tr>`:''}${tpl&&has('ref')&&B.ref?`<tr><th>참조</th><td colspan="3">${esc(B.ref)}</td></tr>`:''}${refs.length?`<tr><th>참조</th><td colspan="3">${refs.map(esc).join(', ')}</td></tr>`:''}${d.recv&&d.recv.length?`<tr><th>수신 부서</th><td colspan="3">${d.recv.map(esc).join(', ')}</td></tr>`:''}
      <tr><th>제목</th><td colspan="3" class="ttl">${esc(d.ttl)}</td></tr></table>
    ${rowsT.length?`<table class="wkpflds">${rowsT.join('')}</table>`:''}${blocks.join('')}
    ${tpl&&has('att')&&B.att?`<p class="wkpatt">붙임 &nbsp;${esc(B.att).replace(/\n/g,'<br>')}&nbsp;&nbsp;끝.</p>`:''}${d.files&&d.files.length?`<p class="wkpatt">첨부 파일 ${d.files.map(x=>esc(x.nm)).join(', ')}</p>`:''}${d.rel&&d.rel.length?`<p class="wkpatt">관련 문서 ${d.rel.map(x=>esc(x.no)+' '+esc(x.ttl)).join(', ')}</p>`:''}
    ${tpl==='sihang'&&B.sender?`<p class="wkpsender">${esc(B.sender)}</p>`:''}<p class="wkpfoot">${esc(d.no)} · SkyDesk · 출력 ${day(Date.now())}</p></div>`;
  let ov=$('wkPrn');if(!ov){ov=document.createElement('div');ov.id='wkPrn';ov.className='wkprn';document.body.appendChild(ov);}
  ov.innerHTML=`<div class="wkpbar"><b>인쇄 미리보기</b><span class="msg">「인쇄」에서 대상을 「PDF로 저장」으로 고르면 PDF 파일이 됩니다.</span><button class="btn pri" id="wkPrGo">인쇄</button><button class="btn" id="wkPrX">닫기</button></div>${html}`;ov.hidden=false;document.body.classList.add('wkprinting');
  $('wkPrGo').onclick=()=>window.print();$('wkPrX').onclick=()=>{ov.hidden=true;document.body.classList.remove('wkprinting');};}
/* 올라간 문서 인쇄: 결재 문서 창의 「인쇄」 */
async function wkPrintDoc(d){const g=await gApi('GET','gw/docs/'+gE(d.id));const x=g.ok?g:{};wkPrint(Object.assign({},d,{sec:x.sec||d.sec,keep:x.keep!=null?x.keep:d.keep,jeon:x.jeon||d.jeon,recv:x.recvTo||[],files:x.files||[],rel:x.rel||[]}),x.who);}
window.__w={rqBlocks,rqPick,rqStart,apvDocDlg,wkPrint,wkRich,wkLoad};   // 시험용(화면 함수는 감싼 범위 안에 있음)
