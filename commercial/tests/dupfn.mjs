// W541-01 재발 막기: 화면 파일(src/*.js)의 맨 바깥 함수 이름이 두 파일에서 겹치면 나중 파일이 앞 파일을 덮어씀 — 겹치는 이름이 없어야 함
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src'), seen = new Map(), dup = [];
const SKIP = new Set(['data.js', 'data_iata.js']);
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.js') && !SKIP.has(f))) {
  for (const line of fs.readFileSync(path.join(SRC, f), 'utf8').split('\n')) {
    const m = /^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(line); if (!m) continue; const n = m[1];   /* 같은 이름 const는 문법 오류로 바로 드러나므로 함수 선언(조용히 덮어씀)만 */
    if (seen.has(n) && !(seen.get(n) === f && f === '_ui_live.js' && ['doGet', 'out'].includes(n))) dup.push(`${n}: ${seen.get(n)} · ${f}`); else seen.set(n, f); } }
/* 3.205.0: 같은 파일 안의 겹침도 검사(_ui_live.js의 두 개는 안내 글 안의 예시 코드) */
console.log(dup.length ? 'FAIL 겹치는 이름\n' + dup.join('\n') : `ok   맨 바깥 이름 ${seen.size}개 — 겹침 없음`); process.exit(dup.length ? 1 : 0);
