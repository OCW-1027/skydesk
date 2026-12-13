// Garrula 서버 — 로그인 · 세션 · 채널 · DM · 글 · 반응 · 업무 카드 · 짧은 주기 동기화 · 조직도 · 결재(3차).  © ac-note.com
// 설계: 인계/Garrula_서버보안_설계서_v1_2026-12-10.md
// 표준 Request/Response와 DB 어댑터(prepare · bind · first · all · run · batch)만 사용 → 사내 서버(Node.js)로 옮길 수 있음.
// SQL은 SQLite · PostgreSQL 공통 문법(예외: audit의 AUTOINCREMENT — PostgreSQL은 SERIAL).
const VER = 10, PW_ITER = 100000, IDLE = 12 * 3600e3, KEEP = 14 * 864e5, NOKEEP = 24 * 3600e3, TOUCH = 5 * 60e3;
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
  `CREATE TABLE IF NOT EXISTS saves(uid TEXT, msg TEXT, t INTEGER, PRIMARY KEY(uid, msg))`,
  /* 3차(VER 6): 결재 */
  `CREATE TABLE IF NOT EXISTS apv_forms(id TEXT PRIMARY KEY, nm TEXT, spec TEXT, ord INTEGER DEFAULT 0, demo INTEGER DEFAULT 0, del INTEGER DEFAULT 0, u INTEGER)`,
  `CREATE TABLE IF NOT EXISTS apv_docs(id TEXT PRIMARY KEY, dno TEXT, form TEXT, fnm TEXT, ttl TEXT, body TEXT, spec TEXT, by_uid TEXT, dept TEXT DEFAULT '', st TEXT, cur INTEGER, prev TEXT DEFAULT '', demo INTEGER DEFAULT 0, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS apvd_by ON apv_docs(by_uid, t)`,
  `CREATE TABLE IF NOT EXISTS apv_steps(doc TEXT, no INTEGER, kind TEXT, rule TEXT, PRIMARY KEY(doc, no))`,
  `CREATE TABLE IF NOT EXISTS apv_acts(doc TEXT, no INTEGER, uid TEXT, st TEXT, act_uid TEXT DEFAULT '', memo TEXT DEFAULT '', t INTEGER DEFAULT 0, PRIMARY KEY(doc, no, uid))`,
  `CREATE INDEX IF NOT EXISTS apva_uid ON apv_acts(uid, st)`,
  `CREATE TABLE IF NOT EXISTS apv_deleg(uid TEXT PRIMARY KEY, to_uid TEXT, from_t INTEGER, until_t INTEGER, ann INTEGER DEFAULT 0, u INTEGER)`,   // ann: 0 = 시작 전(위임받은 사람에게 아직 알리지 않음) · 1 = 알림(요청 카드 보냄) · 2 = 끝남
  `CREATE INDEX IF NOT EXISTS apvg_to ON apv_deleg(to_uid)`,
  `CREATE TABLE IF NOT EXISTS apv_seq(y INTEGER PRIMARY KEY, n INTEGER)`,
  `CREATE INDEX IF NOT EXISTS msg_ckey ON msgs(ckey)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS msg_apv1 ON msgs(ch, ckey) WHERE del=0 AND substr(ckey, 1, 4)='apv:'`   // 3.45.2(S61-03): 결재 카드는 채널 · 열쇠마다 지워지지 않은 것이 하나만 — 동시에 두 번 만들려 해도 한 장
];
const SCHEMA7 = [   // 4차(판 7): 웹 푸시 — 알림 받을 기기 · 사람별 알림 설정
  `CREATE TABLE IF NOT EXISTS push_subs(id TEXT PRIMARY KEY, uid TEXT, ep TEXT, p256dh TEXT, auth TEXT, pk TEXT, sth TEXT, ua TEXT, t INTEGER, last INTEGER, win INTEGER DEFAULT 0, n INTEGER DEFAULT 0, fail INTEGER DEFAULT 0)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS push_ep ON push_subs(ep)`,
  `CREATE INDEX IF NOT EXISTS push_uid ON push_subs(uid)`,
  `CREATE TABLE IF NOT EXISTS push_prefs(uid TEXT PRIMARY KEY, dm INTEGER DEFAULT 1, ment INTEGER DEFAULT 1, apv INTEGER DEFAULT 1, hide INTEGER DEFAULT 0, u INTEGER)`
];
const SCHEMA8 = [   // 판 8: 권한 — 시스템 × 단계 × 범위. 급여(pay) 권한은 요청(acl_req) → 급여 담당 책임자 승인 뒤에 생김
  `CREATE TABLE IF NOT EXISTS acl(id TEXT PRIMARY KEY, sys TEXT, lvl INTEGER, wk TEXT, who TEXT, scope TEXT, depts TEXT DEFAULT '', by_uid TEXT, ok_uid TEXT DEFAULT '', t INTEGER, u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS acl_one ON acl(sys, wk, who)`,
  `CREATE TABLE IF NOT EXISTS acl_req(id TEXT PRIMARY KEY, sys TEXT, lvl INTEGER, wk TEXT, who TEXT, scope TEXT, depts TEXT DEFAULT '', by_uid TEXT, t INTEGER, st TEXT, ok_uid TEXT DEFAULT '', ok_t INTEGER DEFAULT 0, memo TEXT DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS acl_req_st ON acl_req(st, t)`
];
const SCHEMA9 = [
  `CREATE TABLE IF NOT EXISTS hr_emp(uid TEXT PRIMARY KEY, eno TEXT DEFAULT '', join_d TEXT DEFAULT '', leave_d TEXT DEFAULT '', etype TEXT DEFAULT '', job TEXT DEFAULT 'gen', grade TEXT DEFAULT '', base TEXT DEFAULT '', st TEXT DEFAULT 'on', u INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS hr_eno ON hr_emp(eno) WHERE eno<>''`,
  `CREATE TABLE IF NOT EXISTS hr_moves(id TEXT PRIMARY KEY, uid TEXT, d TEXT, kind TEXT, chg TEXT, note TEXT DEFAULT '', doc TEXT DEFAULT '', by_uid TEXT, applied INTEGER DEFAULT 0, at INTEGER DEFAULT 0, t INTEGER)`,
  `CREATE INDEX IF NOT EXISTS hr_moves_due ON hr_moves(applied, d)`, `CREATE INDEX IF NOT EXISTS hr_moves_uid ON hr_moves(uid, d)`
];
const SCHEMA10 = [
  `CREATE TABLE IF NOT EXISTS wk_duties(id TEXT PRIMARY KEY, uid TEXT, kind TEXT, s INTEGER, e INTEGER, as_t INTEGER DEFAULT 0, ae_t INTEGER DEFAULT 0, ft INTEGER DEFAULT 0, aft INTEGER DEFAULT 0, ot INTEGER DEFAULT 0, night INTEGER DEFAULT 0, hol INTEGER DEFAULT 0, days REAL DEFAULT 0, legs TEXT DEFAULT '', comp TEXT DEFAULT '', rest_cls INTEGER DEFAULT 0, cc_extra INTEGER DEFAULT 0, ac_type TEXT DEFAULT '', src TEXT, ref TEXT DEFAULT '', st TEXT DEFAULT 'plan', ym TEXT, late INTEGER DEFAULT 0, note TEXT DEFAULT '', by_uid TEXT, t INTEGER, u INTEGER)`,
  `CREATE INDEX IF NOT EXISTS wk_uid_s ON wk_duties(uid, s)`, `CREATE INDEX IF NOT EXISTS wk_ym ON wk_duties(ym, uid)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wk_ref ON wk_duties(src, ref, uid) WHERE src='apv'`,
  `CREATE TABLE IF NOT EXISTS wk_close(ym TEXT PRIMARY KEY, st TEXT, by_uid TEXT, t INTEGER, n INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS wk_month(uid TEXT, ym TEXT, ft INTEGER DEFAULT 0, duty INTEGER DEFAULT 0, ot INTEGER DEFAULT 0, night INTEGER DEFAULT 0, hol INTEGER DEFAULT 0, lv REAL DEFAULT 0, n INTEGER DEFAULT 0, u INTEGER, PRIMARY KEY(uid, ym))`
];
const ALTER = [`ALTER TABLE users ADD COLUMN mk INTEGER DEFAULT 0`,   // 판 8: 메이커(제작사 계정)
  `ALTER TABLE users ADD COLUMN hq TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN mob_open INTEGER DEFAULT 0`,   // 2차
  `ALTER TABLE users ADD COLUMN st TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN st_txt TEXT DEFAULT ''`, `ALTER TABLE ch_mem ADD COLUMN mute INTEGER DEFAULT 0`, `ALTER TABLE msgs ADD COLUMN ment TEXT DEFAULT ''`,   // 3.41: 상태 · 알림 끄기 · 언급
  `ALTER TABLE users ADD COLUMN part TEXT DEFAULT ''`, `ALTER TABLE users ADD COLUMN seen INTEGER DEFAULT 0`, `ALTER TABLE users ADD COLUMN idle INTEGER DEFAULT 0`,   // 3.42: 파트 · 접속 표시
  `ALTER TABLE msgs ADD COLUMN mord TEXT DEFAULT ''`];   // 3.42.3: 언급 자리별 대상(글을 고칠 때 어느 @가 누구였는지)   // 3.42: 파트 · 접속 표시   // 3.41: 상태 · 알림 끄기 · 언급   // 2차(VER 2): 본부 · 개인 휴대폰
async function schema(db) {
  if (G.ok) return;
  let v = null; try { v = await db.prepare(`SELECT v FROM meta WHERE k='ver'`).first(); } catch (e) { v = null; }
  if (!v || +v.v < VER) {
    await db.batch(SCHEMA.concat(SCHEMA7, SCHEMA8, SCHEMA9, SCHEMA10).map(s => db.prepare(s)));
    for (const a of ALTER) { try { await db.prepare(a).run(); } catch (e) { } }   // 이미 있으면 건너뜀
    await db.batch([
      db.prepare(`INSERT INTO meta(k, v) VALUES('ipsalt', ?) ON CONFLICT(k) DO NOTHING`).bind(hex(rnd(16))),
      db.prepare(`INSERT INTO meta(k, v) VALUES('cv', ?) ON CONFLICT(k) DO NOTHING`).bind(String(now())),
      db.prepare(`UPDATE users SET mk=1 WHERE id=(SELECT id FROM users WHERE role='A' AND bot=0 AND del=0 ORDER BY ct, id LIMIT 1) AND NOT EXISTS (SELECT 1 FROM users WHERE mk=1 AND del=0)`),   // 판 8: 메이커가 없으면 가장 먼저 만든 관리자
      db.prepare(`INSERT INTO meta(k, v) VALUES('ver', ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v`).bind(String(VER))
    ].concat(APV_FORMS.map(([id, nm, spec], i) => db.prepare(`INSERT INTO apv_forms(id, nm, spec, ord, u) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(id, nm, JSON.stringify(spec), i, now()))));   // 3차: 기본 양식 4종(이미 있으면 그대로 — 관리자가 고친 것을 덮지 않음)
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
  if (p0 === 'cfg' && m === 'GET') { const c = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE bot=0 AND del=0`).first(); return J({ ok: true, on: true, setup: !(c && c.n), ver: VER, rec: recKey(env) ? 1 : 0, push: pushKey(env) ? 1 : 0 }); }
  if (p0 === 'setup' && m === 'POST') return setup(R);
  if (p0 === 'login' && m === 'POST') return login(R);
  if (p0 === 'recover' && m === 'POST') return recover(R);   // 3.44.3: 관리자 복구(Cloudflare 비밀값 G_RECOVERY)
  R.me = await session(R);
  if (p0 === 'logout' && m === 'POST') { if (R.th) await db.batch([db.prepare(`DELETE FROM sessions WHERE th=?`).bind(R.th), db.prepare(`DELETE FROM push_subs WHERE sth=?`).bind(R.th)]);   /* 4차: 로그아웃한 기기는 알림도 끊음 */ if (R.me) await db.prepare(`UPDATE users SET seen=0 WHERE id=?`).bind(R.me.id).run(); return J({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) }); }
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
  if (p0 === 'sessions' && path[1] === 'clear' && m === 'POST') { await db.batch([db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(R.me.id, R.th), db.prepare(`DELETE FROM push_subs WHERE uid=? AND (sth IS NULL OR sth<>?)`).bind(R.me.id, R.th)]); return J({ ok: true }); }
  if (p0 === 'me' && path[1] === 'away' && m === 'POST') { await db.prepare(`UPDATE users SET seen=0 WHERE id=?`).bind(R.me.id).run(); return J({ ok: true }); }   // 4차: 앱을 닫거나 가릴 때 화면이 알림 — 「보고 있는 중」 표시를 바로 내려 그 뒤의 글이 푸시로 가게(다른 기기가 켜져 있으면 그 기기의 다음 동기화가 다시 올림)
  if (p0 === 'push') return pushApi(R);
  if (p0 === 'acl') return aclApi(R);   // 판 8: 권한
  if (p0 === 'hr') return hrApi(R);   // 판 9: 인사
  if (p0 === 'wk') return wkApi(R);   // 판 10: 근무 기록 · 달 마감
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
  if (p0 === 'apv') return apvApi(R);   // 3차: 결재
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
function pub(u, self) { const o = { id: u.id, nm: u.nm, dept: u.dept || '', hq: u.hq || '', part: u.part || '', ttl: u.ttl || '', stn: u.stn || '', role: u.role, bot: u.bot ? 1 : 0, email: u.email || '', tel: u.tel || '', mob: u.mob_open || self ? u.mob || '' : '', st: u.st || '', stt: u.st_txt || '', inv: u.pw_hash || u.bot ? 0 : 1 }; if (self) { o.lid = u.lid; o.must_change = u.must_change ? 1 : 0; o.mob_open = u.mob_open ? 1 : 0; if (u.mk) o.mk = 1; } return o; }
function pwBad(pw, lid) { if (typeof pw !== 'string' || pw.length < 8) return '비밀번호는 8자 이상으로 정해 주세요.'; if (pw.length > 200) return '비밀번호가 너무 깁니다.'; const l = pw.toLowerCase(); if (lid && l === String(lid).toLowerCase()) return 'ID와 같은 비밀번호는 쓸 수 없습니다.'; if (COMMON.includes(l)) return '너무 흔한 비밀번호입니다. 다른 비밀번호로 정해 주세요.'; return ''; }
async function setPw(pw) { const salt = hex(rnd(16)); return { salt, hash: await pwHash(pw, salt, PW_ITER), iter: PW_ITER }; }
const lidOk = s => /^[A-Za-z0-9._-]{1,30}$/.test(s);
const bump = db => db.prepare(`UPDATE meta SET v=? WHERE k='cv'`).bind(String(now()) + hex(rnd(2)));

async function setup(R) {
  const b = R.body, lid = str(b.lid, 30), nm = str(b.nm, 40), dept = str(b.dept, 40) || '영업기획팀';
  if (!lidOk(lid)) return E('ID는 영문 · 숫자 · . _ - 로 30자까지 정해 주세요.'); if (!nm) return E('이름을 입력해 주세요.');
  const bad = pwBad(b.pw, lid); if (bad) return E(bad);
  const P = await setPw(b.pw), id = rid('u'), t = now();
  const r = await R.db.prepare(`INSERT INTO users(id, lid, nm, dept, role, mk, pw_salt, pw_hash, pw_iter, must_change, ct, u) SELECT ?,?,?,?,'A',1,?,?,?,0,?,? WHERE NOT EXISTS (SELECT 1 FROM users WHERE bot=0 AND del=0)`).bind(id, lid, nm, dept, P.salt, P.hash, P.iter, t, t).run();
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
  if (x) await R.db.batch([R.db.prepare(`UPDATE users SET del=0, role='A', pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, t, x.id), R.db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), R.db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id), bump(R.db)]);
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
  await R.db.batch([R.db.prepare(`UPDATE users SET pw_salt=?, pw_hash=?, pw_iter=?, must_change=0, u=? WHERE id=?`).bind(P.salt, P.hash, P.iter, now(), u.id), R.db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(u.id, R.th), R.db.prepare(`DELETE FROM push_subs WHERE uid=? AND (sth IS NULL OR sth<>?)`).bind(u.id, R.th)]);
  await audit(R, 'pw', u.lid); return J({ ok: true });
}

/* ── 채널 권한 ── */
const stnsOf = u => String(u.stn || '').split(/[,\s/]+/).map(x => x.trim().toUpperCase()).filter(x => /^[A-Z]{3}$/.test(x));
function fixedOf(u) { const f = ['all', 'ops', 'a:' + u.id]; if (u.hq) f.push('h:' + u.hq); if (u.dept && u.dept !== u.hq) f.push('d:' + u.dept);   /* 3차: a:<나> = 결재 알림(나만) · 본부 직속(부서 = 본부 이름)은 본부 채널 하나만 */ if (u.part) f.push(partKey(u.dept, u.part)); stnsOf(u).forEach(s => f.push('s:' + s)); return f; }
const PSEP = '›', partKey = (d, p) => 'p:' + (d || '') + PSEP + p, orgNm = s0 => String(s0 || '').split(PSEP).join('');   // 3.42.1: 파트 = 부서 + 파트(다른 부서의 같은 이름 파트를 나눔)
const isFixed = ch => ch === 'all' || ch === 'ops' || /^[dshpa]:/.test(ch);
async function chInfo(R, ch) {   // {read, write, kind, mem}
  const u = R.me;
  if (isFixed(ch)) { const mine = fixedOf(u).includes(ch); return { fixed: 1, read: mine, write: mine && !isApvCh(ch) && (ch === 'all' ? u.role === 'A' : u.role !== 'V'), kind: ch === 'all' || ch === 'ops' ? ch : isApvCh(ch) ? 'apv' : ch[0] === 'd' ? 'dept' : ch[0] === 'h' ? 'hq' : ch[0] === 'p' ? 'part' : 'stn', mem: mine }; }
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
  await hrTick(R);   // 판 9: 효력일이 된 발령 반영(하루 한 번)
  await apvDelegTick(R);   // 3.45.1(S60-02): 예정된 부재 위임의 시작 · 끝을 이 사람의 동기화 때 반영 — 새 카드(msgs) · 결재 숫자(cv가 올라 chanList)가 이 응답에 함께 나가도록 글을 읽기 전에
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
  const users = ((await db.prepare(`SELECT * FROM users WHERE del=0 ORDER BY dept, nm`).all()).results || []).map(x => { const o = pub(x); if (u.role === 'A') { o.lid = x.lid; if (x.mk) o.mk = 1; o.must_change = x.must_change ? 1 : 0; } return o; });
  const MU = {}; ((await db.prepare(`SELECT ch FROM ch_mem WHERE uid=? AND mute=1`).bind(u.id).all()).results || []).forEach(x => MU[x.ch] = 1);
  const W0 = myChWhere(u, 'p'), PN = {}; ((await db.prepare(`SELECT p.ch, p.msg FROM pins p JOIN msgs m ON m.id=p.msg WHERE m.del=0 AND ${W0.sql} ORDER BY p.t`).bind(...W0.args).all()).results || []).forEach(x => (PN[x.ch] || (PN[x.ch] = [])).push(x.msg));
  const cs = (await db.prepare(`SELECT c.id, c.nm, c.kind, c.topic, c.by_uid, c.demo, cm.mem, cm.last_read FROM channels c LEFT JOIN ch_mem cm ON cm.ch=c.id AND cm.uid=? WHERE c.del=0 AND (cm.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const mem = (await db.prepare(`SELECT x.ch, x.uid FROM ch_mem x JOIN channels c ON c.id=x.ch LEFT JOIN ch_mem me ON me.ch=c.id AND me.uid=? WHERE x.mem=1 AND c.del=0 AND (me.mem=1 OR c.kind='pub')`).bind(u.id).all()).results || [];
  const M = {}; mem.forEach(x => (M[x.ch] || (M[x.ch] = [])).push(x.uid));
  const W = myChWhere(u, 'm');
  const un = (await db.prepare(`SELECT m.ch, COUNT(*) AS n FROM msgs m LEFT JOIN ch_mem cm ON cm.ch=m.ch AND cm.uid=? WHERE m.del=0 AND m.parent IS NULL AND m.uid<>? AND m.t > COALESCE(cm.last_read, ?) AND ${W.sql} GROUP BY m.ch`).bind(u.id, u.id, u.ct || 0, ...W.args).all()).results || [];
  const last = (await db.prepare(`SELECT m.ch, MAX(m.t) AS t FROM msgs m WHERE m.del=0 AND ${W.sql} GROUP BY m.ch`).bind(...W.args).all()).results || [];
  const UN = {}, LT = {}; un.forEach(x => UN[x.ch] = x.n); last.forEach(x => LT[x.ch] = x.t);
  const chans = f.map(id => ({ id, nm: id === 'all' ? '전사 공지' : id === 'ops' ? '운항 상황' : isApvCh(id) ? '결재 알림' : id.slice(2).split(PSEP).pop(), k: id === 'all' || id === 'ops' ? id : isApvCh(id) ? 'apv' : id[0] === 'd' ? 'dept' : id[0] === 'h' ? 'hq' : id[0] === 'p' ? 'part' : 'stn', auto: 1, in: 1, ro: (id === 'all' && u.role !== 'A') || isApvCh(id) ? 1 : 0, un: UN[id] || 0, lt: LT[id] || 0, mute: MU[id] || 0, pins: PN[id] || [] }))
    .concat(cs.map(c => ({ id: c.id, nm: c.nm || '', k: c.kind, topic: c.topic || '', by: c.by_uid, in: c.mem ? 1 : 0, mem: M[c.id] || [], un: c.mem ? UN[c.id] || 0 : 0, lt: LT[c.id] || 0, demo: c.demo ? 1 : 0, mute: MU[c.id] || 0, pins: c.mem || c.kind === 'pub' ? PN[c.id] || [] : [] })));
  const dm = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE demo=1 AND del=0`).first();
  const depts = ((await db.prepare(`SELECT nm, hq, head, ord FROM depts WHERE del=0 ORDER BY ord, nm`).all()).results || []);
  const lk = await db.prepare(`SELECT v FROM settings WHERE k='links'`).first();
  const em = await db.prepare(`SELECT COUNT(*) AS n, COALESCE(MAX(t), 0) AS t FROM emoji`).first();
  return { me: pub(u, true), users, chans, depts, links: lk ? lk.v : '', emv: em ? em.n + ':' + em.t : '', demo: dm && dm.n ? 1 : 0, apv: { todo: await apvTodoN(R) } };
}
async function hist(R, ch) {
  const ci = await chInfo(R, ch); if (!ci.read) return NF();
  const before = parseInt(R.url.searchParams.get('before') || '0', 10) || 0;
  const sql = `m.ch=? AND m.t<?`, args = [ch, before || now() + 1e9];
  const rows = ((await R.db.prepare(`SELECT m.* FROM msgs m WHERE ${sql} ORDER BY m.t DESC LIMIT 200`).bind(...args).all()).results || []).reverse();
  if (!rows.length) return J({ ok: true, msgs: [] });
  /* 3.45.7(S66-02): 결재 알림 채널을 열 때, 이 쪽에 실린 열린 요청 카드가 지금도 유효한지 맞춰서 내보냄(처리할 수 없는 카드에 단추가 보이지 않게) */
  if (isApvCh(ch)) { try { const open = rows.filter(r => !r.del && r.card && r.card.indexOf('"st":"todo"') >= 0), fx = open.length ? await apvCardFix(R, open) : []; if (fx.length) { const M = {}; fx.forEach(x => M[x.id] = x.card); rows.forEach(r => { if (M[r.id]) r.card = M[r.id]; }); await bump(R.db).run(); } } catch (e) { } }
  const re = await reactsFor(R, `${sql} AND m.t>=?`, args.concat([rows[0].t]));
  return J({ ok: true, msgs: rows.map(r => msgOut(r, re[r.id])), more: rows.length === 200 ? 1 : 0 });
}

/* ── 채널 · DM ── */
async function sysMsg(db, ch, text, extra) { return putMsg(db, Object.assign({ ch, uid: 'sys', body: text }, extra || {})); }
/* 글 한 건을 넣는 문장을 만듦(putMsgStmt) — 다른 문장과 한 묶음(batch)으로 실행해야 할 때 씀. o.cond = { sql, bind }: 그 조건이 참일 때만 넣음(한 문장이라 조건 확인과 넣기 사이에 다른 요청이 끼어들 수 없음) — 결재 요청 카드용(3.45.3 S62-02) */
function putMsgStmt(db, o) {
  const id = o.id || rid('m'), t = o.t || now(), B = [id, o.ch, o.uid, N(o.parent || null), o.body || '', o.card ? JSON.stringify(o.card) : null, N(o.ckey || null), o.demo ? 1 : 0, o.ment || '', o.mord || '', t];
  return { id, stmt: db.prepare(`INSERT INTO msgs(id, ch, uid, parent, body, card, ckey, demo, ment, mord, t, ev) ${o.cond ? `SELECT ?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE ${o.cond.sql}` : `VALUES(?,?,?,?,?,?,?,?,?,?,?,(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs))`}${o.once ? ' ON CONFLICT DO NOTHING' : ''}`).bind(...B, ...(o.cond ? o.cond.bind : [])) };
}
async function putMsg(db, o) {
  const q = putMsgStmt(db, o), r = await q.stmt.run();
  if (o.cond && !(r.meta && r.meta.changes)) return '';   // 조건에 걸려 넣지 않음
  return q.id;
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
  bg(R, pushPost(R, ci, ch, id, body, M.ment));   // 4차: DM · 나를 부른 글 → 웹 푸시(응답을 기다리지 않고 뒤에서 — 받는 사람을 고르는 조회까지 포함)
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
const bg = (R, p) => { const q = Promise.resolve(p).catch(() => { }); if (R.ctx && R.ctx.waitUntil) R.ctx.waitUntil(q); };   // 응답 뒤에도 끝까지 실행되게 맡김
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
  ['P13', '장예린', '제주지점', 'CJU', '지점장'], ['P14', '노준혁', '도쿄지점', 'NRT', '지점장'], ['P15', '임소율', '도쿄지점', 'NRT', '대리'], ['P16', '홍시우', '오사카지점', 'KIX', '지점장'], ['P17', '신다온', '후쿠오카지점', 'FUK', '지점장'], ['P18', '류나래', '인사팀', '', '과장'],
  ['P19', '권태호', '영업본부', '', '본부장'], ['P20', '배수연', '운항본부', '', '본부장'], ['P21', '조민재', '공항서비스본부', '', '본부장'], ['P22', '안지호', '경영지원본부', '', '본부장']];   // 3차: 본부장(부서 = 본부 이름 — 결재선의 두 번째 단계)
async function seed(R) {
  const db = R.db, me = R.me, t0 = now(), D = 864e5, at = (d, h, mi) => { const z = new Date(t0 - d * D + 9 * 3600e3); z.setUTCHours(h, mi, 0, 0); return Math.min(z.getTime() - 9 * 3600e3, t0 - 60000); };
  await unseed(db);
  const B = id => 'b_' + id, st = [];
  const HQ = { 영업기획팀: '영업본부', 도쿄지점: '영업본부', 오사카지점: '영업본부', 후쿠오카지점: '영업본부', 운항통제실: '운항본부', 정비통제팀: '운항본부', 인천공항지점: '공항서비스본부', 김포공항지점: '공항서비스본부', 부산지점: '공항서비스본부', 제주지점: '공항서비스본부', 인사팀: '경영지원본부', 영업본부: '영업본부', 운항본부: '운항본부', 공항서비스본부: '공항서비스본부', 경영지원본부: '경영지원본부' };
  const HEAD = { 영업기획팀: 'P01', 운항통제실: 'P04', 정비통제팀: 'P07', 인천공항지점: 'P09', 김포공항지점: 'P11', 부산지점: 'P12', 제주지점: 'P13', 도쿄지점: 'P14', 오사카지점: 'P16', 후쿠오카지점: 'P17', 인사팀: 'P18', 영업본부: 'P19', 운항본부: 'P20', 공항서비스본부: 'P21', 경영지원본부: 'P22' };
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
  /* 3차: 결재 시연 문서 3건 — ① 내가 합의할 문서(진행 중) ② 내가 올려 승인된 문서 ③ 내가 참조인 문서 */
  const F = {}; ((await db.prepare(`SELECT id, nm, spec FROM apv_forms WHERE del=0`).all()).results || []).forEach(f => F[f.id] = f);
  const doc = async (fid, ttl, body, by, steps, st, cur, t) => {
    const f = F[fid]; if (!f) return; const spec = jp(f.spec, {}), y = new Date(t0 + 9 * 3600e3).getUTCFullYear(), sq = await db.prepare(`INSERT INTO apv_seq(y, n) VALUES(?, 1) ON CONFLICT(y) DO UPDATE SET n=apv_seq.n+1 RETURNING n`).bind(y).first();
    const id = 'demo_' + rid('q', 8), dno = `${y}-${String(sq ? sq.n : 0).padStart(4, '0')}`, uid = x => x === 'ME' ? me.id : B(x), q = [db.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, demo, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?)`).bind(id, dno, f.id, f.nm, ttl, JSON.stringify(body), JSON.stringify({ fields: spec.fields, agr_block: spec.agr_block }), uid(by), by === 'ME' ? md : (DEMO.find(x => x[0] === by) || [])[2] || '', st, cur, t, t0)];
    steps.forEach((s2, i) => { q.push(db.prepare(`INSERT INTO apv_steps(doc, no, kind, rule) VALUES(?,?,?,?)`).bind(id, i + 1, s2[0], 'all')); s2[1].forEach(([x, a, memo]) => q.push(db.prepare(`INSERT INTO apv_acts(doc, no, uid, st, act_uid, memo, t) VALUES(?,?,?,?,?,?,?)`).bind(id, i + 1, uid(x), a, a === 'wait' ? '' : s2[0] === 'ref' ? 'sys' : uid(x), memo || '', a === 'wait' ? 0 : t + (i + 1) * 1800e3))); });
    await db.batch(q); return { id, dno, fnm: f.nm, ttl, by_uid: uid(by) };
  };
  const card = (d, st, ln, key, t) => d && putMsg(db, { id: 'demo_' + rid('', 6), ch: apvCh(me.id), uid: 'sys', body: `${d.fnm} — ${d.ttl}`, card: apvCard(d, st, ln), ckey: key, demo: 1, t });
  const d1 = await doc('f_grp', '1월 오사카 단체 45명 특가', { route: 'ICN – KIX', date: new Date(t0 + 30 * D).toISOString().slice(0, 10), pax: 45, fare: 168000, why: '여행사 단체(45명) — 정상 운임 대비 12% 할인 요청, 좌석 여유 편 한정' }, 'P02', [['apv', [['P01', 'ok', '조건 확인했습니다.']]], ['agr', [['ME', 'wait'], ['P04', 'ok', '해당 편 좌석 여유 있습니다.']]], ['apv', [['P19', 'wait']]]], 'run', 2, at(0, 9, 30));
  await card(d1, 'todo', ['기안 이서준 · 영업기획팀', '2/3단계 · 합의 · 2명 모두'], d1 ? `apv:${d1.id}:2` : '', at(0, 10, 5));
  const d2 = await doc('f_leave', '연차 휴가(12/29 ~ 12/30)', { kind: '연차', from: `${new Date(t0).getUTCFullYear()}-12-29`, to: `${new Date(t0).getUTCFullYear()}-12-30`, why: '개인 사유 · 업무는 이서준 대리에게 인계' }, 'ME', [['apv', [['P01', 'ok', '잘 다녀오세요.']]]], 'done', 1, at(2, 14, 0));
  await card(d2, 'done', ['결재가 모두 끝났습니다.'], d2 ? `apv:${d2.id}:end` : '', at(2, 15, 0));
  const d3 = await doc('f_exp', '동계 프로모션 인쇄물 제작비', { amt: '380000', use: '공항 카운터 안내 인쇄물', detail: 'A3 포스터 200장 · 리플릿 2,000부' }, 'P03', [['apv', [['P01', 'ok', '진행하세요.']]], ['ref', [['ME', 'ok']]]], 'done', 2, at(1, 11, 0));
  await card(d3, 'info', ['기안 박지민 · 영업기획팀', '2/2단계 · 참조', '열람만 하면 됩니다.'], d3 ? `apv:${d3.id}:2` : '', at(1, 11, 40));
  await bump(db).run(); await audit(R, 'seed', '');
}
async function unseed(db) {
  /* 3차: 시연 문서와, 가상 직원이 기안자 · 결재선에 들어 있는 문서(가상 직원이 사라지면 진행할 수 없음)를 함께 지움 */
  const ids = ((await db.prepare(`SELECT id FROM apv_docs WHERE demo=1 OR by_uid IN (SELECT id FROM users WHERE demo=1) OR id IN (SELECT doc FROM apv_acts WHERE uid IN (SELECT id FROM users WHERE demo=1))`).all()).results || []).map(x => x.id);
  for (let i = 0; i < ids.length; i += 20) await db.batch(ids.slice(i, i + 20).flatMap(id => [db.prepare(`DELETE FROM msgs WHERE substr(ckey, 1, ?)=?`).bind(`apv:${id}:`.length, `apv:${id}:`), db.prepare(`DELETE FROM apv_acts WHERE doc=?`).bind(id), db.prepare(`DELETE FROM apv_steps WHERE doc=?`).bind(id), db.prepare(`DELETE FROM apv_docs WHERE id=?`).bind(id)]));
  await db.batch([
    db.prepare(`DELETE FROM msgs WHERE ch IN (SELECT 'a:' || id FROM users WHERE demo=1)`),
    db.prepare(`DELETE FROM apv_deleg WHERE uid IN (SELECT id FROM users WHERE demo=1) OR to_uid IN (SELECT id FROM users WHERE demo=1)`),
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
      const tmp = tmpPw(), P = await setPw(tmp); await db.batch([db.prepare(`UPDATE users SET lid=?, pw_salt=?, pw_hash=?, pw_iter=?, must_change=1, u=? WHERE id=?`).bind(lid, P.salt, P.hash, P.iter, now(), x.id), bump(db), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id)]); await audit(R, 'user_reset', x.lid); return J({ ok: true, tmp }); }
    if (p[3] === 'maker' && m === 'POST') return aclMaker(R, x);   // 판 8: 메이커 지정 · 해제(메이커만)
    if (p[3] === 'del' && m === 'POST') {
      if (x.id === R.me.id) return E('지금 로그인한 본인은 삭제할 수 없습니다.');
      if (x.mk) return E('메이커 계정은 삭제할 수 없습니다. 메이커 지정을 먼저 풀어 주세요.');
      if (x.role === 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자는 삭제할 수 없습니다.'); }
      await db.batch([db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(now(), x.id), db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id), db.prepare(`DELETE FROM apv_deleg WHERE uid=? OR to_uid=?`).bind(x.id, x.id), bump(db)]); await audit(R, 'user_del', x.lid); await apvDelegOffSafe(R, x.id); return J({ ok: true });
    }
    if (!p[3] && m === 'POST') {
      const role = ['A', 'E', 'V'].includes(b.role) ? b.role : x.role;
      if (x.mk && role !== 'A') return E('메이커 계정은 관리자여야 합니다. 메이커 지정을 먼저 풀어 주세요.');
      if (x.role === 'A' && role !== 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자의 권한은 바꿀 수 없습니다.'); }
      const nd = b.dept != null ? orgNm(str(b.dept, 40)) : x.dept, hq = await db.prepare(`SELECT hq FROM depts WHERE nm=? AND del=0`).bind(nd).first();
      const st = [db.prepare(`UPDATE users SET hq=?, part=?, nm=?, dept=?, ttl=?, stn=?, role=?, email=?, tel=?, u=? WHERE id=?`).bind(hq ? hq.hq : '', b.part != null ? orgNm(str(b.part, 40)) : (b.dept != null && nd !== x.dept ? '' : x.part || ''), str(b.nm, 40) || x.nm, nd, b.ttl != null ? str(b.ttl, 30) : x.ttl, b.stn != null ? stnsOf({ stn: str(b.stn, 40) }).join(',') : x.stn, role, b.email != null ? str(b.email, 80) : x.email, b.tel != null ? str(b.tel, 30) : x.tel, now(), x.id), bump(db)];
      if (role !== x.role) st.push(db.prepare(`DELETE FROM sessions WHERE uid=? AND th<>?`).bind(x.id, R.th || ''));
      { const c = {}, np = b.part != null ? orgNm(str(b.part, 40)) : (b.dept != null && nd !== x.dept ? '' : x.part || ''), nt = b.ttl != null ? str(b.ttl, 30) : x.ttl, ns = b.stn != null ? stnsOf({ stn: str(b.stn, 40) }).join(',') : x.stn;   // 판 9: 이력이 끊기지 않게
        if (nd !== x.dept) c.dept = nd; if (np !== (x.part || '')) c.part = np; if ((nt || '') !== (x.ttl || '')) c.ttl = nt; if ((ns || '') !== (x.stn || '')) c.stn = ns;
        if (Object.keys(c).length) { const t9 = now(); st.push(db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, by_uid, applied, at, t) VALUES(?,?,?,?,?,?,?,1,?,?)`).bind(rid('mv'), x.id, await today(db), 'fix', JSON.stringify(c), '관리자 화면에서 고침', R.me.id, t9, t9)); } }
      await db.batch(st); await audit(R, 'user_edit', x.lid); return J({ ok: true });
    }
  }
  if (p[1] === 'org' && m === 'POST') return orgImport(R);
  if (p[1] === 'settings' && m === 'POST') {
    const links = String(b.links || '').split(/[,\s]+/).map(x => x.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(x => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 30).join(',');
    await db.batch([db.prepare(`INSERT INTO settings(k, v, u) VALUES('links', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(links, now()), bump(db)]); await audit(R, 'settings', 'links=' + links); return J({ ok: true, links });
  }
  if (p[1] === 'forms') return apvAdminForms(R);   // 3차: 결재 양식
  if (p[1] === 'push' && m === 'POST') { const v = JSON.stringify({ off: b.off ? 1 : 0, hide: b.hide ? 1 : 0 }); await db.prepare(`INSERT INTO settings(k, v, u) VALUES('push', ?, ?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, u=excluded.u`).bind(v, now()).run(); await audit(R, 'settings', 'push=' + v); return J({ ok: true, pol: JSON.parse(v) }); }   // 4차: 푸시 정책(전체 끄기 · 내용 숨김 강제)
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
  if (retire) U.forEach(x => { if (!seen.has(x.id) && x.id !== R.me.id && !x.mk) { st.push(db.prepare(`UPDATE users SET del=1, u=? WHERE id=?`).bind(t, x.id)); st.push(db.prepare(`DELETE FROM sessions WHERE uid=?`).bind(x.id)); st.push(db.prepare(`DELETE FROM push_subs WHERE uid=?`).bind(x.id)); st.push(db.prepare(`DELETE FROM apv_deleg WHERE to_uid=?`).bind(x.id)); } });   // 퇴사자가 맡긴 위임은 줄을 남겨 두고(삭제된 사람이라 무효) 위임받은 사람의 다음 동기화에서 카드를 닫음(apvDelegTick)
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

/* ══════════ 3차: 결재(3.45.0) ══════════
   문서 = 양식 + 제목 + 입력값 + 결재선. 결재선 = 순서 있는 단계(결재 apv · 합의 agr · 참조 ref), 단계마다 1명 이상(여럿이면 병렬: all 전원 · any 한 명).
   읽기: 기안자 · 결재선에 있는 사람(참조 포함) · 지금 차례인 사람의 부재 위임을 받은 사람. 관리자도 결재선에 없으면 볼 수 없음(없는 문서와 같은 404).
   처리: 지금 단계에서 wait인 본인(또는 그 사람의 부재 위임을 받은 사람)만 — 상태 바꾸기는 조건 붙은 UPDATE 한 문장이라 같은 처리가 두 번 들어와도 한 번만 반영.
   알림: 사람마다 있는 「결재 알림」 채널(a:<사용자>, 본인만 읽음 · 아무도 글을 쓸 수 없음)에 서버가 카드를 올림 */
const APV_KIND = ['apv', 'agr', 'ref'], APV_FT = ['text', 'area', 'date', 'num', 'sel'], APV_MAXSTEP = 10, APV_MAXP = 30;
const APV_FORMS = [
  ['f_leave', '휴가 신청', { fields: [{ k: 'kind', label: '휴가 종류', type: 'sel', opts: ['연차', '반차(오전)', '반차(오후)', '경조 휴가', '병가'], req: 1 }, { k: 'from', label: '시작일', type: 'date', req: 1 }, { k: 'to', label: '종료일', type: 'date', req: 1 }, { k: 'why', label: '사유 · 인수인계', type: 'area' }], depth: 1, agr: [], agr_block: 1, edit: 0 }],
  ['f_exp', '지출 품의', { fields: [{ k: 'amt', label: '금액(원)', type: 'num', req: 1 }, { k: 'use', label: '용도', type: 'text', req: 1 }, { k: 'when', label: '지출 예정일', type: 'date' }, { k: 'detail', label: '내역', type: 'area' }], depth: 2, agr: [], agr_block: 1, edit: 1, jeon: { k: 'amt', max: 500000 } }],
  ['f_shift', '근무 교대', { fields: [{ k: 'day', label: '교대할 날짜', type: 'date', req: 1 }, { k: 'mine', label: '내 근무', type: 'text', req: 1 }, { k: 'with', label: '교대 상대 · 근무', type: 'text', req: 1 }, { k: 'why', label: '사유', type: 'area' }], depth: 1, agr: [], agr_block: 1, edit: 1 }],
  ['f_grp', '단체 특가 운임', { fields: [{ k: 'route', label: '노선 · 편', type: 'text', req: 1 }, { k: 'date', label: '출발일', type: 'date', req: 1 }, { k: 'pax', label: '인원', type: 'num', req: 1 }, { k: 'fare', label: '요청 운임(원)', type: 'num', req: 1 }, { k: 'why', label: '요청 사유 · 조건', type: 'area' }], depth: 2, agr: ['운항통제실'], agr_block: 1, edit: 1 }]
];
const apvCh = uid => 'a:' + uid, isApvCh = ch => typeof ch === 'string' && ch.slice(0, 2) === 'a:';   // 「all」(전사 공지)도 a로 시작하므로 반드시 「a:」로 구분
const jp = (s, d) => { try { const v = JSON.parse(s); return v == null ? d : v; } catch (e) { return d; } };
/* 양식 설정 확인 — 정해진 모양만 받음 */
function apvSpec(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return { err: '양식 설정이 맞지 않습니다.' };
  const F = Array.isArray(s.fields) ? s.fields : [], fields = [], seen = new Set();
  if (!F.length || F.length > 20) return { err: '입력 칸은 1 ~ 20개로 정해 주세요.' };
  for (const f of F) {
    const k = str(f && f.k, 20), label = str(f && f.label, 30), type = APV_FT.includes(f && f.type) ? f.type : '';
    if (!/^[a-z][a-z0-9_]{0,19}$/.test(k) || seen.has(k) || !label || !type) return { err: '입력 칸의 이름 · 종류를 확인해 주세요(칸 키는 영문 소문자로 시작, 겹치지 않게).' };
    seen.add(k); const o = { k, label, type }; if (f.req) o.req = 1;
    if (type === 'sel') { o.opts = Array.isArray(f.opts) ? [...new Set(f.opts.map(x => str(x, 30)).filter(Boolean))].slice(0, 20) : []; if (o.opts.length < 2) return { err: `「${label}」 고르는 값은 2개 이상 넣어 주세요.` }; }
    fields.push(o);
  }
  const depth = Math.min(5, Math.max(1, parseInt(s.depth, 10) || 1));
  const agr = Array.isArray(s.agr) ? [...new Set(s.agr.map(x => orgNm(str(x, 40))).filter(Boolean))].slice(0, 10) : [];
  const out = { fields, depth, agr, agr_block: s.agr_block === 0 || s.agr_block === false ? 0 : 1, edit: s.edit ? 1 : 0 };
  if (s.jeon && typeof s.jeon === 'object') { const k = str(s.jeon.k, 20), max = apvDec(s.jeon.max), f = fields.find(x => x.k === k); if (!f || f.type !== 'num' || max === null || apvQ(max) > APV_QMAX) return { err: '전결 기준은 숫자 칸과 금액(0 이상 10조 이하, 소수는 넷째 자리까지)으로 정해 주세요.' }; out.jeon = { k, max }; }   // 3.45.3: 기준 금액도 소수 글로 저장(예전에 숫자로 저장된 양식은 비교할 때 같은 규칙으로 읽음)
  return { spec: out };
}
/* 3.45.5(S64-02): 양식을 내보낼 때 예전에 숫자로 저장된 전결 기준을 「읽을 때와 같은 규칙」의 소수 글로 바꿔 줌 — 화면(양식 표 · 고치기 창)이 그 글을 그대로 보여 주고 다시 저장할 수 있게(1.234567 → "1.2345", 1e-8 → "0"). 비교 결과는 같음 */
function apvSpecOut(sp) { if (sp && sp.jeon && typeof sp.jeon.max === 'number') { const d = apvDec(sp.jeon.max, 1); if (d !== null) sp.jeon.max = d; } return sp; }
/* 달력에 실제로 있는 날짜인지(2027-02-29 같은 날짜는 거부) */
const apvDay = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return false; const y = +m[1], mo = +m[2], d = +m[3], x = new Date(Date.UTC(y, mo - 1, d)); return y >= 1900 && y <= 2200 && x.getUTCFullYear() === y && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d; };
/* 3.45.3(S62-01): 금액은 「소수 글」로 다룸 — 숫자형(배정밀도)은 10조 근처에서 소수 넷째 자리를 담지 못해, 저장 전에 소수가 사라지고 전결 기준 비교가 틀어졌음.
   apvDec: 숫자 또는 글 → 기준 모양의 소수 글(앞의 0 · 소수 끝의 0 제거) / 받을 수 없으면 null. apvQ: 소수 글 → 만 배 한 정수(BigInt) — 비교는 이것으로만.
   숫자형으로 온 값은 1,000억 미만(정수부 11자리까지)만 받음 — 그보다 큰 숫자형은 요청을 읽는 순간 이미 소수가 사라졌을 수 있어(예: 9999999999999.0001 → 9999999999999) 받은 값이 보낸 값과 같은지 알 수 없음 → 거절(글로 보내야 함).
   old = 1: 예전에 저장된 값(3.45.2까지 숫자로 저장된 양식의 전결 기준 등)을 읽을 때 — 새로 받는 값의 제한과 따로 둠(3.45.4 S63-01). 0 이상 10조 이하의 숫자는 모두 읽음: 그 숫자를 가장 짧게 적은 글에서 소수 넷째 자리 아래를 버림.
   금액은 0.0001 단위라 「금액 ≤ 기준」은 「금액 ≤ 기준의 넷째 자리 아래를 버린 값」과 같으므로, 예전 숫자 비교(v <= max)와 결과가 같음 */
function apvDec(v, old) {
  let t;
  if (typeof v === 'number' && old) { if (!Number.isFinite(v) || v < 0 || v > 1e13) return null; t = String(v); if (/e-/.test(t)) t = '0'; const m = /^(\d{1,14})(?:\.(\d+))?$/.exec(t); if (!m) return null; t = m[1] + (m[2] ? '.' + m[2].slice(0, 4) : ''); }
  else if (typeof v === 'number') { if (!Number.isFinite(v) || v < 0) return null; t = String(v); if (!/^\d{1,11}(\.\d{1,4})?$/.test(t)) return null; }
  else if (typeof v === 'string') { t = v.trim(); if (/^\d{1,3}(,\d{3})+(\.\d{1,4})?$/.test(t)) t = t.replace(/,/g, ''); else if (!/^\d{1,14}(\.\d{1,4})?$/.test(t)) return null; }
  else return null;
  const i = t.indexOf('.'), a = (i < 0 ? t : t.slice(0, i)).replace(/^0+(?=\d)/, ''), b = i < 0 ? '' : t.slice(i + 1).replace(/0+$/, '');
  return b ? a + '.' + b : a;
}
const apvQ = s => { const i = s.indexOf('.'); return BigInt(i < 0 ? s : s.slice(0, i)) * 10000n + BigInt(i < 0 ? 0 : (s.slice(i + 1) + '0000').slice(0, 4)); };
const APV_QMAX = 10n ** 17n;   // 10조 × 만
/* 입력값 확인 — 양식에 있는 칸만, 종류별 형식 */
function apvBody(spec, body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {}, out = {};
  for (const f of spec.fields) {
    let v = b[f.k];
    /* 3.45.1(S60-01 · 04): 값의 종류를 바꾸기 전에 먼저 확인 — 숫자 칸은 숫자 또는 숫자만 든 글(자리 쉼표 허용)만, 그 밖의 칸은 글만. 참 · 거짓, 배열, 객체는 거부(0이나 빈 값으로 바뀌어 전결에 걸리지 않게) */
    if (v === undefined || v === null) v = f.type === 'num' ? null : '';
    else if (f.type === 'num') {
      /* 3.45.2(S61-01): 숫자와 글을 같은 규칙으로 — 정수부 14자리 · 소수 4자리까지, 자리 쉼표는 세 자리마다 바르게 찍힌 것만. 쉼표만 있는 글 · 틀린 쉼표 · 소수 5자리 이상 · 지수 표기는 거부(빈 값이나 다른 수로 바뀌지 않게).
         3.45.3(S62-01): 받은 값은 숫자형으로 바꾸지 않고 소수 글 그대로 저장(예: "9999999999999.0001") */
      if (typeof v === 'string' && v.trim() === '') v = null;
      else {
        const d = apvDec(v);
        if (d === null) return { err: typeof v === 'number' && Number.isFinite(v) && v >= 1e11 && v <= 1e13 ? `「${f.label}」에 1,000억 이상의 금액은 숫자가 아니라 글("123456789012.5" 모양)로 보내 주세요(숫자로 보내면 소수가 사라질 수 있습니다).` : `「${f.label}」에 숫자를 넣어 주세요(소수는 넷째 자리까지, 자리 쉼표는 세 자리마다).` };
        if (apvQ(d) > APV_QMAX) return { err: `「${f.label}」에 0 이상 10조 이하의 숫자를 넣어 주세요.` };
        v = d;
      }
    }
    else if (typeof v !== 'string') return { err: `「${f.label}」 값의 형식이 맞지 않습니다.` };
    else if (f.type === 'date') { v = v.trim(); if (v && !apvDay(v)) return { err: `「${f.label}」 날짜가 맞지 않습니다(달력에 있는 날짜를 연-월-일로).` }; }
    else if (f.type === 'sel') { v = v.trim(); if (v && !f.opts.includes(v)) return { err: `「${f.label}」에서 고를 수 없는 값입니다.` }; }
    else v = v.replace(/\r\n?/g, '\n').trim().slice(0, f.type === 'area' ? 2000 : 200);
    if (f.req && (v == null || v === '')) return { err: `「${f.label}」을(를) 입력해 주세요.` };
    if (v != null && v !== '') out[f.k] = v;
  }
  return { vals: out };
}
/* 결재자로 쓸 수 있는 사람: 지워지지 않았고 조회 전용이 아님(시연 가상 직원은 됨 — 자동으로 처리) */
async function apvPeople(db) { const m = new Map(); ((await db.prepare(`SELECT id, nm, dept, ttl, role, bot, demo, CASE WHEN pw_hash IS NULL OR pw_hash='' THEN 1 ELSE 0 END AS nopw FROM users WHERE del=0`).all()).results || []).forEach(x => { if (!x.bot || x.demo) { x.inv = !x.bot && x.nopw ? 1 : 0; m.set(x.id, x); } }); return m; }   // inv = ID 미발급(로그인할 수 없음) — 결재 · 합의를 맡기면 문서가 멈추므로 결재자로 쓰지 않음(3.45.1)
/* 결재선 자동: 내 부서의 부서장 → 그 위 본부(본부 이름과 같은 부서)의 장 … 양식의 단계 수만큼. 합의 부서의 장은 마지막 결재 앞 한 단계(병렬 · 전원). 전결 기준 이하이면 마지막 결재 생략 */
async function apvAuto(R, spec, vals) {
  const u = R.me, D = {}, P = await apvPeople(R.db); ((await R.db.prepare(`SELECT nm, hq, head FROM depts WHERE del=0`).all()).results || []).forEach(d => D[d.nm] = d);
  const used = new Set([u.id]), apv = [], can = id => id && !used.has(id) && P.has(id) && P.get(id).role !== 'V' && !P.get(id).inv;
  let d = u.dept, guard = 0;
  while (d && apv.length < spec.depth && guard++ < 8) { const row = D[d]; if (!row) break; if (can(row.head)) { apv.push(row.head); used.add(row.head); } d = row.hq && row.hq !== d ? row.hq : ''; }
  let jeon = 0; if (spec.jeon && apv.length >= 2) { const v = vals ? apvDec(vals[spec.jeon.k], 1) : null, mx = apvDec(spec.jeon.max, 1); if (v !== null && mx !== null && apvQ(v) <= apvQ(mx)) { apv.pop(); jeon = 1; } }   // 3.45.3(S62-01): 소수 넷째 자리까지 정확히 비교(만 배 한 정수)
  const agr = []; for (const nm of spec.agr || []) { const row = D[nm]; if (row && can(row.head)) { agr.push(row.head); used.add(row.head); } }
  const steps = apv.map(id => ({ kind: 'apv', rule: 'all', uids: [id] }));
  if (agr.length && steps.length) steps.splice(steps.length - 1, 0, { kind: 'agr', rule: 'all', uids: agr });
  return { steps, jeon };
}
/* 기안자가 보낸 결재선 확인 */
async function apvLine(R, line) {
  const u = R.me, P = await apvPeople(R.db), L = Array.isArray(line) ? line : [], out = [], used = new Set([u.id]); let n = 0;
  if (!L.length || L.length > APV_MAXSTEP) return { err: `결재선은 1 ~ ${APV_MAXSTEP}단계로 정해 주세요.` };
  for (const s of L) {
    const kind = APV_KIND.includes(s && s.kind) ? s.kind : '', uids = Array.isArray(s && s.uids) ? s.uids : [];
    if (!kind || !uids.length || uids.length > 10 || uids.some(x => typeof x !== 'string' || !x)) return { err: '단계마다 종류와 사람(1 ~ 10명)을 정해 주세요.' };   // 3.45.1(S60-04): 같은 단계 안의 중복도 다른 단계의 중복과 같이 거절(조용히 한 명으로 줄이지 않음)
    for (const id of uids) {
      const p = P.get(id); if (!p) return { err: '결재선에 없는 사람이 있습니다.' };
      if (used.has(id)) return { err: id === u.id ? '기안자 본인은 결재선에 넣을 수 없습니다.' : `${p.nm}님이 결재선에 두 번 들어 있습니다.` };
      if (kind !== 'ref' && p.role === 'V') return { err: `${p.nm}님은 조회 전용이라 결재 · 합의를 맡을 수 없습니다.` };
      if (kind !== 'ref' && p.inv) return { err: `${p.nm}님은 아직 ID가 발급되지 않아 결재 · 합의를 맡을 수 없습니다.` };
      used.add(id); n++;
    }
    out.push({ kind, rule: kind !== 'ref' && s.rule === 'any' && uids.length > 1 ? 'any' : 'all', uids });
  }
  if (n > APV_MAXP) return { err: `결재선은 ${APV_MAXP}명까지입니다.` };
  if (!out.some(s => s.kind === 'apv')) return { err: '결재 단계가 하나 이상 있어야 합니다.' };
  return { steps: out };
}
const apvNow = async (db, docId) => db.prepare(`SELECT * FROM apv_docs WHERE id=?`).bind(docId).first();
const apvSteps = async (db, docId) => (await db.prepare(`SELECT no, kind, rule FROM apv_steps WHERE doc=? ORDER BY no`).bind(docId).all()).results || [];
const apvActs = async (db, docId, no) => (await (no == null ? db.prepare(`SELECT no, uid, st, act_uid, memo, t FROM apv_acts WHERE doc=? ORDER BY no`).bind(docId) : db.prepare(`SELECT no, uid, st, act_uid, memo, t FROM apv_acts WHERE doc=? AND no=?`).bind(docId, no)).all()).results || [];
/* 부재 위임이 지금 유효한지: 기간 안이고, 맡긴 사람이 아직 결재할 수 있는 사람(지워지지 않음 · 조회 전용 아님)일 때만 */
const DELEG_LIVE = `g.ann<2 AND g.from_t<=? AND g.until_t>=? AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`;
/* 3.45.5(S64-01) 카드를 닫거나 거둘 때 쓰는 조건: 「시작된(ann=1) 위임이 아직 끝나지 않음」 — 시작 시각(from_t)을 보지 않음.
   닫는 쪽이 시각을 읽은 뒤 · 실제로 고치기 전에 같은 두 사람 사이의 새 위임(시작 = 그 저장 시각)이 저장되면, 읽어 둔 시각으로는 「아직 시작 전」으로 보여 새 위임의 카드까지 지웠음.
   ann은 저장할 때 바로 유효하면 1, 시작이 뒤인 예약이면 0(시작 때 apvDelegTick이 1로), 끝나면 2 — 그래서 바로 유효한 연장 · 재등록(1)과 미래 시작 예약(0)이 갈림.
   (시작 시각이 지났는데 아직 알리지 않은 예약 — ann=0 · from_t ≤ 지금 — 도 유효한 위임이므로 함께 인정. 묶는 값 2개: 지금, 지금) */
const DELEG_ON = `g.ann<2 AND (g.ann=1 OR g.from_t<=?) AND g.until_t>=? AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`;
const delegOn = (db, from, to, t) => db.prepare(`SELECT 1 AS x FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_LIVE}`).bind(from, to, t, t).first();
async function apvCanRead(R, d) {
  const u = R.me; if (!d) return false; if (d.by_uid === u.id) return true;
  if (await R.db.prepare(`SELECT 1 AS x FROM apv_acts WHERE doc=? AND (uid=? OR act_uid=?) LIMIT 1`).bind(d.id, u.id, u.id).first()) return true;
  if (d.st !== 'run') return false; const t = now();
  return !!(await R.db.prepare(`SELECT 1 AS x FROM apv_acts a JOIN apv_deleg g ON g.uid=a.uid WHERE a.doc=? AND a.no=? AND a.st='wait' AND g.to_uid=? AND ${DELEG_LIVE} LIMIT 1`).bind(d.id, d.cur, u.id, t, t).first());
}
const APV_ST = { run: '진행 중', done: '승인 완료', rej: '반려', wd: '회수' };
function apvCard(d, st, lines, as) { const c = { k: 'apv', doc: d.id, no: d.dno, st, ttl: `${st === 'todo' ? '[결재 요청]' : st === 'info' ? '[참조]' : st === 'done' ? '[승인 완료]' : st === 'rej' ? '[반려]' : '[결재]'} ${d.fnm} — ${d.ttl}`.slice(0, 80), ln: lines.filter(Boolean).map(x => String(x).slice(0, 120)).slice(0, 5) }; if (as) c.as = as; return c; }
const apvMsg = (uid, d, st, lines, key, as, cond) => { const card = apvCard(d, st, lines, as), k = st === 'todo' && /^apv:[^:]+:(\d+)/.exec(key || ''); if (k) card.sn = +k[1];   // 3.45.8: 요청 카드에 단계 번호 — 카드의 「승인」이 이 번호를 보내 지금 단계와 맞는지 서버가 확인
  return { ch: apvCh(uid), uid: 'sys', body: `${d.fnm} — ${d.ttl}`.slice(0, 200), card, ckey: key, once: 1, cond }; };
async function apvNotify(R, uid, d, st, lines, key, as, cond) { const mo = apvMsg(uid, d, st, lines, key, as, cond), id = await putMsg(R.db, mo); if (id) pushApv(R, uid, mo, id); return id; }   // 4차: 요청 · 결과 카드 → 웹 푸시(대신 처리 카드는 넣은 직후 다시 확인한 뒤 apvDelegRecheck가 보냄)   // once: 같은 채널 · 같은 열쇠의 카드가 이미 있으면 만들지 않음(msg_apv1)
/* 3.45.3(S62-02): 요청 카드를 넣는 바로 그 순간의 조건 — 문서가 진행 중이고 지금 그 단계이며 그 자리(seat)가 아직 대기 중일 때만. 대신 처리 카드(to)는 그 자리 → 받는 사람의 유효한 위임이 있을 때만.
   승인 · 회수 · 위임 해제는 「상태를 먼저 바꾸고 → 그 뒤에 카드를 닫음」 순서라, 카드 넣기가 상태 변경보다 앞이면 뒤따르는 닫기가 닫고, 뒤면 이 조건에 걸려 넣지 않음 */
const CARD_TODO = `card LIKE '%"st":"todo"%'`;   // 카드 글(JSON)에서 「아직 열려 있음」 — 글 속의 따옴표는 \" 로 적히므로 제목 · 내용에 같은 글자가 있어도 걸리지 않음
const apvWaitSql = `EXISTS (SELECT 1 FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur WHERE d.id=? AND d.st='run' AND d.cur=? AND a.uid=? AND a.st='wait')`;
function apvCond(docId, no, seat, to) { const t = now(); return to ? { sql: `${apvWaitSql} AND EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_LIVE})`, bind: [docId, no, seat, seat, to, t, t] } : { sql: apvWaitSql, bind: [docId, no, seat] }; }
/* 단계가 끝나거나 문서가 끝나면 그 단계의 요청 카드를 처리된 모양으로(단추가 사라짐) */
async function apvCards(R, d, no, force, only) {   // only = 그 사람 자리의 카드(본인 것 + 그 사람 대신 처리 카드)만
  const acts = await apvActs(R.db, d.id, no), pre = `apv:${d.id}:${no}:`, rows = (await R.db.prepare(`SELECT id, ch, card, ckey FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(`apv:${d.id}:${no}`, pre.length, pre).all()).results || [];
  /* 3.45.7(S66-01 · 02): 닫는 문장은 「지금도 열려 있는(todo) 카드」만 고침 — 읽은 뒤 다른 요청이 먼저 닫은 카드의 상태를 덮지 않음.
     카드 한 장의 갱신이 실패해도 문서 처리(이미 저장됨)와 나머지 카드는 이어서 진행하고 한 번 다시 해 봄. 그래도 남으면 apvCardFix가 다음 기회(문서 열기 · 처리 시도 · 알림 채널 열기 · 위임 정리)에 닫음 */
  const one = async m => { const c = jp(m.card, null); if (!c || c.st !== 'todo') return; const who = m.ckey.split(':d:')[1] || m.ch.slice(2); if (only && who !== only) return; const a = acts.find(x => x.uid === who), st = force || (a ? a.st : 'skip'); if (st === 'wait') return;
    c.st = st; await R.db.prepare(`UPDATE msgs SET card=?, ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=? AND del=0 AND ${CARD_TODO}`).bind(JSON.stringify(c), m.id).run(); };
  const again = []; for (const m of rows) { try { await one(m); } catch (e) { again.push(m); } }
  for (const m of again) { try { await one(m); } catch (e) { } }
}
/* 3.45.7(S66-02): 열린 요청 카드를 지금 상태에 맞춤 — 문서가 끝났거나(승인 완료 · 반려 · 회수) 단계가 넘어갔거나 그 자리가 이미 처리됐는데 카드만 열려 있는 경우(카드 갱신이 실패했던 경우 등),
   그리고 대신 처리 카드인데 그 채널 주인에게 가는 유효한 위임이 없는 경우를 닫음. 지금 유효한 대기 카드와 이미 닫힌 카드는 건드리지 않음(닫는 문장의 조건으로 확인).
   rows: msgs의 { id, ch, card, ckey }. 돌려주는 값: 실제로 고친 카드 [{ id, card }] */
async function apvCardFix(R, rows) {
  const db = R.db, t = now(), L = [];
  for (const m of rows) { const c = jp(m.card, null), k = /^apv:([^:]+):(\d+)(?::d:(.+))?$/.exec(m.ckey || ''); if (!c || c.k !== 'apv' || c.st !== 'todo' || !k || !isApvCh(m.ch)) continue; const own = m.ch.slice(2); L.push({ m, c, doc: k[1], no: +k[2], own, seat: k[3] || own, dg: !!k[3] }); }
  if (!L.length) return [];
  /* 3.45.8(S67-01): 닫힌 모양(그 자리가 처리했으면 그 결과, 회수된 문서면 회수, 그 밖에는 「다른 사람이 처리 · 건너뜀」)도 닫는 문장 안에서 그 순간의 상태로 정함.
     앞서 읽은 값으로 정하면, 읽은 뒤 저장된 승인 · 반려 · 회수의 카드가 「다른 사람이 처리」로 닫혔음 */
  const st = [], out = [], SHAPE = `'"st":"' || COALESCE((SELECT a.st FROM apv_acts a WHERE a.doc=? AND a.no=? AND a.uid=? AND a.st IN ('ok','rej')), (SELECT 'wd' FROM apv_docs d WHERE d.id=? AND d.st='wd'), 'skip') || '"'`;
  for (const x of L) {
    const live = x.dg ? `${apvWaitSql} AND EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_ON})` : apvWaitSql, B = x.dg ? [x.doc, x.no, x.seat, x.seat, x.own, t, t] : [x.doc, x.no, x.seat];
    st.push(db.prepare(`UPDATE msgs SET card=replace(card, '"st":"todo"', ${SHAPE}), ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=? AND del=0 AND ${CARD_TODO} AND NOT (${live})`).bind(x.doc, x.no, x.seat, x.doc, x.m.id, ...B)); out.push(x.m.id); }
  const ch = [];
  for (let i = 0; i < st.length; i += 25) { const rs = await db.batch(st.slice(i, i + 25)); (rs || []).forEach((r, j) => { if (r && r.meta && r.meta.changes) ch.push(out[i + j]); }); }
  const done = [];   // 고친 카드의 지금 모양을 다시 읽어 돌려줌(글 목록 응답에 그대로 실림)
  for (let i = 0; i < ch.length; i += 50) { const part = ch.slice(i, i + 50); ((await db.prepare(`SELECT id, card FROM msgs WHERE id IN (${part.map(() => '?').join(',')})`).bind(...part).all()).results || []).forEach(r => done.push({ id: r.id, card: r.card })); }
  return done;
}
/* 한 문서의 열린 요청 카드를 맞춤(문서를 열거나 처리 · 회수를 시도할 때) */
async function apvDocCards(R, docId) {
  const pre = `apv:${docId}:`, rows = (await R.db.prepare(`SELECT id, ch, card, ckey FROM msgs WHERE del=0 AND ckey>=? AND ckey<? AND ${CARD_TODO}`).bind(pre, pre.slice(0, -1) + ';').all()).results || [];
  return rows.length ? (await apvCardFix(R, rows)).length : 0;
}
/* 지금 단계(cur)를 엶: 참조 단계는 알리고 바로 통과, 결재 · 합의 단계는 차례인 사람(과 부재 위임을 받은 사람)에게 요청 카드 */
/* 결재자 한 명(a)에게 지금 단계의 요청 카드: 본인 카드 + 유효한 부재 위임이 있으면 대신 처리 카드. 넣는 조건(apvCond)과 한 장만(msg_apv1) 덕분에 몇 번 불러도 같음.
   3.45.8(S67-04): 카드 한 장 넣기가 실패해도 단계 처리는 이어서(한 번 다시 해 봄). 빠진 카드는 문서를 열 때 apvAskMissing이 다시 넣음 */
async function apvAsk(R, d, s, acts, a, who, pos, t) {
  const db = R.db, docId = d.id;
  for (let k = 0; k < 2; k++) { try { await apvNotify(R, a.uid, d, 'todo', [who, `${pos} · ${s.kind === 'agr' ? '합의' : '결재'}${acts.length > 1 ? (s.rule === 'any' ? ' · 한 명 처리' : ` · ${acts.length}명 모두`) : ''}`], `apv:${docId}:${d.cur}`, null, apvCond(docId, d.cur, a.uid)); break; } catch (e) { } }
  try { const g = await db.prepare(`SELECT g.to_uid, u.nm FROM apv_deleg g JOIN users u ON u.id=g.uid WHERE g.uid=? AND ${DELEG_LIVE}`).bind(a.uid, t, t).first();
    if (g && g.to_uid !== d.by_uid) { const mo = apvMsg(g.to_uid, d, 'todo', [who, `${pos} · ${s.kind === 'agr' ? '합의' : '결재'} · ${g.nm}님 부재로 대신 처리`], `apv:${docId}:${d.cur}:d:${a.uid}`, a.uid, apvCond(docId, d.cur, a.uid, g.to_uid)), mid = await putMsg(db, mo); try { await apvDelegRecheck(R, mid, a.uid, g.to_uid, '', mo); } catch (e) { try { await apvDelegRecheck(R, mid, a.uid, g.to_uid, '', mo); } catch (e2) { } } } } catch (e) { }   // 3.45.8(S67-04): 대신 처리 카드 · 확인 문장이 실패해도 다음 결재자 처리는 이어서
}
async function apvEnter(R, docId) {
  const db = R.db;
  for (let guard = 0; guard < APV_MAXSTEP + 2; guard++) {
    const d = await apvNow(db, docId); if (!d || d.st !== 'run') return;
    const S = await apvSteps(db, docId), s = S.find(x => x.no === d.cur), t = now(), by = await db.prepare(`SELECT nm, dept FROM users WHERE id=?`).bind(d.by_uid).first(), who = `기안 ${by ? by.nm : ''}${d.dept ? ' · ' + d.dept : ''}`, pos = `${d.cur}/${S.length}단계`;
    if (!s) { await apvFinish(R, d, d.cur - 1); return; }
    const acts = await apvActs(db, docId, d.cur);
    if (s.kind === 'ref') {
      const r = await db.prepare(`UPDATE apv_docs SET cur=?, u=? WHERE id=? AND st='run' AND cur=?`).bind(d.cur + 1, t, docId, d.cur).run(); if (!r.meta || !r.meta.changes) return;
      await db.prepare(`UPDATE apv_acts SET st='ok', act_uid='sys', t=? WHERE doc=? AND no=? AND st='wait'`).bind(t, docId, d.cur).run();
      for (const a of acts) await apvNotify(R, a.uid, d, 'info', [who, `${pos} · 참조`, '열람만 하면 됩니다.'], `apv:${docId}:${d.cur}`);
      continue;
    }
    const bots = [];
    for (const a of acts.filter(x => x.st === 'wait')) {
      await apvAsk(R, d, s, acts, a, who, pos, t);
      const b = await db.prepare(`SELECT id FROM users WHERE id=? AND bot=1 AND demo=1 AND del=0`).bind(a.uid).first(); if (b) bots.push(b.id);
    }
    bots.forEach((id, i) => later(R, 3000 + i * 1200, () => apvDo(R, docId, d.cur, id, id, 'ok', s.kind === 'agr' ? '이견 없습니다.' : '확인했습니다. 승인합니다.')));   // 시연: 가상 직원은 몇 초 뒤 스스로 처리
    return;
  }
}
async function apvFinish(R, d, no) {
  const r = await R.db.prepare(`UPDATE apv_docs SET st='done', u=? WHERE id=? AND st='run'`).bind(now(), d.id).run(); if (!r.meta || !r.meta.changes) return;
  await apvNotify(R, d.by_uid, Object.assign({}, d), 'done', ['결재가 모두 끝났습니다.'], `apv:${d.id}:end`); await audit(R, 'apv_done', d.dno, 'sys'); try { await wkLeaveFromApv(R, await apvNow(R.db, d.id)); } catch (e) { }
}
/* 처리 한 건 뒤: 반려면 문서를 멈추고, 단계가 끝났으면 다음 단계로 */
async function apvSettle(R, docId, no) {
  const db = R.db, d = await apvNow(db, docId); if (!d || d.st !== 'run' || d.cur !== no) return false;
  const S = await apvSteps(db, docId), s = S.find(x => x.no === no), acts = await apvActs(db, docId, no), spec = jp(d.spec, {}), t = now(); if (!s) return false;
  const rj = acts.find(a => a.st === 'rej');
  if (rj && (s.kind === 'apv' || spec.agr_block !== 0)) {
    const r = await db.prepare(`UPDATE apv_docs SET st='rej', u=? WHERE id=? AND st='run' AND cur=?`).bind(t, docId, no).run(); if (!r.meta || !r.meta.changes) return false;
    await db.prepare(`UPDATE apv_acts SET st='skip', t=? WHERE doc=? AND st='wait'`).bind(t, docId).run(); await apvCards(R, d, no);
    const w = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(rj.act_uid || rj.uid).first();
    await apvNotify(R, d.by_uid, d, 'rej', [`${w ? w.nm : ''}님이 ${s.kind === 'agr' ? '반대' : '반려'}했습니다.`, rj.memo ? '사유: ' + rj.memo : '', '고쳐서 다시 올릴 수 있습니다.'], `apv:${docId}:end`); return true;
  }
  const fin = s.rule === 'any' ? acts.some(a => a.st === 'ok' || a.st === 'rej') : !acts.some(a => a.st === 'wait'); if (!fin) return false;
  const last = no >= S.length, r = last ? await db.prepare(`UPDATE apv_docs SET st='done', u=? WHERE id=? AND st='run' AND cur=?`).bind(t, docId, no).run() : await db.prepare(`UPDATE apv_docs SET cur=?, u=? WHERE id=? AND st='run' AND cur=?`).bind(no + 1, t, docId, no).run();
  if (!r.meta || !r.meta.changes) return false;
  await db.prepare(`UPDATE apv_acts SET st='skip', t=? WHERE doc=? AND no=? AND st='wait'`).bind(t, docId, no).run(); await apvCards(R, d, no);
  if (last) { await apvNotify(R, d.by_uid, d, 'done', ['결재가 모두 끝났습니다.'], `apv:${docId}:end`); await audit(R, 'apv_done', d.dno, 'sys'); try { await wkLeaveFromApv(R, await apvNow(db, docId)); } catch (e) { } } else await apvEnter(R, docId);   // 판 10: 휴가 결재 완료 → 근무 기록
  return true;
}
/* 처리 한 건 — 「이 문서가 진행 중이고 지금 이 단계이며 이 사람이 아직 wait」일 때만 바뀌는 한 문장. 바뀐 줄이 없으면 이미 처리된 것 */
async function apvDo(R, docId, no, uid, actor, act, memo) {
  const s = await R.db.prepare(`SELECT rule FROM apv_steps WHERE doc=? AND no=?`).bind(docId, no).first(); if (!s) return false;
  /* 「한 명만 처리」 단계는 먼저 처리한 한 명만 반영 — 같은 단계에 이미 처리한 사람이 있으면 바뀌지 않음 */
  const r = await R.db.prepare(`UPDATE apv_acts SET st=?, act_uid=?, memo=?, t=? WHERE doc=? AND no=? AND uid=? AND st='wait' AND EXISTS (SELECT 1 FROM apv_docs d WHERE d.id=? AND d.st='run' AND d.cur=?)
    AND (?<>'any' OR NOT EXISTS (SELECT 1 FROM apv_acts b WHERE b.doc=? AND b.no=? AND b.st IN ('ok','rej')))`).bind(act, actor, memo || '', now(), docId, no, uid, docId, no, s.rule, docId, no).run();
  if (!r.meta || !r.meta.changes) return false;
  await apvCards(R, { id: docId }, no, null, uid);   // 3.45.1(S60-03): 처리한 자리의 카드(본인 · 대신 처리)는 바로 닫음 — 같은 단계의 다른 대기자 카드는 그대로
  await apvSettle(R, docId, no); await bump(R.db).run(); return true;
}
/* 지금 단계가 막혔는지: 남은 결재자가 지워졌거나 조회 전용이 돼 아무도 처리할 수 없음 → 기안자가 회수할 수 있게 */
/* 처리는 기록됐는데 다음 단계로 넘기는 일이 중간에 끊긴 문서(서버 중단 등)를 다음에 누가 열거나 처리하려 할 때 이어서 마무리 */
/* 읽을 수 없는 문서(예: 대신 처리 카드를 받았지만 그 사이 문서가 끝났거나 위임이 풀린 대리인)에 대한 요청은 404 — 그 전에 그 문서의 열린 요청 카드만 맞춰 둠(3.45.7).
   그 사람 채널에 남은 카드의 「문서 열기 · 승인」을 누르면 단추가 사라지게. 문서 내용은 돌려주지 않음 */
async function apvGone(R, d) { if (d) { try { if (await apvDocCards(R, d.id)) await bump(R.db).run(); } catch (e) { } } return NF(); }
/* 3.45.8(S67-04): 진행 중 문서의 지금 단계에서, 대기 중인데 요청 카드가 없는 자리(카드 넣기가 실패했던 경우)에 다시 넣음 — 문서를 열거나 처리 · 회수를 시도할 때 */
async function apvAskMissing(R, d) {
  if (!d || d.st !== 'run') return false; const db = R.db, S = await apvSteps(db, d.id), s = S.find(x => x.no === d.cur); if (!s || s.kind === 'ref') return false;
  const acts = await apvActs(db, d.id, d.cur), key = `apv:${d.id}:${d.cur}`, t = now();
  const have = new Set(((await db.prepare(`SELECT ch, ckey FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').all()).results || []).map(m => m.ckey === key ? m.ch.slice(2) : 'd|' + m.ckey.slice(key.length + 3)));
  const g0 = ((await db.prepare(`SELECT g.uid FROM apv_deleg g WHERE ${DELEG_LIVE} AND g.to_uid<>?`).bind(t, t, d.by_uid).all()).results || []).map(x => x.uid), live = new Set(g0);
  const miss = acts.filter(a => a.st === 'wait' && (!have.has(a.uid) || (live.has(a.uid) && !have.has('d|' + a.uid)))); if (!miss.length) return false;
  const by = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(d.by_uid).first(), who = `기안 ${by ? by.nm : ''}${d.dept ? ' · ' + d.dept : ''}`, pos = `${d.cur}/${S.length}단계`;
  const n0 = (await db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').first()).n;
  for (const a of miss) await apvAsk(R, d, s, acts, a, who, pos, t);
  return (await db.prepare(`SELECT COUNT(*) AS n FROM msgs WHERE del=0 AND (ckey=? OR substr(ckey, 1, ?)=?)`).bind(key, key.length + 3, key + ':d:').first()).n !== n0;
}
async function apvHeal(R, d) {
  if (!d) return d; let ch = false;
  if (d.st === 'run' && await apvSettle(R, d.id, d.cur)) ch = true;
  try { if (await apvAskMissing(R, await apvNow(R.db, d.id))) ch = true; } catch (e) { }
  try { if (d.st === 'done' && await wkLeaveFromApv(R, d)) ch = true; } catch (e) { }   // 판 10: 완료 때 휴가 줄 넣기가 실패했으면 문서를 열 때 다시(하나만 생김)
  try { if (await apvDocCards(R, d.id)) ch = true; } catch (e) { }   // 3.45.7(S66-02): 문서 상태와 맞지 않게 열려 있는 요청 카드도 이어서 닫음(끝난 문서 포함)
  if (ch) { await bump(R.db).run(); return apvNow(R.db, d.id); } return d;
}
async function apvBlocked(R, d) {
  if (d.st !== 'run') return false; const s = (await apvSteps(R.db, d.id)).find(x => x.no === d.cur); if (!s) return false;
  const acts = await apvActs(R.db, d.id, d.cur), P = await apvPeople(R.db), bad = a => !P.has(a.uid) || P.get(a.uid).role === 'V' || P.get(a.uid).inv, w = acts.filter(a => a.st === 'wait'); if (!w.length) return false;
  return s.rule === 'any' ? w.every(bad) : w.some(bad);
}
async function apvDetail(R, d) {
  const u = R.me, db = R.db, S = await apvSteps(db, d.id), A = await apvActs(db, d.id), spec = jp(d.spec, {}), t = now();
  const steps = S.map(s => ({ no: s.no, kind: s.kind, rule: s.rule, acts: A.filter(a => a.no === s.no).map(a => ({ uid: a.uid, st: a.st, by: a.act_uid && a.act_uid !== a.uid && a.act_uid !== 'sys' ? a.act_uid : '', memo: a.memo || '', t: a.t || 0 })) }));
  const can = { act: '', as: '', wd: 0, redo: 0 };
  if (d.st === 'run' && u.role !== 'V') {
    const cs = S.find(s => s.no === d.cur), w = A.filter(a => a.no === d.cur && a.st === 'wait');
    if (cs && cs.kind !== 'ref') { if (w.some(a => a.uid === u.id)) can.act = cs.kind; else if (d.by_uid !== u.id) for (const a of w) if (await delegOn(db, a.uid, u.id, t)) { can.act = cs.kind; can.as = a.uid; break; } }
  }
  const blocked = d.by_uid === u.id ? await apvBlocked(R, d) : false;
  if (d.by_uid === u.id) { can.wd = d.st === 'run' && (blocked || !A.some(a => (a.st === 'ok' || a.st === 'rej') && a.act_uid !== 'sys')) ? 1 : 0; can.redo = d.st === 'rej' || d.st === 'wd' ? 1 : 0; }
  return { id: d.id, no: d.dno, form: d.form, fnm: d.fnm, ttl: d.ttl, st: d.st, cur: d.cur, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, prev: d.prev || '', body: jp(d.body, {}), fields: spec.fields || [], steps, can, blocked: blocked ? 1 : 0 };
}
const apvRow = (d, n) => ({ id: d.id, no: d.dno, fnm: d.fnm, ttl: d.ttl, st: d.st, by: d.by_uid, dept: d.dept || '', t: d.t, u: d.u, cur: d.cur, n: n || 0 });
/* 내가 지금 처리할 문서: 지금 단계에서 내가 wait이거나, wait인 사람이 나에게 부재 위임을 걸어 둠(내가 기안한 문서는 대신 처리할 수 없음). 묶는 값 5개: 나, 나, 나, 지금, 지금 */
const APV_TODO = `d.st='run' AND EXISTS (SELECT 1 FROM apv_acts a WHERE a.doc=d.id AND a.no=d.cur AND a.st='wait' AND (a.uid=? OR (d.by_uid<>? AND a.uid IN (SELECT g.uid FROM apv_deleg g WHERE g.to_uid=? AND ${DELEG_LIVE}))))`;
const apvTodoB = (u, t) => [u.id, u.id, u.id, t, t];
async function apvTodoN(R) { if (R.me.role === 'V') return 0; const r = await R.db.prepare(`SELECT COUNT(*) AS n FROM apv_docs d WHERE ${APV_TODO}`).bind(...apvTodoB(R.me, now())).first(); return r ? r.n : 0; }
async function apvList(R) {
  const u = R.me, box = R.url.searchParams.get('box') || 'todo', t = now(); let rows;
  if (box === 'todo') rows = u.role === 'V' ? [] : (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE ${APV_TODO} ORDER BY d.u DESC LIMIT 100`).bind(...apvTodoB(u, t)).all()).results || [];
  else if (box === 'mine') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.by_uid=? ORDER BY d.t DESC LIMIT 100`).bind(u.id).all()).results || [];
  else if (box === 'done') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.id IN (SELECT doc FROM apv_acts WHERE (uid=? OR act_uid=?) AND st IN ('ok','rej') AND act_uid<>'sys') ORDER BY d.u DESC LIMIT 100`).bind(u.id, u.id).all()).results || [];
  else if (box === 'ref') rows = (await R.db.prepare(`SELECT d.* FROM apv_docs d WHERE d.id IN (SELECT a.doc FROM apv_acts a JOIN apv_steps s ON s.doc=a.doc AND s.no=a.no WHERE a.uid=? AND s.kind='ref' AND a.st='ok') ORDER BY d.u DESC LIMIT 100`).bind(u.id).all()).results || [];
  else return NF();
  const N = {}; if (rows.length) ((await R.db.prepare(`SELECT doc, COUNT(*) AS n FROM apv_steps WHERE doc IN (${rows.map(() => '?').join(',')}) GROUP BY doc`).bind(...rows.map(r => r.id)).all()).results || []).forEach(x => N[x.doc] = x.n);
  return J({ ok: true, box, docs: rows.map(d => apvRow(d, N[d.id])), todo: await apvTodoN(R) });
}
async function apvNew(R) {
  const u = R.me, db = R.db, b = R.body, t = now();
  if (u.role === 'V') return E('조회 권한으로는 결재 문서를 올릴 수 없습니다.', 403);
  const f = await db.prepare(`SELECT * FROM apv_forms WHERE id=? AND del=0`).bind(str(b.form, 40)).first(); if (!f) return E('양식을 찾을 수 없습니다.');
  const spec = jp(f.spec, null); if (!spec || !Array.isArray(spec.fields)) return E('양식 설정이 맞지 않습니다. 관리자에게 알려 주세요.');
  const ttl = str(b.ttl, 80); if (!ttl) return E('제목을 입력해 주세요.');
  const B = apvBody(spec, b.body); if (B.err) return E(B.err);
  const n = await db.prepare(`SELECT COUNT(*) AS n FROM apv_docs WHERE by_uid=? AND t>?`).bind(u.id, t - 3600e3).first(); if (n && n.n >= 20) return E('결재 문서는 1시간에 20건까지 올릴 수 있습니다.', 429);
  let prev = ''; if (b.prev) { const p = await db.prepare(`SELECT id, by_uid, st FROM apv_docs WHERE id=?`).bind(str(b.prev, 40)).first(); if (p && p.by_uid === u.id && (p.st === 'rej' || p.st === 'wd')) prev = p.id; }
  let L; if (spec.edit && Array.isArray(b.line) && b.line.length) { L = await apvLine(R, b.line); if (L.err) return E(L.err); } else { L = await apvAuto(R, spec, B.vals); if (!L.steps.length) return E(spec.edit ? '결재선을 자동으로 만들 수 없습니다(조직도에 부서장이 없음). 결재선을 직접 정해 주세요.' : '결재선을 만들 수 없습니다 — 조직도에 부서장이 정해져 있지 않습니다. 관리자에게 알려 주세요.'); }
  const y = new Date(t + 9 * 3600e3).getUTCFullYear(), sq = await db.prepare(`INSERT INTO apv_seq(y, n) VALUES(?, 1) ON CONFLICT(y) DO UPDATE SET n=apv_seq.n+1 RETURNING n`).bind(y).first();
  const id = rid('q', 12), dno = `${y}-${String(sq ? sq.n : 0).padStart(4, '0')}`, st = [db.prepare(`INSERT INTO apv_docs(id, dno, form, fnm, ttl, body, spec, by_uid, dept, st, cur, prev, t, u) VALUES(?,?,?,?,?,?,?,?,?,'run',1,?,?,?)`).bind(id, dno, f.id, f.nm, ttl, JSON.stringify(B.vals), JSON.stringify({ fields: spec.fields, agr_block: spec.agr_block }), u.id, u.dept || '', prev, t, t)];
  L.steps.forEach((s, i) => { st.push(db.prepare(`INSERT INTO apv_steps(doc, no, kind, rule) VALUES(?,?,?,?)`).bind(id, i + 1, s.kind, s.rule)); s.uids.forEach(x => st.push(db.prepare(`INSERT INTO apv_acts(doc, no, uid, st) VALUES(?,?,?,'wait')`).bind(id, i + 1, x))); });
  await db.batch(st); await audit(R, 'apv_new', `${dno} ${f.nm}`);
  await apvEnter(R, id); await bump(db).run();
  return J({ ok: true, id, no: dno, doc: await apvDetail(R, await apvNow(db, id)) });
}
async function apvAct(R, id) {
  const u = R.me, b = R.body, act = b.act === 'ok' ? 'ok' : b.act === 'rej' ? 'rej' : '', memo = typeof b.memo === 'string' ? b.memo.replace(/\r\n?/g, '\n').trim().slice(0, 500) : '', t = now();
  const d = await apvNow(R.db, id); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d);
  if (u.role === 'V') return E('조회 권한으로는 결재를 처리할 수 없습니다.', 403);
  if (!act) return E('처리 종류가 맞지 않습니다.'); if (act === 'rej' && !memo) return E('반려 · 반대 사유를 적어 주세요.');
  if (d.st !== 'run') { await apvHeal(R, d); return E('이미 끝난 문서입니다.', 409); }
  /* 3.45.8(S67-02): 카드 · 화면이 보고 있던 단계(no)가 지금 단계와 다르면 처리하지 않음 — 앞 단계의 남은 카드를 눌렀는데 다음 단계의 대신 처리로 반영되는 일을 막음. no를 보내지 않는 예전 카드는 그대로 */
  if (b.no != null && b.no !== '' && Number(b.no) !== d.cur) { await apvHeal(R, d); return E('그 단계는 이미 지나갔습니다. 문서를 다시 열어 확인해 주세요.', 409); }
  const w = (await apvActs(R.db, id, d.cur)).filter(a => a.st === 'wait'); let target = '';
  const as = typeof b.as === 'string' && b.as && b.as !== u.id ? b.as : '';
  if (!as && w.some(a => a.uid === u.id)) target = u.id;
  else if (d.by_uid !== u.id) for (const a of w) { if (as && a.uid !== as) continue; if (await delegOn(R.db, a.uid, u.id, t)) { target = a.uid; break; } }
  if (!target) { await apvHeal(R, d); return E('지금 처리할 차례가 아닙니다.', 403); }   // 3.45.8(S67-02): 거절할 때도 그 문서의 남은 카드를 맞춤(카드 갱신이 실패해 남은 단추가 눌러서 사라지게)
  if (!(await apvDo(R, id, d.cur, target, u.id, act, memo))) { await apvHeal(R, await apvNow(R.db, id)); return E('이미 처리된 문서입니다.', 409); }
  try { if (await apvDocCards(R, id)) await bump(R.db).run(); } catch (e) { }   // 처리에 성공했을 때도 앞 단계에 열려 남은 카드가 있으면 닫음
  await audit(R, act === 'ok' ? 'apv_ok' : 'apv_rej', d.dno + (target !== u.id ? ' 대결 ' + target : ''));
  return J({ ok: true, doc: await apvDetail(R, await apvNow(R.db, id)) });
}
async function apvWithdraw(R, id) {
  const u = R.me, db = R.db, d = await apvNow(db, id), t = now(); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d);
  if (d.by_uid !== u.id) return E('기안자만 회수할 수 있습니다.', 403); if (d.st !== 'run') { await apvHeal(R, d); return E('이미 끝난 문서입니다.', 409); }
  const blocked = await apvBlocked(R, d);
  const r = blocked ? await db.prepare(`UPDATE apv_docs SET st='wd', u=? WHERE id=? AND by_uid=? AND st='run' AND cur=?`).bind(t, id, u.id, d.cur).run()
    : await db.prepare(`UPDATE apv_docs SET st='wd', u=? WHERE id=? AND by_uid=? AND st='run' AND NOT EXISTS (SELECT 1 FROM apv_acts a WHERE a.doc=apv_docs.id AND a.st IN ('ok','rej') AND a.act_uid<>'sys')`).bind(t, id, u.id).run();
  if (!r.meta || !r.meta.changes) { await apvHeal(R, await apvNow(db, id)); return E('이미 처리가 시작돼 회수할 수 없습니다.', 409); }
  await db.prepare(`UPDATE apv_acts SET st='skip', t=? WHERE doc=? AND st='wait'`).bind(t, id).run(); await apvCards(R, d, d.cur, 'wd');
  await bump(db).run(); await audit(R, 'apv_wd', d.dno);
  return J({ ok: true, doc: await apvDetail(R, await apvNow(db, id)) });
}
/* 부재 위임(대결): 내 차례의 결재를 정한 기간 동안 다른 사람이 대신 처리. 한 단계만(위임받은 사람이 다시 넘기지 않음), 기안자 본인 문서는 대신 처리할 수 없음 */
/* 위임을 풀거나 다른 사람으로 바꾸거나 끝나면, 「대신 처리」 요청 카드 가운데 지금의 위임과 맞지 않는 것을 닫음(단추가 사라짐).
   3.45.6(S65-01): 닫을 대상을 「저장 전에 읽어 둔 이전 대리인」으로 정하지 않음 — 읽기와 쓰기 사이에 다른 요청이 대리인을 바꿔 놓으면 그 대리인의 카드가 정리에서 빠졌음.
   이제는 쓰고 난 뒤에, 맡긴 사람(uid)이 지금 차례인 문서의 대신 처리 카드(ckey `apv:<문서>:<단계>:d:<맡긴 사람>`)를 **모든 채널에서** 찾아, 그 채널 주인에게 가는 유효한 위임(DELEG_ON)이 없는 카드만 닫음.
   → 요청이 어떤 순서로 겹쳐도 마지막에 저장된 위임의 대리인 카드만 열린 채 남음(카드 넣기는 apvCond가 「그 대리인에게 가는 유효한 위임」을 한 문장으로 확인).
   (S61-04) 문서별 열쇠로 찾으므로 그 채널에 다른 알림이 아무리 쌓여 있어도 빠지지 않음. (S61-02 · S64-01) 닫는 문장의 조건으로 확인하므로 닫는 도중 저장된 같은 대리인의 연장은 지킴 */
/* 3.45.8(S67-04): 정리가 실패해도 이미 저장된 상태 변경(해제 · 삭제 · 만료)의 응답과 기록은 끝까지 — 남은 카드는 알림 채널 열기 · 카드 누르기 · 문서 열기 때 apvCardFix가 닫음 */
async function apvDelegOffSafe(R, uid) { for (let k = 0; k < 2; k++) { try { await apvDelegOff(R, uid); return; } catch (e) { } } }
async function apvDelegOff(R, uid) {
  /* 3.45.7(S66-01 · 02): 대상은 맡긴 사람이 결재자로 들어 있는 문서 가운데 진행 중이거나 최근 100일 안에 바뀐 문서의 대신 처리 카드(지금 차례가 아닌 단계 · 끝난 문서 포함 — 카드 갱신이 실패해 열려 남은 것도 여기서 닫힘).
     무엇을 닫을지는 apvCardFix가 정함: 그 자리가 지금 대기 중이 아니거나, 그 채널 주인에게 가는 유효한 위임이 없는 카드. 닫는 순간 이미 닫혀 있는 카드는 그대로 */
  /* 3.45.8(S67-03): 대상 카드를 한 문장으로 찾음(문서 수만큼 나눠 묻지 않음) — 열쇠 색인(msg_ckey)으로 열려 있는 대신 처리 카드만 */
  const db = R.db, t = now();
  const rows = (await db.prepare(`SELECT m.id, m.ch, m.card, m.ckey FROM apv_acts a JOIN apv_docs d ON d.id=a.doc JOIN msgs m ON m.ckey='apv:'||a.doc||':'||a.no||':d:'||a.uid WHERE a.uid=? AND (d.st='run' OR d.u>?) AND m.del=0 AND m.card LIKE '%"st":"todo"%'`).bind(uid, t - 100 * 864e5).all()).results || [];
  if (rows.length) await apvCardFix(R, rows);
}
/* 3.45.4(S63-02): 대신 처리 카드를 넣은 직후, 「지금」 시각으로 위임이 아직 유효한지 다시 확인 — 조건을 준비한 시각과 실제로 쓰인 시각 사이에 위임 기간이 끝났으면 방금 넣은 카드를 거둠(지움).
   넣는 문장의 조건은 준비할 때의 시각으로 묶이므로, 쓰기가 늦어진 만큼의 틈은 쓰고 난 뒤의 시각으로 메움.
   아직 열려 있는(todo) 카드만 대상 — 그 사이 처리 · 회수 · 정리로 이미 닫힌 카드는 건드리지 않음(3.45.6).
   closed = 닫힌 모양의 카드(글): 같은 묶음에서 닫힌 옛 카드를 지우고 새로 넣은 경우에는 지우지 않고 닫힌 카드로 되돌려, 옛 기록(닫힌 카드 한 장)이 그대로 남게 함 */
async function apvDelegRecheck(R, mid, uid, to, closed, mo) {
  if (!mid) return; const t = now(), w = `WHERE id=? AND del=0 AND ${CARD_TODO} AND NOT EXISTS (SELECT 1 FROM apv_deleg g WHERE g.uid=? AND g.to_uid=? AND ${DELEG_ON})`, ev = `ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs)`;   // 3.45.5(S64-01): 이 확인이 시각을 읽은 뒤 같은 대리인에게 새로 저장된(바로 유효한) 위임이 있으면 카드를 그대로 둠
  const r = closed ? await R.db.prepare(`UPDATE msgs SET card=?, ${ev} ${w}`).bind(closed, mid, uid, to, t, t).run() : await R.db.prepare(`UPDATE msgs SET del=1, body='', ${ev} ${w}`).bind(mid, uid, to, t, t).run();
  if (mo && !(r.meta && r.meta.changes)) pushApv(R, to, mo, mid);   // 4차: 거두지 않은 카드만 웹 푸시
}
async function apvDelegCards(R, uid, to) {
  const db = R.db, w = await db.prepare(`SELECT nm FROM users WHERE id=?`).bind(uid).first(), suf = ':d:' + uid;
  const W = (await db.prepare(`SELECT d.* FROM apv_docs d JOIN apv_acts a ON a.doc=d.id AND a.no=d.cur WHERE d.st='run' AND a.uid=? AND a.st='wait' AND d.by_uid<>? ORDER BY d.u DESC`).bind(uid, to).all()).results || []; if (!W.length) return;
  const ex = (await db.prepare(`SELECT id, card, ckey FROM msgs WHERE ch=? AND del=0 AND substr(ckey, 1, 4)='apv:' AND substr(ckey, length(ckey) - ? + 1)=?`).bind(apvCh(to), suf.length, suf).all()).results || [], open = new Set(), closed = {};
  for (const m of ex) { if ((jp(m.card, {}) || {}).st === 'todo') open.add(m.ckey); else (closed[m.ckey] = closed[m.ckey] || []).push(m.id); }
  for (const d of W) {
    const key = `apv:${d.id}:${d.cur}${suf}`; if (open.has(key)) continue;
    /* 3.45.3(S62-02): 닫힌 옛 카드 지우기와 새 카드 넣기를 한 묶음으로, 둘 다 「지금 이 문서가 그 자리에서 대기 중이고 이 위임이 유효할 때만」 — 목록을 읽은 뒤 승인 · 회수 · 위임 해제가 끝났으면 아무것도 바뀌지 않음(옛 카드도 그대로) */
    const c0 = apvCond(d.id, d.cur, uid, to), st = (closed[key] || []).map(id => db.prepare(`UPDATE msgs SET del=1, body='', ev=(SELECT COALESCE(MAX(ev), 0) + 1 FROM msgs) WHERE id=? AND ${c0.sql}`).bind(id, ...c0.bind));
    const had = st.length > 0, mo = apvMsg(to, d, 'todo', [`기안 부서 ${d.dept || ''}`, `${w ? w.nm : ''}님 부재로 대신 처리`], key, uid, c0), q = putMsgStmt(db, mo); st.push(q.stmt);
    /* 3.45.8(S67-04): 한 문서의 카드 문장이 실패해도 나머지 문서는 이어서(한 번 다시 해 봄). 넣은 직후 확인이 실패하면 카드는 넣은 조건(유효한 위임) 그대로 남고, 무효가 되면 apvCardFix가 닫음 */
    for (let k = 0; k < 2; k++) { try { const rs = await db.batch(st), last = rs && rs[rs.length - 1]; if (last && last.meta && last.meta.changes) { try { await apvDelegRecheck(R, q.id, uid, to, had ? JSON.stringify(Object.assign({}, mo.card, { st: 'skip' })) : '', mo); } catch (e) { try { await apvDelegRecheck(R, q.id, uid, to, had ? JSON.stringify(Object.assign({}, mo.card, { st: 'skip' })) : '', mo); } catch (e2) { } } } break; } catch (e) { } }
  }
}
/* 나에게 맡겨진 위임의 시작 · 끝을 반영: 시작 시각이 지난 예정 위임 → 요청 카드, 기간이 끝났거나 맡긴 사람이 결재할 수 없게 된 위임 → 카드 닫기. 상태(ann)는 조건 붙은 UPDATE로 한 번만 넘어가므로 동기화가 겹쳐도 카드가 두 번 생기지 않음.
   3.45.2(S61-02): 상태를 넘길 때 「읽었던 바로 그 위임(기간 · 저장 시각이 같음)」인지 함께 확인 — 읽은 뒤 그 사이에 연장 · 다시 저장된 위임은 건드리지 않음 */
async function apvDelegTick(R) {
  const u = R.me, db = R.db, t = now(); let ch = false;
  const rows = (await db.prepare(`SELECT g.uid, g.ann, g.from_t, g.until_t, g.u, (SELECT COUNT(*) FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V') AS okk FROM apv_deleg g WHERE g.to_uid=? AND g.ann<2 AND g.from_t<=?`).bind(u.id, t).all()).results || [];
  for (const g of rows) {
    const live = g.okk > 0 && g.until_t >= t, same = `uid=? AND to_uid=? AND from_t=? AND until_t=? AND u=?`, B = [g.uid, u.id, g.from_t, g.until_t, g.u];
    if (live && g.ann === 0) { const r = await db.prepare(`UPDATE apv_deleg SET ann=1 WHERE ${same} AND ann=0`).bind(...B).run(); if (r.meta && r.meta.changes) { if (u.role !== 'V') { try { await apvDelegCards(R, g.uid, u.id); } catch (e) { } } ch = true; } }
    else if (!live) { const r = await db.prepare(`UPDATE apv_deleg SET ann=2 WHERE ${same} AND ann<2`).bind(...B).run(); if (r.meta && r.meta.changes) { await apvDelegOffSafe(R, g.uid); ch = true; } }
  }
  if (ch) await bump(db).run();
}
async function apvDeleg(R) {
  const u = R.me, db = R.db, t = now();
  if (R.m === 'GET') { const mine = await db.prepare(`SELECT to_uid, from_t, until_t FROM apv_deleg WHERE uid=? AND until_t>=? AND ann<2`).bind(u.id, t).first(), tome = (await db.prepare(`SELECT g.uid, g.from_t, g.until_t FROM apv_deleg g WHERE g.to_uid=? AND g.until_t>=? AND g.ann<2 AND EXISTS (SELECT 1 FROM users x WHERE x.id=g.uid AND x.del=0 AND x.role<>'V')`).bind(u.id, t).all()).results || [];
    return J({ ok: true, mine: mine ? { to: mine.to_uid, from: mine.from_t, until: mine.until_t } : null, tome: tome.map(x => ({ uid: x.uid, from: x.from_t, until: x.until_t })) }); }
  const b = R.body, to = str(b.to, 40);
  if (!to) { await db.batch([db.prepare(`DELETE FROM apv_deleg WHERE uid=?`).bind(u.id), bump(db)]); await audit(R, 'apv_deleg', '해제'); await apvDelegOffSafe(R, u.id); /* 3.45.6: 읽어 둔 이전 대리인이 아니라, 지운 뒤의 상태로 모든 대리인 카드를 정리 */ return J({ ok: true, mine: null }); }
  if (u.role === 'V') return E('조회 권한으로는 설정할 수 없습니다.', 403);
  const p = await db.prepare(`SELECT id, nm, role FROM users WHERE id=? AND del=0 AND bot=0`).bind(to).first(); if (!p || p.id === u.id) return E('대신 처리할 사람을 골라 주세요.'); if (p.role === 'V') return E(`${p.nm}님은 조회 전용이라 대신 처리할 수 없습니다.`);
  const num = v => typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : typeof v === 'string' && /^\d{1,15}$/.test(v) ? parseInt(v, 10) : 0;
  const from = Math.max(t - 60e3, Math.min(num(b.from) || t, t + 90 * 864e5)), until = num(b.until);
  if (!(until > t) || until <= from || until - from > 90 * 864e5) return E('기간은 지금 이후로, 90일 안에서 정해 주세요.');
  const live = from <= t;
  await db.batch([db.prepare(`INSERT INTO apv_deleg(uid, to_uid, from_t, until_t, ann, u) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET to_uid=excluded.to_uid, from_t=excluded.from_t, until_t=excluded.until_t, ann=excluded.ann, u=excluded.u`).bind(u.id, to, from, until, live ? 1 : 0, t), bump(db)]);
  await audit(R, 'apv_deleg', `${p.nm} ~ ${new Date(until + 9 * 3600e3).toISOString().slice(0, 10)}`);
  await apvDelegOffSafe(R, u.id);   // 3.45.6(S65-01): 저장한 뒤의 상태로 정리 — 지금 저장된 위임의 대리인이 아닌 사람에게 가 있던 카드, 시작을 뒤로 미룬 위임의 카드를 닫음(같은 대리인의 바로 유효한 위임이면 그대로)
  if (live) { try { await apvDelegCards(R, u.id, to); } catch (e) { } }   // 이미 내 차례인 문서를 위임받은 사람에게도 알림(시작이 뒤인 위임은 그 사람의 동기화 때 apvDelegTick이 알림)
  return J({ ok: true, mine: { to, from, until } });
}
async function apvApi(R) {
  const p = R.path, m = R.m, db = R.db;
  if (p[1] === 'forms' && m === 'GET') return J({ ok: true, forms: ((await db.prepare(`SELECT id, nm, spec, ord FROM apv_forms WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(f => ({ id: f.id, nm: f.nm, spec: apvSpecOut(jp(f.spec, {})) })) });
  if (p[1] === 'line' && m === 'POST') { const f = await db.prepare(`SELECT * FROM apv_forms WHERE id=? AND del=0`).bind(str(R.body.form, 40)).first(); if (!f) return E('양식을 찾을 수 없습니다.'); const spec = jp(f.spec, null); if (!spec) return E('양식 설정이 맞지 않습니다.'); const B = apvBody(Object.assign({}, spec, { fields: (spec.fields || []).map(x => Object.assign({}, x, { req: 0 })) }), R.body.body), L = await apvAuto(R, spec, B.vals || {}); return J({ ok: true, steps: L.steps, jeon: L.jeon, edit: spec.edit ? 1 : 0 }); }
  if (p[1] === 'deleg') return apvDeleg(R);
  if (p[1] === 'docs') {
    if (!p[2] && m === 'GET') return apvList(R);
    if (!p[2] && m === 'POST') return apvNew(R);
    if (p[2] && !p[3] && m === 'GET') { let d = await apvNow(db, p[2]); if (!d || !(await apvCanRead(R, d))) return apvGone(R, d); d = await apvHeal(R, d); return J({ ok: true, doc: await apvDetail(R, d) }); }
    if (p[2] && p[3] === 'act' && m === 'POST') return apvAct(R, p[2]);
    if (p[2] && p[3] === 'withdraw' && m === 'POST') return apvWithdraw(R, p[2]);
  }
  return NF();
}
async function apvAdminForms(R) {
  const db = R.db, p = R.path, b = R.body || {}, t = now();
  if (R.m === 'GET') return J({ ok: true, forms: ((await db.prepare(`SELECT id, nm, spec, ord FROM apv_forms WHERE del=0 ORDER BY ord, nm`).all()).results || []).map(f => ({ id: f.id, nm: f.nm, ord: f.ord, spec: apvSpecOut(jp(f.spec, {})) })) });
  if (p[2] && p[3] === 'del') { const f = await db.prepare(`SELECT id, nm FROM apv_forms WHERE id=? AND del=0`).bind(p[2]).first(); if (!f) return NF(); await db.batch([db.prepare(`UPDATE apv_forms SET del=1, u=? WHERE id=?`).bind(t, f.id), bump(db)]); await audit(R, 'apv_form_del', f.nm); return J({ ok: true }); }
  const nm = str(b.nm, 30); if (!nm) return E('양식 이름을 입력해 주세요.'); const S = apvSpec(b.spec); if (S.err) return E(S.err);
  const cur = b.id ? await db.prepare(`SELECT id FROM apv_forms WHERE id=? AND del=0`).bind(str(b.id, 40)).first() : null; if (b.id && !cur) return NF();
  const dup = await db.prepare(`SELECT 1 AS x FROM apv_forms WHERE del=0 AND nm=? AND id<>?`).bind(nm, cur ? cur.id : '').first(); if (dup) return E('같은 이름의 양식이 있습니다.');
  if (!cur) { const n = await db.prepare(`SELECT COUNT(*) AS n FROM apv_forms WHERE del=0`).first(); if (n && n.n >= 50) return E('양식은 50개까지 만들 수 있습니다.'); }
  const id = cur ? cur.id : rid('f', 8);
  await db.batch([db.prepare(`INSERT INTO apv_forms(id, nm, spec, ord, del, u) VALUES(?,?,?,?,0,?) ON CONFLICT(id) DO UPDATE SET nm=excluded.nm, spec=excluded.spec, ord=excluded.ord, u=excluded.u`).bind(id, nm, JSON.stringify(S.spec), Math.min(999, Math.max(0, parseInt(b.ord, 10) || 0)), t), bump(db)]);
  await audit(R, 'apv_form', nm); return J({ ok: true, id, spec: S.spec });
}

/* ════ 웹 푸시(4차 · 판 7) ════
   표준: RFC 8030(보내기) · RFC 8291(내용 암호화 aes128gcm) · RFC 8292(VAPID 서명). 실행 환경의 기본 암호 기능(crypto.subtle)만 씀.
   열쇠: Cloudflare 비밀 값 G_PUSH_KEY = "<비밀 열쇠 d>.<공개 열쇠>" (둘 다 base64url — d 32바이트, 공개 열쇠는 압축하지 않은 P-256 점 65바이트). 값은 도입 회사가 직접 넣음. 없으면 푸시 기능 전체가 꺼짐(나머지는 그대로).
   보내는 것: 나에게 온 DM · 나를 직접 부른 글(@이름) · 결재 요청/결과 카드. 채널의 모든 글 · @채널 · @부서는 보내지 않음.
   기기 등록은 그 기기에서 로그인한 사람만(기기 주소는 정해진 푸시 서비스 호스트만 받음 — 서버가 임의 주소로 요청을 보내지 않게). 로그아웃 · 비밀번호 변경/초기화 · 계정 삭제 때 등록을 지움. 앱을 30일 넘게 열지 않은 기기에는 보내지 않음 */
const PUSH_AGE = 30 * 864e5, PUSH_FAIL = 20, PUSH_PER = 5, PUSH_MIN = 20, PUSH_MAX = 40, PUSH_TTL = 86400;
const PUSH_HOSTS = ['fcm.googleapis.com', '.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com'];   // 크롬 · 엣지 · 안드로이드 / 파이어폭스 / 윈도 / 사파리 · 아이폰
const b64u = u8 => { let b = ''; for (let i = 0; i < u8.length; i++) b += String.fromCharCode(u8[i]); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64 = v => { if (typeof v !== 'string' || !v || v.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(v) || v.length % 4 === 1) return null; try { const b = atob(v.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((v.length + 3) % 4)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; } catch (e) { return null; } };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
/* 열쇠 읽기: 모양이 맞을 때만. tag = 공개 열쇠 앞 16자(기기 등록이 어느 열쇠로 됐는지 — 열쇠를 바꾸면 옛 등록은 쓰지 않음) */
function pushKey(env) {
  const v = typeof env.G_PUSH_KEY === 'string' ? env.G_PUSH_KEY.trim() : ''; if (!v || v.length > 300) return null;
  if (G.pk && G.pk.v === v) return G.pk.o;
  const i = v.indexOf('.'), d = i > 0 ? ub64(v.slice(0, i)) : null, pub = i > 0 ? ub64(v.slice(i + 1)) : null;
  const o = d && pub && d.length === 32 && pub.length === 65 && pub[0] === 4 ? { d: b64u(d), pub, pk: b64u(pub), tag: b64u(pub).slice(0, 16), sig: null, vj: null } : null;
  G.pk = { v, o }; return o;
}
async function pushSigKey(key) { if (!key.sig) key.sig = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: key.d, x: b64u(key.pub.slice(1, 33)), y: b64u(key.pub.slice(33, 65)) }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); return key.sig; }
/* VAPID(RFC 8292): 푸시 서비스 주소(aud)마다 서명한 표. 12시간 유효, 같은 주소는 1시간 동안 다시 씀 */
async function vapidJwt(key, aud, sub, t) {
  if (!key.vj || Object.keys(key.vj).length > 50) key.vj = {}; const c = key.vj, k = aud + '|' + sub; if (c[k] && c[k].t > t - 3600e3) return c[k].j;   // 열쇠마다 따로 보관(열쇠 값이 바뀌면 새로 서명)
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(t / 1000) + 12 * 3600, sub })));
  const sg = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await pushSigKey(key), enc.encode(h + '.' + p)));   // 서명은 r‖s 64바이트(JWS 모양 그대로)
  const j = h + '.' + p + '.' + b64u(sg); c[k] = { j, t }; return j;
}
const hkdf = async (salt, ikm, info, len) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
/* 내용 암호화(RFC 8291): 받는 기기의 공개 열쇠(p256dh 65바이트) · 인증 값(auth 16바이트)으로 한 번 쓰는 열쇠를 만들어 AES-128-GCM. 돌려주는 값 = 요청 본문(머리 86바이트 + 암호문).
   opt = { as: 열쇠 쌍, salt } 는 표준 문서의 시험 값으로 맞춰 보기 위한 것(평소에는 매번 새로 만듦) */
async function pushEncrypt(plain, p256dh, auth, opt) {
  if (!(plain instanceof Uint8Array) || plain.length > 3000) throw new Error('push: 내용이 너무 큼');
  const o = opt || {}, ua = await crypto.subtle.importKey('raw', p256dh, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const as = o.as || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(enc.encode('WebPush: info\0'), p256dh, asPub), 32), salt = o.salt || rnd(16);
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(plain, new Uint8Array([2]))));   // 0x02 = 마지막 기록 표시(채움 없음)
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), asPub, ct);   // 소금 16 · 기록 크기 4096 · 열쇠 길이 65 · 보내는 쪽 공개 열쇠 · 암호문
}
function pushEpOk(env, ep) {
  if (typeof ep !== 'string' || ep.length > 600) return false; let u; try { u = new URL(ep); } catch (e) { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return false;
  const extra = typeof env.G_PUSH_HOSTS === 'string' ? env.G_PUSH_HOSTS.split(',').map(x => x.trim().toLowerCase()).filter(x => /^\.?[a-z0-9.-]+\.[a-z]{2,}$/.test(x)).slice(0, 10) : [], h = u.hostname.toLowerCase();
  return PUSH_HOSTS.concat(extra).some(x => x[0] === '.' ? h.endsWith(x) && h.length > x.length : h === x);
}
const pushSub0 = (env, origin) => { const v = typeof env.G_PUSH_SUB === 'string' ? env.G_PUSH_SUB.trim() : ''; return /^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|https:\/\/[^\s]+)$/.test(v) && v.length <= 120 ? v : origin; };   // VAPID 연락처: 넣지 않으면 사이트 주소
const pushText = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
/* 한 기기로 보내기 → 푸시 서비스의 응답 번호(보내지 못하면 0) */
async function pushOne(R, key, sub, note, t) {
  try {
    const ep = new URL(sub.ep), p256dh = ub64(sub.p256dh), auth = ub64(sub.auth); if (!p256dh || !auth) return 0;
    const body = await pushEncrypt(enc.encode(JSON.stringify(note.p)), p256dh, auth), jwt = await vapidJwt(key, ep.origin, pushSub0(R.env, R.url.origin), t);
    const ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(() => ac.abort(), 8000) : 0;
    try { const r = await fetch(sub.ep, { method: 'POST', headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': String(PUSH_TTL), 'Urgency': 'high', 'Topic': note.topic, 'Authorization': `vapid t=${jwt}, k=${key.pk}` }, body, signal: ac ? ac.signal : undefined, redirect: 'manual' }); return r.status || 0; }
    finally { if (tm) clearTimeout(tm); }
  } catch (e) { return 0; }
}
/* notes = [{ uid, k: 'dm'|'ment'|'apv'|'test', ch, m, t(제목), b(내용), force }] — 사람별 설정 · 보고 있는 중 · 분당 한도를 보고 보냄. 돌려주는 값: 기기별 결과 */
async function pushRun(R, key, notes) {
  const db = R.db, t = now(), uids = [...new Set(notes.map(x => x.uid))].slice(0, 30), out = []; if (!uids.length) return out;
  const pol = jp(((await db.prepare(`SELECT v FROM settings WHERE k='push'`).first()) || {}).v, {}) || {}; if (pol.off) return out;
  const rows = (await db.prepare(`SELECT s.id, s.uid, s.ep, s.p256dh, s.auth, s.win, s.n, u.seen, u.idle, p.dm, p.ment, p.apv, p.hide FROM push_subs s JOIN users u ON u.id=s.uid AND u.del=0 AND u.bot=0 LEFT JOIN push_prefs p ON p.uid=s.uid WHERE s.uid IN (${uids.map(() => '?').join(',')}) AND s.pk=? AND s.last>? AND s.fail<? ORDER BY s.last DESC`).bind(...uids, key.tag, t - PUSH_AGE, PUSH_FAIL).all()).results || [];
  const win = Math.floor(t / 60e3), jobs = [], cnt = {};
  for (const nt of notes) for (const s of rows) {
    if (s.uid !== nt.uid || jobs.length >= PUSH_MAX) continue;
    if (!nt.force) { if (nt.k !== 'test' && s[nt.k] === 0) continue;   // 그 종류를 끈 사람
      if (t - (s.seen || 0) < PRES_W + 15e3 && !s.idle) continue; }   // 지금 어느 기기에서든 화면을 보고 있는 사람에게는 보내지 않음(화면 알림이 뜸)
    const used = (s.win === win ? s.n : 0) + (cnt[s.id] || 0); if (used >= PUSH_MIN) continue; cnt[s.id] = (cnt[s.id] || 0) + 1;
    const hide = pol.hide || s.hide, p = { v: 1, k: nt.k, ch: nt.ch || '', m: nt.m || '', t: hide ? 'Garrula' : pushText(nt.t, 80), b: hide ? '새 알림이 있습니다.' : pushText(nt.b, 140) };
    jobs.push({ s, note: { k: nt.k, p, topic: (await sha(nt.k === 'dm' || nt.k === 'ment' ? (nt.ch || '') + '|' + nt.k : 'm|' + (nt.m || t))).slice(0, 24) } });   // 묶음 이름: 기기가 꺼져 있는 동안 같은 대화의 글은 마지막 것만 전달(결재 카드는 문서마다 따로)
  }
  const res = await Promise.all(jobs.map(j => pushOne(R, key, j.s, j.note, t))), st = [], seenSub = {};
  jobs.forEach((j, i) => { const c = res[i], id = j.s.id; out.push({ sub: id, uid: j.s.uid, st: c });
    if (c === 404 || c === 410) { if (!seenSub[id]) st.push(db.prepare(`DELETE FROM push_subs WHERE id=?`).bind(id)); seenSub[id] = 1; return; }   // 그 기기 등록이 없어짐(앱 삭제 · 알림 차단)
    st.push(db.prepare(`UPDATE push_subs SET n=CASE WHEN win=? THEN n+1 ELSE 1 END, win=?, fail=${c >= 200 && c < 300 ? '0' : 'fail+1'} WHERE id=?`).bind(win, win, id)); });
  for (let i = 0; i < st.length; i += 25) { try { await db.batch(st.slice(i, i + 25)); } catch (e) { } }
  return out;
}
/* 응답을 막지 않게 뒤에서 보냄. 열쇠가 없으면 아무것도 하지 않음 */
function pushOut(R, notes) {
  const key = pushKey(R.env); if (!key || !notes || !notes.length) return;
  bg(R, pushRun(R, key, notes));
}
const pushChNm = (ci, ch) => ci.nm || (ch === 'all' ? '전사 공지' : ch === 'ops' ? '운항 상황' : /^[dhs]:/.test(ch) ? ch.slice(2) : ch[0] === 'p' ? ch.split(PSEP).pop() : '');
/* 글을 올린 뒤: DM이면 상대(들), 채널이면 직접 불린 사람 가운데 그 채널을 읽을 수 있는 사람. 그 채널 알림을 끈 사람 · 올린 본인은 뺌 */
async function pushPost(R, ci, ch, mid, body, ment) {
  try {
    if (!pushKey(R.env)) return; const db = R.db, u = R.me, to = new Map();
    const mem = ci.fixed ? [] : (await db.prepare(`SELECT uid, mem, mute FROM ch_mem WHERE ch=?`).bind(ch).all()).results || [], muted = new Set(mem.filter(x => x.mute).map(x => x.uid)), isMem = new Set(mem.filter(x => x.mem).map(x => x.uid));
    const ids = String(ment || '').split(',').filter(x => x && x !== '*' && !/^[hdp]:/.test(x) && x !== u.id).slice(0, 30);
    if (ids.length) {
      const U = (await db.prepare(`SELECT * FROM users WHERE del=0 AND bot=0 AND id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all()).results || [];
      let fm = null; if (ci.fixed) { fm = new Set(((await db.prepare(`SELECT uid FROM ch_mem WHERE ch=? AND mute=1`).bind(ch).all()).results || []).map(x => x.uid)); }
      for (const x of U) { const can = ci.fixed ? fixedOf(x).includes(ch) : ci.kind === 'pub' || isMem.has(x.id); if (can && !(fm || muted).has(x.id)) to.set(x.id, 'ment'); }
    }
    if (ci.kind === 'dm') for (const x of isMem) if (x !== u.id && !muted.has(x)) to.set(x, 'dm');
    if (!to.size) return;
    const nm = pushChNm(ci, ch), notes = [...to].map(([uid, k]) => ({ uid, k, ch, m: mid, t: k === 'dm' ? u.nm : `${u.nm}${nm ? ' · #' + nm : ''}`, b: body }));
    pushOut(R, notes);
  } catch (e) { }
}
/* 결재 카드: 요청(todo) → 받는 사람, 결과(done · rej) → 기안자. 참조 알림은 보내지 않음 */
function pushApv(R, uid, mo, mid) { try { const c = mo.card; if (!c || !['todo', 'done', 'rej'].includes(c.st)) return; pushOut(R, [{ uid, k: 'apv', ch: mo.ch, m: mid, t: c.ttl, b: (c.ln || []).slice(0, 2).join(' · ') }]); } catch (e) { } }
async function pushApi(R) {
  const db = R.db, u = R.me, p = R.path, m = R.m, b = R.body || {}, key = pushKey(R.env), t = now();
  const prefs = async () => { const r = await db.prepare(`SELECT dm, ment, apv, hide FROM push_prefs WHERE uid=?`).bind(u.id).first(); return r ? { dm: r.dm ? 1 : 0, ment: r.ment ? 1 : 0, apv: r.apv ? 1 : 0, hide: r.hide ? 1 : 0 } : { dm: 1, ment: 1, apv: 1, hide: 0 }; };
  if (!p[1] && m === 'GET') {
    const subs = (await db.prepare(`SELECT id, ua, t, last, sth, pk FROM push_subs WHERE uid=? ORDER BY last DESC`).bind(u.id).all()).results || [], pol = jp(((await db.prepare(`SELECT v FROM settings WHERE k='push'`).first()) || {}).v, {}) || {};
    const o = { ok: true, on: key ? 1 : 0, pk: key ? key.pk : '', pol: { off: pol.off ? 1 : 0, hide: pol.hide ? 1 : 0 }, prefs: await prefs(), subs: subs.map(s => ({ id: s.id, ua: s.ua || '', t: s.t, last: s.last, cur: s.sth && s.sth === R.th ? 1 : 0, old: key && s.pk !== key.tag ? 1 : 0 })) };
    if (u.role === 'A') { o.set = typeof R.env.G_PUSH_KEY === 'string' && R.env.G_PUSH_KEY.trim() ? 1 : 0;   // 값은 있는데 모양이 틀리면 set 1 · on 0
      if (key) { try { const j = await vapidJwt(key, 'https://push.invalid', R.url.origin, t), q = j.split('.'), pubK = await crypto.subtle.importKey('raw', key.pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); o.keyok = (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubK, ub64(q[2]), enc.encode(q[0] + '.' + q[1]))) ? 1 : 0; } catch (e) { o.keyok = 0; } } }   // 관리자: 비밀 열쇠와 공개 열쇠가 한 쌍인지(서명해 보고 공개 열쇠로 확인)
    return J(o);
  }
  if (m !== 'POST') return NF();
  if (p[1] === 'prefs') { const v = k => b[k] === 0 || b[k] === false ? 0 : 1; await db.prepare(`INSERT INTO push_prefs(uid, dm, ment, apv, hide, u) VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET dm=excluded.dm, ment=excluded.ment, apv=excluded.apv, hide=excluded.hide, u=excluded.u`).bind(u.id, v('dm'), v('ment'), v('apv'), b.hide ? 1 : 0, t).run(); return J({ ok: true, prefs: await prefs() }); }
  if (p[1] === 'unsub') { const id = str(b.id, 40), ep = typeof b.ep === 'string' ? b.ep.slice(0, 600) : ''; if (!id && !ep) return E('해제할 기기를 골라 주세요.'); await db.prepare(`DELETE FROM push_subs WHERE uid=? AND (id=? OR ep=?)`).bind(u.id, id, ep).run(); return J({ ok: true }); }
  if (!key) return E('서버에 알림 열쇠가 설정되지 않았습니다(관리자 → 알림 설정).', 503);
  if (p[1] === 'sub') {
    const ep = typeof b.ep === 'string' ? b.ep.trim() : '', k1 = ub64(b.p256dh), k2 = ub64(b.auth);
    if (!pushEpOk(R.env, ep)) return E('이 브라우저의 알림 주소는 지원하지 않습니다.');
    if (!k1 || k1.length !== 65 || k1[0] !== 4 || !k2 || k2.length !== 16) return E('알림 등록 정보가 맞지 않습니다.');
    try { await crypto.subtle.importKey('raw', k1, { name: 'ECDH', namedCurve: 'P-256' }, false, []); } catch (e) { return E('알림 등록 정보가 맞지 않습니다.'); }   // 곡선 위의 점인지
    const id = rid('n');   // 같은 기기 주소가 이미 있으면 그 줄을 지금 사람 · 지금 로그인으로 바꿈(한 기기를 다른 사람이 이어 쓰는 경우 앞사람 알림이 가지 않게)
    await db.batch([db.prepare(`DELETE FROM push_subs WHERE last<?`).bind(t - PUSH_AGE),
      db.prepare(`INSERT INTO push_subs(id, uid, ep, p256dh, auth, pk, sth, ua, t, last, win, n, fail) VALUES(?,?,?,?,?,?,?,?,?,?,0,0,0) ON CONFLICT(ep) DO UPDATE SET uid=excluded.uid, p256dh=excluded.p256dh, auth=excluded.auth, pk=excluded.pk, sth=excluded.sth, ua=excluded.ua, last=excluded.last, fail=0`).bind(id, u.id, ep, b64u(k1), b64u(k2), key.tag, N(R.th || null), R.ua, t, t),
      db.prepare(`DELETE FROM push_subs WHERE uid=? AND id NOT IN (SELECT id FROM push_subs WHERE uid=? ORDER BY last DESC, t DESC LIMIT ${PUSH_PER})`).bind(u.id, u.id)]);   // 사람당 기기 5대까지(오래 쓰지 않은 것부터 빠짐)
    const row = await db.prepare(`SELECT id FROM push_subs WHERE ep=? AND uid=?`).bind(ep, u.id).first();
    return J({ ok: true, id: row ? row.id : '' });
  }
  if (p[1] === 'test') {
    const n = await db.prepare(`SELECT COUNT(*) AS n FROM audit WHERE uid=? AND act='push_test' AND t>?`).bind(u.id, t - 60e3).first(); if (n && n.n >= 3) return E('잠시 후 다시 해 주세요(1분에 3번까지).', 429);
    await audit(R, 'push_test', '');
    const res = await pushRun(R, key, [{ uid: u.id, k: 'test', ch: '', m: '', t: 'Garrula 알림 시험', b: `${u.nm}님, 이 기기에서 알림을 받을 수 있습니다.`, force: 1 }]);
    return J({ ok: true, sent: res.filter(x => x.st >= 200 && x.st < 300).length, res: res.map(x => ({ sub: x.sub, st: x.st })) });
  }
  return NF();
}
/* ── 판 8: 권한(시스템 × 단계 × 범위) ──
   권한 한 줄 = acl(sys, lvl, wk, who, scope, depts). wk: u 사람 · d 부서 · h 본부. lvl: 1 내 것만 · 2 범위 보기 · 3 범위 편집 · 4 관리. scope: self · dept(내 부서) · hq(내 본부) · all · list(depts에 적은 부서).
   기본값(줄이 없어도): 모든 직원은 인사 · 근태 · 급여 · 교육 · 스케줄의 「내 것 보기」, 부서장은 자기 부서(본부장은 본부 전체)의 인사 카드 · 근태 · 교육 · 스케줄 보기(민감 자료는 3단계부터) — 부서장은 조직도(depts.head)에서 그때그때 계산.
   메이커(users.mk = 1, 제작사 계정)는 모든 시스템 · 모든 범위(4 · all). 시스템 관리자(A)는 권한을 줄 수 있지만 자동으로 보이는 것은 없음.
   급여(pay): 관리자가 주면 바로 생기지 않고 요청(acl_req)이 됨 → 급여 담당 책임자(pay 4 · all)나 메이커가 승인해야 생김. 요청한 사람은 승인할 수 없음. 첫 급여 담당 책임자는 메이커가 지정.
   화면의 메뉴 숨김과 별개로, 각 시스템의 모든 요청이 aclOf → aclCan으로 다시 확인함 */
const ACL_SYS = ['gw', 'doc', 'ctr', 'hr', 'att', 'pay', 'trn', 'crew', 'mkt', 'ops', 'com', 'rev'], ACL_SELF = ['hr', 'att', 'pay', 'trn', 'crew'], ACL_HEAD = ['hr', 'att', 'trn', 'crew'], ACL_2MAN = ['pay'];
const ACL_SCOPE = ['self', 'dept', 'hq', 'all', 'list'], ACL_OWNER = `a.sys='pay' AND a.lvl=4 AND a.scope='all' AND a.wk='u' AND EXISTS (SELECT 1 FROM users x WHERE x.id=a.who AND x.del=0 AND x.bot=0)`;
/* 이 사람(u = users의 한 줄)이 시스템 sys에서 가진 권한 묶음 → [{ lvl, scope, depts: Set }] */
async function aclOf(db, u, sys) {
  if (!u || u.del || !ACL_SYS.includes(sys)) return []; if (u.mk) return [{ lvl: 4, scope: 'all' }];
  const G = []; if (ACL_SELF.includes(sys)) G.push({ lvl: 1, scope: 'self' });
  if (u.role === 'V') return G;   // 조회 전용 계정은 기본값(내 것 보기)까지만
  const rows = (await db.prepare(`SELECT lvl, scope, depts FROM acl WHERE sys=? AND ((wk='u' AND who=?) OR (wk='d' AND who=? AND who<>'') OR (wk='h' AND who=? AND who<>''))`).bind(sys, u.id, u.dept || '', u.hq || '').all()).results || [];
  for (const r of rows) G.push({ lvl: r.lvl, scope: r.scope, depts: r.scope === 'list' ? new Set(jp(r.depts, [])) : null });
  if (ACL_HEAD.includes(sys)) { const mine = (await db.prepare(`SELECT nm, hq FROM depts WHERE del=0 AND head=?`).bind(u.id).all()).results || [];
    if (mine.length) { const D = new Set(mine.map(x => x.nm)), hqs = mine.filter(x => x.hq && x.hq === x.nm).map(x => x.nm);   // 본부 이름과 같은 부서의 장 = 본부장 → 그 본부의 모든 부서
      if (hqs.length) ((await db.prepare(`SELECT nm FROM depts WHERE del=0 AND hq IN (${hqs.map(() => '?').join(',')})`).bind(...hqs).all()).results || []).forEach(x => D.add(x.nm));
      G.push({ lvl: 2, scope: 'list', depts: D }); } }
  return G;
}
/* 권한 묶음 G로, 대상 사람 tu(users의 한 줄 — id · dept · hq)에 대해 need 단계 이상을 할 수 있는지. tu가 없으면 전사 범위일 때만 참 */
function aclCan(G, u, need, tu) {
  for (const g of G) { if (g.lvl < need) continue; if (g.scope === 'all') return true; if (!tu) continue;
    if (g.scope === 'self' ? tu.id === u.id : g.scope === 'dept' ? !!u.dept && tu.dept === u.dept : g.scope === 'hq' ? !!u.hq && tu.hq === u.hq : g.scope === 'list' ? g.depts.has(tu.dept) : false) return true; }
  return false;
}
const aclTop = G => G.reduce((o, g) => { const w = ACL_SCOPE.indexOf(g.scope === 'list' ? 'dept' : g.scope); return g.lvl > o.lvl || (g.lvl === o.lvl && w > o.w) ? { lvl: g.lvl, scope: g.scope, w } : o; }, { lvl: 0, scope: '', w: -1 });
const aclAll = (G, need) => G.some(g => g.lvl >= need && g.scope === 'all');   // 전사 범위로 그 단계가 있는지(설정 · 마감 같은 시스템 단위 일)
const aclRow = r => ({ id: r.id, sys: r.sys, lvl: r.lvl, wk: r.wk, who: r.who, scope: r.scope, depts: r.scope === 'list' ? jp(r.depts, []) : [], by: r.by_uid, ok: r.ok_uid || '', t: r.t });
/* 권한 한 줄 넣기 · 바꾸기(같은 시스템 · 같은 대상은 한 줄). 급여 담당 책임자가 한 명도 남지 않게 되는 변경은 문장의 조건으로 막음 → 'ok' | 'last' */
async function aclPut(db, o, by, okUid) {
  const t = now(), owner = o.sys === 'pay' && o.lvl === 4 && o.scope === 'all' && o.wk === 'u';
  for (let k = 0; k < 2; k++) {
    const r = await db.prepare(`UPDATE acl SET lvl=?, scope=?, depts=?, by_uid=?, ok_uid=?, u=? WHERE sys=? AND wk=? AND who=?${owner ? '' : ` AND NOT (sys='pay' AND lvl=4 AND scope='all' AND wk='u' AND (SELECT COUNT(*) FROM acl a WHERE ${ACL_OWNER}) <= 1)`}`).bind(o.lvl, o.scope, o.depts, by, okUid || '', t, o.sys, o.wk, o.who).run();
    if (r.meta && r.meta.changes) return 'ok';
    const i = await db.prepare(`INSERT INTO acl(id, sys, lvl, wk, who, scope, depts, by_uid, ok_uid, t, u) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(sys, wk, who) DO NOTHING`).bind(rid('ac'), o.sys, o.lvl, o.wk, o.who, o.scope, o.depts, by, okUid || '', t, t).run();
    if (i.meta && i.meta.changes) return 'ok';   // 둘 다 안 바뀜 = 이미 있는 줄인데 조건(마지막 책임자)에 걸렸거나, 방금 다른 요청이 넣음 → 한 번 더
  }
  return 'last';
}
/* 요청 본문 → 권한 한 줄(검사) */
async function aclParse(db, b) {
  const sys = str(b.sys, 8), lvl = Number(b.lvl), wk = str(b.wk, 1), who = str(b.who, 60), scope = str(b.scope, 8);
  if (!ACL_SYS.includes(sys)) return '시스템이 맞지 않습니다.'; if (![1, 2, 3, 4].includes(lvl)) return '단계는 1 ~ 4입니다.'; if (!['u', 'd', 'h'].includes(wk) || !who) return '받는 쪽(사람 · 부서 · 본부)을 골라 주세요.'; if (!ACL_SCOPE.includes(scope)) return '범위가 맞지 않습니다.';
  if (wk === 'u') { const x = await db.prepare(`SELECT role FROM users WHERE id=? AND del=0 AND bot=0`).bind(who).first(); if (!x) return '그 사람을 찾을 수 없습니다.'; if (x.role === 'V') return '조회 전용 계정에는 권한을 줄 수 없습니다.'; }
  else if (wk === 'd') { if (!(await db.prepare(`SELECT 1 AS x FROM depts WHERE nm=? AND del=0`).bind(who).first())) return '그 부서를 찾을 수 없습니다.'; }
  else if (!(await db.prepare(`SELECT 1 AS x FROM depts WHERE hq=? AND del=0`).bind(who).first())) return '그 본부를 찾을 수 없습니다.';
  let depts = '';
  if (scope === 'list') { const L = [...new Set((Array.isArray(b.depts) ? b.depts : []).map(x => str(x, 40)).filter(Boolean))].slice(0, 200); if (!L.length) return '범위에 넣을 부서를 골라 주세요.';
    const ok = new Set(((await db.prepare(`SELECT nm FROM depts WHERE del=0`).all()).results || []).map(x => x.nm)); if (L.some(x => !ok.has(x))) return '없는 부서가 들어 있습니다.'; depts = JSON.stringify(L); }
  if (lvl === 1 && scope !== 'self') return '「내 것만」 단계의 범위는 본인입니다.'; if (lvl > 1 && scope === 'self') return '보기 · 편집 · 관리 단계에는 범위(부서 · 본부 · 전사 · 지정 부서)를 정해 주세요.';
  if (sys === 'pay' && wk !== 'u') return '급여 권한은 사람에게만 줄 수 있습니다.';
  return { sys, lvl, wk, who, scope, depts };
}
async function aclMaker(R, x) {   // 메이커 지정 · 해제 — 메이커만. 마지막 메이커는 풀 수 없음(조건 한 문장)
  if (!R.me.mk) return NF(); const on = !!R.body.on, db = R.db;
  if (on) { if (x.role !== 'A' || x.bot) return E('메이커는 관리자 계정이어야 합니다.'); await db.batch([db.prepare(`UPDATE users SET mk=1, u=? WHERE id=? AND del=0 AND role='A'`).bind(now(), x.id), bump(db)]); }
  else { const r = await db.prepare(`UPDATE users SET mk=0, u=? WHERE id=? AND (SELECT COUNT(*) FROM users m WHERE m.mk=1 AND m.del=0) > 1`).bind(now(), x.id).run(); if (!r.meta || !r.meta.changes) return E('마지막 메이커는 풀 수 없습니다.'); await bump(db).run(); }
  await audit(R, 'acl_maker', `${x.lid} ${on ? 'on' : 'off'}`); return J({ ok: true });
}
async function aclApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, adm = u.role === 'A' || !!u.mk;
  if (p[1] === 'me' && m === 'GET') { const o = {}; for (const sys of ACL_SYS) { const t = aclTop(await aclOf(db, u, sys)); if (t.lvl) o[sys] = { lvl: t.lvl, scope: t.scope }; } return J({ ok: true, mk: u.mk ? 1 : 0, acl: o }); }
  const owner = !!u.mk || aclAll(await aclOf(db, u, 'pay'), 4);   // 급여 담당 책임자(또는 메이커)
  if (!adm && !owner) return NF();
  if (!p[1] && m === 'GET') {   // 권한 표 + 기다리는 요청. 관리자가 아닌 급여 담당 책임자에게는 급여 줄만
    const rows = ((await db.prepare(`SELECT * FROM acl ORDER BY sys, wk, who`).all()).results || []).filter(r => adm || ACL_2MAN.includes(r.sys)).map(aclRow);
    const req = ((await db.prepare(`SELECT * FROM acl_req WHERE st='wait' ORDER BY t`).all()).results || []).map(r => Object.assign(aclRow(r), { st: r.st }));
    return J({ ok: true, rows, req, sys: ACL_SYS, can: { grant: adm ? 1 : 0, approve: owner ? 1 : 0, direct: u.mk ? 1 : 0 } });
  }
  if (!p[1] && m === 'POST') {   // 주기 · 바꾸기 — 관리자 · 메이커
    if (!adm) return NF(); const o = await aclParse(db, R.body); if (typeof o === 'string') return E(o);
    if (ACL_2MAN.includes(o.sys) && !u.mk) {   // 급여: 요청으로 — 같은 대상의 기다리는 요청은 하나(새 것으로 바꿈)
      const id = rid('aq'), t = now();
      await db.batch([db.prepare(`UPDATE acl_req SET st='cancel', ok_t=? WHERE sys=? AND wk=? AND who=? AND st='wait'`).bind(t, o.sys, o.wk, o.who), db.prepare(`INSERT INTO acl_req(id, sys, lvl, wk, who, scope, depts, by_uid, t, st) VALUES(?,?,?,?,?,?,?,?,?,'wait')`).bind(id, o.sys, o.lvl, o.wk, o.who, o.scope, o.depts, u.id, t), bump(db)]);
      await audit(R, 'acl_req', `${o.sys} ${o.lvl} ${o.wk}:${o.who} ${o.scope}`); return J({ ok: true, req: id, wait: 1 });
    }
    const r = await aclPut(db, o, u.id, u.mk ? u.id : ''); if (r === 'last') return E('급여 담당 책임자가 한 명도 남지 않게 됩니다. 다른 책임자를 먼저 지정해 주세요.', 409);
    await bump(db).run(); await audit(R, 'acl_set', `${o.sys} ${o.lvl} ${o.wk}:${o.who} ${o.scope}`); return J({ ok: true });
  }
  if (p[1] === 'req' && p[2] && m === 'POST' && ['ok', 'rej', 'cancel'].includes(p[3])) {
    const q = await db.prepare(`SELECT * FROM acl_req WHERE id=?`).bind(p[2]).first(); if (!q) return NF(); const t = now();
    if (p[3] === 'cancel') { if (q.by_uid !== u.id && !u.mk) return NF(); const r = await db.prepare(`UPDATE acl_req SET st='cancel', ok_uid=?, ok_t=? WHERE id=? AND st='wait'`).bind(u.id, t, q.id).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409); await bump(db).run(); await audit(R, 'acl_req_cancel', q.id); return J({ ok: true }); }
    if (!owner) return NF(); if (q.by_uid === u.id && !u.mk) return E('요청한 사람은 승인 · 거절할 수 없습니다. 다른 급여 담당 책임자가 처리해야 합니다.', 403);
    if (p[3] === 'rej') { const r = await db.prepare(`UPDATE acl_req SET st='rej', ok_uid=?, ok_t=?, memo=? WHERE id=? AND st='wait'`).bind(u.id, t, str(R.body.memo, 200), q.id).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409); await bump(db).run(); await audit(R, 'acl_req_rej', q.id); return J({ ok: true }); }
    /* 승인: 요청을 「기다림 → 승인」으로 바꾸는 한 문장이 성공한 요청만 권한을 만듦(두 사람이 동시에 눌러도 한 번). 대상이 그 사이 없어졌으면 만들지 않음 */
    const o = await aclParse(db, { sys: q.sys, lvl: q.lvl, wk: q.wk, who: q.who, scope: q.scope, depts: jp(q.depts, []) }); if (typeof o === 'string') { await db.prepare(`UPDATE acl_req SET st='cancel', ok_uid=?, ok_t=?, memo=? WHERE id=? AND st='wait'`).bind(u.id, t, o.slice(0, 200), q.id).run(); await bump(db).run(); return E('요청 내용이 지금 조직과 맞지 않아 취소했습니다: ' + o, 409); }
    const r = await db.prepare(`UPDATE acl_req SET st='ok', ok_uid=?, ok_t=? WHERE id=? AND st='wait' AND (by_uid<>? OR ?=1)`).bind(u.id, t, q.id, u.id, u.mk ? 1 : 0).run(); if (!r.meta || !r.meta.changes) return E('이미 처리된 요청입니다.', 409);
    const pr = await aclPut(db, o, q.by_uid, u.id);
    if (pr === 'last') { await db.prepare(`UPDATE acl_req SET st='rej', memo=? WHERE id=? AND st='ok' AND ok_uid=?`).bind('급여 담당 책임자가 한 명도 남지 않게 됨', q.id, u.id).run(); await bump(db).run(); return E('급여 담당 책임자가 한 명도 남지 않게 되어 반영하지 않았습니다.', 409); }
    await bump(db).run(); await audit(R, 'acl_req_ok', `${q.id} ${o.sys} ${o.lvl} ${o.wk}:${o.who}`); return J({ ok: true });
  }
  if (p[1] && p[2] === 'del' && m === 'POST') {   // 빼기 — 관리자 · 메이커. 마지막 급여 담당 책임자는 뺄 수 없음
    if (!adm) return NF(); const x = await db.prepare(`SELECT * FROM acl WHERE id=?`).bind(p[1]).first(); if (!x) return NF();
    const r = await db.prepare(`DELETE FROM acl WHERE id=? AND NOT (sys='pay' AND lvl=4 AND scope='all' AND wk='u' AND (SELECT COUNT(*) FROM acl a WHERE ${ACL_OWNER}) <= 1)`).bind(x.id).run();
    if (!r.meta || !r.meta.changes) return E('마지막 급여 담당 책임자의 권한은 뺄 수 없습니다. 다른 책임자를 먼저 지정해 주세요.', 409);
    await bump(db).run(); await audit(R, 'acl_del', `${x.sys} ${x.lvl} ${x.wk}:${x.who}`); return J({ ok: true });
  }
  return NF();
}
/* ── 판 9: 인사 — 인사 카드(hr_emp) · 발령(hr_moves) ──
   소속 · 직책 · 지점 · 직급 · 기지 · 직군 · 재직 상태는 발령으로만 바뀜: 효력일(d)이 된 발령을 서버가 users · hr_emp에 반영(applied 0 → 1). 반영은 「그 발령을 반영했다고 표시하는 문장」과 같은 묶음에서만 일어나
   두 요청이 겹쳐도 한 번(표시에 쓴 시각 at을 열쇠로 확인). 효력일이 된 발령은 만들 때 바로, 뒤 날짜의 발령은 그날 이후 첫 동기화 때(hrTick — 하루에 한 번만 살핌).
   권한: 보기 = hr 1(내 것) · 2(범위), 고치기 = hr 3. 퇴직 발령이 반영되면 계정을 닫음(로그인 · 위임 · 알림 기기 정리). 메이커 · 마지막 관리자는 퇴직 발령을 만들 수 없음 */
const HR_KIND = ['join', 'move', 'promo', 'leave', 'back', 'out', 'fix'], HR_JOB = ['gen', 'fc', 'cc', 'mx', 'gs', 'oc'], HR_ETYPE = ['', 'reg', 'con', 'disp', 'intern'];   // 입사 · 이동 · 승진 · 휴직 · 복직 · 퇴직 · 정정 / 일반 · 운항승무 · 객실승무 · 정비 · 운송 · 운항관리 / 정규 · 계약 · 파견 · 인턴
const dOk = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return false; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]; };
async function coTz(db) { const r = await db.prepare(`SELECT v FROM settings WHERE k='tz'`).first(), n = r ? Number(r.v) : 9; return Number.isFinite(n) && n >= -12 && n <= 14 ? n : 9; }   // 회사 기준 시간대(시간, 기본 9)
const today = async db => new Date(now() + (await coTz(db)) * 3600e3).toISOString().slice(0, 10);
/* 발령 내용(chg) 검사 → { dept, part, ttl, stn, grade, base, job } 가운데 바꿀 것만 */
async function hrChg(db, kind, c0) {
  const c = {}, b = c0 && typeof c0 === 'object' ? c0 : {};
  if (b.dept != null) { const nm = orgNm(str(b.dept, 40)); if (!nm || !(await db.prepare(`SELECT 1 AS x FROM depts WHERE nm=? AND del=0`).bind(nm).first())) return '부서를 찾을 수 없습니다.'; c.dept = nm; }
  if (b.part != null) c.part = orgNm(str(b.part, 40)); if (b.ttl != null) c.ttl = str(b.ttl, 30); if (b.stn != null) c.stn = stnsOf({ stn: str(b.stn, 40) }).join(','); if (b.grade != null) c.grade = str(b.grade, 20); if (b.base != null) c.base = str(b.base, 4).toUpperCase();
  if (b.job != null) { if (!HR_JOB.includes(b.job)) return '직군이 맞지 않습니다.'; c.job = b.job; }
  if (['move', 'promo', 'fix', 'join'].includes(kind) && !Object.keys(c).length) return '바꿀 내용을 한 가지 이상 넣어 주세요.';
  return c;
}
/* 발령 한 건 반영 — 표시(applied 0 → 1, at = 지금)와 자료 변경을 한 묶음으로. 표시가 안 되면(이미 반영 · 지워짐 · 부서가 없어짐) 자료도 안 바뀜 → true면 반영됨 */
async function hrApply(R, mv) {
  const db = R.db, t = now(), c = jp(mv.chg, {}) || {}, me = `EXISTS (SELECT 1 FROM hr_moves m WHERE m.id=? AND m.applied=1 AND m.at=?)`, B = [mv.id, t], st = [];
  st.push(db.prepare(`UPDATE hr_moves SET applied=1, at=? WHERE id=? AND applied=0 AND (?='' OR EXISTS (SELECT 1 FROM depts WHERE nm=? AND del=0)) AND EXISTS (SELECT 1 FROM users u WHERE u.id=? AND u.del=0)`).bind(t, mv.id, c.dept || '', c.dept || '', mv.uid));
  st.push(db.prepare(`INSERT INTO hr_emp(uid, u) SELECT ?, ? WHERE ${me} ON CONFLICT(uid) DO NOTHING`).bind(mv.uid, t, ...B));
  const US = [], UB = []; if (c.dept != null) { US.push(`dept=?`, `hq=COALESCE((SELECT hq FROM depts WHERE nm=? AND del=0), '')`); UB.push(c.dept, c.dept); if (c.part == null) { US.push(`part=''`); } }
  if (c.part != null) { US.push('part=?'); UB.push(c.part); } if (c.ttl != null) { US.push('ttl=?'); UB.push(c.ttl); } if (c.stn != null) { US.push('stn=?'); UB.push(c.stn); }
  if (mv.kind === 'out') { US.push('del=1'); }
  if (US.length) st.push(db.prepare(`UPDATE users SET ${US.join(', ')}, u=? WHERE id=? AND ${me}`).bind(...UB, t, mv.uid, ...B));
  const ES = [], EB = []; for (const k of ['grade', 'base', 'job']) if (c[k] != null) { ES.push(k + '=?'); EB.push(c[k]); }
  if (mv.kind === 'leave') ES.push(`st='leave'`); if (mv.kind === 'back') ES.push(`st='on'`); if (mv.kind === 'out') { ES.push(`st='out'`, 'leave_d=?'); EB.push(mv.d); } if (mv.kind === 'join') { ES.push(`st='on'`, `join_d=CASE WHEN join_d='' THEN ? ELSE join_d END`); EB.push(mv.d); }
  if (ES.length) st.push(db.prepare(`UPDATE hr_emp SET ${ES.join(', ')}, u=? WHERE uid=? AND ${me}`).bind(...EB, t, mv.uid, ...B));
  if (mv.kind === 'out') { st.push(db.prepare(`DELETE FROM sessions WHERE uid=? AND ${me}`).bind(mv.uid, ...B), db.prepare(`DELETE FROM push_subs WHERE uid=? AND ${me}`).bind(mv.uid, ...B), db.prepare(`DELETE FROM apv_deleg WHERE (uid=? OR to_uid=?) AND ${me}`).bind(mv.uid, mv.uid, ...B)); }
  st.push(bump(db));
  const rs = await db.batch(st), ok = !!(rs[0] && rs[0].meta && rs[0].meta.changes); if (!ok) return false;
  if (mv.kind === 'out') await apvDelegOffSafe(R, mv.uid);
  await audit(R, 'hr_move', `${mv.kind} ${mv.uid} ${mv.d}`, 'sys'); return true;
}
/* 효력일이 된 미반영 발령을 반영(날짜 · 만든 순). 반영할 수 없게 된 발령(부서가 없어짐 · 사람이 지워짐)은 applied = 2(보류)로 두어 다시 살피지 않음 */
async function hrDue(R, uid) {
  const db = R.db, d = await today(db), rows = (await db.prepare(`SELECT * FROM hr_moves WHERE applied=0 AND d<=?${uid ? ' AND uid=?' : ''} ORDER BY d, t, id LIMIT 200`).bind(...(uid ? [d, uid] : [d])).all()).results || []; let n = 0;
  for (const mv of rows) { if (await hrApply(R, mv)) n++; else await db.prepare(`UPDATE hr_moves SET applied=2, at=? WHERE id=? AND applied=0`).bind(now(), mv.id).run(); }
  return { n, more: rows.length === 200, d };
}
async function hrTick(R) { try { const d = await today(R.db); if (G.hrDay === d) return; const r = await hrDue(R); if (!r.more) G.hrDay = r.d; } catch (e) { } }   // 하루에 한 번(서버 한 벌마다) — 남은 것이 있으면 다음 동기화에 이어서
const hrMv = m => ({ id: m.id, uid: m.uid, d: m.d, kind: m.kind, chg: jp(m.chg, {}), note: m.note || '', doc: m.doc || '', by: m.by_uid, applied: m.applied, t: m.t });
async function hrApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body, G0 = await aclOf(db, u, 'hr');
  const tgt = async id => id ? await db.prepare(`SELECT * FROM users WHERE id=? AND bot=0`).bind(id).first() : null;
  if (p[1] === 'emp' && m === 'GET') {   // 인사 카드: 본인 · 부서장(자기 부서) · hr 2 이상. 볼 수 없으면 없는 사람과 같은 404
    const x = await tgt(R.url.searchParams.get('uid') || u.id); if (!x || !aclCan(G0, u, x.id === u.id ? 1 : 2, x)) return NF();
    const e = await db.prepare(`SELECT * FROM hr_emp WHERE uid=?`).bind(x.id).first() || {}, mv = ((await db.prepare(`SELECT * FROM hr_moves WHERE uid=? ORDER BY d DESC, t DESC LIMIT 200`).bind(x.id).all()).results || []).map(hrMv);
    return J({ ok: true, emp: { uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', ttl: x.ttl || '', stn: x.stn || '', del: x.del ? 1 : 0, eno: e.eno || '', join_d: e.join_d || '', leave_d: e.leave_d || '', etype: e.etype || '', job: e.job || 'gen', grade: e.grade || '', base: e.base || '', st: e.st || 'on' }, moves: mv, can: { edit: aclCan(G0, u, 3, x) ? 1 : 0 } });
  }
  if (p[1] === 'list' && m === 'GET') {   // 볼 수 있는 사람만 돌려줌(전체를 받아 화면에서 가리지 않음)
    const all = (await db.prepare(`SELECT u.id, u.nm, u.dept, u.hq, u.part, u.ttl, u.stn, e.eno, e.join_d, e.etype, e.job, e.grade, e.base, e.st FROM users u LEFT JOIN hr_emp e ON e.uid=u.id WHERE u.del=0 AND u.bot=0 ORDER BY u.dept, u.nm`).all()).results || [];
    return J({ ok: true, rows: all.filter(x => aclCan(G0, u, x.id === u.id ? 1 : 2, x)).map(x => ({ uid: x.id, nm: x.nm, dept: x.dept || '', hq: x.hq || '', part: x.part || '', ttl: x.ttl || '', stn: x.stn || '', eno: x.eno || '', join_d: x.join_d || '', etype: x.etype || '', job: x.job || 'gen', grade: x.grade || '', base: x.base || '', st: x.st || 'on' })) });
  }
  if (p[1] === 'emp' && m === 'POST') {   // 인사 카드의 고정 항목(사번 · 입사일 · 고용 형태) — hr 3. 소속 · 직급 등은 발령으로
    const x = await tgt(str(b.uid, 40)); if (!x || x.del || !aclCan(G0, u, 3, x)) return NF();
    const eno = b.eno != null ? str(b.eno, 20) : null, jd = b.join_d != null ? str(b.join_d, 10) : null, et = b.etype != null ? str(b.etype, 8) : null;
    if (jd != null && jd !== '' && !dOk(jd)) return E('입사일은 YYYY-MM-DD로 넣어 주세요.'); if (et != null && !HR_ETYPE.includes(et)) return E('고용 형태가 맞지 않습니다.');
    if (eno) { const dup = await db.prepare(`SELECT 1 AS x FROM hr_emp WHERE eno=? AND uid<>?`).bind(eno, x.id).first(); if (dup) return E('이미 쓰는 사번입니다.'); }
    try { await db.batch([db.prepare(`INSERT INTO hr_emp(uid, eno, join_d, etype, u) VALUES(?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET eno=COALESCE(?, eno), join_d=COALESCE(?, join_d), etype=COALESCE(?, etype), u=excluded.u`).bind(x.id, eno || '', jd || '', et || '', now(), eno, jd, et), bump(db)]); }
    catch (e) { return E('이미 쓰는 사번입니다.', 409); }   // 겹쳐 들어온 같은 사번(유일 색인)
    await audit(R, 'hr_emp', x.lid); return J({ ok: true });
  }
  if (p[1] === 'moves' && !p[2] && m === 'POST') {   // 발령 만들기 — hr 3
    const x = await tgt(str(b.uid, 40)); if (!x || x.del || !aclCan(G0, u, 3, x)) return NF();
    const d = str(b.d, 10), kind = str(b.kind, 8), td = await today(db); if (!dOk(d)) return E('효력일은 YYYY-MM-DD로 넣어 주세요.'); if (!HR_KIND.includes(kind)) return E('발령 종류가 맞지 않습니다.');
    if (d < '2000-01-01' || d > new Date(now() + 3 * 366 * 864e5).toISOString().slice(0, 10)) return E('효력일이 범위를 벗어났습니다.');
    if (kind === 'fix' && d > td) return E('정정은 오늘까지의 날짜로만 올릴 수 있습니다.');
    if (kind === 'out') { if (x.mk) return E('메이커 계정은 퇴직 발령을 올릴 수 없습니다. 메이커 지정을 먼저 풀어 주세요.'); if (x.id === u.id) return E('본인의 퇴직 발령은 다른 담당자가 올려야 합니다.');
      if (x.role === 'A') { const n = await db.prepare(`SELECT COUNT(*) AS n FROM users WHERE role='A' AND del=0 AND bot=0`).first(); if (n.n <= 1) return E('마지막 관리자는 퇴직 발령을 올릴 수 없습니다.'); } }
    const c = await hrChg(db, kind, b.chg); if (typeof c === 'string') return E(c);
    /* 이미 반영된 더 뒤 날짜의 발령이 있으면, 앞 날짜 발령을 지금 반영해 최신 값을 덮지 않게 막음(정정은 지금 값 자체를 고치는 것이라 예외) */
    if (kind !== 'fix') { const later = await db.prepare(`SELECT d FROM hr_moves WHERE uid=? AND applied=1 AND d>? ORDER BY d DESC LIMIT 1`).bind(x.id, d).first(); if (later) return E(`${later.d}자로 이미 반영된 발령이 있습니다. 그보다 앞 날짜의 내용은 「정정」으로 올려 주세요.`, 409); }
    const id = rid('mv'), t = now();
    await db.prepare(`INSERT INTO hr_moves(id, uid, d, kind, chg, note, doc, by_uid, applied, t) VALUES(?,?,?,?,?,?,?,?,0,?)`).bind(id, x.id, d, kind, JSON.stringify(c), str(b.note, 200), str(b.doc, 40), u.id, t).run();
    await audit(R, 'hr_move_new', `${kind} ${x.lid} ${d}`); let applied = 0; if (d <= td) { const r = await hrDue(R, x.id); applied = r.n ? 1 : 0; }
    const mv = await db.prepare(`SELECT * FROM hr_moves WHERE id=?`).bind(id).first(); return J({ ok: true, id, applied: mv ? mv.applied : applied });
  }
  if (p[1] === 'moves' && p[2] && p[3] === 'del' && m === 'POST') {   // 아직 반영 전인 발령만 취소 — 지우는 문장의 조건으로 확인(그 사이 반영됐으면 409)
    const mv = await db.prepare(`SELECT * FROM hr_moves WHERE id=?`).bind(p[2]).first(), x = mv ? await tgt(mv.uid) : null; if (!mv || !x || !aclCan(G0, u, 3, x)) return NF();
    const r = await db.prepare(`DELETE FROM hr_moves WHERE id=? AND applied<>1`).bind(mv.id).run(); if (!r.meta || !r.meta.changes) return E('이미 반영된 발령은 취소할 수 없습니다. 「정정」으로 고쳐 주세요.', 409);
    await audit(R, 'hr_move_del', `${mv.kind} ${x.lid} ${mv.d}`); return J({ ok: true });
  }
  return NF();
}
/* ── 판 10: 근무 기록(wk_duties) · 달 마감(wk_close · wk_month) · 결재 연결(휴가) ──
   모든 직군의 근무 한 줄 = wk_duties. 줄마다 쓰는 곳이 하나(src): crew 승무원 스케줄 · shift 지점 근무표 · att 출퇴근 · apv 결재(휴가). 남의 줄은 고치지 못함.
   달(ym)은 근무가 시작한 날의 회사 기준 달. 마감된 달은 쓰기 문장의 조건으로 막음(마감과 쓰기가 겹쳐도 마감 뒤에는 들어가지 않음). 마감 때 사람별 집계(wk_month)를 굳힘 — 급여는 이것만 읽음.
   휴가 결재가 끝나면 휴가 줄이 저절로 생김(문서 번호가 열쇠 — 두 번 생기지 않음). 이미 마감된 달이면 줄은 넣되 late = 1로 표시(집계는 그대로 — 인사 담당이 다시 열지 판단).
   권한: 보기 = 본인 · att 2 · crew 2(범위), 쓰기 = crew 줄은 crew 3, shift · att 줄은 att 3, 마감 · 다시 열기 = att 4(전사) */
const WK_KIND = ['flt', 'dh', 'gnd', 'trn', 'asb', 'hsb', 'off', 'lv', 'sh'], WK_WORK = `'flt','dh','gnd','trn','asb','sh'`, WK_SRC = { crew: 'crew', shift: 'att', att: 'att' }, WK_ST = ['plan', 'pub', 'done', 'cancel'];
const ymOk = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s || ''), ymOf = (ms, tz) => new Date(ms + tz * 3600e3).toISOString().slice(0, 7), WK_OPEN = `NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=? AND c.st='closed')`;
const wkRow = r => ({ id: r.id, uid: r.uid, kind: r.kind, s: r.s, e: r.e, as: r.as_t || 0, ae: r.ae_t || 0, ft: r.ft, aft: r.aft, ot: r.ot, night: r.night, hol: r.hol, days: r.days, legs: jp(r.legs, []), comp: r.comp || '', restCls: r.rest_cls || 0, ccExtra: r.cc_extra || 0, acType: r.ac_type || '', src: r.src, ref: r.ref || '', st: r.st, ym: r.ym, late: r.late ? 1 : 0, note: r.note || '' });
/* 근무 한 줄 검사 → 저장할 값. 구간(legs)의 승무시간 합(ft · 실적 aft)은 서버가 계산(편승 dh 구간 제외) */
function wkParse(x, tz) {
  const int = v => Number.isFinite(Number(v)) ? Math.floor(Number(v)) : NaN, kind = str(x.kind, 4), s = int(x.s), e = int(x.e); if (!WK_KIND.includes(kind)) return '근무 종류가 맞지 않습니다.';
  if (!(s > 946684800000) || !(e > s) || e - s > 40 * 864e5 || s > now() + 800 * 864e5) return '시작 · 끝 시각이 맞지 않습니다.';
  const as = x.as ? int(x.as) : 0, ae = x.ae ? int(x.ae) : 0; if ((as || ae) && !(as > 0 && ae > as && ae - as <= 40 * 864e5)) return '실적 시각이 맞지 않습니다.';
  const L = []; let ft = 0, aft = 0;
  for (const l of (Array.isArray(x.legs) ? x.legs : []).slice(0, 12)) { const dep = int(l.dep), arr = int(l.arr), ad = l.adep ? int(l.adep) : 0, aa = l.aarr ? int(l.aarr) : 0, from = str(l.from, 4).toUpperCase(), to = str(l.to, 4).toUpperCase();
    if (!(arr > dep) || dep < s - 864e5 || arr > e + 864e5 || !/^[A-Z]{3,4}$/.test(from) || !/^[A-Z]{3,4}$/.test(to) || ((ad || aa) && !(aa > ad && ad > 0))) return '구간(편 · 출발 · 도착)이 맞지 않습니다.';
    L.push({ fl: str(l.fl, 8), dep, arr, from, to, dh: l.dh ? 1 : 0, adep: ad, aarr: aa }); if (!l.dh) { ft += arr - dep; if (ad && aa) aft += aa - ad; } }
  if (kind !== 'flt' && kind !== 'dh' && L.length) return '구간은 비행 · 편승 근무에만 넣습니다.';
  const mins = v => { const n = v == null ? 0 : int(v); return n >= 0 && n <= 60000 ? n : NaN; }, ot = mins(x.ot), night = mins(x.night), hol = mins(x.hol); if ([ot, night, hol].some(Number.isNaN)) return '연장 · 야간 · 휴일 시간(분)이 맞지 않습니다.';
  const days = kind === 'lv' ? Number(x.days) : 0; if (kind === 'lv' && !(days > 0 && days <= 60 && Math.round(days * 2) === days * 2)) return '휴가 일수는 0.5 단위로 넣어 주세요.';
  const st = x.st == null ? 'plan' : str(x.st, 6); if (!WK_ST.includes(st)) return '상태가 맞지 않습니다.';
  return { kind, s, e, as, ae, ft, aft, ot, night, hol, days, legs: L.length ? JSON.stringify(L) : '', comp: /^[A-Z0-9]{0,8}$/.test(x.comp || '') ? x.comp || '' : '', rest_cls: [1, 2, 3].includes(x.restCls) ? x.restCls : 0, cc_extra: [0, 1, 2, 3].includes(x.ccExtra) ? x.ccExtra : 0, ac_type: str(x.acType, 6).toUpperCase(), st, ym: ymOf(s, tz), note: str(x.note, 120) };
}
/* 휴가 결재가 끝난 문서 → 휴가 줄 한 건(문서 번호가 열쇠라 몇 번 불러도 하나). 반차는 0.5일, 그 밖에는 시작 ~ 종료일의 달력 일수 */
async function wkLeaveFromApv(R, d) {
  if (!d || d.st !== 'done' || !(d.form === 'f_leave' || (jp(d.spec, {}) || {}).link === 'leave')) return false; const b = jp(d.body, {}) || {}; if (!dOk(b.from) || !dOk(b.to) || b.to < b.from) return false;
  const db = R.db, tz = await coTz(db), s = Date.parse(b.from + 'T00:00:00Z') - tz * 3600e3, e = Date.parse(b.to + 'T00:00:00Z') - tz * 3600e3 + 864e5, half = /반차/.test(String(b.kind || '')) && b.from === b.to, days = half ? 0.5 : Math.round((e - s) / 864e5), ym = ymOf(s, tz), t = now();
  if (!(days > 0 && days <= 60)) return false;
  const r = await db.prepare(`INSERT INTO wk_duties(id, uid, kind, s, e, days, src, ref, st, ym, late, note, by_uid, t, u) SELECT ?,?,'lv',?,?,?,'apv',?,'done',?,(SELECT COUNT(*) FROM wk_close c WHERE c.ym=? AND c.st='closed'),?,?,?,? WHERE EXISTS (SELECT 1 FROM apv_docs x WHERE x.id=? AND x.st='done') ON CONFLICT DO NOTHING`).bind(rid('wd'), d.by_uid, s, e, days, d.id, ym, ym, String(b.kind || '휴가').slice(0, 20), 'sys', t, t, d.id).run();
  if (r.meta && r.meta.changes) { await audit(R, 'wk_leave', `${d.dno} ${b.from}~${b.to} ${days}`, 'sys'); return true; } return false;
}
async function wkApi(R) {
  const p = R.path, m = R.m, db = R.db, u = R.me, b = R.body, q = R.url.searchParams, GA = await aclOf(db, u, 'att'), GC = await aclOf(db, u, 'crew'), tz = await coTz(db);
  const seeU = x => x.id === u.id || aclCan(GA, u, 2, x) || aclCan(GC, u, 2, x), users = async () => (await db.prepare(`SELECT id, nm, dept, hq FROM users WHERE bot=0`).all()).results || [];
  if (p[1] === 'duties' && !p[2] && m === 'GET') {   // 기간 · 사람으로 읽기 — 볼 수 있는 사람의 줄만
    const from = Number(q.get('from')), to = Number(q.get('to')), one = q.get('uid') || ''; if (!(from > 0 && to > from && to - from <= 400 * 864e5)) return E('기간(from · to)을 400일 안에서 정해 주세요.');
    const ok = new Set((await users()).filter(seeU).map(x => x.id)); if (one && !ok.has(one)) return NF();
    const rows = (await db.prepare(`SELECT * FROM wk_duties WHERE e>? AND s<?${one ? ' AND uid=?' : ''} ORDER BY s LIMIT 5000`).bind(...(one ? [from, to, one] : [from, to])).all()).results || [];
    return J({ ok: true, rows: rows.filter(r => ok.has(r.uid)).map(wkRow) });
  }
  if (p[1] === 'duties' && !p[2] && m === 'POST') {   // 여러 줄 넣기 · 고치기(id가 있으면 고침). 같은 src의 줄만, 그 사람에 대한 쓰기 권한이 있을 때만, 마감되지 않은 달만
    const src = str(b.src, 6), sys = WK_SRC[src]; if (!sys) return E('쓰는 곳(src)이 맞지 않습니다.'); const G1 = sys === 'crew' ? GC : GA, rows = Array.isArray(b.rows) ? b.rows.slice(0, 200) : []; if (!rows.length) return E('넣을 줄이 없습니다.');
    const U = {}; (await users()).forEach(x => U[x.id] = x); const st = [], ids = [], t = now(), bad = [];
    for (let i = 0; i < rows.length; i++) { const x = rows[i] || {}, tu = U[str(x.uid, 40)]; if (!tu || !aclCan(G1, u, 3, tu)) { bad.push([i, '그 사람의 근무를 쓸 권한이 없습니다.']); continue; }
      const v = wkParse(x, tz); if (typeof v === 'string') { bad.push([i, v]); continue; } if (v.kind === 'lv' && src !== 'att') { bad.push([i, '휴가는 결재나 근태에서 넣습니다.']); continue; }
      const id = str(x.id, 40), C = ['kind', 's', 'e', 'as_t', 'ae_t', 'ft', 'aft', 'ot', 'night', 'hol', 'days', 'legs', 'comp', 'rest_cls', 'cc_extra', 'ac_type', 'st', 'ym', 'note'], V = [v.kind, v.s, v.e, v.as, v.ae, v.ft, v.aft, v.ot, v.night, v.hol, v.days, v.legs, v.comp, v.rest_cls, v.cc_extra, v.ac_type, v.st, v.ym, v.note];
      if (id) { st.push(db.prepare(`UPDATE wk_duties SET ${C.map(c => c + '=?').join(', ')}, u=? WHERE id=? AND uid=? AND src=? AND ${WK_OPEN} AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(...V, t, id, tu.id, src, v.ym)); ids.push(id); }   // 옮겨 갈 달 · 지금 있는 달 둘 다 열려 있어야 함
      else { const nid = rid('wd'); st.push(db.prepare(`INSERT INTO wk_duties(id, uid, ${C.join(', ')}, src, by_uid, t, u) SELECT ?,?,${C.map(() => '?').join(',')},?,?,?,? WHERE ${WK_OPEN}`).bind(nid, tu.id, ...V, src, u.id, t, t, v.ym)); ids.push(nid); } }
    if (bad.length) return J({ ok: false, err: '넣지 못한 줄이 있어 아무것도 저장하지 않았습니다.', bad }, 400);
    st.push(bump(db)); const rs = await db.batch(st), miss = ids.filter((id, i) => !(rs[i] && rs[i].meta && rs[i].meta.changes));
    await audit(R, 'wk_put', `${src} ${ids.length - miss.length}/${ids.length}`); return J({ ok: true, ids: ids.filter(id => !miss.includes(id)), skipped: miss });   // skipped: 마감된 달이거나 그 사이 지워진 줄
  }
  if (p[1] === 'duties' && p[2] === 'del' && m === 'POST') {
    const src = str(b.src, 6), sys = WK_SRC[src]; if (!sys) return E('쓰는 곳(src)이 맞지 않습니다.'); const G1 = sys === 'crew' ? GC : GA, ids = (Array.isArray(b.ids) ? b.ids : []).map(x => str(x, 40)).filter(Boolean).slice(0, 200); if (!ids.length) return E('지울 줄이 없습니다.');
    const U = {}; (await users()).forEach(x => U[x.id] = x); const rows = (await db.prepare(`SELECT id, uid FROM wk_duties WHERE src=? AND id IN (${ids.map(() => '?').join(',')})`).bind(src, ...ids).all()).results || [];
    if (rows.some(r => !U[r.uid] || !aclCan(G1, u, 3, U[r.uid]))) return NF();
    const rs = await db.batch(rows.map(r => db.prepare(`DELETE FROM wk_duties WHERE id=? AND src=? AND NOT EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=wk_duties.ym AND c.st='closed')`).bind(r.id, src)).concat([bump(db)]));
    const n = rows.filter((r, i) => rs[i] && rs[i].meta && rs[i].meta.changes).length; await audit(R, 'wk_del', `${src} ${n}/${ids.length}`); return J({ ok: true, n });
  }
  if (p[1] === 'close' && m === 'GET') return J({ ok: true, rows: ((await db.prepare(`SELECT ym, st, by_uid, t, n FROM wk_close ORDER BY ym DESC LIMIT 60`).all()).results || []).map(r => ({ ym: r.ym, st: r.st, by: r.by_uid, t: r.t, n: r.n })) });
  if ((p[1] === 'close' || p[1] === 'reopen') && m === 'POST') {   // 마감 · 다시 열기 — att 4(전사)
    if (!aclAll(GA, 4)) return NF(); const ym = str(b.ym, 7), t = now(); if (!ymOk(ym)) return E('달은 YYYY-MM으로 넣어 주세요.'); if (p[1] === 'close' && ym >= ymOf(t, tz)) return E('아직 끝나지 않은 달은 마감할 수 없습니다.');
    if (p[1] === 'reopen') { const r = await db.prepare(`UPDATE wk_close SET st='open', by_uid=?, t=? WHERE ym=? AND st='closed'`).bind(u.id, t, ym).run(); if (!r.meta || !r.meta.changes) return E('마감된 달이 아닙니다.', 409); await bump(db).run(); await audit(R, 'wk_reopen', ym); return J({ ok: true }); }
    /* 마감: 「열림 → 마감」으로 바꾸는 문장이 성공했을 때만, 같은 묶음에서 그달 집계를 새로 만듦(겹쳐 눌러도 한 번). 집계 = 취소되지 않은 줄, 실적 시각이 있으면 실적으로 */
    const me = `EXISTS (SELECT 1 FROM wk_close c WHERE c.ym=? AND c.st='closed' AND c.t=? AND c.by_uid=?)`, B = [ym, t, u.id];
    const rs = await db.batch([
      db.prepare(`INSERT INTO wk_close(ym, st, by_uid, t) VALUES(?, 'closed', ?, ?) ON CONFLICT(ym) DO UPDATE SET st='closed', by_uid=excluded.by_uid, t=excluded.t WHERE wk_close.st<>'closed'`).bind(ym, u.id, t),
      db.prepare(`DELETE FROM wk_month WHERE ym=? AND ${me}`).bind(ym, ...B),
      db.prepare(`INSERT INTO wk_month(uid, ym, ft, duty, ot, night, hol, lv, n, u) SELECT uid, ?, SUM(CASE WHEN aft>0 THEN aft ELSE ft END), SUM(CASE WHEN kind IN (${WK_WORK}) THEN (CASE WHEN ae_t>as_t AND as_t>0 THEN ae_t-as_t ELSE e-s END) ELSE 0 END), SUM(ot), SUM(night), SUM(hol), SUM(CASE WHEN kind='lv' THEN days ELSE 0 END), COUNT(*), ? FROM wk_duties WHERE ym=? AND st<>'cancel' AND ${me} GROUP BY uid`).bind(ym, t, ym, ...B),
      db.prepare(`UPDATE wk_duties SET late=0 WHERE ym=? AND late=1 AND ${me}`).bind(ym, ...B),
      db.prepare(`UPDATE wk_close SET n=(SELECT COUNT(*) FROM wk_month WHERE ym=?) WHERE ym=? AND t=? AND by_uid=?`).bind(ym, ...B), bump(db)]);
    if (!(rs[0] && rs[0].meta && rs[0].meta.changes)) return E('이미 마감된 달입니다.', 409);
    await audit(R, 'wk_close', ym); return J({ ok: true, n: (await db.prepare(`SELECT n FROM wk_close WHERE ym=?`).bind(ym).first()).n });
  }
  if (p[1] === 'month' && m === 'GET') {   // 달 집계: 본인 · att 2 · pay 2(범위). 마감 전이면 rows는 비어 있고 closed 0
    const ym = q.get('ym') || ''; if (!ymOk(ym)) return E('달은 YYYY-MM으로 넣어 주세요.'); const GP = await aclOf(db, u, 'pay'), c = await db.prepare(`SELECT st FROM wk_close WHERE ym=?`).bind(ym).first();
    const ok = new Set((await users()).filter(x => x.id === u.id || aclCan(GA, u, 2, x) || aclCan(GP, u, 2, x)).map(x => x.id)), rows = (await db.prepare(`SELECT * FROM wk_month WHERE ym=?`).bind(ym).all()).results || [];
    const late = (await db.prepare(`SELECT COUNT(*) AS n FROM wk_duties WHERE ym=? AND late=1`).bind(ym).first()).n;
    return J({ ok: true, ym, closed: c && c.st === 'closed' ? 1 : 0, late: aclCan(GA, u, 2) ? late : 0, rows: c && c.st === 'closed' ? rows.filter(r => ok.has(r.uid)).map(r => ({ uid: r.uid, ft: r.ft, duty: r.duty, ot: r.ot, night: r.night, hol: r.hol, lv: r.lv, n: r.n })) : [] });
  }
  return NF();
}
onRequest._t = { pushEncrypt, vapidJwt, pushKey, b64u, ub64, aclOf, aclCan, aclTop, aclAll, hrDue, G };   // 시험에서 표준 문서의 값과 맞춰 보기 위한 손잡이(요청으로는 닿지 않음)

