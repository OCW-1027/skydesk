/* ══════════ 3.70.0 급여 기준 일괄 등록(엑셀 .xlsx · CSV) — 급여 → 급여 기준 → 「일괄 등록」 ══════════
   양식 다운로드 → 파일 선택 → 미리 보기(틀린 줄 표시) → 200줄씩 서버 pay/emp(줄마다 검사 · 권한 · 확정된 달 이후만). 사람은 「이름 + 부서」(같으면 사번)로 찾음 */
const PBK={rows:null,msg:'',busy:0,res:'',fn:'',eno:null};
const PBK_COL=[['nm','이름',1],['dept','부서',1],['eno','사번',0],['ym','적용 시작 달',1],['cty','근무 국가',0],['base','기본급',1],['fltRate','비행수당 단가',0],['fltGuar','비행 보장 시간',0],['fam','공제대상 가족 수',0],['kids','자녀 수',0],['pct','원천징수 비율',0],['npBase','국민연금 기준 금액',0],['hiBase','건강보험 기준 금액',0],
  ...[1,2,3].flatMap(i=>[['a'+i+'nm',`수당${i} 이름`,0],['a'+i+'amt',`수당${i} 금액`,0],['a'+i+'nt',`수당${i} 비과세`,0]]),['commute','通勤手当',0],['stdRem','標準報酬月額',0],['jumin','住民税',0],['deps','源泉控除対象親族',0],['spouse','配偶者',0],['kaigo','介護保険',0],['ei','雇用保険',0]];
const pbkInt=v=>{v=String(v==null?'':v).replace(/[\s,원엔¥₩]/g,'');if(v==='')return undefined;return /^\d+$/.test(v)?Number(v):NaN;};
const pbkYm=v=>{v=String(v||'').trim();if(/^\d{5}(\.\d+)?$/.test(v))v=new Date(Date.UTC(1899,11,30)+Math.floor(+v)*864e5).toISOString().slice(0,7);const m=v.match(/^(\d{4})\s*[-./년]\s*(\d{1,2})\s*월?(?:\s*[-./]\s*\d{1,2}\s*일?)?$/);return m?`${m[1]}-${m[2].padStart(2,'0')}`:v;};
const pbkYes=v=>{v=String(v||'').trim();if(!v)return undefined;if(/^(1|예|있음|有|○|o|y|yes|true|加入)$/i.test(v))return true;if(/^(0|아니오|없음|無|×|x|n|no|false|未加入)$/i.test(v))return false;return null;};
function pbkParse(rows){const H=(rows[0]||[]).map(x=>String(x).replace(/[\s*·]/g,'')),ix={};PBK_COL.forEach(([k,l])=>{const j=H.indexOf(l.replace(/[\s·]/g,''));if(j>=0)ix[k]=j;});
  if(!('nm' in ix)||!('dept' in ix)||!('ym' in ix)||!('base' in ix))return {err:'첫 줄(제목 줄)에 「이름 · 부서 · 적용 시작 달 · 기본급」 칸이 있어야 합니다. 「양식 다운로드」로 받은 파일에 입력해 주세요.'};
  const U=(GS.users||[]).filter(u=>!u.bot||GS.demo),NT=Object.fromEntries(PB_NT.map(([k,l])=>[l.replace(/\s/g,''),k])),out=[],seen=new Set();
  rows.slice(1).forEach((r,n)=>{const g=k=>k in ix?String(r[ix[k]]==null?'':r[ix[k]]).trim():'';if(!r.some(x=>String(x||'').trim()))return;const e=[],o={};
    const en=g('eno'),c=U.filter(u=>u.nm===g('nm')&&(u.dept||'')===g('dept'));let who=c.length===1?c[0]:null;if(c.length>1&&en&&PBK.eno){const id=PBK.eno.get(en);who=c.find(u=>u.id===id)||null;}
    if(!g('nm')||!g('dept'))e.push('이름 · 부서가 없습니다');else if(!c.length)e.push('이 이름 · 부서의 직원이 없습니다');else if(!who)e.push('같은 이름 · 부서가 여럿입니다 — 사번 칸을 채워 주세요');
    o.ym=pbkYm(g('ym'));if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.ym))e.push('적용 시작 달은 2027-01처럼 입력해 주세요');
    const ct=g('cty');o.cty=/^(일본|JP|日本)$/i.test(ct)?'JP':/^(한국|KR|韓国|)$/i.test(ct)?'':null;if(o.cty===null)e.push('근무 국가는 한국 · 일본만 됩니다');
    const num=(k,l)=>{const v=pbkInt(g(k));if(Number.isNaN(v))e.push(`${l}: 0 이상의 정수로 입력해 주세요`);else if(v!==undefined)o[k]=v;};
    num('base','기본급');if(o.base===undefined&&!e.some(x=>x.startsWith('기본급:')))e.push('기본급이 없습니다');['fltRate','fam','kids','npBase','hiBase','commute','stdRem','jumin','deps'].forEach(k=>num(k,PBK_COL.find(x=>x[0]===k)[1]));
    const fg=g('fltGuar');if(fg){const v=Number(fg.replace(/,/g,''));if(!(v>=0&&v<=300))e.push('비행 보장 시간은 0 ~ 300');else o.fltGuar=v;}
    const pc=g('pct').replace('%','');if(pc){if(!['80','100','120'].includes(pc))e.push('원천징수 비율은 80 · 100 · 120');else o.pct=+pc;}
    o.allow=[];[1,2,3].forEach(i=>{const nm=g('a'+i+'nm'),am=pbkInt(g('a'+i+'amt')),nt=g('a'+i+'nt').replace(/\s/g,'');if(!nm&&am===undefined)return;if(!nm||am===undefined||Number.isNaN(am)){e.push(`수당${i}은 이름과 금액을 함께 입력해 주세요`);return;}
      const a={k:'allow'+i,nm,amt:am};if(nt&&nt!=='과세'){const k=o.cty==='JP'?(/^(通勤|通勤手当|commute)$/.test(nt)?'commute':null):NT[nt]===undefined?null:NT[nt];if(k===null)e.push(`수당${i} 비과세 종류가 맞지 않습니다(${o.cty==='JP'?'通勤':PB_NT.slice(1).map(x=>x[1]).join(' · ')})`);else if(k)a.nontax=k==='all'?true:k;}o.allow.push(a);});
    ['spouse','kaigo','ei'].forEach(k=>{const v=pbkYes(g(k));if(v===null)e.push(`${PBK_COL.find(x=>x[0]===k)[1]}는 예 · 아니오로 입력해 주세요`);else if(v!==undefined)o[k]=v;});
    if(o.cty!=='JP')['commute','stdRem','jumin','deps','spouse','kaigo'].forEach(k=>{if(o[k]!==undefined&&o[k]!==0&&o[k]!==false)e.push('通勤手当 · 標準報酬月額 · 住民税 · 源泉控除対象親族 · 配偶者 · 介護保険은 일본 근무만 입력합니다');delete o[k];});
    if(o.kids!==undefined&&o.kids>(o.fam||1))e.push('자녀 수가 공제대상 가족 수보다 많습니다');
    const key=(who?who.id:g('nm')+'|'+g('dept'))+'|'+o.ym;if(seen.has(key))e.push('같은 직원 · 같은 달이 두 번 있습니다');seen.add(key);
    if(!o.cty)delete o.cty;out.push({line:r.ln||n+2,nm:g('nm'),dept:g('dept'),uid:who?who.id:'',row:o,err:[...new Set(e)].join(' · ')});});
  return {rows:out};}
function pbkTpl(){const H=PBK_COL.map(c=>c[1]),ex=['홍길동','영업기획팀','','2027-01','한국','3200000','','','3','1','100','','','식대','200000','식대','직책수당','150000','과세','','','','','','','','',''],ex2=['김하늘','운항승무1팀','','2027-01','한국','4500000','25000','70','1','0','100','','','','','','','','','','','','','','','','',''],ex3=['佐藤 花','도쿄지점','','2027-01','일본','300000','','','1','0','','','','','','','','','','','','10000','300000','12000','0','예','아니오','예'];
  const q=v=>/[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v,b=new Blob(['﻿'+[H,ex,ex2,ex3].map(r=>r.map(q).join(',')).join('\n')+'\n'],{type:'text/csv'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='급여기준_일괄등록_양식.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
async function pbkFile(f){if(PBK.busy){noticeMsg('등록하는 중에는 파일을 바꿀 수 없습니다.',1);return;}PBK.msg='';PBK.rows=null;PBK.res='';
  if(PBK.eno===null){const r=await gApi('GET','hr/list');PBK.eno=r.ok?new Map((r.rows||[]).filter(x=>x.eno).map(x=>[x.eno,x.uid])):new Map();}
  try{let rows;if(/\.xlsx$/i.test(f.name))rows=await mkpXlsx(await f.arrayBuffer());else{const u8=new Uint8Array(await f.arrayBuffer());let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u8);}catch(e){t=new TextDecoder('euc-kr').decode(u8);}rows=mkpCsv(t.replace(/^﻿/,''));}
    const r=pbkParse(rows);if(r.err)PBK.msg=r.err;else if(r.rows.length>3000)PBK.msg='한 번에 3,000줄까지 올릴 수 있습니다. 파일을 나눠 주세요.';else{PBK.rows=r.rows;PBK.fn=f.name;}}catch(e){PBK.msg=e.message||'파일을 읽지 못했습니다.';}pbkDraw();}
function pbkDraw(){const box=$('pbCard');if(!box)return;const R=PBK.rows,bad=R?R.filter(x=>x.err).length:0,fm=n=>n==null?'':Number(n).toLocaleString('en-US');
  box.innerHTML=`<div class="hmcard"><section class="mysec"><h4>급여 기준 일괄 등록 <small class="msg">엑셀(.xlsx) · CSV</small></h4><p class="msg">양식의 한 줄 = 한 직원의 「적용 시작 달」부터 쓰는 급여 기준입니다. 직원은 이름 + 부서로 찾고, 같은 이름이 있으면 사번으로 구분합니다. 이미 확정(요청)된 달 이후부터만 넣을 수 있습니다.</p>
    <div class="ctacts hbtop"><button class="btn" data-pbk="tpl">양식 다운로드</button><label class="btn${PBK.busy?' dis':''}">파일 선택<input type="file" id="pbkF" accept=".xlsx,.csv,.txt"${PBK.busy?' disabled':''} hidden></label><button class="btn" data-pbk="x">닫기</button></div>
    ${PBK.msg?`<p class="msg apwarn">${esc(PBK.msg)}</p>`:''}${PBK.res?`<p class="msg">${PBK.res}</p>`:''}
    ${R?`<p class="msg"><b>${esc(PBK.fn)}</b> · ${R.length}줄 · 틀린 줄 ${bad}줄${bad?' — 고친 뒤 다시 선택하거나, 맞는 줄만 등록할 수 있습니다':''}</p><table class="mytbl pbktbl"><thead><tr><th>줄</th><th>이름</th><th>부서</th><th>적용 달</th><th>기본급</th><th>수당</th><th>확인</th></tr></thead><tbody>${R.slice(0,300).map(x=>`<tr class="${x.err?'pbkbad':''}"><td data-l="줄">${x.line}</td><td data-l="이름"><b>${esc(x.nm)}</b></td><td data-l="부서">${esc(x.dept)}</td><td data-l="적용 달" class="nw">${esc(x.row.ym||'')}</td><td data-l="기본급" class="pdnum">${x.row.cty==='JP'?'¥':''}${fm(x.row.base)}</td><td data-l="수당">${(x.row.allow||[]).map(a=>esc(a.nm)+' '+fm(a.amt)).join(' · ')}</td><td data-l="확인">${x.err?`<span class="cwwarn">${esc(x.err)}</span>`:'<span class="gwpill p-done">맞음</span>'}</td></tr>`).join('')}</tbody></table>${R.length>300?'<p class="msg">300줄까지 미리 보기에 표시합니다(등록은 전부).</p>':''}
    <div class="ctacts"><span class="msg" id="pbkM"></span><button class="btn pri" data-pbk="go"${PBK.busy||!(R.length-bad)?' disabled':''}>${bad?`맞는 ${R.length-bad}줄 등록`:`${R.length}줄 등록`}</button></div>`:''}</section></div>`;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='pbkF'&&e.target.files[0])pbkFile(e.target.files[0]);});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pbk]');if(!b)return;const k=b.dataset.pbk;
  if(k==='open'){PB.sel='';PBK.rows=null;PBK.msg='';PBK.res='';PB.seq=(PB.seq||0)+1;document.querySelectorAll('#pbRows .hmrow.sel').forEach(x=>x.classList.remove('sel'));pbkDraw();if(innerWidth<=900){const c=$('pbCard');if(c)c.scrollIntoView({block:'start'});}return;}
  if(k==='tpl'){pbkTpl();return;}if(k==='x'){PBK.rows=null;PBK.msg='';PBK.res='';const c=$('pbCard');if(c)c.innerHTML='<div class="gwempty"><p>왼쪽에서 직원을 선택하면 급여 기준을 보고 수정할 수 있습니다.</p></div>';return;}
  if(k==='go'){const R=(PBK.rows||[]).filter(x=>!x.err);if(!R.length||PBK.busy)return;if(!await ask(`${R.length}명의 급여 기준을 등록하시겠습니까? 같은 직원 · 같은 달 기준이 있으면 바꿉니다.`))return;PBK.busy=1;pbkDraw();let ok=0,fail=[];
    for(let i=0;i<R.length;i+=200){const part=R.slice(i,i+200),m=$('pbkM');if(m)m.textContent=`등록 중… ${i}/${R.length}`;
      let P=part,r=await gApi('POST','pay/emp',{rows:P.map(x=>Object.assign({uid:x.uid},x.row))});   /* 서버는 한 묶음을 다 넣거나 하나도 안 넣음 → 틀린 줄을 빼고 한 번 더 */
      if(!r.ok&&r.bad&&r.bad.length){const B=new Map(r.bad.map(([j,why])=>[j,why]));P.forEach((x,j)=>{if(B.has(j)){x.err=B.get(j);fail.push([x.line,x.err]);}});P=P.filter(x=>!x.err);r=P.length?await gApi('POST','pay/emp',{rows:P.map(x=>Object.assign({uid:x.uid},x.row))}):{ok:true,n:0};}
      if(r.ok)ok+=P.length;else P.forEach(x=>{x.err=r.err||'저장하지 못했습니다';fail.push([x.line,x.err]);});}
    PBK.busy=0;PBK.res=`등록 ${ok}줄${fail.length?` · 실패 ${fail.length}줄(아래 표의 확인 칸)`:''}`;if(fail.length)PBK.rows=PBK.rows.filter(x=>x.err);else PBK.rows=null;noticeMsg(`급여 기준 ${ok}줄을 등록했습니다.${fail.length?` 실패 ${fail.length}줄.`:''}`,fail.length?1:0);pbkDraw();return;}
});
