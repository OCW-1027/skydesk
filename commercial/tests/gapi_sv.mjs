import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_sv_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 판 18: 설문 — 작성 · 시작 · 대상 · 응답 검사 · 중복 방지 · 익명 · 결과 공개 범위 · 마감. 실행: node tests/gapi_sv.mjs
const AD = await mkUser('ad', '관리자', '경영지원팀', 'A'), A = await mkUser('ua', '직원 가', '영업기획팀'), A2 = await mkUser('ua2', '직원 가2', '영업기획팀'), B = await mkUser('ub', '직원 나', '재무팀'), V = await mkUser('uv', '조회 전용', '재무팀', 'V');
const ymd = d => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10), n1 = (sql, ...a) => sq.prepare(sql).get(...a).n;
const QS = [{ q: '가능한 날', type: 'multi', req: 1, opts: ['월', '화', '수'] }, { q: '형태', type: 'one', opts: ['한식', '뷔페'], etc: 1 }, { q: '만족도', type: 'score', max: 5 }, { q: '의견', type: 'text' }];
/* 작성 검사 */
{ const bad = []; for (const x of [{ ttl: '' , qs: QS }, { ttl: 'x', qs: [] }, { ttl: 'x', qs: [{ q: 'a', type: 'one', opts: ['하나'] }] }, { ttl: 'x', qs: [{ q: 'a', type: 'one', opts: ['같음', '같음'] }] }, { ttl: 'x', qs: [{ q: '', type: 'text' }] }, { ttl: 'x', qs: QS, due: ymd(-1) }]) bad.push((await call(A, 'POST', 'sv', x))[0]);
  const [sv] = await call(V, 'POST', 'sv', { ttl: 'x', qs: QS }); ck(bad.every(x => x === 400) && sv === 403, '작성 검사: 제목 · 질문 · 보기 2개 이상(중복 없이) · 마감일 · 조회 전용 불가', [bad, sv]); }
[st, j] = await call(A, 'POST', 'sv', { ttl: '송년회 투표', qs: QS, aud: { depts: ['영업기획팀'] }, res: 'all', due: ymd(3) }); const S1 = j.id;
{ const [g1] = await call(A2, 'GET', 'sv/' + S1), [, l1] = await call(A2, 'GET', 'sv/list?box=todo'), [o1] = await call(A2, 'POST', `sv/${S1}/open`), [o2] = await call(A, 'POST', `sv/${S1}/open`), [e1] = await call(A, 'POST', 'sv', { id: S1, ttl: '바꿈', qs: QS }), [, l2] = await call(A2, 'GET', 'sv/list?box=todo'), [, l3] = await call(B, 'GET', 'sv/list?box=todo'), [g2] = await call(B, 'GET', 'sv/' + S1);
  ck(st === 200 && g1 === 404 && !l1.rows.length && o1 === 404 && o2 === 200 && e1 === 409 && l2.rows.length === 1 && l3.rows.length === 0 && g2 === 404, '작성 중에는 안 보임 · 만든 사람만 시작 · 시작 후 수정 불가 · 대상 부서만 보임', [g1, o1, o2, e1, l2.rows.length, l3.rows.length, g2]); }
/* 응답 */
{ const bad = []; for (const a of [{}, { q1: ['목'] }, { q1: ['월'], q2: '중식' }, { q1: ['월'], q3: 6 }, { q1: ['월'], q2: '__etc' }]) bad.push((await call(A2, 'POST', `sv/${S1}/ans`, { ans: a }))[0]);
  const [s1] = await call(A2, 'POST', `sv/${S1}/ans`, { ans: { q1: ['월', '화'], q2: '__etc', q2_etc: '분식', q3: 4, q4: '좋아요' } }), [s2] = await call(A2, 'POST', `sv/${S1}/ans`, { ans: { q1: ['월'] } }), [s3] = await call(B, 'POST', `sv/${S1}/ans`, { ans: { q1: ['월'] } }), [, g] = await call(A2, 'GET', 'sv/' + S1), [, l] = await call(A2, 'GET', 'sv/list?box=todo');
  ck(bad.every(x => x === 400) && s1 === 200 && s2 === 409 && s3 === 404 && g.sv.done === 1 && g.mine.q2_etc === '분식' && g.can.ans === 0 && g.can.res === 1 && l.rows.length === 0, '응답 검사(필수 · 보기 · 점수 범위 · 기타 내용) · 한 번만 · 대상 아님 거절 · 응답 후 결과 열람', [bad, s1, s2, s3]); }
{ const [s1] = await call(A, 'GET', `sv/${S1}/result`), [, r] = await call(A, 'GET', `sv/${S1}/result`);
  ck(s1 === 200 && r.n === 1 && r.total === 2 && r.res[0].opts.find(o => o.op === '화').c === 1 && r.res[1].etc[0].x === '분식' && r.res[2].avg === 4 && r.res[3].texts[0].uid === A2.id && r.missing.length === 1 && r.missing[0] === A.id, '결과: 보기별 수 · 기타 · 평균 · 글(실명) · 미응답자(만든 사람)', r); }
/* 익명 · 결과 비공개 · 마감 */
[st, j] = await call(AD, 'POST', 'sv', { ttl: '만족도(익명)', qs: [{ q: '만족도', type: 'score', max: 10, req: 1 }, { q: '의견', type: 'text' }], anon: 1, res: 'owner' }); const S2 = j.id; await call(AD, 'POST', `sv/${S2}/open`);
{ await call(B, 'POST', `sv/${S2}/ans`, { ans: { q1: 8, q2: '좋음' } }); const [rb] = await call(B, 'GET', `sv/${S2}/result`), [, ra] = await call(AD, 'GET', `sv/${S2}/result`), dn = n1(`SELECT COUNT(*) n FROM sv_done WHERE sv=?`, S2), au = n1(`SELECT COUNT(*) n FROM sv_ans WHERE sv=? AND (uid<>'' OR t<>0)`, S2);
  ck(rb === 403 && ra.n === 1 && ra.res[1].texts[0].uid === '' && dn === 1 && au === 0, '익명: 응답에 사람 · 시각이 남지 않음 · 결과는 만든 사람만', [rb, ra.res, dn, au]); }
{ const [c1] = await call(B, 'POST', `sv/${S2}/close`), [c2] = await call(AD, 'POST', `sv/${S2}/close`), [a1] = await call(A, 'POST', `sv/${S2}/ans`, { ans: { q1: 3 } }), [, l] = await call(A, 'GET', 'sv/list?box=all'), [d1] = await call(AD, 'POST', `sv/${S2}/due`, { due: ymd(2) }), [a2] = await call(A, 'POST', `sv/${S2}/ans`, { ans: { q1: 3 } });
  sq.prepare(`UPDATE sv_surveys SET due=? WHERE id=?`).run(ymd(-1), S1); const [a3] = await call(B, 'POST', `sv/${S1}/ans`, { ans: { q1: ['월'] } }), [, g] = await call(A, 'GET', 'sv/' + S1);
  ck(c1 === 403 && c2 === 200 && a1 === 409 && l.rows.find(x => x.id === S2).st === 'closed' && d1 === 200 && a2 === 200 && g.sv.st === 'closed', '마감: 만든 사람만 · 마감 후 응답 거절 · 마감일 연장하면 다시 받음 · 마감일이 지나면 자동 마감', [c1, c2, a1, d1, a2, a3]); }
{ const [d1] = await call(A2, 'POST', `sv/${S1}/del`), [d2] = await call(A, 'POST', `sv/${S1}/del`), [g] = await call(A2, 'GET', 'sv/' + S1); ck(d1 === 403 && d2 === 200 && g === 404 && n1(`SELECT COUNT(*) n FROM sv_ans WHERE sv=?`, S1) === 0, '삭제: 만든 사람만 · 응답도 함께 지움', [d1, d2, g]); }
console.log(`\n${OKN}건 통과, ${BAD.length}건 실패`); fs.unlinkSync(tmp); if (BAD.length) { console.log(BAD.join('\n')); process.exit(1); }
