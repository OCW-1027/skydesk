# 로그인(빌드 3.21.0): 계정 없음 → 바로 시작, 관리자 ID 발급 → 다시 열면 로그인, 임시 비밀번호 변경, 로그아웃, 복구 코드, 연속 실패 잠금, 휴대폰 화면
import asyncio,re
from playwright.async_api import async_playwright
URL='file:///home/claude/barchart2/dist/index.html'
V="[...document.querySelectorAll('#login section')].filter(s=>!s.hidden).map(s=>s.id).join()"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        cx=await b.new_context(viewport={'width':1440,'height':900});pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.goto(URL);await pg.wait_for_timeout(1800)
        print('1 3.36.0 기본 계정 → login shown:',not await pg.evaluate("document.getElementById('login').hidden"),'| saveState:',repr(await pg.inner_text('#saveState')))
        await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_timeout(1200);print('  maker in:',await pg.evaluate("document.getElementById('login').hidden"))
        await pg.evaluate("(()=>{const D=__tw.DB();D.adm.users.MAKER.del=1;D.adm.on=0;__tw.f().saveNow();})()");await pg.wait_for_timeout(600)   # 메이커를 지운 상태 = 예전 「첫 관리자 발급」 흐름
        await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.click('#tmTab button[data-v="users"]');print('  note:',(await pg.inner_text('#usNote'))[:60],'| btn:',await pg.inner_text('#usSave'))
        await pg.fill('#usNm','오창우');await pg.fill('#usDept','도쿄지사');await pg.click('#usSave');await pg.wait_for_timeout(400)
        t=await pg.inner_text('#usIss');pw=re.search(r'임시 비밀번호\s*(\S+)',t).group(1);rc=re.search(r'복구 코드\s*(\S+)',t).group(1);print('2 issued:',t.split('\n')[0],'| rc len',len(rc))
        await pg.click('#tmTab button[data-v="users"]');await pg.fill('#usNm','김영업');await pg.fill('#usDept','영업부');await pg.click('#usSave');await pg.wait_for_timeout(400)
        t2=await pg.inner_text('#usIss');print('  user2:',t2.split('\n')[0],'| table rows',await pg.locator('#usTbl tr').count())
        await pg.reload();await pg.wait_for_selector('#lgId',state='visible');print('3 reload view:',await pg.evaluate(V))
        for i in range(5):
            await pg.fill('#lgId','SD0001');await pg.fill('#lgPw','x'+str(i));await pg.click('#lgGo');await pg.wait_for_timeout(150)
        print('4 lockout:',await pg.inner_text('#lg_login .lgmsg'))
        await pg.reload();await pg.wait_for_timeout(1500);await pg.fill('#lgId','sd0001');await pg.fill('#lgPw',pw);await pg.click('#lgGo');await pg.wait_for_timeout(300);print('5 change view:',await pg.evaluate(V),await pg.inner_text('#lgChWho'))
        await pg.fill('#lgChP1',pw);await pg.fill('#lgChP2',pw);await pg.click('#lgChGo');await pg.wait_for_timeout(300);print('  same pw:',await pg.inner_text('#lg_change .lgmsg'))
        await pg.fill('#lgChP1','oh123456');await pg.fill('#lgChP2','oh123456');await pg.click('#lgChGo');await pg.wait_for_timeout(1200)
        print('6 in:',await pg.inner_text('#meBtn'),'| role',await pg.evaluate("myRole()"),'| page',await pg.evaluate("[...document.querySelectorAll('#tabs button[aria-selected=true]')].map(b=>b.dataset.tab).join()"))
        await pg.click('#meBtn');await pg.click('#meAcct');await pg.wait_for_timeout(300);   # 3.37.3: 이름 단추 → 메뉴 → 내 계정
        print('7 acct:',(await pg.inner_text('#acInfo')).replace('\n',' ')[:120])
        await pg.click('#acOut');await pg.wait_for_timeout(400);print('8 logout view:',await pg.evaluate(V),await pg.inner_text('#lg_login .lgmsg'))
        await pg.click('#lgForgotL');await pg.fill('#lgFgId','SD0001');await pg.fill('#lgFgRc',rc.lower());await pg.fill('#lgFgP1','reset999');await pg.fill('#lgFgP2','reset999');await pg.click('#lgFgGo');await pg.wait_for_timeout(1000)
        print('9 forgot:',await pg.evaluate(V),await pg.inner_text('#lg_login .lgmsg'),'|',await pg.inner_text('#lg_forgot .lgmsg'))
        await pg.wait_for_selector('#lgPw',state='visible');await pg.fill('#lgPw','reset999');await pg.check('#lgKeep');await pg.click('#lgGo');await pg.wait_for_timeout(1200);print('10 after reset in:',await pg.evaluate("document.getElementById('login').hidden"))
        pg2=await cx.new_page();await pg2.goto(URL);await pg2.wait_for_timeout(1800);print('11 keep → new tab login hidden:',await pg2.evaluate("document.getElementById('login').hidden"))
        m=await b.new_context(**p.devices['Galaxy S9+']);mp=await m.new_page();await mp.goto(URL);await mp.wait_for_timeout(1500);print('12 mobile fresh login hidden:',await mp.evaluate("document.getElementById('login').hidden"))
        print('errs',E);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
