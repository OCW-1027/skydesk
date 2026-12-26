"""스케줄 — 시즌 → 편 → 목록 → 취항지 → 엑셀 → 전세(가상 편)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8922)
    try:
        ck = sv.admin(dept='운항기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('sched', lang); await R.open(sv, ck, 'sched', '#patTbl tr'); p = R.pg; await p.wait_for_timeout(1800)
        F = lambda i: f'.form:has({i})'
        await R.scene('스케줄에서는 시즌마다의 편을 관리합니다.', to='season'); await R.fig('season', F('#snSel'), ['.fld:has(#snSel)', '#snNext', '.fld:has(#snCopy)'], pad=6, maxh=460); await R.click('#snNext', wait=900)
        await p.evaluate("()=>{const s=document.getElementById('snSel');s.selectedIndex=0;s.dispatchEvent(new Event('change',{bubbles:true}))}"); await p.wait_for_timeout(700)
        await R.scene('편명과 구간, 현지 시각, 요일을 적어 편을 더합니다.', to='flight', still=False); await R.type('#pFn', 'TW711', step=1); await p.select_option('#pTo', 'NRT'); await p.fill('#pDep', '10:20'); await p.fill('#pArr', '12:50'); await p.check('#pRt'); await p.fill('#pFn2', 'TW712'); await p.fill('#pDep2', '13:50'); await p.fill('#pArr2', '16:30'); await R.still(); await R.fig('flight', F('#pFn'), ['.fld:has(#pFn)', '.fld:has(#pDep)', '.fld:has(#pEf)', '.dows >> nth=0', '#pRt'], pad=6, maxh=520); await R.click('#pSave', wait=900)
        await p.evaluate("()=>{const e=document.getElementById('pMode').closest('.form');e.scrollIntoView();scrollBy(0,-110)}"); await R.scene('편명이나 공항으로 찾아 수정합니다.', still=False); await R.type('#pQ', 'NRT', step=1); await p.wait_for_timeout(500); await R.still(); await R.fig('list', F('#pMode'), ['.fld:has(#pQ)', '#patTbl tr:has(td) >> nth=0 >> button >> nth=0', '.fld:has(#pMode)'], pad=6, maxh=460)
        await p.evaluate("()=>{scrollTo(0,0)}"); await p.fill('#sCode', 'HNL'); await p.keyboard.press('Tab'); await p.wait_for_timeout(500); await R.scene('새 취항지는 공항 코드만 적어도 채워집니다.', to='airport'); await R.fig('airport', F('#sCode'), ['.fld:has(#sCode)', '.fld:has(#sZone)', '#sAdd'], pad=6, maxh=330)
        await p.fill('#pQ', ''); await p.evaluate("()=>{const e=document.getElementById('siForm');e.scrollIntoView();scrollBy(0,-110)}"); await p.wait_for_timeout(400); await R.scene('수정할 편이 많으면 엑셀 표를 붙여 넣습니다.', to='excel', still=False); await p.select_option('#siMode', 'add')
        await p.fill('#siTxt', '편명\t출발지\t도착지\t출발(현지)\t도착(현지)\t요일\t기종\nTW711\tICN\tNRT\t10:40\t13:10\t1234567\tB737\nTW715\tICN\tKIX\t18:10\t20:00\t1357\tB737'); await p.wait_for_timeout(900); await R.still(); await R.tall(1000, 'import', '#siForm', ['.fld:has(#siMode)', '#siTxt', '#siOut', '#siApply'], pad=6, maxh=720)
        await p.evaluate("()=>{const e=document.getElementById('cxForm');e.scrollIntoView();scrollBy(0,-110)}"); await R.scene('전세기는 날짜와 계약 내용을 함께 적습니다.', to='charter', still=False); await R.type('#cxFn', 'TW9101', step=2); await p.select_option('#cxFr', 'TAE'); await p.select_option('#cxTo', 'DAD'); await p.fill('#cxDep', '21:00'); await p.fill('#cxArr', '00:10'); await p.fill('#cxCn', '(가상) 달구벌여행사'); await p.fill('#cxCs', '180'); await p.fill('#cxAmt', '5200'); await p.select_option('#cxSt', index=1); await R.still(); await R.fig('charter', '#cxForm', ['.fld:has(#cxKind)', '.fld:has(#cxF)', '.fld:has(#cxCn)', '.fld:has(#cxSt)'], pad=6, maxh=460); await R.click('#cxSave', wait=900); await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
