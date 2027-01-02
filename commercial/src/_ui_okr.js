/* ── 3.131.0 G2 목표(OKR) · 1:1 면담(서버 판 35) ──
   내 정보: 내 목표(기간별) · 핵심 결과 진행률 · 1:1 면담 목록 · 부서장에게 1:1 요청. 인사 관리: 「팀 목표 · 1:1」(볼 수 있는 사람의 목표 수 · 진행률 · 마지막/다음 1:1, 목표 보기 · 1:1 잡기).
   1:1 내용은 두 사람만, 면담자 메모는 면담자만(서버가 가림) */
const OKR={per:'',me:null,one:null,ed:null,team:null,tper:''};
const OKR_ST={on:'진행 중',done:'달성',drop:'중단'},ONE_ST={plan:'예정',done:'완료',cancel:'취소'};
function okrPers(){const n=new Date(),y=n.getFullYear(),h=n.getMonth()<6?1:2,nx=h===1?[`${y}-H2`,`${y}년 하반기`]:[`${y+1}-H1`,`${y+1}년 상반기`];return [[`${y}-H${h}`,`${y}년 ${h===1?'상반기':'하반기'}`],nx,[String(y),`${y}년 연간`],[String(y+1),`${y+1}년 연간`]];}
const okrBar=p=>`<span class="okbar"><i style="width:${Math.max(0,Math.min(100,p||0))}%"></i></span><b class="okpc">${p==null?'–':p+'%'}</b>`;
function okrHead(){const me=GS.me||{},D=GS.depts||[],d=D.find(x=>x.nm===me.dept&&!x.del);let h=d&&d.head;if(!h||h===me.id){const q=D.find(x=>x.nm===(d&&d.hq||me.hq)&&!x.del);h=q&&q.head;}return h&&h!==me.id?h:'';}
const okrNm=id=>{try{const p=gPeople().find(x=>x.id===id);return p?p.nm:'';}catch(e){return '';}};
/* 목표 카드 · 편집 */
function okrCards(L,can,uid){return (L.length?L.map(o=>`<div class="okcard st-${o.st}"><div class="okh"><b>${esc(o.obj)}</b><span class="gwpill ${o.st==='done'?'cw-ok':o.st==='drop'?'cw-cancel':'cw-un'} nw">${OKR_ST[o.st]}</span>${okrBar(o.prog)}${can?`<button class="btn sm" data-okr="ed" data-id="${esc(o.id)}" data-uid="${esc(uid)}">수정</button>`:''}</div>
   ${o.krs.length?`<ul class="okkr">${o.krs.map(k=>{const p=Math.round(Math.min(1,k.cur/k.tgt)*100);return `<li><span>${esc(k.t)}</span><small>${(+k.cur).toLocaleString()} / ${(+k.tgt).toLocaleString()}${k.unit?' '+esc(k.unit):''}</small>${okrBar(p)}</li>`;}).join('')}</ul>`:'<p class="msg">핵심 결과가 없습니다.</p>'}</div>`).join(''):'<p class="msg">이 기간에 등록한 목표가 없습니다.</p>');}
function okrEdHtml(E){const K=E.krs.concat(Array.from({length:Math.max(0,5-E.krs.length)},()=>({t:'',tgt:'',cur:'',unit:''}))).slice(0,5);
  return `<div class="oked" data-keep="1"><label class="fld fgrow"><span>목표 <i class="apreq">필수</i></span><input id="okObj" maxlength="200" value="${esc(E.obj||'')}" placeholder="예: 일본 노선 단체 판매를 키운다"></label>
   <h5>핵심 결과 <small class="msg">5개까지 · 진행률 = 현재 ÷ 목표의 평균(100% 넘으면 100%)</small></h5>
   <table class="mytbl okkt"><thead><tr><th>핵심 결과</th><th>현재</th><th>목표</th><th>단위</th></tr></thead><tbody>${K.map((k,i)=>`<tr><td><input data-okk="${i}" data-f="t" maxlength="200" value="${esc(k.t)}"></td><td><input data-okk="${i}" data-f="cur" inputmode="decimal" value="${esc(String(k.cur))}"></td><td><input data-okk="${i}" data-f="tgt" inputmode="decimal" value="${esc(String(k.tgt))}"></td><td><input data-okk="${i}" data-f="unit" maxlength="10" value="${esc(k.unit||'')}"></td></tr>`).join('')}</tbody></table>
   <div class="sfr"><span class="lb">상태</span><span class="wkchips">${Object.entries(OKR_ST).map(([k,t])=>`<button type="button" class="wkpick sm" data-okst="${k}" aria-pressed="${(E.st||'on')===k}">${t}</button>`).join('')}</span></div>
   <p class="msg" id="okMsg"></p><div class="mgdf">${E.id?'<button class="btn danger" data-okr="del">삭제</button>':''}<button class="btn" data-okr="x">취소</button><button class="btn pri" data-okr="save">저장</button></div></div>`;}
function okrEdOpen(E){OKR.ed=E;msgDlg(E.id?'목표 수정':'목표 추가',okrEdHtml(E));}
function okrEdRead(){const E=OKR.ed;if(!E)return null;const K=[];for(let i=0;i<5;i++){const g=f=>{const el=document.querySelector(`[data-okk="${i}"][data-f="${f}"]`);return el?el.value.trim():'';};const t=g('t');if(!t)continue;K.push({t,cur:Number(g('cur').replace(/,/g,'')),tgt:Number(g('tgt').replace(/,/g,'')),unit:g('unit')});}
  return {id:E.id||undefined,uid:E.uid,per:E.per,obj:($('okObj')||{}).value||'',krs:K,st:E.st||'on',u0:E.u};}
/* 1:1 편집 */
function oneEdOpen(r){OKR.one1=r;const me=(GS.me||{}).id,mgr=r.mgr===me||(!r.id&&!!r.emp),who=r.id?(r.mgr===me?r.empNm:r.mgrNm):okrNm(r.emp||r.mgr);
  msgDlg(r.id?`1:1 면담 — ${who}`:`1:1 면담 등록 — ${who}`,`<div class="oned" data-keep="1"><div class="sfr"><label class="fld"><span>날짜</span><input type="date" id="o1D" value="${esc(r.d||new Date().toISOString().slice(0,10))}"></label><span class="wkchips">${Object.entries(ONE_ST).map(([k,t])=>`<button type="button" class="wkpick sm" data-o1st="${k}" aria-pressed="${(r.st||'plan')===k}">${t}</button>`).join('')}</span></div>
   <label class="fld apw"><span>안건</span><textarea id="o1A" rows="3" maxlength="2000" placeholder="예: 상반기 목표 진행 · 고민 · 필요한 지원">${esc(r.agenda||'')}</textarea></label>
   <label class="fld apw"><span>함께 보는 기록</span><textarea id="o1N" rows="4" maxlength="4000" placeholder="합의한 내용 · 다음 면담까지">${esc(r.note||'')}</textarea></label>
   ${mgr?`<label class="fld apw"><span>면담자 메모 <small class="msg">본인만 열람 — 상대방 · 인사 담당 · 회사 내보내기에도 나오지 않음</small></span><textarea id="o1P" rows="2" maxlength="4000">${esc(r.pnote||'')}</textarea></label>`:''}
   <h5>할 일</h5><div id="o1Acts">${(r.acts||[]).concat([{t:'',who:'emp',done:0}]).slice(0,20).map((a,i)=>`<div class="o1a"><input type="checkbox" data-o1k="${i}" data-f="done"${a.done?' checked':''} aria-label="완료"><input data-o1k="${i}" data-f="t" maxlength="200" value="${esc(a.t)}" placeholder="할 일"><span class="wkchips">${[['emp','대상자'],['mgr','면담자']].map(([k,t])=>`<button type="button" class="wkpick sm" data-o1w="${i}" data-v="${k}" aria-pressed="${(a.who||'emp')===k}">${t}</button>`).join('')}</span></div>`).join('')}</div>
   <p class="msg" id="o1Msg"></p><div class="mgdf">${r.id&&(r.mgr===me||r.by_uid===me)?'<button class="btn danger" data-one="del">삭제</button>':''}<button class="btn" data-one="x">닫기</button><button class="btn pri" data-one="save">저장</button></div></div>`);}
function oneRead(){const r=OKR.one1,acts=[];document.querySelectorAll('#o1Acts .o1a').forEach((el,i)=>{const t=(el.querySelector('[data-f="t"]')||{}).value||'';if(!t.trim())return;const w=el.querySelector('[data-o1w][aria-pressed="true"]');acts.push({t:t.trim(),who:w?w.dataset.v:'emp',done:(el.querySelector('[data-f="done"]')||{}).checked?1:0});});
  const o={d:($('o1D')||{}).value||'',agenda:($('o1A')||{}).value||'',note:($('o1N')||{}).value||'',acts,st:r.st||'plan'};if($('o1P'))o.pnote=$('o1P').value;if(r.id){o.id=r.id;o.u0=r.u;}else if(r.emp)o.emp=r.emp;else o.mgr=r.mgr;return o;}
/* 내 정보 칸 */
async function okrMyLoad(){const el=$('okrMy');if(!el||!GS.on)return;if(!OKR.per)OKR.per=okrPers()[0][0];const ticket=OKR.loading={};const [a,b]=await Promise.all([gApi('GET','hr/okr?per='+gE(OKR.per)),gApi('GET','hr/one')]);if(el!==$('okrMy')||OKR.loading!==ticket)return;
  if(!a.ok){el.innerHTML=`<h4>목표 · 1:1 면담</h4><p class="msg">${esc(a.err||'불러오지 못했습니다.')}</p>`;return;}OKR.me=a.ok?a:{rows:[],can:1,uid:(GS.me||{}).id};OKR.oneL=b.ok?b.rows:[];OKR.today=b.today||'';okrMyDraw();}
function okrMyDraw(){const el=$('okrMy');if(!el||!OKR.me)return;const L=OKR.me.rows||[],avg=L.filter(x=>x.st!=='drop'),ap=avg.length?Math.round(avg.reduce((s,x)=>s+x.prog,0)/avg.length):null,O=OKR.oneL||[],td=OKR.today,up=O.filter(r=>r.st==='plan'&&r.d>=td).sort((a,b)=>a.d.localeCompare(b.d)),past=O.filter(r=>!(r.st==='plan'&&r.d>=td)),me=(GS.me||{}).id,hd=okrHead();
  const li=r=>`<button class="hmrow" data-one="open" data-id="${esc(r.id)}"><span class="hmrm"><b>${esc(r.mgr===me?r.empNm:r.mgrNm)}</b><small>${esc(r.d)} · ${r.mgr===me?'본인이 면담자':'본인이 대상자'}${r.agenda?' · '+esc(r.agenda.slice(0,40)):''}</small></span><span class="hmrr"><span class="gwpill ${r.st==='done'?'cw-ok':r.st==='cancel'?'cw-cancel':'cw-un'} nw">${ONE_ST[r.st]}</span>${(r.acts||[]).length?`<small>할 일 ${(r.acts||[]).filter(a=>a.done).length}/${r.acts.length}</small>`:''}</span></button>`;
  el.innerHTML=`<h4>목표(OKR) <small class="msg">기간마다 목표와 숫자로 측정하는 핵심 결과 · 부서장과 인사 담당이 볼 수 있음</small></h4>
   <div class="sfr"><span class="wkchips">${okrPers().map(([k,t])=>`<button type="button" class="wkpick sm" data-okper="${k}" aria-pressed="${OKR.per===k}">${t}</button>`).join('')}</span>${ap!=null?`<span class="okavg">평균 진행률 ${okrBar(ap)}</span>`:''}<button class="btn sm pri" data-okr="new">목표 추가</button></div>
   <div class="okl">${okrCards(L,true,OKR.me.uid||me)}</div>
   <h4>1:1 면담 <small class="msg">당사자 2명만 조회하는 기록</small></h4><div class="sfr">${hd?`<button class="btn sm" data-one="req">${esc(okrNm(hd)||'부서장')}님께 1:1 요청</button>`:'<span class="msg">부서장이 지정되지 않아 1:1을 요청할 수 없습니다.</span>'}</div>
   ${up.length?`<h5>예정</h5><div class="hsexp">${up.map(li).join('')}</div>`:''}${past.length?`<h5>이전 면담</h5><div class="hsexp">${past.slice(0,30).map(li).join('')}</div>`:''}${!O.length?'<p class="msg">아직 1:1 면담 기록이 없습니다.</p>':''}`;}
/* 인사 관리 — 팀 목표 · 1:1 */
async function okrTeam(){const box=$('hmCard');if(!box)return;HM.sel='';HM.stOn=0;HM.card=null;if(!OKR.tper)OKR.tper=okrPers()[0][0];box.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;const loading=box.firstChild;const r=await gApi('GET','hr/okr/team?per='+gE(OKR.tper));if(box.firstChild!==loading)return;if(!r.ok){box.innerHTML=`<div class="gwempty"><p>${esc(r.err||'조회 가능한 팀원이 없습니다(부서장 · 인사 조회 권한 필요).')}</p></div>`;return;}OKR.team=r;okrTeamDraw();}
function okrTeamDraw(){const box=$('hmCard'),T=OKR.team;if(!box||!T)return;const R=T.rows.filter(x=>orgIn(HM.org,x)),w=R.filter(x=>x.n),ap=w.length?Math.round(w.reduce((s,x)=>s+(x.prog||0),0)/w.length):null,no=R.filter(x=>!x.n).length,nol=R.filter(x=>!x.last).length;
  box.innerHTML=`<section class="mysec" id="okrTeam"><h4>팀 목표 · 1:1 <small class="msg">선택한 본부 · 부서의 조회 권한 범위</small></h4>
   <div class="sfr"><span class="wkchips">${okrPers().map(([k,t])=>`<button type="button" class="wkpick sm" data-okt="${k}" aria-pressed="${OKR.tper===k}">${t}</button>`).join('')}</span></div>
   <p class="hdcon">${R.length}명 중 목표 등록 ${R.length-no}명${ap!=null?` · 평균 진행률 ${ap}%`:''} · 목표 없음 ${no}명 · 나와 1:1 기록 없음 ${nol}명</p>
   <div class="hstw"><table class="mytbl hstbl" id="okTt"><thead><tr><th>이름</th><th>부서</th><th>목표</th><th>평균 진행률</th><th>마지막 1:1</th><th>다음 1:1</th><th></th></tr></thead><tbody>
   ${R.map(x=>`<tr><td>${esc(x.nm)} <small class="msg">${esc(x.ttl)}</small></td><td>${esc(x.dept)}</td><td>${x.n||'–'}</td><td class="okcell">${x.n?okrBar(x.prog):'<span class="msg">없음</span>'}</td><td>${esc(x.last||'–')}</td><td>${esc(x.next||'–')}</td><td class="nw"><button class="btn sm" data-okr="view" data-uid="${esc(x.uid)}">목표 보기</button> <button class="btn sm" data-one="with" data-uid="${esc(x.uid)}">1:1 일정 등록</button></td></tr>`).join('')||'<tr><td colspan="7" class="msg">해당하는 직원이 없습니다.</td></tr>'}</tbody></table></div></section>`;}
async function okrView(uid){const r=await gApi('GET',`hr/okr?uid=${gE(uid)}&per=${gE(OKR.tper)}`);if(!r.ok)return noticeMsg(r.err||'볼 수 없습니다.',1);OKR.view=r;
  msgDlg(`${r.nm} — 목표(${(okrPers().find(x=>x[0]===OKR.tper)||[])[1]||OKR.tper})`,`<div class="okl">${okrCards(r.rows,!!r.can,uid)}</div><div class="mgdf">${r.can?`<button class="btn" data-okr="newfor" data-uid="${esc(uid)}">목표 추가</button>`:''}<button class="btn" data-okr="x">닫기</button></div>`);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-okr],[data-okper],[data-okt],[data-okst],[data-one],[data-o1st],[data-o1w]');if(!b)return;const d=b.dataset;
  if(GS.me?.role==='V'&&(['new','newfor','ed','save','del'].includes(d.okr)||['req','with','save','del'].includes(d.one)))return noticeMsg('조회 전용입니다.');
  if(d.okper){OKR.per=d.okper;return okrMyLoad();}
  if(d.okt){OKR.tper=d.okt;return okrTeam();}
  if(d.okst){if(OKR.ed){const E=okrEdRead();Object.assign(OKR.ed,E,{st:d.okst,id:OKR.ed.id,u:OKR.ed.u});document.querySelectorAll('[data-okst]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}return;}
  if(d.o1st){if(OKR.one1)OKR.one1.st=d.o1st;document.querySelectorAll('[data-o1st]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return;}
  if(d.o1w){document.querySelectorAll(`[data-o1w="${d.o1w}"]`).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return;}
  if(d.okr==='team')return okrTeam();
  if(d.okr==='new')return okrEdOpen({uid:(OKR.me&&OKR.me.uid)||(GS.me||{}).id,per:OKR.per,obj:'',krs:[],st:'on',mine:1});
  if(d.okr==='newfor')return okrEdOpen({uid:d.uid,per:OKR.tper,obj:'',krs:[],st:'on'});
  if(d.okr==='view')return okrView(d.uid);
  if(d.okr==='ed'){const src=(OKR.view&&OKR.view.uid===d.uid?OKR.view.rows:null)||((OKR.me||{}).rows||[]),o=src.find(x=>x.id===d.id);if(!o)return;return okrEdOpen(Object.assign({},o,{krs:o.krs.map(k=>Object.assign({},k)),mine:!(OKR.view&&OKR.view.uid===d.uid&&d.uid!==(GS.me||{}).id)}));}
  if(d.okr==='x'||d.one==='x'){OKR.ed=null;OKR.one1=null;return msgDlgX();}
  if(d.okr==='save'||d.okr==='del'){const E=OKR.ed;if(!E)return;const m=$('okMsg');let r;
    if(d.okr==='del'){if(!await ask('이 목표를 삭제하시겠습니까?'))return;r=await gApi('POST',`hr/okr/${gE(E.id)}/del`,{u0:E.u});}
    else{const o=okrEdRead();if(!o.obj.trim()){if(m)m.textContent='목표를 입력해 주세요.';return;}if(o.krs.some(k=>!(k.tgt>0)||!(k.cur>=0))){if(m)m.textContent='핵심 결과의 목표는 0보다 큰 숫자, 현재는 0 이상의 숫자로 입력해 주세요.';return;}b.disabled=true;r=await gApi('POST','hr/okr',o);b.disabled=false;}
    if(!r.ok){if(m)m.textContent=r.err||'저장하지 못했습니다.';return;}const mine=E.mine;OKR.ed=null;msgDlgX();if(mine)okrMyLoad();else{if(OKR.view)await okrView(E.uid);if($('okrTeam'))okrTeam();}return;}
  if(d.one==='req'){const h=okrHead();if(!h)return;return oneEdOpen({mgr:h,st:'plan',acts:[]});}
  if(d.one==='with')return oneEdOpen({emp:d.uid,st:'plan',acts:[]});
  if(d.one==='open'){const r=(OKR.oneL||[]).find(x=>x.id===d.id);if(r)oneEdOpen(Object.assign({},r,{acts:(r.acts||[]).map(a=>Object.assign({},a))}));return;}
  if(d.one==='save'||d.one==='del'){const r0=OKR.one1;if(!r0)return;const m=$('o1Msg');let r;
    if(d.one==='del'){if(!await ask('이 1:1 면담 기록을 삭제하시겠습니까? 상대방 화면에서도 삭제됩니다.'))return;r=await gApi('POST',`hr/one/${gE(r0.id)}/del`,{u0:r0.u});}
    else{const o=oneRead();if(!/^\d{4}-\d{2}-\d{2}$/.test(o.d)){if(m)m.textContent='날짜를 선택해 주세요.';return;}b.disabled=true;r=await gApi('POST','hr/one',o);b.disabled=false;}
    if(!r.ok){if(m)m.textContent=r.err||'저장하지 못했습니다.';return;}OKR.one1=null;msgDlgX();if($('okrMy'))okrMyLoad();if($('okrTeam'))okrTeam();noticeMsg(d.one==='del'?'1:1 면담 기록을 삭제했습니다.':'1:1 면담을 저장했습니다.');}
});
