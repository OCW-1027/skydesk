# 3.87.0 D6 4-2 Garrula 단독 앱(/garrula/): 로그인 → 메신저 첫 화면 · 메뉴는 Garrula · 결재 · 조직도만 · Liberaura 창과 함께 열어도 잠기지 않음 · 앱 정보 파일 · 아이콘 · 카드 「열기」는 Liberaura(?op=) · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8890;U=f'http://localhost:{PORT}/'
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
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        VIS="""(()=>{const vis=e=>e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none';return{g:[...document.querySelectorAll('#grps button')].filter(vis).map(b=>b.dataset.g),t:[...document.querySelectorAll('#tabs [role=tab]')].filter(vis).map(b=>b.dataset.tab),msg:!document.getElementById('pgMsg').hidden,brand:document.querySelector('.brand b').innerText,lock:!!document.getElementById('tabLock'),title:document.title,man:document.querySelector('link[rel=manifest]').getAttribute('href'),sw:document.documentElement.scrollWidth,iw:innerWidth}})()"""
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});G=await cx.new_page();G.on('pageerror',lambda e:E.append(str(e)));await G.route(re.compile(r'https://.*'),lambda r:r.abort())
                await G.goto(U+'garrula/');await G.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                lt=await G.inner_text('#login .lgbrand');chk('Garrula' in lt and 'Liberaura Works 계정' in lt,f'{dv}: 로그인 화면 이름 Garrula',lt)
                await G.fill('#lgId','admin');await G.fill('#lgPw','Garrula-2026');await G.click('#lgGo');await G.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on&&!document.getElementById('pgMsg').hidden",timeout=60000)
                v=await G.evaluate(VIS)
                chk(v['msg'] and v['brand']=='Garrula' and v['title']=='Garrula' and v['man']=='/garrula/app.webmanifest' and not v['lock'],f'{dv}: 로그인 → Garrula 메신저가 첫 화면 · 이름 · 앱 정보 파일',v)
                chk(set(v['g'])<={'msg','wk'} and 'msg' in v['g'] and set(v['t'])<={'msg','wk','og'},f'{dv}: 메뉴는 Garrula · 결재 · 조직도만(바차트 · 영업 · 인사 등 업무 메뉴 없음)',[v['g'],v['t']])
                if dv=='PC':
                    await G.click('#grps [data-g="wk"]');await G.wait_for_timeout(600);v2=await G.evaluate(VIS)
                    chk(set(v2['t'])=={'wk','og'} and not await G.evaluate("document.getElementById('pWk').hidden"),'PC: 「결재」 메뉴 → 결재 · 조직도 탭만(기안 · 게시판 · 계약 등 없음), 결재함 열림',v2['t'])
                    await G.click('#tabOg');await G.wait_for_timeout(800);og=await G.evaluate("!document.getElementById('pOg').hidden")
                    await G.evaluate("location.hash=''");ch=await G.evaluate("window.__g.GS.chans.find(c=>c.k!=='dm'&&c.in).id")
                    chk(og,'PC: 조직도 열림')
                    # 같은 브라우저에서 Liberaura(/)도 함께 — 서로 잠그지 않음, 같은 계정
                    S=await cx.new_page();S.on('pageerror',lambda e:E.append(str(e)));await S.route(re.compile(r'https://.*'),lambda r:r.abort());await S.goto(U)
                    await S.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=180000);await G.wait_for_timeout(1500)
                    l1=await G.evaluate("!!document.getElementById('tabLock')");l2=await S.evaluate("!!document.getElementById('tabLock')");me=await S.evaluate("window.__g.GS.me&&window.__g.GS.me.lid")
                    chk(not l1 and not l2 and me=='admin','PC: Liberaura 창과 Garrula 앱을 함께 열어도 어느 쪽도 잠기지 않음 · 같은 계정으로 바로 들어감',[l1,l2,me])
                    sg=await S.evaluate("[...document.querySelectorAll('#grps button')].filter(e=>e.offsetParent!==null).length")
                    chk(sg>4,'PC: Liberaura 창은 업무 메뉴 그대로',sg)
                    # 카드 「열기」 → Liberaura ?op=
                    await S.goto(U+'?op=rs&id=demo_rb_1');await S.wait_for_function("!document.getElementById('pRs').hidden",timeout=60000)
                    chk(await S.evaluate("location.search===''"),'PC: Liberaura 주소 ?op=rs&id= → 자원 예약 화면 열림 · 주소 정리')
                    await S.close()
                    m=await (await G.request.get(U+'garrula/app.webmanifest')).json();i1=await G.request.get(U+'garrula/icon-192.png');i2=await G.request.get(U+'garrula/icon-512.png')
                    chk(m['name']=='Garrula' and m['scope']=='/garrula/' and m['start_url']=='/garrula/' and i1.status==200 and i2.status==200,'앱 정보 파일(이름 Garrula · 범위 /garrula/) · 아이콘 192 · 512',m)
                    await G.screenshot(path=os.path.join(HERE,'shot199_pc.png'))
                else:
                    chk(v['sw']<=v['iw'],'폰: 가로 넘침 없음',v)
                    await G.screenshot(path=os.path.join(HERE,'shot199_ph.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot199: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
