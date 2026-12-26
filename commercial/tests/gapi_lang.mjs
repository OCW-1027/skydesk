import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_lang_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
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
// 3.141.0 G4 사용자 추가 언어. 실행: node tests/gapi_lang.mjs
const E1 = await mkUser('sd0101', '이입력', '영업기획팀', 'E');
[st, j] = await call(MK, 'GET', 'lang'); ck(st === 200 && Array.isArray(j.langs) && j.langs.length === 0, '처음: 추가 언어 없음', j);
[st, j] = await call(MK, 'POST', 'admin/lang/ja', { nm: '日本語', dict: { '홈': 'ホーム', '결재': '決裁', '  ': 'x', 'Home': 'ignored', '빈칸': '' } }); ck(st === 200 && j.n === 2, '관리자: 일본어 추가(한국어 아닌 키 · 빈 번역은 버림)', j);
[st, j] = await call(E1, 'GET', 'lang'); ck(st === 200 && j.langs.length === 1 && j.langs[0].code === 'ja' && j.langs[0].nm === '日本語' && j.langs[0].n === 2, '직원: 목록 읽기', j);
[st, j] = await call(E1, 'GET', 'lang/ja'); ck(st === 200 && j.dict['홈'] === 'ホーム' && !('Home' in j.dict), '직원: 문구표 읽기', j);
[st, j] = await call(E1, 'POST', 'admin/lang/ja', { nm: 'x', dict: {} }); ck(st === 404, '직원은 수정할 수 없음', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/en', { nm: 'English', dict: {} }); ck(st === 400, '영어 · 한국어 코드는 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/JA!', { nm: 'x', dict: {} }); ck(st === 400, '틀린 코드 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/vi', { nm: '', dict: {} }); ck(st === 400, '이름 없으면 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/vi', { nm: 'Tiếng Việt', dict: { ['가'.repeat(401)]: 'x' } }); ck(st === 400, '400자 넘는 문구 거절', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/zh-tw', { nm: '繁體中文', dict: { '홈': '首頁' } }); ck(st === 200, '지역 코드(zh-tw)', j);
[st, j] = await call(null, 'GET', 'lang'); ck(st === 401 || st === 403, '로그인 안 하면 못 읽음', [st, j]);
[st, j] = await call(MK, 'POST', 'admin/lang/zh-tw/del', {}); [, j] = await call(MK, 'GET', 'lang'); ck(j.langs.length === 1 && j.langs[0].code === 'ja', '삭제', j);
[st, j] = await call(MK, 'GET', 'lang/zh-tw'); ck(st === 404, '지운 언어는 없음', [st, j]);
console.log(`\n== gapi_lang: ${OKN} ok / ${BAD.length} FAIL`, JSON.stringify(BAD)); process.exit(BAD.length ? 1 : 0);
