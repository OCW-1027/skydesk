# 3.44.10: GPT 48차 S48-01 — IndexedDB를 못 쓸 때(localStorage 대체 저장) 탭 사이 직렬화 · 저장 세대 · 합침
import asyncio,json,os,re,threading,functools,http.server
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P128','8801'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
NOLOCK="""Object.defineProperty(Navigator.prototype,'locks',{get(){return undefined;},configurable:true});"""
# 다른 탭(A)이 그 사이 계정 SD9999와 메모 mA를 저장한 것처럼 localStorage를 바꿈(세대 +1)
OTHER="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));d.adm=d.adm||{on:0,u:0,users:{}};const U=d.adm.users=d.adm.users||{},k0=Object.keys(U)[0];const r=k0?JSON.parse(JSON.stringify(U[k0])):{id:'SD9999',lid:'SD9999',role:'S'};
  const t=Date.now()+1000;r.u=t;r.ed=1;delete r.auto;r.nm='시험 계정';if('id' in r)r.id='SD9999';if('lid' in r)r.lid='SD9999';U.SD9999=r;d.adm.u=t;
  d.memo=d.memo||{};d.memo.mA={t:'A 메모',u:t,by:'A'};localStorage.setItem('tw-barchart-db',JSON.stringify(d));
  localStorage.setItem('tw-barchart-svg',String((+localStorage.getItem('tw-barchart-svg')||0)+1));return +localStorage.getItem('tw-barchart-svg');})()"""
STORED="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db')||'null')||{};return {svg:+localStorage.getItem('tw-barchart-svg')||0,acc:!!(d.adm&&d.adm.users&&d.adm.users.SD9999),
  mA:!!(d.memo&&d.memo.mA),mB:!!(d.memo&&d.memo.mB),gen:__tw.TABGEN,memAcc:!!(DB.adm&&DB.adm.users&&DB.adm.users.SD9999),bc:(window.__bc||[]).filter(x=>x==='saved').length,
  toast:((document.querySelector('#toastBox .nt')||{}).textContent||'')};})()"""
SPY="""(()=>{window.__bc=[];const o=BroadcastChannel.prototype.postMessage;BroadcastChannel.prototype.postMessage=function(m){window.__bc.push(m&&m.t);return o.call(this,m);};})()"""
async def main():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(Q,directory=DIST));threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html';E=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        async def ctxpage(extra=''):
            ctx=await b.new_context(viewport={'width':1440,'height':900})
            await ctx.add_init_script('window.__SD_NOLOGIN__=true;'+NOIDB+';'+extra);await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
            q=await ctx.new_page();q.on('pageerror',lambda e:E.append(str(e)))
            await q.goto(URL,wait_until='domcontentloaded');await q.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000);await q.wait_for_timeout(2500)
            await q.evaluate("__tw.saveNow()");await q.wait_for_timeout(500);await q.evaluate(SPY);return ctx,q
        # 1) 잠금 기능 있음: 다른 탭이 먼저 저장 → 합쳐서 저장(계정 · 두 메모 모두 남음)
        ctx,B=await ctxpage()
        s0=await B.evaluate(STORED);ck(s0['svg']>=1 and s0['gen']==s0['svg'],'대체 저장 경로 · 저장 세대 기록',s0)
        g1=await B.evaluate(OTHER)
        await B.evaluate("(async()=>{DB.memo.mB={t:'B 메모',u:Date.now(),by:'B'};await __tw.saveNow();})()");await B.wait_for_timeout(500)
        s=await B.evaluate(STORED)
        ck(s['acc'] and s['memAcc'],'S48-01 다른 탭이 저장한 계정 SD9999가 B의 저장 뒤에도 남음(저장소 · 화면 자료)',s)
        ck(s['mA'] and s['mB'],'S48-01 두 탭의 메모 모두 남음',s)
        ck(s['svg']==g1+1 and s['gen']==s['svg'],'S48-01 세대 +1 · 탭이 아는 세대도 갱신',{'g1':g1,**s})
        ck('합쳐 저장' in s['toast'] and s['bc']==1,'S48-01 합침 안내 · saved 방송 1회',s)
        # 이어서 충돌 없는 저장 → 그대로 +1, 합침 안내 없음
        await B.evaluate("(async()=>{document.querySelector('#toastBox .nt').textContent='';window.__bc=[];DB.memo.mB2={t:'B2',u:Date.now(),by:'B'};await __tw.saveNow();})()");await B.wait_for_timeout(300)
        s2=await B.evaluate(STORED);ck(s2['svg']==s['svg']+1 and '합쳐' not in s2['toast'] and s2['bc']==1,'충돌 없는 저장은 그냥 저장(세대 +1 · saved 1회)',s2)
        await ctx.close()
        # 2) 잠금 기능 없음: 다른 탭이 먼저 저장했으면 쓰지 않고 안내 · 방송 없음
        ctx,C=await ctxpage(NOLOCK)
        await C.evaluate(OTHER)
        before=await C.evaluate("localStorage.getItem('tw-barchart-db')")
        await C.evaluate("(async()=>{DB.memo.mB={t:'C 메모',u:Date.now(),by:'C'};await __tw.saveNow();})()");await C.wait_for_timeout(300)
        after=await C.evaluate("localStorage.getItem('tw-barchart-db')");s3=await C.evaluate(STORED)
        ck(before==after and s3['acc'] and s3['bc']==0 and '새로 고쳐' in s3['toast'],'S48-01 잠금 기능 없는 브라우저: 덮어쓰지 않고 새로 고침 안내 · 방송 없음',s3)
        await ctx.close()
        # 3) 잠금 기능 없음 · 충돌 없음 → 저장됨
        ctx,D=await ctxpage(NOLOCK)
        g=await D.evaluate("+localStorage.getItem('tw-barchart-svg')||0")
        await D.evaluate("(async()=>{DB.memo.mD={t:'D',u:Date.now(),by:'D'};await __tw.saveNow();})()");await D.wait_for_timeout(300)
        s4=await D.evaluate("({svg:+localStorage.getItem('tw-barchart-svg'),mD:!!JSON.parse(localStorage.getItem('tw-barchart-db')).memo.mD})")
        ck(s4['svg']==g+1 and s4['mD'],'잠금 기능 없음 · 충돌 없으면 저장',s4)
        await ctx.close();await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot128: {len(OK)} ok / {len(BAD)} FAIL',BAD)
asyncio.run(main())
