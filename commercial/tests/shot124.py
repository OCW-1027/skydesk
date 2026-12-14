# 3.44.5: 같은 브라우저에서 본 창(탭) 둘 — 나중에 연 탭만 저장, 앞 탭은 잠금(오래된 탭이 저장해 다른 탭에서 만든 계정이 지워지던 문제)
import asyncio,json,os,re,threading,functools,http.server
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P124','8795'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
async def main():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(Q,directory=DIST));threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html';E=[]
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1440,'height':900})
        await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        async def opn():
            q=await ctx.new_page();q.on('pageerror',lambda e:E.append(str(e)))
            await q.goto(URL,wait_until='domcontentloaded');await q.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000);await q.wait_for_timeout(2500);return q
        A=await opn()
        B=await opn();await A.wait_for_timeout(800)
        la=await A.evaluate("!!document.getElementById('tabLock')");lb=await B.evaluate("!!document.getElementById('tabLock')")
        ck(la and not lb,'나중에 연 탭(B)만 쓰고 앞서 연 탭(A)은 잠금 화면',{'A':la,'B':lb})
        await B.evaluate("(()=>{const A=DB.adm;A.on=1;A.users.UTEST={id:'UTEST',lid:'SD0001',nm:'오창우',dept:'',role:'A',stn:'',rev:1,pin:'x',u:Date.now(),ed:1};__tw.saveSplit();})()");await B.wait_for_timeout(1500)
        await A.evaluate("(()=>{DB.memo['zz']={t:'a',u:Date.now()};__tw.saveSplit();})()");await A.wait_for_timeout(1500)
        st=await B.evaluate("(async()=>{const d=await __tw.Store.get('db');return {sd:!!(d&&d.adm&&d.adm.users&&d.adm.users.UTEST),memo:!!(d&&d.memo&&d.memo.zz)};})()")
        ck(st['sd'] and not st['memo'],'잠긴 탭(A)이 저장해도 B에서 만든 계정(SD0001)은 그대로 · A의 변경은 저장 안 됨',st)
        await A.click('#tabLockGo');await A.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000);await A.wait_for_timeout(2500)
        a2=await A.evaluate("({lock:!!document.getElementById('tabLock'),sd:!!(DB.adm.users&&DB.adm.users.UTEST)})");lb2=await B.evaluate("!!document.getElementById('tabLock')")
        ck(not a2['lock'] and a2['sd'] and lb2,'「이 탭에서 계속 쓰기」 → A가 최신 자료(SD0001 포함)로 다시 열리고 B가 잠김',{'A':a2,'B':lb2})
        P=None
        await A.evaluate("go('chart')");await A.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await A.click('#popBtn')
        P=await pi.value;await P.wait_for_function("document.body.classList.contains('popwin')",timeout=120000);await P.wait_for_timeout(1500)
        l3=await A.evaluate("!!document.getElementById('tabLock')");l4=await P.evaluate("!!document.getElementById('tabLock')")
        ck(not l3 and not l4,'「새 창」(보기 전용)은 본 탭을 잠그지 않음',{'A':l3,'pop':l4})
        await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot124: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
