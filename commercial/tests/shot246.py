# 3.152.0 입사 · 퇴직 자동화 2단계 — 화면: 사직서 결재 완료 → 홈 「퇴직 발령 초안」 → 인사 카드 「확인 대기 · 확정」 → 부서장 홈 「후임 지정」 → 퇴직 인계 창(넘길 일 · 후임 · 넘기기 · 해제) → 후임의 대신 처리 카드 · 본인 부재 위임 화면 · 영어 · 휴대폰
import datetime,json,os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8846;URL=f'http://localhost:{PORT}/';F=[];E=[];KO=re.compile('[가-힣]')
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:800].replace('\n',' / ')),flush=True)
    if not c:F.append(m)
kst=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=9);D=lambda n:(kst+datetime.timedelta(days=n)).date().isoformat()
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && !window.__gApiN"
LAY="""(sel)=>{const R=document.querySelector(sel),bt=[...R.querySelectorAll('.btn,.wkpick,.gwpill')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,t=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())t.push(q.top);}return t.length&&Math.max(...t)-Math.min(...t)>6;}).map(x=>x.textContent.trim()),ov=[...R.querySelectorAll('*')].filter(x=>x.offsetParent&&x.getBoundingClientRect().right>innerWidth+1).length;return {sw:document.documentElement.scrollWidth,iw:innerWidth,in:R.scrollWidth-R.clientWidth,wrap:bt,ov}}"""
NAMES=['신사직','한기획','고후임','나인사','도전산','마총무','관리자 오','주간 보고 가','주간 보고 나','사직서']
def strip(t):
    for n in NAMES:t=t.replace(n,'')
    return t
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
    def home(p,sel):
        p.evaluate("go('todo')");p.evaluate("window.__ob.hxLoad(1)");p.wait_for_selector('[data-hx="f"][data-v="gw"]',timeout=30000);p.click('[data-hx="f"][data-v="gw"]');p.wait_for_selector(sel,timeout=30000)
    def toCard(p):
        for k in range(8):
            p.wait_for_timeout(1500);p.evaluate(f"window.__ob.obToCard('{us['em1']}')")
            try:p.wait_for_selector('#hmHdSec',timeout=6000);return
            except Exception:pass
        p.screenshot(path='/tmp/dbg246.png');raise Exception('인사 카드가 열리지 않음: '+p.evaluate("JSON.stringify([document.querySelector('.tab.on,[aria-selected=true]')?.textContent,document.getElementById('pHrm')?.hidden,(document.getElementById('hmCard')||{}).innerText?.slice(0,200),(document.getElementById('toastBox')||{}).innerText])"))
    cA,A=ctx();chk(api(A,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'})['ok'],'준비: 첫 관리자')
    rows=[dict(lid='hd1',nm='한기획',dept='영업기획팀',hq='영업본부',ttl='팀장',head='Y'),dict(lid='em1',nm='신사직',dept='영업기획팀',hq='영업본부',ttl='대리'),dict(lid='su1',nm='고후임',dept='영업기획팀',hq='영업본부',ttl='과장'),dict(lid='hrh',nm='나인사',dept='인사팀',hq='경영지원본부',ttl='팀장',head='Y'),dict(lid='ith',nm='도전산',dept='정보시스템팀',hq='경영지원본부',ttl='팀장',head='Y'),dict(lid='gah',nm='마총무',dept='총무팀',hq='경영지원본부',ttl='팀장',head='Y')]
    r=api(A,'POST','admin/org',{'rows':rows,'dry':0});chk(r.get('ok'),'준비: 조직도 · 직원',r)
    us={x['lid']:x['id'] for x in api(A,'GET','admin/users')['users'] if x.get('lid')};S={}
    for lid in ['hd1','em1','su1','hrh']:
        t=api(A,'POST',f"admin/users/{us[lid]}/reset",{});c,p=ctx();api(p,'POST','login',{'lid':lid,'pw':t['tmp']});q=api(p,'POST','pw',{'old':t['tmp'],'pw':'Pw-'+lid+'-0001-x'});chk(q.get('ok'),'준비: 로그인 '+lid,[t,q]);S[lid]=c.storage_state();c.close()
    sA=cA.storage_state();A.reload();A.wait_for_function(READY,timeout=120000);A.wait_for_function("window.__gadm===true",timeout=60000)
    P={k:ctx(S[k])[1] for k in S};RB={'b':[{'t':'p','x':['보고']}]}
    X1=api(P['hd1'],'POST','apv/docs',{'form':'f_report','ttl':'주간 보고 가','body':{'period':'12월','body':RB},'line':[{'kind':'apv','uids':[us['em1']]}]});X2=api(A,'POST','apv/docs',{'form':'f_report','ttl':'주간 보고 나','body':{'period':'12월','body':RB},'line':[{'kind':'apv','uids':[us['em1']]}]})
    chk(X1.get('ok') and X2.get('ok'),'준비: 사직 예정자 차례의 결재 2건',[X1.get('err'),X2.get('err')]);x1=X1['doc']['id']
    R1=api(P['em1'],'POST','apv/docs',{'form':'f_resign','ttl':'사직서','body':{'day':D(20),'body':{'b':[{'t':'p','x':['일신상의 사유']}]}}});chk(R1.get('ok'),'준비: 사직서 상신',R1.get('err'));rid=R1['doc']['id']
    for k in range(6):
        d=api(P['em1'],'GET','apv/docs/'+rid)
        if not d.get('ok') or d['doc']['st']!='run':break
        for w in ['hd1','hrh']:api(P[w],'POST',f'apv/docs/{rid}/act',{'act':'ok'})
        api(A,'POST',f'apv/docs/{rid}/act',{'act':'ok'})
    dd=api(P['em1'],'GET','apv/docs/'+rid)['doc'];chk(dd['st']=='done','준비: 사직서 결재 완료',json.dumps([dd['st'],dd['cur'],dd.get('steps')],ensure_ascii=False));
    if dd['st']!='done':raise SystemExit(1)
    # 1. 인사 담당(관리자): 홈 → 인사 카드 → 확정
    home(A,'[data-ob="hm"]');t=A.evaluate("document.querySelector('[data-ob=hm]').closest('.hmr,li,div').textContent");chk('신사직' in t and '퇴직 발령 초안' in t and D(20) in t,'D1 홈 「처리할 일」에 퇴직 발령 초안',t);A.screenshot(path=os.path.join(HERE,'shot246_home.png'))
    A.click('[data-ob="hm"]');A.wait_for_selector('#hmCard [data-ob="mok"]',timeout=30000);t=A.inner_text('#hmCard .hmmvtbl');chk('확인 대기' in t and '사직서' in t and A.locator('#hmHdSec').count()==0,'D2 인사 카드 발령 이력: 확인 대기 · 확정 · 사직서 단추(인계 칸은 아직 없음)',t)
    for w,h,g in [(1440,900,'PC'),(390,844,'휴대폰')]:
        c,p=ctx(sA,w,h,'en');p.wait_for_function("window.__gadm===true",timeout=60000)
        for k in range(8):
            p.wait_for_timeout(1500);p.evaluate(f"window.__ob.obToCard('{us['em1']}')")
            try:p.wait_for_selector('#hmCard [data-ob="mok"]',timeout=6000);break
            except Exception:pass
        p.click('#hmCard [data-ob="mok"]');p.wait_for_selector('#odD');p.wait_for_timeout(400);t=strip(p.inner_text('#mgDlg'));chk(not KO.search(t),f'N0 영어 {g}: 확정 창에 한국어 없음',KO.search(t) and t);lay(p,f'N0 영어 {g}: 확정 창','#mgDlg .mgdb');p.click('[data-od="x"]');t=strip(p.inner_text('#hmCard .hmmvtbl'));chk('Awaiting confirmation' in t and 'Resignation' in t,f'N0 영어 {g}: 발령 이력의 확인 대기',t[:300]);c.close()
    A.click('#hmCard [data-ob="mok"]');A.wait_for_selector('#odD');chk(A.input_value('#odD')==D(20) and D(19) in A.inner_text('#odLw') and A.get_attribute('#odOt [data-v="vol"]','aria-pressed')=='true','D3 확정 창: 퇴직 희망일 · 마지막 근무일 · 사유가 채워져 있음');lay(A,'D4 확정 창 PC','#mgDlg .mgdb');A.screenshot(path=os.path.join(HERE,'shot246_ok.png'))
    A.fill('#odD','');A.click('[data-od="go"]');chk('퇴직일' in A.inner_text('#odM'),'D5 퇴직일이 없으면 확정되지 않음');A.fill('#odD',D(25));chk(D(24) in A.inner_text('#odLw'),'D6 날짜를 변경하면 마지막 근무일도 변경됨')
    A.click('[data-od="go"]');A.wait_for_function("document.getElementById('mgDlg').hidden");A.wait_for_selector('#hmHdSec',timeout=20000);t=A.inner_text('#hmCard .hmmvtbl');chk('예정' in t and D(25) in t and '확인 대기' not in t,'D7 확정 → 예정 발령 · 「퇴직 인계」 칸 표시',t)
    # 2. 부서장: 영어 화면(지정 전)
    for w,h,g in [(1440,900,'PC'),(390,844,'휴대폰')]:
        c,p=ctx(S['hd1'],w,h,'en');home(p,'[data-ob="hd"]');t=strip(p.evaluate("document.querySelector('[data-ob=hd]').closest('.hmr,li,div').textContent"));chk(not KO.search(t) and 'successor' in t,f'N1 영어 {g}: 홈 「후임 지정」',t)
        p.locator('[data-ob="hd"]').first.click();p.wait_for_selector('#hdBox [data-hd="go"]');p.wait_for_timeout(300);t=strip(p.inner_text('#mgDlg'));chk(not KO.search(t),f'N2 영어 {g}: 퇴직 인계 창에 한국어 없음',KO.search(t) and t);lay(p,f'N3 영어 {g}: 퇴직 인계 창','#mgDlg .mgdb');p.screenshot(path=os.path.join(HERE,f'shot246_en_{w}.png'));p.click('#mgDx')
        p.evaluate("go('msg')");p.wait_for_timeout(1500);p.click('#mgSide .mgci[data-c^="a:"]');p.wait_for_selector('.mgcard.k-hr',timeout=15000);t=strip(' '.join(p.locator('.mgcard.k-hr').all_inner_texts()));chk(not KO.search(t) and 'Open handover' in t,f'N4 영어 {g}: 알림 카드',t);c.close()
    c,p=ctx(sA,1440,900,'en');p.wait_for_function("window.__gadm===true",timeout=60000);toCard(p);p.wait_for_timeout(400);t=strip(p.inner_text('#hmHdSec'));chk(not KO.search(t),'N5 영어: 인사 카드 「퇴직 인계」 칸',t);c.close()
    # 3. 부서장: 후임 지정
    H=P['hd1'];home(H,'[data-ob="hd"]');t=H.evaluate("document.querySelector('[data-ob=hd]').closest('.hmr,li,div').textContent");chk('신사직' in t and '결재 차례 2건' in t,'H1 부서장 홈에 「후임 지정」',t)
    H.click('[data-ob="hd"]');H.wait_for_selector('#hdBox [data-hd="go"]');t=H.inner_text('#hdBox');chk('업무 보고서' in t and '주간 보고' not in t and '지금 차례' in t and '고후임' in t and '나인사' not in H.inner_text('#hdC') and '일신상' not in t,'H2 인계 창: 넘길 결재(번호 · 양식 · 기안자, 제목 없음) · 같은 본부 후보만 · 사유 없음',t[:400]);lay(H,'H3 인계 창 PC','#mgDlg .mgdb');H.screenshot(path=os.path.join(HERE,'shot246_hand.png'))
    H.click('[data-hd="go"]');chk('후임' in H.inner_text('#hdM'),'H4 후임을 선택하지 않으면 넘기지 않음');H.fill('#hdQ','고후');chk(H.locator('#hdC [data-hd="to"]').count()==1,'H5 이름으로 후보 찾기');H.click('#hdC [data-hd="to"]');H.click('[data-hd="f"][data-v="now"]');H.click('[data-hd="go"]');H.click('#cfmOk');H.wait_for_selector('#hdBox .hdnow',timeout=20000);t=H.inner_text('#hdBox .hdnow')
    chk('고후임' in t and '지금 결재를 대신 처리' in t,'H6 넘기기 → 지정된 후임 표시',t);H.screenshot(path=os.path.join(HERE,'shot246_done.png'));H.click('#mgDx');H.evaluate("go('todo')");H.evaluate("window.__ob.hxLoad(1)");H.wait_for_timeout(2500);chk(H.locator('[data-ob="hd"]').count()==0,'H7 지정하면 홈 할 일에서 사라짐')
    # 4. 후임: 대신 처리 카드 → 승인
    U=P['su1'];U.reload();U.wait_for_function(READY,timeout=120000);U.evaluate("go('msg')");U.wait_for_timeout(1500);U.click('#mgSide .mgci[data-c^="a:"]');U.wait_for_selector('.mgcard.k-apv',timeout=20000);t=' '.join(U.locator('.mgcard').all_inner_texts());chk('신사직님 부재로 대신 처리' in t and '업무를 넘겨받았습니다' in t,'S1 후임에게 인계 안내 · 대신 처리 요청 카드',t[:500])
    r=api(U,'POST',f'apv/docs/{x1}/act',{'act':'ok'});chk(r.get('ok') and r['doc']['st']=='done','S2 후임이 대신 승인',r.get('err'))
    # 5. 본인: 부재 위임 화면
    M=P['em1'];M.reload();M.wait_for_function(READY,timeout=120000);M.evaluate("window.__ob.deleg()");M.wait_for_selector('#mgDlg .apdg');t=M.inner_text('#mgDlg');chk('퇴직 인계' in t and '고후임' in t and M.locator('#adOff').count()==0 and not M.is_visible('#adGo'),'M1 본인의 부재 위임 화면: 인계 표시 · 해제 · 변경 단추 없음',t[:300]);M.click('#mgDx')
    # 6. 해제 · 휴대폰
    c,p=ctx(S['hd1'],390,844,'ko');p.evaluate(f"window.__ob.hdOpen('{us['em1']}')");p.wait_for_selector('#hdBox .hdnow');lay(p,'P1 휴대폰: 퇴직 인계 창','#mgDlg .mgdb');p.screenshot(path=os.path.join(HERE,'shot246_m.png'));p.click('[data-hd="off"]');p.click('#cfmOk');p.wait_for_function("!document.querySelector('#hdBox .hdnow')",timeout=20000);chk(api(p,'GET','hr/hand?uid='+us['em1'])['hand'] is None,'P2 인계 해제');c.close()
    c,p=ctx(sA,390,844,'ko');p.wait_for_function("window.__gadm===true",timeout=60000);toCard(p);lay(p,'P3 휴대폰: 인사 카드','#hmCard');c.close()
    c,p=ctx(S['su1']);r=api(p,'GET','hr/hand?uid='+us['em1']);p.evaluate(f"window.__ob.hdOpen('{us['em1']}')");p.wait_for_timeout(1200);chk(r.get('status')==404 and p.evaluate("document.getElementById('mgDlg').hidden"),'P4 권한이 없는 직원은 인계 창을 열 수 없음',r);c.close()
    b.close()
  chk(not E,'화면 오류 없음',E[:5])
finally:srv.terminate()
print(f'\n== shot246: {"FAIL "+str(len(F)) if F else "모두 통과"}',F);sys.exit(1 if F else 0)
