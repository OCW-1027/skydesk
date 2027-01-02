// 인사 규칙(연차) 시험 — node tests/hr_rules.mjs
import fs from 'node:fs';
new Function(fs.readFileSync(new URL('../src/hr_rules.js', import.meta.url), 'utf8'))();
const R = globalThis.HRR; let ok = 0, bad = 0; const t = (name, cond, extra) => { if (cond) ok++; else { bad++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const sum = L => L.reduce((s, g) => s + g.n, 0), ys = L => L.filter(g => g.kind === 'y').map(g => g.n), ms = L => L.filter(g => g.kind === 'm');
/* 근속 연차별 일수(법 제60조 ① ④) */
t('1 ~ 25년차 일수', [1, 2, 3, 4, 5, 6, 7, 10, 11, 20, 21, 22, 30].map(n => R.annual(n)).join() === '15,15,16,16,17,17,18,19,20,24,25,25,25', [1, 2, 3, 4, 5, 6, 7, 10, 11, 20, 21, 22, 30].map(n => R.annual(n)));
/* 입사일 기준 */
let L = R.grants('2026-03-10', '2026-03-09'); t('입사 전', L.length === 0);
L = R.grants('2026-03-10', '2026-04-09'); t('한 달이 차기 전날 0', L.length === 0);
L = R.grants('2026-03-10', '2026-04-10'); t('한 달 개근 → 1일', L.length === 1 && L[0].d === '2026-04-10' && L[0].n === 1 && L[0].until === '2027-03-09', L);
L = R.grants('2026-03-10', '2027-03-09'); t('1년 되기 전날: 월 단위 11일', ms(L).length === 11 && ys(L).length === 0 && L[10].d === '2027-02-10', L.length);
L = R.grants('2026-03-10', '2027-03-10'); t('1년 되는 날 15일(월 단위 11 + 15 = 26)', sum(L) === 26 && ys(L).join() === '15' && L[L.length - 1].until === '2028-03-09', L.slice(-1));
L = R.grants('2020-01-01', '2026-06-30'); t('7년째: 15 · 15 · 16 · 16 · 17 · 17', ys(L).join() === '15,15,16,16,17,17', ys(L));
L = R.grants('2000-05-01', '2026-06-30'); t('한도 25일', Math.max(...ys(L)) === 25 && ys(L).slice(-3).join() === '25,25,25', ys(L).slice(-5));
L = R.grants('2026-01-31', '2026-03-31'); t('말일 입사: 2/28 · 3/31에 발생', L.map(g => g.d).join() === '2026-02-28,2026-03-31', L.map(g => g.d));
L = R.grants('2024-02-29', '2025-02-28'); t('2/29 입사: 다음 해 2/28이 1년', ys(L).join() === '15' && ms(L).length === 11, L.map(g => g.d).slice(-2));
L = R.grants('2026-03-10', '2026-08-10', null, { miss: ['2026-05-10'] }); t('개근하지 못한 달은 빠짐', L.length === 4 && !L.some(g => g.d === '2026-06-10'), L.map(g => g.d));
L = R.grants('2020-01-01', '2023-06-30', null, { low: [2] }); t('출근율 80% 미만인 해는 연 단위 0(월 단위는 화면에서 따로)', ys(L).join() === '15,0,16', ys(L));
/* 회계연도 기준(1월 1일 시작) */
const FY = { basis: 'fiscal' };
L = R.grants('2026-07-01', '2026-12-31', FY); t('회계연도: 입사한 해는 월 단위만', ys(L).length === 0 && ms(L).length === 5, L.length);
L = R.grants('2026-07-01', '2027-01-01', FY); t('회계연도: 다음 해 첫날 비례 부여 15 × 184 ÷ 365 = 7.56 → 올림 8', ys(L).join() === '8' && L.find(g => g.kind === 'y').pro === 1 && L.find(g => g.kind === 'y').until === '2027-12-31', L.filter(g => g.kind === 'y'));
t('비례 부여 반올림 설정', ys(R.grants('2026-07-01', '2027-01-01', { basis: 'fiscal', round: 'half' })).join() === '8' && ys(R.grants('2026-07-01', '2027-01-01', { basis: 'fiscal', round: 'floor' })).join() === '7' && ys(R.grants('2026-10-01', '2027-01-01', { basis: 'fiscal', round: 'half' })).join() === '4');   // 15 × 92 ÷ 365 = 3.78 → 4.0
L = R.grants('2026-07-01', '2027-12-31', FY); t('회계연도: 월 단위는 입사 1년까지 계속(11일)', ms(L).length === 11 && ms(L).every(g => g.until === '2027-06-30'), ms(L).length);
L = R.grants('2026-07-01', '2031-06-30', FY); t('회계연도: 8 · 15 · 16 · 16 · 17', ys(L).join() === '8,15,16,16,17', ys(L));
L = R.grants('2026-01-01', '2028-06-30', FY); t('회계연도 첫날 입사: 다음 해 첫날 15(비례 아님)', ys(L).join() === '15,15' && !L.find(g => g.kind === 'y').pro, ys(L));
L = R.grants('2026-07-01', '2028-06-30', { basis: 'fiscal', fyStart: '04-01' }); t('회계연도 4월 시작: 2027-04-01 비례(274 ÷ 365 → 12), 2028-04-01 15', L.filter(g => g.kind === 'y').map(g => g.d + ':' + g.n).join() === '2027-04-01:12,2028-04-01:15', L.filter(g => g.kind === 'y'));
/* 잔여 */
let b = R.balance('2026-03-10', '2026-09-15', [{ d: '2026-06-01', n: 2 }, { d: '2026-09-01', n: 0.5 }]); t('잔여: 6일 발생 − 2.5 사용 = 3.5', b.grant === 6 && b.used === 2.5 && b.left === 3.5 && b.over === 0, b);
b = R.balance('2026-03-10', '2027-03-15', [{ d: '2026-12-01', n: 3 }]); t('1년이 지나면 못 쓴 월 단위는 소멸, 새 15일', b.left === 15 && b.expired === 8 && b.grant === 26, b);
b = R.balance('2026-03-10', '2026-06-15', [{ d: '2026-05-01', n: 5 }]); t('발생보다 많이 쓰면 초과 사용으로 표시', b.left === 2 && b.over === 4 && b.used === 5, b);   // 5/1에는 1일만 있었음 → 4일 초과, 그 뒤 생긴 2일은 남음
b = R.balance('2024-01-01', '2026-06-30', [{ d: '2025-03-01', n: 10 }, { d: '2026-02-01', n: 4 }]); t('해마다 해당 연도 연차에서 차감', b.left === 11 && b.expired === 5 + 11, b);
/* 퇴직 정산 */
let s = R.settle('2026-07-01', '2028-08-31', FY); t('퇴직 정산: 입사일 기준 11 + 15 + 15 = 41, 회계연도 11 + 8 + 15 = 34 → 7일 더', s.join === 41 && s.fiscal === 34 && s.add === 7, s);
s = R.settle('2026-07-01', '2029-03-31', FY); t('퇴직 정산: 회계연도 쪽이 많으면 0(11 + 8 + 15 + 16 = 50 ≥ 41)', s.join === 41 && s.fiscal === 50 && s.add === 0, s);
s = R.settle('2026-07-01', '2028-08-31'); t('입사일 기준 회사는 정산 없음', s.add === 0);
t('틀린 날짜는 빈 목록', R.grants('2026-02-30', '2026-12-31').length === 0 && R.grants('x', '2026-12-31').length === 0);
console.log(`hr_rules: ${ok} ok / ${bad} FAIL`); process.exit(bad ? 1 : 0);
