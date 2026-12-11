/* SkyDesk Revenue — 기준 정보 편집(v0.14.0): 노선 기준 운임 · 판매처 계약 수수료율을 기안 → 결재 → 적용일부터 반영
   적용일은 기준일 다음 날 이후만(이미 발권한 항공권 · 장부는 바뀌지 않음). 같은 항목은 결재 대기 1건만. 변경 이력은 모두 남김.
   운임: 영업(운임 담당)이 기안 · 영업 팀장이 결재 / 수수료율: 정산 담당이 기안 · 수입관리 팀장이 결재 */
(function(G){
'use strict';
const RV=G.RV;const {ROUTES,AG}=RV;
const MK={fare:{nm:'노선 기준 운임',ar:'영업 팀장',rm:'fare'},comm:{nm:'판매처 계약 수수료율',ar:'팀장',rm:'settle'}};
const keyOk=(k,key)=>k==='fare'?ROUTES[key]!=null:k==='comm'?!!AG[key]&&AG[key].cm!=null:false;
const baseOf=(k,key)=>k==='fare'?ROUTES[key].base:AG[key].cm;
const valOk=(k,v,old)=>k==='fare'?Number.isInteger(v)&&v>=10000&&v<=10000000&&v%100===0&&v>=old*.5&&v<=old*2:Number.isFinite(v)&&v>=0&&v<=20&&Math.round(v*2)===v*2;
const mstList=S=>{const q=(S.mst&&S.mst.req)||{};return Object.keys(q).map(id=>Object.assign({id},q[id])).sort((a,b)=>b.day-a.day||(b.n||0)-(a.n||0));};
/* day에 적용되는 값: 결재 완료(취소 제외)이고 적용일 ≤ day인 변경 중 적용일이 가장 늦은 것(같으면 나중 결재) */
function mstAt(S,k,key,day){let best=null;for(const r of mstList(S))if(r.k===k&&r.key===key&&r.st==='ok'&&r.from<=day&&(!best||r.from>best.from||(r.from===best.from&&(r.n||0)>(best.n||0))))best=r;return best?best.val:baseOf(k,key);}
/* 지금 적용 중인 값과 다음 적용 예정 */
function mstNow(D,S,k,key){const cur=mstAt(S,k,key,D.T);let nx=null;for(const r of mstList(S))if(r.k===k&&r.key===key&&r.st==='ok'&&r.from>D.T&&(!nx||r.from<nx.from))nx=r;return {cur,next:nx?{val:mstAt(S,k,key,nx.from),from:nx.from,id:nx.id}:null};}
function mstReq(D,S,x,u){const k=x.k,key=+x.key,v=+x.val,from=+x.from,why=String(x.why||'').trim(),e=[];
  if(!MK[k]||!keyOk(k,key))return {err:['key']};const ur=RV.userOf(S,u);if(!ur||ur.unit!=null||RV.permOf(S,ur.role)[MK[k].rm]<2)e.push('perm');
  const old=mstAt(S,k,key,from-1);if(!valOk(k,v,baseOf(k,key)))e.push('val');else if(v===old)e.push('same');
  if(!(from>D.T&&from<=D.T+365))e.push('from');if(!why)e.push('why');
  if(mstList(S).some(r=>r.k===k&&r.key===key&&r.st==='sub'))e.push('dup');if(e.length)return {err:e};
  S.mst.seq++;const id='BM-'+RV.dstr(D.T).slice(2,4)+RV.dstr(D.T).slice(5,7)+'-'+String(S.mst.seq).padStart(3,'0');
  S.mst.req[id]={k,key,val:v,old,from,why:why.slice(0,200),by:u,day:D.T,st:'sub',n:S.mst.seq};return {id};}
function mstDecide(D,S,id,u,okv,why){const r=S.mst.req[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by===u)return {err:'SELF'};const ur=RV.userOf(S,u);
  if(!ur||ur.unit!=null||ur.st!=='on'||ur.role!==MK[r.k].ar)return {err:'ROLE'};if(okv&&r.from<=D.T)return {err:'FROM'};
  if(!okv&&!String(why||'').trim())return {err:'WHY'};Object.assign(r,{st:okv?'ok':'ret',aby:u,aday:D.T,awhy:String(why||'').trim().slice(0,200)});return {ok:1};}
/* 적용 전 취소: 결재권자가 적용일 전에만. 기안자는 결재 전 회수 */
function mstCancel(D,S,id,u,why){const r=S.mst.req[id];if(!r)return {err:'ST'};const ur=RV.userOf(S,u);
  if(r.st==='sub'){if(r.by!==u)return {err:'SELF'};Object.assign(r,{st:'wd',cby:u,cday:D.T});return {ok:1};}
  if(r.st!=='ok'||r.from<=D.T)return {err:'ST'};if(!ur||ur.role!==MK[r.k].ar)return {err:'ROLE'};if(!String(why||'').trim())return {err:'WHY'};
  Object.assign(r,{st:'can',cby:u,cday:D.T,cwhy:String(why).trim().slice(0,200)});return {ok:1};}
const MST_ST={sub:'결재 대기',ok:'결재 완료',ret:'반려',wd:'회수',can:'적용 전 취소'};
Object.assign(RV,{MK,mstList,mstAt,mstNow,mstReq,mstDecide,mstCancel,MST_ST,mstBase:baseOf});
})(typeof window!=='undefined'?window:global);
