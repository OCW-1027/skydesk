# 휴대폰 터치 스크롤 점검(빌드 3.20.1): 화면 · 대시보드 탭 · 창마다 밀어서 움직이는지
import asyncio,sys,json
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else "file:///home/claude/barchart2/dist/index.html"
DEV=sys.argv[2] if len(sys.argv)>2 else 'Galaxy S9+'
PROBE='''()=>{
 const vis=e=>e&&!e.hidden&&getComputedStyle(e).display!=='none';
 const ovs=[...document.querySelectorAll('.help,.gdlg')].filter(vis);
 const bad=[];
 for(const e of document.querySelectorAll('body *')){if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')continue;const s=getComputedStyle(e);
   if(s.position==='fixed'&&vis(e)&&e.scrollHeight>e.clientHeight+8&&!/(auto|scroll)/.test(s.overflowY)){
     // 내부에 스크롤 가능한 자식이 있으면 그 자식이 다 보이는지
     bad.push((e.id||e.className).slice(0,25)+' '+e.clientHeight+'/'+e.scrollHeight)}
 }
 // 가장 작은 스크롤 영역(보이는 것)
 const small=[];for(const e of document.querySelectorAll('body *')){const s=getComputedStyle(e);if(/(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+20&&e.clientHeight>0&&e.clientHeight<150&&e.offsetParent){const r=e.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight&&r.width>200)small.push((e.id||e.className).slice(0,25)+' h'+e.clientHeight+'/'+e.scrollHeight)}}
 return {ov:ovs.map(e=>e.id).join(','),bad,small}}'''
SC='''()=>{let t=scrollY;for(const e of document.querySelectorAll('*'))t+=e.scrollTop||0;return t}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--touch-events=enabled'])
        c=await b.new_context(**p.devices[DEV])
        pg=await c.new_page()
        errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='load'); await pg.wait_for_timeout(3000)
        cdp=await c.new_cdp_session(pg)
        W,H=await pg.evaluate('[innerWidth,innerHeight]')
        async def swipe(x,y0,y1,n=12):
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
            for i in range(1,n+1):
                await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y0+(y1-y0)*i/n}]}); await asyncio.sleep(0.016)
            await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(600)
        async def test(name,js):
            try: await pg.evaluate(js)
            except Exception as e: print(name,'JSERR',str(e)[:80]); return
            await pg.wait_for_timeout(1200)
            pr=await pg.evaluate(PROBE)
            s0=await pg.evaluate(SC)
            # 화면 여러 곳에서 위로 밀기
            moved=[]
            for fy in (0.85,0.6,0.4):
                a=await pg.evaluate(SC); await swipe(W*0.5,H*fy,H*fy-250); bb=await pg.evaluate(SC); moved.append(round(bb-a))
            flag='  <<<' if (pr['bad'] or (max(moved)<=0 and pr['ov'])) else ''
            print(f"{name:14} ov={pr['ov']:8} moved={moved} bad={pr['bad']} small={pr['small'][:3]}{flag}")
        close="document.querySelectorAll('.help:not([hidden]),.gdlg:not([hidden])').forEach(e=>{e.hidden=true});document.body.classList.remove('modal');scrollTo(0,0)"
        for k in ['todo','chart','sched','fleet','stn','cfg','net','slot','mkt','sup','gpl','fare','live']:
            await test('pg:'+k,f"{close};go('{k}')")
        for t in ['main','pace','fc','ns','agy','prof','rpt','tgt']:
            await test('dash:'+t,f"{close};go('dash');setTimeout(()=>document.querySelector('#dsTab [data-v=\"{t}\"]').click(),300)")
        await test('entry',f"{close};go('entry')")
        await test('team',f"{close};document.getElementById('teamBtn').click()")
        await test('help',f"{close};document.getElementById('helpBtn').click()")
        await test('gpDlg',f"{close};go('gpl');setTimeout(()=>document.getElementById('gpNew').click(),500)")
        await test('rrDlg',f"{close};go('mkt');setTimeout(()=>{{const b=document.getElementById('mkRrPick')||document.getElementById('mkRrBtn');b&&b.click()}},1500)")
        await test('vid',f"{close};document.getElementById('helpBtn').click();setTimeout(()=>{{const b=document.querySelector('.hvid:not(.off)');b&&b.click()}},500)")
        print('W,H',W,H,'errs',errs[:5])
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
