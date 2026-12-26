# 3.44.12: GPT 50차 S50-01 — 실제 3.44.9 빌드(배포 커밋 6c50cf7) 탭이 남아 있는 업데이트 전환(대체 저장 localStorage)
# 3.44.9 HTML은 저장소 기록에서 꺼냄(`git show 6c50cf7:index.html`). 같은 출처(같은 서버)의 /old/ · /new/ 에서 두 탭을 엶
import asyncio,json,os,re,threading,functools,http.server,subprocess,tempfile,shutil
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=int(os.environ.get('P129','8804'))
DIST=os.environ.get('SD_DIST',os.path.abspath(os.path.join(HERE,'..','dist')))
OLD=os.environ.get('SD_OLD_COMMIT','6c50cf7')
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
NOLOCK="""Object.defineProperty(Navigator.prototype,'locks',{get(){return undefined;},configurable:true});"""
# 옛 탭(A): 새 탭의 tab-hi 알림을 붙잡아 두었다가 __release()로 전달(알림이 늦게 도착하는 경우)
HOLD="""(()=>{const O=window.BroadcastChannel,ALL=[];const hold=e=>e&&e.data&&e.data.t==='tab-hi'&&!window.__rel;
  class W extends O{constructor(n){super(n);this._f=null;this._l=[];this._q=[];ALL.push(this);super.addEventListener('message',e=>{if(hold(e)){this._q.push(e);return;}this._go(e);});}
    _go(e){this._f&&this._f.call(this,e);this._l.forEach(l=>l.call(this,e));}
    get onmessage(){return this._f;} set onmessage(v){this._f=v;}
    addEventListener(t,l,o){if(t==='message')this._l.push(l);else super.addEventListener(t,l,o);}}
  window.BroadcastChannel=W;window.__release=()=>{window.__rel=1;let n=0;ALL.forEach(c=>{c._q.splice(0).forEach(e=>{n++;c._go(e);});});return n;};})()"""
async def main():
    tmp=tempfile.mkdtemp();os.makedirs(tmp+'/old');os.makedirs(tmp+'/new')
    root=os.environ.get('SD_REPO') or subprocess.run(['git','rev-parse','--show-toplevel'],cwd=HERE,capture_output=True,text=True).stdout.strip()
    r=subprocess.run(['git','show',OLD+':index.html'],cwd=root,capture_output=True)
    if r.returncode!=0 or len(r.stdout)<100000:
        print('3.44.9 빌드를 git에서 꺼내지 못함 — 판정 보류:',r.stderr[:200]);print('\n== shot129: 판정 보류');return
    open(tmp+'/old/index.html','wb').write(r.stdout);shutil.copy(os.path.join(DIST,'index.html'),tmp+'/new/index.html')
    ob=re.search(rb"SD_BUILD='([0-9.]+)'",r.stdout);ck(ob and ob.group(1)==b'3.44.9','옛 빌드 = 3.44.9',ob and ob.group(1).decode())
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(Q,directory=tmp));threading.Thread(target=srv.serve_forever,daemon=True).start()
    B0=f'http://127.0.0.1:{PORT}';E=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for lock in (True,False):
            ctx=await b.new_context(viewport={'width':1440,'height':900})
            await ctx.add_init_script('window.__SD_NOLOGIN__=true;'+NOIDB);await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
            async def opn(path,extra='',wait=2500):
                q=await ctx.new_page();q.on('pageerror',lambda e:E.append(path+': '+str(e)))
                if extra:await q.add_init_script(extra)
                await q.goto(B0+path,wait_until='domcontentloaded');await q.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000)
                if wait:await q.wait_for_timeout(wait)
                return q
            A=await opn('/old/index.html',HOLD)                 # 3.44.9 탭(먼저 열려 있던 탭)
            await A.evaluate("__tw.saveNow()");await A.wait_for_timeout(300)
            B=await opn('/new/index.html','' if lock else NOLOCK,0)  # 3.44.12 탭 — 읽자마자(첫 자동 저장 전, 본문에 _g 없음 · 세대 0) / 이때 A로 가는 잠금 알림은 붙잡혀 있음
            st=await B.evaluate("({b:__tw.TABGEN,first:Object.keys(JSON.parse(localStorage.getItem('tw-barchart-db')))[0]})")
            # A(3.44.9)가 잠기기 전에 계정 · 메모 저장(B의 첫 자동 저장보다 먼저)
            await A.evaluate("""(async()=>{DB.adm=DB.adm||{on:0,u:0,users:{}};DB.adm.users=DB.adm.users||{};const t=Date.now()+1000;
              DB.adm.users.SD9999={id:'SD9999',lid:'SD9999',nm:'3.44.9 탭 계정',role:'S',u:t,ed:1};DB.adm.u=t;DB.memo.mA={t:'3.44.9 탭 메모',u:t,by:'A'};await __tw.saveNow();})()""")
            await A.wait_for_timeout(300)
            mid=await B.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db'));return {acc:!!(d.adm&&d.adm.users&&d.adm.users.SD9999),mA:!!d.memo.mA,g:d._g||0};})()")
            held=await A.evaluate("window.__release()")   # 붙잡았던 B의 알림을 이제 A에 전달 → A 잠김
            await A.wait_for_timeout(500)
            alock=await A.evaluate("!!document.getElementById('tabLock')");block=await B.evaluate("!!document.getElementById('tabLock')")
            await B.evaluate("(async()=>{DB.memo.mB={t:'3.44.12 탭 메모',u:Date.now(),by:'B'};await __tw.saveNow();})()");await B.wait_for_timeout(500)
            q=await B.evaluate("""(()=>{const s=localStorage.getItem('tw-barchart-db'),d=JSON.parse(s);return {acc:!!(d.adm&&d.adm.users&&d.adm.users.SD9999),mA:!!d.memo.mA,mB:!!d.memo.mB,g:d._g||0,first:Object.keys(d)[0],
              toast:((document.querySelector('#toastBox .nt')||{}).textContent||'')};})()""")
            pre={'B가 읽을 때':st,'A 저장 직후':mid,'붙잡은 알림':held,'A 잠김':alock,'B 잠김':block}
            ck(st['b']==0 and st['first']!='_g' and mid['acc'] and mid['mA'] and mid['g']==0 and held>=1 and alock and not block,('잠금 있음' if lock else '잠금 없음')+' · 준비: B가 세대 0(_g 없음)으로 읽은 뒤 A(3.44.9)가 _g 없이 계정 · 메모 저장, 그 뒤 A 잠김',pre)
            if lock: ck(q['acc'] and q['mA'] and q['mB'] and q['first']=='_g' and '합쳐' in q['toast'],'S50-01 잠금 있음: 3.44.9 탭의 계정 · 메모와 3.44.12 탭 메모 모두 남음(합침)',{**pre,**q})
            else: ck(q['acc'] and q['mA'] and not q['mB'] and '새로 고침해' in q['toast'],'S50-01 잠금 없음: 3.44.9 탭 저장을 덮어쓰지 않고 새로 고침 안내',{**pre,**q})
            await ctx.close()
        await b.close()
    srv.shutdown();shutil.rmtree(tmp,ignore_errors=True)
    E2=[e for e in E if 'old/' not in e];ck(not E2,'페이지 오류 없음(새 빌드) '+str(E2[:3]))
    print(f'\n== shot129: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
