# 3.42.2: GPT 37차 — S37-01 같은 이름 조직을 선택한 뒤 지우고 다시 선택하면 마지막 것만 · S37-02 등록 안 된 「@운항지원팀장」은 아무도 안 부름(조사는 됨) · S37-03 서버판 「나를 부름」 강조는 저장된 ment로
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8793;URL=f'http://localhost:{PORT}/'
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
        user('u03','윤지원','운항지원');user('u04','서지원팀','운항지원팀');ckk,kid=user('u05','김지점','인사팀');user('u06','김지','인사팀')
        kx='p:운항지원부›운영파트';ky='p:공항서비스부›운영파트'
        # S37-02 서버
        for x,want,exp,msg in [('@운항지원팀장 직책 검수',['d:운항지원팀','d:운항지원'],'','등록 안 된 「@운항지원팀장」 → 아무도 안 부름'),('@운항지원팀에게 전달',['d:운항지원팀'],'d:운항지원팀','조사 「에게」는 됨'),('@운항지원팀이사 확인',['d:운항지원팀'],'','「이사」처럼 조사 뒤에 글자가 이어지면 안 됨'),('(@운항지원팀) 참고',['d:운항지원팀'],'d:운항지원팀','괄호 · 문장부호 뒤는 됨'),('@김지점님께서 확인',[kid],kid,'사람 + 「님께서」')]:
            st,j,_=call('POST','msgs',{'ch':'all','x':x,'ment':want},cka);chk(j['msg']['ment']==exp,'S37-02 '+msg,j['msg']['ment'])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(ck,w=1440,h=900):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__g.GS.chans.length",timeout=180000);await pg.evaluate("go('msg')");await pg.wait_for_timeout(500);return pg
            A=await page(cka);await A.click('.mgci[data-c="all"]');await A.wait_for_timeout(300)
            async def pick(dept):
                await A.wait_for_timeout(250);r=await A.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button')].map(x=>x.textContent)");i=[k for k,x in enumerate(r) if dept in x][0]
                await A.evaluate(f"document.querySelectorAll('.mgatl:not([hidden]) button')[{i}].dispatchEvent(new PointerEvent('pointerdown',{{bubbles:true}}))")
            def last(sub):
                ms=call('GET','chans/all/msgs',None,cka)[1]['msgs'];return [x for x in ms if sub in x['x']][-1]
            # S37-01: 선택한 뒤 지우고 다른 쪽을 고름 → 마지막 것만
            await A.fill('#mgIn','@운영');await pick('공항서비스부');await A.fill('#mgIn','');await A.type('#mgIn','@운영');await pick('운항지원부');await A.type('#mgIn','교대 점검표 확인');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('교대 점검표');chk(m['ment']==kx,'S37-01 지우고 다시 선택하면 마지막 것(운항지원부 운영파트)만',m['ment'])
            # 한 글에 두 번 · 각각 다르게 고름 → 둘 다
            await A.fill('#mgIn','@운영');await pick('공항서비스부');await A.type('#mgIn','와 ');await A.type('#mgIn','@운영');await pick('운항지원부');await A.type('#mgIn','합동 회의');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('합동 회의');chk(set(m['ment'].split(','))=={kx,ky},'S37-01 한 글에 두 번 각각 선택하면 둘 다',m['ment'])
            # 다른 글로 넘어가면 앞 글의 선택한 것은 남지 않음
            await A.fill('#mgIn','@운영파트 직접 입력');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('직접 입력');chk(m['ment']=='','보낸 뒤에는 선택한 것이 비워짐(직접 쓴 같은 이름은 안 감)',m['ment'])
            # 사람도 같은 이름 둘 → 선택한 쪽만
            st,j,_=call('POST','admin/users',{'lid':'u07','nm':'김지점','dept':'운항지원부'},cka);await A.wait_for_timeout(500)
            await A.evaluate("__g.GS.cv='';__g.sync()");await A.wait_for_timeout(1200)
            await A.fill('#mgIn','@김지점');await pick('인사팀');await A.type('#mgIn','인사 서류 확인');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('인사 서류');chk(m['ment']==kid,'S37-01 같은 이름 사람 — 선택한 사람만',m['ment'])
            # 수정한 글: 원래 선택한 언급 유지
            mid=last('교대 점검표')['id']
            await A.hover(f'#mgFeed .mgp[data-id="{mid}"]');await A.click(f'#mgFeed .mgp[data-id="{mid}"] .mgacts [data-act="edit"]');await A.fill('#mgEd','@운영파트 교대 점검표 다시 확인');await A.press('#mgEd','Enter');await A.wait_for_timeout(1500)
            m=last('점검표 다시');chk(m['ment']==kx and m['ed']==1,'수정한 글은 원래 선택한 쪽 유지',m)
            # S37-02 화면
            await A.fill('#mgIn','@운항지원팀장 직책 검수 화면');await A.wait_for_timeout(200);await A.keyboard.press('Escape');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('직책 검수 화면');chk(m['ment']=='','S37-02 화면: 「@운항지원팀장」 → 아무도 안 부름',m['ment'])
            r=await A.evaluate(f"document.querySelectorAll('#mgFeed .mgp[data-id=\"{m['id']}\"] .mgat').length");chk(r==0,'S37-02 화면: 강조도 하지 않음',r)
            # S37-03: 선택하지 않은 같은 이름 파트 직원 화면에는 「나를 부름」 강조 없음
            X=await page(ckx);Y=await page(cky)
            for P in (X,Y):
                await P.click('.mgci[data-c="all"]');await P.wait_for_timeout(1200)
            ky_only=[x for x in call('GET','chans/all/msgs',None,cka)[1]['msgs'] if x['ment']==ky]
            st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 공항 쪽만','ment':[ky]},cka);mid2=j['msg']['id']
            for P in (X,Y):
                await P.bring_to_front();await P.evaluate('__g.sync()');await P.wait_for_timeout(1500)
            rx=await X.evaluate(f"(()=>{{const p=document.querySelector('#mgFeed .mgp[data-id=\"{mid2}\"]');return p?{{me:p.querySelectorAll('.mgat.me').length,at:p.querySelectorAll('.mgat').length,ment:p.classList.contains('ment')}}:null}})()")
            ry=await Y.evaluate(f"(()=>{{const p=document.querySelector('#mgFeed .mgp[data-id=\"{mid2}\"]');return p?{{me:p.querySelectorAll('.mgat.me').length,ment:p.classList.contains('ment')}}:null}})()")
            chk(rx and rx['me']==0 and rx['at']==1 and not rx['ment'],'S37-03 선택하지 않은 운항지원부 직원: 일반 언급으로만',rx)
            chk(ry and ry['me']==1 and ry['ment'],'S37-03 선택한 공항서비스부 직원: 「나를 부름」',ry)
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
