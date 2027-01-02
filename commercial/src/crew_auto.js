// 승무원 자동 편성 — 페어링 생성 생성 · 필요 인원 계산 · 자동 배정 · 변경 비교. 순수 계산(저장 · 화면 없음). 규정은 CREWR(crew_rules.js)로 점검.  © ac-note.com
// 용어: 로테이션 = 베이스를 떠나 베이스로 돌아오는 한 묶음(하루 또는 여러 날). 근무(duty) = 쇼업 ~ 근무 종료 한 번. 서버에는 근무 하나가 페어링 한 줄(같은 로테이션은 rot가 같음).
// 시각은 UTC 밀리초. 설정의 분 · 시간 값은 회사마다 변경할 수 있게 모두 cfg로 받음(DEF는 기본값).
const CREWA = (() => {
  /* 3.201.0(필수 6): 화면이 넘겨 두는 회사 설정(규정 값 rules · 등급 대체 fill). 부르는 쪽이 opt 로 주면 그것이 먼저 — 주지 않았을 때만 씀. 시험 · 서버에서는 설정하지 않으면 기본값 */
  let ENVF = null; const ENV = () => (ENVF && ENVF()) || {};
  const H = 3600e3, MIN = 60e3, D = 24 * H;
  const DEF = {
    showUp: { dom: 120, intl: 120 },     // 쇼업: 첫 출발 몇 분 전(공항 브리핑실 기준)
    debrief: 30,                         // 마지막 도착 뒤 근무 종료까지(분)
    sitMin: 40, sitMax: 210, sitMaxBase: 150, xBase: 70,   // 한 근무 안에서 다음 편까지 지상 시간(분): 최소 · 최대 · 베이스에서의 최대
    maxLegs: 4, maxDays: 6,              // 한 근무의 구간 수 · 한 로테이션의 최대 일수
    aug: 'C2F2', augTurnFt: 12,          // 2인 편성 한도를 넘으면 쓰는 편성 · 증원 편성으로 왕복(당일 복귀)을 묶는 승무시간 상한
    ccPer: 50, ccAdd: { dom: 0, reg: 0, mid: 0, lh: 0 },   // 객실: 좌석 ccPer석당 1명(사무장 포함) + 구분별 회사 추가 인원
    restFac: { A332: 1, A333: 1, A339: 1, B77W: 1 },        // 기내 휴식시설 등급(없는 기종은 12시간 초과 승무 불가)
    bases: { SEL: ['ICN', 'GMP'], PUS: ['PUS'], TAE: ['TAE'], CJJ: ['CJJ'], KWJ: ['KWJ'] },   // 승무원 베이스(같은 묶음은 한 베이스로 봄)
    fleets: (typeof CREWR !== 'undefined' && CREWR.FLEETS) || { NB: ['NB', 'B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] },   // 운항승무원 자격 묶음(W480-12: 서버와 같은 표 = CREWR.FLEETS)
    typeOf: { NB: 'B738' },              // 기재가 정해지지 않은 편의 기종
    target: { fc: 70, cc: 75 },          // 한 사람의 달 승무시간 목표(시간) — 필요 인원 계산 · 균형 기준
    workDays: 19, reserve: 0.18,         // 한 달 근무일(휴무 · 연차 · 교육 제외) · 예비율(대기 · 병가 · 교육)
    minOff: 8, maxConsec: 6,             // 달 최소 휴무일 · 연속 근무일 상한(회사 규정)
    ftCap: { fc: 95, cc: 100 },          // 한 달 승무시간 상한(법정 28일 100시간보다 조금 낮게)
    sby: { per: 22, min: 1, am: [4, 13], pm: [12, 21] },   // 자택 대기: 그날 출발 로테이션 per개당 1조(기장 · 부기장 · 사무장 각 1, 객실 2), 오전 · 오후 창(회사 시각)
    w: { ft: 10, hist: 4, route: 3, days: 2, early: 0.6, night: 0.6, wkend: 0.6, sby: 1.5, cross: 50, led: 14, ledFt: 4, wish: 6 },   // 균형 가중치
    tz: 9, topK: 12
  };
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => { if (!isObj(b)) return b === undefined ? a : b; const o = isObj(a) ? Object.assign({}, a) : {}; for (const k of Object.keys(b)) o[k] = merge(o[k], b[k]); return o; };
  const config = over => merge(DEF, over || {});
  const invert = m => { const o = {}; for (const k of Object.keys(m)) for (const v of m[k]) o[v] = k; return o; };
  const ymd = (ms, tz) => new Date(ms + tz * H).toISOString().slice(0, 10), dayNo = (ms, tz) => Math.floor((ms + tz * H) / D), hourOf = (ms, tz) => ((ms + tz * H) % D + D) % D / H;
  const CCROW = (rules, ex) => rules.cc.fdp.find(x => x.extra === ex) || rules.cc.fdp[0];

  /* ───────── 1. 페어링 생성 ─────────
     계획 담당이 짜는 순서를 그대로 따름:
       ⓪ 밤샘 · 장거리 체류: 베이스 밖 공항에서 그날 이어 탈 도착편이 없는 출발편(아침 첫 편 · 장거리 복귀편)을 먼저 — 전에 들어온 편의 승무원 조가 체류(휴식) 뒤 그 편으로 베이스에 돌아오게 묶음
       ① 당일 왕복: 베이스에서 나가 같은 근무 안에 베이스로 돌아오는 가장 알찬 연결(구간 수 많고 지상 대기 짧게)
       ② 남은 베이스 출발편: 나가서 체류한 뒤 돌아오는 로테이션  ③ 그래도 남은 편: 편승(우리 편에 승객으로) · 지상 이동으로 보내거나 데려옴
     만든 로테이션은 모두 CREWR로 점검(운항 · 객실 위반 0건). 편 하나는 로테이션 하나에만 들어감 */
  function pairGen(legsIn, cfgIn, opt) {
    opt = opt || {}; const cfg = config(cfgIn), rules = CREWR.config(opt.rules || ENV().rules || {}), tzMap = opt.tz || {}, baseOf = invert(cfg.bases), fleetOf = invert(cfg.fleets);
    const from = opt.from == null ? -Infinity : opt.from, to = opt.to == null ? Infinity : opt.to, covered = opt.covered || null, CAP = opt.cap || 60;
    const legs = legsIn.filter(l => !l.cnl && l.arr > l.dep && !(covered && covered.has(l.k))).map(l => ({ k: l.k, fl: l.fn, from: l.from, to: l.to, dep: l.dep, arr: l.arr, ty: cfg.typeOf[l.ty] || l.ty, fleet: fleetOf[l.ty] || fleetOf[cfg.typeOf[l.ty]] || 'NB', seats: l.seats || 189, seats0: l.seats || 0, dom: l.dom ? 1 : 0, fer: l.kind === 'F' ? 1 : 0, fp: l.kind === 'F' ? l.fp || 'gen' : '', fcc: l.fcc ? 1 : 0 })).sort((a, b) => a.dep - b.dep || (a.k < b.k ? -1 : 1));
    const DEP = {}, ARR = {}; for (const l of legs) { (DEP[l.from] = DEP[l.from] || []).push(l); (ARR[l.to] = ARR[l.to] || []).push(l); } for (const k of Object.keys(ARR)) ARR[k].sort((a, b) => a.arr - b.arr);
    const lb = (L, key, t) => { let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m][key] < t) lo = m + 1; else hi = m; } return lo; };
    const depsIn = (ap, t0, t1) => { const L = DEP[ap] || [], o = []; for (let i = lb(L, 'dep', t0); i < L.length && L[i].dep <= t1; i++) o.push(L[i]); return o; };
    const arrsIn = (ap, t0, t1) => { const L = ARR[ap] || [], o = []; for (let i = lb(L, 'arr', t0); i < L.length && L[i].arr <= t1; i++) o.push(L[i]); return o; };
    const lim = c => rules.fc.day[c] || rules.fc.day.C1F1, B = lim('C1F1'), A = lim(cfg.aug), ccMax = rules.cc.fdp[rules.cc.fdp.length - 1];
    const show = l => (l.dom ? cfg.showUp.dom : cfg.showUp.intl) * MIN, SMIN = cfg.sitMin * MIN, sitMax = ap => (baseOf[ap] ? cfg.sitMaxBase : cfg.sitMax) * MIN, DEB = cfg.debrief * MIN, maxLay = (cfg.maxLay || 80) * H;
    /* 근무 한 번: 편성 · 휴식시설 · 객실 추가 인원. pol = basic(2인 편성만) · turn(왕복이면 증원 편성 허용, 승무 augTurnFt 이하) · aug(증원 편성 허용). 만들 수 없으면 null */
    function mkDuty(L, pol) {
      const op = L.filter(l => !l.dh), first = L[0], s = first.dep - show(first), last = L[L.length - 1], e = last.arr + DEB;
      if (!op.length) return { kind: 'dh', s, e, legs: L, ft: 0, fdp: 0, comp: '', restCls: 0, ccExtra: 0, ty: first.ty, seats: 0 };
      const ft = op.reduce((x, l) => x + l.arr - l.dep, 0) / H, fdp = (last.arr - s) / H, ty = op[0].ty, fac = cfg.restFac[ty] || 0;
      let comp = 'C1F1'; if (ft > B[0] + 1e-9 || fdp > B[1] + 1e-9) { comp = cfg.aug; if (pol === 'basic') return null; if (ft > A[0] + 1e-9 || fdp > A[1] - (fac > 1 ? fac - 1 : 0) + 1e-9) return null; if (ft > rules.fc.restFac.over + 1e-9 && !fac) return null; if (pol === 'turn' && (ft > cfg.augTurnFt + 1e-9 || op.length > 2)) return null; if (pol === 'aug' && op.length > 1) return null; }
      /* 페리(승객 없음 · 사장님 12/18): 페리만 있는 근무는 기장 · 부기장만 — 객실 인원 · 객실 근무 한도를 보지 않음(「객실승무원도 편성」 fcc면 객실도) */
      const cl = op.filter(l => !l.fer || l.fcc), cab = cl.length ? 1 : 0; let ex = 0;
      if (cab) { if (fdp > ccMax.fdp + 1e-9) return null; while (fdp > CCROW(rules, ex).fdp + 1e-9) ex++; }
      return { kind: 'flt', s, e, legs: L, ft, fdp, comp, restCls: ft > rules.fc.restFac.over ? fac : 0, ccExtra: ex, ty, seats: cab ? Math.max(...cl.map(l => l.seats)) : 0, cab, fer: op.every(l => l.fer) ? 1 : 0 };
    }
    const dutyFor = (C, home) => C.length === 1 ? mkDuty(C, 'aug') : mkDuty(C, 'basic') || (home ? mkDuty(C, 'turn') : null);
    const asR = (d, i) => ({ id: 'd' + i, cab: d.cab, kind: d.kind, s: d.s, e: d.e, legs: d.legs.map(l => ({ dep: l.dep, arr: l.arr, from: l.from, to: l.to, dh: l.dh ? 1 : 0 })), comp: d.comp, restCls: d.restCls, ccExtra: d.ccExtra, acType: d.ty });
    function legal(duties, home) { const L = duties.map(asR), o = { tz: tzMap, known: duties[0].s - 40 * D }; for (const role of duties.some(d => d.cab) ? ['fc', 'cc'] : ['fc']) if (CREWR.checkPerson({ id: 'x', role, base: home, quals: [] }, L, rules, o).findings.some(f => f.sev === 'v')) return false; return true; }
    const restAfter = d => d.kind === 'flt' ? Math.max(CREWR.restNeed(rules.fc.rest, d.fdp), d.cab === 0 ? 0 : CCROW(rules, d.ccExtra).rest) * H : rules.fc.rest[0][1] * H;
    const used = new Set(), rots = [];
    /* 연결 점수: 구간 수가 많고 지상 대기가 짧을수록 좋음. 다른 베이스를 거치는 구간(그 베이스 승무원이 탈 편)은 감점 */
    const score = (C, grp) => { let idle = 0, x = 0; for (let i = 1; i < C.length; i++) idle += C[i].dep - C[i - 1].arr; if (grp) for (const l of C) { const a = baseOf[l.from], b = baseOf[l.to]; if ((a && a !== grp) || (b && b !== grp)) x++; } return C.length * 100 - idle / MIN / 10 - x * cfg.xBase; };
    /* 앞으로: C에서 이어 타며 베이스 묶음 grp에 닿는 연결들(같은 근무). home = null이면 닿지 않아도 모두 */
    function fwd(start, grp) { const out = [], C = [start]; let n = 0;
      (function go() { const last = C[C.length - 1], home = grp != null && baseOf[last.to] === grp; if (grp == null || home) { const K = C.slice(), d = dutyFor(K, home); if (d) out.push({ C: K, d, sc: score(K, grp) }); }
        if (C.length >= cfg.maxLegs || ++n > 4000) return;
        for (const m of depsIn(last.to, last.arr + SMIN, last.arr + sitMax(last.to))) { if (used.has(m.k) || m.fleet !== start.fleet) continue; C.push(m); if (mkDuty(C, 'turn')) go(); C.pop(); } })();
      return out.sort((a, b) => b.sc - a.sc).slice(0, CAP); }
    /* 뒤로: a로 끝나고 베이스에서 시작하는 연결들(같은 근무) */
    function bwd(end) { const out = [], C = [end]; let n = 0;
      (function go() { const f = C[0], b = baseOf[f.from]; if (b) { const K = C.slice(), d = K.length === 1 ? mkDuty(K, 'aug') : mkDuty(K, 'basic'); if (d) out.push({ C: K, d, base: b, sc: score(K, b) }); }
        if (C.length >= cfg.maxLegs || ++n > 4000) return;
        for (const m of arrsIn(f.from, f.dep - sitMax(f.from), f.dep - SMIN)) { if (used.has(m.k) || m.fleet !== end.fleet) continue; C.unshift(m); if (mkDuty(C, 'basic')) go(); C.shift(); } })();
      return out.sort((a, b) => b.sc - a.sc).slice(0, 8); }
    const commit = (duties, base, home, x) => { for (const d of duties) for (const l of d.legs) if (!l.dh) used.add(l.k); rots.push(Object.assign({ duties, base, home }, x || {})); };
    /* d에서 시작해 베이스로 돌아오는 뒷부분(다음 근무들). 한 번에 못 돌아오면 한 번 더 체류(깊이 2까지) */
    function homeFrom(pre, d, grp, depth) {
      for (const c of fwd(d, grp)) { const T = pre.concat([c.d]); if (T[T.length - 1].e - T[0].s <= cfg.maxDays * D && legal(T, pre[0].legs[0].from)) return T; }
      if (depth <= 0) return null;
      for (const c of fwd(d, null).slice(0, 6)) { const last = c.C[c.C.length - 1]; if (baseOf[last.to] === grp) continue; const T0 = pre.concat([c.d]);
        for (const n of depsIn(last.to, c.d.e + restAfter(c.d), last.arr + maxLay).slice(0, 8)) { if (used.has(n.k) || n.fleet !== d.fleet || n.dep - show(n) < c.d.e + restAfter(c.d)) continue; c.C.forEach(l => used.add(l.k)); const T = homeFrom(T0, n, grp, depth - 1); c.C.forEach(l => used.delete(l.k)); if (T) return T; } }
      return null; }
    /* ⓪ 밤샘 · 장거리 체류 먼저 */
    function overnight(strict) {
      for (const d of legs) { if (used.has(d.k) || baseOf[d.from]) continue; const X = d.from;
        if (strict && arrsIn(X, d.dep - sitMax(X), d.dep - SMIN).some(a => !used.has(a.k) && a.fleet === d.fleet && mkDuty([a, d], 'turn'))) continue;   // 그날 이어 탈 도착편이 있으면 ①에 맡김
        const F = arrsIn(X, d.dep - maxLay, d.dep - show(d) - DEB - rules.fc.rest[0][1] * H).filter(a => !used.has(a.k) && a.fleet === d.fleet).reverse().slice(0, 14); let ok = false;
        for (const a of F) { for (const p of bwd(a)) { if (p.d.e + restAfter(p.d) > d.dep - show(d)) continue; p.C.forEach(l => used.add(l.k)); const T = homeFrom([p.d], d, p.base, 1); p.C.forEach(l => used.delete(l.k)); if (T) { commit(T, p.base, p.C[0].from); ok = true; break; } } if (ok) break; } } }
    overnight(true);
    /* ① 당일 왕복 */
    for (const L0 of legs) { if (used.has(L0.k)) continue; const b = baseOf[L0.from]; if (!b) continue; for (const c of fwd(L0, b)) { if (legal([c.d], L0.from)) { commit([c.d], b, L0.from); break; } } }
    /* ② 남은 베이스 출발편: 체류 로테이션 → 안 되면 베이스 밖에서 끝남(복귀 이동) */
    for (const L0 of legs) { if (used.has(L0.k)) continue; const b = baseOf[L0.from]; if (!b) continue; let T = null;
      const F = fwd(L0, null).filter(c => baseOf[c.C[c.C.length - 1].to] !== b);
      for (const c of F.slice(0, 8)) { const last = c.C[c.C.length - 1]; c.C.forEach(l => used.add(l.k));
        for (const n of depsIn(last.to, c.d.e + restAfter(c.d), last.arr + maxLay).slice(0, 12)) { if (used.has(n.k) || n.fleet !== L0.fleet || n.dep - show(n) < c.d.e + restAfter(c.d)) continue; T = homeFrom([c.d], n, b, 1); if (T) break; }
        c.C.forEach(l => used.delete(l.k)); if (T) break; }
      if (T) commit(T, b, L0.from); else if (F.length && legal([F[0].d], L0.from)) commit([F[0].d], b, L0.from); else { const d1 = mkDuty([L0], 'aug'); if (d1) commit([d1], b, L0.from); else commit([{ kind: 'flt', s: L0.dep - show(L0), e: L0.arr + DEB, legs: [L0], ft: (L0.arr - L0.dep) / H, fdp: (L0.arr - L0.dep + show(L0)) / H, comp: cfg.aug, restCls: cfg.restFac[L0.ty] || 0, ccExtra: ccMax.extra, ty: L0.ty, seats: L0.seats }], b, L0.from, { bad: '한 구간이 규정 한도를 초과하여 근무를 생성할 수 없습니다.' }); } }
    overnight(false);
    /* 다듬기: 베이스 밖에서 끝난 로테이션(A)과 승무원 없이 남은 베이스 밖 출발편(d0)을 맞춤.
       (가) A가 그대로 d0를 이어 탐(같은 근무 · 체류 뒤)  (나) 같은 베이스의 다른 로테이션 P가 그 공항에서 갈아타는 지점을 서로 바꿈 — A는 P의 뒷부분을, P는 d0를 탐 */
    const tailOf = P => { const ld = P.duties[P.duties.length - 1]; return { ld, la: ld.legs[ld.legs.length - 1] }; };
    function mend() { let fixed = 0;
      for (const d0 of legs) { if (used.has(d0.k) || baseOf[d0.from]) continue; const X = d0.from; let ok = false;
        const AS = rots.filter(A => { const t = tailOf(A).la; return t.to === X && baseOf[X] !== A.base && A.base && !A.bad && t.fleet === d0.fleet; });
        for (const A of AS) { const { ld, la } = tailOf(A); if (la.arr + SMIN > d0.dep) continue;
          if (ld.kind === 'flt' && d0.dep - la.arr <= sitMax(X)) for (const c of fwd(d0, A.base)) { if (ld.legs.length + c.C.length > cfg.maxLegs) continue; const nd = dutyFor(ld.legs.concat(c.C), true); if (!nd) continue; const T = A.duties.slice(0, -1).concat([nd]); if (legal(T, A.home)) { A.duties = T; c.C.forEach(l => used.add(l.k)); ok = true; break; } }
          if (!ok && d0.dep - la.arr <= maxLay && ld.e + restAfter(ld) <= d0.dep - show(d0)) { const T = homeFrom(A.duties, d0, A.base, 0); if (T) { A.duties = T; T[T.length - 1].legs.forEach(l => used.add(l.k)); ok = true; } }
          if (ok) break; }
        if (!ok) for (const A of AS) { const { ld, la } = tailOf(A); if (ld.kind !== 'flt') continue;
          for (const P of rots) { if (P === A || P.base !== A.base || P.bad) continue;
            for (let i = 0; i < P.duties.length && !ok; i++) { const L = P.duties[i].legs; if (P.duties[i].kind !== 'flt') continue;
              for (let j = 0; j + 1 < L.length && !ok; j++) { const a = L[j], dn = L[j + 1]; if (a.to !== X || a.dh || dn.dh || a.fleet !== d0.fleet) continue;
                if (!(la.arr + SMIN <= dn.dep && dn.dep - la.arr <= sitMax(X) && a.arr + SMIN <= d0.dep && d0.dep - a.arr <= sitMax(X))) continue;
                const tail = L.slice(j + 1), head = L.slice(0, j + 1); if (ld.legs.length + tail.length > cfg.maxLegs) continue;
                const nA = dutyFor(ld.legs.concat(tail), true); if (!nA) continue; const TA = A.duties.slice(0, -1).concat([nA], P.duties.slice(i + 1)); if (!legal(TA, A.home)) continue;
                for (const c of fwd(d0, P.base)) { if (head.length + c.C.length > cfg.maxLegs) continue; const nP = dutyFor(head.concat(c.C), true); if (!nP) continue; const TP = P.duties.slice(0, i).concat([nP]); if (!legal(TP, P.home)) continue;
                  A.duties = TA; P.duties = TP; c.C.forEach(l => used.add(l.k)); ok = true; break; } } }
            if (ok) break; }
          if (ok) break; }
        if (ok) fixed++; }
      return fixed; }
    for (let k = 0; k < 3 && mend(); k++);
    /* ③ 남은 베이스 밖 출발편: 편승으로 미리 보냄(같은 근무로 이어지면 그것, 아니면 전날 편승 뒤 휴식). 우리 편이 없으면 지상 · 타사편 이동 표시 */
    for (const L of legs) { if (used.has(L.k)) continue; const X = L.from, d = mkDuty([L], 'aug'); if (!d) { commit([{ kind: 'flt', s: L.dep - show(L), e: L.arr + DEB, legs: [L], ft: (L.arr - L.dep) / H, fdp: (L.arr - L.dep + show(L)) / H, comp: cfg.aug, restCls: cfg.restFac[L.ty] || 0, ccExtra: ccMax.extra, ty: L.ty, seats: L.seats }], '', X, { bad: '한 구간이 규정 한도를 초과하여 근무를 생성할 수 없습니다.' }); continue; }
      const C = arrsIn(X, L.dep - 40 * H, L.dep - SMIN).filter(l => baseOf[l.from]).reverse(); let ok = null;
      for (const c0 of C) { const dh = Object.assign({}, c0, { dh: 1 }), b = baseOf[dh.from], same = L.dep - dh.arr <= sitMax(X) ? mkDuty([dh, L], 'basic') : null;
        if (same) { /* 같은 근무로 이어 기지까지 */ const full = fwd(L, b).map(c => mkDuty([dh].concat(c.C), 'basic')).find(z => z && legal([z], dh.from)); if (full) { ok = { T: [full], base: b, home: dh.from }; break; } if (legal([same], dh.from)) { ok = { T: [same], base: b, home: dh.from }; break; } }
        const d0 = mkDuty([dh], 'basic'); if (d0 && d0.e + restAfter(d0) <= d.s) { const T = homeFrom([d0], L, b, 1); if (T) { ok = { T, base: b, home: dh.from }; break; } if (legal([d0, d], dh.from)) { ok = { T: [d0, d], base: b, home: dh.from }; break; } } }
      if (ok) commit(ok.T, ok.base, ok.home, { pos: { kind: 'dh', to: X } });
      else { const b = opt.defBase || Object.keys(cfg.bases)[0], c = fwd(L, b)[0]; commit([c && legal([c.d], L.from) ? c.d : d], '', L.from, { pos: { kind: 'gnd', to: X } }); } }
    /* 결과 정리: 창에 걸린 로테이션만. 베이스 밖에서 끝나면 우리 편 편승으로 복귀(없으면 복귀 이동 표시) */
    const out = [], codes = new Set();
    for (const P of rots) {
      let all = P.duties.flatMap(d => d.legs), op = all.filter(l => !l.dh); const f0 = op[0]; if (!op.some(l => l.dep >= from && l.dep < to)) continue;
      if (!P.base) P.base = opt.defBase || Object.keys(cfg.bases)[0];
      const lastD = P.duties[P.duties.length - 1], lastTo = all[all.length - 1].to;
      if (baseOf[lastTo] !== P.base) { const t0 = lastD.e + restAfter(lastD), h = depsIn(lastTo, lastD.legs[lastD.legs.length - 1].arr + SMIN, lastD.e + 60 * H).find(l => baseOf[l.to] === P.base && (l.dep - show(l) >= t0 || (l.dep - lastD.legs[lastD.legs.length - 1].arr <= sitMax(lastTo) && mkDuty(lastD.legs.concat([Object.assign({}, l, { dh: 1 })]), 'basic'))));
        if (h) { const dh = Object.assign({}, h, { dh: 1 }); if (h.dep - show(h) >= t0) P.duties.push(mkDuty([dh], 'basic')); else P.duties[P.duties.length - 1] = mkDuty(lastD.legs.concat([dh]), 'basic'); P.posOut = { kind: 'dh', from: lastTo, ok: 1 }; } else P.posOut = { kind: 'gnd', from: lastTo }; all = P.duties.flatMap(d => d.legs); }
      let code = f0.fl + '-' + ymd(f0.dep, tzMap[f0.from] == null ? cfg.tz : tzMap[f0.from]).slice(5).replace('-', ''); if (codes.has(code)) code = f0.fl + f0.from + code.slice(code.indexOf('-')); codes.add(code);
      const fl = P.duties.filter(d => d.kind === 'flt'), ftH = fl.reduce((s, d) => s + d.ft, 0), mx = Math.max(...op.map(l => (l.arr - l.dep) / H)), dom = op.every(l => l.dom);
      const cat = dom ? 'dom' : mx < 4 ? 'reg' : mx < 7 ? 'mid' : 'lh', outs = []; for (const l of op) for (const ap of [l.from, l.to]) if (baseOf[ap] !== P.base && !outs.includes(ap)) outs.push(ap);
      const comp = fl.some(d => d.comp !== 'C1F1') ? cfg.aug : 'C1F1', m = /^C(\d)(?:F(\d))?/.exec(comp), ex = Math.max(0, ...fl.filter(d => d.cab !== 0).map(d => d.ccExtra)), seats = Math.max(...fl.filter(d => d.cab !== 0).map(d => d.seats), 0), anyCab = fl.some(d => d.cab !== 0);
      const cab = anyCab ? Math.max(1, Math.ceil(seats / cfg.ccPer)) + ex + (cfg.ccAdd[cat] || 0) : 0, ferL = op.filter(l => l.fer), fer = ferL.length ? { all: ferL.length === op.length ? 1 : 0, fp: [...new Set(ferL.map(l => l.fp))] } : null;
      out.push({ code, base: P.base, home: P.home, fleet: f0.fleet, acType: f0.ty, cat, rk: outs.slice(0, 12).join('-') || P.base, s: P.duties[0].s, e: P.duties[P.duties.length - 1].e, ft: ftH, days: dayNo(P.duties[P.duties.length - 1].e - 1, cfg.tz) - dayNo(P.duties[0].s, cfg.tz) + 1,
        need: Object.assign({ CAP: +m[1], FO: +(m[2] || 0) }, cab ? { PUR: 1, CC: cab - 1 } : {}), fer, pos: P.pos || null, posOut: P.posOut || null, bad: P.bad || '', chk: !opt.defBase && !op.some(l => baseOf[l.from] || baseOf[l.to]) ? '이동 확인 필요 — 베이스 공항과 연결되는 운항편이 없습니다.' : '',
        duties: P.duties.map((d, i) => ({ code: P.duties.length > 1 ? code + '/' + (i + 1) : code, kind: d.kind, s: d.s, e: d.e, ft: d.ft, comp: d.kind === 'flt' ? d.comp : '', restCls: d.restCls, ccExtra: d.ccExtra, acType: d.ty, legs: d.legs.map(l => Object.assign({ fl: l.fl, k: l.k, dep: l.dep, arr: l.arr, from: l.from, to: l.to, dh: l.dh ? 1 : 0 }, !l.dh && l.ty ? { ty: l.ty } : {}, !l.dh && l.seats0 ? { seat: l.seats0 } : {}, l.fer ? { fer: 1, fp: l.fp, fcc: l.fcc ? 1 : 0 } : {})) })) });
    }
    out.sort((a, b) => a.s - b.s || (a.code < b.code ? -1 : 1));
    return out;
  }

  /* ───────── 2. 자택 대기 로테이션 ───────── 그날 그 베이스 · 자격 묶음에서 출발하는 로테이션 수에 맞춰 오전 · 오후 대기 조 */
  function standbyGen(rots, cfgIn, opt) {
    opt = opt || {}; const cfg = config(cfgIn), tz = cfg.tz, G = {}, out = [];
    /* W546-05: 운항 대기는 로테이션 수, 객실 대기는 객실이 타는 로테이션 수로 따로 — 페리만(객실 없음)이면 객실 대기 없음 */
    for (const r of rots) { if (r.kind === 'hsb' || r.s < (opt.from == null ? -Infinity : opt.from) || r.s >= (opt.to == null ? Infinity : opt.to)) continue; const k = dayNo(r.s, tz) + '|' + r.base + '|' + r.fleet + '|' + (hourOf(r.s, tz) < 12 ? 'A' : 'P'), g = G[k] = G[k] || { f: 0, c: 0 }; g.f++; if ((r.need.PUR || 0) + (r.need.CC || 0) > 0) g.c++; }
    for (const k of Object.keys(G).sort()) { const [dn, base, fleet, ap] = k.split('|'), n = Math.max(cfg.sby.min, Math.ceil(G[k].f / cfg.sby.per)), nc = G[k].c ? Math.max(cfg.sby.min, Math.ceil(G[k].c / cfg.sby.per)) : 0, w = ap === 'A' ? cfg.sby.am : cfg.sby.pm, d0 = +dn * D - tz * H, s = d0 + w[0] * H, e = d0 + w[1] * H;
      const code = 'SB' + base + fleet.slice(0, 2) + ymd(s, tz).slice(5).replace('-', '') + ap;
      out.push({ code, kind: 'hsb', base, home: '', fleet, acType: '', cat: 'sby', rk: 'SBY', s, e, ft: 0, days: 1, need: Object.assign({ CAP: n, FO: n }, nc ? { PUR: nc, CC: 2 * nc } : {}), pos: null, posOut: null, bad: '', duties: [{ code, kind: 'hsb', s, e, ft: 0, comp: '', restCls: 0, ccExtra: 0, acType: '', legs: [] }] }); }
    return out;
  }

  /* ───────── 3. 필요 인원 ───────── 베이스 · 자격 묶음 · 자리별: 승무시간 기준과 근무일 기준 가운데 큰 쪽 × (1 + 예비율) */
  function sizing(rots, cfgIn, opt) {
    opt = opt || {}; const cfg = config(cfgIn), from = opt.from == null ? -Infinity : opt.from, to = opt.to == null ? Infinity : opt.to, G = {}; let span = 0;
    for (const r of rots) { if (r.kind === 'hsb' || r.s < from || r.s >= to) continue; span = Math.max(span, r.e);
      for (const pos of ['CAP', 'FO', 'PUR', 'CC']) { const n = r.need[pos] || 0; if (!n) continue; const job = pos === 'CAP' || pos === 'FO' ? 'fc' : 'cc', k = r.base + '|' + (job === 'fc' ? r.fleet : '*') + '|' + pos, g = G[k] = G[k] || { base: r.base, fleet: job === 'fc' ? r.fleet : '*', pos, job, ft: 0, days: 0, n: 0 }; g.ft += r.ft * n; g.days += r.days * n; g.n += n; } }
    const first = Math.min(...rots.filter(r => r.s >= from && r.s < to).map(r => r.s)), months = opt.months || Math.max(0.2, (Math.min(to, span) - Math.max(from, first)) / (30.4 * D));
    return Object.values(G).map(g => { const byFt = g.ft / months / cfg.target[g.job], byDays = g.days / months / cfg.workDays, need = Math.ceil(Math.max(byFt, byDays) * (1 + cfg.reserve)); return Object.assign(g, { byFt: Math.round(byFt * 10) / 10, byDays: Math.round(byDays * 10) / 10, need }); }).sort((a, b) => (a.base < b.base ? -1 : a.base > b.base ? 1 : 0) || (a.fleet < b.fleet ? -1 : a.fleet > b.fleet ? 1 : 0) || ['CAP', 'FO', 'PUR', 'CC'].indexOf(a.pos) - ['CAP', 'FO', 'PUR', 'CC'].indexOf(b.pos));
  }

  /* ───────── 4. 자동 배정 ─────────
     in: { rots, crew:[{uid, job, rank, base, types, on}], busy:{uid:[근무]}, hist:{uid:{ft, rk:{}, early, night, wkend, sby}}, fixed:{로테이션 code:{pos:[uid]}}, from, to, callout }
     반드시 지킴: 자격(직군 · 등급 · 기종) · 베이스 · 겹침 · 승인된 휴가/사전 배정(busy) · CREWR 규정 · 달 최소 휴무 · 연속 근무 상한 · 달 승무시간 상한
     균형(점수가 낮은 사람부터): 달 승무시간(목표 대비) · 지난 달들의 편차 · 같은 노선 투입 횟수(기대 횟수 대비) · 근무일 · 이른 출근 · 야간 · 주말 · 대기 횟수 */
  function rosterInit(inp, cfgIn, opt) {
    opt = opt || {}; const cfg = config(cfgIn), rules = CREWR.config(opt.rules || ENV().rules || {}), tz = cfg.tz, baseOf = invert(cfg.bases), fleetOf = invert(cfg.fleets), FILL = opt.fill || ENV().fill || { CAP: ['CAP'], FO: ['FO'], PUR: ['PUR'], CC: ['CC', 'PUR'] };
    const mLo = inp.from == null ? -Infinity : dayNo(inp.from, tz), mHi = inp.to == null ? Infinity : dayNo(inp.to, tz);
    const grp = b => baseOf[b] || b, known = opt.known == null ? (inp.from || 0) - 40 * D : opt.known;
    const ymOf = d => d.ym || ymd(d.s, tz).slice(0, 7);
    const P = {}, list = [];
    for (const c of inp.crew) { if (c.on === 0) continue; const h = (inp.hist || {})[c.uid] || {}, fl = new Set((c.types || []).map(t => fleetOf[t] || t));
      const p = { uid: c.uid, job: c.job, rank: c.rank, base: grp(c.base || ''), rawBase: c.base || '', fleets: fl, anyType: c.job === 'cc' && !fl.size, q: c.q || [], duties: [], ft: 0, mft: {}, cap: c.cap > 0 ? c.cap : 0, aw: (c.away || []).filter(a => a && a[1] > a[0]), days: new Set(), inM: 0, rk: {}, n: 0, early: 0, night: 0, wkend: 0, sby: 0, h, bad: null, per: { id: c.uid, role: c.job === 'cc' ? 'cc' : 'fc', base: c.base || '', quals: [] } };
      for (const d of ((inp.busy || {})[c.uid] || [])) addDuty(p, Object.assign({ fixed: 1 }, d), null);
      P[c.uid] = p; list.push(p); }
    function addDuty(p, d, rot) { let i = p.duties.length; while (i > 0 && p.duties[i - 1].s > d.s) i--; p.duties.splice(i, 0, d);
      if (d.kind === 'flt') { const k = ymOf(d); p.mft[k] = (p.mft[k] || 0) + (rot ? d.ftH || 0 : (d.legs || []).filter(l => !l.dh).reduce((s, l) => s + l.arr - l.dep, 0) / H); }   /* W490-07: 보직자 월 한도는 달마다 따로(서버 crMonFt와 같게) */
      if (d.kind !== 'off' && d.kind !== 'lv' && d.kind !== 'hsb') for (let n = dayNo(d.s, tz); n <= dayNo(d.e - 1, tz); n++) if (!p.days.has(n)) { p.days.add(n); if (n >= mLo && n < mHi) p.inM++; }
      if (rot) { p.n++; p.ft += rot.kind === 'hsb' ? 0 : d.ftH || 0; } else if (d.kind === 'flt' && d.s >= (inp.from || 0) && d.s < (inp.to || Infinity)) p.ft += (d.legs || []).filter(l => !l.dh).reduce((s, l) => s + l.arr - l.dep, 0) / H; }
    const baseKeys = p => { p.bad = new Set(CREWR.checkPerson(p.per, p.duties, rules, { tz: opt.tz || {}, known }).findings.filter(f => f.sev === 'v').map(f => f.code + '|' + f.duty)); };
    /* 그룹 평균(지난 달들의 편차 계산용) */
    const HA = {}; for (const p of list) { const k = p.job + '|' + p.rank, a = HA[k] = HA[k] || { s: 0, n: 0 }; if (p.h.ft != null) { a.s += p.h.ft; a.n++; } }
    /* 3.207.0 형평성 장부: inp.led = { v:{uid:[ft, wk, ne, lay]}, av:{uid:재직 비율}, hol:Set } — 지난 2개월 누적에 이 달 몫을 더해 3개월 누적을 고르게. 주지 않으면 예전 기준(hist) */
    const LD = CREWR.LED; if (inp.led) for (const p of list) { p.av = Math.max(LD.MINAV, (inp.led.av || {})[p.uid] == null ? 1 : inp.led.av[p.uid]); p.lg = p.base + '|' + p.rank + '|' + (p.job === 'fc' ? [...p.fleets].sort().join('+') : ''); { const w = (inp.led.w || {})[p.uid]; p.wd = new Set((inp.led.wish || {})[p.uid] || []); p.wf = 1 + (w && w[0] > 0 ? w[1] / w[0] : 0); } p.lv = ((inp.led.v || {})[p.uid] || [0, 0, 0, 0]).slice(); const L = p.duties.filter(d => ['flt', 'dh', 'gnd', 'asb', 'hsb'].includes(d.kind) && d.s >= (inp.from || 0) && d.s < (inp.to || Infinity)); p.od = new Map(); for (const d of L) offDays({ tz, inp }, d).forEach(n => p.od.set(n, (p.od.get(n) || 0) + 1)); if (L.length) LD.sum(L.map(ledD), { tz, hol: inp.led.hol, grp, base: p.base }).forEach((x, i) => p.lv[i] += x); }
    for (const p of list) { const a = HA[p.job + '|' + p.rank]; p.hdev = p.h.ft != null && a.n ? (p.h.ft - a.s / a.n) / cfg.target[p.job === 'cc' ? 'cc' : 'fc'] : 0; }
    const by = { fc: list.filter(p => p.job === 'fc'), cc: list.filter(p => p.job === 'cc') };
    return { cfg, rules, tz, P, list, by, FILL, grp, known, addDuty, ymOf, baseKeys, opt, inp, mLo, mHi, fleetOf, baseOf, exp: {}, out: { asg: [], open: [] } };
  }
  /* 3.179.2 체류 중(베이스 밖에서 돌아오는 편을 기다리는 사이)인지 — 근무 목록 L에서 시각 순서로 i번째 앞뒤 구간을 봄. 그 사이에는 자택 대기나 다른 근무를 넣지 않음 */
  function layAt(L, i, base, g) { let a = i - 1, z = i; while (a >= 0 && !(L[a].legs || []).length) a--; while (z < L.length && !(L[z].legs || []).length) z++; if (a < 0 || z >= L.length) return ''; const at = L[a].legs[L[a].legs.length - 1].to, nx = L[z].legs[0].from; return g(at) !== base && g(at) === g(nx) ? at : ''; }
  /* 장부 계산용으로 줄인 근무 */
  function ledD(d) { const L = d.legs || []; return { kind: d.kind, s: d.s, e: d.e, ft: d.ftH != null ? d.ftH : d.kind === 'flt' ? L.filter(l => !l.dh).reduce((x, l) => x + l.arr - l.dep, 0) / H : 0, f: L.length ? L[0].from : '', t: L.length ? L[L.length - 1].to : '' }; }
  /* 이 로테이션의 장부 값 [승무시간, 휴일 근무일, 야간, 체류]과 휴일에 걸친 날 번호. 근무를 나눈 작은 묶음은 본래 로테이션의 값을 이어받지 않게 객체마다 따로 기억(GPT PR 20 · P2-1) */
  const LC = new WeakMap(), UC = new WeakMap();
  function ledRot(S, R) { let c = LC.get(R); if (!c) { const o = { tz: S.tz, hol: S.inp.led.hol, grp: S.grp, base: R.base }, days = new Set(); for (const d of R.duties) offDays(S, d).forEach(n => days.add(n)); LC.set(R, c = { v: CREWR.LED.sum(R.duties.map(d => ledD(Object.assign({ ftH: d.kind === 'flt' ? d.ft || 0 : 0 }, d))), o), days: [...days] }); } return c; }
  const offDays = (S, d) => { const L = []; for (let n = CREWR.LED.day(d.s, S.tz); n <= CREWR.LED.day(d.e - 1, S.tz); n++) if (CREWR.LED.off(n, S.inp.led.hol)) L.push(n); return L; };
  const ledAdd = (S, R) => ledRot(S, R).v;
  /* 사람마다 다른 값: 같은 날 이미 근무가 있으면 휴일 근무일은 늘지 않음(GPT PR 20 · P2-2). p.od = 휴일 날 번호 → 그날 근무 수. have = 0 지금 맡지 않음(맡으면 늘어날 값) · 1 이미 맡음(떼면 줄어들 값) */
  const ledFor = (S, p, R, have) => { const c = ledRot(S, R); let n = 0; for (const d of c.days) if ((p.od.get(d) || 0) === have) n++; return [c.v[0], n, c.v[2], c.v[3]]; };
  const ledDay = (p, d, k) => { const c = p.od.get(d) || 0; if (k > 0 ? !c : c === 1) p.lv[1] += k; p.od.set(d, Math.max(0, c + k)); };
  const ledPut = (S, p, R, k) => { const c = ledRot(S, R); [0, 2, 3].forEach(i => p.lv[i] += k * c.v[i]); c.days.forEach(d => ledDay(p, d, k)); };
  /* 장부 부담 = 이 로테이션이 늘리는 항목들에서 그 사람의 누적 ÷ 그룹의 1인당 예상 누적. 늘리는 몫이 큰 항목일수록 크게 반영(누적 차이의 제곱합을 가장 적게 늘리는 사람이 가장 낮음) */
  function ledCost(S, p, a) { const E = S.ledE[p.lg]; let u = 0, w = 0; for (let i = 0; i < 4; i++) { if (!(a[i] > 0)) continue; const k = a[i] / E[i]; u += k * (p.lv[i] + a[i] / 2) / (E[i] * p.av); w += k; } return w ? u / w : p.lv[0] / (E[0] * p.av); }
  /* 3.208.0 희망 휴무: 이 로테이션 기간(체류 포함)에 든 희망일 수. 지키지 못한 비율이 높았던 사람(wf 1 ~ 2)의 희망을 먼저 */
  const wishHit = (p, R, tz) => { if (!p.wd || !p.wd.size) return 0; let n = 0; if (R.e - R.s > 8 * D) { const S = new Set(); for (const d of R.duties) for (let x = dayNo(d.s, tz); x <= dayNo(d.e - 1, tz); x++) S.add(x); for (const x of S) if (p.wd.has(x)) n++; } else for (let x = dayNo(R.s, tz); x <= dayNo(R.e - 1, tz); x++) if (p.wd.has(x)) n++; return n; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  /* 로테이션 한 개 배정. 반환: 채운 수 */
  /* W543-01: 근무마다 빈 자리가 다르면(R.left = 근무 번호 → 자리별 남은 수) 자리마다 실제로 맡을 근무만 모아 작은 로테이션으로 나눠 배정.
     겹침 · 휴식 · 비행시간 · 회사 한도 · 통계를 그 근무들로만 계산(이미 찬 근무는 넣지 않음). asg에 sub(묶음 키) · didx(근무 번호들)를 남김 */
  /* W543-01: 근무마다 빈 자리가 다르면(R.left = 근무 번호 → 자리별 남은 수) 자리마다 실제로 맡을 근무만 모아 작은 로테이션(묶음)으로 나눠 배정.
     겹침 · 휴식 · 비행시간 · 회사 한도 · 통계를 그 근무들로만 계산(이미 찬 근무는 넣지 않음). asg에 sub(묶음 키) · didx(근무 번호들)를 남김.
     W544-01: 묶음 자격은 맡을 근무 각각의 기종(_fleets)을 모두 갖춘 사람만. W544-02: 묶음 전체를 맡을 사람이 없으면 남은 자리를 기종이 같은 연속 구간 → 근무 하나씩으로 나눠 다시 찾음 */
  function subMk(S, R, idx, need) { const D = idx.map(i => R.duties[i]), fo = S && S.fleetOf || {}, F = [...new Set(D.map(d => d.acType ? fo[d.acType] || d.acType : R.fleet).filter(Boolean))];
    return Object.assign({}, R, { duties: D, s: D[0].s, e: D[D.length - 1].e, ft: D.reduce((a, d) => a + (d.ft || 0), 0), need, _sub: idx.join(',') + '#' + (S._subN = (S._subN || 0) + 1), _didx: idx, _root: R._root || R, _fleets: F.length ? F : [R.fleet] }); }
  function subRots(S, R, L) { const G = {};
    for (const pos of ['CAP', 'FO', 'PUR', 'CC']) { if (!(R.need[pos] > 0)) continue; const lf = R.duties.map(d => (L[d.code] || {})[pos]), mx = Math.max(0, ...lf.map(v => v == null ? R.need[pos] : v));
      for (let k = 0; k < mx; k++) { const idx = []; lf.forEach((v, i) => { if ((v == null ? R.need[pos] : v) > k) idx.push(i); }); const key = idx.join(','), g = G[key] || (G[key] = { idx, need: {} }); g.need[pos] = (g.need[pos] || 0) + 1; } }
    return Object.values(G).map(g => subMk(S, R, g.idx, g.need)); }
  /* W545-01: 묶음 경계는 로테이션 시작 · 끝이거나 베이스(출발 · 도착 공항이 그 베이스)여야 함 — 베이스 밖에서 사람이 바뀌면 이동(편승 · 지상 이동)이 필요하므로 자동 배정하지 않고 「이동 확인 필요」로 남김 */
  function atBase(S, R, i, end) { const L = R.duties[i].legs || []; if (!L.length) return true; const ap = end ? L[L.length - 1].to : L[0].from, bo = S.baseOf || {}; return (bo[ap] || ap) === R.base; }
  function subOk(S, R0, ix) { const n = R0.duties.length; for (let k = 0; k < ix.length; k++) { const a = ix[k], st = k === 0 || ix[k - 1] !== a - 1, en = k === ix.length - 1 || ix[k + 1] !== a + 1;
      if (st && a > 0 && !atBase(S, R0, a, 0)) return false; if (en && a < n - 1 && !atBase(S, R0, a, 1)) return false; } return true; }
  /* W544-02 · W545-01: 묶음 전체를 맡을 사람이 없을 때 나누는 곳은 베이스에 돌아온 사이만 — 먼저 기종이 바뀌거나 떨어진 곳, 그다음 베이스 사이마다. 나눌 곳이 없으면 [] */
  function subSplit(S, R, G) { const fo = S.fleetOf || {}, fl = i => { const d = R.duties[i]; return d.acType ? fo[d.acType] || d.acType : R.fleet; }, ix = G._didx;
    const cut = pred => { const out = [[ix[0]]]; for (let k = 0; k + 1 < ix.length; k++) { if (atBase(S, R, ix[k], 1) && atBase(S, R, ix[k + 1], 0) && pred(k)) out.push([ix[k + 1]]); else out[out.length - 1].push(ix[k + 1]); } return out; };
    let P = cut(k => fl(ix[k]) !== fl(ix[k + 1]) || ix[k + 1] !== ix[k] + 1); if (P.length > 1) return P;
    P = cut(() => true); return P.length > 1 ? P : []; }
  const rdOf = R => R.duties.map((d, i) => ({ id: R.code + '#' + i, kind: d.kind, s: d.s, e: d.e, legs: (d.legs || []).map(l => ({ dep: l.dep, arr: l.arr, from: l.from, to: l.to, dh: l.dh ? 1 : 0 })), comp: d.comp || '', restCls: d.restCls || 0, ccExtra: d.ccExtra || 0, acType: d.acType || '', ftH: d.ft || 0, ym: d.ym || '' }));
  function rosterOne(S, R) {
    if (R.left && !R._sub) { let n = 0;
      /* 근무별 남은 자리 = 처음 빈 자리 − 이 로테이션에 이미 넣은 배정(1차 · 2차 어디서 넣었든 didx 근무마다) */
      const rem = {}; R.duties.forEach(d => { rem[d.code] = {}; for (const pos of ['CAP', 'FO', 'PUR', 'CC']) { const v = ((R.left || {})[d.code] || {})[pos]; rem[d.code][pos] = v == null ? (R.need[pos] || 0) : v; } });
      for (const a of S.out.asg) if (a.rot === R.code && a.didx) a.didx.forEach(i => { const d = R.duties[i]; if (d && rem[d.code]) rem[d.code][a.pos] = Math.max(0, (rem[d.code][a.pos] || 0) - 1); });
      const Q = subRots(S, R, rem);
      while (Q.length) { const G = Q.shift();
        /* W546-01: 경계가 베이스 밖인 묶음은 먼저 떨어진 구간 · 베이스 사이로 나눠 하나씩 검사 — 베이스 왕복 근무는 채우고 베이스 밖에서 끊기는 구간만 「이동 확인 필요」 */
        if (G._didx.length > 1 && !subOk(S, R, G._didx)) { const ix = G._didx, P = [[ix[0]]]; for (let k = 0; k + 1 < ix.length; k++) { if (ix[k + 1] !== ix[k] + 1 || (atBase(S, R, ix[k], 1) && atBase(S, R, ix[k + 1], 0))) P.push([ix[k + 1]]); else P[P.length - 1].push(ix[k + 1]); }
          if (P.length > 1) { Q.unshift(...P.map(idx => subMk(S, R, idx, Object.assign({}, G.need)))); continue; } }
        n += rosterOne(S, G);
        const op = S.out.open.filter(o => o.rot === R.code && o.sub === G._sub); if (!op.length || G._didx.length < 2) continue;
        /* 이 묶음을 통째로 맡을 사람이 없음 → 남은 자리만 더 작은 묶음으로(베이스에 돌아온 사이에서만 — 기종 구간, 그다음 베이스 사이마다). 나눌 곳이 없으면 그대로 미배정 */
        const P = subSplit(S, R, G); if (!P.length) { if (G._fleets.length > 1) op.forEach(o => { o.mv = 1; o.why = { move: 1 }; }); continue; }   /* 기종이 섞였는데 베이스 밖에서만 나눌 수 있음 → 이동 확인 필요 */
        S.out.open = S.out.open.filter(o => !op.includes(o)); const need = {}; op.forEach(o => need[o.pos] = (need[o.pos] || 0) + o.n);
        for (const idx of P) Q.push(subMk(S, R, idx, Object.assign({}, need))); }
      return n; }
    if (R._sub && R._root && !subOk(S, R._root, R._didx)) { for (const pos of ['CAP', 'FO', 'PUR', 'CC']) if (R.need[pos] > 0) S.out.open.push({ rot: R.code, pos, n: R.need[pos], ln: R.need[pos] * R.duties.length, s: R.s, base: R.base, fleet: R.fleet, why: { move: 1 }, mv: 1, sby: 0, sub: R._sub, didx: R._didx }); return 0; }
    const { cfg, rules, tz, FILL, inp, ymOf } = S, W = cfg.w, isSby = R.kind === 'hsb', mdays = S.mdays || 30, fixed = R._sub ? {} : (inp.fixed || {})[R.code] || {};
    const rd = rdOf(R);
    const d0 = dayNo(R.s, tz), d1 = dayNo(R.e - 1, tz), early = hourOf(R.s, tz) < 6 ? 1 : 0, night = R.duties.some(d => { const h = hourOf(d.e, tz); return h < 5 || h >= 23; }) ? 1 : 0, wk = [0, 6].includes(new Date(R.s + tz * H).getUTCDay()) ? 1 : 0;
    const RD = []; { const st = new Set(); for (const d of R.duties) for (let n = dayNo(d.s, tz); n <= dayNo(d.e - 1, tz); n++) st.add(n); RD.push(...[...st].sort((a, b) => a - b)); }
    const RDs = new Set(RD);   /* W512-01: 로테이션이 실제로 근무하는 날만(떨어진 근무 사이를 연속으로 세지 않음) */
    const restOf = (role, d) => d.kind !== 'flt' ? (d.kind === 'hsb' ? 0 : (rules[role].pre || 0) * H) : (role === 'fc' ? CREWR.restNeed(rules.fc.rest, ((d.fdpE || Math.max(d.s, ...(d.legs || []).map(l => l.arr))) - d.s) / H) : CCROW(rules, d.ccExtra | 0).rest) * H;
    const gapR = []; for (let i = 0; i + 1 < rd.length; i++) if (rd[i].legs.length && S.grp(rd[i].legs[rd[i].legs.length - 1].to) !== R.base) gapR.push([rd[i].e, rd[i + 1].s]);
    const BAN = (inp.ban || {})[R.code] || null /* 3.209.0 부분 재편성: 이 로테이션에서 해제한 사람은 같은 자리에 다시 배정하지 않음 */, LA = inp.led ? ledAdd(S, R) : null, RQ = (S.opt && S.opt.reqs) || ENV().reqs || []; let filled = 0; const taken = new Set(Object.values(fixed).flat()), mine = R._sub ? [] : S.out.asg.filter(a => a.rot === R.code), relax = !!S.relax && !isSby; mine.forEach(a => taken.add(a.uid));   /* 3.105.0 2차(완화) 배정: 1차에서 이 로테이션에 이미 넣은 사람 · 자리는 빼고 */
    for (const pos of ['CAP', 'FO', 'PUR', 'CC']) {
      let need = (R.need[pos] || 0) - (fixed[pos] || []).length - mine.filter(a => a.pos === pos).length; if (need <= 0 || (S.only && S.only.pos !== pos)) continue; if (S.only) need = 1; const job = pos === 'CAP' || pos === 'FO' ? 'fc' : 'cc', ranks = FILL[pos] || [pos], why = { qual: 0, busy: 0, rest: 0, cap: 0, rule: 0 };
      const ek = job + '|' + pos + '|' + R.base + '|' + R.rk, exp = S.exp[ek] || 1, C = [], QF = R._fleets || [R.fleet], q1 = QF.length === 1 ? QF[0] : null;   /* W545-03: 자격 기종 배열은 후보 반복 밖에서 한 번 */
      for (const p of S.by[job]) {
        if (!ranks.includes(p.rank) || taken.has(p.uid) || (S.only && S.only.uid && S.only.uid !== p.uid) || (BAN && BAN.has(p.uid))) continue;
        const cross = p.base !== R.base; if (cross && !(cfg.crossBase || S.opt.crossBase)) continue;   /* W546-02: 베이스부터 거름 — 다른 베이스 인원이 「자격」 사유로 세어지지 않게 */
        if (!isSby || job === 'fc') { if (!(p.anyType || (q1 !== null ? p.fleets.has(q1) : QF.every(f => p.fleets.has(f))))) { why.qual++; continue; } }
        if (RQ.length && !isSby && R.duties.some(d => d.kind === 'flt' && CREWR.reqMiss(RQ, d, pos, p.q).length)) { why.qual++; continue; }   /* 3.202.0 자격 요건 관리: 그 자리에 꼭 필요한 자격이 없는 사람 */
        /* 겹침 · 앞뒤 휴식(빠른 점검) */
        /* W514-02: 로테이션 전체 기간이 아니라 근무 하나하나로 겹침 · 앞뒤 휴식 점검(떨어진 근무 사이의 다른 근무는 허용) */
        const L = p.duties, hit = new Map(), used = new Set(); let bad = '', lf = null;   /* W516-03: 대기 호출은 근무마다(근무 번호 → 그 근무와 겹치는 대기) */
        const canS = x => S.opt.callout && x.kind === 'hsb' && !x.fixedHard;
        if (gapR.length && L.some(x => gapR.some(g => x.s >= g[0] && x.s < g[1]))) { why.busy++; continue; }   /* 이 로테이션의 체류 중에 이미 다른 근무(대기 포함)가 있음 */
        for (let di = 0; di < R.duties.length; di++) { const d = R.duties[di];
          if (d.kind === 'flt') lf = d;
          if (p.aw.length && p.aw.some(a => a[1] > d.s && a[0] < d.e)) { bad = 'busy'; break; }   /* 3.49.0 인사 변동: 입사 전 · 휴직 · 퇴직 · 정직 기간은 배정하지 않음 */
          let lo = 0, hi = L.length; while (lo < hi) { const m = (lo + hi) >> 1; if (L[m].s < d.s) lo = m + 1; else hi = m; } const i = lo, prev = L[i - 1], next = L[i]; if (layAt(L, i, p.base, S.grp)) { bad = 'busy'; break; }
          if (prev && prev.e > d.s) { if (canS(prev) && !hit.has(di)) { hit.set(di, prev); used.add(prev); } else { bad = 'busy'; break; } }
          if (next && next.s < d.e) { if (canS(next) && (!hit.has(di) || hit.get(di) === next) && !(L[i + 1] && L[i + 1].s < d.e)) { hit.set(di, next); used.add(next); } else { bad = 'busy'; break; } }
          let a = i - 1, z = i; while (a >= 0 && used.has(L[a])) a--; while (z < L.length && used.has(L[z])) z++; const pv = L[a], nx = L[z];
          if (!isSby) { if ((pv && pv.e + restOf(p.per.role, pv) > d.s) || (nx && lf && d.e + restOf(p.per.role, lf) > nx.s)) { bad = 'rest'; break; } }
          else if (prev && prev.kind === 'flt' && prev.e + restOf(p.per.role, prev) > d.s) { bad = 'rest'; break; }
        }
        const sbyHit = used.size ? [...used] : null, sbys = used.size ? R.duties.map((_, di) => hit.has(di) ? hit.get(di).id || '' : '') : null;
        if (bad) { why[bad]++; continue; }
        /* 달 상한: 승무시간 · 휴무일 · 연속 근무 — 2차(relax)에서는 회사 기준(달 승무시간 상한 · 최소 휴무 · 연속 근무)을 넘어도 후보로 두고 예외로 기록. 법정 규정 · 휴식 · 겹침 · 자격 · 휴가 · 보직자 한도는 그대로 */
        const ex = [];
        if (!isSby) { const add = {}; for (const d of rd) if (d.kind === 'flt') add[ymOf(d)] = (add[ymOf(d)] || 0) + (d.ftH || 0);
          /* W542-02: 회사 달 승무시간 상한도 보직자 한도처럼 달마다 — 그 달 누계 + 그 달에 들어가는 비행시간만(달을 걸친 로테이션) */
          if (Object.keys(add).some(k => (p.mft[k] || 0) + add[k] > cfg.ftCap[job] + 1e-9)) { if (!relax) { why.cap++; continue; } ex.push('ft'); }
          if (p.cap) { if (Object.keys(add).some(k => (p.mft[k] || 0) + add[k] > p.cap + 1e-9)) { why.cap++; continue; } }   /* 3.49.0 · W490-07: 보직자 월 편성 한도 — 달을 걸친 근무는 달마다 나눠서 */
          let addD = 0; for (const n of RD) if (n >= S.mLo && n < S.mHi && !p.days.has(n)) addD++; if (S.monthDays && p.inM + addD > S.monthDays - cfg.minOff) { if (!relax) { why.cap++; continue; } ex.push('off'); }
          const has = n => p.days.has(n) || RDs.has(n); let over = false; for (const n0 of RD) { let a = n0, b = n0; while (has(a - 1)) a--; while (has(b + 1)) b++; if (b - a + 1 > cfg.maxConsec) { over = true; break; } } if (over) { if (!relax) { why.cap++; continue; } ex.push('consec'); } }   /* W514-01: 새 근무일이 속한 연속 구간 전체(앞 · 뒤 기존 근무 포함)를 셈 */
        const tgt = cfg.target[job], hr = (p.h.rk || {})[R.rk] || 0;
        const cost = LA ? W.wish * wishHit(p, R, tz) * p.wf + W.led * ledCost(S, p, ledFor(S, p, R, 0)) + W.ledFt * p.ft / tgt + W.days * p.inM / mdays + (isSby ? W.sby * (p.sby + 0.5 * (p.h.sby || 0)) : W.route * ((p.rk[R.rk] || 0) + 0.5 * hr) / exp + (cross ? W.cross : 0) - (sbyHit ? 1000 : 0)) + hash(p.uid + R.code) * 0.01 : isSby ? W.sby * (p.sby + 0.5 * (p.h.sby || 0)) + W.ft * p.ft / tgt + W.days * p.inM / mdays + hash(p.uid + R.code) * 0.01
          : W.ft * (p.ft + R.ft) / tgt + W.hist * p.hdev + W.route * ((p.rk[R.rk] || 0) + 0.5 * hr) / exp + W.days * p.inM / mdays + W.early * early * (p.early + 0.5 * (p.h.early || 0)) + W.night * night * (p.night + 0.5 * (p.h.night || 0)) + W.wkend * wk * (p.wkend + 0.5 * (p.h.wkend || 0)) + (cross ? W.cross : 0) - (sbyHit ? 1000 : 0) + hash(p.uid + R.code) * 0.01;
        C.push({ p, cost: cost + ex.length * 5, sbyHit, sbys, ex });   /* 2차: 예외가 적은 사람부터 */
      }
      C.sort((a, b) => a.cost - b.cost);
      for (let k = 0; k < C.length && need > 0; k++) { const { p, sbyHit, sbys, ex } = C[k];
        if (!isSby) { if (!p.bad) S.baseKeys(p); const L = (sbyHit ? p.duties.filter(d => !sbyHit.includes(d)) : p.duties).concat(rd), F = CREWR.checkPerson(p.per, L, rules, { tz: S.opt.tz || {}, known: S.known }).findings.filter(f => f.sev === 'v' && !p.bad.has(f.code + '|' + f.duty)); if (F.length) { why.rule++; continue; } }
        if (sbyHit) for (const h of sbyHit) { p.duties.splice(p.duties.indexOf(h), 1); p.sby = Math.max(0, p.sby - 1); if (LA && h.s >= (inp.from || 0) && h.s < (inp.to || Infinity)) offDays(S, h).forEach(n => ledDay(p, n, -1)); }   /* 대기를 비행으로 바꾸면 대기의 휴일 근무일도 뺌 */
        for (const d of rd) S.addDuty(p, d, R); p.rk[R.rk] = (p.rk[R.rk] || 0) + 1; p.early += early; p.night += night; p.wkend += wk; if (isSby) p.sby++; if (LA) ledPut(S, p, R, 1); p.bad = null;
        taken.add(p.uid); S.out.asg.push(Object.assign({ rot: R.code, pos, uid: p.uid, sby: sbyHit ? sbyHit[0].id || '' : '', sbys: sbys || undefined }, ex && ex.length ? { ex } : {}, R._sub ? { sub: R._sub, didx: R._didx } : {})); need--; filled++; }
      if (need > 0 && !S.only) S.out.open.push(Object.assign({ rot: R.code, pos, n: need, ln: R._sub ? need * R.duties.length : R.duties.reduce((s, d) => s + Math.max(0, ((d.need || R.need)[pos] || 0) - ((R.need[pos] || 0) - need)), 0), s: R.s, base: R.base, fleet: R.fleet, why, sby: isSby ? 1 : 0, asb: R.asb ? 1 : 0 }, R._sub ? { sub: R._sub, didx: R._didx } : {}));   /* W542-03: 대기(hsb) 여부는 번호가 아니라 근무 종류로 */
    }
    return filled;
  }
  /* 희망 휴무 반영 결과: 사람마다 [신청 일수, 반영되지 않은 일수] */
  function rosterWish(S) { const o = {}; for (const p of S.list) if (p.wd && p.wd.size) { const B = CREWR.LED.busy(p.duties.filter(d => ['flt', 'dh', 'gnd', 'asb', 'hsb'].includes(d.kind)).map(ledD), { tz: S.tz, grp: S.grp, base: p.base }); let m = 0; for (const n of p.wd) if (B.has(n)) m++; o[p.uid] = [p.wd.size, m]; } return o; }
  /* 전체 실행(한 번에) — 화면은 rosterInit · rosterOne을 나눠 불러 진행률을 보여 줌 */
  function rosterPlan(inp, S) {   // 배정 순서 · 노선별 기대 횟수
    const rots = inp.rots.slice().sort((a, b) => (a.kind === 'hsb') - (b.kind === 'hsb') || a.s - b.s || b.days - a.days || (a.code < b.code ? -1 : 1));
    const cnt = {}; for (const R of rots) for (const pos of ['CAP', 'FO', 'PUR', 'CC']) if (R.need[pos]) { const job = pos === 'CAP' || pos === 'FO' ? 'fc' : 'cc', k = job + '|' + pos + '|' + R.base + '|' + R.rk; cnt[k] = (cnt[k] || 0) + R.need[pos]; }
    const pool = {}; for (const p of S.list) for (const pos of ['CAP', 'FO', 'PUR', 'CC']) if ((S.FILL[pos] || [pos])[0] === p.rank) { const k = p.job + '|' + pos + '|' + p.base; pool[k] = (pool[k] || 0) + 1; }
    for (const k of Object.keys(cnt)) { const a = k.split('|'); S.exp[k] = Math.max(0.25, cnt[k] / (pool[a[0] + '|' + a[1] + '|' + a[2]] || 1)); }
    if (inp.led) { const E = {}, PL = {};   // 그룹마다 1인당 예상 누적 = (지금까지 누적 + 이 달 채울 몫) ÷ 인원(재직 비율). 채울 몫은 그 자리에 설 수 있는 그룹들에 인원 비율로 나눔
      for (const p of S.list) { const e = E[p.lg] = E[p.lg] || { v: [0, 0, 0, 0], n: 0, base: p.base, rank: p.rank, job: p.job, any: p.anyType, fl: p.fleets }; p.lv.forEach((x, i) => e.v[i] += x); e.n += p.av; }
      for (const R of rots) { const a = ledAdd(S, R), FL = R._fleets || [R.fleet]; for (const pos of ['CAP', 'FO', 'PUR', 'CC']) { const n = Math.max(0, (R.need[pos] || 0) - (((inp.fixed || {})[R.code] || {})[pos] || []).length); if (!n) continue;
        const k = R.base + '|' + pos + '|' + (R.kind === 'hsb' && (pos === 'PUR' || pos === 'CC') ? '' : FL.join('+')), G = PL[k] || (PL[k] = Object.values(E).filter(e => e.base === R.base && e.rank === (S.FILL[pos] || [pos])[0] && (e.any || !FL[0] || FL.every(f => e.fl.has(f)))), PL[k]), N = G.reduce((s, e) => s + e.n, 0); if (N) for (const e of G) a.forEach((x, i) => { (e.add = e.add || [0, 0, 0, 0])[i] += x * n * e.n / N; }); } }
      S.ledE = {}; for (const k of Object.keys(E)) S.ledE[k] = E[k].v.map((x, i) => Math.max(CREWR.LED.FLOOR[i], (x + (E[k].add || [0, 0, 0, 0])[i]) / Math.max(1, E[k].n))); }
    if (inp.from != null && inp.to != null) { S.monthDays = Math.round((inp.to - inp.from) / D); S.mdays = S.monthDays; }
    return rots;
  }
  /* 3.105.0 2차 배정(사장님 12/18 — 「정 조건에 안 맞으면 가능한 사람이 해야 함」): 1차에서 비어 남은 자리만, 회사 기준(달 승무시간 상한 · 최소 휴무 · 연속 근무)을 넘더라도
     법정 규정 · 휴식 · 겹침 · 자격 · 휴가 · 보직자 한도를 지키는 사람 중 균형 점수가 가장 좋은 사람으로 채움. 초과 기준은 asg.ex에 남겨 화면에서 「예외 배정」으로 보여 줌 */
  function rosterRelax(S, rots) { const L = new Set(S.out.open.filter(o => !o.sby).map(o => o.rot)); if (!L.size) return 0; S.out.open = S.out.open.filter(o => !L.has(o.rot)); S.relax = 1; let n = 0; for (const R of rots) if (L.has(R.code)) n += rosterOne(S, R); S.relax = 0; return n; }
  /* ── 3.207.0 배정 후 개선 ── 규정 · 자격 · 휴식은 rosterOne이 처음과 같이 점검. 나눠 배정한 묶음 · 대기 호출 · 예외 배정은 건드리지 않음 */
  function unassign(S, a, R) { const p = S.P[a.uid], isSby = R.kind === 'hsb', tz = S.tz; for (let i = p.duties.length - 1; i >= 0; i--) { const d = p.duties[i]; if (String(d.id).startsWith(R.code + '#')) { p.duties.splice(i, 1); if (d.kind === 'flt') { const k = S.ymOf(d); p.mft[k] = (p.mft[k] || 0) - (d.ftH || 0); } if (!isSby) p.ft -= d.ftH || 0; p.n--; } }
    p.days = new Set(); p.inM = 0; for (const d of p.duties) if (d.kind !== 'off' && d.kind !== 'lv' && d.kind !== 'hsb') for (let n = dayNo(d.s, tz); n <= dayNo(d.e - 1, tz); n++) if (!p.days.has(n)) { p.days.add(n); if (n >= S.mLo && n < S.mHi) p.inM++; }
    p.rk[R.rk] = Math.max(0, (p.rk[R.rk] || 0) - 1); if (isSby) p.sby = Math.max(0, p.sby - 1); if (S.inp.led) ledPut(S, p, R, -1); p.bad = null; S.out.asg.splice(S.out.asg.indexOf(a), 1); }
  /* 떼어 낸 배정을 그대로 되돌림(점검 없이 원래 상태로) */
  function putBack(S, a, R) { const p = S.P[a.uid]; for (const d of rdOf(R)) S.addDuty(p, d, R); p.rk[R.rk] = (p.rk[R.rk] || 0) + 1; if (R.kind === 'hsb') p.sby++; if (S.inp.led) ledPut(S, p, R, 1); p.bad = null; S.out.asg.push(a); }
  const place = (S, R, pos, uid) => { S.only = { pos, uid }; let n = 0; try { n = rosterOne(S, R); } finally { S.only = null; } return n ? S.out.asg[S.out.asg.length - 1] : null; };
  /* 근무마다 빈 자리 수가 같은 로테이션(R.left가 없거나 고름)만, 그리고 로테이션 전체를 맡은 배정만 옮김 */
  const uni = R => { if (!UC.has(R)) UC.set(R, !R.left || ['CAP', 'FO', 'PUR', 'CC'].every(k => { const v = R.duties.map(d => { const x = (R.left[d.code] || {})[k]; return x == null ? R.need[k] || 0 : x; }); return v.every(x => x === v[0]); })); return UC.get(R); };
  const whole = (R, x) => !x.sub || (x.didx && x.didx.length === R.duties.length);
  const movable = (S, a) => { if (a.sby || a.sbys || a.ex) return null; const R = S._rm.get(a.rot); return R && uni(R) && whole(R, a) ? R : null; };
  const rmOf = (S, rots) => S._rm || (S._rm = new Map(rots.map(r => [r.code, r])));
  /* 미배정 줄이기: 빈 자리마다 그 자리에 설 수 있는 승무원의 겹치는 로테이션 하나를 다른 승무원에게 넘기고 빈 자리를 맡김. 넘길 사람이 없으면 원래대로 */
  function rosterRepair(S, rots, opt) { const o = Object.assign({ tries: 60, ms: 15000 }, opt || {}), t0 = Date.now(), RM = rmOf(S, rots); let fix = 0; const near = 40 * H;
    for (const op of (o.list || S.out.open.slice())) { if (Date.now() - t0 > o.ms) break; if (op.mv) continue; const R = RM.get(op.rot); if (!R || !uni(R) || !whole(R, op)) continue; const pos = op.pos, job = pos === 'CAP' || pos === 'FO' ? 'fc' : 'cc', FL = R._fleets || [R.fleet], ranks = S.FILL[pos] || [pos];
      while (op.n > 0) { const on = new Set(S.out.asg.filter(a => a.rot === R.code).map(a => a.uid).concat(Object.values((S.inp.fixed || {})[R.code] || {}).flat())), by = new Map(); for (const a of S.out.asg) { const Q = movable(S, a); if (Q && Q !== R) (by.get(a.uid) || by.set(a.uid, []).get(a.uid)).push([a, Q]); }
        const C = []; for (const p of S.by[job]) { if (on.has(p.uid) || p.base !== R.base || !ranks.includes(p.rank) || !(R.kind === 'hsb' && job === 'cc') && !(p.anyType || FL.every(f => p.fleets.has(f)))) continue; if (p.aw.some(a => a[1] > R.s && a[0] < R.e)) continue;
          const L = by.get(p.uid) || [], hit = L.filter(x => x[1].s < R.e + near && x[1].e > R.s - near), tight = L.filter(x => x[1].s < R.e && x[1].e > R.s); if (tight.length > 1) continue; for (const x of (tight.length ? tight : hit)) C.push([p, x, (tight.length ? 0 : 1) + (x[1].kind === 'hsb' ? -1 : 0) + Math.min(3, x[1].duties.length) * 0.1 + p.ft / 1000]); }
        C.sort((a, b) => a[2] - b[2]); let ok = 0;
        for (const [p, [a, Q]] of C.slice(0, o.tries)) { unassign(S, a, Q); const b = place(S, R, pos, p.uid); if (!b) { putBack(S, a, Q); continue; } if (place(S, Q, a.pos)) { ok = 1; break; } if (b.sbys || b.sby) { /* 대기 호출이 섞이면 되돌리기가 복잡하므로 이 배정을 유지하지 않고 처음부터 거름 */ } unassign(S, b, R); putBack(S, a, Q); }
        if (!ok) break; fix++; op.n--; op.ln = op.sub ? op.n * R.duties.length : R.duties.reduce((s, d) => s + Math.max(0, ((d.need || R.need)[pos] || 0) - ((R.need[pos] || 0) - op.n)), 0); } }
    S.out.open = S.out.open.filter(x => x.n > 0); return fix; }
  const ledLoad = (S, p) => { const E = S.ledE[p.lg]; let s = 0; for (let i = 0; i < 4; i++) s += p.lv[i] / (E[i] * p.av); return s / 4; };
  /* 한 사람의 편차 크기: 항목마다 (누적 ÷ 예상 − 1)², 15%를 넘긴 몫은 3배. v를 k배 더했을 때의 값 */
  const ledBad = (S, p, v, k) => { const E = S.ledE[p.lg]; let s = 0; for (let i = 0; i < 4; i++) { const x = (p.lv[i] + k * v[i]) / (E[i] * p.av) - 1, y = Math.max(0, Math.abs(x) - 0.15); s += x * x + 3 * y * y; } return s; };
  /* 교환 개선 한 번 훑기: 누적이 큰 사람부터 평균을 넘는 항목을 많이 늘린 로테이션을 하나씩 떼어 다시 고름(최대 lim건). 더 나은 사람이 없으면 원래 사람 그대로. 반환 = [살펴본 수, 사람이 바뀐 수] */
  function rosterSwap(S, rots, lim, seen) { if (!S.ledE) return [0, 0]; rmOf(S, rots); const by = new Map(); for (const a of S.out.asg) if (movable(S, a)) (by.get(a.uid) || by.set(a.uid, []).get(a.uid)).push(a);
    const P = [...by.keys()].map(u => S.P[u]).sort((x, y) => ledLoad(S, y) - ledLoad(S, x)); let n = 0, ch = 0;
    for (const p of P) { if (n >= lim) break; const E = S.ledE[p.lg], x0 = E.map((e, i) => p.lv[i] / (e * p.av) - 1); if (Math.max(...x0) <= 0.03 && !p.wd.size) continue;
      const L = by.get(p.uid).map(a => { const v = ledFor(S, p, S._rm.get(a.rot), 1); let g = wishHit(p, S._rm.get(a.rot), S.tz); for (let i = 0; i < 4; i++) g += v[i] / E[i] * x0[i]; return [a, g]; }).filter(x => x[1] > 0 && !seen.has(x[0].rot + x[0].pos + p.uid)).sort((x, y) => y[1] - x[1]).slice(0, 2);
      for (const [a] of L) { if (n >= lim) break; n++; seen.add(a.rot + a.pos + p.uid); const R = S._rm.get(a.rot); unassign(S, a, R); const b = place(S, R, a.pos); if (!b) { putBack(S, a, R); continue; } if (b.uid === a.uid) continue;
        /* 두 사람의 편차가 실제로 줄 때만 유지(큰 편차는 더 크게 셈 — 평균과 함께 가장 많은 사람도 줄임) */
        const q = S.P[b.uid], vp = ledFor(S, p, R, 0), vq = ledFor(S, q, R, 1); if (!b.sby && !b.sbys && ledBad(S, p, vp, 1) + ledBad(S, q, vq, -1) + 0.3 * p.wf * wishHit(p, R, S.tz) <= ledBad(S, p, vp, 0) + ledBad(S, q, vq, 0) + 0.3 * q.wf * wishHit(q, R, S.tz) + 1e-9) { unassign(S, b, R); putBack(S, a, R); } else ch++; } }
    return [n, ch]; }
  /* 살펴볼 배정이 없을 때까지(최대 ms밀리초). 화면은 rosterSwap을 나눠 불러 진행률을 보여 줌 */
  function rosterBalance(S, rots, opt) { const o = Object.assign({ lim: 1500, ms: 20000 }, opt || {}), t0 = Date.now(), seen = new Set(); let ch = 0; while (Date.now() - t0 < o.ms) { const [n, c] = rosterSwap(S, rots, o.lim, seen); ch += c; if (!n || (n >= 200 && c < n * 0.02)) break; } return ch; }
  function roster(inp, cfgIn, opt) { const S = rosterInit(inp, cfgIn, opt), rots = rosterPlan(inp, S); for (const R of rots) rosterOne(S, R); if (!(opt && opt.noSwap)) S.out.fixed = rosterRepair(S, rots); if (opt && opt.relax) rosterRelax(S, rots); if (inp.led && !(opt && opt.noSwap)) S.out.swaps = rosterBalance(S, rots); return Object.assign(S.out, { stats: rosterStats(S, rots), led: inp.led ? Object.fromEntries(S.list.map(p => [p.uid, p.lv])) : undefined, wish: inp.led ? rosterWish(S) : undefined }); }
  function rosterStats(S, rots) {
    /* W545-02: 충원율 · 빈 자리는 근무 × 자리(근무 줄) 단위 — 나눠 배정한 묶음 · 이미 찬 근무도 같은 단위로 셈(로테이션 최대 자리 수로 나누면 음수가 됨) */
    /* W547-04: 자택 대기(hsb) · 공항 대기(asb)는 비행 충원율에서 뺌 */
    const SB = new Set(rots.filter(R => R.kind === 'hsb' || R.asb).map(R => R.code)), POS = ['CAP', 'FO', 'PUR', 'CC'], seats = rots.reduce((s, R) => SB.has(R.code) ? s : s + R.duties.reduce((x, d) => x + POS.reduce((y, k) => y + ((d.need || R.need)[k] || 0), 0), 0), 0), openN = S.out.open.filter(o => !o.sby && !SB.has(o.rot)).reduce((s, o) => s + (o.ln != null ? o.ln : o.n), 0), G = {};
    for (const p of S.list) { const k = p.job + '|' + p.rank + '|' + p.base, g = G[k] = G[k] || { job: p.job, rank: p.rank, base: p.base, n: 0, used: 0, ft: [], days: [] }; g.n++; if (p.n) g.used++; g.ft.push(p.ft); g.days.push(p.inM); }
    const groups = Object.values(G).map(g => { const a = g.ft.slice().sort((x, y) => x - y), avg = a.reduce((s, x) => s + x, 0) / (a.length || 1), sd = Math.sqrt(a.reduce((s, x) => s + (x - avg) * (x - avg), 0) / (a.length || 1)); return { job: g.job, rank: g.rank, base: g.base, n: g.n, used: g.used, ftMin: a[0] || 0, ftMax: a[a.length - 1] || 0, ftAvg: avg, ftSd: sd, daysMax: Math.max(0, ...g.days), daysAvg: g.days.reduce((s, x) => s + x, 0) / (g.days.length || 1) }; });
    return { seats, open: openN, fill: seats ? Math.max(0, 1 - openN / seats) : 1, mv: S.out.open.filter(o => o.mv).reduce((s, o) => s + o.ln, 0), groups };
  }

  /* ───────── 5. 바차트 변경 비교 ─────────
     cur = 지금 바차트의 편(창 안), srv = 서버 페어링에 들어 있는 구간 [{k, pair, code, rot, dep, arr, from, to, acType, n(배정 인원), st}]
     → 추가(add) · 결항/삭제(cnl) · 시각 변경(time) · 기재 변경(type). 창 밖의 서버 구간은 보지 않음 */
  function diffLegs(cur, srv, cfgIn, opt) {
    opt = opt || {}; const cfg = config(cfgIn), fleetOf = invert(cfg.fleets), from = opt.from == null ? -Infinity : opt.from, to = opt.to == null ? Infinity : opt.to, tol = (opt.tol == null ? 1 : opt.tol) * MIN, C = new Map(), S = new Map(), out = [];
    for (const l of cur) C.set(l.k, l); for (const l of srv) if (!l.dh) S.set(l.k, l);
    /* 3.202.0(필수 8): 구간 기종이 없는 옛 페어링 — 지금 그 페어링의 모든 구간이 같은 기종이고 그것이 저장된 대표 기종과 다르면 로테이션 전체가 바뀐 것(알림),
       구간마다 기종이 섞여 있으면 원래 섞인 로테이션인지 알 수 없으므로 자격 묶음이 달라질 때만 알림 */
    const MIX = new Map(); for (const s of srv) { if (s.dh || s.own || !s.pair) continue; const l = C.get(s.k); if (!l || l.cnl) continue; const t = cfg.typeOf[l.ty] || l.ty || '', m = MIX.get(s.pair); if (m == null) MIX.set(s.pair, t); else if (m !== t) MIX.set(s.pair, '*'); }
    for (const l of cur) { if (l.cnl || l.dep < from || l.dep >= to) continue; const s = S.get(l.k), ty = cfg.typeOf[l.ty] || l.ty;
      if (!s) { out.push({ kind: 'add', k: l.k, fn: l.fn, from: l.from, to: l.to, dep: l.dep, arr: l.arr, ty, irr: l.kind && l.kind !== 'S' ? 1 : 0 }); continue; }
      /* 3.203.0(필수 5): 도착지 변경 — 편 번호표는 편명 · 날짜 · 출발지라 도착지만 바뀌면 같은 편. 시각도 함께 반영하므로 시각 알림은 따로 만들지 않음 */
      const dst = !!(l.to && s.to && l.to !== s.to);
      if (dst) out.push({ kind: 'dest', k: l.k, fn: l.fn, from: l.from, to: l.to, to0: s.to, dep: l.dep, arr: l.arr, dep0: s.dep, arr0: s.arr, pair: s.pair, code: s.code, n: s.n || 0 });
      else if (Math.abs(l.dep - s.dep) > tol || Math.abs(l.arr - s.arr) > tol) out.push({ kind: 'time', k: l.k, fn: l.fn, from: l.from, to: l.to, dep: l.dep, arr: l.arr, dep0: s.dep, arr0: s.arr, pair: s.pair, code: s.code, n: s.n || 0 });
      /* 3.202.0(필수 8): 구간마다 저장한 기종(s.own)과 비교. 옛 페어링은 위 MIX 규칙 */
      if (s.acType && ty && ty !== s.acType && (s.own || (fleetOf[ty] || ty) !== (fleetOf[s.acType] || s.acType) || !s.pair || MIX.get(s.pair) !== '*')) out.push({ kind: 'type', fleet: (fleetOf[ty] || ty) !== (fleetOf[s.acType] || s.acType) ? 1 : 0, k: l.k, fn: l.fn, from: l.from, to: l.to, dep: l.dep, ty, ty0: s.acType, pair: s.pair, code: s.code, n: s.n || 0 }); }
    /* 3.203.0(필수 5): 좌석 변경 — 로테이션마다(자동 편성의 객실 정원은 로테이션 공통 — GPT PR 18) 객실이 타는 구간의 가장 많은 좌석으로 객실 최소 인원(좌석 ccPer석당 1명)을 계산해, 저장한 좌석 기준과 달라지면 알림.
       모든 구간에 좌석이 저장된 로테이션만(옛 페어링은 기준값이 없음). 같은 로테이션에 기종 알림이 있으면 그 반영 때 함께 계산하므로 만들지 않음 */
    { const PS = new Map(), RK = s => s.rot ? 'r:' + (s.base || '') + '|' + s.rot : 'p:' + s.pair, TP = new Set(out.filter(x => x.kind === 'type').map(x => x.pair)), TY = new Set(srv.filter(s => TP.has(s.pair)).map(RK)); for (const s of srv) if (s.pair && !s.dh && (!s.fer || s.fcc)) { const k = RK(s); (PS.get(k) || PS.set(k, []).get(k)).push(s); }
      for (const [pid, L] of PS) { if (TY.has(pid) || L.some(s => !s.seat) || !L.some(s => s.pcn > 0)) continue; const now = L.map(s => { const l = C.get(s.k); return { s, l: l && !l.cnl ? l : null, v: l && !l.cnl && l.seats ? l.seats : s.seat }; }), s0 = Math.max(...L.map(s => s.seat)), s1 = Math.max(...now.map(x => x.v)), m0 = Math.max(1, Math.ceil(s0 / cfg.ccPer)), m1 = Math.max(1, Math.ceil(s1 / cfg.ccPer)); if (m0 === m1) continue;
        const a = now.filter(x => x.l && x.v !== x.s.seat && x.l.dep >= from && x.l.dep < to).sort((x, y) => x.l.dep - y.l.dep)[0]; if (!a) continue;
        out.push({ kind: 'seat', k: a.s.k, fn: a.l.fn, from: a.l.from, to: a.l.to, dep: a.l.dep, arr: a.l.arr, ty: cfg.typeOf[a.l.ty] || a.l.ty || '', sty: a.s.acType || '', st: s1, st0: s0, m: m1, m0, pair: a.s.pair, code: a.s.code, n: a.s.n || 0 }); } }
    /* W546-07 · W547-03 · W548-02: 객실 동반은 로테이션 단위 — 지금 바차트에서 그 로테이션의 구간 중 객실이 타야 하는 구간(일반 편 · 「객실승무원도 편성」 페리)이 있는지 ↔ 저장된 페어링 정원에 사무장 · 객실이 있는지(pcab).
       자동 편성은 로테이션 공통 정원(페리 뒤 일반 편으로 돌아오면 객실도 함께 이동)이므로 근무 하나만 따로 보지 않음. 페리 구간이 낀 로테이션만. 담당자가 정원을 수정해 처리하면 그 정원이 다음 비교 기준
       W548-01 · 03: 알림 시각(at)은 비교 기간 안에 남아 있는 첫 구간 — 기간 안 구간이 없으면 비교하지 않음(기간 밖 시각으로 알림을 만들지 않음). 알림 번호는 로테이션(gk — 날이 지나 앞 구간이 비교 창에서 빠져도 같은 번호), 표시는 지금 남은 첫 구간 */
    { const G = new Map(); for (const s of srv) if (s.pair) { const key = s.rot ? 'r:' + (s.base || '') + '|' + s.rot : 'p:' + s.pair, g = G.get(key) || G.set(key, { L: [], P: new Map() }).get(key); g.L.push(s); if (s.pcab != null && !g.P.has(s.pair)) g.P.set(s.pair, s); }
      /* W549-01: 바차트 비교 창(opt.cf ~ opt.ct) 밖 구간은 서버에 저장된 구간(페리 · 객실 동반)으로 대신 — 조회 끝에 걸친 로테이션도 전체 구간으로 판정. 창 안인데 지금 바차트에 없으면 삭제
         W549-02: 표시 · 알림 키는 기간 안 첫 구간(at). W549-03 · 05: 비교한 로테이션 목록(cabChk — 로테이션 번호 · 3.116.0 옛 페어링 번호)을 돌려줘 서버가 원복 · 옛 알림을 번호로 닫음 */
      const cf = opt.cf == null ? -Infinity : opt.cf, ct = opt.ct == null ? Infinity : opt.ct, CK = [];
      for (const [gk, { L, P }] of G) { if (!P.size) continue;
        const ls = L.map(x => { const l = C.get(x.k); if (l) return l.cnl ? null : l; return x.dep < cf || x.dep >= ct ? { k: x.k, fn: x.fl, from: x.from, to: x.to, dep: x.dep, arr: x.arr, kind: x.fer ? 'F' : 'S', fcc: x.fcc ? 1 : 0, sv: 1 } : null; }).filter(Boolean).sort((a, b) => a.dep - b.dep), at = ls.find(l => !l.sv && l.dep >= from && l.dep < to), sIn = L.filter(x => x.dep >= from && x.dep < to).sort((a, b) => a.dep - b.dep)[0]; if (!at && !sIn) continue; if (!L.some(x => x.fer) && !ls.some(l => l.kind === 'F')) continue;
        const old = []; for (const pid of P.keys()) { const f = L.filter(x => x.pair === pid).map(x => C.get(x.k)).filter(l => l && !l.cnl)[0]; if (f) old.push({ k: f.k, dep: f.dep }); } CK.push({ gk, old, at: at ? at.dep : sIn.dep, pairs: [...P.keys()] });
        if (!at) continue;   /* W550-01: 기간 안 구간이 모두 삭제 · 결항 — 객실 비교는 안 하고, 이 로테이션의 객실 알림은 닫을 대상(결항 알림은 따로) */
        const cab = ls.some(l => l.kind !== 'F' || l.fcc) ? 1 : 0, bad = [...P.values()].filter(s => (s.pcab ? 1 : 0) !== cab); if (!bad.length) continue;
        const s = bad[0]; out.push({ kind: 'cab', k: at.k, fn: at.fn, from: at.from, to: at.to, dep: at.dep, arr: at.arr, at: at.dep, gk, cab, pair: s.pair, code: s.code, n: s.n || 0, np: bad.length }); }
      out.cabChk = CK; }
    for (const s of srv) { if (s.dh || s.dep < from || s.dep >= to) continue; const l = C.get(s.k); if (!l || l.cnl) out.push({ kind: 'cnl', k: s.k, fn: s.fl || (s.k || '').split('|')[0], from: s.from, to: s.to, dep: s.dep, arr: s.arr, pair: s.pair, code: s.code, n: s.n || 0, gone: l ? 0 : 1 }); }
    return out.sort((a, b) => (a.at != null ? a.at : a.dep) - (b.at != null ? b.at : b.dep) || (a.k < b.k ? -1 : 1));
  }
  return { DEF, config, pairGen, standbyGen, sizing, roster, rosterInit, rosterPlan, rosterOne, rosterRelax, rosterRepair, rosterWish, rosterSwap, rosterBalance, rosterStats, diffLegs, setEnv: f => { ENVF = typeof f === 'function' ? f : null; } };
})();
if (typeof globalThis !== 'undefined') globalThis.CREWA = CREWA;
