"""설정 — 공통 → 백업 · 휴지통 → 부서 기준(가상 자료)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8924)
    try:
        ck = sv.admin(dept='운항기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('cfg', lang); await R.open(sv, ck, 'cfg', '#cfgDept'); p = R.pg; await p.wait_for_timeout(1800)
        F = lambda i: f'.form:has({i})'
        await p.evaluate("go('sched')"); await p.wait_for_timeout(700); await p.click('#patTbl button.danger >> nth=0'); await p.wait_for_timeout(300); await p.click('#cfm button:has-text("확인")'); await p.wait_for_timeout(600); await p.evaluate("go('cfg')"); await p.wait_for_timeout(900)
        await R.scene('설정에서는 글자 크기와 처음 화면을 바꿉니다.', to='my'); await R.fig('my', '#pgCfg', ['#cfgDept', '#segFz', '.fld:has(#homePg)'], pad=0, maxh=460); await R.click('#segFz [data-v="1.12"]', wait=700); await R.still(); await R.click('#segFz [data-v="1"]', wait=500)
        await p.evaluate("()=>{document.getElementById('exBtn').closest('.form').scrollIntoView({block:'center'})}"); await R.scene('자료를 파일로 받아 두고, 지운 것은 휴지통에서 복원합니다.', to='save'); await R.fig('backup', F('#exBtn'), ['#exBtn', '#imBtn', '#rsAll'], pad=6, maxh=360); await p.evaluate("()=>{document.getElementById('trTbl').closest('.form').scrollIntoView({block:'center'})}"); await R.still(); await R.fig('trash', F('#trTbl'), ['#trTbl tr:has(td) >> nth=0', '#trTbl button >> nth=0'], pad=6, maxh=300)
        await p.evaluate("scrollTo(0,0)"); await R.scene('부서를 고르면 그 부서의 업무 기준이 표시됩니다.', to='dept', still=False); await R.click('#cfgDept [data-v="sal"]', wait=700); await R.fig('alert', '#pgCfg .form:has(table):visible >> nth=0', ['input[type=checkbox] >> nth=0', 'select >> nth=0'], pad=6, maxh=460)
        await R.scene('운항 기준은 바차트의 점검에 쓰입니다.', to='ops', still=False); await R.click('#cfgDept [data-v="ops"]', wait=700); await R.tall(1000, 'ops', '#pgCfg .form:visible >> nth=0', ['input[type=checkbox] >> nth=0', '.fld:has-text("B737 국내")', 'button:has-text("커퓨 저장")', 'button:has-text("기상 기준 저장")'], pad=6, maxh=820)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
