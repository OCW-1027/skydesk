# 3.80.0 한국 상여: 상여 작업에서 「한국 근무」 · 지급대상기간 → 계산 → 명세 계산 근거(제136조) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8888;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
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
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide',timeout=30000)
                if dv=='PC':
                    await A.click('#pySide [data-v=new]');await A.wait_for_selector('[data-py=nk][data-v=bon]',timeout=15000);await A.click('[data-py=nk][data-v=bon]');await A.fill('#pyNm',ym);await A.click('[data-py=mk]');await A.wait_for_selector('#pyBmul',timeout=15000)
                    await A.fill('#pyBmul','1.5');await A.click('[data-py=bc][data-v=KR]');await A.wait_for_selector('[data-py=bk]',timeout=10000)
                    v=await A.evaluate("document.getElementById('pyBmul').value");t=await A.evaluate("document.querySelector('.pybon').textContent")
                    await A.click('[data-py=bk][data-v="6"]');await A.click('[data-py=bcalc]');await A.click('#cfmOk');await A.wait_for_selector('.pytbl [data-py=slip]',timeout=60000)
                    n=await A.evaluate("document.querySelectorAll('.pytbl [data-py=slip]').length");u=await A.evaluate("document.querySelector('.pytbl tbody').textContent")
                    chk(v=='1.5' and '제136조' in t and n>0 and '엔' not in u,f'{dv}: 상여 작업 「한국 근무」 — 개월 수 유지 · 제136조 안내 · 계산 → 원화 명세',[v,n,u[:120]])
                else:
                    await A.click('#pySide [data-v=list]');await A.wait_for_selector('[data-py=run]',timeout=15000);await A.click('[data-py=run]:has-text("상여(한국)")');await A.wait_for_selector('.pytbl [data-py=slip]',timeout=20000)
                    k=await A.evaluate("({kr:document.querySelector('[data-py=bc][data-v=KR]').getAttribute('aria-pressed'),bk:document.querySelector('[data-py=bk][aria-pressed=true]').dataset.v})")
                    chk(k['kr']=='true' and k['bk']=='6','폰: 다시 열면 한국 · 6개월 그대로',k)
                await A.click('.pytbl [data-py=slip] >> nth=0');await A.wait_for_selector('#pyBon',timeout=10000)
                why=await A.evaluate("document.querySelector('.pybonwhy').textContent");lb=await A.evaluate("document.querySelector('#pyBon').closest('label').textContent")
                chk('지급대상기간' in why and '6개월' in why and '간이세액' in why and '상여 금액(원)' in lb,f'{dv}: 명세 — 계산 근거(기간 · 간이세액 × 월수 − 기납부) · 원 단위',[why[:200],lb])
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.myslip');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('input,button,td,.pybonwhy')].map(e=>e.getBoundingClientRect().right))}})()")
                    chk(m['sw']<=390 and m['mx']<=392,'폰: 한국 상여 명세 창 — 넘침 없음',m);await A.screenshot(path=os.path.join(HERE,'shot192_ph.png'))
                await A.click('[data-pyx=x]');await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot192: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
