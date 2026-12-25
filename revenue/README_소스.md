# Liberaura Revenue(옛 이름 SkyDesk Revenue, 2026-12-25 변경) — 소스

- 화면: `public/revenue/index.html`(배포) · `revenue/index.html`(같은 파일 사본). 둘 다 `revenue/build.py`가 만든 `revenue/dist/index.html`을 복사한 것
- 빌드: `cd revenue && python3 build.py` → `dist/index.html` · `dist/vela_master.json`
- 시험: `bash tools/run_tests.sh [engine|ui|all]` (node · python3 · playwright chromium 필요). 영어 번역 누락 확인: `python3 tools/en_miss.py` → `/tmp/miss15.json`의 `miss`가 비어 있어야 함
- 배포: 빌드한 `dist/index.html` · `dist/vela_master.json`을 `revenue/`와 `public/revenue/`에 복사해 커밋
- 자료는 모두 가상(벨라에어 VL). 비밀 값 · 실제 회사 자료는 넣지 않음
- 설계서 · 검수안내 · 인계서: OCW-1027/ac-note-docs `프로젝트문서/사이트/인계/` · `인계/`

© ac-note.com
