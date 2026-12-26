"""지점 현황 — 하루 요약 · 짝 보기 → 지연 코드 → 인원 → DSR → 비정상 보고(가상 승객, 공개 기상)"""
import asyncio, sys
from rec import Rec, Srv
from raw import serve
async def run(lang='ko'):
    sv = Srv(8911)
    try:
        ck = sv.admin(dept='운송팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('stn', lang); await R.open(sv, ck, 'stn', '#stTbl tr'); p = R.pg; await serve(p); await p.wait_for_timeout(1500)
        
        if await p.locator('#wxRe').count(): await p.click('#wxRe'); await p.wait_for_selector('#wxRe', state='detached', timeout=20000); await p.wait_for_timeout(600)
        await p.evaluate('scrollTo(0,0)')
        await R.scene('지점 현황은 한 공항의 하루를 보여 줍니다.', to='home'); await R.tall(1000, 'home', '#pStn .form.wide >> nth=0 >>> #stChart', ['.fld:has(#stSel)', '#stKpi', '#stChart'], pad=4, maxh=640); await R.hl('#stKpi')
        await p.evaluate("()=>{document.getElementById('stTbl').scrollIntoView();scrollBy(0,-110)}"); await p.wait_for_timeout(400); await R.scene('들어온 편과 나가는 편이 한 줄에 표시됩니다.'); await R.tall(900, 'pair', '#pStn .tscroll', ['#stTbl .sta, #stTbl .stpl.a >> nth=0', '#stTbl tr.stgh th:nth-child(2), #stTbl .stphg >> nth=0', '#stTbl .std, #stTbl .stpl.d >> nth=0', '#stTbl .stpx:nth-last-child(2), #stTbl .stpl.d .stpxl >> nth=0'], pad=4, maxh=430)
        B = "k=>{const L=[...document.querySelectorAll('#stTbl [data-'+k+']')],r=L.find(b=>k==='stdc'?/\\+(1[5-9]|[2-9]\\d)/.test((b.closest('tr')||b.closest('.stpc')||b).textContent)&&/미입력|코드|Not entered|Code/.test(b.closest('td')?b.closest('td').textContent:''):1)||L[0];document.querySelectorAll('.gpk').forEach(e=>e.classList.remove('gpk'));r.classList.add('gpk');r.scrollIntoView({block:'center'});return r.dataset[k]}"
        await p.evaluate(B, 'stdc'); await R.scene('늦은 편은 원인을 코드로 적습니다.', to='code', still=False); await R.click('.gpk', until='#stDc0', wait=500); await p.fill('#stAtd', '10:25'); await p.select_option('#stDc0', '93'); await p.fill('#stDm0', '25'); await R.type('#stDr', '앞 편 도착 지연', step=2); await R.still(); await R.tall(1100, 'code', '.stdcbox', ['.fld:has(#stAtd)', '.fld:has(#stDc0)', '.fld:has(#stDr)'], pad=8, maxh=420); await p.click('#stDcC'); await p.wait_for_timeout(300)
        await p.evaluate("()=>{const b=document.querySelectorAll('#stTbl [data-stpx]')[1];document.querySelectorAll('.gpk').forEach(e=>e.classList.remove('gpk'));b.classList.add('gpk');b.scrollIntoView({block:'center'})}"); await R.scene('출발한 뒤에는 실제로 탄 인원을 적습니다.', to='pax', still=False); await R.click('.gpk', until='#stPfa', wait=500)
        for i, v in (('#stPba', '161'), ('#stPbc', '9'), ('#stPbi', '2'), ('#stPfa', '154'), ('#stPfc', '9'), ('#stPfi', '2'), ('#stPsc', '96')): await p.fill(i, v)
        await R.still(); await R.tall(1100, 'pax', '.stdcbox', ['.fld:has(#stPba)', '.fld:has(#stPfa)', '.fld:has(#stPsc)'], pad=8, maxh=420); await R.click('#stPxS', wait=700)
        await p.evaluate("()=>{document.getElementById('stDsr').scrollIntoView();scrollBy(0,-110)}"); await R.scene('하루 판매 금액은 적으면 바로 저장됩니다.', to='dsr', still=False)
        for i, (n, a) in enumerate((('6', '1840000'), ('21', '1155000'), ('8', '264000'))):
            await R.type(f'#stDsr [data-i="0"] >> nth={i}', n, step=9); await p.keyboard.press('Tab'); await p.wait_for_timeout(250); await R.type(f'#stDsr [data-i="1"] >> nth={i}', a, step=9); await p.keyboard.press('Tab'); await p.wait_for_timeout(250)
        await R.still(); await R.fig('dsr', '#stDsr', ['.stdsr tr >> nth=1', '.stdsr tr.tot', '.fld:has(#stCur)', '#stDsrSet'], pad=4, maxh=420)
        await R.scene('평소와 다른 일은 새 보고에 적습니다.', to='irr', still=False); await R.click('#siNew', until='#siFn', wait=400); await p.select_option('#siFn', index=2); await p.select_option('#siTy', index=4); await p.fill('#siTm', '10:40'); await R.type('#siCt', '도착 수하물 1개가 나오지 않음. 출발지에 남아 있는 것을 확인함.', step=4); await R.type('#siAc', '다음 편으로 받아 숙소로 배송하기로 안내함.', step=4); await R.still(); await R.fig('irr', '#stIrr', ['.fields:has(#siFn)', '.fld:has(#siCt)', '.fld:has(#siAc)'], pad=4, maxh=520); await R.click('#siSave', wait=700)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
