"""달력 — 이번 달 보기 → 일정 등록 → 다른 캘린더 연결"""
import asyncio, datetime, sqlite3, sys
from rec import Rec, Srv
async def run(lang='ko'):
    DB = '/tmp/gd_cal.db'; sv = Srv(db=DB)
    try:
        td = datetime.date.today(); y = td.replace(day=1); W = [y + datetime.timedelta(days=i) for i in range(31) if (y + datetime.timedelta(days=i)).month == y.month and (y + datetime.timedelta(days=i)).weekday() < 5]; D = lambda n: W[min(n, len(W) - 1)].isoformat()
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리')
        C = sv.call('GET', 'trn/my', None, k1)[1]['req']; r = sv.call('POST', 'trn/ts', {'course': C[0]['id'], 'ttl': '', 'd': D(12), 'd2': '', 's': '09:00', 'e': '12:00', 'place': '본사 3층 교육장', 'instr': '김강사', 'cap': 20, 'hours': 3, 'note': '', 'uids': [u]}, ck)
        for b, k in (({'sc': 'dept', 'ttl': '분기 워크숍', 'd': D(8), 'd2': D(9)}, k1), ({'sc': 'co', 'ttl': '종무식', 'd': D(20), 's': '16:00', 'e': '17:00', 'place': '본사 대강당'}, ck), ({'sc': 'me', 'ttl': '거래처 방문', 'd': D(4), 's': '14:00', 'e': '15:30', 'place': '공항신도시'}, k1)): r = sv.call('POST', 'cal/save', b, k); assert r[0] == 200, r
        sv.call('GET', 'mt/my', None, k1); q = sqlite3.connect(DB, timeout=10); ms = lambda d: int(datetime.datetime.fromisoformat(d + 'T00:00:00+09:00').timestamp() * 1000)
        for i, (n, t, tm, pl) in enumerate(((2, '노선 협의', '10:00', '회의실 A'), (12, '하계 스케줄 검토 회의', '14:00', '회의실 A'))): q.execute("INSERT INTO mt_meet(id,body,d,tm,dur,place,st,ttl,wr,by_uid,t,u) VALUES(?,'b0',?,?,60,?,'plan',?,?,?,1,1)", (f'gm{i}', D(n), tm, pl, t, u, u))
        q.execute("INSERT INTO mt_act(id,body,meet,txt,uid,due,st,t,u) VALUES('ga1','b0','gm0','운임 자료 정리',?,?,'open',1,1)", (u, D(12))); q.execute("INSERT INTO wk_duties(id,uid,kind,s,e,src,st,ym,note,t,u) VALUES('gw1',?,'lv',?,?,'att','done',?,'연차',1,1)", (u, ms(D(16)), ms(D(16)) + 864 * 10**5, D(16)[:7])); q.commit(); q.close()
        R = Rec('cal', lang); await R.open(sv, k1, 'cal', '#caMain .cagr'); p = R.pg; await R.scene('달력에서는 회의와 교육, 휴가까지 한 달 일정을 모아 봅니다.'); await R.click(f'.cadn[data-d="{D(12)}"]', wait=500)
        await R.fig('home', '#caMain .casec', ['.cahd .atmh', '.cabt .wkchips', '.cafl', '.cacl.on', '.caday .cae'], pad=6, maxh=900)
        await R.step('new', 1); await R.click('.cabt [data-ca="new"]', until='#caTt', wait=400); await R.click('#caSc [data-v="dept"]', wait=300); await R.type('#caTt', '거래처 방문', step=2); await R.fig('new', '#mgDlg .mgdb', ['#caSc', '#caTt', '.ckte', '.ckck', '[data-ctd="go"]'], pad=0, maxh=860); await R.click('[data-ctd="go"]', wait=900)
        await R.step('link', 1); await R.click('[data-ca="link"]', until='[data-ca="on"]', wait=500); await R.step('link', 2); await R.click('[data-ca="on"]', until='#caUrl', wait=700); await p.evaluate("document.querySelector('#caUrl').value='https://works.example.com/api/g/ical/••••••••••••••••••••••.ics'"); await R.still(); await R.fig('link', '#caMain .casec', ['.calk .wkchips', '[data-ca="copy"]', '[data-ca="on"]', '.casec details summary'], pad=6, maxh=760)
        await R.step('link', 3); await R.click('.casec details summary', wait=500); await R.scene(to='imp'); await R.hl('[data-ca="file"]'); await R.hl('[data-ca="impx"]')
        await R.rest('imp'); await R.step('ext', 4); await R.click('[data-ca="xadd"]', until='#caXu', wait=400); await R.fig('ext', '#mgDlg .mgdb', ['#caXu', '#caXn', '.calt', '[data-ctd="go"]'], pad=0, maxh=860); await R.step('ext', 5); await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
