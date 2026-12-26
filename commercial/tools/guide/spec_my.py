"""내 정보 — 한눈 요약 → 연락처 → 인사기록카드 → 목표 → 1:1 면담 → 급여 명세서"""
import asyncio, datetime, json, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리')
        r = sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck); assert r[0] == 200, r
        sv.call('POST', 'me/profile', {'email': 'saebom@velaair.example', 'tel': '02-000-0231', 'mob': '010-0000-0231', 'mob_open': 0}, k1)
        for sec, d in (('lic', [{'nm': '컴퓨터활용능력 1급', 'org': '(가상) 자격 기관', 'd1': '2021-05-10'}, {'nm': '항공 보안 자격', 'org': '(가상) 보안 교육원', 'd1': '2024-02-01', 'd2': D(40)}]), ('edu', [{'lv': 'ba', 'sch': '(가상) 한빛대학교', 'maj': '경영학', 'd1': '2016-03', 'd2': '2020-02', 'st': 'grad'}])): r = sv.call('POST', 'hr/prof', {'uid': u, 'sec': sec, 'data': d, 't0': 0}, k1); assert r[0] == 200, r
        n = datetime.date.today(); per = f"{n.year}-H{1 if n.month < 7 else 2}"
        r = sv.call('POST', 'hr/okr', {'per': per, 'obj': '일본 노선 단체 판매를 키운다', 'krs': [{'t': '단체 매출', 'tgt': 500, 'cur': 410, 'unit': '백만원'}, {'t': '신규 여행사 계약', 'tgt': 4, 'cur': 3, 'unit': '곳'}]}, k1); assert r[0] == 200, r
        runs = sv.call('GET', 'pay/runs', None, ck)[1]['rows']; det = sv.call('GET', 'pay/runs/' + runs[0]['id'], None, ck)[1]; S = det.get('slips') or det.get('rows') or []; S = [s for s in S if (s.get('res') or {}).get('items') and 2.8e6 < s.get('gross', 0) < 4.6e6]; s0 = S[0]; slip = {'ym': runs[0]['ym'], 'kind': 'reg', 'seq': 1, 'gross': s0['gross'], 'net': s0['net'], 'res': s0['res'], 'note': '', 'openT': 1}
        R = Rec('my', lang); await R.open(sv, k1, 'my', '#ssMy .sstile'); p = R.pg; await p.wait_for_selector('#okrMy .okcard')
        await R.scene('내 정보에서는 내 인사 기록과 연차, 교육, 급여 명세서를 봅니다.'); await R.cam('#ssMy', maxz=1.3)
        await R.fig('card', '.mycard', ['.myhd', '.mydl', '[data-my="og"]', '[data-my="cert"]'], pad=12)
        await R.fig('self', '#ssMy', ['[data-ss="att"]', '[data-ss="apv"]', '[data-ss="trn"]', '[data-ss="ex"]', '[data-ss="cert"]', '.ssrq .wkchips'], pad=12); await R.hl('.ssrq .wkchips')
        await R.scene('전화번호나 이메일이 바뀌면 직접 수정합니다.', still=False, to='tel'); await R.move('#myMob'); await p.fill('#myMob', '010-0000-0232'); await R.still(); await R.fig('tel', '.mysec:has(#myEm)', ['#myEm', '#myTel', '#myMob', '.chk:has(#myMo)', '[data-my="save"]'], pad=12); await R.click('[data-my="save"]', wait=1300); await p.wait_for_selector('#okrMy .okcard')
        await R.scene('인사기록카드에는 가족, 학력, 자격 같은 정보를 남깁니다.', still=False, to='rec'); await R.click('[data-rc="tab"][data-v="lic"]', wait=500); await R.fig('rec', '.rcsec', ['.rctabs', '.rcrow', '.rcrow [data-rc="ed"]', '.ctacts [data-rc="ed"]'], pad=12); await R.click('.ctacts [data-rc="ed"]', until='[data-rcf="nm"]', wait=400); await p.fill('[data-rcf="nm"]', '(가상) 항공 예약 시스템 자격'); await p.fill('[data-rcf="d1"]', D(-3)); await R.still(); await R.fig('recadd', '#mgDc', ['[data-rcf="nm"]', '[data-rcf="no"]', '[data-rcf="org"]', '[data-rcf="d1"]', '[data-rcf="d2"]', '[data-rcd="go"]'], pad=14); await R.click('[data-rcd="go"]', wait=900)
        await R.scene('기간마다 목표를 세우고 진행률을 기록합니다.', still=False, to='okr'); await R.move('#okrMy .okcard'); await R.fig('okr', '#okrMy', ['[data-okper]', '[data-okr="new"]', '.okcard', '[data-okr="ed"]', '[data-one="req"]'], pad=12, maxh=520); await R.click('[data-okr="ed"]', until='#okObj', wait=400); await R.fig('okred', '#mgDc', ['#okObj', '[data-okk="0"][data-f="t"]', '[data-okk="0"][data-f="cur"]', '[data-okk="0"][data-f="tgt"]', '[data-okk="0"][data-f="unit"]', '.oked .sfr .wkchips'], pad=14, maxh=560); await R.move('[data-okk="0"][data-f="cur"]'); await p.fill('[data-okk="0"][data-f="cur"]', '460'); await R.still(); await R.click('[data-okr="save"]', wait=1200)
        if await p.locator('[data-one="req"]').count():
            await R.scene('부서장에게 일대일 면담을 요청할 수도 있습니다.', still=False, to='one'); await R.click('[data-one="req"]', until='#o1D', wait=400); await p.fill('#o1D', D(5)); await p.fill('#o1A', '하반기 목표 진행 상황과 내년에 배우고 싶은 업무'); await p.fill('[data-o1k="0"][data-f="t"]', '하반기 실적 정리해 오기'); await R.still(); await R.fig('one', '#mgDc', ['#o1D', '#o1A', '#o1N', '#o1Acts', '[data-one="save"]'], pad=14, maxh=640); await R.click('[data-one="save"]', wait=1200)
        else: print('!! 부서장 없음')
        await p.route('**/api/g/pay/my', lambda rt: rt.fulfill(json={'ok': True, 'rows': [slip]})); await p.evaluate("go('att')"); await p.wait_for_timeout(600); await p.evaluate("go('my')"); await p.wait_for_selector('[data-my="slip"]'); await p.wait_for_selector('#okrMy .okcard'); await p.wait_for_timeout(700)
        await R.scene('급여 명세서는 회사가 공개하면 바로 볼 수 있습니다.', still=False, to='slip'); await R.move('[data-my="slip"]'); await R.fig('sliplist', '.mysec:has([data-my="slip"])', ['[data-my="slip"]'], pad=12); await R.click('[data-my="slip"]', until='.myslip', wait=500); await R.fig('slip', '#mgDc', ['.myslip .mytbl >> nth=0', '.myslip .mytbl >> nth=1', '.mynet'], pad=14, maxh=720); await p.evaluate(MX)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
