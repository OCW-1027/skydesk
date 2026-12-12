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
function mergeLog(b,o,t,L){const J=x=>JSON.stringify(x),bs=new Set((Array.isArray(b)?b:[]).map(J)),os=new Set((o||[]).map(J)),ts=new Set((t||[]).map(J));
  const keep=e=>{const k=J(e);return !bs.has(k)||(os.has(k)&&ts.has(k));};
  const nO=(o||[]).filter(e=>!bs.has(J(e))),nT=(t||[]).filter(e=>!bs.has(J(e))&&!os.has(J(e))),old=(t||[]).filter(e=>bs.has(J(e))&&os.has(J(e)));
  let out;
  if(L.top)out=[...nO,...nT,...old];                       /* 앞에 쌓는 목록: 새 항목(이 탭 · 다른 탭) → 남은 옛 항목 */
  else{const seen=new Set();out=[];for(const e of [...(t||[]),...(o||[])]){const k=J(e);if(seen.has(k)||!keep(e))continue;seen.add(k);out.push(e);}
    out=out.map((e,i)=>[e,i]).sort((x,y)=>((x[0][L.k]||0)-(y[0][L.k]||0))||(x[1]-y[1])).map(x=>x[0]);}
  if(L.n&&out.length>L.n)out=L.top?out.slice(0,L.n):out.slice(out.length-L.n);
  return out;}
function merge3(b,o,t,p){p=p||'';
  if(same(o,t))return o;if(same(b,o))return t;if(same(b,t))return o;
  const par=p.includes('.')?p.slice(0,p.lastIndexOf('.')):(p?'':null);
  if(par!==null&&isRec(par))return o;                       /* 같은 기록 충돌 → 이 탭 기록 전체 */
  if(LOGS[p])return mergeLog(b,o,t,LOGS[p]);
  if(isObj(o)&&isObj(t)){const r={},bb=isObj(b)?b:{};const ks=new Set([...Object.keys(t),...Object.keys(o)]);
    for(const q of ks){const v=merge3(bb[q],o[q],t[q],p?p+'.'+q:q);if(v!==undefined)r[q]=v;}return r;}
  if((Array.isArray(o)||Array.isArray(t))&&[o,t].some(a=>Array.isArray(a)&&a.length&&a.every(e=>isObj(e)&&(typeof e.t==='number'||typeof e.at==='number'))))
    return mergeLog(b,o,t,{k:'t',top:0,n:0});
  if(typeof o==='number'&&typeof t==='number'&&isCnt(p))return Math.max(o,t);
  return o;}
window.RVPOP={pop,on:!!pop,ov:O,merge3};
})();
