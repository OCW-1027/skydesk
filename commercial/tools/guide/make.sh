#!/bin/bash
# 한 화면의 그림 · 영상을 처음부터 다시: bash make.sh <언어> <화면> [화면 …]
cd "$(dirname "$0")"; l=$1; shift
for g in "$@"; do r="spec_$g.py $l"; [ $l = en ] && r="en.py $g"; timeout 520 python3 $r > /tmp/mk_$g.log 2>&1 || { echo "$g 촬영 실패"; tail -4 /tmp/mk_$g.log; continue; }; python3 render.py $g $l | tail -1; python3 pack.py $g $l; done
