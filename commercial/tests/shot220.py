# 3.133.0 G3 영어판 1단계 — 위 「EN / 한」 단추 · 메뉴 · 탭 · 셀프 서비스 영어, 한국어 모드 그대로, 영문 경력증명서 인쇄(영문 성명 필수 · 회사 영문 정보), 영어 폰 가로 넘침
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8899;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,j,_=call('POST','cert/co',{'co_nm':'(가상) 트윈항공','co_ceo':'가상 대표','co_addr':'','co_tel':'','co_nm_en':'Twin Air (fictional)','co_ceo_en':'KIM Gasang','co_addr_en':'1-2-3 Fictional-ku'},ck);chk(j.get('ok'),'회사 영문 정보 저장',j)
        me=call('GET','me',None,ck)[1]['me']['id'];st,j,_=call('POST','hr/emp',{'uid':me,'join_d':'2020-04-01','eno':'A0001'},ck);chk(j.get('ok'),'입사일 등록',j)
        st,j,_=call('POST','cert',{'kind':'career','purpose':'가상 제출용'},ck);cid=j.get('id');st,j2,_=call('POST',f'cert/{cid}/ok',{},ck);chk(j2.get('ok'),'경력증명서 발급',j2)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            cx=await b.new_context(viewport={'width':1280,'height':800});L=await cx.new_page();L.on('pageerror',lambda e:E.append(str(e)));await L.route(re.compile(r'https://.*'),lambda r:r.abort());await L.goto(U);await L.wait_for_selector('#lg_login:not([hidden])',timeout=60000)
            chk(await L.inner_text('#lg_login h2')=='로그인','로그인 화면 한국어(기본)');await L.click('.lglang [data-lang=en]');await L.wait_for_load_state();await L.wait_for_selector('#lg_login:not([hidden])',timeout=60000);await L.wait_for_timeout(300)
            chk(await L.inner_text('#lg_login h2')=='Sign in' and await L.get_attribute('.lglang [data-lang=en]','aria-pressed')=='true','로그인 화면 언어 선택 → English(다시 열어도 유지)');await L.click('.lglang [data-lang=ko]');await L.wait_for_load_state();await L.wait_for_selector('#lg_login:not([hidden])',timeout=60000)
            chk(await L.inner_text('#lg_login h2')=='로그인','로그인 화면 → 한국어로 되돌림');await cx.close()
            for lang,w,h in (('en',1440,900),('ko',1440,900),('en',390,844),('en',1100,700),('en',1500,700)):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script("window.__SD_NOLOGIN__=true;try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                g=await A.evaluate("[...document.querySelectorAll('#grps button')].map(x=>x.innerText.trim())");lb=await A.inner_text('#langBtn')
                if lang=='ko':
                    chk(g[:4]==['홈','Garrula','그룹웨어','E-HR'] and lb=='EN','한국어: 메뉴 그대로 · 단추 EN',[g[:4],lb])
                    await A.evaluate("go('my')");await A.wait_for_selector('#ssMy .sstile',timeout=30000);t=await A.inner_text('#ssMy');chk('잔여 연차' in t,'한국어: 셀프 서비스 한국어',t[:80])
                    await A.evaluate("go('cert')");await A.wait_for_timeout(1500);await A.evaluate(f"window.__my.ceDoc('{cid}')");await A.wait_for_selector('[data-ce=print]',timeout=30000);await A.click('[data-ce=print]');await A.wait_for_timeout(800)
                    pr=await A.evaluate("(document.getElementById('wkPrn')||{}).innerHTML||''");chk('경력증명서' in pr and '위 사실을 증명합니다' in pr,'국문 증명서 인쇄 칸이 열림(인쇄 칸이 없던 문제)',pr[:200])
                    await cx.close();continue
                chk(g[:2]==['Home','Garrula'] and g[2] in ('Groupware','Office') and g[3:6]==['E-HR','Training','Sales'] and lb=='KO',f'영어({w}): 메뉴 그룹 영어 · 단추 KO',[g[:6],lb])
                chk(await A.evaluate("document.documentElement.lang")=='en','html lang=en')
                if w>760:
                    await A.evaluate("(()=>{const b=document.getElementById('meBtn');b.hidden=false;document.getElementById('meNm').innerHTML='오창우 <small>· 정보시스템팀</small>';})()");await A.wait_for_timeout(300)
                    ov=await A.evaluate("(()=>{const g=[...document.querySelectorAll('#grps button')].filter(x=>x.offsetParent);const a=document.querySelector('.abr').getBoundingClientRect();return [g[g.length-1].getBoundingClientRect().right,a.left,a.right,document.documentElement.scrollWidth]})()")
                    chk(ov[0]<=ov[1] and ov[2]<=w and ov[3]<=w,f'영어({w}): 메뉴와 오른쪽 단추 겹침 · 넘침 없음(계정 이름 표시)',ov)
                    if w in (1100,1500):await cx.close();continue
                await A.evaluate("go('my')");await A.wait_for_selector('#ssMy .sstile',timeout=30000);await A.wait_for_timeout(500)
                t=await A.inner_text('#ssMy');chk('Self-service' in t and 'Annual leave balance' in t and 'Frequent requests' in t,'영어: 셀프 서비스 칸',t[:200])
                tb=await A.evaluate("[...document.querySelectorAll('#tabs button')].filter(x=>!x.hidden&&x.offsetParent).map(x=>x.textContent.trim())");chk('My Profile' in tb and 'Attendance' in tb,'영어: 인사 탭',tb)
                inp=await A.input_value('#myEm');chk(not re.search('[A-Za-z]{20}',inp or ''),'입력 항목 값은 건드리지 않음')
                if w>1000:
                    for pg in ('rq','att','sched','chart','sis'):
                        await A.evaluate(f"go('{pg}')");await A.wait_for_timeout(2500)
                        left=await A.evaluate("(()=>{const w=document.createTreeWalker(document.body,4),o=[];let n;while(n=w.nextNode()){const e=n.parentElement;if(!e||!e.offsetParent||e.closest('[data-noi18n],#meBtn'))continue;const t=n.data.trim();if(/[가-힣]/.test(t))o.push(t);}return o})()")
                        chk(len(left)<=(3 if pg in ('rq','att') else 6),f'영어: {pg} 화면 남은 한국어 적음({len(left)})',left[:10])
                    await A.evaluate("go('cert')");await A.wait_for_timeout(1500);await A.evaluate(f"window.__my.ceDoc('{cid}')");await A.wait_for_selector('[data-ce=printen]',timeout=30000);await A.click('[data-ce=printen]');await A.wait_for_selector('#ceEnN')
                    await A.click('[data-cen=go]');await A.wait_for_timeout(300);m=await A.inner_text('#ceEnM');chk(bool(m.strip()),'영문 성명 없으면 안내',m)
                    await A.fill('#ceEnN','OH Changwoo');await A.fill('#ceEnT','Director');await A.click('[data-cen=go]');await A.wait_for_timeout(800)
                    pr=await A.evaluate("document.getElementById('wkPrn').innerHTML");chk('CERTIFICATE OF EMPLOYMENT HISTORY' in pr and 'OH Changwoo' in pr and 'Twin Air (fictional)' in pr and 'KIM Gasang' in pr,'영문 경력증명서 인쇄 내용',re.sub('<[^>]+>',' ',pr)[:400])
                else:
                    sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,'영어 폰: 가로 넘침 없음',sw)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot220:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
