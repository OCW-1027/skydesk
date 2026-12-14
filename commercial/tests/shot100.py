# 3.37.3: 내 이름 단추 → 메뉴(이름 · ID · 권한, 내 계정, 로그아웃) — PC · 휴대폰, 바깥 누름 · Esc 닫기, 로그아웃 → 로그인 화면 · 보안 기록
# 실제 로그인(ID 1 · 비밀번호 1)으로 실행 — 시험 우회 없음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def login(pg,i,p):
    await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
    await pg.fill('#lgId',i);await pg.fill('#lgPw',p);await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=30000);await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if not c:bad.append(m)
        for w,h,n in [(1400,900,'PC'),(390,844,'390px')]:
            ctx=await b.new_context(viewport={'width':w,'height':h});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
            await pg.goto(URL,wait_until='domcontentloaded');await login(pg,'1','1')
            await pg.click('#meBtn');await pg.wait_for_timeout(150)
            r=await pg.evaluate("""(()=>{const m=document.getElementById('meMenu'),r=m.getBoundingClientRect();return {vis:!m.hidden&&r.width>0,hd:document.getElementById('meHd').innerText,items:[...m.querySelectorAll('button')].map(b=>b.innerText),inView:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,rc:[r.left,r.top,r.right,r.bottom,innerWidth,innerHeight,document.documentElement.clientWidth,scrollX,scrollY],exp:document.getElementById('meBtn').getAttribute('aria-expanded')}})()""")
            chk(r['vis'] and r['items']==['내 계정 · 비밀번호 변경','로그아웃'] and '메이커' in r['hd'] and 'ID 1' in r['hd'] and '관리자' in r['hd'],f'{n} 이름 단추 → 메뉴(이름 · ID · 권한 · 내 계정 · 로그아웃)',r)
            chk(r['inView'] and r['exp']=='true',f'{n} 메뉴가 화면 안 · aria-expanded',r)
            await pg.screenshot(path=os.path.join(HERE,f'shot100_{n}.png'),clip={'x':0,'y':0,'width':w,'height':260})
            await pg.mouse.click(w//2,h-40);await pg.wait_for_timeout(100)
            chk(await pg.evaluate("document.getElementById('meMenu').hidden"),f'{n} 바깥 누르면 닫힘')
            await pg.click('#meBtn');await pg.keyboard.press('Escape');await pg.wait_for_timeout(100)
            chk(await pg.evaluate("document.getElementById('meMenu').hidden"),f'{n} Esc로 닫힘')
            await pg.click('#meBtn');await pg.click('#meAcct');await pg.wait_for_timeout(200)
            chk(await pg.evaluate("!document.getElementById('team').hidden&&!document.getElementById('meMenu').hidden===false"),f'{n} 「내 계정」 → 계정 화면')
            await pg.evaluate("document.getElementById('team').hidden=true;document.body.classList.remove('modal')")
            await pg.click('#meBtn');await pg.click('#meOut');await pg.wait_for_timeout(300)
            r=await pg.evaluate("""(()=>{const D=__tw.DB(),F=__tw.f();return {login:!document.getElementById('login').hidden,me:document.getElementById('meBtn').hidden,menu:document.getElementById('meMenu').hidden,ok:F.auth().ok,aud:Object.values(D.aud||{}).filter(r=>r.t==='logout').length}})()""")
            chk(r['login'] and r['me'] and r['menu'] and r['ok'] is False and r['aud']>=1,f'{n} 「로그아웃」 → 로그인 화면 · 이름 단추 숨김 · 보안 기록',r)
            await ctx.close()
        chk(not E,'페이지 오류 없음',E[:3])
        await b.close()
        print('결과:', '통과' if not bad else '실패 %d건'%len(bad), bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
