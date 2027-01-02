// 3.158.0 직인 대장: 등록 · 폐기 · 교체, 전자 문서 자동 기재, 신청 결재 → 날인, 결재 없는 날인, 취소 · 날인 안 함, 권한, 번호. 가상 직원 · 가상 회사만
import { SIGP } from './sig_png.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_sl_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
async function raw(S, m, p, body, hdr, handler = onRequest) {
  const ck = S ? [...S.jar].map(([k, v]) => k + '=' + v).join('; ') : '';
  const h = Object.assign({ 'CF-Connecting-IP': S ? S.ip : '10.9.9.9' }, ck ? { Cookie: ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await handler({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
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
const HR = await mk('hr1', '인사 담당', '경영지원팀'), HP = await mk('hr2', '인사 급여', '경영지원팀'), LG = await mk('lg1', '계약 관리', '법무팀'), KP = await mk('gs1', '직인 책임자', '총무팀'), A = await mk('a1', '가온', '운항팀'), B1 = await mk('b1', '나래', '객실팀'), Z = await mk('z1', '다온', '객실팀');
acl(HR, 'hr', 3); acl(HP, 'hr', 3); acl(HP, 'pay', 2); acl(LG, 'ctr', 3);
for (const [U, d] of [[A, '운항팀'], [B1, '객실팀'], [Z, '객실팀'], [KP, '총무팀']]) sq.prepare(`UPDATE users SET dept=? WHERE id=?`).run(d, U.id);
const Y = +TD.slice(0, 4), seals = async U => (await call(U, 'GET', 'sl/seals'))[1], use = async (U, q = '') => (await call(U, 'GET', 'sl/use?' + q))[1], S2 = (await import('./sig_png.mjs'));
/* 다른 그림: 같은 PNG에 tEXt는 허용되지 않으므로 픽셀을 변경한 PNG를 만듦 */
const zlib = (await import('node:zlib')).default; const PNG = c => { const w = 60, h = 60, raw = Buffer.concat(Array.from({ length: h }, (_, y) => Buffer.concat([Buffer.from([0]), Buffer.concat(Array.from({ length: w }, (_, x) => Buffer.from([c, 0, 0, (x + y) % 2 ? 255 : 0])))]))); const T1 = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0 >>> 0; for (const x of b) c = T1[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }, ch = (t, d) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); }, hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]).toString('base64'); };

/* 1. 대장을 만들기 전에 쓰던 직인 · 보낸 문서 옮겨 적기 */
const G0 = T.G; { const t0 = Date.now() - 864e5; sq.exec(`CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)`); await call(MK, 'GET', 'hs/tpl');
  sq.prepare(`INSERT INTO settings(k, v, u) VALUES('co_seal', ?, ?)`).run(JSON.stringify({ fp: 'aaaaaaaaaaaa', t: t0, by: '사장님' }), t0); sq.prepare(`INSERT INTO meta(k, v) VALUES('seal:aaaaaaaaaaaa', ?)`).run(JSON.stringify({ img: SIGP }));
  for (const [i, x] of [[1, A], [2, B1]]) { sq.prepare(`INSERT INTO ctr_docs(id, dno, ttl, kind, party, body, hash, cur, st, rev, by_uid, t, u, sent_t) VALUES(?,?,?,'hs:emp',?,'{}','h',2,'done',1,?,?,?,?)`).run('ctold' + i, `CT-${Y}-90${i}`, '근로계약서 — 이름', 'x', HR.id, t0, t0, t0); sq.prepare(`INSERT INTO hs_docs(doc, uid, tpl, ty, pay, bt, t) VALUES(?,?,'d_emp','emp',1,'old0000000',?)`).run('ctold' + i, x.id, t0); sq.prepare(`INSERT INTO ctr_steps(doc, no, kind, uid, st, t, hash, sig) VALUES(?,1,'sign',?,'ok',?,'h',?)`).run('ctold' + i, HR.id, t0 + i, JSON.stringify({ how: 'seal', sref: 'aaaaaaaaaaaa' })); } }
let s, j, r;
{ const both = await together(/CREATE TABLE IF NOT EXISTS sl_seal/, () => call(HR,'GET','sl/seals'), () => call(LG,'GET','sl/seals'));
  ck(both.every(x => x[0]===200) && n1('SELECT COUNT(*) n FROM sl_use')===2, 'SL50 대장 동시 최초 조회와 이관'); }
[s, j] = await call(HR, 'GET', 'sl/seals'); ck(s === 200 && j.mgr === 1 && j.rows.length === 1 && j.rows[0].auto === 1 && j.rows[0].img === SIGP && j.rows[0].uses === 2, 'L01 쓰던 직인을 등록대장으로 옮김', j);
j = await use(HR, 'y=' + days(TD, -1).slice(0, 4)); ck(j.rows.length === 2 && j.rows.every(x => x.src === 'e' && x.ttl === '근로계약서') && j.rows.map(x => x.no).sort().join().endsWith('-0001,SL-' + days(TD, -1).slice(0, 4) + '-0002'), 'L02 보낸 문서의 직인도 번호를 붙여 옮김 · 직원 이름은 적지 않음', j.rows);
ck(n1(`SELECT COUNT(*) n FROM meta WHERE k='sl_ok'`) === 1, 'L03 옮겨 적기는 한 번');

/* 2. 권한 */
for (const [U, n] of [[A, '직원'], [KP, '책임자 지정 전']]) ck((await call(U, 'GET', 'sl/seals'))[0] === 404 && (await call(U, 'GET', 'sl/use'))[0] === 404 && (await call(U, 'GET', 'sl/wait'))[0] === 404 && (await call(U, 'POST', 'sl/seal', { nm: 'x', kind: 'job' }))[0] === 404, 'L04 대장을 볼 수 없음 — ' + n);
ck((await call(A, 'GET', 'acl/me'))[1].sl === 0 && (await call(HR, 'GET', 'acl/me'))[1].sl === 2 && (await call(LG, 'GET', 'acl/me'))[1].sl === 2 && (await call(MK, 'GET', 'acl/me'))[1].sl === 2, 'L05 메뉴 표시 값');

/* 3. 등록 · 수정 · 교체 · 폐기 */
[s, j] = await call(LG, 'POST', 'sl/seal', { nm: '', kind: 'corp' }); ck(s === 400, 'L06 이름 없이 등록 못 함'); ck((await call(LG, 'POST', 'sl/seal', { nm: '법인 인감', kind: 'zz' }))[0] === 400 && (await call(LG, 'POST', 'sl/seal', { nm: '법인 인감', kind: 'corp', regD: days(TD, 1) }))[0] === 400 && (await call(LG, 'POST', 'sl/seal', { nm: '법인 인감', kind: 'corp', kp: 'nobody' }))[0] === 400 && (await call(LG, 'POST', 'sl/seal', { nm: '법인 인감', kind: 'corp', img: 'AAAA' }))[0] === 400, 'L07 종류 · 날짜 · 책임자 · 그림 확인');
const mkS = async o => (await call(LG, 'POST', 'sl/seal', Object.assign({ regD: days(TD, -30) }, o)))[1].id;
const C1 = await mkS({ nm: '법인 인감', kind: 'corp', kp: KP.id, loc: '총무팀 금고', img: PNG(9) }), U1 = await mkS({ nm: '사용 인감 1호', kind: 'use', kp: KP.id }), J1 = await mkS({ nm: '부서 직인', kind: 'job' });
j = await seals(LG); ck(j.rows.length === 4 && j.rows.find(x => x.id === C1).knm === '직인 책임자' && j.rows.find(x => x.id === C1).has === 1 && j.rows.find(x => x.id === U1).has === 0, 'L08 직인 3개 등록', j.rows.map(x => x.nm));
ck((await call(KP, 'GET', 'acl/me'))[1].sl === 1, 'L09 책임자로 지정되면 메뉴가 보임'); j = await seals(KP); ck(j.mgr === 0 && j.rows.length === 2 && j.rows.every(x => [C1, U1].includes(x.id)), 'L10 책임자는 담당 직인만', j.rows);
ck((await call(KP, 'POST', 'sl/seal', { id: C1, nm: 'x', kind: 'corp' }))[0] === 404 && (await call(KP, 'POST', 'sl/seal/off', { id: C1, d: TD, why: 'x' }))[0] === 404 && (await call(KP, 'GET', 'sl/seal/' + J1))[0] === 404 && (await call(KP, 'GET', 'sl/seal/' + C1))[1].img === PNG(9), 'L11 책임자는 등록 · 폐기를 할 수 없고 담당 직인 그림만 봄');
const c0 = sq.prepare(`SELECT u FROM sl_seal WHERE id=?`).get(U1).u; ck((await call(LG, 'POST', 'sl/seal', { id: U1, nm: '사용 인감 1호', kind: 'use', kp: KP.id, loc: '금고 2', u: c0 }))[0] === 200 && sq.prepare(`SELECT loc FROM sl_seal WHERE id=?`).get(U1).loc === '금고 2', 'L12 보관 장소 수정');
r = (await seals(HR)).rows.find(x => x.auto && x.st === 'on').id; await call(HR, 'POST', 'sl/seal', { id: r, nm: '대표 직인', kind: 'corp', kp: KP.id, loc: '전산' }); ck(sq.prepare(`SELECT kind FROM sl_seal WHERE id=?`).get(r).kind === 'job', 'L13 전자 문서용 직인의 종류는 직인으로 고정');
ck((await call(HR, 'POST', 'hs/seal', { img: PNG(77) }))[0] === 200, 'L14 전자 문서용 직인 교체'); j = await seals(HR); { const on = j.rows.filter(x => x.auto && x.st === 'on'), off = j.rows.filter(x => x.auto && x.st === 'off'); ck(on.length === 1 && on[0].nm === '대표 직인' && on[0].kp === KP.id && on[0].loc === '전산' && off.length === 1 && off[0].offWhy === '새 직인으로 교체' && off[0].img === '' && (await call(HR, 'GET', 'sl/seal/' + off[0].id))[1].img === SIGP, 'L15 쓰던 직인은 폐기 이력으로, 책임자 · 보관 장소는 이어받음', [on, off]); }
ck((await call(HR, 'POST', 'hs/seal', { img: PNG(77) }))[0] === 200 && n1(`SELECT COUNT(*) n FROM sl_seal WHERE auto=1`) === 2, 'L16 같은 그림을 다시 등록하면 줄이 늘지 않음');
{ const p = await together(/INSERT INTO sl_seal/, () => call(HR, 'POST', 'hs/seal', { img: PNG(101) }), () => call(HP, 'POST', 'hs/seal', { img: PNG(102) })); ck(p.map(x => x[0]).sort().join() === '200,409' && n1(`SELECT COUNT(*) n FROM sl_seal WHERE auto=1 AND st='on'`) === 1 && JSON.parse(sq.prepare(`SELECT v FROM settings WHERE k='co_seal'`).get().v).fp === sq.prepare(`SELECT fp FROM sl_seal WHERE auto=1 AND st='on'`).get().fp, 'L17 동시에 변경해도 쓰는 직인은 하나 · 설정과 대장이 같음', p.map(x => x[0])); }
ck((await call(LG, 'POST', 'sl/seal/off', { id: J1, d: TD }))[0] === 400 && (await call(LG, 'POST', 'sl/seal/off', { id: J1, d: days(TD, 1), why: 'x' }))[0] === 400 && (await call(LG, 'POST', 'sl/seal/off', { id: J1, d: days(TD, -31), why: 'x' }))[0] === 400, 'L18 폐기는 사유 · 날짜 필요');

/* 4. 신청 결재 → 날인 */
const req = (id, by, v, st = 'done') => sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, t, u) VALUES(?,?,'f_seal','인감 · 직인 사용 신청','제목',?,'{}',?,'',?,3,?,?)`).run(id, 'AP-' + id, JSON.stringify(v), by.id, st, Date.now(), Date.now());
req('q1', A, { kind: '법인 인감', doc: '리스 계약서', n: '2' }); req('q2', B1, { kind: '직인', doc: '재직 확인 공문', n: 1 }); req('q3', A, { kind: '법인 인감', doc: '아직 결재 중' }, 'run'); req('q4', B1, { kind: '사용 인감', doc: '견적서', n: 'x' }); sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, t, u) VALUES('q9','AP-9','f_it','x','x','{}','{}',?,'','done',3,1,1)`).run(A.id);
j = (await call(LG, 'GET', 'sl/wait'))[1]; ck(j.rows.map(x => x.id).sort().join() === 'q1,q2,q4' && j.rows.find(x => x.id === 'q1').n === 2 && j.rows.find(x => x.id === 'q4').n === 1, 'L19 결재가 끝난 신청만 날인 대기', j.rows); j = (await call(KP, 'GET', 'sl/wait'))[1]; ck(j.rows.map(x => x.id).sort().join() === 'q1,q4', 'L20 책임자에게는 맡은 종류의 신청만', j.rows);
const st = (U, o) => call(U, 'POST', 'sl/use', Object.assign({ d: TD, qty: 2, dest: '(가상) 리스사' }, o));
ck((await st(KP, { apv: 'q1', seal: U1 }))[0] === 400 && (await st(KP, { apv: 'q3', seal: C1 }))[0] === 404 && (await st(KP, { apv: 'q9', seal: C1 }))[0] === 404 && (await st(KP, { apv: 'q2', seal: J1 }))[0] === 400 && (await st(A, { apv: 'q1', seal: C1 }))[0] === 404, 'L21 종류가 다르거나 결재 전 · 다른 양식 · 맡지 않은 직인 · 신청자 본인은 날인 처리 못 함');
ck((await st(KP, { apv: 'q1', seal: C1, d: days(TD, 1) }))[0] === 400 && (await st(KP, { apv: 'q1', seal: C1, d: days(TD, -31) }))[0] === 400 && (await st(KP, { apv: 'q1', seal: C1, qty: 0 }))[0] === 400 && (await st(KP, { apv: 'q1', seal: C1, qty: 1.5 }))[0] === 400, 'L22 날짜 · 부수 확인');
{ const p = await together(/INSERT INTO sl_use/, () => st(KP, { apv: 'q1', seal: C1 }), () => st(LG, { apv: 'q1', seal: C1 })); ck(p.map(x => x[0]).sort().join() === '200,409' && n1(`SELECT COUNT(*) n FROM sl_use WHERE apv='q1'`) === 1, 'L23 같은 신청을 동시에 처리해도 한 줄', p.map(x => x[0])); }
ck(notes(A, /날인 완료/).length === 1 && notes(A, /날인 완료/)[0].doc === 'q1' && !(await call(LG, 'GET', 'sl/wait'))[1].rows.some(x => x.id === 'q1'), 'L24 신청자에게 알림 한 번 · 대기에서 빠짐'); j = await use(KP); const E1 = j.rows.find(x => x.apv === 'q1'); ck(E1 && E1.ttl === '리스 계약서' && E1.qty === 2 && E1.rq === '가온' && E1.rno === 'AP-q1' && E1.dest === '(가상) 리스사', 'L25 대장 줄의 내용', E1);
{ const before = n1(`SELECT COALESCE(MAX(n),0) n FROM sl_use WHERE y=${Y}`), p = await together(/INSERT INTO sl_use/, () => st(KP, { ttl: '확인서', seal: C1, memo: '당일 제출' }), () => st(LG, { ttl: '위임장', seal: J1, memo: '당일 제출' })), ns = p.map(x => +x[1].no.slice(-4)).sort((a, b) => a - b); ck(p.every(x => x[0] === 200) && ns[0] === before + 1 && ns[1] === before + 2, 'L26 동시에 기재해도 번호가 겹치거나 비지 않음', ns); }
ck((await st(KP, { ttl: '확인서', seal: C1 }))[0] === 400 && (await st(KP, { seal: C1, memo: 'x' }))[0] === 400 && (await st(KP, { ttl: 'x', memo: 'x', seal: J1 }))[0] === 400, 'L27 결재 없는 날인은 문서와 사유 필수 · 담당 직인만'); r = sq.prepare(`SELECT id FROM sl_seal WHERE auto=1 AND st='on'`).get().id; ck((await st(HR, { ttl: 'x', memo: 'x', seal: r }))[0] === 400, 'L28 전자 문서용 직인은 직접 기재 못 함');

/* 5. 날인 안 함 · 취소 */
ck((await call(KP, 'POST', 'sl/skip', { apv: 'q2', why: 'x' }))[0] === 404 && (await call(LG, 'POST', 'sl/skip', { apv: 'q2' }))[0] === 400 && (await call(LG, 'POST', 'sl/skip', { apv: 'q2', why: '제출하지 않기로 함' }))[0] === 200 && !(await call(LG, 'GET', 'sl/wait'))[1].rows.some(x => x.id === 'q2'), 'L29 날인하지 않기로 한 신청은 사유를 남기고 대기에서 뺌'); j = await use(LG, 'k=skip'); ck(j.rows.length === 1 && j.rows[0].no === '' && !(await use(LG)).rows.some(x => x.st === 'skip'), 'L30 번호를 쓰지 않고 「날인 안 함」에서만 보임', j.rows);
const n0 = E1.no; ck((await call(A, 'POST', 'sl/void', { id: E1.id, why: 'x' }))[0] === 404 && (await call(LG, 'POST', 'sl/void', { id: E1.id }))[0] === 400 && (await call(LG, 'POST', 'sl/void', { id: E1.id, why: '제출처 오기' }))[0] === 200 && (await call(LG, 'POST', 'sl/void', { id: E1.id, why: 'x' }))[0] === 409, 'L31 취소는 사유 필수 · 한 번'); j = await use(LG); { const v = j.rows.find(x => x.id === E1.id); ck(v.st === 'void' && v.no === n0 && v.vWhy === '제출처 오기' && v.vBy === '계약 관리', 'L32 취소해도 줄과 번호는 남음', v); } ck((await call(LG, 'GET', 'sl/wait'))[1].rows.some(x => x.id === 'q1') && (await st(KP, { apv: 'q1', seal: C1 }))[0] === 200, 'L33 취소한 신청은 다시 날인할 수 있음');

/* 6. 전자 문서 자동 기재 */
sq.prepare(`INSERT INTO settings(k, v) VALUES('co_nm', '벨라에어(가상)') ON CONFLICT(k) DO UPDATE SET v=excluded.v`).run(); const tpl = (await call(HP, 'GET', 'hs/tpl/d_emp'))[1].tpl, V = Object.fromEntries(tpl.vars.map(k => [k, '값'])), snd = (bt, L, U = HP, t = 'd_emp', v = V) => call(U, 'POST', 'hs/send', { bt, tpl: t, rev: 1, rows: L.map(x => ({ uid: x.id, v })) }), m0 = n1(`SELECT COALESCE(MAX(n),0) n FROM sl_use WHERE y=${Y}`);
[s, j] = await snd('batch0000001', [A, B1, Z]); ck(s === 200 && j.n === 3, 'L34 직원 3명에게 보내기', j); const E = sq.prepare(`SELECT * FROM sl_use WHERE src='e' AND id NOT LIKE '%ctold%' ORDER BY n`).all(); ck(E.length === 3 && E.map(x => x.n).join() === [1, 2, 3].map(i => m0 + i).join() && E.every(x => x.seal === r && x.ttl === '근로계약서' && !/가온|나래|다온/.test(JSON.stringify(x))), 'L35 문서마다 한 줄씩 이어진 번호 · 직원 이름 없음', E);
await snd('batch0000001', [A, B1, Z]); ck(n1(`SELECT COUNT(*) n FROM sl_use WHERE src='e'`) === 5, 'L36 같은 묶음을 다시 보내도 늘지 않음'); const vn = Object.fromEntries((await call(HP, 'GET', 'hs/tpl/d_nda'))[1].tpl.vars.map(k => [k, '값'])); [s] = await snd('batch0000002', [A], HP, 'd_nda', vn); ck(s === 200 && n1(`SELECT COUNT(*) n FROM sl_use WHERE src='e'`) === 5, 'L37 직인이 들어가지 않는 서식은 적지 않음');
{ FAIL = /INSERT INTO sl_use/; let c = 0; try { [c] = await snd('batch0000003', [A]); } catch (e) { c = 500; } FAIL = null; ck(c >= 400 && n1(`SELECT COUNT(*) n FROM hs_docs WHERE bt='batch0000003'`) === 0, 'L38 대장 기재에 실패하면 문서도 보내지 않음', c); }
{ const D = E[0].ref; await call(HP, 'POST', `ctr/docs/${D}/void`, { memo: '금액 오기' }); j = await use(HR, 'k=e'); const x = j.rows.find(z => z.ref === D); ck(x && x.rst === 'void' && x.st === 'ok' && x.can === 0 && (await call(HR, 'POST', 'sl/void', { id: x.id, why: 'x' }))[0] === 400, 'L39 문서를 무효로 하면 대장에 함께 표시 · 전자 기록은 직접 취소 못 함', x); ck((await call(LG, 'GET', 'ctr/docs/' + E[1].ref))[0] === 404, 'L40 계약 관리자가 대장에서 직원 문서를 열 수는 없음'); }
{ const p = await together(/INSERT INTO sl_seal|INSERT INTO hs_docs/, () => call(HR, 'POST', 'hs/seal', { img: PNG(150) }), () => snd('batch0000004', [A])); const ok = p[1][0] === 200, h = sq.prepare(`SELECT json_extract(s.sig,'$.sref') f, z.fp FROM hs_docs h JOIN ctr_steps s ON s.doc=h.doc AND s.no=1 JOIN sl_use e ON e.ref=h.doc JOIN sl_seal z ON z.id=e.seal WHERE h.bt='batch0000004'`).get(); ck(p[0][0] === 200 && (ok ? h.f === h.fp : p[1][0] === 409), 'L41 보내는 사이 직인이 변경되면 문서와 대장이 어긋나지 않음', [p.map(x => x[0]), h]); }

/* 7. 폐기 · 목록 · 내보내기 */
ck((await call(LG, 'POST', 'sl/seal/off', { id: J1, d: TD, why: '부서 폐지' }))[0] === 200 && (await st(LG, { ttl: 'x', memo: 'x', seal: J1 }))[0] === 409 && (await call(LG, 'POST', 'sl/seal', { id: J1, nm: 'x', kind: 'job' }))[0] === 409, 'L42 폐기한 직인은 쓰거나 수정할 수 없음'); r = sq.prepare(`SELECT id FROM sl_seal WHERE auto=1 AND st='on'`).get().id; ck((await call(HR, 'POST', 'sl/seal/off', { id: r, d: TD, why: '훼손' }))[0] === 200 && !sq.prepare(`SELECT 1 FROM settings WHERE k='co_seal'`).get() && (await snd('batch0000005', [A]))[0] === 409, 'L43 전자 문서용 직인을 폐기하면 직인 문서를 보낼 수 없음');
j = await use(LG, 'q=' + encodeURIComponent('리스 계약서')); ck(j.rows.length === 2 && j.rows.every(x => x.ttl === '리스 계약서'), 'L44 검색', j.rows.length); j = await use(LG, 'k=void'); ck(j.rows.length === 1, 'L45 취소만 보기'); j = await use(KP); ck(j.rows.length > 0 && j.rows.every(x => ['법인 인감', '사용 인감 1호', '대표 직인'].includes(x.seal)), 'L46 책임자의 목록은 담당 직인만', j.rows.map(x => x.seal));
for (let i = 0; i < 130; i++) sq.prepare(`INSERT INTO sl_use(id, y, n, d, seal, src, ttl, by_uid, st, t) VALUES(?,2020,?,'2020-05-01',?,'m','옛 문서',?,'ok',1)`).run('old' + i, i + 1, C1, KP.id); j = await use(LG, 'y=2020'); const j2 = await use(LG, 'y=2020&off=100'), j3 = await use(LG, 'y=2020&csv=1'); ck(j.n === 130 && j.rows.length === 100 && j.rows[0].no === 'SL-2020-0130' && j2.rows.length === 30 && j3.rows.length === 130 && j.ys.includes(2020) && j.ys.includes(Y) && audN('sl_csv') === 1, 'L47 해마다 · 100행씩 · CSV는 전부', [j.n, j.rows.length, j2.rows.length, j3.rows.length, j.ys]);
const V1 = await mk('v1', '열람 계정', '총무팀', 'V'); ck((await call(V1, 'GET', 'sl/use'))[0] === 404 && (await call(null, 'GET', 'sl/use'))[0] === 401, 'L48 조회 전용 · 로그인 전');
// 읽기와 쓰기 사이에 다른 저장을 먼저 완료한다. 가상 SQLite 한 곳에서만 실행.
async function beforeCommit(match, first, other) {
  const orig = GDB.batch; let hit = 0;
  GDB.batch = async list => {
    if (!hit && list.some(x => match.test(x.sql))) {
      hit++; const res = await other();
      if (res[0] !== 200) throw Error('선행 저장 실패 ' + res[0]);
    }
    return orig.call(GDB, list);
  };
  try { const r = await first(); if (!hit) throw Error('저장 경계 미도달'); return r; }
  finally { GDB.batch = orig; }
}

{
  const on = async n => call(HR, 'POST', 'hs/seal', { img: PNG(n) });
  await on(171);
  const id = (await seals(HR)).rows.find(x => x.auto && x.st === 'on').id;
  const z = await beforeCommit(/DELETE FROM settings WHERE k='co_seal'/,
    () => call(LG, 'POST', 'sl/seal/off', { id, why: '기존 폐기', d: TD }), () => on(172));
  const cnt = n1("SELECT count(*) n FROM sl_seal WHERE auto=1 AND st='on' AND id<>?", id);
  ck(z[0] === 409 && cnt === 1 && n1("SELECT count(*) n FROM settings WHERE k='co_seal'") === 1, 'SL51 교체 뒤 옛 직인 폐기는 새 직인을 유지', [z[0], cnt]);
  const x = await mkS({ kind: 'use', nm: '인수인계', kp: KP.id });
  const ch = await beforeCommit(/INSERT INTO sl_use/, () => st(KP, {seal:x, ttl:'서류', memo:'사유'}),
    () => call(HR, 'POST', 'sl/seal', {id:x, nm:'인수인계', kind:'use', kp:A.id}));
  ck(ch[0] === 409 && !n1("SELECT count(*) n FROM sl_use WHERE seal=?", x), 'SL52 책임자 교체와 기재의 일관성', ch[0]);
  for (let i=0; i<301; i++) req('other'+i, A, {kind:'직인', doc:'신청'+i, n:1});
  req('localLast', B1, {kind:'법인 인감', doc:'대기', n:1});
  sq.prepare("UPDATE apv_docs SET u=u+10000 WHERE id='localLast'").run();
  ck((await call(KP,'GET','sl/wait'))[1].rows.some(a=>a.id==='localLast'), 'SL53 담당 종류를 먼저 선택하고 대기 300건 제한');
  const k = await call(LG,'POST','sl/seal',{id:C1,kind:'use',nm:'법인 인감',kp:KP.id});
  ck(k[0] === 409 && (await use(KP,'y=2020')).rows[0].kind==='corp', 'SL54 이미 사용한 직인의 과거 종류 유지', k[0]);
  const admin = await mk('audit1','일반 관리자','가상 부서','A');
  const exp = await call(admin,'GET','admin/export?t=sl_use');
  ck(exp[0] === 403 || exp[0] === 200 && exp[1].rows.length===0, 'SL55 전사 직인 관리 역할과 내보내기 범위 일치');
}

{
  // 별도 모듈로 대장 도입 이전 자료를 다시 구성. 이 시험은 로컬 DB 마지막에서만 실행한다.
  const alt = (await import(tmp + '?migration')).onRequest;
  const old = Date.UTC(2022,0,1);
  sq.prepare("UPDATE ctr_steps SET t=?,sig=json_object('how','seal','sref',?) WHERE doc='ctold1' AND no=1").run(old,'b'.repeat(12));
  sq.exec("DELETE FROM meta WHERE k='sl_ok'; DROP TABLE sl_use; DROP TABLE sl_seal");
  const res = await raw(HR,'GET','sl/seals',undefined,undefined,alt);
  ck(res.status===200 && n1("SELECT count(*) n FROM sl_use s JOIN sl_seal z ON s.seal=z.id WHERE s.ref='ctold1' AND s.y=2022 AND s.n=1 AND z.st='off' AND z.fp=?", 'b'.repeat(12))===1, 'SL56 대장 도입 전 교체된 직인도 연도별 첫 번호와 연결');
}
console.log(`== gapi_sl: ${OKN} 통과 · ${BAD.length} 실패`); BAD.forEach(b => console.log('  - ' + b)); fs.unlinkSync(tmp); process.exit(BAD.length ? 1 : 0);
