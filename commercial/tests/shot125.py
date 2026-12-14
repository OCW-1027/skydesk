# 3.44.6: GPT 45차 — S45-01 분리 창 Garrula 사진(garrula kv) · S45-02 파일판 원래 창 열기 확인(ack) · 홈 할 일 편명 · 날짜 · S45-03 복구 열쇠 길이 규칙 · S45-04 실패 수 원자 갱신
import asyncio,json,os,re,subprocess,threading,functools,http.server,time,urllib.request,urllib.error
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.path.abspath(os.path.join(HERE,'..','dist'));PORT=8797;GP=8798
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]));(OK if c else BAD).append(m)
def api(port,m,p,body=None,ip='9.9.9.1'):
    h={'X-G':'1','Origin':f'http://localhost:{port}','Content-Type':'application/json','X-Forwarded-For':ip}
    rq=urllib.request.Request(f'http://localhost:{port}/api/g/{p}',method=m,data=json.dumps(body).encode() if body is not None else None,headers=h if m!='GET' else {'X-Forwarded-For':ip})
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}')
def gsrv(key,port):
    env=dict(os.environ,PORT=str(port))
    if key is not None:env['G_RECOVERY']=key
    s=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5);return s
async def main():
    E=[]
    # S45-03 길이 규칙
    for L,exp_rec in ((15,0),(16,1),(200,1),(201,0)):
        k='k'*L;s=gsrv(k,GP)
        try:
            _,c=api(GP,'GET','cfg');api(GP,'POST','setup',{'lid':'admin','nm':'관리','dept':'','pw':'Garrula-2026'})
            st,j=api(GP,'POST','recover',{'key':'  '+k+' ','lid':'admin','pw':'NewPass-2026'},ip=f'1.1.1.{L}')
            ck(c.get('rec')==exp_rec and (st==200 if exp_rec else st==503),f'S45-03 열쇠 {L}자: rec={exp_rec} · 복구 {"성공(앞뒤 공백 무시)" if exp_rec else "503"}',{'rec':c.get('rec'),'st':st})
        finally:s.terminate();time.sleep(0.5)
    s=gsrv('k'*200,GP)
    try:
        api(GP,'POST','setup',{'lid':'admin','nm':'관리','dept':'','pw':'Garrula-2026'})
        st,j=api(GP,'POST','recover',{'key':'k'*201,'lid':'admin','pw':'NewPass-2026'},ip='2.2.2.2');ck(st==401,'S45-03 200자 열쇠 서버에 201자 제출 → 틀린 열쇠',[st])
        # S45-04: 같은 접속지 동시 실패 6건 → 수가 빠지지 않아 1시간 잠금
        R=[];th=[threading.Thread(target=lambda:R.append(api(GP,'POST','recover',{'key':'nope-nope-nope-nope','lid':'admin','pw':'Xyz-12345678'},ip='3.3.3.3')[0])) for _ in range(6)]
        [t.start() for t in th];[t.join() for t in th]
        st,j=api(GP,'POST','recover',{'key':'k'*200,'lid':'admin','pw':'NewPass-2027'},ip='3.3.3.3')
        n401=R.count(401);mins=int(re.sub(r'\D','',j.get('err','0')) or 0);exp=60 if n401>=5 else 10 if n401>=3 else 0
        ck(n401+R.count(429)==6 and n401>=3 and st==429 and abs(mins-exp)<=1,'S45-04 동시 6회 → 잠금 전에 통과한 실패 수 그대로 집계 · 그 수에 맞는 잠금(3 ~ 4회 10분 · 5회 이상 1시간)',{'R':sorted(R),'err':j.get('err')})
        R=[];th=[threading.Thread(target=lambda i=i:R.append(api(GP,'POST','recover',{'key':'nope-nope-nope-nope','lid':'admin','pw':'Xyz-12345678'},ip=f'4.4.{i}.1')[0])) for i in range(19)]
        [t.start() for t in th];[t.join() for t in th]
        st,j=api(GP,'POST','recover',{'key':'k'*200,'lid':'admin','pw':'NewPass-2028'},ip='5.5.5.5')
        ck(st==429,'S45-04 동시 실패 합계 20회(앞 단계 1 + 6 + 19 중 잠금 전 집계) → 전체 잠금',{'st':st,'R':len(R)})
    finally:s.terminate()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),functools.partial(Q,directory=DIST));threading.Thread(target=srv.serve_forever,daemon=True).start()
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # S45-01 (http)
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.goto(f'http://127.0.0.1:{PORT}/index.html');await pg.wait_for_function("window.__tw&&window.__g&&typeof DB!=='undefined'&&!!DB",timeout=120000);await pg.wait_for_timeout(2000)
        await pg.evaluate("window.__g.kv('photo.keep','MAIN')");await pg.evaluate("go('msg')");await pg.wait_for_timeout(500)
        async with ctx.expect_page() as pi: await pg.click('#popBtn')
        pp=await pi.value;pp.on('pageerror',lambda e:E.append('pop:'+str(e)));await pp.wait_for_function("document.body.classList.contains('popwin')&&window.__g",timeout=120000);await pp.wait_for_timeout(1500)
        v=await pp.evaluate("(async()=>{await window.__g.kv('photo.new','POPDATA');await window.__g.kv('photo.keep',null);return {n:await window.__g.kv('photo.new'),k:await window.__g.kv('photo.keep')};})()")
        raw=await pg.evaluate("""new Promise(ok=>{const r=indexedDB.open('garrula',1);r.onsuccess=()=>{const st=r.result.transaction('kv','readonly').objectStore('kv'),a=st.get('photo.new'),b=st.get('photo.keep');a.onsuccess=()=>{b.onsuccess=()=>ok({n:a.result===undefined?null:a.result,k:b.result===undefined?null:b.result});};};})""")
        ck(v['n']=='POPDATA' and v['k'] is None,'S45-01 분리 창 안에서는 사진 올리기 · 빼기가 그대로 보임',v)
        ck(raw['n'] is None and raw['k']=='MAIN','S45-01 원래 창 저장소(garrula kv)는 그대로',raw)
        await ctx.close()
        # S45-02 (file://)
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.goto('file://'+DIST+'/index.html');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=120000);await pg.wait_for_timeout(2000)
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(500)
        async with ctx.expect_page() as pi: await pg.click('#popBtn')
        pd=await pi.value;pd.on('pageerror',lambda e:E.append('popf:'+str(e)));await pd.wait_for_function("document.body.classList.contains('popwin')",timeout=120000);await pd.wait_for_timeout(1500)
        await pg.evaluate("go('chart')");await pg.wait_for_timeout(300)
        await pd.evaluate("go('cfg')");await pd.wait_for_timeout(2200)   # 3.44.13: 예약 입력은 분리 창에서 바로 — 원래 창으로 넘기는 것은 설정 · 관리자 화면만
        t=await pd.evaluate("(document.getElementById('toastBox')||{}).textContent||''");me=await pg.evaluate("!document.getElementById('pgCfg').hidden")
        ck(me and '원래 창에서 열었습니다' in t,'S45-02 파일판: 분리 창 「설정」 → 원래 창에 실제로 열리고 그때만 「열었습니다」',{'main':me,'toast':t[-80:]})
        await pg.evaluate("document.getElementById('entry').hidden=true")
        await pd.evaluate("window.opener.postMessage({sdpop:'open',id:'t1',p:'entry',todo:{fn:'TW211',date:'2026-12-20'}},'*')");await pd.wait_for_timeout(800)
        q=await pg.evaluate("({open:!document.getElementById('entry').hidden,fn:document.getElementById('enQ').value,d:document.getElementById('enStart').value})")
        ck(q['open'] and q['fn']=='TW211' and q['d']=='2026-12-20','S45-02 홈 할 일의 편명 · 날짜가 원래 창 예약 입력에',q)
        await pg.evaluate("document.getElementById('entry').hidden=true")
        await pd.evaluate("window.opener.postMessage({sdpop:'open',id:'t2',p:'entry',todo:{fn:'<b>',date:'2026-99-99'}},'*')");await pd.wait_for_timeout(800)
        q=await pg.evaluate("({open:!document.getElementById('entry').hidden,fn:document.getElementById('enQ').value})")
        ck(q['open'] and q['fn']!='<b>','S45-02 잘못된 편명 · 날짜는 쓰지 않고 예약 입력만 엶',q)
        await pg.close();await pd.wait_for_timeout(300)
        await pd.evaluate("go('chart')");await pd.wait_for_timeout(300);await pd.evaluate("go('cfg')");await pd.wait_for_timeout(2200)   # 3.44.13: 원래 창으로 넘기는 것은 설정 · 관리자만
        t=await pd.evaluate("(document.getElementById('toastBox')||{}).textContent||''")
        ck('원래 창에서 열어 주세요' in t,'S45-02 원래 창이 닫혔으면 「원래 창에서 열어 주세요」',t[-60:])
        await b.close()
    srv.shutdown()
    ck(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f'\n== shot125: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
