"""3.166.0 연차 일수에서 쉬는 날 빼기 — 휴가 신청의 일수 표시 · 공휴일 관리(PC · 휴대폰 · 영어)"""
import asyncio, os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools', 'guide'))
import rec; from rec import Rec, Srv
bad = []
def ck(c, m, x=''): print(('ok   ' if c else 'FAIL ') + m, '' if c else x); (None if c else bad.append(m))
async def dt(p, k, v): await p.focus(f'input[data-k="{k}"]'); await p.wait_for_timeout(80); await p.fill(f'input[data-k="{k}"]', v)
OUT = os.environ.get('SHOT', '/tmp/k')
async def main():
    sv = Srv(8894)
    try:
        ck0 = sv.admin(); sv.call('POST', 'admin/seed', {}, ck0); u, k1 = sv.user(ck0, 'e1', '윤새봄', '영업기획팀', '대리'); sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck0)
        for lang in ('ko', 'en'):
            R = Rec('t259', lang); await R.open(sv, k1, 'att', '#atMain .atnums'); p = R.pg; await p.click('[data-at="form"][data-id="f_leave"]'); await p.wait_for_selector('#rqT'); await p.wait_for_timeout(500)
            for w in (1440, 390):
                await p.set_viewport_size({'width': w, 'height': 844}); await p.click('[data-k="kind"] [data-sel="연차"]'); await dt(p, 'from', '2027-02-05'); await dt(p, 'to', '2027-02-10'); await p.wait_for_timeout(1100); t = await p.inner_text('#rqLv'); print('  ', t)
                ck(('2일 사용' in t and '2/9 대체공휴일(설날)' in t and '남는 연차 14일' in t) if lang == 'ko' else ('Uses 2 days' in t and '14 days left' in t and not __import__('re').search('[가-힣]', t)), f'{lang} {w} 설 연휴 앞뒤 연차 = 2일', t)
                await dt(p, 'from', '2027-01-09'); await dt(p, 'to', '2027-01-10'); await p.wait_for_timeout(900); t = await p.inner_text('#rqLv'); ck(('모두 쉬는 날' if lang == 'ko' else 'Every day') in t, f'{lang} {w} 모두 쉬는 날 안내', t)
                await dt(p, 'from', '2027-04-05'); await dt(p, 'to', '2027-04-05'); await p.wait_for_timeout(900); t = await p.inner_text('#rqLv'); ck('1' in t and '남는' not in t and 'left' not in t, f'{lang} {w} 다음 연차 연도의 휴가에는 남는 일수를 말하지 않음', t); await dt(p, 'from', '2027-01-09'); await dt(p, 'to', '2027-01-10')
                await p.click('[data-k="kind"] [data-sel="병가"]'); await p.wait_for_timeout(900); t = await p.inner_text('#rqLv'); ck(('2일 사용' if lang == 'ko' else 'Uses 2 days') in t, f'{lang} {w} 병가는 달력 날짜', t)
                o = await p.evaluate("[document.documentElement.scrollWidth,innerWidth]"); ck(o[0] <= o[1], f'{lang} {w} 신청 화면 가로 넘침 없음', o)
                if lang == 'ko': await dt(p, 'from', '2027-02-05'); await p.click('[data-k="kind"] [data-sel="연차"]'); await dt(p, 'to', '2027-02-10'); await p.wait_for_timeout(900); await p.locator('#rqLv').scroll_into_view_if_needed(); await p.screenshot(path=f'{OUT}/s259_rq_{w}.png')
            await p.set_viewport_size({'width': 1440, 'height': 844}); await R.login(sv, ck0, 'att', '#atMain .attabs'); await p.click('[data-at="tab"][data-v="hol"]'); await p.wait_for_selector('.ahl'); await p.click('[data-ah="y"] >> nth=1'); await p.wait_for_timeout(700)
            for w in (1440, 390):
                await p.set_viewport_size({'width': w, 'height': 844}); await p.wait_for_timeout(300); n = await p.locator('.ahr').count(); o = await p.evaluate("[document.documentElement.scrollWidth,innerWidth]"); ck(n == 24 and o[0] <= o[1], f'{lang} {w} 2027년 한국 24일 · 가로 넘침 없음', [n, o]); await p.screenshot(path=f'{OUT}/s259_hol_{lang}_{w}.png', full_page=True); T = await p.inner_text('.ahl'); ck(lang == 'ko' or not __import__('re').search('[가-힣一-龥ぁ-ん]', T), f'{lang} {w} 영어 화면에 한국어 · 일본어 없음', T[:200])
            await p.set_viewport_size({'width': 1440, 'height': 844}); await p.click('[data-ah="c"][data-v="JP"]'); ck(await p.locator('.ahr').count() == 17 and (lang == 'ko' or not __import__('re').search('[가-힣一-龥ぁ-ん]', await p.inner_text('.ahl'))), f'{lang} 일본 17일')
            if lang == 'ko':
                await p.click('[data-ah="c"][data-v="KR"]'); await p.fill('#ahD', '2027-12-31'); await p.fill('#ahN', '종무일'); await p.click('[data-ah="add"]'); await p.wait_for_timeout(900); ck(await p.locator('.ahr:has-text("종무일") .gwtag').count() == 1, '회사 휴무일 추가'); await p.click('.ahr:has-text("종무일") [data-ah="del"]'); await p.click('#cfmOk'); await p.wait_for_timeout(900); ck(await p.locator('.ahr:has-text("종무일")').count() == 0, '더한 날 제외')
                await p.click('.ahr:has-text("어린이날") [data-ah="del"]'); await p.click('#cfmOk'); await p.wait_for_timeout(900); ck(await p.locator('.ahr.off:has-text("어린이날")').count() == 1, '기본 공휴일 제외'); await p.click('[data-ah="back"]'); await p.wait_for_timeout(900); ck(await p.locator('.ahr').count() == 24 and await p.locator('.ahr.off').count() == 0, '되돌리기')
            ck(not R.err, f'{lang} 화면 오류 없음', R.err[:2]); R.err = []; await R.b.close(); await R.pw.stop()
    finally: sv.stop()
    print('\n== shot259:', 'FAIL ' + str(bad) if bad else '모두 통과'); sys.exit(1 if bad else 0)
asyncio.run(main())
