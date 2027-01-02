# 3.150.0 E9 ④ 회사 통합 로그인 1단계 — 화면: 로그인 화면 단추 · 가상 IdP 왕복 · 연결 대기 안내 · 관리자 연결 관리 · 2단계 인증 화면 · 취소 · Garrula · 시연 · 영어 · 휴대폰
#   가상 IdP는 시험 서버(gsrv.mjs, G_SSO_FAKE=1) 안에 있고, 브라우저가 https://idp.test/… 로 가는 요청은 여기서 가로채 콜백으로 돌려보냄. 실제 IdP · 실제 계정 없음.
import base64,hashlib,hmac,json,os,re,struct,subprocess,sys,time,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8843;URL=f'http://localhost:{PORT}/'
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
    WHO={}   # 문맥마다 가상 IdP가 돌려줄 사람(claims) 또는 오류
    def ctx(who=None,w=1440,h=900,lang=None,path=''):
        c=b.new_context(viewport={'width':w,'height':h})
        if lang:c.add_init_script("if(!sessionStorage.getItem('t243')){sessionStorage.setItem('t243','1');localStorage.setItem('sdLang','%s')}"%lang)
        def idp(route):   # Playwright는 넘겨진(302) 요청을 다시 가로채지 않으므로, start 응답을 받아 가상 IdP 단계를 여기서 대신하고 콜백으로 보냄(쿠키는 서버가 준 그대로)
            r=route.fetch(max_redirects=0);loc=r.headers.get('location','');sc='\n'.join(h['value'] for h in r.headers_array if h['name'].lower()=='set-cookie')
            if not loc.startswith('https://idp.test/'):return route.fulfill(status=r.status,headers=dict({'location':loc},**({'set-cookie':sc} if sc else {})))
            q=urllib.parse.parse_qs(urllib.parse.urlparse(loc).query);st=WHO.get(c)
            if isinstance(st,str):to=q['redirect_uri'][0]+'?'+urllib.parse.urlencode({'error':st,'state':q['state'][0]})
            else:to=q['redirect_uri'][0]+'?'+urllib.parse.urlencode(json.loads(urllib.request.urlopen(URL+'__idp/authorize?'+urllib.parse.urlencode({'u':loc,'c':json.dumps(st or {})})).read()))
            route.fulfill(status=302,headers={'location':to,'set-cookie':sc})
        c.route(re.compile(r'/api/g/sso/start'),idp);c.route(re.compile(r'https://.*'),lambda r:r.abort())
        WHO[c]=who;p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));p.goto(URL+path,wait_until='domcontentloaded')
        p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000);return c,p
    view=lambda p:p.evaluate("({hidden:document.getElementById('login').hidden,view:['setup','login','change','forgot','issued','sso2'].find(k=>!document.getElementById('lg_'+k).hidden)||'',msg:[...document.querySelectorAll('#login section:not([hidden]) .lgmsg')].map(x=>x.textContent).join(''),q:location.search,path:location.pathname,sso:!document.getElementById('lgSso').hidden,btn:document.getElementById('lgSso').textContent})")
    READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && !window.__gApiN"
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    def sso(p):   # 단추 → 가상 IdP → 콜백 → 화면
        with p.expect_navigation(url=re.compile(r'^http://localhost:%d/(garrula/)?(\?.*)?$'%PORT),timeout=60000):p.click('#lgSso')
        p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000);p.wait_for_timeout(300)
    # 준비: 첫 관리자 · 직원 3명
    cA,A=ctx();r=api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'});chk(r['ok'],'준비: 첫 관리자')
    U={}
    for lid,nm,em in [('h1','김하나','hana@corp.test'),('d2','이두리','duri@corp.test'),('s3','박세나','sena@corp.test')]:
        r=api(A,'POST','admin/users',{'lid':lid,'nm':nm,'dept':'경영지원팀','role':'E','email':em});U[lid]=dict(id=r['id'],tmp=r['tmp'],nm=nm,em=em)
    chk(api(A,'POST','admin/sso/allow',{'uids':[U['h1']['id']],'on':1})['n']==1,'준비: 김하나 사전 배정')
    A.reload();A.wait_for_function(READY,timeout=120000)
    # 1. 로그인 화면 단추
    c1,P=ctx({'sub':'sub-hana','email':'hana@corp.test'});v=view(P)
    chk(v['view']=='login' and v['sso'] and v['btn']=='회사 계정으로 로그인' and P.evaluate("window.__g.GS.cfg.sso")==1,'A1 로그인 화면에 「회사 계정으로 로그인」 단추(통합 로그인이 켜진 사이트)',v)
    bx=P.evaluate("(()=>{const a=document.getElementById('lgSso').getBoundingClientRect(),g=document.getElementById('lgGo').getBoundingClientRect();return [Math.round(a.width),Math.round(g.width),a.top>g.bottom,a.height]})()");chk(abs(bx[0]-bx[1])<=2 and bx[2] and bx[3]>=40,'A2 단추 폭 · 위치(로그인 단추 아래, 같은 폭)',bx)
    # 2. 사전 배정된 직원: 왕복 뒤 바로 들어감
    sso(P);P.wait_for_function(READY,timeout=120000);me=P.evaluate("window.__g.GS.me");v=view(P)
    chk(v['hidden'] and me['lid']=='h1' and me['must_change']==0 and v['q']=='' and v['path']=='/','B1 회사 계정 로그인 → 연결 + 바로 사용(임시 비밀번호 변경 화면 없이, 주소에 흔적 없음)',[me.get('lid'),v])
    P.reload();P.wait_for_function(READY,timeout=120000);chk(view(P)['hidden'],'B2 새로 고침해도 로그인 유지')
    cks=c1.cookies();gs=[x for x in cks if x['name']=='gs'][0];chk(gs['httpOnly'] and gs['secure'] and gs['expires']==-1 and not [x for x in cks if x['name'].startswith('gsso_') and x['name']!='gsso_b'],'B3 세션 쿠키는 브라우저를 닫으면 사라짐 · 시도 쿠키 정리',[x['name'] for x in cks])
    # 3. 사전 배정이 없는 직원: 안내 + 관리자 확인
    c2,D=ctx({'sub':'sub-duri','email':'duri@corp.test'});sso(D);v=view(D)
    chk(v['view']=='login' and '관리자에게 연결을 요청' in v['msg'] and v['q']=='' and not D.evaluate("!!window.__g.GS.on"),'C1 연결되지 않은 사람: 로그인 화면으로 돌아와 안내',v)
    A.click('#meBtn');A.click('#meAcct');A.click('#tmTab [data-v="users"]');A.wait_for_selector('#usTbl [data-se]',timeout=20000);A.wait_for_selector('#usSsoBox:not([hidden]) #ssoOpen',timeout=10000);A.wait_for_function("document.getElementById('ssoSum').textContent.length>0");sm=A.inner_text('#ssoSum')
    chk('연결 1명' in sm and '요청 1건' in sm,'C2 설정 → 사용자 · 권한에 「회사 통합 로그인」 칸(연결 · 요청 · 사전 배정 수)',sm)
    A.click('#ssoOpen');A.wait_for_selector('.ssodlg [data-ssook]',timeout=10000);t=A.inner_text('#mgDc');sel=A.evaluate("document.querySelector('.ssodlg .ssosel').selectedOptions[0].textContent")
    chk('duri@corp.test' in t and '…b-duri' in t and '사전 배정 없음' in t and '이두리' in sel and '김하나' in t and '사전 배정' in t,'C3 연결 관리 창: 요청(전자우편 · 번호 끝 · 사유 · 후보 직원) · 연결된 직원',t[:300])
    chk('https://idp.test/t1' in t,'C3a 요청 시점의 발급자 표시')
    chk('퇴직 발령을 처리' in A.inner_text('#ssoOut') and '12시간' in A.inner_text('#ssoOut'),'C3b 연결 관리 창: 퇴직 안내')
    # 3.150.3 연결 관리 창의 안내 3가지 · 100명씩 더 보기 — 서버 응답을 꾸민 별도 브라우저에서(실제 자료는 건드리지 않음)
    FAKE=json.dumps({'ok':True,'on':1,'mfa':0,'more':1,'lim':{'day':3,'week':9},'reqMax':1,'pre':[],'reqs':[{'id':'e'*64,'iss':'https://idp.test/t1','sub6':'abcdef','email':'full@corp.test','t':1,'cand':'','n':0,'unv':0}],'links':[{'uid':'x%d'%i,'lid':'L%d'%i,'nm':'N%d'%i,'dept':'','sub6':'abcdef','t':1,'how':'pre','half':0,'gone':0} for i in range(230)]})
    def fake(lang):
        c2=b.new_context(viewport={'width':1440,'height':900});c2.add_cookies([dict(x) for x in cA.cookies()]);c2.route(re.compile(r'https://.*'),lambda r:r.abort())
        if lang:c2.add_init_script("localStorage.setItem('sdLang','%s')"%lang)
        A2=c2.new_page();A2.on('pageerror',lambda e:E.append(str(e)[:300]));A2.route(re.compile(r'/api/g/admin/sso$'),lambda r:r.fulfill(status=200,content_type='application/json',body=FAKE) if r.request.method=='GET' else r.continue_())
        A2.goto(URL);A2.wait_for_function(READY,timeout=120000);A2.click('#meBtn');A2.click('#meAcct');A2.click('#tmTab [data-v="users"]');A2.wait_for_selector('#usSsoBox:not([hidden]) #ssoOpen',timeout=20000);A2.click('#ssoOpen');A2.wait_for_selector('.ssodlg #ssoMoreL',timeout=10000);A2.wait_for_timeout(400)
        r=A2.evaluate("({more:(document.querySelector('.ssodlg #ssoMore')||{}).textContent||'',lim:(document.querySelector('.ssodlg #ssoLim')||{}).textContent||'',rows:document.querySelectorAll('.ssodlg [data-ssoun]').length,btn:document.querySelector('.ssodlg #ssoMoreL').textContent,full:(document.querySelector('.ssodlg #ssoFull')||{}).textContent||''})")
        A2.click('#ssoMoreL');A2.wait_for_timeout(300);r['rows2']=A2.locator('.ssodlg [data-ssoun]').count();A2.click('#ssoMoreL');A2.wait_for_timeout(300);r['rows3']=A2.locator('.ssodlg [data-ssoun]').count();r['btn3']=A2.locator('.ssodlg #ssoMoreL').count();c2.close();return r
    r=fake('')
    chk('6,000' in r['more'] and '오늘 3회' in r['lim'] and '최근 7일 9회' in r['lim'] and r['rows']==100 and r['rows2']==200 and r['rows3']==230 and r['btn3']==0 and '100 / 230' in r['btn'] and '접수 한도' in r['full'],'C3b 연결 관리 창: 기록 잘림 안내 · 한도 초과 횟수 · 요청 가득 참 안내 · 연결된 직원 100명씩 더 보기',r)
    r=fake('en');ko=re.compile('[가-힣]')
    chk(r['more'] and r['lim'] and r['full'] and not ko.search(r['more']+r['lim']+r['full']+r['btn']) and r['rows3']==230,'C3c 영어: 같은 안내 3가지 · 더 보기 단추에 한국어 없음',r)
    A.screenshot(path='/tmp/sso_admin_ko.png')
    ov=A.evaluate("(()=>{const d=document.querySelector('#mgDlg .mgdb').getBoundingClientRect();return [Math.round(d.width),d.right<=innerWidth+1,[...document.querySelectorAll('.ssodlg button')].every(b=>b.getBoundingClientRect().height<40)]})()");chk(ov[1] and ov[2],'C4 창이 화면 안 · 단추 글자 줄바꿈 없음',ov)
    A.click('.ssodlg [data-ssook]');A.wait_for_selector('#cfm:not([hidden])');q=A.inner_text('#cfmMsg');A.click('#cfmOk');A.wait_for_function("document.getElementById('ssoMsg').textContent.includes('연결했습니다')",timeout=10000)
    chk('duri@corp.test' in q and '이두리' in q and '본인이 맞는지' in q and A.locator('.ssodlg [data-ssook]').count()==0 and A.locator('.ssodlg [data-ssoun]').count()==2,'C5 승인(확인 창) → 요청이 사라지고 연결 2명',q)
    sso(D);D.wait_for_function(READY,timeout=120000);chk(D.evaluate("window.__g.GS.me.lid")=='d2','C6 승인 후 다시 누르면 로그인')
    # 4. 연결 해제 → 그 직원의 화면은 로그인 화면으로
    A.click('.ssodlg tr:has-text("이두리") [data-ssoun]');A.wait_for_selector('#cfm:not([hidden])');A.click('#cfmOk');A.wait_for_function("document.getElementById('ssoMsg').textContent.includes('해제했습니다')",timeout=10000)
    st=api(D,'GET','me')['status'];chk(st==401 and A.locator('.ssodlg [data-ssoun]').count()==1,'D1 연결 해제 → 그 직원의 세션 종료(401)',st)
    A.select_option('#ssoPreSel',label=A.evaluate("[...document.querySelectorAll('#ssoPreSel option')].find(o=>o.textContent.includes('박세나')).textContent"));A.click('#ssoPreAdd');A.wait_for_function("document.getElementById('ssoMsg').textContent.includes('사전 배정했습니다')",timeout=10000)
    chk(A.locator('.ssochip').count()==1 and '박세나' in A.inner_text('.ssochips'),'D2 사전 배정 추가(칩)');A.click('.ssochip button');A.wait_for_function("document.querySelectorAll('.ssochip').length===0",timeout=10000);chk(True,'D3 사전 배정 취소')
    A.click('#ssoPreAll') if A.locator('#ssoPreAll').count() else None;A.wait_for_selector('#cfm:not([hidden])');A.click('#cfmOk');A.wait_for_function("document.querySelectorAll('.ssochip').length>=2",timeout=10000);chk(A.locator('.ssochip').count()>=2,'D4 전자우편이 있는 직원 모두 허용')
    A.click('#mgDx')
    # 5. 2단계 인증이 켜진 직원
    c3,S=ctx({'sub':'sub-sena','email':'sena@corp.test'});S.fill('#lgId','s3');S.fill('#lgPw',U['s3']['tmp']);S.click('#lgGo');S.wait_for_selector('#lg_change:not([hidden])',timeout=20000);S.fill('#lgChP1','Sena-pass-2026');S.fill('#lgChP2','Sena-pass-2026');S.click('#lgChGo');S.wait_for_function(READY,timeout=120000)
    r=api(S,'POST','tfa/setup',{'pw':'Sena-pass-2026'});sec=r['sec'];r=api(S,'POST','tfa/on',{'code':totp(sec)});chk(r['ok'],'준비: 박세나 2단계 인증 켬');api(S,'POST','logout');S.goto(URL);S.wait_for_selector('#lg_login:not([hidden])',timeout=60000)
    sso(S);v=view(S);chk(v['view']=='sso2' and v['q']=='' and not S.evaluate("!!window.__g.GS.on") and api(S,'GET','me')['status']==401,'E1 2단계 인증이 켜진 직원: 코드 입력 화면(아직 로그인 아님)',v)
    S.screenshot(path='/tmp/sso_2fa_ko.png')
    S.fill('#lgS2','000000');S.click('#lgS2Go');S.wait_for_function("document.querySelector('#lg_sso2 .lgmsg').textContent.includes('일치하지')",timeout=10000);chk(view(S)['view']=='sso2','E2 틀린 코드: 안내하고 그대로')
    time.sleep(max(0,31-(time.time()%30)) if time.time()%30>25 else 0);code=totp(sec,1) if False else totp(sec)
    S.fill('#lgS2',code);S.click('#lgS2Go')
    try:S.wait_for_function(READY,timeout=20000)
    except Exception:
        time.sleep(31);S.fill('#lgS2',totp(sec));S.click('#lgS2Go');S.wait_for_function(READY,timeout=60000)
    chk(S.evaluate("window.__g.GS.me.lid")=='s3','E3 맞는 코드 → 로그인')
    api(S,'POST','logout');S.goto(URL);S.wait_for_selector('#lg_login:not([hidden])',timeout=60000);sso(S);S.click('#lgS2X');S.wait_for_selector('#lg_login:not([hidden])',timeout=10000);v=view(S)
    chk('취소' in v['msg'] and api(S,'GET','me')['status']==401 and api(S,'POST','sso/tf',{'code':'123456'}).get('gone')==1,'E4 2단계 인증 화면에서 취소 → 로그인 화면, 그 확인은 끝',v)
    # 6. IdP에서 취소 · 오류
    c4,X=ctx('access_denied');sso(X);v=view(X);chk(v['view']=='login' and v['msg']=='로그인이 취소되었습니다.' and v['q']=='','F1 회사 계정 화면에서 취소 → 안내',v)
    WHO[c4]='server_error';sso(X);v=view(X);chk('로그인하지 못했습니다' in v['msg'],'F2 회사 계정 쪽 오류 → 안내',v)
    WHO[c4]={'sub':'sub-x','email':'x@other.test'};sso(X);v=view(X);chk('로그인하지 못했습니다' in v['msg'] and v['view']=='login','F3 허용 도메인 밖 → 안내(사유는 화면에 드러내지 않음)',v)
    X.goto(URL+'?sso=full');X.wait_for_selector('#lg_login:not([hidden])',timeout=60000);v=view(X);chk('접수할 수 없습니다' in v['msg'] and '연결을 요청' not in v['msg'] and v['q']=='','F3a 연결 요청이 접수 한도에 도달을 때: 「접수할 수 없음」 안내(승인 대기 안내가 아님)',v)
    X.goto(URL+'?sso=%3Cimg%20src%3Dx%3E');X.wait_for_selector('#lg_login:not([hidden])',timeout=60000);v=view(X);chk(v['msg']=='' and v['q']=='','F4 주소의 sso 값은 정해진 것만 받음',v)
    # 7. Garrula 단독 앱
    c5,G=ctx({'sub':'sub-hana','email':'hana@corp.test'},path='garrula/');v=view(G);chk(v['sso'],'G1 Garrula 로그인 화면에도 단추');sso(G);G.wait_for_function(READY,timeout=120000);chk(G.evaluate("location.pathname")=='/garrula/' and G.evaluate("window.__g.GS.me.lid")=='h1','G2 Garrula에서 시작하면 Garrula로 돌아와 로그인')
    # 8. 시연
    c6,V=ctx(path='?demo=vela');V.wait_for_function("document.getElementById('login').hidden && window.SD_DEMO===1 && window.__g?.GS?.on",timeout=180000);chk(V.evaluate("window.__g.GS.cfg.sso")==0 and V.evaluate("document.getElementById('lgSso').hidden"),'H1 시연 모드: 서버 사본이 뜨고 통합 로그인은 꺼짐')
    # 9. 영어
    c7,N=ctx({'sub':'sub-new','email':'new@corp.test'},lang='en');N.wait_for_timeout(500);v=view(N);chk(v['btn']=='Sign in with company account','I1 영어: 단추',v['btn'])
    sso(N);N.wait_for_timeout(600);t=N.inner_text('#lg_login');chk(not KO.search(t) and 'administrator' in t,'I2 영어: 연결 대기 안내에 한국어 없음',[x for x in t.split('\n') if KO.search(x)][:5])
    WHO[c7]={'sub':'sub-sena','email':'sena@corp.test'};sso(N);N.wait_for_timeout(600);t=N.inner_text('#lg_sso2');chk(view(N)['view']=='sso2' and not KO.search(t),'I3 영어: 2단계 인증 화면에 한국어 없음',[x for x in t.split('\n') if KO.search(x)][:5]);N.click('#lgS2X')
    cE=b.new_context(viewport={'width':1440,'height':900});cE.add_cookies([dict(x) for x in cA.cookies()]);cE.add_init_script("localStorage.setItem('sdLang','en')");cE.route(re.compile(r'https://.*'),lambda r:r.abort());AE=cE.new_page();AE.on('pageerror',lambda e:E.append(str(e)[:300]));AE.goto(URL);AE.wait_for_function(READY,timeout=120000)
    AE.click('#meBtn');AE.click('#meAcct');AE.click('#tmTab [data-v="users"]');AE.wait_for_selector('#usSsoBox:not([hidden]) #ssoOpen',timeout=20000);AE.wait_for_function("document.getElementById('ssoSum').textContent.length>0");AE.wait_for_timeout(400);bt=AE.inner_text('#usSsoBox');AE.click('#ssoOpen');AE.wait_for_selector('.ssodlg',timeout=10000);AE.wait_for_timeout(600)
    t=AE.evaluate("(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#mgDlg .mgdb'),4);let n;while(n=w.nextNode()){const e=n.parentElement;if(e.closest('td.l,option,.ssochip'))continue;const s=n.data.trim();if(/[가-힣]/.test(s))o.push(s)}return o})()")
    chk(not KO.search(bt) and not t and 'Link requests' in AE.inner_text('#mgDc'),'I4 영어: 관리자 칸 · 연결 관리 창에 한국어 없음(이름 · 부서 제외)',[bt[:80],t[:6]]);AE.screenshot(path='/tmp/sso_admin_en.png')
    AE.click('.ssodlg [data-ssono]');AE.wait_for_selector('#cfm:not([hidden])');q=AE.inner_text('#cfmMsg');AE.click('#cfmNo') if AE.locator('#cfmNo').count() else AE.keyboard.press('Escape');chk(not KO.search(q),'I5 영어: 확인 창',q)
    # 9-2. 3.150.6 퇴직 안내: 발령 등록 칸 · 체크리스트(퇴직) · 연결 관리 창 — 한 · 영, PC · 휴대폰
    for lang,w,h in (('ko',1440,900),('en',390,844)):
        cR=b.new_context(viewport={'width':w,'height':h});cR.add_cookies([dict(x) for x in cA.cookies()]);cR.add_init_script("localStorage.setItem('sdLang','%s')"%lang);cR.route(re.compile(r'https://.*'),lambda r:r.abort());R=cR.new_page();R.on('pageerror',lambda e:E.append(str(e)[:300]));R.goto(URL);R.wait_for_function(READY,timeout=120000)
        R.evaluate("go('hrm')");R.wait_for_selector('#hmRows .hmrow',timeout=30000);R.click('#hmRows .hmrow:has-text("이두리")');R.wait_for_selector('[data-hm="mk"][data-v="out"]',timeout=20000);n0=R.locator('.hmsso').count()
        R.click('[data-hm="mk"][data-v="out"]');R.wait_for_selector('.hmsso',timeout=5000);t1=R.inner_text('.hmsso');R.wait_for_selector('[data-hm="cktab"][data-v="out"]',timeout=10000);R.click('[data-hm="cktab"][data-v="out"]');R.wait_for_selector('#hmCkSec .hmsso',timeout=5000);t2=R.inner_text('#hmCkSec .hmsso');wd=R.evaluate("[document.documentElement.scrollWidth<=innerWidth+1,[...document.querySelectorAll('.hmsso')].every(x=>x.getBoundingClientRect().right<=innerWidth)]")
        chk(n0==0 and all(wd) and (('이 발령으로 중지되지 않습니다' in t1 and '중지했는지 확인' in t2) if lang=='ko' else ('does not suspend' in t1 and 'also been suspended' in t2 and not KO.search(t1+t2))),'I6 퇴직 안내('+lang+' · '+str(w)+'): 퇴직을 선택할 때와 퇴직 체크리스트에만 표시 · 화면 안',[n0,t1,t2,wd]);R.screenshot(path='/tmp/sso_out_%s.png'%lang);cR.close()
    to=AE.inner_text('#ssoOut') if AE.locator('#ssoOut').count() else '';chk('12 hours' in to and not KO.search(to),'I7 연결 관리 창: 퇴직 안내(영어)',to)
    # 10. 휴대폰
    c8,M=ctx(w=390,h=800);ov=M.evaluate("(()=>{const a=document.getElementById('lgSso').getBoundingClientRect();return [a.left>=0,a.right<=innerWidth,document.documentElement.scrollWidth<=innerWidth+1,a.height]})()");chk(all(ov[:3]) and ov[3]>=40,'J1 휴대폰: 단추가 화면 안',ov);M.screenshot(path='/tmp/sso_login_m.png')
    chk(not E,'K1 화면 오류 0',E[:3])
    b.close()
finally:srv.terminate();srv.wait()
print('\n== shot243:','모두 통과 []' if not F else F);sys.exit(int(bool(F)))
