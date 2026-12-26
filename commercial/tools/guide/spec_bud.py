"""사업계획 대비 실적 — 결과(예시 조직) → 조직 준비 → 목표 · 예산 → 실적 · 마감(가상 금액)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8917)
    try:
        ck = sv.admin(dept='재무팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('bud', lang); await R.open(sv, ck, 'bud', '#bdDoc h1'); p = R.pg; await p.wait_for_timeout(1500)
        await R.scene('목표와 예산을 실제와 비교하는 화면입니다.', to='home'); await R.tall(900, 'home', '#pBud .tools >>> #bdDoc table >> nth=0', ['.tg:has(#bdOrg)', '#bdK', '#bdDoc .srks', '#bdDoc table >> nth=0'], pad=6, maxh=700)
        await p.evaluate("()=>{const t=document.querySelectorAll('#bdDoc table')[1];t.scrollIntoView();scrollBy(0,-150)}"); await R.scene('계정마다 어디서 차이가 났는지 봅니다.'); await R.tall(1000, 'acct', '#bdDoc table >> nth=1', ['tbody tr >> nth=1', 'tbody tr.mgbad >> nth=0'], pad=6, maxh=640)
        await p.evaluate("go('cfg')"); await p.wait_for_timeout(500); await p.click('#pgCfg button:text-is("경영")'); await p.wait_for_timeout(500); await R.scene('처음에는 조직을 등록합니다.', to='org', still=False); await R.click('#orgSmp', wait=900); await R.still(); await R.tall(1300, 'org', '#cfgOrgBox', ['.cfgorg tr >> nth=1', '#orgRe'], pad=6, maxh=1000)
        await p.evaluate("go('bud')"); await p.wait_for_timeout(800); await p.click('#bdV [data-v="in"]'); await p.wait_for_timeout(500); await p.evaluate("()=>{const s=document.getElementById('bdOrg'),o=[...s.options].find(e=>/도쿄지점|Tokyo/.test(e.textContent));s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}"); await p.wait_for_timeout(700)
        await R.scene('조직마다 목표와 예산을 달마다 적습니다.', to='input', still=False); await R.move('#bdTbl input'); await p.focus('#bdTbl input >> nth=0')
        PST = """(t)=>{const e=document.activeElement,d=new DataTransfer();d.setData('text/plain',t);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}"""
        R1 = lambda b, k: '\t'.join(str(round(b * (1 + k * (((m * 7) % 5) - 2) / 40), 1)) for m in range(12))
        await p.evaluate(PST, '\n'.join([R1(820, 3), R1(64, 2), R1(38, 2), R1(0, 0)])); await p.wait_for_timeout(700); await R.still()
        await p.evaluate("()=>{const r=[...document.querySelectorAll('#bdTbl tr')].find(t=>/인건비|Labour/.test(t.textContent));r.querySelector('input').focus()}"); await p.evaluate(PST, '\n'.join(R1(b, 2) for b in (95, 0, 42, 0, 0, 31, 18, 22, 6, 5, 4, 3, 2))); await p.wait_for_timeout(700); await R.still(); await R.fig('input', '#pBud', ['.tg:has(#bdOrg)', '#bdTbl tr >> nth=2', '#bdTbl tr >> nth=0 >> th >> nth=13'], pad=6, maxh=600)
        await p.click('#bdV [data-v="act"]'); await p.wait_for_timeout(700); await R.scene('실적을 적고 달을 마감하면 비교한 결과가 표시됩니다.', to='close', still=False); await p.focus('#bdTbl input >> nth=0'); await p.evaluate(PST, '\n'.join([R1(846, 4), R1(66, 3), R1(35, 3)])); await p.wait_for_timeout(700); await R.still(); await R.click('#bdCl button >> nth=0', until='#cfm', wait=500); await R.click('#cfm button:has-text("확인")', wait=900); await R.still(); await R.fig('close', '#pBud', ['#bdCl .mclrow', '#bdTbl tr >> nth=2'], pad=6, maxh=560)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
