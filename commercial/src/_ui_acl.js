/* ══════════ 기준 정보 · 권한 관리(3.46.0) — 서버 acl/*(전사원 기본 + 본부 · 부서 · 개인 추가) ══════════
   시스템별 보기: 전사원 기본(본인 · 조회까지) 카드 → 추가 권한 표(본부 · 부서 · 개인) → 미리 보기(본부별 인원 × 단계, 사람 검색 시 실제 권한과 근거).
   직원별 권한 현황: 한 직원의 시스템별 실제 권한과 근거. 급여는 개인에게만 · 2인 승인(요청 → 다른 책임자 승인).
   실제 권한 = 해당되는 줄(전사원 · 본부 · 부서 · 개인 · 본인 기본 · 부서장 자동) 가운데 가장 넓은 것 — 서버 aclOf와 같은 규칙으로 화면에서 미리 계산 */
const AC={sys:'gw',view:'sys',rows:null,req:[],can:{},uid:'',q:'',pq:''};
const AC_SYS=['gw','doc','ctr','hr','att','pay','trn','crew','mkt','ops','com','rev','aud'],AC_SELF=['hr','att','pay','trn','crew'],AC_HEAD=['hr','att','trn','crew'];
const AC_NM={gw:'그룹웨어',doc:'사규 · 매뉴얼',ctr:'계약',hr:'인사',att:'근태',pay:'급여',trn:'교육',crew:'승무원 스케줄',mkt:'홍보 · 마케팅',ops:'운항',com:'영업',rev:'수입관리',aud:'수검 · 점검'};
const AC_LV={0:'없음',1:'본인',2:'조회',3:'편집',4:'관리'},AC_SC={self:'본인',dept:'소속 부서',hq:'소속 본부',all:'전사',list:'지정 부서'},AC_WK={a:'전사원',h:'본부',d:'부서',u:'개인'};
const AC_LVC={0:'#e2e8f0',1:'#cbd5e1',2:'#60a5fa',3:'#2563eb',4:'#1e3a8a'};
const acPeople=()=>GS.users.filter(u=>(!u.bot||GS.demo)&&u.role!=='V');
const acHqs=()=>[...new Set((GS.depts||[]).filter(d=>d.hq).map(d=>d.hq))];
const acWho=r=>r.wk==='a'?'전사원':r.wk==='u'?((apvU(r.who)||{}).nm||'(알 수 없는 사용자)'):r.who;
const acScope=r=>r.scope==='list'?`${AC_SC.list}(${(r.depts||[]).join(', ')})`:AC_SC[r.scope]||r.scope;
/* 한 사람의 실제 권한(가장 넓은 것)과 근거 */
function acEff(u,sys){const R=[],heads=(GS.depts||[]).filter(d=>d.head===u.id);if(u.role==='V')return {lvl:AC_SELF.includes(sys)?1:0,why:AC_SELF.includes(sys)?[tL('본인 기본','Default for own data')]:[],scope:'self'};
  if(AC_SELF.includes(sys))R.push({lvl:1,scope:'self',why:tL('본인 기본','Default for own data')});
  (AC.rows||[]).filter(r=>r.sys===sys&&(r.wk==='a'||(r.wk==='h'&&r.who===u.hq)||(r.wk==='d'&&r.who===u.dept)||(r.wk==='u'&&r.who===u.id))).forEach(r=>R.push({lvl:r.lvl,scope:r.scope,why:tL(`${AC_WK[r.wk]}${r.wk==='a'?'':' '+acWho(r)} · ${AC_LV[r.lvl]}(${acScope(r)})`,`${i18nMsgL(AC_WK[r.wk])}${r.wk==='a'?'':' '+(I18N_DEPT[acWho(r)]||acWho(r))} · ${i18nMsgL(AC_LV[r.lvl])} (${i18nMsgL(acScope(r))})`)}));
  if(AC_HEAD.includes(sys)&&heads.length)R.push({lvl:2,scope:heads.some(d=>d.hq===d.nm)?'hq':'dept',why:tL(`부서장 자동(${heads.map(d=>d.nm).join(', ')})`,`Department head (${heads.map(d=>I18N_DEPT[d.nm]||d.nm).join(', ')})`)});
  const top=R.reduce((a,x)=>!a||x.lvl>a.lvl||(x.lvl===a.lvl&&['self','dept','list','hq','all'].indexOf(x.scope)>['self','dept','list','hq','all'].indexOf(a.scope))?x:a,null);
  return {lvl:top?top.lvl:0,scope:top?top.scope:'',why:R.map(x=>x.why)};}
async function acOpen(){const s=$('acSide');if(!s)return;if(!GS.on||!window.__gadm){s.hidden=true;$('acMain').innerHTML=`<div class="gwempty"><p>관리자만 사용할 수 있습니다.</p></div>`;return;}s.hidden=false;
  const r=await gApi('GET','acl');if(!r.ok){$('acMain').innerHTML=`<div class="gwempty"><p>${esc(r.err||'권한 정보를 불러오지 못했습니다.')}</p></div>`;return;}AC.rows=r.rows||[];AC.req=r.req||[];AC.can=r.can||{};acSide();acDraw();}
function acSide(){$('acSide').innerHTML=`<nav class="gwnav"><h4>시스템별</h4>${AC_SYS.map(k=>{const n=(AC.rows||[]).filter(r=>r.sys===k).length;return `<button data-ac="sys" data-v="${k}" aria-current="${AC.view==='sys'&&AC.sys===k}">${gwIc(k==='pay'?'check':k==='gw'?'inbox':'book')}<span>${AC_NM[k]}</span>${n?`<small class="gdk">${n}</small>`:''}</button>`;}).join('')}
  <h4>화면</h4><button data-ac="view" data-v="mods" aria-current="${AC.view==='mods'}">${gwIc('eye')}<span>부서별 메뉴</span></button><h4>직원별 조회</h4><button data-ac="view" data-v="user" aria-current="${AC.view==='user'}">${gwIc('eye')}<span>직원별 권한 현황</span></button><h4>기록</h4><button data-ac="view" data-v="aud" aria-current="${AC.view==='aud'}">${gwIc('clock')}<span>업무 감사 기록</span></button>${AC.can.grant&&(GS.me||{}).role==='A'?`<h4>운영</h4><button data-ac="view" data-v="ntc" aria-current="${AC.view==='ntc'}">${gwIc('clock')}<span>계획 정지 · 장애 공지</span></button>${window.SD_DEMO?'':`<button data-ac="view" data-v="gate" aria-current="${AC.view==='gate'}">${gwIc('check')}<span>${tL('입장 코드','Access codes')}</span></button>`}`:''}${AC.can.grant?`<button data-ac="view" data-v="exp" aria-current="${AC.view==='exp'}">${gwIc('book')}<span>회사 자료 내보내기</span></button>`:''}${AC.req.length?`<button data-ac="view" data-v="req" aria-current="${AC.view==='req'}">${gwIc('clock')}<span>급여 권한 승인 대기</span><b class="gwcnt">${AC.req.length}</b></button>`:''}</nav>`;}
function acDraw(){const el=$('acMain');if(!el)return;if(AC.view==='mods')return acModsDraw();if(AC.view==='exp')return acExpDraw();if(AC.view==='ntc')return acNtcDraw();if(AC.view==='gate')return acGateDraw();if(AC.view==='aud')return acAudDraw();if(AC.view==='user')return acUserDraw();if(AC.view==='req')return acReqDraw();
  const sys=AC.sys,rows=(AC.rows||[]).filter(r=>r.sys===sys),base=rows.find(r=>r.wk==='a'),add=rows.filter(r=>r.wk!=='a').sort((a,b)=>'hdu'.indexOf(a.wk)-'hdu'.indexOf(b.wk)||String(acWho(a)).localeCompare(acWho(b),'ko')),pay=sys==='pay';
  $('acTtl').textContent=`권한 관리 — ${AC_NM[sys]}`;$('acBar').innerHTML=AC.can.grant?`${pay?'':`<button class="btn" data-ac="add" data-v="h">본부 추가</button><button class="btn" data-ac="add" data-v="d">부서 추가</button>`}<button class="btn pri" data-ac="add" data-v="u">개인 추가</button>`:'';
  const bl=base?base.lvl:0,bs=base?base.scope:'all';
  el.innerHTML=`<div class="aclay"><div class="acmainc">
    <section class="accard acbase"><header><b>전사원 기본 권한</b><small>모든 직원(조회 전용 계정 제외)에게 적용됩니다. 기본은 본인 · 조회까지이며, 편집 · 관리는 아래에서 본부 · 부서 · 개인별로 추가합니다.</small></header>
      ${pay?`<p class="msg">급여 권한은 개인에게만 지정할 수 있습니다(2인 승인). 직원 본인의 명세서 열람은 기본으로 허용됩니다.</p>`:`<div class="acrow"><span class="aclb">${tL('단계','Level')}</span><div class="wkchips" id="acBl">${[0,1,2].map(l=>`<button class="wkpick" data-v="${l}" aria-pressed="${bl===l}">${AC_LV[l]}</button>`).join('')}</div></div>
      <div class="acrow" id="acBsW"${bl===2?'':' hidden'}><span class="aclb">범위</span><div class="wkchips" id="acBs">${['dept','hq','all'].map(s=>`<button class="wkpick" data-v="${s}" aria-pressed="${bs===s}">${AC_SC[s]}</button>`).join('')}</div></div>
      ${AC.can.grant?`<div class="acrow"><span class="aclb"></span><button class="btn pri" data-ac="base">저장</button>${base?`<small class="msg">최종 지정: ${esc((apvU(base.by)||{}).nm||'')} · ${ctT(base.t)}</small>`:''}</div>`:''}`}</section>
    <section class="accard"><header><b>추가 권한</b><small>${add.length}건 · 같은 직원에게 여러 줄이 해당되면 가장 넓은 권한이 적용됩니다.</small></header>
      ${add.length?`<table class="actbl acadd"><thead><tr><th>대상</th><th>${tL('단계','Level')}</th><th>범위</th><th>지정</th><th></th></tr></thead><tbody>${add.map(r=>`<tr><td><span class="actag w-${r.wk}">${AC_WK[r.wk]}</span> ${esc(acWho(r))}</td><td data-l="단계"><span class="aclv l${r.lvl}">${AC_LV[r.lvl]}</span></td><td data-l="범위">${esc(acScope(r))}</td><td data-l="지정"><small data-noi18n>${esc((apvU(r.by)||{}).nm||'')}${r.ok?tL(' · 승인 ',' · Approved by ')+esc((apvU(r.ok)||{}).nm||''):''} <br>${ctT(r.t)}</small></td>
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
      <table class="actbl"><thead><tr><th>시스템</th><th>실제 권한</th><th>근거</th><th></th></tr></thead><tbody>${AC_SYS.map(k=>{const e=acEff(u,k);return `<tr><td>${AC_NM[k]}</td><td class="aculv"><span class="aclv l${e.lvl}">${AC_LV[e.lvl]}</span>${e.lvl>1&&e.scope?` <small>${AC_SC[e.scope]}</small>`:''}</td><td><small>${e.why.length?esc(e.why.join(' / ')):'—'}</small></td><td class="acops">${AC.can.grant?`<button class="btn sm" data-ac="addu" data-v="${k}">개인 추가</button>`:''}</td></tr>`;}).join('')}</tbody></table>`:`<div class="gwempty"><p>왼쪽에서 직원을 선택하면 시스템별 권한과 그 근거가 표시됩니다.</p></div>`}</div></div>`;}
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
    <div class="rqfld rqw"><span class="rqlb">${tL('단계','Level')}</span><div class="wkchips" id="acLv">${[1,2,3,4].map(l=>`<button class="wkpick" data-v="${l}" aria-pressed="${S.lvl===l}">${AC_LV[l]}</button>`).join('')}</div><small class="msg">본인: 자기 자료만 · 조회: 범위 안 자료 보기 · 편집: 등록 · 수정 · 관리: 확정 · 권한 · 설정</small></div>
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
      const m=el.querySelector('#acDm');if(!S.targets.length){m.textContent='대상을 선택해 주세요.';return;}if(S.lvl>1&&S.scope==='list'&&!S.depts.length){m.textContent='범위에 추가할 부서를 선택해 주세요.';return;}
      b.disabled=true;let wait=0;for(const who of S.targets){const r=await gApi('POST','acl',{sys,lvl:S.lvl,wk,who,scope:S.lvl===1?'self':S.scope,depts:S.depts});if(!r.ok){b.disabled=false;m.textContent=`${wk==='u'?(apvU(who)||{}).nm:who}: ${r.err||'저장하지 못했습니다.'}`;return;}if(r.wait)wait++;}
      msgDlgX();noticeMsg(wait?`급여 권한 승인 요청 ${wait}건이 등록되었습니다. 다른 급여 책임자의 승인 후 적용됩니다.`:'저장되었습니다.');acOpen();});};
  msgDlg(row?'권한 수정':`${AC_WK[wk]} 권한 추가`,body(),wire);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ac]');if(!b||!$('pAcl')||$('pAcl').hidden)return;const k=b.dataset.ac;
  if(k==='sys'){AC.view='sys';AC.sys=b.dataset.v;acSide();acDraw();return;}
  if(k==='view'){AC.view=b.dataset.v;if(AC.view==='aud')AUD.rows=null;if(AC.view==='gate'){GT.L=null;GT.nw=null;GT.msg='';}acSide();acDraw();return;}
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

/* ── 3.81.0 업무 감사 기록(관리자) — 서버 admin/audit: 누가 · 언제 · 무엇을(급여 확정 · 다운로드 · 권한 변경 …). 급여 기록은 급여 전사 조회 이상만 ── */
const AUD={k:'all',from:'',to:'',q:'',rows:null,more:false,pay:0,err:'',busy:0,seq:0};
const AUD_K=[['all','전체'],['acct','로그인 · 계정'],['sys','권한 · 설정'],['pay','급여 · 퍼듐'],['hr','인사 · 교육 · 증명서'],['att','근태'],['crew','승무원 스케줄'],['gw','그룹웨어 · 문서'],['dl','다운로드 · 출력']];
const AUD_A={login:'로그인',fail:'로그인 실패',lock:'로그인 잠금',pw:'비밀번호 변경',setup:'첫 관리자 등록',recover:'복구 키로 재설정',recover_fail:'복구 키 불일치',user_new:'ID 발급',user_reset:'비밀번호 초기화',user_del:'계정 삭제',user_edit:'계정 수정',invite:'초대',gate_in:'입장 코드로 입장',gate_fail:'입장 코드 불일치',gate_new:'입장 코드 발급',gate_off:'입장 코드 사용 중지',gate_on:'입장 코드 사용 재개',gate_del:'입장 코드 삭제',sso_ok:'회사 계정 로그인',sso_fail:'회사 계정 로그인 실패',sso_link:'회사 계정 연결',sso_unlink:'회사 계정 연결 해제',sso_allow:'통합 로그인 사전 배정',sso_req_rej:'연결 요청 반려',demo_acct:'시연용 대표 계정',dev_new:'새 기기 로그인',sess_end:'기기 로그아웃',sess_clear:'다른 기기 모두 로그아웃',
  settings:'설정 변경',seed:'시연 자료 등록',unseed:'시연 자료 삭제',gw_admin:'그룹웨어 관리 설정',dept_area:'부서 국내/해외',org:'조직 변경',org_plead:'파트장 지정',push_test:'알림 시험',emoji:'이모지',audit_export:'감사 기록 다운로드',
  acl_set:'권한 지정',mods_set:'부서별 메뉴 변경',acl_del:'권한 삭제',acl_maker:'메이커 지정',acl_req:'급여 권한 요청',acl_req_ok:'급여 권한 승인',acl_req_rej:'급여 권한 거절',acl_req_cancel:'급여 권한 요청 취소',
  pay_run_new:'급여 작업 생성',pay_calc:'급여 계산',pay_req:'급여 확정 요청',pay_ok:'급여 확정',pay_open:'명세서 공개',pay_back:'급여 되돌림',pay_void:'급여 작업 취소',pay_slip:'명세 수정',pay_emp:'급여 기준 저장',pay_cfg:'급여 설정',pay_cfg_jp:'일본 급여 설정',pay_nc:'年末調整 申告(담당)',pay_nc_self:'年末調整 申告(본인)',pay_stdrem:'標準報酬 적용',
  pd_calc:'퍼듐 계산',pd_close:'퍼듐 확정',pd_reopen:'퍼듐 다시 열기',pd_cfg:'퍼듐 계산 규칙',pd_rates:'퍼듐 기준표',pd_item:'퍼듐 선지급 · 차액',pd_item_del:'퍼듐 항목 삭제',pd_adj:'퍼듐 조정',pd_obj:'퍼듐 이의 신청',pd_obj_ans:'퍼듐 이의 답변',
  hr_emp:'인사 카드 저장',hr_prof:'인사기록카드 저장',hr_move:'발령 등록',hr_move_new:'발령 품의',hr_move_del:'예정 발령 취소',hr_join:'입사 등록',hr_joins:'직원 일괄 등록',hr_export:'인사 기록 다운로드',hr_chk:'입퇴사 체크리스트',hr_chk_tpl:'체크리스트 항목',
  trn_course:'교육 과정 저장',trn_course_del:'교육 과정 삭제',trn_open:'교육 대장 공개 설정',trn_person:'개인 교육대장 출력',trn_del:'이수 기록 삭제',trn_self:'교육 이력 추가(본인)',trn_rec:'이수 등록',
  cert_req:'증명서 신청',cert_req_for:'증명서 대신 신청',cert_ok:'증명서 발급',cert_rej:'증명서 반려',cert_print:'증명서 출력',cert_verify:'증명서 진위 확인',cert_co:'회사 정보 저장',co_seal:'전자 문서용 직인',mt_body:'회의체 등록 · 수정',mt_body_st:'회의체 시작 · 종료',mt_fin:'회의록 확정',mt_open:'회의록 확정 해제',sl_seal_new:'직인 등록',sl_seal_set:'직인 정보 수정',sl_seal_off:'직인 폐기',sl_use:'직인 사용 기재',sl_skip:'직인 날인 안 함',sl_void:'직인 기록 취소',sl_csv:'직인 사용대장 다운로드',hs_send:'직원 서명 문서 보내기',hs_remind:'직원 서명 다시 알림',hs_tpl:'서식 저장',hs_tpl_del:'서식 삭제',
  ck_in:'출근',ck_out:'퇴근',ck_fix:'출퇴근 정정',ck_rq:'출퇴근 정정 신청',ck_rq_ok:'출퇴근 정정 승인',ck_rq_rej:'출퇴근 정정 반려',ck_sys:'시스템 오류 일괄 처리',cal_new:'달력 일정 등록',wl_del:'일지 · 브리핑 삭제',wl_edit:'일지 수정(부서장)',wl_tpl:'브리핑 양식 변경',wl_open:'브리핑 다시 열기',aud_new:'점검 등록',aud_st:'점검 단계 변경',aud_tpl:'점검표 양식 저장',aud_tpl_del:'점검표 양식 삭제',aud_find_del:'지적 사항 삭제',cal_set:'달력 일정 수정',cal_del:'달력 일정 삭제',cal_feed:'외부 달력 구독 주소',cal_ext:'외부 달력 연결',ck_area:'직원별 허용 지역',ck_sys_undo:'시스템 오류 처리 되돌리기',ck_imp:'출퇴근 카드 자료',ck_cfg:'출퇴근 설정',ck_site:'근무지 설정',ck_loc:'위치 확인 동의',ot_order:'잔업 지시',ot_sign:'잔업 확인서 사인',ot_ok:'잔업 승인',ot_rej:'잔업 반려',ot_cancel:'잔업 지시 취소',wk_put:'근무 입력',wk_del:'근무 삭제',wk_shift:'교대 근무',wk_close:'근태 마감',wk_reopen:'근태 다시 열기',wk_dchk:'부서 근태 확인',wk_leave:'휴가 반영',wk_leave_cancel:'휴가 취소',
  cr_assign:'승무원 배정',cr_unassign:'배정 해제',cr_publish:'스케줄 확정(발행)',cr_month:'월간 편성',cr_plan:'편성 계획',cr_pool:'가상 승무원',cr_people:'승무원 명부',cr_pair_new:'페어링 등록',cr_pair_put:'페어링 수정',cr_pair_del:'페어링 삭제',cr_ack:'스케줄 확인',cr_actual:'실적 시각',cr_alert:'편성 필요',cr_alert_done:'편성 필요 처리',cr_cfg:'규정 값 설정',cr_extra:'추가 탑승자',cr_extra_del:'추가 탑승자 삭제',cr_gen_clear:'자동 편성 삭제',cr_remind:'확인 요청',cr_swap_req:'근무 교환 요청',cr_swap_ok:'근무 교환 승인',cr_swap_rej:'근무 교환 반려',cr_swap_cancel:'근무 교환 취소',
  apv_new:'기안 상신',apv_ok:'결재 승인',apv_rej:'결재 반려',apv_wd:'기안 회수',apv_done:'결재 완료',apv_deleg:'대결 지정',apv_form:'양식 저장',apv_form_del:'양식 삭제',apv_form_ord:'양식 순서',apv_form_hide:'양식 숨김',apv_form_show:'양식 보이기',
  gw_file_get:'첨부 다운로드',gw_circ:'회람 지정',gw_post_ok:'후결 처리',gw_recv_acc:'수신 접수',gw_recv_back:'수신 반송',gw_recv_done:'수신 처리 완료',
  doc_new:'문서 등록',doc_pub:'문서 공개',doc_del:'문서 삭제',doc_restore:'문서 복원',doc_file:'문서 첨부',doc_file_del:'문서 첨부 삭제',doc_file_get:'문서 첨부 다운로드',doc_space:'문서 공간',doc_space_del:'문서 공간 삭제',
  brd_post:'게시글 등록',brd_post_edit:'게시글 수정',brd_post_del:'게시글 삭제',brd_board:'게시판 설정',brd_board_del:'게시판 삭제',sv_open:'설문 시작',sv_close:'설문 마감',sv_del:'설문 삭제',
  res_book:'자원 예약',res_cancel:'예약 취소',res_move:'예약 시간 변경',res_item:'자원 등록',res_item_del:'자원 삭제',ctr_send:'계약 발송',ctr_void:'계약 취소',ctr_end:'계약 종료',ch_new:'채널 생성'};
const AUD_P=[['pay_','급여'],['pd_','퍼듐'],['hr_','인사'],['trn_','교육'],['cert_','증명서'],['wk_','근태'],['cr_','승무원'],['apv_','결재'],['gw_','그룹웨어'],['doc_','문서'],['brd_','게시판'],['sv_','설문'],['res_','자원 예약'],['ctr_','계약'],['hs_','직원 서명'],['sl_','직인 대장'],['mt_','회의'],['acl_','권한']];
function audNm(a){if(AUD_A[a])return AUD_A[a];const p=AUD_P.find(([k])=>a.startsWith(k));return p?`${p[1]} · ${a.slice(p[0].length)}`:a;}
/* 3.168.0: 권한 기록의 대상을 코드(hr 2 d:총무팀 all) 대신 말로 */
function audTg(x){const m=/^acl_/.test(x.act)&&/^(?:\S+ )?(\w+) (\d) ([ahdu]):(.*?)(?: (self|dept|hq|all|list))?$/.exec(x.tgt||'');if(!m||!AC_NM[m[1]])return x.tgt||'';const who=m[3]==='a'?'':m[3]==='u'?' '+((apvU(m[4])||{}).nm||m[4]):' '+m[4],L=v=>i18nMsgL(v);return `${L(AC_NM[m[1]])} · ${L(AC_WK[m[3]])}${who} · ${L(AC_LV[m[2]])}${m[5]?`(${L(AC_SC[m[5]])})`:''}`;}
function audT(t){const d=new Date(t+9*3600e3),y=d.getUTCFullYear(),p=n=>String(n).padStart(2,'0'),nowY=new Date(Date.now()+9*3600e3).getUTCFullYear();return `${y!==nowY?y+'-':''}${p(d.getUTCMonth()+1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;}
/* W539-05: CSV용 한국 시각 — 연도 · 초까지 */
function audTF(t){const d=new Date(t+9*3600e3);return d.toISOString().slice(0,19).replace('T',' ');}
function audQs(x){const P=new URLSearchParams();P.set('k',AUD.k);if(AUD.from)P.set('from',AUD.from);if(AUD.to)P.set('to',AUD.to);if(AUD.q)P.set('q',AUD.q);Object.entries(x||{}).forEach(([k,v])=>P.set(k,String(v)));return P.toString();}
async function audLoad(more){if(AUD.busy&&more)return;AUD.busy=1;const k=++AUD.seq;try{const last=more&&AUD.rows&&AUD.rows.length?AUD.rows[AUD.rows.length-1].id:0,r=await gApi('GET','admin/audit?'+audQs(last?{before:last,n:100}:{n:100}));if(k!==AUD.seq)return;
    if(!r.ok){AUD.err=r.err||'기록을 불러오지 못했습니다.';if(!more)AUD.rows=[];AUD.more=false;}else{AUD.err='';AUD.pay=r.pay;AUD.rows=(more&&AUD.rows?AUD.rows:[]).concat(r.rows||[]);AUD.more=!!r.more;}}finally{AUD.busy=0;}if(AC.view==='aud')acAudDraw();}
function acAudDraw(){const el=$('acMain');if(!el)return;$('acTtl').textContent='권한 관리 — 업무 감사 기록';$('acBar').innerHTML=`<button class="btn" data-aud="csv">CSV 다운로드</button>`;
  if(AUD.rows===null){el.innerHTML=`<div class="gwempty"><p>불러오는 중입니다…</p></div>`;audLoad();return;}
  const K=AUD_K.filter(([k])=>k!=='pay'||AUD.pay),R=AUD.rows;
  el.innerHTML=`<div class="audw"><p class="msg">사용자 · 일시 · 작업 내용을 서버에 저장한 기록입니다(로그인 · 권한 변경 · 급여 확정 · 다운로드 · 결재 등). 기록은 수정 · 삭제할 수 없습니다.${AUD.pay?'':' 급여 기록은 급여 조회 권한(전사)이 있는 직원만 봅니다.'}</p>
    <div class="wkchips audk">${K.map(([k,l])=>`<button type="button" class="wkpick sm" data-aud="k" data-v="${k}" aria-pressed="${AUD.k===k}">${l}</button>`).join('')}</div>
    <div class="audf"><label class="fld"><span>시작일</span><input type="date" id="audFrom" value="${esc(AUD.from)}"></label><label class="fld"><span>종료일</span><input type="date" id="audTo" value="${esc(AUD.to)}"></label><label class="fld audq"><span>검색(대상 · 이름 · ID)</span><input type="search" id="audQ" maxlength="40" value="${esc(AUD.q)}"></label><button class="btn pri" data-aud="go">조회</button>${AUD.from||AUD.to||AUD.q?`<button class="btn" data-aud="reset">조건 초기화</button>`:''}</div>
    ${AUD.err?`<p class="msg stw">${esc(AUD.err)}</p>`:''}
    ${R.length?`<table class="audtbl"><thead><tr><th>일시</th><th>사용자</th><th>동작</th><th>대상</th><th>접속</th></tr></thead><tbody>${R.map(x=>`<tr><td data-l="일시" class="nw mono">${audT(x.t)}</td><td data-l="사용자">${x.nm?esc(x.nm):'<span class="msg">—</span>'}${x.lid?` <small class="mono">${esc(x.lid)}</small>`:''}</td><td data-l="동작"><b class="audact">${esc(audNm(x.act))}</b></td><td data-l="대상" class="audtg">${esc(audTg(x))||'<span class="msg">—</span>'}</td><td data-l="접속" class="mono" title="${esc(x.ua)}">${esc(x.ip)}</td></tr>`).join('')}</tbody></table>
      <div class="audmore"><span class="msg">${R.length}건 표시${AUD.more?'':' · 마지막'}</span>${AUD.more?`<button class="btn" data-aud="more">더 보기</button>`:''}</div>`:`<div class="gwempty"><p>조건에 맞는 기록이 없습니다.</p></div>`}</div>`;}
async function audCsv(){const r=await gApi('GET','admin/audit?'+audQs({dl:1}));if(!r.ok){noticeMsg(r.err||'다운로드하지 못했습니다.',1);return;}if(!(r.rows||[]).length){noticeMsg('다운로드할 기록이 없습니다.',1);return;}
  admCSV(`Liberaura_감사기록_${AUD.k}_${new Date().toISOString().slice(0,10)}.csv`,['기록 번호','일시(한국)','ID','이름','동작','동작 코드','대상','접속(가림)'],r.rows.map(x=>[x.id,audTF(x.t),x.lid,x.nm,audNm(x.act),x.act,audTg(x),x.ip]),1);if(r.more)noticeMsg('최근 5,000건만 다운로드했습니다. 기간을 나누어 다운로드해 주세요.');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-aud]');if(!b||!$('pAcl')||$('pAcl').hidden)return;const k=b.dataset.aud;
  const rd=()=>{AUD.from=($('audFrom')||{}).value||'';AUD.to=($('audTo')||{}).value||'';AUD.q=(($('audQ')||{}).value||'').trim();};
  if(k==='k'){rd();AUD.k=b.dataset.v;AUD.rows=null;acAudDraw();return;}
  if(k==='go'){rd();AUD.rows=null;acAudDraw();return;}
  if(k==='reset'){AUD.from='';AUD.to='';AUD.q='';AUD.rows=null;acAudDraw();return;}
  if(k==='more'){audLoad(1);return;}
  if(k==='csv'){audCsv();return;}});   /* W539-04: CSV는 마지막으로 조회한 조건 그대로(입력만 하고 조회하지 않은 값은 쓰지 않음) */
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='audQ'){const b=document.querySelector('[data-aud="go"]');if(b)b.click();}});
window.__aud={AUD,audNm};   // 시험용
/* ── 3.89.0 D5 부서별 메뉴(메뉴 단위 권한) — 권한 관리 → 화면 → 부서별 메뉴. 회사 전체 기본값 · 본부 · 부서마다 보이는 메뉴를 고름(부서 → 본부 → 전체 순서). 홈 · Garrula · 내 정보는 항상, 관리자 · 메이커는 전부 ── */
const MOD={c:null,keys:null,t:'all',busy:0,msg:'',dirty:0};
async function acModsLoad(){const r=await gApi('GET','acl/mods');if(!r.ok){MOD.msg=r.err||'설정을 불러오지 못했습니다.';return;}MOD.c=r.mods;MOD.keys=r.keys;MOD.dirty=0;}
const MOD_NM={sched:'스케줄 원본(바차트 편)',crw:'승무원 스케줄',trn:'교육(이러닝 · 일정 · 자격 포함)'};   /* 3.138.0: 기준 정보의 「스케줄」을 승무원 스케줄로 오해하지 않게 */
const modNm=k=>{if(MOD_NM[k])return MOD_NM[k];const b=document.querySelector(`#tabs [data-tab="${k}"]`);return b?(b.childNodes[0]&&b.childNodes[0].nodeType===3?b.childNodes[0].textContent:b.textContent).trim():k;};
const modGn=g=>{const b=document.querySelector(`#grps [data-g="${g}"]`);return b?(b.querySelector('.gl')||b).textContent.trim():g;};
function modList(t){const C=MOD.c;if(!C)return null;if(t==='all')return C.all;const [w,n]=[t.slice(0,2),t.slice(2)];return w==='h:'?(C.hq[n]||null):(C.dept[n]||null);}
function modEff(dept,hq){const C=MOD.c;if(!C)return null;return (dept&&C.dept[dept])||(hq&&C.hq[hq])||C.all||null;}
function modSet(t,L){const C=MOD.c;if(t==='all')C.all=L;else if(t.startsWith('h:')){if(L)C.hq[t.slice(2)]=L;else delete C.hq[t.slice(2)];}else{if(L)C.dept[t.slice(2)]=L;else delete C.dept[t.slice(2)];}MOD.dirty=1;}
async function acModsDraw(){const el=$('acMain');if(!el)return;$('acTtl').textContent='권한 관리 — 부서별 메뉴';$('acBar').innerHTML='';if(!MOD.c&&!MOD.busy){MOD.busy=1;el.innerHTML='<p class="msg">불러오는 중…</p>';await acModsLoad();MOD.busy=0;}
  if(!MOD.c){el.innerHTML=`<p class="msg ngc">${esc(MOD.msg||'설정을 불러오지 못했습니다.')}</p>`;return;}
  const D=(GS.depts||[]).filter(d=>!d.del),H=[...new Set(D.map(d=>d.hq).filter(Boolean))],t=MOD.t,L=modList(t),tn=t==='all'?'회사 전체 기본값':t.slice(2);
  const st=(tt)=>{const x=modList(tt);return x?`<small class="okc">${x.length}개</small>`:'<small class="msg">위 단계 따름</small>';};
  const tgt=`<div class="modt"><button class="${t==='all'?'on':''}" data-mod="t" data-v="all"><b>회사 전체 기본값</b> ${MOD.c.all?`<small class="okc">${MOD.c.all.length}개</small>`:'<small class="msg">제한 없음</small>'}</button>${H.map(h=>`<button class="${t==='h:'+h?'on':''}" data-mod="t" data-v="h:${esc(h)}"><b>${esc(h)}</b> ${st('h:'+h)}</button>${D.filter(d=>d.hq===h&&d.nm!==h).map(d=>`<button class="sub ${t==='d:'+d.nm?'on':''}" data-mod="t" data-v="d:${esc(d.nm)}">${esc(d.nm)} ${st('d:'+d.nm)}</button>`).join('')}`).join('')}${D.filter(d=>!d.hq).map(d=>`<button class="${t==='d:'+d.nm?'on':''}" data-mod="t" data-v="d:${esc(d.nm)}">${esc(d.nm)} ${st('d:'+d.nm)}</button>`).join('')}</div>`;
  const grp=Object.keys(GRP).filter(g=>!['home','msg'].includes(g)).map(g=>[g,GRP[g].filter(k=>MOD.keys.includes(k))]).filter(x=>x[1].length);
  const eff=t==='all'?L:t.startsWith('h:')?(L||MOD.c.all):(L||modEff('',(D.find(d=>d.nm===t.slice(2))||{}).hq)),inh=!L;
  const ppl=t==='all'?(GS.users||[]).filter(x=>!x.bot&&!x.del).length:(GS.users||[]).filter(x=>!x.bot&&!x.del&&(t.startsWith('h:')?x.hq===t.slice(2):x.dept===t.slice(2))).length;
  el.innerHTML=`<p class="msg">본부 · 부서마다 위쪽 메뉴에 보이는 화면을 선택합니다. 부서 설정 → 본부 설정 → 회사 전체 기본값 순서로 적용됩니다. 홈 · Garrula(메신저 · 결재 알림) · 내 정보는 항상 보입니다. 관리자 · 메이커 계정은 모든 메뉴가 보입니다. 승무원(운항 · 객실 직군)은 이 설정과 관계없이 운항 → 승무원 스케줄에서 본인 스케줄을 봅니다. 메뉴를 숨겨도 결재 요청 · 알림 카드는 그대로 받고, 계정별 「사용 화면」 제한도 함께 적용됩니다(둘 다 허용한 메뉴만 보임). 변경한 설정은 각 직원의 화면에 2분 안에 반영됩니다.</p>
  <div class="modw">${tgt}<div class="modb">
   <div class="modh"><h4>${esc(tn)}</h4><span class="msg">사람 ${ppl}명</span>${t==='all'?`<label class="chk"><input type="checkbox" data-mod="lim"${L?' checked':''}> 회사 전체에 기본 메뉴 정하기</label>`:`<label class="chk"><input type="checkbox" data-mod="own"${L?' checked':''}> 이 ${t.startsWith('h:')?'본부':'부서'}만 따로 정하기</label>`}</div>
   ${inh?`<p class="msg">${t==='all'?'회사 전체 기본값이 없어 따로 정하지 않은 부서는 모든 메뉴가 보입니다.':`지금은 ${t.startsWith('d:')?'본부 설정 또는 ':''}회사 전체 기본값을 따릅니다 — ${eff?`${eff.length}개 메뉴`:'모든 메뉴'}.`}</p>`:''}
   ${grp.map(([g,ks])=>`<div class="modg"><b>${esc(modGn(g))}</b><div>${ks.map(k=>{const on=eff?eff.includes(k):true;return `<button class="sch${on?' on':''}" data-mod="k" data-v="${k}"${inh?' disabled':''} aria-pressed="${on}">${esc(modNm(k))}</button>`;}).join('')}</div>${inh?'':`<span class="modgb"><button class="btn sm" data-mod="ga" data-v="${g}">모두</button><button class="btn sm" data-mod="gn" data-v="${g}">없음</button></span>`}</div>`).join('')}
   <div class="modf"><button class="btn pri" data-mod="save"${MOD.dirty?'':' disabled'}>저장</button><button class="btn" data-mod="undo"${MOD.dirty?'':' disabled'}>되돌리기</button>${MOD.msg?`<span class="msg">${esc(MOD.msg)}</span>`:''}</div>
  </div></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-mod]');if(!b||!$('pAcl')||$('pAcl').hidden||b.tagName==='INPUT')return;const k=b.dataset.mod,t=MOD.t;MOD.msg='';
  if(k==='t'){MOD.t=b.dataset.v;return acModsDraw();}
  if(k==='k'){const cur=modList(t);if(!cur)return;const v=b.dataset.v,L=cur.includes(v)?cur.filter(x=>x!==v):cur.concat(v);modSet(t,L);return acModsDraw();}
  if(k==='ga'||k==='gn'){const cur=modList(t);if(!cur)return;const ks=GRP[b.dataset.v].filter(x=>MOD.keys.includes(x)),L=k==='ga'?[...new Set(cur.concat(ks))]:cur.filter(x=>!ks.includes(x));modSet(t,L);return acModsDraw();}
  if(k==='undo'){await acModsLoad();return acModsDraw();}
  if(k==='save'){b.disabled=true;const r=await gApi('POST','acl/mods',MOD.c);if(r.ok){MOD.c=r.mods;MOD.dirty=0;MOD.msg='저장했습니다. 각 직원의 화면에 2분 안에 반영됩니다.';GS.aclT=0;}else MOD.msg=r.err||'저장하지 못했습니다.';return acModsDraw();}});
document.addEventListener('change',e=>{const c=e.target;if(!c.dataset||!c.dataset.mod||!$('pAcl')||$('pAcl').hidden)return;const t=MOD.t;
  if(c.dataset.mod==='lim'||c.dataset.mod==='own'){if(c.checked){const base=t==='all'?null:t.startsWith('h:')?MOD.c.all:modEff('',(GS.depts||[]).find(d=>d.nm===t.slice(2))?.hq);modSet(t,(base||MOD.keys).slice());}else modSet(t,null);acModsDraw();}});
/* ── 3.90.0 E8-④ 회사 자료 내보내기(관리자) — 서버 표 전체를 JSON 한 파일 또는 표마다 CSV로. 비밀번호 값 · 로그인 · 알림 기기 · 첨부 파일 본문 · DM · 비공개 채널 글은 빠짐, 급여 · 퍼듐은 급여 전사 조회 이상 ── */
const EXP={L:null,busy:0,msg:'',pay:0};
const EXPNM={apv_seq:'결재 문서 번호',brd_boards:'게시판',brd_likes:'게시글 공감',brd_reads:'게시글 읽음',cert_seq:'증명서 번호',ch_ic:'채널 아이콘',cr_alerts:'편성 필요',cr_chg:'확정 후 변경',cr_extra:'추가 탑승자',cr_guard:'저장 확인용',cr_month:'월간 편성',cr_swaps:'근무 교환',ctr_cc:'계약 참조인',doc_dl:'문서 다운로드 기록',doc_locks:'문서 편집 잠금',doc_reads:'문서 열람 확인',doc_spaces:'문서 공간',gw_circ:'결재 회람',gw_cmts:'결재 의견',gw_favs:'자주 사용하는 양식',gw_files:'첨부 파일 목록',gw_lines:'저장한 결재선',gw_post:'후결',gw_recv:'수신 문서',gw_seq:'그룹웨어 문서 번호',gw_tmp:'임시 저장',hr_chk:'입퇴사 체크리스트',sv_done:'설문 참여 여부',wk_dchk:'부서 근태 확인',users:'계정(비밀번호 값 제외)',depts:'조직(부서 · 본부)',channels:'채널',ch_mem:'채널 참여',msgs:'메시지(공개 채널)',reacts:'반응',pins:'고정 글',saves:'저장한 글',audit:'업무 감사 기록',settings:'설정',emoji:'이모지',apv_forms:'결재 양식',apv_docs:'결재 문서',apv_steps:'결재 단계',apv_acts:'결재 처리',apv_deleg:'결재 위임',acl:'권한',acl_req:'권한 요청',hr_emp:'인사 카드',hr_moves:'인사 발령',hr_prof:'인사 상세',wk_flex:'근무시간 변경',wk_clock:'출퇴근 기록',wk_cklog:'출퇴근 변경 기록',wk_ot:'잔업 확인서',wk_site:'근무지',wk_ckme:'위치 확인 동의',wk_duties:'근무 · 근태',wk_close:'근태 마감',wk_month:'월 근무',cr_crew:'승무원',cr_pairs:'승무원 근무 묶음',pay_emp:'급여 기준',pay_runs:'급여 작업',pay_slips:'급여 명세',doc_pages:'사규 · 매뉴얼',doc_vers:'문서 이력',res_items:'예약 자원',res_books:'자원 예약',ctr_docs:'계약',ctr_steps:'계약 서명 단계',ctr_log:'계약 기록',brd_posts:'게시판 글',brd_cmts:'게시판 댓글',sv_surveys:'설문',sv_ans:'설문 응답',cert_reqs:'증명서 신청',trn_courses:'교육 과정',trn_recs:'교육 이수',pd_item:'퍼듐 항목',push_prefs:'알림 설정'};
async function acExpLoad(){const r=await gApi('GET','admin/export');if(!r.ok){EXP.msg=r.err||'목록을 불러오지 못했습니다.';return;}EXP.L=r.tables;EXP.pay=r.pay;}
async function acExpTbl(t,prog){let after=0,all=[];for(let k=0;k<2000;k++){const r=await gApi('GET','admin/export?t='+encodeURIComponent(t)+'&after='+after);if(!r.ok)throw new Error(`${t}: ${r.err||'받지 못했습니다'}`);all=all.concat(r.rows||[]);if(prog)prog(all.length);if(!r.more)break;after=r.next;}return all;}
function acExpSave(name,text,type){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=dlNm(name);document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}catch(e){noticeMsg('파일을 생성하지 못했습니다: '+(e.message||e),1);}}
async function acExpDraw(){const el=$('acMain');if(!el)return;$('acTtl').textContent='권한 관리 — 회사 자료 내보내기';$('acBar').innerHTML='';
  if(!EXP.L&&!EXP.busy){EXP.busy=1;el.innerHTML='<p class="msg">불러오는 중…</p>';await acExpLoad();EXP.busy=0;}
  if(!EXP.L){el.innerHTML=`<p class="msg ngc">${esc(EXP.msg||'목록을 불러오지 못했습니다.')}</p>`;return;}
  const tot=EXP.L.reduce((a,x)=>a+(x.no?0:x.n),0);
  el.innerHTML=`<p class="msg">이 회사 서버(Garrula · 그룹웨어 · 인사 · 급여 · 계약 등)의 자료를 한 파일(JSON)로 다운로드합니다 — 다른 시스템으로 옮기거나 별도로 보관할 때 사용합니다. 다운로드한 내역은 업무 감사 기록에 남습니다.</p>
  <p class="msg">제외 항목: 비밀번호 값 · 로그인 · 알림 기기 · 로그인 실패 기록 · 첨부 파일 본문(목록은 포함) · <b>DM과 비공개 채널 글</b>(사생활). ${EXP.pay?'':'급여 · 퍼듐 자료는 급여 전사 조회 권한이 없어 제외됩니다. '}Liberaura 화면 자료(바차트 · 예약 입력 등 이 기기 자료)는 「설정 → 자료」의 백업으로 따로 받습니다.</p>
  <div class="sfr"><button class="btn pri" data-exp="all"${EXP.busy?' disabled':''}>전체 다운로드(JSON, ${tot.toLocaleString()}행)</button>${EXP.msg?`<span class="msg">${esc(EXP.msg)}</span>`:''}</div>
  <div class="stw"><table class="stbl"><thead><tr><th>표</th><th>내용</th><th>행 수</th><th></th></tr></thead><tbody>${EXP.L.map(x=>`<tr><td class="nm mono" data-l="표">${esc(x.t)}</td><td class="nm" data-l="내용">${esc(EXPNM[x.t]||'')}</td><td data-l="줄 수">${x.no?'<span class="msg">권한 없음</span>':x.n.toLocaleString()}</td><td>${x.no||!x.n?'':`<button class="btn sm" data-exp="csv" data-t="${esc(x.t)}">CSV</button>`}</td></tr>`).join('')}</tbody></table></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-exp]');if(!b||!$('pAcl')||$('pAcl').hidden||EXP.busy)return;const k=b.dataset.exp;
  if(k==='csv'){const t=b.dataset.t;EXP.busy=1;b.disabled=true;try{const R=await acExpTbl(t);const H=[...new Set(R.flatMap(r=>Object.keys(r)))];admCSV(`${t}_${today()}.csv`,H,R.map(r=>H.map(h=>r[h]==null?'':r[h])),true);}catch(er){noticeMsg(er.message||String(er),1);}finally{EXP.busy=0;b.disabled=false;}return;}
  if(k==='all'){EXP.busy=1;const L=EXP.L.filter(x=>!x.no),out={},st=$('acMain').querySelector('.sfr .msg')||document.createElement('span');st.className='msg';b.after(st);b.disabled=true;
    try{st.textContent='표 목록을 다시 확인하는 중…';await acExpLoad();const L=EXP.L.filter(x=>!x.no);   /* W540-17 받기 시작 때 표 · 건수를 다시 조회하고 빈 표도 실제로 받아 봄 */
      for(let i=0;i<L.length;i++){const x=L[i];st.textContent=i18nMsgL(`받는 중 ${i+1}/${L.length} — ${x.t}`);out[x.t]=await acExpTbl(x.t,n=>{st.textContent=i18nMsgL(`받는 중 ${i+1}/${L.length} — ${x.t} ${n.toLocaleString()}행`);});}
      const me=(GS.me||{}),doc={meta:{app:'Liberaura Works',build:window.SD_BUILD||'',at:new Date().toISOString(),by:me.lid||me.nm||'',note:'비밀번호 값 · 로그인 · 알림 기기 · 첨부 파일 본문 · DM · 비공개 채널 글 제외'+(EXP.pay?'':' · 급여 · 퍼듐 제외'),tables:Object.fromEntries(Object.entries(out).map(([t,r])=>[t,r.length]))},tables:out};
      acExpSave(`Liberaura_회사자료_${today()}.json`,JSON.stringify(doc),'application/json');EXP.msg=`다운로드했습니다 — 표 ${L.length}개.`;}
    catch(er){EXP.msg='다운로드하지 못했습니다: '+(er.message||er);}finally{EXP.busy=0;acExpDraw();}}});
/* ── 3.90.1 E8-⑤ 계획 정지 · 장애 공지 — 관리자가 올리면 모든 사람 화면 맨 위(로그인 화면 포함)에 띠로 보임. 끝 시각이 지나면 자동으로 내려감 ── */
const SNK={plan:['계획 정지','#b45309','#fffbeb','#fcd34d'],down:['장애','#b91c1c','#fef2f2','#fca5a5'],done:['복구 완료','#047857','#ecfdf5','#6ee7b7'],info:['안내','#1d4ed8','#eff6ff','#93c5fd']};
const snT=v=>{if(!v)return '';const d=new Date(v);return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
let SYS_NTC_T=0;
function sysNtcShow(n){let el=$('sysNtc');clearTimeout(SYS_NTC_T);if(!n||!n.ttl){if(el)el.remove();return;}if(n.to){const ms=(typeof n.to==='number'?n.to:Date.parse(n.to))-Date.now();if(ms<=0){if(el)el.remove();return;}if(ms<864e5)SYS_NTC_T=setTimeout(()=>{const e2=$('sysNtc');if(e2)e2.remove();},ms+500);}   /* W540-24 종료 시각에 화면에서도 바로 내림 */let hid='';try{hid=sessionStorage.getItem('sdNtcX')||'';}catch(_){}if(hid===n.id){if(el)el.remove();return;}
  const k=SNK[n.kind]||SNK.info;if(!el){el=document.createElement('div');el.id='sysNtc';el.setAttribute('role','status');document.body.insertBefore(el,document.body.firstChild);}
  el.style.cssText=`background:${k[2]};border-bottom:1px solid ${k[3]};color:#1e293b`;const per=n.from||n.to?` <span class="snp">${n.from?snT(n.from):''} ~ ${n.to?snT(n.to):''}</span>`:'';
  el.innerHTML=`<b class="snk" style="background:${k[1]}">${k[0]}</b><span class="snt"><b>${esc(n.ttl)}</b>${per}${n.body?` <span class="snb">${esc(n.body)}</span>`:''}</span><button class="snx" aria-label="이 공지 닫기" title="닫기(이 창에서만)">✕</button>`;
  el.querySelector('.snx').onclick=()=>{try{sessionStorage.setItem('sdNtcX',n.id);}catch(_){}el.remove();};}
setInterval(()=>{try{if(typeof gSrv==='function'&&gSrv())gApi('GET','cfg').then(r=>{if(r&&r.ok)sysNtcShow(r.ntc);}).catch(()=>{});}catch(_){}},300e3);   // 5분마다 다시 확인
const NTC={c:null,busy:0,msg:'',f:{kind:'plan',ttl:'',body:'',from:'',to:''}};
const dtl=v=>{if(!v)return '';const d=new Date(v);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;};
async function acNtcDraw(){const el=$('acMain');if(!el)return;$('acTtl').textContent='권한 관리 — 계획 정지 · 장애 공지';$('acBar').innerHTML='';
  if(NTC.c===null&&!NTC.busy){NTC.busy=1;const r=await gApi('GET','admin/sysntc');NTC.busy=0;NTC.c=r.ok?(r.ntc||false):false;}
  const c=NTC.c,F=NTC.f,live=c&&(!c.to||c.to>Date.now());
  el.innerHTML=`<p class="msg">시스템 점검(계획 정지) · 장애 · 복구 소식을 모든 직원의 화면 맨 위에 띠로 표시합니다. 로그인 화면에도 보이고, 종료 시각이 지나면 자동으로 게시가 종료됩니다. 직원마다 「✕」로 그 창에서만 닫을 수 있습니다. 게시하고 종료한 기록은 업무 감사 기록에 남습니다.</p>
  ${live?`<div class="scard"><h4>지금 게시 중</h4><p><b class="snk" style="background:${(SNK[c.kind]||SNK.info)[1]}">${(SNK[c.kind]||SNK.info)[0]}</b> <b>${esc(c.ttl)}</b> ${c.from||c.to?`<span class="msg">${snT(c.from)} ~ ${snT(c.to)}</span>`:''}</p>${c.body?`<p class="msg">${esc(c.body)}</p>`:''}<button class="btn" data-ntc="off">게시 종료</button></div>`:'<p class="msg">지금 게시 중인 공지가 없습니다.</p>'}
  <div class="scard"><h4>새 공지 등록${live?' (현재 공지 대체)':''}</h4>
   <div class="sfr"><span class="lb">종류</span>${Object.entries(SNK).map(([k,v])=>`<button class="sch${F.kind===k?' on':''}" data-ntc="k" data-v="${k}">${v[0]}</button>`).join('')}</div>
   <div class="sfr"><span class="lb">제목</span><input id="ntT" class="sisq" style="flex:1;max-width:520px" maxlength="80" placeholder="예: 12/20(토) 02:00 ~ 04:00 시스템 점검" value="${esc(F.ttl)}"></div>
   <div class="sfr"><span class="lb">내용</span><input id="ntB" class="sisq" style="flex:1;max-width:720px" maxlength="400" placeholder="예: 점검 중에는 Garrula · 결재 · 근태 입력을 사용할 수 없습니다." value="${esc(F.body)}"></div>
   <div class="sfr"><span class="lb">기간</span><input type="datetime-local" id="ntF" value="${esc(F.from)}"> ~ <input type="datetime-local" id="ntE" value="${esc(F.to)}"><span class="msg">종료 시각을 비우면 직접 종료할 때까지 표시됩니다.</span></div>
   <div class="sfr"><button class="btn pri" data-ntc="post">공지 등록</button>${NTC.msg?`<span class="msg">${esc(NTC.msg)}</span>`:''}</div></div>`;}
document.addEventListener('input',e=>{const t=e.target;if(!t.id||!/^nt[TBFE]$/.test(t.id))return;const F=NTC.f;({ntT:()=>F.ttl=t.value,ntB:()=>F.body=t.value,ntF:()=>F.from=t.value,ntE:()=>F.to=t.value})[t.id]();});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ntc]');if(!b||!$('pAcl')||$('pAcl').hidden)return;const k=b.dataset.ntc,F=NTC.f;NTC.msg='';
  if(k==='k'){F.kind=b.dataset.v;return acNtcDraw();}
  if(k==='off'){if(!await ask('현재 공지의 게시를 종료하시겠습니까?'))return;const r=await gApi('POST','admin/sysntc',{off:1});NTC.c=r.ok?false:NTC.c;NTC.msg=r.ok?'공지의 게시를 종료했습니다.':(r.err||'게시를 종료하지 못했습니다.');sysNtcShow(null);return acNtcDraw();}
  if(k==='post'){const ms=v=>v?new Date(v).getTime():0,r=await gApi('POST','admin/sysntc',{kind:F.kind,ttl:F.ttl,body:F.body,from:ms(F.from),to:ms(F.to)});if(r.ok){NTC.c=r.ntc;NTC.msg='등록했습니다. 다른 직원의 화면에는 5분 안에 보입니다.';try{sessionStorage.removeItem('sdNtcX');}catch(_){}sysNtcShow(r.ntc);}else NTC.msg=r.err||'올리지 못했습니다.';return acNtcDraw();}});
