import { webcrypto as c } from 'node:crypto';
const u = b => Buffer.from(b).toString('base64url');
const k = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']), j = await c.subtle.exportKey('jwk', k.privateKey), p = await c.subtle.exportKey('raw', k.publicKey);
const d = await c.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), dp = await c.subtle.exportKey('raw', d.publicKey);
console.log(JSON.stringify({ key: j.d + '.' + u(p), pub: u(p), sub: u(dp), auth: u(c.getRandomValues(new Uint8Array(16))) }));
