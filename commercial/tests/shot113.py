# 3.42.3: GPT 38차 — S38-01 선택한 대상은 @ 자리에 묶임(둘 중 하나를 삭제하면 남은 쪽만 · 작성 · 고치기 모두) · S38-02 띄어쓰기 있는 이름 전체 강조 · 서버 표 판 5(mord)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8792;URL=f'http://localhost:{PORT}/'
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
        st,j,c=call('GET','cfg');VER=int(re.search(r'const VER = (\d+)',open(os.path.join(HERE,'..','server','garrula_api.js'),encoding='utf-8').read()).group(1));chk(j.get('ver')==VER,f'서버 표 판 {VER}(서버 파일과 같음)',j)
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0]
        def user(lid,nm,dept,**kw):
            st,j,_=call('POST','admin/users',dict({'lid':lid,'nm':nm,'dept':dept},**kw),cka);tmp=j['tmp']
            st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Pw-'+lid+'-2026'},ck)
            return ck,call('GET','me',None,ck)[1]['me']['id']
        ckx,xid=user('u01','강운항','운항지원부',part='운영파트');cky,yid=user('u02','배공항','공항서비스부',part='운영파트');ckh,hid=user('u03','한합동','합동 운항지원');ckz,zid=user('u04','노다른','인사팀')
        kx='p:운항지원부›운영파트';ky='p:공항서비스부›운영파트'
        # 서버: mord 검증
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 와 @운영파트 확인','ment':[kx,ky],'mord':[kx,ky,'p:가짜']},cka);chk(j['msg']['mo']==kx+','+ky,'서버: 자리별 대상 저장(@ 수까지)',j['msg'].get('mo'))
        st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 하나','ment':[kx],'mord':['d:인사팀']},cka);chk(j['msg']['mo']=='','서버: 언급에 없는 대상은 자리별 목록에서 버림',j['msg'].get('mo'))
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
            async def two(tag,first,second):
                await A.fill('#mgIn','');await A.type('#mgIn','@운영');await pick(first);await A.type('#mgIn',tag+' 그리고 ');await A.type('#mgIn','@운영');await pick(second);await A.type('#mgIn','끝')
            async def del_second():   # 두 번째 @부터 끝까지 지움
                await A.evaluate("(()=>{const i=document.getElementById('mgIn'),k=i.value.lastIndexOf('@');i.focus();i.setSelectionRange(k,i.value.length);})()");await A.keyboard.press('Backspace')
            async def del_first():   # 첫 @운영파트 를 지움
                await A.evaluate("(()=>{const i=document.getElementById('mgIn'),k=i.value.indexOf('@');i.focus();i.setSelectionRange(k,k+'@운영파트 '.length);})()");await A.keyboard.press('Backspace')
            await two('작성1','운항지원부','공항서비스부');await del_second();await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('작성1');chk(m['ment']==kx and m['mo']==kx,'S38-01 작성: 둘째를 삭제하면 첫째(운항지원부)만',[m['ment'],m['mo'],m['x']])
            await two('작성2','운항지원부','공항서비스부');await del_first();await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('작성2');chk(m['ment']==ky,'S38-01 작성: 첫째를 삭제하면 둘째(공항서비스부)만',[m['ment'],m['x']])
            await two('작성3','공항서비스부','운항지원부');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('작성3');chk(set(m['ment'].split(','))=={kx,ky} and m['mo']==ky+','+kx,'두 개 남기면 둘 다 · 자리 순서대로',[m['ment'],m['mo']])
            await A.fill('#mgIn','@운영파트 다음 글');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('다음 글');chk(m['ment']=='','다음 글에는 앞 글의 선택한 것 없음',m['ment'])
            # 고치기: 작성3(공항, 운항) — 다른 문구만 고침 → 둘 다 유지
            mid=last('작성3')['id']
            async def edit(fn):
                await A.hover(f'#mgFeed .mgp[data-id="{mid}"]');await A.click(f'#mgFeed .mgp[data-id="{mid}"] .mgacts [data-act="edit"]');await A.wait_for_timeout(200);await A.evaluate(fn);await A.keyboard.press('Backspace');await A.press('#mgEd','Enter');await A.wait_for_timeout(1500)
            await edit("(()=>{const e=document.getElementById('mgEd'),k=e.value.indexOf('끝');e.focus();e.setSelectionRange(k,k+1);})()")
            m=last('작성3');chk(set(m['ment'].split(','))=={kx,ky},'고치기: 다른 문구만 삭제하면 둘 다 유지',[m['ment'],m['x']])
            await edit("(()=>{const e=document.getElementById('mgEd'),k=e.value.lastIndexOf('@');e.focus();e.setSelectionRange(k,e.value.length);})()")
            m=last('작성3');chk(m['ment']==ky and m['mo']==ky,'S38-01 고치기: 둘째(운항지원부)를 삭제하면 첫째(공항서비스부)만',[m['ment'],m['mo'],m['x']])
            # 고치기: 첫째 지움
            await two('작성4','공항서비스부','운항지원부');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500);mid=last('작성4')['id']
            await edit("(()=>{const e=document.getElementById('mgEd'),k=e.value.indexOf('@');e.focus();e.setSelectionRange(k,k+'@운영파트 '.length);})()")
            m=last('작성4');chk(m['ment']==kx,'S38-01 고치기: 첫째(공항서비스부)를 삭제하면 둘째(운항지원부)만',[m['ment'],m['x']])
            # 할 일 체크는 자리별 대상 유지
            await A.fill('#mgIn','');await A.type('#mgIn','[ ] ');await A.type('#mgIn','@운영');await pick('공항서비스부');await A.type('#mgIn','점검 ');await A.type('#mgIn','@운영');await pick('운항지원부');await A.type('#mgIn','보고');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            mid=last('점검')['id'];await A.click(f'#mgFeed .mgp[data-id="{mid}"] button.gckb');await A.wait_for_timeout(1500)
            m=last('점검');chk(m['x'].startswith('[x]') and set(m['ment'].split(','))=={kx,ky} and m['mo']==ky+','+kx,'할 일 체크 뒤에도 자리별 대상 유지',[m['x'],m['ment'],m['mo']])
            # S38-02: 띄어쓰기 있는 이름 전체 강조 · 그 부서만 「나를 부름」
            await A.fill('#mgIn','(@합동');await A.wait_for_timeout(250);await pick('부서');await A.evaluate("(()=>{const i=document.getElementById('mgIn');i.value=i.value.replace(/ $/,'')+') 확인';i.dispatchEvent(new Event('input'));})()");await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last(') 확인');chk(m['ment']=='d:합동 운항지원','S38-02 서버: 「(@합동 운항지원)」 저장',[m['ment'],m['x']])
            r=await A.evaluate(f"[...document.querySelectorAll('#mgFeed .mgp[data-id=\"{m['id']}\"] .mgat')].map(x=>x.textContent)");chk(r==['@합동 운항지원'],'S38-02 화면: 이름 전체를 한 언급으로 강조',r)
            Hh=await page(ckh);Z=await page(ckz)
            for P in (Hh,Z):
                await P.bring_to_front();await P.click('.mgci[data-c="all"]');await P.evaluate('__g.sync()');await P.wait_for_timeout(1500)
            rh=await Hh.evaluate(f"(()=>{{const p=document.querySelector('#mgFeed .mgp[data-id=\"{m['id']}\"]');return p?{{me:p.querySelectorAll('.mgat.me').length,ment:p.classList.contains('ment')}}:null}})()")
            rz=await Z.evaluate(f"(()=>{{const p=document.querySelector('#mgFeed .mgp[data-id=\"{m['id']}\"]');return p?{{me:p.querySelectorAll('.mgat.me').length,at:p.querySelectorAll('.mgat').length}}:null}})()")
            chk(rh and rh['me']==1 and rh['ment'],'S38-02 그 부서 직원: 「나를 부름」',rh);chk(rz and rz['me']==0 and rz['at']==1,'S38-02 다른 부서: 일반 언급',rz)
            # 옛 글(mord 없음) 고치기 — 하나뿐인 대상은 유지
            st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 옛 글 시험','ment':[kx]},cka);mid=j['msg']['id'];chk(j['msg']['mo']=='','(준비) mord 없는 글')
            await A.evaluate('__g.sync()');await A.wait_for_timeout(1200)
            await edit("(()=>{const e=document.getElementById('mgEd'),k=e.value.indexOf('시험');e.focus();e.setSelectionRange(k,k+2);})()")
            m=last('옛 글');chk(m['ment']==kx,'mord 없는 옛 글도 고치면 원래 대상 유지',[m['ment'],m['x']])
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
