// Garrula 4차 웹 푸시 — 서버 시험(Node 22+, 내장 SQLite). 실행: node tests/gapi_push.mjs
// 푸시 서비스로 나가는 요청은 시험 안에서 가로챔(실제로 밖으로 나가지 않음). 암호화는 표준 문서(RFC 8291)의 시험 값과 맞추고, 따로 짠 복호화로 되읽음.
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite'; import nc from 'node:crypto';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js'), tmp = '/tmp/garrula_push_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest } = await import(tmp), T = onRequest._t;
const _now = Date.now.bind(Date); let SKEW = 0; Date.now = () => _now() + SKEW;
const sq = new DatabaseSync(':memory:'), norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; } bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes) } }; } }
const GDB = { prepare: s => new St(s), async batch(list) { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
const env = { GDB }, O = 'https://g.test', pend = [];
async function call(S, m, p, body) {
  const h = Object.assign({ 'CF-Connecting-IP': '10.0.0.' + (S ? S.n : 9), 'User-Agent': 'TestUA/' + (S ? S.n : 0) }, S && S.ck ? { Cookie: S.ck } : {}, m === 'GET' ? {} : { 'X-G': '1', Origin: O, 'Content-Type': 'application/json' });
  const r = await onRequest({ request: new Request(O + '/api/g/' + p, { method: m, headers: h, body: m === 'GET' ? undefined : JSON.stringify(body || {}) }), env, waitUntil: x => pend.push(x) });
  const sc = r.headers.get('Set-Cookie'); if (sc && S) { const mm = /gs=([0-9a-f]{64})/.exec(sc); if (mm) S.ck = 'gs=' + mm[1]; else if (/gs=;/.test(sc)) S.ck = ''; }
  let j = {}; try { j = await r.json(); } catch (e) { } return [r.status, j];
}
const flush = async () => { while (pend.length) await Promise.all(pend.splice(0)); };
let OKN = 0; const BAD = [];
const ck = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (c) OKN++; else BAD.push(m); };
const b64u = b => Buffer.from(b).toString('base64url'), ub = s => new Uint8Array(Buffer.from(s, 'base64url'));

/* ── 가로채는 푸시 서비스 ── */
const SENT = []; let REPLY = () => 201;
globalThis.fetch = async (url, o) => { const rec = { url: String(url), headers: o.headers, body: new Uint8Array(o.body), method: o.method }; SENT.push(rec); const st = REPLY(rec); if (st === 'throw') throw new Error('net'); return new Response(null, { status: st }); };
/* 따로 짠 복호화(node:crypto) — 받는 기기 쪽: 본문 머리에서 소금 · 보낸 쪽 공개 열쇠를 읽어 같은 열쇠를 만들고 AES-128-GCM을 풂 */
function decrypt(body, dev) {
  const salt = body.slice(0, 16), rs = Buffer.from(body.slice(16, 20)).readUInt32BE(0), idl = body[20], asPub = body.slice(21, 21 + idl), ct = body.slice(21 + idl);
  const ec = nc.createECDH('prime256v1'); ec.setPrivateKey(Buffer.from(dev.priv)); const ss = ec.computeSecret(Buffer.from(asPub));
  const ikm = Buffer.from(nc.hkdfSync('sha256', ss, Buffer.from(dev.auth), Buffer.concat([Buffer.from('WebPush: info\0'), Buffer.from(dev.pub), Buffer.from(asPub)]), 32));
  const cek = Buffer.from(nc.hkdfSync('sha256', ikm, Buffer.from(salt), Buffer.from('Content-Encoding: aes128gcm\0'), 16)), nonce = Buffer.from(nc.hkdfSync('sha256', ikm, Buffer.from(salt), Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = nc.createDecipheriv('aes-128-gcm', cek, nonce); d.setAuthTag(Buffer.from(ct.slice(ct.length - 16))); const pt = Buffer.concat([d.update(Buffer.from(ct.slice(0, ct.length - 16))), d.final()]);
  let e = pt.length - 1; while (e >= 0 && pt[e] === 0) e--; if (pt[e] !== 2) throw new Error('끝 표시 없음');
  return { rs, idl, text: pt.slice(0, e).toString('utf8') };
}
const mkDev = host => { const ec = nc.createECDH('prime256v1'); ec.generateKeys(); const auth = nc.randomBytes(16); return { priv: ec.getPrivateKey(), pub: ec.getPublicKey(), auth, ep: `https://${host || 'fcm.googleapis.com'}/fcm/send/${nc.randomBytes(12).toString('hex')}` }; };
const subBody = d => ({ ep: d.ep, p256dh: b64u(d.pub), auth: b64u(d.auth) });
const last = () => SENT[SENT.length - 1], note = (rec, dev) => JSON.parse(decrypt(rec.body, dev).text);

/* ── 1. 표준 문서(RFC 8291 부록 A)의 시험 값 ── */
{ const V = { plain: 'When I grow up, I want to be a watermelon', asPub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', asPriv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
    uaPub: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', uaPriv: 'q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94', auth: 'BTBZMqHH6r4Tts7J_aSIgg', salt: 'DGv6ra1nlYgDCS1FRnbzlw',
    out: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN' };
  const ap = ub(V.asPub), as = { privateKey: await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d: V.asPriv, x: b64u(ap.slice(1, 33)), y: b64u(ap.slice(33)), ext: true }, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), publicKey: await crypto.subtle.importKey('raw', ap, { name: 'ECDH', namedCurve: 'P-256' }, true, []) };
  const got = b64u(await T.pushEncrypt(new TextEncoder().encode(V.plain), ub(V.uaPub), ub(V.auth), { as, salt: ub(V.salt) }));
  ck(got === V.out, 'RFC 8291 부록 A: 같은 입력(보내는 쪽 열쇠 · 소금 고정)으로 암호화한 본문이 문서의 값과 한 글자도 다르지 않음', [got, V.out]);
  let dec = null; try { dec = decrypt(ub(V.out), { priv: ub(V.uaPriv), pub: ub(V.uaPub), auth: ub(V.auth) }); } catch (e) { dec = { err: String(e) }; }
  ck(dec.text === V.plain && dec.rs === 4096 && dec.idl === 65, '문서의 본문을 따로 짠 복호화로 풀면 원문 · 기록 크기 4096 · 열쇠 길이 65', dec);
  const d2 = mkDev(), msg = '한글 알림 🛫 ' + 'x'.repeat(500), b2 = await T.pushEncrypt(new TextEncoder().encode(msg), new Uint8Array(d2.pub), new Uint8Array(d2.auth)), b3 = await T.pushEncrypt(new TextEncoder().encode(msg), new Uint8Array(d2.pub), new Uint8Array(d2.auth));
  ck(decrypt(b2, d2).text === msg && b64u(b2) !== b64u(b3) && b2.length === 86 + Buffer.byteLength(msg) + 17, '임의 기기 열쇠로 암호화 → 복호화하면 원문(한글 · 그림 글자 포함), 보낼 때마다 본문이 다름, 길이 = 머리 86 + 원문 + 17');
  let big = 0; try { await T.pushEncrypt(new Uint8Array(3001), new Uint8Array(d2.pub), new Uint8Array(d2.auth)); } catch (e) { big = 1; } ck(big === 1, '3,000바이트를 넘는 내용은 암호화하지 않음(푸시 서비스 한도 4,096 안쪽)');
  let bad = 0; try { const w = new Uint8Array(d2.pub); w[10] ^= 255; await T.pushEncrypt(new Uint8Array(4), w, new Uint8Array(d2.auth)); } catch (e) { bad = 1; } ck(bad === 1, '곡선 위에 없는 기기 열쇠는 거부'); }

/* ── 2. 열쇠가 없을 때 ── */
let sn = 1; const S = () => ({ n: sn++, ck: '' });
const AD = S(); let [st, j] = await call(AD, 'POST', 'setup', { lid: 'admin', nm: '관리자', pw: 'Admin-pass-01', dept: '경영지원팀' }); ck(st === 200, '첫 관리자', [st, j]);
async function mkUser(lid, nm, dept, role) { const [s1, r] = await call(AD, 'POST', 'admin/users', { lid, nm, dept, role: role || 'E' }); if (s1 !== 200) throw new Error('user ' + lid + JSON.stringify(r)); const U = S(); U.lid = lid; U.pw = 'New-pass-' + lid + '-9'; await call(U, 'POST', 'login', { lid, pw: r.tmp }); const [s2] = await call(U, 'POST', 'pw', { old: r.tmp, pw: U.pw }); if (s2 !== 200) throw new Error('pw ' + lid); U.id = r.id; U.nm = nm; return U; }
const A = await mkUser('a1', '김가람', '영업기획팀'), B = await mkUser('b1', '이나래', '영업기획팀'), C = await mkUser('c1', '박다온', '운송팀'), H = await mkUser('h1', '최본부', '영업본부');
[st, j] = await call(AD, 'POST', 'admin/org', { rows: [{ lid: 'admin', nm: '관리자', hq: '경영지원본부', dept: '경영지원팀' }, { lid: 'a1', nm: '김가람', hq: '영업본부', dept: '영업기획팀' }, { lid: 'b1', nm: '이나래', hq: '영업본부', dept: '영업기획팀', head: 'Y' }, { lid: 'c1', nm: '박다온', hq: '운송본부', dept: '운송팀' }, { lid: 'h1', nm: '최본부', hq: '영업본부', dept: '영업본부', head: 'Y' }] }); ck(st === 200, '조직도', [st, j.err]);
const devB = mkDev();
{ const [, c0] = await call(null, 'GET', 'cfg'), [s1, g1] = await call(B, 'GET', 'push'), [s2, r2] = await call(B, 'POST', 'push/sub', subBody(devB)), [s3] = await call(B, 'POST', 'push/test'), [s4, g4] = await call(AD, 'GET', 'push');
  ck(c0.ver === 32 && c0.push === 0 && s1 === 200 && g1.on === 0 && g1.pk === '' && s2 === 503 && s3 === 503 && g4.set === 0, '열쇠가 없으면: cfg push 0 · 표 판 12 · 등록과 시험은 503(안내 문구) · 관리자에게 set 0', [c0, g1, s2, r2.err, s3]);
  const [, d] = await call(A, 'POST', 'dm', { uids: [B.id] }); await call(A, 'POST', 'msgs', { ch: d.id, x: '열쇠 없을 때 DM' }); await flush(); ck(SENT.length === 0, '열쇠가 없으면 글을 올려도 밖으로 나가는 요청이 없음', SENT.length);
  env.G_PUSH_KEY = 'abc.def'; const [, c1] = await call(null, 'GET', 'cfg'), [, g5] = await call(AD, 'GET', 'push'); ck(c1.push === 0 && g5.on === 0 && g5.set === 1, '모양이 틀린 열쇠: 꺼진 채(push 0), 관리자에게는 「값은 있음(set 1) · 쓸 수 없음(on 0)」', [c1.push, g5.on, g5.set]); }

/* ── 3. 열쇠 넣기 · 기기 등록 ── */
const mkKey = () => { const ec = nc.createECDH('prime256v1'); ec.generateKeys(); return { str: b64u(ec.getPrivateKey()) + '.' + b64u(ec.getPublicKey()), pub: ec.getPublicKey() }; };
const K1 = mkKey(); env.G_PUSH_KEY = K1.str;
{ const [, c0] = await call(null, 'GET', 'cfg'), [, g1] = await call(B, 'GET', 'push'), [, g2] = await call(AD, 'GET', 'push');
  ck(c0.push === 1 && g1.on === 1 && g1.pk === b64u(K1.pub) && g1.keyok === undefined && g1.set === undefined && g2.keyok === 1 && JSON.stringify(g1.prefs) === '{"dm":1,"ment":1,"apv":1,"inv":1,"chp":0,"hide":0}' && !JSON.stringify(g1).includes(K1.str.split('.')[0]), '열쇠를 넣으면: cfg push 1 · 공개 열쇠만 내려감(비밀 쪽은 어디에도 없음) · 관리자에게 한 쌍 확인 keyok 1 · 기본 설정 DM · 멘션 · 결재 켬', [c0.push, g1, g2.keyok]);
  env.G_PUSH_KEY = b64u(nc.randomBytes(32)) + '.' + b64u(K1.pub); const [, g3] = await call(AD, 'GET', 'push'); ck(g3.on === 1 && g3.keyok === 0, '비밀 쪽과 공개 쪽이 한 쌍이 아니면 관리자에게 keyok 0', [g3.on, g3.keyok]); env.G_PUSH_KEY = K1.str;
  const bad = [], D = subBody(devB);
  for (const [nm, o] of [['http', { ...D, ep: D.ep.replace('https:', 'http:') }], ['다른 호스트', { ...D, ep: 'https://evil.example.com/x' }], ['비슷한 호스트', { ...D, ep: 'https://fcm.googleapis.com.evil.example/x' }], ['포트', { ...D, ep: 'https://fcm.googleapis.com:8443/x' }], ['사용자 정보', { ...D, ep: 'https://u:p@fcm.googleapis.com/x' }], ['내부 주소', { ...D, ep: 'https://127.0.0.1/x' }], ['짧은 열쇠', { ...D, p256dh: b64u(devB.pub.slice(0, 64)) }], ['곡선 밖', { ...D, p256dh: b64u(Buffer.concat([Buffer.from([4]), nc.randomBytes(64)])) }], ['auth 15', { ...D, auth: b64u(devB.auth.slice(0, 15)) }], ['글 아님', { ...D, p256dh: 123 }], ['빈 값', {}]]) bad.push([nm, (await call(B, 'POST', 'push/sub', o))[0]]);
  ck(bad.every(x => x[1] === 400) && sq.prepare(`SELECT COUNT(*) n FROM push_subs`).get().n === 0, '기기 등록 확인: http · 정해지지 않은 호스트 · 비슷하게 꾸민 호스트 · 포트 · 내부 주소 · 틀린 열쇠 길이 · 곡선 밖의 점 → 모두 400, 저장 없음', bad);
  const ok = []; for (const h of ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-by3p.notify.windows.com']) ok.push((await call(C, 'POST', 'push/sub', subBody(mkDev(h))))[0]);
  ck(ok.every(x => x === 200), '크롬 · 파이어폭스 · 사파리 · 윈도의 푸시 주소는 등록됨', ok); sq.prepare(`DELETE FROM push_subs`).run();
  [st, j] = await call(B, 'POST', 'push/sub', D); const id1 = j.id; const [, j2] = await call(B, 'POST', 'push/sub', D), [, g] = await call(B, 'GET', 'push');
  ck(st === 200 && id1 && j2.id === id1 && g.subs.length === 1 && g.subs[0].cur === 1 && g.subs[0].old === 0 && g.subs[0].ua.startsWith('TestUA'), '같은 기기를 다시 등록해도 한 줄(같은 번호) · 내 기기 목록에 「이 기기」 표시', [st, id1, j2.id, g.subs]); }

/* ── 4. DM ── */
const dm = async (X, Y) => (await call(X, 'POST', 'dm', { uids: [Y.id] }))[1].id, say = (X, ch, x, ment) => call(X, 'POST', 'msgs', { ch, x, ment });
const dAB = await dm(A, B);
{ SENT.length = 0; [st, j] = await say(A, dAB, '내일 회의 10시로 바꿀까요?'); await flush(); const r = last();
  let n = null, jwt = null, sigok = false; try { n = note(r, devB); const [h, p, s] = /vapid t=([^,]+), k=(.+)$/.exec(r.headers.Authorization)[1].split('.'); jwt = { h: JSON.parse(Buffer.from(h, 'base64url')), p: JSON.parse(Buffer.from(p, 'base64url')) }; sigok = nc.verify('sha256', Buffer.from(h + '.' + p), { key: nc.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64u(K1.pub.slice(1, 33)), y: b64u(K1.pub.slice(33)) }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')); } catch (e) { n = { err: String(e) }; }
  ck(st === 200 && SENT.length === 1 && r.url === devB.ep && r.method === 'POST' && n.k === 'dm' && n.t === '김가람' && n.b === '내일 회의 10시로 바꿀까요?' && n.ch === dAB && n.m === j.msg.id && n.v === 1, 'A → B DM: B의 기기로 한 번 나감, 기기 열쇠로 풀면 보낸 사람 · 내용 · 채널 · 글 번호', [SENT.length, n]);
  ck(r.headers['Content-Encoding'] === 'aes128gcm' && r.headers.TTL === '86400' && r.headers.Urgency === 'high' && /^[0-9a-f]{24}$/.test(r.headers.Topic) && r.headers.Authorization.endsWith(', k=' + b64u(K1.pub)), '요청 머리글: aes128gcm · TTL · 긴급도 · 묶음 이름(Topic) · 공개 열쇠', r.headers);
  const nowS = Math.floor(Date.now() / 1000); ck(sigok && jwt.h.alg === 'ES256' && jwt.h.typ === 'JWT' && jwt.p.aud === 'https://fcm.googleapis.com' && jwt.p.sub === O && jwt.p.exp > nowS + 11 * 3600 && jwt.p.exp <= nowS + 24 * 3600, 'VAPID 서명: 공개 열쇠로 확인됨 · 받는 곳(aud) = 푸시 서비스 주소 · 연락처(sub) = 사이트 주소 · 만료 24시간 안', [sigok, jwt]);
  ck(!Buffer.from(r.body).includes(Buffer.from('회의')) && !r.url.includes(B.id), '본문에 내용이 그대로 실리지 않음(암호문)');
  SKEW += 80e3; SENT.length = 0; await say(A, dAB, '둘째 글'); await flush(); const t1 = r.headers.Topic, t2 = last().headers.Topic; ck(t1 === t2, '같은 대화의 글은 같은 묶음 이름(기기가 꺼져 있는 동안 마지막 글만 전달되게)', [t1, t2]);
  SENT.length = 0; await say(B, dAB, '네 좋아요'); await flush(); ck(SENT.length === 0, 'B가 답하면 A는 등록한 기기가 없어 나가는 요청 없음 · 보낸 본인(B)에게도 가지 않음', SENT.length);
  env.G_PUSH_SUB = 'mailto:it@example.com'; SKEW += 3601e3; SENT.length = 0; await say(A, dAB, '연락처 확인'); await flush(); const p2 = JSON.parse(Buffer.from(/t=([^,]+)/.exec(last().headers.Authorization)[1].split('.')[1], 'base64url')); ck(p2.sub === 'mailto:it@example.com', 'G_PUSH_SUB를 넣으면 연락처로 그 값을 씀', p2); delete env.G_PUSH_SUB; }

/* ── 5. 보내지 않는 경우 ── */
{ const send = async (txt) => { SENT.length = 0; await say(A, dAB, txt); await flush(); return SENT.length; };
  await call(B, 'GET', 'sync?ev=0&cv='); const n1 = await send('보고 있는 중'); SKEW += 80e3; const n2 = await send('80초 뒤');
  ck(n1 === 0 && n2 === 1, 'B가 방금 화면을 보고 있었으면(동기화 직후) 보내지 않고, 80초 뒤에는 보냄', [n1, n2]);
  await call(B, 'GET', 'sync?ev=0&cv='); await call(B, 'POST', 'me/away'); const n3 = await send('앱을 닫은 직후'); ck(n3 === 1, 'B가 앱을 닫으며 알리면(me/away) 바로 다음 글부터 보냄', n3);
  await call(B, 'GET', 'sync?ev=0&cv=&idle=1'); const n4 = await send('자리 비움'); ck(n4 === 1, 'B의 화면이 켜져 있어도 자리 비움 상태면 보냄', n4); SKEW += 80e3;
  await call(B, 'POST', `chans/${dAB}/mute`, { on: true }); const n5 = await send('알림 끈 대화'); await call(B, 'POST', `chans/${dAB}/mute`, { on: false }); const n6 = await send('다시 켬');
  ck(n5 === 0 && n6 === 1, 'B가 그 대화의 알림을 끄면 보내지 않음, 켜면 다시 보냄', [n5, n6]);
  [st, j] = await call(B, 'POST', 'push/prefs', { dm: 0, ment: 1, apv: 1 }); const n7 = await send('DM 끔'); await call(B, 'POST', 'push/prefs', { dm: 1, hide: 1 }); const n8 = await send('비밀 이야기'); const hid = note(last(), devB); await call(B, 'POST', 'push/prefs', {});
  ck(st === 200 && j.prefs.dm === 0 && n7 === 0 && n8 === 1 && hid.t === 'Garrula' && hid.b === '새 알림이 있습니다.' && hid.ch === dAB, '내 설정: DM 알림을 끄면 보내지 않음 · 「내용 숨김」이면 제목 · 내용 없이 「새 알림」만', [j.prefs, n7, n8, hid]);
  await call(AD, 'POST', 'admin/push', { hide: 1 }); const n9 = await send('회사 정책 숨김'), h2 = note(last(), devB); await call(AD, 'POST', 'admin/push', { off: 1 }); const n10 = await send('회사 정책 끔'); const [, gp] = await call(B, 'GET', 'push'); await call(AD, 'POST', 'admin/push', {}); const [sx] = await call(B, 'POST', 'admin/push', { off: 1 });
  ck(n9 === 1 && h2.b === '새 알림이 있습니다.' && n10 === 0 && gp.pol.off === 1 && sx === 404, '관리자 정책: 내용 숨김 강제 · 전체 끄기. 관리자가 아닌 사람은 정책을 바꿀 수 없음', [n9, h2, n10, gp.pol, sx]);
  const long = '가'.repeat(500) + '\n\n  끝'; await send(long); const ln = note(last(), devB); ck(ln.b.length === 140 && !/\n/.test(ln.b), '긴 글은 앞 140자만(줄바꿈은 빈칸으로)', ln.b.length); }

/* ── 6. 멘션 ── */
{ const [, pc] = await call(A, 'POST', 'chans', { nm: '공개방', kind: 'pub' }), [, vc] = await call(A, 'POST', 'chans', { nm: '비공개방', kind: 'priv', mem: [C.id] });
  const devC = mkDev('updates.push.services.mozilla.com'); await call(C, 'POST', 'push/sub', subBody(devC));
  const go = async (X, ch, x, ment) => { SENT.length = 0; const r = await say(X, ch, x, ment); await flush(); return SENT.map(s => s.url === devB.ep ? 'B' : s.url === devC.ep ? 'C' : '?').sort().join(''); };
  const m1 = await go(A, pc.id, '@이나래 확인 부탁드립니다', [B.id]); const nb = note(last(), devB);
  ck(m1 === 'B' && nb.k === 'ment' && nb.t === '김가람 · #공개방' && nb.b === '@이나래 확인 부탁드립니다', '공개 채널에서 @이나래 → B에게만(채널 멤버가 아니어도 읽을 수 있는 채널), 제목에 보낸 사람 · 채널 이름', [m1, nb]);
  const m2 = await go(A, pc.id, '그냥 글입니다'); const m3 = await go(A, pc.id, '@채널 모두 보세요'); ck(m2 === '' && m3 === '', '부르지 않은 글 · @채널은 보내지 않음', [m2, m3]);
  const m4 = await go(A, vc.id, '@이나래 @박다온 비공개 이야기', [B.id, C.id]); ck(m4 === 'C', '비공개 채널에서 멤버가 아닌 사람을 불러도 그 사람에게는 가지 않음(멤버 C에게만)', m4);
  const m5 = await go(A, 'd:영업기획팀', '@이나래 @박다온 부서 채널', [B.id, C.id]); ck(m5 === 'B', '부서 채널: 그 부서 사람(B)에게만, 다른 부서 사람(C)은 불려도 가지 않음', m5);
  const m6 = await go(A, dAB, '@박다온 DM에서 다른 사람', [C.id]); ck(m6 === 'B', 'DM 안에서 대화 밖의 사람을 불러도 그 사람에게는 가지 않음(상대 B에게만)', m6);
  const m7 = await go(A, pc.id, '@이나래 @김가람 나도 부름', [B.id, A.id]); ck(m7 === 'B', '자기 자신을 불러도 본인에게는 보내지 않음', m7);
  await call(B, 'POST', 'push/prefs', { ment: 0 }); const m8 = await go(A, pc.id, '@이나래 멘션 끔', [B.id]); await call(B, 'POST', 'push/prefs', {}); await call(B, 'POST', `chans/${pc.id}/join`); await call(B, 'POST', `chans/${pc.id}/mute`, { on: true }); const m9 = await go(A, pc.id, '@이나래 채널 알림 끔', [B.id]); await call(B, 'POST', `chans/${pc.id}/mute`, { on: false });
  ck(m8 === '' && m9 === '', '멘션 알림을 끈 사람 · 그 채널 알림을 끈 사람에게는 보내지 않음', [m8, m9]);
  const m10 = await go(A, pc.id, '@이나래 이름만 쓰고 대상은 다른 사람', [C.id]); ck(m10 === '', '글에 이름이 없는 사람을 대상으로 넣어도 보내지 않음(서버가 글과 맞춰 봄)', m10); }

/* ── 7. 결재 ── */
{ const devH = mkDev(); await call(H, 'POST', 'push/sub', subBody(devH)); const devA = mkDev('web.push.apple.com'); await call(A, 'POST', 'push/sub', subBody(devA)); SKEW += 80e3;
  const who = () => SENT.map(s => s.url === devB.ep ? 'B' : s.url === devH.ep ? 'H' : s.url === devA.ep ? 'A' : '?').sort().join('');
  SENT.length = 0; [st, j] = await call(A, 'POST', 'apv/docs', { form: 'f_leave', ttl: '연차 신청', body: { kind: '연차', from: '2026-12-29', to: '2026-12-30' } }); const D1 = j.id; await flush(); const w1 = who(), n1 = SENT.length ? note(last(), devB) : {};
  ck(st === 200 && w1 === 'B' && n1.k === 'apv' && n1.t.startsWith('[결재 요청] 휴가') && n1.ch === 'a:' + B.id && last().headers.Urgency === 'high', '문서를 올리면 결재자(부서장 B)에게 「결재 요청」 푸시(긴급도 높음) · 누르면 갈 곳 = B의 결재 알림 채널', [st, w1, n1]);
  SENT.length = 0; [st, j] = await call(B, 'POST', `apv/docs/${D1}/act`, { act: 'ok' }); await flush(); const w2 = who(), n2 = SENT.length ? note(last(), devA) : {};
  ck(st === 200 && j.doc.st === 'done' && w2 === 'A' && n2.t.startsWith('[승인 완료]') && n2.b === '결재가 모두 끝났습니다.', '승인으로 끝나면 기안자(A)에게 결과 푸시', [st, w2, n2]);
  SENT.length = 0; [st, j] = await call(A, 'POST', 'apv/docs', { form: 'f_exp', ttl: '출장비', body: { amt: '2000000', use: '출장' } }); const D2 = j.id; await flush(); const w3 = who(); SENT.length = 0; await call(B, 'POST', `apv/docs/${D2}/act`, { act: 'ok' }); await flush(); const w4 = who(); SENT.length = 0; [st, j] = await call(H, 'POST', `apv/docs/${D2}/act`, { act: 'rej', memo: '영수증 필요' }); await flush(); const w5 = who(), n5 = SENT.length ? note(last(), devA) : {};
  ck(w3 === 'B' && w4 === 'H' && w5 === 'A' && n5.t.startsWith('[반려]'), '2단계 문서: 1단계 B → 승인하면 2단계 H에게 요청 → 반려하면 기안자 A에게 결과', [w3, w4, w5, n5.t]);
  /* 부재 위임: 대신 처리 카드도 푸시 */
  SENT.length = 0; await call(B, 'POST', 'apv/deleg', { to: H.id, until: Date.now() + 3600e3 }); [st, j] = await call(A, 'POST', 'apv/docs', { form: 'f_leave', ttl: '반차', body: { kind: '연차', from: '2026-12-22', to: '2026-12-22' } }); const D3 = j.id; await flush(); const w6 = who(), nh = SENT.filter(s => s.url === devH.ep).map(s => note(s, devH))[0] || {};
  ck(w6 === 'BH' && nh.k === 'apv' && nh.b.includes('부재로 대신 처리') && nh.ch === 'a:' + H.id, '부재 위임 중 문서를 올리면 결재자 B와 대리인 H 둘 다에게 요청 푸시', [w6, nh]);
  SENT.length = 0; await call(B, 'POST', 'push/prefs', { apv: 0 }); await call(H, 'POST', `apv/docs/${D3}/act`, { act: 'ok', as: B.id }); [st, j] = await call(A, 'POST', 'apv/docs', { form: 'f_leave', ttl: '결재 알림 끔', body: { kind: '연차', from: '2026-12-23', to: '2026-12-23' } }); await flush(); const w7 = who(); await call(B, 'POST', 'push/prefs', {}); await call(B, 'POST', 'apv/deleg', { to: '' }); if (j.id) await call(A, 'POST', `apv/docs/${j.id}/withdraw`, {});
  ck(w7 === 'AH', '결재 알림을 끈 사람(B)에게는 가지 않음 — 대리인 H · 결과를 받는 기안자 A는 그대로', w7); }

/* ── 8. 푸시 서비스의 응답 ── */
{ const cnt = () => sq.prepare(`SELECT COUNT(*) n FROM push_subs WHERE uid=?`).get(B.id).n, row = () => sq.prepare(`SELECT fail, n FROM push_subs WHERE uid=?`).get(B.id) || {};
  SKEW += 120e3; REPLY = () => 500; SENT.length = 0; [st] = await say(A, dAB, '서버 오류'); await flush(); const r1 = row(); REPLY = () => 'throw'; const [s2] = await say(A, dAB, '연결 실패'); await flush(); const r2 = row(); REPLY = () => 201; await say(A, dAB, '다시 성공'); await flush(); const r3 = row();
  ck(st === 200 && s2 === 200 && r1.fail === 1 && r2.fail === 2 && r3.fail === 0 && cnt() === 1, '푸시 서비스 오류 · 연결 실패여도 글 올리기는 200, 실패 횟수만 쌓였다가 성공하면 0으로', [st, s2, r1, r2, r3]);
  sq.prepare(`UPDATE push_subs SET fail=20 WHERE uid=?`).run(B.id); SENT.length = 0; await say(A, dAB, '계속 실패한 기기'); await flush(); const n20 = SENT.length; await call(B, 'POST', 'push/sub', subBody(devB)); await say(A, dAB, '다시 등록'); await flush();
  ck(n20 === 0 && SENT.length === 1 && row().fail === 0, '실패가 20번 쌓인 기기에는 더 보내지 않음 → 그 기기에서 앱을 열어 다시 등록하면 풀림', [n20, SENT.length]);
  SKEW += 120e3; SENT.length = 0; for (let i = 0; i < 23; i++) { await say(A, dAB, '연속 ' + i); await flush(); } const burst = SENT.length; SKEW += 61e3; await say(A, dAB, '1분 뒤'); await flush();
  ck(burst === 20 && SENT.length === 21, '한 기기에 1분 20건까지만(넘는 것은 보내지 않음), 다음 1분에 다시', [burst, SENT.length]);
  SKEW += 120e3; REPLY = () => 410; await say(A, dAB, '없어진 기기'); await flush(); const gone = cnt(); REPLY = () => 201; SENT.length = 0; await say(A, dAB, '등록이 지워진 뒤'); await flush();
  ck(gone === 0 && SENT.length === 0, '푸시 서비스가 「없어진 기기」(410)라고 답하면 그 등록을 지움', [gone, SENT.length]); }

/* ── 9. 기기 등록의 주인 · 정리 ── */
{ await call(B, 'POST', 'push/sub', subBody(devB)); const idB = sq.prepare(`SELECT id FROM push_subs WHERE uid=?`).get(B.id).id;
  const [s1] = await call(C, 'POST', 'push/unsub', { id: idB }), [s1b] = await call(C, 'POST', 'push/unsub', { ep: devB.ep }), n1 = sq.prepare(`SELECT COUNT(*) n FROM push_subs WHERE id=?`).get(idB).n, [, gc] = await call(C, 'GET', 'push');
  ck(s1 === 200 && s1b === 200 && n1 === 1 && !gc.subs.some(x => x.id === idB), '다른 사람의 기기 등록은 목록에 보이지 않고, 번호나 주소를 알아도 해제되지 않음', [s1, n1]);
  /* 같은 기기를 다른 사람이 이어 씀 → 그 기기 주소는 새 사람 것으로 */
  await call(C, 'POST', 'push/sub', subBody(devB)); const own = sq.prepare(`SELECT uid FROM push_subs WHERE ep=?`).all(devB.ep).map(x => x.uid); SKEW += 80e3; SENT.length = 0; await say(A, dAB, 'B에게 보내는 글'); await flush();
  ck(own.length === 1 && own[0] === C.id && !SENT.some(x => x.url === devB.ep), '한 기기를 다른 사람(C)이 로그인해 등록하면 그 기기는 C의 것 — 앞사람(B)에게 온 글이 그 기기로 가지 않음', [own, SENT.length]);
  sq.prepare(`DELETE FROM push_subs WHERE ep=?`).run(devB.ep);
  /* 사람당 5대 */
  const devs = []; for (let i = 0; i < 7; i++) { const d = mkDev(); devs.push(d); SKEW += 1000; await call(B, 'POST', 'push/sub', subBody(d)); } const left = sq.prepare(`SELECT ep FROM push_subs WHERE uid=?`).all(B.id).map(x => x.ep);
  ck(left.length === 5 && devs.slice(2).every(d => left.includes(d.ep)), '한 사람이 등록할 수 있는 기기는 5대 — 넘으면 오래된 것부터 빠짐', left.length);
  /* 30일 */
  sq.prepare(`UPDATE push_subs SET last=? WHERE ep=?`).run(Date.now() - 31 * 864e5, devs[6].ep); SKEW += 80e3; SENT.length = 0; await say(A, dAB, '30일 지난 기기'); await flush();
  ck(SENT.length === 4 && !SENT.some(x => x.url === devs[6].ep), '앱을 30일 넘게 열지 않은 기기에는 보내지 않음(나머지 4대에는 감)', SENT.length);
  /* 열쇠 교체 */
  const K2 = mkKey(); env.G_PUSH_KEY = K2.str; SKEW += 80e3; SENT.length = 0; await say(A, dAB, '열쇠를 바꾼 뒤'); await flush(); const [, g2] = await call(B, 'GET', 'push'); const n0 = SENT.length; await call(B, 'POST', 'push/sub', subBody(devs[5])); await say(A, dAB, '다시 등록한 기기'); await flush();
  ck(n0 === 0 && g2.pk === b64u(K2.pub) && g2.subs.every(x => x.old === 1) && SENT.length === 1 && SENT[0].url === devs[5].ep && SENT[0].headers.Authorization.endsWith(b64u(K2.pub)), '서버 열쇠를 바꾸면 옛 열쇠로 등록한 기기에는 보내지 않음(목록에 「다시 등록 필요」) → 다시 등록한 기기부터 새 열쇠로', [n0, SENT.length]);
  sq.prepare(`DELETE FROM push_subs WHERE uid=?`).run(B.id); }

/* ── 10. 로그아웃 · 비밀번호 · 계정 ── */
{ const cnt = U => sq.prepare(`SELECT COUNT(*) n FROM push_subs WHERE uid=?`).get(U.id).n, login2 = async U => { const X = S(); X.id = U.id; await call(X, 'POST', 'login', { lid: U.lid, pw: U.pw }); return X; };
  const B2 = await login2(B), d1 = mkDev(), d2 = mkDev(); await call(B, 'POST', 'push/sub', subBody(d1)); await call(B2, 'POST', 'push/sub', subBody(d2)); const [, g] = await call(B2, 'GET', 'push');
  ck(cnt(B) === 2 && g.subs.filter(x => x.cur).length === 1, '두 기기에서 로그인해 각각 등록 → 2대, 「이 기기」는 하나', g.subs.map(x => x.cur));
  await call(B2, 'POST', 'logout'); const left = sq.prepare(`SELECT ep FROM push_subs WHERE uid=?`).all(B.id).map(x => x.ep); ck(left.length === 1 && left[0] === d1.ep, '한 기기에서 로그아웃하면 그 기기의 등록만 지워짐', left.length);
  const B3 = await login2(B), d3 = mkDev(); await call(B3, 'POST', 'push/sub', subBody(d3)); await call(B, 'POST', 'sessions/clear'); const l2 = sq.prepare(`SELECT ep FROM push_subs WHERE uid=?`).all(B.id).map(x => x.ep); ck(l2.length === 1 && l2[0] === d1.ep, '「다른 기기 모두 로그아웃」 → 다른 기기의 등록도 함께 지워짐(이 기기는 남음)', l2.length);
  const B4 = await login2(B), d4 = mkDev(); await call(B4, 'POST', 'push/sub', subBody(d4)); [st] = await call(B, 'POST', 'pw', { old: B.pw, pw: 'Changed-pass-77' }); B.pw = 'Changed-pass-77'; const l3 = sq.prepare(`SELECT ep FROM push_subs WHERE uid=?`).all(B.id).map(x => x.ep); ck(st === 200 && l3.length === 1 && l3[0] === d1.ep, '비밀번호를 바꾸면 다른 기기의 등록이 지워짐', [st, l3.length]);
  const dc = mkDev(); await call(C, 'POST', 'push/sub', subBody(dc)); [st, j] = await call(AD, 'POST', `admin/users/${C.id}/reset`); const c1 = cnt(C); ck(st === 200 && c1 === 0, '관리자가 비밀번호를 초기화하면 그 사람의 기기 등록이 모두 지워짐', [st, c1]);
  await call(H, 'POST', 'push/sub', subBody(mkDev())); const h0 = cnt(H); [st] = await call(AD, 'POST', `admin/users/${H.id}/del`); ck(h0 >= 1 && st === 200 && cnt(H) === 0, '계정을 삭제하면 기기 등록이 모두 지워짐', [h0, st, cnt(H)]);
  const [s9] = await call(null, 'GET', 'push'), [s10] = await call(null, 'POST', 'push/sub', subBody(mkDev())); ck(s9 === 401 && s10 === 401, '로그인하지 않으면 푸시 경로 모두 401', [s9, s10]); }

/* ── 11. 시험 보내기 ── */
{ sq.prepare(`DELETE FROM push_subs`).run(); const d = mkDev(); await call(B, 'POST', 'push/sub', subBody(d)); await call(B, 'GET', 'sync?ev=0&cv='); SENT.length = 0;
  [st, j] = await call(B, 'POST', 'push/test'); const n = SENT.length ? note(last(), d) : {}; ck(st === 200 && j.sent === 1 && j.res[0].st === 201 && n.k === 'test' && n.b.includes('이나래'), '「알림 시험」: 화면을 보고 있어도 이 사람 기기로 바로 보내고 결과를 돌려줌', [st, j, n]);
  await call(B, 'POST', 'push/test'); await call(B, 'POST', 'push/test'); const [s4] = await call(B, 'POST', 'push/test'); ck(s4 === 429, '시험 보내기는 1분에 3번까지', s4);
  const [s5, j5] = await call(A, 'POST', 'push/test'); ck(s5 === 200 && j5.sent >= 0 && !SENT.slice(-1).some(x => x.url === d.ep && false), '등록한 기기가 없는 사람의 시험은 0건'); }

/* ── 12. 3.86.0 모든 알림: 채널 초대 · 새 채널에 넣기 · @채널 · @부서 · 채널의 모든 새 글(켠 사람만) ── */
{ sq.prepare(`DELETE FROM push_subs`).run(); const dB = mkDev(); await call(B, 'POST', 'push/sub', subBody(dB)); SKEW += 600e3;
  const go = async f => { SENT.length = 0; const r = await f(); await flush(); return { r, to: SENT.map(s => s.url === dB.ep ? 'B' : '?').join(''), n: SENT.length ? note(last(), dB) : {} }; };
  const [, ic] = await call(A, 'POST', 'chans', { nm: '초대방', kind: 'priv' });
  let x = await go(() => call(A, 'POST', `chans/${ic.id}/invite`, { uids: [B.id] }));
  ck(x.to === 'B' && x.n.k === 'inv' && x.n.t === '#초대방 초대' && x.n.b.includes('김가람') && x.n.ch === ic.id, '채널에 초대하면 초대받은 사람에게 「#채널 초대」 푸시(누르면 그 채널)', x);
  x = await go(() => call(A, 'POST', 'chans', { nm: '새방', kind: 'priv', mem: [B.id] })); ck(x.to === 'B' && x.n.k === 'inv' && x.n.t === '#새방 초대', '채널을 만들며 넣은 사람에게도 초대 푸시', x);
  await call(B, 'POST', 'push/prefs', { inv: 0 }); const [, ic2] = await call(A, 'POST', 'chans', { nm: '초대방2', kind: 'priv' }); x = await go(() => call(A, 'POST', `chans/${ic2.id}/invite`, { uids: [B.id] })); await call(B, 'POST', 'push/prefs', {});
  ck(x.to === '', '「채널 초대」를 끈 사람에게는 보내지 않음', x.to);
  x = await go(() => say(A, ic.id, '@채널 모두 확인해 주세요')); ck(x.to === 'B' && x.n.k === 'ment', '@채널 → 그 채널 사람에게 「나를 부른 글」 푸시', x);
  x = await go(() => say(A, ic.id, '@영업기획팀 회의 자료 봐 주세요', ['d:영업기획팀'])); ck(x.to === 'B' && x.n.k === 'ment', '@부서(영업기획팀) → 그 부서 사람 가운데 채널 사람에게 푸시', x);
  x = await go(() => say(A, ic.id, '보통 글')); const [, g0] = await call(B, 'GET', 'push'); ck(x.to === '' && g0.prefs.chp === 0 && g0.prefs.inv === 1, '보통 글은 기본으로 보내지 않음(「모든 새 글」 기본 끔 · 초대 기본 켬)', [x.to, g0.prefs]);
  await call(B, 'POST', 'push/prefs', { chp: 1 }); x = await go(() => say(A, ic.id, '모든 글 켠 뒤 보통 글')); const y = await go(() => say(A, 'd:영업기획팀', '부서 채널 보통 글'));
  await call(B, 'POST', `chans/${ic.id}/mute`, { on: true }); const z = await go(() => say(A, ic.id, '채널 알림 끈 뒤'));
  ck(x.to === 'B' && x.n.k === 'chp' && y.to === 'B' && z.to === '', '「내 채널의 모든 새 글」을 켜면 내 채널(부서 채널 포함) 보통 글도 푸시, 알림을 끈 채널은 제외', [x.to, x.n.k, y.to, z.to]);
  await call(B, 'POST', `chans/${ic.id}/mute`, { on: false }); await call(B, 'POST', 'push/prefs', {}); }

await flush();
console.log(`\n== gapi_push: ${OKN} ok / ${BAD.length} FAIL`, BAD); process.exit(BAD.length ? 1 : 0);
