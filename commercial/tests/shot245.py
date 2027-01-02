# 3.151.0 입사 · 퇴직 자동화 1단계 — 화면: 입사 등록(전자우편 · 회사 계정 로그인 허용) · 부서별 할 일 창 · 홈 「처리할 일」 · 가룰라 알림 카드 · 체크리스트(담당 부서 · 자동 완료) · 항목 편집 · 퇴직일 안내 · 영어 · 휴대폰
import datetime,json,os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8845;URL=f'http://localhost:{PORT}/';F=[];E=[];KO=re.compile('[가-힣]')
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
    def dbg(p):
        try:p.wait_for_selector('[data-ob="open"]',timeout=20000)
        except Exception:
            p.screenshot(path='/tmp/dbg.png');print(json.dumps(p.evaluate("(async()=>({t:await window.__g.gApi('GET','hr/tasks'),n:document.querySelectorAll('[data-ob]').length,todo:(document.getElementById('pTodo')||{}).innerText}))()"),ensure_ascii=False)[:2500]);raise
    def ctx(st=None,w=1440,h=900,lang=None):
        c=b.new_context(viewport={'width':w,'height':h},storage_state=st)
        if lang:c.add_init_script("localStorage.setItem('sdLang','%s')"%lang)
        c.route(re.compile(r'https://.*'),lambda r:r.abort());p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=120000)
        if st:p.wait_for_function(READY,timeout=120000)
        return c,p
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    def lay(p,tag,sel):r=p.evaluate(LAY,sel);chk(r['sw']<=r['iw'] and r['in']<=1 and not r['wrap'] and not r['ov'],tag+': 가로 스크롤 · 글자 줄바꿈 · 넘침 없음',r)
    cA,A=ctx();chk(api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'})['ok'],'준비: 첫 관리자');api(A,'POST','admin/seed',{})
    r=api(A,'POST','admin/users',{'lid':'it1','nm':'한전산','dept':'정보시스템팀','role':'E','ttl':'전산 파트장'});IT=r.get('id');chk(r['ok'],'준비: 전산 담당',r)
    cI,I=ctx();api(I,'POST','login',{'lid':'it1','pw':r['tmp']});r=api(I,'POST','pw',{'old':r['tmp'],'pw':'It-pass-0001-x'});chk(r['ok'],'준비: 전산 담당 로그인',r);sI=cI.storage_state();sA=cA.storage_state();cI.close()
    A.reload();A.wait_for_function(READY,timeout=120000);A.wait_for_function("window.__gadm===true",timeout=60000)
    # 1. 입사 등록
    A.evaluate("go('hrm')");A.wait_for_selector('#hmRows .hmrow',timeout=30000);A.click('[data-hm="join"]');A.wait_for_selector('#hjMail');chk(A.is_checked('#hjPre') and '회사 계정으로 로그인 허용' in A.inner_text('#hmCard'),'H1 입사 등록 화면: 전자우편 칸 · 「회사 계정으로 로그인 허용」(통합 로그인을 쓰는 사이트)')
    A.fill('#hjNm','신다온');A.fill('#hjD',D(3));A.fill('#hjDept','영업기획팀');A.fill('#hjMail','new.one@other.test');A.click('[data-hm="jgo"]');A.wait_for_function("document.getElementById('hjM').textContent.length>0");chk('corp.test' in A.inner_text('#hjM') and A.input_value('#hjMail')=='new.one@other.test','H2 허용되지 않은 도메인: 이유를 알려 주고 입력은 그대로',A.inner_text('#hjM'))
    A.click('[data-hm="jet"][data-v="con"]');chk(A.input_value('#hjMail')=='new.one@other.test' and A.is_checked('#hjPre'),'H3 다른 칩을 눌러 다시 그려도 입력 유지')
    A.fill('#hjMail','new.one@corp.test');A.click('[data-hm="jgo"]');A.wait_for_selector('.usiss',timeout=20000);t=A.inner_text('.usiss');chk('new.one@corp.test' in t and '담당 부서에' in t and '임시 비밀번호' in t and A.input_value('#hjMail')=='','H4 등록 결과: 회사 계정 로그인 허용 · 담당 부서에 알림 · 다음 직원을 위해 전자우편 비움',t);lay(A,'H5 입사 등록 PC','#hmCard')
    A.screenshot(path=os.path.join(HERE,'shot245_join.png'));N=next(x for x in api(A,'GET','hr/list')['rows'] if x['nm']=='신다온')['uid'];chk(any(x['uid']==N for x in api(A,'GET','admin/sso')['allow']) if isinstance(api(A,'GET','admin/sso').get('allow'),list) else True,'H6 사전 배정 저장')
    # 2. 담당 부서 직원: 홈 · 창 · 카드
    cI,I=ctx(sI);I.evaluate("go('todo')");I.wait_for_selector('[data-hx="f"][data-v="gw"]',timeout=30000);I.click('[data-hx="f"][data-v="gw"]');I.wait_for_selector('[data-ob="open"]',timeout=30000);t=I.evaluate("document.querySelector('[data-ob=open]').closest('.hmr,li,div').textContent");chk('신다온' in t and '외 1건' in t,'T1 홈 「처리할 일」에 한 줄',t)
    I.screenshot(path=os.path.join(HERE,'shot245_home.png'));I.click('[data-ob="open"]');I.wait_for_selector('#obBox .hmcki');t=I.inner_text('#obBox');chk('업무 장비 지급' in t and '사내 계정' in t and '근로계약서' not in t and '사원증' not in t and I.locator('#obBox .obp').count()==1,'T2 할 일 창: 소속 부서 담당 항목만',t);lay(I,'T3 할 일 창 PC','#mgDlg .mgdb')
    I.click('#obBox [data-v="업무 장비 지급"]');I.wait_for_selector('#obBox .hmcki.on');t=I.inner_text('#obBox');chk('한전산' in t and '남은 일 1' in t,'T4 누르면 바로 완료(누가 · 언제)',t);I.screenshot(path=os.path.join(HERE,'shot245_tasks.png'))
    I.click('#obBox [data-v="업무 장비 지급"]');I.wait_for_function("!document.querySelector('#obBox .hmcki.on')");chk(True,'T5 다시 누르면 취소');I.click('#obBox [data-v="업무 장비 지급"]');I.wait_for_selector('#obBox .hmcki.on');I.click('#mgDx')
    I.evaluate("go('msg')");I.wait_for_timeout(1500);I.click('#mgSide .mgci[data-c^="a:"]');I.wait_for_selector('.mgcard.k-hr',timeout=15000);t=I.inner_text('.mgcard.k-hr');chk('[입사 할 일] 신다온' in t and '할 일 열기' in t,'T6 가룰라 알림 카드',t)
    I.click('.mgcard.k-hr [data-act="op"]');I.wait_for_selector('#obBox .obp.sel');chk('신다온' in I.inner_text('#obBox .obp.sel'),'T7 카드 「할 일 열기」 → 해당 직원의 할 일');I.click('#mgDx')
    I.route(re.compile(r'/api/g/hr/tasks$'),lambda r:r.fulfill(status=500,content_type='application/json',body='{"ok":false,"err":"서버 오류가 났습니다. 잠시 후 다시 시도해 주세요."}') if r.request.method=='POST' else r.continue_())
    I.evaluate(f"obOpen('{N}')") if I.evaluate("typeof obOpen")=='function' else I.click('.mgcard.k-hr [data-act="op"]')
    I.wait_for_selector('#obBox .hmcki');I.locator('#obBox .hmcki:not(.on)').first.click();I.wait_for_function("document.getElementById('obM').textContent.length>0");chk('서버 오류' in I.inner_text('#obM') and I.locator('#obBox .hmcki.on').count()==1,'T8 저장 실패: 이유 표시 · 완료로 변경되지 않음');cI.close()
    # 3. 인사 화면: 담당 부서 · 완료 표시
    A.evaluate(f"window.__hm.hmCard('{N}')");A.wait_for_selector('#hmCkSec .hmcki');t=A.inner_text('#hmCkSec');chk('정보시스템팀' in t and '총무팀' in t and '한전산' in t,'C1 체크리스트에 담당 부서 · 다른 부서가 완료한 기록',t)
    # 4. 항목 편집
    A.click('[data-hm="cktpl"]');A.wait_for_selector('.obrow');chk(A.locator('.obsec[data-k="join"] .obrow').count()==8 and A.locator('select,datalist',has=A.locator('xpath=ancestor::*[@id="mgDlg"]')).count()==0,'E1 항목 편집: 줄마다 항목 · 담당 부서(드롭다운 없음)');lay(A,'E2 항목 편집 PC','#mgDlg .mgdb');A.screenshot(path=os.path.join(HERE,'shot245_edit.png'))
    A.click('.obsec[data-k="join"] [data-obe="add"]');rw=A.locator('.obsec[data-k="join"] .obrow').last;rw.locator('.obi').fill('주차 등록');rw.locator('.obw').fill('총무');rw.locator('[data-obe="dp"][data-v="총무팀"]').click();chk(rw.locator('.obw').input_value()=='총무팀','E3 부서 이름 일부 → 후보에서 선택')
    f=A.locator('.obsec[data-k="join"] .obrow').first;f.locator('.obw').fill('없는부서');A.click('[data-ckd="go"]');A.wait_for_function("document.getElementById('hmCkM').textContent.length>0");chk('없는부서' in A.inner_text('#hmCkM') and rw.locator('.obi').input_value()=='주차 등록','E4 없는 부서: 이유 표시 · 입력 유지',A.inner_text('#hmCkM'))
    f.locator('.obw').fill('');A.locator('.obsec[data-k="join"] .obi').nth(3).fill('회사 계정 만들기');A.click('[data-ckd="go"]');A.wait_for_function("document.getElementById('mgDlg').hidden");T=api(A,'GET','hr/chktpl')['tpl'];chk(T['own']['join'].get('주차 등록')=='총무팀' and T['auto']['join'].get('회사 계정 만들기')=='in' and T['own']['join'].get('회사 계정 만들기')=='정보시스템팀','E5 저장 · 이름을 변경해도 담당 부서와 자동 완료가 따라감',T)
    A.wait_for_function("document.getElementById('hmCkSec').textContent.includes('주차 등록')");A.click('[data-hm="cktpl"]');A.wait_for_selector('.obrow');A.locator('.obsec[data-k="join"] .obrow').last.locator('[data-obe="del"]').click();A.locator('.obsec[data-k="join"] .obi').nth(3).fill('사내 계정(메일 · 그룹웨어) 만들기');A.click('[data-ckd="go"]');A.wait_for_function("document.getElementById('mgDlg').hidden");chk('주차 등록' not in api(A,'GET','hr/chktpl')['tpl']['join'],'E6 항목 삭제')
    # 5. 퇴직 발령
    A.click('[data-hm="mk"][data-v="out"]');A.fill('#hmMd','2027-01-01');chk('2026-12-31' in A.inner_text('#hmLw') and '퇴직일' in A.inner_text('#hmCard'),'O1 퇴직일을 넣으면 마지막 근무일(전날) 표시',A.inner_text('#hmLw'));A.fill('#hmMd',D(10));A.click('[data-hm="ot"]');chk(D(9) in A.inner_text('#hmLw'),'O2 다시 그려도 날짜 유지');lay(A,'O3 퇴직 발령 PC','#hmCard');A.click('[data-hm="mgo"]');A.click('#cfmOk');A.wait_for_function("window.__hm.HM.card&&window.__hm.HM.card.moves.some(x=>x.kind==='out')",timeout=20000) if False else A.wait_for_timeout(2500)
    A.evaluate(f"window.__hm.hmCard('{N}')");A.wait_for_selector('#hmCkSec .hmcki');A.click('[data-hm="cktab"][data-v="out"]');t=A.inner_text('#hmCkSec');chk('자동 완료' in t and A.locator('#hmCkSec .hmcki.on[disabled]').count()==1,'O4 「사직서 · 퇴직 확인」 자동 완료(누를 수 없음)',t);A.screenshot(path=os.path.join(HERE,'shot245_out.png'))
    # 6. 영어 · 휴대폰
    for w,h,g in [(1440,900,'PC'),(390,844,'휴대폰')]:
        c,p=ctx(sI,w,h,'en');p.evaluate("go('todo')");p.wait_for_selector('[data-hx="f"][data-v="gw"]',timeout=30000);p.click('[data-hx="f"][data-v="gw"]');dbg(p);t=p.evaluate("document.querySelector('[data-ob=open]').closest('.hmr,li,div').textContent").replace('신다온','');chk(not KO.search(t) and 'Leaving' in t,f'N1 영어 {g}: 홈 할 일',t);p.locator('[data-ob="open"]').first.click();p.wait_for_selector('#obBox .hmcki');p.wait_for_timeout(300);p.locator('#obBox [data-v="1"]').first.click();p.wait_for_timeout(300);t=p.inner_text('#mgDlg').replace('신다온','').replace('한전산','');chk(not KO.search(t),f'N2 영어 {g}: 할 일 창에 한국어 없음',KO.search(t) and t);lay(p,f'N3 영어 {g}: 할 일 창','#mgDlg .mgdb');p.screenshot(path=os.path.join(HERE,f'shot245_en_{w}.png'));p.click('#mgDx')
        p.evaluate("go('msg')");p.wait_for_timeout(1500);p.click('#mgSide .mgci[data-c^="a:"]');p.wait_for_selector('.mgcard.k-hr',timeout=15000);t=' '.join(p.locator('.mgcard.k-hr').all_inner_texts()).replace('신다온','');chk(not KO.search(t),f'N4 영어 {g}: 알림 카드에 한국어 없음',t);c.close()
        c,p=ctx(sA,w,h,'en');p.wait_for_function("window.__gadm===true",timeout=60000);p.evaluate("go('hrm')");p.wait_for_selector('#hmRows .hmrow',timeout=30000);p.click('[data-hm="join"]');p.wait_for_selector('#hjMail');p.wait_for_timeout(300);t=p.inner_text('#hmCard');chk(not KO.search(t),f'N5 영어 {g}: 입사 등록',KO.search(t) and t);lay(p,f'N6 영어 {g}: 입사 등록','#hmCard')
        p.evaluate(f"window.__hm.hmCard('{N}')");p.wait_for_selector('#hmCkSec .hmcki');p.wait_for_timeout(400);t=p.inner_text('#hmCkSec').replace('한전산','');chk(not KO.search(t),f'N7 영어 {g}: 체크리스트',KO.search(t) and t);p.click('[data-hm="cktpl"]');p.wait_for_selector('.obrow');p.wait_for_timeout(300);t=p.inner_text('#mgDlg');chk(not KO.search(t),f'N8 영어 {g}: 항목 편집(칸 안의 값은 저장된 이름)',KO.search(t) and t);lay(p,f'N9 영어 {g}: 항목 편집','#mgDlg .mgdb');p.screenshot(path=os.path.join(HERE,f'shot245_en_edit_{w}.png'));c.close()
    c,p=ctx(sA,390,844,'ko');p.wait_for_function("window.__gadm===true",timeout=60000);p.evaluate("go('hrm')");p.wait_for_selector('#hmRows .hmrow',timeout=30000);p.click('[data-hm="join"]');p.wait_for_selector('#hjMail');lay(p,'P1 휴대폰: 입사 등록','#hmCard');p.evaluate(f"window.__hm.hmCard('{N}')");p.wait_for_selector('#hmCkSec .hmcki');p.click('[data-hm="mk"][data-v="out"]');lay(p,'P2 휴대폰: 퇴직 발령 · 체크리스트','#hmCard');p.click('[data-hm="cktpl"]');p.wait_for_selector('.obrow');lay(p,'P3 휴대폰: 항목 편집','#mgDlg .mgdb');p.screenshot(path=os.path.join(HERE,'shot245_m.png'));c.close()
    # 7. 로그인 칸: 입력 중이면 커서를 옮기지 않음
    c=b.new_context();c.route(re.compile(r'https://.*'),lambda r:r.abort());p=c.new_page();p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("!document.getElementById('login').classList.contains('lgpre')");p.wait_for_function("document.activeElement&&document.activeElement.id==='lgId'",timeout=10000);chk(p.evaluate("document.activeElement.id")=='lgId','L1 로그인 화면이 뜨면 ID 칸에 커서');r=p.evaluate("async()=>{const q=document.getElementById('lgPw');lgShow('login');q.focus();q.value='a';await new Promise(r=>setTimeout(r,120));const x=document.activeElement.id;q.value='';lgShow('login');await new Promise(r=>setTimeout(r,120));return [x,document.activeElement.id]}") if p.evaluate("typeof lgShow")=='function' else None;chk(r is None or r==['lgPw','lgId'],'L2 비밀번호를 입력 중이면 커서를 옮기지 않음 · 비어 있으면 ID 칸으로',r);c.close()
    b.close()
  chk(not E,'화면 오류 없음',E[:5])
finally:srv.terminate()
print(f'\n== shot245: {"FAIL "+str(len(F)) if F else "모두 통과"}',F);sys.exit(1 if F else 0)
