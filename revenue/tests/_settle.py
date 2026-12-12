"""화면 시험 공통(v0.20.7 R45-07 · v0.20.8 R46-06)
① 고정 대기(wait_for_timeout) 앞에 같은 브라우저 환경의 모든 탭에서 「남은 저장 없음」(UI.pend()===0)을 조건으로 직접 기다림(100ms 간격으로 확인).
   제한 시간(기본 30초, SETTLE_MS) 안에 끝나지 않으면 어느 화면 · 사용자에서 멈췄는지 적어 시험을 실패 처리(이전: 페이지 안에서 UI.saveWait()를 기다림 — 끝나지 않으면 원인을 알 수 없었음).
   잠금을 일부러 잡아 두는 시험(ui_x19_test.py)은 쓰지 않음 — 그 시험은 HOLD · WAITQ · RELEASE · SETTLE로 직접 기다림
② url(HERE,ASOF): 시험 주소. 기본은 dist/index.html의 file 주소, RAS_HTTP=1이면 이 시험이 띄운 로컬 HTTP(127.0.0.1)로 제공(file 주소가 막힌 실행 환경용), RAS_URL이 있으면 그 주소"""
import os,threading,http.server,socketserver,functools
LIMIT=int(os.environ.get('SETTLE_MS','30000'))
WAIT="()=>!window.UI||!UI.pend||UI.pend()===0"
INFO="()=>{try{const A=window.UI&&UI.A;return {hash:location.hash,pend:UI.pend(),user:A&&A.S&&A.S.me,lang:document.documentElement.lang};}catch(e){return {err:String(e)};}}"
def _msg(q,info):return '저장이 %d초 안에 끝나지 않았습니다 — %s %s'%(LIMIT//1000,q.url.split('?')[0].rsplit('/',1)[-1],info)
def _live(q):
    try:return (not q.is_closed()) and q.url.startswith(('http','file'))
    except Exception:return False
def patch_sync():
    from playwright.sync_api import Page,TimeoutError as TO
    o=Page.wait_for_timeout
    def w(self,ms):
        for q in list(self.context.pages):
            if not _live(q):continue
            try:q.wait_for_function(WAIT,timeout=LIMIT,polling=100)
            except TO:
                try:info=q.evaluate(INFO)
                except Exception:info='(상태를 읽지 못함)'
                raise AssertionError(_msg(q,info))
            except Exception:pass   # 이동 중 · 닫힌 탭
        return o(self,ms)
    Page.wait_for_timeout=w
def patch_async():
    from playwright.async_api import Page,TimeoutError as TO
    o=Page.wait_for_timeout
    async def w(self,ms):
        for q in list(self.context.pages):
            if not _live(q):continue
            try:await q.wait_for_function(WAIT,timeout=LIMIT,polling=100)
            except TO:
                try:info=await q.evaluate(INFO)
                except Exception:info='(상태를 읽지 못함)'
                raise AssertionError(_msg(q,info))
            except Exception:pass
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
