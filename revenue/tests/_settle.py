"""화면 시험 공통(v0.20.7, R45-07): 고정 대기(wait_for_timeout) 앞에 같은 브라우저 환경의 모든 탭에서 저장 확정(UI.saveWait)을 먼저 기다림.
저장은 탭 공통 잠금 · IndexedDB 트랜잭션을 거치는 비동기 처리라, 고정 시간만으로는 「저장이 끝난 뒤」가 보장되지 않음.
잠금을 일부러 잡아 두는 시험(ui_x19_test.py)은 쓰지 않음 — 그 시험은 HOLD · WAITQ · RELEASE · SETTLE로 직접 기다림"""
JS="()=>{try{return (window.UI&&UI.saveWait&&UI.pend&&UI.pend()>0)?Promise.race([UI.saveWait(),new Promise(r=>setTimeout(r,8000))]).then(()=>0):0;}catch(e){return 0;}}"
def patch_sync():
    from playwright.sync_api import Page
    o=Page.wait_for_timeout
    def w(self,ms):
        for q in list(self.context.pages):
            try:q.evaluate(JS)
            except Exception:pass
        return o(self,ms)
    Page.wait_for_timeout=w
def patch_async():
    from playwright.async_api import Page
    o=Page.wait_for_timeout
    async def w(self,ms):
        for q in list(self.context.pages):
            try:await q.evaluate(JS)
            except Exception:pass
        return await o(self,ms)
    Page.wait_for_timeout=w
