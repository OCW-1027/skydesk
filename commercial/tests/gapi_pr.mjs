// 3.209.0 부분 재편성: 페어링 변경을 저장하지 않고 확인(dry) — 유지할 수 없는 승무원 목록 · 저장 없음 · 권한. 실행: node tests/gapi_pr.mjs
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

const D = 864e5, H = 36e5, one = (s, ...a) => sq.prepare(s).get(...a);
const CS = await mkUser('cs', '스케줄 담당', '운항지원팀'), N = []; for (let i = 0; i < 3; i++) N.push(await mkUser('n' + i, '객실 ' + i, '객실1팀'));
for (const nm of ['객실1팀', '운항지원팀']) sq.prepare(`INSERT INTO depts(nm, hq, head, ord, u) VALUES(?,?,'',0,?) ON CONFLICT(nm) DO NOTHING`).run(nm, '운항본부', Date.now());
for (const U of N) { sq.prepare(`INSERT INTO hr_emp(uid, job, base, st, u) VALUES(?,'cc','ICN','on',?)`).run(U.id, Date.now()); sq.prepare(`INSERT INTO cr_crew(uid, rnk, types, u) VALUES(?,'CC','[]',1)`).run(U.id); }
await call(MK, 'POST', 'acl', { sys: 'crew', lvl: 3, wk: 'u', who: CS.id, scope: 'all' });
const t0 = Math.floor((Date.now() + 5 * D) / D) * D, legs = (a, b) => [{ fl: 'VL101', dep: a + H, arr: a + 3 * H, from: 'ICN', to: 'NRT' }, { fl: 'VL102', dep: a + 4 * H, arr: b - H / 2, from: 'NRT', to: 'ICN' }], body = (a, b, x) => Object.assign({ code: 'P-1', kind: 'flt', s: a, e: b, acType: 'B738', base: 'ICN', need: { CC: 2 }, legs: legs(a, b) }, x || {});
let [s, r] = await call(CS, 'POST', 'crew/pairs', { rows: [body(t0, t0 + 8 * H)] }); const pid = r.ids[0]; for (const U of N.slice(0, 2)) { [s, r] = await call(CS, 'POST', 'crew/assign', { pair: pid, uid: U.id, pos: 'CC' }); if (s !== 200) throw new Error('assign ' + JSON.stringify(r)); }
[s, r] = await call(CS, 'POST', 'crew/publish', { from: t0 - D, to: t0 + D }); sq.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, src, ref, st, ym, note, pos, legs, by_uid, t, u) VALUES('g1', ?, 'gnd', ?, ?, 'crew', '', 'pub', '2099-01', '지상 근무', '', '[]', 'x', 1, 1)`).run(N[1].id, t0 + 20 * H, t0 + 23 * H);
const snap = () => JSON.stringify([one(`SELECT s, e, rev, legs FROM cr_pairs WHERE id=?`, pid), sq.prepare(`SELECT id, s, e, st, ack_t FROM wk_duties ORDER BY id`).all(), one(`SELECT COUNT(*) n FROM audit`).n]), rev = () => one(`SELECT rev FROM cr_pairs WHERE id=?`, pid).rev, z0 = snap();
[s, r] = await call(CS, 'POST', `crew/pairs/${pid}`, body(t0, t0 + 8 * H + 10 * 6e4, { rev: rev(), dry: 1 })); ck(s === 200 && r.dry === 1 && r.moved === 1 && r.n === 2 && snap() === z0, '확인만: 모두 유지할 수 있으면 200 · 저장하지 않음(페어링 · 근무 · 기록 그대로)', [s, r]);
[s, r] = await call(CS, 'POST', `crew/pairs/${pid}`, body(t0, t0 + 11 * H, { rev: rev(), dry: 1 })); ck(s === 409 && r.bad.length === 1 && r.bad[0].uid === N[1].id && snap() === z0, '확인만: 다음 근무까지 휴식이 부족해지는 승무원만 목록으로 · 저장하지 않음', [s, r]);
[s, r] = await call(CS, 'POST', `crew/pairs/${pid}`, body(t0, t0 + 11 * H, { rev: rev() + 1, dry: 1 })); ck(s === 409 && !r.bad, '확인만: 다른 사람이 먼저 수정했으면 409', [s, r]);
[s] = await call(N[0], 'POST', `crew/pairs/${pid}`, body(t0, t0 + 8 * H + 10 * 6e4, { rev: rev(), dry: 1 })); ck(s === 404 && snap() === z0, '편성 권한이 없으면 확인도 불가', s);
[s, r] = await call(CS, 'POST', `crew/pairs/${pid}`, body(t0, t0 + 8 * H + 10 * 6e4, { rev: rev() })); ck(s === 200 && !r.dry && one(`SELECT e FROM cr_pairs WHERE id=?`, pid).e === t0 + 8 * H + 10 * 6e4 && snap() !== z0, '확인 표시가 없으면 전과 같이 저장', [s, r]);
/* GPT PR 22: 해제에 페어링 판 번호를 보내면 그 사이 수정된 페어링의 배정은 해제하지 않음 */
{ const d0 = one(`SELECT id FROM wk_duties WHERE ref=? AND uid=? AND st='pub'`, pid, N[0].id).id, z1 = snap();
  [s, r] = await call(CS, 'POST', 'crew/unassign', { id: d0, rev: rev() - 1 }); ck(s === 409 && snap() === z1, '해제: 제안 때와 페어링 판이 다르면 409 · 그대로', [s, r]);
  [s, r] = await call(CS, 'POST', 'crew/unassign', { id: d0, rev: 'x' }); ck(s === 409 && snap() === z1, '해제: 판 번호가 숫자가 아니어도 해제하지 않음', [s, r]);
  [s, r] = await call(CS, 'POST', 'crew/unassign', { id: d0, rev: rev() }); ck(s === 200 && one(`SELECT st FROM wk_duties WHERE id=?`, d0).st === 'cancel', '해제: 판이 같으면 해제(확정 근무는 취소로)', [s, r]);
  const d1 = one(`SELECT id FROM wk_duties WHERE ref=? AND uid=? AND st='pub'`, pid, N[1].id).id; [s, r] = await call(CS, 'POST', 'crew/unassign', { id: d1 }); ck(s === 200, '해제: 판 번호 없이 보내면 전과 같이 해제', [s, r]); }
console.log(`\n== gapi_pr: ${OKN} ok / ${BAD.length} FAIL`, BAD); fs.unlinkSync(tmp); process.exit(BAD.length ? 1 : 0);
