# 3.50.0 로그인 하나로 — 서버가 있는 사이트: 첫 관리자 만들기 · 서버 로그인 · 다른 기기에서도 같은 ID/비밀번호 · 새로 고침 자동 진입 · 계정 발급(임시 비밀번호 → 새 비밀번호) ·
#   권한(사용 화면 · 매출) 서버 저장 · 바뀌면 바로 반영 · 비밀번호 초기화 → 다른 기기 로그인 끊김 · 시연 계정(메이커) 문 · 옛 계정 정리 · 오프라인 · 복구 키 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8836;URL=f'http://localhost:{PORT}/'
PW_A='Admin-pass-2026';PW_B='Staff-pass-2026';PW_R='Recov-pass-2026';RKEY='test-recovery-key-0123456789'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m)
        if not c:raise AssertionError(m+" "+str(x)[:600])
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_RECOVERY=RKEY),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    def get(pth):
        with urllib.request.urlopen(f'http://localhost:{PORT}/api/g/'+pth) as r:return json.loads(r.read())
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def dev(w=1440,h=900,init=None):
                cx=await b.new_context(viewport={'width':w,'height':h})
                if init:await cx.add_init_script(init)
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL,wait_until='domcontentloaded')
                await pg.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await step(pg,'initial-focus',None,None,None,
                           "document.getElementById('login').hidden || "+focused('lgSuId')+" || "+focused('lgId'))
                return cx,pg
            vis=lambda pg:pg.evaluate("({hidden:document.getElementById('login').hidden,view:['setup','login','change','forgot','issued'].find(k=>!document.getElementById('lg_'+k).hidden)||'',msg:[...document.querySelectorAll('#login section:not([hidden]) .lgmsg')].map(x=>x.textContent).join(''),me:(document.getElementById('meNm')||{}).innerText||'',gon:!!(window.__g&&window.__g.GS.on),uid:(DB.ui||{}).uid||''})")
            ready="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && typeof meUser==='function' && meUser()?.id==='G'+window.__g.GS.me.id && !!window.__g.GS.cv && !window.__gApiN"
            pane=lambda name: f"document.querySelector('#login:not([hidden]) #lg_{name}:not([hidden])')"
            def focused(field):
                return "('ontouchstart' in window || document.activeElement.id==='"+field+"')"
            async def step(pg,tag,button,api,expected,until):
                t=time.monotonic();status='-';phase='click'
                try:
                    if api:
                        hit=lambda r:r.request.method=='POST' and r.url==URL+'api/g/'+api
                        async with pg.expect_response(hit,timeout=20000) as event:
                            await pg.click(button,timeout=10000)
                            phase='response'
                        res=await event.value
                        status=res.status;phase='finish'
                        if await asyncio.wait_for(res.finished(),20):raise IOError('body')
                        phase='status'
                        if status!=expected:raise ValueError('HTTP')
                    elif button:await pg.click(button,timeout=10000)
                    phase='screen'
                    await pg.wait_for_function(until,timeout=20000)
                    return await vis(pg)
                except Exception as e:
                    ms=round((time.monotonic()-t)*1000)
                    print(f'STEP_FAIL stage={tag}/{phase} http={status} elapsed_ms={ms} reason={type(e).__name__}')
                    raise AssertionError(tag) from None
            async def login(pg,i,pw,keep=False,goal='reject'):
                await pg.fill('#lgId',i);await pg.fill('#lgPw',pw)
                if keep:await pg.check('#lgKeep')
                if (i=='1' and len(pw)<8) or not await pg.evaluate("!!window.__g?.GS?.cfg?.on"):
                    local="document.getElementById('login').hidden && meUser()?.id==='MAKER'"
                    denied=pane('login')+" && !document.querySelector('#lgPw').value && !document.querySelector('#lgGo').disabled && /시연 계정|연결하지 못했습니다/.test(document.querySelector('#lg_login .lgmsg').textContent)"
                    return await step(pg,'local','#lgGo',None,None,f'({local})||({denied})')
                states={'ready':ready,'change':pane('change')+' && '+focused('lgChP1'),
                        'reject':pane('login')+" && !document.querySelector('#lgPw').value && document.querySelector('#lg_login .lgmsg').textContent.includes('일치하지 않습니다')"}
                return await step(pg,'login-'+goal,'#lgGo','login',401 if goal=='reject' else 200,states[goal])
            async def cfm(pg):
                await pg.wait_for_selector('#cfm:not([hidden])',timeout=15000);q=await pg.inner_text('#cfmMsg');await pg.click('#cfmOk');return q
            async def layout(pg,tag):
                r=await pg.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,wrap:[...document.querySelectorAll('#login section:not([hidden]) button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>60).map(x=>x.innerText)})")
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            # ① 새 서버: 첫 관리자 만들기 화면(서버) → 발급 → 시작
            cA,A=await dev();v=await vis(A)
            r=await A.evaluate("({id:!document.getElementById('lgSuIdW').hidden,hub:[...document.querySelectorAll('#lg_setup .lgrow')].every(x=>x.hidden),p:document.getElementById('lgSuP').textContent})")
            chk(v['view']=='setup' and r['id'] and r['hub'] and '서버' in r['p'],'새 서버: 첫 관리자 만들기(ID 칸 · 팀 폴더 줄 없음 · 서버 안내)',[v,r]);await layout(A,'첫 관리자 PC')
            await A.fill('#lgSuNm','오창우');await A.fill('#lgSuDept','영업기획팀');await A.fill('#lgSuP1',PW_A);await A.fill('#lgSuP2',PW_A);await A.uncheck('#lgSuSeed')
            v=await step(A,'setup','#lgSuGo','setup',200,pane('issued'))
            t=await A.inner_text('#lg_issued');chk(v['view']=='issued' and 'SD0001' in t and '복구 코드' not in t and 'G_RECOVERY' in t,'발급 화면: ID SD0001 · 복구는 서버 복구 키 안내',[v,t[:200]])
            await step(A,'start','#lgIsGo',None,None,ready)
            v=await vis(A);c=get('cfg')
            chk(v['hidden'] and '오창우' in v['me'] and v['gon'] and v['uid'].startswith('G') and c['setup'] is False,'시작: 사이트 · Garrula 한 번에 로그인(서버 계정 사본으로)',[v,c])
            r=await A.evaluate("({role:myRole(),rev:canRev(),adm:canPage('adm'),srv:meUser().srv,pin:meUser().pin})");chk(r=={'role':'A','rev':True,'adm':True,'srv':1,'pin':''},'관리자 권한 · 사본에는 비밀번호 없음',r)
            # ② 새로 고침 → 로그인 화면 없이 그대로
            await A.reload(wait_until='domcontentloaded');v=await step(A,'reload',None,None,None,ready);chk(v['hidden'] and '오창우' in v['me'],'새로 고침: 로그인 유지(서버 세션)',v)
            # ③ 다른 기기(새 브라우저): 이 기기에 계정이 없어도 같은 ID · 비밀번호로
            cB,B=await dev();v=await vis(B);chk(v['view']=='login' and await B.evaluate("document.querySelector('#login .lgmore').hidden"),'다른 기기: 로그인 화면(계정 파일 받기 없음)',v)
            v=await login(B,'sd0001','Wrong-pass-0000');chk(not v['hidden'] and '일치하지 않습니다' in v['msg'],'틀린 비밀번호: 서버가 거절',v)
            v=await login(B,'sd0001',PW_A,goal='ready');chk(v['hidden'] and '오창우' in v['me'] and v['gon'],'다른 기기에서도 같은 ID · 비밀번호(대소문자 무관)',v);await layout(B,'로그인 뒤')
            # ④ 관리자가 계정 발급(입력 · 화면 3개 · 매출 안 봄) → 임시 비밀번호
            await A.click('#meBtn');await A.click('#meAcct');await A.wait_for_timeout(400);t=await A.inner_text('#tmAcct');chk(('유지 안 함' in t or '이 기기에서 유지' in t) and '창을 닫으면' not in t,'W500-05 서버 모드 로그인 유지 문구(창을 닫으면 X)',t[:300]);chk('서버 계정입니다' in t and await A.evaluate("document.getElementById('acGF').hidden&&document.getElementById('acRcF').hidden"),'내 계정: 서버 계정 안내 · Garrula 연결/복구 코드 칸 없음',t[:200])
            await A.click('#tmTab [data-v="users"]');await A.wait_for_selector('#usTbl [data-se]',timeout=20000);chk('직군' in await A.inner_text('#usTbl tr:first-child') and '직군 미지정' in await A.inner_text('#usTbl'),'3.140.0 사용자 목록 직군 열 · 미지정 표시');t=await A.inner_text('#tmUsers');chk('서버 한 곳' in t and 'SD0001' in t and '시연 계정(메이커)' in t and '보안 기록' in t and '첫 관리자 등록' in t,'사용자 · 권한: 서버 계정 목록 · 시연 계정 문 · 서버 보안 기록',t[:300])
            r=await A.evaluate("({sup:!!document.querySelector('#usPg [data-pg=sup]'),mkt:(document.querySelector('#usPg [data-pg=mkt]')||{}).parentElement?.innerText||'',n:PAGES_SEL.length})");chk(not r['sup'] and '공급 동향' in r['mkt'],'W500-03 공급 동향은 「시장 분석 · 공급 동향」 한 칸',r)
            await A.fill('#usNm','김입력');await A.fill('#usDept','운송팀');await A.select_option('#usRole','E');await A.fill('#usStn','fuk, kix')
            await A.evaluate("document.querySelectorAll('#usPg [data-pg]').forEach(i=>{i.checked=['todo','chart','msg'].includes(i.dataset.pg);})");await A.click('#usSave');await A.wait_for_selector('#usIss:not([hidden])',timeout=15000)
            iss=await A.inner_text('#usIss');tmp=re.search(r'임시 비밀번호\s*(\S+)',iss).group(1);chk('SD0002' in iss and len(tmp)>=8,'ID 발급: SD0002 · 임시 비밀번호',iss[:200])
            cv=await A.evaluate("[...document.querySelectorAll('#usIss .uscv')].map(e=>[e.textContent,getComputedStyle(e).userSelect,e.nextElementSibling&&e.nextElementSibling.dataset.cpv])");chk(cv[1][0]==tmp and cv[1][2]==tmp and cv[1][1]=='all' and cv[0][2]=='SD0002','3.102.0 임시 비밀번호만 따로 복사(값 단독 선택 · 버튼은 값만)',cv)
            await A.wait_for_function("document.getElementById('usTbl').innerText.includes('김입력')",timeout=15000);t=await A.inner_text('#usTbl');chk('임시 비밀번호' in t and 'FUK,KIX' in t.replace(' ','') and '3 / ' in t,'목록: 담당 공항 · 사용 화면 3개 · 상태 임시 비밀번호',t[-300:])
            # ⑤ 세 번째 기기: 임시 비밀번호 → 새 비밀번호 → 권한 적용
            cC,C=await dev();v=await login(C,'SD0002',tmp,goal='change');chk(v['view']=='change' and not v['hidden'],'임시 비밀번호 로그인 → 비밀번호 정하기',v)
            await C.fill('#lgChP1',PW_B);await C.fill('#lgChP2',PW_B);v=await step(C,'change','#lgChGo','pw',200,ready)
            r=await C.evaluate("({role:myRole(),rev:canRev(),dash:canPage('dash'),chart:canPage('chart'),adm:canPage('adm'),stn:myStn()})")
            chk(v['hidden'] and '김입력' in v['me'] and r=={'role':'E','rev':False,'dash':False,'chart':True,'adm':False,'stn':['FUK','KIX']},'새 비밀번호로 시작 · 서버 권한 적용(입력 · FUK/KIX · 화면 3개 · 매출 안 봄)',[v,r])
            # ⑥ 관리자가 권한 수정(매출 보기 켬 · 전체 화면) → 그 사람 화면에 바로 반영
            await A.click('#usTbl tr:has-text("김입력") [data-se]');await A.check('#usRev');await A.evaluate("document.querySelectorAll('#usPg [data-pg]').forEach(i=>{i.checked=true;})");await A.click('#usSave');await A.wait_for_timeout(1500)
            await C.evaluate("window.__g.sync()");await C.wait_for_timeout(1500);r=await C.evaluate("({rev:canRev(),dash:canPage('dash')})");chk(r=={'rev':True,'dash':True},'권한 수정 → 다음 동기화에 그 사람 화면에 반영(다시 로그인 불필요)',r)
            # ⑥-2 3.130.0 사용자 검색 · 상세 · 개인 권한 바꾸기
            await A.fill('#usQ','김입력');await A.wait_for_timeout(300);nr=await A.evaluate("document.querySelectorAll('#usTbl tr').length-1");chk(nr==1,'사용자 검색: 「김입력」 한 줄',nr)
            await A.click('#usTbl [data-usview]');await A.wait_for_selector('#usvAcl',timeout=15000);dt=await A.inner_text('#mgDc');chk('시스템 권한' in dt and '사용 화면' in dt and '근태' in dt and '기본값' in dt,'이름을 누르면 상세(계정 · 사용 화면 · 시스템 권한 · 근거)',dt[:300])
            await A.click('#usvAcl [data-usvl="com"][data-v="3"]');await A.click('#usvAcl [data-usvs="com"][data-v="all"]');await A.click('#usvAcl [data-usvgo="com"]');await A.wait_for_function("document.getElementById('usvMsg').textContent.includes('저장')",timeout=15000)
            ef=await A.inner_text('#usvAcl tr:has-text("영업")');chk('편집' in ef and '전사' in ef and '개인 지정' in ef,'영업 개인 권한 「편집 · 전사」 저장 → 실제 권한 · 근거 갱신',ef)
            await A.click('#usvAcl [data-usvl="pay"][data-v="2"]');await A.click('#usvAcl [data-usvs="pay"][data-v="all"]');await A.click('#usvAcl [data-usvgo="pay"]');await A.wait_for_function("document.getElementById('usvMsg').textContent.length>0&&(document.getElementById('usvMsg').textContent.includes('요청')||document.getElementById('usvMsg').textContent.includes('저장'))",timeout=15000)
            pm=await A.inner_text('#usvMsg');chk('요청' in pm or '저장' in pm,'급여 권한 → 승인 요청(또는 메이커는 바로 저장)',pm)
            await A.click('#usvAcl [data-usvl="com"][data-v="0"]');await A.click('#usvAcl [data-usvgo="com"]');q=await cfm(A);await A.wait_for_function("document.getElementById('usvMsg').textContent.includes('뺐')",timeout=15000)
            ef=await A.inner_text('#usvAcl tr:has-text("영업")');chk('개인 지정' not in ef,'개인 권한 「없음」 → 빠짐',ef)
            await A.click('[data-usvx]');await A.fill('#usQ','');await A.wait_for_timeout(300)
            # ⑦ 비밀번호 초기화 → 그 사람의 로그인이 끊기고 로그인 화면으로
            await A.click('#usTbl tr:has-text("김입력") [data-sp]');q=await cfm(A);await A.wait_for_selector('#usIss:not([hidden])',timeout=15000);tmp2=re.search(r'임시 비밀번호\s*(\S+)',await A.inner_text('#usIss')).group(1)
            await C.evaluate("window.__g.sync()");await C.wait_for_timeout(1500);v=await vis(C);chk('로그아웃됩니다' in q and not v['hidden'] and v['view']=='login' and '다시 로그인' in v['msg'],'비밀번호 초기화 → 다른 기기 로그인 끊김 · 로그인 화면',[q[:80],v])
            v=await login(C,'SD0002',PW_B);chk(not v['hidden'] and '일치하지 않습니다' in v['msg'],'초기화 전 비밀번호는 못 씀',v)
            # ⑦-2 3.51.0: ID 「1」(메이커) + 서버 비밀번호 → 서버의 메이커 계정(최상위 관리자)으로
            cK,K=await dev();v=await login(K,'1',PW_A,goal='ready');r=await K.evaluate("({gon:window.__g.GS.on,mk:!!(window.__g.GS.me&&window.__g.GS.me.mk),id:meUser().id,adm:canPage('adm'),acl:canPage('acl'),hrm:canPage('hrm'),pay:canPage('pay')})")
            chk(v['hidden'] and '오창우' in v['me'] and r['gon'] and r['mk'] and r['id'].startswith('G') and r['adm'] and r['acl'] and r['hrm'] and r['pay'],'메이커(ID 1) + 서버 비밀번호 → 서버 메이커 계정 · 모든 메뉴',[v,r])
            await K.click('#meBtn');await K.click('#meAcct');await K.wait_for_selector('#acInfo:visible');t=await K.inner_text('#acInfo');chk('메이커(최상위 관리자' in t,'내 계정: 메이커(최상위 관리자) 표시',t[:200]);await cK.close()
            # ⑧ 시연 계정(메이커) 문: 켜져 있으면 들어감(이 기기 시연판) → 관리자가 끄면 모든 기기에서 막힘
            v=await login(C,'1','1');r=await C.evaluate("({id:meUser()&&meUser().id,local:window.__g.GS.local,gon:window.__g.GS.on})");chk(v['hidden'] and r['id']=='MAKER' and not r['gon'],'시연 계정(메이커): 이 기기 시연판으로 들어감(서버 로그인 아님)',[v,r])
            await C.click('#meBtn');await C.click('#meAcct');await C.click('#tmTab [data-v="users"]');await C.wait_for_timeout(600);t=await C.inner_text('#tmUsers');tb=await C.inner_text('#usTbl');chk('시연 계정(메이커)입니다' in t and '오창우' not in tb and '김입력' not in tb and await C.evaluate("document.getElementById('usSave').disabled&&document.getElementById('usSrvBox').hidden"),'메이커는 서버 계정 목록을 볼 수 없음 · 발급 단추 잠김',tb[:200])
            await A.uncheck('#usDemo');await A.wait_for_timeout(800);chk(get('cfg')['demo']==0,'관리자가 시연 계정 문을 닫음(서버 설정)')
            cD,D=await dev();v=await login(D,'1','1');chk(not v['hidden'] and '시연 계정' in v['msg'],'문이 닫히면 메이커 로그인 거절',v)
            # ⑨ 옛 계정(이 기기 전용): 같은 ID는 서버 계정으로 바뀌고, 옛 비밀번호로는 못 들어감 · 다른 옛 계정은 옮기기
            init="""(()=>{const H=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');window.__old=async()=>{const A=DB.adm;A.users.UOLD1={id:'UOLD1',lid:'SD0001',nm:'ac-note',dept:'개발자',role:'A',stn:'',rev:1,pin:await H('tw|UOLD1|Old-local-pass-1'),u:1000};A.users.UOLD2={id:'UOLD2',lid:'SD0007',nm:'박옛날',dept:'영업부',role:'E',stn:'FUK',rev:0,pg:'todo,chart',pin:await H('tw|UOLD2|Old-local-pass-2'),u:1000};;const mk=(id,lid,nm,pg)=>{A.users[id]={id,lid,nm,dept:'영업부',role:'E',stn:'',rev:0,pg,pin:'x',u:1000};};mk('UOLD3','TESTA','가옛날','todo,zzzz,chart');mk('UOLD4','testa','나옛날',null);mk('UOLD5','TESTB','다옛날',null);mk('UOLD6','sd0002','라옛날',null);mk('UOLD7','','마옛날',null)};})()"""
            cF,F=await dev(init=init);await F.evaluate("window.__old()");v=await login(F,'SD0001','Old-local-pass-1');chk(not v['hidden'] and '일치하지 않습니다' in v['msg'],'옛 계정의 옛 비밀번호로는 로그인 안 됨(서버만 확인)',v)
            v=await login(F,'SD0007','Old-local-pass-2');chk(not v['hidden'],'서버에 없는 옛 계정은 로그인 안 됨',v)
            v=await login(F,'SD0001',PW_A,goal='ready');r=await F.evaluate("({old:DB.adm.users.UOLD1.del,n:Object.values(DB.adm.users).filter(x=>!x.del&&(x.lid||'').toUpperCase()==='SD0001').length,me:meUser().id})");chk(v['hidden'] and r['old']==1 and r['n']==1 and r['me'].startswith('G'),'서버 계정으로 로그인 → 같은 ID의 옛 계정은 사용 중지(ID 하나만 남음)',[v,r])
            await F.click('#meBtn');await F.click('#meAcct');await F.click('#tmTab [data-v="users"]');await F.wait_for_selector('#usOldMv',timeout=20000);t=await F.inner_text('#usSrvBox');chk('옛 계정 6개' in t and '박옛날' in t,'이 기기에만 있는 옛 계정 표시',t[:300])
            await F.click('#usOldMv');await cfm(F);await F.wait_for_function("(document.getElementById('usSrvBox').innerText||'').includes('옮긴 계정의 임시 비밀번호')",timeout=20000);t=await F.inner_text('#usSrvBox')
            await F.wait_for_function("document.getElementById('usTbl').innerText.includes('박옛날')",timeout=15000);u7=await F.inner_text('#usTbl tr:has-text("박옛날")');mv=await F.inner_text('#usMvRes');tb=await F.inner_text('#usTbl');ua=await F.inner_text('#usTbl tr:has-text("가옛날")')
            chk('성공 4' in mv and '건너뜀 2' in mv and '실패 0' in mv and 'TESTA' in tb and 'TESTB' in tb and '마옛날' in tb and '나옛날' not in tb and '라옛날' not in tb and '2 / ' in ua,'W500-01 같은 ID가 두 번(TESTA · testa · 서버의 SD0002)이어도 건너뛰고 계속 · 결과 건수 표시 · 없는 화면 이름은 뺌',[mv,ua])
            chk(await F.evaluate("['UOLD2','UOLD3','UOLD4','UOLD5','UOLD6','UOLD7'].every(k=>DB.adm.users[k].del===1)"),'옮긴 · 건너뛴 옛 계정은 이 기기에서 정리')
            chk('SD0007' in t and 'SD0007' in u7 and 'FUK' in u7 and '2 / ' in u7 and await F.evaluate("DB.adm.users.UOLD2.del")==1,'옛 계정 옮기기: 서버에 같은 ID · 권한으로 생성 · 임시 비밀번호 표시 · 이 기기 것은 정리',[t[-200:],u7])
            # ⑩ 오프라인(서버에 닿지 못함): 서버를 쓰던 주소에서는 옛 계정으로 들어가지 못함
            cG,G=await dev(init=init+";try{localStorage.setItem('sdSrv','1')}catch(e){}");await cG.close()
            cG=await b.new_context(viewport={'width':1440,'height':900});await cG.add_init_script(init+";try{localStorage.setItem('sdSrv','1')}catch(e){}");G=await cG.new_page();await G.route(re.compile(r'.*/api/g/.*'),lambda r:r.abort());await G.goto(URL,wait_until='domcontentloaded')
            await G.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=60000);await G.evaluate("window.__old()");await G.wait_for_selector('#lgWaitGo',timeout=30000);chk(not await G.evaluate("!!document.getElementById('lg_login').offsetParent"),'오프라인: 연결하는 중(3.155.1)');await G.click('#lgWaitGo');await G.wait_for_selector('#lg_login:not([hidden])',timeout=8000);v=await vis(G);chk(v['view']=='login' and '연결하지 못했습니다' in v['msg'],'오프라인: 로그인 화면을 열면 연결 안내',v)
            v=await login(G,'SD0007','Old-local-pass-2');chk(not v['hidden'] and '연결하지 못했습니다' in v['msg'],'오프라인에서 옛 계정 로그인 안 됨',v)
            v=await login(G,'1','1');chk(not v['hidden'] and '연결하지 못했습니다' in v['msg'],'오프라인: 연결을 확인하기 전에는 시연 계정도 들어가지 않음(3.156.1 G36-01)',v)
            await G.evaluate("localStorage.setItem('sdDemo','0')");await G.reload(wait_until='domcontentloaded');await G.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=60000)
            v=await vis(G)
            if not v['hidden']:
                await G.wait_for_selector('#lgWaitGo',timeout=30000);await G.click('#lgWaitGo');await G.wait_for_selector('#lg_login:not([hidden])',timeout=8000)
            if v['hidden']:
                await G.click('#meBtn');await G.click('#meOut');await G.wait_for_timeout(800)
            v=await login(G,'1','1');chk(not v['hidden'] and ('시연 계정' in v['msg'] or '연결하지 못했습니다' in v['msg']),'오프라인 · 문을 닫아 둔 기기: 연결을 끊어도 시연 계정으로 못 들어감',v)
            # ⑪ 관리자 비밀번호 분실: 서버 복구 키로 다시 정하기
            cH,Hh=await dev();await step(Hh,'forgot','#lgForgotL',None,None,pane('forgot')+' && '+focused('lgFgId'));r=await Hh.evaluate("({l:document.getElementById('lgFgRcL').textContent,ty:document.getElementById('lgFgRc').type,p:document.getElementById('lgFgP').textContent})");chk(r['l']=='서버 복구 키' and r['ty']=='password' and 'G_RECOVERY' in r['p'],'비밀번호 다시 정하기: 서버 복구 키 칸(가림)',r)
            await Hh.fill('#lgFgId','SD0001');await Hh.fill('#lgFgRc','wrong-key-0000000000');await Hh.fill('#lgFgP1',PW_R);await Hh.fill('#lgFgP2',PW_R)
            v=await step(Hh,'recover-401','#lgFgGo','recover',401,
                         pane('forgot')+" && !document.querySelector('#lgFgRc').value && document.querySelector('#lg_forgot .lgmsg').textContent.includes('일치하지 않습니다')")
            chk(v['view']=='forgot' and '일치하지 않습니다' in v['msg'],'틀린 복구 키 거절',v)
            await Hh.fill('#lgFgRc',RKEY);await Hh.fill('#lgFgP1',PW_R);await Hh.fill('#lgFgP2',PW_R)
            v=await step(Hh,'recover-200','#lgFgGo','recover',200,
                         pane('login')+' && '+focused('lgId')+" && !document.querySelector('#lgFgRc').value && document.querySelector('#lg_login .lgmsg').textContent.includes('다시 정했습니다')")
            chk(v['view']=='login' and '다시 정했습니다' in v['msg'],'복구 키로 새 비밀번호',v)
            v=await login(Hh,'SD0001',PW_R,keep=True,goal='ready');chk(v['hidden'] and '오창우' in v['me'],'새 비밀번호로 로그인',v)
            await A.evaluate("window.__g.sync()");v=await step(A,'sync-after-recover',None,None,None,pane('login'));chk(not v['hidden'] and v['view']=='login','복구하면 그 계정의 다른 기기 로그인은 끊김',v)
            # ⑫ Garrula에서 로그아웃 = 사이트도 로그아웃 · 다시 로그인 화면
            await Hh.evaluate("go('msg')");await step(Hh,'before-menu',None,None,None,ready)
            for _ in range(3):   # 메뉴가 열릴 때까지(앞선 갱신이 끝나기 전 누르면 다시 닫히는 경우)
                await Hh.click('#meBtn')
                try:
                    await Hh.wait_for_selector('#meOut',state='visible',timeout=3000);break
                except Exception:pass
            v=await step(Hh,'logout','#meOut','logout',200,pane('login')+' && !window.__g.GS.on');chk(not v['hidden'] and v['view']=='login' and not v['gon'],'로그아웃: 사이트 · Garrula 함께',v)
            await Hh.reload(wait_until='domcontentloaded');await Hh.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=60000);v=await vis(Hh);chk(not v['hidden'] and v['view']=='login','로그아웃 뒤 새로 고침: 로그인 화면',v)
            # ⑬ 휴대폰
            cM,M=await dev(390,844);v=await vis(M);await layout(M,'로그인 휴대폰');await M.screenshot(path=os.path.join(HERE,'shot166_m.png'));v=await login(M,'SD0001',PW_R,goal='ready');chk(v['hidden'],'휴대폰 로그인',v)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate();srv.wait(timeout=5)
    print(f'\n== shot166: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
