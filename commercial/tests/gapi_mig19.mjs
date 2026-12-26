import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLD = process.env.G_OLD18; if (!OLD || !fs.existsSync(OLD)) { console.log('G_OLD18(12430be의 garrula_api.js)가 필요합니다 — git show 12430be:commercial/server/garrula_api.js > /tmp/garrula_v18.js'); process.exit(2); }
const NEWF = path.join(ROOT, 'server', 'garrula_api.js'), t1 = '/tmp/garrula_m18_' + process.pid + '.mjs', t2 = '/tmp/garrula_m19_' + process.pid + '.mjs'; fs.writeFileSync(t1, fs.readFileSync(OLD, 'utf8')); fs.writeFileSync(t2, fs.readFileSync(NEWF, 'utf8'));
const OLDM = await import(t1), NEWM = await import(t2); let onRequest = OLDM.onRequest;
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
// 표 판 18(3.46.1 사이트) → 19 올리기: 3.46.2에서 늘어난 교육 표 · 증명서 번호 색인이 이미 판 18인 DB에도 생기는지. 실행: G_OLD18=/tmp/garrula_v18.js node tests/gapi_mig19.mjs
const MK = { n: 1, ck: '' }; let [st, j] = await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); [st, j] = await call(MK, 'GET', 'cfg'); ck(j.ver === 18, '옛 서버 표 판 18', j.ver);
const has = n => !!sq.prepare(`SELECT 1 FROM sqlite_master WHERE name=?`).get(n); ck(!has('trn_courses'), '판 18 DB에는 교육 표가 없음(3.46.1 사이트 상태)');
await call(MK, 'POST', 'admin/seed', {}); const n0 = sq.prepare(`SELECT COUNT(*) n FROM brd_posts`).get().n;
onRequest = NEWM.onRequest; [st, j] = await call(MK, 'GET', 'cfg');
ck(j.ver === 39 && has('trn_courses') && has('trn_recs') && has('cert_no'), '새 서버로 변경하면 판 19 · 교육 표 · 증명서 번호 색인 생성', [j.ver, has('trn_courses'), has('cert_no')]);
[st, j] = await call(MK, 'GET', 'trn/my'); const n1 = sq.prepare(`SELECT COUNT(*) n FROM brd_posts`).get().n; ck(st === 200 && n1 === n0 && n0 > 0, '교육 화면 동작 · 기존 게시글 그대로', [st, n0, n1]);
await call(MK, 'POST', 'admin/seed', {}); ck(sq.prepare(`SELECT COUNT(*) n FROM trn_courses`).get().n === 9, '다시 넣기로 교육 시연 자료');
console.log(`\n== gapi_mig19: ${OKN} ok / ${BAD.length} FAIL`, BAD); fs.unlinkSync(t1); fs.unlinkSync(t2); process.exit(BAD.length ? 1 : 0);
