# 3.142.0 홈 꾸미기 — 상단 디자인 4 · 강조 색 · 글자 크기 · 배치 · 칸 끄기 · 추천 구성, 계정에 저장(다른 기기에서도 같음), PC · 휴대폰 가로 넘침 없음
import asyncio,json,os,re,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8852;U=f'http://localhost:{PORT}/'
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
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,j,_=call('POST','ui',{'v':'x'*10},ck);chk(st==400,'서버: 틀린 설정 거절',[st,j])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def dev(w,h):
                cx=await b.new_context(viewport={'width':w,'height':h})
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on && typeof go==='function'",timeout=180000);await A.evaluate("go('todo')");await A.wait_for_timeout(2500)
                return cx,A
            cx,A=await dev(1440,900)
            await A.click('#hmDeco');await A.wait_for_selector('#hmdPanel:not([hidden]) .hmdrow');t=await A.inner_text('#hmdPanel')
            chk('상단 디자인' in t and '노선망' in t and '출발 안내판' in t and '내 계정에 저장' in t,'PC: 홈 꾸미기 창',t[:200])
            for k,need in (('net','svg'),('tl','.hxtl'),('fid','.hxfid')):
                await A.click(f'#hmdPanel [data-hmd="hero"][data-v="{k}"]');await A.wait_for_timeout(900)
                ok=await A.evaluate(f"document.getElementById('pTodo').dataset.hero==='{k}' && !!document.querySelector('#hxVis {need}') && !document.getElementById('hxVis').hidden")
                chk(ok,f'PC: 상단 디자인 {k}')
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=1441,f'PC {k}: 가로 넘침 없음',sw)
                await A.evaluate("document.getElementById('hmdPanel').hidden=true");await A.screenshot(path=f'/tmp/shot233_{k}.png');await A.evaluate("document.getElementById('hmdPanel').hidden=false")
            await A.click('#hmdPanel [data-hmd="acc"][data-v="teal"]');await A.wait_for_timeout(400)
            chk(await A.evaluate("getComputedStyle(document.getElementById('pTodo')).getPropertyValue('--hmacc').trim()")=='#0f766e','PC: 강조 색 청록')
            await A.click('#hmdPanel [data-hmd="kpi"]');await A.wait_for_timeout(400);chk(await A.evaluate("document.getElementById('hmKpi').hidden"),'PC: 현황 칸 끄기')
            bx=await A.evaluate("[...document.querySelectorAll('#hmdPanel [data-hmd=box]')].map(x=>x.dataset.v)");chk(len(bx)>=2,'PC: 오른쪽 상자 목록',bx)
            if bx:
                await A.click(f'#hmdPanel [data-hmd="box"][data-v="{bx[0]}"]');await A.wait_for_timeout(400)
                chk(await A.evaluate("t=>[...document.querySelectorAll('#hmSide > .hmbox')].some(x=>x.hidden&&x.querySelector('h4')?.dataset.k===t)",bx[0]),f'PC: 상자 끄기({bx[0]})')
            await A.wait_for_timeout(1200);st,j,_=call('GET','ui',None,ck);v=j.get('v') or {}
            chk(v.get('hero')=='fid' and v.get('acc')=='teal' and v.get('kpi')==0 and bx and bx[0] in v.get('off',[]),'서버에 내 설정 저장',v)
            await cx.close()
            cx,A=await dev(390,844)
            chk(await A.evaluate("document.getElementById('pTodo').dataset.hero")=='fid','휴대폰(다른 기기): 같은 설정(출발 안내판)')
            sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=391,'휴대폰: 가로 넘침 없음',sw);await A.screenshot(path='/tmp/shot233_m_fid.png')
            for k in ('net','tl'):
                await A.click('#hmDeco');await A.wait_for_selector('#hmdPanel:not([hidden])');await A.click(f'#hmdPanel [data-hmd="hero"][data-v="{k}"]');await A.wait_for_timeout(900)
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=391,f'휴대폰 {k}: 가로 넘침 없음',sw)
                await A.evaluate("document.getElementById('hmdPanel').hidden=true");await A.screenshot(path=f'/tmp/shot233_m_{k}.png')
            await A.click('#hmDeco');await A.click('#hmdPanel [data-hmd="pre"][data-v="0"]');await A.wait_for_timeout(800)
            chk(await A.evaluate("document.getElementById('pTodo').dataset.hero==='base' && !document.getElementById('hmKpi').hidden"),'추천 구성 「기본 구성」으로 되돌리기')
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot233:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
