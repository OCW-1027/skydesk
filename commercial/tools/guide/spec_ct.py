"""계약 — 문서함 → 등록 → 발송 → 검토 · 서명 → 외부 서명 링크 → 완료본 → 거래처 → 직원 서명 문서 → 직인"""
import asyncio, base64, datetime, io, sys
from PIL import Image, ImageDraw
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
def seal():
    """가상 직인 그림(둥근 테두리와 점)"""
    i = Image.new('RGBA', (360, 360), (0, 0, 0, 0)); d = ImageDraw.Draw(i); c = (196, 40, 34, 255); d.ellipse((14, 14, 346, 346), outline=c, width=14); d.ellipse((60, 60, 300, 300), outline=c, width=5)
    for x in range(5): d.line((110 + x * 35, 110, 110 + x * 35, 250), fill=c, width=8)
    for y in range(3): d.line((100, 130 + y * 50, 260, 130 + y * 50), fill=c, width=8)
    b = io.BytesIO(); i.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); e1, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); [sv.user(ck, *a) for a in (('e2', '남가온', '인사팀', '사원'), ('e3', '남보라', '인사팀', '사원'))]
        for c in ({'nm': '(가상) 한빛기획', 'biz': '000-00-00000', 'ceo': '(가상) 한빛', 'mgr': '(가상) 이한빛', 'tel': '02-000-0000', 'addr': '서울'}, {'nm': '(가상) 구름조업', 'mgr': '(가상) 사토', 'tel': '03-0000-0000'}): r = sv.call('POST', 'ctr/co', dict({'id': ''}, **c), ck); assert r[0] == 200, r
        r = sv.call('POST', 'hs/seal', {'img': seal(), 'm': 'draw'}, ck); print('직인', r[0], r[1].get('err')); r = sv.call('POST', 'sl/seal', {'id': '', 'nm': '(가상) 사용 인감 1호', 'kind': 'use', 'loc': '경영지원본부 금고', 'regD': D(-30), 'memo': '', 'kp': ''}, ck); assert r[0] == 200, r
        sid = next(s['id'] for s in sv.call('GET', 'sl/seals', None, ck)[1]['rows'] if not s['auto'])
        for a in (('(가상) 공항 시설 사용 신고서', D(-6), 2, '(가상) 공항 운영사'), ('(가상) 은행 제출용 위임장', D(-2), 1, '(가상) 거래 은행')): r = sv.call('POST', 'sl/use', {'apv': '', 'seal': sid, 'ttl': a[0], 'd': a[1], 'qty': a[2], 'dest': a[3], 'memo': '당일 제출이 필요해 결재보다 먼저 날인'}, ck); assert r[0] == 200, r
        R = Rec('ct', lang); await R.open(sv, ck, 'ct', '#ctMain .gwrow'); p = R.pg; pg = '#pCt .gwlay' if await p.locator('#pCt .gwlay').count() else '.page:not([hidden]) .gwlay'
        await R.scene('계약 화면에서는 계약서를 쓰고, 서명을 받고, 만료일까지 관리합니다.'); await R.cam(pg, maxz=1.0)
        await R.fig('home', pg, ['#ctSide [data-v="todo"]', '#ctSide [data-v="mine"]', '#ctSide [data-v="all"]', '#ctSide [data-v="exp"]', '#ctSide [data-hs="go"][data-v="pt"]', '#ctMain .gwrow'], pad=6, maxh=640)
        await R.scene('처리할 계약을 열어 내용을 읽고, 서명하기를 누릅니다.', still=False, to='sign'); await R.click('#ctMain .gwrow [data-ct="open"]', until='.ctdoc', wait=800)
        await R.fig('doc', '.page:not([hidden]) .gwmain', ['.ctacts', '.cttbl', '.ctsteps', '.cthash', '.ctbody'], pad=6, maxh=720)
        await R.click('.ctacts [data-ct="ok"]', until='#sgpPad', wait=500); await R.fig('pad', 'dialog.sgp', ['#sgpPad', '#sgpOk'], pad=4, maxh=640); await R.sign(); await R.click('#sgpOk', until='#ctPw', wait=600); await p.fill('#ctPw', 'Garrula-2026'); await R.still(); await R.fig('pw', '#mgDc', ['.ctsgpv', '#ctSgRe', '#ctPw', '[data-ctd="go"]'], pad=14, maxh=520); await R.click('[data-ctd="go"]', wait=1500)
        await R.scene('새 계약은 이름과 상대방, 금액, 기간을 적어 등록합니다.', still=False, to='new'); await p.evaluate('scrollTo(0,0)'); await R.click('#ctSide .gwnew', until='#ctEt', wait=600); R.zoom(1.25); await R.type('#ctEt', '(가상) 1월 노선 홍보물 제작 계약', step=2)
        await R.click('[data-ct="ptpick"]', until='.ptpk', wait=400); await R.click('.ptpk >> nth=0', wait=500); await p.fill('#ctEa', '5,500,000'); await p.fill('#ctEs', D(8)); await p.fill('#ctEe', D(98)); await p.fill('#ctEn', '30'); await R.still()
        await R.fig('new', '.ctform', ['#ctEt', '[data-cte="kind"]', '[data-ct="ptpick"]', '#ctEa', '#ctEs', '#ctEe', '#ctEn', '.ctauto'], pad=12, maxh=470)
        await R.scene('처리 순서에는 검토할 사람과 서명할 사람을 넣습니다.', '회사 밖 상대방은 외부 서명자로 넣습니다.', still=False, to='steps')
        await R.click('[data-ct="pick"][data-v="step"]', until='.ctpick', wait=400); R.zoom(1); await p.fill('.ctpick .mgpq', '윤새봄'); await p.wait_for_timeout(250); await p.locator('.ctpick .mgpp:visible').first.click(); await R.still(); await p.click('.ctpick .btn.pri'); await p.wait_for_timeout(500)
        await p.click('.ctesteps [data-ct="sk"][data-v="rev"]'); await p.wait_for_timeout(300); R.zoom(1.25); await R.click('[data-ct="xadd"]', wait=500); I = p.locator('#mgDc input'); await I.nth(0).fill('(가상) 이한빛'); await I.nth(1).fill('(가상) 한빛기획 대표'); await R.still(); await p.click('#mgDc [data-ctd="go"], #mgDc .btn.pri'); await p.wait_for_timeout(500); await R.still()
        await R.fig('steps', '.rqfld:has(> .ctesteps)', ['.ctesteps li', '.ctesteps .wkchips', '[data-ct="sup"]', '[data-ct="pick"]', '[data-ct="xadd"]', '.chk:has(#ctEpar)'], pad=14, maxh=460)
        await p.fill('#ctMain .sedarea', '제1조(목적) 이 계약은 1월 노선 홍보물의 제작과 납품에 필요한 사항을 정한다. 제2조(납품) 상대방은 1월 20일까지 홍보물 500부를 납품한다.')
        await p.click('[data-ct="esave"]'); await p.wait_for_selector('[data-ct="send"]'); await p.wait_for_timeout(700); R.zoom(1); await p.evaluate('scrollTo(0,0)')
        await R.scene('발송하면 내용이 잠기고, 첫 번째 사람에게 알림이 발송됩니다.', to='send'); await R.fig('draft', '.page:not([hidden]) .gwmain', ['[data-ct="edit"]', '[data-ct="send"]', '[data-ct="del"]'], pad=6, maxh=300); await R.click('[data-ct="send"]', until='#cfmOk', wait=300); await R.click('#cfmOk', wait=1300)
        did = await p.evaluate("()=>document.querySelector('#ctTtl').textContent"); rows = sv.call('GET', 'ctr/list?box=todo', None, k1)[1]['rows']; q = sv.call('GET', 'ctr/docs/' + rows[0]['id'], None, k1)[1]; r = sv.call('POST', f"ctr/docs/{rows[0]['id']}/act", {'act': 'ok', 'hash': q['doc']['hash']}, k1); assert r[0] == 200, r
        await p.click('#ctSide [data-ct="box"][data-v="mine"]'); await p.wait_for_selector('#ctMain .gwrow:has-text("홍보물")'); await p.wait_for_timeout(500); await p.click('#ctMain .gwrow:has-text("홍보물") [data-ct="open"]'); await p.wait_for_selector('[data-ct="xlink"]'); await p.wait_for_timeout(600)
        await R.scene('회사 밖 상대방에게는 서명 링크와 확인 코드를 보냅니다.', '링크와 코드는 서로 다른 방법으로 전하세요.', to='ext'); await R.click('[data-ct="xlink"]', until='#ctXd', wait=400); await R.fig('issue', '#mgDc', ['#ctXd', '[data-ctd="go"]'], pad=14); await R.click('[data-ctd="go"]', until='#ctXu', wait=800); await p.evaluate("()=>{const f='http://localhost:8891',g='https://skydesk.example';const d=document.getElementById('mgDc');d.querySelectorAll('textarea,input').forEach(x=>x.value=x.value.replaceAll(f,g));const w=document.createTreeWalker(d,4);while(w.nextNode())w.currentNode.nodeValue=w.currentNode.nodeValue.replaceAll(f,g);}"); await R.fig('link', '#mgDc', ['#ctXu', '#ctXc', '#ctXl', '#ctXt'], pad=14, maxh=660); await R.cam('#mgDc', maxz=1.2); await p.evaluate(MX)
        await p.click('#ctSide [data-ct="box"][data-v="exp"]'); await p.wait_for_selector('#ctMain .gwrow'); await p.wait_for_timeout(500); await R.fig('exp', '.page:not([hidden]) .gwmain', ['#ctMain .gwrow', '.ctexp'], pad=6, maxh=260); await p.click('#ctMain .gwrow [data-ct="open"]'); await p.wait_for_selector('[data-ct="print"]'); await p.wait_for_timeout(600)
        await R.scene('서명이 모두 끝나면 완료본을 PDF로 저장합니다.', to='done'); await R.click('[data-ct="print"]', until='#ctPrGo', wait=900); await R.fig('print', '#wkPrn', ['.wkpbar .wkchips', '#ctPrGo'], pad=0, maxh=700); await p.click('#ctPrX'); await p.wait_for_timeout(300)
        await p.click('#ctSide [data-hs="go"][data-v="pt"]'); await p.wait_for_selector('.ptl details'); await p.click('.ptl details summary >> nth=0'); await p.wait_for_timeout(300); await R.fig('pt', '.page:not([hidden]) .gwmain', ['[data-hs="pnew"]', '.ptl summary', '[data-hs="pctr"]'], pad=6, maxh=480)
        await p.click('#ctSide [data-hs="go"][data-v="otpl"]'); await p.wait_for_selector('.hsrows'); await p.wait_for_timeout(300); await R.fig('otpl', '.page:not([hidden]) .gwmain', ['[data-hs="tnew"]', '[data-hs="tview"]', '[data-hs="tuse"]'], pad=6, maxh=440)
        if await p.locator('#ctSide [data-hs="go"][data-v="send"]').count():
            await R.scene('근로계약서 같은 직원 문서는 여러 명에게 한 번에 보냅니다.', still=False, to='emp'); await R.click('#ctSide [data-hs="go"][data-v="send"]', until='.hstpls', wait=600); await R.fig('emp1', '.hsw', ['.hssteps', '.hstpls button'], pad=10, maxh=440)
            await R.click('[data-hs="wt"][data-id="d_nda"]', until='.hspeople', wait=500); await p.fill('#hsPq', '남'); await p.wait_for_timeout(400); await R.click('.hspeople label:has-text("남가온")', wait=250); await R.click('.hspeople label:has-text("남보라")', wait=250); await R.fig('emp2', '.hsw', ['#hsPq', '.wkchips', '.chk:has(#hsOnly)', '.hspeople label', '[data-hs="wn"]'], pad=10, maxh=700)
            await R.click('[data-hs="wn"]', until='.hsvars', wait=700); n = await p.locator('[data-hsv]').count()
            for i in range(n): await p.locator('[data-hsv]').nth(i).fill('2026년 12월 1일'); await p.wait_for_timeout(150)
            await p.locator('#hsPpl').click(); await p.wait_for_timeout(300); await R.fig('emp3', '.hsw', ['.hsvars', '[data-hs="wv"]', '[data-hs="wp"]', '[data-hs="wn"]'], pad=10, maxh=860); await R.still()
            if await p.locator('[data-hs="wn"]:not([disabled])').count():
                await R.click('[data-hs="wn"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='.hsdone', wait=1800); await p.click('.hsdone [data-hs="go"]'); await p.wait_for_selector('.hskpi'); await p.wait_for_timeout(600)
                await R.scene('서명 현황에서 누가 아직 서명하지 않았는지 보고, 다시 알립니다.', to='stat'); await p.click('#hsAll'); await p.wait_for_timeout(300); await R.still(); await R.fig('stat', '.hsw', ['.hskpi', '.hsact .chk', '[data-hs="remind"]', '.gwrow'], pad=10, maxh=460); await R.hl('[data-hs="remind"]')
            else: print('!! 보내기 준비 안 됨', await p.inner_text('.hsw'))
        if await p.locator('#ctSide [data-hs="go"][data-v="slr"]').count():
            await p.click('#ctSide [data-hs="go"][data-v="slr"]'); await p.wait_for_selector('.sxcards'); await p.wait_for_timeout(400); await R.fig('seal', '.page:not([hidden]) .gwmain', ['[data-sx="snew"]', '.hsseal', '.sxinf dl', '[data-sx="soff"]'], pad=6, maxh=420)
            await p.click('#ctSide [data-hs="go"][data-v="slu"]'); await p.wait_for_selector('.sxtb, .gwempty'); await p.wait_for_timeout(500); await R.fig('use', '.page:not([hidden]) .gwmain', ['#sxQ', '[data-sx="csv"]', '[data-sx="new"]', '.sxtb tbody tr'], pad=6, maxh=460)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
