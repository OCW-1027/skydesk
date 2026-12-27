# 3.67.0 화면: 파트장 지정 단추 · 부서 국내/해외 칩 · 퇴직자 경력증명 대신 신청 (PC · 휴대폰)
#: 체크리스트를 눌러도 입력 유지 · 진행 중 품의 단추 · 휴대폰 발령 이력 카드 · 임시 보관에 발령 연결 · 근태 마감 단추(권한 4만) · 검색 결과 CSV (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8882;U=f'http://localhost:{PORT}/'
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
        call('POST','cert/co',{'co_nm':'벨라 에어','co_ceo':'대표','co_addr':'도쿄','co_tel':'03'},ck)
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id']
        _,hl,_=call('GET','hr/list',None,ck);P=[dict(u,id=u['uid']) for u in hl['rows'] if u['uid']!=me and u.get('part')][0]
        s1,R,_=call('POST','admin/users',{'lid':'rt01','nm':'퇴직 시험','dept':P['dept'],'role':'E'},ck)
        s2,_,_=call('POST','hr/emp',{'uid':R['id'],'eno':'RT1','join_d':'2019-04-01'},ck)
        chk(s1==200,'준비: 파트 소속 직원 · 퇴직 예정 직원',[s1,s2,P.get('part')])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                A.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
                await A.evaluate("go('hrm')");await A.wait_for_selector('#hmQ',timeout=30000);await A.fill('#hmQ',P['nm']);await A.wait_for_timeout(300)
                await A.click(f'#hmRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('[data-hm=plead]',timeout=15000)
                v=await A.get_attribute('[data-hm=plead]','data-v')
                if v=='0':
                    await A.click('[data-hm=plead]');await A.click('#cfmOk');await A.wait_for_selector('[data-hm=plead][data-v="1"]',timeout=15000)
                await A.click('[data-hm=plead]');await A.click('#cfmOk');await A.wait_for_selector('[data-hm=plead][data-v="0"]',timeout=15000)
                r=await A.evaluate("({t:document.querySelector('.hmplr').textContent,b:document.querySelector('[data-hm=plead]').textContent,og:window.__og.OG.pc})")
                _,e1,_=call('GET','hr/emp?uid='+P['id'],None,ck)
                chk('파트장' in r['t'] and r['b']=='파트장 지정 해제' and r['og'] is None and e1['emp'].get('pl')==1,f'{dv}: 인사 카드 「이 파트의 파트장으로 지정」 → 표시 · 해제 단추 · 조직도 다시 읽기',r)
                if dv=='폰':
                    m=await A.evaluate("(()=>{const e=document.querySelector('.hmplr');const bb=document.querySelector('[data-hm=plead]').getBoundingClientRect();return {r:e.getBoundingClientRect().right,br:bb.right,bh:bb.height,sw:document.documentElement.scrollWidth}})()")
                    chk(m['r']<=390 and m['br']<=390 and m['bh']<48 and m['sw']<=390,'폰: 파트장 단추 한 줄 · 넘침 없음',m);await A.screenshot(path=os.path.join(HERE,'shot180_phpl.png'))
                await A.click('[data-hm=darea]');await A.wait_for_selector('.hmdar',timeout=15000)
                r=await A.evaluate("(()=>{const r=[...document.querySelectorAll('.hmdar')];return {n:r.length,c:r[0].querySelectorAll('[data-hm=dachip]').length,auto:!!r[0].querySelector('small'),dis:document.querySelector('[data-hm=dasave]').disabled,sel:document.querySelectorAll('select').length}})()")
                chk(r['n']>3 and r['c']==3 and r['dis'],f'{dv}: 부서 국내/해외 — 부서마다 자동 · 국내 · 해외 칩, 변경하기 전 저장 꺼짐',r)
                d0=await A.evaluate("document.querySelector('.hmdar [data-hm=dachip]').dataset.d")
                await A.click(f'.hmdar [data-hm=dachip][data-d="{d0}"][data-v=ovs]');await A.click('[data-hm=dasave]');await A.click('#cfmOk');await A.wait_for_timeout(1500)
                _,da,_=call('GET','hr/deptarea',None,ck);a=[x for x in da['rows'] if x['dept']==d0][0]['area']
                pr=await A.evaluate(f"document.querySelector('.hmdar [data-hm=dachip][data-d=\"{d0}\"][data-v=ovs]').getAttribute('aria-pressed')")
                chk(a=='ovs' and pr=='true',f'{dv}: 해외로 저장 → 서버 · 화면 반영',[d0,a,pr])
                call('POST','hr/deptarea',{'rows':[{'dept':d0,'area':''}]},ck)
                if dv=='폰':
                    m=await A.evaluate("(()=>({sw:document.documentElement.scrollWidth,mx:Math.max(...[...document.querySelectorAll('.hmdar button')].map(e=>e.getBoundingClientRect().right)),wrap:[...document.querySelectorAll('.hmdar button')].some(e=>e.getBoundingClientRect().height>40)}))()")
                    chk(m['sw']<=390 and m['mx']<=390 and not m['wrap'],'폰: 국내/해외 칩 넘침 · 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot180_phda.png'))
                if dv=='PC':
                    s3,j3,_=call('POST','hr/moves',{'uid':R['id'],'kind':'out','d':'2026-11-30','chg':{'otype':'vol'}},ck);chk(s3==200,'준비: 퇴직 발령(지난 날짜 → 바로 반영)',[s3,j3])
                await A.click('[data-hm=outv]');await A.wait_for_timeout(1500);await A.fill('#hmQ','퇴직 시험');await A.wait_for_timeout(400)
                r=await A.evaluate("({n:document.getElementById('hmN').textContent,b:document.getElementById('hmOutv').textContent,rows:document.querySelectorAll('#hmRows .hmrow').length})")
                chk(r['n'].startswith('퇴직자') and r['b']=='재직자 보기' and r['rows']==1,f'{dv}: 「퇴직자 보기」 — 퇴직자 목록 · 검색',r)
                await A.click(f'#hmRows .hmrow[data-id="{R["id"]}"]');await A.wait_for_selector('#hmCeSec',timeout=15000)
                await A.fill('#hmCeP','이직');await A.click('.hmcki:not([disabled]) >> nth=0');await A.wait_for_timeout(1200)
                r=await A.evaluate("({n:document.querySelectorAll('#hmCeSec').length,v:document.getElementById('hmCeP').value})")
                chk(r=={'n':1,'v':'이직'},f'{dv}: 퇴직 증명 칸 — 체크리스트를 눌러도 하나 · 입력 유지',r)
                await A.click('[data-hm=cecr]');await A.wait_for_function("window.CE&&CE.cur||document.querySelector('#ceMain [data-ce]')",timeout=20000);await A.wait_for_timeout(1500)
                t=await A.evaluate("document.getElementById('ceMain').textContent")
                chk('퇴직 시험' in t and '발급' in t and '처리 대기' in t,f'{dv}: 경력증명서 대신 신청 → 제증명 화면으로',t[:200])
                await A.evaluate("go('hrm')");await A.wait_for_selector('#hmOutv',timeout=15000);await A.click('[data-hm=outv]');await A.wait_for_timeout(800)
                await cx.close()
            await b.close()
    finally:
        srv.terminate()
    chk(not E,'화면 오류 없음',E[:3])
    print('\n== shot180:','모두 통과' if not bad else 'FAIL '+str(len(bad)),bad)
asyncio.run(main())
