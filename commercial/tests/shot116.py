# 3.43.1: 휴대폰 — 그래프 풍선이 스크롤 · 다른 곳 누르기로 닫힘(공급 동향 일별 그래프 · 시장 분석 공통 .tipbox)
import asyncio,re,os
import os
if os.getenv('SD_EXTERNAL') != '1':
    print('SKIP: 외부 자료 필요 — 건너뜀')
    raise SystemExit(0)
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
SPW="(()=>{const S=__tw.f().MSUP();return !!S.idx&&!S.busy&&!S.loadingW&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
BAD=[];OK=[]
def ck(c,m):
    print(('ok   ' if c else 'FAIL ')+m);(OK if c else BAD).append(m)
VIS="(()=>{const t=document.getElementById('mkTipB');return !!t&&!t.hidden;})()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true')
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
        await pg.evaluate("go('sup')");await pg.wait_for_function(SPW,timeout=300000);await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('#spDay').scrollIntoView({block:'center'})");await pg.wait_for_timeout(400)
        hits=await pg.query_selector_all('#spDay .hit');ck(len(hits)>0,f'일별 그래프 막대 {len(hits)}개')
        h=hits[len(hits)//2];await h.tap();await pg.wait_for_timeout(300)
        ck(await pg.evaluate(VIS),'막대를 누르면 풍선 표시')
        await pg.evaluate("window.scrollBy(0,300)");await pg.wait_for_timeout(300)
        ck(not await pg.evaluate(VIS),'화면을 내리면 풍선 닫힘')
        await pg.evaluate("document.querySelector('#spDay').scrollIntoView({block:'center'})");await pg.wait_for_timeout(300)
        await h.tap();await pg.wait_for_timeout(300);ck(await pg.evaluate(VIS),'다시 누르면 다시 표시')
        await pg.touchscreen.tap(20,800);await pg.wait_for_timeout(300)
        ck(not await pg.evaluate(VIS),'그래프 밖을 누르면 닫힘')
        hits=await pg.query_selector_all('#spDay .hit');await hits[1].tap();await pg.wait_for_timeout(300)
        await hits[-1].tap();await pg.wait_for_timeout(300)
        ck(await pg.evaluate(VIS),'다른 막대를 누르면 그 막대 풍선으로 변경됨')
        sc=await pg.evaluate("document.scrollingElement.scrollTop");await pg.mouse.wheel(0,200);await pg.wait_for_timeout(400)
        ck(not await pg.evaluate(VIS),'휠 · 스와이프 스크롤에도 닫힘')
        try: await pg.screenshot(path=os.path.join(HERE,'shot116_390.png'),timeout=15000)
        except Exception as e: print('캡처 생략',e)
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    print(f'\n== shot116: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
