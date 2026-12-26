/* ══════════ 운항 · 승무원 스케줄 — 팀 스케줄(3.134.0) · 서버 crew/team ══════════
   부서장 · 본부장 · 범위 담당은 자기 팀원의 확정 근무만(작성 중 근무 · 다른 팀은 안 보임). 전사 담당은 부서를 선택해 봄.
   이름을 누르면 그 사람의 개인 스케줄(승무원 본인이 보는 형식)을 창으로 보여 줌 */
const CW_TK={flt:'비행',dh:'편승',gnd:'지상',trn:'교육',asb:'공항 대기',hsb:'자택 대기',lv:'휴가'};
async function cwTmLoad(k){const q=`crew/team?page=${CW.tmPage||0}&from=${CW.d0}&to=${CW.d0+CW.days*cwDy}${CW.tmD!=null?'&dept='+encodeURIComponent(CW.tmD):''}`,r=await gApi('GET',q);if(k!==CW.seq)return;CW.tm=null;CW.err=null;
  if(!r.ok){CW.err=r.err;return;}
  if(r.ok&&r.pick&&CW.tmD==null&&r.depts.length){CW.tmPage=0;CW.tmD=r.depts[0].nm;return cwTmLoad(k);}
  let after=r.next;
  while(after){
    const m=await gApi('GET',q+'&after='+encodeURIComponent(after));if(k!==CW.seq)return;
    if(!m.ok||m.next===after||JSON.stringify(m.people)!==JSON.stringify(r.people)){
      CW.err=m.err||'명단이 변경되었습니다. 다시 조회해 주세요.';return;}
    r.rows.push(...m.rows);after=m.next;
  }
  CW.tmPage=r.page||0;CW.tm=r;}
const cwTmCell=r=>{const lg=r.legs||[],st=lg.length?[lg[0][0],...lg.map(l=>l[1])]:[],rt=st.length>4?`${st[0]}→…→${st[st.length-1]}`:st.join('→');return r.kind==='lv'?'휴가':r.kind==='flt'?`${r.code||'비행'}${rt?' '+rt:''}`:r.kind==='dh'?`편승${rt?' '+rt:''}`:(CW_TK[r.kind]||r.kind);};
function cwTm(el){$('cwTtl').textContent='팀 스케줄';const T=CW.tm;if(!T){el.innerHTML=`<div class="gwempty"><p>${esc(CW.err||'팀 스케줄을 볼 수 있는 권한이 없습니다(부서장 · 스케줄 조회 권한 필요).')}</p></div>`;return;}
  const days=[];for(let i=0;i<CW.days;i++)days.push(CW.d0+i*cwDy);const by=new Map();T.rows.forEach(r=>{(by.get(r.uid)||by.set(r.uid,[]).get(r.uid)).push(r);});
  const n=k=>T.rows.filter(r=>r.kind===k).length,chip=(v,l,c)=>`<button type="button" class="wkpick sm" data-cwtm="${esc(v)}" aria-pressed="${c}">${esc(l)}</button>`;
  const D=T.depts||[],dsel=D.length>1||T.all?`<div class="wkchips cwtmd">${T.pick?'':chip('*','전체',CW.tmD==null)}${D.map(d=>chip(d.nm,`${d.nm||'미지정'} ${d.n}`,CW.tmD===d.nm)).join('')}</div>`:'';
  const cell=(uid,d)=>{const L=(by.get(uid)||[]).filter(r=>r.s<d+cwDy&&r.e>d);return L.length?L.map(r=>`<span class="cwtc k-${esc(r.kind)}" title="${esc(cwTmCell(r))} ${cwHm(r.s)}–${cwHm(r.e)}">${esc(cwTmCell(r)).replace(/→/g,'→<wbr>')}${r.kind!=='lv'&&r.s>=d?`<small>${cwHm(r.s)}</small>`:''}</span>`).join(''):'<span class="cwtoff">—</span>';};
  el.innerHTML=`${cwRange()}${dsel}
    ${T.pages>1&&T.people.length?`<div class="wkchips"><button class="btn sm" data-cwpage="-1" ${T.page?'':'disabled'}>이전</button>${T.page+1}/${T.pages}쪽 <button class="btn sm" data-cwpage="1" ${T.page+1<T.pages?'':'disabled'}>다음</button>이 쪽 기준</div>`:''}
    <p class="hdcon">${T.people.length}명 · 비행 ${n('flt')} · 대기 ${n('asb')+n('hsb')} · 교육 ${n('trn')} · 휴가 ${n('lv')} <small class="msg">확정된 근무만 표시됩니다. 작성 중인 근무와 다른 팀은 표시되지 않습니다.</small></p>
    ${T.pick&&!T.people.length?'<p class="msg">인원이 많아 부서를 선택해야 합니다.</p>':''}
    <div class="cwtmw"><table class="mytbl cwtm" id="cwTmT"><thead><tr><th>승무원</th>${days.map(d=>`<th>${cwDay(d)}</th>`).join('')}</tr></thead><tbody>
    ${T.people.map(p=>`<tr><td><button type="button" class="lnk" data-noi18n data-cwtp="${esc(p.uid)}">${esc(p.nm)}</button><small class="msg">${esc([CW_POS[p.rank]||p.rank,p.base].filter(Boolean).join(' · '))}</small></td>${days.map(d=>`<td>${cell(p.uid,d)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${days.length+1}" class="msg">표시할 승무원이 없습니다.</td></tr>`}</tbody></table></div>`;}
function cwTmPerson(uid){const T=CW.tm;if(!T)return;const p=T.people.find(x=>x.uid===uid);if(!p)return;const L=T.rows.filter(r=>r.uid===uid).sort((a,b)=>a.s-b.s);
  msgDlg(`${p.nm} — 개인 스케줄`,`<div><p class="msg">${esc([p.dept,CW_POS[p.rank]||p.rank,p.base].filter(Boolean).join(' · '))} · ${cwDay(T.from)} ~ ${cwDay(T.to-cwDy)} · 확정 근무</p>
    ${L.length?`<table class="mytbl"><thead><tr><th>날짜</th><th>근무</th><th>시각</th><th>${tL('구간','Sector')}</th></tr></thead><tbody>${L.map(r=>`<tr><td>${cwDay(r.s)}</td><td>${esc(CW_TK[r.kind]||r.kind)}${r.code?' '+esc(r.code):''}${r.pos?` <small class="msg">${esc(CW_POS[r.pos]||r.pos)}</small>`:''}</td><td>${r.kind==='lv'?'—':`${cwHm(r.s)} – ${cwHm(r.e)}`}</td><td>${(r.legs||[]).map(l=>`${esc(l[5]||'')} ${esc(l[0])}→${esc(l[1])}${l[2]?' '+cwHm(l[2]):''}${l[4]?' (편승)':''}`).join('<br>')||'—'}</td></tr>`).join('')}</tbody></table>`:'<p class="msg">이 기간에 확정된 근무가 없습니다.</p>'}
    <div class="mgdf"><button class="btn" data-cwtx="1">닫기</button></div></div>`);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cwtm],[data-cwtp],[data-cwtx],[data-cwpage]');if(!b)return;const d=b.dataset;
  if(d.cwtx){msgDlgX();return;}if(d.cwtp){cwTmPerson(d.cwtp);return;}
  if(d.cwpage){CW.tmPage+=Number(d.cwpage);cwLoad();return;}
  if(d.cwtm!=null){CW.tmPage=0;CW.tmD=d.cwtm==='*'?null:d.cwtm;cwLoad();}});
