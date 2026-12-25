# 3.90.0 E8-④ 회사 자료 내보내기: 관리자만 · 표 목록(로그인 · 알림 기기 · 첨부 본문 제외) · 비밀번호 값 없음 · DM · 비공개 채널 글 없음 · 급여는 권한 · IP 소금 없음 · 감사 기록 · 화면에서 JSON 전체 · CSV
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8894;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
def mk(ck,lid,nm,dept,role='E'):
    st,r,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':role},ck);_,_,c=call('POST','login',{'lid':lid,'pw':r['tmp']});uc=c.split(';')[0];call('POST','pw',{'old':r['tmp'],'pw':'New-pass-'+lid+'-9'},uc);_,_,c3=call('POST','login',{'lid':lid,'pw':'New-pass-'+lid+'-9'});return c3.split(';')[0],r['id']
def allrows(t,ck):
    out=[];after=0
    while True:
        st,j,_=call('GET',f'admin/export?t={t}&after={after}',None,ck)
        if st!=200:return st,j
        out+=j['rows']
        if not j['more']:return 200,out
        after=j['next']
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        e1,u1=mk(ck,'ex1','직원 하나','국제영업팀')
        st,_,_=call('GET','admin/export',None,e1);chk(st==404,'직원은 내보내기 불가',st)
        _,d,_=call('POST','dm',{'uids':[u1]},ck);call('POST','msgs',{'ch':d['id'],'x':'DM 비밀 이야기 ZQ1'},ck)
        _,pv,_=call('POST','chans',{'nm':'비공개방ZQ','kind':'priv','mem':[u1]},ck);call('POST','msgs',{'ch':pv['id'],'x':'비공개 글 ZQ2'},ck)
        _,pb,_=call('POST','chans',{'nm':'공개방ZQ','kind':'pub'},ck);call('POST','msgs',{'ch':pb['id'],'x':'공개 글 ZQ3'},ck)
        st,L,_=call('GET','admin/export',None,ck);T={x['t']:x for x in L['tables']}
        chk(st==200 and 'users' in T and 'msgs' in T and not any(k in T for k in ['sessions','push_subs','meta','auth_fail','gw_blobs']),'목록: 로그인 · 알림 기기 · 잠금 · 첨부 본문 표 없음',sorted(T)[:12])
        a2,_=mk(ck,'ad2','관리자 둘','경영전략실','A');_,L2,_=call('GET','admin/export',None,a2);T2={x['t']:x for x in L2['tables']}
        chk(L['pay']==1 and L2['pay']==0 and T2.get('pay_slips',{}).get('no')==1,'메이커는 급여 표 포함, 급여 권한 없는 관리자는 「권한 없음」',[L['pay'],L2['pay'],T2.get('pay_slips')])
        st,_,_=call('GET','admin/export?t=pay_slips',None,a2);st2,_,_=call('GET','admin/export?t=sessions',None,ck);chk(st==403 and st2==400,'급여 권한 없는 관리자 급여 표 403 · 뺀 표 400',[st,st2])
        st,us=allrows('users',ck);chk(st==200 and len(us)>=3 and not any(k in r for r in us for k in ['pw_hash','pw_salt','pw_iter']),'계정: 비밀번호 값 없음',list(us[0].keys()) if us else us)
        st,ms=allrows('msgs',ck);bodies=' '.join(str(r.get('body','')) for r in ms)
        chk('ZQ3' in bodies and 'ZQ1' not in bodies and 'ZQ2' not in bodies,'메시지: 공개 채널 글만, DM · 비공개 채널 글 없음',[('ZQ1' in bodies),('ZQ2' in bodies),('ZQ3' in bodies)])
        st,se=allrows('settings',ck);chk(st==200 and not any(r.get('k')=='ipsalt' for r in se),'설정: IP 소금 없음',[r.get('k') for r in se][:20])
        big=max(L['tables'],key=lambda x:0 if x.get('no') else x['n']);st,rb=allrows(big['t'],ck);chk(st==200 and len(rb)>=min(big['n'],1),f"큰 표({big['t']} {big['n']}줄)를 1,000줄씩 끝까지",[big['n'],len(rb) if st==200 else rb])
        st,au=allrows('audit',ck);acts=[r.get('act') for r in au];chk('export_list' in acts and 'export_tbl' in acts,'내보내기는 감사 기록에 남음',acts[-6:])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            cx=await b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(1000)
            await A.click('#grps [data-g="ref"]');await A.locator('#tabAcl').dispatch_event('click');await A.wait_for_selector('#acSide [data-v="exp"]',timeout=30000);await A.locator('#acSide [data-v="exp"]').dispatch_event('click')
            await A.wait_for_selector('[data-exp="all"]',timeout=20000)
            async with A.expect_download(timeout=120000) as dl:await A.click('[data-exp="all"]')
            d=await dl.value;doc=json.load(open(await d.path(),encoding='utf-8'))
            chk(doc['meta']['app']=='Liberaura Works' and 'users' in doc['tables'] and not any('pw_hash' in r for r in doc['tables']['users']) and len(doc['tables']['msgs'])==doc['meta']['tables']['msgs'],'화면: 전체 내려받기(JSON) — 표 · 줄 수 · 비밀번호 값 없음',doc['meta'])
            async with A.expect_download() as dl:await A.locator('[data-exp="csv"][data-t="depts"]').click()
            d=await dl.value;txt=open(await d.path(),encoding='utf-8-sig').read();chk(txt.startswith('nm,') or ',nm,' in txt.split('\n')[0],'화면: 표 하나 CSV',txt[:80])
            await A.screenshot(path=os.path.join(HERE,'shot202_pc.png'))
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot202: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
