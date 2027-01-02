# 3.90.1 E8-⑤ 계획 정지 · 장애 공지: 관리자만 올림 · cfg(로그인 전)에 보임 · 종료 시각 지나면 안 보임 · 로그인 화면 · 앱 화면 띠 · 닫기 · 내리기 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8895;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0]
        st,r,_=call('POST','admin/users',{'lid':'e1','nm':'직원','dept':'영업기획팀','role':'E'},ck);_,_,c1=call('POST','login',{'lid':'e1','pw':r['tmp']});e1=c1.split(';')[0]
        st,_,_=call('POST','admin/sysntc',{'kind':'plan','ttl':'x'},e1);chk(st in (403,404),'직원은 공지 못 올림',st)
        now=int(time.time()*1000)
        st,j,_=call('POST','admin/sysntc',{'kind':'plan','ttl':'점검','to':now-1000},ck);chk(st==400,'종료 시각이 지난 공지는 거절',j)
        st,j,_=call('POST','admin/sysntc',{'kind':'plan','ttl':'12/20 02:00 ~ 04:00 시스템 점검','body':'점검 중에는 Garrula · 결재를 사용할 수 없습니다.','from':now+3600e3,'to':now+7200e3},ck);chk(st==200,'관리자 공지 올리기',j)
        _,cf,_=call('GET','cfg');chk(cf.get('ntc',{}).get('ttl','').startswith('12/20') and cf['ntc']['kind']=='plan','로그인 전 cfg에 공지',cf.get('ntc'))
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((390,844,'폰'),(1440,900,'PC')):
                cx=await b.new_context(viewport={'width':w,'height':h});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_selector('#sysNtc',timeout=120000);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=120000)
                vis=await A.evaluate("(()=>{const r=document.getElementById('sysNtc').getBoundingClientRect(),e=document.elementFromPoint(r.left+30,r.top+r.height/2);return {h:r.height,top:r.top,mine:!!e&&!!e.closest('#sysNtc'),t:document.getElementById('sysNtc').innerText,sw:document.documentElement.scrollWidth,iw:innerWidth}})()")
                chk(vis['mine'] and '계획 정지' in vis['t'] and vis['sw']<=vis['iw'],f'{dv}: 로그인 화면 맨 위에 공지 띠(가려지지 않음 · 가로 넘침 없음)',vis)
                await A.screenshot(path=os.path.join(HERE,f'shot203_{"pc" if dv=="PC" else "ph"}.png'))
                if dv=='PC':
                    await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=60000)
                    chk(await A.evaluate("!!document.getElementById('sysNtc')"),'로그인 후에도 띠')
                    await A.click('#sysNtc .snx');await A.reload();await A.wait_for_function("window.__g&&window.__g.GS",timeout=120000);await A.wait_for_timeout(2500)
                    chk(not await A.evaluate("!!document.getElementById('sysNtc')"),'닫으면 그 창에서는 다시 안 보임')
                    await A.click('#grps [data-g="ref"]');await A.locator('#tabAcl').dispatch_event('click');await A.wait_for_selector('#acSide [data-v="ntc"]',timeout=30000);await A.locator('#acSide [data-v="ntc"]').dispatch_event('click')
                    await A.wait_for_selector('[data-ntc="post"]',timeout=20000);t=await A.inner_text('#acMain');chk('지금 게시 중' in t and '시스템 점검' in t,'관리 화면: 지금 게시 중',t[:120])
                    await A.locator('[data-ntc="k"][data-v="down"]').click();await A.fill('#ntT','결재 화면 장애');await A.click('[data-ntc="post"]');await A.wait_for_timeout(500)
                    _,cf,_=call('GET','cfg');chk(cf.get('ntc',{}).get('kind')=='down' and cf['ntc']['ttl']=='결재 화면 장애' and await A.evaluate("document.getElementById('sysNtc').innerText.includes('장애')"),'관리 화면에서 장애 공지로 변경해 올림 → 바로 띠',cf.get('ntc'))
                    A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.click('[data-ntc="off"]');await A.click('#cfmOk');await A.wait_for_timeout(600)
                    _,cf,_=call('GET','cfg');chk('ntc' not in cf and not await A.evaluate("!!document.getElementById('sysNtc')"),'내리기 → cfg에 없음 · 띠 사라짐',cf.get('ntc'))
                    _,au,_=call('GET','admin/audit?k=all&n=50',None,ck);acts=[x.get('act') for x in au.get('rows',[])];chk('sysntc_set' in acts and 'sysntc_off' in acts,'감사 기록',acts[:8])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot203: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
