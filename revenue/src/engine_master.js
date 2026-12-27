/* SkyDesk Revenue — 공통 기준 자료(VELA AIR) 만들기(v0.13.1, 27차 R27-01)
   빌드 때(node tools/export_master.js)와 화면 다운로드가 같은 함수를 씀.
   - 빌드: 엔진 기본값 → 저장소 vela_master.json(source 'build')
   - 화면: 이 브라우저의 현재 기준 정보(부서 이름 · 추가 · 사용 중지, 판매처의 당월 관리 부서 변경 포함) → source 'browser' */
(function(){
'use strict';
const RV=(typeof window!=='undefined'?window:globalThis).RV,AL='VL';
const DOW=['일','월','화','수','목','금','토'];
const days=dw=>DOW.map((d,i)=>(dw>>i)&1?i:-1).filter(i=>i>=0);
RV.masterOf=(build,src)=>{const S=src||{};const out={
  schema:'vela-master/1',
  note:'모든 자료는 가상(데모용). 실제 항공사 · 여행사 · 사람과 관계없음. 기준: Liberaura Revenue 엔진',
  build:build||'',
  source:S.source||'build',
  source_note:S.source==='browser'?'이 브라우저의 현재 기준 정보(부서 이름 · 추가 · 사용 중지, 판매처의 관리 부서 변경 중 '+(S.month||'당월')+' 적용분 포함)로 만든 파일. 저장소의 vela_master.json은 빌드 기본값':'빌드 기본값(엔진의 기준 정보). 화면에서 변경한 부서 · 관리 부서는 포함되지 않음 — 그 값은 화면의 「공통 기준 자료 다운로드」로 받음',
  as_of:S.asOf||null,
  airline:{iata:AL,name_ko:'벨라에어',name_en:'VELA AIR',hub:'ICN',flight_format:AL+'{번호}'},
  keys:{ticket:'항공권 번호(13자리, 판매 자료)',pnr:'예약번호',flight:'편명 VL + 번호',flight_date:'운항일 = 그 편 출발 공항의 현지 날짜(YYYY-MM-DD)',seller:'판매처 코드',station:'판매 부서(지점) 코드',dept:'부서 코드(코스트센터)',currency:'통화 ISO 코드'},
  field_notes:{
    'routes.flights':'[0] = org → dst(인천 출발), [1] = dst → org(인천 도착)',
    'routes.days':'운항 요일 번호 — 0 = 일요일 … 6 = 토요일(출발 공항 현지 요일)',
    'partner_segments.flights':'판매 편명. codeshare true이면 VL 판매 편명이고 실제 운항은 operating_carrier · operating_flights',
    'sales_units.station':'사람이 판매하는 판매 부서(본사 발권 HQ · 본사 예약센터 SEL · 공항지점 ICN · 해외 지점 공항 코드)의 거점 코드. null = 판매 부서가 아닌 판매처(홈페이지 · 모바일 앱 · 여행사 · 총판 · 제휴 판매사 · 타사 발권)',
    'sales_units.currency':'판매 보고(DSR)를 하는 판매 부서의 보고 통화(현금 · 계좌이체 수납분). null = 판매 보고를 하지 않는 판매처 — 통화는 거래마다 판매 자료의 통화를 따름',
    'sales_units.settlement':'정산처가 고정된 판매처(여행사 BSP · 총판 · 제휴 판매사 · 타사 발권)의 정산처 코드. null = 직판(홈페이지 · 모바일 앱 · 판매 부서) — 정산처는 거래의 결제 수단(현금 · 카드 · 결제 대행 등)에 따라 거래마다 정해짐',
    'sales_units.dept':'관리 부서(코스트센터) — source build는 기본값, browser는 다운로드한 달의 값',
    'departments.active':'false = 사용 중지(과거 자료의 귀속에는 남음)',
    'version_rule':'다른 데모는 schema가 같고 build가 승인된 값인 파일만 읽음. schema가 다르면 읽지 않고 직전 승인본을 유지'},
  countries:RV.CTRY,
  airports:Object.entries(RV.AP).map(([c,a])=>({iata:c,name_ko:a.nm,country:a.c})),
  routes:RV.ROUTES.map(r=>({org:'ICN',dst:r.b,region:r.cont,sub:r.sub,km:r.km,aircraft:r.ac,seats:r.seats,flights:[AL+r.f[0],AL+r.f[1]],days:days(r.dw),days_ko:days(r.dw).map(i=>DOW[i]).join('')})),
  partners:RV.PRT.filter(Boolean).map(p=>({code:p.id,name_ko:p.nm,kind:p.kind})),
  partner_segments:RV.OSEG.map(o=>Object.assign({partner:RV.PRT[o.p].id,org:o.a,dst:o.b,km:o.km,flights:o.f.map(f=>(o.cs?AL:RV.PRT[o.p].id)+f),codeshare:!!o.cs},o.cs?{operating_carrier:RV.PRT[o.p].id,operating_flights:o.f.map(f=>RV.PRT[o.p].id+f)}:{})),
  booking_classes:RV.CLS.map(c=>({rbd:c.c,brand:RV.BRN[c.br]})),
  currencies:RV.CUR,
  sales_units:RV.AG.map((a,i)=>({code:a.id,name_ko:a.nm,type:RV.AGT?RV.AGT[a.t]||a.t:a.t,market:a.pos||null,station:a.br||null,settlement:a.ent||null,currency:a.cur!=null?RV.CUR[a.cur]:null,dept:RV.ccAgc?RV.ccAgc[i]:null})),
  fleet_proposal:{note:'제안값 — 노선 · 운항 요일을 기준으로 추정한 대수와 가상 등록 부호',
    types:[{type:'B737-8',seats:189,count:5,regs:['VL-B01','VL-B02','VL-B03','VL-B04','VL-B05']},{type:'A330-300',seats:347,count:3,regs:['VL-A01','VL-A02','VL-A03']},{type:'B787-9',seats:290,count:5,regs:['VL-D01','VL-D02','VL-D03','VL-D04','VL-D05']}]},
  departments:RV.CC.map(c=>({code:c.c,name_ko:c.nm,kind:RV.CCT[c.t],parent:c.up||null,role:c.d||'',active:!c.off}))
};return JSON.stringify(out,null,1)+'\n';};
})();
