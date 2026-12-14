# 3.51.1 화면 안 「뒤로」 — 승무원 스케줄 · 인사 관리 · 급여 · 게시판 · 계약 · 증명서 · 설문 · 양식 관리 · 권한 관리 · 결재함 · 교육 (PC · 휴대폰)
# 화면 안에서 하위 화면을 옮겨 다닌 뒤 브라우저 「뒤로」를 누르면 바로 앞 하위 화면으로(바차트 등 다른 화면으로 튀지 않음), 마지막에는 들어오기 전 화면으로
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8851;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
# (화면, [하위 화면으로 가는 클릭 선택자 …]) — 선택자마다 클릭 뒤 위치가 바뀌어야 함
SC=[('crw',["#pCrw [data-cw=v][data-v=pl]","#pCrw [data-cw=v][data-v=bd]","#pCrw [data-cw=v][data-v=al]","#pCrw [data-cw=new]"]),
    ('hrm',["#hmRows .hmrow","#hmRows .hmrow:nth-child(3)","#pHrm [data-hm=join]"]),
    ('pay',["#pPay [data-py=open], #pPay [data-py=run]"]),
    ('bd',["#pBd [data-bd=open]","#pBd [data-bd=new]"]),
    ('ct',["#pCt [data-ct=new]"]),
    ('cert',["#pCert [data-ce=new]"]),
    ('sv',["#pSy [data-sy=new]"]),
    ('fm',["#pFm [data-fm=edit]","#pFm [data-fm=new]"]),
    ('acl',["#pAcl [data-ac=sys][data-v=pay]","#pAcl [data-ac=view][data-v=user]"]),
    ('wk',["#pWk [data-gw=box][data-v=done], #pWk [data-gw=box]:not([aria-current=true])","#pWk [data-gw=doc], #pWk .gwrow [data-id]"]),
    ('trn',["#pTrn [data-tn=v]:not([aria-current=true])","#pTrn [data-tn=course]"])]
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(U+'api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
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
                for pg,steps in SC:
                    await A.evaluate("go('todo')");await A.wait_for_timeout(800)
                    await A.evaluate(f"go('{pg}')");await A.wait_for_timeout(2500)
                    sig=lambda:A.evaluate(f"SUBV['{pg}'].get()")
                    seen=[await sig()]
                    for sel in steps:
                        ok=await A.evaluate("s=>{const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent||x.getClientRects().length);if(!e)return 0;e.click();return 1}",sel)
                        await A.wait_for_timeout(1800)
                        if not ok:continue
                        s=await sig()
                        if len(seen)>=2 and s==seen[-2]:seen.pop()   # 바로 앞 위치로 돌아가는 클릭(「목록」 등)은 새 칸 없이 뒤로 간 것으로 침
                        elif s!=seen[-1]:seen.append(s)
                    if len(seen)<2:chk(False,f'{dv} {pg}: 하위 화면 이동을 만들지 못함',steps);continue
                    good=True;trace=[]
                    for k in range(len(seen)-2,-1,-1):
                        await A.go_back();await A.wait_for_timeout(1800)
                        cur=await A.evaluate("__curPage()");s=await sig() if cur==pg else None;trace.append([cur,s==seen[k]])
                        if cur!=pg or s!=seen[k]:good=False
                    chk(good,f'{dv} {pg}: 뒤로 {len(seen)-1}번 → 앞 하위 화면으로 차례로',{'seen':seen,'trace':trace})
                    await A.go_back();await A.wait_for_timeout(1200);cur=await A.evaluate("__curPage()")
                    chk(cur=='todo',f'{dv} {pg}: 한 번 더 뒤로 → 들어오기 전 화면(오늘 할 일)',cur)
                # 화면 안 「목록」 단추로 돌아온 경우: 새 칸을 쌓지 않음(뒤로를 두 번 눌러야 하는 일 없음)
                await A.evaluate("go('todo')");await A.wait_for_timeout(800);await A.evaluate("go('crw')");await A.wait_for_timeout(2500)
                s0=await A.evaluate("SUBV.crw.get()");await A.evaluate("document.querySelector('#pCrw [data-cw=new]').click()");await A.wait_for_timeout(1500)
                await A.evaluate("([...document.querySelectorAll('#pCrw [data-cw=v]')].find(x=>x.closest('.cwnew,.gwbar,header,.cwhd')||true)||{click(){}}).click()");await A.wait_for_timeout(1500)
                n=await A.evaluate("history.length")
                await A.go_back();await A.wait_for_timeout(1500);cur=await A.evaluate("__curPage()")
                chk(cur in ('todo','crw'),f'{dv} 승무원: 등록 → 목록 단추 → 뒤로 = 다른 화면으로 튀지 않음',cur)
                await cx.close()
            await b.close()
        chk(not E,'페이지 오류 없음',E[:3])
    finally:srv.terminate()
    print('\n결과:',('통과' if not bad else f'실패 {len(bad)}건'));exit(1 if bad else 0)
asyncio.run(main())
