/* ── 매출 암호 잠금(화면) ── */
const rv={busy:false,pend:0,sigU:0};
const rvForce=()=>{HS.wrote={};HS.full=true;salesFlag(true);};   // 잠금 상태가 바뀌면 이 PC 저장분과 내 공유 파일을 모두 다시 씀
async function rvBoot(){try{const raw=await Store.get('rvk');if(raw&&!(await rvUse(raw)))await Store.set('rvk',null);}catch(e){}
  try{await rvSync();const R=await rvPass();rv.pend=R.pend;}catch(e){}rv.sigU=(rvCfg()||{}).u||0;}
// 동기화 · 가져오기 뒤에 부름: 받은 잠금 설정을 반영하고 잠긴 값은 풀거나 잠금
async function rvAfter(){const u0=rv.sigU,c=rvCfg();try{await rvSync();const R=await rvPass();rv.pend=R.pend;if(R.sealed||R.opened||R.purged)clearTimeout(saveT),saveT=setTimeout(saveNow,300);}catch(e){}
  rv.sigU=(c||{}).u||0;if(rv.sigU!==u0){rvForce();fillRev();if(!$('team').hidden)renderTeam();return true;}return false;}
function renderRv(){const c=rvCfg(),on=rvOn(),adm=myRole()==='A',has=!!RVK,ok=!!SUB(),st=$('rvState');
  st.textContent=!ok?'이 화면에서는 사용할 수 없습니다(PC 파일로 열어 주세요)':!on?'꺼짐 — 매출이 암호화되지 않은 상태로 저장됩니다':has?'켜짐 · 이 PC는 잠금 해제됨':'켜짐 · 이 PC는 잠김(매출이 표시되지 않습니다)';st.className='msg '+(on?(has?'st-ok':'st-nn'):'');
  const show=(id,v)=>{$(id).hidden=!v;};
  show('rvP1W',ok&&(!on?adm:true));show('rvP2W',ok&&adm&&(!on||has));show('rvKeepW',ok&&on&&!has);
  $('rvP1L').textContent=!on?'새 암호(8자 이상)':has?'변경할 새 암호(8자 이상)':'암호';
  show('rvGo',ok&&((!on&&adm)||(on&&!has)));$('rvGo').textContent=!on?'잠금 설정':'잠금 해제(이 PC에서 매출 보기)';
  show('rvChg',ok&&on&&has&&adm);show('rvLock',on&&has);show('rvOffBtn',ok&&on&&has&&adm);
  $('rvInfo').textContent=i18nMsgL(!on?(adm?'':'잠금을 켜는 것은 관리자만 할 수 있습니다.'):`${c.by?c.by+' · ':''}${new Date(c.u).toLocaleDateString('ko-KR')}에 설정`+(rv.pend?` · 암호를 입력하기 전까지 내가 입력한 매출 ${rv.pend}건은 공유되지 않고 이 PC에만 남습니다`:''));}
async function rvRun(msg,fn){if(rv.busy)return;rv.busy=true;const m=$('rvMsg');m.textContent=msg;try{await fn(m);}catch(e){m.textContent=e&&e.message==='nocrypto'?'이 화면에서는 암호 기능을 사용할 수 없습니다. PC에 저장한 프로그램 파일을 크롬이나 엣지로 열어 주세요.':'처리하지 못했습니다. 다시 시도해 주세요.';}finally{rv.busy=false;$('rvP1').value='';$('rvP2').value='';renderRv();}}
async function rvDone(){const R=await rvPass();rv.pend=R.pend;rv.sigU=(rvCfg()||{}).u||0;rvForce();fillRev();dirty();refresh();if(!$('entry').hidden)renderEntry();renderChx();return R;}
function rvInit(){
  $('rvGo').addEventListener('click',async()=>{const p=$('rvP1').value,on=rvOn();
    if(!on){if(myRole()!=='A')return;if(['chx','grp','tgt'].some(recOn)){$('rvMsg').textContent=tL('금액이 있는 기록을 서버에서 함께 사용하는 동안에는 암호 잠금을 사용할 수 없습니다. 서버의 금액은 매출 권한이 있는 직원에게만 전달됩니다.','The password lock is not available while records with amounts are shared from the server. Amounts on the server are sent only to staff with revenue permission.');return;}if(p.length<8){$('rvMsg').textContent='암호는 8자 이상으로 입력해 주세요.';return;}if(p!==$('rvP2').value){$('rvMsg').textContent='입력한 두 암호가 일치하지 않습니다.';return;}
      if(!(await ask('매출 암호 잠금을 켜시겠습니까?\n매출 · 평균운임 · 부가매출 · 전세 계약 금액 · 목표 매출이 암호화되어 저장되며, 암호를 입력한 사람의 화면에만 표시됩니다.\n암호를 분실하면 잠긴 값은 복구할 수 없습니다. 암호는 별도로 보관해 두세요.')))return;
      await rvRun('잠그는 중…',async m=>{const raw=await rvSetup(p);try{await Store.set('rvk',raw);}catch(e){}const R=await rvDone();m.textContent=`잠금을 켰습니다 — ${R.sealed}건을 암호화했습니다. 이 PC는 잠금 해제 상태로 유지됩니다(「이 PC 재잠금」으로 다시 잠글 수 있음). 매출을 조회하거나 입력할 직원에게 암호를 알려 주세요.`;});}
    else{if(!p){$('rvMsg').textContent='암호를 입력해 주세요.';return;}const keep=$('rvKeep').checked;
      await rvRun('잠금 해제 중…',async m=>{const raw=await rvUnlock(p);if(!raw){m.textContent='암호가 일치하지 않습니다.';return;}try{await Store.set('rvk',keep?raw:null);}catch(e){}const R=await rvDone();m.textContent=`잠금을 해제했습니다 — 매출 ${R.opened}건을 불러왔습니다${R.sealed?`, 이 PC에만 있던 ${R.sealed}건을 잠가 공유합니다`:''}${R.fail?`. ${R.fail}건은 예전 키로 잠긴 값이라 읽지 못했습니다`:''}.${keep?'':' 프로그램을 닫으면 다시 잠깁니다.'}`;});}});
  $('rvChg').addEventListener('click',async()=>{const p=$('rvP1').value;if(p.length<8){$('rvMsg').textContent='새 암호를 8자 이상으로 입력해 주세요.';return;}if(p!==$('rvP2').value){$('rvMsg').textContent='입력한 두 암호가 일치하지 않습니다.';return;}
    await rvRun('변경 중…',async m=>{const raw=await rvSetup(p,RVRAW);try{if(await Store.get('rvk'))await Store.set('rvk',raw);}catch(e){}rv.sigU=rvCfg().u;HS.admSig='';dirty();m.textContent='암호를 변경했습니다. 잠긴 값은 그대로 유지되며, 다른 사용자는 다음부터 새 암호로 잠금을 해제합니다. 「이 PC에서는 다음부터 묻지 않기」를 선택해 둔 PC에서는 계속 조회할 수 있습니다.';});});
  $('rvLock').addEventListener('click',async()=>{await rvRun('잠그는 중…',async m=>{await rvPass();await saveNow();rvForget();try{await Store.set('rvk',null);}catch(e){}
    for(const [r,F] of rvRecs())if(r.x&&RVS.get(r)&&RVS.get(r)!=='!'){for(const f of F)delete r[f];RVS.delete(r);}   // 화면 메모리의 풀린 값도 삭제(잠긴 값 x는 남음)
    fillRev();refresh();if(!$('entry').hidden)renderEntry();renderChx();m.textContent='이 PC를 다시 잠갔습니다. 매출을 조회하려면 암호를 입력해야 합니다.';});});
  $('rvOffBtn').addEventListener('click',async()=>{if(!(await ask('매출 암호 잠금을 끄시겠습니까?\n잠겨 있던 매출의 암호화가 모두 해제되어 이전처럼 그대로 저장 · 공유됩니다.')))return;
    await rvRun('잠금 해제 중…',async m=>{await rvPass();if(!rvOff()){m.textContent='먼저 이 PC에서 암호로 잠금을 해제해야 합니다.';return;}try{await Store.set('rvk',null);}catch(e){}HS.admSig='';const R=await rvDone();m.textContent=`잠금을 껐습니다 — ${R.opened}건의 암호화를 해제했습니다. 다른 사용자의 PC에도 다음 동기화 때 반영됩니다.`;});});
}

/* ── 변경 이력 ── */
const hs={l:null,f:''};
const hTime=t=>{if(!t)return '–';const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+':'+pad(d.getMinutes());};
const hName=f=>(CSV_ALIAS[f]||[f])[0]+(f==='tg'?'(%)':f==='fr'?'(원)':''),hVal=(f,v)=>v==null?'<span class="msg">(비어 있음)</span>':f==='fr'||f==='rev'||f==='anc'?Math.round(v).toLocaleString()+'원':f==='tg'?v+'%':Number(v).toLocaleString();
function openHist(l){hs.l=l;hs.f='';$('histDlg').hidden=false;renderHist();}
function closeHist(){$('histDlg').hidden=true;hs.l=null;}
function renderHist(msg){const l=hs.l;if(!l)return;const all=histOf(l.id),fs=[...new Set(all.map(e=>e.f))].sort((a,b)=>SALESF.indexOf(a)-SALESF.indexOf(b)),xs=hs.f?all.filter(e=>e.f===hs.f):all,ed=canEdit(l.from,l.to)&&recCan('bkg'),cur=enteredRec(l)||{};
  $('histBox').innerHTML=`<div class="ghead"><b>변경 이력 — ${esc(l.fn)} ${l.from}–${l.to} · ${l.date} ${DOWK[isoDow(dnum(l.date))]}</b><button class="btn pri" id="histClose">닫기</button></div>
    <div class="fields"><label class="fld"><span>항목</span><select id="histF"><option value="">전체(${all.length}건)</option>${fs.map(f=>`<option value="${f}" ${hs.f===f?'selected':''}>${hName(f)} (${all.filter(e=>e.f===f).length})</option>`).join('')}</select></label><span class="msg" id="histMsg">${msg||''}</span></div>
    ${xs.length?`<div class="tscroll" style="max-height:56vh"><table class="altt"><tr><th>변경 일시</th><th>입력자</th><th>기준일</th><th>항목</th><th>이전 값</th><th>새 값</th><th></th></tr>${xs.map((e,i)=>{const now=cur[e.f]==null?null:cur[e.f],can=ed&&now!==e.a&&(RVSF.indexOf(e.f)<0||recRevW('bkg'));return `<tr><td class="c mono">${hTime(e.t)}</td><td class="c">${esc(e.by||'이름 없음')}</td><td class="c mono">${e.sn.slice(5)}</td><td class="c">${hName(e.f)}</td><td>${hVal(e.f,e.a)}</td><td><b>${hVal(e.f,e.b)}</b></td><td class="c">${can?`<button class="btn sm" data-hr="${i}">이전 값 복원</button>`:now===e.a?'<span class="msg">지금 값</span>':''}</td></tr>`;}).join('')}</table></div>`:'<p class="msg">이 편의 입력 기록이 없습니다.</p>'}
    <div class="msg">같은 날 수정한 값은 항목별로 최근 ${HMAX}회까지, 날짜가 변경되어 달라진 값은 기준일 기록으로 남습니다. 오래된 기준일 기록은 「설정」의 기록 정리 규칙에 따라 주 · 월 단위로 줄어듭니다. 「이전 값 복원」은 해당 값을 오늘 날짜로 다시 입력하며, 이 내용도 이력에 남습니다.${canRev()?'':' 매출 항목의 이력은 매출을 볼 수 있을 때만 표시됩니다.'}</div>`;
  $('histClose').addEventListener('click',closeHist);$('histF').addEventListener('change',e=>{hs.f=e.target.value;renderHist();});
  $('histBox').querySelectorAll('[data-hr]').forEach(b=>b.addEventListener('click',()=>{const e=xs[+b.dataset.hr];setBooked(l,{[e.f]:e.a},today());dirty();refresh();if(!$('entry').hidden)renderEntry();renderHist(`${hName(e.f)}을(를) ${e.a==null?'비움':Number(e.a).toLocaleString()+'(으)로 되돌림'}`);}));}
/* 3.45.2: 이름이 ui.js의 histInit(브라우저 「뒤로」 기록)과 같아 이 함수가 덮여 한 번도 실행되지 않았음 → 예약 입력의 「변경 이력」 단추 · 이력 창 바깥 누르기/Esc 닫기가 동작하지 않았고, 「뒤로」 기록 준비는 두 번 실행됐음. 이름을 나눔 */
function histDlgInit(){$('histDlg').addEventListener('click',e=>{if(e.target===$('histDlg'))closeHist();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('histDlg').hidden&&$('cfm').hidden){e.stopImmediatePropagation();closeHist();}},true);
  $('enTbl').addEventListener('focusin',e=>{const t=e.target;if(t.dataset&&t.dataset.k)en.lastK=t.dataset.k;});
  $('enHist').addEventListener('click',()=>{const l=en.lastK&&en.legs.find(x=>x.id===en.lastK);if(!l){$('enMsg').textContent='이력을 확인할 칸을 먼저 선택한 후 눌러 주세요.';return;}openHist(l);});}
