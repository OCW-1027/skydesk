# 3.44.8: GPT 46차 — S46-01 저장 세대 검사(다른 탭이 먼저 쓴 계정을 지우지 않음) · S46-02 잠긴 탭 키보드 · 공용 로그인 · S46-04 달력에 없는 날짜
import asyncio,json,os,re,threading,functools,http.server
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P126','8799'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
RAW="""(fn)=>new Promise(ok=>{const r=indexedDB.open('tw-barchart',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('kv','readwrite'),st=tx.objectStore('kv'),a=st.get('db'),g=st.get('svg');
  tx.oncomplete=()=>ok(null);a.onsuccess=()=>{g.onsuccess=()=>{const d=a.result,sv=g.result||0;if(fn==='read'){ok({sv,users:Object.keys((d&&d.adm&&d.adm.users)||{}),memo:Object.keys((d&&d.memo)||{})});return;}
    d.adm.users.UOLD={id:'UOLD',lid:'SD0001',nm:'오창우',dept:'',role:'A',stn:'',rev:1,pin:'x',u:Date.now(),ed:1};d.adm.u=Date.now();st.put(d,'db');st.put(sv+1,'svg');};};};})"""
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
        A=await opn();await A.evaluate("(()=>{DB.memo['m0']={t:'x',u:Date.now()};__tw.saveNow();})()");await A.wait_for_timeout(1500)
        # S46-01: B가 읽은 뒤, 앞 탭의 늦은 저장이 계정을 넣고 세대를 올린 상황 → B 저장이 계정을 지우지 않아야
        B=await opn();await A.wait_for_timeout(500)
        await B.evaluate(RAW,'write')
        await B.evaluate("(()=>{DB.memo['mB']={t:'b',u:Date.now()};__tw.saveNow();})()");await B.wait_for_timeout(2500)
        r=await B.evaluate(RAW,'read');mem=await B.evaluate("({u:!!DB.adm.users.UOLD,m:!!DB.memo.mB})")
        ck('UOLD' in r['users'] and 'mB' in r['memo'],'S46-01 다른 탭이 먼저 저장한 계정(SD0001)을 지우지 않고 이 탭의 새 기록과 합쳐 저장',r)
        ck(mem['u'] and mem['m'],'S46-01 이 탭 화면 자료에도 합쳐진 계정',mem)
        # S46-02: 잠긴 탭 A — 키보드 · 로그아웃 · 공용 로그인 정보
        await A.evaluate("localStorage.setItem('sdAuth',JSON.stringify({i:'X',h:'y'}))")
        st=await A.evaluate("({lock:!!document.getElementById('tabLock'),focus:document.activeElement&&document.activeElement.id,inert:document.getElementById('appbar').closest('[inert]')!=null})")
        ck(st['lock'] and st['focus']=='tabLockGo' and st['inert'],'S46-02 잠기면 초점은 「이 탭에서 계속 쓰기」 · 아래 화면은 inert',st)
        await A.evaluate("(()=>{try{document.getElementById('meOut')&&document.getElementById('meOut').focus();}catch(e){}})()")
        f2=await A.evaluate("document.activeElement&&document.activeElement.id");ck(f2!='meOut','S46-02 잠긴 화면 아래 단추(로그아웃)로는 초점이 가지 않음',f2)
        await A.evaluate("(()=>{try{__tw.lgLogout();}catch(e){}try{__tw.lgSessClear();}catch(e){}})()");await A.wait_for_timeout(300)
        k=await B.evaluate("localStorage.getItem('sdAuth')")
        ck(k is not None and '"i":"X"' in k,'S46-02 잠긴 탭의 키보드 · 로그아웃 호출은 공용 로그인 정보(sdAuth)를 지우지 않음',k)
        # S46-04
        await B.evaluate("go('chart')");await B.wait_for_timeout(300)
        async with ctx.expect_page() as pi: await B.click('#popBtn')
        P=await pi.value;await P.wait_for_function("document.body.classList.contains('popwin')",timeout=120000);await P.wait_for_timeout(1200)
        await B.evaluate("(()=>{document.getElementById('enQ').value='KEEP1';document.getElementById('enStart').value='2026-12-01';})()")
        await P.evaluate("window.opener.postMessage({sdpop:'open',id:'d1',p:'entry',todo:{fn:'TW211',date:'2026-02-30'}},location.origin)");await P.wait_for_timeout(900)
        q=await B.evaluate("({open:!document.getElementById('entry').hidden,fn:document.getElementById('enQ').value,d:document.getElementById('enStart').value})")
        ck(q['open'] and q['fn']!='TW211' and q['d']!='2026-02-30' and q['d']!='','S46-04 달력에 없는 날짜(2026-02-30)면 편명 · 날짜를 변경하지 않고 예약 입력만',q)
        await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot126: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
