"""근무표 — 준비(패턴 · 직원) → 요청 → 자동 초안 → 확정(가상 직원 18명)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8915)
    try:
        ck = sv.admin(dept='운송팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('sft', lang); await R.open(sv, ck, 'sft', '#sfTab'); p = R.pg; await p.wait_for_timeout(1500)
        T = lambda v: p.click(f'#sfTab [data-v="{v}"]')
        await p.click('button:has-text("예시 자료 불러오기")'); await p.wait_for_timeout(1000)
        await R.scene('근무표에서는 한 달 근무를 짜고 점검합니다.', to='home'); await R.fig('home', '#pSft', ['.tg:has(#sfYm)', '#sfTab', '#sfPal', '#sfTbl thead', '#sfChk'], pad=6, maxh=660)
        await T('pat'); await p.wait_for_timeout(500); await R.scene('먼저 근무 시간과 직원의 자격을 등록합니다.', to='ready'); await R.fig('pat', '#sf-pat', ['tr >> nth=1 >> td >> nth=0', 'tr >> nth=1 >> td >> nth=4', 'tr >> nth=1 >> td >> nth=8'], pad=6, maxh=420)
        await T('emp'); await p.wait_for_timeout(500); await R.still(); await R.fig('emp', '#sf-emp', ['tr >> nth=1 >> td >> nth=2', 'tr >> nth=1 >> td >> nth=4', 'tr >> nth=1 >> td >> nth=5', 'tr >> nth=1 >> td >> nth=8'], pad=6, maxh=420)
        await T('req'); await p.wait_for_timeout(500); await R.scene('쉬고 싶은 날을 모읍니다.', to='req'); await R.fig('req', '#sf-req', ['.fields >> nth=0', 'table'], pad=6, maxh=460)
        await T('ros'); await p.wait_for_timeout(500); await R.scene('자동 초안을 누르면 조건에 맞게 짜 줍니다.', to='auto', still=False); await R.click('#sfAuto', until='#sfaRun', wait=600); await R.click('#sfaMode button >> nth=1', wait=400); await R.fig('auto', '.sfabox', ['.fld:has(#sfaMode)', '.fld:has(#sfaPri)'], pad=0, maxh=460); await R.click('#sfaRun', until='#sfaOk', wait=900); await R.scene('어긋난 곳이 얼마나 줄었는지 보여 줍니다.', still=False); await R.still(); await R.tall(1000, 'result', '.sfabox', ['.sfakp', '.sfaum', '#sfaAgain'], pad=0, maxh=980)
        await R.click('#sfaOk', wait=800); await R.scene('막음이 없으면 확정합니다.', to='fix', still=False); await R.still(); await R.fig('fix', '#pSft', ['#sfChk .sfchh, #sfChk >> nth=0', '#sfPal button:has-text("잠금")', '#sfFix'], pad=6, maxh=560); await R.move('#sfFix')
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
