"""슬롯 관리 — 대장 초안 → 전문 · 상태 → 사용률 → 스케줄 대조 → 일정 · 등급(가상 스케줄)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8906)
    try:
        ck = sv.admin(dept='노선기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('slot', lang); await R.open(sv, ck, 'slot', '#slTbl tr'); p = R.pg; await p.wait_for_timeout(700); await p.evaluate("()=>{__tw.DB().ui.me='김하늘'}")
        async def tab(v): await p.evaluate('scrollTo(0,0)'); await p.click(f'#slTab [data-v="{v}"]'); await p.wait_for_timeout(1200)
        await R.scene('슬롯은 붐비는 공항에서 정해진 시각에 내리고 뜰 권리입니다.', to='home'); await R.fig('home', '#pSlot', ['.tools .tg >> nth=0 >> xpath=..' if False else '.tools .tg >> nth=1', '#slTab'], pad=6, maxh=300)
        await p.select_option('#slAp', 'NRT'); await p.wait_for_timeout(500); await R.scene('공항을 고르고 스케줄 기반 초안 작성을 누릅니다.', '그 공항을 오가는 편이 대장에 들어옵니다.', to='led', still=False); await R.still(); await R.click('#slGen', until='#slTbl [data-sx]', wait=800); r = '#slTbl tr:has([data-sx]) >> nth=0 >> '
        await R.fig('led', '#sl-led .form:has(#slTbl)', ['#slTbl tr:has([data-sx]) >> nth=0', r + 'td >> nth=6', r + 'td >> nth=9', r + '.ntg[class*=sls]'], pad=6, maxh=460)
        await p.click('#slTbl [data-se] >> nth=0'); await p.wait_for_timeout(400); await p.evaluate("document.querySelector('#slForm').scrollIntoView()"); await R.fig('form', '#slForm', ['.fields .fld >> nth=0', '.fld:has(#slfTm)', '.fld:has(#slfSt)', '.chk:has(#slfH), label:has(#slfH)', '.fld:has(#slfJx)'], pad=6, maxh=420); await p.click('#slfNew'); await p.wait_for_timeout(300)
        await R.scene('신청할 줄을 고르면 신청 전문 초안을 만들어 줍니다.', to='scr', still=False)
        for i in range(4): await p.check(f'#slTbl [data-sx] >> nth={i}')
        await R.still(); await R.click('#slScrN', until='#slOut:not([hidden])', wait=700); await R.fig('scr', '#slOut', ['#slOutTxt', '#slOutNote'], pad=6, maxh=460)
        await p.evaluate("document.getElementById('slOut').hidden=true"); await p.check('#slAll'); await p.wait_for_timeout(300); await p.select_option('#slBulkSt', 'K'); await R.scene('회신이 오면 상태를 한 번에 바꿉니다.', still=False); await R.still(); await R.fig('bulk', '#sl-led .fields:has(#slBulkSt)', ['.fld:has(#slBulkSt)', '#slBulk'], pad=8, maxh=160); await R.click('#slBulk', wait=900)
        # 사용률: 결항이 많은 편과 여유가 적은 편(가상)
        await p.evaluate("""()=>{const D=__tw.DB(),S=Object.values(D.slt).filter(x=>x&&x.ap==='NRT'&&x.ad==='D'&&!x.del).sort((a,b)=>a.tm-b.tm),day=k=>__tw.day(k);
          const cx=(x,wd,n)=>{let c=0;for(let k=-50;k<80&&c<n;k++){const d=day(k),w=(new Date(d+'T00:00:00Z').getUTCDay()+6)%7+1;if(w!==wd)continue;const key=x.fn+'|'+d+'|NRT';window.__cx(D,key);c++}};
          window.__cx=(D,key)=>{D.inst[key]=Object.assign({},D.inst[key],{c:1})};cx(S[0],1,6);cx(S[0],3,3);cx(S[0],5,1);__tw.f().dbBump&&__tw.f().dbBump();}"""); await p.select_option('#slAp', 'NRT')
        await tab('use'); await R.scene('사용률에서는 다음 시즌에도 슬롯을 지킬 수 있는지 봅니다.', to='use'); await R.fig('use', '#sl-use .form', ['.fld:has(#slpRate)', 'th:has-text("전체")', 'th:has-text("시즌 예상")', 'th:has-text("추가 결항")', 'th:has-text("판정")'], pad=6, maxh=560)
        await p.select_option('#slAp', ''); await tab('chk'); await R.scene('스케줄 대조는 슬롯이 없는 편을 찾아 줍니다.', to='chk'); await R.fig('chk', '#sl-chk .form >> nth=0', ['h3', 'tr >> nth=1 >> td >> nth=6', '[data-sm] >> nth=0'], pad=6, maxh=420); await R.hl('#sl-chk [data-sm]')
        await tab('cal'); await R.scene('조정 일정에서 신청과 반납 기한을 확인합니다.', to='cal'); await R.fig('cal', '#sl-cal .form', ['tr >> nth=1', 'input >> nth=2'], pad=6, maxh=460)
        await tab('apt'); await R.scene('공항마다의 등급과 신청할 이메일도 여기에 있습니다.'); await R.fig('apt', '#sl-apt .form >> nth=0', ['tr >> nth=1 >> td >> nth=2', 'tr >> nth=1 >> td >> nth=5'], pad=6, maxh=420)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
