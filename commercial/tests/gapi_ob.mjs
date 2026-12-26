// 3.151.0 입사 · 퇴직 자동화 1단계 — 입사 등록의 전자우편 · 회사 계정 연결 허용, 부서별 할 일 · 자동 완료 · 알림, 퇴직 때 연결 정리. 가상 IdP만 씀. 실행: node tests/gapi_ob.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_ob_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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

/* ══ 3.151.0 입사 · 퇴직 자동화 1단계 ══ */
const ymd = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), cards = uid => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND card LIKE '%"k":"hr"%' ORDER BY ev`).all('a:' + uid).map(r => JSON.parse(r.card)), allCards = () => n1(`SELECT COUNT(*) n FROM msgs WHERE card LIKE '%"k":"hr"%'`);
for (const [d, h] of [['인사팀', '경영지원본부'], ['총무팀', '경영지원본부'], ['정보시스템팀', '경영지원본부'], ['영업기획팀', '영업본부']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, del, u) VALUES(?,?,'',1,0,0) ON CONFLICT(nm) DO UPDATE SET del=0, hq=excluded.hq`).run(d, h);
const HR = await mkUser('hr1', '인사 담당', '', true, '인사팀'), IT = await mkUser('it1', '전산 팀장', '', true, '정보시스템팀'), IT2 = await mkUser('it2', '전산 사원', '', true, '정보시스템팀'), GA = await mkUser('ga1', '총무 담당', '', true, '총무팀'), SA = await mkUser('sa1', '영업 직원', '', true, '영업기획팀'), ITV = await mkUser('itv', '전산 조회', '', true, '정보시스템팀', 'V');
sq.prepare(`UPDATE depts SET head=? WHERE nm='정보시스템팀'`).run(IT.id); await call(MK, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: HR.id, scope: 'all' });
const join = (S, o) => call(S, 'POST', 'hr/join', Object.assign({ nm: '신입 하나', dept: '영업기획팀', join_d: ymd(3), ttl: '사원' }, o)), out = (S, uid, d, o) => call(S, 'POST', 'hr/moves', Object.assign({ uid, d, kind: 'out', chg: { otype: 'vol' }, note: '비밀 사유 메모' }, o)), tasks = async S => (await call(S, 'GET', 'hr/tasks'))[1], rowOf = (t, uid) => (t.rows || []).find(x => x.uid === uid);

/* ── 1. 입사 등록: 전자우편 · 회사 계정 연결 허용 ── */
let N1;
{ const q0 = NQ, [s, j] = await join(HR, { email: ' New.One@Corp.test ', pre: 1 }), dq = NQ - q0; N1 = { id: j.id, lid: j.lid }; const u = sq.prepare(`SELECT * FROM users WHERE id=?`).get(j.id), p = meta('sso:a:' + j.id);
  ck(s === 200 && j.pre === 1 && u.email === 'new.one@corp.test' && p && p.by === HR.id && audN('sso_allow') === 1, 'O01 전자우편과 함께 등록 → 직원 정보 저장 · 회사 계정 연결 허용 · 감사 기록', [s, j, u && u.email, p]);
  ck(dq <= 45, 'O02 등록 한 번의 D1 호출 수(무료 한도 50회 안)', dq);
  const b0 = n1(`SELECT COUNT(*) n FROM users`), w = async o => { const [a, b] = await join(HR, Object.assign({ nm: '안 됨' }, o)); return [a, (b.err || '').slice(0, 24)]; };
  const r1 = await w({ email: 'NEW.one@corp.test', pre: 1 }), r2 = await w({ email: 'not-mail' }), r3 = await w({ email: 'x@other.test', pre: 1 }), r4 = await w({ email: 'a b@corp.test' });
  ck(r1[0] === 409 && r2[0] === 400 && r3[0] === 400 && r4[0] === 400 && n1(`SELECT COUNT(*) n FROM users`) === b0 && cnt('sso:a:') === 1, 'O03 같은 전자우편(대소문자 무시) 409 · 형식 · 허용 도메인 밖 400 — 계정도 허용도 만들지 않음', [r1, r2, r3, r4]);
  const [s5, j5] = await join(HR, { nm: '밖 도메인', email: 'x@other.test' }), [s6, j6] = await join(HR, { nm: '메일 없음', pre: 1 }); ck(s5 === 200 && j5.pre === 0 && s6 === 200 && j6.pre === 0 && cnt('sso:a:') === 1, 'O04 허용을 켜지 않았거나 전자우편이 없으면 연결 허용 없이 등록', [j5, j6]);
  const R = await Promise.all([1, 2, 3].map(i => join(HR, { nm: '동시' + i, email: 'same@corp.test', pre: 1 }))); ck(R.filter(r => r[0] === 200).length === 1 && R.every(r => r[0] === 200 || r[0] === 409) && n1(`SELECT COUNT(*) n FROM users WHERE email='same@corp.test'`) === 1 && cnt('sso:a:') === 2, 'O05 같은 전자우편을 동시에 3번 → 한 명만', R.map(r => r[0]));
  { const b0 = GDB.batch; GDB.batch = function (l) { GDB.batch = b0; sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, email, del, bot, demo, ct, u) VALUES('race1','race1','먼저 온 사람','인사팀','E','race@corp.test',0,0,0,1,1)`).run(); return b0.call(GDB, l); };   // 확인과 저장 사이에 다른 사람이 같은 전자우편으로 들어온 경우
    const [a, z] = await join(HR, { nm: '늦은 사람', email: 'race@corp.test', pre: 1 }); GDB.batch = b0; ck(a === 409 && /전자우편/.test(z.err) && n1(`SELECT COUNT(*) n FROM users WHERE nm='늦은 사람'`) === 0 && cnt('sso:a:') === 2, 'O05b 확인 직후 같은 전자우편이 먼저 등록되면 저장 전체를 취소', [a, z]); }
  const [s7] = await join(SA, { nm: '몰래', email: 'z@corp.test', pre: 1 }); ck(s7 !== 200 && cnt('sso:a:') === 2, 'O06 인사 권한이 없으면 등록 · 허용 안 됨', s7);
  env = { GDB }; const [s8, j8] = await join(HR, { nm: '꺼진 사이트', email: 'off@corp.test', pre: 1 }); env = Object.assign({}, ENV0); ck(s8 === 200 && j8.pre === 0 && cnt('sso:a:') === 2, 'O07 통합 로그인이 꺼진 사이트: 전자우편만 저장', j8); }

/* ── 2. 부서별 할 일 · 알림 ── */
{ const a = cards(IT.id), b = cards(GA.id), t = await tasks(IT), g = await tasks(GA), v = await tasks(SA), x = rowOf(t, N1.id), all = JSON.stringify([a, b]);
  ck(a.some(c => c.ttl.includes('신입 하나') && c.op.pg === 'ob' && c.op.id === N1.id && c.ln.includes('업무 장비 지급')) && b.some(c => c.ln.includes('사원증 발급') && !c.ln.includes('업무 장비 지급')) && !cards(IT2.id).length && !cards(SA.id).length, 'O08 등록하면 맡은 부서의 부서장(없으면 부서원)에게만 카드', [a[0], b[0], cards(IT2.id).length]);
  ck(x && x.items.length === 2 && x.left === 2 && x.kind === 'join' && rowOf(g, N1.id).items.length === 1 && !v.rows.length && !/근로계약|급여 계좌|4대 보험/.test(JSON.stringify([t, g])), 'O09 할 일 목록: 내 부서가 맡은 항목만(인사가 맡은 항목은 안 보임) · 맡은 것이 없는 부서는 0건', [x, v]);
  const keys = Object.keys(x).sort().join(); ck(keys === 'd,dept,items,kind,left,nm,ttl,uid', 'O10 할 일에 나가는 값은 이름 · 부서 · 직급 · 날짜 · 항목뿐', keys);
  const P = (S, o) => call(S, 'POST', 'hr/tasks', Object.assign({ uid: N1.id, kind: 'join', item: '업무 장비 지급', on: 1 }, o)); const w0 = n1(`SELECT COUNT(*) n FROM hr_chk`);
  const bad = [await P(GA), await P(SA), await P(ITV), await P(IT, { item: '근로계약서 작성' }), await P(IT, { item: '없는 항목' }), await P(IT, { kind: 'out' }), await P(IT, { uid: 'nobody' }), await P(IT, { uid: SA.id }), await P(IT, { item: ['업무 장비 지급'] })].map(r => r[0]);
  ck(bad.join() === '404,404,403,404,404,404,404,404,404' && n1(`SELECT COUNT(*) n FROM hr_chk`) === w0, 'O11 다른 부서 · 조회 권한 · 남의 항목 · 대상 아닌 사람 → 거절 · 쓰기 0', bad);
  const [s1, j1] = await P(IT2), k = (await call(HR, 'GET', 'hr/chk?uid=' + N1.id))[1]; ck(s1 === 200 && j1.row.left === 1 && k.done.join['업무 장비 지급'].by === '전산 사원' && k.tpl.own.join['업무 장비 지급'] === '정보시스템팀', 'O12 같은 부서원이 완료 → 인사 화면에도 누가 했는지', [s1, j1]);
  const [s2, j2] = await P(IT, { on: 0 }); ck(s2 === 200 && j2.row.left === 2, 'O13 완료 취소', j2); await P(IT); }

/* ── 3. 첫 로그인: 자동 연결 · 자동 완료 ── */
{ const S = B(), r = await login(S, { sub: 'sub-new', email: 'new.one@corp.test' }), t = rowOf(await tasks(IT), N1.id), k = (await call(HR, 'GET', 'hr/chk?uid=' + N1.id))[1], it = '사내 계정(메일 · 그룹웨어) 만들기';
  ck(r.loc === '/' && await me(S) === 200 && t.left === 0 && t.items.find(i => i.item === it).auto === 1 && k.done.join[it].auto === 1, 'O14 회사 계정으로 첫 로그인 → 관리자 손 없이 연결 · 「사내 계정 만들기」 자동 완료', [r.loc, t]); N1.S = S;
  const st = (await call(HR, 'GET', 'hr/stats'))[1], q = (st.todo || []).find(x => x.uid === N1.id); ck(!q || q.done === 2, 'O15 인원 현황의 완료 수에 자동 완료 포함(입사일 전이면 목록에 없음)', q); }

/* ── 4. 퇴직 발령: 할 일 · 알림 · 사유 비공개 ── */
{ const n0 = cards(IT.id).length, q0 = NQ, [s, j] = await out(HR, N1.id, ymd(10)), dq = NQ - q0, c = cards(IT.id).slice(n0), t = rowOf(await tasks(IT), N1.id), txt = JSON.stringify([c, await tasks(IT), await tasks(GA), cards(GA.id)]);
  ck(s === 200 && j.applied === 0 && c.length === 1 && c[0].ttl.startsWith('[퇴직 할 일]') && t.kind === 'out' && t.d === ymd(10) && t.items.map(i => i.item).join() === '사내 계정 정지' && dq <= 45, 'O16 퇴직 발령을 등록하면 맡은 부서에 카드 · 할 일(입사 항목 대신 퇴직 항목)', [s, j, c, t, dq]);
  ck(!/비밀 사유|의원퇴직|vol|otype/.test(txt), 'O17 카드 · 할 일에 퇴직 사유 · 비고가 나가지 않음');
  const [d1] = await call(HR, 'POST', `hr/moves/${j.id}/del`, {}), t2 = rowOf(await tasks(IT), N1.id); ck(d1 === 200 && t2.kind === 'join', 'O18 발령을 취소하면 퇴직 할 일이 사라짐', t2);
  const n1c = allCards(), [s3, j3] = await out(HR, N1.id, ymd(10), { apv: 1 }); ck(s3 === 200 && j3.applied === -1 && allCards() === n1c && rowOf(await tasks(IT), N1.id).kind === 'join', 'O19 결재 대기 발령은 아직 알리지 않음'); await call(HR, 'POST', `hr/moves/${j3.id}/del`, {}); }

// 결재 대기 기간에는 인사 카드도 같은 공개 시점을 따른다.
{ const [,m] = await out(HR, N1.id, ymd(10), { apv: 1 });
  const mine = (await call(N1.S, 'GET', 'hr/emp'))[1], editor = (await call(HR, 'GET', 'hr/emp?uid=' + N1.id))[1];
  ck(m.applied === -1 && mine.moves?.every(x => x.id !== m.id) && editor.moves?.some(x => x.id === m.id), 'O37 퇴직 품의 중에는 인사 편집자만 대기 발령을 봄');
  await call(HR, 'POST', 'hr/moves/' + m.id + '/del', {});
}
// 입사와 퇴직이 함께 있으면 할 일 목록과 일일 알림 모두 퇴직 우선
{ const [,person] = await join(HR,{nm:'전환사례'}), [,m] = await out(HR, person.id, ymd(15)), n = cards(IT.id).length;
  sq.exec("DELETE FROM meta WHERE k='obday'"); T.G.hrDay = '';
  await call(MK, 'GET', 'sync?ev=0');
  ck(!cards(IT.id).slice(n).some(c => c.op.id === person.id || c.ln.some(l=>l.includes('전환사례'))), 'O38 화면에서 빠진 입사 건은 다시 알리지 않음');
  await call(HR, 'POST', 'hr/moves/' + m.id + '/del', {});
}

/* ── 5. 퇴직 반영: 회사 계정 연결 정리 · 재입사 ── */
{ const other = await mkUser('ot1', '다른 사람', 'other@corp.test', true, '영업기획팀'); await allow([other.id]); await login(B(), { sub: 'sub-other', email: 'other@corp.test' }); const l0 = cnt('sso:l:'), a0 = cnt('sso:a:');
  sq.prepare(`UPDATE hr_moves SET d=? WHERE uid=? AND kind='join'`).run(ymd(-5), N1.id); sq.prepare(`UPDATE hr_emp SET join_d=? WHERE uid=?`).run(ymd(-5), N1.id);   // 입사한 지 닷새 된 사람으로
  sq.prepare(`INSERT INTO meta(k, v) VALUES('ssox:p:zz', ?)`).run(JSON.stringify({ uid: N1.id, exp: Date.now() + 1e6 })); const [s, j] = await out(HR, N1.id, ymd(0));
  ck(s === 200 && j.applied === 1 && !meta('sso:l:u:' + N1.id) && !meta('sso:a:' + N1.id) && !meta('ssox:p:zz') && cnt('sso:l:') === l0 - 2 && !!meta('sso:l:u:' + other.id) && cnt('sso:a:') <= a0 && await me(N1.S) === 401, 'O20 퇴직이 반영되면 연결 · 사전 배정 · 인증 대기 삭제 · 로그인 끊김 · 다른 사람 연결은 그대로', [j, cnt('sso:l:'), l0]);
  const t = rowOf(await tasks(IT), N1.id); ck(t && t.kind === 'out' && t.left === 1 && !t.items[0].auto, 'O21 통합 로그인을 쓰면 「사내 계정 정지」는 자동으로 완료되지 않음(회사 계정 중지를 사람이 확인)', t);
  env = { GDB }; const t2 = rowOf(await tasks(IT), N1.id); env = Object.assign({}, ENV0); ck(t2.left === 0 && t2.items[0].auto === 1, 'O22 통합 로그인이 없으면 계정이 닫힌 것으로 자동 완료', t2);
  const [s3, j3] = await join(HR, { nm: '신입 하나', email: 'new.one@corp.test', pre: 1, join_d: ymd(0) }), S = B(), r = await login(S, { sub: 'sub-new', email: 'new.one@corp.test' }); ck(s3 === 200 && r.loc === '/' && meta('sso:l:u:' + j3.id), 'O23 같은 회사 계정으로 재입사 → 새 계정에 바로 연결', [s3, j3, r.loc]);
  await call(MK, 'POST', `admin/users/${j3.id}/del`, {}); ck(!meta('sso:l:u:' + j3.id) && cnt('sso:l:') === l0 - 2, 'O24 관리자가 계정을 삭제해도 연결 정리');
  const live = n1(`SELECT COUNT(*) n FROM meta WHERE k >= 'sso:l:u:' AND k < 'sso:l:u;' AND substr(k, 9) IN (SELECT id FROM users WHERE del=1)`); ck(live === 0, 'O25 삭제된 직원에게 남은 연결 0', live); }

// 담당 부서가 있는 자동 항목은 인사 체크리스트와 같은 기준
{ const orig = (await call(HR, 'GET', 'hr/chktpl'))[1].tpl, cfg = structuredClone(orig), item = '경력증명서 발급';
  cfg.own.out[item] = '총무팀'; await call(HR, 'POST', 'hr/chktpl', cfg);
  sq.prepare("INSERT INTO cert_reqs(id,uid,kind,st) VALUES('sample-career',?,'career','ok')").run(N1.id);
  const h = (await call(HR, 'GET', 'hr/chk?uid=' + N1.id))[1], a = rowOf(await tasks(GA), N1.id);
  ck(h.done.out[item]?.auto === 1 && a.items.some(i=>i.item===item && i.auto && i.done), 'O39 발급 완료를 인사와 담당 부서에 같이 표시');
  await call(HR, 'POST', 'hr/chktpl', orig);
}

{ const [s, j] = await out(HR, IT2.id, ymd(20)), c0 = cards(IT2.id).length, [a] = await call(IT2, 'POST', 'hr/tasks', { uid: IT2.id, kind: 'out', item: '사내 계정 정지', on: 1 }), mine = rowOf(await tasks(IT2), IT2.id), [b] = await call(IT, 'POST', 'hr/tasks', { uid: IT2.id, kind: 'out', item: '사내 계정 정지', on: 1 });
  ck(s === 200 && a === 404 && !mine && c0 === 0 && b === 200, 'O25b 본인의 퇴직 할 일은 본인에게 보이지 않고 완료도 못 함 · 같은 부서 다른 사람은 가능', [s, a, mine, c0, b]); await call(HR, 'POST', `hr/moves/${j.id}/del`, {}); }

/* ── 6. 하루 한 번 모아서 알림 ── */
{ sq.prepare(`DELETE FROM meta WHERE k='obday'`).run(); const tick = async () => { T.G.hrDay = ''; return call(MK, 'GET', 'sync?ev=0&cv=&idle=0'); }, sum = uid => cards(uid).filter(c => c.ttl.startsWith('[입퇴사 할 일]'));
  await join(HR, { nm: '사흘 뒤', join_d: ymd(3) }); await join(HR, { nm: '나흘 뒤', join_d: ymd(4) }); const a0 = sum(IT.id).length; await tick(); const c = sum(IT.id).slice(a0);
  ck(c.length === 1 && c[0].ln.some(x => x.includes('사흘 뒤') && x.includes('외 1건')), 'O26 3일 전 · 당일 · 3일 뒤인 사람만 모아서 한 장', c);
  ck(!JSON.stringify(c).includes('나흘 뒤') && sq.prepare(`SELECT v FROM meta WHERE k='obday'`).get().v === ymd(0), 'O27 그 밖의 날짜는 넣지 않음 · 보낸 날 기록');
  await tick(); await tick(); ck(sum(IT.id).length === a0 + 1, 'O28 같은 날 다시 동기화해도 두 번 보내지 않음');
  sq.prepare(`DELETE FROM meta WHERE k='obday'`).run(); const b0 = sum(IT.id).length; await Promise.all([1, 2, 3, 4].map(() => tick())); ck(sum(IT.id).length === b0 + 1, 'O29 여러 요청이 동시에 와도 한 번만', sum(IT.id).length - b0);
  { sq.prepare(`DELETE FROM meta WHERE k='obday'`).run(); const e0 = sum(IT.id).length, b1 = GDB.batch; GDB.batch = function (l) { GDB.batch = b1; sq.prepare(`INSERT INTO meta(k, v) VALUES('obday', ?)`).run(ymd(0)); return b1.call(GDB, l); }; await tick(); GDB.batch = b1; ck(sum(IT.id).length === e0, 'O29b 저장 직전에 다른 요청이 먼저 보냈으면 보내지 않음', sum(IT.id).length - e0); }
  { sq.exec("DELETE FROM meta WHERE k='obday'"); const n = sum(IT.id).length;
    FAIL=/INSERT INTO msgs/; const [status] = await tick(); FAIL=null;
    const rolled = !n1("SELECT COUNT(*) n FROM meta WHERE k='obday'") && sum(IT.id).length === n;
    await call(MK,'GET','sync?ev=0'); await call(MK,'GET','sync?ev=0');
    ck(status===200 && rolled && sum(IT.id).length===n+1, 'O40 알림 저장 실패 직후 같은 프로세스의 다음 동기화에서 한 번만 복구');
  }
  sq.prepare(`UPDATE meta SET v=? WHERE k='obday'`).run(ymd(-1)); for (const x of (await tasks(IT)).rows) for (const i of x.items) if (!i.done) await call(IT, 'POST', 'hr/tasks', { uid: x.uid, kind: x.kind, item: i.item, on: 1 }); const d0 = sum(IT.id).length; await tick(); ck(sum(IT.id).length === d0 && (await tasks(IT)).left === 0, 'O30 남은 일이 없으면 보내지 않음'); }

/* ── 7. 항목 편집: 맡는 부서 · 자동 완료 ── */
{ const g = (await call(HR, 'GET', 'hr/chktpl'))[1].tpl, [s0, j0] = await call(HR, 'POST', 'hr/chktpl', { join: g.join.concat(['주차 등록']), out: g.out }); ck(s0 === 200 && j0.tpl.own.join['업무 장비 지급'] === '정보시스템팀' && !j0.tpl.own.join['주차 등록'] && j0.tpl.auto.out['경력증명서 발급'] === 'cert', 'O31 맡는 부서를 보내지 않은 저장(예전 화면)은 지금 값 유지', j0.tpl && j0.tpl.own);
  const own = { join: { '주차 등록': '총무팀', '업무 장비 지급': '총무팀' }, out: {} }, [s1, j1] = await call(HR, 'POST', 'hr/chktpl', { join: ['주차 등록', '업무 장비 지급'], out: g.out, own, auto: { join: { '주차 등록': 'cert' }, out: { '사내 계정 정지': 'off' } } });
  ck(s1 === 200 && j1.tpl.own.join['주차 등록'] === '총무팀' && !Object.keys(j1.tpl.auto.join).length && j1.tpl.auto.out['사내 계정 정지'] === 'off' && (await tasks(IT)).rows.every(x => x.kind === 'out' ? 0 : 1) && (await tasks(GA)).rows.some(x => x.items.some(i => i.item === '주차 등록')), 'O32 맡는 부서를 변경하면 할 일도 그 부서로 · 맞지 않는 자동 완료 값은 버림', j1.tpl);
  const [s2, j2] = await call(HR, 'POST', 'hr/chktpl', { join: ['가'], out: [], own: { join: { 가: '없는 부서' }, out: {} } }), [s3] = await call(SA, 'POST', 'hr/chktpl', { join: ['가'], out: [] }), [s4, j4] = await call(HR, 'POST', 'hr/chktpl', { join: ['constructor', '__proto__', 'toString'], out: ['constructor'] }), t4 = await tasks(GA);
  ck(s2 === 400 && /없는 부서/.test(j2.err) && s3 === 404 && s4 === 200 && !Object.keys(j4.tpl.own.join).length && t4.rows.length === 0, 'O33 없는 부서 400 · 권한 밖 404 · 특이한 항목 이름에도 맡는 부서가 생기지 않음', [s2, s3, s4, j4.tpl]);
  await call(HR, 'POST', 'hr/chktpl', { join: g.join, out: g.out, own: g.own, auto: g.auto }); }

// 19개 부서가 한 항목씩 담당
{ const g = (await call(HR,'GET','hr/chktpl'))[1].tpl, cfg = {join:[],out:[],own:{join:{}}}, owners=[];
  for(let i=0;i<19;i++){
    const d='가상부서'+i, id='ob-owner'+i, item='항목'+i;
    sq.prepare("INSERT INTO depts(nm,hq,head,del) VALUES(?,'',?,0)").run(d,id);
    sq.prepare("INSERT INTO users(id,nm,dept,role) VALUES(?,?,?,'E')").run(id,id,d);
    cfg.join.push(item); cfg.own.join[item]=d; owners.push(id);
  }
  await call(HR,'POST','hr/chktpl',cfg); const [s] = await join(HR,{nm:'배정시험'});
  const reached = () => owners.filter(uid=>cards(uid).length).length, a = reached();
  sq.exec("DELETE FROM meta WHERE k='obday'"); T.G.hrDay='';
  const q=NQ; await call(MK,'GET','sync?ev=0'); const dq=NQ-q;
  const b=owners.filter(uid=>cards(uid).some(c=>c.ttl.startsWith('[입퇴사 할 일]'))).length;
  ck(s===200 && a===19 && b===19 && dq<=50,'O41 담당 19개 부서 모두 즉시 및 일일 알림',[a,b,dq]);
  await call(HR,'POST','hr/chktpl',g);
}
/* ── 8. 받을 사람이 없는 부서 · 많은 인원 ── */
{ sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(GA.id); const [s, j] = await join(HR, { nm: '받을 사람' }); sq.prepare(`UPDATE users SET del=0 WHERE id=?`).run(GA.id); ck(s === 200 && j.noown.join() === '총무팀', 'O34 받을 사람이 없는 부서는 인사에 알려 줌', j.noown);
  const before = (await tasks(IT)).left;
  const iu = sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot, demo, ct, u, must_change) VALUES(?,?,?,'영업기획팀','E',0,0,0,1,1,1)`), im = sq.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,'join','{}','',?,1,1,1)`); for (let i = 0; i < 500; i++) { iu.run('mm' + i, 'mm' + i, '많은' + i); im.run('mv' + i, 'mm' + i, ymd(3), HR.id); }
  let q0 = NQ; const t = await tasks(IT), dq1 = NQ - q0; sq.prepare(`UPDATE meta SET v=? WHERE k='obday'`).run(ymd(-1)); T.G.hrDay = ''; q0 = NQ; await call(MK, 'GET', 'sync?ev=0&cv=&idle=0'); const dq2 = NQ - q0, last = cards(IT.id).at(-1);
  ck(t.left===before+1000, 'O42 500명 × 두 항목 전체 집계',[before,t.left]);
  ck(t.rows.length === 200 && t.left >= 700 && dq1 <= 12 && dq2 <= 45 && last.ln.length === 5 && /외 \d+명/.test(last.ln[4]), 'O35 500명이 같은 날 입사해도 목록 200줄 · 카드 5줄 · D1 호출 한도 안', [t.rows.length, t.left, dq1, dq2, last]); }
/* ── 9. 알림이 실패해도 등록은 남음 ── */
{ FAIL = /INSERT INTO msgs.*SELECT|INSERT INTO msgs/; const [s, j] = await join(HR, { nm: '알림 실패' }); FAIL = null; ck(s === 200 && j.id && sq.prepare(`SELECT 1 x FROM users WHERE id=?`).get(j.id), 'O36 알림 저장이 실패해도 입사 등록은 그대로', [s, j]); }
// 입사 본체와 필수 감사 기록을 함께 저장
{ const n=n1('SELECT COUNT(*) n FROM users'); FAIL=/INSERT INTO audit/;
  const [status]=await join(HR,{nm:'감사저장시험'}); FAIL=null;
  ck(status!==200 && n1('SELECT COUNT(*) n FROM users')===n,'O43 감사 실패 시 입사 자료도 원복');
}
// 다음 영업일의 발령 반영과 조직도 일괄 퇴직. 실제 계정 대신 시험용 직원 세 명만 대조한다.
{ const a=await mkUser('ob-day','가상일일','day@corp.test',true,'인사팀'), b=await mkUser('ob-org','가상조직','org@corp.test',true,'인사팀'), c=await mkUser('ob-stay','가상재직','stay@corp.test',true,'인사팀');
  await allow([a.id,b.id,c.id]);
  for(const [user,name] of [[a,'day'],[b,'org'],[c,'stay']]){
    await login(B(),{sub:'sample-'+name,email:name+'@corp.test'});
    if(!meta('sso:l:u:'+user.id)||!sessN(user.id)) throw Error('가상 직원 초기 상태 불일치');
  }
  const gone = x=> !meta('sso:l:u:'+x.id) && !sessN(x.id) &&
    !n1("SELECT COUNT(*) n FROM meta WHERE k GLOB 'sso:l:s:*' AND json_extract(v,'$.uid')=?",x.id);
  const kept = x=> !!meta('sso:l:u:'+x.id) && sessN(x.id)>0;
  const [s,m]=await out(HR,a.id,ymd(1));
  sq.prepare('UPDATE hr_moves SET d=? WHERE id=?').run(ymd(0),m.id);
  sq.exec("DELETE FROM meta WHERE k='obday'"); T.G.hrDay='';
  const q=NQ,[sync]=await call(MK,'GET','sync?ev=0'),dq=NQ-q;
  ck(s===200 && sync===200 && dq<=50 && gone(a) && kept(b) && kept(c),'O44 일일 반영은 해당 퇴직자만 정리');
  const rows=sq.prepare("SELECT lid,nm,dept,hq,ttl,part,stn FROM users WHERE del=0 AND bot=0 AND id<>? AND lid IS NOT NULL AND dept<>''").all(b.id);
  const [r]=await call(MK,'POST','admin/org',{rows,retire:1});
  ck(r===200 && gone(b) && kept(c),'O45 조직도에서 빠진 퇴직자만 정리');
}
console.log(`\n== gapi_ob: ${OKN} 통과 · ${BAD.length} 실패`, BAD.length ? BAD : ''); process.exit(BAD.length ? 1 : 0);
