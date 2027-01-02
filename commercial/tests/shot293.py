# 3.205.0 입장 확인: 입장 화면(한 · 일 · 영, PC · 휴대폰) · 직원 로그인 · 입장 코드 발급 · 사용 중지 · 기한
import asyncio,json,os,re,subprocess,time
from playwright.async_api import async_playwright
PORT=8993;U=f'http://localhost:{PORT}/';DB='/tmp/s293.db';SH=os.environ.get('SHOT','/tmp');bad=[]
def ck(m,c,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False,default=str)[:700]))
    if not c:bad.append(m)
OV="[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]"
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,G_GATE='1',SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5);E=[]
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def pg(loc='ko-KR',vp=(1280,860),lang='',csp=0):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]},locale=loc,bypass_csp=not csp);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)[:200]));A.on('console',lambda m:E.append(m.text[:200]) if m.type=='error' and re.search('Content Security|Refused',m.text) else None);await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                if not csp:await A.route(re.compile(r'^'+re.escape(U)+r'$'),inj)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                return A
            A=await pg();await A.goto(U);r=await A.evaluate("fetch('/api/g/setup',{method:'POST',headers:{'X-G':'1','Content-Type':'application/json'},body:JSON.stringify({lid:'admin',nm:'시험 관리자',dept:'영업기획팀',pw:'Garrula-2026'})}).then(r=>r.json())");ck('첫 관리자 등록(새 사이트)',r.get('ok'),r)
            # 입장 화면
            for loc,t,n in(('ko-KR','입장 코드','ko'),('ja-JP','Access code','en2'),('en-US','Access code','en'),('fr-FR','Access code','en')):
                for vp in((1280,860),(375,740)):
                    V=await pg(loc,vp,'',1);await V.goto(U);o=await V.evaluate(OV);x=await V.inner_text('main');ck(f'예전 로그인 화면 모양: ID · 비밀번호 · 입장 코드가 한 화면 {loc} {vp[0]}',await V.is_visible('#id') and await V.is_visible('#pw') and await V.is_visible('#c') and await V.evaluate("document.querySelector('.lgimg').naturalWidth>0") and await V.evaluate("document.querySelector('.lgside').getBoundingClientRect().height")>=150,x);ck(f'입장 화면 {loc} {vp[0]}',t in x and '© ac-note.com' in x and o[0]<=0 and o[1]==0 and await V.title()=='Liberaura Works',[x,o])
                    if n!='ko':ck(f'  한국어 없음 {loc}',not re.search('[가-힣]',x.replace('한국어','',1)),x)
                    if loc in('ko-KR','en-US'):await V.screenshot(path=f'{SH}/293_{n}_{vp[0]}.png')
                    await V.context.close()
            V=await pg();await V.goto(U);await V.click('[data-l=en]');await V.reload();ck('선택한 언어 기억 · 일본어 단추 없음','Access code' in await V.inner_text('main') and await V.locator('[data-l=ja]').count()==0);await V.click('[data-l=ko]')
            await V.fill('#c','ABCD-EFGH-JKLM');await V.click('#go');await V.wait_for_function("/일치/.test(document.getElementById('m2').textContent)");ck('틀린 코드','일치하지 않습니다' in await V.inner_text('#m2'))
            K=await pg('ko-KR',(375,740),'',1);await K.goto(U);await K.fill('#c','ABCD-EFGH-JKLM');await K.click('#go');await K.wait_for_function("/일치/.test(document.getElementById('m2').textContent)");ck('보안 정책이 켜진 채로 동작','일치하지 않습니다' in await K.inner_text('#m2'));await K.context.close()
            await V.click('#eye');ck('비밀번호 보기',await V.get_attribute('#pw','type')=='text' and await V.inner_text('#eye')=='숨김');await V.click('#eye');await V.click('#fg');ck('비밀번호 안내 · 돌아가기','관리자에게 비밀번호 초기화' in await V.inner_text('main') and not await V.is_visible('#c'));await V.screenshot(path=f'{SH}/293_fg.png');await V.click('#back');ck('로그인 화면으로 돌아옴',await V.is_visible('#pw') and await V.is_visible('#c') and await V.inner_text('#h')=='로그인');await V.fill('#id','admin');await V.fill('#pw','x');await V.click('#li');await V.wait_for_function("/일치/.test(document.getElementById('m').textContent)");ck('틀린 비밀번호','ID 또는 비밀번호' in await V.inner_text('#m'));await V.screenshot(path=f'{SH}/293_mem.png')
            await V.fill('#pw','Garrula-2026');await V.press('#pw','Enter');await V.wait_for_function("window.SD_BUILD&&document.getElementById('login').hidden",timeout=180000);ck('직원 로그인 한 번으로 바로 업무 화면',True)
            # 로그인이 살아 있는데 입장 쿠키만 없는 기기(이번 판이 나오기 전부터 로그인해 둔 기기)
            await V.context.clear_cookies(name='sdm');await V.goto(U);await V.wait_for_function("window.SD_BUILD&&document.getElementById('login').hidden",timeout=180000);ck('예전부터 로그인해 둔 기기는 입력 없이 열림',True)
            # 관리 화면
            async def adm(P):await P.wait_for_function("window.__gadm&&__ev('GS.on')",timeout=60000);await P.evaluate("void __ev(\"go('acl')\")");await P.wait_for_selector('#acSide [data-v=gate]',timeout=60000);await P.click('#acSide [data-v=gate]');await P.wait_for_selector('#gtCo')
            await adm(V);await V.click('[data-gt=new]');await V.wait_for_timeout(200);ck('빈 회사 이름','회사 이름을 입력해 주세요' in await V.inner_text('#acMain'));await V.fill('#gtCo','가상항공 <b>');await V.click('[data-gt=new]');await V.wait_for_selector('#gtNew');code=await V.inner_text('.gtcode');n=await V.input_value('#gtNote')
            ck('발급 · 안내문',re.fullmatch(r'([A-Z2-9]{4}-){2}[A-Z2-9]{4}',code) and code in n and U in n and '가상항공 <b>' in n and '입장 기록 없음' in await V.inner_text('.gtl'),[code,n]);o=await V.evaluate(OV);ck('넘침 · 단추 줄바꿈 없음',o[0]<=0 and o[1]==0,o);await V.screenshot(path=f'{SH}/293_adm.png',full_page=True)
            await V.click('[data-gt=lang][data-v=ja]');j=await V.input_value('#gtNote');await V.click('[data-gt=lang][data-v=en]');e=await V.input_value('#gtNote');ck('안내문 일 · 영','入場コード' in j and code in j and 'Access code' in e and code in e and not re.search('[가-힣]',(j+e).replace('가상항공','')),[j,e])
            # 코드로 입장
            C=await pg('ko-KR',(390,844));await C.goto(U);await C.fill('#c',code.lower());await C.click('#go');await C.wait_for_function("window.SD_DEMO&&document.getElementById('login')&&document.getElementById('login').hidden",timeout=240000);ck('코드로 입장 → 시연 화면',await C.locator('#demoChip').count()==1);await C.screenshot(path=f'{SH}/293_after.png')
            await C.reload();await C.wait_for_function("window.SD_BUILD",timeout=180000);ck('다시 열어도 코드 입력 없음',True)
            await V.click('#acSide [data-v=ntc]');await V.click('#acSide [data-v=gate]');await V.wait_for_selector('.gtl');ck('입장 기록 표시','입장 1회' in await V.inner_text('.gtl'),await V.inner_text('.gtl'));await V.click('[data-gt=log]');ck('입장 기록 펼침',await V.locator('.gtlog span').count()==1)
            await V.click('[data-gt=off]');await V.click('#cfmOk');await V.wait_for_selector('.gts.off');ck('사용 중지 표시',True)
            await C.reload();await C.wait_for_selector('#v_code',timeout=60000);ck('중지하면 열려 있던 화면도 입장 화면으로',True);await C.fill('#c',code);await C.click('#go');await C.wait_for_function("/중지/.test(document.getElementById('m2').textContent)");ck('중지한 코드 안내','중지된' in await C.inner_text('#m2'))
            await V.click('[data-gt=on]');await V.wait_for_selector('.gts.on');await C.click('#go');await C.wait_for_function("window.SD_BUILD",timeout=180000);ck('사용 재개',True)
            await V.click('[data-gt=del]');await V.click('#cfmOk');await V.wait_for_function("document.querySelector('#acMain').textContent.includes('발급한 코드가 없습니다')");ck('삭제',True)
            # 로그아웃
            await V.evaluate("void __ev('lgLogout()')");await V.wait_for_timeout(1200);await V.goto(U);ck('로그아웃 뒤에는 입장 화면',await V.locator('#v_code').count()==1)
            # 영어 · 휴대폰 관리 화면
            M=await pg('en-US',(390,844),'en');await M.goto(U);await M.fill('#id','admin');await M.fill('#pw','Garrula-2026');await M.click('#li');await M.wait_for_function("window.SD_BUILD&&document.getElementById('login').hidden",timeout=180000);await adm(M);await M.fill('#gtCo','Example Air');await M.click('[data-gt=sys][data-v=all]');await M.click('[data-gt=new]');await M.wait_for_selector('#gtNew');x=await M.evaluate("[...document.querySelectorAll('#acMain *')].filter(e=>e.offsetParent&&!e.closest('[data-noi18n]')&&[...e.childNodes].some(n=>n.nodeType===3&&/[가-힣]/.test(n.nodeValue))).map(e=>e.textContent.slice(0,40))");o=await M.evaluate(OV)
            ck('영어 · 휴대폰: 한국어 없음 · 넘침 없음',not x and o[0]<=0 and o[1]==0 and '/revenue/' in await M.input_value('#gtNote'),[x,o]);await M.screenshot(path=f'{SH}/293_adm_en.png',full_page=True);await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
asyncio.run(main());print('실패',bad);raise SystemExit(bool(bad))
