// 판 8: 권한(시스템 × 단계 × 범위) · 메이커 · 급여 권한 2명 통제 — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_acl.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_acl_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
const GDB = { prepare: s => new St(s), async batch(list) { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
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

/* 1. 기본값 */
j = await me(E1); ck(j.ok && !j.mk && ['hr', 'att', 'pay', 'trn', 'crew'].every(s => j.acl[s] && j.acl[s].lvl === 1 && j.acl[s].scope === 'self') && !j.acl.gw && !j.acl.doc && !j.acl.rev, '직원 기본값: 인사 · 근태 · 급여 · 교육 · 스케줄의 내 것 보기만', j.acl);
ck(await can(E1, 'pay', 1, E1) && !(await can(E1, 'pay', 1, E2)) && !(await can(E1, 'hr', 2, E1)) && !(await can(E1, 'pay', 1)), '내 것은 보고, 남의 것 · 보기 단계 · 전사 범위는 안 됨');
j = await me(AD); ck(!j.mk && j.acl.pay.lvl === 1 && j.acl.hr.lvl === 1 && !(await can(AD, 'pay', 2, E1)) && !(await can(AD, 'hr', 2, E1)), '시스템 관리자: 급여 · 인사에서 자동으로 보이는 것은 내 것뿐', j.acl);
j = await me(MK); ck(j.mk === 1 && Object.keys(j.acl).length === 12 && Object.values(j.acl).every(x => x.lvl === 4 && x.scope === 'all') && await can(MK, 'pay', 4, E1) && await can(MK, 'pay', 4), '메이커: 모든 시스템 · 전사 · 관리 단계', j.acl);
ck(await can(Tm, 'att', 2, E1) && await can(Tm, 'trn', 2, E2) && await can(Tm, 'crew', 2, E1) && !(await can(Tm, 'att', 2, C1)) && !(await can(Tm, 'att', 3, E1)) && !(await can(Tm, 'pay', 2, E1)) && await can(Tm, 'hr', 2, E1) && !(await can(Tm, 'hr', 3, E1)) && !(await can(Tm, 'hr', 2, C1)), '부서장: 자기 부서의 인사 카드 · 근태 · 교육 · 스케줄 보기(편집 · 급여는 아님)');
ck(await can(H, 'att', 2, E1) && await can(H, 'att', 2, Tm) && !(await can(H, 'att', 2, C1)) && !(await can(H, 'pay', 2, E1)), '본부장: 본부 안 모든 부서의 근태 보기, 다른 본부는 안 됨');
sq.prepare(`UPDATE depts SET head=? WHERE nm='영업기획팀'`).run(E2.id); ck(!(await can(Tm, 'att', 2, E1)) && await can(E2, 'att', 2, E1), '부서장이 바뀌면 권한도 바로 따라감'); sq.prepare(`UPDATE depts SET head=? WHERE nm='영업기획팀'`).run(Tm.id);
ck(!(await can(V1, 'att', 2, P1)) && await can(V1, 'pay', 1, V1), '조회 전용: 내 것 보기까지만');
[st] = await call(E1, 'GET', 'acl'); const [st2] = await call(E1, 'POST', 'acl', { sys: 'hr', lvl: 2, wk: 'u', who: E1.id, scope: 'all' }), [st3] = await call(null, 'GET', 'acl/me'); ck(st === 404 && st2 === 404 && st3 === 401, '직원은 권한 표 · 부여에 닿지 않음(404), 로그인 없이는 401', [st, st2, st3]);

/* 2. 일반 시스템: 관리자가 바로 부여 */
[st, j] = await call(AD, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: P2.id, scope: 'all' }); ck(st === 200 && !j.wait && await can(P2, 'hr', 3, E1) && !(await can(P2, 'hr', 4, E1)) && aud('acl_set') === 1, '인사 권한은 관리자가 바로 부여 · 기록 남음', [st, j]);
[st, j] = await call(AD, 'POST', 'acl', { sys: 'hr', lvl: 2, wk: 'u', who: P2.id, scope: 'hq' }); const n1 = sq.prepare(`SELECT COUNT(*) n FROM acl WHERE sys='hr' AND who=?`).get(P2.id).n;
ck(st === 200 && n1 === 1 && await can(P2, 'hr', 2, P1) && !(await can(P2, 'hr', 2, E1)) && !(await can(P2, 'hr', 3, P1)), '같은 대상에 다시 주면 한 줄이 바뀜(범위 본부 — 내 본부만)', [st, n1]);
[st] = await call(AD, 'POST', 'acl', { sys: 'att', lvl: 3, wk: 'd', who: '재무팀', scope: 'list', depts: ['영업기획팀', '객실팀'] }); ck(st === 200 && await can(P1, 'att', 3, E1) && await can(P2, 'att', 3, C1) && !(await can(P1, 'att', 3, H)) && !(await can(E1, 'att', 3, E2)), '부서에 준 권한: 그 부서 사람 모두 · 지정한 부서 범위만');
ck(!(await can(V1, 'att', 3, E1)) && !(await can(V1, 'att', 2, E1)), '조회 전용 계정은 부서로 받은 권한도 쓰지 못함');
[st] = await call(AD, 'POST', 'acl', { sys: 'trn', lvl: 2, wk: 'h', who: '영업본부', scope: 'dept' }); ck(st === 200 && await can(E1, 'trn', 2, E2) && !(await can(E1, 'trn', 2, H)), '본부에 준 권한 · 범위 내 부서');
sq.prepare(`UPDATE users SET dept='객실팀', hq='운항본부' WHERE id=?`).run(E2.id); ck(!(await can(E2, 'trn', 2, E1)) && !(await can(E1, 'trn', 2, E2)), '부서를 옮기면 부서 · 본부로 받은 권한과 범위가 따라 바뀜'); sq.prepare(`UPDATE users SET dept='영업기획팀', hq='영업본부' WHERE id=?`).run(E2.id);
const bad = []; for (const b of [{ sys: 'xx', lvl: 2, wk: 'u', who: E1.id, scope: 'all' }, { sys: 'hr', lvl: 5, wk: 'u', who: E1.id, scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'x', who: E1.id, scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'u', who: 'nobody', scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'u', who: V1.id, scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'd', who: '없는팀', scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'h', who: '없는본부', scope: 'all' }, { sys: 'hr', lvl: 2, wk: 'u', who: E1.id, scope: 'list', depts: [] }, { sys: 'hr', lvl: 2, wk: 'u', who: E1.id, scope: 'list', depts: ['없는팀'] }, { sys: 'hr', lvl: 2, wk: 'u', who: E1.id, scope: 'self' }, { sys: 'hr', lvl: 1, wk: 'u', who: E1.id, scope: 'all' }, { sys: 'hr', lvl: '2; DROP', wk: 'u', who: E1.id, scope: 'all' }, { sys: 'pay', lvl: 2, wk: 'd', who: '재무팀', scope: 'all' }]) { const [s] = await call(AD, 'POST', 'acl', b); if (s !== 400) bad.push([s, b]); }
ck(bad.length === 0, '틀린 부여 요청 13가지는 400', bad);
[st, j] = await call(AD, 'GET', 'acl'); const hrRow = j.rows.find(r => r.sys === 'hr' && r.who === P2.id); [st] = await call(AD, 'POST', `acl/${hrRow.id}/del`); ck(st === 200 && !(await can(P2, 'hr', 2, P1)) && aud('acl_del') === 1, '권한 빼기 · 기록');

/* 3. 급여: 2명 통제 */
[st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: AD.id, scope: 'all' }); const rq0 = j.req;
ck(st === 200 && j.wait === 1 && !(await can(AD, 'pay', 2, E1)) && sq.prepare(`SELECT COUNT(*) n FROM acl WHERE sys='pay'`).get().n === 0, '관리자가 자기에게 급여 권한을 주면 요청만 생기고 권한은 생기지 않음', [st, j]);
[st] = await call(AD, 'POST', `acl/req/${rq0}/ok`); const [st4] = await call(AD2, 'POST', `acl/req/${rq0}/ok`); ck(st === 404 && st4 === 404 && !(await can(AD, 'pay', 2, E1)), '급여 담당 책임자가 아닌 관리자는(요청한 본인 · 다른 관리자) 승인할 수 없음', [st, st4]);
[st] = await call(MK, 'POST', `acl/req/${rq0}/rej`, { memo: '책임자는 재무팀에서' }); ck(st === 200 && sq.prepare(`SELECT st FROM acl_req WHERE id=?`).get(rq0).st === 'rej', '메이커가 거절');
[st, j] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: P1.id, scope: 'all' }); ck(st === 200 && !j.wait && await can(P1, 'pay', 4, E1) && await can(P1, 'pay', 4), '메이커가 첫 급여 담당 책임자를 바로 지정', [st, j]);
[st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 3, wk: 'u', who: P2.id, scope: 'all' }); const rq1 = j.req; [, j] = await call(P1, 'GET', 'acl');
ck(st === 200 && !(await can(P2, 'pay', 2, E1)) && j.ok && j.req.length === 1 && j.req[0].id === rq1 && j.can.approve === 1 && j.can.grant === 0 && j.rows.every(r => r.sys === 'pay'), '급여 담당 책임자는 기다리는 요청과 급여 권한 줄만 봄(부여는 못 함)', j.can);
[st] = await call(P1, 'POST', 'acl', { sys: 'pay', lvl: 3, wk: 'u', who: P2.id, scope: 'all' }); ck(st === 404, '급여 담당 책임자가 직접 부여할 수는 없음(부여는 시스템 관리자)', st);
[st] = await call(P2, 'POST', `acl/req/${rq1}/ok`); ck(st === 404, '받을 사람 본인은 승인할 수 없음(책임자가 아님)', st);
[st] = await call(P1, 'POST', `acl/req/${rq1}/ok`); const [st5] = await call(P1, 'POST', `acl/req/${rq1}/ok`), ar = sq.prepare(`SELECT by_uid, ok_uid FROM acl WHERE sys='pay' AND who=?`).get(P2.id);
ck(st === 200 && st5 === 409 && await can(P2, 'pay', 3, E1) && !(await can(P2, 'pay', 4, E1)) && ar.by_uid === AD.id && ar.ok_uid === P1.id && aud('acl_req_ok') === 1, '책임자가 승인하면 그때 권한이 생김 · 누가 요청하고 누가 승인했는지 남음 · 두 번째 승인은 409', [st, st5, ar]);
/* 요청한 사람이 책임자이기도 하면 자기 요청은 승인하지 못함 */
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: AD2.id, scope: 'all' }); [st, j] = await call(AD2, 'POST', 'acl', { sys: 'pay', lvl: 2, wk: 'u', who: E1.id, scope: 'dept' }); const rq2 = j.req;
[st] = await call(AD2, 'POST', `acl/req/${rq2}/ok`); ck(st === 403 && !(await can(E1, 'pay', 2, E2)), '관리자이면서 책임자인 사람도 자기가 낸 요청은 승인할 수 없음', st);
/* 두 책임자가 동시에 승인 · 거절 → 한 번만 */
{ let s2 = 0; HOOK = { re: /UPDATE acl_req SET st='ok'/, fn: async () => { [s2] = await call(MK, 'POST', `acl/req/${rq2}/rej`, { memo: '겹침' }); } }; [st] = await call(P1, 'POST', `acl/req/${rq2}/ok`); HOOK = null;
  ck(s2 === 200 && st === 409 && !(await can(E1, 'pay', 2, E2)) && sq.prepare(`SELECT st FROM acl_req WHERE id=?`).get(rq2).st === 'rej', '승인 직전에 다른 책임자의 거절이 끝남 → 승인은 409 · 권한 없음', [s2, st]); }
[st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 2, wk: 'u', who: E1.id, scope: 'dept' }); const rq3 = j.req; [st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 3, wk: 'u', who: E1.id, scope: 'dept' }); const rq4 = j.req;
ck(sq.prepare(`SELECT st FROM acl_req WHERE id=?`).get(rq3).st === 'cancel' && (await call(P1, 'POST', `acl/req/${rq3}/ok`))[0] === 409, '같은 대상에 새 요청을 내면 앞 요청은 취소 · 취소된 요청은 승인 안 됨');
[st] = await call(AD2, 'POST', `acl/req/${rq4}/cancel`); const [st6] = await call(AD, 'POST', `acl/req/${rq4}/cancel`); ck(st === 404 && st6 === 200 && (await call(P1, 'POST', `acl/req/${rq4}/ok`))[0] === 409, '요청 취소는 낸 사람(또는 메이커)만', [st, st6]);
/* 승인 전에 대상이 조회 전용이 됨 → 반영하지 않음 */
[st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 2, wk: 'u', who: C1.id, scope: 'dept' }); const rq5 = j.req; sq.prepare(`UPDATE users SET role='V' WHERE id=?`).run(C1.id); [st] = await call(P1, 'POST', `acl/req/${rq5}/ok`);
ck(st === 409 && sq.prepare(`SELECT COUNT(*) n FROM acl WHERE who=?`).get(C1.id).n === 0, '승인할 때 대상이 더는 받을 수 없으면 반영하지 않고 취소', st); sq.prepare(`UPDATE users SET role='E' WHERE id=?`).run(C1.id);
/* 마지막 책임자 보호 */
[, j] = await call(AD, 'GET', 'acl'); const own = j.rows.filter(r => r.sys === 'pay' && r.lvl === 4); const o1 = own.find(r => r.who === P1.id), o2 = own.find(r => r.who === AD2.id);
[st] = await call(AD, 'POST', `acl/${o2.id}/del`); const [st7] = await call(AD, 'POST', `acl/${o1.id}/del`); ck(st === 200 && st7 === 409 && await can(P1, 'pay', 4), '급여 담당 책임자 빼기: 한 명 남을 때까지는 되고 마지막 한 명은 409', [st, st7]);
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 3, wk: 'u', who: P1.id, scope: 'all' }); ck(st === 409 && await can(P1, 'pay', 4), '마지막 책임자의 단계를 낮추는 것도 막음(메이커라도)', st);
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: P2.id, scope: 'all' }); const [st8] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 3, wk: 'u', who: P1.id, scope: 'all' }); ck(st === 200 && st8 === 200 && !(await can(P1, 'pay', 4)) && await can(P2, 'pay', 4), '다른 책임자를 지정한 뒤에는 낮출 수 있음', [st, st8]);
sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(P2.id); ck(!(await can(P2, 'pay', 1, P2)), '삭제된 사람의 권한 줄은 효력 없음'); sq.prepare(`UPDATE users SET del=0 WHERE id=?`).run(P2.id);

/* 4. 메이커 */
[st] = await call(AD, 'POST', `admin/users/${AD.id}/maker`, { on: true }); ck(st === 404 && !row(AD).mk, '메이커가 아닌 관리자는 메이커를 지정할 수 없음', st);
[st] = await call(MK, 'POST', `admin/users/${E1.id}/maker`, { on: true }); ck(st === 400 && !row(E1).mk, '관리자가 아닌 계정은 메이커가 될 수 없음', st);
[st] = await call(MK, 'POST', `admin/users/${MK.id}/maker`, { on: false }); ck(st === 400 && row(MK).mk === 1, '마지막 메이커는 풀 수 없음', st);
[st] = await call(MK, 'POST', `admin/users/${AD2.id}/maker`, { on: true }); j = await me(AD2); ck(st === 200 && j.mk === 1 && j.acl.pay.lvl === 4, '메이커가 다른 관리자를 메이커로 지정');
[st] = await call(AD, 'POST', `admin/users/${AD2.id}`, { role: 'E' }); const [st9] = await call(AD, 'POST', `admin/users/${AD2.id}/del`); ck(st === 400 && st9 === 400 && row(AD2).role === 'A' && !row(AD2).del, '메이커 계정은 역할을 낮추거나 삭제할 수 없음', [st, st9]);
[st] = await call(AD2, 'POST', `admin/users/${AD2.id}/maker`, { on: false }); ck(st === 200 && !row(AD2).mk && (await me(AD2)).acl.pay.lvl === 1, '메이커 지정을 풀면 권한도 바로 사라짐');
[st, j] = await call(AD, 'GET', 'sync?ev=0&cv='); const um = (j.users || []).find(x => x.id === MK.id), [, je] = await call(E1, 'GET', 'sync?ev=0&cv='), ue = (je.users || []).find(x => x.id === MK.id);
ck(um && um.mk === 1 && ue && ue.mk === undefined, '사용자 목록의 메이커 표시는 관리자에게만', [um && um.mk, ue && ue.mk]);
ck(aud('acl_maker') === 2 && aud('acl_req') >= 5 && aud('acl_req_rej') >= 2 && aud('acl_req_cancel') === 1, '감사 기록: 메이커 지정 · 요청 · 거절 · 취소', [aud('acl_maker'), aud('acl_req'), aud('acl_req_rej'), aud('acl_req_cancel')]);
/* 3.46.0: 전사원 기본 권한(wk=a) + 본부 · 부서 · 개인 추가 — 실제 권한은 해당 줄 가운데 가장 넓은 것 */
{ let [st, j] = await call(AD, 'POST', 'acl', { sys: 'mkt', lvl: 2, wk: 'a', who: 'x', scope: 'all' });
  ck(st === 200 && await can(E1, 'mkt', 2, C1) && await can(C1, 'mkt', 2, E1) && !(await can(V1, 'mkt', 2, E1)) && sq.prepare(`SELECT who FROM acl WHERE sys='mkt' AND wk='a'`).get().who === '*', '전사원 기본 권한: 모든 직원(조회 전용 제외)에게 한 번에 적용, 대상은 「*」로 저장', [st, j]);
  [st, j] = await call(AD, 'POST', 'acl', { sys: 'mkt', lvl: 3, wk: 'a', scope: 'all' }); ck(st === 400 && /본인/.test(j.err), '전사원 기본 권한은 조회(2단계)까지 — 편집 · 관리는 본부 · 부서 · 개인별로', [st, j.err]);
  [st, j] = await call(AD, 'POST', 'acl', { sys: 'pay', lvl: 1, wk: 'a', scope: 'self' }); ck(st === 400, '급여 권한은 전사원에게도 줄 수 없음(사람에게만)', [st, j.err]);
  [st] = await call(AD, 'POST', 'acl', { sys: 'mkt', lvl: 3, wk: 'h', who: '운항본부', scope: 'hq' });
  ck(st === 200 && await can(C1, 'mkt', 3, C1) && !(await can(E1, 'mkt', 3, E1)) && await can(E1, 'mkt', 2, C1) && (await me(C1)).acl.mkt.lvl === 3 && (await me(E1)).acl.mkt.lvl === 2, '본부별 추가: 운항본부만 편집(3), 다른 본부는 전사원 기본(조회 2) 그대로', [st]);
  [st] = await call(AD, 'POST', 'acl', { sys: 'mkt', lvl: 2, wk: 'a', scope: 'hq' }); ck(st === 200 && sq.prepare(`SELECT COUNT(*) n FROM acl WHERE sys='mkt' AND wk='a'`).get().n === 1 && !(await can(E1, 'mkt', 2, C1)) && await can(E1, 'mkt', 2, E2), '전사원 줄은 하나 — 다시 지정하면 바뀜(범위 전사 → 본부)');
  [st, j] = await call(AD, 'GET', 'acl'); const ra = j.rows.find(r => r.sys === 'mkt' && r.wk === 'a'); [st] = await call(AD, 'POST', `acl/${ra.id}/del`);
  ck(st === 200 && !(await can(E1, 'mkt', 2, E2)) && await can(C1, 'mkt', 3, C1), '전사원 기본 권한 해제 → 본부별로 준 권한만 남음', [st]); }
console.log(`\n== gapi_acl: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
