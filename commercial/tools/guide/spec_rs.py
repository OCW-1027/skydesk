"""자원 예약 — 빈 시간 누르기 → 예약 → 주간 보기 → 취소 · 변경 → 승인 → 자원 등록"""
import asyncio, datetime, sys
from rec import Rec, Srv
MP = "()=>{document.querySelector('#rsSide [aria-current=\"true\"]').click()}"   # 화면 크기가 바뀌면 시간표와 목록을 다시 그림
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); e1, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리')
        I = sv.call('GET', 'res/items', None, ck)[1]['rows']; KST = datetime.timezone(datetime.timedelta(hours=9)); d1 = datetime.datetime.now(KST).replace(hour=0, minute=0, second=0, microsecond=0) + datetime.timedelta(days=1)
        T = lambda h, m=0: int((d1 + datetime.timedelta(hours=h, minutes=m)).timestamp() * 1000); room = next(x for x in I if x['kind'] == 'room' and not x['appr']); ap = next((x for x in I if x['appr']), None); print([(x['nm'], x['kind'], x['appr']) for x in I])
        if not ap: ap = {'id': sv.call('POST', 'res/items', {'nm': '업무 차량 1호', 'kind': 'car', 'note': '', 'appr': 1, 'mgr': [], 'maxh': 0, 'ord': 90}, ck)[1]['id']}
        me = sv.call('GET', 'me', None, ck)[1]['me']['id']; r = sv.call('POST', 'res/items', {**{k: ap.get(k, '') for k in ('id', 'nm', 'kind', 'note')}, 'nm': ap.get('nm') or '업무 차량 1호', 'kind': ap.get('kind') or 'car', 'appr': 1, 'mgr': [me], 'maxh': 0, 'ord': ap.get('ord') or 0}, ck); assert r[0] == 200, r
        for h, t in ((9, '주간 영업 회의'), (15, '신입 직원 교육')): sv.call('POST', 'res/books', {'item': room['id'], 's': T(h), 'e': T(h + 1), 'ttl': t, 'memo': ''}, k1)
        r = sv.call('POST', 'res/books', {'item': ap['id'], 's': T(13), 'e': T(17), 'ttl': '김포 지점 방문', 'memo': ''}, k1); assert r[0] == 200, r
        R = Rec('rs', lang); await R.open(sv, ck, 'rs', '#rsMain .rsg'); p = R.pg; pgsel = '.page:not([hidden]) .gwlay'
        await p.click('[data-rs="nav"][data-v="1"]'); await p.wait_for_timeout(900)
        await R.scene('자원 예약에서는 회의실과 차량, 장비를 예약합니다.'); await R.cam(pgsel, maxz=1.0)
        await R.fig('home', pgsel, ['#rsSide [data-id=""]', f'#rsSide [data-id="{room["id"]}"]', '.wkchips:has([data-rs="nav"])', '.rsgr, .rsl', '.rsb'], pad=6, maxh=560, mpre=MP); await p.evaluate(MP); await p.wait_for_timeout(700)
        await R.scene('빈 시간을 누르면 예약 창이 열립니다.', '시간을 확인하고 용도를 적습니다.', still=False, to='book'); await R.click(f'[data-rs="slot"][data-id="{room["id"]}"][data-t="{T(11)}"]', until='#rsGo', wait=500); await R.type('#rsT', '1월 노선 회의', step=1)
        await R.fig('book', '#mgDc', ['#rsI', '#rsD', '#rsS', '#rsE', '#rsT', '#rsR'], pad=14, maxh=600); await R.click('#rsGo', wait=1200)
        await R.scene('자원 이름을 누르고 주간을 고르면 일주일을 한눈에 봅니다.', still=False, to='week'); await R.click(f'#rsSide [data-id="{room["id"]}"]', wait=800); await R.click('[data-rs="view"][data-v="week"]', wait=900); await R.fig('week', '#rsMain', ['.rsgr, .rsl', '.rsb.me'], pad=6, maxh=460, mpre=MP); await p.evaluate(MP); await p.wait_for_timeout(700)
        await R.scene('내 예약에서 시간을 바꾸거나 취소합니다.', still=False, to='my'); await R.click('#rsSide [data-v="my"]', until='#rsMain .gwrow', wait=600); await R.click('#rsMain .gwrow:has-text("노선 회의") [data-rs="bk"]', until='#rsC', wait=500); await R.fig('detail', '#mgDc', ['.gwdl', '#rsWhy', '#rsC', '#rsMv'], pad=14, maxh=460); await p.evaluate(MX)
        await R.scene('승인이 필요한 자원은 담당자가 확인한 뒤 확정됩니다.', still=False, to='appr'); await R.click('#rsSide [data-v="todo"]', until='#rsMain .gwrow', wait=600); await R.fig('todo', '.page:not([hidden]) .gwmain', ['.gwrow [data-rs="bk"]', '[data-rs="ok"]', '[data-rs="rej"]'], pad=6, maxh=300); await R.click('[data-rs="ok"]', wait=1000)
        await p.click('#rsSide [data-v="adm"]'); await p.wait_for_selector('[data-rs="item"]'); await p.wait_for_timeout(400)
        await R.scene('관리자는 새 자원을 등록하고, 승인이 필요한지 정합니다.', to='adm'); await R.click('#rsBar [data-rs="item"]', until='#riN', wait=500); await p.fill('#riN', '회의실 5'); await p.fill('#riNote', '본사 7층 · 12명 · 화상 회의 가능'); await p.click('#riA'); await p.wait_for_timeout(300); await R.still(); await R.fig('item', '#mgDc', ['#riN', '#riK', '#riNote', '#riA', '#riQ', '#riH'], pad=14, maxh=640); await p.evaluate(MX)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
