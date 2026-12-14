# 3.44.18: GPT 56차 조치 — S56-01 입력 시각이 같은(같은 밀리초) 서로 다른 편집 · S56-02 이름 없는 보기가 든 백업
import asyncio,json,os,re,tempfile
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8800
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
IDBDB="""async()=>await new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null);};q.onerror=()=>r(null);})"""
SAVE="async()=>{await __tw.saveNow();return 1;}"
HOLD="""(()=>{const S=__tw.Store,o=S.snap.bind(S);window.__hold=0;S.snap=async(...a)=>{const r=await o(...a);if(window.__arm){window.__arm=0;window.__hold=1;await new Promise(z=>window.__rel=z);}return r;};window.__arm=1;})()"""
READ="""async([raw,k,sn,tk])=>{await rvUse(new Uint8Array(raw));await rvPass();const r=DB.sales[k][sn],t=DB.tgt[tk]||{};return {b:r.b,fr:r.fr,by:r.by||'',trev:t.rev,tl:t.lf};}"""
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
        sn='2026-12-12';rk='ICN-NRT';ym='2026-12'
        for case in ('봄','동시'):
            k=f"TZ56{'01' if case=='봄' else '02'}|2026-12-24|ICN";tk=rk+'|'+ym
            ctx=await newctx()
            A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
            await A.evaluate("""async([k,sn,rk,ym])=>{await rvSetup('pw-56');await __tw.Store.set('rvk',null);DB.ui.me='작성자A';setBooked({id:k},{b:20,fr:100000},sn);setTgt(rk,ym,{rev:100000,lf:70});await rvPass();await __tw.saveNow();return 1;}""",[k,sn,rk,ym])
            raw=await A.evaluate("Array.from(RVRAW)")
            B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
            C=await ctx.new_page();C.on('pageerror',lambda e:E.append('C:'+str(e)));await C.goto(URL+'?pop=dash',wait_until='domcontentloaded');await ready(C,True)
            await A.wait_for_timeout(1500)
            if case=='봄':
                # B(열쇠 없음) 200,000 · 25명 저장 → A가 그것을 받아 본 뒤, 시계를 B 입력 시각에 맞춰(같은 밀리초) 300,000 · 26명 입력
                await B.evaluate("""([k,sn,rk,ym])=>{DB.ui.me='작성자B';setBooked({id:k},{b:25,fr:200000},sn);setTgt(rk,ym,{rev:200000,lf:75});__tw.f().dirty();}""",[k,sn,rk,ym]);await B.evaluate(SAVE)
                await A.wait_for_timeout(3500);await C.wait_for_timeout(500)
                await C.evaluate(HOLD)
                ua=await A.evaluate("""([k,sn,rk,ym])=>{const uB=DB.sales[k][sn].u,o=Date.now;Date.now=()=>uB;try{DB.ui.me='작성자A';setBooked({id:k},{b:26,fr:300000},sn);setTgt(rk,ym,{rev:300000,lf:76});}finally{Date.now=o;}__tw.f().dirty();return [uB,DB.sales[k][sn].u];}""",[k,sn,rk,ym])
                ck(ua[1]>ua[0],'S56-01 (보고 고침) 시계가 같아도 A의 입력 시각은 B 기록보다 큼',ua)
                await A.evaluate(SAVE)
                await C.wait_for_function("window.__hold===1",timeout=20000)
                await C.evaluate("async(raw)=>{await rvUse(new Uint8Array(raw));return 1;}",raw);await C.evaluate(SAVE);await C.evaluate("window.__rel()");await A.wait_for_timeout(3000)
                A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
                v=await A3.evaluate(READ,[raw,k,sn,tk])
                ck(v['fr']==300000 and v['b']==26 and v['trev']==300000 and v['tl']==76 and v['by']=='작성자A','S56-01 (보고 고침) 편집 없는 C의 늦은 다시 잠금 뒤에도 A의 300,000 · 26명 · 목표 76 · 작성자 A',v)
            else:
                # 서로 보지 못한 채 같은 밀리초에 입력(진짜 동시) → 어느 쪽이든 모든 창 · 저장본이 같은 값으로 정착
                ub=await B.evaluate("""([k,sn,rk,ym])=>{DB.ui.me='작성자B';setBooked({id:k},{b:25,fr:200000},sn);setTgt(rk,ym,{rev:200000,lf:75});return DB.sales[k][sn].u;}""",[k,sn,rk,ym])
                await A.evaluate(HOLD)
                await A.evaluate("""([k,sn,rk,ym,u])=>{const o=Date.now;Date.now=()=>u;try{DB.ui.me='작성자A';setBooked({id:k},{b:26,fr:300000},sn);setTgt(rk,ym,{rev:300000,lf:76});}finally{Date.now=o;}return 1;}""",[k,sn,rk,ym,ub])
                same=await A.evaluate("([k,sn,u])=>DB.sales[k][sn].u===u",[k,sn,ub])
                await B.evaluate("()=>__tw.f().dirty()");await B.evaluate(SAVE)
                await A.wait_for_function("window.__hold===1",timeout=20000)
                await A.evaluate("()=>__tw.f().dirty()");await A.evaluate(SAVE);await A.evaluate("window.__rel()")
                await C.evaluate("async(raw)=>{await rvUse(new Uint8Array(raw));return 1;}",raw);await C.evaluate("()=>__tw.f().dirty()");await C.evaluate(SAVE)
                await A.wait_for_timeout(5000)
                A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
                v=await A3.evaluate(READ,[raw,k,sn,tk])
                ma=await A.evaluate("""async([k,sn,rk,ym])=>{await rvPass();const r=DB.sales[k][sn];return {fr:r.fr,b:r.b};}""",[k,sn,rk,ym])
                mc=await C.evaluate("""async([k,sn,rk,ym])=>{await rvPass();const r=DB.sales[k][sn];return {fr:r.fr,b:r.b};}""",[k,sn,rk,ym])
                ok=v['fr'] in (200000,300000) and {'fr':v['fr'],'b':v['b']}==ma==mc and (v['b']==25)==(v['fr']==200000)
                ck(same and ok,'S56-01 (진짜 동시, 같은 밀리초) 한쪽 편집 그대로 · 저장본 · A · C가 같은 값으로 정착(값과 인원이 섞이지 않음)',{'sameU':same,'stored':v,'A':ma,'C':mc})
            await ctx.close()
        # ── S56-02 이름 없는 보기가 든 백업을 실제 「백업 불러오기」로 → 기존 보기 삭제 + 다른 창 새 보기(두 순서)
        for order in ('A먼저','B먼저'):
            ctx=await newctx()
            A=await ctx.new_page();A.on('pageerror',lambda e:E.append('vA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
            js=await A.evaluate("JSON.stringify(Object.assign({},DB,{sales:{},views:[{days:3},{name:'ZV-있음',days:7}]}))")
            fp=os.path.join(tempfile.mkdtemp(),'backup.json');open(fp,'w').write(js)
            await A.evaluate("go('cfg')");await A.set_input_files('#imFile',fp);await A.evaluate("document.getElementById('imBtn').click()");await A.wait_for_timeout(1500)
            await A.evaluate(SAVE);await A.evaluate("go('chart')")
            names=await A.evaluate("DB.views.map(v=>v.name)")
            ck(all(isinstance(n,str) and n for n in names) and 'ZV-있음' in names,f'S56-02 ({order}) 불러온 이름 없는 보기에 이름이 붙음',names)
            B=await ctx.new_page();B.on('pageerror',lambda e:E.append('vB:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
            await A.evaluate("()=>{DB.views=DB.views.filter(v=>v.name!=='ZV-있음');}");await B.evaluate("()=>{DB.views.push({name:'ZV-새',days:5});}")
            if order=='A먼저':await A.evaluate(SAVE);await B.evaluate(SAVE)
            else:await B.evaluate(SAVE);await A.evaluate(SAVE)
            await A.wait_for_timeout(2500)
            vw=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return d.views.map(v=>v.name);}")
            mb=await B.evaluate("DB.views.map(v=>v.name)")
            ck('ZV-있음' not in vw and 'ZV-새' in vw and len(vw)==2 and sorted(mb)==sorted(vw),f'S56-02 ({order}) 기존 보기는 지워지고 새 보기는 남음 · 이름 없던 보기도 그대로',{'stored':vw,'B':mb})
            await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot135: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
