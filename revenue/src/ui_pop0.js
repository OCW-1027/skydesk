/* SkyDesk Revenue v0.19.0 — 화면 분리(새 창) 기초: 맨 먼저 실행(다른 코드가 저장소를 쓰기 전에)
   ① ?pop=<화면>으로 연 창 = 보기 전용 창(POP). 공용 저장소(localStorage)에 쓰거나 지우지 않음 — 이 창 메모리(덮개)에만.
      첨부(IndexedDB sdr-att) 쓰기는 ui_dsr.js의 U.att가 POP를 확인해 막음(기다린 뒤 다시 확인)
   ④ 저장 세대 합치기(merge3): 다른 탭이 그사이 먼저 저장했을 때 기록 단위로 합침(이 탭의 마지막 처리가 이김) */
(function(){
'use strict';
const qp=(()=>{try{return new URLSearchParams(location.search);}catch(e){return null;}})();
/* 새 창 표지 — 화면 이름 형식만 받음(소문자 · 숫자 · 하이픈). 실제 화면 확인은 ui_x19.js */
const pop=(()=>{const t=(qp&&qp.get('pop'))||'';return /^[a-z][a-z0-9-]{1,15}$/.test(t)?t:'';})();
const O={ov:new Map(),gone:new Set()};
if(pop){try{const LS=window.localStorage,P=Storage.prototype,sI=P.setItem,gI=P.getItem,rI=P.removeItem,cl=P.clear,ky=P.key,lenD=Object.getOwnPropertyDescriptor(P,'length');
  P.setItem=function(k,v){if(this===LS){k=String(k);O.ov.set(k,String(v));O.gone.delete(k);return;}return sI.call(this,k,v);};
  P.getItem=function(k){if(this===LS){k=String(k);if(O.ov.has(k))return O.ov.get(k);if(O.gone.has(k))return null;}return gI.call(this,k);};
  P.removeItem=function(k){if(this===LS){k=String(k);O.ov.delete(k);O.gone.add(k);return;}return rI.call(this,k);};
  P.clear=function(){if(this===LS){O.ov.clear();try{for(let i=0;i<lenD.get.call(this);i++)O.gone.add(ky.call(this,i));}catch(e){}return;}return cl.call(this);};
  }catch(e){}}
/* 3-방향 합치기 — base(이 탭이 마지막으로 읽거나 저장한 상태) · ours(이 탭의 지금 상태) · theirs(다른 탭이 저장한 상태). 경로(p)로 규칙을 정함
   · 한쪽만 바뀐 값은 바뀐 쪽
   · 기록 묶음(REC — 열쇠 = 기록 번호)의 같은 기록을 양쪽이 다르게 바꾸면 이 탭 기록 전체(필드를 섞지 않음, R39-03). 한쪽만 지웠으면 지움(삭제 표시)
   · 설정 묶음(cfg 등 그 밖의 객체)은 열쇠마다 내려가며 합침
   · 쌓기 목록(LOGS): 양쪽 새 항목을 모두 남김. 시각 t로 쌓는 목록은 시각 순, 공휴일 변경 이력(ops.hol.log, 앞에 쌓음 · at)은 새 항목을 앞에(R39-05). 한쪽이 잘라 낸 오래된 항목은 되살리지 않음 · 건수 제한
   · 카운터(seq · seq 묶음 안의 값 · 처리 순서 clk · 판 v)는 큰 값(R39-04). 그 밖의 값은 ours */
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const REC=new Set(['lift','rel','adm','match','closed','reopen','dsr','dsrq','bspx','glx','dl','auth.rec','auth.req','fix.req','mst.req','ops.hol.x']);
const isRec=p=>REC.has(p)||(/^ops\.[^.]+$/.test(p)&&p!=='ops.seq'&&p!=='ops.hol');
const LOGS={'log':{k:'t',top:0,n:300},'cfg.alog':{k:'t',top:0,n:300},'cfg.acc':{k:'t',top:0,n:200},'ops.hol.log':{k:'at',top:1,n:200}};
const isCnt=p=>/(^|\.)(seq|clk|v)$/.test(p)||/(^|\.)seq\.[^.]+$/.test(p);
/* v0.20.2(R40-04): 쌓기 목록은 「같은 내용」이 아니라 위치로 맞춤 — 같은 날 같은 사유의 추가 · 해제 · 재추가처럼 똑같은 항목이 여러 번 있어도 모두 남김.
   앞에 쌓는 목록(top): 각 쪽 = 새 항목 + base의 앞부분 → 새 항목 = base 앞부분과 겹치기 전까지. 결과 = 이 탭 새 항목 + 다른 탭 새 항목 + base, n건
   뒤에 쌓는 목록: 각 쪽 = base의 뒷부분 + 새 항목 → 결과 = 양쪽이 모두 남긴 base 부분 + 새 항목(시각 순), 끝에서 n건. 맞출 수 없으면 내용 기준으로 합침 */
const J=x=>JSON.stringify(x);
function eqA(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(J(a[i])!==J(b[i]))return false;return true;}
function newTop(x,b,n){if(!n||x.length<n){const p=x.length-b.length;return p>=0&&eqA(x.slice(p),b)?p:-1;}   /* 잘리지 않았으면 base 전체가 뒤에 그대로 */
  for(let p=0;p<=x.length;p++){const rest=x.slice(p);if(rest.length<=b.length&&eqA(rest,b.slice(0,rest.length)))return p;}return -1;}
function keepTail(x,b){for(let q=Math.min(x.length,b.length);q>=0;q--)if(eqA(x.slice(0,q),b.slice(b.length-q)))return q;return -1;}
function mergeLog(b,o,t,L){b=Array.isArray(b)?b:[];o=o||[];t=t||[];let out=null;
  if(L.top){const po=newTop(o,b,L.n),pt=newTop(t,b,L.n);if(po>=0&&pt>=0)out=[...o.slice(0,po),...t.slice(0,pt),...b];}
  else{const qo=keepTail(o,b),qt=keepTail(t,b);
    if(qo>=0&&qt>=0){const keep=Math.min(qo,qt),nw=[...t.slice(qt).map((e,i)=>[e,i]),...o.slice(qo).map((e,i)=>[e,1e6+i])];
      nw.sort((x,y)=>((x[0][L.k]||0)-(y[0][L.k]||0))||(x[1]-y[1]));out=[...b.slice(b.length-keep),...nw.map(x=>x[0])];}}
  if(!out){const bs=new Set(b.map(J)),os=new Set(o.map(J)),ts=new Set(t.map(J)),seen=new Set();out=[];   /* 맞출 수 없을 때: 내용 기준 */
    for(const e of L.top?[...o,...t]:[...t,...o]){const k=J(e);if(seen.has(k))continue;seen.add(k);if(bs.has(k)&&!(os.has(k)&&ts.has(k)))continue;out.push(e);}
    if(!L.top)out=out.map((e,i)=>[e,i]).sort((x,y)=>((x[0][L.k]||0)-(y[0][L.k]||0))||(x[1]-y[1])).map(x=>x[0]);}
  /* v0.20.6(R44-01): 같은 발생 표지(_n)는 같은 발생 — 이미 반영된 처리를 다시 합쳐도 한 건만 */
  {const sn=new Set();out=out.filter(e=>{if(!e||e._n==null)return true;if(sn.has(e._n))return false;sn.add(e._n);return true;});}
  if(L.n&&out.length>L.n)out=L.top?out.slice(0,L.n):out.slice(out.length-L.n);
  return out;}
/* v0.20.3(R41-04): 양쪽이 똑같이 바뀐 것처럼 보여도(같은 내용의 새 이력을 각 탭에서 따로 추가) 쌓기 목록은 양쪽 새 항목을 모두 남김 —
   쌓기 목록이거나 그 위의 묶음이면 「양쪽이 같다」로 끝내지 않고 내려가 합침 */
const LOGK=Object.keys(LOGS);
const logPath=p=>!!LOGS[p];
const logAbove=p=>p===''||LOGK.some(k=>k.indexOf(p+'.')===0);
const recLog=a=>Array.isArray(a)&&a.length&&a.every(e=>isObj(e)&&(typeof e.t==='number'||typeof e.at==='number'));
/* v0.20.8: 설정의 목록(추가한 사용자 · 역할 · 부서 코드)은 항목 단위로 합침 — 두 탭이 각자 추가한 항목이 모두 남음(이전: 이 탭 목록 전체).
   항목 열쇠(id · c · 값)로 맞춰 한쪽만 바꾼 항목은 바뀐 쪽, 한쪽이 지운 항목은 지움, 같은 항목을 양쪽이 다르게 바꾸면 이 탭 값 */
const IDL={'cfg.add':'id','cfg.roles':'','cfg.cc.add':'c'};
function mergeIdl(b,o,t,kf){const A=x=>Array.isArray(x)?x:[],key=e=>kf&&isObj(e)?e[kf]:e;b=A(b);o=A(o);t=A(t);
  const bm=new Map(b.map(e=>[key(e),e])),om=new Map(o.map(e=>[key(e),e])),tm=new Map(t.map(e=>[key(e),e])),out=[];
  for(const e of t){const k=key(e);if(!om.has(k)){if(!bm.has(k))out.push(e);continue;}   /* 이 탭이 지운 항목은 뺌 · 다른 탭의 새 항목은 넣음 */
    const mine=om.get(k);out.push(bm.has(k)&&same(bm.get(k),mine)?e:mine);}
  for(const e of o){const k=key(e);if(!tm.has(k)&&!bm.has(k))out.push(e);}   /* 이 탭의 새 항목(다른 탭이 지운 기존 항목은 되살리지 않음) */
  return out;}
/* 일련번호 다시 매김(v0.20.8 R46-04 · v0.20.9 R47-03에서 다시 씀) — 같은 저장본에서 두 탭이 각자 새 건을 만들면 같은 번호(같은 열쇠)가 붙음.
   다른 탭이 먼저 확정했으면 이 탭이 새로 만든 건의 번호를 그 뒤로 옮김(카운터 = 양쪽이 발행한 수의 합).
   v0.20.9: 상태 전체의 글자 치환을 하지 않음 — ① 그 기록 묶음에서 「기준에 없던 열쇠」(= 이 탭이 새로 만든 기록)의 열쇠 · 번호 필드(id · n)만 바꾸고
   ② 이 탭이 이번에 새로 남긴 처리 기록(기준에 없던 줄)의 문구에 그 번호가 낱말로 들어 있을 때만 함께 바꿈. 다른 묶음의 같은 글자(예: 승인 번호 GV-2612-901) · 사용자가 적은 문구(메모 · 사유)는 건드리지 않음
   c 카운터 경로 · m 기록 묶음 · re 번호 모양(앞부분, 숫자) · pad 자릿수 · add 번호 = 카운터 + add · fld 번호가 열쇠가 아니라 기록 안 필드인 묶음(화물 정정) */
const SEQF=[{c:'ops.seq.GVS',m:'ops.gv',re:/^(GV-\d{4}-9)(\d+)$/,pad:2},{c:'ops.seq.CCA',m:'ops.cca',re:/^(CCA-\d{4}-)(\d+)$/,pad:3,fld:'id'},{c:'ops.seq.ACM',m:'ops.acm',re:/^(ACM-\d{4}-)(\d+)$/,pad:3},{c:'ops.seq.BK',m:'ops.brk',re:/^(BK-\d{4}-)(\d+)$/,pad:3},{c:'ops.seq.BG',m:'ops.bud',re:/^(BG-\d{4}-)(\d+)$/,pad:3},{c:'ops.seq.HO',m:'ops.hnd',re:/^(HO-\d{4}-)(\d+)$/,pad:3},
  {c:'fix.seq',m:'fix.req',re:/^(FX-\d{4}-)(\d+)$/,pad:3},{c:'mst.seq',m:'mst.req',re:/^(BM-\d{4}-)(\d+)$/,pad:3},{c:'auth.seq',m:'auth.req',re:/^(AR-\d{4}-)(\d+)$/,pad:3,add:40}];
const at=(o,p)=>{for(const k of p.split('.')){if(o==null)return undefined;o=o[k];}return o;};
const setAt=(o,p,v)=>{const ks=p.split('.'),last=ks.pop();for(const k of ks)o=o[k];o[last]=v;};
const escRe=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/* 이 탭이 이번에 새로 남긴 처리 기록(기준에 없던 줄) — 순번 표시(_n)가 기준에 없거나, 표시가 없으면 내용이 기준에 없는 줄 */
function newLogs(b,o,p){const lb=at(b,p)||[],lo=at(o,p)||[];if(!Array.isArray(lo))return [];const ns=new Set(),js=new Set();for(const e of lb){if(e&&e._n!=null)ns.add(e._n);else js.add(JSON.stringify(e));}
  return lo.filter(e=>e&&typeof e==='object'&&(e._n!=null?!ns.has(e._n):!js.has(JSON.stringify(e))));}
/* used(S): 다른 탭 상태에서 이미 쓰는 승인 번호 집합 — 자동 부여한 번호(기안의 aid 표시)가 겹칠 때 다음 빈 번호로. 돌려주는 값 {o 다시 매긴 이 탭 상태, ren [[이전 번호, 새 번호]…]} */
function reseq(b,o,t,used,F0){const ren=[];   /* F0: 이 탭 화면이 받아들인 이전 판 사본의 상태(있을 때만) — 그 사본에서 온 새 기록이 다른 탭 상태에도 같은 내용으로 있으면 같은 문서 */
  for(const F of SEQF){const b0=+at(b,F.c)||0,o0=+at(o,F.c)||0,t0=+at(t,F.c)||0;if(!(o0>b0&&t0>b0))continue;const add=F.add||0,mp=at(o,F.m)||{},bm=at(b,F.m)||{},tm=at(t,F.m)||{},fm=(F0&&at(F0,F.m))||{},mv=[],cd=[],SH=new Set(),XU=new Set();let sh=0;
    for(const k of Object.keys(mp)){if(k in bm)continue;const r=mp[k],m=F.re.exec(F.fld?String(r&&r[F.fld]||''):k);if(!m)continue;const n=+m[2]-add;if(!(n>b0&&n<=o0))continue;
      /* v0.20.10: 이 탭이 만든 것이 아니라 이전 판 사본에서 받은 새 기록(F0에 같은 내용으로 있음)이 다른 탭 상태에도 같은 열쇠 · 같은 내용으로 있으면 「같은 문서」 — 옮기지 않고 발행 수에서도 뺌.
         (이 탭이 직접 만든 기록은 내용이 우연히 같아도 별개 문서 — 다음 번호로 옮김) */
      if(k in fm&&k in tm&&same(fm[k],r)&&same(tm[k],r)){sh++;SH.add(k);continue;}
      /* v0.20.17(R55-01): 사본에서 온 기록(F0에 같은 열쇠 · 같은 내용)이 다른 탭 상태에서는 다른 번호로 옮겨져 있을 수 있음 — 아래에서 내용으로 찾음 */
      if(F0&&!F.fld&&k in fm&&same(fm[k],r)){cd.push([k,m[1],n]);continue;}mv.push([k,m[1],n]);}
    /* v0.20.17(R55-01): 다른 탭이 사본의 기록을 먼저 확정하면서 번호를 옮겼으면(그 탭의 새 기록과 번호가 겹쳐) 같은 내용의 「다른 탭 새 기록」(기준에 없음 · 아직 짝이 없음)을 같은 문서로 보고 그 번호를 씀.
       짝은 한 건씩만 — 같은 내용이 여럿이어도 짝지은 수만큼만 같은 문서. 찾지 못하면 이 탭의 새 기록처럼 다음 번호로 */
    const xk=[];cd.sort((x,y)=>x[2]-y[2]);
    for(const c of cd){const r=mp[c[0]];let hit=null;
      for(const k2 of Object.keys(tm)){if(k2 in bm||SH.has(k2)||XU.has(k2)||!same(tm[k2],r))continue;const m2=F.re.exec(k2);if(!m2||m2[1]!==c[1]||!(+m2[2]-add>b0))continue;hit=[k2,+m2[2]-add];break;}
      if(hit){XU.add(hit[0]);sh++;if(hit[0]!==c[0])xk.push({k:c[0],n:c[2],nn:hit[1],id:hit[0],r});}else mv.push(c);}
    mv.sort((x,y)=>y[2]-x[2]);   /* 새 번호 = 다른 탭 카운터 뒤로 이 탭의 새 기록 순서대로 */
    /* v0.20.11(R49-02): 옮길 기록과 번호 대응표를 먼저 모두 확보한 뒤, 옮길 열쇠를 전부 비우고 새 열쇠에 기록함
       (이전: 하나씩 옮겨, 906→905가 아직 옮기지 않은 905를 덮고 이어 904도 덮였음 — 새 번호가 다른 새 기록의 원래 번호와 겹칠 때) */
    const plan=mv.map(([k,hd,n],i)=>{const nn=t0+(mv.length-i);return {k,n,nn,id:hd+String(nn+add).padStart(F.pad,'0'),r:mp[k]};}).filter(x=>x.nn!==x.n).concat(xk);
    if(F.fld){for(const x of plan){ren.push([x.r[F.fld],x.id]);x.r[F.fld]=x.id;}}
    else{for(const x of plan)delete mp[x.k];
      for(const x of plan){const r=x.r;ren.push([x.k,x.id]);mp[x.id]=r;if(r&&r.id===x.k)r.id=x.id;if(r&&typeof r.n==='number'&&r.n===x.n)r.n=x.nn;}}
    setAt(o,F.c,Math.max(t0+mv.length,t0+(o0-b0)-sh));}
  /* 추가한 사용자(x번호 · rv-n번호): 이 탭이 새로 추가한 항목만 */
  {const b0=+at(b,'cfg.seq')||0,o0=+at(o,'cfg.seq')||0,t0=+at(t,'cfg.seq')||0,ad=at(o,'cfg.add');if(o0>b0&&t0>b0&&Array.isArray(ad)){const off=t0-b0,bid=new Set((at(b,'cfg.add')||[]).map(u=>u&&u.id)),tu=new Map((at(t,'cfg.add')||[]).map(u=>[u&&u.id,u]));
      for(const u of ad){const m=/^x(\d+)$/.exec(u&&u.id||'');if(!m||bid.has(u.id)||!(+m[1]>b0&&+m[1]<=o0))continue;if(F0&&tu.has(u.id)&&same(tu.get(u.id),u)&&(at(F0,'cfg.add')||[]).some(x=>same(x,u)))continue;const n=+m[1],ou='rv-n'+String(n).padStart(2,'0');u.id='x'+(n+off);if(u.uid===ou){u.uid='rv-n'+String(n+off).padStart(2,'0');ren.push([ou,u.uid]);}}
      setAt(o,'cfg.seq',o0+off);}}
  /* 자동 부여한 승인 번호: 이 탭의 새 기안(aid 표시) 번호가 다른 탭 상태에서 이미 쓰이면 다음 빈 번호로. 직접 넣은 번호는 바꾸지 않음(겹치면 dups가 잡아 나중 상신을 거절) */
  {try{const br=at(b,'auth.req')||{},or=at(o,'auth.req')||{};let u=null;
    /* v0.20.10(R48-03): 이미 쓰는 번호 = 화면 쪽 목록(used — 처음부터 등록된 번호) + 다른 탭 상태의 등록 번호(파일 등록 · 결재 등록) + 다른 탭 상태의 결재 대기 기안 번호 */
    const all=()=>{const x=new Set(used?used(t):[]);for(const k in (at(t,'auth.rec')||{}))x.add(k);const tq=at(t,'auth.req')||{};for(const k in tq)if(tq[k]&&tq[k].st==='sub'&&tq[k].rec&&tq[k].rec.id)x.add(tq[k].rec.id);return x;};
    const tq0=at(t,'auth.req')||{};
    for(const rid of Object.keys(or)){const q=or[rid];if(rid in br||!q||q.st!=='sub'||q.rev||!q.aid||!q.rec||!q.rec.id)continue;if(F0&&rid in tq0&&same(tq0[rid],q)&&same((at(F0,'auth.req')||{})[rid],q))continue;const m=/^(.+-)(\d+)$/.exec(q.rec.id);if(!m)continue;u=u||all();
      let id=q.rec.id;if(u.has(id)){let n=+m[2];do{id=m[1]+(++n);}while(u.has(id));ren.push([q.rec.id,id]);q.rec=Object.assign({},q.rec,{id});}u.add(id);}}catch(e){}}
  /* 이 탭이 이번에 남긴 처리 기록 문구(m) · 관리 기록 대상(tg)에 낱말로 들어 있는 번호만 함께 바꿈 */
  /* v0.20.11(R49-02): 원래 문구에서 한 번에 치환(이전: 대응을 하나씩 차례로 적용해 906→905로 바꾼 번호가 다음 대응 905→904에서 다시 바뀌었음) */
  if(ren.length){const tbl=new Map();for(const [a,z] of ren)if(!tbl.has(a))tbl.set(a,z);
    const re=new RegExp('(^|[^A-Za-z0-9-])('+[...tbl.keys()].sort((x,y)=>y.length-x.length).map(escRe).join('|')+')(?![A-Za-z0-9-])','g'),
      fix=(e,f)=>{if(typeof e[f]!=='string')return;e[f]=e[f].replace(re,(mm,pre,a)=>pre+tbl.get(a));};
    for(const e of newLogs(b,o,'log'))fix(e,'m');for(const e of newLogs(b,o,'cfg.alog'))fix(e,'tg');}
  return {o,ren};}
/* v0.20.9(R47-04 · 05): 합친 결과의 업무 중복 — 계산 모듈이 한 탭 안에서 막는 「같은 대상의 진행 중 문서는 하나」 규칙을 합친 뒤에도 확인.
   두 탭이 같은 저장본에서 각자 상신하면 번호는 달라도 같은 대상의 문서가 둘 생김 → 다른 탭 상태에는 없던 중복이 합친 결과에 생기면 나중 저장을 거절(mergeIn).
   규칙(계산 모듈의 dup · open과 같음): 승인 번호 새 기안끼리 · 이미 등록된 번호의 새 기안 / 같은 번호의 조건 변경 기안 / 같은 항목 · 대상의 기준 정보 변경 / 같은 정산 회차의 ACM / 추정 수익 기준 변경 / 같은 부서의 예산 / 같은 항공권의 정정 요청 */
function dups(S){const c=new Map(),add=(k,id)=>{let x=c.get(k);if(!x)c.set(k,x=new Set());x.add(id);};S=S||{};
  const aq=at(S,'auth.req')||{},ar=at(S,'auth.rec')||{};for(const rid in aq){const q=aq[rid];if(!q||q.st!=='sub'||!q.rec||!q.rec.id)continue;if(q.rev)add('승인 번호 조건 변경 '+q.rec.id,rid);else{add('승인 번호 '+q.rec.id,rid);if(ar[q.rec.id])add('승인 번호 '+q.rec.id,'(등록)');}}
  const mq=at(S,'mst.req')||{};for(const id in mq){const r=mq[id];if(r&&r.st==='sub')add('기준 정보 '+r.k+' '+r.key,id);}
  const ac=at(S,'ops.acm')||{};for(const id in ac){const r=ac[id];if(r&&(r.st==='sub'||r.st==='iss'||r.st==='paid'))add('ACM '+r.bid,id);}
  const bk=at(S,'ops.brk')||{};for(const id in bk){const r=bk[id];if(r&&r.st==='sub')add('추정 수익 기준',id);}
  const bg=at(S,'ops.bud')||{};for(const id in bg){const r=bg[id];if(r&&r.st==='sub')add('예산 '+r.c,id);}
  const hn=at(S,'ops.hnd')||{};for(const id in hn){const r=hn[id];if(r&&r.st==='sent')add('업무 인계 '+r.by+' '+r.to,id);}
  const fx=at(S,'fix.req')||{};for(const id in fx){const q=fx[id];if(!q||q.st!=='sub')continue;add('정정 요청 '+q.i,id);for(const j of (q.more||[]))add('정정 요청 '+j,id);}
  for(const [k,v] of [...c])if(v.size<2)c.delete(k);   /* 돌려주는 값: 중복인 대상 → 그 대상의 진행 중 문서 번호 묶음(v0.20.10 — 이전: 대상 이름만) */
  return c;}
let CF=null;   /* mergeC가 모으는 「같은 기록 충돌」 경로 */
function merge3(b,o,t,p){p=p||'';
  if(same(b,o))return t;if(same(b,t))return o;
  if(same(o,t)&&!logPath(p)&&!(logAbove(p)&&isObj(o))&&!recLog(o))return o;
  const par=p.includes('.')?p.slice(0,p.lastIndexOf('.')):(p?'':null);
  if(par!==null&&isRec(par)){if(CF)CF.push(p);return o;}    /* 같은 기록 충돌 → 이 탭 기록 전체(충돌 목록에 적음 — 저장 단계가 거절 여부를 정함, v0.20.7) */
  if(LOGS[p])return mergeLog(b,o,t,LOGS[p]);
  if(IDL[p]!==undefined&&(Array.isArray(o)||Array.isArray(t)))return mergeIdl(b,o,t,IDL[p]);
  if(isObj(o)&&isObj(t)){const r={},bb=isObj(b)?b:{};const ks=new Set([...Object.keys(t),...Object.keys(o)]);
    for(const q of ks){const v=merge3(bb[q],o[q],t[q],p?p+'.'+q:q);if(v!==undefined)r[q]=v;}return r;}
  if((Array.isArray(o)||Array.isArray(t))&&[o,t].some(a=>Array.isArray(a)&&a.length&&a.every(e=>isObj(e)&&(typeof e.t==='number'||typeof e.at==='number'))))
    return mergeLog(b,o,t,{k:'t',top:0,n:0});
  if(typeof o==='number'&&typeof t==='number'&&isCnt(p))return Math.max(o,t);
  return o;}
/* v0.20.7: 합친 결과와 함께, 기록 묶음(REC)의 같은 기록을 양쪽이 다르게 바꾼 경로 목록(cf)을 돌려줌 */
function mergeC(b,o,t){CF=[];try{const m=merge3(b,o,t,'');return {m,cf:CF};}finally{CF=null;}}
/* v0.20.13(R51-01): 사본 f가 기준 b 뒤에 남긴 처리 기록이 모두 상태 t에도 있으면 true — t가 이미 f를 이어받은 값(이전 판 탭이 f 뒤에 이어 쓴 사본 등)인지 확인. f에 새 기록이 없으면 false(확인할 수 없음) */
function logsIn(b,f,t){const nl=newLogs(b||{},f||{},'log');if(!nl.length)return false;const h=new Set((at(t||{},'log')||[]).map(e=>JSON.stringify(e)));return nl.every(e=>h.has(JSON.stringify(e)));}
/* v0.20.17(R55-01): f가 b 뒤에 남긴 처리 기록 중 앞쪽 일부(하나 이상)가 t에 있고, t에 없는 기록은 모두 그 뒤에 있을 때 true —
   t가 f의 앞 사본(같은 탭이 이어 쓴 사본)을 이미 반영했다는 근거. 전부 있으면 logsIn과 같음. 순서가 섞이면(앞 기록은 없고 뒤 기록만 있음) false */
function logsHead(b,f,t){const nl=newLogs(b||{},f||{},'log');if(!nl.length)return false;const h=new Set((at(t||{},'log')||[]).map(e=>JSON.stringify(e)));let k=0;while(k<nl.length&&h.has(JSON.stringify(nl[k])))k++;
  if(!k)return false;for(let i=k;i<nl.length;i++)if(h.has(JSON.stringify(nl[i])))return false;return true;}
/* v0.20.14(R52-01): t가 f를 「이어 쓴」 값인지 — f가 b 뒤에 남긴 처리 기록이 모두 t에 있고, t에는 그 뒤의 처리 기록이 하나 이상 더 있을 때만 true.
   처리 기록이 같으면(같은 판매 뒤 사용자 전환처럼 기록 없이 상태만 다른 두 사본) 순서를 알 수 없으므로 false — 합치기로 양쪽 변경을 보존 */
function logsAfter(b,f,t){const nf=newLogs(b||{},f||{},'log');if(!nf.length)return false;const nt=newLogs(b||{},t||{},'log'),T=new Set(nt.map(e=>JSON.stringify(e))),Fs=new Set(nf.map(e=>JSON.stringify(e)));
  for(const x of Fs)if(!T.has(x))return false;return T.size>Fs.size;}
window.RVPOP={pop,on:!!pop,ov:O,merge3,mergeC,reseq,dups,logsIn,logsHead,logsAfter,LOGP:Object.keys(LOGS)};
})();
