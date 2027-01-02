// 3.166.0 연차 일수에서 쉬는 날 빼기 · 공휴일 — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_lv.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_lv_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null, FAIL = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } if (FAIL && FAIL.n > 0 && FAIL.re.test(this.sql)) { FAIL.n--; throw new Error('시험용 실패'); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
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

const HR1 = await mkUser('hr1', '근태 담당', '경영지원팀'), HRM = await mkUser('hrm', '인사 팀장', '경영지원팀'), CS = await mkUser('cs', '승무원 스케줄 담당', '객실팀'); for (const U of [HR1, HRM]) sq.prepare(`UPDATE users SET hq='경영본부' WHERE id=?`).run(U.id); sq.prepare(`UPDATE users SET hq='운항본부' WHERE id=?`).run(CS.id);
for (const [sys, lvl, U] of [['att', 3, HR1], ['att', 4, HRM], ['crew', 3, CS]]) { [st] = await call(AD, 'POST', 'acl', { sys, lvl, wk: 'u', who: U.id, scope: 'all' }); if (st !== 200) throw new Error('acl ' + sys); }
[st] = await call(MK, 'POST', 'acl', { sys: 'pay', lvl: 4, wk: 'u', who: P1.id, scope: 'all' });
const TZ = 9 * 3600e3, nowD = new Date(Date.now() + TZ), PY = nowD.getUTCMonth() === 0 ? nowD.getUTCFullYear() - 1 : nowD.getUTCFullYear(), PM = nowD.getUTCMonth() === 0 ? 12 : nowD.getUTCMonth(), ym1 = `${PY}-${String(PM).padStart(2, '0')}`, ym0 = nowD.toISOString().slice(0, 7);
const at = (d, h, mi) => Date.UTC(PY, PM - 1, d, h, mi || 0) - TZ, H1 = 3600e3;   // 지난달 d일 h시(회사 시각)
const put = (U, src, rows) => call(U, 'POST', 'wk/duties', { src, rows }), get = (U, q) => call(U, 'GET', 'wk/duties?' + q), dr = id => sq.prepare(`SELECT * FROM wk_duties WHERE id=?`).get(id), all = `from=${at(1, 0)}&to=${at(28, 0) + 10 * 864e5}`;
const set = (U, o) => sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, job, base, st, u) VALUES(?,?,?,?,?,'on',1) ON CONFLICT(uid) DO UPDATE SET eno=excluded.eno, join_d=excluded.join_d, job=excluded.job, base=excluded.base`).run(U.id, 'T' + U.n, o.join || '2020-01-15', o.job || 'gen', o.base || '');
await call(E1, 'GET', 'wk/leave'); for (const U of [E1, E2, C1]) set(U, {}); set(C1, { job: 'cc', base: 'ICN' });
const days = async (U, k, f, t) => (await call(U, 'GET', `wk/lvdays?from=${f}&to=${t}&kind=${encodeURIComponent(k)}`))[1];
j = await days(E1, '연차', '2027-01-08', '2027-01-11'); ck(j.days === 2 && j.span === 4 && j.off.map(x => x.nm).join() === '토요일,일요일' && j.cty === 'KR', 'L01 금 ~ 월 연차 = 2일(주말 제외)', j);
j = await days(E1, '연차', '2027-02-05', '2027-02-10'); ck(j.days === 2 && j.off.length === 4 && j.off.some(x => x.nm === '대체공휴일(설날)'), 'L02 설 연휴를 끼면 앞뒤 2일만', j);
j = await days(E1, '경조 휴가', '2027-01-08', '2027-01-11'); ck(j.days === 4 && j.cal === 'kind', 'L03 경조 휴가는 달력 날짜', j);
j = await days(E1, '반차(오전)', '2027-01-08', '2027-01-08'); let j2 = await days(E1, '반차(오전)', '2027-01-09', '2027-01-09'); ck(j.days === 0.5 && j2.days === 0, 'L04 반차 0.5일 · 토요일 반차 0일', [j, j2]);
j = await days(C1, '연차', '2027-01-08', '2027-01-11'); ck(j.days === 4 && j.cal === 'crew', 'L05 승무원은 달력 날짜', j);
[st, j] = await call(HR1, 'POST', 'wk/duties', { src: 'shift', rows: [{ uid: E2.id, kind: 'sh', s: Date.UTC(2027, 0, 4, 0), e: Date.UTC(2027, 0, 4, 9) }] }); j2 = await days(E2, '연차', '2027-01-08', '2027-01-11'); const j3 = await days(E2, '연차', '2027-04-09', '2027-04-12');
ck(st === 200 && j2.days === 4 && j2.cal === 'shift' && j3.days === 2 && j3.cal === '', 'L06 근무표에 든 교대 근무자는 달력 날짜 · 45일 밖이면 일반직 셈', [j2, j3]);
set(E1, { base: 'NRT' }); j = await days(E1, '연차', '2027-05-12', '2027-05-14'); j2 = await days(E1, '연차', '2027-03-19', '2027-03-23'); ck(j.cty === 'JP' && j.days === 3 && j2.days === 2, 'L07 일본 근무는 일본 공휴일(5/13은 근무일 · 3/22 振替休日)', [j, j2]);
await call(P1, 'GET', 'pay/runs'); [st, j] = await call(P1, 'POST', 'pay/emp', { rows: [{ uid: E1.id, ym: '2027-01', base: 3000000 }] }); j2 = await days(E1, '연차', '2027-05-12', '2027-05-14'); ck(st === 200 && j2.cty === 'KR' && j2.days === 2, 'L08 급여 기준의 근무 국가가 먼저', [st, j, j2]); set(E1, {});
for (const q of ['from=2027-01-11&to=2027-01-08', 'from=2027-02-30&to=2027-03-02', '']) { [st] = await call(E1, 'GET', 'wk/lvdays?kind=x&' + q); ck(st === 400, 'L09 틀린 기간 400 ' + q); }
/* 결재 → 근태 */
sq.prepare(`UPDATE depts SET head=? WHERE nm='객실팀'`).run(CS.id);
const req = (U, f, t, k, ap) => call(U, 'POST', 'apv/docs', { form: 'f_leave', ttl: '휴가', body: { kind: k || '연차', from: f, to: t, why: '' }, line: [{ kind: 'apv', uids: [(ap || Tm).id] }] }), row1 = id => sq.prepare(`SELECT * FROM wk_duties WHERE ref=? AND src='apv'`).get(id);
[st, j] = await req(E1, '2027-01-08', '2027-01-11'); const L1 = j.id; [st] = await call(Tm, 'POST', `apv/docs/${L1}/act`, { act: 'ok', memo: '' }); ck(st === 200 && row1(L1).days === 2 && row1(L1).e - row1(L1).s === 4 * 864e5, 'L10 승인되면 휴가 줄은 4일 걸침 · 일수 2', row1(L1));
[st, j] = await req(E1, '2027-01-09', '2027-01-10'); ck(st === 400 && /쉬는 날/.test(j.err), 'L11 모두 쉬는 날이면 상신 안 됨', [st, j]); [st, j] = await req(E1, '2027-01-09', '2027-01-10', '병가'); ck(st === 200, 'L12 병가는 주말만 선택해도 됨', j);
[st, j] = await req(C1, '2027-01-09', '2027-01-10', '연차', CS); await call(CS, 'POST', `apv/docs/${j.id}/act`, { act: 'ok', memo: '' }); ck(row1(j.id).days === 2, 'L13 승무원의 주말 연차 = 2일', row1(j.id));
/* 연차 연도 경계: 입사 기념일 1월 15일(금)에 걸친 1/14(목) ~ 1/19(화) — 평일 4일(14 · 15 · 18 · 19) */
[st, j] = await req(E1, '2027-01-14', '2027-01-19'); const L2 = j.id; await call(Tm, 'POST', `apv/docs/${L2}/act`, { act: 'ok', memo: '' }); ck(row1(L2).days === 4, 'L14 경계를 걸친 휴가 = 4일', row1(L2));
{ const go = async d => { SKEW = Date.parse(d + 'T03:00:00Z') - _now(); return 0; }; const T0 = { r: row1(L2) }, F0 = Date.UTC(2026, 0, 15) - TZ, F1 = Date.UTC(2027, 0, 15) - TZ, F2 = Date.UTC(2028, 0, 15) - TZ; ck(T.lvPart && T.lvPart(T0.r, F0, F1, 9) === 1 && T.lvPart(T0.r, F1, F2, 9) === 3, 'L15 앞 연도 1일 · 뒤 연도 3일(주말 제외)', T.lvPart ? [T.lvPart(T0.r, F0, F1, 9), T.lvPart(T0.r, F1, F2, 9)] : 'lvPart 없음');
  ck(T.lvPart({ s: F1 - 2 * 864e5, e: F1 + 2 * 864e5, days: 4 }, F0, F1, 9) === 2 && T.lvPart({ s: F1 - 864e5, e: F1, days: 0.5 }, F0, F1, 9) === 0.5 && T.lvPart({ s: F1, e: F1 + 864e5, days: 1 }, F0, F1, 9) === 0, 'L16 달력 날짜로 센 휴가 · 반차 · 범위 밖'); }
/* GitHub 검수 P1: 공휴일이 낀 휴가가 기념일을 걸칠 때 — 1월 1일 입사, 2026-12-31(목) ~ 2027-01-04(월) = 2일, 연도마다 1일 */
{ set(E2, { join: '2020-01-01' }); sq.prepare(`DELETE FROM wk_duties WHERE uid=?`).run(E2.id); const [, z] = await req(E2, '2026-12-31', '2027-01-04'); await call(Tm, 'POST', `apv/docs/${z.id}/act`, { act: 'ok', memo: '' }); const w = row1(z.id), off = (sq.prepare(`SELECT v FROM meta WHERE k=?`).get('lvoff:' + w.id) || {}).v, X = Object.assign({}, w, { off }), Y = y => Date.UTC(y, 0, 1) - TZ;
  ck(w.days === 2 && T.lvPart(X, Y(2026), Y(2027), 9) === 1 && T.lvPart(X, Y(2027), Y(2028), 9) === 1, 'L26 공휴일이 낀 휴가도 연도마다 정확히 1일', [w.days, off]);
  await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-01-01', del: 1 }); const real = Date.now; SKEW = Date.UTC(2026, 11, 20) - _now(); let l26 = (await call(E2, 'GET', 'wk/leave'))[1]; ck(l26.plan === 1 && l26.to === '2027-01-01', 'L27 공휴일 목록이 바뀌어도 승인된 휴가의 연도별 몫은 그대로(2026년 연차 연도 1일)', l26);
  SKEW = Date.UTC(2027, 0, 10) - _now(); await call(E2, 'POST', 'login', { lid: 'e2', pw: 'New-pass-e2-9' }); l26 = (await call(E2, 'GET', 'wk/leave'))[1]; ck(l26.used === 1 && l26.from === '2027-01-01', 'L28 다음 연차 연도에도 1일', l26); SKEW = 0; await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-01-01' }); }
/* 공휴일 관리 */
for (const U of [E1, Tm, CS, P1]) { const [a] = await call(U, 'GET', 'wk/hol?y=2027'), [b] = await call(U, 'POST', 'wk/hol', { cty: 'KR', d: '2027-07-01', nm: 'x' }); ck(a === 404 && b === 404, 'L17 공휴일 관리는 전사 근태 3부터 ' + U.n); }
[st, j] = await call(HR1, 'GET', 'wk/hol?y=2027'); ck(st === 200 && j.KR.length === 24 && j.JP.length === 17 && j.KR.every(x => !x.own), 'L18 2027년 기본표: 한국 24일 · 일본 17일', [j.KR.length, j.JP.length]);
[st] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-01-11', nm: '창립기념일' }); j = await days(E1, '연차', '2027-01-08', '2027-01-11'); ck(st === 200 && j.days === 1 && j.off.some(x => x.nm === '창립기념일') && row1(L1).days === 2, 'L19 회사가 더한 날도 빠짐 · 이미 승인된 휴가는 그대로', j);
[st] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-01-11', nm: '또' }); const [b2] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-13-01', nm: 'x' }), [b3] = await call(HR1, 'POST', 'wk/hol', { cty: 'US', d: '2027-07-04', nm: 'x' }), [b4] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-07-01', nm: ' ' }); ck(st === 409 && b2 === 400 && b3 === 400 && b4 === 400, 'L20 겹침 409 · 틀린 날짜 · 국가 · 빈 이름 400', [st, b2, b3, b4]);
[st] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-05-05', del: 1 }); j = await days(E1, '연차', '2027-05-05', '2027-05-05'); const [b5] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-05-05', del: 1 }), [, h] = await call(HR1, 'GET', 'wk/hol?y=2027'); ck(st === 200 && j.days === 1 && b5 === 409 && h.del.KR.length === 1, 'L21 기본 공휴일도 제외할 수 있음', [st, j, b5]);
[st] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-05-05' }); j = await days(E1, '연차', '2027-05-05', '2027-05-06'); ck(st === 200 && j.days === 1, 'L22 되돌리기', j); [st] = await call(HR1, 'POST', 'wk/hol', { cty: 'KR', d: '2027-01-11', del: 1 }); j = await days(E1, '연차', '2027-01-08', '2027-01-11'); ck(st === 200 && j.days === 2, 'L23 더한 날 지우기', j);
{ const ob = GDB.batch; GDB.batch = list => { GDB.batch = ob; sq.prepare(`UPDATE settings SET v=? WHERE k='hol'`).run(JSON.stringify({ KR: { add: { '2027-12-31': '종무일' }, del: [] }, JP: { add: {}, del: [] } })); return ob.call(GDB, list); }; }; [st] = await call(HR1, 'POST', 'wk/hol', { cty: 'JP', d: '2027-12-30', nm: '年末休業' }); [, j] = await call(HR1, 'GET', 'wk/hol?y=2027'); ck(st === 409 && j.KR.some(x => x.d === '2027-12-31') && !j.JP.some(x => x.d === '2027-12-30'), 'L24 동시에 수정하면 뒤의 저장은 409 · 앞의 것 유지', st);
ck(aud('wk_hol') >= 4, 'L25 기록 남음', aud('wk_hol'));
console.log(`\n== gapi_lv: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
