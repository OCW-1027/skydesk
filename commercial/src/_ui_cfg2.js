/* ═════════ 설정 — 부서별 기준(빌드 3.28.0): 공통 · 영업 · 기획 · 운항 · 운송. 부서 기준은 관리자만 보고 수정 ═════════ */
const CFGD={v:'com',rst:''},CFGD_SEC={com:'pData',sal:'pCfgSal',pln:'pCfgPln',ops:'pCfg',tra:'pCfgTra',mgt:'pCfgMgt'};
function cfgAdm(){return myRole()==='A';}
function cfgDeptShow(v){if(v)CFGD.v=v;const adm=cfgAdm();if(!CFGD_SEC[CFGD.v]||(!adm&&CFGD.v!=='com'))CFGD.v='com';
  document.querySelectorAll('#cfgDept button').forEach(b=>{b.hidden=b.dataset.v!=='com'&&!adm;b.setAttribute('aria-pressed',String(b.dataset.v===CFGD.v));});
  for(const k in CFGD_SEC){const e=$(CFGD_SEC[k]);if(e)e.hidden=k!==CFGD.v;}
  $('cfgDeptMsg').textContent=adm?'영업 · 기획 · 운항 · 운송 · 경영은 부서별 기준입니다. 관리자만 보고 수정하며, 저장하면 팀에 공유됩니다.':'부서별 기준(영업 · 기획 · 운항 · 운송 · 경영)은 관리자만 볼 수 있습니다.';
  if(CFGD.v==='sal')cfgHmRender('sal','cfgHmSal');else if(CFGD.v==='pln')cfgHmRender('pln','cfgHmPln');else if(CFGD.v==='tra'){cfgSkpRender();cfgRtkOpen();cfgHmRender('ops','cfgHmTra');}else if(CFGD.v==='mgt')cfgMgtRender();}
/* 다른 화면에서 설정의 한 곳으로 바로 감 */
function cfgOpen(dept,id){go('cfg');cfgDeptShow(dept);if(id)setTimeout(()=>{const e=$(id);if(e)e.scrollIntoView({block:'start'});},60);}
/* 설정 안의 「○○ 기준을 정하는 다른 곳」 바로가기 */
function cfgGoLink(v){const i=v.indexOf(':'),pg=i<0?v:v.slice(0,i),sub=i<0?'':v.slice(i+1);
  if(CFGD_SEC[pg]){cfgDeptShow(pg);window.scrollTo(0,0);return;}
  if(pg==='team'){openTeam(sub||'link');return;}
  go(pg);setTimeout(()=>{try{
    if(pg==='dash'&&sub){const b=document.querySelector(`#dsTab button[data-v="${sub}"]`);if(b&&!b.hidden)b.click();}
    else if(pg==='fare'&&sub==='cfg'){if($('svCfg').hidden)$('svCfgBtn').click();$('svCfg').scrollIntoView({block:'start'});}
    else if(pg==='net'&&sub){const b=document.querySelector(`#ntTab button[data-v="${sub}"]`);if(b)b.click();}
    else if(pg==='sft'&&sub){const b=document.querySelector(`#sfTab button[data-v="${sub}"]`);if(b)b.click();}}catch(e){}},80);}

/* ── 홈 「확인 필요」 항목: 끄기 · 기본 중요도(stc|hm) ── */
function hmCfg(){const v=dbVer(),c=hmCfg.c;if(c&&c.v===v)return c;let off={},sv={};try{const r=stRec('stc','hm'),x=r&&r.v;if(x){off=x.off||{};sv=x.sv||{};}}catch(e){}return hmCfg.c={v,off,sv};}
function hmSvOf(c){const x=hmCfg().sv[c];return x!=null&&HMSV[x]?+x:HMCAT[c][1];}
function cfgHmRender(role,id){const el=$(id);if(!el)return;const H=hmCfg(),ks=Object.keys(HMCAT).filter(c=>HMCAT[c][2]===role);
  el.innerHTML=`<div class="tscroll"><table class="slt cfghm"><tr><th>항목</th><th>사용</th><th>기본 중요도</th></tr>${ks.map(c=>`<tr><td class="l">${HMCAT[c][0]}</td><td class="c"><input type="checkbox" data-hmon="${c}" aria-label="${HMCAT[c][0]} 사용" ${H.off[c]?'':'checked'}></td><td><select data-hmsv="${c}" aria-label="${HMCAT[c][0]} 중요도" ${H.off[c]?'disabled':''}>${[2,1,0].map(i=>`<option value="${i}"${hmSvOf(c)===i?' selected':''}>${HMSV[i]}${i===HMCAT[c][1]?' (기본)':''}</option>`).join('')}</select></td></tr>`).join('')}</table></div><p class="msg">끈 항목은 모든 사용자의 홈 「확인 필요」 · 아침 브리핑 · 「이상 없음」 목록에서 제외됩니다. 기한이 오늘인 정기 업무처럼 상황에 따라 중요도가 정해지는 항목은 그 규칙을 따릅니다.</p>`;}
function cfgHmSave(e){const t=e.target,c=t.dataset.hmon||t.dataset.hmsv;if(!c||!HMCAT[c]||!cfgAdm())return;const H=hmCfg(),off=Object.assign({},H.off),sv=Object.assign({},H.sv);
  if(t.dataset.hmon){if(t.checked)delete off[c];else off[c]=1;}else{const v=+t.value;if(v===HMCAT[c][1])delete sv[c];else sv[c]=v;}
  stPut('stc','hm',{v:{off,sv}});cfgDeptShow();noticeMsg(t.dataset.hmon?(t.checked?`「${HMCAT[c][0]}」을 다시 사용합니다.`:`「${HMCAT[c][0]}」을 홈에서 제외했습니다.`):'기본 중요도를 저장했습니다.');try{todoBadge();}catch(x){}}

/* ── 운송 지표 기준(stc|skp): 정시 기준 · 지연 코드 입력 대상 · 지점 책임 코드 · 허용 분 · 목표 · 성과 배점과 구간 ── */
function cfgSkpRender(){const el=$('cfgSkp');if(!el)return;const C=skpCfg(),bi=(k,i)=>`<input type="number" step="any" data-skb="${k}" data-i="${i}" value="${C.b[k][i]}" aria-label="${SKPN[k][0]} ${SKPG[i]}">`;
  el.innerHTML=`<div class="fields"><label class="fld fnum"><span>정시 기준 — 지연 몇 분 미만이면 정시</span><input type="number" id="skpOt" min="1" max="60" value="${C.ot}"></label><label class="fld fnum"><span>지연 코드 입력 대상 — 지연 몇 분 이상</span><input type="number" id="skpDc" min="1" max="60" value="${C.dc}"></label><label class="fld fnum"><span>지상 원인 정시율 목표(%)</span><input type="number" id="skpTg" step="any" value="${C.tg}"></label></div>
    <div class="fields"><label class="fld"><span>지점 책임 지연 코드(범위 · 쉼표, 예: 11-19,31-39)</span><input type="text" id="skpCodes" value="${esc(C.codes)}"></label><label class="fld fnum"><span>지점 책임 허용(분) — 넘으면 지상 원인 지연</span><input type="number" id="skpTh" min="0" value="${C.th}"></label></div>
    <h4 class="cfgh4">지점 성과 — 항목별 배점과 등급 구간 <small>배점 0 = 평가에서 뺌</small></h4>
    <div class="srscr"><table class="slt skpt"><tr><th>항목</th><th>배점</th><th>S</th><th>A</th><th>B</th><th>C</th><th>방향</th></tr>${Object.keys(SKPN).map(k=>`<tr><td class="l">${SKPN[k][0]}(${SKPN[k][1]})</td><td><input type="number" min="0" data-skw="${k}" value="${C.w[k]}" aria-label="${SKPN[k][0]} 배점"></td>${[0,1,2,3].map(i=>`<td>${bi(k,i)}</td>`).join('')}<td class="c">${SKPN[k][2]?'이상':'이하'}</td></tr>`).join('')}</table></div>
    <div class="fields"><button class="btn pri" id="skpSave">저장</button><button class="btn" id="skpReset">기본값으로</button><span class="msg" id="skpMsg">기본값은 예시입니다(정시 D15 · 지연 코드는 15분 이상 지연 편 · 지점 책임 코드 11~19 · 31~39, 5분). 회사 기준에 맞게 수정해 사용하세요. 저장하면 모든 지점과 화면에 같은 기준이 쓰입니다.</span></div>`;}
async function cfgSkpClick(e){if(!cfgAdm())return;
  if(e.target.id==='skpReset'){if(!(await ask('운송 지표 기준을 기본값으로 되돌리시겠습니까?\n(정시 D15 · 지연 코드 15분 이상 · 지점 책임 11-19,31-39 · 5분 · 목표 98% · 기본 배점과 구간)')))return;stDel('stc','skp');cfgSkpRender();noticeMsg('운송 지표 기준을 기본값으로 되돌렸습니다.');return;}
  if(e.target.id!=='skpSave')return;const M=$('skpMsg'),iv=id=>Math.round(+$(id).value),ot=iv('skpOt'),dc=iv('skpDc');
  if(!(ot>=1&&ot<=60)||!(dc>=1&&dc<=60)){M.textContent='정시 기준과 지연 코드 입력 대상은 1 ~ 60분으로 입력해 주세요.';return;}
  const v={ot,dc,th:Math.max(0,+$('skpTh').value||0),codes:$('skpCodes').value.trim(),tg:+$('skpTg').value||0,w:{},b:{}};if(!trRespSet(v).size){M.textContent='지점 책임 지연 코드를 「11-19,31-39」처럼 입력해 주세요.';return;}
  for(const k in SKPN){v.w[k]=Math.max(0,+document.querySelector(`#cfgSkp [data-skw="${k}"]`).value||0);v.b[k]=[0,1,2,3].map(i=>+document.querySelector(`#cfgSkp [data-skb="${k}"][data-i="${i}"]`).value);const b=v.b[k],up=SKPN[k][2];if(b.some(x=>!isFinite(x))||[0,1,2].some(i=>up?b[i]<b[i+1]:b[i]>b[i+1])){M.textContent=`${SKPN[k][0]}: S → C 순서로 ${up?'큰 값부터 작은 값':'작은 값부터 큰 값'}까지 입력해 주세요.`;return;}}
  if(!Object.values(v.w).some(x=>x>0)){M.textContent='배점을 하나 이상 입력해 주세요.';return;}
  stPut('stc','skp',{v});cfgSkpRender();noticeMsg(`운송 지표 기준을 저장했습니다(정시 D${ot}).`);try{todoBadge();}catch(x){}}

/* ── 정기 업무 등록(rtk) — 관리자: 추가 · 수정 · 삭제 · 예시 묶음 ── */
function cfgRtkOpen(){const stn=Object.keys(DB.stn).sort((a,b)=>(DB.stn[b].kr||0)-(DB.stn[a].kr||0)||(a<b?-1:1));
  if(!CFGD.rst||!DB.stn[CFGD.rst])CFGD.rst=(DB.stn[RTK.st]?RTK.st:'')||(myStn()||[])[0]||(rtkAll('').find(t=>DB.stn[t.stn])||{}).stn||stn[0]||'';
  $('cfgRtkStn').innerHTML=stn.map(s=>`<option value="${s}"${s===CFGD.rst?' selected':''}>${s} ${esc(DB.stn[s].n)}</option>`).join('');rtkEdRender();}
function rtkEdRender(){const el=$('cfgRtk');if(!el||$('pCfgTra').hidden)return;const st=CFGD.rst,all=rtkAll(st),can=cfgAdm(),dis=can?'':'disabled';
  const dom=t=>`<select data-f="dom" ${dis}>${Array.from({length:31},(_,i)=>`<option value="${i+1}"${String(t.dom||1)===String(i+1)?' selected':''}>${i+1}일</option>`).join('')}<option value="L"${t.dom==='L'?' selected':''}>말일</option></select>`;
  const base=t=>t.cyc==='D'?'<span class="msg">–</span>':t.cyc==='W'?`<select data-f="dow" ${dis}>${[1,2,3,4,5,6,7].map(w=>`<option value="${w}"${(+t.dow||1)===w?' selected':''}>${DOWK[w]}요일</option>`).join('')}</select>`:t.cyc==='M'?dom(t):t.cyc==='1'?`<input type="date" data-f="dt" value="${esc(t.dt||'')}" ${dis}>`:`<select data-f="mon" ${dis}>${Array.from({length:t.cyc==='Q'?3:t.cyc==='H'?6:12},(_,i)=>`<option value="${i+1}"${(+t.mon||1)===i+1?' selected':''}>${t.cyc==='Y'?(i+1)+'월':(i+1)+'째 달'}</option>`).join('')}</select> ${dom(t)}`;
  const L=all.slice().sort((x,y)=>RTK_CAT.indexOf(x.cat)-RTK_CAT.indexOf(y.cat)||x.nm.localeCompare(y.nm)),hasS=L.some(t=>t.smp);
  el.innerHTML=`<p class="msg">${esc(st)} 지점의 정기 업무입니다. 「대상」을 「전 지점」으로 두면 모든 지점의 할 일에 함께 표시됩니다. 알림은 기한 며칠 전부터 홈 「확인 필요」에 올릴지를 뜻합니다(비우면 주기별 기본값). 수정하면 바로 저장되고 팀에 공유됩니다. 완료 기록은 「운송 → 정기 업무」에서 그 지점 담당자가 합니다.</p>
    <div class="tscroll rtkscr"><table class="slt rtke"><tr><th>업무</th><th>구분</th><th>대상</th><th>주기</th><th>기준일</th><th>알림(일 전)</th><th>담당</th><th>메모</th><th></th></tr>${L.map(t=>`<tr data-rt="${esc(t.id)}"><td><input data-f="nm" value="${esc(t.nm)}" style="width:190px" aria-label="업무 이름" ${dis}></td><td><select data-f="cat" ${dis}>${RTK_CAT.map(c=>`<option${c===t.cat?' selected':''}>${c}</option>`).join('')}</select></td><td><select data-f="stn" ${dis}><option value="${esc(st)}"${t.stn!=='*'?' selected':''}>${esc(st)}</option><option value="*"${t.stn==='*'?' selected':''}>전 지점</option></select></td><td><select data-f="cyc" ${dis}>${Object.keys(RTK_CYC).map(c=>`<option value="${c}"${c===t.cyc?' selected':''}>${RTK_CYC[c]}</option>`).join('')}</select></td><td class="nw">${base(t)}</td><td><input type="number" min="0" max="90" data-f="lead" value="${t.lead!=null&&t.lead!==''?t.lead:''}" placeholder="${RTK_LEAD[t.cyc]||0}" style="width:64px" aria-label="알림 일수" ${dis}></td><td><input data-f="who" value="${esc(t.who||'')}" style="width:90px" aria-label="담당" ${dis}></td><td><input data-f="memo" value="${esc(t.memo||'')}" style="width:170px" aria-label="메모" ${dis}></td><td class="c"><button class="btn sm danger" data-rtx="${esc(t.id)}" ${dis}>삭제</button></td></tr>`).join('')||'<tr><td colspan="9" class="c">등록한 업무가 없습니다. 「업무 추가」로 등록하거나 예시 업무를 추가한 후 수정해 사용하세요.</td></tr>'}</table></div>
    <div class="fields"><button class="btn pri" id="rtkAdd" ${dis}>업무 추가</button><button class="btn" data-rtsm="1" ${dis}>운송 기본 세트 추가(예시)</button>${hasS?`<button class="btn" id="rtkSmpClr" ${dis}>예시 묶음 삭제</button>`:''}<button class="btn" data-rtview="1">정기 업무 화면 보기</button><span class="msg" id="rtkMsg"></span></div>`;}
function rtkEdAfter(){rtkEdRender();try{todoBadge();}catch(x){}try{rtkBadge();}catch(x){}}
async function cfgRtkClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset,st=CFGD.rst;
  if(d.rtview){RTK.st=st;RTK.v='todo';go('rtk');return;}if(!cfgAdm())return;
  if(d.rtsm){const n=rtkSample(st);rtkEdAfter();noticeMsg(n?`예시 업무 ${n}개를 추가했습니다. 회사 업무에 맞게 수정해 사용하세요.`:'예시 묶음이 이미 추가되어 있습니다.');return;}
  if(b.id==='rtkAdd'){const id='T'+Date.now().toString(36);planSave('rtk',id,{id,nm:'새 업무',cat:'운송',cyc:'M',dom:1,stn:st,from:today()});dirty();rtkEdAfter();const i=document.querySelector(`#cfgRtk [data-rt="${id}"] [data-f="nm"]`);if(i){i.focus();i.select();}return;}
  if(b.id==='rtkSmpClr'){if(!(await ask('예시로 추가한 정기 업무를 삭제하시겠습니까?\n추가한 후 수정한 업무와 직접 추가한 업무는 유지됩니다.')))return;let n=0;for(const t of rtkAll(st))if(t.smp){planSave('rtk',t.id,{id:t.id,del:1});n++;}dirty();rtkEdAfter();noticeMsg(`예시 업무 ${n}개를 삭제했습니다.`);return;}
  if(d.rtx){const t=DB.rtk[d.rtx];if(!t||!(await ask(`「${t.nm}」 업무를 삭제하시겠습니까? (완료 기록은 남습니다)`)))return;planSave('rtk',t.id,{id:t.id,del:1});dirty();rtkEdAfter();return;}}
function cfgRtkChange(e){if(!cfgAdm())return;const tr=e.target.closest('[data-rt]'),f=e.target.dataset.f;if(!tr||!f)return;const t=Object.assign({},DB.rtk[tr.dataset.rt]);if(!t.id)return;let v=e.target.value;
  if(f==='nm'){v=v.trim();if(!v){$('rtkMsg').textContent='업무 이름은 비울 수 없습니다.';e.target.value=t.nm;return;}}if(f==='lead')v=v===''?'':Math.max(0,Math.min(90,Math.round(+v||0)));if(f==='dow'||f==='mon')v=+v;if(f==='dom'&&v!=='L')v=+v;if(f==='who'||f==='memo')v=v.trim();
  t[f]=v;if(f==='cyc'){delete t.lead;if(v==='1'&&!t.dt)t.dt=today();}delete t.smp;if(f!=='nm'&&f!=='who'&&f!=='memo'&&f!=='cat'&&f!=='lead')t.from=today();   // 주기 · 기준일을 변경하면 오늘부터 다시 셈
  planSave('rtk',t.id,t);dirty();if(f==='cyc'||f==='stn')rtkEdRender();else $('rtkMsg').textContent='저장했습니다.';try{todoBadge();}catch(x){}try{rtkBadge();}catch(x){}}

function cfgWire(){$('cfgDept').addEventListener('click',e=>{const b=e.target.closest('button');if(b)cfgDeptShow(b.dataset.v);});
  $('pgCfg').addEventListener('click',e=>{const b=e.target.closest('[data-cfgo]');if(b)cfgGoLink(b.dataset.cfgo);});
  ['cfgHmSal','cfgHmPln','cfgHmTra'].forEach(id=>$(id).addEventListener('change',cfgHmSave));
  $('cfgSkp').addEventListener('click',cfgSkpClick);
  $('cfgRtkStn').addEventListener('change',e=>{CFGD.rst=e.target.value;rtkEdRender();});
  $('cfgRtk').addEventListener('click',cfgRtkClick);$('cfgRtk').addEventListener('change',cfgRtkChange);}
