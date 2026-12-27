"""근태 — 내 연차 · 달력 · 출퇴근 → 신청 → 부서 출퇴근 · 잔업 · 부서 근태(부서장) → 근태 마감 · 설정(담당자)"""
import asyncio, base64, datetime, io, sys
import rec
from rec import Rec, Srv
from PIL import Image, ImageDraw
NOW = '2026-12-23T08:52'; rec.now_at(NOW)   # 평일 아침으로 찍음
def png():
    i = Image.new('RGBA', (320, 120), (0, 0, 0, 0)); ImageDraw.Draw(i).line([(20 + k * 14, 60 + (28 if k % 2 else -24) * (1 - k / 30)) for k in range(20)], fill=(17, 24, 39, 255), width=5, joint='curve'); b = io.BytesIO(); i.save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
async def run(lang='ko'):
    sv = Srv(db='/tmp/gd_att.db')
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); r = sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck); assert r[0] == 200, r
        KST = datetime.timezone(datetime.timedelta(hours=9)); td = datetime.datetime.fromisoformat(NOW + ':00+09:00').astimezone(KST).replace(hour=0, minute=0, second=0, microsecond=0); ms = lambda d: int(d.timestamp() * 1000); rows, lv = [], []; d = td.replace(day=1); wk = []
        while d.month == td.month:
            if d.weekday() < 5: wk.append(d)
            d += datetime.timedelta(days=1)
        off = {wk[3], wk[-3]}
        for d in wk:
            if d in off: lv.append({'uid': u, 'kind': 'lv', 's': ms(d), 'e': ms(d + datetime.timedelta(days=1)), 'days': 1, 'note': '연차'})
            elif d == wk[8]: rows.append({'uid': u, 'kind': 'trn', 's': ms(d + datetime.timedelta(hours=9)), 'e': ms(d + datetime.timedelta(hours=18))})
        r = sv.call('POST', 'wk/duties', {'src': 'att', 'rows': rows}, ck); assert r[0] == 200, r
        r = sv.call('POST', 'wk/duties', {'src': 'att', 'rows': lv}, ck); print('휴가', r[0], str(r[1])[:300])
        # 출퇴근 기록 · 근무지 · 잔업
        P = [(u, 'V0231')]; K = {}
        for lid, nm, no in (('e2', '오하린', 'V0244'), ('e3', '서지안', 'V0257')): i, K[no] = sv.user(ck, lid, nm, '영업기획팀', '사원'); sv.call('POST', 'hr/emp', {'uid': i, 'eno': no, 'join_d': '2024-03-04', 'etype': 'reg'}, ck); P.append((i, no))
        r = sv.call('POST', 'wk/ck/site', {'nm': '본사', 'lat': 37.5587, 'lng': 126.7945, 'r': 300}, ck); assert r[0] == 200, r
        cr = []; hm = lambda m: f'{m // 60:02d}:{m % 60:02d}'
        for x in sv.call('GET', 'admin/users', None, ck)[1]['users']:   # 같은 부서의 다른 직원도 기록을 넣음(이름으로 찾음)
            if x['dept'] == '영업기획팀' and x['id'] not in [q[0] for q in P]: P.append((x['id'], ''))
        NM = {x['id']: x['nm'] for x in sv.call('GET', 'admin/users', None, ck)[1]['users']}
        for x in ('정하늘', '이서준', '박지민', '고은비', '염준호', '채하린'): P.append((x, '')); NM[x] = x
        for n, (i, no) in enumerate(P):
            for j, d in enumerate(wk):
                if d >= td or (n == 0 and (d in off or d == wk[8])): continue
                a, b = 540 - (j * 7 + n * 5) % 13 - 1, 1082 + (j * 5 + n * 3) % 9
                if n == 0 and d.day == 16: a = 548
                if d.day == 22: b = (1234, 1215, 1161)[n] if n < 3 else b
                cr.append({'no': no, 'nm': NM[i], 'd': d.strftime('%Y-%m-%d'), **({} if d.day == 21 and n in (1, 2, 4) else {'in': hm(a)}), **({} if n == 0 and d.day == 17 else {'out': hm(b)})})
        for k in range(0, len(cr), 100): r = sv.call('POST', 'wk/ck/imp', {'rows': cr[k:k + 100], 'fill': 1}, ck); assert r[0] == 200, r
        r = sv.call('POST', 'wk/ck/ot/order', {'uids': [u, P[1][0]], 'd': '2026-12-22', 'from': '18:00', 'to': '20:00', 'why': '연말 실적 자료 정리'}, ck); assert r[0] == 200, r
        o = [x for x in sv.call('GET', 'wk/ck/me', None, K['V0244'])[1]['ot'] if x['st'] == 'wait'][0]; r = sv.call('POST', 'wk/ck/ot/sign', {'id': o['id'], 'img': png(), 'm': 'draw'}, K['V0244']); assert r[0] == 200, r
        r = sv.call('POST', 'wk/ck/stay', {'d': '2026-12-22', 'v': 'ot', 'why': '거래처 견적 회신'}, K['V0257']); assert r[0] == 200, r; r = sv.call('POST', 'wk/ck/ot/sign', {'id': r[1]['id'], 'img': png(), 'm': 'draw'}, K['V0257']); assert r[0] == 200, r
        r = sv.call('POST', 'wk/ck/rq', {'d': '2026-12-18', 'in': '08:40', 'kind': 'out', 'why': '거래처로 바로 출근했습니다'}, K['V0244']); assert r[0] == 200, r
        R = Rec('att', lang); await R.open(sv, k1, 'att', '#atMain .atnums'); p = R.pg; pm = (td.replace(day=1) - datetime.timedelta(days=1)).strftime('%Y-%m')
        await R.scene('근태 화면에서는 남은 연차와 이번 달 근무를 한눈에 봅니다.'); await R.cam('.atlv', maxz=1.4)
        await R.fig('home', '.atlay', ['.atnums', '.atbar', '.atreq', '.atmh', '.atcal, .atmob'], pad=8, maxh=620)
        await p.evaluate('scrollTo(0,0)'); await R.scene(to='clock'); await R.fig('clock', '.ckcard', ['.ckplan', '.cktm', '.ckbig', '.ckloc', '.ckrow:has([data-ck="sign"])', '.ckfx'], pad=10, maxh=560)
        await R.step('clock', 1); await R.click('.ckbig', wait=900)
        await R.click('[data-at="tab"][data-v="ckm"]', until='.ckday', wait=700); await R.fig('ckrec', '#adBox', [f'.ckday:has(b:text-matches("12/17")) {y}' for y in ('b', '.cktt', '.ckfl', '[data-ck="rq"]')], pad=8, maxh=560)
        await R.step('clock', 3); await R.click('[data-ck="rq"][data-d="2026-12-17"]', until='#ckK', wait=600); await p.fill('#ckE', '18:05'); await R.still(); await R.click('#ckK [data-v="miss"]'); await R.type('#ckW', '회의가 길어져 퇴근을 누르지 못했습니다', step=2); await R.fig('ckrq', '#mgDlg .mgdb', ['.ckte', '#ckK', '#ckW', '[data-ctd="go"]'], pad=0, maxh=640); await R.click('[data-ctd="go"]', wait=1000)
        await R.click('[data-at="tab"][data-v="my"]', until='.ckcard', wait=900); await R.scene(to='flex'); await R.click('[data-ck="flex"]', until='#rqDow', wait=900); await R.click('[data-sel="시차출근"]'); await R.click('[data-sel="08:00"]'); await p.fill('input[data-k="from"]', '2027-01-04'); await p.wait_for_timeout(200)
        await R.fig('flex', '.rqflds', ['[data-k="kind"]', '[data-k="at"]', 'input[data-k="from"]', 'input[data-k="to"]', '#rqDow', '#rqFxM'], pad=10, maxh=560)
        await p.evaluate("go('att')"); await p.wait_for_selector('.ckcard [data-ck="sign"]'); await p.wait_for_timeout(700)
        await R.step('ot', 1); await R.click('[data-ck="sign"]', until='#ckS', wait=600); await R.fig('otform', '#mgDlg .mgdb', ['.ckev', '.ckte', '#ckN', '[data-ctd="go"]'], pad=0, maxh=640); await R.click('[data-ctd="go"]', wait=300); await R.sign(); await R.click('#sgpOk', wait=1200)
        await p.evaluate('scrollTo(0,0)'); await R.fig('req', '.atreq', ['[data-id="f_leave"]', '[data-id="f_ot"]', '[data-id="f_remote"]', '[data-id="f_attfix"]', '[data-id="f_lvc"]'], pad=14)
        await R.step('req', 1); await R.click('[data-at="form"][data-id="f_leave"]', until='#rqT', wait=900)
        await R.step('req', 2); await R.cam('#rqMain', maxz=1.15); await R.click('[data-k="kind"] [data-sel="연차"]'); await p.fill('input[data-k="from"]', '2027-02-05'); await R.still(); await p.fill('input[data-k="to"]', '2027-02-10'); await p.wait_for_timeout(1100); await R.still()
        await R.step('req', 3); await R.hl('.rqside .wksec')
        await R.fig('days', '.rqflds', ['[data-k="kind"]', 'input[data-k="from"]', 'input[data-k="to"]', '#rqLv'], pad=10, maxh=330)
        await p.evaluate("go('att')"); await p.wait_for_selector('.atlvl'); await p.wait_for_timeout(700); await R.fig('hist', '.atlvl', ['.atlist li'], pad=12)
        await R.login(sv, ck, 'att', '#atMain .attabs'); await R.scene(to='team'); await R.click('[data-at="tab"][data-v="cko"]', until='[data-ck="ok"]', wait=700)
        await R.step('team', 1); await R.move('[data-ck="order"]'); await R.fig('otok', '#adBox', ['[data-ck="order"]', '.ckrow:has([data-ck="ok"]) b', '.ckrow:has([data-ck="ok"]) small:has(.cklim)', '[data-ck="img"]', '[data-ck="rej"]', '[data-ck="ok"]'], pad=8, maxh=560); await R.click('.ckrow:has-text("오하린") [data-ck="ok"]', wait=1200)
        await R.click('[data-at="tab"][data-v="ckd"]', until='.adtbl', wait=700); await R.click('.adlink:has-text("윤새봄")', until='.ckdet', wait=500); await R.fig('ckrep', '#adBox', ['.atmh', '.adtiles', '.adtool', 'tr:has(.adlink[aria-expanded="true"])'], pad=8, maxh=640); await R.fig('ckday', '.ckdet', [f'.ckdet th:nth-child({x})' for x in (2, 3, 5, 8, 9)], pad=4, maxh=560)
        await R.click('[data-at="tab"][data-v="ckv"]', until='#ckDd', wait=700); await p.fill('#ckDd', '2026-12-21'); await p.dispatch_event('#ckDd', 'change'); await p.wait_for_timeout(1000); await R.still(); await R.fig('ckdaily', '#adBox', ['.atmh', '.ckfl2', '.gwq', '.adtbl tbody tr:has(.ckp.r) td:nth-child(8)', '.adtbl tbody tr:has(.ckp.r) td:nth-child(9)'], pad=8, maxh=600)
        await R.step('team', 3); await p.fill('#ckDd', '2026-12-23'); await p.dispatch_event('#ckDd', 'change'); await R.click('[data-ck="kiosk"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='#ckKi .kip', wait=900); await R.fig('ckki', '#ckKi', ['#kiNow', '#kiQ', '.kip', '[data-ki="x"]'], pad=0, maxh=420); await R.step('team', 4); await R.click('#ckKi .kip >> nth=0', until='#ckKi .kibt', wait=700); await R.move('#ckKi [data-ki="in"]'); await p.wait_for_timeout(600); await R.still(); await p.evaluate('__ckT.ckKiOff()'); await p.wait_for_timeout(400)
        await R.scene(to='fix'); await R.click('[data-at="tab"][data-v="ckq"]', until='[data-ck="qok"]', wait=700); await R.fig('ckq', '#adBox', ['.cksub', '.ckrow:has([data-ck="qok"]) b', '.ckrow:has([data-ck="qok"]) small:nth-of-type(2)', '[data-ck="qok"]', '[data-ck="qrej"]'], pad=8, maxh=520); await R.step('fix', 1); await R.click('[data-ck="qok"]', wait=1200)
        await R.step('fix', 3); await R.click('[data-ck="qv"][data-v="sys"]', until='#csF', wait=600); await p.fill('#csD', '2026-12-21'); await p.fill('#csF', '08:30'); await p.fill('#csT', '09:30'); await R.still(); await R.click('[data-ck="cspre"]', until='.csl', wait=700); await R.click('[data-ck="csall"]', wait=300)
        for x in await p.evaluate("__ck.CK.cs.L.filter(r=>!r.in&&!r.me).map(r=>r.key)"): await p.check(f'[data-ckc2="{x}"]'); await p.wait_for_timeout(150)
        await R.step('fix', 5); await R.type('#csW', '출퇴근 서버 점검', step=1); await R.tall(1100, 'cksys', '#adBox', [('.csf', 0), ('.csl', 0), ('.csm', 0), ('#csW', 0), ('[data-ck="csrun"]', 0)], pad=8, maxh=900); await R.click('[data-ck="csrun"]', until='#cfmOk', wait=300); await R.click('#cfmOk', wait=1500)
        await R.step('dept', 1); await R.click('[data-at="tab"][data-v="dept"]', until='.adtbl', wait=700); await R.fig('sum', '#adBox', ['.atmh', '.adtbl th:nth-child(3)', '.adrow', '.adrow td:nth-last-child(2)', '.adrow td:last-child'], pad=8, maxh=520); await R.step('dept', 2); await R.click('.adrow:has-text("영업기획팀") .adlink', until='.adtiles', wait=700); await R.fig('dept', '#adBox', ['.adtiles', '.adok', '[data-ad="ok"]', '#adQ', '[data-ad="csv"]', '.adtbl tbody tr:has-text("윤새봄")'], pad=8, maxh=640)
        if await p.locator('[data-ad="ok"]').count():
            await R.click('[data-ad="ok"]', wait=500)
            if await p.locator('#cfmOk:visible').count(): await R.click('#cfmOk', wait=300)
            await p.wait_for_timeout(900); await R.still()
        await R.scene(to='close'); await R.click('[data-at="tab"][data-v="close"]', until='.adgrid', wait=800); await R.fig('close', '#adBox', ['.adtiles', '.adok', '[data-ad="close"], [data-ad="reopen"]', '.adgrid'], pad=8, maxh=520); await R.click('[data-ad="mv"][data-v="-1"]', wait=1200); await R.fig('closed', '#adBox', ['.adtiles', '.adok', '[data-ad="reopen"]'], pad=8, maxh=360)
        await R.scene(to='hol'); await R.click('[data-at="tab"][data-v="hol"]', until='.ahl', wait=600); await R.click('[data-ah="y"] >> nth=1', wait=800); await p.fill('#ahD', '2027-12-31'); await R.type('#ahN', '종무일', step=1); await R.fig('hol', '#adBox', ['[data-ah="y"]', '[data-ah="c"]', '#ahD', '#ahN', '[data-ah="add"]', '[data-ah="del"]'], pad=8, maxh=520); await R.click('[data-ah="add"]', wait=900)
        await R.scene(to='ckset'); await R.click('[data-at="tab"][data-v="cks"]', until='.ckcfg', wait=700); await R.tall(1000, 'ckset', '#adBox', [('.ckset', 0), ('.ckgr', 0), ('.ckset', 2), ('.ckgr', 2)], pad=8, maxh=820); await R.step('ckset', 1); await R.click('[data-ck="cfsave"]', wait=900)
        await R.step('ckset', 3); await R.click('[data-ck="area"][data-id=""]', until='#ckGq', wait=700); await R.click('#ckArP', until='input[name="mgpk"]', wait=500); await p.evaluate("(i)=>{const x=document.querySelector(`input[name=mgpk][value='${i}']`);x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))}", u); await R.still(); await R.click('#mgDc [data-ctd="go"]', until='#ckGq', wait=600); await R.click('#ckGeo [data-g="grp"][data-i="0"]', wait=700); await R.fig('ckarea', '#mgDlg .mgdb', ['.ckarp:has(#ckArU)', '#ckArK', '#ckGs', '#ckGq', '#ckGeo [data-g="grp"][data-i="0"]'], pad=0, maxh=640); await R.click('#mgDc [data-ctd="go"]', wait=1200)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
