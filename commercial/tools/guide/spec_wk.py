"""결재 — 미결 업무 → 문서 보고 승인 · 반려 → 일괄 승인 → 수신 · 회람 → 부재 설정"""
import asyncio, datetime, sys
from rec import Rec, Srv
MP = "()=>{document.querySelector('#gwList .gwrow.sel [data-gw=\"doc\"],#gwList [data-gw=\"doc\"]').click()}"; MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
P = lambda *t: {'b': [{'t': 'p', 'x': [[x]]} for x in t]}
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); me = sv.call('GET', 'me', None, ck)[1]['me']['id']
        e1, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); e2, k2 = sv.user(ck, 'e2', '차이든', '인사팀', '과장'); one = [{'kind': 'apv', 'rule': 'all', 'uids': [me]}]
        def new(f, t, b, line=one, k=k1, **x):
            r = sv.call('POST', 'apv/docs', dict({'form': f, 'ttl': t, 'body': b, 'line': line}, **x), k); assert r[0] == 200, r; return r[1]['id']
        r = new('f_coop', '연말 휴가자 명단 확인 요청', {'to': '영업기획팀', 'body': P('연말 휴가자 명단을 확인해 주십시오.')}, [{'kind': 'apv', 'rule': 'all', 'uids': [e1]}], k2, recvU=[me]); sv.call('POST', f'apv/docs/{r}/act', {'act': 'ok'}, k1)
        new('f_gian', '2월 노선 회의 일정 안내', {'body': P('2월 노선 회의를 매주 화요일 10시에 엽니다.')}); new('f_supply', '사무용품 신청(1월)', {'items': [{'nm': '복사 용지', 'qty': '10'}]})
        new('f_pum', '1월 나리타 카운터 안내판 제작', {'why': P('나리타공항 체크인 카운터의 안내판이 낡아 교체합니다.', '납품 후 1주일 안에 설치합니다.'), 'acct': '소모품비', 'items': [{'nm': '카운터 안내판', 'qty': '4', 'unit': '350000', 'amt': '1400000'}]}, [{'kind': 'apv', 'rule': 'all', 'uids': [me]}, {'kind': 'agr', 'rule': 'all', 'uids': [e2]}])
        R = Rec('wk', lang); await R.open(sv, ck, 'wk', '#wkMain .wkrow'); p = R.pg
        await R.scene('결재 화면에는 내가 처리할 일이 모두 모입니다.', '긴급한 것부터 위에 표시됩니다.'); await R.cam('#pWk', maxz=1.0)
        await R.fig('home', '#pWk', ['#gwSide [data-box="todo"]', '#gwSide [data-box="apv"]', '#gwSide [data-box="mine"]', '#gwSide [data-box="recv"]', '#wkMain .wkrow', '#wkSum'], pad=6, maxh=640)
        await R.scene('결재 대기를 누르고 문서를 고르면, 오른쪽에 내용이 열립니다.', still=False, to='read'); await R.click('[data-gw="box"][data-box="apv"]', until='#gwList .gwrow', wait=600)
        await R.click('#gwList .gwrow:has-text("안내판") [data-gw="doc"]', until='.gwact', wait=800); await R.fig('list', '#pWk .gwmain', ['#gwQ', '.gwper', '.gwrow [data-gw="doc"]'], pad=6, maxh=520)
        await R.fig('doc', '#gwPv', ['.gwstep', '.gwdl', '.gwsec', '#gwMemo', '[data-gw="act"][data-v="ok"]'], pad=0, maxh=640, mclip='#gwPvM', mpre=MP, mpost=MX)
        again = lambda: p.click('#gwList .gwrow:has-text("안내판") [data-gw="doc"]')
        await again(); await p.wait_for_timeout(700); await p.fill('#gwMemo', '설치 일정을 나리타 지점과 맞춰 주세요.'); await R.fig('act', '#gwPv .gwact', ['#gwMemo', '[data-gw="act"][data-v="rej"]', '[data-gw="act"][data-v="ok"]'], pad=14, mclip='#gwPvM .gwact', mpre=MP, mpost=MX); await again(); await p.wait_for_timeout(800)
        await R.scene('내용을 확인하고, 의견을 적은 뒤 승인을 누릅니다.', '반려할 때는 사유를 반드시 입력해야 합니다.', to='act'); R.zoom(1.4); await R.type('#gwMemo', '설치 일정을 나리타 지점과 맞춰 주세요.', step=3)
        await R.click('[data-gw="act"][data-v="ok"]', wait=1100); R.zoom(1)
        await R.scene('간단한 문서가 여러 건이면, 골라서 한 번에 승인할 수 있습니다.', still=False, to='bulk'); await R.click('.gwck >> nth=0', wait=200); await R.click('.gwck >> nth=1', wait=250); await R.fig('bulk', '#pWk .gwmain', ['.gwck', '#gwTool .chk', '[data-gw="bulk"]'], pad=6, maxh=440); await R.hl('[data-gw="bulk"]')
        await p.click('[data-gw="box"][data-box="recv"]'); await p.wait_for_selector('#gwList .gwrow'); await p.wait_for_timeout(500)
        await R.scene('다른 부서가 보낸 문서는 수신 문서에 들어옵니다.', '일을 마치면 처리 완료를 누릅니다.', to='recv'); await R.fig('recv', '#pWk .gwmain', ['.gwrow .gwtag', '.gwra .btn'], pad=6, maxh=330); await R.hl('.gwra .btn')
        await p.click('[data-gw="box"][data-box="mine"]'); await p.wait_for_timeout(700); await R.click('#gwList .gwrow:has(.p-done) [data-gw="doc"]', until='[data-gw="circ"]', wait=700)
        await R.scene('끝난 문서는 회람 지정으로 다른 사람에게 보여 줄 수 있습니다.', still=False, to='share'); await R.click('[data-gw="circ"]', until='#gcGo', wait=500); await p.click('#gcD [data-v="인사팀"]'); await p.wait_for_timeout(200); await R.fig('circ', '#mgDc', ['#gcD', '#gcP', '#gcGo'], pad=14, maxh=600); await p.evaluate(MX)
        await R.scene('휴가나 출장으로 자리를 비울 때는, 부재 설정에서 대신 처리할 사람을 정합니다.', still=False, to='away'); await p.click('[data-gw="box"][data-box="todo"]'); await p.wait_for_timeout(400); await R.still(); await R.click('#pWk [data-act="deleg"]', until='#adTo', wait=500); await R.fig('away', '#mgDc', ['#adTo', '#adF', '#adU', '#adGo'], pad=14, maxh=520)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', R.figs)
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
