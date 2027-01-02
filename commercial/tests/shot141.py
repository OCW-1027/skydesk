# 3.46.0: 업무 · 할 일 화면 — 가상 자료로 열어 보기(PC · 휴대폰), 확인할 문서 읽고 확인 · 회람 읽기 · 스케줄 수령 확인, 가로 스크롤 · 단추 줄바꿈 · 오류 없음
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8795;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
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
        st,j,_=call('POST','admin/seed',{},cka);chk(st==200,'가상 자료 등록',st)
        # 실제 객실승무원 한 명: 직군 · 등급 → 이번 주 오후 묶음의 빈 객실 자리에 배정 → 공지
        st,j,_=call('POST','admin/users',{'lid':'cc1','nm':'실제 승무원','dept':'객실승무1팀'},cka);tmp=j['tmp'];st,j,c=call('POST','login',{'lid':'cc1','pw':tmp});ckc=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Pw-cc1-2026'},ckc);cid=call('GET','me',None,ckc)[1]['me']['id']
        D=86400000;t0=int(time.time()*1000);today=time.strftime('%Y-%m-%d',time.gmtime(t0/1000+9*3600))
        st,j,_=call('POST','hr/moves',{'uid':cid,'d':today,'kind':'fix','chg':{'job':'cc','base':'ICN'}},cka);call('GET','hr/emp?uid='+cid,None,cka)
        st,j,_=call('POST','crew/people',{'rows':[{'uid':cid,'rank':'CC','types':[]}]},cka);chk(st==200,'실제 승무원 명부 등록',[st,j])
        st,j,_=call('GET',f'crew/pairs?from={t0}&to={t0+3*D}',None,cka);B=[p for p in j['rows'] if len(p['crew'])==2 and p['code'].startswith('VL211')]
        st,j,_=call('POST','crew/assign',{'pair':B[0]['id'],'uid':cid,'pos':'CC'},cka);chk(st==200,'빈 객실 자리에 배정',[st,j.get('err'),j.get('findings')])
        st,j,_=call('POST','crew/publish',{'from':t0-D,'to':t0+7*D},cka);chk(st==200 and j['n']>=1,'공지',j)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate("go('wk')");await pg.wait_for_function("document.querySelector('#wkMain .wksec')&&!/불러오는 중/.test(document.querySelector('#wkMain').textContent)",timeout=30000);await pg.wait_for_timeout(300);return pg
            async def layout(pg,tag):
                r=await pg.evaluate("""()=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll('#pWk .btn, #pWk .wkpick')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt,bg:getComputedStyle(document.querySelector('.wksec')).backgroundColor}}""")
                chk(r['sw']<=r['iw'] and not r['wrap'] and r['bg']=='rgb(255, 255, 255)',f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음 · 흰 바탕',r)
            A=await open_as(cka,1440,900);txt=await A.inner_text('#wkMain')
            chk('결재 대기' in txt and '회람' in txt and '열람 확인' in txt and '단체 특가' in txt and '동계 성수기 근무 협조 요청' in txt and '취업규칙' in txt,'관리자(가상 자료): 결재 1 · 회람 1 · 확인할 문서 2가 보임',txt[:600])
            n=await A.evaluate("document.getElementById('wkN').textContent");chk(n=='4','업무 탭 숫자 = 처리할 일 4건',n)
            await A.screenshot(path=os.path.join(HERE,'shot141_pc.png'),full_page=True);await layout(A,'PC')
            # 확인할 문서 읽고 확인
            await A.click('#wkMain [data-act="doc"]');await A.wait_for_selector('#mgDlg:not([hidden]) .wkdoc');dt=await A.inner_text('#mgDc')
            chk(('제12조' in dt or '합동 브리핑' in dt or '보고 시각' in dt),'문서 읽기 창: 서식 있는 본문이 그려짐',dt[:300]);await A.screenshot(path=os.path.join(HERE,'shot141_doc.png'))
            await A.click('#wkAck');await A.wait_for_timeout(800);c2=await A.evaluate("document.querySelectorAll('#wkMain [data-act=\"doc\"]').length");chk(c2==1,'읽고 확인 → 확인할 문서 1건으로 줄어듦',c2)
            # 회람 읽기 → 사라짐
            await A.click('#wkMain [data-act="circ"]');await A.wait_for_selector('#mgDlg:not([hidden])');await A.wait_for_timeout(600);await A.click('#mgDx');await A.wait_for_timeout(800)
            c3=await A.evaluate("document.querySelectorAll('#wkMain [data-act=\"circ\"]').length");chk(c3==0,'회람을 열어 읽으면 목록에서 빠짐',c3)
            # 승무원(휴대폰): 수령 확인
            C=await open_as(ckc,390,844);t2=await C.inner_text('#wkMain');chk('긴급' in t2 and 'VL211' in t2 and 'CC' in t2,'승무원(휴대폰): 곧 시작하는 근무의 수령 확인이 맨 위에',t2[:400])
            await C.screenshot(path=os.path.join(HERE,'shot141_m.png'),full_page=True);await layout(C,'휴대폰')
            await C.click('#wkMain [data-act="ack"]');await C.wait_for_timeout(900);t3=await C.inner_text('#wkMain');chk('VL211' not in t3 and '긴급' not in t3 and '열람 확인' in t3,'수령 확인 → 그 근무가 빠지고(남은 것은 사규 · 교범 확인) 「먼저 처리할 것」이 사라짐',t3[:200])
            st,j,_=call('GET',f'wk/duties?from={t0-D}&to={t0+7*D}&uid={cid}',None,ckc);chk(any(r['ack']==1 for r in j.get('rows',[])),'서버에 수령 확인이 기록됨',j)
            # 로그인하지 않은 상태
            cx=await b.new_context(viewport={'width':1280,'height':800});await cx.add_init_script('window.__SD_NOLOGIN__=true');N=await cx.new_page();N.on('pageerror',lambda e:E.append(str(e)));await N.route(re.compile(r'https://.*'),lambda r:r.abort());await N.goto(URL);await N.wait_for_function("typeof go==='function'",timeout=180000);await N.wait_for_function("!!window.__gsrv",timeout=30000);await N.evaluate("go('wk')");await N.wait_for_timeout(500)
            t4=await N.inner_text('#wkMain');chk('Garrula 계정으로 로그인' in t4,'로그인 전: 로그인 안내',t4[:200])
            g=await A.evaluate("({g:[...document.querySelectorAll('#grps button')].filter(x=>!x.hidden).map(x=>x.textContent),t:[...document.querySelectorAll('#tabs [data-g=\"wk\"]')].filter(x=>!x.hidden).map(x=>x.textContent.replace(/\\d+/g,'')),brand:document.querySelector('.brand b').textContent,title:document.title})")
            chk('그룹웨어' in g['g'] and g['t']==['결재','기안','사규 · 매뉴얼','게시판','설문','계약','회의','일지 · 브리핑','달력','수검 · 점검','자원 예약','조직도'] and g['brand']=='LiberauraWorks' and g['title']=='Liberaura Works','이름 · 메뉴: Liberaura Works · 그룹웨어 묶음(홈 · 결재 · 기안하기)',g)
            cx=await b.new_context(viewport={'width':1280,'height':800});F=await cx.new_page();F.on('pageerror',lambda e:E.append(str(e)));await F.route(re.compile(r'https://.*'),lambda r:r.abort());await F.goto('file://'+os.path.join(HERE,'..','dist','index.html'));await F.wait_for_function("typeof go==='function'",timeout=180000);await F.wait_for_timeout(800)
            hid=await F.evaluate("[...document.querySelectorAll('#grps button')].filter(x=>!x.hidden).map(x=>x.textContent)");chk('그룹웨어' not in hid and '영업' in hid,'서버 없는 단독 파일 시연판: 그룹웨어 묶음이 보이지 않음',hid)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot141: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
