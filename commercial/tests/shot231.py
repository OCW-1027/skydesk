# 3.138.0 승무원 홈 · 메뉴(사장님 12/21 — 승무원 홈에 운항 · 영업 현황이 나오고 스케줄이 안 보임)
# 객실승무원(직군 cc)을 입사 등록 → 부서별 메뉴에서 그 부서에 「승무원 스케줄」을 빼도 운항 → 승무원 스케줄(내 스케줄)이 보임 ·
# 홈: 운항 · 영업 현황 칸(오늘 운항 · 정시율 · 지연 · 예약률 · 기상) · 다음 3시간 출발 · 시장 · 기상 · 담당 공항 · 아침 브리핑 없음, 「다음 근무」 · 「내 근무 일정」 있음 ·
# 운항 · 운송 처리할 일(지연 코드 미입력 등) 없음. 메이커 홈은 그대로
import asyncio,json,os,re,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8931;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ack=c.split(';')[0];call('POST','admin/seed',{},ack)
        dept='객실승무1팀'
        st,jn,_=call('POST','hr/join',{'nm':'김다솔','dept':dept,'join_d':'2026-01-05','job':'cc','rank':'CC','etype':'reg'},ack);chk(st==200 and jn.get('ok'),f'객실승무원 입사 등록({dept})',jn)
        st,ms,_=call('GET','acl/mods',None,ack);keys=ms.get('keys',[])
        L=[k for k in keys if k not in ('crw',)];st,r,_=call('POST','acl/mods',{'all':None,'hq':{},'dept':{dept:['wk','sched','bd','og']}},ack);chk(st==200 and r.get('ok'),'부서별 메뉴: 그 부서는 그룹웨어 · 스케줄 원본만(승무원 스케줄 뺌)',r)
        st,lg,c=call('POST','login',{'lid':jn['lid'],'pw':jn['tmp']});cck=c.split(';')[0];st,r,_=call('POST','pw',{'old':jn['tmp'],'pw':'Dasol-2026-cc'},cck);chk(st==200,'첫 로그인 비밀번호 변경',r)
        st,lg,c=call('POST','login',{'lid':jn['lid'],'pw':'Dasol-2026-cc'});cck=c.split(';')[0]
        st,nu,_=call('POST','admin/users',{'auto':1,'nm':'한예린','dept':dept,'role':'E','pg':'','job':'cc','rank':'PUR','base':'ICN'},ack);chk(st==200 and nu.get('ok'),'사용자 등록에서 직군 객실 · 사무장 · ICN',nu)
        st,l2,c2=call('POST','login',{'lid':nu['lid'],'pw':nu['tmp']});c2=c2.split(';')[0];call('POST','pw',{'old':nu['tmp'],'pw':'Yerin-2026-pur'},c2);st,l2,c2=call('POST','login',{'lid':nu['lid'],'pw':'Yerin-2026-pur'});c2=c2.split(';')[0]
        st,am,_=call('GET','acl/me',None,c2);chk(am.get('job')=='cc','사용자 등록으로 만든 계정도 승무원(acl/me job cc)',am.get('job'))
        st,pp,_=call('GET','crew/people',None,ack);chk(any(x.get('nm')=='한예린' for x in (pp.get('rows') or pp.get('people') or [])) if isinstance(pp,dict) else False,'승무원 명부에 바로 올라감',str(pp)[:200])
        st,g0,_=call('POST','admin/users',{'auto':1,'nm':'박서연','dept':dept,'ttl':'승무원','role':'E','pg':''},ack);chk(g0.get('ok'),'직군 없이 등록(옛 방식)',g0)
        st,ul,_=call('GET','admin/users',None,ack);x=[u for u in ul['users'] if u['nm']=='박서연'][0];chk(x.get('job') is None,'사용자 목록: 직군 없음(null) → 화면 「직군 미지정」',x.get('job'))
        st,r,_=call('POST','admin/users/'+x['id'],{'nm':'박서연','dept':dept,'role':'E','job':'cc','rank':'CC','base':'ICN'},ack);chk(r.get('ok'),'수정에서 직군 객실 · CC',r)
        st,ul,_=call('GET','admin/users',None,ack);x=[u for u in ul['users'] if u['nm']=='박서연'][0];chk(x.get('job')=='cc' and x.get('rank')=='CC' and x.get('jbase')=='ICN','사용자 목록에 직군 · 등급 · 베이스',x)
        st,pp,_=call('GET','crew/people',None,ack);chk(any(y.get('nm')=='박서연' for y in pp.get('rows',[])),'수정한 계정도 승무원 명부에 올라감')
        st,r,_=call('POST','admin/users/'+x['id'],{'nm':'박서연','dept':dept,'role':'E','job':'zz'},ack);chk(not r.get('ok'),'없는 직군은 거부',r)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':cck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await A.wait_for_timeout(1500)
                job=await A.evaluate("window.__job");chk(job=='cc',f'{dv}: 직군 cc',job)
                chk(await A.evaluate("canPage('crw')"),f'{dv}: 승무원 스케줄 화면을 사용할 수 있음(부서별 메뉴에서 빠져도)')
                await A.evaluate("go('todo')");await A.wait_for_timeout(3000)
                kp=await A.inner_text('#hmKpi');sd=await A.inner_text('#hmSide');gr=await A.inner_text('#tdGrid')
                chk(not re.search(r'오늘 운항|출발 정시율|지연 · 결항|14일 예약률|기상 위험',kp),f'{dv}: 홈 현황 칸에 운항 · 영업 지표 없음',kp[:200])
                chk('다음 근무' in kp,f'{dv}: 홈 「다음 근무」',kp[:200])
                chk('내 근무 일정' in sd and not re.search(r'다음 3시간 출발|시장 · 수요|공항 기상',sd),f'{dv}: 오른쪽 「내 근무 일정」만(운항 · 시장 · 기상 없음)',sd[:200])
                chk(not re.search(r'지연 코드 미입력|노네임|예약률|기상 위험',gr),f'{dv}: 처리할 일에 운항 · 영업 항목 없음',gr[:300])
                chk(await A.evaluate("document.getElementById('hmRole').hidden && document.getElementById('tdStn').closest('label').hidden && document.getElementById('hmBrief').hidden"),f'{dv}: 담당 공항 · 보기 칩 · 아침 브리핑 숨김')
                await A.click('#hmKpi [data-hk="crw"]');await A.wait_for_timeout(2500)
                chk(await A.evaluate("!document.getElementById('pCrw').hidden"),f'{dv}: 「다음 근무」 → 승무원 스케줄(내 스케줄)')
                chk('내 스케줄' in await A.inner_text('#cwTtl'),f'{dv}: 내 스케줄 화면',await A.inner_text('#cwTtl'))
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv}: 가로 넘침 없음',sw)
                await A.evaluate("go('todo')");await A.wait_for_timeout(2500);qf=await A.inner_text('.hxforms')
                chk('안전 보고서' in qf and '근무 교환 요청' in qf and '계약 등록' not in qf,f'{dv}: 바로 작성 — 승무원 양식 · 근무 교환(계약 등록 없음)',qf[:200])
                await A.click('.hxforms [data-hx="crsw"]');await A.wait_for_timeout(2000);chk('근무 교환' in await A.inner_text('#cwTtl'),f'{dv}: 근무 교환 요청 → 근무 교환 화면')
                if dv=='PC':
                    await A.evaluate("go('todo')");await A.wait_for_timeout(1500);await A.screenshot(path='/tmp/shot231_crew.png')
                await cx.close()
            cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ack.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await A.evaluate("go('todo')");await A.wait_for_timeout(2500)
            kp=await A.inner_text('#hmKpi');chk('오늘 운항' in kp and '14일 예약률' in kp,'메이커 홈은 그대로(운항 · 영업 지표)',kp[:200])
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot231:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
