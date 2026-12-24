"""제증명 — 신청 → 발급 처리(담당자) → 인쇄 → 진위 확인 → 회사 정보"""
import re, asyncio, sys
from rec import Rec, Srv
MX = "()=>{document.getElementById('mgDlg').hidden=true;document.getElementById('mgDc').innerHTML=''}"
async def run(lang='ko'):
    sv = Srv()
    try:
        ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); r = sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck); assert r[0] == 200, r
        r = sv.call('GET', 'cert/co', None, ck)[1]['co']; r.update({'co_nm_en': 'Vela Air Co., Ltd. (Fictional)', 'co_ceo_en': 'HAN Seungwon', 'co_addr_en': 'Gangseo-gu, Seoul (Fictional)'}); print('회사 정보', sv.call('POST', 'cert/co', r, ck)[:2])
        R = Rec('cert', lang); await R.open(sv, k1, 'cert', '#ceMain .gwempty, #ceMain .gwrow'); p = R.pg; pg = '.page:not([hidden]) .gwlay'
        await R.scene('제증명에서는 재직증명서와 경력증명서를 신청합니다.'); await R.cam(pg, maxz=1.0)
        await R.scene('종류를 고르고 용도를 적어 신청합니다.', still=False, to='req'); await R.click('#ceSide [data-ce="new"]', until='#ceP', wait=500); R.zoom(1.25); await R.type('#ceP', '은행 대출 심사 제출', step=2); await R.type('#ceS', '(가상) 거래 은행', step=2); await R.fig('new', '.page:not([hidden]) .gwmain', ['[data-ce="kind"]', '[data-ce="kind"][data-v="career"]', '#ceP', '#ceS', '[data-ce="req"]'], pad=6, maxh=380); await R.click('[data-ce="req"]', until='#ceMain .gwrow', wait=900); R.zoom(1); await R.still(); await R.fig('list', pg, ['#ceSide [data-ce="new"]', '#ceSide [data-v="my"]', '#ceSide [data-v="verify"]', '#ceMain .gwrow', '#ceMain .gwpill'], pad=6, maxh=360)
        sv.call('POST', 'cert', {'kind': 'career', 'purpose': '비자 신청', 'sub': '(가상) 대사관'}, k1)
        await R.login(sv, ck, 'cert', '#ceSide [data-v="todo"]'); await R.scene('담당자는 신청을 확인하고 발급합니다.', to='issue'); await R.click('#ceSide [data-v="todo"]', until='#ceMain .gwrow', wait=600); await R.fig('todo', pg, ['#ceSide [data-v="todo"]', '#ceSide [data-v="done"]', '#ceMain .gwrow'], pad=6, maxh=360); await R.click('#ceMain .gwrow:has-text("대출") [data-ce="open"]', until='[data-ce="ok"]', wait=500); await R.fig('dec', '.page:not([hidden]) .gwmain', ['.cedoc > p', '[data-ce="ok"]', '[data-ce="rej"]'], pad=6, maxh=300); await R.click('[data-ce="ok"]', wait=500)
        if await p.locator('#cfmOk:visible').count(): await R.click('#cfmOk', wait=300)
        await p.wait_for_timeout(1200); await p.click('#ceSide [data-v="co"]'); await p.wait_for_selector('#coN'); await p.wait_for_timeout(300); await R.fig('co', '.page:not([hidden]) .gwmain', ['#coN', '#coC', '#coA', '#coNe', '[data-ce="cosave"]'], pad=6, maxh=520)
        await R.login(sv, k1, 'cert', '#ceMain .gwrow'); await R.scene('발급되면 바로 인쇄하거나 PDF로 저장합니다.', to='print'); await R.click('#ceMain .gwrow:has-text("대출") [data-ce="open"]', until='.cepaper', wait=600); await R.fig('paper', '.page:not([hidden]) .gwmain', ['[data-ce="print"]', '[data-ce="printen"]', '.cetbl', '.ceno'], pad=6, maxh=1000); T = await p.inner_text('.ceno'); await R.cam('.cepaper', maxz=1.2)
        if await p.locator('[data-ce="printen"]').count(): await R.click('[data-ce="printen"]', until='#ceEnN', wait=400); await p.fill('#ceEnN', 'YOON Saebom'); await p.fill('#ceEnP', 'Bank loan application'); await R.fig('en', '#mgDc', ['#ceEnN', '#ceEnD', '#ceEnT', '#ceEnP', '#ceEnS', '[data-cen="go"]'], pad=14); await p.evaluate(MX)
        no = re.search(r'(?:발급 번호|Certificate No\.)\s*(\S+)', T)[1]; h = re.search(r'(?:확인 코드|Verification code)\s*(\S+)', T)[1]; print(no, h)
        await p.evaluate('scrollTo(0,0)'); await R.scene('받은 증명서가 진짜인지는 발급 번호와 확인 코드로 확인합니다.', still=False, to='verify'); await R.click('#ceSide [data-v="verify"]', until='#ceVn', wait=400); R.zoom(1.25); await R.type('#ceVn', no, step=3); await R.type('#ceVh', h, step=3); await R.click('[data-ce="vgo"]', wait=900); await R.fig('verify', '.page:not([hidden]) .gwmain', ['#ceVn', '#ceVh', '[data-ce="vgo"]', '#ceVr'], pad=6, maxh=340)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
