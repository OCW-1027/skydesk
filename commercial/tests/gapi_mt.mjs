// 3.159.0 회의체 관리 · 3.160.0 자료 · 홈 일정 · 결재 연결: 주기 계산 · 자동 예정 · 비정기 · 권한 · 안건/조치 저장 · 이어지는 조치 · 참석 서명 · 확정/해제/취소 · 동시 처리 · 알림. 가상 직원 · 가상 회사만
import { SIGP } from './sig_png.mjs';
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_mt_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
const OW = await mk('ow1', '담당', '나리타지점'), TM = await mk('tm1', '같은 부서', '나리타지점'), ME = await mk('me1', '참석 직원', '화물팀'), OT = await mk('ot1', '다른 부서', '객실팀'), W2 = await mk('w21', '새 담당', '정비팀');
for (const [U, d] of [[OW, '나리타지점'], [TM, '나리타지점'], [ME, '화물팀'], [OT, '객실팀'], [W2, '정비팀']]) sq.prepare(`UPDATE users SET dept=? WHERE id=?`).run(d, U.id);
const G1 = (U, p) => call(U, 'GET', p), P1 = (U, p, o) => call(U, 'POST', p, o || {}), NX = T.mtNext, wdOf = d => new Date(d + 'T00:00:00Z').getUTCDay(); let s, j, r;
/* 1. 주기 */
ck(NX('w', { wd: 3 }, '2027-01-04') === '2027-01-06' && NX('w', { wd: 1 }, '2027-01-04') === '2027-01-04', 'M01 매주'); ck(NX('b', { a: '2027-01-06' }, '2027-01-01') === '2027-01-06' && NX('b', { a: '2027-01-06' }, '2027-01-07') === '2027-01-20' && NX('b', { a: '2027-01-06' }, '2027-01-20') === '2027-01-20', 'M02 격주');
ck(NX('m', { by: 'nth', nth: 2, wd: 3 }, '2027-01-01') === '2027-01-13' && NX('m', { by: 'nth', nth: 2, wd: 3 }, '2027-01-14') === '2027-02-10' && NX('m', { by: 'nth', nth: 5, wd: 5 }, '2027-01-01') === '2027-01-29' && NX('m', { by: 'nth', nth: 1, wd: 5 }, '2027-01-01') === '2027-01-01' && NX('m', { by: 'nth', nth: 4, wd: 0 }, '2027-02-01') === '2027-02-28', 'M03 매월 몇째 요일 · 마지막 요일');
ck(NX('m', { by: 'dom', dom: 31 }, '2027-02-01') === '2027-02-28' && NX('m', { by: 'dom', dom: 31 }, '2028-02-01') === '2028-02-29' && NX('m', { by: 'dom', dom: 15 }, '2026-12-16') === '2027-01-15', 'M04 매월 날짜 · 없는 달은 말일 · 해 넘김');
ck(NX('q', { m0: 2, by: 'dom', dom: 10 }, '2027-03-01') === '2027-05-10' && NX('q', { m0: 11, by: 'dom', dom: 10 }, '2027-01-01') === '2027-02-10' && NX('h', { m0: 3, by: 'dom', dom: 1 }, '2027-03-02') === '2027-09-01' && NX('y', { m0: 9, by: 'dom', dom: 1 }, '2027-09-02') === '2028-09-01' && NX('n', {}, '2027-01-01') === '', 'M05 분기 · 반기 · 매년 · 비정기');
/* 2. 등록 */
const BD = o => Object.assign({ cls: 'ho', nm: '(가상) 하늘조업 월간 회의', stn: 'nrt', co: '(가상) 하늘조업', area: ['pax', 'ramp'], cyc: 'w', rule: { wd: wdOf(days(TD, 3)) }, tm: '14:00', dur: 60, place: '회의실 A', own: OW.id, mem: [ME.id], ext: [{ nm: '가상 다나카', org: '하늘조업 여객부', ttl: '부장' }], ag: ['정시 출발', '안전'], memo: '' }, o);
for (const [o, n] of [[{ nm: '' }, '이름'], [{ cls: 'zz' }, '구분'], [{ cyc: 'm', rule: { by: 'nth', nth: 9, wd: 1 } }, '주기 값'], [{ cyc: 'q', rule: { by: 'dom', dom: 3 } }, '기준 달'], [{ tm: '25:00' }, '시각'], [{ mem: ['none'] }, '없는 직원'], [{ own: 'none' }, '없는 담당자']]) ck((await P1(OW, 'mt/body', BD(o)))[0] === 400, 'M06 등록 확인 — ' + n);
[s, j] = await P1(OW, 'mt/body', BD()); const B1id = j.id; ck(s === 200 && B1id, 'M07 회의체 등록', j); let M = sq.prepare(`SELECT * FROM mt_meet WHERE body=? ORDER BY d`).all(B1id); ck(M.length === 2 && M[0].sd === days(TD, 3) && M[1].sd === days(TD, 10) && M.every(x => x.kind === 'reg' && x.wr === OW.id && x.by_uid === 'sys'), 'M08 14일 앞까지 자동 예정', M.map(x => x.sd));
let A = sq.prepare(`SELECT * FROM mt_att WHERE meet=? ORDER BY no`).all(M[0].id); ck(A.map(a => a.nm).join() === '담당,참석 직원,가상 다나카' && A[1].org === '화물팀' && JSON.parse(M[0].ag).map(a => a.t).join() === '정시 출발,안전', 'M09 참석자 · 기본 안건이 채워짐', A); ck(!notes(OW, /회의 예정/).length, 'M10 방금 등록한 담당자에게는 알리지 않음');
T.G.hrDay = ''; await Promise.all([G1(OT, 'sync?ev=0'), G1(TM, 'sync?ev=0')]); T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); ck(n1(`SELECT COUNT(*) n FROM mt_meet WHERE body=?`, B1id) === 2, 'M11 날마다 일을 겹쳐 돌려도 늘지 않음');
[s, j] = await P1(TM, 'mt/body', BD({ nm: '분야별', area: ['pax', 'cargo', 'mx'], own: W2.id, split: [{ a: 'pax', nm: '분야별 · 여객' }, { a: 'cargo', nm: '분야별 · 화물' }, { a: 'mx', nm: '분야별 · 정비' }] })); ck(s === 200 && j.ids.length === 3 && sq.prepare(`SELECT area FROM mt_body WHERE id=?`).get(j.ids[1]).area === '["cargo"]' && notes(W2, /회의 예정/).length === 6, 'M12 분야마다 따로 등록 · 다른 담당자에게는 알림', [j, notes(W2, /회의 예정/).length]);
/* 3. 권한 */
ck((await G1(OT, 'mt/body/' + B1id))[0] === 404 && (await G1(OT, 'mt/meet/' + M[0].id))[0] === 404 && !(await G1(OT, 'mt/home'))[1].bodies.length, 'M13 관계없는 직원은 볼 수 없음'); for (const [U, n] of [[TM, '같은 부서'], [ME, '고정 참석자']]) ck((await G1(U, 'mt/body/' + B1id))[1].body.can === 0 && (await G1(U, 'mt/meet/' + M[0].id))[1].can.w === 0 && (await P1(U, 'mt/body', BD({ id: B1id, rev: 1 })))[0] === 404 && (await P1(U, `mt/meet/${M[0].id}/save`, { rev: 1 }))[0] === 404 && (await P1(U, 'mt/new', { body: B1id, d: TD }))[0] === 404, 'M14 읽기만 — ' + n); ck((await G1(MK, 'mt/meet/' + M[0].id))[1].can.w === 1, 'M15 관리자는 수정 가능');
/* 4. 비정기 회의 · 저장 */
ck((await P1(OW, 'mt/new', { body: B1id, d: 'x' }))[0] === 400, 'M16 날짜 필요'); [s, j] = await P1(OW, 'mt/new', { body: B1id, d: TD, ttl: '긴급 회의', tm: '09:30' }); const X = j.id; ck(s === 200 && sq.prepare(`SELECT kind FROM mt_meet WHERE id=?`).get(X).kind === 'adhoc', 'M17 비정기 회의'); const D = async (U = OW, id = X) => (await G1(U, 'mt/meet/' + id))[1];
j = await D(); const AG = [{ t: '정시 출발', n: '지연 3건', c: '탑승 시작 5분 앞당김' }, { t: '안전', n: '', c: '' }]; const act = (txt, o) => Object.assign({ id: '', txt, uid: '', who: '', due: '' }, o); [s, r] = await P1(OW, `mt/meet/${X}/save`, { rev: j.meet.rev, ag: AG, note: '기타', acts: [act('탑승 안내 방송 문안', { uid: ME.id, due: days(TD, -1) }), act('램프 표지 교체', { who: '하늘조업 램프', due: days(TD, 5) }), act('  ')] }); ck(s === 200 && r.rev === j.meet.rev + 1, 'M18 저장', r); j = await D(); ck(j.acts.length === 2 && j.acts[0].who === '참석 직원' && j.meet.ag[0].c === '탑승 시작 5분 앞당김' && j.meet.note === '기타', 'M19 저장한 내용', j.acts);
ck((await P1(OW, `mt/meet/${X}/save`, { rev: 1, ag: [] }))[0] === 409 && (await D()).meet.ag.length === 2, 'M20 옛 판으로 저장하면 거절'); { const v = (await D()).meet.rev, p = await together(/UPDATE mt_meet SET d=/, () => P1(OW, `mt/meet/${X}/save`, { rev: v, note: '가' }), () => P1(MK, `mt/meet/${X}/save`, { rev: v, note: '나' })); ck(p.map(z => z[0]).sort().join() === '200,409', 'M21 동시에 저장하면 한 건만', p.map(z => z[0])); }
ck((await P1(OW, `mt/meet/${X}/save`, { rev: (await D()).meet.rev, acts: [act('x', { due: '2027-13-01' })] }))[0] === 400 && (await P1(OW, `mt/meet/${X}/save`, { rev: (await D()).meet.rev, acts: [act('x', { uid: 'none' })] }))[0] === 400 && (await D()).acts.length === 2, 'M22 조치의 기한 · 담당 확인'); ck((await D()).meet.note !== undefined && (await P1(OW, `mt/meet/${X}/save`, { rev: (await D()).meet.rev, tm: '10:00' }))[0] === 200 && (await D()).acts.length === 2 && (await D()).meet.ag.length === 2, 'M23 보내지 않은 칸은 그대로');
/* 5. 조치 알림 · 완료 · 이어짐 */
T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); ck(notes(ME, /조치 기한/).length === 1, 'M24 기한이 된 조치는 담당자에게 한 번', notes(ME, /조치 기한/)); j = await D(ME); const a1 = j.acts.find(a => a.uid === ME.id), a2 = j.acts.find(a => !a.uid); ck(a1.can === 1 && a2.can === 0 && (await P1(ME, 'mt/act/st', { id: a2.id, st: 'done' }))[0] === 404 && (await P1(TM, 'mt/act/st', { id: a1.id, st: 'done' }))[0] === 404, 'M25 담당한 조치만 완료 처리');
j = await D(OW, M[0].id); ck(j.prev.map(a => a.id).sort().join() === [a1.id, a2.id].sort().join(), 'M26 끝나지 않은 조치는 다음 회의에 나옴', j.prev); ck(!(await D(OW, X)).prev.length, 'M27 같은 회의에는 두 번 나오지 않음'); { const p = await together(/UPDATE mt_act SET st='done'/, () => P1(ME, 'mt/act/st', { id: a1.id, st: 'done', note: '문안 확정', meet: M[0].id })); ck(p.map(z => z[0]).sort().join() === '200,409', 'M28 동시에 완료해도 한 번', p.map(z => z[0])); } j = await D(OW, M[0].id); ck(j.prev.find(a => a.id === a1.id).st === 'done' && (await D(OW, M[1].id)).prev.every(a => a.id !== a1.id), 'M29 확인한 회의에는 완료로 남고 그다음 회의에는 나오지 않음');
ck((await P1(OW, `mt/meet/${X}/save`, { rev: (await D()).meet.rev, acts: [{ id: a2.id, txt: a2.txt, uid: '', who: a2.who, due: a2.due }] }))[0] === 409, 'M30 완료한 조치는 삭제할 수 없음'); ck((await P1(ME, 'mt/act/st', { id: a1.id, st: 'open' }))[0] === 200 && (await P1(ME, 'mt/act/st', { id: a1.id, st: 'done' }))[0] === 200, 'M31 완료 취소');
/* 6. 참석자 · 서명 */
ck((await P1(OW, `mt/meet/${M[0].id}/sign`, { no: 1, img: SIGP }))[0] === 409, 'M32 회의 전에는 서명 못 받음'); j = await D(); const no = n => j.att.find(a => a.nm === n).no, rows = async () => (await D()).att.map(a => ({ no: a.no, uid: a.uid, nm: a.nm, org: a.org, ttl: a.ttl, st: a.st }));
ck((await P1(ME, `mt/meet/${X}/sign`, { no: no('가상 다나카'), img: SIGP }))[0] === 404 && (await P1(TM, `mt/meet/${X}/sign`, { no: no('참석 직원'), img: SIGP }))[0] === 404 && (await P1(OW, `mt/meet/${X}/sign`, { no: no('가상 다나카'), img: 'AAAA' }))[0] === 400, 'M33 남의 서명 · 잘못된 그림 거절'); ck((await P1(ME, `mt/meet/${X}/sign`, { no: no('참석 직원'), img: SIGP }))[0] === 200, 'M34 본인 계정에서 서명'); { const p = await together(/UPDATE mt_att SET sig=/, () => P1(OW, `mt/meet/${X}/sign`, { no: no('가상 다나카'), img: SIGP })); ck(p.map(z => z[0]).sort().join() === '200,409', 'M35 담당자 기기에서 외부 참석자 서명 · 겹쳐도 한 번'); }
j = await D(); ck(j.att.find(a => a.nm === '가상 다나카').dev === 1 && j.att.find(a => a.nm === '참석 직원').dev === 0 && j.att.filter(a => a.sT).every(a => a.st === 'yes' && a.img === SIGP), 'M36 어디서 서명했는지 남음'); { const R = (await rows()).filter(a => a.nm !== '가상 다나카'); ck((await P1(OW, `mt/meet/${X}/att`, { rev: j.meet.rev, rows: R }))[0] === 409, 'M37 서명한 사람은 명단에서 제외할 수 없음'); const R2 = await rows(); R2.find(a => a.nm === '가상 다나카').nm = '변경한 이름'; R2.find(a => a.nm === '담당').st = 'yes'; R2.push({ nm: '가상 사토', org: '하늘조업 램프부' }); [s] = await P1(OW, `mt/meet/${X}/att`, { rev: j.meet.rev, rows: R2 }); j = await D(); ck(s === 200 && j.att.some(a => a.nm === '가상 다나카' && a.sT) && !j.att.some(a => a.nm === '변경한 이름') && j.att.length === 4 && j.att[3].nm === '가상 사토', 'M38 서명한 줄은 그대로 · 새 참석자 추가', j.att.map(a => a.nm)); ck((await P1(OW, `mt/meet/${X}/att`, { rev: j.meet.rev, rows: [{ uid: ME.id }, { uid: ME.id }] }))[0] === 400, 'M39 같은 직원 두 번 거절'); }
{ const v = (await D()).meet.rev, R = await rows(), p = await together(/UPDATE mt_att SET sig=|UPDATE mt_meet SET rev=rev\+1/, () => P1(OW, `mt/meet/${X}/att`, { rev: v, rows: R }), () => P1(OW, `mt/meet/${X}/sign`, { no: 4, img: SIGP })); j = await D(); const z = j.att.find(a => a.no === 4); ck(p[1][0] !== 200 || z.sT, 'M40 명단 저장과 서명이 겹쳐도 받은 서명이 사라지지 않음', [p.map(q => q[0]), !!z.sT]); }
ck((await P1(OW, `mt/meet/${X}/save`, { rev: (await D()).meet.rev, d: days(TD, 1) }))[0] === 409, 'M41 서명을 받은 회의는 앞날로 옮길 수 없음'); ck((await P1(OW, `mt/meet/${X}/unsign`, { no: no('참석 직원') }))[0] === 400 && (await P1(ME, `mt/meet/${X}/unsign`, { no: no('참석 직원'), why: '다시 서명' }))[0] === 200 && (await P1(ME, `mt/meet/${X}/sign`, { no: no('참석 직원'), img: SIGP }))[0] === 200, 'M42 사유를 남기고 다시 서명');
/* 7. 확정 */
ck((await P1(OW, `mt/meet/${M[0].id}/fin`, { rev: (await D(OW, M[0].id)).meet.rev }))[0] === 409, 'M43 회의 전에는 확정 못 함'); { const y = (await P1(OW, 'mt/new', { body: B1id, d: TD }))[1].id, v = async () => (await D(OW, y)).meet.rev; ck((await P1(OW, `mt/meet/${y}/fin`, { rev: await v() }))[0] === 400, 'M44 참석자 표시가 없으면 확정 못 함'); const R = (await D(OW, y)).att.map(a => ({ no: a.no, uid: a.uid, nm: a.nm, org: a.org, ttl: a.ttl, st: 'yes' })); await P1(OW, `mt/meet/${y}/att`, { rev: await v(), rows: R }); ck((await P1(OW, `mt/meet/${y}/fin`, { rev: await v() }))[0] === 400, 'M45 내용이 없으면 확정 못 함'); ck((await P1(OW, `mt/meet/${y}/cancel`, { why: '' }))[0] === 400 && (await P1(OW, `mt/meet/${y}/cancel`, { why: '연기' }))[0] === 200 && (await P1(OW, `mt/meet/${y}/save`, { rev: await v() }))[0] === 409 && (await P1(OW, `mt/meet/${y}/open`, { why: '다시 진행' }))[0] === 200, 'M46 취소와 되돌리기'); }
j = await D(); { const v = j.meet.rev, p = await together(/UPDATE mt_meet SET d=/, () => P1(OW, `mt/meet/${X}/fin`, { rev: v, ag: AG, acts: j.acts.map(a => ({ id: a.id, txt: a.txt, uid: a.uid, who: a.who, due: a.due })).concat(act('다음 달 점검 일정', { uid: ME.id, due: days(TD, 20) })) }), () => P1(OW, `mt/meet/${X}/save`, { rev: v, note: '늦은 저장' })); ck(p.map(z => z[0]).sort().join() === '200,409', 'M47 확정과 저장이 겹치면 한 건만', p.map(z => z[0])); if (p[0][0] !== 200) { const q = await D(); await P1(OW, `mt/meet/${X}/fin`, { rev: q.meet.rev }); } }
j = await D(); ck(j.meet.st === 'done' && j.meet.same === 1 && j.can.w === 0 && j.can.open === 1 && notes(ME, /회의록/).length === 1 && !notes(OW, /회의록/).length, 'M48 확정 · 지문 일치 · 참석 직원에게 알림', [j.meet.st, j.meet.same, notes(ME, /회의록/).length]); ck((await P1(OW, `mt/meet/${X}/save`, { rev: j.meet.rev, note: 'x' }))[0] === 409 && (await P1(OW, `mt/meet/${X}/att`, { rev: j.meet.rev, rows: await rows() }))[0] === 409 && (await P1(OW, `mt/meet/${X}/sign`, { no: 1, img: SIGP }))[0] === 409 && (await P1(OW, `mt/meet/${X}/unsign`, { no: 3, why: 'x' }))[0] === 409, 'M49 확정한 후에는 내용 · 명단 · 서명을 변경할 수 없음'); ck((await P1(OW, 'mt/act/st', { id: a2.id, st: 'done', note: '교체 완료' }))[0] === 200 && (await D()).meet.same === 1, 'M50 확정한 후에도 조치 완료 처리는 됨 · 지문은 그대로');
sq.prepare(`UPDATE mt_meet SET note='몰래 바꿈' WHERE id=?`).run(X); ck((await D()).meet.same === 0, 'M51 저장된 내용이 변경되면 표시'); ck((await P1(OW, `mt/meet/${X}/open`, {}))[0] === 400 && (await P1(ME, `mt/meet/${X}/open`, { why: 'x' }))[0] === 404 && (await P1(OW, `mt/meet/${X}/open`, { why: '숫자 정정' }))[0] === 200 && (await D()).log[0].note === '숫자 정정', 'M52 확정 해제은 사유 필수 · 기록');
/* 8. 회의체 수정 · 종료 */
j = (await G1(OW, 'mt/body/' + B1id))[1].body; await P1(OW, `mt/meet/${M[0].id}/save`, { rev: (await D(OW, M[0].id)).meet.rev, place: '준비 중' }); [s] = await P1(OW, 'mt/body', BD({ id: B1id, rev: j.rev, rule: { wd: wdOf(days(TD, 5)) } })); const M2 = sq.prepare(`SELECT id, sd FROM mt_meet WHERE body=? AND sd<>'' AND st='plan' ORDER BY sd`).all(B1id); ck(s === 200 && M2.some(z => z.id === M[0].id) && !M2.some(z => z.id === M[1].id) && M2.some(z => z.sd === days(TD, 5)) && M2.some(z => z.sd === days(TD, 12)), 'M53 주기를 변경하면 손대지 않은 예정만 다시 만듦', M2.map(z => z.sd)); ck((await P1(OW, 'mt/body', BD({ id: B1id, rev: j.rev })))[0] === 409, 'M54 옛 판으로 수정하면 거절');
ck((await P1(OW, 'mt/body/st', { id: B1id, on: 0 }))[0] === 200 && !n1(`SELECT COUNT(*) n FROM mt_meet WHERE body=? AND st='plan' AND d>?`, B1id, TD) && (await P1(OW, 'mt/new', { body: B1id, d: TD }))[0] === 409, 'M55 종료하면 앞날의 예정은 취소'); T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); ck(!n1(`SELECT COUNT(*) n FROM mt_meet WHERE body=? AND st='plan' AND d>?`, B1id, TD), 'M56 종료한 회의체는 더 만들지 않음');
/* 9. 많은 회의체 · 실패 */
for (let i = 0; i < 20; i++) sq.prepare(`INSERT INTO mt_body(id, cls, nm, cyc, rule, own, by_uid, t, u) VALUES(?,'ho',?,'m',?,?,?,1,1)`).run('mz' + String(i).padStart(2, '0'), '많은 회의 ' + i, JSON.stringify({ by: 'dom', dom: +days(TD, 7).slice(8) }), W2.id, W2.id); for (let i = 0; i < 4; i++) { T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); } ck(n1(`SELECT COUNT(*) n FROM mt_meet WHERE body LIKE 'mz%'`) === 20 && notes(W2, /많은 회의/).length === 20, 'M57 스무 개도 나누어 모두 만듦', n1(`SELECT COUNT(*) n FROM mt_meet WHERE body LIKE 'mz%'`));
{ sq.prepare(`INSERT INTO mt_body(id, cls, nm, cyc, rule, own, by_uid, t, u) VALUES('mzf','ho','실패 시험','w',?,?,?,1,1)`).run(JSON.stringify({ wd: wdOf(days(TD, 2)) }), W2.id, W2.id); FAIL = /INSERT INTO mt_att/; T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); FAIL = null; const a = n1(`SELECT COUNT(*) n FROM mt_meet WHERE body='mzf'`); T.G.hrDay = ''; await G1(OT, 'sync?ev=0'); ck(a === 0 && n1(`SELECT COUNT(*) n FROM mt_meet WHERE body='mzf'`) === 2, 'M58 만들다 실패하면 남기지 않고 다음에 다시', a); }
const V1 = await mk('v1', '열람 계정', '나리타지점', 'V'); ck((await P1(V1, 'mt/body', BD()))[0] === 404 && (await G1(V1, 'mt/home'))[1].new === 0 && (await G1(null, 'mt/home'))[0] === 401, 'M59 조회 전용 · 로그인 전');
{ const q0 = NQ; await G1(MK, 'mt/home'); const a = NQ - q0, q1 = NQ; await G1(OW, 'mt/meet/' + X); ck(a <= 25 && NQ - q1 <= 25, 'M60 화면 하나의 DB 호출 수', [a, NQ - q1]); }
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
  const body = (await P1(OW,'mt/body',BD({cyc:'n',mem:[],ext:[]})))[1].id;
  const make = async () => (await P1(OW,'mt/new',{body,d:TD}))[1].id;
  const post = (id,k,o,U=OW) => P1(U,'mt/meet/'+id+'/'+k,o);
  const a = await make(), b = await make();
  await post(a,'att',{rev:1,rows:[{no:1,uid:OW.id},{uid:OT.id}]});
  await post(b,'save',{rev:1,wr:W2.id,acts:[act('별도 회의의 조치')]});
  await post(b,'sign',{no:1,img:SIGP});
  const one = await G1(OT,'mt/meet/'+a), peer = await G1(OT,'mt/meet/'+b);
  const h = (await G1(OT,'mt/home'))[1], info = (await G1(OT,'mt/body/'+body))[1];
  ck(one[0]===200 && peer[0]===404 && !one[1].prev.length && !h.up.some(x=>x.id===b) && !h.acts.some(x=>x.meet===b)
    && !(info.meets||[]).some(x=>x.id===b) && !(info.acts||[]).some(x=>x.meet===b), 'MT61 일회 참석자의 범위는 해당 회의만', [one[0],peer[0],one[1].prev.length]);
  const wr = await G1(W2,'mt/meet/'+b);
  ck(wr[0]===200 && wr[1].can.w===1 && (await post(b,'save',{rev:2,note:'담당 변경'},W2))[0]===200, 'MT62 별도 부서 작성자도 담당 회의 저장', wr[0]);
  const c = await make();
  const sign = id => post(id,'sign',{no:1,img:SIGP});
  const future = id => post(id,'save',{rev:1,d:days(TD,1)});
  const left = await beforeCommit(/UPDATE mt_meet SET d=/,()=>future(c),()=>sign(c));
  const e = await make(), right = await beforeCommit(/UPDATE mt_att SET sig=/,()=>sign(e),()=>future(e));
  ck(left[0]===409 && right[0]===409 && (await D(OW,c)).meet.d===TD && !(await D(OW,e)).att[0].sT,'MT63 서명과 미래 이동 양방향 경합',[left[0],right[0]]);
  const f = await make(); await sign(f);
  const f1 = await post(f,'fin',{rev:1,note:'완료',acts:[act('결정 사항')]});
  const aa = (await D(OW,f)).acts[0], done = id => P1(OW,'mt/act/st',{id:aa.id,st:'done',meet:id});
  const cross = await done(X);
  ck(cross[0]!==200, 'MT64 다른 회의체를 완료 확인 회의로 기록하지 않음',cross[0]);
  if(cross[0]!==200) await done(f);
  const reopen = await P1(OW,'mt/act/st',{id:aa.id,st:'open'});
  ck(f1[0]===200 && reopen[0]===409 && (await D(OW,f)).meet.same===1,'MT65 확정 후 조치 완료 유지',reopen[0]);
  const exp = (await G1(MK,'admin/export?t=mt_att'))[1].rows;
  ck(exp.some(x=>x.s_t>0) && exp.every(x=>!Object.hasOwn(x,'sig')), 'MT66 내보내기에 서명 열 없음');
  const k = await make(); await sign(k);
  const finish = await beforeCommit(/UPDATE mt_meet SET d=/,()=>post(k,'fin',{note:'확정',rev:1}),()=>post(k,'unsign',{no:1,why:'정정'}));
  ck(finish[0]===409 && (await D(OW,k)).meet.st==='plan', 'MT67 서명 취소와 확정이 겹치면 재확인');
  const v = await make();
  const initial = await post(v,'save',{rev:1,acts:[act('같은 날 기한',{uid:ME.id,due:TD})]});
  const item = (await D(OW,v)).acts[0];
  T.G.hrDay=''; await G1(TM,'sync?ev=0');
  const z = await post(v,'save',{rev:initial[1].rev,acts:[{...item,uid:TM.id}]});
  await G1(TM,'sync?ev=0'); await G1(TM,'sync?ev=0');
  ck(z[0]===200 && notes(TM,/같은 날 기한/).length===1,'MT68 당일 담당 변경 후 새 담당자에게 한 번',notes(TM,/같은 날 기한/).length);
  const b2 = (await P1(OW,'mt/body',BD({own:W2.id,nm:'인계회의'})))[1].id;
  const status = on => P1(OW,'mt/body/st',{id:b2,on});
  await status(0); await status(1);
  ck(n1("SELECT COUNT(*) n FROM mt_meet WHERE body=? AND st='plan'",b2)===2,'MT69 재개 시 자동 취소된 정기 일정 복구');
  sq.prepare('UPDATE users SET del=1 WHERE id=?').run(W2.id);
  const day = days(TD,17); let drained = false;
  // 한 묶음은 예정 8건까지. 임의 회의체 ID의 정렬 순서에 기대지 않는다.
  for (let i=0;i<20 && !drained;i++) drained = await T.mtDaily({db:GDB,env:{},me:OW},day);
  const first = sq.prepare("SELECT wr FROM mt_meet WHERE body=? AND d>=? LIMIT 1").get(b2,day);
  ck(drained && first?.wr===OW.id && notes(OW,/인계회의/).length>0,'MT70 퇴직한 담당자는 등록자가 인계');
}

{
  const R = {db:GDB,env:{},me:OW};
  const ins = sq.prepare("INSERT INTO mt_body(id,cls,nm,cyc,rule,own,by_uid,t,u) VALUES(?,'in','순환','b',?,?,?,1,1)");
  for(let i=0;i<1001;i++) ins.run('zz'+String(i).padStart(4,'0'),JSON.stringify({a:days(TD,100)}),OW.id,OW.id);
  ins.run('zzlast',JSON.stringify({a:days(TD,1)}),OW.id,OW.id);
  for(let i=0;i<20;i++) if(await T.mtDaily(R,TD)) break;
  ck(n1("SELECT count(*) n FROM mt_meet WHERE body='zzlast'")===1,'MT71 천 번째 뒤의 회의체도 자동 생성');
  const body=(await P1(OW,'mt/body',BD({cyc:'n',ext:[]})))[1].id;
  const meet=(await P1(OW,'mt/new',{body,d:TD}))[1].id, path='mt/meet/'+meet+'/';
  await P1(OW,path+'sign',{no:1,img:SIGP});
  const bad = await P1(OW,path+'save',{rev:1,acts:Array.from({length:41},(_,i)=>act('가상 조치 '+i))});
  ck(bad[0]===400 && !(await D(OW,meet)).acts.length,'MT72 41개 조치 일부만 저장하지 않음');
  const rev=(await D(OW,meet)).meet.rev;
  await P1(OW,path+'fin',{rev,note:'서명 확인'});
  const ok=(await D(OW,meet)).meet.same;
  sq.prepare('UPDATE mt_meet SET dur=dur+1 WHERE id=?').run(meet);
  ck(ok===1 && (await D(OW,meet)).meet.same===0,'MT73 확정한 회의의 소요 시간도 지문 대조');
}
/* 3.160.0 회의 자료 · 홈 일정 · 결재 연결 */
{
  const b64 = Buffer.from('가상 자료 ' + 'x'.repeat(200)).toString('base64'), up = async (U, nm = '가상자료.txt') => (await P1(U, 'gw/files', { nm, b64 }))[1].id;
  const body = (await P1(OW, 'mt/body', BD({ cyc: 'n', mem: [ME.id], ext: [], nm: '자료 회의' })))[1].id, X1 = (await P1(OW, 'mt/new', { body, d: TD }))[1].id, X2 = (await P1(OW, 'mt/new', { body, d: TD }))[1].id, path = 'mt/meet/' + X1 + '/';
  const g = async (U = OW, id = X1) => (await G1(U, 'mt/meet/' + id))[1], f1 = await up(OW), fm = await up(ME);
  ck((await P1(ME, path + 'file', { id: fm }))[0] === 404 && (await P1(OW, path + 'file', { id: fm }))[0] === 404 && (await P1(OT, path + 'file', { id: await up(OT) }))[0] === 404, 'MF01 사용 대상만 · 남이 올린 임시 파일은 못 붙임');
  const v0 = (await g()).meet.rev; [s, r] = await P1(OW, path + 'file', { id: f1 }); j = await g(ME); ck(s === 200 && r.rev === v0 + 1 && j.files.length === 1 && j.files[0].nm === '가상자료.txt', 'MF02 자료 붙이기 · 읽는 직원에게 보임', [s, j.files]);
  ck((await P1(OW, 'mt/meet/' + X2 + '/file', { id: f1 }))[0] === 404 && (await P1(OW, 'gw/files/' + f1 + '/del'))[0] !== 200, 'MF03 붙인 자료는 다른 회의로 옮기거나 임시 파일처럼 삭제할 수 없음');
  await P1(OW, 'mt/meet/' + X2 + '/att', { rev: (await g(OW, X2)).meet.rev, rows: [{ uid: OW.id }, { uid: OT.id }] });
  ck((await G1(ME, 'gw/files/' + f1 + '/meta'))[0] === 200 && (await G1(TM, 'gw/files/' + f1 + '/meta'))[0] === 200 && (await G1(OT, 'gw/files/' + f1 + '/meta'))[0] === 404 && (await G1(OT, 'gw/files/' + f1 + '/part/0'))[0] === 404 && (await G1(OT, 'mt/meet/' + X2))[0] === 200, 'MF04 같은 회의체의 다른 회의에만 참석한 사람은 이 회의 자료를 못 받음');
  for (let i = 0; i < 9; i++) await P1(OW, path + 'file', { id: await up(OW, `자료${i}.txt`) }); const f11 = await up(OW); ck((await P1(OW, path + 'file', { id: f11 }))[0] === 400 && (await g()).files.length === 10, 'MF05 10개까지');
  const last = (await g()).files[9].id; ck((await P1(ME, path + 'filedel', { id: last }))[0] === 404 && (await P1(OW, path + 'filedel', { id: last }))[0] === 200 && !n1('SELECT COUNT(*) n FROM gw_blobs WHERE fid=?', last) && (await g()).files.length === 9, 'MF06 자료 삭제 · 내용도 지움');
  { const rv = () => sq.prepare('SELECT rev FROM mt_meet WHERE id=?').get(X1).rev, fa = await up(OW, 'a.txt'), fb = await up(OW, 'b.txt'), z1 = await beforeCommit(/UPDATE gw_files SET own=/, () => P1(OW, path + 'file', { id: fa }), () => P1(MK, path + 'save', { rev: rv(), note: '동시' })), v = rv(), z2 = await beforeCommit(/UPDATE mt_meet SET d=/, () => P1(MK, path + 'save', { rev: v, note: '늦은 저장' }), () => P1(OW, path + 'file', { id: fb })); ck(z1[0] === 409 && z2[0] === 409 && (await g()).meet.note === '동시' && (await g()).files.some(x => x.nm === 'b.txt') && !(await g()).files.some(x => x.nm === 'a.txt'), 'MF07 자료와 저장이 겹치면 먼저 끝난 것만', [z1[0], z2[0]]); await P1(OW, path + 'filedel', { id: fb }); }
  { const id = await up(OW, 'c.txt'), pl = (await g()).files.length, p = await together(/UPDATE gw_files SET own=/, () => P1(OW, path + 'file', { id }), () => P1(OW, 'mt/meet/' + X2 + '/file', { id })); const n = n1(`SELECT COUNT(*) n FROM gw_files WHERE id=? AND own LIKE 'mt:%'`, id); ck(p.filter(z => z[0] === 200).length === 1 && n === 1, 'MF08 한 파일을 두 회의에 동시에 붙여도 하나만', [p.map(z => z[0]), n, pl]); }
  /* 확정 · 지문 */
  j = await g(); await P1(OW, path + 'att', { rev: j.meet.rev, rows: j.att.map(a => ({ no: a.no, uid: a.uid, nm: a.nm, org: a.org, ttl: a.ttl, st: 'yes' })) }); [s] = await P1(OW, path + 'fin', { rev: (await g()).meet.rev, note: '완료' }); j = await g(); ck(s === 200 && j.meet.same === 1, 'MF09 자료가 있는 회의 확정 · 지문 일치', [s, j.meet.same]);
  ck((await P1(OW, path + 'file', { id: await up(OW) }))[0] === 409 && (await P1(OW, path + 'filedel', { id: j.files[0].id }))[0] === 409, 'MF10 확정 후에는 자료를 변경할 수 없음'); sq.prepare(`UPDATE gw_files SET nm='바뀐이름.txt' WHERE id=?`).run(j.files[0].id); ck((await g()).meet.same === 0, 'MF11 자료가 변경되면 지문 불일치');
  sq.prepare('UPDATE gw_files SET nm=? WHERE id=?').run(j.files[0].nm, j.files[0].id);
  /* 결재 연결 */
  const doc = (id, U, form, st = 'run') => sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, st, cur, t, u) VALUES(?,?,?,'회의록','[회의록]','{}','{}',?,?,1,1,1)`).run(id, 'GA-' + id, form, U.id, st); doc('qa', OW, 'f_minutes'); doc('qb', ME, 'f_minutes'); doc('qc', OW, 'f_exp');
  ck((await P1(OW, path + 'apv', { doc: 'qb' }))[0] === 404 && (await P1(OW, path + 'apv', { doc: 'qc' }))[0] === 404 && (await P1(ME, path + 'apv', { doc: 'qb' }))[0] === 404 && (await P1(OW, 'mt/meet/' + X2 + '/apv', { doc: 'qa' }))[0] === 409, 'MF12 내가 올린 회의록 양식 문서만 · 확정한 회의만'); { const p = await together(/INSERT INTO mt_log/, () => P1(OW, path + 'apv', { doc: 'qa' })); ck(p.map(z => z[0]).sort().join() === '200,409', 'MF13 같은 문서는 한 번만', p.map(z => z[0])); }
  j = await g(ME);
  ck(!j.meet.apv && j.log.some(l => l.act === 'apv' && l.note === ''), 'MF14 회의만 읽는 참석자에게는 문서 연결과 번호 생략');
  j = await g();
  ck(j.meet.apv?.no === 'GA-qa' && j.meet.apv.st === 'run' && j.log[0].note === 'GA-qa', 'MZ01 기안자에게는 진행과 번호 표시');
  sq.prepare(`UPDATE apv_docs SET st='done' WHERE id='qa'`).run();
  ck((await g()).meet.apv?.st === 'done', 'MF15 결재가 끝나면 완료');
  ck(!(await g(ME)).meet.apv, 'MZ02 결재 완료 후에도 문서 열람권 확인');
  sq.prepare("INSERT INTO gw_circ(doc,uid,by_uid,t) VALUES('qa',?,?,1)").run(ME.id,OW.id);
  const circ = await g(ME);
  ck(circ.meet.apv?.no==='GA-qa' && circ.meet.apv.my===0 && circ.log[0].note==='GA-qa','MZ14 회람받은 직원에게는 완료 문서 번호 표시');
  await P1(OW, path+'open', {why:'안건 수정'});
  const re = await g();
  const fin = await P1(OW, path+'fin', {rev:re.meet.rev, note:'수정된 회의록'});
  ck(!re.meet.apv && fin[0] === 200 && !(await g()).meet.apv, 'MZ03 되돌리기와 재확정 후 옛 결재는 현재 연결이 아님');
  const make = async (d=TD) => (await P1(OW, 'mt/new', {body,d}))[1].id;
  const mid = await make(), p = 'mt/meet/'+mid+'/', get = () => g(OW,mid);
  const v = await get(), rows = v.att.map(a=>({no:a.no,uid:a.uid,st:a.uid===ME.id?'no':'yes'}));
  await P1(OW,p+'att',{rows,rev:v.meet.rev});
  const off = await get();
  ck(off.att.some(a=>a.uid===ME.id && a.st==='no') && !(await G1(ME,'mt/my'))[1].rows.some(a=>a.id===mid), 'MZ04 불참 처리한 비작성자의 홈 일정 제외');
  const id = await up(OW);
  const z = await beforeCommit(/DELETE FROM gw_blobs/, ()=>P1(OW,'gw/files/'+id+'/del'), ()=>P1(OW,p+'file',{id}));
  ck(z[0]===409 && (await G1(ME,'gw/files/'+id+'/part/0'))[1].b64===b64, 'MZ05 붙인 후 도착한 임시 삭제는 409 · 자료 유지');
  const expired = await up(OW);
  sq.prepare('UPDATE gw_files SET t=t-? WHERE id=?').run(4*864e5,expired);
  await beforeCommit(/DELETE FROM gw_blobs/, ()=>P1(OW,'gw/files',{nm:'다음.txt',b64}), ()=>P1(OW,p+'file',{id:expired}));
  ck((await G1(OW,'gw/files/'+expired+'/part/0'))[1].b64===b64,'MZ06 첨부로 전환된 자료는 임시 정리에서 제외');
  const rev = (await get()).meet.rev;
  const zz = await beforeCommit(/DELETE FROM gw_blobs/, ()=>P1(OW,p+'filedel',{id}), ()=>P1(OW,p+'fin',{rev,note:'자료 확정'}));
  ck(zz[0]===409 && (await get()).meet.same===1 && (await get()).files.length===2, 'MZ07 먼저 확정하면 자료 삭제 거절');
  ck((await P1(OW,p+'apv',{doc:'qa'}))[0]===409, 'MZ08 이전 판에 연결했던 결재도 다른 회의로 옮기지 않음');
  doc('qd',OW,'f_minutes');
  const both = await together(/INSERT INTO mt_log/,()=>P1(OW,path+'apv',{doc:'qd'}),()=>P1(OW,p+'apv',{doc:'qd'}));
  ck(both.map(z=>z[0]).sort().join()==='200,409' && n1("SELECT COUNT(*) n FROM mt_log WHERE act='apv' AND note='qd'")===1,'MZ15 하나의 결재를 확정 회의 두 곳에 동시 연결해도 하나만');
  const only = await up(OW), second = 'mt/meet/'+X2+'/';
  await P1(OW,second+'file',{id:only});
  const readers = [OW,TM,ME,OT,MK];
  const checks = await Promise.all(readers.map(async U=>{
    const read=async q=>(await G1(U,q))[0], base='gw/files/'+only+'/';
    return (await read('mt/meet/'+X2))===200 && (await read(base+'meta'))===200 && (await G1(U,base+'part/0'))[1].b64===b64;
  }));
  ck(checks.every(Boolean),'MZ16 회의체 열람자와 해당 회의 한 번만 참석한 사람의 자료 읽기');
  const past = await make(days(TD,-1));
  ck((await P1(OW,'mt/meet/'+past+'/walk',{nm:'어제 참석',img:SIGP}))[0]===409,'MZ09 전날 회의의 현장 등록 거절');
  // 자료 없는 이전 두 형식을 기존 필드 순서로 독립 구성
  const {createHash} = await import('node:crypto');
  for (const legacy of [true,false]) {
    const m = await make();
    sq.prepare("UPDATE mt_att SET st='yes' WHERE meet=?").run(m);
    const w = sq.prepare('SELECT * FROM mt_meet WHERE id=?').get(m);
    const people = sq.prepare('SELECT * FROM mt_att WHERE meet=? ORDER BY no').all(m);
    const old = [...(legacy?['mt1']:['mt2',w.dur,w.wr]),m,w.ttl,w.d,w.tm,w.place,JSON.parse(w.ag),w.note,
      people.map(a=>[a.no,a.uid,a.nm,a.org,a.ttl,a.st,...(legacy?[]:[a.s_t,a.s_by]),'']),[]];
    const hash = (legacy?'':'v2:')+createHash('sha256').update(JSON.stringify(old)).digest('hex');
    sq.prepare("UPDATE mt_meet SET st='done',hash=? WHERE id=?").run(hash,m);
    ck((await g(OW,m)).meet.same===1, legacy?'MZ10 자료 없는 mt1 호환':'MZ11 자료 없는 mt2 호환');
  }
  /* 홈 일정 */
  const my = async U => (await G1(U, 'mt/my'))[1].rows; ck((await my(OT)).some(x => x.id === X2) && !(await my(OT)).some(x => x.id === X1) && !(await my(TM)).some(x => x.id === X2), 'MF16 홈 일정은 내가 참석 · 작성하는 회의만'); await P1(OW, 'mt/meet/' + X2 + '/cancel', { why: '취소' }); ck(!(await my(OT)).some(x => x.id === X2), 'MF17 취소한 회의는 빠짐');
}
/* 3.160.0 현장에서 온 참석자: 등록과 서명을 한 번에 */
{
  const body = (await P1(OW, 'mt/body', BD({ cyc: 'n', mem: [ME.id], ext: [{ nm: '다나카', org: '하늘조업', ttl: '' }], nm: '명단 회의' })))[1].id, X = (await P1(OW, 'mt/new', { body, d: TD }))[1].id, path = 'mt/meet/' + X + '/', g = async () => (await G1(OW, 'mt/meet/' + X))[1], W1 = { nm: '스즈키', org: '하늘조업', ttl: '반장', img: SIGP };
  const v0 = (await g()).meet.rev, n0 = (await g()).att.length; ck((await P1(ME, path + 'walk', W1))[0] === 404 && (await P1(OT, path + 'walk', W1))[0] === 404 && (await g()).att.length === n0, 'MW01 회의를 사용 대상의 기기에서만');
  [s, r] = await P1(OW, path + 'walk', W1); j = await g(); const a = j.att.find(z => z.nm === '스즈키'); ck(s === 200 && a && a.sT > 0 && a.st === 'yes' && a.uid === '' && a.ttl === '반장' && a.img && a.dev === 1 && j.meet.rev === v0 && j.log[0].act === 'sign' && j.log[0].note === '스즈키', 'MW02 등록과 서명이 함께 · 쓰던 회의록의 판은 그대로', [s, a && a.sT]);
  ck((await P1(OW, path + 'walk', W1))[0] === 409 && (await P1(OW, path + 'walk', { ...W1, nm: '다나카' }))[0] === 409 && (await P1(OW, path + 'walk', { ...W1, nm: '' }))[0] === 400 && (await P1(OW, path + 'walk', { ...W1, nm: '김가상', img: 'AAAA' }))[0] === 400 && (await g()).att.length === n0 + 1, 'MW03 같은 직원 두 번 · 이름 없음 · 잘못된 서명 거절');
  let p = await together(/INSERT INTO mt_att/, () => P1(OW, path + 'walk', { ...W1, nm: '사토' }), () => P1(OW, path + 'walk', { ...W1, nm: '사토' })); ck(p.filter(z => z[0] === 200).length === 1 && (await g()).att.filter(z => z.nm === '사토').length === 1, 'MW04 두 번 눌러도 한 번만', p.map(z => z[0]));
  p = await together(/INSERT INTO mt_att/, () => P1(OW, path + 'walk', { ...W1, nm: '이가상' }), () => P1(OW, path + 'walk', { ...W1, nm: '박가상' })); j = await g(); ck(p.every(z => z[0] === 200) && new Set(j.att.map(z => z.no)).size === n0 + 4 && j.att.length === n0 + 4, 'MW05 동시에 온 두 직원 모두 저장 · 번호 겹치지 않음', p.map(z => z[0]));
  { const c = await g(), rows = c.att.map(z => ({ no: z.no, uid: z.uid, nm: z.nm, org: z.org, ttl: z.ttl, st: z.st })), z = await beforeCommit(/DELETE FROM mt_att/, () => P1(OW, path + 'att', { rev: c.meet.rev, rows: [...rows, { nm: '새 직원', org: '하늘조업' }] }), () => P1(OW, path + 'walk', { ...W1, nm: '정가상' })); j = await g(); ck(z[0] === 409 && j.att.some(q => q.nm === '정가상' && q.sT) && !j.att.some(q => q.nm === '새 직원'), 'MW06 명단을 수정하는 사이 들어온 서명이 사라지지 않음', z[0]); }
  { const c = await g(), z = await beforeCommit(/UPDATE mt_meet SET d=/, () => P1(OW, path + 'fin', { rev: c.meet.rev, note: '확정' }), () => P1(OW, path + 'walk', { ...W1, nm: '최가상' })); ck(z[0] === 409 && (await g()).meet.st === 'plan', 'MW07 확정하는 사이 서명이 들어오면 다시 확인', z[0]); }
  const c = await g();
  const pending = () => P1(OW,path+'walk',{...W1,nm:'늦은 신청'});
  const late = await beforeCommit(/INSERT INTO mt_att/, pending, ()=>P1(OW,path+'att',{rev:c.meet.rev,rows:c.att}));
  ck(late[0]===409 && (await g()).att.length===c.att.length,'MZ12 명단 저장이 먼저면 옛 판의 현장 서명은 거절');
  for(let i=c.att.length;i<39;i++) await P1(OW,path+'walk',{...W1,nm:'가상'+i});
  const last = await together(/INSERT INTO mt_att/,pending,()=>P1(OW,path+'walk',{...W1,nm:'마지막'}));
  ck(last.map(r=>r[0]).sort().join()==='200,409' && (await g()).att.length===40 && (await P1(OW,path+'walk',{...W1,nm:'추가'}))[0]===400,'MW08 39명에서 동시 등록 두 명 중 한 명만');
  [s] = await P1(OW, path + 'fin', { rev: (await g()).meet.rev, note: '확정' }); j = await g(); ck(s === 200 && j.meet.same === 1 && (await P1(OW, path + 'walk', { ...W1, nm: '늦은 직원' }))[0] === 409, 'MW09 확정 후에는 서명을 받지 않음', s);
  const fd = new Date(Date.parse(TD + 'T00:00:00Z') + 3 * 864e5).toISOString().slice(0, 10), F = (await P1(OW, 'mt/new', { body, d: fd }))[1].id; ck((await P1(OW, 'mt/meet/' + F + '/walk', W1))[0] === 409, 'MW10 회의 당일부터');
  const mid=(await P1(OW,'mt/new',{body,d:TD}))[1].id, mp='mt/meet/'+mid+'/';
  await P1(OW,mp+'walk',W1);
  const v=(await G1(OW,'mt/meet/'+mid))[1];
  const z=await beforeCommit(/INSERT INTO mt_att/,()=>P1(OW,mp+'walk',{...W1,nm:'추가'}),()=>P1(OW,mp+'fin',{rev:v.meet.rev,note:'확정'}));
  const after=(await G1(OW,'mt/meet/'+mid))[1];
  ck(z[0]===409 && after.meet.same===1 && after.att.length===v.att.length,'MZ13 확정이 먼저면 늦은 현장 서명을 거절');
}
/* 3.161.0 안건의 새 칸 · 지난 회의에서 넘긴 안건 · 다음 회의 */
{
  const body = (await P1(OW, 'mt/body', BD({ cyc: 'n', mem: [ME.id], ext: [], nm: '새 틀 회의', ag: ['정시율'] })))[1].id, mk = async d => (await P1(OW, 'mt/new', { body, d }))[1].id, X = await mk(TD), g = async (U = OW, id = X) => (await G1(U, 'mt/meet/' + id))[1], sv = async (ag, id = X, k = 'save') => P1(OW, `mt/meet/${id}/${k}`, { rev: (await g(OW, id)).meet.rev, ag });
  await sv([{ t: '정시율', n: '논의', c: '' }]); ck(JSON.stringify((await g()).meet.ag) === JSON.stringify([{ t: '정시율', n: '논의', c: '' }]), 'MV01 새 칸을 쓰지 않으면 저장 모양이 예전과 같음');
  const kp = { a: '2026-11-01', b: '2026-11-30', v: [['otpG', 98.123, 100, 98, [99, null, 98.1]], ['dep', 208, 49, null, [1, 2, 3, 4, 5, 6, 7, 8]], ['evil', 1, 1, 1, []], ['otpG', 1, 1, 1, []], ['mbr', '1', 0, null, []], ['cnl', Infinity, 0, null, []]], x: 1, z: '<b>' };
  await sv([{ t: '정시율', n: '', c: '방송 변경', h: '원인 ' + 'x'.repeat(2000), k: 'q', r: 'next', by: '다나카', kp, evil: 1 }, { t: '수하물', n: '카트 부족', c: '', k: 'zz', r: 'zz', by: 5, kp: { a: 'x', v: [] } }, { t: '', n: '', c: '', h: '대책만' }, { t: '', n: '', c: '', by: '이름만' }]); let ag = (await g()).meet.ag;
  ck(ag.length === 3 && ag[0].h.length === 1000 && ag[0].k === 'q' && ag[0].r === 'next' && ag[0].by === '다나카' && !('evil' in ag[0]) && JSON.stringify(ag[0].kp) === JSON.stringify({ a: '2026-11-01', b: '2026-11-30', v: [['otpG', 98.12, 100, 98, [99, null, 98.1]], ['dep', 208, 49, null, [1, 2, 3, 4, 5, 6]]], x: 1 }) && !('k' in ag[1]) && !('r' in ag[1]) && !('kp' in ag[1]) && ag[2].h === '대책만', 'MV02 정한 값만 저장 · 길이 제한 · 지표는 정해진 이름과 숫자만', ag);
  let j = await g(); await P1(OW, `mt/meet/${X}/att`, { rev: j.meet.rev, rows: j.att.map(a => ({ no: a.no, uid: a.uid, st: 'yes' })) }); [s] = await sv(ag, X, 'fin'); j = await g(); ck(s === 200 && j.meet.same === 1, 'MV03 새 칸이 있는 회의 확정 · 지문 맞음', s); sq.prepare(`UPDATE mt_meet SET ag=replace(ag,'다나카','사토') WHERE id=?`).run(X); ck((await g()).meet.same === 0, 'MV04 새 칸이 변경되면 지문이 달라짐'); sq.prepare(`UPDATE mt_meet SET ag=replace(ag,'사토','다나카') WHERE id=?`).run(X);
  const nd = new Date(Date.parse(TD + 'T00:00:00Z') + 5 * 864e5).toISOString().slice(0, 10), Y = await mk(nd); j = await g(OW, Y); ck(j.car.length === 1 && j.car[0].t === '정시율' && j.car[0].n === '방송 변경' && j.carD === TD && (await g()).nx.d === nd && !(await g()).car.length, 'MV05 넘긴 안건은 다음 회의에 · 확정한 회의에는 다음 날짜', [j.car, j.carD]);
  await P1(OW, `mt/meet/${Y}/att`, { rev: j.meet.rev, rows: [{ uid: OW.id }, { uid: OT.id }] }); const o = await g(OT, Y); ck(o.ok && o.car.length === 0 && o.carD === '' && o.nx === null, 'MV06 한 번만 참석한 사람에게는 지난 회의의 안건이 보이지 않음', [o.car, o.carD]);
  const Z = (await P1(OW, 'mt/new', { body, d: nd }))[1].id; await P1(OW, `mt/meet/${Z}/save`, { rev: (await g(OW, Z)).meet.rev, wr: OT.id }); const w = await g(OT, Z); ck(w.can.w === 1 && w.car.length === 0, 'MV07 지난 회의를 읽을 수 없는 작성자에게도 보이지 않음', w.car); await sv([{ t: '가', n: '', c: '', h: '대책' }], Y); sq.prepare(`UPDATE mt_meet SET d=? WHERE id=?`).run(TD, Y); j = await g(OW, Y); await P1(OW, `mt/meet/${Y}/att`, { rev: j.meet.rev, rows: j.att.map(a => ({ no: a.no, uid: a.uid, st: 'yes' })) }); ck((await sv([{ t: '가', n: '', c: '', h: '대책' }], Y, 'fin'))[0] === 200, 'MV08 대책만 적어도 확정할 수 있음');
}
/* 3.161.0 회의 시각 · 열람 범위 · 저장 후 재저장 */
{
  const body = (await P1(OW,'mt/body',BD({cyc:'n',mem:[ME.id],ext:[],ag:[],nm:'가상 시각 확인'})))[1].id;
  const mk = async (tm,d=TD) => (await P1(OW,'mt/new',{body,d,tm}))[1].id;
  const read = async (id,U=OW) => (await G1(U,'mt/meet/'+id))[1];
  const put = async (id,obj,k='save') => {
    const [rc] = await P1(OW,'mt/meet/'+id+'/'+k,{rev:(await read(id)).meet.rev,...obj});
    if(rc!==200) throw Error('회의 시험 준비 '+k+' '+rc);
  };
  const done = async (id,title) => {
    await put(id,{rows:[{uid:OW.id,st:'yes'}]},'att');
    await put(id,{ag:[{t:title,n:'논의',r:'hold'},{t:'끝',c:'확정',r:'ok'}]},'fin');
  };
  const pm=await mk('15:00'), noon=await mk('12:00'), am=await mk('09:00');
  await done(am,'오전');
  const x=await read(am), y=await read(noon), z=await read(pm);
  ck(x.nx?.tm==='12:00' && y.nx?.tm==='15:00' && !z.nx,'MA01 같은 날 역순 등록해도 다음 일정은 시작 시각순',[x.nx?.tm,y.nx?.tm,z.nx?.tm]);
  ck(y.carD===TD && y.car.length===1 && y.car[0].t==='오전','MA02 먼저 등록한 오후 회의도 오전 보류를 이어받음',y.car.length);
  await done(pm,'오후');
  const before=await read(noon);
  ck(before.car[0]?.t==='오전','MA03 나중 시각의 확정 안건은 앞 회의에 넘기지 않음',before.car[0]?.t);
  const next=await mk('09:00',days(TD,1));
  ck((await read(next)).car[0]?.t==='오후','MA04 전날 마지막 확정 시각 기준으로 넘김',(await read(next)).car[0]?.t);
  const member=await read(noon,ME);
  ck(!member.can.w && !member.car.length && !member.carD && member.nx?.d===days(TD,1),'MA05 두 회의를 모두 읽는 비작성자에게 이월 생략');
  await put(noon,{wr:OT.id});
  const only=await read(noon,OT);
  ck(only.can.w && !only.car.length && !only.carD && !only.nx,'MA06 이번 회의의 작성자 권한만 있을 때 앞뒤 비공개');
  const later=await mk('10:00',days(TD,2));
  await put(later,{rows:[{uid:OW.id},{uid:OT.id}]},'att');
  const visible=await read(noon,OT);
  ck(visible.nx?.d===days(TD,2) && visible.nx.tm==='10:00','MA07 읽을 수 있는 다음 회의만 반환');
  const a=days(TD,-2), b=TD, kp={a,b,v:[['dep',12,10,null,[]]]};
  await put(next,{ag:[{kp}]});
  ck((await read(next)).meet.ag[0]?.kp?.v[0][1]===12,'MA08 실적만 입력한 안건의 수치 보존');
  const rows = [
    {a:a+'xyz'}, {a:b,b:a}, {x:'0'}, {v:[['dep',9999999.999]]},
    {v:[['dep',null],['dep',7]]}
  ].map((extra,i)=>({t:'가상'+i,kp:{...kp,...extra}}));
  await put(next,{ag:rows});
  const saved=(await read(next)).meet.ag;
  ck(!saved[0].kp && !saved[1].kp,'MA09 날짜 전체 형식과 시작·종료 순서 확인');
  ck(!saved[2].kp?.x,'MA10 잘못된 표시값을 1로 변경하지 않음');
  await put(next,{ag:saved});
  ck(!saved[3].kp && JSON.stringify((await read(next)).meet.ag)===JSON.stringify(saved),'MA11 반올림 경계에서도 다시 저장한 값이 같음');
  ck(saved[4].kp?.v[0][1]===7,'MA12 잘못된 수치 뒤의 유효한 같은 지표 보존');
  const plain=await mk('08:00',days(TD,-1));
  await put(plain,{rows:[{uid:OW.id,st:'yes'}]},'att');
  const old=[{t:'기존',n:'검토',c:''}];
  await put(plain,{ag:[{...old[0],h:'',by:'',k:'',r:'',kp:null}]},'fin');
  const w=sq.prepare('SELECT * FROM mt_meet WHERE id=?').get(plain);
  const att=sq.prepare('SELECT * FROM mt_att WHERE meet=? ORDER BY no').all(plain);
  const v2=['mt2',w.dur,w.wr,w.id,w.ttl,w.d,w.tm,w.place,old,w.note,
    att.map(a=>[a.no,a.uid,a.nm,a.org,a.ttl,a.st,a.s_t,a.s_by,'']),[]];
  const {createHash}=await import('node:crypto');
  ck(w.ag===JSON.stringify(old) && w.hash==='v2:'+createHash('sha256').update(JSON.stringify(v2)).digest('hex'),'MA13 빈 새 칸은 이전 형식 저장과 확정 지문 유지');
  const lengths=[100,1500,700,1000,60];
  await put(next,{ag:Array.from({length:31},(_,i)=>i ? {t:'기본'} : ({t:'가'.repeat(101),n:'나'.repeat(1501),c:'다'.repeat(701),h:'라'.repeat(1001),by:'마'.repeat(61)}))});
  const list=(await read(next)).meet.ag;
  ck(list.length===30 && ['t','n','c','h','by'].every((key,i)=>list[0][key].length===lengths[i]),'MA14 안건 수와 다섯 글자 칸 상한');
  const sameTime=await mk('10:00',days(TD,2));
  const tail=await read(sameTime);
  ck((await read(later)).nx?.tm==='10:00' && !tail.nx,'MA15 같은 시작 시각은 등록 순서로 구분');
}
/* 3.161.0 긴 안건의 요청 한도(GPT MT3-04) */
{
  const body=(await P1(OW,'mt/body',BD({cyc:'n',mem:[ME.id],ext:[],ag:[],nm:'가상 긴 안건'})))[1].id, id=(await P1(OW,'mt/new',{body,d:TD,tm:'09:00'}))[1].id;
  const rv=async()=>(await G1(OW,'mt/meet/'+id))[1].meet.rev, f=(c,n)=>c.repeat(n);
  const ag=Array.from({length:30},()=>({t:f('가',100),n:f('나',1500),c:f('다',700),h:f('라',1000),by:f('마',60),k:'d',r:'ok'}));
  const s1=await P1(OW,'mt/meet/'+id+'/save',{rev:await rv(),ag}), g1=(await G1(OW,'mt/meet/'+id))[1].meet.ag;
  ck(s1[0]===200 && g1.length===30 && g1[29].h.length===1000,'MB01 안건 30개를 모두 상한까지 적어도 저장',s1[0]);
  await P1(OW,'mt/meet/'+id+'/att',{rev:await rv(),rows:[{uid:OW.id,st:'yes'}]});
  const s2=await P1(OW,'mt/meet/'+id+'/fin',{rev:await rv(),ag});
  ck(s2[0]===200,'MB02 같은 길이로 확정',s2);
  const r0=await rv(), s3=await P1(OW,'mt/meet/'+id+'/save',{rev:r0,ag:[{n:f('가',200001)}]}), s4=await P1(OW,'mt/new',{body,d:TD,note:f('가',70000)});
  ck(s3[0]===413 && s4[0]===413 && await rv()===r0,'MB03 새 한도를 넘거나 다른 요청이면 그대로 거절',[s3[0],s4[0]]);
}
/* 3.162.0 회의체의 회의 목록에 취소 사유: 그 회의를 읽을 수 있는 직원에게만 */
{
  const body=(await P1(OW,'mt/body',BD({cyc:'n',mem:[],ext:[],ag:[],nm:'가상 취소 사유'})))[1].id, a=(await P1(OW,'mt/new',{body,d:days(TD,-3)}))[1].id, b=(await P1(OW,'mt/new',{body,d:TD}))[1].id;
  const rv=async i=>(await G1(OW,'mt/meet/'+i))[1].meet.rev;
  await P1(OW,'mt/meet/'+b+'/att',{rev:await rv(b),rows:[{uid:OW.id},{uid:OT.id}]});
  ck((await P1(OW,'mt/meet/'+a+'/cancel',{why:' '}))[0]===400 && (await P1(OW,'mt/meet/'+a+'/cancel',{why:'가상 사유'}))[0]===200,'MC01 취소는 사유가 있어야 함');
  const L=(await G1(OW,'mt/body/'+body))[1].meets, O=(await G1(OT,'mt/body/'+body))[1];
  ck(L.find(m=>m.id===a)?.why==='가상 사유' && L.find(m=>m.id===b)?.why==='','MC02 목록에 사유',L.map(m=>m.why));
  ck(O.ok && O.meets.length===1 && O.meets[0].id===b && !JSON.stringify(O).includes('가상 사유'),'MC03 다른 회의에만 참석한 사람에게는 사유가 가지 않음',O.meets);
}
/* 3.162.0 회의 요청 길이는 JSON 전체의 문자열 길이 */
{
  const body=(await P1(OW,'mt/body',BD({cyc:'n',mem:[],ext:[],ag:[],nm:'가상 경계 회의'})))[1].id;
  const create=async()=> (await P1(OW,'mt/new',{body,d:TD}))[1].id;
  const id=await create(), other=await create(), p='mt/meet/'+id+'/';
  const detail=async()=> (await G1(OW,'mt/meet/'+id))[1].meet;
  const sized=(obj,n)=>{
    const data={...obj,pad:''};
    data.pad='가'.repeat(n-JSON.stringify(data).length);
    if(JSON.stringify(data).length!==n) throw Error('요청 길이');
    return data;
  };
  const rv=(await detail()).rev;
  const codes=async (m,who,tail,n)=> (await call(who,m,p+tail,sized({rev:rv},n)))[0];
  const methods=[];
  for(const m of ['PUT','PATCH']) for(const tail of ['save','fin']) methods.push(await codes(m,OW,tail,65537));
  ck(methods.every(x=>x===413),'MB04 저장용 POST 외에는 기본 한도',methods);
  const noUser=[await codes('POST',null,'save',65537),await codes('POST',null,'fin',65537),await codes('POST',null,'save',65536)];
  ck(noUser[0]===413 && noUser[1]===413 && [401,403,404].includes(noUser[2]),'MB05 미로그인 기본 한도 및 저장 거절',noUser);
  const paths=[];
  for(const tail of ['att','cancel','save/more']) paths.push(await codes('POST',OW,tail,65537));
  ck(paths.every(c=>c===413) && (await detail()).rev===rv,'MB06 다른 동작 및 경로 길이에는 기본 한도',paths);
  const rc=await codes('POST',OW,'save',200000), v=(await detail()).rev;
  ck(rc===200 && v===rv+1 && await codes('POST',OW,'save',200001)===413 && (await detail()).rev===v,'MB07 저장 200000자 경계와 거절 뒤 판 유지');
  const att=await P1(OW,p+'att',{rev:v,rows:[{uid:OW.id,st:'yes'},{uid:OT.id}]});
  const fin=async n=>(await P1(OW,p+'fin',sized({rev:att[1].rev,note:'가상 확정'},n)))[0];
  ck(await fin(200001)===413 && (await detail()).rev===att[1].rev && await fin(200000)===200 && (await detail()).same===1,'MB08 확정 200000자 경계와 지문 유지');
  await P1(OW,p+'open',{why:'가상 취소 준비'});
  await P1(OW,p+'cancel',{why:'첫 일정 변경'});
  await P1(OW,'mt/meet/'+other+'/cancel',{why:'둘째 일정 변경'});
  const list=async U=>(await G1(U,'mt/body/'+body))[1];
  const one=await list(OT), both=await list(TM);
  ck(one.meets.length===1 && one.meets[0].id===id && one.meets[0].why==='첫 일정 변경' && !JSON.stringify(one).includes('둘째 일정 변경'),'MC04 단발 참석자는 취소된 두 회의 중 본인 회의 사유만 확인');
  ck(both.meets.length===2 && both.meets.some(x=>x.why==='첫 일정 변경') && both.meets.some(x=>x.why==='둘째 일정 변경'),'MC05 회의체 열람자는 두 취소 사유 모두 확인');
  await P1(OW,p+'open',{why:'재개'});
  ck((await list(OT)).meets[0].why==='','MC06 취소를 되돌리면 목록 사유 비움');
}
console.log(`== gapi_mt: ${OKN} 통과 · ${BAD.length} 실패`); BAD.forEach(b => console.log('  - ' + b)); fs.unlinkSync(tmp); process.exit(BAD.length ? 1 : 0);
