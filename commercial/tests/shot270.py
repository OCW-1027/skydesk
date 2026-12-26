"""3.183.0 하루 저장 한도를 넘었을 때: 로그인한 사람은 조회, 새 로그인 · 저장은 까닭을 알림"""
import json,os,re,subprocess,time,urllib.request
from playwright.sync_api import sync_playwright
PORT=8976;U=f'http://localhost:{PORT}';Q='/tmp/s270.flag';DB='/tmp/s270.db';bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+('' if c else ' · '+str(x)[:300]));bad+=0 if c else 1
for f in(Q,DB,DB+'-wal',DB+'-shm'):
    if os.path.exists(f):os.unlink(f)
srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,G_QFILE=Q),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
try:
    urllib.request.urlopen(urllib.request.Request(U+'/api/g/setup',method='POST',data=json.dumps({'lid':'ocw','nm':'관리자','dept':'운항통제팀','pw':'Garrula-2026'}).encode(),headers={'X-G':'1','Origin':U,'Content-Type':'application/json'}))
    with sync_playwright() as p:
        b=p.chromium.launch();c=b.new_context();A=c.new_page();A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
        def lg(P):P.goto(U);P.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=120000);P.fill('#lgId','ocw');P.fill('#lgPw','Garrula-2026');P.click('#lgGo')
        lg(A);A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);A.wait_for_timeout(1500)
        import sqlite3;x=sqlite3.connect(DB,timeout=20);x.execute("UPDATE sessions SET u=u-90000000,exp=exp");x.commit();x.close();open(Q,'w').write('1')
        r=A.evaluate("async()=>{const a=await window.__g.gApi('GET','me'),b=await window.__g.gApi('POST','guide',{v:{fav:[],done:[],sec:[],it:{}}});return [a.ok,a.status,b.status,b.quota,b.err]}");ck('로그인해 둔 사람은 조회됨',r[0] is True,r);ck('저장은 503과 한도 안내',r[2]==503 and r[3]==1 and '오전 9시' in r[4],r)
        B=b.new_context().new_page();B.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());lg(B);B.wait_for_timeout(1500);t=B.inner_text('#login');ck('새 로그인: 까닭을 알림','하루 저장 한도' in t,t);B.screenshot(path='/tmp/k/270_login.png')
        E=b.new_context();E.add_init_script("try{localStorage.setItem('sdLang','en')}catch(e){}");E=E.new_page();E.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());lg(E);E.wait_for_timeout(1500);t=E.inner_text('#login');ck('영어 안내','daily write limit' in t,t)
        os.unlink(Q);lg(B);B.wait_for_function("document.getElementById('login').hidden",timeout=30000);ck('풀리면 바로 로그인됨',True);b.close()
finally:srv.terminate()
print('실패',bad);raise SystemExit(1 if bad else 0)
