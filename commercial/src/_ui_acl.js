/* ══════════ 기준 정보 · 권한 관리(3.46.0) — 서버 acl/*(전사원 기본 + 본부 · 부서 · 개인 추가) ══════════
   시스템별 보기: 전사원 기본(본인 · 조회까지) 카드 → 추가 권한 표(본부 · 부서 · 개인) → 미리 보기(본부별 인원 × 단계, 사람 검색 시 실제 권한과 근거).
   직원별 권한 현황: 한 직원의 시스템별 실제 권한과 근거. 급여는 개인에게만 · 2인 승인(요청 → 다른 책임자 승인).
   실제 권한 = 해당되는 줄(전사원 · 본부 · 부서 · 개인 · 본인 기본 · 부서장 자동) 가운데 가장 넓은 것 — 서버 aclOf와 같은 규칙으로 화면에서 미리 계산 */
const AC={sys:'gw',view:'sys',rows:null,req:[],can:{},uid:'',q:'',pq:''};
const AC_SYS=['gw','doc','ctr','hr','att','pay','trn','crew','mkt','ops','com','rev'],AC_SELF=['hr','att','pay','trn','crew'],AC_HEAD=['hr','att','trn','crew'];
const AC_NM={gw:'그룹웨어',doc:'사규 · 매뉴얼',ctr:'계약',hr:'인사',att:'근태',pay:'급여',trn:'교육',crew:'승무원 스케줄',mkt:'홍보 · 마케팅',ops:'운항',com:'영업',rev:'수입관리'};
const AC_LV={0:'없음',1:'본인',2:'조회',3:'편집',4:'관리'},AC_SC={self:'본인',dept:'소속 부서',hq:'소속 본부',all:'전사',list:'지정 부서'},AC_WK={a:'전사원',h:'본부',d:'부서',u:'개인'};
const AC_LVC={0:'#e2e8f0',1:'#cbd5e1',2:'#60a5fa',3:'#2563eb',4:'#1e3a8a'};
const acPeople=()=>GS.users.filter(u=>(!u.bot||GS.demo)&&u.role!=='V');
const acHqs=()=>[...new Set((GS.depts||[]).filter(d=>d.hq).map(d=>d.hq))];
const acWho=r=>r.wk==='a'?'전사원':r.wk==='u'?((apvU(r.who)||{}).nm||'(알 수 없는 사용자)'):r.who;
const acScope=r=>r.scope==='list'?`${AC_SC.list}(${(r.depts||[]).join(', ')})`:AC_SC[r.scope]||r.scope;
/* 한 사람의 실제 권한(가장 넓은 것)과 근거 */
function acEff(u,sys){const R=[],heads=(GS.depts||[]).filter(d=>d.head===u.id);if(u.role==='V')return {lvl:AC_SELF.includes(sys)?1:0,why:AC_SELF.includes(sys)?['본인 기본']:[],scope:'self'};
  if(AC_SELF.includes(sys))R.push({lvl:1,scope:'self',why:'본인 기본'});
  (AC.rows||[]).filter(r=>r.sys===sys&&(r.wk==='a'||(r.wk==='h'&&r.who===u.hq)||(r.wk==='d'&&r.who===u.dept)||(r.wk==='u'&&r.who===u.id))).forEach(r=>R.push({lvl:r.lvl,scope:r.scope,why:`${AC_WK[r.wk]}${r.wk==='a'?'':' '+acWho(r)} · ${AC_LV[r.lvl]}(${acScope(r)})`}));
  if(AC_HEAD.includes(sys)&&heads.length)R.push({lvl:2,scope:heads.some(d=>d.hq===d.nm)?'hq':'dept',why:`부서장 자동(${heads.map(d=>d.nm).join(', ')})`});
  const top=R.reduce((a,x)=>!a||x.lvl>a.lvl||(x.lvl===a.lvl&&['self','dept','list','hq','all'].indexOf(x.scope)>['self','dept','list','hq','all'].indexOf(a.scope))?x:a,null);
  return {lvl:top?top.lvl:0,scope:top?top.scope:'',why:R.map(x=>x.why)};}
async function acOpen(){const s=$('acSide');if(!s)return;if(!GS.on||!window.__gadm){s.hidden=true;$('acMain').innerHTML=`<div class="gwempty"><p>관리자만 사용할 수 있습니다.</p></div>`;return;}s.hidden=false;
  const r=await gApi('GET','acl');if(!r.ok){$('acMain').innerHTML=`<div class="gwempty"><p>${esc(r.err||'권한 정보를 불러오지 못했습니다.')}</p></div>`;return;}AC.rows=r.rows||[];AC.req=r.req||[];AC.can=r.can||{};acSide();acDraw();}
function acSide(){$('acSide').innerHTML=`<nav class="gwnav"><h4>시스템별</h4>${AC_SYS.map(k=>{const n=(AC.rows||[]).filter(r=>r.sys===k).length;return `<button data-ac="sys" data-v="${k}" aria-current="${AC.view==='sys'&&AC.sys===k}">${gwIc(k==='pay'?'check':k==='gw'?'inbox':'book')}<span>${AC_NM[k]}</span>${n?`<small class="gdk">${n}</small>`:''}</button>`;}).join('')}
  <h4>직원별 조회</h4><button data-ac="view" data-v="user" aria-current="${AC.view==='user'}">${gwIc('eye')}<span>직원별 권한 현황</span></button>${AC.req.length?`<button data-ac="view" data-v="req" aria-current="${AC.view==='req'}">${gwIc('clock')}<span>급여 권한 승인 대기</span><b class="gwcnt">${AC.req.length}</b></button>`:''}</nav>`;}
function acDraw(){const el=$('acMain');if(!el)return;if(AC.view==='user')return acUserDraw();if(AC.view==='req')return acReqDraw();
  const sys=AC.sys,rows=(AC.rows||[]).filter(r=>r.sys===sys),base=rows.find(r=>r.wk==='a'),add=rows.filter(r=>r.wk!=='a').sort((a,b)=>'hdu'.indexOf(a.wk)-'hdu'.indexOf(b.wk)||String(acWho(a)).localeCompare(acWho(b),'ko')),pay=sys==='pay';
  $('acTtl').textContent=`권한 관리 — ${AC_NM[sys]}`;$('acBar').innerHTML=AC.can.grant?`${pay?'':`<button class="btn" data-ac="add" data-v="h">본부 추가</button><button class="btn" data-ac="add" data-v="d">부서 추가</button>`}<button class="btn pri" data-ac="add" data-v="u">개인 추가</button>`:'';
  const bl=base?base.lvl:0,bs=base?base.scope:'all';
  el.innerHTML=`<div class="aclay"><div class="acmainc">
    <section class="accard acbase"><header><b>전사원 기본 권한</b><small>모든 직원(조회 전용 계정 제외)에게 적용됩니다. 기본은 본인 · 조회까지이며, 편집 · 관리는 아래에서 본부 · 부서 · 개인별로 추가합니다.</small></header>
      ${pay?`<p class="msg">급여 권한은 개인에게만 지정할 수 있습니다(2인 승인). 직원 본인의 명세서 열람은 기본으로 허용됩니다.</p>`:`<div class="acrow"><span class="aclb">단계</span><div class="wkchips" id="acBl">${[0,1,2].map(l=>`<button class="wkpick" data-v="${l}" aria-pressed="${bl===l}">${AC_LV[l]}</button>`).join('')}</div></div>
      <div class="acrow" id="acBsW"${bl===2?'':' hidden'}><span class="aclb">범위</span><div class="wkchips" id="acBs">${['dept','hq','all'].map(s=>`<button class="wkpick" data-v="${s}" aria-pressed="${bs===s}">${AC_SC[s]}</button>`).join('')}</div></div>
      ${AC.can.grant?`<div class="acrow"><span class="aclb"></span><button class="btn pri" data-ac="base">저장</button>${base?`<small class="msg">최종 지정: ${esc((apvU(base.by)||{}).nm||'')} · ${ctT(base.t)}</small>`:''}</div>`:''}`}</section>
    <section class="accard"><header><b>추가 권한</b><small>${add.length}건 · 같은 직원에게 여러 줄이 해당되면 가장 넓은 권한이 적용됩니다.</small></header>
      ${add.length?`<table class="actbl acadd"><thead><tr><th>대상</th><th>단계</th><th>범위</th><th>지정</th><th></th></tr></thead><tbody>${add.map(r=>`<tr><td><span class="actag w-${r.wk}">${AC_WK[r.wk]}</span> ${esc(acWho(r))}</td><td data-l="단계"><span class="aclv l${r.lvl}">${AC_LV[r.lvl]}</span></td><td data-l="범위">${esc(acScope(r))}</td><td data-l="지정"><small>${esc((apvU(r.by)||{}).nm||'')}${r.ok?' · 승인 '+esc((apvU(r.ok)||{}).nm||''):''}<br>${ctT(r.t)}</small></td>
        <td class="acops">${AC.can.grant?`<button class="btn sm" data-ac="edit" data-id="${esc(r.id)}">수정</button><button class="btn sm warn" data-ac="del" data-id="${esc(r.id)}">삭제</button>`:''}</td></tr>`).join('')}</tbody></table>`:`<p class="msg">추가 권한이 없습니다.</p>`}</section></div>
    <aside class="acpv">${acPreview(sys)}</aside></div>`;}
function acPreview(sys){const P=acPeople(),H=acHqs(),byH={},q=AC.pq.trim().toLowerCase();P.forEach(u=>{const h=u.hq||u.dept||'(미배치)',e=acEff(u,sys);(byH[h]=byH[h]||[0,0,0,0,0])[e.lvl]++;});
  const keys=Object.keys(byH).sort((a,b)=>H.indexOf(a)-H.indexOf(b)),hit=q?P.filter(u=>[u.nm,u.dept,u.ttl].join(' ').toLowerCase().includes(q)).slice(0,6):[];
  return `<header><b>미리 보기</b><small>현재 설정으로 본부별 인원이 받는 권한</small></header>
    <div class="aclg">${[4,3,2,1,0].map(l=>`<span><i style="background:${AC_LVC[l]}"></i>${AC_LV[l]}</span>`).join('')}</div>
    <div class="acbars">${keys.map(h=>{const c=byH[h],n=c.reduce((a,b)=>a+b,0);return `<div class="acbar"><span class="acbn">${esc(h)}<small>${n}명</small></span><span class="acbt">${[4,3,2,1,0].filter(l=>c[l]).map(l=>`<i style="flex:${c[l]};background:${AC_LVC[l]}" title="${AC_LV[l]} ${c[l]}명">${c[l]}</i>`).join('')}</span></div>`;}).join('')}</div>
    <input class="gwq" id="acPq" type="search" placeholder="직원 검색 — 권한과 근거 보기" value="${esc(AC.pq)}" aria-label="직원 검색">
    <div class="acwho">${hit.map(u=>{const e=acEff(u,sys);return `<div class="acwr">${gwAv(u.id,'sm')}<div><b>${esc(u.nm)}</b> <span class="aclv l${e.lvl}">${AC_LV[e.lvl]}${e.scope&&e.lvl>1?' · '+AC_SC[e.scope]:''}</span><small>${esc(u.dept||'')}</small><small class="acwhy">${e.why.length?esc(e.why.join(' / ')):'해당 권한 없음'}</small></div></div>`;}).join('')}</div>`;}
function acUserDraw(){const el=$('acMain'),P=acPeople().sort((a,b)=>(a.dept||'').localeCompare(b.dept||'','ko')||a.nm.localeCompare(b.nm,'ko')),q=AC.q.trim().toLowerCase(),L=q?P.filter(u=>[u.nm,u.dept,u.ttl].join(' ').toLowerCase().includes(q)):P,u=GS.users.find(x=>x.id===AC.uid);
  $('acTtl').textContent='권한 관리 — 직원별 권한 현황';$('acBar').innerHTML='';
  el.innerHTML=`<div class="acuser"><div class="acul"><input class="gwq" id="acQ" type="search" placeholder="이름 · 부서 · 직책 검색" value="${esc(AC.q)}" aria-label="직원 검색"><div class="aculist">${L.slice(0,200).map(x=>`<button class="acup" data-ac="pick" data-id="${esc(x.id)}" aria-current="${x.id===AC.uid}">${gwAv(x.id,'sm')}<span><b>${esc(x.nm)}</b><small>${esc([x.ttl,x.dept].filter(Boolean).join(' · '))}</small></span></button>`).join('')}</div></div>
    <div class="acur">${u?`<header class="acuh">${gwAv(u.id,'lg')}<div><b>${esc(u.nm)}</b><small>${esc([u.ttl,u.hq&&u.hq!==u.dept?u.hq:'',u.dept,u.part].filter(Boolean).join(' · '))}</small></div></header>
      <table class="actbl"><thead><tr><th>시스템</th><th>실제 권한</th><th>근거</th><th></th></tr></thead><tbody>${AC_SYS.map(k=>{const e=acEff(u,k);return `<tr><td>${AC_NM[k]}</td><td><span class="aclv l${e.lvl}">${AC_LV[e.lvl]}</span>${e.lvl>1&&e.scope?` <small>${AC_SC[e.scope]}</small>`:''}</td><td><small>${e.why.length?esc(e.why.join(' / ')):'—'}</small></td><td class="acops">${AC.can.grant?`<button class="btn sm" data-ac="addu" data-v="${k}">개인 추가</button>`:''}</td></tr>`;}).join('')}</tbody></table>`:`<div class="gwempty"><p>왼쪽에서 직원을 선택하면 시스템별 권한과 그 근거가 표시됩니다.</p></div>`}</div></div>`;}
function acReqDraw(){const el=$('acMain');$('acTtl').textContent='권한 관리 — 급여 권한 승인 대기';$('acBar').innerHTML='';const me=(GS.me||{}).id;
  el.innerHTML=AC.req.length?`<table class="actbl acadd"><thead><tr><th>대상</th><th>단계 · 범위</th><th>요청자</th><th></th></tr></thead><tbody>${AC.req.map(r=>`<tr><td><span class="actag w-${r.wk}">${AC_WK[r.wk]}</span> ${esc(acWho(r))}</td><td data-l="단계 · 범위"><span class="aclv l${r.lvl}">${AC_LV[r.lvl]}</span> ${esc(acScope(r))}</td><td data-l="요청자"><small>${esc((apvU(r.by)||{}).nm||'')} · ${ctT(r.t)}</small></td>
    <td class="acops">${AC.can.approve&&r.by!==me?`<button class="btn sm pri" data-ac="rq" data-v="ok" data-id="${esc(r.id)}">승인</button><button class="btn sm warn" data-ac="rq" data-v="rej" data-id="${esc(r.id)}">거절</button>`:''}${r.by===me?`<button class="btn sm" data-ac="rq" data-v="cancel" data-id="${esc(r.id)}">요청 취소</button>`:''}</td></tr>`).join('')}</tbody></table>`:`<div class="gwempty"><p>승인 대기 중인 요청이 없습니다.</p></div>`;}
/* 추가 · 수정 창 */
function acAddDlg(wk,row,uid){const sys=AC.sys,S={wk,targets:row?[row.who]:uid?[uid]:[],lvl:row?row.lvl:2,scope:row?row.scope:'dept',depts:row?(row.depts||[]).slice():[]},D=GS.depts||[];
  const tgt=()=>wk==='h'?`<div class="wkchips" id="acTg">${acHqs().map(h=>`<button class="wkpick" data-v="${esc(h)}" aria-pressed="${S.targets.includes(h)}">${esc(h)}</button>`).join('')}</div>`
    :wk==='d'?`<div class="actree" id="acTg">${acHqs().map(h=>`<div><small>${esc(h)}</small><div class="wkchips">${D.filter(d=>d.hq===h).map(d=>`<button class="wkpick" data-v="${esc(d.nm)}" aria-pressed="${S.targets.includes(d.nm)}">${esc(d.nm)}</button>`).join('')}</div></div>`).join('')}</div>`
    :row||uid?`<p><b>${esc((apvU(S.targets[0])||{}).nm||'')}</b></p>`:`<div class="ctpick">${msgPick(acPeople(),{id:'\u0000'},[],true)}</div>`;
  const body=()=>`<div class="ctdlg acdlg"><p class="msg">${AC_NM[sys]} · ${AC_WK[wk]} 권한${row?' 수정':' 추가'}${sys==='pay'?' — 급여 권한은 다른 급여 책임자의 승인 후 적용됩니다.':''}</p>
    ${row?`<p><span class="actag w-${wk}">${AC_WK[wk]}</span> <b>${esc(acWho(row))}</b></p>`:`<div class="rqfld rqw"><span class="rqlb">대상 <i class="apreq">필수</i></span>${tgt()}</div>`}
    <div class="rqfld rqw"><span class="rqlb">단계</span><div class="wkchips" id="acLv">${[1,2,3,4].map(l=>`<button class="wkpick" data-v="${l}" aria-pressed="${S.lvl===l}">${AC_LV[l]}</button>`).join('')}</div><small class="msg">본인: 자기 자료만 · 조회: 범위 안 자료 보기 · 편집: 등록 · 수정 · 관리: 확정 · 권한 · 설정</small></div>
    <div class="rqfld rqw" id="acScW"${S.lvl===1?' hidden':''}><span class="rqlb">범위</span><div class="wkchips" id="acSc">${['dept','hq','all','list'].map(s=>`<button class="wkpick" data-v="${s}" aria-pressed="${S.scope===s}">${AC_SC[s]}</button>`).join('')}</div>
      <div class="actree" id="acDl"${S.scope==='list'?'':' hidden'}>${acHqs().map(h=>`<div><small>${esc(h)}</small><div class="wkchips">${D.filter(d=>d.hq===h).map(d=>`<button class="wkpick" data-v="${esc(d.nm)}" aria-pressed="${S.depts.includes(d.nm)}">${esc(d.nm)}</button>`).join('')}</div></div>`).join('')}</div></div>
    <p class="msg" id="acDm" role="status"></p><div class="ctdlgb"><button class="btn" data-acd="x">취소</button><button class="btn pri" data-acd="go">${row?'저장':'추가'}</button></div></div>`;
  const tog=(arr,v)=>{const i=arr.indexOf(v);i<0?arr.push(v):arr.splice(i,1);};
  const wire=root=>{const el=root.querySelector('.acdlg')||root;if(wk==='u'&&!row&&!uid)msgPickWire(el);
    el.addEventListener('click',async e=>{const c=e.target.closest('.wkpick');if(c){const g=c.parentElement.closest('[id]');const id=g&&g.id;
        if(id==='acTg'||(c.closest('#acTg'))){tog(S.targets,c.dataset.v);c.setAttribute('aria-pressed',String(S.targets.includes(c.dataset.v)));}
        else if(c.closest('#acLv')){S.lvl=+c.dataset.v;if(S.lvl===1)S.scope='self';else if(S.scope==='self')S.scope='dept';el.querySelectorAll('#acLv .wkpick').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.v===S.lvl)));el.querySelector('#acScW').hidden=S.lvl===1;el.querySelectorAll('#acSc .wkpick').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===S.scope)));}
        else if(c.closest('#acSc')){S.scope=c.dataset.v;el.querySelectorAll('#acSc .wkpick').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===S.scope)));el.querySelector('#acDl').hidden=S.scope!=='list';}
        else if(c.closest('#acDl')){tog(S.depts,c.dataset.v);c.setAttribute('aria-pressed',String(S.depts.includes(c.dataset.v)));}return;}
      const b=e.target.closest('[data-acd]');if(!b)return;if(b.dataset.acd==='x'){msgDlgX();return;}
      if(wk==='u'&&!row&&!uid)S.targets=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);
      const m=el.querySelector('#acDm');if(!S.targets.length){m.textContent='대상을 선택해 주세요.';return;}if(S.lvl>1&&S.scope==='list'&&!S.depts.length){m.textContent='범위에 넣을 부서를 선택해 주세요.';return;}
      b.disabled=true;let wait=0;for(const who of S.targets){const r=await gApi('POST','acl',{sys,lvl:S.lvl,wk,who,scope:S.lvl===1?'self':S.scope,depts:S.depts});if(!r.ok){b.disabled=false;m.textContent=`${wk==='u'?(apvU(who)||{}).nm:who}: ${r.err||'저장하지 못했습니다.'}`;return;}if(r.wait)wait++;}
      msgDlgX();noticeMsg(wait?`급여 권한 승인 요청 ${wait}건이 등록되었습니다. 다른 급여 책임자의 승인 후 적용됩니다.`:'저장되었습니다.');acOpen();});};
  msgDlg(row?'권한 수정':`${AC_WK[wk]} 권한 추가`,body(),wire);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ac]');if(!b||!$('pAcl')||$('pAcl').hidden)return;const k=b.dataset.ac;
  if(k==='sys'){AC.view='sys';AC.sys=b.dataset.v;acSide();acDraw();return;}
  if(k==='view'){AC.view=b.dataset.v;acSide();acDraw();return;}
  if(k==='pick'){AC.uid=b.dataset.id;acDraw();return;}
  if(k==='add'){acAddDlg(b.dataset.v,null,'');return;}
  if(k==='addu'){AC.sys=b.dataset.v;acAddDlg('u',null,AC.uid);return;}
  if(k==='edit'){const r=(AC.rows||[]).find(x=>x.id===b.dataset.id);if(r)acAddDlg(r.wk,r,'');return;}
  if(k==='del'){const r=(AC.rows||[]).find(x=>x.id===b.dataset.id);if(!r||!await ask(`${AC_WK[r.wk]} ${acWho(r)}의 ${AC_NM[r.sys]} 권한을 삭제하시겠습니까?`))return;const x=await gApi('POST',`acl/${gE(r.id)}/del`,{});if(!x.ok){noticeMsg(x.err||'삭제하지 못했습니다.',1);return;}noticeMsg('삭제되었습니다.');acOpen();return;}
  if(k==='base'){const lb=document.querySelector('#acBl [aria-pressed="true"]'),sb=document.querySelector('#acBs [aria-pressed="true"]'),lvl=lb?+lb.dataset.v:0,scope=lvl===1?'self':sb?sb.dataset.v:'all',cur=(AC.rows||[]).find(r=>r.sys===AC.sys&&r.wk==='a');
    const n=acPeople().length;if(lvl===0){if(!cur){noticeMsg('변경할 내용이 없습니다.');return;}if(!await ask(`전사원 기본 권한을 해제하시겠습니까? 본부 · 부서 · 개인별로 추가한 권한만 남습니다.`))return;const x=await gApi('POST',`acl/${gE(cur.id)}/del`,{});if(!x.ok){noticeMsg(x.err||'해제하지 못했습니다.',1);return;}}
    else{if(!await ask(`전 직원 ${n}명에게 ${AC_NM[AC.sys]} 「${AC_LV[lvl]}${lvl>1?'(' + AC_SC[scope] + ')':''}」 권한을 기본으로 적용하시겠습니까?`))return;const x=await gApi('POST','acl',{sys:AC.sys,lvl,wk:'a',who:'*',scope});if(!x.ok){noticeMsg(x.err||'저장하지 못했습니다.',1);return;}}
    noticeMsg('저장되었습니다.');acOpen();return;}
  if(k==='rq'){const v=b.dataset.v;let memo='';if(v==='rej'&&!await ask('이 급여 권한 요청을 거절하시겠습니까?'))return;const x=await gApi('POST',`acl/req/${gE(b.dataset.id)}/${v}`,{memo});if(!x.ok){noticeMsg(x.err||'처리하지 못했습니다.',1);return;}noticeMsg('처리되었습니다.');acOpen();return;}});
document.addEventListener('click',e=>{const c=e.target.closest('#acBl .wkpick,#acBs .wkpick');if(!c)return;const g=c.parentElement;g.querySelectorAll('.wkpick').forEach(x=>x.setAttribute('aria-pressed',String(x===c)));if(g.id==='acBl'){const w=$('acBsW');if(w)w.hidden=c.dataset.v!=='2';}});
document.addEventListener('input',e=>{if(e.target.id==='acPq'){AC.pq=e.target.value;const p=document.querySelector('.acpv');if(p){p.innerHTML=acPreview(AC.sys);const q=$('acPq');q.focus();q.setSelectionRange(q.value.length,q.value.length);}}
  if(e.target.id==='acQ'){AC.q=e.target.value;const pos=e.target.selectionStart;acUserDraw();const q=$('acQ');q.focus();q.setSelectionRange(pos,pos);}});
window.__ac={AC,acOpen,acEff};   // 시험용
