# 3.150.4 · 3.155.1 로그인 화면: 서버 답이 늦거나 끊긴 경우 — 답이 올 때까지 「연결하는 중」으로 다시 묻고, 로그인 화면은 서버가 로그인이 없다고 답했거나 직접 열었을 때만 — 가상 IdP는 shot243과 같은 방식
import base64,hashlib,hmac,json,os,re,struct,subprocess,sys,time,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8844;URL=f'http://localhost:{PORT}/'
F=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:400]))
    if not c:F.append(m)
def totp(sec,d=0):
    k=base64.b32decode(sec+'='*((8-len(sec)%8)%8));st=int(time.time()//30)+d;h=hmac.new(k,struct.pack('>Q',st),hashlib.sha1).digest();o=h[19]&15
    return str((struct.unpack('>I',h[o:o+4])[0]&0x7fffffff)%1000000).zfill(6)
KO=re.compile('[가-힣]')
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_SSO_FAKE='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    SLOW=[]   # 넣어 두면 cfg · me 답을 그 초만큼 늦춤(-1 = 끊김, -500 = 오류 답)
    def slow(route):
        d=SLOW[0] if SLOW else 0
        if d==-1:time.sleep(7);return route.abort()
        if d==-500:time.sleep(7);return route.fulfill(status=500,headers={'content-type':'application/json'},body='{}')
        route.continue_()
    # 늦춤은 화면 안의 fetch에서 함 — 시험 쪽에서 기다리면 그동안 입력을 보낼 수 없어, 답이 오기 전에 입력하는 순서를 만들지 못함
    LATE="(()=>{const f=window.fetch;window.fetch=(u,o)=>/\\/api\\/g\\/cfg$/.test(String(u))?new Promise(r=>setTimeout(r,window.__ld||9000)).then(()=>f(u,o)):f(u,o)})()"
    def late(p,ms=9000):p.add_init_script('window.__ld=%d;'%ms+LATE)
    def openf(p):p.wait_for_selector('#lgWaitGo',timeout=60000);p.click('#lgWaitGo');p.wait_for_selector('#lg_login:not([hidden])',timeout=5000)
    WHO={}   # 문맥마다 가상 IdP가 돌려줄 사람(claims) 또는 오류
    def ctx(who=None,w=1440,h=900,lang=None,path=''):
        c=b.new_context(viewport={'width':w,'height':h})
        if lang:c.add_init_script("if(!sessionStorage.getItem('t244')){sessionStorage.setItem('t244','1');localStorage.setItem('sdLang','%s')}"%lang)
        def idp(route):   # Playwright는 넘겨진(302) 요청을 다시 가로채지 않으므로, start 응답을 받아 가상 IdP 단계를 여기서 대신하고 콜백으로 보냄(쿠키는 서버가 준 그대로)
            r=route.fetch(max_redirects=0);loc=r.headers.get('location','');sc='\n'.join(h['value'] for h in r.headers_array if h['name'].lower()=='set-cookie')
            if not loc.startswith('https://idp.test/'):return route.fulfill(status=r.status,headers=dict({'location':loc},**({'set-cookie':sc} if sc else {})))
            q=urllib.parse.parse_qs(urllib.parse.urlparse(loc).query);st=WHO.get(c)
            if isinstance(st,str):to=q['redirect_uri'][0]+'?'+urllib.parse.urlencode({'error':st,'state':q['state'][0]})
            else:to=q['redirect_uri'][0]+'?'+urllib.parse.urlencode(json.loads(urllib.request.urlopen(URL+'__idp/authorize?'+urllib.parse.urlencode({'u':loc,'c':json.dumps(st or {})})).read()))
            route.fulfill(status=302,headers={'location':to,'set-cookie':sc})
        c.route(re.compile(r'/api/g/sso/start'),idp);c.route(re.compile(r'https://.*'),lambda r:r.abort())
        WHO[c]=who;p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));SLOW and SLOW[0]>0 and late(p,SLOW[0]*1000);SLOW and SLOW[0]<0 and p.route(re.compile(r'/api/g/(cfg|me)$'),slow);p.goto(URL+path,wait_until='domcontentloaded')
        p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000);return c,p
    view=lambda p:p.evaluate("({hidden:document.getElementById('login').hidden,view:['wait','setup','login','change','forgot','issued','sso2'].find(k=>!document.getElementById('lg_'+k).hidden)||'',msg:[...document.querySelectorAll('#login section:not([hidden]) .lgmsg')].map(x=>x.textContent).join(''),q:location.search,path:location.pathname,sso:!document.getElementById('lgSso').hidden,btn:document.getElementById('lgSso').textContent})")
    READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && !window.__gApiN"
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    def sso(p):   # 단추 → 가상 IdP → 콜백 → 화면
        with p.expect_navigation(url=re.compile(r'^http://localhost:%d/(garrula/)?(\?.*)?$'%PORT),timeout=60000):p.click('#lgSso')
        p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000);p.wait_for_timeout(300)
    OFFM='서버에 연결하지 못했습니다'
    cA,A=ctx();r=api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'});chk(r['ok'],'준비: 첫 관리자')
    r=api(A,'POST','admin/users',{'lid':'h1','nm':'김하나','dept':'경영지원팀','role':'E','email':'hana@corp.test'});chk(api(A,'POST','admin/sso/allow',{'uids':[r['id']],'on':1})['n']==1,'준비: 김하나 사전 배정')
    # 1. 살아 있는 로그인 + 늦은 답: 안내가 먼저 보였다가 자동으로 들어감
    c1,P=ctx({'sub':'sub-hana','email':'hana@corp.test'});sso(P);P.wait_for_function(READY,timeout=120000)
    SLOW[:]=[9];late(P);P.reload(wait_until='domcontentloaded');P.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=60000);v=view(P)
    chk(not v['hidden'] and v['view']=='wait' and OFFM not in v['msg'],'A1 답이 늦으면 로그인 화면 대신 연결하는 중',v)
    P.wait_for_function(READY,timeout=60000);v=view(P);chk(v['hidden'] and P.evaluate("window.__g.GS.me.lid")=='h1','A2 답이 오면 그대로 들어감(다시 로그인하지 않음)',v)
    c1.close()
    # 2. 로그인 없음 + 통합 로그인 결과: 늦게라도 결과 안내가 보임
    for code,txt in [('cancel','취소'),('wait','관리자에게 연결을 요청')]:
        c,Q=ctx(path='?sso='+code);v=view(Q);chk(v['view']=='wait','B1 먼저 연결하는 중 '+code,v);Q.wait_for_function("t=>document.querySelector('#lg_login .lgmsg').textContent.includes(t)",arg=txt,timeout=60000);v=view(Q)
        chk(v['view']=='login' and OFFM not in v['msg'] and v['sso'],'B2 답이 오면 결과 안내로 바뀌고 회사 계정 단추도 보임 '+code,v);c.close()
    # 3. 입력하던 중: 입력한 글은 그대로, 안내만 사라짐
    SLOW[:]=[14];c,Q=ctx();openf(Q);chk(OFFM in view(Q)['msg'],'C0 직접 연 로그인 화면에는 연결 안내');Q.wait_for_timeout(200);Q.fill('#lgId','maker');Q.fill('#lgPw','Maker-pa');Q.wait_for_function("!document.querySelector('#lg_login .lgmsg').textContent",timeout=60000);v=view(Q)
    chk(Q.input_value('#lgId')=='maker' and Q.input_value('#lgPw')=='Maker-pa' and v['view']=='login' and v['sso'],'C1 입력하던 ID · 비밀번호는 그대로',v)
    Q.fill('#lgPw','Maker-pass-01');Q.click('#lgGo');Q.wait_for_function(READY,timeout=60000);chk(Q.evaluate("window.__g.GS.me.role")=='A','C2 이어서 로그인');c.close()
    # 3-2. GPT L1-01: 입력 중 늦은 답이 와도 초점 · 「로그인 유지」 선택이 그대로
    SLOW[:]=[14];c,Q=ctx();openf(Q);Q.wait_for_timeout(200);Q.click('#lgPw');Q.keyboard.type('Mak');k0=Q.is_checked('#lgKeep');Q.set_checked('#lgKeep',not k0);Q.click('#lgPw');Q.keyboard.press('End');Q.wait_for_function("!document.querySelector('#lg_login .lgmsg').textContent",timeout=60000)
    Q.keyboard.type('er');chk(Q.evaluate("document.activeElement.id")=='lgPw' and Q.input_value('#lgPw')=='Maker' and Q.is_checked('#lgKeep')==(not k0) and view(Q)['sso'],'C3 초점 · 이어 치기 · 로그인 유지 선택 그대로',[Q.evaluate("document.activeElement.id"),Q.input_value('#lgPw')]);c.close()
    # 3-3. GPT L1-02: 다른 사람(김하나)의 로그인이 살아 있어도, 늦은 답을 기다리는 동안 입력하고 누른 계정으로 들어감
    for early in (True,False):
        SLOW[:]=[];c,Q=ctx({'sub':'sub-hana','email':'hana@corp.test'});sso(Q);Q.wait_for_function(READY,timeout=120000)
        SLOW[:]=[];late(Q,14000);Q.reload(wait_until='domcontentloaded');openf(Q)
        Q.wait_for_timeout(200)   # 화면이 뜬 뒤 0.05초에 ID 칸으로 커서를 옮기므로(lgShow) 그 뒤에 입력 — 시험이 그보다 빠르면 비밀번호가 ID 칸에 들어감
        Q.fill('#lgId','maker');Q.fill('#lgPw','Maker-pass-01')
        if not early:Q.wait_for_function("!document.querySelector('#lg_login .lgmsg').textContent",timeout=60000);chk(not view(Q)['hidden'] and not Q.evaluate("!!window.__g.GS.on"),'C4 입력 중이면 살아 있는 다른 로그인으로 들어가지 않음')
        Q.click('#lgGo')
        try:Q.wait_for_function(READY,timeout=90000)
        except Exception:   # 멈췄을 때 원인을 남김
            print('STALL',early,Q.evaluate("({h:document.getElementById('login').hidden,on:window.__g.GS.on,me:(window.__g.GS.me||{}).lid,n:window.__gApiN,msg:document.querySelector('#lg_login .lgmsg').textContent,go:document.getElementById('lgGo').disabled,res:performance.getEntriesByType('resource').filter(e=>/api.g/.test(e.name)).slice(-10).map(e=>[e.name.slice(-34),e.responseStatus,Math.round(e.startTime),Math.round(e.duration)]),now:Math.round(performance.now())})"));raise
        Q.wait_for_timeout(1500);srvme=Q.evaluate("fetch('/api/g/me',{headers:{'X-G':'1'}}).then(r=>r.json()).then(j=>j.me.lid)")
        chk(Q.evaluate("window.__g.GS.me.lid")=='maker' and srvme=='maker' and '관리자 오' in Q.inner_text('#meNm'),'C5 선택한 계정으로 들어감(화면 · 서버 · 이름 같음) — '+('답 오기 전에 누름' if early else '답이 온 뒤에 누름'),[srvme,Q.inner_text('#meNm')]);c.close()
    # 4. 계속 끊김 · 오류 답: 로그인 화면으로 넘어가지 않고 기다림, 시연 · 옛 계정으로 열리지 않음. 직접 열면 안내
    CNT="(()=>{const f=window.fetch,B=%s;window.__ask=[];window.fetch=(u,o)=>{const m=String(u).match(/\\/api\\/g\\/(cfg|me)$/);if(!m)return f(u,o);const n=window.__ask.filter(x=>x[0]===m[1]).length;window.__ask.push([m[1],Math.round(performance.now())]);const b=B[m[1]]||[];const k=n<b.length?b[n]:b.all||0;if(k===-1)return Promise.reject(new TypeError('net'));if(k)return Promise.resolve(new Response('{}',{status:k,headers:{'content-type':'application/json'}}));return f(u,o);};})()"
    def bad(p,js):p.add_init_script(CNT%js)
    for k,nm in [(-1,'끊김'),(500,'오류 답')]:
        SLOW[:]=[];c,Q=ctx();bad(Q,"{cfg:Object.assign([],{all:%d})}"%k);Q.reload(wait_until='domcontentloaded');Q.wait_for_timeout(5000);v=view(Q);n=Q.evaluate('window.__ask.length');chk(v['view']=='wait' and not Q.evaluate("!!window.__g.GS.on") and 3<=n<=6,'D1 계속 '+nm+'이면 연결하는 중 그대로 · 간격을 늘려 다시 물음',[v,n])
        openf(Q);v=view(Q);chk(OFFM in v['msg'],'D2 직접 열면 연결 안내 '+nm,v);Q.fill('#lgId','maker');Q.fill('#lgPw','Maker-pass-01');Q.click('#lgGo');Q.wait_for_timeout(1500);v=view(Q);chk(v['view']=='login' and OFFM in v['msg'] and not Q.evaluate("!!window.__g.GS.on") and not Q.evaluate("document.getElementById('lgGo').disabled"),'D3 연결이 없으면 단추는 풀리고 안내 '+nm,v);c.close()
    # 4-2. 로그인이 살아 있는데 처음 몇 번이 끊기거나 503 · 429: 로그인 화면 없이 들어감(Ground에서 알려 준 경우)
    for js,nm in [("{cfg:[-1,-1]}",'cfg 끊김 2번'),("{cfg:[503]}",'cfg 503'),("{me:[503,503]}",'me 503 2번'),("{me:[-1]}",'me 끊김'),("{cfg:[429],me:[429]}",'429')]:
        SLOW[:]=[];c,Q=ctx({'sub':'sub-hana','email':'hana@corp.test'});sso(Q);Q.wait_for_function(READY,timeout=120000)
        bad(Q,js);Q.add_init_script("window.__saw=0;new MutationObserver(()=>{const l=document.getElementById('login'),f=document.getElementById('lg_login');if(l&&f&&!l.hidden&&!f.hidden)window.__saw=1;}).observe(document,{subtree:true,attributes:true,childList:true})")
        Q.reload(wait_until='domcontentloaded');Q.wait_for_function(READY,timeout=60000);chk(Q.evaluate("window.__g.GS.me.lid")=='h1' and not Q.evaluate('window.__saw'),'G1 살아 있는 로그인은 로그인 화면 없이 들어감 — '+nm,Q.evaluate('window.__ask'));c.close()
    # cfg가 먼저 도착한 뒤 me를 기다리면서 폼을 열고 입력한 경우
    SLOW[:]=[];c,Q=ctx({'sub':'sub-hana','email':'hana@corp.test'});sso(Q);Q.wait_for_function(READY,timeout=60000)
    Q.add_init_script('''(()=>{const f=window.fetch;window.fetch=(u,o)=>String(u).endsWith('/api/g/me')?
      new Promise(r=>{window.resumeMe=()=>r(f(u,o))}):f(u,o)})()''')
    Q.reload(wait_until='domcontentloaded');openf(Q);Q.fill('#lgId','tester')
    Q.evaluate('window.resumeMe()');Q.wait_for_function('window.__g.GS.boot && !window.__gApiN',timeout=10000)
    Q.wait_for_function("!document.querySelector('#lg_login .lgmsg').textContent",timeout=5000)
    chk(not view(Q)['hidden'] and not Q.evaluate('!!window.__g.GS.on') and Q.input_value('#lgId')=='tester','G5 me 대기 중 직접 입력한 폼 유지');c.close()
    # 성공 헤더 뒤에 본문 수신이 중단되면 각각 한 번 더 확인
    c,Q=ctx();bad(Q,"{cfg:[200],me:[200]}");Q.reload(wait_until='domcontentloaded')
    Q.wait_for_selector('#lg_login:not([hidden])',timeout=8000)
    chk(Q.evaluate("window.__ask.map(x=>x[0]).join(',')")== 'cfg,cfg,me,me' and view(Q)['view']=='login','G6 불완전한 성공 응답 재시도');c.close()
    # 4-3. 로그인이 없으면(401) 바로 로그인 화면, 창을 다시 보면 바로 다시 물음
    c,Q=ctx();bad(Q,"{}");Q.reload(wait_until='domcontentloaded');Q.wait_for_selector('#lg_login:not([hidden])',timeout=8000);chk(Q.evaluate("window.__ask.filter(x=>x[0]==='me').length")==1,'G2 401이면 한 번만 묻고 로그인 화면');c.close()
    c,Q=ctx();bad(Q,"{cfg:[-1,-1,-1,-1,-1]}");Q.reload(wait_until='domcontentloaded');Q.wait_for_function("window.__ask.length>=5",timeout=30000);Q.wait_for_timeout(200);t0=time.time();Q.evaluate("window.dispatchEvent(new Event('online'))");Q.wait_for_selector('#lg_login:not([hidden])',timeout=8000);chk(time.time()-t0<3,'G3 인터넷이 돌아오면 바로 다시 물음',time.time()-t0);c.close()
    for w,l in [(390,'ko'),(1440,'en')]:
        c,Q=ctx(w=w,h=844,lang=l);bad(Q,"{cfg:Object.assign([],{all:-1})}");Q.reload(wait_until='domcontentloaded');Q.wait_for_selector('#lgWaitGo',timeout=30000);t=Q.inner_text('#lg_wait');chk(Q.evaluate('document.documentElement.scrollWidth<=innerWidth') and (l=='ko' or not KO.search(t)),'G4 연결 화면 '+l+' '+str(w),t);Q.screenshot(path=f'/tmp/lgwait_{l}.png');c.close()
    # 5. 빠른 답: 전과 같음
    SLOW[:]=[];c,Q=ctx(path='?sso=cancel');v=view(Q);chk('취소' in v['msg'] and OFFM not in v['msg'],'E1 빠른 답이면 바로 결과 안내',v);c.close()
    # 6. Garrula도 같은 로그인 화면
    SLOW[:]=[9];c,Q=ctx(path='garrula/?sso=cancel');Q.wait_for_function("document.querySelector('#lg_login .lgmsg').textContent.includes('취소')",timeout=60000);chk(view(Q)['view']=='login','F1 Garrula: 늦은 답 뒤 결과 안내');c.close()
    chk(not E,'화면 오류 없음',E);b.close()
finally:srv.kill()
print('\n%d건 실패'%len(F) if F else '\n모두 통과');sys.exit(1 if F else 0)
