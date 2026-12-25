"""급여 — 작업 목록 → 급여 기준 → 근태 마감 · 새 작업 → 계산 · 조정 → 확정 요청 → 다른 책임자 확정 → 공개 → 설정 · 체재비"""
import asyncio, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
YM = '2026-10'
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(dept='인사팀'); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '재무팀', '팀장'); r = sv.call('POST', 'acl', {'sys': 'pay', 'lvl': 4, 'wk': 'u', 'who': u, 'scope': 'all', 'depts': []}, ck); assert r[0] == 200, r
        R = Rec('pay', lang); await R.open(sv, ck, 'pay', '#pyMain .gwrow'); p = R.pg; pg = '.page:not([hidden]) .gwlay'; gm = '.page:not([hidden]) .gwmain'
        await R.scene('급여 화면에서는 한 달 급여를 계산하고 확정합니다.', '왼쪽 아래에 일하는 순서가 나와 있습니다.'); await R.cam(pg, maxz=1.0)
        await R.fig('home', pg, ['#pySide [data-v="list"]', '#pySide [data-v="base"]', '.pyflow', '#pyAcl', '#pyMain .gwrow'], pad=6, maxh=640); await R.hl('.pyflow')
        await R.scene('먼저 직원마다 기본급과 수당을 등록합니다.', still=False, to='base'); await R.click('#pySide [data-v="base"]', until='#pbRows .hmrow', wait=700); await p.fill('#pbQ', '김시아'); await p.wait_for_timeout(500); await R.click('#pbRows .hmrow >> nth=0', until='#pbBase', wait=700); await R.still(); await R.fig('base', '#pbCard .mysec >> nth=0', ['#pbYm', '#pbBase', '[data-pyb="cty"]', '.pbar', '.pbar [data-pyb="ord"]', '.pbnt', '.pbqa'], pad=8, maxh=760); await R.fig('prev', '#pbPrev', ['.pbpv .net'], pad=12)
        await p.click('#pySide [data-v="close"]'); await p.wait_for_selector('#pyCm'); await p.fill('#pyCm', YM); await R.fig('close', gm, ['#pyCm', '[data-py="close"]', '[data-py="reopen"]', '#pyMain .mytbl'], pad=6, maxh=420); await p.click('[data-py="close"]'); await p.click('#cfmOk'); await p.wait_for_timeout(1200)
        await R.scene('근태를 마감한 달을 골라 새 급여 작업을 만듭니다.', to='new'); await R.click('#pySide [data-v="new"]', until='#pyNm', wait=600); await p.fill('#pyNm', YM); await p.fill('#pyNn', '10월 정기 급여'); await R.still(); await R.fig('new', gm, ['[data-py="nk"]', '#pyNm', '#pyNn', '[data-py="mk"]'], pad=6, maxh=380); await R.click('[data-py="mk"]', until='[data-py="calc"]', wait=900)
        await R.scene('계산을 누르면 모든 직원의 급여와 공제가 계산됩니다.', to='calc'); await R.click('[data-py="calc"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='.pytbl [data-py="slip"]', wait=2500); await R.fig('run', gm, ['#pyMain ol, #pyMain .pystep, #pyMain [class*="step"]', '.pysum', '[data-py="calc"]', '[data-py="req"]', '.orgpick', '.pysub'], pad=6, maxh=760) if await p.locator('#pyMain [class*="step"]').count() else await R.fig('run', gm, ['.pysum', '[data-py="calc"]', '[data-py="req"]', '.orgpick', '.pysub'], pad=6, maxh=760)
        await p.fill('#pyQ', '김시아'); await p.wait_for_timeout(500); await R.scene('이름을 누르면 한 사람만 금액을 더하거나 뺄 수 있습니다.', still=False, to='adj'); await R.click('.pytbl [data-py="slip"] >> nth=0', until='.pyadj', wait=600); await p.click('.pyadj[data-k="extra"] [data-pyx="add"]'); await p.fill('.pyadj[data-k="extra"] [data-n]', '우수 사원 포상'); await p.fill('.pyadj[data-k="extra"] [data-a]', '200,000'); await p.fill('#pySn', '10월 우수 사원'); await R.still(); await R.fig('slip', '#mgDc', ['.myslip .mytbl >> nth=0', '.myslip .mytbl >> nth=1', '.mynet', '.pyadj[data-k="extra"]', '.pyadj[data-k="ded"]', '#pySn', '[data-pyx="save"]'], pad=14, maxh=900); await R.click('[data-pyx="save"]', wait=2200)
        await p.fill('#pyQ', ''); await p.wait_for_timeout(400); await p.evaluate('scrollTo(0,0)'); await R.scene('다 확인했으면 확정을 요청합니다.', '확정은 요청한 사람이 아닌 다른 책임자가 합니다.', still=False, to='ok'); await R.click('[data-py="req"]', until='#cfmOk', wait=300); await R.click('#cfmOk', wait=1800)
        await R.login(sv, k1, 'pay', '#pyMain .gwrow'); await R.still(); await R.click('#pyMain .gwrow:has-text("2026-10") [data-py="run"]', until='[data-py="ok"]', wait=900); await R.fig('ok', gm, ['.pysum', '[data-py="ok"]', '[data-py="void"]'], pad=6, maxh=360); await R.click('[data-py="ok"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='[data-py="open"]', wait=1500)
        await R.scene('공개하면 직원이 내 정보에서 명세서를 봅니다.', to='open'); await R.fig('open', gm, ['[data-py="open"]'], pad=6, maxh=300); await R.click('[data-py="open"]', until='#cfmOk', wait=300); await R.click('#cfmOk', wait=1600)
        await p.click('#pySide [data-v="cfg"]'); await p.wait_for_selector('.pcgrid'); await p.wait_for_timeout(500); await R.fig('cfg', gm, ['.pcgrid', '[data-pyb="cdef"]', '[data-pyb="csave"]'], pad=6, maxh=620); await p.click('#pySide [data-v="pd"]'); await p.wait_for_selector('.pdtabs'); await p.wait_for_timeout(900); await R.fig('pd', gm, ['.pdtabs', '#pdYm', '[data-pd="calc"]', '.pdsum'], pad=6, maxh=520)
        await p.click('#pySide [data-v="base"]'); await p.wait_for_selector('#pbRows .hmrow'); await p.fill('#pbQ', '김시아'); await p.wait_for_timeout(500); await p.click('#pbRows .hmrow >> nth=0'); await p.wait_for_selector('#pbBase'); await p.wait_for_timeout(600)
        await R.scene(to='jp'); await R.click('[data-pyb="cty"][data-v="JP"]', wait=800)
        if await p.locator('#cfm:not([hidden])').count(): await R.click('#cfmOk', wait=900)
        await R.type('#pbBase', '380000', step=2); await p.fill('.pbar input >> nth=1', '20000'); await p.wait_for_timeout(500)
        await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
