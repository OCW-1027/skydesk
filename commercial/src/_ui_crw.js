/* ══════════ 운항 · 승무원 스케줄(3.47.0) — 서버 crew/*(표 판 11 ~) ══════════
   승무원: 내 스케줄(앞으로 5주 · 지난 1주, 스케줄 확인, 동승자, 누적 시간 · 확인 사항) · 근무 교환(근무 양도 · 받은 요청 수락/거절 · 보낸 요청 취소)
   스케줄 담당(crew 2 이상): 스케줄 계획(사람 × 날짜, 미배정 수) · 페어링(미배정 · 배정 후보 · 배정 · 배정 해제 · 확정) · 페어링 등록(crew 3) · 규정 점검 · 교환 승인
   규정 점검은 서버가 함(위반이면 409 + 사유). 규정을 넘긴 배정은 관리 권한(crew 4) + 사유. 시각은 회사 기준 시간대(설정 tz)로 표시 */
const CW={view:'my',seq:0,cfg:null,d0:0,days:0,job:'',base:'',empty:0,pairs:null,people:null,my:null,chk:null,sw:null,sel:'',pos:'',cand:null,err:null,ed:null,open:'',give:null};
const CW_K={flt:'비행',dh:'편승',gnd:'지상 근무',trn:'교육',asb:'공항 대기',hsb:'자택 대기'},CW_POS={CAP:'기장',FO:'부기장',PUR:'사무장',CC:'객실'},CW_PO=['CAP','FO','PUR','CC'];
const CW_ST={plan:'작성 중',pub:'확정',done:'운항 완료',cancel:'취소'},CW_SW={req:'상대 수락 대기',acc:'승인 대기',ok:'승인',rej:'반려',cancel:'취소',void:'근무 변경으로 닫힘'},CW_WD=['일','월','화','수','목','금','토'];
const cwH=3600e3,cwDy=864e5,cwTz=()=>((CW.cfg||{}).tz==null?9:CW.cfg.tz)*cwH,cwCan=k=>!!((CW.cfg||{}).can||{})[k];
const cwIso=ms=>new Date(ms+cwTz()).toISOString(),cwHm=ms=>cwIso(ms).slice(11,16),cwYmd=ms=>cwIso(ms).slice(0,10);
const cwDay=ms=>{const d=new Date(ms+cwTz());return `${d.getUTCMonth()+1}/${d.getUTCDate()} (${CW_WD[d.getUTCDay()]})`;};
const cwDur=ms=>{const m=Math.round((ms||0)/6e4);return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;};
const cwHrs=h=>cwDur((+h||0)*3600e3);   // W472-01: 서버 누적값(ft28 등)은 시간 단위
const cwStart=ms=>Math.floor((ms+cwTz())/cwDy)*cwDy-cwTz(),cwNow=()=>Date.now();
const cwMe=()=>(typeof GS!=='undefined'&&GS.me)?GS.me.id:'';
const cwPill=(st,txt)=>`<span class="gwpill cw-${st}">${esc(txt||CW_ST[st]||st)}</span>`;
const cwFill=(p,pubOnly)=>{const n={};(p.crew||[]).filter(c=>c.st!=='cancel'&&(!pubOnly||c.st!=='plan')).forEach(c=>n[c.pos]=(n[c.pos]||0)+1);let gap=0;CW_PO.forEach(k=>{if(p.need[k])gap+=Math.max(0,p.need[k]-(n[k]||0));});return {n,gap};};
const cwLegs=p=>(p.legs||[]).map(l=>`${esc(l.fl||'')} ${esc(l.from)}→${esc(l.to)} ${cwHm(l.dep)}–${cwHm(l.arr)}${l.dh?' (편승)':''}`).join(' · ');
async function cwOpen(){const side=$('cwSide');if(!side)return;if(!GS.on){side.hidden=true;$('cwMain').innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p></div>`;return;}side.hidden=false;
  if(!CW.cfg){const c=await gApi('GET','crew/cfg');CW.cfg=c.ok?c:{tz:9,can:{}};}if(!CW.d0){CW.d0=cwStart(cwNow());CW.days=innerWidth<700?3:14;}
  if(CW.view==='my'&&cwCan('view')&&!CW.my&&!['fc','cc'].includes(window.__job||''))CW.view='bd';cwLoad();
  if(cwCan('view')&&CW.alN==null)gApi('GET','crew/alerts').then(r=>{if(r.ok){CW.alN=r.rows.length;cwSide();}});}
async function cwLoad(){const k=++CW.seq,v=CW.view,me=cwMe();if(cwNarrow()&&CW.days>3)CW.days=3;cwSide();$('cwMain').innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;$('cwBar').innerHTML='';
  const now0=cwStart(cwNow());
  if(v==='my'||v==='give'){const tn=cwNow(),[p,c,c0,s]=await Promise.all([gApi('GET',`crew/pairs?from=${now0-7*cwDy}&to=${now0+35*cwDy}`),gApi('GET',`crew/check?from=${now0}&to=${now0+28*cwDy}&uids=${encodeURIComponent(me)}`),gApi('GET',`crew/check?from=${tn-28*cwDy}&to=${tn}&uids=${encodeURIComponent(me)}`),gApi('GET','crew/swaps')]);if(k!==CW.seq)return;
    /* W472-07: 내 스케줄은 담당을 겸해도 확정된 근무만(작성 중 제외) · W472-01: 최근 28일은 지금 시각 기준(앞으로 28일 점검과 분리) */
    const mine=x=>(x.crew||[]).find(c=>c.uid===me&&c.st!=='plan');CW.my={rows:(p.ok?p.rows:[]).map(x=>Object.assign(x,{me:mine(x)})).filter(x=>x.me),chk:c.ok?(c.rows||[]).find(r=>r.uid===me)||null:null,past:c0.ok?(c0.rows||[]).find(r=>r.uid===me)||null:null};CW.sw=s.ok?s:null;}
  else if(v==='sw'){const s=await gApi('GET','crew/swaps');if(k!==CW.seq)return;CW.sw=s.ok?s:null;}
  else if(v==='mo'){await cwMoLoad(k);if(k!==CW.seq)return;}
  else if(v==='al'){await cwAlLoad(k);if(k!==CW.seq)return;}
  else if(v==='lm'){if(!CW.lm)CW.lm=cwMonth(cwNow(),-1);const lo=CW.lm,hi=cwMonth(lo,1),[h,pp]=await Promise.all([gApi('GET',`crew/hist?from=${lo}&to=${hi}`),CW.people?Promise.resolve({ok:true,rows:CW.people}):gApi('GET','crew/people')]);if(k!==CW.seq)return;CW.lmH=h.ok?h:null;CW.err=h.ok?null:h.err;if(pp.ok)CW.people=pp.rows;}   /* 판 23: 사람 × 노선 집계(서버) — 수천 명도 한 번에 */
  else if(v==='lg'){const hi=cwNow()+6e4,lo=hi-(CW.lgD||30)*cwDy,r=await gApi('GET',`crew/log?from=${lo}&to=${hi}${CW.lgA?'&act='+CW.lgA:''}${CW.lgQ?'&q='+encodeURIComponent(CW.lgQ):''}`);if(k!==CW.seq)return;CW.log=r.ok?r:null;CW.err=r.ok?null:r.err;}
  else if(v==='bd'||v==='pl'||v==='pb'){const [p,pp]=await Promise.all([gApi('GET',`crew/pairs?from=${CW.d0}&to=${CW.d0+CW.days*cwDy}`),CW.people?Promise.resolve({ok:true,rows:CW.people}):gApi('GET','crew/people')]);if(k!==CW.seq)return;CW.pairs=p.ok?p.rows:null;CW.err=p.ok?null:p.err;if(pp.ok)CW.people=pp.rows;}
  else if(v==='pd'){const p=await gApi('GET',`crew/pairs?from=${CW.d0-40*cwDy}&to=${CW.d0+60*cwDy}`);if(k!==CW.seq)return;CW.pairs=p.ok?p.rows:CW.pairs;}
  else if(v==='ck'){const q0=`crew/check?from=${CW.d0}&to=${CW.d0+Math.min(CW.days,62)*cwDy}`,c=await gApi('GET',q0);if(k!==CW.seq)return;
    if(c.ok){let more=(c.more||[]).slice(),rows=(c.rows||[]).slice(),err='';while(more.length){const part=more.slice(0,80);more=more.slice(80);const c2=await gApi('GET',`${q0}&uids=${part.map(encodeURIComponent).join(',')}`);if(k!==CW.seq)return;if(!c2.ok){err=c2.err||'일부 인원을 불러오지 못했습니다.';break;}rows=rows.concat(c2.rows||[]);}   /* W472-03: 80명이 넘으면 나머지도 80명씩 더 불러와 합침 */
      CW.chk={ok:1,rows,part:err?1:0};CW.err=err||null;}else{CW.chk=null;CW.err=c.err;}}
  cwSide();cwDraw();}
function cwSide(){const s=$('cwSide');if(!s)return;const sw=CW.sw||{},nIn=(sw.mine||[]).filter(x=>x.b===cwMe()&&x.st==='req').length+(sw.todo||[]).length,isCrew=['fc','cc'].includes(window.__job||'');
  const B=[...(isCrew||!cwCan('view')?[['my','clock','내 스케줄']]:[]),...(cwCan('plan')?[['mo','tray','월간 편성']]:[]),...(cwCan('view')?[['al','bell','편성 필요'],['pb','eye','확정 스케줄'],['bd','tray','스케줄 계획'],['pl','folder','페어링'],['lm','book','지난달 스케줄'],['lg','doc','수정 이력'],['ck','check','규정 점검']]:[]),['sw','share','근무 교환']];
  s.innerHTML=`${cwCan('plan')?`<button class="btn pri gwnew" data-cw="new">${gwIc('plus')}<span>페어링 등록</span></button>`:''}<nav class="gwnav">${B.map(([k,ic,nm])=>`<button data-cw="v" data-v="${k}" aria-current="${CW.view===k||(k==='pl'&&CW.view==='pd')}">${gwIc(ic)}<span>${nm}</span>${k==='sw'&&nIn?`<b class="gwcnt">${nIn}</b>`:''}${k==='al'&&CW.alN?`<b class="gwcnt">${CW.alN}</b>`:''}</button>`).join('')}</nav>`;}
function cwDraw(){const el=$('cwMain'),v=CW.view;if(v==='my')return cwMy(el);if(v==='give')return cwGive(el);if(v==='sw')return cwSw(el);if(v==='bd'||v==='pb')return cwBd(el);if(v==='lm')return cwLm(el);if(v==='mo')return cwMo(el);if(v==='al')return cwAl(el);if(v==='lg')return cwLg(el);if(v==='pl')return cwPl(el);if(v==='pd')return cwPd(el);if(v==='new')return cwNew(el);if(v==='ck')return cwCk(el);}
/* ── 기간 고르기(보드 · 페어링 · 규정 점검) ── */
function cwNarrow(){return innerWidth<700;}
function cwRange(){if(cwNarrow()&&CW.days>3)CW.days=3;   /* W472-09: 휴대폰은 3일씩 — 7 · 14일은 칸이 좁아 날짜 · 근무명이 겹침 */
  const chip=(v,l)=>`<button class="wkpick sm" data-cw="days" data-v="${v}" aria-pressed="${CW.days===v}">${l}</button>`;
  return `<div class="cwrange"><button class="btn sm" data-cw="mv" data-v="-1" aria-label="이전 기간">◀</button><b>${cwDay(CW.d0)} ~ ${cwDay(CW.d0+(CW.days-1)*cwDy)}</b><button class="btn sm" data-cw="mv" data-v="1" aria-label="다음 기간">▶</button><button class="btn sm" data-cw="today">오늘</button>${cwNarrow()?'<small class="msg">휴대폰은 3일씩 · ◀ ▶로 이동</small>':`<div class="wkchips">${chip(3,'3일')}${chip(7,'7일')}${chip(14,'14일')}</div>`}</div>`;}
/* ── 내 스케줄 ── */
function cwMy(el){$('cwTtl').textContent='내 스케줄';const M=CW.my||{rows:[],chk:null,past:null},now=cwNow(),st0=M.past?M.past.stat||{}:{},R=M.rows.slice().sort((a,b)=>a.s-b.s),fut=R.filter(x=>x.e>now&&x.me.st!=='cancel'),un=R.filter(x=>x.me.st!=='plan'&&!x.me.ack),C=M.chk,st=C?C.stat||{}:{},V=C?(C.findings||[]).filter(f=>f.sev==='v'):[],W=C?(C.findings||[]).filter(f=>f.sev!=='v'):[];
  if(un.length)$('cwBar').innerHTML=`<button class="btn pri sm" data-cw="ackall">스케줄 확인 ${un.length}건</button>`;
  const nx=fut[0];
  const card=(l,v,sub)=>`<div class="cwkpi"><small>${l}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`;
  const kp=`<div class="cwkpis">${card('다음 근무',nx?esc(nx.code):'없음',nx?`${cwDay(nx.s)} ${cwHm(nx.s)} 쇼업`:'')}${card('스케줄 확인 대기',un.length+'건',un.length?'확정 · 변경된 근무':'')}${card('최근 28일 비행',st0.ft28!=null?cwHrs(st0.ft28):'-','오늘까지')}${card('규정 확인',V.length?`위반 ${V.length}`:W.length?`확인 ${W.length}`:'이상 없음','앞으로 28일')}</div>`;
  const fl=V.concat(W).length?`<section class="mysec"><h4>규정 확인 사항</h4><ul class="cwfind">${V.concat(W).map(f=>`<li class="${f.sev==='v'?'v':'w'}">${esc(f.msg||f.code)}</li>`).join('')}</ul></section>`:'';
  let last='';const rows=R.map(x=>{const d=cwYmd(x.s),hd=d!==last?`<h5 class="cwdh${cwYmd(now)===d?' today':''}">${cwDay(x.s)}${cwYmd(now)===d?' · 오늘':''}</h5>`:'';last=d;const m=x.me,mates=(x.crew||[]).filter(c=>c.uid!==m.uid&&(c.st==='pub'||c.st==='done'))   /* W473-02: 동승자는 확정 · 운항 완료만 */,past=x.e<=now,canGive=m.st==='pub'&&x.s>now;
    return `${hd}<div class="cwduty${past?' past':''}${m.st==='cancel'?' cancel':''}"><div class="cwdt"><b>${cwHm(x.s)}</b><small>${cwHm(x.e)}</small></div><div class="cwdb"><div class="cwdl"><b>${esc(x.code)}</b><span class="cwk">${CW_K[x.kind]||x.kind}</span>${x.acType?`<span class="cwk">${esc(x.acType)}</span>`:''}<span class="cwk">${CW_POS[m.pos]||m.pos}</span>${cwPill(m.st)}${m.st!=='plan'&&!m.ack?'<span class="gwpill cw-un">미확인</span>':''}</div>
      ${x.legs&&x.legs.length?`<div class="cwlegs">${cwLegs(x)}</div>`:''}${mates.length?`<div class="cwmates">함께: ${mates.map(c=>`${esc(c.nm)}(${CW_POS[c.pos]||c.pos})`).join(', ')}</div>`:''}</div>
      <div class="cwda">${m.st!=='plan'&&!m.ack?`<button class="btn sm" data-cw="ack" data-id="${esc(m.id)}">스케줄 확인</button>`:''}${canGive?`<button class="btn sm" data-cw="give" data-id="${esc(x.id)}">근무 교환</button>`:''}</div></div>`;}).join('');
  el.innerHTML=kp+fl+`<section class="mysec"><h4>근무(지난 1주 ~ 앞으로 5주)</h4>${rows||'<p class="msg">확정된 근무가 없습니다.</p>'}</section>`;}
/* ── 근무 교환: 근무 양도 ── */
function cwGive(el){const x=(CW.my&&CW.my.rows||[]).find(r=>r.id===CW.give);$('cwTtl').textContent='근무 교환';if(!x){CW.view='my';return cwMy(el);}const me=(GS.users||[]).find(u=>u.id===cwMe())||{},q=(CW.gq||'').trim();
  const U=(GS.users||[]).filter(u=>u.id!==cwMe()&&u.id!=='sys'&&u.dept&&u.dept===me.dept&&(!q||(u.nm||'').includes(q))).slice(0,40);
  el.innerHTML=`<div class="cwform"><section class="mysec"><h4>양도할 근무</h4><p><b>${esc(x.code)}</b> · ${cwDay(x.s)} ${cwHm(x.s)} ~ ${cwHm(x.e)} · ${CW_POS[x.me.pos]||x.me.pos}</p>${x.legs&&x.legs.length?`<p class="cwlegs">${cwLegs(x)}</p>`:''}</section>
    <section class="mysec"><h4>받을 승무원(같은 부서)</h4><input class="cwq" id="cwGq" placeholder="승무원 이름 검색" value="${esc(CW.gq||'')}"><div class="wkchips cwppl">${U.map(u=>`<button class="wkpick sm" data-cw="gto" data-v="${esc(u.id)}" aria-pressed="${CW.gto===u.id}">${esc(u.nm)}</button>`).join('')||'<p class="msg">검색 결과가 없습니다.</p>'}</div></section>
    <section class="mysec"><h4>사유</h4><input id="cwGw" maxlength="120" placeholder="예: 가족 행사" value="${esc(CW.gw||'')}"></section>
    <p class="msg">상대가 수락하면 스케줄 담당이 규정을 다시 점검해 승인합니다. 승인 전까지는 내 근무 그대로입니다.</p><p class="msg apwarn" id="cwGm"></p>
    <div class="ctacts"><button class="btn" data-cw="v" data-v="my">취소</button><button class="btn pri" data-cw="gsend">요청</button></div></div>`;}
/* ── 근무 교환 목록 ── */
function cwSw(el){$('cwTtl').textContent='근무 교환';const S=CW.sw||{mine:[],todo:[],names:{}},N=S.names||{},me=cwMe(),nm=id=>esc(N[id]||'(알 수 없음)');
  const dt=d=>d&&d.s?`${esc(d.code||'')} ${cwDay(d.s)} ${cwHm(d.s)}`:'(근무 정보 없음)';
  const row=(x,acts)=>`<div class="cwsw"><div><b>${nm(x.a)} → ${nm(x.b)}</b> ${cwPill(x.st==='ok'?'pub':x.st==='req'||x.st==='acc'?'plan':'cancel',CW_SW[x.st]||x.st)}<p>${dt(x.aDuty)}${x.bDuty?` ↔ ${dt(x.bDuty)}`:' 근무 양도'}</p>${x.why?`<small>사유: ${esc(x.why)}</small>`:''}${x.memo?`<small>메모: ${esc(x.memo)}</small>`:''}</div><div class="cwda">${acts}</div></div>`;
  const recv=S.mine.filter(x=>x.b===me),sent=S.mine.filter(x=>x.a===me);
  el.innerHTML=`${S.todo.length?`<section class="mysec"><h4>승인 대기(스케줄 담당) ${S.todo.length}</h4>${S.todo.map(x=>row(x,`<button class="btn sm pri" data-cw="swok" data-id="${esc(x.id)}">승인</button><button class="btn sm warn" data-cw="swrej" data-id="${esc(x.id)}">반려</button>`)).join('')}<div id="cwSwF"></div></section>`:''}
    <section class="mysec"><h4>받은 요청</h4>${recv.map(x=>row(x,x.st==='req'?`<button class="btn sm pri" data-cw="swacc" data-id="${esc(x.id)}">수락</button><button class="btn sm" data-cw="swdec" data-id="${esc(x.id)}">거절</button>`:'')).join('')||'<p class="msg">받은 요청이 없습니다.</p>'}</section>
    <section class="mysec"><h4>보낸 요청</h4>${sent.map(x=>row(x,x.st==='req'||x.st==='acc'?`<button class="btn sm" data-cw="swcan" data-id="${esc(x.id)}">요청 취소</button>`:'')).join('')||'<p class="msg">보낸 요청이 없습니다. 내 스케줄에서 확정된 근무의 「근무 교환」을 눌러 주세요.</p>'}</section>`;}
/* ── 스케줄 계획: 사람 × 날짜 ── */
function cwPeople(){const P=(CW.people||[]).filter(p=>p.on&&(!CW.job||p.job===CW.job)&&(!CW.base||p.base===CW.base));const rk={CAP:0,FO:1,PUR:2,CC:3};return P.sort((a,b)=>(a.job<b.job?-1:a.job>b.job?1:0)||(rk[a.rank]??9)-(rk[b.rank]??9)||(a.nm<b.nm?-1:1));}
function cwFilt(){const chip=(g,v,l)=>`<button class="wkpick sm" data-cw="${g}" data-v="${v}" aria-pressed="${CW[g]===v}">${l}</button>`,B=[...new Set((CW.people||[]).map(p=>p.base).filter(Boolean))].sort();
  return `<div class="wkchips">${chip('job','','전체')}${chip('job','fc','운항')}${chip('job','cc','객실')}${B.length>1?B.map(b=>chip('base',b,b)).join(''):''}</div>`;}
function cwBd(el){const PB=CW.view==='pb';$('cwTtl').textContent=PB?'확정 스케줄':'스케줄 계획';if(cwCan('plan')&&!PB)$('cwBar').innerHTML=`<button class="btn sm" data-cw="pub">스케줄 확정(발행)</button>`;   /* 확정 스케줄: 발행된 배정만 · 보기 전용 */
  if(!CW.pairs){el.innerHTML=`${cwRange()}<div class="gwempty"><p>${esc(CW.err||'스케줄을 불러오지 못했습니다.')}</p></div>`;return;}
  const P=cwPeople(),N=CW.days,days=[...Array(N)].map((_,i)=>CW.d0+i*cwDy),M={};CW.pairs.filter(p=>p.st==='open').forEach(p=>(p.crew||[]).filter(c=>c.st!=='cancel'&&(!PB||c.st!=='plan')).forEach(c=>{const i=Math.floor((cwStart(p.s)-CW.d0)/cwDy);if(i<0||i>=N)return;((M[c.uid]=M[c.uid]||{})[i]=M[c.uid][i]||[]).push({p,c});}));
  const gap=days.map((d,i)=>CW.pairs.filter(p=>p.st==='open'&&Math.floor((cwStart(p.s)-CW.d0)/cwDy)===i).reduce((s,p)=>s+cwFill(p,PB).gap,0)),td=cwStart(cwNow());
  const cols=`grid-template-columns:minmax(92px,150px) repeat(${N},minmax(0,1fr))`;
  /* 수천 명: 이름 검색 + 근무 있는 사람만 + 60명씩 쪽 나눔(그리는 양을 줄임) */
  const q=(CW.bdQ||'').trim(),F=P.filter(p=>(!q||(p.nm||'').includes(q))&&(!CW.bdOnly||M[p.uid])),PG=60,pgN=Math.max(1,Math.ceil(F.length/PG)),pg=Math.min(CW.bdPg||0,pgN-1),Pv=F.slice(pg*PG,pg*PG+PG);CW.bdPg=pg;
  const tool=`<div class="cwlgq cwbdq"><input id="cwBdQ" maxlength="20" placeholder="승무원 이름 검색" value="${esc(q)}">${q?'<button class="btn sm" data-cw="bdqx">지우기</button>':''}<button class="wkpick sm" data-cw="bdonly" aria-pressed="${!!CW.bdOnly}">근무 있는 사람만</button></div>`;
  const pager=pgN>1?`<div class="cwpager"><button class="btn sm" data-cw="bdpg" data-v="-1" aria-label="이전 쪽"${pg?'':' disabled'}>◀</button><span class="tnd">${pg+1} / ${pgN}쪽</span><button class="btn sm" data-cw="bdpg" data-v="1" aria-label="다음 쪽"${pg<pgN-1?'':' disabled'}>▶</button><small class="msg">${(pg*PG+1).toLocaleString()}–${Math.min(F.length,pg*PG+PG).toLocaleString()} / ${F.length.toLocaleString()}명</small></div>`:'';
  const hd=`<div class="cwgr cwhd" style="${cols}"><div class="cwnm">승무원 ${F.length.toLocaleString()}명</div>${days.map((d,i)=>`<div class="${d===td?'today':''}${[0,6].includes(new Date(d+cwTz()).getUTCDay())?' wkend':''}"><b>${cwDay(d)}</b>${gap[i]?(PB?`<small class="cwgapt">미확정 ${gap[i]}</small>`:`<button class="cwgap" data-cw="gapday" data-v="${i}" title="미배정 자리">미배정 ${gap[i]}</button>`):'<small class="cwok">편성 완료</small>'}</div>`).join('')}</div>`;
  const body=Pv.map(p=>`<div class="cwgr" style="${cols}"><div class="cwnm"><b>${esc(p.nm)}</b><small>${CW_POS[p.rank]||p.rank||'등급 없음'}${p.base?' · '+esc(p.base):''}</small></div>${days.map((d,i)=>`<div class="${d===td?'today':''}">${((M[p.uid]||{})[i]||[]).map(({p:x,c})=>`<button class="cwcell cw-${c.st}${c.ovr?' ovr':''}" data-cw="pair" data-id="${esc(x.id)}" title="${esc(x.code)} ${cwHm(x.s)}–${cwHm(x.e)} ${CW_POS[c.pos]||c.pos} · ${CW_ST[c.st]}${c.st!=='plan'&&!c.ack?' · 미확인':''}">${esc(x.code.split('-')[0])}${c.st!=='plan'&&!c.ack?'<i></i>':''}</button>`).join('')}</div>`).join('')}</div>`).join('');
  el.innerHTML=`${cwRange()}${cwFilt()}<div class="cwlegend">${PB?'':cwPill('plan')}${cwPill('pub')}${cwPill('done')}<span class="cwdot"></span><small>미확인</small></div>${tool}${pager}<div class="cwboard">${hd}${body||`<p class="msg">${q||CW.bdOnly?'조건에 맞는 승무원이 없습니다.':'승무원이 없습니다.'}</p>`}</div>${pager}`;}
/* ── 지난달 스케줄: 사람별 근무 수 · 비행시간(Block) · 근무시간(Duty) · 노선별 횟수 — 균형 확인(보기 전용) ── */
function cwMonth(ms,add){const d=new Date(ms+cwTz());return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+(add||0),1)-cwTz();}
const cwYm=ms=>{const d=new Date(ms+cwTz());return `${d.getUTCFullYear()}년 ${d.getUTCMonth()+1}월`;};
function cwLm(el){$('cwTtl').textContent='지난달 스케줄';const lo=CW.lm,hi=cwMonth(lo,1),cur=cwMonth(cwNow(),0);
  const nav=`<div class="cwrange"><button class="btn sm" data-cw="lmmv" data-v="-1" aria-label="이전 달">◀</button><b>${cwYm(lo)}</b><button class="btn sm" data-cw="lmmv" data-v="1" aria-label="다음 달"${hi>=cur?' disabled':''}>▶</button><small class="msg">확정 · 운항 완료된 근무 기준</small></div>`;
  if(!CW.lmH){el.innerHTML=`${nav}<div class="gwempty"><p>${esc(CW.err||'스케줄을 불러오지 못했습니다.')}</p></div>`;return;}
  const S={};cwPeople().forEach(p=>S[p.uid]={p,n:0,fl:0,ft:0,dt:0,sby:0,rt:{}});
  for(const [uid,rk,n,ft,du,sby,d,fl] of CW.lmH.rows){const x=S[uid];if(!x)continue;x.n+=d;x.fl+=fl;x.ft+=ft;x.dt+=du;x.sby+=sby;if(rk&&rk!=='SBY'&&n)x.rt[rk]=(x.rt[rk]||0)+n;}   /* W473-04: 노선 열쇠 = 바차트 로테이션은 기지 밖 공항, 직접 등록은 전체 경로 */
  const L=Object.values(S),act=L.filter(x=>x.n),avg=act.length?act.reduce((a,x)=>a+x.ft,0)/act.length:0,mx=act.length?Math.max(...act.map(x=>x.ft)):0,mn=act.length?Math.min(...act.map(x=>x.ft)):0;
  const q=(CW.lmQ||'').trim(),R=L.filter(x=>!q||(x.p.nm||'').includes(q)).sort(CW.lmS==='ft'?(a,b)=>b.ft-a.ft:CW.lmS==='lo'?(a,b)=>a.ft-b.ft:()=>0),N=CW.lmN||100;
  const tag=x=>!avg||!x.n?'':x.ft>avg*1.2?'<span class="gwpill cw-hi">많음</span>':x.ft<avg*0.8?'<span class="gwpill cw-lo">적음</span>':'';
  const chip=(v,l)=>`<button class="wkpick sm" data-cw="lms" data-v="${v}" aria-pressed="${(CW.lmS||'')===v}">${l}</button>`;
  const rts=x=>{const E=Object.entries(x.rt).sort((a,b)=>b[1]-a[1]),open=CW.lmOpen===x.p.uid,show=open?E:E.slice(0,5);   /* W473-05: 전부 — 5개가 넘으면 「외 n」 펼치기 */
    return show.map(([r,n])=>`<span class="cwk">${esc(r)} ${n}</span>`).join(' ')+(E.length>5?` <button class="btn sm" data-cw="lmopen" data-v="${esc(x.p.uid)}">${open?'접기':`외 ${E.length-5}`}</button>`:'')||'—';};
  el.innerHTML=`${nav}${cwFilt()}<div class="cwkpis"><div class="cwkpi"><small>근무한 승무원</small><b>${act.length.toLocaleString()}명</b></div><div class="cwkpi"><small>평균 비행시간</small><b>${cwDur(avg)}</b></div><div class="cwkpi"><small>최대 · 최소</small><b>${cwDur(mx)} · ${cwDur(mn)}</b></div><div class="cwkpi"><small>편차(최대 − 최소)</small><b>${cwDur(mx-mn)}</b></div></div>
    <div class="wkchips">${chip('','기본 순')}${chip('ft','비행시간 많은 순')}${chip('lo','비행시간 적은 순')}</div><div class="cwlgq"><input id="cwLmQ" maxlength="20" placeholder="승무원 이름 검색" value="${esc(q)}"></div><p class="msg">평균보다 20% 넘게 많거나 적으면 표시합니다. 다음 달 배정 균형을 맞출 때 참고하십시오.</p>
    <table class="mytbl cwlm"><thead><tr><th>승무원</th><th>근무</th><th>비행</th><th>비행시간(Block)</th><th>근무시간(Duty)</th><th class="cwm">노선별 횟수</th></tr></thead><tbody>${R.slice(0,N).map(x=>`<tr><td><b>${esc(x.p.nm)}</b><small>${CW_POS[x.p.rank]||x.p.rank||''}${x.p.base?' · '+esc(x.p.base):''}</small></td><td>${x.n}${x.sby?`<small>대기 ${x.sby}</small>`:''}</td><td>${x.fl}</td><td class="cwnw">${cwDur(x.ft)} ${tag(x)}</td><td class="cwnw">${cwDur(x.dt)}</td><td class="cwm">${rts(x)}</td></tr>`).join('')||'<tr><td colspan="6">승무원이 없습니다.</td></tr>'}</tbody></table>
    ${R.length>N?`<p class="msg">${N.toLocaleString()} / ${R.length.toLocaleString()}명 <button class="btn sm" data-cw="lmmore">더 보기</button></p>`:''}`;}

/* ── 수정 이력: 누가 · 언제 · 어떤 페어링을 · 무엇을 바꿨는지(감사 기록) ── */
const CW_LG={cr_pair_new:'페어링 등록',cr_pair_put:'페어링 변경',cr_pair_del:'페어링 삭제',cr_actual:'실적 입력',cr_assign:'배정',cr_unassign:'배정 해제',cr_publish:'스케줄 확정(발행)',cr_ack:'스케줄 확인',cr_swap_req:'교환 요청',cr_swap_accept:'교환 수락',cr_swap_decline:'교환 거절',cr_swap_cancel:'교환 요청 취소',cr_swap_rej:'교환 반려',cr_swap_ok:'교환 승인',cr_cfg:'규정 설정 변경'};
const CW_LGC={cr_pair_del:'cancel',cr_unassign:'cancel',cr_swap_rej:'cancel',cr_swap_decline:'cancel',cr_swap_cancel:'cancel',cr_publish:'pub',cr_swap_ok:'pub',cr_ack:'done'};
function cwLg(el){$('cwTtl').textContent='수정 이력';const L=CW.log;
  const ch=(g,v,l)=>`<button class="wkpick sm" data-cw="${g}" data-v="${v}" aria-pressed="${String(CW[g]==null?(g==='lgD'?30:''):CW[g])===String(v)}">${l}</button>`;
  const top=`<div class="wkchips">${ch('lgD',7,'7일')}${ch('lgD',30,'30일')}${ch('lgD',90,'90일')}</div><div class="wkchips">${ch('lgA','','전체')}${ch('lgA','pair','페어링')}${ch('lgA','asg','배정 · 해제')}${ch('lgA','pub','확정 · 확인')}${ch('lgA','sw','근무 교환')}${ch('lgA','cfg','규정 설정')}</div>
    <div class="cwlgq"><input id="cwLgQ" maxlength="20" placeholder="페어링 번호 · 승무원 이름" value="${esc(CW.lgQ||'')}"><button class="btn sm" data-cw="lgq">검색</button>${CW.lgQ?'<button class="btn sm" data-cw="lgx">지우기</button>':''}</div>`;
  if(!L){el.innerHTML=`${top}<div class="gwempty"><p>${esc(CW.err||'수정 이력을 불러오지 못했습니다.')}</p></div>`;return;}
  const fx=t=>esc(t).replace(/\b(plan|pub|done|cancel)\b/g,m=>CW_ST[m]||m).replace(/\b(CAP|FO|PUR|CC)\b/g,m=>CW_POS[m]||m);
  let last='';const rows=L.rows.map(r=>{const d=cwYmd(r.t),hd=d!==last?`<h5 class="cwdh">${cwDay(r.t)}</h5>`:'';last=d;return `${hd}<div class="cwlg"><span class="cwlgt">${cwHm(r.t)}</span>${cwPill(CW_LGC[r.act]||'plan',CW_LG[r.act]||r.act)}<span class="cwlgx">${fx(r.tgt)}</span><small class="cwlgb">${esc(r.by||'(알 수 없음)')}</small></div>`;}).join('');
  el.innerHTML=`${top}<p class="msg">${L.rows.length}건${L.more?' · 500건까지만 보여 줍니다. 기간이나 구분을 좁혀 주세요.':''}</p>${rows||'<p class="msg">이 기간에 바뀐 내용이 없습니다.</p>'}`;}
/* ── 페어링 목록 ── */
function cwPl(el){$('cwTtl').textContent='페어링';if(cwCan('plan'))$('cwBar').innerHTML=`<button class="btn sm" data-cw="pub">스케줄 확정(발행)</button>`;
  if(!CW.pairs){el.innerHTML=`${cwRange()}<div class="gwempty"><p>${esc(CW.err||'페어링을 불러오지 못했습니다.')}</p></div>`;return;}
  const chip=(v,l)=>`<button class="wkpick sm" data-cw="empty" data-v="${v}" aria-pressed="${CW.empty===v}">${l}</button>`;
  const R=CW.pairs.filter(p=>p.st==='open').filter(p=>!CW.empty||cwFill(p).gap>0).filter(p=>CW.dayI==null||Math.floor((cwStart(p.s)-CW.d0)/cwDy)===CW.dayI).sort((a,b)=>a.s-b.s);
  let last='';const rows=R.map(p=>{const F=cwFill(p),d=cwYmd(p.s),hd=d!==last?`<h5 class="cwdh">${cwDay(p.s)}</h5>`:'';last=d;const plan=(p.crew||[]).filter(c=>c.st==='plan').length;
    return `${hd}<button class="cwpr" data-cw="pair" data-id="${esc(p.id)}"><span class="cwdt"><b>${cwHm(p.s)}</b><small>${cwHm(p.e)}</small></span><span class="cwdb"><span class="cwdl"><b>${esc(p.code)}</b><span class="cwk">${CW_K[p.kind]||p.kind}</span>${p.acType?`<span class="cwk">${esc(p.acType)}</span>`:''}${plan?`<span class="gwpill cw-plan">미확정 ${plan}</span>`:''}</span>${p.legs&&p.legs.length?`<span class="cwlegs">${cwLegs(p)}</span>`:''}</span>
      <span class="cwseats">${CW_PO.filter(k=>p.need[k]).map(k=>`<span class="cwseat${(F.n[k]||0)<p.need[k]?' gap':''}">${CW_POS[k]} ${F.n[k]||0}/${p.need[k]}</span>`).join('')}</span></button>`;}).join('');
  el.innerHTML=`${cwRange()}<div class="wkchips">${chip(0,'전체')}${chip(1,'미배정 있음')}${CW.dayI!=null?`<button class="wkpick sm" data-cw="dayall" aria-pressed="true">${cwDay(CW.d0+CW.dayI*cwDy)}만 ✕</button>`:''}</div>${rows||'<p class="msg">해당하는 페어링이 없습니다.</p>'}`;}
/* ── 페어링 상세: 자리 · 배정 · 배정 후보 ── */
function cwPd(el){const RO=CW.back==='pb',p0=(CW.pairs||[]).find(x=>x.id===CW.sel),p=p0&&RO?Object.assign({},p0,{crew:(p0.crew||[]).filter(c=>c.st==='pub'||c.st==='done')}):p0;   /* W473-03: 확정 스케줄에서 들어오면 조회 전용 · 확정 배정만 */
  $('cwTtl').textContent=p?`페어링 ${p.code}`:'페어링';$('cwBar').innerHTML=`<button class="btn sm" data-cw="v" data-v="${CW.back||'pl'}">목록</button>${p&&!RO&&cwCan('plan')&&p.st==='open'?`<button class="btn sm warn" data-cw="pdel">페어링 삭제(결항)</button>`:''}`;
  if(!p){el.innerHTML='<div class="gwempty"><p>페어링을 찾을 수 없습니다.</p></div>';return;}const F=cwFill(p),plan=cwCan('plan')&&!RO;
  const seat=k=>{const on=(p.crew||[]).filter(c=>c.pos===k&&c.st!=='cancel'),em=Math.max(0,p.need[k]-on.length);
    return `<div class="cwpos"><h5>${CW_POS[k]} <small>${on.length}/${p.need[k]}</small></h5>${on.map(c=>`<div class="cwas"><b>${esc(c.nm)}</b>${cwPill(c.st)}${c.st!=='plan'?(c.ack?'<span class="gwpill cw-ok">스케줄 확인</span>':'<span class="gwpill cw-un">미확인</span>'):''}${c.ovr?`<span class="gwpill cw-ovr" title="${esc(c.ovr)}">규정 예외</span>`:''}${plan&&c.st!=='done'?`<button class="btn sm" data-cw="un" data-id="${esc(c.id)}" data-st="${c.st}">배정 해제</button>`:''}</div>`).join('')}
      ${[...Array(em)].map(()=>`<div class="cwas empty"><span>미배정</span>${plan?`<button class="btn sm${CW.pos===k?' pri':''}" data-cw="cand" data-v="${k}">배정 후보 보기</button>`:''}</div>`).join('')}</div>`;};
  const C=CW.cand&&CW.cand.pos&&CW.cand.pair===p.id?CW.cand:null;
  const cand=C?`<section class="mysec cwcand"><h4>${CW_POS[C.pos]} 자리 배정 후보 <small>규정 통과 → 이 근무 직전 28일 비행이 적은 순</small></h4>${C.rows.length?`<table class="mytbl cwct"><thead><tr><th>승무원</th><th>등급</th><th>기지</th><th>28일 비행</th><th>판정</th><th></th></tr></thead><tbody>${C.rows.slice(0,30).map(r=>`<tr class="${r.ok?'':'no'}"><td>${esc(r.nm)}</td><td>${CW_POS[r.rank]||r.rank}</td><td>${esc(r.base||'')}</td><td>${cwHrs(r.ft28)}</td><td>${r.ok?'<span class="gwpill cw-ok">가능</span>':r.clash?'<span class="gwpill cw-cancel">시간 겹침</span>':`<span class="gwpill cw-ovr" title="${esc((r.findings||[]).filter(f=>f.sev==='v').map(f=>f.msg).join(' / '))}">규정 위반</span>`}${!r.ok&&!r.clash&&r.findings&&r.findings.length?`<small class="cwwhy">${esc((r.findings.find(f=>f.sev==='v')||r.findings[0]).msg||'')}</small>`:''}</td><td>${r.clash?'':`<button class="btn sm${r.ok?' pri':''}" data-cw="asg" data-v="${esc(r.uid)}">${r.ok?'배정':'검토'}</button>`}</td></tr>`).join('')}</tbody></table>`:'<p class="msg">이 자리에 설 수 있는 승무원이 없습니다(등급 · 기종 · 재직 상태).</p>'}<div id="cwForce"></div></section>`:'';
  el.innerHTML=`<section class="mysec cwinfo"><div class="cwdl"><b>${esc(p.code)}</b><span class="cwk">${CW_K[p.kind]||p.kind}</span>${p.acType?`<span class="cwk">${esc(p.acType)}</span>`:''}${p.base?`<span class="cwk">기지 ${esc(p.base)}</span>`:''}${p.st!=='open'?cwPill('cancel','삭제된 페어링'):''}</div>
    <p>${cwDay(p.s)} ${cwHm(p.s)} 쇼업 ~ ${cwYmd(p.e)!==cwYmd(p.s)?cwDay(p.e)+' ':''}${cwHm(p.e)} 종료 · 비행 ${cwDur(p.ft)}</p>
    ${p.legs&&p.legs.length?`<table class="mytbl"><thead><tr><th>편</th><th>구간</th><th>출발</th><th>도착</th><th>비행</th></tr></thead><tbody>${p.legs.map(l=>`<tr><td>${esc(l.fl||'')}${l.dh?' (편승)':''}</td><td>${esc(l.from)} → ${esc(l.to)}</td><td>${cwHm(l.dep)}</td><td>${cwHm(l.arr)}</td><td>${cwDur(l.arr-l.dep)}</td></tr>`).join('')}</tbody></table>`:''}${p.note?`<p class="msg">${esc(p.note)}</p>`:''}</section>
    <section class="mysec"><h4>자리 ${F.gap?`<small class="cwgapt">미배정 ${F.gap}</small>`:'<small class="cwok">편성 완료</small>'}</h4><div class="cwposs">${CW_PO.filter(k=>p.need[k]).map(seat).join('')}</div></section>${cand}<p class="msg apwarn" id="cwPm"></p>`;}
function cwForce(uid,res){const box=$('cwForce');if(!box)return;const F=res.findings||[],can=cwCan('force');
  box.innerHTML=`<div class="cwforce"><b>${esc(res.err||'규정에 걸립니다.')}</b><ul class="cwfind">${F.map(f=>`<li class="${f.sev==='v'?'v':'w'}">${esc(f.msg||f.code)}</li>`).join('')}</ul>${can?`<label class="fld"><span>규정 예외 배정 사유(감사 기록에 남음)</span><input id="cwFw" maxlength="120" placeholder="예: 대체 인력 없음 — 운항본부장 승인"></label><div class="ctacts"><button class="btn" data-cw="fx">닫기</button><button class="btn warn" data-cw="fgo" data-v="${esc(uid)}">사유를 적고 배정</button></div>`:'<p class="msg">규정 예외로 배정하려면 관리 권한(승무원 스케줄 4단계)이 필요합니다.</p>'}</div>`;}
/* ── 페어링 등록 ── */
function cwNewInit(){const d=cwYmd(CW.d0+cwDy);CW.ed={code:'',d,kind:'flt',s:'06:00',e:'13:20',ac:'A321',base:'ICN',note:'',need:{CAP:1,FO:1,PUR:1,CC:2},legs:[{fl:'',from:'ICN',to:'',dep:'07:00',arr:'09:20'},{fl:'',from:'',to:'ICN',dep:'10:30',arr:'12:50'}]};}
function cwKeep(){const E=CW.ed;if(!E||!$('cwNc'))return;E.code=$('cwNc').value.trim().toUpperCase();E.d=$('cwNd').value;E.s=$('cwNs').value;E.e=$('cwNe').value;E.ac=$('cwNa').value.trim().toUpperCase();E.base=$('cwNb').value.trim().toUpperCase();E.note=$('cwNn').value;
  E.legs.forEach((l,i)=>{['fl','from','to','dep','arr'].forEach(k=>{const x=$(`cwL${k}${i}`);if(x)l[k]=k==='dep'||k==='arr'?x.value:x.value.trim().toUpperCase();});});}
function cwNew(el){$('cwTtl').textContent='페어링 등록';$('cwBar').innerHTML='';   // W472-06: 이전 화면의 목록 · 취소 · 확정 단추를 지움
if(!CW.ed)cwNewInit();const E=CW.ed,chip=(v,l)=>`<button type="button" class="wkpick sm" data-cw="nk" data-v="${v}" aria-pressed="${E.kind===v}">${l}</button>`,fl=E.kind==='flt'||E.kind==='dh';
  el.innerHTML=`<div class="cwform cwnew"><section class="mysec"><h4>기본</h4><div class="cwfr"><label class="fld"><span>페어링 번호(영문 · 숫자)</span><input id="cwNc" maxlength="16" placeholder="예: VL101-1215" value="${esc(E.code)}"></label><label class="fld"><span>날짜(쇼업일)</span><input type="date" id="cwNd" value="${esc(E.d)}"></label></div>
      <div class="wkchips">${Object.keys(CW_K).map(k=>chip(k,CW_K[k])).join('')}</div>
      <div class="cwfr"><label class="fld"><span>쇼업</span><input type="time" id="cwNs" value="${esc(E.s)}"></label><label class="fld"><span>종료</span><input type="time" id="cwNe" value="${esc(E.e)}"></label><label class="fld"><span>기종</span><input id="cwNa" maxlength="6" value="${esc(E.ac)}"></label><label class="fld"><span>기지</span><input id="cwNb" maxlength="4" value="${esc(E.base)}"></label></div>
      <p class="msg">시각은 회사 기준 시간대(UTC${(CW.cfg.tz>=0?'+':'')+CW.cfg.tz})입니다. 종료가 쇼업보다 이르면 다음 날로 봅니다.</p></section>
    ${fl?`<section class="mysec"><h4>구간</h4>${E.legs.map((l,i)=>`<div class="cwleg"><input id="cwLfl${i}" maxlength="8" placeholder="편명" value="${esc(l.fl)}"><input id="cwLfrom${i}" maxlength="4" placeholder="출발" value="${esc(l.from)}"><span>→</span><input id="cwLto${i}" maxlength="4" placeholder="도착" value="${esc(l.to)}"><input type="time" id="cwLdep${i}" value="${esc(l.dep)}"><input type="time" id="cwLarr${i}" value="${esc(l.arr)}"><button type="button" class="btn sm" data-cw="lrm" data-v="${i}" aria-label="구간 삭제">✕</button></div>`).join('')}<button type="button" class="btn sm" data-cw="ladd">구간 추가</button></section>`:''}
    <section class="mysec"><h4>필요 인원</h4><div class="cwneed">${CW_PO.map(k=>`<div><span>${CW_POS[k]}</span><button type="button" class="btn sm" data-cw="nd" data-k="${k}" data-v="-1" aria-label="${CW_POS[k]} 줄이기">−</button><b>${E.need[k]||0}</b><button type="button" class="btn sm" data-cw="nd" data-k="${k}" data-v="1" aria-label="${CW_POS[k]} 늘리기">＋</button></div>`).join('')}</div></section>
    <section class="mysec"><h4>메모</h4><input id="cwNn" maxlength="200" value="${esc(E.note)}"></section>
    <p class="msg apwarn" id="cwNm"></p><div class="ctacts"><button class="btn" data-cw="v" data-v="pl">취소</button><button class="btn pri" data-cw="nsave">등록</button></div></div>`;}
function cwMs(d,hm,base){const [Y,M,D]=d.split('-').map(Number),[h,m]=(hm||'').split(':').map(Number);if(!Y||!(h>=0)||!(m>=0))return NaN;let t=Date.UTC(Y,M-1,D,h,m)-cwTz();if(base!=null)while(t<base)t+=cwDy;return t;}
/* ── 규정 점검 ── */
function cwCk(el){$('cwTtl').textContent='규정 점검';const C=CW.chk;if(!C){el.innerHTML=`${cwRange()}<div class="gwempty"><p>${esc(CW.err||'규정 점검을 불러오지 못했습니다.')}</p></div>`;return;}
  const R=C.rows.map(r=>({r,v:r.findings.filter(f=>f.sev==='v').length,w:r.findings.filter(f=>f.sev!=='v').length})).sort((a,b)=>b.v-a.v||b.r.clash.length-a.r.clash.length||b.w-a.w||b.r.unack-a.r.unack||(a.r.nm<b.r.nm?-1:1));
  const tot=k=>R.reduce((s,x)=>s+(k==='c'?x.r.clash.length:k==='u'?x.r.unack:x[k]),0);
  el.innerHTML=`${cwRange()}<div class="cwkpis">${[['위반','v'],['확인 필요','w'],['휴가 겹침','c'],['미확인','u']].map(([l,k])=>`<div class="cwkpi${tot(k)&&k!=='w'?' bad':''}"><small>${l}</small><b>${tot(k)}</b></div>`).join('')}</div>
    <table class="mytbl cwck"><thead><tr><th>승무원</th><th>위반</th><th>확인</th><th>휴가 겹침</th><th>미확인</th><th>기간 끝 28일 비행</th></tr></thead><tbody>${R.map(({r,v,w})=>`<tr class="cwckr${v||r.clash.length?' bad':''}" data-cw="ckx" data-v="${esc(r.uid)}"><td><b>${esc(r.nm)}</b></td><td>${v||''}</td><td>${w||''}</td><td>${r.clash.length||''}</td><td>${r.unack||''}</td><td>${cwHrs((r.stat||{}).ft28)}</td></tr>${CW.open===r.uid&&(r.findings.length||r.clash.length)?`<tr class="cwckd"><td colspan="6"><ul class="cwfind">${r.findings.map(f=>`<li class="${f.sev==='v'?'v':'w'}">${esc(f.msg||f.code)}</li>`).join('')}${r.clash.map(c=>`<li class="v">${c.kind==='lv'?'휴가':'휴무'}와 근무가 겹침 · ${cwDay(c.s)} ${cwHm(c.s)}–${cwHm(c.e)}</li>`).join('')}</ul></td></tr>`:''}`).join('')}</tbody></table><p class="msg">${R.length}명${C.part?` — 일부만 불러왔습니다(${esc(CW.err||'')}). 합계는 불러온 인원 기준입니다.`:' 전원'}</p>`;}
/* ── 동작 ── */
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='cwLgQ'){e.preventDefault();CW.lgQ=(e.target.value||'').trim();cwLoad();}if(e.key==='Enter'&&e.target.id==='cwBdQ'){e.preventDefault();CW.bdQ=(e.target.value||'').trim();CW.bdPg=0;cwDraw();const n=$('cwBdQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}return;}if(e.key==='Enter'&&e.target.id==='cwLmQ'){e.preventDefault();CW.lmQ=(e.target.value||'').trim();CW.lmN=100;cwDraw();const n=$('cwLmQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='cwGq'){CW.gq=t.value;const p=t.selectionStart;cwGive($('cwMain'));const n=$('cwGq');if(n){n.focus();n.setSelectionRange(p,p);}}else if(t.id==='cwGw')CW.gw=t.value;});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-cw]');if(!b||!b.closest('#pCrw'))return;const k=b.dataset.cw,v=b.dataset.v,id=b.dataset.id;
  if(k==='v'){CW.view=v;CW.cand=null;CW.pos='';if(v!=='pl')CW.dayI=null;cwLoad();return;}
  if(k==='days'){CW.days=+v;CW.dayI=null;cwLoad();return;}if(k==='mv'){if(cwNarrow()&&CW.days>3)CW.days=3;CW.d0+=(+v)*CW.days*cwDy;   /* W473-08: 이동 거리 계산 전에 기간 확정 */
    CW.dayI=null;cwLoad();return;}if(k==='today'){CW.d0=cwStart(cwNow());CW.dayI=null;cwLoad();return;}
  if(k==='job'||k==='base'){CW[k]=CW[k]===v?'':v;if(k==='job'&&!v)CW.base='';CW.bdPg=0;cwDraw();return;}
  if(k==='bdpg'){CW.bdPg=Math.max(0,(CW.bdPg||0)+(+v));cwDraw();const b=document.querySelector('.cwboard');if(b)b.scrollIntoView({block:'start'});return;}if(k==='bdonly'){CW.bdOnly=!CW.bdOnly;CW.bdPg=0;cwDraw();return;}if(k==='bdqx'){CW.bdQ='';CW.bdPg=0;cwDraw();return;}
  if(k==='empty'){CW.empty=+v;cwDraw();return;}
  if(k==='momv'){CW.moYm=cwMonth(CW.moYm,+v);CW.moGen=null;CW.moOut=null;cwLoad();return;}if(k==='mosc'){CW.moScope=v;CW.moGen=null;CW.moOut=null;cwDraw();return;}
  if(k==='mogen'){cwMoGen();return;}if(k==='mogenx'){CW.moGen=null;cwDraw();return;}if(k==='moput'){cwMoPut();return;}if(k==='mofill'){cwMoFill();return;}if(k==='mopooldel'){cwMoPoolDel();return;}
  if(k==='morun'){cwMoRun();return;}if(k==='morunx'){CW.moOut=null;cwDraw();return;}if(k==='mosave'){cwMoSave();return;}
  if(k==='moclr'){const [lo,hi]=cwMoRange();if(!await ask(`${cwYm(lo)}의 작성 중 배정을 모두 지우시겠습니까? 확정된 배정은 그대로입니다.`))return;const r=await gApi('POST','crew/gen/clear',{from:lo,to:hi,plan:1});noticeMsg(r.ok?`작성 중 배정 ${cwN(r.duties)}건을 지웠습니다.`:(r.err||'지우지 못했습니다.'),r.ok?0:1);cwLoad();return;}
  if(k==='mopub'){const [lo]=cwMoRange(),I=CW.moI||{};if(!await ask(`${cwYm(lo)} 스케줄을 확정(발행)하시겠습니까?\n작성 중 ${cwN(I.plan)}건이 확정되고 승무원에게 알림이 갑니다.`))return;const r=await gApi('POST','crew/month',{ym:cwIso(lo).slice(0,7),act:'pub'});noticeMsg(r.ok?`확정(발행)되었습니다 — ${cwN(r.n)}건 · ${cwN(r.people)}명.`:(r.err||'확정하지 못했습니다.'),r.ok?0:1);cwLoad();return;}
  if(k==='modue'){const [lo]=cwMoRange(),r=await gApi('POST','crew/month',{ym:cwIso(lo).slice(0,7),due:$('cwDue').value});noticeMsg(r.ok?'확정 기한을 저장했습니다.':(r.err||'저장하지 못했습니다.'),r.ok?0:1);cwLoad();return;}
  if(k==='mowcap'){const [lo]=cwMoRange(),r=await gApi('POST','crew/month',{ym:cwIso(lo).slice(0,7),wcap:+$('cwWcap').value});noticeMsg(r.ok?'하루 저장 한도를 바꿨습니다.':(r.err||'저장하지 못했습니다.'),r.ok?0:1);cwLoad();return;}
  if(k==='alst'){CW.alSt=v;cwLoad();return;}if(k==='alscan'){if(!await ask('이 기기의 바차트 자료로 다시 맞춰 보시겠습니까?\n팀 공유로 최신 바차트를 받은 상태인지 확인해 주세요. 바차트에서 사라진 변경은 저절로 닫힙니다.'))return;CW_AL_SIG='';CW.alScanNow=1;cwLoad();return;}if(k==='aladd'){cwAlAdd(id);return;}if(k==='alfix'){cwAlFix(id);return;}
  if(k==='aldone'){if(!await ask('이 변경을 처리 완료로 표시하시겠습니까?'))return;const r=await gApi('POST',`crew/alerts/${encodeURIComponent(id)}`,{how:'수동 처리'});if(!r.ok)noticeMsg(r.err||'처리하지 못했습니다.',1);cwLoad();return;}
  if(k==='alopen'){const a=(CW.al||[]).find(x=>x.info.pair===v);CW.d0=cwStart(a?a.info.dep:cwNow());CW.back='al';CW.sel=v;CW.cand=null;CW.pos='';CW.view='pd';cwLoad();return;}
  if(k==='lmmv'){const n=cwMonth(CW.lm,+v);if(n>=cwMonth(cwNow(),0))return;CW.lm=n;CW.lmN=100;cwLoad();return;}if(k==='lms'){CW.lmS=v;cwDraw();return;}if(k==='lmopen'){CW.lmOpen=CW.lmOpen===v?'':v;cwDraw();return;}if(k==='lmmore'){CW.lmN=(CW.lmN||100)+200;cwDraw();return;}
  if(k==='lgD'){CW.lgD=+v;cwLoad();return;}if(k==='lgA'){CW.lgA=v;cwLoad();return;}if(k==='lgq'){CW.lgQ=($('cwLgQ').value||'').trim();cwLoad();return;}if(k==='lgx'){CW.lgQ='';cwLoad();return;}if(k==='dayall'){CW.dayI=null;cwDraw();return;}
  if(k==='gapday'){CW.view='pl';CW.empty=1;CW.dayI=+v;cwSide();cwDraw();return;}
  if(k==='pair'){CW.back=['bd','pb'].includes(CW.view)?CW.view:'pl';CW.sel=id;CW.cand=null;CW.pos='';CW.view='pd';cwSide();cwDraw();return;}
  if(k==='ack'||k==='ackall'){const ids=k==='ack'?[id]:(CW.my.rows||[]).filter(x=>x.me.st!=='plan'&&!x.me.ack).map(x=>x.me.id);let n=0,err='';for(let i=0;i<ids.length;i+=90){const r=await gApi('POST','crew/ack',{ids:ids.slice(i,i+90)});if(!r.ok){err=r.err||'처리하지 못했습니다.';break;}n+=r.n;}   /* W472-08: 90건씩 나눠 보내고 건수 대조 */
    if(err||n<ids.length){noticeMsg(`${ids.length}건 가운데 ${n}건만 스케줄 확인되었습니다. ${err||'다시 눌러 주세요.'}`,1);cwLoad();return;}noticeMsg(`스케줄 확인되었습니다(${n}건).`);cwLoad();return;}
  if(k==='give'){CW.give=id;CW.gto='';CW.gq='';CW.gw='';CW.view='give';cwGive($('cwMain'));return;}
  if(k==='gto'){CW.gto=CW.gto===v?'':v;cwGive($('cwMain'));return;}
  if(k==='gsend'){const x=(CW.my.rows||[]).find(r=>r.id===CW.give);if(!CW.gto){$('cwGm').textContent='받을 사람을 선택해 주세요.';return;}const r=await gApi('POST','crew/swaps',{mine:x.me.id,to:CW.gto,why:CW.gw||''});
    if(!r.ok){$('cwGm').textContent=(r.err||'요청하지 못했습니다.')+(r.findings?' '+Object.values(r.findings).flat().filter(f=>f.sev==='v').map(f=>f.msg).join(' / '):'');return;}noticeMsg('근무 교환을 보냈습니다. 상대가 수락하면 스케줄 담당이 승인합니다.');CW.view='sw';cwLoad();return;}
  if(['swacc','swdec','swcan'].includes(k)){const a={swacc:'accept',swdec:'decline',swcan:'cancel'}[k];if(k!=='swacc'&&!await ask(k==='swdec'?'이 근무 교환 요청을 거절하시겠습니까?':'보낸 근무 교환 요청을 취소하시겠습니까?'))return;const r=await gApi('POST',`crew/swaps/${id}/${a}`,{});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}cwLoad();return;}
  if(k==='swrej'){if(!await ask('이 근무 교환 요청을 반려하시겠습니까? 두 사람에게 알림이 갑니다.'))return;const r=await gApi('POST',`crew/swaps/${id}/rej`,{});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}cwLoad();return;}
  if(k==='swok'||k==='swf'){const body=k==='swf'?{force:1,why:($('cwSwW')||{}).value||''}:{};if(k==='swok'&&!await ask('교환을 승인하시겠습니까? 서버가 두 사람의 규정을 다시 점검합니다.'))return;const r=await gApi('POST',`crew/swaps/${id}/ok`,body);
    if(!r.ok){const F=r.findings?Object.values(r.findings).flat():[],box=$('cwSwF');if(box&&F.length)box.innerHTML=`<div class="cwforce"><b>${esc(r.err)}</b><ul class="cwfind">${F.map(f=>`<li class="${f.sev==='v'?'v':'w'}">${esc(f.msg||f.code)}</li>`).join('')}</ul>${cwCan('force')?`<label class="fld"><span>규정 예외 승인 사유</span><input id="cwSwW" maxlength="120"></label><div class="ctacts"><button class="btn warn" data-cw="swf" data-id="${esc(id)}">사유를 적고 승인</button></div>`:''}</div>`;else noticeMsg(r.err||'승인하지 못했습니다.',1);return;}
    noticeMsg('교환을 승인했습니다. 두 사람에게 알림이 갔습니다.');cwLoad();return;}
  if(k==='cand'){CW.pos=v;const r=await gApi('GET',`crew/cand?pair=${encodeURIComponent(CW.sel)}&pos=${v}`);if(!r.ok){noticeMsg(r.err||'배정 후보를 불러오지 못했습니다.',1);return;}CW.cand={pair:CW.sel,pos:v,rows:r.rows};cwPd($('cwMain'));const c=document.querySelector('.cwcand');if(c)c.scrollIntoView({block:'nearest'});return;}
  if(k==='asg'||k==='fgo'){const body={pair:CW.sel,pos:CW.pos,uid:v};if(k==='fgo'){body.force=1;body.why=($('cwFw')||{}).value||'';if(body.why.trim().length<2){noticeMsg('사유를 2자 이상 입력해 주세요.',1);return;}}
    const r=await gApi('POST','crew/assign',body);if(!r.ok){if(r.findings)return cwForce(v,r);const m=$('cwPm');if(m)m.textContent=r.err||'배정하지 못했습니다.';return;}
    noticeMsg(r.forced?'규정 예외로 배정했습니다(사유 기록).':(r.warn&&r.warn.length?`배정했습니다. 확인 사항 ${r.warn.length}건이 있습니다.`:'배정했습니다. 「스케줄 확정」 전까지 본인에게는 보이지 않습니다.'));CW.cand=null;CW.pos='';CW.view='pd';cwLoad();return;}
  if(k==='fx'){const box=$('cwForce');if(box)box.innerHTML='';return;}
  if(k==='un'){if(!await ask(b.dataset.st==='pub'?'확정된 배정을 해제하면 본인에게 취소 알림이 갑니다. 배정 해제하시겠습니까?':'이 배정을 해제하시겠습니까?'))return;const r=await gApi('POST','crew/unassign',{id});if(!r.ok){noticeMsg(r.err||'배정 해제하지 못했습니다.',1);return;}cwLoad();return;}
  if(k==='pdel'){if(CW.view!=='pd')return;const p=(CW.pairs||[]).find(x=>x.id===CW.sel);if(!p)return;const n=(p.crew||[]).filter(c=>c.st!=='cancel').length;if(!await ask(n?`배정된 ${n}명의 근무도 함께 취소됩니다(확정된 사람에게 알림). 이 페어링을 삭제하시겠습니까?`:'이 페어링을 삭제하시겠습니까?'))return;
    const r=await gApi('POST',`crew/pairs/${CW.sel}/del`,{all:1});if(!r.ok){noticeMsg(r.err||'취소하지 못했습니다.',1);return;}noticeMsg('페어링이 삭제되었습니다.');CW.view=CW.back||'pl';cwLoad();return;}
  if(k==='pub'){const P=(CW.pairs||[]).flatMap(p=>(p.crew||[]).filter(c=>c.st==='plan')),n=P.length,ppl=new Set(P.map(c=>c.uid)).size,to=Math.min(CW.days,62);
    if(!n){noticeMsg('이 기간에 확정할 「작성 중」 배정이 없습니다.',1);return;}if(!await ask(`${cwDay(CW.d0)} ~ ${cwDay(CW.d0+(to-1)*cwDy)}의 작성 중(미확정) 배정 ${n}건(${ppl}명)을 확정(발행)하시겠습니까? 사람마다 알림이 가고 스케줄 확인(Acknowledge)을 받습니다.`))return;
    const r=await gApi('POST','crew/publish',{from:CW.d0,to:CW.d0+to*cwDy});if(!r.ok){noticeMsg(r.err||'확정하지 못했습니다.',1);return;}noticeMsg(`확정(발행)되었습니다 — ${r.n}건 · ${r.people}명${r.skipped?` (권한 밖 ${r.skipped}명 제외)`:''}.`);cwLoad();return;}
  if(k==='ckx'){CW.open=CW.open===v?'':v;cwCk($('cwMain'));return;}
  if(k==='new'){cwNewInit();CW.sel='';CW.cand=null;CW.pos='';CW.view='new';cwSide();cwNew($('cwMain'));return;}
  if(k==='nk'){cwKeep();CW.ed.kind=v;cwNew($('cwMain'));return;}
  if(k==='nd'){cwKeep();const kk=b.dataset.k;CW.ed.need[kk]=Math.max(0,Math.min(20,(CW.ed.need[kk]||0)+(+v)));cwNew($('cwMain'));return;}
  if(k==='ladd'){cwKeep();if(CW.ed.legs.length>=12){$('cwNm').textContent='구간은 한 근무에 12개까지 넣을 수 있습니다.';return;}const L=CW.ed.legs,pr=L[L.length-1]||{to:CW.ed.base,arr:CW.ed.s};L.push({fl:'',from:pr.to||'',to:'',dep:pr.arr||'',arr:''});cwNew($('cwMain'));return;}
  if(k==='lrm'){cwKeep();CW.ed.legs.splice(+v,1);cwNew($('cwMain'));return;}
  if(k==='nsave'){cwKeep();const E=CW.ed,m=$('cwNm'),s=cwMs(E.d,E.s),e2=cwMs(E.d,E.e,s+60e3);if(!E.code){m.textContent='페어링 번호를 입력해 주세요.';return;}if(!(s>0)||!(e2>s)){m.textContent='날짜 · 쇼업 · 종료 시각을 확인해 주세요.';return;}
    let prev=s-cwDy;const legs=(E.kind==='flt'||E.kind==='dh')?E.legs.map(l=>{const dep=cwMs(E.d,l.dep,Math.max(s-cwH*3,prev)),arr=cwMs(E.d,l.arr,dep+60e3);prev=arr;return {fl:l.fl,from:l.from,to:l.to,dep,arr,dh:E.kind==='dh'?1:0};}):[];
    if(legs.some(l=>!(l.dep>0)||!(l.arr>0)||!l.from||!l.to)){m.textContent='구간의 출발 · 도착 공항과 시각을 모두 입력해 주세요.';return;}
    const r=await gApi('POST','crew/pairs',{rows:[{code:E.code,kind:E.kind,s,e:e2,legs,acType:E.ac,base:E.base,need:E.need,note:E.note}]});if(!r.ok){m.textContent=(r.bad&&r.bad[0]?r.bad[0][1]:r.err)||'등록하지 못했습니다.';return;}
    noticeMsg('페어링이 등록되었습니다. 미배정 자리에 승무원을 배정해 주세요.');CW.d0=cwStart(s);if(CW.days<7)CW.days=7;CW.sel=r.ids[0];CW.back='pl';CW.view='pd';CW.ed=null;cwLoad();return;}
});

/* W473-08: 화면 너비가 700px 경계를 넘으면 바로 다시 그림(휴대폰 = 3일) */
(()=>{let nw=innerWidth<700,tm=0;addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(()=>{const n=innerWidth<700;if(n===nw)return;nw=n;const pg=$('pCrw');if(!pg||pg.hidden||!CW.d0)return;CW.days=n?3:Math.max(CW.days,7);if(['bd','pb','pl','ck'].includes(CW.view))cwLoad();},150);});})();
