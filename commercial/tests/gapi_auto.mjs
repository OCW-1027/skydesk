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
const GDB = { prepare: s => new St(s), async batch(list) { NQ++; sq.exec('BEGIN'); try { const o = []; for (const s of list) { const r = sq.prepare(s.sql).run(...s.args); o.push({ meta: { changes: Number(r.changes) } }); } sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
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
  ck(got.length === UP.length && want.every(k => keys.has(k)) && got.every(x => x.src === 'bc' && x.rk) && got.some(x => x.kind === 'hsb'), `페어링 ${UP.length}줄 등록(${Date.now() - t0}ms) · 달 전체 나눠 받기 · 구간마다 바차트 편 열쇠 · 대기(자택) 근무 포함`, [got.length, UP.length]); }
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
  ck(s11 === 200 && al2.rows.length === 3 && j12.closed === 1 && al3.rows.length === 2 && lg.rows.some(x => x.act === 'cr_alert') && lg.rows.some(x => x.act === 'cr_alert_done'), '알림 처리: 처리하면 닫힘 · 바차트에서 되돌린 변경은 저절로 닫힘 · 수정 이력에 남음', [al2.rows.length, j12, al3.rows.length]); }
/* ── 지난 기간 집계 · 다시 만들기 · 명부 지우기 ── */
{ const pubN = n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='pub'`); const [s1, h] = await call(CS, 'GET', `crew/hist?from=${from}&to=${to}`); ck(s1 === 200 && h.rows.length > 10 && h.rows.every(r => r[0] && r[2] >= 0) && h.rows.some(r => r[1] === 'SBY') && h.rows.some(r => /CJU/.test(r[1])), '지난 기간 집계: 사람 × 노선 열쇠별 횟수 · 승무시간 · 대기', h.rows.slice(0, 2));
  const [s2, c2] = await call(CS, 'POST', 'crew/gen/clear', { from, to }), left = n1(`SELECT COUNT(*) n FROM cr_pairs WHERE src='bc'`); ck(s2 === 200 && c2.pairs <= 3 && c2.duties === 6 && left > 100 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='pub'`) > 500, '다시 만들기 지우기: 작성 중 배정과 배정 없는 페어링만 지움 — 확정된 배정이 있는 페어링은 그대로', [c2, left]);
  const [s3] = await call(CS, 'POST', 'crew/pool/del', {}); let [s4, d4] = await call(MK, 'POST', 'crew/pool/del', {}); for (let k = 0; s4 === 200 && d4.left > 0 && k < 30; k++) [s4, d4] = await call(MK, 'POST', 'crew/pool/del', {}); ck(s3 === 404 && s4 === 200 && d4.n > 0 && n1(`SELECT COUNT(*) n FROM users WHERE demo=2`) === 0 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid LIKE 'vc%'`) === 0 && n1(`SELECT COUNT(*) n FROM hr_emp WHERE uid LIKE 'vc%'`) === 0, '가상 승무원 명부 지우기: 관리 권한만 · 사람 · 근무 · 인사 줄 모두', [s3, d4]); }
console.log(`\n(요청 하나의 DB 호출 최대 ${MAXQ}회 — ${MAXP})`);
console.log(`\n== gapi_auto: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
