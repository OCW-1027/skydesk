/* SkyDesk Revenue — 계산: 쿠폰 상태 · 회계 처리(전표) · 장부 집계 · 입금 대조 · 타사 정산 · 판매 보고(DSR) 결재 · 자동 심사 · 월 마감 · 보고서 (v0.4)
   원칙 ① 판매 = 선수금(부채), 탑승일에 수익 인식 ② 세금 · 공항료 = 예수금 ③ 타사 운항 구간 = 타사 정산 미지급금 ④ 모든 수치는 항공권 한 장의 회계 처리를 합산 */
(function(G){
'use strict';
const RV=G.RV;const {ROUTES,OSEG,PRT,CLS,AG,ENT,EI,AP,TAX,dowOf,ymOf,ymFirst,ymLast,hash,segInfo,ops}=RV;
const ACC=[['1100','현금 및 예금','자산'],['1200','매출채권','자산'],['1230','ADM 미수금','자산'],['1250','타사 정산 미수금','자산'],['1260','타사 청구 이의 미수금','자산'],['1270','화물 매출채권','자산'],['1290','예약 잔액 미수금','자산'],
  ['2100','선수금(선수 여객 수입)','부채'],['2200','예수금(세금 · 공항료)','부채'],['2300','타사 정산 미지급금','부채'],['2310','ACM 미지급금','부채'],['2400','마일리지 이연수익','부채'],['2500','상품권 선수금','부채'],
  ['4100','여객 수입','수익'],['4110','유류할증료 수입','수익'],['4120','마일리지 이연(여객 수입 차감)','수익'],['4130','마일리지 항공권 수입','수익'],['4200','수수료 수입(변경 · 환불 · 노쇼)','수익'],['4210','부가서비스 수입','수익'],['4220','타사 구간 판매 수수료 수입','수익'],['4300','만료 항공권 수입','수익'],['4310','만료 수입 추정 인식','수익'],['4400','ADM 수입','수익'],['4500','화물 운임 수입','수익'],['4510','화물 할증료 수입(유류 · 보안)','수익'],
  ['5100','판매 수수료','비용'],['5110','카드 · 결제 수수료','비용'],['5120','연결 운송 수수료','비용'],['5121','타사 청구 조정 손실','비용'],['5130','지불 거절 손실','비용'],['5140','화물 판매 수수료','비용'],['5900','외환 차손익','비용'],['5910','정산 차액 손익','비용']];
const AI={};ACC.forEach((a,i)=>AI[a[0]]=i);const nA=ACC.length;
const A_CASH=AI[1100],A_AR=AI[1200],A_ADM=AI[1230],A_OR=AI[1250],A_BAL=AI[1290],A_UN=AI[2100],A_TAX=AI[2200],A_OP=AI[2300],A_FARE=AI[4100],A_YQ=AI[4110],A_FEE=AI[4200],A_ANC=AI[4210],A_OC=AI[4220],A_EXP=AI[4300],A_ADMR=AI[4400],
  A_COM=AI[5100],A_CARD=AI[5110],A_ISC=AI[5120],A_FX=AI[5900],A_DIFF=AI[5910],A_DSP=AI[1260],A_ACM=AI[2310],A_BRK=AI[4310],A_ICL=AI[5121],A_CB=AI[5130],
  A_CGR=AI[1270],A_MLL=AI[2400],A_GVL=AI[2500],A_MLD=AI[4120],A_MLR=AI[4130],A_CGF=AI[4500],A_CGS=AI[4510],A_CGC=AI[5140];      // v0.15.0 — 화물 · 마일리지 · 상품권
RV.ACC=ACC;RV.AI=AI;RV.AX={A_CASH,A_AR,A_UN,A_OP,A_DSP,A_ACM,A_BRK,A_ICL,A_CB,A_DIFF,A_CGR,A_MLL,A_GVL,A_MLD,A_MLR,A_CGF,A_CGS,A_CGC,A_FARE,A_FEE,A_EXP};
/* 본사 사용자 · 역할별 기본 권한 · 결재 역할(v0.9.2: 화면 · 엔진이 같은 표를 씀) */
RV.HQU0=[['u1','한서윤','수입관리팀','팀장','팀장'],['u2','김도현','수입관리팀','심사 담당','심사'],['u3','이하늘','수입관리팀','정산 담당','정산'],['u4','박지우','재무회계팀','회계 담당','회계'],['u5','정유나','수입관리팀','자료 관리 담당','수신'],['u6','최민재','영업기획팀','기획 담당','조회'],
  ['u7','서준호','경영지원팀','시스템 관리자','시스템 관리자'],['u8','윤가은','수입관리팀','정산 담당','정산','lock'],['u9','강태윤','영업기획팀','운임 담당','영업'],['u10','민세영','영업기획팀','팀장','영업 팀장'],['u11','오태경','영업본부','본부장','본부장']];
RV.MODK=['home','in','dsr','sale','flown','audit','settle','acct','rep','rules','adm','sys','fare'];
RV.DEFP={'팀장':'1221122211111','심사':'1121121111011','정산':'1121112111011','회계':'1111111211011','수신':'1211111111011','조회':'1111111111011','시스템 관리자':'0000000001210','영업':'1001110011012','영업 팀장':'1001110011012','본부장':'1001110011012'};
RV.APVF={'팀장':1};
RV.newCfg=()=>({us:{},add:[],seq:0,perm:{},roles:[],menu:{off:{},nm:{},mord:null,iord:{}},sodx:{},cc:{add:[],nm:{},off:{},ag:{},up:{},bud:{},bud0:null},alog:[],acc:[],dsrDg:{on:0,lim:3000000}});
RV.newState=()=>({lift:{},rel:{},adm:{},match:{},closed:{},reopen:{},dsr:{},dsrq:{},auth:{rec:{},req:{},seq:0},fix:{req:{},seq:0},bspx:{},glx:{},dl:{},mst:{req:{},seq:0},me:'u1',log:[],v:0,cfg:RV.newCfg()});

/* 쿠폰 상태: O 사용 전 · F 탑승 · R 환불 · N 노쇼(미사용) · X 유효기간 만료 · W 탑승 확인 대기 */
const halfOf=(D,i)=>D.ow[i]?D.nc[i]:D.nc[i]>>1;
function liftMiss(D,S,sg,day){for(const m of D.liftMiss)if(!S.lift[m.id]&&m.day===day&&m.sg===sg)return m;return null;}
function cst(D,S,i,k){
  const nc=D.nc[i];if(k>=nc)return '';const h=D.ow[i]?nc:nc>>1,T=D.T;
  if(D.rf[i]&&(D.rfs[i]===1||k>=h))return 'R';
  const ns=D.ns[i];
  if(ns&&(ns===1||k>=h)){const k0=ns===1?0:h,nd=D.dd[k0][i];if(nd<T){if(!D.old[i]&&liftMiss(D,S,D.sg[k0][i],nd))return 'W';return D.iss[i]+365<=T?'X':'N';}return 'O';}
  const day=D.dd[k][i];if(day<T){const sg=D.sg[k][i];return sg<100&&liftMiss(D,S,sg,day)?'W':'F';}
  return 'O';
}
RV.waitOf=(D,S,i,k)=>{const h=halfOf(D,i),ns=D.ns[i];if(ns&&(ns===1||k>=h)){const k0=ns===1?0:h;return liftMiss(D,S,D.sg[k0][i],D.dd[k0][i]);}return liftMiss(D,S,D.sg[k][i],D.dd[k][i]);};
const STN={O:'사용 전',F:'탑승',R:'환불',N:'노쇼(미사용)',X:'유효기간 만료',W:'탑승 확인 대기'};
const held=(D,S,i)=>D.hold[i]&&!S.rel['H'+D.hold[i]];
Object.assign(RV,{cst,STN,held,halfOf});
const cval=(D,i,k)=>D.ff[k][i]+D.qq[k][i]+D.aa[k][i];
const dtot=(D,i)=>{let s=0;for(let k=0;k<D.nc[i];k++)s+=D.ff[k][i]+D.qq[k][i]+D.aa[k][i]+D.tt[k][i];return s;};
RV.cval=cval;RV.dtot=dtot;

/* 정산 회차: 정산처 × 주기 */
function batchOf(e,day){const E=ENT[e];if(E.cyc==='D')return {key:day,end:day};
  if(E.cyc==='W'){const s=day-((dowOf(day)+6)%7);return {key:s,end:s+6};}
  const m=ymOf(day),f=ymFirst(m),dom=day-f+1,p=dom<=7?0:dom<=15?1:dom<=23?2:3;return {key:m*4+p,end:[f+6,f+14,f+22,ymLast(m)][p]};}
/* v0.15.0 — 현금 입금 기한 = 판매 부서가 있는 나라의 다음 은행 영업일(주말 · 그 나라 공휴일 제외). 본사 영업일(lastBiz · prevBiz)은 한국 달력 */
const isBiz=(cc,d)=>RV.holBiz?RV.holBiz(cc,d):dowOf(d)!==0&&dowOf(d)!==6;
/* v0.18.0 — 정산 회차(BSP · ARC · 카드 · 간편결제 · 해외 카드 · 제휴 판매사 · 총판)의 입금 예정일 = 회차 마감일 + 정해진 일수, 그날이 본사(한국) 은행 휴무일(주말 · 한국 공휴일)이면 다음 영업일.
   자사 계좌 입금을 확인하는 날이므로 본사 달력을 쓴다. 타사 정산(ICH 25일)과 상품권(입금 없음)은 대상이 아니다 */
function dueOf(e,end,ag){let d=end+ENT[e].due;const id=ENT[e].id;if(id==='GV'||id==='ICH')return d;const cc=id==='CASH'?(ag!=null&&AG[ag].pos||'KR'):'KR';while(!isBiz(cc,d))d++;return d;}
RV.dueOf=dueOf;
const E_CASH=EI.CASH,E_GV=EI.GV,cashDue=(d,ag)=>dueOf(E_CASH,d,ag),MINU=c=>c===0||c===1?1:100;     // 현금 입금 기한 = 익영업일 · 통화 최소 단위(원 · 엔 = 1, 그 외 1/100)
const lastBiz=d=>{while(!isBiz('KR',d))d--;return d;},prevBiz=d=>lastBiz(d-1);

/* 항공권 한 장의 회계 처리 — cb(일자, 계정, 금액(+차변 / −대변), 사건, 쿠폰, 제휴 항공사) */
function post(D,S,i,cb){
  if(held(D,S,i))return;
  const nc=D.nc[i],iss=D.iss[i];
  if(D.it[i]===3){ // 타사 발권: 탑승일에 자사 구간 몫을 발권 항공사에 청구
    const p=D.oal[i],isc=PRT[p].isc;
    for(let k=0;k<nc;k++)if(cst(D,S,i,k)==='F'){const d=D.dd[k][i],f=D.ff[k][i],q=D.qq[k][i],t=D.tt[k][i],c=Math.round(f*isc);
      cb(d,A_OR,f+q+t-c,'ob',k,p);if(c)cb(d,A_ISC,c,'ob',k,p);cb(d,A_FARE,-f,'ob',k,p);if(q)cb(d,A_YQ,-q,'ob',k,p);if(t)cb(d,A_TAX,-t,'ob',k,p);}
    return;}
  let v=0,tx=0,fa=0;for(let k=0;k<nc;k++){v+=cval(D,i,k);tx+=D.tt[k][i];fa+=D.ff[k][i];}
  const cm=D.cm[i],pd=D.pd[i],tot=v+tx,AR=D.ent[i]===E_GV?A_GVL:A_AR;      // 결제 계정: 전자 상품권 결제분은 매출채권 대신 상품권 선수금(v0.15.0 · R30-01 — 상세 · 집계 공통)
  cb(iss,AR,pd-cm,'iss',-1,0);if(cm)cb(iss,A_COM,cm,'iss',-1,0);if(tot!==pd)cb(iss,A_BAL,tot-pd,'iss',-1,0);cb(iss,A_UN,-v,'iss',-1,0);if(tx)cb(iss,A_TAX,-tx,'iss',-1,0);
  if(D.cg[i]&&(D.cgf[i]||D.adc[i])){   // 변경 수납분 = 변경 수수료 + 운임 차액(v0.15.0): 변경일에 선수금으로 계상하고, 변경한 구간의 운송(또는 환불 · 만료) 시점에 정리 — IFRS 15(변경은 운송과 구분되는 별도 수행 의무가 아님)
    const g=D.cgf[i],ad=D.adc[i],kc=D.cgk[i]===1?0:halfOf(D,i),s=cst(D,S,i,kc);
    cb(D.cg[i],AR,g+ad,'chg',-1,0);cb(D.cg[i],A_UN,-(g+ad),'chg',-1,0);
    const r0=s==='F'?D.dd[kc][i]:s==='R'?D.rf[i]:s==='X'?iss+365:0,rd=r0?Math.max(r0,D.cg[i]):0,re=s==='F'?(D.sg[kc][i]<100?'fl':'ofl'):s==='R'?'rf':'exp';
    if(rd){if(g){cb(rd,A_UN,g,re,kc,0);cb(rd,A_FEE,-g,re,kc,0);}
      if(ad){cb(rd,A_UN,ad,re,kc,0);cb(rd,s==='F'?A_FARE:s==='R'?AR:A_EXP,-ad,re,kc,0);}}}      // 운임 차액: 탑승 = 여객 수입 · 환불 = 돌려줌(환불액에 포함) · 만료 = 만료 항공권 수입
  if(D.rf[i]){const k0=D.rfs[i]===1?0:halfOf(D,i),rf=D.rf[i];let V=0,Tx=0,fr=0;for(let k=k0;k<nc;k++){V+=cval(D,i,k);Tx+=D.tt[k][i];fr+=D.ff[k][i];}
    const P=D.rfp[i]+D.nsp[i],cr=cm&&fa?Math.round(cm*fr/fa):0;
    cb(rf,A_UN,V,'rf',-1,0);if(Tx)cb(rf,A_TAX,Tx,'rf',-1,0);if(P)cb(rf,A_FEE,-P,'rf',-1,0);cb(rf,AR,-(V+Tx-P-cr),'rf',-1,0);if(cr)cb(rf,A_COM,-cr,'rf',-1,0);}
  for(let k=0;k<nc;k++){const st=cst(D,S,i,k);
    if(st==='F'){const d=D.dd[k][i],f=D.ff[k][i],q=D.qq[k][i],a=D.aa[k][i],sg=D.sg[k][i];
      if(sg<100){cb(d,A_UN,f+q+a,'fl',k,0);if(f)cb(d,A_FARE,-f,'fl',k,0);if(q)cb(d,A_YQ,-q,'fl',k,0);if(a)cb(d,A_ANC,-a,'fl',k,0);}
      else{const p=OSEG[(sg-100)>>1].p,c=Math.round(f*PRT[p].isc),t=D.tt[k][i];     // 타사 운항 구간: 선수금 → 타사 정산 미지급금 + 판매 수수료 수입
        cb(d,A_UN,f+q+a,'ofl',k,p);cb(d,A_OP,-(f+q+a-c+t),'ofl',k,p);if(c)cb(d,A_OC,-c,'ofl',k,p);if(t)cb(d,A_TAX,t,'ofl',k,p);}}
    else if(st==='X'){const vv=cval(D,i,k);cb(iss+365,A_UN,vv,'exp',k,0);cb(iss+365,A_EXP,-vv,'exp',k,0);}}
}
RV.post=post;
/* 환불액에 더해 돌려주는 운임 차액: 변경한 구간이 환불된 경우(v0.15.0) */
const adcRf=(D,S,i)=>D.adc[i]&&D.rf[i]&&(D.rfs[i]===1||D.cgk[i]!==1)?D.adc[i]:0;RV.adcRf=adcRf;

/* 장부 집계 ①: 항공권 전체 훑기(무거움) — 탑승 자료 수신 · 보류 해제 때만 다시 계산 */
function buildBase(D,S){
  const T=D.T,F0=D.F0,B={ma:new Map(),bal:new Float64Array(nA),bm:new Map(),rev:new Map(),sale:new Map(),salePos:new Map(),saleSm:new Map(),taxFl:new Map(),un:new Map(),cnt:{O:0,F:0,R:0,N:0,X:0,W:0},
    cons:{sold:0,cg:0,flown:0,oal:0,rf:0,exp:0},unBal:0,cgOpen:0,taxOpen:0,taxFlown:0,taxExp:0,heldN:0,heldAmt:0,wAmt:0,nsAmt:0,expSoon:0,evm:new Map(),dayRev:new Float64Array(T-F0+1),ichO:new Map(),ichI:new Map(),dsrSys:new Map(),ichL:new Map(),nsL:[],gvM:new Map(),gvU:0,gvN:0,mlD:new Float64Array(T-F0+1),mlN:new Int32Array(T-F0+1),mlBr:{}};
  const mrow=m=>{let r=B.ma.get(m);if(!r){r=new Float64Array(nA);B.ma.set(m,r);}return r;};
  const madd=(M,k,v)=>M.set(k,(M.get(k)||0)+v);
  const EVK={iss:'sold',chg:'cg',fl:'flown',ofl:'oal',rf:'rf',exp:'exp'};
  let ce=0,cag=0,ci=0;const PL0=AI[4100],NAG=AG.length,plm0=ymOf(T)-47,pl=new Float64Array(64*NAG*nA);B.pl=pl;B.plm0=plm0;
  /* v0.14.1 — 일 단위 손익(최근 3개월 1일 ~ 기준일): 관리 부서를 월 중간에 바꾼 판매처의 부서 손익을 날짜로 나눌 때 쓴다 */
  const NP=nA-PL0,pld0=ymFirst(ymOf(T)-3),pldN=T-pld0+1,pld=new Float64Array(pldN*NAG*NP);B.pld=pld;B.pld0=pld0;B.pldN=pldN;
  const cbDay=ymFirst(D.M0-1)+11,E_CARD=EI.CARD,cbc=[];      // 손익 계정(4100 이후)은 월 · 판매처별로도 모은다 — 부서별 전표 · 부서 손익용
  const cb=(day,acc,amt,ev,k,p)=>{const m=ymOf(day);if(acc===A_GVL){madd(B.gvM,m,amt);B.gvU+=amt;if(ev==='iss')B.gvN++;}      // v0.15.0 — 전자 상품권 결제분(post가 상품권 선수금으로 전표): 결제 · 환불 복원 집계
    mrow(m)[acc]+=amt;B.bal[acc]+=amt;if(acc>=PL0){const mi=m-plm0;if(mi>=0&&mi<64)pl[(mi*NAG+cag)*nA+acc]+=amt;const di=day-pld0;if(di>=0&&di<pldN)pld[(di*NAG+cag)*NP+acc-PL0]+=amt;}
    if(acc===A_AR){const b=batchOf(ce,day),cash=ce===E_CASH,id=cash?'CASH:'+day+':'+cag:ENT[ce].id+':'+b.key;      // 본사 · 지점 수납분은 부서 · 영업일 단위(DSR 1건 = 정산 1회차)
      let x=B.bm.get(id);if(!x){x={id,e:ce,key:b.key,end:b.end,due:dueOf(ce,b.end,cag),amt:0,n:0};if(cash)x.ag=cag;else x.by={};B.bm.set(id,x);}x.amt+=amt;x.n++;if(!cash)x.by[cag]=(x.by[cag]||0)+amt;}      // 정산 회차 안의 판매처별 청구액 — 카드 · 결제 수수료와 외환 차손익을 판매처(부서)로 나눌 때 쓴다
    else if(acc===A_UN){const s=ev==='iss'||ev==='chg'?-amt:amt;B.cons[EVK[ev]]+=s;madd(B.evm,m+'|'+ev,s);}
    else if(acc===A_OR)madd(B.ichO,m*10+p,amt);
    else if(acc===A_OP){madd(B.ichI,m*10+p,-amt);if(m>=D.M0-3&&m<D.M0){let a=B.ichL.get(m*10+p);if(!a){a=[];B.ichL.set(m*10+p,a);}a.push(ci,k,-amt);}}};
  for(let i=0;i<D.n;i++){
    if(held(D,S,i)){B.heldN++;B.heldAmt+=D.pd[i];continue;}
    ce=D.ent[i];cag=D.ag[i];ci=i;post(D,S,i,cb);
    if(ce===E_CARD&&D.iss[i]===cbDay&&!D.rf[i]&&D.it[i]!==3&&D.pd[i]>0)cbc.push(i);
    const nc=D.nc[i],it=D.it[i],iss=D.iss[i],ag=D.ag[i],cgI=it!==3&&D.cg[i]?D.cgf[i]+D.adc[i]:0,adI=cgI?D.adc[i]:0,mem=it!==3&&!D.old[i]&&D.ci[i]!==9&&D.pt[i]!==2&&!!RV.mlMem&&RV.mlMem(D.pk[i]),kcI=cgI?(D.cgk[i]===1?0:halfOf(D,i)):-1;let v=0,tx=0;
    for(let k=0;k<nc;k++){const st=cst(D,S,i,k),day=D.dd[k][i],f=D.ff[k][i],q=D.qq[k][i],a=D.aa[k][i],t=D.tt[k][i],cv=f+q+a,sg=D.sg[k][i];
      v+=cv;tx+=t;
      if(it===3){if(st==='F'){const fm=ymOf(day),rk=fm*100+sg;let r=B.rev.get(rk);if(!r){r={f:0,q:0,a:0,pax:0,tr:0,op:0};B.rev.set(rk,r);}r.f+=f;r.q+=q;r.pax++;r.op++;madd(B.taxFl,fm,t);B.taxFlown+=t;if(day>=F0)B.dayRev[day-F0]+=f+q;}continue;}
      B.cnt[st]++;
      if(st==='O'||st==='N'||st==='W'){const cg=k===kcI?cgI:0;B.unBal+=cv+cg;B.cgOpen+=cg;B.taxOpen+=t;madd(B.un,(st==='O'?ymOf(day):-1)+'|'+st,cv+cg);if(st==='W')B.wAmt+=cv;if(st==='N'){B.nsAmt+=cv;if(iss+365-T<=60)B.expSoon+=cv;}}
      else if(st==='F'){if(sg<100){const fm=ymOf(day),rk=fm*100+sg,ad=k===kcI?adI:0;let r=B.rev.get(rk);if(!r){r={f:0,q:0,a:0,pax:0,tr:0,op:0};B.rev.set(rk,r);}r.f+=f+ad;r.q+=q;r.a+=a;r.pax++;if(it===1)r.tr++;      // 운임 차액은 변경된 구간의 여객 수입에 더한다(v0.15.0)
          madd(B.taxFl,fm,t);B.taxFlown+=t;if(day>=F0){B.dayRev[day-F0]+=cv+ad;
            if(mem&&f>0){const br=CLS[D.ci[i]].br,mi=Math.round(ROUTES[sg>>1].km*RV.MLG.earn[br]);if(mi){B.mlD[day-F0]+=mi;B.mlN[day-F0]++;const o=B.mlBr[fm]||(B.mlBr[fm]={});o[br]=(o[br]||0)+mi;}}}}}      // 마일리지 적립(회원 · 유상 탑승)
      else if(st==='X')B.taxExp+=t;}
    if(it===3)continue;
    if(D.ns[i]){const k0=D.ns[i]===1?0:halfOf(D,i),nd=D.dd[k0][i];if(nd<T){let cvs=0;for(let k=k0;k<nc;k++)cvs+=cval(D,i,k);B.nsL.push({i,ag,nd,iss,rf:D.rf[i]||0,cv:cvs});}}   // 노쇼 항공권(v0.14.1 만료 수입 추정)
    const im=ymOf(iss),sk=im*1000+ag;let s=B.sale.get(sk);if(!s){s={amt:0,tax:0,n:0,cm:0,rf:0};B.sale.set(sk,s);}s.amt+=v;s.tax+=tx;s.n++;s.cm+=D.cm[i];if(D.rf[i])s.rf++;
    const pk=im*100+D.pos[i];let ps=B.salePos.get(pk);if(!ps){ps={n:0,amt:0,dir:0};B.salePos.set(pk,ps);}ps.n++;ps.amt+=v;if(AG[ag].t==='D')ps.dir+=v;
    const mk=im*10+D.sm[i];let ms=B.saleSm.get(mk);if(!ms){ms={n:0,amt:0};B.saleSm.set(mk,ms);}ms.n++;ms.amt+=v;
    if(AG[ag].br){   // 판매 부서(DSR): 발권 · 변경 · 환불을 결제 수단별로 집계 — 부서 통화 금액은 발권 월 적용 환율로 환산
      const fop=D.ent[i]===E_CASH?0:1,c=AG[ag].cur||0,fx=c?RV.fxOf(c,im):1,mn=MINU(c);
      const put=(day,t,krw)=>{const key=ag+'|'+day;let x=B.dsrSys.get(key);if(!x){x={n:[0,0,0],K:[0,0,0,0,0,0],L:[0,0,0,0,0,0],ln:[]};B.dsrSys.set(key,x);}
        const l=c?Math.round(krw/fx*mn):krw;x.n[t]++;x.K[t*2+fop]+=krw;x.L[t*2+fop]+=l;x.ln.push([i,t,fop,krw,l]);};
      put(iss,0,D.pd[i]-D.cm[i]);if(D.cg[i])put(D.cg[i],1,D.cgf[i]+D.adc[i]);
      if(D.rf[i]){const k0=D.rfs[i]===1?0:halfOf(D,i);let V=adcRf(D,S,i);for(let k=k0;k<nc;k++)V+=cval(D,i,k)+D.tt[k][i];put(D.rf[i],2,V-D.rfp[i]-D.nsp[i]);}}
  }
  // 판매 보고 가상 상황: 직전 영업일 입금분 가운데 현금 부족 · 입금액 오기 · 증빙 미첨부 · 기한 경과 미제출, 그 전 영업일 입금분 가운데 반려 1건
  const LB=lastBiz(T),P1=prevBiz(LB),P2=prevBiz(P1),used=new Set(),X={};
  const cand=(due,f)=>{let best=null,bv=0;for(const [key,x] of B.dsrSys){const q=key.split('|'),ag=+q[0],d=+q[1];if(d>=T||cashDue(d,ag)!==due||used.has(ag))continue;const v=f(x);if(v>bv){bv=v;best=key;}}if(best)used.add(+best.split('|')[0]);return best;};
  const cashOf=x=>x.L[0]+x.L[2]-x.L[4];
  X.short=cand(P1,cashOf);X.typo=cand(P1,cashOf);X.noatt=cand(P1,cashOf);X.late=cand(P1,cashOf);X.ret=cand(P2,cashOf);
  B.dsrX=X;B.dsrCal={LB,P1,P2};
  /* v0.14.1 — 지불 거절(차지백) 가상 사례: 전월 12일 국내 카드 매입분의 항공권 2건 */
  if(cbc.length>=2){cbc.sort((a,b)=>hash(a*41+5)-hash(b*41+5)||a-b);const ix=cbc.slice(0,2);B.cbx={day:cbDay,ix,amt:ix.reduce((s,i)=>s+D.pd[i],0)};}
  return B;
}
/* 장부 집계 ②: 세금 납부 · 정산 입금 · 타사 정산(가벼움) — 처리할 때마다 다시 계산 */
/* 회차 손익의 판매처 배분: 청구액 비례 원 단위 반올림, 나머지는 부호를 포함한 청구액이 가장 큰 판매처(v0.8.4 — 이전에는 절댓값 최대) */
function plSplit(amt,by){const ks=Object.keys(by).filter(k=>by[k]);let tot=0;for(const k of ks)tot+=by[k];if(!ks.length||!tot)return null;
  let big=ks[0];for(const k of ks)if(by[k]>by[big])big=k;const r={};let rest=amt;for(const k of ks){if(k===big)continue;r[k]=Math.round(amt*by[k]/tot);rest-=r[k];}r[big]=rest;return r;}
RV.plSplit=plSplit;
function build(D,S){
  if(RV.holUse)RV.holUse(S);const key=JSON.stringify([S.lift,S.rel,RV.holSig?RV.holSig(S):'']);if(!D._base||D._bkey!==key){D._base=buildBase(D,S);D._bkey=key;}
  const B=D._base,T=D.T,L=Object.assign({},B);L.ma=new Map();for(const [m,r] of B.ma)L.ma.set(m,r.slice());L.bal=B.bal.slice();L.evm=new Map(B.evm);
  const mrow=m=>{let r=L.ma.get(m);if(!r){r=new Float64Array(nA);L.ma.set(m,r);}return r;};
  const pst=(day,acc,amt)=>{mrow(ymOf(day))[acc]+=amt;L.bal[acc]+=amt;};
  /* 정산 회차 단위로 생기는 손익(카드 · 결제 수수료, 외환 차손익)을 그 회차의 판매처별 청구액에 비례해 판매처에 붙인다(원 단위, 나머지는 부호를 포함한 청구액이 가장 큰 판매처) */
  const NAG=RV.AG.length,plx=L.pl=B.pl.slice(),pdx=L.pld=B.pld.slice(),PL0=AI[4100],NP=nA-PL0,
    plAdd=(day,ag,acc,amt)=>{const mi=ymOf(day)-B.plm0;if(mi>=0&&mi<64)plx[(mi*NAG+ag)*nA+acc]+=amt;const di=day-B.pld0;if(di>=0&&di<B.pldN)pdx[(di*NAG+ag)*NP+acc-PL0]+=amt;},
    split=(day,acc,amt,b)=>{const mi=ymOf(day)-B.plm0;if(!amt||!b.by||mi<0||mi>=64)return;const r=plSplit(amt,b.by);if(r)for(const k in r)plAdd(day,+k,acc,r[k]);};
  // 세금 · 공항료 납부: 탑승 월의 다음 달 20일
  L.taxPaid=0;L.remit=[];
  for(const [m,amt] of B.taxFl){const d=ymFirst(m+1)+19,paid=d<=T;L.remit.push({m,amt,day:d,paid});if(paid){pst(d,A_TAX,amt);pst(d,A_CASH,-amt);L.taxPaid+=amt;}}
  L.remit.sort((a,b)=>a.m-b.m);
  // 타사 정산(ICH): 탑승 월의 다음 달 25일에 미수금과 미지급금을 상계해 순액 정산
  L.ich=[];L.ichOut=0;L.ichIn=0;const ks=new Set([...B.ichO.keys(),...B.ichI.keys()]);
  for(const k of ks){const m=Math.floor(k/10),p=k%10,out=B.ichO.get(k)||0,inn=B.ichI.get(k)||0,d=ymFirst(m+1)+24,paid=d<=T;L.ich.push({m,p,out,in:inn,net:out-inn,day:d,paid});
    if(paid){pst(d,A_OR,-out);pst(d,A_OP,inn);pst(d,A_CASH,out-inn);}else{L.ichOut+=out;L.ichIn+=inn;}}
  L.ich.sort((a,b)=>b.m-a.m||a.p-b.p);
  // 정산 입금(가상 은행 자료)과 입금 대조
  const bl=[...B.bm.values()].map(b=>Object.assign({},b)).sort((a,b)=>a.e-b.e||a.end-b.end);
  const pickLast=(e,nth)=>{const x=bl.filter(b=>b.e===e&&b.due<=T&&b.amt>0);return x[x.length-1-nth];};
  const late=pickLast(EI.GSA,0),over=pickLast(EI.API,1),short=bl.find(b=>b.e===EI.CARD&&b.end===ymFirst(D.M0-1)+11);
  const vsd=RV.bspSeed?RV.bspSeed(D):null,over2=vsd?bl.find(b=>b.id===vsd.ent+':'+vsd.key&&b.due<=T):null;      // v0.14.1 — 자사 무효 항공권을 BSP가 발권으로 보고해 초과 입금된 회차(ACM 대상)
  const dc=new Map();L.dsr=(ag,d)=>{const k=ag+'|'+d;let o=dc.get(k);if(!o){o=dsrDoc(D,S,B,ag,d);dc.set(k,o);}return o;};
  for(const b of bl){const E=ENT[b.e];b.fee=E.fee?Math.round(b.amt*E.fee):0;b.exp=b.amt-b.fee;b.dep=null;b.diff=0;b.res=S.match[b.id]||null;
    if(b.e===E_CASH){const o=L.dsr(b.ag,b.end);b.doc=o.st;      // 본사 · 지점 수납분: 수입관리 담당자가 DSR을 승인해야 입금 확정
      if(o.st!=='ok'){if(b.due>T)b.st='wait';else{b.st='late';b.dep=0;b.diff=-b.exp;}continue;}
      const dep=o.depK,day=Math.min(T,o.rep.cash>0?o.rep.depDay:b.due);b.dep=dep;b.diff=dep-b.exp;b.st=b.diff===0?'ok':b.diff<0?'short':'over';
      pst(day,A_CASH,dep);pst(day,A_AR,-dep);if(b.diff&&b.res&&b.res.why==='pl'){pst(T,A_DIFF,-b.diff);pst(T,A_AR,b.diff);}
      continue;}
    if(b.due>T){b.st='wait';continue;}
    if(b===late){b.st='late';b.dep=0;b.diff=-b.exp;continue;}
    let dep=b.exp;if(E.fx)dep=Math.round(b.exp*(1+((hash(b.key*3+b.e)%121)-60)/10000));
    if(b===short){dep-=B.cbx?B.cbx.amt:184000;if(B.cbx)b.cbx=B.cbx;}if(b===over)dep+=62000;if(b===over2){dep+=vsd.net;b.vs=vsd;}
    b.dep=dep;b.diff=dep-b.exp;b.st=b.diff===0?'ok':E.fx&&Math.abs(b.diff)<=Math.abs(b.exp)*.01+1?'fx':b.diff<0?'short':'over';
    pst(b.due,A_CASH,dep);if(b.fee){pst(b.due,A_CARD,b.fee);split(b.due,A_CARD,b.fee,b);}
    if(b.st==='fx'){pst(b.due,A_FX,-b.diff);split(b.due,A_FX,-b.diff,b);pst(b.due,A_AR,-b.amt);}
    else{pst(b.due,A_AR,-(dep+b.fee));if(b.diff&&b.res&&b.res.why==='pl'){pst(T,A_DIFF,-b.diff);pst(T,A_AR,b.diff);}}
  }
  L.batches=bl;
  if(RV.opsBuild)RV.opsBuild(D,S,B,L,{pst,plAdd});      // v0.14.1 — ACM · 지불 거절 · 타사 청구 이의 · 만료 수입 추정
  if(RV.x15Build)RV.x15Build(D,S,B,L,{pst,plAdd});      // v0.15.0 — 화물 · 마일리지 · 상품권
  return L;
}
RV.build=build;
/* 회차의 매출채권 잔액. 차액을 손익 처리(pl)했거나 ACM을 발행(acm)한 회차는 0, 지불 거절을 건별로 종결한 금액(cbR)은 차감(v0.14.1) */
const arOf=b=>b.st==='wait'||b.st==='late'?b.amt:(b.st==='short'||b.st==='over')?(b.res&&(b.res.why==='pl'||b.res.why==='acm')?0:-b.diff-(b.cbR||0)):0;
RV.arOf=arOf;

/* ── 판매 보고(DSR): 판매 부서 작성 · 증빙 첨부 → 부서장 결재 → 수입관리 검증 · 승인 ──
   상태: nil 실적 없음 · none 미작성 · draft 작성 중 · sub 결재 대기 · rcv 검증 대기 · ret 반려 · ok 승인
   판매 부서는 현금(계좌이체 포함)만 입력한다 — 카드 결제분은 카드 승인 자료에서 자동 반영(입력 · 증빙 없음)
   금액(rep): 부서 통화 최소 단위 — cash 현금 실사액 · dep 입금액 · depDay 입금일 */
const ZS={n:[0,0,0],K:[0,0,0,0,0,0],L:[0,0,0,0,0,0],ln:[]};
const SHORTL=[12000,1300,6000,30000,900,1200,1300,800],TYPOL=[90000,9000,45000,270000,9000,9000,9000,9000];      // 가상 현금 부족액 · 입금액 오기 차액(통화별 최소 단위)
const netL=(x,f)=>x.L[f]+x.L[2+f]-x.L[4+f],netK=(x,f)=>x.K[f]+x.K[2+f]-x.K[4+f];
const hmOf=(h,a,b)=>{const m=a*60+(h>>>0)%((b-a)*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
/* 수납 계좌(v0.14.0, 가상): 판매 부서마다 주 계좌 1개, 일부 지점은 보조 계좌(같은 통화) 또는 외화(USD) 계좌가 하나 더 있다.
   외화 계좌는 현지 통화 현금을 은행이 USD로 환전해 입금 — 보고 · 대조 · 장부는 현지 통화 금액(입금 원금)으로 하고, 은행 환전 금액 · 환율은 참고로 표시 */
const ACX={'BR-NRT':{t:'sub',r:40},'BR-PVG':{t:'usd',r:30},'BR-BKK':{t:'usd',r:25}};
function dsrAccts(ag){const a=AG[ag],c=a.cur||0,x=ACX[a.id],o=[{no:'VL-'+a.id+'-01',cur:c,nm:'주 계좌'}];
  if(x)o.push({no:'VL-'+a.id+'-0'+(x.t==='usd'?'9':'2'),cur:x.t==='usd'?4:c,nm:x.t==='usd'?'외화(USD) 계좌':'보조 계좌',usd:x.t==='usd'?1:0,r:x.r});return o;}
/* 금액 v(현지 통화 최소 단위)를 계좌별로 나눔: 보조 · 외화 계좌 몫 = r% (통화 단위 100 단위 내림), 나머지 주 계좌 */
function acSplit(ag,v){const ac=dsrAccts(ag);if(ac.length<2||v<=0)return [v];const c=AG[ag].cur||0,u=MINU(c)*100,b=Math.floor(v*ac[1].r/100/u)*u;return [v-b,b];}
/* 외화 계좌 입금의 은행 환전(가상): 현지 통화 원금 → USD(센트 단위 반올림), 환율 = 현지 통화 1 USD당 */
function usdOf(ag,v,d){const c=AG[ag].cur||0,m=ymOf(d),rate=RV.fxOf(4,m)/(c?RV.fxOf(c,m):1)*(1+((hash(d*17+ag)%61)-30)/10000);return {usd:Math.round(v/MINU(c)/rate*100)/100,rate:+rate.toFixed(4)};}
function dsrBank(D,B,ag,d){ // 거래 은행 입금 내역(가상): 현금 순수납액이 익영업일에 부서 수납 계좌로 입금(계좌가 둘이면 나눠 입금)
  const sys=B.dsrSys.get(ag+'|'+d);if(!sys)return null;const c=netL(sys,0),due=cashDue(d,ag);if(c<=0||due>D.T)return null;
  let amt=c;if(ag+'|'+d===B.dsrX.short&&c>SHORTL[AG[ag].cur||0])amt=c-SHORTL[AG[ag].cur||0];
  const ac=dsrAccts(ag),sp=acSplit(ag,amt),lines=sp.map((v,k)=>Object.assign({a:k,no:ac[k].no,amt:v},ac[k].usd?usdOf(ag,v,due):{}));return {day:due,amt,lines};}
function dsrDoc(D,S,B,ag,d){
  const key=ag+'|'+d,T=D.T,sys=B.dsrSys.get(key)||ZS,c=AG[ag].cur||0,due=cashDue(d,ag),cashL=netL(sys,0),cardL=netL(sys,1),X=B.dsrX,LB=B.dsrCal.LB;
  const o={key,ag,day:d,cur:c,sys,due,cashL,cardL,cashK:netK(sys,0),cardK:netK(sys,1),bank:dsrBank(D,B,ag,d),x:null,user:0};
  for(const k in X)if(X[k]===key)o.x=k;
  const u=S.dsr[key];
  if(u){o.st=u.st;o.rep=u.rep;o.att=u.att||[];o.steps=u.steps||[];o.user=1;}
  else if(!sys.ln.length){o.st='nil';o.rep=null;o.att=[];o.steps=[];}
  else{const h=hash(ag*977+d*13),W='w'+ag,M='m'+ag,truth={cash:cashL,dep:Math.max(0,cashL),depDay:due,why:'',memo:''};
    if(dsrAccts(ag).length>1&&truth.dep>0)truth.deps=acSplit(ag,truth.dep);
    const stp=(a,usr,t,m)=>({a,u:usr,day:due,hm:t,m:m||''}),sub=[stp('submit',W,hmOf(h,9,11)),stp('approve',M,hmOf(h>>>3,11,13))];
    let att=[];if(cashL>0)att.push({k:'bank',seed:1});
    let st='none',rep=null,steps=[];
    if(o.x==='late'){att=[];}
    else if(o.x==='short'&&cashL>SHORTL[c]){rep=Object.assign({},truth,{cash:cashL-SHORTL[c],dep:cashL-SHORTL[c],deps:truth.deps?acSplit(ag,cashL-SHORTL[c]):undefined,why:'현금 시재 부족 — 거스름돈 지급 착오로 추정되며 담당자 확인 중입니다.'});st='rcv';steps=sub;}
    else if(o.x==='typo'){rep=Object.assign({},truth,{dep:cashL+TYPOL[c]});delete rep.deps;st='rcv';steps=sub;}
    else if(o.x==='noatt'){rep=truth;st='rcv';steps=sub;att=att.filter(a=>a.k!=='bank');}
    else if(o.x==='ret'){rep=truth;st='ret';if(att[0])att[0]={k:'bank',seed:1,wrong:1};steps=sub.concat([stp('return','u3',hmOf(h>>>5,14,16),'첨부한 입금증이 다른 영업일 입금분입니다. 해당 영업일 입금증으로 교체해 주십시오.')]);}
    else if(due<LB){rep=truth;st='ok';steps=sub.concat([stp('ok',h%3?'u3':'u2',hmOf(h>>>5,14,17))]);}
    else if(due===LB){const r=h%100;if(r<14)att=[];else if(r<26){rep=truth;st='sub';steps=[sub[0]];}else{rep=truth;st='rcv';steps=sub;}}
    else att=[];
    o.st=st;o.rep=rep;o.att=att;o.steps=steps;}
  o.open=o.st!=='ok'&&o.st!=='nil';o.over=o.open&&due<T?T-due:0;      // 입금 기한 경과 일수
  if(o.st==='ok'){const r=o.rep,setL=r.cash>0?r.dep:r.cash;o.depK=setL===cashL?o.cashK:o.cashK+Math.round((setL-cashL)/MINU(c)*(c?RV.fxOf(c,ymOf(d)):1));}
  return o;}
/* 자동 대조: soft = 승인 가능(과부족 이관 · 참고), 그 외 불일치는 반려 대상 */
function dsrCheck(o){const r=[],p=o.rep;if(!p)return r;const need=p.cash>0,b=o.bank;
  r.push({k:'cash',nm:'현금 실사액 = 시스템 현금 순수납액',ok:p.cash===o.cashL,soft:1,d:p.cash-o.cashL});
  r.push({k:'dep',nm:'입금액 = 현금 실사액',ok:p.dep===Math.max(0,p.cash),d:p.dep-Math.max(0,p.cash)});
  const acOk=!b||!p.deps||!b.lines||b.lines.length<2||(p.deps.length===b.lines.length&&b.lines.every((l,k)=>l.amt===p.deps[k]));      // v0.14.0: 계좌가 둘이면 계좌별 금액도 대조(계좌별 금액이 없는 이전 버전 보고는 합계만)
  r.push({k:'bank',nm:'은행 입금 내역 일치',ok:!need||(!!b&&b.amt===p.dep&&b.day===p.depDay&&acOk),txt:!need?'입금 대상 없음':!b?'은행 입금 내역 미수신':b.amt!==p.dep?'입금액 불일치':b.day!==p.depDay?'입금일 불일치':!acOk?'계좌별 입금액 불일치':''});
  const hasB=o.att.some(a=>a.k==='bank');
  r.push({k:'att',nm:'증빙 첨부(통장 사본 · 입금증)',ok:!need||hasB,txt:!need?'입금 대상 없음':hasB?'':'미첨부'});
  const sb=o.steps.find(x=>x.a==='submit');r.push({k:'due',nm:'제출 기한(익영업일) 준수',ok:!sb||sb.day<=o.due,soft:1,info:1,d:sb?sb.day-o.due:0});
  return r;}
const dsrHard=o=>dsrCheck(o).filter(x=>!x.ok&&!x.soft),dsrSoft=o=>dsrCheck(o).filter(x=>!x.ok&&x.soft&&!x.info);
function dsrList(D,L,from,to,ags){const out=[];for(const ag of ags||RV.AGS.BRL)for(let d=from;d<=to;d++)out.push(L.dsr(ag,d));return out;}
const dsrOpen=(D,L)=>dsrList(D,L,D.T-21,D.T-1).filter(o=>o.open);
/* 처리: save 임시 저장 · submit 결재 상신 · approve 부서장 결재 · reject 부서장 반려 · ok 수입관리 승인 · return 수입관리 반려 */
const DSR_TO={save:'draft',submit:'sub',approve:'rcv',reject:'ret',ok:'ok',return:'ret'};
/* 처리할 수 있는 현재 상태(v0.11.2): 다른 탭 · 다른 사용자가 먼저 처리한 보고를 옛 양식으로 되돌리지 않음 */
const DSR_FROM={save:['none','draft','ret'],submit:['none','draft','ret'],approve:['sub'],reject:['sub'],ok:['rcv'],return:['rcv']};
function dsrAct(D,S,L,key,act,o){o=o||{};const q=key.split('|'),ag=+q[0],cur=L.dsr(ag,+q[1]);if(!(DSR_FROM[act]||[]).includes(cur.st))return false;
  if((act==='approve'||act==='reject')&&!dsrCanApv(D,S,ag,o.u))return false;      // v0.14.0: 부서장 또는 그 날 유효한 대결자만 — 결재자 필수(R30-05)
  const n={st:DSR_TO[act],rep:o.rep||(cur.rep?Object.assign({},cur.rep):null),att:(o.att||cur.att).map(a=>Object.assign({},a)),steps:cur.steps.map(x=>Object.assign({},x))};
  if(act!=='save'){const st={a:act==='submit'&&cur.steps.some(x=>x.a==='submit')?'resubmit':act,u:o.u||'',day:D.T,hm:o.hm||'',m:o.m||''};if((act==='approve'||act==='reject')&&o.u&&o.u!=='m'+ag)st.dl='m'+ag;n.steps.push(st);}
  if(act==='submit'){const g=dsrDgOk(D,S,Object.assign({},cur,{rep:n.rep,att:n.att,steps:n.steps}));if(g){n.st='rcv';n.steps.push({a:'dg',u:'',day:D.T,hm:o.hm||'',m:g});}}
  S.dsr[key]=n;delete S.dsrq[key];return true;}
/* 대결(v0.14.0): 부서장 부재 기간에 결재를 맡길 사람. S.dl[ag] = {to, from, until, by, at} — 다른 판매 부서의 부서장만(작성자와 분리) */
const dsrDlOf=(D,S,ag,day)=>{const x=S.dl&&S.dl[ag];if(!x||x.off)return null;const d=day==null?D.T:day;return d>=x.from&&d<=x.until?x.to:null;};
const dsrCanApv=(D,S,ag,u)=>u==='m'+ag||(!!u&&dsrDlOf(D,S,ag)===u);
function dsrDlSet(D,S,ag,x,by){if(by!=='m'+ag)return {err:'by'};const to=String(x.to||''),f=+x.from,t=+x.until,m=/^m(\d+)$/.exec(to);      // 등록은 그 부서의 부서장만(R30-05)
  if(!m||+m[1]===ag||!RV.AGS.BRL.includes(+m[1]))return {err:'to'};if(!(f>=D.T&&t>=f&&t-f<=30))return {err:'day'};
  S.dl[ag]={to,from:f,until:t,by,at:D.T};return {ok:1};}
function dsrDlEnd(D,S,ag,by){if(by!=='m'+ag)return {err:'by'};const x=S.dl&&S.dl[ag];if(!x||x.off)return {err:'none'};x.off=1;x.offBy=by;x.offAt=D.T;return {ok:1};}
/* 전결(v0.14.0): 설정을 켜면 현금 순수납액(원화 환산)이 기준 이하이고 자동 대조가 모두 일치하는 보고는 부서장 결재를 생략하고 본사 접수 */
function dsrDgOk(D,S,o){const g=S.cfg&&S.cfg.dsrDg;if(!g||!g.on||!o.rep)return '';if(Math.abs(o.cashK)>g.lim)return '';
  const r=dsrCheck(o).filter(x=>!x.info);if(!r.length||r.some(x=>!x.ok))return '';
  return '전결 — 현금 순수납액 원화 '+Math.round(Math.abs(o.cashK)).toLocaleString('ko-KR')+'원(기준 '+g.lim.toLocaleString('ko-KR')+'원 이하) · 자동 대조 일치로 부서장 결재 생략';}
/* 데모 도구: 판매 부서 단계(작성 · 증빙 · 결재)를 가상으로 진행해 검증 대기로 이동 */
function dsrSim(D,S,L,hm){let n=0;for(const o of dsrOpen(D,L)){if(o.st==='rcv'||o.due>D.T)continue;const W='w'+o.ag,M='m'+o.ag,att=[];
    if(o.cashL>0)att.push({k:'bank',seed:1});
    const steps=o.steps.map(x=>Object.assign({},x)),re=steps.some(x=>x.a==='submit');
    if(o.st!=='sub')steps.push({a:re?'resubmit':'submit',u:W,day:D.T,hm,m:o.st==='ret'?'지적 사항을 보완했습니다.':''});steps.push({a:'approve',u:M,day:D.T,hm,m:''});
    const rp={cash:o.cashL,dep:Math.max(0,o.cashL),depDay:Math.min(D.T,o.due),why:'',memo:''};if(dsrAccts(o.ag).length>1&&rp.dep>0)rp.deps=acSplit(o.ag,rp.dep);
    S.dsr[o.key]={st:'rcv',rep:rp,att,steps};delete S.dsrq[o.key];n++;}
  return n;}
Object.assign(RV,{dsrDoc,dsrCheck,dsrHard,dsrSoft,dsrList,dsrOpen,dsrAct,dsrSim,dsrBank,dsrAccts,acSplit,dsrDlOf,dsrCanApv,dsrDlSet,dsrDlEnd,dsrDgOk,cashDue,MINU,lastBiz,prevBiz,netL,netK});

/* ── 자동 심사: 규칙표로 기대값을 재계산해 실제와 비교(가상 위반 표시는 참조하지 않음) ── */
const RULES={fare:{nm:'운임 미달',cat:'fare',why:'공시 운임(또는 승인 운임 · 이원 운임)보다 낮은 금액으로 발권'},auth:{nm:'승인 번호 조건 위반',cat:'fare',why:'승인 번호의 등급 · 지역 · 노선 · 판매처 · 탑승 기간 조건에 부합하지 않음'},
  chd:{nm:'소아 · 유아 운임 오적용',cat:'fare',why:'탑승일 기준 연령이 소아(만 2 ~ 11세) · 유아(만 2세 미만) 조건에 해당하지 않음'},yq:{nm:'유류할증료 과소 징수',cat:'etc',why:'발권 월 유류할증료표 금액보다 적게 징수'},
  tax:{nm:'세금 · 공항료 누락',cat:'etc',why:'출발 공항의 세금 · 공항료 합계보다 적게 징수'},comm:{nm:'판매 수수료 과다 공제',cat:'etc',why:'계약 수수료율을 초과해 공제'},
  chg:{nm:'변경 수수료 미징수',cat:'etc',why:'면제 사유 없이 변경 수수료를 징수하지 않음'},adc:{nm:'운임 차액 미징수',cat:'fare',why:'탑승일 변경으로 운임이 높아졌는데 차액을 징수하지 않았거나 적게 징수'},rf:{nm:'환불 수수료 과소 징수',cat:'etc',why:'환불 시점 기준 수수료표 금액보다 적게 징수'},
  ns:{nm:'노쇼 위약금 미징수',cat:'etc',why:'노쇼 후 환불 시 위약금을 징수하지 않음'},dup:{nm:'중복 예약',cat:'etc',why:'동일 승객 · 동일 편에 별도 예약으로 중복 발권'},
  pay:{nm:'결제 금액 부족',cat:'etc',why:'결제 금액이 판매 금액에 미달'},foc:{nm:'무상 · 우대 항공권 조건 위반',cat:'fare',why:'승인 번호가 없거나 사용 제한 기간에 탑승'}};
RV.RULES=RULES;
function audit(D){
  if(D._aud)return D._aud;const out=[],AUTH=D.AUTH,seen=new Map(),av=new Uint8Array(D.n),over=new Uint8Array(D.n),dc=new Int32Array(D.n),FX=D._fx,eau=i=>{const f=FX&&FX.get(i);return f&&f.au!=null?f.au:D.au[i];};        // 결재를 마친 정정은 수신 자료 위에 겹쳐 적용(D.au는 고치지 않음)
  /* 발권 한도가 있는 승인 번호: 발권일 순으로 세어 한도를 넘은 항공권을 표시 */
  {const lim=new Map();AUTH.forEach((A,k)=>{if(A&&!A.pend&&A.max)lim.set(k,[]);});if(lim.size){for(let i=0;i<D.n;i++){const l=lim.get(eau(i));if(l&&!D.old[i]&&D.it[i]!==3)l.push(i);}
    for(const [k,l] of lim)l.sort((x,y)=>D.iss[x]-D.iss[y]||x-y).slice(AUTH[k].max).forEach(i=>over[i]=1);}}
  const add=(i,rule,exp,act,day,note)=>{const a=AG[D.ag[i]],adm=a.t!=='D',amt=Math.max(0,rule==='comm'?act-exp:exp-act);
    out.push({id:i+'-'+rule,i,rule,exp,act,amt,fee:adm?RV.ADMFEE[RULES[rule].cat]:0,day,liable:adm?'ADM':'INT',note:note||''});};
  for(let i=0;i<D.n;i++){
    if(D.old[i]||D.it[i]===3)continue;
    const rt=D.rt[i],ci=D.ci[i],pt=D.pt[i],cur=D.cur[i],iss=D.iss[i],im=ymOf(iss),ow=D.ow[i],nc=D.nc[i],h=ow?nc:nc>>1,ag=D.ag[i],au=eau(i),it=D.it[i],x=D.x[i],rg=RV.docReg(D,i);
    const od=k=>D.od[k][i]||D.dd[k][i];                 // 발권 당시 탑승일 기준
    let fAct=0,qAct=0,tAct=0,qExp=0,tExp=0,tot=0;
    for(let k=0;k<nc;k++){const sg=D.sg[k][i];fAct+=D.ff[k][i];qAct+=D.qq[k][i];tAct+=D.tt[k][i];tot+=cval(D,i,k)+D.tt[k][i];
      if(sg<100){qExp+=RV.yqOf(sg>>1,im,pt);const org=(sg&1)?ROUTES[sg>>1].b:'ICN';tExp+=it===1&&org==='ICN'?0:RV.taxOf(org,pt);}else tExp+=pt===2?0:OSEG[x].tx;}
    const pub=(cc,pp)=>{let e=0;if(it===0)for(let k=0;k<nc;k++)e+=RV.pubFare(rt,cc,od(k),pp,cur,im);else if(it===1)for(let k=0;k<nc;k+=2)e+=RV.thruFare(rt,x,cc,od(k),pp,cur,im);
      else for(let k=0;k<nc;k+=2)e+=RV.conFare(rt,x,cc,od(k),pp,cur,im).tf;return e;};      // 타사 연결: 협정 기준 통과 운임(v0.15.0)
    const aok=A=>{const a=RV.authOk(A,rt,ci,ag,od(0)),b=ow?'':RV.authOk(A,rt,ci,ag,od(h));let w=a&&b?[...new Set((a+' · '+b).split(' · '))].join(' · '):a||b;if(over[i])w=(w?w+' · ':'')+'발권 한도';return w;};
    const A=au?AUTH[au]:null,fd=A&&A.reg>iss?A.reg:iss;        // 등록이 발권보다 늦으면 적발일 = 등록일
    /* 승인 번호 판정(av): 1 적합 · 2 조건 위반 · 3 승인 운임 미달 · 4 미등록 번호(판정 대기) · 5 번호 미기재 할인 · 무상 · 6 예외 인정(결재를 마친 정정) */
    if(FX&&FX.has(i)&&FX.get(i).ex)av[i]=6;
    else if(A&&A.pend)av[i]=4;
    else if(CLS[ci].br==='X'){const why=!A?'승인 번호 미기재':aok(A);if(why){add(i,'foc',pub(4,pt),fAct,fd,why);av[i]=A?2:5;}else av[i]=1;}
    else if(A){const why=aok(A);
      if(why){add(i,'auth',pub(CLS[ci].br==='G'?4:ci,pt),fAct,fd,why+' 조건');av[i]=2;}
      else{let e=0;for(let k=0;k<nc;k++)e+=RV.authFare(A,rt,ci,od(k),pt,cur,im);if(fAct<e){add(i,'fare',e,fAct,fd,'승인 운임 기준');av[i]=3;}else av[i]=1;}}
    else{const e=pub(ci,pt);if(CLS[ci].br==='G'){add(i,'auth',e,fAct,iss,'단체 등급에 승인 번호 미기재');av[i]=5;}else if(fAct<e){add(i,'fare',e,fAct,iss,it===1?'이원 운임 기준':'공시 운임 기준');av[i]=5;}}
    if(A&&!A.pend){const d=pub(CLS[ci].br==='G'||CLS[ci].br==='X'?4:ci,pt)-fAct;if(d>0)dc[i]=d;}        // 승인 번호로 깎아 준 금액(공시 운임 대비) — 부서별 집계에 사용
    if(pt===1&&(D.age[i]<2||D.age[i]>=12))add(i,'chd',pub(ci,0),pub(ci,1),iss,'탑승일 연령 만 '+D.age[i]+'세');
    if(qAct<qExp)add(i,'yq',qExp,qAct,iss);
    if(tAct<tExp)add(i,'tax',tExp,tAct,iss);
    const a=AG[ag];if(a.t!=='D'){const e=Math.round(fAct*(a.cm||0)/100);if(D.cm[i]>e)add(i,'comm',e,D.cm[i],iss,'계약 '+(a.cm||0)+'%');}
    if(D.cg[i]&&!D.wv[i]){const e=RV.expChg(rg,ci);if(D.cgf[i]<e)add(i,'chg',e,D.cgf[i],D.cg[i]);
      const ea=RV.expAdc(D,i);if(D.adc[i]<ea){const k0=D.cgk[i]===1?0:h;add(i,'adc',ea,D.adc[i],D.cg[i],RV.SEAN[RV.seasOf(D.od[k0][i])]+' → '+RV.SEAN[RV.seasOf(D.dd[k0][i])]);}}      // v0.15.0 — 운임 차액 미징수
    if(D.rf[i]&&!D.wv[i]&&D.rf[i]-iss>1){const rf=D.rf[i],all=D.rfs[i]===1;let e=0,f0=0,f1=0;for(let k=0;k<nc;k++){if(k<h)f0+=D.ff[k][i];else f1+=D.ff[k][i];}
      if(all)e+=RV.expRf(rg,ci,D.dd[0][i]-rf,f0);if(!ow)e+=RV.expRf(rg,ci,D.dd[h][i]-rf,f1);
      if(D.rfp[i]<e)add(i,'rf',e,D.rfp[i],rf,RV.RFB[RV.rfBucket((all?D.dd[0][i]:D.dd[h][i])-rf)]);
      if(D.ns[i]===1&&all){const n=RV.expNs(rg,ci);if(D.nsp[i]<n)add(i,'ns',n,D.nsp[i],rf);}}
    if(D.pd[i]<tot)add(i,'pay',tot,D.pd[i],iss);
    if(it===0&&!D.rf[i]&&D.dd[0][i]>D.T){const k=D.pk[i]+'|'+D.sg[0][i]+'|'+D.dd[0][i],p=seen.get(k);if(p!=null&&D.pnr[p]!==D.pnr[i])add(i,'dup',0,0,iss,'선발권 예약 '+pnrCode(D.pnr[p]));else seen.set(k,i);}
  }
  D._aud=out;D._av=av;D._dc=dc;return out;
}
RV.auOf=(D,i)=>{const f=D._fx&&D._fx.get(i);return f&&f.au!=null?f.au:D.au[i];};
RV.audit=audit;
/* 심사 건의 진행 상태: 과거분은 가상으로 채우고, 사용자가 처리한 내용(S.adm)이 우선
   ADM: new 대기 → issued 발행 → disputed 소명 접수 → upheld 확정 / withdrawn 철회 → done 수금 완료 / 직판: new → asked 시정 요청 → fixed 시정 완료 / skip 이상 없음 */
/* 가상으로 채우는 과거 처리 상태: 수신 자료만 반영한 최초 판정(D._fb)에 있던 건에만 부여한다 */
function seedSt(D,f){const em=ymOf(f.day),h=hash(f.i*31+f.rule.length*7+f.rule.charCodeAt(0))%100,T=D.T,d0=Math.min(T,f.day+12);
  if(f.liable==='INT'){if(em<=D.M0-2)return {st:h<85?'fixed':'asked',day:d0,seed:1};if(em===D.M0-1)return {st:h<50?'asked':'new',day:d0,seed:1};return {st:'new'};}
  if(em<=D.M0-2)return {st:h<80?'done':h<90?'withdrawn':h<96?'upheld':'disputed',day:d0,wday:Math.min(T,d0+20),seed:1};
  if(em===D.M0-1)return {st:h<40?'issued':h<55?'disputed':h<62?'done':'new',day:d0,seed:1};
  return {st:'new'};}
function admState(D,S,f){const u=S.adm[f.id];if(u)return u;if(!D._fb)return seedSt(D,f);const b=D._fb.get(f.id);return b?seedSt(D,b):{st:'new'};}
/* 발행한 ADM의 보존(v0.8.3): 발행 이후 상태(FRZ)인 건은 발행 당시 금액으로 고정한다.
   정정 결재 · 승인 번호 조건 변경으로 재판정되어 적발이 해소되거나 금액이 달라져도 장부의 ADM은 그대로 두고, 재판정 표시(rj)만 붙인다.
   rj = {gone:1} 적발 해소 · {amt,fee} 재판정 금액. 환입은 사용자가 철회(미수금) · 환급(수금분)을 처리한 날에 계상한다 */
/* 처리 순서 · 시각(v0.9.0): 새로 남기는 처리 기록(ADM 상태 변경 · 조건 변경 결재 · 번호 등록 · 정정 신청/결재/취소 · 금액 확정)에 순서 키(ord, 처리 내용 안에서 1씩 증가)와 실제 처리 시각(ts)을 남긴다.
   같은 날의 처리 순서를 ord로 직접 비교할 수 있다. ord가 있는 처리는 v0.9.0 이후에 한 것이므로, 이전 판에서 발행한(고정 금액이 없는) ADM보다 항상 뒤 */
const stamp=S=>{S.clk=(S.clk||0)+1;return {ord:S.clk,ts:new Date().toISOString()};};
RV.stamp=stamp;
const FRZ={issued:1,disputed:1,upheld:1,done:1,withdrawn:1},snapF=(f,aid)=>({i:f.i,rule:f.rule,exp:f.exp,act:f.act,amt:f.amt,fee:f.fee,day:f.day,note:f.note,aid:aid||''}),
  aidOf=(D,k)=>{const A=D.AUTH[k];return A&&A.id||'';};        // 발행 당시 적용한 승인 번호(v0.8.4) — 등록 취소 제한의 근거
function admAll(D,S){if(!D._fb&&RV.authSync)RV.authSync(D,S);const fs=audit(D),B=D._fb||new Map(),adm=S.adm,ids=fs._ids||(fs._ids=new Set(fs.map(f=>f.id))),out=[];
  /* 가상 과거 처리분은 최초 판정(등록 · 정정 반영 전)의 금액과 그때의 번호(무번호면 빈칸)가 발행 당시 기록(v0.8.10 — 번호를 함께 전달) */
  const seed=b=>Object.assign({},b,{aid:aidOf(D,D.au[b.i])}),frz=id=>{const u=adm[id];if(u)return FRZ[u.st]?(u.f||(B.has(id)?seed(B.get(id)):null)):null;const b=B.get(id);return b&&b.liable==='ADM'&&FRZ[seedSt(D,b).st]?seed(b):null;};
  for(const f of fs){if(f.liable!=='ADM'){out.push(f);continue;}const z=frz(f.id);
    out.push(z&&(z.amt!==f.amt||z.fee!==f.fee)?Object.assign({},f,{exp:z.exp,act:z.act,amt:z.amt,fee:z.fee,day:z.day,note:z.note,aid:z.aid,aids:z.aids,rb:z.rb,unk:z.unk,chk:z.chk,cf:z.cf,rj:{amt:f.amt,fee:f.fee}}):z&&(z.aid!=null||z.rb||z.chk||z.cf)?Object.assign({},f,{aid:z.aid,aids:z.aids,rb:z.rb,chk:z.chk,cf:z.cf}):f);}        // 금액이 같아도 발행 당시 번호 전달(v0.8.5)
  const orphan=(id,z)=>out.push({id,i:z.i,rule:z.rule,exp:z.exp,act:z.act,amt:z.amt,fee:z.fee,day:z.day,liable:'ADM',note:z.note,aid:z.aid,aids:z.aids,rb:z.rb,unk:z.unk,chk:z.chk,cf:z.cf,rj:{gone:1}});
  for(const id in adm){if(ids.has(id))continue;const z=frz(id);if(z)orphan(id,z);}
  if(!D._fz)D._fz=[...B.values()].filter(b=>b.liable==='ADM'&&FRZ[seedSt(D,b).st]);
  for(const b of D._fz)if(!ids.has(b.id)&&!adm[b.id])orphan(b.id,seed(b));
  return out;}
/* 재판정 후속 조치 대상: 재판정 표시가 붙었고 아직 철회 · 환급하지 않은 ADM */
const admRj=(D,S,fs)=>(fs||admAll(D,S)).filter(f=>(f.rj||f.chk)&&!held(D,S,f.i)&&admState(D,S,f).st!=='withdrawn');        // chk: 발행 문서 대조 필요(v0.8.8)
/* 상태 변경. 발행 이후 상태로 갈 때 금액을 기록에 고정하고, 수금한 건의 철회는 환급(rfd)으로 기록한다 */
function admSet(D,S,f,to){const T0=D.T,cur=admState(D,S,f);
  /* 금액 확인 필요(v0.8.5): 금액이 확인되기 전에는 미수 상태의 철회(0원 환입)만 허용. 수금 · 소명 · 확정, 수금 완료 건의 환급은 기록하지 않음 */
  const uk=(cur.f&&cur.f.unk)||f.unk;if(uk&&!(to==='withdrawn'&&cur.st!=='done'&&cur.st!=='withdrawn'))return {err:'UNK'};
  if(to==='new'){const sp=RV.stamp(S);delete S.adm[f.id];if(sp.ord)S.adm[f.id]={st:'new',ord:sp.ord,ts:sp.ts,pday:T0};else if(admState(D,S,f).st!=='new')S.adm[f.id]={st:'new'};return;}        // 대기 복귀도 처리 순서 · 시각(v0.9.2)
  const o={st:to,day:cur.day||T0};if(to==='issued'||to==='asked'||to==='skip'||to==='hold')o.day=T0;if(to==='withdrawn'){o.wday=T0;if(cur.st==='done'){o.rfd=1;o.cday=cur.cday||Math.min(T0,(cur.day||T0)+18);}if(f.rj)o.rj=1;}if(to==='done')o.cday=T0;
  const sp=RV.stamp(S);if(sp.ord){o.ord=sp.ord;o.ts=sp.ts;o.pday=T0;}const io=to==='issued'?sp.ord:cur.iord;if(io)o.iord=io;        // 처리 순서 · 시각(v0.9.0) · 발행 순서 키(iord)
  if(FRZ[to]&&f.liable==='ADM')o.f=cur.f||Object.assign(snapF(f,f.aid!=null?f.aid:aidOf(D,RV.auOf(D,f.i))),Object.assign({o:'i',rv:ADM_RV},sp.ord?{ord:sp.ord,ts:sp.ts}:null),f.aids?{aids:f.aids}:null);S.adm[f.id]=o;}        // o='i': 발행 시 고정(v0.8.8). 발행 당시 번호는 넘겨받은 값(가상 과거분 · 보존 ADM은 빈칸도 값) — 없을 때만 현재 번호(v0.8.10)
/* 이전 판에서 저장한 처리 기록에는 고정 금액이 없다 — 현재 적발 목록에 남아 있는 건은 그 금액으로 보충한다(최초 판정에 있던 건은 최초 판정 금액).
   v0.8.4: 현재 적발 · 최초 판정 어디에도 없는 발행 기록(등록으로 새로 적발된 뒤 정정으로 해소된 건 등)도 점검한다.
   정정 이력을 제외하고 다시 판정해 금액을 복원하고(rb), 복원할 수 없으면 「금액 확인 필요」(unk, 장부 반영 0원)로 남겨 목록 · 후속 조치에서 빠지지 않게 한다 */
/* v0.8.8 — 고정 기록의 출처(o)와 복원 규칙 판(rv)을 남긴다. o: 'i' 발행 시 고정 · 'm' 이전 판 기록을 이관(재판정) · '?' 출처를 알 수 없는 이전 판 기록(현 규칙으로 대조만 함)
   · 고정 금액이 없거나, 이전 판 규칙으로 이관한 것이 분명한 기록(rb · unk 표시, o='m'이고 rv가 낮음) → 현 규칙으로 (다시) 확정
   · 출처를 알 수 없는 기록(v0.8.7 이전에 저장, 표시 없음) → 현 규칙의 발행일 판정과 대조
       - 기록된 발행 당시 번호가 발행일에 적용될 수 없었던 번호이면 발행 시 고정한 기록이 아니므로 다시 확정
       - 그 밖에 금액이 발행일 판정과 다르면 덮어쓰지 않고 「발행 문서 대조 필요」(chk)로 남김 — 실제 발행 시 고정한 금액일 수 있음
   · 발행 시 고정한 기록(o='i')은 건드리지 않음 */
/* v0.8.10 — 발행 당시 번호의 보충 · 정정
   · v0.8.3이 고정한 기록(aid 항목 없음): 금액은 그대로 두고, 현재 판정(변경 없음) 또는 발행일 판정에서 그 금액이 나오는 경우의 번호를 기록(하나면 aid, 여럿이면 aids)
   · 가상 과거 처리분을 사용자가 후속 처리하며 고정한 기록(o='i'): v0.8.8 · v0.8.9는 현재 번호를 발행 당시 번호로 적었으므로 최초 판정의 번호로 바로잡음(금액은 그대로) */
/* v0.8.11 — 출처 표시가 없는 기록(v0.8.4 ~ v0.8.7) · 대조만 한 기록(o='?') 중 가상 과거 처리분의 후속 처리 기록: 금액이 최초 판정과 같으면 발행 당시 번호를 최초 판정의 번호(무번호는 빈칸)로 바로잡음.
   가상 과거 처리분은 사용자가 발행할 수 없으므로(가상 처리 상태가 이미 발행 이후), 고정 기록이 있다면 후속 처리 때 생긴 것 */
/* v0.8.12 — 신청 시점 번호 규칙 보완(중간 정정의 설명 가능성 · 옛 판 문자열 순서) → 규칙 판 11이 이관한 기록도 다시 판정 */
/* v0.9.1 — 이전 판의 문자열 적용 순서를 후보에 포함, 신청일 미상 요청의 중간 정정 설명 가능성 → 규칙 판 12가 이관한 기록도 다시 판정 */
const ADM_RV=13;
function admNorm(D,S){let n=0,cur=null;const mig=[],ver=[],dirty=(i,day)=>!RV.admDirty||RV.admDirty(D,S,i,day),same=(a,b)=>a.amt===b.amt&&a.fee===b.fee;
  const put=(u,r)=>{if(r.det){u.f=Object.assign(r.f,{aid:r.aid,rb:1,o:'m',rv:ADM_RV});if(r.aids.some(n=>n!==r.aid))u.f.aids=r.aids;}        // 대표 번호와 다른 후보가 하나라도 있으면 후보를 모두 기록(대표가 번호 미적용인 경우 포함, v0.8.9)
    else{const a=r.aids||[];u.f={i:r.i,rule:r.rule,exp:0,act:0,amt:0,fee:0,day:r.day,note:'',aid:a.length===1?a[0]:'',unk:1,o:'m',rv:ADM_RV};if(a.length>1)u.f.aids=a;}n++;};
  const mark=(u,chk)=>{u.f.o='?';u.f.rv=ADM_RV;if(chk)u.f.chk=chk;else delete u.f.chk;n++;};
  const B=D._fb||new Map(),num0=(u,ids)=>{if(u.f.aid!==undefined)return;const a=[...new Set(ids)];u.f.aid=a.length===1?a[0]:'';const r=a.filter(Boolean);if(r.some(x=>x!==u.f.aid))u.f.aids=r;};        // v0.8.3 기록의 번호 보충
  for(const id in S.adm){const u=S.adm[id];if(!u||!FRZ[u.st])continue;const z=u.f;
    if(z&&z.o==='c')continue;        // 금액 확정 입력으로 확정한 기록(v0.9.0)은 이관 점검 대상이 아님
    if(z&&z.o==='i'){if((z.rv||0)<ADM_RV){const b=B.get(id);if(b&&b.liable==='ADM'&&FRZ[seedSt(D,b).st]&&z.amt===b.amt&&z.fee===b.fee){const a=aidOf(D,D.au[b.i]);if(z.aid!==a){z.aid=a;delete z.aids;}}z.rv=ADM_RV;n++;}continue;}        // 가상 과거분 후속 처리 기록의 번호(v0.8.10)
    if(z&&z.o&&z.rv>=ADM_RV)continue;
    if(z&&(!z.o||z.o==='?')&&!z.rb&&!z.unk){const b=B.get(id);if(b&&b.liable==='ADM'&&FRZ[seedSt(D,b).st]&&z.amt===b.amt&&z.fee===b.fee){const a=aidOf(D,D.au[b.i]);if(z.aid!==a){z.aid=a;delete z.aids;}z.o='?';z.rv=ADM_RV;delete z.chk;n++;continue;}}        // 가상 과거분 후속 처리 기록(v0.8.11)
    if(!cur){cur=new Map();for(const f of audit(D))cur.set(f.id,f);}const f=cur.get(id);if(f&&f.liable!=='ADM')continue;
    const day=u.day||D.T,clean=f&&!dirty(f.i,day),num=f?aidOf(D,RV.auOf(D,f.i)):'';        // clean: 발행일 이후 바뀐 것이 없음 → 현재 판정 = 발행일 판정
    if(!z||z.rb||z.unk||z.o==='m'){if(clean){u.f=Object.assign(snapF(f,num),{o:'m',rv:ADM_RV});n++;}else mig.push(id);continue;}
    if(clean){if(z.aid&&z.aid!==num){u.f=Object.assign(snapF(f,num),{o:'m',rv:ADM_RV});n++;}else{mark(u,same(z,f)?null:{amt:f.amt,fee:f.fee});num0(u,[num]);}continue;}
    ver.push(id);}
  if((mig.length||ver.length)&&RV.admJudge){const R=RV.admJudge(D,S,mig.concat(ver));
    for(const id of mig){const r=R.get(id);if(r)put(S.adm[id],r);}
    for(const id of ver){const r=R.get(id),u=S.adm[id],z=u.f;if(!r)continue;
      if(z.aid&&r.nums.size&&!r.nums.has(z.aid))put(u,r);
      else if(r.det){mark(u,same(z,r.f)?null:{amt:r.f.amt,fee:r.f.fee});num0(u,r.cands.map(c=>c.aid));}
      else if(r.cands){const m=r.cands.filter(c=>same(z,c.f));mark(u,m.length?null:{unk:1});num0(u,(m.length?m:r.cands).map(c=>c.aid));}
      else{mark(u,r.none?{none:1}:null);num0(u,[...r.nums]);}}}
  return n;}        // 바꾼 기록 수(v0.8.5: 화면 시작 시 0보다 크면 바로 저장)
RV.ADM_RV=ADM_RV;
/* 금액 확정 입력(v0.9.0): 이전 판에서 이관한 기록(금액 확인 필요 · 발행 문서 대조 필요 · 이전 판 기록 복원)을 결재권자가 발행 문서와 대조해 확정한다.
   확정 금액(운임 차액 · 행정 수수료, 0원 가능) · 발행 당시 승인 번호(번호 없음 가능) · 발행 문서 번호 · 사유 · 증빙을 남기고 o='c'.
   확정 전 장부 금액(amt0 · fee0)을 보존하고, 차액은 확정일 전표로 반영(admLedger). 확정한 기록은 이후 이관 점검 · 재확정 대상이 아님 */
const CFE={who:'금액 확정은 결재권자(수입관리 팀장)만 처리할 수 있습니다.',big:'금액이 너무 큽니다(항목별 999,999,999,999원 이하).',st:'발행 이후 상태의 ADM이 아닙니다.',src:'이전 버전에서 이관한 기록만 확정할 수 있습니다(발행 시 고정한 금액은 확정 대상이 아님).',done:'이미 확정한 기록입니다.',amt:'금액은 0 이상의 정수(원)로 입력해 주십시오(쉼표는 세 자리마다).',aid:'발행 당시 승인 번호는 등록을 마친 번호 또는 번호 없음만 선택할 수 있습니다.',doc:'발행 문서 번호를 입력해 주십시오.',why:'사유를 입력해 주십시오.',att:'발행 문서 사본 등 증빙을 1개 이상 첨부해 주십시오.'};
const CF_MAX=999999999999;
const cfReg=(D,id)=>D.AUTH.some((a,k)=>k>=1&&a&&a.id===id&&!a.pend);        // 등록을 마친 번호(미등록 pend 제외)
/* 결재권(v0.9.2): 화면(U.FIXV.canA)과 같은 기준 — 본사 사용자 · 사용 중 · 심사(audit) 처리 권한 · 결재 역할 */
function userOf(S,id){const c=S.cfg||RV.newCfg(),b=RV.HQU0.find(x=>x[0]===id);if(b){const u={id,nm:b[1],dept:b[2],title:b[3],role:b[4],st:b[5]||'on'};return Object.assign(u,c.us[id]||{});}return c.add.find(x=>x.id===id)||null;}
function permOf(S,role){const c=S.cfg||RV.newCfg(),d=RV.DEFP[role]||'1111111111011',o=(c.perm&&c.perm[role])||{},r={};RV.MODK.forEach((m,k)=>r[m]=o[m]!=null?o[m]:+d[k]);return r;}
const cfCan=(S,id)=>{const u=id&&userOf(S,id);return !!(u&&u.unit==null&&u.st==='on'&&RV.APVF[u.role]&&permOf(S,u.role).audit>=2);};
RV.userOf=userOf;RV.permOf=permOf;RV.cfCan=cfCan;RV.cfReg=cfReg;RV.CF_MAX=CF_MAX;
const cfOk=u=>!!(u&&u.f&&FRZ[u.st]&&u.f.o!=='c'&&(u.f.unk||u.f.chk||u.f.rb||u.f.o==='m'||u.f.o==='?'));
function admConfirm(D,S,id,x,by){const u=S.adm[id],e=[];if(!u||!u.f||!FRZ[u.st])return {err:['st']};const f=u.f;if(f.o==='c')return {err:['done']};if(!cfOk(u))return {err:['src']};
  if(!cfCan(S,by))return {err:['who']};        // 결재권 — 화면과 같은 기준(v0.9.2)
  /* 금액 형식(v0.9.2): 숫자만 또는 세 자리마다 쉼표. 항목별 CF_MAX 이하 — 빈 값 · 쉼표만 · 잘못된 구분 · 범위 초과는 거절(숫자 0은 허용) */
  const num=v=>{const t=String(v==null?'':v).trim();if(!/^(\d+|\d{1,3}(,\d{3})+)$/.test(t))return null;const d=t.replace(/,/g,'').replace(/^0+(?=\d)/,'');return d.length>12?NaN:Number(d);};
  const amt=num(x.amt),fee=num(x.fee),aid=String(x.aid||'').trim(),doc=String(x.doc||'').trim(),why=String(x.why||'').trim();
  if(amt==null||fee==null)e.push('amt');else if(Number.isNaN(amt)||Number.isNaN(fee)||amt>CF_MAX||fee>CF_MAX)e.push('big');if(aid&&!cfReg(D,aid))e.push('aid');if(!doc)e.push('doc');if(!why)e.push('why');if(!x.att||!x.att.length)e.push('att');if(e.length)return {err:e};
  const sp=RV.stamp(S),cf={amt0:f.amt,fee0:f.fee,aid0:f.aid||'',day:D.T,by,doc:doc.slice(0,40),why:why.slice(0,200),att:x.att.map(a=>({id:a.id,nm:a.nm,type:a.type,size:a.size})),ord:sp.ord,ts:sp.ts};if(!sp.ord){delete cf.ord;delete cf.ts;}
  if(f.aids)cf.aids0=f.aids.slice();if(f.unk)cf.was='unk';else if(f.chk)cf.was='chk';else if(f.rb)cf.was='rb';else cf.was=f.o;
  f.amt=amt;f.fee=fee;f.aid=aid;delete f.aids;delete f.unk;delete f.chk;delete f.rb;f.o='c';f.cf=cf;return {ok:1,d:amt+fee-cf.amt0-cf.fee0};}
RV.admConfirm=admConfirm;RV.admCfOk=(D,S,id)=>cfOk(S.adm[id]);RV.ADMCFE=CFE;
RV.admSnap=(D,f)=>snapF(f,aidOf(D,RV.auOf(D,f.i)));
RV.admState=admState;RV.admAll=admAll;RV.admRj=admRj;RV.admSet=admSet;RV.ADMFRZ=FRZ;RV.admNorm=admNorm;
RV.ADMN={new:'대기',issued:'ADM 발행',disputed:'소명 접수',upheld:'확정(수금 대기)',withdrawn:'철회',done:'수금 완료',asked:'시정 요청',fixed:'시정 완료',skip:'이상 없음',hold:'보류'};
/* ADM 회계: 발행 = ADM 미수금 / ADM 수입, 철회 = 환입, 수금 = 현금 / ADM 미수금, 수금분 환급 = ADM 수입 / 현금. 대상은 재판정과 무관하게 보존한 목록(admAll) */
/* ADM 전표 목록 [일자, 차변, 대변, 금액] — 장부(admLedger)와 부서별 집계(ccRep)가 같은 목록을 쓴다(v0.9.2).
   금액 확정(v0.9.0): 확정일 전에 기표한 전표는 확정 전 금액(v0) 그대로 두고, 확정 금액과의 차액을 확정일에 같은 계정으로 기표 — 마감한 월을 바꾸지 않음 */
function admPosts(D,f,st){const v=f.amt+f.fee,cf=f.cf,v0=cf?cf.amt0+cf.fee0:v,dc=cf?cf.day:Infinity,out=[],P=(d,a,b)=>{if(d<dc){out.push([d,a,b,v0]);if(v!==v0)out.push([dc,a,b,v-v0]);}else out.push([d,a,b,v]);};
  if(st.st==='issued'||st.st==='disputed'||st.st==='upheld'||st.st==='done'){const d=st.day||D.T;P(d,A_ADM,A_ADMR);if(st.st==='done')P(st.cday||Math.min(D.T,d+18),A_CASH,A_ADM);}
  else if(st.st==='withdrawn'&&st.day){P(st.day,A_ADM,A_ADMR);if(st.rfd){P(st.cday||st.day,A_CASH,A_ADM);P(st.wday||D.T,A_ADMR,A_CASH);}else P(st.wday||D.T,A_ADMR,A_ADM);}
  return out;}
RV.admPosts=admPosts;RV.A_ADMR=A_ADMR;
/* 처리일(v0.9.3 이관 보완 — GPT 13차 R13-01): 기록의 처리일(pday)이 있으면 그것, 없는 이전 판(v0.9.0 ~ v0.9.1) 기록은 상태별로 저장된 처리일을 쓴다 —
   수금 완료 = 수금일(cday), 철회 · 환급 = 철회일(wday), 발행 · 소명 요청 · 이상 없음 · 보류 = 그 상태로 바꾼 날(day). 소명 접수 · 확정 등 처리일을 알 수 없는 상태는 null(표시하지 않음) */
RV.admPday=s=>{if(!s)return null;if(s.pday)return s.pday;if(s.st==='done')return s.cday||null;if(s.st==='withdrawn')return s.wday||null;if(s.st==='issued'||s.st==='asked'||s.st==='skip'||s.st==='hold')return s.day||null;return null;};
function admLedger(D,S,L){const fs=admAll(D,S),sum={new:0,issued:0,disputed:0,upheld:0,withdrawn:0,done:0,asked:0,fixed:0,skip:0,hold:0},amt={},mrow=m=>{let r=L.ma.get(m);if(!r){r=new Float64Array(nA);L.ma.set(m,r);}return r;};
  for(const k in sum)amt[k]=0;let ar=0;
  for(const f of fs){if(held(D,S,f.i))continue;const st=admState(D,S,f),v=f.amt+f.fee;sum[st.st]++;amt[st.st]+=v;
    if(f.liable!=='ADM')continue;
    for(const [d,a,b,x] of admPosts(D,f,st)){const r=mrow(ymOf(d));r[a]+=x;r[b]-=x;}
    if(st.st==='issued'||st.st==='disputed'||st.st==='upheld'||st.st==='done'){L.bal[A_ADM]+=v;L.bal[A_ADMR]-=v;ar+=v;if(st.st==='done'){L.bal[A_CASH]+=v;L.bal[A_ADM]-=v;ar-=v;}}}
  const rj=admRj(D,S,fs);L.adm={sum,amt,ar,rjN:rj.length,rjA:rj.reduce((s,f)=>s+f.amt+f.fee,0)};return L.adm;}
RV.admLedger=admLedger;

/* 표시용: 예약번호 · 항공권 번호 · 가상 승객 이름 */
const B32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function pnrCode(p){const M=0x3FFFFFFF;let x=Math.imul(p+7919,0x2545F491)&M;x^=x>>>13;x=Math.imul(x,0x9E3779B1)&M;x^=x>>>17;let s='';for(let k=0;k<6;k++){s+=B32[x&31];x>>>=5;}return s;}
const docNo=(D,i)=>{const t=AG[D.ag[i]].t;return t==='O'?PRT[D.oal[i]].id+'-'+String(7700000000+i):t==='B'||t==='G'?'990-'+String(2400000000+i):pnrCode(D.pnr[i])+'-'+D.px[i];};
const SN={KR:['KIM','LEE','PARK','CHOI','JUNG','KANG','CHO','YOON','JANG','LIM','HAN','OH','SEO','SHIN','KWON'],JP:['SATO','SUZUKI','TAKAHASHI','TANAKA','ITO','WATANABE','YAMAMOTO','NAKAMURA','KOBAYASHI','KATO'],
  CN:['WANG','LI','ZHANG','LIU','CHEN','YANG','HUANG','ZHAO'],TH:['SRISUK','CHAIYO','WONGSA','BOONMEE','THONGDEE','SAELIM'],VN:['NGUYEN','TRAN','LE','PHAM','HOANG','VU'],SG:['TAN','LIM','LEE','NG','ONG','WONG'],
  AU:['SMITH','JONES','WILLIAMS','BROWN','WILSON','TAYLOR'],US:['JOHNSON','MILLER','DAVIS','GARCIA','MARTINEZ','ANDERSON','THOMAS','MOORE'],DE:['MUELLER','SCHMIDT','SCHNEIDER','FISCHER','WEBER','MEYER'],FR:['MARTIN','BERNARD','DUBOIS','THOMAS','ROBERT','PETIT']};
const GN={KR:['MIN','SEO','JI','HA','YE','DO','SU','HYUN','JUN','WOO','YEON','EUN','JAE','SI','YU'],JP:['HARU','YUI','SORA','REN','AOI','MIO','RIKU','HINA','KAITO','YUNA'],CN:['WEI','FANG','LEI','NA','JUN','MIN','HUI','YAN'],
  TH:['ANAN','KANYA','SOM','NIRAN','MALEE','PRASERT'],VN:['ANH','MINH','LINH','HUY','THAO','QUAN'],SG:['WEI LING','JUN HAO','MEI','KAI','XIN YI','ZHI HAO'],AU:['OLIVER','CHARLOTTE','JACK','AMELIA','NOAH','ISLA'],
  US:['JAMES','EMMA','LIAM','OLIVIA','MASON','AVA','ETHAN','MIA'],DE:['LUKAS','HANNAH','FELIX','LENA','JONAS','MARIE'],FR:['LOUIS','CAMILLE','HUGO','CHLOE','JULES','LEA']};
function paxName(D,i){const pos=RV.POSL[D.pos[i]],h=hash(D.pk[i]),s=SN[pos],g=GN[pos];return s[h%s.length]+'/'+g[(h>>>8)%g.length]+(pos==='KR'?g[(h>>>16)%g.length]:'');}
Object.assign(RV,{pnrCode,docNo,paxName});

/* 장부 검증: 장부 잔액과 명세 합계 대조 */
function verify(D,S,L){const r=[],near=(a,b)=>Math.abs(a-b)<1,c=L.cons;
  let tot=0;for(const x of L.bal)tot+=x;r.push({nm:'차변 합계 = 대변 합계',ok:near(tot,0),a:0,b:tot});
  r.push({nm:'선수금 잔액 = 미사용 쿠폰 금액 + 변경 수납분(수수료 · 운임 차액) 선수분',ok:near(-L.bal[A_UN],L.unBal),a:-L.bal[A_UN],b:L.unBal});
  const use=c.flown+c.oal+c.rf+c.exp+L.unBal;r.push({nm:'판매 + 변경 수납분 = 탑승 + 타사 운송 + 환불 + 만료 + 선수금 잔액',ok:near(c.sold+c.cg,use),a:c.sold+c.cg,b:use});
  const tx=L.taxOpen+L.taxFlown-L.taxPaid+L.taxExp;r.push({nm:'예수금 잔액 = 미사용 · 미납부 · 만료 쿠폰의 세금 합계',ok:near(-L.bal[A_TAX],tx),a:-L.bal[A_TAX],b:tx});
  let ar=0;for(const b of L.batches)ar+=arOf(b);r.push({nm:'매출채권 잔액 = 입금 대기 + 미입금 + 차액',ok:near(L.bal[A_AR],ar),a:L.bal[A_AR],b:ar});
  r.push({nm:'타사 정산 미수금 = 미정산 청구액 합계',ok:near(L.bal[A_OR],L.ichOut),a:L.bal[A_OR],b:L.ichOut});
  r.push({nm:'타사 정산 미지급금 = 미정산 피청구액 합계',ok:near(-L.bal[A_OP],L.ichIn),a:-L.bal[A_OP],b:L.ichIn});
  if(L.ops){r.push({nm:'타사 청구 이의 미수금 = 정산 후 미해결 이의 금액 합계',ok:near(L.bal[A_DSP],L.ops.dsp),a:L.bal[A_DSP],b:L.ops.dsp});
    r.push({nm:'ACM 미지급금 = 발행 후 미지급 ACM 합계',ok:near(-L.bal[A_ACM],L.ops.acm),a:-L.bal[A_ACM],b:L.ops.acm});}
  if(L.x15){const x=L.x15;      // v0.15.0
    r.push({nm:'화물 매출채권 = 미입금 회차 청구액(CCA 포함) 합계',ok:near(L.bal[A_CGR],x.cgAr),a:L.bal[A_CGR],b:x.cgAr});
    r.push({nm:'마일리지 이연수익 = (적립 − 사용) 마일 × 마일당 이연 단가',ok:near(-L.bal[A_MLL],x.mlBal),a:-L.bal[A_MLL],b:x.mlBal});
    r.push({nm:'상품권 선수금 = 판매 − 항공권 결제 + 환불 복원',ok:near(-L.bal[A_GVL],x.gvBal),a:-L.bal[A_GVL],b:x.gvBal});
    const p=RV.proSum(D);r.push({nm:'타사 연결 항공권의 쿠폰 운임 = 협정 배분 명세(운임 미달 발권분 제외)',ok:p.bad===0,a:p.n-p.vio,b:p.ok});}
  return r;}
RV.verify=verify;

/* 월 마감 점검 */
function closeCheck(D,S,L,m){const T=D.T,first=ymFirst(m),last=ymLast(m),st=[];
  const lm=D.liftMiss.filter(x=>!S.lift[x.id]&&x.day>=first&&x.day<=last);
  st.push({k:'lift',nm:'탑승 자료',ok:!lm.length&&T>last,txt:T<=last?'해당 월 운항 미종료':lm.length?lm.length+'편 미수신':'전편 수신 완료',go:'in'});
  const hm=D.holds.filter(h=>!S.rel[h.id]&&h.day>=first&&h.day<=last);
  st.push({k:'sale',nm:'판매 자료',ok:!hm.length,txt:hm.length?hm.reduce((s,h)=>s+h.rows.length,0)+'건 보류 중':'보류 없음',go:'in'});
  let dn=0;for(const ag of RV.AGS.BRL)for(let d=first;d<=Math.min(last,T-1);d++)if(L.dsr(ag,d).open)dn++;
  const dq=L.batches.filter(b=>b.e===E_CASH&&b.end>=first&&b.end<=last&&(b.st==='short'||b.st==='over')&&!b.res).length;
  st.push({k:'dsr',nm:'판매 보고(DSR)',ok:!dn&&!dq,txt:dn||dq?[dn&&'미승인 '+dn+'건',dq&&'과부족 미처리 '+dq+'건'].filter(Boolean).join(' · '):'전 부서 승인 완료',go:'dsr'});
  const bm=L.batches.filter(b=>b.e!==E_CASH&&b.end>=first&&b.end<=last&&(b.st==='short'||b.st==='over'||b.st==='late')&&!b.res);
  st.push({k:'rec',nm:'입금 대조',ok:!bm.length,txt:bm.length?'불일치 '+bm.length+'건':'불일치 없음',go:'st'});
  const fa=admAll(D,S),fs=fa.filter(f=>f.day>=first&&f.day<=last&&!held(D,S,f.i)&&admState(D,S,f).st==='new'),rj=admRj(D,S,fa).length;
  st.push({k:'aud',nm:'심사',ok:true,warn:fs.length>0||rj>0,txt:[fs.length?'처리 대기 '+fs.length+'건(마감 가능 — 익월 조정)':'',rj?'재판정 후속 조치 대기 '+rj+'건(철회 · 환급은 처리일에 계상)':''].filter(Boolean).join(' · ')||'처리 대기 없음',go:'au'});
  const vr=verify(D,S,L),bad=vr.filter(x=>!x.ok);
  st.push({k:'ver',nm:'장부 검증',ok:!bad.length,txt:bad.length?bad[0].nm+' 불일치':'검증 '+vr.length+'개 항목 일치'});
  const open=last+11;st.push({k:'day',nm:'마감 일정',ok:true,warn:T<open,txt:T>=open?'마감 예정일('+RV.dstr(open)+') 경과 — 마감 가능':'마감 예정일 '+RV.dstr(open)+' 이전 — 조기 마감 시 이후 수신 자료는 익월 조정으로 처리'});
  return st;}
RV.closeCheck=closeCheck;
RV.isClosed=(D,S,m)=>S.closed[m]?true:S.reopen[m]?false:m<=D.M0-2;

/* 항공권 한 장 보기: 사건 순서 · 쿠폰 · 금액 구성 */
function docView(D,S,i){const ev=[],nc=D.nc[i],h=halfOf(D,i),a=AG[D.ag[i]],hd=held(D,S,i),oal=D.it[i]===3,posts=[];
  if(!hd)post(D,S,i,(day,acc,amt,e,k,p)=>posts.push({day,acc,amt,e,k}));
  const tot=dtot(D,i);
  ev.push({day:D.iss[i],t:'iss'});
  if(D.cg[i]){const k0=D.cgk[i]===1?0:h;ev.push({day:D.cg[i],t:'chg',hk:D.cgk[i],amt:D.cgf[i],adc:D.adc[i],xadc:RV.expAdc(D,i),from:D.od[k0][i],to:D.dd[k0][i]});}
  const cp=[],ns=D.ns[i],nk=ns===1?0:h;
  for(let k=0;k<nc;k++){const st=cst(D,S,i,k),day=D.dd[k][i],g=segInfo(D.sg[k][i]);
    cp.push({k,st,day,flt:g.flt,org:g.org,dst:g.dst,own:g.own,p:g.p,cs:g.cs,f:D.ff[k][i],q:D.qq[k][i],t:D.tt[k][i],a:D.aa[k][i]});
    if(st==='F')ev.push({day,t:'fl',k});else if(st==='W')ev.push({day,t:'wait',k});}
  if(ns&&D.dd[nk][i]<D.T){ev.push({day:D.dd[nk][i],t:'ns',k:nk});if(!D.rf[i]&&cst(D,S,i,nk)==='X')ev.push({day:D.iss[i]+365,t:'exp',k:nk});}
  if(D.rf[i]){const k0=D.rfs[i]===1?0:h;let V=adcRf(D,S,i);for(let k=k0;k<nc;k++)V+=cval(D,i,k)+D.tt[k][i];ev.push({day:D.rf[i],t:'rf',s:D.rfs[i],amt:V-D.rfp[i]-D.nsp[i],pen:D.rfp[i],nsp:D.nsp[i],adc:adcRf(D,S,i)});}
  const ord={iss:0,chg:1,fl:2,ns:2,wait:2,rf:3,exp:4};ev.sort((x,y)=>x.day-y.day||ord[x.t]-ord[y.t]||(x.k||0)-(y.k||0));
  const kcS=D.cg[i]?cst(D,S,i,D.cgk[i]===1?0:h):'',cgO=!oal&&D.cg[i]&&'ONW'.includes(kcS),cgU=cgO?D.cgf[i]:0,adU=cgO?D.adc[i]:0,ad=oal?0:D.adc[i];     // 아직 정리하지 않은 변경 수수료 · 운임 차액(선수금)
  const m={paid:oal?0:D.pd[i]+D.cgf[i]+ad,un:cgU+adU,rev:kcS==='F'?ad:0,oal:0,tax:0,rf:0,fee:oal?0:D.cgf[i]-cgU+D.rfp[i]+D.nsp[i],exp:kcS==='X'?ad:0,cgU,adc:ad,adU};
  for(const c of cp){const v=c.f+c.q+c.a;if(c.st==='F'){if(c.own){m.rev+=v;m.tax+=c.t;}else{const cc=Math.round(c.f*PRT[c.p].isc);m.oal+=v-cc+c.t;m.fee+=cc;}}else if(c.st==='X'){m.exp+=v;m.tax+=c.t;}else if(c.st!=='R'){m.un+=v;m.tax+=c.t;}}
  if(D.rf[i])m.rf=ev.find(x=>x.t==='rf').amt;
  return {i,hd,oal,ev,cp,m,tot,posts,ag:a,h,fs:admAll(D,S).filter(f=>f.i===i)};}
RV.docView=docView;

/* 보고서 */
function opsCount(rt,first,last){let n=0;for(let d=first;d<=last;d++)if(ops(rt,d))n++;return n;}
function routeRep(D,L,m){const out=[],first=ymFirst(m),last=Math.min(ymLast(m),D.T-1);
  ROUTES.forEach((r,rt)=>{const fl=opsCount(rt,first,last)*2,o={rt,r,fl,seats:fl*r.seats,pax:0,tr:0,op:0,f:0,q:0,a:0,km:r.km};
    for(let leg=0;leg<2;leg++){const x=L.rev.get(m*100+rt*2+leg);if(x){o.pax+=x.pax;o.tr+=x.tr;o.op+=x.op;o.f+=x.f;o.q+=x.q;o.a+=x.a;}}o.rev=o.f+o.q+o.a;out.push(o);});return out;}
function contRep(D,L,m){const R={};RV.CONTS.forEach(c=>R[c]={cont:c,fl:0,seats:0,pax:0,tr:0,op:0,rev:0,ask:0});for(const x of routeRep(D,L,m)){const o=R[x.r.cont];o.fl+=x.fl;o.seats+=x.seats;o.pax+=x.pax;o.tr+=x.tr;o.op+=x.op;o.rev+=x.rev;o.ask+=x.seats*x.km;}return RV.CONTS.map(c=>R[c]);}
function posRep(D,L,m){return RV.POSL.map((p,k)=>{const s=L.salePos.get(m*100+k)||{n:0,amt:0,dir:0};return {pos:p,n:s.n,amt:s.amt,dir:s.dir};});}
function smRep(D,L,m){return RV.SMN.slice(0,4).map((nm,k)=>{const s=L.saleSm.get(m*10+k)||{n:0,amt:0};return {sm:k,nm,n:s.n,amt:s.amt};});}
function chanRep(D,L,m){const out=[];AG.forEach((a,ag)=>{const s=L.sale.get(m*1000+ag);if(s)out.push({ag,a,n:s.n,amt:s.amt,tax:s.tax,cm:s.cm,rf:s.rf});});return out.sort((x,y)=>y.amt-x.amt);}
function taxRep(D,S,m){const R={},first=ymFirst(m),last=ymLast(m);
  for(let i=0;i<D.n;i++){if(D.old[i]||held(D,S,i))continue;const it=D.it[i],pt=D.pt[i];
    for(let k=0;k<D.nc[i];k++){const day=D.dd[k][i],sg=D.sg[k][i];if(sg>=100||day<first||day>last||cst(D,S,i,k)!=='F')continue;const ap=(sg&1)?ROUTES[sg>>1].b:'ICN',tr=it===1&&ap==='ICN';
      const x=R[ap]||(R[ap]={ap,n:[0,0,0],tr:0,amt:0,exp:0});if(tr)x.tr++;else x.n[pt]++;x.amt+=D.tt[k][i];x.exp+=tr?0:RV.taxOf(ap,pt);}}
  return Object.values(R).sort((a,b)=>b.amt-a.amt);}
function dsr(D,S,day){const R={};const row=e=>R[e]||(R[e]={e,sn:0,sales:0,rn:0,rf:0,fee:0});
  for(let i=0;i<D.n;i++){if(held(D,S,i)||D.it[i]===3)continue;const e=D.ent[i];if(D.iss[i]===day){const x=row(e);x.sn++;x.sales+=D.pd[i];}
    if(D.rf[i]===day){const x=row(e),k0=D.rfs[i]===1?0:halfOf(D,i);let V=0;for(let k=k0;k<D.nc[i];k++)V+=cval(D,i,k)+D.tt[k][i];x.rn++;x.rf+=V+adcRf(D,S,i)-D.rfp[i]-D.nsp[i];x.fee+=D.rfp[i]+D.nsp[i];}
    if(D.cg[i]===day){const x=row(e);x.fee+=D.cgf[i];x.adc=(x.adc||0)+D.adc[i];}}
  return Object.values(R).sort((a,b)=>a.e-b.e);}
Object.assign(RV,{routeRep,contRep,posRep,smRep,chanRep,taxRep,dsr});

/* 조회: 예약번호 · 항공권 번호 · 승객 성 · 판매처 이름 + 조건 */
function search(D,S,q,F,limit,ord){const out=[];q=(q||'').trim().toUpperCase();F=F||{};let agSet=null,pn=null,dn=null,nm=null;
  if(q){const ags=AG.map((a,i)=>a.nm.toUpperCase().includes(q)||a.id===q?i:-1).filter(i=>i>=0);if(ags.length)agSet=new Set(ags);
    if(/^(990|AU|CS|SW)-?\d{6,}$/.test(q)){const d=q.replace(/\D/g,'');dn=q.startsWith('990')?+d.slice(3)-2400000000:+d-7700000000;}else if(/^[A-Z0-9]{6}(-\d+)?$/.test(q))pn=q.slice(0,6);else if(!agSet)nm=q;}
  let n=0;
  for(let j=0;j<D.n;j++){const i=ord?ord[j]:D.n-1-j;
    if(F.t&&AG[D.ag[i]].t!==F.t)continue;if(F.cont&&ROUTES[D.rt[i]].cont!==F.cont)continue;if(F.rt!=null&&D.rt[i]!==F.rt)continue;if(F.sm!=null&&D.sm[i]!==F.sm)continue;
    if(F.from&&D.iss[i]<F.from)continue;if(F.to&&D.iss[i]>F.to)continue;
    if(F.st){if(F.st==='H'){if(!held(D,S,i))continue;}else{let hit=0;for(let k=0;k<D.nc[i];k++)if(cst(D,S,i,k)===F.st){hit=1;break;}if(!hit)continue;}}
    if(q){if(dn!=null){if(i!==dn)continue;}else if(pn){if(pnrCode(D.pnr[i])!==pn)continue;}else if(agSet){if(!agSet.has(D.ag[i]))continue;}else if(nm){if(!paxName(D,i).startsWith(nm))continue;}}
    n++;if(out.length<(limit||200))out.push(i);
  }
  return {rows:out,n};}
RV.search=search;
})(typeof window!=='undefined'?window:globalThis);

/* v0.3 추가: 일자별 기준 환율(가상) · 편별 실적 */
(function(G){
'use strict';
const RV=G.RV,{ROUTES,hash,ymOf,ops}=RV;
RV.fxDay=(cur,day)=>{if(!cur)return 1;const v=RV.fxOf(cur,ymOf(day))*(1+((hash(day*31+cur*7)%201)-100)/16000);return +v.toFixed(cur===1?2:1);};   // 월 적용 환율 ±0.6% 범위의 일 변동(가상)
RV.fltDay=(D,S,day)=>{const R=new Map();
  for(let rt=0;rt<ROUTES.length;rt++)if(ops(rt,day))for(let leg=0;leg<2;leg++)R.set(rt*2+leg,{sg:rt*2+leg,rt,leg,seats:ROUTES[rt].seats,pax:0,rev:0,tr:0,op:0,ns:0,w:0});
  for(let i=0;i<D.n;i++){if(D.old[i]||RV.held(D,S,i))continue;
    for(let k=0;k<D.nc[i];k++){if(D.dd[k][i]!==day)continue;const sg=D.sg[k][i];if(sg>=100)continue;const x=R.get(sg);if(!x)continue;const st=RV.cst(D,S,i,k);if(st==='R')continue;
      if(st==='N'||st==='X'){x.ns++;continue;}if(st==='W')x.w++;x.pax++;x.rev+=D.ff[k][i]+D.qq[k][i]+D.aa[k][i];if(D.it[i]===1)x.tr++;if(D.it[i]===3)x.op++;}}
  return [...R.values()];};
})(typeof window!=='undefined'?window:globalThis);
