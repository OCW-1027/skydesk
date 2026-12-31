// 3.201.0(필수 6): 자동 편성 엔진이 화면에서 넘겨 둔 회사 설정(등급 대체 fill · 규정 값 rules)을 씀. 실행: node tests/crew_env.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const SRCD = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'src') + '/';
for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(SRCD + f, 'utf8'));
let OK = 0; const BAD = [], ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OK++; else BAD.push(m); };
const H = 3600e3, s = Date.UTC(2027, 2, 10, 0), mo = [Date.UTC(2027, 2, 1) - 9 * H, Date.UTC(2027, 3, 1) - 9 * H];
const legs = [{ k: 'a', fn: 'VL1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3.5 * H, ty: 'B738', kind: 'S', seats: 189 }, { k: 'b', fn: 'VL2', from: 'NRT', to: 'ICN', dep: s + 4.5 * H, arr: s + 7 * H, ty: 'B738', kind: 'S', seats: 189 }];
const rots = CREWA.pairGen(legs, {}, { from: mo[0], to: mo[1] }).filter(r => !r.bad && !r.chk); ck(rots.length === 1 && rots[0].need.FO >= 1, '준비: 왕복 로테이션 1개(부기장 자리 있음)', rots.map(r => [r.code, r.need]));
const crew = [{ uid: 'c1', job: 'fc', rank: 'CAP', base: 'ICN', types: ['B738'], on: 1 }, { uid: 'c2', job: 'fc', rank: 'CAP', base: 'ICN', types: ['B738'], on: 1 }];   // 기장만 2명 — 부기장 자리는 기장 대체를 허용해야 채워짐
const run = opt => { const o = CREWA.roster({ rots, crew, busy: {}, from: mo[0], to: mo[1] }, {}, opt || {}); return o.asg.filter(a => a.pos === 'FO').length; };
const n0 = run(), n1 = run({ fill: { CAP: ['CAP'], FO: ['FO', 'CAP'], PUR: ['PUR'], CC: ['CC', 'PUR'] } });
CREWA.setEnv(() => ({ fill: { CAP: ['CAP'], FO: ['FO', 'CAP'], PUR: ['PUR'], CC: ['CC', 'PUR'] }, rules: {} })); const n2 = run(), n3 = run({ fill: { CAP: ['CAP'], FO: ['FO'], PUR: ['PUR'], CC: ['CC'] } }); CREWA.setEnv(null); const n4 = run();
ck(n0 === 0 && n1 === 1, '기본값은 부기장 자리에 기장을 넣지 않음 · 옵션으로 허용하면 넣음', [n0, n1]);
ck(n2 === 1 && n3 === 0 && n4 === 0, '화면이 넘겨 둔 회사 설정을 씀(옵션을 직접 주면 그것이 먼저) · 해제하면 기본값', [n2, n3, n4]);
/* 규정 값: 회사가 운항 2인 편성의 비행근무시간 한도를 5시간으로 줄이면 같은 편으로 로테이션을 만들지 못함 */
CREWA.setEnv(() => ({ rules: { fc: { day: { C1F1: [8, 5] } } } })); const tight = CREWA.pairGen(legs, {}, { from: mo[0], to: mo[1] }); CREWA.setEnv(null);
ck(!tight.some(r => !r.bad && !r.chk && r.comp === 'C1F1' && r.duties.length === 1 && r.duties[0].legs.length === 2), '회사 규정 값(비행근무시간 한도)을 넘겨 두면 페어링 생성에도 적용', tight.map(r => [r.code, r.comp, r.bad || r.chk || '']));
console.log(`\n== crew_env: ${OK} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
