/* ══════════ 그룹웨어 · 게시판(3.46.1) — 서버 brd/*(표 판 18) ══════════
   전사 공지 · 안전 보안 공지(담당자 · 관리자만 작성) · 부서 게시판(같은 부서만 열람) · 자유 게시판 · 관리자가 추가한 게시판.
   필독(기한) 글은 목록 맨 위 고정 + 홈 「처리할 일」에 안 읽은 필독으로 표시. 작성자 · 담당자는 열람 현황(읽은 사람 · 안 읽은 사람)을 봄.
   권한 판단은 모두 서버 — 화면은 서버가 준 can 값으로 단추만 보이거나 숨김. 드롭다운 없이 칩 · 단추 */
Object.assign(TX.ko,{'bd.ttl':'게시판','bd.new':'글쓰기','bd.adm':'게시판 관리','bd.q':'제목 · 작성자 검색','bd.must':'필독','bd.imp':'중요','bd.views':'조회','bd.cmts':'댓글','bd.files':'첨부 파일',
  'bd.empty':'게시글이 없습니다.','bd.list':'목록','bd.edit':'수정','bd.del':'삭제','bd.delQ':'이 게시글을 삭제하시겠습니까?','bd.reads':'열람 현황','bd.readN':'읽음 {0}명','bd.unreadN':'안 읽음 {0}명',
  'bd.f.board':'게시판','bd.f.ttl':'제목','bd.f.body':'본문','bd.f.must':'필독 지정','bd.f.until':'필독 기한(비우면 계속)','bd.f.imp':'중요 표시','bd.save':'등록','bd.saveEd':'저장','bd.saved':'등록되었습니다.','bd.savedEd':'저장되었습니다.',
  'bd.cmtPh':'댓글을 입력하세요','bd.cmtAdd':'댓글 등록','bd.cmtDel':'삭제','bd.noCmt':'이 게시판은 댓글을 사용하지 않습니다.','bd.prev':'이전','bd.next':'다음','bd.page':'{0} / {1}쪽','bd.upl':'업로드',
  'bd.k.notice':'공지','bd.k.dept':'부서','bd.k.free':'자유','bd.wr.adm':'담당자 · 관리자만 작성','bd.wr.all':'전 직원 작성','bd.cmtOn':'댓글 사용','bd.mgr':'담당자','bd.ord':'표시 순서','bd.addBoard':'게시판 등록',
  'bd.delBoard':'게시판 삭제','bd.delBoardQ':'이 게시판을 삭제하시겠습니까?','bd.nm':'게시판 이름','bd.kind':'종류','bd.wr':'작성 권한','bd.pickMgr':'담당자 지정','bd.mgrNone':'지정된 담당자가 없습니다.',
  'bd.deptOnly':'같은 부서 직원만 열람합니다.','bd.like':'좋아요','bd.sched':'예약','bd.ended':'게시 종료','bd.f.pub':'예약 게시(비우면 바로 게시)','bd.f.end':'게시 종료일(비우면 계속)','bd.f.pop':'팝업 공지(홈 접속 시 창으로 표시)','bd.pop':'팝업 공지','bd.popHide':'오늘 하루 보지 않기','bd.popOpen':'자세히 보기','bd.pubAt':'{0} 게시 예정','bd.until':'~{0}까지','bd.new1':'새 글','bd.n30':'최근 30일 {0}건'});
Object.assign(TX.en,{'bd.ttl':'Board','bd.new':'New post','bd.adm':'Manage boards','bd.q':'Search title or author','bd.must':'Must read','bd.imp':'Important','bd.views':'Views','bd.cmts':'Comments','bd.files':'Attachments',
  'bd.empty':'No posts.','bd.list':'List','bd.edit':'Edit','bd.del':'Delete','bd.delQ':'Delete this post?','bd.reads':'Read status','bd.readN':'Read {0}','bd.unreadN':'Unread {0}',
  'bd.f.board':'Board','bd.f.ttl':'Title','bd.f.body':'Body','bd.f.must':'Mark as must read','bd.f.until':'Must read until (blank = no end)','bd.f.imp':'Mark important','bd.save':'Post','bd.saveEd':'Save','bd.saved':'Posted.','bd.savedEd':'Saved.',
  'bd.cmtPh':'Write a comment','bd.cmtAdd':'Comment','bd.cmtDel':'Delete','bd.noCmt':'Comments are off for this board.','bd.prev':'Prev','bd.next':'Next','bd.page':'Page {0} of {1}','bd.upl':'Upload',
  'bd.k.notice':'Notice','bd.k.dept':'Department','bd.k.free':'Open','bd.wr.adm':'Managers and admins post','bd.wr.all':'Everyone posts','bd.cmtOn':'Allow comments','bd.mgr':'Managers','bd.ord':'Order','bd.addBoard':'Add board',
  'bd.delBoard':'Delete board','bd.delBoardQ':'Delete this board?','bd.nm':'Board name','bd.kind':'Type','bd.wr':'Who can post','bd.pickMgr':'Choose managers','bd.mgrNone':'No managers.',
  'bd.deptOnly':'Only your department can read these posts.','bd.like':'Like','bd.sched':'Scheduled','bd.ended':'Ended','bd.f.pub':'Schedule (blank = post now)','bd.f.end':'End date (blank = no end)','bd.f.pop':'Pop-up notice (opens on home)','bd.pop':'Pop-up notice','bd.popHide':'Don’t show today','bd.popOpen':'Open','bd.pubAt':'Posts {0}','bd.until':'until {0}','bd.new1':'New','bd.n30':'{0} in the last 30 days'});
const BD={boards:null,can:{},sel:'',view:'list',q:'',p:0,list:null,post:null,ed:null,seq:0};
const bdT=t=>{if(!t)return '';const d=new Date(t),z=n=>String(n).padStart(2,'0'),td=new Date();return d.toDateString()===td.toDateString()?`${z(d.getHours())}:${z(d.getMinutes())}`:`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;};
const bdTf=t=>{if(!t)return '';const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;};
const bdNm=id=>{const u=apvU(id);return u?u.nm:'(알 수 없는 사용자)';},bdDept=id=>{const u=apvU(id);return u&&u.dept?u.dept:'';};
const bdLoc=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;};
const bdB=id=>(BD.boards||[]).find(b=>b.id===id);
async function bdOpen(){const side=$('bdSide');if(!side)return;if(!GS.on){side.hidden=true;$('bdMain').innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-bd="login">${tx('gw.loginBtn')}</button></div>`;return;}
  side.hidden=false;await bdBoards();if(!BD.sel||!bdB(BD.sel))BD.sel=(BD.boards[0]||{}).id||'';bdSide();if(BD.view==='post'&&BD.post)bdDraw();else if(BD.view==='edit'&&BD.ed)bdDraw();else if(BD.view==='adm'&&BD.can.admin)bdDraw();else bdLoad();}
async function bdBoards(){const r=await gApi('GET','brd/boards');BD.boards=r.ok?r.rows||[]:[];BD.can=r.ok?r.can||{}:{};}
function bdSide(){const s=$('bdSide');if(!s)return;const W=(BD.boards||[]).some(b=>b.can.write);
  s.innerHTML=`${W?`<button class="btn pri gwnew" data-bd="new">${gwIc('pen')}<span>${tx('bd.new')}</span></button>`:''}<nav class="gwnav">${['notice','dept','free'].map(k=>{const L=(BD.boards||[]).filter(b=>b.kind===k);return L.length?`<h4>${tx('bd.k.'+k)}</h4>`+L.map(b=>`<button data-bd="board" data-id="${esc(b.id)}" aria-current="${BD.view!=='adm'&&BD.sel===b.id}">${gwIc(k==='notice'?'bell':k==='dept'?'folder':'doc')}<span>${esc(b.nm)}</span>${b.unread?`<b class="gwcnt">${b.unread}</b>`:''}</button>`).join(''):'';}).join('')}
    ${BD.can.admin?`<h4>${tx('bd.adm')}</h4><button data-bd="adm" aria-current="${BD.view==='adm'}">${gwIc('book')}<span>${tx('bd.adm')}</span></button>`:''}</nav>`;}
async function bdLoad(){const k=++BD.seq;BD.view='list';BD.list=null;bdDraw();if(!BD.sel){bdDraw();return;}
  const r=await gApi('GET',`brd/posts?board=${gE(BD.sel)}&p=${BD.p}${BD.q?'&q='+gE(BD.q):''}`);if(k!==BD.seq)return;BD.list=r.ok?r:{rows:[],pins:[],total:0,per:20,err:r.err||''};bdDraw();}
function bdRow(r,pin){return `<div class="gwrow bdrow${r.read?'':' unread'}${pin?' pin':''}"><button class="gwrb" data-bd="open" data-id="${esc(r.id)}"><span class="gwrl">${r.sched?`<span class="gwpill p-tmp">${tx('bd.sched')}</span>`:r.ended?`<span class="gwpill p-wd">${tx('bd.ended')}</span>`:pin?`<span class="gwpill p-rej">${tx('bd.must')}</span>`:r.imp?`<span class="gwpill p-run">${tx('bd.imp')}</span>`:r.read?'':`<span class="bddot" aria-label="${tx('bd.new1')}"></span>`}</span>
  <span class="gwrm"><b>${esc(r.ttl)}${r.cmts?` <small class="bdcn">[${r.cmts}]</small>`:''}${r.nf?' <small aria-label="'+tx('bd.files')+'">📎</small>':''}</b><small data-noi18n>${esc(bdNm(r.by))}${bdDept(r.by)?' · '+esc(bdDept(r.by)):''}${pin&&r.pinUntil?' · '+tx('bd.until',esc(r.pinUntil)):''}</small></span>
  <span class="gwrr"><small>${bdT(r.t)}</small><small>${tx('bd.views')} ${r.views||0}${r.likes?` · ♥ ${r.likes}`:''}</small></span></button></div>`;}
function bdDraw(){const el=$('bdMain');if(!el)return;if(BD.view==='post')return bdPostDraw();if(BD.view==='edit')return bdEdDraw();if(BD.view==='adm')return bdAdmDraw();
  const b=bdB(BD.sel);$('bdTtl').textContent=b?b.nm:tx('bd.ttl');
  if(BD.barK!==BD.sel||!$('bdQ'))$('bdBar').innerHTML=`<input class="gwq bdq" id="bdQ" type="search" placeholder="${esc(tx('bd.q'))}" value="${esc(BD.q)}" aria-label="${esc(tx('bd.q'))}">${b&&b.can.write?`<button class="btn pri" data-bd="new">${tx('bd.new')}</button>`:''}`;BD.barK=BD.sel;
  const L=BD.list;if(!L){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}if(L.err){el.innerHTML=`<div class="gwempty"><p>${esc(L.err)}</p></div>`;return;}
  const pages=Math.max(1,Math.ceil((L.total||0)/(L.per||20)));
  el.innerHTML=`${b&&b.kind==='dept'?`<p class="msg bdinfo">${tx('bd.deptOnly')}</p>`:''}${L.pins.length||L.rows.length?`<div class="gwrows bdrows">${L.pins.map(r=>bdRow(r,1)).join('')}${L.rows.filter(r=>!L.pins.some(p=>p.id===r.id)).map(r=>bdRow(r,0)).join('')}</div>`:`<div class="gwempty"><p>${tx('bd.empty')}</p></div>`}
    ${pages>1?`<div class="bdpg"><button class="btn sm" data-bd="pg" data-v="-1" ${BD.p?'':'disabled'}>${tx('bd.prev')}</button><span class="msg">${tx('bd.page',BD.p+1,pages)}</span><button class="btn sm" data-bd="pg" data-v="1" ${BD.p+1<pages?'':'disabled'}>${tx('bd.next')}</button></div>`:''}`;}
/* ── 상세 ── */
async function bdPost(id){BD.view='post';BD.post=null;bdDraw();const r=await gApi('GET','brd/posts/'+gE(id));if(!r.ok){noticeMsg(r.err||'게시글을 열 수 없습니다.',1);BD.view='list';bdLoad();return;}
  BD.post=r;if(r.post.board!==BD.sel)BD.sel=r.post.board;bdDraw();bdBoards().then(()=>{bdSide();if(typeof hxLoad==='function')hxLoad(1);});}
function bdPostDraw(){const el=$('bdMain'),D=BD.post;BD.barK='';$('bdBar').innerHTML=`<button class="btn" data-bd="back">${tx('bd.list')}</button>`;
  if(!D){$('bdTtl').textContent=tx('bd.ttl');el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}
  const p=D.post,c=D.can,me=(GS.me||{}).id;$('bdTtl').textContent=p.bnm;
  el.innerHTML=`<article class="bdpost"><header class="bdhd">${p.sched?`<span class="gwpill p-tmp">${tx('bd.pubAt',bdTf(p.pub))}</span>`:''}${p.ended?`<span class="gwpill p-wd">${tx('bd.ended')}</span>`:''}${p.pop?`<span class="gwpill p-run">${tx('bd.pop')}</span>`:''}${p.pin?`<span class="gwpill p-rej">${tx('bd.must')}</span>`:''}${p.imp?`<span class="gwpill p-run">${tx('bd.imp')}</span>`:''}<h3>${esc(p.ttl)}</h3>
      <div class="bdmeta">${gwAv(p.by,'sm')}<b>${esc(bdNm(p.by))}</b><small>${esc(bdDept(p.by))}</small><small>${bdTf(p.t)}${p.u>p.t+60e3?' (수정 '+bdTf(p.u)+')':''}</small><small>${tx('bd.views')} ${p.views}</small>${p.pin&&p.pinUntil?`<small>${tx('bd.must')} ${tx('bd.until',esc(p.pinUntil))}</small>`:''}</div></header>
    <div class="ctacts">${c.edit?`<button class="btn" data-bd="edit">${tx('bd.edit')}</button><button class="btn warn" data-bd="del">${tx('bd.del')}</button>`:''}${c.reads?`<button class="btn" data-bd="reads">${tx('bd.reads')} · ${tx('bd.readN',p.reads)}</button>`:''}</div>
    <div class="wkrich bdbody">${wkRich(p.body)||''}</div>
    <div class="bdlike"><button class="btn${p.liked?' on':''}" data-bd="like" aria-pressed="${p.liked?'true':'false'}">♥ ${tx('bd.like')} <b>${p.likes||0}</b></button>${p.endD&&!p.ended?`<small class="msg">${tx('bd.f.end').replace(/\(.*\)/,'')}: ${esc(p.endD)}</small>`:''}</div>
    ${D.files.length?`<section class="bdfiles"><h4>${tx('bd.files')}</h4><div class="gwfiles">${D.files.map(f=>`<a class="appl" href="/api/g/gw/files/${esc(f.id)}" target="_blank" rel="noopener">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round(f.size/1024))} KB</small></a>`).join('')}</div></section>`:''}
    <section class="bdcmts"><h4>${tx('bd.cmts')} ${D.cmts.length}</h4><ul>${D.cmts.map(k=>`<li>${gwAv(k.uid,'sm')}<div><b>${esc(bdNm(k.uid))}</b> <small>${bdTf(k.t)}</small>${k.mine||c.mgr?` <button class="ctx" data-bd="cdel" data-id="${esc(k.id)}" aria-label="${tx('bd.cmtDel')}">×</button>`:''}<p>${esc(k.x)}</p></div></li>`).join('')}</ul>
      ${c.cmt?`<div class="bdcin"><textarea id="bdC" maxlength="1000" rows="2" placeholder="${esc(tx('bd.cmtPh'))}"></textarea><button class="btn pri" data-bd="cadd">${tx('bd.cmtAdd')}</button></div>`:bdB(p.board)&&!bdB(p.board).cmt?`<p class="msg">${tx('bd.noCmt')}</p>`:''}</section></article>`;}
async function bdReads(){const p=BD.post.post,r=await gApi('GET',`brd/posts/${gE(p.id)}/reads`);if(!r.ok){noticeMsg(r.err||'열람 현황을 불러오지 못했습니다.',1);return;}
  const li=(id,t)=>`<li>${gwAv(id,'sm')}<b>${esc(bdNm(id))}</b><small>${esc(bdDept(id))}</small>${t?`<small>${bdTf(t)}</small>`:''}</li>`;
  msgDlg(tx('bd.reads'),`<div class="bdrd" data-free="1"><div><h4>${tx('bd.readN',r.read.length)}</h4><ul>${r.read.map(x=>li(x.uid,x.t)).join('')}</ul></div><div><h4>${tx('bd.unreadN',r.unread.length)}</h4><ul>${r.unread.map(id=>li(id,0)).join('')}</ul></div></div><div class="ctdlgb"><button class="btn pri" data-bdd="x">닫기</button></div>`,
    el=>{el.querySelector('[data-bdd="x"]').onclick=()=>msgDlgX();});}
/* ── 작성 · 수정 ── */
function bdEdit(D){try{gwFcfg(1);}catch(x){}const b=bdB(BD.sel),W=(BD.boards||[]).filter(x=>x.can.write);if(!D&&!W.length)return;const p=D?D.post:null;
  BD.ed={id:p?p.id:'',u:p?p.u:0,board:p?p.board:(b&&b.can.write?b.id:W[0].id),ttl:p?p.ttl:'',body:p?p.body:null,pin:p?!!p.pin:false,pu:p?p.pinUntil:'',imp:p?!!p.imp:false,pub:p&&p.sched?p.pub:0,lockPub:!!(p&&!p.sched),endD:p?p.endD||'':'',pop:p?!!p.pop:false,files:D?D.files.slice():[],nf:[]};BD.view='edit';bdDraw();}
function bdEdKeep(){const E=BD.ed;if(!E||!$('bdEt'))return;E.ttl=$('bdEt').value.trim();E.pin=!!($('bdEp')||{}).checked;E.pu=($('bdEu')||{}).value||'';E.imp=!!($('bdEi')||{}).checked;E.pop=!!($('bdEo')||{}).checked;E.endD=($('bdEd')||{}).value||'';const pv=($('bdEs')||{}).value;if($('bdEs'))E.pub=pv?new Date(pv).getTime()||0:0;const ed=document.querySelector('#bdMain .sedarea');if(ed)E.body=sedBlocks(ed);}
function bdEdDraw(){const el=$('bdMain'),E=BD.ed,b=bdB(E.board)||{can:{}};BD.barK='';$('bdTtl').textContent=E.id?tx('bd.edit'):tx('bd.new');$('bdBar').innerHTML=`<button class="btn" data-bd="cancel">${tx('bd.list')}</button>`;
  const W=(BD.boards||[]).filter(x=>x.can.write);
  el.innerHTML=`<div class="ctform bdform">
    ${E.id?'':`<div class="rqfld rqw"><span class="rqlb">${tx('bd.f.board')}</span><div class="wkchips">${W.map(x=>`<button type="button" class="wkpick" data-bd="eb" data-id="${esc(x.id)}" aria-pressed="${E.board===x.id}">${esc(x.nm)}</button>`).join('')}</div></div>`}
    <label class="rqfld rqw"><span class="rqlb">${tx('bd.f.ttl')} <i class="apreq">필수</i></span><input id="bdEt" maxlength="120" value="${esc(E.ttl)}"></label>
    ${b.can.mgr?`<div class="ctrow"><label class="chk"><input type="checkbox" id="bdEp"${E.pin?' checked':''}>${tx('bd.f.must')}</label><label class="rqfld"><span class="rqlb">${tx('bd.f.until')}</span><input type="date" id="bdEu" value="${esc(E.pu||'')}"></label><label class="chk"><input type="checkbox" id="bdEi"${E.imp?' checked':''}>${tx('bd.f.imp')}</label></div>`
      :`<div class="ctrow"><label class="chk"><input type="checkbox" id="bdEi"${E.imp?' checked':''}>${tx('bd.f.imp')}</label></div>`}
    <div class="ctrow">${E.lockPub?'':`<label class="rqfld"><span class="rqlb">${tx('bd.f.pub')}</span><input type="datetime-local" id="bdEs" step="300" value="${E.pub?bdLoc(E.pub):''}"></label>`}<label class="rqfld"><span class="rqlb">${tx('bd.f.end')}</span><input type="date" id="bdEd" value="${esc(E.endD||'')}"></label>${b.can.mgr?`<label class="chk"><input type="checkbox" id="bdEo"${E.pop?' checked':''}>${tx('bd.f.pop')}</label>`:''}</div>
    <div class="rqfld rqw">${sedHtml('bdbody',E.body&&E.body.b&&E.body.b.length?E.body:null,tx('bd.f.body'),{})}</div>
    <div class="rqfld rqw"><span class="rqlb">${tx('bd.files')} <small class="msg">최대 20개</small></span><div class="gwfiles">${E.files.concat(E.nf).map(f=>`<span class="appl">📎 ${esc(f.nm)} <small>${Math.max(1,Math.round((f.size||0)/1024))} KB</small> <button type="button" class="ctx" data-bd="fdel" data-id="${esc(f.id)}" aria-label="${tx('bd.del')}">×</button></span>`).join('')}
      <label class="btn sm">${tx('bd.upl')}<input type="file" id="bdFile" multiple hidden></label></div></div>
    <p class="msg" id="bdEm" role="status"></p><div class="ctacts"><button class="btn pri" data-bd="esave">${E.id?tx('bd.saveEd'):tx('bd.save')}</button></div></div>`;}
async function bdUpload(files){bdEdKeep();const E=BD.ed,m=$('bdEm');const N=Math.min(20,(await gwFcfg()).n);for(const f of files){if(E.files.length+E.nf.length>=N){m.textContent=`첨부 파일은 최대 ${N}개까지 등록할 수 있습니다.`;break;}
  m.textContent=i18nMsgL(`「${f.name}」 업로드 중…`);const b64=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.readAsDataURL(f);});const r=await gwUpB64(f,b64);
  if(!r.ok){m.textContent=r.err||`「${f.name}」을(를) 업로드하지 못했습니다.`;continue;}E.nf.push({id:r.id,nm:r.nm,size:r.size});m.textContent='';}bdEdDraw();}
async function bdSave(){bdEdKeep();const E=BD.ed,m=$('bdEm'),b=document.querySelector('[data-bd="esave"]');if(!E.ttl){m.textContent='제목을 입력해 주세요.';return;}if(b)b.disabled=true;
  const body={board:E.board,ttl:E.ttl,body:E.body||{b:[]},pin:E.pin?1:0,pinUntil:E.pin?E.pu:'',imp:E.imp?1:0,pub:E.pub||0,endD:E.endD||'',pop:E.pop?1:0,u:E.u};if(!E.id)body.files=E.nf.map(x=>x.id);
  const r=await gApi('POST',E.id?'brd/posts/'+gE(E.id):'brd/posts',body);if(!r.ok){if(b)b.disabled=false;m.textContent=r.err||'저장하지 못했습니다.';return;}const id=E.id||r.id;
  if(E.id&&E.nf.length){const f=await gApi('POST',`brd/posts/${gE(id)}/files`,{files:E.nf.map(x=>x.id)});if(!f.ok){if(b)b.disabled=false;m.textContent=f.err||'첨부 파일을 등록하지 못했습니다.';return;}}
  noticeMsg(tx(E.id?'bd.savedEd':'bd.saved'));BD.ed=null;BD.sel=E.board;bdPost(id);}
/* ── 게시판 관리(관리자) ── */
function bdAdmDraw(){const el=$('bdMain');BD.barK='';$('bdTtl').textContent=tx('bd.adm');$('bdBar').innerHTML=`<button class="btn pri" data-bd="badd">${tx('bd.addBoard')}</button>`;
  el.innerHTML=`<table class="bdadm"><thead><tr><th>${tx('bd.nm')}</th><th>${tx('bd.kind')}</th><th>${tx('bd.wr')}</th><th>${tx('bd.mgr')}</th><th>${tx('bd.cmts')}</th><th></th></tr></thead><tbody>${(BD.boards||[]).map(b=>`<tr><td><b>${esc(b.nm)}</b><br><small class="msg">${tx('bd.n30',b.n30||0)}</small></td><td>${tx('bd.k.'+b.kind)}</td><td>${tx('bd.wr.'+b.wr)}</td><td>${b.mgr.length?b.mgr.map(id=>esc(bdNm(id))).join(', '):'—'}</td><td>${b.cmt?'○':'—'}</td>
    <td class="bdadmb"><button class="btn sm" data-bd="bedit" data-id="${esc(b.id)}">${tx('bd.edit')}</button><button class="btn sm warn" data-bd="bdel" data-id="${esc(b.id)}">${tx('bd.del')}</button></td></tr>`).join('')}</tbody></table>`;}
function bdBoardDlg(id){const b=id?bdB(id):null,S={kind:b?b.kind:'free',wr:b?b.wr:'all',cmt:b?!!b.cmt:true,mgr:b?b.mgr.slice():[]};
  const draw=el=>{el.innerHTML=`<div class="bddlg"><label class="rqfld rqw"><span class="rqlb">${tx('bd.nm')} <i class="apreq">필수</i></span><input id="bdBn" maxlength="30" value="${esc(el.__nm!=null?el.__nm:b?b.nm:'')}"></label>
    <div class="rqfld rqw"><span class="rqlb">${tx('bd.kind')}</span><div class="wkchips">${['notice','dept','free'].map(k=>`<button type="button" class="wkpick" data-bdk="${k}" aria-pressed="${S.kind===k}" ${b?'disabled':''}>${tx('bd.k.'+k)}</button>`).join('')}</div></div>
    <div class="rqfld rqw"><span class="rqlb">${tx('bd.wr')}</span><div class="wkchips">${['adm','all'].map(k=>`<button type="button" class="wkpick" data-bdw="${k}" aria-pressed="${S.wr===k}">${tx('bd.wr.'+k)}</button>`).join('')}</div></div>
    <div class="rqfld rqw"><span class="rqlb">${tx('bd.mgr')}</span><div class="ctcc">${S.mgr.length?S.mgr.map((x,i)=>`<span class="gwtag">${esc(bdNm(x))} <button type="button" class="ctx" data-bdm="${i}" aria-label="${tx('bd.del')}">×</button></span>`).join(''):`<small class="msg">${tx('bd.mgrNone')}</small>`}</div>
      <div class="bdmpk">${msgPick(GS.users.filter(u=>(!u.bot||GS.demo)&&u.role!=='V'),{id:'\u0000'},S.mgr,true)}</div></div>
    <label class="chk"><input type="checkbox" id="bdBc"${S.cmt?' checked':''}>${tx('bd.cmtOn')}</label>
    <p class="msg" id="bdBm" role="status"></p><div class="ctdlgb"><button class="btn" data-bdd="x">취소</button><button class="btn pri" data-bdd="go">${tx('bd.saveEd')}</button></div></div>`;
    msgPickWire(el);};
  msgDlg(b?b.nm:tx('bd.addBoard'),'',el=>{draw(el);el.onclick=async e=>{const t=e.target,keep=()=>{el.__nm=($('bdBn')||{}).value;S.cmt=!!($('bdBc')||{}).checked;S.mgr=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);};
    if(t.closest('[data-bdk]')){keep();S.kind=t.closest('[data-bdk]').dataset.bdk;draw(el);return;}if(t.closest('[data-bdw]')){keep();S.wr=t.closest('[data-bdw]').dataset.bdw;draw(el);return;}
    if(t.closest('[data-bdm]')){keep();S.mgr.splice(+t.closest('[data-bdm]').dataset.bdm,1);draw(el);return;}
    const g=t.closest('[data-bdd]');if(!g)return;if(g.dataset.bdd==='x'){msgDlgX();return;}keep();
    const r=await gApi('POST','brd/boards',{id:b?b.id:'',nm:el.__nm.trim(),kind:S.kind,wr:S.wr,cmt:S.cmt?1:0,mgr:S.mgr,ord:b?b.ord:50});if(!r.ok){$('bdBm').textContent=r.err||'저장하지 못했습니다.';return;}
    msgDlgX();noticeMsg(tx('bd.savedEd'));await bdBoards();bdSide();bdAdmDraw();};});}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-bd]');if(!b||!$('pBd')||$('pBd').hidden&&!b.closest('#mgDlg'))return;const k=b.dataset.bd;
  if(k==='login'){go('msg');return;}
  if(k==='board'){BD.sel=b.dataset.id;BD.p=0;BD.q='';BD.barK='';bdSide();bdLoad();return;}
  if(k==='adm'){BD.view='adm';bdSide();bdDraw();return;}
  if(k==='open'){bdPost(b.dataset.id);return;}
  if(k==='back'){BD.post=null;bdSide();bdLoad();return;}
  if(k==='pg'){BD.p=Math.max(0,BD.p+(+b.dataset.v));bdLoad();return;}
  if(k==='new'){bdEdit(null);return;}
  if(k==='edit'){bdEdit(BD.post);return;}
  if(k==='cancel'){const id=BD.ed&&BD.ed.id;BD.ed=null;if(id&&BD.post){BD.view='post';bdDraw();}else bdLoad();return;}
  if(k==='eb'){bdEdKeep();BD.ed.board=b.dataset.id;if(!bdB(b.dataset.id).can.mgr){BD.ed.pin=false;BD.ed.pu='';}bdEdDraw();return;}
  if(k==='fdel'){bdEdKeep();const E=BD.ed,id=b.dataset.id;if(E.nf.some(f=>f.id===id)){E.nf=E.nf.filter(f=>f.id!==id);gApi('POST',`gw/files/${gE(id)}/del`,{});bdEdDraw();return;}
    const r=await gApi('POST',`brd/posts/${gE(E.id)}/files/${gE(id)}/del`,{});if(r.ok)E.files=E.files.filter(f=>f.id!==id);else $('bdEm').textContent=r.err||'삭제하지 못했습니다.';bdEdDraw();return;}
  if(k==='esave'){bdSave();return;}
  if(k==='del'){if(!await ask(tx('bd.delQ')))return;const r=await gApi('POST',`brd/posts/${gE(BD.post.post.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}noticeMsg('삭제되었습니다.');BD.post=null;await bdBoards();bdSide();bdLoad();return;}
  if(k==='reads'){bdReads();return;}
  if(k==='like'){b.disabled=true;const r=await gApi('POST',`brd/posts/${gE(BD.post.post.id)}/like`,{});b.disabled=false;if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}Object.assign(BD.post.post,{liked:r.liked,likes:r.likes});bdPostDraw();return;}
  if(k==='cadd'){const x=($('bdC')||{}).value||'';if(!x.trim())return;b.disabled=true;const r=await gApi('POST',`brd/posts/${gE(BD.post.post.id)}/cmt`,{x});b.disabled=false;if(!r.ok){noticeMsg(r.err||'댓글을 등록하지 못했습니다.',1);return;}bdPost(BD.post.post.id);return;}
  if(k==='cdel'){if(!await ask('이 댓글을 삭제하시겠습니까?'))return;const r=await gApi('POST',`brd/posts/${gE(BD.post.post.id)}/cmt/${gE(b.dataset.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}bdPost(BD.post.post.id);return;}
  if(k==='badd'){bdBoardDlg('');return;}
  if(k==='bedit'){bdBoardDlg(b.dataset.id);return;}
  if(k==='bdel'){if(!await ask(tx('bd.delBoardQ')))return;const r=await gApi('POST',`brd/boards/${gE(b.dataset.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}noticeMsg('삭제되었습니다.');await bdBoards();if(!bdB(BD.sel))BD.sel=(BD.boards[0]||{}).id||'';bdSide();bdAdmDraw();return;}});
document.addEventListener('change',e=>{if(e.target.id==='bdFile'&&e.target.files.length)bdUpload([...e.target.files]);});
document.addEventListener('input',e=>{if(e.target.id==='bdQ'){BD.q=e.target.value;BD.p=0;clearTimeout(BD.qt);BD.qt=setTimeout(bdLoad,250);}});
/* 팝업 공지: 홈을 열 때 안 읽은 팝업 공지 한 건을 창으로(「오늘 하루 보지 않기」는 이 브라우저에만 저장) */
function bdPopup(L){const P=(L||[]).filter(x=>x.pop);if(!P.length||!$('mgDlg')||!$('mgDlg').hidden)return;const day=new Date().toDateString();let hid={};try{hid=JSON.parse(localStorage.getItem('sd-bdpop')||'{}');}catch(e){}if(hid.d!==day)hid={d:day,ids:[]};
  const x=P.find(p=>!hid.ids.includes(p.id));if(!x||BD.popShown===x.id)return;BD.popShown=x.id;
  msgDlg(tx('bd.pop'),`<div class="bdpop" data-free="1"><p class="msg">${esc(x.bnm||'')} · ${esc(bdNm(x.by))} · ${bdTf(x.t)}</p><h3>${esc(x.ttl)}</h3><div class="ctdlgb"><button class="btn" data-bdp="hide">${tx('bd.popHide')}</button><button class="btn pri" data-bdp="open">${tx('bd.popOpen')}</button></div></div>`,el=>{
    el.querySelector('[data-bdp="hide"]').onclick=()=>{hid.ids.push(x.id);try{localStorage.setItem('sd-bdpop',JSON.stringify(hid));}catch(e){}msgDlgX();};
    el.querySelector('[data-bdp="open"]').onclick=()=>{msgDlgX();go('bd');setTimeout(()=>bdPost(x.id),200);};});}
window.__bd={BD,bdOpen,bdPost};   // 시험용
