// SkyDesk Commercial — Cloudflare Worker
// 1) 화면 파일은 보내지 않음(3.205.0부터)  2) 15분마다(cron) GitHub의 「실시간 운항 수집」을 실행시킴  3) 한국 시각 07:00 · 12:00 · 18:00에 「업계 동향 수집」을 실행시킴
// GitHub 자체 예약 실행이 늦거나 빠지는 문제를 피하기 위한 정확한 시계 역할입니다.
// 4) /kick-news: 홍보 · 마케팅 책임자의 「지금 수집」 단추(SkyDesk 사이트에서만, 10분에 한 번)
// 필요한 비밀값: GH_TOKEN (GitHub 세분화 토큰, skydesk 저장소 Actions 읽기·쓰기)  © ac-note.com
const REPO = 'OCW-1027/skydesk', WF = 'live.yml', NEWS = 'news.yml', NEWS_AT = ['22:00', '03:00', '09:00'];   // NEWS_AT = UTC(= 한국 07:00 · 12:00 · 18:00)

async function kick(env, wf) {
  if (!env.GH_TOKEN) return { ok: false, msg: 'GH_TOKEN 비밀값이 없습니다' };
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${wf || WF}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.GH_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'skydesk-cron'
    },
    body: JSON.stringify({ ref: 'main' })
  });
  const t = r.status === 204 ? '' : (await r.text()).slice(0, 200);
  return { ok: r.status === 204, status: r.status, msg: t };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(kick(env, WF).then(x => console.log('수집 실행 요청', JSON.stringify(x))));
    const d = new Date(event.scheduledTime || Date.now()), hm = String(d.getUTCHours()).padStart(2, '0') + ':' + String(Math.floor(d.getUTCMinutes() / 15) * 15).padStart(2, '0');
    if (NEWS_AT.includes(hm)) ctx.waitUntil(kick(env, NEWS).then(x => console.log('업계 동향 수집 요청', JSON.stringify(x))));
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/cron-status') {
      // 토큰 값은 절대 내보내지 않고, 있는지만 알려 줌
      return Response.json({ token: !!env.GH_TOKEN, cron: '*/15 * * * *', repo: REPO, news: NEWS_AT },
        { headers: { 'Cache-Control': 'no-store' } });
    }
    if (u.pathname === '/kick-news') return kickNews(req, env);
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });   // 3.205.0: 이 주소로는 화면 파일을 보내지 않음(화면은 입장 확인이 있는 사이트에서만)
  }
};

/* 3.101.2 업계 동향 「지금 수집」(홍보 · 마케팅 책임자 단추): SkyDesk 사이트에서 온 요청만, 최근 10분 안에 돌았거나 도는 중이면 다시 돌리지 않음. 토큰은 밖으로 나가지 않음 */
const KICK_ORIGINS = ['https://liberaura-works.pages.dev', 'https://skydesk-commercial.pages.dev'];   // 새 주소 · 옛 주소(12/25부터 둘 다 씀)
async function kickNews(req, env) {
  const o = req.headers.get('Origin') || '', okO = KICK_ORIGINS.includes(o) || /^https:\/\/[a-z0-9-]+\.(liberaura-works|skydesk-commercial)\.pages\.dev$/.test(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
  const H = { 'Access-Control-Allow-Origin': okO ? o : 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method !== 'POST') return Response.json({ ok: false, msg: 'POST만 됩니다' }, { status: 405, headers: H });
  if (!okO) return Response.json({ ok: false, msg: '허용되지 않은 곳에서 온 요청입니다' }, { status: 403, headers: H });
  if (!env.GH_TOKEN) return Response.json({ ok: false, msg: '수집 실행 설정(GH_TOKEN)이 없습니다' }, { status: 503, headers: H });
  /* W541-12: 실행 상태를 확인하지 못하면 실행 요청을 보내지 않음(중복 실행 방지) — 잠시 뒤 다시 누르도록 안내 */
  const RETRY = () => Response.json({ ok: false, retry: 1, msg: '수집 상태를 확인하지 못했습니다. 1~2분 뒤 다시 눌러 주세요.' }, { status: 503, headers: H });
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${NEWS}/runs?per_page=1`, { headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'skydesk-cron' } });
    if (!r.ok) return RETRY();
    const j = await r.json(), x = (j.workflow_runs || [])[0];
    if (x && (x.status !== 'completed' || Date.now() - Date.parse(x.created_at) < 10 * 60e3)) return Response.json({ ok: true, busy: 1, at: x.created_at, st: x.status }, { headers: H });
  } catch (e) { return RETRY(); }
  const k = await kick(env, NEWS);
  return Response.json({ ok: k.ok, started: k.ok ? 1 : 0, msg: k.ok ? '' : '수집을 시작하지 못했습니다(' + (k.status || '') + ')' }, { status: k.ok ? 200 : 502, headers: H });
}
