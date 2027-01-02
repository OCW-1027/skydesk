# 3.179.1 첫 설정에서 조직 · 인사 시연 자료를 먼저 넣은 후에도 시연 회사 자료가 끝까지 만들어지는지(지난달 급여 마감 포함)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8965;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':U[:-1],'Content-Type':'application/json'}
def layover_sby(f):   # 3.179.2 베이스 밖에서 돌아오는 편을 기다리는 사이의 대기 근무 수
    import sqlite3
    g=lambda x:'SEL' if x in('ICN','GMP') else x;d=sqlite3.connect(f);B=dict(d.execute("select uid,base from hr_emp"));R={};n=0;tot=0
    for u,k,l in d.execute("select uid,kind,legs from wk_duties where src='crew' and st<>'cancel' order by uid,s"):R.setdefault(u,[]).append((k,json.loads(l or '[]')))
    for u,L in R.items():
        for i,(k,l) in enumerate(L):
            if k!='hsb':continue
            tot+=1;a=next((x[1] for x in reversed(L[:i]) if x[1]),None);z=next((x[1] for x in L[i+1:] if x[1]),None)
            if a and z and g(a[-1]['to'])!=g(B[u]) and g(a[-1]['to'])==g(z[0]['from']):n+=1
    print('대기 근무',tot);return n
async def main():
    bad=[];E=[];PW='Garrula-2026';DBF='/tmp/vela264s.db'
    for x in ('','-wal','-shm'):
        if os.path.exists(DBF+x):os.unlink(DBF+x)
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:900]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=DBF,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        urllib.request.urlopen(urllib.request.Request(U+'api/g/setup',method='POST',data=json.dumps({'lid':'ocw','nm':'관리자','dept':'운항통제팀','pw':PW}).encode(),headers=H))
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1500,'height':1000});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId','ocw');await A.fill('#lgPw',PW);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000)
            print('seed',await A.evaluate("(async()=>{const r=await window.__g.gApi('POST','admin/seed');return JSON.stringify(r).slice(0,300)})()"));await A.reload();await A.wait_for_timeout(6000);await A.evaluate("go('crw')");await A.wait_for_timeout(3000);await A.screenshot(path='/tmp/d.png');await A.locator('#cwSide [data-v="mo"]').click(timeout=8000);await A.wait_for_selector('[data-cw="cobld"][data-v="now"]',timeout=20000);t0=time.time()
            import sqlite3,datetime;c=sqlite3.connect(DBF,timeout=20);c.execute("INSERT INTO settings(k,v,u) VALUES('crew_wq',?,0) ON CONFLICT(k) DO UPDATE SET v=excluded.v",(datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')+':60000',));c.commit();c.close()   # 명부 만드는 도중에 멈추게
            await A.click('[data-cw="cobld"][data-v="now"]');await A.wait_for_timeout(500);await A.click('#cfmOk')
            await A.wait_for_function("!document.querySelector('.cwautor')&&/완료|멈춤/.test((document.querySelector('.cwstep')||{}).innerText||'')",timeout=480000);t=await A.locator('.cwstep').first.inner_text();n=1
            chk('멈춤' in t and '한도' in t,'1일 한도 앞에서 멈춤',t[-300:])
            while '멈춤' in t and n<7:   # 다음 날로 넘긴 셈: 사용량을 비우고 같은 단추로 이어서
                import sqlite3;c=sqlite3.connect(DBF,timeout=20);u=c.execute("SELECT v FROM settings WHERE k='crew_wq'").fetchone();print('하루 사용량',u);c.execute("UPDATE settings SET v='2026-01-01:'||substr(v,12) WHERE k='crew_wq'");c.commit();c.close()
                await A.reload();await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);await A.evaluate("go('crw')");await A.wait_for_selector('#cwSide [data-v="mo"]',timeout=30000);await A.click('#cwSide [data-v="mo"]');await A.wait_for_selector('[data-cw="cobld"][data-v="now"]',timeout=30000)   # WC1-01: 화면을 새로 열고 이어서
                await A.click('[data-cw="cobld"][data-v="now"]');await A.wait_for_timeout(500);await A.click('#cfmOk');await A.wait_for_timeout(1500);await A.wait_for_function("!document.querySelector('.cwautor')&&/완료|멈춤/.test((document.querySelector('.cwstep')||{}).innerText||'')",timeout=480000);t=await A.locator('.cwstep').first.inner_text();n+=1;print('이어서',n,t[-420:])
            print(round(time.time()-t0),'초',n,'일')
            chk('멈춤' not in t and t.count('완료')==6,'이번 달 확정 · 다음 달 페어링까지 끝',t);await A.screenshot(path=os.path.join(HERE,'shot265_mo.png'))
            m=await A.evaluate("(async()=>{const y=d=>new Date(Date.now()+9*36e5+d*864e5).toISOString().slice(0,7);const r=await window.__g.gApi('GET','crew/month?ym='+y(0));return r;})()");print({k:m.get(k) for k in ('st','pairs','seats','plan','pub','people','budget')});chk(m['st']=='pub' and m['pub']>10000 and m['people']==790 and m['plan']==0,'이번 달 확정 · 승무원 790명 모두(중단 없이 만든 것과 같음)',m);k=await A.evaluate("localStorage.getItem('sdCoPlan')");chk(k is None,'끝나면 보관한 계획을 지움',k)
            await A.evaluate("localStorage.setItem('sdCoPlan',JSON.stringify({v:'now',co:'VL',t:Date.now()-864e5,plan:[{ym:'2026-10',to:'close'}]}))");await A.click('[data-cw="cobld"][data-v="now"]');await A.wait_for_timeout(500);await A.click('#cfmOk');await A.wait_for_timeout(5000);t=await A.locator('.cwstep').first.inner_text();chk('2026년 10월 근태 마감' in t and '2026년 12월 페어링' not in t,'달이 바뀌어도 보관한 처음 계획을 이어서',t[-200:])
            await A.click('#cwSide [data-v="bd"]');await A.wait_for_timeout(4000);await A.screenshot(path=os.path.join(HERE,'shot265_pl.png'));await b.close()
        n=layover_sby(DBF);chk(n==0,'체류 중 자택 대기 0건',n)
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot265: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
