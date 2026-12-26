"""노선망 · 공항 정보 — 지구본 → 공항 정보 → 항속거리 → 노선 검토 → 슬롯 등급(공개 공항 자료, 항속거리는 예시 값)"""
import asyncio, sys
import rec
from rec import Rec, Srv
from raw import serve
async def run(lang='ko'):
    sv = Srv(8905)
    try:
        ck = sv.admin(dept='노선기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('net', lang); await R.open(sv, ck, 'net', '#ntQ'); p = R.pg; await serve(p); await p.wait_for_timeout(1500); await p.evaluate("()=>{__tw.DB().ui.me='김하늘'}")
        VH0 = rec.VH
        async def tall(*a, **k):   # 오른쪽 칸은 길어서 화면을 키워 찍음
            rec.VH = 1320; await p.set_viewport_size({'width': rec.VW, 'height': 1320}); await p.wait_for_timeout(500); await R.fig(*a, **k); rec.VH = VH0; await p.set_viewport_size({'width': rec.VW, 'height': VH0}); await p.wait_for_timeout(400)
        tab = lambda v: p.click(f'#ntTab [data-v="{v}"]')
        await R.scene('노선망에서는 우리 노선을 지구본에서 봅니다.', to='home'); await R.fig('home', '#pNet', ['.tg:has(#ntSn)', '#ntMode', '.ntsearch', '#ntFit', '#ntLeg'], pad=6, maxh=660)
        await R.scene('공항을 검색하면 활주로와 슬롯 등급이 표시됩니다.', to='apt', still=False); await R.type('#ntQ', 'NRT', step=1); await p.wait_for_timeout(500); await R.still(); await p.keyboard.press('Enter'); await p.wait_for_selector('#nt-apt h4'); await p.wait_for_timeout(1500); await R.still()
        await tall('apt', '#nt-apt', ['.nthd', 'h4:has-text("기본 정보")', 'h4:has-text("슬롯 조정")', 'h4:has-text("활주로")'], pad=6, maxh=820)
        await p.click('[data-na="edit"]'); await p.wait_for_selector('#afSrc'); I = '#nt-apt [data-af]'
        await p.evaluate("()=>{const s=(k,v)=>{const e=document.querySelector(`#nt-apt [data-af=\"${k}\"]`);if(e)e.value=v};s('hours','06:00~24:00');s('gha','(가상) 새벽지상조업');s('ctc','(가상) 운항지원실 02-0000-0000')}"); await p.fill('#afSrc', '사내 취항 준비 자료'); await p.wait_for_timeout(200)
        await R.scene('회사에서 확인한 정보는 직접 더할 수 있습니다.'); await tall('edit', '#nt-apt .ntform', [I + ' >> nth=2', '#afSrc', '[data-na="save"]'], pad=8, maxh=1100); await R.click('[data-na="save"]', wait=600)
        await tab('rg'); await p.wait_for_selector('[data-rk]'); await R.scene('기종마다 항속거리를 적으면 갈 수 있는 범위가 원으로 표시됩니다.', to='range', still=False); K = lambda i: f'#nt-rg [data-rk] >> nth={i}'
        await R.type(K(0), '11000'); await p.keyboard.press('Tab'); await p.wait_for_timeout(300)
        await p.evaluate("()=>{const L=[...document.querySelectorAll('#nt-rg [data-rk]')];[[1,13600],[6,8200],[7,11300],[15,4600],[16,5400]].forEach(([i,v])=>{const e=document.querySelectorAll('#nt-rg [data-rk]')[i];if(e){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}})}"); await p.wait_for_timeout(700); await R.still()
        await tall('range', '#nt-rg', ['.ntrgh .fld >> nth=0', '.ntrgh .fld >> nth=2', '.ntty >> nth=0 >> .rw >> nth=0', 'button.btn[data-rg] >> nth=0'], pad=6, maxh=560)
        await p.click('#ntHome'); await p.wait_for_timeout(700); await p.click('#ntMode [data-v="rg"]'); await p.wait_for_timeout(500); await p.click('#nt-rg button[data-rg="B738"].btn'); await p.wait_for_timeout(800)
        for _ in range(9): await p.click('#ntZo'); await p.wait_for_timeout(60)
        await p.wait_for_timeout(900); await R.scene('초록 점은 갈 수 있는 공항입니다.', still=False); await R.still(); await R.fig('circle', '.netmap', ['#ntLeg'], pad=2, maxh=600)
        await p.click('#ntMode [data-v="rt"]'); await tab('rt'); await p.wait_for_selector('#rtTo'); await R.scene('노선 검토에서는 거리와 비행시간, 갈 수 있는 기종을 봅니다.', to='route', still=False); await R.type('#rtFr', 'ICN', step=1); await R.type('#rtTo', 'KIX' if False else 'DPS', step=1); await p.keyboard.press('Tab'); await p.wait_for_selector('.ntkm'); await p.wait_for_timeout(1500); await p.select_option('#rtSt', 'R'); await p.fill('#rtMemo', '주 7회, 2027 하계 목표'); await R.still()
        await tall('route', '#nt-rt', ['.ntod', '.ntkm', 'h4:has-text("기종별 도달")', 'h4:has-text("양쪽 공항")', '.ntsv'], pad=6, maxh=940); await R.click('[data-nr="save"]', wait=800)
        await p.click('#ntFit'); await p.wait_for_timeout(900); await R.scene('슬롯 등급 지도에서는 붐비는 공항을 색으로 봅니다.', to='slotmap', still=False); await R.click('#ntMode [data-v="sl"]', wait=1200); await R.fig('slotmap', '.netmap', ['#ntLeg'], pad=2, maxh=600)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
