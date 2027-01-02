# 3.44.10 · 3.44.11 · 3.44.12: GPT 48차 S48-01 · 49차 S49-01(세대를 본문 안 _g에 — 한 번의 쓰기) · 50차 S50-01(_g를 사용하지 않는 이전 빌드 탭의 저장) — IndexedDB를 못 쓸 때(localStorage 대체 저장) 탭 사이 직렬화 · 저장 세대 · 합침
import asyncio,json,os,re,threading,functools,http.server
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P128','8801'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
NOLOCK="""Object.defineProperty(Navigator.prototype,'locks',{get(){return undefined;},configurable:true});"""
# 다른 탭(A)이 작업 중 계정 SD9999와 메모 mA를 저장한 것처럼 localStorage를 바꿈(세대 +1)
OTHER="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));d.adm=d.adm||{on:0,u:0,users:{}};const U=d.adm.users=d.adm.users||{},k0=Object.keys(U)[0];const r=k0?JSON.parse(JSON.stringify(U[k0])):{id:'SD9999',lid:'SD9999',role:'S'};
  const t=Date.now()+1000;r.u=t;r.ed=1;delete r.auto;r.nm='시험 계정';if('id' in r)r.id='SD9999';if('lid' in r)r.lid='SD9999';U.SD9999=r;d.adm.u=t;
  d.memo=d.memo||{};d.memo.mA={t:'A 메모',u:t,by:'A'};const g=(d._g||0)+1;delete d._g;localStorage.setItem('tw-barchart-db',JSON.stringify(Object.assign({_g:g},d)));return g;})()"""
STORED="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db')||'null')||{};return {svg:d._g||0,first:Object.keys(d)[0],oldKey:localStorage.getItem('tw-barchart-svg'),acc:!!(d.adm&&d.adm.users&&d.adm.users.SD9999),
  mA:!!(d.memo&&d.memo.mA),mB:!!(d.memo&&d.memo.mB),gen:__tw.TABGEN,memAcc:!!(DB.adm&&DB.adm.users&&DB.adm.users.SD9999),bc:(window.__bc||[]).filter(x=>x==='saved').length,
  toast:((document.querySelector('#toastBox .nt')||{}).textContent||'')};})()"""
SPY="""(()=>{window.__bc=[];const o=BroadcastChannel.prototype.postMessage;BroadcastChannel.prototype.postMessage=function(m){window.__bc.push(m&&m.t);return o.call(this,m);};})()"""
# 3.44.9 이하 빌드의 대체 저장을 흉내: 읽은 본문(자료)을 그대로 JSON으로 setItem — 세대를 올리지 않음(읽은 _g가 있으면 그 값 그대로 남음, 3.44.9 saveNow의 ls 경로와 같은 모양)
_STRIP_UNUSED="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));delete d._g;localStorage.setItem('tw-barchart-db',JSON.stringify(d));return true;})()"""
OLDW="""(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));d.adm=d.adm||{on:0,u:0,users:{}};const U=d.adm.users=d.adm.users||{},k0=Object.keys(U)[0];const r=k0?JSON.parse(JSON.stringify(U[k0])):{id:'SD9999',lid:'SD9999',role:'S'};
  const t=Date.now()+1000;r.u=t;r.ed=1;delete r.auto;r.nm='옛 빌드 계정';if('id' in r)r.id='SD9999';if('lid' in r)r.lid='SD9999';U.SD9999=r;d.adm.u=t;d.memo=d.memo||{};d.memo.mA={t:'옛 빌드 메모',u:t,by:'A'};
  localStorage.setItem('tw-barchart-db',JSON.stringify(d));return d._g||0;})()"""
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
        s0=await B.evaluate(STORED);ck(s0['svg']>=1 and s0['gen']==s0['svg'] and s0['first']=='_g' and s0['oldKey'] is None,'대체 저장 경로 · 저장 세대는 본문 맨 앞 _g(따로 된 세대 키 없음)',s0)
        # S49-01: 용량 초과로 쓰기가 실패하면 본문 · 세대 둘 다 그대로 → 다른 탭이 저장한 후 이 탭이 다시 저장해도 이 탭의 메모와 다른 탭 자료가 모두 남음
        await B.evaluate("""(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(window.__full&&k==='tw-barchart-db'){const e=new DOMException('시험: 용량 초과','QuotaExceededError');throw e;}return o.call(this,k,v);};})()""")
        before=await B.evaluate("localStorage.getItem('tw-barchart-db')")
        await B.evaluate("(async()=>{window.__full=1;window.__bc=[];DB.memo.mX={t:'용량 초과 때 메모',u:Date.now(),by:'B'};await __tw.saveNow();window.__full=0;})()");await B.wait_for_timeout(300)
        q=await B.evaluate(STORED);after=await B.evaluate("localStorage.getItem('tw-barchart-db')")
        ck(before==after and q['gen']==s0['gen'] and q['bc']==0,'S49-01 용량 초과: 본문 · 세대 모두 그대로 · 탭 세대 그대로 · saved 방송 없음',q)
        g1=await B.evaluate(OTHER)
        await B.evaluate("(async()=>{DB.memo.mB={t:'B 메모',u:Date.now(),by:'B'};await __tw.saveNow();})()");await B.wait_for_timeout(500)
        s=await B.evaluate(STORED)
        ck(s['acc'] and s['memAcc'],'S48-01 다른 탭이 저장한 계정 SD9999가 B의 저장 후에도 남음(저장소 · 화면 자료)',s)
        ck(s['mA'] and s['mB'],'S48-01 두 탭의 메모 모두 남음',s)
        mx=await B.evaluate("!!JSON.parse(localStorage.getItem('tw-barchart-db')).memo.mX");ck(mx,'S49-01 용량 초과 때 못 쓴 메모도 다음 저장에서 남음(다른 탭 계정 · 메모와 함께)')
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
        ck(before==after and s3['acc'] and s3['bc']==0 and '새로 고침해' in s3['toast'],'S48-01 잠금 기능 없는 브라우저: 덮어쓰지 않고 새로 고침 안내 · 방송 없음',s3)
        await ctx.close()
        # 3) 잠금 기능 없음 · 충돌 없음 → 저장됨
        ctx,D=await ctxpage(NOLOCK)
        g=await D.evaluate("JSON.parse(localStorage.getItem('tw-barchart-db'))._g||0")
        await D.evaluate("(async()=>{DB.memo.mD={t:'D',u:Date.now(),by:'D'};await __tw.saveNow();})()");await D.wait_for_timeout(300)
        s4=await D.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));return {svg:d._g,mD:!!d.memo.mD};})()")
        ck(s4['svg']==g+1 and s4['mD'],'잠금 기능 없음 · 충돌 없으면 저장',s4)
        # S49-01 실제 용량 한도: 다른 키로 저장 공간을 꽉 채운 후 큰 메모를 저장 → 실패해도 본문 · 세대 그대로, 공간을 비우면 다음 저장에 남음
        r=await D.evaluate("""(async()=>{let n=0,c=1<<20;const pad=x=>'x'.repeat(x);while(c>=16){try{localStorage.setItem('zz-fill'+n,pad(c));n++;}catch(e){c>>=1;}}
          const before=localStorage.getItem('tw-barchart-db'),g0=__tw.TABGEN;window.__bc=[];DB.memo.mBig={t:pad(20000),u:Date.now(),by:'D'};await __tw.saveNow();
          const mid=localStorage.getItem('tw-barchart-db'),r={same:mid===before,g0,g1:__tw.TABGEN,bc:window.__bc.filter(x=>x==='saved').length};
          for(let i=0;i<n;i++)localStorage.removeItem('zz-fill'+i);await __tw.saveNow();const d=JSON.parse(localStorage.getItem('tw-barchart-db'));r.after=!!d.memo.mBig;r.g2=d._g;return r;})()""")
        ck(r['same'] and r['g1']==r['g0'] and r['bc']==0 and r['after'] and r['g2']==r['g0']+1,'S49-01 실제 용량 한도: 실패 때 본문 · 세대 그대로 → 공간을 비운 후 저장되고 세대 +1',r)
        await ctx.close()
        # S50-01: 3.44.9 이하 탭이 남아 있는 업데이트 전환 — 새 탭이 읽은 후 옛 탭이 세대를 올리지 않고 계정 · 메모를 저장(세대 같음) → 새 탭이 저장
        for lock,label in ((True,'잠금 기능 있음: 합쳐 저장'),(False,'잠금 기능 없음: 덮어쓰지 않고 새로 고침 안내')):
            ctx,F=await ctxpage('' if lock else NOLOCK)
            g0=await F.evaluate("__tw.TABGEN");await F.evaluate(SPY)
            gw=await F.evaluate(OLDW);before=await F.evaluate("localStorage.getItem('tw-barchart-db')")
            await F.evaluate("(async()=>{DB.memo.mB={t:'새 빌드 메모',u:Date.now(),by:'B'};await __tw.saveNow();})()");await F.wait_for_timeout(400)
            q=await F.evaluate(STORED);after=await F.evaluate("localStorage.getItem('tw-barchart-db')")
            if lock: ck(gw==g0 and q['acc'] and q['mA'] and q['mB'] and q['svg']==g0+1 and q['first']=='_g' and '합쳐 저장' in q['toast'] and q['bc']>=1,'S50-01 '+label+' — 세대가 같아도 옛 빌드 계정 · 메모와 새 메모 모두 남음 · 세대 +1',{'g0':g0,**q})
            else: ck(gw==g0 and before==after and q['bc']==0 and '새로 고침해' in q['toast'],'S50-01 '+label+' — 옛 빌드 저장 그대로 · 방송 없음',{'g0':g0,**q})
            await ctx.close()
        await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot128: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
