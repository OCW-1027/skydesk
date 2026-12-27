/* SkyDesk Revenue — 화면 틀(v0.4): 메뉴 체계(사용자별) · 현재 위치 · 종합 현황 대시보드 · 조회 화면 · 시스템 화면
   기존 화면 함수(PAGES.*)가 만든 내용을 구역(section) 단위로 나눠 메뉴 항목별 화면으로 배치한다. */
(function(){
'use strict';
const RV=window.RV,U=window.UI,{ROUTES,OSEG,PRT,CLS,AG,AGT,ENT,AP,CTRY,CONT,CONTS,CUR,PTN,SMN,dstr,ymOf,ymFirst,ymLast,dowOf,AI,ACC,segInfo}=RV;
const {$,$$,esc,N,W,WK,md,mdw,ymK,ymL,pc,T,tbl,segSel,sel,band,hbars,cols,apN,rtN,A,P,PAGES,ACT}=U;

/* ── 메뉴 ── [화면 키, 이름, 설명, 대상(unit 판매 부서 · mgr 부서장 · hq 본사, 없으면 공통)] */
const MENU=[
  {k:'home',nm:'종합 현황',it:[['dash','대시보드',''],['todo','업무함','처리할 업무를 업무 순서(수신 · 판매 보고 · 심사 · 정산 · 마감)에 따라 표시합니다. 위에서부터 처리하면 전월 마감까지 완료할 수 있습니다.'],['cal','업무 일정 · 인수인계','앞으로 14일의 입금 · 기한 · 마감 일정, 업무별 주기 · 담당 역할 · 관련 화면, 현재 남아 있는 업무를 한 화면에 표시합니다. 담당자가 변경되어도 이 화면에서 업무를 인계받을 수 있습니다.'],['hand','인계서','휴가나 담당 변경 시 남은 업무와 의견을 인계서로 전달하고, 인수자가 수령을 확인합니다.','hq']]},
  {k:'in',nm:'자료 수신',it:[['in-err','수신 오류 · 보류','누락되었거나 오류가 있는 자료는 장부에 반영하지 않고 이 화면에 보류합니다.'],['in-stat','수신 현황','판매 · 결제 · 탑승 자료의 최근 7일 수신 현황과 자료별 수신 항목입니다.'],
    ['in-up','자료 업로드','예약 · 발권 시스템에서 추출한 탑승 구간 파일을 업로드하여 형식을 검사합니다. 같은 양식의 가상 파일을 다운로드하거나 바로 업로드할 수 있습니다.'],['in-feed','업로드 자료 분석','업로드 파일의 월별 · 노선별 · 판매 경로별 집계와 장부 대조 결과입니다.']]},
  {k:'dsr',nm:'판매 보고',it:[['dsr-stat','DSR 현황','판매 부서(본사 발권 · 예약센터 · 지점)별 일일 판매 보고(DSR)의 작성 · 결재 · 검증 진행 현황입니다.'],
    ['dsr-my','작성 · 상신','영업일별 현금 · 계좌이체 수납분의 실사액과 입금 내역을 입력하고 통장 사본을 첨부해 결재를 상신합니다. 카드 결제분은 자동으로 반영됩니다.','unit'],['dsr-apv','결재함','판매 담당이 상신한 판매 보고를 검토해 결재하거나 반려합니다. 결재하면 본사 수입관리팀으로 접수됩니다.','mgr'],
    ['dsr-chk','접수 · 검증','부서장 결재를 마친 판매 보고를 시스템 판매 자료 · 은행 입금 내역 · 통장 사본과 대조해 승인하거나 반려합니다. 승인한 날 현금 입금이 장부에 확정됩니다.','hq'],
    ['dsr-diff','과부족 · 입금 미확정','현금 과부족 처리와 승인 전 현금 · 계좌이체 수납분 현황입니다.','hq'],['dsr-bank','은행 입금 내역','판매 부서 수납 계좌의 입금 내역과 판매 보고 대조 상태입니다.','hq']]},
  {k:'sale',nm:'판매 관리',it:[['tx','항공권 조회','예약번호 · 항공권 번호 · 승객 성 · 판매처 이름으로 조회합니다. 거래를 선택하면 발권부터 현재까지의 처리 이력을 표시합니다.'],['sale-dsr','정산처별 일일 판매','정산처별 일일 판매 · 환불 실적입니다.'],
    ['sale-chan','판매처별 판매','판매처별 월 발권 실적과 판매 수수료입니다.'],['sale-rf','환불 내역','월별 환불 처리 내역과 환불 수수료 · 노쇼 위약금 징수 현황입니다.'],['sale-cg','변경 내역','월별 탑승일 변경 내역과 변경 수수료 · 운임 차액 징수 현황입니다.'],['sale-void','무효 · 교환 발권','여행사가 발권 당일 무효 처리한 항공권과, 탑승일 변경으로 새 번호로 다시 발행한 교환 발권 내역입니다. BSP 대조에서 이 기록과 번호로 대조합니다.']]},
  {k:'flown',nm:'운송 실적',it:[['fl-day','편별 탑승 실적','일자별 · 편별 탑승객과 수익입니다. 미래 일자는 예약 현황을 표시합니다.'],['fl-route','노선 수익','노선별 · 대륙별 월 탑승 수익과 탑승률입니다.'],['fl-ns','노쇼 · 미사용 항공권','탑승일이 지났으나 환불 · 만료되지 않은 항공권입니다. 유효기간 만료일에 수익으로 전환됩니다.']]},
  {k:'fare',nm:'운임 승인',it:[['ru-areq','운임 기안 · 결재','영업 담당이 할인 · 무상 운임을 기안하고 영업 팀장이 결재합니다. 결재가 완료되면 승인 번호가 등록되어 심사에 바로 적용되고, 결재 문서는 그룹웨어로 전송합니다.'],
    ['ru-auth','승인 번호','공시 운임보다 낮은 운임이나 무상 항공권의 근거가 되는 승인 번호를 표준 양식 하나로 등록합니다. 등록한 조건으로 항공권을 자동 대조합니다.']]},
  {k:'audit',nm:'심사',it:[['au-new','심사 적발','운임표와 규정에 따라 재계산하여 적발한 과소 징수 건입니다. 여행사 귀책 건은 ADM으로 청구하고, 직판 건은 내부 시정을 요청합니다.'],['au-adm','ADM 관리','발행한 ADM의 소명 · 확정 · 수금 진행 현황입니다.'],
    ['au-int','내부 시정','직판(본사 · 지점) 귀책 건의 시정 요청 현황입니다.'],['au-end','종결 내역','수금 완료 · 철회 · 시정 완료 · 이상 없음으로 종결한 건입니다.'],['au-wv','수수료 면제 내역','변경 · 환불 수수료를 면제 처리한 건과 면제 사유입니다.'],['au-auth','승인 번호 대조','항공권에 기재된 승인 번호를 등록된 조건과 자동 대조한 결과입니다. 항공권 한 건마다 판정 하나로 표시합니다.'],['au-fix','정정 · 결재','수신한 자료는 수정하지 않습니다. 오류가 있는 내용은 정정 요청으로 상신하여 사유와 증빙을 첨부하고, 결재를 받으면 원래 값은 유지한 채 정정 값으로 판정합니다.']]},
  {k:'settle',nm:'정산',it:[['st-rec','입금 대조','정산처 청구액과 실제 입금액을 대조합니다. 일치 건은 자동 처리하고 불일치 건만 표시합니다.'],['st-bsp','BSP 대조','여행사가 BSP에 보고한 판매 내역을 자사 항공권과 항공권 번호로 대조합니다. 금액 차이는 심사 적발과 연결하고, 파일 합계는 정산 회차 청구액과 대조합니다.'],['st-bsx','BSP 차이 관리','BSP 대조에서 나온 차이의 담당자, 회신 기한, 처리 결과, 남은 금액을 건별로 관리합니다.'],['st-ent','정산처별 현황','정산처별 입금 대기 · 미입금 · 최근 입금 현황입니다.'],['st-batch','정산 회차별 내역','정산처의 회차별 청구액 · 입금액 · 차이입니다.'],
    ['st-age','매출채권 연령 분석','입금 예정일 기준 매출채권의 경과 기간별 금액입니다.'],['st-ich','타사 정산','제휴 항공사와의 인터라인 · 공동운항 청구액과 피청구액을 월 단위로 상계합니다.'],['st-rej','타사 청구 이의','제휴 항공사의 청구서를 자사 계산액과 구간별로 대조하고, 차이가 나는 구간에 이의를 제기해 회수하거나 수용 · 종결합니다.'],['st-pro','운임 배분 명세','타사 연결 · 타사 발권 · 자사 이원 항공권의 쿠폰 운임이 배분 협정(다자간 MPA · 특별 SPA)대로 배분되었는지 건별로 재계산해 장부와 대조합니다.'],['st-cgo','화물 정산','화물 운송장(AWB)별 운임과 CASS · 해외 화물 총판 회차의 입금 현황, 재계량 차이에 따른 운임 정정(CCA)을 관리합니다.'],['st-acm','ACM 관리','대리점에 환급할 금액을 ACM으로 기안 · 결재 · 발행하고 지급을 확인합니다. 수금 후 환급한 ADM도 함께 조회합니다.'],['st-cb','지불 거절 관리','카드사가 매입 대금에서 차감한 지불 거절(차지백) 거래를 건별로 소명하고, 승소 · 패소 결과에 따라 정리합니다.'],['st-tax','세금 · 공항료 납부','탑승분 세금 · 공항료의 납부 일정과 공항별 징수 내역입니다.']]},
  {k:'acct',nm:'회계 · 마감',it:[['ac-un','선수금 현황','판매 대금 전액의 현재 상태(수익 전환 · 환불 · 만료 · 잔액)를 확인합니다.'],['ac-rev','수익 인식','월별 수익 인식 내역입니다.'],['ac-gl','전표 요약','월 단위 계정별 차변 · 대변 금액, 대차 일치 여부와 부채 잔액의 추이를 확인합니다.'],['ac-brk','만료 수입 추정','노쇼 뒤 환불하지 않은 쿠폰의 만료 수입을 만료일 전에 추정 인식하는 기준과 월별 추정액입니다. 기준은 기안 · 결재를 거쳐 적용합니다.'],
    ['ac-mlg','마일리지 이연수익','회원 탑승분에 적립한 마일리지를 여객 수입에서 차감해 이연수익으로 계상하고, 보너스 항공권 탑승 시 수익으로 전환한 내역입니다.'],['ac-gv','상품권 선수금','전자 상품권의 판매 · 항공권 결제 · 환불 복원 내역과 잔액입니다. 법인 판매분을 등록합니다.'],['close','월 마감','한 달의 자료가 모두 수신되고 서로 일치하는지 확인한 뒤 수치를 확정합니다.'],['ac-pack','마감 자료','월 마감 처리 시점의 점검 결과, 장부 검증, 전표 요약, 월말 잔액, 미결 항목을 보관하고 현재 장부와 비교합니다.'],['ac-snd','회계 전송 대조','회계 시스템으로 전송한 부서별 전표의 접수 · 반려 결과를 전송 금액과 대조하고, 재전송과 취소 전표를 연결합니다.'],['ac-ver','장부 검증','장부 잔액과 명세 합계가 일치하는지 상시 검증합니다.']]},
  {k:'rep',nm:'보고서',it:[['rp-chart','경영 요약','일별 수익, 대륙 · 판매 지역 · 판매 유형 · 노선별 실적 그래프입니다.'],['rp-exc','예외 현황','입금 지연 채권, 장기 미회수 ADM, 기한이 지난 판매 보고, 마감 미충족 · 확인 항목, 할인 한도 사용을 한 화면에 모은 경영 보고용 현황입니다.'],['rp-region','지역별 매출','대륙별 탑승 수익과 판매 지역 · 판매 유형별 판매액입니다.'],['rp-tax','세금 · 공항료 집계','출발 공항별 세금 · 공항료 징수액과 기준액 대조입니다.'],['rp-cc','부서별 집계','부서 코드표의 귀속 규칙에 따라 금액을 부서별로 집계하고 장부와 대조합니다. 「부서 손익」에서는 부서별 전표를, 「예산 대비」에서는 판매 목표 · 할인 한도 대비 실적을 조회합니다.']]},
  {k:'rules',nm:'기준 정보',it:[['ru-route','노선 · 운임','노선, 기준 운임, 등급별 비율과 운임 조정 기준입니다. 금액과 요율은 데모용 가상 값입니다. 기준 운임의 변경은 「기준 정보 변경」에서 기안 · 결재합니다.'],['ru-fee','세금 · 수수료','세금 · 공항료와 변경 · 환불 · 노쇼 수수료 기준입니다.'],
    ['ru-fx','환율','통화별 기준 환율입니다. 외화 판매분은 발권 월 적용 환율로 원화 환산합니다.'],['ru-hol','공휴일 달력','판매 부서가 있는 나라의 공휴일입니다. 현금 · 계좌이체 수납분의 입금 기한을 그 나라의 은행 영업일로 계산하는 데 사용합니다.'],['ru-oal','제휴 항공사','인터라인 · 공동운항 제휴 항공사와 정산 요율입니다.'],['ru-ag','판매처 · 정산처','판매처, 정산처, 계정 과목입니다.'],['ru-mst','기준 정보 변경','노선 기준 운임과 판매처 계약 수수료율을 기안 · 결재해 적용일부터 반영합니다. 적용 예정 값과 변경 이력을 함께 표시합니다.'],['ru-cc','부서 · 코스트센터','부서 코드표입니다. 판매액 · 수수료 · 할인 · 과부족 · 심사 금액의 귀속 부서를 이 표 하나로 정합니다. 표는 관리 영역의 처리 권한이 있는 사용자가 편집합니다.']]},
  {k:'adm',nm:'관리',it:[['ad-user','계정 관리','사용자 계정을 등록 · 수정하고 역할을 지정합니다. 퇴직 · 전출한 사용자의 계정은 사용 중지로 전환합니다.'],['ad-role','역할 · 권한','역할별로 업무 영역의 권한(없음 · 조회 · 처리)을 정합니다. 사용자에게는 역할을 지정해 권한을 부여합니다.'],
    ['ad-menu','메뉴 관리','업무 영역과 세부 화면의 표시 이름 · 순서 · 사용 여부를 정합니다. 변경하면 모든 사용자의 메뉴에 바로 적용됩니다.'],['ad-chk','권한 점검','직무 분리 충돌과 확인이 필요한 계정을 점검하고, 정기 점검 결과를 기록합니다.'],['ad-log','접속 · 변경 이력','계정 · 권한 · 메뉴의 변경 내역과 사용자 접속 기록입니다.']]},
  {k:'sys',nm:'설정',it:[['sy-log','처리 이력','이 브라우저에서 수행한 처리 내역입니다.'],['sy-if','연계 현황','외부 시스템 연계별 최근 수신 상태입니다.'],['help','도움말','Liberaura Revenue는 항공사 수입관리 부서의 재무 업무(판매 대금 수납, 판매 보고 결재, 심사, 탑승 실적에 따른 수익 인식, 정산, 월 마감)를 하나의 흐름으로 관리하는 데모입니다.']]}];
const VKEY={};MENU.forEach(m=>m.it.forEach(x=>VKEY[x[0]]={mod:m,nm:x[1],lead:x[2],aud:x[3]}));
/* 메뉴 관리 설정(S.cfg.menu: 표시 이름 · 순서 · 사용 여부)을 MENU · VKEY에 반영. MENU0 = 기본 구성 */
const MENU0=MENU.map(m=>({k:m.k,nm:m.nm,it:m.it.map(x=>x.slice())}));U.MENU0=MENU0;
const FIXM=U.FIXM={adm:1},FIXI=U.FIXI={'ad-user':1,'ad-role':1,'ad-menu':1,help:1,tx:1,'dsr-stat':1,'dsr-my':1};   // 사용 중지할 수 없는 항목
U.menuOrd=()=>{const c=U.cfg().menu,ord=(c.mord||[]).filter(k=>MENU0.some(m=>m.k===k));MENU0.forEach(m=>{if(!ord.includes(m.k))ord.push(m.k);});return ord;};
U.itemOrd=mk=>{const c=U.cfg().menu,m0=MENU0.find(m=>m.k===mk),io=(c.iord[mk]||[]).filter(k=>m0.it.some(x=>x[0]===k));m0.it.forEach(x=>{if(!io.includes(x[0]))io.push(x[0]);});return io;};
function applyMenu(){const c=U.cfg().menu;MENU.length=0;for(const k in VKEY)delete VKEY[k];
  for(const mk of U.menuOrd()){if(c.off[mk]&&!FIXM[mk])continue;const m0=MENU0.find(m=>m.k===mk);
    const it=U.itemOrd(mk).map(k=>m0.it.find(x=>x[0]===k)).filter(x=>!c.off[x[0]]||FIXI[x[0]]).map(x=>[x[0],c.nm[x[0]]||x[1],x[2],x[3]]);if(!it.length)continue;
    const m={k:mk,nm:c.nm[mk]||m0.nm,it};MENU.push(m);it.forEach(x=>VKEY[x[0]]={mod:m,nm:x[1],lead:x[2],aud:x[3]});}}
const ALIAS={'in-fx':()=>'ru-fx',today:()=>'dash',in:()=>'in-err','in-br':()=>'dsr-stat',settle:()=>'st-rec',audit:()=>({new:'au-new',adm:'au-adm',int:'au-int',end:'au-end'})[P.au.tab]||'au-new',unearned:()=>'ac-un',report:()=>'rp-chart',rules:()=>'ru-route','sy-user':()=>'ad-user'};
U.MENU=MENU;
/* 사용자별 메뉴: 판매 부서 사용자는 「판매 보고」의 자기 부서 화면과 도움말만, 본사 사용자는 역할의 권한이 조회 이상인 업무 영역만 사용 */
const vis=(m,x)=>{const me=U.me();if(me.unit!=null)return m.k==='dsr'?(!x[3]||x[3]==='unit'||(x[3]==='mgr'&&me.role==='부서장')):x[0]==='help';
  if(x[3]==='unit'||x[3]==='mgr')return false;return x[0]==='help'||U.lv(m.k)>=1;};
const canSee=k=>{const v=VKEY[k];return !!v&&vis(v.mod,[k,v.nm,v.lead,v.aud]);};U.canSee=canSee;
/* 다른 사용자 기준으로 화면을 볼 수 있는지(사용자를 바꾸거나 저장하지 않고 확인, 최신 메뉴 설정 반영) */
U.canSeeAs=(id,k)=>{applyMenu();const p=A.S.me;A.S.me=id;try{return canSee(k);}finally{A.S.me=p;}};
/* 해당 업무 영역의 처리 권한이 있는 사용자 중 권한 범위가 가장 좁은 사용자(사용자 전환 안내용) */
U.pick=mod=>U.HQU.map(id=>U.USERS[id]).filter(u=>u.st==='on'&&U.permOf(u.role)[mod]===2).sort((a,b)=>{const n=u=>Object.values(U.permOf(u.role)).filter(v=>v===2).length;return n(a)-n(b);})[0];

/* 기존 화면을 구역 단위로 나누는 도우미 */
const secs=h=>h.match(/<section[\s\S]*?<\/section>/g)||[];
const strip=h=>h.replace(/<h1>[\s\S]*?<\/h1>/,'').replace(/<p class="lead"[^>]*>[\s\S]*?<\/p>/,'');
const noH2=h=>h.replace(/<h2>[\s\S]*?<\/h2>/,'');
const noSt=h=>h.replace(/<section style="[^"]*">/g,'<section>');
const months=()=>{const a=[];for(let m=A.D.M0-3;m<=A.D.M0;m++)a.push([m,ymK(m)]);return a;};
const more=tot=>tot>P.gn?`<div class="bar"><button type="button" class="btn q" data-act="set" data-k="gn" data-v="${P.gn+60}">다음 60건 (잔여 ${N(tot-P.gn)}건)</button></div>`:'';
const sumBar=items=>`<div class="pipe">${items.map(x=>`<div><span>${x[0]}</span><b>${x[1]}</b>${x[2]?`<small>${x[2]}</small>`:''}</div>`).join('')}</div>`;
U.sumBar=sumBar;U.more=more;
const csvBtn='<button type="button" class="btn g" data-act="gridCsv">CSV</button>';
ACT.gridCsv=()=>{if(A.gridCsv)U.dl(A.gridCsv[0],A.gridCsv[1]);};
const docA=i=>`<a href="#/doc/${i}">${RV.docNo(A.D,i)}</a>`;

/* ── 종합 현황: 대시보드 ── */
const GEO={ICN:[37.46,126.44],NRT:[35.77,140.39],KIX:[34.43,135.24],FUK:[33.59,130.45],PVG:[31.14,121.81],BKK:[13.69,100.75],DAD:[16.04,108.2],SIN:[1.36,103.99],SYD:[-33.95,151.18],LAX:[33.94,-118.41],JFK:[40.64,-73.78],FRA:[50.03,8.57],CDG:[49.01,2.55]};
const SHORT={NRT:'도쿄',KIX:'오사카',FUK:'후쿠오카',PVG:'상하이',BKK:'방콕',DAD:'다낭',SIN:'싱가포르',SYD:'시드니',LAX:'로스앤젤레스',JFK:'뉴욕',FRA:'프랑크푸르트',CDG:'파리'};
const ADJ={NRT:-10,KIX:2,FUK:10,FRA:-7,CDG:7,PVG:-14,BKK:6,DAD:-2,SIN:-8},LSIDE={PVG:'r'};
const brg=(a,b)=>{const r=Math.PI/180,p1=a[0]*r,p2=b[0]*r,dl=(b[1]-a[1])*r,y=Math.sin(dl)*Math.cos(p2),x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);return (Math.atan2(y,x)/r+360)%360;};
const rad=km=>62+150*Math.sqrt(Math.max(0,km-400)/10800);
function hubMap(m){const {D,L}=A,rr=RV.routeRep(D,L,m),cx=330,cy=232,mx=Math.max(1,...rr.map(x=>x.rev)),mp=Math.max(1,...rr.map(x=>x.pax));
  const nodes=rr.map(x=>{const b=x.r.b,th=(brg(GEO.ICN,GEO[b])+(ADJ[b]||0))*Math.PI/180,R=rad(x.km),px=cx+R*Math.sin(th),py=cy-R*Math.cos(th);return {x,b,px,py,r:5+11*Math.sqrt(x.rev/mx),w:1.4+4.2*x.pax/mp,lf:x.seats?x.pax/x.seats*100:0};});
  const arc=n=>{const dx=n.px-cx,dy=n.py-cy,d=Math.hypot(dx,dy),k=.2,qx=cx+dx/2-dy*k,qy=cy+dy/2+dx*k-d*.06;return `M${cx} ${cy}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${n.px.toFixed(1)} ${n.py.toFixed(1)}`;};
  const rings=[2000,5000,10000].map(k=>`<circle cx="${cx}" cy="${cy}" r="${rad(k).toFixed(1)}" class="ring"/><text x="${cx}" y="${(cy+rad(k)+11).toFixed(1)}" class="rl" text-anchor="middle">${N(k)}km</text>`).join('');
  const lab=n=>{const side=LSIDE[n.b]||(n.px>=cx?'r':'l'),t=`${SHORT[n.b]} <tspan class="lf">${n.lf.toFixed(1)}%</tspan>`;
    if(side==='b')return `<text x="${n.px.toFixed(1)}" y="${(n.py+n.r+13).toFixed(1)}" text-anchor="middle" class="nl">${t}</text>`;
    return `<text x="${(n.px+(side==='r'?n.r+6:-n.r-6)).toFixed(1)}" y="${(n.py+4).toFixed(1)}" text-anchor="${side==='r'?'start':'end'}" class="nl">${t}</text>`;};
  return `<svg class="hubsvg" viewBox="0 0 660 452" role="img" aria-label="인천 기점 노선망 현황: ${esc(nodes.map(n=>SHORT[n.b]+' 수익 '+WK(n.x.rev)+' 탑승률 '+n.lf.toFixed(1)+'%').join(', '))}">
    <defs><radialGradient id="hg" cx="50%" cy="51%" r="60%"><stop offset="0" stop-color="#e4ecf5"/><stop offset=".55" stop-color="#f4f7fa"/><stop offset="1" stop-color="#fff"/></radialGradient>
      <linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a2140"/><stop offset="1" stop-color="#5f8cc8"/></linearGradient></defs>
    <rect width="660" height="452" fill="url(#hg)" rx="10"/>${rings}
    ${nodes.map(n=>`<path d="${arc(n)}" class="ash" stroke-width="${(n.w+2).toFixed(1)}" transform="translate(0,5)"/>`).join('')}
    ${nodes.map(n=>`<path d="${arc(n)}" class="arc" stroke-width="${n.w.toFixed(1)}"/>`).join('')}
    ${nodes.map(n=>`<g class="nd" tabindex="0" data-tip="${esc(rtN(n.x.rt))} — 수익 ${W(n.x.rev)} · 탑승객 ${N(n.x.pax)}명 · 탑승률 ${n.lf.toFixed(1)}% · 이원 ${N(n.x.tr)}명"><circle cx="${n.px.toFixed(1)}" cy="${(n.py+3).toFixed(1)}" r="${n.r.toFixed(1)}" class="nsh"/><circle cx="${n.px.toFixed(1)}" cy="${n.py.toFixed(1)}" r="${n.r.toFixed(1)}" class="nc"/><circle cx="${n.px.toFixed(1)}" cy="${n.py.toFixed(1)}" r="13" fill="transparent"/></g>${lab(n)}`).join('')}
    <circle cx="${cx}" cy="${cy+3}" r="13" class="nsh"/><circle cx="${cx}" cy="${cy}" r="13" class="hubc"/><text x="${cx}" y="${cy+4}" text-anchor="middle" class="hubt">ICN</text></svg>`;}
const TZ=[['서울','본사','Asia/Seoul'],['도쿄','NRT · KIX · FUK','Asia/Tokyo'],['상하이','PVG','Asia/Shanghai'],['방콕','BKK','Asia/Bangkok'],['싱가포르','SIN','Asia/Singapore'],['시드니','SYD','Australia/Sydney'],['로스앤젤레스','LAX','America/Los_Angeles'],['뉴욕','JFK','America/New_York'],['프랑크푸르트','FRA','Europe/Berlin'],['파리','CDG','Europe/Paris']];
function clockTxt(tz,now){try{const p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hour12:false,day:'2-digit',month:'2-digit',weekday:'short'}).formatToParts(now),g=t=>(p.find(x=>x.type===t)||{}).value||'';
  const h=+g('hour'),wk={Sun:'일',Mon:'월',Tue:'화',Wed:'수',Thu:'목',Fri:'금',Sat:'토'}[g('weekday')]||'';return {t:g('hour')+':'+g('minute'),d:g('month')+'-'+g('day')+' ('+wk+')',day:h>=6&&h<18};}catch(e){return {t:'—',d:'',day:true};}}
U.tick=()=>{const now=new Date();$$('[data-tz]').forEach(e=>{const c=clockTxt(e.dataset.tz,now);e.querySelector('b').textContent=c.t;e.querySelector('em').textContent=c.d;e.classList.toggle('night',!c.day);});};
setInterval(()=>{if(document.querySelector('[data-tz]'))U.tick();},15000);
function fxRows(){const T0=A.D.T,r=[];for(let c=1;c<CUR.length;c++){const u=c===1?100:1,a=RV.fxDay(c,T0)*u,b=RV.fxDay(c,T0-1)*u;r.push({c,code:CUR[c],unit:u,a,b,d:a-b});}return r;}
const FXN={JPY:'일본 엔',CNY:'중국 위안',THB:'태국 밧',USD:'미국 달러',SGD:'싱가포르 달러',AUD:'호주 달러',EUR:'유로'};
const fxD=x=>x.d>0?`<span class="up">▲ ${x.d.toFixed(2)}</span>`:x.d<0?`<span class="dn">▼ ${(-x.d).toFixed(2)}</span>`:'<span class="mut">— 0.00</span>';
function vDash(){const {D,S,L}=A,T0=D.T,dt=new Date(A.ASOF+'T00:00:00'),pm=D.M0-1,m=P.dash.m,td=U.todos();
  const fl=RV.fltDay(D,S,T0).sort((a,b)=>ROUTES[a.rt].f[a.leg]-ROUTES[b.rt].f[b.leg]),fp=fl.reduce((s,x)=>s+x.pax,0),fs=fl.reduce((s,x)=>s+x.seats,0);
  const rM=L.ma.get(D.M0)||new Float64Array(ACC.length),rev=-(rM[AI[4100]]+rM[AI[4110]]+rM[AI[4210]]),rP=L.ma.get(pm)||new Float64Array(ACC.length),revP=-(rP[AI[4100]]+rP[AI[4110]]+rP[AI[4210]]);
  const sold=L.evm.get(D.M0+'|iss')||0,cr=RV.contRep(D,L,pm),pp=cr.reduce((s,x)=>s+x.pax,0),ps=cr.reduce((s,x)=>s+x.seats,0),closed=RV.isClosed(D,S,pm),cc=RV.closeCheck(D,S,L,pm),okN=cc.filter(x=>x.ok&&!x.warn).length;
  const kp=(lab,val,sub)=>`<div class="kp"><span>${lab}</span><strong>${val}</strong><small>${sub}</small></div>`;
  const crm=RV.contRep(D,L,m),ct=crm.reduce((s,x)=>s+x.rev,0);
  return `<div class="dash">
  <section class="hero">
    <div class="hero-h"><div><h1>벨라에어 수입관리 종합 현황</h1><p>${dt.getFullYear()}년 ${dt.getMonth()+1}월 ${dt.getDate()}일 ${U.DW[dt.getDay()]}요일 · ${closed?ymK(pm)+' 마감 완료':ymK(pm)+' 마감 진행 중 ('+okN+'/'+cc.length+')'}</p></div>
      <div class="hbtns"><button type="button" class="hbtn g" data-act="tourStart">시연 경로</button><a class="hbtn" href="#/todo">업무함 <b>${td.n}</b></a></div></div>
    <div class="kps">${kp('금일 운항',`${N(fl.length)}편`,`예약 ${N(fp)}명 · 예약률 ${pc(fp,fs)}`)}${kp(`${ymK(D.M0)} 탑승 수익`,WK(rev),`전월 ${WK(revP)}`)}${kp(`${ymK(D.M0)} 판매`,WK(sold),'운임 + 유류할증료 + 부가서비스')}${kp(`${ymK(pm)} 탑승률`,pc(pp,ps),`탑승객 ${N(pp)}명`)}${kp('선수금 잔액',WK(L.unBal),`매출채권 ${WK(L.bal[AI[1200]])}`)}</div></section>
  <section class="clk" aria-label="각 지역 시각">${TZ.map(z=>`<div data-tz="${z[2]}" data-tip="${z[0]} (${z[1]})"><span>${z[0]}</span><b>—</b><em></em></div>`).join('')}</section>
  <div class="dg x16">${U.X16.cashCard()}${U.X16.dsrCard()}</div>
  <div class="dg a">
    <section class="card"><header><h2>노선망 현황</h2><div class="bar">${segSel('dash.m',[[pm,ymK(pm)+' 실적'],[D.M0,ymK(D.M0)+' 누계']],m)}</div></header>${hubMap(m)}
      <p class="sm mut">원의 크기는 탑승 수익, 선의 굵기는 탑승객 수, 숫자는 탑승률입니다. 방위와 거리는 인천을 기준으로 개략 표시한 것입니다. 노선에 커서를 올리면 상세 수치가 표시됩니다. <a href="#/fl-route">노선 수익</a></p></section>
    <div class="dcol">
      <section class="card"><header><h2>기준 환율</h2><span class="sm mut">${md(T0)} · 가상</span></header>
        <table class="fxt"><thead><tr><th>통화</th><th>기준 환율(원)</th><th>전일 대비</th></tr></thead><tbody>${fxRows().map(x=>`<tr><td><b>${x.code}</b> <span class="sm mut">${x.unit>1?x.unit+' ':''}${FXN[x.code]}</span></td><td class="num">${fx2(x.a)}</td><td class="num">${fxD(x)}</td></tr>`).join('')}</tbody></table>
        <p class="sm mut" style="margin:8px 0 0">외화 판매분은 발권 월 적용 환율로 환산합니다. <a href="#/ru-fx">환율</a></p></section>
      <section class="card"><header><h2>대륙별 탑승 수익</h2><span class="sm mut">${ymK(m)}</span></header>${hbars(crm.map(x=>({nm:CONT[x.cont],v:x.rev,note:pc(x.rev,ct)})),{cls:'tight'})}</section>
    </div></div>
  <div class="dg b">
    <section class="card board"><header><h2>금일 운항 · 예약 현황</h2><span class="sm mut">${mdw(T0)} · ${N(fl.length)}편</span></header>
      <table class="brd"><thead><tr><th>편명</th><th>구간</th><th class="mh">기종</th><th>예약 / 좌석</th><th>예약률</th><th class="mh">예상 수익</th></tr></thead><tbody>${fl.map(x=>{const r=ROUTES[x.rt],g=segInfo(x.sg),p=x.pax/x.seats*100;return `<tr><td><b>${g.flt}</b></td><td><span class="iata">${g.org}</span><i class="ar"></i><span class="iata">${g.dst}</span> <span class="sm mut mh">${apN(g.leg?g.org:g.dst)}</span></td><td class="mh">${r.ac}</td><td class="num">${N(x.pax)} / ${x.seats}</td><td><span class="lfb"><i style="width:${Math.min(100,p).toFixed(0)}%"></i></span><span class="lfv">${p.toFixed(0)}%</span></td><td class="num mh">${WK(x.rev)}</td></tr>`;}).join('')}</tbody></table>
      <p class="sm mut" style="margin:8px 0 0">금일 출발편의 현재 예약 기준입니다. 탑승 실적은 익일 탑승 자료 수신 후 확정됩니다. <a href="#/fl-day">편별 탑승 실적</a></p></section>
    <div class="dcol">
      <section class="card"><header><h2>업무함</h2><a class="sm" href="#/todo">전체 ${td.n}건</a></header>
        ${td.n?`<ul class="tdl">${td.slice(0,td.n).map(t=>`<li class="lv-${t.lv}"><span class="stp">${t.stp}</span><button type="button" class="lnk2" data-act="go" data-to="${t.go}"${t.set?` data-set="${t.set}"`:''}>${t.h}</button></li>`).join('')}</ul>`:'<p class="done" style="margin:0">미처리 업무가 없습니다.</p>'}</section>
      <section class="card"><header><h2>${ymK(pm)} 마감 진행</h2><a class="sm" href="#/close?cl=${pm}">월 마감</a></header>${U.X16.closeBody()}</section>
    </div></div>
  <section class="card"><header><h2>일별 탑승 수익</h2><span class="sm mut">최근 30일 · <a href="#/rp-chart">경영 요약</a></span></header>${U.dayChart(30,160)}</section>
  </div>`;}

/* ── 업무함 ── */
function vTodo(){const {D,S,L}=A,td=U.todos(),pm=D.M0-1,closed=RV.isClosed(D,S,pm);
  return `${td.n?'':`<p class="done">미처리 업무가 없습니다.${closed?' '+ymK(pm)+' 마감도 완료했습니다.':''}</p>`}
    ${td.length?`<ul class="todo">${td.map(t=>`<li class="lv-${t.lv}"><span class="stp">${t.stp}</span><div><b>${t.h}</b><p>${t.p}</p></div><button type="button" class="btn${t.lv==='inf'?' q':' g'}" data-act="go" data-to="${t.go}"${t.set?` data-set="${t.set}"`:''}>${t.b}</button></li>`).join('')}</ul>`:''}
  <section style="margin-top:30px"><h2>잔액 현황 <span class="sm mut">${md(D.T)} 기준</span></h2><div class="figs">
    <div><span>${T('선수금')}</span><strong>${WK(L.unBal)}</strong><small>미사용 쿠폰 ${N(L.cnt.O+L.cnt.N+L.cnt.W)}장</small><button type="button" class="why" data-act="why" data-k="un">산출 근거</button></div>
    <div><span>${T('매출채권')}</span><strong>${WK(L.bal[AI[1200]])}</strong><small>정산처 입금 대기</small><button type="button" class="why" data-act="why" data-k="ar">산출 근거</button></div>
    <div><span>${T('예수금')} <em>세금 · 공항료</em></span><strong>${WK(-L.bal[AI[2200]])}</strong><small>납부 대행 금액</small><button type="button" class="why" data-act="why" data-k="tax">산출 근거</button></div>
    <div><span>ADM 미수금</span><strong>${WK(A.adm.ar)}</strong><small>발행 후 수금 대기</small><button type="button" class="why" data-act="why" data-k="adm">산출 근거</button></div></div></section>`;}

/* ── 조회 화면(신규) ── */
const fx2=v=>v.toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:2});
function vFx(){const D=A.D,r=fxRows(),ms=months();
  return `<section>${tbl([{h:'통화'},{h:'단위',a:'c'},{h:`금일 기준 환율<br>${md(D.T)}`,a:'r'},{h:'전일',a:'r'},{h:'전일 대비',a:'r'}].concat(ms.map(x=>({h:x[1]+'<br>적용 환율',a:'r'}))),
    r.map(x=>[{raw:`<td class="hd" data-l="통화"><b>${x.code}</b> <span class="sm mut">${FXN[x.code]}</span></td>`},x.unit,fx2(x.a),fx2(x.b),fxD(x)].concat(ms.map(q=>fx2(RV.fxOf(x.c,q[0])*x.unit)))))}
    <p class="sm mut">가상 환율입니다. 금일 기준 환율은 매일 수신하며, 운임의 원화 환산에는 발권 월 적용 환율을 사용합니다. 정산 입금 시 환율 차이(±1% 이내)는 외환 차손익으로 자동 처리합니다.</p></section>`;}
function vRf(){const {D,S}=A,m=P.rp.m,f=ymFirst(m),l=ymLast(m),rows=[];let pen=0,nsp=0,amt=0;
  for(let j=0;j<D.n;j++){const i=A.ord[j],rf=D.rf[i];if(!rf||rf<f||rf>l||RV.held(D,S,i))continue;const h=RV.halfOf(D,i),k0=D.rfs[i]===1?0:h;let V=0;for(let k=k0;k<D.nc[i];k++)V+=RV.cval(D,i,k)+D.tt[k][i];const out=V-D.rfp[i]-D.nsp[i];pen+=D.rfp[i];nsp+=D.nsp[i];amt+=out;
    rows.push({d:rf,i,out,c:[md(rf),{raw:`<td class="hd nw" data-l="항공권 번호">${docA(i)}</td>`},esc(RV.paxName(D,i)),U.tripTxt(D,i),esc(AG[D.ag[i]].nm),D.rfs[i]===1?'전체':'오는 편',W(D.rfp[i]),D.nsp[i]?W(D.nsp[i]):'—',`<b>${W(out)}</b>`,D.wv[i]?`<span class="pill blu">면제: ${RV.WVN[D.wv[i]]}</span>`:rf-D.iss[i]<=1?'<span class="pill blu">24시간 이내</span>':D.ns[i]?'<span class="pill amb">노쇼 후 환불</span>':'']});}
  rows.sort((a,b)=>b.d-a.d);A.gridCsv=[`Liberaura_Revenue_환불내역_${RV.ymStr(m)}.csv`,[['환불일','항공권번호','판매처','환불범위','환불수수료','노쇼위약금','환불액']].concat(rows.map(r=>[dstr(r.d),RV.docNo(D,r.i),AG[D.ag[r.i]].nm,D.rfs[r.i]===1?'전체':'오는 편',D.rfp[r.i],D.nsp[r.i],r.out]))];
  return `<div class="bar">${segSel('rp.m',months(),m)}${csvBtn}</div>${sumBar([['환불 건수',N(rows.length)+'건'],['환불액',WK(amt)],['환불 수수료',WK(pen)],['노쇼 위약금',WK(nsp)]])}
    ${tbl([{h:'환불일',a:'c',cls:'nw'},{h:'항공권 번호'},{h:'승객',cls:'nw'},{h:'여정'},{h:'판매처'},{h:'범위',a:'c'},{h:'환불 수수료',a:'r'},{h:'노쇼 위약금',a:'r'},{h:'환불액',a:'r'},{h:'비고',a:'c'}],rows.slice(0,P.gn).map(r=>({go:'doc/'+r.i,c:r.c})))}${more(rows.length)}`;}
function vCg(){const {D,S}=A,m=P.rp.m,f=ymFirst(m),l=ymLast(m),rows=[];let fee=0,wv=0,adc=0,adn=0,adx=0;
  for(let j=0;j<D.n;j++){const i=A.ord[j],cg=D.cg[i];if(!cg||cg<f||cg>l||RV.held(D,S,i))continue;const h=RV.halfOf(D,i),k0=D.cgk[i]===1?0:h;fee+=D.cgf[i];if(D.wv[i]&&!D.cgf[i])wv++;const ea=RV.expAdc(D,i),ad=D.adc[i];adc+=ad;if(ea>0)adn++;if(ad<ea)adx++;
    rows.push({d:cg,i,c:[md(cg),{raw:`<td class="hd nw" data-l="항공권 번호">${docA(i)}</td>`},esc(RV.paxName(D,i)),U.tripTxt(D,i),D.ow[i]?'편도':D.cgk[i]===1?'가는 편':'오는 편',md(D.od[k0][i])+' → '+md(D.dd[k0][i]),`<b>${W(D.cgf[i])}</b>`,ea>0?`${W(ad)}${ad<ea?` <span class="pill red">기준 ${W(ea)}</span>`:''}`:'—',D.wv[i]&&!D.cgf[i]?`<span class="pill blu">면제: ${RV.WVN[D.wv[i]]}</span>`:!D.cgf[i]&&RV.expChg(RV.docReg(D,i),D.ci[i])>0?'<span class="pill red">미징수</span>':'']});}
  rows.sort((a,b)=>b.d-a.d);A.gridCsv=[`Liberaura_Revenue_변경내역_${RV.ymStr(m)}.csv`,[['변경일','항공권번호','구분','변경수수료','운임차액','운임차액기준']].concat(rows.map(r=>[dstr(r.d),RV.docNo(D,r.i),r.c[4],D.cgf[r.i],D.adc[r.i],RV.expAdc(D,r.i)]))];
  return `<div class="bar">${segSel('rp.m',months(),m)}${csvBtn}</div>${sumBar([['변경 건수',N(rows.length)+'건'],['변경 수수료',WK(fee),'징수액 — 수익은 탑승일에 인식'],['운임 차액',WK(adc),`재계산 대상 ${N(adn)}건${adx?' · 미징수 '+N(adx)+'건':''}`],['면제',N(wv)+'건']])}
    ${tbl([{h:'변경일',a:'c',cls:'nw'},{h:'항공권 번호'},{h:'승객',cls:'nw'},{h:'여정'},{h:'구분',a:'c'},{h:'탑승일 변경',a:'c'},{h:'변경 수수료',a:'r'},{h:'운임 차액',a:'r'},{h:'비고',a:'c'}],rows.slice(0,P.gn).map(r=>({go:'doc/'+r.i,c:r.c})))}${more(rows.length)}
    <p class="sm mut">운임 차액: 새 탑승일의 공시 운임이 원래 탑승일보다 높으면(비수기 → 평수기 → 성수기) 같은 등급 기준으로 재계산해 차액을 징수합니다. 운임이 낮아져도 차액을 환급하지 않으며, 면제 사유가 있는 변경 · 승인 번호 운임 · 타사 구간으로 시작하는 방향의 변경 · MPA 통과 운임 항공권은 재계산하지 않습니다(가상 규정). 기준보다 적게 징수한 건은 <a href="#/au-new">심사 적발</a>의 「운임 차액 미징수」로 표시됩니다.</p>`;}
function vFlDay(){const {D,S}=A,T0=D.T,day=P.rp2.fday,opts=[];for(let d=T0+7;d>=T0-21;d--)opts.push([d,mdw(d)+(d===T0?' · 금일':d>T0?' · 예약':'')]);
  const fl=RV.fltDay(D,S,day).sort((a,b)=>ROUTES[a.rt].f[a.leg]-ROUTES[b.rt].f[b.leg]),fut=day>=T0,t={s:0,p:0,tr:0,op:0,ns:0,rev:0};
  const rows=fl.map(x=>{const r=ROUTES[x.rt],g=segInfo(x.sg),ms=D.liftMiss.find(q=>q.sg===x.sg&&q.day===day&&!S.lift[q.id]);t.s+=x.seats;t.p+=x.pax;t.tr+=x.tr;t.op+=x.op;t.ns+=x.ns;t.rev+=x.rev;
    return [{raw:`<td class="hd nw" data-l="편명"><b data-flt>${g.flt}편</b></td>`},apN(g.org)+' → '+apN(g.dst),r.ac,N(x.seats),N(x.pax),pc(x.pax,x.seats),N(x.tr),N(x.op),fut?'—':N(x.ns),`<b>${W(x.rev)}</b>`,fut?'<span class="pill">예약</span>':ms?'<span class="pill red">탑승 자료 미수신</span>':'<span class="pill ok">확정</span>'];});
  A.gridCsv=[`Liberaura_Revenue_편별탑승실적_${dstr(day)}.csv`,[['편명','출발','도착','공급석','탑승객','이원','타사발권','노쇼','수익']].concat(fl.map(x=>{const g=segInfo(x.sg);return [g.flt,g.org,g.dst,x.seats,x.pax,x.tr,x.op,x.ns,x.rev];}))];
  return `<div class="bar">${sel('rp2.fday',opts,day,'일자')}${csvBtn}</div>${sumBar([['운항',N(fl.length)+'편'],[fut?'예약':'탑승객',N(t.p)+'명',(fut?'예약률 ':'탑승률 ')+pc(t.p,t.s)],[fut?'예상 수익':'탑승 수익',WK(t.rev)],['이원 · 타사 발권',N(t.tr)+' · '+N(t.op)+'명']])}
    ${tbl([{h:'편명'},{h:'구간'},{h:'기종',a:'c'},{h:'공급석',a:'r'},{h:fut?'예약':'탑승객',a:'r'},{h:fut?'예약률':'탑승률',a:'r'},{h:'이원',a:'r'},{h:'타사 발권',a:'r'},{h:'노쇼',a:'r'},{h:fut?'예상 수익':'수익',a:'r'},{h:'상태',a:'c'}],rows,{foot:['<b>합계</b>','','',N(t.s),N(t.p),pc(t.p,t.s),N(t.tr),N(t.op),fut?'—':N(t.ns),W(t.rev),''],empty:'해당 일자에 운항편이 없습니다.'})}
    <p class="sm mut">수익은 여객 수입 + 유류할증료 + 부가서비스입니다. 탑승 자료 미수신 편은 수신 후 확정됩니다.</p>`;}
function vNs(){const {D,S}=A,T0=D.T,rows=[];let amt=0,soon=0;
  for(let i=0;i<D.n;i++){if(!D.ns[i]||D.rf[i]||D.it[i]===3||RV.held(D,S,i))continue;const h=RV.halfOf(D,i),k0=D.ns[i]===1?0:h;if(RV.cst(D,S,i,k0)!=='N')continue;let un=0;for(let k=k0;k<D.nc[i];k++)un+=RV.cval(D,i,k);const ex=D.iss[i]+365;amt+=un;if(ex-T0<=60)soon+=un;rows.push({ex,i,un,k0});}
  rows.sort((a,b)=>a.ex-b.ex);A.gridCsv=['Liberaura_Revenue_노쇼미사용항공권.csv',[['항공권번호','노쇼일','미사용금액','만료일']].concat(rows.map(r=>[RV.docNo(D,r.i),dstr(D.dd[r.k0][r.i]),r.un,dstr(r.ex)]))];
  return `<div class="bar">${csvBtn}</div>${sumBar([['미사용 항공권',N(rows.length)+'장'],['미사용 금액',WK(amt)],['60일 이내 만료 예정',WK(soon)]])}
    ${tbl([{h:'만료일',a:'c'},{h:'잔여',a:'r'},{h:'항공권 번호'},{h:'승객',cls:'nw'},{h:'여정'},{h:'판매처'},{h:'노쇼일',a:'c'},{h:'미사용 금액',a:'r'}],rows.slice(0,P.gn).map(r=>({go:'doc/'+r.i,c:[dstr(r.ex),`<span class="pill ${r.ex-T0<=60?'amb':''}">${r.ex-T0}일</span>`,{raw:`<td class="hd nw" data-l="항공권 번호">${docA(r.i)}</td>`},esc(RV.paxName(D,r.i)),U.tripTxt(D,r.i),esc(AG[D.ag[r.i]].nm),md(D.dd[r.k0][r.i]),`<b>${W(r.un)}</b>`]})))}${more(rows.length)}
    <p class="sm mut">${T('노쇼')} 후 환불되지 않은 금액은 유효기간(발권일부터 1년) 만료일에 ${T('만료 항공권 수입')}으로 전환됩니다. 만료일이 가까운 순으로 표시합니다.</p>`;}
function vWv(){const {D,S}=A,rows=[];let tot=0;
  for(let j=0;j<D.n;j++){const i=A.ord[j];if(!D.wv[i]||RV.held(D,S,i))continue;const rg=RV.docReg(D,i),isCg=D.cg[i]&&!D.cgf[i];let e=0,day;
    if(isCg){e=RV.expChg(rg,D.ci[i]);day=D.cg[i];}else if(D.rf[i]){const h=RV.halfOf(D,i);let f0=0,f1=0;for(let k=0;k<D.nc[i];k++){if(k<h)f0+=D.ff[k][i];else f1+=D.ff[k][i];}if(D.rfs[i]===1)e+=RV.expRf(rg,D.ci[i],D.dd[0][i]-D.rf[i],f0);if(!D.ow[i])e+=RV.expRf(rg,D.ci[i],D.dd[h][i]-D.rf[i],f1);day=D.rf[i];}else continue;
    tot+=e;rows.push({d:day,i,e,t:isCg?'변경':'환불'});}
  rows.sort((a,b)=>b.d-a.d);A.gridCsv=['Liberaura_Revenue_수수료면제내역.csv',[['처리일','항공권번호','구분','면제사유','면제금액']].concat(rows.map(r=>[dstr(r.d),RV.docNo(D,r.i),r.t,RV.WVN[D.wv[r.i]],r.e]))];
  const by=[1,2,3].map(w=>{const x=rows.filter(r=>D.wv[r.i]===w);return [RV.WVN[w],N(x.length)+'건',WK(x.reduce((s,r)=>s+r.e,0))];});
  return `<div class="bar">${csvBtn}</div>${sumBar([['면제 건수',N(rows.length)+'건',WK(tot)]].concat(by))}
    ${tbl([{h:'처리일',a:'c'},{h:'항공권 번호'},{h:'승객',cls:'nw'},{h:'판매처'},{h:'구분',a:'c'},{h:'면제 사유'},{h:'면제 금액',a:'r'}],rows.slice(0,P.gn).map(r=>({go:'doc/'+r.i,c:[md(r.d),{raw:`<td class="hd nw" data-l="항공권 번호">${docA(r.i)}</td>`},esc(RV.paxName(D,r.i)),esc(AG[D.ag[r.i]].nm),r.t,RV.WVN[D.wv[r.i]],`<b>${W(r.e)}</b>`]})))}${more(rows.length)}
    <p class="sm mut">면제 금액은 면제하지 않았을 경우 징수했을 기준 수수료입니다. 면제 건은 심사 적발 대상에서 제외합니다.</p>`;}
function vLog(){const lg=(A.S.log||[]).slice().reverse(),f=t=>{const d=new Date(t),z=n=>String(n).padStart(2,'0');return `${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;};
  return `${lg.length?tbl([{h:'처리 시각',a:'c',w:'150px'},{h:'사용자',a:'c',w:'230px'},{h:'처리 내용'}],lg.slice(0,P.gn).map(x=>{const u=U.uOf(x.u||'u1');return [f(x.t),`${u.nm} <span class="sm mut">${u.dept} ${u.title}</span>`,esc(x.m)];}),{cls:'plain'})+more(lg.length):'<p class="empty">처리 이력이 없습니다. 업무를 처리하면 처리 시각 · 사용자와 함께 이곳에 기록됩니다.</p>'}
    <p class="sm mut">이 브라우저에서 당일 수행한 처리만 기록합니다. 데모 초기화 시 함께 삭제됩니다. 사용자별 이력의 서버 보관은 다음 단계에서 구현합니다.</p>`;}
/* v0.12.0: 공통 기준 자료(가상 항공사 벨라에어) — 빌드 때 엔진에서 뽑아 넣은 JSON을 그대로 다운로드함 */
ACT.masterDl=()=>{if(!RV.masterOf)return;let b='';try{b=JSON.parse(RV.MASTER_JSON).build;}catch(e){}   /* v0.13.1(R27-01): 이 브라우저의 현재 기준 정보로 만듦(부서 편집 · 당월 관리 부서 반영) */
  const txt=RV.masterOf(b,{source:'browser',asOf:dstr(A.D.T),month:RV.ymStr(A.D.M0)}),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download='VELA_AIR_master.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);U.toast('공통 기준 자료를 다운로드했습니다 — 이 브라우저의 현재 값입니다.');};
/* v0.13.0: 업무 일정 · 인수인계 — 화면의 자료(정산 회차 · 판매 보고 · 마감 · 전표 송신 · 업무함)에서 일정과 남은 업무를 모아 보여 줌(따로 입력하지 않음) */
const CYCN={in:'매일 — 수신 확인 · 보류 해제',dsr:'매일 — 익영업일 입금 · 결재 · 검증',sale:'수시 — 판매 · 환불 · 변경 조회',flown:'편별 — 출발 후 탑승 자료 수신',audit:'매일 — 신규 적발 처리, 수시 — ADM 발행 · 정정',settle:'정산 회차별 — 입금 예정일 대조',acct:'월 — 마감 · 장부 검증 · 전표 송신',rep:'월 · 수시 — 경영 보고',rules:'변경 시 — 노선 · 운임 · 수수료 · 부서 기준',adm:'수시 — 계정 · 역할 · 메뉴',fare:'수시 — 할인 · 무상 운임 기안 · 결재(승인 번호)'};
function calRows(){const {D,S,L}=A,T0=D.T,T1=T0+14,R=[];
  const bm=new Map();for(const b of L.batches){if((b.st!=='wait'&&b.st!=='late')||b.due<T0||b.due>T1||!(b.amt>0))continue;const g=ENT[b.e].grp,k=b.due+'|'+g,x=bm.get(k)||{day:b.due,g,es:new Set(),amt:0};x.amt+=b.amt;x.es.add(b.e);bm.set(k,x);}   /* 같은 날 · 같은 묶음(BSP · 카드 · 판매사 · 현금)은 한 줄 */
  for(const x of bm.values()){const es=[...x.es];R.push({day:x.day,k:'정산 입금',h:es.length>1?`${x.g} ${es.length}개 정산처 입금 예정`:`${ENT[es[0]].nm} 입금 예정`,v:WK(x.amt),go:'st-ent'});}
  const dm=new Map();for(const o of U.dsrOpen()){if(o.st==='nil'||o.st==='ok'||o.due==null||o.due<T0||o.due>T1)continue;dm.set(o.due,(dm.get(o.due)||0)+1);}
  for(const [d,n] of dm)R.push({day:d,k:'판매 보고',h:'판매 보고(DSR) 현금 입금 기한',v:N(n)+'건',go:'dsr-stat'});
  const m1=D.M0-1;if(!RV.isClosed(D,S,m1))R.push({day:T0,k:'월 마감',h:`${ymK(m1)} 마감 — 미완료`,v:'',go:'close',set:'cl.m',m:m1});
  else{const G=RV.ccGl(D,S,L,m1);if(G.st==='ready'||G.st==='stale')R.push({day:T0,k:'전표 송신',h:`${ymK(m1)} 부서별 전표 회계 시스템 ${G.st==='stale'?'재전송':'전송'} 대기`,v:N(G.n)+'건',go:'rp-cc',set:'cc.m',m:m1,v2:'pl'});}
  let d25=ymFirst(D.M0)+24;if(d25<T0)d25=ymFirst(D.M0+1)+24;if(d25<=T1)R.push({day:d25,k:'타사 정산',h:'타사 정산(ICH) 결제일',v:'',go:'st-ich'});
  /* v0.14.1 — 지불 거절 소명 기한 · 타사 청구 이의 기한(앞으로 14일 안) */
  if(L.ops){if(!L.ops.cbLock)for(const c of L.ops.cb)if((c.st==='new'||c.st==='rep')&&c.due<=T1)R.push({day:Math.max(c.due,T0),k:'지불 거절',h:`${c.id} 소명 기한${c.due<T0?' — 경과':''}`,v:W(c.amt),go:'st-cb'});
    const dl=new Map();for(const l of L.ops.ich)if(l.st==='new'&&l.dl>=T0&&l.dl<=T1){const g=dl.get(l.dl)||{n:0,v:0};g.n++;g.v+=l.diff;dl.set(l.dl,g);}for(const [d,g] of dl)R.push({day:d,k:'타사 정산',h:`타사 청구 이의 기한 ${N(g.n)}건`,v:W(g.v),go:'st-rej'});}
  if(U.X15&&U.X15.calAdd)U.X15.calAdd(R,T0,T1);      /* v0.15.0 — 지점 현지 공휴일 · 화물 회차 입금 예정 */
  return R.sort((a,b)=>a.day-b.day||a.k.localeCompare(b.k));}
function vCal(){const {D}=A,R=calRows(),T0=D.T,td=U.todos();
  A.gridCsv=[`Liberaura_Revenue_업무일정_${dstr(T0)}.csv`,[['날짜','구분','내용','금액 · 건수']].concat(R.map(r=>[dstr(r.day),r.k,r.h,r.v]))];
  const mods=U.MENU0.filter(m=>CYCN[m.k]),roles=U.roles();
  const mrow=m=>{const pr=roles.filter(r=>U.permOf(r)[m.k]===2),vw=roles.filter(r=>U.permOf(r)[m.k]===1).length;
    const hq=pr.length?pr.map(esc).join(' · '):U.PROC[m.k]?'<span class="mut">처리 역할 없음</span>':'<span class="mut">조회 전용 업무</span>';
    return [{raw:`<td class="hd nw" data-l="업무"><b>${esc(m.nm)}</b></td>`},CYCN[m.k],m.k==='dsr'?{raw:`<td data-l="처리 역할">판매 부서: 판매 담당(작성 · 상신) · 부서장(결재) <span class="sm mut">고정</span><br>본사 검증: <span>${hq}</span></td>`}:hq,{raw:`<td class="c nw" data-l="조회">${vw?`조회 ${vw}개 역할`:'—'}</td>`},m.it.map(x=>`<a href="#/${x[0]}">${esc(x[1])}</a>`).join(', ')];};
  return `<div class="bar"><span class="sm mut">${mdw(T0)} 기준 · 앞으로 14일</span><span class="sp"></span><button type="button" class="btn g" data-act="gridCsv">일정 CSV</button><button type="button" class="btn g" data-act="calPrint">인쇄</button></div>
    <section><h2>앞으로 14일 일정</h2>${tbl([{h:'날짜',a:'c',w:'110px'},{h:'구분',a:'c',w:'110px'},{h:'내용'},{h:'금액 · 건수',a:'r'}],R.map(r=>({go:r.set?null:r.go,c:[{raw:`<td class="nw" data-l="날짜">${r.day===T0?'<b>오늘</b>':mdw(r.day)}</td>`},r.k,r.set?`<a href="#/${r.go}?${r.set==='cl.m'?'cl='+r.m:'ccm='+r.m+(r.v2?'&ccv='+r.v2:'')}" data-act="calGo" data-go="${r.go}" data-set="${r.set}" data-m="${r.m}"${r.v2?` data-v="${r.v2}"`:''}>${esc(r.h)}</a>`:`<a href="#/${r.go}">${esc(r.h)}</a>`,r.v||'—']})),{empty:'앞으로 14일 안에 예정된 입금 · 기한 · 마감이 없습니다.'})}
      <p class="sm mut">정산 입금 예정은 정산 회차의 입금 예정일, 판매 보고는 현금 · 계좌이체 수납분의 입금 기한(익영업일), 월 마감은 전월 마감 여부, 전표 송신은 마감한 전월의 회계 시스템 전송 상태, 타사 정산은 매월 25일 결제일입니다.</p></section>
    <section><h2>업무별 주기 · 담당</h2>${tbl([{h:'업무'},{h:'주기 · 할 일'},{h:'처리 역할'},{h:'조회',a:'c'},{h:'관련 화면'}],mods.map(mrow))}
      <p class="sm mut">처리 역할 · 조회는 「역할 · 권한」의 현재 설정입니다(본사 역할). 역할을 변경하면 이 표에도 반영됩니다. 판매 부서 역할(판매 담당 · 부서장)은 「판매 보고」에 고정되어 있습니다.</p></section>
    <section><h2>현재 남아 있는 업무 <span class="sm mut">인수인계 대상 업무</span>${U.me().unit==null?' <a class="sm" href="#/hand">인계서 작성</a>':''}</h2>${td.length?tbl([{h:'단계',a:'c',w:'90px'},{h:'업무'},{h:'내용'}],td.map(t=>({go:t.go,c:[t.stp,`<a href="#/${t.go}">${esc(t.h)}</a>`,{raw:`<td class="sm" data-l="내용">${t.p}</td>`}]}))):'<p class="empty">남아 있는 업무가 없습니다.</p>'}
      <p class="sm mut">업무함과 같은 목록입니다. 처리하면 이 목록에서 제외됩니다.</p></section>`;}
ACT.calPrint=()=>window.print();
/* v0.13.2(R28-03): 일정의 마감 · 전표 전송 줄은 그 월(과 부서 손익 보기)을 골라 엶 */
ACT.calGo=d=>{const [a,b]=d.set.split('.');if(P[a]){P[a][b]=+d.m;if(d.v&&a==='cc')P.cc.v=d.v;}U.go(d.go);};
function vIf(){const {D,S,L}=A,T0=D.T,gwN=Object.values(S.auth.req).filter(r=>r.gw).length,lm=D.liftMiss.filter(x=>!S.lift[x.id]).length,hs=D.holds.filter(h=>!S.rel[h.id]),hb=hs.filter(h=>AG[h.ag].t==='B').length,ha=hs.filter(h=>AG[h.ag].t==='A').length,br=U.dsrOpen().filter(o=>o.due<=T0).length;
  const ok='<span class="pill ok">정상</span>',R=[['자사 예약 시스템(PSS)','판매 · 변경 · 환불','매일 02:00',md(T0)+' 02:10',ok],['BSP · ARC','여행사 판매 보고','매일 04:00',md(T0)+' 04:25',hb?`<span class="pill amb">보류 ${hb}건</span>`:ok],
    ['제휴 판매사(API)','주문 · 취소','실시간 · 매일 03:00',md(T0)+' 03:05',ha?`<span class="pill amb">보류 ${ha}건</span>`:ok],['베트남 총판','판매 보고','매일 05:00',md(T0)+' 05:12',ok],['GDS','발권 자료','매일 04:30','<span class="mut">미연결</span>','<span class="pill">예정</span>'],
    ['공항 수속 시스템','탑승 자료','편별(출발 후)',md(T0-1)+' 23:40',lm?`<span class="pill red">미수신 ${lm}편</span>`:ok],['운항 스케줄 · 기재 운용 시스템','편별 운항 계획 · 기종 · 결항','시즌 · 변경 시',md(T0)+' 01:30',ok],['제휴 항공사 · ICH','탑승 통지 · 청구','매일 · 월 1회',md(T0)+' 06:00',ok],['카드사 · 결제 대행사','매입 · 정산','매일 06:30',md(T0)+' 06:41',ok],
    ['거래 은행','입출금 내역','매일 07:00',md(T0)+' 07:03',ok],['그룹웨어(전자결재)','승인 번호 결재 문서 — 송신','결재 완료 시',gwN?md(T0)+' 전송 '+gwN+'건':'<span class="mut">전송 내역 없음</span>','<span class="pill">데모</span>'],['회계 시스템(ERP)','부서별 전표 — 송신','월 마감 후',(()=>{const g=Object.keys(S.glx||{}).map(k=>[+k,S.glx[k]]).sort((a,b)=>b[1].t-a[1].t)[0];return g?md(g[1].day)+' '+ymK(g[0])+' 전표 '+N(g[1].n)+'건':'<span class="mut">전송 내역 없음</span>';})(),'<span class="pill">데모</span>'],['판매 부서(본사 · 지점)','판매 보고(DSR)','매일(익영업일)',md(T0)+' 09:00',br?`<span class="pill amb">미승인 ${br}건</span>`:ok],['기준 환율 제공처','환율','매일 08:30',md(T0)+' 08:31',ok]];
  /* v0.11.10: 연결 키 — 각 연계가 같은 장부에 이어지는 기준(통합 자료 지도와 같은 말) */
  const KY={'자사 예약 시스템(PSS)':'항공권 번호 · 예약번호','BSP · ARC':'항공권 번호 · 여행사 코드','제휴 판매사(API)':'주문 번호 · 항공권 번호','베트남 총판':'판매처 코드 · 영업일','GDS':'항공권 번호','공항 수속 시스템':'편명 · 탑승일 · 항공권 번호','운항 스케줄 · 기재 운용 시스템':'편명 · 운항일','제휴 항공사 · ICH':'항공권 번호 · 쿠폰','카드사 · 결제 대행사':'카드 승인 번호','거래 은행':'입금일 · 금액','그룹웨어(전자결재)':'결재 문서 번호','회계 시스템(ERP)':'부서 코드 · 계정','판매 부서(본사 · 지점)':'지점 코드 · 영업일','기준 환율 제공처':'통화'};
  return `${tbl([{h:'연계 대상'},{h:'자료'},{h:'연결 키'},{h:'수신 주기',a:'c'},{h:'최근 수신',a:'c'},{h:'상태',a:'c'}],R.map(x=>[{raw:`<td class="hd" data-l="연계 대상"><b>${x[0]}</b></td>`},x[1],KY[x[0]]||'',x[2],x[3],x[4]]))}
    <p class="sm mut">각 연계 자료는 연결 키로 같은 장부에 연결됩니다. 실제로 도입할 때는 이 키를 기준으로 회사 자료를 연결합니다.</p>
    <div class="bar"><button type="button" class="btn g" data-act="masterDl">공통 기준 자료 다운로드(JSON)</button><span class="sm mut">가상 항공사의 공항 · 노선 · 편명 · 판매처 · 부서 코드. 이 브라우저의 현재 값(부서 이름 · 추가 · 사용 중지, 판매처의 당월 관리 부서 변경 포함)으로 작성합니다. 배포본에 포함된 파일은 기본값입니다.</span></div>
    <p class="sm mut">가상 연계 현황입니다. 실제 연결 시 연계별 수신 양식은 <a href="#/in-stat">수신 현황</a>의 「수신 자료 및 항목」을 기준으로 합니다.</p>`;}

/* ── 기존 화면 → 메뉴 항목 ── */
const repV=k=>()=>{const F=P.rp,days=[];for(let d=A.D.T-1;d>=A.D.T-14;d--)days.push([d,mdw(d)]);const r=U.REP[k](F.m,F.day);A.gridCsv=[`Liberaura_Revenue_${VKEY[cur].nm.replace(/[ ·]/g,'')}_${k==='dsr'?dstr(F.day):RV.ymStr(F.m)}.csv`,r.csv];
  return `<div class="bar">${k==='dsr'?sel('rp.day',days,F.day,'일자'):segSel('rp.m',months(),F.m)}${csvBtn}</div>${r.pre||''}${tbl(r.cols,r.rows,{foot:r.foot})}${r.post||''}<p class="sm mut">${r.note}</p>`;};
const auV=tab=>()=>{P.au.tab=tab;return strip(PAGES.audit());};
const sx=(fn,ix,h2)=>()=>{const s=secs(fn());return ix.map((k,j)=>j===0&&!h2?noH2(strip(s[k])):strip(s[k])).join('');};
let cur='dash';
const FN={dash:vDash,todo:vTodo,
  'in-err':()=>{const h=U.pgData(),k=h.indexOf('<section');return h.slice(0,k)||'<p class="done">전일까지의 자료가 모두 수신되었으며 보류 자료가 없습니다.</p>';},
  'in-stat':()=>{const s=secs(U.pgData());return noSt(noH2(s[0]))+s[1];},'ru-fx':vFx,'in-up':()=>U.FEED.vUp(),'in-feed':()=>U.FEED.vFeed(),
  'dsr-stat':()=>U.DSR.vStat(),'dsr-my':()=>U.DSR.vMy(),'dsr-apv':()=>U.DSR.vApv(),'dsr-chk':()=>U.DSR.vChk(),'dsr-diff':()=>U.DSR.vDiff(),'dsr-bank':()=>U.DSR.vBank(),
  tx:()=>strip(PAGES.tx()),'sale-dsr':repV('dsr'),'sale-chan':repV('chan'),'sale-rf':vRf,'sale-cg':vCg,
  'fl-day':vFlDay,'fl-route':repV('route'),'fl-ns':vNs,
  'au-new':auV('new'),'au-adm':auV('adm'),'au-int':auV('int'),'au-end':auV('end'),'au-wv':vWv,'au-auth':()=>U.AUTHV.vUse(),'au-fix':()=>U.FIXV.vFix(),'ru-cc':()=>U.CCV.vCc(),'ru-mst':()=>U.X14.vMst(),'sale-void':()=>U.X141.vVoid(),'st-acm':()=>U.X141.vAcm(),'st-cb':()=>U.X141.vCb(),'st-rej':()=>U.X141.vRej(),'ac-brk':()=>U.X141.vBrk(),'st-pro':()=>U.X15.vPro(),'st-cgo':()=>U.X15.vCgo(),'ac-mlg':()=>U.X15.vMlg(),'ac-gv':()=>U.X15.vGv(),'ru-hol':()=>U.X15.vHol(),'rp-cc':()=>U.CCV.vRep(),'st-bsp':()=>U.BSPV.vBsp(),'ru-areq':()=>U.AUTHV.vReq(),
  'st-rec':sx(PAGES.settle,[0],1),'st-ent':sx(PAGES.settle,[1]),'st-batch':sx(PAGES.settle,[2]),'st-age':sx(PAGES.settle,[3]),'st-ich':sx(PAGES.settle,[4]),
  'st-tax':()=>{const s=secs(PAGES.unearned()),r=U.REP.tax(P.rp.m);return `<section><h2>납부 일정</h2>${noH2(s[4]).replace(/^<section>|<\/section>$/g,'')}</section><section><h2>공항별 징수 내역</h2><div class="bar">${segSel('rp.m',months(),P.rp.m)}</div>${tbl(r.cols,r.rows,{foot:r.foot})}<p class="sm mut">${r.note}</p></section>`;},
  'ac-un':()=>{const s=secs(PAGES.unearned());return strip(s[0])+s[1]+s[2];},'ac-rev':sx(PAGES.unearned,[3]),
  'ac-gl':()=>{const s=secs(PAGES.close());return `<div class="bar">${segSel('cl.m',months(),P.cl.m)}</div>`+s[1]+U.X24.liabChart()+U.CCV.glSec(+P.cl.m);},
  close:sx(PAGES.close,[0],1),'ac-ver':sx(PAGES.close,[2]),
  'rp-chart':()=>`<div class="bar">${segSel('rp.m',months(),P.rp.m)}</div>`+U.repChart(P.rp.m),'rp-exc':()=>U.X25.vExc(),'st-bsx':()=>U.X26.vBd(),'ac-snd':()=>U.X26.vGs(),'ac-pack':()=>U.X26.vCp(),hand:()=>U.X26.vHn(),'rp-region':repV('region'),'rp-tax':repV('tax'),
  'ru-route':sx(PAGES.rules,[0],1),'ru-fee':()=>{const s=secs(PAGES.rules());return s[1]+s[2];},'ru-auth':()=>U.AUTHV.vReg(),'ru-oal':sx(PAGES.rules,[4]),'ru-ag':sx(PAGES.rules,[5]),
  'ad-user':()=>U.ADM.vUser(),'ad-role':()=>U.ADM.vRole(),'ad-menu':()=>U.ADM.vMenu(),'ad-chk':()=>U.ADM.vChk(),'ad-log':()=>U.ADM.vLog(),'sy-log':vLog,'sy-if':vIf,cal:vCal,help:()=>strip(PAGES.help())};

/* ── 메뉴 · 화면 그리기 ── */
function badges(){const {D,S}=A,me=U.me();
  if(me.unit!=null){const l=RV.dsrList(D,A.L,D.T-21,D.T-1,[me.unit]),a=l.filter(o=>o.st==='none'||o.st==='draft'||o.st==='ret').length,b=me.role==='부서장'?l.filter(o=>o.st==='sub').length+RV.AGS.BRL.filter(a=>a!==me.unit&&RV.dsrDlOf(D,A.S,a)===me.id).reduce((n,a)=>n+RV.dsrList(D,A.L,D.T-21,D.T-1,[a]).filter(o=>o.st==='sub').length,0):0;return {mod:{dsr:a+b},it:{'dsr-my':a,'dsr-apv':b}};}
  const nIn=D.liftMiss.filter(x=>!S.lift[x.id]).length+D.holds.filter(h=>!S.rel[h.id]).length,rc=U.dsrRcv().length,lt=U.dsrLate().length,dq=U.dsrDiff().length;let nw=0,na=0,ni=0;
  for(const f of U.liveFs()){const s=U.fst(f).st;if(s==='new')nw++;else if(s==='disputed')na++;else if(s==='asked')ni++;}
  const mm=U.mism().length,cl=RV.isClosed(D,S,D.M0-1)?'':ymK(D.M0-1),td=U.todos().n;
  const ai=U.admIssues(),pc_=A.D.AUTH.filter(a=>a&&a.pend).length,rq=RV.authReqs(D,S).filter(r=>r.st==='sub').length,nfx=Object.values(S.fix.req).filter(q=>q.st==='sub').length;
  const rjN=(A.adm&&A.adm.rjN)||0;
  return {mod:{home:td,in:nIn,dsr:rc+lt+dq,audit:nw+rjN,settle:mm,acct:cl,adm:ai,fare:pc_+rq},it:{todo:td,'in-err':nIn,'dsr-chk':rc+lt,'dsr-diff':dq,'au-new':nw,'au-adm':na+rjN,'au-auth':pc_,'au-fix':nfx,'st-rec':mm,close:cl,'ad-chk':ai,'ru-auth':pc_,'ru-areq':rq}};}
/* v0.13.3(R29-01): 주소 끝의 ?cl=월 · ?ccm=월&ccv=보기 — 새 탭에서 열어도 그 월 · 보기로. 한 번 적용한 뒤 주소에서 지움 */
const QK={cl:v=>{P.cl.m=+v;},ccm:v=>{P.cc.m=+v;},ccv:v=>{if(['amt','pl','bud'].includes(v))P.cc.v=v;}};
const route=()=>{let raw=(location.hash||'#/dash').replace(/^#\/?/,'');const qi=raw.indexOf('?');
  if(qi>=0){const q=raw.slice(qi+1);raw=raw.slice(0,qi);q.split('&').forEach(x=>{const [a,b]=x.split('=');if(QK[a]&&b!=null&&/^[a-z0-9]+$/i.test(b))QK[a](b);});try{history.replaceState(null,'','#/'+raw);}catch(e){}}
  const h=raw.split('/');let k=h[0]||'dash';if(ALIAS[k])k=ALIAS[k]();return [k,h[1]];};
U.render=()=>{if(!A.D)return;A.viewG=U.meGen;   /* v0.11.11(R24-01): 이 화면을 그린 사용자 세대 */
  applyMenu();let [k,arg]=route();const me=U.me(),unit=me.unit!=null;let isDoc=k==='doc',isDsr=k==='dsr'&&!!arg;
  if(!isDoc&&!isDsr&&!FN[k])k='dash';
  const home=()=>{if(unit&&canSee('dsr-my'))return 'dsr-my';if(canSee('dash'))return 'dash';for(const m of MENU){const x=m.it.find(y=>vis(m,y));if(x)return x[0];}return 'help';};
  if((isDoc&&(unit||!canSee('tx')))||(isDsr&&!canSee('dsr-stat'))||(!isDoc&&!isDsr&&!canSee(k))){k=home();isDoc=isDsr=false;try{history.replaceState(null,'','#/'+k);}catch(e){}}
  cur=isDoc?'tx':isDsr?'dsr-stat':k;
  const v=VKEY[cur],b=badges(),bd=(x,cls)=>x?`<i class="n${typeof x==='string'?' m':''}${cls||''}">${x}</i>`:'',mods=MENU.filter(m=>m.it.some(x=>vis(m,x)));
  const mm=mods.filter(m=>m.k!=='sys');   /* v0.24.3: 「설정」(처리 이력 · 연계 현황)은 메뉴 칸이 아니라 머리글 단추로 */
  $('#mnM').innerHTML=`<div class="mods c${mm.length}">${mm.map(m=>`<a href="#/${m.it.find(x=>vis(m,x))[0]}" class="${m===v.mod?'on':''}"${m===v.mod?' aria-current="true"':''}>${m.nm}${bd(b.mod[m.k])}</a>`).join('')}</div>`;
  $('#mnS').innerHTML=`<div class="subs">${v.mod.it.filter(x=>vis(v.mod,x)).map(x=>`<a href="#/${x[0]}" class="${x[0]===cur?'on':''}"${x[0]===cur&&!isDsr&&!isDoc?' aria-current="page"':''}>${x[1]}${bd(b.it[x[0]])}</a>`).join('')}</div>`;
  const hb=$('#helpBtn');if(hb){if(cur==='help')hb.setAttribute('aria-current','page');else hb.removeAttribute('aria-current');}
  const sb=$('#setBtn'),sm=mods.find(m=>m.k==='sys'),si=sm&&sm.it.find(x=>x[0]!=='help'&&vis(sm,x));if(sb){sb.hidden=!si;if(si){sb.setAttribute('href','#/'+si[0]);if(sb.textContent!==sm.nm)sb.textContent=sm.nm;}if(v.mod.k==='sys'&&cur!=='help')sb.setAttribute('aria-current','page');else sb.removeAttribute('aria-current');}
  const body=isDoc?PAGES.doc(arg):isDsr?U.DSR.vDoc(arg):FN[k]();
  $('#pg').innerHTML=k==='dash'&&!isDoc&&!isDsr?body:isDoc?`<p class="crumb">${v.mod.nm}<i>›</i><a href="#/tx">항공권 조회</a><i>›</i>거래 상세</p>${body.replace(/<p class="sm"><a href="#\/tx">[\s\S]*?<\/p>/,'')}`:
    isDsr?`<p class="crumb">${v.mod.nm}<i>›</i><a href="#/${unit?'dsr-my':'dsr-stat'}">${unit?'작성 · 상신':'DSR 현황'}</a><i>›</i>판매 보고</p>${body}`:
    `<header class="ph"><p class="crumb">${v.mod.nm}<i>›</i>${v.nm}</p><h1>${v.nm}</h1>${v.lead?`<p class="lead">${v.lead}</p>`:''}</header>${body}`;
  $('#pg').className=k==='dash'&&!isDoc&&!isDsr?'wide':'';U.tipHide();U.tick();U.dsrAfter();
  /* 처리 권한이 없는 단추는 사용할 수 없게 표시하고, 조회 권한 화면에는 안내를 표시 */
  document.querySelectorAll('#pg [data-act]').forEach(x=>{if(!U.allow(x.dataset.act,x.dataset)){x.disabled=true;x.title='처리 권한이 없습니다';x.classList.add('noauth');}});
  const mk=v.mod.k;if(!unit&&U.PROC[mk]&&U.lv(mk)<2&&k!=='help'){const pu=U.pick(mk),hd=$('#pg .ph')||$('#pg .crumb');
    if(hd)hd.insertAdjacentHTML('afterend',`<p class="note ro"><span data-tr>현재 사용자(${me.title} ${me.nm})는 「${v.mod.nm}」 영역의 <b>조회 권한</b>만 있습니다. 처리 단추는 사용할 수 없습니다.</span>${pu?` <button type="button" class="btn sm q" data-act="setMe" data-id="${pu.id}" data-stay="1">${pu.title} ${U.josa(pu.nm,'으로/로')} 전환</button>`:''}</p>`);}
  $('#who').innerHTML=`<button type="button" class="whob" data-act="who" aria-label="사용자 전환 — 현재 ${me.dept} ${me.title} ${me.nm}"><span class="av" aria-hidden="true">${me.nm[0]}</span><span><b>${me.nm}</b><em>${me.dept} · ${me.title}</em></span><i class="cv" aria-hidden="true"></i></button>`;
  document.body.classList.toggle('unit',unit);
  document.title=(isDoc?'거래 상세':isDsr?'판매 보고':v.nm)+' — Liberaura Revenue';U.fitNav();setTimeout(U.fitNav,60);setTimeout(U.fitNav,300);};
/* v0.15.2 — 메뉴 한 줄 맞춤: PC 폭(861px 이상)에서 넘치면 단계적으로 줄이고, 마지막에는 옆으로 넘김(현재 화면 메뉴가 보이게 이동) */
const NAVT=['t1','t2','t3'];
const fitBar=el=>{if(!el)return;el.classList.remove('ov',...NAVT);if(window.innerWidth<=860)return;const over=()=>el.scrollWidth>el.clientWidth+1;
  for(const t of NAVT){if(!over())break;el.classList.remove(...NAVT);el.classList.add(t);}
  if(!el.dataset.sc){el.dataset.sc=1;el.addEventListener('scroll',()=>el.classList.toggle('ov',el.scrollLeft+el.clientWidth<el.scrollWidth-2),{passive:true});}      /* 스크롤 이벤트 등록은 한 번(R32-03: 위치 조정과 분리) */
  if(!over()){el.scrollLeft=0;return;}
  /* 현재 메뉴가 잘리면 필요한 만큼만 옮김 — 화면 이동 · 번역 · 창 크기 변경 때마다(오른쪽 끝 흐림 40px 고려) */
  const on=el.querySelector('a.on');if(on){const L=on.getBoundingClientRect().left-el.getBoundingClientRect().left+el.scrollLeft,R=L+on.offsetWidth,v0=el.scrollLeft,v1=v0+el.clientWidth-44;if(L<v0)el.scrollLeft=Math.max(0,L-8);else if(R>v1)el.scrollLeft=R-el.clientWidth+52;}
  el.classList.toggle('ov',el.scrollLeft+el.clientWidth<el.scrollWidth-2);};
/* v0.20.21: 좁은 PC 창 · 태블릿(861px ~)에서 표가 테두리보다 넓으면 먼저 글자 · 간격을 줄이고(tig), 그래도 넘치면 그 표만 카드형(crd)으로 — 오른쪽 끝의 금액 · 처리 단추가 잘려 누를 수 없던 문제 */
const fitTbl=()=>{const w=window.innerWidth;document.querySelectorAll('.tw>table.rsp').forEach(t=>{t.classList.remove('crd','tig');const ov=()=>t.scrollWidth>t.parentNode.clientWidth+1;if(w>860&&t.parentNode.clientWidth&&ov()){t.classList.add('tig');if(ov())t.classList.replace('tig','crd');}});};
/* v0.24.0: 넓은 화면에서 메뉴가 머리글 오른쪽 단추와 겹치지 않게 그 폭만큼 비움 */
/* v0.24.3: 조회 칸의 안내 글은 칸 너비에 다 들어가는 것으로(중간에 잘리지 않게) */
const PHK=['예약번호 · 항공권 번호 · 승객 성 · 판매처','예약번호 · 항공권 번호 · 승객 성','예약번호 · 항공권 번호','예약번호'],PHE=['PNR · ticket · name','PNR · ticket','PNR'];let phC=null;
const fitPh=()=>{const q=$('#findQ');if(!q||!q.offsetWidth)return;const cs=getComputedStyle(q),w=q.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-2;phC=phC||document.createElement('canvas').getContext('2d');phC.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;const L=U.lang()==='en'?PHE:PHK,x=L.find(t=>phC.measureText(t).width<=w)||L[L.length-1];if(q.placeholder!==x)q.placeholder=x;};
const fitTop=()=>{const h=document.querySelector('header.top'),a=document.querySelector('#helpBtn');if(!h||!a||!a.offsetWidth)return;const v=Math.ceil(h.getBoundingClientRect().right-a.getBoundingClientRect().left+10)+'px',r=document.documentElement;if(r.style.getPropertyValue('--nr')!==v)r.style.setProperty('--nr',v);};
U.fitNav=()=>{fitTop();fitBar(document.querySelector('#mnav .mods'));{const t=document.querySelector('#mnav .tools'),b=document.querySelector('#mnav .subs');if(t)t.classList.remove('tight');fitBar(b);if(t&&b&&b.classList.contains('t2')||b&&b.classList.contains('t3')){t.classList.add('tight');fitBar(b);}}fitPh();   /* 세부 메뉴가 많으면 조회 칸을 줄여 자리를 냄 */
  fitTbl();};
/* v0.20.22(R60-04): 화면 내용이 바뀌거나 영어로 옮겨진 직후(그리기 전)에 다시 맞춤 — 첫 화면이 잠깐 넘쳐 보이지 않게. 클래스만 바꾸므로 되풀이되지 않음 */
{const mo=new MutationObserver(U.fitNav);for(const id of ['mnav','pg','sheet']){const el=document.getElementById(id);if(el)mo.observe(el,{childList:true,characterData:true,subtree:true});}}
let fitT=0;window.addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(U.fitNav,80);});
})();
