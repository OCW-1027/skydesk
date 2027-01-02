/* ══════════ 3.141.0 G4 사용자 추가 언어(관리자 → 언어) ══════════
   관리자가 언어(코드 · 이름)를 추가하면 기본 문구(한국어 화면 문구 전체 + 직접 추가한 문구)를 표로 보여 주고 언어별로 번역을 입력.
   비운 문구는 한국어 그대로. 과정명 · 부서 이름처럼 자료로 들어간 글도 「문구 추가」로 넣으면 그 언어 화면에서 바뀜(교육대장 화면 · 인쇄 미리보기 포함).
   서버 settings 'lang:<코드>'(admin/lang/<코드> 저장 · /del 삭제, lang · lang/<코드> 읽기). CSV(ko,en,번역)로 다운로드해 번역 담당자에게 맡기고 다시 올릴 수 있음 */
const LGX={list:null,code:'',nm:'',dict:null,q:'',f:'all',pg:0,dirty:0,err:'',busy:0};
const LGX_PG=100;
function lgxSrv(){return typeof lgSrv==='function'&&lgSrv();}
async function lgxLoad(){LGX.err='';const r=await gApi('GET','lang');LGX.list=r.ok?r.langs:[];if(!r.ok)LGX.err=r.err||'불러오지 못했습니다.';renderAdm();}
function lgxBase(){const D=LGX.dict||{},own=Object.keys(D).filter(k=>!Object.hasOwn(I18N_EN,k));return own.concat(Object.keys(I18N_EN));}
function lgxCsvCell(v){v=String(v==null?'':v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function lgxCsvParse(t){const R=[];let row=[],c='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=ch;continue;}
    if(ch==='"')q=true;else if(ch===','){row.push(c);c='';}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(c);c='';if(row.some(x=>x!==''))R.push(row);row=[];}else c+=ch;}
  row.push(c);if(row.some(x=>x!==''))R.push(row);return R;}
function lgxList(box){
  if(!lgxSrv()){box.innerHTML='<p class="msg">추가 언어는 서버에 연결된 사이트에서 관리자가 만듭니다.</p>';return;}
  if(LGX.list==null){box.innerHTML='<p class="msg">불러오는 중입니다…</p>';lgxLoad();return;}
  const rows=LGX.list.map(x=>[`<b class="mono">${esc(x.code)}</b>`,esc(x.nm),`${x.n.toLocaleString()} / ${Object.keys(I18N_EN).length.toLocaleString()}`,x.u?tsTxt(x.u):'–',`<button class="btn sm" data-lgx="edit" data-v="${esc(x.code)}">문구 입력</button> <button class="btn sm danger" data-lgx="del" data-v="${esc(x.code)}">삭제</button>`]);
  box.innerHTML=`<div class="form admnf"><h3>언어 추가</h3><div class="fields"><label class="fld"><span>언어 코드</span><input type="text" id="lgxCode" maxlength="8" placeholder="예: ja, vi, zh-tw" style="width:130px" autocapitalize="off" spellcheck="false"></label><label class="fld"><span>언어 이름(그 언어로)</span><input type="text" id="lgxNm" maxlength="30" placeholder="예: 日本語" style="width:160px"></label><button class="btn pri" id="lgxAdd">추가</button><span class="msg" id="lgxMsg">${esc(LGX.err)}</span></div></div>
    ${admT(['코드','이름','입력한 문구','수정 일시','관리'],rows)}
    <p class="msg admnote">한국어 · 영어는 기본으로 있습니다. 추가한 언어는 화면 오른쪽 위 언어 단추에서 선택합니다. 입력하지 않은 문구는 한국어로 보입니다. 과정명 · 부서 이름처럼 직접 입력한 글은 「문구 추가」로 넣으면 그 언어 화면(교육대장 · 인쇄 미리보기 포함)에서 변경됩니다. 영문 재직 · 경력증명서는 영어판을 사용합니다.</p>`;
  $('lgxAdd').addEventListener('click',async()=>{const c=$('lgxCode').value.trim().toLowerCase(),n=$('lgxNm').value.trim(),m=$('lgxMsg');
    if(!/^[a-z]{2,3}(-[a-z0-9]{2,4})?$/.test(c)){m.textContent='언어 코드는 영문 소문자 2 ~ 3자(예: ja, vi, zh-tw)로 입력해 주세요.';return;}if(!n){m.textContent='언어 이름을 입력해 주세요.';return;}
    if(LGX.list.some(x=>x.code===c)){m.textContent='이미 있는 언어입니다. 「문구 입력」에서 수정해 주세요.';return;}
    const r=await gApi('POST','admin/lang/'+c,{nm:n,dict:{}});if(!r.ok){m.textContent=r.err||'추가하지 못했습니다.';return;}LGX.list=null;Object.assign(LGX,{code:c,nm:n,dict:{},q:'',f:'all',pg:0,dirty:0});renderAdm();});
}
function lgxEdit(box){const D=LGX.dict||{},q=LGX.q.trim().toLowerCase(),B=lgxBase(),
    L=B.filter(k=>(LGX.f==='all'||(LGX.f==='empty'?!D[k]:!!D[k]))&&(!q||k.toLowerCase().includes(q)||String(I18N_EN[k]||'').toLowerCase().includes(q)||String(D[k]||'').toLowerCase().includes(q))),
    pages=Math.max(1,Math.ceil(L.length/LGX_PG));if(LGX.pg>=pages)LGX.pg=pages-1;const P=L.slice(LGX.pg*LGX_PG,(LGX.pg+1)*LGX_PG),done=B.filter(k=>D[k]).length;
  const chip=(v,l)=>`<button class="wkpick sm" data-lgx="f" data-v="${v}" aria-pressed="${LGX.f===v}">${l}</button>`;
  box.innerHTML=`<div class="admbar"><button class="btn" data-lgx="back">목록으로</button><b>${esc(LGX.nm)} <span class="mono">(${esc(LGX.code)})</span></b><span class="msg">${done.toLocaleString()} / ${B.length.toLocaleString()} 입력${LGX.dirty?' · 저장하지 않은 변경 있음':''}</span><button class="btn pri" data-lgx="save"${LGX.busy?' disabled':''}>저장</button><button class="btn" data-lgx="csv">CSV 다운로드</button><label class="btn">CSV 업로드<input type="file" id="lgxFile" accept=".csv,text/csv" hidden></label></div>
    <div class="admbar"><label class="fld"><span>언어 이름</span><input type="text" id="lgxNm2" maxlength="30" value="${esc(LGX.nm)}" style="width:150px"></label><input type="search" id="lgxQ" placeholder="한국어 · 영어 · 번역 검색" value="${esc(LGX.q)}" style="width:220px"><div class="wkchips">${chip('all','전체')}${chip('empty','비어 있는 문구')}${chip('done','입력한 문구')}</div></div>
    <div class="admbar"><input type="text" id="lgxNewK" maxlength="400" placeholder="문구 추가: 화면의 한국어 글 그대로(예: 과정명, 부서 이름)" style="flex:1;min-width:220px"><input type="text" id="lgxNewV" maxlength="600" placeholder="번역" style="flex:1;min-width:160px"><button class="btn" data-lgx="addk">문구 추가</button><span class="msg" id="lgxMsg">${esc(LGX.err)}</span></div>
    <table class="admT lgxT"><thead><tr><th scope="col">기본 문구(한국어)</th><th scope="col">영어(참고)</th><th scope="col">${esc(LGX.nm)}</th></tr></thead><tbody>${P.map(k=>`<tr><td data-noi18n>${esc(k)}</td><td data-noi18n class="msg">${esc(I18N_EN[k]||'')}</td><td><textarea rows="2" class="lgxIn" style="width:100%;min-width:130px" data-k="${esc(k)}" maxlength="600">${esc(D[k]||'')}</textarea></td></tr>`).join('')||'<tr><td colspan="3" class="c">해당하는 문구가 없습니다.</td></tr>'}</tbody></table>
    <div class="admbar"><button class="btn sm" data-lgx="pg" data-v="-1"${LGX.pg?'':' disabled'}>이전</button><span class="msg">${LGX.pg+1} / ${pages} 쪽 · ${L.length.toLocaleString()}개</span><button class="btn sm" data-lgx="pg" data-v="1"${LGX.pg<pages-1?'':' disabled'}>다음</button></div>`;
  box.querySelectorAll('.lgxIn').forEach(i=>i.addEventListener('change',()=>{const k=i.dataset.k,v=i.value.trim();if(v)LGX.dict[k]=v;else delete LGX.dict[k];LGX.dirty=1;}));
  $('lgxQ').addEventListener('change',e=>{LGX.q=e.target.value;LGX.pg=0;renderAdm();});
  $('lgxNm2').addEventListener('change',e=>{LGX.nm=e.target.value.trim()||LGX.nm;LGX.dirty=1;});
  $('lgxFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const R=lgxCsvParse((await f.text()).replace(/^\uFEFF/,''));let n=0;
    for(const r of R.slice(1)){const k=String(r[0]||'').trim(),v=String(r[2]||'').trim();if(!k||!/[가-힣]/.test(k))continue;if(v){if(LGX.dict[k]!==v){LGX.dict[k]=v;n++;}}}
    LGX.dirty=LGX.dirty||(n?1:0);LGX.err=`CSV에서 ${n}개 문구를 가져왔습니다. 「저장」을 눌러야 반영됩니다.`;renderAdm();});
}
function renderLangAdm(box){if(LGX.code&&LGX.dict)return lgxEdit(box);return lgxList(box);}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-lgx]');if(!b||!b.closest('#admBody'))return;const a=b.dataset.lgx,v=b.dataset.v;
  if(a==='edit'){const r=await gApi('GET','lang/'+encodeURIComponent(v));if(!r.ok){LGX.err=r.err||'불러오지 못했습니다.';renderAdm();return;}Object.assign(LGX,{code:r.code,nm:r.nm,dict:Object.assign({},r.dict),q:'',f:'all',pg:0,dirty:0,err:''});renderAdm();return;}
  if(a==='del'){const x=(LGX.list||[]).find(y=>y.code===v);if(!x||!await ask(`「${x.nm}(${x.code})」 언어와 입력한 문구 ${x.n}개를 삭제하시겠습니까?\n이 언어로 사용하던 직원은 한국어 화면으로 돌아갑니다.`))return;const r=await gApi('POST',`admin/lang/${encodeURIComponent(v)}/del`,{});LGX.err=r.ok?'삭제했습니다.':(r.err||'삭제하지 못했습니다.');LGX.list=null;renderAdm();return;}
  if(a==='back'){if(LGX.dirty&&!await ask('저장하지 않은 변경이 있습니다. 목록으로 돌아가시겠습니까?'))return;Object.assign(LGX,{code:'',dict:null,list:null,err:''});renderAdm();return;}
  if(a==='f'){LGX.f=v;LGX.pg=0;renderAdm();return;}
  if(a==='pg'){LGX.pg+=Number(v);renderAdm();const t=$('admBody');if(t)t.scrollIntoView({block:'start'});return;}
  if(a==='addk'){const k=$('lgxNewK').value.trim(),val=$('lgxNewV').value.trim(),m=$('lgxMsg');if(!/[가-힣]/.test(k)){m.textContent='한국어 문구를 입력해 주세요.';return;}if(!val){m.textContent='번역을 입력해 주세요.';return;}LGX.dict[k]=val;LGX.dirty=1;LGX.q=k;LGX.f='all';LGX.pg=0;LGX.err='추가했습니다. 「저장」을 눌러야 반영됩니다.';renderAdm();return;}
  if(a==='csv'){const D=LGX.dict||{},B=lgxBase(),t='\uFEFF'+['ko,en,'+lgxCsvCell(LGX.code)].concat(B.map(k=>[k,I18N_EN[k]||'',D[k]||''].map(lgxCsvCell).join(','))).join('\r\n');
    const u=URL.createObjectURL(new Blob([t],{type:'text/csv'})),l=document.createElement('a');l.href=u;l.download=dlNm(`Liberaura_문구표_${LGX.code}_${today()}.csv`);document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);return;}
  if(a==='save'){if(LGX.busy)return;LGX.busy=1;renderAdm();const r=await gApi('POST','admin/lang/'+encodeURIComponent(LGX.code),{nm:LGX.nm,dict:LGX.dict});LGX.busy=0;
    if(!r.ok){LGX.err=r.err||'저장하지 못했습니다.';renderAdm();return;}LGX.dirty=0;LGX.err=`저장했습니다(${r.n.toLocaleString()}개). 이 언어로 사용하는 직원은 다음에 화면을 열 때 반영됩니다.`;
    try{localStorage.removeItem('sdLangD:'+LGX.code);}catch(_){}if(typeof I18N_LANGS!=='undefined')I18N_LANGS=null;renderAdm();return;}
});
