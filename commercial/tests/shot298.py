# 3.211.0 공통 로그인 화면: ① 입장 화면(서버)과 프로그램 안 로그인 화면이 픽셀까지 같음 ② Ground · Revenue 모양도 이름 · 설명 · 언어 단추를 빼면 같음 ③ 입장 코드 → 시연 화면, 새 탭, 종료, 사용 중지
import asyncio,json,os,re,sqlite3,subprocess,time
from playwright.async_api import async_playwright
from PIL import Image,ImageChops
PORT=8998;U=f'http://localhost:{PORT}/';DB='/tmp/s298.db';SH=os.environ.get('SHOT','/tmp');bad=[]
def ck(m,c,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False,default=str)[:700]))
    if not c:bad.append(m)
def diff(a,b,cut=()):
    A,B=Image.open(a).convert('RGB'),Image.open(b).convert('RGB')
    if A.size!=B.size:return [A.size,B.size]
    d=ImageChops.difference(A,B)
    for r in cut:d.paste((0,0,0),tuple(int(v) for v in r))
    return d.point(lambda v:255 if v>40 else 0).convert('L').point(lambda v:255 if v else 0).getbbox()   # 글자 가장자리의 반올림 차이(40 이하)는 제외
def sql(q):
    c=sqlite3.connect(DB,timeout=20);c.execute(q);c.commit();c.close()
def srv(gate):return subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela',G_RECOVERY='test-recovery-key-000001',**({'G_GATE':'1'} if gate else {})),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
STILL="document.activeElement&&document.activeElement.blur();const s=document.createElement('style');s.textContent='*{caret-color:transparent!important;transition:none!important}';document.head.appendChild(s)"
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
    P=srv(1);time.sleep(1.5);E=[]
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def pg(vp,lang='ko',loc='ko-KR'):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]},locale=loc,bypass_csp=True);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                if lang:await A.add_init_script(f"try{{localStorage.sdLang||localStorage.setItem('sdLang','{lang}')}}catch(e){{}}")
                return A
            A=await pg((1280,800));await A.goto(U);await A.evaluate("fetch('/api/g/setup',{method:'POST',headers:{'X-G':'1','Content-Type':'application/json'},body:JSON.stringify({lid:'admin',nm:'시험',dept:'영업기획팀',pw:'Garrula-2026'})})")
            code=await A.evaluate("fetch('/api/g/admin/gate/new',{method:'POST',headers:{'X-G':'1','Content-Type':'application/json'},body:JSON.stringify({co:'가상항공',sys:'works',days:5})}).then(r=>r.json())");ck('코드 발급',code.get('ok'),code)
            VP=((1280,800),(390,844));BX={}
            for vp in VP:
                for l in('ko','en'):
                    G=await pg(vp,l);await G.goto(U);await G.wait_for_timeout(500);await G.evaluate(STILL);ck(f'입장 화면 {l} {vp[0]}: 언어 단추 2개 · 한국어 없음(영어)',await G.locator('[data-l]').count()==2 and (l=='ko' or not re.search('[가-힣]',(await G.inner_text('body')).replace('한국어',''))))
                    await G.screenshot(path=f'{SH}/298_gate_{l}_{vp[0]}.png');BX[vp]=await G.evaluate("(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),d=q('.lgside'),b=q('.lgbrand'),h=q('.lghead'),l=q('.lglang');return [[0,b.top-60,d.right,d.bottom],[h.left-2,h.top-2,h.right,h.bottom+2],[l.left-2,l.top-2,l.right+2,l.bottom+2]]})()");
                    await G.click('#fg');await G.evaluate(STILL);await G.screenshot(path=f'{SH}/298_gfg_{l}_{vp[0]}.png');await G.click('#back');sql("DELETE FROM auth_fail")
                    await G.fill('#id','x');await G.fill('#pw','x');await G.click('#li');await G.wait_for_function("document.getElementById('m').textContent&&!document.getElementById('m').classList.contains('ok')");await G.fill('#id','');await G.fill('#pw','');await G.evaluate(STILL);await G.mouse.move(5,5);await G.screenshot(path=f'{SH}/298_gbad_{l}_{vp[0]}.png');await G.context.close()
            # 세 시스템: 원본 파일로 그린 화면끼리 비교
            for s in('works','ground','revenue'):
                h=subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('src/login_common.js','utf8');process.stdout.write(new Function(s+';return LGC')().page({sys:process.argv[1],nonce:'n'}))",s]).decode()
                for vp in VP:
                    for l in('ko','en'):
                        G=await pg(vp,l);await G.route(U+'x',(lambda t:lambda r:r.fulfill(content_type='text/html',body=t))(h));await G.goto(U+'x');await G.wait_for_timeout(400);await G.evaluate(STILL);await G.screenshot(path=f'{SH}/298_{s}_{l}_{vp[0]}.png');o=await G.evaluate("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&x.getClientRects().length>1||x.scrollWidth>x.clientWidth+1).length]");ck(f'{s} {l} {vp[0]}: 가로 넘침 · 단추 줄바꿈 없음',o[0]<=0 and o[1]==0,o);await G.context.close()
            for vp in VP:
                for l in('ko','en'):
                    for s in('ground','revenue'):d=diff(f'{SH}/298_works_{l}_{vp[0]}.png',f'{SH}/298_{s}_{l}_{vp[0]}.png',BX[vp]);ck(f'works = {s} {l} {vp[0]}(이름 · 설명 · 언어 단추 제외)',d is None,d)
            # 입장 코드 → 시연 화면
            K=await pg((390,844));await K.goto(U+'?sso=2fa');ck('회사 계정 2단계 인증 화면',await K.inner_text('#h')=='2단계 인증' and await K.is_visible('#tf') and not await K.is_visible('#id') and not await K.is_visible('#c') and await K.inner_text('#fg')=='취소하고 로그인 화면으로');await K.screenshot(path=f'{SH}/298_sso2.png');await K.click('#fg');await K.wait_for_function("/취소/.test(document.getElementById('m').textContent)");ck('취소 → 로그인 화면',await K.is_visible('#id') and await K.is_visible('#c') and await K.inner_text('#fg')=='비밀번호를 잊으셨나요?');await K.context.close()
            C=await pg((1280,800));await C.goto(U+'#dash');await C.fill('#c','AAAA-BBBB-CCCC');await C.click('#go');await C.wait_for_function("/일치하지/.test(document.getElementById('m2').textContent)");ck('틀린 코드는 코드 칸 아래에',await C.inner_text('#m')=='');await C.evaluate("sessionStorage.setItem('gAskL','1')");await C.fill('#c',code['code'].lower());await C.press('#c','Enter')
            await C.wait_for_function("window.SD_DEMO&&document.getElementById('login')&&document.getElementById('login').hidden",timeout=240000);ck('맞는 코드(주소에 # 있어도) → 로그인 없이 시연 화면 · 로그아웃 표시(gAskL) 지움',await C.evaluate("sessionStorage.getItem('gAskL')") is None);await C.wait_for_selector('#demoChip',timeout=60000);await C.wait_for_timeout(1500);await C.screenshot(path=f'{SH}/298_demo.png')
            N=await C.context.new_page();await N.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());await N.goto(U);await N.wait_for_function("window.SD_DEMO&&document.getElementById('login').hidden",timeout=240000);ck('새 탭도 코드 입력 없이 시연 화면',True)
            await C.click('#demoChip button');await C.wait_for_function("!window.SD_DEMO&&document.getElementById('login')&&!document.getElementById('login').hidden&&!document.getElementById('login').classList.contains('lgpre')",timeout=180000);ck('시연 종료 → 로그인 화면(입장 코드 칸 있음)',await C.is_visible('#lgCode') and await C.locator('#lgDemo').count()==0);await C.fill('#lgCode',code['code']);await C.click('#lgCodeGo');await C.wait_for_function("window.SD_DEMO&&document.getElementById('login').hidden",timeout=240000);ck('다시 코드로 시연 화면',True)
            await A.evaluate("id=>fetch('/api/g/admin/gate/off',{method:'POST',headers:{'X-G':'1','Content-Type':'application/json'},body:JSON.stringify({id})})",code['id']);await C.bring_to_front();await C.wait_for_selector('#v_code',timeout=90000);ck('사용 중지 → 열어 둔 시연 화면도 1분 안에 닫힘',True)
            await C.fill('#id','admin');await C.fill('#pw','Garrula-2026');await C.click('#li');await C.wait_for_function("window.SD_BUILD&&!window.SD_DEMO&&document.getElementById('login').hidden",timeout=180000);ck('같은 기기에서 직원 로그인 → 실제 화면(시연 아님)',await C.evaluate("localStorage.getItem('sdGateV')")is None)
            # 프로그램 안 로그인 화면 = 입장 화면
            P.terminate();P.wait();globals()['P2']=srv(0);time.sleep(1.5)
            for vp in VP:
                for l in('ko','en'):
                    G=await pg(vp,l);await G.goto(U);await G.wait_for_function("!document.getElementById('login').classList.contains('lgpre')&&!document.getElementById('lg_login').hidden",timeout=180000);await G.wait_for_timeout(900);await G.evaluate(STILL);await G.screenshot(path=f'{SH}/298_app_{l}_{vp[0]}.png');d=diff(f'{SH}/298_gate_{l}_{vp[0]}.png',f'{SH}/298_app_{l}_{vp[0]}.png');ck(f'입장 화면 = 프로그램 로그인 화면 {l} {vp[0]}',d is None,d)
                    sql("DELETE FROM auth_fail");await G.fill('#lgId','x');await G.fill('#lgPw','x');await G.click('#lgGo');await G.wait_for_timeout(1800);await G.fill('#lgId','');await G.fill('#lgPw','');await G.evaluate(STILL);await G.mouse.move(5,5);await G.screenshot(path=f'{SH}/298_abad_{l}_{vp[0]}.png');d=diff(f'{SH}/298_gbad_{l}_{vp[0]}.png',f'{SH}/298_abad_{l}_{vp[0]}.png');ck(f'  틀린 비밀번호 문구와 자리 {l} {vp[0]}',d is None,d)
                    await G.click('#lgForgotL');await G.wait_for_timeout(200);await G.evaluate(STILL);await G.screenshot(path=f'{SH}/298_afg_{l}_{vp[0]}.png');d=diff(f'{SH}/298_gfg_{l}_{vp[0]}.png',f'{SH}/298_afg_{l}_{vp[0]}.png');ck(f'  비밀번호 재설정 화면 {l} {vp[0]}',d is None,d);await G.context.close()
            await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:
        for q in(P,globals().get('P2')):
            if q:q.terminate()
    print(f'\n== shot298: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
