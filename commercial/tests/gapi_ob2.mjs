// 3.152.0 입사 · 퇴직 자동화 2단계 — 사직서 결재 완료 → 퇴직 발령 초안 · 확정, 퇴직 인계(결재 차례는 인계 위임, 수신 문서 · 자원 예약은 후임으로, 계약은 올린 사람에게 안내). 가상 직원만 씀. 실행: node tests/gapi_ob2.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ob2_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let NQ = 0, FAIL = null; const inj = sql => { if (FAIL && FAIL.test(sql)) { const f = FAIL; FAIL = null; throw new Error('inject ' + f); } };
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { NQ++; inj(this.sql); const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { NQ++; return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run(inB) { if (!inB) NQ++; inj(this.sql); const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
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
const me = async S => (await call(S, 'GET', 'me'))[0];


/* ══ 3.152.0 입사 · 퇴직 자동화 2단계 — 사직서 → 퇴직 발령 초안 · 확정, 퇴직 인계(결재 차례 · 수신 문서 · 자원 예약) ══ */
const ymd = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), HAND = 8e15;
const cards = (uid, pre) => sq.prepare(`SELECT card, ckey FROM msgs WHERE ch=? AND del=0 AND card IS NOT NULL ORDER BY ev`).all('a:' + uid).map(r => Object.assign(JSON.parse(r.card), { ckey: r.ckey })).filter(c => !pre || c.ttl.startsWith(pre));
for (const [d, h] of [['영업본부', '영업본부'], ['인사팀', '경영지원본부'], ['총무팀', '경영지원본부'], ['정보시스템팀', '경영지원본부'], ['영업기획팀', '영업본부'], ['영업1팀', '영업본부']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, del, u) VALUES(?,?,'',1,0,0) ON CONFLICT(nm) DO UPDATE SET del=0, hq=excluded.hq`).run(d, h);
const U = {}; for (const [k, nm, dept, role] of [['hr', '인사 담당', '인사팀'], ['hd', '기획 팀장', '영업기획팀'], ['hq', '영업 본부장', '영업본부'], ['e1', '사직 하나', '영업기획팀'], ['e2', '사직 두리', '영업기획팀'], ['e3', '사직 세나', '영업기획팀'], ['su', '후임 하나', '영업기획팀'], ['s2', '후임 두리', '영업1팀'], ['ot', '다른 본부', '정보시스템팀'], ['vw', '조회 전용', '영업기획팀', 'V'], ['dr', '기안 직원', '영업1팀'], ['ow', '계약 담당', '총무팀'], ['hh', '인사 팀장', '인사팀']]) U[k] = await mkUser('z' + k, nm, '', true, dept, role || 'E');
sq.prepare(`UPDATE depts SET head=? WHERE nm='영업기획팀'`).run(U.hd.id); sq.prepare(`UPDATE depts SET head=? WHERE nm='영업본부'`).run(U.hq.id); sq.prepare(`UPDATE depts SET head=? WHERE nm='정보시스템팀'`).run(U.ot.id); sq.prepare(`UPDATE depts SET head=? WHERE nm='인사팀'`).run(U.hh.id);
await call(MK, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: U.hr.id, scope: 'all' });
const draft = (S, form, ttl, body, line) => call(S, 'POST', 'apv/docs', { form, ttl, body, line }), act = (S, id, a, as) => call(S, 'POST', `apv/docs/${id}/act`, { act: a || 'ok', as }), docSt = id => sq.prepare(`SELECT st, cur FROM apv_docs WHERE id=?`).get(id);
const mvs = uid => sq.prepare(`SELECT * FROM hr_moves WHERE uid=? AND kind='out' ORDER BY t`).all(uid), sync = S => call(S, 'GET', 'sync?ev=0&cv=&idle=0'), tasks = async S => (await call(S, 'GET', 'hr/tasks'))[1], hand = async (S, uid) => call(S, 'GET', 'hr/hand?uid=' + uid), give = (S, uid, to, o) => call(S, 'POST', 'hr/hand', Object.assign({ uid, to }, o || {}));
const RB = { b: [{ t: 'p', x: ['일신상의 사유'] }] };
/* 사직서를 올려 결재를 끝냄 — 결재선은 서버가 정한 대로 따라가며 차례인 사람이 승인 */
async function resign(S, day) { const [s, j] = await draft(S, 'f_resign', '사직서', { day, body: RB }); if (s !== 200) throw new Error('resign ' + JSON.stringify(j)); const id = j.doc ? j.doc.id : j.id;
  for (let k = 0; k < 12 && docSt(id).st === 'run'; k++) { const w = sq.prepare(`SELECT a.uid FROM apv_acts a JOIN apv_docs d ON d.id=a.doc AND a.no=d.cur WHERE d.id=? AND a.st='wait'`).all(id); if (!w.length) break; for (const a of w) { const X = Object.values(U).concat([MK]).find(x => x.id === a.uid); if (!X) throw new Error('결재자를 찾을 수 없음 ' + a.uid); const [q, z] = await act(X, id); if (q !== 200 && q !== 409) throw new Error('act ' + q + JSON.stringify(z)); } }
  return id; }

/* ── 1. 사직서 → 초안 ── */
let D1;
{ const n0 = allN(), id = D1 = await resign(U.e1, ymd(20)), M = mvs(U.e1.id), m = M[0], c = cards(U.hr.id, '[퇴직 발령 초안]');
  ck(docSt(id).st === 'done' && M.length === 1 && m.applied === -2 && m.d === ymd(20) && m.doc === id && JSON.parse(m.chg).otype === 'vol' && m.by_uid === 'sys' && !sq.prepare(`SELECT del FROM users WHERE id=?`).get(U.e1.id).del, 'P01 사직서 결재 완료 → 퇴직 발령 초안(확인 대기) · 직원은 그대로 재직', [docSt(id), M]);
  ck(c.length === 1 && c[0].op.pg === 'hm' && c[0].op.id === U.e1.id && !JSON.stringify(c).includes('일신상') && !cards(U.ot.id, '[퇴직').length && !cards(U.hd.id, '[퇴직 인계]').length && audN('hr_move_draft') === 1, 'P02 인사 담당에게만 초안 알림(사유 없음) · 담당 부서 알림 · 인계 알림은 아직 없음', c);
  T.G.ok = 1; await call(U.e1, 'GET', 'apv/docs/' + id); await call(U.hr, 'GET', 'apv/docs/' + id); ck(mvs(U.e1.id).length === 1 && cards(U.hr.id, '[퇴직 발령 초안]').length === 1, 'P03 문서를 다시 열어도 초안 · 알림은 한 번만');
  const mine = (await call(U.e1, 'GET', 'hr/emp'))[1], ed = (await call(U.hr, 'GET', 'hr/emp?uid=' + U.e1.id))[1], t1 = await tasks(U.hr), t2 = await tasks(U.hd), t3 = await tasks(U.e1);
  ck(mine.moves.every(x => x.id !== m.id) && ed.moves.some(x => x.id === m.id && x.applied === -2) && t1.drafts.length === 1 && t1.drafts[0].uid === U.e1.id && !t2.drafts.length && !t3.drafts.length, 'P04 초안은 인사 편집자에게만 보임(본인 인사 카드 · 부서장 할 일에는 없음)', [t1.drafts, t2.drafts]);
  const ok = (S, o) => call(S, 'POST', `hr/moves/${m.id}/ok`, o || {}), bad = [(await ok(U.hd))[0], (await ok(U.e1))[0], (await ok(U.ot))[0], (await ok(U.hr, { d: 'x' }))[0], (await ok(U.hr, { chg: { otype: 'zz' } }))[0], (await ok(U.hr, { d: '1999-01-01' }))[0]];
  ck(bad.join() === '404,404,404,400,400,400' && mvs(U.e1.id)[0].applied === -2, 'P05 권한 밖 · 틀린 날짜 · 틀린 사유는 확정되지 않음', bad); }
function allN() { return n1(`SELECT COUNT(*) n FROM msgs WHERE card IS NOT NULL`); }
function audN2(a) { return n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a); }

/* 결재 차례 · 수신 · 예약 · 계약을 미리 만들어 둠(사직 하나 = e1) */
const L = (...u) => u.map(x => ({ kind: 'apv', uids: [x.id] })), LV = { period: '12월', body: { b: [{ t: 'p', x: ['보고'] }] } };
const A1 = (await draft(U.dr, 'f_report', '보고 A1', LV, L(U.e1, U.hd)))[1], A2 = (await draft(U.dr, 'f_report', '보고 A2', LV, L(U.hd, U.e1)))[1], A3 = (await draft(U.su, 'f_report', '보고 A3(후임 기안)', LV, L(U.e1)))[1];
const aid = j => (j.doc ? j.doc.id : j.id), [a1, a2, a3] = [A1, A2, A3].map(aid); if (!a1 || !a2 || !a3) throw new Error('doc ' + JSON.stringify([A1, A2, A3]).slice(0, 400));
const tnow = Date.now(); sq.prepare(`INSERT INTO gw_recv(id, doc, dept, st, by_uid, owner, t, acc_t) VALUES('rv1', ?, '영업기획팀', 'acc', ?, ?, ?, ?)`).run(D1, U.hd.id, U.e1.id, tnow, tnow);
sq.prepare(`INSERT INTO res_items(id, kind, nm, u) VALUES('ri1','room','회의실 가',0)`).run(); for (const [id, s] of [['rb1', 3 * 864e5], ['rb2', -3 * 864e5]]) sq.prepare(`INSERT INTO res_books(id, item, uid, s, e, ttl, st, t, u) VALUES(?, 'ri1', ?, ?, ?, '주간 회의', 'ok', ?, ?)`).run(id, U.e1.id, tnow + s, tnow + s + 3600e3, tnow, tnow);
sq.prepare(`INSERT INTO ctr_docs(id, dno, ttl, body, st, cur, rev, by_uid, t, u) VALUES('ct1','CT-2026-0001','가상 임대차 계약','{}','run',1,1,?,?,?)`).run(U.ow.id, tnow, tnow); sq.prepare(`INSERT INTO ctr_steps(doc, no, kind, uid, st) VALUES('ct1',1,'sign',?,'wait')`).run(U.e1.id);

/* ── 2. 확정 ── */
{ const m = mvs(U.e1.id)[0], h0 = await hand(U.hd, U.e1.id), [g0] = await give(U.hd, U.e1.id, U.su.id);
  ck(h0[0] === 200 && h0[1].can === 0 && h0[1].elig === 0 && h0[1].n.apv === 3 && g0 === 409, 'P06 확정 전에는 인계할 수 없음(넘길 일은 미리 볼 수 있음)', [h0[1].n, g0]);
  const q0 = NQ, [s, j] = await call(U.hr, 'POST', `hr/moves/${m.id}/ok`, { d: ymd(25), chg: { otype: 'vol' }, note: '확정' }), dq = NQ - q0, m2 = mvs(U.e1.id)[0];
  ck(s === 200 && j.applied === 0 && m2.applied === 0 && m2.d === ymd(25) && m2.by_uid === U.hr.id && m2.doc === D1 && audN2('hr_move_ok') === 1 && dq <= 45, 'P07 인사 담당이 퇴직일을 수정해 확정 → 예정 발령', [s, j, dq]);
  const hc = cards(U.hd.id, '[퇴직 인계]'), cc = cards(U.ow.id, '[계약 처리 순서 확인]'), ob = cards(U.ot.id, '[퇴직 할 일]');
  ck(hc.length === 1 && hc[0].op.pg === 'hd' && hc[0].op.id === U.e1.id && hc[0].ln.some(x => x.includes('결재 차례 3건') && x.includes('수신 문서 1건') && x.includes('자원 예약 1건')) && cc.length === 1 && cc[0].op.pg === 'ct' && cc[0].op.id === 'ct1' && ob.length === 1 && !cards(U.hq.id, '[퇴직 인계]').length, 'P08 확정하면 부서장에게 인계 안내 · 계약을 올린 사람에게 안내 · 담당 부서 할 일', [hc, cc, ob.length]);
  ck(!/일신상|의원퇴직|vol/.test(JSON.stringify([hc, cc])), 'P09 인계 · 계약 안내에 퇴직 사유 없음');
  const R = await Promise.all([1, 2, 3].map(() => call(U.hr, 'POST', `hr/moves/${m.id}/ok`, {}))); ck(R.every(r => r[0] === 409) && mvs(U.e1.id).length === 1, 'P10 이미 확정한 초안은 다시 확정되지 않음', R.map(r => r[0]));
  const t = await tasks(U.hr), th = await tasks(U.hd), tq = await tasks(U.hq); ck(!t.drafts.length && th.hand.length === 1 && th.hand[0].uid === U.e1.id && th.hand[0].apv === 3 && !tq.hand.length && !t.hand.length, 'P11 할 일: 초안은 사라지고 부서장에게 「인계 지정」 한 줄(본부장 · 인사에는 없음)', [th.hand, tq.hand]); }
{ const id = await resign(U.e2, ymd(10)), m = mvs(U.e2.id)[0], R = await Promise.all([1, 2, 3, 4].map(() => call(U.hr, 'POST', `hr/moves/${m.id}/ok`, {})));
  ck(R.filter(r => r[0] === 200).length === 1 && R.every(r => r[0] === 200 || r[0] === 409) && mvs(U.e2.id).length === 1 && mvs(U.e2.id)[0].applied === 0 && cards(U.ot.id, '[퇴직 할 일]').length === 2, 'P12 같은 초안을 동시에 4번 확정 → 한 번만 · 알림도 한 번', R.map(r => r[0]));
  { sq.prepare(`UPDATE hr_moves SET applied=-2 WHERE id=?`).run(m.id); const b0 = GDB.batch; GDB.batch = function (l) { GDB.batch = b0; sq.prepare(`UPDATE hr_moves SET applied=0 WHERE id=?`).run(m.id); return b0.call(GDB, l); };   // 확인과 저장 사이에 다른 담당자가 먼저 확정한 경우
    const a0 = audN2('hr_move_ok'), [s9] = await call(U.hr, 'POST', `hr/moves/${m.id}/ok`, { d: ymd(33) }); GDB.batch = b0; ck(s9 === 409 && mvs(U.e2.id)[0].d === ymd(10) && audN2('hr_move_ok') === a0, 'P12b 확인 직후 다른 담당자가 먼저 확정했으면 덮지 않음(날짜 · 기록 그대로)', [s9, mvs(U.e2.id)[0].d]); }
  const id2 = await resign(U.e2, ymd(12)); ck(mvs(U.e2.id).length === 1 && docSt(id2).st === 'done', 'P13 이미 퇴직 발령이 있는 직원의 사직서는 초안을 만들지 않음'); await call(U.hr, 'POST', `hr/moves/${m.id}/del`, {});
  const id3 = await resign(U.e2, ymd(11)); sq.prepare(`UPDATE hr_moves SET d='' WHERE uid=? AND applied=-2`).run(U.e2.id); const m3 = mvs(U.e2.id)[0]; const [s1] = await call(U.hr, 'POST', `hr/moves/${m3.id}/ok`, {}), [s2, j2] = await call(U.hr, 'POST', `hr/moves/${m3.id}/del`, {});
  T.G.ok = 1; await call(U.e2, 'GET', 'apv/docs/' + id3); await call(U.hr, 'GET', 'apv/docs/' + id3);
  ck(m3 && m3.applied === -2 && m3.d === '' && s1 === 400 && s2 === 200 && !mvs(U.e2.id).length, 'P14 날짜가 없는 초안(양식에서 퇴직 희망일 칸을 뺀 회사): 날짜를 넣어야 확정 · 초안을 취소하면 문서를 다시 열어도 복원되지 않음', [m3, s1, s2]); }
{ const id = await resign(U.hr, ymd(40)), m = mvs(U.hr.id)[0], [s1, j1] = await call(U.hr, 'POST', `hr/moves/${m.id}/ok`, {}), t = await tasks(U.hr), [s2] = await call(MK, 'POST', `hr/moves/${m.id}/ok`, {});
  ck(m.applied === -2 && s1 === 400 && /본인/.test(j1.err) && !t.drafts.some(x => x.uid === U.hr.id) && s2 === 200, 'P15 인사 담당 본인의 초안은 다른 담당자가 확정', [s1, j1, s2]); await call(MK, 'POST', `hr/moves/${m.id}/del`, {}); }

/* ── 3. 인계: 권한 · 후임 조건 ── */
{ const v = [(await hand(U.e1, U.e1.id))[0], (await hand(U.ot, U.e1.id))[0], (await hand(U.su, U.e1.id))[0], (await hand(U.hq, U.e1.id))[0]], hv = await hand(U.hr, U.e1.id), hh = await hand(U.hd, U.e1.id);
  ck(v.join() === '404,404,404,404' && hv[0] === 200 && hv[1].can === 0 && hh[1].can === 1 && hh[1].by.id === U.hd.id && hh[1].apv.length === 3 && hh[1].ctr.length === 1 && hh[1].n.recv === 1 && hh[1].n.res === 1 && !/일신상|보고 A|가상 임대차/.test(JSON.stringify(hh[1])) && hh[1].apv.every(a => a.dno && !('ttl' in a) && !('id' in a)), 'H01 인계 화면: 정하는 사람 = 부서장(인사 담당은 보기만) · 본인 · 다른 부서 · 본부장은 열 수 없음 · 문서 제목은 내보내지 않음', [v, hv[1].can, hh[1].n]);
  const w0 = n1(`SELECT COUNT(*) n FROM apv_deleg`), bad = [(await give(U.hr, U.e1.id, U.su.id))[0], (await give(U.su, U.e1.id, U.su.id))[0], (await give(U.hd, U.e1.id, U.ot.id))[0], (await give(U.hd, U.e1.id, U.vw.id))[0], (await give(U.hd, U.e1.id, U.e1.id))[0], (await give(U.hd, U.e1.id, 'nobody'))[0], (await give(U.hd, U.e1.id, U.su.id, { apv: 0 }))[0], (await give(U.hd, U.e1.id, U.s2.id, { apv: 0, res: 1 }))[0]];
  sq.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, by_uid, applied, t) VALUES('mvx', ?, ?, 'out', '{}', 'sys', 0, 1)`).run(U.e3.id, ymd(50)); const [b9, j9] = await give(U.hd, U.e1.id, U.e3.id); sq.prepare(`DELETE FROM hr_moves WHERE id='mvx'`).run();
  ck(bad.join() === '404,404,403,400,400,400,400,200' && b9 === 400 && /퇴직 예정/.test(j9.err) && n1(`SELECT COUNT(*) n FROM apv_deleg`) === w0, 'H02 인사 담당 · 일반 직원은 지정 못 함 · 다른 본부 403 · 조회 전용 · 본인 · 없는 사람 · 퇴직 예정자 400 · 같은 본부 다른 팀은 가능', [bad, b9]);
  ck(sq.prepare(`SELECT uid FROM res_books WHERE id='rb1'`).get().uid === U.s2.id && sq.prepare(`SELECT uid FROM res_books WHERE id='rb2'`).get().uid === U.e1.id, 'H03 자원 예약만 넘기면 앞으로의 예약만 옮겨짐(종료된 예약은 그대로)'); sq.prepare(`UPDATE res_books SET uid=? WHERE id='rb1'`).run(U.e1.id); }

/* ── 4. 퇴직일부터 넘기기 ── */
{ await call(U.e1, 'POST', 'apv/deleg', { to: U.vw.id }); const [s0] = await call(U.e1, 'POST', 'apv/deleg', { to: U.dr.id, until: Date.now() + 5 * 864e5 }); const q0 = NQ, [s, j] = await give(U.hd, U.e1.id, U.su.id, { recv: 1, res: 1 }), dq = NQ - q0, g = sq.prepare(`SELECT * FROM apv_deleg WHERE uid=?`).get(U.e1.id);
  ck(s0 === 200 && s === 200 && g.to_uid === U.su.id && g.until_t === HAND && g.from_t > Date.now() + 23 * 864e5 && j.moved.recv === 1 && j.moved.res === 1 && j.hand.to === U.su.id && j.hand.own === 1 && dq <= 45 && audN2('hr_hand') === 2, 'H04 부서장이 후임 지정 → 퇴직일 0시부터 유효한 인계 · 수신 문서 · 예약은 바로 · 앞선 부재 위임은 대체', [s, g, j.moved, dq]);
  ck(sq.prepare(`SELECT owner FROM gw_recv WHERE id='rv1'`).get().owner === U.su.id && sq.prepare(`SELECT uid FROM res_books WHERE id='rb1'`).get().uid === U.su.id && sq.prepare(`SELECT uid FROM ctr_steps WHERE doc='ct1'`).get().uid === U.e1.id, 'H05 수신 문서 담당 · 예약은 후임으로 · 계약의 처리자는 변경하지 않음(지문 유지)');
  const c1 = cards(U.su.id, '[퇴직 인계]'), c2 = cards(U.e1.id, '[퇴직 인계]'); ck(c1.length === 1 && c1[0].ln.some(x => x.includes(ymd(25))) && c2.length === 2 && c2[1].ttl.includes('후임 하나'), 'H06 후임 · 본인에게 안내', [c1, c2]);
  await sync(U.su); const [x1] = await act(U.su, a1), todo = (await call(U.su, 'GET', 'apv/docs?box=todo'))[1]; ck([403, 404].includes(x1) && docSt(a1).cur === 1 && !cards(U.su.id).some(c => c.ckey && c.ckey.includes(':d:' + U.e1.id) && c.st === 'todo'), 'H07 퇴직일 전에는 후임이 대신 처리할 수 없음 · 요청 카드 없음', x1);
  const dm = (await call(U.e1, 'GET', 'apv/deleg'))[1], [d1, e1] = await call(U.e1, 'POST', 'apv/deleg', { to: '' }), [d2] = await call(U.e1, 'POST', 'apv/deleg', { to: U.dr.id, until: Date.now() + 864e5 }), g2 = sq.prepare(`SELECT * FROM apv_deleg WHERE uid=?`).get(U.e1.id);
  ck(dm.mine && dm.mine.hand === 1 && d1 === 409 && /퇴직 인계/.test(e1.err) && d2 === 409 && g2.to_uid === U.su.id && g2.until_t === HAND, 'H08 본인은 인계를 해제 · 변경할 수 없음', [dm.mine, d1, d2]);
  const th = await tasks(U.hd); ck(!th.hand.length, 'H09 인계를 지정하면 부서장 할 일에서 사라짐', th.hand); }

/* ── 5. 퇴직일: 후임이 대신 처리 ── */
{ sq.prepare(`UPDATE hr_moves SET d=? WHERE uid=? AND kind='out'`).run(ymd(0), U.e1.id); sq.prepare(`UPDATE apv_deleg SET from_t=? WHERE uid=?`).run(Date.now() - 1000, U.e1.id); T.G.hrDay = ''; const q0 = NQ; await sync(MK); const dq = NQ - q0, x = sq.prepare(`SELECT del FROM users WHERE id=?`).get(U.e1.id), g = sq.prepare(`SELECT * FROM apv_deleg WHERE uid=?`).get(U.e1.id);
  ck(x.del === 1 && g && g.to_uid === U.su.id && g.until_t === HAND && dq <= 50, 'H10 퇴직이 반영되어도 인계는 남음', [x, g, dq]);
  await sync(U.su); const cs = cards(U.su.id).filter(c => c.k === 'apv' && c.ckey && c.ckey.endsWith(':d:' + U.e1.id) && c.st === 'todo'), n = (await call(U.su, 'GET', 'sync?ev=0&cv=&idle=0'))[1];
  ck(cs.length === 1 && cs[0].doc === a1, 'H11 후임의 다음 동기화에서 대신 처리 요청 카드(지금 차례인 문서만 · 본인이 기안한 문서 제외)', cs.map(c => [c.doc, c.ckey]));
  const [s1, j1] = await act(U.su, a1), r = sq.prepare(`SELECT uid, st, act_uid FROM apv_acts WHERE doc=? AND no=1`).get(a1);
  ck(s1 === 200 && r.uid === U.e1.id && r.st === 'ok' && r.act_uid === U.su.id && docSt(a1).cur === 2, 'H12 후임이 퇴직자의 자리를 대신 승인 — 기록은 「퇴직자 자리 · 처리자 후임」', [s1, r]);
  const [s2] = await act(U.su, a3), [s3] = await act(U.dr, a1); ck(s2 === 403 && docSt(a3).st === 'run' && s3 !== 200, 'H13 후임이 기안한 문서는 대신 처리할 수 없음 · 다른 사람도 처리할 수 없음', [s2, s3]);
  await act(U.hd, a2); await sync(U.su); const [s4] = await act(U.su, a2); ck(docSt(a2).st === 'done' && s4 === 200, 'H14 뒤 단계에 있던 퇴직자의 차례도 그 단계가 오면 후임이 처리', [docSt(a2), s4]);
  const [s5] = await act(U.hd, a1); ck(s5 === 200 && docSt(a1).st === 'done', 'H15 다음 결재자는 그대로 진행'); }

/* ── 6. 이미 퇴직한 사람 · 지금부터 · 해제 · 이어 넘기기 ── */
{ const B1 = aid((await draft(U.dr, 'f_report', '보고 B1', LV, L(U.e3)))[1]), B2 = aid((await draft(U.dr, 'f_report', '보고 B2', LV, L(U.e3)))[1]);
  await call(U.hr, 'POST', 'hr/moves', { uid: U.e3.id, d: ymd(15), kind: 'out', chg: { otype: 'vol' } }); const [s, j] = await give(U.hd, U.e3.id, U.su.id, { from: 'now' }); await sync(U.su); const [s1] = await act(U.su, B1);
  ck(s === 200 && j.hand.from <= Date.now() && s1 === 200 && sq.prepare(`SELECT act_uid FROM apv_acts WHERE doc=?`).get(B1).act_uid === U.su.id && !sq.prepare(`SELECT del FROM users WHERE id=?`).get(U.e3.id).del, 'H16 「지금부터」로 지정하면 퇴직 전에도 후임이 대신 처리', [s, s1]);
  const [s2, j2] = await give(U.hd, U.e3.id, ''), [s3] = await act(U.su, B2), [s4] = await give(U.hd, U.e3.id, ''); await sync(U.su);
  ck(s2 === 200 && !j2.hand && [403, 404].includes(s3) && s4 === 409 && !cards(U.su.id).some(c => c.ckey === `apv:${B2}:1:d:${U.e3.id}` && c.st === 'todo'), 'H17 인계 해제 → 후임은 더 처리할 수 없고 요청 카드가 닫힘', [s2, s3, s4]);
  /* 후임(su)이 뒤에 퇴직 — su가 넘겨받은 e1의 자리(a3는 su 기안이라 남아 있음)도 새 후임으로 */
  await give(U.hd, U.e3.id, U.su.id, { from: 'now' }); await call(U.hr, 'POST', 'hr/moves', { uid: U.su.id, d: ymd(0), kind: 'out', chg: { otype: 'vol' } });
  const g1 = sq.prepare(`SELECT to_uid FROM apv_deleg WHERE uid=?`).get(U.e1.id), hv = (await hand(U.hd, U.su.id))[1]; ck(sq.prepare(`SELECT del FROM users WHERE id=?`).get(U.su.id).del === 1 && g1 && g1.to_uid === U.su.id && hv.got.length === 2 && hv.can === 1, 'H18 후임이 퇴직해도 넘겨받은 인계 줄은 남고, 인계 화면에 「넘겨받은 자리」로 보임', [g1, hv.got]);
  const [s5, j5] = await give(U.hd, U.su.id, U.s2.id); await sync(U.s2); const [s6] = await act(U.s2, a3), [s7] = await act(U.s2, B2);
  ck(s5 === 200 && sq.prepare(`SELECT to_uid FROM apv_deleg WHERE uid=?`).get(U.e1.id).to_uid === U.s2.id && sq.prepare(`SELECT to_uid FROM apv_deleg WHERE uid=?`).get(U.e3.id).to_uid === U.s2.id && s6 === 200 && s7 === 200 && docSt(a3).st === 'done', 'H19 새 후임을 지정하면 앞서 넘겨받은 자리도 함께 넘어가 막혀 있던 문서가 처리됨', [s5, s6, s7]); }

/* ── 7. 부서장이 퇴직 · 관리자 · 계정 삭제 ── */
{ const C1 = aid((await draft(U.dr, 'f_report', '보고 C1', LV, L(U.hd)))[1]); await call(U.hr, 'POST', 'hr/moves', { uid: U.hd.id, d: ymd(9), kind: 'out', chg: { otype: 'vol' } });
  const c = cards(U.hq.id, '[퇴직 인계]'), tq = await tasks(U.hq), [s0] = await give(U.hd, U.hd.id, U.s2.id), [s1] = await give(U.hq, U.hd.id, U.s2.id), [s2] = await give(MK, U.hd.id, U.ot.id);
  ck(c.length === 1 && tq.hand.some(x => x.uid === U.hd.id) && s0 === 404 && s1 === 200 && s2 === 200 && sq.prepare(`SELECT to_uid FROM apv_deleg WHERE uid=?`).get(U.hd.id).to_uid === U.ot.id, 'H20 부서장이 퇴직하면 본부장이 정함 · 본인은 못 함 · 관리자는 다른 본부 직원도 지정', [c.length, tq.hand, s0, s1, s2]);
  await call(MK, 'POST', `admin/users/${U.hd.id}/del`, {}); const g = sq.prepare(`SELECT to_uid, until_t FROM apv_deleg WHERE uid=?`).get(U.hd.id); await sync(U.ot); const [s3] = await act(U.ot, C1);
  ck(g && g.to_uid === U.ot.id && s3 === 200 && docSt(C1).st === 'done', 'H21 관리자가 계정을 삭제해도 인계는 남아 후임이 처리', [g, s3]);
  const [s4, j4] = await give(MK, U.e2.id, U.s2.id); ck(s4 === 409, 'H22 퇴직 발령이 없는 재직자는 인계할 수 없음(부재 위임을 씀)', [s4, j4]);
  const [, mj] = await call(U.hr, 'POST', 'hr/moves', { uid: U.e2.id, d: ymd(30), kind: 'out', chg: { otype: 'vol' } }), F1 = aid((await draft(U.dr, 'f_report', '보고 F1', LV, L(U.e2)))[1]); await give(MK, U.e2.id, U.s2.id, { from: 'now' }); await sync(U.s2); const k0 = cards(U.s2.id).filter(c => c.ckey === `apv:${F1}:1:d:${U.e2.id}` && c.st === 'todo').length;
  const [s5] = await call(U.hr, 'POST', `hr/moves/${mj.id}/del`, {}), [s6] = await act(U.s2, F1), dm = (await call(U.e2, 'GET', 'apv/deleg'))[1];
  ck(k0 === 1 && s5 === 200 && !sq.prepare(`SELECT 1 x FROM apv_deleg WHERE uid=?`).get(U.e2.id) && s6 !== 200 && !dm.mine && !cards(U.s2.id).some(c => c.ckey === `apv:${F1}:1:d:${U.e2.id}` && c.st === 'todo'), 'H22b 퇴직 발령을 취소하면 인계도 해제(재직자에게 끝나지 않는 위임이 남지 않음)', [k0, s5, s6, dm.mine]); }

/* ── 8. 기존 부재 위임은 그대로: 퇴직하면 끝남 ── */
{ const X = await mkUser('zx1', '위임 직원', '', true, '영업1팀'), Y = await mkUser('zx2', '대리 직원', '', true, '영업1팀'), E1 = aid((await draft(U.dr, 'f_report', '보고 E1', LV, L(X)))[1]);
  await call(X, 'POST', 'apv/deleg', { to: Y.id, until: Date.now() + 9 * 864e5 }); await sync(Y); const y0 = cards(Y.id).filter(c => c.st === 'todo').length; await call(U.hr, 'POST', 'hr/moves', { uid: X.id, d: ymd(0), kind: 'out', chg: { otype: 'vol' } }); await sync(Y); const [s1] = await act(Y, E1);
  ck(y0 === 1 && !sq.prepare(`SELECT 1 x FROM apv_deleg WHERE uid=?`).get(X.id) && [403, 404].includes(s1) && !cards(Y.id).some(c => c.st === 'todo'), 'H23 일반 부재 위임은 퇴직하면 사라지고 대리인은 처리할 수 없음(전과 같음)', [y0, s1]); }
/* 예정 인계 · 취소 · 조직 변경. 직전 시험의 영업기획팀장은 계정 삭제된 상태 */
{
  const out = (X, days) => call(U.hr, 'POST', 'hr/moves', { uid: X.id, d: ymd(days), kind: 'out', chg: { otype: 'vol' } });
  const cancel = id => call(U.hr, 'POST', 'hr/moves/' + id + '/del', {});
  const seat = X => sq.prepare('SELECT * FROM apv_deleg WHERE uid=?').get(X.id);
  const A = U.e2, B = U.s2, C = U.dr;
  ck(!cards(U.hh.id, '[퇴직 발령 초안]').length && cards(MK.id, '[퇴직 발령 초안]').some(c => c.op.id === U.hr.id), 'Q01 인사 담당 본인 초안은 조회만 하는 팀장 대신 편집 가능자에게');
  const [s, a] = await out(A, 20), [dup, d] = await out(A, 21);
  ck(s === 200 && dup === 409 && mvs(A.id).length === 1, 'Q02 직접 발령도 중복 퇴직 금지', [s, dup]);
  if (dup === 200) await cancel(d.id);
  const [hs, hv] = await hand(U.hq, A.id);
  ck(hs === 200 && hv.can && (await tasks(U.hq)).hand.some(h => h.uid === A.id), 'Q03 부서장 공석이면 본부장에게 인계 지정과 할 일', [hs, hv.can]);
  await give(MK, A.id, B.id);
  const start = seat(A).from_t, [, b] = await out(B, 5), [g] = await give(MK, B.id, C.id);
  ck(g === 200 && seat(A).to_uid === B.id && seat(A).from_t === start, 'Q04 후임의 미래 퇴직 인계가 앞 사람의 자리를 미리 변경하지 않음', [g]);
  await cancel(b.id);
  ck(!seat(B) && seat(A).to_uid === B.id && seat(A).from_t === start, 'Q05 후임의 퇴직 취소 때 원래 인계 그대로');
  await give(MK, A.id, B.id);
  const [, b2] = await out(B, 5); await give(MK, B.id, C.id);
  sq.prepare('UPDATE hr_moves SET d=? WHERE id=?').run(ymd(0), b2.id); T.G.hrDay = ''; await sync(MK);
  ck(seat(A).to_uid === C.id && seat(A).from_t === start, 'Q06 후임 퇴직 반영 때 새 후임으로, 앞 사람의 예정일은 보존');
  FAIL = /DELETE FROM apv_deleg/;
  const [cs] = await cancel(a.id); FAIL = null;
  ck(cs >= 400 && mvs(A.id).length === 1 && seat(A), 'Q07 인계 해제 실패 때 취소 전체 원복', cs);
  if (mvs(A.id).length) await cancel(a.id);
  sq.prepare('DELETE FROM apv_deleg WHERE uid=?').run(A.id);
  await out(A, 10);
  const batch = GDB.batch;
  GDB.batch = function(l) {
    if (l.some(q => q.sql.includes('INSERT INTO apv_deleg'))) {
      GDB.batch = batch;
      sq.prepare("DELETE FROM hr_moves WHERE uid=? AND kind='out'").run(A.id);
    }
    return batch.call(GDB, l);
  };
  const [rs] = await give(MK, A.id, C.id); GDB.batch = batch;
  ck(rs === 409 && !seat(A) && !mvs(A.id).length, 'Q08 발령 취소가 먼저 끝나면 인계 저장도 중단', rs);
  await out(A, 10); await give(MK, A.id, C.id);
  const V = await mkUser('zobv', '가상 위임자', '', true, '영업1팀');
  const [ds] = await call(V, 'POST', 'apv/deleg', { to: C.id, until: Date.now() + 864e5 });
  const rows = sq.prepare("SELECT lid,nm,dept,hq,ttl,part,stn FROM users WHERE del=0 AND bot=0 AND dept<>'' AND id NOT IN (?,?)").all(A.id, V.id);
  const [os] = await call(MK, 'POST', 'admin/org', { rows, retire: 1 }); await sync(C);
  ck(ds === 200 && os === 200 && n1('SELECT COUNT(*) n FROM users WHERE del=1 AND id IN (?,?)', A.id, V.id) === 2 &&
    seat(A).to_uid === C.id && !seat(V), 'Q09 조직도 퇴직 때 인계는 유지, 일반 위임은 제거', [ds, os, seat(V)?.ann]);
}
{
  // 인사 편집 범위 밖의 300건이 내 부서의 초안보다 앞서 들어온 경우
  sq.exec(`INSERT INTO users(id,nm,dept) WITH RECURSIVE a(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM a WHERE n<301)
    SELECT 'scope_'||n,'가상'||n,CASE WHEN n=301 THEN '영업1팀' ELSE '총무팀' END FROM a;
    INSERT INTO hr_moves(id,uid,d,kind,chg,applied,t)
    SELECT 'mv_'||id,id,'2030-01-01','out','{}',-2,CAST(substr(id,7) AS INTEGER) FROM users WHERE id GLOB 'scope_*';`);
  sq.prepare("INSERT INTO acl(id,sys,lvl,wk,who,scope) VALUES('scope_hr','hr',3,'u',?,'dept')").run(U.dr.id);
  const v = await tasks(U.dr);
  ck(v.drafts.length === 1 && v.drafts[0].uid === 'scope_301', 'Q10 편집 범위부터 적용한 뒤 초안 50건 표시', v.drafts.length);
  const X = await mkUser('zobctr', '가상 검토자', '', true, '영업1팀');
  for (let i=1; i<=11; i++) {
    sq.prepare("INSERT INTO ctr_docs(id,dno,ttl,body,st,cur,rev,by_uid,t,u) VALUES(?,?,?,'{}','run',1,1,?,?,?)").run('cx'+i, 'TEST-'+i, '모의', U.ow.id, tnow, tnow+i);
    sq.prepare("INSERT INTO ctr_steps(doc,no,kind,uid,st) VALUES(?,1,'sign',?,'wait')").run('cx'+i,X.id);
  }
  const [os] = await call(U.hr,'POST','hr/moves',{uid:X.id,d:ymd(5),kind:'out',chg:{otype:'vol'}});
  const sent = cards(U.ow.id,'[계약 처리 순서 확인]').filter(c => c.op.id.startsWith('cx'));
  ck(os === 200 && new Set(sent.map(c => c.op.id)).size === 11, 'Q11 열한 번째 진행 계약까지 기안자에게 안내', [os,sent.length]);
}
console.log(`\n== gapi_ob2: ${OKN} 통과 · ${BAD.length} 실패`, BAD.length ? BAD : ''); process.exit(BAD.length ? 1 : 0);
