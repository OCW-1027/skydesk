/* ══════════ 3.46.1 양식 관리(새 방식) — 서버 admin/forms(표 판 18) ══════════
   관리자가 결재 양식을 화면에서 등록 · 수정 · 복제 · 숨김 · 순서 변경 · 삭제. 새 양식(편집기 · 표 · 전결 단계표 · 문서 틀)도 모두 수정.
   숨김 = 기안 목록에서만 빠짐(진행 중 · 완료 문서는 그대로). 입력값 검사는 서버가 최종 판단. 드롭다운 없이 칩 · 단추 */
const FM={rows:null,cat:'',view:'list',ed:null,seq:0};
const FMT={text:'한 줄 글',area:'여러 줄 글',date:'날짜',num:'숫자',sel:'선택형',rich:'편집기',table:'표'},FMTPL={'':'없음',gian:'기안문',pum:'품의서',sihang:'시행문'},FMSEC={line:'결재선 한정',open:'부서 공개',conf:'대외비'},FMKEEP=[[1,'1년'],[3,'3년'],[5,'5년'],[10,'10년'],[0,'영구']];
const fmCats=()=>[...new Set((FM.rows||[]).map(f=>(f.spec||{}).cat||'기타'))];
async function fmOpen(){const side=$('fmSide');if(!side)return;if(!GS.on||!(window.__gadm||window.__gfm)){side.hidden=true;$('fmMain').innerHTML=`<div class="gwempty"><p>양식 관리는 관리자만 이용할 수 있습니다.</p></div>`;return;}
  side.hidden=false;if(FM.view==='edit'&&FM.ed){fmSide();fmEdDraw();return;}await fmLoad();}
async function fmLoad(){const k=++FM.seq;FM.view='list';FM.rows=null;fmSide();fmDraw();const r=await gApi('GET','admin/forms');if(k!==FM.seq)return;FM.rows=r.ok?r.forms||[]:[];FM.err=r.ok?'':r.err||'불러오지 못했습니다.';fmSide();fmDraw();}
function fmSide(){const s=$('fmSide');if(!s)return;const C=fmCats(),R=FM.rows||[],hidN=R.filter(f=>f.hid).length;
  s.innerHTML=`<button class="btn pri gwnew" data-fm="new">${gwIc('plus')}<span>새 양식</span></button><nav class="gwnav"><button data-fm="cat" data-v="" aria-current="${FM.view==='list'&&!FM.cat}">${gwIc('book')}<span>전체 양식</span><b class="gwcnt n0">${R.length}</b></button>
    ${C.length?'<h4>분류</h4>':''}${C.map(c=>`<button data-fm="cat" data-v="${esc(c)}" aria-current="${FM.view==='list'&&FM.cat===c}">${gwIc('folder')}<span>${esc(c)}</span><b class="gwcnt n0">${R.filter(f=>((f.spec||{}).cat||'기타')===c).length}</b></button>`).join('')}
    ${hidN?`<h4>상태</h4><button data-fm="cat" data-v="__hid" aria-current="${FM.view==='list'&&FM.cat==='__hid'}">${gwIc('eye')}<span>숨긴 양식</span><b class="gwcnt n0">${hidN}</b></button>`:''}${window.__gadm?`<h4>설정</h4><button data-fm="set" aria-current="${FM.view==='set'}">${gwIc('doc')}<span>문서 설정 · 첨부 한도</span></button>`:''}</nav>`;}
function fmList(){const R=FM.rows||[];return FM.cat==='__hid'?R.filter(f=>f.hid):FM.cat?R.filter(f=>((f.spec||{}).cat||'기타')===FM.cat):R;}
function fmJeonTxt(s){const j=s.jeon;if(!j)return '—';if(Array.isArray(j.tiers))return `금액 ${j.tiers.length}구간`;return `${apvNumFmt(j.max)} 이하 전결`;}
function fmDraw(){const el=$('fmMain');if(!el)return;if(FM.view==='edit')return fmEdDraw();if(FM.view==='set')return fmSetDraw();$('fmTtl').textContent=FM.cat==='__hid'?'숨긴 양식':FM.cat||'전체 양식';$('fmBar').innerHTML='';
  if(!FM.rows){el.innerHTML=`<div class="gwempty">${tx('gw.load')}</div>`;return;}if(FM.err){el.innerHTML=`<div class="gwempty"><p>${esc(FM.err)}</p></div>`;return;}
  const L=fmList(),all=FM.rows;
  el.innerHTML=`<p class="msg fmlead">결재 양식의 입력 칸 · 문서 틀 · 결재선 규칙 · 전결 단계표를 관리합니다. 수정한 내용은 새로 기안하는 문서부터 적용되며, 이미 상신된 문서는 바뀌지 않습니다.</p>
    ${L.length?`<div class="fmrows">${L.map(f=>{const s=f.spec||{},i=all.indexOf(f);return `<div class="fmrow${f.hid?' hid':''}"><span class="fmord"><button class="btn sm" data-fm="up" data-id="${esc(f.id)}" ${i?'':'disabled'} aria-label="위로">▲</button><button class="btn sm" data-fm="dn" data-id="${esc(f.id)}" ${i<all.length-1?'':'disabled'} aria-label="아래로">▼</button></span>
      <span class="fmnm"><b>${esc(f.nm)}</b>${f.hid?' <span class="gwpill p-wd">숨김</span>':''}<small>${esc(s.cat||'기타')} · 입력 칸 ${(s.fields||[]).length}개${s.tpl?' · '+esc(FMTPL[s.tpl]||''):''} · 결재 ${s.depth||1}단계${(s.agr||[]).length?' · 합의 '+esc(s.agr.join(', ')):''} · 전결 ${fmJeonTxt(s)}</small><small>사용 ${f.used||0}건${s.link?' · 휴가 연동':''}</small></span>
      <span class="fmbt"><button class="btn sm" data-fm="edit" data-id="${esc(f.id)}">수정</button><button class="btn sm" data-fm="copy" data-id="${esc(f.id)}">복제</button><button class="btn sm" data-fm="hide" data-id="${esc(f.id)}">${f.hid?'다시 표시':'숨김'}</button><button class="btn sm warn" data-fm="del" data-id="${esc(f.id)}">삭제</button></span></div>`;}).join('')}</div>`:`<div class="gwempty"><p>양식이 없습니다.</p></div>`}`;}
/* ── 편집 ── */
function fmEdit(f,copy){const s=f?JSON.parse(JSON.stringify(f.spec||{})):{fields:[{k:'body',label:'본문',type:'rich',req:1}],depth:2,agr:[],agr_block:1,edit:1,cat:FM.cat&&FM.cat!=='__hid'?FM.cat:'일반'};
  if(s.jeon&&!Array.isArray(s.jeon.tiers)&&s.jeon.k){const d=s.depth||1;s.jeon={k:s.jeon.k,tiers:[{max:s.jeon.max,depth:Math.max(1,d-1)},{depth:d}]};}   // 예전 방식(한 금액 이하 전결) → 같은 뜻의 단계표
  FM.ed={id:f&&!copy?f.id:'',ord:f?(copy?f.ord+5:f.ord):((FM.rows||[]).length*10),nm:f?(copy?f.nm+' (복사본)':f.nm):'',spec:s,newCat:''};FM.view='edit';fmSide();fmEdDraw();}
function fmKey(L,p){let n=1;while(L.some(x=>x.k===p+n))n++;return p+n;}
function fmNumKeys(F){const o=[];F.forEach(f=>{if(f.type==='num')o.push([f.k,f.label||f.k]);if(f.type==='table')(f.cols||[]).forEach(c=>{if(c.type==='num'&&c.sum)o.push([f.k+'.'+c.k,`${f.label||f.k} 합계(${c.label||c.k})`]);});});return o;}
function fmKeep(){const E=FM.ed;if(!E||!$('fmN'))return;const S=E.spec;E.nm=$('fmN').value.trim();E.newCat=($('fmCn')||{}).value||'';
  document.querySelectorAll('#fmMain .fmf').forEach(row=>{const f=S.fields[+row.dataset.i];if(!f)return;f.label=row.querySelector('[data-fl]').value.trim();f.req=row.querySelector('[data-fr]').checked?1:0;const o=row.querySelector('[data-fo]');if(o)f.opts=o.value.split(',').map(v=>v.trim()).filter(Boolean);
    row.querySelectorAll('.fmc').forEach(cr=>{const c=(f.cols||[])[+cr.dataset.c];if(!c)return;c.label=cr.querySelector('[data-cl]').value.trim();c.sum=cr.querySelector('[data-cs]')&&cr.querySelector('[data-cs]').checked?1:0;});});
  if(S.jeon&&S.jeon.tiers)document.querySelectorAll('#fmMain .fmt').forEach(tr=>{const x=S.jeon.tiers[+tr.dataset.i];if(!x)return;const m=tr.querySelector('[data-tm]');if(m)x.max=m.value.replace(/[,\s]/g,'');const a=tr.querySelector('[data-ta]').value.split(',').map(v=>v.trim()).filter(Boolean);if(a.length)x.agr=a;else delete x.agr;});
  S.agr_block=($('fmAb')||{}).checked?1:0;S.edit=($('fmEe')||{}).checked?1:0;if($('fmRv')){if($('fmRv').checked)delete S.noRecv;else S.noRecv=1;}if($('fmFi')){if($('fmFi').checked)delete S.files;else S.files=0;}
  {const be=document.querySelector('#fmMain .sedarea[data-k="__b0"]');if(be){const B=sedBlocks(be);if(B.b&&B.b.length)S.body0=B;else delete S.body0;}}}   /* 3.57.0 본문 틀 */
function fmEdDraw(){const el=$('fmMain'),E=FM.ed,S=E.spec,F=S.fields||[];$('fmTtl').textContent=i18nMsgL(E.id?`양식 수정 — ${E.nm}`:'새 양식');$('fmBar').innerHTML=`<button class="btn" data-fm="cancel">목록</button>`;
  const chip=(grp,v,cur,lb,x)=>`<button type="button" class="wkpick sm" data-fmc="${grp}" data-v="${esc(String(v))}"${x||''} aria-pressed="${String(cur)===String(v)}">${esc(lb)}</button>`;
  const deps=(GS.depts||[]).map(d=>d.nm),NK=fmNumKeys(F),J=S.jeon&&Array.isArray(S.jeon.tiers)?S.jeon:null;
  el.innerHTML=`<div class="ctform fmform">
    <section class="fmsec"><h3>기본 정보</h3>
      <label class="rqfld rqw"><span class="rqlb">양식 이름 <i class="apreq">필수</i></span><input id="fmN" maxlength="30" value="${esc(E.nm)}"></label>
      <div class="rqfld rqw"><span class="rqlb">분류</span><div class="wkchips">${[...new Set(fmCats().concat(S.cat?[S.cat]:[]))].map(c=>chip('cat',c,S.cat||'기타',c)).join('')}<input id="fmCn" class="fmcn" maxlength="20" placeholder="새 분류 입력" value="${esc(E.newCat)}"></div></div>
      <div class="rqfld rqw"><span class="rqlb">문서 틀</span><div class="wkchips">${Object.keys(FMTPL).map(k=>chip('tpl',k,S.tpl||'',FMTPL[k])).join('')}</div></div>
      <div class="ctrow"><div class="rqfld"><span class="rqlb">기본 보안 등급</span><div class="wkchips">${Object.keys(FMSEC).map(k=>chip('sec',k,S.sec||'line',FMSEC[k])).join('')}</div></div><div class="rqfld"><span class="rqlb">기본 보존 연한</span><div class="wkchips">${FMKEEP.map(([v,l])=>chip('keep',v,S.keep!=null?S.keep:5,l)).join('')}</div></div></div>
      <div class="ctrow"><label class="chk"><input type="checkbox" id="fmRv"${S.noRecv?'':' checked'}>수신 · 참조 지정 사용</label><label class="chk"><input type="checkbox" id="fmFi"${S.files===0?'':' checked'}>첨부 파일 허용</label>${S.link?`<span class="msg">휴가 연동 양식(근태와 연결) — 연동 설정은 유지됩니다.</span>`:''}</div></section>
    <section class="fmsec"><h3>입력 칸 <small class="msg">최대 20개</small></h3><ol class="fmfs">${F.map((f,i)=>`<li class="fmf" data-i="${i}"><div class="fmfh"><b class="fmfn">${i+1}</b><input data-fl maxlength="30" placeholder="칸 이름" value="${esc(f.label||'')}" aria-label="칸 이름"><label class="chk"><input type="checkbox" data-fr${f.req?' checked':''}>필수</label>
        <span class="alord"><button type="button" class="btn sm" data-fm="fup" data-i="${i}" ${i?'':'disabled'} aria-label="위로">▲</button><button type="button" class="btn sm" data-fm="fdn" data-i="${i}" ${i<F.length-1?'':'disabled'} aria-label="아래로">▼</button><button type="button" class="ctx" data-fm="fdel" data-i="${i}" aria-label="칸 삭제">×</button></span></div>
        <div class="wkchips">${Object.keys(FMT).map(k=>chip('ft',k,f.type,FMT[k],` data-i="${i}"`)).join('')}</div>
        ${f.type==='sel'?`<input data-fo class="fmo" maxlength="400" placeholder="고를 값을 쉼표로 나눠 입력(2개 이상)" value="${esc((f.opts||[]).join(', '))}">`:''}
        ${f.type==='table'?`<div class="fmcols">${(f.cols||[]).map((c,j)=>`<div class="fmc" data-c="${j}"><input data-cl maxlength="30" placeholder="열 이름" value="${esc(c.label||'')}"><span class="wkchips">${chip('ct','text',c.type,'글',` data-i="${i}" data-c="${j}"`)}${chip('ct','num',c.type,'숫자',` data-i="${i}" data-c="${j}"`)}</span>${c.type==='num'?`<label class="chk"><input type="checkbox" data-cs${c.sum?' checked':''}>합계</label>`:''}<button type="button" class="ctx" data-fm="cdel" data-i="${i}" data-c="${j}" aria-label="열 삭제">×</button></div>`).join('')}<button type="button" class="btn sm" data-fm="cadd" data-i="${i}">열 추가</button></div>`:''}</li>`).join('')}</ol>
      <button type="button" class="btn sm" data-fm="fadd">칸 추가</button></section>
    <section class="fmsec"><h3>결재선 규칙</h3>
      <div class="rqfld rqw"><span class="rqlb">결재 단계 수(기안자 부서장부터 차례로)</span><div class="wkchips">${[1,2,3,4,5].map(n=>chip('depth',n,S.depth||1,n+'단계')).join('')}</div></div>
      <div class="rqfld rqw"><span class="rqlb">기본 수신 부서(기안 화면에 미리 지정 — 기안자가 바꿀 수 있음)</span><div class="wkchips fmdeps">${deps.map(d=>`<button type="button" class="wkpick sm" data-fmc="rdef" data-v="${esc(d)}" aria-pressed="${(S.recvDef||[]).includes(d)}">${esc(d)}</button>`).join('')}</div></div>
      <div class="rqfld rqw"><span class="rqlb">기본 참조 부서(기안 화면에 미리 지정 — 기안자가 바꿀 수 있음)</span><div class="wkchips fmdeps">${deps.map(d=>`<button type="button" class="wkpick sm" data-fmc="cdef" data-v="${esc(d)}" aria-pressed="${(S.ccDef||[]).includes(d)}">${esc(d)}</button>`).join('')}</div></div>
      ${(S.fields||[]).some(f=>f.type==='sel')?`<div class="rqfld rqw"><span class="rqlb">본인 전결(이 값을 고르면 결재 없이 완료 · 소속 팀장 · 파트장 · 인사 담당 참조)</span><div class="wkchips">${(S.fields||[]).filter(f=>f.type==='sel').flatMap(f=>(f.opts||[]).map(o=>`<button type="button" class="wkpick sm" data-fmc="self" data-k="${esc(f.k)}" data-v="${esc(o)}" aria-pressed="${!!(S.self&&S.self.k===f.k&&(S.self.v||[]).includes(o))}">${esc(f.label)}: ${esc(o)}</button>`)).join('')}</div></div>`:''}
      <div class="rqfld rqw"><span class="rqlb">합의 부서(그 부서장이 마지막 결재 앞에서 합의)</span><div class="wkchips fmdeps">${deps.map(d=>`<button type="button" class="wkpick sm" data-fmc="agr" data-v="${esc(d)}" aria-pressed="${(S.agr||[]).includes(d)}">${esc(d)}</button>`).join('')}</div></div>
      <div class="ctrow"><label class="chk"><input type="checkbox" id="fmAb"${S.agr_block===0?'':' checked'}>합의 단계에서 반려하면 문서를 반려 처리</label><label class="chk"><input type="checkbox" id="fmEe"${S.edit?' checked':''}>기안자가 결재선을 수정할 수 있음</label></div></section>
    <section class="fmsec"><h3>전결 단계표</h3>
      <div class="rqfld rqw"><span class="rqlb">기준 금액 칸</span><div class="wkchips">${chip('jk','',J?J.k:'','사용 안 함')}${NK.map(([k,l])=>chip('jk',k,J?J.k:'',l)).join('')}</div>${NK.length?'':'<small class="msg">숫자 칸이나 합계를 내는 표 열이 있어야 전결 단계표를 쓸 수 있습니다.</small>'}</div>
      ${J?`<table class="fmtier"><thead><tr><th>금액 상한(원)</th><th>결재 단계</th><th>추가 합의 부서</th><th></th></tr></thead><tbody>${J.tiers.map((x,i)=>{const last=i===J.tiers.length-1;return `<tr class="fmt" data-i="${i}"><td>${last?'<span class="msg">그 이상 전부</span>':`<input data-tm class="apnum" inputmode="decimal" maxlength="20" value="${esc(x.max!=null?apvNumFmt(x.max):'')}">`}</td><td><span class="wkchips">${[1,2,3,4,5].map(n=>chip('td',n,x.depth||1,String(n),` data-i="${i}"`)).join('')}</span></td><td><input data-ta maxlength="120" placeholder="예: 재무팀" value="${esc((x.agr||[]).join(', '))}"></td><td>${J.tiers.length>1?`<button type="button" class="ctx" data-fm="tdel" data-i="${i}" aria-label="구간 삭제">×</button>`:''}</td></tr>`;}).join('')}</tbody></table>${J.tiers.length<6?`<button type="button" class="btn sm" data-fm="tadd">구간 추가</button>`:''}`:''}</section>
    ${fmDefHtml(S)}
    <p class="msg apwarn" id="fmM" role="status"></p><div class="ctacts"><button class="btn" data-fm="cancel">취소</button><button class="btn pri" data-fm="save">${E.id?'저장':'등록'}</button></div></div>`;}
async function fmSave(){fmKeep();const E=FM.ed,S=JSON.parse(JSON.stringify(E.spec)),m=$('fmM');if(!E.nm){m.textContent='양식 이름을 입력해 주세요.';return;}if(E.newCat.trim())S.cat=E.newCat.trim();
  if(!S.fields.length){m.textContent='입력 칸을 하나 이상 추가해 주세요.';return;}if(S.fields.some(f=>!f.label)){m.textContent='이름이 빈 입력 칸이 있습니다.';return;}if(!S.tpl)delete S.tpl;
  if(S.jeon&&S.jeon.tiers){const T=S.jeon.tiers;T.forEach((x,i)=>{if(i===T.length-1)delete x.max;});}
  const b=document.querySelector('[data-fm="save"]');if(b)b.disabled=true;const r=await gApi('POST','admin/forms',{id:E.id,nm:E.nm,spec:S,ord:E.ord});if(b)b.disabled=false;if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  noticeMsg(E.id?'양식을 저장했습니다.':'양식을 등록했습니다.');FM.ed=null;await fmLoad();}
async function fmMove(id,d){const R=FM.rows,i=R.findIndex(f=>f.id===id),j=i+d;if(i<0||j<0||j>=R.length)return;[R[i],R[j]]=[R[j],R[i]];fmDraw();const r=await gApi('POST','admin/forms/order',{ids:R.map(f=>f.id)});if(!r.ok){noticeMsg(r.err||'순서를 바꾸지 못했습니다.',1);fmLoad();}}
document.addEventListener('click',async e=>{const c=e.target.closest('[data-fmc]');if(c&&FM.ed&&c.closest('#pFm')){fmKeep();const S=FM.ed.spec,g=c.dataset.fmc,v=c.dataset.v,i=+c.dataset.i;
    if(g==='cat'){S.cat=v;FM.ed.newCat='';}else if(g==='tpl'){if(v)S.tpl=v;else delete S.tpl;}else if(g==='sec')S.sec=v;else if(g==='keep')S.keep=+v;else if(g==='depth')S.depth=+v;
    else if(g==='agr'){S.agr=S.agr||[];S.agr=S.agr.includes(v)?S.agr.filter(x=>x!==v):S.agr.concat([v]);}
    else if(g==='cdef'){const r=S.ccDef||[];S.ccDef=r.includes(v)?r.filter(x=>x!==v):r.concat([v]).slice(0,10);}
    else if(g==='rdef'){const r=S.recvDef||[];S.recvDef=r.includes(v)?r.filter(x=>x!==v):r.concat([v]).slice(0,10);if(S.recvDef.length)S.recv=1;else S.recvDef=[];}
    else if(g==='self'){const k=c.dataset.k;if(!S.self||S.self.k!==k)S.self={k,v:[]};S.self.v=S.self.v.includes(v)?S.self.v.filter(x=>x!==v):S.self.v.concat([v]);if(!S.self.v.length)S.self=0;}   /* W516-01: 해제는 0으로 저장(서버 보완이 되살리지 않게) */
    else if(g==='ft'){const f=S.fields[i];f.type=v;if(v==='sel'&&!f.opts)f.opts=[];if(v!=='sel')delete f.opts;if(v==='table'&&!f.cols)f.cols=[{k:'c1',label:'항목',type:'text'},{k:'c2',label:'금액(원)',type:'num',sum:1}];if(v!=='table'){delete f.cols;delete f.max;}
      if(S.jeon&&S.jeon.tiers&&!fmNumKeys(S.fields).some(x=>x[0]===S.jeon.k))delete S.jeon;}
    else if(g==='ct'){const col=S.fields[i].cols[+c.dataset.c];col.type=v;if(v!=='num')delete col.sum;if(S.jeon&&S.jeon.tiers&&!fmNumKeys(S.fields).some(x=>x[0]===S.jeon.k))delete S.jeon;}
    else if(g==='jk'){if(!v)delete S.jeon;else if(S.jeon&&S.jeon.tiers)S.jeon.k=v;else S.jeon={k:v,tiers:[{max:'1000000',depth:1},{depth:Math.max(1,S.depth||2)}]};}
    else if(g==='td'){S.jeon.tiers[i].depth=+v;}
    fmEdDraw();return;}
  const b=e.target.closest('[data-fm]');if(!b||!b.closest('#pFm'))return;const k=b.dataset.fm,id=b.dataset.id,f=id?(FM.rows||[]).find(x=>x.id===id):null;
  if(k==='ldef'){fmKeep();const S=FM.ed.spec;apvLineDlg(S.lineDef||[],st=>{S.lineDef=st.map(x=>({kind:x.kind,uids:x.uids}));fmEdDraw();});return;}if(k==='ldefx'){fmKeep();delete FM.ed.spec.lineDef;fmEdDraw();return;}
  if(k==='pdef'){fmKeep();fmPickU(b.dataset.v,FM.ed.spec,()=>fmEdDraw());return;}if(k==='pdefx'){fmKeep();const [kk,id]=b.dataset.v.split('|'),S=FM.ed.spec;S[kk]=(S[kk]||[]).filter(x=>x!==id);if(!S[kk].length)delete S[kk];fmEdDraw();return;}
  if(k==='fmadm'){fmPickU('fmAdm',FM.set,()=>fmDraw());return;}if(k==='fmadmx'){FM.set.fmAdm=(FM.set.fmAdm||[]).filter(x=>x!==b.dataset.v);fmDraw();return;}
  if(k==='set'){FM.view='set';FM.ed=null;FM.set=null;fmSide();fmDraw();const r=await gApi('GET','gw/admin');FM.set=r.ok?r:{err:r.err||'불러오지 못했습니다.'};if(FM.view==='set')fmDraw();return;}
  if(k==='setsave'){const mb=Number($('fmSMb').value),n=Number($('fmSN').value),m=$('fmSM');const r=await gApi('POST','gw/admin',{file:{mb,n},fmAdm:FM.set.fmAdm||[]});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}noticeMsg('문서 설정을 저장했습니다.');try{gwFcfg(1);}catch(x){}const g=await gApi('GET','gw/admin');if(g.ok)FM.set=g;fmDraw();return;}
  if(k==='cat'){FM.cat=b.dataset.v;FM.view='list';FM.ed=null;fmSide();fmDraw();return;}
  if(k==='new'){fmEdit(null);return;}if(k==='edit'){fmEdit(f);return;}if(k==='copy'){fmEdit(f,1);return;}
  if(k==='cancel'){FM.ed=null;FM.view='list';fmSide();fmDraw();return;}if(k==='save'){fmSave();return;}
  if(k==='up'||k==='dn'){fmMove(id,k==='up'?-1:1);return;}
  if(k==='hide'){const r=await gApi('POST',`admin/forms/${gE(id)}/hide`,{on:f.hid?0:1});if(!r.ok){noticeMsg(r.err||'처리하지 못했습니다.',1);return;}noticeMsg(r.hid?'양식을 숨겼습니다. 기안 목록에 표시되지 않습니다.':'양식을 다시 표시합니다.');fmLoad();return;}
  if(k==='del'){if(!await ask(`「${f.nm}」 양식을 삭제하시겠습니까? 이미 상신된 문서는 그대로 남습니다.${f.used?` (사용 ${f.used}건 — 숨김을 권장합니다)`:''}`))return;const r=await gApi('POST',`admin/forms/${gE(id)}/del`,{});if(!r.ok){noticeMsg(r.err||'삭제하지 못했습니다.',1);return;}noticeMsg('양식을 삭제했습니다.');fmLoad();return;}
  fmKeep();const S=FM.ed&&FM.ed.spec,i=+b.dataset.i;if(!S)return;
  if(k==='fadd'){if(S.fields.length>=20){$('fmM').textContent='입력 칸은 20개까지입니다.';return;}S.fields.push({k:fmKey(S.fields,'f'),label:'',type:'text'});fmEdDraw();const L=document.querySelectorAll('#fmMain [data-fl]');if(L.length)L[L.length-1].focus();return;}
  if(k==='fup'&&i>0){[S.fields[i-1],S.fields[i]]=[S.fields[i],S.fields[i-1]];fmEdDraw();return;}if(k==='fdn'&&i<S.fields.length-1){[S.fields[i+1],S.fields[i]]=[S.fields[i],S.fields[i+1]];fmEdDraw();return;}
  if(k==='fdel'){S.fields.splice(i,1);if(S.jeon&&S.jeon.tiers&&!fmNumKeys(S.fields).some(x=>x[0]===S.jeon.k))delete S.jeon;fmEdDraw();return;}
  if(k==='cadd'){const C=S.fields[i].cols;if(C.length>=8){$('fmM').textContent='표의 열은 8개까지입니다.';return;}C.push({k:fmKey(C,'c'),label:'',type:'text'});fmEdDraw();return;}
  if(k==='cdel'){const C=S.fields[i].cols;if(C.length<=2){$('fmM').textContent='표의 열은 2개 이상이어야 합니다.';return;}C.splice(+b.dataset.c,1);fmEdDraw();return;}
  if(k==='tadd'){const T=S.jeon.tiers,last=T[T.length-1];T.splice(T.length-1,0,{max:'',depth:last.depth});fmEdDraw();return;}
  if(k==='tdel'){S.jeon.tiers.splice(i,1);fmEdDraw();return;}});
window.__fm={FM,fmOpen};   // 시험용

/* 3.56.0 문서 설정: 회사별 첨부 한도 — 파일당 1 ~ 20MB(900KB 조각으로 나눠 저장) · 문서당 1 ~ 30개, 지금까지 저장한 첨부 용량 */
function fmSetDraw(){const el=$('fmMain');$('fmTtl').textContent='문서 설정 · 첨부 한도';$('fmBar').innerHTML='';const S=FM.set;
  if(!S){el.innerHTML='<p class="msg">불러오는 중…</p>';return;}if(S.err){el.innerHTML=`<div class="gwempty"><p>${esc(S.err)}</p></div>`;return;}
  const F=S.file||{max:1500000,n:10},mb=x=>(x/1e6).toFixed(1);
  el.innerHTML=`<section class="mysec"><h4>첨부 파일 한도</h4><p class="msg">결재 문서 · 게시판 · 계약 · 사규 문서의 첨부에 함께 적용됩니다. 큰 파일은 900KB씩 나눠 저장하고 내려받을 때 다시 합칩니다.</p>
    <div class="cfgrid"><label class="rqfld"><span class="rqlb">파일당 최대</span><span class="cfin"><input type="number" id="fmSMb" min="1" max="20" step="0.5" value="${mb(F.max)}"><small>MB <span class="msg">(1 ~ 20, 기본 1.5)</span></small></span></label>
      <label class="rqfld"><span class="rqlb">문서당 첨부 개수</span><span class="cfin"><input type="number" id="fmSN" min="1" max="30" step="1" value="${F.n}"><small>개 <span class="msg">(1 ~ 30, 기본 10)</span></small></span></label></div>
    <p class="msg">지금까지 저장한 첨부 ${(S.used/1e6).toLocaleString(undefined,{maximumFractionDigits:1})}MB${S.upng?` · 전송 중 ${(S.upng/1e6).toLocaleString(undefined,{maximumFractionDigits:1})}MB`:''}(원본 크기 기준 — 데이터베이스에는 약 1.3배로 저장) · Cloudflare D1 무료 저장 공간은 5GB(다른 자료 포함)입니다. 20MB보다 큰 파일이 필요하면 파일 저장소(R2)를 연결해야 합니다.</p>
    </section><section class="mysec"><h4>양식 관리 담당자</h4><p class="msg">관리자 말고도 이 사람들이 양식을 등록 · 수정 · 숨길 수 있습니다(문서 설정 · 권한 관리는 관리자만).</p>${fmPplHtml(FM.set.fmAdm||[],'fmadmx',null)}<button class="btn sm" data-fm="fmadm">＋ 담당자</button>
    <p class="msg apwarn" id="fmSM" role="status"></p><div class="ctacts"><button class="btn pri" data-fm="setsave">저장</button></div></section>`;}

/* 3.57.0 기안 기본값: 본문 틀 · 기본 결재선 · 기본 수신인 · 참조인 — 기안 화면에 미리 들어가고 기안자가 바꿀 수 있음 */
function fmPplHtml(L,xk,key){return `<div class="rqppl">${L.map(id=>{const w=apvU(id)||{};return `<span class="appl">${esc(w.nm||'(알 수 없음)')}${w.dept?` <small>${esc(w.dept)}</small>`:''}<button type="button" data-fm="${xk}" data-v="${key?key+'|':''}${esc(id)}" aria-label="빼기">✕</button></span>`;}).join('')}</div>`;}
function fmDefHtml(S){const L=S.lineDef||[],nm=id=>(apvU(id)||{}).nm||'(알 수 없음)';
  return `<section class="fmsec"><h3>기안 기본값 <small class="msg">기안 화면에 미리 들어가고, 기안자가 바꿀 수 있습니다</small></h3>
    <div class="rqfld rqw"><span class="rqlb">본문 틀 <small class="msg">비워 두면 문서 종류의 기본 문안 · 기안 화면의 「기본 문안 불러오기」도 이 틀</small></span>${sedHtml('__b0',S.body0||null,'본문 틀',{})}</div>
    <div class="rqfld rqw"><span class="rqlb">기본 결재선</span>${S.edit?`${L.length?`<ol class="fmline">${L.map(x=>`<li><b>${esc(APKIND[x.kind]||x.kind)}</b> ${x.uids.map(nm).map(esc).join(', ')}</li>`).join('')}</ol>`:'<p class="msg">지정 안 함 — 조직도로 자동 지정</p>'}<div class="ctacts"><button type="button" class="btn sm" data-fm="ldef">${L.length?'결재선 수정':'＋ 기본 결재선'}</button>${L.length?'<button type="button" class="btn sm" data-fm="ldefx">삭제</button>':''}</div>`:'<p class="msg">「기안자가 결재선을 수정할 수 있음」을 켠 양식에서만 지정합니다. 그 밖에는 조직도로 자동 지정됩니다.</p>'}</div>
    ${S.noRecv?'':`<div class="rqfld rqw"><span class="rqlb">기본 수신인</span>${fmPplHtml(S.recvUDef||[],'pdefx','recvUDef')}<button type="button" class="btn sm" data-fm="pdef" data-v="recvUDef">＋ 수신인</button></div>
    <div class="rqfld rqw"><span class="rqlb">기본 참조인</span>${fmPplHtml(S.ccUDef||[],'pdefx','ccUDef')}<button type="button" class="btn sm" data-fm="pdef" data-v="ccUDef">＋ 참조인</button></div>`}</section>`;}
function fmPickU(k,obj,done){const P=(GS.users||[]).filter(u=>(!u.bot||GS.demo)&&u.role!=='V'),lim=k==='ccUDef'?30:20;
  msgDlg(k==='fmAdm'?'양식 관리 담당자':k==='recvUDef'?'기본 수신인':'기본 참조인',`<div class="ctpick">${msgPick(P,{id:'\u0000'},obj[k]||[],true)}<div class="ctdlgb"><button class="btn" data-fmp="x">취소</button><button class="btn pri" data-fmp="go">확인</button></div></div>`,el=>{msgPickWire(el);
    el.querySelector('[data-fmp="x"]').onclick=()=>msgDlgX();el.querySelector('[data-fmp="go"]').onclick=()=>{const ids=[...el.querySelectorAll('input[name="mgpk"]:checked')].map(x=>x.value);if(ids.length>lim){noticeMsg(`${lim}명까지 지정할 수 있습니다.`,1);return;}if(ids.length)obj[k]=ids;else delete obj[k];msgDlgX();done();};});}
document.addEventListener('change',e=>{if((e.target.id==='fmEe'||e.target.id==='fmRv')&&FM.ed&&e.target.closest('#pFm')){fmKeep();fmEdDraw();}});   /* 3.57.0 기본 결재선 · 수신 칸을 바로 보이거나 숨김 */
