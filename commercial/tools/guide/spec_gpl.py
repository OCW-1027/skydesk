"""단체 · 인센티브 — 목록 → 신규 등록 → 단계 · 기한 → 인센티브 조건 → 좌석 블록 대장(가상 자료)"""
import asyncio, sys
from rec import Rec, Srv
async def run(lang='ko'):
    sv = Srv(8904)
    try:
        ck = sv.admin(dept='영업기획팀'); sv.call('POST', 'admin/seed', {}, ck); R = Rec('gpl', lang); await R.open(sv, ck, 'gpl', '#gpTbl select'); p = R.pg; await p.wait_for_timeout(700); await p.evaluate("()=>{const D=__tw.DB();D.ui.me='김하늘'}")
        await R.scene('단체 여행을 문의부터 발권까지 한 화면에서 관리합니다.', to='home'); await R.fig('home', '#pGpl', ['#gpSt', '.tg:has(#gpTy)', '#gpKpi', '#gpFun'], pad=8, maxh=620)
        await R.scene('신규 등록을 눌러 단체와 편, 날짜를 적습니다.', to='new', still=False); await R.click('#gpNew', until='#gpNm', wait=500)
        d = await p.evaluate("(()=>{const f=__tw.day,L=__tw.DB().pats,o=L.find(x=>x.fr==='ICN'&&x.to==='NRT'),b=L.find(x=>x.fr==='NRT'&&x.to==='ICN');for(let i=45;i<80;i++)if(__tw.fnOp(o.fn,o.fr,f(i))&&__tw.fnOp(b.fn,b.fr,f(i+3)))return {o:o.fn+'|'+o.fr,b:b.fn+'|'+b.fr,f:f(i),r:f(i+3),dq:f(3),dp:f(12),dn:f(i-14),dt:f(i-7)}})()")
        await R.type('#gpNm', 'OO전자 우수 대리점 포상', step=3); await p.fill('#gpAg', '누리여행'); await p.fill('#gpPic', '단체팀'); await p.select_option('#gpFSt', 'quo'); await p.select_option('#gpFn', d['o']); await p.fill('#gpF', d['f']); await p.wait_for_timeout(200); await p.select_option('#gpRFn', d['b']); await p.fill('#gpR', d['r']); await p.fill('#gpS', '90'); await p.fill('#gpFare', '298000')
        for k in ('dq', 'dp', 'dn', 'dt'): await p.fill('#gp_' + k, d[k])
        await p.keyboard.press('Tab'); await p.wait_for_timeout(400); await R.still(); await R.fig('new', '.gpform', ['.fld:has(#gpNm)', '.fld:has(#gpAg)', '.gpleg:has(#gpF)', '.gpleg:has(#gpR)', '.fld:has(#gpS)', '.fld:has(#gp_dq)'], pad=0, maxh=760)
        await R.scene('인센티브는 목표 인원과 지원금, 무료 좌석 기준을 함께 적습니다.', to='inc', still=False); await R.type('#gpItg', '80'); await p.fill('#gpIrb', '15000'); await p.fill('#gpIfc', '15'); await R.still(); await R.fig('inc', '#gpIncF', ['.fld:has(#gpItg)', '.fld:has(#gpIrb)', '.fld:has(#gpIfc)', '.fld:has(#gpTk)'], pad=10, maxh=260)
        await R.click('#gpFSave', wait=1200)
        await p.evaluate("""()=>{const f=__tw.day,{grpNew,grpSave,grpRt}=__tw.f(),L=__tw.DB().pats,K=(a,b)=>L.find(x=>x.fr===a&&x.to===b),add=(nm,ag,ty,a,b,s,st,off,o)=>{const x=K(a,b),y=K(b,a);if(!x||!y)return;let i=off;while(i<off+20&&!(__tw.fnOp(x.fn,x.fr,f(i))&&__tw.fnOp(y.fn,y.fr,f(i+3))))i++;const g=grpNew(Object.assign({ty,nm,ag,pic:'단체팀',fn:x.fn,fr:x.fr,to:x.to,f:f(i),t:f(i),dow:'1234567',s,st,ok:st==='nam'?1:0,tl:14,rfn:y.fn,rfr:y.fr,rto:y.to,r:f(i+3),fare:265000,memo:''},o));grpSave(g);grpRt(g);grpSave(g);};
          add('OO고 수학여행','별빛투어','G','ICN','FUK',120,'cnf',40,{dp:f(2),dn:f(20)});add('OO대학교 동문회','푸른하늘여행사','G','ICN','BKK',42,'nam',25,{dt:f(9)});add('골프 동호회','바다건너투어','G','ICN','KIX',28,'inq',60,{dq:f(6)});go('home');go('gpl');}"""); await p.wait_for_timeout(700); await p.evaluate('scrollTo(0,0)')
        await R.scene('목록에서 단계를 바로 바꿉니다.', '기한이 사흘 안이면 주황색으로 알려 줍니다.', to='st'); await R.move('#gpTbl [data-gps] >> nth=0'); await R.fig('list', '.card:has(#gpTbl)', ['#gpTbl [data-gps] >> nth=0', '#gpTbl tr:has(td) >> nth=0 >> td >> nth=3', '#gpTbl .stw >> nth=0', '#gpTbl [data-gpled] >> nth=0'], pad=6, maxh=480)
        await R.scene('좌석을 누르면 날짜마다의 좌석을 수정할 수 있습니다.', to='seat', still=False); await R.click('#gpTbl [data-gpled] >> nth=0', until='#lgTbl [data-lgp]', wait=900); await R.fig('led', '.entbl:has(#lgTbl)', ['#lgTbl tr >> nth=1 >> td >> nth=3', '#lgTbl [data-lgp] >> nth=0'], pad=6, maxh=260)
        await R.close(); print('scenes', len(R.sc), 'stills', R.n, 'figs', list(R.figs))
    finally: sv.stop()
asyncio.run(run(sys.argv[1] if len(sys.argv) > 1 else 'ko'))
