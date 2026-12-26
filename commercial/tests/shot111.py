# 3.42.1: GPT 36차 — S36-01 다른 부서 같은 이름 파트 분리 · S36-02 관리자 목록에 비공개 휴대폰 없음 · S36-03 @ 가장 긴 이름만 · S36-04 상태 변경 + DM 1건 = 안 읽음 1 · S36-05 DM에서는 조직 · @채널 언급 저장 안 함
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8794;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0]
        def user(lid,nm,dept,**kw):
            st,j,_=call('POST','admin/users',dict({'lid':lid,'nm':nm,'dept':dept},**kw),cka);tmp=j['tmp']
            st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Pw-'+lid+'-2026'},ck)
            return ck,call('GET','me',None,ck)[1]['me']['id']
        ckx,xid=user('u01','강운항','운항지원부',part='운영파트');cky,yid=user('u02','배공항','공항서비스부',part='운영파트')
        ckp,pid=user('u03','윤지원','운항지원');ckq,qid=user('u04','서지원팀','운항지원팀');ckr,rid=user('u05','김지','인사팀');cks,sid_=user('u06','김지점','인사팀');ckt,tid=user('u07','공백','운항 지원실')
        # S36-01
        kx='p:운항지원부›운영파트';ky='p:공항서비스부›운영파트'
        cx=[c['id'] for c in call('GET','sync?ev=0',None,ckx)[1]['chans']];cy=[c['id'] for c in call('GET','sync?ev=0',None,cky)[1]['chans']]
        chk(kx in cx and ky not in cx and ky in cy and kx not in cy,'S36-01 같은 이름 파트 — 부서별로 다른 채널',[cx,cy])
        st,j,_=call('GET','chans/'+urllib.parse.quote(kx)+'/msgs',None,cky);chk(st==404,'S36-01 다른 부서 같은 이름 파트 채널 못 읽음',st)
        st,j,_=call('POST','msgs',{'ch':kx,'x':'운영파트 내부 공지'},cky);chk(st==404,'S36-01 다른 부서 같은 이름 파트 채널에 못 씀',st)
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 야간 점검 확인 바랍니다','ment':[kx]},cka);chk(j['msg']['ment']==kx,'S36-01 @파트 토큰 = 부서 › 파트',j.get('msg'))
        mx=[m['x'] for m in call('GET','mentions',None,ckx)[1]['msgs']];my=[m['x'] for m in call('GET','mentions',None,cky)[1]['msgs']]
        chk(any('야간 점검' in x for x in mx) and not any('야간 점검' in x for x in my),'S36-01 선택한 부서의 파트에만 언급',[mx,my])
        # S36-02
        call('POST','me/profile',{'mob':'090-1111-2222','mob_open':False},ckx)
        us=call('GET','admin/users',None,cka)[1]['users'];ux=[u for u in us if u['id']==xid][0];chk(ux['mob']=='' and ux['lid']=='u01' and ux['mob_open']==0,'S36-02 관리자 사용자 목록: 비공개 휴대폰 없음 · ID는 보임',ux)
        ua=[u for u in call('GET','sync?ev=0',None,cka)[1]['users'] if u['id']==xid][0];chk(ua['mob']=='','S36-02 관리자 동기화 사람 목록에도 없음',ua.get('mob'))
        chk(call('GET','me',None,ckx)[1]['me']['mob']=='090-1111-2222','S36-02 본인은 보임')
        call('POST','me/profile',{'mob':'090-1111-2222','mob_open':True},ckx);ux=[u for u in call('GET','admin/users',None,cka)[1]['users'] if u['id']==xid][0];chk(ux['mob']=='090-1111-2222','S36-02 공개하면 관리자 목록에도 보임',ux.get('mob'))
        # S36-03
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운항지원팀 보고 확인','ment':['d:운항지원','d:운항지원팀']},cka);chk(j['msg']['ment']=='d:운항지원팀','S36-03 「@운항지원팀」 → 운항지원팀만(운항지원 아님)',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운항지원 공지입니다','ment':['d:운항지원','d:운항지원팀']},cka);chk(j['msg']['ment']=='d:운항지원','S36-03 「@운항지원 」 → 운항지원만',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운항지원팀에게 전달 바랍니다','ment':['d:운항지원팀']},cka);chk(j['msg']['ment']=='d:운항지원팀','S36-03 조사 붙여도(「@운항지원팀에게」)',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':'all','x':'@김지점 확인 부탁드립니다','ment':[rid,sid_]},cka);chk(j['msg']['ment']==sid_,'S36-03 사람도 「@김지점」 → 김지점만(김지 아님)',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운항 지원실 일정 공유','ment':['d:운항 지원실']},cka);chk(j['msg']['ment']=='d:운항 지원실','S36-03 띄어쓰기 있는 조직 이름',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':'all','x':'메일 a@운항지원팀 은 아님','ment':['d:운항지원팀']},cka);chk(j['msg']['ment']=='','S36-03 글자 사이 @(메일 등)는 언급 아님',j['msg']['ment'])
        # S36-05
        st,j,_=call('POST','dm',{'uids':[xid]},cka);dm=j['id']
        st,j,_=call('POST','msgs',{'ch':dm,'x':'@운항지원팀 안내 참고 @채널','ment':['d:운항지원팀']},cka);chk(j['msg']['ment']=='','S36-05 DM: 조직 · @채널 언급 저장 안 함',j['msg']['ment'])
        st,j,_=call('POST','msgs',{'ch':dm,'x':'@강운항 확인해 주세요','ment':[xid]},cka);chk(j['msg']['ment']==xid,'S36-05 DM: 사람 언급은 그대로',j['msg']['ment'])
        # ── 화면
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(ck,w=1440,h=900):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__g.GS.chans.length",timeout=180000);await pg.evaluate("go('msg')");await pg.wait_for_timeout(500);return pg
            A=await page(cka);await A.click('.mgci[data-c="all"]');await A.wait_for_timeout(300)
            await A.fill('#mgIn','@운영');await A.wait_for_timeout(250)
            r=await A.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button')].map(x=>x.textContent)");chk(sum(1 for x in r if '운영파트' in x)==2 and any('공항서비스부' in x for x in r) and any('운항지원부' in x for x in r),'화면 @운영 → 운영파트 2개(부서 이름 함께)',r)
            i=[k for k,x in enumerate(r) if '공항서비스부' in x][0]
            await A.evaluate(f"document.querySelectorAll('.mgatl:not([hidden]) button')[{i}].dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
            await A.type('#mgIn','게이트 장비 교체');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            ms=call('GET','chans/all/msgs',None,cka)[1]['msgs'];m=[x for x in ms if '게이트 장비' in x['x']][0];chk(m['ment']==ky,'화면: 선택한 쪽(공항서비스부 운영파트)만 언급',m['ment'])
            await A.fill('#mgIn','@운영파트 선택하지 않고 직접');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            ms=call('GET','chans/all/msgs',None,cka)[1]['msgs'];m=[x for x in ms if '선택하지 않고' in x['x']][0];chk(m['ment']=='','화면: 같은 이름 조직을 선택하지 않으면(내 조직도 아니면) 아무에게도 안 감',m['ment'])
            await A.fill('#mgIn','@운항지원팀 확인');await A.wait_for_timeout(200);await A.keyboard.press('Escape');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            ms=call('GET','chans/all/msgs',None,cka)[1]['msgs'];m=[x for x in ms if x['x']=='@운항지원팀 확인'][0];chk(m['ment']=='d:운항지원팀','화면: 「@운항지원팀」 → 운항지원팀만',m['ment'])
            # S36-04: 상태 변경 + DM 1건이 한 응답에 → 안 읽음 1
            X=await page(ckx);await X.click('.mgci[data-c="all"]');await X.wait_for_timeout(4000)
            st,j,_=call('POST','dm',{'uids':[xid]},cky);dm2=j['id'];await X.wait_for_timeout(4000)
            u0=await X.evaluate(f"__g.GS.un['{dm2}']||0")
            call('POST','me/status',{'st':'meet','txt':'회의'},cky);call('POST','msgs',{'ch':dm2,'x':'회의 끝나고 연락드릴게요'},cky)
            await X.wait_for_timeout(4500);u1=await X.evaluate(f"__g.GS.un['{dm2}']||0");await X.wait_for_timeout(4000);u2=await X.evaluate(f"__g.GS.un['{dm2}']||0")
            bd=await X.evaluate("document.getElementById('msgN').textContent")
            chk(u0==0 and u1==1 and u2==1,'S36-04 상태 변경 + DM 1건 → 안 읽음 1(다음 동기화도 1)',[u0,u1,u2,bd])
            call('POST','msgs',{'ch':dm2,'x':'한 건 더'},cky);await X.wait_for_timeout(4500);u3=await X.evaluate(f"__g.GS.un['{dm2}']||0");chk(u3==2,'S36-04 증분만 오는 경우 +1',u3)
            chk(not E,'페이지 오류 없음',E[:3]);await b.close()
    finally: srv.terminate()
    print('결과:', '통과' if not bad else '실패 %d건'%len(bad), bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
