"""지점 성과 — 순위 → 상세 → 기준(예시 실적)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8913)
    try:
        ck = sv.admin(dept='운송팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('skp', lang); await R.open(sv, ck, 'skp', '#skpDoc tbody tr'); p = R.pg; await p.wait_for_timeout(1500)
        await R.scene('지점 성과는 모든 지점을 같은 기준으로 채점합니다.', to='home'); await R.fig('home', '#pSkp .tools >>> #skpDoc tbody tr >> nth=6', ['#skpK', '#skpDoc .meta', '#skpDoc tbody tr >> nth=0 >> td >> nth=3', '#skpDoc tbody tr >> nth=0 >> td >> nth=7'], pad=6, maxh=620); await R.hl('#skpDoc tbody tr', nth=1)
        await R.scene('지점을 누르면 항목마다의 등급이 표시됩니다.', to='detail', still=False); await R.click('#skpDoc tbody tr >> nth=4', wait=900); await p.evaluate("()=>{document.querySelector('#skpDoc .srks').scrollIntoView();scrollBy(0,-190)}"); await p.wait_for_timeout(300); await R.still(); await R.tall(1200, 'detail', '#skpDoc .srks >> nth=0 >>> #skpDoc .srp > :last-child', ['#skpDoc .srks >> nth=0', '#skpDoc table >> nth=1'], pad=6, maxh=700)
        await R.scene('회사 기준에 맞게 배점과 등급을 바꿉니다.', to='rule', still=False); await R.click('#skpSetLn button', until='#skpSave', wait=900); await R.fig('rule', '#cfgSkpBox', ['.fields >> nth=0', '[data-skw="otp"]', 'tr:has([data-skb="otp"]) >> nth=0'], pad=6, maxh=520)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
