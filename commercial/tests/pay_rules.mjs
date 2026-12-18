// 급여 계산 규칙 시험 — node tests/pay_rules.mjs
import fs from 'node:fs';
new Function(fs.readFileSync(new URL('../src/pay_rules.js', import.meta.url), 'utf8'))();
const P = globalThis.PAYR; let ok = 0, bad = 0; const t = (name, cond, extra) => { if (cond) ok++; else { bad++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
/* 간이세액표(2026. 2. 27. 개정) 원문 금액과 대조: [월급여(천 원, 구간 시작), [가족 1 · 2 · 3 · 4명]] */
const TBL = [[1060, [1040, 0, 0, 0]], [1500, [8920, 4420, 0, 0]], [1770, [14500, 10000, 2030, 0]], [2030, [20490, 15370, 7190, 3820]], [2500, [35600, 28600, 16530, 13150]], [3000, [74350, 56850, 31940, 26690]], [3500, [127220, 102220, 62460, 49340]],
  [4000, [195960, 167950, 109590, 91670]], [4500, [262840, 234460, 170850, 152100]], [5000, [335470, 306710, 237850, 219100]], [5800, [447670, 418310, 341050, 322300]], [6000, [505900, 466060, 395720, 376970]],
  [7000, [732700, 684290, 557350, 527350]], [8000, [959500, 909890, 768550, 738550]], [9000, [1191180, 1140360, 984620, 954620]], [9980, [1503990, 1428170, 1198650, 1168650]]];
const miss = []; for (const [m, row] of TBL) row.forEach((v, i) => { const got = P.incomeTax(m * 1000, i + 1, 0, 100); if (got !== v) miss.push([m, i + 1, v, got]); });
t('간이세액표 16행 × 가족 4 = 64칸 일치', miss.length === 0, miss);
const T10 = [1507400, 1431570, 1200840, 1170840, 1140840, 1110840, 1080840, 1050840, 1020840, 990840, 960840];
t('1,000만 원 행 가족 1 ~ 11명', T10.every((v, i) => P.incomeTax(10000000, i + 1, 0, 100) === v), T10.map((v, i) => P.incomeTax(10000000, i + 1, 0, 100)));
t('구간 안에서는 같은 세액', P.incomeTax(3500000, 1, 0) === P.incomeTax(3519999, 1, 0) && P.incomeTax(3520000, 1, 0) !== P.incomeTax(3519999, 1, 0));
t('1,000만 원 초과 ①', P.incomeTax(12000000, 1, 0) === 1507400 + Math.floor(2000000 * 0.98 * 0.35 / 10) * 10 + 25000, P.incomeTax(12000000, 1, 0));
t('1,000만 원 초과 ②', P.incomeTax(20000000, 2, 0) === 1431570 + 1397000 + 6000000 * 0.98 * 0.38, P.incomeTax(20000000, 2, 0));
t('1,000만 원 초과 ③ ④ ⑤ ⑥', P.incomeTax(29000000, 1, 0) === 1507400 + 6610600 + 392000 && P.incomeTax(40000000, 1, 0) === 1507400 + 7394600 + 4000000 && P.incomeTax(50000000, 1, 0) === 1507400 + 13394600 + 2100000 && P.incomeTax(90000000, 1, 0) === 1507400 + 31034600 + 1350000);
t('자녀 공제(표 예시: 350만 원 · 4명 · 자녀 2명 → 3,510원)', P.incomeTax(3500000, 4, 2) === 3510 && P.incomeTax(3500000, 4, 1) === 49340 - 20830 && P.incomeTax(3500000, 5, 3) === Math.max(0, P.incomeTax(3500000, 5, 0) - 45830 - 33330));
t('자녀 공제 뒤 음수는 0', P.incomeTax(2030000, 4, 2) === 0);
t('가족 12명 = 11명 세액 − (10명 − 11명 세액)', P.incomeTax(10000000, 12, 0) === 960840 - 30000 && P.incomeTax(10000000, 13, 0) === 960840 - 60000);
t('80% · 120% 선택', P.incomeTax(5000000, 1, 0, 80) === Math.floor(335470 * 0.8 / 10) * 10 && P.incomeTax(5000000, 1, 0, 120) === Math.floor(335470 * 1.2 / 10 + 1e-6) * 10);
t('과세 미달은 0', P.incomeTax(1000000, 1, 0) === 0 && P.incomeTax(0, 1, 0) === 0);
/* 4대 보험 */
let i = P.insurance(3000000, P.rates(2026)); t('2026년 300만 원', i.np === 142500 && i.hi === 107850 && i.ltc === 14170 && i.ei === 27000 && i.er.ei === 34500 && i.sum === 291520, i);
i = P.insurance(3000000, P.rates(2027)); t('2027년 300만 원', i.np === 150000 && i.hi === 107850 && i.ltc === 14990, i);
i = P.insurance(9000000, P.rates(2026)); t('국민연금 상한 659만 원', i.np === 313020 && i.hi === 323550, i);
i = P.insurance(300000, P.rates(2026)); t('국민연금 하한 41만 원', i.np === 19470, i);
i = P.insurance(3000999, P.rates(2026)); t('기준소득월액 천 원 미만 버림', i.np === 142500, i);
i = P.insurance(3000000, P.rates(2026), { npBase: 2500000, hiBase: 2800000, ei: false }); t('고지 기준 · 고용보험 제외', i.np === 118750 && i.hi === 100660 && i.ei === 0 && i.er.ei === 0, i);
/* 한 달 급여 */
const emp = { base: 3000000, allow: [{ k: 'pos', nm: '직책수당', amt: 135000, ord: true }, { k: 'meal', nm: '식대', amt: 250000, nontax: 'meal' }], fam: 3, kids: 1 };
let r = P.calc(emp, { otH: 10, nightH: 4, holH: 8, holOverH: 2 });
const hr = 3135000 / 209; t('통상시급 = 통상임금 ÷ 209', r.hourly === 15000 && hr === 15000);
t('가산수당', r.items.find(x => x.k === 'ot').amt === 225000 && r.items.find(x => x.k === 'night').amt === 30000 && r.items.find(x => x.k === 'hol').amt === 15000 * (1.5 * 8 + 2 * 2), r.items);
t('식대는 20만 원까지만 비과세', r.nontax === 200000 && r.taxable === r.gross - 200000 && r.gross === 3000000 + 135000 + 250000 + 225000 + 30000 + 240000);
t('공제 · 실지급', r.it === P.incomeTax(r.taxable, 3, 1, 100) && r.lit === Math.floor(r.it * 0.1 / 10) * 10 && r.net === r.gross - r.ins.sum - r.it - r.lit && r.ins.np === Math.floor(Math.floor(r.taxable / 1000) * 1000 * 0.0475 / 10) * 10, r);
r = P.calc({ base: 4000000, fam: 1, fltRate: 30000, fltGuar: 60 }, { fltH: 72.5, extra: [{ nm: '해외 체류비', amt: 600000, nontax: true }], ded: [{ nm: '사우회비', amt: 10000 }] });
t('비행수당 = 시간당 × 승무시간', r.items.find(x => x.k === 'flt').amt === 2175000 && r.nontax === 600000 && r.other === 10000 && r.net === r.gross - r.dedSum, r);
r = P.calc({ base: 4000000, fam: 1, fltRate: 30000, fltGuar: 60 }, { fltH: 41 }); t('보장 시간보다 적으면 보장 시간', r.items.find(x => x.k === 'flt').amt === 1800000);
r = P.calc({ base: 3100000, fam: 1 }, { days: 10, monthDays: 31 }); t('중도 입사 날짜 비례', r.items[0].amt === 1000000 && r.gross === 1000000);
r = P.calc({ base: 3000000, fam: 1 }, {}, P.config({ ins: P.rates(2027) })); t('설정으로 2027년 요율', r.ins.np === 150000 && P.DEFAULT.ins.np.rate === 0.0475);
r = P.calc({ base: 3000000, allow: [{ nm: '국외근로', amt: 1500000, nontax: 'abroad' }, { nm: '보육수당', amt: 100000, nontax: 'care' }], fam: 1 }, {}); t('비과세 한도 종류별', r.nontax === 1100000, r);
{ const T3 = P.incomeTax(3000000, 1, 0, 100), T35 = P.incomeTax(3500000, 1, 0, 100), b = P.bonus({ fam: 1 }, { bon: 3000000 }, null, { n: 6, cnt: 6, sal: 18000000, wh: 6 * T3 }), b0 = P.bonus({ fam: 1 }, { bon: 3000000 }, null, { n: 6, cnt: 6, sal: 18000000, wh: 9e9 });
  t('3.80.0 상여(제136조): 간이세액(300만 ÷ 6 + 월평균 300만 = 350만) × 6 − 기납부 6개월 · 지방 10% · 고용보험 0.9%만', b.it === Math.floor((T35 * 6 - T3 * 6) / 10) * 10 && b.lit === Math.floor(b.it * 0.1 / 10) * 10 && b.ins.np === 0 && b.ins.hi === 0 && b.ins.ltc === 0 && b.ins.ei === 27000 && b.net === 3000000 - b.dedSum && b0.it === 0); }
{ const e = { base: 2000000, fam: 1 }, a = P.calc(e, { abrR: 0.25 }), b = P.calc(e, { abrR: 0.9 }), c = P.calc(Object.assign({}, e, { allow: [{ nm: '해외근무수당', amt: 300000, nontax: 'abroad' }] }), { abrR: 0.5 }), z = P.calc(e, {});
  t('3.94.0 국외근로 비과세: 국외 항행 비율 × 과세 항목(25% → 50만) · 한도 100만 · 따로 넣은 국외근로 수당과 합쳐 한도 · 비율 없으면 0', a.nontax === 500000 && b.nontax === 1000000 && c.nontax === 1000000 && z.nontax === 0, [a.nontax, b.nontax, c.nontax, z.nontax]); }
/* W540-02 · 03 */
{ const e = { base: 3000000, fam: 1 }, big = P.calc(e, { abrR: 1 }, Object.assign({}, P.DEFAULT, { nontax: Object.assign({}, P.DEFAULT.nontax, { abroad: 5000000 }) })), o = P.calc(e, { abrR: 0.25, extra: [{ nm: '국내 대기 수당', amt: 100000, k: 'oth' }] }), d = P.calc(e, { abrR: 0.25, abrAdd: 20000, extra: [{ nm: '편승 수당', amt: 20000, k: 'oth' }] });
  t('W540-02 국외근로 한도를 500만으로 설정해도 승무원 법정 월 100만까지 · W540-03 국내 대기 수당(oth)은 국제선 비율에 넣지 않음(300만×25% = 75만) · 국외 편승 수당은 직접 귀속(+2만)', big.nontax === 1000000 && o.nontax === 750000 && d.nontax === 770000, [big.nontax, o.nontax, d.nontax]); }
{ const r = P.calc({ base: 2000000, fam: 1 }, { extra: [{ k: 'oth', sk: 'asb', nm: '공항 대기 수당', amt: 30000 }] }), it = r.items.find(i => i.k === 'oth');
  t('W540-27 기타 승무수당은 원래 수당 키(sk)를 보존', it && it.sk === 'asb' && it.amt === 30000, it); }
console.log(`pay_rules: ${ok} ok / ${bad} FAIL`); process.exit(bad ? 1 : 0);
