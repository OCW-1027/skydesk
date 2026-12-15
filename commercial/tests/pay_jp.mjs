// 일본 급여 계산(pay_rules_jp.js) 시험 — 공개 자료의 예와 대조
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); new Function(fs.readFileSync(path.join(HERE, '../src/pay_rules_jp.js'), 'utf8'))(); const J = globalThis.PAYJ;
let OKN = 0; const BAD = []; const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c ? '' : ' ' + JSON.stringify(x))); c ? OKN++ : BAD.push(m); };
// 標準報酬: 300,000 → 健康 300,000(22等級) · 厚生年金 300,000(19等級), 경계 · 상하한
ck(J.stdHealth(300000) === 300000 && J.stdHealth(289999) === 280000 && J.stdHealth(62999) === 58000 && J.stdHealth(2000000) === 1390000 && J.stdPension(60000, '2026-05') === 88000 && J.stdPension(700000, '2026-05') === 650000 && J.stdPension(700000, '2027-09') === 680000, '標準報酬月額: 등급 경계 · 厚生年金 하한 88,000 · 상한 650,000(2027-09부터 680,000)');
// 2026-05, 月給 300,000(통근 없음 · 40세 미만): 健康 29,550/2=14,775 · 厚生年金 54,900/2=27,450 · 子ども 345 · 雇用 1,500
const r = J.calc({ base: 300000 }, {}, null, '2026-05');
ck(r.ins.hi === 14775 && r.ins.np === 27450 && r.ins.child === 345 && r.ins.ei === 1500 && r.ins.sum === 44070, '사회보험(2026-05 · 30만 엔): 健康 14,775 · 年金 27,450 · 支援金 345 · 雇用 1,500', r.ins);
// 源泉: A = 300,000 − 44,070 = 255,930 → 給与所得控除 255,930×30%+6,667=83,446(올림) · 基礎 48,334 → B 124,150 → ×5.105% = 6,337.8 → 6,340
ck(r.it === 6340, '源泉所得税(令和8年 · 부양 0): 6,340엔', r.it);
// 부양 2명 + 배우자: B = 124,150 − 31,667×3 < 0 → 0
ck(J.calc({ base: 300000, deps: 2, spouse: 1 }, {}, null, '2026-05').it === 1490 && J.calc({ base: 300000, deps: 4, spouse: 1 }, {}, null, '2026-05').it === 0, '부양 2 · 배우자: B 29,149 → 1,490엔 · 부양 4 · 배우자면 B 0 이하 → 0');
// 令和9年: 基礎控除 51,667 → B 120,817 → 6,167.7 → 6,170
ck(J.calc({ base: 300000 }, {}, null, '2027-01').it === 6170, '令和9年分(2027-01): 基礎控除 51,667 → 6,170엔');
// 介護(40 ~ 64세): 300,000 × (9.85%+1.62%) / 2 = 17,205
ck(J.calc({ base: 300000, kaigo: 1 }, {}, null, '2026-05').ins.hi === 17205, '介護保険 대상: 健康+介護 17,205');
// 通勤手当 20,000: 비과세 · 雇用保険 · 標準報酬에는 포함(320,000 → 320,000 등급)
const c = J.calc({ base: 300000, commute: 20000 }, {}, null, '2026-05'); ck(c.nontax === 20000 && c.ins.std.h === 320000 && c.ins.ei === 1600, '通勤手当: 비과세 · 雇用保険 대상 · 標準報酬에 포함', [c.nontax, c.ins.std, c.ins.ei]);
// 割増: 통상 300,000/160 = 1,875엔. 시간외 70시간 = 60×1.25 + 10×1.5 → 1,875×90 = 168,750 · 深夜 10시간 × 0.25 = 4,688 · 法定休日 8시간 × 1.35 = 20,250
const o = J.calc({ base: 300000 }, { otH: 70, nightH: 10, holH: 8 }, null, '2026-05'), it = k => (o.items.find(x => x.k === k) || {}).amt;
ck(it('ot') === 168750 && it('night') === 4688 && it('hol') === 20250, '割増: 시간외(60시간 초과 50%) · 深夜 25% · 法定休日 35%', o.items);
// 2026-03(支援金 전) · 2025: 요율 기간
ck(J.calc({ base: 300000 }, {}, null, '2026-03').ins.child === 0 && J.calc({ base: 300000 }, {}, null, '2026-03').ins.ei === 1650 && J.calc({ base: 300000 }, {}, null, '2026-02').ins.hi === 14865, '요율 기간: 2026-03 支援金 없음 · 雇用 5.5/1,000 · 2026-02 健康 9.91%');
// 住民税 · 기타 공제 → 실수령
const n = J.calc({ base: 300000, jumin: 12000 }, { ded: [{ nm: '社宅', amt: 10000 }] }, null, '2026-05'); ck(n.net === 300000 - 44070 - 6340 - 12000 - 10000 && n.cur === 'JPY', '住民税 · 기타 공제 → 실수령', n.net);
console.log(`\n== pay_jp: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`); if (BAD.length) process.exit(1);
