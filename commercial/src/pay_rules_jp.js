// 일본 급여 계산(給与 · 源泉所得税 · 社会保険 · 雇用保険) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 근거(2026-12 확인):
//   源泉所得税 = 国税庁「月額表の甲欄を適用する給与等に対する税額の電算機計算の特例」令和8年分 · 令和9年分(財務省告示) 第1 ~ 4表.
//     (A)=社会保険料等控除後の給与等の金額, (B)=(A)−給与所得控除−配偶者控除等−扶養控除等(31,667円×人数)−基礎控除 → 第4表, 10円未満四捨五入.
//     特例 결과는 税額表와 조금 다를 수 있음 — 차이는 年末調整에서 정산(国税庁 안내).
//   健康保険 = 協会けんぽ 都道府県単位保険料率(令和8年3月分 ~, 東京 9.85%), 介護保険(40 ~ 64세) 1.62%, 子ども・子育て支援金 0.23%(令和8年4月分 ~). 노사 반씩.
//   厚生年金 = 18.3%(노사 반씩, 厚生年金保険法 第81条 · 第82条). 標準報酬月額 1 ~ 32等級 88,000 ~ 650,000円(2027年9月分부터 상한 680,000円 — 年金制度改正法).
//   健康保険 標準報酬月額 1 ~ 50等級 58,000 ~ 1,390,000円.
//   雇用保険(労働者負担, 一般の事業) = 令和8年度 5/1,000(令和7年度 5.5/1,000), 사업주 8.5/1,000.
//   급여에서 떼는 근로자 몫의 1엔 미만: 50전 이하 버림 · 50전 초과 올림(労働局 안내 — 특약이 있으면 그에 따름).
//   割増賃金 = 労働基準法 第37条 · 割増賃金令: 時間外 25%(월 60시간 초과분 50%), 深夜(22 ~ 5시) 25%, 法定休日 35%.
//   通勤手当 비과세 한도(교통기관) 월 150,000円. 住民税는 시구정촌 特別徴収 통지 금액(사람별 입력).
// 요율 · 한도는 모두 설정값. 실제 지급 전 社労士 · 税理士 확인이 필요한 계산 도구이며 신고 · 납부를 대신하지 않음.
const PAYJ = (() => {
  const STD = [58000, 68000, 78000, 88000, 98000, 104000, 110000, 118000, 126000, 134000, 142000, 150000, 160000, 170000, 180000, 190000, 200000, 220000, 240000, 260000, 280000, 300000, 320000, 340000, 360000, 380000, 410000, 440000, 470000, 500000, 530000, 560000, 590000, 620000, 650000, 680000, 710000, 750000, 790000, 830000, 880000, 930000, 980000, 1030000, 1090000, 1150000, 1210000, 1270000, 1330000, 1390000];
  const UP = [63000, 73000, 83000, 93000, 101000, 107000, 114000, 122000, 130000, 138000, 146000, 155000, 165000, 175000, 185000, 195000, 210000, 230000, 250000, 270000, 290000, 310000, 330000, 350000, 370000, 395000, 425000, 455000, 485000, 515000, 545000, 575000, 605000, 635000, 665000, 695000, 730000, 770000, 810000, 855000, 905000, 955000, 1005000, 1055000, 1115000, 1175000, 1235000, 1295000, 1355000, Infinity];   // 報酬月額 이 금액 「미만」이면 같은 칸의 標準報酬月額
  const stdHealth = rem => { for (let i = 0; i < UP.length; i++) if (rem < UP[i]) return STD[i]; return STD[STD.length - 1]; };
  const penCap = ym => (ym || '') >= '2027-09' ? 680000 : 650000;   // 2028-09 710,000 · 2029-09 750,000은 확정 고시 뒤 추가
  const stdPension = (rem, ym) => Math.min(Math.max(stdHealth(rem), 88000), penCap(ym));
  // 기간별 요율(그달에 맞는 마지막 줄). 健康保険은 회사 설정(都道府県 · 健保組合)이 있으면 그 값
  const RATES = [
    { from: '2025-03', health: 0.0991, care: 0.0159, child: 0, ei: 0.0055, eiEr: 0.009, pension: 0.183 },   // 令和7年度(東京 9.91% · 介護 1.59% · 雇用保険 5.5/1,000)
    { from: '2026-03', health: 0.0985, care: 0.0162, child: 0, ei: 0.0055, eiEr: 0.009, pension: 0.183 },
    { from: '2026-04', health: 0.0985, care: 0.0162, child: 0.0023, ei: 0.005, eiEr: 0.0085, pension: 0.183 }];
  const rates = ym => { let r = RATES[0]; for (const x of RATES) if ((ym || '9999') >= x.from) r = x; return r; };
  // 電算機計算の特例 — 연도별(第1表 아래 칸 · 第3表 기초공제가 다름)
  const WH = {
    2026: { k1: [[158333, 54167]], basic: 48334 },
    2027: { k1: [[169444, 57500]], basic: 51667 }};
  const whOf = y => WH[y] || (y < 2026 ? WH[2026] : WH[2027]);
  const kyuyo = (A, y) => { const W = whOf(y); if (A <= W.k1[0][0]) return W.k1[0][1]; if (A < 300000) return Math.ceil(A * 0.3 + 6667); if (A < 550000) return Math.ceil(A * 0.2 + 36667); if (A <= 708330) return Math.ceil(A * 0.1 + 91667); return 162500; };
  const basicD = (A, y) => A <= 2120833 ? whOf(y).basic : A <= 2162499 ? 40000 : A <= 2204166 ? 26667 : A <= 2245833 ? 13334 : 0;
  const T4 = [[162500, 0.05105, 0], [275000, 0.1021, 8296], [579166, 0.2042, 36374], [750000, 0.23483, 54113], [1500000, 0.33693, 130688], [3333333, 0.4084, 237893], [Infinity, 0.45945, 408061]];
  function incomeTax(A, deps, spouse, y) {   // 甲欄 · 월급. A = 社会保険料等控除後の給与等の金額
    if (!(A > 0)) return 0; const B = A - kyuyo(A, y) - (spouse ? 31667 : 0) - 31667 * (deps || 0) - basicD(A, y); if (B <= 0) return 0;
    const [, r, c] = T4.find(t => B <= t[0]); const v = B * r - c; return v > 0 ? Math.round(v / 10) * 10 : 0; }
  const half = x => { const h = x / 2, f = Math.floor(h); return h - f <= 0.5 + 1e-9 ? f : f + 1; };   // 근로자 몫: 50전 이하 버림 · 넘으면 올림
  const r50 = x => { const f = Math.floor(x); return x - f <= 0.5 + 1e-9 ? f : f + 1; };
  const DEFAULT = {
    basis: '国税庁 電算機計算の特例(令和8 · 9年分) · 協会けんぽ 令和8年度 · 厚生年金 18.3% · 雇用保険 令和8年度 · 労働基準法 第37条',
    health: null,                 // null = 협회켄포 東京(기간별 표). 다른 都道府県 · 健保組合이면 회사 설정(예: 0.0973)
    wage: { monthH: 160, ot: 1.25, ot60: 1.5, night: 0.25, hol: 1.35 },   // 月平均所定労働時間(회사 취업규칙) · 割増率
    nontax: { commute: 150000 }   // 通勤手当(교통기관) 비과세 한도
  };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b == null ? a : b;   /* W527-05: null은 기본값 유지 */ const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});
  /* emp = { cty:'JP', base, allow:[{ nm, amt, ord, nontax:'commute' | true }], commute, stdRem(標準報酬月額 — 없으면 고정 급여로 계산), kaigo(40 ~ 64세), deps(源泉控除対象親族 수), spouse(源泉控除対象配偶者), jumin(住民税 월액), ei:false, fltRate, fltGuar }
     inp = { otH, nightH, holH, fltH, extra, ded, days, monthDays } · ym = 'YYYY-MM' */
  function calc(emp, inp, cfg0, ym) {
    const cfg = cfg0 || DEFAULT, W = cfg.wage, R = rates(ym), y = +(String(ym || '').slice(0, 4)) || 2026, items = []; inp = inp || {}; emp = emp || {};
    const ratio = inp.days != null && inp.monthDays ? Math.min(1, inp.days / inp.monthDays) : 1, yen = x => Math.round(x);
    const add = (k, nm, amt, nontax) => { amt = yen(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('base', '基本給', (emp.base || 0) * ratio); let ord = emp.base || 0, fixed = emp.base || 0;
    for (const a of emp.allow || []) { add(a.k || 'allow', a.nm, a.amt * ratio, a.nontax); if (a.ord) ord += a.amt; fixed += a.amt; }
    if (emp.commute) { add('commute', '通勤手当', emp.commute, 'commute'); fixed += emp.commute; }
    const hourly = ord / (W.monthH || 160), otH = inp.otH || 0;
    add('ot', '時間外手当', hourly * (W.ot * Math.min(otH, 60) + W.ot60 * Math.max(0, otH - 60)));
    add('night', '深夜手当', hourly * W.night * (inp.nightH || 0)); add('hol', '休日手当', hourly * W.hol * (inp.holH || 0));
    if (emp.fltRate) add('flt', '乗務手当', emp.fltRate * Math.max(inp.fltH || 0, emp.fltGuar || 0));
    for (const x of inp.extra || []) add('extra', x.nm, x.amt, x.nontax);
    const gross = items.reduce((s, x) => s + x.amt, 0);
    let commuteN = 0, freeN = 0; for (const x of items) { if (x.nontax === 'commute') commuteN += x.amt; else if (x.nontax === true || x.nontax === 'all') freeN += x.amt; }
    const nontax = Math.min(commuteN, cfg.nontax.commute) + freeN, taxable = gross - nontax;
    { let left = cfg.nontax.commute; for (const x of items) if (x.nontax === 'commute') { x.ntAmt = Math.max(0, Math.min(x.amt, left)); left -= x.ntAmt; } }   // W527-14: 통근수당 중 비과세 · 한도 넘는 과세 금액
    const std = emp.stdRem || stdHealth(fixed), stdH = stdHealth(std), stdP = stdPension(std, ym), hr = cfg.health != null ? cfg.health : R.health;
    const hi = half(stdH * (hr + (emp.kaigo ? R.care : 0))), child = half(stdH * R.child), np = half(stdP * R.pension), ei = emp.ei === false ? 0 : r50(gross * R.ei);
    const ins = { hi, care: emp.kaigo ? 1 : 0, child, np, ei, sum: hi + child + np + ei, std: { h: stdH, p: stdP }, rate: { hi: hr, care: emp.kaigo ? R.care : 0, child: R.child, np: R.pension, ei: R.ei },
      er: { hi: Math.round(stdH * (hr + (emp.kaigo ? R.care : 0))) - hi, child: Math.round(stdH * R.child) - child, np: Math.round(stdP * R.pension) - np, ei: emp.ei === false ? 0 : Math.round(gross * R.eiEr) } };
    const A = taxable - ins.sum, it = incomeTax(A, emp.deps || 0, !!emp.spouse, y), lit = emp.jumin || 0;
    const other = (inp.ded || []).reduce((s, x) => s + (x.amt || 0), 0), dedSum = ins.sum + it + lit + other;
    return { cur: 'JPY', items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, hourly: Math.round(hourly) };
  }
  return { DEFAULT, config, rates, stdHealth, stdPension, incomeTax, calc, kyuyo, basicD };
})();
if (typeof globalThis !== 'undefined') globalThis.PAYJ = PAYJ;
