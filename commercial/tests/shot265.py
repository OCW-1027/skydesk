# 3.179.1 첫 설정에서 조직 · 인사 시연 자료를 먼저 넣은 뒤에도 시연 회사 자료가 끝까지 만들어지는지(지난달 급여 마감 포함)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8965;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':U[:-1],'Content-Type':'application/json'}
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
            await A.click('[data-cw="cobld"][data-v="now"]');await A.wait_for_timeout(500);await A.click('#cfmOk')
            await A.wait_for_function("!document.querySelector('.cwautor')&&/완료|멈춤/.test((document.querySelector('.cwstep')||{}).innerText||'')",timeout=480000);t=await A.locator('.cwstep').first.inner_text();print(round(time.time()-t0),'초');print(t)
            chk('멈춤' not in t and t.count('완료')==6 and '빈 자리 0' in t,'이번 달 확정 · 다음 달 페어링까지 끝',t);await A.screenshot(path=os.path.join(HERE,'shot265_mo.png'))
            m=await A.evaluate("(async()=>{const y=d=>new Date(Date.now()+9*36e5+d*864e5).toISOString().slice(0,7);const r=await window.__g.gApi('GET','crew/month?ym='+y(0));return r;})()");print({k:m.get(k) for k in ('st','pairs','seats','plan','pub','people','budget')});chk(m['st']=='pub' and m['pub']>5000,'이번 달 확정 상태',m)
            await A.click('#cwSide [data-v="bd"]');await A.wait_for_timeout(4000);await A.screenshot(path=os.path.join(HERE,'shot265_pl.png'));await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot265: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
