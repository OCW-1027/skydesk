// 3.178.0 로그인한 기기: 목록 · 새 기기 알림 · 기기 하나만 로그아웃 · 다른 사람 기기는 못 건드림 · 통합 로그인
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_dev_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp); const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let BRK = null; class St { constructor(q, a) { this.q = q; this.a = a || []; } bind(...a) { return new St(this.q, norm(a)); }
  async first() { if (BRK && BRK.test(this.q)) throw new Error('inject'); const r = sq.prepare(this.q).get(...this.a); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.q).all(...this.a).map(r => ({ ...r })) }; }
  async run() { if (BRK && BRK.test(this.q)) throw new Error('inject'); const r = sq.prepare(this.q).run(...this.a); return { meta: { changes: Number(r.changes) } }; } }
const GDB = { prepare: s => new St(s), batch(l) { const go = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of l) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = Q.then(go, go); Q = p.catch(() => { }); return p; } }; let Q = Promise.resolve();
const O = 'https://g.test', UA = { win: 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', edge: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36 Edg/140.0', ip: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Mobile Safari/604.1' };
const B = ua => ({ jar: new Map(), ua: UA[ua] || ua });
async function call(S, m, p, body) { const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: { 'CF-Connecting-IP': '10.0.0.1', 'User-Agent': S.ua, Cookie: [...S.jar].map(([k, v]) => k + '=' + v).join('; '), ...(m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }) }, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env: { GDB }, waitUntil: () => { } });
  const ck = r.headers.getSetCookie(); for (const c of ck) { const x = /^([^=]+)=([^;]*)/.exec(c); if (/Max-Age=0\b/.test(c)) S.jar.delete(x[1]); else S.jar.set(x[1], x[2]); } return [r.status, await r.json().catch(() => ({})), ck]; }
let n = 0; const bad = [], ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 400))); c ? n++ : bad.push(m); };
const cards = uid => sq.prepare(`SELECT body, card FROM msgs WHERE ch=? AND card LIKE '%"sec"%'`).all('a:' + uid), devs = uid => sq.prepare(`SELECT COUNT(*) n FROM meta WHERE k >= ? AND k < ?`).get('dev:' + uid + ':', 'dev:' + uid + ';').n;
const PW = 'Vela-Air-2026', A1 = B('win'); let [s, j, c] = await call(A1, 'POST', 'setup', { lid: 'adm', nm: '관리자', dept: '영업팀', pw: PW }); const aid = j.me.id;
ck(s === 200 && c.length === 2 && /^gs=/.test(c[0]) && /^gd=[0-9a-f]{64}; Path=\/api\/g; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/.test(c[1]), '로그인 쿠키 + 기기 쿠키(스크립트가 읽을 수 없음 · 보안 연결만)', c);
ck(cards(aid).length === 0 && devs(aid) === 1, '첫 기기는 알리지 않음');
await call(A1, 'POST', 'logout'); ck(A1.jar.has('gd') && !A1.jar.has('gs'), '로그아웃해도 기기 쿠키는 남음');
[s] = await call(A1, 'POST', 'login', { lid: 'adm', pw: PW }); ck(s === 200 && cards(aid).length === 0 && devs(aid) === 1, '같은 기기에서 다시 로그인하면 알리지 않음');
const A2 = B('ip'); await call(A2, 'POST', 'login', { lid: 'adm', pw: 'wrong-pass-1' }); ck(cards(aid).length === 0 && !A2.jar.has('gd'), '비밀번호가 틀리면 기기로 치지 않음');
[s] = await call(A2, 'POST', 'login', { lid: 'adm', pw: PW, keep: true }); let C = cards(aid); ck(s === 200 && C.length === 1 && /Safari · iOS/.test(C[0].card) && !/10\.0\.0\.1/.test(C[0].card), '새 기기 로그인 → 알림 카드(기기 이름, 접속 주소는 없음)', C);
ck(sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act='dev_new' AND uid=?`).get(aid).n === 1, '감사 기록 남음');
[s, j] = await call(A1, 'GET', 'sessions'); ck(s === 200 && j.rows.length === 2 && j.rows[0].cur === 1 && j.rows[0].dev === 'Chrome · Windows' && j.rows[1].dev === 'Safari · iOS' && j.rows[1].keep === 1, '기기 목록(현재 기기가 맨 위)', j);
const th = sq.prepare(`SELECT th FROM sessions`).all().map(x => x.th); ck(!th.some(x => JSON.stringify(j).includes(x.slice(0, 20))), '세션 지문은 내보내지 않음');
// 다른 직원
[s, j] = await call(A1, 'POST', 'admin/users', { lid: 'e1', nm: '직원', dept: '영업팀', role: 'V' }); const eid = j.id, tmpP = j.tmp, E1 = B('edge'); await call(E1, 'POST', 'login', { lid: 'e1', pw: tmpP });
[s] = await call(E1, 'GET', 'sessions'); ck(s === 403, '임시 비밀번호 상태에서는 목록을 못 봄', s); await call(E1, 'POST', 'pw', { old: tmpP, pw: 'New-pass-e1-9' });
const aSes = (await call(A1, 'GET', 'sessions'))[1].rows; [s, j] = await call(E1, 'GET', 'sessions'); ck(j.rows.length === 1 && j.rows[0].dev === 'Edge · Windows', '조회 전용 직원도 자기 기기만 보임', j);
[s] = await call(E1, 'POST', 'sessions/end', { id: aSes[1].id }); ck(s === 404 && (await call(A2, 'GET', 'me'))[0] === 200, '다른 사람 기기는 로그아웃할 수 없음', s);
[s] = await call(A1, 'POST', 'sessions/end', { id: aSes[0].id }); ck(s === 409, '현재 기기는 이 단추로 끝내지 않음', s); [s] = await call(A1, 'POST', 'sessions/end', { id: '' }); ck(s === 404, '빈 번호는 거절');
sq.prepare(`INSERT INTO push_subs(id, uid, ep, sth, t) SELECT 'p1', uid, 'x', th, 1 FROM sessions WHERE uid=? AND keep=1`).run(aid);
[s] = await call(A1, 'POST', 'sessions/end', { id: aSes[1].id }); ck(s === 200 && (await call(A2, 'GET', 'me'))[0] === 401 && (await call(A1, 'GET', 'me'))[0] === 200 && sq.prepare(`SELECT COUNT(*) n FROM push_subs`).get().n === 0, '기기 하나만 로그아웃 + 그 기기 휴대폰 알림도 끊음');
[s] = await call(A1, 'POST', 'sessions/end', { id: aSes[1].id }); ck(s === 404, '이미 끝난 기기 안내', s);
await call(A2, 'POST', 'login', { lid: 'adm', pw: PW }); ck(cards(aid).length === 1, '알던 기기는 다시 알리지 않음');
[s] = await call(A1, 'POST', 'sessions/clear'); ck(s === 200 && (await call(A2, 'GET', 'me'))[0] === 401 && devs(aid) === 1, '다른 기기 모두 로그아웃 → 기기 기억도 지움'); await call(A2, 'POST', 'login', { lid: 'adm', pw: PW }); ck(cards(aid).length === 2, '그 뒤 로그인하면 다시 알림');
await call(A1, 'POST', 'pw', { old: PW, pw: 'Vela-Air-2027' }); ck(devs(aid) === 1, '비밀번호를 변경하면 다른 기기 기억을 지움'); await call(A2, 'POST', 'login', { lid: 'adm', pw: 'Vela-Air-2027' }); ck(cards(aid).length === 3, '변경한 비밀번호로 다른 기기 → 알림');
// 같은 브라우저를 두 직원이 써도 값이 이어지지 않음
await call(A1, 'POST', 'logout'); await call(A1, 'POST', 'login', { lid: 'e1', pw: 'New-pass-e1-9' }); ck(cards(eid).length === 1, '남의 브라우저에서 로그인하면 해당 직원에게 알림'); const ks = sq.prepare(`SELECT k FROM meta WHERE k LIKE 'dev:%'`).all().map(x => x.k.split(':')[2]); ck(new Set(ks).size === ks.length && !ks.some(k => [A1, A2].some(z => z.jar.get('gd').startsWith(k))), '직원마다 다른 값으로 변경해 저장(쿠키 원래 값 없음)', ks);
{ await call(A1, 'POST', 'login', { lid: 'adm', pw: 'Vela-Air-2027' }); const mk = async l => { const [, r] = await call(A1, 'POST', 'admin/users', { lid: l, nm: l, dept: '영업팀', role: 'E' }); const S0 = B('win'); await call(S0, 'POST', 'login', { lid: l, pw: r.tmp }); await call(S0, 'POST', 'pw', { old: r.tmp, pw: 'New-pass-' + l + '-9' }); return [r.id, 'New-pass-' + l + '-9']; };
  const aud = id => sq.prepare(`SELECT COUNT(*) n FROM audit WHERE act='dev_new' AND uid=?`).get(id).n;
  { const [id, pw] = await mk('c1'), T = B('edge'); T.jar.set('gd', 'a'.repeat(64)); const T2 = { jar: new Map(T.jar), ua: T.ua }; const rs = await Promise.all([T, T2].map(S => call(S, 'POST', 'login', { lid: 'c1', pw }))); ck(rs.every(x => x[0] === 200) && cards(id).length === 1 && aud(id) === 1, 'DEV1-01 같은 브라우저 두 탭의 동시 로그인 → 알림 · 기록 한 번', [cards(id).length, aud(id)]); }
  { const [id, pw] = await mk('c2'); sq.prepare(`DELETE FROM meta WHERE k LIKE ?`).run('dev:' + id + ':%'); const rs = await Promise.all([B('edge'), B('ip')].map(S => call(S, 'POST', 'login', { lid: 'c2', pw }))); ck(rs.every(x => x[0] === 200) && cards(id).length === 1 && aud(id) === 1 && devs(id) === 2, 'DEV1-01 기록이 없을 때 두 기기가 동시에 → 나중 기기만 알림, 둘 다 기억', [cards(id).length, aud(id), devs(id)]); }
  { const [id, pw] = await mk('c3'); await Promise.all([...Array(24)].map(() => call(B('win'), 'POST', 'login', { lid: 'c3', pw }))); const Z = B('ip'); await call(Z, 'POST', 'login', { lid: 'c3', pw }); const n0 = cards(id).length; await call(Z, 'POST', 'login', { lid: 'c3', pw }); ck(devs(id) === 20 && cards(id).length === n0, 'DEV1-02 같은 시각 기록이 많아도 방금 쓴 기기는 남음', [devs(id), cards(id).length, n0]); } }
for (let i = 0; i < 25; i++) await call(B('win'), 'POST', 'login', { lid: 'e1', pw: 'New-pass-e1-9' }); ck(devs(eid) === 20, '기기는 직원마다 20개까지', devs(eid));
BRK = /'dev_new'/; const X = B('win'), ce = console.error; console.error = () => { }; [s] = await call(X, 'POST', 'login', { lid: 'e1', pw: 'New-pass-e1-9' }); BRK = null; console.error = ce; ck(s === 200 && (await call(X, 'GET', 'me'))[0] === 200, '기기 처리가 실패해도 로그인은 됨');
[s] = await call(B('win'), 'GET', 'sessions'); ck(s === 401, '로그인하지 않으면 목록 없음'); [s] = await call(X, 'POST', 'sessions/zz'); ck(s === 404, '없는 기능은 거절');
fs.unlinkSync(tmp); console.log(`\n${n} ok, ${bad.length} fail`); if (bad.length) { console.log(bad); process.exit(1); }
