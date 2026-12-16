# 3.74.0 일본 賞与 작업 화면: 새 작업(賞与) → 개월 수 · 算定 기간 칩 → 계산 → 명세(계산 근거 · 금액 직접 입력) (PC · 휴대폰)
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
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide',timeout=30000);await A.click('#pySide [data-v=new]');await A.wait_for_selector('[data-py=nk][data-v=bon]',timeout=15000)
                await A.click('[data-py=nk][data-v=bon]');await A.fill('#pyNm',ym);await A.click('[data-py=mk]');await A.wait_for_selector('#pyBmul',timeout=15000)
                ttl=await A.evaluate("document.getElementById('pyTtl').textContent");await A.click('[data-py=bcalc]');await A.wait_for_timeout(300);m0=await A.evaluate("document.getElementById('pyBmM').textContent")
                await A.fill('#pyBmul','2.5');await A.click('[data-py=bm][data-v="12"]');await A.click('[data-py=bcalc]');await A.click('#cfmOk');await A.wait_for_selector('.pytbl [data-py=slip]',timeout=20000)
                n=await A.evaluate("document.querySelectorAll('.pytbl [data-py=slip]').length");cfg=await A.evaluate("({m:document.getElementById('pyBmul').value,c:document.querySelector('[data-py=bm][aria-pressed=true]').dataset.v})")
                chk('賞与' in ttl and '0 ~ 12' in m0 and n>0 and cfg['m']=='2.5' and cfg['c']=='12',f'{dv}: 賞与 작업 만들기 · 개월 수 검사 · 계산 → 일본 직원 명세 · 설정 유지',[ttl,m0,n,cfg])
                await A.click('.pytbl [data-py=slip] >> nth=0');await A.wait_for_selector('#pyBon',timeout=10000)
                why=await A.evaluate("document.querySelector('.pybonwhy').textContent");b0=await A.evaluate("document.getElementById('pyBon').value")
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.myslip');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('input,button,td,.pybonwhy')].map(e=>e.getBoundingClientRect().right))}})()")
                    chk(m['sw']<=390 and m['mx']<=392,'폰: 賞与 명세 창 — 넘침 없음',m);await A.screenshot(path=os.path.join(HERE,'shot187_ph.png'))
                await A.fill('#pyBon','10만');await A.click('[data-pyx=save]');await A.wait_for_timeout(300);m1=await A.evaluate("document.getElementById('pySm').textContent")
                await A.fill('#pyBon','1,234,000');await A.click('[data-pyx=save]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=15000);await A.wait_for_selector('.pytbl [data-py=slip]',timeout=15000)
                await A.click('.pytbl [data-py=slip] >> nth=0');await A.wait_for_selector('#pyBon',timeout=10000);b1=await A.evaluate("({v:document.getElementById('pyBon').value,l:document.querySelector('#pyBon').closest('label').textContent})")
                chk(('算出率' in why or '月額表' in why) and '標準賞与額' in why and int(b0)>0 and '엔 단위' in m1 and b1['v']=='1234000' and '직접 입력' in b1['l'],f'{dv}: 명세 — 계산 근거 · 기본급 × 개월 금액 · 「10만」 거절 · 직접 입력 저장',[why[:200],b0,m1,b1])
                await A.click('[data-pyx=x]');await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot187: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
