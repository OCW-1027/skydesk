/* 3.189.0 수검 · 점검 기본 양식 — 문항은 모두 새로 작성한 것(감독기관 · IATA의 점검표 문장을 옮기지 않음). 묶음: [분야, Area, [[문항, Question, 근거]]] */
const QA_TPL=[
 {id:'b_caa',side:'in',typ:'rg',days:30,nm:['감독기관 안전 점검','Authority safety inspection'],g:[
  ['조직 · 안전 관리','Organization and safety',[
   ['안전 방침이 현재 경영진 이름으로 공표되어 있고 직원이 볼 수 있습니까','Is the safety policy issued by current management and available to staff?','Annex 19'],
   ['지난 점검의 지적 사항이 모두 종결되었고 증빙을 바로 제시할 수 있습니까','Are all findings from the last inspection closed, with evidence ready to show?',''],
   ['위험 요인 보고가 접수되어 평가와 조치까지 이어진 기록이 있습니까','Do records show hazard reports being received, assessed and acted on?','Annex 19'],
   ['필수 직책의 담당자와 직무 대행자가 지정되어 있습니까','Are post holders and their deputies nominated?','']]],
  ['운항','Flight operations',[
   ['운항 매뉴얼이 최신본이고 배포 기록이 있습니까','Is the operations manual current, with distribution records?','Annex 6'],
   ['승무원의 비행 · 근무 · 휴식 시간이 한도 안에 있고 초과한 경우 처리 기록이 있습니까','Are crew flight, duty and rest times within limits, with records of any exceedance?','Annex 6'],
   ['승무원 자격과 훈련의 유효 기한을 관리하고 있습니까','Are crew licence and training expiry dates tracked?','Annex 1'],
   ['비행 계획 · 중량 배분 서류를 정해진 기간 동안 보관합니까','Are flight plans and load documents kept for the required period?','']]],
  ['정비','Maintenance',[
   ['미뤄 둔 결함을 정해진 기한 안에 처리하고 있습니까','Are deferred defects rectified within their limits?','MEL'],
   ['정비 확인 서명자의 자격과 권한이 기록과 일치합니까','Do certifying staff authorizations match the records?','Annex 6'],
   ['공구와 계측기의 교정 기한이 지나지 않았습니까','Are tools and gauges within their calibration dates?','']]],
  ['공항 · 지상 조업','Station and ground handling',[
   ['지상 조업 위탁 계약과 조업사 점검 기록이 있습니까','Are handling agreements and handler audit records available?',''],
   ['위험물 취급 직원의 교육이 유효합니까','Is dangerous goods training valid for the staff concerned?','Annex 18'],
   ['비상 연락망이 최신이고 비상 대응 훈련 기록이 있습니까','Is the emergency contact list current, with exercise records?','']]],
  ['보안','Security',[
   ['보안 계획이 최신본이고 담당자가 지정되어 있습니까','Is the security programme current with a responsible person named?','Annex 17'],
   ['보안 교육과 출입증 관리 기록이 있습니까','Are security training and access pass records maintained?','Annex 17']]]]},
 {id:'b_iosa',side:'in',typ:'rg',days:60,nm:['IOSA 준비 점검','IOSA readiness check'],g:[
  ['조직 관리(ORG)','Organization (ORG)',[
   ['책임과 권한이 문서에 정해져 있고 실제 조직과 같습니까','Are responsibilities documented and consistent with the actual organization?',''],
   ['내부 품질 감사를 계획대로 시행하고 결과를 경영진이 검토합니까','Are internal audits done as planned and reviewed by management?',''],
   ['매뉴얼과 기록의 개정 · 배포 · 보관 절차가 지켜지고 있습니까','Are document and record control procedures followed?','']]],
  ['비행 운항(FLT)','Flight operations (FLT)',[
   ['표준 운항 절차가 문서에 있고 심사에서 확인하고 있습니까','Are standard procedures documented and confirmed in checks?',''],
   ['비행 자료 분석 결과를 훈련에 반영한 기록이 있습니까','Do records show flight data results feeding into training?','']]],
  ['운항 관리(DSP)','Operational control (DSP)',[
   ['운항관리사의 자격 · 훈련 · 근무 시간을 관리하고 있습니까','Are dispatcher qualifications, training and duty times controlled?',''],
   ['비행 중 상황 감시와 전달 절차가 기록으로 확인됩니까','Do records confirm flight watch and communication procedures?','']]],
  ['정비(MNT)','Maintenance (MNT)',[
   ['정비 계획과 감항성 개선 지시의 이행 현황을 바로 제시할 수 있습니까','Can maintenance programme and airworthiness directive status be shown at once?',''],
   ['위탁 정비 업체를 평가하고 감독한 기록이 있습니까','Are contracted maintenance providers assessed and monitored?','']]],
  ['객실(CAB)','Cabin operations (CAB)',[
   ['객실 승무원의 정기 훈련과 심사 기록이 모두 유효합니까','Are cabin crew recurrent training and check records valid?',''],
   ['비상 장비 점검을 비행 전마다 기록하고 있습니까','Are pre-flight emergency equipment checks recorded?','']]],
  ['지상 조업(GRH)','Ground handling (GRH)',[
   ['램프 작업 절차와 직원 교육 기록이 있습니까','Are ramp procedures and staff training records available?',''],
   ['제빙 · 급유 · 견인 절차를 조업사와 합의한 문서가 있습니까','Are de-icing, fuelling and towing procedures agreed with handlers?','']]],
  ['화물(CGO)','Cargo (CGO)',[
   ['위험물 접수 · 탑재 · 통보 절차를 기록으로 확인할 수 있습니까','Can acceptance, loading and notification of dangerous goods be shown in records?','Annex 18']]],
  ['보안(SEC)','Security management (SEC)',[
   ['보안 사건 보고와 처리 기록이 있습니까','Are security occurrences reported and followed up?','Annex 17'],
   ['보안 위협 평가를 정기적으로 검토합니까','Is the security threat assessment reviewed regularly?','Annex 17']]]]},
 {id:'b_ramp',side:'in',typ:'un',days:30,nm:['외국 공항 램프 점검 대비','Foreign ramp inspection readiness'],g:[
  ['조종실 서류','Flight deck documents',[
   ['등록 · 감항 · 소음 · 무선국 증명서가 기내에 있고 유효합니까','Are registration, airworthiness, noise and radio certificates on board and valid?','Annex 8'],
   ['승무원 자격증과 항공 신체검사 증명이 유효합니까','Are crew licences and medical certificates valid?','Annex 1'],
   ['최소 장비 목록(MEL)과 운항 매뉴얼이 최신본입니까','Are the MEL and operations manual current?','Annex 6'],
   ['비행 계획 · 연료 · 기상 · 공항 정보가 준비되어 있습니까','Are flight plan, fuel, weather and NOTAM documents ready?','Annex 6']]],
  ['객실','Cabin',[
   ['비상구 앞이 비어 있고 비상 표지등이 켜집니까','Are exits clear and emergency lights working?',''],
   ['구명조끼 · 소화기 · 산소 장비의 위치와 기한이 맞습니까','Are life vests, extinguishers and oxygen in place and in date?',''],
   ['기내 결함이 기록되어 있습니까','Are cabin defects recorded?','']]],
  ['항공기 외부','Aircraft exterior',[
   ['타이어 · 브레이크 마모가 한도 안입니까','Is tyre and brake wear within limits?',''],
   ['누유 · 손상 부위가 있으면 허용 범위 평가 기록이 있습니까','Are leaks and damage assessed and documented as acceptable?',''],
   ['표식과 안내문이 읽을 수 있는 상태입니까','Are markings and placards legible?','']]],
  ['화물칸','Cargo compartment',[
   ['화물이 고정되어 있고 그물과 잠금 장치가 정상입니까','Is cargo restrained, with nets and locks serviceable?',''],
   ['위험물 통보서와 실제 탑재 위치가 일치합니까','Does the dangerous goods notice match the actual position?','Annex 18']]]]},
 {id:'b_gha',side:'out',typ:'rg',days:30,nm:['조업사 · 지점 점검','Handler and station audit'],g:[
  ['계약 · 조직','Contract and organization',[
   ['서비스 수준 합의(SLA)의 항목과 실적을 함께 검토하고 있습니까','Are SLA items and results reviewed together?','SLA'],
   ['회사 매뉴얼의 최신본을 가지고 있고 직원이 찾아볼 수 있습니까','Is the current company manual held and accessible to staff?',''],
   ['지난 점검의 시정 조치가 현장에서 유지되고 있습니까','Are corrective actions from the last audit still in place?','']]],
  ['여객','Passenger handling',[
   ['탑승 수속에서 여권 · 비자 · 신분 확인을 빠뜨리지 않습니까','Are travel documents and identity checked every time at check-in?',''],
   ['초과 수하물 요금 수납과 정산이 기록과 일치합니까','Do excess baggage charges match the records?',''],
   ['지연 · 결항 시 승객 안내와 보호 조치 절차를 알고 있습니까','Do staff know the passenger care procedure for delays and cancellations?',''],
   ['도움이 필요한 승객의 요청을 정확하게 전달하고 처리합니까','Are special assistance requests passed on and handled correctly?','']]],
  ['램프 · 탑재','Ramp and loading',[
   ['항공기 접근 전 장비 정지 확인과 유도자 배치를 지킵니까','Are equipment stop checks and marshallers used before approaching the aircraft?',''],
   ['탑재 지시서와 실제 탑재를 확인하고 서명합니까','Is actual loading checked against the instruction and signed?',''],
   ['주기장 이물질을 출 · 도착 전후로 확인합니까','Is the stand checked for foreign objects before and after each flight?',''],
   ['안전 조끼 · 안전화 · 귀마개를 착용합니까','Are high-visibility vests, safety shoes and hearing protection worn?','']]],
  ['장비','Equipment',[
   ['장비 일일 점검표가 빠짐없이 작성되어 있습니까','Are daily equipment checks complete?',''],
   ['고장 장비에 사용 금지 표시를 하고 따로 둡니까','Is faulty equipment tagged and kept apart?','']]],
  ['교육 · 자격','Training and qualification',[
   ['업무별 필수 교육의 유효 기한을 관리합니까','Are expiry dates of mandatory training tracked?',''],
   ['위험물 교육이 유효하고 비상 대응을 설명할 수 있습니까','Is dangerous goods training valid, and can staff explain the emergency response?','Annex 18']]],
  ['보안 · 비상 대응','Security and emergency',[
   ['출입증 발급과 회수를 기록합니까','Is the issue and return of passes recorded?','Annex 17'],
   ['비상 연락망이 최신이고 모의 훈련을 했습니까','Is the emergency contact list current, and has a drill been held?','']]]]},
 {id:'b_qa',side:'out',typ:'rg',days:30,nm:['사내 품질 감사','Internal quality audit'],g:[
  ['문서 · 기록','Documents and records',[
   ['업무 절차서가 최신본이고 실제 업무와 같습니까','Is the procedure current and the same as actual practice?',''],
   ['기록이 빠짐없이 작성되고 보관 기간을 지킵니까','Are records complete and kept for the required period?',''],
   ['예전 판 문서가 현장에 남아 있지 않습니까','Have superseded documents been removed from use?','']]],
  ['업무 수행','Performance of work',[
   ['담당자가 절차를 설명할 수 있고 그대로 수행합니까','Can staff explain the procedure and follow it?',''],
   ['업무 분장과 직무 대행이 정해져 있습니까','Are duties and deputies assigned?',''],
   ['오류가 났을 때 보고하고 원인을 확인한 기록이 있습니까','Are errors reported and their causes recorded?','']]],
  ['인력 · 교육','People and training',[
   ['담당 업무에 필요한 교육과 자격이 유효합니까','Are the training and qualifications for the job valid?',''],
   ['신입 · 전입 직원의 업무 인계 기록이 있습니까','Are handover records available for new and transferred staff?','']]],
  ['정보 · 자산','Information and assets',[
   ['개인 정보와 회사 자료의 열람 권한이 업무에 맞게 정해져 있습니까','Does access to personal and company data match job needs?',''],
   ['회사 물품과 장비의 대장이 실물과 일치합니까','Does the asset register match the physical items?','']]],
  ['개선','Improvement',[
   ['지난 감사의 시정 조치가 효과를 내고 있습니까','Are corrective actions from the last audit effective?',''],
   ['업무 목표와 실적을 정기적으로 확인합니까','Are targets and results reviewed regularly?','']]]]}];
/* 기본 준비 항목: [점검일까지 남은 일수, 항목, Item] */
const QA_PREP={in:[[21,'점검 통보 내용 · 범위 확인, 일정 회신','Check the notice and scope, reply with dates'],[14,'이전 지적 사항과 시정 조치 증빙 확인','Check earlier findings and their evidence'],[10,'매뉴얼 · 절차서 최신본 확인','Check that manuals and procedures are current'],[10,'교육 · 자격 기록 정리','Prepare training and qualification records'],[7,'자체 점검표 작성','Complete the self-check'],[3,'제출 자료 · 안내할 직원 · 회의실 준비','Prepare documents, escorts and a room']],
 out:[[21,'점검 일정 · 범위 통보','Send the audit notice with dates and scope'],[14,'이전 점검 결과와 시정 조치 확인','Review the last audit and corrective actions'],[10,'점검 대상의 실적 자료 요청','Request performance data from the auditee'],[7,'점검표 문항 확인 · 역할 분담','Review the checklist and assign roles'],[3,'이동 · 출입 허가 준비','Arrange travel and access permits']]};
const qaTplItems=t=>t.g.flatMap(([g,ge,L])=>L.map(([a,b,r])=>({g,ge,t:a,e:b,r})));
