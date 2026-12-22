// 시험용 가상 IdP(OIDC) — 시험 안에서 RSA 키로 ID 토큰을 만들고, discovery · JWKS · 토큰 끝점을 대신 응답한다. 실제 IdP · 실제 계정과 닿지 않음.
//   const I = makeIdp(); globalThis.fetch = I.wrap(globalThis.fetch);   // https://idp.test/… 로 가는 요청만 가로챔
//   const { code, state } = I.authorize(<start가 돌려준 Location>, { sub, email, … }, { 옵션 });
import crypto from 'node:crypto';
export function makeIdp(o = {}) {
  const iss = o.iss || 'https://idp.test/t1', cid = o.cid || 'client-1', b64 = x => Buffer.from(x).toString('base64url');
  const mk = kid => { const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 }); return { kid, pub: publicKey, prv: privateKey, jwk: Object.assign(publicKey.export({ format: 'jwk' }), { kid, use: 'sig', alg: 'RS256' }) }; };
  const I = { iss, cid, secret: o.secret || 'fake-idp-secret', keys: [mk('k1')], mk, codes: new Map(), hits: { disc: 0, jwks: 0, token: 0 }, fail: {}, hang: {}, disc: {}, last: null, methods: ['client_secret_post', 'client_secret_basic'] };
  I.sign = (claims, opt = {}) => { const k = opt.key || I.keys[0], hd = Object.assign({ alg: 'RS256', typ: 'JWT', kid: k.kid }, opt.header || {}); for (const x of Object.keys(hd)) if (hd[x] === undefined) delete hd[x];
    const body = b64(JSON.stringify(hd)) + '.' + b64(JSON.stringify(claims));
    if (hd.alg === 'none') return body + '.';
    if (hd.alg === 'HS256') return body + '.' + crypto.createHmac('sha256', opt.secret || '').update(body).digest('base64url');
    const sig = crypto.createSign('RSA-SHA256').update(body).sign(k.prv); if (opt.badSig) sig[10] ^= 1; return body + '.' + sig.toString('base64url'); };
  I.claims = (c = {}) => { const t = Math.floor(Date.now() / 1000); return Object.assign({ iss, aud: cid, sub: 'sub-001', email: 'a@corp.test', email_verified: true, iat: t, exp: t + 600 }, c); };
  I.authorize = (authUrl, c = {}, opt = {}) => { const u = new URL(authUrl), code = 'c' + crypto.randomBytes(12).toString('hex'); I.codes.set(code, { nonce: u.searchParams.get('nonce'), ch: u.searchParams.get('code_challenge'), redir: u.searchParams.get('redirect_uri'), c, opt }); return { code, state: u.searchParams.get('state') }; };
  const J = (o2, st = 200) => new Response(JSON.stringify(o2), { status: st, headers: { 'Content-Type': 'application/json' } });
  const hang = signal => new Promise((_, rej) => { if (!signal) return; const f = () => rej(signal.reason || new DOMException('timeout', 'TimeoutError')); if (signal.aborted) f(); else signal.addEventListener('abort', f); });
  I.fetch = async (url, init = {}) => { const u = String(url), base = iss.replace(/\/$/, '');
    if (u === base + '/.well-known/openid-configuration') { I.hits.disc++; if (I.hang.disc) return hang(init.signal); if (I.fail.disc) return J({}, 500);
      return J(Object.assign({ issuer: iss, authorization_endpoint: base + '/authorize', token_endpoint: base + '/token', jwks_uri: base + '/keys', token_endpoint_auth_methods_supported: I.methods }, I.disc)); }
    if (u === (I.disc.jwks_uri || base + '/keys')) { I.hits.jwks++; if (I.hang.jwks) return hang(init.signal); if (I.fail.jwks) return J({}, 500); return J({ keys: I.keys.map(k => k.jwk) }); }
    if (u === (I.disc.token_endpoint || base + '/token')) { I.hits.token++; if (I.hang.token) return hang(init.signal); if (I.fail.token === 302) return new Response(null, { status: 302, headers: { Location: 'https://evil.test/token' } }); if (I.fail.token) return J({ error: 'server_error' }, 500);
      const B = new URLSearchParams(String(init.body || '')), hd = new Headers(init.headers || {}), au = hd.get('Authorization') || ''; I.last = { body: B, auth: au, method: init.method };
      let id = B.get('client_id'), sec = B.get('client_secret'); if (/^Basic /.test(au)) { const [a, b] = Buffer.from(au.slice(6), 'base64').toString().split(':'); id = decodeURIComponent(a); sec = decodeURIComponent(b); }
      const x = I.codes.get(B.get('code')); I.codes.delete(B.get('code'));   // code는 한 번만
      if (init.method !== 'POST' || B.get('grant_type') !== 'authorization_code' || !x || id !== cid || sec !== I.secret || B.get('redirect_uri') !== x.redir) return J({ error: 'invalid_grant' }, 400);
      if (b64(crypto.createHash('sha256').update(B.get('code_verifier') || '').digest()) !== x.ch) return J({ error: 'invalid_grant', error_description: 'pkce' }, 400);
      if (x.opt.noToken) return J({ access_token: 'x' });
      return J({ token_type: 'Bearer', access_token: 'at-' + crypto.randomBytes(4).toString('hex'), id_token: x.opt.token || I.sign(I.claims(Object.assign({ nonce: x.nonce }, x.c)), x.opt) }); }
    return null; };
  I.wrap = orig => async (url, init) => { const u = typeof url === 'string' ? url : url && url.url ? url.url : String(url); if (new URL(u).host === new URL(iss).host || /(^|\.)evil\.test$/.test(new URL(u).host)) { const r = await I.fetch(u, init || {}); if (r) return r; throw new TypeError('fetch failed (fake idp: ' + u + ')'); } return orig(url, init); };
  return I;
}
