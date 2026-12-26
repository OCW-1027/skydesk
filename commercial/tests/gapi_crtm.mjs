// 3.134.0 팀 스케줄(crew/team): 부서장은 자기 팀 확정 근무 · 휴가 표시만, 다른 팀 · 작성 중 안 보임, 편성 화면은 crew 3 또는 전사 조회만. 실행: node tests/gapi_crtm.mjs
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_crtm_' + process.pid + '.mjs', SRC = fs.readFileSync(FN, 'utf8'); fs.writeFileSync(tmp, SRC);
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
/* 사람: 객실1팀 팀장 H1(부서장 — 자동 조회 2 · 부서) · 객실1팀 승무원 A1 · A2, 객실2팀 승무원 B1, 객실 스케줄 담당 CB(crew 3 부서 — 편성 화면 유지), 일반 직원 E1 */
const H1 = await mkUser('h1', '객실1팀 팀장', '객실1팀'), A1 = await mkUser('a1', '객실1 하나', '객실1팀'), A2 = await mkUser('a2', '객실1 둘', '객실1팀'), B1 = await mkUser('b1', '객실2 하나', '객실2팀'), CB = await mkUser('cb', '객실 스케줄 담당', '객실1팀'), E1 = await mkUser('e1', '일반 직원', '영업기획팀');
for (const nm of ['객실1팀', '객실2팀', '영업기획팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '객실본부', Date.now());
sq.prepare(`UPDATE depts SET head=? WHERE nm='객실1팀'`).run(H1.id);
for (const [U, job] of [[H1, 'cc'], [A1, 'cc'], [A2, 'cc'], [B1, 'cc']]) sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,?,'ICN','on',?)`).run(U.id, job, Date.now());
[st] = await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CB.id, scope: 'dept' }); if (st !== 200) throw new Error('acl');
const D = 864e5, t0 = Date.now() + D, I = sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, ref, st, ym, note, pos, legs, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?, 'sys', 1, 1)`);
sq.prepare(`INSERT INTO cr_pairs(id, code, kind, s, e, legs, st, ym, rev, t, u) VALUES('pr1','P-101','flt',?,?,?, 'open','2099-01',1,1,1)`).run(t0, t0 + 6 * 36e5, JSON.stringify([{ from: 'ICN', to: 'NRT', dep: t0, arr: t0 + 3 * 36e5, fl: 'TW101' }, { from: 'NRT', to: 'ICN', dep: t0 + 4 * 36e5, arr: t0 + 6 * 36e5, fl: 'TW102' }]));
const LG = JSON.stringify([{ from: 'ICN', to: 'NRT', dep: t0, arr: t0 + 3 * 36e5, fl: 'TW101' }, { from: 'NRT', to: 'ICN', dep: t0 + 4 * 36e5, arr: t0 + 6 * 36e5, fl: 'TW102' }]);
I.run('d1', A1.id, 'flt', t0, t0 + 6 * 36e5, 'crew', 'pr1', 'pub', '2099-01', '', 'CC', LG);   // 확정 — 팀장에게 보임
I.run('d2', A2.id, 'flt', t0, t0 + 6 * 36e5, 'crew', 'pr1', 'plan', '2099-01', '', 'CC', LG); // 작성 중 — 안 보임
I.run('d3', A2.id, 'lv', t0 + D, t0 + 2 * D, 'apv', 'doc1', 'done', '2099-01', '경조 휴가', '', '[]');   // 휴가 — 「휴가」만(사유 없음)
I.run('d4', B1.id, 'asb', t0, t0 + 8 * 36e5, 'crew', '', 'pub', '2099-01', '', '', '[]');      // 다른 팀 — 안 보임
I.run('d5', A1.id, 'flt', t0 + 2 * D, t0 + 2 * D + 36e5, 'crew', 'pr1', 'cancel', '2099-01', '', 'CC', LG);   // 취소 — 안 보임
const q = `crew/team?from=${t0 - D}&to=${t0 + 6 * D}`;
let [a, ja] = await call(H1, 'GET', q);
ck(a === 200 && ja.people.map(x => x.uid).sort().join() === [H1.id, A1.id, A2.id].sort().join(), '부서장: 자기 팀(객실1팀) 승무원만 — 다른 팀 · 승무원 아닌 사람 제외', ja.people && ja.people.map(x => x.nm));
ck(ja.rows.map(r => r.id).sort().join() === 'd1,d3', '확정 근무와 휴가만(작성 중 · 취소 · 다른 팀 제외)', ja.rows && ja.rows.map(r => r.id));
const lv = ja.rows.find(r => r.id === 'd3'); ck(lv && lv.kind === 'lv' && !('note' in lv) && lv.code === '' && lv.legs.length === 0, '휴가는 종류만(사유 · 구간 없음)', lv);
const fl = ja.rows.find(r => r.id === 'd1'); ck(fl && fl.code === 'P-101' && fl.legs.length === 2 && fl.legs[0][0] === 'ICN' && fl.legs[0][5] === 'TW101', '비행: 페어링 번호 · 구간 · 편명', fl);
ck(ja.all === 0 && ja.depts.length === 1 && ja.depts[0].nm === '객실1팀', '부서장은 부서 고르기 없음(자기 팀 하나)', ja.depts);
const [cf] = [(await call(H1, 'GET', 'crew/cfg'))[1]]; ck(cf.can.view === 0 && cf.can.team === 1, '부서장 cfg: 편성 화면(view) 0 · 팀 스케줄 1', cf.can);
for (const pth of [`crew/pairs?from=${t0 - D}&to=${t0 + 6 * D}`, `crew/hist?from=${t0 - 30 * D}&to=${t0}`, `crew/check?from=${t0}&to=${t0 + 5 * D}&uids=${B1.id}`]) { const [s2, j2] = await call(H1, 'GET', pth); const leak = JSON.stringify(j2).includes(B1.id); ck(!leak, `부서장에게 다른 팀 자료가 나오지 않음: ${pth.split('?')[0]}`, [s2, JSON.stringify(j2).slice(0, 200)]); }
[a, ja] = await call(H1, 'GET', `crew/pairs?from=${t0 - D}&to=${t0 + 6 * D}`); ck(a === 200 && ja.rows.length === 0, '부서장(승무원이지만 그 편 미배정): 페어링 목록 0 — 전체 스케줄 안 보임', [a, ja.rows && ja.rows.length]);
{ const [sp, jp2] = await call(H1, 'GET', 'crew/people'); ck(sp === 200 && jp2.rows.length === 1 && jp2.rows[0].uid === H1.id && !JSON.stringify(jp2).includes('경조'), 'CT1-01: 부서장 명부는 본인만 · 휴가 사유 없음', jp2.rows && jp2.rows.map(x => x.uid)); }
{ const [sc, jc] = await call(H1, 'GET', `crew/check?from=${t0 - D}&to=${t0 + 5 * D}&uids=${A2.id}`); ck(sc === 200 && (jc.rows || []).every(r => r.uid === H1.id) && !JSON.stringify(jc).includes('"d2"'), 'CT1-02: 부서장 규정 점검은 본인만 · 팀원 작성 중 근무 겹침 안 보임', jc.rows && jc.rows.map(r => r.uid)); }
[a, ja] = await call(A1, 'GET', q); ck(a === 404, '팀장이 아닌 승무원: 팀 스케줄 404(내 스케줄만)', a);
[a, ja] = await call(E1, 'GET', q); ck(a === 404, '일반 직원 404', a);
[a, ja] = await call(CB, 'GET', 'crew/cfg'); ck(ja.can.view === 1 && ja.can.team === 1, '범위 편성 담당(crew 3 부서)은 편성 화면 유지', ja.can);
[a, ja] = await call(MK, 'GET', q); ck(a === 200 && ja.all === 1 && ja.people.length === 4 && ja.depts.length === 2, '전사(메이커): 모든 팀 · 부서 고르기', [a, ja.all, ja.people && ja.people.length, ja.depts]);
[a, ja] = await call(MK, 'GET', q + '&dept=' + encodeURIComponent('객실2팀')); ck(a === 200 && ja.people.length === 1 && ja.rows.length === 1 && ja.rows[0].id === 'd4', '부서를 선택하면 그 팀만', [ja.people && ja.people.length, ja.rows && ja.rows.map(r => r.id)]);
[a] = await call(H1, 'GET', `crew/team?from=${t0}&to=${t0 + 40 * D}`); ck(a === 400, '기간 35일 넘으면 400', a);
console.log(`\n== gapi_crtm: ${BAD.length ? 'FAIL ' + BAD.length : '모두 통과 ' + OKN}`, BAD); try { fs.unlinkSync(tmp); } catch (e) { } if (BAD.length) process.exit(1);
