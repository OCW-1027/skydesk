#!/usr/bin/env bash
# SkyDesk Revenue 시험 — revenue/ 폴더에서: bash tools/run_tests.sh [engine|ui|all]
# file 주소가 막힌 실행 환경: RAS_HTTP=1 bash tools/run_tests.sh ui (화면 시험을 이 시험이 띄운 로컬 HTTP로 제공 — v0.20.8). 저장 대기 제한 시간: SETTLE_MS(기본 30000)
# 필요: node, python3, playwright(chromium). 계산 시험은 기준일 5개 × 3종, 화면 시험은 2026-12-05 17종(v0.21.0 시각화 7 · 8 · 9 · v0.22.0 기능 묶음 1 · v0.23.0 기능 묶음 2 포함)(v0.20.21 글자 · 저장소 읽기 실패, v0.20.22 확인 중 초기화 · 머리글 · 처리/상태 낱말 포함) + 그래프 시험 3개 기준일
# v0.20.21(R59-08): 시험마다 결과 한 줄 — 실패(FAIL 출력 또는 실패 종료 코드)면 그 시험의 실패 항목과 전체 기록 위치를 함께 적고, 끝에 건수 요약 · 하나라도 실패면 종료 코드 1. 기록은 LOGDIR(기본 /tmp/ras_tests)
set -u; cd "$(dirname "$0")/.."; python3 build.py >/dev/null || { echo "build FAIL"; exit 1; }
what=${1:-all}; LOGDIR=${LOGDIR:-/tmp/ras_tests}; mkdir -p "$LOGDIR"; N=0; BAD=()
run(){ # run <이름> <명령…>
  local nm="$1" lg rc last; shift; lg="$LOGDIR/${nm// /_}.log"; N=$((N+1)); "$@" >"$lg" 2>&1; rc=$?; last=$(tail -1 "$lg")
  if [ $rc -ne 0 ] || ! grep -qE '^(ALL PASS|PASS)$' <<<"$last"; then
    BAD+=("$nm"); echo "$nm FAIL (종료 코드 $rc) $last — 기록 $lg"; grep -nE '^(FAIL |  *FAIL|Traceback|.*Error:)|^ "' "$lg" | cut -c1-400 | head -12 | sed 's/^/    /'
  else echo "$nm $last"; fi; }
if [ "$what" != ui ]; then
  for d in 2026-12-05 2026-12-07 2026-12-31 2027-01-01 2027-03-01; do for t in engine_test ops_test x15_test; do run "$t $d" env Q=1 node tests/$t.js $d; done; done
fi
if [ "$what" != engine ]; then
  run merge_test node tests/merge_test.js
  for t in ui_test ui_en_test ui_x14_test ui_x141_test ui_x15_test ui_x16_test ui_x17_test ui_x19_test ui_x20_test ui_x21_test ui_x22_test ui_x23_test ui_x24_test ui_x25_test ui_x26_test ui_x27_test ui_x28_test; do run "$t 2026-12-05" env ASOF=2026-12-05 python3 tests/$t.py; done
  for d in 2026-12-31 2027-01-01 2027-03-01; do for t in ui_x16_test ui_x17_test ui_x20_test ui_x24_test ui_x25_test ui_x26_test; do run "$t $d" env ASOF=$d python3 tests/$t.py; done; done
fi
if [ ${#BAD[@]} -eq 0 ]; then echo "합계 $N건 — ALL PASS"; else echo "합계 $N건 — FAIL ${#BAD[@]}: ${BAD[*]}"; exit 1; fi
