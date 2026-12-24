"""연계 현황 — 표(예시 상태)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8925)
    try:
        ck = sv.admin(dept='IT팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('itg', lang); await R.open(sv, ck, 'itg', '#itgBody table'); p = R.pg; await p.wait_for_timeout(1800)
        C = lambda n: f'#itgBody tbody tr >> nth=0 >> td >> nth={n}'
        await R.scene('연계 현황은 자료가 어디에서 오는지 보여 줍니다.', to='home'); await R.fig('home', '#itgBody', [C(0), C(1), C(2), C(4), C(5)], pad=6, maxh=460); await R.hl('#itgBody tbody tr', nth=0); await R.scene('연결 키는 두 시스템의 자료를 이어 주는 값입니다.', still=False); await R.hl('#itgBody tbody tr', nth=1); await R.hl('#itgBody tbody tr', nth=2)
        await R.scene('도입할 때는 이 표의 차례대로 확인하면 됩니다.', to='intro', still=False); await R.hl('#itgBody tbody tr', nth=6)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
