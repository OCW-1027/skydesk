# 3.44.4: GPT 44차 — S44-01 분리 창 공유 저장소 차단 · S44-02 로그아웃 전달 · S44-03 입력 화면은 원래 창 · S44-04 열린 창 재사용 · S44-08 메이커 연결 ID 병합
#         S44-07 연결 없는 메이커는 자동 서버 로그인 안 함 · S44-09 자동 로그인 거부 안내(gsrv)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8793;GPORT=8794
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
async def main():
    import http.server,threading,functools
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    H=functools.partial(Q,directory=os.path.abspath(os.path.join(HERE,'..','dist')))
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html'
    gs=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(GPORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    E=[]
    try:
      async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':1440,'height':900})
        await ctx.add_init_script('window.__SD_NOLOGIN__=true')
        await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append('main:'+str(e)))
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(2500)
        await pg.evaluate("(async()=>{localStorage.setItem('skd.mkSrc','file');localStorage.setItem('sdT_keep','1');await __tw.Store.set('mktPub',{list:[{src:'t',at:1,k:1,months:[],orgs:[],rows:[]}]});go('chart');})()");await pg.wait_for_timeout(500)
        async with ctx.expect_page() as pi: await pg.click('#popBtn')
        pp=await pi.value;pp.on('pageerror',lambda e:E.append('pop:'+str(e)))
        await pp.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&document.body.classList.contains('popwin')",timeout=90000);await pp.wait_for_timeout(1500)
        # S44-01
        v=await pp.evaluate("(async()=>{localStorage.setItem('skd.mkSrc','pub');localStorage.removeItem('sdT_keep');await __tw.Store.set('mktPub',{list:[]});await __tw.Store.setMany({mktAdd:{x:1}},[]);return {here:localStorage.getItem('skd.mkSrc'),gone:localStorage.getItem('sdT_keep')};})()")
        m=await pg.evaluate("(async()=>({src:localStorage.getItem('skd.mkSrc'),keep:localStorage.getItem('sdT_keep'),pub:((await __tw.Store.get('mktPub'))||{list:[]}).list.length,add:await __tw.Store.get('mktAdd')}))()")
        ck(v['here']=='pub' and v['gone'] is None,'S44-01 분리 창: 표시 설정 등 localStorage 변경은 그 창 메모리에서만 보임',v)
        ck(m['src']=='file' and m['keep']=='1','S44-01 원래 창 localStorage는 그대로(자료 기준 · 다른 키)',m)
        ck(m['pub']==1 and m['add']=={'x':1},'S44-01 · 3.44.13: 분리 창의 Store.set(부가 저장)은 막고, 자료 저장 setMany는 허용(분리 창도 입력 · 저장)',m)
        # S44-04: 같은 화면 다시 → 문서 다시 띄우지 않음(원래 창 새로 고침한 후에도)
        await pp.evaluate("window.__mark=7")
        n0=len(ctx.pages);await pg.click('#popBtn');await pg.wait_for_timeout(1500)
        k1=await pp.evaluate("window.__mark");ck(k1==7 and len(ctx.pages)==n0,'S44-04 같은 「새 창」 다시 → 기존 창 앞으로만(다시 읽지 않음)',{'mark':k1,'n':[n0,len(ctx.pages)]})
        await pg.reload(wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(2500);await pg.evaluate("go('chart')");await pg.wait_for_timeout(400)
        await pg.click('#popBtn');await pg.wait_for_timeout(1500)
        k2=await pp.evaluate("window.__mark");ck(k2==7 and len(ctx.pages)==n0,'S44-04 원래 창을 새로 고침한 후에도 열린 창은 그대로',{'mark':k2,'n':len(ctx.pages)})
        # S44-03: 분리 창에서 예약 입력 · 입력 화면 → 원래 창에서
        await pp.evaluate("go('cfg')");await pp.wait_for_timeout(800)
        a=await pp.evaluate("({cfg:document.getElementById('pgCfg').hidden,chart:!document.getElementById('pgChart').hidden})")
        bm=await pg.evaluate("!document.getElementById('pgCfg').hidden")
        ck(a['chart'] and a['cfg'],'S44-03 · 3.44.13: 분리 창에서 설정 화면으로 가면 분리 창은 그대로',a)
        ck(bm,'S44-03 대신 원래 창에서 설정 화면이 열림')
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(300)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(600)
        async with ctx.expect_page() as pi2: await pg.click('#popBtn')
        pd=await pi2.value;pd.on('pageerror',lambda e:E.append('popd:'+str(e)))
        await pd.wait_for_function("document.body.classList.contains('popwin')",timeout=90000);await pd.wait_for_timeout(1500)
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(400)
        await pd.click('#dsEntry');await pd.wait_for_timeout(1000)
        d=await pd.evaluate("({dash:!document.getElementById('dash').hidden,entry:!document.getElementById('entry').hidden,toast:(document.getElementById('toastBox')||{}).textContent||''})")
        me=await pg.evaluate("!document.getElementById('entry').hidden")
        ck(d['entry'],'3.44.13: 대시보드 분리 창의 「예약 입력」 → 그 분리 창에서 예약 입력이 열림(입력 · 저장 가능)',d)
        ck(not me,'3.44.13: 원래 창은 그대로(예약 입력을 원래 창으로 넘기지 않음)')
        await pg.evaluate("document.getElementById('enClose')&&document.getElementById('enClose').click()");await pg.wait_for_timeout(300)
        # S44-08: 메이커 연결 ID 병합
        q=await pg.evaluate("""(()=>{const A=DB.adm;A.on=1;const mk=A.users.MAKER;const dflt=Object.assign({},mk);delete dflt.glid;delete dflt.ed;dflt.auto=1;dflt.u=1;
          const inc={u:Date.now(),users:{MAKER:Object.assign({},dflt,{glid:'SD0001',auto:1,u:Date.now()})}};A.users.MAKER=Object.assign({},dflt);const n=mergeAdm(JSON.parse(JSON.stringify(inc)));
          const inc2={u:Date.now(),users:{MAKER:Object.assign({},dflt,{glid:'SD0002',ed:1,u:Date.now()+5})}};A.users.MAKER=Object.assign({},dflt);const n2=mergeAdm(JSON.parse(JSON.stringify(inc2)));
          return {like:admAutoLike(Object.assign({},dflt,{glid:'X'})),n,g:A.users.MAKER.glid,n2,g2:A.users.MAKER.glid};})()""")
        ck(q['like'] is False,'S44-08 연결 ID가 있는 메이커는 자동 생성 기록으로 보지 않음',q)
        ck(q['n']>=1 and q['g2']=='SD0002' and q['n2']>=1,'S44-08 이전 빌드 기록(auto + glid) · 새 기록(ed) 모두 다른 기기 초기 메이커에 병합',q)
        s=await pg.evaluate("""(()=>{DB.ui.uid='MAKER';DB.adm.on=1;AUTH.ok=true;document.getElementById('acGlid').value='SD0009';document.getElementById('acGSave').click();const x=meUser();return {g:x.glid,ed:x.ed,auto:x.auto||null};})()""")
        ck(s['g']=='SD0009' and s['ed']==1 and s['auto'] is None,'S44-08 연결 ID 저장은 실제 변경 표시(ed)',s)
        # S44-02: 원래 창 계정 변경됨 · 로그아웃 → 분리 창 잠금(다시 읽음)
        await pp.evaluate("window.__mark=8;sessionStorage.setItem('sdAuth','x')")
        puid=await pp.evaluate("DB.ui.uid||''");await pg.evaluate("u=>new BroadcastChannel('skydesk-pop').postMessage({t:'auth',i:u})",puid);await pg.wait_for_timeout(1200)
        ck(await pp.evaluate("window.__mark")==8,'S44-02 같은 계정 알림은 분리 창에 영향 없음')
        sent=await pg.evaluate("""(()=>{const L=[];const o=BroadcastChannel.prototype.postMessage;BroadcastChannel.prototype.postMessage=function(m){L.push(m&&m.t);return o.call(this,m);};window.__bcL=L;
          const t=document.querySelector('#tmTab button[data-v=acct]');document.getElementById('acOut').click();return true;})()""")
        await pg.wait_for_timeout(2500)
        L=await pg.evaluate("window.__bcL");ck('logout' in (L or []),'S44-02 원래 창 로그아웃 → 분리 창에 알림',L)
        try:
            await pp.wait_for_function("document.readyState!=='loading'",timeout=20000);rr=await pp.evaluate("({mark:window.__mark||null,ss:sessionStorage.getItem('sdAuth')})")
        except Exception as e: rr={'err':str(e)[:100]}
        ck(rr.get('mark') is None and rr.get('ss') is None,'S44-02 분리 창은 세션을 지우고 다시 읽음(업무 화면 정리)',rr)
        await ctx.close()
        # S44-07 / S44-09: 실제 Liberaura 로그인(gsrv)
        time.sleep(0.5)
        H0={'X-G':'1','Origin':f'http://localhost:{GPORT}','Content-Type':'application/json'}
        urllib.request.urlopen(urllib.request.Request(f'http://localhost:{GPORT}/api/g/setup',method='POST',data=json.dumps({'lid':'SD0001','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'}).encode(),headers=H0)).read()
        GU=f'http://localhost:{GPORT}/'
        async def login(glid):
            c=await b.new_context(viewport={'width':1440,'height':900});await c.route(re.compile(r'https://.*'),lambda r:r.abort())
            q=await c.new_page();q.on('pageerror',lambda e:E.append('g:'+str(e)));R=[]
            q.on('request',lambda r:R.append(r.url) if '/api/g/login' in r.url else None)
            await q.goto(GU,wait_until='domcontentloaded');await q.wait_for_function("window.__g&&window.__g.GS.cfg&&window.__g.GS.cfg.on&&!document.getElementById('lgId').closest('[hidden]')",timeout=180000)
            if glid:await q.evaluate(f"(()=>{{const A=DB.adm;A.users.MAKER.glid='{glid}';delete A.users.MAKER.auto;A.users.MAKER.ed=1;}})()")
            await q.fill('#lgId','1');await q.fill('#lgPw','1');await q.press('#lgPw','Enter');await q.wait_for_timeout(2500)
            return c,q,R
        c1,q1,R1=await login('')
        v=await q1.evaluate("({ok:typeof meUser==='function'&&!!meUser()&&meUser().id,on:window.__g.GS.on})")
        ck(v['ok']=='MAKER' and len(R1)==0 and not v['on'],'S44-07 연결 ID 없는 메이커의 Liberaura 로그인 → Garrula 로그인 요청 없음',{'v':v,'req':len(R1)})
        await c1.close()
        c2,q2,R2=await login('SD0001')
        await q2.evaluate("go('msg')");await q2.wait_for_timeout(800)
        w=await q2.evaluate("({gate:document.getElementById('mgGate').hidden,msg:(document.getElementById('gMsg')||{}).textContent||'',lid:(document.getElementById('gLid')||{}).value})")
        # 3.50.0 로그인 하나로: 시연 계정(메이커)의 비밀번호를 서버에 보내 보지 않음 — 서버 계정은 자기 ID · 비밀번호로만(옛 「연결 ID」 자동 로그인 폐지)
        ck(len(R2)==0,'3.50.0 연결 ID가 있어도 메이커 비밀번호로 서버 로그인을 시도하지 않음',len(R2))
        ck(not w['gate'] and w['lid']=='SD0001','3.50.0 Garrula 화면에는 서버 로그인 칸(ID 채움)',w)
        await c2.close()
        await b.close()
    finally:
        gs.terminate();srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot122: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
