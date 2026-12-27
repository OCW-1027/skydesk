/* SkyDesk Revenue — 기준 정보 · 가상 자료 생성 (v0.2)
   모든 자료는 가상(가상 항공사 벨라에어 · 제휴 항공사 · 여행사 · 승객 · 요율 모두 데모용 값) — 실제 회사 자료는 포함하지 않음.
   날짜 = 2000-01-01부터의 일 수(정수), 금액 = 원(정수)
   항공권 한 장 = 한 줄, 쿠폰은 최대 4장(이원 · 타사 연결 왕복) */
(function(G){
'use strict';
const RV=G.RV=G.RV||{};
const D0=Date.UTC(2000,0,1);
const dnum=s=>Math.round((Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))-D0)/864e5);
const dstr=n=>new Date(D0+n*864e5).toISOString().slice(0,10);
const NT=16000,YMT=new Int32Array(NT),MDT=new Int16Array(NT);for(let n=0;n<NT;n++){const d=new Date(D0+n*864e5);YMT[n]=d.getUTCFullYear()*12+d.getUTCMonth();MDT[n]=(d.getUTCMonth()+1)*100+d.getUTCDate();}   // 날짜 → 월 · 월일 표(속도)
const ymOf=n=>n>=0&&n<NT?YMT[n]:(d=>d.getUTCFullYear()*12+d.getUTCMonth())(new Date(D0+n*864e5));
const ymStr=m=>Math.floor(m/12)+'-'+String(m%12+1).padStart(2,'0');
const ymFirst=m=>Math.round((Date.UTC(Math.floor(m/12),m%12,1)-D0)/864e5);
const ymLast=m=>ymFirst(m+1)-1;
const dowOf=n=>(n+6)%7;                      // 0 = 일요일
const mdOf=n=>n>=0&&n<NT?MDT[n]:(d=>(d.getUTCMonth()+1)*100+d.getUTCDate())(new Date(D0+n*864e5));
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return (n^n>>>16)>>>0;};
const r100=v=>Math.round(v/100)*100;
Object.assign(RV,{dnum,dstr,ymOf,ymStr,ymFirst,ymLast,dowOf,mdOf,rng,hash});

/* ── 기준 정보 ── */
const AP={ICN:{c:'KR',nm:'인천'},NRT:{c:'JP',nm:'도쿄(나리타)'},KIX:{c:'JP',nm:'오사카(간사이)'},FUK:{c:'JP',nm:'후쿠오카'},PVG:{c:'CN',nm:'상하이(푸둥)'},
  BKK:{c:'TH',nm:'방콕'},DAD:{c:'VN',nm:'다낭'},SIN:{c:'SG',nm:'싱가포르'},SYD:{c:'AU',nm:'시드니'},LAX:{c:'US',nm:'로스앤젤레스'},JFK:{c:'US',nm:'뉴욕'},FRA:{c:'DE',nm:'프랑크푸르트'},CDG:{c:'FR',nm:'파리'},
  SEA:{c:'US',nm:'시애틀'},DEN:{c:'US',nm:'덴버'},BOS:{c:'US',nm:'보스턴'},MAD:{c:'ES',nm:'마드리드'},FCO:{c:'IT',nm:'로마'},HKT:{c:'TH',nm:'푸껫'}};
const CTRY={KR:'한국',JP:'일본',CN:'중국',TH:'태국',VN:'베트남',SG:'싱가포르',AU:'호주',US:'미국',DE:'독일',FR:'프랑스',ES:'스페인',IT:'이탈리아'};
const CONT={AS:'아시아',OC:'대양주',NA:'미주',EU:'유럽'},CONTS=['AS','OC','NA','EU'];
/* 노선(인천 기점): dw = 운항 요일(비트 0 = 일요일) */
const ROUTES=[
  {b:'NRT',cont:'AS',sub:'일본',  km:1260, seats:189,base:158000,f:[201,202],lf:.86,ko:.62,ac:'B737-8',  dw:127},
  {b:'KIX',cont:'AS',sub:'일본',  km:870,  seats:189,base:142000,f:[203,204],lf:.88,ko:.68,ac:'B737-8',  dw:127},
  {b:'FUK',cont:'AS',sub:'일본',  km:570,  seats:189,base:118000,f:[205,206],lf:.84,ko:.72,ac:'B737-8',  dw:127},
  {b:'PVG',cont:'AS',sub:'중국',  km:880,  seats:189,base:146000,f:[211,212],lf:.80,ko:.55,ac:'B737-8',  dw:127},
  {b:'BKK',cont:'AS',sub:'동남아',km:3720, seats:347,base:268000,f:[301,302],lf:.80,ko:.80,ac:'A330-300',dw:127},
  {b:'DAD',cont:'AS',sub:'동남아',km:3030, seats:189,base:236000,f:[303,304],lf:.85,ko:.93,ac:'B737-8',  dw:127},
  {b:'SIN',cont:'AS',sub:'동남아',km:4630, seats:189,base:298000,f:[305,306],lf:.80,ko:.60,ac:'B737-8',  dw:43},
  {b:'SYD',cont:'OC',sub:'호주',  km:8320, seats:290,base:520000,f:[401,402],lf:.78,ko:.66,ac:'B787-9',  dw:84},
  {b:'LAX',cont:'NA',sub:'미국',  km:9610, seats:347,base:640000,f:[501,502],lf:.78,ko:.60,ac:'A330-300',dw:107},
  {b:'JFK',cont:'NA',sub:'미국',  km:11090,seats:290,base:760000,f:[503,504],lf:.78,ko:.58,ac:'B787-9',  dw:84},
  {b:'FRA',cont:'EU',sub:'독일',  km:8560, seats:290,base:610000,f:[601,602],lf:.77,ko:.62,ac:'B787-9',  dw:42},
  {b:'CDG',cont:'EU',sub:'프랑스',km:8980, seats:290,base:630000,f:[603,604],lf:.78,ko:.68,ac:'B787-9',  dw:21}];
const ops=(rt,day)=>(ROUTES[rt].dw>>dowOf(day))&1;
/* 제휴 항공사와 타사 운항 구간(가상): isc = 타사 구간 판매 수수료율 · 연결 운송 수수료율 */
const PRT=[null,{id:'AU',nm:'오로라 에어',kind:'인터라인',isc:.09,cont:'NA',pro:'MPA'},{id:'CS',nm:'카스텔 항공',kind:'인터라인',isc:.09,cont:'EU',pro:'SPA'},{id:'SW',nm:'시암 윙즈',kind:'공동운항',isc:.15,cont:'AS',pro:'SPA'}];
const OSEG=[{p:1,a:'LAX',b:'SEA',km:1540,base:92000,tx:9000,f:[7101,7102]},{p:1,a:'LAX',b:'DEN',km:1390,base:88000,tx:9000,f:[7103,7104]},{p:1,a:'JFK',b:'BOS',km:300,base:64000,tx:9000,f:[7111,7112]},
  {p:2,a:'FRA',b:'MAD',km:1420,base:98000,tx:21000,f:[7201,7202]},{p:2,a:'CDG',b:'FCO',km:1100,base:91000,tx:24000,f:[7203,7204]},
  {p:3,a:'BKK',b:'HKT',km:690,base:58000,tx:6000,f:[5301,5302],cs:1}];
const PIN={LAX:1,JFK:1,FRA:2,CDG:2,BKK:3};       // 이 공항에서 우리 편으로 갈아타는 승객을 보내는 제휴 항공사
/* 구간 번호: 자사 = 노선 × 2 + 방향(0 인천 출발 · 1 인천 도착), 타사 = 100 + 타사 구간 × 2 + 방향 */
function segInfo(sg){if(sg<100){const rt=sg>>1,leg=sg&1,r=ROUTES[rt];return {own:1,rt,leg,org:leg?r.b:'ICN',dst:leg?'ICN':r.b,flt:r.f[leg],km:r.km,p:0,cs:0};}
  const os=(sg-100)>>1,leg=sg&1,o=OSEG[os];return {own:0,os,leg,org:leg?o.b:o.a,dst:leg?o.a:o.b,flt:o.f[leg],km:o.km,p:o.p,cs:o.cs||0};}
// 예약 등급: br = 운임 종류(F 플렉스 · S 스탠다드 · L 라이트 · G 단체 · X 무상 · 우대)
const CLS=[{c:'Y',br:'F',k:1.90},{c:'B',br:'F',k:1.60},{c:'M',br:'S',k:1.32},{c:'H',br:'S',k:1.16},{c:'K',br:'S',k:1.00},
  {c:'Q',br:'L',k:.86},{c:'V',br:'L',k:.74},{c:'N',br:'L',k:.62},{c:'G',br:'G',k:.78},{c:'X',br:'X',k:0}];
const BRN={F:'플렉스',S:'스탠다드',L:'라이트',G:'단체',X:'무상 · 우대'};
const PTN=['성인','소아','유아'],PTC=['ADT','CHD','INF'],PTF=[1,.75,.10];
const SMN=['개인','단체','이원(인천 환승)','타사 연결','타사 발권'];
const CUR=['KRW','JPY','CNY','THB','USD','SGD','AUD','EUR'],CURU=[100,100,10,10,1,1,1,1];
const POSL=['KR','JP','CN','TH','VN','SG','AU','US','DE','FR'],POSI={};POSL.forEach((p,i)=>POSI[p]=i);
const CUR_OF={KR:0,JP:1,CN:2,TH:3,VN:4,SG:5,AU:6,US:4,DE:7,FR:7};
const FXB=[1,8.95,188,38.2,1368,1010,890,1470],FXS=[0,.5,6,2.4,64,30,28,50];
function fxOf(cur,m){if(!cur)return 1;const h=(hash(m*7+cur)%1000)/1000;return +(FXB[cur]+h*FXS[cur]).toFixed(cur===1?2:1);}
// 성수기 구분: P 성수기(×1.25) · L 비수기(×0.90) · S 평수기
function seasOf(day){const md=mdOf(day),mo=Math.floor(md/100);if(md<=105||(md>=720&&md<=820)||md>=1220)return 'P';if(mo===3||mo===6||mo===11)return 'L';return 'S';}
const SEAK={P:1.25,S:1,L:.9},SEAN={P:'성수기',S:'평수기',L:'비수기'};
/* 운임: 외화 판매는 발권 월 환율로 환산해 통화 단위로 올림한 뒤 원화로 환산 */
/* v0.15.0(R30-03): 환율(소수 둘째 자리까지)을 100배 정수로 바꿔 올림 단위 수를 정수 계산 — 원화 기준액이 정확히 단위 경계일 때 한 단위 더 올라가던 부동소수점 오차 제거 */
const fareAmt=(base,cur,im)=>{if(!cur)return base;const f100=Math.round(fxOf(cur,im)*100),u=CURU[cur],q=u*f100,n=Math.floor((Math.round(base)*100+q-1)/q);return Math.round(n*q/100);};
function pubFare(rt,ci,day,pt,cur,im){return fareAmt(r100(ROUTES[rt].base*CLS[ci].k*SEAK[seasOf(day)]*PTF[pt]),cur,im);}
const THRU=.82;      // 이원(통과) 운임 = 두 구간 공시 운임 합의 82%
function thruFare(ra,rb,ci,day,pt,cur,im){return fareAmt(r100((ROUTES[ra].base+ROUTES[rb].base)*THRU*CLS[ci].k*SEAK[seasOf(day)]*PTF[pt]),cur,im);}
function oalFare(os,ci,pt,cur,im){return fareAmt(r100(OSEG[os].base*CLS[ci].k*PTF[pt]),cur,im);}
const SPAK=.78;      // 타사 발권 승객의 자사 구간 정산 요율(협정)
function spaFare(rt,day,pt){return r100(ROUTES[rt].base*SPAK*SEAK[seasOf(day)]*PTF[pt]);}
/* v0.15.0 — 운임 배분(가상 협정). 제휴 항공사마다 배분 기준(pro)을 둔다: SPA = 특별 배분 협정(타사 구간 정액 · 자사 구간 정률 78%), MPA = 다자간 배분 협정(통운임을 구간 배분 계수 PF 비례로 나눔).
   PF는 실제 공시 값이 아닌 가상 계수(거리의 0.75제곱 비례, 10 단위) — 짧은 구간일수록 거리보다 큰 몫을 받는 성질만 흉내 낸다.
   MPA 통운임 = (자사 구간 기준 운임 + 타사 구간 기준 운임) × 90% × 등급 × 시즌 × 승객 유형. 타사 몫 = 통운임 × PF 비례(원 단위 반올림), 자사 몫 = 나머지. */
const THRU2=.90,pfOf=km=>Math.round(4.45*Math.pow(km,.75)/10)*10;
function conFare(rt,os,ci,day,pt,cur,im){const o=OSEG[os];      // 자사 발권 · 타사 연결(한 방향): {tf 통과 운임, own 자사 몫, oal 타사 몫, basis}
  if(PRT[o.p].pro==='MPA'){const tf=fareAmt(r100((ROUTES[rt].base+o.base)*THRU2*CLS[ci].k*SEAK[seasOf(day)]*PTF[pt]),cur,im),a=pfOf(ROUTES[rt].km),b=pfOf(o.km),oal=Math.round(tf*b/(a+b));return {tf,own:tf-oal,oal,basis:'MPA',pf:[a,b]};}
  const own=pubFare(rt,ci,day,pt,cur,im),oal=oalFare(os,ci,pt,cur,im);return {tf:own+oal,own,oal,basis:'SPA'};}
const feedOf=(pnr,rt,p)=>{const l=[];OSEG.forEach((o,k)=>{if(o.p===p&&o.a===ROUTES[rt].b)l.push(k);});return l.length?l[hash(pnr*13+rt)%l.length]:-1;};      // 타사 발권 승객이 타고 온 타사 구간(가상 — 수신 자료의 운임 계산란에 해당)
function inFare(rt,p,pnr,day,pt){const fs=PRT[p].pro==='MPA'?feedOf(pnr,rt,p):-1;      // 타사 발권 승객의 자사 구간 몫
  if(fs>=0){const o=OSEG[fs],tf=r100((ROUTES[rt].base+o.base)*THRU2*SEAK[seasOf(day)]*PTF[pt]),a=pfOf(ROUTES[rt].km),b=pfOf(o.km),oal=Math.round(tf*b/(a+b));return {tf,own:tf-oal,oal,basis:'MPA',pf:[a,b],fs};}
  return {own:spaFare(rt,day,pt),basis:'SPA',fs:-1};}
function yqOf(rt,im,pt){if(pt===2)return 0;const v=16800+1400*(hash(im*13+5)%8),km=ROUTES[rt].km;return km<2000?v:r100(v*(km<6000?2.1:4.2));}
const TAX={KR:[['KR1','공항이용료',17000],['KR2','출국납부금',7000]],JP:[['JP1','여객시설사용료',24500],['JP2','국제관광여객세',9200]],CN:[['CN1','공항건설비',17500]],
  TH:[['TH1','여객서비스료',27400]],VN:[['VN1','여객서비스료',24800],['VN2','보안검색료',2700]],SG:[['SG1','여객서비스 · 보안료',52000],['SG2','공항개발부담금',11000]],
  AU:[['AU1','출국세',63000],['AU2','여객서비스료',42000]],US:[['US1','국제선 출발세',29800],['US2','보안료',7800],['US3','공항시설이용료',6300]],
  DE:[['DE1','항공교통세',88000],['DE2','여객서비스료',41000]],FR:[['FR1','연대세',9500],['FR2','공항세',38000],['FR3','민간항공세',12500]]};
const taxOf=(ap,pt)=>pt===2?0:TAX[AP[ap].c].reduce((s,x)=>s+x[2],0);
// 변경 · 환불 · 노쇼 수수료(원) — 거리 구분: 0 단거리(2,000km 미만) · 1 중거리 · 2 장거리(6,000km 이상). 데모용 값
const regI=rt=>{const km=ROUTES[rt].km;return km<2000?0:km<6000?1:2;},REGN=['단거리','중거리','장거리'];
const FEE_CHG={F:[0,0,0],S:[20000,30000,60000],L:[40000,60000,120000],G:[50000,70000,150000],X:[0,0,0]};
const FEE_RF={F:[0,0,10000,20000],S:[10000,20000,30000,45000],L:[20000,35000,50000,70000],G:[30000,50000,80000,80000],X:[0,0,0,0]},RFK=[1,1.5,2.5];
const FEE_NS={F:[30000,50000,100000],S:[50000,80000,150000],L:[50000,80000,150000],G:[50000,80000,150000],X:[0,0,0]};
const RFB=['출발 61일 전까지','출발 31 ~ 60일 전','출발 8 ~ 30일 전','출발 7일 전 ~ 출발 후'];
const rfBucket=dd=>dd>=61?0:dd>=31?1:dd>=8?2:3;
const expChg=(rg,ci)=>FEE_CHG[CLS[ci].br][rg];
const expRf=(rg,ci,dd,fare)=>Math.min(fare,Math.round(FEE_RF[CLS[ci].br][rfBucket(dd)]*RFK[rg]));
const expNs=(rg,ci)=>FEE_NS[CLS[ci].br][rg];
const WVN=['','운항 변경(결항 · 지연)','사망 · 질병','본사 승인'];
const ADMFEE={fare:50000,etc:15000};      // ADM 행정 수수료(건당, 데모용 값)

/* 정산처: cyc D 매일 · W 주(월~일) · P 월 4회(1~7 · 8~15 · 16~23 · 24~말일), due = 마감 후 입금까지 일 수, fee = 수수료율 */
const ENT=[{id:'BSPKR',nm:'BSP 한국',cyc:'P',due:8,fee:0,grp:'BSP'},{id:'BSPJP',nm:'BSP 일본',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},{id:'BSPCN',nm:'BSP 중국',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},
  {id:'BSPTH',nm:'BSP 태국',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},{id:'BSPSG',nm:'BSP 싱가포르',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},{id:'BSPAU',nm:'BSP 호주',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},
  {id:'ARC',nm:'ARC 미국',cyc:'W',due:7,fee:0,grp:'BSP',fx:1},{id:'BSPDE',nm:'BSP 독일',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},{id:'BSPFR',nm:'BSP 프랑스',cyc:'P',due:8,fee:0,grp:'BSP',fx:1},
  {id:'CARD',nm:'국내 카드사',cyc:'D',due:3,fee:.021,grp:'카드'},{id:'EASY',nm:'간편결제',cyc:'D',due:2,fee:.026,grp:'카드'},{id:'PG',nm:'해외 카드(PG)',cyc:'W',due:6,fee:.034,grp:'카드'},
  {id:'API',nm:'제휴 판매사(API)',cyc:'W',due:5,fee:0,grp:'판매사'},{id:'GSA',nm:'베트남 총판(GSA)',cyc:'W',due:7,fee:0,grp:'판매사',fx:1},{id:'CASH',nm:'본사 · 지점 수납(현금 · 계좌이체)',cyc:'D',due:1,fee:0,grp:'현금'},
  {id:'ICH',nm:'타사 정산(ICH)',cyc:'M',due:25,fee:0,grp:'타사'},
  {id:'GV',nm:'전자 상품권(잔액 차감)',cyc:'D',due:0,fee:0,grp:'상품권'}];      // v0.15.0 — 상품권 결제분은 회차 · 입금 없이 발권 시 상품권 선수금에서 차감
const EI={};ENT.forEach((e,i)=>EI[e.id]=i);
/* 판매처: t = D 직판 · B BSP 여행사 · G 총판 · A 제휴 판매사(API) · O 타사 발권, cm = 계약 수수료율(%), br = 판매 부서(판매 보고 DSR 대상: 본사 발권 · 예약센터 · 지점), cur = 부서 통화 — 이름 · 코드 모두 가상 */
const AG=[{id:'WEB',nm:'홈페이지',t:'D'},{id:'APP',nm:'모바일 앱',t:'D'},{id:'HQT',nm:'본사 발권 카운터',t:'D',man:1,br:'HQ',pos:'KR'},{id:'CTR',nm:'본사 예약센터',t:'D',man:1,br:'SEL',pos:'KR'},{id:'APT',nm:'인천공항지점',t:'D',man:1,br:'ICN',pos:'KR'}];
[['NRT','도쿄지점'],['KIX','오사카지점'],['FUK','후쿠오카지점'],['PVG','상하이지점'],['BKK','방콕지점'],['SIN','싱가포르지점'],['SYD','시드니지점'],['LAX','로스앤젤레스지점'],['JFK','뉴욕지점'],['FRA','프랑크푸르트지점'],['CDG','파리지점']]
  .forEach(x=>AG.push({id:'BR-'+x[0],nm:x[1],t:'D',man:1,br:x[0],pos:AP[x[0]].c}));
const mkB=(pos,ent,pre,list)=>list.forEach((x,i)=>AG.push({id:pre+String(1001+i*37),nm:x[0],t:'B',pos,ent,cm:x[1]}));
mkB('KR','BSPKR','9910',[['가온누리투어',0],['별하여행',0],['도담항공여행',3],['라온제나투어',0],['마루한여행사',3],['새늘트래블',0],['아라솔투어',5],['온새로여행',0],['은가비항공',3],['초롱별투어',0],['푸르내여행',0],['한울림트래블',5]]);
mkB('JP','BSPJP','9920',[['아오바 투어리스트',5],['미나토 트래블',5],['사쿠라자카 여행',7],['유키하나 투어',5],['하루카제 에어서비스',7]]);
mkB('CN','BSPCN','9925',[['화롄 국제여행',5],['둥팡 스카이 트래블',5],['진차오 항공서비스',7]]);
mkB('TH','BSPTH','9930',[['시암 로터스 트래블',5],['차오프라야 투어',5],['방남 홀리데이',5]]);
mkB('SG','BSPSG','9935',[['머라이언 트래블',3],['오차드 홀리데이',5]]);
mkB('AU','BSPAU','9945',[['서던크로스 트래블',5],['하버브리지 투어',5]]);
mkB('US','ARC','9950',[['퍼시픽 게이트 트래블',3],['빅애플 에어서비스',5],['골든스테이트 투어',3]]);
mkB('DE','BSPDE','9960',[['라인마인 라이제',5],['슈바르츠발트 투어',5]]);
mkB('FR','BSPFR','9965',[['센 보야주',5],['리옹 에투알 트래블',5]]);
AG.push({id:'99400401',nm:'한강 에어 서비스(다낭 총판)',t:'G',pos:'VN',ent:'GSA',cm:8});
[['트립온',2],['플라이모아',2],['에어하루',2]].forEach((x,i)=>AG.push({id:'API'+(i+1),nm:x[0],t:'A',ent:'API',cm:x[1]}));
for(let p=1;p<PRT.length;p++)AG.push({id:'OAL-'+PRT[p].id,nm:PRT[p].nm,t:'O',ent:'ICH',p});
/* v0.15.0 — 항공권 외 수입원(t = X): 손익을 부서에 귀속시키기 위한 자리. 항공권 자료에는 나오지 않는다 */
AG.push({id:'CGO',nm:'화물 판매(CASS · 해외 총판)',t:'X'},{id:'FFP',nm:'마일리지 프로그램',t:'X'});
AG.forEach(a=>{if(a.br)a.cur=CUR_OF[a.pos];});
const AGT={D:'직판',B:'BSP 여행사',G:'총판(GSA)',A:'제휴 판매사(API)',O:'타사 발권',X:'항공권 외'};
const agIdx=f=>AG.map((a,i)=>f(a)?i:-1).filter(i=>i>=0);
const AGS={B:{},API:agIdx(a=>a.t==='A'),GSA:agIdx(a=>a.t==='G'),BR:{},O:[],BRL:agIdx(a=>a.br)};
POSL.forEach(p=>AGS.B[p]=agIdx(a=>a.t==='B'&&a.pos===p));AG.forEach((a,i)=>{if(a.br)AGS.BR[a.br]=i;if(a.t==='O')AGS.O[a.p]=i;});
AGS.KRB=AGS.B.KR;AGS.JPB=AGS.B.JP;AGS.CGO=AG.findIndex(a=>a.id==='CGO');AGS.FFP=AG.findIndex(a=>a.id==='FFP');

/* 승인 번호: 단체 · 프로모션 · 상용 · 임직원 우대 — 조건(등급 · 대륙/노선 · 판매처 · 탑승 기간)과 승인 운임 */
function mkAuth(T){const m0=ymFirst(ymOf(T));return [null,
  {id:'GV-AS-26',nm:'아시아 단체 운임',cc:'AG',cls:'G',conts:['AS'],agt:'BG',k:.78,from:m0-200,to:m0+400},
  {id:'GV-LH-26',nm:'장거리 단체 운임',cc:'AG',cls:'G',conts:['OC','NA','EU'],agt:'B',k:.74,from:m0-200,to:m0+400},
  {id:'PR-KIX-11',nm:'오사카 특가 프로모션',cc:'1010',cls:'N',rt:1,agt:'BA',k:.53,from:m0-45,to:m0-12},
  {id:'CP-0412',nm:'상용 계약 운임',cc:'1020',cls:'MH',agt:'B',ag:AGS.KRB[2],kk:.92,from:m0-200,to:m0+400},
  {id:'ST-FOC',nm:'임직원 우대 항공권',cc:'4030',cls:'X',agt:'D',k:0,from:m0-400,to:m0+400,emb:1}];}
function authOk(A,rt,ci,ag,day){ // 조건 위반 사유('' = 정상) — 어긋난 조건을 모두 적는다
  const w=[];if(!A.cls.includes(CLS[ci].c))w.push('등급');if(A.conts&&!A.conts.includes(ROUTES[rt].cont))w.push('지역');if(A.rt!=null&&A.rt!==rt)w.push('노선');
  if(!A.agt.includes(AG[ag].t)||(A.ag!=null&&A.ag!==ag))w.push('판매처');if(day<A.from||day>A.to)w.push('탑승 기간');else if(A.emb&&seasOf(day)==='P')w.push('성수기 사용 제한');return w.join(' · ');}
function authFare(A,rt,ci,day,pt,cur,im){if(A.kk)return Math.round(pubFare(rt,ci,day,pt,cur,im)*A.kk/100)*100;if(!A.k)return 0;
  return fareAmt(r100(ROUTES[rt].base*A.k*SEAK[seasOf(day)]*PTF[pt]),cur,im);}

Object.assign(RV,{AP,CTRY,CONT,CONTS,ROUTES,ops,PRT,OSEG,segInfo,CLS,BRN,PTN,PTC,PTF,SMN,CUR,CURU,POSL,POSI,fxOf,seasOf,SEAK,SEAN,fareAmtX:fareAmt,pubFare,thruFare,oalFare,spaFare,THRU,SPAK,THRU2,pfOf,conFare,inFare,feedOf,yqOf,TAX,taxOf,
  regI,REGN,FEE_CHG,FEE_RF,FEE_NS,RFK,RFB,rfBucket,expChg,expRf,expNs,WVN,ADMFEE,ENT,EI,AG,AGT,AGS,authOk,authFare});

/* 미등록 승인 번호(v0.7, 가상): 최근 4주 단체 발권분을 판매처별 승인 번호로 나눈다 — 영업이 발행했으나 수입관리에 아직 미등록 번호.
   생성 난수를 쓰지 않으므로 기존 자료의 금액은 달라지지 않는다. 등록하면 드러나는 조건 위반 3종을 심는다: 탑승 기간 · 발권 한도 · 다른 판매처 사용.
   D.AUTH[6..] = {id, seed, pend, tr(영업이 정한 조건)} · D.avio = 등록 후 적발될 건(1 조건 위반 · 2 승인 운임 미달) · D.AUTHQ = 결재 대기 중인 기안 1건 */
function seedAuth(D){const T=D.T,cut=T-28,AUTH=D.AUTH,by=new Map(),V=RV.VIO,odk=(k,i)=>D.od[k][i]||D.dd[k][i],lastD=i=>{const a=odk(0,i);return D.ow[i]?a:Math.max(a,odk(D.nc[i]>>1,i));};
  D.avio=new Uint8Array(D.n);D.AUTHQ=[];D.AUTHB=AUTH.length;
  for(let i=0;i<D.n;i++){const a=D.au[i];if((a!==1&&a!==2)||D.iss[i]<cut||D.old[i]||D.it[i]!==0)continue;const k=D.ag[i]*4+a;let g=by.get(k);if(!g){g={ag:D.ag[i],a,ix:[]};by.set(k,g);}g.ix.push(i);}
  const gs=[...by.values()].sort((x,y)=>y.ix.length-x.ix.length||x.ag-y.ag||x.a-y.a),top=gs.slice(0,9),rest=gs.slice(9),cs=dstr(cut),ym=cs.slice(2,4)+cs.slice(5,7);
  top.forEach((g,j)=>{const k=AUTH.length,P=AUTH[g.a],ix=g.ix.slice();
    if(j===5){const dn=rest.filter(r=>r.a===g.a).pop();if(dn){const p0=D.pnr[dn.ix[0]];for(const i of dn.ix)if(D.pnr[i]===p0){ix.push(i);D.avio[i]|=1;}}}      // 다른 판매처의 단체 1팀이 이 번호로 발권
    let mx=0,mn=1e9,i0=1e9;for(const i of ix){const a=odk(0,i),b=lastD(i);if(b>mx)mx=b;if(a<mn)mn=a;if(D.iss[i]<i0)i0=D.iss[i];D.au[i]=k;if(D.vio[i]&V.fare){D.vio[i]&=~V.fare;D.avio[i]|=2;}}
    const n=ix.length,tr={id:'GV-'+ym+'-'+(101+j*4),ty:'GV',nm:AG[g.ag].nm+(g.a===1?' 아시아':' 장거리')+' 단체',cls:'G',conts:P.conts.slice(),agt:AG[g.ag].t,ag:g.ag,cc:RV.ccOfAg?RV.ccOfAg(g.ag):'AG',k:P.k,from:Math.min(mn,cut)-3,to:mx+30,max:Math.ceil((n+20)/10)*10,day:i0-2};
    if(j===1){tr.to=mx-1;for(const i of ix)if(lastD(i)>tr.to)D.avio[i]|=1;}                                                                              // 탑승 기간 밖 1팀
    if(j===3){tr.max=n-3;ix.sort((x,y)=>D.iss[x]-D.iss[y]||x-y).slice(tr.max).forEach(i=>D.avio[i]|=1);}                                                    // 발권 한도 초과 3장
    AUTH.push({id:tr.id,seed:1,pend:1,tr});
    if(j===2)D.AUTHQ.push({rid:'AR-'+ym+'-031',k,by:'u9',day:tr.day,why:'단체 시리즈 계약분 — 판매처에 번호를 우선 안내한 뒤 기안을 상신한 건입니다.'});});
  D.AUTH0=AUTH.length;}
/* ── 가상 자료 생성 ── */
const C32=['pnr','pk','iss','cm','pd','cg','cgf','rf','rfp','nsp','adc'],C16=['ag','vio'],
  C8=['px','pt','age','ent','cur','pos','rt','dir','ow','nc','it','sm','ci','au','wv','cgk','rfs','ns','hold','old','oal','x'],
  K32=['dd','od','ff','qq','tt','aa'];        // 쿠폰별: 탑승일 · 변경 전 탑승일 · 운임 · 유류할증료 · 세금 · 부가서비스 (+ sg 구간)
RV.VIO={fare:1,chd:2,yq:4,tax:8,comm:16,chg:32,rf:64,ns:128,dup:256,pay:512,auth:1024,foc:2048,adc:4096};
/* v0.15.0 — 탑승일 변경 시 운임 차액(기대액): 새 탑승일의 공시 운임 − 원래 탑승일의 공시 운임(같은 등급 · 발권 월 환율). 높아질 때만 받고 낮아져도 돌려주지 않는다(가상 규정).
   제외: 면제 사유가 있는 변경, 승인 번호 운임(계약 조건에 따름), 무상 · 이월분, 바뀐 쪽 첫 구간이 타사 운항, MPA 통운임 항공권(통운임 재계산은 범위 밖) */
function expAdc(D,i){if(!D.cg[i]||D.wv[i]||D.au[i]||D.old[i]||D.it[i]===3||D.ci[i]===9)return 0;
  const nc=D.nc[i],h=D.ow[i]?nc:nc>>1,k0=D.cgk[i]===1?0:h;if(D.sg[k0][i]>=100)return 0;
  const o=D.od[k0][i],n=D.dd[k0][i],it=D.it[i],rt=D.rt[i],ci=D.ci[i],pt=D.pt[i],cur=D.cur[i],im=ymOf(D.iss[i]),x=D.x[i];
  if(it===2&&PRT[OSEG[x].p].pro==='MPA')return 0;
  const f=d=>it===1?thruFare(rt,x,ci,d,pt,cur,im):pubFare(rt,ci,d,pt,cur,im);return Math.max(0,f(n)-f(o));}
RV.expAdc=expAdc;
RV.docReg=(D,i)=>{let g=0;for(let k=0;k<D.nc[i];k++){const s=D.sg[k][i];if(s<100){const x=regI(s>>1);if(x>g)g=x;}}return g;};
function gen(todayStr,seed){
  const T=dnum(todayStr),M0=ymOf(T),F0=ymFirst(M0-3),R=rng(seed||7741),V=RV.VIO,AUTH=mkAuth(T);
  const G0=F0-21,CAP=560000,D={n:0,T,M0,F0,G0,AUTH};     // 생성은 3주 앞에서 시작(첫 달 귀국편 반영)
  C32.forEach(c=>D[c]=new Int32Array(CAP));C16.forEach(c=>D[c]=new Int16Array(CAP));C8.forEach(c=>D[c]=new Int8Array(CAP));
  D.sg=[];K32.forEach(c=>D[c]=[]);for(let k=0;k<4;k++){D.sg[k]=new Int16Array(CAP);K32.forEach(c=>D[c][k]=new Int32Array(CAP));}
  const exp=m=>-Math.log(1-R())*m,ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[Math.floor(R()*a.length)];
  const wpick=w=>{let u=R()*w.reduce((s,x)=>s+x[1],0);for(const x of w){u-=x[1];if(u<=0)return x[0];}return w[w.length-1][0];};
  const NDAY=T+430-G0,load=new Int16Array(ROUTES.length*2*NDAY);
  const lix=(sg,day)=>sg*NDAY+(day-G0),inR=day=>day>=G0&&day-G0<NDAY;
  const nextOp=(rts,d)=>{for(let k=0;k<8;k++){let ok=1;for(const r of rts)if(!ops(r,d+k)){ok=0;break;}if(ok)return d+k;}return -1;};
  let pnrSeq=1000;
  const seaLF=d=>({P:1.06,S:1,L:.93})[seasOf(d)],dwLF=d=>[1.04,.95,.93,.96,1,1.06,1.05][dowOf(d)];
  const OSA={};OSEG.forEach((o,k)=>(OSA[o.a]=OSA[o.a]||[]).push(k));
  function chanOf(pos,st){ // 판매처
    const w=pos==='KR'?[['WEB',33],['APP',22],['CTR',4],['HQT',1.6],['APT',1.6],['API',8.8],['B',29]]:pos==='JP'?[['WEB',21],['APP',8],['BR',7],['API',10],['B',54]]:pos==='CN'?[['WEB',12],['BR',6],['API',15],['B',67]]
      :pos==='TH'?[['WEB',20],['BR',7],['API',10],['B',63]]:pos==='VN'?[['WEB',15],['B',85]]:[['WEB',29],['APP',5],['BR',7],['API',16],['B',43]];
    const k=wpick(w);if(k==='B')return pick(AGS.B[pos].length?AGS.B[pos]:AGS.GSA);if(k==='API')return pick(AGS.API);if(k==='BR')return AGS.BR[st]!=null?AGS.BR[st]:0;return AG.findIndex(a=>a.id===k);}
  function entOf(ag,pos){const a=AG[ag];if(a.ent)return EI[a.ent];if(a.id==='CTR'){const u=R();return u<.16?EI.CASH:u<.84?EI.CARD:EI.PG;}if(a.man)return R()<.5?EI.CASH:pos==='KR'?EI.CARD:EI.PG;
    if(pos==='KR'){const u=R();return u<.66?EI.CARD:u<.88?EI.EASY:EI.PG;}return R()<.85?EI.PG:EI.CARD;}
  function clsOf(lead,grp){if(grp)return 8;const early=lead>45?1:lead>20?.5:0;
    return wpick([[0,2+2*(1-early)],[1,4+3*(1-early)],[2,8],[3,11],[4,15],[5,16+6*early],[6,14+10*early],[7,9+12*early]]);}
  function addDoc(o,segs,F,Q,TX,AN){const i=D.n++;if(i>=CAP)throw new Error('자료 한도 초과');for(const k in o)D[k][i]=o[k];
    for(let k=0;k<segs.length;k++){D.sg[k][i]=segs[k][0];D.dd[k][i]=segs[k][1];D.ff[k][i]=F[k];D.qq[k][i]=Q[k];D.tt[k][i]=TX[k];D.aa[k][i]=AN[k];}return i;}
  /* kind: 0 직행 · 1 이원(인천 환승, x = 둘째 노선) · 2 타사 연결(x = 타사 구간) · 3 타사 발권(x = 제휴 항공사) */
  function mkPnr(kind,rt,dir,day,lead,grp,x){
    const r=ROUTES[rt],pos=dir===0&&kind!==3?'KR':AP[r.b].c,cur=kind===3?0:CUR_OF[pos];
    let size=grp?ri(10,24):wpick([[1,45],[2,35],[3,10],[4,8],[5,2]]);
    const long=r.km>6000||(kind===1&&ROUTES[x].km>6000),mid=r.km>2000;
    const ow=!grp&&R()<(kind===0?.08:.05)?1:0,stay=Math.min(21,(long?5:mid?3:2)+Math.floor(exp(long?5:mid?3.6:2.8)));
    let segs;
    if(kind===0||kind===3){segs=[[rt*2+dir,day]];if(!ow){const rd=nextOp([rt],day+stay);if(rd<0)return 0;segs.push([rt*2+1-dir,rd]);}}
    else if(kind===1){if(!ops(x,day))return 0;segs=[[rt*2+1,day],[x*2,day]];if(!ow){const rd=nextOp([rt,x],day+stay);if(rd<0)return 0;segs.push([x*2+1,rd],[rt*2,rd]);}}
    else{segs=[[rt*2,day],[100+x*2,day]];if(!ow){const rd=nextOp([rt],day+stay);if(rd<0)return 0;segs.push([100+x*2+1,rd],[rt*2+1,rd]);}}
    const nc=segs.length;let room=999;
    for(const s of segs)if(s[0]<100){if(!inR(s[1]))return 0;const v=ROUTES[s[0]>>1].seats-load[lix(s[0],s[1])];if(v<room)room=v;}
    if(room<=0)return 0;if(size>room)size=room;
    const iss=day-lead,im=ymOf(iss);
    const ag=kind===3?AGS.O[x]:grp?pick(AGS.B[pos].length?AGS.B[pos]:AGS.GSA):chanOf(pos,r.b);
    const a=AG[ag],ent=kind===3?EI.ICH:entOf(ag,pos),agency=a.t==='B'||a.t==='G'||a.t==='A';
    let ci=kind===3?4:clsOf(lead,grp),au=0,vAuth=0;
    if(kind===0){const d1=day,d2=ow?0:segs[1][1];
      if(grp)au=r.cont==='AS'?1:2;
      else if(rt===1&&ci===7&&'BA'.includes(a.t)&&d1>=AUTH[3].from&&d1<=AUTH[3].to&&(ow||d2<=AUTH[3].to)&&R()<.7)au=3;
      else if(ag===AUTH[4].ag&&(ci===2||ci===3)&&R()<.6)au=4;
      else if(a.id==='CTR'&&R()<.04){ci=9;au=5;}
      // 승인 번호 오용(가상 위반): 다른 판매처가 상용 계약 번호 사용, 프로모션 기간 외 탑승
      if(!au&&a.t==='B'&&pos==='KR'&&ag!==AUTH[4].ag&&(ci===2||ci===3)&&R()<.004){au=4;vAuth=1;}
      if(!au&&rt===1&&ci===7&&agency&&(d1>AUTH[3].to||d1<AUTH[3].from)&&R()<.012){au=3;vAuth=1;}
      if(ci===9&&au===5&&R()<.12)au=0;}                              // 승인 없는 무상 발권
    const pnr=pnrSeq++,vPnr=agency?(R()<.0022?V.fare:R()<.0018?V.yq:R()<.0014?V.tax:R()<.003?V.comm:0):0;
    const A=au?AUTH[au]:null,ka=r.km,kb=kind===1?ROUTES[x].km:0;
    for(let p=0;p<size;p++){
      let pt=0,age=ri(19,72);
      if(!grp&&size>=3&&p>=2){const u=R();if(u<.38){pt=1;age=ri(2,11);}else if(u<.43){pt=2;age=ri(0,1);}}
      let vio=vAuth?(vPnr&~V.fare)|V.auth:vPnr;
      if(agency&&pt===0&&size>=2&&p>=1&&!au&&R()<.004){pt=1;age=ri(12,15);vio|=V.chd;}       // 연령 초과 승객에게 소아 운임 적용
      const F=[0,0,0,0],Q=[0,0,0,0],TX=[0,0,0,0],AN=[0,0,0,0];
      if(kind===0)for(let k=0;k<nc;k++)F[k]=A?authFare(A,rt,ci,segs[k][1],pt,cur,im):pubFare(rt,ci,segs[k][1],pt,cur,im);
      else if(kind===1)for(let k=0;k<nc;k+=2){const tf=thruFare(rt,x,ci,segs[k][1],pt,cur,im),f0=Math.round(tf*((segs[k][0]>>1)===rt?ka:kb)/(ka+kb));F[k]=f0;F[k+1]=tf-f0;}   // 거리 비례 배분
      else if(kind===2)for(let k=0;k<nc;k+=2){const c=conFare(rt,x,ci,segs[k][1],pt,cur,im),o=segs[k][0]<100?k:k+1;F[o]=c.own;F[o^1]=c.oal;}      // v0.15.0 — 협정 기준 배분(SPA 정액 / MPA 통과 운임 × PF)
      else for(let k=0;k<nc;k++)F[k]=inFare(rt,x,pnr,segs[k][1],pt).own;
      for(let k=0;k<nc;k++){const sg=segs[k][0];if(sg<100){Q[k]=yqOf(sg>>1,im,pt);const org=(sg&1)?ROUTES[sg>>1].b:'ICN';TX[k]=kind===1&&org==='ICN'?0:taxOf(org,pt);}else TX[k]=pt===2?0:OSEG[x].tx;}
      if(ci===9){let pk=0;for(let k=0;k<nc;k++)if(seasOf(segs[k][1])==='P')pk=1;if(!au||pk)vio|=V.foc;}      // 승인 없는 무상 발권 · 성수기 사용 제한
      if(pt===2)vio&=~(V.yq|V.tax);
      if(vio&V.fare){const kf=1-ri(10,30)/100;for(let k=0;k<nc;k++)F[k]=r100(F[k]*kf);}
      if(vio&V.yq){const z=R()<.5,dq=ri(2,5)*1400;for(let k=0;k<nc;k++)if(Q[k])Q[k]=z?0:Math.max(0,Q[k]-dq);}
      if(vio&V.tax){const tx=TAX[AP[segInfo(segs[0][0]).org].c];TX[0]-=tx[tx.length-1][2];}
      if(a.t==='D'&&!a.man&&pt<2&&R()<.28){const an=ri(3,9)*5000;for(let k=0;k<nc;k++)if(segs[k][0]<100&&(k===0||R()<.7))AN[k]=an;}
      let fs=0,tot=0;for(let k=0;k<nc;k++){fs+=F[k];tot+=F[k]+Q[k]+TX[k]+AN[k];}
      let cm=agency?Math.round(fs*(a.cm||0)/100):0;if(vio&V.comm)cm=Math.round(fs*((a.cm||0)+2)/100);
      let pd=tot;if(a.man&&tot===fs+Q[0]+Q[1]+Q[2]+Q[3]+TX[0]+TX[1]+TX[2]+TX[3]&&R()<.006&&tot>40000){pd=tot-ri(1,4)*5000;vio|=V.pay;}
      addDoc({pnr,px:p+1,pt,age,pk:1+Math.floor(R()*2147483000),ag,ent,cur,pos:POSI[pos],iss,rt,dir,ow,nc,it:kind,sm:kind===1?2:kind===2?3:kind===3?4:grp?1:0,ci,au,cm,pd,vio,oal:kind===3?x:0,x:kind===0||kind===3?0:x},segs,F,Q,TX,AN);
    }
    for(const s of segs)if(s[0]<100)load[lix(s[0],s[1])]+=size;
    return size;
  }
  function pickB(rt,day){const r=ROUTES[rt],c=AP[r.b].c,w=[];for(let x=0;x<ROUTES.length;x++){const q=ROUTES[x];if(x===rt||AP[q.b].c===c||!ops(x,day))continue;
    if(r.km>6000){if(q.km<6000)w.push([x,q.seats]);}else w.push([x,q.seats*(q.km>6000?3:q.sub===r.sub?.4:1.2)]);}return w.length?wpick(w):-1;}
  // 1) 일정별 발권
  for(let day=G0;day<=T+330;day++){
    const dl=day-T;
    for(let rt=0;rt<ROUTES.length;rt++){if(!ops(rt,day))continue;const r=ROUTES[rt],lm=r.km>6000?55:38,osa=OSA[r.b],pin=PIN[r.b];
      for(let dir=0;dir<2;dir++){
        const base=r.seats*r.lf*seaLF(day)*dwLF(day)*(dir===0?r.ko:1-r.ko)*(.94+R()*.12);
        // 개인: 예약 시점 ~ 지수 분포 — 미래 출발편은 오늘까지 예약된 부분만
        const nI=base*.9*(dl>0?Math.exp(-dl/lm):1),nG=base*.1*(dl>0?Math.exp(-dl/75):1);
        const wT=dir===1?(r.km>6000?.16:.10):0,wO=dir===1&&pin?.06:0,wB=dir===0&&osa?.07:0;
        let need=Math.floor(nI)+(R()<nI%1?1:0),guard=0;
        while(need>0&&guard++<400){const lead=Math.min(330,Math.floor((dl>0?dl:0)+exp(lm))),u=R();let m=0;
          if(u<wT){const xb=pickB(rt,day);if(xb>=0)m=mkPnr(1,rt,1,day,lead,0,xb);}
          else if(u<wT+wO)m=mkPnr(3,rt,1,day,lead,0,pin);
          else if(u<wT+wO+wB)m=mkPnr(2,rt,0,day,lead,0,pick(osa));
          if(!m)m=mkPnr(0,rt,dir,day,lead,0);
          if(!m)break;need-=m;}
        let gn=Math.floor(nG)+(R()<nG%1?1:0);guard=0;
        while(gn>5&&guard++<20){const lead=Math.min(330,Math.floor((dl>0?dl:0)+14+exp(75)));const m=mkPnr(0,rt,dir,day,lead,1);if(!m)break;gn-=m;}
      }}
  }
  // 2) 변경 · 환불 · 노쇼 (타사 발권분 제외)
  const n0=D.n;
  for(let i=0;i<n0;i++){
    if(D.it[i]===3)continue;
    const a=AG[D.ag[i]],liable=a.t!=='D'||a.man,ci=D.ci[i],ow=D.ow[i],nc=D.nc[i],h=ow?nc:nc>>1,iss=D.iss[i],rg=RV.docReg(D,i);
    let dOut=D.dd[0][i],dRet=ow?0:D.dd[h][i];
    const hf=hh=>{let s=0;for(let k=hh*h;k<hh*h+h;k++)s+=D.ff[k][i];return s;};
    const u=R();
    if(u<.058&&dOut>iss){ // 출발 전 전체 환불
      const rf=iss+Math.floor(R()*(dOut-iss+1));
      if(rf<=T){D.rf[i]=rf;D.rfs[i]=1;let pen=0;
        if(rf-iss>1){if(R()<.04)D.wv[i]=1+Math.floor(R()*3);else{pen=expRf(rg,ci,dOut-rf,hf(0))+(ow?0:expRf(rg,ci,dRet-rf,hf(1)));
          if(liable&&pen>0&&R()<.05){pen=R()<.5?0:Math.round(pen/2/1000)*1000;D.vio[i]|=V.rf;}}}
        D.rfp[i]=pen;continue;}
    }else if(u<.064&&!ow&&dRet-dOut>=2){ // 가는 편 사용 후 오는 편만 환불
      const rf=dOut+1+Math.floor(R()*(dRet-dOut-1));
      if(rf<=T){D.rf[i]=rf;D.rfs[i]=2;let pen=rf-iss>1?expRf(rg,ci,dRet-rf,hf(1)):0;if(liable&&pen>0&&R()<.05){pen=0;D.vio[i]|=V.rf;}D.rfp[i]=pen;continue;}
    }else if(u<.11){ // 날짜 변경(1회)
      const hk=ow||R()<.45?1:2,k0=hk===1?0:h,dk=hk===1?dOut:dRet,lo=Math.max(iss+1,hk===2?dOut+1:iss+1);
      if(dk-1>=lo){const cg=lo+Math.floor(R()*(dk-lo));
        if(cg<=T){const rts=[];for(let k=k0;k<k0+h;k++)if(D.sg[k][i]<100)rts.push(D.sg[k][i]>>1);
          let nd=dk+(R()<.3?-ri(1,3):ri(1,5));if(nd<=cg)nd=cg+1;nd=nextOp(rts,nd);
          if(nd>cg&&nd!==dk&&inR(nd)&&(hk===2||ow||nd<dRet)&&(hk===1||nd>dOut)){let ok=1;
            for(let k=k0;k<k0+h;k++){const s=D.sg[k][i];if(s<100&&load[lix(s,nd)]>=ROUTES[s>>1].seats)ok=0;}
            if(ok){for(let k=k0;k<k0+h;k++){const s=D.sg[k][i];if(s<100){load[lix(s,dk)]--;load[lix(s,nd)]++;}D.od[k][i]=dk;D.dd[k][i]=nd;}
              D.cg[i]=cg;D.cgk[i]=hk;if(hk===1)dOut=nd;else dRet=nd;
              let fee=expChg(rg,ci);if(R()<.04){D.wv[i]=1+Math.floor(R()*3);fee=0;}else if(liable&&fee>0&&R()<.06){fee=0;D.vio[i]|=V.chg;}
              D.cgf[i]=fee;}}}}
    }
    // 노쇼(탑승 자료에 없음): 순차 사용 원칙에 따라 이후 쿠폰도 사용 불가
    if(dOut<T&&R()<.013){D.ns[i]=1;
      if(R()<.4){const rf=dOut+ri(2,20);if(rf<=T){D.rf[i]=rf;D.rfs[i]=1;const pen=expRf(rg,ci,-1,hf(0))+(ow?0:expRf(rg,ci,dRet-rf,hf(1)));let np=expNs(rg,ci);
        if(liable&&np>0&&!D.wv[i]&&R()<.15){np=0;D.vio[i]|=V.ns;}D.rfp[i]=pen;D.nsp[i]=np;}}}
    else if(!ow&&dRet<T&&R()<.008&&!D.rf[i])D.ns[i]=2;
    // 중복 예약(가상 위반): 동일 승객 · 동일 편을 별도 예약으로 재발권
    if(a.t==='B'&&D.it[i]===0&&!D.rf[i]&&dOut>T&&R()<.0012){const j=D.n++;
      for(const c of C32)D[c][j]=D[c][i];for(const c of C16)D[c][j]=D[c][i];for(const c of C8)D[c][j]=D[c][i];
      for(let k=0;k<4;k++){D.sg[k][j]=D.sg[k][i];for(const c of K32)D[c][k][j]=D[c][k][i];}
      D.pnr[j]=pnrSeq++;D.px[j]=1;D.iss[j]=Math.min(T,ymLast(ymOf(iss)),iss+ri(0,3));D.vio[j]=(D.vio[i]&~(V.chg|V.rf|V.ns))|V.dup;D.cg[j]=D.cgf[j]=D.cgk[j]=D.wv[j]=0;}
  }
  // 3) 이월분: 1년 전 발권 후 미사용 항공권(유효기간 = 발권일부터 1년) — 일부는 이 기간에 만료
  for(let k=0;k<2400;k++){const rt=ri(0,ROUTES.length-1),r=ROUTES[rt],dir=R()<.7?0:1,iss=T-ri(330,430),ci=ri(4,7),d1=iss+ri(15,60),im=ymOf(iss),pos=dir===0?'KR':AP[r.b].c,cur=CUR_OF[pos],ag=chanOf(pos,r.b);
    const f1=pubFare(rt,ci,d1,0,cur,im),q1=yqOf(rt,im,0),t1=taxOf(dir===0?'ICN':r.b,0),a=AG[ag];
    addDoc({pnr:pnrSeq++,px:1,pt:0,age:ri(19,70),pk:1+Math.floor(R()*2147483000),ag,ent:entOf(ag,pos),cur,pos:POSI[pos],iss,rt,dir,ow:1,nc:1,ci,cm:a.t==='B'||a.t==='G'||a.t==='A'?Math.round(f1*(a.cm||0)/100):0,pd:f1+q1+t1,ns:1,old:1},[[rt*2+dir,d1]],[f1],[q1],[t1],[0]);}
  // 4) 수신 보류(가상 오류): 전일 BSP 일본 파일의 미등록 여행사 코드 · 2일 전 제휴 판매사 파일의 합계 불일치
  D.holds=[];
  const mkHold=(code,ag,day,max)=>{const rows=[];for(let i=0;i<D.n&&rows.length<max;i++)if(D.ag[i]===ag&&D.iss[i]===day&&!D.old[i]){D.hold[i]=code;rows.push(i);}
    if(rows.length)D.holds.push({id:'H'+code,code,ag,day,rows});};
  mkHold(1,AGS.JPB[3],T-1,14);mkHold(2,AGS.API[1],T-2,6);
  // 5) 탑승 자료 미수신(가상): 전일 204편 · 2일 전 302편
  D.liftMiss=[{id:'L1',sg:1*2+1,day:T-1,flt:204},{id:'L2',sg:4*2+1,day:T-2,flt:302}];
  // 6) v0.15.0 파생 자료(생성 난수를 쓰지 않음): 탑승일 변경의 운임 차액 징수액 · 전자 상품권 결제분
  for(let i=0;i<D.n;i++){
    if(D.cg[i]){const e=expAdc(D,i);if(e>0){const a=AG[D.ag[i]],liable=a.t!=='D'||a.man;
      if(liable&&hash(i*53+17)%9===0){D.adc[i]=hash(i*7+1)%2?0:r100(e/2);D.vio[i]|=V.adc;}else D.adc[i]=e;}}      // 가상 위반: 차액 미징수 · 절반만 징수
    if(!D.old[i]&&D.it[i]!==3&&D.pos[i]===POSI.KR&&(D.ent[i]===EI.CARD||D.ent[i]===EI.EASY)){const id=AG[D.ag[i]].id;if((id==='WEB'||id==='APP')&&hash(D.pnr[i]*7+3)%23===0)D.ent[i]=EI.GV;}}
  D.load=load;D.lix=lix;D.NDAY=NDAY;
  C32.forEach(c=>D[c]=D[c].subarray(0,D.n));C16.forEach(c=>D[c]=D[c].subarray(0,D.n));C8.forEach(c=>D[c]=D[c].subarray(0,D.n));
  for(let k=0;k<4;k++){D.sg[k]=D.sg[k].subarray(0,D.n);K32.forEach(c=>D[c][k]=D[c][k].subarray(0,D.n));}
  seedAuth(D);
  return D;
}
RV.gen=gen;
})(typeof window!=='undefined'?window:globalThis);
