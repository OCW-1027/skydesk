"""실시간 운항 — 요약 · 표 → 위치 → 바차트 표시 → 실제 기재(예시 자료)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8910)
    try:
        ck = sv.admin(dept='운항통제팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('live', lang); await R.open(sv, ck, 'live', '#lvTbl tr'); p = R.pg; await p.wait_for_timeout(2500)
        T = '.form:has(#lvTbl)'
        await R.scene('실시간 운항은 공항의 운항 현황을 우리 계획과 비교합니다.', to='home'); await R.fig('home', '#pLive', ['#lvK', '#lvMsg'], pad=6, maxh=420); await R.hl('#lvK')
        await R.scene('늦은 편과 취소된 편만 골라 볼 수 있습니다.', still=False); await R.click('#lvFlt [data-f="imp"]', wait=700); await R.fig('list', T, ['#lvFlt', '#lvTbl tr >> nth=1 >> td >> nth=4', '#lvTbl tr >> nth=1 >> td >> nth=11', '#lvTbl [data-lvgo] >> nth=0'], pad=6, maxh=460)
        await p.evaluate("document.getElementById('lvPos').scrollIntoView();scrollBy(0,-110)"); await p.wait_for_timeout(400); await R.scene('지금 날고 있는 우리 비행기의 위치도 봅니다.', to='pos'); await R.fig('pos', '#lvPos', ['.fields >> nth=0', '#lvPosMap .lvpbar, #lvPosMap button >> nth=0', '#lvPosMap svg'], pad=6, maxh=620)
        await p.evaluate('scrollTo(0,0)'); await R.scene('바차트에 실제 시각을 함께 표시할 수 있습니다.', to='chart', still=False); await R.move('#lvMode'); await R.fig('mode', '#pLive .tools', ['.tg:has(#lvSrc)', '.tg:has(#lvMode)'], pad=6, maxh=200); await p.select_option('#lvMode', '2'); await p.evaluate("go('chart')"); await p.wait_for_timeout(1800); await R.still()
        await p.evaluate("go('live')"); await p.wait_for_timeout(1200); await p.select_option('#lvMode', '1'); await R.scene('실제로 투입된 비행기가 다르면 한 번에 맞춥니다.', to='sync', still=False); await R.move('#lvSyAll'); await R.fig('sync', '#lvSync', ['.fld:has(#lvSyD)', '#lvSyAll', '#lvSyK', '#lvSyTbl [data-sy1] >> nth=0'], pad=6, maxh=560); await R.click('#lvSyAll', wait=1500)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
