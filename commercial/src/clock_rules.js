// 출퇴근 · 시차출근 · 자율 출퇴근 · 잔업 셈 규칙 — 순수 계산(저장 · 화면 없음). 화면과 서버가 같은 파일을 씀.  © ac-note.com
// 시각은 UTC 밀리초, 하루 안의 시각은 분(0 ~ 1440), tz는 회사 기준 시간대(시간). 한도 · 소정시간은 모두 회사 설정값(도입 전 노무 검토 필요).
const CLKR = (() => {
  const M = 60e3, H = 3600e3, D = 864e5, DOW = '일월화수목금토';
  const DEF = {
    on: 1,            // 출퇴근 입력 사용
    loc: 1,           // 위치 확인 사용(누를 때 한 번, 거리만 저장)
    base: 540, work: 480, brk: 60,   // 기본 출근 09:00 · 소정 8시간 · 휴게 1시간
    grace: 0,         // 지각으로 보지 않는 분
    stay: 30,         // 근무 끝 뒤 이 분 이상 남으면 잔류로 물음
    stg: 1, flex: 0, flexOk: '',     // 시차출근 · 자율 출퇴근(서면합의 · 노사협정 날짜가 있어야 켜짐)
    core: null,       // 반드시 근무하는 시간대 [시작 분, 끝 분]
    off: [],          // 신청을 받지 않는 부서
    lim: { JP: { m: 45, y: 360, sp: 0, my: 720, mm: 100, avg: 80, n: 6 }, KR: { w: 12 } }
  };
  const STG = Array.from({ length: 9 }, (_, i) => 420 + i * 30);   // 07:00 ~ 11:00, 30분 간격
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const mn = s => { const m = /^([01]?\d|2[0-4]):([0-5]\d)$/.exec(String(s || '').trim()); if (!m) return -1; const v = +m[1] * 60 + +m[2]; return v > 1440 ? -1 : v; };
  const day0 = (d, tz) => Date.parse(d + 'T00:00:00Z') - tz * H, dOf = (ms, tz) => new Date(ms + tz * H).toISOString().slice(0, 10);
  const addD = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * D).toISOString().slice(0, 10), dow = d => new Date(d + 'T00:00:00Z').getUTCDay();
  const dowIn = (s, d) => String(s || '').includes(DOW[dow(d)]);
  const cfg = o => { const c = Object.assign({}, DEF, o || {}); c.lim = { JP: Object.assign({}, DEF.lim.JP, (o && o.lim || {}).JP), KR: Object.assign({}, DEF.lim.KR, (o && o.lim || {}).KR) }; if (!c.flexOk) c.flex = 0; return c; };
  /* 심야: 일본 22 ~ 5시, 한국 22 ~ 6시와 겹치는 분 */
  function night(s, e, cty, tz) {
    if (!(e > s)) return 0; const end = cty === 'JP' ? 5 : 6; let n = 0;
    for (let t = day0(dOf(s, tz), tz) - D; t < e; t += D) { const a = Math.max(s, t + 22 * H), b = Math.min(e, t + D + end * H); if (b > a) n += b - a; }
    return Math.floor(n / M);
  }
  /* 머문 시간에서 뺄 휴게(분): 한국 4시간에 30분 · 8시간에 60분, 일본 6시간 넘으면 45분 · 8시간 넘으면 60분. 회사 휴게가 더 길면 8시간 이상에서 그 값 */
  function rest(min, cty, c) { const w = cty === 'JP' ? (min > 525 ? 60 : min > 360 ? 45 : 0) : (min >= 540 ? 60 : min >= 270 ? 30 : 0); return w >= 60 ? Math.max(w, Math.min(c.brk, min)) : w; }
  const worked = (i, o, cty, c) => { if (!(o > i) || !(i > 0)) return 0; const m = Math.floor(o / M) - Math.floor(i / M); return Math.max(0, m - rest(m, cty, c)); };
  /* 그날 근무시간. duty = 근무표 · 승무원 근무 { s, e }, lv = 휴가 { days, note }, off = 쉬는 날, fx = 승인된 근무 형태(나중에 끝난 결재가 앞섬) [{ mode, f, t, sm, dow, ok_t }] */
  function plan(d, o, c, tz) {
    if (o.duty) return { k: 'shift', s: o.duty.s, e: o.duty.e };
    const L = o.lv; if (L && L.days >= 1) return { k: 'lv', s: 0, e: 0 }; if (o.off) return { k: 'off', s: 0, e: 0 };
    const F = (o.fx || []).filter(x => x.f <= d && (!x.t || d <= x.t) && dowIn(x.dow, d)).sort((a, b) => b.ok_t - a.ok_t || (a.id < b.id ? 1 : -1))[0];
    if (F && F.mode === 'flex') return { k: 'flex', s: 0, e: 0 };
    const sm = F && F.mode === 'stg' ? F.sm : c.base, z = day0(d, tz); let s = z + sm * M, e = s + (c.work + c.brk) * M;
    if (L) { if (/오전/.test(L.note || '')) s = e - c.work / 2 * M; else if (/오후/.test(L.note || '')) e = s + c.work / 2 * M; }
    return { k: F && F.mode === 'stg' ? 'stg' : 'base', s, e };
  }
  /* 확인할 것. r = 기록, prev = 앞 근무일 퇴근, ot = 그날 잔업(취소 · 반려 제외) 여부 */
  function flags(r, o, c, now) {
    const F = [], i = r.in_t, u = r.out_t, m = v => Math.floor(v / M), P = r.ps > 0 && r.pe > r.ps;
    if (!i && (u || (P && now > r.pe))) F.push('noin'); if (i && !u && now > (P ? r.pe : i + 12 * H) + 6 * H) F.push('noout');
    if (P && i && m(i) - m(r.ps) > c.grace) F.push('late'); if (P && u && m(r.pe) > m(u)) F.push('early');
    if (P && u && m(u) - m(r.pe) >= c.stay && !o.ot && r.stay !== 'no') F.push('stay');
    if ((r.pk === 'off' || r.pk === 'lv') && (i || u) && !o.ot) F.push('offw');
    if (r.pk === 'flex' && c.core && i && u) { const z = day0(r.d, o.tz); if (i > z + c.core[0] * M || u < z + c.core[1] * M) F.push('core'); }
    if (i && o.prev && i - o.prev < 11 * H && i > o.prev) F.push('rest'); if (r.in_w === 'out' || r.out_w === 'out') F.push('loc'); if (r.in_w === 'no' || r.out_w === 'no') F.push('noloc');
    return F;
  }
  /* 자율 출퇴근 정산: 기간 [f, t]의 날마다 { d, need(소정 분), min(일한 분), off(휴일 근무) } → 소정 총시간 · 법정 총시간 · 일한 시간 · 부족 · 연장 */
  function settle(days) {
    const need = days.reduce((s, x) => s + x.need, 0), work = days.reduce((s, x) => s + (x.off ? 0 : x.min), 0), legal = Math.round(days.length / 7 * 2400);
    return { need, work, legal, lack: Math.max(0, need - work), over: Math.max(0, work - need), ot: Math.max(0, work - legal) };
  }
  /* 잔업 한도. rows = 승인 · 진행 중인 잔업 [{ d, mn, hol }], add = 더하려는 분. 일본은 휴일을 뺀 월 · 연, 한국은 월 ~ 일 1주 */
  function limit(cty, d, rows, add, c) {
    const L = c.lim[cty === 'JP' ? 'JP' : 'KR'], sum = f => rows.filter(f).reduce((s, x) => s + x.mn, 0);
    if (cty === 'JP') { const ym = d.slice(0, 7), y = d.slice(0, 4), m = sum(x => !x.hol && x.d.startsWith(ym)) + add, yy = sum(x => !x.hol && x.d.startsWith(y)) + add, all = sum(x => x.d.startsWith(ym)) + add, capM = L.sp ? L.mm : L.m, capY = L.sp ? L.my : L.y;
      return { k: 'm', used: m, cap: capM * 60, y: yy, capY: capY * 60, bad: (L.sp ? all >= L.mm * 60 : m > L.m * 60) || yy > capY * 60 ? 1 : 0, warn: m > L.m * 60 * .8 ? 1 : 0 }; }
    const a = addD(d, -((dow(d) + 6) % 7)), b = addD(a, 6), w = sum(x => x.d >= a && x.d <= b) + add; return { k: 'w', used: w, cap: L.w * 60, bad: w > L.w * 60 ? 1 : 0, warn: w > L.w * 60 * .8 ? 1 : 0 };
  }
  /* 두 곳 사이 거리(미터) */
  function dist(a, b) { const R = 6371e3, q = x => x * Math.PI / 180, h = Math.sin(q(b.lat - a.lat) / 2) ** 2 + Math.cos(q(a.lat)) * Math.cos(q(b.lat)) * Math.sin(q(b.lng - a.lng) / 2) ** 2; return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h)))); }
  return { DEF, STG, DOW, cfg, hm, mn, day0, dOf, addD, dow, dowIn, night, rest, worked, plan, flags, settle, limit, dist };
})();
if (typeof globalThis !== 'undefined') globalThis.CLKR = CLKR;
