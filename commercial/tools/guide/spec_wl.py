"""일지 · 브리핑 — 목록 → 작성 → 확인 → 브리핑 → 양식"""
import asyncio, datetime, sqlite3, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(db='/tmp/gd_wl.db')
    try:
        td = datetime.date.today(); D = lambda n: (td + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); u2, k2 = sv.user(ck, 'e2', '남가온', '영업기획팀', '사원')
        q = sqlite3.connect('/tmp/gd_wl.db', timeout=10); [q.execute(x) for x in ("DELETE FROM wl_note WHERE id LIKE 'demo_%'", "DELETE FROM wl_ack WHERE ref LIKE 'demo_wn%'")]; q.commit(); q.close()   # 시연 자료의 한국어 일지는 촬영에서 뺌
        def P(p, b, k=ck): r = sv.call('POST', 'wl/' + p, b, k); assert r[0] == 200, (p, r); return r[1]
        P('note', {'dept': '영업기획팀', 'd': D(-1), 'kind': 'log', 'ttl': '노선별 예약 점검', 'body': '예약이 늦은 노선 3개를 확인했습니다.', 'ack': []}, k1); n1 = P('note', {'dept': '영업기획팀', 'd': D(0), 'kind': 'iss', 'ttl': '예약 시스템 점검 안내', 'body': '오늘 22시부터 1시간 동안 예약 조회가 중단됩니다.', 'nxt': '점검 뒤 정상 조회 확인', 'fuid': u2, 'due': D(1), 'imp': 1, 'ack': [u, u2]})['id']; P('ack', {'id': n1, 'rev': 1}, k1)
        R = Rec('wl', lang); await R.open(sv, ck, 'wl', '#wlMain .mtrow'); p = R.pg; await R.scene('부서의 업무 일지와 브리핑을 한곳에 남깁니다.'); await R.fig('home', '#pWl .gwmain', ['.wjrg', '#wlQ', '#wlMain .hsw > .wkchips', '#wlMain .qapr', '#wlMain .mtrow .mtt'], pad=0, maxh=620)
        await R.step('new', 1); await R.click('#wlSide [data-wj="new"]', until='#wlT', wait=500); await R.click('[data-wj="ek"][data-v="hov"]', wait=300); await R.step('new', 2); await R.type('#wlT', '주간 → 야간 인수인계'); await R.type('#wlB', '단체 2건 좌석 확정 대기 중입니다.'); await R.type('#wlN', '여행사 회신 확인'); await R.click('[data-wj="paall"]', wait=400)
        await R.fig('new', '#wlMain .qafm', ['[data-wj="ek"][aria-pressed="true"]', '#wlT', '#wlN', '[data-wj="paall"]'], pad=0, maxh=900); await R.step('new', 3); await R.click('[data-wj="fs"]', until='.wjbd', wait=900)
        await R.click('#wlSide [data-v="log"]', until='#wlQ', wait=600); await R.step('ack', 1); await R.click(f'#wlMain .mtrow[data-id="{n1}"]', until='.wjak', wait=600); await R.step('ack', 2); await R.fig('ack', '#wlMain .mtsec:last-child', ['.wjak', '[data-wj="nag"]'], pad=8, maxh=420)
        await R.step('brf', 1); await R.click('#wlSide [data-v="brf"]', until='#wlBar [data-wj="bnew"]', wait=600); await R.click('#wlBar [data-wj="bnew"]', until='#wlBs', wait=400); await R.click('#mgDlg [data-ctd="go"]', until='[data-wjv="0"]', wait=800); await R.step('brf', 2); await R.type('[data-wjv="0"]', '설 연휴 임시편 판매 시작'); await R.type('[data-wjv="1"]', '운임 마감 17시'); await R.click('[data-wjv="3"]', wait=250); await R.click('[data-wjv="4"]', wait=250); await R.click('[data-wj="pball"]', wait=400); await p.evaluate('scrollTo(0,0)')
        await R.fig('brf', '#wlMain .hsw', ['[data-wjv="0"]', '.wjck'], pad=6, maxh=1000); await R.step('brf', 3); await R.click('[data-wj="bok"]', until='#cfmOk', wait=400); await R.click('#cfmOk', until='.wjak', wait=900)
        await R.click('#wlSide [data-v="tpl"]', until='#wlTt', wait=600); await R.scene(to='tpl'); await R.hl('[data-wj="tload"][data-v="stn"]')
        await R.rest('tpl'); await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
