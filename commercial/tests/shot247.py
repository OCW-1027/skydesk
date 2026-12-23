# 3.153.0 직원 일괄 등록 전자우편 — 화면: 입사 등록(전자우편 · 회사 계정 로그인 허용) · 부서별 할 일 창 · 홈 「처리할 일」 · 가룰라 알림 카드 · 체크리스트(맡는 부서 · 자동 완료) · 항목 편집 · 퇴직일 안내 · 영어 · 휴대폰
import datetime,json,os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8847;URL=f'http://localhost:{PORT}/';F=[];E=[];KO=re.compile('[가-힣]')
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:700].replace('\n',' / ')),flush=True)
    if not c:F.append(m)
kst=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=9);D=lambda n:(kst+datetime.timedelta(days=n)).date().isoformat()
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_SSO_FAKE='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && !window.__gApiN"
LAY="""(sel)=>{const R=document.querySelector(sel),bt=[...R.querySelectorAll('.btn,.wkpick,.gwpill')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,t=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())t.push(q.top);}return t.length&&Math.max(...t)-Math.min(...t)>6;}).map(x=>x.textContent.trim()),ov=[...R.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().right>innerWidth+1).length;return {sw:document.documentElement.scrollWidth,iw:innerWidth,in:R.scrollWidth-R.clientWidth,wrap:bt,ov}}"""
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def ctx(st=None,w=1440,h=900,lang=None):
        c=b.new_context(viewport={'width':w,'height':h},storage_state=st)
        if lang:c.add_init_script("localStorage.setItem('sdLang','%s')"%lang)
        c.route(re.compile(r'https://.*'),lambda r:r.abort());p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000)
        if st:p.wait_for_function(READY,timeout=120000)
        return c,p
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    def lay(p,tag,sel):r=p.evaluate(LAY,sel);chk(r['sw']<=r['iw'] and r['in']<=1 and not r['wrap'] and not r['ov'],tag+': 가로 스크롤 · 글자 줄바꿈 · 넘침 없음',r)
    cA,A=ctx();chk(api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'})['ok'],'준비: 첫 관리자');api(A,'POST','admin/seed',{})
    r=api(A,'POST','admin/users',{'lid':'it1','nm':'한전산','dept':'정보시스템팀','role':'E','ttl':'전산 파트장','email':'it1@corp.test'});chk(r['ok'],'준비: 전산 담당',r);sA=cA.storage_state()
    A.reload();A.wait_for_function(READY,timeout=120000);A.wait_for_function("window.__gadm===true",timeout=60000)
    H='이름,부서,입사일,직군,직급 · 직책,파트,사번,고용 형태,기지,승무원 등급,기종 자격,전자우편\n'
    def up(p,rows,head=H):p.set_input_files('#hbF',files=[{'name':'staff.csv','mimeType':'text/csv','buffer':(head+'\n'.join(rows)+'\n').encode('utf-8')}]);p.wait_for_selector('.hbprev,.hbmsg');p.wait_for_timeout(150)
    def op(p):p.evaluate("go('hrm')");p.wait_for_selector('#hmRows .hmrow',timeout=30000);p.click('[data-hm="bulk"]');p.wait_for_selector('#hbF',state='attached')
    row=lambda nm,em,d=0,dp='영업기획팀':f'{nm},{dp},{D(d)},일반직,사원,,,정규직,ICN,,,{em}'
    op(A);chk('회사 계정으로 로그인하게' in A.inner_text('#hmCard') and A.locator('#hbPre').count()==0,'B1 안내 문구 · 파일을 고르기 전에는 허용 선택 칸 없음')
    with A.expect_download() as dl:A.click('[data-hm="btpl"]')
    t=open(dl.value.path(),encoding='utf-8-sig').read().split('\n');chk(t[0].endswith(',전자우편') and all(len(x.split(','))==len(t[0].split(',')) for x in t[:3]) and 'example.com' in t[1],'B2 양식: 전자우편 칸 · 예시 줄의 칸 수 일치',t)
    up(A,[row('이한별','bad-mail'),row('박새롬','dup@corp.test'),row('최가람','DUP@corp.test')]);t=A.inner_text('.hbbad');chk('형식이 올바르지' in t and '같은 전자우편이 두 번' in t and A.is_disabled('[data-hm="bgo"]'),'B3 파일 검사: 형식 · 파일 안 중복(대소문자 무시)',t)
    up(A,[row('이한별','')]);chk(A.locator('#hbPre').count()==0 and A.is_enabled('[data-hm="bgo"]'),'B4 전자우편이 하나도 없으면 허용 칸을 보이지 않음')
    up(A,[row('이한별','one@corp.test'),row('박새롬','two@other.test'),row('최가람','')]);chk(A.is_checked('#hbPre') and '2명' in A.inner_text('.hjpre') and 'one@corp.test' in A.inner_text('.hbprev'),'B5 미리 보기에 전자우편 · 허용 인원 수');lay(A,'B6 미리 보기 PC','#hmCard')
    A.click('[data-hm="bgo"]');A.click('#cfmOk');A.wait_for_selector('.hbbad',timeout=20000);t=A.inner_text('.hbbad');chk('corp.test' in t and '끄거나' in t and A.is_disabled('[data-hm="bgo"]'),'B7 허용되지 않은 도메인: 줄마다 이유와 방법',t)
    A.uncheck('#hbPre');A.wait_for_timeout(150);chk(A.locator('.hbbad').count()==0 and A.is_enabled('[data-hm="bgo"]') and not A.is_checked('#hbPre'),'B8 허용을 끄면 서버 오류 표시를 지우고 다시 등록할 수 있음')
    up(A,[row('이한별','one@corp.test'),row('박새롬','two@corp.test'),row('최가람','')]);A.is_checked('#hbPre') or A.check('#hbPre');A.click('[data-hm="bgo"]');A.click('#cfmOk');A.wait_for_function("(document.querySelector('.hbres')||{}).textContent?.includes('등록했습니다')",timeout=20000);t=A.inner_text('.hbres');chk('3명을 등록' in t and '2명의 회사 계정 로그인을 허용' in t and '알림을 받을 직원이 없는 부서' in t,'B9 결과: 등록 · 허용 인원 · 알림을 받을 직원이 없는 부서',t);lay(A,'B10 결과 PC','#hmCard');A.screenshot(path=os.path.join(HERE,'shot247_res.png'))
    A.route(re.compile(r'/api/g/hr/joins$'),lambda r:r.fulfill(status=200,content_type='application/json',body='{"ok":true,"n":1,"rows":[],"skip":[],"pre":0,"noown":[],"notifyPending":1}'));up(A,[row('노바다','')]);A.click('[data-hm="bgo"]');A.click('#cfmOk');A.wait_for_function("(document.querySelector('.hbres')||{}).textContent?.includes('알리지 못했습니다')",timeout=20000);chk(True,'B12 부서 알림을 저장하지 못하면 결과에 안내');A.unroute(re.compile(r'/api/g/hr/joins$'))
    A.click('#meBtn');A.click('#meAcct');A.click('#tmTab [data-v="users"]');A.wait_for_function("(document.getElementById('usTbl')||{}).textContent?.includes('이한별')",timeout=30000);T=A.evaluate("Object.fromEntries([...document.querySelectorAll('#usTbl tr')].slice(1).map(r=>[r.children[1].textContent.trim(),r.children[8].textContent.trim()]))");chk(T['이한별']=='회사 계정만' and T['최가람']=='ID 미발급','B11 사용자 목록 상태: 회사 계정만 / ID 미발급',T)
    for w,h,g in [(1440,900,'PC'),(390,844,'휴대폰')]:
        c,p=ctx(sA,w,h,'en');p.wait_for_function("window.__gadm===true",timeout=60000);op(p);up(p,[row('Kim A',f'a{w}@corp.test'),row('Lee B','bad'),f'Choi D,,{D(0)},없는직군,,,,,,,,bad2',row('Park C',f'c{w}@other.test')]);p.wait_for_timeout(300);t=p.inner_text('#hmCard').replace('영업기획팀','');chk(not KO.search(t),f'E1 영어 {g}: 검사 결과에 한국어 없음',t);lay(p,f'E2 영어 {g}: 검사 결과','#hmCard')
        up(p,[row('Kim A',f'a{w}@corp.test'),row('Park C',f'c{w}@other.test')]);p.click('[data-hm="bgo"]');p.click('#cfmOk');p.wait_for_selector('.hbbad',timeout=20000);p.wait_for_timeout(300);t=p.inner_text('#hmCard').replace('영업기획팀','');chk(not KO.search(t),f'E3 영어 {g}: 서버 오류에 한국어 없음',t)
        up(p,[row('Kim A',f'a{w}@corp.test')]);p.click('[data-hm="bgo"]');p.click('#cfmOk');p.wait_for_function("(document.querySelector('.hbres')||{}).textContent?.includes('registered')",timeout=20000);p.wait_for_timeout(300);t=p.inner_text('#hmCard');chk(not KO.search(t),f'E4 영어 {g}: 결과에 한국어 없음',t);lay(p,f'E5 영어 {g}: 결과','#hmCard');p.screenshot(path=os.path.join(HERE,f'shot247_en_{w}.png'))
        p.click('#meBtn');p.click('#meAcct');p.click('#tmTab [data-v="users"]');p.wait_for_function("(document.getElementById('usTbl')||{}).textContent?.includes('Company account only')",timeout=30000);chk(True,f'E6 영어 {g}: 상태 이름');c.close()
    c,p=ctx(sA,390,844,'ko');p.wait_for_function("window.__gadm===true",timeout=60000);op(p);up(p,[row('정하늘','very.long.email.address.for.layout.check@corp.test'),row('오나래','bad')]);lay(p,'P1 휴대폰: 미리 보기','#hmCard')
    for a,n in [('#hmRows .hmrow','직원'),('[data-hm="join"]','신규 입사 등록'),('[data-hm="bulk"]','일괄 등록')]:p.evaluate("scrollTo(0,0)");p.locator(a).first.click();p.wait_for_timeout(900);y=p.evaluate("document.getElementById('hmCard').getBoundingClientRect().top");chk(100<=y<600,f'P2 휴대폰: 「{n}」을 누르면 열린 내용이 보임',y)
    up(p,[row('정하늘','very.long.email.address.for.layout.check@corp.test'),row('오나래','bad')]);p.screenshot(path=os.path.join(HERE,'shot247_m.png'));c.close();b.close()
  chk(not E,'화면 오류 없음',E[:5])
finally:srv.terminate()
print(f'\n== shot247: {"FAIL "+str(len(F)) if F else "모두 통과"}',F);sys.exit(1 if F else 0)
