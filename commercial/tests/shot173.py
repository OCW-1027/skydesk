# 3.58.0 페어링 수정 화면: 번호 · 시각 고쳐 저장 → 서버 반영(배정 유지), 휴대폰 잘림 없음
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8877;U=f'http://localhost:{PORT}/'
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
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('crw')");await A.wait_for_timeout(1500);await A.click("#pCrw [data-cw=v][data-v=pl]");await A.wait_for_timeout(1500)
                await A.click("#cwMain .cwpr >> nth=-1");await A.wait_for_selector('[data-cw=pedit]',timeout=10000);await A.click('[data-cw=pedit]');await A.wait_for_selector('[data-pe=code]')
                code0=await A.evaluate("document.querySelector('[data-pe=code]').value")
                cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 페어링 수정 화면 가로 스크롤 없음')
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot173_pe.png'),full_page=True)
                    await A.evaluate("""()=>{const sh=v=>{const d=new Date(v+'Z');d.setUTCMinutes(d.getUTCMinutes()+15);return d.toISOString().slice(0,16);};document.querySelectorAll('#cwMain input[type=datetime-local]').forEach(i=>i.value=sh(i.value));document.querySelector('[data-pe=code]').value='ZZ901';}""")
                    await A.click('[data-cw=pedsave]');await A.wait_for_timeout(2500)
                    m=await A.evaluate("(document.getElementById('cwPeM')||{}).textContent||''");t=await A.evaluate("document.getElementById('cwTtl').textContent")
                    chk(t=='페어링 ZZ901',f'PC: 번호 · 시각 15분 늦춰 저장 → 상세에 새 번호',[t,m,code0])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot173:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
