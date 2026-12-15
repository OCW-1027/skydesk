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
  const r2 = n => Math.round(n * 100) / 100;
  const ymd = (t, tz) => new Date(t + tz * 3600e3).toISOString().slice(0, 10);
  /* 그 공항 · 그날 유효한 요율(적용 시작일이 가장 늦은 것) */
  function rateOf(rates, stn, day) { let best = null; for (const r of rates || []) { if (!String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).includes(stn)) continue; if ((r.d0 || '') > day) continue; if (!best || (r.d0 || '') > (best.d0 || '')) best = r; } return best; }
  /* [a, b) 안에 들어간 끼니 시간대 수(현지 시각) — 끼니마다 { 0:조 1:중 2:석 } 개수 */
  function meals(a, b, tz, T) { const n = [0, 0, 0]; if (!(b > a)) return n; const D = 864e5, off = tz * 3600e3; let d = Math.floor((a + off) / D) * D - off; for (; d < b; d += D) T.forEach(([h1, h2], i) => { const s = d + h1 * 3600e3, e = d + h2 * 3600e3; if (s < b && e > a && Math.min(e, b) - Math.max(s, a) >= Math.min(60 * 6e4, (e - s) / 2)) n[i]++; }); return n; }
  /* 한 체재(시작 · 끝 ms)의 금액 */
  function amount(C, hr, a, b, rate) {
    const h = Math.max(0, b - a) / 3600e3, day = hr * 24, tz = rate && rate.tz != null ? +rate.tz : 9, M = meals(a, b, tz, C.mealT), MP = mpOf(rate), G = C.bk ? M.map((n, i) => MP[i] ? n : 0) : [0, 0, 0], gV = G.reduce((s, n, i) => s + n * day * C.meal[i] / 100, 0), bkN = G[0] + G[1] + G[2];
    let amt = 0, note = '';
    if (C.how === 'hour') { amt = h * hr; note = `${h.toFixed(2)}시간 × ${hr}`; }
    else if (C.how === 'day') { const full = Math.floor(h / 24), rem = h - full * 24; let pct = 100; for (const [lim, p] of C.tiers) if (rem < lim) { pct = p; break; } amt = day * (full + pct / 100); note = `${full}일 + 나머지 ${rem.toFixed(1)}시간(${pct}%) × ${r2(day)}`; }
    else { amt = (M[0] * C.meal[0] + M[1] * C.meal[1] + M[2] * C.meal[2]) / 100 * day; note = `조 ${M[0]} · 중 ${M[1]} · 석 ${M[2]}끼`; }
    if (bkN) { amt -= gV; note += ` − 호텔 제공 ${['조', '중', '석'].map((l, i) => G[i] ? l + ' ' + G[i] : '').filter(Boolean).join(' · ')}끼`; }
    return { amt: r2(Math.max(0, amt)), h: r2(h), note, bkN };
  }
  /* 한 사람 · 한 달: m0 ≤ 도착(또는 근무 시작) < m1 인 체재만 */
  function calc(duties, o) {
    const C = cfgOf(o.cfg), BS = new Set([String(o.base || '').toUpperCase()].filter(Boolean)), base = { has: x => BS.has(x) }, role = o.role === 'fc' ? 'fc' : 'cc', tzC = o.tz == null ? 9 : o.tz, rows = [], warn = [];
    for (const d of duties || []) { const L = (d.legs || []).filter(l => l && l.from && l.to); if (L.length && L[0].from === L[L.length - 1].to) BS.add(L[0].from); }   /* 기지: 인사 카드 기지 + 왕복 근무가 시작 · 끝나는 공항(같은 도시 두 공항 — 인천 · 김포 등) */
    const legs = []; for (const d of duties || []) for (const l of d.legs || []) { if (!l || !l.from || !l.to) continue; legs.push(Object.assign({ duty: d.id }, l, { tD: l.adep || l.dep, tA: l.aarr || l.arr, act: l.adep && l.aarr ? 1 : 0 })); }
    legs.sort((x, y) => x.tD - y.tD);
    const push = (stn, a0, b0, a, b, act, dh, kind) => {
      const day = ymd(a0, tzC), rate = rateOf(o.rates, stn, day);
      if (!rate) { warn.push({ stn, day, why: 'norate' }); rows.push({ stn, arr: a0, dep: b0, act, dh, how: 'none', h: r2(Math.max(0, b - a) / 3600e3), amt: 0, cur: '', warn: '요율 없음' }); return; }
      if (rate.dom && C.dom === 'none') return; const hr = hrOf(rate, o.rank, role), cur = rate.cur || 'USD';
      if (kind === 'qt' || (b - a) < C.minH * 3600e3) { const q = rate.dom ? C.qtD : C.qtI; if (q > 0) rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: 'qt', h: r2(Math.max(0, b0 - a0) / 3600e3), hr, amt: r2(q), cur, note: '퀵턴 정액' }); return; }
      const A = amount(C, hr, a, b, rate); rows.push({ stn, nm: rate.nm || stn, arr: a0, dep: b0, act, dh, dom: rate.dom ? 1 : 0, how: C.how, h: A.h, hr, amt: A.amt, cur, note: A.note, bkN: A.bkN, k: rate.k || '', d0: rate.d0 || '' });
    };
    if (C.basis === 'tafb') {   // 기지를 떠나 있던 근무 전체(쇼업 ~ 퇴근)
      for (const d of duties || []) { const L = (d.legs || []).filter(l => l && l.to); const out = L.filter(l => !base.has(l.to)); if (!out.length) continue; if (C.dh === 'skip' && L.every(l => l.dh)) continue;
        const a = d.as || d.s, b = d.ae || d.e; if (!(a >= o.m0 && a < o.m1)) continue; const day = ymd(a, tzC); let pick = null;
        for (const l of out) { const r = rateOf(o.rates, l.to, day); if (r && (!pick || (pick.dom && !r.dom) || (!!pick.dom === !!r.dom && +(r[role] || 0) > +(pick[role] || 0)))) pick = r; }
        const stn = pick ? String(pick.iata).split(',')[0].trim() : out[0].to; push(stn, a, b, a, b, d.as && d.ae ? 1 : 0, L.some(l => l.dh) ? 1 : 0, ''); }
    } else {
      for (let i = 0; i + 1 < legs.length; i++) { const L = legs[i], N = legs[i + 1]; if (L.to !== N.from || base.has(L.to)) continue; if (C.dh === 'skip' && (L.dh || N.dh)) continue;
        const a0 = L.tA, b0 = N.tD; if (!(b0 > a0) || b0 - a0 > 10 * 864e5 || !(a0 >= o.m0 && a0 < o.m1)) continue;
        const a = a0 + C.on * 6e4, b = b0 - C.off * 6e4; push(L.to, a0, b0, a, Math.max(a, b), L.act && N.act ? 1 : 0, L.dh || N.dh ? 1 : 0, L.duty === N.duty && b0 - a0 < C.minH * 3600e3 ? 'qt' : ''); }
    }
    const tot = {}; rows.forEach(r => { if (r.cur) tot[r.cur] = r2((tot[r.cur] || 0) + r.amt); });
    let land = null; if (C.land.on) { const per = +(RANK[o.rank] ? C.land[o.rank] : 0) || 0, L2 = legs.filter(l => !l.dh && l.tA >= o.m0 && l.tA < o.m1), n = L2.length; if (n) land = { n, per, amt: r2(n * per), cur: C.land.cur || 'KRW', plan: L2.filter(l => !l.aarr).length }; }   /* 이착륙 수당: 운항한(데드헤드 아닌) 구간의 도착 = 착륙 1회 */
    return { rows, tot, warn, land };
  }
  /* 요율 줄 검사(저장 전) → 오류 글 | '' */
  function rateErr(r) { if (!r || typeof r !== 'object') return '요율 줄이 맞지 않습니다.'; if (!String(r.nm || '').trim()) return '도시 이름을 입력해 주세요.'; const I = String(r.iata || '').split(',').map(x => x.trim().toUpperCase()).filter(Boolean); if (!I.length || I.some(x => !/^[A-Z]{3}$/.test(x))) return `「${r.nm}」 공항 코드는 영문 3자리로 입력해 주세요(여러 개는 쉼표).`;
    if (!/^[A-Z]{3}$/.test(String(r.cur || ''))) return `「${r.nm}」 통화는 영문 3자리(USD 등)로 입력해 주세요.`; for (const k of ['fc', 'cc']) { const v = r[k]; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 시간당 금액은 0 이상 숫자로 입력해 주세요(현지 통화 가능).`; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.d0 || ''))) return `「${r.nm}」 적용 시작일을 입력해 주세요.`; if (r.tz != null && !(typeof r.tz === 'number' && r.tz >= -12 && r.tz <= 14)) return `「${r.nm}」 시차가 맞지 않습니다.`;
    if (r.r != null) { if (typeof r.r !== 'object' || Array.isArray(r.r)) return `「${r.nm}」 직급별 금액이 맞지 않습니다.`; for (const [k, v] of Object.entries(r.r)) { if (!RANK[k]) return `「${r.nm}」 직급(${k})이 맞지 않습니다.`; if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e6) return `「${r.nm}」 ${RANK[k]} 금액은 0 이상 숫자로 입력해 주세요.`; } }
    if (r.mp != null && !(Array.isArray(r.mp) && r.mp.length === 3 && r.mp.every(v => v === 0 || v === 1))) return `「${r.nm}」 호텔 제공 끼니가 맞지 않습니다.`; if (r.memo != null && (typeof r.memo !== 'string' || r.memo.length > 200)) return `「${r.nm}」 메모는 200자까지입니다.`; return ''; }
  return { DEFAULT, HOW, RANK, mpOf, hrOf, cfgOf, rateOf, meals, amount, calc, rateErr, r2 };
})();
