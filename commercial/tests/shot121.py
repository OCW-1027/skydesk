# 3.44.3: Garrula 관리자 복구 — 서버 /api/g/recover(G_RECOVERY) · 설정 → 내 계정 → Garrula 관리자 복구(메이커 · 관리자만)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.error
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8791;URL=f'http://localhost:{PORT}/';KEY='test-recovery-key-0123456789'
H0={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def api(m,p,body=None,ip='9.9.9.1',ck=None):
    h=dict(H0,**{'X-Forwarded-For':ip})
    if ck:h['Cookie']=ck
    rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/{p}',method=m,data=json.dumps(body).encode() if body is not None else None,headers=h if m!='GET' else {'Cookie':ck or '','X-Forwarded-For':ip})
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read() or b'{}'),r.headers.get('Set-Cookie','')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),''
def ck(sc):return sc.split(';')[0] if sc else ''
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    # 1) 열쇠 없는 서버
    s0=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,_=api('GET','cfg');chk(j.get('rec')==0,'열쇠 없는 서버: cfg rec 0',j)
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'NewPass-2026'});chk(st==503 and not j.get('ok'),'열쇠 없는 서버: 복구 거절(503)',[st,j])
    finally:s0.terminate();time.sleep(0.5)
    s=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_RECOVERY=KEY),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,_=api('GET','cfg');chk(j.get('rec')==1,'열쇠 있는 서버: cfg rec 1',j)
        st,j,sc=api('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});A=ck(sc)
        st,j,_=api('POST','recover',{'key':'wrong-key-wrong-key','lid':'admin','pw':'NewPass-2026'},ip='9.9.9.2');chk(st==401,'틀린 열쇠 → 401',[st,j])
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'password'});chk(st==400 and '흔한' in j.get('err',''),'흔한 비밀번호 거절',[st,j])
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'admin'});chk(st==400,'짧은 · ID와 같은 비밀번호 거절',[st,j])
        # 기존 관리자 비밀번호 재설정 → 옛 세션 끊김 · 옛 비밀번호 실패 · 새 비밀번호 성공
        st,j,_=api('POST','recover',{'key':KEY,'lid':'ADMIN','pw':'NewPass-2026'});chk(st==200 and j.get('ok') and j.get('made')==0 and j.get('lid')=='admin','기존 ID 복구(대소문자 무시) · 새로 만들지 않음',[st,j])
        st,j,_=api('GET','me',ck=A);chk(st==401,'복구한 ID의 기존 세션은 끊김',[st])
        st,j,_=api('POST','login',{'lid':'admin','pw':'Garrula-2026'},ip='9.9.9.3');chk(st==401,'옛 비밀번호로는 로그인 안 됨',[st])
        st,j,sc=api('POST','login',{'lid':'admin','pw':'NewPass-2026'},ip='9.9.9.3');A=ck(sc);chk(st==200 and j['me']['role']=='A' and not j['me']['must_change'],'새 비밀번호로 로그인 · 관리자 · 변경 강요 없음',[st,j.get('me')])
        # 직원(E) · 지워진 관리자 → 관리자로 되살림, 없는 ID → 새 관리자
        st,j,_=api('POST','admin/users',{'lid':'emp1','nm':'직원1','role':'E'},ck=A)
        st,j,_=api('POST','recover',{'key':KEY,'lid':'emp1','pw':'Emp1-Pass-2026'});st,j,sc=api('POST','login',{'lid':'emp1','pw':'Emp1-Pass-2026'},ip='9.9.9.4')
        chk(st==200 and j['me']['role']=='A','직원 ID를 복구하면 관리자 권한으로',[st,j.get('me')])
        st,j,_=api('POST','recover',{'key':KEY,'lid':'SD0001','pw':'Sd0001-Pass-2026','nm':'오창우'});chk(j.get('ok') and j.get('made')==1,'없는 ID → 관리자로 새로 만듦',j)
        st,u,_=api('GET','admin/users',ck=A);sd=[x for x in u.get('users',[]) if x.get('lid')=='SD0001']
        st,j,_=api('POST','admin/users/'+sd[0]['id']+'/del',{},ck=A);chk(j.get('ok'),'SD0001 삭제(시험 준비)',j)
        st,j,_=api('POST','recover',{'key':KEY,'lid':'SD0001','pw':'Sd0001-Pass-2027'});st,j,sc=api('POST','login',{'lid':'SD0001','pw':'Sd0001-Pass-2027'},ip='9.9.9.5')
        chk(st==200 and j['me']['role']=='A','지워진 관리자 ID → 되살림 · 로그인',[st,j.get('me')])
        # 화면: 메이커 · 관리자만 보임, 복구 → Garrula 로그인 · 내 계정에 연결 ID
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(uid):
                cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.cfg&&window.__g.GS.cfg.on",timeout=180000)
                await pg.evaluate(f"""(()=>{{const A=DB.adm;A.on=1;if(!A.users.MAKER)A.users.MAKER={{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'',u:1,auto:1}};if(!A.users['U2'])A.users['U2']={{id:'U2',lid:'u2',nm:'직원',dept:'',role:'U',stn:'',rev:1,pin:'',u:Date.now()}};DB.ui.uid='{uid}';AUTH.ok=true;}})()""")
                await pg.evaluate("go('cfg')");await pg.wait_for_timeout(500);return pg
            U=await page('U2')
            v=await U.evaluate("(()=>{document.querySelector('#tmTab button[data-v=acct]').click();return document.getElementById('acGRF').hidden})()")
            chk(v,'일반 계정: 관리자 복구 칸 숨김',v)
            M=await page('MAKER')
            v=await M.evaluate("(()=>{document.querySelector('#tmTab button[data-v=acct]').click();const f=document.getElementById('acGRF');return {h:f.hidden,id:document.getElementById('acGRid').value,m:document.getElementById('acGRMsg').textContent}})()")
            chk(not v['h'] and v['id']=='','메이커: 관리자 복구 칸 보임(ID 칸은 비움 — 메이커 ID 1을 넣지 않음)',v)
            await M.evaluate(f"""(()=>{{const s=(i,x)=>document.getElementById(i).value=x;s('acGRk','bad-key-bad-key-bad');s('acGRid','SD0001');s('acGRp1','Maker-Sd-2026');s('acGRp2','Maker-Sd-2026');document.getElementById('acGRb').click();}})()""")
            await M.wait_for_timeout(800)
            v=await M.evaluate("({m:document.getElementById('acGRMsg').textContent,on:window.__g.GS.on})")
            chk('맞지 않습니다' in v['m'] and not v['on'],'틀린 열쇠: 안내 · 로그인 안 됨',v)
            await M.evaluate(f"""(()=>{{const s=(i,x)=>document.getElementById(i).value=x;s('acGRk','{KEY}');s('acGRp1','Maker-Sd-2026');s('acGRp2','Maker-Sd-2026x');document.getElementById('acGRb').click();}})()""")
            v=await M.evaluate("document.getElementById('acGRMsg').textContent");chk('확인이 맞지' in v,'새 비밀번호 확인 불일치 안내',v)
            await M.evaluate(f"""(()=>{{const s=(i,x)=>document.getElementById(i).value=x;s('acGRk','{KEY}');s('acGRp2','Maker-Sd-2026');document.getElementById('acGRb').click();}})()""")
            await M.wait_for_function("window.__g.GS.on&&/복구했습니다/.test(document.getElementById('acGRMsg').textContent)",timeout=20000)
            v=await M.evaluate("({m:document.getElementById('acGRMsg').textContent,on:window.__g.GS.on,me:window.__g.GS.me&&window.__g.GS.me.lid,role:window.__g.GS.me&&window.__g.GS.me.role,glid:meUser().glid,k:document.getElementById('acGRk').value,p:document.getElementById('acGRp1').value,local:window.__g.GS.local})")
            chk(v['on'] and v['me']=='SD0001' and v['role']=='A' and not v['local'],'복구 → 그 ID로 Garrula 서버 로그인(관리자)',v)
            chk(v['glid']=='SD0001','메이커 계정에 Garrula ID 연결해 둠',v)
            chk(v['k']=='' and v['p']=='' and '복구했습니다' in v['m'],'열쇠 · 비밀번호 칸 비움 · 완료 안내',v)
            await b.close()
        # 잠금: 같은 접속지 3회 → 잠금, 다른 접속지는 그대로 · 전체 20회 → 모두 잠금
        r=[api('POST','recover',{'key':'nope-nope-nope-nope','lid':'admin','pw':'Xyz-12345678'},ip='7.7.7.7')[0] for _ in range(4)]
        chk(r[:3]==[401,401,401] and r[3]==429,'같은 접속지 3회 틀리면 잠금(429)',r)
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'NewPass-2027'},ip='7.7.7.7');chk(st==429,'잠긴 접속지는 맞는 열쇠도 거절',[st])
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'NewPass-2027'},ip='7.7.7.8');chk(st==200,'다른 접속지는 그대로 복구 가능',[st,j])
        for i in range(25):api('POST','recover',{'key':'nope-nope-nope-nope','lid':'admin','pw':'Xyz-12345678'},ip=f'6.6.{i}.1')
        st,j,_=api('POST','recover',{'key':KEY,'lid':'admin','pw':'NewPass-2028'},ip='5.5.5.5');chk(st==429,'전체 20회 틀리면 모두 1시간 잠금',[st,j])
        st,j,_=api('GET','admin/audit',ck=ck(api('POST','login',{'lid':'admin','pw':'NewPass-2027'},ip='9.9.9.9')[2]))
        acts=[x['act'] for x in j.get('rows',[])];chk('recover' in acts and 'recover_fail' in acts,'감사 기록에 복구 · 복구 실패',acts[:8])
    finally:
        s.terminate()
    chk(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f"\n== shot121: {'PASS' if not bad else 'FAIL'} {bad}")
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
