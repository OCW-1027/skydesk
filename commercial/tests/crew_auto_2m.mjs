// 여러 달 이어 짜기 시험(서버 없이) — 바차트 원본 1월 → 2월: 페어링 생성 → 로테이션마다 CREWR 독립 점검 → 가상 인원으로 자동 배정 → 사람마다 CREWR 독립 점검 · 겹침 · 정원. 실행: node tests/crew_auto_check.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const SRCD = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'src') + '/';
for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(SRCD + f, 'utf8'));
const ctx = { console, Intl, Date, Math, JSON, localStorage: { getItem() { return null; }, setItem() { } }, navigator: { userAgent: 'node' }, location: { protocol: 'https:' }, document: {}, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'data_iata.js', 'core.js']) vm.runInContext(fs.readFileSync(SRCD + f, 'utf8'), ctx, { filename: f });
const H = 3600e3, D = 864e5, from = Date.UTC(2027, 0, 1) - 9 * H, to = Date.UTC(2027, 1, 1) - 9 * H, rules = CREWR.config({});
const BC = vm.runInContext(`(()=>{DB=defaultDB();const a=dnum('2027-01-01')*1440,b=dnum('2027-03-08')*1440;const L=genLegs(a-9*1440,b);return {legs:L.map(l=>({k:l.id,fn:l.fn,from:l.from,to:l.to,dep:l.dep*60000,arr:l.arr*60000,ty:l.ty,kind:l.kind,cnl:l.cnl?1:0,seats:seatsOf(l),dom:isKR(l.from)&&isKR(l.to)?1:0})),tz:Object.fromEntries(Object.keys(DB.stn).map(c=>[c,sOff(c,a)/60]))};})()`, ctx), tz = BC.tz;
let OKN = 0; const BAD = [], ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };

/* 여러 달 이어 짜기(1월 → 2월): 화면(월간 편성 ①②③)과 같은 순서 — 1월 페어링 등록 · 배정 뒤 2월은 이미 있는 페어링이 가진 편은 건너뛰고, 1월 근무를 기존 근무(busy)로 넣어 자동 배정 */
const J1 = Date.UTC(2027, 0, 1) - 9 * H, F1 = Date.UTC(2027, 1, 1) - 9 * H, M1 = Date.UTC(2027, 2, 1) - 9 * H, DEF = CREWA.DEF;
const legsIn = (a, b) => BC.legs.filter(l => l.dep >= a - 9 * D && l.dep < b + 8 * D);
const R1 = CREWA.pairGen(legsIn(J1, F1), {}, { from: J1, to: F1, tz }).filter(r => !r.bad && !r.chk), have = new Set(), cov = new Set();
R1.forEach(r => r.duties.forEach(d => { have.add(r.code + '|' + d.code); d.legs.forEach(l => { if (!l.dh) cov.add(l.k); }); }));
const R2a = CREWA.pairGen(legsIn(F1, M1), {}, { from: F1, to: M1, tz }).filter(r => !r.bad && !r.chk), fresh = [], resume = []; let part = 0, same = 0;
for (const r of R2a) { const Hd = r.duties.filter(d => have.has(r.code + '|' + d.code)); if (Hd.length === r.duties.length) { same++; continue; } if (Hd.length) { const miss = r.duties.filter(d => !have.has(r.code + '|' + d.code)); if (miss.some(d => d.legs.some(l => !l.dh && cov.has(l.k)))) { part++; continue; } resume.push(Object.assign({}, r, { duties: miss })); continue; } if (r.duties.some(d => d.legs.some(l => !l.dh && cov.has(l.k)))) { part++; continue; } fresh.push(r); }
const R2 = fresh.concat(resume), cnt = new Map(); R1.concat(R2).forEach(r => r.duties.forEach(d => d.legs.forEach(l => { if (!l.dh) cnt.set(l.k, (cnt.get(l.k) || 0) + 1); })));
const febLegs = BC.legs.filter(l => l.dep >= F1 && l.dep < M1 && !l.dh && !l.cnl), miss = febLegs.filter(l => !cnt.has(l.k)), dup = [...cnt.values()].filter(n => n > 1).length;
ck(miss.length === 0 && dup === 0, `2월 페어링: 1월 로테이션이 가진 편은 그대로 · 2월 운항편 ${febLegs.length}편 중 빠진 편 ${miss.length} · 두 번 든 편 ${dup} (같은 로테이션 ${same} · 일부 겹쳐 건너뜀 ${part})`, miss.slice(0, 5).map(l => l.fn + ' ' + new Date(l.dep + 9 * H).toISOString().slice(5, 16)));
/* 인원: 1월 · 2월 필요 인원 중 큰 쪽 */
const TY = { NB: ['B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] }, crew = [], need = new Map(); let n = 0;
const sb1 = CREWA.standbyGen(R1, {}, { from: J1, to: F1 }), sb2 = CREWA.standbyGen(R2, {}, { from: F1, to: M1 });
for (const g of CREWA.sizing(R1, {}, { from: J1, to: F1 }).concat(CREWA.sizing(R2a, {}, { from: F1, to: M1 }))) { const k = [g.job, g.pos, g.base, g.fleet].join('|'); need.set(k, Math.max(need.get(k) || 0, g.need)); }
for (const [k, v] of need) { const [job, pos, base, fleet] = k.split('|'); for (let i = 0; i < v; i++) crew.push({ uid: 'u' + (++n), job, rank: pos, base, types: job === 'fc' ? TY[fleet] : [], on: 1 }); }
const w1 = R1.filter(r => r.duties.some(d => d.legs.some(l => !l.dh && l.dep >= J1 && l.dep < F1))).concat(sb1), RM = {}; w1.forEach(r => RM['1|' + r.code] = r);
const o1 = CREWA.roster({ rots: w1, crew, from: J1, to: F1 }, {}, { tz }), busy = {}, all = {};
const dOf = (r, i, d) => ({ id: r.code + '#' + i, kind: d.kind, s: d.s, e: d.e, legs: d.legs, comp: d.comp, restCls: d.restCls, ccExtra: d.ccExtra, acType: d.acType, ftH: d.ft });
for (const a of o1.asg) { const r = RM['1|' + a.rot]; r.duties.forEach((d, i) => { const x = dOf(r, i, d); (busy[a.uid] = busy[a.uid] || []).push(x); (all[a.uid] = all[a.uid] || []).push(x); }); }
const w2 = R2.filter(r => r.duties.some(d => d.legs.some(l => !l.dh && l.dep >= F1 && l.dep < M1))).concat(sb2); w2.forEach(r => RM['2|' + r.code] = r);
const o2 = CREWA.roster({ rots: w2, crew, busy, from: F1, to: M1 }, {}, { tz });
for (const a of o2.asg) { const r = RM['2|' + a.rot]; r.duties.forEach((d, i) => (all[a.uid] = all[a.uid] || []).push(dOf(r, i, d))); }
ck(o1.stats.fill === 1 && o2.stats.fill === 1, `자동 배정 1월 ${o1.asg.length}건 · 2월 ${o2.asg.length}건, 자리 채움 1월 ${(o1.stats.fill * 100).toFixed(1)}% · 2월 ${(o2.stats.fill * 100).toFixed(1)}%`, [o1.open.length, o2.open.length]);
/* 두 달을 이어 붙여 사람마다 독립 점검: 규정(휴식 · 비행근무 · 28일 · 연간) · 겹침 · 달 경계 연속 근무 · 달마다 휴무 */
const dayN = t => Math.floor((t + 9 * H) / D), j0 = dayN(J1), f0 = dayN(F1), m0 = dayN(M1); let pv = 0, ov = 0, cons = 0, offJ = 0, offF = 0; const PV = [];
for (const c of crew) { const L = (all[c.uid] || []).sort((a, b) => a.s - b.s); for (let i = 1; i < L.length; i++) if (L[i].s < L[i - 1].e) ov++;
  const f = CREWR.checkPerson({ id: c.uid, role: c.job, base: c.base, quals: [] }, L, rules, { tz, known: J1 - 40 * D }).findings.filter(x => x.sev === 'v'); if (f.length) { pv++; if (PV.length < 3) PV.push(f[0].code + ' ' + (f[0].msg || '')); }
  const days = new Set(); L.filter(d => d.kind !== 'hsb').forEach(d => { for (let x = dayN(d.s); x <= dayN(d.e - 1); x++) days.add(x); });
  let run = 0, best = 0; for (let x = j0 - 3; x < m0 + 3; x++) { run = days.has(x) ? run + 1 : 0; best = Math.max(best, run); } if (best > DEF.maxConsec) cons++;
  const inJ = [...days].filter(x => x >= j0 && x < f0).length, inF = [...days].filter(x => x >= f0 && x < m0).length; if (inJ > (f0 - j0) - DEF.minOff) offJ++; if (inF > (m0 - f0) - DEF.minOff) offF++; }
ck(pv === 0 && ov === 0, `두 달 이어 붙인 근무를 사람마다 CREWR 점검: 규정 위반 ${pv}명 · 겹침 ${ov}`, PV);
ck(cons === 0, `달 경계를 넘는 연속 근무 ${DEF.maxConsec}일 초과 ${cons}명`, cons);
ck(offJ === 0 && offF === 0, `달마다 최소 휴무 ${DEF.minOff}일: 1월 미달 ${offJ}명 · 2월 미달 ${offF}명`, [offJ, offF]);
console.log(`\n== crew_auto_2m: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
