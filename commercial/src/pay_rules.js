// 급여 계산 규칙(한국 기준) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 근거: 근로소득세 = 「소득세법 시행령」 [별표 2] 근로소득 간이세액표(2026. 2. 27. 개정, 2026. 3. 1. 이후 원천징수분)의 계산 방식을 식으로 옮김 — 표의 금액과 맞는지 시험으로 대조.
//       4대 보험 = 2026년 요율(국민연금 9.5% · 건강보험 7.19% · 장기요양 건강보험료의 13.14% · 고용보험 실업급여 1.8%), 국민연금 기준소득월액 41만 ~ 659만 원(2026. 7. ~ 2027. 6.).
//       2027년 값은 rates(2027) — 국민연금 10%(법정), 건강보험 7.19%(동결), 장기요양 13.90%(위원회 의결), 고용보험은 인상안이 확정되지 않아 2026년 값 유지.
//       가산수당 = 근로기준법 제56조(연장 · 야간 50%, 휴일 8시간 이내 50% · 초과 100%).
// 요율 · 한도 · 수당 규칙은 모두 설정값. 실제 지급 전 세무 · 노무 담당 확인이 필요한 계산 도구이며 신고 · 납부를 대신하지 않음.
const PAYR = (() => {
  const ABROAD_MAX = 1000000;   /* W540-02 소득세법 시행령 제16조 — 국외 등을 항행하는 항공기 승무원 월 100만원(선박 · 해외 건설현장의 500만원 한도는 해당 없음) */
  const fl10 = x => Math.floor((x + 1e-6) / 10) * 10, MAN = 10000;
  const INS = {
    2026: { np: { rate: 0.0475, lo: 410000, hi: 6590000 }, hi: { rate: 0.03595 }, ltc: { ofHi: 0.1314 }, ei: { rate: 0.009, er: 0.0115 }, note: '2026년 요율' },
    2027: { np: { rate: 0.05, lo: 410000, hi: 6590000 }, hi: { rate: 0.03595 }, ltc: { ofHi: 0.139 }, ei: { rate: 0.009, er: 0.0115 }, note: '2027년: 국민연금 · 건강보험 확정, 장기요양 의결(시행령 개정 확인), 고용보험 인상안 미확정 · 국민연금 상하한은 2027. 7.에 변경됨' }
  };
  const DEFAULT = {
    basis: '소득세법 시행령 별표 2(2026. 2. 27. 개정) · 2026년 4대 보험 요율 · 근로기준법 제56조',
    ins: INS[2026],
    tax: {   // 간이세액표 계산 방식
      step: [[1500000, 5000], [3000000, 10000], [10000000, 20000]],   // 월급여 구간 폭(미만, 폭): 구간의 가운데 값으로 계산. 1,000만 원은 그 금액 그대로
      pen: { rate: 0.045, lo: 290000, hi: 4490000 },                    // 표에 반영된 연금보험료 공제(실제 납부액과 다름 — 표를 만들 때의 기준)
      per: 1500000,                                                     // 기본공제(1명당)
      credit: { cut: 500000, r1: 0.55, r2: 0.30 },                      // 근로소득세액공제(표 기준): 산출세액 50만 원 이하 55%, 초과분 30%
      kids: { one: 20830, two: 45830, more: 33330 },                    // 8세 이상 20세 이하 자녀 공제(월)
      over: [[14000000, 0, 0.98 * 0.35, 25000, 10000000], [28000000, 1397000, 0.98 * 0.38, 0, 14000000], [30000000, 6610600, 0.98 * 0.40, 0, 28000000], [45000000, 7394600, 0.40, 0, 30000000], [87000000, 13394600, 0.42, 0, 45000000], [Infinity, 31034600, 0.45, 0, 87000000]],   // 1,000만 원 초과: [이하, 더하는 금액, 초과분 비율, 추가, 기준 금액]
      min: 1000,                                                        // 표의 세액이 이 금액 미만이면 0
      local: 0.1                                                        // 지방소득세 = 소득세의 10%
    },
    wage: { monthH: 209, ot: 1.5, night: 0.5, hol: 1.5, holOver: 2.0 },   // 통상시급 = 통상임금 ÷ 209. 연장 150% · 야간 가산 50% · 휴일 150%(8시간 초과분 200%)
    nontax: { meal: 200000, car: 200000, care: 200000, abroad: 1000000 },   // 월 비과세 한도: 식대 · 자가운전보조 · 보육수당 · 국외근로(항공기 승무원의 국외 항행분은 세무 확인 뒤 적용)
    flight: { rate: 0, guar: 0 }                                          // 비행수당: 시간당 금액 × max(승무시간, 보장 시간). 직급별 금액은 사람 자료에서 덮어씀
  };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b === undefined ? a : b; const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});
  const rates = y => INS[y] || INS[2026];

  /* 근로소득공제 · 기본세율(종합소득세율) */
  const earnDed = A => A <= 500 * MAN ? A * 0.7 : A <= 1500 * MAN ? 350 * MAN + (A - 500 * MAN) * 0.4 : A <= 4500 * MAN ? 750 * MAN + (A - 1500 * MAN) * 0.15 : A <= 10000 * MAN ? 1200 * MAN + (A - 4500 * MAN) * 0.05 : Math.min(2000 * MAN, 1475 * MAN + (A - 10000 * MAN) * 0.02);
  const BR = [[1400, 0.06, 0], [5000, 0.15, 84], [8800, 0.24, 624], [15000, 0.35, 1536], [30000, 0.38, 3706], [50000, 0.40, 9406], [100000, 0.42, 17406], [Infinity, 0.45, 38406]];
  const baseTax = b => { if (b <= 0) return 0; let lo = 0; for (const [hi, r, acc] of BR) { if (b <= hi * MAN) return acc * MAN + (b - lo) * r; lo = hi * MAN; } return 0; };
  /* 간이세액표의 「특별소득공제 및 특별세액공제 중 일부」 */
  const specDed = (A, fam) => { const f = fam >= 3 ? 2 : fam - 1, base = [310, 360, 500][f] * MAN, add = fam >= 3 ? Math.max(0, A - 4000 * MAN) * 0.04 : 0;
    if (A <= 3000 * MAN) return base + A * [0.04, 0.04, 0.07][f] + add;
    if (A <= 4500 * MAN) return base + A * [0.04, 0.04, 0.07][f] - (A - 3000 * MAN) * 0.05 + add;
    if (A <= 7000 * MAN) return base + A * [0.015, 0.02, 0.05][f] + add;
    return base + A * [0.005, 0.01, 0.03][f] + add; };
  /* 근로소득세액공제 한도(표에 반영된 기준 — 표의 금액과 대조해 확인): 총급여 5,500만 원 이하 66만, 7,000만 원 이하 66만 − 초과분의 1/2(최소 63만), 그 위 63만 − 초과분의 1/2(최소 50만) */
  const creditCap = A => A <= 5500 * MAN ? 66 * MAN : A <= 7000 * MAN ? Math.max(63 * MAN, 66 * MAN - (A - 5500 * MAN) * 0.5) : Math.max(50 * MAN, 63 * MAN - (A - 7000 * MAN) * 0.5);
  /* 표의 한 칸: 월급여 m(구간 가운데 값) · 공제대상가족 수 fam(1 ~ 11) */
  function cell(m, fam, T) {
    const A = m * 12, pen = Math.min(Math.max(m, T.pen.lo), T.pen.hi) * T.pen.rate * 12, b = A - earnDed(A) - fam * T.per - pen - specDed(A, fam), t = baseTax(b);
    const cr = Math.min(t <= T.credit.cut ? t * T.credit.r1 : T.credit.cut * T.credit.r1 + (t - T.credit.cut) * T.credit.r2, creditCap(A));
    const v = Math.max(0, fl10((t - cr) / 12)); return v < T.min ? 0 : v;   // 1,000원 미만은 표에서 0
  }
  /* 월 소득세(간이세액): pay = 월급여(비과세 · 학자금 제외), fam = 공제대상가족 수(본인 포함), kids = 그중 8 ~ 20세 자녀 수, pct = 80 · 100 · 120 */
  function incomeTax(pay, fam, kids, pct, cfg) {
    const T = (cfg || DEFAULT).tax; fam = Math.max(1, fam | 0); kids = Math.max(0, kids | 0); let tax;
    const famTax = m => { if (fam <= 11) return cell(m, fam, T); const t11 = cell(m, 11, T), t10 = cell(m, 10, T); return Math.max(0, t11 - (t10 - t11) * (fam - 11)); };
    if (pay > 10000000) { const row = T.over.find(r => pay <= r[0]); tax = fl10(famTax(10000000) + row[1] + (pay - row[4]) * row[2] + row[3]); }
    else if (pay === 10000000) tax = famTax(pay);
    else { let lo = 0, w = 5000; for (const [lt, ww] of T.step) if (pay < lt) { w = ww; break; } lo = Math.floor(pay / w) * w; tax = famTax(lo + w / 2); }
    if (kids) tax = Math.max(0, tax - (kids === 1 ? T.kids.one : T.kids.two + (kids - 2) * T.kids.more));
    return fl10(tax * (pct === 80 ? 0.8 : pct === 120 ? 1.2 : 1));
  }
  /* 4대 보험(근로자 · 회사): base = 보수월액(과세 급여). npBase · hiBase = 공단 고지 기준이 따로 있으면 그 값 */
  function insurance(base, I, o) {
    o = o || {}; const npB = Math.floor(Math.min(Math.max(o.npBase == null ? base : o.npBase, I.np.lo), I.np.hi) / 1000) * 1000, hiB = o.hiBase == null ? base : o.hiBase, eiB = o.eiBase == null ? base : o.eiBase;
    const np = o.np === false ? 0 : fl10(npB * I.np.rate), hi = o.hi === false ? 0 : fl10(hiB * I.hi.rate), ltc = o.hi === false ? 0 : fl10(hiB * I.hi.rate * I.ltc.ofHi), ei = o.ei === false ? 0 : fl10(eiB * I.ei.rate);
    return { np, hi, ltc, ei, sum: np + hi + ltc + ei, er: { np, hi, ltc, ei: o.ei === false ? 0 : fl10(eiB * I.ei.er) } };
  }
  /* 한 사람의 한 달 급여.
     emp = { base: 기본급, allow: [{ k, nm, amt, ord: 통상임금에 넣는지, nontax: 'meal' | 'car' | 'care' | 'abroad' | true(전액 비과세) | 없음 }], fam, kids, pct, fltRate, fltGuar, npBase, hiBase, np, hi, ei }
     inp = { otH, nightH, holH, holOverH, fltH, extra: [{ nm, amt, nontax }], ded: [{ nm, amt }], days: 그달 재직 일수, monthDays: 그달 일수, abrR: 국외 항행 비율(0 ~ 1) }
     → { items, gross, nontax, taxable, ins, it, lit, dedSum, net, hourly } */
  function calc(emp, inp, cfg0) {
    const cfg = cfg0 || DEFAULT, W = cfg.wage, N = cfg.nontax, items = []; inp = inp || {};
    const ratio = inp.days != null && inp.monthDays ? Math.min(1, inp.days / inp.monthDays) : 1, won = x => Math.round(x);   // 중도 입 · 퇴사: 날짜 비례
    const add = (k, nm, amt, nontax) => { amt = won(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('base', '기본급', (emp.base || 0) * ratio);
    let ord = emp.base || 0; for (const a of emp.allow || []) { add(a.k || 'allow', a.nm, a.amt * ratio, a.nontax); if (a.ord) ord += a.amt; }
    const hourly = ord / W.monthH;
    add('ot', '연장근로수당', hourly * W.ot * (inp.otH || 0)); add('night', '야간근로수당', hourly * W.night * (inp.nightH || 0));
    add('hol', '휴일근로수당', hourly * (W.hol * (inp.holH || 0) + W.holOver * (inp.holOverH || 0)));
    const fr = emp.fltRate == null ? cfg.flight.rate : emp.fltRate, fg = emp.fltGuar == null ? cfg.flight.guar : emp.fltGuar;
    if (fr && (inp.fltH != null || fg)) add('flt', '비행수당', fr * Math.max(inp.fltH || 0, fg * ratio));
    for (const x of inp.extra || []) { const n0 = items.length; add(x.k === 'oth' ? 'oth' : 'extra', x.nm, x.amt, x.nontax); if (x.sk && items.length > n0) items[n0].sk = x.sk; }   /* W540-27 기타 승무수당 원래 키(asb · dh …) 보존 — 이름이 바뀌어도 수당별 통계 */
    const gross = items.reduce((s, i) => s + i.amt, 0), by = {}; let nontax = 0;
    for (const i of items) if (i.nontax === true) nontax += i.amt; else if (i.nontax) by[i.nontax] = (by[i.nontax] || 0) + i.amt;
    if (inp.abrR > 0 || inp.abrAdd > 0) { const b0 = items.filter(i => !i.nontax && i.k !== 'oth').reduce((s, i) => s + i.amt, 0); by.abroad = (by.abroad || 0) + Math.round(b0 * Math.min(1, inp.abrR || 0)) + Math.round(inp.abrAdd || 0); }   // 3.94.0 · W540-03 공통 급여 × 국제선 블록 비율 + 국외 구간에 직접 귀속되는 승무수당(국내 근무 수당 k='oth'는 제외)
    for (const k of Object.keys(by)) nontax += Math.min(by[k], N[k] == null ? 0 : k === 'abroad' ? Math.min(N[k], ABROAD_MAX) : N[k]);   // W540-02 국외근로 비과세는 법정 한도(월 100만원)를 넘게 설정해도 100만원까지   // 한도를 넘는 부분은 과세
    const taxable = gross - nontax, ins = insurance(taxable, cfg.ins, emp), it = incomeTax(taxable, emp.fam || 1, emp.kids || 0, emp.pct || 100, cfg), lit = fl10(it * cfg.tax.local);
    const other = (inp.ded || []).reduce((s, d) => s + won(d.amt), 0), dedSum = ins.sum + it + lit + other;
    return { items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, hourly: Math.round(hourly) };
  }
  /* 3.80.0 상여(소득세법 제136조 제1항): 지급대상기간 월수 n · 그 기간 상여 외 급여의 월평균 → 간이세액(상여 ÷ n + 월평균) × n − 그 기간 급여에서 이미 원천징수한 소득세(음수면 0).
     ctx = { n, from, to, sal: 기간 상여 외 과세 급여 합계, cnt: 급여가 있는 달 수, wh: 기간 급여 원천징수 소득세 합계 }. 4대 보험은 고용보험만 상여에서 뗌(국민연금 · 건강보험은 기준소득월액 · 보수월액 — 보수 총액 정산) */
  function bonus(emp, inp, cfg0, ctx) {
    const cfg = cfg0 || DEFAULT, items = []; inp = inp || {}; emp = emp || {}; ctx = ctx || {};
    const add = (k, nm, amt, nontax) => { amt = Math.round(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('bon', '상여금', inp.bon || 0); for (const x of inp.extra || []) add('extra', x.nm, x.amt, x.nontax);
    const gross = items.reduce((s, x) => s + x.amt, 0), nontax = items.filter(x => x.nontax === true || x.nontax === 'all').reduce((s, x) => s + x.amt, 0), taxable = gross - nontax;
    const n = Math.max(1, Math.min(12, ctx.n | 0 || 1)), cnt = ctx.cnt || 0, avg = cnt ? Math.floor((ctx.sal || 0) / cnt) : 0, base = Math.floor(taxable / n) + avg, t1 = taxable ? incomeTax(base, emp.fam || 1, emp.kids || 0, emp.pct || 100, cfg) : 0;
    const it = Math.max(0, fl10(t1 * n - (ctx.wh || 0))), lit = fl10(it * cfg.tax.local), ins = insurance(taxable, cfg.ins, { np: false, hi: false, ei: emp.ei });
    const other = (inp.ded || []).reduce((s, d) => s + Math.round(d.amt), 0), dedSum = ins.sum + it + lit + other;
    return { cur: 'KRW', items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, bonK: { n, from: ctx.from || '', to: ctx.to || '', cnt, sal: ctx.sal || 0, avg, wh: ctx.wh || 0, base, t1 } };
  }
  return { DEFAULT, config, rates, incomeTax, insurance, calc, bonus, _cell: (m, f) => cell(m, f, DEFAULT.tax) };
})();
if (typeof globalThis !== 'undefined') globalThis.PAYR = PAYR;
