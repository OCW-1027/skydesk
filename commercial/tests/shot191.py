# 3.78.0 급여 → 算定基礎(일본 標準報酬月額 정기 결정) 화면 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8889;U=f'http://localhost:{PORT}/'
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
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide [data-v=st]',timeout=30000);await A.click('#pySide [data-v=st]');await A.wait_for_selector('.sttbl',timeout=15000)
                t=await A.evaluate("document.getElementById('pyMain').textContent");n=await A.evaluate("document.querySelectorAll('.sttbl tbody tr').length")
                ys=await A.evaluate("[...document.querySelectorAll('[data-st=y]')].map(x=>x.textContent)");await A.click('[data-st=y]>>nth=0');await A.wait_for_function("document.querySelector('[data-st=y][aria-pressed=true]')&&document.querySelector('[data-st=y][aria-pressed=true]').textContent===%s"%json.dumps(ys[0]),timeout=10000)
                chk(n>=5 and '算定基礎届' in t and '명세 없음' in t and '9월' in t and len(ys)==2,f'{dv}: 算定基礎 — 일본 직원 목록 · 4 ~ 6월 명세 없으면 안내 · 연도 칩',[n,ys,t[:120]])
                if dv=='폰':
                    m=await A.evaluate("(()=>({sw:document.documentElement.scrollWidth,mx:Math.max(...[...document.querySelectorAll('#pyMain button,#pyMain td')].map(e=>e.getBoundingClientRect().right)),wrap:[...document.querySelectorAll('#pyMain button')].filter(x=>x.offsetHeight&&x.getClientRects().length>1).length}))()")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['wrap'],'폰: 算定基礎 — 가로 넘침 · 단추 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot191_ph.png'))
                else:await A.screenshot(path=os.path.join(HERE,'shot191_pc.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot191: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
