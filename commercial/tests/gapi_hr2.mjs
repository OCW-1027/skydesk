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
[st, j] = await call(MK, 'POST', 'admin/seed', {}); ck(st === 200, '시연 자료 넣기', [st, j]);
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
console.log(`\n== gapi_hr2: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); if (BAD.length) process.exit(1);
