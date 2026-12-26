"""운임 비교 — 조사 설정 → 매주 조사 → 추이 · 예약률 어림 → 개별 조회(가상 항공사 코드 XA · XB, 가상 운임)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8903)
    try:
        ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('fare', lang); await R.open(sv, ck, 'entry', '#enTbl input'); p = R.pg; await p.evaluate("()=>{__tw.DB().ui.me='김하늘';go('fare')}"); await p.wait_for_selector('#svGrid .svcard'); await p.click('#svCfgBtn'); await p.wait_for_selector('#svRts input')
        # 실제 항공사의 운임을 지어내지 않도록 경쟁사는 가상 코드로
        while await p.locator('#svRts [data-sx]').count() > 3: await p.click('#svRts [data-sx] >> nth=-1')
        for i, r in enumerate((('ICN', 'NRT', 'XA, XB'), ('ICN', 'KIX', 'XA, XB'), ('ICN', 'BKK', 'XA, XC'))):
            for k, v in zip(('fr', 'to', 'cr'), r): await p.fill(f'#svRts [data-sf="{i}|{k}"]', v)
        for _ in range(2): await p.click('#svRts [data-sm="0|1"]')
        await p.wait_for_timeout(300); await p.evaluate('scrollTo(0,0)')
        await R.scene('운임 비교는 매주 경쟁사의 운임을 적어 비교하는 화면입니다.', to='home'); await R.fig('cfg', '#svCfg', ['.fields >> nth=0', '.chk:has(#svSeat)', '#svRts tr >> nth=1', '#svRts [data-sf="0|sup"]', '#svFill', '#svSave'], pad=0, maxh=560)
        await R.scene('조사할 노선과 경쟁사를 정하고 저장합니다.', still=False); await R.click('#svSave', wait=1000)
        if await p.locator('#svCfg:visible').count(): await p.click('#svCfgBtn'); await p.wait_for_timeout(300)
        # 지난 12주 기록(가상)
        await p.evaluate("""()=>{const D=__tw.DB(),X=__tw.x,c=X.svCfg(),own=X.frOwn(),cw=X.svWeek(),n=s=>Date.parse(s)/864e5,ds=x=>new Date(x*864e5).toISOString().slice(0,10),B={XA:289000,XB:214000,XC:262000},P={7:1.2,30:1,60:.9};let z=7;const rnd=()=>(z=(z*16807)%2147483647)/2147483647;
          for(let i=0;i<12;i++){const w=ds(n(cw)-7*i);c.rts.forEach((r,ri)=>c.pts.forEach(p=>{const d=ds(n(w)+p);[own,...r.cr].forEach(cr=>{if(i===0&&ri===0)return;const h=rnd(),v=Math.round((cr===own?236000:B[cr])*P[p]*(r.to==='BKK'?1.35:1)*(1.02-i*.004+(h-.5)*.07)/100)*100,id='gd'+w+r.to+cr+p,t=Date.now();D.far[id]={id,fr:r.fr,to:r.to,d,cr,p:v,cur:'KRW',sv:w,t,by:'김하늘'};
            if(cr!==own){const k=[w,r.fr,r.to,d,cr].join('|');D.fst[k]={id:k,ls:Math.round(180*(1-Math.min(.94,Math.max(.2,(100-p)/108+(h-.5)*.12)))),t,by:'김하늘'}}})}))}__tw.f().dbBump&&__tw.f().dbBump();go('home');go('fare');}"""); await p.wait_for_timeout(900)
        await R.scene('줄마다 있는 단추로 판매 사이트를 열고 가장 싼 운임을 적습니다.', to='week'); I = lambda pt, cr: f'[data-sv="0|{pt}|{cr}"]'; L = lambda pt, cr: f'[data-ls="0|{pt}|{cr}"]'; own = await p.evaluate('__tw.x.frOwn()')
        await R.move('.svcard >> nth=0 >> .svlk >> nth=0'); await R.type(I(7, own), '283000', step=3); await p.keyboard.press('Tab'); await p.wait_for_timeout(200); await R.type(I(7, 'XA'), '342000', step=3); await p.keyboard.press('Tab'); await R.type(I(7, 'XB'), '251000', step=3); await p.keyboard.press('Tab'); await p.wait_for_timeout(400); await R.still()
        for pt, cr, v in ((30, own, 231000), (30, 'XA', 296000), (30, 'XB', 238000), (60, own, 209000), (60, 'XA', 258000), (60, 'XB', 196000)): await p.fill(I(pt, cr), str(v)); await p.keyboard.press('Tab')
        for pt, cr, v in ((7, 'XA', 41), (7, 'XB', 14), (30, 'XA', 118), (30, 'XB', 96), (60, 'XA', 172), (60, 'XB', 150)): await p.fill(L(pt, cr), str(v)); await p.keyboard.press('Tab')
        await p.wait_for_timeout(500); await p.evaluate("go('home');go('fare')"); await p.wait_for_timeout(500); await R.scene('빨강이면 우리가 비싸고, 초록이면 더 쌉니다.', still=False); await R.still(); await R.hl('.svcard >> nth=0 >> .svdf >> nth=0')
        await p.evaluate("()=>{const a=document.querySelectorAll('.svcard');a[1].style.display=a[2].style.display='none'}"); await R.fig('week', '#frSv', ['#svProg', '.svcard >> nth=0 >> td.svd >> nth=0', '.svcard >> nth=0 >> .svlk >> nth=0', I(7, 'XA'), I(7, 'XB'), '.svcard >> nth=0 >> .svdf >> nth=0'], pad=0, maxh=560)
        await R.fig('lf', '.svcard >> nth=0', ['.svlf >> nth=0 >> .cplf >> nth=0', '.svlf >> nth=0 >> .own'], pad=6, maxh=320); await p.evaluate("()=>document.querySelectorAll('.svcard').forEach(e=>e.style.display='')")
        await R.scene('운임 추이에서 지난 12주의 변화를 봅니다.', to='read', still=False); await R.move('#svTr'); await R.fig('trend', '.form:has(#svTc)', ['.fields:has(#svTr)', '#svTc'], pad=0, maxh=560)
        await p.evaluate('scrollTo(0,0)'); await p.click('#frTab [data-v="one"]'); await p.wait_for_selector('#frOwn table'); await p.wait_for_timeout(700); await R.scene('개별 조회에서는 한 날짜의 운임을 수하물 조건까지 남깁니다.', to='one'); await R.fig('one', '#frOne', ['.tools >> nth=0', '#frLinks', '#frOwn [data-fo] >> nth=0'], pad=8, maxh=460)
        await p.fill('#frfCr', 'XA'); await p.fill('#frfFn', 'XA701'); await p.fill('#frfTm', '09:00'); await p.fill('#frfP', '298000'); await p.select_option('#frfBag', 'Y'); await R.move('#frfP'); await R.fig('form', '#frForm', ['.fld:has(#frfCr)', '.fld:has(#frfP)', '.fld:has(#frfBag)', '.fld:has(#frfSrc)'], pad=0, maxh=420); await R.click('#frfSave', wait=700)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
