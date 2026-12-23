# 3.157.1 공개 시연 닫기: 공개 주소에서는 단추 · ?demo=vela · 남아 있던 시연 표시가 모두 막히고 로그인 화면만 나옴. 개발 PC(localhost)는 시험용으로 열림
import os,re,sys
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PG=open(os.path.join(H,'dist/web/index.html'),encoding='utf-8').read()
bad=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:300]))
    if not c:bad.append(m)
CFG='{"ok":true,"on":true,"setup":false,"ver":36,"rec":1,"push":0,"demo":1,"sso":0,"ssoOnly":0}'
with sync_playwright() as p:
    b=p.chromium.launch()
    for host,opened in (('https://skydesk-commercial.pages.dev',0),('http://localhost:8999',1)):
        for w,lang in ((1440,'ko'),(390,'en')):
            c=b.new_context(viewport={'width':w,'height':900});q=c.new_page();err=[];ask=[];q.on('pageerror',lambda e:err.append(str(e)))
            def rt(r):
                u=r.request.url
                if u.startswith(host):
                    path=u[len(host):].split('?')[0]
                    if path=='/':return r.fulfill(body=PG,content_type='text/html; charset=utf-8')
                    if path=='/api/g/cfg':return r.fulfill(body=CFG,content_type='application/json')
                    if path.startswith('/api/g'):return r.fulfill(status=401,body='{"ok":false,"err":"로그인"}',content_type='application/json')
                    if '/assets/demo/' in path:ask.append(path)
                    f=os.path.join(H,'dist/web',path.lstrip('/'))
                    if os.path.isfile(f):return r.fulfill(path=f)
                return r.abort()
            q.route(re.compile('.*'),rt);q.add_init_script("try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
            q.goto(host+'/');q.wait_for_selector('#lgId',state='visible',timeout=60000);q.wait_for_timeout(500)
            t=f'{host.split("//")[1]} · {w} · {lang}'
            chk(q.locator('#lgDemo').is_visible()==bool(opened),t+': 시연 단추 '+('보임' if opened else '숨김'))
            if not opened:
                q.goto(host+'/?demo=vela&x=1#a');q.wait_for_selector('#lgId',state='visible',timeout=60000);q.wait_for_timeout(800)
                r=q.evaluate("[!!window.SD_DEMO,sessionStorage.getItem('sdVela'),location.search,location.hash,!!window.__demo]")
                chk(r==[False,None,'?x=1','#a',False],t+': ?demo=vela로 들어와도 로그인 화면(주소의 다른 값은 그대로)',r)
                q.evaluate("sessionStorage.setItem('sdVela','1')");q.reload();q.wait_for_selector('#lgId',state='visible',timeout=60000)
                chk(not q.evaluate("!!window.SD_DEMO||!!sessionStorage.getItem('sdVela')"),t+': 열어 둔 탭에 남은 시연도 다시 읽으면 끝남')
                q.evaluate("document.getElementById('lgDemo').click()");q.wait_for_timeout(500)
                chk(not q.evaluate("!!window.SD_DEMO||!!sessionStorage.getItem('sdVela')"),t+': 숨은 단추를 눌러도 시작 안 함')
                chk(not ask,t+': 시연 파일 요청 없음',ask)
                chk(q.evaluate("document.documentElement.scrollWidth")<=w+1,t+': 가로 넘침 없음')
                if w==1440:q.screenshot(path='/tmp/shot250.png')
            chk(not err,t+': 화면 오류 없음',err[:2]);c.close()
    b.close()
print('\n== shot250:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
