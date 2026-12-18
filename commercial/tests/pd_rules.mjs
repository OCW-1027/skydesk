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
{ // 3.71.0 W532-11 남음: 같은 근무라도 자정을 넘긴 왕복 · 기지로 안 돌아오는 편도 연결(ICN→HND→KIX)은 퀵턴 아님
  const D = [{ id: 'a', s: at(2026, 11, 9, 20), e: at(2026, 11, 10, 4), legs: [leg('ICN', 'NRT', at(2026, 11, 9, 21), at(2026, 11, 9, 23, 30), 1), leg('NRT', 'ICN', at(2026, 11, 10, 0, 30), at(2026, 11, 10, 3), 1)] }];
  const D2 = [{ id: 'b', s: at(2026, 11, 12, 6), e: at(2026, 11, 12, 15), legs: [leg('ICN', 'HND', at(2026, 11, 12, 8), at(2026, 11, 12, 10), 1), leg('HND', 'KIX', at(2026, 11, 12, 11), at(2026, 11, 12, 12), 1)] }];
  const D3 = [{ id: 'c', s: at(2026, 11, 14, 6), e: at(2026, 11, 14, 15), legs: [leg('ICN', 'NRT', at(2026, 11, 14, 8), at(2026, 11, 14, 10), 1), leg('NRT', 'ICN', at(2026, 11, 14, 11), at(2026, 11, 14, 13), 1)] }];
  const a = run(D, { qtI: 15 }, [2026, 11]), b = run(D2, { qtI: 15 }, [2026, 11]), c = run(D3, { qtI: 15 }, [2026, 11]);
  ck(!a.rows.some(r => r.how === 'qt') && !b.rows.some(r => r.how === 'qt') && c.rows.length === 1 && c.rows[0].how === 'qt' && c.rows[0].amt === 15, 'W532-11 퀵턴은 기지 → 공항 → 기지 · 현지 같은 날만(자정 넘김 · 편도 연결 제외)', [a.rows, b.rows, c.rows]); }
{ // 3.71.0 W533-03: 한 근무(07~20시) 안에 ICN–HND 왕복 후 ICN–KIX 왕복 → 두 왕복이 근무 시간을 나눠 가짐(중복 산입 없음)
  const D = [{ id: 'a', s: at(2026, 11, 16, 7), e: at(2026, 11, 16, 20), legs: [leg('ICN', 'HND', at(2026, 11, 16, 8), at(2026, 11, 16, 10), 1), leg('HND', 'ICN', at(2026, 11, 16, 11), at(2026, 11, 16, 13), 1), leg('ICN', 'KIX', at(2026, 11, 16, 14), at(2026, 11, 16, 16), 1), leg('KIX', 'ICN', at(2026, 11, 16, 17), at(2026, 11, 16, 19), 1)] }];
  const r = run(D, { basis: 'tafb', bk: 0, minH: 0 }, [2026, 11]), h = r.rows.reduce((s, x) => s + x.h, 0);
  ck(r.rows.length === 2 && h === 12 && r.rows[0].h === 6 && r.rows[1].h === 6, 'W533-03 한 근무 두 왕복: 07시 쇼업 ~ 13시 · 14시 ~ 20시 퇴근(합 12시간, 13시간 두 번 아님)', r.rows.map(x => [x.stn, x.h, x.amt])); }
{ // 3.71.0 W533-04: 엔화 4.5시간 × 101엔 두 건 → 건마다 455엔, 합계 910엔(표시와 같음)
  const R2 = [{ k: 'osa', nm: '오사카', iata: 'KIX', cur: 'JPY', fc: 101, cc: 101, mp: [0, 0, 0], dom: 0, tz: 9, d0: '2026-01-01' }];
  const mk = (d) => ({ id: 'k' + d, s: at(2026, 11, d, 6), e: at(2026, 11, d, 23), legs: [leg('ICN', 'KIX', at(2026, 11, d, 8), at(2026, 11, d, 10), 1), leg('KIX', 'ICN', at(2026, 11, d, 16), at(2026, 11, d, 18), 1)] });
  const [m0, m1] = M(2026, 11), r = PDR.calc([mk(18), mk(20)], { cfg: { bk: 0 }, rates: R2, base: 'ICN', role: 'cc', rank: 'CC', m0, m1, tz: 9 });
  ck(r.rows.length === 2 && r.rows.every(x => x.amt === 455) && r.tot.JPY === 910, 'W533-04 엔화 건별 반올림 455 · 합계 910', [r.rows.map(x => [x.h, x.amt]), r.tot]); }
{ // 3.71.2 W534-04: 4.5시간 × 100.11엔 → 450.495엔을 한 번만 반올림(450엔씩 900엔, 451 · 902 아님)
  const R2 = [{ k: 'osa', nm: '오사카', iata: 'KIX', cur: 'JPY', fc: 100.11, cc: 100.11, mp: [0, 0, 0], dom: 0, tz: 9, d0: '2026-01-01' }];
  const mk = (d) => ({ id: 'k' + d, s: at(2026, 11, d, 6), e: at(2026, 11, d, 23), legs: [leg('ICN', 'KIX', at(2026, 11, d, 8), at(2026, 11, d, 10), 1), leg('KIX', 'ICN', at(2026, 11, d, 16), at(2026, 11, d, 18), 1)] });
  const [m0, m1] = M(2026, 11), r = PDR.calc([mk(18), mk(20)], { cfg: { bk: 0 }, rates: R2, base: 'ICN', role: 'cc', rank: 'CC', m0, m1, tz: 9 });
  ck(r.rows.every(x => x.amt === 450) && r.tot.JPY === 900, 'W534-04 엔화 소수 단가 한 번만 반올림 450 · 합계 900', [r.rows.map(x => x.amt), r.tot]); }
{ // 3.94.0 기타 승무 수당 건수 · 한국 / 일본 단가
  const D = [{ id: 'a', kind: 'flt', s: at(2026, 11, 3, 5), e: at(2026, 11, 3, 14), legs: [leg('ICN', 'NRT', at(2026, 11, 3, 6), at(2026, 11, 3, 8, 30)), leg('NRT', 'ICN', at(2026, 11, 3, 10), at(2026, 11, 3, 12, 30), 1)] },
    { id: 'b', kind: 'flt', s: at(2026, 11, 5, 20), e: at(2026, 11, 6, 2), legs: [leg('ICN', 'CJU', at(2026, 11, 5, 21), at(2026, 11, 5, 22, 10)), leg('CJU', 'ICN', at(2026, 11, 5, 23), at(2026, 11, 6, 0, 10))] },
    { id: 'c', kind: 'asb', s: at(2026, 11, 7, 6), e: at(2026, 11, 7, 14), legs: [] }, { id: 'd', kind: 'hsb', s: at(2026, 11, 8, 6), e: at(2026, 11, 8, 18), legs: [] },
    { id: 'e', kind: 'trn', s: at(2026, 11, 10, 9), e: at(2026, 11, 10, 18), legs: [] }, { id: 'f', kind: 'dh', s: at(2026, 11, 12, 9), e: at(2026, 11, 12, 12), legs: [Object.assign(leg('ICN', 'NRT', at(2026, 11, 12, 10), at(2026, 11, 12, 12)), { dh: 1 })] },
    { id: 'g', kind: 'asb', s: at(2026, 12, 1, 6), e: at(2026, 12, 1, 14), legs: [] }];
  const R3 = R.concat([{ k: 'cju', nm: '제주', iata: 'CJU', cur: 'KRW', fc: 3000, cc: 2000, dom: 1, tz: 9, d0: '2026-01-01' }]), [m0, m1] = M(2026, 11), r = PDR.calc(D, { cfg: { oth: { on: 1 } }, rates: R3, base: 'ICN', role: 'fc', rank: 'CAP', m0, m1, tz: 9 }), o = r.oth;
  ck(o && o.asb === 1 && o.hsb === 1 && o.dh === 1 && o.trn === 1 && o.erl === 1 && o.ngt === 2 && o.ngtJ === 2 && o.nmK === 300 && o.nmJ === 240 && o.bI === 5 * H && o.bT === 7 * H + 20 * 6e4 && o.r === 'fc', '3.94.0 건수: 대기 · 편승 · 교육 · 조기(쇼업 05시) · 야간 편 · 야간 분(한국 05–06 + 22–02 · 일본 22–02) · 국제선 블록 · 다음 달 대기 빼기', o);
  const C = PDR.cfgOf({ oth: { on: 1 } }).oth, K = PDR.othPay(o, C, 'KR'), J = PDR.othPay(o, C, 'JP'), Z = PDR.othPay(o, PDR.cfgOf({}).oth, 'KR'), N = PDR.othPay(o, Object.assign({}, C, { law: 0, abr: 'off' }), 'KR'), F = PDR.othPay(o, Object.assign({}, C, { abr: 'full' }), 'KR');
  const kv = X => Object.fromEntries(X.items.map(x => [x.k, x.amt]));
  ck(JSON.stringify(kv(K)) === JSON.stringify({ asb: 30000, hsb: 15000, dh: 20000, ngt: 40000, erl: 10000, trn: 30000 }) && K.cur === 'KRW' && K.nightMin === 300 && K.abrR === 0.6818 && kv(J).asb === 3000 && J.cur === 'JPY' && J.nightMin === 240 && J.abrR === 0 && !Z.items.length && Z.nightMin === 300 && N.nightMin === 0 && N.abrR === 0 && F.abrR === 1,
    '3.94.0 단가: 한국 원 · 일본 엔(운항) · 끄면 항목 없이 야간 · 국외근로만 · 법정 야간 끄기 · 비과세 끄기 · 전액', [kv(K), K, J, Z, N, F]); }
{ // W540-01 · 03 · 04 · 20 전용 시험
  const cal = (D, base, ym) => { const [m0, m1] = M(...ym); return PDR.calc(D, { cfg: { oth: { on: 1 } }, rates: R, base, role: 'cc', rank: 'CC', m0, m1, tz: 9 }).oth || {}; };
  const a = cal([{ id: 'j', kind: 'flt', s: at(2026, 11, 3, 8), e: at(2026, 11, 3, 13), legs: [leg('CJU', 'KWJ', at(2026, 11, 3, 9), at(2026, 11, 3, 10)), leg('KWJ', 'CJU', at(2026, 11, 3, 11), at(2026, 11, 3, 12))] }], 'CJU', [2026, 11]);
  const b = cal([{ id: 'n1', kind: 'flt', s: at(2026, 11, 3, 8), e: at(2026, 11, 3, 12), legs: [leg('ICN', 'NRT', at(2026, 11, 3, 9), at(2026, 11, 3, 11))] }, { id: 'n2', kind: 'flt', s: at(2026, 11, 4, 8), e: at(2026, 11, 4, 16), legs: [leg('NRT', 'ICN', at(2026, 11, 4, 9), at(2026, 11, 4, 11)), leg('ICN', 'NRT', at(2026, 11, 4, 13), at(2026, 11, 4, 15))] }, { id: 'n3', kind: 'flt', s: at(2026, 11, 5, 8), e: at(2026, 11, 5, 12), legs: [leg('NRT', 'ICN', at(2026, 11, 5, 9), at(2026, 11, 5, 11))] }], 'ICN', [2026, 11]);
  ck(!a.bI && b.bI === 8 * H && b.bT === 8 * H, 'W540-01 제주 기지 제주 – 광주 – 제주(요율 없음)는 국내선(bI 0) · 인천 기지 인천 – 나리타 왕복 이어 붙이기는 모두 국제선', [a, b]);
  const t2 = cal([{ id: 't1', kind: 'trn', s: at(2026, 11, 10, 8), e: at(2026, 11, 10, 10), legs: [] }, { id: 't2', kind: 'trn', s: at(2026, 11, 10, 15), e: at(2026, 11, 10, 17), legs: [] }, { id: 't3', kind: 'trn', s: at(2026, 11, 11, 9), e: at(2026, 11, 11, 12), legs: [] }], 'ICN', [2026, 11]);
  ck(t2.trn === 2, 'W540-04 같은 날 교육 2회 = 1일(다른 날 포함 2일)', t2);
  const L = { id: 'l', kind: 'flt', s: at(2026, 11, 30, 23, 50), e: at(2026, 12, 1, 6), as: at(2026, 12, 1, 0, 10), ae: at(2026, 12, 1, 6), legs: [leg('ICN', 'NRT', at(2026, 12, 1, 1), at(2026, 12, 1, 3)), leg('NRT', 'ICN', at(2026, 12, 1, 4), at(2026, 12, 1, 5, 30))] }, nv = cal([L], 'ICN', [2026, 11]), dc = cal([L], 'ICN', [2026, 12]);
  ck(!nv.nmK && !nv.bI && dc.nmK > 0 && dc.bI === 3.5 * H, 'W540-20 계획 출근 11/30 23:50 · 실제 12/1 00:10 → 12월 귀속(11월 0)', [nv, dc]);
  const C = PDR.cfgOf({ oth: { on: 1 } }).oth, X = PDR.othPay({ asb: 1, trn: 1, erl: 1, dh: 1, dhI: 1, ngt: 1, ngtI: 0, bI: H, bT: 2 * H, r: 'cc' }, C, 'KR'), dhU = X.items.find(i => i.k === 'dh').unit;
  ck(X.abrAdd === dhU && X.abrR === 0.5, 'W540-03 국외 직접 귀속은 국외 편승 몫만(대기 · 교육 · 조기 · 국내 야간 비행 제외)', X); }
console.log(`\n== pd_rules: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OK}`, BAD); if (BAD.length) process.exit(1);
