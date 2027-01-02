# 3.138.0 G6 로그인 없이 시연(벨라에어): 로그인 화면 단추 → 브라우저 안 서버로 시작 · 실제 /api/g 요청 0 · 이 기기 저장소 그대로 ·
# 주요 화면에 실제 항공사 이름 · TW 편명 · HL 등록부호가 남지 않음 · 결재 · 승무원 스케줄 화면 자료 · 시연 종료 · 영어 · 휴대폰 폭
import asyncio,os,re,subprocess,sys,time
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8930;U=f'http://localhost:{PORT}/'
BAD=re.compile(r'트리니티|티웨이|Trinity|\bTW\d|\bHL\d{4}\b')
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:300]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_OFF='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv,lang in ((1440,900,'PC','ko'),(390,844,'폰','ko'),(1440,900,'PC 영어','en')):
                cx=await b.new_context(viewport={'width':w,'height':h});NET=[]
                await cx.add_init_script("try{if(!localStorage.getItem('shot230'))localStorage.setItem('shot230','real');localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('request',lambda r:NET.append(r.url) if '/api/g' in r.url else None)
                await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_selector('#lgCode',state='visible',timeout=60000)
                NET.clear();await A.goto(U+'?demo=vela');await A.wait_for_function("window.SD_DEMO&&window.__g&&window.__g.GS.on",timeout=120000);await A.wait_for_timeout(2000)
                chk(await A.locator('#demoChip').count()==1,f'{dv}: 시연 표시 · 종료 단추')
                if lang=='en':chk('Vela Air' in await A.inner_text('#demoChip'),f'{dv}: 영어 표시',await A.inner_text('#demoChip'))
                me=await A.evaluate("window.__g.GS.me&&window.__g.GS.me.nm");chk(me==('Demo Admin' if '영어' in dv else '시연 관리자'),f'{dv}: 시연 계정으로 로그인(영어 화면이면 계정 이름도 영어)',me)
                for pg in (['todo','sched','dash','sis','crw','wk'] if dv=='PC' else ['todo','crw','wk']):
                    await A.evaluate(f"go('{pg}')");await A.wait_for_timeout(2500)
                    t=await A.evaluate("document.body.innerText");L=sorted(set(BAD.findall(t)))
                    chk(not L,f'{dv} · {pg}: 실제 항공사 이름 · TW 편명 · HL 등록부호 없음',L[:8])
                    if pg=='crw':chk(await A.locator('#cwMain').count()==1 and len((await A.inner_text('#cwMain')).strip())>50,f'{dv}: 승무원 스케줄 화면 자료')
                    if pg=='wk':chk(await A.locator('[data-gwck],.gwrw,.gwrm').count()>0 or bool(re.search(r'단체 특가|Group',t)),f'{dv}: 그룹웨어 · 결재 화면 자료')
                    sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv} · {pg}: 가로 넘침 없음',sw)
                if dv=='PC':await A.screenshot(path='/tmp/shot230_pc.png')
                chk(not NET,f'{dv}: 실제 서버(/api/g) 요청 없음',NET[:3])
                await A.click('#demoChip button');await A.wait_for_selector('#lgCode',state='visible',timeout=60000)
                chk(await A.evaluate("sessionStorage.getItem('sdVela')") is None and not await A.evaluate("!!window.SD_DEMO"),f'{dv}: 시연 종료 → 로그인 화면')
                st=await A.evaluate("[localStorage.getItem('shot230'),localStorage.getItem('sdSrv'),localStorage.getItem('tw-barchart-db')]")
                chk(st[0]=='real' and st[2] is None,f'{dv}: 이 기기 저장소 그대로(시연 자료를 남기지 않음)',st)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot230:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
