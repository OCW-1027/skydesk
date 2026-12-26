"""영업 대시보드 — 현황 → 집계 표 · 우선 확인 편 → 예약 추이 · 예측 → 노쇼 → 여행사 · 수익성 → 보고서 · 월 목표(가상 자료)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8901)
    try:
        ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('dash', lang); await R.open(sv, ck, 'dash', '#dsC1 svg, #dsC1 *'); p = R.pg; await p.wait_for_timeout(1200)
        async def tab(v, w): await p.evaluate("document.getElementById('dash').scrollTo(0,0)"); await p.click(f'#dsTab [data-v="{v}"]'); await p.wait_for_selector(w); await p.wait_for_timeout(1300)
        await R.scene('영업 대시보드는 앞으로 출발할 편의 예약을 봅니다.', to='home'); await R.fig('home', '#dash', ['#dsTab', '.fld:has(#dsSpan)', '.fld:has(#dsStn)', '.fld:has(#dsGrp)', '#dsK', '.card:has(#dsC1) h3'], pad=0, maxh=760); await R.hl('#dsK')
        await R.scene('집계 표의 제목을 누르면 뒤처진 노선부터 줄을 세웁니다.', to='att', still=False); await R.click('#dsTbl [data-s="tgd"]', wait=700); await R.fig('tbl', '.card:has(#dsTbl)', ['#dsTbl [data-s="tgd"]', '#dsTbl tr >> nth=2 >> td >> nth=7', '#dsTbl [data-s="ent"]'], pad=2, maxh=420, mpre="()=>{const e=document.querySelector('#dsTbl');e.closest('.tscroll').scrollLeft=330}")
        await R.scene('우선 확인 편은 지금 손써야 할 편입니다.', still=False); await R.move('.card:has(#dsAtt) h3')
        await p.evaluate("()=>{for(const i of ['dsC1','dsC2'])document.getElementById(i).closest('.card').style.display='none'}"); await p.wait_for_timeout(200); await R.fig('att', '.dsgrid:has(#dsAtt)', ['.card:has(#dsC3) h3', '.card:has(#dsAtt) h3'], pad=6, maxh=460); await p.evaluate("()=>{for(const i of ['dsC1','dsC2'])document.getElementById(i).closest('.card').style.display=''}")
        await tab('pace', '#pcTbl tr'); await R.scene('예약 추이에서 작년과 비교하어 얼마나 빨리 팔리는지 봅니다.', to='pace'); await R.fig('pace', '.card:has(#pcRt)', ['.fields:has(#pcRt)', '.cv, svg', 'table'], pad=6, maxh=700)
        await tab('fc', '#fcBody .kpi, #fcBody .card'); await R.scene('탑승률 예측은 출발일에 얼마나 찰지 계산합니다.', '진한 막대가 지금, 옅은 막대가 앞으로 들어올 예약입니다.'); await R.fig('fc', '#fcBody', ['.kpi >> nth=2', '#fcAcc', '.card:has(svg) >> nth=0'], pad=6, maxh=700); await R.hl('#fcBody .card:has(svg)')
        await tab('ns', '#nsBody table'); await R.scene('노쇼가 많은 노선은 몇 석까지 더 팔아도 되는지 알려 줍니다.', to='ns'); await R.fig('ns', '#nsBody', ['.kpi >> nth=1', '.card:has(select), .form:has(select)', 'table th:has-text("권장 판매가능석")', 'table th:has-text("거절 확률")'], pad=6, maxh=700)
        await tab('agy', '#agTbl tr'); await R.scene('여행사 실적은 직접 적거나 엑셀에서 붙여 넣습니다.', to='money'); await R.fig('ag', '.card:has(#agTbl)', ['#agTbl tr >> nth=2', '#agTbl th >> nth=6', '#agTbl th >> nth=9'], pad=6, maxh=480, mpre="()=>{const e=document.querySelector('#agTbl');e.closest('.tscroll').scrollLeft=340}")
        await p.fill('#afAg', '한빛투어'); await p.fill('#afRt', 'ICN-NRT'); await p.fill('#afPax', '420'); await p.fill('#afRev', '96,600,000'); await R.move('#afSave'); await R.fig('agf', '#agForm', ['.fields >> nth=0', '#afSave'], pad=6, maxh=360)
        await tab('prof', '#pfTbl tr'); await R.scene('노선 수익성은 비용을 넣으면 손익을 계산합니다.'); await p.evaluate("()=>{const t=document.querySelector('.card:has(#pfTbl) .tscroll');t.style.maxHeight='300px'}"); await R.fig('prof', '#pfBody', ['#pfTbl th:has-text("손익(백만원)")', '#pfTbl th:has-text("손익분기")', '.card:has(#pfCT) h3', '.card:has(#pfCR) h3'], pad=6, maxh=760, mpre="()=>{const e=document.querySelector('#pfTbl');e.closest('.tscroll').scrollLeft=620}")
        await tab('rpt', '#rpView *'); await R.scene('보고서는 열 때마다 최신 자료로 만들어집니다.', to='rpt'); await R.fig('rpt', '#dsRpt', ['.fld:has(#rpK)', '.fld:has(#rpSc)', '#rpPrint', '#rpView h3 >> nth=0'], pad=6, maxh=760); await R.move('#rpPrint')
        await tab('tgt', '#tgTbl input'); await p.select_option('#tgStn', 'NRT'); await p.wait_for_timeout(500); await R.scene('월 목표는 노선과 출발 월마다 적습니다.', still=False); await R.still(); await R.type('#tgTbl [data-rk="ICN–NRT"][data-ym] >> nth=1', '82'); await p.keyboard.press('Tab')
        for i, v in ((2, '80'), (3, '78')): await p.fill(f'#tgTbl [data-rk="ICN–NRT"][data-ym] >> nth={i}', v)
        await p.keyboard.press('Tab'); await p.wait_for_timeout(400); await R.still(); await p.evaluate("document.querySelector('#tgTbl [data-rk=\"ICN–NRT\"]').scrollIntoView({block:'center'})"); await R.fig('tgt', '#dsTgt', ['.fld:has(#tgItem)', '#tgTbl [data-rk="ICN–NRT"][data-ym] >> nth=1'], pad=6, maxh=560)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
