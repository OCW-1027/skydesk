# Revenue 입장 화면 시험 — 로컬 Cloudflare 실행(wrangler pages dev public --d1 GDB)에서. 새 DB여야 함. 실행: BASE=http://localhost:8799 python3 tests/gate_test.py [사진 폴더]
import os,sys,json,re
from playwright.sync_api import sync_playwright
B=os.environ.get('BASE','http://localhost:8799');OUT=sys.argv[1] if len(sys.argv)>1 else '';bad=[]
def ok(c,n,x=''):
    print('ok  ' if c else 'FAIL',n,'' if c else x)
    if not c:bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch();A=b.new_context(extra_http_headers={'Origin':B});H={'X-G':'1'}
    post=lambda c,u,d:c.request.post(B+u,data=d,headers=H)
    r=post(A,'/api/g/setup',{'lid':'boss','nm':'시험','dept':'경영','pw':'Gate-test-9x!'});ok(r.ok,'첫 관리자',r.text()[:200])
    new=lambda s:post(A,'/api/g/admin/gate/new',{'co':'가상항공','sys':s,'days':7}).json()['code']
    R,W=new('revenue'),new('works')
    t=b.new_context();q=t.request.get(B+'/revenue/',headers={'Sec-Fetch-Dest':'document','Accept':'text/html'});x=q.text()
    ok(q.status==401 and len(x)<40000 and 'class="rl"' in x,'입장 전 401 · 예전 로그인 모양',(q.status,len(x)))
    ok(not re.search('벨라에어|BSP|ADM|sdr-state',x),'입장 전 자료 · 기능 이름 없음')
    ok('location.reload();}' in x and 'location.replace(' not in x,'#/화면 주소에서도 입장 뒤 다시 불러옴')
    for u,s in(('/revenue/login_bg.webp',200),('/revenue/vela_master.json',401),('/revenue/index.html',401),('/assets/login_bg.webp',401),('/assets/help/ko_rv.mp4',401),('/revenue/LOGIN_BG.webp',401),('/revenue/login_bg.webp/x',401)):
        r=t.request.get(B+u,headers={'Accept':'image/*','Sec-Fetch-Dest':'image'});ok(r.status==s and(s!=200 or r.headers['content-type']=='image/webp'),f'입장 전 {u} {s}',r.status)
    w=t.request.get(B+'/',headers={'Sec-Fetch-Dest':'document','Accept':'text/html'});ok(w.status==401 and 'class="rl"' not in w.text() and 'id="v_code"' in w.text(),'Works 입장 화면은 그대로')
    for lo,L in(('ko-KR','ko'),('ja-JP','ja'),('en-US','en')):
        for W1,H1 in((1440,900),(900,800),(390,844),(360,640)):
            c=b.new_context(locale=lo,viewport={'width':W1,'height':H1});g=c.new_page();er=[];g.on('console',lambda m:er.append(m.text) if m.type=='error' and '401' not in m.text and 'ERR_' not in m.text else None);g.on('pageerror',lambda e:er.append(str(e)))
            g.goto(B+'/revenue/',wait_until='load');g.wait_for_timeout(500)
            d=g.evaluate("""()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,sh:document.documentElement.scrollHeight,ih:innerHeight,bg:getComputedStyle(document.querySelector('.rl')).backgroundImage.includes('login_bg'),lang:document.documentElement.lang,
              wrap:[...document.querySelectorAll('button')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),h:document.querySelector('#h').textContent,x:[...document.querySelectorAll('.x')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.lang)})""")
            ok(d['sw']<=d['iw'] and d['bg'] and d['lang']==L and not d['wrap'] and set(d['x'])=={L} and not er,f'{L} {W1}x{H1} 넘침 · 줄바꿈 · 언어 · 오류',(d,er))
            if OUT:g.screenshot(path=f'{OUT}/g_{L}_{W1}.png')
            c.close()
    c=b.new_context(locale='ko-KR',viewport={'width':1440,'height':900});g=c.new_page();g.goto(B+'/revenue/#/close',wait_until='networkidle');ok(not g.is_visible('#recb'),'상담 상대에게는 관리자 재설정이 보이지 않음')
    g.fill('#c','AAAA-BBBB-CCCC');g.click('#go');g.wait_for_selector('#m.bad');ok('일치하지' in g.inner_text('#m'),'틀린 코드 안내')
    g.fill('#c',W);g.click('#go');g.wait_for_selector('#mx:visible');ok('다른 시스템' in g.inner_text('#m'),'Works 코드 안내')
    if OUT:g.screenshot(path=f'{OUT}/g_bad.png')
    g.click('#sw');ok(g.is_visible('#id') and g.is_visible('#pw') and g.is_visible('#recb'),'직원 로그인 칸 · 관리자 재설정은 여기서만');
    if OUT:g.screenshot(path=f'{OUT}/g_mem.png')
    g.click('#sw');g.fill('#c',R.lower());g.press('#c','Enter');g.wait_for_selector('#lgGo:not([disabled])',timeout=60000);ok(g.is_visible('#login') and g.inner_text('#lgT')=='시연 계정 선택','코드 입력 뒤 예전 로그인 화면(계정 선택)')
    if OUT:g.screenshot(path=f'{OUT}/g_in.png')
    g.click('#lgGo');g.wait_for_selector('#pg h1');ok(not g.is_visible('#login') and 'close' in g.url,'바로 시작 · 처음 연 화면 주소 유지',g.url)
    g.reload();g.wait_for_selector('#pg h1');ok(not g.is_visible('#v_code') ,'새로 고침하면 코드를 다시 묻지 않음')
    m=b.new_context(locale='ko-KR');g=m.new_page();g.goto(B+'/revenue/');g.click('#sw');g.fill('#id','boss');g.fill('#pw','Gate-test-9x!');g.click('#li');g.wait_for_selector('#lgGo:not([disabled])',timeout=60000);ok(True,'직원 로그인으로 입장')
    b.close()
print('ALL PASS' if not bad else 'FAIL '+str(len(bad)));sys.exit(bool(bad))
