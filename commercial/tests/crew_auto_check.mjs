// 자동 편성 엔진 단독 시험(서버 없이) — 바차트 원본 1월 한 달: 페어링 생성 → 로테이션마다 CREWR 독립 점검 → 가상 인원으로 자동 배정 → 사람마다 CREWR 독립 점검 · 겹침 · 정원. 실행: node tests/crew_auto_check.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const SRCD = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'src') + '/';
for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(SRCD + f, 'utf8'));
const ctx = { console, Intl, Date, Math, JSON, localStorage: { getItem() { return null; }, setItem() { } }, navigator: { userAgent: 'node' }, location: { protocol: 'https:' }, document: {}, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'data_iata.js', 'core.js']) vm.runInContext(fs.readFileSync(SRCD + f, 'utf8'), ctx, { filename: f });
const H = 3600e3, D = 864e5, from = Date.UTC(2027, 0, 1) - 9 * H, to = Date.UTC(2027, 1, 1) - 9 * H, rules = CREWR.config({});
const BC = vm.runInContext(`(()=>{DB=defaultDB();const a=dnum('2027-01-01')*1440,b=dnum('2027-02-08')*1440;const L=genLegs(a-9*1440,b);return {legs:L.map(l=>({k:l.id,fn:l.fn,from:l.from,to:l.to,dep:l.dep*60000,arr:l.arr*60000,ty:l.ty,kind:l.kind,cnl:l.cnl?1:0,seats:seatsOf(l),dom:isKR(l.from)&&isKR(l.to)?1:0})),tz:Object.fromEntries(Object.keys(DB.stn).map(c=>[c,sOff(c,a)/60]))};})()`, ctx), tz = BC.tz;
let OKN = 0; const BAD = [], ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
let t0 = Date.now(); const R = CREWA.pairGen(BC.legs, {}, { from, to, tz }), tG = Date.now() - t0;
const inWin = BC.legs.filter(l => l.dep >= from && l.dep < to), seen = new Map(); let dup = 0, chain = 0, ill = 0;
for (const r of R) { const L = r.duties.map((d, i) => ({ id: 'd' + i, kind: d.kind, s: d.s, e: d.e, legs: d.legs, comp: d.comp, restCls: d.restCls, ccExtra: d.ccExtra, acType: d.acType }));
  for (const role of ['fc', 'cc']) if (CREWR.checkPerson({ id: 'x', role, base: r.home, quals: [] }, L, rules, { tz, known: r.s - 40 * D }).findings.some(f => f.sev === 'v')) ill++;
  for (let i = 1; i < r.duties.length; i++) if (r.duties[i].s < r.duties[i - 1].e) chain++;
  r.duties.forEach(d => { let p = null; for (const l of d.legs) { if (p && (l.from !== p.to || l.dep < p.arr)) chain++; p = l; if (!l.dh) { if (seen.has(l.k)) dup++; seen.set(l.k, 1); } } }); }
ck(inWin.every(l => seen.has(l.k)) && dup === 0, `페어링 생성 ${tG}ms: 창 안의 ${inWin.length}편이 모두 한 번씩(겹침 0) — 로테이션 ${R.length}개`, [dup]);
ck(ill === 0 && chain === 0 && R.every(r => !r.bad), '로테이션마다 CREWR 독립 점검: 운항 · 객실 위반 0건 · 구간 연결(공항 · 시각) 어긋남 0건', [ill, chain]);
{ const pos = R.filter(r => r.pos || r.posOut).length, one = R.filter(r => r.days === 1).length, aug = R.filter(r => r.need.CAP === 2).length, lh = R.filter(r => r.cat === 'lh'); ck(pos / R.length < 0.05 && one / R.length > 0.55 && lh.every(r => (r.duties.length >= 2 || r.pos || r.posOut) && (r.need.CAP === 2 || !r.duties.some(d => d.legs.some(l => !l.dh && l.arr - l.dep > 8 * H)))), `편승 · 지상 이동 ${pos}개(5% 미만) · 당일 로테이션 ${one}개 · 증원 편성 ${aug}개 · 장거리 ${lh.length}개는 체류 로테이션이거나 타사편 이동 표시(주 1회 노선) · 8시간 넘는 구간은 2세트`, [pos, one, lh.filter(r => r.duties.length < 2).map(r => r.code).slice(0, 5)]); }
{ const r = R.find(x => /^TW701-/.test(x.code)); ck(r && r.need.CAP === 1 && r.need.FO === 1 && r.need.PUR === 1 && r.need.CC === 3 && r.base === 'SEL', '국내선 B737(189석): 기장 1 · 부기장 1 · 사무장 1 · 객실 3(50석당 1명 = 4명) · 서울 기지', r && [r.need, r.base]); }
const SB = CREWA.standbyGen(R, {}, { from, to }), sz = CREWA.sizing(R, {}, { from, to }), TY = { NB: ['B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] }, crew = []; let n = 0;
for (const g of sz) for (let i = 0; i < g.need; i++) crew.push({ uid: 'u' + (++n), job: g.job, rank: g.pos, base: g.base, types: g.job === 'fc' ? TY[g.fleet] : [], on: 1 });
ck(crew.length > 1200 && crew.length < 2600 && SB.length > 200, `필요 인원 ${crew.length}명(기지 · 자격 · 자리별 ${sz.length}묶음) · 대기 근무 ${SB.length}개`, crew.length);
const win = R.filter(r => r.s >= from && r.s < to).concat(SB), RM = Object.fromEntries(win.map(r => [r.code, r])); t0 = Date.now(); const out = CREWA.roster({ rots: win, crew, from, to }, {}, { tz }), tR = Date.now() - t0;
ck(out.stats.fill === 1 && out.open.length === 0, `자동 배정 ${tR}ms: 자리 ${out.stats.seats}개 100% · 배정 ${out.asg.length}건`, out.open.slice(0, 3));
const byU = {}; for (const a of out.asg) (byU[a.uid] = byU[a.uid] || []).push(...RM[a.rot].duties.map((d, i) => ({ id: a.rot + '#' + i, kind: d.kind, s: d.s, e: d.e, legs: d.legs, comp: d.comp, restCls: d.restCls, ccExtra: d.ccExtra, acType: d.acType })));
let pv = 0, ov = 0, off = 0; for (const c of crew) { const L = (byU[c.uid] || []).sort((a, b) => a.s - b.s); for (let i = 1; i < L.length; i++) if (L[i].s < L[i - 1].e) ov++; if (CREWR.checkPerson({ id: c.uid, role: c.job, base: c.base, quals: [] }, L, rules, { tz, known: from - 40 * D }).findings.some(f => f.sev === 'v')) pv++;
  const days = new Set(); L.filter(d => d.kind !== 'hsb').forEach(d => { for (let x = Math.floor((d.s + 9 * H) / D); x <= Math.floor((d.e - 1 + 9 * H) / D); x++) if (x >= Math.floor((from + 9 * H) / D) && x < Math.floor((to + 9 * H) / D)) days.add(x); }); if (days.size > 31 - 8) off++; }
const seat = {}; let over = 0; for (const a of out.asg) { const k = a.rot + '|' + a.pos; seat[k] = (seat[k] || 0) + 1; } for (const k of Object.keys(seat)) { const [c, p] = k.split('|'); if (seat[k] > RM[c].need[p]) over++; }
ck(pv === 0 && ov === 0 && over === 0 && off === 0, '사람마다 CREWR 독립 점검: 규정 위반 0명 · 근무 겹침 0 · 정원 초과 0 · 달 휴무 8일 미만 0명', [pv, ov, over, off]);
{ const g = out.stats.groups.filter(x => x.n >= 15), worst = Math.max(...g.map(x => x.ftSd)); ck(worst < 8, `균형: 인원 15명 이상 묶음의 달 승무시간 표준편차 최대 ${worst.toFixed(1)}시간(8시간 미만)`, g.map(x => [x.rank, x.base, +x.ftSd.toFixed(1)])); }
/* W480-13 · 14: 규정을 넘는 한 구간은 bad, 기지와 이어지지 않는 편은 chk(기지 · 이동 확인 필요) — 화면이 등록에서 뺌 */
{ const t = Date.UTC(2027, 0, 10), a = CREWA.pairGen([{ k: 'a', fn: 'TW1', from: 'NRT', to: 'KIX', dep: t, arr: t + 1.5 * H, ty: 'B738', seats: 189 }], {}, { from: t - D, to: t + D, tz: {} }), b = CREWA.pairGen([{ k: 'b', fn: 'TW2', from: 'KWJ', to: 'CJU', dep: t, arr: t + 17 * H, ty: 'B738', seats: 189 }], {}, { from: t - D, to: t + D, tz: {} });
  const dl = CREWA.diffLegs([{ k: 'x', fn: 'X', from: 'TAE', to: 'CJU', dep: 1, arr: 2, ty: 'B38M' }], [{ k: 'x', fl: 'X', from: 'TAE', to: 'CJU', dep: 1, arr: 2, acType: 'B738' }]);
  ck(a.length === 1 && a[0].chk && !a[0].bad && b.length === 1 && b[0].bad && !R.some(r => r.chk) && dl.length === 1 && dl[0].kind === 'type' && dl[0].fleet === 0 && CREWR.typeOk(['B38M'], 'B738') && !CREWR.typeOk(['A332'], 'B738'), 'W480-12 · 13 · 14: NRT→KIX만 = 기지 · 이동 확인 필요 · 17시간 한 구간 = 편성 불가 · 1월 원본은 확인 필요 0 · 세부 기종 변경 감지 · 자격 묶음 공통 표', [a.map(r => r.chk), b.map(r => r.bad), dl]); }
/* W490-07: 달을 걸친 로테이션의 보직자 월 한도는 달마다 따로(1/30 4시간 + 2/2 4시간 → 한도 4시간이어도 각 달 4시간이라 배정) */
{ const mk = (d0) => { const s = d0 + 8 * H; return { code: 'X', kind: 'flt', s, e: s + 7 * H, ft: 4, legs: [{ k: 'a' + d0, fl: 'TW1', from: 'ICN', to: 'NRT', dep: s + H, arr: s + 3 * H, dh: 0 }, { k: 'b' + d0, fl: 'TW2', from: 'NRT', to: 'ICN', dep: s + 4 * H, arr: s + 6 * H, dh: 0 }], comp: '', restCls: 0, ccExtra: 0, acType: 'A321' }; };
  const d1 = mk(Date.UTC(2027, 0, 30) - 9 * H), d2 = mk(Date.UTC(2027, 1, 2) - 9 * H), rot = { code: 'CAPX', kind: 'flt', base: 'SEL', fleet: 'NB', rk: 'ICN-NRT', cat: 'S', s: d1.s, e: d2.e, ft: 8, days: 4, need: { CC: 1 }, duties: [d1, d2] };
  const run = cap => CREWA.roster({ rots: [rot], crew: [{ uid: 'c1', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap, away: [] }], busy: {}, from, to }, {}, { tz }).asg.length;
  const e1 = mk(Date.UTC(2026, 11, 9) - 9 * H), e2 = mk(Date.UTC(2027, 0, 2) - 9 * H), rot2 = Object.assign({}, rot, { code: 'FARX', s: e1.s, e: e2.e, duties: [e1, e2] });
  const n2 = CREWA.roster({ rots: [rot2], crew: [{ uid: 'c2', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: {}, from: Date.UTC(2026, 11, 1) - 9 * H, to: Date.UTC(2027, 0, 1) - 9 * H }, {}, { tz }).asg.length;
  ck(n2 === 1, 'W512-01 떨어진 두 근무(12/9 · 1/2)를 연속 근무로 세지 않음', n2);
  /* W514-01: 연속 한도 6일 — 1/1 ~ 6 기존 근무 뒤에 1/7(뒤에 붙음), 1/2 ~ 7 앞에 1/1(앞에 붙음) 모두 제외 · 1/8(하루 쉼 뒤)은 배정 */
  const one = d0 => { const d = mk(d0); return Object.assign({}, rot, { code: 'C' + d0, s: d.s, e: d.e, ft: 4, duties: [d] }); }, dd = n => Date.UTC(2027, 0, n) - 9 * H, bz = ns => ns.map(n => { const d = mk(dd(n)); return { id: 'b' + n, kind: 'flt', s: d.s, e: d.e, legs: d.legs, ftH: 4 }; });
  const run3 = (n, ns) => CREWA.roster({ rots: [one(dd(n))], crew: [{ uid: 'c3', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c3: bz(ns) }, from: dd(1), to: dd(32) }, {}, { tz }).asg.length;
  const r7 = run3(7, [1, 2, 3, 4, 5, 6]), r1 = run3(1, [2, 3, 4, 5, 6, 7]), r8 = run3(8, [1, 2, 3, 4, 5, 6]);
  ck(r7 === 0 && r1 === 0 && r8 === 1, 'W514-01 기존 6일 연속 근무의 앞 · 뒤에 붙는 날은 제외, 하루 쉰 뒤는 배정', [r7, r1, r8]);
  /* 3.105.0 2차(완화) 배정: 1차에서 연속 근무 한도로 비면, 법정 규정 · 휴식을 지키는 범위에서 그 사람을 넣고 예외(consec)로 기록. 완화를 끄면 그대로 비움 */
  { const go = rx => CREWA.roster({ rots: [one(dd(7))], crew: [{ uid: 'c3', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c3: bz([1, 2, 3, 4, 5, 6]) }, from: dd(1), to: dd(32) }, {}, { tz, relax: rx }), o0 = go(0), o1 = go(1), a1 = o1.asg[0];
    ck(o0.asg.length === 0 && o0.open.length === 1 && a1 && a1.ex && a1.ex.includes('consec') && o1.open.length === 0, '2차 배정: 회사 연속 근무 한도를 넘어도 가능한 사람으로 채우고 예외(consec) 기록 · 완화 끄면 미배정', [o0.asg.length, a1, o1.open]);
    const two = CREWA.roster({ rots: [one(dd(7))], crew: [{ uid: 'c3', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }, { uid: 'c5', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c3: bz([1, 2, 3, 4, 5, 6]) }, from: dd(1), to: dd(32) }, {}, { tz, relax: 1 });
    ck(two.asg.length === 1 && two.asg[0].uid === 'c5' && !two.asg[0].ex, '2차는 1차에서 빈 자리만 — 기준을 지키는 사람이 있으면 그 사람(예외 없음)', two.asg);
    const bz2 = bz([7]); const lg = CREWA.roster({ rots: [one(dd(7))], crew: [{ uid: 'c6', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c6: bz2 }, from: dd(1), to: dd(32) }, {}, { tz, relax: 1 });
    ck(lg.asg.length === 0 && lg.open.length === 1, '2차도 겹침 · 휴식 · 법정 규정은 넘지 않음(같은 날 근무가 있으면 미배정)', lg); }
  /* W514-02: 12/9 · 1/2 FAR 사이(12/20)에 다른 근무가 있어도 겹치지 않으면 배정 */
  const m20 = mk(Date.UTC(2026, 11, 20) - 9 * H), n4 = CREWA.roster({ rots: [rot2], crew: [{ uid: 'c4', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c4: [{ id: 'm20', kind: 'flt', s: m20.s, e: m20.e, legs: m20.legs, ftH: 4 }] }, from: Date.UTC(2026, 11, 1) - 9 * H, to: Date.UTC(2027, 0, 1) - 9 * H }, {}, { tz }).asg.length;
  ck(n4 === 1, 'W514-02 떨어진 근무 사이의 다른 근무는 겹침으로 보지 않음', n4);
  /* W516-03: 12/9 · 1/2 각각에 호출할 수 있는 자택 대기 → 둘 다 호출해 배정, 대기 번호는 근무마다 */
  const hs = (n0, id) => { const d0 = Date.UTC(2026, 11, n0) - 9 * H; return { id, kind: 'hsb', s: d0 + 6 * H, e: d0 + 20 * H, legs: [] }; }, h2 = (() => { const d0 = Date.UTC(2027, 0, 2) - 9 * H; return { id: 'S2', kind: 'hsb', s: d0 + 6 * H, e: d0 + 20 * H, legs: [] }; })();
  const o5 = CREWA.roster({ rots: [rot2], crew: [{ uid: 'c5', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c5: [hs(9, 'S1'), h2] }, from: Date.UTC(2026, 11, 1) - 9 * H, to: Date.UTC(2027, 0, 1) - 9 * H }, {}, { tz, callout: 1 });
  const o6 = CREWA.roster({ rots: [rot2], crew: [{ uid: 'c6', job: 'cc', rank: 'CC', base: 'ICN', types: [], on: 1, cap: 0, away: [] }], busy: { c6: [hs(9, 'S1')] }, from: Date.UTC(2026, 11, 1) - 9 * H, to: Date.UTC(2027, 0, 1) - 9 * H }, {}, { tz, callout: 1 });
  ck(o5.asg.length === 1 && JSON.stringify(o5.asg[0].sbys) === '["S1","S2"]' && o6.asg.length === 1 && JSON.stringify(o6.asg[0].sbys) === '["S1",""]', 'W516-02 · 03 대기 호출은 근무마다: 두 날 대기 → 둘 다 호출, 첫날만 대기 → 첫 근무에만 번호', [o5.asg.map(a => a.sbys), o6.asg.map(a => a.sbys)]);
  ck(run(4) === 1 && run(3) === 0 && run(0) === 1, 'W490-07 월 한도는 달마다: 1월 4 · 2월 4시간 → 한도 4 배정 · 한도 3 제외', [run(4), run(3), run(0)]); }
console.log(`\n== crew_auto_check: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
