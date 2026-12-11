/* SkyDesk Revenue — v0.14.1 수입관리 처리(장부에 반영되는 건별 업무)
   ① ACM(여행사 환급): 초과 입금된 BSP · 총판 회차 → 기안(정산 담당) → 결재(수입관리 팀장) → 발행 → 지급 확인
        발행일  매출채권 / ACM 미지급금,  지급 확인일  ACM 미지급금 / 현금
   ② 지불 거절(차지백) 건별 관리: 카드사가 매입 대금에서 차감한 거래 → 소명 제출 → 승소(재입금) / 패소(손실 확정 — 팀장)
        승소일  현금 / 매출채권,  패소 확정일  지불 거절 손실 / 매출채권
   ③ 타사 청구 이의 제기: 제휴 항공사의 피청구 청구서를 자사 계산액과 구간별로 대조 → 차이 건에 이의 제기 → 상대 회신(수용 / 재거절) → 종결
        정산소(ICH)는 청구서 금액대로 먼저 정산하므로, 정산일에 차이 금액을 「타사 청구 이의 미수금」으로 계상하고 회수 · 수용 때 정리한다.
        정산일  이의 미수금 / 현금,  상대 수용(회수)일  현금 / 이의 미수금,  자사 수용 · 종결일  타사 청구 조정 손실 / 이의 미수금
        (정산 전에 수용 · 종결하면 조정 손실 / 타사 정산 미지급금, 정산 전에 상대가 수용하면 전표 없음)
   ④ 만료 수입 추정 인식: 노쇼 뒤 일정 기간이 지난 미환불 쿠폰에 과거 만료율을 적용해 월말에 추정 인식하고 다음 달 1일에 환입(매월 다시 추정).
        월말  선수금 / 만료 수입 추정 인식,  익월 1일  반대 전표.  실제 만료 · 환불은 종전대로 그 날짜에 처리. 기준은 기안(회계) → 결재(팀장).
   ⑤ 예산 편성 · 결재: 부서 · 월별 판매 목표와 할인 · 무상 한도를 기안(회계 처리 권한) → 결재(본부장). 결재한 예산만 예산 대비 · 한도 판정에 쓴다.
   모든 처리는 처리일(기준일)에 계상하므로 마감한 월의 수치는 바뀌지 않는다. 가상 과거 처리분은 자료를 만들 때 정해진다. */
(function(G){
'use strict';
const RV=G.RV;const {AG,ENT,EI,PRT,ymOf,ymFirst,ymLast,hash,dstr}=RV;
const {A_CASH,A_AR,A_UN,A_OP,A_DSP,A_ACM,A_BRK,A_ICL,A_CB}=RV.AX;
const KS=['acm','cb','ich','brk','bud','badm'];
const opsS=S=>{const o=S.ops||(S.ops={});for(const k of KS)o[k]=o[k]||{};o.seq=o.seq||{};return o;};
const opsR=(S,k)=>(S.ops&&S.ops[k])||{};
const docId=(D,S,pre)=>{const o=opsS(S);o.seq[pre]=(o.seq[pre]||0)+1;const s=dstr(D.T);return {id:pre+'-'+s.slice(2,4)+s.slice(5,7)+'-'+String(o.seq[pre]).padStart(3,'0'),n:o.seq[pre]};};
const hqU=(S,u)=>{const x=u&&RV.userOf(S,u);return x&&x.unit==null&&x.st==='on'?x:null;};
const can=(S,u,mod)=>{const x=hqU(S,u);return !!x&&RV.permOf(S,x.role)[mod]>=2;};
const isApv=(S,u,mod)=>{const x=hqU(S,u);return !!x&&!!RV.APVF[x.role]&&RV.permOf(S,x.role)[mod]>=2;};
const txt=(v,n)=>String(v==null?'':v).trim().slice(0,n||200);
const listOf=(S,k)=>{const q=opsR(S,k);return Object.keys(q).map(id=>Object.assign({id},q[id])).sort((a,b)=>(b.day||0)-(a.day||0)||(b.n||0)-(a.n||0));};

/* ── ① ACM ── */
const acmEnt=e=>ENT[e].grp==='BSP'||ENT[e].id==='GSA';
const acmList=S=>listOf(S,'acm');
const acmOf=(S,bid)=>acmList(S).find(d=>d.bid===bid&&(d.st==='sub'||d.st==='iss'||d.st==='paid'))||null;
function acmReq(D,S,L,x,u){const e=[],b=L.batches.find(q=>q.id===x.bid),why=txt(x.why);if(!can(S,u,'settle'))e.push('perm');
  if(!b||!acmEnt(b.e)||b.st!=='over'||b.res)e.push('bid');else if(acmOf(S,b.id))e.push('dup');if(!why)e.push('why');if(e.length)return {err:e};
  const o=opsS(S),k=docId(D,S,'ACM');o.acm[k.id]={bid:b.id,e:b.e,amt:b.diff,why,tk:txt(x.tk,20),by:u,day:D.T,st:'sub',n:k.n};return {id:k.id};}
function acmDecide(D,S,id,u,okv,why){const r=opsR(S,'acm')[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by===u)return {err:'SELF'};if(!isApv(S,u,'settle'))return {err:'ROLE'};
  if(!okv){if(!txt(why))return {err:'WHY'};Object.assign(r,{st:'ret',aby:u,aday:D.T,awhy:txt(why)});return {ok:1};}
  if(S.match[r.bid])return {err:'BID'};Object.assign(r,{st:'iss',aby:u,aday:D.T});S.match[r.bid]={why:'acm',day:D.T,acm:id};return {ok:1};}
function acmPay(D,S,id,u){const r=opsR(S,'acm')[id];if(!r||r.st!=='iss')return {err:'ST'};if(!can(S,u,'settle'))return {err:'ROLE'};Object.assign(r,{st:'paid',pby:u,pday:D.T});return {ok:1};}
function acmCancel(D,S,id,u,why){const r=opsR(S,'acm')[id];if(!r)return {err:'ST'};
  if(r.st==='sub'){if(r.by!==u)return {err:'SELF'};Object.assign(r,{st:'wd',cby:u,cday:D.T});return {ok:1};}
  if(r.st!=='iss')return {err:'ST'};if(!isApv(S,u,'settle'))return {err:'ROLE'};if(!txt(why))return {err:'WHY'};
  Object.assign(r,{st:'can',cby:u,cday:D.T,cwhy:txt(why)});if(S.match[r.bid]&&S.match[r.bid].acm===id)delete S.match[r.bid];return {ok:1};}
const ACM_ST={sub:'결재 대기',iss:'발행(지급 대기)',paid:'지급 완료',ret:'반려',wd:'회수',can:'발행 취소'};

/* ── ② 지불 거절 ── */
const CB_RS=['본인 미사용 주장(미인지 거래)','중복 청구 주장'],CB_ST={new:'접수',rep:'소명 제출',won:'승소(재입금)',lost:'패소(손실 확정)'};
function cbCases(D,S,b){const q=opsR(S,'cb'),s=dstr(b.due),pre='CB-'+s.slice(2,4)+s.slice(5,7)+'-';
  return b.cbx.ix.map((i,j)=>{const id=pre+String(j+1).padStart(3,'0'),u=q[id]||{};return Object.assign({id,i,amt:D.pd[i],bid:b.id,nday:b.due,due:b.due+30,rs:j%2,st:'new'},u);});}
function cbAct(D,S,L,id,to,x,u){const c=L.ops&&L.ops.cb.find(q=>q.id===id);if(!c)return {err:'ST'};if(L.ops.cbLock)return {err:'LOCK'};const memo=txt(x&&x.memo),o=opsS(S),prev=o.cb[id]||{};
  if(to==='rep'){if(c.st!=='new')return {err:'ST'};if(!can(S,u,'settle'))return {err:'ROLE'};if(!memo)return {err:'WHY'};o.cb[id]={st:'rep',pday:D.T,pby:u,pmemo:memo};return {ok:1};}
  if(to==='won'){if(c.st!=='rep')return {err:'ST'};if(!can(S,u,'settle'))return {err:'ROLE'};o.cb[id]=Object.assign({},prev,{st:'won',rday:D.T,rby:u,rmemo:memo});return {ok:1};}
  if(to==='lost'){if(c.st!=='new'&&c.st!=='rep')return {err:'ST'};if(!isApv(S,u,'settle'))return {err:'ROLE'};if(!memo)return {err:'WHY'};o.cb[id]=Object.assign({},prev,{st:'lost',rday:D.T,rby:u,rmemo:memo});return {ok:1};}
  return {err:'ST'};}

/* ── ③ 타사 청구 이의 ── */
const ICH_TY={isc:'연결 운송 수수료 미차감',fare:'협정 요율 초과 청구',dup:'중복 청구'},ICH_ST={new:'차이 확인',rej:'이의 제기',den:'상대 재거절',acc:'상대 수용(회수)',wo:'수용 · 종결',skip:'이의 없이 수용'};
/* 가상 청구서의 차이 구간: 탑승 월 · 제휴 항공사마다 2건(자사 항공권의 타사 운항 구간 가운데). 청구서 수신 = 익월 5일, 정산 = 익월 25일, 이의 제기 기한 = 수신 후 60일 */
function ichLines(D,B){if(B._ichR)return B._ichR;const out=[],T=D.T;
  for(const [key,a] of B.ichL){const m=Math.floor(key/10),p=key%10,rcv=ymFirst(m+1)+4;if(rcv>T)continue;const c=[];for(let j=0;j<a.length;j+=3)if(D.ff[a[j+1]][a[j]]>0&&a[j+2]>0)c.push(j);
    c.sort((x,y)=>hash(a[x]*53+a[x+1]*7+key)-hash(a[y]*53+a[y+1]*7+key)||x-y);const ms=RV.ymStr(m).replace('-','').slice(2);
    c.slice(0,2).forEach((j,n)=>{const i=a[j],k=a[j+1],ours=a[j+2],f=D.ff[k][i],ty=n===0?'isc':hash(i+key)%2?'dup':'fare',diff=ty==='isc'?Math.round(f*PRT[p].isc):ty==='dup'?ours:Math.max(100,Math.round(f*.08/100)*100);
      if(diff>0)out.push({id:'IR-'+ms+'-'+PRT[p].id+'-'+(n+1),m,p,i,k,n,ty,ours,billed:ours+diff,diff,rcv,pay:ymFirst(m+1)+24,dl:rcv+60});});}
  out.sort((x,y)=>y.m-x.m||x.p-y.p||x.n-y.n);return B._ichR=out;}
/* 가상 과거 처리 상태: 전월 탑승분 = 차이 확인, 전전월 = 이의 제기 · 재거절 · 미처리, 3개월 전 = 회수 · 종결 */
function ichSeed(D,l){const mo=D.M0-l.m,T=D.T,c=d=>Math.min(T,d),r6=c(l.rcv+6);
  if(mo===2)return l.n===0?{st:'rej',rday:r6}:l.p===1?{st:'den',rday:r6,xday:c(l.rcv+26)}:l.p===2?{st:'new'}:{st:'rej',rday:c(l.rcv+8)};
  if(mo>=3){const nx=c(ymFirst(D.M0-1)+24);return l.n===1&&l.p===2?{st:'wo',rday:r6,xday:c(ymFirst(D.M0-1)+9),why:'청구 근거 확인 — 협정 개정분 소급 적용'}:{st:'acc',rday:r6,xday:nx};}
  return {st:'new'};}
const ichEff=(D,S,l)=>{const u=opsR(S,'ich')[l.id],s=ichSeed(D,l);return Object.assign({},l,s,u?{seed:0}:{seed:1},u||null);};
function ichAct(D,S,L,id,to,x,u){const l=L.ops&&L.ops.ich.find(q=>q.id===id);if(!l)return {err:'ST'};const T=D.T,memo=txt(x&&x.memo),o=opsS(S),h=(l.h||[]).concat([{st:to,day:T,u,memo}]),base={rday:l.rday,h};
  if(to==='rej'){if(l.st!=='new')return {err:'ST'};if(!can(S,u,'settle'))return {err:'ROLE'};if(T>l.dl)return {err:'DL'};o.ich[id]=Object.assign(base,{st:'rej',rday:T,memo});return {ok:1};}
  if(to==='acc'||to==='den'){if(l.st!=='rej')return {err:'ST'};if(!can(S,u,'settle'))return {err:'ROLE'};o.ich[id]=Object.assign(base,{st:to,xday:T,memo:l.memo,rmemo:memo});return {ok:1};}
  if(to==='wo'){if(l.st!=='rej'&&l.st!=='den')return {err:'ST'};if(!isApv(S,u,'settle'))return {err:'ROLE'};if(!memo)return {err:'WHY'};o.ich[id]=Object.assign(base,{st:'wo',xday:T,memo:l.memo,why:memo});return {ok:1};}
  if(to==='skip'){if(l.st!=='new')return {err:'ST'};if(!isApv(S,u,'settle'))return {err:'ROLE'};if(!memo)return {err:'WHY'};o.ich[id]=Object.assign(base,{st:'skip',xday:T,why:memo});return {ok:1};}
  return {err:'ST'};}

/* ── ④ 만료 수입 추정 인식 ── */
const BRK_AGE=[30,60,90,120],brkList=S=>listOf(S,'brk');
/* 월 m에 적용되는 기준: 결재를 마친 기준 가운데 적용 시작 월 ≤ m 인 가장 늦은 것(같은 월이면 나중 결재) */
function brkAt(S,m){let best=null;for(const r of brkList(S))if(r.st==='ok'&&r.from<=m&&(!best||r.from>best.from||(r.from===best.from&&r.n>best.n)))best=r;return best;}
/* 과거 만료율(%): 노쇼 뒤 age일이 지나도록 환불하지 않은 쿠폰(금액) 가운데, 그 뒤에도 환불되지 않은 비율.
   분모 = 노쇼일이 기준일 − age 이전이고 age일 안에 환불하지 않은 쿠폰, 분자에서 빼는 것 = 그 가운데 age일이 지난 뒤 환불한 쿠폰 */
function brkRate(B,age){let risk=0,late=0;const T=B._T;for(const x of B.nsL){if(x.nd>T-age)continue;const lt=x.rf>x.nd&&x.rf-x.nd>age;if(x.rf&&!lt)continue;risk+=x.cv;if(lt)late+=x.cv;}return risk>0?Math.round((1-late/risk)*1000)/10:null;}
/* 기준일(월말) ME의 추정액: 노쇼일이 ME − 경과 일수 이전이고, ME 현재 환불 · 만료되지 않은 쿠폰 × 만료율 × 반영 비율 */
function brkEst(B,ME,pol){let n=0,base=0,est=0;const by=new Map(),k=pol.rate/100*pol.pct/100;for(const x of B.nsL){if(x.nd>ME-pol.age||(x.rf&&x.rf<=ME)||x.iss+365<=ME)continue;const e=Math.round(x.cv*k);n++;base+=x.cv;est+=e;if(e)by.set(x.ag,(by.get(x.ag)||0)+e);}return {n,base,est,by};}
function brkReq(D,S,L,x,u){const e=[],on=x.on?1:0,from=+x.from,age=+x.age,pct=+x.pct,why=txt(x.why),rate=L.ops&&L.ops.brk.rates[age]!=null?L.ops.brk.rates[age]:null;if(!can(S,u,'acct'))e.push('perm');
  if(!Number.isInteger(from)||from<D.M0-1||from>D.M0+1||RV.isClosed(D,S,from))e.push('from');
  if(on){if(!BRK_AGE.includes(age))e.push('age');if(!Number.isInteger(pct)||pct<10||pct>100||pct%5)e.push('pct');if(rate==null)e.push('rate');}
  if(!why)e.push('why');const ap=brkList(S).filter(r=>r.st==='ok');if(ap.some(r=>r.from>from))e.push('ord');if(brkList(S).some(r=>r.st==='sub'))e.push('dup');
  const cur=Number.isInteger(from)?brkAt(S,from):null;if(!e.length&&((!on&&!(cur&&cur.on))||(on&&cur&&cur.on&&cur.age===age&&cur.pct===pct&&cur.from===from)))e.push('same');if(e.length)return {err:e};
  const o=opsS(S),k=docId(D,S,'BK');o.brk[k.id]=Object.assign({on,from,why,by:u,day:D.T,st:'sub',n:k.n},on?{age,pct,rate}:null);return {id:k.id};}
function brkDecide(D,S,id,u,okv,why){const r=opsR(S,'brk')[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by===u)return {err:'SELF'};if(!isApv(S,u,'acct'))return {err:'ROLE'};
  if(!okv){if(!txt(why))return {err:'WHY'};Object.assign(r,{st:'ret',aby:u,aday:D.T,awhy:txt(why)});return {ok:1};}
  if(RV.isClosed(D,S,r.from))return {err:'FROM'};Object.assign(r,{st:'ok',aby:u,aday:D.T});return {ok:1};}
function brkCancel(D,S,id,u){const r=opsR(S,'brk')[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by!==u)return {err:'SELF'};Object.assign(r,{st:'wd',cby:u,cday:D.T});return {ok:1};}

/* ── ⑤ 예산 편성 · 결재 ── */
const budList=S=>listOf(S,'bud');
/* 부서 c의 월 m 예산: 그 달만 정한 예산(scope m) > 그 달부터 계속 적용하는 예산(scope f, 적용 시작 월이 가장 늦은 것) > 없음(null) */
function budAt(S,c,m){let one=null,fr=null;for(const r of budList(S)){if(r.st!=='ok'||r.c!==c)continue;if(r.scope==='m'){if(r.m===m&&(!one||r.n>one.n))one=r;}else if(r.m<=m&&(!fr||r.m>fr.m||(r.m===fr.m&&r.n>fr.n)))fr=r;}return one||fr;}
function budReq(D,S,x,u){const e=[],c=String(x.c||''),m=+x.m,s=+x.s,d=+x.d,why=txt(x.why),scope=x.scope==='f'?'f':'m',q=RV.CCI[c]!=null?RV.CC[RV.CCI[c]]:null;if(!can(S,u,'acct'))e.push('perm');
  if(!q||q.t==='H'||q.off)e.push('c');if(!Number.isInteger(m)||m<D.M0||m>D.M0+6)e.push('m');const okN=v=>Number.isInteger(v)&&v>=0&&v<=1e13;if(!okN(s)||!okN(d))e.push('amt');if(!why)e.push('why');
  if(budList(S).some(r=>r.st==='sub'&&r.c===c))e.push('dup');
  if(!e.length){const b=RV.ccBudOf(S,c,m);if(b.s===s&&b.d===d)e.push('same');else{const o=opsS(S),k=docId(D,S,'BG');o.bud[k.id]={c,m,scope,s,d,s0:b.s,d0:b.d,why,by:u,day:D.T,st:'sub',n:k.n};return {id:k.id};}}
  return {err:e};}
function budDecide(D,S,id,u,okv,why){const r=opsR(S,'bud')[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by===u)return {err:'SELF'};const x=hqU(S,u);if(!x||x.role!=='본부장')return {err:'ROLE'};
  if(!okv){if(!txt(why))return {err:'WHY'};Object.assign(r,{st:'ret',aby:u,aday:D.T,awhy:txt(why)});return {ok:1};}
  if(r.m<D.M0)return {err:'FROM'};Object.assign(r,{st:'ok',aby:u,aday:D.T});return {ok:1};}
function budCancel(D,S,id,u){const r=opsR(S,'bud')[id];if(!r||r.st!=='sub')return {err:'ST'};if(r.by!==u)return {err:'SELF'};Object.assign(r,{st:'wd',cby:u,cday:D.T});return {ok:1};}
const DOC_ST={sub:'결재 대기',ok:'결재 완료',ret:'반려',wd:'회수'};

/* ── 장부 반영(build의 마지막 단계) ── */
function opsBuild(D,S,B,L,h){const T=D.T,pst=h.pst,O=L.ops={acm:0,acmN:0,dsp:0,cb:[],cbLock:0,cbOpen:0,ich:[],brk:null};B._T=T;
  /* ① ACM · ② 지불 거절 */
  const AQ=opsR(S,'acm');
  for(const b of L.batches){
    if(b.res&&b.res.why==='acm'){const d=AQ[b.res.acm];if(!d||(d.st!=='iss'&&d.st!=='paid')||b.st!=='over'){b.res=null;}       // 문서가 없거나 취소된 표시는 미처리로 본다
      else{b.acm=b.res.acm;pst(d.aday,A_AR,b.diff);pst(d.aday,A_ACM,-b.diff);if(d.st==='paid'){pst(d.pday,A_ACM,b.diff);pst(d.pday,A_CASH,-b.diff);}else{O.acm+=b.diff;O.acmN++;}}}
    if(b.cbx&&b.st==='short'){const cs=cbCases(D,S,b),lock=!!(b.res&&b.res.why==='pl');O.cb=cs;O.cbLock=lock?1:0;O.cbBid=b.id;b.cbR=0;let last=0,done=0;
      if(!lock){for(const c of cs){if(c.st==='won'){pst(c.rday,A_CASH,c.amt);pst(c.rday,A_AR,-c.amt);}else if(c.st==='lost'){pst(c.rday,A_CB,c.amt);pst(c.rday,A_AR,-c.amt);h.plAdd(c.rday,D.ag[c.i],A_CB,c.amt);}else{O.cbOpen+=c.amt;continue;}
          b.cbR+=c.amt;done++;if(c.rday>last)last=c.rday;}
        if(done===cs.length)b.res={why:'cb',day:last};}}}
  /* ③ 타사 청구 이의 — 조정 손실은 타사 발권 판매처(관리 부서 = 수입관리팀)에 붙인다 */
  const byK=new Map(),oal=p=>AG.findIndex(a=>a.t==='O'&&a.p===p);
  for(const l0 of ichLines(D,B)){const l=ichEff(D,S,l0),v=l.diff,paid=l.pay<=T,xd=l.xday;O.ich.push(l);l.paid=paid;const g=byK.get(l.m*10+l.p)||{inv:0,dsp:0,n:0};byK.set(l.m*10+l.p,g);g.inv+=v;g.n++;
    if(l.st==='acc'){if(paid&&!(xd<l.pay)){pst(l.pay,A_DSP,v);pst(l.pay,A_CASH,-v);pst(xd,A_CASH,v);pst(xd,A_DSP,-v);}}
    else if(l.st==='wo'||l.st==='skip'){if(paid&&!(xd<l.pay)){pst(l.pay,A_DSP,v);pst(l.pay,A_CASH,-v);pst(xd,A_ICL,v);pst(xd,A_DSP,-v);h.plAdd(xd,oal(l.p),A_ICL,v);}
      else{pst(xd,A_ICL,v);pst(xd,A_OP,-v);h.plAdd(xd,oal(l.p),A_ICL,v);if(paid){pst(l.pay,A_OP,v);pst(l.pay,A_CASH,-v);}else L.ichIn+=v;}}
    else{g.dsp+=v;if(paid){pst(l.pay,A_DSP,v);pst(l.pay,A_CASH,-v);O.dsp+=v;}}}
  for(const x of L.ich){const g=byK.get(x.m*10+x.p);x.inv=x.in+(g?g.inv:0);x.dsp=g?g.dsp:0;x.dn=g?g.n:0;}
  /* ④ 만료 수입 추정 인식: 끝난 달의 월말에 추정 인식, 익월 1일 환입 */
  const rates={},rows=[];for(const a of BRK_AGE)rates[a]=brkRate(B,a);
  for(let m=D.M0-3;m<=D.M0;m++){const pol=brkAt(S,m),ME=ymLast(m),end=ME<T,on=!!(pol&&pol.on),r={m,pol:on?pol:null,end,n:0,base:0,est:0,posted:0};
    if(on){const e=brkEst(B,end?ME:T-1,pol);r.n=e.n;r.base=e.base;r.est=e.est;
      if(end&&e.est){r.posted=1;pst(ME,A_UN,e.est);pst(ME,A_BRK,-e.est);pst(ME+1,A_UN,-e.est);pst(ME+1,A_BRK,e.est);for(const [ag,v] of e.by){h.plAdd(ME,ag,A_BRK,-v);h.plAdd(ME+1,ag,A_BRK,v);}
        L.evm.set(m+'|brk',(L.evm.get(m+'|brk')||0)+e.est);L.evm.set((m+1)+'|brk',(L.evm.get((m+1)+'|brk')||0)-e.est);}}
    rows.push(r);}
  O.brk={rates,rows};return O;}

Object.assign(RV,{opsBuild,opsS,acmList,acmOf,acmReq,acmDecide,acmPay,acmCancel,acmEnt,ACM_ST,cbAct,CB_RS,CB_ST,ichAct,ICH_TY,ICH_ST,brkList,brkAt,brkEst,brkReq,brkDecide,brkCancel,BRK_AGE,budList,budAt,budReq,budDecide,budCancel,DOC_ST});
})(typeof window!=='undefined'?window:globalThis);
