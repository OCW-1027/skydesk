// 판 35(3.131.0) G2 목표(OKR) · 1:1 면담 — 서버 시험. 실행: node tests/gapi_one.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_one_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let HOOK = null;   // { re, fn }: re에 맞는 쓰기 직전에 한 번 끼어듦(겹치는 요청 흉내)
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (HOOK && HOOK.re.test(this.sql)) { const h = HOOK; HOOK = null; await h.fn(); } const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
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

MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
const Tm = await mkUser('t', '영업기획팀장', '영업기획팀'), E1 = await mkUser('e1', '직원 1', '영업기획팀'), E2 = await mkUser('e2', '직원 2', '영업기획팀'), C1 = await mkUser('c1', '객실 직원', '객실팀'), HR1 = await mkUser('hr1', '인사 담당', '경영지원팀');
for (const [nm, hq, head] of [['영업기획팀', '영업본부', Tm.id], ['객실팀', '운항본부', ''], ['경영지원팀', '경영본부', '']]) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,?,0,1) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head`).run(nm, hq, head);
for (const [U, hq] of [[Tm, '영업본부'], [E1, '영업본부'], [E2, '영업본부'], [C1, '운항본부'], [HR1, '경영본부']]) sq.prepare(`UPDATE users SET hq=? WHERE id=?`).run(hq, U.id);
sq.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, t, u) VALUES('h3','hr',3,'u',?,'all','',1,1)`).run(HR1.id);
const ver = () => sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v;
ck(ver() === '45' && sq.prepare(`SELECT COUNT(*) n FROM sqlite_master WHERE name IN ('hr_okr','hr_one','hr_okr_u','hr_one_m','hr_one_e')`).get().n === 5, '새 DB → 판 35 · 표 2 · 색인 3');
/* 이전: 판 34 → 35 */
{ sq.exec(`DROP TABLE hr_okr; DROP TABLE hr_one; UPDATE meta SET v='34' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; let n = 0; const op = GDB.prepare; GDB.prepare = s => { n++; return op(s); };
  await call(MK, 'GET', 'cfg'); GDB.prepare = op; ck(ver() === '45', `판 34 → 35 이전(문장 ${n}개)`, ver()); }
{ sq.exec(`DROP TABLE hr_okr; DROP TABLE hr_one; UPDATE meta SET v='34' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; HOOK = null;
  const ob = GDB.batch; GDB.batch = list => list.some(s => /CREATE TABLE IF NOT EXISTS hr_okr/.test(s.sql)) ? Promise.reject(new Error('injected')) : ob(list); await call(MK, 'GET', 'cfg'); GDB.batch = ob;
  ck(ver() === '34' && T.G.wait > Date.now(), '생성 실패 → 판 34 그대로 · 1분 후 다시', [ver(), T.G.wait]); SKEW += 61e3; await call(MK, 'GET', 'cfg'); ck(ver() === '45', '1분 후 → 판 35', ver()); }
{ sq.exec(`DROP TABLE hr_one; CREATE TABLE hr_one(id TEXT PRIMARY KEY, mgr TEXT, emp TEXT, d TEXT, keep TEXT); INSERT INTO hr_one(id, keep) VALUES('x','자료'); UPDATE meta SET v='34' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg');
  ck(ver() === '34' && sq.prepare(`SELECT keep FROM hr_one WHERE id='x'`).get().keep === '자료', '표 정의가 다르면 지우지 않고 판 34', ver()); sq.exec(`DROP TABLE hr_one`); SKEW += 61e3; await call(MK, 'GET', 'cfg'); ck(ver() === '45', '수정한 후 → 판 35'); }
{ sq.exec(`DROP INDEX hr_one_e; CREATE INDEX hr_one_e ON hr_one(d, emp); UPDATE meta SET v='34' WHERE k='ver'`); T.G.ok = 0; T.G.wait = 0; await call(MK, 'GET', 'cfg'); const r = sq.prepare(`SELECT sql FROM sqlite_master WHERE name='hr_one_e'`).get().sql;
  ck(ver() === '45' && /hr_one\s*\(\s*emp\s*,\s*d\s*\)/.test(r), '같은 이름 다른 색인은 다시 만든 후 판 35', [ver(), r]); }
for (const U of [MK, Tm, E1, E2, C1, HR1]) await call(U, 'POST', 'login', { lid: U === MK ? 'maker' : U.lid, pw: U === MK ? 'Maker-pass-01' : 'New-pass-' + U.lid + '-9' });
/* 목표(OKR) */
let [s1, o1] = await call(E1, 'POST', 'hr/okr', { per: '2027-H1', obj: '일본 노선 단체 판매 늘리기', krs: [{ t: '단체 매출', tgt: 500, cur: 250, unit: '백만원' }, { t: '신규 여행사', tgt: 4, cur: 4, unit: '곳' }] });
ck(s1 === 200 && o1.prog === 75, '본인 목표 저장 · 진행률 (50% + 100%) ÷ 2 = 75', [s1, o1]);
ck((await call(E1, 'POST', 'hr/okr', { per: '2027-H3', obj: 'x' }))[0] === 400 && (await call(E1, 'POST', 'hr/okr', { per: '2027', obj: 'x', krs: [{ t: 'a', tgt: 0, cur: 1 }] }))[0] === 400 && (await call(E1, 'POST', 'hr/okr', { per: '2027', obj: 'x', krs: Array.from({ length: 6 }, (_, i) => ({ t: 'k' + i, tgt: 1, cur: 0 })) }))[0] === 400, '잘못된 기간 · 목표값 0 · 핵심 결과 6개 → 400');
ck((await call(E2, 'GET', 'hr/okr?uid=' + E1.id))[0] === 404 && (await call(C1, 'POST', 'hr/okr', { uid: E1.id, per: '2027', obj: '남의 목표' }))[0] === 404, '다른 직원은 보지도 쓰지도 못함');
let [s2, g2] = await call(Tm, 'GET', 'hr/okr?uid=' + E1.id + '&per=2027-H1'); ck(s2 === 200 && g2.rows.length === 1 && g2.can === 0, '부서장은 봄 · 수정할 수는 없음', [s2, g2.can]);
ck((await call(Tm, 'POST', 'hr/okr', { id: o1.id, uid: E1.id, per: '2027-H1', obj: '바꿈' }))[0] === 404, '부서장 수정 → 404');
let [s3, o3] = await call(HR1, 'POST', 'hr/okr', { id: o1.id, uid: E1.id, per: '2027-H1', obj: '일본 노선 단체 판매 늘리기', krs: [{ t: '단체 매출', tgt: 500, cur: 500 }], u0: o1.u }); ck(s3 === 200 && o3.prog === 100, '인사 3단계는 수정', [s3, o3]);
ck((await call(E1, 'POST', 'hr/okr', { id: o1.id, per: '2027-H1', obj: '옛 화면에서 저장', u0: o1.u }))[0] === 409, '작업 중 수정됐으면 409(옛 화면 덮어쓰기 막음)');
for (let i = 0; i < 9; i++) await call(E1, 'POST', 'hr/okr', { per: '2027-H1', obj: '목표 ' + i });
ck((await call(E1, 'POST', 'hr/okr', { per: '2027-H1', obj: '열한 번째' }))[0] === 400, '한 기간 목표 10개까지');
let [s4, tm] = await call(Tm, 'GET', 'hr/okr/team?per=2027-H1'), e1r = (tm.rows || []).find(x => x.uid === E1.id); ck(s4 === 200 && e1r && e1r.n === 10 && !(tm.rows || []).some(x => x.uid === C1.id), '팀 요약: 부서장은 자기 부서만 · 목표 수', [s4, e1r]);
ck((await call(E1, 'GET', 'hr/okr/team?per=2027-H1'))[0] === 404, '일반 직원은 팀 요약 404');
ck((await call(E2, 'POST', `hr/okr/${o1.id}/del`, {u0:o3.u}))[0] === 404 && (await call(E1, 'POST', `hr/okr/${o1.id}/del`, {u0:o3.u}))[0] === 200, '지우기: 남은 404 · 본인은 됨');
/* 1:1 */
let [s5, n1] = await call(Tm, 'POST', 'hr/one', { emp: E1.id, d: '2027-01-15', agenda: '상반기 목표', pnote: '팀장만 보는 메모', acts: [{ t: '여행사 방문 계획', who: 'emp' }] });
ck(s5 === 200, '부서장이 팀원과 1:1 잡기', [s5, n1]);
ck((await call(Tm, 'POST', 'hr/one', { emp: C1.id, d: '2027-01-15' }))[0] === 404, '범위 밖 직원과는 못 잡음');
let [, l1] = await call(E1, 'GET', 'hr/one'), r1 = (l1.rows || [])[0]; ck(r1 && r1.agenda === '상반기 목표' && r1.pnote === undefined && r1.mgrNm === '영업기획팀장', '대상자는 내용을 보지만 면담자 메모는 안 보임', r1);
let [, l2] = await call(Tm, 'GET', 'hr/one?with=' + E1.id); ck(l2.rows[0].pnote === '팀장만 보는 메모', '면담자는 자기 메모를 봄');
ck((await call(E2, 'POST', 'hr/one', { id: n1.id, d: '2027-01-15', note: '끼어들기' }))[0] === 404 && (await call(HR1, 'GET', 'hr/one'))[1].rows.length === 0, '제3자(같은 팀 · 인사 담당)는 못 봄 · 못 수정');
let [s6, u6] = await call(E1, 'POST', 'hr/one', { id: n1.id, d: '2027-01-15', agenda: '상반기 목표', note: '합의: 2월까지 여행사 3곳', pnote: '대상자가 덮어쓰기', acts: [{ t: '여행사 방문 계획', who: 'emp', done: 1 }], st: 'done', u0: n1.u });
ck(s6 === 200 && sq.prepare(`SELECT pnote FROM hr_one WHERE id=?`).get(n1.id).pnote === '팀장만 보는 메모', '대상자가 수정해도 면담자 메모는 그대로', s6);
ck((await call(Tm, 'POST', 'hr/one', { id: n1.id, d: '2027-01-15', note: '옛 화면', u0: n1.u }))[0] === 409, '상대방이 수정한 후 옛 화면 저장 → 409');
ck((await call(E2, 'POST', 'hr/one', { mgr: Tm.id, d: '2027-02-01', agenda: '고민 상담' }))[0] === 200 && (await call(E2, 'POST', 'hr/one', { mgr: HR1.id, d: '2027-02-01' }))[0] === 403, '직원이 부서장에게 1:1 요청 가능 · 부서장이 아닌 직원은 403');
let [, tm2] = await call(Tm, 'GET', 'hr/okr/team?per=2027-H1'), e1b = tm2.rows.find(x => x.uid === E1.id); ck(e1b.last === '2027-01-15', '팀 요약에 마지막 1:1 날짜', e1b);
for (const t of ['hr_one','hr_okr']) ck((await call(MK,'GET','admin/export?t='+t))[0]===400,'회사 내보내기 제외 '+t);
ck((await call(E1,'POST','hr/one',{id:n1.id,d:'2027-01-15'}))[0]===409,'면담 편집판 누락 거절');
ck((await call(E2,'GET','hr/one'))[1].rows[0].by_uid===E2.id,'작성자 식별');
ck(sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act IN ('okr_new','one_new','okr_del')`).get().n >= 13, '감사 기록');
console.log(`\n== gapi_one: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); try { fs.unlinkSync(tmp); } catch (e) { } if (BAD.length) process.exit(1);
