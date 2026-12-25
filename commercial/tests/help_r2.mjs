// 도움말 영상 서버 코드 시험: cp 'functions/assets/help/[file].js' <시험 폴더>/_help_fn.mjs 뒤 node help_r2.mjs
import { onRequest, span } from './_help_fn.mjs';
const D = new Uint8Array(1000).map((_, i) => i % 251); let hits = 0;
const R2 = { head: async k => k === 'skydesk/help/ko_wk.mp4' ? { size: 1000 } : null, get: async (k, { range }) => { hits++; return { body: new Blob([D.slice(range.offset, range.offset + range.length)]).stream() }; } };
const ASSETS = { fetch: async r => /ko_old\.mp4|ko_wk\.mp4/.test(r.url) ? new Response(D.slice(0, 500), { headers: { 'Content-Type': 'video/mp4' } }) : new Response('<html>', { headers: { 'Content-Type': 'text/html' } }) };
const go = (file, h = {}, env = { HELP_R2: R2, ASSETS }, method = 'GET') => onRequest({ request: new Request('https://x.y/assets/help/' + file, { headers: h, method }), env, params: { file } });
let bad = 0; const ck = (c, n) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; };
let r = await go('ko_wk.mp4'); ck(r.status === 200 && (await r.arrayBuffer()).byteLength === 1000, 'R2 전체');
r = await go('ko_wk.mp4', { Range: 'bytes=0-1' }); ck(r.status === 206 && r.headers.get('content-range') === 'bytes 0-1/1000' && (await r.arrayBuffer()).byteLength === 2, 'R2 앞 두 바이트(아이폰 첫 요청)');
r = await go('ko_wk.mp4', { Range: 'bytes=900-' }); { const b = new Uint8Array(await r.arrayBuffer()); ck(b.length === 100 && b[0] === 900 % 251, 'R2 중간부터'); }
r = await go('ko_wk.mp4', { Range: 'bytes=-50' }); ck(r.headers.get('content-range') === 'bytes 950-999/1000', 'R2 끝 50');
r = await go('ko_wk.mp4', { Range: 'bytes=2000-' }); ck(r.status === 416, '범위 밖 416');
hits = 0; r = await go('ko_wk.mp4', {}, undefined, 'HEAD'); ck(r.status === 200 && r.headers.get('content-length') === '1000' && hits === 0, 'HEAD');
r = await go('ko_old.mp4', { Range: 'bytes=10-19' }); ck(r.status === 206 && r.headers.get('content-range') === 'bytes 10-19/500', 'R2에 없으면 사이트 파일');
r = await go('ko_wk.mp4', {}, { ASSETS }); ck((await r.arrayBuffer()).byteLength === 500, 'R2 연결 전');
r = await go('ko_none.mp4'); ck(r.status === 404, '없는 영상 404');
for (const f of ['../v/x.mp4', 'ko_wk.mp4%2F..', 'ko_wk.txt', 'v/secret.mp4']) ck((await onRequest({ request: new Request('https://x.y/a'), env: { HELP_R2: R2, ASSETS }, params: { file: f } })).status === 404, '다른 파일은 열리지 않음 ' + f);
r = await go('ko_wk.mp4', {}, undefined, 'POST'); ck(r.status === 405, 'POST 거절'); process.exit(bad ? 1 : 0);
