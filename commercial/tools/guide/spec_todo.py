"""시작하기 — 메뉴 → 홈 → 처리할 일 → 꾸미기 → 도움말(가상 자료)"""
import asyncio, sys
from rec import Rec, Srv
MK = ['#grps', '#tabs', '#saveState', '.abr']
async def run(lang='ko'):
    sv = Srv(8921)
    try:
        ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('todo', lang); await R.open(sv, ck, 'todo', '#hmRole'); p = R.pg; await p.wait_for_timeout(1800)
        await R.scene('SkyDesk Works에 로그인하면 홈이 열립니다.', to='move'); await R.fig('menu', '#appbar', ['#tabRow, .abrow >> nth=0', '#tabRow >> nth=0', '#saveSt, .savest, #sv >> nth=0', '#helpBtn'], pad=0, maxh=120) if False else await p.evaluate("go('chart')"); await p.wait_for_timeout(900); await R.fig('menu', '#appbar', MK, pad=0, maxh=130); await R.still(); await p.evaluate("go('todo')"); await p.wait_for_timeout(900)
        await R.scene('위에는 오늘의 할 일 수와 현황이 나옵니다.', to='home'); await R.fig('home', '#pTodo .hmtop >>> #hmKpi', ['#pTodo .hxhead', '#hmRole', '#hmKpi'], pad=4, maxh=560)
        await R.scene('급한 일부터 오른쪽 단추로 바로 처리합니다.', still=False); await R.click('[data-hx="f"][data-v="ops"]', wait=600); await R.click('[data-hx="f"][data-v="all"]', wait=600); await R.fig('work', '#tdGrid', ['.hmi >> nth=0 >> :scope > :first-child', '[data-hx="f"][data-v="gw"]', '.hma >> nth=0'], pad=4, maxh=420)
        await R.scene('홈의 구성과 색은 내게 맞게 바꿀 수 있습니다.', to='deco', still=False); await R.click('#hmDeco', wait=700); await R.fig('deco', '#hmdPanel', ['.hmdrow >> nth=0', '.hmdrow >> nth=2', '.hmdrow >> nth=5'], pad=4, maxh=560); await R.click('[data-hmd="hero"][data-v="net"]', wait=700); await R.click('[data-hmd="x"]', wait=600); await R.still()
        await R.scene('모르는 화면에서는 도움말을 누르세요.', to='help', still=False); await R.click('#helpBtn', wait=1500); await R.still(); await p.click('.hghome >> nth=0'); await p.wait_for_timeout(900); await R.still(); await R.fig('help', '#help', ['#hgNav', '.hgcard .hgstar, .hgstar >> nth=0', '[data-hg="ed"]'], pad=0, maxh=620)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
