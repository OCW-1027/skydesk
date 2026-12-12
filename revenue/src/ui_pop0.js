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
let CF=null;   /* mergeC가 모으는 「같은 기록 충돌」 경로 */
function merge3(b,o,t,p){p=p||'';
  if(same(b,o))return t;if(same(b,t))return o;
  if(same(o,t)&&!logPath(p)&&!(logAbove(p)&&isObj(o))&&!recLog(o))return o;
  const par=p.includes('.')?p.slice(0,p.lastIndexOf('.')):(p?'':null);
  if(par!==null&&isRec(par)){if(CF)CF.push(p);return o;}    /* 같은 기록 충돌 → 이 탭 기록 전체(충돌 목록에 적음 — 저장 단계가 거절 여부를 정함, v0.20.7) */
  if(LOGS[p])return mergeLog(b,o,t,LOGS[p]);
  if(isObj(o)&&isObj(t)){const r={},bb=isObj(b)?b:{};const ks=new Set([...Object.keys(t),...Object.keys(o)]);
    for(const q of ks){const v=merge3(bb[q],o[q],t[q],p?p+'.'+q:q);if(v!==undefined)r[q]=v;}return r;}
  if((Array.isArray(o)||Array.isArray(t))&&[o,t].some(a=>Array.isArray(a)&&a.length&&a.every(e=>isObj(e)&&(typeof e.t==='number'||typeof e.at==='number'))))
    return mergeLog(b,o,t,{k:'t',top:0,n:0});
  if(typeof o==='number'&&typeof t==='number'&&isCnt(p))return Math.max(o,t);
  return o;}
/* v0.20.7: 합친 결과와 함께, 기록 묶음(REC)의 같은 기록을 양쪽이 다르게 바꾼 경로 목록(cf)을 돌려줌 */
function mergeC(b,o,t){CF=[];try{const m=merge3(b,o,t,'');return {m,cf:CF};}finally{CF=null;}}
window.RVPOP={pop,on:!!pop,ov:O,merge3,mergeC,LOGP:Object.keys(LOGS)};
})();
