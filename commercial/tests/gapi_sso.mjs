// 3.150.0 E9 ④ 회사 통합 로그인(SSO) 1단계 — 가상 IdP(tests/fake_idp.mjs)로 start · cb · 토큰 검증 · 연결 · 2단계 인증 · 한도 · 관리자 확인을 대조. 실제 IdP · 실제 계정 없음.
//   실행: node tests/gapi_sso.mjs   (실제 5초 시간 초과 2건 포함 — 약 20초)
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { makeIdp } from './fake_idp.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_sso_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let NQ = 0, FAIL = null; const inj = sql => { if (FAIL && FAIL.test(sql)) { const f = FAIL; FAIL = null; throw new Error('inject ' + f); } };
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { NQ++; inj(this.sql); const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { NQ++; return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run(inB) { if (!inB) NQ++; inj(this.sql); const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
let BQ = Promise.resolve();
const GDB = { prepare: s => new St(s), batch(list) { NQ++; const run = async () => { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run(1)); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } }; const p = BQ.then(run, run); BQ = p.catch(() => { }); return p; } };
setInterval(() => { }, 1000);   // AbortSignal.timeout의 타이머는 프로세스를 붙잡지 않음 — 시간 초과 시험 동안 살려 둠
const IDP = makeIdp(); globalThis.fetch = IDP.wrap(globalThis.fetch);
const ENV0 = { GDB, SSO_ISSUER: IDP.iss, SSO_CLIENT_ID: IDP.cid, SSO_CLIENT_SECRET: IDP.secret, SSO_DOMAINS: 'corp.test, sub.corp.test', SD_COMPANY: 'vela-test' }; let env = Object.assign({}, ENV0);
const O = 'https://g.test';
let bn = 1; const B = ip => ({ jar: new Map(), ip: ip || '10.1.0.' + (bn++ % 250) });   // 브라우저 하나 = 쿠키 통 하나
async function raw(S, m, p, body, hdr) {
  const ck = S ? [...S.jar].map(([k, v]) => k + '=' + v).join('; ') : '';
  const h = Object.assign({ 'CF-Connecting-IP': S ? S.ip : '10.9.9.9' }, ck ? { Cookie: ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' }, hdr || {});
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: () => { } });
  if (S) for (const c of r.headers.getSetCookie()) { const mm = /^([^=]+)=([^;]*)/.exec(c); if (/Max-Age=0\b/.test(c) || !mm[2]) S.jar.delete(mm[1]); else S.jar.set(mm[1], mm[2]); }
  return r;
}
async function call(S, m, p, body, hdr) { const r = await raw(S, m, p, body, hdr); let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j, r]; }
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
const n1 = (sql, ...a) => sq.prepare(sql).get(...a).n, meta = k => { const r = sq.prepare(`SELECT v FROM meta WHERE k=?`).get(k); return r ? JSON.parse(r.v) : null; }, cnt = pre => n1(`SELECT COUNT(*) n FROM meta WHERE k >= ? AND k < ?`, pre, pre.slice(0, -1) + ';'), writes = () => n1(`SELECT total_changes() n`);
const lastAud = () => sq.prepare(`SELECT act, tgt, uid FROM audit WHERE act<>'dev_new' ORDER BY id DESC LIMIT 1`).get() || {}, audN = act => n1(`SELECT COUNT(*) n FROM audit WHERE act=?`, act), sessN = uid => n1(`SELECT COUNT(*) n FROM sessions WHERE uid=?`, uid);
const reset = () => { T.SSO_MEM.d = null; T.SSO_MEM.k = null; T.SSO_MEM.kt = 0; T.SSO_MEM.dp = null; T.SSO_MEM.kp = null; };
// 관리자 · 직원
const MK = B('10.0.0.1'); await call(MK, 'POST', 'setup', { lid: 'maker', nm: '사장님', pw: 'Maker-pass-01', dept: '경영지원팀' }); MK.id = sq.prepare(`SELECT id FROM users WHERE lid='maker'`).get().id;
async function mkUser(lid, nm, email, chg = true) { const [s1, r] = await call(MK, 'POST', 'admin/users', { lid, nm, dept: '경영지원팀', role: 'E', email }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = B(); U.lid = lid; U.tmp = r.tmp; U.pw = 'New-pass-' + lid + '-9'; if (chg) { await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: U.pw }); if (s2 !== 200) throw new Error('pw ' + lid); } U.id = r.id; U.email = email; return U; }
const allow = (ids, on = 1) => call(MK, 'POST', 'admin/sso/allow', { uids: ids, on });
// 왕복 도우미
async function start(S, to) { const r = await raw(S, 'GET', 'sso/start' + (to === undefined ? '' : '?to=' + encodeURIComponent(to))); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function cb(S, q) { const r = await raw(S, 'GET', 'sso/cb?' + new URLSearchParams(q).toString()); return { st: r.status, loc: r.headers.get('Location') || '', r }; }
async function login(S, claims, opt, to) { const s = await start(S, to); if (!/^https:\/\/idp\.test\//.test(s.loc)) return { st: s.st, loc: s.loc, started: 0 }; const a = IDP.authorize(s.loc, claims, opt), q0 = NQ; const r = await cb(S, a); r.dq = NQ - q0; r.a = a; r.s = s; return r; }
const me = async S => (await call(S, 'GET', 'me'))[0];
// TOTP(시험용)
const b32d = s => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', o = []; let bits = 0, v = 0; for (const ch of s) { v = (v << 5) | A.indexOf(ch); bits += 5; if (bits >= 8) { o.push((v >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(o); };
const totp = (sec, d = 0) => { const st = Math.floor(Date.now() / 30e3) + d, m = Buffer.alloc(8); m.writeUInt32BE(Math.floor(st / 2 ** 32), 0); m.writeUInt32BE(st >>> 0, 4); const h = crypto.createHmac('sha1', b32d(sec)).update(m).digest(), o = h[19] & 15; return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0'); };
async function tfOn(U) { const [, a] = await call(U, 'POST', 'tfa/setup', { pw: U.pw }); const [s2, b] = await call(U, 'POST', 'tfa/on', { code: totp(a.sec) }); if (s2 !== 200) throw new Error('tf on'); U.sec = a.sec; U.rc = b.rc; sq.prepare(`UPDATE users SET tf_ls=0 WHERE id=?`).run(U.id); }
const freshCode = U => { sq.prepare(`UPDATE users SET tf_ls=0 WHERE id=?`).run(U.id); return totp(U.sec); };

/* ── 1. 켜고 끄기 · 환경 값 ── */
{ env = { GDB }; let [s, j] = await call(null, 'GET', 'cfg'); ck(s === 200 && j.sso === 0 && j.ssoOnly === 0, 'A01 환경 값이 없으면 꺼짐(cfg sso 0)', j);
  ck((await start(B())).st === 404 && (await cb(B(), { code: 'x', state: 'y' })).st === 404 && (await call(B(), 'POST', 'sso/tf', { code: '1' }))[0] === 404, 'A02 꺼져 있으면 sso 경로는 모두 404');
  env = Object.assign({}, ENV0); [s, j] = await call(null, 'GET', 'cfg'); ck(j.sso === 1 && j.ssoOnly === 0, 'A03 환경 값이 있으면 켜짐', j);
  { const b0 = j.ssoBtn; env = Object.assign({}, ENV0, { SSO_BUTTON: '1' }); const [, j1] = await call(null, 'GET', 'cfg'); env = Object.assign({}, ENV0); ck(b0 === 0 && j1.ssoBtn === 1, 'A03-1 로그인 화면의 단추는 SSO_BUTTON = 1일 때만', [b0, j1]); }
  const bad = { 'http 발급자': { SSO_ISSUER: 'http://idp.test/t1' }, 'Entra common': { SSO_ISSUER: 'https://login.microsoftonline.com/common/v2.0' }, 'Entra organizations': { SSO_ISSUER: 'https://login.microsoftonline.com/organizations/v2.0' }, '발급자에 ?': { SSO_ISSUER: 'https://idp.test/t1?x=1' }, '회사 ID 없음': { SD_COMPANY: '' }, '회사 ID 형식': { SD_COMPANY: 'Vela Air' }, '도메인 없음': { SSO_DOMAINS: ' ' }, '도메인 형식': { SSO_DOMAINS: 'corp.test,*' }, '비밀 값 없음': { SSO_CLIENT_SECRET: '' }, '앱 ID 없음': { SSO_CLIENT_ID: '' } }, out = [];
  for (const k of Object.keys(bad)) { if (T.ssoCfg(Object.assign({}, ENV0, bad[k]))) out.push(k); } ck(!out.length, 'A04 형식이 틀린 환경 값 10가지는 모두 꺼짐', out);
  ck(T.ssoCfg(Object.assign({}, ENV0, { SSO_MFA_TRUST: 'true' })).mfa === false && T.ssoCfg(Object.assign({}, ENV0, { SSO_MFA_TRUST: '1' })).mfa === true, 'A05 SSO_MFA_TRUST는 글자 1일 때만');
  ck((await raw(null, 'GET', 'sso/other')).status === 404 && (await raw(null, 'GET', 'sso/start/x')).status === 404 && (await call(B(), 'POST', 'sso/start', {}))[0] === 404, 'A06 없는 경로 · 다른 방식은 404');
}
/* ── 2. start ── */
const U1 = await mkUser('u1', '김하나', 'hana@corp.test'), U2 = await mkUser('u2', '이두리', 'duri@corp.test'), U3 = await mkUser('u3', '박세나', 'sena@corp.test');
{ const S = B(), q0 = NQ, s = await start(S), dq = NQ - q0, u = new URL(s.loc), P = u.searchParams, cks = s.r.headers.getSetCookie(), att = (P.get('state') || '').slice(0, 8), ref = S.jar.get('gsso_' + att);
  ck(s.st === 302 && u.origin + u.pathname === 'https://idp.test/t1/authorize' && P.get('response_type') === 'code' && P.get('client_id') === IDP.cid && P.get('redirect_uri') === O + '/api/g/sso/cb' && P.get('scope') === 'openid email profile' && P.get('code_challenge_method') === 'S256' && /^[A-Za-z0-9_-]{43}$/.test(P.get('code_challenge')) && /^[0-9a-f]{8}\.[0-9a-f]{64}$/.test(P.get('state')) && /^[0-9a-f]{64}$/.test(P.get('nonce')), 'B01 start → IdP 승인 주소(code · PKCE S256 · state · nonce · 고정 리디렉션)', s.loc);
  ck(cks.length === 2 && cks.every(c => /; Path=\/api\/g\/sso; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/.test(c)) && /^[0-9a-f]{64}$/.test(ref || '') && /^[0-9a-f]{64}$/.test(S.jar.get('gsso_b') || '') && /Max-Age=600$/.test(cks.find(c => c.startsWith('gsso_' + att))), 'B02 쿠키 2개(시도 · 브라우저) — HttpOnly · Secure · Lax · /api/g/sso · 시도 10분', cks);
  ck(s.r.headers.get('Cache-Control') === 'no-store' && s.r.headers.get('Referrer-Policy') === 'no-referrer', 'B03 응답 no-store · no-referrer');
  const all = sq.prepare(`SELECT k, v FROM meta WHERE k >= 'ssox:' AND k < 'ssox;'`).all(), txt = JSON.stringify(all), rec = all.find(x => x.k.startsWith('ssox:r:')), R0 = JSON.parse(rec.v);
  ck(all.length === 3 && !txt.includes(P.get('state')) && !txt.includes(ref) && !txt.includes(S.jar.get('gsso_b')) && R0.nonce === P.get('nonce') && R0.co === 'vela-test' && R0.pur === 'login' && R0.to === '/' && R0.exp - R0.t === 600000, 'B04 서버 기록: state · 참조 값 · 브라우저 값은 지문만, 만료 10분', R0);
  ck(dq <= 5, 'B05 start 한 번의 D1 호출 5회 이내 — ' + dq);
  const tos = {}; for (const to of ['https://evil.test/', '//evil.test', '/x', '/garrula', '', '/garrula/']) { const S2 = B(), s2 = await start(S2, to), a2 = (new URL(s2.loc).searchParams.get('state') || '').slice(0, 8); tos[to] = sq.prepare(`SELECT v FROM meta WHERE k >= 'ssox:r:' AND k < 'ssox:r;' ORDER BY json_extract(v,'$.t') DESC, rowid DESC LIMIT 1`).get(); tos[to] = JSON.parse(tos[to].v).to; }
  ck(tos['https://evil.test/'] === '/' && tos['//evil.test'] === '/' && tos['/x'] === '/' && tos['/garrula'] === '/' && tos[''] === '/' && tos['/garrula/'] === '/garrula/', 'B06 복귀 위치는 / · /garrula/ 만(열린 이동 없음)', tos);
}
/* ── 3. 첫 로그인(사전 배정) · 세션 ── */
{ let [s, j] = await allow([U1.id]); ck(s === 200 && j.n === 1 && meta('sso:a:' + U1.id), 'C01 사전 배정(통합 로그인 허용)', j);
  const S = B(), t0 = Date.now(), r = await login(S, { sub: 'sub-hana', email: 'Hana@Corp.Test' }), dq = r.dq, se = sq.prepare(`SELECT * FROM sessions WHERE uid=? AND keep=2`).get(U1.id);
  ck(r.st === 302 && r.loc === '/' && /^[0-9a-f]{64}$/.test(S.jar.get('gs') || '') && await me(S) === 200, 'C02 확인된 전자우편이 사전 배정된 직원 한 명과 맞으면 연결 + 로그인', r.loc);
  ck(se && Math.abs(se.abs_exp - (t0 + 12 * 3600e3)) < 5000 && se.exp <= se.abs_exp && se.keep === 2, 'C03 세션은 발급 + 12시간 고정(로그인 유지 없음)', se);
  const gsck = r.r.headers.getSetCookie().find(c => c.startsWith('gs=')); ck(gsck && !/Max-Age/.test(gsck) && /; Path=\/api\/g; HttpOnly; Secure; SameSite=Lax$/.test(gsck) && !S.jar.has('gsso_' + r.a.state.slice(0, 8)), 'C04 세션 쿠키는 브라우저를 닫으면 사라짐 · 시도 쿠키 정리', gsck);
  const Ls = sq.prepare(`SELECT k, v FROM meta WHERE k >= 'sso:l:s:' AND k < 'sso:l:s;'`).all(), Lu = meta('sso:l:u:' + U1.id); ck(Ls.length === 1 && JSON.parse(Ls[0].v).uid === U1.id && Lu && 'sso:l:s:' + Lu.h === Ls[0].k && !meta('sso:a:' + U1.id) && cnt('sso:q:') === 0, 'C05 연결 기록 두 방향 · 사전 배정은 쓰고 지움');
  ck(audN('sso_link') === 1 && lastAud().act === 'sso_ok' && lastAud().tgt === 'u1', 'C06 감사 기록 sso_link · sso_ok', lastAud());
  ck(dq <= 15, 'C07 콜백 한 번의 D1 호출 15회 이내(첫 연결 + 세션 발급 포함) — ' + dq);
  ck(sq.prepare(`SELECT COUNT(*) n FROM meta WHERE k >= 'ssox:r:' AND k < 'ssox:r;' AND json_extract(v,'$.nonce')=?`).get(new URL(r.s.loc).searchParams.get('nonce')).n === 0, 'C08 쓴 왕복 기록은 지워짐');
  // 연결 뒤: 전자우편이 바뀌거나 확인 표시가 없어도 발급자 + sub로 통과(도메인 검사는 그대로)
  const S2 = B(), r2 = await login(S2, { sub: 'sub-hana', email: 'renamed@corp.test', email_verified: false }); ck(r2.loc === '/' && await me(S2) === 200 && audN('sso_link') === 1 && r2.dq <= 15, 'C09 연결된 직원은 전자우편이 바뀌어도 · 확인 표시가 없어도 그대로 로그인(D1 호출 ' + r2.dq + '회)', r2.loc);
  const S3 = B(), r3 = await login(S3, { sub: 'sub-hana', email: 'hana@other.test' }); ck(r3.loc === '/?sso=err' && lastAud().tgt === 'domain' && await me(S3) === 401, 'C10 연결된 직원도 허용 도메인 밖 전자우편이면 거절', [r3.loc, lastAud()]);
  ck(sessN(U1.id) >= 2 && await me(U1) === 200, 'C11 비밀번호 세션과 통합 로그인 세션이 함께 있음');
}
/* ── 4. 한 번만 접수 · state · 쿠키 ── */
{ const S = B(), s = await start(S), a = IDP.authorize(s.loc, { sub: 'sub-hana' }), n0 = sessN(U1.id), r1 = await cb(S, a), w = writes(), r2 = await cb(S, a);
  ck(r1.loc === '/' && r2.loc === '/?sso=retry' && sessN(U1.id) === n0 + 1 && writes() === w, 'D01 같은 콜백 두 번: 두 번째는 거절 · 쓰기 0', [r1.loc, r2.loc]);
  const S2 = B(), s2 = await start(S2), a2 = IDP.authorize(s2.loc, { sub: 'sub-hana' }), bad = a2.state.slice(0, 9) + (a2.state[9] === '0' ? '1' : '0') + a2.state.slice(10), w2 = writes(), r3 = await cb(S2, { code: a2.code, state: bad });
  ck(r3.loc === '/?sso=retry' && writes() === w2, 'D02 state가 다르면 거절하고 기록은 그대로(쓰기 0)', r3.loc);
  const r4 = await cb(S2, a2); ck(r4.loc === '/', 'D03 그 뒤 올바른 state로는 정상 로그인(틀린 요청이 기록을 태우지 않음)', r4.loc);
  const S3 = B(), s3 = await start(S3), a3 = IDP.authorize(s3.loc, { sub: 'sub-hana' }), w3 = writes(), r5 = await cb(B(), a3); ck(r5.loc === '/?sso=retry' && writes() === w3, 'D04 다른 브라우저(쿠키 없음)가 code · state를 가져가도 거절 · 쓰기 0', r5.loc);
  const r6 = await cb(S3, { code: a3.code, state: 'zz' }), r7 = await cb(S3, { code: a3.code }); ck(r6.loc === '/?sso=retry' && r7.loc === '/?sso=retry', 'D05 형식이 틀린 state · state 없음');
  const S4 = B(), s4 = await start(S4), a4 = IDP.authorize(s4.loc, { sub: 'sub-hana' }); sq.prepare(`UPDATE meta SET v=json_set(v,'$.exp',?) WHERE k >= 'ssox:r:' AND k < 'ssox:r;' AND json_extract(v,'$.nonce')=?`).run(Date.now() - 1, new URL(s4.loc).searchParams.get('nonce'));
  const r8 = await cb(S4, a4); ck(r8.loc === '/?sso=retry' && lastAud().tgt === 'expired' && await me(S4) === 401, 'D06 10분이 지난 기록은 서버 만료 시각으로 거절(쿠키 수명과 무관)', r8.loc);
  const S5 = B(), s5 = await start(S5), a5 = IDP.authorize(s5.loc, { sub: 'sub-hana' }); env.SD_COMPANY = 'other-co'; const r9 = await cb(S5, a5); env.SD_COMPANY = 'vela-test'; ck(r9.loc === '/?sso=retry' && await me(S5) === 401, 'D07 회사 ID가 다른 기록은 접수하지 않음', r9.loc);
  const S6 = B(), s6 = await start(S6), a6 = IDP.authorize(s6.loc, { sub: 'sub-hana' }), r10 = await cb(S6, { state: a6.state }), r11 = await cb(S6, a6); ck(r10.loc === '/?sso=err' && lastAud().act === 'sso_fail' && r11.loc === '/?sso=retry', 'D08 code 없이 돌아오면 그 시도는 끝(같은 state 재사용 불가)', [r10.loc, r11.loc]);
}
/* ── 5. 토큰 검증 ── */
{ const t = () => Math.floor(Date.now() / 1000), tryC = async (c, opt) => { const S = B(), r = await login(S, Object.assign({ sub: 'sub-hana' }, c), opt); return [r.loc, lastAud().act === 'sso_fail' ? lastAud().tgt : 'ok:' + lastAud().act, await me(S)]; };
  const exp = { 'E01 서명이 틀린 토큰': [{}, { badSig: 1 }, 'sig'], 'E02 alg none': [{}, { header: { alg: 'none' } }, 'alg'], 'E03 HS256(공개 키를 비밀 값으로)': [{}, { header: { alg: 'HS256' }, secret: IDP.keys[0].pub.export({ type: 'spki', format: 'pem' }) }, 'alg'],
    'E04 발급자가 다름': [{ iss: 'https://idp.test/t2' }, {}, 'claim_iss'], 'E05 대상이 다름': [{ aud: 'other-client' }, {}, 'claim_aud'], 'E06 대상이 여러 개': [{ aud: [IDP.cid, 'other'] }, {}, 'aud'], 'E07 azp가 다름': [{ azp: 'other' }, {}, 'azp'],
    'E08 만료(오차 60초 밖)': [{ exp: t() - 65, iat: t() - 300 }, {}, 'exp'], 'E09 iat가 10분 + 오차보다 오래됨': [{ iat: t() - 665 }, {}, 'exp'], 'E10 iat가 미래(오차 밖)': [{ iat: t() + 90, exp: t() + 600 }, {}, 'claim_iat'], 'E11 nbf가 미래': [{ nbf: t() + 120 }, {}, 'claim_nbf'],
    'E12 nonce가 다름': [{ nonce: 'f'.repeat(64) }, {}, 'nonce'], 'E13 nonce 없음': [{ nonce: undefined }, {}, 'claim_nonce'], 'E14 sub 없음': [{ sub: undefined }, {}, 'claim_sub'], 'E15 sub 빈 값': [{ sub: '' }, {}, 'sub'], 'E16 exp 없음': [{ exp: undefined }, {}, 'claim_exp'], 'E17 iat 없음': [{ iat: undefined }, {}, 'claim_iat'],
    'E18 전자우편 없음': [{ email: undefined }, {}, 'domain'], 'E19 도메인 밖': [{ email: 'hana@evil.test' }, {}, 'domain'], 'E20 도메인 흉내(corp.test.evil.test)': [{ email: 'hana@corp.test.evil.test' }, {}, 'domain'], 'E21 토큰 자리에 다른 글': [{}, { token: 'not-a-jwt' }, 'tok'], 'E22 토큰 응답에 id_token 없음': [{}, { noToken: 1 }, 'token'] };
  for (const k of Object.keys(exp)) { const [c, o, why] = exp[k], r = await tryC(c, o); ck(r[0] === '/?sso=err' && r[1] === why && r[2] === 401, k + ' → 거절(' + why + ')', r); }
  const okc = { 'E30 대상이 배열 하나': [{ aud: [IDP.cid] }], 'E31 azp가 앱 ID와 같음': [{ azp: IDP.cid }], 'E32 만료가 오차 60초 안': [{ exp: t() - 30, iat: t() - 300 }], 'E33 iat가 10분 + 오차 안': [{ iat: t() - 650 }], 'E34 iat가 미래지만 오차 안': [{ iat: t() + 30, exp: t() + 600 }], 'E35 허용 도메인 둘째(sub.corp.test)': [{ email: 'hana@sub.corp.test' }] };
  for (const k of Object.keys(okc)) { const r = await tryC(okc[k][0], {}); ck(r[0] === '/' && r[2] === 200, k + ' → 통과', r); }
  ck(IDP.last.body.get('client_secret') === IDP.secret && IDP.last.body.get('grant_type') === 'authorization_code' && IDP.last.method === 'POST' && !IDP.last.auth && /^[A-Za-z0-9_-]{43}$/.test(IDP.last.body.get('code_verifier')), 'E40 토큰 교환: POST · code_verifier(가상 IdP가 S256 대조) · client_secret_post');
  IDP.methods = ['client_secret_basic']; reset(); let r = await tryC({}, {}); ck(r[0] === '/' && /^Basic /.test(IDP.last.auth) && !IDP.last.body.get('client_secret'), 'E41 IdP가 basic만 받으면 Authorization 머리글로', r); IDP.methods = ['client_secret_post', 'client_secret_basic']; reset();
  // tid · hd
  env.SSO_TENANT = 'tenant-1'; r = await tryC({ tid: 'tenant-2' }, {}); const r2 = await tryC({}, {}), r3 = await tryC({ tid: 'tenant-1' }, {}); delete env.SSO_TENANT; ck(r[1] === 'tid' && r2[1] === 'tid' && r3[0] === '/', 'E42 Entra: tid가 SSO_TENANT와 다르거나 없으면 거절', [r, r2, r3]);
  env.SSO_HD = 'corp.test'; r = await tryC({ hd: 'evil.test' }, {}); const r4 = await tryC({}, {}), r5 = await tryC({ hd: 'corp.test' }, {}), sH = await start(B()); delete env.SSO_HD; ck(r[1] === 'hd' && r4[1] === 'hd' && r5[0] === '/' && new URL(sH.loc).searchParams.get('hd') === 'corp.test', 'E43 Google: hd가 SSO_HD와 다르거나 없으면 거절', [r, r4, r5]);
  // 키: 모르는 kid → 다시 받기(60초에 한 번) · 키 교체
  const k2 = IDP.mk('k2'), h0 = IDP.hits.jwks; T.SSO_MEM.kt = 0; r = await tryC({}, { key: k2 }); const h1 = IDP.hits.jwks, rr = await tryC({}, { key: k2 }); ck(r[1] === 'kid' && h1 === h0 + 1 && rr[1] === 'kid' && IDP.hits.jwks === h1, 'E44 모르는 kid: 키를 한 번 다시 받고 거절 · 60초 안에는 다시 받지 않음', [r, h0, h1, IDP.hits.jwks]);
  IDP.keys.push(k2); T.SSO_MEM.kt = 0; r = await tryC({}, { key: k2 }); const r6 = await tryC({}, {}); ck(r[0] === '/' && r6[0] === '/', 'E45 IdP가 키를 추가(교체)하면 다시 받아 통과 · 옛 키도 통과', [r, r6]);
  r = await tryC({}, { key: k2, header: { kid: 'k1' } }); const r7 = await tryC({}, { key: k2, header: { kid: undefined } }); ck(r[1] === 'sig' && /^(kid|sig)$/.test(r7[1]) && r7[0] === '/?sso=err', 'E46 kid를 속이거나 뺀 토큰', [r, r7]);
}
/* ── 6. discovery · 네트워크 ── */
{ const tryS = async () => { reset(); const s = await start(B()); return s.loc; };
  IDP.disc = { issuer: 'https://idp.test/t1/' }; const a = await tryS(); IDP.disc = { token_endpoint: 'https://evil.test/token' }; const b = await tryS(); IDP.disc = { jwks_uri: 'http://idp.test/t1/keys' }; const c = await tryS(); IDP.disc = { authorization_endpoint: 'https://idp.test.evil.test/authorize' }; const d = await tryS(); IDP.disc = {};
  ck([a, b, c, d].every(x => x === '/?sso=err'), 'F01 discovery: issuer 불일치 · 다른 호스트 끝점 · http 끝점은 시작하지 않음', [a, b, c, d]);
  IDP.fail.disc = 1; const e = await tryS(); IDP.fail.disc = 0; ck(e === '/?sso=err', 'F02 discovery 500 → 시작하지 않고 안내');
  IDP.hang.disc = 1; const t0 = Date.now(), f = await tryS(), dt = Date.now() - t0; IDP.hang.disc = 0; ck(f === '/?sso=err' && dt >= 4500 && dt < 7000, 'F03 discovery 응답 없음 → 5초 뒤 멈춤(' + dt + 'ms)');
  reset(); const g = await login(B(), { sub: 'sub-hana' }); ck(g.loc === '/', 'F04 IdP가 돌아오면 다시 정상', g.loc);
  // 토큰 끝점
  IDP.fail.token = 1; let r = await login(B(), { sub: 'sub-hana' }); IDP.fail.token = 0; ck(r.loc === '/?sso=err' && lastAud().tgt === 'token' && IDP.hits.token > 0, 'F05 토큰 끝점 500 → 거절(다시 보내지 않음)', lastAud());
  const ht = IDP.hits.token; IDP.fail.token = 302; r = await login(B(), { sub: 'sub-hana' }); IDP.fail.token = 0; ck(r.loc === '/?sso=err' && IDP.hits.token === ht + 1, 'F06 토큰 끝점이 다른 주소로 넘기면 따라가지 않음');
  IDP.hang.token = 1; const t1 = Date.now(); r = await login(B(), { sub: 'sub-hana' }); const dt1 = Date.now() - t1; IDP.hang.token = 0; ck(r.loc === '/?sso=err' && lastAud().tgt === 'net' && dt1 >= 4500 && dt1 < 7000, 'F07 토큰 끝점 응답 없음 → 5초 뒤 멈춤(' + dt1 + 'ms)', lastAud());
  // JWKS
  T.SSO_MEM.k = null; T.SSO_MEM.kt = 0; IDP.fail.jwks = 1; r = await login(B(), { sub: 'sub-hana' }); ck(r.loc === '/?sso=err' && lastAud().tgt === 'net', 'F08 키를 받을 수 없으면 통과시키지 않음', lastAud()); IDP.fail.jwks = 0;
  r = await login(B(), { sub: 'sub-hana' }); ck(r.loc === '/', 'F09 키를 다시 받을 수 있으면 정상');
  const k3 = IDP.mk('k3'); T.SSO_MEM.kt = 0; IDP.fail.jwks = 1; r = await login(B(), { sub: 'sub-hana' }, { key: k3 }); const r2 = await login(B(), { sub: 'sub-hana' }); IDP.fail.jwks = 0; ck(r.loc === '/?sso=err' && r2.loc === '/', 'F10 캐시 갱신 실패: 모르는 kid는 거절 · 캐시에 있는 키는 계속 통과', [r.loc, r2.loc]);
  // 캐시: 동시에 여러 콜백 → discovery · JWKS 요청은 하나로
  const SS = []; for (let i = 0; i < 5; i++) { const S = B(), s = await start(S); SS.push([S, IDP.authorize(s.loc, { sub: 'sub-hana' })]); } reset(); const hd = IDP.hits.disc, hj = IDP.hits.jwks, rs = await Promise.all(SS.map(([S, a2]) => cb(S, a2)));
  ck(rs.every(x => x.loc === '/') && IDP.hits.disc === hd + 1 && IDP.hits.jwks === hj + 1, 'F11 캐시가 빈 상태에서 콜백 5개 동시: discovery 1번 · JWKS 1번', [IDP.hits.disc - hd, IDP.hits.jwks - hj]);
  const hd2 = IDP.hits.disc, hj2 = IDP.hits.jwks; await login(B(), { sub: 'sub-hana' }); ck(IDP.hits.disc === hd2 && IDP.hits.jwks === hj2, 'F12 캐시가 있으면 다시 받지 않음');
  T.SSO_MEM.d.t -= 3601e3; T.SSO_MEM.k.t -= 3601e3; await login(B(), { sub: 'sub-hana' }); ck(IDP.hits.disc === hd2 + 1 && IDP.hits.jwks === hj2 + 1, 'F13 1시간이 지난 캐시는 다시 받음');
  // Google: 발급자와 다른 호스트(문서에 정해진 것)만 허용
  const C = T.ssoCfg(Object.assign({}, ENV0, { SSO_ISSUER: 'https://accounts.google.com' })); ck(C && C.host === 'accounts.google.com', 'F14 Google 발급자 설정');
}
/* ── 7. 연결: 요청 · 관리자 확인 · 충돌 ── */
{ // 사전 배정 없음 → 연결 요청
  const S = B(), r = await login(S, { sub: 'sub-duri', email: 'duri@corp.test' }); let [, L] = await call(MK, 'GET', 'admin/sso'); const q = L.reqs.find(x => x.email === 'duri@corp.test');
  ck(r.loc === '/?sso=wait' && lastAud().tgt === 'nolink' && await me(S) === 401 && q && q.iss === IDP.iss && q.cand === U2.id && q.sub6 === 'b-duri' && q.candNm === '이두리' && L.on === 1 && !L.reqs.some(x => 'sub' in x), 'G01 사전 배정이 없으면 로그인 거절 + 연결 요청(발급자 주체 끝 6자 · 전자우편 · 시각)', q);
  const r1b = await login(B(), { sub: 'sub-duri', email: 'duri@corp.test' }); ck(r1b.loc === '/?sso=wait' && cnt('sso:q:') === 1, 'G02 같은 직원이 다시 와도 요청은 하나');
  // 승인 직전 퇴직
  sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(U2.id); let w = writes(), [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: q.id, uid: U2.id }); ck(s === 409 && writes() === w && cnt('sso:l:') === 2, 'G03 승인 직전에 퇴직 처리된 직원: 거절 · 쓰기 0', j); sq.prepare(`UPDATE users SET del=0 WHERE id=?`).run(U2.id);
  // 묶음 중간 실패 → 전체 원복
  FAIL = /INSERT INTO meta\(k, v\) VALUES\(\?, \?\)$/; w = writes(); [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: q.id, uid: U2.id }); FAIL = null; ck(s === 409 && cnt('sso:q:') === 1 && cnt('sso:l:') === 2 && audN('sso_link') === 1, 'G04 승인 묶음 도중 실패: 요청 · 연결 · 감사 기록 모두 그대로', [s, cnt('sso:q:'), cnt('sso:l:')]);
  // 승인
  [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: q.id, uid: U2.id }); const la = lastAud(); ck(s === 200 && !j.same && cnt('sso:q:') === 0 && meta('sso:l:u:' + U2.id).h === q.id && meta('sso:l:s:' + q.id).how === 'adm' && la.act === 'sso_link' && la.tgt === 'adm u2' && la.uid === MK.id, 'G05 관리자 승인 → 두 방향 연결 · 요청 삭제 · 감사 기록', [j, la]);
  w = writes(); [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: q.id, uid: U2.id }); ck(s === 200 && j.same === 1 && writes() === w, 'G06 같은 요청을 두 번 승인: 두 번째는 아무것도 변경하지 않음', j);
  [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: q.id, uid: U3.id }); ck(s === 409, 'G07 처리된 요청을 다른 직원에게 승인 → 거절', j);
  const r2 = await login(S, { sub: 'sub-duri', email: 'duri@corp.test' }); ck(r2.loc === '/' && await me(S) === 200, 'G08 승인 후에는 로그인');
  // 확인되지 않은 전자우편 · 문자열 "true"
  for (const [nm, ev] of [['G09 email_verified 문자열 "true"', 'true'], ['G10 email_verified 없음', undefined], ['G11 email_verified 거짓', false]]) { await allow([U3.id]); const rr = await login(B(), { sub: 'sub-sena', email: 'sena@corp.test', email_verified: ev }), Q = sq.prepare(`SELECT v FROM meta WHERE k >= 'sso:q:' AND k < 'sso:q;'`).get(); ck(rr.loc === '/?sso=wait' && lastAud().tgt === 'unverified' && !meta('sso:l:u:' + U3.id) && Q && JSON.parse(Q.v).unv === 1 && meta('sso:a:' + U3.id), nm + ': 사전 배정이 있어도 자동 연결 안 함', rr.loc); }
  [, L] = await call(MK, 'GET', 'admin/sso'); const q3 = L.reqs[0]; ck(L.reqs.length === 1 && q3.unv === 1 && !q3.cand && L.pre.includes(U3.id), 'G12 관리자 목록: 미확인 요청 1건 · 사전 배정 표시', L.reqs);
  [s, j] = await call(MK, 'POST', 'admin/sso/reject', { id: q3.id }); ck(s === 200 && cnt('sso:q:') === 0 && lastAud().act === 'sso_req_rej', 'G13 요청 반려');
  // 직원 2명이 같은 전자우편
  const U4 = await mkUser('u4', '최사랑', 'twin@corp.test'), U5 = await mkUser('u5', '정오성', 'TWIN@corp.test'); await allow([U4.id, U5.id]);
  let rr = await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' }); [, L] = await call(MK, 'GET', 'admin/sso'); ck(rr.loc === '/?sso=multi' && lastAud().tgt === 'multi' && L.reqs.length === 1 && L.reqs[0].n === 2 && !L.reqs[0].cand && cnt('sso:l:') === 4, 'G14 같은 전자우편의 직원이 2명이면 거절하고 관리자 안내', [rr.loc, L.reqs]);
  [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: L.reqs[0].id, uid: U4.id }); rr = await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' }); ck(s === 200 && rr.loc === '/' && meta('sso:l:u:' + U4.id), 'G15 관리자가 직원을 선택해 승인하면 연결');
  // 직원이 없는 직원
  rr = await login(B(), { sub: 'sub-none', email: 'nobody@corp.test' }); [, L] = await call(MK, 'GET', 'admin/sso'); const qn = L.reqs.find(x => x.email === 'nobody@corp.test'); ck(rr.loc === '/?sso=wait' && lastAud().tgt === 'nouser' && qn && qn.n === 0 && n1(`SELECT COUNT(*) n FROM users WHERE email='nobody@corp.test'`) === 0, 'G16 직원 계정이 없는 사람: 거절(자동 생성 없음) + 요청', qn);
  // 이미 다른 주체와 연결된 직원에게 승인 → 거절(양방향 유일)
  const snap = () => JSON.stringify(sq.prepare(`SELECT k, v FROM meta WHERE k >= 'sso' AND k < 'ssp' ORDER BY k`).all()) + audN('sso_link'), sn0 = snap(); [s, j] = await call(MK, 'POST', 'admin/sso/approve', { id: qn.id, uid: U1.id }); ck(s === 409 && snap() === sn0 && meta('sso:l:u:' + U1.id) && cnt('sso:q:') === 1, 'G17 이미 연결된 직원에게 다른 주체를 승인: 거절 · 연결 · 요청 · 감사 기록 그대로(묶음 원복)', [s, j]);
  await call(MK, 'POST', 'admin/sso/reject', { id: qn.id });
  // 3.150.3 연결 요청 상한(200건): 신규 직원은 「접수할 수 없음」(승인 대기 아님), 이미 요청자는 그대로
  { const q0 = cnt('sso:q:'), rf = await login(B(), { sub: 'sub-full-a', email: 'fulla@corp.test' }), ins = sq.prepare(`INSERT INTO meta(k, v) VALUES(?, ?)`); for (let i = cnt('sso:q:'); i < 200; i++) ins.run('sso:q:' + String(i).padStart(64, 'e'), JSON.stringify({ co: 'x', sub6: 'pad', email: 'pad' + i + '@corp.test', t: 1 }));
    const r2 = await login(B(), { sub: 'sub-full-b', email: 'fullb@corp.test' }), la = lastAud(), r3 = await login(B(), { sub: 'sub-full-a', email: 'fulla@corp.test' }), [, Lf] = await call(MK, 'GET', 'admin/sso');
    ck(q0 === 0 && rf.loc === '/?sso=wait' && r2.loc === '/?sso=full' && la.tgt === 'reqfull' && r3.loc === '/?sso=wait' && cnt('sso:q:') === 200 && Lf.reqs.length === 200 && Lf.reqMax === 200 && !Lf.reqs.some(x => x.email === 'fullb@corp.test'), 'G17a 연결 요청 200건이 차면 신규 직원은 「접수할 수 없음」 · 이미 요청자는 그대로 · 관리자 목록 200건', [q0, rf.loc, r2.loc, la, r3.loc, cnt('sso:q:')]);
    sq.prepare(`DELETE FROM meta WHERE k >= 'sso:q:' AND k < 'sso:q;'`).run(); }
  // 사전 배정 경로의 충돌: 직원 쪽 연결만 이미 있음
  sq.prepare(`INSERT INTO meta(k, v) VALUES(?, ?)`).run('sso:l:u:' + U5.id, JSON.stringify({ h: 'f'.repeat(64), t: 1 })); sq.prepare(`UPDATE users SET email='five@corp.test' WHERE id=?`).run(U5.id); sq.prepare(`INSERT INTO meta(k, v) VALUES(?, ?) ON CONFLICT(k) DO NOTHING`).run('sso:a:' + U5.id, '{"t":1}');
  rr = await login(B(), { sub: 'sub-five', email: 'five@corp.test' }); ck(rr.loc === '/?sso=err' && lastAud().tgt === 'conflict' && meta('sso:l:u:' + U5.id).h === 'f'.repeat(64) && n1(`SELECT COUNT(*) n FROM meta WHERE k >= 'sso:l:s:' AND k < 'sso:l:s;' AND json_extract(v,'$.uid')=?`, U5.id) === 0 && sessN(U5.id) === 1, 'G18 한쪽(직원 → 주체) 기록만 남은 직원: 연결하지 않고 거절 · 기존 기록 그대로', [rr.loc, lastAud()]);
  [, L] = await call(MK, 'GET', 'admin/sso'); ck(L.links.some(x => x.uid === U5.id && x.half === 1), 'G19 관리자 목록에 「확인 필요」(한쪽만 남음)로 표시');
  // 반대쪽만 남음(주체 → 직원)
  const h2 = meta('sso:l:u:' + U2.id).h; sq.prepare(`DELETE FROM meta WHERE k=?`).run('sso:l:u:' + U2.id); rr = await login(B(), { sub: 'sub-duri', email: 'duri@corp.test' }); [, L] = await call(MK, 'GET', 'admin/sso');
  ck(rr.loc === '/?sso=err' && lastAud().tgt === 'half' && L.links.some(x => x.uid === U2.id && x.half === 1) && meta('sso:l:s:' + h2), 'G20 한쪽(주체 → 직원) 기록만 남으면 로그인 거절 · 자동으로 수정하지 않음', lastAud());
  // 연결 해제 → 세션 종료
  ck(await me(S) === 200, 'G21a 해제 전에는 세션이 살아 있음'); [s, j] = await call(MK, 'POST', 'admin/sso/unlink', { uid: U2.id }); ck(s === 200 && j.n === 1 && !meta('sso:l:s:' + h2) && sessN(U2.id) === 0 && await me(S) === 401 && await me(U2) === 401 && lastAud().act === 'sso_unlink', 'G21 연결 해제: 기록 삭제 + 그 직원의 세션 모두 종료(바로 401)', j);
  [s, j] = await call(MK, 'POST', 'admin/sso/unlink', { uid: U5.id }); ck(s === 200 && !meta('sso:l:u:' + U5.id), 'G22 한쪽만 남은 기록도 해제으로 정리');
  // 퇴직 · 가상 · 봇
  sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(U4.id); rr = await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' }); const a1 = lastAud().tgt; sq.prepare(`UPDATE users SET del=0, demo=1 WHERE id=?`).run(U4.id); const rr2 = await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' }); sq.prepare(`UPDATE users SET demo=0, bot=1 WHERE id=?`).run(U4.id); const rr3 = await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' }); sq.prepare(`UPDATE users SET bot=0 WHERE id=?`).run(U4.id);
  ck(rr.loc === '/?sso=err' && a1 === 'user' && rr2.loc === '/?sso=err' && rr3.loc === '/?sso=err' && (await login(B(), { sub: 'sub-twin', email: 'twin@corp.test' })).loc === '/', 'G23 연결되어 있어도 퇴직 · 가상 · 봇 계정은 로그인 거절(되돌리면 통과)', [rr.loc, rr2.loc, rr3.loc]);
  // 사전 배정 조건
  [s, j] = await allow([U1.id, U4.id, 'nope', MK.id]); ck(j.n === 1 && meta('sso:a:' + MK.id) && !meta('sso:a:' + U1.id), 'G24 사전 배정: 이미 연결된 직원 · 없는 직원은 빠짐', j); [s, j] = await allow([MK.id], 0); ck(j.n === 1 && !meta('sso:a:' + MK.id), 'G25 사전 배정 취소');
  ck((await allow([]))[0] === 400 && (await allow(Array.from({ length: 501 }, (_, i) => 'x' + i)))[0] === 400 && (await call(MK, 'POST', 'admin/sso/approve', { id: 'zz', uid: U1.id }))[0] === 400, 'G26 입력 형식');
  ck((await call(U1, 'GET', 'admin/sso'))[0] === 404 && (await call(U1, 'POST', 'admin/sso/unlink', { uid: U1.id }))[0] === 404 && (await call(B(), 'GET', 'admin/sso'))[0] === 401, 'G27 관리자가 아니면 연결 관리에 닿지 않음');
  // 승인과 반려가 동시에: 둘 중 하나만
  { const U8 = await mkUser('u8', '동시팔', 'eight@corp.test'); await login(B(), { sub: 'sub-eight', email: 'eight@corp.test' }); const [, L8] = await call(MK, 'GET', 'admin/sso'), q8 = L8.reqs.find(x => x.email === 'eight@corp.test'), rj0 = audN('sso_req_rej');
    const [ra, rr8] = await Promise.all([call(MK, 'POST', 'admin/sso/approve', { id: q8.id, uid: U8.id }), call(MK, 'POST', 'admin/sso/reject', { id: q8.id })]), linked = !!meta('sso:l:u:' + U8.id), rej = audN('sso_req_rej') > rj0;
    ck(linked !== rej && (ra[0] === 200) === linked && !!meta('sso:l:s:' + q8.id) === linked, 'G29 같은 요청의 승인과 반려가 동시에 오면 하나만 반영(반려되면 연결 없음)', [ra[0], rr8[0], linked, rej]); if (linked) await call(MK, 'POST', 'admin/sso/unlink', { uid: U8.id }); }
  // 연결 요청 200건 한도
  const base = cnt('sso:q:'); for (let i = 0; i < 205; i++) sq.prepare(`INSERT INTO meta(k, v) SELECT ?, '{}' WHERE (SELECT COUNT(*) FROM meta WHERE k >= 'sso:q:' AND k < 'sso:q;') < 199`).run('sso:q:' + String(i).padStart(64, '0'));
  await login(B(), { sub: 'sub-x1', email: 'x1@corp.test' }); const c1 = cnt('sso:q:'); await login(B(), { sub: 'sub-x2', email: 'x2@corp.test' }); ck(c1 === 200 && cnt('sso:q:') === 200, 'G28 연결 요청은 200건까지', [base, c1, cnt('sso:q:')]); sq.prepare(`DELETE FROM meta WHERE k >= 'sso:q:' AND k < 'sso:q;'`).run();
}
/* ── 8. 여러 탭 · 취소 · 한도 ── */
{ const S = B(), s1 = await start(S), s2 = await start(S), a1 = IDP.authorize(s1.loc, { sub: 'sub-hana' }), a2 = IDP.authorize(s2.loc, { sub: 'sub-hana' }), r2 = await cb(S, a2), r1 = await cb(S, a1);
  ck(r1.loc === '/' && r2.loc === '/' && a1.state.slice(0, 8) !== a2.state.slice(0, 8), 'H01 두 탭이 동시에 시작해도 둘 다 정상 로그인(순서 무관)', [r1.loc, r2.loc]);
  const S2 = B(), t1 = await start(S2), t2 = await start(S2), b1 = IDP.authorize(t1.loc, { sub: 'sub-hana' }), b2 = IDP.authorize(t2.loc, { sub: 'sub-hana' }), c1 = await cb(S2, { error: 'access_denied', state: b1.state }), c2 = await cb(S2, b2);
  ck(c1.loc === '/?sso=cancel' && lastAud().act === 'sso_ok' && c2.loc === '/' && !S2.jar.has('gsso_' + b1.state.slice(0, 8)), 'H02 한 탭에서 취소해도 다른 탭의 시도는 그대로', [c1.loc, c2.loc]);
  const S3 = B(), u1 = await start(S3), u2 = await start(S3), d1 = IDP.authorize(u1.loc, { sub: 'sub-hana' }), d2 = IDP.authorize(u2.loc, { sub: 'sub-hana' }), e1 = await cb(S3, { error: 'server_error', error_description: 'x', state: d1.state }), e1b = await cb(S3, d1), e2 = await cb(S3, d2);
  ck(e1.loc === '/?sso=err' && e1b.loc === '/?sso=retry' && e2.loc === '/', 'H03 IdP 오류로 돌아온 시도만 끝 · 다른 탭 유지', [e1.loc, e1b.loc, e2.loc]);
  const w = writes(), e3 = await cb(B(), { error: 'access_denied', state: d2.state }); ck(e3.loc === '/?sso=retry' && writes() === w, 'H04 쿠키 없는 취소 요청은 아무것도 정리하지 않음');
  // 5 → 6탭
  const S4 = B(), A = []; for (let i = 0; i < 6; i++) { const s = await start(S4); A.push(IDP.authorize(s.loc, { sub: 'sub-hana' })); await new Promise(r => setTimeout(r, 3)); }
  const bh = sq.prepare(`SELECT json_extract(v,'$.b') b, COUNT(*) n FROM meta WHERE k >= 'ssox:r:' AND k < 'ssox:r;' GROUP BY 1 ORDER BY n DESC LIMIT 1`).get(), f1 = await cb(S4, A[0]), rest = []; for (const a of A.slice(1)) rest.push((await cb(S4, a)).loc);
  ck(bh.n === 5 && f1.loc === '/?sso=retry' && rest.every(x => x === '/'), 'H05 한 브라우저 5개까지: 여섯 번째를 시작하면 가장 오래된 시도만 서버에서 정리', [bh.n, f1.loc, rest]);
  // 브라우저 20 → 21회
  const nl = () => n1(`SELECT COALESCE(SUM(json_extract(v,'$.n')),0) n FROM meta WHERE k GLOB 'ssox:n:*'`), nl0 = nl();
  const S5 = B('10.2.0.1'), L5 = []; for (let i = 0; i < 21; i++) L5.push((await start(S5)).loc); const other = await start(B('10.2.0.1'));
  const kept = sq.prepare(`SELECT COUNT(*) n FROM meta WHERE k GLOB 'ssox:r:*' AND 'ssox:c:b:' || json_extract(v,'$.b') IN
    (SELECT k FROM meta WHERE k GLOB 'ssox:c:b:*' AND json_extract(v,'$.n') = 21)`).get();
  ck(kept.n === 5, 'H06a 한도 거절은 이미 시작한 다섯 탭을 줄이지 않음');
  ck(L5.slice(0, 20).every(x => x.startsWith('https://idp.test/')) && L5[20] === '/?sso=limit' && other.loc.startsWith('https://idp.test/'), 'H06 한 브라우저 10분에 20번: 21번째는 「잠시 후 다시」 · 같은 주소의 다른 브라우저는 정상', L5[20]);
  const x22 = (await start(S5)).loc, kb = sq.prepare(`SELECT k, v FROM meta WHERE k >= 'ssox:c:b:' AND k < 'ssox:c:b;' ORDER BY json_extract(v,'$.n') DESC LIMIT 1`).get(); ck(x22 === '/?sso=limit' && JSON.parse(kb.v).n === 22, 'H07 거절된 시작도 횟수에 들어감(22)', kb.v);
  { const nk = sq.prepare(`SELECT k, v FROM meta WHERE k GLOB 'ssox:n:*'`).all(), [, La] = await call(MK, 'GET', 'admin/sso');
    ck(nl0 === 0 && nl() === 2 && nk.every(r => /^ssox:n:\d{4}-\d\d-\d\d$/.test(r.k) && Object.keys(JSON.parse(r.v)).sort().join() === 'exp,n'), 'H07a 한도로 거절된 시작만 날짜별로 셈(21 · 22번째 = 2) · 값은 횟수와 만료뿐(브라우저 · 주소 없음)', [nl0, nl(), nk]);
    ck(La.lim && La.lim.week === 2 && La.lim.day <= 2, 'H07b 관리자 목록에 한도 초과 횟수(오늘 · 최근 7일)', La.lim); }
  sq.prepare(`UPDATE meta SET v=json_set(v,'$.exp',?) WHERE k=?`).run(Date.now() - 1, kb.k); ck((await start(S5)).loc.startsWith('https://idp.test/') && JSON.parse(sq.prepare(`SELECT v FROM meta WHERE k=?`).get(kb.k).v).n === 1, 'H08 10분 창이 지나면 1부터 다시');
  // 주소 300 → 301회(브라우저는 모두 다름)
  let ok300 = 0; for (let i = 0; i < 298; i++) { const s = await start({ jar: new Map(), ip: '10.2.0.1' }); if (s.loc.startsWith('https://idp.test/')) ok300++; }   // 위에서 같은 주소로 이미 24번(H06 21 + 다른 브라우저 1 + H07 1 + H08 1)
  const ki = sq.prepare(`SELECT v FROM meta WHERE k >= 'ssox:c:i:' AND k < 'ssox:c:i;' ORDER BY json_extract(v,'$.n') DESC LIMIT 1`).get(), n300 = JSON.parse(ki.v).n;
  ck(n300 === 322, '(주소 횟수 ' + n300 + ')');
}
{ sq.prepare(`DELETE FROM meta WHERE k >= 'ssox:' AND k < 'ssox;'`).run(); const ip = '10.3.0.7', L = []; for (let i = 0; i < 301; i++) L.push((await start({ jar: new Map(), ip })).loc); const o2 = await start({ jar: new Map(), ip: '10.3.0.8' });
  ck(L.slice(0, 300).every(x => x.startsWith('https://idp.test/')) && L[300] === '/?sso=limit' && o2.loc.startsWith('https://idp.test/') && cnt('ssox:r:') === 301, 'H09 같은 주소 10분에 300번(브라우저가 모두 달라도): 301번째는 거절 · 다른 주소는 정상', [L[300], cnt('ssox:r:')]);
  // 전체 1,000건
  sq.prepare(`DELETE FROM meta WHERE k >= 'ssox:' AND k < 'ssox;'`).run(); const ins = sq.prepare(`INSERT INTO meta(k, v) VALUES(?, ?)`); for (let i = 0; i < 999; i++) ins.run('ssox:r:' + String(i).padStart(64, 'a'), JSON.stringify({ co: 'vela-test', b: 'b' + i, t: Date.now(), exp: Date.now() + 600e3 }));
  const two = await Promise.all([start({ jar: new Map(), ip: '10.4.0.1' }), start({ jar: new Map(), ip: '10.4.0.2' })]), okN = two.filter(x => x.loc.startsWith('https://idp.test/')).length;
  ck(okN === 1 && two.some(x => x.loc === '/?sso=limit') && cnt('ssox:r:') === 1000, 'H10 진행 중 999건에서 두 시작이 동시에: 하나만 들어감(전체 1,000건)', [two.map(x => x.loc.slice(0, 20)), cnt('ssox:r:')]);
  ck((await call(null, 'GET', 'cfg'))[1].on === true && (await call(B(), 'POST', 'login', { lid: 'u1', pw: U1.pw }))[0] === 200, 'H11 한도에 걸려도 비밀번호 로그인은 그대로');
  // 만료 51건
  sq.prepare(`DELETE FROM meta WHERE k >= 'ssox:' AND k < 'ssox;'`).run(); for (let i = 0; i < 51; i++) ins.run('ssox:r:' + String(i).padStart(64, 'b'), JSON.stringify({ co: 'vela-test', b: 'x', t: 1, exp: Date.now() - 1000 }));
  await start(B()); const left1 = n1(`SELECT COUNT(*) n FROM meta WHERE k >= 'ssox:r:' AND k < 'ssox:r;' AND json_extract(v,'$.exp') < ?`, Date.now()); await start(B()); const left2 = n1(`SELECT COUNT(*) n FROM meta WHERE k >= 'ssox:r:' AND k < 'ssox:r;' AND json_extract(v,'$.exp') < ?`, Date.now());
  ck(left1 === 1 && left2 === 0, 'H12 만료 51건: 1회 50행까지 정리 · 다음 시작에서 나머지', [left1, left2]);
  ck(cnt('sso:l:') > 0 && n1(`SELECT COUNT(*) n FROM meta WHERE k IN ('cv','ipsalt')`) === 2, 'H13 정리는 만료가 있는 기록만(연결 · 다른 meta는 그대로)');
}
/* ── 9. 2단계 인증 ── */
{ const U6 = await mkUser('u6', '한여섯', 'six@corp.test'); await tfOn(U6); await allow([U6.id]);
  const S = B(), n0 = sessN(U6.id), r = await login(S, { sub: 'sub-six', email: 'six@corp.test' }), P = sq.prepare(`SELECT k, v FROM meta WHERE k >= 'ssox:p:' AND k < 'ssox:p;'`).all();
  ck(r.loc === '/?sso=2fa' && !S.jar.has('gs') && sessN(U6.id) === n0 && await me(S) === 401 && P.length === 1 && /^[0-9a-f]{64}$/.test(S.jar.get('gsso_p') || '') && !P[0].k.includes(S.jar.get('gsso_p')) && audN('sso_ok') === n1(`SELECT COUNT(*) n FROM audit WHERE act='sso_ok' AND tgt<>'u6'`), 'I01 2단계 인증이 켜진 직원: 코드를 확인하기 전에는 세션 없음(인증 대기 5분)', r.loc);
  let [s, j] = await call(S, 'POST', 'sso/tf', { code: '000000' }); ck(s === 401 && !j.gone && sessN(U6.id) === n0 && JSON.parse(sq.prepare(`SELECT v FROM meta WHERE k=?`).get(P[0].k).v).n === 1 && lastAud().act === 'tf_fail', 'I02 틀린 코드: 거절 · 시도 횟수 +1', j);
  [s, j] = await call(S, 'POST', 'sso/tf', {}); ck(s === 400, 'I03 코드 없음');
  ck((await raw(S, 'POST', 'sso/tf', { code: '1' }, { 'X-G': '' })).status === 403, 'I04 표시 머리글 없는 요청은 거절(요청 위조 방지)');
  const t0 = Date.now(); [s, j] = await call(S, 'POST', 'sso/tf', { code: freshCode(U6) }); const se = sq.prepare(`SELECT * FROM sessions WHERE uid=? AND keep=2`).get(U6.id);
  ck(s === 200 && j.ok && j.me.lid === 'u6' && j.to === '/' && S.jar.has('gs') && !S.jar.has('gsso_p') && await me(S) === 200 && cnt('ssox:p:') === 0 && se && Math.abs(se.abs_exp - t0 - 12 * 3600e3) < 5000 && lastAud().act === 'sso_ok', 'I05 맞는 코드 → 그때 세션(12시간) · 인증 대기 소비', j);
  // 인증 대기 재사용
  const S2 = B(), r2 = await login(S2, { sub: 'sub-six' }), pt = S2.jar.get('gsso_p'); [s, j] = await call(S2, 'POST', 'sso/tf', { code: freshCode(U6) }); const S2b = B(); S2b.jar.set('gsso_p', pt); const [s2, j2] = await call(S2b, 'POST', 'sso/tf', { code: freshCode(U6) });
  ck(s === 200 && s2 === 401 && j2.gone === 1, 'I06 쓴 인증 대기는 다시 못 씀', j2);
  // 취소
  const S3 = B(); await login(S3, { sub: 'sub-six' }); const pt3 = S3.jar.get('gsso_p'); [s, j] = await call(S3, 'POST', 'sso/tf/cancel', {}); const S3b = B(); S3b.jar.set('gsso_p', pt3); const [s3, j3] = await call(S3b, 'POST', 'sso/tf', { code: freshCode(U6) });
  ck(s === 200 && !S3.jar.has('gsso_p') && cnt('ssox:p:') === 0 && s3 === 401 && j3.gone === 1 && await me(S3) === 401, 'I07 취소하면 세션 없이 끝 · 그 인증 대기는 못 씀');
  // 만료
  const S4 = B(); await login(S4, { sub: 'sub-six' }); sq.prepare(`UPDATE meta SET v=json_set(v,'$.exp',?) WHERE k >= 'ssox:p:' AND k < 'ssox:p;'`).run(Date.now() - 1); [s, j] = await call(S4, 'POST', 'sso/tf', { code: freshCode(U6) }); ck(s === 401 && j.gone === 1 && cnt('ssox:p:') === 0 && await me(S4) === 401, 'I08 5분이 지난 인증 대기는 거절');
  // 복구 코드
  const S5 = B(); await login(S5, { sub: 'sub-six' }); [s, j] = await call(S5, 'POST', 'sso/tf', { code: U6.rc[0] }); ck(s === 200 && n1(`SELECT COUNT(*) n FROM audit WHERE act='tf_rc_use' AND uid=?`, U6.id) === 1, 'I09 복구 코드로도 통과(감사 기록)'); const S5b = B(); await login(S5b, { sub: 'sub-six' }); [s, j] = await call(S5b, 'POST', 'sso/tf', { code: U6.rc[0] }); ck(s === 401, 'I10 쓴 복구 코드는 다시 못 씀');
  await call(S5b, 'POST', 'sso/tf/cancel', {}); sq.prepare(`DELETE FROM auth_fail`).run();
  // 5번 틀림
  const S6 = B(); await login(S6, { sub: 'sub-six' }); const st = []; for (let i = 0; i < 5; i++) { sq.prepare(`UPDATE auth_fail SET until=0`).run(); const [a, b] = await call(S6, 'POST', 'sso/tf', { code: '11111' + i }); st.push(a + (b.gone ? 'g' : '')); } sq.prepare(`UPDATE auth_fail SET until=0`).run(); [s, j] = await call(S6, 'POST', 'sso/tf', { code: freshCode(U6) });
  ck(st.join() === '401,401,401,401,401g' && s === 401 && j.gone === 1 && cnt('ssox:p:') === 0, 'I11 한 인증 대기에서 5번 틀리면 끝(다시 로그인)', st);
  sq.prepare(`DELETE FROM auth_fail`).run(); const S7 = B(); await login(S7, { sub: 'sub-six' }); for (let i = 0; i < 5; i++) await call(S7, 'POST', 'sso/tf', { code: '22222' + i }); const S8 = B(); await login(S8, { sub: 'sub-six' }); [s, j] = await call(S8, 'POST', 'sso/tf', { code: freshCode(U6) });
  ck(s === 429 && j.wait > 0, 'I12 틀린 코드가 쌓이면 비밀번호 로그인과 같은 잠금(잠긴 동안 맞는 코드도 대기)', j); sq.prepare(`DELETE FROM auth_fail`).run(); await call(S8, 'POST', 'sso/tf/cancel', {});
  // Garrula 복귀
  const S9 = B(), r9 = await login(S9, { sub: 'sub-six' }, {}, '/garrula/'); [s, j] = await call(S9, 'POST', 'sso/tf', { code: freshCode(U6) }); ck(r9.loc === '/garrula/?sso=2fa' && j.to === '/garrula/', 'I13 Garrula에서 시작하면 Garrula로 돌아감', [r9.loc, j.to]);
  // 인증 대기 중 연결 해제 · 퇴직
  const S10 = B(); await login(S10, { sub: 'sub-six' }); await call(MK, 'POST', 'admin/sso/unlink', { uid: U6.id }); [s, j] = await call(S10, 'POST', 'sso/tf', { code: freshCode(U6) }); ck(s === 401 && j.gone === 1 && sessN(U6.id) === 0, 'I14 인증 대기 중 연결이 해제되면 세션을 만들지 않음', j);
  await allow([U6.id]); const S13 = B(); await login(S13, { sub: 'sub-six', email: 'six@corp.test' }); const hk = meta('sso:l:u:' + U6.id); sq.prepare(`DELETE FROM meta WHERE k=?`).run('sso:l:u:' + U6.id); const n13 = sessN(U6.id); [s, j] = await call(S13, 'POST', 'sso/tf', { code: freshCode(U6) });
  ck(s === 401 && j.gone === 1 && sessN(U6.id) === n13 && await me(S13) === 401, 'I18 코드가 맞아도 세션을 만드는 순간 연결(두 방향)이 온전하지 않으면 만들지 않음', j); sq.prepare(`INSERT INTO meta(k, v) VALUES(?, ?)`).run('sso:l:u:' + U6.id, JSON.stringify(hk));
  // SSO_MFA_TRUST
  env.SSO_MFA_TRUST = '1'; const S11 = B(), r11 = await login(S11, { sub: 'sub-six', email: 'six@corp.test' }); delete env.SSO_MFA_TRUST; ck(r11.loc === '/' && await me(S11) === 200 && cnt('ssox:p:') === 0, 'I15 SSO_MFA_TRUST=1이면 Works 2단계 인증 생략', r11.loc);
  const S12 = B(), r12 = await login(S12, { sub: 'sub-six' }); ck(r12.loc === '/?sso=2fa', 'I16 기본(0)은 생략하지 않음'); sq.prepare(`UPDATE users SET del=1 WHERE id=?`).run(U6.id); [s, j] = await call(S12, 'POST', 'sso/tf', { code: freshCode(U6) }); sq.prepare(`UPDATE users SET del=0 WHERE id=?`).run(U6.id); ck(s === 401 && j.gone === 1, 'I17 인증 대기 중 퇴직 처리되면 거절');
}
/* ── 10. 세션 수명 · 임시 비밀번호 ── */
{ const S = B(); await login(S, { sub: 'sub-hana' }); const th = sq.prepare(`SELECT th FROM sessions WHERE uid=? AND keep=2 ORDER BY t DESC, rowid DESC LIMIT 1`).get(U1.id).th;
  sq.prepare(`UPDATE sessions SET u=u-600000, exp=? WHERE th=?`).run(Date.now() + 1000, th); await me(S); const a = sq.prepare(`SELECT exp, abs_exp FROM sessions WHERE th=?`).get(th); ck(a.exp <= a.abs_exp && a.exp > Date.now() + 3600e3, 'J01 쓰는 동안 연장되어도 고정 만료(12시간)를 넘지 않음', a);
  sq.prepare(`UPDATE sessions SET abs_exp=?, exp=? WHERE th=?`).run(Date.now() - 1, Date.now() + 3600e3, th); ck(await me(S) === 401 && !sq.prepare(`SELECT 1 x FROM sessions WHERE th=?`).get(th), 'J02 12시간이 지나면 세션 종료');
  const U7 = await mkUser('u7', '임시칠', 'seven@corp.test', false); await allow([U7.id]); const S2 = B(), r = await login(S2, { sub: 'sub-seven', email: 'seven@corp.test' }), [s1, j1] = await call(S2, 'GET', 'me'), [s2] = await call(S2, 'GET', 'sync'), P = B(), [, jp1] = await call(P, 'POST', 'login', { lid: 'u7', pw: U7.tmp }), [s3] = await call(P, 'GET', 'sync');
  ck(r.loc === '/' && s1 === 200 && j1.me.must_change === 0 && s2 === 200 && jp1.me.must_change === 1 && s3 === 403, 'J03 임시 비밀번호 상태의 직원: 통합 로그인은 바로 사용 · 비밀번호 로그인은 지금처럼 변경 요구', [s1, j1.me && j1.me.must_change, s2, s3]);
  const [so] = await call(S2, 'POST', 'logout', {}); ck(so === 200 && await me(S2) === 401, 'J04 로그아웃은 Works 세션만 종료');
}
/* ── 11. 기록에 남지 않는 것 ── */
{ const all = sq.prepare(`SELECT act, tgt FROM audit WHERE act LIKE 'sso_%'`).all(), txt = JSON.stringify(all); ck(all.length > 50 && !/@|eyJ|corp\.test|sub-/.test(txt) && all.every(x => x.tgt.length <= 40), 'K01 감사 기록에는 결과 구분값만(전자우편 · 토큰 · 주체 없음) — ' + all.length + '행', [...new Set(all.map(x => x.tgt))].slice(0, 40));
  const m2 = JSON.stringify(sq.prepare(`SELECT k, v FROM meta WHERE k >= 'sso' AND k < 'ssp'`).all()); ck(!m2.includes(IDP.secret) && !/eyJ[A-Za-z0-9_-]{10,}\./.test(m2), 'K02 저장소에 앱 비밀 값 · 토큰이 남지 않음');
  const [, ex] = await call(MK, 'GET', 'admin/export'); ck(!JSON.stringify(ex).includes('sso:l:'), 'K03 회사 자료 내보내기에 연결 기록이 들어가지 않음(meta 제외)');
  ck(Number(n1(`SELECT v n FROM meta WHERE k='ver'`)) === 45, 'K04 표 판은 그대로(35)');
}
/* ── 12. 시연 서버 사본 ── */
{ const demo = path.join(ROOT, 'dist', 'web', 'assets', 'demo', 'srv.mjs'); if (fs.existsSync(demo)) { const t2 = '/tmp/garrula_sso_demo_' + process.pid + '.mjs'; fs.writeFileSync(t2, fs.readFileSync(demo, 'utf8')); const D = await import(t2), sq2 = new DatabaseSync(':memory:');
    class S2 { constructor(sql, a) { this.sql = sql; this.args = a || []; } bind(...a) { return new S2(this.sql, norm(a)); } async first() { const r = sq2.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; } async all() { return { results: sq2.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; } async run() { const r = sq2.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
    const env2 = Object.assign({}, ENV0, { GDB: { prepare: s => new S2(s), async batch(l) { const o = []; for (const s of l) o.push(await s.run()); return o; } } }), rq = p => D.onRequest({ request: new Request(O + '/api/g/' + p), env: env2, waitUntil: () => { } });
    const c = await (await rq('cfg')).json(), s = await rq('sso/start'); ck(c.ok && c.on === true && c.sso === 0 && s.status === 404 && fs.readFileSync(demo, 'utf8').includes('const SSO_DEMO_OFF = true;'), 'L01 시연 서버 사본: 단독으로 뜨고, 환경 값이 있어도 통합 로그인은 꺼짐', c); fs.unlinkSync(t2); }
  else ck(false, 'L01 시연 서버 사본이 없음(python3 build.py 먼저)');
  const src = fs.readFileSync(FN, 'utf8'), lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'vendor', 'jose.lock.json'), 'utf8')), mm = /\/\* >>> 넣은 파일: server\/vendor\/(jose-[0-9.]+\.iife\.js)[^\n]*\*\/\n([\s\S]*?)\n\/\* <<< 넣은 파일 끝 \*\//.exec(src), sha = x => crypto.createHash('sha256').update(x).digest('hex');
  ck(mm && mm[1] === lock.bundle && sha(mm[2] + '\n') === lock.bundle_sha256 && sha(fs.readFileSync(path.join(ROOT, 'server', 'vendor', lock.bundle))) === lock.bundle_sha256 && lock.version === '6.3.1' && /The MIT License/.test(mm[2]) && !/\bfetch\(/.test(mm[2]), 'L02 서버 파일 안의 jose 구간 = 고정한 사본(판 6.3.1 · 지문 일치 · MIT 고지 · 네트워크 호출 없음)');
  ck(!/^\s*import\s|^\s*export\s+(?!async function (?:onRequest|gate)\b)/m.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'L03 서버는 한 파일(다른 파일을 불러오지 않음)');
}
try { fs.unlinkSync(tmp); } catch (e) { }
console.log(`\n== gapi_sso: ${OKN} 통과 · ${BAD.length} 실패` + (BAD.length ? '\n' + BAD.join('\n') : ''));
process.exit(BAD.length ? 1 : 0);
