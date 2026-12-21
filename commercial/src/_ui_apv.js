/* ══════════ Garrula 3차: 결재(3.45.0) — 서버 방식에서만 ══════════
   결재함(결재할 문서 · 내가 올린 문서 · 처리한 문서 · 참조) · 새 문서 · 문서 보기(승인 · 반려 · 회수 · 재기안) · 부재 위임 · 관리자 양식 편집.
   권한은 모두 서버가 판단 — 화면은 서버가 준 can(처리할 수 있는지)만 보고 단추를 그림 */
const AP={box:'todo',docs:null,forms:null,seq:0};
const APST={run:['진행 중','run'],done:['승인 완료','done'],rej:['반려','rej'],wd:['회수','wd']};
const APBOX=[['todo','결재할 문서'],['mine','내가 올린 문서'],['done','처리한 문서'],['ref','참조']];
const APKIND={apv:'결재',agr:'합의',ref:'참조'},APFT={text:'한 줄 글',area:'여러 줄 글',date:'날짜',num:'숫자',sel:'선택형'};
const apvTodo=()=>GS.on&&GS.apv?GS.apv.todo||0:0;
const apvU=id=>GS.users.find(x=>x.id===id)||(GS.me&&GS.me.id===id?GS.me:null);
const apvNm=id=>{const p=apvU(id);return p?p.nm:'(없는 사용자)';};
const apvWho=id=>{const p=apvU(id);return p?esc(p.nm)+(p.ttl||p.dept?` <small>${esc([p.ttl,p.dept].filter(Boolean).join(' · '))}</small>`:''):'(없는 사용자)';};
const apvDt=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;};
const apvChip=st=>{const s=APST[st]||[st,'x'];return `<span class="apst s-${s[1]}">${s[0]}</span>`;};
const apvActLb=(kind,st)=>st==='wait'?'대기':st==='skip'?'건너뜀':kind==='ref'?'참조':(st==='ok'?'승인':'반려');
/* 3.45.2(S61-01): 숫자 칸 표시 — 자리 쉼표만 넣고 입력한 소수(넷째 자리까지)는 그대로. 규칙에 맞지 않는 글은 손대지 않고 서버가 거부.
   3.45.3(S62-01): 금액은 서버가 소수 글로 저장 · 비교 — 화면도 숫자형으로 바꾸지 않고 글에 쉼표만 넣어 보여 줌(10조 근처에서도 소수 넷째 자리가 그대로) */
const apvNumFmt=v=>{const t=String(v==null?'':v).trim(),m=/^(\d{1,14})(\.\d{1,4})?$/.exec(t)||(/^\d{1,3}(,\d{3})+(\.\d{1,4})?$/.test(t)?/^([\d,]+)(\.\d+)?$/.exec(t):null);if(!m)return t;return m[1].replace(/,/g,'').replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+$)/g,',')+(m[2]||'');};
const apvVal=(f,v)=>v==null||v===''?'<span class="apmut">–</span>':f.type==='rich'?`<div class="wkdoc">${wkRich(v)}</div>`:f.type==='table'?wkPrintVal(f,v):f.type==='num'?esc(apvNumFmt(v)):f.type==='area'?esc(v).replace(/\n/g,'<br>'):esc(v);
/* 결재함 열기 · 목록 */
function apvOpen(box){if(!GS.on)return;MSG.view='apv';MSG.q='';const q=$('mgQ');if(q)q.value='';MSG.th='';MSG.mob='chat';if(box)AP.box=box;AP.docs=null;msgRender();apvLoad();}
async function apvLoad(){if(!GS.on||MSG.view!=='apv')return;const k=++AP.seq,r=await gApi('GET','apv/docs?box='+gE(AP.box));if(k!==AP.seq)return;AP.docs=r.ok?r.docs||[]:[];AP.err=r.ok?'':(r.err||'불러오지 못했습니다.');if(r.ok){GS.apv={todo:r.todo||0};}if(MSG.view==='apv')msgRender();}
function apvHeadHtml(){return `<button class="mgback" data-act="back" aria-label="뒤로">←</button><div class="mgtt"><b>🗂 결재함</b><span>문서를 올리고, 내 차례인 결재를 처리합니다</span></div><button class="btn sm" data-act="apvdeleg">부재 위임</button><button class="btn sm pri" data-act="apvnew">＋ 새 문서</button>`;}
function apvFeedHtml(){const n=apvTodo(),L=AP.docs,me=GS.me||{};
  const tabs=`<div class="aptabs" role="tablist">${APBOX.map(([k,t])=>`<button role="tab" data-act="apvbox" data-v="${k}" aria-selected="${AP.box===k}">${t}${k==='todo'&&n?` <b>${n}</b>`:''}</button>`).join('')}</div>${$('pWk')&&canPage('wk')?'<div class="apgo"><button class="btn sm" data-act="gowk">결재 화면에서 보기</button></div>':''}`;
  const empty={todo:'지금 처리할 결재가 없습니다.',mine:'상신한 문서가 없습니다. 「＋ 기안」을 눌러 기안해 주십시오.',done:'처리한 문서가 없습니다.',ref:'참조로 받은 문서가 없습니다.'}[AP.box];
  const rows=!L?'<p class="mgempty">불러오는 중…</p>':AP.err?`<p class="mgempty">${esc(AP.err)}</p>`:!L.length?`<p class="mgempty">${empty}</p>`:
    `<div class="aplist">${L.map(d=>`<button class="aprow" data-act="apvq" data-doc="${esc(d.id)}"><span class="apr1">${apvChip(d.st)}<b>${esc(d.ttl)}</b></span><span class="apr2" data-noi18n>${esc(d.fnm)} · ${esc(d.no)} · ${d.by===me.id?tL('내가 올림','Submitted by me'):tL('기안 ','Submitted by ')+esc(apvNm(d.by))+(d.dept?' · '+esc(d.dept):'')}${d.st==='run'&&d.n?` · ${Math.min(d.cur,d.n)}/${d.n}${tL('단계',' steps')}`:''}</span><time>${apvDt(d.t).slice(5)}</time></button>`).join('')}</div>`;
  return tabs+rows;}
/* 채널에 온 결재 카드 */
function apvCardHtml(cd){const st=cd.st,lb={todo:'처리 대기',ok:'처리함',rej:'처리함',skip:'다른 사람이 처리',wd:'회수됨',done:'승인 완료',info:'참조'}[st]||'';
  return `<div class="mgcard k-apv s-${esc(st||'')}"><div class="mgct">${esc(cd.ttl||'')}</div><ul>${(cd.ln||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="apcb"><span class="apcs">${esc(cd.no||'')}${lb?' · '+lb:''}</span><button class="btn sm" data-act="apvopen" data-doc="${esc(cd.doc||'')}">문서 열기</button>${st==='todo'?`<button class="btn sm" data-act="apvrejq" data-doc="${esc(cd.doc||'')}">반려</button><button class="btn sm pri" data-act="apvokq" data-doc="${esc(cd.doc||'')}" data-as="${esc(cd.as||'')}" data-sn="${esc(cd.sn==null?'':String(cd.sn))}" data-t="${esc(cd.ttl||'')}">승인</button>`:''}</div></div>`;}
async function apvAfter(){GS.cv='';await gSync();if(MSG.view==='apv')apvLoad();if(typeof wkAfter==='function')wkAfter();}
async function apvQuickOk(b){if(!await ask(`${b.dataset.t||'이 문서'}\n승인하시겠습니까?`))return;const r=await gApi('POST',`apv/docs/${gE(b.dataset.doc)}/act`,{act:'ok',memo:'',as:b.dataset.as||'',no:b.dataset.sn||''});noticeMsg(r.ok?'처리했습니다.':(r.err||'처리하지 못했습니다.'),!r.ok);apvAfter();}
/* 문서 보기 */
async function apvDocDlg(id,focusMemo){const r=await gApi('GET','apv/docs/'+gE(id));if(!r.ok){noticeMsg(r.status===404||!r.err?'문서를 찾을 수 없거나 볼 수 있는 권한이 없습니다.':r.err,1);return;}apvDocShow(r.doc,focusMemo);}
function apvDocShow(d,focusMemo){const me=GS.me||{},can=d.can||{},agr=can.act==='agr';
  const flds=(d.fields||[]).map(f=>`<tr><th>${esc(f.label)}</th><td>${apvVal(f,d.body[f.k])}</td></tr>`).join('');
  const line=d.steps.map(s=>{const cur=d.st==='run'&&s.no===d.cur;return `<li class="apstp${cur?' cur':''}${s.acts.every(a=>a.st!=='wait')?' fin':''}"><div class="apsh"><b>${s.no}</b><span>${APKIND[s.kind]||s.kind}${s.acts.length>1&&s.kind!=='ref'?(s.rule==='any'?' · 한 명만 처리하면 됨':' · 모두 처리해야 함'):''}</span>${cur?'<em>지금 차례</em>':''}</div>${s.acts.map(a=>`<div class="apsa a-${a.st}"><span class="apsl">${apvActLb(s.kind,a.st)}</span><span class="apsw">${apvWho(a.uid)}${a.by?` <small class="apby">(${esc(apvNm(a.by))} 대신 처리)</small>`:''}${a.memo?`<q>${esc(a.memo)}</q>`:''}</span>${a.t&&a.st!=='wait'&&a.st!=='skip'?`<time>${apvDt(a.t).slice(5)}</time>`:''}</div>`).join('')}</li>`;}).join('');
  const actBox=can.act?`<div class="apact">${can.as?`<p class="msg">${esc(apvNm(can.as))}님의 부재 위임으로 대신 처리합니다 — 기록에는 내 이름이 함께 남습니다.</p>`:''}<label class="fld fgrow"><span>의견(반려할 때는 사유 필수)</span><textarea id="apMemo" rows="2" maxlength="500"></textarea></label><div class="mgdf"><span class="msg" id="apMsg"></span><button class="btn" id="apRej">반려</button><button class="btn pri" id="apOk">승인</button></div></div>`:'';
  const foot=`${d.blocked?'<p class="msg apwarn">지금 차례인 결재자가 삭제됐거나 조회 전용이 되어 진행할 수 없습니다. 회수한 후 결재선을 수정하여 재기안해 주세요.</p>':''}<div class="mgdf">${d.prev&&d.by===me.id?`<button class="btn" id="apPrev">앞 문서 보기</button>`:''}${can.wd?'<button class="btn" id="apWd">회수</button>':''}${can.redo?'<button class="btn pri" id="apRedo">재기안</button>':''}<button class="btn" id="apPrn">인쇄</button><button class="btn" id="apX">닫기</button></div>`;
  msgDlg(`${d.fnm} · ${d.no}`,`<div class="apdoc"><div class="apdh">${apvChip(d.st)}<h3>${esc(d.ttl)}</h3></div><p class="apmeta">기안 ${apvWho(d.by)}${d.dept&&!(apvU(d.by)||{}).dept?' · '+esc(d.dept):''} · ${apvDt(d.t)}</p><table class="apfld">${flds}</table>${d.doc&&d.doc.b&&d.doc.b.length?`<h4>본문</h4><div class="wkdoc">${wkRich(d.doc)}</div>`:''}<h4>결재선</h4><ol class="apline">${line}</ol>${actBox}${foot}</div>`,el=>{
    const go=async act=>{const memo=el.querySelector('#apMemo').value.trim(),m=el.querySelector('#apMsg');if(act==='rej'&&!memo){m.textContent='반려 사유를 입력해 주세요.';el.querySelector('#apMemo').focus();return;}
      el.querySelectorAll('#apOk,#apRej').forEach(b=>b.disabled=true);const r=await gApi('POST',`apv/docs/${gE(d.id)}/act`,{act,memo,as:can.as||'',no:d.cur==null?'':d.cur});
      if(!r.ok){m.textContent=r.err||'처리하지 못했습니다.';el.querySelectorAll('#apOk,#apRej').forEach(b=>b.disabled=false);if(r.status===409)apvDocDlg(d.id);return;}noticeMsg('처리했습니다.');apvDocShow(r.doc);apvAfter();};
    const on=(q,f)=>{const b=el.querySelector(q);if(b)b.addEventListener('click',f);};
    on('#apOk',()=>go('ok'));on('#apRej',()=>go('rej'));on('#apX',msgDlgX);on('#apPrev',()=>apvDocDlg(d.prev));on('#apRedo',()=>(d.tpl||(d.fields||[]).some(f=>f.type==='rich'||f.type==='table'))?rqRedo(d):apvNewDlg(d));on('#apPrn',()=>wkPrintDoc(d));
    on('#apWd',async()=>{if(!await ask('이 문서를 회수할까요? 회수한 문서는 고쳐서 다시 올릴 수 있습니다.'))return;const r=await gApi('POST',`apv/docs/${gE(d.id)}/withdraw`);if(!r.ok){noticeMsg(r.err||'회수하지 못했습니다.',1);apvDocDlg(d.id);return;}noticeMsg('회수했습니다.');apvDocShow(r.doc);apvAfter();});
    if(focusMemo){const t=el.querySelector('#apMemo');if(t)t.focus();}});}
/* 사람 고르기(이름 · 부서로 찾기): 입력칸 + 목록. 보이는 글 → 사용자 id */
function apvPplList(skip){const m=new Map();GS.users.filter(p=>!skip.includes(p.id)&&(!p.bot||GS.demo)).forEach(p=>{let k=[p.nm,p.dept,p.ttl].filter(Boolean).join(' · ');while(m.has(k))k+=' ';m.set(k,p.id);});return m;}
/* 새 문서 · 재기안(prev = 반려 · 회수된 내 문서) */
async function apvNewDlg(prev){if(!GS.on)return;if(GS.me&&GS.me.role==='V'){noticeMsg('조회 권한으로는 결재 문서를 올릴 수 없습니다.',1);return;}
  const r=await gApi('GET','apv/forms');if(!r.ok){noticeMsg(r.err||'양식을 불러오지 못했습니다.',1);return;}AP.forms=r.forms||[];if(!AP.forms.length){noticeMsg('쓸 수 있는 양식이 없습니다. 관리자에게 알려 주세요.',1);return;}
  const S={form:(prev&&AP.forms.find(f=>f.id===prev.form)||AP.forms[0]).id,line:null,custom:false,auto:null,jeon:0,tm:0,seq:0};
  msgDlg(prev?'재기안':'새 결재 문서',`<div class="apnew"><div class="aphd"><label class="fld"><span>양식</span><select id="anF">${AP.forms.map(f=>`<option value="${esc(f.id)}"${f.id===S.form?' selected':''}>${esc(f.nm)}</option>`).join('')}</select></label><label class="fld fgrow"><span>제목</span><input id="anT" maxlength="80" value="${esc(prev?prev.ttl:'')}"></label></div><div id="anB" class="apflds"></div><h4>결재선</h4><div id="anL" class="apnl"></div><div class="mgdf"><span class="msg" id="anM"></span><button class="btn" id="anX">취소</button><button class="btn pri" id="anGo">상신</button></div></div>`,el=>{
    const form=()=>AP.forms.find(f=>f.id===S.form),spec=()=>form().spec||{fields:[]};
    const vals=()=>{const o={};(spec().fields||[]).forEach(f=>{const i=el.querySelector(`[data-k="${f.k}"]`);if(i)o[f.k]=f.type==='num'?i.value.trim():i.value;   /* 숫자 칸은 입력한 글 그대로 보내 서버가 같은 규칙으로 확인(화면에서 수치를 바꾸지 않음) */});return o;};
    const drawB=()=>{const pv=prev&&prev.form===S.form?prev.body||{}:{};el.querySelector('#anB').innerHTML=(spec().fields||[]).map(f=>{const v=pv[f.k]==null?'':pv[f.k],lb=`<span>${esc(f.label)}${f.req?' <i class="apreq">필수</i>':''}</span>`,a=`data-k="${esc(f.k)}"`;
      return f.type==='area'?`<label class="fld apw">${lb}<textarea ${a} rows="3" maxlength="2000">${esc(v)}</textarea></label>`:f.type==='sel'?`<label class="fld">${lb}<select ${a}><option value="">선택</option>${(f.opts||[]).map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`:f.type==='date'?`<label class="fld">${lb}<input type="date" ${a} value="${esc(v)}"></label>`:f.type==='num'?`<label class="fld">${lb}<input ${a} inputmode="decimal" maxlength="24" value="${esc(apvNumFmt(v))}" class="apnum"></label>`:`<label class="fld apw">${lb}<input ${a} maxlength="200" value="${esc(v)}"></label>`;}).join('');};
    const stepHtml=(s,i,ed)=>`<li class="apstp"><div class="apsh"><b>${i+1}</b>${ed?`<select data-sk="${i}" aria-label="단계 종류">${Object.keys(APKIND).map(k=>`<option value="${k}"${s.kind===k?' selected':''}>${APKIND[k]}</option>`).join('')}</select>${s.uids.length>1&&s.kind!=='ref'?`<select data-sr="${i}" aria-label="처리 방식"><option value="all"${s.rule!=='any'?' selected':''}>모두 처리</option><option value="any"${s.rule==='any'?' selected':''}>한 명만 처리</option></select>`:''}<span class="apsp"></span><button class="mgsm" data-su="${i}"${i?'':' disabled'} aria-label="위로">↑</button><button class="mgsm" data-sd="${i}" aria-label="아래로">↓</button><button class="mgsm" data-sx="${i}">단계 삭제</button>`:`<span>${APKIND[s.kind]}${s.uids.length>1&&s.kind!=='ref'?(s.rule==='any'?' · 한 명만 처리하면 됨':' · 모두 처리해야 함'):''}</span>`}</div><div class="apsps">${s.uids.map(id=>`<span class="appl">${apvWho(id)}${ed?`<button data-px="${i}" data-u="${esc(id)}" aria-label="빼기">✕</button>`:''}</span>`).join('')}${ed?`<input class="appi" data-pa="${i}" list="anDl" placeholder="＋ 이름으로 검색해 추가">`:''}</div></li>`;
    const drawL=()=>{const box=el.querySelector('#anL'),L=S.custom?S.line:S.auto,ed=S.custom,canEd=!!spec().edit;
      if(!L){box.innerHTML='<p class="msg">결재선을 불러오는 중…</p>';return;}
      const used=[GS.me.id].concat(...(L||[]).map(s=>s.uids)),PL=apvPplList(used);S.pl=PL;
      box.innerHTML=(L.length?`<ol class="apline">${L.map((s,i)=>stepHtml(s,i,ed)).join('')}</ol>`:`<p class="msg apwarn">조직도에 부서장이 정해져 있지 않아 결재선을 자동으로 만들 수 없습니다.${canEd?' 「결재선 수정」에서 직접 지정해 주세요.':' 관리자에게 알려 주세요.'}</p>`)
        +(ed?`<datalist id="anDl">${[...PL.keys()].map(k=>`<option value="${esc(k)}">`).join('')}</datalist>`:'')
        +`<div class="mgdf"><span class="msg">${ed?'단계 순서대로 진행합니다. 참조는 알림만 받고 처리하지 않습니다.':S.jeon?'전결: 금액이 기준 이하라 마지막 결재 단계를 생략했습니다.':canEd?'조직도에 따라 자동으로 정했습니다.':'이 양식은 결재선이 정해져 있습니다.'}</span>${ed?'<button class="btn sm" id="anAdd">＋ 단계</button><button class="btn sm" id="anAuto">자동으로 되돌리기</button>':canEd?'<button class="btn sm" id="anEd">결재선 수정</button>':''}</div>`;};
    const loadL=async()=>{const k=++S.seq,r2=await gApi('POST','apv/line',{form:S.form,body:vals()});if(k!==S.seq)return;S.auto=r2.ok?r2.steps||[]:[];S.jeon=r2.ok?r2.jeon:0;if(!S.custom)drawL();};
    const setForm=()=>{S.form=el.querySelector('#anF').value;S.custom=false;S.line=null;S.auto=null;drawB();drawL();loadL();};
    el.querySelector('#anF').addEventListener('change',setForm);
    el.querySelector('#anB').addEventListener('change',e=>{const t=e.target;if(t.classList.contains('apnum'))t.value=apvNumFmt(t.value);});   /* 숫자 칸: 자리 쉼표 */
    el.querySelector('#anB').addEventListener('input',e=>{const j=spec().jeon;if(j&&e.target.dataset.k===j.k&&!S.custom){clearTimeout(S.tm);S.tm=setTimeout(loadL,400);}});
    el.querySelector('#anL').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const L=S.line,i=+(b.dataset.su||b.dataset.sd||b.dataset.sx||b.dataset.px||0);
      if(b.id==='anEd'){S.custom=true;S.line=(S.auto||[]).map(s=>({kind:s.kind,rule:s.rule,uids:s.uids.slice()}));if(!S.line.length)S.line=[{kind:'apv',rule:'all',uids:[]}];}
      else if(b.id==='anAuto'){S.custom=false;S.line=null;loadL();}
      else if(b.id==='anAdd'){if(L.length>=10){el.querySelector('#anM').textContent='결재선은 10단계까지입니다.';return;}L.push({kind:'apv',rule:'all',uids:[]});}
      else if(b.dataset.su!=null&&i>0)L.splice(i-1,0,L.splice(i,1)[0]);
      else if(b.dataset.sd!=null&&i<L.length-1)L.splice(i+1,0,L.splice(i,1)[0]);
      else if(b.dataset.sx!=null)L.splice(i,1);
      else if(b.dataset.px!=null)L[i].uids=L[i].uids.filter(x=>x!==b.dataset.u);
      else return;drawL();});
    el.querySelector('#anL').addEventListener('change',e=>{const t=e.target,L=S.line;if(!L)return;
      if(t.dataset.sk!=null){L[+t.dataset.sk].kind=t.value;drawL();}else if(t.dataset.sr!=null)L[+t.dataset.sr].rule=t.value;
      else if(t.dataset.pa!=null){const id=S.pl&&S.pl.get(t.value);if(!id){if(t.value.trim())el.querySelector('#anM').textContent='목록에서 선택해 주세요.';return;}const s=L[+t.dataset.pa];if(s.uids.length>=10)return;el.querySelector('#anM').textContent='';s.uids.push(id);const i=+t.dataset.pa;drawL();const n=el.querySelector(`[data-pa="${i}"]`);if(n)n.focus();}});
    el.querySelector('#anX').addEventListener('click',msgDlgX);
    el.querySelector('#anGo').addEventListener('click',async()=>{const m=el.querySelector('#anM'),b=el.querySelector('#anGo'),ttl=el.querySelector('#anT').value.trim();if(!ttl){m.textContent='제목을 입력해 주세요.';el.querySelector('#anT').focus();return;}
      if(S.custom&&S.line.some(s=>!s.uids.length)){m.textContent='처리자가 지정되지 않은 단계가 있습니다. 처리자를 지정하거나 단계를 삭제해 주세요.';return;}
      b.disabled=true;const r2=await gApi('POST','apv/docs',{reqId:S.reqId||=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('_'),form:S.form,ttl,body:vals(),line:S.custom?S.line:null,prev:prev?prev.id:''});b.disabled=false;
      if(!r2.ok){m.textContent=r2.err||'올리지 못했습니다.';return;}noticeMsg(`결재 문서를 올렸습니다 — ${r2.no}`);msgDlgX();AP.box='mine';await apvAfter();if(MSG.view!=='apv')apvOpen('mine');});
    drawB();drawL();loadL();setTimeout(()=>{const t=el.querySelector('#anT');if(t&&matchMedia('(pointer:fine)').matches)t.focus();},30);});}
/* 부재 위임(대결) */
async function apvDelegDlg(){const r=await gApi('GET','apv/deleg');if(!r.ok){noticeMsg(r.err||'불러오지 못했습니다.',1);return;}const me=GS.me,day=t=>apvDt(t).slice(0,10),today=day(Date.now()),PL=apvPplList([me.id]);for(const [k,id] of [...PL])if((apvU(id)||{}).bot||(apvU(id)||{}).role==='V')PL.delete(k);
  msgDlg('부재 위임',`<p class="msg">휴가 · 출장으로 자리를 비우는 동안, 내 차례로 온 결재를 정한 사람이 대신 처리합니다. 대결 처리 기록에는 두 사람 이름이 함께 남습니다. 위임받은 사람이 올린 문서는 그 사람이 대신 처리할 수 없습니다.</p>
    ${r.mine?`<div class="mgpv apdg"><b>지금 설정</b><p>${apvWho(r.mine.to)} — ${day(r.mine.from)} ~ ${day(r.mine.until)}</p><div class="mgdf"><button class="btn" id="adOff">위임 해제</button></div></div>`:''}
    <div class="mgpv"><b>${r.mine?'바꾸기':'새로 설정'}</b><div class="gform"><label class="fld fgrow"><span>대결자</span><input id="adTo" list="adDl" placeholder="이름으로 찾기"></label><label class="fld"><span>시작일</span><input type="date" id="adF" value="${today}" min="${today}"></label><label class="fld"><span>종료일(90일 안)</span><input type="date" id="adU" min="${today}"></label></div><datalist id="adDl">${[...PL.keys()].map(k=>`<option value="${esc(k)}">`).join('')}</datalist><div class="mgdf"><span class="msg" id="adM"></span><button class="btn pri" id="adGo">저장</button></div></div>
    ${r.tome&&r.tome.length?`<h4>본인이 대결하는 결재</h4><ul>${r.tome.map(x=>`<li>${apvWho(x.uid)} — ${day(x.from)} ~ ${day(x.until)}</li>`).join('')}</ul>`:''}`,el=>{
    const off=el.querySelector('#adOff');if(off)off.addEventListener('click',async()=>{const r2=await gApi('POST','apv/deleg',{to:''});noticeMsg(r2.ok?'부재 위임을 해제했습니다.':(r2.err||'해제하지 못했습니다.'),!r2.ok);if(r2.ok){apvAfter();apvDelegDlg();}});
    el.querySelector('#adGo').addEventListener('click',async()=>{const m=el.querySelector('#adM'),to=PL.get(el.querySelector('#adTo').value),f=el.querySelector('#adF').value,u2=el.querySelector('#adU').value;if(!to){m.textContent='대결자를 목록에서 선택해 주세요.';return;}if(!f||!u2){m.textContent='시작일 · 종료일을 지정해 주세요.';return;}
      const from=f===today?Date.now():new Date(f+'T00:00:00').getTime(),until=new Date(u2+'T23:59:59').getTime();if(!(until>from)){m.textContent='종료일이 시작일보다 빠릅니다.';return;}
      const r2=await gApi('POST','apv/deleg',{to,from,until});if(!r2.ok){m.textContent=r2.err||'저장하지 못했습니다.';return;}noticeMsg('부재 위임을 저장했습니다.');apvAfter();apvDelegDlg();});});}
/* 관리자: 결재 양식 */
/* 3.46.0: 서식 본문 · 표 칸 · 전결 단계표 · 휴가 취소가 든 양식은 이 창(칸 5종만 아는 예전 편집기)에서 고치면 손상되므로 수정를 막음 — 업무 화면의 양식 관리에서 고침 */
const apvNewSpec=s=>!!s&&((s.fields||[]).some(f=>f.type==='rich'||f.type==='table')||!!(s.jeon&&s.jeon.tiers)||s.link==='leave_cancel');
async function apvAdmForms(box){const r=await gApi('GET','admin/forms');if(!r.ok){box.innerHTML=`<p class="msg">${esc(r.err||'불러오지 못했습니다.')}</p>`;return;}
  box.innerHTML=`<p class="msg">결재 문서의 입력 칸과 결재선 규칙을 설정합니다. 결재선은 조직도의 부서장 → 본부장 순서로 자동으로 만들어집니다(본부장 = 본부 이름과 같은 부서의 부서장). 이미 올라간 문서는 바뀌지 않습니다.</p><table class="mgorg"><tr><th>양식</th><th>입력 칸</th><th>결재 단계</th><th>합의 부서</th><th>전결</th><th></th></tr>${r.forms.map(f=>{const s=f.spec||{};return `<tr><td class="c">${esc(f.nm)}</td><td class="c">${(s.fields||[]).length}개</td><td class="c">${s.depth||1}단계${s.edit?' · 기안자 수정 가능':''}</td><td class="c">${esc((s.agr||[]).join(', ')||'–')}</td><td class="c">${s.jeon?(Array.isArray(s.jeon.tiers)?`금액 구간 ${s.jeon.tiers.length}개`:esc(apvNumFmt(s.jeon.max))+' 이하'):'–'}</td><td class="c">${apvNewSpec(s)?'<span class="msg">새 양식</span>':`<button class="btn sm" data-fe="${esc(f.id)}">수정</button>`} <button class="btn sm" data-fd="${esc(f.id)}">삭제</button></td></tr>`;}).join('')}</table><div class="mgdf"><button class="btn" id="apfNew">＋ 새 양식</button></div>`;
  box.querySelectorAll('[data-fe]').forEach(b=>b.addEventListener('click',()=>apvFormDlg(r.forms.find(f=>f.id===b.dataset.fe))));
  box.querySelectorAll('[data-fd]').forEach(b=>b.addEventListener('click',async()=>{const f=r.forms.find(x=>x.id===b.dataset.fd);if(!await ask(`「${f.nm}」 양식을 지울까요? 이미 올라간 문서는 그대로 남습니다.`))return;const r2=await gApi('POST',`admin/forms/${gE(f.id)}/del`);noticeMsg(r2.ok?'양식을 삭제했습니다.':(r2.err||'지우지 못했습니다.'),!r2.ok);apvAdmForms(box);}));
  box.querySelector("#apfNew").addEventListener('click',()=>apvFormDlg(null));}
function apvFormDlg(f){const s=f?JSON.parse(JSON.stringify(f.spec||{})):{fields:[{k:'f1',label:'',type:'text',req:1}],depth:1,agr:[],agr_block:1,edit:1};let F=(s.fields||[]).map(x=>Object.assign({},x));
  const key=()=>{let n=1;while(F.some(x=>x.k==='f'+n))n++;return 'f'+n;};
  msgDlg(f?`양식 수정 — ${f.nm}`:'새 결재 양식',`<div class="apfe"><div class="gform"><label class="fld fgrow"><span>양식 이름</span><input id="afN" maxlength="30" value="${esc(f?f.nm:'')}"></label><label class="fld"><span>결재 단계 수</span><select id="afD">${[1,2,3,4,5].map(n=>`<option${n===(s.depth||1)?' selected':''}>${n}</option>`).join('')}</select></label></div>
    <h4>입력 칸</h4><div id="afF"></div><div class="mgdf"><button class="btn sm" id="afAdd">＋ 칸 추가</button></div>
    <h4>결재선 규칙</h4><label class="fld fgrow"><span>합의 부서(쉼표로 나눔 — 그 부서의 부서장이 마지막 결재 앞에서 합의)</span><input id="afA" maxlength="200" value="${esc((s.agr||[]).join(', '))}" placeholder="예: 운항통제실, 재무팀"></label>
    <label class="chk"><input type="checkbox" id="afB"${s.agr_block===0?'':' checked'}> 합의 단계에서 반려하면 문서를 반려 처리(끄면 반려 의견을 남기고 다음 단계로 진행)</label>
    <label class="chk"><input type="checkbox" id="afE"${s.edit?' checked':''}> 기안자가 결재선을 수정할 수 있음</label>
    <div class="gform"><label class="fld"><span>전결 기준 칸(숫자 칸)</span><select id="afJk"></select></label><label class="fld"><span>이 금액 이하이면 마지막 결재 생략</span><input id="afJm" inputmode="decimal" maxlength="24" class="apnum" value="${s.jeon?esc(apvNumFmt(s.jeon.max)):''}"></label></div>
    <div class="mgdf"><span class="msg" id="afM"></span><button class="btn" id="afX">취소</button><button class="btn pri" id="afS">저장</button></div></div>`,el=>{
    const read=()=>{el.querySelectorAll('#afF .apfr').forEach((row,i)=>{const x=F[i];if(!x)return;x.label=row.querySelector('[data-l]').value.trim();x.type=row.querySelector('[data-t]').value;x.req=row.querySelector('[data-r]').checked?1:0;const o=row.querySelector('[data-o]');if(x.type==='sel')x.opts=(o?o.value:'').split(',').map(v=>v.trim()).filter(Boolean);else delete x.opts;});};
    let drawing=0;   /* 3.45.3: 칸을 다시 그리는 도중(이름 칸이 지워지며 내는 change)에 또 그리지 않게 */
    const jkDraw=()=>{const jk=el.querySelector('#afJk'),cur=jk.value||(s.jeon?s.jeon.k:'');jk.innerHTML='<option value="">쓰지 않음</option>'+F.filter(x=>x.type==='num').map(x=>`<option value="${esc(x.k)}"${x.k===cur?' selected':''}>${esc(x.label||x.k)}</option>`).join('');};
    const draw=()=>{drawing=1;try{el.querySelector('#afF').innerHTML=F.map((x,i)=>`<div class="apfr"><input data-l maxlength="30" placeholder="칸 이름" value="${esc(x.label||'')}" aria-label="칸 이름"><select data-t aria-label="종류">${Object.keys(APFT).map(k=>`<option value="${k}"${x.type===k?' selected':''}>${APFT[k]}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-r${x.req?' checked':''}> 필수</label><button class="mgsm" data-x="${i}">삭제</button>${x.type==='sel'?`<input data-o class="apfo" maxlength="400" placeholder="고를 값을 쉼표로 나눠 입력(2개 이상)" value="${esc((x.opts||[]).join(', '))}" aria-label="고를 값">`:''}</div>`).join('');}finally{drawing=0;}jkDraw();};
    el.querySelector('#afF').addEventListener('change',e=>{if(drawing)return;if(e.target.matches('[data-t]')){read();draw();}else if(e.target.matches('[data-l]')){read();jkDraw();}});   /* 3.45.3: 칸 이름만 바뀌면 줄을 다시 그리지 않고 전결 기준 칸 목록만 고침(이름을 쓴 뒤 바로 종류를 누를 때 그 누름이 사라지지 않게) */
    el.querySelector('#afF').addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;read();F.splice(+b.dataset.x,1);draw();});
    el.querySelector('#afAdd').addEventListener('click',()=>{read();if(F.length>=20)return;F.push({k:key(),label:'',type:'text',req:0});draw();const L=el.querySelectorAll('#afF [data-l]');L[L.length-1].focus();});
    el.querySelector('#afX').addEventListener('click',()=>msgOrgDlg());
    el.querySelector('#afS').addEventListener('click',async()=>{read();const m=el.querySelector('#afM'),jk=el.querySelector('#afJk').value,jm=el.querySelector('#afJm').value.trim();if(F.some(x=>!x.label)){m.textContent='이름이 빈 칸이 있습니다.';return;}if(jk&&jm===''){m.textContent='전결 금액을 숫자로 입력해 주세요.';return;}
      const spec={fields:F,depth:+el.querySelector('#afD').value,agr:el.querySelector('#afA').value.split(',').map(v=>v.trim()).filter(Boolean),agr_block:el.querySelector('#afB').checked?1:0,edit:el.querySelector('#afE').checked?1:0};if(jk)spec.jeon={k:jk,max:jm};   /* 입력한 글 그대로 — 서버가 금액 칸과 같은 규칙으로 확인하고 소수 글로 저장 */
      const r=await gApi('POST','admin/forms',{id:f?f.id:'',nm:el.querySelector('#afN').value.trim(),spec,ord:f?f.ord:99});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}noticeMsg('양식을 저장했습니다.');msgOrgDlg();});
    draw();});}
