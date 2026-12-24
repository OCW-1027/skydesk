"""근태 — 내 연차 · 달력 → 신청 → 부서 근태(부서장) → 근태 마감(담당자)"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); r = sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck); assert r[0] == 200, r
        KST = datetime.timezone(datetime.timedelta(hours=9)); td = datetime.datetime.now(KST).replace(hour=0, minute=0, second=0, microsecond=0); ms = lambda d: int(d.timestamp() * 1000); rows, lv = [], []; d = td.replace(day=1); wk = []
        while d.month == td.month:
            if d.weekday() < 5: wk.append(d)
            d += datetime.timedelta(days=1)
        off = {wk[3], wk[-3]}
        for d in wk:
            if d in off: lv.append({'uid': u, 'kind': 'lv', 's': ms(d), 'e': ms(d + datetime.timedelta(days=1)), 'days': 1, 'note': '연차'})
            elif d <= td: rows.append({'uid': u, 'kind': 'trn' if d == wk[8] else 'sh', 's': ms(d + datetime.timedelta(hours=9)), 'e': ms(d + datetime.timedelta(hours=18)), 'ot': 60 if d.weekday() == 2 else 0})
        r = sv.call('POST', 'wk/duties', {'src': 'att', 'rows': rows}, ck); assert r[0] == 200, r
        r = sv.call('POST', 'wk/duties', {'src': 'att', 'rows': lv}, ck); print('휴가', r[0], str(r[1])[:300])
        R = Rec('att', lang); await R.open(sv, k1, 'att', '#atMain .atnums'); p = R.pg; pm = (td.replace(day=1) - datetime.timedelta(days=1)).strftime('%Y-%m')
        await R.scene('근태 화면에서는 남은 연차와 이번 달 근무를 한눈에 봅니다.'); await R.cam('.atlv', maxz=1.4)
        await R.fig('home', '.atlay', ['.atnums', '.atbar', '.atreq', '.atmh', '.atcal, .atmob'], pad=8, maxh=620)
        await p.evaluate('scrollTo(0,0)'); await R.fig('req', '.atreq', ['[data-id="f_leave"]', '[data-id="f_ot"]', '[data-id="f_remote"]', '[data-id="f_attfix"]', '[data-id="f_lvc"]'], pad=14)
        await R.step('req', 1); await R.click('[data-at="form"][data-id="f_leave"]', until='#rqT', wait=900)
        await R.step('req', 2); await R.cam('#rqMain', maxz=1.15); await R.click('[data-k="kind"] [data-sel="연차"]'); await p.fill('input[data-k="from"]', '2027-02-05'); await R.still(); await p.fill('input[data-k="to"]', '2027-02-10'); await p.wait_for_timeout(1100); await R.still()
        await R.step('req', 3); await R.hl('.rqside .wksec')
        await R.fig('days', '.rqflds', ['[data-k="kind"]', 'input[data-k="from"]', 'input[data-k="to"]', '#rqLv'], pad=10, maxh=330)
        await p.evaluate("go('att')"); await p.wait_for_selector('.atlvl'); await p.wait_for_timeout(700); await R.fig('hist', '.atlvl', ['.atlist li'], pad=12)
        await R.login(sv, ck, 'att', '#atMain .attabs'); await R.step('dept', 1); await R.click('[data-at="tab"][data-v="dept"]', until='.adtbl', wait=700); await R.fig('sum', '#adBox', ['.atmh', '.adtbl th:nth-child(3)', '.adrow', '.adrow td:nth-last-child(2)', '.adrow td:last-child'], pad=8, maxh=520); await R.step('dept', 2); await R.click('.adrow:has-text("영업기획팀") .adlink', until='.adtiles', wait=700); await R.fig('dept', '#adBox', ['.adtiles', '.adok', '[data-ad="ok"]', '#adQ', '[data-ad="csv"]', '.adtbl tbody tr:has-text("윤새봄")'], pad=8, maxh=640)
        if await p.locator('[data-ad="ok"]').count():
            await R.click('[data-ad="ok"]', wait=500)
            if await p.locator('#cfmOk:visible').count(): await R.click('#cfmOk', wait=300)
            await p.wait_for_timeout(900); await R.still()
        await R.scene(to='close'); await R.click('[data-at="tab"][data-v="close"]', until='.adgrid', wait=800); await R.fig('close', '#adBox', ['.adtiles', '.adok', '[data-ad="close"], [data-ad="reopen"]', '.adgrid'], pad=8, maxh=520); await R.click('[data-ad="mv"][data-v="-1"]', wait=1200); await R.fig('closed', '#adBox', ['.adtiles', '.adok', '[data-ad="reopen"]'], pad=8, maxh=360)
        await R.scene(to='hol'); await R.click('[data-at="tab"][data-v="hol"]', until='.ahl', wait=600); await R.click('[data-ah="y"] >> nth=1', wait=800); await p.fill('#ahD', '2027-12-31'); await R.type('#ahN', '종무일', step=1); await R.fig('hol', '#adBox', ['[data-ah="y"]', '[data-ah="c"]', '#ahD', '#ahN', '[data-ah="add"]', '[data-ah="del"]'], pad=8, maxh=520); await R.click('[data-ah="add"]', wait=900)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
