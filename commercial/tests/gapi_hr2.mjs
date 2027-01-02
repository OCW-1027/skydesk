// 판 26(3.51.0): 입사 등록 · 휴직 종류 · 퇴직 사유 · 파견 · 결재 끝난 휴가 → 승무원 배정 제외 · 경조 휴가 본인 전결 · 양식별 기본 수신 부서. 실행: node tests/gapi_hr2.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_hr2_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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

const get = p => call(MK, 'GET', p), n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, ymd = d => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
[st, j] = await call(MK, 'POST', 'admin/seed', {}); ck(st === 200, '시연 자료 등록', [st, j]);
/* ── 입사 등록 ── */
[st, j] = await call(MK, 'POST', 'hr/join', { nm: '신입 승무원', dept: '객실승무2팀', part: '1파트', ttl: '승무원', job: 'cc', etype: 'reg', join_d: ymd(10), rank: 'CC', base: 'ICN' });
const J1 = j; ck(st === 200 && /^SD\d{4,}$/.test(j.lid) && j.tmp && /^\d+$/.test(j.eno), '입사 등록: ID · 임시 비밀번호 · 사번 자동', j);
const u1 = sq.prepare(`SELECT u.*, e.eno, e.join_d, e.job, e.etype, e.st FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.lid=?`).get(J1.lid);
ck(u1 && u1.dept === '객실승무2팀' && u1.hq === '객실본부' && u1.part === '1파트' && u1.job === 'cc' && u1.join_d === ymd(10) && u1.must_change === 1 && n1(`SELECT COUNT(*) n FROM cr_crew WHERE uid=? AND rnk='CC'`, u1.id) === 1 && n1(`SELECT COUNT(*) n FROM hr_moves WHERE uid=? AND kind='join' AND applied=1`, u1.id) === 1, '사용자 · 인사 카드 · 입사 발령 · 승무원 명부', u1);
{ const N = S(); const [s1, r1] = await call(N, 'POST', 'login', { lid: J1.lid, pw: J1.tmp }); ck(s1 === 200 && r1.me.must_change === 1, '입사자는 임시 비밀번호로 로그인 → 비밀번호 바꾸기', [s1, r1.me]); }
[st, j] = await get('crew/people'); { const p = (j.rows || []).find(x => x.uid === u1.id); ck(p && (p.away || []).some(a => /입사 전/.test(a[2])), '입사 전 기간은 배정에서 빠짐', p && p.away); }
[st, j] = await call(MK, 'POST', 'hr/join', { nm: '부기장 신입', dept: '운항승무2팀', job: 'fc', join_d: ymd(0), rank: 'FO' }); ck(st === 400 && /기종/.test(j.err || ''), '운항승무원은 기종 자격 필수', j);
[st, j] = await call(MK, 'POST', 'hr/join', { nm: '같은 사번', dept: '인사팀', join_d: ymd(0), eno: J1.eno }); ck(st === 400 && /사번/.test(j.err || ''), '같은 사번 거절', j);
[st, j] = await call(MK, 'POST', 'hr/join', { nm: '없는 부서', dept: '없는팀', join_d: ymd(0) }); ck(st === 400 && /부서/.test(j.err || ''), '없는 부서 거절', j);
[st, j] = await call(MK, 'POST', 'hr/join', { nm: '일반 입사', dept: '인사팀', join_d: ymd(0), ttl: '사원' }); ck(st === 200 && +j.eno === +J1.eno + 1, '다음 사번은 이어서', [J1.eno, j.eno]);
{ const E1 = await mkUser('e1', '일반 직원', '영업기획팀'); const [s1] = await call(E1, 'POST', 'hr/join', { nm: '몰래 입사', dept: '인사팀', join_d: ymd(0) }); ck(s1 === 403 || s1 === 404, '인사 권한이 없으면 입사 등록 못 함', s1); }
/* ── 휴직 종류 · 퇴직 사유 · 파견 ── */
const fo = sq.prepare(`SELECT id FROM users WHERE nm='표준서'`).get().id, cap = sq.prepare(`SELECT id FROM users WHERE nm='민지혁'`).get().id, cc1 = sq.prepare(`SELECT id FROM users WHERE nm='봉수아'`).get().id;
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: fo, d: ymd(20), kind: 'leave', chg: {} }); ck(st === 400 && /휴직 종류/.test(j.err || ''), '휴직은 종류 필수', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: fo, d: ymd(20), kind: 'leave', chg: { ltype: 'child', d2: ymd(10) } }); ck(st === 400 && /복직 예정일/.test(j.err || ''), '복직 예정일은 휴직일 뒤', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: fo, d: ymd(20), kind: 'leave', chg: { ltype: 'child', d2: ymd(200) } }); ck(st === 200 && JSON.parse(sq.prepare(`SELECT chg FROM hr_moves WHERE id=?`).get(j.id).chg).ltype === 'child', '육아휴직 · 복직 예정일 저장', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: cc1, d: ymd(30), kind: 'out', chg: {} }); ck(st === 400 && /퇴직 사유/.test(j.err || ''), '퇴직은 사유 필수', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: cc1, d: ymd(30), kind: 'out', chg: { otype: 'end' } }); ck(st === 200, '계약 만료 퇴직 예정', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: cap, d: ymd(3), kind: 'disp', chg: { to: '(가상) 계열 항공사 운항본부' } }); ck(st === 400 && /파견 종료일/.test(j.err || ''), '파견은 종료일 필수', j);
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: cap, d: ymd(3), kind: 'disp', chg: { to: '(가상) 계열 항공사 운항본부', d2: ymd(5) } }); ck(st === 200 && j.applied === 0, '파견 등록(예정)', j);
[st, j] = await get('crew/people'); { const P = j.rows || [], a = x => (P.find(y => y.uid === x) || {}).away || []; ck(a(cap).some(x => /파견/.test(x[2])) && a(fo).some(x => /휴직/.test(x[2])) && a(cc1).some(x => /퇴직/.test(x[2])), '파견 · 휴직 · 퇴직 예정 기간은 배정 제외', [a(cap), a(fo), a(cc1)]); }
[st, j] = await get('crew/hrconf'); ck(st === 200 && j.rows.some(x => x.uid === cap && /파견/.test(x.why)), '파견 기간의 근무 → 편성 필요(인사 · 휴가 변동)', j.rows.filter(x => x.uid === cap).slice(0, 2));
/* ── 경조 휴가: 본인 전결 · 참조 · 근무 반영 ── */
const pur = sq.prepare(`SELECT id, lid FROM users WHERE nm='송다인'`).get();   // 객실승무2팀장(사무장) — 가상 직원은 로그인이 없으므로 실제 계정으로 같은 자리를 만듦
const EV = await mkUser('ev', '경조 직원', '객실승무1팀'); sq.prepare(`UPDATE users SET part='1파트', hq='객실본부' WHERE id=?`).run(EV.id); sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, job, base, st, u) VALUES(?, 'R0091', '2020-01-01', 'cc', 'ICN', 'on', 1) ON CONFLICT(uid) DO UPDATE SET job='cc'`).run(EV.id); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?, 'CC', '[]', 1) ON CONFLICT(uid) DO NOTHING`).run(EV.id);
sq.prepare(`UPDATE users SET ttl='파트장', part='1파트' WHERE nm='봉수아'`).run();
const hrA = sq.prepare(`SELECT who FROM acl WHERE sys='hr' AND lvl>=3 AND wk='u'`).all().map(x => x.who);
[st, j] = await call(EV, 'POST', 'apv/line', { form: 'f_leave', body: { kind: '연차', from: ymd(40), to: ymd(40) } }); ck(st === 200 && !j.self && j.steps.some(s => s.kind === 'apv'), '연차는 평소 결재선', j);
[st, j] = await call(EV, 'POST', 'apv/line', { form: 'f_leave', body: { kind: '경조 휴가', from: ymd(40), to: ymd(42) } }); const refs = (j.steps[0] || {}).uids || [];
ck(st === 200 && j.self === 1 && j.steps.length === 1 && j.steps[0].kind === 'ref' && refs.includes(sq.prepare(`SELECT head FROM depts WHERE nm='객실승무1팀'`).get().head) && refs.includes(cc1) && (hrA.length ? hrA.some(x => refs.includes(x)) : refs.includes(sq.prepare(`SELECT head FROM depts WHERE nm='인사팀'`).get().head)), '경조 휴가 = 본인 전결 · 팀장 · 파트장 · 인사 담당 참조', [j, hrA]);
const dmo = sq.prepare(`SELECT w.s, w.e FROM wk_duties w WHERE w.uid=? AND w.src='crew' AND w.st IN ('plan','pub') AND w.e>? ORDER BY w.s LIMIT 1`).get(sq.prepare(`SELECT id FROM users WHERE nm='탁예나'`).get().id, Date.now());
[st, j] = await call(EV, 'POST', 'apv/docs', { form: 'f_leave', ttl: '경조 휴가(결혼)', body: { kind: '경조 휴가', from: ymd(40), to: ymd(42), why: '본인 결혼' }, line: [{ kind: 'apv', uids: [MK.id] }] });
ck(st === 200 && j.doc && j.doc.st === 'done' && n1(`SELECT COUNT(*) n FROM apv_steps WHERE doc=? AND kind<>'ref'`, j.id) === 0, '상신하면 바로 완료(직접 지정한 결재선보다 전결 규정 우선)', j.doc && { st: j.doc.st, steps: j.doc.steps });
const lv = sq.prepare(`SELECT * FROM wk_duties WHERE uid=? AND kind='lv' AND src='apv'`).get(EV.id); ck(lv && lv.days === 3 && lv.note === '경조 휴가', '근태에 경조 휴가 3일 반영', lv);
{ const ex = JSON.parse(sq.prepare(`SELECT extra FROM apv_docs WHERE id=?`).get(j.id).extra || '{}'); ck((ex.recv || []).includes('인사팀'), '휴가 신청의 기본 수신 부서 = 인사팀(보내지 않았을 때)', ex); }
[st, j] = await get('crew/people'); { const p = (j.rows || []).find(x => x.uid === EV.id); ck(p && p.away.some(a => /경조 휴가/.test(a[2])), '결재가 끝난 휴가 기간은 승무원 배정 제외', p && p.away); }
{ const tk = sq.prepare(`SELECT id FROM users WHERE nm='탁예나'`).get().id, w = sq.prepare(`SELECT s, e FROM wk_duties WHERE uid=? AND src='crew' AND ref<>'' AND st IN ('plan','pub') AND e>? ORDER BY s LIMIT 1`).get(tk, Date.now());
  if (w) { const s0 = w.s - 3600e3, e0 = w.e + 3600e3; sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES('wd_t1', ?, 'lv', ?, ?, 1, 'apv', 'doc_t1', 'done', '2099-01', '경조 휴가', 'sys', 1, 1)`).run(tk, s0, e0);
    const [s9, j9] = await get('crew/hrconf'); ck(s9 === 200 && j9.rows.some(x => x.uid === tk && /휴가/.test(x.why)), '이미 잡힌 근무와 휴가가 겹치면 편성 필요(자동 교체 대상)', j9.rows.filter(x => x.uid === tk)); }
  else ck(false, '탁예나 앞으로의 근무가 없음'); }
/* ── 양식: 기본 수신 부서 · 본인 전결 검사 · 이미 넣은 양식 갱신 ── */
[st, j] = await get('gw/forms'); { const F = id => ((j.forms || []).find(x => x.id === id) || {}).spec || {}; ck(F('f_exp').recvDef?.[0] === '재무팀' && F('f_buy').recvDef?.[0] === '구매팀' && F('f_ctrpum').recvDef?.join() === '법무팀,재무팀' && F('f_leave').self?.v?.[0] === '경조 휴가', '양식별 기본 수신 부서 · 휴가 본인 전결', [F('f_buy').recvDef, F('f_ctrpum').recvDef, (j.forms || []).length]); }
[st, j] = await call(MK, 'POST', 'admin/forms', { id: 'f_leave', nm: '휴가 신청', spec: Object.assign({}, JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec), { self: { k: 'kind', v: ['없는 값'] } }) }); ck(st === 400 && /본인 전결/.test(j.err || ''), '본인 전결 값은 그 칸의 값만', j);
sq.prepare(`UPDATE apv_forms SET spec=json_remove(json_remove(spec, '$.recvDef'), '$.self') WHERE id IN ('f_leave','f_exp')`).run(); sq.prepare(`UPDATE apv_forms SET spec=json_set(spec, '$.recvDef', json('["총무팀"]')) WHERE id='f_buy'`).run(); sq.prepare(`UPDATE meta SET v='25' WHERE k='ver'`).run(); T.G.ok = 0; await get('cfg');
{ const sp = id => JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id=?`).get(id).spec); ck(sp('f_exp').recvDef?.[0] === '재무팀' && sp('f_leave').self?.v?.[0] === '경조 휴가' && sp('f_buy').recvDef?.[0] === '총무팀', '판 26 올리기: 기존 양식에 기본값을 넣되 관리자가 정한 값은 그대로', [sp('f_exp').recvDef, sp('f_buy').recvDef]); }
/* ══ W510 수정(3.51.1) ══ */
{ const mx = n1(`SELECT MAX(CAST(eno AS INTEGER)) n FROM hr_emp WHERE eno<>'' AND eno NOT GLOB '*[^0-9]*'`), nx = new Date(Date.now() + 9 * 3600e3).getUTCFullYear() + 1;
  [st, j] = await call(MK, 'POST', 'hr/join', { nm: '내년 입사', dept: '인사팀', join_d: `${nx}-02-01`, ttl: '사원' }); ck(st === 200 && +j.eno === mx + 1, 'W510-06 입사 연도가 바뀌어도 사번은 최댓값+1', [mx, j.eno]); }
[st, j] = await call(MK, 'POST', 'hr/moves', { uid: fo, d: ymd(60), kind: 'leave', chg: { ltype: 'sick', d2: ymd(60) } }); ck(st === 400 && /복직 예정일/.test(j.err || ''), 'W510-07 복직 예정일이 휴직일과 같으면 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'crew/pool', { rows: [{ job: 'cc', rank: 'CC', base: 'ICN', n: 40, types: [] }, { job: 'fc', rank: 'FO', base: 'ICN', n: 4, types: ['A321'] }] }); ck(st === 200 && j.n === 44, '가상 승무원 44명', j);
{ const tk = sq.prepare(`SELECT id FROM users WHERE nm='탁예나'`).get().id, w = sq.prepare(`SELECT * FROM wk_duties WHERE id='wd_t1'`).get();
  if (w) { const ins = sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES(?, ?, 'lv', ?, ?, 1, 'apv', ?, 'done', '2099-01', '연차', 'sys', 1, 1)`); sq.exec('BEGIN'); for (let i = 0; i < 5100; i++) ins.run('wd_x' + i, MK.id, Date.now() + 400 * 864e5 + i * 60e3, Date.now() + 400 * 864e5 + i * 60e3 + 30e3, 'doc_x' + i); sq.exec('COMMIT');
    sq.prepare(`DELETE FROM wk_duties WHERE id='wd_t1'`).run(); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, note, by_uid, t, u) VALUES('wd_t1', ?, 'lv', ?, ?, 1, 'apv', 'doc_t1', 'done', '2099-01', '경조 휴가', 'sys', 1, 1)`).run(tk, w.s, w.e);
    const [s9, j9] = await get('crew/hrconf'); ck(s9 === 200 && j9.rows.some(x => x.uid === tk && /휴가/.test(x.why)), 'W510-01 휴가가 5,000건을 넘어도 뒤쪽 휴가의 근무 충돌이 보임', j9.rows.filter(x => x.uid === tk));
    const [s8, j8] = await get('crew/people'); const p8 = (j8.rows || []).find(x => x.uid === tk); ck(p8 && p8.away.some(a => /경조 휴가/.test(a[2])), 'W510-01 명부의 휴가 표시도 끝까지', p8 && p8.away);
    sq.prepare(`DELETE FROM wk_duties WHERE id LIKE 'wd_x%'`).run();
    const D1 = await mkUser('dsc', '객실1 스케줄 담당', '객실승무1팀'), D2 = await mkUser('dso', '영업 스케줄 담당', '영업기획팀');
    for (const [D, i] of [[D1, 1], [D2, 2]]) sq.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES(?, 'crew', 3, 'u', ?, 'dept', '', ?, '', 1, 1)`).run('acl_t' + i, D.id, MK.id);
    const [a1, b1] = await call(D1, 'GET', 'crew/hrconf'), [a2, b2] = await call(D2, 'GET', 'crew/hrconf');
    ck(a1 === 200 && b1.rows.some(x => x.uid === tk), 'W510-02 부서 담당자에게 소속 승무원의 휴가 충돌이 보임', [a1, (b1.rows || []).length]);
    ck(a2 !== 200 || !b2.rows.some(x => x.uid === tk), 'W510-02 다른 부서 담당자에게는 안 보임', [a2, (b2.rows || []).length]); }
  else ck(false, 'wd_t1 없음'); }
{ const hm = await mkUser('hrd', '인사팀 담당', '인사팀'), so = await mkUser('hro', '영업 인사 담당', '영업기획팀');
  sq.prepare(`DELETE FROM acl WHERE sys='hr' AND wk IN ('u','d','h')`).run();
  sq.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES('acl_h1', 'hr', 3, 'd', '인사팀', 'all', '', ?, '', 1, 1)`).run(MK.id);
  sq.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES('acl_h2', 'hr', 3, 'u', ?, 'dept', '', ?, '', 1, 1)`).run(so.id, MK.id);
  [st, j] = await call(EV, 'POST', 'apv/line', { form: 'f_leave', body: { kind: '경조 휴가', from: ymd(50), to: ymd(50) } }); const R5 = (j.steps[0] || {}).uids || [], hrM = sq.prepare(`SELECT id FROM users WHERE dept='인사팀' AND del=0`).all().map(x => x.id);
  ck(st === 200 && j.self === 1 && R5.some(x => hrM.includes(x)) && !R5.includes(so.id), 'W510-05 부서 단위로 받은 인사 담당은 참조, 다른 부서만 맡은 개인은 빠짐', { R5, so: so.id, hm: hm.id }); }
{ const pd = '객실승무1팀', tot = n1(`SELECT COUNT(*) n FROM users u JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND u.demo=2 AND u.dept=?`, pd), one = sq.prepare(`SELECT nm FROM users WHERE demo=2 AND dept=? AND del=0 LIMIT 1`).get(pd);
  [st, j] = await get('hr/list?pool=' + encodeURIComponent(pd)); ck(st === 200 && j.pool === 1 && j.total === tot && j.rows.length === tot && j.more === 0, 'W510-10 부서 가상 명부: 전체 건수 · 다음 쪽', [j.total, tot, (j.rows || []).length, j.more]);
  [st, j] = await get('hr/list?pool=' + encodeURIComponent(pd) + '&q=' + encodeURIComponent(one.nm)); ck(st === 200 && j.rows.length >= 1 && j.rows.every(x => x.nm.includes(one.nm)), 'W510-10 이름 검색은 서버에서', j.rows && j.rows.length);
  [st, j] = await get('hr/list?pool=' + encodeURIComponent(pd) + '&off=' + tot); ck(st === 200 && j.rows.length === 0 && j.more === 0, 'W510-10 쪽 넘김(off)', j); }
{ const sp = await mkUser('sup', '객실 지원 직원', '객실승무2팀'), c9 = await mkUser('c9', '기내서비스 승무원', '인사팀');
  sq.prepare(`UPDATE users SET hq='객실본부' WHERE id IN (?, ?)`).run(sp.id, c9.id); sq.prepare(`UPDATE users SET dept='객실서비스팀' WHERE id=?`).run(c9.id);
  sq.prepare(`INSERT INTO hr_emp(uid, eno, job, st, u) VALUES(?, 'R0092', 'gen', 'on', 1) ON CONFLICT(uid) DO UPDATE SET job='gen'`).run(sp.id); sq.prepare(`INSERT INTO hr_emp(uid, eno, job, st, u) VALUES(?, 'R0093', 'cc', 'on', 1) ON CONFLICT(uid) DO UPDATE SET job='cc', st='on'`).run(c9.id);
  [st, j] = await call(EV, 'GET', 'crew/mates'); const M = (j.rows || []).map(x => x.id);
  ck(st === 200 && M.includes(c9.id) && !M.includes(sp.id) && !M.includes(EV.id), 'W510-11 근무 양도 상대 = 같은 본부의 실제 객실승무원(부서명과 관계없이) · 지원직 제외', { st, n: M.length, c9: M.includes(c9.id), sp: M.includes(sp.id) });
  { const T0 = Date.now() + 3 * 864e5; sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ft, legs, src, ref, st, ym, note, pos, t, u) VALUES('mt1', ?, 'flt', ?, ?, 0, '', 'crew', 'px1', 'pub', '2027-01', 'MT-1', 'CC', 1, 1), ('mt2', ?, 'flt', ?, ?, 0, '', 'crew', 'px2', 'plan', '2027-01', 'MT-2', 'CC', 1, 1)`).run(c9.id, T0, T0 + 5 * 3600e3, c9.id, T0 + 864e5, T0 + 864e5 + 5 * 3600e3);
    const [d1, jd] = await call(EV, 'GET', `crew/mates/${c9.id}/duties?from=${Date.now()}&to=${Date.now() + 10 * 864e5}`), [d2] = await call(EV, 'GET', `crew/mates/${sp.id}/duties`);
    ck(d1 === 200 && jd.rows.length === 1 && jd.rows[0].code === 'MT-1' && d2 === 404, '3.58.0 맞교대 상대 근무: 같은 직군 · 본부 동료의 확정 근무만(작성 중 제외) · 지원직은 404', [d1, jd.rows, d2]); } }
/* W510-03 · 04: 판 25 → 26 이전 */
{ sq.prepare(`DELETE FROM depts WHERE nm IN ('객실승무3팀', '객실본부')`).run(); sq.prepare(`UPDATE meta SET v='25' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0; await get('crew/people');
  const dp = sq.prepare(`SELECT del FROM depts WHERE nm='객실승무3팀'`).get(), orph = n1(`SELECT COUNT(*) n FROM users u WHERE u.demo=2 AND u.del=0 AND u.dept<>'' AND NOT EXISTS (SELECT 1 FROM depts d WHERE d.nm=u.dept AND d.del=0)`);
  ck(dp && dp.del === 0 && orph === 0 && sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '44', 'W510-03 옮긴 가상 승무원의 팀 · 객실본부가 조직표에 생김(소속 없는 인원 0)', { dp, orph });
  const vic = sq.prepare(`SELECT id, dept FROM users WHERE demo=2 AND del=0 LIMIT 1`).get(); sq.prepare(`UPDATE users SET dept='유령팀' WHERE id=?`).run(vic.id); sq.prepare(`UPDATE meta SET v='25' WHERE k='ver'`).run(); T.G.ok = 0; T.G.wait = 0;
  for (let k = 0; k < 5; k++) { T.G.ok = 0; T.G.wait = 0; await get('crew/people'); } ck(sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '25' && T.G.wait > Date.now(), 'W510-04 필수 이전이 덜 되면 몇 번을 실패해도 판 번호를 올리지 않음(1분 후 다시)');
  sq.prepare(`UPDATE users SET dept=? WHERE id=?`).run(vic.dept, vic.id); T.G.ok = 0; T.G.wait = 0; await get('crew/people'); ck(sq.prepare(`SELECT v FROM meta WHERE k='ver'`).get().v === '44', 'W510-04 수정되면 다음 요청에서 판 26'); }
/* W510-04: 예전 판이 실패를 완료로 기록한 DB(판 26인데 area 칸 · 휴가 양식 기본값이 없음) → 서버가 다시 보완 */
{ sq.exec(`ALTER TABLE depts DROP COLUMN area`); sq.prepare(`UPDATE apv_forms SET spec=json_remove(json_remove(spec, '$.recvDef'), '$.self') WHERE id='f_leave'`).run(); T.G.ok = 0; T.G.wait = 0; await get('crew/people');
  let ar = 1; try { sq.prepare(`SELECT area FROM depts LIMIT 1`).all(); } catch (e) { ar = 0; } const sp = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec);
  ck(ar && sp.self && sp.recvDef, 'W510-04 판 26으로 잘못 기록된 DB도 area 칸 · 휴가 양식 기본값을 다시 넣음', { ar, self: sp.self, recvDef: sp.recvDef }); }
/* W513-01: 판 26 DB 보완 중 휴가 양식 갱신만 실패 → 다음 시도(1분 후)에 양식까지 마저 넣음 */
{ sq.exec(`ALTER TABLE depts DROP COLUMN area`); sq.prepare(`UPDATE apv_forms SET spec=json_remove(json_remove(spec, '$.recvDef'), '$.self') WHERE id='f_leave'`).run();
  const P0 = GDB.prepare; GDB.prepare = q => /UPDATE apv_forms/.test(q) ? P0('SELECT * FROM __nope') : P0(q); T.G.ok = 0; T.G.wait = 0; await get('crew/people'); GDB.prepare = P0;
  const sp1 = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec), fx1 = sq.prepare(`SELECT v FROM meta WHERE k='fix26'`).get();
  T.G.ok = 0; T.G.wait = 0; await get('crew/people'); const sp2 = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec), fx2 = sq.prepare(`SELECT v FROM meta WHERE k='fix26'`).get();
  ck(!sp1.self && fx1 && fx1.v === '1' && sp2.self && sp2.recvDef && !fx2, 'W513-01 보완 중 양식 갱신이 실패해도 표시(fix26)를 남겨 다음에 마저 넣음', { sp1: !!sp1.self, fx1, sp2: !!sp2.self, fx2 }); }
/* W516-01: 관리자가 휴가 양식의 본인 전결 · 기본 수신 부서를 해제하면(0 · []) 판 26 보완이 다시 넣지 않음 */
{ const f0 = sq.prepare(`SELECT nm, spec, ord FROM apv_forms WHERE id='f_leave'`).get(), sp = JSON.parse(f0.spec); sp.self = 0; sp.recvDef = [];
  const [sa] = await call(MK, 'POST', 'admin/forms', { id: 'f_leave', nm: f0.nm, spec: sp, ord: f0.ord }); const a1 = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec);
  sq.prepare(`INSERT INTO meta(k, v) VALUES('fix26', '1') ON CONFLICT(k) DO UPDATE SET v='1'`).run(); T.G.ok = 0; T.G.wait = 0; await get('crew/people'); const a2 = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec);
  ck(sa === 200 && a1.self === 0 && Array.isArray(a1.recvDef) && !a1.recvDef.length && a2.self === 0 && Array.isArray(a2.recvDef) && !a2.recvDef.length, 'W516-01 관리자가 해제한 본인 전결 · 기본 수신 부서는 보완이 복원하지 않음', { sa, a1: [a1.self, a1.recvDef], a2: [a2.self, a2.recvDef] });
  sq.prepare(`UPDATE apv_forms SET spec=? WHERE id='f_leave'`).run(f0.spec); }
/* 3.51.7 직원 일괄 등록(hr/joins): 오류 행이 있으면 아무것도 안 넣음 · 맞으면 계정(로그인 정보 없음) · 인사 카드 · 입사 발령 · 승무원 명부 */
{ const n0 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n;
  let [s1, j1] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '일괄 하나', dept: '인사팀', join_d: ymd(0) }, { nm: '일괄 둘', dept: '없는부서', join_d: ymd(0) }] });
  const n1 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n;
  let [s2, j2] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '일괄 일반', dept: '인사팀', join_d: ymd(0), ttl: '사원' }, { nm: '일괄 객실', dept: '객실승무1팀', join_d: ymd(0), job: 'cc', rank: 'CC', base: 'ICN' }, { nm: '일괄 운항', dept: '운항승무1팀', join_d: ymd(0), job: 'fc', rank: 'FO', types: ['A321'] }] });
  const U = sq.prepare(`SELECT u.id, u.lid, u.pw_hash, e.eno, c.rnk FROM users u JOIN hr_emp e ON e.uid=u.id LEFT JOIN cr_crew c ON c.uid=u.id WHERE u.nm LIKE '일괄 %' ORDER BY e.eno`).all(), mv = sq.prepare(`SELECT COUNT(*) AS n FROM hr_moves WHERE note='일괄 등록'`).get().n, en = U.map(x => +x.eno);
  ck(s1 === 400 && j1.bad && j1.bad[0][0] === 1 && n1 === n0 && s2 === 200 && j2.n === 3 && U.length === 3 && U.every(x => !x.lid && !x.pw_hash) && en[1] === en[0] + 1 && en[2] === en[1] + 1 && U.filter(x => x.rnk).length === 2 && mv === 3, '일괄 등록: 오류 행 → 전부 거절 · 3명 등록(로그인 정보 없음 · 사번 연속 · 승무원 명부 2 · 입사 발령 3)', { s1, bad: j1.bad, n0, n1, s2, U, mv });
  const [s3] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '사번 겹침', dept: '인사팀', join_d: ymd(0), eno: U[0].eno }] }); ck(s3 === 400, '일괄 등록: 이미 쓰는 사번 거절', s3); }
/* W517-01 · 02 · 03 · 04 · 08: 다시 보내면 이미 등록된 직원은 제외 · 틀린 직군/고용 형태 · 100명 초과 · 날짜 뒤 글자 거절 */
{ const n0 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n, rr = [{ nm: '일괄 일반', dept: '인사팀', join_d: ymd(0), ttl: '사원' }, { nm: '일괄 새사람', dept: '인사팀', join_d: ymd(0) }];
  const [a, ja] = await call(MK, 'POST', 'hr/joins', { rows: rr }), n1 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n; const [b2, jb] = await call(MK, 'POST', 'hr/joins', { rows: rr }), n2 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n;
  const [c1] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '직군 틀림', dept: '인사팀', join_d: ymd(0), job: 'pilotx' }] }), [c2] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '형태 틀림', dept: '인사팀', join_d: ymd(0), etype: 'xx' }] });
  const [c3] = await call(MK, 'POST', 'hr/joins', { rows: [...Array(101)].map((_, i) => ({ nm: '초과' + i, dept: '인사팀', join_d: ymd(0) })) }), [c4] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '날짜 꼬리', dept: '인사팀', join_d: ymd(0) + 'abc' }] }), n3 = sq.prepare(`SELECT COUNT(*) AS n FROM users`).get().n;
  ck(a === 200 && ja.n === 1 && ja.skip.length === 1 && n1 === n0 + 1 && b2 === 200 && jb.n === 0 && jb.skip.length === 2 && n2 === n1 && c1 === 400 && c2 === 400 && c3 === 400 && c4 === 400 && n3 === n2, 'W517 일괄 등록: 다시 보내면 건너뜀(중복 없음) · 틀린 직군/형태 · 101명 · 날짜 뒤 글자 거절', { a, ja, b2, jb, c1, c2, c3, c4, n0, n1, n2, n3 }); }
/* W513-01: 부서 칸은 있고 fix26 표시도 없는데 휴가 양식 기본값만 빠진 판 26 → 시작 점검에서 보완 */
{ sq.prepare(`UPDATE apv_forms SET spec=json_remove(json_remove(spec, '$.recvDef'), '$.self') WHERE id='f_leave'`).run(); sq.prepare(`DELETE FROM meta WHERE k='fix26'`).run(); T.G.ok = 0; T.G.wait = 0; await get('crew/people');
  const sp = JSON.parse(sq.prepare(`SELECT spec FROM apv_forms WHERE id='f_leave'`).get().spec), fx = sq.prepare(`SELECT v FROM meta WHERE k='fix26'`).get();
  ck(sp.self && sp.recvDef && !fx, 'W513-01 휴가 양식 기본값만 빠진 판 26도 시작 때 보완', { self: !!sp.self, fx }); }
/* W519-01: 같은 이름 · 부서 · 입사일 두 줄(한쪽만 사번 · 둘 다 없음)은 묶음 안에서 거절, 사번이 서로 다르면 두 직원 */
{ const d = ymd(1), [a] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '중복 가', dept: '인사팀', join_d: d, eno: '990001' }, { nm: '중복 가', dept: '인사팀', join_d: d }] }), [b2] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '중복 나', dept: '인사팀', join_d: d }, { nm: '중복 나', dept: '인사팀', join_d: d }] }), [c, jc] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '중복 다', dept: '인사팀', join_d: d, eno: '990011' }, { nm: '중복 다', dept: '인사팀', join_d: d, eno: '990012' }] });
  ck(a === 400 && b2 === 400 && c === 200 && jc.n === 2, 'W519-01 묶음 안 같은 직원 두 행은 거절(사번이 서로 다르면 두 직원)', [a, b2, c, jc.n]); }
/* W522-05: 기존 직원과 같은 줄(사번 없음) + 같은 이름 · 부서 · 입사일의 새 사번 줄 → 건너뛰기 전에 묶음 안 중복으로 거절 */
{ const d = ymd(1), [s0] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '중복 라', dept: '인사팀', join_d: d, eno: '990021' }] }), [s1, j1] = await call(MK, 'POST', 'hr/joins', { rows: [{ nm: '중복 라', dept: '인사팀', join_d: d }, { nm: '중복 라', dept: '인사팀', join_d: d, eno: '990022' }] });
  ck(s0 === 200 && s1 === 400 && !(j1.n > 0), 'W522-05 기존 직원 + 묶음 안 중복은 거절(건너뛰기보다 먼저 검사)', [s0, s1, j1]); }
/* W526-04: 판은 30인데 wk_pym 색인만 빠진 DB → 시작 점검에서 다시 만듦 */
{ sq.prepare(`DROP INDEX IF EXISTS wk_pym`).run(); T.G.ok = 0; T.G.wait = 0; await get('crew/people'); const n = sq.prepare(`SELECT COUNT(*) AS n FROM sqlite_master WHERE type='index' AND name='wk_pym'`).get().n; ck(n === 1 && T.G.ok, 'W526-04 빠진 필수 색인(wk_pym)을 시작 점검에서 다시 만듦', [n, T.G.ok]); }
/* 3.60.0 계약 만료일 · 인원 현황 */
{ const cx = await mkUser('cx1', '계약 직원', '인사팀'), tz9 = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const [e1] = await call(MK, 'POST', 'hr/emp', { uid: cx.id, etype: 'con', end_d: tz9(30) }), [e2] = await call(MK, 'POST', 'hr/emp', { uid: cx.id, end_d: '2027-13-01' }), [, ge] = await call(MK, 'GET', 'hr/emp?uid=' + cx.id);
  const [s1, st] = await call(MK, 'GET', 'hr/stats'), [s2] = await call(await mkUser('cx2', '영업 직원', '영업기획팀'), 'GET', 'hr/stats'), row = (st.rows || []).find(x => x.dept === '인사팀') || {};
  ck(e1 === 200 && e2 === 400 && ge.emp.end_d === tz9(30) && s1 === 200 && row.on >= 1 && row.con >= 1 && (st.exp || []).some(x => x.uid === cx.id && !x.late) && s2 === 404, '3.60.0 계약 만료일 저장(형식 검사) · 인원 현황(부서별 · 계약 만료 예정) · 권한 없으면 404', [e1, e2, ge.emp.end_d, s1, st.err, row, (st.exp || []).length, s2]); }
/* 3.61.0 입사 · 퇴직 체크리스트 */
{ const nw = await mkUser('ck1', '새 직원', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); await call(MK, 'POST', 'hr/emp', { uid: nw.id, join_d: td });
  const [g0, t0] = await call(MK, 'GET', 'hr/chktpl'), [c1] = await call(MK, 'POST', 'hr/chk', { uid: nw.id, kind: 'join', item: t0.tpl.join[0], on: 1 }), [c2] = await call(MK, 'POST', 'hr/chk', { uid: nw.id, kind: 'join', item: '없는 항목', on: 1 }), [, k1] = await call(MK, 'GET', 'hr/chk?uid=' + nw.id);
  const os = await mkUser('ck2', '영업 직원 둘', '영업기획팀'), [c3] = await call(os, 'POST', 'hr/chk', { uid: nw.id, kind: 'join', item: t0.tpl.join[1], on: 1 }), [c4] = await call(os, 'POST', 'hr/chktpl', { join: ['a'], out: [] }), [, st] = await call(MK, 'GET', 'hr/stats'), td1 = (st.todo || []).find(x => x.uid === nw.id);
  const [c5, t5] = await call(MK, 'POST', 'hr/chktpl', { join: ['근로계약서 작성', '노트북 지급'], out: ['장비 반납'] }), [, k2] = await call(MK, 'GET', 'hr/chk?uid=' + nw.id), [c6] = await call(MK, 'POST', 'hr/chk', { uid: nw.id, kind: 'join', item: t0.tpl.join[0], on: 0 });
  ck(g0 === 200 && t0.tpl.join.length === 8 && t0.tpl.out.length === 7 && c1 === 200 && c2 === 400 && k1.done.join[t0.tpl.join[0]] && k1.can === 1 && c3 === 404 && c4 === 404 && td1 && td1.done === 2 && td1.total === 8 && !k1.done.join[t0.tpl.join[0]].auto && k1.done.join[t0.tpl.join[3]].auto === 1 && c5 === 200 && k2.tpl.join.length === 2 && k2.done.join['근로계약서 작성'] && c6 === 200,
    '3.61.0 입사 · 퇴직 체크리스트: 기본 항목 · 완료 표시(누가 · 언제) · 없는 항목 400 · 권한 밖 404 · 인원 현황에 남은 직원 · 항목 수정(인사 전사) · 3.151.0 첫 로그인을 마친 직원의 「사내 계정 만들기」는 자동 완료', [g0, t0.tpl.join.length, c1, c2, c3, c4, td1, c5, c6]); }
/* 3.62.0 발령 품의: 결재 대기로 등록 → 품의 상신(hrmv) → 결재 완료되면 반영 */
{ const pm = await mkUser('pm1', '승진 대상', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const [m1, j1] = await call(MK, 'POST', 'hr/moves', { uid: pm.id, kind: 'promo', d: td, chg: { ttl: '과장' }, apv: 1 }), u0 = sq.prepare(`SELECT ttl FROM users WHERE id=?`).get(pm.id).ttl;
  const [a0] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '인사 발령 품의', body: { who: '승진 대상', kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } }, hrmv: 'nope' }), [a1, ja] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '인사 발령 품의', body: { who: '승진 대상', kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } }, hrmv: j1.id });
  const mv0 = sq.prepare(`SELECT applied, doc FROM hr_moves WHERE id=?`).get(j1.id); sq.prepare(`UPDATE apv_docs SET st='done' WHERE id=?`).run(ja.id); T.G.ok = 1; await call(MK, 'GET', 'apv/docs/' + ja.id);
  const mv1 = sq.prepare(`SELECT applied FROM hr_moves WHERE id=?`).get(j1.id), u1 = sq.prepare(`SELECT ttl FROM users WHERE id=?`).get(pm.id).ttl;
  ck(m1 === 200 && j1.applied === -1 && u0 !== '과장' && a0 === 409 && a1 === 200 && mv0.applied === -1 && mv0.doc === ja.id && mv1.applied === 1 && u1 === '과장', '3.62.0 발령 품의: 결재 대기 → 품의 연결 → 결재 완료되면 반영(그 전엔 그대로)', [m1, j1.applied, u0, a0, a1, mv0, mv1, u1]); }
/* 3.63.0 인사 기록: 인사 담당 · 본인(포상 빼고) 수정 · 형식 검사 · 동시 수정 409 · 권한 밖 404 · 자격 만료 → 인원 현황 */
{ const pe = await mkUser('pf1', '기록 직원', '영업기획팀'), os = await mkUser('pf2', '객실 직원 셋', '객실승무1팀'), tz9 = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const [g0, p0] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), fam = [{ rel: 'sp', nm: '배우자 이름', birth: '1988-04-01', live: 1, dep: 1 }];
  const [w1, r1] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'fam', data: fam, t0: 0 }), [w2] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'fam', data: fam, t0: 0 });   // 낡은 t0 → 409
  const [w3] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'edu', data: [{ sch: '학교', d1: '2012-03', d2: '2008-02' }] }), [w4] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'fam', data: [{ rel: 'xx', nm: 'a' }], t0: r1.t }), [w5] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'lic', data: [{ no: '1' }] }), [w6] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'nope', data: [] });
  const [w7] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'lic', data: [{ nm: '항공무선통신사', d1: '2020-01-01', d2: tz9(20) }, { nm: '운송용 조종사', d2: tz9(400) }] }), [w8] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'mil', data: { st: 'done', br: 'af', d1: '2007-01', d2: '2009-01' } });
  const [s1] = await call(pe, 'POST', 'hr/prof', { uid: pe.id, sec: 'addr', data: { addr: '도쿄', etel: '000' } }), [s2] = await call(pe, 'POST', 'hr/prof', { uid: pe.id, sec: 'rew', data: [{ kind: '우수 사원' }] }), [s2e] = await call(pe, 'POST', 'hr/prof', { uid: pe.id, sec: 'ev', data: [{ y: '2025', g: 'S' }] }), [s3, sp] = await call(pe, 'GET', 'hr/prof');
  const [o1] = await call(os, 'GET', 'hr/prof?uid=' + pe.id), [o2] = await call(os, 'POST', 'hr/prof', { uid: pe.id, sec: 'addr', data: {} }), [, g2] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), [, st] = await call(MK, 'GET', 'hr/stats'), lx = (st.lexp || []).filter(x => x.uid === pe.id);
  const [w9] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'car', data: [...Array(31)].map((_, i) => ({ co: 'c' + i })) });
  ck(g0 === 200 && Array.isArray(p0.prof.fam) && p0.can.hr === 1 && w1 === 200 && r1.t > 0 && w2 === 409 && w3 === 400 && w4 === 400 && w5 === 400 && w6 === 400 && w7 === 200 && w8 === 200 && s1 === 200 && s2 === 404 && s2e === 404 && s3 === 200 && sp.can.self === 1 && !sp.can.hr && sp.prof.addr.addr === '도쿄' && sp.prof.fam[0].dep === 1 && sp.meta.addr.self === 1 && o1 === 404 && o2 === 404 && g2.prof.lic.length === 2 && g2.prof.mil.br === 'af' && lx.length === 1 && lx[0].what === '항공무선통신사' && w9 === 400,
    '3.63.0 인사 기록: 인사 담당 저장 · 동시 수정 409 · 형식(날짜 순서 · 선택하는 값 · 필수 · 구분 · 행 수) 400 · 본인 주소 저장 · 본인 포상 404 · 권한 밖 404 · 자격 만료 → 인원 현황', [g0, w1, r1.t, w2, w3, w4, w5, w6, w7, w8, s1, s2, s3, sp.can, o1, o2, lx, w9]); }
/* 3.64.0 부서 근태 현황 · 부서 확인 · 마감 전 점검 */
{ const hd = await mkUser('ad1', '부서장 근태', '재무팀'), w1 = await mkUser('ad2', '재무 직원', '재무팀'), ot = await mkUser('ad3', '다른 직원', '객실승무1팀'), d0 = new Date(Date.now() + 9 * 3600e3), pm = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() - 5, 3)), ym = pm.toISOString().slice(0, 7), s0 = pm.getTime() - 9 * 3600e3 + 9 * 3600e3;
  sq.prepare(`INSERT OR IGNORE INTO depts(nm, hq, head, ord, demo, del, u) VALUES('재무팀', '경영지원본부', '', 0, 0, 0, 0)`).run(); sq.prepare(`UPDATE depts SET head=?, del=0 WHERE nm='재무팀'`).run(hd.id);
  const ins = sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, ot, night, hol, days, src, st, ym) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`); ins.run('adw1', w1.id, 'gnd', s0, s0 + 8 * 3600e3, 60, 30, 0, 0, 'att', 'plan', ym); ins.run('adw2', w1.id, 'gnd', s0 + 864e5, s0 + 864e5 + 9 * 3600e3, 0, 0, 0, 0, 'att', 'plan', ym); ins.run('adw3', w1.id, 'lv', s0 + 2 * 864e5, s0 + 3 * 864e5, 0, 0, 0, 1, 'att', 'plan', ym);
  const [g1, j1] = await call(MK, 'GET', 'wk/dept?ym=' + ym), r1 = (j1.rows || []).find(x => x.dept === '재무팀') || {};
  const [g2, j2] = await call(hd, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('재무팀')), p2 = (j2.rows || []).find(x => x.uid === w1.id) || {};
  const [g3, j3] = await call(hd, 'GET', 'wk/dept?ym=' + ym), [g4] = await call(hd, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('객실승무1팀')), [g5] = await call(ot, 'GET', 'wk/dept?ym=' + ym);
  const [c1] = await call(w1, 'POST', 'wk/dchk', { ym, dept: '재무팀', on: 1 }), [c2] = await call(hd, 'POST', 'wk/dchk', { ym, dept: '재무팀', on: 1 }), [c3] = await call(hd, 'POST', 'wk/dchk', { ym: '2099-01', dept: '재무팀', on: 1 }), [, j6] = await call(hd, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('재무팀'));
  const [k1, pc] = await call(MK, 'GET', 'wk/precheck?ym=' + ym), [k2] = await call(hd, 'GET', 'wk/precheck?ym=' + ym), pd = (pc.depts || []).find(x => x.dept === '재무팀') || {};
  const [cl] = await call(MK, 'POST', 'wk/close', { ym }), [c4] = await call(hd, 'POST', 'wk/dchk', { ym, dept: '재무팀', on: 0 }), [, j7] = await call(hd, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('재무팀')); await call(MK, 'POST', 'wk/reopen', { ym });
  ck(g1 === 200 && r1.duty === 17 * 3600e3 && r1.ot === 60 && r1.lv === 1 && r1.wd === 2 && g2 === 200 && p2.duty === 17 * 3600e3 && p2.night === 30 && p2.wd === 2 && j2.canOk === 1 && g3 === 200 && j3.rows.length === 1 && g4 === 404 && g5 === 404 && c1 === 404 && c2 === 200 && c3 === 400 && j6.ok2 && j6.ok2.by === '부서장 근태' && k1 === 200 && pd.ok && k2 === 404 && cl === 200 && c4 === 409 && j7.closed === 1 && j7.canOk === 0,
    '3.64.0 부서 근태: 부서별 · 직원별 실시간 집계(근무 · 연장 · 야간 · 휴가 · 근무일) · 부서장은 자기 부서만 · 직원 확인 404 · 부서장 확인 · 미래 달 400 · 마감 전 점검(근태 전사만) · 마감 후 확인 변경 409', [g1, r1, g2, p2, j2.canOk, g3, (j3.rows || []).length, g4, g5, c1, c2, c3, j6.ok2, k1, pd, k2, cl, c4, j7.closed, j7.canOk]); }
/* W526-11 · 12 · 13: 범위를 먼저 걸러 만료 예정 · 입사 예정은 재직 아님 · 날짜 뒤 글자 거절 */
{ const hd = sq.prepare(`SELECT id FROM users WHERE nm='부서장 근태'`).get(), HD = await mkUser('ad9', '재무 둘', '재무팀'), tz9 = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  const iu = sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot, demo, ct, u) VALUES(?,?,?,?,'E',0,0,0,0,0)`), ie = sq.prepare(`INSERT INTO hr_emp(uid, etype, end_d, join_d, st, u) VALUES(?,?,?,?,'on',0)`);
  for (let i = 0; i < 301; i++) { iu.run('exb' + i, 'exb' + i, '만료 ' + i, '대량만료팀'); ie.run('exb' + i, 'con', tz9(5), '2020-01-01'); }
  const f1 = await mkUser('ex1', '재무 계약', '재무팀'); await call(MK, 'POST', 'hr/emp', { uid: f1.id, etype: 'con', end_d: tz9(20) }); const fu = await mkUser('ex2', '재무 예정', '재무팀'); await call(MK, 'POST', 'hr/emp', { uid: fu.id, join_d: tz9(400) });
  sq.prepare(`UPDATE depts SET head=? WHERE nm='재무팀'`).run(HD.id); const [s1, st] = await call(HD, 'GET', 'hr/stats'), row = (st.rows || []).find(x => x.dept === '재무팀') || {}, [s2] = await call(MK, 'POST', 'hr/emp', { uid: f1.id, end_d: '2027-01-14abc' }), [, sm] = await call(MK, 'GET', 'hr/stats');
  ck(s1 === 200 && (st.exp || []).some(x => x.uid === f1.id) && row.pre >= 1 && s2 === 400 && sm.expMore === 1, 'W526-11 · 12 · 13 범위 먼저(301명이 앞서도 담당 부서 표시) · 입사 예정은 재직 제외 · 날짜 뒤 글자 400 · 300명 넘음 표시', [s1, (st.exp || []).length, row, s2, sm.expMore]); sq.prepare(`UPDATE depts SET head=? WHERE nm='재무팀'`).run(hd ? hd.id : ''); }
/* W528: 인원 현황 조직 조건 · 체크리스트 현행 항목 · 진행 중 품의 · 기록 형식 · 퇴직자 근태 · 신청 달 · 오늘 상태 */
{ const tz9 = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), f1 = sq.prepare(`SELECT id FROM users WHERE nm='재무 계약'`).get();
  const [a1, sa] = await call(MK, 'GET', 'hr/stats?dept=' + encodeURIComponent('재무팀')), [, sb] = await call(MK, 'GET', 'hr/stats?n=600');
  ck(a1 === 200 && (sa.exp || []).some(x => x.uid === f1.id) && sa.expMore === 0 && (sa.exp || []).every(x => x.dept === '재무팀') && sb.expMore === 0 && (sb.exp || []).length >= 302, 'W528-03 인원 현황: 부서 조건을 300건 제한 전에 적용 · n=600 더 보기', [a1, (sa.exp || []).length, sa.expMore, sb.expMore, (sb.exp || []).length]);
  const [t1] = await call(MK, 'POST', 'hr/chktpl', { join: ['A', 'B'], out: ['X'] }); const iu = sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot, demo, ct, u) VALUES(?,?,?,?,'E',0,0,0,0,0)`), ie = sq.prepare(`INSERT INTO hr_emp(uid, etype, end_d, join_d, st, u) VALUES(?,'reg','',?,'on',0)`), ic = sq.prepare(`INSERT INTO hr_chk(uid, kind, item, done_t, by_uid) VALUES(?,?,?,1,'x')`);
  for (let i = 0; i < 302; i++) { const id = 'nj' + String(i).padStart(3, '0'); iu.run(id, id, '신입 ' + i, '신입팀'); ie.run(id, tz9(-5)); if (i < 301) { ic.run(id, 'join', 'A'); ic.run(id, 'join', 'B'); } }
  const [, s1] = await call(MK, 'GET', 'hr/stats'), last = (s1.todo || []).find(x => x.uid === 'nj301'), d0 = (s1.todo || []).find(x => x.uid === 'nj000');
  await call(MK, 'POST', 'hr/chktpl', { join: ['A', 'C'], out: ['X'] }); const [, s2] = await call(MK, 'GET', 'hr/stats'), c0 = (s2.todo || []).find(x => x.uid === 'nj000'), [, ck0] = await call(MK, 'GET', 'hr/chk?uid=nj000');
  ck(t1 === 200 && last && last.done === 0 && !d0 && c0 && c0.done === 1 && c0.total === 2 && ck0.tplCan === 1, 'W528-04 · 05 · 06 체크리스트: 301명 완료 뒤의 미완료 1명 표시 · 항목 교체 뒤 현행 항목만 셈(1/2) · 항목 편집 권한(tplCan)', [t1, last, d0, c0, ck0.tplCan]);
  sq.prepare(`DELETE FROM hr_chk WHERE uid LIKE 'nj%'`).run(); sq.prepare(`DELETE FROM hr_emp WHERE uid LIKE 'nj%'`).run(); sq.prepare(`DELETE FROM users WHERE id LIKE 'nj%'`).run(); await call(MK, 'POST', 'hr/chktpl', { join: ['A', 'B'], out: ['X'] });
  const pm = await mkUser('w8p', '품의 대상', '인사팀'), td = tz9(0), body = { who: '품의 대상', kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } };
  const [, j1] = await call(MK, 'POST', 'hr/moves', { uid: pm.id, kind: 'promo', d: td, chg: { ttl: '차장' }, apv: 1 }), [d1, ja] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '발령 품의', body, hrmv: j1.id }), [d2] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '발령 품의 2', body, hrmv: j1.id });
  const [x1] = await call(MK, 'POST', `hr/moves/${j1.id}/del`, {}), [, e1] = await call(MK, 'GET', 'hr/emp?uid=' + pm.id), m1 = (e1.moves || []).find(x => x.id === j1.id) || {};
  sq.prepare(`UPDATE apv_docs SET st='rej' WHERE id=?`).run(ja.id); const [d3, jb] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '발령 품의 3', body, hrmv: j1.id }), mv = sq.prepare(`SELECT doc FROM hr_moves WHERE id=?`).get(j1.id);
  ck(d1 === 200 && d2 === 409 && x1 === 409 && m1.dst === 'run' && d3 === 200 && mv.doc === jb.id, 'W528-08 · 09 발령 품의: 진행 중이면 재품의 409 · 발령 취소 409 · 이력에 품의 상태 · 반려 뒤 재품의 200', [d1, d2, x1, m1.dst, d3, mv.doc === jb.id]);
  const pe = sq.prepare(`SELECT id FROM users WHERE nm='기록 직원'`).get(), [, g0] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), t0 = (g0.meta.fam || {}).t || 0;
  const bad = [['fam', [{ rel: 'sp', nm: 'a', birth: '2027-02-29' }]], ['edu', [{ sch: 's', d1: '2027-13' }]], ['lic', [{ nm: 'l', d2: '2026-00-00' }]], ['lic', [{ nm: 'l', d2: '2026-01-01x' }]], ['fam', { rel: 'sp', nm: 'obj' }], ['addr', [{ addr: 'x' }]]], R = [];
  for (const [sec, data] of bad) R.push((await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec, data, t0 }))[0]);
  const [, g1] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), [ok1] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'lic', data: [{ nm: 'l', d2: '2028-02-29' }], t0: (g1.meta.lic || {}).t || 0 });
  ck(R.every(x => x === 400) && g1.prof.fam.length === g0.prof.fam.length && g1.prof.fam.length >= 1 && ok1 === 200, 'W528-10 · 11 인사 기록: 없는 날짜 · 13월 · 00일 · 뒤 글자 · 목록 대신 객체 · 단일 대신 배열 400(기존 가족 유지) · 윤일 200', [R, g0.prof.fam.length, g1.prof.fam.length, ok1]);
  const d00 = new Date(Date.now() + 9 * 3600e3), pmn = new Date(Date.UTC(d00.getUTCFullYear(), d00.getUTCMonth() - 5, 3)), ym = pmn.toISOString().slice(0, 7), s0 = pmn.getTime(), rt = await mkUser('w8r', '퇴직 재무', '재무팀'), w1 = sq.prepare(`SELECT id FROM users WHERE nm='재무 직원'`).get();
  sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, st, ym) VALUES('w8rt', ?, 'gnd', ?, ?, 'att', 'plan', ?)`).run(rt.id, s0 + 5 * 864e5, s0 + 5 * 864e5 + 5 * 3600e3, ym); sq.prepare(`INSERT INTO hr_emp(uid, st, u) VALUES(?, 'out', 0) ON CONFLICT(uid) DO UPDATE SET st='out'`).run(rt.id); sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(rt.id);
  const ia = sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,'{}',?,'재무팀','run',1,0,1,1)`); ia.run('w8a1', 'X-1', 'f_remote', '재택', '재택 미래', JSON.stringify({ kind: '재택', day: '2099-01-12' }), w1.id); ia.run('w8a2', 'X-2', 'f_remote', '재택', '재택 해당 월', JSON.stringify({ kind: '재택', day: ym + '-10' }), w1.id); ia.run('w8a3', 'X-3', 'f_lvc', '휴가 취소', '휴가 취소', JSON.stringify({ why: 'x' }), w1.id);
  const [, sm] = await call(MK, 'GET', 'wk/dept?ym=' + ym), r1 = (sm.rows || []).find(x => x.dept === '재무팀') || {}, [, dd] = await call(MK, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('재무팀')), sumD = (dd.rows || []).reduce((a, x) => a + x.duty, 0), pr = (dd.rows || []).find(x => x.uid === rt.id) || {}, pw = (dd.rows || []).find(x => x.uid === w1.id) || {}, [, pc] = await call(MK, 'GET', 'wk/precheck?ym=' + ym), pids = (pc.pend || []).concat(pc.pendX || []).map(x => x.id);
  ck(r1.duty === sumD && pr.out === 1 && pr.duty === 5 * 3600e3 && pw.pend === 1 && pw.pendX === 1 && r1.pend >= 1 && pids.includes('w8a2') && !pids.includes('w8a1') && pids.includes('w8a3') && ((pc.pendX || []).find(x => x.id === 'w8a3') || {}).any === 1 && !(pc.pend || []).some(x => x.id === 'w8a3'), 'W528-12 · 13 부서 근태: 퇴직자 근무도 직원별에 표시(합계 일치) · 결재 중 신청은 해당 월 것만 · 날짜 없는 신청은 기간 미지정', [r1.duty, sumD, pr, pw.pend, pw.pendX, pids]);
  sq.prepare(`DELETE FROM apv_docs WHERE id IN ('w8a1','w8a2','w8a3')`).run(); const t = Date.now(), cym = new Date(t + 9 * 3600e3).toISOString().slice(0, 7);
  sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, as_t, ae_t, src, st, ym) VALUES('w8n1', ?, 'gnd', ?, ?, ?, ?, 'att', 'done', ?)`).run(w1.id, t - 2 * 3600e3, t + 3600e3, t - 2 * 3600e3, t - 3600e3, cym);
  const [, nd] = await call(MK, 'GET', 'wk/dept?ym=' + cym + '&dept=' + encodeURIComponent('재무팀')), nw = (nd.rows || []).find(x => x.uid === w1.id) || {}; sq.prepare(`DELETE FROM wk_duties WHERE id='w8n1'`).run();
  ck(nd.cur === 1 && nw.now === '', 'W528-14 오늘 상태: 실적 퇴근이 지났으면 계획 종료 전이라도 근무 아님', [nd.cur, nw.now]); }
/* W529-02 · 04 · 05: 단일 구분 null · 생략 400, 전원 퇴직 부서도 근태 목록에, 마감 점검은 해당 월 신청 먼저 + 기간 미지정 따로 */
{ const pe = sq.prepare(`SELECT id FROM users WHERE nm='기록 직원'`).get(), [, g0] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), t0 = (g0.meta.addr || {}).t || 0;
  const [n1] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'addr', data: null, t0 }), [n2] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'addr', t0 }), [, g1] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id);
  ck(n1 === 400 && n2 === 400 && g1.prof.addr.addr === '도쿄', 'W529-02 인사 기록: 주소에 null · 자료 생략 400(기존 주소 유지)', [n1, n2, g1.prof.addr]);
  const d00 = new Date(Date.now() + 9 * 3600e3), pmn = new Date(Date.UTC(d00.getUTCFullYear(), d00.getUTCMonth() - 4, 3)), ym = pmn.toISOString().slice(0, 7), s0 = pmn.getTime();
  sq.prepare(`INSERT OR IGNORE INTO depts(nm, hq, head, ord, demo, del, u) VALUES('폐지예정팀', '경영지원본부', '', 0, 0, 0, 0)`).run(); const ids = [];
  for (let i = 0; i < 3; i++) { const id = 'w9g' + i; ids.push(id); sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot, demo, ct, u) VALUES(?,?,?,?,'E',1,0,0,0,0)`).run(id, id, '퇴직 ' + i, '폐지예정팀'); sq.prepare(`INSERT INTO hr_emp(uid, st, u) VALUES(?, 'out', 0)`).run(id); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, st, ym) VALUES(?, ?, 'gnd', ?, ?, 'att', 'plan', ?)`).run('w9d' + i, id, s0 + i * 864e5, s0 + i * 864e5 + 8 * 3600e3, ym); }
  const [, sm] = await call(MK, 'GET', 'wk/dept?ym=' + ym), rr = (sm.rows || []).find(x => x.dept === '폐지예정팀') || {};
  const w1 = sq.prepare(`SELECT id FROM users WHERE nm='재무 직원'`).get(), ia = sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,'{}',?,'재무팀','run',1,0,?,1)`);
  for (let i = 0; i < 205; i++) ia.run('w9x' + i, 'X-' + i, 'f_lvc', '휴가 취소', '휴가 취소 ' + i, JSON.stringify({ why: 'x' }), w1.id, i + 1); ia.run('w9m', 'M-1', 'f_leave', '휴가 신청', '해당 월 휴가', JSON.stringify({ kind: '연차', from: ym + '-20', to: ym + '-21' }), w1.id, 9999);
  const [, pc] = await call(MK, 'GET', 'wk/precheck?ym=' + ym); sq.prepare(`DELETE FROM apv_docs WHERE id LIKE 'w9x%' OR id='w9m'`).run();
  ck(rr.n === 0 && rr.rn === 3 && rr.duty === 24 * 3600e3 && pc.pendN === 1 && pc.pend[0].id === 'w9m' && pc.pendXN === 205 && pc.pendX.length === 50, 'W529-04 · 05: 전원 퇴직 부서도 해당 월 기록으로 표시(재직 0 · 기록 3명) · 마감 점검은 해당 월 신청 먼저 · 기간 미지정 205건은 따로(50건 + 총건수)', [rr, pc.pendN, (pc.pend || [])[0], pc.pendXN, (pc.pendX || []).length]); }
/* W530-04: 기간 미지정 신청 5,001건 뒤의 해당 월 신청도 셈 */
{ const d00 = new Date(Date.now() + 9 * 3600e3), pmn = new Date(Date.UTC(d00.getUTCFullYear(), d00.getUTCMonth() - 4, 3)), ym = pmn.toISOString().slice(0, 7), w1 = sq.prepare(`SELECT id FROM users WHERE nm='재무 직원'`).get();
  const ia = sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,'{}',?,'재무팀','run',1,0,?,1)`); sq.exec('BEGIN'); for (let i = 0; i < 5001; i++) ia.run('wa' + i, 'A-' + i, 'f_lvc', '휴가 취소', '취소', '{"why":"x"}', w1.id, 10); ia.run('wam', 'M-9', 'f_leave', '휴가 신청', '해당 월 휴가', JSON.stringify({ kind: '연차', from: ym + '-20', to: ym + '-20' }), w1.id, 20); sq.exec('COMMIT');
  const [, pc] = await call(MK, 'GET', 'wk/precheck?ym=' + ym), [, sm] = await call(MK, 'GET', 'wk/dept?ym=' + ym), rr = (sm.rows || []).find(x => x.dept === '재무팀') || {}; sq.prepare(`DELETE FROM apv_docs WHERE id LIKE 'wa%'`).run();
  ck(pc.pendN === 1 && pc.pend[0].id === 'wam' && pc.pendXN === 5001 && rr.pend === 1 && rr.pendX === 5001, 'W530-04: 기간 미지정 5,001건 뒤의 해당 월 신청도 마감 점검 · 부서 목록에 1건', [pc.pendN, pc.pendXN, rr.pend, rr.pendX]); }
/* W531-01: 발령(A)에 연결한 품의의 대상자가 다른 직원(B)이면 409 · 발령에 문서가 연결되지 않음, 다른 양식은 400 */
{ const A = await mkUser('w31a', '발령 갑', '인사팀'), B2 = await mkUser('w31b', '발령 을', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, 'E31A', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno='E31A'`).run(A.id);
  const [, j1] = await call(MK, 'POST', 'hr/moves', { uid: A.id, kind: 'promo', d: td, chg: { ttl: '과장' }, apv: 1 }), bd = who => ({ who, kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } });
  const [b1] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '인사 발령 품의 — 발령 을 승진', body: bd('발령 을'), hrmv: j1.id }), [b2] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '인사 발령 품의 — 발령 갑 승진', body: bd('발령 갑'), hrmv: j1.id }), d0 = sq.prepare(`SELECT doc FROM hr_moves WHERE id=?`).get(j1.id).doc;
  const [b3, j3] = await call(MK, 'POST', 'apv/docs', { form: 'f_move', ttl: '인사 발령 품의 — 발령 갑 승진', body: bd('발령 갑 (E31A)'), hrmv: j1.id }), d1 = sq.prepare(`SELECT doc FROM hr_moves WHERE id=?`).get(j1.id).doc;
  ck(b1 === 409 && b2 === 409 && !d0 && b3 === 200 && d1 === j3.id && B2.id, 'W531-01: 다른 직원(을)으로 변경된 품의 · 사번이 빠진 품의는 409(발령에 연결 안 됨), 이름 · 사번이 맞으면 200', [b1, b2, d0, b3, d1]); }
/* W531(GPT W530-04 남음): 기간 미지정 200,000건 + 같은 시각의 해당 월 휴가 1건 · 날짜가 잘못된 신청은 기간 미지정 · JSON이 깨진 본문도 오류 없이 셈 */
{ const d00 = new Date(Date.now() + 9 * 3600e3), pmn = new Date(Date.UTC(d00.getUTCFullYear(), d00.getUTCMonth() - 4, 3)), ym = pmn.toISOString().slice(0, 7), w1 = sq.prepare(`SELECT id FROM users WHERE nm='재무 직원'`).get();
  const ia = sq.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,'{}',?,'재무팀','run',1,0,?,1)`); sq.exec('BEGIN'); for (let i = 0; i < 200000; i++) ia.run('wb' + String(i).padStart(6, '0'), 'B-' + i, 'f_lvc', '휴가 취소', '취소', '{"why":"x"}', w1.id, 10);
  ia.run('wbz', 'M-8', 'f_leave', '휴가 신청', '해당 월 휴가', JSON.stringify({ kind: '연차', from: ym + '-20', to: ym + '-20' }), w1.id, 10); ia.run('wby1', 'M-7', 'f_leave', '휴가 신청', '없는 날', JSON.stringify({ from: ym + '-32' }), w1.id, 10); ia.run('wby2', 'M-6', 'f_leave', '휴가 신청', '깨진 본문', '{bad', w1.id, 10); ia.run('wby3', 'M-5', 'f_ot', '연장', '해당 월 하루', JSON.stringify({ day: ym + '-05', to: '2000-01-01' }), w1.id, 10); sq.exec('COMMIT');
  const [s1, pc] = await call(MK, 'GET', 'wk/precheck?ym=' + ym), [, sm] = await call(MK, 'GET', 'wk/dept?ym=' + ym), rr = (sm.rows || []).find(x => x.dept === '재무팀') || {}, [, sd] = await call(MK, 'GET', 'wk/dept?ym=' + ym + '&dept=' + encodeURIComponent('재무팀')), me = (sd.rows || []).find(x => x.uid === w1.id) || {}; sq.prepare(`DELETE FROM apv_docs WHERE id LIKE 'wb%'`).run();
  ck(s1 === 200 && pc.pendN === 2 && pc.pend.map(x => x.id).join() === 'wby3,wbz' && pc.pendXN === 200002 && pc.pendX.length === 50 && rr.pend === 2 && rr.pendX === 200002 && me.pend === 2 && me.pendX === 200002, 'W531(W530-04): 기간 미지정 200,000건 + 같은 시각 해당 월 휴가도 마감 점검 · 부서 목록 · 직원별에 셈(없는 날 · 깨진 본문은 기간 미지정)', [s1, pc.pendN, (pc.pend || []).map(x => x.id), pc.pendXN, rr.pend, rr.pendX, me.pend, me.pendX]); }
/* 3.70.1 GPT W532-07 · 17: 퇴직자 대신 신청은 경력증명만 · 인사 상태가 퇴직일 때만 · 퇴직자 재직증명 발급 막음 · 부서 501개 413 */
{ const R2 = await mkUser('w7a', '퇴직 둘', '객실승무1팀'), D2 = await mkUser('w7b', '계정만 삭제', '객실승무1팀'); sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, leave_d, st, u) VALUES(?, 'W7A', '2019-04-01', '2026-03-31', 'out', 0)`).run(R2.id); sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, st, u) VALUES(?, 'W7B', '2019-04-01', 'on', 0)`).run(D2.id); sq.prepare(`UPDATE users SET del=1 WHERE id IN (?, ?)`).run(R2.id, D2.id);
  const [a1] = await call(MK, 'POST', 'cert', { uid: R2.id, kind: 'emp', purpose: '이직' }), [a2] = await call(MK, 'POST', 'cert', { uid: D2.id, kind: 'career', purpose: '이직' });
  const own = rid0 => sq.prepare(`INSERT INTO cert_reqs(id, uid, kind, purpose, sub, st, t) VALUES(?, ?, 'emp', '재직 확인', '', 'req', 1)`).run(rid0, R2.id); own('cew7'); const [a3] = await call(MK, 'POST', 'cert/cew7/ok', {});
  const [a4] = await call(MK, 'POST', 'hr/deptarea', { rows: [...Array(501)].map((_, i) => ({ dept: '재무팀', area: i % 2 ? 'ovs' : '' })) });
  ck(a1 === 400 && a2 === 409 && a3 === 409 && a4 === 413, 'W532-07 퇴직자 재직증명 대신 신청 400 · 계정만 삭제(인사 재직) 409 · 퇴직자 재직증명 발급 409 · W532-17 부서 501개 413', [a1, a2, a3, a4]); }
/* 3.70.0 평가사항: 인사 담당만 수정 · 연도 4자리 · 등급 S ~ D · 점수 · 본인 조회 */
{ const pe = sq.prepare(`SELECT id FROM users WHERE nm='기록 직원'`).get(), PE = { id: pe.id, ck: (await (async () => null)()) };
  const ev = [{ y: '2025', per: 'yr', kind: 'perf', g: 'A', sc: '87.5', by: '팀장', c: '목표 초과 달성' }, { y: '2026', per: 'h1', kind: 'comp', g: 'S' }];
  const [e1] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'ev', data: ev }), bad = []; for (const x of [{ y: '25' }, { y: '2025', g: 'E' }, { y: '2025', sc: 'abc' }, { y: '2025', per: 'x' }, { g: 'A' }]) bad.push((await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'ev', data: [x] }))[0]);
  const [, g1] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id);
  ck(e1 === 200 && bad.every(x => x === 400) && g1.prof.ev.length === 2 && g1.prof.ev[0].g === 'A' && g1.prof.ev[0].sc === '87.5', '3.70.0 평가사항: 저장 · 연도 · 등급 · 점수 · 기간 · 필수 400', [e1, bad, g1.prof.ev]); }
/* 3.67.0: 파트장 지정 · 부서 국내/해외 · 퇴직자 경력증명 대신 신청 */
{ const A = await mkUser('pla', '파트 갑', '객실승무1팀'), B = await mkUser('plb', '파트 을', '객실승무1팀'); sq.prepare(`UPDATE users SET part='7파트', hq='객실본부' WHERE id IN (?, ?)`).run(A.id, B.id);
  const [p1] = await call(MK, 'POST', 'hr/plead', { uid: A.id, on: 1 }), [, e1] = await call(MK, 'GET', 'hr/emp?uid=' + A.id), [, e2] = await call(MK, 'GET', 'hr/emp?uid=' + B.id), [, op] = await call(MK, 'GET', 'org/pool'), L1 = (op.pl || []).find(x => x.dept === '객실승무1팀' && x.part === '7파트');
  const [p2] = await call(MK, 'POST', 'hr/plead', { uid: B.id, on: 0 }), [, e3] = await call(MK, 'GET', 'hr/emp?uid=' + A.id), [p3] = await call(MK, 'POST', 'hr/plead', { uid: A.id, on: 0 }), [, op2] = await call(MK, 'GET', 'org/pool'), L2 = (op2.pl || []).find(x => x.dept === '객실승무1팀' && x.part === '7파트');
  const [p4] = await call(B, 'POST', 'hr/plead', { uid: B.id, on: 1 }), [p5] = await call(MK, 'POST', 'hr/plead', { uid: 'nobody', on: 1 }), pv = JSON.parse(sq.prepare(`SELECT v FROM settings WHERE k='org_plead'`).get().v)['객실승무1팀|7파트'];
  ck(p1 === 200 && e1.emp.pl === 1 && !e2.emp.pl && L1 && L1.id === A.id && p2 === 200 && e3.emp.pl === 1 && p3 === 200 && !L2 && pv === '-' && p4 === 404 && p5 === 404, '3.67.0 파트장: 지정 → 카드 · 조직도에 표시, 다른 사람 해제은 그대로, 해제하면 「-」(자동 배정 안 함), 권한 없음 · 없는 사람 404', [p1, e1.emp.pl, L1, p2, e3.emp.pl, p3, L2, pv, p4, p5]);
  const [g1, da] = await call(MK, 'GET', 'hr/deptarea'), r0 = (da.rows || []).find(x => x.dept === '재무팀');
  const [s1] = await call(MK, 'POST', 'hr/deptarea', { rows: [{ dept: '재무팀', area: 'ovs' }] }), [s2] = await call(MK, 'POST', 'hr/deptarea', { rows: [{ dept: '재무팀', area: 'xx' }] }), [s3] = await call(B, 'POST', 'hr/deptarea', { rows: [{ dept: '재무팀', area: 'dom' }] });
  const a1 = sq.prepare(`SELECT area FROM depts WHERE nm='재무팀'`).get().area; await call(MK, 'POST', 'hr/deptarea', { rows: [{ dept: '재무팀', area: '' }] }); const a2 = sq.prepare(`SELECT area FROM depts WHERE nm='재무팀'`).get().area;
  ck(g1 === 200 && da.can === 1 && r0 && s1 === 200 && a1 === 'ovs' && s2 === 400 && s3 >= 403 && a2 === '', '3.67.0 부서 국내/해외: 목록 · 해외 저장 · 잘못된 값 400 · 권한 없음 거절 · 자동으로 되돌림', [g1, da.can, s1, a1, s2, s3, a2]);
  await call(MK, 'POST', 'cert/co', { co_nm: '벨라 에어', co_ceo: '대표', co_addr: '도쿄', co_tel: '03' }); const R = await mkUser('plr', '퇴직 승무원', '객실승무1팀'); sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, leave_d, st, u) VALUES(?, 'R9', '2019-04-01', '2026-03-31', 'out', 0) ON CONFLICT(uid) DO UPDATE SET st='out', join_d='2019-04-01', leave_d='2026-03-31'`).run(R.id); sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(R.id);
  const [c0] = await call(MK, 'POST', 'cert', { uid: B.id, kind: 'career', purpose: '이직' }), [c1, cj] = await call(MK, 'POST', 'cert', { uid: R.id, kind: 'career', purpose: '이직', sub: 'A사' }), [c2] = await call(B, 'POST', 'cert', { uid: R.id, kind: 'career', purpose: '이직' });
  const [o1] = await call(MK, 'POST', `cert/${cj.id}/ok`, {}), [, d1] = await call(MK, 'GET', 'cert/' + cj.id), [pr] = await call(MK, 'POST', `cert/${cj.id}/print`, {});
  ck(c0 === 409 && c1 === 200 && c2 === 404 && o1 === 200 && d1.c.st === 'ok' && d1.can.print === 1 && d1.c.data.leave_d === '2026-03-31' && pr === 200, '3.67.0 퇴직 증명: 재직자 대신 신청 409 · 퇴직자 대신 신청 · 발급 · 담당 인쇄 · 권한 없음 404', [c0, c1, c2, o1, d1.c && d1.c.st, d1.can, pr]); }
/* 3.71.0 W533-09 · 10: 연도 · 점수는 자르기 전 원문 검사 · 숫자 점수는 글자로 저장 · 인사 담당(메이커)도 본인 평가 · 포상 수정 404 */
{ const pe = sq.prepare(`SELECT id FROM users WHERE nm='기록 직원'`).get(), bad = []; for (const x of [{ y: '20278', g: 'A' }, { y: '2026오류', g: 'A' }, { y: '2026', sc: '1000' }]) bad.push((await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'ev', data: [x] }))[0]);
  const [, g0] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id), m0 = (g0.meta.ev || {}).t || 0, [n1] = await call(MK, 'POST', 'hr/prof', { uid: pe.id, sec: 'ev', t0: m0, data: [{ y: '2026', per: 'yr', sc: 95.5 }, { y: '2025', per: 'yr', sc: 0 }] }), [, g1] = await call(MK, 'GET', 'hr/prof?uid=' + pe.id);
  const [o1] = await call(MK, 'POST', 'hr/prof', { uid: MK.id, sec: 'ev', data: [{ y: '2026', g: 'S' }] }), [o2] = await call(MK, 'POST', 'hr/prof', { uid: MK.id, sec: 'rew', data: [{ kind: '셀프 포상' }] }), [o3] = await call(MK, 'POST', 'hr/prof', { uid: MK.id, sec: 'addr', data: { addr: '도쿄' } });
  ck(bad.every(x => x === 400) && n1 === 200 && g1.prof.ev.map(x => x.sc).join() === '95.5,0' && o1 === 404 && o2 === 404 && o3 === 200, 'W533-09 · 10: 20278 · 2026오류 · 1000 400, 숫자 점수 95.5 · 0 저장, 인사 담당도 본인 평가 · 포상 404(주소는 200)', [bad, n1, g1.prof.ev, o1, o2, o3]); }
/* 3.71.1 W533-20: 이름 · 사번이 일부만 같은 다른 직원(가상별 1234 · 가상별빛 12345)으로 쓴 품의는 409 */
{ const A = await mkUser('w33a', '가상별', '인사팀'), B = await mkUser('w33b', '가상별빛', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, '1234', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno='1234'`).run(A.id); sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, '12345', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno='12345'`).run(B.id);
  const [, j1] = await call(MK, 'POST', 'hr/moves', { uid: A.id, kind: 'promo', d: td, chg: { ttl: '과장' }, apv: 1 }), bd = who => ({ form: 'f_move', ttl: '인사 발령 품의', body: { who, kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } }, hrmv: j1.id });
  const [c1] = await call(MK, 'POST', 'apv/docs', bd('가상별빛 (12345)')), [c2] = await call(MK, 'POST', 'apv/docs', bd('가상별 (12345)')), [c3] = await call(MK, 'POST', 'apv/docs', bd('가상별 (1234)'));
  ck(c1 === 409 && c2 === 409 && c3 === 200, 'W533-20 이름 · 사번 부분 일치(가상별빛 12345 · 가상별 12345) 409, 정확히 같으면 200', [c1, c2, c3]); }
/* 3.71.2 W534-05: 가상별(A9876) 발령에 가상별A(9876)로 쓴 품의 409 — 이름과 사번을 나눠 대조 */
{ const A = await mkUser('w34a', '가상별', '인사팀'), B = await mkUser('w34b', '가상별A', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, 'A9876', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno='A9876'`).run(A.id); sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, '9876', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno='9876'`).run(B.id);
  const [, j1] = await call(MK, 'POST', 'hr/moves', { uid: A.id, kind: 'promo', d: td, chg: { ttl: '과장' }, apv: 1 }), bd = who => ({ form: 'f_move', ttl: '인사 발령 품의', body: { who, kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } }, hrmv: j1.id });
  const [c1] = await call(MK, 'POST', 'apv/docs', bd('가상별A (9876)')), [c2] = await call(MK, 'POST', 'apv/docs', bd('가상별A9876')), [c3] = await call(MK, 'POST', 'apv/docs', bd('가상별 (A9876)'));
  ck(c1 === 409 && c2 === 409 && c3 === 200, 'W534-05 이름 · 사번을 붙이면 같아지는 다른 직원(가상별A 9876) 409, 「가상별 (A9876)」 200', [c1, c2, c3]); }
/* 3.71.3 W535-07: 사번 없는 직원 「가상직원(가칭)」은 이름 그대로 200, 빈 괄호 · 다른 괄호는 409 */
{ const A = await mkUser('w35a', '가상직원(가칭)', '인사팀'), td = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); sq.prepare(`INSERT INTO hr_emp(uid, eno, st, u) VALUES(?, '', 'on', 0) ON CONFLICT(uid) DO UPDATE SET eno=''`).run(A.id);
  const [, j1] = await call(MK, 'POST', 'hr/moves', { uid: A.id, kind: 'promo', d: td, chg: { ttl: '과장' }, apv: 1 }), bd = who => ({ form: 'f_move', ttl: '인사 발령 품의', body: { who, kind: '승진', day: td, body: { b: [{ t: 'p', x: ['사유'] }] } }, hrmv: j1.id });
  const [c1] = await call(MK, 'POST', 'apv/docs', bd('가상직원(가칭) ()')), [c2] = await call(MK, 'POST', 'apv/docs', bd('가상직원(가칭) (123)')), [c3] = await call(MK, 'POST', 'apv/docs', bd('가상직원 (가칭)'));
  ck(c1 === 409 && c2 === 409 && c3 === 200, 'W535-07 사번 없는 직원은 입력 전체를 이름과 비교(가상직원(가칭) 200 · 빈 괄호 · 임의 사번 409)', [c1, c2, c3]); }
/* 3.72.0 입퇴사 추이 · 인사 기록 전체 다운로드 */
{ const tz9 = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ym1 = tz9(0).slice(0, 7), xa = await mkUser('xp1', '추이 입사', '인사팀'), xb = await mkUser('xp2', '추이 퇴직', '인사팀'), xn = await mkUser('xp3', '권한 없음', '영업기획팀');
  sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, st, u) VALUES(?, 'X001', ?, 'on', 1) ON CONFLICT(uid) DO UPDATE SET join_d=excluded.join_d, eno='X001', st='on'`).run(xa.id, tz9(-40)); sq.prepare(`INSERT INTO hr_emp(uid, eno, join_d, leave_d, st, u) VALUES(?, 'X002', '2019-03-01', ?, 'out', 1) ON CONFLICT(uid) DO UPDATE SET join_d='2019-03-01', leave_d=excluded.leave_d, st='out', eno='X002'`).run(xb.id, tz9(-5));
  sq.prepare(`INSERT INTO hr_prof(uid, sec, data, t, by_uid) VALUES(?, 'lic', ?, 1, ?) ON CONFLICT(uid, sec) DO UPDATE SET data=excluded.data`).run(xa.id, JSON.stringify([{ nm: '항공무선통신사', no: '=1+1', d1: '2024-01-02' }]), MK.id);
  const [t0, tr] = await call(MK, 'GET', 'hr/trend'), [t1, td] = await call(MK, 'GET', 'hr/trend?dept=' + encodeURIComponent('인사팀')), [t2] = await call(xn, 'GET', 'hr/trend');
  const L = tr.months || [], D = td.months || [], last = L[L.length - 1] || {}, exp = sq.prepare(`SELECT COUNT(*) AS n FROM users u JOIN hr_emp e ON e.uid=u.id WHERE (u.del=0 OR e.st='out') AND (u.bot=0 OR u.demo IN (1,2)) AND e.join_d<>'' AND substr(e.join_d,1,7)<=? AND NOT (e.st='out' AND e.leave_d<>'' AND substr(e.leave_d,1,7)<=?)`).get(ym1, ym1).n;
  const dj = D.reduce((a, v) => a + v.j, 0), dl = D.reduce((a, v) => a + v.o, 0), chain = D.every((v, i) => !i || v.n === D[i - 1].n + v.j - v.o);
  ck(t0 === 200 && L.length === 24 && last.ym === ym1 && last.n === exp && t1 === 200 && dj >= 1 && dl >= 1 && chain && t2 === 404, '입퇴사 추이: 24개월 · 마지막 달 재직 = 실제 재직 수 · 부서만 · 달마다 이어짐(전달 + 입사 − 퇴직) · 인사 권한 없으면 404', [t0, L.length, last, exp, dj, dl, chain, t2]);
  const [e0, ex] = await call(MK, 'GET', 'hr/export?dept=' + encodeURIComponent('인사팀')), [e1, ex1] = await call(MK, 'GET', 'hr/export?out=1&dept=' + encodeURIComponent('인사팀')), [e2] = await call(xn, 'GET', 'hr/export'), ra = (ex.rows || []).find(x => x.uid === xa.id), hasB = (ex.rows || []).some(x => x.uid === xb.id), rb = (ex1.rows || []).find(x => x.uid === xb.id);
  const au = sq.prepare(`SELECT COUNT(*) AS n FROM audit WHERE act='hr_export'`).get().n, allD = (ex.rows || []).every(x => x.dept === '인사팀');
  ck(e0 === 200 && ra && ra.eno === 'X001' && ra.prof.lic[0].no === '=1+1' && !hasB && e1 === 200 && rb && rb.st === 'out' && rb.leave_d && allD && e2 === 404 && au >= 2, '인사 기록 다운로드: 선택한 부서만 · 인사기록카드 구분 포함 · 퇴직자는 「퇴직자 포함」 때만 · 권한 없으면 404 · 감사 기록', [e0, ra, hasB, e1, rb, allD, e2, au]);
  let n = 0, aft = '', loops = 0; for (let i = 0; i < 230; i++) { const u0 = 'zx' + String(i).padStart(4, '0'); sq.prepare(`INSERT INTO users(id, lid, nm, dept, role, del, bot) VALUES(?,?,?,'인사팀','E',0,0)`).run('u_' + u0, u0, '대량 ' + i); sq.prepare(`INSERT INTO hr_emp(uid, join_d, st, u) VALUES(?, '2022-01-01', 'on', 1)`).run('u_' + u0); }
  do { const [s3, r3] = await call(MK, 'GET', 'hr/export?dept=' + encodeURIComponent('인사팀') + '&aft=' + encodeURIComponent(aft)); if (s3 !== 200) break; n += r3.rows.length; aft = r3.aft; loops++; } while (aft && loops < 10);
  const tot = sq.prepare(`SELECT COUNT(*) AS n FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.dept='인사팀' AND (u.bot=0 OR u.demo IN (1,2)) AND u.del=0 AND COALESCE(e.st, 'on')<>'out'`).get().n;
  ck(loops >= 2 && n === tot, '인사 기록 다운로드: 200명씩 이어 받기(aft)로 빠짐없이', [loops, n, tot]); }
/* 3.83.0 D4: hr/hc 인원 요약 — 인원 현황(hr/stats)과 합계가 같음 · 인사 조회 권한 없으면 404 */
{ const [h1, hj] = await call(MK, 'GET', 'hr/hc'), [, sj] = await call(MK, 'GET', 'hr/stats?n=5000'), [h2] = await call(await mkUser('hcx', '영업 직원 셋', '영업기획팀'), 'GET', 'hr/hc'), sum = (R, k) => (R || []).reduce((a, r) => a + (r[k] || 0), 0);
  const ks = ['on', 'leave', 'pre', 'reg', 'con', 'fc', 'cc', 'pool', 'jy', 'oy'], same = ks.every(k => sum(hj.rows, k) === sum(sj.rows, k)), hqs = new Set((sj.rows || []).map(r => r.hq || r.dept));
  ck(h1 === 200 && same && hj.rows.length === hqs.size && hj.rows.every(r => r.ex >= 0) && h2 === 404, 'D4 hr/hc 본부별 인원 요약 = 인원 현황 합계와 같음 · 인사 조회 권한 없으면 404', [h1, ks.map(k => [k, sum(hj.rows, k), sum(sj.rows, k)]), hj.rows.length, hqs.size, h2]); }
{
  const runMoves=()=>sq.prepare("SELECT id FROM apv_docs WHERE form='f_move' AND st='run'").all();
  const before=runMoves();
  sq.exec("UPDATE meta SET v=CASE WHEN k IN (SELECT 'botact:'||id||':'||cur FROM apv_docs WHERE form='f_move' AND st='run') THEN 0 ELSE 9999999999999 END WHERE k GLOB 'botact:*'");
  const batch=GDB.batch;let cut=0;
  GDB.batch=function(list){
    if(list.some(x=>x.sql.includes('INSERT INTO msgs'))){
      cut++;list=[...list,GDB.prepare('INSERT INTO cr_guard(k) VALUES(NULL)')];
    }
    return batch.call(this,list);
  };
  const snap=()=>JSON.stringify(sq.prepare("SELECT id,cur,st FROM apv_docs WHERE form='f_move' ORDER BY id").all());
  const was=snap();await call(MK,'POST','apv/auto',{});GDB.batch=batch;
  ck(cut===1&&was===snap(),'시연 승인 거래 중단 시 단계 유지');
  for(let i=0;i<24&&runMoves().length;i++){
    sq.exec("UPDATE meta SET v=0 WHERE k GLOB 'botact:*'");
    const [rc,r]=await call(MK,'POST','apv/auto',{});
    if(rc!==200||!r.more)break;
  }
  ck(before.length===5&&before.every(x=>sq.prepare("SELECT st FROM apv_docs WHERE id=?").get(x.id).st==='done'),
    '시연 발령 품의 5건 별도 요청으로 모두 승인 완료');
}
console.log(`\n== gapi_hr2: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
