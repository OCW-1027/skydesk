# W524-01 · 08: 편 상세 「승무원 편성」 — 늦게 온 다른 편 응답을 버림(GD에 다른 편 명단이 들어가지 않음), 구분을 변경해도 이름 · 메모 유지
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8878;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
            await A.evaluate("go('chart')");await A.wait_for_timeout(4000)
            L=await A.evaluate("[...document.querySelectorAll('.bar.leg[data-id]')].map(x=>x.dataset.id).filter(x=>/\\|\\d{4}-\\d\\d-\\d\\d\\|/.test(x)).slice(5,7)")
            for n,k in enumerate(L):   # 그 편으로 페어링을 만들어 둠(편 키 = 편명|날짜|출발)
                fn,d,fr=k.split('|');t0=int(time.mktime(time.strptime(d+' 10:00','%Y-%m-%d %H:%M'))*1000)-9*3600e3+time.timezone*1000
                call('POST','crew/pairs',{'rows':[{'code':f'GDT{n}','kind':'flt','s':int(t0),'e':int(t0+6*3600e3),'acType':'A321','base':'ICN','need':{'CAP':1,'FO':1},'legs':[{'fl':fn,'dep':int(t0+3600e3),'arr':int(t0+3*3600e3),'from':fr,'to':'NRT','k':k}]}]},ck)
            await A.close();A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await A.evaluate("go('chart')");await A.wait_for_timeout(4500)
            ids=[k for k in L if k];rs=[call('GET','crew/leg?k='+urllib.parse.quote(k),None,ck)[1] for k in ids]
            chk(len(ids)==2 and all(len(x.get('pairs',[]))==1 for x in rs),'페어링이 있는 편 두 개',[ids,[len(x.get('pairs',[])) for x in rs]])
            if len(ids)==2:
                slow=ids[0]
                async def rt(route):
                    if urllib.parse.unquote(route.request.url).endswith('k='+slow):await asyncio.sleep(2.5)
                    await route.continue_()
                await A.route(re.compile(r'.*/api/g/crew/leg\?.*'),rt)
                op="id=>{const e=[...document.querySelectorAll('.bar.leg[data-id]')].find(x=>x.dataset.id===id);e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));e.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));e.click();}"
                await A.evaluate(op,ids[0]);await A.wait_for_timeout(300);await A.evaluate(op,ids[1]);await A.wait_for_timeout(4000)
                _,jb,_=call('GET','crew/leg?k='+urllib.parse.quote(ids[1]),None,ck);_,ja,_=call('GET','crew/leg?k='+urllib.parse.quote(ids[0]),None,ck)
                r=await A.evaluate("({k:(document.getElementById('crLegBox')||{dataset:{}}).dataset.k,t:(document.getElementById('crLegBox')||{}).innerText||''})")
                codesB=[x['code'] for x in jb.get('pairs',[])];codesA=[x['code'] for x in ja.get('pairs',[])]
                chk(r['k']==ids[1] and all(c in r['t'] for c in codesB) and not any(c in r['t'] for c in codesA if c not in codesB),'W524-01 늦게 온 이전 편 응답은 버리고 지금 편 명단만',{'k':r['k'],'B':codesB,'A':codesA})
                await A.fill('#crlNm','점검 옵저버');await A.fill('#crlNote','국토부');await A.click('[data-crl=kind][data-v=ins]')
                v=await A.evaluate("[document.getElementById('crlNm').value,document.getElementById('crlNote').value,document.querySelector('[data-crl=kind][data-v=ins]').getAttribute('aria-pressed')]")
                chk(v==['점검 옵저버','국토부','true'],'W524-08 구분을 변경해도 이름 · 메모 그대로',v)
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot174:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
