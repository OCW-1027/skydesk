# 3.42.4: GPT 39차 — S39-01 같은 이름 연달아 · S39-02 옛 글 체크 · S39-03 자리별 강조 · 링크 안 @ · Liberaura 비밀번호 8자
# (머리: shot113과 같은 준비) — S38-01 선택한 대상은 @ 자리에 묶임(둘 중 하나를 삭제하면 남은 쪽만 · 작성 · 고치기 모두) · S38-02 띄어쓰기 있는 이름 전체 강조 · 서버 표 판 5(mord)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8791;URL=f'http://localhost:{PORT}/'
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
        st,j,_=call('POST','msgs',{'ch':'all','x':'[ ] @운영파트 와 @운영파트 옛 기록 체크','ment':[kx,ky]},cka);old=j['msg'];chk(old['mo']=='' and set(old['ment'].split(','))=={kx,ky},'(준비) 옛 형식 글: 자리별 대상 없음 · 두 대상')
        st,j,_=call('PATCH','msgs/'+old['id'],{'x':'[x] @운영파트 와 @운영파트 옛 기록 체크','ment':[]},cka)
        m=[x for x in call('GET','chans/all/msgs',None,cka)[1]['msgs'] if x['id']==old['id']][0];chk(set(m['ment'].split(','))=={kx,ky} and m['ed']==0,'S39-02 서버: 체크만 바뀌면 언급 그대로(요청이 비워 보내도)',[m['ment'],m['ed']])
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
            async def pair(tag):   # 「@운영파트 @운영파트 tag」 — 첫째 운항지원부, 둘째 공항서비스부(사이 문구 없음)
                await A.fill('#mgIn','');await A.type('#mgIn','@운영');await pick('운항지원부');await A.type('#mgIn','@운영');await pick('공항서비스부');await A.type('#mgIn',tag)
            sel1="(()=>{const i=document.getElementById('ID'),k=i.value.indexOf('@');i.focus();i.setSelectionRange(k,k+'@운영파트 '.length);})()"
            sel2="(()=>{const i=document.getElementById('ID'),k=i.value.indexOf('@',1);i.focus();i.setSelectionRange(k,k+'@운영파트 '.length);})()"
            await pair('연달아1');await A.evaluate(sel1.replace('ID','mgIn'));await A.keyboard.press('Backspace');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('연달아1');chk(m['ment']==ky and m['mo']==ky,'S39-01 작성: 연달아 둘 중 첫째를 삭제하면 둘째(공항서비스부)만',[m['ment'],m['mo'],m['x']])
            await pair('연달아2');await A.evaluate(sel2.replace('ID','mgIn'));await A.keyboard.press('Backspace');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500)
            m=last('연달아2');chk(m['ment']==kx and m['mo']==kx,'S39-01 작성: 둘째를 삭제하면 첫째(운항지원부)만',[m['ment'],m['mo'],m['x']])
            await pair('연달아3');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500);m=last('연달아3');chk(m['mo']==kx+','+ky,'연달아 둘 다 남기면 자리 순서대로 둘 다',m['mo']);mid=m['id']
            async def edit(fn):
                await A.hover(f'#mgFeed .mgp[data-id="{mid}"]');await A.click(f'#mgFeed .mgp[data-id="{mid}"] .mgacts [data-act="edit"]');await A.wait_for_timeout(200);await A.evaluate(fn);await A.keyboard.press('Backspace');await A.press('#mgEd','Enter');await A.wait_for_timeout(1500)
            await edit(sel1.replace('ID','mgEd'));m=last('연달아3');chk(m['ment']==ky and m['mo']==ky,'S39-01 고치기: 첫째를 삭제하면 둘째만',[m['ment'],m['mo']])
            await pair('연달아4');await A.press('#mgIn','Enter');await A.wait_for_timeout(1500);mid=last('연달아4')['id']
            await edit(sel2.replace('ID','mgEd'));m=last('연달아4');chk(m['ment']==kx and m['mo']==kx,'S39-01 고치기: 둘째를 삭제하면 첫째만',[m['ment'],m['mo']])
            # S39-02 화면: 옛 글 체크 다시 풀기
            await A.evaluate('__g.sync()');await A.wait_for_timeout(1200);await A.click(f'#mgFeed .mgp[data-id="{old["id"]}"] button.gckb');await A.wait_for_timeout(1500)
            m=[x for x in call('GET','chans/all/msgs',None,cka)[1]['msgs'] if x['id']==old['id']][0];chk(m['x'].startswith('[ ]') and set(m['ment'].split(','))=={kx,ky},'S39-02 화면: 옛 글 체크를 변경해도 두 대상 유지',[m['x'][:4],m['ment']])
            # S39-03 · 링크 안 @
            st,j,_=call('POST','msgs',{'ch':'all','x':'@운영파트 @운영파트 자리별 강조','ment':[kx,ky],'mord':[kx,ky]},cka);m3=j['msg']['id']
            st,j,_=call('POST','msgs',{'ch':'all','x':'https://example.com/@운영파트 와 @운영파트 링크 시험','ment':[kx],'mord':[kx]},cka);m4=j['msg']['id']
            X=await page(ckx);Y=await page(cky);out={}
            for nm,P in (('x',X),('y',Y)):
                await P.bring_to_front();await P.click('.mgci[data-c="all"]');await P.evaluate('__g.sync()');await P.wait_for_timeout(1500)
                out[nm]=await P.evaluate(f"[...document.querySelectorAll('#mgFeed .mgp[data-id=\"{m3}\"] .mgat')].map(x=>x.classList.contains('me'))")
                out[nm+'L']=await P.evaluate(f"(()=>{{const p=document.querySelector('#mgFeed .mgp[data-id=\"{m4}\"]');const a=p.querySelector('.mgtx a');return {{href:a?a.getAttribute('href'):'',inA:a?a.querySelectorAll('.mgat').length:-1,at:p.querySelectorAll('.mgat').length,me:p.querySelectorAll('.mgat.me').length}}}})()")
            chk(out['x']==[True,False],'S39-03 운항지원부 직원: 첫째 자리만 「나를 부름」',out['x']);chk(out['y']==[False,True],'S39-03 공항서비스부 직원: 둘째 자리만',out['y'])
            L=out['xL'];chk(L['href']=='https://example.com/@운영파트' and L['inA']==0 and L['at']==1 and L['me']==1,'링크 주소 · 링크 글자 안의 @는 강조 안 함, 본문 언급만',L)
            # Liberaura 비밀번호 8자(파일판 화면)
            F=await b.new_page();await F.route(re.compile(r'https://.*'),lambda r:r.abort());await F.goto('file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html')))
            await F.wait_for_timeout(1500);r=await F.evaluate("[...document.querySelectorAll('#lgSuP1,#lgChP1,#lgFgP1')].map(i=>i.closest('label').textContent)");chk(len(r)==3 and all('8자 이상' in x for x in r),'Liberaura 첫 화면 비밀번호 안내 8자 이상',r)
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
