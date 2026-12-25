"""사규 · 매뉴얼 — 찾기 → 읽기 → 열람 확인 → 등록 · 게시 → 개정 · 조회 현황"""
import asyncio, sys
from rec import Rec, Srv
MP = "()=>{document.getElementById('gdPv').innerHTML='';const r=document.querySelector('#gdList .gwrow.sel [data-gd=\"pg\"]');if(r)r.click()}"; MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
BODY = '제1조(목적) 이 기준은 직원의 유니폼 착용 방법을 정한다. 제2조(대상) 공항에서 근무하는 모든 직원에게 적용한다.'
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); us = [sv.user(ck, f'e{i}', n, d, t) for i, (n, d, t) in enumerate((('윤새봄', '영업기획팀', '대리'), ('차이든', '인사팀', '과장'), ('노가람', '인천공항지점', '사원')))]
        R = Rec('gd', lang); await R.open(sv, ck, 'gd', '#gdList .gwrow'); p = R.pg; again = lambda: p.evaluate(MP)
        await R.scene('사규 매뉴얼에서는 회사 규정과 업무 매뉴얼을 찾아 읽습니다.'); await R.cam('#pGd', maxz=1.0)
        await R.fig('home', '#pGd', ['#gdQ', '#gdSide [data-gd="sp"]', '#gdSide [data-gd="box"][data-v="ack"]', '#gdList .gwrow'], pad=6, maxh=620)
        await R.scene('찾는 말을 적으면 제목과 내용에서 찾아 줍니다.', still=False, to='find'); await R.type('#gdQ', '휴게', step=1); await p.wait_for_timeout(900); await R.still(); await R.fig('find', '#pGd .gwlay', ['#gdQ', '#gdList .gwrow'], pad=6, maxh=400); await p.fill('#gdQ', ''); await p.wait_for_timeout(700)
        await R.scene('읽었다고 확인해야 하는 문서는 확인 필요에 모입니다.', '끝까지 읽고 열람 확인을 누릅니다.', still=False, to='ack'); await R.click('[data-gd="box"][data-v="ack"]', until='#gdList .gwrow', wait=600); await R.click('#gdList [data-gd="pg"] >> nth=0', until='#gdPv [data-gd="ack"]', wait=700)
        await R.fig('read', '#gdPv', ['.gwdh .msg', '[data-gd="sum"]', '[data-gd="vers"]', '.gdbody', '[data-gd="ack"]'], pad=0, maxh=660, mclip='#gdPvM', mpre=MP, mpost=MX); await again(); await p.wait_for_timeout(700)
        await R.click('#gdPv [data-gd="ack"]', wait=1200)
        await p.click('#gdSide [data-gd="sp"] >> nth=0'); await p.wait_for_selector('#gdList .gwrow'); await p.wait_for_timeout(500); await p.click('#gdList [data-gd="pg"] >> nth=0'); await p.wait_for_selector('#gdPv .gwdoc'); await p.wait_for_timeout(600)
        await R.scene('개정 이력에서는 언제, 왜 바뀌었는지 볼 수 있습니다.', to='vers'); await R.click('#gdPv [data-gd="vers"]', until='.gdvers', wait=600); await R.fig('vers', '.gdvers', ['.gdv > .msg', '[data-gd="ver"]'], pad=20, maxh=300, mclip='#gdPvM .gdvers', mpre=MP[:-1] + ";setTimeout(()=>document.querySelector('#gdPvM [data-gd=\"vers\"]').click(),420)}", mpost=MX); await again(); await p.wait_for_timeout(700)
        await R.scene('규정 담당자는 새 문서를 등록하고, 저장한 뒤 게시합니다.', '게시하기 전에는 다른 직원에게 보이지 않습니다.', still=False, to='new'); await p.evaluate('scrollTo(0,0)'); await R.click('#gdNew', until='#gdT', wait=600); await p.fill('#gdT', '유니폼 착용 기준'); await p.fill('#gdPv .sedarea', BODY); await p.click('#gdPv [data-gd="opt"][data-k="ack"]')
        await R.fig('new', '#gdPv', ['#gdT', '.sed', '#gdEF', '[data-gd="save"]'], pad=0, maxh=690, mclip='#gdPvM', mpre="()=>{document.getElementById('gdPv').innerHTML='';document.getElementById('gdNew').click()}", mpost=MX); await p.click('#gdNew'); await p.wait_for_timeout(500)
        await R.fig('opts', '#gdPv .gdopts', ['[data-gd="opt"][data-k="ack"]', '[data-gd="opt"][data-k="dl"]', '#gdTags', '#gdPar'], pad=16, mclip='#gdPvM .gdopts', mpre="()=>{document.getElementById('gdPv').innerHTML='';document.getElementById('gdNew').click()}", mpost=MX); await p.click('#gdNew'); await p.wait_for_timeout(500); await R.still(); await R.type('#gdT', '유니폼 착용 기준', step=2); await p.fill('#gdPv .sedarea', BODY); await R.click('#gdPv [data-gd="opt"][data-k="ack"]', wait=250)
        await R.click('#gdPv [data-gd="save"]', until='#gdPv [data-gd="pub"]', wait=1000); await R.click('#gdPv [data-gd="pub"]', until='#gdNote', wait=500); await R.fig('pub', '#mgDc', ['#gdNote', '#gdGo'], pad=14); await R.click('#gdGo', wait=1200)
        sp = sv.call('GET', 'doc/spaces', None, ck)[1]['rows'][0]['id']; pg = [x['id'] for x in sv.call('GET', 'doc/pages?space=' + sp, None, ck)[1]['rows'] if x['ttl'] == '유니폼 착용 기준'][0]
        for i, (_, k) in enumerate(us): sv.call('GET', 'doc/pages/' + pg, None, k); i < 2 and sv.call('POST', f'doc/pages/{pg}/ack', {}, k)
        await R.step('edit', 1); await R.click('#gdPv [data-gd="edit"]', until='#gdT', wait=700); await R.move('#gdPv .sedarea'); await p.fill('#gdPv .sedarea', BODY + ' 겨울에는 지정된 외투를 함께 입습니다.'); await R.still()
        await R.step('edit', 2); await R.click('#gdPv [data-gd="save"]', until='#gdPv [data-gd="pub"]', wait=1000)
        await R.step('edit', 3); await R.click('#gdPv [data-gd="pub"]', until='#gdNote', wait=500); await R.type('#gdNote', '겨울 외투 착용 기준을 추가함', step=3); await R.click('#gdGo', wait=1200); await R.rest('edit')
        await R.scene('조회 현황에서 누가 읽고 확인했는지 볼 수 있습니다.', still=False, to='reads'); await p.click('#gdPv [data-gd="reads"]'); await p.wait_for_timeout(900); await R.still(); await R.fig('reads', '#gdX', ['.gwcm h4 small', '.gdv'], pad=14, maxh=300, mclip='#gdPvM #gdX', mpre=MP[:-1] + ";setTimeout(()=>document.querySelector('#gdPvM [data-gd=\"reads\"]').click(),420)}", mpost=MX)
        await p.click('#gdSide [data-gd="spadm"]'); await p.wait_for_selector('.gdadm'); await p.wait_for_timeout(400); await R.fig('adm', '#pGd .gwmain', ['[data-gd="spnew"]', '.fmrow .fmnm', '[data-gd="spmv"]', '[data-gd="spedit"]'], pad=6, maxh=360); await p.click('[data-gd="spnew"]'); await p.wait_for_selector('.gdspd'); await p.wait_for_timeout(300); await p.fill('#gdSn', '지점 업무 기준'); await R.fig('cls', '#mgDc', ['#gdSn', '.wkchips:has([data-gs="kind"])', '.wkchips:has([data-gs="rall"])'], pad=14, maxh=560)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
