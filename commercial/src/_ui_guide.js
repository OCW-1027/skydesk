/* ── 도움말(3.163.0): 화면마다 차례대로 따라 하기(3.172.0: 「1강」 · 「강좌」 같은 말은 쓰지 않음) ── 글 · 그림 · 영상은 assets/guide/에서 필요할 때 받음. */
const HG_B=(typeof location!=='undefined'&&/^http/.test(location.protocol)?'':'https://liberaura-works.pages.dev')+'/assets/guide/',GDE={id:'',k:'',lang:'ko',q:'',ix:null,seq:0,done:{},fav:[],sec:[],it:{},ed:0};
/* 내 도움말 설정: 즐겨찾기 · 순서 · 마친 항목. 이 기기와 계정(서버)에 함께 저장 */
const hgSet=v=>{if(!v||typeof v!=='object')return;(Array.isArray(v.done)?v.done:Object.keys(v.done||{})).forEach(k=>GDE.done[k]=1);GDE.fav=Array.isArray(v.fav)?v.fav.slice():GDE.fav;GDE.sec=Array.isArray(v.sec)?v.sec.slice():GDE.sec;GDE.it=v.it&&typeof v.it==='object'?v.it:GDE.it;};
const hgGet=()=>({done:Object.keys(GDE.done),fav:GDE.fav,sec:GDE.sec,it:GDE.it});
// 소유자를 알 수 없는 옛 공용 sdGuide는 다른 계정으로 가져오지 않는다.
const hgUser=()=>GS.on&&GS.me&&GS.me.id||'';
function hgBind(){
  const uid=hgUser();
  if(GDE.uid===uid)return;
  clearTimeout(GDE.sv);clearTimeout(GDE.t);
  Object.assign(GDE,{uid,cache:uid?'sdGuide:'+uid:'sdGuide:local',pull:null,pending:null,sv0:null,done:{},fav:[],sec:[],it:{},ed:0});
  try{hgSet(JSON.parse(localStorage.getItem(GDE.cache)||'{}'));}catch(e){}
}
/* 업무별 과정: 새 도움말이 있는 화면만 보임. 차례는 사람마다 변경할 수 있음 */
const HG_C=()=>{const C=[['all',tL('전 직원 기본','Everyone'),['todo','rq','wk','bd','gd','mt','wl','cal','aud','rs','og','sv','my','att','trn','eln','tsc','qlf','cert','msg']],['stn',tL('지점 · 운송','Station'),['stn','srp','skp','rtk','sft','mt']],['sal',tL('영업','Sales'),['dash','sis','prm','entry','fare','gpl']],['pln',tL('기획','Planning'),['net','slot','mkt','sup']],['ops',tL('운항 · 승무원','Flight operations and crew'),['chart','live','crw']],['hr',tL('인사 · 급여','HR and payroll'),['hrm','pay','trn','eln','tsc','qlf','cert','att']],['ct',tL('계약 · 총무','Contracts'),['ct','gd','rs','fm']],['mgt',tL('경영','Management'),['kpi','bud']],['adm',tL('관리자','Administrators'),['adm','acl','cfg','fm','itg','sched','fleet']]];
  const by=(L,O,f)=>O&&O.length?L.map((x,i)=>[x,i]).sort((a,b)=>{const p=O.indexOf(f(a[0])),q=O.indexOf(f(b[0]));return (p<0?999+a[1]:p)-(q<0?999+b[1]:q);}).map(x=>x[0]):L;return by(C.map(c=>[c[0],c[1],by(c[2].filter(i=>GDE.ix[i]),GDE.it[c[0]],x=>x)]).filter(c=>c[2].length),GDE.sec,c=>c[0]);};
const hgJs=(p,ok)=>ok()?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src=HG_B+p+'?v='+(window.SD_BUILD||'');s.onload=()=>ok()?res():rej(new Error('empty'));s.onerror=()=>rej(new Error('load'));document.head.appendChild(s);});
const hgSrc=p=>HG_B+p+'?v='+(window.SD_BUILD||''),hgMin=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`,hgKey=(id,k)=>id+'/'+k;
function hgSave(){
  const uid=GDE.uid;
  if(uid!==hgUser()){hgBind();return;}
  const data=JSON.stringify(hgGet());
  try{localStorage.setItem(GDE.cache,data);}catch(e){}
  if(!uid)return;
  if(GDE.pull){GDE.pull.changed=true;return;}
  if(GDE.pending){GDE.pending.changed=true;hgPull();return;}
  clearTimeout(GDE.sv);
  GDE.sv=setTimeout(()=>{
    if(uid===GDE.uid&&uid===hgUser())gApi('POST','guide',{v:JSON.parse(data)});
  },700);
}
async function hgPull(){
  const uid=GDE.uid;
  if(!uid||uid!==hgUser()||GDE.sv0===uid||GDE.pull)return;
  const req=GDE.pull=GDE.pending||{start:JSON.parse(JSON.stringify(hgGet()))};
  let r;
  try{r=await gApi('GET','guide');}catch(e){r=null;}
  if(req!==GDE.pull)return;
  GDE.pull=null;
  if(uid!==hgUser())return;
  if(!r||!r.ok){GDE.pending=req;return;}
  GDE.pending=null;
  GDE.sv0=uid;
  const before=JSON.stringify(hgGet()),cur=JSON.parse(before),base=req.start;
  if(r.v)hgSet(r.v);
  // 처음 읽는 동안 바뀐 항목만 서버 설정에 반영한다.
  if(req.changed){
    const changed=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
    if(changed(cur.fav,base.fav)){
      const keep=new Set(cur.fav);
      GDE.fav=[...cur.fav,...GDE.fav.filter(k=>!keep.has(k)&&!base.fav.includes(k))].slice(0,60);
    }
    if(req.reset){GDE.sec=[];GDE.it={};}
    if(changed(cur.sec,base.sec))GDE.sec=cur.sec;
    for(const k of new Set([...Object.keys(base.it),...Object.keys(cur.it)])){
      if(changed(cur.it[k],base.it[k])){if(cur.it[k])GDE.it[k]=cur.it[k];else delete GDE.it[k];}
    }
    hgSave();
  }else if(r.v){
    try{localStorage.setItem(GDE.cache,JSON.stringify(hgGet()));}catch(e){}
  }
  if(before!==JSON.stringify(hgGet())&&!$('help').hidden&&!GDE.ed)guideDraw(1);
}
const hgFavT=k=>{const [id,l]=k.split('/'),g=GDE.ix[id];if(!g)return '';if(!l)return g.t;const i=g.L.findIndex(x=>x[0]===l);return i<0?'':`${g.t} · ${g.L[i][1]}`;},hgFavs=()=>GDE.fav.filter(hgFavT);
const hgStar=k=>{const on=GDE.fav.includes(k);return `<button type="button" class="hgstar" data-hg="fav" data-f="${esc(k)}" aria-pressed="${on}" aria-label="${esc(tL('즐겨찾기','Favorite')+': '+hgFavT(k))}" title="${on?tL('즐겨찾기에서 제외','Remove from favorites'):tL('즐겨찾기에 추가','Add to favorites')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg></button>`;};
const hgTabs=()=>[...document.querySelectorAll('.tabs [data-tab][data-g],[role="tab"][data-tab][data-g]')].map(b=>({id:b.dataset.tab,g:b.dataset.g,t:b.dataset.tab==='todo'&&GDE.ix.todo?GDE.ix.todo.t:[...b.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()})),hgGrp=()=>Object.fromEntries([...document.querySelectorAll('button[data-g]:not([data-tab])')].map(b=>[b.dataset.g,b.firstChild?b.firstChild.textContent.trim():'']));
async function guideOpen(pg,k0){hgBind();const el=$('guide');$('help').hidden=false;histPush('help');const lg=SDL.lang==='en'?'en':'ko',n=++GDE.seq;el.innerHTML=`<p class="hgload">${tL('불러오는 중','Loading')}</p>`;
  try{try{await hgJs(lg+'/index.js',()=>window.GUIDEIX&&GUIDEIX[lg]);GDE.lang=lg;}catch(e){if(lg==='ko')throw e;}if(!(window.GUIDEIX&&GUIDEIX[lg]&&Object.keys(GUIDEIX[lg]).length)){await hgJs('ko/index.js',()=>window.GUIDEIX&&GUIDEIX.ko);GDE.lang='ko';}GDE.ix=GUIDEIX[GDE.lang];}
  catch(e){if(n===GDE.seq)el.innerHTML=`<p class="hgload">${tL('도움말을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.','Could not load the guide. Check your connection.')}</p>`;return;}
  if(n!==GDE.seq)return;GDE.q='';GDE.ed=0;await guideGo(pg&&GDE.ix[pg]?pg:'',pg&&GDE.ix[pg]&&k0||'');hgPull();}
async function guideGo(id,k,keep){const n=++GDE.seq;if(id){try{await hgJs(`${GDE.lang}/${id}.js`,()=>window.GUIDE&&GUIDE[GDE.lang+'/'+id]);}catch(e){noticeMsg(tL('도움말을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.','Could not load the guide. Check your connection.'),1);return;}if(n!==GDE.seq)return;}
  GDE.id=id;GDE.k=k||'';guideDraw();const m=$('hgMain');if(m&&!keep)m.scrollTop=0;if(m)m.focus({preventScroll:true});}
function guideNav(){const T=hgTabs(),N=hgGrp(),G=[],F=hgFavs();T.forEach(t=>{let g=G.find(x=>x.g===t.g);if(!g){g={g:t.g,L:[]};G.push(g);}g.L.push(t);});
  return (F.length?`<details open><summary>${tL('즐겨찾기','Favorites')}</summary>${F.map(k=>`<button type="button" data-hg="les" data-id="${esc(k.split('/')[0])}" data-k="${esc(k.split('/')[1]||'')}"><span>${esc(hgFavT(k))}</span></button>`).join('')}</details>`:'')+G.sort((a,b)=>Object.keys(N).indexOf(a.g)-Object.keys(N).indexOf(b.g)).map(g=>{const L=g.L.filter(t=>GDE.ix[t.id]);if(!L.length)return '';const on=L.some(t=>t.id===GDE.id);return `<details${on||!GDE.id&&g.g==='wk'?' open':''}><summary>${esc(N[g.g]||g.L[0].t)}</summary>${L.map(t=>`<button type="button" data-hg="go" data-id="${esc(t.id)}"${t.id===GDE.id?' aria-current="page"':''}><span>${esc(t.t)}</span>${hgPct(t.id)}</button>`).join('')}</details>`;}).join('');}
function hgPct(id){const L=GDE.ix[id].L,n=L.filter(l=>GDE.done[hgKey(id,l[0])]).length;return n?`<small${n===L.length?' class="ok"':''}>${n===L.length?tL('완료','Done'):`${n}/${L.length}`}</small>`:'';}
/* 화면에서 떼어 낸 영상은 소리가 계속 남 → 떼기 전에 멈춤. 같은 도움말을 다시 그릴 때는 보던 곳부터 이어서 */
const hgMute=()=>{const v=$('hgVid');if(!v||!v.currentSrc&&v.paused)return null;const o={s:v.getAttribute('src'),t:v.currentTime,p:!v.paused&&!v.ended};v.pause();return o;};
function guideDraw(keep){const old=hgMute(),el=$('guide'),y=keep&&$('hgMain')?$('hgMain').scrollTop:0,G=GDE.id&&GUIDE[GDE.lang+'/'+GDE.id];
  el.innerHTML=`<nav class="hgnav" id="hgNav" aria-label="${tL('도움말 목차','Guide contents')}"><button type="button" class="hghome" data-hg="home"${GDE.id||GDE.q?'':' aria-current="page"'}>${tL('전체 도움말','All guides')}</button>${guideNav()}</nav><main class="hgmain" id="hgMain" tabindex="-1">${GDE.q?guideFind():!G?guideHome():GDE.k==='all'?guideAll(G):GDE.k?guideLes(G):guideCover(G)}</main>`;
  el.querySelectorAll('[data-s]').forEach(x=>{const u=hgSrc(x.dataset.s);if(x.tagName==='SOURCE')x.srcset=u;else x.src=u;});$('hgOpen').hidden=!G||!canPage(GDE.id);if(y)$('hgMain').scrollTop=y;const v=$('hgVid');if(keep&&old&&old.t&&v&&v.getAttribute('src')===old.s){v.currentTime=old.t;if(old.p)v.play().catch(()=>{});}}
const hgBtn=(id,t)=>`<div class="hgcw"><button type="button" class="hgcard" data-hg="go" data-id="${esc(id)}"><b>${esc(t)}</b><span>${esc(GDE.ix[id].lead)}</span><small>${tL(`항목 ${GDE.ix[id].L.length}개`,`${GDE.ix[id].L.length} topics`)}${GDE.ix[id].len?` · ${tL('영상','video')} ${hgMin(GDE.ix[id].len)}`:''}</small>${hgPct(id)}</button>${hgStar(id)}</div>`;
function guideHome(){const C=HG_C(),F=hgFavs(),T=Object.fromEntries(hgTabs().map(t=>[t.id,t.t])),nm=i=>T[i]||GDE.ix[i].t,row=(k,t,x)=>`<li data-k="${esc(k)}"><button type="button" class="hghd" aria-label="${esc(tL(`${t} 순서 변경. 위아래 화살표로도 옮깁니다`,`Move ${t}. Arrow keys also work`))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg></button><span>${esc(t)}</span>${x||''}</li>`;
  if(GDE.ed)return `<div class="hgwrap"><div class="hghh"><h1>${tL('순서 변경','Change order')}</h1><span><button type="button" class="btn" data-hg="reset">${tL('처음 순서로','Restore default')}</button><button type="button" class="btn pri" data-hg="ed">${tL('마침','Done')}</button></span></div><p class="hglead">${tL('왼쪽 손잡이를 잡고 위아래로 끌어 옮깁니다. 변경한 순서는 바로 저장됩니다.','Drag the handle on the left. Changes are saved right away.')}</p>
    ${F.length?`<section class="hgcs"><h2>${tL('즐겨찾기','Favorites')}</h2><ol class="hgol" data-ol="fav">${F.map(k=>row(k,hgFavT(k),hgStar(k))).join('')}</ol></section>`:''}${C.map(([c,n,L],i)=>`<section class="hgcs"><div class="hghh"><h2>${n}</h2><span><button type="button" class="btn sm" data-hg="up" data-c="${c}"${i?'':' disabled'}>${tL('위로','Up')}</button><button type="button" class="btn sm" data-hg="dn" data-c="${c}"${i<C.length-1?'':' disabled'}>${tL('아래로','Down')}</button></span></div><ol class="hgol" data-ol="${c}">${L.map(i=>row(i,nm(i))).join('')}</ol></section>`).join('')}</div>`;
  return `<div class="hgwrap"><div class="hghh"><h1>${tL('도움말','Guide')}</h1><button type="button" class="btn" data-hg="ed">${tL('순서 변경','Change order')}</button></div><p class="hglead">${tL('화면마다 사용 방법을 순서대로 안내합니다. 맡은 업무에서 선택하거나 위에서 검색하세요.','Step-by-step guides for every screen. Choose your role, or search above.')}</p>${dgoHtml()}
    <section class="hgcs"><h2>${tL('즐겨찾기','Favorites')}</h2>${F.length?`<div class="hgfv">${F.map(k=>`<div class="hgcw"><button type="button" class="hgfb" data-hg="les" data-id="${esc(k.split('/')[0])}" data-k="${esc(k.split('/')[1]||'')}">${esc(hgFavT(k))}</button>${hgStar(k)}</div>`).join('')}</div>`:`<p class="hgno">${tL('별표를 누르면 자주 보는 도움말이 여기에 모입니다.','Select a star to keep a guide here.')}</p>`}</section>
    ${(x=>x?`<section class="hgcs"><h2>${tL('화면에서 따라 하기','Follow along on the screen')}</h2><p class="hgno">${tL('실제 화면에서 누를 곳을 하나씩 짚어 드립니다.','The app points to each button in turn on the real screen.')}</p>${x}</section>`:'')(flwList())}
    ${C.map(([c,n,L])=>`<section class="hgcs"><h2>${n}</h2><div class="hgcards">${L.map(i=>hgBtn(i,nm(i))).join('')}</div></section>`).join('')}</div>`;}
/* 끌어 옮기기: 손잡이만. 놓는 순간 저장 */
const hgOrd=ol=>{const L=[...ol.children].map(x=>x.dataset.k),c=ol.dataset.ol;if(c==='fav')GDE.fav=[...L,...GDE.fav.filter(k=>!L.includes(k))];else GDE.it[c]=L;hgSave();const n=$('hgNav');if(n)n.scrollTop=n.scrollTop;};
document.addEventListener('pointerdown',e=>{const h=e.target.closest('#guide .hghd');if(!h||e.button)return;e.preventDefault();const li=h.closest('li'),ol=li.parentNode;h.focus();try{h.setPointerCapture(e.pointerId);}catch(x){}li.classList.add('mv');let ch=0;
  const mv=v=>{const o=[...ol.children].filter(x=>x!==li),n=o.find(x=>{const r=x.getBoundingClientRect();return v.clientY<r.top+r.height/2;})||null;if(n!==li.nextElementSibling){ol.insertBefore(li,n);ch=1;try{h.setPointerCapture(e.pointerId);}catch(x){}}const m=$('hgMain').getBoundingClientRect();if(v.clientY<m.top+50)$('hgMain').scrollTop-=12;else if(v.clientY>m.bottom-50)$('hgMain').scrollTop+=12;},
    up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);li.classList.remove('mv');if(ch){h.focus({preventScroll:true});hgOrd(ol);}};
  document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);});
document.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('#guide .hghd');if(!h||e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();const li=h.closest('li'),ol=li.parentNode,t=e.key==='ArrowUp'?li.previousElementSibling:li.nextElementSibling;if(!t)return;ol.insertBefore(li,e.key==='ArrowUp'?t:t.nextElementSibling);h.focus();hgOrd(ol);});
/* 영상은 assets/help/ 주소로: 서버(functions/assets/help)가 부분 전송(206)을 해야 아이폰에서 재생되고 원하는 때로 옮겨짐 */
const hgVid=G=>G.len?`<video class="hgvid" id="hgVid" controls playsinline preload="none" poster="${hgSrc(`${GDE.lang}/${GDE.id}/poster.webp`)}" src="${HG_B.replace('guide/','help/')}${GDE.lang}_${GDE.id}.mp4?v=${window.SD_BUILD||''}"></video>`:'';
function guideCover(G){const L=G.L,nx=L.find(l=>!GDE.done[hgKey(GDE.id,l.k)])||L[0],st=L.some(l=>GDE.done[hgKey(GDE.id,l.k)]);
  return `<div class="hgwrap"><p class="hgcr">${esc(hgGrp()[(hgTabs().find(t=>t.id===GDE.id)||{}).g]||'')}</p><div class="hghh"><h1>${esc(G.t)}</h1>${hgStar(GDE.id)}</div><p class="hglead">${G.lead}</p><p class="hgact"><button type="button" class="btn pri" data-hg="les" data-k="${nx.k}">${st?tL('이어서 보기','Continue'):tL('처음부터 보기','Start')}</button><button type="button" class="btn" data-hg="les" data-k="all">${tL('한 번에 보기','View all')}</button></p>${hgVid(G)}${(x=>x?`<h2>${tL('화면에서 따라 하기','Follow along on the screen')}</h2><p class="hgno">${tL('실제 화면에서 누를 곳을 하나씩 짚어 드립니다.','The app points to each button in turn on the real screen.')}</p>${x}`:'')(flwList(GDE.id))}
  <h2>${tL('목차','Contents')}</h2><ol class="hgls">${L.map((l,i)=>`<li><button type="button" data-hg="les" data-k="${l.k}"><i>${i+1}</i><span>${esc(l.t)}</span>${l.at!=null?`<small>${tL(`영상 ${hgMin(l.at)}부터`,`video from ${hgMin(l.at)}`)}</small>`:''}${GDE.done[hgKey(GDE.id,l.k)]?`<em>${tL('완료','Done')}</em>`:''}</button></li>`).join('')}</ol>
  ${G.goal.length?`<h2>${tL('마치면 할 수 있는 것','What you will be able to do')}</h2><ul class="hggoal">${G.goal.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${G.who||G.before?`<dl class="hgdl">${G.who?`<dt>${tL('사용 대상','For')}</dt><dd>${G.who}</dd>`:''}${G.before?`<dt>${tL('시작 전에','Before you start')}</dt><dd>${G.before}</dd>`:''}</dl>`:''}${G.qa?`<h2>${tL('자주 묻는 질문','Questions')}</h2>${G.qa}`:''}</div>`;}
const hgHd=(G,l,i)=>`<header class="hglh"><h1><span>${i+1}</span>${esc(l.t)}${hgStar(GDE.id+'/'+l.k)}</h1>${l.at!=null?`<button type="button" class="hgvt" data-hg="at" data-at="${l.at}">▶ ${tL(`영상 ${hgMin(l.at)}부터 보기`,`Watch from ${hgMin(l.at)}`)}</button>`:''}</header>`;
function guideLes(G){const i=G.L.findIndex(l=>l.k===GDE.k);if(i<0){GDE.k='';return guideCover(G);}const l=G.L[i],p=G.L[i-1],n=G.L[i+1];
  return `<div class="hgwrap"><p class="hgcr"><button type="button" class="hglk" data-hg="go" data-id="${esc(GDE.id)}">${esc(G.t)}</button></p><div class="hgpg" role="img" aria-label="${tL(`${G.L.length}개 중 ${i+1}번째`,`${i+1} of ${G.L.length}`)}">${G.L.map((x,j)=>`<i class="${j===i?'on':GDE.done[hgKey(GDE.id,x.k)]?'ok':''}"></i>`).join('')}</div>${hgHd(G,l,i)}<div id="hgPlay"></div><div class="hgbody">${l.h}</div>
  <footer class="hgft">${p?`<button type="button" class="btn" data-hg="les" data-k="${p.k}">${tL('이전','Back')}</button>`:'<span></span>'}<button type="button" class="btn pri" data-hg="nx" data-k="${n?n.k:''}">${n?`${tL('다음','Next')}: ${esc(n.t)}`:tL('마쳤습니다','Finish')}</button></footer></div>`;}
function guideAll(G){return `<div class="hgwrap hgall"><p class="hgcr"><button type="button" class="hglk" data-hg="go" data-id="${esc(GDE.id)}">${esc(G.t)}</button></p>${hgVid(G)}${G.L.map((l,i)=>`<section>${hgHd(G,l,i)}<div class="hgbody">${l.h}</div></section>`).join('')}${G.qa?`<section><h2>${tL('자주 묻는 질문','Questions')}</h2>${G.qa}</section>`:''}</div>`;}
function guideFind(){const W=GDE.q.toLowerCase().split(/\s+/).filter(Boolean),R=[];Object.entries(GDE.ix).forEach(([id,g])=>{const hit=(k,t,x)=>{const s=(g.t+' '+t+' '+x).toLowerCase();if(!W.every(w=>s.includes(w)))return;const p=x.toLowerCase().indexOf(W[0]),a=Math.max(0,p-30);R.push({id,k,t,s:(t.toLowerCase().includes(W[0])?20:0)+(g.t.toLowerCase().includes(W[0])?10:0)+W.reduce((n,w)=>n+Math.min(5,x.toLowerCase().split(w).length-1),0),x:p<0?x.slice(0,110):(a?'… ':'')+x.slice(a,a+110)});};g.L.forEach(l=>hit(l[0],l[1],l[3]));if(g.q)hit('',tL('자주 묻는 질문','Questions'),g.q);});R.sort((a,b)=>b.s-a.s);
  const words=[...new Set(W)].sort((a,b)=>b.length-a.length).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const re=words.length?new RegExp('('+words.join('|')+')','gi'):null;
  const mk=t=>re?t.split(re).map((x,i)=>i%2?`<mark>${esc(x)}</mark>`:esc(x)).join(''):esc(t);
  return `<div class="hgwrap"><h1>${tL(`「${esc(GDE.q)}」 찾은 결과`,`Results for "${esc(GDE.q)}"`)}</h1><p class="hglead">${tL(`${R.length}곳`,`${R.length} found`)}</p>${R.slice(0,40).map(r=>`<button type="button" class="hgres" data-hg="les" data-id="${esc(r.id)}" data-k="${esc(r.k)}"><small>${esc(GDE.ix[r.id].t)}</small><b>${mk(r.t)}</b><span>${mk(r.x)} …</span></button>`).join('')||`<p>${tL('검색 결과가 없습니다. 다른 검색어로 다시 검색하세요.','Nothing found. Try another word.')}</p>`}</div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('#help [data-hg]');if(b){if(GDE.uid!==hgUser()){guideOpen('');return;}const k=b.dataset.hg;
    if(k==='fav'){const f=b.dataset.f,i=GDE.fav.indexOf(f);if(i<0){if(GDE.fav.length>=60){noticeMsg(tL('즐겨찾기는 60개까지입니다.','Up to 60 favorites.'),1);return;}GDE.fav.push(f);}else GDE.fav.splice(i,1);hgSave();guideDraw(1);const n=[...document.querySelectorAll('#hgMain .hgstar')].find(x=>x.dataset.f===f);if(n)n.focus({preventScroll:true});return;}
    if(k==='up'||k==='dn'){const L=HG_C().map(c=>c[0]),i=L.indexOf(b.dataset.c),j=k==='up'?i-1:i+1;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];GDE.sec=L;hgSave();guideDraw(1);const n=document.querySelector(`#hgMain [data-hg="${k}"][data-c="${b.dataset.c}"]`);if(n){n.focus({preventScroll:true});n.closest('section').scrollIntoView({block:'nearest'});}return;}
    if(k==='reset'){const req=GDE.pull||GDE.pending;if(req)req.reset=true;GDE.sec=[];GDE.it={};hgSave();guideDraw(1);return;}if(k==='ed'){GDE.ed=GDE.ed?0:1;guideDraw();$('hgMain').scrollTop=0;return;}
    GDE.ed=0;$('help').classList.remove('hgnv');
    if(k==='home'){GDE.q='';$('hgQ').value='';guideGo('','');}else if(k==='go'){GDE.q='';guideGo(b.dataset.id,'');}else if(k==='les'){GDE.q='';guideGo(b.dataset.id||GDE.id,b.dataset.k);}
    else if(k==='nx'){GDE.done[hgKey(GDE.id,GDE.k)]=1;hgSave();guideGo(GDE.id,b.dataset.k);}
    else if(k==='at'){let v=$('hgVid');if(!v){$('hgPlay').innerHTML=hgVid(GUIDE[GDE.lang+'/'+GDE.id]);v=$('hgVid');}v.currentTime=+b.dataset.at;v.scrollIntoView({block:'center'});v.play().catch(()=>{});}
    else if(k==='nav')$('help').classList.toggle('hgnv');else if(k==='open'){const id=GDE.id;helpHide();go(id);}else if(k==='dgo')dgoGo(b.dataset.p,b.dataset.v);else if(k==='flw'){const f=b.dataset.f;helpHide();flwStart(f);}return;}
  const z=e.target.closest('#guide [data-hgz]');if(z){const i=z.querySelector('img');helpZoom(i.currentSrc||i.src,i.alt);}});
document.addEventListener('input',e=>{if(e.target.id!=='hgQ'||!GDE.ix)return;clearTimeout(GDE.t);GDE.t=setTimeout(()=>{GDE.q=e.target.value.trim();GDE.seq++;if(!GDE.q&&!GDE.id)GDE.k='';guideDraw();},180);});
window.__gd={GDE,guideOpen,guideGo};   // 시험용
