import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_pres_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function raw(S, m, p, body, hdr) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; } return r;
}
async function call(S, m, p, body) { const r = await raw(S, m, p, body); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.nm = nm; return U; }
// 판 33(A6 0단계 · GPT DS-04): 접속 표시 조회를 최근 접속자 · 시연 가상 직원 두 조회로 나눔 — 결과는 예전 한 줄 조회와 같아야 하고, 색인을 타야 함. 실행: node tests/gapi_pres.mjs
const A = await mkUser('ua', '직원 가', '영업기획팀'), B = await mkUser('ub', '직원 나', '재무팀'), C = await mkUser('uc', '직원 다', '재무팀');
const t = Date.now();
sq.prepare(`INSERT INTO users(id, lid, nm, bot, demo, del, seen) VALUES('bot1','bot1','가상 1',1,1,0,0),('bot2','bot2','가상 2',1,1,0,?),('bot3','bot3','가상 지움',1,1,1,0),('crw1','crw1','가상 승무원',1,2,0,0)`).run(t);
for (let i = 0; i < 300; i++) sq.prepare(`INSERT INTO users(id, lid, nm, bot, demo, del, seen) VALUES(?,?,?,1,2,0,0)`).run('c' + i, 'c' + i, '승무원');
sq.prepare(`UPDATE users SET seen=? WHERE id=?`).run(t - 10 * 60e3, C.id);   // 10분 전 → 접속 아님
sq.prepare(`UPDATE users SET seen=?, idle=1 WHERE id=?`).run(t, B.id);
const [s1, j1] = await call(A, 'GET', 'sync?ev=0'), on = j1.on || {};
const old = {}; for (const x of sq.prepare(`SELECT id, seen, idle, bot FROM users WHERE del=0 AND (seen>? OR (bot=1 AND demo=1))`).all(Date.now() - 5 * 60e3)) { if (x.bot) { const n = [...x.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5; if (n) old[x.id] = n === 1 ? 2 : 1; } else old[x.id] = x.idle ? 2 : 1; }
ck(s1 === 200 && JSON.stringify(Object.keys(on).sort().map(k => [k, on[k]])) === JSON.stringify(Object.keys(old).sort().map(k => [k, old[k]])), '접속 표시: 두 조회로 나눈 결과 = 예전 한 줄 조회(본인 · 자리 비움 · 가상 직원 · 지운 가상 제외 · 10분 전 제외 · 승무원 제외)', { on, old });
ck(on[A.id] === 1 && on[B.id] === 2 && !(C.id in on) && !('bot3' in on) && !('crw1' in on), '접속 표시: 나 1 · 자리 비움 2 · 10분 전 없음 · 지운 가상 없음 · 가상 승무원 없음', on);
const pl = q => sq.prepare('EXPLAIN QUERY PLAN ' + q).all(...(q.includes('?') ? [1] : [])).map(r => r.detail).join(' | ');
/* W559-03: 실제 sync가 보낸 접속 표시 SQL 두 개를 모아 그 문장으로 실행 계획을 봄 */
const SQLS = []; { const op = GDB.prepare; GDB.prepare = q => { if (/FROM users WHERE (seen>\?|bot=1 AND demo=1)/.test(q)) SQLS.push(q); return op(q); }; await call(A, 'GET', 'sync?ev=0'); GDB.prepare = op; }
const q1 = SQLS.find(q => /seen>\?/.test(q)) || 'x', q2 = SQLS.find(q => /bot=1 AND demo=1/.test(q)) || 'x', p1 = pl(q1), p2 = pl(q2);
ck(/USING INDEX users_seen/.test(p1) && /USING INDEX users_bot/.test(p2), '두 조회 모두 색인 사용(users 전체 탐색 없음)', [p1, p2]);
ck(sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '39', '서버 판 33');
/* 판 32 DB(색인 없음)에서 판 33으로 올라가면 색인이 생김 */
sq.exec(`DROP INDEX users_seen; DROP INDEX users_bot`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
await call(A, 'GET', 'sync?ev=0'); const ix = sq.prepare(`SELECT name FROM sqlite_master WHERE type='index' AND name IN ('users_seen','users_bot')`).all().map(r => r.name).sort();
ck(ix.join() === 'users_bot,users_seen' && sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '39', '판 32 → 33: 접속 표시 색인 2개를 만든 뒤 판 기록', ix);
/* W558-02: 가상 승무원이 최근 seen을 가져도 접속 표시에 안 나옴 */
sq.prepare(`UPDATE users SET seen=? WHERE id='crw1'`).run(Date.now() - 1000);
{ const [, jx] = await call(A, 'GET', 'sync?ev=0'); ck(jx.on && !('crw1' in jx.on) && jx.on[A.id] === 1, 'W558-02 가상 승무원(demo=2)은 최근 seen이 있어도 제외', jx.on); }
/* W558-01: 색인 확인 조회가 실패하면 판 33을 기록하지 않음(1분 뒤 다시) · 같은 이름 다른 정의는 다시 만듦 */
{ sq.exec(`DROP INDEX users_bot`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  const op = GDB.prepare; let fail = 1; GDB.prepare = s => { if (fail && /FROM sqlite_master WHERE type='index' AND lower\(name\)=\?/.test(s)) { fail = 0; return { bind: () => ({ first: async () => { throw new Error('x'); } }) }; } return op(s); };
  await call(A, 'GET', 'sync?ev=0'); const v1 = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v; GDB.prepare = op;
  T.G.wait = 0; await call(A, 'GET', 'sync?ev=0'); const v2 = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v, n2 = sq.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type='index' AND name IN ('users_seen','users_bot')`).get().n;
  ck(v1 === '32' && v2 === '39' && n2 === 2, 'W558-01 색인 확인 조회 실패 → 판 32 유지, 다음 시도에서 색인 2개 · 판 33', [v1, v2, n2]); }
{ sq.exec(`DROP INDEX users_seen; CREATE INDEX users_seen ON users(nm)`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  await call(A, 'GET', 'sync?ev=0'); const r = sq.prepare(`SELECT sql FROM sqlite_master WHERE type='index' AND name='users_seen'`).get(), v = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v;
  ck(/users\s*\(\s*seen\s*\)/i.test(r.sql) && v === '39', 'W558-01 이름은 같고 열이 다른 색인(users(nm))은 지우고 users(seen)으로 다시 만든 뒤 판 33', [r.sql, v]); }
/* W559-01: 부분 색인(WHERE demo=1)은 다시 만듦 · [ ] 인용과 ASC는 같은 정의(지우지 않음). W559-02: 이름 대소문자가 달라도 찾아서 수정 */
{ sq.exec(`DROP INDEX users_seen; CREATE INDEX users_seen ON users(seen) WHERE demo=1`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  await call(A, 'GET', 'sync?ev=0'); const r = sq.prepare(`SELECT sql FROM sqlite_master WHERE name='users_seen'`).get(), v = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v;
  ck(!/WHERE/i.test(r.sql) && v === '39', 'W559-01 부분 색인 users(seen) WHERE demo=1 → 전체 색인으로 다시 만든 뒤 판 33', [r.sql, v]); }
{ sq.exec(`DROP INDEX users_bot; CREATE INDEX users_bot ON [users]([bot] ASC, demo)`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  await call(A, 'GET', 'sync?ev=0'); const r = sq.prepare(`SELECT sql FROM sqlite_master WHERE name='users_bot'`).get(), v = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v;
  ck(/\[bot\] ASC/.test(r.sql) && v === '39', 'W559-01 [ ] 인용 · ASC가 붙은 같은 정의는 지우지 않고 판 33', [r.sql, v]); }
{ sq.exec(`DROP INDEX users_seen; CREATE INDEX USERS_SEEN ON users(seen)`); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  await call(A, 'GET', 'sync?ev=0'); const v = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v, n = sq.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type='index' AND lower(name)='users_seen'`).get().n;
  ck(v === '39' && n === 1, 'W559-02 이름이 대문자(USERS_SEEN)여도 같은 색인으로 찾아 판 33(대기 반복 없음)', [v, n]); }
/* W560-01: 주석이 낀 부분 색인도 부분 색인으로 봄(블록 주석 · 한 줄 주석) */
for (const ddl of [`CREATE INDEX users_seen ON users(seen) /*note*/ WHERE demo=1`, `CREATE INDEX users_seen ON users(seen) -- note\n WHERE demo=1`]) {
  sq.exec(`DROP INDEX IF EXISTS users_seen; DROP INDEX IF EXISTS USERS_SEEN`); sq.exec(ddl); sq.prepare(`UPDATE meta SET v='32' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  await call(A, 'GET', 'sync?ev=0'); const r = sq.prepare(`SELECT sql FROM sqlite_master WHERE name='users_seen'`).get(), v = sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v;
  ck(!/WHERE/i.test(r.sql) && v === '39', 'W560-01 주석이 낀 부분 색인도 전체 색인으로 다시 만든 뒤 판 33 — ' + (ddl.includes('/*') ? '블록 주석' : '한 줄 주석'), [r.sql, v]); }
fs.unlinkSync(tmp);
console.log(`== gapi_pres: ${BAD.length ? 'FAIL ' + BAD.length : OKN + ' ok / 0 FAIL'}`, BAD); process.exit(BAD.length ? 1 : 0);
