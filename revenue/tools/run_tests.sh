#!/usr/bin/env bash
# SkyDesk Revenue 시험 — revenue/ 폴더에서: bash tools/run_tests.sh [engine|ui|all]
# file 주소가 막힌 실행 환경: RAS_HTTP=1 bash tools/run_tests.sh ui (화면 시험을 이 시험이 띄운 로컬 HTTP로 제공 — v0.20.8). 저장 대기 제한 시간: SETTLE_MS(기본 30000)
# 필요: node, python3, playwright(chromium). 계산 시험은 기준일 5개 × 3종, 화면 시험은 2026-12-05 9종(v0.19 새 창 · v0.20 ADM 회수 흐름 포함) + 그래프 시험 3개 기준일
set -u; cd "$(dirname "$0")/.."; python3 build.py >/dev/null
what=${1:-all}
if [ "$what" != ui ]; then
  for d in 2026-12-05 2026-12-07 2026-12-31 2027-01-01 2027-03-01; do for t in engine_test ops_test x15_test; do
    echo "$t $d $(Q=1 node tests/$t.js $d 2>&1 | tail -1)"; done; done
fi
if [ "$what" != engine ]; then
  echo "merge_test $(node tests/merge_test.js 2>&1 | tail -1)"
  for t in ui_test ui_en_test ui_x14_test ui_x141_test ui_x15_test ui_x16_test ui_x17_test ui_x19_test ui_x20_test; do echo "$t 2026-12-05 $(ASOF=2026-12-05 python3 tests/$t.py 2>&1 | tail -1)"; done
  for d in 2026-12-31 2027-01-01 2027-03-01; do for t in ui_x16_test ui_x17_test ui_x20_test; do echo "$t $d $(ASOF=$d python3 tests/$t.py 2>&1 | tail -1)"; done; done
fi
