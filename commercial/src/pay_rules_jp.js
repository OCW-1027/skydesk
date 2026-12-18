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
  const gradeH = rem => STD.indexOf(stdHealth(rem)) + 1;   // 3.79.0 健康保険 등급(1 ~ 50) — 月額変更 2등급 판정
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
  /* 3.93.0 乙欄(扶養控除等申告書 미제출) 月額 — 国税庁「給与所得の源泉徴収税額表(令和8年分) 月額表」 乙欄 그대로(사장님이 올린 p.1 ~ 7).
     105,000円 미만 = 3.063%, 105,000 ~ 739,999 = 표(행 하한 千円 → 세액), 740,000 = 259,200, 740,000 초과 ~ 1,710,000 미만 = 259,200 + 초과분 × 40.84%, 1,710,000 이상 = 655,400 + 초과분 × 45.945%.
     従たる給与についての扶養控除等申告書의 扶養親族等 1인마다 1,610円 공제. 율 곱셈은 1円 미만 버림 */
  const OT = [[105,3800],[107,3800],[109,3900],[111,4000],[113,4100],[115,4100],[117,4200],[119,4300],[121,4300],[123,4400],[125,4700],[127,5000],[129,5300],[131,5500],[133,5800],[135,6100],[137,6400],[139,6700],[141,7000],[143,7400],[145,7700],[147,8000],[149,8300],[151,8600],[153,8900],[155,9200],[157,9500],[159,9800],[161,10100],[163,10400],[165,10700],[167,11000],[169,11300],[171,11500],[173,11800],[175,12100],[177,12500],[179,12800],[181,13300],[183,14000],[185,14700],[187,15400],[189,16100],[191,16800],[193,17600],[195,18300],[197,19000],[199,19700],[201,20400],[203,21000],[205,21700],[207,22500],[209,23000],[211,23600],[213,24100],[215,24700],[217,25300],[219,25800],[221,26400],[224,27500],[227,28500],[230,29500],[233,30500],[236,31500],[239,32600],[242,33600],[245,34600],[248,35500],[251,36600],[254,37600],[257,38600],[260,39600],[263,40600],[266,41700],[269,42700],[272,43700],[275,44700],[278,45600],[281,46700],[284,47800],[287,48900],[290,50000],[293,51300],[296,52400],[299,53600],[302,54500],[305,55200],[308,56100],[311,56900],[314,57700],[317,58500],[320,59500],[323,60500],[326,61600],[329,62600],[332,63700],[335,64700],[338,65800],[341,66800],[344,67800],[347,68800],[350,69800],[353,70900],[356,71900],[359,72900],[362,73900],[365,74900],[368,76000],[371,76900],[374,77800],[377,78700],[380,79600],[383,80600],[386,82000],[389,83600],[392,85400],[395,87100],[398,88700],[401,90500],[404,92200],[407,93800],[410,95600],[413,97300],[416,98900],[419,100700],[422,102400],[425,104000],[428,105800],[431,107500],[434,109100],[437,110900],[440,112600],[443,114200],[446,116000],[449,117600],[452,119400],[455,121100],[458,122700],[461,124500],[464,126200],[467,127800],[470,129600],[473,131200],[476,132800],[479,134500],[482,136100],[485,137600],[488,139300],[491,140900],[494,142500],[497,144100],[500,145700],[503,147300],[506,149000],[509,150500],[512,152100],[515,153800],[518,155400],[521,156900],[524,158600],[527,160200],[530,161600],[533,163200],[536,164600],[539,166000],[542,167500],[545,169000],[548,170500],[551,171900],[554,173400],[557,174900],[560,176300],[563,177900],[566,179300],[569,180700],[572,182200],[575,183700],[578,185200],[581,186600],[584,188100],[587,189600],[590,191000],[593,192600],[596,194000],[599,195400],[602,197000],[605,198400],[608,199900],[611,201300],[614,202800],[617,204300],[620,205700],[623,207300],[626,208700],[629,210100],[632,211700],[635,213100],[638,214600],[641,215900],[644,217000],[647,218000],[650,219000],[653,220000],[656,221000],[659,222100],[662,223100],[665,224100],[668,225000],[671,226000],[674,227100],[677,228100],[680,229100],[683,230100],[686,231500],[689,233000],[692,234500],[695,236100],[698,237600],[701,239100],[704,240800],[707,242300],[710,243800],[713,245300],[716,246900],[719,248400],[722,250000],[725,251600],[728,253100],[731,254600],[734,256200],[737,257700]];
  function otsuTax(A, sub) { A = Math.floor(A || 0); if (!(A > 0)) return 0; let v;
    if (A < 105000) v = Math.floor(A * 3063 / 100000); else if (A < 740000) { const k = Math.floor(A / 1000); let lo = 0, hi = OT.length - 1; while (lo < hi) { const md = (lo + hi + 1) >> 1; if (OT[md][0] <= k) lo = md; else hi = md - 1; } v = OT[lo][1]; }
    else if (A === 740000) v = 259200; else if (A < 1710000) v = 259200 + Math.floor((A - 740000) * 4084 / 10000); else v = 655400 + Math.floor((A - 1710000) * 45945 / 100000);
    return Math.max(0, v - 1610 * Math.max(0, Math.floor(sub || 0))); }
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
    for (const x of inp.extra || []) { const n0 = items.length; add(x.k === 'oth' ? 'oth' : 'extra', x.nm, x.amt, x.nontax); if (x.sk && items.length > n0) items[n0].sk = x.sk; }   /* W540-27 */
    const gross = items.reduce((s, x) => s + x.amt, 0);
    let commuteN = 0, freeN = 0; for (const x of items) { if (x.nontax === 'commute') commuteN += x.amt; else if (x.nontax === true || x.nontax === 'all') freeN += x.amt; }
    const nontax = Math.min(commuteN, cfg.nontax.commute) + freeN, taxable = gross - nontax;
    { let left = cfg.nontax.commute; for (const x of items) if (x.nontax === 'commute') { x.ntAmt = Math.max(0, Math.min(x.amt, left)); left -= x.ntAmt; } }   // W527-14: 통근수당 중 비과세 · 한도 넘는 과세 금액
    const std = emp.stdRem || stdHealth(fixed), stdH = stdHealth(std), stdP = stdPension(std, ym), hr = cfg.health != null ? cfg.health : R.health;
    const hi = half(stdH * (hr + (emp.kaigo ? R.care : 0))), child = half(stdH * R.child), np = half(stdP * R.pension), ei = emp.ei === false ? 0 : r50(gross * R.ei);
    const ins = { hi, care: emp.kaigo ? 1 : 0, child, np, ei, sum: hi + child + np + ei, std: { h: stdH, p: stdP }, rate: { hi: hr, care: emp.kaigo ? R.care : 0, child: R.child, np: R.pension, ei: R.ei },
      er: { hi: Math.round(stdH * (hr + (emp.kaigo ? R.care : 0))) - hi, child: Math.round(stdH * R.child) - child, np: Math.round(stdP * R.pension) - np, ei: emp.ei === false ? 0 : Math.round(gross * R.eiEr) } };
    const A = taxable - ins.sum, it = emp.otsu ? otsuTax(A, emp.otsuSub || 0) : incomeTax(A, emp.deps || 0, !!emp.spouse, y), lit = emp.jumin || 0;   // 3.93.0 乙欄
    const other = (inp.ded || []).reduce((s, x) => s + (x.amt || 0), 0), dedSum = ins.sum + it + lit + other;
    return { cur: 'JPY', items, gross, nontax, taxable, ins, it, lit, other, dedSum, net: gross - dedSum, hourly: Math.round(hourly) };
  }
  /* 3.74.0 賞与 — 근거: 国税庁「賞与に対する源泉徴収税額の算出率の表(令和8年分)」(平成24年財務省告示第115号別表第三, 令和7年4月30日告示第122号改正) · 健康保険法 第45条(標準賞与額 1,000円未満 버림 · 年度 累計 573万円) · 厚生年金保険法 第24条の4(1か月 150万円) · 雇用保険(賞与 총액 × 요율).
     표: 甲欄 扶養親族等 0 ~ 7人以上마다 「前月の社会保険料等控除後の給与等の金額」(千円) 행의 하한, 乙欄은 5단계. 세액 = (賞与 − 社会保険料) × 率, 1円 미만 버림.
     前月 給与가 없거나 · 社会保険料 이하이거나 · 賞与(社保 뺀 금액)가 前月(社保 뺀 금액)의 10배를 넘으면 표 대신 月額表 방식(備考4): (賞与/6(計算期間이 6개월을 넘으면 12) + 前月) 月額 세액 − 前月 月額 세액, × 6(또는 12). 月額 세액은 電算機計算の特例로 계산(月額表와 몇 엔 차이 날 수 있음 — 年末調整에서 정산). */
  const BR = [0, 2.042, 4.084, 6.126, 8.168, 10.210, 12.252, 14.294, 16.336, 18.378, 20.420, 22.462, 24.504, 26.546, 28.588, 30.630, 32.672, 35.735, 38.798, 41.861, 45.945];
  const BK = [[0, 82, 94, 260, 309, 342, 372, 402, 433, 520, 605, 684, 715, 752, 795, 854, 922, 1318, 1521, 2621, 3495], [0, 107, 250, 289, 346, 373, 401, 430, 463, 520, 621, 705, 739, 778, 821, 882, 952, 1342, 1526, 2645, 3527], [0, 143, 276, 321, 377, 400, 426, 457, 492, 525, 636, 728, 764, 804, 848, 910, 983, 1367, 1526, 2669, 3559], [0, 181, 300, 354, 405, 424, 452, 484, 517, 550, 651, 751, 788, 830, 876, 938, 1013, 1391, 1538, 2693, 3590],
    [0, 218, 300, 387, 431, 452, 477, 509, 540, 577, 666, 774, 813, 856, 903, 966, 1044, 1416, 1555, 2716, 3622], [0, 251, 304, 412, 457, 479, 503, 531, 564, 604, 681, 798, 838, 881, 930, 994, 1074, 1440, 1555, 2740, 3654], [0, 284, 343, 438, 483, 505, 527, 553, 589, 630, 697, 821, 862, 907, 957, 1022, 1104, 1464, 1555, 2764, 3685], [0, 317, 383, 463, 508, 529, 552, 578, 614, 657, 708, 845, 887, 933, 985, 1051, 1135, 1489, 1583, 2788, 3717]];
  const BO = [[0, 10.210], [224, 20.420], [295, 30.630], [527, 38.798], [1118, 45.945]];
  const bonusRate = (prevA, n, otsu) => { const k = prevA / 1000; if (otsu) { let r = BO[0][1]; for (const [lo, v] of BO) if (k >= lo) r = v; return r; } const L = BK[Math.min(7, Math.max(0, n | 0))]; let i = 0; for (let j = 0; j < L.length; j++) if (k >= L[j]) i = j; return BR[i]; };
  const HI_CAP = 5730000, NP_CAP = 1500000;
  /* inp = { bon(賞与 금액), extra, ded } · ctx = { prevA(前月 社保 뺀 給与 — 없으면 null), prevYm, hiCum(같은 年度 앞 賞与의 標準賞与額 累計), npCum(같은 달 앞 賞与의 標準賞与額), months(計算期間 6 · 12) } */
  function bonus(emp, inp, cfg0, ym, ctx) {
    const cfg = cfg0 || DEFAULT, R = rates(ym), y = +(String(ym || '').slice(0, 4)) || 2026, items = []; inp = inp || {}; emp = emp || {}; ctx = ctx || {};
    const add = (k, nm, amt, nontax) => { amt = Math.round(amt); if (amt) items.push({ k, nm, amt, nontax: nontax || '' }); };
    add('bon', '賞与', inp.bon || 0); for (const x of inp.extra || []) add('extra', x.nm, x.amt, x.nontax);
    const gross = items.reduce((s, x) => s + x.amt, 0), nontax = items.filter(x => x.nontax === true || x.nontax === 'all').reduce((s, x) => s + x.amt, 0), taxable = gross - nontax;
    const std = Math.max(0, Math.floor(taxable / 1000) * 1000), stdH = Math.min(std, Math.max(0, HI_CAP - (ctx.hiCum || 0))), stdP = Math.min(std, Math.max(0, NP_CAP - (ctx.npCum || 0))), hr = cfg.health != null ? cfg.health : R.health;
    const hi = half(stdH * (hr + (emp.kaigo ? R.care : 0))), child = half(stdH * R.child), np = half(stdP * R.pension), ei = emp.ei === false ? 0 : r50(taxable * R.ei);
    const ins = { hi, care: emp.kaigo ? 1 : 0, child, np, ei, sum: hi + child + np + ei, std: { raw: std, h: stdH, p: stdP }, rate: { hi: hr, care: emp.kaigo ? R.care : 0, child: R.child, np: R.pension, ei: R.ei },
      er: { hi: Math.round(stdH * (hr + (emp.kaigo ? R.care : 0))) - hi, child: Math.round(stdH * R.child) - child, np: Math.round(stdP * R.pension) - np, ei: emp.ei === false ? 0 : Math.round(taxable * R.eiEr) } };
    const B = Math.max(0, taxable - ins.sum), n = (emp.deps || 0) + (emp.spouse ? 1 : 0), pa = ctx.prevA, m = ctx.months === 12 ? 12 : 6; let it = 0, how;
    if (!(pa > 0) || B > pa * 10) { const d = emp.deps || 0, sp = !!emp.spouse, tx = A => emp.otsu ? otsuTax(A, emp.otsuSub || 0) : incomeTax(A, d, sp, y);   /* W540-07: 예외(월액표 방식)도 乙欄이면 乙欄 세액 */
      it = pa > 0 ? Math.max(0, (tx(pa + B / m) - tx(pa)) * m) : tx(B / m) * m; how = { k: 'month', m, why: pa > 0 ? 'x10' : 'none', otsu: emp.otsu ? 1 : 0 }; }
    else { const r = bonusRate(pa, n, !!emp.otsu), ri = Math.round(r * 1000); it = Math.floor(B * ri / 100000); how = { k: 'rate', rate: r, n: emp.otsu ? -1 : Math.min(7, n) }; }   /* W537-04: 율을 정수(1/1000 %)로 곱해 소수 오차 없이 1円 미만 버림 */
    const other = (inp.ded || []).reduce((s, x) => s + (x.amt || 0), 0), dedSum = ins.sum + it + other;
    return { cur: 'JPY', items, gross, nontax, taxable, ins, it, lit: 0, other, dedSum, net: gross - dedSum, bon: Object.assign({ prevA: pa > 0 ? pa : 0, prevYm: ctx.prevYm || '', hiCum: ctx.hiCum || 0, npCum: ctx.npCum || 0 }, how) };
  }
  /* 3.75.0 年末調整(令和8年分) — 근거: 国税庁「令和8年分 年末調整のしかた」.
     給与所得控除後の金額: p.3 · p.47 ~ 54 표(741,000円 미만 0 · 2,191,000円 미만 −740,000 · 219万1千 ~ 220万 특례 · 220万 ~ 660万은 4,000円 단위 × 70%−80,000 / × 80%−440,000 · 660万 ~ 850万 × 90%−1,100,000(1円 미만 버림) · 850万 ~ 2,000万 −1,950,000).
     所得金額調整控除 p.19 · 37 · 基礎控除 p.56 · 配偶者(特別)控除 p.55 · 特定親族特別控除 p.56 · 扶養控除等 p.56 · 生命保険料控除 p.24(23歳未満 扶養 특례 p.4) · 地震保険料控除 p.26 · 速算表 p.55 · 年調年税額 = 年調所得税額 × 102.1%(100円 미만 버림) p.39 */
  function kyuyoAfter(x) { x = Math.floor(x || 0); if (x < 741000) return 0; if (x < 2191000) return x - 740000; if (x < 2193000) return 1451000; if (x < 2196000) return 1453000; if (x < 2200000) return 1456000;
    if (x < 6600000) { const A = Math.floor(x / 4000) * 4000; return x < 3600000 ? Math.round(A * 0.7 - 80000) : Math.round(A * 0.8 - 440000); } if (x < 8500000) return Math.floor(x * 9 / 10) - 1100000;   /* W537-05와 같은 이유로 정수 계산 */ return x - 1950000; }
  const basicY = t => t <= 4890000 ? 1040000 : t <= 6550000 ? 670000 : t <= 23500000 ? 620000 : t <= 24000000 ? 480000 : t <= 24500000 ? 320000 : t <= 25000000 ? 160000 : 0;
  const SPX = [[620000, [380000, 260000, 130000]], [950000, [380000, 260000, 130000]], [1000000, [360000, 240000, 120000]], [1050000, [310000, 210000, 110000]], [1100000, [260000, 180000, 90000]], [1150000, [210000, 140000, 70000]], [1200000, [160000, 110000, 60000]], [1250000, [110000, 80000, 40000]], [1300000, [60000, 40000, 20000]], [1330000, [30000, 20000, 10000]]];
  function spouseD(own, sp, old) { if (own > 10000000 || sp == null || sp > 1330000) return 0; const c = own <= 9000000 ? 0 : own <= 9500000 ? 1 : 2; if (sp <= 620000) return (old ? [480000, 320000, 160000] : [380000, 260000, 130000])[c]; for (const [hi, v] of SPX) if (sp <= hi) return v[c]; return 0; }
  const TOKX = [[850000, 630000], [900000, 610000], [950000, 510000], [1000000, 410000], [1050000, 310000], [1100000, 210000], [1150000, 110000], [1200000, 60000], [1230000, 30000]];
  const tokD = v => { if (!(v > 620000) || v > 1230000) return 0; for (const [hi, d] of TOKX) if (v <= hi) return d; return 0; };
  const cu = Math.ceil, f1 = p => p <= 20000 ? p : p <= 40000 ? cu(p / 2 + 10000) : p <= 80000 ? cu(p / 4 + 20000) : 40000, f2 = p => p <= 30000 ? p : p <= 60000 ? cu(p / 2 + 15000) : p <= 120000 ? cu(p / 4 + 30000) : 60000, f3 = p => p <= 25000 ? p : p <= 50000 ? cu(p / 2 + 12500) : p <= 100000 ? cu(p / 4 + 25000) : 50000;
  function lifeD(n, o, care, pn, po, u23) { const pick = (a, b, has1, has2, cap) => !has1 && !has2 ? 0 : !has2 ? a : !has1 ? b : Math.max(b, Math.min(a + b, cap));
    const g = pick(u23 ? f2(n) : f1(n), f3(o), n > 0, o > 0, u23 ? 60000 : 40000), c = care > 0 ? f1(care) : 0, p = pick(f1(pn), f3(po), pn > 0, po > 0, 40000); return { g, c, p, sum: Math.min(120000, g + c + p) }; }
  const quakeD = (q, ol) => { const b = !(ol > 0) ? 0 : ol <= 10000 ? ol : ol <= 20000 ? cu(ol / 2 + 5000) : 15000; return Math.min(50000, (q || 0) + b); };
  const RATE = [[1950000, 5, 0], [3300000, 10, 97500], [6950000, 20, 427500], [9000000, 23, 636000], [18000000, 33, 1536000], [18050000, 40, 2796000]];   // 세율은 정수 %
  const N0 = v => Math.max(0, Math.floor(+v || 0));
  /* yr = { gross(年調 대상 給与 — 비과세 뺀), wh(徴収税額 합계), si(給与에서 뗀 社会保険料等) } · c = 申告(nencho 칸 설명은 화면) */
  function nencho(yr, c) { c = c || {}; const P = c.prev || {}, gross = N0(yr.gross) + N0(P.gross), wh = N0(yr.wh) + N0(P.wh), siPay = N0(yr.si) + N0(P.si);
    if (gross > 20000000) return { ng: 'over', gross, wh, siPay };   /* W538-08: 미정산이어도 실제 보험료는 남김 */
    const D = c.dep || {}, S = c.shog || {}, M = c.self || {}, I = c.ins || {}, tokuShog = M.shog === 2 || N0(S.toku) + N0(S.dou) > 0, u23 = !!c.u23;
    const k1 = kyuyoAfter(gross), adj = gross > 8500000 && (u23 || tokuShog) ? Math.min(150000, cu((Math.min(gross, 10000000) - 8500000) * 0.1)) : 0, k2 = Math.max(0, k1 - adj), total = k2 + N0(c.other);
    const L = lifeD(N0(I.lifeN), N0(I.lifeO), N0(I.care), N0(I.penN), N0(I.penO), u23), d = { si: siPay, siSelf: N0(I.si), shokibo: N0(I.sho), life: L.sum, quake: quakeD(N0(I.quake), N0(I.oldLong)),
      spouse: c.sp ? spouseD(total, N0(c.spInc), !!c.spOld) : 0, tok: (Array.isArray(c.tok) ? c.tok : []).reduce((a, v) => a + tokD(N0(v)), 0),
      fuyo: N0(D.ippan) * 380000 + N0(D.toku) * 630000 + N0(D.dou) * 580000 + N0(D.rojin) * 480000 + (N0(S.ippan) + (M.shog === 1 ? 1 : 0)) * 270000 + (N0(S.toku) + (M.shog === 2 ? 1 : 0)) * 400000 + N0(S.dou) * 750000 + (M.kafu === 'kafu' ? 270000 : M.kafu === 'hitori' ? 350000 : 0) + (M.kinro ? 270000 : 0),
      basic: basicY(total) }, dsum = Object.values(d).reduce((a, v) => a + v, 0), taxable = Math.max(0, Math.floor((k2 - dsum) / 1000) * 1000);
    if (taxable > 18050000) return { ng: 'tax', gross, wh, siPay, k1, adj, k2, total, d, dsum, taxable };
    const r = RATE.find(x => taxable <= x[0]), calc = Math.max(0, taxable * r[1] / 100 - r[2]), loan = N0(c.loan), tax = Math.max(0, calc - loan), year = Math.floor(tax * 1021 / 100000) * 100;   /* W537-05: 102.1%를 정수로(1,500,000 → 1,531,500) */
    return { gross, wh, siPay, k1, adj, k2, total, life: L, d, dsum, taxable, calc, loan, tax, year, diff: wh - year }; }   // diff > 0 = 過納(還付) · < 0 = 不足(徴収)
  return { DEFAULT, config, rates, stdHealth, gradeH, stdPension, incomeTax, otsuTax, calc, kyuyo, basicD, bonus, bonusRate, nencho, kyuyoAfter, spouseD, lifeD, quakeD };
})();
if (typeof globalThis !== 'undefined') globalThis.PAYJ = PAYJ;
