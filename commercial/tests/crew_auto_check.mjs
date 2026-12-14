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
console.log(`\n== crew_auto_check: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
