/* ══════════ 3.46.1 결재선 지정 창(결재창 방식) ══════════
   왼쪽: 조직도 나무(대표 → 본부 → 부서 → 사람, 접고 펴기 · 이름 검색) — 사람마다 [결재] [합의] [참조] 단추.
   오른쪽: 지정한 결재선(순서 ▲▼ · 유형 바꾸기 · 빼기). 참조는 한 단계로 묶어 맨 뒤. 확인하면 기안 화면의 결재선이 「직접 지정」으로 바뀜.
   최종 검사(조회 전용 · 중복 · 인원 등)는 상신할 때 서버가 함 */
const AL={rows:[],q:'',open:new Set(),onOk:null};
function alFlat(L){const o=[];(L||[]).forEach(s=>(s.uids||[]).forEach(id=>o.push({kind:s.kind,uid:id})));return o;}
function alSteps(rows){const main=rows.filter(r=>r.kind!=='ref').map(r=>({kind:r.kind,rule:'all',uids:[r.uid]})),ref=rows.filter(r=>r.kind==='ref').map(r=>r.uid);const out=main.slice();for(let i=0;i<ref.length;i+=10)out.push({kind:'ref',rule:'all',uids:ref.slice(i,i+10)});return out;}
function alPer(u){const me=(GS.me||{}).id,inL=AL.rows.find(r=>r.uid===u.id),dis=u.id===me;
  return `<div class="alp${inL?' on':''}">${gwAv(u.id,'sm')}<span class="alpt"><b>${esc(u.nm)}</b><small>${esc(u.ttl||'')}${u.role==='V'?' · 조회 전용':''}</small></span>
    <span class="alpb">${dis?'<small class="msg">기안자</small>':['apv','agr','ref'].map(k=>`<button type="button" class="wkpick sm" data-al="add" data-k="${k}" data-id="${esc(u.id)}" aria-pressed="${!!inL&&inL.kind===k}" ${u.role==='V'&&k!=='ref'?'disabled':''}>${APKIND[k]}</button>`).join('')}</span></div>`;}
function alTree(){const M=ogModel(),q=AL.q.trim().toLowerCase();
  if(q){const P=ogPeople().filter(u=>[u.nm,u.dept||'',u.ttl||''].join(' ').toLowerCase().includes(q)).slice(0,60);return P.length?`<div class="algrp">${P.map(u=>`<div class="alpd"><small>${esc(u.dept||'')}</small>${alPer(u)}</div>`).join('')}</div>`:`<p class="msg">검색 결과가 없습니다.</p>`;}
  const team=t=>{const all=[t.head,...t.parts.flatMap(p=>[p.lead,...p.mem]),...t.loose].filter(Boolean),o=AL.open.has('t:'+t.nm);
    return `<div class="alnode"><button type="button" class="altg" data-al="tog" data-id="t:${esc(t.nm)}" aria-expanded="${o}">${gwIc('down')}<span>${esc(t.nm)}</span><small>${all.length}</small></button>${o?`<div class="alkids">${all.map(alPer).join('')}</div>`:''}</div>`;};
  const unit=(id,nm,head,staff,teams)=>{const o=AL.open.has(id);return `<div class="alnode hq"><button type="button" class="altg" data-al="tog" data-id="${esc(id)}" aria-expanded="${o}">${gwIc('down')}<b>${esc(nm)}</b></button>${o?`<div class="alkids">${[head,...staff].filter(Boolean).map(alPer).join('')}${teams.map(team).join('')}</div>`:''}</div>`;};
  return (M.ceo?unit('c:'+M.ceo.nm,M.ceo.nm,M.ceo.head,M.ceo.staff,M.ceo.teams):'')+M.hqs.map(h=>unit('h:'+h.nm,h.nm,h.head,h.staff,h.teams)).join('')+(M.none.length?unit('x:none',tx('og.unassigned'),null,M.none,[]):'');}
function alLine(){const R=AL.rows;if(!R.length)return '<p class="msg">왼쪽 조직도에서 사람을 선택해 [결재] · [합의] · [참조]를 누르십시오.</p>';let n=0;
  return `<ol class="alline">${R.map((r,i)=>{const u=apvU(r.uid)||{};if(r.kind!=='ref')n++;return `<li class="k-${r.kind}"><b class="aln">${r.kind==='ref'?'참조':n}</b>${gwAv(r.uid,'sm')}<span class="alpt"><b>${esc(u.nm||'')}</b><small>${esc(u.dept||'')} ${esc(u.ttl||'')}</small></span>
    <span class="wkchips">${['apv','agr','ref'].map(k=>`<button type="button" class="wkpick sm" data-al="kind" data-i="${i}" data-k="${k}" aria-pressed="${r.kind===k}"${u.role==='V'&&k!=='ref'?' disabled title="조회 전용 사용자는 참조만 지정할 수 있습니다"':''}>${APKIND[k]}</button>`).join('')}</span>
    <span class="alord"><button type="button" class="btn sm" data-al="up" data-i="${i}" ${i?'':'disabled'} aria-label="위로">▲</button><button type="button" class="btn sm" data-al="dn" data-i="${i}" ${i<R.length-1?'':'disabled'} aria-label="아래로">▼</button><button type="button" class="ctx" data-al="del" data-i="${i}" aria-label="빼기">×</button></span></li>`;}).join('')}</ol>`;}
function alDraw(){const t=$('alTree'),l=$('alLine');if(t)t.innerHTML=alTree();if(l)l.innerHTML=alLine();const m=$('alM');if(m)m.textContent='';}
function alSort(){const main=AL.rows.filter(r=>r.kind!=='ref'),ref=AL.rows.filter(r=>r.kind==='ref');AL.rows=main.concat(ref);}
function apvLineDlg(L,onOk){AL.rows=alFlat(L);AL.q='';AL.onOk=onOk;const me=(GS.me||{}).id,M=ogModel();AL.open=new Set();
  const myHq=M.hqs.find(h=>h.teams.some(t=>(t.head&&t.head.id===me)||t.parts.some(p=>(p.lead&&p.lead.id===me)||p.mem.some(u=>u.id===me))||t.loose.some(u=>u.id===me)));if(myHq){AL.open.add('h:'+myHq.nm);myHq.teams.forEach(t=>{if(ogPeople().some(u=>u.id===me&&u.dept===t.nm))AL.open.add('t:'+t.nm);});}
  msgDlg('결재선 지정',`<div class="aldlg" data-keep="1"><div class="alcols"><section class="alleft"><input class="gwq" id="alQ" type="search" placeholder="이름 · 부서 · 직책 검색" aria-label="이름 · 부서 · 직책 검색"><div class="altree" id="alTree"></div></section>
    <section class="alright"><h4>결재선 <small class="msg">결재 · 합의는 위에서부터 차례로 진행, 참조는 완료 후 열람</small></h4><div id="alLine"></div></section></div>
    <p class="msg apwarn" id="alM" role="status"></p><div class="ctdlgb"><button type="button" class="btn" data-al="x">취소</button><button type="button" class="btn pri" data-al="ok">적용</button></div></div>`,el=>{alDraw();
    el.querySelector('#alQ').addEventListener('input',e=>{AL.q=e.target.value;$('alTree').innerHTML=alTree();});
    el.querySelector('.aldlg').addEventListener('click',e=>{const b=e.target.closest('[data-al]');if(!b)return;const k=b.dataset.al,i=+b.dataset.i,R=AL.rows;
      if(k==='tog'){const id=b.dataset.id;if(AL.open.has(id))AL.open.delete(id);else AL.open.add(id);$('alTree').innerHTML=alTree();return;}
      if(k==='add'){const id=b.dataset.id,x=R.find(r=>r.uid===id);if(x){if(x.kind===b.dataset.k)AL.rows=R.filter(r=>r!==x);else x.kind=b.dataset.k;}else{if(R.length>=20){$('alM').textContent='결재선은 20명까지 지정할 수 있습니다.';return;}R.push({kind:b.dataset.k,uid:id});}alSort();alDraw();return;}
      if(k==='kind'){if(b.dataset.k!=='ref'&&(apvU(R[i].uid)||{}).role==='V')return;R[i].kind=b.dataset.k;alSort();alDraw();return;}
      if(k==='up'&&i>0){[R[i-1],R[i]]=[R[i],R[i-1]];alSort();alDraw();return;}if(k==='dn'&&i<R.length-1){[R[i+1],R[i]]=[R[i],R[i+1]];alSort();alDraw();return;}
      if(k==='del'){R.splice(i,1);alDraw();return;}
      if(k==='x'){msgDlgX();return;}
      if(k==='ok'){if(!R.some(r=>r.kind==='apv')){$('alM').textContent='결재 단계가 하나 이상 있어야 합니다.';return;}const S=alSteps(R);msgDlgX();if(AL.onOk)AL.onOk(S);}});});}
