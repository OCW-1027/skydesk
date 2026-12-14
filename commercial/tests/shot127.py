# 3.44.9: GPT 47차 — S47-01 한 거래 스냅샷 · S47-02 잠긴 탭 대체 저장(localStorage) · S47-03 충돌 병합에 시장 분석 설정
import asyncio,json,os,re,threading,functools,http.server
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P127','8800'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
RAWW="""()=>new Promise(ok=>{const r=indexedDB.open('tw-barchart',1);r.onsuccess=()=>{const db=r.result,tx=db.transaction('kv','readwrite'),st=tx.objectStore('kv'),a=st.get('db'),g=st.get('svg');
  tx.oncomplete=()=>ok(true);a.onsuccess=()=>{g.onsuccess=()=>{const d=a.result,sv=g.result||0;d.mkCfg=d.mkCfg||{al:{},rt:{}};d.mkCfg.al=d.mkCfg.al||{};d.mkCfg.al.KAL={s:340,u:200,by:'A'};
    d.mkCfg.rt=d.mkCfg.rt||{};d.mkCfg.rt['ICN-NRT|KAL']={del:1,u:300,by:'A'};d.memo.mA={t:'a',u:Date.now()};st.put(d,'db');st.put(sv+1,'svg');};};};})"""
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
        B=await opn();await B.evaluate("__tw.saveNow()");await B.wait_for_timeout(800)
        # S47-01: 스냅샷 읽기와 같은 순간에 쓰기 거래 — 결과 본문과 세대가 같은 시점
        r=await B.evaluate("""(async()=>{const S=__tw.Store;const before=await S.snap();const p=S.snap();
          const w=new Promise(ok=>{const tx=S.db.transaction('kv','readwrite'),st=tx.objectStore('kv');const d=Object.assign({},before.db,{zmark:1});st.put(d,'db');st.put((before.svg||0)+1,'svg');tx.oncomplete=()=>ok();});
          const s=await p;await w;const after=await S.snap();return {b:before.svg,s:s.svg,m:!!(s.db&&s.db.zmark),a:after.svg,am:!!(after.db&&after.db.zmark),sm:typeof s.sm==='object'};})()""")
        cons=(r['s']==r['b'] and not r['m']) or (r['s']==r['b']+1 and r['m'])
        ck(cons and r['a']==r['b']+1 and r['am'] and r['sm'],'S47-01 db · svg · sm: 를 한 읽기 거래로 — 본문과 세대가 언제나 짝이 맞음',r)
        await B.evaluate("__tw.saveNow()");await B.wait_for_timeout(800)
        # S47-03: B는 KAL 321석(u=100) 사본, 저장소에는 340석(u=200) · 노선 삭제 표시 · 메모가 먼저 저장됨 → 저장하면 셋 다 합쳐짐
        await B.evaluate("(()=>{const C=DB.mkCfg||(DB.mkCfg={al:{},rt:{}});C.al=C.al||{};C.al.KAL={s:321,u:100,by:'B'};C.rt=C.rt||{};C.rt['ICN-NRT|KAL']={s:180,u:100,by:'B'};})()")
        await B.evaluate(RAWW)
        await B.evaluate("(()=>{DB.memo.mB={t:'b',u:Date.now()};__tw.saveNow();})()");await B.wait_for_timeout(2500)
        v=await B.evaluate("(async()=>{const s=await __tw.Store.snap();const d=s.db;return {kal:d.mkCfg.al.KAL,rt:d.mkCfg.rt['ICN-NRT|KAL'],mA:!!d.memo.mA,mB:!!d.memo.mB,mem:DB.mkCfg.al.KAL.s};})()")
        ck(v['kal'] and v['kal'].get('s')==340 and v['mem']==340,'S47-03 충돌 병합에서 최신 항공사 좌석(340석, 다른 탭) 유지',v)
        ck(v['rt'] and v['rt'].get('del')==1,'S47-03 노선 좌석의 삭제 표시도 반영',v)
        ck(v['mA'] and v['mB'],'S47-03 두 탭의 메모 모두 유지',v)
        # S47-02: 대체 저장(localStorage)에서 잠긴 탭은 쓰지 않고 안내 · 방송도 없음
        A=B
        await A.evaluate("(()=>{__tw.setStoreMode('ls');localStorage.setItem('tw-barchart-db','KEEP');window.__bc=[];const o=BroadcastChannel.prototype.postMessage;BroadcastChannel.prototype.postMessage=function(m){window.__bc.push(m&&m.t);return o.call(this,m);};})()")
        C2=await opn();await A.wait_for_timeout(800)
        await A.evaluate("(async()=>{DB.memo.old={t:'x',u:Date.now()};await __tw.saveNow();})()");await A.wait_for_timeout(500)
        q=await A.evaluate("({lock:!!document.getElementById('tabLock'),ls:localStorage.getItem('tw-barchart-db'),bc:(window.__bc||[]).filter(x=>x==='saved').length,st:(document.getElementById('saveState')||{}).textContent||''})")
        ck(q['lock'] and q['ls']=='KEEP' and q['bc']==0,'S47-02 잠긴 탭의 대체 저장(localStorage)은 쓰지 않고 저장 알림 방송도 없음',q)
        await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot127: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
