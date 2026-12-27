/* ══════════ 3.46.0 통합 홈 — 홈 + 그룹웨어 홈을 하나로 ══════════
   「처리할 일」 한 목록: 운항 · 영업 · 기획 확인 항목(기존) + 결재 · 계약 · 수신 · 회람 · 열람 확인 · 자원 예약 승인(그룹웨어, 서버 사이트에서만).
   커버: 인사말 · 오늘 처리할 일 수 · 공지 한 줄 · 보기(내 업무/영업/운송/기획/전체) · 기안 · 아침 브리핑.
   오른쪽: 오늘 · 다가오는 일정(자원 예약 + 업무 기한) · 바로 작성(양식) · 전사 공지. 그룹웨어 자료는 30초 동안 다시 받지 않음 */
const HX={gw:null,at:0,busy:0,seq:0,f:'all'};
Object.assign(HMCAT,{apv:['결재 대기',2,'gw'],ctr:['계약 처리',2,'gw'],rcv:['수신 문서',1,'gw'],cir:['회람 · 후결',0,'gw'],gdc:['열람 확인',1,'gw'],must:['필독 공지',1,'gw'],svy:['설문 응답',0,'gw'],ob:['입사 · 퇴직 할 일',1,'gw'],rsv:['자원 예약 승인',1,'gw'],aud:['수검 · 점검',1,'gw'],wl:['업무 일지',1,'gw']});
const HXF={all:'전체',gw:'결재 · 계약',ops:'운항 · 운송',sal:'영업',pln:'기획'};
const hxYmd=n=>{const d=new Date(Date.now()+n*864e5);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const hxOn=()=>typeof GS!=='undefined'&&GS.on&&!!window.__gsrv;
async function hxLoad(force){if(!hxOn()){HX.gw=null;return;}if(HX.busy||(!force&&HX.gw&&Date.now()-HX.at<30e3))return;HX.busy=1;const k=++HX.seq,d0=new Date();d0.setHours(0,0,0,0);const t0=d0.getTime();
  try{const [ib,ct,bk,it,nt,fm,sv,ob,mt,cl,au,wj]=await Promise.all([gApi('GET','gw/inbox'),gApi('GET','ctr/list?box=todo'),gApi('GET',`res/books?from=${t0}&to=${t0+7*864e5}`),gApi('GET','res/items'),gApi('GET','brd/home'),gApi('GET','gw/forms'),gApi('GET','sv/list?box=todo'),gApi('GET','hr/tasks'),typeof canPage!=='function'||canPage('mt')?gApi('GET','mt/my'):{},gApi('GET',`cal?from=${hxYmd(0)}&to=${hxYmd(7)}`),gApi('GET','aud/my'),gApi('GET','wl/my')]);
    if(k!==HX.seq)return;const me=GS.me||{},inDept=uid=>{const x=GS.users.find(y=>y.id===uid);return uid===me.id||(!!x&&!!me.dept&&x.dept===me.dept);},items={};(it.ok?it.rows||[]:[]).forEach(x=>items[x.id]=x.nm);
    HX.gw={cal:cl&&cl.ok?(cl.rows||[]).filter(x=>['me','dept','co'].includes(x.k)||x.k==='aud'&&!x.dl):[],aud:au&&au.ok?au:null,wl:wj&&wj.ok?wj:null,mt:mt&&mt.ok?mt.rows||[]:[],ib:ib.ok?ib:null,ct:ct.ok?ct.rows||[]:[],bk:(bk.ok?bk.rows||[]:[]).filter(b=>(b.st==='ok'||b.st==='req')&&inDept(b.uid)).map(b=>Object.assign({inm:items[b.item]||''},b)),
      nt:nt.ok?(nt.notice||[]).slice(0,4):[],must:nt.ok?nt.must||[]:[],sv:sv&&sv.ok?sv.rows||[]:[],ob:ob&&ob.ok?ob:null,forms:fm.ok?fm.forms||[]:[],favs:fm.ok?fm.favs||[]:[]};HX.at=Date.now();
    if(ib.ok&&typeof wkBadge==='function'){WK.d=ib;wkBadge(ib.n);}}finally{HX.busy=0;}
  if($('pTodo')&&!$('pTodo').hidden){renderTodo();ckHome();if(HX.gw&&typeof bdPopup==='function')bdPopup(HX.gw.must);}}
function hxPing(){if(hxOn()&&!HX.gw&&$('pTodo')&&!$('pTodo').hidden)hxLoad();}
/* 그룹웨어 항목 → 홈 목록 항목 */
function hxItems(){const G=HX.gw;if(!G)return [];const I=[],ib=G.ib||{},bt=(a,id,t,pri)=>`<button class="btn sm${pri?' pri':''}" data-hx="${a}" data-id="${esc(id)}">${t}</button>`,ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d>=1?` · ${d}일 경과`:'';};
  G.ct.forEach(c=>I.push({c:'ctr',sv:2,t:`<b>${esc(c.ttl)}</b> · ${esc(c.no)} · <span data-noi18n>${esc(c.party)}</span> · ${c.my==='sign'?tL('서명 차례','Your signature'):c.my==='rev'?tL('검토 차례','Your review'):tL('열람 차례','Your acknowledgement')}`,b:bt('ctr',c.id,c.my==='sign'?'서명':c.my==='rev'?'검토':'열람 확인',1),k:'0'}));
  (ib.apv||[]).forEach(x=>I.push({c:'apv',sv:2,t:`<b>${esc(x.ttl)}</b> · <span data-noi18n>${esc(x.fnm||'')}</span>${x.by?' · '+esc((apvU(x.by)||{}).nm||''):''}${ago(x.u)}`,b:bt('apv',x.id,'열람',1),k:'0'}));
  (ib.recv||[]).filter(x=>x.rst==='new').forEach(x=>I.push({c:'rcv',sv:1,t:`<b>${esc(x.ttl)}</b> · ${esc(x.fnm||'')} · 접수 대기`,b:bt('recv',x.id,'접수'),k:'1'}));
  (ib.res||[]).forEach(x=>I.push({c:'rsv',sv:1,t:`<b>${esc(x.ttl||'')}</b> · ${esc(x.inm||x.nm||'')} · ${esc((apvU(x.uid)||{}).nm||'')}`,b:bt('rsv',x.id,'승인 처리'),k:'1'}));
  (G.must||[]).forEach(x=>I.push({c:'must',sv:1,t:`<b>${esc(x.ttl)}</b> · <span data-noi18n>${esc(x.bnm||'')}</span> · <span data-noi18n>${esc((apvU(x.by)||{}).nm||'')}</span>${x.pinUntil?tL(' · '+esc(x.pinUntil)+'까지',' · Until '+esc(x.pinUntil)):''}`,b:bt('bd',x.id,'열람',1),k:'2'}));
  (G.sv||[]).forEach(x=>I.push({c:'svy',sv:0,t:`<b>${esc(x.ttl)}</b> · <span data-noi18n>${esc((apvU(x.by)||{}).nm||'')}</span>${x.due?tL(' · '+esc(x.due)+' 마감',' · Due '+esc(x.due)):''}`,b:bt('svy',x.id,'응답'),k:'3'}));
  (ib.doc||[]).forEach(x=>I.push({c:'gdc',sv:1,t:`<b>${esc(x.ttl)}</b> · <span data-noi18n>${esc(x.space||'')}</span> ${tL((x.rev||1)+'판','Rev. '+(x.rev||1))}`,b:bt('gdc',x.id,'열람 확인'),k:'2'}));
  [...(ib.circ||[]),...(ib.post||[])].forEach(x=>I.push({c:'cir',sv:0,t:`<b>${esc(x.ttl)}</b> · ${esc(x.fnm||'')}`,b:bt('cir',x.id,'열람'),k:'3'}));
  if(G.aud)G.aud.rows.forEach(x=>{const lt=x.due&&x.due<G.aud.td,hi=lt||x.k==='v'||x.k==='f'&&x.st==='op';I.push({c:'aud',sv:hi?2:1,t:`<b data-noi18n>${esc(x.txt.slice(0,80))}</b> · <span data-noi18n>${esc(x.ttl)}</span>${x.due?` · ${tL('기한','Due')} ${esc(x.due)}${lt?' '+tL('지남','(overdue)'):''}`:''}`,b:bt('aud',x.aud,x.k==='v'?tL('확인','Review'):x.k==='p'?tL('준비','Prepare'):x.st==='op'?tL('계획 작성','Write plan'):tL('조치 결과 작성','Report action'),hi),k:hi?'0':'2'});});
  if(G.wl){G.wl.ack.forEach(x=>I.push({c:'wl',sv:x.imp?2:1,t:`<b data-noi18n>${esc(x.ttl)}</b> · ${wjL(WJ_K[x.kind])} · ${wjDn(x.dept)}`,b:bt('wl',x.id,tL('확인','Confirm'),x.imp),k:x.imp?'0':'2'}));G.wl.fu.forEach(x=>{const lt=x.due&&x.due<=G.wl.td;I.push({c:'wl',sv:lt?2:1,t:`<b data-noi18n>${esc(x.ttl.slice(0,80))}</b> · ${tL('후속 조치','Follow-up')}${x.due?` · ${tL('기한','Due')} ${esc(x.due)}`:''}`,b:bt('wl',x.id,tL('열기','Open'),lt),k:lt?'0':'2'});});}
  I.push(...obHome(G.ob));
  return I;}
function hxNum(){const G=HX.gw;if(!G)return null;const ib=G.ib||{},a=(ib.apv||[]).length,c=G.ct.length;return {a,c,n:a+c};}
/* 커버 */
function hxCover(n){const el=$('hxHi');if(!el)return;const me=(hxOn()&&GS.me)||(typeof meUser==='function'&&meUser())||null,nm=me&&me.nm;
  el.textContent=nm?`${nm}님, 오늘 처리할 일 ${n}건`:`홈 — 오늘 처리할 일 ${n}건`;
  const nt=$('hxNt'),G=HX.gw,m=G&&((G.must||[])[0]||G.nt[0]);if(nt){nt.hidden=!m;if(m){const u=apvU(m.by)||{};nt.innerHTML=`<button class="hxntb" data-hx="bd" data-id="${esc(m.id)}"><b>${m.pin?'필독':'공지'}</b> ${esc(String(m.ttl).slice(0,80))} <small>${esc(u.nm||'')}</small></button>`;}}
  const nw=$('hxNew');if(nw)nw.hidden=!hxOn();}
/* 오른쪽 — 일정에 더할 자원 예약, 바로 작성, 공지 */
function hxEvents(){const G=HX.gw;if(!G)return [];const z=n=>String(n).padStart(2,'0'),ymd=t=>{const d=new Date(t);return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;},hm=t=>{const d=new Date(t);return `${z(d.getHours())}:${z(d.getMinutes())}`;};
  return (G.cal||[]).map(x=>[x.d<hxYmd(0)?hxYmd(0):x.d,`${x.s?x.s+' ':''}${x.k==='dept'?tL('부서','Dept')+' · ':x.k==='co'?tL('전사','Company')+' · ':x.k==='aud'?tL('점검','Audit')+' · ':''}${x.t}${x.pl?' · '+x.pl:''}`,1]).concat((G.mt||[]).map(m=>[m.d,`${m.tm?m.tm+' ':''}${tL('회의','Meeting')} · ${m.ttl}${m.place?' · '+m.place:''}`,1])).concat(G.bk.filter(b=>b.e>Date.now()).map(b=>[ymd(b.s),`${hm(b.s)} ${b.ttl}${b.inm?' · '+b.inm:''}${b.st==='req'?' (승인 대기)':''}`,1]));}
function hxSideBoxes(){const G=HX.gw;if(!G)return '';const crew=['fc','cc'].includes(window.__job||''),fav=G.forms.filter(f=>G.favs.includes(f.id)),   /* 3.140.0 승무원: 기본 양식을 휴가 · 안전 보고 · 증명서 · 교육 · 경조금으로, 회의실 · 계약 대신 근무 교환 · 내 스케줄 */
    def=crew?['f_leave','f_lvc','f_safety','f_cert','f_edu','f_gift']:['f_leave','f_exp','f_gian','f_tripd','f_safety','f_pum'],F=(fav.length?fav:def.map(id=>G.forms.find(f=>f.id===id)).filter(Boolean)).slice(0,6);
  return `<div class="hmbox hxforms"><h4>바로 작성 <button class="btn sm" data-hx="new">양식 전체</button></h4><div class="hxfg">${F.map(f=>`<button class="btn" data-hx="form" data-id="${esc(f.id)}">${esc(f.nm)}</button>`).join('')}${crew?'<button class="btn" data-hx="crsw">근무 교환 요청</button><button class="btn" data-hx="crmy">내 스케줄</button>':'<button class="btn" data-hx="res">회의실 예약</button><button class="btn" data-hx="ctnew">계약 등록</button>'}</div></div>`
    +`<div class="hmbox"><h4>공지 <button class="btn sm" data-hx="bdall">게시판</button></h4>${G.nt.length?G.nt.map(m=>`<button class="hmr hxnt${m.read?'':' un'}" data-hx="bd" data-id="${esc(m.id)}">${m.pin?'<b class="hxmust">필독</b> ':''}${esc(String(m.ttl).slice(0,60))}<small>${esc(m.bnm||'')} · ${esc((apvU(m.by)||{}).nm||'')}</small></button>`).join(''):'<p class="msg">공지가 없습니다.</p>'}</div>`;}
/* 동작 */
document.addEventListener('click',e=>{const b=e.target.closest('[data-hx]');if(!b||!b.closest('#pTodo'))return;const a=b.dataset.hx,id=b.dataset.id||'';
  if(a==='f'){HX.f=b.dataset.v;renderTodo();return;}
  if(a==='apv'||a==='cir'){GW.box=a==='apv'?'apv':'circ';GW.sel='';go('wk');setTimeout(()=>{try{gwDoc(id);}catch(_){}} ,350);return;}
  if(a==='recv'){GW.box='recv';GW.sel='';go('wk');return;}
  if(a==='crsw'||a==='crmy'){if(typeof CW!=='undefined'){CW.view=a==='crsw'?'sw':'my';}go('crw');return;}if(a==='ctr'){go('ct');setTimeout(()=>ctDoc(id),200);return;}if(a==='ctnew'){go('ct');setTimeout(()=>ctEdit(null),200);return;}
  if(a==='gdc'){if(typeof wkDocDlg==='function')wkDocDlg(id);return;}
  if(a==='rsv'){RS.mode='todo';go('rs');return;}if(a==='res'){RS.mode='grid';go('rs');return;}if(a==='cal'){CAL.v='m';go('cal');return;}
  if(a==='new'){RQ.go={pick:1};go('rq');return;}if(a==='form'){RQ.go={form:id};go('rq');return;}if(a==='msg'){go('msg');return;}
  if(a==='bd'){go('bd');setTimeout(()=>bdPost(id),200);return;}if(a==='aud'||a==='wl'){msgOpenTo(a,id);return;}if(a==='svy'){go('sv');setTimeout(()=>syDoc(id),200);return;}if(a==='bdall'){BD.sel='b_notice';BD.view='list';go('bd');return;}});
setInterval(()=>{if(hxOn()&&$('pTodo')&&!$('pTodo').hidden&&!document.hidden)hxLoad();},60e3);
