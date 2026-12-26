"""자격 관리 — 내 자격 → 전체 현황 → 교육 시작 → 단계 기록 → 자격 종류(관리자)"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리')
        for x in ({'nm': '푸시백 유도', 'nm2': 'Pushback marshalling', 'grp': '램프', 'valid_m': 24, 'ojt': 2, 'ev': 1}, {'nm': '탑승 수속', 'nm2': 'Check-in and boarding', 'grp': '운송', 'valid_m': 0, 'ojt': 1, 'ev': 0}): r = sv.call('POST', 'trn/ql/def', dict(x, course='', tgt={'all': 1}), ck); assert r[0] == 200, r
        Q = sv.call('GET', 'trn/ql', None, ck)[1]; q = next(d for d in Q['defs'] if d['ojt'] == 2)['id']; q2 = next(d for d in Q['defs'] if d['ojt'] == 1)['id']; V = [x['uid'] for x in Q['rows'] if x['uid'] != u and not x.get('me')][:9]
        for i in (0, 4): sv.call('POST', 'trn/ql/start', {'qid': q, 'uids': V[i:i + 3], 'd': D(-20)}, ck)
        r = sv.call('POST', 'trn/ql/start', {'qid': q, 'uids': [u], 'd': D(-30)}, ck); assert r[0] == 200, r; sv.call('POST', 'trn/ql/start', {'qid': q2, 'uids': [u] + V[:5], 'd': D(-200), 'had': 1}, ck)
        me = next(x for x in sv.call('GET', 'trn/ql', None, k1)[1]['rows'] if x.get('me')); pid = me['q'][q]['id']; rv = sv.call('GET', 'trn/ql/p/' + pid, None, ck)[1]['q']['rev']; r = sv.call('POST', f'trn/ql/p/{pid}/ojt', {'rev': rv, 'd': D(-10), 'nm': '박교관', 'ref': 'XA101'}, ck); assert r[0] == 200, r
        R = Rec('qlf', lang); await R.open(sv, k1, 'qlf', '#qfMain .gwrow'); p = R.pg; pg = '.page:not([hidden]) .edpg'; await R.scene('내 자격과 만료일을 확인합니다.')
        await R.fig('home', pg, ['#qfMain .gwrow .gwpill', '#qfMain .gwrow .gwrm', '#qfMain .gwrow .gwrr'], pad=6, maxh=420)
        await R.login(sv, ck, 'qlf', '[data-ed="qfv"]'); await R.step('all', 1); await R.click('[data-ed="qfv"][data-v="all"]', until='.edtbl', wait=500); await R.fig('all', pg, ['.edtbl tbody tr', '.edtbl .tnlink'], pad=6, maxh=460)
        await R.step('start', 1); await R.click(f'[data-ed="qfq"][data-id="{q}"]', until='#qfD', wait=600); await p.locator('[data-edck="ql"]:not([disabled])').nth(0).check(); await p.wait_for_timeout(300); await R.still(); await R.fig('start', pg, ['[data-ed="qfst"]', '#qfD', '[data-edck="ql"]', '[data-ed="qfstart"]'], pad=6, maxh=620)
        await p.locator('[data-ed="qfst"][data-v="train"]').click(); await p.wait_for_timeout(300); await R.step('step', 1); await R.click(f'[data-ed="qfone"][data-id="{pid}"]', until='.edsteps', wait=700); await R.click('[data-ed="qfact"][data-v="ojt"]', until='#qaN', wait=400); await p.fill('#qaN', '박교관'); await p.fill('#qaR', 'XA102'); await R.still()
        await R.fig('step', pg, ['.edsteps', '[data-ed="qfact"]', '#qaD', '#qfMain .mysec >> nth=1'], pad=6, maxh=760); await R.click('[data-ed="qfgo"]', wait=900)
        await R.login(sv, ck, 'qlf', '[data-ed="qfv"]'); await p.click('[data-ed="qfv"][data-v="defs"]'); await p.wait_for_selector('[data-ed="qfnew"]'); await R.step('def', 1); await R.click('[data-ed="qfnew"]', until='#qeN', wait=500); await p.fill('#qeN', '제방빙 작업'); await p.fill('#qeG', '램프'); await p.fill('#qeO', '3'); await p.fill('#qeV', '12'); await R.still()
        await R.fig('def', pg, ['#qeN', '[data-ed="qecrs"]', '#qeO', '[data-ed="qejob"]'], pad=6, maxh=760)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
