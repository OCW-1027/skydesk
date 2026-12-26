"""설문 — 응답하기 → 만들기(대상 · 질문) → 결과"""
import asyncio, datetime, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
        us = [sv.user(ck, f'e{i}', n, '영업기획팀', t) for i, (n, t) in enumerate((('윤새봄', '대리'), ('차이든', '과장'), ('노가람', '사원'), ('서온유', '대리')))]
        def mk(k, ttl, qs, **x):
            r = sv.call('POST', 'sv', dict({'ttl': ttl, 'intro': '', 'due': D(5), 'anon': 0, 'res': 'all', 'aud': {'depts': ['영업기획팀'], 'uids': []}, 'qs': qs}, **x), k); assert r[0] == 200, r; o = sv.call('POST', f"sv/{r[1]['id']}/open", {}, k); assert o[0] == 200, o; return r[1]['id']
        a = mk(us[0][1], '1월 부서 워크숍 날짜와 장소', [{'k': 'q1', 'q': '어느 날짜가 좋습니까?', 'type': 'one', 'opts': ['1월 15일(금)', '1월 22일(금)', '1월 29일(금)'], 'req': 1}, {'k': 'q2', 'q': '하고 싶은 것을 모두 골라 주세요.', 'type': 'multi', 'opts': ['노선 전략 토론', '현장 견학', '팀 식사'], 'etc': 1}, {'k': 'q3', 'q': '지난 워크숍은 얼마나 만족스러웠습니까?', 'type': 'score', 'max': 5}, {'k': 'q4', 'q': '바라는 점을 적어 주세요.', 'type': 'text'}], intro='날짜와 장소를 정하려고 합니다. 2분이면 됩니다.')
        A = [{'q1': '1월 22일(금)', 'q2': ['노선 전략 토론', '팀 식사'], 'q3': 4, 'q4': '오전에 시작하면 좋겠습니다.'}, {'q1': '1월 15일(금)', 'q2': ['현장 견학'], 'q3': 5, 'q4': ''}, {'q1': '1월 22일(금)', 'q2': ['팀 식사'], 'q3': 3, 'q4': '이동 시간이 짧은 곳이 좋습니다.'}]
        for (u, k), an in zip(us[:3], A): r = sv.call('POST', f'sv/{a}/ans', {'ans': an}, k); assert r[0] == 200, r
        R = Rec('sv', lang); await R.open(sv, ck, 'sv', '#syMain .gwrow'); p = R.pg; row = '#syMain .gwrow:has-text("워크숍")'
        await R.scene('설문에서는 직원의 의견을 모으고, 결과를 바로 볼 수 있습니다.'); await R.cam('#pSv', maxz=1.0) if await p.locator('#pSv').count() else None
        pg = '#syMain'
        await R.fig('home', '.page:not([hidden]) .gwlay', ['#sySide .gwnew', '#sySide [data-v="todo"]', '#sySide [data-v="all"]', '#sySide [data-v="mine"]', row], pad=6, maxh=420)
        await R.scene('참여할 설문을 열고, 질문마다 답을 고릅니다.', still=False, to='ans'); await R.click(row + ' [data-sy="open"]', until='.syqs', wait=700); R.zoom(1.25)
        await R.click('.syop:has-text("1월 22일") input', wait=250); await R.click('.syop:has-text("현장 견학") input', wait=250); await R.click('[data-sys="q3"][data-v="4"]', wait=300)
        await R.fig('ans', '.sydoc', ['.sydoc header .msg', '.syq >> nth=0', '.syq >> nth=1', '.syq >> nth=2'], pad=10, maxh=640)
        await R.scene('응답 제출을 누르면 끝납니다.', '한 번 낸 응답은 수정할 수 없으니, 내기 전에 확인하세요.', still=False); await R.type('.sytx', '오후 일정이면 좋겠습니다.', step=3); await R.click('[data-sy="submit"]', wait=1200); R.zoom(1)
        await R.scene('설문을 만들려면 새 설문을 누르고, 제목과 마감일을 정합니다.', still=False, to='new'); await p.evaluate('scrollTo(0,0)'); await R.click('#sySide .gwnew', until='#syEt', wait=500); R.zoom(1.25); await R.type('#syEt', '사내 식당 만족도 조사', step=2); await p.fill('#syEi', '더 나은 식사를 위해 의견을 듣습니다. 1분이면 됩니다.'); await p.fill('#syEd', D(7)); await R.click('#syEa', wait=250)
        await R.fig('new', '.fmsec >> nth=0', ['#syEt', '#syEi', '#syEd', '.chk:has(#syEa)', '.wkchips:has([data-syc="res"])'], pad=12, maxh=560)
        await R.scene('받을 사람을 고르고, 질문을 하나씩 만듭니다.', still=False, to='qs'); await R.click('[data-syc="aud"][data-v="sel"]', wait=300); await R.click('[data-syc="dep"][data-v="영업기획팀"]', wait=250); await R.fig('aud', '.fmsec >> nth=1', ['.wkchips:has([data-syc="aud"])', '.fmdeps', '[data-sy="upick"]'], pad=12, maxh=460)
        await R.type('.syeq >> nth=0 >> [data-eq]', '식당을 얼마나 자주 이용합니까?', step=2); await p.fill('.syeq >> nth=0 >> [data-eo] >> nth=0', '거의 매일'); await p.fill('.syeq >> nth=0 >> [data-eo] >> nth=1', '일주일에 한두 번'); await R.click('[data-sy="oadd"]', wait=250); await p.fill('.syeq >> nth=0 >> [data-eo] >> nth=2', '거의 이용하지 않음'); await R.click('.syeq >> nth=0 >> .chk:has([data-er]) input', wait=250)
        await R.fig('qs', '.fmfs', ['[data-eq]', '.wkchips:has([data-syc="qt"])', '.fmcols', '.chk:has([data-er])', '.alord'], pad=14, maxh=420)
        await R.click('[data-sy="qadd"]', wait=300); await p.fill('.syeq >> nth=1 >> [data-eq]', '맛은 어떻습니까?'); await R.click('.syeq >> nth=1 >> [data-syc="qt"][data-v="score"]', wait=300)
        await R.scene('저장 후 시작을 누르면 대상자에게 설문이 보입니다.', still=False); await R.fig('go', '#syMain .ctform >> .ctacts', ['[data-sy="esave"]', '[data-sy="estart"]'], pad=20); await R.click('[data-sy="estart"]', until='.sydoc', wait=900); R.zoom(1)
        await p.click('#sySide [data-v="all"]'); await p.wait_for_selector(row); await p.wait_for_timeout(500); await p.click(row + ' [data-sy="open"]'); await p.wait_for_selector('[data-sy="res"]'); await p.wait_for_timeout(500)
        await R.scene('결과 보기를 누르면 답이 그래프로 모입니다.', to='res'); await R.click('[data-sy="res"]', until='.syres', wait=700); await R.fig('res', '.syres', ['.sysum', '.sybar', '.syavg', '.symiss'], pad=10, maxh=1200 if 0 else 660); await R.hl('.sysum')
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
