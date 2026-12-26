// 판 23: 바차트 연동 · 자동 편성 — 바차트 원본(data.js · core.js)에서 편을 뽑아 페어링 생성(CREWA) → 가상 승무원 명부 → 페어링 올리기 → 자동 배정 올리기(서버 재점검) → 월간 확정 → 바차트 변경 알림 → 대기 호출.
// 실행: node tests/gapi_auto.mjs   (FULL=1 이면 한 달 전체 · 전 기지 규모로)
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRCD = path.join(ROOT, 'src') + '/';
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_auto_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp);
for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(SRCD + f, 'utf8'));
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v); let NQ = 0;
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { NQ++; const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { NQ++; return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { NQ++; const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let GATE = null;   // 동시성 시험: 두 요청이 모두 읽은 뒤에 쓰게 맞춤
const GDB = { prepare: s => new St(s), async batch(list) { if (GATE) await GATE; NQ++; sq.exec('BEGIN'); try { const o = []; for (const s of list) { const r = sq.prepare(s.sql).run(...s.args); o.push({ meta: { changes: Number(r.changes) } }); } sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
const env = { GDB }, O = 'https://g.test'; let MAXQ = 0;
async function call(S, m, p, body) { const q0 = NQ;
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } if (NQ - q0 > MAXQ) { MAXQ = NQ - q0; MAXP = p.split('?')[0]; } return [r.status, j]; }
let MAXP = '', OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: 'E' }); if (s1 !== 200) throw new Error('user ' + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; return U; }
const CS = await mkUser('cs', '스케줄 담당', '운항관리팀'), E1 = await mkUser('e1', '일반 직원', '영업기획팀'), NEWFO = await mkUser('nf', '새 부기장', '운항승무팀');
let [st, j] = await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CS.id, scope: 'all' });
const H = 3600e3, D = 864e5, n1 = (sql, ...a) => sq.prepare(sql).get(...a).n;
/* ── 바차트 편 뽑기(원본 그대로) ── */
const ctx = { console, Intl, Date, Math, JSON, localStorage: { getItem() { return null; }, setItem() { } }, navigator: { userAgent: 'node' }, location: { protocol: 'https:' }, document: {}, setTimeout, clearTimeout }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['data.js', 'data_iata.js', 'core.js']) vm.runInContext(fs.readFileSync(SRCD + f, 'utf8'), ctx, { filename: f });
const YM = '2027-01', from = Date.UTC(2027, 0, 1) - 9 * H, to = Date.UTC(2027, 1, 1) - 9 * H;
const BC = vm.runInContext(`(()=>{DB=defaultDB();const a=dnum('2027-01-01')*1440,b=dnum('2027-02-08')*1440;const L=genLegs(a-9*1440,b);return {legs:L.map(l=>({k:l.id,fn:l.fn,from:l.from,to:l.to,dep:l.dep*60000,arr:l.arr*60000,ty:l.ty,kind:l.kind,cnl:l.cnl?1:0,seats:seatsOf(l),dom:isKR(l.from)&&isKR(l.to)?1:0})),tz:Object.fromEntries(Object.keys(DB.stn).map(c=>[c,sOff(c,a)/60]))};})()`, ctx);
let t0 = Date.now(); const ALL = CREWA.pairGen(BC.legs, {}, { from, to, tz: BC.tz }), tGen = Date.now() - t0;
const inWin = BC.legs.filter(l => l.dep >= from && l.dep < to), cov = new Set(ALL.flatMap(r => r.duties.flatMap(d => d.legs.filter(l => !l.dh).map(l => l.k))));
ck(ALL.length > 1500 && inWin.every(l => cov.has(l.k)) && ALL.every(r => !r.bad), `페어링 생성: 1월 ${inWin.length}편 → 로테이션 ${ALL.length}개(${tGen}ms) · 창 안의 편 전부 한 번씩 들어감 · 만들 수 없는 근무 0`, [ALL.length, inWin.length]);
{ const multi = ALL.filter(r => r.duties.length > 1).length, pos = ALL.filter(r => r.pos || r.posOut).length; ck(pos / ALL.length < 0.06 && multi > 100, `편승 · 지상 이동이 필요한 로테이션 ${pos}개(6% 미만) · 체류 로테이션 ${multi}개`, [pos, multi]); }
/* 시험 범위: 기본 = 대구 · 광주 기지의 첫 주, FULL = 전부 */
const FULL = !!process.env.FULL, wTo = FULL ? to : from + 7 * D, ROTS = ALL.filter(r => r.s >= from && r.s < wTo && (FULL || ['TAE', 'KWJ'].includes(r.base))), SB = CREWA.standbyGen(ROTS, {}, { from, to: wTo }), PLAN = ROTS.concat(SB);
const SZ = CREWA.sizing(ROTS, {}, { from, to: wTo, months: FULL ? 1 : 0.23 }), TY = { NB: ['B738', 'B38M'], A330: ['A332', 'A333', 'A339'], B777: ['B77W'] };
/* ── 가상 승무원 명부 ── */
[st, j] = await call(CS, 'POST', 'crew/pool', { rows: [{ job: 'fc', rank: 'CAP', base: 'TAE', types: ['B738'], n: 1 }] }); ck(st === 404, '가상 승무원 만들기는 관리 권한(crew 4 전사)만', st);
{ let made = 0; const spec = SZ.map(g => ({ job: g.job, rank: g.pos, base: g.base, types: g.job === 'fc' ? TY[g.fleet] : [], n: g.need + 2 })), q = [];
  for (const x of spec) for (let n = x.n; n > 0; n -= 300) q.push(Object.assign({}, x, { n: Math.min(300, n) }));
  for (const x of q) { [st, j] = await call(MK, 'POST', 'crew/pool', { rows: [x] }); if (st !== 200) { console.log(st, j); break; } made += j.n; }
  const [, pc] = await call(CS, 'GET', 'crew/pool'), tot = pc.rows.filter(r => r.pool).reduce((s, r) => s + r.n, 0);
  const [, cl] = await call(CS, 'GET', 'sync?ev=0&cv=x'), inList = (cl.users || []).filter(u => /^vc/.test(u.id)).length, [sp, pp] = await call(CS, 'GET', 'crew/people');
  ck(made === tot && tot === spec.reduce((s, x) => s + x.n, 0) && inList === 0 && pp.rows.length === tot && n1(`SELECT COUNT(DISTINCT nm) n FROM users WHERE demo=2`) > Math.min(tot, 300) * 0.5, `가상 승무원 ${tot}명 등록 · 메신저/조직도 목록에는 없음 · 승무원 명부에는 있음`, [made, tot, inList, pp.rows.length]); }
/* 3.106.0 명부 맞추기: 남는 묶음의 가상 승무원 정리(앞으로 근무가 있는 사람 · 실제 직원은 그대로) */
{ const g = SZ.find(x => x.job === 'cc'), base = g.base, bases = base === 'SEL' ? ['ICN', 'GMP', 'SEL'] : [base], cnt = () => n1(`SELECT COUNT(*) n FROM users u JOIN hr_emp e ON e.uid=u.id JOIN cr_crew c ON c.uid=u.id WHERE u.demo=2 AND e.job='cc' AND c.rnk='${g.pos}' AND e.base IN (${bases.map(b => `'${b}'`).join(',')})`);
  const c0 = cnt(), keep = sq.prepare(`SELECT u.id FROM users u JOIN hr_emp e ON e.uid=u.id JOIN cr_crew c ON c.uid=u.id WHERE u.demo=2 AND e.job='cc' AND c.rnk=? AND e.base IN (${bases.map(() => '?').join(',')}) LIMIT 1`).get(g.pos, ...bases).id;
  sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, as_t, ae_t, legs, src, ref, st, ym, by_uid, t, u) VALUES('trimkeep', ?, 'flt', ?, ?, 0, 0, '[]', 'crew', 'x', 'plan', '2099-01', 'x', 1, 1)`).run(keep, Date.now() + 5 * 864e5, Date.now() + 5 * 864e5 + 3600e3);
  const [t0] = await call(CS, 'POST', 'crew/pool/trim', { rows: [{ job: 'cc', rank: g.pos, bases, n: 2 }] }), [t1, j1] = await call(MK, 'POST', 'crew/pool/trim', { rows: [{ job: 'cc', rank: g.pos, bases, n: 2 }] }), c1 = cnt();
  const [t2, j2] = await call(MK, 'POST', 'crew/pool/trim', { rows: [{ job: 'cc', rank: g.pos, bases, n: 400 }] }), c2 = cnt(), kept = n1(`SELECT COUNT(*) n FROM users WHERE id='${keep}'`);
  ck(t0 === 404 && t1 === 200 && j1.n === 2 && j1.got[0] === 2 && c1 === c0 - 2 && t2 === 200 && c2 === 1 && kept === 1, '명부 맞추기: 남는 가상 승무원 정리(관리 권한만 · 묶음별 n명 · 앞으로 근무가 있는 사람은 남김)', [t0, t1, j1, c0, c1, t2, j2.n, c2, kept]);
  sq.prepare(`DELETE FROM wk_duties WHERE id='trimkeep'`).run();
  /* W542-09: 선택한 뒤 지우기 전에(배치 직전) 앞으로의 근무가 생기면 묶음 전체를 되돌림 */
  { const ids = sq.prepare(`SELECT u.id FROM users u JOIN hr_emp e ON e.uid=u.id JOIN cr_crew c ON c.uid=u.id WHERE u.demo=2 AND e.job='cc' AND c.rnk=? AND e.base IN (${bases.map(() => '?').join(',')})`).all(g.pos, ...bases).map(r => r.id), b0 = cnt();
    GATE = { then(res) { GATE = null; ids.forEach((id, i) => sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, as_t, ae_t, legs, src, ref, st, ym, by_uid, t, u) VALUES(?, ?, 'flt', ?, ?, 0, 0, '[]', 'crew', 'x', 'plan', '2099-01', 'x', 1, 1)`).run('race' + i, id, Date.now() + 5 * 864e5, Date.now() + 5 * 864e5 + 3600e3)); res(); } };
    const [tr, jr] = await call(MK, 'POST', 'crew/pool/trim', { rows: [{ job: 'cc', rank: g.pos, bases, n: 1 }] }), b1 = cnt(), kd = n1(`SELECT COUNT(*) n FROM wk_duties WHERE id LIKE 'race%'`);
    ck(b0 >= 1 && tr === 409 && b1 === b0 && kd === ids.length, 'W542-09 정리 직전에 생긴 앞으로의 근무 — 409로 되돌리고 승무원 · 근무 그대로', [b0, tr, jr.err, b1, kd, ids.length]); GATE = null; sq.prepare(`DELETE FROM wk_duties WHERE id LIKE 'race%'`).run(); }
  const [, pa] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: g.pos, base: base === 'SEL' ? 'ICN' : base, types: [], n: c0 - 1 }] }); }
/* W542-06: 명부(cr_crew) 등급 줄이 없는 인사 연동 객실 직원도 crew/pool 집계에서 crew/people과 같은 등급(CC) */
{ const x = await mkUser('pr6', '연동객실', '객실승무1팀'); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, join_d, u) VALUES(?, 'cc', 'TAE', 'on', '2020-01-01', 0) ON CONFLICT(uid) DO UPDATE SET job='cc', base='TAE', st='on'`).run(x.id); sq.prepare(`DELETE FROM cr_crew WHERE uid=?`).run(x.id);
  const [, pl] = await call(MK, 'GET', 'crew/pool'), [, pp] = await call(MK, 'GET', 'crew/people'), me = (pp.rows || []).find(r => r.uid === x.id), blank = (pl.rows || []).filter(r => r.job === 'cc' && !r.rank).reduce((s, r) => s + r.n, 0);
  ck(me && me.rank === 'CC' && blank === 0, 'W542-06 인사 연동 직원 등급: crew/people CC = crew/pool CC(빈 등급 0)', [me && me.rank, blank]); }
/* ── Cloudflare D1 아끼기: 하루 저장 한도 ── */
{ const [, m0] = await call(CS, 'GET', `crew/month?ym=${YM}`), [s1] = await call(CS, 'POST', 'crew/month', { ym: YM, wcap: 2000 }), [s2] = await call(MK, 'POST', 'crew/month', { ym: YM, wcap: m0.budget.used + 100 }), [s3, j3] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'TAE', types: [], n: 30 }] }), [, m1] = await call(CS, 'GET', `crew/month?ym=${YM}`);
  const [s4] = await call(MK, 'POST', 'crew/month', { ym: YM, wcap: FULL ? 400000 : 60000 });
  ck(m0.budget.used > 0 && m0.budget.cap === 50000 && s1 === 404 && s2 === 200 && s3 === 429 && /한도/.test(j3.err) && m1.budget.used === m0.budget.used && s4 === 200, `하루 저장 한도: 명부 등록에 ${m0.budget.used}행 사용 · 기본 한도 50,000 · 한도를 넘으면 429(아무것도 저장 안 함) · 한도 바꾸기는 관리 권한만`, [m0.budget, s1, s2, s3, j3.err, m1.budget]); }
/* ── 인사 연동: 인사에서 운항 직군으로 들어온 사람 ── */
sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?, 'fc', 'TAE', 'on', ?)`).run(NEWFO.id, Date.now()); sq.prepare(`UPDATE users SET ttl='부기장' WHERE id=?`).run(NEWFO.id);
{ const [, pp] = await call(CS, 'GET', 'crew/people'), me = pp.rows.find(x => x.uid === NEWFO.id), [, mo] = await call(CS, 'GET', `crew/month?ym=${YM}`);
  ck(me && me.rank === 'FO' && me.types.length === 0 && mo.noQual.some(x => x.uid === NEWFO.id), '인사 연동: 인사에서 운항 직군(직책 부기장)으로 들어오면 명부에 자동(등급 FO) · 기종이 없어 「자격 미지정」으로 표시', [me, mo.noQual.length]); }
/* ── 페어링 올리기 ── */
const rowsOf = R => R.duties.map(d => ({ code: d.code, rot: R.code, kind: d.kind, s: d.s, e: d.e, legs: d.legs, comp: d.comp, restCls: d.restCls, ccExtra: d.ccExtra, acType: d.acType, base: R.base, need: R.need, rk: R.rk, cat: R.cat, src: 'bc', posn: R.pos ? R.pos.kind + '>' + R.pos.to : '' }));
const UP = PLAN.flatMap(rowsOf), PID = {}; t0 = Date.now();
for (let i = 0; i < UP.length; i += 300) { const part = UP.slice(i, i + 300); [st, j] = await call(CS, 'POST', 'crew/pairs', { rows: part }); if (st !== 200) { console.log('pairs', st, JSON.stringify(j).slice(0, 400)); break; } part.forEach((x, k) => PID[x.code] = j.ids[k]); }
{ const got = []; let after = ''; do { [st, j] = await call(CS, 'GET', `crew/pairs?lite=1&from=${from - 9 * D}&to=${to + 9 * D}&after=${after}`); got.push(...j.rows); after = j.next; } while (after);
  const keys = new Set(got.flatMap(x => x.legs.filter(l => !l.dh).map(l => l.k))), want = ROTS.flatMap(r => r.duties.flatMap(d => d.legs.filter(l => !l.dh).map(l => l.k)));
  ck(got.length === UP.length && want.every(k => keys.has(k)) && got.every(x => x.src === 'bc' && x.rk) && got.some(x => x.kind === 'hsb'), `페어링 ${UP.length}줄 등록(${Date.now() - t0}ms) · 달 전체 나눠 받기 · 구간마다 바차트 편 키 · 대기(자택) 근무 포함`, [got.length, UP.length]); }
/* ── 자동 배정(화면 엔진) → 서버에 올리기 ── */
const [, PP] = await call(CS, 'GET', 'crew/people'); t0 = Date.now();
const OUT = CREWA.roster({ rots: PLAN, crew: PP.rows.map(x => ({ uid: x.uid, job: x.job, rank: x.rank, base: x.base, types: x.types, on: x.on })), from, to }, {}, { tz: BC.tz }), tRos = Date.now() - t0, RM = Object.fromEntries(PLAN.map(r => [r.code, r]));
ck(OUT.stats.fill === 1 && OUT.asg.length > 0 && !OUT.asg.some(a => a.uid === NEWFO.id), `자동 배정: 자리 ${OUT.stats.seats}개 100% · 배정 ${OUT.asg.length}건(${tRos}ms) · 기종 자격 없는 새 부기장은 배정되지 않음`, [OUT.stats.fill, OUT.open.slice(0, 3)]);
{ const rows = OUT.asg.flatMap(a => RM[a.rot].duties.map(d => ({ pair: PID[d.code], pos: a.pos, uid: a.uid }))).sort((a, b) => (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0)); let n = 0, bad = [], calls = 0; t0 = Date.now();
  for (let i = 0; i < rows.length;) { let e = i; const us = new Set(); while (e < rows.length && e - i < 600) { us.add(rows[e].uid); if (us.size > 40) break; e++; } [st, j] = await call(CS, 'POST', 'crew/plan', { rows: rows.slice(i, e) }); calls++; if (st !== 200) { console.log('plan', st, j); break; } n += j.n; bad = bad.concat(j.bad); i = e; }
  ck(n === rows.length && !bad.length && n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='plan'`) === n, `자동 배정 올리기: ${n}줄 모두 서버 재점검 통과 · 작성 중으로 저장(${calls}번 · ${Date.now() - t0}ms)`, [n, rows.length, bad.slice(0, 3)]);
  const [s2, j2] = await call(CS, 'POST', 'crew/plan', { rows: rows.slice(0, 5) }); ck(s2 === 200 && j2.n === 0 && j2.bad.length === 5 && /이미/.test(j2.bad[0][1]), '같은 줄을 다시 올리면 저장하지 않고 까닭을 돌려줌', j2);
  const [s3] = await call(E1, 'POST', 'crew/plan', { rows: rows.slice(0, 1) }); ck(s3 === 404, '일반 직원은 올릴 수 없음', s3); }
/* 서버 규정 재점검이 실제로 막는지: 같은 사람에게 휴식 없이 이어지는 두 근무 */
{ const fo = PP.rows.find(x => x.rank === 'FO' && x.base === 'TAE'), d0 = to + 3 * D, mk = (c, s, e) => ({ code: c, kind: 'flt', s, e, acType: 'B738', base: 'TAE', need: { CAP: 1, FO: 1 }, legs: [{ fl: 'TW9', dep: s + 2 * H, arr: e - H / 2, from: 'TAE', to: 'CJU' }] });
  const [, r] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('X-1', d0, d0 + 6 * H), mk('X-2', d0 + 9 * H, d0 + 15 * H)] }), [s4, j4] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: r.ids[0], pos: 'FO', uid: fo.uid }, { pair: r.ids[1], pos: 'FO', uid: fo.uid }] });
  ck(s4 === 200 && j4.n === 0 && j4.bad.length === 2 && j4.bad.some(x => /규정/.test(x[1])), '서버 재점검: 휴식이 모자라는 배정은 저장하지 않음', j4); for (const id of r.ids) await call(CS, 'POST', `crew/pairs/${id}/del`, {}); }
/* ── 월간 확정 ── */
{ const [, m0] = await call(CS, 'GET', `crew/month?ym=${YM}`), [s5, j5] = await call(CS, 'POST', 'crew/month', { ym: YM, act: 'pub' }), [, m1] = await call(CS, 'GET', `crew/month?ym=${YM}`), [s6, j6] = await call(CS, 'POST', 'crew/month', { ym: YM, act: 'pub' });
  ck(m0.st === 'draft' && m0.due === '2026-12-20' && m0.plan > 0 && m0.pub === 0 && s5 === 200 && j5.n === m0.plan && m1.st === 'pub' && m1.plan === 0 && m1.pub === m0.plan && m1.pubBy === '스케줄 담당' && j6.n === 0 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE st='pub' AND ack_t=0 AND uid IN (SELECT id FROM users WHERE demo=2)`) === 0,
    `월간 확정: 기한 기본 = 전달 20일 · 한 번에 ${j5.n}건 ${j5.people}명 확정 · 다시 눌러도 그대로 · 가상 승무원은 확인된 것으로`, [m0, j5, m1.st]);
  /* W480-01: 월간 확정 범위 = 그 달에 근무가 있는 로테이션 전체(달 넘는 근무 포함) · 로테이션 번호 없는 독립 근무는 그 달 시작만 · 화면 집계도 같은 조건 */
  { await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'TAE', types: [], n: 1 }] }); const cc = sq.prepare(`SELECT u.id AS uid FROM users u JOIN hr_emp e ON e.uid=u.id AND e.job='cc' AND e.st='on' WHERE u.demo=2 AND NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.uid=u.id) ORDER BY e.eno DESC LIMIT 1`).get();   /* W482-09: 방금 만든 시험 전용 인원(근무 없음) */
    const mk = (c, rot, s, a, b) => ({ code: c, rot, kind: 'flt', s, e: s + 6 * H, acType: 'B738', base: 'TAE', need: { CC: 1 }, legs: [{ fl: 'TW8', dep: s + 2 * H, arr: s + 5 * H, from: a, to: b }] });
    const [sp, rp] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('IND-1228', '', from - 4 * D + H, 'TAE', 'TAE'), mk('XP-1231/1', 'XP-1231', from - D + H, 'TAE', 'CJU'), mk('XP-1231/2', 'XP-1231', from + H, 'CJU', 'TAE'), mk('XN-0131/1', 'XN-0131', to - D + H, 'TAE', 'CJU'), mk('XN-0131/2', 'XN-0131', to + H, 'CJU', 'TAE')] });
    const [sq2, jq] = await call(CS, 'POST', 'crew/plan', { rows: rp.ids.map(id => ({ pair: id, pos: 'CC', uid: cc.uid })) }), [, mA] = await call(CS, 'GET', `crew/month?ym=${YM}`);
    const [sp8, j8] = await call(CS, 'POST', 'crew/month', { ym: YM, act: 'pub' }), stOf = id => (sq.prepare(`SELECT st FROM wk_duties WHERE ref=? AND st<>'cancel'`).get(id) || { st: '(없음)' }).st;
    ck(sp === 200 && jq.n === 5 && mA.plan === 4 && j8.n === 4 && stOf(rp.ids[0]) === 'plan' && rp.ids.slice(1).every(id => stOf(id) === 'pub'), 'W480-01 월간 확정: 12/31~1/1 · 1/31~2/1 로테이션은 앞뒤 근무까지 함께 확정 · 12/28 독립 근무는 작성 중 그대로 · 화면 집계(4) = 확정 건수', [sp, jq.n, jq.bad, mA.plan, j8, rp.ids.map(stOf)]);
    for (const id of rp.ids) await call(CS, 'POST', `crew/pairs/${id}/del`, { all: 1 }); }
  const [s7] = await call(CS, 'POST', 'crew/month', { ym: YM, due: '2026-12-18' }), [, m2] = await call(CS, 'GET', `crew/month?ym=${YM}`); ck(s7 === 200 && m2.due === '2026-12-18' && !m2.dueDflt, '확정 기한 바꾸기', m2.due); }
/* ── 바차트 변경 → 편성 필요 알림 ── */
const srvLegs = async () => { const got = []; let after = ''; do { const [, r] = await call(CS, 'GET', `crew/pairs?lite=1&from=${from - 9 * D}&to=${to + 9 * D}&after=${after}`); got.push(...r.rows); after = r.next; } while (after); return got.flatMap(x => x.legs.map(l => Object.assign({}, l, { pair: x.id, code: x.code, rot: x.rot, acType: x.acType, n: Object.values(x.fill).reduce((s, v) => s + v[0] + v[1], 0) }))); };
{ const mine = new Set(ROTS.flatMap(r => r.duties.flatMap(d => d.legs.filter(l => !l.dh).map(l => l.k)))), cur = BC.legs.filter(l => mine.has(l.k)).map(l => Object.assign({}, l));
  const S0 = await srvLegs(), same = CREWA.diffLegs(cur, S0, {}, { from, to: wTo }); ck(same.length === 0, '바차트와 서버가 같으면 변경 0건', same.slice(0, 3));
  const dly = cur.find(l => l.dep > from + 2 * D && l.from === 'TAE'), cnl = cur.find(l => l.dep > from + 3 * D && l.from === 'KWJ'); dly.dep += 50 * 60e3; dly.arr += 50 * 60e3; cnl.cnl = 1;
  cur.push({ k: 'TW9901|2027-01-05|TAE', fn: 'TW9901', from: 'TAE', to: 'CJU', dep: from + 4 * D + 5 * H, arr: from + 4 * D + 6 * H, ty: 'B738', kind: 'C', seats: 189, dom: 1 }, { k: 'TW9902|2027-01-05|CJU', fn: 'TW9902', from: 'CJU', to: 'TAE', dep: from + 4 * D + 7 * H, arr: from + 4 * D + 8 * H, ty: 'B738', kind: 'C', seats: 189, dom: 1 });
  const df = CREWA.diffLegs(cur, S0, {}, { from, to: wTo }), kinds = df.map(x => x.kind).sort().join(',');
  ck(kinds === 'add,add,cnl,time' && df.find(x => x.kind === 'time').n > 0 && df.find(x => x.kind === 'add').irr === 1, '변경 비교: 지연 1 · 결항 1 · 부정기 추가 2(배정 인원 표시)', df);
  const items = df.map(x => ({ id: (x.kind + ':' + x.k + ':' + Math.round(x.dep / 6e4)), kind: x.kind, k: x.k, d: x.dep, info: { fn: x.fn, from: x.from, to: x.to, dep: x.dep, arr: x.arr, dep0: x.dep0 || 0, code: x.code || '', n: x.n || 0 } }));
  const [s8, j8] = await call(CS, 'POST', 'crew/alerts', { from, to: wTo, items }), [, j9] = await call(CS, 'POST', 'crew/alerts', { from, to: wTo, items }), [, al] = await call(CS, 'GET', 'crew/alerts'), [, mo] = await call(CS, 'GET', `crew/month?ym=${YM}`);
  ck(s8 === 200 && j8.added === 4 && j9.added === 0 && al.rows.length === 4 && mo.alerts === 4 && al.rows[0].info.fn, '알림 올리기: 4건 · 다시 올려도 늘지 않음 · 달 상태에 열린 알림 수', [j8, j9, al.rows.length]);
  /* 추가편 → 페어링 생성 → 대기 호출로 자동 배정 */
  const add = CREWA.pairGen(cur.filter(l => /^TW99/.test(l.fn)), {}, { tz: BC.tz }); ck(add.length === 1 && add[0].duties[0].legs.length === 2 && add[0].base === 'TAE', '추가편 2개 → 왕복 로테이션 1개(대구 기지)', add.map(r => [r.code, r.base, r.duties.length]));
  const [, r1] = await call(CS, 'POST', 'crew/pairs', { rows: add.flatMap(rowsOf) }); add[0].duties.forEach((d, i) => PID[d.code] = r1.ids[i]);
  const busy = {}; let after = ''; do { const [, r] = await call(CS, 'GET', `crew/duties?from=${from - 36 * D}&to=${wTo + 8 * D}&after=${after}`); for (const x of r.rows) (busy[x[1]] = busy[x[1]] || []).push({ id: x[0], kind: x[2], s: x[3], e: x[4], comp: x[8], restCls: x[9], ccExtra: x[10], acType: x[11], legs: x[12].map(l => ({ dep: l[0], arr: l[1], from: l[2], to: l[3], dh: l[4] })) }); after = r.next; } while (after);
  const o2 = CREWA.roster({ rots: add, crew: PP.rows.map(x => ({ uid: x.uid, job: x.job, rank: x.rank, base: x.base, types: x.types, on: x.on })), busy, from, to }, {}, { tz: BC.tz, callout: 1 }), sbyN = o2.asg.filter(a => a.sby).length;
  const [s10, j10] = await call(CS, 'POST', 'crew/plan', { rows: o2.asg.map(a => ({ pair: PID[add[0].duties[0].code], pos: a.pos, uid: a.uid, sby: a.sby })) });
  ck(o2.stats.fill === 1 && sbyN >= 2 && s10 === 200 && j10.n === o2.asg.length && !j10.bad.length && n1(`SELECT COUNT(*) n FROM wk_duties WHERE kind='hsb' AND st='cancel'`) === sbyN, `추가편 자동 배정: 그날 대기(스탠바이) 승무원 ${sbyN}명을 먼저 호출 · 대기 근무는 취소로 바뀜`, [o2.stats, sbyN, j10]);
  const [s11] = await call(CS, 'POST', `crew/alerts/${encodeURIComponent(items.find(x => x.kind === 'add').id)}`, { how: '자동 배정' }), [, al2] = await call(CS, 'GET', 'crew/alerts');
  const back = items.filter(x => x.kind !== 'time'), [, j12] = await call(CS, 'POST', 'crew/alerts', { from, to: wTo, items: back }), [, al3] = await call(CS, 'GET', 'crew/alerts'), [, lg] = await call(CS, 'GET', `crew/log?act=bc`);
  ck(s11 === 200 && al2.rows.length === 3 && j12.closed === 1 && al3.rows.length === 2 && lg.rows.some(x => x.act === 'cr_alert') && lg.rows.some(x => x.act === 'cr_alert_done'), '알림 처리: 처리하면 닫힘 · 바차트에서 되돌린 변경은 자동으로 닫힘 · 수정 이력에 남음', [al2.rows.length, j12, al3.rows.length]); }
/* ── W480 동시성 · 한도 · 알림 재발 ── */
{ const today = () => new Date(Date.now() + 9 * H).toISOString().slice(0, 10), setUsed = n => sq.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_wq', ?, 0) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).run(today() + ':' + n), used = () => Number(String(sq.prepare(`SELECT v FROM settings WHERE k='crew_wq'`).get().v).split(':')[1]);
  const [, cap0] = await call(MK, 'GET', `crew/month?ym=${YM}`); await call(MK, 'POST', 'crew/month', { ym: YM, wcap: 1000000 }); setUsed(0);
  const [sP] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'TAE', types: [], n: 4 }] }), V = sq.prepare(`SELECT u.id FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.demo=2 AND e.job='cc' ORDER BY e.eno DESC LIMIT 4`).all().map(x => x.id);
  const d0 = to + 12 * D, mk = (c, kind, s, e, src) => ({ code: c, kind, s, e, acType: 'B738', base: 'TAE', need: { CC: 1 }, src: src || '', legs: kind === 'flt' ? [{ fl: 'TW7', dep: s + H, arr: e - H / 2, from: 'TAE', to: 'TAE' }] : [] });
  /* W480-03: 같은 자리에 두 사람을 동시에 */
  const [, pr] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('CC1', 'flt', d0, d0 + 5 * H)] }), gate = () => { GATE = new Promise(r => setTimeout(() => { GATE = null; r(); }, 300)); }; gate(); const RR = await Promise.all([call(CS, 'POST', 'crew/plan', { rows: [{ pair: pr.ids[0], pos: 'CC', uid: V[0] }] }), call(CS, 'POST', 'crew/plan', { rows: [{ pair: pr.ids[0], pos: 'CC', uid: V[1] }] })]);
  ck(n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=? AND st<>'cancel'`, pr.ids[0]) === 1 && RR.filter(([st2, j2]) => st2 === 200 && j2.n === 1).length === 1 && RR.some(([st2]) => st2 === 409), 'W480-03 동시 배정: 한 자리에 한 명만 · 뒤 요청은 409(다시 불러오기 안내)', RR.map(x => [x[0], x[1].n, x[1].err]));
  /* W480-04: 거절된 호출 줄 때문에 대기 근무가 지워지지 않음 */
  const d1 = d0 + 3 * D, [, p4] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('SB4', 'hsb', d1, d1 + 2 * H), mk('GD4', 'gnd', d1 + 2 * H, d1 + 4 * H), mk('FL4', 'flt', d1 + H, d1 + 3 * H), mk('NX4', 'flt', d1 + 4 * D, d1 + 4 * D + 5 * H)] });
  await call(CS, 'POST', 'crew/plan', { rows: [{ pair: p4.ids[0], pos: 'CC', uid: V[2] }, { pair: p4.ids[1], pos: 'CC', uid: V[2] }] }); const sbId = sq.prepare(`SELECT id FROM wk_duties WHERE ref=?`).get(p4.ids[0]).id;
  const [s4b, j4b] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: p4.ids[2], pos: 'CC', uid: V[2], sby: sbId }, { pair: p4.ids[3], pos: 'CC', uid: V[2] }] });
  ck(s4b === 200 && j4b.n === 1 && j4b.bad.length === 1 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE id=? AND st<>'cancel'`, sbId) === 1, 'W480-04 호출 줄이 거절되면 대기 근무는 그대로 · 다른 정상 줄만 저장', [s4b, j4b]);
  /* W516-02: 이 근무와 겹치지 않는 대기 번호를 보내도 대기 근무는 그대로(겹치는 근무에만 해제) */
  { const [, p5] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('NX5', 'flt', d1 + 6 * D, d1 + 6 * D + 5 * H)] }); const [s5, j5] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: p5.ids[0], pos: 'CC', uid: V[2], sby: sbId }] });
    ck(s5 === 200 && j5.n === 1 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE id=? AND st<>'cancel'`, sbId) === 1, 'W516-02 겹치지 않는 근무에 붙은 대기 번호로는 대기 근무를 지우지 않음', [s5, j5]); }
  /* 3.53.0 편 → 승무원 · 추가 탑승자(GD) */
  { const pr = sq.prepare(`SELECT id, legs FROM cr_pairs WHERE legs LIKE '%"k":%' AND st='open' LIMIT 1`).get(), lk = JSON.parse(pr.legs).find(l => l.k && !l.dh).k;
    const [g1, j1] = await call(CS, 'GET', 'crew/leg?k=' + encodeURIComponent(lk)), [a1, ja] = await call(CS, 'POST', 'crew/extra', { k: lk, fn: 'TW1', kind: 'obs', nm: '점검 옵저버', note: '국토부' }), [a2] = await call(CS, 'POST', 'crew/extra', { k: lk, kind: 'zz', nm: 'x' });
    const [, j2] = await call(CS, 'GET', 'crew/leg?k=' + encodeURIComponent(lk)), [d1] = await call(CS, 'POST', `crew/extra/${ja.id}/del`, {}), [, j3] = await call(CS, 'GET', 'crew/leg?k=' + encodeURIComponent(lk));
    ck(g1 === 200 && j1.pairs.some(x => x.id === pr.id) && a1 === 200 && a2 === 400 && j2.extra.length === 1 && j2.extra[0].nm === '점검 옵저버' && d1 === 200 && j3.extra.length === 0, '3.53.0 편 → 페어링 · 승무원 · 추가 탑승자 넣기 · 빼기', [g1, j1.pairs.length, a1, a2, j2.extra.length, d1, j3.extra.length]); }
  /* W480-05: 하루 한도 동시 저장 — 더하기 + 같은 묶음 안 확인 */
  await call(MK, 'POST', 'crew/month', { ym: YM, wcap: 1000 }); setUsed(0); const big = k => [...Array(200)].map((_, i) => mk(`QA${k}-${i}`, 'flt', d0 + 20 * D + i * 6 * H, d0 + 20 * D + i * 6 * H + 4 * H, 'bc'));
  gate(); const R5 = await Promise.all([call(CS, 'POST', 'crew/pairs', { rows: big('A') }), call(CS, 'POST', 'crew/pairs', { rows: big('B') })]);
  ck(R5.filter(x => x[0] === 200).length === 1 && R5.some(x => x[0] === 409 || x[0] === 429) && used() === 600 && n1(`SELECT COUNT(*) n FROM cr_pairs WHERE code LIKE 'QA%'`) === 200, 'W480-05 동시 저장: 한도 1,000행 안에서 한 요청(600행)만 · 사용량 600 그대로 기록', [R5.map(x => x[0]), used()]);
  /* W480-09: 작은 바차트 등록도 셈 · 손 등록은 안 셈 · 지울 것 없으면 안 셈 */
  setUsed(0); await call(CS, 'POST', 'crew/pairs', { rows: [mk('QB-1', 'flt', d0 + 60 * D, d0 + 60 * D + 4 * H, 'bc')] }); const u1 = used(); await call(CS, 'POST', 'crew/pairs', { rows: [mk('QM-1', 'flt', d0 + 61 * D, d0 + 61 * D + 4 * H)] }); const u2 = used();
  const [sc0, jc0] = await call(CS, 'POST', 'crew/gen/clear', { from: d0 + 90 * D, to: d0 + 95 * D }), u3 = used();
  ck(u1 === 3 && u2 === 3 && sc0 === 200 && jc0.duties === 0 && u3 === 3, 'W480-09 바차트 1줄 등록 3행 · 손 등록 0행 · 지울 것 없는 다시 만들기 0행', [u1, u2, jc0, u3]);
  /* W480-08: 되돌림으로 닫힌 알림이 다시 생기면 다시 엶 · 내용이 바뀌면 갱신 · 처리한 뒤 사라졌다 다시 생겨도 엶 */
  await call(MK, 'POST', 'crew/month', { ym: YM, wcap: 1000000 }); const f8 = to + 1 * D, t8 = f8 + 10 * D, it = (i, arr) => ({ id: 'time:QA' + i + '|x:' + (f8 + i * H) / 6e4, kind: 'time', k: 'QA' + i + '|x', d: f8 + i * H, info: { fn: 'QA' + i, dep: f8 + i * H, arr: arr || f8 + i * H + H } });
  const L10 = [...Array(10)].map((_, i) => it(i)), [, a1] = await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: L10 }), [, a2] = await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: [] }), [, a3] = await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: L10 });
  const L10b = L10.map((x, i) => i ? x : it(0, f8 + 3 * H)), [, a4] = await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: L10b }), inf0 = JSON.parse(sq.prepare(`SELECT info FROM cr_alerts WHERE id=?`).get(L10[0].id).info);
  await call(CS, 'POST', `crew/alerts/${encodeURIComponent(L10[1].id)}`, { how: '시각 반영' }); await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: L10b.filter((x, i) => i !== 1) }); const [, a6] = await call(CS, 'POST', 'crew/alerts', { from: f8, to: t8, items: L10b });
  const op = () => n1(`SELECT COUNT(*) n FROM cr_alerts WHERE id LIKE 'time:QA%' AND st='open'`);
  ck(a1.added === 10 && a2.closed === 10 && a3.added === 10 && a4.added === 1 && inf0.arr === f8 + 3 * H && a6.added === 1 && op() === 10, 'W480-08 같은 변경 재발 → 다시 열림(10건) · 도착만 바뀌어도 내용 갱신 · 처리 뒤 사라졌다 다시 생기면 다시 엶', [a1, a2, a3, a4, a6, op()]);
  /* W480-16: 사번은 가장 큰 번호 다음부터 — 삭제한 뒤 다시 만들어도 겹치지 않음 */
  const mx = () => sq.prepare(`SELECT MAX(eno) AS m, COUNT(*) AS n, COUNT(DISTINCT eno) AS d FROM hr_emp WHERE eno LIKE 'VC%'`).get(); const b16 = mx(); { const lo1 = sq.prepare(`SELECT uid FROM hr_emp WHERE eno LIKE 'VC%' AND uid NOT IN (SELECT uid FROM wk_duties) ORDER BY eno LIMIT 1`).get().uid; for (const tb of ['cr_crew', 'hr_emp']) sq.prepare(`DELETE FROM ${tb} WHERE uid=?`).run(lo1); sq.prepare(`DELETE FROM users WHERE id=?`).run(lo1); }
  const [s16] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'TAE', types: [], n: 2 }] }), a16 = mx(); ck(s16 === 200 && a16.n === a16.d && a16.m > b16.m, 'W480-16 사번 겹침 없음(한 명 삭제한 뒤 2명 추가)', [s16, b16, a16]);
  /* W480-12: 기종 자격 묶음 — B38M 자격 부기장은 B738 편 가능(엔진과 같음) · A332 자격은 불가 */
  { await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'fc', rank: 'FO', base: 'TAE', types: ['B38M'], n: 1 }, { job: 'fc', rank: 'FO', base: 'TAE', types: ['A332'], n: 1 }] });
    const F2 = sq.prepare(`SELECT u.id, c.types FROM users u JOIN cr_crew c ON c.uid=u.id JOIN hr_emp e ON e.uid=u.id WHERE u.demo=2 ORDER BY e.eno DESC LIMIT 2`).all(), m38 = F2.find(x => /B38M/.test(x.types)).id, a32 = F2.find(x => /A332/.test(x.types)).id, s12 = d0 + 50 * D;
    const [, p12] = await call(CS, 'POST', 'crew/pairs', { rows: [{ code: 'Q12A', kind: 'flt', s: s12, e: s12 + 5 * H, acType: 'B738', base: 'TAE', need: { FO: 2 }, legs: [{ fl: 'TW5', dep: s12 + 2 * H, arr: s12 + 4 * H, from: 'TAE', to: 'CJU' }] }] });
    const [, j12] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: p12.ids[0], pos: 'FO', uid: m38 }, { pair: p12.ids[0], pos: 'FO', uid: a32 }] });
    const dl = CREWA.diffLegs([{ k: 'x1', fn: 'X1', from: 'TAE', to: 'CJU', dep: 1, arr: 2, ty: 'B38M' }], [{ k: 'x1', fl: 'X1', from: 'TAE', to: 'CJU', dep: 1, arr: 2, acType: 'B738' }]);
    ck(j12.n === 1 && j12.bad.length === 1 && /A332|B738/.test(j12.bad[0][1]) && dl.length === 1 && dl[0].kind === 'type' && dl[0].fleet === 0, 'W480-12 B38M 자격 → B738 편 배정(서버 = 엔진) · A332 자격은 거절 · B738→B38M 세부 기종 변경도 알림(자격 묶음 같음 표시)', [j12, dl]); }
  /* W480-13: 근무 하나로도 규정을 넘는 페어링은 서버가 등록 거절 */
  { const s13 = d0 + 55 * D, [s13s, j13] = await call(CS, 'POST', 'crew/pairs', { rows: [{ code: 'Q13', kind: 'flt', s: s13, e: s13 + 20 * H, acType: 'B738', base: 'KWJ', need: { CAP: 1, FO: 1, PUR: 1 }, src: 'bc', legs: [{ fl: 'TW4', dep: s13 + 2 * H, arr: s13 + 19 * H, from: 'KWJ', to: 'CJU' }] }] });
    ck(s13s === 400 && /규정을 넘는 근무/.test(JSON.stringify(j13.bad)) && n1(`SELECT COUNT(*) n FROM cr_pairs WHERE code='Q13'`) === 0, 'W480-13 17시간 한 구간 페어링은 서버가 등록 거절', [s13s, j13]); }
  /* W480-15: 12구간 직접 등록도 노선 키가 잘리지 않음 */
  { const AP = 'ICN-CJU-GMP-KWJ-TAE-PUS-CJJ-RSU-USN-WJU-HIN-KPO-GMP'.split('-'), s15 = d0 + 40 * D, L15 = AP.slice(1).map((ap, i) => ({ fl: 'TW6' + i, dep: s15 + 2 * H + i * 40 * 60e3, arr: s15 + 2 * H + i * 40 * 60e3 + 30 * 60e3, from: AP[i], to: ap }));
    const [s15s, j15] = await call(CS, 'POST', 'crew/pairs', { rows: [{ code: 'R12', kind: 'flt', s: s15, e: L15[11].arr + H, acType: 'B738', base: 'GMP', need: { CC: 1 }, legs: L15 }] }), rk = s15s === 200 ? sq.prepare(`SELECT rk FROM cr_pairs WHERE id=?`).get(j15.ids[0]).rk : '';
    ck(rk === AP.join('-'), 'W480-15 12구간 노선 키 전체 보존(53자)', [s15s, j15.err, rk]); }
  await call(MK, 'POST', 'crew/month', { ym: YM, wcap: cap0.budget.cap }); }
/* ── W482 재확인 지적 ── */
{ const today = () => new Date(Date.now() + 9 * H).toISOString().slice(0, 10), setUsed = n => sq.prepare(`INSERT INTO settings(k, v, u) VALUES('crew_wq', ?, 0) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).run(today() + ':' + n), used = () => Number(String(sq.prepare(`SELECT v FROM settings WHERE k='crew_wq'`).get().v).split(':')[1]);
  await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'TAE', types: [], n: 1 }] }); const cc = sq.prepare(`SELECT u.id AS uid FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.demo=2 AND e.job='cc' AND NOT EXISTS (SELECT 1 FROM wk_duties w WHERE w.uid=u.id) ORDER BY e.eno DESC LIMIT 1`).get();
  const mk = (c, rot, s, a, b) => ({ code: c, rot, kind: 'flt', s, e: s + 6 * H, acType: 'B738', base: 'TAE', need: { CC: 1 }, legs: [{ fl: 'TW8', dep: s + 2 * H, arr: s + 5 * H, from: a, to: b }] });
  /* W482-01: GAP(12/30 · 2/3, 1월 근무 없음)은 1월 확정에서 빠지고 FAR(12/9 · 1/2)은 통째로 · 1/1 02시 출발(출근 12/31)은 1월 */
  const ym2 = '2027-03', f3 = Date.UTC(2027, 2, 1) - 9 * H, t3 = Date.UTC(2027, 3, 1) - 9 * H, [, rp] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('GAP/1', 'GAP', f3 - 2 * D, 'TAE', 'CJU'), mk('GAP/2', 'GAP', t3 + 2 * D, 'CJU', 'TAE'), mk('FAR/1', 'FAR', f3 - 23 * D, 'TAE', 'CJU'), mk('FAR/2', 'FAR', f3 + D, 'CJU', 'TAE'), mk('EARLY', '', f3 - 2 * H, 'TAE', 'TAE')] });
  const [, jq] = await call(CS, 'POST', 'crew/plan', { rows: rp.ids.map(id => ({ pair: id, pos: 'CC', uid: cc.uid })) }), [, mA] = await call(CS, 'GET', `crew/month?ym=${ym2}`), [, j8] = await call(CS, 'POST', 'crew/month', { ym: ym2, act: 'pub' }), stOf = id => (sq.prepare(`SELECT st FROM wk_duties WHERE ref=? AND st<>'cancel'`).get(id) || { st: '(없음)' }).st;
  ck(jq.n === 5 && mA.plan === 3 && j8.n === 3 && stOf(rp.ids[0]) === 'plan' && stOf(rp.ids[1]) === 'plan' && ['pub'].includes(stOf(rp.ids[2])) && stOf(rp.ids[3]) === 'pub' && stOf(rp.ids[4]) === 'pub', 'W482-01 3월 근무 없는 GAP 제외 · FAR(2/6 · 3/2) 통째로 · 3/1 0시 출발(출근 2/28)은 3월 · 집계 = 확정', [jq.n, jq.bad, mA.plan, j8, rp.ids.map(stOf)]);
  for (const id of rp.ids) await call(CS, 'POST', `crew/pairs/${id}/del`, { all: 1 });
  /* W482-06: 바차트 1줄 + 손 1줄 = 3행 · 한도를 넘어도 알림은 남기고 사용량에 더함 */
  await call(MK, 'POST', 'crew/month', { ym: YM, wcap: 1000 }); setUsed(980); const s6 = to + 80 * D;
  await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(mk('MX-B', '', s6, 'TAE', 'CJU'), { src: 'bc' }), mk('MX-H', '', s6 + D, 'TAE', 'CJU')] }); const u1 = used();
  const it = i => ({ id: 'time:QZ' + i + '|x:' + i, kind: 'time', k: 'QZ' + i + '|x', d: s6 + i * H, info: { fn: 'QZ' + i } }), [, a6] = await call(CS, 'POST', 'crew/alerts', { from: s6 - D, to: s6 + 10 * D, items: [...Array(10)].map((_, i) => it(i)) }), u2 = used();
  ck(u1 === 983 && a6.added === 10 && u2 === 1013, 'W482-06 바차트 줄만 셈(983) · 한도 1,000을 넘어도 알림 10건 저장 · 사용량에 30행 더함(1,013)', [u1, a6, u2]);
  await call(MK, 'POST', 'crew/month', { ym: YM, wcap: 1000000 }); await call(CS, 'POST', 'crew/alerts', { from: s6 - D, to: s6 + 10 * D, items: [] });
  /* W482-08: 직접 등록 KWJ → CJU를 PUS로 고치면 노선 키도 KWJ-PUS */
  const s8 = to + 85 * D, [, r8] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('RT8', '', s8, 'KWJ', 'CJU')] }), cur8 = sq.prepare(`SELECT * FROM cr_pairs WHERE id=?`).get(r8.ids[0]);
  const [s8b, j8b] = await call(CS, 'POST', `crew/pairs/${r8.ids[0]}`, { rev: cur8.rev, code: 'RT8', kind: 'flt', s: s8, e: s8 + 6 * H, acType: 'B738', base: 'TAE', need: { CC: 1 }, legs: [{ fl: 'TW8', dep: s8 + 2 * H, arr: s8 + 5 * H, from: 'KWJ', to: 'PUS' }] }), rk8 = sq.prepare(`SELECT rk FROM cr_pairs WHERE id=?`).get(r8.ids[0]).rk;
  ck(s8b === 200 && rk8 === 'KWJ-PUS', 'W482-08 구간을 고치면 노선 키도 KWJ-PUS', [s8b, j8b, rk8]); }
/* ── 3.49.0 인사 변동(입사 전 · 휴직 · 퇴직 · 정직) · 보직자 월 편성 한도 ── */
{ const dstr = ms => new Date(ms + 9 * H).toISOString().slice(0, 10), U = [];
  for (const k of ['h1', 'h2', 'h3']) { const x = await mkUser(k, '인사' + k, '운항관리팀'); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, join_d, u) VALUES(?, 'cc', 'TAE', 'on', '2020-01-01', 0) ON CONFLICT(uid) DO UPDATE SET job='cc', base='TAE', st='on', join_d='2020-01-01'`).run(x.id); U.push(x.id); }
  const dx = to + 70 * D, mk = (c, s, ftH) => ({ code: c, kind: 'flt', s, e: s + (ftH + 3) * H, acType: 'B738', base: 'TAE', need: { CC: 1 }, legs: [{ fl: 'TW3', dep: s + 2 * H, arr: s + (2 + ftH) * H, from: 'TAE', to: 'CJU' }] });
  const [, mv1] = await call(MK, 'POST', 'hr/moves', { uid: U[0], d: dstr(dx - 2 * D), kind: 'leave', chg: { ltype: 'child' }, note: '육아휴직' });
  const [, pA] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('HA1', dx, 4), mk('HA2', dx + 3 * D, 4), mk('HA3', dx + 6 * D, 4)] });
  const [, j1] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: pA.ids[0], pos: 'CC', uid: U[0] }] }), [s1b, j1b] = await call(CS, 'POST', 'crew/assign', { pair: pA.ids[0], pos: 'CC', uid: U[0] });
  ck(mv1 && mv1.ok && mv1.applied === 0 && j1.n === 0 && /휴직/.test(j1.bad[0][1]) && s1b === 409 && /휴직/.test(j1b.err), '3.49.0 예정 휴직 발령 → 그 기간 배정 거절(자동 · 수동 모두)', [mv1, j1, j1b]);
  /* 배정 뒤 정직(징계) 발령 → 겹친 근무가 편성 필요(인사 변동)에 뜸 */
  const [, j2] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: pA.ids[1], pos: 'CC', uid: U[1] }] }), [, mv2] = await call(MK, 'POST', 'hr/moves', { uid: U[1], d: dstr(dx + 2 * D), kind: 'disc', chg: { dtype: 'susp', d2: dstr(dx + 4 * D) }, note: '징계' });
  const [, mvBad] = await call(MK, 'POST', 'hr/moves', { uid: U[1], d: dstr(dx + 2 * D), kind: 'disc', chg: { dtype: 'susp', d2: dstr(dx) } }), [, hc] = await call(CS, 'GET', 'crew/hrconf'), [sE] = await call(E1, 'GET', 'crew/hrconf');
  ck(j2.n === 1 && mv2.ok && !mvBad.ok && hc.rows.some(r => r.uid === U[1] && r.pair === pA.ids[1] && /정직/.test(r.why)) && !hc.rows.some(r => r.uid === U[0]) && sE === 404, '3.49.0 정직 발령 → 이미 잡힌 근무가 인사 변동 목록에 뜸 · 끝나는 날이 앞이면 거절 · 일반 직원은 못 봄', [j2.n, mv2, mvBad.err, hc.rows.slice(0, 2)]);
  const [, pp] = await call(CS, 'GET', 'crew/people'), r0 = pp.rows.find(x => x.uid === U[0]), r1 = pp.rows.find(x => x.uid === U[1]);
  ck(r0 && r0.away && r0.away.some(a => /휴직/.test(a[2])) && r1.away.some(a => /정직/.test(a[2])), '3.49.0 명부에 근무할 수 없는 기간(엔진이 배정에서 뺌)', [r0 && r0.away, r1 && r1.away]);
  const R9 = CREWA.roster({ rots: [{ code: 'HZ', base: 'TAE', fleet: 'NB', acType: 'B738', cat: 'dom', rk: 'CJU', s: dx, e: dx + 7 * H, ft: 4, days: 1, need: { CC: 1 }, duties: [{ code: 'HZ', kind: 'flt', s: dx, e: dx + 7 * H, ft: 4, comp: 'C1F1', legs: [{ fl: 'TW3', k: 'hz', dep: dx + 2 * H, arr: dx + 6 * H, from: 'TAE', to: 'CJU' }] }] }], crew: [r0].map(x => ({ uid: x.uid, job: 'cc', rank: 'CC', base: 'TAE', types: [], on: 1, away: x.away })), from: dx - 10 * D, to: dx + 20 * D }, {}, { tz: {} });
  ck(R9.asg.length === 0, '3.49.0 엔진: 휴직 기간 사람은 자동 배정하지 않음', R9.asg);
  /* 보직자 월 편성 한도 5시간: 4시간 근무 하나는 되고 두 번째(합 8시간)는 거절, 수동 배정도 거절 · 관리 권한 + 사유면 가능 */
  const [sC] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: U[2], rank: 'CC', types: [], cap: 5 }] }), [, j3] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: pA.ids[0], pos: 'CC', uid: U[2] }, { pair: pA.ids[2], pos: 'CC', uid: U[2] }] });
  const [s3b, j3b] = await call(CS, 'POST', 'crew/assign', { pair: pA.ids[2], pos: 'CC', uid: U[2] }), [s3c] = await call(MK, 'POST', 'crew/assign', { pair: pA.ids[2], pos: 'CC', uid: U[2], force: 1, why: '팀장 비행 필요' });
  const [, pp2] = await call(CS, 'GET', 'crew/people'), R10 = CREWA.roster({ rots: [0, 1].map(k => ({ code: 'HC' + k, base: 'TAE', fleet: 'NB', acType: 'B738', cat: 'dom', rk: 'CJU', s: dx + k * 3 * D, e: dx + k * 3 * D + 7 * H, ft: 4, days: 1, need: { CC: 1 }, duties: [{ code: 'HC' + k, kind: 'flt', s: dx + k * 3 * D, e: dx + k * 3 * D + 7 * H, ft: 4, comp: 'C1F1', legs: [{ fl: 'TW3', k: 'hc' + k, dep: dx + k * 3 * D + 2 * H, arr: dx + k * 3 * D + 6 * H, from: 'TAE', to: 'CJU' }] }] })), crew: [{ uid: 'cap5', job: 'cc', rank: 'CC', base: 'TAE', types: [], on: 1, cap: 5 }], from: dx - 10 * D, to: dx + 20 * D }, {}, { tz: {} });
  ck(sC === 200 && pp2.rows.find(x => x.uid === U[2]).cap === 5 && j3.n === 1 && /보직자/.test(j3.bad[0][1]) && s3b === 409 && /보직자/.test(j3b.err) && s3c === 200 && R10.asg.length === 1, '3.49.0 보직자 월 한도 5시간: 서버 · 엔진 모두 한 건만 · 관리 권한 + 사유면 넘겨 배정', [sC, j3, j3b.err, s3c, R10.asg.length]); }
/* ── W490(3.51.2): 지금 휴직 중 → 복직 예정일 뒤 배정 · 교체 한 번에 · 후보 월 한도 · 동시 저장 · 시간 늘리기 · 정수 한도 ── */
{ const dstr = ms => new Date(ms + 9 * H).toISOString().slice(0, 10), V = [];
  for (const k of ['w1', 'w2', 'w3', 'w4', 'w5']) { const x = await mkUser(k, '교체' + k, '운항관리팀'); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, join_d, u) VALUES(?, 'cc', 'TAE', 'on', '2020-01-01', 0) ON CONFLICT(uid) DO UPDATE SET job='cc', base='TAE', st='on', join_d='2020-01-01'`).run(x.id); V.push(x.id); }
  const dy = to + 100 * D, mk = (c, s, ftH) => ({ code: c, kind: 'flt', s, e: s + (ftH + 3) * H, acType: 'B738', base: 'TAE', need: { CC: 1 }, legs: [{ fl: 'TW5', dep: s + 2 * H, arr: s + (2 + ftH) * H, from: 'TAE', to: 'CJU' }] });
  const [, pW] = await call(CS, 'POST', 'crew/pairs', { rows: [mk('WA0', dy - 6 * D, 4), mk('WA1', dy, 4), mk('WA2', dy + 3 * D, 4), mk('WA3', dy + 6 * D, 4), mk('WA4', dy + 9 * D, 4)] }), W = pW.ids;
  /* 03: 어제부터 휴직(반영됨) · 복직 예정 dy-2일 → 복직 뒤 근무는 배정 가능, 그 전은 거절 */
  const [, l1] = await call(MK, 'POST', 'hr/moves', { uid: V[0], d: dstr(Date.now() - D), kind: 'leave', chg: { ltype: 'child', d2: dstr(dy - 2 * D) } }), [, b1] = await call(MK, 'POST', 'hr/moves', { uid: V[0], d: dstr(dy - 2 * D), kind: 'back', chg: {} });
  const [, p03] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: W[0], pos: 'CC', uid: V[0] }, { pair: W[1], pos: 'CC', uid: V[0] }] }), [, pp] = await call(CS, 'GET', 'crew/people'), r0 = pp.rows.find(x => x.uid === V[0]);
  ck(l1.ok && l1.applied === 1 && b1.ok && n1(`SELECT COUNT(*) n FROM hr_emp WHERE uid=? AND st='leave'`, V[0]) === 1 && p03.n === 1 && p03.bad.length === 1 && p03.bad[0][0] === 0 && /휴직/.test(p03.bad[0][1]) && r0 && r0.on === 1, 'W490-03 지금 휴직 중이어도 복직 예정일 뒤 근무는 배정 · 그 전은 거절', [l1, p03, r0 && r0.on]);
  /* 04: 교체 — 새 사람이 한도로 안 되면 기존 배정 그대로, 되면 한 번에 바뀜 · 후보에 월 한도 표시 */
  await call(CS, 'POST', 'crew/plan', { rows: [{ pair: W[2], pos: 'CC', uid: V[1] }] }); await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[2], rank: 'CC', types: [], cap: 1 }] });
  const [, cd] = await call(CS, 'GET', `crew/cand?pair=${W[2]}&pos=CC`), c2 = (cd.rows || []).find(x => x.uid === V[2]), old = sq.prepare(`SELECT id FROM wk_duties WHERE ref=? AND uid=? AND st<>'cancel'`).get(W[2], V[1]);
  const [s4a, j4a] = await call(CS, 'POST', 'crew/assign', { pair: W[2], pos: 'CC', uid: V[2], replace: old.id }), keep = n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=? AND uid=? AND st<>'cancel'`, W[2], V[1]);
  const [s4b] = await call(CS, 'POST', 'crew/assign', { pair: W[2], pos: 'CC', uid: V[3], replace: old.id }), after = sq.prepare(`SELECT uid FROM wk_duties WHERE ref=? AND st<>'cancel'`).all(W[2]).map(x => x.uid);
  ck(c2 && c2.ok === 0 && c2.capOver === 1 && s4a === 409 && j4a.cap === 1 && keep === 1 && s4b === 200 && after.length === 1 && after[0] === V[3], 'W490-04 교체: 후보에 월 한도 넘음 표시 · 새 배정이 안 되면 기존 배정 유지 · 되면 한 번에 바뀜', [c2 && { ok: c2.ok, capOver: c2.capOver }, s4a, j4a.err, keep, s4b, after]);
  /* 05: 동시 저장 — 두 요청이 모두 「아직 0시간」으로 읽은 경우를 흉내(월 합계 조회를 비게) → 저장 묶음 안 확인에서 두 번째는 취소 */
  await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [], cap: 5 }] }); const [s5a, j5a] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: W[2 + 1], pos: 'CC', uid: V[4] }] });
  const P0 = GDB.prepare; GDB.prepare = q => P0(/SUM\(ft\) AS ft FROM wk_duties/.test(q) ? q.replace('GROUP BY uid, ym', 'AND 0 GROUP BY uid, ym') : q);
  const [s5b, j5b] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: W[4], pos: 'CC', uid: V[4] }] }), [s5c, j5c] = await call(CS, 'POST', 'crew/assign', { pair: W[4], pos: 'CC', uid: V[4] }); GDB.prepare = P0;
  const ft5 = n1(`SELECT COALESCE(SUM(ft), 0) n FROM wk_duties WHERE uid=? AND st<>'cancel' AND kind='flt'`, V[4]) / H;
  ck(s5a === 200 && j5a.n === 1 && s5b === 409 && s5c === 409 && ft5 === 4, 'W490-05 동시에 저장해도 월 5시간 한도에 8시간이 들어가지 않음(자동 · 수동 모두 409)', [j5a, s5b, j5b.err, s5c, j5c.err, ft5]);
  /* 06: 배정 뒤 편 시간을 4 → 6시간으로 늘리면 한도 재검사 — 사유 없이는 409, 관리 권한 + 사유면 저장 */
  const rv = sq.prepare(`SELECT rev FROM cr_pairs WHERE id=?`).get(W[3]).rev, body = Object.assign(mk('WA3', dy + 6 * D, 6), { rev: rv });
  const [s6a, j6a] = await call(CS, 'POST', `crew/pairs/${W[3]}`, body), [s6b] = await call(MK, 'POST', `crew/pairs/${W[3]}`, Object.assign({}, body, { force: 1, why: '대체 인력 없음' })), ovr = sq.prepare(`SELECT ovr FROM wk_duties WHERE ref=? AND uid=?`).get(W[3], V[4]);
  ck(s6a === 409 && (j6a.bad || []).some(x => /월 편성 한도/.test(x.why)) && s6b === 200 && ovr && ovr.ovr === '대체 인력 없음', 'W490-06 시간을 늘려 한도를 넘으면 사유 없이 저장 안 됨 · 관리 권한 + 사유면 저장', [s6a, j6a.bad, s6b, ovr]);
  /* 09: 소수 한도는 저장 안 함(0.9 → 0 으로 한도가 풀리던 문제) */
  const [s9a] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [], cap: 0.9 }] }), [s9b] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [], cap: 200.9 }] }), cp = sq.prepare(`SELECT cap FROM cr_crew WHERE uid=?`).get(V[4]).cap;
  const [s9c] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [], cap: '' }] }), [s9d] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [], cap: false }] }), [s9e] = await call(CS, 'POST', 'crew/people', { rows: [{ uid: V[4], rank: 'CC', types: [] }] }), cp2 = sq.prepare(`SELECT cap FROM cr_crew WHERE uid=?`).get(V[4]).cap;
  ck(s9c === 400 && s9d === 400 && s9e === 200 && cp2 === 5, 'W512-05 빈 값 · false는 거절, 값을 안 보내면 기존 한도 유지', [s9c, s9d, s9e, cp2]);
  ck(s9a === 400 && s9b === 400 && cp === 5, 'W490-09 월 한도는 0 ~ 200 정수만(0.9 · 200.9 거절, 기존 5 유지)', [s9a, s9b, cp]); }
/* ── 지난 기간 집계 · 다시 만들기 · 명부 지우기 ── */
{ const pubN = n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='pub'`); const [s1, h] = await call(CS, 'GET', `crew/hist?from=${from}&to=${to}`); ck(s1 === 200 && h.rows.length > 10 && h.rows.every(r => r[0] && r[2] >= 0) && h.rows.some(r => r[1] === 'SBY') && h.rows.some(r => /CJU/.test(r[1])), '지난 기간 집계: 사람 × 노선 키별 횟수 · 승무시간 · 대기', h.rows.slice(0, 2));
  const [s2, c2] = await call(CS, 'POST', 'crew/gen/clear', { from, to }), left = n1(`SELECT COUNT(*) n FROM cr_pairs WHERE src='bc'`); ck(s2 === 200 && c2.pairs <= 3 && c2.duties === 6 && left > 100 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='pub'`) > 500, '다시 만들기 지우기: 작성 중 배정과 배정 없는 페어링만 지움 — 확정된 배정이 있는 페어링은 그대로', [c2, left]);
  const [s3] = await call(CS, 'POST', 'crew/pool/del', {}); let [s4, d4] = await call(MK, 'POST', 'crew/pool/del', {}); for (let k = 0; s4 === 200 && d4.left > 0 && k < 30; k++) [s4, d4] = await call(MK, 'POST', 'crew/pool/del', {}); ck(s3 === 404 && s4 === 200 && d4.n > 0 && n1(`SELECT COUNT(*) n FROM users WHERE demo=2`) === 0 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid LIKE 'vc%'`) === 0 && n1(`SELECT COUNT(*) n FROM hr_emp WHERE uid LIKE 'vc%'`) === 0, '가상 승무원 명부 지우기: 관리 권한만 · 사람 · 근무 · 인사 줄 모두', [s3, d4]); }
console.log(`\n(요청 하나의 DB 호출 최대 ${MAXQ}회 — ${MAXP})`);
console.log(`\n== gapi_auto: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
