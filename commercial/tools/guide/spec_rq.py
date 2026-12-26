"""기안 — 양식 선택 → 내용 → 결재선 → 문서 정보 → 미리보기 → 상신"""
import asyncio, datetime, sys
from rec import Rec, Srv
MP = "()=>{document.querySelector('#gwList .gwrow.sel [data-gw=\"doc\"],#gwList [data-gw=\"doc\"]').click()}"   # 휴대폰: 문서는 창으로 열림
MX = "()=>{document.getElementById('mgDlg').hidden=true}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); me = sv.call('GET', 'me', None, ck)[1]['me']['id']; D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()
        e2, k2 = sv.user(ck, 'e2', '차이든', '인사팀', '과장')
        sv.call('POST', 'gw/tmp', {'form': 'f_tripd', 'ttl': '김해 지점 방문 출장', 'data': {'body': {'to': '김해공항 지점'}}}, ck)
        for f in ('f_pum', 'f_leave', 'f_tripd'): sv.call('POST', 'gw/favs', {'form': f, 'on': 1}, ck)
        q = sv.call('POST', 'apv/docs', {'form': 'f_gian', 'ttl': '지점 비품 교체 계획', 'body': {'body': {'b': [{'t': 'p', 'x': [['지점 비품 교체 계획입니다.']]}]}}, 'line': [{'kind': 'apv', 'rule': 'all', 'uids': [e2]}]}, ck)[1]
        sv.call('POST', f"apv/docs/{q['id']}/act", {'act': 'rej', 'memo': '교체할 수량과 금액을 적어 주세요.'}, k2)
        R = Rec('rq', lang); await R.open(sv, ck, 'rq', '#rqMain .rqcard'); p = R.pg
        await R.scene('기안 화면에서는 양식을 골라 문서를 쓰고, 결재를 올립니다.'); await R.cam('#pRq', maxz=1.0)
        await R.fig('pick', '#rqMain .rqpick', ['#rqQ', '[data-rq="tmp"]', '#rqMain h4 + .rqcards'], pad=14, maxh=560)
        await R.scene('쓸 양식을 찾아 누릅니다.', '자주 쓰는 양식은 즐겨찾기로 맨 위에 모아 둘 수 있습니다.', still=False, to='pick')
        await R.type('#rqQ', '품의', step=1); await p.wait_for_timeout(200); await R.click('.rqcard[data-id="f_pum"]', until='#rqT', wait=1200)
        await R.scene('제목을 적고, 내역 표에 품목과 금액을 적습니다.', '금액을 적으면 합계와 결재선이 바로 바뀝니다.', still=False, to='write'); R.zoom(1.4)
        await R.type('#rqT', '1월 나리타 카운터 안내판 제작', step=2)
        await p.fill('[data-r="0"][data-c="nm"]', '카운터 안내판'); await R.move('[data-r="0"][data-c="qty"]'); await p.fill('[data-r="0"][data-c="qty"]', '4'); await p.fill('[data-r="0"][data-c="unit"]', '350000'); await R.type('[data-r="0"][data-c="amt"]', '1400000', step=2); await p.locator('[data-r="0"][data-c="amt"]').blur(); await p.wait_for_timeout(1300); await R.still()
        await R.fig('paper', '.rqpaper', ['#rqStamp', '#rqT', '.sedbar', '.sedarea'], pad=8, maxh=700); await R.fig('table', '.rqfld:has(> .rqtbl)', ['[data-r="0"][data-c="amt"]', '[data-sum="amt"]', '[data-addrow]'], pad=22)
        await R.fig('editor', '.sed', ['.sedmode', '.sedbar .sedtx', '.sedcol'], pad=14, maxh=420)
        await R.scene('결재선은 조직도와 금액 기준에 따라 자동으로 정해집니다.', '바꿔야 하면 결재선 지정에서 사람을 고릅니다.', still=False, to='line'); R.zoom(1.4)
        await R.hl('.rqside .wksec >> nth=0'); await R.fig('line', '.rqside .wksec', ['.rqline', '#rqL [data-ln=""]', '[data-rq="lineEd"]', '[data-rq="lineSave"]'], pad=14); R.zoom(1)
        await R.click('[data-rq="lineEd"]', until='.aldlg', wait=500); await p.fill('#alQ', '차이든'); await p.wait_for_timeout(250); await R.still(); await R.click('.alp:has-text("차이든") [data-k="agr"]', wait=300)
        await R.fig('lineDlg', '.aldlg', ['#alQ', '.alleft .alp [data-k="agr"]', '.alline .wkchips', '.alord', '[data-al="ok"]'], pad=12, maxh=640); await R.click('.aldlg [data-al="ok"]', wait=500)
        await R.scene('보안 등급과 보존 연한을 고르고, 필요하면 수신 부서와 첨부 파일을 넣습니다.', still=False, to='info'); R.zoom(1.4)
        await R.click('[data-opt="sec"] [data-v="open"]', wait=250); await R.click('[data-opt="keep"] [data-v="3"]', wait=250)
        await R.fig('info', '.rqside .wksec >> nth=1', ['[data-opt="sec"]', '[data-opt="keep"]', '.rqdd', '[data-v="recvU"]', '.rqdd >> nth=1', '[data-v="ccU"]'], pad=12, maxh=720); await R.fig('attach', '.rqside .wksec >> nth=2', ['[data-rq="rel"]', '.rqup'], pad=12)
        await R.scene('미리보기로 인쇄될 모양을 확인합니다.', still=False, to='go'); R.zoom(1); await R.click('[data-rq="print"]', until='#wkPrn .wkpaper', wait=600); await R.fig('print', '#wkPrn', ['#wkPrGo', '#wkPrX'], pad=0, maxh=700); await R.click('#wkPrX', wait=300)
        await R.scene('상신을 누르면 첫 결재자에게 알림이 발송됩니다.', '아직 다 못 썼으면 임시 보관을 누릅니다.', still=False); R.zoom(1.4); await R.fig('foot', '.rqfoot', ['[data-rq="save"]', '[data-rq="print"]', '[data-rq="go"]'], pad=18); await R.click('[data-rq="go"]', until='.rqcard', wait=700)
        assert not await p.locator('#rqT').count(), '상신 실패'
        await p.evaluate("()=>{go('wk')}"); await p.wait_for_timeout(700); await p.click('[data-gw="box"][data-box="mine"]'); await p.wait_for_selector('#gwList .gwrow'); await p.wait_for_timeout(500); R.zoom(1)
        await R.scene('올린 문서는 결재 화면의 기안 문서에서 어디까지 왔는지 볼 수 있습니다.', to='track'); await R.click('#gwList [data-gw="doc"] >> nth=0', until='.gwstep', wait=700); await R.fig('track', '#gwPv', ['.gwstep', '[data-gw="wd"]'], pad=0, maxh=640, mclip='#gwPvM', mpre=MP, mpost=MX); await R.hl('.gwstep')
        await p.evaluate("()=>{const x=document.querySelector('[data-gw=\"pvx\"]');x&&x.click()}"); await p.click('[data-gw="box"][data-box="rej"]'); await p.wait_for_selector('#gwList .gwrow'); await p.wait_for_timeout(400)
        await R.scene('반려된 문서는 사유를 확인하고 재기안을 눌러 수정해 올립니다.', to='redo'); await R.click('#gwList [data-gw="doc"] >> nth=0', until='[data-gw="redo"]', wait=700); await R.fig('redo', '#gwPv', ['.gwstep q', '[data-gw="redo"]'], pad=0, maxh=640, mclip='#gwPvM', mpre=MP, mpost=MX); await R.hl('[data-gw="redo"]')
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', R.figs)
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
