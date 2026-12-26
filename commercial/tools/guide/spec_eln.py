"""이러닝 — 들어야 할 강좌 → 읽기 → 시험 → 수료증 → 강좌 등록(담당자) → 수강 현황"""
import asyncio, datetime, json, sqlite3, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv()
    try:
        D = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat(); ck = sv.admin(); sv.call('POST', 'admin/seed', {}, ck); u, k1 = sv.user(ck, 'e1', '윤새봄', '영업기획팀', '대리'); sv.call('POST', 'hr/emp', {'uid': u, 'eno': 'V0231', 'join_d': '2023-04-01', 'etype': 'reg'}, ck)
        R = Rec('eln', lang); await R.open(sv, ck, 'eln', '[data-ed="ellib"]'); p = R.pg; pg = '.page:not([hidden]) .edpg'
        await p.click('[data-ed="ellib"]'); await p.click('#cfmOk'); await p.wait_for_selector('#elMain [data-ed="eldoc"]', timeout=20000); await p.wait_for_timeout(2500)
        L = sv.call('GET', 'trn/el', None, ck)[1]['rows']; e = next(x for x in L if '개인정보' in x['nm']); r = sv.call('POST', f"trn/el/{e['id']}/asg", {'uids': [u], 'due': D(14)}, ck); assert r[0] == 200, r
        AN = {}
        for q in sv.call('GET', f"trn/el/{e['id']}?edit=1", None, ck)[1]['qz']: AN[q['q']] = q['o'][q['a']]; AN[q.get('q2') or q['q']] = (q.get('o2') or q['o'])[q['a']]
        await R.login(sv, k1, 'eln', '#elMain [data-ed="eldoc"]'); await R.scene('회사가 올린 강좌를 읽고 시험을 봅니다.'); await R.fig('home', pg, ['#elMain .mysec >> nth=0', '#elMain .mysec >> nth=1', '#elMain [data-ed="eldoc"]'], pad=6, maxh=640)
        await R.step('study', 1); await R.click(f'#elMain [data-id="{e["id"]}"]', until='.edtxt', wait=600); await R.fig('study', pg, ['.edsteps', '.edtxt > div', '[data-ed="elseen"]'], pad=6, maxh=640)
        await R.step('study', 2)
        while await p.locator('[data-ed="elseen"]').count(): await R.click('[data-ed="elseen"]', wait=350)
        await R.click('[data-ed="elgo"]', until='.edqz', wait=600)
        await p.evaluate("""A=>{document.querySelectorAll('.edqz fieldset').forEach(f=>{const q=f.querySelector('legend').innerText.replace(/^\\d+\\. /,'').trim(),l=[...f.querySelectorAll('label')].find(l=>l.innerText.trim()===A[q]);if(l)l.querySelector('input').click();});}""", AN); await p.wait_for_timeout(400); await R.still()
        await R.fig('test', pg, ['.edqz fieldset', '[data-ed="elsend"]'], pad=6, maxh=1500); await R.click('[data-ed="elsend"]', until='.edres', wait=600); await p.evaluate('scrollTo(0,0)'); await R.fig('res', pg, ['.edres', '.edqz fieldset', '[data-ed="cert"]'], pad=6, maxh=1500)
        await R.click('[data-ed="cert"]', until='.edcert', wait=600); await R.fig('crt', '#wkPrn', ['#edPrGo', '.edcert'], pad=6, maxh=1000); await p.click('#edPrX')
        await R.login(sv, ck, 'eln', '[data-ed="elnew"]'); await R.step('make', 1); await R.click('[data-ed="elnew"]', until='#elNm', wait=500); await p.fill('#elNm', '(가상) 기내 서비스 기본'); await p.locator('[data-ed="elcrs"]').nth(1).click(); await p.wait_for_timeout(400); await R.still()
        await R.fig('make', pg, ['#elNm', '[data-ed="elcrs"] >> nth=0', '[data-ed="elrec"] >> nth=0', '#el_mins'], pad=6, maxh=700); await p.click('[data-ed="elcancel"]'); await p.wait_for_selector('[data-ed="elwho"]')
        await R.step('who', 1); await R.click(f'[data-ed="elwho"][data-id="{e["id"]}"]', until='#elDue', wait=700); await p.locator('[data-ed="elst2"][data-v=""]').click(); await p.fill('#elDue', D(30)); await p.locator('[data-edck="el"]').nth(0).check(); await p.wait_for_timeout(300); await R.still()
        await R.fig('who', pg, ['[data-ed="elst2"]', '#elDue', '[data-edck="el"]', '[data-ed="elasg"]'], pad=6, maxh=560)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
