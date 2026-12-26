"""교육 일정 · 만료 — 참석 신청 → 만료되는 직원 → 일정 등록(담당자)"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리')
        C = sv.call('GET', 'trn/my', None, k1)[1]['req']; T = [x['uid'] for x in sv.call('GET', 'trn/ts', None, ck)[1]['due'] if x['c'] == C[0]['id'] and x['uid'] != u][:6]
        for c, n, s, e, at in ((C[0], 12, '09:00', '12:00', T), (C[1], 26, '13:30', '16:30', [])): r = sv.call('POST', 'trn/ts', {'course': c['id'], 'ttl': '', 'd': D(n), 'd2': '', 's': s, 'e': e, 'place': '본사 3층 교육장', 'instr': '김강사', 'cap': 20, 'hours': 3, 'note': '', 'uids': at}, ck); assert r[0] == 200, r
        R = Rec('tsc', lang); await R.open(sv, k1, 'tsc', '#tsMain .edses'); p = R.pg; pg = '.page:not([hidden]) .edpg'; await R.scene('예정된 교육을 확인하고 참석을 신청합니다.')
        await R.fig('home', pg, ['[data-ed="tsold"]', '#tsMain .edses h4', '[data-ed="tsjoin"]'], pad=6, maxh=560); await R.click('[data-ed="tsjoin"]', wait=900)
        await R.login(sv, ck, 'tsc', '[data-ed="tsv"]'); await R.step('due', 1); await R.click('[data-ed="tsv"][data-v="due"]', until='#tsAll', wait=600); await p.locator('[data-edck="ts"]:not([disabled])').nth(0).check(); await p.locator('[data-edck="ts"]:not([disabled])').nth(1).check(); await p.wait_for_timeout(300); await R.still()
        await R.fig('due', pg, ['[data-ed="tsc"]', '[data-ed="tsst"]', '[data-edck="ts"]', '[data-ed="tsnew"][data-v="due"]'], pad=6, maxh=620)
        await p.evaluate('scrollTo(0,0)'); await R.step('new', 1); await R.click('[data-ed="tsnew"]', until='#tsD', wait=500); await p.locator('[data-ed="tsec"]').nth(0).click(); await p.wait_for_timeout(300); await p.fill('#tsD', D(20)); await p.fill('#tsS', '10:00'); await p.fill('#tsE', '12:00'); await p.fill('#tsP', '본사 3층 교육장'); await p.fill('#tsI', '김강사'); await R.still()
        await R.fig('new', pg, ['[data-ed="tsec"]', '#tsD', '#tsP', '#tsQ', '[data-ed="tssave"]'], pad=6, maxh=900)
        r = sv.call('POST', 'trn/ts', {'course': C[0]['id'], 'ttl': '', 'd': D(0), 'd2': '', 's': '09:00', 'e': '10:00', 'place': '본사 3층 교육장', 'instr': '김강사', 'cap': 20, 'hours': 1, 'note': '', 'uids': [u]}, ck); assert r[0] == 200, r
        await R.login(sv, ck, 'tsc', '[data-ed="tsf"]'); await R.step('done', 1); await R.click('[data-ed="tsf"]', until='[data-edat]', wait=500); await R.step('done', 2); await R.box('[data-edat]'); await R.step('done', 3); await R.click('[data-ed="tsdone"]', wait=600); DN = 1
        if await p.locator('#cfm:not([hidden])').count(): await p.click('#cfmOk'); await p.wait_for_timeout(900); await R.still()
        await R.rest('done'); await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
