/* SkyDesk Revenue — 승인 번호(v0.7): 표준 양식 하나로 기안 · 결재 · 일괄 등록 · 항공권 자동 대조
   영업이 발행하는 승인 번호(공시 운임보다 낮게 판매하거나 무상으로 발권할 수 있는 근거)를 한 가지 틀로 받는다.
   틀: 번호 · 종류 · 등급 · 지역/노선 · 판매처 · 탑승 기간 · 운임 기준 · 발권 한도 · 성수기 제외. 번호가 몇 건이든 심사 규칙은 이 틀 하나만 읽는다.
   등록 경로 ① 기안 → 결재(결재가 완료되면 등록 · 그룹웨어 전송 기록) ② 기존 발행분 양식 파일 일괄 등록.
   항공권에 기재된 번호가 등록되어 있지 않으면 「미등록」으로 두고 판정하지 않는다. 등록하는 순간 조건 · 승인 운임 · 한도를 대조한다. */
(function(G){
'use strict';
const RV=G.RV;const {AG,CLS,ROUTES,CONT,CONTS,dstr,dnum,hash}=RV;
const ATY={GV:'단체',PR:'프로모션',CP:'상용 계약',ST:'우대 · 무상'},AFB={P:'공시 운임',B:'기준 운임',F:'무상'},AMARK='Liberaura Revenue 가상 자료';
const ACOLS=['승인 번호','종류','명칭','예약 등급','지역','노선','판매처 유형','판매처 코드','탑승 시작일','탑승 종료일','운임 기준','운임율(%)','발권 한도','성수기 제외','비용 부담 부서','발행 부서','발행자','발행일','비고'];
const AKEY=['id','ty','nm','cls','conts','rt','agt','ag','from','to','fb','pct','max','emb','cc','dept','by','day','memo'];
const ASYN={id:['승인번호','오스코드','승인코드','authcode','authno','auth'],ty:['종류','구분','type'],nm:['명칭','제목','name'],cls:['예약등급','등급','class','rbd'],conts:['지역','대륙','region'],rt:['노선','route'],
  agt:['판매처유형','판매유형','channel'],ag:['판매처코드','판매처','대리점코드','agentcode'],from:['탑승시작일','시작일','validfrom','from'],to:['탑승종료일','종료일','validto','to'],fb:['운임기준','farebasis'],
  pct:['운임율','할인율','rate'],max:['발권한도','한도','quota','max'],emb:['성수기제외','embargo'],cc:['비용부담부서','비용부서','부담부서','코스트센터','costcenter'],dept:['발행부서','부서'],by:['발행자','담당자'],day:['발행일','issuedate'],memo:['비고','사유','remark']};
const nz=s=>String(s==null?'':s).toLowerCase().replace(/[\s·()%_\-\/.,]/g,'');
const TYA={gv:'GV','단체':'GV',pr:'PR','프로모션':'PR',cp:'CP','상용':'CP','상용계약':'CP',st:'ST','우대':'ST','무상':'ST','우대무상':'ST','임직원우대':'ST'};
const FBA={p:'P','공시':'P','공시운임':'P',b:'B','기준':'B','기준운임':'B',f:'F','무상':'F',foc:'F'};
const AGA={d:'D','직판':'D',b:'B','여행사':'B',bsp:'B','bsp여행사':'B',g:'G','총판':'G',gsa:'G','총판gsa':'G',a:'A','제휴판매사':'A',api:'A','제휴판매사api':'A'};
const CNA={};CONTS.forEach(c=>{CNA[c.toLowerCase()]=c;CNA[nz(CONT[c])]=c;});
const CLC=CLS.map(c=>c.c).join('');
const AERR={req:'필수 항목 누락',fmt:'승인 번호 형식 오류',date:'탑승 기간 오류',val:'허용되지 않는 값',pct:'운임율 오류',dup:'이미 등록되었거나 결재 중인 번호',att:'증빙 첨부 필요'};
const pDate=s=>{const m=/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/.exec(String(s||'').trim());if(!m)return NaN;const t=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'),d=dnum(t);return dstr(d)===t?d:NaN;};
const cell=v=>{v=String(v==null?'':v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};

/* 양식 한 줄(문자열 값) → 표준 기록. err = 오류 종류 목록(없으면 등록 가능) */
function authNorm(x){const e=new Set(),g=k=>String(x[k]==null?'':x[k]).trim(),r={};
  r.id=g('id').toUpperCase().replace(/\s/g,'');r.ty=TYA[nz(g('ty'))]||'';r.nm=g('nm').slice(0,40);
  r.cls=[...new Set(g('cls').toUpperCase().replace(/[^A-Z]/g,'').split(''))].join('');if(r.cls&&![...r.cls].every(c=>CLC.includes(c)))e.add('val');
  {const t=g('conts').split(/[,\/\s·]+/).filter(Boolean);r.conts=null;if(t.length&&nz(t.join(''))!=='전체'){r.conts=[];for(const w of t){const c=CNA[nz(w)];if(!c)e.add('val');else if(!r.conts.includes(c))r.conts.push(c);}if(!r.conts.length)r.conts=null;}}
  {const v=g('rt').toUpperCase();r.rt=null;if(v&&nz(v)!=='전체'){const c=(v.match(/[A-Z]{3}/g)||[]).filter(c=>c!=='ICN').pop(),k=ROUTES.findIndex(q=>q.b===c);if(k<0)e.add('val');else r.rt=k;}}
  {const v=g('ag');r.ag=null;if(v){const k=AG.findIndex(a=>a.id===v.toUpperCase()||a.nm===v);if(k<0||AG[k].t==='O'||AG[k].t==='X')e.add('val');else r.ag=k;}}
  {const v=g('agt');let s='';if(v&&nz(v)!=='전체'){if(/^[DBGA]+$/i.test(v.replace(/[\s,\/·]/g,'')))s=v.toUpperCase().replace(/[^DBGA]/g,'');else for(const w of v.split(/[,\/·]+/)){const c=AGA[nz(w)];if(!c)e.add('val');else s+=c;}}
    r.agt=[...new Set(s.split(''))].join('')||(r.ag!=null?AG[r.ag].t:'DBGA');}
  r.from=pDate(g('from'));r.to=pDate(g('to'));if(g('from')&&isNaN(r.from)||g('to')&&isNaN(r.to)||r.from>r.to)e.add('date');
  r.fb=FBA[nz(g('fb'))]||'';{const v=g('pct').replace(/[%\s]/g,''),n=v===''?NaN:+v;r.pct=r.fb==='F'?0:n;if(r.fb&&r.fb!=='F'&&!(n>=1&&n<=100))e.add('pct');}
  {const v=g('max').replace(/[,\s장]/g,'');r.max=0;if(v!==''){if(/^\d+$/.test(v)&&+v>0)r.max=+v;else e.add('val');}}
  r.emb=/^(y|yes|예|o|1|제외)$/i.test(g('emb'))?1:0;{const c=RV.ccParse?RV.ccParse(g('cc')):'AG';if(c==null)e.add('val');r.cc=c||'AG';}r.dept=g('dept').slice(0,30);r.by=g('by').slice(0,20);{const d=pDate(g('day'));r.day=isNaN(d)?0:d;}r.memo=g('memo').slice(0,200);
  if(!r.id||!r.ty||!r.cls||!g('from')||!g('to')||!r.fb)e.add('req');
  if(r.id&&(!/^[A-Z]{2}-[A-Z0-9][A-Z0-9-]{1,13}$/.test(r.id)||(r.ty&&r.id.slice(0,2)!==r.ty)))e.add('fmt');
  if(r.cls&&r.fb&&(r.fb==='F')!==(r.cls==='X'))e.add('val');           // 무상은 X 등급에만, X 등급은 무상만
  if(isNaN(r.from))r.from=0;if(isNaN(r.to))r.to=0;if(isNaN(r.pct))r.pct=0;if(!r.nm&&r.ty)r.nm=ATY[r.ty];
  return {rec:r,err:[...e]};}
/* 표준 기록 → 심사 엔진이 읽는 조건 */
const toAuth=r=>({id:r.id,ty:r.ty,nm:r.nm,cls:r.cls,conts:r.conts||undefined,rt:r.rt==null?undefined:r.rt,agt:r.agt,ag:r.ag==null?undefined:r.ag,from:r.from,to:r.to,k:r.fb==='B'?r.pct/100:0,kk:r.fb==='P'?r.pct/100:0,
  max:r.max||0,emb:r.emb?1:0,cc:r.cc||'AG',reg:r.reg||0,src:r.src||'',rec:r});
/* 가상 자료에 심어 둔 조건(tr) → 표준 기록 */
const recOfTr=t=>({id:t.id,ty:t.ty,nm:t.nm,cls:t.cls,conts:t.conts?t.conts.slice():null,rt:t.rt==null?null:t.rt,agt:t.agt,ag:t.ag==null?null:t.ag,from:t.from,to:t.to,fb:t.kk?'P':t.k?'B':'F',pct:Math.round((t.kk||t.k||0)*100),max:t.max||0,emb:t.emb?1:0,cc:t.cc||'AG',
  dept:'영업기획팀',by:'강태윤',day:t.day||0,memo:'단체 시리즈 계약분'});
/* 기록 → 양식 한 줄(문자열) */
const rowOf=r=>[r.id,ATY[r.ty]||r.ty,r.nm,r.cls.split('').join(' '),r.conts?r.conts.map(c=>CONT[c]).join('/'):'',r.rt==null?'':'ICN-'+ROUTES[r.rt].b,r.agt.split('').map(t=>RV.AGT[t]).join('/'),r.ag==null?'':AG[r.ag].id,r.from?dstr(r.from):'',r.to?dstr(r.to):'',
  AFB[r.fb]||'',r.fb==='F'?'':r.pct,r.max||'',r.emb?'Y':'N',r.cc&&r.cc!=='AG'&&RV.ccTag?RV.ccTag(r.cc):'',r.dept||'',r.by||'',r.day?dstr(r.day):'',r.memo||''];

/* 등록 상태(S.auth.rec)를 D.AUTH에 반영. 바뀌었으면 심사 결과를 다시 계산하게 하고 true */
const SIG0=JSON.stringify([{},[]]);
function authApply(D,rec,fa){D.AUTH.length=D.AUTH0;const seed={};
  for(let k=1;k<D.AUTH0;k++){const A=D.AUTH[k];seed[A.id]=1;if(!A.seed)continue;const r=rec[A.id];D.AUTH[k]=r?Object.assign(toAuth(r),{seed:1,tr:A.tr}):{id:A.id,seed:1,pend:1,tr:A.tr};}
  for(const id in rec)if(!seed[id])D.AUTH.push(toAuth(rec[id]));
  /* 결재를 마친 정정: 항공권별로 적용할 번호(au) 또는 예외 인정(ex). 같은 항공권에 여러 건이면 나중 것 */
  D._fx=new Map();for(const [i,kind,to,more] of fa){const k=kind==='ex'?0:D.AUTH.findIndex(a=>a&&a.id===to);if(kind!=='ex'&&k<1)continue;for(const j of [i].concat(more))D._fx.set(j,kind==='ex'?{ex:1}:{au:k});}
  D._aud=null;D._av=null;}
/* 요청 번호(FX-yymm-순번 · AR-yymm-순번)의 순서(v0.8.10): 순번은 월을 넘어 계속 늘어나므로 끝의 숫자로 비교 — 문자열 비교는 999 → 1000에서 순서가 뒤집힘 */
const reqSeq=k=>+String(k).split('-').pop()||0,bySeq=(a,b)=>reqSeq(a)-reqSeq(b)||(a<b?-1:a>b?1:0);
const faOf=fq=>Object.keys(fq).filter(k=>fq[k].st==='apv').sort(bySeq).map(k=>[fq[k].i,fq[k].kind,fq[k].to,fq[k].more||[],fq[k].aday||0]);
function authSync(D,S){const rec=(S.auth&&S.auth.rec)||{},fq=(S.fix&&S.fix.req)||{},fa=faOf(fq),sig=JSON.stringify([rec,fa]);
  /* 최초 판정(등록 · 정정을 반영하기 전)을 한 번 보관한다 — 가상 과거 처리 상태의 기준이자, 재판정 뒤에도 유지할 ADM 금액의 근거 */
  if(!D._fb){authApply(D,{},[]);const m=new Map();for(const f of RV.audit(D))m.set(f.id,f);D._fb=m;D._fz=null;D._asig=SIG0;if(sig===SIG0)return true;}
  if(D._asig===sig)return false;D._asig=sig;authApply(D,rec,fa);return true;}
/* 등록되었거나 결재 중이어서 다시 쓸 수 없는 번호 */
function authIds(D,S){const s=new Set();D.AUTH.forEach((A,k)=>{if(k&&!A.pend)s.add(A.id);});const q=S.auth.req;for(const rid in q)if(q[rid].st==='sub'&&q[rid].rec)s.add(q[rid].rec.id);
  for(const x of D.AUTHQ)if(!q[x.rid])s.add(D.AUTH[x.k].id);return s;}

/* 가상 양식 파일: 영업이 이미 발행했으나 미등록 번호(결재 대기 중인 1건 제외) + 오류 견본 2줄 */
function authExport(D){const L=['승인 번호 표준 양식,'+cell(AMARK+'(벨라에어) — 영업이 발행한 승인 번호를 1행에 1건씩 기재합니다'),'작성 부서:,영업기획팀','',ACOLS.join(',')],dq=new Set(D.AUTHQ.map(x=>x.k));let n=0;
  for(let k=D.AUTHB;k<D.AUTH0;k++){if(dq.has(k))continue;L.push(rowOf(recOfTr(D.AUTH[k].tr)).map(cell).join(','));n++;}
  const T=D.T,ym=dstr(T).slice(2,4)+dstr(T).slice(5,7);
  L.push(['CP-0412','상용 계약','상용 계약 운임(재발행)','M H','','','BSP 여행사',AG[D.AUTH[4].ag].id,dstr(T),dstr(T+180),'공시 운임',90,'','N','','영업기획팀','강태윤',dstr(T-1),'오류 견본: 이미 등록된 번호'].map(cell).join(','));
  L.push(['PR-'+ym+'-901','프로모션','방콕 특가','N','','ICN-BKK','BSP 여행사/제휴 판매사','',dstr(T+60),dstr(T+20),'공시 운임',60,300,'Y','1010 영업기획팀','영업기획팀','강태윤',dstr(T-1),'오류 견본: 종료일이 시작일보다 빠름'].map(cell).join(','));
  return {text:L.join('\r\n')+'\r\n',rows:n+2,good:n,bad:2};}
/* 양식 파일 읽기: 열 이름 줄을 찾아 한 줄씩 표준 기록으로 바꾸고, 오류 행은 등록에서 제외 */
function authParse(text,D,S){const R=RV.csvRows(text),B={meta:{lines:0,skip:0,virtual:false,miss:[]},rows:[],iss:{}},issue=(k,r,id)=>{const x=B.iss[k]||(B.iss[k]={n:0,rows:[]});x.n++;if(x.rows.length<5)x.rows.push(r);};
  let hi=-1,map={};for(let r=0;r<Math.min(R.length,30);r++){const nm=R[r].map(nz);if(nm.filter(x=>x&&Object.values(ASYN).some(s=>s.includes(x))).length>=5){hi=r;for(const k of AKEY){const j=nm.findIndex(x=>ASYN[k].includes(x));if(j>=0)map[k]=j;}break;}
    if(/(?:Liberaura|SkyDesk) Revenue 가상 자료/.test(R[r].join(',')))B.meta.virtual=true;}
  if(hi<0)throw new Error('NOHEAD');B.meta.miss=['id','cls','from','to','fb'].filter(k=>map[k]==null);if(B.meta.miss.length)throw new Error('NOCOL');
  const used=authIds(D,S),seen=new Set();
  for(let r=hi+1;r<R.length;r++){const f=R[r];if(!f.some(x=>x.trim()!==''))continue;B.meta.lines++;const x={};for(const k in map)x[k]=map[k]<f.length?f[map[k]]:'';const o=authNorm(x),ln=r+1;
    if(!o.err.length&&(used.has(o.rec.id)||seen.has(o.rec.id)))o.err.push('dup');
    if(o.err.length){for(const k of o.err)issue(k,ln);B.meta.skip++;continue;}seen.add(o.rec.id);o.rec.ln=ln;B.rows.push(o.rec);}
  return B;}

/* 기안 · 결재: 심어 둔 결재 대기 건(D.AUTHQ) + 사용자가 올린 건(S.auth.req). 상태 sub 결재 대기 · apv 결재 완료(등록) · ret 반려 */
function authReqs(D,S){const q=S.auth.req,out=[];for(const x of D.AUTHQ){const o=q[x.rid]||{};out.push(Object.assign({rid:x.rid,st:'sub',rec:recOfTr(D.AUTH[x.k].tr),by:x.by,day:x.day,why:x.why,seed:1},o));}
  for(const rid in q)if(!D.AUTHQ.some(x=>x.rid===rid))out.push(Object.assign({rid},q[rid]));return out.sort((a,b)=>b.day-a.day||bySeq(b.rid,a.rid));}
const ymT=D=>dstr(D.T).slice(2,4)+dstr(D.T).slice(5,7);
/* 번호 id가 이미 등록되어 있는지(결재 대기 중인 기안은 제외) */
function authRegd(D,S,id){return !!(S.auth.rec&&S.auth.rec[id])||D.AUTH.some((a,k)=>k&&a&&!a.pend&&a.id===id);}
function authNextId(D,S,ty){const used=authIds(D,S);let n=201+S.auth.seq,id;do{id=ty+'-'+ymT(D)+'-'+n++;}while(used.has(id));return id;}
/* 상신: 번호를 비우면 자동 부여. x.rev = 등록된 번호의 조건 변경(증빙 필수 — 결재가 완료되면 조건을 바꾸고 이전 조건은 기안에 남긴다). 반환 {err} 또는 {rid} */
/* 결재선(v0.14.0): 무상 · 할인율 50% 이상(공시 운임의 50% 이하) · 비용 부담 부서의 이번 달 할인 · 무상 한도 초과(over)면 영업 팀장 → 본부장 2단계, 그 외 영업 팀장 1단계 */
function authLine(rec,over){const w=[];if(rec.fb==='F')w.push('무상');else if(rec.fb&&rec.pct&&rec.pct<=50)w.push('할인율 '+(100-rec.pct)+'%');if(over)w.push('비용 부담 부서 할인 · 무상 한도 초과');return w.length?{n:2,why:w}:{n:1,why:[]};}
const AROLE=['영업 팀장','본부장'];
function authSubmit(D,S,x,u,why,ctx){const rev=x.rev&&S.auth.rec[x.rev]?x.rev:'';if(x.rev&&!rev)return {err:['val']};
  const o=authNorm(Object.assign({},x,{id:rev||x.id||(TYA[nz(x.ty)]||'XX')+'-TEMP'})),att=(x.att||[]).map(a=>({id:a.id,nm:a.nm,type:a.type,size:a.size}));
  if(!rev&&!x.id&&o.rec.ty&&!o.err.includes('fmt'))o.rec.id=authNextId(D,S,o.rec.ty);
  if(!o.err.length&&!rev&&x.id&&authIds(D,S).has(o.rec.id))o.err.push('dup');
  if(!o.err.length&&rev&&Object.values(S.auth.req).some(q=>q.st==='sub'&&q.rev&&q.rec.id===rev))o.err.push('dup');
  if(rev&&!att.length)o.err.push('att');if(o.err.length)return {err:o.err};
  S.auth.seq++;const rid='AR-'+ymT(D)+'-'+String(40+S.auth.seq).padStart(3,'0'),q={st:'sub',rec:o.rec,by:u,day:D.T,why:String(why||'').slice(0,300)};if(att.length)q.att=att;{const sp=RV.stamp(S);q.ord=sp.ord;q.ts=sp.ts;}
  if(!rev&&!x.id)q.aid=1;   /* v0.20.9(R47-04): 번호를 비워 자동 부여한 기안 표시 — 직접 넣은 번호(수기)와 구별. 두 탭이 동시에 상신해 번호가 겹치면 자동 부여분만 다음 번호로 옮기고 수기 번호는 바꾸지 않음(겹치면 나중 상신 거절) */
  {const ln=authLine(o.rec,ctx&&ctx.over);if(ln.n>1)q.line=ln;}
  if(rev){const p=Object.assign({},S.auth.rec[rev]);q.rev=1;q.old=p;}S.auth.req[rid]=q;return {rid,id:o.rec.id,line:q.line?2:1};}
/* 결재: 기안자 본인은 결재할 수 없다. 결재가 완료되면 번호를 등록(조건 변경이면 교체)하고 그룹웨어 전송을 기록(가상) */
function authDecide(D,S,rid,u,okv,why){const q=authReqs(D,S).find(x=>x.rid===rid);if(!q||q.st!=='sub')return {err:'ST'};if(q.by===u)return {err:'SELF'};
  /* v0.20.9(R47-04) · v0.20.10(R48-04) 결재 시점 재검증: 새 번호 기안인데 그 번호가 이미 등록되어 있으면 결재하지 않는다 — 2단계 결재선의 1단계 결재 기록도 남기지 않는다
     (다른 기안이 먼저 결재되었거나 파일로 등록됨 — 등록 조건을 덮어쓰지 않음. 반려는 가능 · 반려 후 번호를 변경해 다시 기안) */
  if(okv&&!q.rev&&authRegd(D,S,q.rec.id))return {err:'DUP'};
  if(q.line&&q.line.n>1){const k=q.a1?1:0,ur=RV.userOf(S,u);if(!ur||ur.role!==AROLE[k])return {err:'ROLE'};if(k&&q.a1.u===u)return {err:'SELF'};
    if(okv&&!k){const sp0=RV.stamp(S);S.auth.req[rid]=Object.assign({},q,{a1:{u,day:D.T,why:String(why||'').slice(0,200),ord:sp0.ord,ts:sp0.ts}});return {id:q.rec.id,step:1};}}
  /* 결재 시점 재검증: 상신 뒤 비용 부담 부서가 사용 중지되었으면 결재하지 않는다(반려 후 부서를 바꿔 다시 상신) */
  if(okv&&q.rec.cc&&q.rec.cc!=='AG'&&RV.ccParse&&RV.ccParse(q.rec.cc)!==q.rec.cc)return {err:'CC'};
  const sp=RV.stamp(S),o={st:okv?'apv':'ret',aby:u,aday:D.T,awhy:String(why||'').slice(0,200),aord:sp.ord,ats:sp.ts};if(!q.seed)Object.assign(o,{rec:q.rec,by:q.by,day:q.day,why:q.why},q.att?{att:q.att}:{},q.rev?{rev:1,old:q.old}:{},q.ord?{ord:q.ord,ts:q.ts}:{});if(q.line)o.line=q.line;if(q.a1)o.a1=q.a1;
  if(okv){let h=7;for(const c of rid)h=(h*31+c.charCodeAt(0))%1000003;o.gw={no:'GW-'+dstr(D.T).slice(0,4)+'-'+String(10000+hash(h+D.T)%89999),day:D.T};
    const p=q.rev?S.auth.rec[q.rec.id]:null;S.auth.rec[q.rec.id]=p?Object.assign({},q.rec,{src:p.src,rid:p.rid,reg:p.reg,ru:p.ru,ver:(p.ver||1)+1,crid:rid},p.rord?{rord:p.rord,rts:p.rts}:{}):Object.assign({},q.rec,{src:'req',rid,reg:D.T,ru:u,rord:sp.ord,rts:sp.ts});}
  S.auth.req[rid]=o;return {id:q.rec.id};}
/* 양식 파일의 기록을 한꺼번에 등록 */
function authRegFile(D,S,rows,u){let n=0;const used=authIds(D,S);for(const r of rows){if(used.has(r.id))continue;const sp=RV.stamp(S),c=Object.assign({},r,{src:'file',reg:D.T,ru:u,rord:sp.ord,rts:sp.ts});delete c.ln;S.auth.rec[r.id]=c;n++;}return n;}
/* 등록 취소가 가능한지: 그 번호의 적발 건을 이미 처리했으면 불가 */
/* v0.8.4: 현재 적발뿐 아니라 보존한 ADM 목록(admAll — 재판정으로 적발이 해소된 발행 ADM 포함)을 보고, 발행 당시 번호(aid) 또는 현재 적용 번호로 묶는다 */
function authBusy(D,S,id){const k=D.AUTH.findIndex(A=>A&&A.id===id);if(k<0)return false;if(Object.values(S.fix.req).some(q=>q.to===id&&(q.st==='sub'||q.st==='apv')))return true;if(Object.values(S.auth.req).some(q=>q.st==='sub'&&q.rev&&q.rec.id===id))return true;
  for(const x in S.adm){const u=S.adm[x];if(u&&u.f&&(u.f.aid===id||(u.f.aids&&u.f.aids.includes(id)))&&u.st&&u.st!=='new')return true;}        // 발행 당시 번호(v0.8.5): 저장한 고정 기록으로 먼저 확인
  for(const f of RV.admAll(D,S))if((f.rule==='auth'||f.rule==='foc'||f.rule==='fare')&&(f.aid===id||RV.auOf(D,f.i)===k)&&RV.admState(D,S,f).st!=='new')return true;return false;}
const nOf=(D,k)=>(D.AUTH[k]||{}).id||'',tkOf=x=>[x[0]].concat(x[3]),
  revsOf=S=>{const aq=(S.auth&&S.auth.req)||{};return Object.keys(aq).filter(k=>aq[k].st==='apv'&&aq[k].rev&&aq[k].old).map(k=>({seq:+k.split('-').pop()||0,q:aq[k]})).sort((a,b)=>b.seq-a.seq);},
  /* 정정 이력(v0.8.7): 결재한 정정(apv)과 결재 뒤 취소한 정정(can). 유효 구간은 결재일부터 취소일 전까지 — [항공권, 종류, 대상 번호, 묶음, 결재일, 취소일(없으면 ∞), 요청 번호] */
  fixHist=S=>{const fq=(S.fix&&S.fix.req)||{};return Object.keys(fq).filter(k=>fq[k].st==='apv'||fq[k].st==='can').sort(bySeq).map(k=>{const q=fq[k];return [q.i,q.kind,q.to,q.more||[],q.aday||0,q.st==='can'?(q.cday||0):Infinity,k,q.from,q.day||0,q.aord||0,q.st==='can'?(q.cord||0):0,q.aday||0];});},        // [11] 결재일 원값(v0.9.1 — 순서 키 변환 전)        // [7] 신청 시점의 번호(v0.8.11) · [8] 신청일(v0.8.12)
  /* 항공권이 거쳐 간 번호: 원래 번호 + 그 항공권의 정정(취소한 것 포함) 대상 번호 */
  numHist=(D,hist)=>{const m=new Map();for(const x of hist)if(x[2])for(const t of tkOf(x)){let s=m.get(t);if(!s)m.set(t,s=new Set());s.add(x[2]);}return t=>{const s=new Set(m.get(t)||[]);s.add(nOf(D,D.au[t]));s.delete('');return s;};},
  /* 정정 x가 항공권 i의 판정에 영향을 줄 수 있는지: 그 항공권의 정정이거나, i가 거쳐 간 번호를 사용하는(썼던 · 옮겨 가는) 다른 항공권의 정정 — 발권 한도처럼 같은 번호의 다른 항공권에 의존하는 판정 */
  fixRel=(H,x,i,Hi)=>{const tk=tkOf(x);if(tk.includes(i)||(x[2]&&Hi.has(x[2])))return true;for(const t of tk)for(const n of H(t))if(Hi.has(n))return true;return false;},
  fixOn=(x,d)=>x[4]<d&&x[5]>d,fixAmb=(x,d)=>x[4]<=d&&x[5]>=d&&(x[4]===d||x[5]===d);        // 발행일에 확실히 유효 / 같은 날 결재 · 취소되어 발행 전후를 가를 수 없음
/* 고정 금액 없는 발행 기록을 현재 판정으로 보충해도 되는지(v0.8.6 · v0.8.7): 발행일(같은 날 포함) 이후에 관련 번호의 조건 변경 · 등록,
   그 항공권 또는 같은 번호를 사용하는 다른 항공권의 정정 결재 · 정정 취소가 하나라도 있으면 현재 판정 ≠ 발행일 판정일 수 있으므로 재판정 대상 */
function admDirty(D,S,i,day){const hist=fixHist(S),H=numHist(D,hist),Hi=H(i),rec=(S.auth&&S.auth.rec)||{};
  {const R=hist.filter(x=>fixRel(H,x,i,Hi)).map(x=>x[6]),a=R.slice().sort(),b=R.slice().sort(bySeq);if(a.some((k,q)=>k!==b[q]))return true;}        // 관련 정정의 문자열 · 숫자 순서가 다르면 현재 판정 ≠ 이전 버전 발행일 판정일 수 있음(v0.9.1)
  for(const x of revsOf(S))if(x.q.aday>=day&&Hi.has(x.q.rec.id))return true;
  for(const n of Hi)if(rec[n]&&(rec[n].reg||0)>day)return true;
  for(const x of hist)if((x[4]>=day||(x[5]!==Infinity&&x[5]>=day))&&fixRel(H,x,i,Hi))return true;
  return false;}
/* 이전 판 발행 기록의 발행일 판정(v0.8.4 ~ v0.8.12) — 발행일 당시의 판정을 다시 만들어 금액과 발행 당시 번호를 따로 판단한다
   · 승인 조건: 발행일 다음 날 이후 결재한 조건 변경은 변경 전 조건으로(최근 것부터), 발행일 이후 등록한 번호는 뺀다
   · 정정: 발행일에 확실히 유효했던 것(결재일 < 발행일 < 취소일)만 적용. 발행일 뒤에 취소한 정정도 발행일에는 유효(v0.8.7)
   · 발행일에 적용될 수 있었던 번호(nums, v0.8.8 · v0.8.9): 그 항공권의 정정은 나중 것이 이기므로, 확실히 유효한 마지막 정정의 번호와
     그보다 뒤의 같은 날 정정 각각의 번호(예외 인정은 원래 번호). 발행일에 등록되어 있지 않은 번호의 정정은 효력이 없으므로 뺀다.
     정정 건수와 무관하게 정확히 구한다(v0.8.9 — 이전에는 5건 이상이면 거쳐 간 번호 전체를 썼음)
   · 같은 날의 일(일 단위 기록이라 발행 전후를 가를 수 없음)을 모두 경우로 나눠 판정한다
       - 같은 날 결재 · 취소한 관련 정정(그 항공권 자신의 정정 포함): 적용 · 미적용
       - nums에 속한 번호의 같은 날 조건 변경(v0.8.9): 변경 전 · 각 변경 후(같은 번호를 여러 번 바꿨으면 순서대로)
     신청 규칙으로 불가능한 순서(겹치는 요청의 뒤 요청만 적용된 순간, v0.8.10 · 그날 취소한 앞 정정과 그 취소 뒤 신청한 뒤 요청의 동시 적용, v0.8.11)는 제외한다.
     ADM은 적발이 있을 때만 발행할 수 있으므로 그 유형의 적발이 없는 경우는 발행 시점이 될 수 없어 제외하고,
     남은 경우의 금액이 모두 같을 때만 금액을 확정한다. 금액이 갈리거나, 경우가 8가지를 넘어 확인할 수 없으면 금액 확인 필요
   · 발행 당시 번호는 금액과 따로 남긴다(v0.8.8): 금액을 확정하지 못해도 확정 가능한 번호 또는 후보(aids)를 기록 — 등록 취소 제한에 사용
   결과: id → {i, rule, day, det(금액 확정), f · aid(확정 금액 · 대표 번호), aids(번호 후보 — 번호 미적용 상태는 빈칸이라 넣지 않음), cands, none, nums}
   마지막에 현재 등록 · 정정으로 판정 복귀 */
const ADM_COMBO_MAX=8;
/* 처리 순서 키(v0.9.0): 순서 키(ord)는 v0.9.0 이후의 처리에만 있다. 발행 순서 키 I(S.adm[id].iord, 이전 판 발행이면 0)와 비교해 발행 시점의 상태를 정한다.
   · 순서 키가 있는 처리: I보다 뒤면 발행 시점에 아직 없음, 앞이면 이미 있음(같은 날이어도 경우를 나누지 않음)
   · 순서 키가 없는 처리(이전 판): I > 0(v0.9.0 이후 발행)이면 발행 전, I = 0이면 날짜로 판단(기존 방식) */
const ordHist=(hist,I)=>hist.map(x=>{const y=x.slice(),NO=()=>{y[4]=Infinity;y[5]=Infinity;return y;};
  const ab=x[9]?x[9]<I:I>0,cb=x[10]?x[10]<I:I>0&&x[5]!==Infinity;        // 결재 · 취소가 발행 전인지(I = 0이고 순서 키가 없으면 날짜로 판단 → 그대로 둠)
  if(x[9]&&!ab)return NO();if(x[10]&&!cb){if(I>0||x[9])y[4]=-Infinity;y[5]=Infinity;return y;}if(x[10]&&cb)return NO();
  if(I>0){if(x[5]!==Infinity)return NO();y[4]=-Infinity;return y;}if(x[9]){y[4]=-Infinity;}return y;});
function admJudge(D,S,ids){const cur=(S.auth&&S.auth.rec)||{},base=fixHist(S),H=numHist(D,base),want=new Map(),revs=revsOf(S),out=new Map();let hist=base,I=0;
  const revAfter=(q,day)=>q.aord?q.aord>I:I>0?false:q.aday>day,regAfter=(r,day)=>r.rord?r.rord>I:I>0?false:(r.reg||0)>day;
  const recAt=day=>{const r=Object.assign({},cur);for(const x of revs)if(revAfter(x.q,day)&&r[x.q.rec.id])r[x.q.rec.id]=x.q.old;for(const id in r)if(regAfter(r[id],day))delete r[id];return r;};
  /* 같은 날 조건 변경: 번호 → 조건의 단계 [변경 전, 1차 변경 후, …, 모두 적용] — 순서 키로 전후를 아는 것은 제외 */
  const revSteps=(day,rec)=>{const m=new Map();if(I>0)return m;for(let k=revs.length-1;k>=0;k--){const q=revs[k].q,id=q.rec.id;if(q.aday!==day||q.aord||!rec[id])continue;if(!m.has(id))m.set(id,[]);m.get(id).push(q.old);}for(const [id,a] of m)a.push(rec[id]);return m;};
  for(const id of ids){const j=id.indexOf('-'),i=+id.slice(0,j),rule=id.slice(j+1);if(!(i>=0&&i<D.n)||!RV.RULES[rule])continue;want.set(id,{i,rule,day:S.adm[id].day||D.T,I:S.adm[id].iord||0});}
  const byKey=(a,b)=>bySeq(a[6],b[6]),byStr=(a,b)=>a[6]<b[6]?-1:a[6]>b[6]?1:0,has=(x,i)=>x[0]===i||x[3].includes(i);
  /* 이전 판의 적용 순서(v0.9.1): v0.8.9 이전은 정정을 요청 번호 문자열 순서로 적용했다. 발행 순서 키가 없는 기록(I = 0)은 어느 판에서 발행했는지 모르므로
     숫자 순서와 문자열 순서가 다르면 두 순서의 결과를 모두 후보로 본다 */
  const orders=L=>{const a=L.slice().sort(byKey);if(I>0)return [a];const b=L.slice().sort(byStr);return a.every((x,k)=>x===b[k])?[a]:[a,b];};
  const fin=(id,w,o)=>{const r={i:w.i,rule:w.rule,day:w.day,nums:w.nums,det:false,aids:[...w.nums]};
    if(o&&o.length){const a=o[0];r.cands=o;r.aids=[...new Set(o.map(z=>z.aid).filter(Boolean))];if(!o.some(z=>z.f.amt!==a.f.amt||z.f.fee!==a.f.fee)){r.det=true;r.f=a.f;r.aid=a.aid;}}else if(o)r.none=true;
    out.set(id,r);};
  /* 경우의 수(v0.8.10): 정정 n건 × 조건 변경 단계. 한도를 넘는 즉시 Infinity — 비트 이동(1<<n)은 n ≥ 31에서 순환하므로 쓰지 않음 */
  const count=(M,RN,steps)=>{if(M.length>3)return Infinity;let n=2**M.length;for(const N of RN){n*=steps.get(N).length;if(n>ADM_COMBO_MAX)return Infinity;}return n;};
  /* 신청 규칙으로 불가능한 순서(v0.8.10): 정정은 그 항공권에 처리 중인 요청이 없을 때만 신청할 수 있다(fixOpen).
     따라서 항공권이 겹치는 두 요청 x(앞 순번) · y(뒤 순번)에서 y는 x의 결재 뒤에 신청 · 결재됐다.
     x를 발행일에 결재하고 그날 취소하지 않았다면 「y만 적용하고 x는 아직 미적용」인 순간은 없다 → 그 조합 제외 */
  const lap=(x,y)=>tkOf(y).some(t=>tkOf(x).includes(t)),okMask=(M,m,day)=>{for(let a=0;a<M.length;a++)if(!(m>>a&1)){const x=M[a];if(x[4]!==day||x[5]===day)continue;
      for(let b=0;b<M.length;b++)if(b!==a&&m>>b&1&&M[b][4]===day&&reqSeq(M[b][6])>reqSeq(x[6])&&lap(x,M[b]))return false;}
    /* 신청 시점 번호로 증명되는 순서(v0.8.11): 뒤 요청 y의 신청 시점 번호(from)가 앞 번호 정정 x의 대상 번호가 아니면, y는 x가 이미 취소된 뒤 신청한 것
       (x가 살아 있었다면 그 항공권의 번호는 x의 대상 번호). 그 사이에 같은 항공권의 다른 정정이 없을 때만 적용. → x를 그날 취소한 경우 「x 유효 · y 적용」 동시 조합 제외 */
    for(let a=0;a<M.length;a++){const x=M[a];if(!(m>>a&1)||x[5]!==day||x[1]!=='au'||!x[2])continue;
      for(let b=0;b<M.length;b++){const y=M[b];if(b===a||!(m>>b&1)||y[7]==null||reqSeq(y[6])<=reqSeq(x[6])||!tkOf(x).includes(y[0])||y[7]===x[2]||!fromSure(y))continue;
        if(hist.some(z=>explains(z,x,y)))continue;return false;}}
    return true;};
  /* 중간 정정 z가 y의 신청 시점 번호를 설명할 수 있는지(v0.8.12): x 뒤 · y 앞 순번으로 y의 항공권을 다루고, y 신청일에 유효했을 수 있으며(그 전에 취소되지 않음),
     적용했을 때 그 번호가 신청 시점 번호와 같을 수 있는 정정(번호 정정은 대상 번호, 예외 인정은 원래 번호일 수 있으므로 원래 번호와 같을 때) */
  const explains=(z,x,y)=>{if(reqSeq(z[6])<=reqSeq(x[6])||reqSeq(z[6])>=reqSeq(y[6])||!tkOf(z).includes(y[0]))return false;const sd=y[8];
    if(sd){if(z[4]>sd||z[5]<sd)return false;}else if(z[11]&&y[11]&&z[11]>y[11])return false;        // 신청일 미상(0 · 누락, v0.9.1): y는 결재일 이전에 신청했으므로 z가 y 결재일 뒤에 결재된 경우만 제외
    return z[1]==='ex'?y[7]===nOf(D,D.au[y[0]]):z[2]===y[7];};
  /* 신청 시점 번호를 근거로 쓸 수 있는지(v0.8.12): v0.8.9 이전은 정정을 요청 번호 문자열 순서로 적용했다. y보다 앞 순번의 그 항공권 정정들이
     문자열 순서와 숫자 순서에서 다르게 놓이면(999 → 1000 등) 신청 시점 번호가 어느 순서로 만들어졌는지 알 수 없으므로 근거로 쓰지 않음 */
  const fromSure=y=>{const P=hist.filter(z=>reqSeq(z[6])<reqSeq(y[6])&&tkOf(z).includes(y[0])).map(z=>z[6]),a=P.slice().sort(),b=P.slice().sort(bySeq);return a.every((k,q)=>k===b[q]);};
  /* grp의 기록을 같은 날 정정 M(적용 · 미적용)과 같은 날 조건 변경 RN(단계별)의 모든 경우로 판정 */
  const solve=(grp,rec,on,M,rest,RN,steps)=>{const res=new Map();for(const id of grp.keys())res.set(id,[]);const pick=RN.map(()=>0);
    for(;;){const rx=Object.assign({},rec);RN.forEach((N,k)=>{rx[N]=steps.get(N)[pick[k]];});
      for(let m=0;m<2**M.length;m++){if(!okMask(M,m,grp.values().next().value.day))continue;for(const L of orders(on.concat(M.filter((x,b)=>m>>b&1),rest))){authApply(D,rx,L);
        for(const f of RV.audit(D))if(grp.has(f.id)&&f.liable==='ADM')res.get(f.id).push({f:RV.admSnap(D,f),aid:nOf(D,RV.auOf(D,f.i))});}}
      let k=0;for(;k<RN.length;k++){if(++pick[k]<steps.get(RN[k]).length)break;pick[k]=0;}if(k>=RN.length)break;}
    for(const [id,w] of grp)fin(id,w,res.get(id));};
  for(const gk of [...new Set([...want.values()].map(w=>w.day+'|'+w.I))]){const day=+gk.split('|')[0];I=+gk.split('|')[1];hist=ordHist(base,I);const rec=recAt(day),grp=new Map([...want].filter(([,w])=>w.day+'|'+w.I===gk)),on=hist.filter(x=>fixOn(x,day)),amb=hist.filter(x=>fixAmb(x,day)),steps=revSteps(day,rec);
    authApply(D,rec,[]);const reg=id=>D.AUTH.findIndex(a=>a&&a.id===id)>=1;
    for(const w of grp.values()){const orig=nOf(D,D.au[w.i]),num=x=>x[1]==='ex'?orig:x[2];w.nums=new Set();
      for(const own of orders(on.concat(amb).filter(x=>has(x,w.i)&&(x[1]==='ex'||reg(x[2]))))){let last=-1;own.forEach((x,k)=>{if(fixOn(x,day))last=k;});        // 두 적용 순서의 번호를 모두(v0.9.1)
        w.nums.add(last<0?orig:num(own[last]));for(let k=last+1;k<own.length;k++)w.nums.add(num(own[k]));}w.nums.delete('');w.rn=[...steps.keys()].filter(N=>w.nums.has(N));}
    const relOf=w=>amb.filter(x=>fixRel(H,x,w.i,w.nums)),other=M=>amb.filter(x=>!M.includes(x)&&x[5]===Infinity),M=amb.filter(x=>[...grp.values()].some(w=>fixRel(H,x,w.i,w.nums))),RN=[...steps.keys()].filter(N=>[...grp.values()].some(w=>w.nums.has(N)));
    if(count(M,RN,steps)<=ADM_COMBO_MAX)solve(grp,rec,on,M,other(M),RN,steps);
    else for(const [id,w] of grp){const Mi=relOf(w);if(count(Mi,w.rn,steps)>ADM_COMBO_MAX)fin(id,w,null);else solve(new Map([[id,w]]),rec,on,Mi,other(Mi),w.rn,steps);}}
  if(want.size)authApply(D,cur,faOf((S.fix&&S.fix.req)||{}));
  return out;}
function authUnreg(D,S,id){if(!S.auth.rec[id]||authBusy(D,S,id))return false;delete S.auth.rec[id];return true;}

/* 번호별 사용 현황과 판정 집계(보류 중인 항공권 제외). 판정은 심사 엔진이 남긴 D._av를 그대로 쓰고, 번호는 정정을 반영한 번호(auOf)로 묶는다 */
function authStat(D,S){RV.audit(D);const av=D._av,st=D.AUTH.map(()=>({n:0,f:0,ok:0,vio:0,low:0,pend:0,exc:0})),tot={n:0,ok:0,vio:0,low:0,pend:0,exc:0,excN:0,none:0,pendC:0};
  for(let i=0;i<D.n;i++){const v=av[i];if(!v||RV.held(D,S,i))continue;const k=RV.auOf(D,i);if(v===5||!k){if(v===5)tot.none++;else tot.excN++;continue;}const s=st[k];let f=0;for(let q=0;q<D.nc[i];q++)f+=D.ff[q][i];s.n++;s.f+=f;tot.n++;
    const key=v===1?'ok':v===2?'vio':v===3?'low':v===6?'exc':'pend';s[key]++;tot[key]++;}
  D.AUTH.forEach((A,k)=>{if(k&&A.pend&&st[k].n)tot.pendC++;});return {st,tot};}
const AVN=['','적합','조건 위반','승인 운임 미달','미등록 번호','번호 미기재','예외 인정'];

/* ── 정정(v0.7.1): 수신한 자료는 고치지 않는다. 정정은 별도 기록(S.fix.req)으로 남기고, 사유 · 증빙 · 결재를 갖춘 건만 판정에 겹쳐 적용한다.
   kind au = 항공권의 승인 번호를 다른 등록 번호로 정정(오기 · 누락) · ex = 조건 위반 · 운임 미달 · 번호 없음을 사후 승인으로 인정
   상태 sub 결재 대기 · apv 결재 완료(적용) · ret 반려 · can 정정 취소(적용 해제) ── */
const FXK={au:'번호 정정',ex:'예외 인정'},FERR={tk:'정정할 수 없는 항공권입니다.',kind:'정정 내용을 선택해 주십시오.',why:'사유를 입력해 주십시오.',att:'증빙 파일을 한 개 이상 첨부해 주십시오.',open:'이 항공권에는 결재 대기 중인 정정 요청이 있습니다.',to:'적용할 승인 번호를 선택해 주십시오.',noex:'이 판정에는 예외 인정을 요청할 수 없습니다.'};
const fixList=(D,S)=>Object.keys(S.fix.req).map(fid=>Object.assign({fid},S.fix.req[fid])).sort((a,b)=>b.day-a.day||bySeq(b.fid,a.fid));
const fixHas=(q,i)=>q.i===i||(q.more&&q.more.includes(i)),fixOpen=(S,i)=>Object.values(S.fix.req).some(q=>q.st==='sub'&&fixHas(q,i));
/* 같은 예약의 다른 위반 항공권(같은 번호 · 같은 판정 종류) — 단체 1팀을 한 번에 정정할 때 함께 올릴 대상 */
function fixPeers(D,S,i){RV.audit(D);const av=D._av,p=D.pnr[i],k=RV.auOf(D,i),out=[];if(av[i]!==2&&av[i]!==3)return out;for(let j=0;j<D.n;j++)if(j!==i&&D.pnr[j]===p&&(av[j]===2||av[j]===3)&&RV.auOf(D,j)===k&&!RV.held(D,S,j)&&!fixOpen(S,j))out.push(j);return out;}
function fixSubmit(D,S,x,u){const e=[],i=+x.i;RV.audit(D);const v=i>=0&&i<D.n?D._av[i]:0;if(!v)return {err:['tk']};
  if(x.kind!=='au'&&x.kind!=='ex')e.push('kind');if(!String(x.why||'').trim())e.push('why');if(!x.att||!x.att.length)e.push('att');
  if(fixOpen(S,i))e.push('open');const cur=RV.auOf(D,i);let to='';
  if(x.kind==='au'){const k=D.AUTH.findIndex(a=>a&&a.id===x.to);if(k<1||D.AUTH[k].pend||k===cur)e.push('to');else to=x.to;}
  if(x.kind==='ex'&&(v===1||v===4||v===6))e.push('noex');if(e.length)return {err:e};
  S.fix.seq++;const fid='FX-'+ymT(D)+'-'+String(S.fix.seq).padStart(3,'0');
  const more=x.grp?fixPeers(D,S,i):[];S.fix.req[fid]={i,kind:x.kind,to,from:cur?D.AUTH[cur].id:'',v0:v,why:String(x.why).trim().slice(0,300),att:x.att.map(a=>({id:a.id,nm:a.nm,type:a.type,size:a.size})),by:u,day:D.T,st:'sub'};{const sp=RV.stamp(S);S.fix.req[fid].ord=sp.ord;S.fix.req[fid].ts=sp.ts;}if(more.length)S.fix.req[fid].more=more;return {fid,n:1+more.length};}
function fixDecide(D,S,fid,u,okv,why){const q=S.fix.req[fid];if(!q||q.st!=='sub')return {err:'ST'};if(q.by===u)return {err:'SELF'};const sp=RV.stamp(S);Object.assign(q,{st:okv?'apv':'ret',aby:u,aday:D.T,awhy:String(why||'').slice(0,200),aord:sp.ord,ats:sp.ts});return {ok:1};}
function fixRevoke(D,S,fid,u,why){const q=S.fix.req[fid];if(!q||q.st!=='apv')return {err:'ST'};const sp=RV.stamp(S);Object.assign(q,{st:'can',cby:u,cday:D.T,cwhy:String(why||'').slice(0,200),cord:sp.ord,cts:sp.ts});return {ok:1};}
RV.reqSeq=reqSeq;
Object.assign(RV,{authLine,AROLE,authNorm,toAuth,authSync,authIds,authRegd,authExport,authParse,authReqs,authNextId,authSubmit,authDecide,authRegFile,authBusy,authUnreg,admJudge,admDirty,authStat,authRowOf:rowOf,fixList,fixHas,fixOpen,fixPeers,fixSubmit,fixDecide,fixRevoke,
  AUTHF:{ATY,AFB,ACOLS,AKEY,AERR,AVN,AMARK,FXK,FERR}});
})(typeof window!=='undefined'?window:globalThis);
