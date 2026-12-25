"""관리자 — 개요 → 발급 → 보안 기록(가상 직원, 서버 계정)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8927)
    try:
        ck = sv.admin(dept='IT팀'); sv.call('POST', 'admin/seed', {}, ck); [sv.call('POST', 'login', {'lid': 'admin', 'pw': f'wrong-{i}-pass'}) for i in range(2)]; [sv.user(ck, l, n, d) for l, n, d in (('SD0101', '이도현', '운항통제실'), ('SD0102', '윤채아', '영업기획팀'), ('SD0103', '서준호', '도쿄지점'))]; [sv.call('POST', 'admin/users', {'lid': l, 'nm': n, 'dept': d, 'ttl': '', 'role': 'E'}, ck) for l, n, d in (('SD0104', '한지유', '영업기획팀'), ('SD0105', '오민재', '운항통제실'))]; R = Rec('adm', lang); await R.open(sv, ck, 'adm', '#admTab', real=True); p = R.pg; await p.wait_for_timeout(1800)
        await R.scene('관리자 화면에서는 계정과 로그인 상황을 살핍니다.', to='home'); await R.fig('home', '#pAdm', ['.admc >> nth=0', '.admc >> nth=2', '.admbar'], pad=6, maxh=420)
        await R.scene('새 직원의 ID는 계정 발급에서 만듭니다.', to='user', still=False); await R.click('[data-ag="us"] >> nth=0', until='#usNm', wait=1200); await R.type('#usNm', '박서윤', step=1); await p.wait_for_timeout(300); await R.still(); await R.tall(1100, 'issue', '#usNm >> xpath=ancestor::*[contains(@class,"form")][1]', ['.fld:has(#usNm)', '.fld:has(#usRole)', '.fld:has(#usStn)', '#usSave'], pad=4, maxh=900); await p.keyboard.press('Escape'); await p.wait_for_timeout(500)
        await p.evaluate("()=>{try{closeTeam()}catch(e){}}"); await p.wait_for_timeout(300); await R.scene('보안 기록에서 로그인 실패와 계정 변경을 봅니다.', to='log', still=False); await R.click('#admTab [data-v="au"]', wait=900); await R.fig('log', '#pAdm', ['.admT', '.admT td >> nth=2', '[data-ag="aud"]'], pad=6, maxh=460)
        await p.click('#admTab [data-v="sy"]'); await p.wait_for_timeout(700); await R.scene(to='etc'); await R.click('#admTab [data-v="lg"]', wait=900); await R.still()
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
