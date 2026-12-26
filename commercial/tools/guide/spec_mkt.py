"""시장 분석 — 조건 → 노선 탑승률 → 노선 상세 → 흐름 → 노선 검토서(공개 통계와 실적 자료)"""
import asyncio, sys
from rec import Rec, Srv
from raw import serve
async def run(lang='ko'):
    sv = Srv(8907)
    try:
        ck = sv.admin(dept='노선기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('mkt', lang); await R.open(sv, ck, 'net', '#ntQ'); p = R.pg; await serve(p); await p.evaluate("go('mkt')"); await p.wait_for_selector('#mkLfB tr'); await p.wait_for_timeout(2500)
        await R.scene('시장 분석에서는 한국을 오가는 모든 항공사의 실적을 봅니다.', to='home'); await R.fig('home', '#pMkt', ['.tg:has(#mkQuick)', '#mkCmp', '#mkReg', '#mkSrcMode', '.kpis.mkk'], pad=6, maxh=560); await R.hl('.kpis.mkk')
        await R.scene('노선이나 도시를 적으면 항공사마다의 탑승률이 표시됩니다.', to='lf', still=False); await R.move('#mkLfQ'); await R.fig('lf', '#mkLf', ['#mkLfQ', '#mkLfB tr >> nth=0 >> td >> nth=2', '#mkLfB tr >> nth=0 >> td >> nth=4', '.mkown >> nth=0'], pad=6, maxh=460); await R.type('#mkLfQ', 'ICN NRT', step=2); await p.wait_for_timeout(500); await R.still()
        await R.scene('줄을 누르면 그 노선의 경쟁 상황이 자세히 표시됩니다.', to='detail', still=False); await R.click('#mkLfB tr >> nth=0', until='#mkRd', wait=1500); await p.evaluate("document.getElementById('mkRd').scrollIntoView({block:'start'});scrollBy(0,-120)"); await p.wait_for_timeout(400); await R.still(); await R.fig('detail', '#mkRd', ['#mkRdC', 'table'], pad=6, maxh=700)
        await p.click('#mkReset'); await p.wait_for_timeout(1500); await R.scene('지역마다 손님이 얼마나 늘었는지 봅니다.', to='trend', still=False); await R.move('.card:has([data-mkreg]) h3')
        G = "()=>{const k=%s;document.querySelectorAll('#pMkt .card').forEach(c=>{c.dataset.h=c.style.display;c.style.display=k.some(s=>c.querySelector(s)||c.matches(s))?'':'none'})}"; Z = "()=>document.querySelectorAll('#pMkt .card').forEach(c=>c.style.display=c.dataset.h||'')"
        async def only(name, sels, marks, **k): await p.evaluate(G % str(sels)); await p.wait_for_timeout(200); await R.fig(name, '.mkgrid:has(.card)', marks, pad=6, mpre=G % str(sels), **k); await p.evaluate(Z)
        await only('region', ['#mkYr', '[data-mkreg]'], ['.card:has(#mkYr) h3', '.card:has([data-mkreg]) h3'], maxh=440)
        await only('newx', ['#mkNew', '[data-mkrt2].mkcr'], ['#mkNew h3', '.card:has(.mkcr) h3 >> nth=0'], maxh=560)
        await R.scene('좌석이 손님보다 빨리 늘어난 노선은 조심해야 합니다.', still=False); await R.move('#mkOver h3'); await R.fig('over', '#mkOver', ['h3'], pad=6, maxh=360)
        await p.click('#mkHmv [data-v] >> nth=1'); await p.wait_for_timeout(500); await R.scene('계절성에서 언제 손님이 많은지 확인합니다.', still=False); await p.evaluate("document.getElementById('mkHm').closest('.card').scrollIntoView({block:'center'})"); await p.wait_for_timeout(400); await R.still(); await R.move('#mkHmv'); await R.fig('season', '.card:has(#mkHm)', ['#mkHmv', '#mkHm'], pad=6, maxh=460)
        await R.scene('노선 검토서는 시장과 손익을 몇 쪽으로 정리해 줍니다.', to='report', still=False); await p.fill('#mkQ', 'ICN-KIX'); await p.wait_for_timeout(600); await R.move('#mkRtT tr >> nth=1'); await R.click('#mkRtT button >> nth=-1', until='#rrDlg:not([hidden]) #rrBody *', wait=1200); await R.fig('rr', '#rrDlg .gbox', ['.rrin', '#rrBody .rvsm', '#rrBody .rvk'], pad=0, maxh=700); await p.evaluate("document.getElementById('rrBody').scrollTo(0,700)"); await p.wait_for_timeout(300); await R.still()
        await p.evaluate("()=>{document.getElementById('rrDlg').hidden=true;document.body.classList.remove('modal')}"); await p.evaluate('scrollTo(0,0)'); await p.wait_for_timeout(500); await R.scene(to='data'); await R.move('#mkCmpBtn'); await R.click('#mkCmpBtn', wait=1200); await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
