"""지점 보고 — 기간 → 핵심 지표 → 지연 원인 → 메모(예시 실적)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8912)
    try:
        ck = sv.admin(dept='운송팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('srp', lang); await R.open(sv, ck, 'srp', '#srpDoc h1'); p = R.pg; await p.wait_for_timeout(1500)
        await R.scene('지점 보고는 기록을 모아 보고서를 만듭니다.', to='home'); await R.fig('home', '#pSrp .tools >>> #srpDoc .lead', ['.tg:has(#srpStn)', '#srpK', '.tg:has(#srpD)', '#srpDoc .lead'], pad=6, maxh=420)
        await R.click('#srpK [data-v="M"]', wait=700); await R.click('#srpK [data-v="W"]', wait=700)
        await p.evaluate("()=>{document.querySelector('#srpDoc .srks').scrollIntoView();scrollBy(0,-170)}"); await R.scene('앞 기간과의 차이와 목표 미달을 표시해 줍니다.', to='read'); await R.fig('kpi', '#srpDoc .srks', ['.srk >> nth=1 >> .d', '.srk >> nth=2 >> .d'], pad=6, maxh=420)
        await p.evaluate("()=>{document.querySelector('#srpDoc .sr2').scrollIntoView();scrollBy(0,-110)}"); await R.scene('날짜마다의 정시 편수와 늦은 까닭입니다.'); await R.fig('delay', '#srpDoc .sr2', ['section >> nth=0 >> table', 'section >> nth=1'], pad=6, maxh=520)
        await p.evaluate("()=>{const t=document.querySelector('#srpDoc textarea');t.scrollIntoView({block:'center'})}"); await R.scene('본사에 부탁할 일은 메모로 적습니다.', to='write', still=False); await R.type('#srpDoc textarea', '휠체어 요청이 늘어 오전 시간대 지원 인원 1명 추가를 요청합니다.', step=4); await R.still(); await R.fig('memo', '#srpDoc h2:has-text("업무") >>> #srpDoc textarea', ['h2:has-text("업무") + *', '#srpDoc textarea'], pad=8, maxh=360)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
