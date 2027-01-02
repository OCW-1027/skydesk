// 3.208.0 희망 휴무(crew/wish): 신청 한도 · 마감 · 확정 후 잠금 · 권한 · 대신 등록 · 반영 결과 · 장부의 다섯째 항목 · 자동 배정 · 판 44 → 45. 실행: node tests/gapi_wish.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_crtm_' + process.pid + '.mjs', SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let AFTER = null;   // { re, fn }: re에 맞는 읽기가 끝난 바로 뒤에 한 번 끼어듦 — 「읽고 → (다른 요청이 끝남) → 쓰기」 순서를 만듦
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { const o = { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; if (AFTER && AFTER.re.test(this.sql)) { const h = AFTER; AFTER = null; await h.fn(); } return o; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.lid = lid; U.nm = nm; return U; }

for (const f of ['crew_rules.js', 'crew_auto.js']) (0, eval)(fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')); const LD = CREWR.LED, D = 864e5, H = 36e5, TZ = 9, one = (s, ...a) => sq.prepare(s).get(...a);
const CS = await mkUser('cs', '스케줄 담당', '운항지원팀'), CB = await mkUser('cb', '객실2 담당', '객실2팀'), CM = await mkUser('cm', '스케줄 관리', '운항지원팀'), E1 = await mkUser('e1', '일반 직원', '영업기획팀'), N = []; for (let i = 0; i < 6; i++) N.push(await mkUser('n' + i, '객실 ' + i, i < 5 ? '객실1팀' : '객실2팀'));
for (const nm of ['객실1팀', '객실2팀', '운항지원팀', '영업기획팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '운항본부', Date.now());
for (const U of N) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'cc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CC','[]',1)`).run(U.id); }
await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CS.id, scope: 'all' }); await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CB.id, scope: 'dept' }); await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 4, wk: 'u', who: CM.id, scope: 'all' });
const nowK = new Date(Date.now() + TZ * H), YM = k => new Date(Date.UTC(nowK.getUTCFullYear(), nowK.getUTCMonth() + k, 1)).toISOString().slice(0, 7), F = YM(3), dd = (s, n) => `${s}-${String(n).padStart(2, '0')}`;
let [s, r] = await call(N[0], 'GET', `crew/wish/me?ym=${F}`); ck(s === 200 && r.max === 3 && r.open === 1 && r.due === dd(YM(2), 10) && !r.days.length, '본인 조회: 기본 월 3일 · 전월 10일 마감', r);
[s, r] = await call(N[0], 'POST', 'crew/wish/me', { ym: F, days: [dd(F, 5), dd(F, 12), dd(F, 5)] }); ck(s === 200 && r.days.length === 2 && one(`SELECT COUNT(*) n FROM cr_wish`).n === 2, '신청: 같은 날은 한 번만', r);
[s, r] = await call(N[0], 'POST', 'crew/wish/me', { ym: F, days: [1, 2, 3, 4].map(n => dd(F, n)) }); ck(s === 400 && one(`SELECT COUNT(*) n FROM cr_wish`).n === 2, '월 한도 초과 거절 · 기존 신청 유지', [s, r]);
for (const [x, n] of [[[dd(YM(4), 1)], '다른 달 날짜'], [[F + '-32'], '없는 날짜'], ['x', '목록 아님'], [[5], '글자 아님']]) { const [s2] = await call(N[0], 'POST', 'crew/wish/me', { ym: F, days: x }); ck(s2 === 400, n + ' 거절', s2); }
[s] = await call(N[0], 'POST', 'crew/wish/me', { ym: '2027-13', days: [] }); ck(s === 400, '잘못된 연월 거절', s); [s] = await call(null, 'GET', `crew/wish/me?ym=${F}`); ck(s === 401, '로그인하지 않으면 401', s);
[s, r] = await call(N[0], 'POST', 'crew/wish/me', { ym: F, days: [dd(F, 12), dd(F, 20)] }); ck(s === 200 && sq.prepare(`SELECT d FROM cr_wish WHERE uid=? ORDER BY d`).all(N[0].id).map(x => x.d).join() === [dd(F, 12), dd(F, 20)].join(), '그 달 전체를 바꿔 씀');
[s, r] = await call(N[0], 'POST', 'crew/wish/me', { ym: YM(0), days: [dd(YM(0), 20)] }); ck(s === 400 && /마감/.test(r.err), '마감된 달은 본인이 신청할 수 없음', r); [s] = await call(E1, 'GET', `crew/wish/me?ym=${F}`); ck(s === 404, '승무원이 아니면 없음', s);
/* 담당자 */
await call(N[5], 'POST', 'crew/wish/me', { ym: F, days: [dd(F, 12)] }); const Q = `crew/wish?from=${dd(F, 1)}&to=${dd(F, 28)}`;
[s, r] = await call(CS, 'GET', Q); ck(s === 200 && r.rows.length === 3 && r.next === '', '담당자 조회: 전사', r.rows); [s, r] = await call(CB, 'GET', Q); ck(s === 200 && r.rows.length === 1 && r.rows[0][0] === N[5].id, '부서 담당: 자기 범위만', r.rows);
for (const U of [N[0], E1]) { [s] = await call(U, 'GET', Q); ck(s === 404, '권한 없는 사람은 전체 조회 불가', s); [s] = await call(U, 'POST', 'crew/wish', { ym: F, uid: N[1].id, days: [] }); ck(s === 404, '권한 없는 사람은 대신 등록 불가', s); }
[s] = await call(CB, 'POST', 'crew/wish', { ym: F, uid: N[1].id, days: [dd(F, 3)] }); ck(s === 404 && !one(`SELECT 1 x FROM cr_wish WHERE uid=?`, N[1].id), '범위 밖 승무원 대신 등록 불가', s); [s] = await call(CS, 'POST', 'crew/wish', { ym: F, uid: E1.id, days: [] }); ck(s === 404, '승무원이 아닌 직원은 대상이 아님', s);
[s] = await call(CS, 'POST', 'crew/wish', { ym: YM(0), uid: N[1].id, days: [dd(YM(0), 20)] }); ck(s === 200 && one(`SELECT by_uid b FROM cr_wish WHERE uid=?`, N[1].id).b === CS.id, '마감 후에도 확정 전이면 담당자가 대신 등록(등록한 사람 기록)', s);
[s] = await call(CS, 'POST', 'crew/wish/cfg', { max: 2, close: 5 }); ck(s === 404, '신청 기준은 관리 권한(4단계)만', s); for (const x of [{ max: 11, close: 5 }, { max: 2, close: 29 }, { max: 1.5, close: 5 }, {}]) { [s] = await call(CM, 'POST', 'crew/wish/cfg', x); ck(s === 400, '신청 기준 범위 확인 ' + JSON.stringify(x), s); }
[s] = await call(CM, 'POST', 'crew/wish/cfg', { max: 2, close: 5 }); [, r] = await call(N[0], 'GET', `crew/wish/me?ym=${F}`); ck(s === 200 && r.max === 2 && r.due === dd(YM(2), 5), '신청 기준 변경 반영', r); [s] = await call(CM, 'POST', 'crew/wish/cfg', { max: 3, close: 10 });
/* 확정 후 잠금 · 반영 결과 */
const m0 = Date.parse(F + '-01T00:00:00Z') - TZ * H, I = sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, src, ref, st, ym, note, pos, legs, by_uid, t, u) VALUES(?,?,?,?,?,?,'crew',?,?,?,'','CC',?,'sys',1,1)`), lg = (a, b) => JSON.stringify([{ from: a, to: b, dep: 1, arr: 2 }]);
I.run('d1', N[0].id, 'flt', m0 + 10 * D + 9 * H, m0 + 10 * D + 15 * H, 5 * H, 'r1', 'pub', F, lg('ICN', 'BKK')); I.run('d2', N[0].id, 'flt', m0 + 12 * D + 9 * H, m0 + 12 * D + 15 * H, 5 * H, 'r2', 'pub', F, lg('BKK', 'ICN'));
sq.prepare(`INSERT INTO cr_month(ym, st, pub_t, pub_by, u) VALUES(?,'pub',5,'x',5) ON CONFLICT(ym) DO UPDATE SET st='pub', pub_t=5`).run(F);
[s, r] = await call(N[0], 'GET', `crew/wish/me?ym=${F}`); ck(r.pub === 1 && r.open === 0 && r.miss.join() === dd(F, 12), '확정 후: 해외 체류 중인 희망일은 미반영 · 근무 없는 날은 반영', r);
[s] = await call(N[0], 'POST', 'crew/wish/me', { ym: F, days: [] }); ck(s === 409, '확정된 달은 본인이 변경할 수 없음', s); [s] = await call(CS, 'POST', 'crew/wish', { ym: F, uid: N[0].id, days: [] }); ck(s === 409 && one(`SELECT COUNT(*) n FROM cr_wish WHERE uid=?`, N[0].id).n === 2, '확정된 달은 담당자도 변경할 수 없음', s);
const from = m0 - 60 * D, to = m0 + 31 * D; [s, r] = await call(CS, 'GET', `crew/led?from=${from}&to=${to}`); const g = Object.fromEntries(r.rows.map(x => [x[0], x.slice(6)])); ck(g[N[0].id].join() === '2,1' && g[N[5].id].join() === '1,0' && g[N[2].id].join() === '0,0', '장부: 신청 일수와 미반영 일수', g);
/* GPT PR 21: 기간 경계 — 전날 밤에 시작해 1일로 넘어온 근무, 월말에 걸친 체류 */
{ sq.prepare(`INSERT INTO cr_wish(uid, d, by_uid, t) VALUES(?,?,'x',1), (?,?,'x',1)`).run(N[2].id, dd(F, 1), N[3].id, dd(F, 28)); const m1 = Date.parse(dd(F, 1) + 'T00:00:00Z') - TZ * H, z = Date.parse(dd(F, 28) + 'T00:00:00Z') - TZ * H;
  I.run('b1', N[2].id, 'flt', m1 - 3 * H, m1 + 4 * H, 5 * H, 'r3', 'pub', F, lg('ICN', 'ICN')); I.run('b2', N[3].id, 'flt', z - 20 * H, z - 10 * H, 5 * H, 'r4', 'pub', F, lg('ICN', 'BKK')); I.run('b3', N[3].id, 'flt', z + 30 * H, z + 36 * H, 5 * H, 'r5', 'pub', F, lg('BKK', 'ICN'));
  const [, a] = await call(CS, 'GET', `crew/led?from=${m1}&to=${z + D}`), g2 = Object.fromEntries(a.rows.map(x => [x[0], x])), [, b2] = await call(N[2], 'GET', `crew/wish/me?ym=${F}`), [, b3] = await call(N[3], 'GET', `crew/wish/me?ym=${F}`);
  ck(g2[N[2].id].slice(6).join() === '1,1' && b2.miss.length === 1 && g2[N[2].id][1] === 0, '기간 첫날로 넘어온 밤 근무: 장부와 본인 화면 모두 미반영 · 승무시간은 시작한 기간에만', [g2[N[2].id], b2.miss]); ck(g2[N[3].id].slice(6).join() === '1,1' && b3.miss.length === 1, '기간 끝에 걸친 체류: 모두 미반영', [g2[N[3].id], b3.miss]);
  sq.prepare(`DELETE FROM wk_duties WHERE id IN ('b1','b2','b3')`).run(); sq.prepare(`DELETE FROM cr_wish WHERE uid IN (?,?)`).run(N[2].id, N[3].id); }
/* 지수 */
{ const P = [{ uid: 'a', g: 'x', v: [50, 0, 0, 0], av: 1, w: [2, 2] }, { uid: 'b', g: 'x', v: [50, 0, 0, 0], av: 1, w: [2, 0] }, { uid: 'c', g: 'x', v: [50, 0, 0, 0], av: 1, w: [0, 0] }]; LD.rank(P); ck(P.map(p => p.idx).join() === '125,75,100', '지수: 미반영이 많으면 높고 모두 반영이면 낮음 · 신청이 없으면 영향 없음', P.map(p => p.idx)); }
/* 자동 배정: 누적이 같으면 희망일을 피하고, 대신할 사람이 없으면 배정 */
{ const mk = (n, day) => ({ code: n, kind: 'flt', base: 'SEL', fleet: 'NB', rk: n, cat: 'sh', s: m0 + day * D + 9 * H, e: m0 + day * D + 15 * H, ft: 3, days: 1, need: { CAP: 1 }, duties: [{ code: n + '-1', kind: 'flt', s: m0 + day * D + 9 * H, e: m0 + day * D + 15 * H, ft: 3, comp: 'C1F1', restCls: 0, ccExtra: 0, acType: 'B738', legs: [{ from: 'ICN', to: 'NRT', dep: m0 + day * D + 10 * H, arr: m0 + day * D + 11.5 * H }, { from: 'NRT', to: 'ICN', dep: m0 + day * D + 12.5 * H, arr: m0 + day * D + 14 * H }] }] });
  const cr = ['p1', 'p2'].map(u => ({ uid: u, job: 'fc', rank: 'CAP', base: 'ICN', types: ['B738'], on: 1 })), go = (wish, crew, w) => CREWA.roster({ rots: [mk('AAA', 4)], crew, busy: {}, from: m0, to: m0 + 31 * D, led: { v: {}, av: {}, hol: new Set(), wish, w: w || {} } }, {}, {}), n4 = LD.num(dd(F, 5));
  ck(go({ p1: [n4] }, cr).asg[0].uid === 'p2' && go({ p2: [n4] }, cr).asg[0].uid === 'p1', '자동 배정: 희망 휴무인 승무원을 피함'); const o = go({ p1: [n4] }, cr.slice(0, 1)); ck(o.asg.length === 1 && o.wish.p1.join() === '1,1', '대신할 승무원이 없으면 배정하고 미반영으로 집계', o.wish);
  ck(go({ p1: [n4], p2: [n4] }, cr, { p1: [3, 3], p2: [3, 0] }).asg[0].uid === 'p2', '모두 희망일이면 지금까지 반영되지 않은 승무원을 먼저 쉬게 함'); }
/* 후보 · 삭제 · 판 올리기 */
sq.prepare(`INSERT INTO cr_pairs(id, code, kind, s, e, legs, need, base, st, ym, rev, t, u) VALUES('p9','P-9','flt',?,?,?, '{"CC":1}','ICN','open',?,1,1,1)`).run(m0 + 11 * D + 9 * H, m0 + 11 * D + 15 * H, lg('ICN', 'NRT'), F); [s, r] = await call(CS, 'GET', 'crew/cand?pair=p9&pos=CC'); ck(s === 200 && r.rows.find(x => x.uid === N[5].id).wish === 1 && r.rows.find(x => x.uid === N[2].id).wish === 0, '배정 후보에 희망 휴무 표시', r.rows && r.rows.map(x => [x.nm, x.wish]));
ck(one(`SELECT COUNT(*) n FROM audit WHERE act='cr_wish'`).n >= 5, '신청과 기준 변경이 기록에 남음');
sq.exec(`DROP TABLE cr_wish; UPDATE meta SET v='44' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); ck(one(`SELECT v FROM meta WHERE k='ver'`).v === '45' && one(`SELECT COUNT(*) n FROM sqlite_master WHERE name IN ('cr_wish','cr_wish_d')`).n === 2, '판 44 → 45: 표와 색인 생성');
console.log(`\n== gapi_wish: ${OKN} ok / ${BAD.length} FAIL`, BAD); fs.unlinkSync(tmp); process.exit(BAD.length ? 1 : 0);
