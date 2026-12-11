// Garrula 서버 1차 — 로그인 · 세션 · 채널 · DM · 글 · 반응 · 업무 카드 · 짧은 주기 동기화.  © ac-note.com
// 설계: 인계/Garrula_서버보안_설계서_v1_2026-12-10.md
// 표준 Request/Response와 DB 어댑터(prepare · bind · first · all · run · batch)만 사용 → 사내 서버(Node.js)로 옮길 수 있음.
// SQL은 SQLite · PostgreSQL 공통 문법(예외: audit의 AUTOINCREMENT — PostgreSQL은 SERIAL).
const VER = 5, PW_ITER = 100000, IDLE = 12 * 3600e3, KEEP = 14 * 864e5, NOKEEP = 24 * 3600e3, TOUCH = 5 * 60e3;
const REACT = ['ok', '👍', '✅', '👀', '🙏', '🎉', '❤️', '😂', '😮', '😢', '🔥', '💯', '👏', '🙇', '🆗', '⏰', '📌', '🚀'], STATUS = ['', 'meet', 'out', 'trip', 'off', 'away', 'focus'], CARDK = ['aog', 'cnl', 'dly', 'ok'];
const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'qwerty123', '11111111', '00000000', 'abcd1234', 'qwertyui', '1q2w3e4r', 'iloveyou'];
const enc = new TextEncoder(), G = { ok: 0 };
const now = () => Date.now();
const hex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const rid = (p, n = 9) => p + hex(rnd(n));
const sha = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))));
async function pwHash(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: iter }, k, 256)));
}
function same(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function tmpPw() { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = rnd(10); return [...a].map(x => c[x % c.length]).join(''); }
const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const N = v => v === undefined ? null : v;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, lid TEXT UNIQUE, nm TEXT NOT NULL, dept TEXT DEFAULT '', ttl TEXT DEFAULT '', stn TEXT DEFAULT '', role TEXT DEFAULT 'E', email TEXT DEFAULT '', tel TEXT DEFAULT '', bot INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, pw_salt TEXT, pw_hash TEXT, pw_iter INTEGER, must_change INTEGER DEFAULT 0, del INTEGER DEFAULT 0, ct INTEGER, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions(th TEXT PRIMARY KEY, uid TEXT, exp INTEGER, abs_exp INTEGER, keep INTEGER, ua TEXT, ip_h TEXT, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS ses_uid ON sessions(uid)`,
  `CREATE TABLE IF NOT EXISTS auth_fail(k TEXT PRIMARY KEY, n INTEGER, until INTEGER, first INTEGER)`,
  `CREATE TABLE IF NOT EXISTS channels(id TEXT PRIMARY KEY, nm TEXT, kind TEXT, ref TEXT, topic TEXT DEFAULT '', by_uid TEXT, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, t INTEGER, u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ch_ref ON channels(ref)`,
  `CREATE TABLE IF NOT EXISTS ch_mem(ch TEXT, uid TEXT, mem INTEGER DEFAULT 0, last_read INTEGER DEFAULT 0, u INTEGER, PRIMARY KEY(ch, uid))`,
  `CREATE INDEX IF NOT EXISTS chm_uid ON ch_mem(uid, mem)`,
  `CREATE TABLE IF NOT EXISTS msgs(id TEXT PRIMARY KEY, ch TEXT, uid TEXT, parent TEXT, body TEXT, card TEXT, ckey TEXT, edited INTEGER DEFAULT 0, del INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, t INTEGER, ev INTEGER)`,
  `CREATE INDEX IF NOT EXISTS msg_ch ON msgs(ch, t)`,
  `CREATE INDEX IF NOT EXISTS msg_ev ON msgs(ev)`,
  `CREATE TABLE IF NOT EXISTS reacts(msg TEXT, uid TEXT, k TEXT, t INTEGER, PRIMARY KEY(msg, uid, k))`,
  `CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, uid TEXT, act TEXT, tgt TEXT, ip_h TEXT, ua TEXT)`,
  `CREATE TABLE IF NOT EXISTS depts(nm TEXT PRIMARY KEY, hq TEXT DEFAULT '', head TEXT DEFAULT '', ord INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS emoji(id TEXT PRIMARY KEY, nm TEXT UNIQUE, img TEXT, by_uid TEXT, t INTEGER, del INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS pins(ch TEXT, msg TEXT, by_uid TEXT, t INTEGER, PRIMARY KEY(ch, msg))`,
  `CREATE TABLE IF NOT EXISTS saves(uid TEXT, msg TEXT, t INTEGER, PRIMARY KEY(uid, msg))`
];
const ALTER = [`ALTER TABLE users ADD COLUMN hq TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob_open INTEGER DEFAULT 0`,   // 2차
  `ALTER TABLE users ADD COLUMN st TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN st_txt TEXT DEFAULT ''`, `ALTER TABLE ch_mem ADD COLUMN mute INTEGER DEFAULT 0`, `ALTER TABLE msgs ADD COLUMN ment TEXT DEFAULT ''`,   // 3.41: 상태 · 알림 끄기 · 언급
  `ALTER TABLE users ADD COLUMN part TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN seen INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN idle INTEGER DEFAULT 0`,   // 3.42: 파트 · 접속 표시
  `ALTER TABLE msgs ADD COLUMN mord TEXT DEFAULT ''`];   // 3.42.3: 언급 자리별 대상(글을 고칠 때 어느 @가 누구였는지)   // 3.42: 파트 · 접속 표시   // 3.41: 상태 · 알림 끄기 · 언급   // 2차(VER 2): 본부 · 개인 휴대폰
async function schema(db) {
  if (G.ok) return;
  let v = null; try { v = await db.prepare(`SELECT v FROM meta WHERE k='ver'`).first(); } catch (e) { v = null; }
  if (!v || +v.v < VER) {
    await db.batch(SCHEMA.map(s => db.prepare(s)));
    for (const a of ALTER) { try { await db.prepare(a).run(); } catch (e) { } }   // 이미 있으면 건너뜀
    await db.batch([
      db.prepare(`INSERT INTO meta(k, v) VALUES('ipsalt', ?) ON CONFLICT(k) DO NOTHING`).bind(hex(rnd(16))),
      db.prepare(`INSERT INTO meta(k, v) VALUES('cv', ?) ON CONFLICT(k) DO NOTHING`).bind(String(now())),
      db.prepare(`INSERT INTO meta(k, v) VALUES('ver', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(String(VER))
    ]);
  }
  G.ok = 1;
}
const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const J = (o, st = 200, extra) => new Response(JSON.stringify(o), { status: st, headers: Object.assign({}, H, extra || {}) });
const E = (msg, st = 400) => J({ ok: false, err: msg }, st);
const NF = () => E('찾을 수 없습니다.', 404);

export async function onRequest(ctx) {
  try { return await handle(ctx.request, ctx.env || {}, ctx); }
  catch (e) { try { console.error('garrula', e && e.stack || e); } catch (x) { } return E('서버 오류가 났습니다. 잠시 후 다시 시도해 주세요.', 500); }
}

async function handle(req, env, ctx) {
  const url = new URL(req.url), path = url.pathname.replace(/^\/api\/g\/?/, '').split('/').filter(Boolean).map(decodeURIComponent), m = req.method;
  const db = env.GDB;
  if (!db) return path[0] === 'cfg' ? J({ ok: true, on: false }) : E('서버가 연결되지 않았습니다.', 503);
  await schema(db);
  const R = { req, env, ctx, db, url, path, m, ip: '', ua: str(req.headers.get('User-Agent') || '', 160) };
  const salt = await db.prepare(`SELECT v FROM meta WHERE k='ipsalt'`).first();
  R.ip = await sha((salt ? salt.v : '') + (req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For') || ''));
  if (m !== 'GET' && m !== 'HEAD') {   // 요청 위조 방지: 같은 주소 + 표시 머리글 + JSON
    if (req.headers.get('X-G') !== '1') return E('허용되지 않은 요청입니다.', 403);
    const o = req.headers.get('Origin'); if (!o || o !== url.origin) return E('허용되지 않은 요청입니다.', 403);
    const ct = req.headers.get('Content-Type') || ''; if (m !== 'DELETE' && !/^application\/json/i.test(ct)) return E('허용되지 않은 요청입니다.', 415);
    const t = m === 'DELETE' ? '' : await req.text(); if (t.length > 65536) return E('요청이 너무 큽니다.', 413);
    try { R.body = t ? JSON.parse(t) : {}; } catch (e) { return E('요청 형식이 맞지 않습니다.'); }
    if (!R.body || typeof R.body !== 'object' || Array.isArray(R.body)) R.body = {};
  }
  const p0 = path[0] || '';
  if (p0 === 'cfg' && m === 'GET') { const c = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE bot=0 AND del=0`).first(); return J({ ok: true, on: true, setup: !(c && c.n), ver: VER, rec: recKey(env) ? 1 : 0 }); }
  if (p0 === 'setup' && m === 'POST') return setup(R);
  if (p0 === 'login' && m === 'POST') return login(R);
  if (p0 === 'recover' && m === 'POST') return recover(R);   // 3.44.3: 관리자 복구(Cloudflare 비밀값 G_RECOVERY)
  R.me = await session(R);
  if (p0 === 'logout' && m === 'POST') { if (R.th) await db.prepare(`DELETE FROM sessions WHERE th=?`).bind(R.th).run(); if (R.me) await db.prepare(`UPDATE users SET seen=0 WHERE id=?`).bind(R.me.id).run(); return J({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }); }
  if (!R.me) return E('로그인이 필요합니다.', 401);
  if (p0 === 'me' && m === 'GET') return J({ ok: true, me: pub(R.me, true) });
  if (p0 === 'pw' && m === 'POST') return chPw(R);
  if (R.me.must_change) return E('먼저 비밀번호를 바꿔 주세요.', 403);
  if (p0 === 'me' && path[1] === 'profile' && m === 'POST') {   // 본인 연락처만(이름 · 부서 · 권한은 관리자)
    const b = R.body; await db.batch([db.prepare(`UPDATE users SET email=?, tel=?, mob=?, mob_open=?, u=? WHERE id=?`).bind(str(b.email, 80), str(b.tel, 30), str(b.mob, 30), b.mob_open ? 1 : 0, now(), R.me.id), bump(db)]); return J({ ok: true });
  }
  if (p0 === 'me' && path[1] === 'status' && m === 'POST') { const st = STATUS.includes(R.body.st) ? R.body.st : ''; await db.batch([db.prepare(`UPDATE users SET st=?, st_txt=?, u=? WHERE id=?`).bind(st, str(R.body.txt, 40), now(), R.me.id), bump(db)]); return J({ ok: true }); }
  if (p0 === 'emoji') {
    if (!path[1] && m === 'GET') return J({ ok: true, emoji: (await db.prepare(`SELECT id, nm, img, by_uid FROM emoji WHERE del=0 ORDER BY nm`).all()).results || [] });
    if (!path[1] && m === 'POST') return emojiNew(R);
    if (path[1] && path[2] === 'del' && m === 'POST') { const e = await db.prepare(`SELECT * FROM emoji WHERE id=? AND del=0`).bind(path[1]).first(); if (!e) return NF(); if (e.by_uid !== R.me.id && R.me.role !== 'A') return E('만든 사람이나 관리자만 지울 수 있습니다.', 403); await db.batch([db.prepare(`UPDATE emoji SET del=1, nm=?, t=? WHERE id=?`).bind('~' + e.id, now(), e.id), bump(db)]); return J({ ok: true }); }
  }
  if (p0 === 'mentions' && m === 'GET') return listView(R, 'ment');
  if (p0 === 'saved' && m === 'GET') return listView(R, 'saved');
  if (p0 === 'sessions' && path[1] === 'clear' && m === 'POST') { await db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(R.me.id, R.th).run(); return J({ ok: true }); }
  if (p0 === 'sync' && m === 'GET') return sync(R);
  if (p0 === 'chans') {
    if (!path[1] && m === 'POST') return chNew(R);
    if (path[1] && path[2] === 'msgs' && m === 'GET') return hist(R, path[1]);
    if (path[1] && m === 'POST' && ['join', 'leave', 'invite', 'read', 'mute'].includes(path[2])) return chAct(R, path[1], path[2]);
    if (path[1] && path[2] === 'pins' && m === 'GET') { const ci = await chInfo(R, path[1]); if (!ci.read) return NF(); const rows = (await db.prepare(`SELECT m.* FROM pins p JOIN msgs m ON m.id=p.msg WHERE p.ch=? AND m.del=0 ORDER BY p.t DESC`).bind(path[1]).all()).results || []; return J({ ok: true, msgs: rows.map(r => msgOut(r)) }); }
  }
  if (p0 === 'dm' && m === 'POST') return dmOpen(R);
  if (p0 === 'msgs') {
    if (!path[1] && m === 'POST') return post(R);
    if (path[1] && !path[2] && (m === 'PATCH' || m === 'DELETE')) return edit(R, path[1]);
    if (path[1] && path[2] === 'react' && m === 'POST') return react(R, path[1]);
    if (path[1] && (path[2] === 'pin' || path[2] === 'save') && m === 'POST') return pinSave(R, path[1], path[2]);
  }
  if (p0 === 'card' && m === 'POST') return card(R);
  if (p0 === 'admin') { if (R.me.role !== 'A') return NF(); return admin(R); }
  return NF();
}

/* ── 세션 ── */
function cookie(tok, keep) { return tok ? `gs=${tok}; Path=/api/g; HttpOnly; Secure; SameSite=Lax${keep ? `; Max-Age=${Math.floor(KEEP / 1000)}` : ''}` : `gs=; Path=/api/g; HttpOnly; Secure; SameSite=Lax; Max-Age=0`; }
function getCookie(req) { const c = req.headers.get('Cookie') || '', mm = /(?:^|;\s*)gs=([0-9a-f]{64})(?:;|$)/.exec(c); return mm ? mm[1] : ''; }
async function session(R) {
  const tok = getCookie(R.req); if (!tok) return null;
  const th = await sha(tok), t = now();
  const s = await R.db.prepare(`SELECT s.th, s.exp, s.abs_exp, s.u AS su, u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.th=?`).bind(th).first();
  if (!s) return null;
  if (s.exp < t || s.abs_exp < t || s.del || s.bot) { await R.db.prepare(`DELETE FROM sessions WHERE th=?`).bind(th).run(); return null; }
  if (t - s.su > TOUCH) await R.db.prepare(`UPDATE sessions SET exp=?, u=? WHERE th=?`).bind(Math.min(t + IDLE, s.abs_exp), t, th).run();
  R.th = th; return s;
}
async function newSession(R, uid, keep) {
  const tok = hex(rnd(32)), t = now();
  await R.db.prepare(`INSERT INTO sessions(th, uid, exp, abs_exp, keep, ua, ip_h, t, u) VALUES(?,?,?,?,?,?,?,?,?)`).bind(await sha(tok), uid, Math.min(t + IDLE, t + (keep ? KEEP : NOKEEP)), t + (keep ? KEEP : NOKEEP), keep ? 1 : 0, R.ua, R.ip, t, t).run();
  return cookie(tok, keep);
}
const audit = (R, act, tgt, uid) => R.db.prepare(`INSERT INTO audit(t, uid, act, tgt, ip_h, ua) VALUES(?,?,?,?,?,?)`).bind(now(), N(uid || (R.me && R.me.id) || ''), act, str(tgt || '', 200), R.ip, R.ua).run();
function pub(u, self) { const o = { id: u.id, nm: u.nm, dept: u.dept || '', hq: u.hq || '', part: u.part || '', ttl: u.ttl || '', stn: u.stn || '', role: u.role, bot: u.bot ? 1 : 0, email: u.email || '', tel: u.tel || '', mob: u.mob_open || self ? u.mob || '' : '', st: u.st || '', stt: u.st_txt || '', inv: u.pw_hash || u.bot ? 0 : 1 }; if (self) { o.lid = u.lid; o.must_change = u.must_change ? 1 : 0; o.mob_open = u.mob_open ? 1 : 0; } return o; }
function pwBad(pw, lid) { if (typeof pw !== 'string' || pw.length < 8) return '비밀번호는 8자 이상으로 정해 주세요.'; if (pw.length > 200) return '비밀번호가 너무 깁니다.'; const l = pw.toLowerCase(); if (lid && l === String(lid).toLowerCase()) return 'ID와 같은 비밀번호는 쓸 수 없습니다.'; if (COMMON.includes(l)) return '너무 흔한 비밀번호입니다. 다른 비밀번호로 정해 주세요.'; return ''; }
async function setPw(pw) { const salt = hex(rnd(16)); return { salt, hash: await pwHash(pw, salt, PW_ITER), iter: PW_ITER }; }
const lidOk = s => /^[A-Za-z0-9._-]{1,30}$/.test(s);
const bump = db => db.prepare(`UPDATE meta SET v=? WHERE k='cv'`).bind(String(now()) + hex(rnd(2)));

async function setup(R) {
  const b = R.body, lid = str(b.lid, 30), nm = str(b.nm, 40), dept = str(b.dept, 40) || '영업기획팀';
  if (!lidOk(lid)) return E('ID는 영문 · 숫자 · . _ - 로 30자까지 정해 주세요.'); if (!nm) return E('이름을 입력해 주세요.');
  const bad = pwBad(b.pw, lid); if (bad) return E(bad);
  const P = await setPw(b.pw), id = rid('u'), t = now();
  const r = await R.db.prepare(`INSERT INTO users(id, lid, nm, dept, role, pw_salt, pw_hash, pw_iter, must_change, ct, u) SELECT ?,?,?,?,'A',?,?,?,0,?,? WHERE NOT EXISTS (SELECT 1 FROM users WHERE bot=0 AND del=0)`).bind(id, lid, nm, dept, P.salt, P.hash, P.iter, t, t).run();
  if (!r.meta || !r.meta.changes) return E('이미 관리자가 있습니다. 로그인해 주세요.', 409);
  await bump(R.db).run(); await audit(R, 'setup', lid, id);
  const ck = await newSession(R, id, !!b.keep);
  const u = await R.db.prepare(`SELECT * FROM users WHERE id=?`).bind(id).first();
  return J({ ok: true, me: pub(u, true) }, 200, { 'Set-Cookie': ck });
}
/* 3.44.3: 관리자 복구 — 서버 비밀값 G_RECOVERY(16자 이상, Cloudflare 화면에서 사용자가 직접 넣음)를 아는 사람만.
   그 ID를 관리자로 되살리고(없으면 새로 만듦 · 지워졌으면 되살림 · 권한을 관리자로) 새 비밀번호를 정함. 그 ID의 모든 세션은 끊음.
   틀리면 같은 접속지 3회 10분 · 5회 1시간 잠금, 전체 1시간 20회 틀리면 모두 1시간 잠금. 비밀값이 없으면 503 */
const REC_MIN = 16, REC_MAX = 200;
function recKey(env) { const v = typeof env.G_RECOVERY === 'string' ? env.G_RECOVERY.trim() : ''; return v.length >= REC_MIN && v.length <= REC_MAX ? v : ''; }   // 3.44.6(S45-03): 설정 · 제출 같은 규칙, 맞지 않으면 rec=0
async function recover(R) {
  const key = recKey(R.env), b = R.body, t = now(), ki = 'r:' + R.ip, kg = 'r:*';
  if (!key) return E('복구 열쇠가 서버에 설정되지 않았거나 규칙(16 ~ 200자)에 맞지 않습니다(Cloudflare의 G_RECOVERY).', 503);
  const L = (await R.db.prepare(`SELECT k, n, until, first FROM auth_fail WHERE k IN (?, ?)`).bind(ki, kg).all()).results || [];
  const lk = L.find(x => x.until > t); if (lk) return J({ ok: false, err: `잠시 후 다시 시도해 주세요(${Math.ceil((lk.until - t) / 60000)}분).`, wait: Math.ceil((lk.until - t) / 1000) }, 429);
  const gv = typeof b.key === 'string' ? b.key.trim() : '', given = gv.length <= REC_MAX ? gv : '';   // 3.44.6(S45-03): 설정과 같은 규칙(앞뒤 공백 제거 · 200자까지) — 넘으면 틀린 열쇠
  if (!given || !same(await sha('grk|' + given), await sha('grk|' + key))) {
    /* 3.44.6(S45-04): 실패 수 · 시간 창 · 잠금을 문장 하나(UPSERT)로 DB에서 계산 — 동시에 틀려도 수가 빠지지 않음. SET 식은 모두 바뀌기 전 값 기준 */
    await R.db.batch([
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET n = auth_fail.n + 1,
        until = CASE WHEN auth_fail.n + 1 >= 5 THEN ?2 + 3600000 WHEN auth_fail.n + 1 >= 3 THEN ?2 + 600000 ELSE 0 END`).bind(ki, t),
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?1, 1, 0, ?2) ON CONFLICT(k) DO UPDATE SET
        n = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.n + 1 ELSE 1 END,
        first = CASE WHEN ?2 - auth_fail.first < 3600000 THEN auth_fail.first ELSE ?2 END,
        until = CASE WHEN ?2 - auth_fail.first < 3600000 AND auth_fail.n + 1 >= 20 THEN ?2 + 3600000 ELSE 0 END`).bind(kg, t)
    ]);
    await audit(R, 'recover_fail', str(b.lid, 30)); return E('복구 열쇠가 맞지 않습니다.', 401);
  }
  const lid = str(b.lid, 30); if (!lidOk(lid)) return E('관리자 ID는 영문 · 숫자 · . _ - 로 30자까지 정해 주세요.');
  const bad = pwBad(b.pw, lid); if (bad) return E(bad);
  await R.db.prepare(`DELETE FROM auth_fail WHERE k IN (?, ?)`).bind(ki, 'u:' + lid.toLowerCase()).run();
  const P = await setPw(b.pw), x = await R.db.prepare(`SELECT * FROM users WHERE lower(lid)=lower(?) AND bot=0`).bind(lid).first();
  if (x) await R.db.batch([R.db.prepare(`UPDATE users SET del=0, role='A', pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, t, x.id), R.db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), bump(R.db)]);
  else await R.db.batch([R.db.prepare(`INSERT INTO users(id, lid, nm, dept, role, pw_salt, pw_hash, pw_iter, must_change, ct, u) VALUES(?,?,?,?,'A',?,?,?,0,?,?)`).bind(rid('u'), lid, str(b.nm, 40) || lid, '영업기획팀', P.salt, P.hash, P.iter, t, t), bump(R.db)]);
  await audit(R, 'recover', lid);
  return J({ ok: true, lid: x ? x.lid : lid, nm: x ? x.nm : (str(b.nm, 40) || lid), made: x ? 0 : 1 });
}
function lockFor(n) { return n >= 20 ? 3600e3 : n >= 10 ? 300e3 : n >= 5 ? 30e3 : 0; }
async function login(R) {
  const b = R.body, lid = str(b.lid, 30), pw = typeof b.pw === 'string' ? b.pw.slice(0, 200) : '', t = now(), ka = 'u:' + lid.toLowerCase(), ki = 'i:' + R.ip;
  const L = (await R.db.prepare(`SELECT k, n, until, first FROM auth_fail WHERE k IN (?, ?)`).bind(ka, ki).all()).results || [];
  const lk = L.find(x => x.until > t); if (lk) return J({ ok: false, err: `잠시 후 다시 시도해 주세요(${Math.ceil((lk.until - t) / 1000)}초).`, wait: Math.ceil((lk.until - t) / 1000) }, 429);
  const u = lid ? await R.db.prepare(`SELECT * FROM users WHERE lower(lid)=lower(?) AND del=0 AND bot=0`).bind(lid).first() : null;
  const h = await pwHash(pw, u ? u.pw_salt : 'garrula-dummy-salt-000000000000', u ? u.pw_iter : PW_ITER);
  if (!u || !same(h, u.pw_hash)) {
    const A = L.find(x => x.k === ka), I = L.find(x => x.k === ki), na = (A ? A.n : 0) + 1, ifr = I && t - I.first < 600e3 ? I.first : t, ni = I && t - I.first < 600e3 ? I.n + 1 : 1;
    await R.db.batch([
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until, first=excluded.first`).bind(ka, na, t + lockFor(na), A ? A.first : t),
      R.db.prepare(`INSERT INTO auth_fail(k, n, until, first) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n, until=excluded.until, first=excluded.first`).bind(ki, ni, ni >= 30 ? t + 600e3 : 0, ifr)
    ]);
    await audit(R, lockFor(na) ? 'lock' : 'fail', lid, u ? u.id : '');
    return E('ID 또는 비밀번호가 맞지 않습니다.', 401);
  }
  await R.db.prepare(`DELETE FROM auth_fail WHERE k=?`).bind(ka).run();
  const ck = await newSession(R, u.id, !!b.keep); await audit(R, 'login', u.lid, u.id);
  return J({ ok: true, me: pub(u, true) }, 200, { 'Set-Cookie': ck });
}
async function chPw(R) {
  const b = R.body, u = R.me, h = await pwHash(typeof b.old === 'string' ? b.old.slice(0, 200) : '', u.pw_salt, u.pw_iter);
  if (!same(h, u.pw_hash)) return E('지금 비밀번호가 맞지 않습니다.', 400);
  const bad = pwBad(b.pw, u.lid); if (bad) return E(bad); if (b.pw === b.old) return E('지금과 다른 비밀번호로 정해 주세요.');
  const P = await setPw(b.pw);
  await R.db.batch([R.db.prepare(`UPDATE users SET pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, now(), u.id), R.db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(u.id, R.th)]);
  await audit(R, 'pw', u.lid); return J({ ok: true });
}

/* ── 채널 권한 ── */
const stnsOf = u => String(u.stn || '').split(/[,\s/]+/).map(x => x.trim().toUpperCase()).filter(x => /^[A-Z]{3}$/.test(x));
function fixedOf(u) { const f = ['all', 'ops']; if (u.hq) f.push('h:' + u.hq); if (u.dept) f.push('d:' + u.dept); if (u.part) f.push(partKey(u.dept, u.part)); stnsOf(u).forEach(s => f.push('s:' + s)); return f; }
const PSEP = '›', partKey = (d, p) => 'p:' + (d || '') + PSEP + p, orgNm = s0 => String(s0 || '').split(PSEP).join('');   // 3.42.1: 파트 = 부서 + 파트(다른 부서의 같은 이름 파트를 나눔)
const isFixed = ch => ch === 'all' || ch === 'ops' || /^[dshp]:/.test(ch);
async function chInfo(R, ch) {   // {read, write, kind, mem}
  const u = R.me;
  if (isFixed(ch)) { const mine = fixedOf(u).includes(ch); return { fixed: 1, read: mine, write: mine && (ch === 'all' ? u.role === 'A' : u.role !== 'V'), kind: ch === 'all' || ch === 'ops' ? ch : ch[0] === 'd' ? 'dept' : ch[0] === 'h' ? 'hq' : ch[0] === 'p' ? 'part' : 'stn', mem: mine }; }
  const c = await R.db.prepare(`SELECT c.id, c.kind, c.nm, cm.mem FROM channels c LEFT JOIN ch_mem cm ON cm.ch=c.id AND cm.uid=? WHERE c.id=? AND c.del=0`).bind(u.id, ch).first();
  if (!c) return { read: false, write: false };
  const mem = !!c.mem; return { read: mem || c.kind === 'pub', write: (mem || c.kind === 'pub') && u.role !== 'V', kind: c.kind, mem, nm: c.nm };
}
function myChWhere(u, alias) {   // (ch IN fixed OR ch IN 내가 멤버인 채널) — 바인드 값 함께 반환
  const f = fixedOf(u), col = (alias ? alias + '.' : '') + 'ch';
  return { sql: `(${col} IN (${f.map(() => '?').join(',')}) OR ${col} IN (SELECT ch FROM ch_mem WHERE uid=? AND mem=1))`, args: f.concat([u.id]) };
}
function msgOut(r, re) { return { id: r.id, ch: r.ch, uid: r.uid, p: r.parent || '', x: r.del ? '' : (r.body || ''), cd: r.del || !r.card ? null : JSON.parse(r.card), t: r.t, ev: r.ev, ed: r.edited ? 1 : 0, del: r.del ? 1 : 0, ment: r.del ? '' : (r.ment || ''), mo: r.del ? '' : (r.mord || ''), re: re || {} }; }
async function reactsFor(R, where, args) {
  const rs = (await R.db.prepare(`SELECT r.msg, r.uid, r.k FROM reacts r JOIN msgs m ON m.id=r.msg WHERE ${where}`).bind(...args).all()).results || [], out = {};
  for (const x of rs) { const o = out[x.msg] || (out[x.msg] = {}); (o[x.k] || (o[x.k] = [])).push(x.uid); }
  return out;
}

/* ── 동기화 ── */
async function sync(R) {
  const u = R.me, q = R.url.searchParams, ev = Math.max(0, parseInt(q.get('ev') || '0', 10) || 0), cv = q.get('cv') || '', open = q.get('open') || '';
  const out = { ok: true }, t = now(), idle = q.get('idle') === '1' ? 1 : 0;
  if (t - (u.seen || 0) > PRES_W || (u.idle || 0) !== idle) await R.db.prepare(`UPDATE users SET seen=?, idle=? WHERE id=?`).bind(t, idle, u.id).run();   // 접속 표시: 1분에 한 번만 기록
  out.on = await presence(R, t);
  const mx = await R.db.prepare(`SELECT COALESCE(MAX(ev), 0) AS e FROM msgs`).first(); out.ev = mx ? mx.e : 0;
  if (ev > 0 && out.ev > ev) {
    const W = myChWhere(u, 'm'); let sql = `m.ev>? AND ${W.sql}`, args = [ev].concat(W.args);
    if (open && !isFixed(open)) { const ci = await chInfo(R, open); if (ci.read && !ci.mem) { sql = `m.ev>? AND (${W.sql} OR m.ch=?)`; args = args.concat([open]); } }
    const rows = (await R.db.prepare(`SELECT m.* FROM msgs m WHERE ${sql} ORDER BY m.ev LIMIT 300`).bind(...args).all()).results || [];
    const re = await reactsFor(R, sql, args);
    out.msgs = rows.map(r => msgOut(r, re[r.id]));
    if (rows.length === 300) { out.more = 1; out.ev = rows[rows.length - 1].ev; }
  } else out.msgs = [];
  const cvr = await R.db.prepare(`SELECT v FROM meta WHERE k='cv'`).first(); out.cv = cvr ? cvr.v : '';
  if (cv !== out.cv) Object.assign(out, await chanList(R));
  return J(out);
}
/* 3.42: 접속 표시 — 최근 5분 안에 확인한 사람(1 = 접속 중, 2 = 자리 비움: 10분 넘게 움직임 없음 · 창을 내려 둠). 시연용 가상 직원은 정해진 모양 */
const PRES_W = 60e3, PRES_ON = 5 * 60e3;
async function presence(R, t) {
  const o = {}, rs = (await R.db.prepare(`SELECT id, seen, idle, bot FROM users WHERE del=0 AND (seen>? OR (bot=1 AND demo=1))`).bind(t - PRES_ON).all()).results || [];
  for (const x of rs) { if (x.bot) { const n = [...x.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 5; if (n) o[x.id] = n === 1 ? 2 : 1; } else o[x.id] = x.idle ? 2 : 1; }
  return o;
}
async function chanList(R) {
  const u = R.me, db = R.db, f = fixedOf(u);
  const users = ((await db.prepare(`SELECT * FROM users WHERE del=0 ORDER BY dept, nm`).all()).results || []).map(x => { const o = pub(x); if (u.role === 'A') { o.lid = x.lid; o.must_change = x.must_change ? 1 : 0; } return o; });
  const MU = {}; ((await db.prepare(`SELECT ch FROM ch_mem WHERE uid=? AND mute=1`).bind(u.id).all()).results || []).forEach(x => MU[x.ch] = 1);
  const W0 = myChWhere(u, 'p'), PN = {}; ((await db.prepare(`SELECT p.ch, p.msg FROM pins p JOIN msgs m ON m.id=p.msg WHERE m.del=0 AND ${W0.sql} ORDER BY p.t`).bind(...W0.args).all()).results || []).forEach(x => (PN[x.ch] || (PN[x.ch] = [])).push(x.msg));
  const cs = (await db.prepare(`SELECT c.id, c.nm, c.kind, c.topic, c.by_uid, c.demo, cm.mem, cm.last_read FROM channels c LEFT JOIN ch_mem cm ON cm.ch=c.id AND cm.uid=? WHERE c.del=0 AND (cm.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const mem = (await db.prepare(`SELECT x.ch, x.uid FROM ch_mem x JOIN channels c ON c.id=x.ch LEFT JOIN ch_mem me ON me.ch=c.id AND me.uid=? WHERE x.mem=1 AND c.del=0 AND (me.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const M = {}; mem.forEach(x => (M[x.ch] || (M[x.ch] = [])).push(x.uid));
  const W = myChWhere(u, 'm');
  const un = (await db.prepare(`SELECT m.ch, COUNT(*) AS n FROM msgs m LEFT JOIN ch_mem cm ON cm.ch=m.ch AND cm.uid=? WHERE m.del=0 AND m.parent IS NULL AND m.uid<>? AND m.t > COALESCE(cm.last_read, ?) AND ${W.sql} GROUP BY m.ch`).bind(u.id, u.id, u.ct || 0, ...W.args).all()).results || [];
  const last = (await db.prepare(`SELECT m.ch, MAX(m.t) AS t FROM msgs m WHERE m.del=0 AND ${W.sql} GROUP BY m.ch`).bind(...W.args).all()).results || [];
  const UN = {}, LT = {}; un.forEach(x => UN[x.ch] = x.n); last.forEach(x => LT[x.ch] = x.t);
  const chans = f.map(id => ({ id, nm: id === 'all' ? '전사 공지' : id === 'ops' ? '운항 상황' : id.slice(2).split(PSEP).pop(), k: id === 'all' || id === 'ops' ? id : id[0] === 'd' ? 'dept' : id[0] === 'h' ? 'hq' : id[0] === 'p' ? 'part' : 'stn', auto: 1, in: 1, ro: id === 'all' && u.role !== 'A' ? 1 : 0, un: UN[id] || 0, lt: LT[id] || 0, mute: MU[id] || 0, pins: PN[id] || [] }))
    .concat(cs.map(c => ({ id: c.id, nm: c.nm || '', k: c.kind, topic: c.topic || '', by: c.by_uid, in: c.mem ? 1 : 0, mem: M[c.id] || [], un: c.mem ? UN[c.id] || 0 : 0, lt: LT[c.id] || 0, demo: c.demo ? 1 : 0, mute: MU[c.id] || 0, pins: c.mem || c.kind === 'pub' ? PN[c.id] || [] : [] })));
  const dm = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo=1 AND del=0`).first();
  const depts = ((await db.prepare(`SELECT nm, hq, head, ord FROM depts WHERE del=0 ORDER BY ord, nm`).all()).results || []);
  const lk = await db.prepare(`SELECT v FROM settings WHERE k='links'`).first();
  const em = await db.prepare(`SELECT COUNT(*) AS n, COALESCE(MAX(t), 0) AS t FROM emoji`).first();
  return { me: pub(u, true), users, chans, depts, links: lk ? lk.v : '', emv: em ? em.n + ':' + em.t : '', demo: dm && dm.n ? 1 : 0 };
}
async function hist(R, ch) {
  const ci = await chInfo(R, ch); if (!ci.read) return NF();
  const before = parseInt(R.url.searchParams.get('before') || '0', 10) || 0;
  const sql = `m.ch=? AND m.t<?`, args = [ch, before || now() + 1e9];
  const rows = ((await R.db.prepare(`SELECT m.* FROM msgs m WHERE ${sql} ORDER BY m.t DESC LIMIT 200`).bind(...args).all()).results || []).reverse();
  if (!rows.length) return J({ ok: true, msgs: [] });
  const re = await reactsFor(R, `${sql} AND m.t>=?`, args.concat([rows[0].t]));
  return J({ ok: true, msgs: rows.map(r => msgOut(r, re[r.id])), more: rows.length === 200 ? 1 : 0 });
}

/* ── 채널 · DM ── */
async function sysMsg(db, ch, text, extra) { return putMsg(db, Object.assign({ ch, uid: 'sys', body: text }, extra || {})); }
async function putMsg(db, o) {
  const id = o.id || rid('m'), t = o.t || now();
  await db.prepare(`INSERT INTO msgs(id, ch, uid, parent, body, card, ckey, demo, ment, mord, t, ev) VALUES(?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs))`).bind(id, o.ch, o.uid, N(o.parent || null), o.body || '', o.card ? JSON.stringify(o.card) : null, N(o.ckey || null), o.demo ? 1 : 0, o.ment || '', o.mord || '', t).run();
  return id;
}
async function usersExist(db, ids) { if (!ids.length) return []; const r = (await db.prepare(`SELECT id, nm FROM users WHERE del=0 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || []; return r; }
async function chNew(R) {
  const b = R.body, u = R.me, nm = str(b.nm, 40).replace(/^#+/, '').trim(), kind = b.kind === 'priv' ? 'priv' : 'pub', topic = str(b.topic, 80);
  if (u.role === 'V') return E('조회 권한으로는 채널을 만들 수 없습니다.', 403);
  if (!nm) return E('채널 이름을 입력해 주세요.');
  const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM audit WHERE uid=? AND act='ch_new' AND t>?`).bind(u.id, now() - 3600e3).first(); if (n && n.n >= 10) return E('채널은 1시간에 10개까지 만들 수 있습니다.', 429);
  const dup = await R.db.prepare(`SELECT 1 AS x FROM channels WHERE del=0 AND kind IN ('pub','priv') AND lower(nm)=lower(?)`).bind(nm).first(); if (dup) return E('같은 이름의 채널이 있습니다.');
  const want = Array.isArray(b.mem) ? [...new Set(b.mem.filter(x => typeof x === 'string' && x !== u.id))].slice(0, 200) : [];
  const ok = (await usersExist(R.db, want)).map(x => x.id), id = rid('c'), t = now();
  await R.db.batch([R.db.prepare(`INSERT INTO channels(id, nm, kind, ref, topic, by_uid, t, u) VALUES(?,?,?,?,?,?,?,?)`).bind(id, nm, kind, id, topic, u.id, t, t)].concat([u.id].concat(ok).map(x => R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?)`).bind(id, x, t, t))));
  await sysMsg(R.db, id, `${u.nm}님이 ${kind === 'priv' ? '비공개 ' : ''}채널을 만들었습니다${ok.length ? ` — ${ok.length + 1}명` : ''}.`);
  await bump(R.db).run(); await audit(R, 'ch_new', nm);
  return J({ ok: true, id });
}
async function join(db, ch, uid, t) { await db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mem=1, u=excluded.u`).bind(ch, uid, t, t).run(); }
async function chAct(R, ch, act) {
  const u = R.me, ci = await chInfo(R, ch), t = now();
  if (!ci.read) return NF();
  if (act === 'read') { const v = Math.min(parseInt(R.body.t, 10) || t, t); await R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,0,?,?) ON CONFLICT(ch, uid) DO UPDATE SET last_read=CASE WHEN ch_mem.last_read > excluded.last_read THEN ch_mem.last_read ELSE excluded.last_read END, u=excluded.u`).bind(ch, u.id, v, t).run(); return J({ ok: true }); }
  if (act === 'mute') { const on = R.body.on ? 1 : 0; await R.db.batch([R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, mute, u) VALUES(?,?,0,0,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mute=excluded.mute, u=excluded.u`).bind(ch, u.id, on, t), bump(R.db)]); return J({ ok: true, on }); }
  if (ci.fixed || ci.kind === 'dm') return E('이 채널에서는 할 수 없습니다.', 400);
  if (act === 'join') { if (ci.kind !== 'pub') return NF(); if (!ci.mem) { await join(R.db, ch, u.id, t); await sysMsg(R.db, ch, `${u.nm}님이 채널에 참여했습니다.`); await bump(R.db).run(); } return J({ ok: true }); }
  if (act === 'leave') { if (!ci.mem) return J({ ok: true }); await R.db.prepare(`UPDATE ch_mem SET mem=0, u=? WHERE ch=? AND uid=?`).bind(t, ch, u.id).run(); await sysMsg(R.db, ch, `${u.nm}님이 채널을 나갔습니다.`); await bump(R.db).run(); return J({ ok: true }); }
  if (act === 'invite') {
    if (!ci.mem) return E('채널에 참여한 사람만 초대할 수 있습니다.', 403);
    const want = Array.isArray(R.body.uids) ? [...new Set(R.body.uids.filter(x => typeof x === 'string'))].slice(0, 100) : [], ok = await usersExist(R.db, want);
    if (!ok.length) return E('초대할 사람을 골라 주세요.');
    for (const x of ok) await join(R.db, ch, x.id, t);
    await sysMsg(R.db, ch, `${u.nm}님이 ${ok.map(x => x.nm).join(', ')}님을 초대했습니다.`); await bump(R.db).run(); await audit(R, 'invite', ch);
    return J({ ok: true });
  }
  return NF();
}
async function dmOpen(R) {
  const u = R.me, want = Array.isArray(R.body.uids) ? [...new Set(R.body.uids.filter(x => typeof x === 'string' && x !== u.id))] : [];
  const self = !want.length && R.body.self === true;   // 3.42: 나에게 보내기(나만 있는 대화)
  if (!self && (!want.length || want.length > 8)) return E('대화할 사람을 1 ~ 8명 골라 주세요.');
  const ok = await usersExist(R.db, want); if (ok.length !== want.length) return E('없는 사람이 있습니다.');
  const ids = [u.id].concat(want).sort(), ref = 'dm:' + ids.join(','), t = now();
  let c = await R.db.prepare(`SELECT id FROM channels WHERE ref=?`).bind(ref).first();
  if (!c) { const id = rid('d'); await R.db.batch([R.db.prepare(`INSERT INTO channels(id, nm, kind, ref, by_uid, t, u) VALUES(?,?,'dm',?,?,?,?) ON CONFLICT(ref) DO NOTHING`).bind(id, '', ref, u.id, t, t)]); c = await R.db.prepare(`SELECT id FROM channels WHERE ref=?`).bind(ref).first(); }
  for (const x of ids) await R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?) ON CONFLICT(ch, uid) DO UPDATE SET mem=1`).bind(c.id, x, t, t).run();
  await bump(R.db).run(); return J({ ok: true, id: c.id });
}

/* ── 글 ── */
async function rateMsg(R) { const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE uid=? AND t>?`).bind(R.me.id, now() - 60e3).first(); return n && n.n >= 30; }
async function post(R) {
  const u = R.me, b = R.body, ch = str(b.ch, 120), body = typeof b.x === 'string' ? b.x.replace(/\r\n?/g, '\n').trim().slice(0, 4000) : '', parent = str(b.p, 40);
  if (!body) return E('내용을 입력해 주세요.');
  const ci = await chInfo(R, ch); if (!ci.read) return NF(); if (!ci.write) return E(ch === 'all' ? '전사 공지는 관리자만 글을 올릴 수 있습니다.' : '이 채널에 글을 올릴 수 없습니다.', 403);
  if (await rateMsg(R)) return E('잠시 후 다시 보내 주세요(1분에 30개까지).', 429);
  if (parent) { const pp = await R.db.prepare(`SELECT ch, parent FROM msgs WHERE id=?`).bind(parent).first(); if (!pp || pp.ch !== ch || pp.parent) return E('답글을 달 글을 찾을 수 없습니다.'); }
  if (!ci.fixed && !ci.mem && ci.kind === 'pub') { await join(R.db, ch, u.id, now()); await bump(R.db).run(); }
  const M = await mentions(R, body, b.ment, ci, Array.isArray(b.mord) ? b.mord : []), id = await putMsg(R.db, { ch, uid: u.id, body, parent, ment: M.ment, mord: M.mord });
  await R.db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,?,?,?) ON CONFLICT(ch, uid) DO UPDATE SET last_read=excluded.last_read, u=excluded.u`).bind(ch, u.id, ci.fixed ? 0 : 1, now(), now()).run();
  if (ci.kind === 'dm') botDm(R, ch, id, body);
  const r = await R.db.prepare(`SELECT * FROM msgs WHERE id=?`).bind(id).first();
  return J({ ok: true, msg: msgOut(r) });
}
async function edit(R, id) {
  const r = await R.db.prepare(`SELECT * FROM msgs WHERE id=?`).bind(id).first();
  if (!r || r.del) return NF(); const ci = await chInfo(R, r.ch); if (!ci.read) return NF();
  if (r.uid !== R.me.id || r.card) return E('내가 쓴 글만 고치거나 지울 수 있습니다.', 403);
  if (R.m === 'DELETE') await R.db.prepare(`UPDATE msgs SET del=1, body='', ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(id).run();
  else { const body = typeof R.body.x === 'string' ? R.body.x.replace(/\r\n?/g, '\n').trim().slice(0, 4000) : ''; if (!body) return E('내용을 입력해 주세요.');
    const tick = v => String(v || '').replace(/^(\s*)\[[ xX]\]/gm, '$1[ ]'), ed = tick(body) === tick(r.body) ? (r.edited ? 1 : 0) : 1;   // 3.42: 할 일 체크만 바꾸면 「수정됨」을 붙이지 않음
    const M = ed === (r.edited ? 1 : 0) && tick(body) === tick(r.body) ? { ment: r.ment || '', mord: r.mord || '' } : await mentions(R, body, R.body.ment, ci, Array.isArray(R.body.mord) ? R.body.mord : []); /* S39-02: 할 일 체크만 바뀌면 저장된 언급 · 자리별 대상 그대로 */ await R.db.prepare(`UPDATE msgs SET body=?, ment=?, mord=?, edited=?, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(body, M.ment, M.mord, ed, id).run(); }
  return J({ ok: true });
}
async function react(R, id) {
  const k = R.body.k; if (!REACT.includes(k)) { const cm = typeof k === 'string' && /^c:e[0-9a-f]{18}$/.test(k) ? await R.db.prepare(`SELECT 1 AS x FROM emoji WHERE id=? AND del=0`).bind(k.slice(2)).first() : null; if (!cm) return E('쓸 수 없는 반응입니다.'); }
  const r = await R.db.prepare(`SELECT ch, del FROM msgs WHERE id=?`).bind(id).first(); if (!r || r.del) return NF();
  const ci = await chInfo(R, r.ch); if (!ci.read) return NF();
  const has = await R.db.prepare(`SELECT 1 AS x FROM reacts WHERE msg=? AND uid=? AND k=?`).bind(id, R.me.id, k).first();
  await R.db.batch([has ? R.db.prepare(`DELETE FROM reacts WHERE msg=? AND uid=? AND k=?`).bind(id, R.me.id, k) : R.db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,?,?)`).bind(id, R.me.id, k, now()),
    R.db.prepare(`UPDATE msgs SET ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(id)]);
  return J({ ok: true, on: !has });
}

/* ── 업무 시스템 카드(결항 · 시각 변경 · AOG) — 처리한 사람은 세션에서 ── */
async function card(R) {
  const u = R.me, b = R.body, c = b.card || {};
  if (!CARDK.includes(c.k)) return E('카드 형식이 맞지 않습니다.');
  const ttl = str(c.ttl, 80), ln = Array.isArray(c.ln) ? c.ln.filter(x => typeof x === 'string').slice(0, 5).map(x => x.slice(0, 120)) : [], go = typeof c.go === 'string' && /^[A-Za-z0-9|:_.\-]{1,80}$/.test(c.go) ? c.go : '', key = str(b.key, 100);
  if (!ttl) return E('카드 제목이 없습니다.');
  const cd = { k: c.k, ttl, ln: ln.concat([`처리 ${u.nm}`]), go, key };
  const stns = Array.isArray(b.stns) ? [...new Set(b.stns.filter(x => typeof x === 'string' && /^[A-Z]{3}$/.test(x)))].slice(0, 6) : [];
  const chs = ['ops'];
  for (const s of stns) { const x = await R.db.prepare(`SELECT 1 AS x FROM users WHERE del=0 AND (',' || upper(stn) || ',') LIKE ?`).bind('%,' + s + ',%').first(); if (x) chs.push('s:' + s); }
  if (await rateMsg(R)) return E('잠시 후 다시 시도해 주세요.', 429);
  const t = now(); let first = '';
  for (const ch of chs) {
    const old = key ? await R.db.prepare(`SELECT id FROM msgs WHERE ch=? AND ckey=? AND uid=? AND del=0 AND t>?`).bind(ch, key, u.id, t - 180e3).first() : null;
    let id;
    if (old) { id = old.id; await R.db.prepare(`UPDATE msgs SET body=?, card=?, edited=1, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(ttl, JSON.stringify(cd), id).run(); }
    else id = await putMsg(R.db, { ch, uid: u.id, body: ttl, card: cd, ckey: key });
    if (!first) first = id;
  }
  botCard(R, first, cd, stns);
  return J({ ok: true, id: first });
}

/* ── 시연: 가상 직원 답글(시연 자료가 있을 때만) ── */
const later = (R, ms, fn) => { const p = new Promise(r => setTimeout(r, ms)).then(fn).catch(() => { }); if (R.ctx && R.ctx.waitUntil) R.ctx.waitUntil(p); };
async function botCard(R, mid, cd, stns) {
  const bots = (await R.db.prepare(`SELECT id, dept, stn FROM users WHERE bot=1 AND demo=1 AND del=0`).all()).results || []; if (!bots.length || !mid) return;
  const occ = bots.find(x => x.dept === '운항통제실'), sb = bots.find(x => /지점/.test(x.dept) && stnsOf(x).some(s => stns.includes(s))), who = cd.k === 'aog' ? occ : (sb || occ); if (!who) return;
  const say = { aog: '확인했습니다. 대체 운항 기준으로 승무원 · 지상 조업 재배정 진행하겠습니다.', cnl: '결항 확인했습니다. 승객 재예약 · 안내 문자 발송 시작합니다.', dly: '시각 변경 확인했습니다. 카운터 · 게이트 안내 바꾸겠습니다.', ok: '다시 운항 확인했습니다.' }[cd.k];
  later(R, 3500, async () => { await putMsg(R.db, { ch: 'ops', uid: who.id, body: say, parent: mid, demo: 1 }); await R.db.batch([R.db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?) ON CONFLICT(msg, uid, k) DO NOTHING`).bind(mid, who.id, now()), R.db.prepare(`UPDATE msgs SET ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=?`).bind(mid)]); });
}
async function botDm(R, ch, mid, body) {
  const b = await R.db.prepare(`SELECT u.id, u.nm FROM ch_mem cm JOIN users u ON u.id=cm.uid WHERE cm.ch=? AND cm.mem=1 AND u.bot=1 AND u.del=0`).bind(ch).first(); if (!b) return;
  const pick = /\?|가능|될까|할까|언제/.test(body) ? '네, 가능합니다. 확인해서 바로 회신드리겠습니다.' : /감사|고맙/.test(body) ? '별말씀을요. 필요하시면 언제든 말씀 주세요.' : '확인했습니다. 진행 상황 공유드리겠습니다.';
  later(R, 2500, () => putMsg(R.db, { ch, uid: b.id, body: pick, demo: 1 }));
}

/* ── 관리자 ── */
const DEMO = [['P01', '정하늘', '영업기획팀', '', '팀장'], ['P02', '이서준', '영업기획팀', '', '대리'], ['P03', '박지민', '영업기획팀', '', '사원'], ['P04', '최민호', '운항통제실', '', '통제실장'], ['P05', '한유진', '운항통제실', '', '운항관리사'], ['P06', '오태양', '운항통제실', '', '운항관리사'],
  ['P07', '강도현', '정비통제팀', '', '팀장'], ['P08', '윤가람', '정비통제팀', '', '정비사'], ['P09', '김하은', '인천공항지점', 'ICN', '지점장'], ['P10', '서지우', '인천공항지점', 'ICN', '대리'], ['P11', '문채원', '김포공항지점', 'GMP', '지점장'], ['P12', '백승현', '부산지점', 'PUS', '지점장'],
  ['P13', '장예린', '제주지점', 'CJU', '지점장'], ['P14', '노준혁', '도쿄지점', 'NRT', '지점장'], ['P15', '임소율', '도쿄지점', 'NRT', '대리'], ['P16', '홍시우', '오사카지점', 'KIX', '지점장'], ['P17', '신다온', '후쿠오카지점', 'FUK', '지점장'], ['P18', '류나래', '인사팀', '', '과장']];
async function seed(R) {
  const db = R.db, me = R.me, t0 = now(), D = 864e5, at = (d, h, mi) => { const z = new Date(t0 - d * D + 9 * 3600e3); z.setUTCHours(h, mi, 0, 0); return Math.min(z.getTime() - 9 * 3600e3, t0 - 60000); };
  await unseed(db);
  const B = id => 'b_' + id, st = [];
  const HQ = { 영업기획팀: '영업본부', 도쿄지점: '영업본부', 오사카지점: '영업본부', 후쿠오카지점: '영업본부', 운항통제실: '운항본부', 정비통제팀: '운항본부', 인천공항지점: '공항서비스본부', 김포공항지점: '공항서비스본부', 부산지점: '공항서비스본부', 제주지점: '공항서비스본부', 인사팀: '경영지원본부' };
  const HEAD = { 영업기획팀: 'P01', 운항통제실: 'P04', 정비통제팀: 'P07', 인천공항지점: 'P09', 김포공항지점: 'P11', 부산지점: 'P12', 제주지점: 'P13', 도쿄지점: 'P14', 오사카지점: 'P16', 후쿠오카지점: 'P17', 인사팀: 'P18' };
  const PART = { P02: '노선기획파트', P03: '판매전략파트', P05: '운항관리파트', P06: '운항관리파트', P08: '라인정비파트', P10: '여객서비스파트' };   // 3.42: 파트(일부만)
  DEMO.forEach(([id, nm, dept, stn, ttl]) => st.push(db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, stn, ttl, role, bot, demo, ct, u) VALUES(?,?,?,?,?,?,?,?,'E',1,1,?,?)`).bind(B(id), null, nm, dept, HQ[dept] || '', PART[id] || '', stn, ttl, t0 - 30 * D, t0)));
  Object.keys(HQ).forEach((d, i) => st.push(db.prepare(`INSERT INTO depts(nm, hq, head, ord, demo, del, u) VALUES(?,?,?,?,1,0,?) ON CONFLICT(nm) DO NOTHING`).bind(d, HQ[d], B(HEAD[d]), i, t0)));
  const md = me.dept || '영업기획팀'; st.push(db.prepare(`UPDATE users SET dept=?, hq=COALESCE(NULLIF(hq, ''), ?) WHERE id=?`).bind(md, HQ[md] || '', me.id));
  const ch = (id, nm, k, mem, topic) => { st.push(db.prepare(`INSERT INTO channels(id, nm, kind, ref, topic, by_uid, demo, t, u) VALUES(?,?,?,?,?,?,1,?,?)`).bind(id, nm, k, id, topic || '', B('P02'), t0 - 20 * D, t0)); mem.forEach(u => st.push(db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES(?,?,1,?,?)`).bind(id, u === 'ME' ? me.id : B(u), u === 'ME' ? at(1, 9, 0) : t0, t0))); };
  ch('demo_c1', '노선-일본', 'pub', ['P01', 'P02', 'P03', 'P14', 'P15', 'P16', 'P17', 'ME'], '일본 노선 수요 · 증편 · 프로모션 협의');
  ch('demo_c2', '동계-스케줄', 'pub', ['P01', 'P02', 'P04', 'P05', 'ME'], '동계 시즌 스케줄 변경 · 기재 운용');
  ch('demo_c3', '연말 프로모션 TF', 'priv', ['P01', 'P02', 'P03', 'ME'], '12월 프로모션 준비(비공개)');
  const dmRef = 'dm:' + [me.id, B('P04')].sort().join(',');
  st.push(db.prepare(`INSERT INTO channels(id, nm, kind, ref, by_uid, demo, t, u) VALUES('demo_dm1', '', 'dm', ?, ?, 1, ?, ?)`).bind(dmRef, B('P04'), t0, t0));
  [me.id, B('P04')].forEach(u => st.push(db.prepare(`INSERT INTO ch_mem(ch, uid, mem, last_read, u) VALUES('demo_dm1', ?, 1, ?, ?)`).bind(u, u === me.id ? 0 : t0, t0)));
  await db.batch(st);
  const P = (c, by, t, x, p) => putMsg(db, { id: 'demo_' + rid('', 6), ch: c, uid: by === 'sys' ? 'sys' : B(by), body: x, parent: p || null, demo: 1, t });
  await P('all', 'P18', at(1, 9, 0), '[공지] 1월 1일부로 조직이 일부 바뀝니다. 바뀐 조직도는 Garrula에 자동으로 반영되며, 부서 · 공항 채널 인원도 함께 옮겨집니다.');
  await P('h:영업본부', 'P01', at(0, 8, 0), '영업본부 주간 회의는 이번 주부터 화요일 9시로 바꿉니다. 지점은 화상으로 참여해 주세요.');
  await P('all', 'P01', at(0, 8, 30), '동계 성수기 특별 운항 기간(12/20 ~ 1/5) 동안 각 지점 근무 협조 부탁드립니다. 지점별 인력 계획은 이번 주 금요일까지 공유해 주세요.');
  await P('ops', 'P05', at(0, 7, 40), '제주(CJU) 오후 강풍 예보 — 15시 ~ 18시 측풍 기준 근접 가능성이 있습니다. 해당 시간대 편은 지연 · 결항 대비 부탁드립니다.');
  const r1 = await P('ops', 'P13', at(0, 7, 52), '제주지점 확인했습니다. 대체 편 좌석 미리 확인해 두겠습니다.');
  await P('ops', 'P04', at(0, 8, 5), 'AOG · 결항 · 시각 변경은 바차트에서 처리하면 이 채널과 해당 공항 채널에 카드로 자동으로 올라옵니다. 카드에서 바로 바차트로 이동할 수 있습니다.');
  await P('d:영업기획팀', 'P02', at(1, 17, 20), '12월 3주차 예약률 정리했습니다 — 일본 노선 82% · 동남아 76% · 국내선 88%. 내일 오전 회의 때 같이 보시죠.');
  await P('d:영업기획팀', 'P01', at(1, 17, 45), '고맙습니다. 동남아는 1월 첫 주 프로모션 효과까지 같이 봐 주세요.');
  await P('d:영업기획팀', 'P03', at(0, 9, 10), '단체 문의 2건 들어왔습니다(1월 오사카 45명 · 2월 후쿠오카 30명). 단체 · 인센티브 화면에 등록해 두었습니다.');
  const t1 = await P('demo_c1', 'P17', at(1, 15, 5), '후쿠오카 1월 주말 수요가 강합니다. 토 · 일 증편 가능한지 검토 부탁드립니다.');
  await P('demo_c1', 'P02', at(1, 15, 30), '슬롯 · 기재 여유 확인해 보겠습니다.', t1); await P('demo_c1', 'P04', at(1, 16, 2), '주말 오후 기재 한 대 여유가 있습니다. 동계 스케줄 채널에 올려 주세요.', t1);
  await P('demo_c1', 'P16', at(0, 10, 12), '오사카 1월 단체 45명 건, 날짜 확정되면 지점에서 카운터 인원 맞추겠습니다.');
  await P('demo_c2', 'P05', at(1, 11, 0), '동계 스케줄 변경안 1차 — 1월 2주차부터 김포 – 제주 오전 편 15분 앞당김 검토 중입니다.');
  await P('demo_c3', 'P01', at(1, 18, 0), '연말 프로모션 문구 초안 공유합니다. 금요일까지 의견 주세요.');
  await P('s:NRT', 'P14', at(0, 6, 50), 'NRT 카운터 오픈 시각이 내일부터 출발 3시간 전으로 바뀝니다. 공항 안내 문구 바꿔 두었습니다.');
  await P('s:ICN', 'P09', at(0, 6, 20), '인천 오전 출발 편 탑승구 변경 2건 있습니다. 상세는 지점 현황에 올렸습니다.');
  await P('demo_dm1', 'P04', at(0, 9, 40), '오늘 오후 AOG 대응안 시뮬레이션 결과 공유 가능할까요? 동계 스케줄 회의 때 같이 보면 좋겠습니다.');
  await db.batch([db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?)`).bind(r1, B('P04'), t0), db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'ok',?)`).bind(t1, B('P01'), t0), db.prepare(`INSERT INTO reacts(msg, uid, k, t) VALUES(?,?,'👍',?)`).bind(t1, B('P16'), t0)]);
  await bump(db).run(); await audit(R, 'seed', '');
}
async function unseed(db) {
  await db.batch([
    db.prepare(`DELETE FROM reacts WHERE msg IN (SELECT id FROM msgs WHERE demo=1) OR uid IN (SELECT id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM msgs WHERE demo=1 OR ch IN (SELECT id FROM channels WHERE demo=1)`),
    db.prepare(`DELETE FROM ch_mem WHERE ch IN (SELECT id FROM channels WHERE demo=1) OR uid IN (SELECT id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM channels WHERE demo=1`),
    db.prepare(`DELETE FROM users WHERE demo=1`),
    db.prepare(`DELETE FROM depts WHERE demo=1`)
  ]);
}
async function admin(R) {
  const db = R.db, p = R.path, m = R.m, b = R.body || {};
  if (p[1] === 'users' && !p[2] && m === 'GET') return J({ ok: true, users: ((await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0 ORDER BY dept, nm`).all()).results || []).map(x => Object.assign(pub(x), { lid: x.lid, must_change: x.must_change ? 1 : 0, mob_open: x.mob_open ? 1 : 0 })) });
  if (p[1] === 'users' && !p[2] && m === 'POST') {
    const lid = str(b.lid, 30), nm = str(b.nm, 40), role = ['A', 'E', 'V'].includes(b.role) ? b.role : 'E';
    if (!lidOk(lid)) return E('ID는 영문 · 숫자 · . _ - 로 30자까지 정해 주세요.'); if (!nm) return E('이름을 입력해 주세요.');
    const dup = await db.prepare(`SELECT 1 AS x FROM users WHERE lower(lid)=lower(?)`).bind(lid).first(); if (dup) return E('이미 쓰는 ID입니다.');
    const tmp = tmpPw(), P = await setPw(tmp), id = rid('u'), t = now();
    const hq0 = await db.prepare(`SELECT hq FROM depts WHERE nm=? AND del=0`).bind(str(b.dept, 40)).first();
    await db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, role, email, tel, pw_salt, pw_hash, pw_iter, must_change, ct, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`).bind(id, lid, nm, orgNm(str(b.dept, 40)), hq0 ? hq0.hq : '', orgNm(str(b.part, 40)), str(b.ttl, 30), stnsOf({ stn: str(b.stn, 40) }).join(','), role, str(b.email, 80), str(b.tel, 30), P.salt, P.hash, P.iter, t, t).run();
    await bump(db).run(); await audit(R, 'user_new', lid);
    return J({ ok: true, id, tmp });
  }
  if (p[1] === 'users' && p[2]) {
    const x = await db.prepare(`SELECT * FROM users WHERE id=? AND del=0 AND bot=0`).bind(p[2]).first(); if (!x) return NF();
    if (p[3] === 'reset' && m === 'POST') {
      let lid = x.lid; if (!lid) { lid = str(b.lid, 30); if (!lidOk(lid)) return E('로그인 ID(사번)를 정해 주세요. 영문 · 숫자 · . _ - 30자까지.'); const dup = await db.prepare(`SELECT 1 AS x FROM users WHERE lower(lid)=lower(?)`).bind(lid).first(); if (dup) return E('이미 쓰는 ID입니다.'); }
      const tmp = tmpPw(), P = await setPw(tmp); await db.batch([db.prepare(`UPDATE users SET lid=?, pw_salt=?, pw_hash=?, pw_iter=?, must_change=1, u=? WHERE id=?`).bind(lid, P.salt, P.hash, P.iter, now(), x.id), bump(db), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id)]); await audit(R, 'user_reset', x.lid); return J({ ok: true, tmp }); }
    if (p[3] === 'del' && m === 'POST') {
      if (x.id === R.me.id) return E('지금 로그인한 본인은 삭제할 수 없습니다.');
      if (x.role === 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자는 삭제할 수 없습니다.'); }
      await db.batch([db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(now(), x.id), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), bump(db)]); await audit(R, 'user_del', x.lid); return J({ ok: true });
    }
    if (!p[3] && m === 'POST') {
      const role = ['A', 'E', 'V'].includes(b.role) ? b.role : x.role;
      if (x.role === 'A' && role !== 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자의 권한은 바꿀 수 없습니다.'); }
      const nd = b.dept != null ? orgNm(str(b.dept, 40)) : x.dept, hq = await db.prepare(`SELECT hq FROM depts WHERE nm=? AND del=0`).bind(nd).first();
      const st = [db.prepare(`UPDATE users SET hq=?, part=?, nm=?, dept=?, ttl=?, stn=?, role=?, email=?, tel=?, u=? WHERE id=?`).bind(hq ? hq.hq : '', b.part != null ? orgNm(str(b.part, 40)) : (b.dept != null && nd !== x.dept ? '' : x.part || ''), str(b.nm, 40) || x.nm, nd, b.ttl != null ? str(b.ttl, 30) : x.ttl, b.stn != null ? stnsOf({ stn: str(b.stn, 40) }).join(',') : x.stn, role, b.email != null ? str(b.email, 80) : x.email, b.tel != null ? str(b.tel, 30) : x.tel, now(), x.id), bump(db)];
      if (role !== x.role) st.push(db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(x.id, R.th || ''));
      await db.batch(st); await audit(R, 'user_edit', x.lid); return J({ ok: true });
    }
  }
  if (p[1] === 'org' && m === 'POST') return orgImport(R);
  if (p[1] === 'settings' && m === 'POST') {
    const links = String(b.links || '').split(/[,\s]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(x => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 30).join(',');
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('links', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(links, now()), bump(db)]); await audit(R, 'settings', 'links=' + links); return J({ ok: true, links });
  }
  if (p[1] === 'seed' && m === 'POST') { await seed(R); return J({ ok: true }); }
  if (p[1] === 'unseed' && m === 'POST') { await unseed(db); await bump(db).run(); await audit(R, 'unseed', ''); return J({ ok: true }); }
  if (p[1] === 'audit' && m === 'GET') return J({ ok: true, rows: (await db.prepare(`SELECT a.t, a.act, a.tgt, a.ua, u.nm FROM audit a LEFT JOIN users u ON u.id=a.uid ORDER BY a.id DESC LIMIT 100`).all()).results || [] });
  return NF();
}

/* ── 2차: 조직도 올리기(본부 · 부서 · 부서장 · 직원) — dry=1이면 바뀔 내용만, 0이면 적용 ──
   행: {lid(사번), nm, hq, dept, ttl, stn, email, tel, head(Y면 그 부서 부서장), role}. 사번으로 같은 사람을 찾고, 새 사람은 로그인 미발급으로 만듦(관리자가 「ID 발급」) */
async function orgImport(R) {
  const db = R.db, b = R.body, rows = Array.isArray(b.rows) ? b.rows.slice(0, 5000) : [], t = now(), dry = !!b.dry, retire = !!b.retire;
  const U = ((await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0`).all()).results || []), byLid = {}; U.forEach(x => { if (x.lid) byLid[x.lid.toLowerCase()] = x; });
  const D = {}, seen = new Set(), out = { move: [], add: [], same: 0, out: [], err: [], depts: 0, heads: [] }, ops = [];
  rows.forEach((r, i) => {
    const lid = str(r.lid, 30), nm = str(r.nm, 40), dept = orgNm(str(r.dept, 40)), hq = str(r.hq, 40), part = orgNm(str(r.part, 40));
    if (!nm || !dept || (lid && !lidOk(lid))) { out.err.push(i + 2); return; }
    if (!D[dept]) D[dept] = { nm: dept, hq, head: '', hn: '' }; else if (hq && !D[dept].hq) D[dept].hq = hq;
    const n = { nm, dept, hq: D[dept].hq || hq, part, ttl: str(r.ttl, 30), stn: stnsOf({ stn: str(r.stn, 40) }).join(','), email: str(r.email, 80), tel: str(r.tel, 30) };
    const x = lid ? byLid[lid.toLowerCase()] : U.find(y => !seen.has(y.id) && y.nm === nm && !y.lid);
    const isHead = /^(y|yes|o|1|부서장|예)$/i.test(String(r.head || '').trim());
    if (x) { seen.add(x.id); if (isHead) { D[dept].head = x.id; D[dept].hn = nm; }
      const ch = ['nm', 'dept', 'hq', 'part', 'ttl', 'stn'].filter(k => (x[k] || '') !== n[k]).concat(n.email && n.email !== (x.email || '') ? ['email'] : [], n.tel && n.tel !== (x.tel || '') ? ['tel'] : []);
      if (ch.length) { out.move.push({ nm, from: [x.hq, x.dept, x.part].filter(Boolean).join(' / '), to: [n.hq, n.dept, n.part].filter(Boolean).join(' / '), ch });
        ops.push(db.prepare(`UPDATE users SET nm=?, dept=?, hq=?, part=?, ttl=?, stn=?, email=?, tel=?, u=? WHERE id=?`).bind(n.nm, n.dept, n.hq, n.part, n.ttl, n.stn, n.email || x.email || '', n.tel || x.tel || '', t, x.id));
        if (x.dept !== n.dept) ops.push({ sys: 1, ch: 'd:' + x.dept, x: `조직 변경: ${nm}님이 ${n.dept}(으)로 이동했습니다.` }, { sys: 1, ch: 'd:' + n.dept, x: `조직 변경: ${nm}${n.ttl ? '(' + n.ttl + ')' : ''}님이 ${x.dept || '새 조직'}에서 합류했습니다.` }); }
      else out.same++;
    } else {
      if (lid && rows.findIndex(q => str(q.lid, 30).toLowerCase() === lid.toLowerCase()) !== i) { out.err.push(i + 2); return; }
      const id = rid('u'); if (isHead) { D[dept].head = id; D[dept].hn = nm; }
      out.add.push({ nm, to: [n.hq, n.dept, n.part].filter(Boolean).join(' / '), lid });
      ops.push(db.prepare(`INSERT INTO users(id, lid, nm, dept, hq, part, ttl, stn, email, tel, role, must_change, ct, u) VALUES(?,?,?,?,?,?,?,?,?,?,'E',1,?,?)`).bind(id, lid || null, n.nm, n.dept, n.hq, n.part, n.ttl, n.stn, n.email, n.tel, t, t));
      ops.push({ sys: 1, ch: 'd:' + n.dept, x: `조직 변경: ${nm}${n.ttl ? '(' + n.ttl + ')' : ''}님이 새로 합류했습니다.` });
    }
  });
  U.forEach(x => { if (!seen.has(x.id) && x.id !== R.me.id) out.out.push({ nm: x.nm, from: x.dept || '' }); });
  out.depts = Object.keys(D).length; Object.values(D).forEach(d => { if (d.head) out.heads.push(d.nm + ' — ' + d.hn); });
  if (dry || !rows.length) return J(Object.assign({ ok: true, dry: 1 }, out));
  if (out.err.length) return E(`이름 · 부서가 빈 줄이나 겹친 사번이 있습니다(${out.err.slice(0, 10).join(', ')}행). 고친 뒤 다시 올려 주세요.`);
  const st = ops.filter(o => !o.sys);
  st.push(db.prepare(`UPDATE depts SET del=1, u=?`).bind(t));
  Object.values(D).forEach((d, i) => st.push(db.prepare(`INSERT INTO depts(nm, hq, head, ord, del, u) VALUES(?,?,?,?,0,?) ON CONFLICT(nm) DO UPDATE SET hq=excluded.hq, head=excluded.head, ord=excluded.ord, del=0, u=excluded.u`).bind(d.nm, d.hq, d.head, i, t)));
  if (retire) U.forEach(x => { if (!seen.has(x.id) && x.id !== R.me.id) { st.push(db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(t, x.id)); st.push(db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id)); } });
  st.push(bump(db));
  for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50));
  for (const o of ops.filter(o => o.sys)) await sysMsg(db, o.ch, o.x);
  await sysMsg(db, 'all', `조직도가 바뀌었습니다 — 이동 · 변경 ${out.move.length}명 · 신규 ${out.add.length}명${retire && out.out.length ? ` · 퇴사 처리 ${out.out.length}명` : ''}. 본부 · 부서 · 공항 채널 인원이 자동으로 옮겨졌습니다.`);
  await audit(R, 'org', `move ${out.move.length} add ${out.add.length} out ${retire ? out.out.length : 0}`);
  return J(Object.assign({ ok: true }, out));
}

/* ── 3.41: 언급(@이름 · @채널) — 글에 실제로 「@이름」이 있는 사람만, @채널은 쓸 수 있는 사람만 ── */
/* 3.42.2(S37-02): @ 자리마다 아는 이름 중, 뒤가 끝 · 띄어쓰기 · 문장부호 · 조사(에게 · 님 · は 등)인 것 가운데 가장 긴 하나만. 「@운항지원팀장」(등록 안 된 말)은 아무도 부르지 않음. 화면 gAtList와 같은 규칙 */
const AT_SUF = /^(?:$|[\s.,!?;:)\]}>」』"'…·~&<\/\-]|(?:님|씨|께서|께|에게서|에게|한테|에서|에|의|은|는|이|가|을|를|과|와|도|만|이랑|랑|으로|로|부터|까지|처럼|보다|하고|이나|나|요|さん|様|さま|殿|へ|に|が|を|は|の|と|も|から|まで|より|で)+(?=$|[^가-힣A-Za-z0-9]))/;
function atList(body, names) {
  const out = [], x = String(body || ''); let i = -1;
  while ((i = x.indexOf('@', i + 1)) >= 0) { if (i > 0 && !/[\s(]/.test(x[i - 1])) continue; const rest = x.slice(i + 1); let best = ''; for (const n of names) if (n && n.length > best.length && rest.startsWith(n) && AT_SUF.test(rest.slice(n.length))) best = n; if (best) out.push(best); }
  return out;
}
const atHits = (body, names) => new Set(atList(body, names));
/* 3.42.3(S38-01): 화면이 보낸 「@ 자리별 고른 대상」 — @ 자리 수까지, 각 칸은 비우거나 확인된 언급(ment) 안의 것만 */
function mordOf(body, mo, ment, names) {
  if (!Array.isArray(mo) || !ment) return '';
  const ok = new Set(ment.split(',')), n = Math.min(atList(body, names).length, 40);
  const out = mo.slice(0, n).map(x => typeof x === 'string' && ok.has(x) && x !== '*' ? x : '');
  return out.some(Boolean) ? out.join(',') : '';
}
async function mentions(R, body, want, ci, mo) {
  const out = [], dm = !!(ci && ci.kind === 'dm'), W = Array.isArray(want) ? [...new Set(want.filter(x => typeof x === 'string'))] : [];
  if (!dm && /(^|\s)@채널(\s|$)/.test(body) && ci && ci.write) out.push('*');
  const grp = dm ? [] : W.filter(x => /^[hdp]:/.test(x)).slice(0, 10), ids = W.filter(x => !/^[hdp]:/.test(x)).slice(0, 30);   // 3.42: @본부 · @부서(팀) · @파트(부서 › 파트)
  if (!grp.length && !ids.length) return mo === undefined ? out.join(',') : { ment: out.join(','), mord: '' };
  const U = (await R.db.prepare(`SELECT id, nm, hq, dept, part FROM users WHERE del=0`).all()).results || [], names = new Set();
  U.forEach(x => { names.add(x.nm); if (!dm) { if (x.hq) names.add(x.hq); if (x.dept) names.add(x.dept); if (x.part) names.add(x.part); } });
  const hit = atHits(body, names);
  if (grp.length && ci && ci.write) for (const g of grp) { const k = g[0], v = g.slice(2), nm = k === 'p' ? v.split(PSEP).pop() : v; if (!nm || !hit.has(nm)) continue;
    if (U.some(x => k === 'h' ? x.hq === v : k === 'd' ? x.dept === v : x.part && partKey(x.dept, x.part) === g)) out.push(g); }
  ids.forEach(id => { const x = U.find(y => y.id === id); if (x && hit.has(x.nm)) out.push(x.id); });
  const ment = out.join(',');
  return mo === undefined ? ment : { ment, mord: mordOf(body, mo, ment, names) };
}
async function pinSave(R, id, act) {
  const r = await R.db.prepare(`SELECT ch, del FROM msgs WHERE id=?`).bind(id).first(); if (!r || r.del) return NF();
  const ci = await chInfo(R, r.ch); if (!ci.read) return NF(); const t = now();
  if (act === 'save') { const has = await R.db.prepare(`SELECT 1 AS x FROM saves WHERE uid=? AND msg=?`).bind(R.me.id, id).first(); await (has ? R.db.prepare(`DELETE FROM saves WHERE uid=? AND msg=?`).bind(R.me.id, id) : R.db.prepare(`INSERT INTO saves(uid, msg, t) VALUES(?,?,?)`).bind(R.me.id, id, t)).run(); return J({ ok: true, on: !has }); }
  if (!ci.write) return E('이 채널에서는 고정할 수 없습니다.', 403);
  const has = await R.db.prepare(`SELECT 1 AS x FROM pins WHERE ch=? AND msg=?`).bind(r.ch, id).first();
  if (!has) { const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM pins WHERE ch=?`).bind(r.ch).first(); if (n && n.n >= 30) return E('한 채널에 30개까지 고정할 수 있습니다.'); }
  await R.db.batch([has ? R.db.prepare(`DELETE FROM pins WHERE ch=? AND msg=?`).bind(r.ch, id) : R.db.prepare(`INSERT INTO pins(ch, msg, by_uid, t) VALUES(?,?,?,?)`).bind(r.ch, id, R.me.id, t), bump(R.db)]);
  if (!has) await sysMsg(R.db, r.ch, `${R.me.nm}님이 메시지를 고정했습니다.`);
  return J({ ok: true, on: !has });
}
async function listView(R, kind) {
  const u = R.me, W = myChWhere(u, 'm'), G = [u.id].concat(u.hq ? ['h:' + u.hq] : [], u.dept ? ['d:' + u.dept] : [], u.part ? [partKey(u.dept, u.part)] : []);   // 나 · 내 본부 · 부서 · 파트
  const sql = kind === 'saved' ? `SELECT m.* FROM saves s JOIN msgs m ON m.id=s.msg LEFT JOIN channels c ON c.id=m.ch WHERE s.uid=? AND m.del=0 AND (${W.sql} OR c.kind='pub') ORDER BY s.t DESC LIMIT 100`
    : `SELECT m.* FROM msgs m WHERE m.del=0 AND m.uid<>? AND (${G.map(() => `',' || m.ment || ',' LIKE ?`).join(' OR ')} OR ',' || m.ment || ',' LIKE '%,*,%') AND ${W.sql} ORDER BY m.t DESC LIMIT 100`;
  const args = kind === 'saved' ? [u.id].concat(W.args) : [u.id].concat(G.map(x => '%,' + x + ',%'), W.args);
  const rows = (await R.db.prepare(sql).bind(...args).all()).results || [];
  return J({ ok: true, msgs: rows.map(r => msgOut(r)) });
}
async function emojiNew(R) {
  const b = R.body, nm = str(b.nm, 20).replace(/^:+|:+$/g, ''), img = typeof b.img === 'string' ? b.img : '';
  if (!/^[0-9A-Za-z가-힣_-]{2,20}$/.test(nm)) return E('이름은 한글 · 영문 · 숫자 2 ~ 20자로 정해 주세요.');
  if (!/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 24000) return E('그림은 PNG · JPG · GIF · WEBP, 작게 줄인 것(약 16KB 이하)만 됩니다.');
  const n = await R.db.prepare(`SELECT COUNT(*) AS n FROM emoji WHERE del=0`).first(); if (n && n.n >= 200) return E('이모지는 회사 전체 200개까지 등록할 수 있습니다.');
  const d = await R.db.prepare(`SELECT COUNT(*) AS n FROM emoji WHERE by_uid=? AND t>?`).bind(R.me.id, now() - 864e5).first(); if (d && d.n >= 20) return E('이모지는 하루 20개까지 등록할 수 있습니다.', 429);
  const dup = await R.db.prepare(`SELECT 1 AS x FROM emoji WHERE nm=?`).bind(nm).first(); if (dup) return E('같은 이름의 이모지가 있습니다.');
  const id = rid('e'); await R.db.batch([R.db.prepare(`INSERT INTO emoji(id, nm, img, by_uid, t) VALUES(?,?,?,?,?)`).bind(id, nm, img, R.me.id, now()), bump(R.db)]);
  await audit(R, 'emoji', nm); return J({ ok: true, id });
}
