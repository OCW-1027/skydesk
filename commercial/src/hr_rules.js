// 인사 규칙(연차 발생) — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 근거: 근로기준법 제60조 — ① 1년간 80% 이상 출근 15일 ② 1년 미만(또는 80% 미만)은 1개월 개근마다 1일 ④ 3년 이상은 최초 1년을 넘는 계속 근로 2년마다 1일 가산(한도 25일).
// 기준 두 가지를 모두 계산(관리자가 선택): join = 입사일 기준(법 조문 그대로), fiscal = 회계연도 기준(회사 일괄 관리 — 입사 다음 회계연도 첫날에 전년도 재직 기간만큼 비례 부여).
// 회계연도 기준은 입사일 기준보다 불리하면 안 되므로, 퇴직 때 두 기준의 누계를 비교해 모자란 일수를 정산(settle). 반올림 방식 · 가산 세는 법은 회사마다 달라 설정값 — 도입 전 노무 담당 확인.
// 날짜는 'YYYY-MM-DD' 글자.
const HRR = (() => {
  const DEFAULT = { basis: 'join', fyStart: '01-01', base: 15, cap: 25, addEvery: 2, firstMax: 11, round: 'ceil' };   // round: 회계연도 비례 부여의 소수 처리(ceil 올림 · half 0.5 단위 올림 · floor 버림)
  const P = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCMonth() === +m[2] - 1 ? d : null; };
  const F = d => d.toISOString().slice(0, 10), DAY = 864e5, days = (a, b) => Math.round((b - a) / DAY);
  /* 달 더하기: 말일 넘침은 그달 말일로(1/31 + 1달 = 2/28) */
  const addM = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, day = d.getUTCDate(), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m, Math.min(day, last))); };
  const yearsDays = n => n;
  const annual = (n, c) => Math.min(c.cap, c.base + Math.floor(Math.max(0, n - 1) / c.addEvery));   // 근속 n년차에 생기는 연차(1년 15 · 3년 16 · 5년 17 … 한도 25)
  const rnd = (x, c) => c.round === 'floor' ? Math.floor(x + 1e-9) : c.round === 'half' ? Math.ceil(x * 2 - 1e-9) / 2 : Math.ceil(x - 1e-9);
  /* 입사일 기준: 입사일부터 asOf까지 생긴 연차 목록 [{ d: 생긴 날, n: 일수, kind: 'm' 1년 미만 월 단위 | 'y' 연 단위, until: 사용할 수 있는 마지막 날 }]
     miss = 개근하지 못한 달(월 단위 발생에서 뺌)의 시작일 목록, low = 출근율 80% 미만이었던 근속 연차 번호 목록(그해는 15일 대신 개근한 달 수만큼 — 여기서는 0으로 두고 화면에서 따로 입력) */
  function grantsJoin(join, asOf, c, o) {
    const j = P(join), a = P(asOf), out = []; if (!j || !a || a < j) return out; o = o || {}; const miss = new Set(o.miss || []), low = new Set(o.low || []);
    const y1 = addM(j, 12);
    for (let k = 1; k <= c.firstMax; k++) { const d = addM(j, k); if (d > a || d >= y1) break; if (miss.has(F(addM(j, k - 1)))) continue; out.push({ d: F(d), n: 1, kind: 'm', until: F(new Date(y1 - DAY)) }); }
    for (let n = 1; n < 80; n++) { const d = addM(j, 12 * n); if (d > a) break; out.push({ d: F(d), n: low.has(n) ? 0 : annual(n, c), kind: 'y', until: F(new Date(addM(j, 12 * (n + 1)) - DAY)) }); }
    return out.sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
  }
  /* 회계연도 기준: 1년 미만 월 단위는 입사일 기준과 같음. 연 단위는 회계연도 첫날마다 — 입사 뒤 첫 회계연도 첫날은 전 회계연도 재직 일수 비례(base × 재직 일수 ÷ 그해 일수), 그 뒤는 근속 연수 = 회계연도 − 입사연도로 가산 */
  function grantsFiscal(join, asOf, c, o) {
    const j = P(join), a = P(asOf), out = []; if (!j || !a || a < j) return out; o = o || {}; const miss = new Set(o.miss || []);
    const y1 = addM(j, 12), fm = +c.fyStart.slice(0, 2) - 1, fd = +c.fyStart.slice(3, 5), fy = y => new Date(Date.UTC(y, fm, fd));
    for (let k = 1; k <= c.firstMax; k++) { const d = addM(j, k); if (d > a || d >= y1) break; if (miss.has(F(addM(j, k - 1)))) continue; out.push({ d: F(d), n: 1, kind: 'm', until: F(new Date(y1 - DAY)) }); }
    let y0 = j.getUTCFullYear(); if (fy(y0) <= j) y0++;   // 입사 뒤 처음 오는 회계연도 첫날의 해(입사일이 회계연도 첫날이면 다음 해)
    for (let k = 1; k < 80; k++) { const d = fy(y0 + k - 1); if (d > a) break; const prev = fy(y0 + k - 2), until = F(new Date(fy(y0 + k) - DAY));
      if (k === 1) { const worked = days(j, d), len = days(prev, d); out.push({ d: F(d), n: worked >= len ? c.base : rnd(c.base * worked / len, c), kind: 'y', until, pro: worked < len ? 1 : 0 }); }
      else out.push({ d: F(d), n: annual(k, c), kind: 'y', until }); }
    return out.sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : 0);
  }
  const grants = (join, asOf, cfg, o) => { const c = Object.assign({}, DEFAULT, cfg || {}); return c.basis === 'fiscal' ? grantsFiscal(join, asOf, c, o) : grantsJoin(join, asOf, c, o); };
  /* 잔여: asOf에 사용할 수 있는 연차(기한이 지난 것은 소멸) − 사용. used = [{ d, n }] — 먼저 생긴 것부터 차감(기한 안에 쓴 것만 그 연차에서 빠짐) */
  function balance(join, asOf, used, cfg, o) {
    const G = grants(join, asOf, cfg, o).map(g => Object.assign({ left: g.n }, g)), U = (used || []).filter(u => u.d <= asOf).slice().sort((p, q) => p.d < q.d ? -1 : 1); let over = 0;
    for (const u of U) { let n = u.n; for (const g of G) { if (n <= 0) break; if (g.d > u.d || g.until < u.d || g.left <= 0) continue; const x = Math.min(g.left, n); g.left -= x; n -= x; } over += n; }
    const live = G.filter(g => g.until >= asOf), sum = a => Math.round(a.reduce((s, g) => s + g, 0) * 100) / 100;
    return { grant: sum(G.map(g => g.n)), used: sum(U.map(u => u.n)), left: sum(live.map(g => g.left)), expired: sum(G.filter(g => g.until < asOf).map(g => g.left)), over: Math.round(over * 100) / 100, list: G };
  }
  /* 퇴직 정산: 회계연도 기준으로 준 누계가 입사일 기준 누계보다 적으면 그 차이를 더 줌 */
  function settle(join, leaveD, cfg, o) {
    const c = Object.assign({}, DEFAULT, cfg || {}), sum = L => Math.round(L.reduce((s, g) => s + g.n, 0) * 100) / 100, a = sum(grantsJoin(join, leaveD, c, o)), b = sum(grantsFiscal(join, leaveD, c, o));
    return { join: a, fiscal: b, add: c.basis === 'fiscal' ? Math.max(0, Math.round((a - b) * 100) / 100) : 0 };
  }
  return { DEFAULT, grants, balance, settle, annual: (n, cfg) => annual(n, Object.assign({}, DEFAULT, cfg || {})) };
})();
if (typeof globalThis !== 'undefined') globalThis.HRR = HRR;
