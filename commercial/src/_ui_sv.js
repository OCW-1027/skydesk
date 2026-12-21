/* ══════════ 그룹웨어 · 설문(3.46.1) — 서버 sv/*(표 판 18) ══════════
   참여할 설문 · 전체 설문 · 내가 만든 설문. 응답 화면(단일 선택 · 여러 개 · 글 · 점수, 기타 입력) · 결과(막대 · 평균 · 글 · 미응답자).
   작성: 대상(전 직원 / 부서 / 개인) · 마감일 · 익명 · 결과 공개 범위 · 질문 편집. 시작 후에는 질문을 바꿀 수 없음(마감일만 변경) */
const SY={box:'todo',rows:null,view:'list',cur:null,res:null,ed:null,seq:0,todoN:0};
const SYT={one:'단일 선택',multi:'복수 선택',text:'글',score:'점수'},SYST={draft:'작성 중',open:'진행 중',closed:'마감'};
const syPill=st=>`<span class="gwpill p-${st==='open'?'run':st==='closed'?'done':'tmp'}">${SYST[st]||st}</span>`;
const syAudTxt=a=>a&&!a.all?[...(a.depts||[]),...(a.uids||[]).map(id=>(apvU(id)||{}).nm||'')].filter(Boolean).slice(0,4).join(', ')+((a.depts||[]).length+(a.uids||[]).length>4?' 외':''):'전 직원';
async function syOpen(){const side=$('sySide');if(!side)return;if(!GS.on){side.hidden=true;$('syMain').innerHTML=`<div class="gwempty"><p>${tx('gw.login')}</p><button class="btn pri" data-sy="login">${tx('gw.loginBtn')}</button></div>`;return;}
  side.hidden=false;if(SY.view==='list')syLoad();else{sySide();syDraw();}}
function sySide(){const s=$('sySide');if(!s)return;const B=[['todo','inbox','참여할 설문'],['all','book','전체 설문'],['mine','pen','내가 만든 설문']];
  s.innerHTML=`${(GS.me||{}).role!=='V'?`<button class="btn pri gwnew" data-sy="new">${gwIc('plus')}<span>새 설문</span></button>`:''}<nav class="gwnav">${B.map(([k,ic,nm])=>`<button data-sy="box" data-v="${k}" aria-current="${SY.view==='list'&&SY.box===k}">${gwIc(ic)}<span>${nm}</span>${k==='todo'&&SY.todoN?`<b class="gwcnt">${SY.todoN}</b>`:''}</button>`).join('')}</nav>`;}
async function syLoad(){const k=++SY.seq;SY.view='list';SY.rows=null;sySide();syDraw();const [r,t]=await Promise.all([gApi('GET','sv/list?box='+SY.box),SY.box==='todo'?null:gApi('GET','sv/list?box=todo')]);if(k!==SY.seq)return;
  SY.rows=r.ok?r.rows||[]:[];SY.err=r.ok?'':r.err||'';SY.todoN=SY.box==='todo'?SY.rows.length:t&&t.ok?t.rows.length:SY.todoN;sySide();syDraw();}
function syDraw(){const el=$('syMain');if(!el)return;if(SY.view==='doc')return syDocDraw();if(SY.view==='res')return syResDraw();if(SY.view==='edit')return syEdDraw();
  $('syTtl').textContent={todo:'참여할 설문',all:'전체 설문',mine:'내가 만든 설문'}[SY.box];$('syBar').innerHTML='';
  if(!SY.rows){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}if(SY.err){el.innerHTML=`<div class="gwempty"><p>${esc(SY.err)}</p></div>`;return;}
  el.innerHTML=SY.rows.length?`<div class="gwrows">${SY.rows.map(r=>`<div class="gwrow"><button class="gwrb" data-sy="open" data-id="${esc(r.id)}"><span class="gwrl">${syPill(r.st)}</span>
    <span class="gwrm"><b>${esc(r.ttl)}</b><small>${esc((apvU(r.by)||{}).nm||'')} · 대상 ${esc(syAudTxt(r.aud))} · 질문 ${r.nq}개${r.anon?tL(' · 익명',' · Anonymous'):''}</small></span>
    <span class="gwrr"><small>${r.due?'마감 '+esc(r.due):'마감일 없음'}</small><small>${r.done?'<span class="gwtag r-done">응답 완료</span>':r.st==='open'?'<span class="gwtag new">미응답</span>':''} 응답 ${r.n}명</small></span></button></div>`).join('')}</div>`
    :`<div class="gwempty"><p>${SY.box==='todo'?'참여할 설문이 없습니다.':'설문이 없습니다.'}</p></div>`;}
/* ── 응답 화면 ── */
async function syDoc(id){SY.view='doc';SY.cur=null;sySide();syDraw();const r=await gApi('GET','sv/'+gE(id));if(!r.ok){noticeMsg(r.err||'설문을 열 수 없습니다.',1);syLoad();return;}SY.cur=r;SY.ans=r.mine?Object.assign({},r.mine):{};syDraw();}
function syQHtml(q,i,dis){const a=SY.ans,v=a[q.k],nm=`syq_${q.k}`,D=dis?' disabled':'';
  const opts=q.type==='one'||q.type==='multi'?q.opts.concat(q.etc?['__etc']:[]).map(op=>{const on=q.type==='one'?v===op:Array.isArray(v)&&v.includes(op);return `<label class="syop${on?' on':''}"><input type="${q.type==='one'?'radio':'checkbox'}" name="${nm}" data-syk="${esc(q.k)}" value="${esc(op)}"${on?' checked':''}${D}><span>${op==='__etc'?'기타':esc(op)}</span></label>`;}).join('')+(q.etc&&(v==='__etc'||(Array.isArray(v)&&v.includes('__etc')))?`<input class="syetc" data-sye="${esc(q.k)}" maxlength="200" placeholder="기타 내용" value="${esc(a[q.k+'_etc']||'')}"${D}>`:''):'';
  const body=q.type==='text'?`<textarea class="sytx" data-syt="${esc(q.k)}" maxlength="2000" rows="3"${D}>${esc(v||'')}</textarea>`:q.type==='score'?`<div class="sysc" role="radiogroup">${Array.from({length:q.max},(_,j)=>`<button type="button" class="wkpick" data-sys="${esc(q.k)}" data-v="${j+1}" aria-pressed="${+v===j+1}"${D}>${j+1}</button>`).join('')}<small class="msg">1 = 매우 낮음 · ${q.max} = 매우 높음</small></div>`:`<div class="syops">${opts}</div>`;
  return `<li class="syq"><h4><b>${i+1}.</b> ${esc(q.q)}${q.req?' <i class="apreq">필수</i>':''}<small class="msg">${SYT[q.type]}</small></h4>${body}</li>`;}
function syDocDraw(){const el=$('syMain'),D=SY.cur;$('syBar').innerHTML=`<button class="btn" data-sy="back">목록</button>`;if(!D){$('syTtl').textContent='설문';el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}
  const s=D.sv,c=D.can,dis=!c.ans;$('syTtl').textContent=s.ttl;
  el.innerHTML=`<article class="sydoc"><header>${syPill(s.st)}${s.anon?'<span class="gwpill p-run">익명</span>':''}<h3>${esc(s.ttl)}</h3><p class="msg">${esc((apvU(s.by)||{}).nm||'')} · 대상 ${esc(syAudTxt(s.aud))} · ${s.due?'마감 '+esc(s.due):'마감일 없음'} · 응답 ${s.n} / ${s.total}명${s.anon?' · 응답자는 기록되지 않습니다':''}</p>${s.intro?`<p class="syintro">${esc(s.intro)}</p>`:''}</header>
    <div class="ctacts">${c.edit?'<button class="btn" data-sy="edit">수정</button><button class="btn pri" data-sy="start">설문 시작</button>':''}${c.own&&s.st==='open'?'<button class="btn" data-sy="close">마감</button>':''}${c.own&&s.st!=='draft'?'<button class="btn" data-sy="due">마감일 변경</button>':''}${c.res?'<button class="btn" data-sy="res">결과 보기</button>':''}${c.own?'<button class="btn warn" data-sy="del">삭제</button>':''}</div>
    ${s.done?`<p class="sydone">응답을 제출하였습니다.${s.anon?' (익명 설문이라 내 응답 내용은 다시 볼 수 없습니다)':''}</p>`:''}
    ${s.done&&s.anon?'':`<ol class="syqs">${s.qs.map((q,i)=>syQHtml(q,i,dis)).join('')}</ol>`}
    ${c.ans?`<p class="msg apwarn" id="syM" role="status"></p><div class="ctacts"><button class="btn pri" data-sy="submit">응답 제출</button></div>`:''}</article>`;}
function syKeep(){const A=SY.ans;document.querySelectorAll('#syMain [data-syt]').forEach(t=>A[t.dataset.syt]=t.value);document.querySelectorAll('#syMain [data-sye]').forEach(t=>A[t.dataset.sye+'_etc']=t.value);}
/* ── 결과 ── */
async function syRes(){SY.view='res';SY.res=null;syDraw();const r=await gApi('GET',`sv/${gE(SY.cur.sv.id)}/result`);if(!r.ok){noticeMsg(r.err||'결과를 볼 수 없습니다.',1);SY.view='doc';syDraw();return;}SY.res=r;syDraw();}
function syBar(lb,c,n,mx){const p=n?Math.round(c/n*100):0;return `<div class="sybar"><span class="sybl">${esc(lb)}</span><span class="sybt"><i style="width:${mx?Math.max(2,Math.round(c/mx*100)):0}%"></i></span><span class="sybn">${c}명 · ${p}%</span></div>`;}
function syResDraw(){const el=$('syMain'),R=SY.res,s=SY.cur.sv;$('syTtl').textContent='결과 — '+s.ttl;$('syBar').innerHTML=`<button class="btn" data-sy="doc">설문으로</button>`;if(!R){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}
  const nm=id=>id?esc((apvU(id)||{}).nm||''):'익명';
  el.innerHTML=`<article class="sydoc syres"><p class="sysum"><b>${R.n}</b>명 응답 / 대상 ${R.total}명 · 응답률 <b>${R.total?Math.round(R.n/R.total*100):0}%</b>${s.anon?' · 익명':''}</p>
    <ol class="syqs">${R.res.map((q,i)=>`<li class="syq"><h4><b>${i+1}.</b> ${esc(q.q)}<small class="msg">${SYT[q.type]} · 응답 ${q.n}명</small></h4>
      ${q.opts?(()=>{const mx=Math.max(1,...q.opts.map(o=>o.c));return q.opts.map(o=>syBar(o.op,o.c,R.n,mx)).join('')+(q.etc&&q.etc.length?`<div class="sytxs"><small class="msg">기타 ${q.etc.length}건</small>${q.etc.map(x=>`<p><b>${nm(x.uid)}</b> ${esc(x.x)}</p>`).join('')}</div>`:'');})():''}
      ${q.type==='score'?`<p class="syavg">평균 <b>${q.avg}</b> / ${q.max}</p>${(()=>{const mx=Math.max(1,...q.dist);return q.dist.map((c,j)=>syBar(j+1+'점',c,q.n,mx)).join('');})()}`:''}
      ${q.type==='text'?`<div class="sytxs">${q.texts.length?q.texts.map(x=>`<p><b>${nm(x.uid)}</b> ${esc(x.x)}</p>`).join(''):'<p class="msg">응답이 없습니다.</p>'}</div>`:''}</li>`).join('')}</ol>
    ${R.missing.length?`<section class="symiss"><h4>미응답 ${R.missing.length}명</h4><p>${R.missing.slice(0,200).map(id=>esc((apvU(id)||{}).nm||'')).join(', ')}</p></section>`:''}</article>`;}
/* ── 작성 ── */
function syEdit(D){const s=D?D.sv:null;SY.ed={id:s?s.id:'',ttl:s?s.ttl:'',intro:s?s.intro:'',due:s?s.due:'',anon:s?!!s.anon:false,res:s?s.res:'all',aud:s?JSON.parse(JSON.stringify(s.aud)):{all:1},qs:s?JSON.parse(JSON.stringify(s.qs)):[{k:'q1',q:'',type:'one',opts:['','']}]};SY.view='edit';sySide();syDraw();}
function syEdKeep(){const E=SY.ed;if(!E||!$('syEt'))return;E.ttl=$('syEt').value.trim();E.intro=$('syEi').value;E.due=$('syEd').value;E.anon=$('syEa').checked;
  document.querySelectorAll('#syMain .syeq').forEach(li=>{const q=E.qs[+li.dataset.i];if(!q)return;q.q=li.querySelector('[data-eq]').value.trim();q.req=li.querySelector('[data-er]').checked?1:0;const ops=li.querySelectorAll('[data-eo]');if(ops.length)q.opts=[...ops].map(x=>x.value.trim());const et=li.querySelector('[data-ee]');if(et)q.etc=et.checked?1:0;});}
function syEdDraw(){const el=$('syMain'),E=SY.ed,A=E.aud;$('syTtl').textContent=E.id?'설문 수정':'새 설문';$('syBar').innerHTML=`<button class="btn" data-sy="back">목록</button>`;
  const chip=(g,v,cur,lb,x)=>`<button type="button" class="wkpick sm" data-syc="${g}" data-v="${esc(String(v))}"${x||''} aria-pressed="${String(cur)===String(v)}">${esc(lb)}</button>`;
  el.innerHTML=`<div class="ctform fmform">
    <section class="fmsec"><h3>기본 정보</h3><label class="rqfld rqw"><span class="rqlb">제목 <i class="apreq">필수</i></span><input id="syEt" maxlength="100" value="${esc(E.ttl)}"></label>
      <label class="rqfld rqw"><span class="rqlb">안내 문구</span><textarea id="syEi" maxlength="1000" rows="2">${esc(E.intro)}</textarea></label>
      <div class="ctrow"><label class="rqfld"><span class="rqlb">마감일(비우면 직접 마감)</span><input type="date" id="syEd" value="${esc(E.due)}"></label><label class="chk"><input type="checkbox" id="syEa"${E.anon?' checked':''}>익명 설문(응답자를 기록하지 않음)</label></div>
      <div class="rqfld rqw"><span class="rqlb">결과 공개</span><div class="wkchips">${chip('res','all',E.res,'응답자에게 공개(응답 후 · 마감 후)')}${chip('res','owner',E.res,'만든 사람 · 시스템 관리자만')}</div><small class="msg">시스템 관리자는 운영 점검을 위해 공개 범위와 관계없이 결과를 볼 수 있습니다. 익명 설문은 관리자에게도 응답자가 표시되지 않습니다.</small></div></section>
    <section class="fmsec"><h3>대상</h3><div class="wkchips">${chip('aud','all',A.all?'all':'sel','전 직원')}${chip('aud','sel',A.all?'all':'sel','부서 · 개인 지정')}</div>
      ${A.all?'':`<div class="rqfld rqw"><span class="rqlb">부서</span><div class="wkchips fmdeps">${(GS.depts||[]).map(d=>`<button type="button" class="wkpick sm" data-syc="dep" data-v="${esc(d.nm)}" aria-pressed="${(A.depts||[]).includes(d.nm)}">${esc(d.nm)}</button>`).join('')}</div></div>
        <div class="rqfld rqw"><span class="rqlb">개인</span><div class="ctcc">${(A.uids||[]).map((id,i)=>`<span class="gwtag">${esc((apvU(id)||{}).nm||'')} <button type="button" class="ctx" data-sy="udel" data-i="${i}" aria-label="빼기">×</button></span>`).join('')}<button type="button" class="btn sm" data-sy="upick">사람 추가</button></div></div>`}</section>
    <section class="fmsec"><h3>질문 <small class="msg">최대 30개</small></h3><ol class="fmfs">${E.qs.map((q,i)=>`<li class="fmf syeq" data-i="${i}"><div class="fmfh"><b class="fmfn">${i+1}</b><input data-eq maxlength="200" placeholder="질문 내용" value="${esc(q.q)}" aria-label="질문 내용"><label class="chk"><input type="checkbox" data-er${q.req?' checked':''}>필수</label>
      <span class="alord"><button type="button" class="btn sm" data-sy="qup" data-i="${i}" ${i?'':'disabled'} aria-label="위로">▲</button><button type="button" class="btn sm" data-sy="qdn" data-i="${i}" ${i<E.qs.length-1?'':'disabled'} aria-label="아래로">▼</button><button type="button" class="ctx" data-sy="qdel" data-i="${i}" aria-label="질문 삭제">×</button></span></div>
      <div class="wkchips">${Object.keys(SYT).map(t=>chip('qt',t,q.type,SYT[t],` data-i="${i}"`)).join('')}</div>
      ${q.type==='one'||q.type==='multi'?`<div class="fmcols">${(q.opts||[]).map((o,j)=>`<div class="fmc"><input data-eo maxlength="80" placeholder="보기 ${j+1}" value="${esc(o)}"><button type="button" class="ctx" data-sy="odel" data-i="${i}" data-j="${j}" aria-label="보기 삭제">×</button></div>`).join('')}<button type="button" class="btn sm" data-sy="oadd" data-i="${i}">보기 추가</button><label class="chk"><input type="checkbox" data-ee${q.etc?' checked':''}>「기타(직접 입력)」 보기 추가</label></div>`:''}
      ${q.type==='score'?`<div class="wkchips">${chip('qm',5,q.max||5,'5점 척도',` data-i="${i}"`)}${chip('qm',10,q.max||5,'10점 척도',` data-i="${i}"`)}</div>`:''}</li>`).join('')}</ol><button type="button" class="btn sm" data-sy="qadd">질문 추가</button></section>
    <p class="msg apwarn" id="syM" role="status"></p><div class="ctacts"><button class="btn" data-sy="esave">임시 저장</button><button class="btn pri" data-sy="estart">저장 후 시작</button></div></div>`;}
async function sySave(start){syEdKeep();const E=SY.ed,m=$('syM');if(!E.ttl){m.textContent='설문 제목을 입력해 주세요.';return;}if(!E.aud.all&&!(E.aud.depts||[]).length&&!(E.aud.uids||[]).length){m.textContent='대상 부서나 사람을 지정해 주세요.';return;}
  const qs=E.qs.map((q,i)=>Object.assign({},q,{k:'q'+(i+1),opts:q.opts?q.opts.filter(Boolean):undefined}));
  const r=await gApi('POST','sv',{id:E.id,ttl:E.ttl,intro:E.intro,due:E.due,anon:E.anon?1:0,res:E.res,aud:E.aud,qs});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  if(start){const o=await gApi('POST',`sv/${gE(r.id)}/open`,{});if(!o.ok){m.textContent=o.err||'시작하지 못했습니다.';E.id=r.id;return;}noticeMsg('설문을 시작하였습니다.');}else noticeMsg('임시 저장하였습니다. 「설문 시작」을 눌러야 대상자에게 표시됩니다.');
  SY.ed=null;syDoc(r.id);}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.syk||!SY.cur)return;syKeep();const q=SY.cur.sv.qs.find(x=>x.k===t.dataset.syk);
  if(q.type==='one')SY.ans[q.k]=t.value;else{const L=new Set(SY.ans[q.k]||[]);if(t.checked)L.add(t.value);else L.delete(t.value);SY.ans[q.k]=[...L];}syDocDraw();});
document.addEventListener('click',async e=>{const c=e.target.closest('[data-syc]');if(c&&SY.ed&&c.closest('#pSy')){syEdKeep();const E=SY.ed,g=c.dataset.syc,v=c.dataset.v,i=+c.dataset.i;
    if(g==='res')E.res=v;else if(g==='aud')E.aud=v==='all'?{all:1}:{depts:[],uids:[]};else if(g==='dep'){const L=E.aud.depts||[];E.aud.depts=L.includes(v)?L.filter(x=>x!==v):L.concat([v]);}
    else if(g==='qt'){const q=E.qs[i];q.type=v;if((v==='one'||v==='multi')&&!q.opts)q.opts=['',''];if(v!=='one'&&v!=='multi'){delete q.opts;delete q.etc;}if(v==='score')q.max=q.max||5;else delete q.max;}else if(g==='qm')E.qs[i].max=+v;
    syEdDraw();return;}
  const s=e.target.closest('[data-sys]');if(s&&SY.cur&&!s.disabled){syKeep();SY.ans[s.dataset.sys]=+s.dataset.v;syDocDraw();return;}
  const b=e.target.closest('[data-sy]');if(!b||!b.closest('#pSy,#mgDlg'))return;if(b.closest('#mgDlg')&&$('pSy').hidden)return;const k=b.dataset.sy,i=+b.dataset.i;
  if(k==='login'){go('msg');return;}if(k==='box'){SY.box=b.dataset.v;syLoad();return;}if(k==='open'){syDoc(b.dataset.id);return;}if(k==='back'){SY.ed=null;syLoad();return;}
  if(k==='new'){syEdit(null);return;}if(k==='edit'){syEdit(SY.cur);return;}if(k==='res'){syRes();return;}if(k==='doc'){SY.view='doc';syDraw();return;}
  if(k==='submit'){syKeep();b.disabled=true;const r=await gApi('POST',`sv/${gE(SY.cur.sv.id)}/ans`,{ans:SY.ans});b.disabled=false;if(!r.ok){$('syM').textContent=r.err||'제출하지 못했습니다.';return;}noticeMsg('응답을 제출하였습니다.');if(typeof hxLoad==='function')hxLoad(1);syDoc(SY.cur.sv.id);return;}
  if(k==='start'||k==='close'){if(k==='close'&&!await ask('이 설문을 마감하시겠습니까? 마감 후에는 응답을 받지 않습니다.'))return;const r=await gApi('POST',`sv/${gE(SY.cur.sv.id)}/${k==='start'?'open':'close'}`,{});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(k==='start'?'설문을 시작하였습니다.':'설문을 마감하였습니다.');syDoc(SY.cur.sv.id);return;}
  if(k==='due'){msgDlg('마감일 변경',`<div class="sydue"><p class="msg">비우면 직접 마감할 때까지 응답을 받습니다. 마감된 설문도 마감일을 늦추면 다시 응답을 받습니다.</p><label class="rqfld"><span class="rqlb">마감일</span><input type="date" id="syDd" value="${esc(SY.cur.sv.due||'')}"></label><p class="msg apwarn" id="syDm"></p><div class="ctdlgb"><button class="btn" data-syd="x">취소</button><button class="btn pri" data-syd="go">변경</button></div></div>`,el=>{
    el.querySelector('[data-syd="x"]').onclick=()=>msgDlgX();el.querySelector('[data-syd="go"]').onclick=async()=>{const r=await gApi('POST',`sv/${gE(SY.cur.sv.id)}/due`,{due:$('syDd').value});if(!r.ok){$('syDm').textContent=r.err||'변경하지 못했습니다.';return;}msgDlgX();noticeMsg('마감일을 변경하였습니다.');syDoc(SY.cur.sv.id);};});return;}
  if(k==='del'){if(!await ask('이 설문을 삭제하시겠습니까? 응답도 함께 삭제됩니다.'))return;const r=await gApi('POST',`sv/${gE(SY.cur.sv.id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}noticeMsg('삭제하였습니다.');SY.box='mine';syLoad();return;}
  if(!SY.ed)return;syEdKeep();const E=SY.ed;
  if(k==='esave'||k==='estart'){sySave(k==='estart');return;}
  if(k==='qadd'){if(E.qs.length>=30)return;E.qs.push({k:'',q:'',type:'one',opts:['','']});syEdDraw();return;}if(k==='qdel'){E.qs.splice(i,1);syEdDraw();return;}
  if(k==='qup'&&i>0){[E.qs[i-1],E.qs[i]]=[E.qs[i],E.qs[i-1]];syEdDraw();return;}if(k==='qdn'&&i<E.qs.length-1){[E.qs[i+1],E.qs[i]]=[E.qs[i],E.qs[i+1]];syEdDraw();return;}
  if(k==='oadd'){const q=E.qs[i];if(q.opts.length<20)q.opts.push('');syEdDraw();return;}if(k==='odel'){const q=E.qs[i];if(q.opts.length>2)q.opts.splice(+b.dataset.j,1);syEdDraw();return;}
  if(k==='udel'){E.aud.uids.splice(i,1);syEdDraw();return;}
  if(k==='upick'){const P=GS.users.filter(u=>!u.bot||GS.demo);msgDlg('대상자 추가',`<div class="ctpick" data-keep="1">${msgPick(P,{id:'\u0000'},E.aud.uids||[],true)}<div class="ctdlgb"><button class="btn" data-syd="x">취소</button><button class="btn pri" data-syd="go">확인</button></div></div>`,el=>{msgPickWire(el);
    el.querySelector('[data-syd="x"]').onclick=()=>msgDlgX();el.querySelector('[data-syd="go"]').onclick=()=>{E.aud.uids=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);msgDlgX();syEdDraw();};});return;}});
window.__sv={SY,syOpen,syDoc};   // 시험용
