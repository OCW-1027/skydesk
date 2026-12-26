"""승무원 스케줄 — 승무원(내 스케줄 · 교환 요청) → 상대 수락 → 담당(승인 · 월간 편성 네 단계 · 직접 배정 · 편성 필요 · 규정 점검) · 실적 · 팀"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(dept='승무편조팀'); sv.call('POST', 'admin/seed', {}, ck); td = (datetime.datetime.now(datetime.UTC) + datetime.timedelta(hours=9)).strftime('%Y-%m-%d'); U = []
        for lid, nm in (('c1', '한지우'), ('c2', '오유나')):
            u, k = sv.user(ck, lid, nm, '객실승무1팀'); r = sv.call('POST', 'hr/moves', {'uid': u, 'd': td, 'kind': 'fix', 'chg': {'job': 'cc', 'base': 'ICN'}}, ck); assert r[0] == 200, r; r = sv.call('POST', 'crew/people', {'rows': [{'uid': u, 'rank': 'CC', 'types': []}]}, ck); assert r[0] == 200, r; U.append((u, k))
        t0, DY = int(datetime.datetime.now().timestamp() * 1000), 864 * 10 ** 5; V = [p for p in sv.call('GET', f'crew/pairs?from={t0}&to={t0 + 14 * DY}', None, ck)[1]['rows'] if p['code'].startswith('VL211')]
        for i, x in enumerate(V[:4]): r = sv.call('POST', 'crew/assign', {'pair': x['id'], 'uid': U[i % 2][0], 'pos': 'CC'}, ck); assert r[0] == 200, r
        r = sv.call('POST', 'crew/publish', {'from': t0 - DY, 'to': t0 + 7 * DY}, ck); assert r[0] == 200, r
        R = Rec('crw', lang); await R.open(sv, U[0][1], 'crw', '#cwMain .cwduty'); p = R.pg; pg = '.page:not([hidden]) .gwlay'; gm = '.page:not([hidden]) .gwmain'; st = lambda i: f'#cwMain .cwstep >> nth={i}'
        async def idle(): await p.wait_for_timeout(400); await p.wait_for_function("!document.querySelector('#cwMain .cwbusy')&&!(window.__gApiN>0)", timeout=200000); await p.wait_for_timeout(500)
        async def side(v): await p.evaluate('scrollTo(0,0)'); await p.click(f'#cwSide [data-v="{v}"]'); await idle()
        async def cfm(): await p.wait_for_selector('#cfm:not([hidden])'); await p.click('#cfmOk'); await idle()
        # 승무원
        await R.scene('승무원은 이 화면에서 내 근무를 확인합니다.', '확정된 근무를 살펴보고 스케줄 확인을 누릅니다.', to='my'); await R.fig('my', gm, ['[data-cw="ackall"]', '.cwkpi >> nth=0', '.cwkpi >> nth=2', '.cwduty >> nth=0', '.cwduty [data-cw="ack"] >> nth=0', '.cwduty [data-cw="give"] >> nth=0'], pad=6, maxh=620); await R.click('[data-cw="ackall"]', wait=1500)
        await R.scene('바꾸고 싶은 근무는 다른 승무원에게 요청합니다.', to='swap', still=False); await R.click('.cwduty [data-cw="give"] >> nth=0', until='[data-cw="gto"]', wait=600); await R.click('[data-cw="gto"]:has-text("오유나")', until='[data-cw="gth"]', wait=400); await R.click('[data-cw="gth"] >> nth=0', wait=400); await p.fill('#cwGw', '가족 행사'); await R.still(); await R.fig('give', '#cwMain .cwform', ['.mysec >> nth=0', '#cwGq', '[data-cw="gto"]:has-text("오유나")', '[data-cw="gth"] >> nth=0', '#cwGw', '[data-cw="gsend"]'], pad=8, maxh=700); await R.click('[data-cw="gsend"]', wait=1500)
        await R.login(sv, U[1][1], 'crw', '#cwMain .cwkpis'); await side('sw'); await R.fig('recv', '#cwMain .mysec >> nth=0', ['.cwsw >> nth=0', '[data-cw="swacc"]', '[data-cw="swdec"]'], pad=10); await p.click('[data-cw="swacc"]'); await p.wait_for_timeout(600)
        if await p.locator('#cfm:not([hidden])').count(): await cfm()
        # 담당
        await R.login(sv, ck, 'crw', '#cwMain .cwboard'); await R.scene('상대가 수락하면 스케줄 담당자가 승인합니다.', '승인할 때 규정을 다시 점검합니다.', still=False); await side('sw'); await R.still(); await R.fig('swok', '#cwMain .mysec >> nth=0', ['.cwsw >> nth=0', '[data-cw="swok"]', '[data-cw="swrej"]'], pad=10); await R.click('[data-cw="swok"]', wait=700)
        if await p.locator('#cfm:not([hidden])').count(): await R.click('#cfmOk', wait=1500)
        await side('mo')
        if '2027' not in await p.inner_text('#cwMain .cwrange b') and lang == 'ko': await p.click('[data-cw="momv"][data-v="1"]'); await idle()
        await R.scene('담당자는 한 달 스케줄을 네 단계로 만듭니다.', '먼저 달과 기지를 고릅니다.', to='month'); await R.fig('home', pg, ['#cwSide [data-cw="new"]', '#cwSide [data-v="mo"]', '#cwSide [data-v="al"]', '#cwSide [data-v="bd"]', '#cwSide [data-v="ck"]', '#cwSide [data-v="sw"]'], pad=6, maxh=600); await R.fig('head', '#cwMain', ['.cwrange', '.cwkpi >> nth=1', '.wkchips >> nth=0', '.cwbudget'], pad=4, maxh=330); await R.hl('#cwMain .wkchips')
        await R.scene('첫째, 바차트의 비행편으로 페어링을 만듭니다.', still=False); await R.click('[data-cw="mogen"] >> nth=0', until='[data-cw="moput"]', wait=600); await R.fig('s1', st(0), ['p >> nth=1', 'ul', '[data-cw="moput"]'], pad=8); await R.click('[data-cw="moput"]', until='#cfm:not([hidden])', wait=300); await R.click('#cfmOk', wait=300); await idle(); await p.click('[data-cw="mogen"] >> nth=0'); await p.wait_for_selector('.cwmtbl', timeout=120000)
        await R.scene('둘째, 필요한 인원과 지금 인원을 비교합니다.', still=False); await R.box(st(1)); await p.wait_for_timeout(200); await R.still(); await R.fig('s2', st(1), ['table', '.cwmsum', '[data-cw="momatch"]'], pad=8); await R.move('[data-cw="momatch"]'); await p.click('[data-cw="momatch"]'); await cfm()
        await R.scene('셋째, 자동 배정을 누르면 규정을 지키며 빈 자리를 채웁니다.', '비행시간이 사람마다 고르게 나뉘었는지 확인합니다.', still=False); await R.box(st(2)); await R.still(); await R.click('[data-cw="morun"]', until='[data-cw="mosave"]', wait=600); await R.fig('s3', st(2), ['.cwrlx', 'p >> nth=2', 'table', '[data-cw="mosave"]'], pad=8, maxh=700); await R.click('[data-cw="mosave"]', until='#cfm:not([hidden])', wait=300); await R.click('#cfmOk', wait=300); await idle()
        await R.scene('넷째, 확정하면 승무원에게 알림이 발송됩니다.', still=False); await R.box(st(3)); await R.still(); await R.fig('s4', st(3), ['[data-cw="mopub"]', '[data-v="bd"]', '.cwfr'], pad=8); await R.click('[data-cw="mopub"]', until='#cfm:not([hidden])', wait=300); await R.click('#cfmOk', wait=300); await idle(); await p.evaluate('scrollTo(0,0)'); await R.still()
        await side('bd'); await p.click('[data-cw="base"][data-v="ICN"]') if await p.locator('[data-cw="base"][data-v="ICN"]').count() else None; await p.wait_for_timeout(500)
        await R.scene('스케줄 계획에서는 표를 보며 직접 수정합니다.', to='plan'); await R.fig('bd', gm, ['.cwrange', '.wkchips >> nth=1', '.cwlegend', '.cwgap >> nth=0', '[data-cw="bdauto"]', '[data-cw="pub"]'], pad=6, maxh=560); await R.click('.cwgap >> nth=0', until='.cwpr', wait=500); await R.click('.cwpr >> nth=0', until='.cwposs', wait=500); await R.click('.cwpos:has(.empty) [data-cw="cand"] >> nth=0', until='.cwct', wait=700); await R.fig('cand', '#cwMain', ['.cwposs', '.cwct thead', '.cwct tbody tr >> nth=0 >> td >> nth=4', '.cwct [data-cw="asg"] >> nth=0', '[data-cw="un"] >> nth=0'], pad=4, maxh=720); await R.click('.cwct [data-cw="asg"] >> nth=0', wait=1500)
        await p.evaluate('scrollTo(0,0)'); await p.click('#cwSide [data-cw="new"]'); await p.wait_for_selector('#cwNc'); await p.wait_for_timeout(500); await R.fig('new', '#cwMain .cwnew', ['.cwfr >> nth=0', '.wkchips >> nth=0', '.cwfr >> nth=1', '.cwleg >> nth=0', '.cwneed'], pad=8, maxh=720)
        await side('al'); await R.scene('확정한 뒤에 바뀐 일은 편성 필요에 모입니다.', '자동 교체를 누르면 맞는 사람을 찾아 바꿉니다.', to='change'); await R.fig('al', gm, ['.wkchips >> nth=0', '.cwal >> nth=0', '[data-cw="hcfix"] >> nth=0', '[data-cw="hcopen"] >> nth=0'], pad=6, maxh=340); await R.click('[data-cw="hcfix"] >> nth=0', wait=900)
        if await p.locator('#cfm:not([hidden])').count(): await R.still(); await R.click('#cfmOk', wait=1500)
        await side('pl'); await p.click('[data-cw="empty"][data-v="0"]'); await p.wait_for_timeout(400); await p.click('.cwpr >> nth=0'); await p.wait_for_selector('[data-cw="actopen"]'); await p.click('[data-cw="actopen"]'); await p.wait_for_selector('[data-cw="actsave"]'); await p.wait_for_timeout(500); await R.fig('act', '#cwMain .cwacts', ['.cwag >> nth=0', '.cwag >> nth=1 >> .rqfld >> nth=0', '.cwag >> nth=1 >> .rqfld >> nth=1', '[data-cw="actsave"]', '[data-cw="actplan"]'], pad=8, maxh=700)
        await side('ck'); await R.scene('규정 점검에서는 문제가 있는 사람을 모아 봅니다.', to='rule'); await p.click('.cwckr >> nth=0'); await p.wait_for_timeout(500); await R.still(); await R.fig('ck', gm, ['.cwkpis', '.cwckr >> nth=0'], pad=6, maxh=480)
        await side('rs'); await R.fig('rs', gm, ['.wkchips >> nth=0', '[data-cw="rsf"] >> nth=3', '.cwrs thead th >> nth=3', '.cwrs thead th >> nth=4', '[data-cw="rsed"] >> nth=0'], pad=6, maxh=460)
        await side('tm'); await R.scene('부서장은 팀 스케줄에서 팀원의 근무를 봅니다.', to='team'); await R.fig('tm', gm, ['.cwtmd', '.hdcon', '[data-cwtp] >> nth=0'], pad=6, maxh=480); await R.click('[data-cwtp] >> nth=0', until='[data-cwtx]', wait=700); await p.click('[data-cwtx]')
        await side('lm'); await R.fig('lm', gm, ['.cwkpis', '.wkchips >> nth=1', '.cwlm tbody tr >> nth=0'], pad=6, maxh=480)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
