"""Garrula — 화면 → 쓰기 → 반응 → 카드 → 채널 → 상태 · 꾸미기(가상 직원)"""
import asyncio, sys
from rec import Rec, Srv
CH = "()=>{const b=document.querySelector('#pgMsg [data-c=\"ops\"]');b&&b.click()}"
TP = CH[:-1] + ";setTimeout(()=>{const m=document.querySelectorAll('#pgMsg .mgp')[2];const b=m&&m.querySelector('.mgacts button');b&&b.focus()},60)}"
BK = "()=>{const b=document.querySelector('#pgMsg .mgback');b&&b.click()}"
async def run(lang='ko'):
    sv = Srv(8926)
    try:
        ck = sv.admin(dept='운항통제팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('msg', lang); await R.open(sv, ck, 'msg', '#mgIn'); p = R.pg; await p.wait_for_timeout(1800)
        A = lambda a: f'#pgMsg [data-act="{a}"]'
        await R.scene('Garrula는 회사 안에서 쓰는 메신저입니다.', to='home'); await R.fig('home', '#pgMsg', ['#mgQ', '.mgquick', '.gdms', '.gls.gfav', '#pgMsg .mgci.grw >> nth=0', '.mgmain'], pad=0, maxh=660, mpre=BK)
        await R.scene('골뱅이를 치고 이름을 고르면 그 사람에게 알림이 발송됩니다.', to='write', still=False); await R.click('#mgIn', wait=200); await p.keyboard.type('@최민', delay=60); await p.wait_for_timeout(700); await R.still(); await p.keyboard.press('Enter'); await p.wait_for_timeout(400); await p.keyboard.type('제주 도착 편 대체 좌석을 확인해 주세요.', delay=25); await R.still(); await R.fig('at', '.mgcomp', ['#mgIn', '#mgClip', '[data-act="emb"]'], pad=8, maxh=260, mpre=CH); await R.click('#mgSend', wait=900)
        await R.scene('글에 마우스를 올리면 확인과 인용, 답글을 할 수 있습니다.', to='react', still=False); await p.hover('.mgp >> nth=2'); await p.wait_for_timeout(300); await R.move('.mgp >> nth=2'); await R.still(); await R.fig('acts', '.mgp >> nth=2', ['[data-act="emo"] >> nth=0', '.mgacts [data-act="ok"] >> nth=0', '[data-act="qt"] >> nth=0', '[data-act="th"] >> nth=0', '[data-act="more"] >> nth=0'], pad=40, maxh=230, mpre=TP)
        await p.evaluate("go('chart')"); await p.wait_for_timeout(1500); await p.click('#chart .leg >> nth=6'); await p.wait_for_timeout(500); await p.click('[data-act="d60"]'); await p.wait_for_timeout(2500); await p.evaluate("go('msg')"); await p.wait_for_timeout(1500); await p.click('#pgMsg [data-c="ops"] >> nth=0'); await p.wait_for_timeout(1500)
        await R.scene('편의 시각을 바꾸면 운항 채널에 카드가 올라옵니다.', to='card'); await R.fig('card', '.mgmain', ['.mgcard >> nth=-1', '.mgcard button >> nth=-1'], pad=0, maxh=620, mpre=CH)
        await R.scene('채널은 이름과 함께할 사람을 고르면 만들어집니다.', to='channel', still=False); await R.click(A('new'), until='#mgNm', wait=500); await R.type('#mgNm', '하계 스케줄 준비', step=2); await p.fill('#mgTp', '2027년 하계 시즌 편성'); await R.still(); await R.fig('new', '#mgDlg .mgdb', ['#mgNm', '#mgDlg .seg', '#mgDlg input[type=checkbox] >> nth=0'], pad=0, maxh=620); await p.click('#mgDx'); await p.wait_for_timeout(400)
        await R.scene('상태와 배경도 내게 맞게 바꿉니다.', to='look', still=False); await R.click(A('status'), until='#gStT', wait=400); await p.fill('#gStT', '15시까지 회의'); await R.still(); await R.fig('status', '#mgDlg .mgdb', ['[data-st="meet"]', '#gStT'], pad=0, maxh=420); await p.click('#mgDx'); await p.wait_for_timeout(300); await R.click(A('look'), wait=700); await R.fig('look', '#mgDlg .mgdb', ['[data-t="bg"]', '[data-th="sky"]'], pad=0, maxh=560)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
