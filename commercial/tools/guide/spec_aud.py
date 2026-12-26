"""수검 · 점검 — 목록 → 등록 → 점검표 → 지적 사항 → 시정 조치 → 결과"""
import asyncio, datetime, sys
from rec import Rec, Srv
IT = [('작업 안전', 'Work safety', '항공기 접근 전에 장비를 멈추고 확인합니까', 'Is equipment stopped and checked before approaching the aircraft?', 'RM 3.1'), ('작업 안전', 'Work safety', '주기장 이물질을 출발 전후로 확인합니까', 'Is the stand checked for foreign objects before and after departure?', 'RM 3.4'), ('장비', 'Equipment', '장비 일일 점검표를 빠짐없이 작성합니까', 'Are daily equipment checks complete?', 'RM 5.2'), ('교육', 'Training', '업무별 필수 교육이 유효합니까', 'Is mandatory training valid?', 'TM 2.1')]
async def run(lang='ko'):
    sv = Srv(db='/tmp/gd_aud.db')
    try:
        td = datetime.date.today(); D = lambda n: (td + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); me = sv.call('GET', 'me', None, ck)[1]['me']['id']; items = [{'g': a, 'ge': b, 't': c, 'e': d, 'r': r} for a, b, c, d, r in IT]
        def P(p, b, k=ck): r = sv.call('POST', 'aud/' + p, b, k); assert r[0] == 200, (p, r); return r[1]
        rev = lambda a: sv.call('GET', 'aud/a/' + a, None, ck)[1]
        base = lambda s, t, o, g, st, d, **x: dict({'side': s, 'typ': 'rg', 'ttl': t, 'org': o, 'tgt': g, 'stn': st, 'd': D(d), 'd2': D(d), 'lead': me, 'mem': [u], 'area': [], 'days': 30, 'items': items}, **x)
        P('save', base('in', '상반기 안전 점검', '감독기관', '운항본부', '', 24, prep=[{'txt': '이전 지적 사항 확인', 'en': 'Check earlier findings', 'due': D(5)}, {'txt': '매뉴얼 최신본 확인', 'en': 'Check manuals are current', 'due': D(9)}]))
        a1 = P('save', base('out', '간사이 조업사 정기 점검', '', '가상 조업사 A', 'KIX', -6))['id']; P('st', {'aud': a1, 'to': 'ex', 'rev': 1}); P('res', {'aud': a1, 'rows': [[0, 'ok', ''], [1, 'ok', ''], [2, 'ng', '3일분 점검표 누락'], [3, 'ok', '']]})
        f = P('find/x', {'aud': a1, 'item': 2, 'cls': 'mn', 'area': 'gse', 'txt': '견인차 일일 점검표 3일분 누락', 'ref': 'RM 5.2', 'uid': u, 'due': D(24)})['id']; P('st', {'aud': a1, 'to': 'ca', 'rev': 2}); P('fs', {'aud': a1, 'id': f, 'k': 'plan', 'cause': '교대 때 점검표를 넘기지 않음', 'plan': '교대 확인 항목에 점검표를 추가하고 매주 확인', 'rev': 1}, k1)
        a2 = P('save', base('out', '나리타 조업사 정기 점검', '', '가상 조업사 B', 'NRT', 0))['id']; P('st', {'aud': a2, 'to': 'ex', 'rev': 1})
        R = Rec('aud', lang); await R.open(sv, ck, 'aud', '#auMain .mtrow'); p = R.pg; await R.scene('받는 점검과 하는 점검을 한곳에서 관리합니다.')
        await R.fig('home', '#pAud .gwlay', ['#auMain .hsw > .wkchips:nth-of-type(1)', '#auMain .hsw > .wkchips:nth-of-type(2)', '#auMain .mtrow', '#auSide [data-v="me"]'], pad=0, maxh=620)
        await R.step('new', 1); await R.click('#auSide [data-qa="new"]', until='#auT', wait=500); await R.click('[data-qa="eside"][data-v="out"]', wait=300); await R.type('#auT', '하네다 조업사 정기 점검', step=2); await R.click('[data-qa="etpl"][data-v="b_gha"]', wait=300)
        await R.fig('new', '#auMain .qafm', ['[data-qa="eside"][aria-pressed="true"]', '#auT', '#auDy', '[data-qa="plead"]', '[data-qa="etpl"][aria-pressed="true"]'], pad=0, maxh=980); await R.step('new', 3); await R.hl('[data-qa="fs"]')
        await R.click('[data-qa="fx"]', until='#cfmOk', wait=300); await R.click('#cfmOk', until='#auMain .mtrow', wait=700)
        await R.scene(to='chk'); await R.click(f'#auMain .mtrow[data-id="{a2}"]', until='.qaq', wait=600); await R.step('chk', 1); await R.click('[data-qa="cv"][data-i="0"][data-v="ng"]', wait=300); await R.type('[data-qan="0"]', '정지 확인 없이 접근'); await R.click('[data-qa="cv"][data-i="1"][data-v="ok"]', wait=300)
        await R.fig('chk', '#auSub', ['[data-qa="cv"][data-i="0"][data-v="ok"]', '[data-qan="0"]', '[data-qa="callok"]', '[data-qa="csave"]'], pad=6, maxh=620); await R.click('[data-qa="callok"]', wait=400); await R.click('[data-qa="csave"]', until='[data-qa="fnew"]', wait=900)
        await R.step('chk', 2); await R.click('[data-qa="fnew"]', until='#auFx', wait=500); await R.scene(to='find'); await R.click('[data-qa="farea"][data-v="rmp"]', wait=300)
        await R.fig('find', '#auMain .qaff', ['[data-qa="fcls"][aria-pressed="true"]', '[data-qa="farea"][aria-pressed="true"]', '#auFx', '[data-qa="pown"]', '#auFd'], pad=4, maxh=760); await R.click('[data-qa="fcx"]', wait=400)
        await R.click('#auSide [data-qa="go"][data-v="me"]', until='#auMain .mtrow', wait=600); await R.scene(to='cap'); await R.click('#auMain .mtrow', until='.qafd', wait=600); await R.fig('cap', '.qafd', ['.qafh .gwpill', '.qadl', '[data-v="pok"]'], pad=6, maxh=520); await R.step('cap', 2); await R.click('.qafd [data-v="pok"]', until='#mgDlg [data-ctd="go"]', wait=400); await R.click('#mgDlg [data-ctd="go"]', wait=900)
        await R.click('[data-qa="sub"][data-v="rep"]', until='.qarep', wait=500); await R.scene(to='rep'); await R.hl('[data-qa="print"]'); await R.click('#auSide [data-qa="go"][data-v="tpl"]', until='[data-qa="tview"]', wait=600); await R.scene(to='tpl'); await R.hl('[data-qa="tview"][data-id="b_gha"]')
        await R.rest('tpl'); await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
