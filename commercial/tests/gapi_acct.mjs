import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_acct_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 25: 로그인 하나로 — 사이트 권한(매출 rev · 사용 화면 pg)을 서버 계정에 저장 · 시연 계정 문 · 로그인/계정 기록. 실행: node tests/gapi_acct.mjs
let [s0, c0] = await call(null, 'GET', 'cfg'); ck(c0.ver === 45 && c0.demo === 1 && c0.setup === false, 'cfg: 판 25 · 시연 계정 문 기본 켜짐', c0);
[st, j] = await call(MK, 'GET', 'me'); ck(j.me.rev === 1 && j.me.pg === null && j.me.role === 'A', '관리자 me: 매출 · 모든 화면', j.me);
// 발급 때 rev · pg
[st, j] = await call(MK, 'POST', 'admin/users', { lid: 'SD0002', nm: '김입력', dept: '운송팀', role: 'E', stn: 'FUK,KIX', rev: 0, pg: 'todo, chart ,msg,chart' }); const TP1 = j.tmp; ck(st === 200 && TP1, '발급(rev 0 · 화면 3개)', j);
[st, j] = await call(MK, 'POST', 'admin/users', { lid: 'SD0003', nm: '나쁨', role: 'E', pg: 'todo,<script>' }); ck(st === 400 && /사용 화면/.test(j.err || ''), '사용 화면 목록 형식이 틀리면 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/users', { lid: 'SD0003', nm: '나쁨', role: 'E', pg: Array.from({ length: 61 }, (_, i) => 'p' + String.fromCharCode(97 + i % 26) + String.fromCharCode(97 + (i / 26 | 0))).join(',') }); ck(st === 400, '화면 61개 이상 거절', [st, j]);
const U = S(); [st, j] = await call(U, 'POST', 'login', { lid: 'sd0002', pw: TP1 }); ck(st === 200 && j.me.must_change === 1 && j.me.rev === 0 && j.me.pg === 'todo,chart,msg' && j.me.stn === 'FUK,KIX', '로그인 응답에 사이트 권한(중복 화면 정리)', j.me);
await call(U, 'POST', 'pw', { old: TP1, pw: 'New-pass-sd2-9' }); const uid = sq.prepare(`SELECT id FROM users WHERE lid='SD0002'`).get().id;
// 수정: rev만 · pg만 · 안 보내면 유지 · '' = 전체
[st, j] = await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'E', stn: 'FUK', rev: 1 }); let [, m1] = await call(U, 'GET', 'me'); ck(st === 200 && m1.me.rev === 1 && m1.me.pg === 'todo,chart,msg' && m1.me.stn === 'FUK', '수정: rev만 보내면 pg 유지', m1.me);
[st, j] = await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'E', stn: 'FUK', pg: 'todo' });[, m1] = await call(U, 'GET', 'me'); ck(st === 200 && m1.me.rev === 1 && m1.me.pg === 'todo', '수정: pg만 보내면 rev 유지', m1.me);
[st, j] = await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'E', stn: 'FUK', pg: '' });[, m1] = await call(U, 'GET', 'me'); ck(st === 200 && m1.me.pg === null, "수정: pg '' = 모든 화면", m1.me);
[st, j] = await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'E', stn: 'FUK', pg: 'TODO;DROP' }); ck(st === 400, '수정: 틀린 화면 목록 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'A', stn: '', rev: 0, pg: 'todo' }); { const [sx] = await call(U, 'GET', 'me'); ck(sx === 401, '권한(관리자 ↔ 입력 · 조회)이 변경되면 해당 직원은 다시 로그인', sx); } await call(U, 'POST', 'login', { lid: 'SD0002', pw: 'New-pass-sd2-9' });[, m1] = await call(U, 'GET', 'me'); ck(m1.me.role === 'A' && m1.me.rev === 1 && m1.me.pg === null, '관리자는 항상 매출 · 모든 화면(저장값과 무관)', m1.me);
await call(MK, 'POST', 'admin/users/' + uid, { nm: '김입력', dept: '운송팀', role: 'V', stn: '', rev: 0, pg: 'chart' }); await call(U, 'POST', 'login', { lid: 'SD0002', pw: 'New-pass-sd2-9' });[, m1] = await call(U, 'GET', 'me'); ck(m1.me.role === 'V' && m1.me.rev === 0 && m1.me.pg === 'chart', '조회 권한으로 내리면 저장값 적용', m1.me);
// 남의 정보에는 rev · pg가 실리지 않음(목록 · 동기화)
[st, j] = await call(U, 'GET', 'sync?since=0'); const oth = (j.users || []).find(x => x.id === MK.id) || {}; ck(st === 200 && !('rev' in oth) && !('pg' in oth), '다른 사람 정보에는 사이트 권한이 실리지 않음', oth);
// admin/users 목록
[st, j] = await call(MK, 'GET', 'admin/users'); const row = (j.users || []).find(x => x.id === uid) || {}; ck(st === 200 && row.rev === 0 && row.pg === 'chart' && typeof row.u === 'number' && 'mk' in row, '관리자 목록: rev · pg · 수정 일시 · 메이커 표시', row);
[st, j] = await call(U, 'GET', 'admin/users'); ck(st === 404 && !j.users, '관리자가 아니면 목록 없음(404)', [st, j]);
// 시연 계정 문
[st, j] = await call(U, 'POST', 'admin/demo', { on: 0 }); ck(st === 404, '관리자가 아니면 시연 계정 문 못 바꿈', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/demo', { on: 0 });[, c0] = await call(null, 'GET', 'cfg'); ck(st === 200 && j.demo === 0 && c0.demo === 0, '시연 계정 문 닫기 → cfg.demo 0', [j, c0.demo]);
[st, j] = await call(MK, 'POST', 'admin/demo', { on: 1 });[, c0] = await call(null, 'GET', 'cfg'); ck(st === 200 && c0.demo === 1, '다시 열기 → cfg.demo 1', c0.demo);
{ const r = await raw(MK, 'POST', 'admin/demo', { on: 0 }, { Origin: 'https://evil.test' }); ck(r.status === 403, '다른 출처에서는 못 바꿈', r.status); }
// 로그인 · 계정 기록
const X = S(); await call(X, 'POST', 'login', { lid: 'SD0002', pw: 'Wrong-pass-000' });
[st, j] = await call(MK, 'GET', 'admin/audit?k=auth'); const acts = new Set((j.rows || []).map(r => r.act)), ALLOW = ['dev_new', 'sess_end', 'sess_clear', 'login', 'fail', 'lock', 'pw', 'setup', 'recover', 'recover_fail', 'user_new', 'user_reset', 'user_del', 'user_edit', 'settings'];
ck(st === 200 && j.rows.length <= 100 && [...acts].every(a => ALLOW.includes(a)) && ['setup', 'user_new', 'login', 'fail', 'pw', 'user_edit', 'settings'].every(a => acts.has(a)), '기록 k=auth: 로그인 · 실패 · 계정 변경만', [...acts]);
ck(!JSON.stringify(j.rows).includes('Wrong-pass') && !JSON.stringify(j.rows).includes(TP1), '기록에 비밀번호가 남지 않음');
[st, j] = await call(U, 'GET', 'admin/audit?k=auth'); ck(st === 404 && !j.rows, '관리자가 아니면 기록 없음(404)', [st, j]);
// 초기화 → 해당 직원의 세션이 모두 끊김 · 삭제 → 로그인 불가 · 지운 ID 재사용 안 됨
[st, j] = await call(MK, 'POST', `admin/users/${uid}/reset`, {}); const TP2 = j.tmp; let [s9] = await call(U, 'GET', 'me'); ck(st === 200 && TP2 && s9 === 401, '비밀번호 초기화 → 기존 세션 401', [st, s9]);
[st, j] = await call(MK, 'POST', `admin/users/${uid}/del`, {}); const Y = S(); let [s8, j8] = await call(Y, 'POST', 'login', { lid: 'SD0002', pw: TP2 }); ck(st === 200 && s8 !== 200, '삭제된 계정은 로그인 불가', [st, s8, j8]);
[st, j] = await call(MK, 'POST', 'admin/users', { lid: 'sd0002', nm: '새 직원', role: 'E' }); ck(st !== 200 && /이미 사용 중인 ID/.test(j.err || ''), '지운 ID는 다시 발급되지 않음(화면은 다음 번호로)', [st, j]);
// 판 25.1 W500-02: 다음 번호는 서버가(지운 번호 포함) · 30개 넘게 지워도 계속
{ const ids = []; for (let i = 0; i < 32; i++) { const [s1, r1] = await call(MK, 'POST', 'admin/users', { auto: 1, nm: '연속' + i, role: 'E' }); if (s1 !== 200) { ids.push('X' + JSON.stringify(r1)); break; } ids.push(r1.lid); await call(MK, 'POST', `admin/users/${sq.prepare(`SELECT id FROM users WHERE lid=?`).get(r1.lid).id}/del`, {}); }
  const nums = ids.map(x => +(/^SD(\d+)$/.exec(x) || [0, -1])[1]); ck(ids.length === 32 && nums.every((n, i) => i === 0 || n === nums[i - 1] + 1), '자동 발급: 지운 번호 32개를 넘어 계속 다음 번호', ids.slice(-3));
  const [s2, r2] = await call(MK, 'POST', 'admin/users', { auto: 1, nm: '다음 직원', role: 'E' }); ck(s2 === 200 && +r2.lid.slice(2) === nums[31] + 1 && /^SD\d{4,}$/.test(r2.lid), '지운 번호 다음으로 발급 · 응답에 lid', r2.lid);
  sq.prepare(`INSERT INTO users(id, lid, nm, role, pw_salt, pw_hash, pw_iter, ct, u) VALUES('u_nolid', NULL, 'ID 없는 직원', 'E', '', '', 1, 1, 1)`).run();
  const [s3, r3] = await call(MK, 'POST', 'admin/users/u_nolid/reset', { auto: 1 }); ck(s3 === 200 && +r3.lid.slice(2) === +r2.lid.slice(2) + 1 && sq.prepare(`SELECT lid FROM users WHERE id='u_nolid'`).get().lid === r3.lid, 'ID 없는 계정 초기화도 같은 규칙으로 번호', r3.lid); }
// 판 25.1 W500-04: 아는 화면 이름만 · 사이트 화면 목록과 서버 목록이 같음
{ const [s1, j1] = await call(MK, 'POST', 'admin/users', { auto: 1, nm: '없는 화면', role: 'E', pg: 'todo,zzzz' }); ck(s1 === 400 && /없는 화면/.test(j1.err || ''), '모르는 화면 이름(zzzz)은 거절', [s1, j1]);
  const core = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'core.js'), 'utf8'), m = /const PGN=\{([^}]*)\}/.exec(core), keys = [...m[1].matchAll(/(\w+):'/g)].map(x => x[1]);
  const srv = fs.readFileSync(FN, 'utf8'), sk = JSON.parse(/const PG_KEYS = (\[[^\]]*\])/.exec(srv)[1].replace(/'/g, '"'));
  ck(keys.length > 10 && keys.join(',') === sk.join(','), '서버 PG_KEYS = 사이트 PGN 화면 목록(순서 포함)', [keys.join(','), sk.join(',')]); }
// 3.51.0: 「메이커」 · 「1」 · 「maker」로 들어오면 메이커 계정(비밀번호는 그 계정 것) · 다른 사람 비밀번호로는 안 됨
{ const pwM = 'Maker-pass-01', W = S(); let [s1, r1] = await call(W, 'POST', 'login', { lid: '메이커', pw: pwM }); const [s2, r2] = await call(S(), 'POST', 'login', { lid: '1', pw: pwM }), [s3] = await call(S(), 'POST', 'login', { lid: '1', pw: 'Wrong-pass-0000' }), [s4] = await call(S(), 'POST', 'login', { lid: 'MAKER', pw: pwM });
  ck(s1 === 200 && r1.me.mk === 1 && r1.me.id === MK.id && s2 === 200 && r2.me.mk === 1 && s3 !== 200 && s4 === 200, '메이커 별칭(메이커 · 1 · maker) → 메이커 계정 · 틀린 비밀번호 거절', [s1, r1.me && r1.me.mk, s2, s3, s4]); }
// 옛 판(24) 자료에 새 서버: 열 추가 · 기존 계정은 rev 0 · pg 전체
{ const OLD = process.env.G_OLD24 || '/tmp/garrula_v24.js'; if (fs.existsSync(OLD)) { const t2 = '/tmp/garrula_acct_old_' + process.pid + '.mjs'; fs.writeFileSync(t2, fs.readFileSync(OLD, 'utf8')); const o = (await import(t2)).onRequest, sq2 = new DatabaseSync(':memory:');
    class S2 { constructor(sql, a) { this.sql = sql; this.a = a || []; } bind(...a) { return new S2(this.sql, norm(a)); } async first() { const r = sq2.prepare(this.sql).get(...this.a); return r === undefined ? null : { ...r }; } async all() { return { results: sq2.prepare(this.sql).all(...this.a).map(r => ({ ...r })) }; } async run() { const r = sq2.prepare(this.sql).run(...this.a); return { meta: { changes: Number(r.changes) } }; } }
    const env2 = { GDB: { prepare: s => new S2(s), async batch(l) { sq2.exec('BEGIN'); try { const out = []; for (const s of l) out.push(await s.run()); sq2.exec('COMMIT'); return out; } catch (e) { sq2.exec('ROLLBACK'); throw e; } } } };
    const rq = async (fn, C, m, p, body) => { const h = Object.assign({ 'CF-Connecting-IP': '10.9.9.9' }, C.ck ? { Cookie: C.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }); const r = await fn({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env: env2, waitUntil: () => { } }); const sc = r.headers.get('Set-Cookie'); if (sc) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) C.ck = 'gs=' + mm[1]; } let jj = {}; try { jj = await r.json(); } catch (e) { } return [r.status, jj]; };
    const C = { ck: '' }; await rq(o, C, 'POST', 'setup', { lid: 'SD0001', nm: '옛 관리자', pw: 'Old-admin-pass-1' }); let [, ou] = await rq(o, C, 'POST', 'admin/users', { lid: 'SD0002', nm: '옛 직원', role: 'E' }); let [, oc] = await rq(o, C, 'GET', 'cfg');
    let [s5, n5] = await rq(onRequest, C, 'GET', 'me'), [, nc] = await rq(onRequest, C, 'GET', 'cfg'), [, nl] = await rq(onRequest, C, 'GET', 'admin/users'); const e2 = (nl.users || []).find(x => x.lid === 'SD0002') || {};
    ck(oc.ver === 24 && nc.ver === 45 && s5 === 200 && n5.me.rev === 1 && e2.rev === 0 && e2.pg == null && nc.demo === 1, '판 24 자료 → 판 25: 로그인 유지 · 기존 계정 rev 0 · 화면 전체 · 문 켜짐', [oc.ver, nc.ver, s5, e2]);
    const D = { ck: '' }; let [s6, j6] = await rq(onRequest, D, 'POST', 'login', { lid: 'SD0002', pw: ou.tmp }); ck(s6 === 200 && j6.me.rev === 0 && j6.me.pg === null, '옛 계정의 임시 비밀번호로 새 서버 로그인', [s6, j6.me]);
  } else console.log('skip 판 24 → 25(G_OLD24 없음)'); }
{ const [a30] = await call(MK, 'POST', 'admin/users', { lid: 'a'.repeat(30), nm: '긴아이디', role: 'E' }), [a31, j31] = await call(MK, 'POST', 'admin/users', { lid: 'b'.repeat(31), nm: '더긴아이디', role: 'E' }), n31 = sq.prepare(`SELECT COUNT(*) n FROM users WHERE lid=?`).get('b'.repeat(30)).n;
  ck(a30 === 200 && a31 === 400 && /30자/.test(j31.err || '') && n31 === 0, 'W541-11: 지정 로그인 ID 30자는 저장 · 31자는 잘라 저장하지 않고 400', [a30, a31, n31]); }
console.log(`\n== gapi_acct: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
