/* SkyDesk Revenue — 부서 · 코스트센터(v0.8): 부서 코드표 하나로 금액의 귀속 부서를 정한다
   구분 H 본부(집계 단위) · P 수익 부서(판매를 하는 부서 — 지점 · 센터 · 지역 영업) · C 비용 부서(판매는 없고 비용만 부담).
   귀속 규칙: 판매액 · 판매 수수료 · 수수료 면제 · ADM = 판매처의 관리 부서 / 현금 과부족 · 내부 시정 = 그 판매 부서 /
              할인 · 무상(승인 번호) = 승인 번호에 적은 비용 부담 부서(비우면 판매처의 관리 부서) / 정산처 차액 = 수입관리팀.
   부서별 합계는 장부(판매 수수료 5100 · 정산 차액 손익 5910 · ADM 수입 4400)와 맞춰 본다. 부서 · 코드는 모두 가상. */
(function(G){
'use strict';
const RV=G.RV;const {AG,EI,ymOf,ymFirst,ymLast}=RV;
const CC0=[['1000','영업본부','H','',''],
  ['1010','영업기획팀','C','1000','운임 · 프로모션 정책, 운임 기안'],['1020','한국영업팀','P','1000','한국 여행사 관리'],['1021','본사 발권 카운터','P','1000','직판(본사 방문 고객)'],
  ['1030','온라인영업팀','P','1000','홈페이지 · 모바일 앱 · 제휴 판매사'],['1040','본사 예약센터','P','1000','직판(전화 예약)'],['1050','화물영업팀','P','1000','화물 판매(CASS 대리점 · 해외 화물 총판)'],['1060','고객로열티팀','P','1000','마일리지 프로그램 · 상품권'],
  ['2000','해외지역본부','H','',''],
  ['2010','일본지역본부','P','2000','일본 여행사 관리'],['2011','도쿄지점','P','2000','직판'],['2012','오사카지점','P','2000','직판'],['2013','후쿠오카지점','P','2000','직판'],
  ['2020','중국지역본부','P','2000','중국 여행사 관리'],['2021','상하이지점','P','2000','직판'],
  ['2030','동남아 · 대양주지역본부','P','2000','태국 · 베트남 · 싱가포르 · 호주 여행사와 총판 관리'],['2031','방콕지점','P','2000','직판'],['2032','싱가포르지점','P','2000','직판'],['2033','시드니지점','P','2000','직판'],
  ['2040','미주지역본부','P','2000','미국 여행사 관리'],['2041','로스앤젤레스지점','P','2000','직판'],['2042','뉴욕지점','P','2000','직판'],
  ['2050','구주지역본부','P','2000','독일 · 프랑스 여행사 관리'],['2051','프랑크푸르트지점','P','2000','직판'],['2052','파리지점','P','2000','직판'],
  ['3000','운송본부','H','',''],['3010','인천공항지점','P','3000','직판(공항 발권)'],
  ['4000','경영지원본부','H','',''],
  ['4010','수입관리팀','C','4000','수신 · 심사 · 정산, 타사 정산'],['4020','재무회계팀','C','4000','회계 · 마감'],['4030','인사팀','C','4000','임직원 우대 항공권'],['4040','마케팅팀','C','4000','협찬 · 홍보용 항공권'],['4050','경영지원팀','C','4000','시스템 · 계정 관리']]
  .map(x=>({c:x[0],nm:x[1],t:x[2],up:x[3],d:x[4]}));
const CC=[],CCI={},CCT={H:'본부',P:'수익 부서',C:'비용 부서'};
const UNIT={WEB:'1030',APP:'1030',HQT:'1021',CTR:'1040',APT:'3010','BR-NRT':'2011','BR-KIX':'2012','BR-FUK':'2013','BR-PVG':'2021','BR-BKK':'2031','BR-SIN':'2032','BR-SYD':'2033','BR-LAX':'2041','BR-JFK':'2042','BR-FRA':'2051','BR-CDG':'2052'};
const POSC={KR:'1020',JP:'2010',CN:'2020',TH:'2030',VN:'2030',SG:'2030',AU:'2030',US:'2040',DE:'2050',FR:'2050'};
/* 판매처 → 관리 부서: 직판은 그 판매 부서, 여행사 · 총판은 판매 지역의 지역 영업 부서, 제휴 판매사는 온라인영업팀, 타사 발권은 수입관리팀 */
const XC={CGO:'1050',FFP:'1060'};      // v0.15.0 — 항공권 외 수입원의 귀속 부서(고정)
const AGC0=AG.map(a=>a.t==='D'?UNIT[a.id]:a.t==='X'?XC[a.id]:a.t==='A'?'1030':a.t==='O'?'4010':POSC[a.pos]||'1020'),AGC=AGC0.slice(),AGH=AG.map(()=>[]),UNITC=new Set(Object.values(UNIT));let CUR=Infinity;
/* 코드표 = 기본 표 + 관리자가 바꾼 내용(S.cfg.cc: 추가 · 이름 · 소속 본부 · 사용 중지 · 판매처의 관리 부서 변경 내역). 배열 · 색인은 제자리에서 다시 채운다.
   관리 부서 변경은 「적용 시작일」이 있는 내역(g.ag[판매처]=[{d,c}…])으로 둔다 — 그날부터 새 부서, 앞 날짜는 그대로(v0.14.1 일 단위).
   이전 판의 월 단위 내역({m,c})은 그 달 1일부터로 읽는다. 기준일(CUR) = 현재 관리 부서를 정하는 날 */
const agList=raw=>(typeof raw==='string'?[{d:-1e9,c:raw}]:Array.isArray(raw)?raw:[]).filter(Boolean).map(e=>({d:e.d!=null?e.d:e.m<=-1e8?-1e9:ymFirst(e.m),c:e.c}));
const agD=(k,day)=>{let c=AGC0[k];for(const e of AGH[k]){if(e.d<=day)c=e.c;else break;}return c;};
const agM=(k,m)=>agD(k,ymLast(m));        // 월 단위로만 묻는 곳: 그 달 말일의 관리 부서
/* 월 m 안에서(2일 이후) 관리 부서가 바뀌는 판매처인지 */
const agMid=(k,m)=>{const f=ymFirst(m),l=ymLast(m);return AGH[k].some(e=>e.d>f&&e.d<=l);};
function ccSync(S,m0,T){const g=(S&&S.cfg&&S.cfg.cc)||{};CUR=T!=null?T:m0==null?Infinity:ymLast(m0);CC.length=0;for(const x of CC0)CC.push(Object.assign({base:1},x));for(const x of g.add||[])if(!CC.some(q=>q.c===x.c))CC.push(Object.assign({},x,{up:x.t==='H'?'':x.up}));
  CC.sort((a,b)=>a.c<b.c?-1:a.c>b.c?1:0);for(const k in CCI)delete CCI[k];CC.forEach((x,k)=>CCI[x.c]=k);
  for(const x of CC){if(g.nm&&g.nm[x.c])x.nm=g.nm[x.c];x.off=g.off&&g.off[x.c]?1:0;const u=g.up&&g.up[x.c];if(u&&x.t!=='H'&&CCI[u]!=null&&CC[CCI[u]].t==='H')x.up=u;}
  const okP=c=>CCI[c]!=null&&CC[CCI[c]].t==='P';
  AG.forEach((a,k)=>{AGH[k]=a.t==='D'||a.t==='O'||a.t==='X'?[]:agList(g.ag&&g.ag[a.id]).filter(e=>okP(e.c)).sort((p,q)=>p.d-q.d);AGC[k]=agD(k,CUR);});}
ccSync(null);
/* 관리 부서 변경 내역에 한 줄 넣기(d = 적용 시작일): 같은 날의 변경은 덮어쓰고, 바로 앞과 같은 부서가 되는 줄은 지운다 */
function ccAgSet(S,ag,d,c){const g=S.cfg.cc,k=AG.findIndex(a=>a.id===ag);if(k<0)return;const h=agList(g.ag[ag]).filter(e=>e.d!==d);h.push({d,c});h.sort((p,q)=>p.d-q.d);const out=[];let prev=AGC0[k];for(const e of h)if(e.c!==prev){out.push({d:e.d,c:e.c});prev=e.c;}
  if(out.length)g.ag[ag]=out;else delete g.ag[ag];}
/* 관리자 변경의 검사. 반환 '' = 가능, 그 밖은 안내 문구 */
const kidsOf=c=>CC.filter(x=>x.up===c);
/* 지금 또는 앞으로 쓰이는 부서인지: 현재 관리 부서이거나, 적용이 예정된 변경의 대상이거나, 승인 번호(결재 대기 중인 기안 포함)의 비용 부담 부서 */
const ccUsed=(D,S,c)=>AGC.includes(c)||AGH.some(h=>h.some(e=>e.d>CUR&&e.c===c))||!!(D&&D.AUTH.some(a=>a&&!a.pend&&a.cc===c))||!!(D&&S&&RV.authReqs&&RV.authReqs(D,S).some(q=>q.st==='sub'&&q.rec&&q.rec.cc===c));
function ccCheck(D,S,op,x){const q=CCI[x.c]!=null?CC[CCI[x.c]]:null,nmOk=(nm,c)=>!nm?'부서 이름을 입력해 주십시오.':CC.some(y=>y.nm===nm&&y.c!==c)?'동일한 이름의 부서가 있습니다.':'',hOk=u=>{const h=CCI[u]!=null?CC[CCI[u]]:null;return !h||h.t!=='H'?'소속 본부를 선택해 주십시오.':h.off?'사용 중지한 본부에는 배치할 수 없습니다.':'';};
  if(op==='add'){if(!/^\d{4}$/.test(x.c||''))return '부서 코드는 숫자 4자리로 입력해 주십시오.';if(q)return '이미 등록된 부서 코드입니다.';const e=nmOk(String(x.nm||'').trim(),null);if(e)return e;
    if(x.t==='H')return '';if(x.t!=='P'&&x.t!=='C')return '구분을 선택해 주십시오.';return hOk(x.up);}
  if(op==='ag'){const a=AG.find(y=>y.id===x.ag);if(!a||a.t==='D'||a.t==='O'||a.t==='X')return '직판 부서와 타사 발권은 관리 부서를 변경할 수 없습니다.';if(!q||q.t!=='P'||q.off)return '사용 중인 수익 부서만 관리 부서로 지정할 수 있습니다.';
    const d=x.d!=null?x.d:Number.isInteger(x.m)?ymFirst(x.m):NaN;if(!Number.isInteger(d))return '적용 시작일을 입력해 주십시오.';if(D&&(d<ymFirst(D.M0-3)||d>ymLast(D.M0+1)))return '적용 시작일은 최근 3개월의 1일부터 익월 말일까지 선택할 수 있습니다.';if(D&&RV.isClosed(D,S,ymOf(d)))return '마감한 월의 날짜부터는 변경할 수 없습니다. 마감하지 않은 월의 날짜를 선택해 주십시오.';return '';}
  if(!q)return '변경할 수 없는 부서입니다.';
  if(op==='nm'){const nm=String(x.nm||'').trim();if(UNITC.has(q.c)&&nm!==q.nm)return '판매 부서(지점 · 센터)는 판매처 이름과 동일해야 하므로 이름을 변경할 수 없습니다.';return nmOk(nm,q.c);}
  if(op==='up'){if(q.t==='H')return '본부는 소속을 변경할 수 없습니다.';return x.up===q.up?'':hOk(x.up);}
  if(op==='off'){if(q.t==='H')return kidsOf(q.c).some(y=>!y.off)?'사용 중인 소속 부서가 있습니다. 우선 소속 부서를 다른 본부로 변경하거나 사용을 중지해 주십시오.':'';
    if(UNITC.has(q.c))return '판매 부서(지점 · 센터)는 사용을 중지할 수 없습니다.';if(ccUsed(D,S,q.c))return '이 부서에 연결된 판매처, 승인 번호 또는 결재 대기 중인 승인 번호 기안이 있습니다. 우선 다른 부서로 변경하거나 기안을 처리해 주십시오.';return '';}
  if(op==='on'){if(q.t!=='H'){const h=CC[CCI[q.up]];if(h&&h.off)return '소속 본부가 사용 중지 상태입니다. 본부의 사용을 우선 재개해 주십시오.';}return '';}
  return '지원하지 않는 처리입니다.';}
const ccOfAg=ag=>AGC[ag],ccOfAgM=(ag,m)=>agM(ag,m),ccOfAgD=(ag,d)=>agD(ag,d),ccNm=c=>CCI[c]!=null?CC[CCI[c]].nm:'',ccTag=c=>CCI[c]!=null?c+' '+CC[CCI[c]].nm:'';
/* 관리 부서 변경 내역(화면용): 판매처마다 적용 시작 월 · 변경 전 · 변경 후 */
const ccAgHist=()=>{const out=[];AG.forEach((a,k)=>{let prev=AGC0[k];for(const e of AGH[k]){out.push({ag:k,d:e.d,m:ymOf(e.d),from:prev,to:e.c,cur:e.d<=CUR});prev=e.c;}});return out.sort((p,q)=>q.d-p.d||p.ag-q.ag);};
/* 승인 번호의 비용 부담 부서: 번호에 적은 부서, 비웠으면('AG') 그 항공권 판매처의 관리 부서 */
const ccOfAuth=(A,ag,d)=>A&&A.cc&&A.cc!=='AG'&&CCI[A.cc]!=null?A.cc:d==null?AGC[ag]:agD(ag,d);        // d = 발권일(v0.14.1 일 단위)
/* 양식의 값(코드 또는 부서 이름) → 코드. '' = 판매처의 관리 부서('AG'), 알 수 없거나 본부면 null */
const nzc=s=>String(s==null?'':s).replace(/[\s·]/g,'');
function ccParse(v){v=String(v==null?'':v).trim();if(!v||nzc(v)==='판매처의관리부서'||nzc(v)==='판매처관리부서')return 'AG';const m=/^(\d{4})/.exec(v);let k=m?CCI[m[1]]:null;if(k==null){const n=nzc(v);k=CC.findIndex(x=>nzc(x.nm)===n);if(k<0)k=null;}
  return k==null||CC[k].t==='H'||CC[k].off?null:CC[k].c;}

/* 월 m의 부서별 집계. 판매액 = 그 달 발권분의 운임 · 유류할증료 · 부가서비스(세금 제외), 판매 수수료 = 발권분 − 환불 회수분,
   할인 · 무상 = 승인 번호로 발권한 항공권의 공시 운임 대비 차액, 수수료 면제 = 면제한 변경 · 환불 수수료의 기준액 */
function ccRep(D,S,L,m){RV.audit(D);const dc=D._dc,z=()=>({sale:0,n:0,comm:0,disc:0,dn:0,wv:0,wn:0,diff:0,adm:0,int:0}),R=CC.map(z),byAg=new Map(),byAu=new Map(),f0=ymFirst(m),f1=ymLast(m),T=D.T,inM=d=>d>=f0&&d<=f1;
  const ga=(c,ag)=>{const k=c*1000+ag;let x=byAg.get(k);if(!x){x=z();x.c=c;x.ag=ag;byAg.set(k,x);}return x;},gu=(c,au)=>{const k=c*1000+au;let x=byAu.get(k);if(!x){x={c,au,n:0,d:0};byAu.set(k,x);}return x;};
  /* v0.14.1 — 귀속 부서는 사건이 일어난 날(발권일 · 환불일 · 변경일 · 전표일)의 관리 부서 */
  const cD=(ag,d)=>CCI[agD(ag,d)];
  for(let i=0;i<D.n;i++){if(D.it[i]===3||RV.held(D,S,i))continue;const iss=D.iss[i],ag=D.ag[i],nc=D.nc[i],rf=D.rf[i],cm=D.cm[i];
    if(inM(iss)){const c=cD(ag,iss);let v=0;for(let k=0;k<nc;k++)v+=RV.cval(D,i,k);const x=ga(c,ag);R[c].sale+=v;R[c].n++;R[c].comm+=cm;x.sale+=v;x.n++;x.comm+=cm;
      if(dc&&dc[i]>0){const au=RV.auOf(D,i),cc=CCI[ccOfAuth(D.AUTH[au],ag,iss)],u=gu(cc,au);R[cc].disc+=dc[i];R[cc].dn++;u.n++;u.d+=dc[i];}}
    if(rf&&cm&&inM(rf)){const k0=D.rfs[i]===1?0:RV.halfOf(D,i);let fr=0,fa=0;for(let k=0;k<nc;k++){fa+=D.ff[k][i];if(k>=k0)fr+=D.ff[k][i];}const cr=fa?Math.round(cm*fr/fa):0,c=cD(ag,rf);R[c].comm-=cr;ga(c,ag).comm-=cr;}
    if(D.wv[i]){const rg=RV.docReg(D,i),isCg=D.cg[i]&&!D.cgf[i];let e=0,day=0;
      if(isCg){e=RV.expChg(rg,D.ci[i]);day=D.cg[i];}else if(rf){const h=RV.halfOf(D,i);let a0=0,a1=0;for(let k=0;k<nc;k++){if(k<h)a0+=D.ff[k][i];else a1+=D.ff[k][i];}if(D.rfs[i]===1)e+=RV.expRf(rg,D.ci[i],D.dd[0][i]-rf,a0);if(!D.ow[i])e+=RV.expRf(rg,D.ci[i],D.dd[h][i]-rf,a1);day=rf;}
      if(day&&inM(day)){const c=cD(ag,day);R[c].wv+=e;R[c].wn++;const x=ga(c,ag);x.wv+=e;x.wn++;}}}
  /* 정산 차액을 손익으로 정리한 건: 본사 · 지점 수납분(현금 과부족)은 그 판매 부서, 정산처 차액은 수입관리팀 — 장부는 처리일(기준일)에 계상 */
  if(ymOf(T)===m)for(const b of L.batches){if(!b.diff||!b.res||b.res.why!=='pl'||b.st==='late'||b.st==='fx'||b.st==='wait')continue;const cash=b.e===EI.CASH,c=CCI[cash?agD(b.ag,T):'4010'];R[c].diff-=b.diff;if(cash)ga(c,b.ag).diff-=b.diff;}
  /* 심사: ADM(발행 − 철회 · 환급)은 판매처의 관리 부서(재판정과 무관하게 보존한 목록 기준), 내부 시정 요청액은 귀책 판매 부서 */
  for(const f of RV.admAll(D,S)){if(RV.held(D,S,f.i))continue;const st=RV.admState(D,S,f),ag=D.ag[f.i],v=f.amt+f.fee;
    if(f.liable==='ADM'){for(const [d,a,b,y] of RV.admPosts(D,f,st))if(ymOf(d)===m){const x=b===RV.A_ADMR?y:a===RV.A_ADMR?-y:0;if(x){const c=cD(ag,d);R[c].adm+=x;ga(c,ag).adm+=x;}}}        // 장부와 같은 전표 목록(확정 차액은 확정일 월, v0.9.2) · 전표일의 관리 부서
    else if((st.st==='asked'||st.st==='fixed')&&ymOf(st.day||T)===m){const c=cD(ag,st.day||T);R[c].int+=f.amt;ga(c,ag).int+=f.amt;}}
  const tot=z();for(const r of R)for(const k in tot)tot[k]+=r[k];
  let ls=0;for(const [k,s] of L.sale)if(Math.floor(k/1000)===m)ls+=s.amt;const row=L.ma.get(m),acc=n=>row?row[RV.AI[n]]:0;
  const tie=[{k:'sale',nm:'판매액',a:tot.sale,b:ls,src:'판매처별 판매'},{k:'comm',nm:'판매 수수료',a:tot.comm,b:acc(5100),src:'장부 5100'},{k:'diff',nm:'정산 차액 손익',a:tot.diff,b:acc(5910),src:'장부 5910'},{k:'adm',nm:'ADM 수입',a:tot.adm,b:-acc(4400),src:'장부 4400'}];
  tie.forEach(t=>t.ok=Math.abs(t.a-t.b)<1);
  return {m,rows:R.map((r,k)=>Object.assign(r,{c:CC[k].c})),tot,tie,byAg:[...byAg.values()],byAu:[...byAu.values()]};}
/* 월 m의 부서별 전표(손익 계정): 항공권 단위 전표는 판매처의 그 달 관리 부서로, 정산 차액 · ADM은 귀속 규칙대로 붙인다.
   카드 · 결제 수수료와 외환 차손익은 정산 회차의 판매처별 청구액에 비례해 판매처에 붙여 둔 값(L.pl)을 쓴다. 부서를 붙일 수 없는 금액이 남으면 「공통」.
   금액은 장부와 같은 부호(수익 음수 · 비용 양수). 계정마다 부서 합 + 공통 = 장부 */
function ccPL(D,S,L,m){const ACC=RV.ACC,nA=ACC.length,P0=RV.AI[4100],NAG=AG.length,R=CC.map(()=>new Float64Array(nA)),mi=m-L.plm0,led=L.ma.get(m)||new Float64Array(nA),rep=ccRep(D,S,L,m);
  const NP=nA-P0,f0=ymFirst(m),f1=ymLast(m);
  if(mi>=0&&mi<64)for(let ag=0;ag<NAG;ag++){const o=(mi*NAG+ag)*nA;
    if(L.pld&&agMid(ag,m)&&f0>=L.pld0){for(let d=f0;d<=f1;d++){const di=d-L.pld0;if(di>=L.pldN)break;const c=CCI[agD(ag,d)],q=(di*NAG+ag)*NP;for(let a=P0;a<nA;a++)R[c][a]+=L.pld[q+a-P0];}}        // 월 중간에 관리 부서가 바뀐 판매처: 날짜별 손익을 그날의 부서로(v0.14.1)
    else{const c=CCI[agM(ag,m)];for(let a=P0;a<nA;a++)R[c][a]+=L.pl[o+a];}}
  const aD=RV.AI[5910],aM=RV.AI[4400];rep.rows.forEach((r,k)=>{R[k][aD]+=r.diff;R[k][aM]-=r.adm;});
  const com=new Float64Array(nA),sum=new Float64Array(nA);for(let a=P0;a<nA;a++){let s0=0;for(const r of R)s0+=r[a];sum[a]=s0;com[a]=led[a]-s0;}
  const accs=[];for(let a=P0;a<nA;a++)accs.push({a,code:ACC[a][0],nm:ACC[a][1],ty:ACC[a][2]});
  /* 부서 손익 = 수익 − 비용 */
  const pnl=r=>{let v=0;for(let a=P0;a<nA;a++)v-=r[a];return v;};
  return {m,accs,rows:R,com,sum,led,pnl,rep};}
/* 부서별 전표 줄(계정 × 부서, 차변 · 대변)과 회계 시스템 전송 상태. sig = 줄 내용의 지문(전송 뒤 바뀌었는지 확인) */
function ccGl(D,S,L,m){const X=ccPL(D,S,L,m),lines=[];let dr=0,cr=0,h=7;const add=(q,cc,nm,v)=>{v=Math.round(v);if(!v)return;lines.push({code:q.code,acc:q.nm,cc,ccn:nm,dr:v>0?v:0,cr:v<0?-v:0});if(v>0)dr+=v;else cr-=v;const t=q.code+'|'+cc+'|'+v;for(let i=0;i<t.length;i++)h=(Math.imul(h,31)+t.charCodeAt(i))>>>0;};
  for(const q of X.accs){CC.forEach((x,k)=>add(q,x.c,x.nm,X.rows[k][q.a]));add(q,'','공통',X.com[q.a]);}
  const sig=lines.length+':'+h,tie=X.accs.every(q=>Math.abs(X.sum[q.a]+X.com[q.a]-X.led[q.a])<1),closed=RV.isClosed(D,S,m),sent=S.glx&&S.glx[m]||null;
  return {m,X,lines,n:lines.length,dr,cr,sig,tie,closed,sent,st:!sent?(closed?'ready':'open'):!closed?'reopened':sent.sig===sig?'sent':'stale'};}
/* 부서 예산(가상): 월 판매 목표와 할인 · 무상 한도. 기본값(bud0)은 처음 한 번 직전 3개월 실적에서 만들어 저장하고, 고친 값(bud)이 있으면 그 값을 쓴다 */
function ccBudSeed(D,S,L){const g=S.cfg.cc;if(g.bud0)return false;const acc={};for(let m=D.M0-3;m<D.M0;m++)for(const r of ccRep(D,S,L,m).rows){if(CC[CCI[r.c]].t==='H')continue;const a=acc[r.c]=acc[r.c]||{s:0,d:0};a.s+=r.sale;a.d+=r.disc;}
  const o={};for(const c in acc){const h=(+c*7919)%97,s=Math.round(acc[c].s/3*(.94+(h%17)/100)/1e7)*1e7,d=Math.round(acc[c].d/3*(.7+(h%46)/100)/1e6)*1e6;if(s||d)o[c]={s,d};}g.bud0=o;if(!g.bud)g.bud={};return true;}
/* v0.14.1 — 월 m의 예산: 결재한 예산 문서(그 달만 > 그 달부터 계속) > 이전 판에서 직접 고친 값 > 기본값. m을 주지 않으면 문서를 보지 않는다 */
const ccBudOf=(S,c,m)=>{const g=(S.cfg&&S.cfg.cc)||{},a=(g.bud0||{})[c]||{},b=(g.bud||{})[c]||{},r=m!=null&&RV.budAt?RV.budAt(S,c,m):null;if(r)return {s:r.s,d:r.d,own:true,doc:r.id,scope:r.scope};return {s:b.s!=null?b.s:a.s||0,d:b.d!=null?b.d:a.d||0,own:b.s!=null||b.d!=null};};
/* 월 m의 예산 대비 실적. 진도율 = 그 달의 지난 일수 ÷ 그 달 일수(지난 달은 1). 한도 사용률 100% 이상 = 초과, 80% 이상 = 주의 */
function ccBudRep(D,S,L,m){const R=ccRep(D,S,L,m),f0=ymFirst(m),f1=ymLast(m),prog=D.T>=f1?1:D.T<f0?0:(D.T-f0+1)/(f1-f0+1),rows=[];let ts=0,ta=0,td=0,tu=0,over=0,warn=0;
  for(const r of R.rows){const x=CC[CCI[r.c]];if(x.t==='H')continue;const b=ccBudOf(S,r.c,m);if(!b.s&&!b.d&&!r.sale&&!r.disc)continue;const st=b.d?(r.disc>=b.d?2:r.disc>=b.d*.8?1:0):r.disc>0?3:0;if(st===2)over++;else if(st===1)warn++;
    rows.push({c:r.c,s:b.s,sale:r.sale,sr:b.s?r.sale/b.s:null,d:b.d,disc:r.disc,dr:b.d?r.disc/b.d:null,st,own:b.own,doc:b.doc});ts+=b.s;ta+=b.s?r.sale:0;td+=b.d;tu+=b.d?r.disc:0;}
  return {m,prog,rows,tot:{s:ts,sale:ta,d:td,disc:tu},over,warn,rep:R};}
Object.assign(RV,{CC,CCI,CCT,ccOfAg,ccOfAgM,ccOfAgD,ccNm,ccTag,ccOfAuth,ccParse,ccRep,ccSync,ccCheck,ccUsed,ccPL,ccAgSet,ccAgHist,ccGl,ccBudSeed,ccBudOf,ccBudRep,ccAgc:AGC,ccUnit:c=>UNITC.has(c)});
})(typeof window!=='undefined'?window:globalThis);
