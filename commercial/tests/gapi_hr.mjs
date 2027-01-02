// 판 9: 인사 카드 · 발령(효력일 반영) — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_hr.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_hr_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();   // 묶음은 한 번에 하나씩(D1의 batch처럼 서로 끼어들지 않음)
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); ck(st === 200 && j.me.mk === 1, '첫 관리자 = 메이커', [st, j.me && j.me.mk]);
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.lid = lid; return U; }
MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
/* 조직: 영업본부(본부장 H) — 영업기획팀(팀장 T · 직원 E1 · E2), 운항본부 — 객실팀(직원 C1). 재무팀(급여 담당 P1 · P2), 관리자 AD · AD2 */
const AD = await mkUser('ad', '시스템 관리자', '경영지원팀', 'A'), AD2 = await mkUser('ad2', '둘째 관리자', '경영지원팀', 'A'), H = await mkUser('h', '영업본부장', '영업본부'), Tm = await mkUser('t', '영업기획팀장', '영업기획팀'), E1 = await mkUser('e1', '직원 1', '영업기획팀'), E2 = await mkUser('e2', '직원 2', '영업기획팀'), C1 = await mkUser('c1', '객실 직원', '객실팀'), P1 = await mkUser('p1', '급여 책임자', '재무팀'), P2 = await mkUser('p2', '급여 담당', '재무팀'), V1 = await mkUser('v1', '조회 전용', '재무팀', 'V');
const t0 = Date.now(); for (const [nm, hq, head] of [['영업본부', '영업본부', H.id], ['영업기획팀', '영업본부', Tm.id], ['운항본부', '운항본부', ''], ['객실팀', '운항본부', ''], ['재무팀', '경영본부', ''], ['경영지원팀', '경영본부', '']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,?,0,?) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head`).run(nm, hq, head, t0);
for (const [U, hq] of [[H, '영업본부'], [Tm, '영업본부'], [E1, '영업본부'], [E2, '영업본부'], [C1, '운항본부'], [P1, '경영본부'], [P2, '경영본부'], [V1, '경영본부'], [AD, '경영본부'], [AD2, '경영본부'], [MK, '경영본부']]) sq.prepare(`UPDATE users SET hq=? WHERE id=?`).run(hq, U.id);
const row = U => sq.prepare(`SELECT * FROM users WHERE id=?`).get(U.id), G = (U, sys) => T.aclOf(GDB, row(U), sys), can = async (U, sys, need, tu) => T.aclCan(await G(U, sys), row(U), need, tu ? row(tu) : null);
const me = async U => (await call(U, 'GET', 'acl/me'))[1], aud = a => sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act=?`).get(a).n;

const HR1 = await mkUser('hr1', '인사 담당', '경영지원팀');
const ALLU = () => [AD, AD2, H, Tm, E1, E2, C1, P1, P2, HR1], relog = async () => { await call(MK, 'POST', 'login', { lid: 'maker', pw: 'Maker-pass-01' }); for (const U of ALLU()) if (!row(U).del) await call(U, 'POST', 'login', { lid: U.lid, pw: 'New-pass-' + U.lid + '-9' }); };   // 시계를 1일씩 넘기면 로그인이 끝나므로 다시 로그인 sq.prepare(`UPDATE users SET hq='경영본부' WHERE id=?`).run(HR1.id);
[st] = await call(AD, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: HR1.id, scope: 'all' }); ck(st === 200, '인사 담당에게 hr 3 · 전사');
const emp = async (U, X) => call(U, 'GET', 'hr/emp' + (X ? '?uid=' + X.id : '')), mv = (U, X, d, kind, chg, extra) => call(U, 'POST', 'hr/moves', Object.assign({ uid: X.id, d, kind, chg }, extra || {})), day = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), mrow = id => sq.prepare(`SELECT * FROM hr_moves WHERE id=?`).get(id), erow = U => sq.prepare(`SELECT * FROM hr_emp WHERE uid=?`).get(U.id);
/* 1. 보기 권한 */
[st, j] = await emp(E1); ck(st === 200 && j.emp.uid === E1.id && j.emp.dept === '영업기획팀' && j.can.edit === 0 && j.moves.length === 0, '직원: 내 인사 카드', [st, j.emp && j.emp.dept]);
[st] = await emp(E1, E2); const [sx] = await emp(E1, { id: 'nobody' }); ck(st === 404 && sx === 404, '직원: 남의 카드는 없는 직원과 같은 404', [st, sx]);
[st, j] = await emp(Tm, E1); const [s2] = await emp(Tm, C1), [s3] = await mv(Tm, E1, day(0), 'move', { dept: '객실팀' }); ck(st === 200 && j.can.edit === 0 && s2 === 404 && s3 === 404, '부서장: 자기 부서 카드 보기만(다른 부서 404 · 발령 404)', [st, s2, s3]);
[st, j] = await call(E1, 'GET', 'hr/list'); const [, jt] = await call(Tm, 'GET', 'hr/list'), [, jh] = await call(H, 'GET', 'hr/list'), [, jr] = await call(HR1, 'GET', 'hr/list'), [, ja] = await call(AD, 'GET', 'hr/list');
ck(j.rows.length === 1 && jt.rows.map(r => r.nm).sort().join() === ['영업기획팀장', '직원 1', '직원 2'].sort().join() && jh.rows.length === 4 && jr.rows.length === 12 && ja.rows.length === 1, '목록: 볼 수 있는 직원만(직원 1 · 팀장 3 · 본부장 4 · 인사 담당 전원 · 시스템 관리자는 본인만)', [j.rows.length, jt.rows.length, jh.rows.length, jr.rows.length, ja.rows.length]);
/* 2. 인사 카드 고정 항목 */
[st] = await call(HR1, 'POST', 'hr/emp', { uid: E1.id, eno: 'V1001', join_d: '2024-03-02', etype: 'reg' }); const [s4] = await call(HR1, 'POST', 'hr/emp', { uid: E2.id, eno: 'V1001' }), [s5] = await call(HR1, 'POST', 'hr/emp', { uid: E2.id, join_d: '2024-02-30' }), [s6] = await call(E1, 'POST', 'hr/emp', { uid: E1.id, eno: 'X' }), [s7] = await call(HR1, 'POST', 'hr/emp', { uid: E2.id, etype: 'boss' });
ck(st === 200 && erow(E1).eno === 'V1001' && erow(E1).join_d === '2024-03-02' && s4 === 400 && s5 === 400 && s6 === 404 && s7 === 400, '사번 · 입사일 · 고용 형태(인사 담당만) · 겹치는 사번 · 틀린 날짜 거절', [st, s4, s5, s6, s7]);
[st] = await call(HR1, 'POST', 'hr/emp', { uid: E1.id, etype: 'con' }); ck(st === 200 && erow(E1).eno === 'V1001' && erow(E1).etype === 'con' && erow(E1).join_d === '2024-03-02', '보낸 항목만 변경됨');
/* 3. 발령: 오늘 효력 → 바로 반영 */
[st, j] = await mv(HR1, E1, day(0), 'move', { dept: '객실팀', ttl: '사무장', grade: 'G3', base: 'gmp', job: 'cc' }, { note: '객실 전환' }); let u1 = row(E1);
ck(st === 200 && j.applied === 1 && u1.dept === '객실팀' && u1.hq === '운항본부' && u1.ttl === '사무장' && erow(E1).grade === 'G3' && erow(E1).base === 'GMP' && erow(E1).job === 'cc' && aud('hr_move') === 1, '오늘 효력 발령: 소속 · 본부 · 직책 · 직급 · 기지 · 직군이 바로 변경됨', [st, j, u1.dept, u1.hq]);
ck(!(await can(Tm, 'hr', 2, E1)) && (await emp(Tm, E1))[0] === 404, '옮겨 간 직원은 전 부서장에게 더는 보이지 않음');
/* 4. 뒤 날짜 발령: 그날 이후 첫 동기화 때 반영 · 한 번만 */
[st, j] = await mv(HR1, E2, day(2), 'promo', { ttl: '과장', grade: 'G4' }); const m2 = j.id; await call(E1, 'GET', 'sync?ev=0&cv=');
ck(st === 200 && j.applied === 0 && row(E2).ttl !== '과장' && mrow(m2).applied === 0, '뒤 날짜 발령은 그날까지 그대로', [st, j]);
SKEW += 864e5; await relog(); await call(C1, 'GET', 'sync?ev=0&cv='); ck(row(E2).ttl !== '과장', '하루 전에도 그대로');
SKEW += 864e5; await relog(); const [ra, rb] = await Promise.all([T.hrDue({ db: GDB, me: row(MK), ip: '', ua: '' }), T.hrDue({ db: GDB, me: row(MK), ip: '', ua: '' })]);
ck(row(E2).ttl === '과장' && erow(E2).grade === 'G4' && mrow(m2).applied === 1 && ra.n + rb.n === 1 && sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act='hr_move' AND tgt LIKE ?`).get('%' + E2.id + '%').n === 1, '효력일이 되면 반영 · 두 요청이 겹쳐도 한 번', [ra.n, rb.n, mrow(m2).applied]);
[st, j] = await mv(HR1, C1, day(1), 'move', { dept: '영업기획팀' }); const m3 = j.id; SKEW += 864e5; await relog(); await call(E1, 'GET', 'sync?ev=0&cv='); ck(row(C1).dept === '영업기획팀' && row(C1).hq === '영업본부', '다음 날의 발령도 그날 첫 동기화에 반영(하루 한 번 살핌이 날짜가 변경되면 다시 돎)', row(C1).dept);
/* 5. 취소 · 순서 · 정정 */
[st, j] = await mv(HR1, C1, day(5), 'move', { dept: '객실팀' }); const m4 = j.id; [st] = await call(HR1, 'POST', `hr/moves/${m4}/del`); const [s8] = await call(HR1, 'POST', `hr/moves/${m3}/del`), [s9] = await call(E1, 'POST', `hr/moves/${m3}/del`);
ck(st === 200 && !mrow(m4) && s8 === 409 && s9 === 404 && !!mrow(m3), '반영 전 발령은 취소 · 반영된 발령은 409 · 권한 없으면 404', [st, s8, s9]);
[st, j] = await mv(HR1, C1, day(-10), 'move', { dept: '객실팀' }); ck(st === 409 && row(C1).dept === '영업기획팀', '이미 반영된 발령보다 앞 날짜의 발령은 409(최신 값을 덮지 않음)', [st, j.err]);
[st, j] = await mv(HR1, C1, day(-10), 'fix', { ttl: '주임' }); const [s10] = await mv(HR1, C1, day(3), 'fix', { ttl: 'x' }); ck(st === 200 && j.applied === 1 && row(C1).ttl === '주임' && row(C1).dept === '영업기획팀' && s10 === 400, '정정은 앞 날짜로 올려도 지금 값만 수정 · 뒤 날짜 정정은 400', [st, s10]);
const bad = []; for (const [d, k, c] of [['2027-13-01', 'move', { dept: '객실팀' }], [day(0), 'jump', { dept: '객실팀' }], [day(0), 'move', {}], [day(0), 'move', { dept: '없는팀' }], [day(0), 'move', { job: 'ceo' }], ['1999-01-01', 'move', { ttl: 'a' }], [day(2000), 'move', { ttl: 'a' }]]) { const [s] = await mv(HR1, C1, d, k, c); if (s !== 400) bad.push([s, d, k]); }
ck(bad.length === 0, '틀린 발령 7가지는 400', bad);
/* 6. 부서가 없어진 발령은 보류 */
sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES('임시팀', '운항본부', '', 9, ?)`).run(Date.now()); [st, j] = await mv(HR1, C1, day(1), 'move', { dept: '임시팀' }); const m5 = j.id; sq.prepare(`UPDATE depts SET del=1 WHERE nm='임시팀'`).run(); SKEW += 864e5; await relog(); await call(E1, 'GET', 'sync?ev=0&cv=');
ck(mrow(m5).applied === 2 && row(C1).dept === '영업기획팀', '효력일에 부서가 없어져 있으면 반영하지 않고 보류', mrow(m5).applied);
[st] = await call(HR1, 'POST', `hr/moves/${m5}/del`); ck(st === 200 && !mrow(m5), '보류된 발령은 취소할 수 있음');
/* 7. 휴직 · 복직 · 퇴직 */
[st] = await mv(HR1, C1, day(0), 'leave', { ltype: 'unpaid' }); ck(st === 200 && erow(C1).st === 'leave' && !row(C1).del, '휴직'); [st] = await mv(HR1, C1, day(0), 'back', {}); ck(st === 200 && erow(C1).st === 'on', '복직');
await call(C1, 'POST', 'apv/deleg', { to: E2.id, until: Date.now() + 3600e3 });
[st, j] = await mv(HR1, C1, day(0), 'out', { otype: 'vol' }); const [s11] = await call(C1, 'GET', 'sync?ev=0&cv='), [s12] = await call(null, 'POST', 'login', { lid: 'c1', pw: 'New-pass-c1-9' });
ck(st === 200 && j.applied === 1 && row(C1).del === 1 && erow(C1).st === 'out' && erow(C1).leave_d === day(0) && s11 === 401 && s12 !== 200 && sq.prepare(`SELECT COUNT(*) n FROM apv_deleg WHERE uid=?`).get(C1.id).n === 0, '퇴직: 계정 닫힘(로그인 · 세션 · 위임 정리) · 퇴직일 기록', [st, s11, s12]);
[st] = await mv(HR1, MK, day(0), 'out', { otype: 'vol' }); const [s13] = await mv(HR1, HR1, day(0), 'out', { otype: 'vol' }); ck(st === 400 && s13 === 400 && !row(MK).del && !row(HR1).del, '메이커 · 본인의 퇴직 발령은 400', [st, s13]);
[st, j] = await mv(HR1, P2, day(3), 'out', { otype: 'vol' }); const m6 = j.id; ck(st === 200 && j.applied === 0 && !row(P2).del, '뒤 날짜 퇴직은 그날까지 재직'); await call(HR1, 'POST', `hr/moves/${m6}/del`);
/* 8. 관리자 화면에서 직접 수정하면 정정 발령이 함께 남음 */
const n0 = sq.prepare(`SELECT COUNT(*) n FROM hr_moves WHERE uid=?`).get(P2.id).n; [st] = await call(AD, 'POST', `admin/users/${P2.id}`, { dept: '경영지원팀', ttl: '대리' }); const last = sq.prepare(`SELECT * FROM hr_moves WHERE uid=? ORDER BY t DESC LIMIT 1`).get(P2.id);
ck(st === 200 && row(P2).dept === '경영지원팀' && sq.prepare(`SELECT COUNT(*) n FROM hr_moves WHERE uid=?`).get(P2.id).n === n0 + 1 && last.kind === 'fix' && last.applied === 1 && JSON.parse(last.chg).dept === '경영지원팀' && JSON.parse(last.chg).ttl === '대리', '관리자 화면의 소속 · 직책 변경 → 정정 발령 한 건', last && last.chg);
[st] = await call(AD, 'POST', `admin/users/${P2.id}`, { email: 'a@b.co' }); ck(sq.prepare(`SELECT COUNT(*) n FROM hr_moves WHERE uid=?`).get(P2.id).n === n0 + 1, '소속 · 직책 · 지점이 안 변경된 수정은 발령을 만들지 않음');
[st, j] = await emp(HR1, E1); ck(st === 200 && j.moves.length === 1 && j.moves[0].kind === 'move' && j.moves[0].note === '객실 전환' && j.can.edit === 1 && j.emp.eno === 'V1001', '인사 카드에 발령 이력', j.moves);
[st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 44, '표 판 23', j.ver);
/* 판 14: 조직도 일괄 업로드로 변경된 것도 발령 기록에 남음 */
{ const U0 = sq.prepare(`SELECT lid, nm, dept, hq, ttl FROM users WHERE del=0 AND bot=0`).all(), who = U0.find(x => x.lid === 'e1'), m0 = sq.prepare(`SELECT COUNT(*) n FROM hr_moves`).get().n;
  const HQ = {}; U0.forEach(x => { const d = x.dept || '경영지원팀'; if (x.hq && !HQ[d]) HQ[d] = x.hq; }); const hqOf = d => HQ[d] || '경영본부';   // 3.81.1: 한 부서에는 본부 하나
  const rows = U0.filter(x => x.lid !== 'e2').map(x => ({ lid: x.lid, nm: x.nm, dept: x.lid === 'e1' ? '재무팀' : (x.dept || '경영지원팀'), hq: hqOf(x.lid === 'e1' ? '재무팀' : (x.dept || '경영지원팀')), ttl: x.lid === 'e1' ? '과장' : (x.ttl || '') })).concat([{ lid: 'newbie', nm: '새 직원', dept: '재무팀', hq: hqOf('재무팀') }]);
  const [s0, r0] = await call(MK, 'POST', 'admin/org', { rows, retire: 1 }), e1 = sq.prepare(`SELECT id FROM users WHERE lid='e1'`).get().id, e2 = sq.prepare(`SELECT id FROM users WHERE lid='e2'`).get().id, nb = sq.prepare(`SELECT id FROM users WHERE lid='newbie'`).get(), mv = uid => sq.prepare(`SELECT kind, chg, applied, note FROM hr_moves WHERE uid=? ORDER BY t DESC, rowid DESC LIMIT 1`).get(uid);
  ck(s0 === 200 && who && mv(e1).kind === 'move' && JSON.parse(mv(e1).chg).dept === '재무팀' && JSON.parse(mv(e1).chg).ttl === '과장' && mv(e1).applied === 1 && /일괄/.test(mv(e1).note) && mv(e2).kind === 'out' && sq.prepare(`SELECT st, leave_d FROM hr_emp WHERE uid=?`).get(e2).st === 'out' && nb && mv(nb.id).kind === 'fix' && sq.prepare(`SELECT COUNT(*) n FROM hr_moves`).get().n >= m0 + 3, '조직도 일괄 업로드: 부서 이동 = 이동 발령 · 퇴사 처리 = 퇴직 발령(인사 카드도 퇴직) · 새 직원 = 등록 기록 — 모두 반영된 것으로 남음', [s0, r0 && r0.err, mv(e1), mv(e2)]); }
console.log(`\n== gapi_hr: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
