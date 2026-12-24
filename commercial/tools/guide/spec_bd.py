"""게시판 — 글 읽기 → 댓글 → 글쓰기(필독 · 예약 · 팝업) → 열람 현황 → 게시판 관리"""
import asyncio, datetime, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); e1, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
        R = Rec('bd', lang); await R.open(sv, ck, 'bd', '#bdMain .bdrow'); p = R.pg
        await R.scene('게시판에서는 회사 공지를 읽고, 부서 소식을 나눕니다.'); await R.cam('#pBd', maxz=1.0)
        await R.fig('home', '#pBd', ['#bdSide .gwnew', '#bdSide .gwnav h4 + button', '#bdQ', '.bdrow.pin', '.bdrow:not(.pin)'], pad=6, maxh=600)
        await R.scene('빨간 필독 표시가 붙은 글은 꼭 읽어야 합니다.', '열면 읽은 것으로 기록됩니다.', still=False, to='read'); await R.click('.bdrow.pin [data-bd="open"]', until='.bdpost', wait=900)
        await R.fig('post', '#pBd .gwmain', ['.bdmeta', '[data-bd="reads"]', '.bdbody', '[data-bd="like"]'], pad=6, maxh=640)
        await R.scene('작성자와 담당자는 누가 읽었는지 볼 수 있습니다.', still=False, to='reads'); await R.click('[data-bd="reads"]', until='.bdrd', wait=600); await R.fig('reads', '#mgDc', ['.bdrd > div >> nth=0', '.bdrd > div >> nth=1'], pad=14, maxh=460); await p.evaluate(MX)
        await p.click('#bdSide [data-id="b_free"]'); await p.wait_for_selector('.bdrow'); await p.wait_for_timeout(500); await p.click('.bdrow [data-bd="open"] >> nth=0'); await p.wait_for_selector('.bdpost'); await p.wait_for_timeout(700)
        await R.scene('자유 게시판에서는 댓글로 의견을 나눕니다.', to='cmt'); R.zoom(1.4); await R.type('#bdC', '좋은 정보 고맙습니다. 저도 참여하겠습니다.', step=3); await R.fig('cmt', '.bdcmts', ['#bdC', '[data-bd="cadd"]'], pad=14, maxh=420); await R.click('[data-bd="cadd"]', wait=900); R.zoom(1)
        await p.click('#bdSide [data-id="b_notice"]'); await p.wait_for_selector('.bdrow'); await p.wait_for_timeout(500)
        await R.scene('글을 쓰려면 글쓰기를 누르고, 게시판과 제목, 본문을 채웁니다.', still=False, to='write'); await R.click('#bdSide .gwnew', until='#bdEt', wait=600); R.zoom(1.3); await R.type('#bdEt', '1월 사내 안전 교육 안내', step=2); await R.move('.sedarea'); await p.fill('.sedarea', '1월 15일 오후 2시, 본사 대회의실에서 안전 교육을 합니다. 모든 직원은 하루 전까지 참석 여부를 알려 주십시오.'); await R.still()
        await R.scene('꼭 읽어야 할 글은 필독으로 지정하고 기한을 정합니다.', '정한 시각에 올라가게 예약할 수도 있습니다.', still=False, to='opt'); await R.click('#bdEp', wait=200); await p.fill('#bdEu', D(7)); await R.still()
        await R.fig('edit', '#bdMain .bdform', ['.wkchips:has([data-bd="eb"])', '#bdEt', '.sed'], pad=12, maxh=640); await R.fig('opt', '#bdMain .ctrow >>> #bdMain .ctrow:has(#bdEd)', ['.chk:has(#bdEp)', '#bdEu', '.chk:has(#bdEi)', '#bdEs', '#bdEd', '.chk:has(#bdEo)'], pad=16)
        await R.click('[data-bd="esave"]', until='.bdpost', wait=900); R.zoom(1)
        await p.click('#bdSide [data-bd="adm"]'); await p.wait_for_selector('.bdadm'); await p.wait_for_timeout(500)
        await R.scene('관리자는 게시판을 새로 만들고, 담당자를 정할 수 있습니다.', to='adm'); await R.fig('adm', '#pBd .gwmain', ['[data-bd="badd"]', '.bdadm td:nth-child(3)', '.bdadm td:nth-child(4)', '[data-bd="bedit"]'], pad=6, maxh=470); await R.click('[data-bd="badd"]', until='#bdBn', wait=500); await p.fill('#bdBn', '지점 소식'); await R.still(); await R.fig('board', '#mgDc', ['#bdBn', '.wkchips:has([data-bdk])', '.wkchips:has([data-bdw])', '.bdmpk'], pad=14, maxh=600); await p.evaluate(MX)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
