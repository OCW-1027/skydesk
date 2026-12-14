# 3.44.17: GPT 55차 조치 — S55-01 오래된 대기본을 늦게 다시 잠가도 더 새 입력을 덮지 않음(다시 잠금 순번 xv) · S55-02 마지막 보기 삭제와 다른 창 보기 추가
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8799
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
IDBDB="""async()=>await new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null);};q.onerror=()=>r(null);})"""
SAVE="async()=>{await __tw.saveNow();return 1;}"
async def main():
    import http.server,threading,functools
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    H=functools.partial(Q,directory=os.path.abspath(os.path.join(HERE,'..','dist')))
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html'
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        async def ready(pg,pop=False):
            await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB"+("&&document.body.classList.contains('popwin')" if pop else ''),timeout=90000);await pg.wait_for_timeout(2000)
        async def newctx():
            c=await b.new_context(viewport={'width':1440,'height':900});await c.add_init_script('window.__SD_NOLOGIN__=true');await c.route(re.compile(r'https://.*'),lambda r:r.abort());return c
        # ── S55-01
        ctx=await newctx()
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        k="TZ5501|2026-12-23|ICN";sn='2026-12-12'
        await A.evaluate("""async([k,sn])=>{await rvSetup('pw-55');await __tw.Store.set('rvk',null);setBooked({id:k},{b:20,fr:100000},sn);await rvPass();await __tw.saveNow();return 1;}""",[k,sn])
        raw=await A.evaluate("Array.from(RVRAW)")
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        C=await ctx.new_page();C.on('pageerror',lambda e:E.append('C:'+str(e)));await C.goto(URL+'?pop=dash',wait_until='domcontentloaded');await ready(C,True)
        ck(await B.evaluate("!RVK") and await C.evaluate("!RVK"),'준비: B · C 모두 아직 열쇠 없음')
        await B.evaluate("""([k,sn])=>{setBooked({id:k},{b:25,fr:200000},sn);__tw.f().dirty();}""",[k,sn]);await B.evaluate(SAVE)
        await C.wait_for_timeout(3500)
        c1=await C.evaluate("""([k,sn])=>{const r=DB.sales[k][sn];return {b:r.b,fr:r.fr,xp:r.xp||null};}""",[k,sn])
        ck(c1['b']==25 and c1['fr']==200000 and c1['xp'],'준비: C가 B의 대기본(200,000 · 25명 · 열쇠 기다림)을 받음',c1)
        # C의 다음 읽기를 붙잡아 A 저장이 C에 반영되기 전에 C가 저장하게 함
        await C.evaluate("""(()=>{const S=__tw.Store,o=S.snap.bind(S);window.__hold=0;S.snap=async(...a)=>{const r=await o(...a);if(window.__arm){window.__arm=0;window.__hold=1;await new Promise(z=>window.__rel=z);}return r;};window.__arm=1;})()""")
        await A.wait_for_timeout(1500)
        await A.evaluate("""([k,sn])=>{setBooked({id:k},{b:26,fr:300000},sn);__tw.f().dirty();}""",[k,sn]);await A.evaluate(SAVE)
        await C.wait_for_function("window.__hold===1",timeout=20000)
        await C.evaluate("async(raw)=>{await rvUse(new Uint8Array(raw));return !!RVK;}",raw)   # A 저장 뒤에 C가 열쇠를 얻고(편집 없이) 저장 → 저장 때 대기본을 다시 잠금
        await C.evaluate(SAVE);await C.evaluate("window.__rel()");await A.wait_for_timeout(3000)
        a1=await A.evaluate("""async([k,sn])=>{await rvPass();const r=DB.sales[k][sn];return {b:r.b,fr:r.fr};}""",[k,sn])
        A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
        a3=await A3.evaluate("""async([raw,k,sn])=>{await rvUse(new Uint8Array(raw));await rvPass();const r=DB.sales[k][sn];return {b:r.b,fr:r.fr};}""",[raw,k,sn])
        ck(a3['b']==26 and a3['fr']==300000,'S55-01 C가 오래된 대기본을 늦게 다시 잠가 저장해도 저장본은 A의 새 입력 300,000 · 26명',a3)
        ck(a1['b']==26 and a1['fr']==300000,'S55-01 원래 창 화면 자료도 300,000 · 26명',a1)
        c2=await C.evaluate("""async([k,sn])=>{await new Promise(r=>setTimeout(r,2500));const r=DB.sales[k][sn];return {b:r.b,fr:r.fr};}""",[k,sn])
        ck(c2['b']==26 and c2['fr']==300000,'S55-01 C 화면 자료도 A의 새 입력으로',c2)
        await ctx.close()
        # ── S55-02 마지막 보기를 지우는 동안 다른 창이 다른 이름의 보기를 추가 — 두 저장 순서 모두
        for order in ('A먼저','B먼저'):
            ctx=await newctx()
            A=await ctx.new_page();A.on('pageerror',lambda e:E.append('vA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
            await A.evaluate("async()=>{DB.views=[{name:'ZV-하나',days:7,dim:0}];await __tw.saveNow();return 1;}")
            B=await ctx.new_page();B.on('pageerror',lambda e:E.append('vB:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
            await A.evaluate("()=>{DB.views=DB.views.filter(v=>v.name!=='ZV-하나');}");await B.evaluate("()=>{DB.views.push({name:'ZV-새',days:3,dim:1});}")
            if order=='A먼저':await A.evaluate(SAVE);await B.evaluate(SAVE)
            else:await B.evaluate(SAVE);await A.evaluate(SAVE)
            await A.wait_for_timeout(2500)
            vw=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return (d.views||[]).map(v=>v.name).sort();}")
            mv=await A.evaluate("DB.views.map(v=>v.name).sort()");mb=await B.evaluate("DB.views.map(v=>v.name).sort()")
            ck(vw==['ZV-새'] and mv==['ZV-새'] and mb==['ZV-새'],f'S55-02 ({order}) 마지막 보기 삭제 + 다른 창 새 보기 → 새 보기 한 건만(저장본 · 두 창)',{'stored':vw,'A':mv,'B':mb})
            await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot134: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
