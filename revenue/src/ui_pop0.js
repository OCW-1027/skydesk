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
/* 3-방향 합치기 — base(이 탭이 마지막으로 읽거나 저장한 상태) · ours(이 탭의 지금 상태) · theirs(다른 탭이 저장한 상태)
   · 한쪽만 바뀐 값은 바뀐 쪽, 양쪽이 다르게 바꾼 값은 ours(이 탭의 나중 처리)
   · 객체는 열쇠마다 내려가며 합침(기록 묶음 — 열쇠 = 기록 번호). 없어진 열쇠 = 삭제 표시(한쪽만 지웠으면 지움)
   · 처리 기록처럼 시각(t)이 있는 객체의 배열은 쌓기 목록 — 양쪽 새 항목을 모두 남기고 시각 순으로
   · 일련번호(seq · seq 묶음 안의 값) · 판 번호(v)는 양쪽이 바꿨으면 큰 값. 그 밖의 값은 ours */
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const isLog=x=>Array.isArray(x)&&x.length>0&&x.every(e=>isObj(e)&&typeof e.t==='number');
function merge3(b,o,t,k,pk){
  if(same(o,t))return o;if(same(b,o))return t;if(same(b,t))return o;
  if(isObj(o)&&isObj(t)){const r={},bb=isObj(b)?b:{};const ks=new Set([...Object.keys(t),...Object.keys(o)]);
    for(const q of ks){const v=merge3(bb[q],o[q],t[q],q,k);if(v!==undefined)r[q]=v;}return r;}
  if((isLog(o)||isLog(t))&&(Array.isArray(o)||o===undefined)&&(Array.isArray(t)||t===undefined)){
    const bs=new Set((Array.isArray(b)?b:[]).map(e=>JSON.stringify(e))),seen=new Set(),out=[];
    for(const e of [...(t||[]),...(o||[])]){const k=JSON.stringify(e);if(seen.has(k))continue;seen.add(k);
      /* base에 있던 항목을 한쪽이 지웠으면(잘라 낸 오래된 기록) 다시 살리지 않음 */
      if(bs.has(k)&&!((o||[]).some(x=>JSON.stringify(x)===k)&&(t||[]).some(x=>JSON.stringify(x)===k)))continue;
      out.push(e);}
    return out.map((e,i)=>[e,i]).sort((x,y)=>(x[0].t-y[0].t)||(x[1]-y[1])).map(x=>x[0]);}
  if(typeof o==='number'&&typeof t==='number'&&(k==='seq'||k==='v'||pk==='seq'))return Math.max(o,t);
  return o;}
window.RVPOP={pop,on:!!pop,ov:O,merge3};
})();
