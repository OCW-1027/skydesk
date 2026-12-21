/* ══════════ G3 영어판 1단계(3.133.0) — 화면 글자 사전 번역 ══════════
   위 오른쪽 「EN / 한」 단추로 이 브라우저의 표시 언어를 바꿈(sdLang, 바꾸면 화면을 다시 읽음).
   영어일 때만: 화면에 그려지는 글자 칸 · placeholder · title · aria-label 중 사전에 「정확히 같은」 문구가 있으면 영어로 바꿈(MutationObserver).
   사용자가 쓴 내용(입력 칸 · 편집기 · 메시지 본문 · data-noi18n)은 건드리지 않음. 사전에 없는 문구는 한국어 그대로 — 단계마다 사전을 늘림. */
const I18N_EN={
/* 메뉴 그룹 · 탭 */
'홈':'Home','그룹웨어':'Groupware','인사':'HR','영업':'Sales','기획':'Planning','운항':'Operations','운송':'Ground Ops','경영':'Management','기준 정보':'Master Data','메뉴 그룹':'Menu groups',
'결재':'Approvals','기안':'New Request','사규 · 매뉴얼':'Policies & Manuals','게시판':'Boards','설문':'Surveys','계약':'Contracts','자원 예약':'Resource Booking','조직도':'Org Chart',
'영업 대시보드':'Sales Dashboard','영업 실적 분석':'Sales Analysis','홍보 · 마케팅':'PR & Marketing','예약 입력':'Booking Entry','운임 비교':'Fare Comparison','단체 · 인센티브':'Groups & Incentives',
'노선망 · 공항 정보':'Network & Airports','슬롯 관리':'Slot Management','시장 분석':'Market Analysis','공급 동향':'Capacity Trends','바차트':'Bar Chart','지점 현황':'Station Status','지점 보고':'Station Reports',
'지점 성과':'Station Performance','정기 업무':'Recurring Tasks','근무표':'Duty Roster','경영 지표':'Business KPIs','사업계획 대비 실적':'Plan vs Actual','실시간 운항':'Live Operations','승무원 스케줄':'Crew Schedule',
'스케줄':'Schedule','기재':'Fleet','설정':'Settings','연계 현황':'Integrations','관리자':'Admin','내 정보':'My Profile','근태':'Attendance','교육':'Training','제증명':'Certificates','인사 관리':'HR Management',
'급여':'Payroll','권한 관리':'Access Control','양식 관리':'Form Management','도움말':'Help','새 창':'New window','지금 화면을 새 창으로':'Open this screen in a new window','내 계정 · 로그아웃':'My account · Sign out',
/* 자주 쓰는 단추 · 상태 */
'닫기':'Close','삭제':'Delete','저장':'Save','취소':'Cancel','수정':'Edit','확인':'OK','등록':'Register','추가':'Add','복사':'Copy','인쇄':'Print','인쇄 · PDF':'Print / PDF','인쇄 · PDF로 저장':'Print / Save as PDF','인쇄 · PDF 저장':'Print / Save as PDF',
'더 보기':'More','보기':'View','목록':'List','검색':'Search','불러오기':'Load','가져오기':'Import','붙여 넣기':'Paste','지우기':'Clear','빼기':'Remove','되돌리기':'Undo','복원':'Restore','적용':'Apply','반영':'Apply',
'변경':'Change','신청':'Apply','요청':'Request','승인':'Approve','반려':'Reject','거절':'Decline','완료':'Done','작성':'Write','고치기':'Edit','다음':'Next','뒤로':'Back','이전 쪽':'Previous page','다음 쪽':'Next page',
'위로':'Up','아래로':'Down','모두 선택':'Select all','모두 해제':'Clear all','켜기':'On','끄기':'Off','끔':'Off','나중에':'Later','계산':'Calculate','정렬':'Sort','공유':'Share','즐겨찾기':'Favorites','파일':'File','파일 선택':'Choose file',
'CSV 다운로드':'Download CSV','CSV 내려받기':'Download CSV','양식 다운로드':'Download template','표 복사(엑셀용)':'Copy table (for Excel)','빈 양식 복사':'Copy blank template','엑셀 붙여 넣기':'Paste from Excel','엑셀(.xlsx) · CSV':'Excel (.xlsx) · CSV',
'기본값으로':'Reset to default','기본값':'Default','조건 초기화':'Reset filters','신규 입력':'New entry','신규 등록':'New','줄 삭제':'Delete row','구간 삭제':'Delete leg','구간 추가':'Add leg','보고문 복사':'Copy report text',
'불러오는 중…':'Loading…','불러오는 중입니다…':'Loading…','자료가 없습니다.':'No data.','자료 없음':'No data','없음':'None','없습니다.':'None.','아직 없습니다.':'Nothing yet.','검색 결과가 없습니다.':'No results.','찾는 사람이 없습니다.':'No matching people.',
'해당 직원이 없습니다.':'No matching employees.','등록된 사용자가 없습니다.':'No registered users.','아직 입력 기록이 없습니다.':'No entries yet.','읽을 수 있는 줄이 없습니다.':'No readable rows.',
'필수':'Required','상태':'Status','구분':'Type','이름':'Name','내용':'Details','부서':'Department','메모':'Memo','종류':'Kind','기간':'Period','항목':'Item','대상':'Target','전체':'All','합계':'Total','비고':'Remarks','날짜':'Date',
'범위':'Scope','권한':'Permission','단계':'Step','시각':'Time','시간':'Hours','오늘':'Today','요일':'Weekday','제목':'Title','유형':'Type','참고':'Note','비교':'Compare','자료':'Data','인원':'Headcount','증감':'Change','금액':'Amount',
'주의':'Caution','경고':'Warning','예상':'Forecast','통화':'Currency','분류':'Category','순서':'Order','관리':'Manage','사용':'Use','사용 화면':'Screens used','일시':'Date & time','처리한 사람':'Handled by','코드':'Code','지표':'Indicator',
'조직':'Organization','계정':'Account','본부':'Division','부서장':'Department head','조회':'View','할 일':'To-do','변경 이력':'Change history','최근 7일':'Last 7 days','이번 달':'This month','다음 달':'Next month','이전 달':'Previous month',
'올해':'This year','연도':'Year','월별':'Monthly','매일':'Daily','분기':'Quarter','기준':'Basis','기준일':'Base date','시작일':'Start date','종료일':'End date','시작 월':'Start month','기한':'Due','출처':'Source','근거':'Basis','방식':'Method',
'예정':'Planned','확정':'Confirmed','미확인':'Unconfirmed','확인 필요':'Needs review','긴급':'Urgent','보통':'Normal','공통':'Common','현재':'Current','실제':'Actual','계획':'Plan','목표':'Target','실적':'Actual','예산':'Budget','집행':'Spent',
'집행률':'Spend rate','집행일':'Spend date','달성률':'Achievement','비용':'Cost','매출':'Revenue','조건':'Conditions','건수':'Count','순위':'Rank','총점':'Total score','판정':'Result','점검':'Check','조치 기록':'Action log','알림':'Notifications',
'이유':'Reason','용도':'Purpose','제출처':'Submit to','첨부':'Attachments','수신':'Recipients','본문':'Body','코멘트':'Comment','해설':'Commentary','공지':'Notice','메시지':'Message','시스템':'System','사용자':'User','화면':'Screen',
'설명(선택)':'Description (optional)','이름 검색':'Search name','이름 · 부서 검색':'Search name · department','이름 · 부서 · 직책 검색':'Search name · department · title','이름 · 부서':'Name · Department','승무원 이름 검색':'Search crew name',
/* 로그인 · 계정 */
'로그인':'Sign in','Garrula 로그인':'Garrula sign-in','로그인 유지':'Stay signed in','로그인 화면으로':'Back to sign-in','비밀번호':'Password','비밀번호 확인':'Confirm password','비밀번호 변경':'Change password','비밀번호 정하기':'Set password',
'비밀번호 초기화':'Reset password','임시 비밀번호':'Temporary password','새 비밀번호(8자 이상)':'New password (8+ characters)','새 비밀번호 확인':'Confirm new password','복구 코드':'Recovery codes','복구 키':'Recovery key','ID 발급':'Issue ID','ID 미발급':'No ID',
'내 계정 · 연락처':'My account · Contacts','연락처 저장':'Save contacts','보안 기록':'Security log','글자 크기':'Text size','📝 나에게 보내기':'📝 Note to self','● 상태 변경':'● Change status','🎨 꾸미기(이 기기)':'🎨 Theme (this device)','내 메뉴':'My menu',
'메이커':'Maker','시연':'Demo','시연용 가상 자료':'Fictional demo data','가상':'Fictional','+ 대화':'+ Chat',
/* 결재 · 그룹웨어 */
'결재선':'Approval line','참조':'CC','기안자':'Drafter','상신':'Submit','전결':'Final approval by delegate','🗂 결재함':'🗂 Approval box','양식':'Form','새 양식':'New form','양식 이름':'Form name','결재선 규칙':'Approval line rules',
'기안자가 결재선을 수정할 수 있음':'Drafter can edit the approval line','결재 단계':'Approval step','문서 번호':'Document No.','기안일':'Draft date','기안 부서':'Drafting dept.','보존 연한':'Retention','보안 등급':'Security level',
'인쇄 미리보기':'Print preview','인쇄 대상에서 「PDF로 저장」을 선택하면 PDF 파일로 저장됩니다.':'Choose "Save as PDF" as the printer to save a PDF file.','고를 값을 쉼표로 나눠 입력(2개 이상)':'Enter choices separated by commas (2 or more)',
'칸 이름':'Field name','입력 칸':'Input field','최대 20개':'Up to 20','열 이름':'Column name','수정 일시':'Modified','기본 정보':'Basic info','아침 브리핑':'Morning briefing','자동 초안':'Auto draft',
/* 인사 · 근태 · 급여 */
'사번':'Employee No.','직급':'Grade','직군':'Job family','입사일':'Hire date','입사':'Hire','퇴직':'Resigned','재직':'Active','휴직':'On leave','정규':'Regular','효력일':'Effective date','올해 입사':'Hired this year','올해 퇴직':'Left this year',
'연차':'Annual leave','연장':'Overtime','휴일':'Holiday','야간':'Night','근무':'Work','희망 휴무':'Requested day off','희망 근무조':'Requested shift','필수 휴무':'Mandatory day off','수당':'Allowance','기본급':'Base pay','지급 합계':'Total pay',
'공제 합계':'Total deductions','실지급':'Net pay','이의 신청':'Objection','퍼듐(해외 체재비)':'Per diem (overseas)','과정':'Course','이수일':'Completion date','핵심 결과':'Key results','직원':'Employee','담당':'Owner','담당자':'Person in charge',
'왼쪽에서 직원을 선택하면 인사 카드와 발령을 관리할 수 있습니다.':'Select an employee on the left to manage the HR card and personnel moves.','왼쪽에서 직원을 선택하면 급여 기준을 보고 수정할 수 있습니다.':'Select an employee on the left to view and edit pay settings.',
'현재 조직 기준':'Current organization','당시 조직 기준':'Organization at the time','조직 이름':'Unit name','상위 조직':'Parent unit','개편':'Reorganize','조직 개편':'Reorganization','월 마감':'Monthly close','마감':'Close',
/* 영업 · 기획 · 운항 */
'편명':'Flight No.','노선':'Route','기종':'Aircraft type','출발':'Departure','도착':'Arrival','탑승률':'Load factor','구간':'Leg','탑승객':'Passengers','항공사':'Airline','좌석':'Seats','공항':'Airport','예약':'Bookings','결항':'Cancelled',
'편수':'Flights','공급석':'Seat capacity','출발일':'Departure date','비중':'Share','지점':'Station','담당 공항':'My airports','목표 대비':'vs target','전년 대비':'YoY','예약률':'Booking rate','7일 예약 증감':'7-day booking change','지역':'Region',
'자사':'Own airline','블록':'Block','여행사':'Travel agency','항공포털':'Air portal','승무원':'Crew','등급':'Class','상대 공항':'Counterpart airport','집계 기준':'Aggregation basis','노선별':'By route','점유율':'Share','평균 운임':'Average fare',
'채널':'Channel','판매 채널':'Sales channel','판매':'Sales','여객매출':'Passenger revenue','최근 12개월 여객매출':'Passenger revenue, last 12 months','노선별 실적':'Results by route','채널 그룹':'Channel group','주력 지역':'Key regions',
'미배정':'Unassigned','블록 · 인센티브':'Blocks & Incentives','AOG 대응안':'AOG response plan','등록부호':'Registration','도착 도시':'Arrival city','기지':'Base','다음 기간':'Next period','앞 기간':'Previous period','출발지':'Origin','도착지':'Destination',
'현재 예약률':'Current booking rate','최종 목표':'Final target','공급석 추정표':'Capacity estimate','공항(담당 노선)':'Airports (my routes)','거리':'Distance','국내선':'Domestic','국제선':'International','인센티브':'Incentive','단체':'Group',
'전체 공항':'All airports','출발(현지)':'Departure (local)','도착(현지)':'Arrival (local)','점유':'Occupied','실시간':'Live','수하물 사고율':'Mishandled baggage rate','업무':'Work','타사 최저':'Lowest competitor','자료 상태':'Data status',
'방문':'Visits','전환 금액':'Conversion value','캠페인':'Campaign','발권 인원':'Tickets issued','노선 검토서':'Route review','자리':'Seat','여러 사람이 함께 사용하기':'Use with multiple people','핵심 지표':'Key metrics','보고서':'Report',
'노선 수익성':'Route profitability','손익분기 탑승률':'Break-even load factor','전세':'Charter','잔여석':'Seats left','계획 출발 시각':'Scheduled departure','월별 탑승객':'Monthly passengers','평균 운임(원)':'Average fare (KRW)','전체 노선':'All routes',
'매출 목표':'Revenue target','매출 실적':'Revenue actual','비용 예산':'Cost budget','비용 집행':'Cost spent','협의 중':'Negotiating','노네임':'No-name','대체편 조회':'Find alternatives','베이스':'Base','명단':'Roster','적용 기간':'Effective period',
'노선 선택 해제':'Clear route selection','공급석/주':'Seats/week','운항/주':'Flights/week','출발+도착':'Departures + arrivals','경쟁사 증편 알림':'Competitor frequency alerts','편성 완료':'Crewing complete','비행':'Flight','필요 인원':'Required crew',
'운임':'Fare','시점':'Timing','정시':'On time','탑승':'Boarding','매출(원)':'Revenue (KRW)','페이지뷰':'Page views','방문국':'Countries visited','날짜 확인':'Check date','카운터 오픈 ~ 마감':'Counter open – close',
'이 날짜에 이 지점을 출발 · 도착하는 편이 없습니다.':'No flights depart or arrive at this station on this date.','체류':'Stay','지상시간':'Ground time','묶음':'Bundle','예상 최종':'Forecast final','운임 위치':'Fare position','노쇼율':'No-show rate',
'권장 판매가능석':'Recommended sellable seats','슬롯 등급':'Slot level','지점 일일 운항표':'Station daily flight sheet','우선 확인 편':'Priority flights','연결 영향':'Connection impact','레벨':'Level','공항 정보':'Airport info','추정':'Estimate',
'도시':'City','핵심 메시지':'Key message','한국 공항':'Korean airports','항공포털과 비교':'Compare with air portal','실적 파일':'Results file','페어링 열기':'Open pairing','마이 바차트':'My bar chart','시즌':'Season','슬롯 대장':'Slot register',
'배정':'Assigned','대기':'Waiting','반납':'Returned','비교 기간':'Comparison period','운송 지표 기준':'Ground ops KPI basis','좌석 블록 대장':'Seat block register','목표 예약률(%)':'Target booking rate (%)','출발 기간':'Departure period',
'편별':'By flight','기종별':'By type','최근 입력':'Recent entries','매출 암호 잠금':'Revenue lock','일수':'Days','요약 칸':'Summary tiles','지상 원인 정시율':'Ground-caused on-time rate','항공사 구분':'Airline type','예약 입력(사내)':'Booking entry (internal)',
'예약 입력 · 기재':'Booking entry · Fleet','기간 안의 달':'Months in period','초록 좋음':'Green = good','빨강 나쁨':'Red = bad','Δ비중':'Δ share','RASK(원)':'RASK (KRW)','CASK(원)':'CASK (KRW)','계정별':'By account','목표 · 실적 · 달성률':'Target · Actual · Achievement',
'예산 · 집행 · 집행률':'Budget · Spent · Spend rate','회계연도':'Fiscal year','계정 이름':'Account name','예산 없는 집행':'Unbudgeted spending','계획 손익':'Planned P&L','실적 손익':'Actual P&L','객실':'Cabin',
'※ 예약 미입력 편은 예시값으로 계산했습니다.':'※ Flights without bookings use sample values.','차이':'Difference','예시':'Sample','입력':'Input','입력자':'Entered by','입력할 때마다':'On every entry','확대':'Zoom',
'예: NRT':'e.g. NRT','웹 주소(GitHub 자동 수집)':'Web address (GitHub auto-collect)','Google Apps Script 중계 주소':'Google Apps Script relay URL','쓰지 않는 항목은 끄고, 기본 중요도를 회사 기준에 맞춥니다':'Turn off unused items and set default priority to company standards',
'14일':'14 days','7일':'7 days','절반':'Half',
/* 셀프 서비스 · 목표(G2) */
'셀프 서비스':'Self-service','잔여 연차':'Annual leave left','결재 진행 중':'In approval','미이수 교육':'Training due','자격 · 어학 만료 예정(90일)':'Licenses · languages expiring (90 days)','제증명 처리 대기':'Certificates pending','입사일 미등록':'No hire date','연차 · 신청 · 교육 · 자격 만료 현황':'Leave · requests · training · license expiry',
'계약 만료일':'Contract end date','주요 신청':'Frequent requests','휴가 신청':'Leave request','근태 정정':'Attendance correction','연장 · 휴일 근무':'Overtime · holiday work','재택 · 외근':'Remote · field work','교육 참가':'Training enrollment',
'경조금':'Family event allowance','제증명 발급':'Certificate issuance','명함':'Business cards','IT 계정 · 권한':'IT account · access','비품 · 소모품':'Supplies','수정 이력':'Edit history','현재 내용':'Current details','급여 영향':'Pay impact','팀 목표 · 1:1':'Team goals · 1:1',
'목표 · 1:1 면담':'Goals · 1:1 meetings','인원 현황':'Headcount','신규 입사 등록':'Register new hire','일괄 등록':'Bulk register','명단 다운로드(CSV)':'Download roster (CSV)','부서 국내/해외':'Departments domestic/overseas','조직 개편 미리 보기':'Reorganization preview',
'퇴직자 보기':'Show former employees','재직자 보기':'Show active employees','연락처':'Contacts','발령 이력':'Personnel move history','급여 명세서':'Pay slips','내 권한':'My permissions','조직도에서 보기':'View in org chart','제증명 신청':'Request certificate',
'이메일':'Email','내선 · 사무실 전화':'Extension · office phone','휴대전화':'Mobile','휴대전화를 동료에게 공개':'Show mobile to colleagues','재직증명서':'Certificate of Employment','영문 인쇄 · PDF':'Print in English / PDF','CSV(영문)':'CSV (English)','CSV 다운로드(보이는 목록)':'Download CSV (visible list)','신청 내역':'My requests','발급 처리':'Issue requests','처리 내역':'Processed','진위 확인':'Verify','회사 정보':'Company info','발급':'Issue','신청 취소':'Cancel request','경력증명서':'Certificate of Career',
/* 머리줄 · 로그인(3.133.2) */
'전체 화면':'Full screen','팀 공유':'Team sharing','연결 안 됨':'Not connected','로그아웃':'Sign out','내 계정 · 비밀번호 변경':'My account · Change password','최신':'Latest','맞춤':'Fit','표시':'Show','실시간으로 보기':'Live view','현지 시각':'Local time',
'⚙ 보기 설정':'⚙ View settings','시각 표시':'Time display','바 안의 시각':'Times in bars','선택 지점':'Selected station','각 공항 LT':'Each airport LT','이 지점 편 강조':'Highlight this station','바 아래 시각':'Times below bars','결항 편 모아 보기':'Group cancelled flights',
'기종 필터':'Type filter','기간에 맞춤':'Fit to period','세로 전체':'Full height','바 이동':'Move bars','한 번에 이동할 범위':'Move range','왕복':'Round trip','이후 전체':'All after','후속편 자동 지연':'Auto-delay following flights','터치로 바 이동':'Move bars by touch',
'자동 배정':'Auto assign','새 날짜 자동 배정':'Auto-assign new dates','미배정 편 자동 배정':'Auto-assign unassigned flights','패널':'Panel','선택 상세':'Selection details','점검 결과':'Check results',
'항공사 업무 시스템 — 영업 · 운항 · 운송 · 그룹웨어 · E-HR':'Airline business system — Sales · Operations · Ground · Groupware · E-HR','사내 업무 시스템':'Internal business system','이 기기에서 로그인 유지':'Stay signed in on this device','비밀번호를 잊으셨나요?':'Forgot your password?',
'처음 시작하기 — 첫 관리자 만들기':'Get started — create the first admin','계정 정보 받기':'Get account info','팀 공유 폴더 연결':'Connect team shared folder','계정 파일 불러오기':'Load account file','처음 사용 설정':'First-time setup','비밀번호(8자 이상)':'Password (8+ characters)',
'시연 자료(가상 직원 · 조직 · 대화) 넣기':'Add demo data (fictional staff · organization · chats)','관리자 계정 만들기':'Create admin account','이미 팀에서 사용 중이라면':'If your team already uses it','관리자 계정 발급':'Admin account issued','시작하기':'Start','저장하고 시작':'Save and start',
'비밀번호 다시 정하기':'Reset password','관리자 ID':'Admin ID','다시 정하기':'Reset','내부 사용 전용 · 발급받은 계정으로만 사용할 수 있습니다':'Internal use only · Issued accounts only','인증 코드(2단계 인증)':'Verification code (2-step)','예: SD0001':'e.g. SD0001',
'인증 앱의 6자리 또는 복구 코드':'6-digit code from the app or a recovery code','예: 영업부':'e.g. Sales','이 기기에 등록된 계정이 없습니다. 처음 사용한다면 관리자 계정을 만드세요. ID는 자동으로 발급됩니다.':'No accounts on this device. To start, create an admin account. The ID is issued automatically.',
'발급받은 ID가 이 기기에 없으면, 관리자가 쓰는 팀 공유 폴더를 연결하거나 관리자에게 받은 계정 파일을 불러오세요.':'If your issued ID is not on this device, connect the admin\'s team shared folder or load the account file from your admin.',
'일반 사용자는 관리자에게 비밀번호 초기화를 요청하세요(임시 비밀번호가 새로 발급됩니다). 관리자는 계정을 만들 때 받은 복구 코드로 다시 정할 수 있습니다.':'Users: ask your admin to reset your password (a new temporary password is issued). Admins: reset with the recovery code received when the account was created.',
'언어':'Language','팀 스케줄':'Team schedule','내 스케줄':'My schedule','근무 교환':'Duty swaps','개인 스케줄':'Personal schedule','편승':'Deadhead','공항 대기':'Airport standby','자택 대기':'Home standby','휴가':'Leave'
};
/* 숫자가 붙는 짧은 문구 */
const I18N_RX=[[/^자동 저장됨 (\d{1,2}:\d{2})$/,'Auto-saved $1'],[/^바차트 표시 기간 (\S+)( ~ \S+)? \((\d+)일\) · (.+?) 시즌$/,(m,a,b,n,z)=>`Bar chart period ${a}${b?b.replace(' ~ ',' – '):''} (${n} days) · ${z} season`],[/^바차트 표시 기간 (\S+)( ~ \S+)? \((\d+)일\) · 시즌 스케줄 없음$/,(m,a,b,n)=>`Bar chart period ${a}${b?b.replace(' ~ ',' – '):''} (${n} days) · no season schedule`],[/^(\d[\d,.]*)건$/,'$1'],[/^(\d[\d,.]*)명$/,'$1 people'],[/^(\d[\d,.]*)일$/,'$1 days'],[/^최근 (\d+)일$/,'Last $1 days'],[/^D-(\d+)$/,'D-$1'],[/^(\d[\d,.]*)개$/,'$1'],[/^(\d+)월$/,m=>['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m.slice(0,-1)]||m]];
const I18N_SKIP='[contenteditable],textarea,script,style,[data-noi18n],.mgtx,.wkrich,.wkdoc,.wkpaper,.cepaper,.bdhd h3,.bdmeta,.bdpop h3,.bdcmts p,.gwrm b,.gwwho,.gwdoc h2,.gwdl dd,.gwsec,.myhd,.mydl dd,.hmrm,.rcm,#ssCt td:nth-child(2),#ssCt td:nth-child(3),#ssCt td:nth-child(5),.okcard b,.okkr';   /* SS1-05: 사용자 본문 · 이름 · 증명서 보호 */
function i18nT(s){if(!s)return null;const t=s.trim();if(!t||!/[가-힣]/.test(t))return null;let v=I18N_EN[t];if(v==null){for(const [re,to] of I18N_RX){if(re.test(t)){v=t.replace(re,to);break;}}}if(v==null)return null;return s.replace(t,v);}
function i18nNode(n){
  const text=t=>{const v=i18nT(t.data);if(v!=null&&v!==t.data)t.data=v;};
  const attrs=e=>{if(!e.hasAttributes())return;for(const k of ['placeholder','title','aria-label']){const v=i18nT(e.getAttribute(k));if(v!=null&&v!==e.getAttribute(k))e.setAttribute(k,v);}};
  if(n.nodeType===3){if(n.parentElement&&!n.parentElement.closest(I18N_SKIP))text(n);return;}
  if(n.nodeType!==1||n.closest(I18N_SKIP))return;
  attrs(n);
  const skip=new Set(n.querySelectorAll(I18N_SKIP));
  const w=document.createTreeWalker(n,5,{acceptNode:c=>skip.has(c)?2:1});
  for(let c;c=w.nextNode();)c.nodeType===1?attrs(c):text(c);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;const l=b.dataset.lang==='en'?'en':'ko';if(l!==SDL.lang)i18nLangSet(l);});
function i18nLangSet(l){try{localStorage.setItem('sdLang',l==='en'?'en':'ko');}catch(e){}location.reload();}
(function(){document.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.lang===SDL.lang)));const b=document.getElementById('langBtn');if(b){b.textContent=SDL.lang==='en'?'한':'EN';b.title=SDL.lang==='en'?'한국어로 보기':'View in English';b.onclick=()=>i18nLangSet(SDL.lang==='en'?'ko':'en');}
  if(SDL.lang!=='en')return;document.documentElement.lang='en';
  const EG={home:['Home','Home'],msg:['Garrula','Garrula'],wk:['Groupware','Office'],hr:['HR','HR'],sal:['Sales','Sales'],pln:['Planning','Plan'],ops:['Operations','Ops'],tra:['Ground Ops','Ground'],mgt:['Management','Mgmt'],ref:['Master Data','Master']};   /* 좁은 화면은 짧은 이름(CSS) */
  document.querySelectorAll('#grps button[data-g]').forEach(x=>{const e=EG[x.dataset.g];if(e){x.innerHTML=`<span class="gl">${e[0]}</span><span class="gs">${e[1]}</span>`;x.title=e[0];}});i18nNode(document.body);
  const q=new Set();let on=0;const flush=()=>{on=0;const L=[...q];q.clear();L.forEach(n=>{if(n.isConnected)i18nNode(n);});};
  new MutationObserver(M=>{for(const m of M){if(m.type==='characterData'){if(/[가-힣]/.test(m.target.data))q.add(m.target);}else if(m.type==='attributes')q.add(m.target);else m.addedNodes.forEach(n=>q.add(n));}if(!on){on=1;queueMicrotask(flush);}}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']});})();
try{window.__i18n={I18N_EN,i18nT};}catch(e){}
