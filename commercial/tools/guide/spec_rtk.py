"""정기 업무 — 등록 → 할 일 → 달력(예시 업무)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8914)
    try:
        ck = sv.admin(dept='운송팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('rtk', lang); await R.open(sv, ck, 'rtk', '#rtkBody'); p = R.pg; await p.wait_for_timeout(1500)
        await p.click('#rtkCfgBtn'); await p.wait_for_selector('[data-rtsm]'); await p.wait_for_timeout(500); await p.select_option('#cfgRtkStn', 'ICN'); await p.wait_for_timeout(400); await p.click('[data-rtsm]'); await p.wait_for_timeout(900); await R.tall(1000, 'add', '#cfgRtkBox', ['#cfgRtkStn', '[data-f="nm"] >> nth=0', '[data-f="cyc"] >> nth=0', '[data-f="lead"] >> nth=0'], pad=6, maxh=460)
        await p.evaluate("go('rtk')"); await p.wait_for_timeout(500); await p.select_option('#rtkStn', 'ICN'); await p.wait_for_timeout(600)
        await R.scene('정기 업무는 되풀이되는 일의 기한을 알려 줍니다.', to='home'); await R.fig('home', '#pRtk .tools >>> #rtkBody', ['.tg:has(#rtkStn)', '.rtksec >> nth=0', '#rtkBody tr.od button >> nth=0'], pad=6, maxh=560); await R.scene('끝낸 일은 완료를 누릅니다.', still=False); await R.click('#rtkBody tr.od button >> nth=0', wait=800); await R.still()
        await R.scene('달력에서는 한 달의 기한을 한눈에 봅니다.', to='cal', still=False); await R.click('#rtkV [data-v="cal"]', wait=800); await R.fig('cal', '.rtkcal', ['.rtkcl:not(:empty) >> nth=0', '.rtkc:has(.rtkcl:not(:empty)) >> nth=2'], pad=6, maxh=560)
        await R.scene('업무와 주기는 설정에서 등록합니다.', to='add', still=False); await R.click('#rtkCfgBtn', wait=900); await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
