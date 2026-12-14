# 3.44.0: 화면 분리(새 창) — 「새 창」 단추 · 보기 전용 창(저장 · 팀 공유 안 함) · 원래 창 저장 → 새 창 반영 · 입력 화면 제외 · 휴대폰 숨김
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8789
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
IDB="""(k)=>new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result&&t.result.memo?Object.keys(t.result.memo).includes(k):false);t.onerror=()=>r(null);};q.onerror=()=>r(null);})"""
async def main():
    import http.server,threading,functools
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    H=functools.partial(Q,directory=os.path.abspath(os.path.join(HERE,'..','dist')))
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html'
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        ctx=await b.new_context(viewport={'width':1440,'height':900})
        await ctx.add_init_script('window.__SD_NOLOGIN__=true')
        await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append('main:'+str(e)))
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(2500)
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(500)
        v=await pg.evaluate("(()=>{const b=document.getElementById('popBtn');return {hid:b.hidden,dis:b.disabled,vis:getComputedStyle(b).display}})()")
        ck(not v['hid'] and not v['dis'] and v['vis']!='none','원래 창 PC 폭: 「새 창」 단추 보임 · 바차트에서 누를 수 있음',v)
        async with ctx.expect_page() as pi: await pg.click('#popBtn')
        pp=await pi.value;pp.on('pageerror',lambda e:E.append('pop:'+str(e)))
        await pp.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&document.body.classList.contains('popwin')",timeout=90000);await pp.wait_for_timeout(1500)
        w=await pp.evaluate("""(()=>({url:location.search,title:document.title,tabs:getComputedStyle(document.getElementById('tabs')).display,bar:!!document.querySelector('.popbar'),chart:!document.getElementById('pgChart').hidden,btn:getComputedStyle(document.getElementById('popBtn')).display}))()""")
        print(w)
        ck(w['url']=='?pop=chart' and w['tabs']=='none' and w['bar'] and w['chart'] and w['btn']=='none' and '바차트' in w['title'],'새 창: 바차트만 · 메뉴 숨김 · 새 창 안내 줄 · 창 제목',w)
        # 원래 창 저장 → 새 창 반영
        await pg.evaluate("DB.memo['POPTEST1']={t:'from main',u:Date.now()};__tw.f().dbBump();__tw.f().saveNow()")
        await pp.wait_for_timeout(3000)
        r1=await pp.evaluate("!!DB.memo['POPTEST1']")
        ck(r1,'원래 창에서 저장 → 새 창이 다시 읽어 반영(1.5초 안팎)')
        at=await pp.evaluate("document.getElementById('popAt').textContent")
        ck('반영' in at,'새 창에 마지막 반영 시각 표시 '+at)
        # 3.44.13: 새 창도 저장
        await pp.evaluate("DB.memo['POPTEST2']={t:'from pop',u:Date.now()};__tw.f().dbBump();__tw.f().saveNow()")
        await pp.wait_for_timeout(1200)
        s2=await pg.evaluate(IDB,'POPTEST2');s1=await pg.evaluate(IDB,'POPTEST1')
        ck(s1 is True and s2 is True,'3.44.13: 새 창의 변경도 저장 · 원래 창 저장분도 그대로',{'s1':s1,'s2':s2})
        st=await pp.evaluate("document.getElementById('saveState').textContent")
        # 같은 화면 다시 누르면 같은 창
        n0=len(ctx.pages);await pg.click('#popBtn');await pg.wait_for_timeout(1200);n1=len(ctx.pages)
        ck(n1==n0,'같은 화면을 다시 누르면 새로 열지 않고 같은 창으로',{'n0':n0,'n1':n1})
        # 다른 화면(공급 동향) 새 창
        await pg.evaluate("go('sup')");await pg.wait_for_timeout(500)
        async with ctx.expect_page() as pi2: await pg.click('#popBtn')
        p2=await pi2.value;await p2.wait_for_function("document.body.classList.contains('popwin')",timeout=90000);await p2.wait_for_timeout(1000)
        ck(await p2.evaluate("!document.getElementById('pSup').hidden&&location.search==='?pop=sup'"),'두 번째 창: 공급 동향(창 2개 동시)')
        # 입력 화면은 분리 안 함
        await pg.evaluate("go('entry')");await pg.wait_for_timeout(400)
        d=await pg.evaluate("document.getElementById('popBtn').disabled")
        ck(not d,'3.44.13: 예약 입력 화면도 「새 창」 단추 켜짐')
        await pg.evaluate("closeEntry&&closeEntry()") if False else None
        # ?pop=entry 로 직접 열어도 입력 화면이 아닌 화면으로
        p3=await ctx.new_page();await p3.goto(URL+'?pop=entry',wait_until='domcontentloaded');await p3.wait_for_function("document.body.classList.contains('popwin')",timeout=90000);await p3.wait_for_timeout(800)
        ck(not await p3.evaluate("document.getElementById('entry').hidden"),'3.44.13: ?pop=entry → 새 창에 예약 입력')
        await p3.close()
        # 휴대폰 폭
        m=await b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);await m.add_init_script('window.__SD_NOLOGIN__=true')
        await m.goto(URL,wait_until='domcontentloaded');await m.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await m.wait_for_timeout(1500)
        ck(await m.evaluate("getComputedStyle(document.getElementById('popBtn')).display")=='none','휴대폰 폭: 「새 창」 단추 숨김')
        try:
            await pp.screenshot(path=os.path.join(HERE,'shot119_pop.png'),timeout=15000);await pg.evaluate("go('chart')");await pg.wait_for_timeout(400);await pg.screenshot(path=os.path.join(HERE,'shot119_main.png'),timeout=15000)
        except Exception as e: print('캡처 생략',e)
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot119: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
