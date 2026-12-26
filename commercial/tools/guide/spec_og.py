"""조직도 — 부서 찾기 → 사람 찾기 → 인물 카드"""
import asyncio, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck)
        R = Rec('og', lang); await R.open(sv, ck, 'og', '#ogMain .ogstage'); p = R.pg; pgsel = '.page:not([hidden]) .gwlay'
        await R.scene('조직도에서는 회사의 부서와 사람을 찾습니다.'); await R.cam(pgsel, maxz=1.0)
        await R.fig('home', pgsel, ['#ogQ', '#ogSide [data-og="dept"] >> nth=0', '.ogceoc', '.ogt', '[data-og="all"]'], pad=6, maxh=640)
        await R.scene('부서 이름을 누르면 그 부서로 바로 갑니다.', '팀원 보기를 누르면 팀원이 모두 표시됩니다.', still=False, to='dept'); await R.click('#ogSide [data-og="dept"][data-id="영업기획팀"]', wait=1000); await R.fig('team', '#ogT-영업기획팀', ['.ogth', '.ogtl', '.ogpart', '.ogmore', '.ogmem'], pad=10, maxh=640)
        await R.scene('이름이나 직책을 적으면 바로 찾습니다.', still=False, to='find'); await p.evaluate('scrollTo(0,0)'); await R.type('#ogQ', '인사팀', step=1); await p.wait_for_timeout(400); await R.still(); await R.fig('find', pgsel, ['#ogQ', '#ogN', '.ogc'], pad=6, maxh=360)
        await R.scene('사람을 누르면 소속과 연락처가 나오고, 메시지를 보낼 수 있습니다.', still=False, to='card'); await R.click('.ogc >> nth=0', until='#ogWhere', wait=600); await R.fig('card', '#mgDc', ['.ogpfh', '.ogdl', '#ogDm', '#ogWhere'], pad=14, maxh=460); await R.click('#ogWhere', wait=900)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
