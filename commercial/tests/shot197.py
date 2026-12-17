# 3.84.0 D6(Garrula 4-3) 휴대폰 · PC 알림 화면: 켜기(구독은 브라우저 흉내) · 받을 알림 · 관리자 열쇠 상태 · 정책 · 열쇠 만들기 · 기기 해제 · 알림 눌러 연 주소(?ch=) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8888;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    K=json.loads(subprocess.check_output(['node',os.path.join(HERE,'pk_gen.mjs')]));srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_PUSH_KEY=K['key']),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            MOCK="""(()=>{const EP='https://fcm.googleapis.com/fcm/send/shot197-'+Math.random().toString(36).slice(2);let SUB=null;const P='%s',A='%s';
              const mk=k=>({endpoint:EP,options:{applicationServerKey:k},toJSON:()=>({endpoint:EP,keys:{p256dh:P,auth:A}}),unsubscribe:async()=>{SUB=null;return true;}});
              if(window.PushManager){PushManager.prototype.subscribe=async function(o){SUB=mk(o.applicationServerKey);return SUB;};PushManager.prototype.getSubscription=async function(){return SUB;};}
              window.__perm='default';try{Object.defineProperty(Notification,'permission',{get:()=>window.__perm});Notification.requestPermission=async()=>{window.__perm='granted';return 'granted';};}catch(e){}})();""" % (K['sub'],K['auth'])
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script(MOCK)
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000)
                await A.click('#meBtn');await A.click('#meAcct');await A.wait_for_selector('#psBox [data-ps="on"]',timeout=20000)
                t=await A.inner_text('#psBox')
                chk('설정됨 · 정상' in t and '알림 꺼짐' in t,f'{dv}: 내 계정 「휴대폰 · PC 알림」 · 관리자 열쇠 상태 정상',t[:200])
                await A.click('#psBox [data-ps="on"]');await A.wait_for_function("/알림 받는 중/.test(document.getElementById('psBox').innerText)",timeout=20000)
                st,j,_=call('GET','push',None,ck);n1=len(j['subs'])
                reg=await A.evaluate("navigator.serviceWorker.getRegistration('/').then(r=>!!r)")
                chk(n1>=1 and reg,f'{dv}: 「이 기기에서 알림 받기」 → 서버에 기기 등록 · 서비스 워커 등록',[n1,reg])
                await A.click('#psBox [data-psp="ment"]');await A.wait_for_timeout(800);st,j,_=call('GET','push',None,ck)
                chk(j['prefs'].get('ment')==0,f'{dv}: 받을 알림(@이름) 끄기 저장',j['prefs'])
                await A.click('#psBox [data-psp="ment"]');await A.wait_for_timeout(800)
                if dv=='PC':
                    await A.click('#psBox [data-psa="hide"]');await A.wait_for_timeout(800);st,j,_=call('GET','push',None,ck);h1=j['pol'].get('hide');dis=await A.evaluate("document.querySelector('#psBox [data-psp=\"hide\"]').disabled")
                    await A.click('#psBox [data-psa="hide"]');await A.wait_for_timeout(800);st,j,_=call('GET','push',None,ck)
                    chk(h1==1 and dis and j['pol'].get('hide')==0,'PC: 관리자 정책 「모든 알림 내용 숨김」 저장 · 해제(켜면 개인 칸 잠김)',[h1,dis,j['pol']])
                    await A.click('#psBox .pskey summary');await A.click('#psBox [data-ps="gen"]');await A.wait_for_selector('#psKey',timeout=10000);kv=await A.input_value('#psKey')
                    ok=re.match(r'^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{87}$',kv) is not None
                    import base64
                    pub=base64.urlsafe_b64decode(kv.split('.')[1]+'==') if ok else b''
                    chk(ok and len(pub)==65 and pub[0]==4,'PC: 열쇠 만들기 → 「비밀.공개」 한 줄(32 · 65바이트)',kv[:20])
                    await A.click('#psBox [data-ps="clr"]');chk(await A.evaluate("!document.getElementById('psKey')"),'PC: 열쇠 지우기')
                    await A.screenshot(path=os.path.join(HERE,'shot197_pc.png'))
                else:
                    sw=await A.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,wrap:[...document.querySelectorAll('#psBox button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>40).map(x=>x.innerText)})")
                    chk(sw['sw']<=sw['iw'] and not sw['wrap'],'폰: 가로 넘침 · 단추 줄바꿈 없음',sw)
                    await A.evaluate("document.getElementById('acPush').scrollIntoView()");await A.screenshot(path=os.path.join(HERE,'shot197_ph.png'))
                await A.click('#psBox [data-ps="off"]');await A.wait_for_function("/알림 꺼짐/.test(document.getElementById('psBox').innerText)",timeout=20000);st,j,_=call('GET','push',None,ck)
                chk(len(j['subs'])==n1-1,f'{dv}: 이 기기 알림 끄기 → 서버 등록도 해제',[n1,len(j['subs'])])
                await cx.close()
            # 알림을 눌러 연 주소 ?ch= → Garrula 그 대화
            cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&(window.__g.GS.chans||[]).length>1",timeout=180000);ch=await A.evaluate("window.__g.GS.chans.find(c=>c.k!=='dm'&&c.in).id")
            await A.goto(U+'?ch='+ch);await A.wait_for_function(f"window.__g&&window.__g.GS.on&&window.__g.cur()==={json.dumps(ch)}&&!document.getElementById('pgMsg').hidden",timeout=60000)
            chk(await A.evaluate("location.search===''"),'알림 주소(?ch=)로 열면 Garrula 그 대화가 열리고 주소는 정리됨')
            m=await (await A.request.get(U+'app.webmanifest')).json();sw=await A.request.get(U+'sw.js')
            chk(m['start_url']=='/' and sw.status==200 and 'notificationclick' in await sw.text(),'앱 정보 파일 · 서비스 워커 제공',m.get('name'))
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot197: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
