# 3.89.0 D5 부서별 메뉴: 서버 acl/mods(관리자만 · 모르는 키 · 없는 부서 버림) · acl/me mods(부서 → 본부 → 전체, 관리자 null) · 화면(권한 관리 → 부서별 메뉴 고르기 · 저장) · 직원 화면 메뉴 줄 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8893;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
def mk(ck,lid,nm,dept):
    st,r,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':'E'},ck);assert st==200,(st,r)
    _,_,c=call('POST','login',{'lid':lid,'pw':r['tmp']});uc=c.split(';')[0];pw='New-pass-'+lid+'-9';s2,_,c2=call('POST','pw',{'old':r['tmp'],'pw':pw},uc);assert s2==200
    _,_,c3=call('POST','login',{'lid':lid,'pw':pw});return (c3 or c2 or c).split(';')[0],pw
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        e1,p1=mk(ck,'cc1','객실 직원','객실승무1팀');e2,p2=mk(ck,'sl1','영업 직원','국제영업팀')
        st,j,_=call('GET','acl/mods',None,ck);chk(st==200 and j['mods']['all'] is None and 'sis' in j['keys'] and 'todo' not in j['keys'],'관리자 acl/mods 읽기 — 처음엔 제한 없음',j)
        st,_,_=call('GET','acl/mods',None,e1);st2,_,_=call('POST','acl/mods',{'all':['wk']},e1);chk(st==404 and st2==404,'직원은 acl/mods 읽기 · 저장 불가',[st,st2])
        st,j,_=call('POST','acl/mods',{'all':['wk','og','bogus'],'hq':{'객실본부':['crw','wk','og','att'],'없는본부':['wk']},'dept':{'국제영업팀':['dash','sis','fare','wk'],'없는팀':['wk']}},ck)
        chk(st==200 and j['mods']['all']==['wk','og'] and list(j['mods']['hq'])==['객실본부'] and list(j['mods']['dept'])==['국제영업팀'],'저장: 모르는 키 · 없는 본부 · 부서는 버림',j)
        m1=call('GET','acl/me',None,e1)[1].get('mods');m2=call('GET','acl/me',None,e2)[1].get('mods');ma=call('GET','acl/me',None,ck)[1].get('mods')
        chk(m1==['crw','wk','og','att'] and m2==['dash','sis','fare','wk'] and ma is None,'acl/me: 객실승무1팀 → 본부(객실본부) 설정, 국제영업팀 → 부서 설정, 관리자 → 제한 없음',[m1,m2,ma])
        call('POST','acl/mods',{'all':['wk','og']},ck);m1b=call('GET','acl/me',None,e1)[1].get('mods');chk(m1b==['wk','og'],'본부 설정을 지우면 회사 전체 기본값을 따름',m1b)
        call('POST','acl/mods',{'all':None,'hq':{'객실본부':['crw','wk','og','att']},'dept':{'국제영업팀':['dash','sis','fare','wk']}},ck)
        VIS="[...document.querySelectorAll('#grps button')].filter(b=>b.offsetParent!==null&&getComputedStyle(b).display!=='none').map(b=>b.dataset.g)"
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for lid,pw,dv,exp in (('sl1',p2,'영업 직원',{'home','msg','sal','wk','hr'}),('cc1',p1,'객실 직원',{'home','msg','wk','hr'})):
                cx=await b.new_context(viewport={'width':1440,'height':900});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId',lid);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500)
                g=set(await A.evaluate(VIS));chk(g==exp,f'{dv}: 메뉴 줄이 부서별 메뉴대로(인사는 「내 정보」가 늘 있어 보임, 승무원 스케줄은 승무원 · 담당만)',[sorted(g),sorted(exp)])
                if lid=='sl1':
                    await A.click('#grps [data-g="sal"]');await A.wait_for_timeout(300);t=await A.evaluate("[...document.querySelectorAll('#tabs [role=tab]')].filter(b=>b.offsetParent!==null).map(b=>b.dataset.tab)")
                    chk(set(t)=={'dash','sis','fare'},'영업 직원: 영업 탭은 대시보드 · 실적 분석 · 운임 비교만',t)
                await cx.close()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(1500)
                g=await A.evaluate(VIS);chk(len(g)>=9,f'{dv}: 관리자는 모든 메뉴',g)
                await A.click('#grps [data-g="ref"]');await A.locator('#tabAcl').dispatch_event('click');await A.wait_for_selector('#acSide [data-v="mods"]',timeout=30000);await A.locator('#acSide [data-v="mods"]').dispatch_event('click')
                await A.wait_for_selector('.modt',timeout=20000);t=await A.inner_text('.modt');chk('객실본부' in t and '국제영업팀' in t and '4개' in t,f'{dv}: 부서별 메뉴 — 본부 · 부서 목록과 설정 개수',t[:200])
                if dv=='PC':
                    await A.locator('.modt [data-v="d:객실승무1팀"]').dispatch_event('click');await A.wait_for_timeout(200);inh=await A.inner_text('.modb');chk('본부 설정 또는' in inh and '4개 메뉴' in inh,'객실승무1팀: 본부 설정을 따름 안내',inh[:200])
                    await A.check('.modb [data-mod="own"]');await A.wait_for_timeout(200);await A.locator('.modb [data-mod="k"][data-v="att"]').dispatch_event('click');await A.locator('.modb [data-mod="k"][data-v="trn"]').dispatch_event('click');await A.locator('.modb [data-mod="save"]').dispatch_event('click');await A.wait_for_timeout(600)
                    m=call('GET','acl/me',None,e1)[1].get('mods');chk(sorted(m)==sorted(['crw','wk','og','trn']),'화면에서 객실승무1팀만 따로: 근태 빼고 교육 넣고 저장 → 그 부서 직원 메뉴',m)
                    await A.screenshot(path=os.path.join(HERE,'shot201_pc.png'))
                else:
                    sw=await A.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth})");chk(sw['sw']<=sw['iw'],'폰: 가로 넘침 없음',sw);await A.screenshot(path=os.path.join(HERE,'shot201_ph.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot201: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
