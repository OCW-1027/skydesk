/* ══════════ E-HR · 셀프 서비스(3.132.0) — 내 정보 위쪽 한눈 요약 · 자주 쓰는 신청, 인사 관리 「수정 이력」 ══════════
   요약은 이미 있는 서버 경로를 그대로 사용(wk/leave · apv/docs?box=mine · trn/my · cert/my, 인사 카드의 계약 만료일 · 인사 기록의 자격 · 어학 만료일).
   어느 하나가 실패해도 그 칸만 「—」. 인사 쪽 목록은 서버 hr/selfchg(인사 2 이상 · 범위 안 · 마지막으로 수정한 사람이 본인인 구분) */
const SS={seq:0,d:null,days:90,chg:null};
const SS_RQ=[['f_leave','휴가 신청'],['f_attfix','근태 정정'],['f_ot','연장 · 휴일 근무'],['f_remote','재택 · 외근'],['f_edu','교육 참가'],['f_gift','경조금'],['f_cert','제증명 발급'],['f_bcard','명함'],['f_it','IT 계정 · 권한'],['f_supply','비품 · 소모품']];
const SS_SEC={fam:'가족사항',edu:'학력사항',car:'경력사항',lic:'자격 · 면허',lang:'어학사항',mil:'병역사항',addr:'주소 · 비상 연락처'};
const ssToday=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const ssAdd=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const ssDays=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const ssN=v=>String(Math.round((+v||0)*100)/100);
function ssMyHtml(){return `<section class="mysec" id="ssMy"><h4>셀프 서비스 <small class="msg">연차 · 신청 · 교육 · 자격 만료 현황</small></h4><p class="msg">불러오는 중…</p></section>`;}
async function ssMyLoad(){const el=$('ssMy');if(!el||!GS.on)return;const k=++SS.seq;
  const [lv,ap,tn,ce]=await Promise.all([gApi('GET','wk/leave'),gApi('GET','apv/docs?box=mine&summary=1'),gApi('GET','trn/my'),gApi('GET','cert/my?summary=1')]);if(k!==SS.seq||el!==$('ssMy'))return;
  SS.d={lv,ap,tn,ce};ssMyDraw();}
function ssCalc(){const D=SS.d||{},td=ssToday(),o={},t30=Date.now()-30*864e5;
  const lv=D.lv;o.lv=lv&&lv.ok?(lv.none?{none:1}:{left:lv.left,grant:lv.grant,used:lv.used,plan:lv.plan,to:lv.to}):null;
  const ap=D.ap;if(ap&&ap.ok){const L=ap.docs||[];o.ap=ap.summary||{run:L.filter(x=>x.st==='run').length,rej:L.filter(x=>x.st==='rej'&&(x.u||x.t||0)>=t30).length};}
  const tn=D.tn;if(tn&&tn.ok){const R=tn.req||[];o.tn={due:R.filter(x=>x.st==='none'||x.st==='exp').length,soon:R.filter(x=>x.st==='soon').length,n:R.length};}
  const ce=D.ce;if(ce&&ce.ok){const R=ce.rows||[];o.ce=ce.summary||{req:R.filter(x=>x.st==='req').length,ok:R.filter(x=>x.st==='ok'&&(x.decT||x.t||0)>=t30).length};}
  const S=RC.my,lim=ssAdd(td,90);if(S&&S.prof){const L=[];['lic','lang'].forEach(sec=>(S.prof[sec]||[]).forEach(r=>{if(r&&r.d2&&r.d2<=lim)L.push({sec,nm:sec==='lic'?r.nm:[r.lng,r.test].filter(Boolean).join(' '),d2:r.d2,late:r.d2<td});}));L.sort((a,b)=>a.d2<b.d2?-1:1);o.ex=L;}
  const e=MY.d&&MY.d.emp;if(e&&e.end_d&&/^\d{4}-\d{2}-\d{2}$/.test(e.end_d)&&e.st!=='out')o.end={d:e.end_d,n:ssDays(td,e.end_d)};
  return o;}
function ssMyDraw(){const el=$('ssMy');if(!el)return;const o=ssCalc(),dash='<b>—</b>';
  const tile=(act,cls,big,lbl,sub)=>`<button type="button" class="hstile sstile${cls?' '+cls:''}" data-ss="${act}">${big}<small>${lbl}</small>${sub?`<small class="sssub">${sub}</small>`:''}</button>`;
  const T=[];
  T.push(tile('att','',o.lv?(o.lv.none?dash:`<b>${ssN(o.lv.left)}일</b>`):dash,'잔여 연차',o.lv&&!o.lv.none?`부여 ${ssN(o.lv.grant)} · 사용 ${ssN(o.lv.used)} · 예정 ${ssN(o.lv.plan)}`:o.lv&&o.lv.none?'입사일 미등록':''));
  T.push(tile('apv',o.ap&&o.ap.rej?'warn':'',o.ap?`<b>${o.ap.run}건</b>`:dash,'결재 진행 중',o.ap&&o.ap.rej?`최근 30일 반려 ${o.ap.rej}건`:''));
  T.push(tile('trn',o.tn&&o.tn.due?'warn':'',o.tn?`<b>${o.tn.due}건</b>`:dash,'미이수 교육',o.tn?(o.tn.soon?`만료 임박 ${o.tn.soon}건 · `:'')+`대상 과정 ${o.tn.n}개`:''));
  T.push(tile('ex',o.ex&&o.ex.some(x=>x.late)?'warn':'',o.ex?`<b>${o.ex.length}건</b>`:dash,'자격 · 어학 만료 예정(90일)',o.ex&&o.ex.length?esc(`${o.ex[0].nm} ${o.ex[0].late?'만료됨':'만료'} ${o.ex[0].d2}`):''));
  T.push(tile('cert','',o.ce?`<b>${o.ce.req}건</b>`:dash,'제증명 처리 대기',o.ce&&o.ce.ok?`최근 30일 발급 ${o.ce.ok}건`:''));
  if(o.end)T.push(tile('emp',o.end.n<=90?'warn':'',`<b>${o.end.n<0?'지남':'D-'+o.end.n}</b>`,'계약 만료일',esc(o.end.d)));
  el.innerHTML=`<h4>셀프 서비스 <small class="msg">연차 · 신청 · 교육 · 자격 만료 현황</small></h4><div class="hstiles sstiles">${T.join('')}</div>
    <div class="ssrq"><span class="msg">주요 신청</span><span class="wkchips">${SS_RQ.map(([f,l])=>`<button type="button" class="btn sm" data-ss="rq" data-f="${f}">${l}</button>`).join('')}</span></div>`;}
function ssRq(f){const me=GS.me||{},e=(MY.d&&MY.d.emp)||{},nm=e.nm||me.nm||'',ttl=[e.dept||me.dept,e.ttl||me.ttl].filter(Boolean).join(' '),l=(SS_RQ.find(x=>x[0]===f)||[])[1]||'신청';
  const body={f_bcard:{nko:nm,ttl,n:100},f_it:{who:nm},f_cert:{}}[f]||{};
  RQ.pend={form:f,miss:`「${l}」 양식이 없거나 숨겨져 있습니다. 양식 관리에서 확인해 주세요.`,data:{body}};go('rq');}
/* ── 인사 관리: 수정 이력(직원 본인 수정분) ── */
async function ssChg(){const box=$('hmCard');if(!box)return;HM.sel='';HM.stOn=0;HM.card=null;box.innerHTML=`<div id="ssChg" class="gwempty">${tx('gw.load')}</div>`;
  const loading=box.firstChild, vs=HM.vs=(HM.vs||0)+1, o=HM.org||{}, q=new URLSearchParams({days:String(SS.days)});
  if(o.dp)q.set('dept',o.dp);
  else {
    if(o.hq)q.set('hq',o.hq);
    if(o.ar){
      q.set('ar',o.ar);
      const depts=new Set(['',...(GS.depts||[]).map(r=>r.nm),...(GS.users||[]).map(r=>r.dept||'')]);
      for(const d of depts)if(orgArea(d)==='ovs')q.append('ovs',d);
    }
  }
  const r=await gApi('GET','hr/selfchg?'+q);
  if(vs!==HM.vs || box!==$('hmCard') || box.firstChild!==loading)return;
  if(!r.ok){box.innerHTML=`<div id="ssChg" class="gwempty"><p>${esc(r.err||'조회 권한이 없습니다(인사 조회 권한 필요).')}</p></div>`;return;}SS.chg=r;ssChgDraw();}
function ssChgDraw(){const box=$('hmCard'),C=SS.chg;if(!box||!C)return;const R=C.rows.filter(x=>orgIn(HM.org,x)),pay=R.filter(x=>x.pay).length,ppl=new Set(R.map(x=>x.uid)).size;
  const dt=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
  box.innerHTML=`<section class="mysec" id="ssChg"><h4>수정 이력 <small class="msg">직원 본인이 최종 수정한 인사 기록 항목 · 선택한 본부 · 부서의 조회 권한 범위. 인사 담당자가 해당 항목을 저장하면 목록에서 제외됩니다.</small></h4>
    <div class="sfr"><span class="wkchips">${[30,90,180,365].map(n=>`<button type="button" class="wkpick sm" data-ssd="${n}" aria-pressed="${SS.days===n}">최근 ${n}일</button>`).join('')}</span></div>
    <p class="hdcon">${ppl}명 · ${R.length}건${pay?` · 급여 영향 항목(가족사항 · 주소) ${pay}건`:''}${C.more?` · 최근 500건만 표시`:''}</p>
    <div class="hstw"><table class="mytbl hstbl" id="ssCt"><thead><tr><th>수정 일시</th><th>이름</th><th>부서</th><th>구분</th><th>현재 내용</th><th></th></tr></thead><tbody>
    ${R.map(x=>`<tr><td>${dt(x.t)}</td><td>${esc(x.nm)} <small class="msg">${esc(x.ttl)}</small></td><td>${esc(x.dept)}</td><td>${esc(SS_SEC[x.sec]||x.sec)}${x.pay?' <span class="gwpill p-wd">급여 영향</span>':''}</td><td class="sssum">${esc(x.sum)}</td><td><button class="btn sm" data-hm="sel" data-id="${esc(x.uid)}">인사 카드</button></td></tr>`).join('')||'<tr><td colspan="6" class="msg">해당 기간의 수정 이력이 없습니다.</td></tr>'}</tbody></table></div>
    <p class="msg">가족사항(부양가족)은 가족수당 · 扶養控除, 주소는 통근 수당 · 住民税 · 年末調整에 반영될 수 있으므로 인사 카드의 인사 기록에서 확인하십시오.</p></section>`;}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ss],[data-ssd]');if(!b)return;const d=b.dataset;
  if(d.ssd){SS.days=+d.ssd||90;ssChg();return;}
  const k=d.ss;if(k==='chg'){ssChg();return;}
  if(k==='rq'){ssRq(d.f);return;}
  if(k==='att'){go('att');return;}
  if(k==='apv'){GW.box='mine';GW.sel='';go('wk');return;}
  if(k==='trn'){go('trn');return;}
  if(k==='cert'){CE.view='my';go('cert');return;}
  if(k==='ex'){if(RC.my){RC.my.tab=ssCalc().ex?.[0]?.sec||'lic';const x=$('rcBox_my');if(x){x.innerHTML=rcHtml('my');x.scrollIntoView({block:'start',behavior:'smooth'});}}return;}
  if(k==='emp'){const x=document.querySelector('#myMain .mydl');if(x)x.scrollIntoView({block:'center',behavior:'smooth'});}
});
try{window.__ss={SS,ssCalc,ssRq};}catch(e){}
