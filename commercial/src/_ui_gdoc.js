/* ══════════ 그룹웨어 · 문서(사규 · 매뉴얼 · 부서 문서)와 조직도(3.46.0) ══════════
   문서: 서버 doc/*(판 14) — 묶음(사규 · 교범 · 부서 문서 …) → 문서 목록(상위 · 하위 문서) → 읽기(공개된 판 · 개정 사유 · 첨부 · 읽고 확인 · 판 기록).
   관리자: 등록 · 수정(문서 편집기) · 저장(판 누적) · 게시(사규 · 교범은 개정 사유) · 폐지/폐지 취소 · 삭제 · 조회 현황 · 첨부 업로드.
   같이 고치는 중이면 알림(2분 표시), 그 사이 남이 저장했으면 최신 판을 보여 주고 합치게 함.
   조직도: 본부 → 부서 나무 + 부서원(직책 · 부서장 표시) + 이름 · 부서로 찾기. 화면 글자는 한/영 문구표 */
Object.assign(TX.ko,{'gd.ttl':'사규 · 매뉴얼','gd.q':'문서 검색(2자 이상)','gd.new':'등록','gd.empty':'등록된 문서가 없습니다.','gd.pick':'왼쪽에서 분류를, 가운데에서 문서를 선택하면 여기에 표시됩니다.','gd.k.rule':'사규','gd.k.manual':'교범 · 매뉴얼','gd.k.wiki':'문서','gd.k.ctr':'계약',
  'gd.st.pub':'게시','gd.st.draft':'작성 중','gd.st.old':'폐지','gd.rev':'{0}판','gd.est':'제정','gd.amd':'개정','gd.need':'열람 확인 필요','gd.acked':'열람 확인 완료','gd.ack':'열람 확인','gd.edit':'수정','gd.vers':'개정 이력','gd.reads':'조회 현황','gd.old':'폐지','gd.live':'폐지 취소','gd.del':'삭제',
  'gd.files':'첨부 파일','gd.fileLim':'파일당 1.5MB · 문서당 30개까지','gd.up':'파일 첨부','gd.noDl':'다운로드 제한','gd.save':'저장','gd.pub':'게시','gd.cancel':'취소','gd.tt':'제목','gd.optAck':'열람 확인 요청','gd.optDl':'첨부 파일 다운로드 허용','gd.tags':'검색 키워드(쉼표로 구분)','gd.parent':'상위 문서',
  'gd.note':'개정 사유','gd.noteQ':'게시하면 이 판이 열람자에게 공개됩니다. 개정 사유를 입력하십시오(최초 게시는 「제정」).','gd.saved':'저장되었습니다({0}판).','gd.pubd':'게시되었습니다.','gd.editing':'{0}님이 수정 중입니다.','gd.conflict':'{0}님이 먼저 저장하였습니다. 최신 판을 불러왔으니 변경 내용을 확인한 후 다시 수정하십시오.',
  'gd.cur':'현행','gd.view':'보기','gd.restore':'이 판으로 복원','gd.readN':'조회 {0}명 · 열람 확인 {1}명','gd.dlN':'다운로드 이력','gd.top':'(최상위)','gd.oldQ':'이 문서를 폐지하시겠습니까? 폐지된 문서도 열람은 가능합니다.','gd.delQ':'이 문서를 삭제하시겠습니까?',
  'og.ttl':'조직도','og.q':'이름 · 부서 · 직책 검색','og.n':'{0}명','og.head':'부서장','og.all':'전체','og.none':'해당 인원이 없습니다.'});
Object.assign(TX.en,{'gd.ttl':'Rules · Manuals','gd.q':'Search documents (2+ characters)','gd.new':'New','gd.empty':'No documents.','gd.pick':'Select a category on the left and a document in the middle.','gd.k.rule':'Rules','gd.k.manual':'Manuals','gd.k.wiki':'Documents','gd.k.ctr':'Contracts',
  'gd.st.pub':'Published','gd.st.draft':'Draft','gd.st.old':'Retired','gd.rev':'Rev. {0}','gd.est':'Enacted','gd.amd':'Amended','gd.need':'To confirm','gd.acked':'Confirmed','gd.ack':'I have read this','gd.edit':'Edit','gd.vers':'History','gd.reads':'Read status','gd.old':'Retire','gd.live':'Restore','gd.del':'Delete',
  'gd.files':'Attachments','gd.fileLim':'Up to 1.5 MB per file · 30 per document','gd.up':'Attach files','gd.noDl':'Download disabled','gd.save':'Save','gd.pub':'Publish','gd.cancel':'Stop editing','gd.tt':'Title','gd.optAck':'Ask readers to confirm','gd.optDl':'Readers may download attachments','gd.tags':'Search keywords (comma separated)','gd.parent':'Parent document',
  'gd.note':'Reason for change','gd.noteQ':'Publishing shows this revision to readers. Enter the reason for the change (first publication: “Enacted”).','gd.saved':'Saved (rev. {0}).','gd.pubd':'Published.','gd.editing':'{0} is editing this page now.','gd.conflict':'{0} saved in the meantime. The latest revision is loaded — check the changes and edit again.',
  'gd.cur':'Live','gd.view':'View','gd.restore':'Restore this revision','gd.readN':'Opened by {0} · confirmed by {1}','gd.dlN':'Download log','gd.top':'(top level)','gd.oldQ':'Retire this document? Retired documents remain readable.','gd.delQ':'Delete this document?',
  'og.ttl':'Organization','og.q':'Search name, department or title','og.n':'{0} people','og.head':'Head','og.all':'All','og.none':'No people.'});
const GD={nf:[],spaces:null,can:{},sp:'',rows:null,canW:0,sel:'',page:null,mode:'read',q:'',hits:null,seq:0,lk:0,tgt:'gdPv'};
const gdWide=()=>matchMedia('(min-width:1280px)').matches;
async function gdOpen(){const side=$('gdSide');if(!side)return;if(!GS.on){side.hidden=true;$('gdList').innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-gd="login">${tx('gw.loginBtn')}</button></div>`;return;}
  side.hidden=false;const r=await gApi('GET','doc/spaces');GD.spaces=r.ok?r.rows||[]:[];GD.can=r.ok?r.can||{}:{};if(!GD.sp||!GD.spaces.some(s=>s.id===GD.sp))GD.sp=(GD.spaces[0]||{}).id||'';gdSide();gdShow();if(GD.sp)gdLoad();else gdList();}
function gdSide(){const s=$('gdSide');s.innerHTML=`<input class="gwq gdq" id="gdQ" type="search" placeholder="${esc(tx('gd.q'))}" value="${esc(GD.q)}" aria-label="${esc(tx('gd.q'))}"><nav class="gwnav">${(GD.spaces||[]).map(x=>`<button data-gd="sp" data-id="${esc(x.id)}" aria-current="${!GD.hits&&GD.sp===x.id}">${gwIc(x.kind==='rule'?'book':x.kind==='manual'?'doc':x.kind==='ctr'?'pen':'folder')}<span>${esc(x.nm)}</span><small class="gdk">${tx('gd.k.'+x.kind)}</small></button>`).join('')}</nav>`;}
function gdShow(){const pv=$('gdPv');pv.hidden=!gdWide();document.querySelector('#pGd .gwlay').classList.toggle('pv',!pv.hidden);if(!GD.sel&&!pv.hidden)pv.innerHTML=`<div class="gwpv0">${gwIc('book')}<p>${tx('gd.pick')}</p></div>`;}
async function gdLoad(){const k=++GD.seq;GD.rows=null;GD.hits=null;gdList();const r=await gApi('GET','doc/pages?space='+gE(GD.sp));if(k!==GD.seq)return;GD.rows=r.ok?r.rows||[]:[];GD.canW=r.ok&&r.can?r.can.write:0;gdList();}
function gdTree(rows){const by={},out=[];rows.forEach(r=>(by[r.parent||'']=by[r.parent||'']||[]).push(r));const walk=(p,d)=>{(by[p]||[]).sort((a,b)=>a.ord-b.ord||a.ttl.localeCompare(b.ttl)).forEach(r=>{out.push([r,d]);if(d<6)walk(r.id,d+1);});};walk('',0);
  rows.forEach(r=>{if(!out.some(o=>o[0]===r))out.push([r,0]);});return out;}
function gdList(){const el=$('gdList'),sp=(GD.spaces||[]).find(x=>x.id===GD.sp);if(!el)return;$('gdTtl').textContent=GD.hits?tx('gd.q').replace(/\(.*\)/,'').trim():sp?sp.nm:tx('gd.ttl');$('gdNew').hidden=!(GD.canW&&!GD.hits);
  if(GD.hits){el.innerHTML=GD.hits.length?`<div class="gwrows">${GD.hits.map(h=>{const s=(GD.spaces||[]).find(x=>x.id===h.space);return `<div class="gwrow${GD.sel===h.id?' sel':''}"><button class="gwrb gdrb" data-gd="pg" data-id="${esc(h.id)}"><span class="gwrm"><small>${esc(s?s.nm:'')}</small><b>${esc(h.ttl)}</b></span><span class="gwrt">${gwDay(h.pubT)}</span></button></div>`;}).join('')}</div>`:`<div class="gwempty"><p>${tx('gw.empty')}</p></div>`;return;}
  if(!GD.rows){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}if(!GD.rows.length){el.innerHTML=`<div class="gwempty">${gwIc('book')}<p>${tx('gd.empty')}</p></div>`;return;}
  el.innerHTML=`<div class="gwrows">${gdTree(GD.rows).map(([r,d])=>{const need=r.ack&&r.st==='pub'&&r.pubRev>0&&r.myAck<r.pubRev;return `<div class="gwrow${GD.sel===r.id?' sel':''}"><button class="gwrb gdrb" data-gd="pg" data-id="${esc(r.id)}" style="padding-left:${18+d*18}px"><span class="gwrm"><small>${tx('gd.rev',r.pubRev||r.rev)}${r.st!=='pub'?' · '+tx('gd.st.'+r.st):''}</small><b>${d?'└ ':''}${esc(r.ttl)}</b></span><span class="gwrt">${need?`<span class="gwtag new">${tx('gd.need')}</span>`:''}${gwDay(r.pubT||r.u)}</span></button></div>`;}).join('')}</div>`;}
/* 읽기 */
async function gdPage(id,pub){GD.sel=id;GD.mode='read';gdLock(0);const wide=gdWide()&&!$('pGd').hidden;GD.tgt=wide?'gdPv':'gdPvM';document.querySelectorAll('#gdList .gwrow').forEach(r=>r.classList.toggle('sel',r.querySelector('[data-id]').dataset.id===id));
  const r=await gApi('GET','doc/pages/'+gE(id)+(pub?'?pub=1':''));if(GD.sel!==id)return;if(!r.ok){noticeMsg(r.err||'문서를 열지 못했습니다.',1);return;}GD.page=r;if(!wide)msgDlg(r.page.ttl,'<div id="gdPvM" class="gwpvm"></div>',()=>gdDraw());else gdDraw();}
function gdDraw(){const pv=$(GD.tgt);if(!pv||!GD.page)return;const r=GD.page,p=r.page,c=r.can||{},sp=(GD.spaces||[]).find(x=>x.id===p.space)||{},F=r.files||[];if(GD.mode==='edit')return gdEditDraw();
  const stp=`<span class="gwpill p-${p.st==='pub'?'done':p.st==='old'?'wd':'tmp'}">${tx('gd.st.'+p.st)}</span>`;
  pv.innerHTML=`<article class="gwdoc gdoc"><div class="gwdh">${stp}<span class="msg">${esc(sp.nm||'')} · ${tx('gd.rev',p.rev)}${r.work?'':''}</span><span class="gwsp"></span>${c.write?`<button class="btn sm" data-gd="edit">${tx('gd.edit')}</button>`:''}<button class="btn sm" data-gd="vers">${tx('gd.vers')}</button>${c.write?`<button class="btn sm" data-gd="reads">${tx('gd.reads')}</button>`:''}<button class="gwx" data-gd="pvx" aria-label="${esc(tx('gw.d.close'))}">✕</button></div>
    ${(r.editing||[]).length?`<p class="gdwarn">${tx('gd.editing',esc(r.editing.map(x=>x.nm).join(', ')))}</p>`:''}
    <h2>${esc(p.ttl)}</h2><p class="gwwho"><span class="msg">${p.pubT?`${tx(p.rev>1?'gd.amd':'gd.est')} ${apvDt(p.pubT)}`:tx('gd.st.draft')}${p.note?' · '+esc(p.note):''}${p.ack?` · ${p.myAck>=p.pubRev&&p.pubRev?tx('gd.acked'):tx('gd.need')}`:''}</span></p>
    ${r.work&&p.pubRev&&p.pubRev!==p.rev?`<p class="gdwarn">작성 중인 ${p.rev}판입니다(현행 ${p.pubRev}판). <button class="gwlink" data-gd="pubview">현행 판 보기</button></p>`:''}
    <div class="wkdoc gdbody">${wkRich(p.body)}</div>
    ${F.length||c.write?`<h4>${tx('gd.files')}</h4><div class="gwfiles">${F.map(f=>`${c.dl?`<button class="appl" data-gd="dl" data-id="${esc(f.id)}">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round(f.size/1024))} KB</small></button>`:`<span class="appl">📎 ${esc(f.nm)} <small>${tx('gd.noDl')}</small></span>`}${c.write?`<button class="gwlink" data-gd="fdel" data-id="${esc(f.id)}">✕</button>`:''}`).join('')}${c.write?`<label class="btn sm">${tx('gd.up')}<input type="file" id="gdFile" multiple hidden></label>`:''}</div>`:''}
    ${c.ack?`<div class="gwab gwab2"><button class="btn pri" data-gd="ack">${tx('gd.ack')}</button></div>`:''}
    ${c.write?`<div class="gwab gwab2">${p.st==='pub'?`<button class="btn" data-gd="old">${tx('gd.old')}</button>`:p.st==='old'?`<button class="btn" data-gd="live">${tx('gd.live')}</button>`:''}<button class="btn" data-gd="del">${tx('gd.del')}</button>${p.st!=='old'&&p.rev!==p.pubRev?`<button class="btn pri" data-gd="pub">${tx('gd.pub')}</button>`:''}</div>`:''}
    <div id="gdX"></div></article>`;}
/* 등록 · 수정 */
function gdEditDraw(){const pv=$(GD.tgt),r=GD.page||{page:{ttl:'',body:{b:[]},ack:0,dl:1,tags:'',parent:''},files:[]},p=r.page,isNew=!p.id;
  const par=(GD.rows||[]).filter(x=>x.id!==p.id);
  pv.innerHTML=`<article class="gwdoc gdoc gded"><div class="gwdh"><span class="gwpill p-tmp">${isNew?tx('gd.new'):tx('gd.edit')+' · '+tx('gd.rev',p.rev)}</span><span class="gwsp"></span><button class="btn sm" data-gd="cancel">${tx('gd.cancel')}</button><button class="btn sm pri" data-gd="save">${tx('gd.save')}</button></div>
    ${(r.editing||[]).length?`<p class="gdwarn">${tx('gd.editing',esc(r.editing.map(x=>x.nm).join(', ')))}</p>`:''}
    <label class="rqfld rqw rqtt"><span class="rqlb">${tx('gd.tt')}</span><input id="gdT" maxlength="80" value="${esc(p.ttl)}"></label>
    ${sedHtml('gdbody',p.body&&p.body.b&&p.body.b.length?p.body:null,tx('gd.tt'),{})}
    <div class="rqfld rqw gdef"><span class="rqlb">${tx('gd.files')}</span><div class="gwfiles" id="gdEF">${gdEFiles()}</div></div>
    <div class="gdopts"><div class="wkchips"><button class="wkpick" data-gd="opt" data-k="ack" aria-pressed="${!!p.ack}">${tx('gd.optAck')}</button><button class="wkpick" data-gd="opt" data-k="dl" aria-pressed="${p.dl!==0}">${tx('gd.optDl')}</button></div>
      <label class="rqfld rqw"><span class="rqlb">${tx('gd.tags')}</span><input id="gdTags" maxlength="80" value="${esc(p.tags||'')}"></label>
      ${par.length?`<div class="rqfld rqw"><span class="rqlb">${tx('gd.parent')}</span><div class="wkchips" id="gdPar"><button class="wkpick" data-gd="par" data-id="" aria-pressed="${!p.parent}">${tx('gd.top')}</button>${par.slice(0,40).map(x=>`<button class="wkpick" data-gd="par" data-id="${esc(x.id)}" aria-pressed="${p.parent===x.id}">${esc(x.ttl)}</button>`).join('')}</div></div>`:''}</div>
    <p class="msg" id="gdM"></p></article>`;}
/* 등록 · 수정 화면의 첨부: 이미 등록된 문서는 바로 첨부, 새 문서는 저장할 때 함께 첨부 */
function gdEFiles(){const p=(GD.page&&GD.page.page)||{},F=p.id?(GD.page.files||[]):GD.nf;return F.map(f=>`<span class="appl">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round(f.size/1024))} KB</small><button data-gd="efdel" data-id="${esc(f.id)}" aria-label="${esc(tx('gd.del'))}">✕</button></span>`).join('')+`<label class="btn sm">${tx('gd.up')}<input type="file" id="gdFileE" multiple hidden></label><small class="msg">${tx('gd.fileLim')}</small>`;}
async function gdEUpload(files){const p=(GD.page&&GD.page.page)||{},ids=[];for(const f of files){if(f.size>1500000){noticeMsg(`「${f.name}」은(는) 허용 용량을 초과합니다.`,1);continue;}const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gApi('POST','gw/files',{nm:f.name,b64});if(r.ok){ids.push(r.id);if(!p.id)GD.nf.push({id:r.id,nm:r.nm,size:r.size});}else noticeMsg(r.err||`「${f.name}」을(를) 업로드하지 못했습니다.`,1);}
  if(p.id&&ids.length){const r=await gApi('POST',`doc/pages/${gE(p.id)}/files`,{files:ids});if(!r.ok)noticeMsg(r.err||'첨부하지 못했습니다.',1);else GD.page.files=r.files||GD.page.files;}const el=$('gdEF');if(el)el.innerHTML=gdEFiles();}
async function gdLock(on){clearInterval(GD.lk);GD.lk=0;const p=GD.page&&GD.page.page;if(!p||!p.id)return;if(on){const ping=async()=>{const r=await gApi('POST',`doc/pages/${gE(p.id)}/edit`,{});if(r.ok&&GD.page){GD.page.editing=r.editing||[];const w=document.querySelector(`#${GD.tgt} .gdwarn`);if(!w&&r.editing&&r.editing.length&&GD.mode==='edit'){const h=document.querySelector(`#${GD.tgt} .gwdh`);if(h)h.insertAdjacentHTML('afterend',`<p class="gdwarn">${tx('gd.editing',esc(r.editing.map(x=>x.nm).join(', ')))}</p>`);}}};ping();GD.lk=setInterval(ping,60000);}else gApi('POST',`doc/pages/${gE(p.id)}/edit`,{off:1});}
async function gdSave(){const p=(GD.page&&GD.page.page)||{},m=$('gdM'),ttl=$('gdT').value.trim(),ed=document.querySelector(`#${GD.tgt} .sedarea`),body=sedBlocks(ed),opt=k=>document.querySelector(`#${GD.tgt} [data-gd="opt"][data-k="${k}"]`).getAttribute('aria-pressed')==='true',par=document.querySelector(`#${GD.tgt} [data-gd="par"][aria-pressed="true"]`);
  const pl={ttl,body,tags:$('gdTags').value,ack:opt('ack')?1:0,dl:opt('dl')?1:0};if(par)pl.parent=par.dataset.id;
  if(!p.id){const r=await gApi('POST','doc/pages',Object.assign({space:GD.sp},pl));if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}if(GD.nf.length){const f=await gApi('POST',`doc/pages/${gE(r.id)}/files`,{files:GD.nf.map(x=>x.id)});if(!f.ok)noticeMsg(f.err||'첨부하지 못했습니다.',1);}GD.nf=[];noticeMsg(tx('gd.saved',r.rev));await gdLoad();gdPage(r.id);return;}
  const r=await gApi('POST','doc/pages/'+gE(p.id),Object.assign({rev:p.rev},pl));
  if(!r.ok){if(r.status===409&&r.cur){m.textContent=tx('gd.conflict',esc(r.cur.byNm||''));GD.page.page=Object.assign({},p,{rev:r.cur.rev,ttl:r.cur.ttl,body:r.cur.body});gdEditDraw();$('gdM').textContent=tx('gd.conflict',r.cur.byNm||'');return;}m.textContent=r.err||'저장하지 못했습니다.';return;}
  noticeMsg(tx('gd.saved',r.rev));gdLock(0);await gdLoad();gdPage(p.id);}
function gdPubDlg(){const p=GD.page.page;msgDlg(tx('gd.pub'),`<p class="msg">${tx('gd.noteQ')}</p><label class="fld fgrow"><span>${tx('gd.note')}</span><input id="gdNote" maxlength="200" value="${p.pubRev?'':esc(tx('gd.est'))}"></label><div class="mgdf"><span class="msg" id="gdNm"></span><button class="btn pri" id="gdGo">${tx('gd.pub')}</button></div>`,el=>{
  el.querySelector('#gdGo').addEventListener('click',async()=>{const r=await gApi('POST',`doc/pages/${gE(p.id)}/pub`,{rev:p.rev,note:el.querySelector('#gdNote').value.trim()});if(!r.ok){el.querySelector('#gdNm').textContent=r.err||'게시하지 못했습니다.';return;}msgDlgX();noticeMsg(tx('gd.pubd'));await gdLoad();gdPage(p.id);});});}
async function gdVers(){const p=GD.page.page,r=await gApi('GET',`doc/pages/${gE(p.id)}/vers`);if(!r.ok){noticeMsg(r.err||'불러오지 못했습니다.',1);return;}const c=GD.page.can||{};
  $('gdX').innerHTML=`<section class="gwcm"><h4>${tx('gd.vers')}</h4><div class="gdvers">${(r.rows||[]).map(v=>`<div class="gdv"><b>${tx('gd.rev',v.rev)}</b>${v.cur?` <span class="gwtag r-done">${tx('gd.cur')}</span>`:''}<span class="msg">${v.pubT?apvDt(v.pubT)+' · ':''}${esc(v.byNm||'')}${v.note?' · '+esc(v.note):''}</span><span class="gwsp"></span><button class="btn sm" data-gd="ver" data-id="${v.rev}">${tx('gd.view')}</button>${c.write&&!v.cur?`<button class="btn sm" data-gd="restore" data-id="${v.rev}">${tx('gd.restore')}</button>`:''}</div>`).join('')}</div></section>`;}
async function gdReads(){const p=GD.page.page,r=await gApi('GET',`doc/pages/${gE(p.id)}/reads`);if(!r.ok){noticeMsg(r.err||'불러오지 못했습니다.',1);return;}
  $('gdX').innerHTML=`<section class="gwcm"><h4>${tx('gd.reads')} <small>${tx('gd.readN',r.reads.length,r.acked)}</small></h4><div class="gdvers">${r.reads.map(x=>`<div class="gdv">${gwAv(x.uid,'xs')}<b>${esc(x.nm)}</b><span class="msg">${esc(x.dept)} · ${tx('gd.rev',x.rev)} · ${gwDay(x.t)}</span><span class="gwsp"></span>${x.ackRev>=r.pubRev&&r.pubRev?`<span class="gwtag r-done">${tx('gd.acked')}</span>`:''}</div>`).join('')||`<p class="gwnone">${tx('gw.empty')}</p>`}</div>
    ${r.dls.length?`<h4>${tx('gd.dlN')}</h4><div class="gdvers">${r.dls.map(x=>`<div class="gdv"><b>${esc(x.nm)}</b><span class="msg">${esc(x.file)} · ${gwDay(x.t)}</span></div>`).join('')}</div>`:''}</section>`;}
async function gdUpload(files){const p=GD.page.page,ids=[];for(const f of files){if(f.size>1500000){noticeMsg(`「${f.name}」은(는) 허용 용량을 초과합니다.`,1);continue;}const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gApi('POST','gw/files',{nm:f.name,b64});if(r.ok)ids.push(r.id);else noticeMsg(r.err||`「${f.name}」을(를) 업로드하지 못했습니다.`,1);}
  if(!ids.length)return;const r=await gApi('POST',`doc/pages/${gE(p.id)}/files`,{files:ids});if(!r.ok){noticeMsg(r.err||'첨부하지 못했습니다.',1);}gdPage(p.id);}
document.addEventListener('change',e=>{if(e.target.id==='gdFile'){gdUpload([...e.target.files]);e.target.value='';}if(e.target.id==='gdFileE'){gdEUpload([...e.target.files]);e.target.value='';}});
document.addEventListener('input',async e=>{if(e.target.id!=='gdQ')return;GD.q=e.target.value;clearTimeout(GD.qt);GD.qt=setTimeout(async()=>{const q=GD.q.trim();if(q.length<2){GD.hits=null;gdSide();gdList();const n=$('gdQ');n.focus();n.setSelectionRange(n.value.length,n.value.length);return;}
  const r=await gApi('GET','doc/search?q='+gE(q));GD.hits=r.ok?r.rows||[]:[];gdSide();gdList();const n=$('gdQ');n.focus();n.setSelectionRange(n.value.length,n.value.length);},300);});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-gd]');if(!b||!b.closest('#pGd,#gdPvM'))return;const a=b.dataset.gd,id=b.dataset.id||'',P=GD.page&&GD.page.page;
  if(a==='login'){go('msg');return;}if(a==='sp'){GD.sp=id;GD.q='';GD.sel='';GD.page=null;gdSide();gdShow();gdLoad();return;}if(a==='pg'){gdPage(id);return;}
  if(a==='pvx'){if(GD.tgt==='gdPvM'){msgDlgX();GD.sel='';return;}GD.sel='';GD.page=null;gdLock(0);gdShow();gdList();return;}
  if(a==='efdel'){const p=(GD.page&&GD.page.page)||{};if(p.id){if(!await ask('이 첨부 파일을 삭제하시겠습니까?'))return;const r=await gApi('POST',`doc/pages/${gE(p.id)}/files/${gE(id)}/del`);if(r.ok)GD.page.files=(GD.page.files||[]).filter(f=>f.id!==id);}else{GD.nf=GD.nf.filter(f=>f.id!==id);gApi('POST',`gw/files/${gE(id)}/del`);}const el=$('gdEF');if(el)el.innerHTML=gdEFiles();return;}
  if(a==='new'){GD.nf=[];GD.page=null;GD.mode='edit';GD.sel='';GD.tgt=gdWide()?'gdPv':'gdPvM';if(GD.tgt==='gdPvM')msgDlg(tx('gd.new'),'<div id="gdPvM" class="gwpvm"></div>',()=>gdEditDraw());else gdEditDraw();return;}
  if(a==='edit'){const r=await gApi('GET','doc/pages/'+gE(P.id));if(!r.ok)return;GD.page=r;GD.mode='edit';gdEditDraw();gdLock(1);return;}
  if(a==='cancel'){gdLock(0);GD.mode='read';if(P&&P.id)gdPage(P.id);else{if(GD.tgt==='gdPvM')msgDlgX();GD.page=null;gdShow();}return;}
  if(a==='save'){gdSave();return;}if(a==='pub'){gdPubDlg();return;}if(a==='pubview'){gdPage(P.id,1);return;}
  if(a==='opt'||a==='par'){if(a==='par')b.parentNode.querySelectorAll('.wkpick').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));else b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));return;}
  if(a==='ack'){const r=await gApi('POST',`doc/pages/${gE(P.id)}/ack`);if(r.ok){noticeMsg('열람 확인되었습니다.');await gdLoad();gdPage(P.id);if(typeof wkPoll==='function')wkPoll();}return;}
  if(a==='dl'){const r=await gApi('POST',`doc/pages/${gE(P.id)}/dl/${gE(id)}`);if(!r.ok){noticeMsg(r.err||'다운로드하지 못했습니다.',1);return;}location.href='/api/g/'+r.url;return;}
  if(a==='fdel'){if(!await ask('이 첨부 파일을 삭제하시겠습니까?'))return;const r=await gApi('POST',`doc/pages/${gE(P.id)}/files/${gE(id)}/del`);if(r.ok)gdPage(P.id);return;}
  if(a==='vers'){gdVers();return;}if(a==='reads'){gdReads();return;}
  if(a==='ver'){const r=await gApi('GET',`doc/pages/${gE(P.id)}/vers/${gE(id)}`);if(!r.ok)return;msgDlg(`${r.ttl} · ${tx('gd.rev',r.rev)}`,`<p class="msg">${r.pubT?apvDt(r.pubT):''}${r.note?' · '+esc(r.note):''}</p><div class="wkdoc gdbody">${wkRich(r.body)}</div>`);return;}
  if(a==='restore'){if(!await ask(`${id}판으로 복원하시겠습니까? 새 판으로 저장되며, 게시는 별도로 진행하셔야 합니다.`))return;const r=await gApi('POST',`doc/pages/${gE(P.id)}/restore`,{from:+id});if(!r.ok){noticeMsg(r.err||'복원하지 못했습니다.',1);return;}noticeMsg(tx('gd.saved',r.rev));await gdLoad();gdPage(P.id);return;}
  if(a==='old'||a==='live'){if(a==='old'&&!await ask(tx('gd.oldQ')))return;const r=await gApi('POST',`doc/pages/${gE(P.id)}/${a}`,{});if(!r.ok){noticeMsg(r.err||'상태를 변경하지 못했습니다.',1);return;}await gdLoad();gdPage(P.id);return;}
  if(a==='del'){if(!await ask(tx('gd.delQ')))return;const r=await gApi('POST',`doc/pages/${gE(P.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}if(GD.tgt==='gdPvM')msgDlgX();GD.sel='';GD.page=null;gdShow();gdLoad();return;}});
/* ══ 조직도 ══ */
/* ══════════ 조직도(3.46.0 새 디자인) ══════════
   대표 → 본부(세로 줄) → 팀 카드. 본부장 · 팀장 · 파트장까지는 이름이 카드에 보이고, 팀원은 인원수만 — 카드를 누르면 펼쳐져 파트별 팀원이 보임.
   사람을 누르면 인물 카드(소속 경로 · 연락처 · 메시지). 파트장 = 그 파트에서 직책에 「파트장」이 들어간 사람(없으면 「파트장 미지정」).
   입체감: 층층이 쌓인 카드(팀원 수만큼 뒤에 겹친 종이) · 본부 색 머리띠 · 연결선. 넓은 화면은 본부가 가로로 나란히, 좁으면 세로로 */
Object.assign(TX.ko,{'og.ceo':'대표','og.hqh':'본부장','og.tlead':'팀장','og.plead':'파트장','og.noPl':'파트장 미지정','og.direct':'직속','og.mem':'팀원 {0}명','og.show':'팀원 보기','og.hide':'접기','og.open':'모두 펼치기','og.fold':'모두 접기','og.where':'조직도에서 위치 보기','og.dm':'메시지','og.unassigned':'미배치','og.res':'검색 결과 {0}명','og.mail':'이메일','og.tel':'내선','og.mob':'휴대전화','og.path':'소속'});
Object.assign(TX.en,{'og.ceo':'CEO','og.hqh':'Division head','og.tlead':'Team lead','og.plead':'Part lead','og.noPl':'No part lead','og.direct':'Direct','og.mem':'{0} members','og.show':'Show members','og.hide':'Hide','og.open':'Expand all','og.fold':'Collapse all','og.where':'Show in chart','og.dm':'Message','og.unassigned':'Unassigned','og.res':'{0} results','og.mail':'Email','og.tel':'Ext.','og.mob':'Mobile','og.path':'Unit'});
const OG={sel:'',q:'',open:new Set(),hot:''};
const OGC=['#3b5b8c','#3f7a6e','#5f5a8f','#8a6a3d','#4a6f8a','#7a5566','#5b7347','#6b7280'];   // 3.46.0: 차분한 본부 색(점 · 가는 선에만 씀)
const ogPeople=()=>GS.users.filter(u=>!u.bot||GS.demo);
const ogIsPl=u=>/파트장|part\s*lead/i.test(u.ttl||'');
/* 조직 모양: {ceo, hqs:[{nm, head, staff, teams:[{nm, head, parts:[{nm, lead, mem}], loose, all}]}], none} */
function ogModel(){const D=GS.depts||[],P=ogPeople(),by=n=>P.filter(u=>u.dept===n),pick=id=>P.find(u=>u.id===id)||null,used=new Set();
  const isHq=d=>d.hq===d.nm,ceoD=D.find(d=>isHq(d)&&/대표|사장|CEO|president/i.test(d.nm)),hqD=D.filter(d=>isHq(d)&&d!==ceoD),hqN=new Set(hqD.map(d=>d.nm));
  const team=d=>{const all=by(d.nm),head=pick(d.head)&&all.some(u=>u.id===d.head)?pick(d.head):pick(d.head),rest=all.filter(u=>!head||u.id!==head.id),pn=[...new Set(rest.map(u=>u.part).filter(Boolean))];
    all.forEach(u=>used.add(u.id));if(head)used.add(head.id);
    const parts=pn.map(n=>{const m=rest.filter(u=>u.part===n),lead=m.find(ogIsPl)||null;return {nm:n,lead,mem:m.filter(u=>u!==lead)};});
    return {nm:d.nm,head,parts,loose:rest.filter(u=>!u.part),all:all.length+(head&&!all.includes(head)?1:0)};};
  const hqs=hqD.map(h=>{const head=pick(h.head),staff=by(h.nm).filter(u=>!head||u.id!==head.id);by(h.nm).forEach(u=>used.add(u.id));if(head)used.add(head.id);
    const teams=D.filter(d=>d.hq===h.nm&&!isHq(d)).map(team);return {nm:h.nm,head,staff,teams,n:by(h.nm).length+teams.reduce((a,t)=>a+t.all,0)};});
  const orphan=D.filter(d=>!isHq(d)&&!hqN.has(d.hq)&&!(ceoD&&d.hq===ceoD.nm)).map(team);if(orphan.length)hqs.push({nm:tx('og.unassigned'),head:null,staff:[],teams:orphan,n:orphan.reduce((a,t)=>a+t.all,0),x:1});
  let ceo=null;if(ceoD){ceo={nm:ceoD.nm,head:pick(ceoD.head),staff:by(ceoD.nm).filter(u=>u.id!==ceoD.head),teams:D.filter(d=>d.hq===ceoD.nm&&!isHq(d)).map(team)};by(ceoD.nm).forEach(u=>used.add(u.id));if(ceo.head)used.add(ceo.head.id);}
  const none=P.filter(u=>!used.has(u.id));return {ceo,hqs,none,total:P.length};}
const ogPer=(u,role,big)=>u?`<button class="ogp${big?' big':''}${OG.hot===u.id?' hot':''}" data-og="u" data-id="${esc(u.id)}">${gwAv(u.id,big?'lg':'')}<span class="ogpt"><b>${esc(u.nm)}</b><small>${esc(u.ttl||role||'')}</small></span></button>`:`<span class="ogp none"><span class="gwav ogav0" aria-hidden="true">–</span><span class="ogpt"><b>${esc(role)}</b><small>${tx('og.noPl')}</small></span></span>`;
function ogTeam(t,c){const open=OG.open.has(t.nm),mem=t.parts.reduce((a,p)=>a+p.mem.length,0)+t.loose.length,stack=Math.min(3,Math.ceil(t.all/3));
  return `<article class="ogt${open?' open':''}${OG.sel===t.nm?' sel':''}" data-st="${stack}" id="ogT-${esc(t.nm)}" style="--c:${c}">
    <header class="ogth"><button class="ogtn" data-og="tog" data-id="${esc(t.nm)}" aria-expanded="${open}"><b>${esc(t.nm)}</b><span class="ogcnt">${t.all}</span></button></header>
    <div class="ogtl">${t.head?ogPer(t.head,tx('og.tlead')):''}</div>
    ${t.parts.length?`<div class="ogparts">${t.parts.map(p=>`<div class="ogpart"><span class="ogpn">${esc(p.nm)}<small>${p.mem.length+(p.lead?1:0)}</small></span>${p.lead?ogPer(p.lead,tx('og.plead')):`<span class="ognopl">${tx('og.noPl')}</span>`}</div>`).join('')}</div>`:''}
    ${mem?`<button class="ogmore" data-og="tog" data-id="${esc(t.nm)}" aria-expanded="${open}"><span>${open?tx('og.hide'):tx('og.mem',mem)}</span>${gwIc(open?'up':'down')}</button>`:''}
    ${open&&mem?`<div class="ogmem">${t.parts.filter(p=>p.mem.length).map(p=>`<h5>${esc(p.nm)}</h5><div class="ogmg">${p.mem.map(u=>ogPer(u)).join('')}</div>`).join('')}${t.loose.length?`<h5>${t.parts.length?tx('og.direct'):esc(t.nm)}</h5><div class="ogmg">${t.loose.map(u=>ogPer(u)).join('')}</div>`:''}</div>`:''}
  </article>`;}
function ogChart(){const M=ogModel(),el=$('ogMain'),w=el?el.clientWidth:1000,n=M.hqs.length,hz=n&&w>=n*184;
  return `<div class="ogtool"><span class="msg">${tx('og.n',M.total)}</span><span class="ogsp"></span><button class="btn sm" data-og="all" data-v="1">${tx('og.open')}</button><button class="btn sm" data-og="all" data-v="0">${tx('og.fold')}</button></div>
  <div class="ogstage ${hz?'hz':'vt'}" style="--n:${n}">
    ${M.ceo?`<div class="ogceo"><div class="ogceoc"><span class="ogceol">${esc(M.ceo.nm)}</span>${ogPer(M.ceo.head,tx('og.ceo'),1)}${M.ceo.staff.length?`<div class="ogstaff">${M.ceo.staff.map(u=>ogPer(u)).join('')}</div>`:''}</div></div>
      <div class="ogdirect${M.ceo.teams.length?'':' none'}"><div class="ogdxl">${M.ceo.teams.filter((_,i)=>i%2===0).map(t=>ogTeam(t,'#64748b')).join('')}</div><span class="ogdsp" aria-hidden="true"></span><div class="ogdxr">${M.ceo.teams.filter((_,i)=>i%2===1).map(t=>ogTeam(t,'#64748b')).join('')}</div></div>`:''}
    <div class="oglanes">${M.hqs.map((h,i)=>{const c=h.x?'#64748b':OGC[i%OGC.length];return `<section class="oglane${OG.sel===h.nm?' sel':''}" id="ogH-${esc(h.nm)}" style="--c:${c}">
      <div class="oghq"><div class="oghqt"><b>${esc(h.nm)}</b><span class="ogcnt">${h.n}</span></div>${h.head?ogPer(h.head,tx('og.hqh')):''}${h.staff.length?`<div class="ogstaff">${h.staff.map(u=>ogPer(u)).join('')}</div>`:''}</div>
      <div class="ogteams">${h.teams.map(t=>ogTeam(t,c)).join('')}</div></section>`;}).join('')}</div>
    ${M.none.length?`<div class="ognone"><h5>${tx('og.unassigned')}</h5><div class="ogmg">${M.none.map(u=>ogPer(u)).join('')}</div></div>`:''}
  </div>`;}
function ogTree(){const D=GS.depts||[],hq=new Set(D.filter(d=>d.hq===d.nm).map(d=>d.nm)),kids=n=>D.filter(d=>d.hq===n&&d.nm!==n),top=D.filter(d=>!d.hq||(!hq.has(d.hq)&&d.hq!==d.nm)||hq.has(d.nm));
  const cnt=n=>ogPeople().filter(u=>u.dept===n).length,btn=(d,lv)=>`<button data-og="dept" data-id="${esc(d.nm)}" aria-current="${OG.sel===d.nm}" style="padding-left:${9+lv*16}px">${gwIc(lv?'folder':'book')}<span>${esc(d.nm)}</span><small class="gdk">${cnt(d.nm)||''}</small></button>`;
  return `<button data-og="dept" data-id="" aria-current="${!OG.sel}">${gwIc('share')}<span>${tx('og.all')}</span><small class="gdk">${ogPeople().length}</small></button>`+top.map(d=>btn(d,0)+(hq.has(d.nm)?kids(d.nm).map(k=>btn(k,1)).join(''):'')).join('');}
function ogOpen(){const s=$('ogSide'),m=$('ogMain');if(!s)return;if(!GS.on){s.hidden=true;m.innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-og="login">${tx('gw.loginBtn')}</button></div>`;return;}s.hidden=false;
  s.innerHTML=`<input class="gwq gdq" id="ogQ" type="search" placeholder="${esc(tx('og.q'))}" value="${esc(OG.q)}" aria-label="${esc(tx('og.q'))}"><nav class="gwnav ognav">${ogTree()}</nav>`;ogList();}
function ogList(){const m=$('ogMain');if(!m)return;const q=OG.q.trim().toLowerCase();$('ogTtl').textContent=tx('og.ttl');
  if(!q){$('ogN').textContent='';m.innerHTML=ogChart();return;}
  const D=GS.depts||[],heads=new Set(D.map(d=>d.head).filter(Boolean)),L=ogPeople().filter(u=>[u.nm,u.dept,u.hq,u.part,u.ttl].join(' ').toLowerCase().includes(q)).sort((a,b)=>(heads.has(b.id)-heads.has(a.id))||(a.dept||'').localeCompare(b.dept||'')||a.nm.localeCompare(b.nm));
  $('ogN').textContent=tx('og.res',L.length);
  m.innerHTML=L.length?`<div class="ogcards">${L.map(u=>`<button class="ogc" data-og="u" data-id="${esc(u.id)}">${gwAv(u.id)}<span><b>${esc(u.nm)}</b>${heads.has(u.id)?` <span class="gwtag r-acc">${tx('og.head')}</span>`:''}<small>${esc(u.ttl||'')}${u.ttl&&u.dept?' · ':''}${esc(u.dept||'')}${u.part?' · '+esc(u.part):''}</small></span></button>`).join('')}</div>`:`<div class="gwempty"><p>${tx('og.none')}</p></div>`;}
function ogFocus(nm,uid){OG.sel=nm||'';OG.hot=uid||'';if(nm&&!(GS.depts||[]).some(d=>d.nm===nm&&d.hq===nm))OG.open.add(nm);if(OG.q){OG.q='';const q=$('ogQ');if(q)q.value='';}ogList();
  const s=$('ogSide');if(s)s.querySelectorAll('[data-og="dept"]').forEach(b=>b.setAttribute('aria-current',String((b.dataset.id||'')===(nm||''))));
  const t=uid?document.querySelector(`#ogMain .ogp[data-id="${CSS.escape(uid)}"]`):nm?document.getElementById('ogT-'+nm)||document.getElementById('ogH-'+nm):null;
  if(t)t.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});else if(!nm)$('ogMain').scrollIntoView({block:'start'});}
function ogProfile(id){const u=GS.users.find(x=>x.id===id);if(!u)return;const D=GS.depts||[],d=D.find(x=>x.nm===u.dept),role=d&&d.head===u.id?(d.hq===d.nm?(/대표|사장/.test(d.nm)?tx('og.ceo'):tx('og.hqh')):tx('og.tlead')):ogIsPl(u)?tx('og.plead'):'';
  const path=[u.hq&&u.hq!==u.dept?u.hq:'',u.dept,u.part].filter(Boolean),me=GS.me&&GS.me.id===u.id,row=(k,v)=>v?`<div><dt>${tx(k)}</dt><dd>${esc(v)}</dd></div>`:'';
  msgDlg(u.nm,`<div class="ogpf"><div class="ogpfh" style="--c:${OGC[Math.max(0,(GS.depts||[]).filter(x=>x.hq===x.nm&&!/대표|사장/.test(x.nm)).findIndex(x=>x.nm===(u.hq||u.dept)))%OGC.length]}">${gwAv(u.id,'xl')}<div><b>${esc(u.nm)}</b><small>${esc(u.ttl||'')}${role&&role!==u.ttl?` · ${esc(role)}`:''}</small></div></div>
    <dl class="ogdl">${row('og.path',path.join(' › '))}${row('og.mail',u.email)}${row('og.tel',u.tel)}${row('og.mob',u.mob)}</dl>
    <div class="ogpfb">${me?'':`<button class="btn pri" id="ogDm">${tx('og.dm')}</button>`}<button class="btn" id="ogWhere">${tx('og.where')}</button></div></div>`,
    el=>{const b=el.querySelector('#ogDm');if(b)b.onclick=()=>{msgDlgX();go('msg');setTimeout(()=>msgOpenDm(u.id),60);};el.querySelector('#ogWhere').onclick=()=>{msgDlgX();ogFocus(u.dept,u.id);};});}
document.addEventListener('click',e=>{const b=e.target.closest('[data-og]');if(!b)return;const k=b.dataset.og;if(k==='login'){go('msg');return;}
  if(k==='u'){ogProfile(b.dataset.id);return;}
  if(k==='tog'){const n=b.dataset.id;OG.open.has(n)?OG.open.delete(n):OG.open.add(n);OG.hot='';ogList();const t=document.getElementById('ogT-'+n);if(t&&OG.open.has(n))t.scrollIntoView({block:'nearest'});return;}
  if(k==='all'){OG.open=new Set(b.dataset.v==='1'?(GS.depts||[]).filter(d=>d.hq!==d.nm).map(d=>d.nm):[]);OG.hot='';ogList();return;}
  if(k==='dept')ogFocus(b.dataset.id,'');});
document.addEventListener('input',e=>{if(e.target.id==='ogQ'){OG.q=e.target.value;ogList();}});
addEventListener('resize',()=>{if(!$('pOg')||$('pOg').hidden||OG.q)return;clearTimeout(OG.rt);OG.rt=setTimeout(ogList,150);});
addEventListener('resize',()=>{if(!$('pGd')||$('pGd').hidden)return;clearTimeout(GD.rt);GD.rt=setTimeout(()=>{gdShow();if(GD.sel&&gdWide()&&GD.page&&GD.tgt==='gdPv')gdDraw();},150);});
window.__gd={GD,gdOpen,gdPage,ogOpen,OG,ogModel};   // 시험용
