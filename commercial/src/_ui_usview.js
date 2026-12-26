/* ── 3.130.0 사용자 · 권한: 등록된 사용자 검색 · 사람별 상세(계정 · 화면 권한 · 시스템 권한과 그 근거) · 그 자리에서 개인 권한 바꾸기 ──
   실제 권한 = 서버 권한 규칙(aclOf)과 같은 계산: 기본값(본인) · 부서장(자기 부서, 본부장은 본부 전체) · 전사원 · 본부 · 부서 · 개인 줄 가운데 가장 넓은 것. 메이커는 모든 시스템 · 전사.
   바꾸기는 기존 권한 API(POST acl · acl/:id/del) — 급여는 급여 담당 책임자 승인 요청으로 들어감. 조회 전용 계정에는 줄 수 없음(서버가 거절) */
let USQ='',USV=null;
const usvHq=dept=>{try{return typeof orgHqOf==='function'?orgHqOf(dept||''):'';}catch(e){return '';}};
const usvW=s=>['self','dept','hq','all','list'].indexOf(s==='list'?'dept':s);
function usvEff(x,rows,sys){const S=[];if(x.mk)return {top:{lvl:4,scope:'all'},src:[{lvl:4,scope:'all',why:'메이커(모든 권한)'}],mine:null};
  if(AC_SELF.includes(sys))S.push({lvl:1,scope:'self',why:'기본값(모든 직원)'});
  const mine=rows.find(r=>r.sys===sys&&r.wk==='u'&&r.who===x.id)||null;
  if(x.role!=='V'){const hq=usvHq(x.dept);rows.filter(r=>r.sys===sys&&(r.wk==='a'||(r.wk==='u'&&r.who===x.id)||(r.wk==='d'&&r.who&&r.who===x.dept)||(r.wk==='h'&&r.who&&r.who===hq))).forEach(r=>S.push({lvl:r.lvl,scope:r.scope,depts:r.depts,why:r.wk==='a'?'전사원 기본':r.wk==='h'?`본부(${r.who})`:r.wk==='d'?`부서(${r.who})`:'개인 지정'}));
    if(AC_HEAD.includes(sys)){const D=(GS.depts||[]).filter(d=>!d.del&&d.head===x.id);if(D.length)S.push({lvl:2,scope:'list',depts:D.map(d=>d.nm),why:`부서장(${D.map(d=>d.nm).join(' · ')})`});}}
  const top=S.reduce((o,g)=>g.lvl>o.lvl||(g.lvl===o.lvl&&usvW(g.scope)>usvW(o.scope))?g:o,{lvl:0,scope:''});return {top,src:S,mine};}
const usvLv=g=>!g||!g.lvl?'<span class="msg">없음</span>':`<b>${AC_LV[g.lvl]}</b>${g.lvl>1?` · ${AC_SC[g.scope]||g.scope}${g.scope==='list'&&g.depts&&g.depts.length?`(${esc(g.depts.slice(0,3).join(', '))}${g.depts.length>3?' 외':''})`:''}`:''}`;
async function usView(id){const x=(US.rows||[]).find(y=>y.id===id);if(!x)return;const r=await gApi('GET','acl');if(!r.ok){noticeMsg(r.err||'권한 표를 불러오지 못했습니다.',1);return;}USV={id,rows:r.rows||[],req:r.req||[],ed:{}};usvDraw();}
function usvDraw(){const x=(US.rows||[]).find(y=>y.id===(USV&&USV.id));if(!x)return;const R=USV.rows,d=new Date(x.u||0),hq=usvHq(x.dept),pg=x.role==='A'||x.pg==null?'전체 화면':(x.pg.split(',').filter(k=>PGN[k]&&!PGDER[k]).map(k=>PGN[k]).join(', ')||'없음');
  const aud=(US.aud||[]).filter(a=>(x.lid&&String(a.tgt||'').includes(x.lid))||String(a.tgt||'').includes(x.nm)||a.nm===x.nm).slice(0,5);
  const can=!x.mk&&x.role!=='V'&&!x.bot,row=sys=>{const E=usvEff(x,R,sys),e=USV.ed[sys]||{lvl:E.mine?E.mine.lvl:0,scope:E.mine?E.mine.scope:'dept'},wait=USV.req.find(q=>q.sys===sys&&q.wk==='u'&&q.who===x.id);
    return `<tr><td class="nm">${AC_NM[sys]}</td><td>${usvLv(E.top)}</td><td class="usvsrc">${E.src.length?E.src.map(g=>`<span>${esc(g.why)}: ${AC_LV[g.lvl]}${g.lvl>1?' · '+(AC_SC[g.scope]||g.scope):''}</span>`).join(''):'<span class="msg">근거 없음</span>'}${wait?`<span class="stw">승인 대기: ${AC_LV[wait.lvl]}</span>`:''}</td>
      <td>${can?`<div class="usved"><span class="wkchips">${[0,1,2,3,4].map(l=>`<button type="button" class="wkpick sm" data-usvl="${sys}" data-v="${l}" aria-pressed="${e.lvl===l}">${AC_LV[l]}</button>`).join('')}</span>${e.lvl>=2?`<span class="wkchips">${['dept','hq','all'].map(s=>`<button type="button" class="wkpick sm" data-usvs="${sys}" data-v="${s}" aria-pressed="${e.scope===s}">${AC_SC[s]}</button>`).join('')}</span>`:''}${USV.ed[sys]?`<button class="btn sm pri" data-usvgo="${sys}">저장</button>`:''}</div>`:'<span class="msg">변경할 수 없음</span>'}</td></tr>`;};
  msgDlg(`사용자 상세 — ${x.nm}`,`<div class="usv"><table class="mytbl usvacc"><tbody>
    <tr><th>ID</th><td class="mono">${esc(x.lid||'ID 미발급')}</td><th>이름</th><td>${esc(x.nm)}${x.mk?' <small class="msg">메이커</small>':''}</td></tr>
    <tr><th>부서</th><td>${esc(x.dept||'–')}${hq&&hq!==x.dept?` <small class="msg">${esc(hq)}</small>`:''}</td><th>계정 권한</th><td>${ROLE[x.role]||esc(x.role)}</td></tr>
    <tr><th>상태</th><td>${x.inv?'ID 미발급':x.sx?tL('회사 계정만','Company account only'):x.must_change?'임시 비밀번호':'사용 중'}${x.tf?' · 2단계 인증':''}</td><th>수정 일시</th><td class="mono">${x.u?`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`:'–'}</td></tr>
    <tr><th>담당 공항</th><td>${x.role==='E'?esc(x.stn||'전체'):'전체'}</td><th>매출</th><td>${x.role==='A'||x.rev?'보기 · 입력':'–'}</td></tr>
    <tr><th>사용 화면</th><td colspan="3">${esc(pg)}</td></tr></tbody></table>
   <h4>시스템 권한 <small class="msg">실제 권한은 아래 근거 가운데 가장 넓은 것 · 「개인 권한」만 여기서 변경합니다(부서 · 본부 · 전사원 줄은 기준 정보 → 권한 관리)</small></h4>
   ${x.mk?'<p class="msg">메이커 계정은 모든 시스템 · 모든 범위 권한이 있습니다.</p>':x.role==='V'?'<p class="msg">조회 전용 계정은 기본값(내 것 보기)까지만 사용할 수 있고 권한을 추가할 수 없습니다.</p>':x.role==='A'?'<p class="msg">관리자 계정이라도 시스템 권한은 따로 주어야 보입니다(권한을 줄 수만 있음).</p>':''}
   <div class="hstw"><table class="mytbl usvacl" id="usvAcl"><thead><tr><th>시스템</th><th>실제 권한</th><th>근거</th><th>개인 권한 바꾸기</th></tr></thead><tbody>${AC_SYS.map(row).join('')}</tbody></table></div>
   <p class="msg" id="usvMsg">급여 권한은 바로 부여되지 않고 급여 담당 책임자의 승인을 받아야 적용됩니다(요청한 사람은 승인할 수 없음).</p>
   ${aud.length?`<h4>최근 보안 기록</h4><ul class="usvaud">${aud.map(a=>{const t=new Date(a.t);return `<li><span class="mono">${pad(t.getMonth()+1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}</span> ${esc(US_ACT[a.act]||a.act)}${a.nm?` · ${esc(a.nm)}`:''}</li>`;}).join('')}</ul>`:''}
   <div class="mgdf"><button class="btn" data-usvx="1">닫기</button><button class="btn" data-usvedit="${esc(x.id)}">계정 정보 수정</button></div></div>`);}
document.addEventListener('click',async e=>{const b=e.target.closest('#mgDc [data-usvl],#mgDc [data-usvs],#mgDc [data-usvgo],#mgDc [data-usvx],#mgDc [data-usvedit],[data-usview]');if(!b)return;
  if(b.dataset.usview)return usView(b.dataset.usview);if(!USV)return;
  if(b.dataset.usvx)return msgDlgX();
  if(b.dataset.usvedit){msgDlgX();const s=document.querySelector(`#usTbl [data-se="${CSS.escape(b.dataset.usvedit)}"]`);if(s){s.click();const f=$('usNm');if(f){f.scrollIntoView({block:'center'});f.focus();}}return;}
  const x=(US.rows||[]).find(y=>y.id===USV.id);if(!x)return;
  if(b.dataset.usvl){const sys=b.dataset.usvl,E=usvEff(x,USV.rows,sys),cur=USV.ed[sys]||{lvl:E.mine?E.mine.lvl:0,scope:E.mine?E.mine.scope:'dept'};USV.ed[sys]={lvl:+b.dataset.v,scope:+b.dataset.v===1?'self':(cur.scope==='self'?'dept':cur.scope)};return usvDraw();}
  if(b.dataset.usvs){const sys=b.dataset.usvs,c=USV.ed[sys]||{lvl:2};USV.ed[sys]={lvl:c.lvl,scope:b.dataset.v};return usvDraw();}
  if(b.dataset.usvgo){const sys=b.dataset.usvgo,ed=USV.ed[sys],E=usvEff(x,USV.rows,sys),m=$('usvMsg');if(!ed)return;b.disabled=true;let r;
    if(!ed.lvl){if(!E.mine){delete USV.ed[sys];return usvDraw();}if(!await ask(`「${x.nm}」의 ${AC_NM[sys]} 개인 권한(${AC_LV[E.mine.lvl]})을 삭제하시겠습니까? 부서 · 본부 · 전사원 줄의 권한은 그대로 남습니다.`)){b.disabled=false;return;}r=await gApi('POST',`acl/${gE(E.mine.id)}/del`,{});}
    else r=await gApi('POST','acl',{sys,lvl:ed.lvl,wk:'u',who:x.id,scope:ed.lvl===1?'self':ed.scope,depts:[]});
    if(!r.ok){b.disabled=false;if(m)m.innerHTML=`<span class="ngc">${esc(r.err||'저장하지 못했습니다.')}</span>`;return;}
    const g=await gApi('GET','acl');if(g.ok){USV.rows=g.rows||[];USV.req=g.req||[];}delete USV.ed[sys];usvDraw();const m2=$('usvMsg');if(m2)m2.innerHTML=r.wait?`${AC_NM[sys]} 권한 요청을 올렸습니다 — 급여 담당 책임자가 승인하면 적용됩니다.`:`${tL(`${AC_NM[sys]} 개인 권한을 ${ed.lvl?`「${AC_LV[ed.lvl]}${ed.lvl>1?' · '+AC_SC[ed.scope]:''}」로 저장했`:'뺐'}습니다. 다음 동기화부터 그 사람 화면에 반영됩니다.`,`${i18nMsgL(AC_NM[sys])} individual permission ${ed.lvl?`saved as "${i18nMsgL(AC_LV[ed.lvl])}${ed.lvl>1?' · '+i18nMsgL(AC_SC[ed.scope]):''}"`:'removed'}. It applies to their screen from the next sync.`)}`;}
});
document.addEventListener('input',e=>{if(e.target.id!=='usQ')return;USQ=e.target.value;const p=e.target.selectionStart;renderUsers();const q=$('usQ');if(q){q.focus();try{q.setSelectionRange(p,p);}catch(_){}}});
