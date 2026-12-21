# 3.143.0 D3 자사기 위치 — 서버 adsb(가상 ADS-B, 바깥 접속 없음) · 실시간 운항 화면 표 · 그림, PC · 휴대폰
import asyncio,json,os,re,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8853;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
bad=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:300]))
    if not c:bad.append(m)
async def main():
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_ADSB_FAKE='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,j,_=call('GET','adsb?q=HL8001',None,None);chk(st in (401,403),'로그인 안 하면 거절',[st,j])
        st,j,_=call('GET','adsb',None,ck);chk(st==400,'조회 값 없으면 거절',[st,j])
        st,j,_=call('GET','adsb?q='+','.join(f'HL8{i:03d}' for i in range(31)),None,ck);chk(st==400,'31대는 거절',[st,j])
        st,j,_=call('GET','adsb?q=HL8001,bad!!,HL8002&c=TWB201',None,ck);chk(st==200 and len(j.get('ac',[]))==3 and j.get('src','').startswith('adsb.lol'),'조회 3건(틀린 값은 버림) · 출처 표시',j)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h})
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on && typeof go==='function'",timeout=180000);await A.evaluate("go('live')");await A.wait_for_timeout(1500)
                await A.click('#lvPosGo');await A.wait_for_function("document.querySelectorAll('#lvPosTbl tr').length>1",timeout=20000)
                t=await A.inner_text('#lvPosTbl');m=await A.inner_text('#lvPosMsg')
                chk('수신 중' in t and '대 수신' in m,f'{dv}: 표 · 수신 대수',(t[:200],m))
                chk(await A.evaluate("!!document.querySelector('#lvPosMap svg g[transform]')"),f'{dv}: 위치 그림(비행기)')
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv}: 가로 넘침 없음',sw)
                if dv=='PC':await A.evaluate("document.getElementById('lvPos').scrollIntoView()");await A.screenshot(path='/tmp/shot234.png')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot234:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
