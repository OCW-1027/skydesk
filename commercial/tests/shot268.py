"""3.181.0 화면에서 따라 하기: 근무가 있는 승무원의 스케줄 확인 · 근무 교환"""
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
PORT=8974;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':U[:-1],'Content-Type':'application/json'};DB='/tmp/s268.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x) if x!='' and not c else ''));bad+=0 if c else 1
SEL="(()=>{const s=__fl.st();return s&&s.i<s.n?__fl.list().find(f=>f.id===s.id).s[s.i]:null})()"
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    def rq(p,b,ck=''):return urllib.request.urlopen(urllib.request.Request(U+'api/g/'+p,method='POST',data=json.dumps(b).encode(),headers=dict(H,Cookie=ck)))
    try:
        r=rq('setup',{'lid':'ocw','nm':'관리자','dept':'운항통제팀','pw':'Garrula-2026'});ckk=r.headers['Set-Cookie'].split(';')[0];rq('admin/seed',{},ckk);rq('admin/demoacct',{'pw':'Vela-Demo-77'},ckk)
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',vp=(1400,950),lang=''):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:160]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            async def walk(A,id,vals={},skip=(),stop=None,shots=()):
                """단계마다: 테두리가 보이면 행동, 없으면 건너뜀. 돌려줌 = [(단계, 결과)]"""
                await A.evaluate(f"__fl.start('{id}')");out=[]
                for _ in range(14):
                    st=await A.evaluate('__fl.st()')
                    if not st or st['i']>=st['n']:break
                    i=st['i']
                    try:await A.wait_for_function(f"(()=>{{const s=__fl.st();return !s||s.i!=={i}||s.has!=null}})()",timeout=9000)
                    except Exception:pass
                    st=await A.evaluate('__fl.st()')
                    if not st or st['i']!=i:out.append((i,'pass'));continue
                    await A.wait_for_timeout(350)
                    s=await A.evaluate(SEL)
                    if i in shots:await A.screenshot(path=f'{SH}/268_{id}_{i}.png')
                    if not st['has']:out.append((i,'none'));await A.click('#flwCard [data-fl="nx"]');continue
                    if stop==i:out.append((i,'stop'));break
                    ov=await A.evaluate("(()=>{const r=document.getElementById('flwRing').getBoundingClientRect(),c=document.getElementById('flwCard').getBoundingClientRect();return {ov:!(r.right<=c.left||r.left>=c.right||r.bottom<=c.top||r.top>=c.bottom),x:r.left+r.width/2,y:r.top+r.height/2,big:r.height*r.width>.35*innerWidth*innerHeight,inw:c.left>=0&&c.right<=innerWidth&&c.top>=0&&c.bottom<=innerHeight}})()")
                    if ov['ov'] and not ov['big']:out.append((i,'겹침'))
                    if not ov['inw']:out.append((i,'창이 화면 밖'))
                    if s[1]=='c' and i not in skip:
                        q=await A.evaluate('(()=>{const r=__fl.el().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()');await A.mouse.click(*q)
                        try:await A.wait_for_function(f"(()=>{{const s=__fl.st();return !s||s.i!=={i}}})()",timeout=9000);out.append((i,'c'))
                        except Exception:out.append((i,'누름 안 됨' if '아직 처리되지' not in await A.inner_text('#flwCard') else '안내'));await A.click('#flwCard [data-fl="nx"]')
                    elif s[1]=='i':
                        L=A.locator(s[0]);v=vals.get(i,'연습')
                        for k in range(await L.count()):
                            if await L.nth(k).is_visible():
                                await L.nth(k).fill(v);
                                if vals.get('enter')==i:await L.nth(k).press('Enter')
                                break
                        out.append((i,'i'));await A.click('#flwCard [data-fl="nx"]')
                    else:out.append((i,'v'));await A.click('#flwCard [data-fl="nx"]')
                return out
            OK={'c','i','v','pass','stop'};good=lambda o:all(r in OK for i,r in o)
            X=await lg('ocw','Garrula-2026');await X.evaluate("go('crw')");await X.wait_for_timeout(3000);await X.click('#cwSide [data-v="mo"]');await X.wait_for_selector('[data-cw="cobld"][data-v="now"]',timeout=20000);await X.click('[data-cw="cobld"][data-v="now"]');await X.wait_for_timeout(500);await X.click('#cfmOk')
            import sqlite3
            for d in range(5):   # 하루 한도에서 멈추면 다음 날로 넘긴 셈으로 이어서
                await X.wait_for_function("!document.querySelector('.cwautor')&&/완료|멈춤/.test((document.querySelector('.cwstep')||{}).innerText||'')",timeout=480000);t=await X.locator('.cwstep').first.inner_text()
                if '멈춤' not in t:break
                c=sqlite3.connect(DB,timeout=20);c.execute("DELETE FROM settings WHERE k='crew_wq'");c.commit();c.close();await X.click('[data-cw="cobld"][data-v="now"]');await X.wait_for_timeout(500);await X.click('#cfmOk');await X.wait_for_timeout(1500)
            ck('승무원 자료 만듦','멈춤' not in t,t[-200:])
            for w in ('cabincrew','captain','firstofficer'):
                A=await lg(w);await A.evaluate("go('crw')");await A.wait_for_timeout(2500);n=await A.evaluate("[document.querySelectorAll('#cwMain .cwduty:not(.past)').length,document.querySelectorAll('[data-cw=\"give\"]').length,(document.querySelector('[data-cw=\"ackall\"]')||{}).innerText||'']");print(w,'앞으로 근무 · 교환 가능 · 확인',n)
                await A.evaluate("go('rq')");await A.wait_for_timeout(500)
                o=await walk(A,'roster',shots=(0,2,3));print('roster',o);ck(w+': 내 스케줄 확인 끝까지',good(o),o);await A.evaluate('__fl.end()')
                o=await walk(A,'swap',{4:'가족 행사'},shots=(1,2,3,5) if w=='cabincrew' else ());print('swap',o,await A.evaluate("(document.getElementById('cwGm')||{}).innerText||''"));ck(w+': 같은 근무는 목록에 없음','같은 근무 안에서는' not in await A.evaluate("(document.getElementById('cwGm')||{}).innerText||''"));ck(w+': 근무 교환 끝까지',good(o[:5]) and o[5][1] in ('c','안내') or n[1]==0,o);await A.screenshot(path=f'{SH}/268_{w}.png');await A.evaluate('__fl.end()')
            ck('화면 오류 없음',not errs,errs[:4]);await b.close()
    finally:srv.terminate()
    print('실패',bad);raise SystemExit(1 if bad else 0)
asyncio.run(main())
