"""경영 지표 — 요약 · 핵심 지표 → 지역별 → 인원(예시 값)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8916)
    try:
        ck = sv.admin(dept='경영기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('kpi', lang); await R.open(sv, ck, 'kpi', '#kpDoc h1'); p = R.pg; await p.wait_for_timeout(1500)
        await R.scene('경영 지표는 회사의 성적을 한 장으로 보여 줍니다.', to='home'); await R.tall(900, 'home', '#pKpi .tools >>> #kpDoc .srks', ['#kpK', '.tg:has(#kpSc)', '#kpDoc .lead', '#kpDoc .srks'], pad=6, maxh=700)
        await R.scene('번 돈인 RASK가 쓴 돈인 CASK보다 크면 이익입니다.', to='term', still=False); await R.hl('#kpDoc .srk', nth=5); await R.hl('#kpDoc .srk', nth=6)
        await R.scene('지역이나 노선마다 비교할 수 있습니다.', to='split', still=False); await R.click('#kpBy [data-v="rk"]', wait=700); await p.evaluate("()=>{document.querySelector('#kpDoc table.pay').scrollIntoView();scrollBy(0,-150)}"); await R.still(); await R.click('#kpBy [data-v="rg"]', wait=700) if False else None
        await p.evaluate("()=>{scrollTo(0,0);document.querySelector('#kpBy [data-v=rg]').click()}"); await p.wait_for_timeout(700); await R.fig('split', '#kpDoc .srscr >> nth=0', ['tbody', 'tbody tr >> nth=0 >> td >> nth=8'], pad=6, maxh=420)
        await p.evaluate("()=>{const h=[...document.querySelectorAll('#kpDoc h2')].find(e=>/인원|Headcount/.test(e.textContent));h.scrollIntoView();scrollBy(0,-110)}"); await R.scene('인원도 함께 봅니다.', to='people'); await R.tall(1000, 'people', '#kpDoc h2:has-text("인원") >>> #kpDoc table >> nth=1', ['#kpDoc .srks >> nth=1', '#kpDoc table >> nth=1'], pad=6, maxh=600)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
