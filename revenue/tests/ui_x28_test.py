"""Liberaura Revenue v0.24.0 화면 시험 — 시연용 로그인 · 공통 틀(머리글 · 메뉴 줄 · 색)
python3 tests/ui_x28_test.py  (ASOF 기본 2026-12-05)"""
import os,sys,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.environ.get('RAS_DIST') or os.path.abspath(os.path.join(HERE,'..','dist'));ASOF=os.environ.get('ASOF','2026-12-05')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=DIST));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start()
B=f'http://127.0.0.1:{srv.server_address[1]}/index.html';fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m,flush=True)
    if not c:fails.append(m)
RDY="window.UI&&UI.A.D&&document.querySelector('#pg h1')";LG="window.UI&&UI.A.D&&!document.getElementById('login').hidden&&!document.getElementById('lgGo').disabled"
with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def ctx(w=1440,h=900):
        cx=b.new_context(viewport={'width':w,'height':h});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());return cx
    def page(cx):
        g=cx.new_page();g.on('pageerror',lambda e:errs.append(str(e)));return g
    # 1 언제 나오는가
    cx=ctx();g=page(cx);g.goto(B);g.wait_for_function(LG,timeout=90000);ok(True,'1 처음 여는 브라우저 → 로그인 화면')
    ok(g.evaluate("document.querySelector('header.top').inert&&document.querySelector('#pg').inert&&getComputedStyle(document.body).overflow==='hidden'"),'1 뒤쪽 화면은 누를 수 없음')
    ok(g.evaluate("document.querySelectorAll('#login input').length")==0,'1 ID · 비밀번호 칸 없음(비밀번호를 확인하지 않으므로)')
    ok(g.evaluate("[...document.querySelectorAll('.lg-u button')].every(x=>!x.disabled&&x.querySelector('b').innerText.length>1)")and g.locator('.lg-u button').count()==8,'1 시연 계정 8개')
    # 2 계정으로 들어가기 · 역할
    g.click('.lg-u button[data-id=w5]');g.wait_for_timeout(500);r=g.evaluate("({h:document.getElementById('login').hidden,me:UI.A.S.me,u:location.hash,m:document.querySelectorAll('.mods a').length,i:document.querySelector('#pg').inert,t:document.querySelector('#toast').hidden})")
    ok(r=={'h':True,'me':'w5','u':'#/dsr-my','m':1,'i':False,'t':True},f'2 판매 담당으로 들어감 {r}')
    g.reload();g.wait_for_function(RDY,timeout=90000);ok(g.evaluate("document.getElementById('login').hidden&&UI.A.S.me==='w5'"),'2 새로 고침 → 다시 묻지 않고 사용자 그대로')
    g2=page(cx);g2.goto(B+'#/st-age');g2.wait_for_function(RDY,timeout=90000);ok(g2.evaluate("document.getElementById('login').hidden"),'2 같은 브라우저의 다른 탭 → 묻지 않음');g2.close()
    # 3 로그아웃
    g.evaluate("UI.ACT.who()");g.wait_for_timeout(200);g.click('#sheet [data-act=logout]');g.wait_for_timeout(300);ok(g.evaluate("!document.getElementById('login').hidden&&document.getElementById('sheet').hidden&&localStorage.getItem('sdr-login')===null"),'3 로그아웃 → 로그인 화면')
    n0=g.evaluate("UI.A.S.log.length");g.click('.lg-u button[data-id=u1]');g.wait_for_timeout(500);ok(g.evaluate("UI.A.S.me")=='u1' and g.evaluate("location.hash")=='#/dash' and g.evaluate("UI.A.S.log.length")==n0,'3 다른 계정으로 다시 들어감 · 처리 기록은 그대로')
    # 4 지난날 표시는 다시 물음 · 날짜 지정 · 시연 경로 주소는 건너뜀
    g.evaluate("localStorage.setItem('sdr-login','2020-1-1')");g.reload();g.wait_for_function(LG,timeout=90000);ok(True,'4 날짜가 바뀌면 다시 표시')
    for q in ('?asof='+ASOF,'?tour=dsr'):
        c2=ctx();h=page(c2);h.goto(B+q);h.wait_for_function(RDY,timeout=90000);h.wait_for_timeout(300);ok(h.evaluate("document.getElementById('login').hidden&&!document.querySelector('#pg').inert"),f'4 {q} 주소는 로그인 화면 없이 열림');c2.close()
    # 5 주소에 적힌 화면으로 · 시연 경로 · 영어
    c3=ctx();h=page(c3);h.goto(B+'?asof='+ASOF+'&login=1#/st-age');h.wait_for_function(LG,timeout=90000);h.click('#lgGo');h.wait_for_timeout(400);ok(h.evaluate("location.hash")=='#/st-age' and 'login' not in h.evaluate("location.search"),'5 바로 시작 → 주소의 화면으로')
    h.evaluate("UI.ACT.logout()");h.wait_for_timeout(200);h.click('[data-act=loginTour]');h.wait_for_timeout(500);ok(h.evaluate("UI.tourOn()&&document.getElementById('login').hidden"),'5 시연 경로 따라가기')
    h.evaluate("UI.ACT.logout()");h.wait_for_timeout(200);ok(not h.evaluate("UI.tourOn()"),'5 로그아웃하면 시연 경로도 끝남')
    h.click('[data-lg=en]');h.wait_for_function(LG+"&&document.documentElement.lang==='en'",timeout=90000);h.wait_for_timeout(300);x=h.evaluate("(document.getElementById('login').innerText.replace('한국어','').match(/[가-힣]+/g)||[])");ok(not x,f'5 영어 로그인 화면에 한국어 없음 {x[:4]}');c3.close()
    # 6 크기별: 로그인 화면 · 머리글 겹침과 넘침
    for lg in ('ko','en'):
        for w,hh in ((1920,1000),(1600,900),(1440,900),(1366,700),(1100,800),(900,700),(820,1100),(390,844),(360,640)):
            c4=ctx(w,hh);h=page(c4);h.goto(B+f'?asof={ASOF}&login=1&lang={lg}');h.wait_for_function(LG,timeout=90000);h.wait_for_timeout(150)
            z=h.evaluate("""(()=>{const L=document.getElementById('login'),bad=[];for(const e of L.querySelectorAll('.lg-r button')){if(e.scrollWidth>e.clientWidth+1)bad.push(e.innerText.slice(0,14));}const g=document.getElementById('lgGo');g.scrollIntoView();const r=g.getBoundingClientRect();return [L.scrollWidth-L.clientWidth,bad,r.bottom<=innerHeight+1&&r.right<=innerWidth];})()""")
            ok(z[0]<=0 and not z[1] and z[2],f'6 {lg} {w} 로그인 화면 넘침 없음 {z}')
            h.click('#lgGo');h.wait_for_timeout(250);bad=[]
            for pgk in ('dash','st-rec','close'):
                h.evaluate("k=>location.hash='#/'+k",pgk);h.wait_for_timeout(250)
                y=h.evaluate("""(()=>{const V=[...document.querySelectorAll('header.top .brand,header.top .helpb,header.top .who,header.top .lang,.mods,#mnav .subs,#mnav .find,#mnav .asof')].filter(e=>e.offsetParent&&e.offsetWidth).map(e=>[e.className||e.id,e.getBoundingClientRect()]),o=[];
                  for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const a=V[i][1],b=V[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push(V[i][0]+'×'+V[j][0]);}
                  const m=document.querySelector('.mods a.on').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,o,m.left>=0&&m.right<=innerWidth+1];})()""")
                if y[0]>0 or y[1] or not y[2]:bad.append([pgk,y])
            ok(not bad,f'6 {lg} {w} 머리글 · 메뉴 겹침 없음 {bad[:2]}');c4.close()
    # 7 넓은 화면은 메뉴가 머리글과 한 줄 · 내려도 보임 · 정산 세부 메뉴
    c5=ctx();h=page(c5);h.goto(B+'?asof='+ASOF+'#/st-rec');h.wait_for_function(RDY,timeout=90000);h.wait_for_timeout(300)
    ok(h.evaluate("Math.abs(document.querySelector('.mods').getBoundingClientRect().top-document.querySelector('header.top').getBoundingClientRect().top)<1"),'7 1440 메뉴가 머리글과 한 줄')
    h.evaluate("window.scrollTo(0,900)");h.wait_for_timeout(200);r=h.evaluate("[document.querySelector('header.top').getBoundingClientRect().top,document.querySelector('.mods').getBoundingClientRect().top,document.elementFromPoint(400,25).closest('.mods')!==null,Math.round(document.querySelector('.subrow').getBoundingClientRect().top)]");ok(r==[0,0,True,50],f'7 내려도 메뉴가 위에 남고 눌림 {r}')
    # 8 줄바꿈(v0.24.2): 가운뎃점은 앞 낱말에, 괄호는 앞뒤 말에 붙음 · 날짜 칸은 한 줄(전체 점검은 tools/wrap_audit.py)
    for lg in ('ko','en'):
        c6=ctx(390,844);h=page(c6);h.goto(B+'?asof='+ASOF+'&lang='+lg+'#/help');h.wait_for_function(RDY,timeout=90000);h.wait_for_timeout(500)
        z=h.evaluate("(()=>{const w=document.createTreeWalker(document.getElementById('pg'),NodeFilter.SHOW_TEXT);let n,d=0,b=0,k=0;while(n=w.nextNode()){if(!n.parentElement.closest('p,li,dd,small'))continue;k++;if(n.data.includes(' · '))d++;if(/[」)][가-힣]/.test(n.data))b++;}return [k>50,d,b];})()")
        ok(z==[True,0,0],f'8 {lg} 도움말의 가운뎃점 · 괄호 {z}')
        h.set_viewport_size({'width':1366,'height':900});h.evaluate("location.hash='#/st-cgo'");h.wait_for_timeout(500)
        z=h.evaluate("[...document.querySelectorAll('#pg td.dt1')].map(t=>{const r=document.createRange();r.selectNodeContents(t);return new Set([...r.getClientRects()].map(q=>Math.round(q.top))).size;})")
        ok(len(z)>4 and max(z)==1,f'8 {lg} 화물 정산의 날짜 칸이 한 줄 {len(z)}칸');c6.close()
    # 9 v0.24.3: 휴대폰 머리글 한 줄 · 「설정」 단추 · 메뉴 네 칸씩 세 줄 · 조회 안내 글이 잘리지 않음
    for lg in ('ko','en'):
        for w in (320,360,384,412,430,480,600,768):
            c7=ctx(w,800);h=page(c7);h.goto(B+'?asof='+ASOF+'&lang='+lg);h.wait_for_function(RDY,timeout=90000);h.wait_for_timeout(400)
            z=h.evaluate("""(()=>{const T=document.querySelector('header.top'),E=[...T.querySelectorAll('.brand,.helpb,.whob,.lang')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());let o=0;for(let i=1;i<E.length;i++)if(E[i].left<E[i-1].right)o++;
              const M=[...document.querySelectorAll('.mods a')].map(e=>Math.round(e.getBoundingClientRect().top)),q=document.getElementById('findQ'),c=getComputedStyle(q),x=document.createElement('canvas').getContext('2d');x.font=c.fontWeight+' '+c.fontSize+' '+c.fontFamily;
              return [E.length,o,Math.max(...E.map(r=>r.right))<=innerWidth,T.offsetHeight<=56,document.documentElement.scrollWidth<=innerWidth,M.length,new Set(M).size,x.measureText(q.placeholder).width<=q.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)];})()""")
            ok(z==[5,0,True,True,True,12,3,True],f'9 {lg} {w} 머리글 한 줄 · 메뉴 12칸 세 줄 {z}')
            if w==384:
                h.click('#setBtn');h.wait_for_timeout(300);z=h.evaluate("[location.hash,document.getElementById('setBtn').getAttribute('aria-current'),document.querySelectorAll('.mods a.on').length,[...document.querySelectorAll('.subs a')].length]");ok(z==['#/sy-log','page',0,3],f'9 {lg} 설정 → 처리 이력 {z}')
                h.evaluate("UI.ACT.setMe({id:'w5'})");h.wait_for_timeout(300);ok(h.evaluate("document.getElementById('setBtn').hidden&&!!document.getElementById('helpBtn').offsetWidth"),f'9 {lg} 판매 부서 사용자는 설정 없음 · 도움말은 있음')
            c7.close()
    c5.close();ok(not errs,f'화면 오류 없음 {errs[:3]}');b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
