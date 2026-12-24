"""기재 — 목록 → 등록 → 블록(가상 비행기)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8923)
    try:
        ck = sv.admin(dept='운항기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('fleet', lang); await R.open(sv, ck, 'fleet', '#flTbl tr'); p = R.pg; await p.wait_for_timeout(1800)
        F = lambda i: f'.form:has({i})'
        await R.scene('기재에서는 회사의 비행기를 관리합니다.', to='list'); await R.fig('list', F('#flTbl'), ['#flCount', '.fld:has(#flQ)', '#flTbl tr:has(td) >> nth=0 >> td >> nth=4', '#flTbl tr:has(td) >> nth=0 >> td >> nth=-1'], pad=6, maxh=420)
        await R.scene('등록부호와 좌석을 적고 도입일을 정합니다.', to='add', still=False); await R.type('#aReg', 'HL8799', step=2); await p.select_option('#aType', index=5) if await p.locator('#aType option').count() > 5 else None; await p.fill('#aJ', '0'); await p.fill('#aW', '0'); await p.fill('#aY', '189'); await p.fill('#aIn', '2027-03-01'); await R.still(); await R.fig('add', F('#aReg'), ['.fields:has(#aReg)', '.fld:has(#aY)', '.fld:has(#aIn)', '#aAdd'], pad=6, maxh=360); await R.click('#aAdd', wait=800)
        await R.scene('정비 기간을 넣으면 그동안 편이 배정되지 않습니다.', to='block', still=False); await R.type('#bLabel', 'A-CHK', step=2); await p.fill('#bTime', '02:00'); await p.fill('#bHrs', '12'); await R.still(); await R.fig('block', F('#bTail'), ['.fields:has(#bTail)', '.fld:has(#bLabel)', '.fields:has(#bDay)'], pad=6, maxh=360); await R.click('#bAdd', wait=800); await p.evaluate("go('chart')"); await p.wait_for_timeout(1600); await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
