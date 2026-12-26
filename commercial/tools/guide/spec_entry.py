"""예약 입력 — 표 준비 → 칸 · 일괄 → 이력 → 좌석 블록 대장 → 입력 현황 → 엑셀(가상 자료)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8902)
    try:
        ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('entry', lang); await R.open(sv, ck, 'entry', '#enTbl input'); p = R.pg; await p.wait_for_timeout(900)
        await p.evaluate("()=>{const D=__tw.DB();D.ui.me='김하늘'}")
        async def tab(v, w): await p.click(f'#enTab [data-v="{v}"]'); await p.wait_for_selector(w); await p.wait_for_timeout(700)
        C = lambda r, c: f'#enTbl input[data-r="{r}"][data-c="{c}"]'
        await R.scene('예약 입력은 편과 날짜가 만나는 칸에 숫자를 적는 표입니다.', to='home'); await R.type('#enQ', 'ICN-NRT', step=3); await p.keyboard.press('Tab'); await p.wait_for_timeout(700); await R.still()
        await R.fig('home', '#entry', ['.fields.cond >> nth=0 >> .fld >> nth=2', '.fld:has(#enSpan)', '.fld:has(#enItem)', '.fld:has(#enUnit)', '#enTbl tr >> nth=2'], pad=0, maxh=700)
        await R.scene('숫자를 적고 Enter를 누르면 아래 칸으로 갑니다.', '저장 단추는 누르지 않아도 됩니다.', still=False)
        vs = [[88, 91, 96, 94, 82, 80, 84], [86, 90, 95, 97, 85, 79, 81], [90, 93, 97, 95, 83, 82, 86]]
        await R.type(C(0, 0), '88'); await p.keyboard.press('Enter'); await R.still(); await R.type(C(1, 0), '86'); await p.keyboard.press('Enter'); await R.still()
        for r, l in enumerate(vs):
            for c, v in enumerate(l):
                if await p.locator(C(r, c)).count(): await p.fill(C(r, c), str(v)); await p.keyboard.press('Enter')
        await p.wait_for_timeout(500); await R.still(); await R.fig('cell', '.entbl:has(#enTbl)', [C(0, 1), '#enTbl input[data-row="0"]'], pad=6, maxh=330)
        await R.scene('요일마다 같은 값을 한 번에 넣을 수 있습니다.', to='bulk', still=False)
        for w, v in zip('1234567', ('75', '75', '75', '78', '88', '90', '86')): await p.fill(f'#enDow [data-w="{w}"]', v)
        await R.still(); await R.fig('bulk', '#enBulk', ['.fld:has(#enAll)', '.fld:has(#enDow)', '#enClr'], pad=8, maxh=300); await R.move('#enDowBtn')
        await p.fill(C(0, 1), '92'); await p.keyboard.press('Enter'); await p.wait_for_timeout(300); await p.fill(C(0, 1), '95'); await p.keyboard.press('Enter'); await p.wait_for_timeout(300); await p.click(C(0, 1))
        await R.scene('잘못 수정했으면 그 칸의 변경 이력에서 되돌립니다.', to='hist', still=False); await R.click('#enHist', until='#histBox table', wait=600); await R.fig('hist', '#histBox', ['table tr >> nth=1', '[data-hr] >> nth=0'], pad=0, maxh=460); await p.click('#histClose'); await p.wait_for_timeout(400)
        await tab('led', '#lgNm'); await R.scene('좌석 블록 대장에서는 여행사에 준 좌석과 명단을 관리합니다.', to='led')
        d = await p.evaluate("[__tw.day(20),__tw.day(48)]"); fn = await p.evaluate("[...document.getElementById('lgFn').options].find(o=>/ICN–NRT/.test(o.text)).value")
        await p.select_option('#lgFn', fn); await R.type('#lgNm', '누리여행 도쿄 주말', step=3); await p.fill('#lgS', '30'); await p.fill('#lgF', d[0]); await p.fill('#lgT', d[1])
        for i in range(5): await p.uncheck(f'#lgDow input >> nth={i}')
        await p.fill('#lgTl', '14'); await R.still(); await R.fig('led', '#enLed .form >> nth=0', ['.fields >> nth=0', '#lgF', '#lgNn', '#lgSave'], pad=6, maxh=460)
        await R.click('#lgSave', wait=800); await p.select_option('#lgFn', fn); await p.fill('#lgNm', '한빛투어 설 연휴'); await p.fill('#lgS', '40'); await p.fill('#lgF', d[0]); await p.fill('#lgT', d[0]); await p.evaluate("document.querySelectorAll('#lgDow input').forEach(c=>c.checked=true)"); await p.uncheck('#lgNn'); await p.click('#lgSave'); await p.wait_for_timeout(700); await R.still()
        await R.fig('ledl', '.entbl:has(#lgTbl)', ['#lgTbl tr >> nth=1 >> td >> nth=1', '#lgTbl .st-nn >> nth=0', '#lgTbl [data-lo] >> nth=0'], pad=6, maxh=260)
        await tab('st', '#isTbl td'); await R.scene('입력 현황에서는 아직 넣지 않은 노선과 주를 찾습니다.', to='st'); await p.select_option('#isStn', 'NRT'); await p.wait_for_timeout(600); await R.still(); await R.fig('st', '#enSt', ['.fld:has(#isSpan)', '#isTbl th >> nth=5', '#isTbl .wk >> nth=0'], pad=0, maxh=460)
        await tab('xl', '#csvText'); await R.scene('여러 항목은 엑셀 표를 통째로 붙여 넣습니다.', to='file'); await p.fill('#csvText', await p.evaluate("(()=>{const l=[...document.querySelectorAll('#enTbl input[data-k]')].map(e=>e.dataset.k.split('|')).filter(x=>x[2]==='ICN').slice(0,3);return '편명,출발일,예약,평균운임,발권\\n'+l.map((x,i)=>[x[0],x[1],160+i*8,214000+i*3000,121+i*6].join(',')).join('\\n')})()")); await R.still(); await R.fig('csv', '.form:has(#csvText)', ['#csvText', '.fld:has(#csvSnap)', '#csvApply'], pad=6, maxh=520); await R.click('#csvApply', wait=700)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
