# W531(3.70.2) 화면: 인사 관리에서 저장 응답이 늦을 때 다른 직원 · 화면으로 옮겨도 그 화면이 변경되지 않음(PC)
#  W531-01 발령(결재 후 반영) 저장 중 다른 직원 선택 → 품의 화면으로 자동 전환 안 함 · 원래 발령은 결재 대기로 남음
#  W531-02 기본 정보 저장 중 다른 직원 선택 → 그 직원의 입력이 지워지지 않음 · 입사 등록으로 옮겨도 오류 없음
#  W531-03 체크리스트 저장 중 일괄 등록 · 인원 현황으로 옮겨도 그 화면 유지 · 오류 없음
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];PP=[u for u in sy['users'] if u['id']!=me and u.get('nm') and u.get('dept')=='영업기획팀'][:2];PA,PB=PP[0],PP[1]
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
            await A.evaluate("go('hrm')");await A.wait_for_selector('#hmQ',timeout=30000);await A.wait_for_timeout(800)
            def slowPost(path):
                async def h(rt):
                    if rt.request.method=='POST':await asyncio.sleep(1.8)
                    await rt.continue_()
                return re.compile(r'.*/api/g/'+path+r'$'),h
            async def card(u):
                await A.evaluate(f"window.__hm.hmCard('{u['id']}')");await A.wait_for_function(f"window.__hm.HM.sel==='{u['id']}'&&window.__hm.HM.card&&window.__hm.HM.card.emp&&window.__hm.HM.card.emp.uid==='{u['id']}'&&document.getElementById('hmEno')",timeout=15000);await A.wait_for_timeout(200)
            # W531-01
            await card(PA);await A.click('[data-hm=mk][data-v=promo]');await A.fill('#hmMttl','과장');await A.check('#hmMapv')
            rx,h=slowPost('hr/moves');await A.route(rx,h);await A.click('[data-hm=mgo]');await A.wait_for_timeout(160);await A.evaluate(f"window.__hm.hmCard('{PB['id']}')");await A.wait_for_timeout(2800);await A.unroute(rx)
            r=await A.evaluate("({sel:window.__hm.HM.sel,card:!!document.getElementById('hmEno'),rq:!!(window.__rq&&window.__rq.RQ.st&&window.__rq.RQ.st.hrmv),hrm:!!document.getElementById('hmQ')})")
            _,ea,_=call('GET','hr/emp?uid='+PA['id'],None,ck);pend=[m for m in (ea.get('moves') or []) if m.get('applied')==-1 and m.get('kind')=='promo']
            chk(r=={'sel':PB['id'],'card':True,'rq':False,'hrm':True} and len(pend)==1 and not pend[0].get('doc'),'W531-01: 발령 저장 중 다른 직원 선택 → 품의로 넘어가지 않고 선택한 직원 화면 유지 · 원래 발령은 결재 대기(품의 미연결)',[r,len(pend)])
            # W531-02
            await card(PA);rx,h=slowPost('hr/emp');await A.route(rx,h);await A.click('[data-hm=esave]');await A.wait_for_timeout(160);await card(PB)
            await A.fill('#hmEd','2032-01-05');await A.wait_for_timeout(2600)
            r=await A.evaluate("({sel:window.__hm.HM.sel,ed:(document.getElementById('hmEd')||{}).value})");chk(r=={'sel':PB['id'],'ed':'2032-01-05'},'W531-02: 기본 정보 저장 중 다른 직원 선택 → 그 직원에 입력한 계약 만료일 유지',r)
            await card(PA);n0=len(E);await A.click('[data-hm=esave]');await A.wait_for_timeout(160);await A.click('[data-hm=join]');await A.wait_for_timeout(2600);await A.unroute(rx)
            r=await A.evaluate("({sel:window.__hm.HM.sel,eno:!!document.getElementById('hmEno')})");chk(r=={'sel':'','eno':False} and len(E)==n0,'W531-02: 기본 정보 저장 중 입사 등록으로 옮겨도 그 화면 유지 · 오류 없음',[r,E[n0:]])
            # W531-03
            for to,lab in (('bulk','일괄 등록'),('stat','인원 현황')):
                await card(PA);await A.wait_for_selector('.hmcki',timeout=15000);rx,h=slowPost('hr/chk');await A.route(rx,h);n0=len(E)
                await A.click('.hmcki >> nth=0');await A.wait_for_timeout(160);await A.click(f'[data-hm={to}]');await A.wait_for_timeout(2800);await A.unroute(rx)
                r=await A.evaluate("({sel:window.__hm.HM.sel,eno:!!document.getElementById('hmEno'),hb:document.querySelectorAll('#hbF').length})")
                ok=r['sel']=='' and not r['eno'] and (r['hb']==1 if to=='bulk' else True)
                chk(ok and len(E)==n0,f'W531-03: 체크리스트 저장 중 {lab}로 옮겨도 인사 카드가 다시 그려지지 않음 · 오류 없음',[r,E[n0:]])
            await A.screenshot(path=os.path.join(HERE,'shot183.png'));await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot183:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
