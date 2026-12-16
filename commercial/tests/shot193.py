# 3.80.2 사용자 등록 · 수정: 부서를 조직도에서 고름(본부 → 부서 칩) · 조직도에 없는 부서 막음 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8888;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
PW='Garrula-2026'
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
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':PW});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h})
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U,wait_until='domcontentloaded')
                await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw',PW);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on&&(window.__g.GS.depts||[]).length>3",timeout=60000)
                await A.click('#meBtn');await A.click('#meAcct');await A.click('#tmTab [data-v="users"]');await A.wait_for_selector('#usTbl tr:nth-child(2) [data-se]',timeout=30000)
                r=await A.evaluate("({ro:document.getElementById('usDept').readOnly,w:!document.getElementById('usDpW').hidden,hq:[...document.querySelectorAll('#usDpW [data-usd=h]')].map(x=>x.dataset.v),dp:document.querySelectorAll('#usDpW [data-usd=d]').length})")
                chk(r['ro'] and r['w'] and len(r['hq'])>=3 and r['dp']==0,f'{dv}: 부서 칸은 직접 입력 안 됨 · 본부 칩 표시(본부 고르기 전에는 부서 칩 없음)',r)
                hq=r['hq'][1];await A.click(f'#usDpW [data-usd=h][data-v="{hq}"]')
                d=await A.evaluate("[...document.querySelectorAll('#usDpW [data-usd=d]')].map(x=>x.dataset.v)")
                exp=await A.evaluate(f"window.__g.GS.depts.filter(x=>(x.hq||x.nm)==={json.dumps(hq,ensure_ascii=False)}).map(x=>x.nm)")
                chk(len(d)>=1 and sorted(d)==sorted(exp) and d[0]==(hq if hq in exp else d[0]),f'{dv}: 본부를 누르면 그 본부의 부서 칩(본부 자신 먼저)',[hq,d,exp])
                pick=d[-1];await A.click(f'#usDpW [data-usd=d][data-v="{pick}"]')
                v=await A.evaluate("document.getElementById('usDept').value");on=await A.evaluate(f"document.querySelector('#usDpW [data-usd=d][data-v=\"{pick}\"]').getAttribute('aria-pressed')")
                chk(v==pick and on=='true',f'{dv}: 부서 칩을 누르면 부서 칸에 들어가고 눌린 표시',[v,on])
                if dv=='PC':
                    await A.fill('#usNm','부서고름');await A.evaluate("document.querySelectorAll('#usPg [data-pg]').forEach(i=>{i.checked=['todo','msg'].includes(i.dataset.pg);})");await A.click('#usSave');await A.wait_for_selector('#usIss:not([hidden])',timeout=15000)
                    st,j,_=call('GET','admin/users',None,ck);x=[u for u in j['users'] if u['nm']=='부서고름']
                    chk(len(x)==1 and x[0]['dept']==pick,'PC: 고른 부서로 ID 발급(서버에 저장)',x)
                    await A.evaluate("document.getElementById('usDept').value='조직도밖팀'");await A.fill('#usNm','밖사람');await A.click('#usSave');await A.wait_for_timeout(800);m=await A.inner_text('#usMsg')
                    chk('조직도에 없습니다' in m,'PC: 조직도에 없는 부서는 발급 막음(화면)',m)
                    await A.click('#usNew');await A.wait_for_timeout(300);r2=await A.evaluate("({v:document.getElementById('usDept').value,dp:document.querySelectorAll('#usDpW [data-usd=d]').length})")
                    await A.fill('#usNm','부서없음사람');await A.click('#usSave');await A.wait_for_timeout(800);m2=await A.inner_text('#usMsg')
                    chk(r2['v']=='' and r2['dp']==0 and '부서를 조직도에서 골라' in m2,'PC: 새 사용자 → 부서 비움 · 부서 없이 발급 안 됨',[r2,m2])
                    await A.click(f'#usTbl tr:has-text("부서고름") [data-se]');await A.wait_for_timeout(400)
                    r3=await A.evaluate("({v:document.getElementById('usDept').value,on:[...document.querySelectorAll('#usDpW [aria-pressed=true]')].map(x=>x.dataset.v)})")
                    chk(r3['v']==pick and pick in r3['on'],'PC: 수정할 사람을 고르면 그 부서와 본부가 눌린 상태로',r3)
                    # W539-02: 조직도에서 빠진 옛 부서 — 이름만 고치면 저장, 부서 비우기도 수정에서는 저장
                    await A.evaluate(f"window.__g.GS.depts=window.__g.GS.depts.filter(d=>d.nm!=={json.dumps(pick,ensure_ascii=False)})");await A.click(f'#usTbl tr:has-text("부서고름") [data-se]');await A.wait_for_timeout(300);await A.fill('#usNm','부서고름2');await A.click('#usSave');await A.wait_for_timeout(1200)
                    st,j,_=call('GET','admin/users',None,ck);x=[u for u in j['users'] if u['nm']=='부서고름2'];m3=await A.inner_text('#usMsg')
                    chk(len(x)==1 and x[0]['dept']==pick and '저장됨' in m3,'W539-02 PC: 조직도에서 빠진 옛 부서 그대로 이름만 수정 → 저장',[x,m3])
                    await A.click(f'#usTbl tr:has-text("부서고름2") [data-se]');await A.wait_for_timeout(300);await A.click('#usDpW [data-usd=x]');await A.click('#usSave');await A.wait_for_timeout(1200)
                    st,j,_=call('GET','admin/users',None,ck);x=[u for u in j['users'] if u['nm']=='부서고름2']
                    chk(len(x)==1 and not x[0]['dept'],'W539-02 PC: 수정에서 부서 비우기(소속 해제) 저장',x)
                    await A.screenshot(path=os.path.join(HERE,'shot193_pc.png'),clip={'x':0,'y':0,'width':1440,'height':900})
                else:
                    sw=await A.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,wrap:[...document.querySelectorAll('#usDpW button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>40).map(x=>x.innerText)})")
                    chk(sw['sw']<=sw['iw'] and not sw['wrap'],'폰: 가로 넘침 없음 · 칩 안 줄바꿈 없음',sw)
                    await A.evaluate("document.getElementById('usDpW').scrollIntoView()");await A.screenshot(path=os.path.join(HERE,'shot193_ph.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot193: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
