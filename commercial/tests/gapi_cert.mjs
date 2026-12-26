import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_cert_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 18: 제증명 — 신청 · 권한(인사 담당 hr 3) · 회사 정보 필수 · 발급 번호 · 지문 · 진위 확인 · 경력 이력 · 반려 · 취소. 실행: node tests/gapi_cert.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), HR = await mkUser('hr', '인사 담당', '인사팀'), A = await mkUser('ua', '직원 가', '영업기획팀'), B = await mkUser('ub', '직원 나', '재무팀'), V = await mkUser('uv', '조회 전용', '재무팀', 'V');
await call(AD, 'POST', 'acl', { sys: 'hr', lvl: 3, wk: 'u', who: HR.id, scope: 'all' });
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n;
{ const [s1] = await call(A, 'POST', 'cert', { kind: 'x', purpose: '은행' }), [s2] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '' }), [s3] = await call(V, 'POST', 'cert', { kind: 'emp', purpose: '은행' }), [s4, r4] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '은행 제출', sub: '하늘은행' });
  globalThis.C1 = r4.id; ck(s1 === 400 && s2 === 400 && s3 === 403 && s4 === 200, '신청 검사: 종류 · 용도 · 조회 전용 불가', [s1, s2, s3, s4]); }
{ const [, t1] = await call(HR, 'GET', 'cert/todo'), [, t2] = await call(B, 'GET', 'cert/todo'), [g1] = await call(B, 'GET', 'cert/' + C1), [o1] = await call(B, 'POST', `cert/${C1}/ok`), [o2, r2] = await call(HR, 'POST', `cert/${C1}/ok`);
  ck(t1.rows.length === 1 && t2.rows.length === 0 && g1 === 404 && o1 === 404 && o2 === 400 && /회사 정보/.test(r2.err), '처리 권한: 인사 담당만 · 회사 정보가 없으면 발급 안 됨', [t1.rows.length, g1, o1, o2, r2.err]); }
{ const [c1] = await call(A, 'POST', 'cert/co', { co_nm: 'x' }), [c2] = await call(AD, 'POST', 'cert/co', { co_nm: '시험 항공', co_ceo: '홍길동', co_addr: '서울' }), [o1, r1] = await call(HR, 'POST', `cert/${C1}/ok`);
  ck(c1 === 404 && c2 === 200 && o1 === 400 && /입사일/.test(r1.err), '회사 정보는 관리자만 · 입사일이 없으면 발급 안 됨', [c1, c2, o1, r1.err]); }
await call(HR, 'POST', 'hr/emp', { uid: A.id, eno: 'E1001', join_d: '2019-03-02', etype: 'reg' });
sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES('영업기획팀','영업본부','',0,?) ON CONFLICT(nm) DO NOTHING`).run(Date.now()); { const [m0, r0] = await call(HR, 'POST', 'hr/moves', { uid: A.id, d: '2022-01-01', kind: 'move', chg: { dept: '영업기획팀', ttl: '대리' } }); if (m0 !== 200) console.log('MV', r0); }
{ const [o1, r1] = await call(HR, 'POST', `cert/${C1}/ok`), [o2] = await call(HR, 'POST', `cert/${C1}/ok`), [, g] = await call(A, 'GET', 'cert/' + C1), [p1] = await call(A, 'POST', `cert/${C1}/print`), [p2] = await call(HR, 'POST', `cert/${C1}/print`);
  ck(o1 === 200 && /^CERT-\d{4}-0001$/.test(r1.no) && o2 === 409 && g.c.data.nm === '직원 가' && g.c.data.join_d === '2019-03-02' && g.c.data.co_nm === '시험 항공' && g.c.hash.length === 64 && g.can.print === 1 && p1 === 200 && p2 === 404 && n1(`SELECT prints n FROM cert_reqs WHERE id=?`, C1) === 1, '발급: 번호 · 발급 때 정보 · 지문 · 인쇄 기록(본인만)', [o1, r1, o2, p1, p2]);
  const [, v1] = await call(B, 'GET', `cert/verify?no=${g.c.no}&h=${g.c.hash.slice(0, 12)}`), [, v2] = await call(B, 'GET', `cert/verify?no=${g.c.no}&h=000000000000`), [v3] = await call(B, 'GET', `cert/verify?no=${g.c.no}&h=abc`);
  sq.prepare(`UPDATE cert_reqs SET data=json_set(data, '$.ttl', '부장') WHERE id=?`).run(C1); const [, v4] = await call(B, 'GET', `cert/verify?no=${g.c.no}&h=${g.c.hash.slice(0, 12)}`);
  ck(v1.valid === 1 && v1.nm === '직원 가' && v2.valid === 0 && v3 === 400 && v4.valid === 0, '진위 확인: 번호 + 지문 12자리 · 틀리면 무효 · 내용을 수정하면 무효', [v1, v2, v3, v4]); }
{ const [, r] = await call(A, 'POST', 'cert', { kind: 'career', purpose: '비자' }), [o] = await call(HR, 'POST', `cert/${r.id}/ok`), [, g] = await call(A, 'GET', 'cert/' + r.id);
  ck(o === 200 && g.c.data.hist.length >= 1 && g.c.data.hist.some(h => h.ttl === '대리') && /0002$/.test(g.c.no), '경력증명서: 발령 이력 포함 · 번호 이어서', g.c.data.hist); }
{ const [, r] = await call(B, 'POST', 'cert', { kind: 'emp', purpose: '제출' }), [j1] = await call(HR, 'POST', `cert/${r.id}/rej`, { memo: '' }), [j2] = await call(HR, 'POST', `cert/${r.id}/rej`, { memo: '입사일 확인 필요' }), [, my] = await call(B, 'GET', 'cert/my');
  const [, r2] = await call(B, 'POST', 'cert', { kind: 'emp', purpose: '제출' }), [x1] = await call(A, 'POST', `cert/${r2.id}/cancel`), [x2] = await call(B, 'POST', `cert/${r2.id}/cancel`), [x3] = await call(B, 'POST', `cert/${r2.id}/cancel`);
  ck(j1 === 400 && j2 === 200 && my.rows.find(x => x.id === r.id).memo === '입사일 확인 필요' && x1 === 404 && x2 === 200 && x3 === 409, '반려(사유 필수) · 본인만 취소 · 처리된 뒤 취소 불가', [j1, j2, x1, x2, x3]); }
/* 판 18: 연차 현황(wk/leave) */
{ const td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), [ty] = td.split('-').map(Number), yrs = (td.slice(5) >= '03-02' ? ty : ty - 1) - 2019, grant = Math.min(25, 15 + Math.floor((yrs - 1) / 2));
  const D = 864e5, now0 = Date.now(), ins = (s, days, note) => sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES(?,?,'lv',?,?,?,'apv',?,'done','2026-01',?,'sys',?,?)`).run('lv' + s, A.id, s, s + days * D, days, 'ref' + s, note, now0, now0);
  ins(now0 - 3 * D, 2, '연차'); ins(now0 - 5 * D, 0.5, '반차(오전)'); ins(now0 - 7 * D, 1, '병가'); ins(now0 + 5 * D, 1, '연차');
  const [, r] = await call(A, 'GET', 'wk/leave'), [s2] = await call(B, 'GET', 'wk/leave?uid=' + A.id), [, r3] = await call(B, 'GET', 'wk/leave');
  ck(r.grant === grant && r.used === 2.5 && r.plan === 1 && r.left === grant - 3.5 && r.rows.length === 4 && r.rows.filter(x => !x.ded).length === 1 && s2 === 404 && r3.none === 1, '연차 현황: 근속 연수별 발생 · 연차 · 반차만 차감(병가 제외) · 사용 · 예정 · 잔여 · 다른 사람은 근태 권한 필요', [r, s2, r3]); }
/* GPT 검수 W461 조치 */
{ // W461-01: 동시 발급 — 번호가 겹치지 않음
  const [, a] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '동시 1' }), [, b2] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '동시 2' });
  const R2 = await Promise.all([call(HR, 'POST', `cert/${a.id}/ok`), call(HR, 'POST', `cert/${b2.id}/ok`)]), nos = R2.map(x => x[1].no);
  const v = await Promise.all(R2.map(async (x, i) => { const [, g] = await call(A, 'GET', 'cert/' + [a.id, b2.id][i]); return (await call(B, 'GET', `cert/verify?no=${g.c.no}&h=${g.c.hash.slice(0, 12)}`))[1].valid; }));
  ck(R2.every(x => x[0] === 200) && nos[0] !== nos[1] && v.every(x => x === 1), 'W461-01 동시 발급: 서로 다른 번호 · 둘 다 유효', [nos, v]); }
{ // W463-01: 기존 번호가 겹쳐 고유 색인이 없는 DB에서도 새 동시 발급 번호는 서로 다름
  sq.exec(`DROP INDEX IF EXISTS cert_no`); const yr = new Date().getFullYear(), dup = `CERT-${yr}-0900`; sq.prepare(`UPDATE cert_reqs SET no=? WHERE id IN (SELECT id FROM cert_reqs WHERE st='ok' LIMIT 2)`).run(dup);
  const [, a] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '동시 3' }), [, b2] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '동시 4' });
  const R2 = await Promise.all([call(HR, 'POST', `cert/${a.id}/ok`), call(HR, 'POST', `cert/${b2.id}/ok`)]), nos = R2.map(x => x[1].no);
  ck(R2.every(x => x[0] === 200) && nos[0] !== nos[1] && nos.every(n => n > dup), 'W463-01 겹친 번호가 있는 DB: 새 동시 발급 번호는 서로 다르고 기존 최대 다음', nos); }
{ // W461-03: 주소 · 대표 전화도 지문에
  const [, a] = await call(A, 'POST', 'cert', { kind: 'emp', purpose: '주소 시험' }); await call(HR, 'POST', `cert/${a.id}/ok`); const [, g] = await call(A, 'GET', 'cert/' + a.id);
  sq.prepare(`UPDATE cert_reqs SET data=json_set(data, '$.co_addr', '다른 주소') WHERE id=?`).run(a.id); const [, v] = await call(B, 'GET', `cert/verify?no=${g.c.no}&h=${g.c.hash.slice(0, 12)}`);
  ck(g.c.data.cv === 2 && v.valid === 0, 'W461-03 주소를 변경하면 무효', [g.c.data.cv, v]); }
{ // W461-08: 본인 신청은 발급 · 반려 단추 없음
  const [, a] = await call(HR, 'POST', 'cert', { kind: 'emp', purpose: '본인' }), [, g] = await call(HR, 'GET', 'cert/' + a.id);
  ck(g.can.dec === 0 && g.can.cancel === 1, 'W461-08 본인 신청: 처리 단추 없음 · 취소만', g.can); }
{ // W461-02: 직접 저장하면 시연 표시가 지워짐
  sq.prepare(`INSERT INTO settings(k, v) VALUES('co_demo','1') ON CONFLICT(k) DO UPDATE SET v='1'`).run(); await call(AD, 'POST', 'cert/co', { co_nm: '진짜 항공', co_ceo: '대표' });
  const n = sq.prepare(`SELECT COUNT(*) n FROM settings WHERE k='co_demo'`).get().n; ck(n === 0, 'W461-02 회사 정보를 직접 저장하면 시연 표시 삭제', n); }
{ // W461-04 · 07: 기념일을 걸친 휴가 나눠 셈 · 2월 29일 입사자
  const D = 864e5, td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), jd = (+td.slice(0, 4) - 6) + td.slice(4), start = Date.parse(td + 'T00:00:00Z') - 9 * 3600e3 - D;
  await call(HR, 'POST', 'hr/emp', { uid: B.id, join_d: jd }); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES('lvx', ?, 'lv', ?, ?, 2, 'apv', 'refx', 'done', '2026-01', '연차', 'sys', 0, 0)`).run(B.id, start, start + 2 * D);
  const [, r] = await call(B, 'GET', 'wk/leave'); await call(HR, 'POST', 'hr/emp', { uid: B.id, join_d: '2024-02-29' }); const [, r2] = await call(B, 'GET', 'wk/leave'), okD = d => !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(Date.parse(d + 'T00:00:00Z')).toISOString().slice(0, 10) === d;
  ck(r.from === td && r.used + r.plan === 1 && okD(r2.from) && okD(r2.to), 'W461-04 기념일을 걸친 2일 휴가는 새 연도에 1일만 · W461-07 2월 29일 입사자도 실제 날짜', [r.from, r.used, r.plan, r2.from, r2.to]); }
{ // W461-07(재확인): 2월 29일 입사자 — 평년 2월 28일 당일에 1년차가 시작
  const real = Date.now; Date.now = () => Date.parse('2025-02-28T03:00:00Z'); const [, r] = await call(B, 'GET', 'wk/leave'); Date.now = () => Date.parse('2025-02-27T03:00:00Z'); const [, r0] = await call(B, 'GET', 'wk/leave'); Date.now = real;
  ck(r.from === '2025-02-28' && r.to === '2026-02-28' && r.grant === 15 && r0.from === '2024-02-29', 'W461-07 평년 2월 28일 = 기념일(그날부터 15일) · 전날은 아직 첫해', [r.from, r.to, r.grant, r0.from]); }
console.log(`\n${OKN}건 통과, ${BAD.length}건 실패`); fs.unlinkSync(tmp); if (BAD.length) { console.log(BAD.join('\n')); process.exit(1); }
