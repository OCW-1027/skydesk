// 도움말 영상(assets/help/<언어>_<화면>.mp4) — R2(바인딩 HELP_R2, 키 skydesk/help/<파일>)에서 읽고, 없으면 사이트 파일에서 읽음.
// 부분 요청(Range)에 206으로 응답: 아이폰 Safari는 이 응답이 있어야 영상을 재생하고, 목차의 시각으로 옮길 수 있음.  © ac-note.com
const NAME = /^(ko|en)_[a-z]{2,8}\.mp4$/;
const HEAD = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' };
/** 'bytes=…' → [시작, 끝] · 전체는 null · 잘못된 범위는 false */
export function span(h, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((h || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  const s = m[1] !== '' ? +m[1] : Math.max(size - +m[2], 0), e = m[1] !== '' && m[2] !== '' ? Math.min(+m[2], size - 1) : size - 1;
  return s > e || s >= size || (m[1] === '' && +m[2] === 0) ? false : [s, e];
}
export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const file = String(params.file || ''), only = request.method === 'HEAD';
  if (!NAME.test(file)) return new Response('Not found', { status: 404 });
  let size, read;   // read(시작, 끝) = 그 구간의 내용
  const key = 'skydesk/help/' + file, o = env.HELP_R2 ? await env.HELP_R2.head(key).catch(() => null) : null;
  if (o) { size = o.size; read = async (s, e) => { const r = await env.HELP_R2.get(key, { range: { offset: s, length: e - s + 1 } }); return r ? r.body : null; }; }
  else {
    const a = await env.ASSETS.fetch(new Request(new URL('/assets/help/' + file, request.url), { method: 'GET' }));
    if (!a.ok || !/video/.test(a.headers.get('Content-Type') || '')) return new Response('Not found', { status: 404 });
    const b = await a.arrayBuffer(); size = b.byteLength; read = async (s, e) => b.slice(s, e + 1);
  }
  const r = span(request.headers.get('Range'), size);
  if (r === false) return new Response(null, { status: 416, headers: { ...HEAD, 'Content-Range': `bytes */${size}` } });
  const [s, e] = r || [0, size - 1], body = only ? null : await read(s, e);
  if (!only && !body) return new Response('Not found', { status: 404 });
  return new Response(body, { status: r ? 206 : 200, headers: { ...HEAD, 'Content-Length': String(e - s + 1), ...(r ? { 'Content-Range': `bytes ${s}-${e}/${size}` } : {}) } });
}
