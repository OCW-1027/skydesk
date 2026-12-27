/* ══════════ E-HR · 인사 기록(3.63.0) — 서버 hr/prof · 가족 · 학력 · 경력 · 자격 · 면허 · 어학 · 병역 · 포상 · 주소 · 비상 연락처 ══════════
   인사 관리의 인사 카드(hm)와 내 정보(my)가 같이 씀. 조회: 본인 · 범위 안 인사 담당. 수정: 인사 담당(전부) · 본인(포상 빼고).
   구분마다 한 번에 저장(앞서 읽은 시각이 다르면 「다른 사람이 먼저 수정했습니다」) */
const RC={};
const RC_CH={rel:{sp:'배우자',ch:'자녀',fa:tL('부','Father'),mo:tL('모','Mother'),sib:'형제자매',gp:'조부모',etc:'기타'},lv:{hs:'고등학교',jc:'전문대학',ba:'대학교',ms:'대학원(석사)',phd:'대학원(박사)',etc:'기타'},st:{grad:'졸업',done:'수료',att:'재학',drop:'중퇴'},
  mst:{done:'군필',none:'미필',ex:'면제',na:'해당 없음',svc:'복무 중'},per:{yr:'연간',h1:'상반기',h2:'하반기',q1:'1분기',q2:'2분기',q3:'3분기',q4:'4분기'},evk:{perf:'업적 평가',comp:'역량 평가',mbo:'목표 관리(MBO)',prom:'승진 심사',etc:'기타'},grd:{S:'S',A:'A',B:'B',C:'C',D:'D'},br:{army:'육군',navy:'해군',af:'공군',mc:'해병대',etc:'기타'}};
/* 칸: [키, 이름, 형태(t 글자 · d 날짜 · m 연월 · b 체크 · c:선택하는 목록), 글자 수, 필수] */
const RC_SEC=[
  ['fam','가족사항',[['rel','관계','c:rel'],['nm','이름','t',40,1],['birth','생년월일','d'],['job','직업','t',40],['live','동거','b'],['dep','부양가족(가족수당 대상)','b']]],
  ['edu','학력사항',[['lv','구분','c:lv'],['sch','학교','t',60,1],['maj','전공','t',60],['d1','입학','m'],['d2','졸업 · 수료','m'],['st','상태','c:st']]],
  ['car','경력사항',[['co','회사','t',60,1],['dept','부서','t',40],['pos','직위','t',30],['d1','시작','m'],['d2','끝','m'],['task','담당 업무','t',120]]],
  ['lic','자격 · 면허',[['nm','자격 · 면허 이름','t',60,1],['no','번호','t',30],['org','발급 기관','t',60],['d1','취득일','d'],['d2','만료일','d']]],
  ['lang','어학사항',[['lng','언어','t',20,1],['test','시험','t',40],['score','점수 · 등급','t',20],['d1','취득일','d'],['d2','만료일','d']]],
  ['mil','병역사항',[['st','구분','c:mst'],['br','군별','c:br'],['rk','계급','t',20],['d1','입대','m'],['d2','전역','m'],['note','면제 사유 · 비고','t',80]],1],
  ['rew','포상사항',[['d','날짜','d'],['kind','포상 이름','t',40,1],['org','수여 기관','t',60],['note','내용','t',120]]],
  ['ev','평가사항',[['per','기간','c:per'],['kind','평가 종류','c:evk'],['g','등급','c:grd'],['y','연도','t',4,1],['sc','점수','t',6],['by','평가자','t',40],['c','평가 의견','t',200]]],
  ['addr','주소 · 비상 연락처',[['zip','우편번호','t',10],['addr','주소','t',120],['addr2','상세 주소','t',80],['ename','비상 연락처 이름','t',40],['erel','관계','t',20],['etel','비상 연락처 전화','t',30]],1]];
const rcSec=k=>RC_SEC.find(x=>x[0]===k);
function rcSet(h,r){RC[h]=r&&r.ok?{uid:r.uid,prof:r.prof||{},meta:r.meta||{},can:r.can||{},tab:(RC[h]&&RC[h].uid===r.uid&&RC[h].tab)||'fam'}:null;}
const rcCanEd=(S,k)=>!!(S&&!(S.can.self&&(k==='rew'||k==='ev'))&&(S.can.hr||S.can.self));   /* W533-10: 포상 · 평가는 본인이면 인사 담당이라도 수정 못 함 */
const rcN=(S,k)=>{const v=S.prof[k];return Array.isArray(v)?v.length:Object.values(v||{}).some(Boolean)?1:0;};
const rcD=v=>v?`<span class="nw">${esc(v)}</span>`:'';
const rcRng=(a,b)=>a||b?`<span class="nw">${esc(a||'')}${b?' ~ '+esc(b):a?' ~':''}</span>`:'';
function rcLine(k,r){const C=RC_CH,j=a=>a.filter(Boolean).join(' · ');
  if(k==='ev')return [j([esc(r.y)+(r.per?' '+(C.per[r.per]||''):''),C.evk[r.kind]||'',r.g?`등급 ${esc(r.g)}`:'']),j([r.sc?`${esc(r.sc)}점`:'',r.by?`평가자 ${esc(r.by)}`:'',esc(r.c||'')])];   /* 3.70.0 */
  if(k==='fam')return [j([C.rel[r.rel],esc(r.nm)]),j([rcD(r.birth),esc(r.job||''),r.live?'동거':'',r.dep?'부양':''])];
  if(k==='edu')return [j([C.lv[r.lv],esc(r.sch)]),j([esc(r.maj||''),rcRng(r.d1,r.d2),C.st[r.st]])];
  if(k==='car')return [esc(r.co),j([esc(r.dept||''),esc(r.pos||''),rcRng(r.d1,r.d2),esc(r.task||'')])];
  if(k==='lic'||k==='lang'){const late=r.d2&&r.d2<new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);return [k==='lic'?esc(r.nm):j([esc(r.lng),esc(r.test||''),esc(r.score||'')]),j([k==='lic'?esc(r.no||''):'',k==='lic'?esc(r.org||''):'',r.d1?tL('취득 ','Obtained ')+rcD(r.d1):'',r.d2?`<span class="${late?'cwwarn':''}">만료 ${rcD(r.d2)}${late?' (지남)':''}</span>`:''])];}
  if(k==='rew')return [esc(r.kind),j([rcD(r.d),esc(r.org||''),esc(r.note||'')])];return ['',''];}
function rcOneHtml(k,v){const D=rcSec(k)[2],C=RC_CH,val=f=>{const x=v[f[0]];if(!x)return '';if(f[2].startsWith('c:'))return esc(C[f[2].slice(2)][x]||x);if(f[2]==='d'||f[2]==='m')return rcD(x);return esc(x);};
  const L=D.filter(f=>v[f[0]]);return L.length?`<dl class="mydl rcdl">${L.map(f=>`<div class="myf"><dt>${esc(f[1])}</dt><dd>${val(f)}</dd></div>`).join('')}</dl>`:'<p class="msg">등록된 내용이 없습니다.</p>';}
function rcHtml(h){const S=RC[h];if(!S)return '';const k=S.tab,def=rcSec(k),ed=rcCanEd(S,k),M=S.meta[k],v=S.prof[k]||(def[3]?{}:[]);
  const tabs=RC_SEC.map(([kk,l])=>{const n=rcN(S,kk);return `<button type="button" class="wkpick sm" data-rc="tab" data-h="${h}" data-v="${kk}" aria-pressed="${kk===k}">${l}${n&&!rcSec(kk)[3]?` <b class="rccnt">${n}</b>`:''}</button>`;}).join('');
  const meta=M&&M.t?`<small class="msg nw">${(()=>{const d=new Date(M.t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})()} ${tL('','· edited by ')}${esc(M.by||'')}${M.self?tL(' (본인)',' (self)'):''}${tL(' 수정','')}</small>`:'';
  const body=def[3]?rcOneHtml(k,v)+(ed?`<div class="ctacts"><button class="btn sm" data-rc="ed" data-h="${h}" data-i="-1">수정</button></div>`:'')
    :(v.length?`<div class="rclist">${v.map((r,i)=>{const [a,b]=rcLine(k,r);return `<div class="rcrow"><div class="rcm"><b>${a||'—'}</b>${b?`<small>${b}</small>`:''}</div>${ed?`<div class="rcb"><button class="btn sm" data-rc="ed" data-h="${h}" data-i="${i}">수정</button><button class="btn sm" data-rc="del" data-h="${h}" data-i="${i}">삭제</button></div>`:''}</div>`;}).join('')}</div>`:'<p class="msg">등록된 내용이 없습니다.</p>')
      +(ed&&v.length<({fam:20,edu:10,car:30,lic:30,lang:20,rew:50}[k]||20)?`<div class="ctacts"><button class="btn sm pri" data-rc="ed" data-h="${h}" data-i="-1">${i18nMsgL('+ '+esc(def[1])+' 추가')}</button></div>`:'');
  return `<section class="mysec rcsec"><h4>인사기록카드 <small class="msg">${S.can.hr?'인사 담당자가 수정할 수 있습니다':S.can.self?'본인이 수정할 수 있습니다(포상 · 평가사항은 인사 담당자)':'조회만 가능'}</small></h4>
    <div class="wkchips rctabs">${tabs}</div><div class="rchd"><b>${esc(def[1])}</b>${meta}</div>${body}<p class="msg apwarn" id="rcM_${h}" role="status"></p></section>`;}
function rcDraw(h){const b=$('rcBox_'+h);if(b)b.innerHTML=rcHtml(h);if(h==='my'&&$('ssMy')&&SS.d)ssMyDraw();}
function rcEd(h,i){const S=RC[h],k=S.tab,def=rcSec(k),one=!!def[3],cur=one?Object.assign({},S.prof[k]||{}):i>=0?Object.assign({},S.prof[k][i]):{};
  const fld=f=>{const [key,l,t,mx,req]=f,v=cur[key],lab=`<span class="rqlb">${esc(l)}${req?' <i class="apreq">필수</i>':''}</span>`;
    if(t.startsWith('c:')){const C=RC_CH[t.slice(2)];return `<div class="rqfld rqw">${lab}<div class="wkchips" data-rcc="${key}">${Object.entries(C).map(([c,n])=>`<button type="button" class="wkpick sm" data-v="${c}" aria-pressed="${v===c}">${n}</button>`).join('')}</div></div>`;}
    if(t==='b')return `<label class="chk"><input type="checkbox" data-rcf="${key}"${v?' checked':''}> ${esc(l)}</label>`;
    return `<label class="rqfld${(mx||0)>=80?' rqw':''}">${lab}<input data-rcf="${key}" ${t==='d'?'type="date"':t==='m'?'type="month"':`maxlength="${mx}"`} value="${esc(v||'')}"></label>`;};
  const F=def[2],inp=F.filter(f=>!(f[2].startsWith('c:')||f[2]==='b'));
  msgDlg(`${def[1]} ${one||i>=0?'수정':'추가'}`,`<div class="rced">${F.filter(f=>f[2].startsWith('c:')).map(fld).join('')}<div class="ctrow rcgrid">${inp.map(fld).join('')}</div>${F.filter(f=>f[2]==='b').map(fld).join('')}<p class="msg apwarn" id="rcDm"></p><div class="ctdlgb"><button class="btn" data-rcd="x">취소</button><button class="btn pri" data-rcd="go">저장</button></div></div>`,el=>{
    el.querySelectorAll('[data-rcc]').forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const on=b.getAttribute('aria-pressed')!=='true';g.querySelectorAll('[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(on&&x===b)));}));
    el.querySelector('[data-rcd="x"]').onclick=()=>msgDlgX();
    el.querySelector('[data-rcd="go"]').onclick=async()=>{const o={};F.forEach(([key,,t])=>{if(t.startsWith('c:')){const b=el.querySelector(`[data-rcc="${key}"] [aria-pressed="true"]`);o[key]=b?b.dataset.v:'';}else{const e=el.querySelector(`[data-rcf="${key}"]`);o[key]=t==='b'?(e.checked?1:0):e.value.trim();}});
      const req=F.find(f=>f[4]&&!o[f[0]]);if(req){el.querySelector('#rcDm').textContent=`「${req[1]}」을(를) 입력해 주세요.`;return;}if(o.d1&&o.d2&&o.d1>o.d2){el.querySelector('#rcDm').textContent='시작일이 끝난 날보다 늦습니다.';return;}
      let data;if(one)data=o;else{data=S.prof[k].slice();if(i>=0)data[i]=o;else data.push(o);const dk=k==='rew'?'d':'d1';if(dk&&k!=='fam')data.sort((a,b)=>String(b[dk]||'').localeCompare(String(a[dk]||'')));}
      const w=await rcSave(h,k,data);if(w===true)msgDlgX();else el.querySelector('#rcDm').textContent=w;};});}
async function rcSave(h,k,data){const S=RC[h],r=await gApi('POST','hr/prof',{uid:S.uid,sec:k,data,t0:(S.meta[k]||{}).t||0});if(!r.ok){if(r.code==='HR_PROF_CHG'){const f=await gApi('GET','hr/prof?uid='+gE(S.uid));if(f.ok&&RC[h]===S){rcSet(h,f);rcDraw(h);}}return r.err||'저장하지 못했습니다.';}
  if(RC[h]!==S)return true;S.prof[k]=data;S.meta[k]={t:r.t,by:(GS.me||{}).nm||'',self:S.uid===(GS.me||{}).id?1:0};rcDraw(h);noticeMsg(`${rcSec(k)[1]} — 저장되었습니다.`);return true;}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-rc]');if(!b)return;const h=b.dataset.h,S=RC[h];if(!S)return;const k=b.dataset.rc;
  if(k==='tab'){S.tab=b.dataset.v;rcDraw(h);return;}
  if(k==='ed'){if(rcCanEd(S,S.tab))rcEd(h,+b.dataset.i);return;}
  if(k==='del'){const i=+b.dataset.i,L=S.prof[S.tab];if(!rcCanEd(S,S.tab)||!L||!L[i])return;const [a]=rcLine(S.tab,L[i]);if(!await ask(`이 ${rcSec(S.tab)[1]} 항목을 삭제하시겠습니까?\n${a.replace(/<[^>]+>/g,'')}`))return;b.disabled=true;const w=await rcSave(h,S.tab,L.filter((_,j)=>j!==i));if(w!==true){const m=$('rcM_'+h);if(m)m.textContent=w;}return;}});

/* 3.72.0 엑셀(.xlsx) 쓰기 — 압축 없이 묶음(STORE) · 글자는 셀 안 문자열(수식으로 읽히지 않음) · 첫 줄 고정 · 굵게 */
const XW={};
function xwCrc(u){let T=XW.t;if(!T){T=XW.t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0;}}let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=T[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function xwZip(F){const en=new TextEncoder(),P=[],C=[];let off=0;for(const [nm,txt] of F){const n=en.encode(nm),d=en.encode(txt),c=xwCrc(d),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,33,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,n.length,true);P.push(new Uint8Array(h.buffer),n,d);
  const z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(14,33,true);z.setUint32(16,c,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,n.length,true);z.setUint32(42,off,true);C.push(new Uint8Array(z.buffer),n);off+=30+n.length+d.length;}
  const cl=C.reduce((a,x)=>a+x.length,0),E=new DataView(new ArrayBuffer(22));E.setUint32(0,0x06054b50,true);E.setUint16(8,F.length,true);E.setUint16(10,F.length,true);E.setUint32(12,cl,true);E.setUint32(16,off,true);return new Blob([...P,...C,new Uint8Array(E.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});}
const xwEsc=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const xwCol=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26);}return s;};
function xwSheet(head,rows){const cell=(v,r,c,b)=>v===''||v==null?'':`<c r="${xwCol(c)}${r}" t="inlineStr"${b?' s="1"':''}><is><t xml:space="preserve">${xwEsc(v)}</t></is></c>`,wd=head.map((h,i)=>Math.min(48,Math.max(8,...[h,...rows.slice(0,200).map(r=>r[i])].map(v=>[...String(v==null?'':v)].reduce((a,ch)=>a+(ch.charCodeAt(0)>255?2:1),0)+2))));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${wd.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${head.map((h,i)=>cell(h,1,i,1)).join('')}</row>${rows.map((R,j)=>`<row r="${j+2}">${R.map((v,i)=>cell(v,j+2,i)).join('')}</row>`).join('')}</sheetData></worksheet>`;}
function xlsxBlob(S){const nm=S.map((x,i)=>xwEsc(String(x.nm).replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Sheet'+(i+1)));return xwZip([
  ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${S.map((x,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${S.map((x,i)=>`<sheet name="${nm[i]}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${S.map((x,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${S.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'],
  ...S.map((x,i)=>[`xl/worksheets/sheet${i+1}.xml`,xwSheet(x.head,x.rows)])]);}
/* 3.72.0 인사 기록 전체 다운로드 — 기본 + 인사기록카드 구분마다 시트(사번 · 이름 · 부서 + 칸). 선택하는 값은 화면 글자로 */
async function hrXlsx(btn){if(HM.xBusy)return;HM.xBusy=1;if(btn)btn.disabled=true;const o=HM.org||{},q=(o.dp?'&dept='+gE(o.dp):'')+(o.hq?'&hq='+gE(o.hq):'')+(HM.xOut?'&out=1':''),R=[];let aft='',i=0;
  try{do{noticeMsg(`인사 기록을 모으는 중… ${R.length}명`);const r=await gApi('GET','hr/export?aft='+gE(aft)+q);if(!r.ok){noticeMsg(r.err||'다운로드하지 못했습니다.',1);return;}R.push(...r.rows);aft=r.aft;}while(aft&&++i<60);
    if(!R.length){noticeMsg('받을 직원이 없습니다.',1);return;}const ET={reg:'정규직',con:'계약직',disp:'파견',intern:'인턴'},ST={on:'재직',leave:'휴직',out:'퇴직'},K=x=>[x.eno,x.nm,x.dept];
    const S=[{nm:'기본',head:['사번','이름','본부','부서','파트','직급 · 직책','직군','고용 형태','입사일','계약 만료일','퇴직일','상태','근무지'],rows:R.map(x=>[x.eno,x.nm,x.hq,x.dept,x.part,x.ttl,(typeof MY_JOB!=='undefined'&&MY_JOB[x.job])||x.job,ET[x.etype]||x.etype||'정규직',x.join_d,x.end_d,x.st==='out'?x.leave_d:'',ST[x.st]||x.st,x.base])}];
    for(const [k,l,F,one] of RC_SEC){const v=f=>(y,c)=>{const t=f[2],z=y[f[0]];if(z==null||z==='')return '';if(t==='b')return z?tL('예','Yes'):'';if(t.startsWith('c:'))return (RC_CH[t.slice(2)]||{})[z]||z;return String(z);},rows=[];
      for(const x of R){const d=x.prof[k];const L=one?(d&&Object.values(d).some(Boolean)?[d]:[]):(Array.isArray(d)?d:[]);for(const y of L)rows.push([...K(x),...F.map(f=>v(f)(y))]);}
      S.push({nm:l,head:['사번','이름','부서',...F.map(f=>f[1])],rows});}
    const a=document.createElement('a');a.href=URL.createObjectURL(xlsxBlob(S));a.download=dlNm(`Liberaura_인사기록_${new Date().toISOString().slice(0,10)}.xlsx`);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);noticeMsg(`${R.length}명 인사 기록을 다운로드했습니다(시트 ${S.length}개).`);}
  finally{HM.xBusy=0;if(btn)btn.disabled=false;}}
window.__xw={xlsxBlob,hrXlsx};
