"""회의 — 회의체 등록 → 회의록 → 서명 → 확정 · 인쇄"""
import asyncio, datetime, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(); 
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck)
        U = [sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'), sv.user(ck, 'e2', '차이든', '인사팀', '과장')]
        td = sv.call('GET', 'mt/home', None, ck)[1]['td']; D = lambda n: (datetime.date.fromisoformat(td) + datetime.timedelta(days=n)).isoformat()
        base = dict(cls='ho', stn='NRT', co='(가상) 구름조업', area=['cargo'], cyc='n', rule={}, tm='10:00', dur=60, place='화물 사무실', own='', mem=[U[0][0]], ext=[{'nm': '(가상) 사토', 'org': '(가상) 구름조업', 'ttl': '팀장'}], ag=['지난달 실적', '안전'], memo='')
        b2 = sv.call('POST', 'mt/body', dict(base, nm='(가상) 구름조업 화물 회의'), ck)[1]; sv.call('POST', 'mt/new', {'body': b2['id'], 'd': D(2), 'tm': '10:00'}, ck); old = sv.call('POST', 'mt/new', {'body': b2['id'], 'd': D(-9)}, ck)[1]
        print(sv.call('POST', f"mt/meet/{old['id']}/save", {'rev': sv.call('GET', 'mt/meet/' + old['id'], None, ck)[1]['meet']['rev'], 'd': D(-9), 'tm': '10:00', 'dur': 60, 'place': '', 'ttl': '(가상) 구름조업 화물 회의', 'ag': [], 'memo': '', 'acts': [{'txt': '화물 창고 온도 기록지 바꾸기', 'uid': U[0][0], 'who': '', 'due': D(-2)}, {'txt': '1월 반입 마감 시각 안내', 'uid': '', 'who': '(가상) 사토', 'due': D(5)}]}, ck))
        R = Rec('mt', lang); await R.open(sv, ck, 'mt', '#mtMain .mtrow'); p = R.pg
        await R.scene('회의 화면에서는 조업사와의 정기 회의를 등록하고, 서명부터 회의록까지 한 번에 처리합니다.'); await R.cam('#pMt', maxz=1.0)
        await R.fig('home', '#pMt', ['#mtSide [data-v="up"]', '#mtSide [data-v="body"]', '#mtSide [data-v="acts"]', '#mtMain .mtrow'], pad=14, maxh=420)
        await R.scene('먼저 회의체를 등록합니다.', '회의 이름과 공항, 조업사를 적습니다.', still=False, to='new')
        await R.click('#mtSide [data-mt="bnew"]', until='.mted'); R.zoom(1.4); await R.type('[data-e="nm"]', '하늘조업 월간 회의'); await R.type('[data-e="stn"]', 'NRT', step=1); await R.type('[data-e="co"]', '(가상) 하늘조업')
        await R.scene('맡은 분야를 고르고, 회의 주기를 정합니다.', '한 조업사가 여러 분야를 맡으면 한 회의로 묶을 수 있습니다.', still=False)
        for a in ('pax', 'ramp', 'ops'): await R.click(f'[data-k="area"][data-v="{a}"]', wait=120)
        await R.click('[data-k="cyc"][data-v="m"]', wait=250); nd = datetime.date.fromisoformat(D(6)); last = (nd + datetime.timedelta(days=7)).month != nd.month
        await R.click(f'[data-k="nth"][data-v="{5 if last else (nd.day - 1) // 7 + 1}"]', wait=150); await R.click(f'[data-k="wd"][data-v="{(nd.weekday() + 1) % 7}"]', wait=150)
        await R.fig('new', '.mted', ['[data-e="nm"]', '.wkchips:has(> [data-k="area"])', '.wkchips:has(> [data-k="cyc"])'])
        await p.fill('[data-e="place"]', '지점 회의실'); await p.click('[data-mt="exadd"]'); await p.fill('.mtex input >> nth=0', '(가상) 다나카')
        await R.fig('new2', '.mted .rqfld:has([data-mt="emem"]) >>> .mted .mtft', ['.mted .rqfld:has([data-mt="emem"]) .btn', '#mtExt', '[data-e="ag"]', '[data-mt="esave"]'], pad=14, maxh=640)
        await R.scene('저장하면 정기 회의가 2주 전에 자동으로 만들어집니다.', '날짜를 따로 챙기지 않아도 됩니다.', still=False)
        R.zoom(1); await R.click('[data-mt="esave"]', until='.mtbt', wait=700); bid = await p.evaluate('__mt.MTG.B.body.id')
        await R.step('prep', 1); await R.click('#mtSide [data-v="body"]', until=f'[data-mt="body"][data-id="{bid}"]', wait=600); await R.click(f'[data-mt="body"][data-id="{bid}"]', until='[data-mt="adhoc"]', wait=800)
        await R.step('prep', 2); await R.click('[data-mt="adhoc"]', wait=700)
        await R.step('prep', 3); await R.still(); await p.keyboard.press('Escape'); await p.evaluate("()=>{const d=document.getElementById('mgDlg');if(d)d.hidden=true;document.querySelectorAll('dialog[open]').forEach(e=>e.close())}"); await p.wait_for_timeout(300)
        # 오늘 회의 하나를 준비(촬영용)
        me = [u for u in sv.call('GET', 'me', None, ck)[1].items()]; mt = sv.call('POST', 'mt/new', {'body': bid, 'd': td, 'tm': '14:00', 'ttl': '하늘조업 월간 회의'}, ck)[1]['id']
        g = sv.call('GET', 'mt/meet/' + mt, None, ck)[1]; keep = [{k: a[k] for k in ('no', 'uid', 'nm', 'org', 'ttl', 'st')} for a in g['att']]
        sv.call('POST', f'mt/meet/{mt}/att', {'rev': g['meet']['rev'], 'rows': keep + [{'uid': U[0][0]}, {'uid': U[1][0]}, {'nm': '(가상) 스즈키', 'org': '(가상) 하늘조업', 'ttl': '램프 반장'}]}, ck)
        await p.evaluate(f"__mt.mtMeet('{mt}')"); await p.wait_for_selector('.mtm'); await p.wait_for_timeout(600); await p.evaluate('scrollTo(0,0)'); await R.rest('prep')
        await R.scene('회의 당일에는 회의를 열어 안건마다 논의 내용과 결정 사항을 적습니다.', to='agenda'); R.zoom(1.4)
        await R.type('#mtAg .mtag >> nth=0 >> [data-ag="n"]', '12월 출발 정시율은 82%입니다. 지연 11편 중 6편이 탑승 지연입니다.', step=4); await R.type('#mtAg .mtag >> nth=0 >> [data-ag="c"]', '탑승 시작을 5분 앞당깁니다.', step=3); await R.click('#mtAg .mtag >> nth=0 >> [data-k="r"][data-v="ok"]', wait=150)
        await R.fig('agenda', '#mtAg .mtag', ['#mtAg .mtag >> nth=0 >> [data-ag="n"]', '#mtAg .mtag >> nth=0 >> [data-ag="c"]', '#mtAg .mtag >> nth=0 >> .mtagr .mtsgm'])
        await R.scene('조치 사항에는 할 일과 담당자, 기한을 적습니다.', '끝나지 않은 조치는 다음 회의에 자동으로 이어집니다.', still=False, to='action')
        await R.click('[data-mt="acadd"]', wait=200); await R.type('[data-ac="txt"]', '탑승 안내 방송 문안 배포', step=3); await R.click('[data-mt="who"]', until='.ctpick', wait=300); R.zoom(1); await p.fill('.ctpick .mgpq', '윤새봄'); await p.wait_for_timeout(200); await R.still(); await R.click(p.locator('.ctpick .mgpp:visible').first, wait=150); await R.click('[data-ctd="go"]', wait=250); R.zoom(1.4); await p.fill('[data-ac="due"]', D(7)); await R.still()
        await R.fig('action', '#mtAc', ['[data-ac="txt"]', '[data-mt="who"]', '[data-ac="due"]'], pad=26)
        await p.evaluate("()=>{}"); await R.scene('참석 서명은 태블릿이나 휴대폰으로 받습니다.', '명단 화면을 열어 건네면, 참석자가 이름을 찾아 바로 서명합니다.', still=False, to='roll')
        R.zoom(1); await R.click('[data-mt="roll"]', until='#mtRoll .rlg', wait=500); await R.fig('roll', '#mtRoll .rlp', ['#mtRoll .rlx .wkchips', '#mtRoll [data-rl="s"]', '#mtRoll [data-rl="add"]'], pad=6, maxh=700)
        await R.click('#mtRoll [data-rl="s"] >> nth=1', until='dialog.sgp', wait=300); await R.sign(); await R.click('#sgpOk', until='#mtRoll .rlsg img', wait=500)
        await p.click('[data-rl="x"]'); await p.click('[data-rl="xy"]'); await p.wait_for_timeout(900)
        for i in range(5):
            y = p.locator('.mtatt li').nth(i).locator('[data-v="yes"]')
            if await y.count() and await y.get_attribute('aria-pressed') != 'true': await y.click(); await p.wait_for_timeout(700)
        await R.scene('회의가 끝나면 회의록을 확정합니다.', '확정한 내용은 잠기고, 수정하려면 사유를 남겨야 합니다.', to='done')
        await R.click('[data-mt="fin"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='[data-mt="reopen"]', wait=900)
        await R.fig('done', '#pMt', ['[data-mt="print"]', '[data-mt="apv"]', '[data-mt="reopen"]'], pad=0, maxh=330)
        await R.scene('인쇄를 누르면 한국어, 일본어, 영어 회의록을 볼 수 있습니다.', still=False)
        await R.click('[data-mt="print"]', until='.rv', wait=500); await R.fig('print', '#wkPrn', pad=0, maxh=700); await R.click('[data-prl="ja"]', wait=500); await R.click(f'[data-prl="{lang}"]', wait=400); await p.click('#mtPX'); await p.wait_for_timeout(300)
        await R.scene('확정한 회의록은 결재로 올리거나 그대로 보관합니다.'); await R.hl('[data-mt="apv"]')
        await p.evaluate(f"__mt.mtBody('{b2['id']}')") if await p.evaluate('!!__mt.mtBody') else await p.evaluate("__mt.mtGo('body')")
        await p.wait_for_timeout(900)
        if await p.locator(f'[data-mt="body"][data-id="{b2["id"]}"]').count(): await p.click(f'[data-mt="body"][data-id="{b2["id"]}"]'); await p.wait_for_timeout(900)
        await R.fig('none', '.mtsec', ['.mtrw .p-none', '[data-mt="skip"]'], pad=16)
        await p.evaluate("()=>{__mt.mtGo('body')}"); await p.wait_for_timeout(900); await p.click('[data-mt="gv"][data-v="g"]'); await p.wait_for_timeout(400); await R.fig('grid', '#mtMain', ['.mtgc:not(.no)', '.mtgc.no'], pad=0, maxh=520)
        await p.evaluate("()=>{__mt.mtGo('acts')}"); await p.wait_for_timeout(900); await R.fig('acts', '#mtMain', ['[data-mt="f"][data-v="me"]', '.mtact tr.late .a0', '[data-mt="aok"]'], pad=8, maxh=520)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', R.figs)
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
