/* SkyDesk Revenue v0.23.0 — 기능 묶음 2: 처리 기록(장부 금액은 바꾸지 않음)
   ① BSP 차이 사후관리  S.ops.bdc[대조 열쇠]  — 대조에서 나온 차이의 담당자 · 사유 · 회신 기한 · 회신 · 처리 결과 · 남은 금액
        남은 금액 = 차이 − ADM · ACM 문서로 옮긴 금액(문서 상태에서 바로 읽음) − 처리 결과로 적은 금액
   ② 회계 전송 대조      S.ops.glr[전송 번호]  — 회계 시스템의 접수 회신(가상): 접수 · 일부 반려(줄 · 사유), 재전송 때 이전 번호의 취소 전표
   ③ 업무 인수인계      S.ops.hnd[HO-년월-순번] — 인계자 · 인수자 · 남은 업무 · 의견 · 수령 확인. 수령하면 함께 넘긴 BSP 차이의 담당자가 바뀜
   ④ 마감 자료          S.ops.cpk[월-회차]     — 월 마감을 처리한 때의 점검 · 검증 · 전표 · 월말 잔액 · 미결 항목 사본 */
(function(G){
'use strict';
const RV=G.RV,{AG,ENT,EI,ACC,ymOf,ymLast,dstr}=RV,ops=S=>RV.opsS(S),get=(S,k)=>(S.ops&&S.ops[k])||{},grp=(S,k)=>{const o=ops(S);return o[k]||(o[k]={});};
const hq=(S,u)=>{const x=u&&RV.userOf(S,u);return x&&x.unit==null&&x.st==='on'?x:null;};
const can=(S,u,mod)=>{const x=hq(S,u);return !!x&&RV.permOf(S,x.role)[mod]>=2;};
const txt=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n||200),r2=v=>Math.round(v*100)/100;

/* ── ① BSP 차이 사후관리 ── */
const BD_WHY={rate:'운임 · 수수료 적용 차이',miss:'보고 누락',void:'무효 처리 차이',no:'번호 오류',chk:'원인 확인 중'};
const BD_HOW={rep:'대리점 정정 보고',dep:'별도 입금 · 환급 확인',own:'자사 기록 정정',acc:'차이 인정'};
const bdKey=(R,r)=>[R.ent,R.from,r.k,r.tk+r.ty].join('|');
/* 대상 금액(정산 통화): 양수 = 대리점에서 받을 금액, 음수 = 돌려줄 금액. 발권 기록 확인 불가는 보고 금액 전체가 대상 */
const bdAmt=r=>r.k==='bo'?r2(-(r.b||0)):r2(r.d||0);
const bdWhy0=r=>r.k==='amt'?(r.nt?'no':'rate'):r.k==='vd'||r.k==='vs'?'void':r.k==='oo'?'miss':'chk';
const bdSnap=(R,r)=>({ent:R.ent,from:R.from,to:R.to,c:R.c,cur:R.cur,k:r.k,ty:r.ty,tk:r.tk,i:r.i==null?null:r.i,agn:r.agn||'',tday:r.day||R.from,amt:bdAmt(r),fd:r.k==='amt'&&r.f.length&&!r.nt?r2(r.fd||0):0,f:r.k==='amt'?r.f.map(f=>f.id):[],bid:r.k==='vs'&&R.bt?R.bt.id:null});
/* 문서로 옮긴 금액: 심사 적발에 ADM이 나가 있으면 그 몫, 무효 불일치에 ACM이 나가 있으면 전액 */
const ADM_ON={issued:1,disputed:1,upheld:1,done:1};   /* 발행 · 소명 접수 · 확정 · 수금 완료(R64-01: 수금 완료의 상태 값은 done — ACM의 paid와 다름) */
function bdDoc(D,S,x,all){let v=0,ref='';if(x.f&&x.f.length&&x.fd){let s=0,g=0;for(const id of x.f){const f=all.get(id);if(!f)continue;s+=f.amt;if(ADM_ON[RV.admState(D,S,f).st])g+=f.amt;}
    if(s>0&&g>0){v=g===s?x.fd:r2(x.fd*g/s);ref='ADM';}}
  if(x.bid){const q=RV.acmOf(S,x.bid);if(q&&(q.st==='iss'||q.st==='paid')){v=x.amt;ref=q.id;}}
  return {v,ref};}
function bdView(D,S,id,x,all){const u=RV.MINU(x.c),d=bdDoc(D,S,x,all),stl=x.stl||[],s=r2(stl.reduce((a,y)=>a+y.amt,0)),left=r2(x.amt-d.v-s),zero=Math.abs(left)<.5/u,done=zero&&(stl.length>0||!!d.ref);
  return {id,x,ex:!zero&&left*x.amt<0,   /* 초과 처리: 문서와 처리 결과의 합이 차이를 넘어 방향이 바뀜(R64-02) */
    doc:d.v,ref:d.ref,stl:s,left:zero?0:left,st:done?'done':x.ans?'ans':'open',over:!done&&!x.ans&&x.due<D.T?D.T-x.due:0};}
const bdMap=(D,S)=>{const m=new Map();for(const f of RV.admAll(D,S))m.set(f.id,f);return m;};
function bdList(D,S){const q=get(S,'bdc'),ks=Object.keys(q);if(!ks.length)return [];const all=bdMap(D,S);return ks.map(id=>bdView(D,S,id,q[id],all)).sort((a,b)=>(a.st==='done')-(b.st==='done')||b.over-a.over||a.x.due-b.x.due||Math.abs(b.left)-Math.abs(a.left)||(a.id<b.id?-1:1));}
/* 등록: rows = 대조 결과 줄. 이미 등록한 줄은 건너뜀 */
function bdReg(D,S,R,rows,v,u){if(!can(S,u,'settle'))return {err:'PERM'};if(!can(S,v.ow,'settle'))return {err:'OWN'};if(!(v.due>=D.T&&v.due<=D.T+90))return {err:'DUE'};if(v.why!=='auto'&&!BD_WHY[v.why])return {err:'WHY'};const g=grp(S,'bdc');let n=0;
  for(const r of rows){if(r.k==='ok')continue;const id=bdKey(R,r);if(g[id])continue;g[id]=Object.assign(bdSnap(R,r),{why:v.why==='auto'?bdWhy0(r):v.why,ow:v.ow,due:v.due,day:D.T,by:u,stl:[],hist:[{d:D.T,u,t:'reg',m:txt(v.memo)}]});n++;}
  return n?{ok:1,n}:{err:'NONE'};}
function bdAct(D,S,id,act,v,u){if(!can(S,u,'settle'))return {err:'PERM'};const x=get(S,'bdc')[id];if(!x)return {err:'ST'};const w=bdView(D,S,id,x,bdMap(D,S)),m=txt(v.memo),H=(t,o)=>x.hist.push(Object.assign({d:D.T,u,t,m},o||{}));
  if(act==='own'){if(w.st==='done')return {err:'ST'};if(!can(S,v.ow,'settle'))return {err:'OWN'};if(!(v.due>=D.T&&v.due<=D.T+90))return {err:'DUE'};if(!BD_WHY[v.why])return {err:'WHY'};if(v.ow===x.ow&&v.due===x.due&&v.why===x.why&&!m)return {err:'SAME'};x.ow=v.ow;if(v.due!==x.due)x.ans=null;x.due=v.due;x.why=v.why;H('own',{ow:v.ow,due:v.due});return {ok:1};}
  if(act==='ans'){if(w.st==='done')return {err:'ST'};if(!m)return {err:'MEMO'};x.ans={d:D.T,u,m};H('ans');return {ok:1};}
  if(act==='stl'){if(w.st==='done')return {err:'ST'};if(!BD_HOW[v.how])return {err:'HOW'};const a=r2(+v.amt),un=RV.MINU(x.c);if(!isFinite(a)||a<0||Math.abs(a*un-Math.round(a*un))>1e-6)return {err:'AMT'};const L=Math.abs(w.left);if(L?!(a>0&&a<=L+1e-9):a!==0)return {err:'AMT'};if(!m)return {err:'MEMO'};
    const s=w.left<0?-a:a;x.stl.push({d:D.T,u,how:v.how,amt:s,m});H('stl',{how:v.how,amt:s});return {ok:1,done:Math.abs(r2(w.left-s))<.5/un};}
  if(act==='undo'){if(!x.stl.length)return {err:'ST'};if(!m)return {err:'MEMO'};const y=x.stl.pop();H('undo',{how:y.how,amt:y.amt});return {ok:1};}
  return {err:'ST'};}

/* ── ② 회계 전송 대조 ── */
const GR_WHY={cc:'부서 코드가 회계 시스템에 등록되지 않음',per:'전기 기간이 열려 있지 않음'};
const glCx=no=>no.replace('VLGL','VLGC');
/* 가상 회신: ok = 전부 접수, part = 전표 줄이 가장 적은 부서 하나의 줄을 반려 */
function glReply(D,S,L,m,kind,u){if(!can(S,u,'acct'))return {err:'PERM'};const G=RV.ccGl(D,S,L,m),q=G.sent;if(!q||!q.no||G.st!=='sent')return {err:'ST'};const g=grp(S,'glr');if(g[q.no])return {err:'DONE'};
  let rj=[];if(kind==='part'){const by=new Map();for(const l of G.lines)if(l.cc)by.set(l.cc,(by.get(l.cc)||0)+1);const cc=[...by].sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1))[0];if(!cc)return {err:'ST'};rj=G.lines.filter(l=>l.cc===cc[0]).map(l=>({code:l.code,cc:l.cc,dr:l.dr,cr:l.cr,why:'cc'}));}
  const s=(a,k)=>a.reduce((x,y)=>x+y[k],0),rd=s(rj,'dr'),rc=s(rj,'cr');
  g[q.no]={m,day:D.T,u,st:rj.length?'part':'ok',ref:'ACK-'+q.no.slice(5),n:q.n-rj.length,dr:q.dr-rd,cr:q.cr-rc,rj};return {ok:1,st:g[q.no].st,n:rj.length,no:q.no};}
/* 월 m의 전송 이력: 지금 유효한 전송과 취소된 이전 전송. 대조 차이 = 전송 − 접수 − 반려(늘 0이어야 함) */
function glHist(S,m){const q=S.glx&&S.glx[m];if(!q)return [];const g=get(S,'glr'),R=[...(q.prev||[]).map((p,k,a)=>Object.assign({},p,{cx:glCx(p.no),nx:(a[k+1]||q).no})),{no:q.no,day:q.day,n:q.n,u:q.u,dr:q.dr,cr:q.cr}];
  return R.filter(r=>r.no).map(r=>{const a=g[r.no]||null,rn=a?a.rj.length:0,rd=a?a.rj.reduce((s,l)=>s+l.dr,0):0,rc=a?a.rj.reduce((s,l)=>s+l.cr,0):0;return Object.assign(r,{a,rn,rd,rc,ok:!a||r.dr==null?null:a.n+rn===r.n&&a.dr+rd===r.dr&&a.cr+rc===r.cr});}).reverse();}
function glStat(D,S,L,m){const G=RV.ccGl(D,S,L,m),a=G.sent&&get(S,'glr')[G.sent.no]||null,old=m<=D.M0-2&&!G.sent;return {G,a,old,st:G.st!=='sent'?(old?'na':G.st):!a?'wait':a.st==='ok'?'ok':'part'};}

/* ── ③ 업무 인수인계 ── */
const HN_WHY={leave:'휴가 · 부재',move:'담당 변경',shift:'근무 교대'},HN_ST={sent:'수령 대기',ack:'수령 완료',ret:'되돌림',wd:'회수'};
function hnReq(D,S,v,u){if(!hq(S,u))return {err:'PERM'};const to=hq(S,v.to);if(!to||v.to===u)return {err:'TO'};if(!HN_WHY[v.why])return {err:'WHY'};const memo=txt(v.memo,500),its=(v.items||[]).slice(0,40),bs=(v.bs||[]).filter(k=>{const x=get(S,'bdc')[k];return x&&x.ow===u;});
  if(!its.length&&!bs.length&&!memo)return {err:'NONE'};if(bs.length&&!can(S,v.to,'settle'))return {err:'TOP'};if(Object.values(get(S,'hnd')).some(h=>h.st==='sent'&&h.by===u&&h.to===v.to))return {err:'DUP'};
  const g=grp(S,'hnd'),o=ops(S),n=o.seq.HO=(o.seq.HO||0)+1,s=dstr(D.T),id='HO-'+s.slice(2,4)+s.slice(5,7)+'-'+String(n).padStart(3,'0');
  g[id]={n,by:u,to:v.to,why:v.why,day:D.T,memo,items:its.map(x=>({stp:txt(x.stp,20),go:txt(x.go,20),h:txt(x.h,200)})),bs,st:'sent'};return {id};}
function hnAct(D,S,id,act,note,u){const h=get(S,'hnd')[id];if(!h||h.st!=='sent')return {err:'ST'};if(!hq(S,u)||u!==(act==='wd'?h.by:h.to))return {err:'PERM'};note=txt(note,300);
  if(act==='wd'){h.st='wd';h.aday=D.T;return {ok:1};}if(act==='ret'){if(!note)return {err:'WHYT'};Object.assign(h,{st:'ret',aday:D.T,note});return {ok:1};}
  if(act!=='ack')return {err:'ST'};if(h.bs.length&&!can(S,u,'settle'))return {err:'TOP'};let n=0;const all=h.bs.length?bdMap(D,S):null;for(const k of h.bs){const x=get(S,'bdc')[k];if(!x||x.ow!==h.by||bdView(D,S,k,x,all).st==='done')continue;   /* 수령 전에 끝난 건은 담당자를 바꾸지 않음(R64-04) */
    x.ow=u;x.hist.push({d:D.T,u,t:'hnd',m:'',id,ow:u});n++;}
  Object.assign(h,{st:'ack',aday:D.T,note,moved:n});return {ok:1,n};}
const hnList=S=>{const q=get(S,'hnd');return Object.keys(q).map(id=>Object.assign({id},q[id])).sort((a,b)=>b.day-a.day||b.n-a.n);};

/* ── ④ 마감 자료 ── */
const balAt=(L,m)=>{const v=new Float64Array(ACC.length);for(const [mm,r] of L.ma)if(mm<=m)for(let k=0;k<v.length;k++)v[k]+=r[k];return v;};
/* 마감 처리 직전의 장부에서 사본을 만든다. open = 화면이 넘기는 미결 항목 [이름, 건수, 금액] */
function cpMake(D,S,L,m,u,open){const ma=L.ma.get(m)||new Float64Array(ACC.length),b=balAt(L,m),g=grp(S,'cpk'),v=Object.keys(g).filter(k=>k.split('-')[0]===String(m)).length+1,gl=RV.ccGl(D,S,L,m);
  const rec={m,v,day:D.T,u,chk:RV.closeCheck(D,S,L,m).map(x=>[x.nm,x.ok?(x.warn?2:1):0,x.txt]),ver:RV.verify(D,S,L).map(x=>[x.nm,Math.round(x.a),Math.round(x.b),x.ok?1:0]),
    tr:[],bal:[],gl:[gl.n,gl.dr,gl.cr],open:open||[]};
  ACC.forEach((a,k)=>{if(Math.round(ma[k]))rec.tr.push([a[0],Math.round(ma[k])]);if((a[2]==='자산'||a[2]==='부채')&&Math.round(b[k]))rec.bal.push([a[0],Math.round(b[k])]);});g[m+'-'+v]=rec;return rec;}
const cpList=(S,m)=>{const q=get(S,'cpk');return Object.keys(q).filter(k=>q[k].m===m).map(k=>Object.assign({id:k},q[k])).sort((a,b)=>b.v-a.v);};
/* 보관한 전표 · 잔액과 지금 장부의 차이 */
function cpDiff(L,p){const ma=L.ma.get(p.m)||new Float64Array(ACC.length),b=balAt(L,p.m),f=(rows,now,ok)=>{const M=new Map(rows),o=[];ACC.forEach((a,k)=>{if(!ok(a))return;const x=M.get(a[0])||0,y=Math.round(now[k]);if(x!==y)o.push([a[0],a[1],x,y]);});return o;};
  return {tr:f(p.tr,ma,()=>true),bal:f(p.bal,b,a=>a[2]==='자산'||a[2]==='부채')};}
RV.X26={BD_WHY,BD_HOW,bdKey,bdAmt,bdWhy0,bdSnap,bdList,bdReg,bdAct,GR_WHY,glReply,glHist,glStat,glCx,HN_WHY,HN_ST,hnReq,hnAct,hnList,cpMake,cpList,cpDiff,balAt,can,hq};
})(typeof window!=='undefined'?window:globalThis);
