"""화면 시험 공통(v0.20.7 R45-07 · v0.20.8 R46-06 · v0.20.9)
① 고정 대기(wait_for_timeout) 앞에 같은 브라우저 환경의 모든 탭에서 「남은 저장 없음」(UI.pend()===0)을 직접 확인하며 기다림.
   v0.20.9: 페이지 안의 타이머로 조건을 살피지 않고(wait_for_function) 시험 쪽에서 50ms 간격으로 UI.pend()를 물어봄 — 보이지 않는 탭은 브라우저가 타이머를 늦춰
   조건이 이미 참인데도 30초 안에 한 번도 확인하지 못하는 경우가 있었음(47차 검수 환경: 남은 저장 0 · 잠금 대기 0인데 시간 초과).
   제한 시간(기본 30초, SETTLE_MS) 안에 끝나지 않으면 어느 화면 · 사용자에서 멈췄는지 적어 시험을 실패 처리.
   잠금을 일부러 잡아 두는 시험(ui_x19_test.py)은 쓰지 않음 — 그 시험은 HOLD · WAITQ · RELEASE · SETTLE로 직접 기다림
② url(HERE,ASOF): 시험 주소. 기본은 dist/index.html의 file 주소, RAS_HTTP=1이면 이 시험이 띄운 로컬 HTTP(127.0.0.1)로 제공(file 주소가 막힌 실행 환경용), RAS_URL이 있으면 그 주소"""
import os,time,threading,http.server,socketserver,functools
LIMIT=int(os.environ.get('SETTLE_MS','30000'))
PEND="()=>(window.UI&&UI.pend)?UI.pend():0"
INFO="()=>{try{const A=window.UI&&UI.A;return {hash:location.hash,pend:UI.pend(),user:A&&A.S&&A.S.me,lang:document.documentElement.lang,hidden:document.hidden};}catch(e){return {err:String(e)};}}"
def _msg(q,info):return '저장이 %d초 안에 끝나지 않았습니다 — %s %s'%(LIMIT//1000,q.url.split('?')[0].rsplit('/',1)[-1],info)
def _live(q):
    try:return (not q.is_closed()) and q.url.startswith(('http','file'))
    except Exception:return False
TABS='.dpan[hidden]{display:block!important}'   # v0.22.0: 거래 상세의 모든 탭을 펼쳐 전체 글자를 검사(탭 전환 자체는 ui_x25_test.py)
INIT="addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='%s';document.head.appendChild(s);});"%TABS
# v0.24.2: 화면(ui_x29.js)이 줄바꿈 자리를 정하려고 넣는 보이지 않는 문자(U+00A0 · U+2060)를 빼고 글자를 읽음 — 견주는 내용은 그대로
PLAIN="""(()=>{const f=s=>typeof s==='string'?s.replace(/\\u00a0/g,' ').replace(/\\u2060/g,''):s;for(const [P,k] of [[HTMLElement.prototype,'innerText'],[Node.prototype,'textContent']]){const d=Object.getOwnPropertyDescriptor(P,k);Object.defineProperty(P,k,{configurable:true,enumerable:d.enumerable,get(){return f(d.get.call(this));},set(v){d.set.call(this,v);}});}})()"""
def plain(s):return s.replace('\u00a0',' ').replace('\u2060','') if isinstance(s,str) else [plain(x) for x in s] if isinstance(s,list) else s
def _plain_sync():
    from playwright.sync_api import Page,Locator,ElementHandle
    g=Page.goto
    def gt(self,*a,**k):
        if not getattr(self,'_pl',0):self._pl=1;self.add_init_script(PLAIN)
        return g(self,*a,**k)
    Page.goto=gt
    for C in (Page,Locator,ElementHandle):
        for n in ('inner_text','text_content','all_inner_texts','all_text_contents'):
            if hasattr(C,n):
                def mk(o):return lambda self,*a,**k:plain(o(self,*a,**k))
                setattr(C,n,mk(getattr(C,n)))
def _plain_async():
    from playwright.async_api import Page,Locator,ElementHandle
    g=Page.goto
    async def gt(self,*a,**k):
        if not getattr(self,'_pl',0):self._pl=1;await self.add_init_script(PLAIN)
        return await g(self,*a,**k)
    Page.goto=gt
    for C in (Page,Locator,ElementHandle):
        for n in ('inner_text','text_content','all_inner_texts','all_text_contents'):
            if hasattr(C,n):
                def mk(o):
                    async def r(self,*a,**k):return plain(await o(self,*a,**k))
                    return r
                setattr(C,n,mk(getattr(C,n)))
_plain_sync();_plain_async()
def patch_sync(tabs=True):
    from playwright.sync_api import Page
    if tabs:
        g=Page.goto
        def gt(self,*a,**k):
            if not getattr(self,'_dt',0):self._dt=1;self.add_init_script(INIT)
            return g(self,*a,**k)
        Page.goto=gt
    o=Page.wait_for_timeout
    def w(self,ms):
        for q in list(self.context.pages):
            if not _live(q):continue
            t0=time.time()
            while True:
                try:n=q.evaluate(PEND)
                except Exception:break   # 이동 중 · 닫힌 탭
                if not n:break
                if (time.time()-t0)*1000>LIMIT:
                    try:info=q.evaluate(INFO)
                    except Exception:info='(상태를 읽지 못함)'
                    raise AssertionError(_msg(q,info))
                o(self,50)
        return o(self,ms)
    Page.wait_for_timeout=w
def patch_async(tabs=True):
    from playwright.async_api import Page
    if tabs:
        g=Page.goto
        async def gt(self,*a,**k):
            if not getattr(self,'_dt',0):self._dt=1;await self.add_init_script(INIT)
            return await g(self,*a,**k)
        Page.goto=gt
    o=Page.wait_for_timeout
    async def w(self,ms):
        for q in list(self.context.pages):
            if not _live(q):continue
            t0=time.time()
            while True:
                try:n=await q.evaluate(PEND)
                except Exception:break
                if not n:break
                if (time.time()-t0)*1000>LIMIT:
                    try:info=await q.evaluate(INFO)
                    except Exception:info='(상태를 읽지 못함)'
                    raise AssertionError(_msg(q,info))
                await o(self,50)
        return await o(self,ms)
    Page.wait_for_timeout=w
_SRV=None
def url(here,asof):
    global _SRV
    u=os.environ.get('RAS_URL')
    if u:return u
    dist=os.path.abspath(os.path.join(here,'..','dist'))
    if os.environ.get('RAS_HTTP')=='1':
        if _SRV is None:
            class Q(http.server.SimpleHTTPRequestHandler):
                def log_message(self,*a):pass
            _SRV=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=dist));_SRV.daemon_threads=True
            threading.Thread(target=_SRV.serve_forever,daemon=True).start()
        return 'http://127.0.0.1:%d/index.html?asof=%s'%(_SRV.server_address[1],asof)
    return 'file://'+os.path.join(dist,'index.html')+'?asof='+asof
