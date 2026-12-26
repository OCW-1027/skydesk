// 3.157.0 직원 서명 문서 · 거래처 · 동시 서명 · 업체 서류 · 만료 알림. 가상 직원 · 가상 회사만
import { SIGP } from './sig_png.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_hs_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let NQ = 0, FAIL = null; const inj = sql => { if (FAIL && FAIL.test(sql)) { const f = FAIL; FAIL = null; throw new Error('inject ' + f); } };
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { NQ++; inj(this.sql); const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { NQ++; return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run(inB) { if (!inB) NQ++; inj(this.sql); const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
// 두 요청 모두 조회를 마친 뒤 batch를 순서대로 실행
async function together(pattern, a, b = a) {
  const orig = GDB.batch;
  let release, timer, n = 0;
  const gate = new Promise(resolve => { release = resolve; timer = setTimeout(resolve, 3000); });
  GDB.batch = async list => {
    if (list.some(st => pattern.test(st.sql))) { if (++n === 2) release(); await gate; }
    return orig.call(GDB, list);
  };
  try { const pair = await Promise.all([a(), b()]); if (n < 2) throw Error('batch 경계 미도달'); return pair; }
  finally { GDB.batch = orig; clearTimeout(timer); }
}
const GDB = { prepare: s => new St(s), batch(list) { NQ++; const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run(1)); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
setInterval(() => { }, 1000);   // AbortSignal.timeout의 타이머는 프로세스를 붙잡지 않음 — 시간 초과 시험 동안 살려 둠
const IDP = makeIdp(); globalThis.fetch = IDP.wrap(globalThis.fetch);
const ENV0 = { GDB, SSO_ISSUER: IDP.iss, SSO_CLIENT_ID: IDP.cid, SSO_CLIENT_SECRET: IDP.secret, SSO_DOMAINS: 'corp.test, sub.corp.test', SD_COMPANY: 'vela-test' }; let env = Object.assign({}, ENV0);
const O = 'https://g.test';
let bn = 1; const B = ip => ({ jar: new Map(), ip: ip || '10.1.0.' + (bn++ % 250) });   // 브라우저 하나 = 쿠키 통 하나
async function raw(S, m, p, body, hdr) {
  const ck = S ? [...S.jar].map(([k, v]) => k + '=' + v).join('; ') : '';
  const h = Object.assign({ 'CF-Connecting-IP': S ? S.ip : '10.9.9.9' }, ck ? { Cookie: ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  if (S) for (const c of r.headers.getSetCookie()) { const mm = /^([^=]+)=([^;]*)/.exec(c); if (/Max-Age=0\b/.test(c) || !mm[2]) S.jar.delete(mm[1]); else S.jar.set(mm[1], mm[2]); }
  return r;
}
async function call(S, m, p, body, hdr) { const r = await raw(S, m, p, body, hdr); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j, r]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, meta = k => { const r = sq.prepare(`SELECT v FROM meta WHERE k=?`).get(k); return r ? JSON.parse(r.v) : null; }, cnt = pre => n1(`SELECT COUNT(*) n FROM meta WHERE k >= ? AND k < ?`, pre, pre.slice(0, -1) + ';'), writes = () => n1(`SELECT total_changes() n`);
const lastAud = () => sq.prepare(`SELECT act, tgt, uid FROM audit ORDER BY id DESC LIMIT 1`).get() || {}, audN = act => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, act), sessN = uid => n1(`SELECT COUNT(*) n FROM sessions WHERE uid=?`, uid);
const reset = () => { T.SSO_MEM.d = null; T.SSO_MEM.k = null; T.SSO_MEM.kt = 0; T.SSO_MEM.dp = null; T.SSO_MEM.kp = null; };
// 관리자 · 직원
const MK = B('10.0.0.1'); await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, email, chg = true, dept = '경영지원팀', role = 'E') { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role, email }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = B(); U.lid = lid; U.tmp = r.tmp; U.pw = 'New-pass-' + lid + '-9'; if (chg) { await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: U.pw }); if (s2 !== 200) throw new Error('pw ' + lid); } U.id = r.id; U.email = email; return U; }
const allow = (ids, on = 1) => call(MK, 'POST', 'admin/sso/allow', { uids: ids, on });
// 왕복 도우미
async function start(S, to) { const r = await raw(S, 'GET', 'sso/start' + (to === undefined ? '' : '?to=' + encodeURIComponent(to))); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function cb(S, q) { const r = await raw(S, 'GET', 'sso/cb?' + new URLSearchParams(q).toString()); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function login(S, claims, opt, to) { const s = await start(S, to); if (!/^https:\/\/idp\.test\//.test(s.loc)) return { st: s.st, loc: s.loc, started: 0 }; const a = IDP.authorize(s.loc, claims, opt), q0 = NQ; const r = await cb(S, a); r.dq = NQ - q0; r.a = a; r.s = s; return r; }
const days = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), TD = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const notes = (U, re) => sq.prepare(`SELECT card FROM msgs WHERE ch=? ORDER BY rowid`).all('a:' + U.id).map(r => JSON.parse(r.card || '{}')).filter(c => c.ttl && re.test(c.ttl));
const mk = (lid, nm, dept, role) => mkUser(lid, nm, lid + '@corp.test', true, dept, role), acl = (U, sys, lvl, scope = 'all') => sq.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES(?,?,?,'u',?,?,'','x','x',1,1)`).run('ac' + U.id + sys, sys, lvl, U.id, scope);
const HR = await mk('hr1', '인사 담당', '경영지원팀'), HP = await mk('hr2', '인사 급여', '경영지원팀'), HD = await mk('hr3', '부서 인사', '운항팀'), A = await mk('a1', '가온', '운항팀'), B1 = await mk('b1', '나래', '객실팀'), LG = await mk('lg', '법무 담당', '경영지원팀'), AD = await mk('ad', '관리자', '경영지원팀', 'A'), Z = await mk('z1', '다솜', '객실팀');
acl(HR, 'hr', 3); acl(HP, 'hr', 3); acl(HP, 'pay', 2); acl(HD, 'hr', 3, 'dept'); acl(LG, 'ctr', 4);
for (const [U, d] of [[A, '운항팀'], [B1, '객실팀'], [Z, '객실팀'], [HD, '운항팀']]) sq.prepare(`UPDATE users SET dept=? WHERE id=?`).run(d, U.id);
sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, job, st) VALUES(?,?,?,?,?,'on') ON CONFLICT(uid) DO UPDATE SET eno=excluded.eno, join_d=excluded.join_d, etype=excluded.etype, job=excluded.job`).run(A.id, 'V001', '2027-01-04', 'reg', 'fc');
sq.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?,'2026-01',?,'x',1)`).run(A.id, JSON.stringify({ base: 3000000, allow: [{ k: 'a', nm: '직책수당', amt: 200000 }] }));
await call(MK, 'POST', 'cert/co', { co_nm: '(시험) 벨라에어', co_ceo: '대표', co_addr: '가상시', co_tel: '' });
let s, j;
/* ── 서식 ── */
[s, j] = await call(HR, 'GET', 'hs/tpl'); ck(s === 200 && j.rows.length === 5 && j.can === 1 && j.rows[0].vars.includes('이름'), 'H01 기본 직원 서식 5개', j.rows && j.rows.length);
ck((await call(A, 'GET', 'hs/tpl'))[0] === 404 && (await call(LG, 'GET', 'hs/tpl'))[0] === 404 && (await call(A, 'GET', 'hs/tpl?cls=out'))[1].rows.length === 4, 'H02 직원 서식은 인사 3부터 · 외부 서식은 직원 누구나');
ck(T.HS_DEF.every(x => !/[<>]/.test(x[7].join('')) && T.hsVars(JSON.stringify(x[7])).length > 0), 'H03 기본 서식의 채울 항목');
[s, j] = await call(HD, 'POST', 'hs/tpl', { cls: 'emp', nm: '시험', body: { b: [{ t: 'p', x: ['{이름}'] }] } }); ck(s === 404, 'H04 부서 범위 인사 담당은 서식을 수정하지 못함');
[s, j] = await call(HR, 'POST', 'hs/tpl', { cls: 'emp', ty: 'etc', nm: '장비 수령 확인서', body: { b: [{ t: 'p', x: ['{이름}은 {장비}를 받았습니다.'] }] } }); const T1 = j.id; ck(s === 200, 'H05 서식 등록', j);
ck((await call(HR, 'POST', 'hs/tpl', { id: T1, nm: 'x', rev: 9, body: { b: [{ t: 'p', x: ['a'] }] } }))[0] === 409, 'H06 다른 사람이 먼저 수정한 서식 → 409');
/* ── 직인 ── */
ck((await call(HD, 'POST', 'hs/seal', { img: SIGP }))[0] === 404 && (await call(HR, 'POST', 'hs/seal', { img: 'AAAA' }))[0] === 400, 'H07 직인: 전사 인사만 · 그림 검사');
/* ── 보내기 ── */
const W = (id, v) => ({ uid: id, v });
[s, j] = await call(HP, 'POST', 'hs/fill', { tpl: 'd_emp', uids: [A.id, B1.id, HP.id] }); const FA = j.rows.find(r => r.uid === A.id);
ck(s === 200 && j.rows.length === 2 && j.no === 1 && FA.v['입사일'] === '2027년 1월 4일' && FA.v['기본급'] === '3,000,000원' && FA.v['계약 종료일'] === '기간의 정함이 없는 날' && FA.v['업무'] === '운항승무' && FA.v['회사명'] === '(시험) 벨라에어' && j.seal === 0, 'H08 인사 · 급여 값 채움, 본인은 대상에서 빠짐', FA && FA.v);
ck((await call(HR, 'POST', 'hs/fill', { tpl: 'd_emp', uids: [A.id] }))[1].rows.length === 0, 'H09 급여 조회 권한이 없으면 임금 서식을 사용할 수 없음');
const full = (vars, x) => Object.fromEntries(vars.map(k => [k, x[k] || '값 ' + k])); const EV = j.vars, VA = full(EV, Object.assign({}, FA.v, { '이름': '다른 이름', '근로 시간': '"09:00" ~ 18:00 \\ {휴게}' }));
[s, j] = await call(HP, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(A.id, VA)] }); ck(s === 409 && /직인/.test(j.err), 'H10 직인이 없으면 보내지 않음', j);
ck((await call(HR, 'POST', 'hs/seal', { img: SIGP }))[0] === 200, 'H11 직인 등록');
[s, j] = await call(HP, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(A.id, Object.assign({}, VA, { '근무지': '' }))] }); ck(s === 400 && /근무지/.test(j.err), 'H12 빈 값이 있으면 거절', j);
ck((await call(HR, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(A.id, VA)] }))[0] === 403 && (await call(HP, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(HP.id, VA)] }))[0] === 403 && (await call(HD, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_nda', rev: 1, rows: [W(B1.id, full(['회사명', '부서', '직급', '이름', '입사일', '작성일'], {}))] }))[0] === 403, 'H13 임금 권한 없음 · 본인에게 · 범위 밖 직원 → 403');
[s, j] = await call(HP, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(A.id, VA), W(B1.id, VA)] }); ck(s === 200 && j.n === 2 && j.ext === 0, 'H14 두 명에게 보냄', j); const [DA, DB1] = j.ids;
[s, j] = await call(HP, 'POST', 'hs/send', { bt: 'batch0000001', tpl: 'd_emp', rev: 1, rows: [W(A.id, VA), W(B1.id, VA)] }); ck(s === 200 && j.n === 0 && j.skip === 2 && n1(`SELECT COUNT(*) n FROM hs_docs`) === 2, 'H15 같은 묶음을 다시 보내도 한 번만', j);
{ const R2 = await Promise.all([1, 2].map(() => call(HP, 'POST', 'hs/send', { bt: 'batch0000002', tpl: T1, rev: 1, rows: [W(Z.id, { '이름': 'x', '장비': '태블릿' })] }))); ck(n1(`SELECT COUNT(*) n FROM hs_docs WHERE bt='batch0000002'`) === 1 && R2.every(r => r[0] === 200 || r[0] === 409), 'H16 동시에 두 번 눌러도 한 건', R2.map(r => r[1])); }
{ FAIL = /^INSERT INTO hs_docs/; const [s1] = await call(HP, 'POST', 'hs/send', { bt: 'batch0000003', tpl: T1, rev: 1, rows: [W(Z.id, { '이름': 'x', '장비': 'y' })] }), n0 = n1(`SELECT COUNT(*) n FROM ctr_docs`); FAIL = null; const sq0 = n1(`SELECT n FROM gw_seq WHERE k LIKE 'ctr|%'`); ck(s1 >= 400 && n0 === 3 && sq0 === 3, 'H17 저장이 끊기면 아무것도 남지 않음(번호도)', [s1, n0, sq0]); }
/* ── 보는 권한 ── */
[s, j] = await call(A, 'GET', 'ctr/docs/' + DA); const body = JSON.stringify(j.doc && j.doc.body);
ck(s === 200 && j.can.act === 'sign' && j.can.auth === 'pw' && j.x.hs === 1 && !j.log && body.includes('3,000,000원') && body.includes('가온') && !body.includes('다른 이름') && body.includes('{휴게}') && j.steps[0].sig.how === 'seal' && j.steps[0].sig.img === SIGP && j.steps[0].sig.nm === '(시험) 벨라에어', 'H18 본인이 열어 봄: 채운 값 · 이름은 인사 자료 · 직인', j.steps);
{ const o = []; for (const U of [B1, HR, HD, LG, AD, Z]) o.push((await call(U, 'GET', 'ctr/docs/' + DA))[0]); ck(o.every(x => x === 404), 'H19 다른 직원 · 급여 권한 없는 인사 · 계약 관리자 · 관리자는 임금 문서를 볼 수 없음', o); }
ck((await call(HP, 'GET', 'ctr/docs/' + DA))[0] === 200 && (await call(MK, 'GET', 'ctr/docs/' + DA))[0] === 200, 'H20 인사 + 급여 조회 · 메이커는 봄');
ck(!(await call(LG, 'GET', 'ctr/list?box=all'))[1].rows.length && !(await call(HP, 'GET', 'ctr/list?box=mine'))[1].rows.length && (await call(A, 'GET', 'ctr/list?box=todo'))[1].rows.length === 1, 'H21 계약 대장 · 내 계약에는 섞이지 않고, 본인의 처리할 계약에는 나옴');
ck((await call(HR, 'GET', 'hs/list'))[1].rows.length === 1 && (await call(HP, 'GET', 'hs/list'))[1].rows.length === 3 && (await call(HD, 'GET', 'hs/list'))[1].rows.length === 0 && (await call(A, 'GET', 'hs/list'))[0] === 404, 'H22 현황은 권한 범위만');
ck(notes(A, /서명 요청.*근로계약서/).length === 1 && !JSON.stringify(notes(A, /./)).includes('3,000,000'), 'H23 알림에는 임금이 없음');
{ sq.prepare(`UPDATE acl SET lvl=1 WHERE id=?`).run('ac' + HP.id + 'pay'); ck((await call(HP, 'GET', 'ctr/docs/' + DA))[0] === 404 && (await call(HP, 'POST', `ctr/docs/${DA}/void`, { memo: '무효 처리' }))[0] === 404, 'H24 보낸 사람이라도 급여 권한이 없어지면 볼 수 없음'); sq.prepare(`UPDATE acl SET lvl=2 WHERE id=?`).run('ac' + HP.id + 'pay'); }
{ const o = []; for (const [p, b] of [['', { ttl: 'x' }], ['/send', { rev: 1 }], ['/redo', {}], ['/del', {}], ['/files', { files: ['x'] }]]) o.push((await call(HP, 'POST', 'ctr/docs/' + DA + p, b))[0]); ck(o.every(x => x === 404), 'H25 보낸 직원 문서는 수정 · 다시 쓰기 · 삭제 · 첨부 불가', o); }
ck((await call(A, 'POST', 'ctr/docs', { ttl: 'x', party: 'y', kind: 'hs:emp', steps: [{ kind: 'sign', uid: B1.id }] }))[0] === 400, 'H26 일반 계약을 직원 문서로 꾸밀 수 없음');
/* ── 서명 ── */
const hashOf = id => sq.prepare(`SELECT hash FROM ctr_docs WHERE id=?`).get(id).hash, stOf = id => sq.prepare(`SELECT st, cur FROM ctr_docs WHERE id=?`).get(id), sign = (U, id, o) => call(U, 'POST', `ctr/docs/${id}/act`, Object.assign({ act: 'ok', hash: hashOf(id), pw: U.pw, img: SIGP, m: 'draw' }, o || {}));
ck((await sign(HP, DA))[0] === 409 && (await sign(A, DA, { pw: 'wrong' }))[0] === 403, 'H27 담당자가 대신 서명 불가 · 비밀번호 확인');
[s, j] = await sign(A, DA); ck(s === 200 && j.st === 'done' && stOf(DA).st === 'done', 'H28 본인 서명 → 완료', j);
[s, j] = await call(HP, 'GET', `ctr/docs/${DA}/verify`); ck(j.same === 1, 'H29 지문 대조 일치', j);
ck((await call(A, 'GET', 'hs/mine'))[1].rows.length === 1 && notes(HP, /계약 완료/).length === 1, 'H30 내 문서 보관 · 담당자 알림');
await call(HR, 'POST', 'hs/seal', { del: 1 }); ck((await call(A, 'GET', 'ctr/docs/' + DA))[1].steps[0].sig.img === SIGP, 'H31 직인을 지워도 이미 보낸 문서의 직인은 그대로');
[s, j] = await call(B1, 'POST', `ctr/docs/${DB1}/act`, { act: 'rej', hash: hashOf(DB1), memo: '근무지가 다릅니다' }); ck(s === 200 && stOf(DB1).st === 'rej' && (await call(HP, 'GET', 'hs/list?st=rej'))[1].rows[0].memo === '근무지가 다릅니다', 'H32 거절과 사유');
/* ── 비밀번호 없는 직원: 회사 계정으로 다시 로그인 ── */
{ await call(MK, 'POST', 'admin/sso/allow', { uids: [Z.id], on: 1 }); const S = B(), L1 = await login(S, { sub: 'sub-z', email: Z.email, email_verified: true, name: 'z' }); sq.prepare(`UPDATE users SET pw_hash='' WHERE id=?`).run(Z.id);
  const id = sq.prepare(`SELECT doc FROM hs_docs WHERE uid=?`).get(Z.id).doc; [s, j] = await call(S, 'GET', 'ctr/docs/' + id); ck(j.can && j.can.auth === 'sso' && j.can.fresh === 0, 'S01 비밀번호가 없는 직원', [L1.loc, j.can]);
  [s, j] = await sign(S, id); ck(s === 409 && j.re === 1 && stOf(id).st === 'run', 'S02 처음 로그인한 세션으로는 서명 불가', j);
  const re = async (S, claims) => { const r = await raw(S, 'GET', 'sso/start?re=1'), loc = r.headers.get('Location'), a = IDP.authorize(loc, claims); await cb(S, a); return new URL(loc); };
  const cz = { sub: 'sub-z', email: Z.email, email_verified: true, name: 'z' };
  await re(S, Object.assign({ auth_time: Math.floor(Date.now() / 1000) - 3600 }, cz)); ck((await call(S, 'GET', 'ctr/docs/' + id))[1].can.fresh === 0, 'S03 IdP가 오래된 인증 시각을 주면 인정하지 않음');
  const u = await re(S, cz); ck(u.searchParams.get('prompt') === 'login' && (await call(S, 'GET', 'ctr/docs/' + id))[1].can.fresh === 1, 'S04 다시 로그인(prompt=login) 뒤에는 서명 가능');
  const S9 = B(); await login(S9, cz); ck((await sign(S9, id))[0] === 409, 'S05 다른 세션에는 적용되지 않음');
  sq.prepare(`UPDATE meta SET v=json_set(v, '$.exp', ?) WHERE k LIKE 'ssox:f:%'`).run(Date.now() - 1); ck((await sign(S, id))[0] === 409, 'S06 10분이 지나면 다시 확인');
  await re(S, cz); [s, j] = await sign(S, id); ck(s === 200 && JSON.parse(sq.prepare(`SELECT sig FROM ctr_steps WHERE doc=? AND kind='sign'`).get(id).sig).how === 'sso', 'S07 서명 · 확인 방법 기록', j); }
/* ── 로그인 ID가 없는 직원 = 외부 링크 ── */
{ const id0 = 'uraon'; sq.prepare(`INSERT INTO users(id, lid, nm, dept, email, role, bot, demo, del, ct, u) VALUES('uraon',NULL,'라온','경영지원팀','raon@example.com','E',0,0,0,1,1)`).run();
  const v = full(T.hsVars(sq.prepare(`SELECT body FROM hs_tpl WHERE id='d_nda'`).get().body), {}); [s, j] = await call(HR, 'POST', 'hs/send', { bt: 'batch0000009', tpl: 'd_nda', rev: 1, rows: [W(id0, v)] }); const id = j.ids && j.ids[0]; ck(s === 200 && j.ext === 1, 'E01 로그인 ID가 없는 직원은 외부 링크로', j);
  [s, j] = await call(HR, 'POST', `ctr/docs/${id}/ext`, { act: 'link', days: 7 }); const k = j.path && j.path.split('#')[1]; ck(s === 200 && !!k, 'E02 인사 담당이 링크 발급', j);
  [s, j] = await call(null, 'POST', 'xs/open', { k, code: j.code }); ck(s === 200 && j.hs === 1 && j.doc.kind === '' && JSON.stringify(j.doc.body).includes('라온'), 'E03 링크로 열람', j.err); const vk = j.vk;
  [s, j] = await call(null, 'POST', 'xs/sign', { k, vk, agree: 1, hash: hashOf(id), img: SIGP, m: 'name' }); ck(s === 200 && j.st === 'done', 'E04 서명 → 완료', j);
  await call(HR, 'POST', 'hs/remind', { ids: [id] }); }
/* ── 체크리스트 · 다시 알림 ── */
{ [s, j] = await call(HR, 'GET', 'hr/chk?uid=' + A.id); ck(j.tpl.auto.join['근로계약서 작성'] === 'ctr' && j.done.join['근로계약서 작성'] && j.done.join['근로계약서 작성'].auto === 1 && !j.done.join['보안 · 개인정보 서약서'], 'C01 근로계약서가 끝나면 체크리스트 자동 완료', j.done);
  const v = {}; for (const t of ['d_nda', 'd_pi']) { v[t] = full(T.hsVars(sq.prepare(`SELECT body FROM hs_tpl WHERE id=?`).get(t).body), {}); const r = await call(HR, 'POST', 'hs/send', { bt: 'batch000001' + t.replace('_', ''), tpl: t, rev: 1, rows: [W(A.id, v[t])] }); v[t] = r[1].ids[0]; }
  const n0 = notes(A, /다시 알림/).length; [s, j] = await call(HR, 'POST', 'hs/remind', { ids: [v.d_nda, v.d_pi, DA] }); ck(j.n === 2 && notes(A, /다시 알림/).length === n0 + 2, 'C02 서명하지 않은 것만 다시 알림', j); [s, j] = await call(HR, 'POST', 'hs/remind', { ids: [v.d_nda] }); ck(j.n === 0 && j.soon === 1, 'C03 12시간 안에는 한 번', j);
  sq.prepare("DELETE FROM ctr_log WHERE doc=? AND act='remind'").run(v.d_nda);
  const remind = () => call(HR, 'POST', 'hs/remind', { ids: [v.d_nda] });
  await together(/'remind'/, remind);
  const count = sq.prepare("SELECT count(*) n FROM ctr_log WHERE doc=? AND act='remind'").get(v.d_nda).n;
  ck(count === 1, 'Z07 동시에 다시 알림 한 번', count);
  await sign(A, v.d_nda); ck(!(await call(HR, 'GET', 'hr/chk?uid=' + A.id))[1].done.join['보안 · 개인정보 서약서'], 'C04 서약서와 동의서가 모두 끝나야'); await sign(A, v.d_pi); ck(!!(await call(HR, 'GET', 'hr/chk?uid=' + A.id))[1].done.join['보안 · 개인정보 서약서'], 'C05 둘 다 끝나면 자동 완료'); }
/* ── 많은 인원 · 호출 수 ── */
{ const st0 = sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, bot, demo, del, ct, u) VALUES(?,?,?,?,'E',0,0,0,1,1)`); const ids = []; for (let i = 0; i < 300; i++) { st0.run('uq' + i, 'q' + i, '직원' + i, '객실팀'); ids.push('uq' + i); } let q0 = NQ; [s, j] = await call(HR, 'POST', 'hs/fill', { tpl: 'd_pi', uids: ids }); ck(j.rows.length === 300 && NQ - q0 < 20, 'N01 300명 채우기 · DB 호출', NQ - q0); q0 = NQ;
  const v = full(j.vars, {}); [s, j] = await call(HR, 'POST', 'hs/send', { bt: 'batch0000077', tpl: 'd_pi', rev: 1, rows: ids.slice(0, 20).map(i => W(i, v)) }); ck(j.n === 20 && NQ - q0 < 30, 'N02 20명 보내기 · DB 호출', [j, NQ - q0]); const nos = sq.prepare(`SELECT dno FROM ctr_docs WHERE dno<>'' ORDER BY dno`).all().map(r => r.dno); ck(new Set(nos).size === nos.length, 'N03 계약 번호 중복 없음'); ck((await call(HR, 'POST', 'hs/send', { bt: 'batch0000078', tpl: 'd_pi', rev: 1, rows: ids.slice(0, 21).map(i => W(i, v)) }))[0] === 400, 'N04 1회 20명까지');
  const submit = () => call(HR, 'POST', 'hs/send', { bt: 'batch0000788', tpl: 'd_pi', rev: 1, rows: ids.slice(20, 40).map(i => W(i, v)) });
  const pair = await together(/INSERT INTO hs_docs/, submit);
  const retry = await submit();
  ck(pair.map(r => r[0]).sort().join() === '200,409' && retry[1].n === 0 && n1("SELECT COUNT(DISTINCT d.dno) n FROM hs_docs h JOIN ctr_docs d ON d.id=h.doc WHERE h.bt='batch0000788'") === 20, 'Z08 같은 20명 동시 발송 후 재시도', [pair.map(r => r[0]), retry[1].n]);
  q0 = NQ; await call(HR, 'GET', 'hs/list'); await call(HR, 'GET', 'hs/people'); ck(NQ - q0 < 24, 'N05 현황 · 직원 목록 호출 수', NQ - q0); }
/* ── 거래처 · 동시 서명 · 업체 서류 ── */
[s, j] = await call(A, 'POST', 'ctr/co', { nm: '(주)한빛에어서비스', biz: '000-00-00000', mgr: '다나카', email: 'x@example.com' }); const CO = j.id; ck(s === 200, 'P01 거래처 등록', j);
ck((await call(B1, 'POST', 'ctr/co', { nm: '(주)한빛에어서비스' }))[0] === 409 && (await call(B1, 'POST', 'ctr/co', { id: CO, nm: '바꿈' }))[0] === 403 && (await call(LG, 'POST', 'ctr/co', { id: CO, nm: '(주)한빛에어서비스', biz: '000-00-00000' }))[0] === 200, 'P02 중복 · 다른 직원 수정 거절 · 계약 관리자 수정');
const EX = (nm, org) => ({ kind: 'ext', nm, org }), CB = o => Object.assign({ ttl: '지상 조업 계약', kind: '용역', party: '(주)한빛에어서비스', co: CO, par: 1, sd: '2027-01-01', ed: '2027-12-31', notice: 30, body: { b: [{ t: 'p', x: ['본문'] }] }, steps: [{ kind: 'rev', uid: LG.id }, { kind: 'sign', uid: B1.id }, EX('다나카 유키', '한빛'), EX('사토 하나', '보증사'), { kind: 'view', uid: AD.id }], up: [{ nm: '사업자등록증', req: 1 }, { nm: '통장 사본', req: 0 }] }, o || {});
ck((await call(A, 'POST', 'ctr/docs', CB({ co: 'ptnone' })))[0] === 400 && (await call(A, 'POST', 'ctr/docs', CB({ steps: [{ kind: 'sign', uid: B1.id }] })))[0] === 400 && (await call(A, 'POST', 'ctr/docs', CB({ up: [{ nm: 'a' }, { nm: 'a' }] })))[0] === 400, 'P03 없는 거래처 · 외부 서명자 없이 서류 받기 · 같은 서류 이름 → 400');
[s, j] = await call(A, 'POST', 'ctr/docs', CB()); const D1 = j.id; await call(A, 'POST', `ctr/docs/${D1}/send`, { rev: 1 }); ck(stOf(D1).cur === 1 && (await call(B1, 'GET', 'ctr/list?box=todo'))[1].rows.every(r => r.id !== D1), 'P04 검토가 끝나기 전에는 동시 서명도 시작되지 않음');
[s, j] = await call(B1, 'POST', `ctr/docs/${D1}/act`, { act: 'ok', hash: hashOf(D1), pw: B1.pw, img: SIGP }); ck(s === 409, 'P05 차례 전 서명 거절', j);
await call(LG, 'POST', `ctr/docs/${D1}/act`, { act: 'ok', hash: hashOf(D1) }); [s, j] = await call(A, 'GET', 'ctr/docs/' + D1); ck(JSON.stringify(j.x.live) === '[2,3,4]' && j.x.conm === '(주)한빛에어서비스' && j.can.ext === 1 && notes(B1, /계약 서명 요청/).length === 1 && notes(A, /외부 서명 차례/).length === 1, 'P06 검토 뒤 세 명이 동시에 차례', j.x);
ck((await call(A, 'POST', `ctr/docs/${D1}/ext`, { act: 'link' }))[0] === 409, 'P07 외부 서명자가 둘이면 누구에게 줄지 지정');
const lk = async (id, no) => { const [, a] = await call(A, 'POST', `ctr/docs/${id}/ext`, { act: 'link', no }); const k = a.path.split('#')[1], [, o] = await call(null, 'POST', 'xs/open', { k, code: a.code }); return { k, vk: o.vk, o }; }; const x4 = await lk(D1, 4), x3 = await lk(D1, 3);
ck(x4.o.up.length === 2 && x4.o.up[0].req === 1, 'P08 뒤 순서의 외부 서명자도 먼저 열람', x4.o.up);
const xs = (x, act, o) => call(null, 'POST', 'xs/' + act, Object.assign({ k: x.k, vk: x.vk, hash: hashOf(D1), agree: 1, img: SIGP, m: 'draw' }, o || {}));
[s, j] = await xs(x4, 'sign'); ck(s === 400 && j.c === 'upR', 'P09 필수 서류가 없으면 서명 불가', j);
const PDF = n => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(n)]), b6 = b => b.toString('base64');
{ const o = []; for (const y of [{ item: '없는 것', nm: 'a.pdf', size: 109, b64: b6(PDF(100)) }, { item: '사업자등록증', nm: 'a.exe', size: 109, b64: b6(PDF(100)) }, { item: '사업자등록증', nm: 'a.png', size: 109, b64: b6(PDF(100)) }, { item: '사업자등록증', nm: 'a.pdf', size: 6e6, b64: b6(PDF(100)) }, { item: '사업자등록증', nm: 'a.pdf', size: 200, b64: b6(PDF(100)) }, { item: '사업자등록증', nm: 'a.pdf', size: 109, b64: b6(PDF(100)), vk: 'bad' }]) o.push((await xs(x4, 'up', y))[0]); ck(o.every(x => x >= 400), 'P10 잘못된 항목 · 형식 · 확장자와 다른 내용 · 크기 · 열람 세션', o); }
{ const f = PDF(1500000), z = b6(f), c = 900000; let [a, r] = await xs(x4, 'up', { item: '사업자등록증', nm: '등록증.pdf', size: f.length, b64: z.slice(0, c) }); ck(a === 200 && r.next === 1 && !(await call(A, 'GET', 'ctr/docs/' + D1))[1].x.upF.length, 'P11 나눠 올리는 동안에는 보이지 않음', r); const id = r.id; ck((await xs(x3, 'up', { id, no: 1, item: '사업자등록증', b64: z.slice(c, 2 * c) }))[0] === 409, 'P12 다른 서명자가 이어 올릴 수 없음'); ck((await xs(x4, 'up', { id, no: 2, item: '사업자등록증', b64: z.slice(2 * c) }))[0] >= 400, 'P13 조각 건너뛰기 거절');
  for (let n = 1; n * c < z.length; n++) [a, r] = await xs(x4, 'up', { id, no: n, item: '사업자등록증', b64: z.slice(n * c, (n + 1) * c) }); ck(a === 200 && r.up[0].ok === 1 && r.up[0].files.length === 1, 'P14 마지막 조각 뒤 제출 완료', r);
  const L = (await call(A, 'GET', 'ctr/docs/' + D1))[1].x.upF; ck(L.length === 1 && L[0].k === '사업자등록증', 'P15 담당자에게 보임', L); const fr = await raw(A, 'GET', 'gw/files/' + L[0].id), fb = Buffer.from(await fr.arrayBuffer()); ck(fr.status === 200 && fb.equals(f), 'P16 받은 파일이 원본과 같음'); ck((await raw(B1, 'GET', 'gw/files/' + L[0].id)).status === 404 && (await raw(LG, 'GET', 'gw/files/' + L[0].id)).status === 200, 'P17 업체 서류는 올린 사람 · 계약 관리자만'); 
  const o3 = (await xs(x3, 'up', { item: '통장 사본', nm: 'b.pdf', size: 109, b64: b6(PDF(100)) }))[1]; ck(o3.up[0].ok === 1 && !o3.up[0].files.length, 'P18 다른 업체가 낸 파일은 이름도 보이지 않음', o3.up); ck((await xs(x4, 'updel', { id: o3.up[1].files[0].id }))[0] === 404 && (await xs(x3, 'updel', { id: o3.up[1].files[0].id }))[1].up[1].ok === 0, 'P19 자기가 낸 파일만 뺌'); }
{ const r = await Promise.all([xs(x4, 'sign'), xs(x3, 'sign'), sign(B1, D1)]); ck(r.every(z => z[0] === 200) && stOf(D1).cur === 5 && notes(AD, /계약 열람 요청/).length === 1, 'P20 세 명이 같은 때 서명 → 다음 단계로 한 번만', [r.map(z => z[1]), stOf(D1), notes(AD, /계약/).length]); }
await call(AD, 'POST', `ctr/docs/${D1}/act`, { act: 'ok', hash: hashOf(D1) }); ck(stOf(D1).st === 'done' && (await call(A, 'GET', `ctr/docs/${D1}/verify`))[1].same === 1, 'P21 완료 · 지문 일치');
{ const D = (await call(A, 'POST', 'ctr/docs', CB({ up: [], steps: [{ kind: 'sign', uid: B1.id }, EX('다나카 유키'), EX('사토 하나')] })))[1].id; await call(A, 'POST', `ctr/docs/${D}/send`, { rev: 1 }); const x = await lk(D, 2), y = await lk(D, 3); const h = hashOf(D); const r = await call(null, 'POST', 'xs/rej', { k: y.k, vk: y.vk, hash: h, memo: '조건 불일치' }); ck(r[0] === 200 && stOf(D).st === 'rej' && (await call(null, 'POST', 'xs/sign', { k: x.k, vk: x.vk, hash: h, agree: 1, img: SIGP }))[0] === 409 && (await sign(B1, D))[0] === 409, 'P22 한 명이 거절하면 나머지도 서명할 수 없음'); await call(A, 'POST', `ctr/docs/${D}/redo`, {}); ck(stOf(D).st === 'draft', 'P23 다시 쓰기'); }
{ const D = (await call(A, 'POST', 'ctr/docs', CB({ par: 0, up: [], steps: [EX('다나카 유키'), EX('사토 하나')] })))[1].id; await call(A, 'POST', `ctr/docs/${D}/send`, { rev: 1 }); ck((await call(A, 'POST', `ctr/docs/${D}/ext`, { act: 'link', no: 2 }))[0] === 409 && (await call(A, 'POST', `ctr/docs/${D}/ext`, { act: 'link' }))[0] === 200, 'P24 순서대로 서명하는 계약은 종전 그대로'); }
{ const [, a] = await call(A, 'GET', 'ctr/co'), [, z] = await call(HR, 'GET', 'ctr/co'); ck(a.rows[0].n === 3 && a.rows[0].exp === '2027-12-31' && z.rows[0].n === 0, 'P25 거래처의 계약은 볼 수 있는 사람에게만', [a.rows[0].n, z.rows[0].n]); }
// HS1 가상 자료로 중복·재작성·원자성 확인
{
  const emp = async user => (await call(user, 'GET', 'hs/people'))[1].rows.find(r => r.id === A.id);
  ck(!(await emp(HR)).has.emp && (await emp(HP)).has.emp === 2, 'Z09 직원별 현황의 임금 서식 범위 일치');
  const co = () => call(A, 'POST', 'ctr/co', { nm: '가상 동시등록' });
  const r = await together(/INSERT INTO pt_co/, co);
  ck(r.map(a => a[0]).sort().join() === '200,409' && n1("SELECT COUNT(*) n FROM pt_co WHERE nm='가상 동시등록'") === 1, 'Z01 동시 거래처 한 줄', r.map(a => a[0]));
  const id = (await call(A, 'POST', 'ctr/docs', CB({ steps: [EX('가상 업체')] })))[1].id;
  await call(A, 'POST', 'ctr/docs/' + id + '/send', { rev: 1 });
  const x = await lk(id, 1), file = { item: '사업자등록증', nm: '연습.pdf', size: 109, b64: b6(PDF(100)) };
  const logs = () => sq.prepare("SELECT count(*) n FROM ctr_log WHERE doc=? AND act='x_up'").get(id).n;
  FAIL = /^INSERT INTO gw_blobs/;
  const [bad] = await xs(x, 'up', file); FAIL = null;
  ck(bad >= 400 && logs() === 0, 'Z02 파일 저장 실패 때 이력도 원복', [bad, logs()]);
  const [ok] = await xs(x, 'up', file);
  const [v] = await call(A, 'POST', 'ctr/docs/' + id + '/void', { memo: '다시 작성' });
  const [rr] = await call(A, 'POST', 'ctr/docs/' + id + '/redo', {});
  const files = (await call(A, 'GET', 'ctr/docs/' + id))[1].x.upF;
  ck(ok === 200 && v === 200 && rr === 200 && files.length === 0, 'Z03 재작성하면 이전 판 제출 서류는 별도 보존', [ok, v, rr, files.length]);
  const p = (await call(A, 'POST', 'ctr/docs', CB({ up: [], steps: [{ kind: 'sign', uid: B1.id }, { kind: 'sign', uid: LG.id }] })))[1].id;
  await call(A, 'POST', 'ctr/docs/' + p + '/send', { rev: 1 });
  await sign(LG, p); const [code, end] = await sign(B1, p);
  ck(code === 200 && end.st === 'done' && end.cur === stOf(p).cur, 'Z04 역순 완료 응답과 저장된 단계 일치', [code, end.st, end.cur, stOf(p).cur]);
}
{
  const draft = async opts => {
    const id = (await call(A, 'POST', 'ctr/docs', CB(opts)))[1].id;
    await call(A, 'POST', 'ctr/docs/' + id + '/send', { rev: 1 });
    return id;
  };
  const pair = () => draft({ up: [], steps: [{kind:'sign',uid:B1.id}, {kind:'sign',uid:LG.id}] });
  const p = await pair(), url = 'ctr/docs/' + p;
  await together(/UPDATE ctr_steps SET st=/, () => sign(B1,p), () => call(LG,'POST',url+'/act',{act:'rej',memo:'일정 변경',hash:hashOf(p)}));
  ck(stOf(p).st === 'rej' && n1("SELECT COUNT(*) n FROM ctr_steps WHERE doc=? AND st='rej'", p) === 1, 'Z13 동시 승인·반려의 최종 상태');
  const q = await draft({up: [], steps:[{kind:'sign',uid:B1.id}]});
  const rr = await together(/UPDATE ctr_docs SET st=/, () => sign(B1,q), () => call(A,'POST','ctr/docs/'+q+'/void',{memo:'다시 작성'}));
  ck(rr.filter(z => z[0] === 200).length === 1 && ['void','done'].includes(stOf(q).st), 'Z14 마지막 서명·무효 동시 처리 한 건', rr.map(z => z[0]));
  const u = await draft({up: [], steps:[EX('가상 회사')]});
  const link = () => call(A,'POST','ctr/docs/'+u+'/ext',{act:'link', no:1});
  ck((await together(/UPDATE ctr_steps SET sig=/,link)).map(z => z[0]).sort().join() === '200,409', 'Z15 링크 동시 발급 한 번');
  const nm = '면허 | 허가', v = await draft({up: [{nm, req:1}], steps:[EX('가상 업체')]});
  const x = await lk(v,1);
  const [a,b] = await xs(x,'up',{item:nm,nm:'문서.pdf',size:109,b64:b6(PDF(100))});
  ck(a === 200 && b.up[0].ok === 1 && b.up[0].files.length === 1, 'Z16 구분 기호가 있는 제출 항목명 보존');
  const label = '사업자등록증', z = await draft({steps:[EX('가상 회사')]}), signer = await lk(z, 1);
  const upload = () => xs(signer, 'up', {item:label,nm:'확인.pdf',size:109,b64:b6(PDF(100))});
  for (let i=0; i<9; i++) await upload();
  await together(/INSERT INTO gw_files/, upload);
  const getFiles = async () => (await call(A, 'GET', 'ctr/docs/' + z))[1].x.upF;
  const ten = await getFiles();
  ck(ten.length === 10, 'Z17 동시에 제출해도 업체 서류 열 개까지', ten.length);
  {
    for (let i=0; i<20; i++) {
      await xs(signer,'updel',{id:(await getFiles())[0].id});
      await upload();
    }
    await xs(signer,'updel',{id:(await getFiles())[0].id});
    ck((await upload())[0] === 429 && n1("SELECT COUNT(*) n FROM ctr_log WHERE doc=? AND act='x_up'",z) === 30, 'Z18 링크당 30건 뒤 중단');
  }
}
/* ── 만료 알림 ── */
{ const D = sq.prepare(`SELECT id FROM ctr_docs WHERE st='done' AND kind='용역'`).get().id, tick = async () => { T.G.hrDay = ''; sq.prepare(`DELETE FROM meta WHERE k='obday'`).run(); await call(A, 'GET', 'sync?ev=0'); }, set = (ed, last) => { sq.prepare(`UPDATE ctr_docs SET e_d=?, notice=30 WHERE id=?`).run(ed, D); sq.prepare(`INSERT INTO meta(k, v) VALUES('ctday', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).run(last); }, c = () => notes(A, /만료 예정|연장 예정/).length;
  set(days(TD, 60), days(TD, -1)); let n0 = c(); await tick(); ck(c() === n0 + 1, 'D01 통보 기한 30일 전 알림', [c(), n0]); await tick(); ck(c() === n0 + 1, 'D02 하루 한 번'); set(days(TD, 58), days(TD, -4)); n0 = c(); await tick(); ck(c() === n0 + 1, 'D03 접속이 없던 날의 알림도 다음 접속 때'); set(days(TD, 50), days(TD, -1)); n0 = c(); await tick(); ck(c() === n0, 'D04 해당 날이 아니면 없음');
  sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(A.id); set(days(TD, 30), days(TD, -1)); T.G.hrDay = ''; sq.prepare(`DELETE FROM meta WHERE k='obday'`).run(); await call(LG, 'GET', 'sync?ev=0'); ck(notes(LG, /만료 예정/).length === 1, 'D05 올린 사람이 퇴사했으면 계약 관리자에게'); }
/* ── 내보내기 ── */
{ sq.prepare(`DELETE FROM acl WHERE who=?`).run(AD.id); [s, j] = await call(AD, 'GET', 'admin/export?t=ctr_docs'); ck(s === 200 && j.rows.length > 0 && !j.rows.some(r => /^hs:/.test(r.kind)), 'O01 급여 권한 없는 관리자의 내보내기에는 직원 문서가 없음', j.err); [s, j] = await call(MK, 'GET', 'admin/export?t=ctr_docs'); ck(j.rows.some(r => /^hs:/.test(r.kind)), 'O02 메이커는 포함'); }
{
  const exported = async table => (await call(AD, 'GET', 'admin/export?t=' + table))[1].rows;
  acl(AD, 'pay', 2);
  const contract = row => row.id === DA || row.doc === DA;
  ck(!(await exported('ctr_docs')).some(contract), 'Z10 전사 내보내기에서 임금 서식도 인사 범위 대조');
  const rel = ['ctr_steps','ctr_log','hs_docs'];
  const data = await Promise.all(rel.map(exported));
  ck(data.every(rows => !rows.some(contract)), 'Z11 계약과 관련 표에 같은 내보내기 기준 적용');
  acl(AD, 'hr', 3);
  ck((await exported('ctr_docs')).some(contract), 'Z12 전사 인사와 급여 담당자 내보내기 유지');
  for (let i = 0; i < 61; i++) sq.prepare("INSERT INTO ctr_docs(id,ttl,kind,e_d,by_uid,st) VALUES(?,?,'용역',?,?,'done')").run('zd' + i, '가상만료' + i, days(TD, 30), B1.id);
  T.G.hrDay = ''; sq.prepare("UPDATE meta SET v=? WHERE k='ctday'").run(days(TD, -1));
  const tick = () => call(B1, 'GET', 'sync?ev=0');
  await Promise.all([tick(), tick()]); await tick(); await tick(); await tick();
  const list = notes(B1, /가상만료/);
  ck(list.length === 61 && new Set(list.map(z => z.ttl)).size === 61, 'Z05 동시 동기화와 재동기화 후 61건 각 한 번', list.length);
  const fresh = T.ssoReUntil, t = 1800000000000;
  if (fresh) ck(fresh(t / 1000 - 540, t) === t + 60000 && fresh(t / 1000 - 600, t) === 0 && fresh(undefined, t) === t + 600000, 'Z06 인증 시각이 있으면 남은 시간만 인정');
}
try { fs.unlinkSync(tmp); } catch (e) { }
console.log(`\n== gapi_hs: ${OKN} 통과 · ${BAD.length} 실패` + (BAD.length ? '\n' + BAD.join('\n') : '')); process.exit(BAD.length ? 1 : 0);
