// SkyDesk Commercial — Cloudflare Worker
// 1) public/ 정적 사이트 제공  2) 15분마다(cron) GitHub의 「실시간 운항 수집」을 실행시킴  3) 한국 시각 07:00 · 12:00 · 18:00에 「업계 동향 수집」을 실행시킴
// GitHub 자체 예약 실행이 늦거나 빠지는 문제를 피하기 위한 정확한 시계 역할입니다.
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
    return env.ASSETS.fetch(req);
  }
};
