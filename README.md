# Liberaura Works (옛 이름 SkyDesk Works)

항공사 업무 시스템(영업 · 기획 · 운항 · 운송 · 그룹웨어 · E-HR)(파일 하나짜리 웹 프로그램).

- 배포 사이트: https://liberaura-works.pages.dev/ (옛 주소 https://skydesk-commercial.pages.dev/ 는 이 주소로 이동) — 로그인한 직원 또는 입장 코드를 받은 상담 상대에게만 열림(functions/_middleware.js). 발급: 권한 관리 → 운영 → 입장 코드
- 실시간 운항: GitHub Actions가 15분마다 공공데이터포털(인천국제공항공사 · 한국공항공사)에서 받아 `live-data` 브랜치의 `live.json`에 올립니다. 인증키는 저장소 Secrets(`DATA_GO_KR_KEY`)에만 있습니다.
- 한국공항공사 공항 목록: `collector/config.json`
- 예약 · 매출 등 각자 입력한 자료는 각자의 브라우저에만 저장되며 이 저장소에 올라오지 않습니다.
- 업무 참고용 보조 도구이며 공식 운항 · 예약 시스템이 아닙니다.

© ac-note.com
