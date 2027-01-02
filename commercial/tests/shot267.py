"""3.181.0 화면에서 따라 하기: 역할별로 10개를 실제 화면에서 끝까지"""
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
PORT=8973;U=f'http://localhost:{PORT}/';H={'X-G':'1','Origin':U[:-1],'Content-Type':'application/json'};DB='/tmp/s267.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x) if x!='' and not c else ''));bad+=0 if c else 1
SEL="(()=>{const s=__fl.st();return s&&s.i<s.n?__fl.list().find(f=>f.id===s.id).s[s.i]:null})()"
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    def rq(p,b,ck=''):return urllib.request.urlopen(urllib.request.Request(U+'api/g/'+p,method='POST',data=json.dumps(b).encode(),headers=dict(H,Cookie=ck)))
    try:
        r=rq('setup',{'lid':'ocw','nm':'관리자','dept':'운항통제팀','pw':'Garrula-2026'});ckk=r.headers['Set-Cookie'].split(';')[0];rq('admin/seed',{},ckk);rq('admin/demoacct',{'pw':'Vela-Demo-77'},ckk)
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',vp=(1400,950),lang=''):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:160]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            async def walk(A,id,vals={},skip=(),stop=None,shots=()):
                """단계마다: 테두리가 보이면 행동, 없으면 건너뜀. 돌려줌 = [(단계, 결과)]"""
                await A.evaluate(f"__fl.start('{id}')");out=[]
                for _ in range(14):
                    st=await A.evaluate('__fl.st()')
                    if not st or st['i']>=st['n']:break
                    i=st['i']
                    try:await A.wait_for_function(f"(()=>{{const s=__fl.st();return !s||s.i!=={i}||s.has!=null}})()",timeout=9000)
                    except Exception:pass
                    st=await A.evaluate('__fl.st()')
                    if not st or st['i']!=i:out.append((i,'pass'));continue
                    await A.wait_for_timeout(350)
                    s=await A.evaluate(SEL)
                    if i in shots:await A.screenshot(path=f'{SH}/267_{id}_{i}.png')
                    if not st['has']:out.append((i,'none'));await A.click('#flwCard [data-fl="nx"]');continue
                    if stop==i:out.append((i,'stop'));break
                    ov=await A.evaluate("(()=>{const r=document.getElementById('flwRing').getBoundingClientRect(),c=document.getElementById('flwCard').getBoundingClientRect();return {ov:!(r.right<=c.left||r.left>=c.right||r.bottom<=c.top||r.top>=c.bottom),x:r.left+r.width/2,y:r.top+r.height/2,big:r.height*r.width>.35*innerWidth*innerHeight,inw:c.left>=0&&c.right<=innerWidth&&c.top>=0&&c.bottom<=innerHeight}})()")
                    if ov['ov'] and not ov['big']:out.append((i,'겹침'))
                    if not ov['inw']:out.append((i,'창이 화면 밖'))
                    if s[1]=='c' and i not in skip:
                        q=await A.evaluate('(()=>{const r=__fl.el().getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()');await A.mouse.click(*q)
                        try:await A.wait_for_function(f"(()=>{{const s=__fl.st();return !s||s.i!=={i}}})()",timeout=9000);out.append((i,'c'))
                        except Exception:out.append((i,'누름 안 됨' if '아직 처리되지' not in await A.inner_text('#flwCard') else '안내'));await A.click('#flwCard [data-fl="nx"]')
                    elif s[1]=='i':
                        L=A.locator(s[0]);v=vals.get(i,'연습')
                        for k in range(await L.count()):
                            if await L.nth(k).is_visible():
                                await L.nth(k).fill(v);
                                if vals.get('enter')==i:await L.nth(k).press('Enter')
                                break
                        out.append((i,'i'));await A.click('#flwCard [data-fl="nx"]')
                    else:out.append((i,'v'));await A.click('#flwCard [data-fl="nx"]')
                return out
            OK={'c','i','v','pass','stop'};good=lambda o,allow=():all(r in OK or (i,r) in allow or i in allow for i,r in o)
            A=await lg('cabincrew')
            await A.evaluate("go('rq')");await A.wait_for_timeout(1200);await A.evaluate("document.getElementById('helpBtn').click()");await A.wait_for_selector('.flwb',timeout=30000);L=await A.evaluate("[...document.querySelectorAll('.flwb')].map(x=>[x.dataset.f||'',x.innerText.replace(/\\s+/g,' ')])");print(L)
            ck('도움말에 이 화면의 따라 하기가 나옴',len(L)>=1);await A.evaluate("document.querySelector('#help [data-hg=\"home\"]').click()");await A.wait_for_timeout(700);await A.screenshot(path=f'{SH}/267_home.png')
            L=await A.evaluate("[...document.querySelectorAll('.flwb')].map(x=>[x.dataset.f||'',x.innerText.replace(/\\s+/g,' ')])");ck('전체 도움말: 10개(할 수 없는 것은 어느 계정인지)',len(L)==10 and sum(1 for x in L if not x[0])>=1,L)
            await A.click('.flwb[data-f="leave"]');await A.wait_for_timeout(600);ck('누르면 도움말이 닫히고 신청 화면에서 시작',await A.evaluate("document.getElementById('help').hidden&&__fl.st().id==='leave'"))
            o=await walk(A,'leave',{1:'연차 신청',3:'2027-01-12',4:'2027-01-13',5:'개인 사정'},shots=(2,7));print(o);ck('휴가 신청 끝까지(상신 포함)',good(o) and (7,'c') in o,o);await A.screenshot(path=f'{SH}/267_leave_end.png');ck('마침 안내가 나옴','마쳤습니다' in await A.inner_text('#flwCard'));await A.click('#flwCard .tcf [data-fl="x"]');ck('닫으면 창과 테두리가 사라짐',await A.evaluate("!document.getElementById('flwCard')&&!document.getElementById('flwRing')&&!__fl.st()"))
            o=await walk(A,'leave',{1:'',3:'2027-01-18',4:'2027-01-18',5:'x'});ck('제목 없이 올리면 「마쳤습니다」가 아니라 확인 안내',(7,'안내') in o,o);await A.evaluate('__fl.end()')
            o=await walk(A,'chat',{1:'따라 하기 연습'},shots=(0,1,2));print(o);ck('메시지 보내기 끝까지',good(o) and (2,'c') in o,o);await A.wait_for_timeout(800);ck('메시지가 실제로 올라감','따라 하기 연습' in await A.inner_text('#mgFeed'))
            o=await walk(A,'slip',shots=(0,1));print('slip',o);ck('명세서 보기 끝까지',good(o),o);await A.evaluate("__fl.start('roster')");await A.wait_for_timeout(2500);ck('다른 창이 가리면 알림','다른 창이' in await A.inner_text('#flwCard'));await A.keyboard.press('Escape');await A.wait_for_timeout(900);ck('창을 닫으면 이어짐','다른 창이' not in await A.inner_text('#flwCard'))
            o=await walk(A,'roster',shots=(1,2));print('roster',o);ck('스케줄 확인: 근무가 없어도 끝까지 감',(await A.evaluate('__fl.st().i'))>=4 or good(o),o)
            o=await walk(A,'swap',shots=(1,));print('swap',o);ck('교환: 근무가 없으면 까닭을 말함',any(r=='none' for i,r in o))
            H1=await lg('purser');o=await walk(H1,'approve',shots=(0,1,3));print('approve',o);ck('결재 승인 끝까지(방금 올린 휴가)',good(o) and (3,'c') in o,o)
            C=await lg('control');o=await walk(C,'bar',shots=(0,2,4));print('bar',o);ck('바차트 끝까지',good(o),o)
            S=await lg('sales');o=await walk(S,'book',{3:'77','enter':3},shots=(0,3,4));print('book',o);ck('예약 입력 끝까지',good(o),o)
            P=await lg('schedule');o=await walk(P,'month',shots=(0,2,3,4,5));print('month',o);ck('월간 편성 끝까지',good(o),o)
            Y=await lg('sysadmin');o=await walk(Y,'account',{1:'vela.test1',2:'시험 직원'},shots=(0,1,3,4,6));print('account',o);ck('계정 발급 끝까지',good(o) and (6,'c') in o,o);await Y.screenshot(path=f'{SH}/267_account_end.png')
            # 화면을 옮기면 알리고 돌아가기
            await A.evaluate("__fl.start('chat')");await A.wait_for_timeout(700);await A.evaluate("go('rq')");await A.wait_for_timeout(900);ck('다른 화면으로 가면 「돌아가기」',await A.locator('#flwCard [data-fl="pg"]').count()==1);await A.click('#flwCard [data-fl="pg"]');await A.wait_for_timeout(1500);ck('돌아가면 이어짐',await A.evaluate("__fl.st().has===true&&!document.querySelector('#flwCard [data-fl=\"pg\"]')"));await A.evaluate('__fl.end()')
            # 휴대폰
            M=await lg('cabincrew',vp=(390,844));o=await walk(M,'leave',{1:'연차 신청',3:'2027-01-20',4:'2027-01-20',5:'연습'},stop=7,shots=(0,2,3,5,6,7));print('m',o);ck('휴대폰: 휴가 신청, 안내 창이 누를 곳을 가리지 않음',good(o),o);ck('휴대폰: 가로 스크롤 없음',await M.evaluate("document.documentElement.scrollWidth<=innerWidth"))
            await M.evaluate('__fl.end()');o=await walk(M,'chat',{1:'연습'},stop=2,shots=(0,1,2));print('m chat',o);await M.evaluate('__fl.end()')
            # 영어
            await A.click('.abr button:text-is("EN")');await A.wait_for_timeout(4000)
            await A.evaluate("__fl.start('leave')");await A.wait_for_timeout(1500);T=await A.evaluate("__fl.list().map(f=>[f.t,...f.s.flatMap(s=>[s[2],s[3]])]).flat().join('|')+document.getElementById('flwCard').innerText");ck('영어로 변경됨','Request leave' in T,T[:80]);ck('영어: 한국어가 하나도 없음',not re.search('[가-힣]',T),(re.findall('[^|]*[가-힣][^|]*',T) or [''])[:3]);await A.screenshot(path=f'{SH}/267_en.png')
            ck('화면 오류 없음',not errs,errs[:4]);await b.close()
    finally:srv.terminate()
    print('실패',bad);raise SystemExit(1 if bad else 0)
asyncio.run(main())
