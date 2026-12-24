"""교육 — 내 교육 → 이력 추가 → 개인 교육대장 → 관리대장(담당자) → 확인 대기 → 과정 관리"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck)
        C = sv.call('GET', 'trn/my', None, k1)[1]['req']; print([(c['id'], c['nm']) for c in C])
        for c, n in zip(C, (-40, -700, -400)): r = sv.call('POST', 'trn/recs', {'course': c['id'], 'd': D(n), 'hours': c['hours'], 'uids': [u]}, ck); assert r[0] == 200, r
        R = Rec('trn', lang); await R.open(sv, k1, 'trn', '#tnMain .tnsum'); p = R.pg; pg = '.page:not([hidden]) .gwlay'; gm = '.page:not([hidden]) .gwmain'
        await R.scene('교육 화면에서는 내가 받아야 할 교육과 남은 기한을 봅니다.'); await R.cam(pg, maxz=1.0)
        await R.fig('home', pg, ['#tnSide [data-tn="self"]', '#tnSide [data-v="pc"]', '.tnsum', '#tnMain .gwrow', '#tnMain .mytbl'], pad=6, maxh=700)
        await R.scene('밖에서 받은 교육은 직접 추가합니다.', '교육 담당자가 확인하면 이력으로 남습니다.', still=False, to='self'); await R.click('#tnSide [data-tn="self"]', until='#tnSd', wait=500); await R.click('[data-tn="sc"][data-v=""]', wait=300); R.zoom(1.25); await R.type('#tnSt', '(가상) 항공 판매 실무 과정', step=2); await p.fill('#tnSd', D(-5)); await p.fill('#tnSh', '6'); await p.fill('#tnsPl', '온라인'); await p.fill('#tnSn', '(가상) 항공 교육원 · 수료 번호 000'); await R.still()
        await R.fig('self', gm, ['[data-tn="sc"]', '[data-tn="sc"][data-v=""]', '#tnSt', '#tnSd', '#tnSh', '#tnsD2', '#tnSn', '[data-tn="sgo"]'], pad=6, maxh=640); await R.click('[data-tn="sgo"]', until='.tnsum', wait=900); R.zoom(1)
        await p.evaluate('scrollTo(0,0)'); await R.scene('개인 교육대장은 그대로 인쇄해 제출할 수 있습니다.', still=False, to='pc'); await R.click('#tnSide [data-v="pc"]', until='.tnpwrap', wait=800); await R.fig('pc', gm, ['[data-tn="pprint"]', '.tnpwrap'], pad=6, maxh=640); await R.fig('ver', '.tnver', ['#tnVd', '#tnVc', '[data-tn="pver"]'], pad=12)
        await R.login(sv, ck, 'trn', '#tnSide [data-v="lg"]'); await R.scene('교육 담당자는 관리대장에서 과정별 이수율을 봅니다.', to='lg'); await R.click('#tnSide [data-v="lg"]', until='.tntbl', wait=800); await R.fig('lg', gm, ['#tnPq', '[data-tn="hq"]', '.tntbl tbody tr', '.tntbl tbody tr td:last-child', '[data-tn="csv"]'], pad=6, maxh=560)
        await R.click('.tnlink >> nth=0', until='#tnAll', wait=800); await R.click('[data-tnck] >> nth=0', wait=300); await R.click('[data-tnck] >> nth=1', wait=300); await R.fig('bulk', gm, ['[data-tn="st"]', '#tnAll', '#tnD', '#tnH', '[data-tn="bulk"]', '#tnMain .gwrow'], pad=6, maxh=600); await R.still()
        await p.evaluate('scrollTo(0,0)'); await R.scene('직원이 직접 추가한 교육은 확인 대기에서 처리합니다.', still=False, to='pend'); await R.click('#tnSide [data-v="pend"]', until='[data-tn="pok"]', wait=800); await R.fig('pend', gm, ['#tnMain .gwrow .gwrm', '[data-tn="pok"]', '[data-tn="prej"]'], pad=6, maxh=300); await R.click('.gwrow:has-text("윤새봄") [data-tn="pok"]', wait=1200)
        await p.click('#tnSide [data-v="crs"]'); await p.wait_for_selector('[data-tn="cnew"]'); await p.wait_for_timeout(500); await R.fig('crs', gm, ['[data-tn="cnew"]', '.tnopen .wkchips', '.fmrow', '[data-tn="cedit"]'], pad=6, maxh=460); await R.scene('새 과정은 유효 기간과 대상을 정해 등록합니다.', to='crs'); await R.click('[data-tn="cnew"]', until='#tnCn', wait=500); await p.fill('#tnCn', '예약 시스템 기초'); await p.click('[data-tn="cjob"] >> nth=0'); await p.wait_for_timeout(300); await R.still(); await R.fig('ced', gm, ['#tnCn', '[data-tn="ccat"]', '[data-tn="cvm"]', '[data-tn="ctall"]', '#tnCdq', '[data-tn="ccrew"]', '#tnCh', '[data-tn="csave"]'], pad=6, maxh=700)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
