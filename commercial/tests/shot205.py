# 3.95.0 D2 홍보 · 마케팅: 한눈에 · 캠페인(목록 · 성과 · 새 캠페인) · 콘텐츠 일정(결재 요청 → 승인) · 휴대폰 넘침 · 권한 없는 직원 메뉴 숨김
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8898;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
OVF="(()=>{const W=innerWidth;return {sw:document.documentElement.scrollWidth,mx:Math.max(0,...[...document.querySelectorAll('#prmBody *,#mgDlg:not([hidden]) *')].filter(e=>e.offsetParent!==null).map(e=>Math.round(e.getBoundingClientRect().right))),wrap:[...document.querySelectorAll('#prmBody button:not(.prmitem),#mgDlg:not([hidden]) button:not(.prmitem)')].filter(b=>b.offsetParent!==null&&b.getBoundingClientRect().height>44).map(b=>b.textContent.trim()).slice(0,5)}})()"
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,r,_=call('POST','admin/users',{'lid':'e9','nm':'일반 직원','dept':'영업기획팀','role':'E'},ck);_,_,c1=call('POST','login',{'lid':'e9','pw':r['tmp']});ec=c1.split(';')[0];call('POST','pw',{'old':r['tmp'],'pw':'New-pass-e9-9'},ec);_,_,c2=call('POST','login',{'lid':'e9','pw':'New-pass-e9-9'});ec=(c2 or c1).split(';')[0]
        s0,_,_=call('GET','mk/list?kind=camp',None,ec);chk(s0==404,'권한 없는 직원: 서버 404',s0)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('prm')");await A.wait_for_selector('.prmsum',timeout=30000)
                r=await A.evaluate("({tab:!!document.querySelector('#tabPrm'),cards:document.querySelectorAll('.prmsum>div').length,run:document.querySelectorAll('.prmsum ~ .prmlist .prmitem, section .prmlist')[0]?document.querySelectorAll('.prmlist')[0].querySelectorAll('.prmitem').length:0,txt:document.getElementById('prmBody').innerText,sel:document.querySelectorAll('#prmBody select').length})")
                chk(r['tab'] and r['cards']==4 and r['run']>=2 and '진행 중 캠페인' in r['txt'] and '결재 대기' in r['txt'] and r['sel']==0,f'{dv}: 한눈에 — 카드 4개 · 진행 중 캠페인 · 드롭다운 없음',{k:v for k,v in r.items() if k!='txt'})
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 한눈에 — 넘침 · 단추 줄바꿈 없음',m)
                if dv=='폰':await A.screenshot(path=os.path.join(HERE,'shot205_ph_sum.png'))
                await A.click('[data-pm=tab][data-v=camp]');await A.wait_for_selector('tr[data-pm=camp]',timeout=10000)
                n=await A.evaluate("document.querySelectorAll('tr[data-pm=camp]').length");chk(n==(6 if dv=='PC' else 7),f'{dv}: 캠페인 목록 — 가상 6건(폰은 PC에서 만든 1건 더)',n)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2,f'{dv}: 캠페인 목록 — 넘침 없음',m)
                if dv=='PC':await A.screenshot(path=os.path.join(HERE,'shot205_camp.png'))
                await A.click("tr[data-pm=camp]:has-text('가을 일본 노선 특가')");await A.wait_for_selector('.prmperf',timeout=20000)
                pf=await A.evaluate("({rows:[...document.querySelectorAll('.prmperf tbody tr')].map(t=>t.innerText.replace(/\\s+/g,' ')),h:document.querySelector('.prmdet h4').textContent})")
                chk(len(pf['rows'])==4 and any('ICN-NRT' in x for x in pf['rows']) and '%' in pf['rows'][-1] and '전년' in pf['h'],f'{dv}: 캠페인 성과 — 노선 3개 + 합계, 전년 대비',pf)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 캠페인 상세 — 넘침 · 단추 줄바꿈 없음',m)
                await A.screenshot(path=os.path.join(HERE,f'shot205_{"pc" if dv=="PC" else "ph"}_perf.png'))
                await A.click('#mgDx');await A.wait_for_timeout(200)
                if dv=='PC':
                    await A.click('[data-pm=cnew]');await A.wait_for_selector('#pmNm',timeout=5000)
                    await A.fill('#pmNm','화면 시험 캠페인');await A.fill('#pmS0','2027-03-01');await A.fill('#pmS1','2027-03-10');await A.fill('#pmRt','ICN-FUK, icn-cts')
                    await A.fill('#pmFr .prmfr >> nth=0 >> [data-f=amt]','79,000');await A.click('[data-pm=fradd]');await A.fill('#pmFr .prmfr >> nth=1 >> [data-f=cls]','왕복 묶음');await A.fill('#pmFr .prmfr >> nth=1 >> [data-f=amt]','150000');await A.click('[data-pm=chip][data-k=ow1][data-v="0"]');await A.click('[data-pm=chip][data-k=cur1][data-v=JPY]')
                    await A.click('[data-pm=chip][data-k=ch][data-v=ota]');await A.fill('#pmCd','TEST_27');await A.click('[data-pm=csave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=camp',None,ck);x=[c for c in L['rows'] if c['nm']=='화면 시험 캠페인']
                    chk(len(x)==1 and x[0]['rts']==['ICN-FUK','ICN-CTS'] and x[0]['fares'][1]=={'cls':'왕복 묶음','amt':150000,'cur':'JPY','ow':0} and 'ota' in x[0]['ch'] and x[0]['code']=='TEST_27','PC: 새 캠페인 — 노선 · 운임 2줄(쉼표 금액 · 엔 · 왕복) · 채널 · 코드 저장',x[0] if x else L['rows'][:1])
                await A.click('[data-pm=tab][data-v=cont]');await A.wait_for_selector('.prmday',timeout=10000)
                m=await A.evaluate(OVF);chk(m['sw']<=w and m['mx']<=w+2 and not m['wrap'],f'{dv}: 콘텐츠 일정 — 넘침 · 단추 줄바꿈 없음',m)
                if dv=='폰':await A.screenshot(path=os.path.join(HERE,'shot205_ph_cont.png'))
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot205_cont.png'))
                    await A.click("[data-pm=cont]:has-text('12월 뉴스레터')");await A.wait_for_selector('[data-pm=tst][data-v=ok]',timeout=5000);await A.click('[data-pm=tst][data-v=ok]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=cont',None,ck);x=[c for c in L['rows'] if '12월 뉴스레터' in c['ttl']]
                    chk(x and x[0]['st']=='ok' and x[0]['okNm']=='오창우','PC: 결재 요청된 뉴스레터 승인(가상 작성자 → 관리자)',x[0] if x else None)
                    await A.click('[data-pm=tnew]');await A.wait_for_selector('#pmTt',timeout=5000);await A.fill('#pmTt','화면 시험 SNS');await A.click('[data-pm=chip][data-k=tch][data-v=x]');await A.fill('#pmBy','시험 본문');await A.click('[data-pm=tsave]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    await A.click("[data-pm=cont]:has-text('화면 시험 SNS')");await A.wait_for_selector('[data-pm=tst][data-v=req]',timeout=5000);ap=await A.evaluate("!!document.querySelector('[data-pm=tst][data-v=ok]')");await A.click('[data-pm=tst][data-v=req]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(800)
                    _,L,_=call('GET','mk/list?kind=cont',None,ck);x=[c for c in L['rows'] if c['ttl']=='화면 시험 SNS']
                    chk(x and x[0]['st']=='req' and x[0]['ch']==['ig','x'] and not ap,'PC: 새 SNS 콘텐츠(Instagram + X) 저장 → 결재 요청 · 작성 중엔 승인 단추 없음',x[0] if x else None)
                await cx.close()
            cx=await b.new_context(viewport={'width':1440,'height':900});A=await cx.new_page();await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','e9');await A.fill('#lgPw','New-pass-e9-9');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500)
            vis=await A.evaluate("(()=>{const t=document.getElementById('tabPrm');return !!t&&t.offsetParent!==null&&!t.hidden})()");chk(not vis,'권한 없는 직원: 홍보 · 마케팅 탭 숨김',vis)
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print(f"\n== shot205: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
