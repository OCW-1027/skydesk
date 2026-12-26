# 3.64.0 근태 — 부서 근태 현황(부서별 · 사람별) · 부서 근태 확인 · 근태 마감(마감 전 점검) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8883;U=f'http://localhost:{PORT}/'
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('nm')][0]
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('att')");await A.wait_for_selector('.attabs',timeout=30000)
                t=await A.evaluate("[...document.querySelectorAll('.attabs .wkpick')].map(x=>x.textContent)");chk(t==['내 근태','출퇴근 기록','부서 출퇴근','잔업','부서 근태','근태 마감','공휴일','출퇴근 설정'],f'{dv}: 근태 탭 8개(관리자)',t)
                await A.click('.attabs [data-v=dept]');await A.wait_for_selector('.adtbl tbody tr',timeout=15000)
                n=await A.evaluate("document.querySelectorAll('.adtbl tbody tr').length");hd=await A.evaluate("[...document.querySelectorAll('.adtbl th')].map(x=>x.textContent)")
                chk(n>5 and '오늘' in hd and '부서 확인' in hd,f'{dv}: 부서별 근태 현황 표',[n,hd])
                cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 가로 스크롤 없음(표는 칸 안에서만)')
                if dv=='PC':await A.screenshot(path=os.path.join(HERE,'shot177_sum.png'))
                dp=await A.evaluate("(()=>{const r=[...document.querySelectorAll('.adtbl tbody tr')].find(t=>/객실/.test(t.innerText));return r?r.dataset.v:document.querySelector('.adtbl tbody tr').dataset.v})()")
                await A.click(f'.adlink[data-v="{dp}"]');await A.wait_for_selector('.adok',timeout=15000);await A.wait_for_selector('.adtbl tbody tr',timeout=15000)
                r=await A.evaluate("({h:document.querySelector('.adtop h4').textContent,n:document.querySelectorAll('.adtbl tbody tr').length,ok:document.querySelector('[data-ad=ok]')?document.querySelector('[data-ad=ok]').textContent:''})")
                chk(dp in r['h'] and r['n']>0 and r['ok'] in ('확인','확인 취소'),f'{dv}: 사람별 근태({dp})',r)
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot177_dept.png'))
                    A.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
                    if r['ok']=='확인':
                        await A.click('[data-ad=ok]')
                        try:await A.wait_for_selector('#cfmOk',timeout=3000);await A.click('#cfmOk')
                        except Exception:pass
                        await A.wait_for_selector('.adok.on',timeout=10000)
                    on=await A.evaluate("!!document.querySelector('.adok.on')");chk(on,'PC: 부서 근태 확인 → 확인 완료 표시')
                    await A.click('.attabs [data-v=close]');await A.wait_for_selector('.adgrid',timeout=15000)
                    t=await A.evaluate("(()=>{const c=[...document.querySelectorAll('.adcell')].find(x=>x.querySelector('b').textContent===%s);return {on:c?c.classList.contains('on'):null,tiles:[...document.querySelectorAll('.adtiles .hstile small')].map(x=>x.textContent),btn:!!document.querySelector('[data-ad=close]')}})()"%json.dumps(dp))
                    chk(t['on'] and len(t['tiles'])==4 and t['btn'],'PC: 근태 마감 — 부서 확인 현황 · 점검 4가지 · 마감 단추',t);await A.screenshot(path=os.path.join(HERE,'shot177_close.png'))
                else:
                    cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 사람별 화면 가로 스크롤 없음')
                    wr=await A.evaluate("[...document.querySelectorAll('#adBox .nw, #adBox button')].filter(e=>e.getClientRects().length>1).length");chk(wr==0,f'{dv}: 날짜 · 단추 줄바꿈 없음',wr)
                    await A.screenshot(path=os.path.join(HERE,'shot177_ph.png'))
                    await A.click('.attabs [data-v=close]');await A.wait_for_selector('.adgrid',timeout=15000);cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 근태 마감 화면 가로 스크롤 없음')
                    await A.screenshot(path=os.path.join(HERE,'shot177_phclose.png'))
                await A.click('.attabs [data-v=my]');await A.wait_for_selector('.atlv',timeout=15000);chk(await A.evaluate("!!document.querySelector('.attabs')"),f'{dv}: 내 근태로 돌아가도 탭 유지')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot177:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
