"""공급 동향 — 조건 · 요약 → 경쟁사 증편 → 흐름 → 노선 → 자료 대조(공개 통계)"""
import asyncio, sys
from rec import Rec, Srv
from raw import serve
async def run(lang='ko'):
    sv = Srv(8908)
    try:
        ck = sv.admin(dept='노선기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('sup', lang); await R.open(sv, ck, 'net', '#ntQ'); p = R.pg; await serve(p); await p.evaluate("go('mkt')"); await p.wait_for_selector('#mkLfB tr'); await p.evaluate("go('sup')"); await p.wait_for_selector('#spDay svg, #spDay *', timeout=60000); await p.wait_for_timeout(3500)
        await R.scene('공급 동향에서는 어제까지 실제로 다닌 편을 봅니다.', to='home'); await R.fig('home', '#pSup', ['#spDays', '#spCmp', '.chk:has(#spWd), label:has(#spWd)', '#spSc', '.tools .msg, #spInfo', '.kpis.spk'], pad=6, maxh=560); await R.hl('.kpis.spk')
        A = '.card.spal'; await R.scene('우리 노선에서 편을 늘린 경쟁사를 알려 줍니다.', to='alert', still=False); await R.move(A + ' h3'); await R.fig('alert', A, ['table tr >> nth=1', '#spAlN', 'table tr >> nth=1 >> td >> nth=5'], pad=6, maxh=420)
        O = '.card:has(h3:has-text("자사 노선 경쟁 현황"))'; await R.scene('노선마다 우리 점유율과 경쟁사를 나란히 비교합니다.', still=False); await R.move(O + ' h3'); await R.fig('own', O, ['table tr >> nth=1 >> td >> nth=3', 'table tr >> nth=1 >> td >> nth=4', 'table tr >> nth=1 >> td >> nth=5'], pad=6, maxh=420)
        await R.scene('날마다의 좌석과 늘어난 노선, 줄어든 노선입니다.', to='trend', still=False); await R.move('.card:has(#spDay) h3'); await R.fig('day', '.card:has(#spDay)', ['#spDay'], pad=6, maxh=330); await R.fig('chg', '#spChg', ['h4 >> nth=0', 'h4 >> nth=1'], pad=6, maxh=430)
        await R.scene('노선을 찾아 누르면 항공사마다의 편수와 좌석이 표시됩니다.', to='route', still=False); await R.type('#spLfQ', 'ICN DAD', step=2); await p.wait_for_timeout(500); await R.still(); await R.click('#spLfB tr >> nth=0', wait=1800); await p.evaluate("document.getElementById('spLf').scrollIntoView({block:'start'});scrollBy(0,-120)"); await p.wait_for_timeout(300); await R.still(); await R.fig('route', '#pSup', ['#spLfB tr >> nth=0 >> td >> nth=2', '#spRd'], pad=0, maxh=700, mpre="()=>document.getElementById('spLf').scrollIntoView()") if False else await R.fig('route', '#spRd', ['.kpis, h3', 'table'], pad=6, maxh=700)
        await p.click('#spReset'); await p.wait_for_timeout(2000); await R.scene('한 달에 한 번 두 자료가 비슷한지 확인합니다.', to='data', still=False); await p.evaluate("document.getElementById('spCmpBox').open=true"); await R.move('#spCmpBox summary'); await R.fig('cmp', '#spCmpBox', ['table >> nth=0', '#spChkOk'], pad=6, maxh=600)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
