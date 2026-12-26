# 3.36.0: 기본 계정 「메이커」(ID 1) · 로그인 화면 항상 표시 — 시험 우회(__SD_NOLOGIN__) 없이 실행
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        for w in (1400,390):
            ctx=await b.new_context(viewport={'width':w,'height':900});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
            await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('login').hidden&&!document.getElementById('lg_login').hidden",timeout=180000)
            r=await pg.evaluate("""(()=>{const A=__tw.DB().adm,m=A.users.MAKER;return {on:A.on,lid:m&&m.lid,nm:m&&m.nm,role:m&&m.role,tmp:!!(m&&m.tmp),view:!document.getElementById('lg_login').hidden};})()""")
            chk(r['view'] and r['on']==1 and r['lid']=='1' and r['nm']=='메이커' and r['role']=='A' and not r['tmp'],f'{w}px 처음 열면 로그인 화면 · 메이커(ID 1, 관리자) 자동 생성',r)
            await pg.screenshot(path=f'/tmp/login{w}.png')
            if w==390:
                sw=await pg.evaluate("[document.documentElement.scrollWidth,innerWidth]");chk(sw[0]<=sw[1],'390px 로그인 화면 가로 스크롤 없음',sw);await ctx.close();continue
            await pg.fill('#lgId','1');await pg.fill('#lgPw','2');await pg.click('#lgGo');await pg.wait_for_timeout(400)
            m=await pg.evaluate("[document.querySelector('#lg_login .lgmsg').textContent,!document.getElementById('login').hidden]")
            chk(m[1] and '일치하지 않습니다' in m[0],'틀린 비밀번호(2)는 거부',m)
            await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=20000)
            r=await pg.evaluate("(()=>({ok:__tw.f?true:false,me:__tw.DB().ui.me,uid:__tw.DB().ui.uid}))()")
            chk(r['me']=='메이커' and r['uid']=='MAKER','ID 1 · 비밀번호 1로 로그인(메이커)',r)
            # 비밀번호를 변경한 뒤 다시 열어도 덮어쓰지 않음
            await pg.evaluate("""(async()=>{const D=__tw.DB();D.adm.users.MAKER.pin='custom-hash';D.adm.users.MAKER.u=Date.now();})()""")
            again=await pg.evaluate("""(async()=>{const before=__tw.DB().adm.users.MAKER.pin;return before;})()""")
            chk(again=='custom-hash','(사전 확인) 변경한 비밀번호 값 보관',again)
            await ctx.close()
        # 이미 메이커가 있고 비밀번호를 변경한 저장 자료: 다시 열어도 그대로 · 1로는 로그인 안 됨
        ctx=await b.new_context(viewport={'width':1400,'height':900});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
        await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=20000)
        await pg.evaluate("""(async()=>{const D=__tw.DB(),x=D.adm.users.MAKER;x.pin=await __tw.f().pinHash('MAKER','777777');x.u=Date.now();__tw.f().saveNow&&__tw.f().saveNow();})()""")
        await pg.wait_for_timeout(1500);await pg.evaluate("try{sessionStorage.clear();localStorage.removeItem('sdAuth')}catch(e){}")
        await pg.reload(wait_until='domcontentloaded');await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
        await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_timeout(500);h1=await pg.evaluate("document.getElementById('login').hidden")
        await pg.fill('#lgId','1');await pg.fill('#lgPw','777777');await pg.click('#lgGo');await pg.wait_for_timeout(800);h2=await pg.evaluate("document.getElementById('login').hidden")
        chk((not h1) and h2,'비밀번호를 변경하면 다시 열어도 유지(1은 거부, 새 비밀번호로 로그인)',[h1,h2])
        await ctx.close()
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot96' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
