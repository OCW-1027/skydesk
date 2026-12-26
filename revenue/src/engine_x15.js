/* SkyDesk Revenue — v0.15.0
   ① 국가별 공휴일: 판매 부서가 있는 나라의 은행 영업일로 현금 입금 기한을 정한다. 기본 달력(2026년 9월 ~ 2027년) + 관리자가 고친 내용(앞날만).
   ② 운임 배분 명세: 타사 연결 · 타사 발권 · 자사 이원 항공권의 쿠폰 운임이 협정(가상)대로 나뉘었는지 한 장씩 다시 계산해 장부 금액과 맞춘다.
        MPA(다자간) = 통운임 × 구간 배분 계수(PF) 비례 · SPA(특별) = 타사 구간 정액 / 자사 구간 정률 · 자사 이원 = 거리 비례(내부 배분)
   ③ 화물: 편별 화물 운송장(AWB, 가상) → 운송일에 수익 인식 → CASS 한국(월 2회 · 마감 후 30일) · 해외 화물 총판(월 · 익월 말, 수수료 5% 공제) 입금.
        운송일  화물 매출채권 / 화물 운임 수입 · 화물 할증료 수입 (+ 총판분: 화물 판매 수수료 / 화물 매출채권),  입금일  현금 / 화물 매출채권
        재계량 중량 차이 → CCA(운임 정정 통지) 발행일  화물 매출채권 / 화물 운임 수입(차액) — 발행한 회차의 청구에 포함
   ④ 마일리지: 회원의 유상 탑승 쿠폰에 적립 → 적립 마일 × 마일당 이연 단가를 여객 수입에서 차감해 이연수익으로 계상하고, 보너스 항공권 탑승 때 수익으로 돌린다.
        탑승일  마일리지 이연(여객 수입 차감) / 마일리지 이연수익,  보너스 탑승일  마일리지 이연수익 / 마일리지 항공권 수입
   ⑤ 전자 상품권(잔액 차감형): 법인 판매일  현금 / 상품권 선수금,  항공권 결제(발권)일  상품권 선수금 / 선수금(선수 여객 수입),  환불일  반대(잔액 복원)
   모든 자료 · 이름 · 요율 · 계수는 가상이며, 생성 난수를 쓰지 않고 날짜 · 편 번호에서 정해지는 값으로 만든다. */
(function(G){
'use strict';
const RV=G.RV;const {AG,AGS,ROUTES,OSEG,PRT,CLS,AP,hash,ymOf,ymFirst,ymLast,dowOf,dnum,dstr,ops}=RV;
const {A_CASH,A_CGR,A_MLL,A_GVL,A_MLD,A_MLR,A_CGF,A_CGS,A_CGC}=RV.AX;
const r100=v=>Math.round(v/100)*100,txt=(v,n)=>String(v==null?'':v).trim().slice(0,n||200);
const hqU=(S,u)=>{const x=u&&RV.userOf(S,u);return x&&x.unit==null&&x.st==='on'?x:null;};
const can=(S,u,mod)=>{const x=hqU(S,u);return !!x&&RV.permOf(S,x.role)[mod]>=2;};
const xS=S=>{const o=S.ops||(S.ops={});o.hol=o.hol||{x:{},log:[]};o.cca=o.cca||{};o.gv=o.gv||{};o.seq=o.seq||{};return o;};

/* ───────── ① 국가별 공휴일 ───────── */
const HOLB={
  KR:[['2026-09-24','추석 연휴'],['2026-09-25','추석'],['2026-09-26','추석 연휴'],['2026-10-03','개천절'],['2026-10-05','대체공휴일(개천절)'],['2026-10-09','한글날'],['2026-12-25','성탄절'],
    ['2027-01-01','신정'],['2027-02-06','설 연휴'],['2027-02-07','설날'],['2027-02-08','설 연휴'],['2027-02-09','대체공휴일(설날)'],['2027-03-01','삼일절'],['2027-05-01','노동절'],['2027-05-05','어린이날'],['2027-05-13','부처님오신날'],['2027-06-06','현충일'],['2027-07-17','제헌절'],
    ['2027-08-15','광복절'],['2027-08-16','대체공휴일(광복절)'],['2027-09-14','추석 연휴'],['2027-09-15','추석'],['2027-09-16','추석 연휴'],['2027-10-03','개천절'],['2027-10-04','대체공휴일(개천절)'],['2027-10-09','한글날'],['2027-10-11','대체공휴일(한글날)'],['2027-12-25','성탄절'],['2027-12-27','대체공휴일(성탄절)']],
  JP:[['2026-09-21','경로의 날'],['2026-09-22','국민의 휴일'],['2026-09-23','추분의 날'],['2026-10-12','스포츠의 날'],['2026-11-03','문화의 날'],['2026-11-23','근로감사의 날'],['2026-12-31','은행 휴무(연말)'],
    ['2027-01-01','설날(元日)'],['2027-01-11','성인의 날'],['2027-02-11','건국기념의 날'],['2027-02-23','천황 탄생일'],['2027-03-21','춘분의 날'],['2027-03-22','대체 휴일'],['2027-04-29','쇼와의 날'],['2027-05-03','헌법기념일'],['2027-05-04','녹색의 날'],['2027-05-05','어린이날'],
    ['2027-07-19','바다의 날'],['2027-08-11','산의 날'],['2027-09-20','경로의 날'],['2027-09-23','추분의 날'],['2027-10-11','스포츠의 날'],['2027-11-03','문화의 날'],['2027-11-23','근로감사의 날'],['2027-12-31','은행 휴무(연말)']],
  CN:[['2026-09-25','중추절'],['2026-10-01','국경절'],['2026-10-02','국경절 연휴'],['2026-10-05','국경절 연휴'],['2026-10-06','국경절 연휴'],['2026-10-07','국경절 연휴'],
    ['2027-01-01','원단'],['2027-02-05','춘절 연휴(제석)'],['2027-02-08','춘절 연휴'],['2027-02-09','춘절 연휴'],['2027-02-10','춘절 연휴'],['2027-02-11','춘절 연휴'],['2027-02-12','춘절 연휴'],['2027-04-05','청명절'],['2027-05-03','노동절 연휴'],['2027-05-04','노동절 연휴'],['2027-05-05','노동절 연휴'],
    ['2027-06-09','단오절'],['2027-09-15','중추절'],['2027-10-01','국경절'],['2027-10-04','국경절 연휴'],['2027-10-05','국경절 연휴'],['2027-10-06','국경절 연휴'],['2027-10-07','국경절 연휴']],
  TH:[['2026-10-13','푸미폰 국왕 추모일'],['2026-10-23','쭐랄롱꼰 대왕 기념일'],['2026-12-07','대체 휴일(국부의 날)'],['2026-12-10','제헌절'],['2026-12-31','연말'],
    ['2027-01-01','신정'],['2027-02-22','대체 휴일(마카부차)'],['2027-04-06','짜끄리 왕조 기념일'],['2027-04-13','송끄란'],['2027-04-14','송끄란'],['2027-04-15','송끄란'],['2027-05-04','대관식 기념일'],['2027-05-20','위사카부차'],['2027-06-03','왕비 탄신일'],
    ['2027-07-28','국왕 탄신일'],['2027-08-12','어머니의 날'],['2027-10-13','푸미폰 국왕 추모일'],['2027-10-25','대체 휴일(쭐랄롱꼰 대왕 기념일)'],['2027-12-06','대체 휴일(국부의 날)'],['2027-12-10','제헌절'],['2027-12-31','연말']],
  SG:[['2026-11-09','디파발리(대체)'],['2026-12-25','성탄절'],['2027-01-01','신정'],['2027-02-06','음력 설'],['2027-02-08','음력 설(대체)'],['2027-03-10','하리 라야 푸아사'],['2027-03-26','성금요일'],['2027-05-01','노동절'],['2027-05-17','하리 라야 하지'],['2027-05-20','석가탄신일'],
    ['2027-08-09','독립기념일'],['2027-10-28','디파발리'],['2027-12-25','성탄절']],
  AU:[['2026-10-05','노동절(뉴사우스웨일스)'],['2026-12-25','성탄절'],['2026-12-28','박싱데이(대체)'],['2027-01-01','신정'],['2027-01-26','호주의 날'],['2027-03-26','성금요일'],['2027-03-29','부활절 월요일'],['2027-06-14','국왕 탄신일'],['2027-10-04','노동절(뉴사우스웨일스)'],['2027-12-27','성탄절(대체)'],['2027-12-28','박싱데이(대체)']],
  US:[['2026-10-12','콜럼버스의 날'],['2026-11-11','재향군인의 날'],['2026-11-26','추수감사절'],['2026-12-25','성탄절'],['2027-01-01','신정'],['2027-01-18','마틴 루서 킹의 날'],['2027-02-15','대통령의 날'],['2027-05-31','현충일'],['2027-07-05','독립기념일(대체)'],['2027-09-06','노동절'],['2027-10-11','콜럼버스의 날'],['2027-11-11','재향군인의 날'],['2027-11-25','추수감사절']],
  DE:[['2026-10-03','독일 통일의 날'],['2026-12-24','은행 휴무(성탄 전야)'],['2026-12-25','성탄절'],['2026-12-26','성탄절 둘째 날'],['2026-12-31','은행 휴무(연말)'],['2027-01-01','신정'],['2027-03-26','성금요일'],['2027-03-29','부활절 월요일'],['2027-05-06','예수 승천일'],['2027-05-17','성령강림절 월요일'],['2027-05-27','성체 축일(헤센)'],
    ['2027-12-24','은행 휴무(성탄 전야)'],['2027-12-31','은행 휴무(연말)']],
  FR:[['2026-11-11','휴전 기념일'],['2026-12-25','성탄절'],['2027-01-01','신정'],['2027-03-29','부활절 월요일'],['2027-05-06','예수 승천일'],['2027-05-17','성령강림절 월요일'],['2027-07-14','혁명 기념일'],['2027-11-01','만성절'],['2027-11-11','휴전 기념일']]};
/* 공휴일 이름의 영문 표기(영문 화면용) */
const HOLE={'추석 연휴':'Chuseok holiday','추석':'Chuseok','개천절':'National Foundation Day','대체공휴일(개천절)':'Substitute holiday (National Foundation Day)','한글날':'Hangeul Day','성탄절':'Christmas Day','신정':"New Year's Day",'설 연휴':'Lunar New Year holiday','설날':'Lunar New Year','대체공휴일(설날)':'Substitute holiday (Lunar New Year)','삼일절':'Independence Movement Day','노동절':'Labour Day','어린이날':"Children's Day",'부처님오신날':"Buddha's Birthday",'현충일':'Memorial Day','제헌절':'Constitution Day','광복절':'Liberation Day','대체공휴일(광복절)':'Substitute holiday (Liberation Day)','대체공휴일(한글날)':'Substitute holiday (Hangeul Day)','대체공휴일(성탄절)':'Substitute holiday (Christmas Day)',
  '경로의 날':'Respect for the Aged Day','국민의 휴일':"Citizens' Holiday",'추분의 날':'Autumnal Equinox Day','스포츠의 날':'Sports Day','문화의 날':'Culture Day','근로감사의 날':'Labour Thanksgiving Day','은행 휴무(연말)':'Bank holiday (year-end)','설날(元日)':"New Year's Day",'성인의 날':'Coming of Age Day','건국기념의 날':'National Foundation Day','천황 탄생일':"Emperor's Birthday",'춘분의 날':'Vernal Equinox Day','대체 휴일':'Substitute holiday','쇼와의 날':'Showa Day','헌법기념일':'Constitution Memorial Day','녹색의 날':'Greenery Day','바다의 날':'Marine Day','산의 날':'Mountain Day',
  '중추절':'Mid-Autumn Festival','국경절':'National Day','국경절 연휴':'National Day holiday','원단':"New Year's Day",'춘절 연휴(제석)':"Spring Festival holiday (New Year's Eve)",'춘절 연휴':'Spring Festival holiday','청명절':'Qingming Festival','노동절 연휴':'Labour Day holiday','단오절':'Dragon Boat Festival',
  '푸미폰 국왕 추모일':'King Bhumibol Memorial Day','쭐랄롱꼰 대왕 기념일':'Chulalongkorn Day','대체 휴일(국부의 날)':"Substitute holiday (Father's Day)",'연말':"New Year's Eve",'대체 휴일(마카부차)':'Substitute holiday (Makha Bucha)','짜끄리 왕조 기념일':'Chakri Memorial Day','송끄란':'Songkran','대관식 기념일':'Coronation Day','위사카부차':'Visakha Bucha','왕비 탄신일':"Queen's Birthday",'국왕 탄신일':"King's Birthday",'어머니의 날':"Mother's Day",'대체 휴일(쭐랄롱꼰 대왕 기념일)':'Substitute holiday (Chulalongkorn Day)',
  '디파발리(대체)':'Deepavali (observed)','음력 설':'Chinese New Year','음력 설(대체)':'Chinese New Year (observed)','하리 라야 푸아사':'Hari Raya Puasa','성금요일':'Good Friday','하리 라야 하지':'Hari Raya Haji','석가탄신일':'Vesak Day','독립기념일':'National Day','디파발리':'Deepavali',
  '노동절(뉴사우스웨일스)':'Labour Day (New South Wales)','박싱데이(대체)':'Boxing Day (observed)','호주의 날':'Australia Day','부활절 월요일':'Easter Monday','성탄절(대체)':'Christmas Day (observed)',
  '콜럼버스의 날':'Columbus Day','재향군인의 날':'Veterans Day','추수감사절':'Thanksgiving Day','마틴 루서 킹의 날':'Martin Luther King Jr. Day','대통령의 날':"Presidents' Day",'독립기념일(대체)':'Independence Day (observed)',
  '독일 통일의 날':'German Unity Day','은행 휴무(성탄 전야)':'Bank holiday (Christmas Eve)','성탄절 둘째 날':'Second Day of Christmas','예수 승천일':'Ascension Day','성령강림절 월요일':'Whit Monday','성체 축일(헤센)':'Corpus Christi (Hesse)','휴전 기념일':'Armistice Day','혁명 기념일':'Bastille Day','만성절':"All Saints' Day"};
const HOLC=Object.keys(HOLB),HB={};for(const cc of HOLC)HB[cc]=new Map(HOLB[cc].map(x=>[dnum(x[0]),x[1]]));
const HOL0=dnum('2026-09-01'),HOL1=dnum('2027-12-31');
let HC=HB,HSIG='';
const holX=S=>(S&&S.ops&&S.ops.hol&&S.ops.hol.x)||null;
const holSig=S=>{const x=holX(S);if(!x)return '';const ks=Object.keys(x);return ks.length?JSON.stringify(ks.sort().map(k=>[k,x[k].on?1:0])):'';};
function holUse(S){const sig=holSig(S);if(sig===HSIG)return;HSIG=sig;if(!sig){HC=HB;return;}const x=holX(S);HC={};for(const cc of HOLC)HC[cc]=new Map(HB[cc]);
  for(const k in x){const q=k.split('|'),cc=q[0],d=+q[1];if(!HC[cc])continue;if(x[k].on)HC[cc].set(d,x[k].nm);else HC[cc].delete(d);}}
const holBiz=(cc,d)=>{const w=dowOf(d);if(w===0||w===6)return false;const m=HC[cc];return !(m&&m.has(d));};
const holName=(cc,d)=>{const m=HC[cc];return (m&&m.get(d))||'';};
const holNext=(cc,d)=>{d++;while(!holBiz(cc,d))d++;return d;};
/* 달력 목록: 기본 + 추가(add) + 해제(off — 기본 달력의 공휴일을 영업일로 돌린 날) */
function holList(S,cc,from,to){const x=holX(S)||{},out=[],seen=new Set();
  for(const [d,nm] of HB[cc]||[]){if(d<from||d>to)continue;const e=x[cc+'|'+d];seen.add(d);out.push({d,nm,base:1,off:e&&!e.on?1:0,e:e||null});}
  for(const k in x){const q=k.split('|');if(q[0]!==cc)continue;const d=+q[1];if(d<from||d>to||seen.has(d)||!x[k].on)continue;out.push({d,nm:x[k].nm,base:0,off:0,e:x[k]});}
  return out.sort((a,b)=>a.d-b.d);}
/* 공휴일 추가 · 해제: 시스템 관리 권한, 기준일 다음 날부터(지난 입금 기한은 바꾸지 않는다) */
function holAct(D,S,o,u){if(!can(S,u,'adm'))return {err:'perm'};const cc=o.cc,d=+o.day,on=o.on?1:0,nm=txt(o.nm,30),why=txt(o.why,120);
  if(!HB[cc])return {err:'cc'};if(!(d>D.T)||d>HOL1)return {err:'day'};const w=dowOf(d);if(w===0||w===6)return {err:'wk'};
  if(on&&!nm)return {err:'nm'};if(!why)return {err:'why'};holUse(S);const cur=!!(HC[cc]&&HC[cc].has(d));if(cur===!!on)return {err:'same'};
  const q=xS(S).hol,k=cc+'|'+d,base=HB[cc].has(d);if(base===!!on)delete q.x[k];else q.x[k]={on,nm:on?nm:HB[cc].get(d),by:u,at:D.T};
  q.log.unshift({cc,d,on,nm:on?nm:(HB[cc].get(d)||nm),why,by:u,at:D.T});if(q.log.length>200)q.log.length=200;return {ok:1};}

/* ───────── ② 운임 배분 명세 ───────── */
const PRON={MPA:'다자간 배분 협정(MPA)',SPA:'특별 배분 협정(SPA)',INT:'자사 구간 내부 배분'};
function proOf(D,i){const it=D.it[i];if(!it||D.old[i])return null;const nc=D.nc[i],pt=D.pt[i],ci=D.ci[i],cur=D.cur[i],im=ymOf(D.iss[i]),rt=D.rt[i],x=D.x[i],od=k=>D.od[k][i]||D.dd[k][i],comps=[];let ok=1,basis='INT',p=0;
  const row=(k,amt,o)=>{const sg=D.sg[k][i],bk=D.ff[k][i];if(bk!==amt)ok=0;return Object.assign({k,sg,own:sg<100,amt,booked:bk},o);};
  if(it===1)for(let k=0;k<nc;k+=2){const tf=RV.thruFare(rt,x,ci,od(k),pt,cur,im),ka=ROUTES[D.sg[k][i]>>1].km,kb=ROUTES[D.sg[k+1][i]>>1].km,f0=Math.round(tf*ka/(ka+kb));
    comps.push({k0:k,day:od(k),tf,rows:[row(k,f0,{km:ka}),row(k+1,tf-f0,{km:kb})]});}
  else if(it===2){p=OSEG[x].p;for(let k=0;k<nc;k+=2){const c=RV.conFare(rt,x,ci,od(k),pt,cur,im),o=D.sg[k][i]<100?k:k+1,q=o^1;basis=c.basis;
    const ro=row(o,c.own,{km:ROUTES[rt].km,pf:c.pf?c.pf[0]:0}),rq=row(q,c.oal,{km:OSEG[x].km,pf:c.pf?c.pf[1]:0,p,fix:c.basis==='SPA'});comps.push({k0:k,day:od(k),tf:c.tf,rows:o<q?[ro,rq]:[rq,ro]});}}
  else{p=D.oal[i];for(let k=0;k<nc;k++){const c=RV.inFare(rt,p,D.pnr[i],od(k),pt),leg=D.sg[k][i]&1;basis=c.basis;
    const own=row(k,c.own,{km:ROUTES[rt].km,pf:c.pf?c.pf[0]:0,pct:c.basis==='SPA'?RV.SPAK:0});let rows=[own];
    if(c.fs>=0){const v={k:-1,sg:100+c.fs*2+leg,own:false,amt:c.oal,booked:null,km:OSEG[c.fs].km,pf:c.pf[1],p,virt:1};rows=leg?[v,own]:[own,v];}      // 발권 항공사의 타사 구간(수신 자료의 운임 계산란에서 읽은 것으로 둔 가상 구간)
    comps.push({k0:k,day:od(k),tf:c.tf||0,rows});}}
  return {i,it,basis,p,comps,ok,vio:(D.vio[i]&RV.VIO.fare)?1:0};}
/* 전체 대조(자료가 바뀌지 않으므로 한 번만 계산): n 대상 · ok 일치 · vio 운임 미달 발권으로 다른 건 · bad 그 밖에 다른 건(없어야 한다) */
function proSum(D){if(D._pro)return D._pro;const R={n:0,ok:0,vio:0,bad:0,by:new Map(),badL:[]};
  for(let i=0;i<D.n;i++){if(!D.it[i]||D.old[i])continue;const s=proOf(D,i);if(!s)continue;R.n++;if(s.ok)R.ok++;else if(s.vio)R.vio++;else{R.bad++;if(R.badL.length<20)R.badL.push(i);}
    const key=ymOf(D.iss[i])+'|'+s.basis+'|'+s.p;let g=R.by.get(key);if(!g){g={m:ymOf(D.iss[i]),basis:s.basis,p:s.p,n:0,tf:0,own:0,oal:0,diff:0};R.by.set(key,g);}g.n++;if(!s.ok)g.diff++;
    for(const c of s.comps){g.tf+=c.tf;for(const r of c.rows){if(r.virt)continue;if(r.own)g.own+=r.booked;else g.oal+=r.booked;}}}
  return D._pro=R;}

/* ───────── ③ 화물 ───────── */
const CGA=[{id:'CA-1101',nm:'한빛 로지스틱스',ch:'CASS'},{id:'CA-1102',nm:'대양 포워딩',ch:'CASS'},{id:'CA-1103',nm:'새한 에어카고',ch:'CASS'},{id:'CA-1104',nm:'미래 국제물류',ch:'CASS'},{id:'CA-1105',nm:'동방 익스프레스',ch:'CASS'},
  {id:'GS-JP',nm:'니혼 카고 서비스(일본 화물 총판)',ch:'GSSA',cm:5},{id:'GS-AS',nm:'아시아 에어카고(중국 · 동남아 화물 총판)',ch:'GSSA',cm:5},{id:'GS-NA',nm:'퍼시픽 프레이트 에이전시(미주 화물 총판)',ch:'GSSA',cm:5},{id:'GS-EU',nm:'유로 카고 파트너스(구주 · 대양주 화물 총판)',ch:'GSSA',cm:5}];
const CGC=[{c:'GEN',nm:'일반 화물',k:1},{c:'ELE',nm:'전자 부품',k:1},{c:'PER',nm:'신선 식품',k:1.1},{c:'PIL',nm:'의약품(온도 관리)',k:1.15},{c:'DGR',nm:'위험물',k:1.2,fee:60000}];
const CGW=[[45,.85],[100,.75],[300,.68],[500,.62]],CG_MIN=60000,CG_SEC=130,CG_DUE=30;
const cgRate=(rt,dir,wt)=>{let k=1;for(const b of CGW)if(wt>=b[0])k=b[1];return Math.round((1400+ROUTES[rt].km*.42)*k*(dir?.8:1)/10)*10;};      // 원/kg — 중량 단계가 높을수록 낮은 요율, 인천 도착편은 80%
const cgFsc=rt=>{const km=ROUTES[rt].km;return km<2000?330:km<6000?660:990;};
const cgCharge=(rt,dir,wt,cm)=>{const C=CGC[cm],wc=Math.max(CG_MIN,r100(wt*cgRate(rt,dir,wt)*C.k)),sur=wt*(cgFsc(rt)+CG_SEC)+(C.fee||0);return {wc,sur};};
const gssaOf=rt=>{const r=ROUTES[rt];return r.sub==='일본'?5:r.cont==='AS'?6:r.cont==='NA'?7:8;};
const bizKR=d=>{while(dowOf(d)===0||dowOf(d)===6||HB.KR.has(d))d++;return d;};      // 화물 입금 예정일: 한국 기본 달력의 영업일로 미룸
const cgPer=day=>{const m=ymOf(day),f=ymFirst(m),h=day-f<15?0:1;return {key:m*2+h,from:h?f+15:f,to:h?ymLast(m):f+14};};
function cgo(D){if(D._cgo)return D._cgo;const T=D.T,c0=ymFirst(D.M0-3),awbs=[],byDay=new Map(),bm=new Map(),rw=[];
  const bat=(id,o)=>{let b=bm.get(id);if(!b){b=Object.assign({id,amt:0,n:0,comm:0,kg:0,cca:0},o);bm.set(id,b);}return b;};
  for(let day=c0;day<T;day++)for(let rt=0;rt<ROUTES.length;rt++){if(!ops(rt,day))continue;for(let dir=0;dir<2;dir++){const sg=rt*2+dir,n=2+hash(day*97+sg*5+1)%3+(ROUTES[rt].km>6000?2:0);
    for(let j=0;j<n;j++){const h=hash(day*131+sg*17+j*7+3),u=h%100,lo=u<20?45:u<50?100:u<70?300:u<90?500:1500,hi=u<20?100:u<50?300:u<70?500:u<90?1500:3200,wt=lo+(h>>>8)%(hi-lo),c=(h>>>4)%20,cm=c<10?0:c<14?1:c<17?2:c<19?3:4;
      const ag=dir?gssaOf(rt):(h>>>12)%5,A=CGA[ag],ch=cgCharge(rt,dir,wt,cm),s7=1000000+(day-c0)*2000+sg*40+j,no='990-'+String(s7)+String(s7%7),comm=A.cm?Math.round(ch.wc*A.cm/100):0;
      const a={no,day,rt,dir,ag,cm,wt,rate:cgRate(rt,dir,wt),wc:ch.wc,sur:ch.sur,comm,pcs:1+(h>>>16)%Math.max(1,Math.min(40,Math.round(wt/25)))};awbs.push(a);
      let d=byDay.get(day);if(!d){d={wc:0,sur:0,comm:0,n:0,kg:0};byDay.set(day,d);}d.wc+=ch.wc;d.sur+=ch.sur;d.comm+=comm;d.n++;d.kg+=wt;
      let b;if(A.ch==='CASS'){const P=cgPer(day);b=bat('CASS:'+P.key,{ch:'CASS',key:P.key,from:P.from,to:P.to,end:P.to,due:bizKR(P.to+CG_DUE)});}
      else{const m=ymOf(day);b=bat(A.id+':'+m,{ch:'GSSA',ag,key:m,from:ymFirst(m),to:ymLast(m),end:ymLast(m),due:bizKR(ymLast(m+1))});}
      b.amt+=ch.wc+ch.sur-comm;b.n++;b.comm+=comm;b.kg+=wt;
      /* 재계량 차이(가상): CASS 대리점 운송장 가운데 일부는 터미널 재계량 중량이 신고 중량보다 크다 → 차액을 CCA로 정정 청구 */
      if(A.ch==='CASS'&&hash(s7*7+5)%67===0){const w2=Math.round(wt*(1.06+(hash(s7)%13)/100)),c2=cgCharge(rt,dir,w2,cm),delta=c2.wc+c2.sur-ch.wc-ch.sur;if(delta>0)rw.push({no,a,w2,delta,rday:day+1});}}}}
  /* 지난 건의 CCA는 재계량 5일 뒤 발행된 것으로 둔다(가상). 최근 20일 안의 건은 「발행 대기」 — 화면에서 발행 */
  for(const r of rw){r.auto=r.rday<T-20?1:0;if(r.auto)r.cday=r.rday+5;}
  D._cgo={c0,awbs,byDay,bm,rw,late:null};
  const gl=[...bm.values()].filter(b=>b.ag===6&&b.due<=T).sort((a,b)=>b.due-a.due)[0];D._cgo.late=gl?gl.id:null;      // 가상 사례: 중국 · 동남아 화물 총판의 최근 회차 미입금
  return D._cgo;}
const ccaState=(S,r)=>r.auto?{st:'done',day:r.cday}:(S.ops&&S.ops.cca&&S.ops.cca[r.no])?{st:'issued',day:S.ops.cca[r.no].day,by:S.ops.cca[r.no].by,id:S.ops.cca[r.no].id}:{st:'open'};
function ccaIssue(D,S,no,u){if(!can(S,u,'settle'))return {err:'perm'};const C=cgo(D),r=C.rw.find(x=>x.no===no);if(!r)return {err:'none'};if(ccaState(S,r).st!=='open')return {err:'done'};
  const o=xS(S);o.seq.CCA=(o.seq.CCA||0)+1;const s=dstr(D.T),id='CCA-'+s.slice(2,4)+s.slice(5,7)+'-'+String(o.seq.CCA).padStart(3,'0');o.cca[no]={id,day:D.T,by:u};return {ok:1,id,delta:r.delta};}
function ccaCancel(D,S,no,u){const q=S.ops&&S.ops.cca&&S.ops.cca[no];if(!q)return {err:'none'};if(!can(S,u,'settle'))return {err:'perm'};if(q.day!==D.T)return {err:'day'};delete S.ops.cca[no];return {ok:1};}

/* ───────── ④ 마일리지 ───────── */
const MLG={mem:38,earn:{F:1.25,S:1,L:.7,G:.5,X:0},fv:15,brk:20,unit:12,need:[15000,25000,35000]};      // 회원 비율(%) · 운임 종류별 적립률 · 마일당 공정가치(원) · 소멸 예상률(%) · 이연 단가 = 15 × (1 − 20%) = 12원 · 편도 보너스 공제 마일(단 · 중 · 장거리)
const mlMem=pk=>hash(pk*3+1)%100<MLG.mem;
function mlBase(D,B){if(B._ml)return B._ml;const F0=D.F0,T=D.T,N=T-F0,red=new Float64Array(N+1),redN=new Int32Array(N+1),aw=[];let bal=0,acc=0,use=0;
  for(let k=0;k<N;k++){const day=F0+k;bal+=B.mlD[k];acc+=B.mlD[k];
    for(let rt=0;rt<ROUTES.length;rt++){if(!ops(rt,day))continue;for(let dir=0;dir<2;dir++){const sg=rt*2+dir,n=[2,3,4,6][hash(day*59+sg*13+7)%4],need=MLG.need[RV.regI(rt)];
      for(let j=0;j<n;j++){if(bal<need)break;bal-=need;use+=need;red[k]+=need;redN[k]++;if(day>=T-62)aw.push({day,sg,mi:need,mem:'VL'+String(10000000+hash(day*7+sg*3+j)%89999999)});}}}}
  return B._ml={red,redN,aw,acc,use};}

/* ───────── ⑤ 전자 상품권 ───────── */
const GVB=['한성전자(주)','대명건설(주)','서울메디컬그룹','누리투어 임직원몰','동해상사(주)','새봄카드 포인트몰','미래에듀(주)','한강복지재단'];
function gvLots(D,B){if(B._gv)return B._gv;const T=D.T,mT=ymOf(T),ms=[...B.gvM.keys()].sort((a,b)=>a-b),lots=[];if(!ms.length)return B._gv=lots;
  /* 판매(가상): 첫 결제 월의 전달에 「가장 많이 쓴 달의 1.3배」를 미리 판 것으로 두고(잔액이 음수가 되지 않게), 그 뒤로는 매월 그 달 결제액의 105%쯤을 판다. 당월은 월말까지의 예상 결제액 기준 */
  let mx=0;for(const m of ms)if(m<mT&&B.gvM.get(m)>mx)mx=B.gvM.get(m);if(!mx)mx=Math.max(0,B.gvM.get(mT)||0)*3;
  for(let m=ms[0]-1;m<=mT;m++){const f=ymFirst(m),u=Math.max(0,B.gvM.get(m)||0),need=m<ms[0]?mx*1.3:m<mT?u*1.05:u*(ymLast(m)-f+1)/(T-f+1)*1.05,tot=Math.max(5e6,Math.ceil(need/5e6)*5e6),n=3+hash(m*7+1)%3,s=dstr(f);let rest=tot;
    for(let j=0;j<n;j++){let day=f+1+j*Math.floor(20/n)+hash(m*13+j)%3;while(dowOf(day)===0||dowOf(day)===6)day++;const amt=j===n-1?rest:Math.max(1e6,Math.round(tot/n*(.7+(hash(m*31+j*5)%61)/100)/1e6)*1e6);if(amt<=0||amt>rest)continue;rest-=amt;
      lots.push({id:'GV-'+s.slice(2,4)+s.slice(5,7)+'-'+String(j+1).padStart(2,'0'),m,day,amt,buyer:GVB[hash(m*17+j*3)%GVB.length],seed:1,posted:day<=T});}}
  return B._gv=lots;}
const gvList=S=>{const q=(S.ops&&S.ops.gv)||{};return Object.keys(q).map(id=>Object.assign({id},q[id]));};
function gvSell(D,S,o,u){if(!can(S,u,'acct'))return {err:'perm'};const buyer=txt(o.buyer,40),amt=typeof o.amt==='number'?o.amt:NaN;if(!buyer)return {err:'buyer'};if(!Number.isInteger(amt)||amt<100000||amt>5e8||amt%10000)return {err:'amt'};      // 원래 값 그대로 검사(반올림 · 부호 제거 없음, R30-02)
  const q=xS(S);q.seq.GVS=(q.seq.GVS||0)+1;const s=dstr(D.T),id='GV-'+s.slice(2,4)+s.slice(5,7)+'-9'+String(q.seq.GVS).padStart(2,'0');q.gv[id]={day:D.T,buyer,amt,by:u,memo:txt(o.memo,120)};return {ok:1,id};}
function gvCancel(D,S,id,u){const q=S.ops&&S.ops.gv&&S.ops.gv[id];if(!q)return {err:'none'};if(!can(S,u,'acct'))return {err:'perm'};if(q.day!==D.T)return {err:'day'};delete S.ops.gv[id];return {ok:1};}

/* ───────── 장부 반영 ───────── */
function x15Build(D,S,B,L,fn){const pst=fn.pst,plAdd=fn.plAdd,T=D.T,CG=AGS.CGO,FF=AGS.FFP,X=L.x15={};
  /* 화물 */
  const C=cgo(D);let cgAr=0,cgRev=0;
  for(const [day,d] of C.byDay){pst(day,A_CGR,d.wc+d.sur-d.comm);pst(day,A_CGF,-d.wc);pst(day,A_CGS,-d.sur);plAdd(day,CG,A_CGF,-d.wc);plAdd(day,CG,A_CGS,-d.sur);if(d.comm){pst(day,A_CGC,d.comm);plAdd(day,CG,A_CGC,d.comm);}cgRev+=d.wc+d.sur;}
  const bl=[...C.bm.values()].map(b=>Object.assign({},b)),bById=new Map(bl.map(b=>[b.id,b])),ccas=[];
  for(const r of C.rw){const st=ccaState(S,r);ccas.push(Object.assign({r},st));if(st.st==='open')continue;const P=cgPer(st.day),b=bById.get('CASS:'+P.key)||(()=>{const nb={id:'CASS:'+P.key,ch:'CASS',key:P.key,from:P.from,to:P.to,end:P.to,due:bizKR(P.to+CG_DUE),amt:0,n:0,comm:0,kg:0,cca:0};bl.push(nb);bById.set(nb.id,nb);return nb;})();
    b.amt+=r.delta;b.cca+=r.delta;pst(st.day,A_CGR,r.delta);pst(st.day,A_CGF,-r.delta);plAdd(st.day,CG,A_CGF,-r.delta);}
  for(const b of bl){b.st=b.due>T?'wait':b.id===C.late?'late':'ok';if(b.st==='ok'){pst(b.due,A_CASH,b.amt);pst(b.due,A_CGR,-b.amt);}else cgAr+=b.amt;}
  bl.sort((a,b)=>b.end-a.end||(a.id<b.id?-1:1));X.cg={bat:bl,ccas,rev:cgRev};X.cgAr=cgAr;
  /* 마일리지 */
  const M=mlBase(D,B),U=MLG.unit,N=T-D.F0;let acc=0,use=0;
  for(let k=0;k<N;k++){const day=D.F0+k,a=B.mlD[k],r=M.red[k];if(a){pst(day,A_MLD,a*U);pst(day,A_MLL,-a*U);plAdd(day,FF,A_MLD,a*U);acc+=a;}if(r){pst(day,A_MLL,r*U);pst(day,A_MLR,-r*U);plAdd(day,FF,A_MLR,-r*U);use+=r;}}
  X.ml={acc,use,bal:acc-use,M};X.mlBal=(acc-use)*U;
  /* 상품권 */
  const lots=gvLots(D,B);let sold=0;for(const l of lots)if(l.posted){pst(l.day,A_CASH,l.amt);pst(l.day,A_GVL,-l.amt);sold+=l.amt;}
  const mine=gvList(S);for(const g of mine){pst(g.day,A_CASH,g.amt);pst(g.day,A_GVL,-g.amt);sold+=g.amt;}
  X.gv={lots,mine,sold,used:B.gvU,n:B.gvN};X.gvBal=sold-B.gvU;}

Object.assign(RV,{HOLB,HOLE,HOLC,HOL0,HOL1,holUse,holSig,holCur:()=>HSIG,holBiz,holName,holNext,holList,holAct,PRON,proOf,proSum,CGA,CGC,CGW,CG_MIN,CG_SEC,CG_DUE,cgRate,cgFsc,cgCharge,cgo,cgPer,ccaState,ccaIssue,ccaCancel,MLG,mlMem,mlBase,GVB,gvLots,gvList,gvSell,gvCancel,x15Build});
})(typeof window!=='undefined'?window:globalThis);
