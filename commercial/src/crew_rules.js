// 승무원 스케줄 규정 점검(운항 · 객실) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 기본 한도의 근거: 「항공안전법 시행규칙」 [별표 18] 운항승무원의 승무시간등 기준(제127조제1항 관련, 2019. 9. 23. 개정),
//   [별표 19] 객실승무원의 비행근무시간 및 휴식시간기준(제128조제2항 관련, 2019. 9. 23. 개정), 제128조제1항(객실승무원 연간 승무시간 1,200시간).
//   「고정익항공기를 위한 운항기술기준」 8.4.9.3(비행근무 직전 최소 10시간 휴식 · 지역 사이 지상 이동과 편승 이동은 휴식으로 보지 않음). 국토교통부고시 제2026-650호(2026. 11. 18.) 본문으로 확인 — 별표 8.4.9.3은 미확인.
// 2027-01-02 대조: 시행규칙 제1642호(2026. 11. 20.)까지 별표 18 · 19와 제127조 · 제128조는 2019. 9. 23. 개정 내용 그대로. 도입 전에 회사 운항규정과 다시 대조할 것.
// 회사 설정은 DEFAULT를 덮어쓰며, 법정 기준보다 완화한 값은 loose()가 찾아 서버가 저장을 거절함.
// 시각은 UTC 밀리초, 한도는 「시간」 단위 숫자.
const CREWR = (() => {
  const H = 3600e3, D = 24 * H, EPS = 1e-9;
  const DEFAULT = {
    basis: '항공안전법 시행규칙 별표 18 · 별표 19(2019. 9. 23. 개정) · 제128조제1항 · 운항기술기준 8.4.9.3',
    work: ['flt', 'dh', 'gnd', 'trn', 'asb'],   // 근무로 세는 종류: 비행 · 편승 이동 · 지상 근무 · 교육/훈련 · 공항 대기. (자택 대기 hsb · 휴무 off · 휴가 lv 는 세지 않음)
    fc: {
      // 별표 18 제1호: 연속 24시간 동안 [최대 승무시간, 최대 비행근무시간]. 편성 = C 기장 수 · F 기장 외 조종사 수 · E 항공기관사 수
      day: { C1: [8, 13], C1F1: [8, 13], C1F1E1: [12, 15], C1F2: [12, 16], C2F1: [13, 16.5], C2F2: [16, 20], C2F2E2: [16, 20] },
      // 제1호 비고: 연속 24시간 동안 12시간을 넘겨 승무하면 휴식시설이 있어야 하고, 등급에 따라 최대 비행근무시간 단축(1등급 0 · 2등급 1시간 · 3등급 2시간)
      restFac: { over: 12, cut: { 1: 0, 2: 1, 3: 2 } },
      // 제1호 비고: 시차 4시간 초과 지역에서 36시간 이상 연속 휴식을 못 했거나 72시간 이상 체류하지 못한 경우 최대 비행근무시간 30분 단축.
      //   mode 'either' = 둘 중 하나라도 못 채우면 단축(조문 문장 그대로 — 기본), 'both' = 둘 다 못 채웠을 때만 단축
      tz: { diff: 4, rest: 36, stay: 72, cut: 0.5, mode: 'either' },
      // 제2호: 연속 28일 · 365일 최대 승무시간. two = 기장 1명 또는 기장 1명 + 기장 외 조종사 1명, aug = 그 밖의 편성. 섞이면 그 기간에 가장 많이 적용된 편성 기준
      cum: { d28: { two: 100, aug: 120 }, d365: 1000 },
      // 제3호: 연속 7일 · 28일 최대 근무시간
      duty: { d7: 60, d28: 190 },
      // 제4호: [비행근무시간 미만, 최소 휴식시간]. 마지막 줄은 그 위(19시간 이상) 전부
      rest: [[8, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17], [16, 18], [17, 20], [18, 22], [19, 24], [Infinity, 26]],
      // 제4호 비고: 연속되는 7일마다 연속 30시간 이상 휴식 — 비행근무를 시작할 때 앞선 7일(168시간) 안에 있어야 하는 것으로 점검
      weekly: { days: 7, rest: 30 },
      pre: 10                           // 운항기술기준 8.4.9.3: 비행근무 직전 연속 휴식(교육 · 지상 근무 · 편승 이동 뒤에도 적용)
    },
    cc: {
      // 별표 19: 최소 객실승무원 수에 추가된 인원(extra)별 비행근무시간 한도 · 그 뒤 휴식시간
      fdp: [{ extra: 0, fdp: 14, rest: 10 }, { extra: 1, fdp: 16, rest: 14 }, { extra: 2, fdp: 18, rest: 14 }, { extra: 3, fdp: 20, rest: 14 }],
      weekly: { days: 7, rest: 24 },   // 별표 19 비고: 연속되는 7일마다 연속 24시간 이상 휴식
      pre: 10,                          // 운항기술기준 8.4.9.3: 비행근무 직전 연속 휴식
      year: 1200,                      // 제128조제1항: 연간 승무시간(달력 연도로 점검)
      month: null, q3: null,           // 월간 · 3개월간 승무시간은 회사 운항규정으로 정함 — 값을 넣으면 점검
      duty: null                       // 회사 규정으로 근무시간 한도를 두면 { d7, d28 }
    },
    yearTz: 9,                  // 달력 연 · 월을 가르는 기준(UTC+9)
    quals: { fc: [], cc: [] }   // 배정에 필요한 자격 · 교육 키(예: ['lic', 'med', 'type', 'crm']). 'type'은 그 근무의 기종(acType) 한정 자격 'type:기종'으로 변경해 점검
  };

  const r2 = x => Math.round(x * 100) / 100, hrs = ms => ms / H;
  const fmt = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b === undefined ? a : b; const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEFAULT, over || {});

  /* 승무시간: 임무로 탄 구간만(편승 dh 구간 제외). 비행근무시간: 근무 시작 보고 ~ 마지막 비행 종료(fdpE가 없으면 마지막 구간 도착) */
  const ftLegs = d => d.kind === 'flt' ? (d.legs || []).filter(l => !l.dh && l.arr > l.dep) : [];
  const ftOf = d => ftLegs(d).reduce((s, l) => s + (l.arr - l.dep), 0);
  const fdpEnd = d => d.fdpE || Math.max(d.s, ...(d.legs || []).map(l => l.arr));
  const fdpOf = d => d.kind === 'flt' ? Math.max(0, fdpEnd(d) - d.s) : 0;
  /* 법정 기준(DEFAULT)보다 완화된 항목의 이름 목록. 한도는 크거나 없으면, 휴식은 짧거나 없으면 완화 */
  function loose(over) {
    const c = config(over), B = DEFAULT, out = [], num = x => typeof x === 'number' && Number.isFinite(x), up = (k, v, b) => { if (!num(v) || v > b + EPS) out.push(k); }, dn = (k, v, b) => { if (!num(v) || v < b - EPS) out.push(k); };
    for (const k of Object.keys(c.fc.day)) { const b = B.fc.day[k], v = c.fc.day[k]; if (!b) { out.push('fc.day.' + k); continue; } up('fc.day.' + k, v && v[0], b[0]); up('fc.day.' + k, v && v[1], b[1]); }
    up('fc.restFac.over', c.fc.restFac.over, B.fc.restFac.over); for (const k of Object.keys(c.fc.restFac.cut)) dn('fc.restFac.cut.' + k, c.fc.restFac.cut[k], k in B.fc.restFac.cut ? B.fc.restFac.cut[k] : Infinity);
    up('fc.tz.diff', c.fc.tz.diff, B.fc.tz.diff); dn('fc.tz.rest', c.fc.tz.rest, B.fc.tz.rest); dn('fc.tz.stay', c.fc.tz.stay, B.fc.tz.stay); dn('fc.tz.cut', c.fc.tz.cut, B.fc.tz.cut); if (c.fc.tz.mode !== 'either') out.push('fc.tz.mode');
    up('fc.cum.d28.two', c.fc.cum.d28.two, B.fc.cum.d28.two); up('fc.cum.d28.aug', c.fc.cum.d28.aug, B.fc.cum.d28.aug); up('fc.cum.d365', c.fc.cum.d365, B.fc.cum.d365); up('fc.duty.d7', c.fc.duty.d7, B.fc.duty.d7); up('fc.duty.d28', c.fc.duty.d28, B.fc.duty.d28);
    /* 두 표는 구간마다 값이 일정하므로 모든 경계값에서만 비교하면 빠짐이 없음 */
    if ([0].concat(c.fc.rest.map(x => x[0]), B.fc.rest.map(x => x[0])).filter(Number.isFinite).some(h => !(restNeed(c.fc.rest, h) >= restNeed(B.fc.rest, h) - EPS))) out.push('fc.rest');
    for (const r of ['fc', 'cc']) { up(r + '.weekly.days', c[r].weekly && c[r].weekly.days, B[r].weekly.days); dn(r + '.weekly.rest', c[r].weekly && c[r].weekly.rest, B[r].weekly.rest); dn(r + '.pre', c[r].pre, B[r].pre); }
    for (let x = 0; x <= 3; x++) { const a = ccRow(c.cc, { ccExtra: x }), b = ccRow(B.cc, { ccExtra: x }); up('cc.fdp.' + x, a && a.fdp, b.fdp); dn('cc.fdp.' + x, a && a.rest, b.rest); }
    up('cc.year', c.cc.year, B.cc.year); return [...new Set(out)];
  }
  const restNeed = (tbl, fdpH) => { for (const [lt, r] of tbl) if (fdpH < lt) return r; return tbl[tbl.length - 1][1]; };
  const compCat = c => c === 'C1' || c === 'C1F1' ? 0 : 1;
  const ccRow = (R, d) => { const mx = R.fdp[R.fdp.length - 1].extra, ex = Math.max(0, Math.min(d.ccExtra | 0, mx)); return R.fdp.find(x => x.extra === ex) || R.fdp[0]; };

  /* 길이 W인 창을 굴리며 구간 I=[{a,b,d,c}]의 합을 봄. 창 안 합의 최대는 창이 어떤 구간의 시작에서 열리거나 어떤 구간의 끝에서 닫힐 때 나오므로 그 창들만 계산.
     각 창을 「그 창에 걸린 가장 늦은 근무」의 것으로 보고 cb(근무, 분류 0 합, 분류 1 합, 창 시작, 창 끝) 호출 — 늦게 넣은 근무가 한도를 넘기면 그 근무에 알림이 붙음 */
  function roll(I, W, cb) {
    if (!I.length) return; const S = I.slice().sort((p, q) => p.a - q.a); let maxLen = 0; for (const i of S) maxLen = Math.max(maxLen, i.b - i.a);
    const lowA = y => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m].a < y) lo = m + 1; else hi = m; } return lo; };   // a >= y 인 첫 자리
    const one = (x, y) => { let s0 = 0, s1 = 0, last = null; for (let k = lowA(y) - 1; k >= 0; k--) { const i = S[k]; if (i.a < x - maxLen) break; const o = Math.min(i.b, y) - Math.max(i.a, x); if (o > 0) { if (i.c) s1 += o; else s0 += o; if (!last) last = i; } } if (last) cb(last.d, s0, s1, x, y); };
    for (const i of S) { one(i.a, i.a + W); one(i.b - W, i.b); }
  }
  const sumIn = (I, x, y) => I.reduce((s, i) => s + Math.max(0, Math.min(i.b, y) - Math.max(i.a, x)), 0);

  /* 한 사람의 근무 목록 점검.
     person = { id, role: 'fc' | 'cc', base: 'ICN', quals: [{ k, exp }] }
     duties = [{ id, kind, s, e, legs: [{ dep, arr, from, to, dh }], comp, restCls, ccExtra, fdpE, acType }]   kind: flt · dh · gnd · trn · asb · hsb · off · lv
     opt = { from, to: 이 범위에 시작하는 근무에만 알림(누적 계산은 목록 전체로), tz: { 공항: UTC와의 시차(시간) }, known: 자료가 있는 가장 이른 시각, asOf: 요약 기준 시각 }
     → { findings: [{ code, sev: 'v' 위반 | 'w' 확인 필요, duty, val, lim, msg }], stat } */
  function checkPerson(person, duties, cfg0, opt0) {
    const cfg = cfg0 || DEFAULT, opt = opt0 || {}, role = person.role === 'cc' ? 'cc' : 'fc', R = cfg[role], F = [], seen = new Set();
    const L = (duties || []).filter(d => d && d.e > d.s).slice().sort((p, q) => p.s - q.s || p.e - q.e), work = L.filter(d => cfg.work.includes(d.kind)), flt = work.filter(d => d.kind === 'flt');
    const inRange = d => (opt.from == null || d.s >= opt.from) && (opt.to == null || d.s < opt.to);
    const add = (code, sev, d, val, lim, msg) => { const k = code + '|' + (d ? d.id : ''); if (seen.has(k) || (d && !inRange(d))) return; seen.add(k); F.push({ code, sev, duty: d ? d.id : '', val: val == null ? null : r2(val), lim: lim == null ? null : r2(lim), msg }); };
    /* 공항 대기에서 호출된 비행: 대기가 끝난 뒤 직전 휴식(pre) 없이 이어지면 대기 시작 시각부터 비행근무시간으로 셈(별표 18 제1호 비고 2 — 비행이 포함된 근무의 시작을 보고한 때부터) */
    const preMs = (R.pre || 0) * H, S0 = new Map(); for (const d of flt) for (const w of work) if (w.kind === 'asb' && w.e <= d.s && d.s - w.e < Math.max(preMs, 1) && !work.some(x => x !== w && x !== d && x.s >= w.e && x.s < d.s)) S0.set(d, w.s);
    const fS = d => S0.has(d) ? S0.get(d) : d.s, fH = d => hrs(Math.max(0, fdpEnd(d) - fS(d)));
    const ftI = [], fdpI = [], dutyI = work.map(d => ({ a: d.s, b: d.e, d, c: 0 }));
    for (const d of flt) { for (const l of ftLegs(d)) ftI.push({ a: l.dep, b: l.arr, d, c: compCat(d.comp) }); const e = fdpEnd(d), s = fS(d); if (e > s) fdpI.push({ a: s, b: e, d, c: 0 }); }
    const known = opt.known == null ? (L.length ? L[0].s : 0) : opt.known;
    /* 창별 최대를 근무마다 모음: best(I, W, 한도 함수) → Map(근무 → { sum, lim }) — 한도를 가장 많이 넘긴 창 */
    const best = (I, W, limOf) => { const M = new Map(); roll(I, W, (d, s0, s1) => { const sum = hrs(s0 + s1), lim = limOf(d, s0, s1), o = M.get(d); if (lim == null) return; if (!o || sum - lim > o.sum - o.lim) M.set(d, { sum, lim }); }); return M; };
    const over = (M, d) => { const o = M.get(d); return o && o.sum > o.lim + EPS ? o : null; };

    /* 같은 사람의 근무가 겹침 */
    let far = -Infinity; for (const d of work) { if (d.s < far) add('OVERLAP', 'v', d, null, null, '이전 근무와 시간이 겹칩니다.'); far = Math.max(far, d.e); }
    /* 근무 사이의 휴식 구간 */
    const gaps = []; { let t = known; for (const d of work) { if (d.s > t) gaps.push({ a: t, b: d.s }); t = Math.max(t, d.e); } gaps.push({ a: t, b: Infinity }); }
    const nextWork = d => { let nx = null; for (const w of work) if (w !== d && w.s >= d.s && w.e > d.e && (!nx || w.s < nx.s)) nx = w; return nx; };

    if (role === 'fc') {
      const ft24 = new Map(); roll(ftI, D, (d, s0, s1) => { const v = hrs(s0 + s1); if (v > (ft24.get(d) || 0)) ft24.set(d, v); });
      const fdp24 = new Map(); roll(fdpI, D, (d, s0) => { const v = hrs(s0); if (v > (fdp24.get(d) || 0)) fdp24.set(d, v); });
      const ft28 = best(ftI, 28 * D, (d, s0, s1) => s0 >= s1 ? R.cum.d28.two : R.cum.d28.aug), ft365 = best(ftI, 365 * D, () => R.cum.d365);
      for (const d of flt) {
        const lim0 = R.day[d.comp]; if (!lim0) { add('FC_COMP', 'w', d, null, null, `운항승무원 편성(${d.comp || '없음'})을 알 수 없어 일일 한도를 점검하지 못했습니다.`); continue; }
        const f24 = ft24.get(d) || hrs(ftOf(d)), fdpH = fH(d); let lim = lim0[1]; const notes = [];
        if (f24 > R.restFac.over + EPS) {
          const c = R.restFac.cut[d.restCls];
          if (c == null) add('FC_RESTFAC', 'v', d, f24, R.restFac.over, `연속 24시간 승무 ${fmt(f24)} — ${R.restFac.over}시간을 초과하면 기내 휴식시설(1 ~ 3등급)이 있어야 합니다.`);
          else if (c) { lim -= c; notes.push(`휴식시설 ${d.restCls}등급 −${c}시간`); }
        }
        const tzc = tzCut(person, d, L, work, R.tz, opt.tz); if (tzc) { lim -= R.tz.cut; notes.push(`시차 ${tzc.diff}시간 지역 ${tzc.why} −${Math.round(R.tz.cut * 60)}분`); }
        const why = d.comp + (notes.length ? ' · ' + notes.join(' · ') : '');
        if (fdpH > lim + EPS) add('FC_FDP', 'v', d, fdpH, lim, `비행근무시간 ${fmt(fdpH)} > 한도 ${fmt(lim)}(${why}).`);
        else { const v = fdp24.get(d) || 0; if (v > lim + EPS) add('FC_FDP24', 'v', d, v, lim, `연속 24시간 이내 비행근무시간 합계 ${fmt(v)} > 한도 ${fmt(lim)}(${why}).`); }
        if (f24 > lim0[0] + EPS) add('FC_FT24', 'v', d, f24, lim0[0], `연속 24시간 승무시간 ${fmt(f24)} > 한도 ${fmt(lim0[0])}(${d.comp}).`);
        let o = over(ft28, d); if (o) add('FC_FT28', 'v', d, o.sum, o.lim, `연속 28일 승무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`);
        o = over(ft365, d); if (o) add('FC_FT365', 'v', d, o.sum, o.lim, `연속 365일 승무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`);
        const nx = nextWork(d), need = restNeed(R.rest, fdpH); if (nx) { const got = hrs(nx.s - d.e); if (got < need - EPS) add('FC_REST', 'v', nx, Math.max(0, got), need, `이전 비행근무(${fmt(fdpH)}) 후 휴식 ${fmt(Math.max(0, got))} < 최소 ${fmt(need)}.`); }
      }
      dutyChecks(R.duty, 'FC'); weeklyCheck(R.weekly, 'FC');
    } else {
      for (const d of flt) {
        const row = ccRow(R, d), fdpH = fH(d);
        if (fdpH > row.fdp + EPS) add('CC_FDP', 'v', d, fdpH, row.fdp, `비행근무시간 ${fmt(fdpH)} > 한도 ${fmt(row.fdp)}(최소 객실승무원 수${row.extra ? '에 ' + row.extra + '명 추가' : ''}).`);
        const nx = nextWork(d); if (nx) { const got = hrs(nx.s - d.e); if (got < row.rest - EPS) add('CC_REST', 'v', nx, Math.max(0, got), row.rest, `이전 비행근무 후 휴식 ${fmt(Math.max(0, got))} < 최소 ${fmt(row.rest)}.`); }
      }
      /* 달력 기준 승무시간: 연(법정) · 월 · 3개월(회사 규정이 있으면). 한도를 넘기는 그 근무부터 알림 */
      const ym = t => { const x = new Date(t + cfg.yearTz * H); return [x.getUTCFullYear(), x.getUTCFullYear() * 12 + x.getUTCMonth()]; }, Y = {}, M = {};
      for (const i of ftI.slice().sort((p, q) => p.a - q.a)) { const [y, m] = ym(i.a), v = i.b - i.a; Y[y] = (Y[y] || 0) + v; M[m] = (M[m] || 0) + v;
        if (R.year != null && hrs(Y[y]) > R.year + EPS) add('CC_FTY', 'v', i.d, hrs(Y[y]), R.year, `${y}년 승무시간 ${fmt(hrs(Y[y]))} > 연간 한도 ${fmt(R.year)}.`);
        if (R.month != null && hrs(M[m]) > R.month + EPS) add('CC_FTM', 'v', i.d, hrs(M[m]), R.month, `${Math.floor(m / 12)}년 ${m % 12 + 1}월 승무시간 ${fmt(hrs(M[m]))} > 월간 한도 ${fmt(R.month)}.`);
        if (R.q3 != null) { const s3 = hrs(M[m] + (M[m - 1] || 0) + (M[m - 2] || 0)); if (s3 > R.q3 + EPS) add('CC_FT3M', 'v', i.d, s3, R.q3, `최근 3개월 승무시간 ${fmt(s3)} > 3개월 한도 ${fmt(R.q3)}.`); } }
      if (R.duty) dutyChecks(R.duty, 'CC'); weeklyCheck(R.weekly, 'CC');
    }

    /* 비행근무 직전 휴식: 앞 근무가 비행이면 위의 비행 후 휴식으로 점검하므로, 교육 · 지상 근무 · 편승 이동 · 공항 대기 뒤만 봄(호출된 공항 대기는 이 비행근무에 포함) */
    if (preMs) for (const d of flt) { const s = fS(d); let pv = null; for (const w of work) if (w !== d && w.s < s && (!pv || w.e > pv.e)) pv = w; if (!pv || pv.kind === 'flt') continue; const got = hrs(s - pv.e);
      if (got < R.pre - EPS) add((role === 'fc' ? 'FC' : 'CC') + '_PRE', 'v', d, Math.max(0, got), R.pre, `비행근무 직전 휴식 ${fmt(Math.max(0, got))} < 최소 ${fmt(R.pre)}.`); }

    /* 자격 · 교육: 필요한 키가 없거나 근무가 끝나기 전에 만료 */
    const need = (cfg.quals && cfg.quals[role]) || [], Q = {}; (person.quals || []).forEach(q => { const o = Q[q.k]; if (!o || (q.exp == null ? Infinity : q.exp) > (o.exp == null ? Infinity : o.exp)) Q[q.k] = q; });
    for (const d of flt) for (const k0 of need) { const k = k0 === 'type' ? (d.acType ? 'type:' + d.acType : null) : k0; if (!k) continue; const q = Q[k];
      if (!q) add('QUAL_' + k, 'v', d, null, null, `필요한 자격 · 교육(${k})이 등록돼 있지 않습니다.`);
      else if (q.exp != null && q.exp < d.e) add('QUAL_' + k, 'v', d, null, null, `자격 · 교육(${k})이 근무 종료 전에 만료됩니다(${new Date(q.exp + cfg.yearTz * H).toISOString().slice(0, 10)}).`); }

    /* 요약: 기준 시각 asOf까지의 누적 · 다음 근무 가능 시각(next) */
    const asOf = opt.asOf == null ? (work.length ? work.reduce((m, d) => Math.max(m, d.e), 0) : 0) : opt.asOf, done = work.filter(d => d.e <= asOf), lastW = done.reduce((m, d) => !m || d.e > m.e ? d : m, null);
    let next = lastW ? lastW.e : null; for (const d of done) if (d.kind === 'flt') next = Math.max(next, d.e + (role === 'fc' ? restNeed(R.rest, fH(d)) : ccRow(R, d).rest) * H);
    const stat = { ft28: r2(hrs(sumIn(ftI, asOf - 28 * D, asOf))), ft365: r2(hrs(sumIn(ftI, asOf - 365 * D, asOf))), duty7: r2(hrs(sumIn(dutyI, asOf - 7 * D, asOf))), duty28: r2(hrs(sumIn(dutyI, asOf - 28 * D, asOf))), next };
    return { findings: F, stat };

    function dutyChecks(Dc, pre) {
      for (const [days, lim, code] of [[7, Dc.d7, pre + '_DUTY7'], [28, Dc.d28, pre + '_DUTY28']]) { if (lim == null) continue; const M = best(dutyI, days * D, () => lim);
        for (const d of work) { const o = over(M, d); if (o) add(code, 'v', d, o.sum, o.lim, `연속 ${days}일 근무시간 ${fmt(o.sum)} > 한도 ${fmt(o.lim)}.`); } }
    }
    function weeklyCheck(W, pre) {   // 비행근무를 시작할 때, 앞선 창(7일) 안에 연속 휴식(30 · 24시간)이 온전히 들어 있는지
      if (!W || !W.rest) return; const win = W.days * D, need = W.rest * H;
      for (const d of flt) { const x = d.s - win, ok = gaps.some(g => Math.min(g.b, d.s) - Math.max(g.a, x) >= need - 1); if (ok) continue;
        if (x < known) add(pre + '_REST7', 'w', d, null, W.rest, `직전 ${W.days}일의 근무 기록이 부족하여 ${W.rest}시간 연속 휴식을 확인할 수 없습니다.`);
        else add(pre + '_REST7', 'v', d, null, W.rest, `이 비행근무 직전 ${W.days}일 안에 ${W.rest}시간 연속 휴식이 없습니다.`); }
    }
  }

  /* 시차 단축: 이 비행근무가 시작되는 곳이 베이스와 시차 4시간 초과인 지역이고, 그 지역에 들어온 뒤 36시간 연속 휴식 또는 72시간 체류를 못 채웠으면 → { diff, why } */
  function tzCut(person, d, L, work, T, tz) {
    if (!T || !tz || !d.legs || !d.legs.length) return null; const o0 = tz[person.base]; if (o0 == null) return null;
    const dif = ap => { const o = tz[ap]; if (o == null) return null; let x = Math.abs(o - o0); if (x > 12) x = 24 - x; return x; }, far = ap => { const x = dif(ap); return x != null && x > T.diff + EPS; };
    const from = d.legs[0].from; if (!far(from)) return null;
    /* 그 지역에 들어온 구간: 이 근무 앞의 구간을 거꾸로 보며, 지역 밖에서 출발해 지역 안에 도착한 가장 최근 구간 */
    let arr = null; const legs = []; for (const w of L) if (w.s < d.s && w !== d) for (const l of w.legs || []) if (l.arr <= d.s) legs.push(l); legs.sort((p, q) => q.arr - p.arr);
    for (const l of legs) { if (!far(l.to)) break; if (!far(l.from)) { arr = l.arr; break; } }
    if (arr == null) return null;   // 들어온 기록이 없으면 판단하지 않음
    let rest = 0, t = arr; for (const w of work) { if (w === d || w.e <= arr || w.s >= d.s) continue; if (w.s > t) rest = Math.max(rest, w.s - t); t = Math.max(t, w.e); } if (d.s > t) rest = Math.max(rest, d.s - t);
    const restH = rest / H, stayH = (d.s - arr) / H, noRest = restH < T.rest - EPS, noStay = stayH < T.stay - EPS;
    if (!(T.mode === 'both' ? noRest && noStay : noRest || noStay)) return null;
    return { diff: r2(dif(from)), why: '(' + [noRest ? `연속 휴식 ${fmt(restH)}` : '', noStay ? `체류 ${fmt(stayH)}` : ''].filter(Boolean).join(' · ') + ')' };
  }

  /* 배정해도 되는지: 지금 목록에 새 근무를 넣었을 때 새로 생기는 위반 · 확인 사항만 */
  function canAssign(person, duties, nd, cfg, opt) {
    const key = f => f.code + '|' + f.duty, before = new Set(checkPerson(person, duties, cfg, opt).findings.map(key)), after = checkPerson(person, (duties || []).concat([nd]), cfg, opt).findings.filter(f => !before.has(key(f)));
    return { ok: !after.some(f => f.sev === 'v'), findings: after };
  }
  /* W480-12: 기종 자격 묶음(같은 형식 증명 · 공통 자격) — 화면 엔진(CREWA)과 서버가 같은 표를 씀. 묶음 안의 세부 기종은 자격 하나로 탈 수 있음 */
  const FLEETS = { NB: ['NB', 'B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] }, fleetOf = t => { for (const k in FLEETS) if (FLEETS[k].includes(t)) return k; return t; };
  const typeOk = (types, ac) => !ac || (types || []).some(t => t === ac || fleetOf(t) === fleetOf(ac));
  /* ── 3.202.0 자격 요건 관리(GPT 전체 검수 필수 7): 노선 · 공항 · 기종에 「이 자리는 이 자격이 있어야 함」을 한 번 등록 → 그 조건에 맞는 근무의 배정 · 후보 · 교환 · 확정이 같은 판정을 씀 ──
     조건 r = { id, nm, q(자격 번호 — 교육 → 자격), pos[자리], mode 'all'(그 자리 모두) | 'one'(그 자리 중 한 명 이상), ap[공항], rt['ICN-LAX'], ty[기종], on }
     ap · rt 가 모두 비면 모든 공항, ty 가 비면 모든 기종. 편승(dh) 구간은 보지 않음. 기종은 같은 자격 묶음(B738 · B38M)이면 같은 것으로 봄
     사람의 자격 q = [[자격 번호, 만료 시각(ms, 없으면 0)], …] — 「취득」 상태만. 근무가 끝날 때까지 유효해야 함 */
  function reqsOf(reqs, d) { const L = ((d && d.legs) || []).filter(l => !l.dh); if (!reqs || !reqs.length || !d || d.kind !== 'flt' || !L.length) return []; const T = [d.acType].concat(L.map(l => l.ty)).filter(Boolean);
    return reqs.filter(r => r && r.on !== 0 && r.q && (!(r.ty || []).length || T.some(t => r.ty.some(x => x === t || fleetOf(x) === fleetOf(t)))) && ((!(r.ap || []).length && !(r.rt || []).length) || L.some(l => (r.ap || []).includes(l.from) || (r.ap || []).includes(l.to) || (r.rt || []).includes(l.from + '-' + l.to)))); }
  const qualOk = (q, id, until) => (q || []).some(x => x[0] === id && (!x[1] || x[1] >= until));
  /* 한 사람이 그 근무의 그 자리에 서려면 꼭 있어야 하는데 없는 조건(mode 'all') */
  function reqMiss(reqs, d, pos, q) { return reqsOf(reqs, d).filter(r => r.mode !== 'one' && (r.pos || []).includes(pos) && !qualOk(q, r.q, d.e)); }
  /* 한 근무의 승무원 전체(crew = [{pos, q}])로 보아 채워지지 않은 「한 명 이상」 조건 — 그 자리에 배정된 사람이 있을 때만 */
  function reqOneMiss(reqs, d, crew) { return reqsOf(reqs, d).filter(r => r.mode === 'one' && crew.some(c => (r.pos || []).includes(c.pos)) && !crew.some(c => (r.pos || []).includes(c.pos) && qualOk(c.q, r.q, d.e))); }
  /* ══ 3.207.0 형평성 장부(사장님 1/2 「그대로」): 최근 3개월 누적을 베이스 · 직급이 같은 승무원끼리 비교. 항목은 모두 같은 비중
     ft 승무시간(시간, 편승 제외) · wk 주말과 공휴일에 근무한 날 수(대기 포함) · ne 00:00 ~ 06:00에 걸친 근무 횟수(자택 대기 제외) · lay 해외 체류(베이스가 아닌 국외 공항에서 묵은 밤)
     지수 100 = 같은 그룹 평균. 항목마다 (내 값 − 평균) ÷ 평균을 구해 −100 ~ +100%로 자른 뒤 평균. 화면 · 서버 · 자동 배정이 모두 이 계산을 씀 ══ */
  const LED = { K: ['ft', 'wk', 'ne', 'lay'], FLOOR: [10, 1, 1, 1], MINAV: 1 / 3, LAYMAX: 6,   // LAYMAX: 7박 이상 떨어진 편도 근무 둘은 한 번의 체류가 아님(다른 항공편으로 귀국)
   
    BASES: { SEL: ['ICN', 'GMP'], PUS: ['PUS'], TAE: ['TAE'], CJJ: ['CJJ'], KWJ: ['KWJ'] }, DOM: new Set(['ICN', 'GMP', 'CJU', 'PUS', 'TAE', 'KWJ', 'CJJ', 'RSU', 'USN', 'KPO', 'HIN', 'KUV', 'WJU', 'MWX', 'YNY']),
    grp(bases) { const o = {}; for (const k of Object.keys(bases || LED.BASES)) for (const a of (bases || LED.BASES)[k]) o[a] = k; return b => o[b] || b || ''; },
    /* 비교 그룹: 베이스 · 직급, 운항승무원은 기종 자격까지(기종이 다르면 노선 · 체류가 달라 비교할 수 없음) */
    key(c, grp) { const f = c.job === 'fc' ? [...new Set((c.types || []).map(fleetOf))].sort().join('+') : ''; return grp(c.base || '') + '|' + c.rank + '|' + f; },
    day: (t, tz) => Math.floor((t + tz * H) / D), ymd: n => new Date(n * D).toISOString().slice(0, 10),
    off(n, hol) { const w = (n + 4) % 7; return w === 0 || w === 6 || !!(hol && hol.has(LED.ymd(n))); },
    ne(d, tz) { if (d.kind === 'hsb') return 0; const a = LED.day(d.s, tz) * D - tz * H; for (let t = a; t < d.e; t += D) if (d.s < t + 6 * H && d.e > t) return 1; return 0; },
    /* 시각 순 근무 목록 [{kind, s, e, ft(시간), f 첫 출발 공항, t 마지막 도착 공항}] → [ft, wk, ne, lay]. days를 주면 그 날들은 이미 센 것으로 보고 새 날만 더함 */
    sum(L, o) { const r = [0, 0, 0, 0], days = o.days || new Set(), seen = new Set(); let p = null;
      for (const d of L) { r[0] += d.ft || 0; for (let n = LED.day(d.s, o.tz); n <= LED.day(d.e - 1, o.tz); n++) if (!days.has(n) && !seen.has(n)) { seen.add(n); if (LED.off(n, o.hol)) r[1]++; } r[2] += LED.ne(d, o.tz);
        if (d.f) { if (p && p.t && p.t === d.f && !LED.DOM.has(p.t) && o.grp(p.t) !== o.base) { const k = LED.day(d.s, o.tz) - LED.day(p.e, o.tz); if (k > 0 && k <= LED.LAYMAX) r[3] += k; } p = d; } }
      return r; },
    /* 3.208.0 희망 휴무: 근무하거나 해외에 체류한 날(날 번호) — 이 날이 희망일과 겹치면 반영되지 않은 것 */
    busy(L, o) { const S = new Set(); let p = null; for (const d of L) { for (let n = LED.day(d.s, o.tz); n <= LED.day(d.e - 1, o.tz); n++) S.add(n); if (d.f) { if (p && p.t && p.t === d.f && o.grp(p.t) !== o.base) { const a = LED.day(p.e, o.tz), b = LED.day(d.s, o.tz); if (b - a <= LED.LAYMAX) for (let n = a; n < b; n++) S.add(n); } p = d; } } return S; },
    num: d => Math.round(Date.parse(d + 'T00:00:00Z') / D),
    /* 항목별 차이 비율(−1 ~ 1)과 지수. avg = 그룹 평균(재직 비율을 반영한 값). w = [희망 휴무 신청 일수, 반영되지 않은 일수], gw = 그룹 합계 — 신청이 있는 사람만 다섯째 항목(미반영 비율 − 그룹 미반영 비율)으로 더함 */
    dev: (v, av, avg, w, gw) => avg.map((a, i) => a > 0 ? Math.max(-1, Math.min(1, (v[i] / av - a) / Math.max(a, LED.FLOOR[i]))) : 0).concat(w && w[0] > 0 && gw && gw[0] > 0 ? [w[1] / w[0] - gw[1] / gw[0]] : []),
    idx(v, av, avg, w, gw) { if (!(av >= LED.MINAV)) return null; const L = LED.dev(v, av, avg, w, gw), use = avg.filter(a => a > 0).length + (L.length > avg.length ? 1 : 0); return use ? Math.round(100 + 100 * L.reduce((s, x) => s + x, 0) / use) : 100; },
    /* 사람 목록 [{uid, g 그룹, v [ft, wk, ne, lay], av 재직 비율 0 ~ 1}] → 사람마다 idx(지수) · dev(항목별 차이 비율), 그룹마다 평균. 재직 비율이 1/3보다 작으면 비교에서 제외(idx null) */
    rank(P) { const G = {}; for (const p of P) { p.n = p.av >= LED.MINAV ? p.v.map(x => x / p.av) : null; if (!p.n) continue; const g = G[p.g] = G[p.g] || { n: 0, avg: [0, 0, 0, 0], w: [0, 0] }; g.n++; if (p.w) { g.w[0] += p.w[0]; g.w[1] += p.w[1]; } p.n.forEach((x, i) => g.avg[i] += x); }
      for (const g of Object.values(G)) g.avg = g.avg.map(x => x / g.n);
      for (const p of P) { const g = G[p.g]; p.dev = p.n && g ? LED.dev(p.v, p.av, g.avg, p.w, g.w) : null; p.idx = p.n && g ? LED.idx(p.v, p.av, g.avg, p.w, g.w) : null; }
      return G; } };
  return { LED, H, D, DEFAULT, config, loose, checkPerson, canAssign, ftOf, fdpOf, restNeed, fmt, FLEETS, fleetOf, typeOk, reqsOf, reqMiss, reqOneMiss, qualOk };
})();
if (typeof globalThis !== 'undefined') globalThis.CREWR = CREWR;
