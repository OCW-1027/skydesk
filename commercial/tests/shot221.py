# 3.134.0 팀 스케줄 — 전사 담당(메이커) 부서 선택 · 팀원 확정 근무 표 · 이름 → 개인 스케줄 창 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8899;U=f'http://localhost:{PORT}/'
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
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('crw')");await A.wait_for_selector('#cwSide [data-v=tm]',state='attached',timeout=60000)
                if await A.locator('.cwnavtg').is_visible():await A.click('.cwnavtg')   # 3.203.0 휴대폰은 메뉴를 펼쳐야 보임
                await A.click('#cwSide [data-v=tm]');await A.wait_for_selector('#cwTmT',timeout=60000)
                t=await A.inner_text('#cwMain');n=await A.locator('#cwTmT tbody tr [data-cwtp]').count()
                chk('확정된 근무만 표시됩니다' in t and n>0,f'{dv}: 팀 스케줄 표 · 승무원 {n}명',t[:200])
                chk(await A.locator('[data-cwtm]').count()>=2,f'{dv}: 부서 선택(전사 담당)')
                await A.click('[data-cwtm]:not([data-cwtm="*"]) >> nth=0');await A.wait_for_timeout(1500);await A.wait_for_selector('#cwTmT',timeout=30000)
                n2=await A.locator('#cwTmT tbody tr [data-cwtp]').count();chk(0<n2<=n,f'{dv}: 부서를 선택하면 그 팀만({n2}명)',[n,n2])
                await A.click('#cwTmT [data-cwtp] >> nth=0');await A.wait_for_selector('#mgDlg:not([hidden])',timeout=15000);dt=await A.inner_text('#mgDlg')
                chk('개인 스케줄' in dt,f'{dv}: 이름 → 개인 스케줄 창',dt[:120]);await A.click('[data-cwtx]')
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv}: 가로 넘침 없음',sw)
                if dv=='PC':await A.screenshot(path='/tmp/shot221_pc.png')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot221:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
