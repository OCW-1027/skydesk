# 3.83.0 D4: 홈 「재직 인원」 · 경영 지표 「인원 요약」 (PC · 휴대폰)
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
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000)
                await A.evaluate("go('todo')");await A.wait_for_selector('#hmKpi [data-hk="hc"]',timeout=30000)
                st,j,_=call('GET','hr/hc',None,ck);on=sum(r['on'] for r in j['rows'])
                t=await A.inner_text('#hmKpi [data-hk="hc"]')
                chk(f'{on:,}명' in t and '휴직' in t and '계약 만료 90일' in t,f'{dv}: 홈 「재직 인원」 = 서버 인원 요약 합계',[t,on])
                await A.click('#hmKpi [data-hk="hc"]');await A.wait_for_function("!document.getElementById('pHrm').hidden",timeout=15000)
                chk(True,f'{dv}: 「재직 인원」 누르면 인사 관리')
                await A.evaluate("go('kpi')");await A.wait_for_selector('#kpDoc .hcsec .hctbl tbody tr.tot',timeout=30000)
                r=await A.evaluate("({n:document.querySelectorAll('#kpDoc .hctbl tbody tr').length,tot:document.querySelector('#kpDoc .hctbl tr.tot td:nth-child(2)').textContent,sw:document.documentElement.scrollWidth,iw:innerWidth})")
                chk(r['n']==len(j['rows'])+1 and r['tot']==f'{on:,}',f'{dv}: 경영 지표 「인원 요약」 본부별 표 · 합계',r)
                if dv=='폰':chk(r['sw']<=r['iw'],'폰: 가로 넘침 없음(표는 자체 스크롤)',r)
                await A.evaluate("document.querySelector('#kpDoc .hcsec').scrollIntoView()");await A.screenshot(path=os.path.join(HERE,f'shot196_{"pc" if dv=="PC" else "ph"}.png'))
                await cx.close()
            # 인사 조회 권한 없는 직원: 홈에 타일 없음
            st,j2,_=call('POST','admin/users',{'lid':'d4x','nm':'영업 직원','dept':'영업기획팀'},ck);tmp=j2['tmp'];st,j3,c=call('POST','login',{'lid':'d4x','pw':tmp});cz=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'D4-pass-2026-x'},cz)
            cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':cz.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await A.evaluate("go('todo')");await A.wait_for_selector('#hmKpi .hmk',timeout=30000);await A.wait_for_timeout(2500)
            chk(await A.evaluate("!document.querySelector('#hmKpi [data-hk=\"hc\"]')"),'인사 조회 권한 없는 직원은 「재직 인원」 타일 없음')
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot196: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
