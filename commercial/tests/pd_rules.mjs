// 퍼듐 계산 규칙 단위 시험(W532-06 · 08 · 09 · 10 · 11 · 12 · 13). 실행: node tests/pd_rules.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), PDR = new Function(fs.readFileSync(path.join(HERE, '../src/pd_rules.js'), 'utf8') + ';return PDR;')();
let OK = 0; const BAD = []; const ck = (c, m, x) => { if (c) OK++; else { BAD.push(m); console.log('FAIL', m, JSON.stringify(x)); } };
const H = 3600e3, TZ = 9 * H, at = (y, mo, d, h, mi = 0) => Date.UTC(y, mo - 1, d, h, mi) - TZ, M = (y, mo) => [Date.UTC(y, mo - 1, 1) - TZ, Date.UTC(y, mo, 1) - TZ];
const R = [{ k: 'tyo', nm: '도쿄', iata: 'NRT,HND', cur: 'USD', fc: 4, cc: 3, mp: [1, 0, 0], dom: 0, tz: 9, d0: '2026-01-01' }, { k: 'tyo2', nm: '도쿄', iata: 'NRT,HND', cur: 'USD', fc: 4, cc: 5, mp: [1, 0, 0], dom: 0, tz: 9, d0: '2026-11-03' }, { k: 'osa', nm: '오사카', iata: 'KIX', cur: 'JPY', fc: 500, cc: 400, mp: [0, 0, 0], dom: 0, tz: 9, d0: '2026-01-01' }];
const leg = (f, t, d1, d2, act) => Object.assign({ from: f, to: t, dep: d1, arr: d2 }, act ? { adep: d1, aarr: d2 } : {});
const run = (D, cfg, ym, x) => { const [m0, m1] = M(...ym); return PDR.calc(D, Object.assign({ cfg, rates: R, base: 'ICN', role: 'cc', rank: 'CC', m0, m1, tz: 9 }, x || {})); };
{ // W532-06: 11/30 18시 도착 → 별도 근무로 12/3 09시 출발 = 11월 체재(63시간 − 보정 1.5)
  const D = [{ id: 'a', s: at(2026, 11, 30, 14), e: at(2026, 11, 30, 19), legs: [leg('ICN', 'NRT', at(2026, 11, 30, 16), at(2026, 11, 30, 18), 1)] }, { id: 'b', s: at(2026, 12, 3, 7), e: at(2026, 12, 3, 12), legs: [leg('NRT', 'ICN', at(2026, 12, 3, 9), at(2026, 12, 3, 11), 1)] }];
  const n = run(D, { cfg: 0 }, [2026, 11]), d = run(D, {}, [2026, 12]), r = n.rows[0];
  ck(r && r.h === 61.5 && d.rows.length === 0, 'W532-06 달 경계를 넘는 63시간 체재 → 도착 달(11월) 61.5시간, 12월 0', [n.rows, d.rows]); }
{ // W532-08: NRT 20시 도착 → 다음 날 HND 07시 출발(같은 도시) / KIX 도착 → NRT 출발(다른 도시) 점검
  const D = [{ id: 'a', s: at(2026, 11, 10, 16), e: at(2026, 11, 11, 10), legs: [leg('ICN', 'NRT', at(2026, 11, 10, 18), at(2026, 11, 10, 20), 1), leg('HND', 'ICN', at(2026, 11, 11, 7), at(2026, 11, 11, 9), 1)] }];
  const r = run(D, {}, [2026, 11]).rows[0]; ck(r && r.stn === 'NRT' && r.h === 9.5 && /NRT 도착 → HND 출발/.test(r.note), 'W532-08 같은 도시 다른 공항(NRT → HND) 체재 인정', r);
  const D2 = [{ id: 'a', s: at(2026, 11, 10, 16), e: at(2026, 11, 11, 10), legs: [leg('ICN', 'KIX', at(2026, 11, 10, 18), at(2026, 11, 10, 20), 1), leg('NRT', 'ICN', at(2026, 11, 11, 7), at(2026, 11, 11, 9), 1)] }], x = run(D2, {}, [2026, 11]);
  ck(x.rows[0] && x.rows[0].amt === 0 && /공항이 다름/.test(x.rows[0].warn) && x.warn.length === 1, 'W532-08 다른 도시 공항이면 0 · 점검 경고', x.rows); }
{ // W532-09: 11/2 23:45 도착 → 보정 뒤 11/3 00:15 시작 → 11/3 요율(5)
  const D = [{ id: 'a', s: at(2026, 11, 2, 20), e: at(2026, 11, 3, 13), legs: [leg('ICN', 'NRT', at(2026, 11, 2, 21, 45), at(2026, 11, 2, 23, 45), 1), leg('NRT', 'ICN', at(2026, 11, 3, 10), at(2026, 11, 3, 12), 1)] }];
  const r = run(D, { bk: 0 }, [2026, 11]).rows[0]; ck(r && r.hr === 5 && r.amt === 43.75, 'W532-09 요율은 체재 시작일(보정 뒤) 기준 → 8.75시간 × 5 = 43.75', r); }
{ // W532-10: 기지 이탈 전체 — ICN→HND 17~21시 근무 + 다음 날 HND→ICN 06~10시 근무 = 쇼업 15시 ~ 퇴근 11시
  const D = [{ id: 'a', s: at(2026, 11, 5, 15), e: at(2026, 11, 5, 22), legs: [leg('ICN', 'HND', at(2026, 11, 5, 17), at(2026, 11, 5, 21), 1)] }, { id: 'b', s: at(2026, 11, 6, 4), e: at(2026, 11, 6, 11), legs: [leg('HND', 'ICN', at(2026, 11, 6, 6), at(2026, 11, 6, 10), 1)] }];
  const r = run(D, { basis: 'tafb', bk: 0 }, [2026, 11]).rows[0]; ck(r && r.stn === 'HND' && r.h === 20 && r.amt === 100, 'W532-10 근무가 나뉘어도 기지 출발 ~ 복귀(20시간) · 실제 공항 HND', r); }
{ // W532-11: 별도 근무 23시 도착 → 02시 출발(3시간, 최소 4시간 미달) — 퀵턴 아님 → 0 / 같은 근무 당일 왕복은 퀵턴
  const D = [{ id: 'a', s: at(2026, 11, 7, 19), e: at(2026, 11, 7, 23, 30), legs: [leg('ICN', 'NRT', at(2026, 11, 7, 21), at(2026, 11, 7, 23), 1)] }, { id: 'b', s: at(2026, 11, 8, 1), e: at(2026, 11, 8, 5), legs: [leg('NRT', 'ICN', at(2026, 11, 8, 2), at(2026, 11, 8, 4), 1)] }];
  ck(run(D, { qtI: 15 }, [2026, 11]).rows.length === 0, 'W532-11 근무가 다른 짧은 체재는 퀵턴 정액 없음', run(D, { qtI: 15 }, [2026, 11]).rows);
  const Q = [{ id: 'q', s: at(2026, 11, 9, 7), e: at(2026, 11, 9, 16), legs: [leg('ICN', 'KIX', at(2026, 11, 9, 9), at(2026, 11, 9, 11), 1), leg('KIX', 'ICN', at(2026, 11, 9, 12), at(2026, 11, 9, 14), 1)] }], q = run(Q, { qtI: 15 }, [2026, 11]).rows[0];
  ck(q && q.how === 'qt' && q.amt === 15 && q.cur === 'USD', 'W532-11 · 13 같은 근무 당일 왕복 = 퀵턴 15 USD(엔 요율 도시라도 USD)', q); }
{ // W532-12: 4.5시간 × 2.01 = 9.045 → 9.05, × 3.01 = 13.545 → 13.55
  const a = 0, b = 4.5 * H; ck(PDR.amount(PDR.cfgOf({}), 2.01, a, b, { tz: 9 }).amt === 9.05 && PDR.amount(PDR.cfgOf({}), 3.01, a, b, { tz: 9 }).amt === 13.55 && PDR.r2(1.005) === 1.01, 'W532-12 통화 최소 단위 반올림(9.05 · 13.55 · 1.01)', [PDR.amount(PDR.cfgOf({}), 2.01, a, b, { tz: 9 }).amt]); }
console.log(`\n== pd_rules: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
