// 판 11: 승무원 배정(근무 묶음 · 배정 · 동시 배정 · 규정 점검 · 공지 · 수령 확인 · 교대) — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_crew.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_crew_' + process.pid + '.mjs', SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let AFTER = null;   // { re, fn }: re에 맞는 읽기가 끝난 바로 뒤에 한 번 끼어듦 — 「읽고 → (다른 요청이 끝남) → 쓰기」 순서를 만듦
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { const o = { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; if (AFTER && AFTER.re.test(this.sql)) { const h = AFTER; AFTER = null; await h.fn(); } return o; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
const env = { GDB }, O = 'https://g.test';
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); if (c) OKN++; else BAD.push(m); };
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const MK = S(); let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + lid + '-9' }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = sq.prepare(`SELECT id FROM users WHERE lid=?`).get(lid).id; U.lid = lid; U.nm = nm; return U; }
/* 사람: 스케줄 담당 CS(crew 3 전사) · 스케줄 책임자 CM(crew 4 전사) · 객실팀만 맡는 CB(crew 3 부서) · 기장 2 · 부기장 2 · 사무장 1 · 객실 3 · 일반 직원 1 */
const CS = await mkUser('cs', '스케줄 담당', '운항관리팀'), CM = await mkUser('cm', '스케줄 책임자', '운항관리팀'), CB = await mkUser('cb', '객실 스케줄 담당', '객실팀');
const K1 = await mkUser('k1', '기장 하나', '운항팀'), K2 = await mkUser('k2', '기장 둘', '운항팀'), F1 = await mkUser('f1', '부기장 하나', '운항팀'), F2 = await mkUser('f2', '부기장 둘', '운항팀');
const PU = await mkUser('pu', '사무장', '객실팀'), C1 = await mkUser('c1', '객실 하나', '객실팀'), C2 = await mkUser('c2', '객실 둘', '객실팀'), C3 = await mkUser('c3', '객실 셋', '객실팀'), E1 = await mkUser('e1', '일반 직원', '영업기획팀');
for (const nm of ['운항관리팀', '운항팀', '객실팀', '영업기획팀', '경영지원팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '운항본부', Date.now());
for (const [U, job] of [[K1, 'fc'], [K2, 'fc'], [F1, 'fc'], [F2, 'fc'], [PU, 'cc'], [C1, 'cc'], [C2, 'cc'], [C3, 'cc'], [CB, 'cc']]) sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,?,'ICN','on',?)`).run(U.id, job, Date.now());
for (const [sys, lvl, U, scope] of [['crew', 3, CS, 'all'], ['crew', 4, CM, 'all'], ['crew', 3, CB, 'dept']]) { [st] = await call(MK, 'POST', 'acl', { sys, lvl, wk: 'u', who: U.id, scope }); if (st !== 200) throw new Error('acl'); }
const H = 3600e3, D = 864e5, TZ = 9 * H, D0 = Math.floor((Date.now() + TZ) / D) * D - TZ + 3 * D, at = (d, h, mi) => D0 + d * D + h * H + (mi || 0) * 60e3;   // d일 뒤 h시(회사 시각) — 모두 앞날
const row = id => sq.prepare(`SELECT * FROM wk_duties WHERE id=?`).get(id), n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, aud = a => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, a), notes = U => sq.prepare(`SELECT card FROM msgs WHERE ch=? AND card LIKE '%"k":"crew"%' ORDER BY ev`).all('a:' + U.id).map(r => JSON.parse(r.card));
const flt = (code, d, h0, h1, extra) => Object.assign({ code, kind: 'flt', s: at(d, h0), e: at(d, h1), acType: 'A333', base: 'ICN', need: { CAP: 1, FO: 1, PUR: 1, CC: 2 }, legs: [{ fl: 'VL' + code.slice(-3), dep: at(d, h0 + 1), arr: at(d, h0 + 1) + (h1 - h0 - 2) * H / 2, from: 'ICN', to: 'NRT' }, { fl: 'VL' + code.slice(-3) + 'R', dep: at(d, h0 + 1) + (h1 - h0 - 2) * H / 2 + 30 * 60e3, arr: at(d, h1) - 30 * 60e3, from: 'NRT', to: 'ICN' }] }, extra || {});
const mkPair = async (x, U) => { const [s, r] = await call(U || CS, 'POST', 'crew/pairs', { rows: [x] }); if (s !== 200) throw new Error('pair ' + JSON.stringify(r)); return r.ids[0]; }, pair = id => sq.prepare(`SELECT * FROM cr_pairs WHERE id=?`).get(id);
const asg = (U, pairId, X, pos, extra) => call(U, 'POST', 'crew/assign', Object.assign({ pair: pairId, uid: X.id, pos }, extra || {}));

/* 0. 넣은 규정 파일이 원본과 같음 · 표 판 */
{ const m = /\/\* >>> 넣은 파일: src\/crew_rules\.js[^\n]*\*\/\n([\s\S]*?)\n\/\* <<< 넣은 파일 끝 \*\//.exec(SRC), org = fs.readFileSync(path.join(ROOT, 'src', 'crew_rules.js'), 'utf8').replace(/\n+$/, '');
  [st, j] = await call(MK, 'GET', 'cfg'); ck(!!m && m[1] === org && j.ver >= 11 && typeof T.CREWR.canAssign === 'function', '서버에 넣은 규정 계산이 원본(src/crew_rules.js)과 글자까지 같음 · 표 판 11', [!!m, j.ver]); }

/* 1. 설정 */
[st, j] = await call(K1, 'GET', 'crew/cfg'); const [s1] = await call(CS, 'POST', 'crew/cfg', { rules: {} }), [s2] = await call(CM, 'POST', 'crew/cfg', { rules: { fc: { rest: 5 } } }), [s3] = await call(CM, 'POST', 'crew/cfg', { rules: { zz: 1 } }), [s4] = await call(CM, 'POST', 'crew/cfg', { tz: { ICN: 99 } }), [s5] = await call(CM, 'POST', 'crew/cfg', { fill: { CAP: ['CC'] } });
ck(st === 200 && j.fill.CC.includes('PUR') && j.can.set === 0 && s1 === 404 && s2 === 400 && s3 === 400 && s4 === 400 && s5 === 400, '설정: 누구나 읽기 · 바꾸기는 crew 4(전사)만 · 틀린 규정 값 / 시차 / 자리 등급은 400', [st, s1, s2, s3, s4, s5]);
[st] = await call(CM, 'POST', 'crew/cfg', { rules: { cc: { month: 90 } }, tz: { ICN: 9, NRT: 9, LAX: -8 }, fill: { FO: ['FO', 'CAP'] } }); [, j] = await call(CS, 'GET', 'crew/cfg');
ck(st === 200 && j.set.rules.cc.month === 90 && j.set.tz.LAX === -8 && j.fill.FO.includes('CAP') && j.fill.CAP.length === 1 && aud('cr_cfg') === 1, '회사 규정 값 저장(법정 기본값을 덮는 부분만) · 감사 기록');

/* 2. 승무원 명부 */
const ppl = rows => call(CS, 'POST', 'crew/people', { rows });
[st, j] = await ppl([{ uid: K1.id, rank: 'CAP', types: ['a333'] }, { uid: K2.id, rank: 'CAP', types: ['A333', 'B738'] }, { uid: F1.id, rank: 'FO', types: ['A333'] }, { uid: F2.id, rank: 'FO', types: ['B738'] }, { uid: PU.id, rank: 'PUR', types: [] }, { uid: C1.id, rank: 'CC', types: [] }, { uid: C2.id, rank: 'CC', types: [] }, { uid: C3.id, rank: 'CC', types: ['B738'] }]);
const [s6, j6] = await ppl([{ uid: K1.id, rank: 'CC', types: [] }]), [s7] = await ppl([{ uid: E1.id, rank: 'CAP', types: [] }]), [s8] = await call(K1, 'POST', 'crew/people', { rows: [{ uid: K1.id, rank: 'CAP', types: [] }] }), [s9] = await ppl([{ uid: K1.id, rank: 'CAP', types: ['a b'] }]);
ck(st === 200 && j.n === 8 && s6 === 400 && j6.bad[0][0] === 0 && s7 === 400 && s8 === 400 && s9 === 400 && sq.prepare(`SELECT types FROM cr_crew WHERE uid=?`).get(K1.id).types === '["A333"]', '명부: 등급 · 기종 저장 / 직군과 다른 등급 · 승무원이 아닌 직원 · 권한 없는 직원 · 틀린 기종은 400', [st, s6, s7, s8, s9]);
[, j] = await call(CS, 'GET', 'crew/people'); const [, jk] = await call(K1, 'GET', 'crew/people'), [, jb] = await call(CB, 'GET', 'crew/people'), [, je] = await call(E1, 'GET', 'crew/people');
ck(j.rows.length === 9 && jk.rows.length === 1 && jk.rows[0].rank === 'CAP' && jb.rows.length === 5 && jb.rows.every(x => x.dept === '객실팀') && je.rows.length === 0, '명부 읽기: 담당 전부 · 본인은 자기 것 · 부서 담당은 자기 부서 · 승무원이 아니면 없음', [j.rows.length, jk.rows.length, jb.rows.length, je.rows.length]);

/* 3. 근무 묶음 */
const P1 = await mkPair(flt('P-101', 0, 6, 12)); let p1 = pair(P1);
ck(p1.comp === 'C1F1' && p1.ft === 4 * H && p1.rev === 1 && JSON.parse(p1.need).CC === 2 && p1.st === 'open', '묶음 만들기: 편성(C1F1)은 자리 수에서, 승무시간은 구간에서 서버가 계산', [p1.comp, p1.ft / H]);
{ const L13 = Array.from({ length: 13 }, (_, i) => ({ fl: 'X' + i, dep: at(0, 6.5 + i * 0.5), arr: at(0, 6.75 + i * 0.5), from: 'ICN', to: 'GMP' })); const [s13, r13] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(flt('P-L13', 0, 6, 14), { legs: L13 })] }); ck(s13 === 400 && /12개/.test(JSON.stringify(r13)), 'W472-02 구간 13개는 거절(몰래 12개만 저장하지 않음)', [s13, r13]); }
{ const bad = []; for (const x of [{ code: 'x' }, { need: {} }, { need: { CAP: 30 } }, { need: { ZZ: 1 } }, { legs: [] }, { kind: 'lv' }, { e: at(0, 5) }, { base: '12' }]) { const [s] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(flt('P-BAD', 0, 6, 12), x)] }); if (s !== 400) bad.push([s, x]); }
  const [sa] = await call(K1, 'POST', 'crew/pairs', { rows: [flt('P-NO', 0, 6, 12)] }), [sb] = await call(CS, 'POST', 'crew/pairs', { rows: [flt('P-OK', 0, 6, 12), Object.assign(flt('P-BAD', 0, 6, 12), { code: '' })] });
  ck(bad.length === 0 && sa === 404 && sb === 400 && n1(`SELECT COUNT(*) n FROM cr_pairs`) === 1, '틀린 묶음 8가지는 400 · 권한 없으면 404 · 하나라도 틀리면 아무것도 저장하지 않음', [bad, sa, sb]); }

/* 4. 배정: 자리 · 자격 */
[st, j] = await asg(CS, P1, K1, 'CAP'); const a1 = j.id;
ck(st === 200 && row(a1).st === 'plan' && row(a1).pos === 'CAP' && row(a1).ref === P1 && row(a1).src === 'crew' && row(a1).ft === p1.ft && row(a1).comp === 'C1F1' && row(a1).note === 'P-101' && aud('cr_assign') === 1, '배정: 근무 기록 한 줄(짜는 중 · 자리 · 묶음 연결 · 승무시간)', [st, j]);
{ const r = []; for (const [X, pos, extra] of [[F1, 'CAP'], [C1, 'CAP'], [K1, 'PUR'], [F2, 'FO'], [E1, 'CAP'], [K1, 'CAP'], [K2, 'CAP'], [K1, 'ZZ']]) r.push((await asg(CS, P1, X, pos, extra))[0]);
  ck(JSON.stringify(r) === '[409,409,409,409,404,409,409,400]', '안 되는 배정: 부기장을 기장 자리 · 객실을 조종석 · 조종사를 객실 · 기종 자격 없음(409) · 승무원 아님(404) · 같은 직원 두 번 · 찬 자리(409) · 없는 자리(400)', r); }
[st, j] = await asg(CS, P1, K2, 'FO'); const [s10] = await asg(CS, P1, PU, 'PUR'), [s11, j11] = await asg(CS, P1, PU, 'CC'), [s12] = await asg(CS, P1, C1, 'CC'), [s13] = await asg(CS, P1, C3, 'CC'), [s14] = await asg(CS, P1, C2, 'CC');
ck(st === 200 && s10 === 200 && s11 === 409 && s12 === 200 && s13 === 409 && s14 === 200, '회사 설정대로 기장이 부기장 자리에 · 객실은 기종 목록이 있으면 그 기종만 · 사무장 한 사람은 한 줄', [st, s10, s11, s12, s13, s14]);
sq.prepare(`UPDATE hr_emp SET st='leave' WHERE uid=?`).run(F1.id); const P1b = await mkPair(flt('P-102', 1, 6, 12)); [st, j] = await asg(CS, P1b, F1, 'FO'); sq.prepare(`UPDATE hr_emp SET st='on' WHERE uid=?`).run(F1.id);
ck(st === 409 && /휴직/.test(j.err), '휴직 중인 직원은 배정할 수 없음', [st, j]);

/* 5. 겹침 · 규정 */
const P2 = await mkPair(flt('P-201', 0, 10, 15)), P3 = await mkPair(flt('P-202', 0, 15, 20)), P4 = await mkPair(flt('P-203', 1, 8, 13));
[st, j] = await asg(CS, P2, K1, 'CAP'); ck(st === 409 && j.overlap && j.overlap[0].id === a1, '시간이 겹치는 근무는 409 + 겹치는 줄', [st, j]);
[st, j] = await asg(CS, P3, K1, 'CAP'); const fr = j.findings || [];
ck(st === 409 && fr.some(f => f.code === 'FC_REST' && f.sev === 'v') && !row(j.id || ''), '휴식 부족(3시간 후 다음 비행)은 409 + 위반 사유', [st, j]);
const [s15, j15] = await asg(CS, P3, K1, 'CAP', { force: 1, why: '대체 인원 없음' }), [s16] = await asg(CM, P3, K1, 'CAP', { force: 1, why: '' }), [s17, j17] = await asg(CM, P3, K1, 'CAP', { force: 1, why: '대체 인원 없음 · 운항본부장 승인' });
ck(s15 === 403 && j15.findings.length > 0 && s16 === 403 && s17 === 200 && j17.forced === 1 && /운항본부장/.test(row(j17.id).ovr) && /규정 예외.*FC_REST/.test(sq.prepare(`SELECT tgt FROM audit WHERE act='cr_assign' ORDER BY t DESC, rowid DESC LIMIT 1`).get().tgt), '규정 넘기기: crew 3은 403 · 사유 없으면 403 · crew 4 + 사유면 배정되고 사유 · 위반 코드가 기록에 남음', [s15, s16, s17]);
const a3 = j17.id; [st, j] = await asg(CS, P4, K1, 'CAP'); ck(st === 200, '다음 날 충분히 쉰 뒤의 근무는 배정됨', [st, j]); const a4 = j.id;
sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, by_uid, t, u) VALUES('lv1', ?, 'lv', ?, ?, 1, 'apv', 'doc1', 'done', '2099-01', 'sys', 1, 1)`).run(C2.id, at(1, 0), at(2, 0));
[st, j] = await asg(CS, P4, C2, 'CC'); ck(st === 409 && j.overlap[0].kind === 'lv', '휴가 날에는 배정할 수 없음(겹침)', [st, j]);
sq.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES(?, 'closed', 'x', 1)`).run(pair(P4).ym); [st, j] = await asg(CS, P4, F1, 'FO'); sq.prepare(`DELETE FROM wk_close`).run();
ck(st === 409 && /마감/.test(j.err), '마감된 달에는 배정할 수 없음', [st, j]);

/* 6. 동시 배정 — 읽은 후 쓰기 전에 다른 요청이 끝난 경우 */
const RD = /SELECT \* FROM wk_duties WHERE uid=\? AND st<>'cancel' AND e>\? AND s<\? ORDER BY s/;
{ const Pa = await mkPair(flt('R-301', 3, 6, 11)), Pb = await mkPair(flt('R-302', 3, 13, 18)); let inner = null;   // 같은 직원에게 두 직원이 따로 보면 괜찮은 두 근무(합치면 휴식 부족)
  AFTER = { re: RD, fn: async () => { inner = await asg(CM, Pb, F1, 'FO'); } }; const [sa, ja] = await asg(CS, Pa, F1, 'FO');
  ck(inner[0] === 200 && sa === 409 && /다른 사용자가 변경했/.test(ja.err) && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid=? AND st<>'cancel'`, F1.id) === 1, '같은 직원 동시 배정: 먼저 끝난 쪽만 들어가고 늦은 쪽은 409(지문이 달라짐) — 휴식 부족 조합이 생기지 않음', [inner, sa, ja]);
  [st, j] = await asg(CS, Pa, F1, 'FO'); ck(st === 409 && j.findings.some(f => f.code === 'FC_REST'), '다시 불러와 배정하면 규정 점검에 걸림', [st, j]);
  const Pc = await mkPair(flt('R-303', 4, 6, 11, { need: { CAP: 1 } })); AFTER = { re: RD, fn: async () => { inner = await asg(CM, Pc, K2, 'CAP'); } }; const [sb, jb2] = await asg(CS, Pc, K1, 'CAP');
  ck(inner[0] === 200 && sb === 409 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=? AND st<>'cancel'`, Pc) === 1, '같은 자리 동시 배정: 한 명만 들어감(자리 수를 쓰는 순간 다시 봄)', [inner, sb, jb2]);
  const Pd = await mkPair(flt('R-304', 5, 6, 11)); AFTER = { re: RD, fn: async () => { inner = await call(CM, 'POST', 'crew/pairs/' + Pd, Object.assign(flt('R-304', 5, 7, 12), { rev: 1 })); } }; const [sc] = await asg(CS, Pd, K1, 'CAP');
  ck(inner[0] === 200 && sc === 409 && pair(Pd).rev === 2 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=?`, Pd) === 0, '배정하는 사이 묶음 시각이 변경되면 409(옛 시각으로 점검한 배정이 들어가지 않음)', [inner, sc]);
  const Pe = await mkPair(flt('R-305', 6, 6, 11)); AFTER = { re: RD, fn: async () => { sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, by_uid, t, u) VALUES('lv2', ?, 'lv', ?, ?, 1, 'apv', 'doc2', 'done', '2099-01', 'sys', 1, 1)`).run(K1.id, at(6, 0), at(7, 0)); } }; const [sd] = await asg(CS, Pe, K1, 'CAP');
  ck(sd === 409 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=?`, Pe) === 0, '배정하는 사이 휴가 결재가 끝나 휴가 줄이 생기면 409', [sd]); sq.prepare(`DELETE FROM wk_duties WHERE id='lv2'`).run();
  ck(n1(`SELECT COUNT(*) n FROM cr_guard`) === 0, '확인용 표에는 아무것도 남지 않음'); }

/* 7. 공지 전에는 본인에게 보이지 않음 → 공지 → 수령 확인 */
const rng = `from=${at(-1, 0)}&to=${at(20, 0)}`; [, j] = await call(K1, 'GET', 'wk/duties?' + rng); const [, jp1] = await call(K1, 'GET', 'crew/pairs?' + rng), [, jp2] = await call(CS, 'GET', 'crew/pairs?' + rng), [, jw] = await call(CS, 'GET', 'wk/duties?' + rng + '&uid=' + K1.id);
ck(j.rows.length === 0 && jp1.rows.length === 0 && jp2.rows.find(x => x.id === P1).crew.length === 5 && jw.rows.length === 3 && jw.rows[0].pos === 'CAP', '짜는 중: 본인에게는 근무 · 묶음이 보이지 않고 담당에게는 보임', [j.rows.length, jp1.rows.length, jw.rows.length]);
const [sp0] = await call(K1, 'POST', 'crew/publish', { from: at(-1, 0), to: at(20, 0) }), [sp1, jq1] = await call(CB, 'POST', 'crew/publish', { from: at(-1, 0), to: at(20, 0) });
ck(sp0 === 404 && sp1 === 200 && jq1.people === 3 && jq1.skipped > 0 && row(a1).st === 'plan' && n1(`SELECT COUNT(*) n FROM wk_duties WHERE st='pub'`) === 3 && notes(PU).length === 1 && notes(K1).length === 0, '공지: 권한 범위의 직원만(부서 담당 → 객실팀 3명) · 권한 없는 직원의 요청은 거절', [sp0, jq1]);
[st, j] = await call(CS, 'POST', 'crew/publish', { from: at(-1, 0), to: at(20, 0) }); const [, jq2] = await call(CS, 'POST', 'crew/publish', { from: at(-1, 0), to: at(20, 0) }), [sq3] = await call(CS, 'POST', 'crew/publish', { from: at(0, 0), to: at(90, 0) });
ck(st === 200 && j.n === 6 && j.people === 3 && jq2.n === 0 && sq3 === 400 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND st='plan'`) === 0 && notes(K1).length === 1 && /스케줄 확정/.test(notes(K1)[0].ttl) && /3건/.test(notes(K1)[0].ln[0]), '전사 공지: 남은 직원 전부 · 직원마다 알림 한 장(건수) · 다시 눌러도 그대로 · 62일 넘는 기간은 400', [j, jq2, sq3]);
[, j] = await call(K1, 'GET', 'wk/duties?' + rng); const [, jp3] = await call(K1, 'GET', 'crew/pairs?' + rng), [, jp4] = await call(E1, 'GET', 'crew/pairs?' + rng);
ck(j.rows.length === 3 && j.rows.every(x => x.st === 'pub' && x.ack === 0) && jp3.rows.length === 3 && jp3.rows.find(x => x.id === P1).crew.length === 5 && jp3.rows.find(x => x.id === P1).crew.every(x => x.ovr === '') && jp4.rows.length === 0, '공지 뒤: 본인이 내 근무와 같이 타는 직원을 봄(사유 글은 담당만) · 남은 보지 못함', [j.rows.length, jp3.rows.length]);
[st, j] = await call(K1, 'POST', 'crew/ack', { ids: [a1, a3, row(a4).id, 'nope'] }); const [, ja2] = await call(K2, 'POST', 'crew/ack', { ids: [a1] }), [, ja3] = await call(K1, 'POST', 'crew/ack', { ids: [a1] });
ck(st === 200 && j.n === 3 && ja2.n === 0 && ja3.n === 0 && row(a1).ack_t > 0, '수령 확인: 본인 근무만 · 한 번만', [j, ja2, ja3]);

/* 8. 풀기 */
const u1 = row(a4).u; [st] = await call(CB, 'POST', 'crew/unassign', { id: a4 }); const [s20] = await call(CS, 'POST', 'crew/unassign', { id: a4 });
ck(st === 404 && s20 === 200 && row(a4).st === 'cancel' && row(a4).ack_t === 0 && row(a4).u >= u1 && notes(K1).length === 2 && /근무 취소/.test(notes(K1)[1].ttl), '공지된 근무 풀기: 취소로 남고 본인에게 알림 · 수령 확인 다시 · 권한 밖은 404', [st, s20]);
[st, j] = await asg(CS, P4, K1, 'CAP'); const a4b = j.id; const [s21] = await call(CS, 'POST', 'crew/unassign', { id: a4b }), [s22] = await call(CS, 'POST', 'crew/unassign', { id: a4 });
ck(st === 200 && s21 === 200 && !row(a4b) && s22 === 409, '취소한 후 같은 직원을 다시 배정할 수 있음 · 짜는 중인 줄은 풀면 지워짐 · 이미 취소된 줄은 409', [st, s21, s22]);
[, j] = await call(K1, 'GET', 'crew/pairs?' + rng); ck(j.rows.find(x => x.id === P4) && j.rows.find(x => x.id === P4).crew.length === 1 && j.rows.find(x => x.id === P4).crew[0].st === 'cancel', '본인은 취소된 내 근무를 계속 봄(확인용)');

/* 9. 근무 기록 쪽으로는 배정된 줄을 수정하거나 삭제할 수 없음 */
[st, j] = await call(CS, 'POST', 'wk/duties', { src: 'crew', rows: [{ id: a1, uid: K1.id, kind: 'flt', s: at(0, 6), e: at(0, 23), legs: [] }] }); const [, jd] = await call(CS, 'POST', 'wk/duties/del', { src: 'crew', ids: [a1] });
ck(st === 200 && j.skipped.includes(a1) && jd.n === 0 && row(a1).e === at(0, 12), '근무 기록 쓰기로는 배정된 줄이 변경되지 않음(규정 점검을 건너뛸 수 없게)', [st, j, jd]);

/* 10. 묶음 수정 */
[st, j] = await call(CS, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 6, 12), { rev: 99 })); const [s23] = await call(CS, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 6, 12), { need: { CAP: 1, FO: 1, PUR: 1, CC: 1 } }));
ck(st === 409 && s23 === 409, '묶음 수정: 판이 다르면 409 · 배정된 인원보다 자리를 줄이면 409', [st, s23]);
[st, j] = await call(CS, 'POST', 'crew/pairs/' + P1, flt('P-101', 0, 5, 11)); p1 = pair(P1);
ck(st === 200 && p1.s === at(0, 5) && p1.rev === 2 && row(a1).s === at(0, 5) && row(a1).e === at(0, 11) && row(a1).ack_t === 0 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE ref=? AND s=?`, P1, at(0, 5)) === 5 && notes(K1).length === 3 && /스케줄 변경/.test(notes(K1)[2].ttl) && notes(C1).length === 2, '시각을 당기면 배정된 5명의 근무가 함께 바뀌고 수령 확인이 풀리며 알림이 감', [st, j, p1.rev]);
[st, j] = await call(CS, 'POST', 'crew/pairs/' + P1, flt('P-101', 0, 9, 15)); const bd = (j.bad || []).find(x => x.uid === K1.id);
ck(st === 409 && bd && bd.findings.some(f => f.code === 'FC_REST') && (j.bad || []).length === 1 && pair(P1).rev === 2 && row(a1).s === at(0, 5), '시각을 늦춰 한 사람이 규정에 걸리면 409 + 그 사람과 사유(아무것도 변경되지 않음)', [st, j]);
const [s24] = await call(CS, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 9, 15), { force: 1, why: '지연 편성' })), [s25] = await call(CM, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 9, 15), { force: 1, why: '지연 편성 · 승인' }));
ck(s24 === 403 && s25 === 200 && row(a1).s === at(0, 9) && /지연 편성/.test(row(a1).ovr) && row(row(a1).id).ovr !== '' && sq.prepare(`SELECT ovr FROM wk_duties WHERE ref=? AND uid=?`).get(P1, C1.id).ovr === '' && pair(P1).rev === 3, '규정을 넘겨 바꾸기: crew 4 + 사유 · 걸린 직원의 줄에만 사유가 남음', [s24, s25]);
[st, j] = await call(CM, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 14, 19), { force: 1, why: '겹침은 넘길 수 없음' }));
ck(st === 409 && j.bad.some(x => x.uid === K1.id && x.hard && x.overlap), '다른 근무와 겹치게 되는 변경은 사유가 있어도 409', [st, j]);
[st] = await call(CS, 'POST', 'crew/pairs/' + P1, Object.assign(flt('P-101', 0, 9, 15), { acType: 'B738' })); ck(st === 409, '기종을 변경하면 자격 없는 직원 때문에 409', st);

/* 11. 추천 · 점검표 */
const P5 = await mkPair(flt('P-501', 8, 6, 12)); [st, j] = await call(CS, 'GET', `crew/cand?pair=${P5}&pos=CAP`); const [sc1] = await call(K1, 'GET', `crew/cand?pair=${P5}&pos=CAP`), [, jc2] = await call(CS, 'GET', `crew/cand?pair=${P3}&pos=FO`), [, jc3] = await call(CB, 'GET', `crew/cand?pair=${P5}&pos=CC`);
ck(st === 200 && j.rows.length === 2 && j.rows.every(x => x.ok === 1) && j.rows[0].uid === K2.id && j.rows[0].ft28 === 7 && j.rows[0].ft28 <= j.rows[1].ft28 && sc1 === 404 && jc2.rows.every(x => x.uid !== K1.id) && jc3.rows.length === 4 && jc3.rows.every(x => x.dept === '객실팀') /* 판 23 인사 연동: 인사 직군이 객실이면 명부에 등록하지 않아도 객실승무원(CB 포함) */, '추천: 그 자리에 설 수 있는 직원만 · 규정 통과 → 승무시간 적은 순 · 이미 배정된 직원 제외 · 승무원에게는 404', [st, j.rows && j.rows.map(x => [x.nm, x.ok, x.ft28]), sc1, jc3.rows.length]);
[st, j] = await call(CS, 'GET', `crew/check?from=${at(-1, 0)}&to=${at(20, 0)}`); const ck1 = j.rows.find(x => x.uid === K1.id), [, jk2] = await call(K1, 'GET', `crew/check?from=${at(-1, 0)}&to=${at(20, 0)}`), [, jk3] = await call(K1, 'GET', `crew/check?from=${at(-1, 0)}&to=${at(20, 0)}&uids=${K2.id}`);
ck(st === 200 && j.rows.length === 9 && ck1.findings.some(f => f.code === 'FC_REST') && ck1.unack === 1 && jk2.rows.length === 1 && jk2.rows[0].uid === K1.id && jk3.rows.length === 0 && typeof ck1.stat.ft28 === 'number', '점검표: 넘겨서 배정한 위반이 계속 보임 · 수령 확인 안 한 건수 · 본인은 자기 것만', [st, ck1 && ck1.findings.map(f => f.code), ck1 && ck1.unack]);
sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, by_uid, t, u) VALUES('lv3', ?, 'lv', ?, ?, 1, 'apv', 'doc3', 'done', '2099-01', 'sys', 1, 1)`).run(PU.id, at(0, 0), at(1, 0));
[, j] = await call(CS, 'GET', `crew/check?from=${at(-1, 0)}&to=${at(20, 0)}&uids=${PU.id}`); ck(j.rows[0].clash.length === 1 && j.rows[0].clash[0].kind === 'lv', '공지된 근무 뒤에 휴가가 승인되어 겹치면 점검표에 나옴', j.rows[0].clash); sq.prepare(`DELETE FROM wk_duties WHERE id='lv3'`).run();

/* 12. 교대 */
const X1 = await mkPair(flt('S-601', 10, 6, 12)), X2 = await mkPair(flt('S-602', 12, 6, 12)), X3 = await mkPair(flt('S-603', 10, 14, 19));
const d = async (P, X, pos) => { const [s, r] = await asg(CS, P, X, pos); if (s !== 200) throw new Error('asg ' + JSON.stringify(r)); return r.id; };
const xc1 = await d(X1, C1, 'CC'), xc2 = await d(X2, C2, 'CC'), xk1 = await d(X1, K1, 'CAP'), xk2 = await d(X2, K2, 'CAP'), x3c = await d(X3, C3.id ? PU : PU, 'PUR');
const sw = (U, body) => call(U, 'POST', 'crew/swaps', body), swAct = (U, id, act, body) => call(U, 'POST', `crew/swaps/${id}/${act}`, body);
[st, j] = await sw(C1, { mine: xc1, to: C2.id, theirs: xc2 }); ck(st === 409 && /확정\(발행\)된 근무만/.test(j.err), '짜는 중인 근무는 교대를 요청할 수 없음', [st, j]);
await call(CS, 'POST', 'crew/publish', { from: at(9, 0), to: at(14, 0) });
{ const r = []; r.push((await sw(C1, { mine: xc2, to: C2.id, theirs: xc1 }))[0], (await sw(C1, { mine: xc1, to: C1.id }))[0], (await sw(C1, { mine: xc1, to: K2.id, theirs: xk2 }))[0], (await sw(C1, { mine: xc1, to: PU.id, theirs: x3c }))[0], (await sw(E1, { mine: xc1, to: C2.id }))[0], (await sw(K1, { mine: xk1, to: K2.id, theirs: xk1 }))[0]);
  ck(JSON.stringify(r) === '[409,400,409,409,400,409]', '안 되는 교대: 남의 근무 · 자기 자신 · 직군이 다른 사람 · 등급이 맞지 않는 자리 · 승무원 아님 · 상대 근무가 아님', r); }
[st, j] = await sw(C1, { mine: xc1, to: C2.id, theirs: xc2, why: '가족 행사' }); const w1 = j.id, [s30] = await sw(C2, { mine: xc2, to: C1.id, theirs: xc1 }), [s31] = await sw(C1, { mine: xc1, to: C2.id });
ck(st === 200 && s30 === 409 && s31 === 409 && notes(C2).some(c => /근무 교환 요청/.test(c.ttl) && /가족 행사/.test(c.ln.join(' '))), '교대 요청: 상대에게 알림 · 이미 요청이 걸린 근무는 다시 요청할 수 없음', [st, s30, s31]);
const [s32] = await swAct(CS, w1, 'ok'), [s33] = await swAct(C1, w1, 'accept'), [s34] = await swAct(C2, w1, 'accept'), [s35] = await swAct(C2, w1, 'accept'), [s36] = await swAct(C1, w1, 'ok'), [s37] = await swAct(CB, w1, 'ok');
ck(s32 === 409 && s33 === 404 && s34 === 200 && s35 === 409 && s36 === 404 && s37 === 200 && row(xc1).uid === C2.id && row(xc2).uid === C1.id && row(xc1).ack_t === 0 && sq.prepare(`SELECT st FROM cr_swaps WHERE id=?`).get(w1).st === 'ok' && notes(C1).some(c => /근무 교환 승인/.test(c.ttl)) && aud('cr_swap_ok') === 1, '교대 흐름: 수락 전 승인 409 · 상대만 수락 · 승무원은 승인 못 함 · 담당 승인으로 두 근무의 직원이 서로 변경됨 + 알림', [s32, s33, s34, s35, s36, s37]);
[, j] = await call(C1, 'GET', 'crew/swaps'); const [, jl] = await call(CS, 'GET', 'crew/swaps'); ck(j.mine.length === 1 && j.mine[0].st === 'ok' && j.mine[0].aDuty.code === 'S-601' && j.names[C2.id] === '객실 둘' && jl.todo.length === 0, '교대 목록: 내 요청 · 근무 요약 · 이름');
/* 넘겨주기 · 거절 · 취소 · 규정 */
[st, j] = await sw(K1, { mine: xk1, to: K2.id }); const w2 = j.id, [s40] = await swAct(K2, w2, 'decline'); [, j] = await sw(K1, { mine: xk1, to: K2.id }); const w3 = j.id, [s41] = await swAct(K2, w3, 'cancel'), [s42] = await swAct(K1, w3, 'cancel'), [s43] = await swAct(K2, w3, 'accept');
ck(st === 200 && s40 === 200 && sq.prepare(`SELECT st FROM cr_swaps WHERE id=?`).get(w2).st === 'rej' && s41 === 404 && s42 === 200 && s43 === 409, '넘겨주기 요청 · 상대 거절 · 요청한 사람만 취소 · 닫힌 요청은 409', [st, s40, s41, s42, s43]);
[, j] = await sw(K1, { mine: xk1, to: K2.id }); const w4 = j.id; await swAct(K2, w4, 'accept'); [, j] = await call(CS, 'GET', 'crew/swaps'); const todoN = j.todo.length; [st] = await swAct(CS, w4, 'ok');
ck(todoN === 1 && st === 200 && row(xk1).uid === K2.id && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid=? AND ref=? AND st<>'cancel'`, K1.id, X1) === 0, '넘겨주기 승인: 담당의 할 일에 보였다가, 승인하면 근무가 상대에게 넘어감', [todoN, st]);
{ const Y1 = await mkPair(flt('S-701', 14, 6, 11)), Y2 = await mkPair(flt('S-702', 14, 13, 18)), Y3 = await mkPair(flt('S-703', 16, 6, 11)); const y1 = await d(Y1, K1, 'CAP'), y2 = await d(Y2, K2, 'CAP'), y3 = await d(Y3, K1, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(13, 0), to: at(18, 0) });
  [st, j] = await sw(K1, { mine: y3, to: K2.id, theirs: y2 }); ck(st === 409 && j.findings && j.findings[K1.id].some(f => f.code === 'FC_REST'), '교대하면 한쪽이 휴식 부족이 되는 요청은 409 + 사유(요청 단계에서 막음)', [st, j]);
  /* 승인하는 사이 근무가 변경됨 */
  const Y4 = await mkPair(flt('S-704', 18, 6, 11)), y4 = await d(Y4, K2, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(17, 0), to: at(19, 0) }); [, j] = await sw(K1, { mine: y3, to: K2.id, theirs: y4 }); const w5 = j.id; await swAct(K2, w5, 'accept'); let inner = null;
  AFTER = { re: RD, fn: async () => { inner = await asg(CM, await mkPair(flt('S-705', 16, 13, 18)), K2, 'CAP'); } }; [st, j] = await swAct(CS, w5, 'ok');
  ck(inner[0] === 200 && st === 409 && /다른 사용자가 변경했/.test(j.err) && row(y3).uid === K1.id && row(y4).uid === K2.id && sq.prepare(`SELECT st FROM cr_swaps WHERE id=?`).get(w5).st === 'acc', '교대 승인하는 사이 상대에게 다른 근무가 배정되면 409(두 줄 모두 그대로)', [inner, st, j]);
  [st, j] = await swAct(CS, w5, 'ok'); const [s50] = await swAct(CS, w5, 'ok', { force: 1, why: '사유' }), [s51] = await swAct(CM, w5, 'ok', { force: 1, why: '대체 인원 없음' });
  ck(st === 409 && j.findings && s50 === 403 && s51 === 200 && row(y3).uid === K2.id && /대체 인원/.test(row(y3).ovr), '승인 때 다시 점검: 작업 중 생긴 규정 위반은 409 · 넘기려면 crew 4 + 사유', [st, s50, s51]);
  /* 요청이 걸린 근무를 풀면 요청이 닫힘 */
  const Y6 = await mkPair(flt('S-706', 24, 6, 11)), y6 = await d(Y6, K1, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(23, 0), to: at(25, 0) }); [, j] = await sw(K1, { mine: y6, to: K2.id }); const w6 = j.id; await call(CS, 'POST', 'crew/unassign', { id: y6 }); const [s52] = await swAct(K2, w6, 'accept');
  ck(sq.prepare(`SELECT st FROM cr_swaps WHERE id=?`).get(w6).st === 'void' && s52 === 409, '교대 요청이 걸린 근무를 풀면 요청이 자동으로 닫힘'); }

/* 13. 실적 · 묶음 취소 */
{ const Z1 = await mkPair(flt('Z-801', -6, 6, 12)), z1 = await d(Z1, K1, 'CAP'), z2 = await d(Z1, C3.id && C1, 'CC'); const L = JSON.parse(pair(Z1).legs), act = { as: at(-6, 6, 10), ae: at(-6, 12, 40), legs: [{ adep: L[0].dep + 20 * 60e3, aarr: L[0].arr + 30 * 60e3 }, { adep: L[1].dep + 30 * 60e3, aarr: L[1].arr + 40 * 60e3 }] };
  const [sa] = await call(CS, 'POST', `crew/pairs/${Z1}/actual`, act); await call(CS, 'POST', 'crew/publish', { from: at(-7, 0), to: at(-5, 0) }); const [sb] = await call(CS, 'POST', `crew/pairs/${Z1}/actual`, Object.assign({}, act, { legs: [act.legs[0]] })), [sc, jc] = await call(CS, 'POST', `crew/pairs/${Z1}/actual`, act), [sd] = await call(K1, 'POST', `crew/pairs/${Z1}/actual`, act);
  ck(sa === 409 && sb === 400 && sc === 200 && jc.n === 2 && sd === 404 && row(z1).st === 'done' && row(z1).as_t === act.as && row(z1).aft === pair(Z1).ft + 20 * 60e3 && JSON.parse(row(z2).legs)[1].aarr === L[1].arr + 40 * 60e3, '실적 시각: 공지된 배정 전부에 같은 값 · 실적 승무시간 계산 · 끝난 근무로 변경됨 / 공지 전 409 · 구간 수가 다르면 400', [sa, sb, sc, jc, sd]);
  { const [g1, j1] = await call(CS, 'GET', `crew/pairs/${Z1}/actual`), [g2] = await call(K1, 'GET', `crew/pairs/${Z1}/actual`), [g3, j3] = await call(CS, 'GET', `crew/pairs/${await mkPair(flt('Z-802', 21, 6, 12))}/actual`);
    ck(g1 === 200 && j1.n === 2 && j1.m === 2 && j1.as === act.as && j1.ae === act.ae && j1.legs[1].aarr === act.legs[1].aarr && g2 === 404 && g3 === 200 && j3.n === 0, '3.55.0 실적 보기: 출근 · 퇴근 · 구간 블록 시각, 승무원 본인은 404, 실적 없으면 n 0', [g1, j1, g2, g3, j3]); }
  { const Z3 = await mkPair(flt('Z-803', -5, 6, 12)); await d(Z3, K2, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(-6, 0), to: at(-4, 0) }); const L3 = JSON.parse(pair(Z3).legs), base = { as: at(-5, 6), ae: at(-5, 12, 30) };
    const [w1] = await call(CS, 'POST', `crew/pairs/${Z3}/actual`, Object.assign({}, base, { legs: [{ adep: L3[0].dep, aarr: L3[1].dep + 60e3 }, { adep: L3[1].dep, aarr: L3[1].arr }] }));   // 겹침
    const [w2] = await call(CS, 'POST', `crew/pairs/${Z3}/actual`, Object.assign({}, base, { legs: [{ adep: at(-5, 5), aarr: L3[0].arr }, { adep: L3[1].dep, aarr: L3[1].arr }] }));   // 출근 전 블록
    const Z4 = await mkPair(flt('Z-804', 2, 6, 12)); await d(Z4, K2, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(1, 0), to: at(3, 0) }); const L4 = JSON.parse(pair(Z4).legs);
    const [w3] = await call(CS, 'POST', `crew/pairs/${Z4}/actual`, { as: at(2, 6), ae: at(2, 12), legs: L4.map(l => ({ adep: l.dep, aarr: l.arr })) });   // 앞날 근무
    const [w4, j4] = await call(CS, 'POST', `crew/pairs/${Z3}/actual`, Object.assign({}, base, { legs: L3.map(l => ({ adep: l.dep, aarr: l.arr })) }));
    const [w5] = await call(CS, 'POST', `crew/pairs/${Z3}/actual`, Object.assign({}, base, { ae: Date.now() + 5 * 60e3, legs: L3.map(l => ({ adep: l.dep, aarr: l.arr })) }));   // W528-01: 5분 후 퇴근
    ck(w5 === 400, 'W528-01 실적: 지금 이후(5분 후) 퇴근 시각은 400', [w5]);
    ck(w1 === 400 && w2 === 400 && w3 === 400 && w4 === 200 && j4.n === 1, 'W526-02 실적: 구간 겹침 · 근무 밖 블록 · 출근 6시간 전보다 이른 입력 400, 맞는 값 200', [w1, w2, w3, w4]); }
  const [se] = await call(CS, 'POST', 'crew/unassign', { id: z1 }), [sf] = await call(CS, 'POST', `crew/pairs/${Z1}/del`, { all: 1 }); ck(se === 409 && sf === 409, '끝난 근무는 풀거나 묶음을 취소할 수 없음', [se, sf]);
  const Z2 = await mkPair(flt('Z-802', 22, 6, 12)), z3 = await d(Z2, K1, 'CAP'), z4 = await d(Z2, C1, 'CC'); await call(CB, 'POST', 'crew/publish', { from: at(21, 0), to: at(23, 0) }); const nk = notes(C1).length;
  const [sg, jg] = await call(CS, 'POST', `crew/pairs/${Z2}/del`, {}), [sh, jh] = await call(CS, 'POST', `crew/pairs/${Z2}/del`, { all: 1 }), [si] = await asg(CS, Z2, K2, 'CAP'), [sj] = await call(CS, 'POST', 'crew/pairs/' + Z2, flt('Z-802', 22, 7, 12));
  ck(sg === 409 && jg.n === 2 && sh === 200 && !row(z3) && row(z4).st === 'cancel' && pair(Z2).st === 'cancel' && notes(C1).length === nk + 1 && si === 409 && sj === 409, '묶음 취소(결항): 확인 후에만 · 짜는 중인 줄은 지우고 공지된 줄은 취소 + 알림 · 취소된 묶음에는 배정 · 수정 불가', [sg, sh, si, sj]); }

/* 13-2. 판 14: 휴가가 승인됐는데 그 기간에 공지된 근무가 있으면 전사 스케줄 담당에게 알림 */
{ sq.prepare(`UPDATE depts SET head=? WHERE nm='객실팀'`).run(CB.id); const Zp = await mkPair(flt('L-901', 30, 6, 12)), z = await d(Zp, C2, 'CC'); await call(CS, 'POST', 'crew/publish', { from: at(29, 0), to: at(31, 0) });
  const ymd = ms => new Date(ms + TZ).toISOString().slice(0, 10), n0 = notes(CS).filter(c => /휴가와 근무 겹침/.test(c.ttl)).length, [s1, a] = await call(C2, 'POST', 'apv/docs', { form: 'f_leave', ttl: '연차', body: { kind: '연차', from: ymd(at(30, 0)), to: ymd(at(30, 0)) } }), [s2] = await call(CB, 'POST', `apv/docs/${a.id}/act`, { act: 'ok' });
  const got = notes(CS).filter(c => /휴가와 근무 겹침/.test(c.ttl)), [, jc] = await call(CS, 'GET', `crew/check?from=${at(29, 0)}&to=${at(31, 0)}&uids=${C2.id}`); await call(C2, 'GET', 'apv/docs/' + a.id);
  ck(s1 === 200 && s2 === 200 && n0 === 0 && got.length === 1 && /객실 둘/.test(got[0].ttl) && notes(CM).filter(c => /휴가와 근무 겹침/.test(c.ttl)).length === 1 && notes(CB).filter(c => /휴가와 근무 겹침/.test(c.ttl)).length === 0 && jc.rows[0].clash.length === 1 && notes(CS).filter(c => /휴가와 근무 겹침/.test(c.ttl)).length === 1, '휴가 승인 + 공지된 근무 겹침 → 전사 스케줄 담당에게 알림 한 번 · 점검표에도 나옴', [s1, s2, got.length, jc.rows[0].clash.length]); }

/* 14. 달 마감으로 이어짐: 배정된 근무가 근무 기록 집계에 들어가는 줄(src = crew)임 */
ck(n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND ref<>'' AND ym IS NOT NULL AND ft>0`) > 10 && n1(`SELECT COUNT(*) n FROM wk_duties WHERE src='crew' AND ref<>'' AND (pos='' OR ym='')`) === 0, '배정된 줄은 모두 달(ym) · 자리 · 승무시간을 가진 근무 기록');
/* 15. 판 22 수정 이력(crew/log) */
{ const [s0, l0] = await call(CS, 'GET', `crew/log?from=${Date.now() - 864e5}&to=${Date.now() + 6e4}`), acts = new Set((l0.rows || []).map(x => x.act));
  const [s1] = await call(K1, 'GET', 'crew/log'), [s2, l2] = await call(CS, 'GET', `crew/log?from=${Date.now() - 864e5}&to=${Date.now() + 6e4}&act=asg`), [s3, l3] = await call(CS, 'GET', `crew/log?from=${Date.now() - 864e5}&to=${Date.now() + 6e4}&q=P-101`);
  const [s4] = await call(CS, 'GET', `crew/log?from=${Date.now() - 200 * 864e5}&to=${Date.now()}`), [s5, l5] = await call(CS, 'GET', `crew/log?from=${Date.now() - 864e5}&to=${Date.now() + 6e4}&q=${encodeURIComponent('%')}`);
  ck(s0 === 200 && ['cr_pair_new', 'cr_assign', 'cr_unassign', 'cr_publish', 'cr_ack', 'cr_swap_req', 'cr_swap_accept'].every(a => acts.has(a)) && !acts.has('cr_people') && l0.rows.every(x => x.by) && /^[A-Z]+-\d/.test((l0.rows.find(x => x.act === 'cr_pair_new') || {}).tgt || '') && s1 === 404 && s2 === 200 && l2.rows.length > 0 && l2.rows.every(x => ['cr_assign', 'cr_unassign'].includes(x.act)) && s3 === 200 && l3.rows.length > 0 && l3.rows.every(x => x.tgt.includes('P-101')) && s4 === 400 && s5 === 200 && l5.rows.length === 0,
    '판 22 수정 이력: 등록 · 배정 · 해제 · 확정 · 스케줄 확인 · 교환이 누가 · 언제와 함께 남음 · 구분 · 검색 · 승무원은 404 · 100일 넘으면 400 · % 는 글자로', [s0, (l0.rows||[]).filter(x=>!x.by||x.act==='cr_pair_new').slice(0,4), s1, s2, s3, l3.rows && l3.rows.length, s4, s5, l5.rows && l5.rows.length]); }
/* W473-06 · 07 · 10 */
{ const rows = Array.from({ length: 21 }, (_, i) => flt('QA-' + String(i + 1).padStart(2, '0'), 40 + i, 6, 12)), [s1] = await call(CS, 'POST', 'crew/pairs', { rows }), [, l1] = await call(CS, 'GET', `crew/log?act=pair&q=QA-21&from=${Date.now() - 864e5}&to=${Date.now() + 6e4}`), [, l2] = await call(CS, 'GET', `crew/log?act=pair&q=QA-20&from=${Date.now() - 864e5}&to=${Date.now() + 6e4}`);
  ck(s1 === 200 && l1.rows.length === 1 && /QA-21/.test(l1.rows[0].tgt) && l1.rows[0].by === '스케줄 담당' && l2.rows.length === 1, 'W473-06 일괄 등록 21개: 21번째 번호도 수정 이력에서 찾음(등록자 · 시각)', [l1.rows, l2.rows.length]);
  const [, l3] = await call(CS, 'GET', `crew/log?act=sw&from=${Date.now() - 864e5}&to=${Date.now() + 6e4}`), mid = l3.rows.filter(r => ['cr_swap_accept', 'cr_swap_decline', 'cr_swap_cancel', 'cr_swap_rej'].includes(r.act));
  ck(mid.length > 0 && mid.every(r => / → /.test(r.tgt) && /\(sw/.test(r.tgt)), 'W473-07 근무 교환 수락 · 거절 · 취소 · 반려도 페어링 번호 · 이름 · 교환 번호로 기록', mid.slice(0, 3));
  const src = fs.readFileSync(FN, 'utf8'); ck(!/공지된 근무 \$\{n\}건/.test(src) && /규정 점검에서 확인하고 배정을/.test(src), 'W473-10 휴가 겹침 알림: 확정된 근무 · 규정 점검'); }
/* 3.52.1 규정 값 설정(auto): 범위 밖 · 모르는 칸 거절, 저장하면 GET에 보이고 다른 묶음(rules · fill)은 그대로 */
{ const [a1] = await call(MK, 'POST', 'crew/cfg', { auto: { minOff: 99 } }), [a2] = await call(MK, 'POST', 'crew/cfg', { auto: { hack: 1 } }), [a3] = await call(MK, 'POST', 'crew/cfg', { auto: { minOff: 9, showUp: { dom: 90 }, reserve: 0.2 } }), [, g] = await call(MK, 'GET', 'crew/cfg');
  ck(a1 === 400 && a2 === 400 && a3 === 200 && g.set.auto.minOff === 9 && g.set.auto.showUp.dom === 90 && g.set.auto.reserve === 0.2, '규정 값 설정: 범위 밖 · 모르는 칸 거절, 저장 후 조회', [a1, a2, a3, g.set && g.set.auto]); }
{ const [b1] = await call(MK, 'POST', 'crew/cfg', { auto: { ccAdd: { dom: 0.5 } } }), [b2] = await call(MK, 'POST', 'crew/cfg', { auto: { minOff: 8.5 } }), [b3] = await call(MK, 'POST', 'crew/cfg', { auto: { reserve: 0.25 } }), [, g] = await call(MK, 'GET', 'crew/cfg');
  ck(b1 === 400 && b2 === 400 && b3 === 200 && g.set.auto.reserve === 0.25, 'W522-04 인원 · 일수는 정수만, 예비율은 소수 허용', [b1, b2, b3]); }
/* 3.54.0 확정 후 변경 · 처음 확정본과 비교 · 확인 요청 */
{ const p1 = await mkPair(flt('CG1', 50, 9, 15)), p2 = await mkPair(flt('CG2', 52, 9, 15)), YMc = new Date(at(50, 9) + TZ).toISOString().slice(0, 7);
  await asg(CS, p1, K1, 'CAP'); await asg(CS, p1, F1, 'FO'); const [, a3] = await asg(CS, p2, K2, 'CAP');
  const [g0, j0] = await call(CS, 'GET', `crew/chg?ym=${YMc}`), [sp] = await call(CS, 'POST', 'crew/month', { ym: YMc, act: 'pub' });
  sq.prepare(`UPDATE cr_month SET pub_t=pub_t-5000 WHERE ym=?`).run(YMc); sq.prepare(`UPDATE wk_duties SET pub0=pub0-5000 WHERE pub0>0`).run();   // 같은 밀리초 피함
  const [, j1] = await call(CS, 'GET', `crew/chg?ym=${YMc}`), mine = j => (j.rows || []).filter(r => /^CG[12]$/.test(r.code)), o = pair(p1);
  const [s1] = await call(CS, 'POST', `crew/pairs/${p1}`, Object.assign(flt('CG1', 50, 10, 16), { rev: o.rev })), [s2] = await call(CS, 'POST', 'crew/unassign', { id: a3.id }), [s3] = await asg(CS, p2, F1, 'FO');
  const [sp2] = await call(CS, 'POST', 'crew/month', { ym: YMc, act: 'pub' }), [g2, j2] = await call(CS, 'GET', `crew/chg?ym=${YMc}`), M = mine(j2), by = (nm, k) => M.find(r => r.nm === nm && r.k.includes(k));
  const tK1 = by('기장 하나', 'time'), cK2 = by('기장 둘', 'cancel'), aF2 = M.find(r => r.uid === F1.id && r.code === 'CG2' && r.k.includes('add'));
  ck(g0 === 200 && j0.pubT === 0 && sp === 200 && mine(j1).length === 0 && s1 === 200 && s2 === 200 && s3 === 200 && sp2 === 200 && g2 === 200 && M.length === 4 && tK1 && tK1.os === at(50, 9) && tK1.s === at(50, 10) && by('부기장 하나', 'time') && cK2 && aF2 && M.every(r => r.ack === 0),
    '3.54.0 확정 후 변경: 처음 확정본과 비교(시각 변경 · 취소 · 더해짐)', [g0, j0.pubT, sp, mine(j1).length, s1, s2, s3, sp2, M.map(r => r.nm + ':' + r.k.join('+'))]);
  const [, lg] = await call(CS, 'GET', 'crew/log?act=ap'), nF2 = notes(F1).map(c => c.ttl), [gk] = await call(K1, 'GET', `crew/chg?ym=${YMc}`), [rk] = await call(K1, 'POST', 'crew/chg/remind', { ym: YMc });
  ck(lg.rows.length >= 3 && lg.rows.every(r => r.tgt.startsWith('[확정 후] ')) && lg.rows.some(r => r.act === 'cr_pair_put') && nF2.some(x => x.startsWith('[스케줄 변경 확정]')) && gk === 404 && rk === 404, '3.54.0 이력 「확정 후」 · 다시 확정 알림 제목 · 승무원은 볼 수 없음', [lg.rows.length, nF2, gk, rk]);
  const [r1, jr] = await call(CS, 'POST', 'crew/chg/remind', { ym: YMc }), [r2] = await call(CS, 'POST', 'crew/chg/remind', { ym: YMc }), nK1 = notes(K1).map(c => c.ttl);
  await call(K1, 'POST', 'crew/ack', { ids: [tK1.id] }); const [, j3] = await call(CS, 'GET', `crew/chg?ym=${YMc}`), [, kp] = await call(K1, 'GET', `crew/pairs?from=${at(49, 0)}&to=${at(51, 0)}`), me = ((kp.rows || []).find(x => x.code === 'CG1') || { crew: [] }).crew.find(c => c.uid === K1.id) || {};
  ck(r1 === 200 && jr.n === 3 && r2 === 429 && nK1.some(x => x.startsWith('[스케줄 확인 요청]')) && mine(j3).find(r => r.id === tK1.id).ack === 1 && me.os === at(50, 9), '3.54.0 확인 요청(30분에 한 번) · 확인하면 「확인」 · 내 근무에 원래 시각', [r1, jr, r2, nK1, me.os]); }
/* W524-02 · 04 · 06: 처음 월간 확정본 기준(먼저 기간 확정 후 수정한 것은 기준에 포함) · 달 경계(전날 출근 · 다음 달로 옮김) · 확인 요청 동시 */
{ const ym0 = new Date(at(110, 0) + TZ).toISOString().slice(0, 7), m1 = Date.UTC(+ym0.slice(0, 4), +ym0.slice(5, 7), 1) - TZ, YM = new Date(m1 + TZ).toISOString().slice(0, 7), mk = (code, s, e, dep, arr) => ({ code, kind: 'flt', s, e, acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: 'VL' + code.slice(-3), dep, arr, from: 'ICN', to: 'NRT' }] });
  const pa = await mkPair(mk('WB701', m1 - 90 * 60e3, m1 + 4 * H, m1 + 30 * 60e3, m1 + 3 * H)), pb = await mkPair(mk('WB702', m1 + 3 * D + 6 * H, m1 + 3 * D + 12 * H, m1 + 3 * D + 7 * H, m1 + 3 * D + 10 * H)), pc = await mkPair(mk('WB703', m1 + 6 * D + 6 * H, m1 + 6 * D + 12 * H, m1 + 6 * D + 7 * H, m1 + 6 * D + 10 * H));
  await asg(CS, pa, K1, 'CAP'); await asg(CS, pb, K2, 'CAP'); await asg(CS, pc, K1, 'CAP');
  await call(CS, 'POST', 'crew/publish', { from: m1 + 5 * D, to: m1 + 8 * D });   // WB703만 먼저 기간 확정
  { const o = pair(pc); await call(CS, 'POST', `crew/pairs/${pc}`, Object.assign(mk('WB703', m1 + 6 * D + 7 * H, m1 + 6 * D + 13 * H, m1 + 6 * D + 8 * H, m1 + 6 * D + 11 * H), { rev: o.rev })); }
  const [sp] = await call(CS, 'POST', 'crew/month', { ym: YM, act: 'pub' }); sq.prepare(`UPDATE cr_month SET pub_t=pub_t-5000 WHERE ym=?`).run(YM); sq.prepare(`UPDATE wk_duties SET pub0=pub0-5000 WHERE pym=?`).run(YM);
  const [, j0] = await call(CS, 'GET', `crew/chg?ym=${YM}`), mine = j => (j.rows || []).filter(r => /^WB70/.test(r.code));
  { const o = pair(pa); await call(CS, 'POST', `crew/pairs/${pa}`, Object.assign(mk('WB701', m1 - 60 * 60e3, m1 + 4 * H + 30 * 60e3, m1 + 60 * 60e3, m1 + 3 * H + 30 * 60e3), { rev: o.rev })); }
  { const o = pair(pb), sh = 40 * D; await call(CS, 'POST', `crew/pairs/${pb}`, Object.assign(mk('WB702', m1 + 3 * D + 6 * H + sh, m1 + 3 * D + 12 * H + sh, m1 + 3 * D + 7 * H + sh, m1 + 3 * D + 10 * H + sh), { rev: o.rev })); }
  const [, j1] = await call(CS, 'GET', `crew/chg?ym=${YM}`), M = mine(j1), by = c => M.find(r => r.code === c) || { k: [] };
  sq.prepare(`DELETE FROM settings WHERE k=?`).run('crew_rm_' + YM); const RR = await Promise.all([call(CS, 'POST', 'crew/chg/remind', { ym: YM }), call(CM, 'POST', 'crew/chg/remind', { ym: YM })]), st2 = RR.map(x => x[0]).sort();
  ck(sp === 200 && mine(j0).length === 0 && by('WB701').k.includes('time') && by('WB702').k.includes('time') && !M.some(r => r.code === 'WB703') && st2.join() === '200,429',
    'W524-02 · 04 · 06 전날 출근 · 다음 달로 옮긴 근무도 처음 확정한 달에 · 먼저 기간 확정 후 수정한 것은 기준 · 확인 요청 동시엔 한 번', [sp, mine(j0).length, M.map(r => r.code + ':' + r.k.join('+')), st2]); }
{ const [, g] = await call(CS, 'GET', 'crew/cfg'), sig = JSON.stringify(g.set.auto), [c1] = await call(CS, 'POST', 'crew/pairs', { rows: [flt('SG1', 90, 9, 15)], cfgSig: '{"x":1}' }), [c2] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: 'x', pos: 'CAP', uid: K1.id }], cfgSig: '{"x":1}' }), [c3] = await call(CS, 'POST', 'crew/pairs', { rows: [flt('SG2', 91, 9, 15)], cfgSig: sig });
  ck(c1 === 409 && c2 === 409 && c3 === 200, 'W524-03 계산 당시 규정 값과 서버 값이 다르면 등록 · 저장 409(같으면 200)', [c1, c2, c3]); }
/* 3.59.0 교육 만료 ↔ 배정: 「승무 배정 필수」 과정을 미이수 · 만료하면 그 뒤로 배정 불가(대상 직군만) */
{ const ymd = n => new Date(Date.now() + 9 * H + n * D).toISOString().slice(0, 10), [c1, jc] = await call(MK, 'POST', 'trn/courses', { nm: '정기 훈련(운항)', cat: 'qual', valid_m: 12, hours: 8, tgt: { jobs: ['fc'] }, crew: 1 });
  const [r1] = await call(MK, 'POST', 'trn/recs', { course: jc.id, d: ymd(-360), uids: [K1.id] }), [, pp] = await call(CS, 'GET', 'crew/people'), aw = id => ((pp.rows || []).find(x => x.uid === id) || {}).away || [];
  const pz = await mkPair(flt('TQ1', 70, 9, 15)), [a1, e1] = await asg(CS, pz, K2, 'CAP'), [a2, e2] = await asg(CS, pz, K1, 'CAP'), [a3] = await asg(CS, pz, PU, 'PUR');
  ck(c1 === 200 && r1 === 200 && aw(K2.id).some(a => /교육 미이수\(정기 훈련/.test(a[2])) && aw(K1.id).some(a => /교육 만료\(정기 훈련/.test(a[2])) && !aw(PU.id).some(a => /교육/.test(a[2])) && a1 === 409 && /교육 미이수/.test(e1.err) && a2 === 409 && /교육 만료/.test(e2.err) && a3 === 200,
    '3.59.0 승무 배정 필수 교육: 미이수 · 만료 뒤로 배정 불가(운항 대상만, 객실은 그대로)', [c1, r1, aw(K2.id), aw(K1.id), a1, e1.err, a2, e2.err, a3]);
  await call(MK, 'POST', `trn/courses/${jc.id}/del`, {}); }
/* W526-07: 확정 · 확인한 근무에서 기종만 변경해도 알림 · 확정 후 변경 목록(원래 → 새 기종) */
{ const p3 = await mkPair(flt('CG7', 56, 9, 15, { need: { CAP: 1 } })), YM7 = new Date(at(56, 9) + TZ).toISOString().slice(0, 7), [, a7] = await asg(CS, p3, K2, 'CAP'); await call(CS, 'POST', 'crew/month', { ym: YM7, act: 'pub' });
  sq.prepare(`UPDATE wk_duties SET pub0=(SELECT pub_t FROM cr_month WHERE ym=?), ack_t=? WHERE id=?`).run(YM7, Date.now() - 4000, a7.id); const n0 = notes(K2).length, o = pair(p3);
  const [s1] = await call(CS, 'POST', `crew/pairs/${p3}`, Object.assign(flt('CG7', 56, 9, 15, { need: { CAP: 1 } }), { acType: 'B738', rev: o.rev })), w = sq.prepare(`SELECT ack_t, ac_type FROM wk_duties WHERE id=?`).get(a7.id), nn = notes(K2).slice(n0).map(c => c.ttl + ' ' + (c.ln || []).join(' / '));
  const [, jc] = await call(CS, 'GET', `crew/chg?ym=${YM7}`), r7 = (jc.rows || []).find(r => r.code === 'CG7');
  ck(s1 === 200 && w.ac_type === 'B738' && w.ack_t === 0 && nn.length === 1 && /A333 → B738/.test(nn[0]) && r7 && r7.k.includes('type') && r7.oac === 'A333' && r7.ac === 'B738', 'W526-07 기종만 변경해도 확인 풀림 · 알림(원래 → 새 기종) · 확정 후 변경 목록에 「기종 · 구간 변경」', [s1, w, nn, r7]); }
/* 12/18 페리 · 이동 구간: 페리 구간(fer · fp)과 이동 구간 수단(pm)이 저장되고, 객실 자리가 없으면 객실 규정 점검을 하지 않음 */
{ const L = [{ fl: 'TW901', dep: at(30, 8), arr: at(30, 11), from: 'ICN', to: 'XMN', fer: 1, fp: 'mxi' }, { fl: 'OZ999', dep: at(30, 13), arr: at(30, 16), from: 'XMN', to: 'ICN', dh: 1, pm: 'oal' }, { fl: 'BUS', dep: at(30, 17), arr: at(30, 18), from: 'ICN', to: 'GMP', dh: 1, pm: 'zz' }];
  const id = await mkPair(Object.assign(flt('P-FER', 30, 7, 19), { legs: L, need: { CAP: 1, FO: 1 } })), g = JSON.parse(pair(id).legs);
  /* W546-07: 객실 동반(fcc) 저장 · 「객실승무원 탑승 변경」(cab) 알림 받음 */
  const id2 = await mkPair(Object.assign(flt('P-FER2', 31, 7, 12), { legs: [{ fl: 'TW903', dep: at(31, 8), arr: at(31, 11), from: 'ICN', to: 'NRT', fer: 1, fp: 'sub', fcc: 1 }], need: { CAP: 1, FO: 1, PUR: 1, CC: 2 } })), g2 = JSON.parse(pair(id2).legs);
  const [sa] = await call(CS, 'POST', 'crew/alerts', { from: at(30, 0), to: at(32, 0), items: [{ id: 'cab:TW903|x:1', kind: 'cab', k: 'TW903|x', d: at(31, 8), info: { fn: 'TW903', cab: 0, pair: id2 } }] }), [, al] = await call(CS, 'GET', 'crew/alerts');
  ck(g2[0].fcc === 1 && sa === 200 && (al.rows || []).some(x => x.kind === 'cab'), 'W546-07 페리 구간 객실 동반(fcc) 저장 · 객실승무원 탑승 변경 알림', [g2, sa]);
  /* W548-03: 같은 알림 번호로 시각(d)만 옮겨 오면 새 변경으로 세지 않고 d만 바꿈 — 옮긴 후 바차트에서 되돌리면(목록에 없음) 닫힘 */
  const IT = d => [{ id: 'cab:TW903|x:1', kind: 'cab', k: 'TW903|x', d, info: { fn: 'TW903', cab: 0, pair: id2 } }];
  const [m1, j1] = await call(CS, 'POST', 'crew/alerts', { from: at(31, 9), to: at(33, 0), items: IT(at(31, 10)) }), row1 = sq.prepare(`SELECT st, d FROM cr_alerts WHERE id='cab:TW903|x:1'`).get();
  const [m2, j2] = await call(CS, 'POST', 'crew/alerts', { from: at(31, 9), to: at(33, 0), items: [] }), row2 = sq.prepare(`SELECT st, how FROM cr_alerts WHERE id='cab:TW903|x:1'`).get();
  ck(m1 === 200 && j1.added === 0 && row1.st === 'open' && row1.d === at(31, 10) && m2 === 200 && j2.closed === 1 && row2.st === 'done' && row2.how === '바차트에서 되돌림', 'W548-03 객실 동반 알림 시각만 옮김 → 새 변경 0건 · d 갱신, 그 뒤 되돌리면 닫힘', [j1, row1, j2, row2]);
  /* W549-02 · 03 · 05: 객실 동반 알림은 표시 내용만 변경되면 새 변경 아님 · 비교한 로테이션 번호(chk)에 있고 목록에 없으면 시각(전날)과 상관없이 닫힘 · 3.116.0 옛 번호는 「로테이션 알림으로 바뀜」 */
  const RI = 'cab:r:CJJ|R9-1', OI = 'cab:TW977|y:2999-1';
  sq.prepare(`INSERT INTO cr_alerts(id, kind, k, d, info, st, t, by_uid) VALUES (?, 'cab', 'TW977|y', ?, '{"fn":"TW977"}', 'open', 1, 'x'), (?, 'cab', 'TW977|y', ?, '{"fn":"TW977"}', 'open', 1, 'x')`).run(RI, at(31, 8), OI, at(31, 8));
  const [q1, k1] = await call(CS, 'POST', 'crew/alerts', { from: at(31, 9), to: at(33, 0), items: [{ id: RI, kind: 'cab', k: 'TW978|y', d: at(31, 10), info: { fn: 'TW978' } }], chk: [RI, 'cab:r:CJJ|R9-0', OI] });
  const r1 = sq.prepare(`SELECT st, d, info FROM cr_alerts WHERE id=?`).get(RI), o1 = sq.prepare(`SELECT st, how FROM cr_alerts WHERE id=?`).get(OI);
  const [q2, k2] = await call(CS, 'POST', 'crew/alerts', { from: at(31, 9), to: at(33, 0), items: [], chk: [RI, 'cab:r:CJJ|R9-0'] }), r2 = sq.prepare(`SELECT st, how FROM cr_alerts WHERE id=?`).get(RI);
  ck(q1 === 200 && k1.added === 0 && r1.st === 'open' && r1.d === at(31, 10) && JSON.parse(r1.info).fn === 'TW978' && o1.st === 'done' && o1.how === '로테이션 알림으로 바뀜' && q2 === 200 && k2.closed >= 1 && r2.st === 'done' && r2.how === '바차트에서 되돌림',
    'W549-02 · 03 · 05 표시 편만 변경된 객실 알림은 새 변경 0 · 옛 페어링 번호는 「로테이션 알림으로 바뀜」으로 닫힘 · 전날 시각 알림도 비교한 로테이션이면 원복 때 닫힘', [k1, r1, o1, k2, r2]);
  /* W550-03 · 04 · 05 · 06: 닫힘 한 건 = 사용량 3행 한 번 · 객실 알림 구간 키(k)도 갱신(새 변경 아님) · 옛 번호는 페어링(info.pair)으로 찾아 기간 안이어도 「로테이션 알림으로 바뀜」, 다음 비교에서 「사라짐」 안 붙음 */
  { const WQ = () => { const v = (sq.prepare(`SELECT v FROM settings WHERE k='crew_wq'`).get() || {}).v || ''; return Number(v.slice(11)) || 0; }, F0 = at(31, 9), T0 = at(33, 0), A = 'cab:r:CJJ|R10-1', B = 'cab:r:CJJ|R11-1', O = 'cab:TW975|z:111-1';
    sq.prepare(`INSERT INTO cr_alerts(id, kind, k, d, info, st, t, by_uid) VALUES (?, 'cab', 'TW977|a', ?, '{"fn":"TW977"}', 'open', 1, 'x'), (?, 'cab', 'TW977|a', ?, '{"fn":"TW978"}', 'open', 1, 'x'), (?, 'cab', 'TW975|z', ?, '{"fn":"TW975","pair":"pZ"}', 'open', 1, 'x')`).run(A, at(31, 10), B, at(31, 10), O, at(31, 11));
    const u0 = WQ(), [h1, k1] = await call(CS, 'POST', 'crew/alerts', { from: F0, to: T0, items: [{ id: B, kind: 'cab', k: 'TW978|b', d: at(31, 10), info: { fn: 'TW978' } }], chk: [A, B], chkp: ['pZ'] }), u1 = WQ();
    const ra = sq.prepare(`SELECT st, how FROM cr_alerts WHERE id=?`).get(A), rb = sq.prepare(`SELECT st, k FROM cr_alerts WHERE id=?`).get(B), ro = sq.prepare(`SELECT st, how FROM cr_alerts WHERE id=?`).get(O);
    const [h2, k2] = await call(CS, 'POST', 'crew/alerts', { from: F0, to: T0, items: [{ id: B, kind: 'cab', k: 'TW978|b', d: at(31, 10), info: { fn: 'TW978' } }], chk: [A, B], chkp: ['pZ'] }), ro2 = sq.prepare(`SELECT how FROM cr_alerts WHERE id=?`).get(O);
    ck(h1 === 200 && k1.added === 0 && k1.closed === 2 && u1 - u0 === 3 * 3 && ra.st === 'done' && ra.how === '바차트에서 되돌림' && rb.st === 'open' && rb.k === 'TW978|b' && ro.st === 'done' && ro.how === '로테이션 알림으로 바뀜' && h2 === 200 && k2.added === 0 && k2.closed === 0 && ro2.how === '로테이션 알림으로 바뀜',
      'W550-03 · 04 · 05 · 06 닫힘 2건 + 구간 키 갱신 1건 = 사용량 9행(닫힘을 두 번 세지 않음) · 구간 키 갱신(새 변경 0) · 옛 번호는 페어링으로 찾아 「로테이션 알림으로 바뀜」, 재비교에 사라짐 안 붙음', [k1, u1 - u0, ra, rb, ro, k2, ro2]); }
  /* W551-03: 500건 제한 뒤로 비교를 미룬 로테이션(dfr · dfrp)의 객실 알림은 기간 안이어도 닫지 않음 · 미루지 않으면 닫힘 */
  { const F0 = at(31, 9), T0 = at(33, 0), A = 'cab:r:CJJ|R20-1', O = 'cab:TW990|w:222-1';
    sq.prepare(`INSERT INTO cr_alerts(id, kind, k, d, info, st, t, by_uid) VALUES (?, 'cab', 'TW989|a', ?, '{"fn":"TW989"}', 'open', 1, 'x'), (?, 'cab', 'TW990|w', ?, '{"fn":"TW990","pair":"pW"}', 'open', 1, 'x')`).run(A, at(31, 10), O, at(31, 11));
    const [h1, k1] = await call(CS, 'POST', 'crew/alerts', { from: F0, to: T0, items: [], dfr: [A, 'cab:r:CJJ|R20-0'], dfrp: ['pW'] }), a1 = sq.prepare(`SELECT st FROM cr_alerts WHERE id=?`).get(A), o1 = sq.prepare(`SELECT st FROM cr_alerts WHERE id=?`).get(O);
    const [h2, k2] = await call(CS, 'POST', 'crew/alerts', { from: F0, to: T0, items: [] }), a2 = sq.prepare(`SELECT st FROM cr_alerts WHERE id=?`).get(A), o2 = sq.prepare(`SELECT st FROM cr_alerts WHERE id=?`).get(O);
    ck(h1 === 200 && a1.st === 'open' && o1.st === 'open' && h2 === 200 && k2.closed >= 2 && a2.st === 'done' && o2.st === 'done', 'W551-03 미룬 로테이션의 객실 알림(새 번호 · 옛 페어링)은 유지, 미루지 않은 비교에서는 닫힘', [k1, a1, o1, k2, a2, o2]); }
  ck(g[0].fer === 1 && g[0].fp === 'mxi' && !g[0].pm && g[1].dh === 1 && g[1].pm === 'oal' && !g[1].fer && !g[2].pm && JSON.parse(pair(id).need).CC === undefined, '12/18 페리 구간(정비 입고) · 타사 편승 구간 저장, 모르는 이동 수단은 버림 · 객실 자리 없음', g); }
/* 3.179.2 체류 중에는 대기 근무를 넣지 않음(직접 배정 · 자동 배정 저장), 베이스에 돌아온 후에는 됨 */
{ const KX = await mkUser('kx', '기장 체류', '운항팀'); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(KX.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CAP','["A333"]',?)`).run(KX.id, Date.now());
  const leg = (code, d, from, to) => ({ code, kind: 'flt', s: at(d, 9), e: at(d, 16), acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: code, dep: at(d, 10), arr: at(d, 15), from, to }] }), sby = (code, d) => ({ code, kind: 'hsb', s: at(d, 8), e: at(d, 14), base: 'ICN', need: { CAP: 1 }, legs: [] });
  const o = await mkPair(leg('LY1', 40, 'ICN', 'KTM')), r = await mkPair(leg('LY2', 44, 'KTM', 'ICN')), s1 = await mkPair(sby('LYS1', 42)), s2 = await mkPair(sby('LYS2', 43)), s3 = await mkPair(sby('LYS3', 46));
  const [a1, b1] = await asg(CS, o, KX, 'CAP'), [a2, b2] = await asg(CS, r, KX, 'CAP'), [a3, b3] = await asg(CS, s1, KX, 'CAP'), [a4, b4] = await call(CS, 'POST', 'crew/plan', { rows: [{ pair: s2, pos: 'CAP', uid: KX.id }, { pair: s3, pos: 'CAP', uid: KX.id }] });
  ck(a1 === 200 && a2 === 200 && a3 === 409 && /KTM에 체류/.test(b3.err) && a4 === 200 && b4.bad.length === 1 && /KTM 체류/.test(b4.bad[0][1]) && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid=? AND kind='hsb'`, KX.id) === 1, '3.179.2 체류 중 대기 거절(직접 · 자동), 귀국 뒤 대기는 저장', [a1, b1, a2, b2, a3, b3, a4, b4]); }
/* 3.210.0 규정 재확인: 법정 기준보다 완화한 값 거절 · 비행근무 직전 10시간 휴식(3.212.0) · 이미 시작한 공항 대기에서 호출하면 대기 시작부터 비행근무시간 */
{ const [, c0] = await call(CM, 'GET', 'crew/cfg'), keep = c0.set.rules, [s1, j1] = await call(CM, 'POST', 'crew/cfg', { rules: { cc: { year: 1300 } } }), [s2, j2] = await call(CM, 'POST', 'crew/cfg', { rules: { fc: { weekly: { rest: 24 } } } }), [s3] = await call(CM, 'POST', 'crew/cfg', { rules: { cc: { month: 90, year: 1000, weekly: { rest: 30 } } } }), [, c1] = await call(CM, 'GET', 'crew/cfg'), [s4] = await call(CM, 'POST', 'crew/cfg', { rules: keep });
  ck(s1 === 400 && j1.loose.join() === 'cc.year' && s2 === 400 && j2.loose.join() === 'fc.weekly.rest' && s3 === 200 && c1.set.rules.cc.weekly.rest === 30 && s4 === 200, '3.210.0 회사 운항규정 값: 법정보다 완화하면 거절, 더 엄격하면 저장', [s1, j1, s2, j2, s3, c1.set.rules, s4]);
  const mk = async (id, nm) => { const U = await mkUser(id, nm, '운항팀'); sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CAP','["A333"]',?)`).run(U.id, Date.now()); return U; };
  const VA = await mk('va', '기장 교육'), VB = await mk('vb', '기장 공항대기'), VC = await mk('vc', '기장 자택대기'), HR = 3600e3, d = 75;
  const fl = (code, s, e, n) => ({ code, kind: 'flt', s, e, acType: 'A333', base: 'ICN', need: n ? { CAP: 1, FO: 1 } : { CAP: 1 }, legs: [{ fl: 'VL' + code, dep: s + HR, arr: s + 2.5 * HR, from: 'ICN', to: 'CJU' }, { fl: 'VL' + code + 'R', dep: e - 2 * HR, arr: e - .5 * HR, from: 'CJU', to: 'ICN' }] });
  sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, ref, st, ym, t, u) VALUES('trn210',?,'trn',?,?,'man','','pub',?,?,?)`).run(VA.id, at(d, 9), at(d, 12), new Date(at(d, 9)).toISOString().slice(0, 7), Date.now(), Date.now());
  const p1 = await mkPair(fl('PRA', at(d, 15), at(d, 20))), p2 = await mkPair(fl('PRB', at(d, 22), at(d, 26.5))), [a1, b1] = await asg(CS, p1, VA, 'CAP'), [a2, b2] = await asg(CS, p2, VA, 'CAP');
  ck(a1 === 409 && b1.findings.some(f => f.code === 'FC_PRE' && f.val === 3 && f.lim === 10) && a2 === 200, '3.210.0 교육 종료 3시간 후 비행은 거절, 10시간 후 비행은 배정', [a1, b1, a2, b2]);
  const t0 = Math.floor(Date.now() / 6e4) * 6e4, as = await mkPair({ code: 'ASB1', kind: 'asb', s: t0 - 4 * HR, e: t0 + 6 * HR, base: 'ICN', need: { CAP: 1 }, legs: [] }), hs = await mkPair({ code: 'HSB1', kind: 'hsb', s: t0 - 4 * HR, e: t0 + 6 * HR, base: 'ICN', need: { CAP: 1 }, legs: [] });
  const ok9 = await mkPair(fl('PRC', t0 + 1 * HR, t0 + 9 * HR, 2)), lg = await mkPair(fl('PRD', t0 + 1 * HR, t0 + 11 * HR, 2)), [q1, w1] = await asg(CS, as, VB, 'CAP'), [q2, w2] = await asg(CS, hs, VC, 'CAP');
  const [q3, w3] = await asg(CS, lg, VB, 'CAP', { sby: w1.id }), [q4, w4] = await asg(CS, lg, VC, 'CAP', { sby: w2.id }), [q5, w5] = await asg(CS, ok9, VB, 'CAP', { sby: w1.id });
  ck(q1 === 200 && q2 === 200 && q3 === 409 && w3.findings.some(f => f.code === 'FC_FDP' && f.val === 14.5) && row(w1.id) && q4 === 200 && !row(w2.id), '3.210.0 공항 대기 4시간째 호출: 대기 시작부터 14:30이라 거절, 같은 편에 자택 대기는 배정', [q1, w1, q2, w2, q3, w3, q4, w4]);
  const r1 = row(w1.id), [, g] = await call(CS, 'GET', `crew/pairs?from=${t0 - 5 * HR}&to=${t0}`), c = (((g.rows || []).find(x => x.id === as) || {}).crew || [])[0] || {};
  ck(q5 === 200 && r1 && r1.s === t0 - 4 * HR && r1.e === t0 + 1 * HR && row(w5.id).s === t0 + 1 * HR && c.re === t0 + 1 * HR, '3.210.0 호출 후 공항 대기는 출근 시각까지로 줄어 남음(re)', [q5, w5, r1 && [r1.s - t0, r1.e - t0], c]);
  { const P0 = pair(as), ed = x => call(CS, 'POST', 'crew/pairs/' + as, Object.assign({ code: 'ASB1X', kind: 'asb', s: P0.s, e: P0.e, base: 'ICN', need: { CAP: 1 }, legs: [], rev: pair(as).rev }, x)), [e1, f1] = await ed({}), a = row(w1.id).e, [e2, f2] = await ed({ e: P0.e + HR }), b = row(w1.id).e;
    ck(e1 === 200 && a === t0 + HR && e2 === 200 && b === t0 + HR && pair(as).e === P0.e + HR, 'PR23 호출 후 대기 페어링의 이름 · 종료 시각을 수정해도 호출된 사람의 대기 종료는 출근 시각 그대로', [e1, f1, a - t0, e2, f2, b - t0]); }
  await call(CS, 'POST', `crew/pairs/${as}/actual`, { as: t0 - 4 * HR, ae: t0 + 6 * HR, legs: [] }); const r2 = row(w1.id); ck((r2.ae_t || r2.e) <= t0 + 1 * HR, '3.210.0 대기 실적을 저장해도 호출된 사람의 대기는 늘어나지 않음', [r2.st, r2.ae_t - t0]); }
/* 3.200.0 당일 통제: 대기 호출 때 해당 직원의 출근 시각(rs)만 늦춤 — 대기 호출일 때만, 페어링 출근 뒤 ~ 종료 30분 전, 규정 점검도 그 시각으로 */
{ const RA = await mkUser('ra', '기장 원래', '운항팀'), RB = await mkUser('rb', '기장 대기', '운항팀'), RC = await mkUser('rc', '기장 긴근무', '운항팀');
  for (const U of [RA, RB, RC]) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CAP','["A333"]',?)`).run(U.id, Date.now()); }
  const d = 60, f = await mkPair({ code: 'OC1', kind: 'flt', s: at(d, 9), e: at(d, 19), acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: 'VL901', dep: at(d, 10), arr: at(d, 13), from: 'ICN', to: 'NRT' }, { fl: 'VL902', dep: at(d, 15), arr: at(d, 18, 30), from: 'NRT', to: 'ICN' }] });
  const sb = await mkPair({ code: 'OCS', kind: 'hsb', s: at(d, 8), e: at(d, 16), base: 'ICN', need: { CAP: 2, FO: 1 }, legs: [] });
  const [x1, y1] = await asg(CS, f, RA, 'CAP'), [x2, y2] = await asg(CS, sb, RB, 'CAP'), [x3, y3] = await asg(CS, sb, RC, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(d, 0), to: at(d + 1, 0) });
  const rs = at(d, 11, 30), P = (extra, U) => call(U || CS, 'POST', 'crew/assign', Object.assign({ pair: f, pos: 'CAP', uid: RB.id, replace: y1.id }, extra));
  const [a1, b1] = await P({ rs }), [a2, b2] = await P({ sby: y2.id, rs: at(d, 9) }), [a3, b3] = await P({ sby: y2.id, rs: at(d, 18, 45) }), [a4, b4] = await P({ sby: y2.id, rs: 'x' }), [a5] = await P({ sby: y2.id, rs }, E1), [a6] = await P({ sby: y2.id, rs }, RB);
  ck(x1 === 200 && x2 === 200 && x3 === 200 && a1 === 400 && /대기 호출/.test(b1.err) && a2 === 400 && a3 === 400 && a4 === 400 && a5 === 404 && a6 === 404 && row(y1.id).st === 'pub' && row(y2.id).st === 'pub', '3.200.0 출근 시각은 대기 호출일 때만 · 범위 밖 · 숫자 아님 거절, 권한 없는 직원은 거절, 그동안 배정은 그대로', [a1, b1, a2, b2, a3, b3, a4, b4, a5, a6]);
  const n0 = aud('cr_assign'), [a7, b7] = await P({ sby: y2.id, rs }), nw = b7.id && row(b7.id);
  ck(a7 === 200 && nw && nw.s === rs && nw.e === at(d, 19) && nw.st === 'plan' && row(y1.id).st === 'cancel' && row(y2.id).st === 'cancel' && aud('cr_assign') === n0 + 1 && pair(f).s === at(d, 9), '3.200.0 대기 호출: 새 근무 줄은 늦춘 출근 시각으로, 원래 배정 · 대기 근무는 취소, 페어링 시각은 그대로', [a7, b7, nw && [nw.s - rs, nw.st]]);
  const [g1, g2] = await call(CS, 'GET', `crew/pairs?from=${at(d, 0)}&to=${at(d + 1, 0)}`), cr = ((g2.rows || []).find(x => x.id === f) || {}).crew || [];
  ck(g1 === 200 && cr.find(c => c.uid === RB.id && c.rs === rs) && !cr.some(c => c.uid === RA.id && c.rs), '3.200.0 조회: 늦춘 출근 시각은 그 직원 줄에만(rs)', cr);
  /* 공지를 사람으로 좁힘: 같은 시각에 시작하는 다른 사람의 작성 중 근무는 그대로 */
  { const o3 = await mkPair({ code: 'OC3', kind: 'flt', s: rs, e: at(d, 20), acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: 'VL911', dep: at(d, 12, 30), arr: at(d, 14), from: 'ICN', to: 'CJU' }, { fl: 'VL912', dep: at(d, 15), arr: at(d, 16, 30), from: 'CJU', to: 'ICN' }] }), [q1, w1] = await asg(CS, o3, RA, 'CAP');
    const [q0] = await call(CS, 'POST', 'crew/publish', { from: rs, to: rs + 1, uids: [] }), [q2, w2] = await call(CS, 'POST', 'crew/publish', { from: rs, to: rs + 1, uids: [RB.id] });
    ck(q1 === 200 && q0 === 400 && q2 === 200 && w2.n === 1 && row(b7.id).st === 'pub' && row(w1.id).st === 'plan', '3.200.0 공지를 사람으로 좁힘: 호출한 사람만 공지되고 같은 시각의 다른 작성 중 근무는 그대로', [q1, w1, q0, q2, w2, row(b7.id).st, row(w1.id).st]); }
  /* GPT PR 15 필수: 다른 승무원의 rs 는 본인 · 담당자에게만 / 페어링 수정에서 개별 출근 보존 / 실적 입력에 늦춘 줄 포함 */
  { const two2 = await mkPair({ code: 'OC4', kind: 'flt', s: at(d + 5, 9), e: at(d + 5, 19), acType: 'A333', base: 'ICN', need: { CAP: 2, FO: 1 }, legs: [{ fl: 'VL921', dep: at(d + 5, 10), arr: at(d + 5, 13), from: 'ICN', to: 'NRT' }, { fl: 'VL922', dep: at(d + 5, 15), arr: at(d + 5, 18, 30), from: 'NRT', to: 'ICN' }] }), sb4 = await mkPair({ code: 'OCU', kind: 'hsb', s: at(d + 5, 8), e: at(d + 5, 16), base: 'ICN', need: { CAP: 1 }, legs: [] });
    const [m1, n1a] = await asg(CS, two2, RA, 'CAP'), [m2, n2] = await asg(CS, sb4, RB, 'CAP'), rs4 = at(d + 5, 11), [m3, n3] = await asg(CS, two2, RB, 'CAP', { sby: n2.id, rs: rs4 }); await call(CS, 'POST', 'crew/publish', { from: at(d + 5, 0), to: at(d + 6, 0) });
    const see = async U => { const [, g] = await call(U, 'GET', `crew/pairs?from=${at(d + 5, 0)}&to=${at(d + 6, 0)}`); return (((g.rows || []).find(x => x.id === two2) || {}).crew || []).map(c => [c.uid === RB.id ? 'B' : 'A', c.rs || 0]); };
    const vA = await see(RA), vB = await see(RB), vS = await see(CS);
    ck(m1 === 200 && m3 === 200 && vA.length === 2 && vA.every(x => x[1] === 0) && vB.some(x => x[0] === 'B' && x[1] === rs4) && vS.some(x => x[0] === 'B' && x[1] === rs4), 'PR15 다른 승무원의 늦춘 출근 시각은 같은 편 승무원에게 보이지 않음(본인 · 담당자만)', [vA, vB, vS]);
    const cur = pair(two2), body = x => Object.assign({ code: cur.code, kind: 'flt', s: cur.s, e: cur.e, acType: 'A333', base: 'ICN', need: { CAP: 2, FO: 1 }, legs: JSON.parse(cur.legs), rev: pair(two2).rev }, x);
    const [e1, f1] = await call(CS, 'POST', 'crew/pairs/' + two2, body({ code: 'OC4X' })), s1 = row(n3.id).s, [e2, f2] = await call(CS, 'POST', 'crew/pairs/' + two2, body({ code: 'OC4X', s: at(d + 5, 9, 30) })), s2 = row(n3.id).s, sA = row(n1a.id).s;
    ck(e1 === 200 && s1 === rs4 && e2 === 200 && s2 === rs4 && sA === at(d + 5, 9, 30), 'PR15 페어링 수정(이름만 · 출근 30분 변경)에서 대기 호출한 사람의 출근 시각은 그대로, 다른 사람은 새 시각', [e1, f1, s1 - rs4, e2, f2, s2 - rs4, sA]);
    const [e3, f3] = await call(CS, 'POST', 'crew/pairs/' + two2, body({ code: 'OC4X', s: at(d + 5, 11, 30), legs: [{ fl: 'VL921', dep: at(d + 5, 12), arr: at(d + 5, 15), from: 'ICN', to: 'NRT' }, { fl: 'VL922', dep: at(d + 5, 16), arr: at(d + 5, 18, 30), from: 'NRT', to: 'ICN' }] }));
    ck(e3 === 200 && row(n3.id).s === at(d + 5, 11, 30) && row(n1a.id).s === at(d + 5, 11, 30), 'PR15 새 출근 시각이 늦춘 시각보다 뒤면 모두 새 시각', [e3, f3, row(n3.id).s]); }
  { /* 실적 입력: 지난 근무에 대기 호출 줄을 두고 실적 저장 — 두 사람 모두 운항 완료, 호출한 사람의 실제 출근은 늦춘 시각 */
    const dd = -1, old = await mkPair({ code: 'OC5', kind: 'flt', s: at(dd, 9) - 3 * D, e: at(dd, 15) - 3 * D, acType: 'A333', base: 'ICN', need: { CAP: 2, FO: 1 }, legs: [{ fl: 'VL931', dep: at(dd, 10) - 3 * D, arr: at(dd, 11, 30) - 3 * D, from: 'ICN', to: 'CJU' }, { fl: 'VL932', dep: at(dd, 13) - 3 * D, arr: at(dd, 14, 30) - 3 * D, from: 'CJU', to: 'ICN' }] }).catch(e => String(e));
    if (typeof old === 'string' && /Error/.test(old)) ck(false, 'PR15 지난 날짜 페어링 등록', old);
    else { const P0 = pair(old), [u1, v1] = await asg(CS, old, RA, 'CAP'), [u2, v2] = await asg(CS, old, RC, 'CAP'); const rs5 = P0.s + 30 * 60e3; sq.prepare(`UPDATE wk_duties SET st='pub', s=? WHERE id=?`).run(rs5, v2.id); sq.prepare(`UPDATE wk_duties SET st='pub' WHERE id=?`).run(v1.id);
      const L = JSON.parse(P0.legs), [u3, v3] = await call(CS, 'POST', `crew/pairs/${old}/actual`, { as: P0.s, ae: P0.e, legs: L.map(l => ({ adep: l.dep, aarr: l.arr })) }), ra = row(v1.id), rc = row(v2.id);
      ck(u1 === 200 && u2 === 200 && u3 === 200 && ra.st === 'done' && rc.st === 'done' && ra.as_t === P0.s && rc.as_t === rs5 && rc.ae_t === P0.e, 'PR15 실적 입력: 늦춘 출근 줄도 운항 완료가 되고 실제 출근은 늦춘 시각', [u1, v1, u2, v2, u3, v3, ra.st, rc.st, rc.as_t - rs5]);
      const [u4, v4] = await call(CS, 'POST', `crew/pairs/${old}/actual`, { as: P0.s, ae: P0.e, legs: L.map((l, i) => ({ adep: i ? l.dep : P0.s + 20 * 60e3, aarr: l.arr })) });
      ck(u4 === 200 && row(v2.id).as_t === P0.s && row(v2.id).as_t < P0.s + 20 * 60e3, 'PR15 재확인: 실제 첫 출발이 늦춘 출근보다 빠르면 입력한 출근 시각을 씀(출발 후 출근으로 저장하지 않음)', [u4, v4, row(v2.id).as_t - P0.s]); } }
  /* 규정 점검은 늦춘 시각으로: 앞 근무가 23:00에 끝나 휴식 10시간이 필요한 사람 — 08:00 출근이면 휴식 부족으로 거절, 09:30 출근이면 통과 */
  const two = (code, dd, s, l, e) => ({ code, kind: 'flt', s: at(dd, s), e: at(dd, e), acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: 'VL' + code, dep: at(dd, l), arr: at(dd, l + 1, 30), from: 'ICN', to: 'CJU' }, { fl: 'VL' + code + 'R', dep: at(dd, l + 3), arr: at(dd, l + 4, 30), from: 'CJU', to: 'ICN' }] });
  const pv = await mkPair(two('905', d + 1, 17, 18, 23)), lg = await mkPair(two('907', d + 2, 8, 12, 17)), s2 = await mkPair({ code: 'OCT', kind: 'hsb', s: at(d + 2, 7), e: at(d + 2, 16), base: 'ICN', need: { CAP: 1 }, legs: [] });
  const [h0] = await asg(CS, pv, RC, 'CAP'), [h1, k1] = await asg(CS, s2, RC, 'CAP'), [h2, k2] = await asg(CS, lg, RC, 'CAP', { sby: k1.id }), [h3, k3] = await asg(CS, lg, RC, 'CAP', { sby: k1.id, rs: at(d + 2, 9, 30) });
  ck(h0 === 200 && h1 === 200 && h2 === 409 && (k2.findings || []).some(x => x.code === 'FC_REST') && h3 === 200 && row(k3.id).s === at(d + 2, 9, 30), '3.200.0 규정 점검은 늦춘 출근 시각으로(계획 출근이면 휴식 부족으로 거절, 늦추면 통과)', [h0, h1, k1, h2, k2, h3, k3]); }
/* ═══ 3.201.0 GPT 전체 검수 필수 1 · 2 · 3 · 4 ═══ */
{ const XA = await mkUser('xa', '기장 가', '운항팀'), XB = await mkUser('xb', '기장 나', '운항팀');
  for (const U of [XA, XB]) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CAP','["A333"]',?)`).run(U.id, Date.now()); }
  const d = 80, one = (code, dd, h0, hrs) => ({ code, kind: 'flt', s: at(dd, h0), e: at(dd, h0 + hrs + 2), acType: 'A333', base: 'ICN', need: { CAP: 1 }, legs: [{ fl: 'VL' + code, dep: at(dd, h0 + 1), arr: at(dd, h0 + 1 + hrs / 2), from: 'ICN', to: 'CJU' }, { fl: 'VL' + code + 'R', dep: at(dd, h0 + 1 + hrs / 2, 40), arr: at(dd, h0 + 1 + hrs, 40), from: 'CJU', to: 'ICN' }] });
  /* 필수 4: 편성과 자리 수 */
  const [c1, e1] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(one('941', d, 8, 4), { comp: 'C2F2' })] }), [c2, e2] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(one('942', d, 8, 4), { need: { CAP: 2, FO: 3 } })] }), [c3, e3] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(one('943', d, 8, 4), { need: { CAP: 1, FO: 1 }, comp: 'C1F1' })] });
  ck(c1 === 400 && /필요 인원/.test(JSON.stringify(e1)) && c2 === 400 && /규정표에 없는/.test(JSON.stringify(e2)) && c3 === 200 && pair(e3.ids[0]).comp === 'C1F1', '필수 4: 자리 수와 다른 운항 편성 · 규정표에 없는 조합(C2F3)은 등록 거절, 맞으면 등록', [c1, e1, c2, e2, c3]);
  { const [c4, e4] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(one('944', d, 8, 4), { need: { CAP: 2, FO: 2 }, comp: 'C1F1' })] }), [c5] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(one('945', d, 8, 4), { need: { CAP: 1, FO: 1 }, comp: 'C1F1E1' })] });
    ck(c4 === 200 && pair(e4.ids[0]).comp === 'C1F1' && c5 === 400, 'PR16: 자리 수보다 적은 편성(증원 로테이션의 짧은 근무)은 등록됨 · 자리에 없는 기관사 편성은 거절', [c4, e4, c5]);
    const [, g0] = await call(CS, 'GET', 'crew/cfg'), sigN = JSON.stringify([g0.set.auto, g0.set.rules, g0.fill]), sigO = JSON.stringify(g0.set.auto), P = sig => call(CS, 'POST', 'crew/pairs', { cfgSig: sig, rows: [one('94' + Math.floor(Math.random() * 1e6), d + 20, 8, 4)] });
    const [z1] = await P(sigN), [z2] = await P(sigO), [z3] = await P(JSON.stringify([g0.set.auto, { fc: { x: 1 } }, g0.fill]));
    ck(z1 === 200 && z2 === 200 && z3 === 409, 'PR16: 설정 서명 — 새 형식 · 옛 형식 모두 통과, 규정 값이 다르면 409', [z1, z2, z3]); }
  { const pid = e3.ids[0], cur = pair(pid), [m1, m2] = await call(CS, 'POST', 'crew/pairs/' + pid, { code: cur.code, kind: 'flt', s: cur.s, e: cur.e, comp: 'C2F2', acType: 'A333', base: 'ICN', need: { CAP: 1, FO: 1 }, legs: JSON.parse(cur.legs), rev: cur.rev });
    ck(m1 === 400 && pair(pid).comp === 'C1F1', '필수 4: 페어링 수정에서도 자리 수와 다른 편성은 거절', [m1, m2]); }
  /* 필수 2: 근무 교환으로 보직자 월 한도를 넘기지 못함 */
  sq.prepare(`UPDATE cr_crew SET cap=2 WHERE uid=?`).run(XB.id);
  const f4 = await mkPair(one('951', d + 1, 8, 4)), [d1] = await asg(CS, f4, XB, 'CAP'), [d2, k2] = await asg(CS, f4, XA, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(d + 1, 0), to: at(d + 2, 0) });
  const [w1, j1] = await sw(XA, { mine: k2.id, to: XB.id }); let w2 = 0, w3 = 0, j3 = null; if (w1 === 200) { [w2] = await swAct(XB, j1.id, 'accept'); [w3, j3] = await swAct(CS, j1.id, 'ok'); }
  ck(d1 === 409 && d2 === 200 && (w1 === 409 || w2 === 409 || w3 === 409) && row(k2.id).uid === XA.id && n1(`SELECT COUNT(*) n FROM wk_duties WHERE uid=? AND ref=? AND st<>'cancel'`, XB.id, f4) === 0, '필수 2: 월 한도 2시간인 직원에게 4시간 근무 — 직접 배정도 교환(양도)도 거절, 근무는 원래 직원에게 그대로', [d1, d2, w1, j1, w2, w3, j3]);
  /* 한도 이내이면 교환이 됨 */
  sq.prepare(`UPDATE cr_crew SET cap=10 WHERE uid=?`).run(XB.id); const [w4, j4] = await sw(XA, { mine: k2.id, to: XB.id }), [w5] = w4 === 200 ? await swAct(XB, j4.id, 'accept') : [0], [w6, j6] = w4 === 200 ? await swAct(CS, j4.id, 'ok') : [0];
  ck(w4 === 200 && w5 === 200 && w6 === 200 && row(k2.id).uid === XB.id, '필수 2: 한도 이내이면 교환 승인', [w4, j4, w5, w6, j6]); sq.prepare(`UPDATE cr_crew SET cap=0 WHERE uid=?`).run(XB.id);
  /* 필수 3: 배정 뒤 필수 교육이 생겨 미이수가 되면 확정하지 않음 → 해제하면 확정 */
  const f5 = await mkPair(one('961', d + 3, 8, 4)), [g1, h1] = await asg(CS, f5, XA, 'CAP'), [t1, tc] = await call(MK, 'POST', 'trn/courses', { nm: '특수 공항 교육', cat: 'qual', valid_m: 12, hours: 2, tgt: { jobs: ['fc'] }, crew: 1 });
  const [p1, q1] = await call(CS, 'POST', 'crew/publish', { from: at(d + 3, 0), to: at(d + 4, 0) });
  ck(g1 === 200 && t1 === 200 && p1 === 409 && q1.n >= 1 && (q1.blocked || []).some(x => x.id === h1.id && /교육 미이수/.test(x.why) && x.nm === '기장 가') && row(h1.id).st === 'plan', '필수 3: 배정 뒤 필수 교육 미이수가 되면 확정을 멈추고 목록을 돌려줌(근무는 작성 중 그대로)', [p1, q1]);
  await call(MK, 'POST', `trn/courses/${tc.id}/del`, {}); const [p2, q2] = await call(CS, 'POST', 'crew/publish', { from: at(d + 3, 0), to: at(d + 4, 0) });
  ck(p2 === 200 && q2.n >= 1 && row(h1.id).st === 'pub', '필수 3: 사유가 없어지면 확정', [p2, q2]);
  /* 필수 1: 기간 안에 다른 페어링이 3,001건 있어도 본인 근무가 보임 · 전체 조회는 이어 받기 */
  const f6 = await mkPair(one('971', d + 9, 8, 4)), [y1, z1] = await asg(CS, f6, XA, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(d + 9, 0), to: at(d + 10, 0) });
  { const ins = sq.prepare(`INSERT INTO cr_pairs(id, code, kind, s, e, st, ym, need, base) VALUES(?,?,'gnd',?,?,'open','2099-01','{}','ICN')`); sq.exec('BEGIN'); for (let i = 0; i < 3001; i++) ins.run('cpz' + String(i).padStart(5, '0'), 'Z' + i, at(d + 5, 0) + i * 1000, at(d + 5, 1) + i * 1000); sq.exec('COMMIT'); }
  const rng = `from=${at(d + 4, 0)}&to=${at(d + 12, 0)}`, [o1, r1] = await call(XA, 'GET', 'crew/pairs?' + rng), [o2, r2] = await call(XA, 'GET', 'crew/pairs?mine=1&' + rng);
  ck(o1 === 200 && r1.rows.length === 1 && r1.rows[0].id === f6 && o2 === 200 && r2.rows.length === 1 && r1.rows[0].crew.some(c => c.uid === XA.id), '필수 1: 앞에 페어링 3,001건이 있어도 본인의 확정 근무가 조회됨', [o1, r1.rows.length, o2, r2.rows.length]);
  let all = [], after = '', pg = 0; for (; pg < 5; pg++) { const [, r] = await call(CS, 'GET', `crew/pairs?${rng}&after=${encodeURIComponent(after)}`); all = all.concat(r.rows); after = r.next; if (!after) break; }
  const [o3, r3] = await call(CS, 'GET', 'crew/pairs?mine=1&' + rng);
  ck(pg === 1 && all.length >= 3002 && new Set(all.map(x => x.id)).size === all.length && all.filter(x => x.id.startsWith('cpz')).length === 3001 && all.some(x => x.id === f6 && x.crew.some(c => c.uid === XA.id)) && o3 === 200 && r3.rows.length === 0, '필수 1: 담당자의 전체 조회는 3,000건씩 이어 받아 빠짐 · 중복 없이 모두, 담당자가 mine=1로 부르면 본인 근무만', [pg, all.length, r3.rows.length]);
  sq.exec(`DELETE FROM cr_pairs WHERE id LIKE 'cpz%'`); }
/* ═══ 3.202.0 자격 요건 관리(필수 7) · 구간 기종(필수 8) ═══ */
{ const QA = await mkUser('qa', '기장 자격', '운항팀'), QB = await mkUser('qb', '기장 무자격', '운항팀'), QC = await mkUser('qc', '기장 만료', '운항팀'), QF = await mkUser('qf', '부기장 자격', '운항팀');
  for (const [U, r] of [[QA, 'CAP'], [QB, 'CAP'], [QC, 'CAP'], [QF, 'FO']]) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,'["A333"]',?)`).run(U.id, r, Date.now()); }
  const d = 100, ymd = ms => new Date(ms + 9 * H).toISOString().slice(0, 10), T0 = Date.now();
  sq.prepare(`INSERT INTO trn_qs(id, nm, u) VALUES('qsE','ETOPS',?)`).run(T0); sq.prepare(`INSERT INTO trn_qs(id, nm, u) VALUES('qsL','저시정 운항(CAT II)',?)`).run(T0);
  const qp = (U, q, st, exp) => sq.prepare(`INSERT INTO trn_qp(id, qid, uid, st, s_d, ok_d, exp, u) VALUES(?,?,?,?,?,?,?,?)`).run('qp' + U.id + q, q, U.id, st, '2026-01-01', st === 'ok' ? '2026-02-01' : '', exp, T0);
  qp(QA, 'qsE', 'ok', ''); qp(QF, 'qsE', 'ok', ymd(at(d + 30, 0))); qp(QC, 'qsE', 'ok', ymd(at(d - 1, 0))); qp(QB, 'qsE', 'train', ''); qp(QF, 'qsL', 'ok', '');
  const lax = (code, dd, to) => ({ code, kind: 'flt', s: at(dd, 8), e: at(dd, 14), acType: 'A333', base: 'ICN', need: { CAP: 1, FO: 1 }, legs: [{ fl: 'VL' + code, dep: at(dd, 9), arr: at(dd, 11), from: 'ICN', to, ty: 'A333' }, { fl: 'VL' + code + 'R', dep: at(dd, 12), arr: at(dd, 13, 30), from: to, to: 'ICN', ty: 'A333' }] });
  const R1 = { id: 'rq1', nm: '미주 ETOPS', q: 'qsE', pos: ['CAP', 'FO'], mode: 'all', ap: [], rt: ['ICN-LAX', 'LAX-ICN'], ty: [], on: 1 }, R2 = { id: 'rq2', nm: '저시정 공항', q: 'qsL', pos: ['CAP', 'FO'], mode: 'one', ap: ['KWJ'], rt: [], ty: [], on: 1 };
  const [s0] = await call(CS, 'POST', 'crew/cfg', { reqs: [R1] }), [s1, b1] = await call(MK, 'POST', 'crew/cfg', { reqs: [Object.assign({}, R1, { q: 'nope' })] }), [s2] = await call(MK, 'POST', 'crew/cfg', { reqs: [Object.assign({}, R1, { rt: ['ICNLAX'] })] }), [s3] = await call(MK, 'POST', 'crew/cfg', { reqs: [Object.assign({}, R1, { pos: [] })] }), [s4] = await call(MK, 'POST', 'crew/cfg', { reqs: [R1, R1] }), [s5] = await call(MK, 'POST', 'crew/cfg', { reqs: [Object.assign({ x: 1 }, R1)] });
  const [s6] = await call(MK, 'POST', 'crew/cfg', { reqs: [R1, R2] }), [, g0] = await call(CS, 'GET', 'crew/cfg');
  ck(s0 === 404 && s1 === 400 && /자격을 선택/.test(b1.err) && s2 === 400 && s3 === 400 && s4 === 400 && s5 === 400 && s6 === 200 && g0.set.reqs.length === 2 && g0.quals.some(x => x.id === 'qsE' && x.nm === 'ETOPS') && Object.keys(g0.set.auto || {}).length >= 0, '조건표 저장: 설정 권한만 · 없는 자격 · 노선 모양 · 자리 없음 · 번호 겹침 · 모르는 항목 거절, 저장하면 조회에 자격 목록과 함께', [s0, s1, b1, s2, s3, s4, s5, s6]);
  const [, pp] = await call(CS, 'GET', 'crew/people'), qOf = U => (pp.rows.find(x => x.uid === U.id) || {}).q;
  ck(JSON.stringify(qOf(QA)) === JSON.stringify([['qsE', 0]]) && (qOf(QB) || []).length === 0 && qOf(QF).length === 2 && qOf(QF).find(x => x[0] === 'qsE')[1] > at(d + 30, 0) && qOf(QF).find(x => x[0] === 'qsE')[1] < at(d + 31, 0), '명부 조회에 직원별 자격(취득만 · 만료일은 그 날 끝까지)', [qOf(QA), qOf(QB), qOf(QF)]);
  /* 배정: 자격 없음 · 교육 중 · 만료는 거절, 자격 있으면 배정. 조건에 안 맞는 노선은 누구나 */
  const f1 = await mkPair(lax('981', d, 'LAX')), f2 = await mkPair(lax('982', d, 'NRT'));
  const [a1, c1] = await asg(CS, f1, QB, 'CAP'), [a2, c2] = await asg(CS, f1, QC, 'CAP'), [a3, c3] = await asg(CS, f2, QB, 'CAP'), [a4, c4] = await asg(CS, f1, QA, 'CAP'), [a5, c5] = await asg(CS, f1, QF, 'FO');
  ck(a1 === 409 && /필요한 자격\(ETOPS\)/.test(c1.err) && a2 === 409 && a3 === 200 && a4 === 200 && a5 === 200, '배정: 조건에 맞는 편은 자격이 없거나 교육 중 · 만료면 거절, 자격이 있으면 배정. 다른 노선은 그대로', [a1, c1, a2, c2, a3, a4, c4, a5, c5]);
  /* 만료일 뒤의 근무는 거절 */
  const f3 = await mkPair(lax('983', d + 40, 'LAX')), [a6, c6] = await asg(CS, f3, QF, 'FO'), [a7] = await asg(CS, f3, QA, 'CAP');
  ck(a6 === 409 && /만료/.test(c6.err) && a7 === 200, '배정: 근무가 끝나기 전에 만료되는 자격은 거절', [a6, c6, a7]);
  /* 후보 목록: 자격 없는 직원은 나오지 않음 */
  { const f4 = await mkPair(lax('984', d + 2, 'LAX')), [, cd] = await call(CS, 'GET', `crew/cand?pair=${f4}&pos=CAP`), ids = (cd.rows || []).map(x => x.uid);
    ck(ids.includes(QA.id) && !ids.includes(QB.id) && !ids.includes(QC.id), '후보 목록: 조건에 맞는 자격이 있는 직원만', ids.length); }
  /* 교환: 자격 없는 직원에게 양도할 수 없음 */
  { await call(CS, 'POST', 'crew/publish', { from: at(d, 0), to: at(d + 1, 0) }); const [w1, j1] = await sw(QA, { mine: c4.id, to: QB.id }); let w2 = 0, w3 = 0; if (w1 === 200) { [w2] = await swAct(QB, j1.id, 'accept'); if (w2 === 200) [w3] = await swAct(CS, j1.id, 'ok'); }
    ck((w1 === 400 || w1 === 409 || w2 === 400 || w2 === 409 || w3 === 400 || w3 === 409) && row(c4.id).uid === QA.id, '교환: 자격 없는 직원에게는 양도되지 않음', [w1, j1, w2, w3]); }
  /* 확정: 배정 뒤 자격이 정지되면 확정하지 않음 */
  { const f5 = await mkPair(lax('985', d + 5, 'LAX')), [e1, h1] = await asg(CS, f5, QA, 'CAP'); sq.prepare(`UPDATE trn_qp SET st='sus' WHERE uid=? AND qid='qsE'`).run(QA.id);
    const [p1, q1] = await call(CS, 'POST', 'crew/publish', { from: at(d + 5, 0), to: at(d + 6, 0) }); sq.prepare(`UPDATE trn_qp SET st='ok' WHERE uid=? AND qid='qsE'`).run(QA.id); const [p2] = await call(CS, 'POST', 'crew/publish', { from: at(d + 5, 0), to: at(d + 6, 0) });
    ck(e1 === 200 && p1 === 409 && (q1.blocked || []).some(x => x.id === h1.id && /자격 없음/.test(x.why)) && p2 === 200 && row(h1.id).st === 'pub', '확정: 배정 뒤 자격이 정지되면 확정하지 않고 목록, 다시 취득이면 확정', [p1, q1, p2]); }
  /* 「한 명 이상」 조건: 배정은 되지만 그 자격이 있는 직원이 없으면 확정하지 않음 */
  { const kw = (code, dd) => Object.assign(lax(code, dd, 'KWJ')), f6 = await mkPair(kw('986', d + 7)), [e1, h1] = await asg(CS, f6, QA, 'CAP'), [p1, q1] = await call(CS, 'POST', 'crew/publish', { from: at(d + 7, 0), to: at(d + 8, 0) }), [e2] = await asg(CS, f6, QF, 'FO'), [p2, q2] = await call(CS, 'POST', 'crew/publish', { from: at(d + 7, 0), to: at(d + 8, 0) });
    ck(e1 === 200 && p1 === 409 && (q1.blocked || []).some(x => /1명 이상/.test(x.why)) && e2 === 200 && p2 === 200 && row(h1.id).st === 'pub', '「한 명 이상」 조건: 자격 있는 직원이 없으면 확정하지 않음 → 자격 있는 부기장을 넣으면 확정', [p1, q1, e2, p2, q2]); }
  /* 설정 서명: 조건표가 있으면 조건표까지 맞아야 함 */
  { const [, g] = await call(CS, 'GET', 'crew/cfg'), P = sig => call(CS, 'POST', 'crew/pairs', { cfgSig: sig, rows: [lax('99' + Math.floor(Math.random() * 1e5), d + 60, 'NRT')] }), [z1] = await P(JSON.stringify([g.set.auto, g.set.rules, g.fill, g.set.reqs])), [z2] = await P(JSON.stringify([g.set.auto, g.set.rules, g.fill])), [z3] = await P(JSON.stringify([g.set.auto, g.set.rules, g.fill, []]));
    ck(z1 === 200 && z2 === 409 && z3 === 409, '설정 서명: 조건표가 변경되었으면 옛 미리 보기의 저장은 409', [z1, z2, z3]); }
  /* 필수 8: 구간 기종이 저장되고 조회에 나옴 */
  { const [, g] = await call(CS, 'GET', `crew/pairs?from=${at(d, 0)}&to=${at(d + 1, 0)}`), pr = (g.rows || []).find(x => x.id === f1), [m1] = await call(CS, 'POST', 'crew/pairs', { rows: [Object.assign(lax('987', d + 9, 'NRT'), { legs: [{ fl: 'VL987', dep: at(d + 9, 9), arr: at(d + 9, 11), from: 'ICN', to: 'NRT', ty: 'b7<script>' }] })] });
    ck(pr && pr.legs.every(l => l.ty === 'A333') && m1 === 200 && !JSON.parse(sq.prepare(`SELECT legs FROM cr_pairs WHERE code='987'`).get().legs)[0].ty, '필수 8: 구간마다 기종을 저장 · 모양이 다른 값은 저장하지 않음', [pr && pr.legs, m1]); }
  /* GPT PR 17: 「한 명 이상」 조건 — 확정은 이미 확정된 직원 + 지금 확정하는 직원만 셈 · 교환 뒤에도 조건이 남아야 함 */
  { const QG = await mkUser('qg', '부기장 저시정 없음', '운항팀'), QH = await mkUser('qh', '부기장 저시정 있음', '운항팀');
    for (const U of [QG, QH]) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'FO','["A333"]',?)`).run(U.id, Date.now()); } qp(QH, 'qsL', 'ok', '');
    const pb = (dd, uids) => call(CS, 'POST', 'crew/publish', Object.assign({ from: at(dd, 0), to: at(dd + 1, 0) }, uids ? { uids } : {}));
    const g1 = await mkPair(lax('988', d + 14, 'KWJ')), [, h1] = await asg(CS, g1, QA, 'CAP'), [, h2] = await asg(CS, g1, QF, 'FO'), [p1, q1] = await pb(d + 14, [QA.id]), st1 = [row(h1.id).st, row(h2.id).st], [p2] = await pb(d + 14, [QF.id]), [p3] = await pb(d + 14, [QA.id]);
    ck(p1 === 409 && (q1.blocked || []).some(x => /1명 이상/.test(x.why)) && st1.join() === 'plan,plan' && p2 === 200 && p3 === 200 && row(h1.id).st === 'pub' && row(h2.id).st === 'pub', '「한 명 이상」 조건: 자격 없는 기장만 골라 확정하면 거절(작성 중인 부기장은 세지 않음) → 자격 있는 부기장을 먼저 확정하면 기장도 확정', [p1, q1, st1, p2, p3]);
    const g2 = await mkPair(lax('989', d + 16, 'KWJ')), [, k1] = await asg(CS, g2, QA, 'CAP'), [, k2] = await asg(CS, g2, QF, 'FO'), [p4] = await pb(d + 16);
    const [w1, j1] = await sw(QF, { mine: k2.id, to: QG.id }), [w2, j2] = await sw(QF, { mine: k2.id, to: QH.id }), [w3] = w2 === 200 ? await swAct(QH, j2.id, 'accept') : [0], [w4, j4] = w3 === 200 ? await swAct(CS, j2.id, 'ok') : [0];
    ck(p4 === 200 && w1 === 409 && /1명 이상/.test(j1.err) && w2 === 200 && w3 === 200 && w4 === 200 && row(k2.id).uid === QH.id, '교환: 혼자 자격을 가진 직원이 자격 없는 직원에게 양도하면 거절 · 자격 있는 직원에게는 양도', [p4, w1, j1, w2, j2, w3, w4, j4]);
  }
  /* GPT PR 17 재확인: 확정된 근무를 「1명 이상」 조건이 적용되는 공항으로 변경 — 확정 승무원 중 보유자가 없으면 저장하지 않음, 보유자가 있으면 저장 */
  { const e1 = await mkPair(lax('991', d + 20, 'NRT')), [, n1] = await asg(CS, e1, QB, 'CAP'); await call(CS, 'POST', 'crew/publish', { from: at(d + 20, 0), to: at(d + 21, 0) });
    const [u1, v1] = await call(CS, 'POST', 'crew/pairs/' + e1, Object.assign(lax('991', d + 20, 'KWJ'), { rev: pair(e1).rev })), lg1 = JSON.parse(pair(e1).legs)[0].to;
    const [, n2] = await asg(CS, e1, QF, 'FO'); await call(CS, 'POST', 'crew/publish', { from: at(d + 20, 0), to: at(d + 21, 0) }); const [u2, v2] = await call(CS, 'POST', 'crew/pairs/' + e1, Object.assign(lax('991', d + 20, 'KWJ'), { rev: pair(e1).rev }));
    ck(row(n1.id).st === 'pub' && u1 === 409 && /1명 이상/.test(v1.err) && lg1 === 'NRT' && row(n2.id).st === 'pub' && u2 === 200 && JSON.parse(pair(e1).legs)[0].to === 'KWJ', '페어링 수정: 확정 승무원 중 자격 보유자가 없으면 「1명 이상」 조건이 적용되는 공항으로 변경할 수 없음 · 보유자가 확정되어 있으면 변경', [u1, v1, lg1, u2, v2]); }
  /* 3.203.0: 확정된 후 자격이 정지된 직원은 「편성 필요」의 교체 목록(hrconf)에 · 다시 취득이면 사라짐(앞으로 31일) */
  { const e1 = await mkPair(lax('971', 12, 'LAX')), [st0, n1] = await asg(CS, e1, QA, 'CAP'), [p1] = await call(CS, 'POST', 'crew/publish', { from: at(12, 0), to: at(13, 0) }), L = async () => ((await call(CS, 'GET', 'crew/hrconf'))[1].rows || []).filter(x => x.id === n1.id), b0 = await L();
    sq.prepare(`UPDATE trn_qp SET st='sus' WHERE uid=? AND qid='qsE'`).run(QA.id); const b1 = await L(); sq.prepare(`UPDATE trn_qp SET st='ok' WHERE uid=? AND qid='qsE'`).run(QA.id); const b2 = await L();
    ck(st0 === 200 && p1 === 200 && b0.length === 0 && b1.length === 1 && b1[0].q === 1 && /자격 없음 · 만료\(ETOPS\)/.test(b1[0].why) && b2.length === 0, '확정된 후 자격이 정지되면 교체 목록에 나오고 다시 취득하면 사라짐', [st0, n1, p1, b0, b1, b2]); }
  const [s9] = await call(MK, 'POST', 'crew/cfg', { reqs: [] }), [a9] = await asg(CS, f1, QB, 'CAP', { replace: c4.id });
  ck(s9 === 200 && (a9 === 200 || a9 === 409), '조건표를 비우면 자격 조건 없이 배정 판정(규정 점검만)', [s9, a9]); }
/* ═══ 3.203.0 좌석(필수 5) · 증원 편성 실제 인원(필수 4) ═══ */
{ const S1 = await mkUser('s31', '기장 갑', '운항팀'), S2 = await mkUser('s32', '기장 을', '운항팀'), F1 = await mkUser('s33', '부기장 갑', '운항팀'), F2 = await mkUser('s34', '부기장 을', '운항팀'), d = 150, H1 = 3600e3;
  for (const [U, r] of [[S1, 'CAP'], [S2, 'CAP'], [F1, 'FO'], [F2, 'FO']]) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'fc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,?,'["A333"]',?)`).run(U.id, r, Date.now()); }
  /* 좌석만 변경된 수정은 근무 변경이 아님 — 자리 수는 늘고 확정된 승무원의 확인 상태 · 원래 시각은 그대로 */
  const P0 = (seat, cc) => ({ code: 'S-1', kind: 'flt', s: at(d, 8), e: at(d, 12), acType: 'A333', base: 'ICN', need: Object.assign({ CAP: 1, FO: 1, PUR: 1 }, { CC: cc }), legs: [{ fl: 'VL901', dep: at(d, 9), arr: at(d, 11), from: 'ICN', to: 'NRT', k: 'VL901|x|ICN', ty: 'A333', seat }] });
  const a1 = await mkPair(P0(189, 3)), [x1, y1] = await asg(CS, a1, S1, 'CAP'), [x2] = await call(CS, 'POST', 'crew/publish', { from: at(d, 0), to: at(d + 1, 0) }); sq.prepare(`UPDATE wk_duties SET ack_t=77 WHERE id=?`).run(y1.id);
  const nc0 = sq.prepare(`SELECT COUNT(*) n FROM cr_chg WHERE wid=?`).get(y1.id).n, [x3, y3] = await call(CS, 'POST', 'crew/pairs/' + a1, Object.assign(P0(301, 6), { rev: pair(a1).rev })), pr = pair(a1);
  ck(x1 === 200 && x2 === 200 && x3 === 200 && JSON.parse(pr.legs)[0].seat === 301 && JSON.parse(pr.need).CC === 6 && row(y1.id).ack_t === 77 && row(y1.id).o_s === 0 && sq.prepare(`SELECT COUNT(*) n FROM cr_chg WHERE wid=?`).get(y1.id).n === nc0, '좌석 · 객실 자리만 변경: 저장되고 확정된 승무원의 확인 상태는 그대로', [x1, x2, x3, y3, row(y1.id).ack_t]);
  { const [z] = await call(CS, 'POST', 'crew/pairs/' + a1, Object.assign(P0(-5, 6), { rev: pr.rev })), l = JSON.parse(pair(a1).legs)[0]; ck(z === 200 && l.seat === undefined, '좌석 값이 올바르지 않으면 저장하지 않음', [z, l]); }
  /* 증원 편성: 승무 11시간(2인 편성 한도 초과)에 기장 2 · 부기장 2 필요 — 덜 찬 채로는 확정하지 않음, 채우면 확정. 짧은 근무는 덜 차도 확정 */
  const L0 = (code, dd, h) => ({ code, kind: 'flt', s: at(dd, 8), e: at(dd, 10 + h), acType: 'A333', restCls: 1, base: 'ICN', need: { CAP: 2, FO: 2 }, legs: [{ fl: 'VL' + code.slice(-3), dep: at(dd, 9), arr: at(dd, 9 + h), from: 'ICN', to: h > 5 ? 'LAX' : 'NRT' }] }), pb = (dd, o) => call(CS, 'POST', 'crew/publish', Object.assign({ from: at(dd, 0), to: at(dd + 1, 0) }, o || {}));
  const g1 = await mkPair(L0('L-911', d + 5, 11)), [q1, w1] = await asg(CS, g1, S1, 'CAP'), [q2] = await asg(CS, g1, F1, 'FO'), [q3, w3] = await pb(d + 5), stA = row(w1.id).st;
  ck(q1 === 200 && q2 === 200 && q3 === 409 && (w3.blocked || []).some(x => x.code === 'L-911' && /증원 편성 인원 부족\(필요 기장 2명 · 부기장 2명, 현재 기장 1명 · 부기장 1명\)/.test(x.why)) && (w3.blocked || []).length === 1 && stA === 'plan', '증원 편성: 기장 1 · 부기장 1만 배정된 장거리 근무는 확정하지 않음', [q1, w1, q2, q3, w3]);
  const [q4] = await asg(CS, g1, S2, 'CAP'), [q5] = await asg(CS, g1, F2, 'FO'), [q6, w6] = await pb(d + 5, { uids: [S1.id] }), [q7, w7] = await pb(d + 5);
  ck(q4 === 200 && q5 === 200 && q6 === 409 && q7 === 200 && row(w1.id).st === 'pub', '증원 편성: 한 사람만 골라 확정하면 지금 확정되는 인원으로 판정 · 네 명을 함께 확정하면 확정', [q4, q5, q6, w6, q7, w7]);
  const g2 = await mkPair(L0('L-912', d + 9, 2)), [q8] = await asg(CS, g2, S1, 'CAP'), [q9] = await asg(CS, g2, F1, 'FO'), [q10, w10] = await pb(d + 9); ck(q8 === 200 && q9 === 200 && q10 === 200, '증원 자리가 비어도 2인 편성 한도 이내의 짧은 근무는 확정', [q8, q9, q10, w10]); }
console.log(`\n== gapi_crew: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
