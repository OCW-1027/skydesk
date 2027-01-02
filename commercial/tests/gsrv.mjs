// Garrula 시험 서버: dist/index.html + /api/g/* (Cloudflare D1 대신 Node 내장 SQLite) — 시험 전용
import http from 'node:http'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
if (+process.env.G_SKEW) { const D0 = Date, K = +process.env.G_SKEW; globalThis.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + K); } static now() { return D0.now() + K; } }; }   /* 도움말 촬영: 정한 날짜로(시험 전용) */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FN = process.env.G_FN || path.join(ROOT, 'server', 'garrula_api.js');   // 배포 파일(functions/api/g/[[path]].js)과 같은 사본
const tmp = '/tmp/garrula_fn_' + process.pid + '.mjs'; fs.writeFileSync(tmp, fs.readFileSync(FN, 'utf8'));
const { onRequest, gate } = await import(tmp);
const sq = new DatabaseSync(process.env.G_DB || ':memory:');
const norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class St { constructor(sql, args) { this.sql = sql; this.args = args || []; }
  bind(...a) { return new St(this.sql, norm(a)); }
  async first() { const r = sq.prepare(this.sql).get(...this.args); return r === undefined ? null : { ...r }; }
  async all() { return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })) }; }
  async run() { if (/^\s*SELECT/i.test(this.sql)) return { results: sq.prepare(this.sql).all(...this.args).map(r => ({ ...r })), meta: { changes: 0 } };   /* D1처럼 SELECT도 결과 */
    if (process.env.G_QFILE && fs.existsSync(process.env.G_QFILE)) throw new Error("D1_ERROR: Your account has exceeded D1's free tier daily row write limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.");   /* 3.183.0 한도 초과 시험 */
    const r = sq.prepare(this.sql).run(...this.args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } }
const GDB = { prepare: s => new St(s), async batch(list) { sq.exec('BEGIN'); try { const o = []; for (const s of list) o.push(await s.run()); sq.exec('COMMIT'); return o; } catch (e) { sq.exec('ROLLBACK'); throw e; } } };
const env = process.env.G_OFF ? {} : Object.assign({ GDB }, process.env.G_RECOVERY ? { G_RECOVERY: process.env.G_RECOVERY } : {}, process.env.G_PUSH_KEY ? { G_PUSH_KEY: process.env.G_PUSH_KEY } : {}, process.env.G_ADSB_FAKE ? { G_ADSB_FAKE: '1' } : {}, process.env.SD_COMPANY ? { SD_COMPANY: process.env.SD_COMPANY } : {});   // 3.44.3: 복구 키 시험
/* 3.150.0 통합 로그인 시험(G_SSO_FAKE=1): 가상 IdP(tests/fake_idp.mjs)를 이 프로세스 안에 두고 https://idp.test/… 요청만 가로챔. 화면 시험은 /__idp/authorize 로 code를 받아 콜백으로 돌아옴 */
let IDP = null; if (process.env.G_SSO_FAKE && env.GDB) { const { makeIdp } = await import('./fake_idp.mjs'); IDP = makeIdp(); globalThis.fetch = IDP.wrap(globalThis.fetch); Object.assign(env, { SSO_BUTTON: '1', SSO_ISSUER: IDP.iss, SSO_CLIENT_ID: IDP.cid, SSO_CLIENT_SECRET: IDP.secret, SSO_DOMAINS: 'corp.test', SD_COMPANY: env.SD_COMPANY || 'vela-test' }, process.env.G_SSO_MFA ? { SSO_MFA_TRUST: '1' } : {}); }
const port = +(process.env.PORT || 8790);
/* 3.205.0 G_GATE=1: 실제 사이트처럼 입장 확인(functions/_middleware.js)을 먼저 거침 — 안쪽 응답은 아래 기본 처리에서 받음 */
const gated = async (req, res) => { const chunks = []; for await (const c of req) chunks.push(c); const body = chunks.length ? Buffer.concat(chunks) : undefined, u = new URL(req.url, `http://localhost:${port}`);
  const next = () => new Promise(ok => { let st = 200; const H = new Headers(); inner(Object.assign({ [Symbol.asyncIterator]: async function* () { if (body) yield body; } }, { url: req.url, method: req.method, headers: req.headers }), { writeHead(s, h) { st = s; for (const [k, v] of Object.entries(h || {})) for (const x of [].concat(v)) H.append(k, x); }, end(b) { ok(new Response([204, 304].includes(st) || req.method === 'HEAD' ? null : b, { status: st, headers: H })); } }); });
  const r = await gate({ request: new Request(u, { method: req.method, headers: req.headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body }), env, next }), h = {}; r.headers.forEach((v, k) => { h[k] = v; }); const sc = r.headers.getSetCookie(); if (sc.length) h['set-cookie'] = sc; res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer())); };
const inner = async (req, res) => {
  const u = new URL(req.url, `http://localhost:${port}`);
  if (u.pathname.startsWith('/api/g')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = await onRequest({ request: new Request(u, { method: req.method, headers: req.headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body }), env, waitUntil: p => p });
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; }); const sc = r.headers.getSetCookie(); if (sc.length) h['set-cookie'] = sc;   /* 3.150.0 쿠키가 여러 개일 때 하나씩 */ res.writeHead(r.status, h); res.end(Buffer.from(await r.arrayBuffer())); return;
  }
  if (IDP && u.pathname === '/__idp/authorize') { const a = IDP.authorize(u.searchParams.get('u'), JSON.parse(u.searchParams.get('c') || '{}')); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(a)); return; }
  const PWA = { '/sw.js': ['sw.js', 'text/javascript'], '/app.webmanifest': ['app.webmanifest', 'application/manifest+json'], '/assets/icon-192.png': ['icon-192.png', 'image/png'], '/assets/icon-512.png': ['icon-512.png', 'image/png'], '/assets/badge-96.png': ['badge-96.png', 'image/png'] };   // 3.84.0
  if (u.pathname.startsWith('/assets/sigfont/')) { const fn = [path.join(ROOT, 'src', 'sigfont'), path.join(ROOT, '..', 'public', 'assets', 'sigfont')].map(d => path.join(d, path.basename(u.pathname))).find(f => fs.existsSync(f)) || ''; if (fs.existsSync(fn)) { res.writeHead(200, { 'Content-Type': fn.endsWith('.css') ? 'text/css; charset=utf-8' : 'font/woff2' }); res.end(fs.readFileSync(fn)); return; } }   // 3.155.0 서명 글씨
  /* 실제 사이트처럼: 부분 전송(206)은 functions/assets/help 가 맡는 /assets/help/ 주소에서만 됨 */
  const HV = /^\/assets\/help\/(ko|en)_([a-z]+)\.mp4$/.exec(u.pathname); if (HV) { u.pathname = `/assets/guide/${HV[1]}/${HV[2]}/video.mp4`; }
  if (/^\/assets\/guide\/(ko|en)\/[\w.\/-]+$/.test(u.pathname) && !u.pathname.includes('..')) { const rel = u.pathname.slice(14), fn = [path.join(ROOT, 'dist', 'web', 'assets', 'guide', rel), path.join(ROOT, 'guide_media', rel), path.join(ROOT, '..', 'public', 'assets', 'guide', rel), HV ? path.join(ROOT, '..', 'public', 'assets', 'help', `${HV[1]}_${HV[2]}.mp4`) : ''].find(f => fs.existsSync(f) && fs.statSync(f).isFile()); if (fn) { const ct = { js: 'text/javascript; charset=utf-8', webp: 'image/webp', mp4: 'video/mp4' }[fn.split('.').pop()] || 'application/octet-stream', b = fs.readFileSync(fn), rg = HV && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); if (rg) { const s = +rg[1], e = rg[2] ? Math.min(+rg[2], b.length - 1) : b.length - 1; res.writeHead(206, { 'Content-Type': ct, 'Content-Range': `bytes ${s}-${e}/${b.length}`, 'Accept-Ranges': 'bytes' }); res.end(b.subarray(s, e + 1)); return; } res.writeHead(200, HV ? { 'Content-Type': ct, 'Accept-Ranges': 'bytes' } : { 'Content-Type': ct }); res.end(b); return; } }   // 3.163.0 도움말(강좌)
  if (/^\/assets\/geo\/[A-Za-z]+\.json$/.test(u.pathname)) { const fn = path.join(ROOT, 'src', 'geo', path.basename(u.pathname)); if (fs.existsSync(fn)) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(fs.readFileSync(fn)); return; } }   // 3.192.0 출근 허용 지역 경계
  if (u.pathname.startsWith('/assets/demo/')) { const fn = path.join(ROOT, 'dist', 'web', 'assets', 'demo', path.basename(u.pathname)); if (fs.existsSync(fn)) { res.writeHead(200, { 'Content-Type': fn.endsWith('.wasm') ? 'application/wasm' : 'text/javascript; charset=utf-8' }); res.end(fs.readFileSync(fn)); return; } }   // 3.138.0 G6 시연 자료
  if (PWA[u.pathname]) { const [fn, ct] = PWA[u.pathname]; res.writeHead(200, { 'Content-Type': ct }); res.end(fs.readFileSync(path.join(ROOT, 'src', 'pwa', fn))); return; }
  const GA = { '/garrula/app.webmanifest': ['app.webmanifest', 'application/manifest+json'], '/garrula/icon-192.png': ['icon-192.png', 'image/png'], '/garrula/icon-512.png': ['icon-512.png', 'image/png'] };   // 3.87.0 Garrula 단독 앱
  if (GA[u.pathname]) { const [fn, ct] = GA[u.pathname]; res.writeHead(200, { 'Content-Type': ct }); res.end(fs.readFileSync(path.join(ROOT, 'dist', 'garrula', fn))); return; }
  const SG = { '/sign/': ['index.html', 'text/html; charset=utf-8'], '/sign/sign.css': ['sign.css', 'text/css; charset=utf-8'], '/sign/sign.js': ['sign.js', 'text/javascript; charset=utf-8'], '/sign/sigpad.js': ['sigpad.js', 'text/javascript; charset=utf-8'], '/sign/sigpad.css': ['sigpad.css', 'text/css; charset=utf-8'] };   // 3.146.0 E5 외부 서명 화면(배포와 같은 CSP)
  if (SG[u.pathname]) { const [fn, ct] = SG[u.pathname]; res.writeHead(200, { 'Content-Type': ct, 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(path.join(ROOT, 'dist', 'sign', fn))); return; }
  if (u.pathname === '/sign') { res.writeHead(308, { Location: '/sign/' }); res.end(); return; }
  if (u.pathname === '/garrula') { res.writeHead(308, { Location: '/garrula/' }); res.end(); return; }
  if (/^\/assets\/(login_bg\.webp|data_[a-z]+\.js)$/.test(u.pathname)) { const fp = path.join(ROOT, 'dist', 'web', u.pathname); if (fs.existsSync(fp)) { res.writeHead(200, { 'Content-Type': fp.endsWith('.js') ? 'text/javascript' : 'image/webp' }); res.end(fs.readFileSync(fp)); return; } }
  const f = u.pathname === '/' ? path.join(ROOT, 'dist', 'index.html') : u.pathname === '/garrula/' ? path.join(ROOT, 'dist', 'garrula', 'index.html') : null;
  if (f && fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fs.readFileSync(f)); return; }
  res.writeHead(404); res.end('nf');
};
http.createServer(process.env.G_GATE ? gated : inner).listen(port, () => console.log('garrula test server', port));
