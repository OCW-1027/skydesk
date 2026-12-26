/* ── 3.129.1 G2 조직 개편 미리 보기 — 인사 관리 오른쪽 칸에서 지금 조직을 복사해 부서를 만들고 · 합치고 · 이름 변경하고 · 본부를 옮기고 · 사람을 옮겨 보는 연습판.
   실제 조직 · 인사 자료는 변경하지 않음. 결과는 비교표 · 확인할 점 · 변경 명단(CSV) · 「기안문」 결재로 넘김(승인 뒤 발령은 인사 담당이 기존 발령으로). 안은 이 회사 자료(DB.hrReorg)에 5개까지 저장 ── */
let HRO=null;
function hroPeople(){return (HM.rows||[]).filter(x=>!x.pool&&x.st!=='out');}
function hroInit(){const P=hroPeople(),D=new Map();(GS.depts||[]).forEach(d=>{if(d&&d.nm&&!d.del)D.set(d.nm,{nm:d.nm,hq:d.hq||'',head:d.head||'',o:d.nm});});
  P.forEach(x=>{if(x.dept&&!D.has(x.dept))D.set(x.dept,{nm:x.dept,hq:x.hq||'',head:'',o:x.dept});});
  HRO={d:[...D.values()],p:Object.fromEntries(P.map(x=>[x.uid,x.dept||''])),sel:'',chk:{},day:'',ttl:'',log:[],id:''};}
const hroD=nm=>HRO.d.find(x=>x.nm===nm),hroBefore=()=>{const o={};hroPeople().forEach(x=>{o[x.dept||'']=(o[x.dept||'']||0)+1;});return o;},hroAfter=()=>{const o={};Object.values(HRO.p).forEach(d=>{o[d]=(o[d]||0)+1;});return o;};
function hroLog(t){HRO.log.push(t);}
/* 변경 명단: 사람 이동(원래 부서 ≠ 새 부서) · 부서 변경 */
function hroMoves(){const P=hroPeople(),org=Object.fromEntries((GS.depts||[]).map(d=>[d.nm,d])),o=[];
  P.forEach(x=>{const to=HRO.p[x.uid],d=hroD(to);if(to==null)return;const from=x.dept||'',ren=d&&d.o===from&&d.nm!==from;if(to!==from)o.push({uid:x.uid,nm:x.nm,ttl:x.ttl||'',eno:x.eno||'',from,to,why:ren?'부서 이름 변경':'부서 이동'});});
  return o;}
function hroIssues(){const A=hroAfter(),I=[],heads={};HRO.d.forEach(d=>{const n=A[d.nm]||0;if(!n)I.push(d.nm+tL(': 인원 0명 — 폐지하거나 인원을 배치해 주세요',': no members — remove it or add people'));else if(n===1)I.push(d.nm+tL(': 1명 부서',': 1-person department'));if(n&&!d.head)I.push(d.nm+tL(': 부서장 없음',': no department head'));if(d.head){if(HRO.p[d.head]!==d.nm)I.push(d.nm+tL(`: 부서장(${hroNm(d.head)})이 다른 부서에 있음`,`: the head (${hroNm(d.head)}) is in another department`));(heads[d.head]=heads[d.head]||[]).push(d.nm);}if(n>40)I.push(d.nm+tL(`: ${n}명 — 한 부서장 관리 범위가 넓음(40명 초과)`,`: ${n} people — a wide span for one head (over 40)`));});
  Object.entries(heads).forEach(([u,L])=>{if(L.length>1)I.push(`${hroNm(u)}: ${L.join(' · ')} 부서장 겸직`);});return I;}
function hroNm(uid){const x=hroPeople().find(y=>y.uid===uid);return x?x.nm:uid;}
function hroOpen(){if(!HM.rows){noticeMsg('직원 명단을 불러온 뒤 다시 눌러 주세요.',1);return;}if(!HRO)hroInit();HM.sel='';HM.stOn=0;HM.card=null;document.querySelectorAll('#hmRows .hmrow').forEach(b=>b.classList.remove('sel'));hroDraw();}
function hroDraw(){const box=$('hmCard');if(!box||!HRO)return;const B=hroBefore(),A=hroAfter(),HQ=[...new Set(HRO.d.map(d=>d.hq).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko')),mv=hroMoves(),iss=hroIssues(),S=hroD(HRO.sel),saved=(DB.hrReorg||[]).filter(x=>x&&!x.del);
  const org=Object.fromEntries((GS.depts||[]).map(d=>[d.nm,d])),chg=d=>!d.o||d.o!==d.nm||(org[d.o]&&((org[d.o].hq||'')!==d.hq||(org[d.o].head||'')!==d.head))||(B[d.o]||0)!==(A[d.nm]||0);
  const gone=(GS.depts||[]).filter(d=>!d.del&&!HRO.d.some(x=>x.o===d.nm)).map(d=>d.nm);
  const tree=(HQ.length?HQ:['']).concat(HRO.d.some(d=>!d.hq)&&HQ.length?['']:[]).map(h=>`<div class="hrohq"><b>${esc(h||'본부 없음')}</b>${HRO.d.filter(d=>(d.hq||'')===h).sort((a,b)=>a.nm.localeCompare(b.nm,'ko')).map(d=>`<button class="hrod${HRO.sel===d.nm?' on':''}${chg(d)?' chg':''}" data-hro="sel" data-v="${esc(d.nm)}">${esc(d.nm)} <small>${d.o?(B[d.o]||0)+' → ':'새 · '}${A[d.nm]||0}명</small></button>`).join('')}</div>`).join('');
  const mem=S?hroPeople().filter(x=>HRO.p[x.uid]===S.nm).sort((a,b)=>(b.uid===S.head)-(a.uid===S.head)||a.nm.localeCompare(b.nm,'ko')):[];
  box.innerHTML=`<section class="mysec hro"><h4>조직 개편 미리 보기 <small class="msg">연습판 — 실제 조직 · 인사 자료는 바뀌지 않습니다</small></h4>
   <div class="ctacts"><button class="btn" data-hro="reset">지금 조직으로 다시</button><button class="btn" data-hro="save">이 안 저장</button>${saved.map(x=>`<span class="ssv"><button class="sch" data-hro="load" data-v="${esc(x.id)}">${esc(x.ttl||'개편안')}</button><button class="sch sx" data-hro="del" data-v="${esc(x.id)}" aria-label="${esc(x.ttl||'개편안')} 지우기">✕</button></span>`).join('')}</div>
   <div class="hrolay"><div class="hrotree">${tree}<div class="hronew"><input id="hroNew" placeholder="새 부서 이름" maxlength="40"><button class="btn sm" data-hro="add">새 부서</button></div></div>
   <div class="hroact">${S?`<h5>${esc(S.nm)} <small class="msg">${esc(S.hq||'본부 없음')} · ${A[S.nm]||0}명${S.o&&S.o!==S.nm?` · 원래 「${esc(S.o)}」`:''}${!S.o?' · 새 부서':''}</small></h5>
     <div class="sfr"><span class="lb">이름</span><input id="hroRen" value="${esc(S.nm)}" maxlength="40"><button class="btn sm" data-hro="ren">바꾸기</button></div>
     <div class="sfr"><span class="lb">본부</span>${HQ.map(h=>`<button class="sch${S.hq===h?' on':''}" data-hro="hq" data-v="${esc(h)}">${esc(h)}</button>`).join('')}<input id="hroHq" placeholder="새 본부" maxlength="40"><button class="btn sm" data-hro="hqn">옮기기</button></div>
     <div class="sfr"><span class="lb">합치기</span>${HRO.d.filter(d=>d.nm!==S.nm).map(d=>`<button class="sch" data-hro="merge" data-v="${esc(d.nm)}">→ ${esc(d.nm)}</button>`).join('')}</div>
     ${!(A[S.nm]||0)?`<div class="sfr"><button class="btn sm" data-hro="rm">이 부서 없애기</button></div>`:''}
     <h5>구성원 <small class="msg">선택한 사람을 다른 부서로 옮기거나 부서장으로 지정</small></h5>
     <div class="hromem">${mem.map(x=>`<label class="hrom"><input type="checkbox" data-hroc="${esc(x.uid)}"${HRO.chk[x.uid]?' checked':''}><b>${esc(x.nm)}</b> <small>${esc(x.ttl||'')}${x.dept!==S.nm&&x.dept!==S.o?` · 원래 ${esc(x.dept)}`:''}</small>${S.head===x.uid?'<span class="gwpill cw-ok nw">부서장</span>':`<button class="btn sm" data-hro="head" data-v="${esc(x.uid)}">부서장으로</button>`}</label>`).join('')||'<p class="msg">구성원이 없습니다.</p>'}</div>
     ${mem.length?`<div class="sfr"><span class="lb">선택한 사람 →</span>${HRO.d.filter(d=>d.nm!==S.nm).map(d=>`<button class="sch" data-hro="mv" data-v="${esc(d.nm)}">${esc(d.nm)}</button>`).join('')}</div>`:''}`:'<p class="msg">왼쪽에서 부서를 선택하세요. 부서 신설 · 통합 · 명칭 변경 · 본부 이동과 인원 이동을 검토할 수 있습니다.</p>'}</div></div>
   <h5>비교 <small class="msg">바뀐 줄만 진하게</small></h5><div class="hstw"><table class="mytbl hstbl" id="hroCmp"><thead><tr><th>본부</th><th>부서</th><th>지금</th><th>개편 뒤</th><th>차이</th><th>부서장</th></tr></thead><tbody>
   ${HRO.d.slice().sort((a,b)=>(a.hq+a.nm).localeCompare(b.hq+b.nm,'ko')).map(d=>{const b0=d.o?(B[d.o]||0):0,a1=A[d.nm]||0,c=chg(d);return `<tr class="${c?'hrochg':''}"><td>${esc(d.hq||'—')}</td><td>${esc(d.nm)}${d.o&&d.o!==d.nm?` <small class="msg">← ${esc(d.o)}</small>`:''}${!d.o?' <small class="msg">새</small>':''}</td><td>${d.o?b0:'–'}</td><td>${a1}</td><td>${a1-b0?(a1-b0>0?'+':'')+(a1-b0):'–'}</td><td>${d.head?esc(hroNm(d.head)):'<span class="msg">없음</span>'}</td></tr>`;}).join('')}
   ${gone.map(g=>`<tr class="hrochg"><td>${esc((org[g]||{}).hq||'—')}</td><td><s>${esc(g)}</s> <small class="msg">없어짐</small></td><td>${B[g]||0}</td><td>0</td><td>${B[g]?'−'+B[g]:'–'}</td><td></td></tr>`).join('')}</tbody></table></div>
   <h5>확인할 점</h5>${iss.length?`<ul class="hroiss">${iss.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="msg">확인할 점이 없습니다.</p>'}
   <h5>변경 명단 <small class="msg">사람 ${mv.length}명 이동${HRO.log.length?` · 작업 ${HRO.log.length}건`:''}</small></h5>
   ${mv.length?`<div class="hstw"><table class="mytbl hstbl" id="hroMv"><thead><tr><th>이름</th><th>직급</th><th>지금 부서</th><th>새 부서</th><th>구분</th></tr></thead><tbody>${mv.slice(0,300).map(x=>`<tr><td>${esc(x.nm)}</td><td>${esc(x.ttl)}</td><td>${esc(x.from)}</td><td>${esc(x.to)}</td><td>${x.why}</td></tr>`).join('')}</tbody></table></div>${mv.length>300?`<p class="msg">${mv.length}명 중 300명 표시 — CSV에는 전체</p>`:''}`:'<p class="msg">아직 옮긴 사람이 없습니다.</p>'}
   <div class="sfr"><span class="lb">시행일</span><input type="date" id="hroDay" value="${esc(HRO.day)}"><span class="lb">안 이름</span><input id="hroTtl" value="${esc(HRO.ttl)}" placeholder="예: 2027년 영업본부 개편안" maxlength="60"></div>
   <div class="ctacts"><button class="btn" data-hro="csv"${mv.length||HRO.log.length?'':' disabled'}>변경 명단 CSV</button><button class="btn pri" data-hro="apv"${mv.length||HRO.log.length?'':' disabled'}>기안문으로 결재 올리기</button></div>
   <p class="msg">결재가 끝나면 인사 담당이 시행일에 맞춰 사람별 발령(전보)과 조직도 변경을 실제로 반영합니다. 이 화면은 안을 만들고 비교 · 보고하는 데까지만 합니다.</p></section>`;}
function hroKeep(){if(!HRO)return;const d=$('hroDay'),t=$('hroTtl');if(d)HRO.day=d.value;if(t)HRO.ttl=t.value.trim();}
function hroName(v){v=String(v||'').trim();if(!v)return noticeMsg('부서 이름을 입력해 주세요.',1),'';if(v.length>40)return noticeMsg('부서 이름은 40자까지입니다.',1),'';if(hroD(v))return noticeMsg(`「${v}」 부서가 이미 있습니다.`,1),'';return v;}
function hroCsv(){const mv=hroMoves(),org=Object.fromEntries((GS.depts||[]).map(d=>[d.nm,d])),rows=mv.map(x=>[x.eno,x.nm,x.ttl,x.from,x.to,x.why,HRO.day||'']);
  HRO.d.forEach(d=>{const o=org[d.o];if(!d.o)rows.push(['','','',`(새 부서) ${d.nm}`,d.hq,'부서 신설',HRO.day||'']);else if(o&&(o.hq||'')!==d.hq)rows.push(['','','',d.nm,`${o.hq||'본부 없음'} → ${d.hq||'본부 없음'}`,'본부 이동',HRO.day||'']);});
  (GS.depts||[]).filter(d=>!d.del&&!HRO.d.some(x=>x.o===d.nm)).forEach(d=>rows.push(['','','',d.nm,'','부서 폐지 · 통합',HRO.day||'']));
  return {H:['사번','이름','직급','지금 부서','새 부서 · 본부','구분','시행일'],rows};}
function hroApv(){if(!($('pRq')&&canPage('rq')))return noticeMsg('기안 화면을 사용할 권한이 없습니다. 관리자에게 문의해 주세요.',1);hroKeep();
  const B=hroBefore(),A=hroAfter(),mv=hroMoves(),iss=hroIssues(),org=Object.fromEntries((GS.depts||[]).map(d=>[d.nm,d])),gone=(GS.depts||[]).filter(d=>!d.del&&!HRO.d.some(x=>x.o===d.nm)).map(d=>d.nm),P=x=>({t:'p',x:[x]}),b=[];
  const nw=HRO.d.filter(d=>!d.o).map(d=>d.nm),ren=HRO.d.filter(d=>d.o&&d.o!==d.nm).map(d=>`${d.o} → ${d.nm}`),hqm=HRO.d.filter(d=>d.o&&org[d.o]&&(org[d.o].hq||'')!==d.hq).map(d=>`${d.nm}(${org[d.o].hq||'본부 없음'} → ${d.hq||'본부 없음'})`),hd=HRO.d.filter(d=>d.o&&org[d.o]&&(org[d.o].head||'')!==d.head&&d.head).map(d=>`${d.nm}: ${hroNm(d.head)}`);
  b.push({t:'h2',x:['1. 개편 목적']},P('(개편 목적과 기대 효과를 입력해 주세요)'));
  b.push({t:'h2',x:['2. 개편 요약']},{t:'tbl',hd:1,x:[[['항목'],['내용']],[['시행일'],[HRO.day||'(미정)']],[['부서 수'],[`${(GS.depts||[]).filter(d=>!d.del).length}개 → ${HRO.d.length}개`]],[['신설'],[nw.join(', ')||'없음']],[['폐지 · 통합'],[gone.join(', ')||'없음']],[['이름 변경'],[ren.join(', ')||'없음']],[['본부 이동'],[hqm.join(', ')||'없음']],[['부서장 변경'],[hd.join(', ')||'없음']],[['인원 이동'],[`${mv.length}명`]]]});
  const R=HRO.d.slice().sort((a,c)=>(a.hq+a.nm).localeCompare(c.hq+c.nm,'ko')).map(d=>{const b0=d.o?(B[d.o]||0):0,a1=A[d.nm]||0;return [[d.hq||'—'],[d.nm+(d.o&&d.o!==d.nm?` (← ${d.o})`:d.o?'':' (신설)')],[d.o?String(b0):'–'],[String(a1)],[a1-b0?(a1-b0>0?'+':'')+(a1-b0):'–'],[d.head?hroNm(d.head):'없음']];}).concat(gone.map(g=>[[(org[g]||{}).hq||'—'],[g+' (폐지)'],[String(B[g]||0)],['0'],[B[g]?'−'+B[g]:'–'],['']]));
  b.push({t:'h2',x:['3. 부서별 인원']},{t:'tbl',hd:1,x:[[['본부'],['부서'],['지금'],['개편 뒤'],['차이'],['부서장']]].concat(R.slice(0,59))});
  if(mv.length)b.push({t:'h2',x:['4. 인원 이동 명단']},{t:'tbl',hd:1,x:[[['이름'],['직급'],['지금 부서'],['새 부서']]].concat(mv.slice(0,59).map(x=>[[x.nm],[x.ttl],[x.from],[x.to]]))}),mv.length>59?b.push(P(`외 ${mv.length-59}명 — 붙임 CSV 참고`)):0;
  b.push({t:'h2',x:[`${mv.length?5:4}. 검토 사항`]},{t:'ul',x:(iss.length?iss:['확인할 점 없음(부서장 · 인원 · 겸직 기준)']).slice(0,30).map(x=>[x])});
  b.push(P('승인되면 시행일에 맞춰 사람별 발령(전보)과 조직도 변경을 반영하겠습니다.'));
  const C=hroCsv(),q=v=>/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':String(v),fn=dlNm(`조직개편안_${HRO.day||'시행일미정'}.csv`),file=new File(['\ufeff'+[C.H].concat(C.rows).map(r=>r.map(q).join(',')).join('\r\n')],fn,{type:'text/csv'});
  RQ.pend={form:'f_gian',miss:'「기안문」 양식이 없거나 숨겨져 있습니다. 양식 관리에서 확인해 주세요.',ttl:`[품의] ${HRO.ttl||'조직 개편안'}${HRO.day?' — '+HRO.day+' 시행':''}`.slice(0,80),files:[file],data:{body:{body:{b},att:`조직 개편 변경 명단(${fn}) 1부`}}};go('rq');}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-hro]');if(!b||!b.closest('#pHrm'))return;const k=b.dataset.hro,v=b.dataset.v;
  if(k==='open')return hroOpen();if(!HRO)return;hroKeep();
  if(k==='sel'){HRO.sel=v;HRO.chk={};return hroDraw();}
  if(k==='reset'){if(!await ask('지금까지 변경한 내용을 버리고 지금 조직으로 다시 시작하시겠습니까?'))return;hroInit();return hroDraw();}
  if(k==='add'){const n=hroName(($('hroNew')||{}).value);if(!n)return;const S=hroD(HRO.sel);HRO.d.push({nm:n,hq:S?S.hq:'',head:'',o:''});HRO.sel=n;hroLog(`신설 ${n}`);return hroDraw();}
  const S=hroD(HRO.sel);if(!S&&k!=='save'&&k!=='load'&&k!=='del'&&k!=='csv'&&k!=='apv')return;
  if(k==='ren'){const n=String(($('hroRen')||{}).value||'').trim();if(n===S.nm)return;const ok=hroName(n);if(!ok)return;Object.keys(HRO.p).forEach(u=>{if(HRO.p[u]===S.nm)HRO.p[u]=ok;});hroLog(`이름 ${S.nm} → ${ok}`);S.nm=ok;HRO.sel=ok;return hroDraw();}
  if(k==='hq'||k==='hqn'){const h=k==='hq'?v:String(($('hroHq')||{}).value||'').trim();if(!h)return noticeMsg('본부 이름을 입력해 주세요.',1);if(h===S.hq)return;hroLog(`본부 ${S.nm}: ${S.hq||'없음'} → ${h}`);S.hq=h;return hroDraw();}
  if(k==='merge'){const T=hroD(v);if(!T||!await ask(`「${S.nm}」 인원 ${hroAfter()[S.nm]||0}명을 「${T.nm}」로 합치고 「${S.nm}」를 없애시겠습니까?`))return;Object.keys(HRO.p).forEach(u=>{if(HRO.p[u]===S.nm)HRO.p[u]=T.nm;});if(!T.head&&S.head)T.head=S.head;HRO.d=HRO.d.filter(d=>d!==S);hroLog(`통합 ${S.nm} → ${T.nm}`);HRO.sel=T.nm;return hroDraw();}
  if(k==='rm'){if(hroAfter()[S.nm])return;HRO.d=HRO.d.filter(d=>d!==S);hroLog(`폐지 ${S.nm}`);HRO.sel='';return hroDraw();}
  if(k==='head'){S.head=v;hroLog(`부서장 ${S.nm}: ${hroNm(v)}`);return hroDraw();}
  if(k==='mv'){const ids=Object.keys(HRO.chk).filter(u=>HRO.chk[u]&&HRO.p[u]===S.nm);if(!ids.length)return noticeMsg('이동할 직원을 먼저 선택하세요.',1);ids.forEach(u=>{HRO.p[u]=v;if(S.head===u)S.head='';});hroLog(`이동 ${ids.length}명 ${S.nm} → ${v}`);HRO.chk={};return hroDraw();}
  if(k==='save'){const L=DB.hrReorg||(DB.hrReorg=[]),live=L.filter(x=>x&&!x.del);const ttl=HRO.ttl||`개편안 ${new Date().toISOString().slice(0,10)}`,ex=HRO.id&&L.find(x=>x.id===HRO.id&&!x.del);if(!ex&&live.length>=5)return noticeMsg('개편안은 5개까지 저장합니다. 사용하지 않는 안을 삭제한 뒤 저장해 주세요.',1);
    const rec={id:ex?ex.id:'ro'+Date.now().toString(36),ttl,day:HRO.day,d:JSON.parse(JSON.stringify(HRO.d)),p:Object.assign({},HRO.p),log:HRO.log.slice(-200),t:Date.now()};if(ex)Object.assign(ex,rec);else L.push(rec);HRO.id=rec.id;HRO.ttl=ttl;dirty();noticeMsg(`「${ttl}」을 저장했습니다.`);return hroDraw();}
  if(k==='load'){const x=(DB.hrReorg||[]).find(y=>y.id===v&&!y.del);if(!x)return;HRO={d:JSON.parse(JSON.stringify(x.d)),p:Object.assign({},x.p),sel:'',chk:{},day:x.day||'',ttl:x.ttl||'',log:(x.log||[]).slice(),id:x.id};const now=new Set(hroPeople().map(y=>y.uid));Object.keys(HRO.p).forEach(u=>{if(!now.has(u))delete HRO.p[u];});hroPeople().forEach(y=>{if(!(y.uid in HRO.p))HRO.p[y.uid]=y.dept||'';});return hroDraw();}
  if(k==='del'){const x=(DB.hrReorg||[]).find(y=>y.id===v);if(x&&await ask(`「${x.ttl}」 안을 삭제하시겠습니까?`)){x.del=1;dirty();if(HRO.id===v)HRO.id='';}return hroDraw();}
  if(k==='csv'){const C=hroCsv();admCSV(`조직개편안_${HRO.day||'시행일미정'}.csv`,C.H,C.rows);return;}
  if(k==='apv')return hroApv();
});
document.addEventListener('change',e=>{const c=e.target.closest('[data-hroc]');if(c&&HRO)HRO.chk[c.dataset.hroc]=c.checked;});
