// 도움말 영상(assets/help/*.mp4) — 부분 요청(Range)에 206으로 응답(Cloudflare Pages 정적 파일이 Range를 처리하지 않음).
// 아이폰 Safari는 이 응답이 있어야 영상을 재생함.  © ac-note.com
export async function onRequest({ request, env }) {
  const full = await env.ASSETS.fetch(new Request(request.url, { method: 'GET' }));
  if (!full.ok) return full;
  const base = { 'Content-Type': full.headers.get('Content-Type') || 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400' };
  const range = request.headers.get('Range');
  if (!range) {
    const len = full.headers.get('Content-Length');
    return new Response(request.method === 'HEAD' ? null : full.body, { status: 200, headers: len ? { ...base, 'Content-Length': len } : base });
  }
  const buf = await full.arrayBuffer(), size = buf.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  let s, e;
  if (m && m[1] !== '') { s = +m[1]; e = m[2] !== '' ? Math.min(+m[2], size - 1) : size - 1; }
  else if (m && m[2] !== '') { s = Math.max(size - +m[2], 0); e = size - 1; }
  if (s === undefined || s > e || s >= size) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
  return new Response(request.method === 'HEAD' ? null : buf.slice(s, e + 1), {
    status: 206, headers: { ...base, 'Content-Range': `bytes ${s}-${e}/${size}`, 'Content-Length': String(e - s + 1) }
  });
}
