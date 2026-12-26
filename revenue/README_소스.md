# Liberaura Revenue(옛 이름 SkyDesk Revenue, 2026-12-25 변경) — 소스

- 화면: `public/revenue/index.html`(배포) · `revenue/index.html`(같은 파일 사본). 둘 다 `revenue/build.py`가 만든 `revenue/dist/index.html`을 복사한 것
- 빌드: `cd revenue && python3 build.py` → `dist/index.html` · `dist/vela_master.json`
- 시험: `bash tools/run_tests.sh [engine|ui|all]` (node · python3 · playwright chromium 필요). 영어 번역 누락 확인: `python3 tools/en_miss.py` → `/tmp/miss15.json`의 `miss`가 비어 있어야 함
- 화면 틀(v0.24.0): 남색 머리글 + 금색 강조, IBM Plex Sans KR — Liberaura Works · Ground와 같은 틀. 금색은 표지 · 제품 이름 · 고른 메뉴에만, 초록은 「승인」 상태에만 씀
- 머리글(v0.24.3): 「설정」(옛 「시스템」 메뉴 — 처리 이력 · 연계 현황 · 도움말)은 메뉴 칸이 아니라 머리글 단추 `#setBtn`. 480px 이하는 표지 · 도움말 · 설정 · 사용자 첫 글자 · 언어 두 글자를 한 줄에. 조회 칸 안내 글은 `fitPh`가 칸 너비에 맞는 길이로 고름
- 시연용 로그인(v0.24.0, `src/ui_x28.js`): 하루 한 번 계정 선택 화면. 비밀번호를 확인하지 않으므로 잠금 기능이 아님. 주소에 `asof` · `tour` · `pop`이 있으면 건너뛰고 `login=1`이면 항상 표시
- 줄바꿈(v0.24.2, `src/ui_x29.js`): 화면에 그린 뒤 가운뎃점 앞 빈칸을 U+00A0으로, 괄호 앞뒤에 U+2060을 넣어 끊기는 자리를 정함. 글자를 견줄 때는 `UI.plain()`, 시험은 `_settle.py`가 자동으로 뺌. 점검 `python3 tools/wrap_audit.py`(모든 화면 × 한 · 영 × 390 · 820 · 1366)
- 문구: 문어체. 구어체(맞춰 보다 · 내주다 · 고르다 · 빠지다 등) 대신 대조하다 · 제공하다 · 선택하다 · 제외하다
- 도움말 영상: 저장소에 넣지 않음. R2 버킷 `ac-note`의 `skydesk/help/`의 `ko_rv….mp4`(한국어) · `en_rv….mp4`(영어) → 배포 주소 `/assets/help/…`(`functions/assets/help/[file].js`)
- 배포: 빌드한 `dist/index.html` · `dist/vela_master.json` · `dist/app.webmanifest` · `dist/icon-*.png` · `dist/login_bg.webp`를 `revenue/`와 `public/revenue/`에 복사해 커밋
- 자료는 모두 가상(벨라에어 VL). 비밀 값 · 실제 회사 자료는 넣지 않음
- 설계서 · 검수안내 · 인계서: OCW-1027/ac-note-docs `프로젝트문서/사이트/인계/` · `인계/`

© ac-note.com
