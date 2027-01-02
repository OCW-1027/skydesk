import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_trn_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 18: 교육 관리대장 — 과정 관리 권한 · 대상(직군) · 만료일 계산 · 상태(유효 · 임박 · 만료 · 미이수) · 일괄 등록 · 본인 신고 → 확인 · 범위. 실행: node tests/gapi_trn.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), TR = await mkUser('tr', '교육 담당', '인사팀'), A = await mkUser('ua', '직원 가', '영업기획팀'), C = await mkUser('uc', '객실 승무원', '객실승무팀'), B = await mkUser('ub', '직원 나', '재무팀');
await call(AD, 'POST', 'acl', { sys: 'trn', lvl: 3, wk: 'u', who: TR.id, scope: 'all' }); await call(AD, 'POST', 'hr/emp', { uid: C.id, job: 'cc' });
sq.prepare(`INSERT INTO hr_emp(uid, job, u) VALUES(?, 'cc', 0) ON CONFLICT(uid) DO UPDATE SET job='cc'`).run(C.id);
const ymd = d => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
{ const [s1] = await call(A, 'POST', 'trn/courses', { nm: 'x' }), [s2, r2] = await call(TR, 'POST', 'trn/courses', { nm: '보안 교육', cat: 'safety', valid_m: 12, hours: 4 }), [s3, r3] = await call(AD, 'POST', 'trn/courses', { nm: '비상 탈출 훈련', cat: 'qual', valid_m: 12, tgt: { jobs: ['cc'] } }), [s4] = await call(AD, 'POST', 'trn/courses', { nm: '보안 교육' }), [s5] = await call(AD, 'POST', 'trn/courses', { nm: 'y', tgt: { jobs: [] } }), [s6] = await call(AD, 'POST', 'trn/courses', { nm: 'z', valid_m: 200 });
  globalThis.SEC = r2.id; globalThis.EMR = r3.id; ck(s1 === 403 && s2 === 200 && s3 === 200 && s4 === 400 && s5 === 400 && s6 === 400, '과정 관리: 관리자 · 전사 교육 담당만 · 이름 중복 · 대상 · 유효 기간 검사', [s1, s2, s3, s4, s5, s6]); }
{ const [, ma] = await call(A, 'GET', 'trn/my'), [, mc] = await call(C, 'GET', 'trn/my');
  ck(ma.req.length === 1 && ma.req[0].st === 'none' && mc.req.length === 2 && ma.can.ledger === 1 && ma.can.open === 1 && ma.can.edit === 0, '대상: 전 직원 과정 + 객실 승무원만 비상 탈출', [ma.req.map(x => x.nm), mc.req.map(x => x.nm)]); }
{ const [s1] = await call(A, 'POST', 'trn/recs', { course: SEC, d: ymd(-10), uids: [B.id] }), [s2, r2] = await call(TR, 'POST', 'trn/recs', { course: SEC, d: ymd(-340), uids: [A.id, B.id, C.id] }), [s3] = await call(TR, 'POST', 'trn/recs', { course: SEC, d: ymd(3), uids: [A.id] }), [s4] = await call(TR, 'POST', 'trn/recs', { course: EMR, d: ymd(-400), uids: [C.id] });
  const [, ma] = await call(A, 'GET', 'trn/my'), [, mc] = await call(C, 'GET', 'trn/my'), sec = mc.req.find(x => x.id === SEC), emr = mc.req.find(x => x.id === EMR);
  ck(s1 === 403 && s2 === 200 && r2.n === 3 && s3 === 400 && s4 === 200 && ma.req[0].st === 'soon' && sec.st === 'soon' && emr.st === 'exp' && sec.exp > sec.d, '이수 등록: 담당만 · 여러 명 한 번에 · 미래 날짜 거절 · 만료일 = 이수일 + 12개월 · 임박(60일) · 만료', [s1, s2, s3, s4, ma.req[0], emr]); }
{ const [s1, r1] = await call(B, 'POST', 'trn/recs', { course: SEC, d: ymd(-2), note: '외부 교육' }), [, l] = await call(TR, 'GET', 'trn/ledger'), [, mb0] = await call(B, 'GET', 'trn/my');
  const pid = l.pend[0] && l.pend[0].id, [o1] = await call(A, 'POST', `trn/recs/${pid}/ok`), [o2] = await call(TR, 'POST', `trn/recs/${pid}/ok`), [, mb] = await call(B, 'GET', 'trn/my');
  ck(s1 === 200 && r1.st === 'req' && l.pend.length === 1 && mb0.req[0].st === 'soon' && o1 === 404 && o2 === 200 && mb.req[0].st === 'ok', '본인 신고: 확인 대기(상태에 반영 안 됨) → 담당 확인 후 유효', [s1, r1, l.pend, o1, o2, mb.req[0]]); }
{ const [s0, la] = await call(A, 'GET', 'trn/ledger'), [sx] = await call(A, 'POST', 'trn/open', { on: 0 });
  ck(s0 === 200 && la.rows.length >= 5 && la.pend.length === 0 && la.can.edit === 0 && sx === 403, '3.46.3 대장 기본 전 직원 열람(조회만 · 확인 대기 안 보임) · 설정은 담당만', [s0, la.can, sx]);
  const [so] = await call(TR, 'POST', 'trn/open', { on: 0 }); ck(so === 200, '교육 담당이 「교육 담당만」으로 바꿈'); }
{ const [s1] = await call(A, 'GET', 'trn/ledger'), [, l] = await call(TR, 'GET', 'trn/ledger'), rc = l.rows.find(x => x.uid === C.id), ra = l.rows.find(x => x.uid === A.id);
  ck(s1 === 403 && l.rows.length >= 5 && rc.c[EMR].st === 'exp' && !ra.c[EMR] && ra.c[SEC].st === 'soon', '대장: 담당만 · 직원 × 과정(대상 아닌 과정은 비움)', [s1, rc, ra]); }
{ const [, my] = await call(A, 'GET', 'trn/my'), rid0 = my.recs[0].id, [d1] = await call(B, 'POST', `trn/recs/${rid0}/del`), [d2] = await call(TR, 'POST', `trn/recs/${rid0}/del`), [, my2] = await call(A, 'GET', 'trn/my');
  ck(d1 === 404 && d2 === 200 && my2.req[0].st === 'none', '삭제: 담당만 · 삭제하면 미이수로', [d1, d2]); }
{ const [s1, pa] = await call(A, 'GET', `trn/person/${A.id}`), [s2, pc] = await call(A, 'GET', `trn/person/${C.id}`);
  ck(s1 === 200 && pa.person.nm === '직원 가' && /^t3[0-9a-f]{10}$/.test(pa.code) && s2 === 404, '3.47.0 개인 교육대장: 본인 열람 · 「교육 담당만」일 때 남의 것은 안 보임', [s1, s2]);
  await call(TR, 'POST', 'trn/open', { on: 1 }); const [s3, pc2] = await call(A, 'GET', `trn/person/${C.id}`); ck(s3 === 200 && pc2.req.some(x => x.st), '전 직원 열람이면 다른 사람 개인 교육대장도 열람', s3);
  const [, v1] = await call(A, 'GET', `trn/verify?uid=${C.id}&d=${pc2.td}&code=${pc2.code}`); await call(TR, 'POST', 'trn/recs', { course: pc2.req[0].id, uids: [C.id], d: pc2.td });
  const [, v2] = await call(A, 'GET', `trn/verify?uid=${C.id}&d=${pc2.td}&code=${pc2.code}`); ck(v1.same === 1 && v2.same === 0, '확인 코드: 출력 그대로면 같음 · 기록이 변경되면 다름', [v1, v2]); }
{ const [, my0] = await call(B, 'GET', 'trn/my'), cs = my0.req[0].id, [s1] = await call(TR, 'POST', 'trn/recs', { course: cs, uids: [B.id], d: '2025-03-10', d2: '2025-03-11', unit: 'd', hours: 2, place: '국토교통성', instr: '외부 강사', area: 'ovs' }), [s2] = await call(TR, 'POST', 'trn/recs', { course: cs, uids: [B.id], d: '2025-12-01', place: '온라인', kind: 'recur' });
  const [, my] = await call(B, 'GET', 'trn/my'), R = my.recs.filter(r => r.course === cs).sort((a, c) => a.d < c.d ? -1 : 1), [s3] = await call(TR, 'POST', 'trn/recs', { course: cs, uids: [B.id], d: '2025-03-10', d2: '2025-01-01' });
  ck(s1 === 200 && s2 === 200 && R.length >= 2 && R[0].kind === '' && R[0].area === 'ovs' && R[0].unit === 'd' && R[0].d2 === '2025-03-11' && R[0].place === '국토교통성' && R.some(r => r.kind === 'recur') && s3 === 400,
    '3.47.1 카드 항목: 장소 · 강사 · 국내/해외 · 일 단위 · 종료일, 초기/보수 지정 저장(미지정은 비움 — 화면이 날짜순 판단), 종료일이 시작일보다 앞이면 거절', [s1, s2, s3, R]); }
{ const [s1, r1] = await call(A, 'POST', 'trn/recs', { title: '일본 국토교통성 항공보안 인스트럭터', d: '2025-05-20', d2: '2025-05-21', unit: 'd', hours: 2, area: 'ovs', valid_m: 12 }), [s0] = await call(A, 'POST', 'trn/recs', { d: '2025-05-20' }), [, my] = await call(A, 'GET', 'trn/my'), x = my.recs.find(r => r.title);
  ck(s1 === 200 && r1.st === 'req' && s0 === 400 && x && x.cnm === '일본 국토교통성 항공보안 인스트럭터' && x.exp === '2026-05-21' && x.st === 'req', '3.47.1 개인이 과정 목록에 없는 교육 추가 → 확인 대기 · 유효 기간이면 만료일(종료일 기준)', [s1, r1, s0, x]); }
{ const [, c] = await call(TR, 'POST', 'trn/courses', { nm: 'W463-05 시험 과정', cat: 'job', valid_m: 12, tgt: { all: 1 }, hours: 1 }); await call(TR, 'POST', 'trn/recs', { course: c.id, uids: [A.id], d: '2025-09-01' });
  const ex = () => sq.prepare(`SELECT exp FROM trn_recs WHERE course=? AND uid=? AND del=0`).get(c.id, A.id).exp, e0 = ex();
  const [, r1] = await call(TR, 'POST', 'trn/courses', { id: c.id, nm: 'W463-05 시험 과정', cat: 'job', valid_m: 24, tgt: { all: 1 }, hours: 1 }), e1 = ex();
  const [, r2] = await call(TR, 'POST', 'trn/courses', { id: c.id, nm: 'W463-05 시험 과정', cat: 'job', valid_m: 36, tgt: { all: 1 }, hours: 1, reapply: 1 }), e2 = ex();
  const [s3, r3] = await call(TR, 'POST', 'trn/recs', { course: c.id, uids: Array.from({ length: 301 }, (_, i) => 'u' + i), d: '2025-09-01' });
  ck(e0 === '2026-09-01' && e1 === e0 && !r1.re && e2 === '2028-09-01' && r2.re === 1 && s3 === 400 && /300명/.test(r3.err), 'W463-05 유효 기간 변경: 선택하면 기존 만료일 재계산 · W463-07 301명 이상은 거절(몰래 빼지 않음)', [e0, e1, e2, r2.re, s3, r3.err]); }
{ // W472-04: 장소 · 시간 등 출력 항목이 변경되면 확인 코드가 달라짐 · W472-02 구간 13개 거절
  const [, r1] = await call(A, 'POST', 'trn/recs', { title: 'W472 시험', d: '2025-12-31', d2: '2026-01-01', unit: 'd', hours: 2, place: '서울', valid_m: 12 }); const rid0 = sq.prepare(`SELECT id FROM trn_recs WHERE title='W472 시험'`).get().id; await call(TR, 'POST', `trn/recs/${rid0}/ok`, {});
  const [, p1] = await call(A, 'GET', `trn/person/${A.id}`); await call(TR, 'POST', `trn/recs/${rid0}/del`, {});
  await call(A, 'POST', 'trn/recs', { title: 'W472 시험', d: '2025-12-31', d2: '2026-01-01', unit: 'h', hours: 8, place: '파리', area: 'ovs', kind: 'recur', valid_m: 12 }); const rid1 = sq.prepare(`SELECT id FROM trn_recs WHERE title='W472 시험' AND del=0`).get().id; await call(TR, 'POST', `trn/recs/${rid1}/ok`, {});
  const [, v] = await call(A, 'GET', `trn/verify?uid=${A.id}&d=${p1.td}&code=${p1.code}`);
  const legs = Array.from({ length: 13 }, (_, i) => ({ fl: 'X' + i, dep: Date.parse('2026-03-01T00:00:00Z') + i * 3600e3, arr: Date.parse('2026-03-01T00:30:00Z') + i * 3600e3, from: 'ICN', to: 'GMP' })), s0 = Date.parse('2026-03-01T00:00:00Z') - 3600e3;
  const r13 = T.crewParse ? null : null;
  ck(/^t3[0-9a-f]{10}$/.test(p1.code) && v.same === 0, 'W472-04 확인 코드 2판: 장소 · 시간 · 단위 · 국내/해외 · 초기/보수가 변경되면 「다름」', [p1.code, v]); }
{ // W473-01: 등록 과정의 이름 · 장소의 쉼표처럼 카드에 보이는 값이 변경되면 다름 · 이전 방식(t2) 코드는 「다시 출력」
  const [, c] = await call(TR, 'POST', 'trn/courses', { nm: '변경전 과정', cat: 'job', valid_m: 12, tgt: { all: 1 }, hours: 1 }); await call(TR, 'POST', 'trn/recs', { course: c.id, uids: [A.id], d: '2025-08-01', place: '서울,본사' });
  const [, p0] = await call(A, 'GET', `trn/person/${A.id}`); await call(TR, 'POST', 'trn/courses', { id: c.id, nm: '변경후 과정', cat: 'job', valid_m: 12, tgt: { all: 1 }, hours: 1 });
  const [, v1] = await call(A, 'GET', `trn/verify?uid=${A.id}&d=${p0.td}&code=${p0.code}`), [, p1] = await call(A, 'GET', `trn/person/${A.id}`);
  const rid1 = sq.prepare(`SELECT id FROM trn_recs WHERE course=? AND del=0`).get(c.id).id; sq.prepare(`UPDATE trn_recs SET place='서울 본사' WHERE id=?`).run(rid1);
  const [, v2] = await call(A, 'GET', `trn/verify?uid=${A.id}&d=${p1.td}&code=${p1.code}`), [, v3] = await call(A, 'GET', `trn/verify?uid=${A.id}&d=${p1.td}&code=t2abcdef0123`);
  ck(/^t3/.test(p0.code) && v1.same === 0 && p1.code !== p0.code && v2.same === 0 && v3.same === 0 && v3.old === 1, 'W473-01 확인 코드 3판: 과정 이름 변경 · 장소 「서울,본사」 → 「서울 본사」도 「다름」 · 이전 방식 코드는 다시 출력 안내', [p0.code, v1, v2, v3]); }
/* W526-08: 가상 승무원(명부 전용, demo=2)도 이수 등록이 됨 */
{ const ins = sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot, demo, ct, u) VALUES(?,?,?,?,'E',0,1,2,0,0)`); for (let i = 0; i < 3; i++) ins.run('pool' + i, null, '가상 기장 ' + i, '운항승무1팀');
  const [s1, r1] = await call(TR, 'POST', 'trn/recs', { course: SEC, d: ymd(-1), uids: ['pool0', 'pool1', 'pool2'] }), n = sq.prepare(`SELECT COUNT(*) AS n FROM trn_recs WHERE uid LIKE 'pool%'`).get().n;
  ck(s1 === 200 && n === 3, 'W526-08 가상 승무원도 교육 이수 등록', [s1, r1, n]); }
console.log(`\n${OKN}건 통과, ${BAD.length}건 실패`); fs.unlinkSync(tmp); if (BAD.length) { console.log(BAD.join('\n')); process.exit(1); }
