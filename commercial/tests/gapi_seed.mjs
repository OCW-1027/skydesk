// 판 14: 벨라에어 가상 자료(다시 넣기 · 빼기) — 새 시스템 자료가 들어가고, 규정에 맞고, 빼면 가상 자료만 사라지는지. 실행: node tests/gapi_seed.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_seed_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
/* 실제 직원 RL(객실팀)과 해당 직원의 실제 자료 — 가상 자료를 넣고 빼도 그대로여야 함 */
const RL = await mkUser('rl', '실제 직원', '객실팀'); sq.prepare(`UPDATE users SET dept='영업기획팀' WHERE id=?`).run(MK.id);
sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES('객실팀', '운항본부', '', 0, ?) ON CONFLICT(nm) DO NOTHING`).run(Date.now());
sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, job, base, st, u) VALUES(?, 'R0001', '2020-01-01', 'cc', 'ICN', 'on', 1)`).run(RL.id); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?, 'CC', '[]', 1)`).run(RL.id);
sq.prepare(`INSERT INTO pay_emp(uid, ym, data, by_uid, t) VALUES(?, '2020-01', '{"base":3000000}', 'x', 1)`).run(RL.id); sq.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES('2020-01', 'closed', ?, 1)`).run(MK.id); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, st, ym, by_uid, t, u) VALUES('real1', ?, 'sh', 1, 2, 'att', 'done', '2020-01', 'x', 1, 1)`).run(RL.id);
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, cnt = t => n1(`SELECT COUNT(*) n FROM ${t}`), get = p => call(MK, 'GET', p);
const H = 3600e3, D = 864e5, TZ = 9 * H, today0 = Math.floor((Date.now() + TZ) / D) * D - TZ, nowD = new Date(Date.now() + TZ), PY = nowD.getUTCMonth() === 0 ? nowD.getUTCFullYear() - 1 : nowD.getUTCFullYear(), PM = nowD.getUTCMonth() === 0 ? 12 : nowD.getUTCMonth(), ymP = `${PY}-${String(PM).padStart(2, '0')}`;
const TABLES = ['hr_emp', 'hr_moves', 'cr_crew', 'cr_pairs', 'wk_duties', 'wk_month', 'wk_close', 'pay_emp', 'pay_runs', 'pay_slips', 'doc_pages', 'doc_vers', 'doc_reads', 'gw_circ', 'acl', 'apv_docs', 'users', 'depts', 'brd_posts', 'brd_cmts', 'brd_reads', 'sv_surveys', 'sv_done', 'sv_ans', 'cert_reqs', 'trn_courses', 'trn_recs'], snap = () => Object.fromEntries(TABLES.map(t => [t, cnt(t)]));
const before = snap();

/* 1. 넣기 */
[st] = await call(MK, 'POST', 'admin/seed'); const s1 = snap();
ck(st === 200 && n1(`SELECT COUNT(*) n FROM users WHERE demo=1`) === 124 && n1(`SELECT COUNT(*) n FROM hr_emp WHERE uid IN (SELECT id FROM users WHERE demo=1)`) === 124 && n1(`SELECT COUNT(*) n FROM cr_crew WHERE uid IN (SELECT id FROM users WHERE demo=1)`) === 18 && s1.cr_pairs > 40 && s1.pay_slips === 124 && s1.doc_pages === 3, '다시 넣기: 가상 직원 124명(전 부서 · 승무원 18명 · 대표 · 객실본부 포함) · 인사 카드 · 승무원 명부 · 근무 묶음 · 급여 명세 124건 · 문서 3쪽', s1);
{ const dp = nm => sq.prepare(`SELECT nm, hq, head, area FROM depts WHERE nm=? AND del=0`).get(nm);
  ck(dp('운항승무1팀')?.hq === '운항본부' && dp('운항승무2팀')?.hq === '운항본부' && dp('객실본부')?.hq === '객실본부' && [1, 2, 3, 4].every(i => dp('객실승무' + i + '팀')?.hq === '객실본부') && !dp('운항승무팀') && !dp('객실승무팀') && dp('도쿄지점').area === 'ovs' && dp('인사팀').area === 'dom', '조직: 운항승무 1 · 2팀 · 객실본부 객실승무 1 ~ 4팀 · 해외 지점 구분', [dp('운항승무2팀'), dp('도쿄지점')]); }
[st, j] = await get('hr/list'); const [, jc] = await get('crew/people'), [, jp] = await get(`crew/pairs?from=${today0}&to=${today0 + 14 * D}`);
ck(j.rows.filter(x => x.eno.startsWith('VD')).length === 124 && j.rows.find(x => x.nm === '서강우').job === 'fc' && jc.rows.length === 19 && jc.rows.filter(x => x.rank === 'CAP').length === 4 && jp.rows.length >= 20 && jp.rows.some(x => x.crew.length === 5) && jp.rows.some(x => x.crew.length === 2), '인사 목록 · 승무원 명부(가상 18명 + 실제 1명)에 가상 직원이 보임 · 앞으로 2주 근무 묶음(오전은 5명 모두, 오후는 객실 자리가 빔)', [j.rows.length, jc.rows.length, jp.rows.length]);

/* 2. 가상 승무원 근무가 규정에 맞음 · 휴가 겹침 한 건 */
[st, j] = await get(`crew/check?from=${today0 - 40 * D}&to=${today0 + 14 * D}`); const viol = j.rows.flatMap(r => r.findings.filter(f => f.sev === 'v').map(f => r.nm + ' ' + f.code + ' ' + f.msg)), clash = j.rows.filter(r => r.clash.length);
ck(st === 200 && viol.length === 0 && clash.length === 1 && clash[0].clash[0].kind === 'lv' && j.rows.find(r => r.nm === '서강우').stat.ft28 > 0, '점검표: 가상 승무원 근무에 규정 위반 없음 · 승인된 휴가와 공지된 근무가 겹치는 한 건만(확인용)', [viol.slice(0, 5), clash.map(r => r.nm)]);
const B1 = jp.rows.find(x => x.crew.length === 2); [st, j] = await get(`crew/cand?pair=${B1.id}&pos=PUR`); ck(st === 200 && j.rows.length >= 1 && j.rows.some(x => x.ok === 1), '빈 사무장 자리에 추천 인원이 나옴(규정 통과자)', [st, j.rows && j.rows.map(x => [x.nm, x.ok])]);

/* 3. 지난달 근무 기록 마감 · 급여 공개 */
[st, j] = await get('wk/month?ym=' + ymP); const [, jr] = await get('pay/runs'), R1 = jr.rows.find(r => r.ym === ymP), [, jd] = await get('pay/runs/' + (R1 && R1.id));
const capS = jd.slips && jd.slips.find(s => s.nm === '서강우'), pS = jd.slips && jd.slips.find(s => s.nm === '서지우');
ck(j.closed === 1 && j.rows.length >= 17 && R1 && R1.st === 'open' && R1.n === 124 && jd.slips.filter(s => (s.res || {}).cur !== 'JPY').reduce((x, s) => x + s.net, 0) === R1.net && R1.nJ >= 5 && jd.slips.filter(s => (s.res || {}).cur === 'JPY').reduce((x, s) => x + s.net, 0) === R1.nj && jd.slips.some(s => (s.res || {}).cur === 'JPY' && s.res.ins.np > 0 && s.res.it >= 0) && capS.res.items.some(i => i.k === 'flt' && i.amt > 0) && pS.res.items.some(i => i.k === 'ot' && i.amt > 0) && pS.res.items.some(i => i.k === 'hol' && i.amt > 0), '지난달: 근무 기록 마감(가상 직원 집계) · 급여 확정 · 공개 — 기장은 비행수당, 공항 직원은 연장 · 휴일 수당, 일본 지점은 엔 급여(원화 · 엔화 합계 따로)', [j.closed, j.rows.length, R1, capS && capS.res.items, pS && pS.res.items]);

/* 4. 그룹웨어 · 문서 공간 · 할 일 */
[st, j] = await get('gw/todo'); const [, jb] = await get('gw/box?k=circ'), [, jdp] = await get('gw/box?k=dept&dept=' + encodeURIComponent('영업기획팀')), [, ja] = await get('apv/docs?box=todo'), [, jdoc] = await get('doc/pages?space=ds_manual'), [, jg] = await get('gw/admin');
ck(j.circ === 1 && j.doc === 2 && j.apv === 1 && jb.rows.length === 1 && jb.rows[0].doc.ttl === '동계 성수기 근무 협조 요청' && n1(`SELECT COUNT(*) n FROM apv_docs WHERE ttl='1월 일본 노선 판촉물 제작' AND sec='open' AND st='done' AND jeon=1 AND dept='영업기획팀'`) === 1 && ja.docs.length === 1 && jdoc.rows.length === 1 && jg.top.startsWith('b_') && jg.codes.find(c => c.dept === '영업기획팀').code === '영기', '할 일: 결재 1 · 회람 1 · 확인할 문서 2 / 부서 문서함에 공개 품의서 · 교범 쪽 · 최종 결재권자(가상 대표) · 부서 약호', [j, jb.rows.length, ja.docs.length]);
[st, j] = await call(MK, 'POST', 'apv/docs', { form: 'f_pum', ttl: '대형 구매', body: { why: { b: [{ t: 'p', x: ['x'] }] }, items: [{ nm: '장비', amt: 60000000 }] } }); ck(st === 200 && j.doc.steps.map(x => x.acts[0].uid).join() === 'b_P01,b_P19,b_P75,b_P39', '5,000만 원 품의서는 팀장 → 본부장 → 재무팀장 합의 → 대표이사(가상)', [st, j.doc && j.doc.steps.map(s => s.kind + ':' + s.acts.map(a => a.uid))]);

/* 5. 다시 넣어도 겹쳐 쌓이지 않음 */
ck(s1.brd_posts === 10 && s1.brd_cmts === 5 && s1.sv_surveys === 2 && s1.sv_done === 112 && s1.cert_reqs === 2 && s1.trn_courses === 9 && s1.trn_recs > 300, '게시판 시연 글 10건 · 댓글 5건 · 설문 2건(응답 112) · 제증명 신청 2건 · 교육 과정 9개 · 이수 기록', [s1.brd_posts, s1.brd_cmts]);
{ const n = sq.prepare(`SELECT COUNT(*) n FROM sv_ans WHERE sv='demo_sv2'`).get().n, bad = sq.prepare(`SELECT COUNT(*) n FROM sv_ans WHERE sv='demo_sv2' AND (id GLOB '*P[0-9]*' OR uid<>'' OR t<>0)`).get().n; ck(n === 74 && bad === 0, 'W461-10 시연 익명 설문: 답변 번호에 직원 코드 없음', [n, bad]); }
[st] = await call(MK, 'POST', 'admin/seed'); const s2 = snap(); ck(st === 200 && ['hr_emp', 'cr_crew', 'cr_pairs', 'pay_slips', 'doc_pages', 'users'].every(t => s2[t] === s1[t]), '다시 넣기를 또 눌러도 같은 양(먼저 지우고 넣음)', [s1, s2]);

/* 6. 빼기: 가상 자료만 사라지고 실제 자료는 그대로 */
[st] = await call(MK, 'POST', 'admin/unseed'); const s3 = snap(), left = TABLES.filter(t => s3[t] !== before[t] && !['apv_docs', 'acl'].includes(t));
ck(st === 200 && left.length === 0 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE id='real1'`) === 1 && n1(`SELECT COUNT(*) n FROM pay_emp WHERE uid=?`, RL.id) === 1 && n1(`SELECT COUNT(*) n FROM cr_crew WHERE uid=?`, RL.id) === 1 && n1(`SELECT COUNT(*) n FROM wk_close WHERE ym=?`, ymP) === 0 && n1(`SELECT COUNT(*) n FROM settings WHERE k='gw_top' AND v<>''`) === 0 && n1(`SELECT COUNT(*) n FROM acl WHERE who LIKE 'b_%'`) === 0, '빼기: 새 시스템의 가상 자료가 모두 사라짐(달 마감 · 최종 결재권자 · 권한 포함) · 실제 직원의 인사 · 근무 · 급여 기준은 그대로', [left, before, s3]);
ck(n1(`SELECT COUNT(*) n FROM apv_docs WHERE by_uid=?`, MK.id) === 0 && n1(`SELECT COUNT(*) n FROM msgs WHERE card LIKE '%"k":"gw"%'`) === 0, '가상 결재자가 들어 있던 내 문서와 가상 회람 카드도 함께 지워짐');
// 3.51.0 조직 개편: 운항승무 1 · 2팀(운항본부) · 객실본부 객실승무 1 ~ 4팀 · 해외 지점 area · 가상 승무원 팀 · 파트 · org/pool
{ 
  const [sg] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'fc', rank: 'CAP', base: 'ICN', n: 3, types: ['A330'] }, { job: 'fc', rank: 'FO', base: 'ICN', n: 2, types: ['A321'] }, { job: 'cc', rank: 'CC', base: 'ICN', n: 8, types: [] }] });
  const pool = sq.prepare(`SELECT u.dept, u.part, u.hq, c.rnk FROM users u JOIN cr_crew c ON c.uid=u.id WHERE u.demo=2`).all();
  ck(sg === 200 && pool.length === 13 && pool.filter(x => x.dept === '운항승무2팀' && x.part === '기장파트').length === 3 && pool.filter(x => x.dept === '운항승무1팀' && x.part === '부기장파트').length === 2 && [1, 2, 3, 4].every(i => pool.filter(x => x.dept === '객실승무' + i + '팀' && x.hq === '객실본부').length === 2), '가상 승무원: 기종별 운항 팀 · 기장/부기장 파트 · 객실 1 ~ 4팀 고르게', pool.map(x => x.dept + '/' + x.part));
  let [s2, j2] = await call(MK, 'GET', 'org/pool'); const c2 = (j2.counts || []).filter(x => x.dept === '객실승무1팀').reduce((a, x) => a + x.n, 0);
  let [s3, j3] = await call(MK, 'GET', 'org/pool?dept=' + encodeURIComponent('운항승무2팀'));
  ck(s2 === 200 && c2 === 2 && s3 === 200 && j3.rows.length === 3 && j3.rows.every(x => x.ttl === '기장' && x.eno.startsWith('VC')), 'org/pool: 팀 · 파트별 인원 · 팀 사람(사번)', [c2, j3.rows]);
  let [s4, j4] = await call(MK, 'GET', 'hr/list'); let [s5, j5] = await call(MK, 'GET', 'hr/list?pool=' + encodeURIComponent('객실승무3팀'));
  ck(!j4.rows.some(x => x.eno.startsWith('VC')) && j5.rows.filter(x => x.eno.startsWith('VC')).length === 2, '인사 목록: 가상 승무원은 부서를 선택할 때만', [j4.rows.length, j5.rows.length]);
  const vc = j5.rows.find(x => x.eno.startsWith('VC')); let [s6] = await call(MK, 'GET', 'hr/emp?uid=' + vc.uid); ck(s6 === 200, '가상 승무원 인사 카드 열기', s6);
  sq.prepare(`UPDATE users SET dept='객실승무팀', hq='운항본부', part='' WHERE demo=2`).run(); sq.prepare(`UPDATE meta SET v='25' WHERE k='ver'`).run();
  const oldDp = sq.prepare(`SELECT COUNT(*) n FROM users WHERE demo=2 AND dept='객실승무팀'`).get().n; T.G.ok = 0; await call(MK, 'GET', 'cfg');   // 판 25 → 26 올리기: 예전 이름의 가상 승무원을 새 팀으로
  ck(oldDp === 13 && sq.prepare(`SELECT COUNT(*) n FROM users WHERE demo=2 AND dept LIKE '객실승무_팀' AND hq='객실본부' AND part LIKE '_파트'`).get().n === 13, '판 26 올리기: 예전 「객실승무팀」 가상 승무원을 객실승무 1 ~ 4팀으로', oldDp); }
console.log(`\n== gapi_seed: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
