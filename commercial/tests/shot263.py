# 3.178.0 로그인한 기기: 내 계정 목록 · 새 기기 알림 카드 · 한 대 로그아웃 · Garrula 「내 계정 · 연락처」 · 휴대폰 · 영어
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8963;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None,ua='Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) Version/26.0 Mobile Safari/604.1'):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {}),**{'User-Agent':ua}))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get_all('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[];PW='Garrula-2026'
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':PW})
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def enter(w,h,lang='ko'):
                cx=await b.new_context(viewport={'width':w,'height':h});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                if lang=='en':await A.add_init_script("try{localStorage.setItem('sdLang','en')}catch(e){}")
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw',PW);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);return cx,A
            async def acct(A):
                await A.evaluate("document.getElementById('meBtn').click()");await A.evaluate("document.getElementById('meAcct').click()");await A.wait_for_selector('#dvBox .dvl li',timeout=20000)
            cx,A=await enter(1440,900);await acct(A);rows=await A.locator('#dvBox .dvl li').count();t=await A.inner_text('#dvBox')
            chk(rows==2 and '현재 기기' in t and 'Safari · iOS' in t,'내 계정에 로그인한 기기 2대 · 현재 기기 표시',t);await A.locator('#acDev').scroll_into_view_if_needed();await A.screenshot(path=os.path.join(HERE,'shot263_pc.png'))
            call('POST','login',{'lid':'admin','pw':PW},ua='Mozilla/5.0 (Windows NT 10.0) Chrome/140 Safari/537.36 Edg/140')
            await A.locator('#dvBox [data-dv]').first.click();await A.wait_for_function("/기기를 로그아웃했습니다/.test(document.getElementById('dvBox').innerText)",timeout=10000);t=await A.inner_text('#dvBox')
            chk(('Edge' in t)!=('Safari' in t),'한 대만 로그아웃되고 목록이 새로 그려짐',t)
            ok=await A.evaluate("(async()=>{for(let i=0;i<20;i++){const r=await fetch('/api/g/sync',{headers:{'X-G':'1'}}),t=await r.text();if(/새 기기에서 로그인했습니다/.test(t))return 1;await new Promise(z=>setTimeout(z,500));}return 0;})()");chk(ok==1,'결재 · 알림 대화에 새 기기 알림')
            await A.evaluate("document.getElementById('team').hidden=true");await A.goto(U+'?g=apv');await A.wait_for_timeout(1500);await A.locator('#pMsg,.mgside,body').first.get_by_text(re.compile('결재 · 알림|결재 알림')).first.click();await A.wait_for_timeout(2500);await A.screenshot(path=os.path.join(HERE,'shot263_card.png'))
            await A.click('[data-act="mepop"]');await A.click('.mgmenu [data-m="acct"]');await A.click('#gOut2');await A.wait_for_selector('.gdv .dvl li',timeout=10000);n=await A.locator('.gdv .dvl li').count();chk(n>=2,'Garrula 「내 계정 · 연락처」에서도 같은 목록',n);await A.locator('.gdv').scroll_into_view_if_needed();await A.screenshot(path=os.path.join(HERE,'shot263_g.png'))
            await cx.close()
            for w,h,lang in ((390,844,'ko'),(1440,900,'en'),(390,844,'en')):
                cx,A=await enter(w,h,lang);await acct(A);await A.wait_for_timeout(900);t=await A.inner_text('#acDev');ov=await A.evaluate("document.documentElement.scrollWidth-innerWidth");clip=await A.evaluate("(()=>{const c=document.getElementById('acDev').getBoundingClientRect().right;return [...document.querySelectorAll('#acDev .btn')].filter(e=>e.getBoundingClientRect().right>c).length})()+[...document.querySelectorAll('#acDev .btn')].filter(e=>e.scrollWidth>e.clientWidth+1||e.getClientRects().length>1).length")
                chk(ov<=0 and not clip and (lang=='ko' or not re.search('[가-힣]',t)),f'{w}px {lang}: 넘침 없음'+(' · 한국어 없음' if lang=='en' else ''),[ov,clip,re.findall('[^\\n]*[가-힣][^\\n]*',t) if lang=='en' else ''])
                await A.locator('#acDev').scroll_into_view_if_needed();await A.screenshot(path=os.path.join(HERE,f'shot263_{w}{lang}.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot263: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
