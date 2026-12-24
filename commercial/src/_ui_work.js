/* ══════════ 업무 · 할 일(3.46.0) ══════════
   설계 방향 v0.2의 「할 일」: 결재 · 사후 보고 · 회람 · 수신 · 확인할 문서 · 스케줄 수령 확인 · 교대 요청 · 권한 승인을 한 화면에.
   급한 것(곧 시작하는 근무의 수령 확인 · 교대 요청 · 하루 넘게 기다린 결재/수신)은 맨 위 「먼저 처리할 것」으로 모음. 서버 한 번 부름(gw/inbox).
   Garrula 계정으로 로그인해야 씀(새 시스템의 자료는 모두 서버에 있음). 드롭다운 없이 단추와 칩만 */
const WK={d:null,busy:0,seq:0,err:''};
const wkDay=['일','월','화','수','목','금','토'];
const wkT=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getMonth()+1)}/${z(d.getDate())}(${wkDay[d.getDay()]}) ${z(d.getHours())}:${z(d.getMinutes())}`;};
const wkAgo=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));if(SDL.lang==='en')return m<1?'Just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago';return m<1?'방금 전':m<60?m+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전';};
const wkSpan=(s,e)=>{const a=wkT(s),b=wkT(e),i=a.indexOf(' ');return a.slice(0,i)===b.slice(0,i)?`${a} ~ ${b.slice(i+1)}`:`${a} ~ ${b}`;};
const wkWho=id=>{const p=apvU(id);return p?esc(p.nm)+(p.ttl?' '+esc(SDL.lang==='en'?({'파트장':'Section lead','사원':'Staff','과장':'Manager'}[p.ttl]||p.ttl):p.ttl):''):'(알 수 없는 사용자)';},wkDept=id=>{const p=apvU(id);return p&&p.dept?' · '+esc(p.dept):'';};
function wkBadge(n){const b=$('wkN');if(!b)return;b.hidden=!n;b.textContent=n>99?'99+':String(n||'');}
async function wkPoll(){if(!GS.on||document.visibilityState!=='visible')return;const r=await gApi('GET','gw/todo');if(r.ok)wkBadge(r.n);}
setInterval(wkPoll,60000);setTimeout(wkPoll,5000);
function wkOpen(){wkRender();if(GS.on)wkLoad();}
function wkAfter(){if(!$('pWk').hidden)wkLoad();else wkPoll();if(typeof gwAfter==='function')gwAfter();}
async function wkLoad(){if(!GS.on)return;const k=++WK.seq;WK.busy=1;wkRender();const r=await gApi('GET','gw/inbox');if(k!==WK.seq)return;WK.busy=0;
  if(!r.ok){WK.err=r.err||'불러오지 못했습니다.';wkRender();return;}WK.err='';WK.d=r;wkBadge(r.n);wkRender();if(typeof gwSideSync==='function')gwSideSync();}
/* 서식 있는 본문(서버가 정해진 덩어리만 받음) → HTML. 글은 모두 esc */
const WKC={R:'rxR',B:'rxB',G:'rxG',O:'rxO',M:'rxM'};   // 3.46.0 편집기: 색 · 크기 · 형광 · 취소선(서버 gwMk와 같은 글자)
function wkRuns(a){return (Array.isArray(a)?a:[a]).map(x=>{const s=typeof x==='string'?x:x&&x[0]||'',m=Array.isArray(x)?x[1]||'':'';let h=esc(s).replace(/\n/g,'<br>');if(m.includes('s'))h=`<s>${h}</s>`;if(m.includes('u'))h=`<u>${h}</u>`;if(m.includes('i'))h=`<i>${h}</i>`;if(m.includes('b'))h=`<b>${h}</b>`;
  const c=[...m].find(ch=>WKC[ch]),z=m.includes('L')?'rxL':m.includes('S')?'rxS':'';if(c||z)h=`<span class="${[c?WKC[c]:'',z].filter(Boolean).join(' ')}">${h}</span>`;if(m.includes('Y'))h=`<mark class="rxY">${h}</mark>`;return h;}).join('');}
function wkList(k){const T=k.t,L=k.lv||[];let h='',d=-1;k.x.forEach((it,i)=>{const lv=Math.max(0,Math.min(L[i]||0,d+1));if(lv>d){while(d<lv){d++;h+=`<${T} class="lv${d}">`;}}else{h+='</li>';while(d>lv){h+=`</${T}></li>`;d--;}}h+=`<li>${wkRuns(it)}`;});h+='</li>';while(d>0){h+=`</${T}></li>`;d--;}return h+`</${T}>`;}
function wkRich(body){const B=body&&Array.isArray(body.b)?body.b:[];return B.map(k=>{const cl=[k.al==='c'||k.al==='r'||k.al==='j'?'al-'+k.al:'',k.t==='p'&&k.ind?'ind'+k.ind:''].filter(Boolean).join(' '),al=cl?` class="${cl}"`:'';
  if(k.t==='p')return `<p${al}>${wkRuns(k.x)||'&nbsp;'}</p>`;if(k.t==='h1'||k.t==='h2'||k.t==='h3')return `<${k.t}${al}>${wkRuns(k.x)}</${k.t}>`;
  if(k.t==='ul'||k.t==='ol')return wkList(k);
  if(k.t==='tbl'){const R=k.x||[];return `<table>${R.map((r,i)=>`<tr>${r.map(c=>i===0&&k.hd?`<th>${wkRuns(c)}</th>`:`<td>${wkRuns(c)}</td>`).join('')}</tr>`).join('')}</table>`;}
  if(k.t==='hr')return '<hr>';return '';}).join('');}
/* 한 줄 */
const wkRow=(tag,title,meta,btns,key)=>`<div class="wkrow"${key?` data-k="${esc(key)}"`:''}><div class="wkm"><b>${tag?`<span class="wktag">${esc(tag)}</span>`:''}${title}</b><small>${meta}</small></div><div class="wka">${btns}</div></div>`;
const wkBtn=(act,id,label,pri,extra)=>`<button class="btn${pri?' pri':''}" data-act="${act}" data-id="${esc(id)}"${extra||''}>${label}</button>`;
function wkItems(d){const now=Date.now(),H=3600e3,rd=x=>String(x.rdept||'')[0]==='@'?tL('개인 수신','To me'):esc(x.rdept),docT=x=>`${esc(x.fnm)} — ${esc(x.ttl)}`,L=[];
  for(const x of d.apv)L.push({sec:'apv',urg:now-x.u>24*H?'24시간 경과':'',key:'apv:'+x.id,html:(u)=>wkRow(u,docT(x),`${tL("기안","Submitted by")} ${wkWho(x.by)}${wkDept(x.by)} · ${esc(x.no)} · ${wkAgo(x.u)}`,wkBtn('open',x.id,tL('결재','Review'),1))});
  for(const x of d.recv)L.push({sec:'recv',urg:x.rst==='new'&&now-x.at>24*H?'접수 대기':'',key:'recv:'+x.rid,html:(u)=>wkRow(u,docT(x),x.rst==='new'?`${rd(x)} 수신 · 기안 ${wkWho(x.by)}${wkDept(x.by)} · ${wkAgo(x.at)}`:`본인 담당 · ${rd(x)} · ${esc(x.no)}`,
    x.rst==='new'?wkBtn('open',x.id,'열람')+wkBtn('rAcc',x.rid,'접수',1)+wkBtn('rBack',x.rid,'반송'):wkBtn('open',x.id,'열람')+wkBtn('rDone',x.rid,'처리 완료',1))});
  for(const x of d.post)L.push({sec:'post',key:'post:'+x.id,html:(u)=>wkRow(u,docT(x),`${wkWho(x.by2)}님 대결 처리 · ${wkAgo(x.at)}`,wkBtn('open',x.id,'열람')+wkBtn('postOk',x.id,'후결 확인',1))});
  for(const x of d.circ)L.push({sec:'circ',key:'circ:'+x.id,html:(u)=>wkRow(u,docT(x),`${tL("회람","Circulated by")} ${wkWho(x.from)}${wkDept(x.from)} · ${wkAgo(x.at)}`,wkBtn('circ',x.id,'열람',1))});
  for(const x of d.doc)L.push({sec:'doc',key:'doc:'+x.id,html:(u)=>wkRow(u,`${esc(x.space)} — ${esc(x.ttl)}`,tL(`${x.rev}판 · ${x.rev>1?'개정':'제정'} ${wkAgo(x.at)}`,`Rev. ${x.rev} · ${x.rev>1?'Updated':'Issued'} ${wkAgo(x.at)}`),wkBtn('doc',x.id,'열람 확인',1))});
  for(const x of d.ack)L.push({sec:'ack',urg:x.st==='cancel'?'취소':x.s-now<48*H?'시작 임박':'',key:'ack:'+x.id,html:(u)=>wkRow(u,`${x.st==='cancel'?'[취소] ':''}${esc(x.code||'근무')} · ${esc(x.pos)}`,wkSpan(x.s,x.e),wkBtn('ack',x.id,'스케줄 확인',1))});
  for(const x of d.swap)L.push({sec:'swap',urg:x.a&&x.a.s-now<72*H?'시작 임박':'',key:'swap:'+x.id,html:(u)=>wkRow(u,`근무 교환 요청 — ${wkWho(x.from)}`,`${x.a?esc(x.a.code)+' '+wkT(x.a.s):''}${x.b?' ↔ 본인 근무 '+esc(x.b.code)+' '+wkT(x.b.s):' — 근무 인수'}${x.why?' · '+esc(x.why):''}`,wkBtn('swOk',x.id,'수락',1)+wkBtn('swNo',x.id,'거절'))});
  for(const x of d.res||[])L.push({sec:'res',urg:x.s-now<24*H?'시작 임박':'',key:'res:'+x.id,html:(u)=>wkRow(u,`${esc(x.nm)} — ${esc(x.ttl)}`,`${wkWho(x.uid)}${wkDept(x.uid)} · ${wkSpan(x.s,x.e)}`,wkBtn('resOk',x.id,'승인',1)+wkBtn('resNo',x.id,'반려'))});   // 판 15: 내가 승인할 자원 예약
  if(d.acl)L.push({sec:'acl',key:'acl',html:(u)=>wkRow(u,`급여 권한 승인 요청 ${d.acl}건`,'급여 담당 책임자 승인 대기',wkBtn('adm','','관리자 화면',1))});
  return L;}
const WKSEC=[['apv','결재 대기'],['recv','수신 문서'],['post','후결 문서'],['circ','회람 문서'],['doc','열람 확인'],['ack','스케줄 확인(Acknowledge)'],['swap','근무 교환 요청'],['res','자원 예약 승인'],['acl','권한 승인']];
function wkRender(){const box=$('wkMain');if(!box)return;const tday=$('wkDate');if(tday)tday.textContent=wkT(Date.now()).slice(0,9);
  if(!GS.on){box.innerHTML=`<div class="wksec"><div class="wkempty">그룹웨어는 Garrula 계정으로 로그인한 후 이용할 수 있습니다.<br><br><button class="btn pri" data-act="login">Garrula 로그인</button></div></div>`;$('wkSum').innerHTML='';return;}
  if(WK.err&&!WK.d){box.innerHTML=`<div class="wksec"><div class="wkempty">${esc(WK.err)}<br><br><button class="btn" data-act="reload">새로 고침</button></div></div>`;return;}
  if(!WK.d){box.innerHTML=`<div class="wksec"><div class="wkempty">불러오는 중…</div></div>`;return;}
  const L=wkItems(WK.d),U=L.filter(x=>x.urg),N={};L.forEach(x=>N[x.sec]=(N[x.sec]||0)+1);
  $('wkSum').innerHTML=L.length?`${U.length?`<span class="wkpill urg">긴급 ${U.length}</span>`:''}<span class="wkpill">전체 ${L.length}</span>`:'';
  if(!L.length){box.innerHTML=`<div class="wksec"><div class="wkempty"><b>미결 업무가 없습니다.</b><br>결재 · 회람 · 수신 문서 · 열람 확인 · 확정된 근무 스케줄이 이곳에 표시됩니다.</div></div>`;return;}
  let h='';if(U.length)h+=`<section class="wksec urg"><h3>긴급 <span class="wkn">${U.length}</span></h3>${U.map(x=>x.html(x.urg)).join('')}</section>`;
  for(const [k,nm] of WKSEC){const R=L.filter(x=>x.sec===k&&!x.urg);if(!R.length)continue;
    h+=`<section class="wksec"><h3>${nm} <span class="wkn">${N[k]}</span>${k==='ack'&&WK.d.ack.length>1?wkBtn('ackAll','','일괄 스케줄 확인'):''}</h3>${R.map(x=>x.html('')).join('')}</section>`;}
  box.innerHTML=h;}
/* 동작 */
async function wkDo(r,okMsg){if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return false;}if(okMsg)noticeMsg(okMsg);msgDlgX();await wkLoad();return true;}
function wkPickDlg(x){const M=x.mem||[],me=GS.me||{};let pick=M.some(p=>p.id===me.id)?me.id:(M[0]||{}).id||'';
  msgDlg('수신 문서 접수',`<p><b>${esc(x.fnm)} — ${esc(x.ttl)}</b><br><small class="msg">${esc(x.rdept)} 수신 · ${esc(x.no)}</small></p><p class="msg">담당자를 지정하여 접수합니다. 담당자는 문서를 확인한 후 처리를 완료합니다.</p>
    <div class="wkchips" id="wkPk">${M.map(p=>`<button class="wkpick" data-id="${esc(p.id)}" aria-pressed="${p.id===pick}">${esc(p.nm)}${p.ttl?` <small>${esc(p.ttl)}</small>`:''}</button>`).join('')||'<span class="msg">부서원이 없습니다.</span>'}</div>
    <label class="fld fgrow"><span>메모(선택)</span><input id="wkMemo" maxlength="200" placeholder="담당자 전달 사항"></label><div class="mgdf"><button class="btn pri" id="wkGo"${M.length?'':' disabled'}>접수</button></div>`,el=>{
    el.querySelector('#wkPk').addEventListener('click',e=>{const b=e.target.closest('.wkpick');if(!b)return;pick=b.dataset.id;el.querySelectorAll('.wkpick').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));});
    el.querySelector('#wkGo').addEventListener('click',async()=>wkDo(await gApi('POST',`gw/recv/${gE(x.rid)}/accept`,{owner:pick,memo:el.querySelector('#wkMemo').value}),'접수되었습니다.'));});}
function wkMemoDlg(title,lead,label,btn,need,go){msgDlg(title,`<p class="msg">${lead}</p><label class="fld fgrow"><span>${label}</span><input id="wkMemo" maxlength="200"></label><div class="mgdf"><span class="msg" id="wkM"></span><button class="btn pri" id="wkGo">${btn}</button></div>`,el=>{
  el.querySelector('#wkGo').addEventListener('click',async()=>{const v=el.querySelector('#wkMemo').value.trim();if(need&&v.length<2){el.querySelector('#wkM').textContent='2자 이상 입력하십시오.';return;}await go(v);});});}
async function wkDocDlg(id){const r=await gApi('GET','doc/pages/'+gE(id));if(!r.ok){noticeMsg(r.err||'문서를 열지 못했습니다.',1);return;}const p=r.page,F=r.files||[];
  msgDlg(p.ttl,`<p class="msg">${p.rev}판${p.note?' · '+esc(p.note):''}${p.pubT?' · '+wkT(p.pubT):''}</p><div class="wkdoc">${wkRich(p.body)}</div>
    ${F.length?`<h4>첨부</h4><ul class="wkfiles">${F.map(f=>`<li>${r.can.dl?`<button class="btn sm" data-f="${esc(f.id)}">${esc(f.nm)}</button>`:esc(f.nm)+' <small class="msg">(다운로드 제한)</small>'} <small class="msg">${Math.max(1,Math.round(f.size/1024))} KB</small></li>`).join('')}</ul>`:''}
    <div class="mgdf">${r.can.ack?'<button class="btn pri" id="wkAck">열람 확인</button>':'<span class="msg">열람 확인이 완료된 문서입니다.</span>'}</div>`,el=>{
    el.querySelectorAll('[data-f]').forEach(b=>b.addEventListener('click',async()=>{const x=await gApi('POST',`doc/pages/${gE(id)}/dl/${gE(b.dataset.f)}`);if(!x.ok){noticeMsg(x.err||'다운로드하지 못했습니다.',1);return;}location.href='/api/g/'+x.url;}));
    const a=el.querySelector('#wkAck');if(a)a.addEventListener('click',async()=>wkDo(await gApi('POST',`doc/pages/${gE(id)}/ack`),'확인되었습니다.'));});}
async function wkAct(b){const act=b.dataset.act,id=b.dataset.id||'',d=WK.d||{};
  if(act==='login'){go('msg');return;}if(act==='new'){go('rq');return;}if(act==='deleg'){if(GS.on)apvDelegDlg();else go('msg');return;}if(act==='reload'){wkLoad();return;}if(act==='adm'){go('adm');return;}
  if(act==='open'){apvDocDlg(id);return;}
  if(act==='circ'){await apvDocDlg(id);await gApi('GET','gw/docs/'+gE(id));wkLoad();return;}   // 회람은 열면 읽음
  if(act==='doc'){wkDocDlg(id);return;}
  if(act==='postOk'){wkDo(await gApi('POST',`gw/docs/${gE(id)}/post`),'후결 확인되었습니다.');return;}
  if(act==='rAcc'){const x=(d.recv||[]).find(r=>r.rid===id);if(x)wkPickDlg(x);return;}
  if(act==='rBack'){wkMemoDlg('수신 문서 반송','소관 부서가 아닌 경우 사유를 입력하여 반송합니다. 기안자에게 통보됩니다.','반송 사유','반송',1,async v=>wkDo(await gApi('POST',`gw/recv/${gE(id)}/back`,{memo:v}),'반송되었습니다.'));return;}
  if(act==='rDone'){wkMemoDlg('처리 완료','처리 결과를 입력하면 기안자에게 함께 통보됩니다.','처리 결과(선택)','처리 완료',0,async v=>wkDo(await gApi('POST',`gw/recv/${gE(id)}/done`,{memo:v}),'처리 완료되었습니다.'));return;}
  if(act==='ack'||act==='ackAll'){const ids=act==='ack'?[id]:(d.ack||[]).map(x=>x.id);wkDo(await gApi('POST','crew/ack',{ids}),ids.length>1?`근무 ${ids.length}건이 스케줄 확인되었습니다.`:'확인되었습니다.');return;}
  if(act==='resOk'){wkDo(await gApi('POST',`res/books/${gE(id)}/ok`,{}),'예약이 승인되었습니다.');return;}
  if(act==='resNo'){wkMemoDlg('자원 예약 반려','반려 사유는 예약자에게 통보됩니다.','반려 사유','반려',1,async v=>wkDo(await gApi('POST',`res/books/${gE(id)}/rej`,{memo:v}),'반려되었습니다.'));return;}
  if(act==='swOk'){if(!await ask('근무 교환 요청을 수락하시겠습니까?\n스케줄 담당자 승인 후 근무가 변경됩니다.'))return;wkDo(await gApi('POST',`crew/swaps/${gE(id)}/accept`),'수락되었습니다. 스케줄 담당자 승인 대기 중입니다.');return;}
  if(act==='swNo'){if(!await ask('근무 교환 요청을 거절하시겠습니까?'))return;wkDo(await gApi('POST',`crew/swaps/${gE(id)}/decline`),'거절되었습니다.');return;}}
document.addEventListener('click',e=>{const b=e.target.closest('#pWk [data-act]');if(b)wkAct(b);});
/* 메신저 창(결재 문서 · 문서 읽기에 씀)은 Garrula 화면 안에 있어, 다른 화면에서 열면 보이지 않음 → 문서 맨 아래로 옮겨 어느 화면에서나 보이게(모양 · 동작은 그대로) */
{const mg=$('mgDlg');if(mg&&mg.parentNode!==document.body)document.body.appendChild(mg);}
