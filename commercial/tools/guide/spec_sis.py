"""영업 실적 분석 — 조건 → 노선별 · 편별 → 판매채널 · 여행사 → 예약 시점 → 보고서 · 공유 · 직접 분석 → 수익성 · 계획(가상 실적)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); R = Rec('sis', lang); await R.open(sv, ck, 'sis', '#sisBody [data-sv]'); p = R.pg; b = '#sisBody'; V = '#sisV'; sf = lambda i: f'.sisf .sfr >> nth={i}'
        await p.add_style_tag(content='.sisnote{display:none!important}')
        async def tab(v, w='#sisV .scard'): await p.evaluate('scrollTo(0,0)'); await p.click(f'[data-sv="{v}"]'); await p.wait_for_selector(w); await p.wait_for_timeout(900)
        await p.wait_for_selector('.siskp'); await p.wait_for_timeout(900)
        await R.scene('영업 실적 분석에서는 위에서 조건을 고르고 아래에서 결과를 봅니다.', to='home'); await R.fig('home', b, ['.sisv', sf(0), sf(1), sf(2) , sf(5), '.siskp'], pad=6, maxh=700); await R.hl('.sisf')
        await R.scene('노선별 화면에서 달라진 노선을 찾습니다.', '노선을 누르면 편마다의 실적이 표시됩니다.', still=False, to='rt'); await R.click('[data-sv="rt"]', until='#sisV .stbl', wait=900); await R.fig('rt', V, ['.sfr:has([data-sby])', '.stbl thead', '.stbl tbody tr >> nth=0 >> td.sc >> nth=0', '.stbl tbody td >> nth=-1' if False else '.stbl tbody tr >> nth=4 >> td >> nth=-1'], pad=6, maxh=560); await R.click('tr[data-srt="ICN-NRT"]', until='#sisV .scard >> nth=1', wait=1100); await R.fig('fl', V, ['.scard >> nth=0 >> h4', '.sisg2', '.scard:has(.stbl)'], pad=6, maxh=700); await p.click('[data-rtc]'); await p.wait_for_timeout(700)
        await tab('ch'); await R.scene('판매채널에서는 앱, 홈페이지, 여행사 가운데 어디에서 팔렸는지 봅니다.', to='ch'); await R.fig('ch', V, ['.scard >> nth=0', '.scard:has(.stbl)'], pad=6, maxh=700)
        await R.scene('여행사를 누르면 그 여행사가 판 노선이 표시됩니다.', still=False); await R.click('[data-sv="ag"]', until='tr[data-sagr]', wait=900); await R.fig('ag', V, ['.siskp', '.sfr:has([data-sagt])', 'tr[data-sagr] >> nth=0'], pad=6, maxh=520); await R.click('tr[data-sagr] >> nth=3', wait=1300); await p.click('[data-sagx] >> nth=0'); await p.wait_for_timeout(600)
        await tab('fc'); await R.scene('운임과 예약 시점에서는 손님이 며칠 전에 얼마에 샀는지 봅니다.', to='fc'); await R.fig('fc', V, ['.srmsg', '.siskp', '.sisg2 .scard >> nth=0', '.sisg2 .scard >> nth=1'], pad=6, maxh=700)
        await tab('rpt', '#sisV .srbar'); await R.scene('보고서는 종류와 달을 고르면 바로 만들어집니다.', '결론 문장과 그래프가 함께 표시됩니다.', to='rpt'); await R.fig('rpt', V, ['.srbar .sfr:has([data-srpt])', '.srbar .sfr:has([data-srpm])', '.srbar .sfr:has([data-srlang])', '.srbar .sfr:has([data-srpa])', '#sarDoc .srmsg >> nth=0'], pad=6, maxh=700); await R.move('#sarDoc .srmsg >> nth=0'); await p.wait_for_timeout(200)
        await p.evaluate('scrollTo(0,0)'); await R.scene('공유를 누르면 링크와 결론을 메신저로 보냅니다.', still=False); await R.still(); await R.click('[data-srpa="share"]', until='#sarShTx', wait=600); await p.evaluate("()=>{const e=document.getElementById('sarShTx');e.value=e.value.replace(/http:\/\/localhost:\d+/,'https://works.example.com')}"); await R.fig('share', '#mgDc', ['#sarShTx', '.srshare .wkchips, .srshare .srsch, .srshare div >> nth=-1'], pad=8, maxh=520); await p.click('#mgDx'); await p.wait_for_timeout(400)
        await tab('rep'); await p.click('[data-srr="reg"]'); await p.wait_for_timeout(500); await p.click('[data-src="q"]') ; await p.wait_for_timeout(500); await p.click('[data-srk="rev"]'); await p.wait_for_timeout(900); await R.scene('직접 분석에서는 원하는 표를 스스로 만듭니다.'); await R.fig('rep', V, ['.sfr:has([data-srr])', '.sfr:has([data-src])', '.sfr:has([data-srk])', '.sfr:has([data-sra])'], pad=6, maxh=640)
        await tab('pf'); await R.scene('수익성에서는 어느 노선이 남고 어느 노선이 손해인지 봅니다.', to='pf'); await R.fig('pf', V, ['.srmsg', '#spfRt tbody tr >> nth=0 >> td >> nth=4', '#spfRt tbody tr >> nth=0'], pad=6, maxh=520); await R.hl('#spfRt thead th', nth=4)
        await tab('pl'); await R.fig('pl', V, ['.sfr:has([data-sply])', '.sfr:has([data-spla])', '.stbl tbody tr >> nth=0'], pad=6, maxh=460)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
