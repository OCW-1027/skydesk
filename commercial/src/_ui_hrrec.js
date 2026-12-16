/* ══════════ E-HR · 인사 기록(3.63.0) — 서버 hr/prof · 가족 · 학력 · 경력 · 자격 · 면허 · 어학 · 병역 · 포상 · 주소 · 비상 연락처 ══════════
   인사 관리의 인사 카드(hm)와 내 정보(my)가 같이 씀. 조회: 본인 · 범위 안 인사 담당. 고치기: 인사 담당(전부) · 본인(포상 빼고).
   구분마다 한 번에 저장(앞서 읽은 시각이 다르면 「다른 사람이 먼저 수정했습니다」) */
const RC={};
const RC_CH={rel:{sp:'배우자',ch:'자녀',fa:'부',mo:'모',sib:'형제자매',gp:'조부모',etc:'기타'},lv:{hs:'고등학교',jc:'전문대학',ba:'대학교',ms:'대학원(석사)',phd:'대학원(박사)',etc:'기타'},st:{grad:'졸업',done:'수료',att:'재학',drop:'중퇴'},
  mst:{done:'군필',none:'미필',ex:'면제',na:'해당 없음',svc:'복무 중'},per:{yr:'연간',h1:'상반기',h2:'하반기',q1:'1분기',q2:'2분기',q3:'3분기',q4:'4분기'},evk:{perf:'업적 평가',comp:'역량 평가',mbo:'목표 관리(MBO)',prom:'승진 심사',etc:'기타'},grd:{S:'S',A:'A',B:'B',C:'C',D:'D'},br:{army:'육군',navy:'해군',af:'공군',mc:'해병대',etc:'기타'}};
/* 칸: [키, 이름, 형태(t 글자 · d 날짜 · m 연월 · b 체크 · c:고르는 목록), 글자 수, 필수] */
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
  if(k==='lic'||k==='lang'){const late=r.d2&&r.d2<new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);return [k==='lic'?esc(r.nm):j([esc(r.lng),esc(r.test||''),esc(r.score||'')]),j([k==='lic'?esc(r.no||''):'',k==='lic'?esc(r.org||''):'',r.d1?'취득 '+rcD(r.d1):'',r.d2?`<span class="${late?'cwwarn':''}">만료 ${rcD(r.d2)}${late?' (지남)':''}</span>`:''])];}
  if(k==='rew')return [esc(r.kind),j([rcD(r.d),esc(r.org||''),esc(r.note||'')])];return ['',''];}
function rcOneHtml(k,v){const D=rcSec(k)[2],C=RC_CH,val=f=>{const x=v[f[0]];if(!x)return '';if(f[2].startsWith('c:'))return esc(C[f[2].slice(2)][x]||x);if(f[2]==='d'||f[2]==='m')return rcD(x);return esc(x);};
  const L=D.filter(f=>v[f[0]]);return L.length?`<dl class="mydl rcdl">${L.map(f=>`<div class="myf"><dt>${esc(f[1])}</dt><dd>${val(f)}</dd></div>`).join('')}</dl>`:'<p class="msg">등록된 내용이 없습니다.</p>';}
function rcHtml(h){const S=RC[h];if(!S)return '';const k=S.tab,def=rcSec(k),ed=rcCanEd(S,k),M=S.meta[k],v=S.prof[k]||(def[3]?{}:[]);
  const tabs=RC_SEC.map(([kk,l])=>{const n=rcN(S,kk);return `<button type="button" class="wkpick sm" data-rc="tab" data-h="${h}" data-v="${kk}" aria-pressed="${kk===k}">${l}${n&&!rcSec(kk)[3]?` <b class="rccnt">${n}</b>`:''}</button>`;}).join('');
  const meta=M&&M.t?`<small class="msg nw">${(()=>{const d=new Date(M.t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})()} ${esc(M.by||'')}${M.self?' (본인)':''} 수정</small>`:'';
  const body=def[3]?rcOneHtml(k,v)+(ed?`<div class="ctacts"><button class="btn sm" data-rc="ed" data-h="${h}" data-i="-1">수정</button></div>`:'')
    :(v.length?`<div class="rclist">${v.map((r,i)=>{const [a,b]=rcLine(k,r);return `<div class="rcrow"><div class="rcm"><b>${a||'—'}</b>${b?`<small>${b}</small>`:''}</div>${ed?`<div class="rcb"><button class="btn sm" data-rc="ed" data-h="${h}" data-i="${i}">수정</button><button class="btn sm" data-rc="del" data-h="${h}" data-i="${i}">삭제</button></div>`:''}</div>`;}).join('')}</div>`:'<p class="msg">등록된 내용이 없습니다.</p>')
      +(ed&&v.length<({fam:20,edu:10,car:30,lic:30,lang:20,rew:50}[k]||20)?`<div class="ctacts"><button class="btn sm pri" data-rc="ed" data-h="${h}" data-i="-1">+ ${esc(def[1])} 추가</button></div>`:'');
  return `<section class="mysec rcsec"><h4>인사기록카드 <small class="msg">${S.can.hr?'인사 담당자가 수정할 수 있습니다':S.can.self?'본인이 수정할 수 있습니다(포상 · 평가사항은 인사 담당자)':'조회만 가능'}</small></h4>
    <div class="wkchips rctabs">${tabs}</div><div class="rchd"><b>${esc(def[1])}</b>${meta}</div>${body}<p class="msg apwarn" id="rcM_${h}" role="status"></p></section>`;}
function rcDraw(h){const b=$('rcBox_'+h);if(b)b.innerHTML=rcHtml(h);}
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
