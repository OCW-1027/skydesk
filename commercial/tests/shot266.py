# 3.180.0 시연용 대표 계정 화면: 만들기 · 로그인 · 끄기, 다른 회사 화면에는 없음, 영어 · 휴대폰 넘침
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8966;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':U[:-1],'Content-Type':'application/json'}
async def main():
    bad=[];E=[];PW='Garrula-2026';D='Vela-Demo-77';DBF='/tmp/vela266.db'
    for x in ('','-wal','-shm'):
        if os.path.exists(DBF+x):os.unlink(DBF+x)
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=DBF,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        r=urllib.request.urlopen(urllib.request.Request(U+'api/g/setup',method='POST',data=json.dumps({'lid':'ocw','nm':'관리자','dept':'운항통제팀','pw':PW}).encode(),headers=H));ck=r.headers['Set-Cookie'].split(';')[0]
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(w,h,q='?co=vela'):
                cx=await b.new_context(viewport={'width':w,'height':h});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());await A.goto(U+q);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);return A
            async def login(A,i,w):
                await A.fill('#lgId',i);await A.fill('#lgPw',w);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(4000)
            async def mo(A):
                await A.evaluate("go('crw')");await A.wait_for_timeout(2500)
                if await A.locator('.cwnavtg').is_visible():await A.click('.cwnavtg')
                await A.locator('#cwSide [data-v="mo"]').click(timeout=8000);await A.wait_for_timeout(2000)
            A=await page(1400,1000);await login(A,'ocw',PW);await mo(A);t=await A.locator('#cwAc').inner_text();chk('먼저 등록해야' in t and await A.locator('#cwAcPw').count()==0,'자료가 없을 때 안내',t)
            await A.evaluate("window.__g.gApi('POST','admin/seed')");await A.wait_for_timeout(1500);await mo(A);await A.locator('#cwSide [data-v="bd"]').click();await A.wait_for_timeout(1500);await A.locator('#cwSide [data-v="mo"]').click();await A.wait_for_timeout(2000)
            chk(await A.locator('.cwac>div').count()==11,'11개 목록');await A.fill('#cwAcPw','abc');await A.click('[data-cw="coacc"]');await A.wait_for_timeout(500);chk(await A.locator('#cfm').is_hidden(),'짧은 비밀번호는 확인 창 전에 안내')
            await A.fill('#cwAcPw',D);await A.click('[data-cw="coacc"]');await A.click('#cfmOk');await A.wait_for_timeout(2500);t=await A.locator('#cwAc').inner_text();chk(t.count('사용 중')==11 and D not in await A.content() and await A.input_value('#cwAcPw')=='','만든 뒤 표시 · 비밀번호는 화면에 남지 않음',t);await A.locator('#cwAc').screenshot(path=os.path.join(HERE,'shot266_pc.png'))
            for w in (1400,1024):
                await A.set_viewport_size({'width':w,'height':900});await A.wait_for_timeout(400);o=await A.evaluate("(()=>{const x=document.getElementById('cwAc');return [document.documentElement.scrollWidth-innerWidth,x.scrollWidth-x.clientWidth]})()");chk(max(o)<=1,f'{w} 넘침 없음',o)
            for i in ('captain','cabincrew','schedule','hr'):
                B=await page(390,844);await login(B,i,D);nm=await B.evaluate("window.__g.GS.me.nm");chk(bool(nm),f'{i} 로그인({nm})');await B.screenshot(path=f'/tmp/s266_{i}.png');o=await B.evaluate("document.documentElement.scrollWidth-innerWidth");chk(o<=1,f'{i} 휴대폰 홈 넘침 없음',o)
                if i=='captain':
                    await B.evaluate("go('crw')");await B.wait_for_timeout(3000);chk(await B.locator('#cwAc').count()==0,'승무원에게는 대표 계정 칸이 없음')
                await B.context.close()
            P=await page(390,844);await login(P,'ocw',PW);await mo(P);await P.locator('#cwAc').scroll_into_view_if_needed();o=await P.evaluate("(()=>{const x=document.getElementById('cwAc');return [document.documentElement.scrollWidth-innerWidth,x.scrollWidth-x.clientWidth]})()");chk(max(o)<=1,'휴대폰 넘침 없음',o);await P.locator('#cwAc').screenshot(path=os.path.join(HERE,'shot266_m.png'));await P.context.close()
            await A.set_viewport_size({'width':1400,'height':1000});await A.evaluate("typeof lgSet==='function'?lgSet('en'):0");L=A.locator('button:text-is("EN"):visible').first
            if await L.count():await L.click();await A.wait_for_timeout(3000);await mo(A)
            t=await A.locator('#cwAc').inner_text();k=re.sub(r'[가-힣]{2,4}(?=\n)','',t);chk('Demo sign-in accounts' in t and not re.search('[가-힣]',k),'영어 화면에 한국어 없음(이름 제외)',k[:400])
            C=await page(1400,900,'?co=');await login(C,'ocw',PW);await mo(C);chk(await C.locator('#cwAc').count()==0,'다른 회사 화면에는 칸이 없음')
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot266: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
