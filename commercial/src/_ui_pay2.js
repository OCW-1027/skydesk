/* ══════════ E-HR · 급여 기준 · 급여 설정(3.65.0) — 서버 pay/emp · pay/cfg ══════════
   급여 기준: 직원별 기본급 · 수당(통상임금 포함 · 비과세 종류) · 원천징수(가족 · 자녀 · 비율) · 비행수당 · 4대 보험 기준 — 적용 시작 달별 이력.
   급여 설정: 회사 수당 규칙(소정근로시간 · 가산 배율 · 비과세 한도 · 비행수당 기본값). 4대 보험 · 세금은 법정 값이라 보기만.
   저장 · 권한 판단은 서버, 화면의 예상 금액은 같은 계산 파일(pay_rules.js)로 미리 보기 */
const PB={q:'',sel:'',hist:null,can:null,ed:null,cfg:null,cfgErr:'',seq:0,cy:0,cset:null};
const PB_NT=[['','과세'],['meal','식대'],['car','자가운전'],['care','보육'],['abroad','국외근로'],['all','전액 비과세']];
const PB_QA=[['식대',200000,'meal',0],['자가운전보조금',200000,'car',0],['직책수당',200000,'',1],['자격수당',100000,'',1],['근속수당',50000,'',1],['가족수당',50000,'',0]];
const pbYm=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
const pbN=v=>{const n=Number(String(v==null?'':v).replace(/[^\d.]/g,''));return Number.isFinite(n)?n:0;};
function pbCfg(){const C=PB.cfg;if(!C)return PAYR.DEFAULT;return PAYR.config(Object.assign({ins:C.ins},C.set||{}));}
async function pbOpen(){const el=$('pyMain');$('pyTtl').textContent='급여 기준';$('pyBar').innerHTML='';if(!PB.cfg&&!PB.cfgErr){const r=await gApi('GET','pay/cfg');if(r.ok)PB.cfg=r;else PB.cfgErr=r.err||'회사 급여 설정을 볼 수 없어 기본값으로 미리 계산합니다.';}pbDraw();if(PB.sel)pbSel(PB.sel);}
function pbList(){const q=PB.q.trim().toLowerCase();return (GS.users||[]).filter(u=>(!u.bot||GS.demo)&&orgIn(PY.org,u)&&(!q||[u.nm,u.dept,u.ttl].join(' ').toLowerCase().includes(q)));}
function pbDraw(){const el=$('pyMain');if(!el)return;const L=pbList();
  if(!$('pbQ'))el.innerHTML=`<div class="hmlay pblay"><section class="hmleft"><div class="hmtool"><input class="gwq" id="pbQ" type="search" placeholder="이름 · 부서 검색" aria-label="이름 · 부서 검색"><div class="wkchips" id="pbOrg"></div></div><p class="msg" id="pbN"></p><div class="hmrows" id="pbRows"></div></section><section class="hmright" id="pbCard"><div class="gwempty"><p>왼쪽에서 직원을 선택하면 급여 기준을 보고 수정할 수 있습니다.</p></div></section></div>`;
  $('pbOrg').innerHTML=orgPickHTML(PY.org,(GS.users||[]).filter(u=>!u.bot||GS.demo),'pbo');$('pbN').textContent=`직원 ${L.length}명${L.length>300?' · 앞의 300명만 표시(검색으로 좁혀 주세요)':''}`;
  $('pbRows').innerHTML=L.slice(0,300).map(u=>`<button class="hmrow${PB.sel===u.id?' sel':''}" data-pyb="sel" data-id="${esc(u.id)}">${gwAv(u.id,'sm')}<span class="hmrm"><b>${esc(u.nm)}</b><small>${esc(u.dept||'')}${u.ttl?' · '+esc(u.ttl):''}</small></span></button>`).join('')||'<p class="msg">해당 직원이 없습니다.</p>';}
async function pbSel(uid){PB.sel=uid;document.querySelectorAll('#pbRows .hmrow').forEach(b=>b.classList.toggle('sel',b.dataset.id===uid));const box=$('pbCard');if(!box)return;box.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;const k=++PB.seq;
  const r=await gApi('GET','pay/emp?uid='+gE(uid));if(k!==PB.seq)return;if(!r.ok){box.innerHTML=`<div class="gwempty"><p>${esc(r.err||'이 직원의 급여 기준을 볼 권한이 없습니다.')}</p></div>`;return;}
  PB.hist=r.rows||[];PB.can=r.can||{};const last=PB.hist[0];PB.ed=Object.assign({ym:pbYm()},JSON.parse(JSON.stringify(last?last.data:{base:0,allow:[],fam:1,kids:0,pct:100})));PB.ed.allow=PB.ed.allow||[];PB.ed.allow.forEach(a=>{if(a.nontax===true)a.nontax='all';});pbCardDraw();}
function pbKeep(){const E=PB.ed;if(!E||!$('pbYm'))return;E.ym=$('pbYm').value;E.base=pbN($('pbBase').value);E.fam=Math.max(1,Math.round(pbN($('pbFam').value))||1);E.kids=Math.round(pbN($('pbKids').value));
  E.allow.forEach((a,i)=>{const n=$('pbAn'+i),v=$('pbAv'+i);if(n)a.nm=n.value.trim();if(v)a.amt=Math.round(pbN(v.value));});
  [['fltRate','pbFr'],['npBase','pbNp'],['hiBase','pbHi']].forEach(([k,id])=>{const v=($(id)||{}).value;if(v==null||String(v).trim()==='')delete E[k];else E[k]=Math.round(pbN(v));});
  const g=($('pbFg')||{}).value;if(g==null||String(g).trim()==='')delete E.fltGuar;else E.fltGuar=pbN(g);if(($('pbEi')||{}).checked)E.ei=false;else delete E.ei;}
function pbEmp(){const E=PB.ed,o={base:E.base||0,allow:E.allow.filter(a=>a.nm&&a.amt>=0).map(a=>{const r={k:a.k||'allow',nm:a.nm,amt:a.amt||0};if(a.ord)r.ord=1;if(a.nontax)r.nontax=a.nontax==='all'?true:a.nontax;return r;}),fam:E.fam,kids:E.kids,pct:E.pct||100};
  ['fltRate','fltGuar','npBase','hiBase'].forEach(k=>{if(E[k]!=null)o[k]=E[k];});if(E.ei===false)o.ei=false;return o;}
function pbPrev(){const box=$('pbPrev');if(!box||!PB.ed)return;let R;try{R=PAYR.calc(pbEmp(),{},pbCfg());}catch(e){box.innerHTML='<p class="msg">값을 확인해 주세요.</p>';return;}const I=R.ins||{},w=n=>`${pyWon(n)}원`;
  box.innerHTML=`<div class="pbpv"><div><small>지급 합계</small><b>${w(R.gross)}</b></div><div><small>비과세</small><b>${w(R.nontax)}</b></div><div><small>4대 보험</small><b>${w(I.sum||0)}</b></div><div><small>소득세 · 지방소득세</small><b>${w((R.it||0)+(R.lit||0))}</b></div><div class="net"><small>예상 실수령</small><b>${w(R.net)}</b></div><div><small>통상시급</small><b>${w(R.hourly)}</b></div></div>
    <p class="msg">연장 · 야간 · 휴일 · 비행 시간이 없는 달 기준의 예상 금액입니다. 실제 명세는 근태 마감 뒤 급여 작업에서 계산됩니다.${PB.cfgErr?' '+esc(PB.cfgErr):''}</p>`;}
function pbCardDraw(){const box=$('pbCard'),E=PB.ed,ed=!!PB.can.edit,u=apvU(PB.sel)||{},dis=ed?'':' disabled',crew=/^(fc|cc)$/.test(u.job||'')||E.fltRate!=null;
  const nt=(a,i)=>`<div class="wkchips pbnt">${PB_NT.map(([k,l])=>`<button type="button" class="wkpick sm" data-pyb="nt" data-i="${i}" data-v="${k}" aria-pressed="${(a.nontax===true?'all':a.nontax||'')===k}"${dis}>${l}</button>`).join('')}</div>`;
  box.innerHTML=`<div class="hmcard"><div class="myhd">${gwAv(PB.sel,'lg')}<div><h3>${esc(u.nm||'')}</h3><p>${esc(u.ttl||'')}${u.ttl?' · ':''}${esc(u.dept||'')}</p></div></div>
    <section class="mysec"><h4>급여 기준 ${ed?'':'<small class="msg">조회만 가능</small>'}</h4>
      <div class="ctrow"><label class="rqfld"><span class="rqlb">적용 시작 달 <i class="apreq">필수</i></span><input type="month" id="pbYm" value="${esc(E.ym)}"${dis}></label><label class="rqfld"><span class="rqlb">기본급(월 · 원) <i class="apreq">필수</i></span><input id="pbBase" inputmode="numeric" value="${E.base||0}"${dis}></label></div>
      <div class="rqfld rqw"><span class="rqlb">수당 <small class="msg">통상임금에 들어가는 수당은 연장 · 야간 · 휴일 수당 계산에 포함됩니다</small></span>
        <div class="pbal">${E.allow.map((a,i)=>`<div class="pbar"><input id="pbAn${i}" maxlength="20" placeholder="수당 이름" value="${esc(a.nm||'')}"${dis}><input id="pbAv${i}" inputmode="numeric" placeholder="금액(원)" value="${a.amt||0}"${dis}><label class="chk"><input type="checkbox" data-pyb="ord" data-i="${i}"${a.ord?' checked':''}${dis}> 통상임금</label>${ed?`<button class="btn sm" data-pyb="adel" data-i="${i}">삭제</button>`:''}${nt(a,i)}</div>`).join('')||'<p class="msg">등록된 수당이 없습니다.</p>'}</div>
        ${ed&&E.allow.length<20?`<div class="wkchips pbqa"><button class="btn sm pri" data-pyb="aadd">+ 수당 추가</button>${PB_QA.filter(([n])=>!E.allow.some(a=>a.nm===n)).map(([n],i)=>`<button type="button" class="wkpick sm" data-pyb="qa" data-v="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div>`:''}</div>
      <div class="ctrow"><label class="rqfld"><span class="rqlb">공제대상 가족 수(본인 포함)</span><input id="pbFam" inputmode="numeric" value="${E.fam||1}"${dis}></label><label class="rqfld"><span class="rqlb">8 ~ 20세 자녀 수</span><input id="pbKids" inputmode="numeric" value="${E.kids||0}"${dis}></label></div>
      <div class="rqfld rqw"><span class="rqlb">원천징수 비율</span><div class="wkchips">${[80,100,120].map(p=>`<button type="button" class="wkpick sm" data-pyb="pct" data-v="${p}" aria-pressed="${(E.pct||100)===p}"${dis}>${p}%</button>`).join('')}</div></div>
      <details class="pbmore"${crew||E.npBase!=null||E.hiBase!=null||E.ei===false?' open':''}><summary>비행수당 · 4대 보험 기준(선택)</summary>
        <div class="ctrow"><label class="rqfld"><span class="rqlb">비행수당 단가(원/시간)</span><input id="pbFr" inputmode="numeric" value="${E.fltRate!=null?E.fltRate:''}" placeholder="회사 기본값"${dis}></label><label class="rqfld"><span class="rqlb">비행 보장 시간(월)</span><input id="pbFg" inputmode="decimal" value="${E.fltGuar!=null?E.fltGuar:''}" placeholder="회사 기본값"${dis}></label></div>
        <div class="ctrow"><label class="rqfld"><span class="rqlb">국민연금 기준소득월액(원)</span><input id="pbNp" inputmode="numeric" value="${E.npBase!=null?E.npBase:''}" placeholder="비우면 과세 급여"${dis}></label><label class="rqfld"><span class="rqlb">건강보험 보수월액(원)</span><input id="pbHi" inputmode="numeric" value="${E.hiBase!=null?E.hiBase:''}" placeholder="비우면 과세 급여"${dis}></label></div>
        <label class="chk"><input type="checkbox" id="pbEi"${E.ei===false?' checked':''}${dis}> 고용보험 제외(예: 65세 이후 새로 고용 등)</label></details>
      <div id="pbPrev"></div>
      ${ed?'<p class="msg apwarn" id="pbM" role="status"></p><div class="ctacts"><button class="btn pri" data-pyb="save">급여 기준 저장</button></div>':''}</section>
    <section class="mysec"><h4>변경 이력</h4>${PB.hist.length?`<div class="hstw"><table class="mytbl"><thead><tr><th>적용 시작 달</th><th>기본급</th><th>수당 합계</th><th>가족 · 자녀</th><th>변경</th><th></th></tr></thead><tbody>${PB.hist.map((h,i)=>{const d=h.data||{},al=(d.allow||[]).reduce((s,a)=>s+(a.amt||0),0);return `<tr><td class="nw">${esc(h.ym)}</td><td>${pyWon(d.base)}</td><td>${pyWon(al)}</td><td>${d.fam||1} · ${d.kids||0}</td><td class="nw"><small class="msg">${esc((apvU(h.by)||{}).nm||(h.by==='demo'?'시연 자료':''))}${h.t?' '+ctT(h.t):''}</small></td><td>${ed?`<button class="btn sm" data-pyb="load" data-i="${i}">불러오기</button>`:''}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="msg">등록된 급여 기준이 없습니다. 급여 기준이 없으면 급여 작업에서 계산되지 않습니다.</p>'}</section></div>`;
  pbPrev();}
/* ── 급여 설정(회사 수당 규칙) ── */
const PC_F=[['wage','monthH','월 소정근로시간','시간','통상시급 = 통상임금 ÷ 이 시간(주 40시간이면 209)'],['wage','ot','연장근로 배율','배','법정 최소 1.5(근로기준법 제56조)'],['wage','night','야간 가산','배','법정 최소 0.5(오후 10시 ~ 오전 6시)'],['wage','hol','휴일근로 배율(8시간 이내)','배','법정 최소 1.5'],['wage','holOver','휴일근로 배율(8시간 초과)','배','법정 최소 2.0'],
  ['nontax','meal','식대 비과세 한도','원/월',''],['nontax','car','자가운전보조금 비과세 한도','원/월',''],['nontax','care','보육수당 비과세 한도','원/월',''],['nontax','abroad','국외근로 비과세 한도','원/월','승무원 국외 항행분은 세무 확인 뒤 적용'],['flight','rate','비행수당 기본 단가','원/시간','직원별 급여 기준의 단가가 있으면 그 값'],['flight','guar','비행 보장 시간','시간/월','실제 비행시간이 이보다 적어도 이 시간만큼 지급']];
async function pcOpen(y){const el=$('pyMain');$('pyTtl').textContent='급여 설정';$('pyBar').innerHTML='';el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;const r=await gApi('GET','pay/cfg'+(y?'?y='+y:''));if(!r.ok){el.innerHTML=`<div class="gwempty"><p>${esc(r.err||'급여 설정을 볼 권한이 없습니다(전사 급여 권한 필요).')}</p></div>`;return;}PB.cy=r.year;PB.cset=r;if(!y)PB.cfg=r;pcDraw();}
function pcDraw(){const el=$('pyMain'),C=PB.cset,can=!!(C.can&&C.can.set),cur={wage:C.wage,nontax:C.nontax,flight:C.flight},I=C.ins||{},pct=x=>(Math.round(x*100000)/1000).toLocaleString('ko-KR')+'%',y0=new Date().getFullYear();
  el.innerHTML=`<div class="ctform fmform"><section class="fmsec"><h3>회사 수당 규칙 ${can?'':'<small class="msg">조회만 가능(급여 권한 4)</small>'}</h3><p class="msg">바꾼 값은 다음에 계산하는 급여 작업부터 적용됩니다. 기본값과 같은 칸은 저장하지 않습니다.</p>
    <div class="pcgrid">${PC_F.map(([g,k,l,un,note])=>{const d=PAYR.DEFAULT[g][k],v=cur[g][k],ch=v!==d;return `<label class="rqfld pcf${ch?' ch':''}"><span class="rqlb">${esc(l)} <small class="msg">${esc(un)}</small></span><input id="pc_${g}_${k}" inputmode="decimal" value="${v}"${can?'':' disabled'}><small class="msg">기본 ${d.toLocaleString('ko-KR')}${note?' · '+esc(note):''}</small></label>`;}).join('')}</div>
    <p class="msg apwarn" id="pcM" role="status"></p>${can?'<div class="ctacts"><button class="btn" data-pyb="cdef">기본값으로</button><button class="btn pri" data-pyb="csave">급여 설정 저장</button></div>':''}</section>
    <section class="fmsec"><h3>4대 보험 · 세금(법정 값 — 보기만)</h3><div class="wkchips">${[y0,y0+1].map(y=>`<button type="button" class="wkpick sm" data-pyb="cy" data-v="${y}" aria-pressed="${PB.cy===y}">${y}년</button>`).join('')}</div>
      <div class="hstw"><table class="mytbl"><thead><tr><th>항목</th><th>근로자 부담</th><th>비고</th></tr></thead><tbody>
        <tr><td>국민연금</td><td>${pct((I.np||{}).rate||0)}</td><td class="msg">기준소득월액 ${pyWon((I.np||{}).lo)} ~ ${pyWon((I.np||{}).hi)}원</td></tr><tr><td>건강보험</td><td>${pct((I.hi||{}).rate||0)}</td><td class="msg">보수월액 기준</td></tr>
        <tr><td>장기요양보험</td><td>건강보험료의 ${pct((I.ltc||{}).ofHi||0)}</td><td></td></tr><tr><td>고용보험(실업급여)</td><td>${pct((I.ei||{}).rate||0)}</td><td class="msg">회사 부담 ${pct((I.ei||{}).er||0)}</td></tr></tbody></table></div>
      <p class="msg">${esc(I.note||'')} · 근로소득세: ${esc(C.basis||'')}. 실제 지급 전 세무 · 노무 담당 확인이 필요합니다.</p></section></div>`;}
function pcSet(){const o={};for(const [g,k] of PC_F){const e=$(`pc_${g}_${k}`);if(!e)continue;const v=Number(String(e.value).replace(/,/g,'').trim());if(!Number.isFinite(v)||v<0)return {err:'숫자를 확인해 주세요.'};if(v!==PAYR.DEFAULT[g][k]){(o[g]=o[g]||{})[k]=v;}}
  const W=Object.assign({},PAYR.DEFAULT.wage,o.wage||{});if(W.ot<1.5||W.night<0.5||W.hol<1.5||W.holOver<2||W.monthH<1||W.monthH>300)return {err:'가산 배율은 법정 최소(연장 1.5 · 야간 0.5 · 휴일 1.5 · 휴일 8시간 초과 2.0) 이상, 소정근로시간은 1 ~ 300으로 입력해 주세요.'};return {set:o};}
document.addEventListener('input',e=>{if(e.target.id==='pbQ'){PB.q=e.target.value;pbDraw();}else if(e.target.closest&&e.target.closest('#pbCard')&&PB.ed){pbKeep();pbPrev();}});
document.addEventListener('click',async e=>{const o=e.target.closest('[data-pbo]');if(o&&o.closest('#pPay')){if(orgPickSet(PY.org,o.dataset.pbo,o.dataset.v))pbDraw();return;}
  const b=e.target.closest('[data-pyb]');if(!b||!b.closest('#pPay'))return;const k=b.dataset.pyb,E=PB.ed;
  if(k==='sel'){pbSel(b.dataset.id);return;}if(k==='cy'){pcOpen(+b.dataset.v);return;}
  if(k==='cdef'){PC_F.forEach(([g,f])=>{const x=$(`pc_${g}_${f}`);if(x)x.value=PAYR.DEFAULT[g][f];});return;}
  if(k==='csave'){const r0=pcSet();if(r0.err){$('pcM').textContent=r0.err;return;}if(!await ask('급여 설정을 저장하시겠습니까? 다음에 계산하는 급여 작업부터 적용됩니다.'))return;b.disabled=true;const r=await gApi('POST','pay/cfg',{set:r0.set});b.disabled=false;if(!r.ok){$('pcM').textContent=r.err||'저장하지 못했습니다.';return;}noticeMsg('급여 설정이 저장되었습니다.');PB.cfg=null;PB.cfgErr='';pcOpen();return;}
  if(!E)return;pbKeep();
  if(k==='aadd'){if(E.allow.length<20)E.allow.push({k:'allow',nm:'',amt:0});pbCardDraw();const n=$('pbAn'+(E.allow.length-1));if(n)n.focus();return;}
  if(k==='qa'){const q=PB_QA.find(x=>x[0]===b.dataset.v);if(q&&E.allow.length<20)E.allow.push({k:'allow',nm:q[0],amt:q[1],nontax:q[2]||undefined,ord:q[3]?1:undefined});pbCardDraw();return;}
  if(k==='adel'){E.allow.splice(+b.dataset.i,1);pbCardDraw();return;}
  if(k==='ord'){const a=E.allow[+b.dataset.i];if(a){if(b.checked)a.ord=1;else delete a.ord;}pbPrev();return;}
  if(k==='nt'){const a=E.allow[+b.dataset.i];if(a){if(b.dataset.v)a.nontax=b.dataset.v;else delete a.nontax;}pbCardDraw();return;}
  if(k==='pct'){E.pct=+b.dataset.v;pbCardDraw();return;}
  if(k==='load'){const h=PB.hist[+b.dataset.i];if(h){PB.ed=Object.assign({ym:pbYm()},JSON.parse(JSON.stringify(h.data)));PB.ed.allow=PB.ed.allow||[];PB.ed.allow.forEach(a=>{if(a.nontax===true)a.nontax='all';});pbCardDraw();noticeMsg(`${h.ym} 기준을 불러왔습니다. 적용 시작 달을 정해 저장해 주세요.`);}return;}
  if(k==='save'){const m=$('pbM');if(!/^\d{4}-\d{2}$/.test(E.ym||'')){m.textContent='적용 시작 달을 입력해 주세요.';return;}if(E.allow.some(a=>!a.nm)){m.textContent='이름이 없는 수당이 있습니다. 이름을 넣거나 삭제해 주세요.';return;}if(new Set(E.allow.map(a=>a.nm)).size!==E.allow.length){m.textContent='같은 이름의 수당이 두 번 있습니다. 하나로 합쳐 주세요.';return;}if(E.kids>E.fam){m.textContent='자녀 수는 공제대상 가족 수보다 많을 수 없습니다.';return;}
    const u=apvU(PB.sel)||{};if(!await ask(`${u.nm||''}님의 급여 기준을 ${E.ym}부터 적용하시겠습니까?\n기본급 ${pyWon(E.base)}원 · 수당 ${E.allow.length}개`))return;b.disabled=true;
    const r=await gApi('POST','pay/emp',{rows:[Object.assign({uid:PB.sel,ym:E.ym},pbEmp())]});b.disabled=false;if(!r.ok){m.textContent=(r.bad&&r.bad[0]&&r.bad[0][1])||r.err||'저장하지 못했습니다.';return;}noticeMsg('급여 기준이 저장되었습니다.');pbSel(PB.sel);return;}});
window.__pb={PB,pbOpen,pcOpen};   // 시험용
