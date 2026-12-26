# 3.85.0 알림 기본 켜기: 로그인하면 안내(알림 켜기 · 나중에) · 이미 허용한 기기는 묻지 않고 자동 등록 · 이 기기에서 직접 끈 사람은 다시 켜지 않음 · 아이폰(홈 화면 앱 아님) 안내 · 폰 화면 맞춤
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8889;U=f'http://localhost:{PORT}/'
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
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0]
        subs=lambda:len(call('GET','push',None,ck)[1]['subs'])
        MOCK="""(()=>{const LS=localStorage,P='%s',A='%s';
          const mk=k=>({endpoint:LS.getItem('mocksub'),options:{applicationServerKey:k||new Uint8Array(0)},toJSON:()=>({endpoint:LS.getItem('mocksub'),keys:{p256dh:P,auth:A}}),unsubscribe:async()=>{LS.removeItem('mocksub');return true;}});
          if(window.PushManager){PushManager.prototype.subscribe=async function(o){LS.setItem('mocksub','https://fcm.googleapis.com/fcm/send/shot198-'+Math.random().toString(36).slice(2));LS.setItem('mockpk',btoa(String.fromCharCode(...new Uint8Array(o.applicationServerKey))));return mk(o.applicationServerKey);};
            PushManager.prototype.getSubscription=async function(){if(!LS.getItem('mocksub'))return null;const b=atob(LS.getItem('mockpk')||'');return mk(Uint8Array.from(b,c=>c.charCodeAt(0)));};}
          try{Object.defineProperty(Notification,'permission',{get:()=>LS.getItem('mockperm')||'default'});Notification.requestPermission=async()=>{LS.setItem('mockperm','granted');return 'granted';};}catch(e){}})();""" % (K['sub'],K['auth'])
        async def login(A):
            await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000)
        async def reload(A):
            await A.reload();await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            # PC: 처음 로그인 → 안내 → 알림 켜기
            cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script(MOCK);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)))
            await login(A);await A.wait_for_selector('#psNudge [data-psn="on"]',timeout=20000);t=await A.inner_text('#psNudge')
            chk('알림을 받으시겠습니까' in t and '나중에' in t,'PC: 로그인하면 「이 기기에서 알림을 받으시겠습니까?」 안내',t)
            await A.screenshot(path=os.path.join(HERE,'shot198_pc.png'))
            await A.click('#psNudge [data-psn="on"]');await A.wait_for_function("!document.getElementById('psNudge')",timeout=20000)
            chk(subs()==1,'PC: 「알림 켜기」 한 번 → 허용 · 서버 등록 · 안내 닫힘',subs())
            # 로그아웃 등으로 등록만 빠진 상태(브라우저 허용은 그대로) → 다시 열면 묻지 않고 자동 등록
            sid=call('GET','push',None,ck)[1]['subs'][0]['id'];call('POST','push/unsub',{'id':sid},ck);await A.evaluate("localStorage.removeItem('mocksub')")
            await reload(A);ok=False
            for _ in range(20):
                await A.wait_for_timeout(500)
                if subs()==1:ok=True;break
            chk(ok and not await A.query_selector('#psNudge'),'PC: 이미 허용한 기기는 다시 로그인하면 묻지 않고 자동 등록',[ok])
            # 이 기기에서 직접 끄면 → 다시 열어도 자동 등록 · 안내 없음
            await A.click('#meBtn');await A.click('#meAcct');await A.wait_for_selector('#psBox [data-ps="off"]',timeout=20000);await A.click('#psBox [data-ps="off"]')
            await A.wait_for_function("/알림 꺼짐/.test(document.getElementById('psBox').innerText)",timeout=20000)
            await reload(A);await A.wait_for_timeout(5000)
            chk(subs()==0 and not await A.query_selector('#psNudge'),'PC: 이 기기에서 직접 끈 뒤에는 자동으로 다시 켜지 않음 · 안내도 없음',subs())
            await A.click('#meBtn');await A.click('#meAcct');await A.wait_for_selector('#psBox [data-ps="on"]',timeout=20000);await A.click('#psBox [data-ps="on"]')
            await A.wait_for_function("/알림 받는 중/.test(document.getElementById('psBox').innerText)",timeout=20000)
            chk(subs()==1 and await A.evaluate("localStorage.getItem('sd_ps_off')===null"),'PC: 내 계정에서 다시 켜면 등록 · 「직접 끔」 표시 지움',subs())
            await cx.close()
            # 폰: 안내 화면 맞춤 · 나중에 → 3일 동안 안 보임
            sid=[x['id'] for x in call('GET','push',None,ck)[1]['subs']];[call('POST','push/unsub',{'id':x},ck) for x in sid]
            cx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);await cx.add_init_script(MOCK);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)))
            await login(A);await A.wait_for_selector('#psNudge [data-psn="later"]',timeout=20000)
            g=await A.evaluate("(()=>{const r=document.getElementById('psNudge').getBoundingClientRect();return{l:r.left,r:r.right,b:r.bottom,iw:innerWidth,ih:innerHeight,sw:document.documentElement.scrollWidth,wrap:[...document.querySelectorAll('#psNudge button')].filter(x=>x.getBoundingClientRect().height>40).map(x=>x.innerText)}})()")
            chk(g['l']>=0 and g['r']<=g['iw'] and g['b']<=g['ih'] and g['sw']<=g['iw'] and not g['wrap'],'폰: 안내가 화면 안 · 가로 넘침 · 단추 줄바꿈 없음',g)
            await A.screenshot(path=os.path.join(HERE,'shot198_ph.png'))
            await A.click('#psNudge [data-psn="later"]');await A.wait_for_function("!document.getElementById('psNudge')",timeout=5000)
            sn=await A.evaluate("+localStorage.getItem('sd_ps_snz')-Date.now()");await reload(A);await A.wait_for_timeout(4000)
            chk(2.9*864e5<sn<=3*864e5 and not await A.query_selector('#psNudge') and subs()==0,'폰: 「나중에」 → 3일 동안 안내 없음 · 등록 안 함',sn)
            await cx.close()
            # 아이폰 Safari(홈 화면 앱 아님) → 「홈 화면에 추가」 안내
            cx=await b.new_context(viewport={'width':390,'height':844},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1');await cx.add_init_script(MOCK);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)))
            await login(A);await A.wait_for_selector('#psNudge',timeout=20000);t=await A.inner_text('#psNudge')
            chk('홈 화면에 추가' in t and not await A.query_selector('#psNudge [data-psn="on"]'),'아이폰 Safari: 「홈 화면에 추가」 안내(켜기 단추 없음)',t)
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot198: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
