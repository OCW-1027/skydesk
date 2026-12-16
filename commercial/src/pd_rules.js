/* ══════════ 승무원 퍼듐(해외 체재비) 계산 규칙 — 서버 · 화면 공통(3.68.0) ══════════
   서버는 python3 server/embed.py 로 이 파일을 그대로 넣어 씀(여기만 고침).
   rates = [{ k(도시 키), nm, area, iata:'NRT,HND', cur:'USD', fc(운항 시간당), cc(객실 시간당), r:{CAP,FO,PUR,CC}(직급별 시간당 — 비면 운항 · 객실 값), mp:[조,중,석](호텔 제공 끼니 1/0 — 옛 bk는 조식), memo(물가 메모), dom(국내 1/0), tz(현지 시차, 시간), d0:'YYYY-MM-DD'(적용 시작일) }]
   duties = [{ id, kind, s, e, as, ae, legs:[{ from, to, dep, arr, adep, aarr, dh }] }] — 한 사람의 근무(시각은 ms)
   결과 = { rows:[체재 한 건], tot:{ 통화: 금액 }, warn:[] } */
const PDR = (() => {
  const DEFAULT = { how: 'hour', basis: 'stay', on: 30, off: 60, minH: 4, qtI: 0, qtD: 0, dom: 'rate', dh: 'same', bk: 1, meal: [20, 35, 45], mealT: [[6, 9], [11, 14], [17, 21]], tiers: [[6, 0], [12, 50], [24, 100]], ntKR: 0, ntJP: 0, ref: '', fxd: 'end', land: { on: 0, cur: 'KRW', CAP: 0, FO: 0, PUR: 0, CC: 0, nt: 0 } };
  const RANK = { CAP: '기장', FO: '부기장', PUR: '사무장', CC: '승무원' };
  const mpOf = r => Array.isArray(r && r.mp) ? [0, 1, 2].map(i => r.mp[i] ? 1 : 0) : [r && r.bk ? 1 : 0, 0, 0];   /* 호텔 제공 끼니 */
  const hrOf = (r, rank, role) => { const v = r && r.r && r.r[rank]; return typeof v === 'number' && Number.isFinite(v) ? v : +((r && r[role]) || 0); };
  const HOW = { hour: '시간 방식', day: '일당 방식', meal: '끼니 방식' };
  const cfgOf = o => { const c = Object.assign({}, DEFAULT, o || {}); if (!HOW[c.how]) c.how = 'hour'; c.land = Object.assign({}, DEFAULT.land, (o && o.land) || {}); return c; };
  const r2 = n => Math.round(Number((n * 100).toPrecision(12))) / 100;   /* W532-12: 9.045 → 9.05(이진 소수 오차 없이 통화 최소 단위에서 반올림) */
  const DEC0 = new Set(['KRW', 'JPY', 'MNT', 'VND', 'IDR']), rc = (cur, v) => DEC0.has(cur) ? Math.round(Number(v.toPrecision(12))) : r2(v);   /* W533-04: 건마다 통화 최소 단위로(엔 · 원 · 투그릭은 정수) — 표시와 합계가 같은 값 */
  const ymd = (t, tz) => new Date(t + tz * 3600e3).toISOString().slice(0, 10);
  /* 그 공항 · 그날 유효한 요율(적용 시작일이 가장 늦은 것) */
  function rateOf(rates, stn, day) { let best = null; for (const r of rates || []) { if (!String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).includes(stn)) continue; if ((r.d0 || '') > day) continue; if (!best || (r.d0 || '') > (best.d0 || '')) best = r; } return best; }
  /* [a, b) 안에 들어간 끼니 시간대 수(현지 시각) — 끼니마다 { 0:조 1:중 2:석 } 개수 */
  function meals(a, b, tz, T) { const n = [0, 0, 0]; if (!(b > a)) return n; const D = 864e5, off = tz * 3600e3; let d = Math.floor((a + off) / D) * D - off; for (; d < b; d += D) T.forEach(([h1, h2], i) => { const s = d + h1 * 3600e3, e = d + h2 * 3600e3; if (s < b && e > a && Math.min(e, b) - Math.max(s, a) >= Math.min(60 * 6e4, (e - s) / 2)) n[i]++; }); return n; }
  /* 한 체재(시작 · 끝 ms)의 금액 */
  function amount(C, hr, a, b, rate) {
    const h = Math.max(0, b - a) / 3600e3, day = hr * 24, tz = rate && rate.tz != null ? +rate.tz : 9, M = meals(a, b, tz, C.mealT), MP = mpOf(rate), G = C.bk ? M.map((n, i) => MP[i] ? n : 0) : [0, 0, 0], gV = G.reduce((s, n, i) => s + n * day * C.meal[i] / 100, 0), bkN = G[0] + G[1] + G[2];
    let amt = 0, note = '';
    if (C.how === 'hour') { amt = Math.round(Math.max(0, b - a) / 6e4) * hr / 60; note = `${h.toFixed(2)}시간 × ${hr}`; }
    else if (C.how === 'day') { const full = Math.floor(h / 24), rem = h - full * 24; let pct = 100; for (const [lim, p] of C.tiers) if (rem < lim) { pct = p; break; } amt = day * (full + pct / 100); note = `${full}일 + 나머지 ${rem.toFixed(1)}시간(${pct}%) × ${r2(day)}`; }
    else { amt = (M[0] * C.meal[0] + M[1] * C.meal[1] + M[2] * C.meal[2]) / 100 * day; note = `조 ${M[0]} · 중 ${M[1]} · 석 ${M[2]}끼`; }
    if (bkN) { amt -= gV; note += ` − 호텔 제공 ${['조', '중', '석'].map((l, i) => G[i] ? l + ' ' + G[i] : '').filter(Boolean).join(' · ')}끼`; }
    return { amt: r2(Math.max(0, amt)), raw: Math.max(0, amt), h: r2(h), note, bkN };   /* W534-04: raw = 반올림 전 금액(통화 단위 반올림은 한 번만) */
  }
  /* 한 사람 · 한 달: m0 ≤ 도착(또는 근무 시작) < m1 인 체재만 */
  function calc(duties, o) {
    const C = cfgOf(o.cfg), BS = new Set([String(o.base || '').toUpperCase()].filter(Boolean)), base = { has: x => BS.has(x) }, role = o.role === 'fc' ? 'fc' : 'cc', tzC = o.tz == null ? 9 : o.tz, rows = [], warn = [];
    for (const d of duties || []) { const L = (d.legs || []).filter(l => l && l.from && l.to); if (L.length && L[0].from === L[L.length - 1].to) BS.add(L[0].from); }   /* 기지: 인사 카드 기지 + 왕복 근무가 시작 · 끝나는 공항(같은 도시 두 공항 — 인천 · 김포 등) */
    const legs = []; for (const d of duties || []) for (const l of d.legs || []) { if (!l || !l.from || !l.to) continue; legs.push(Object.assign({ duty: d.id }, l, { tD: l.adep || l.dep, tA: l.aarr || l.arr, act: l.adep && l.aarr ? 1 : 0 })); }
    legs.sort((x, y) => x.tD - y.tD);
    const qDay = (stn, a0, b0) => { const r = rateOf(o.rates, stn, ymd(a0, tzC)), z = r && r.tz != null ? +r.tz : tzC; return ymd(a0, z) === ymd(b0, z); };   /* W532-11: 퀵턴 = 같은 근무 · 기지 → 그 공항 → 기지 · 현지 같은 날 */
    const same = (x, y, day) => { if (x === y) return true; const r = rateOf(o.rates, x, day); return !!r && String(r.iata || '').split(',').map(z => z.trim().toUpperCase()).includes(y); };   /* 같은 도시(요율 한 줄)의 두 공항 */
    const push = (stn, a0, b0, a, b, act, dh, kind, via) => {
      const day = ymd(a, tzC), rate = rateOf(o.rates, stn, day);   /* W532-09: 귀속 달은 도착일, 요율은 (보정 뒤) 체재 시작일 */
      if (!rate) { warn.push({ stn, day, why: 'norate' }); rows.push({ stn, arr: a0, dep: b0, act, dh, how: 'none', h: r2(Math.max(0, b - a) / 3600e3), amt: 0, cur: '', warn: '요율 없음' }); return; }
      if (rate.dom && C.dom === 'none') return; const hr = hrOf(rate, o.rank, role), cur = rate.cur || 'USD';
      if (kind === 'qt') { const q = rate.dom ? C.qtD : C.qtI; if (q > 0) rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: 'qt', h: r2(Math.max(0, b0 - a0) / 3600e3), hr, amt: r2(q), cur: 'USD', note: '퀵턴 정액' }); return; }   /* W532-11 · 13: 같은 근무의 당일 왕복만, 정액은 USD */
      if ((b - a) < C.minH * 3600e3) return;   /* 최소 체재 미달(당일 왕복 아님) — 지급 없음 */
      const A = amount(C, hr, a, b, rate); rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: C.how, h: A.h, hr, amt: rc(cur, A.raw), cur, note: (via ? via + ' · ' : '') + A.note, bkN: A.bkN, k: rate.k || '', d0: rate.d0 || '' });
    };
    if (C.basis === 'tafb') {   /* W532-10: 기지 출발 구간부터 기지로 돌아오는 구간까지(근무가 나뉘어도 이어서), 쇼업 ~ 퇴근 */
      const DM = new Map((duties || []).map(d => [d.id, d])), F = new Map(), Z = new Map(); let T = null; legs.forEach(l => { if (!F.has(l.duty)) F.set(l.duty, l); Z.set(l.duty, l); });   /* W533-03: 근무의 첫 구간이면 쇼업부터, 마지막 구간이면 퇴근까지 — 한 근무 안의 두 번째 왕복은 그 구간 시각만(중복 산입 없음) */
      for (const l of legs) { if (!T) { if (!base.has(l.from) || base.has(l.to)) continue; T = { first: l, legs: [] }; } T.legs.push(l);
        if (!base.has(l.to)) continue; const d0 = DM.get(T.first.duty) || {}, d1 = DM.get(l.duty) || {}, L = T.legs, a = F.get(T.first.duty) === T.first ? d0.as || d0.s || T.first.tD : T.first.tD, b = Z.get(l.duty) === l ? d1.ae || d1.e || l.tA : l.tA; T = null;
        if (C.dh === 'skip' && L.every(x => x.dh)) continue; if (!(a >= o.m0 && a < o.m1)) continue; const day = ymd(a, tzC), vis = [...new Set(L.map(x => x.to).filter(x => !base.has(x)))]; let pick = null, at = vis[0];
        for (const v of vis) { const r = rateOf(o.rates, v, day); if (r && (!pick || (pick.dom && !r.dom) || (!!pick.dom === !!r.dom && hrOf(r, o.rank, role) > hrOf(pick, o.rank, role)))) { pick = r; at = v; } }
        push(at, a, b, a, b, L.every(x => x.act) && d0.as && d1.ae ? 1 : 0, L.some(x => x.dh) ? 1 : 0, '', vis.length > 1 ? vis.join(' · ') : ''); }
    } else {
      for (let i = 0; i + 1 < legs.length; i++) { const L = legs[i], N = legs[i + 1]; if (base.has(L.to) || base.has(N.from)) continue; if (C.dh === 'skip' && (L.dh || N.dh)) continue;
        const a0 = L.tA, b0 = N.tD; if (!(b0 > a0) || b0 - a0 > 10 * 864e5 || !(a0 >= o.m0 && a0 < o.m1)) continue;
        if (!same(L.to, N.from, ymd(a0, tzC))) { warn.push({ stn: L.to, why: 'move' }); rows.push({ stn: L.to, arr: a0, dep: b0, act: L.act && N.act ? 1 : 0, dh: L.dh || N.dh ? 1 : 0, how: 'none', h: r2((b0 - a0) / 3600e3), amt: 0, cur: '', warn: `공항이 다름(${L.to} 도착 → ${N.from} 출발) — 확인 필요` }); continue; }   /* W532-08 */
        const a = a0 + C.on * 6e4, b = b0 - C.off * 6e4; push(L.to, a0, b0, a, Math.max(a, b), L.act && N.act ? 1 : 0, L.dh || N.dh ? 1 : 0, L.duty === N.duty && b0 - a0 < C.minH * 3600e3 && base.has(L.from) && base.has(N.to) && qDay(L.to, a0, b0) ? 'qt' : '', L.to !== N.from ? `${L.to} 도착 → ${N.from} 출발` : ''); }
    }
    const tot = {}; rows.forEach(r => { if (r.cur) tot[r.cur] = rc(r.cur, (tot[r.cur] || 0) + r.amt); });
    let land = null; if (C.land.on) { const per = +(RANK[o.rank] ? C.land[o.rank] : 0) || 0, L2 = legs.filter(l => !l.dh && l.tA >= o.m0 && l.tA < o.m1), n = L2.length; if (n) land = { n, per, amt: rc(C.land.cur || 'KRW', n * per), cur: C.land.cur || 'KRW', plan: L2.filter(l => !l.aarr).length }; }   /* 이착륙 수당: 운항한(데드헤드 아닌) 구간의 도착 = 착륙 1회 */
    return { rows, tot, warn, land };
  }
  /* 요율 줄 검사(저장 전) → 오류 글 | '' */
  function rateErr(r) { if (!r || typeof r !== 'object') return '요율 줄이 맞지 않습니다.'; if (!String(r.nm || '').trim()) return '도시 이름을 입력해 주세요.'; const I = String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean); if (!I.length || I.some(x => !/^[A-Z]{3}$/.test(x))) return `「${r.nm}」 공항 코드는 영문 3자리로 입력해 주세요(여러 개는 쉼표).`;
    if (!/^[A-Z]{3}$/.test(String(r.cur || ''))) return `「${r.nm}」 통화는 영문 3자리(USD 등)로 입력해 주세요.`; for (const k of ['fc', 'cc']) { const v = r[k]; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 시간당 금액은 0 이상 숫자로 입력해 주세요(현지 통화 가능).`; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.d0 || ''))) return `「${r.nm}」 적용 시작일을 입력해 주세요.`; if (r.tz != null && !(typeof r.tz === 'number' && r.tz >= -12 && r.tz <= 14)) return `「${r.nm}」 시차가 맞지 않습니다.`;
    if (r.r != null) { if (typeof r.r !== 'object' || Array.isArray(r.r)) return `「${r.nm}」 직급별 금액이 맞지 않습니다.`; for (const [k, v] of Object.entries(r.r)) { if (!RANK[k]) return `「${r.nm}」 직급(${k})이 맞지 않습니다.`; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 ${RANK[k]} 금액은 0 이상 숫자로 입력해 주세요.`; } }
    if (r.mp != null && !(Array.isArray(r.mp) && r.mp.length === 3 && r.mp.every(v => v === 0 || v === 1))) return `「${r.nm}」 호텔 제공 끼니가 맞지 않습니다.`; if (r.memo != null && (typeof r.memo !== 'string' || r.memo.length > 200)) return `「${r.nm}」 메모는 200자까지입니다.`; return ''; }
  return { DEFAULT, HOW, RANK, mpOf, hrOf, cfgOf, rateOf, meals, amount, calc, rateErr, r2, rc };
})();
