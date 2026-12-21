# (옛 shot211 → 216, 3.132.0에서 번호 옮김) 3.101.1 휴대폰 지구본(기획 → 노선망 · 공항 정보): 손가락으로 공항을 누르면 선택됨(조금 흔들려도) · 두 손가락 확대 뒤에도
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8898;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,p,b=None):
    rq=urllib.request.Request(U+'api/g/'+p,method=m,data=json.dumps(b).encode(),headers=H)
    with urllib.request.urlopen(rq) as r:return r.status
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'})
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=60000)
            await A.click('#grps [data-g="pln"]');await A.locator('#tabNet').dispatch_event('click');await A.wait_for_function("window.__nt&&window.__nt.NT.hit.length>5",timeout=60000)
            ta=await A.evaluate("getComputedStyle(document.getElementById('ntCv')).touchAction");chk(ta=='none','지구본이 손가락 동작을 받음(touch-action: none)',ta)
            for z in (1,6):
                await A.evaluate(f"window.__nt.NT.z={z};window.__nt.redraw()");await A.wait_for_timeout(400)
                h=await A.evaluate("(()=>{const r=document.getElementById('ntCv').getBoundingClientRect();const NT=window.__nt.NT,L=NT.hit.filter(h=>h.x>30&&h.y>30&&h.x<r.width-30&&h.y<r.height-30);const x=L.find(h=>h.s)||L[0];return x?{x:x.x+r.left,y:x.y+r.top,i:x.i}:null})()")
                if not h:chk(False,f'확대 {z}배: 누를 공항이 화면에 없음');continue
                await A.evaluate("window.__nt.NT.sel=null");cdp=await cx.new_cdp_session(A)
                async def touch(t,x,y):await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y}] if t!='touchEnd' else []})
                await touch('touchStart',h['x']+9,h['y']-7);await touch('touchMove',h['x']+12,h['y']-4);await touch('touchEnd',0,0);await A.wait_for_timeout(500)
                sel=await A.evaluate("window.__nt.NT.sel");chk(sel==h['i'],f'확대 {z}배: 손가락이 점에서 조금 비껴 눌러도(약 11px · 흔들림 4px) 공항 선택',[h['i'],sel])
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally: srv.terminate()
    print(f"\n== shot216: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
