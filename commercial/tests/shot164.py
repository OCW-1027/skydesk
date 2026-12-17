# 3.48.2: 같은 로그인 ID가 둘(다른 기기 · 탭 자료가 합쳐진 경우)이어도 비밀번호가 맞는 쪽으로 로그인 · 계정 관리에 「ID 중복」 표시 · 틀린 비밀번호는 여전히 거절
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':1400,'height':900});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL,wait_until='domcontentloaded')
        await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
        # 같은 ID SD0009 두 개: 앞쪽은 옛 비밀번호(Old-pass-1), 뒤쪽은 지금 비밀번호(New-pass-2)
        await pg.evaluate("""async()=>{const A=DB.adm;const H=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');const mk=async(id,pw,u)=>{A.users[id]={id,lid:'SD0009',nm:'시험',dept:'',role:'A',stn:'',rev:1,pin:await H('tw|'+id+'|'+pw),u};};await mk('UA','Old-pass-1',1000);await mk('UB','New-pass-2',2000);}""")
        async def tryLogin(pw):
            await pg.fill('#lgId','SD0009');await pg.fill('#lgPw',pw);await pg.click('#lgGo');await pg.wait_for_timeout(1200)
            return await pg.evaluate("({hidden:document.getElementById('login').hidden,msg:(document.querySelector('#lg_login .lgmsg')||{}).textContent||'',uid:(DB.ui||{}).uid||''})")
        r=await tryLogin('Wrong-pass-9');chk(not r['hidden'] and '일치하지 않습니다' in r['msg'],'틀린 비밀번호는 거절',r)
        r=await tryLogin('New-pass-2');chk(r['hidden'] and r['uid']=='UB','같은 ID 둘 — 비밀번호가 맞는 뒤쪽 계정으로 로그인',r)
        await pg.click('#meBtn');await pg.click('#meAcct');await pg.wait_for_timeout(500);await pg.click('#tmTab [data-v="users"]');await pg.wait_for_timeout(500)
        t=await pg.evaluate("(document.getElementById('usTbl')||{}).innerText||''");chk(t.count('ID 중복')==2,'계정 관리: 두 줄 모두 「ID 중복」 표시',t[:300])
        await b.close()
    chk(not E,'화면 오류 없음',E[:3])
    print(f'\n== shot164: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
