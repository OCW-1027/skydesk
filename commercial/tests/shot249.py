# 3.157.0 직원 서명 문서 · 거래처 · 동시 서명 · 업체 서류 화면
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64
from playwright.async_api import async_playwright
SIGP=re.search(r"'([^']+)'",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sig_png.mjs')).read())[1]
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8869;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page,lang=None):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                if lang:await cx.add_init_script(f"localStorage.sdLang='{lang}'")
                await cx.grant_permissions(['clipboard-read','clipboard-write'],origin=f'http://localhost:{PORT}')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def sign_page(key,w=1100,h=900,locale='ko-KR'):
                cx=await b.new_context(viewport={'width':w,'height':h},locale=locale,accept_downloads=True);pg=await cx.new_page();CSP=[]
                pg.on('pageerror',lambda e:E.append('sign:'+str(e)));pg.on('console',lambda m:CSP.append(m.text) if 'Content Security Policy' in m.text or 'Refused' in m.text else None)
                await pg.goto(URL+'sign/#'+key);await pg.wait_for_selector('main h1');return pg,CSP
            async def bad_layout(pg,tag,sel='#pCt'):
                r=await pg.evaluate("""(sel)=>{const iw=innerWidth,w=[...document.querySelectorAll(sel+' button,'+sel+' .btn,#mgDlg .btn')].filter(x=>x.offsetParent&&!x.closest('.gwrb,.ctrb,.hstpls,.ptd,.ptpks,.hsprev')).filter(x=>{const t=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=new Set();while(n=t.nextNode()){if(!n.data.trim())continue;const g=document.createRange();g.selectNodeContents(n);for(const c of g.getClientRects())if(c.width>1)tops.add(Math.round(c.top/6));}return tops.size>1&&!x.closest('.hskpi,.hsp')&&!x.closest('.gwnew')&&!x.querySelector('.gwcnt');}).map(x=>x.textContent.trim().slice(0,30));return {sw:document.documentElement.scrollWidth,iw,w}}""",sel)
                chk(r['sw']<=r['iw'] and not r['w'],f'{tag}: 가로 스크롤 · 단추 줄바꿈 없음',r)
            async def ko(pg,tag,sel='#pCt'):
                r=await pg.evaluate("""(sel)=>{const o=[],w=document.createTreeWalker(document.querySelector(sel),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(/[가-힣]/.test(n.data)&&!n.parentElement.closest('[data-noi18n]')&&n.parentElement.offsetParent)o.push(n.data.trim().slice(0,50));}return o}""",sel);chk(not r,f'{tag}: 영어 화면에 한국어 없음',r[:12])
            async def shot(pg,n):await pg.screenshot(path=os.path.join(HERE,f'shot249_{n}.png'))
            async def sig(pg):
                await pg.wait_for_selector('#sgpPad');bb=await (await pg.query_selector('#sgpPad')).bounding_box();await pg.mouse.move(bb['x']+60,bb['y']+80);await pg.mouse.down()
                for k in range(20):await pg.mouse.move(bb['x']+60+k*8,bb['y']+(60 if k%4<2 else 110))
                await pg.mouse.up();await pg.click('#sgpOk')
            call('POST','cert/co',{'co_nm':'(시연) 벨라에어','co_ceo':'한가람','co_addr':'가상시 하늘로 1','co_tel':''},cka)
            def user(lid,nm,dept):
                st,j,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':'E'},cka);tmp=j['tmp'];uid=j['id'];st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];st,j,c2=call('POST','pw',{'old':tmp,'pw':'New-pass-2026'},ck);return uid,(c2 or c).split(';')[0]
            U1,K1=user('e1','윤새봄','영업기획팀');U2,K2=user('e2','차이든','영업기획팀')
            A=await open_as(cka,1440,900,'ct');await A.wait_for_function("window.__hrLv>=3",timeout=20000);await A.wait_for_selector('#ctSide [data-hs="go"][data-v="send"]',timeout=20000)
            # 직인
            await A.click('#ctSide [data-v="slr"]');await A.wait_for_selector('[data-hs="slset"]');await A.click('[data-hs="slset"]');await sig(A);await A.wait_for_selector('.sxcard .hsseal img');chk(True,'직인 등록');await shot(A,'seal')
            # 보내기
            await A.click('#ctSide [data-v="send"]');await A.wait_for_selector('.hstpls button');n=await A.locator('.hstpls button').count();chk(n==5,'서식 5개',n);await bad_layout(A,'서식 고르기');await shot(A,'tpl')
            await A.click('.hstpls button:has-text("근로계약서")');await A.wait_for_selector('.hspeople');await A.fill('#hsPq','영업기획');await A.wait_for_timeout(200);chk(await A.evaluate("document.activeElement.id")=='hsPq','검색 중 입력 위치 유지')
            for nm in ('윤새봄','차이든'):await A.click(f'.hsp:has-text("{nm}")')
            chk('2명' in await A.inner_text('[data-hs="wn"]'),'직원 2명 선택');await bad_layout(A,'직원 고르기');await shot(A,'people')
            await A.click('[data-hs="wn"]');await A.wait_for_selector('.hsvars');t=await A.inner_text('#ctMain');chk('벨라에어' in t and await A.is_disabled('[data-hs="wn"]'),'인사 · 회사 값은 채워지고, 빈 값이 있으면 보낼 수 없음');await shot(A,'vals0')
            n=await A.locator('.hsv.miss input').count()
            for i in range(n):
                x=A.locator('.hsv.miss input').first;await x.fill('가상 값 '+str(i+1))
            chk(not await A.is_disabled('[data-hs="wn"]') and await A.locator('.hsppl .ctok').count()==2,'빈 칸을 모두 넣으면 보낼 수 있음',n);await bad_layout(A,'값 확인');await A.screenshot(path=os.path.join(HERE,'shot249_vals.png'),full_page=True)
            await A.click('.hsppl [data-hs="wv"] >> nth=0');await A.wait_for_selector('.hsvd');await A.fill('.hsvd label:has-text("근무지") input','가상 공항');await A.click('[data-ctd="go"]');await A.wait_for_timeout(300)
            await A.click('.hsppl [data-hs="wp"] >> nth=0');await A.wait_for_selector('.hsprev');t=await A.inner_text('.hsprev');chk('윤새봄' in t and '가상 공항' in t and '{' not in t,'한 사람 값 수정 · 미리 보기',t[:200]);await shot(A,'prev');await A.evaluate("document.getElementById('mgDlg').hidden=true")
            await A.click('[data-hs="wn"]');await A.click('#cfmOk');await A.wait_for_selector('.hsdone [data-v="stat"]',timeout=15000);t=await A.inner_text('.hsdone');chk('보냈습니다' in t and '2 / 2' in t,'보내기 완료',t);await shot(A,'done')
            await A.click('.hsdone [data-v="stat"]');await A.wait_for_selector('.hskpi');await A.wait_for_timeout(500);r=await A.evaluate("[...document.querySelectorAll('.hskpi b')].map(x=>x.textContent)");chk(r==['2','2','0','0','0'],'현황 건수',r);await bad_layout(A,'현황');await shot(A,'stat')
            await A.check('#hsAll');await A.click('[data-hs="remind"]');await A.wait_for_timeout(700);chk('2명에게 다시 알렸습니다' in await A.inner_text('#toastBox'),'다시 알림')
            # 직원 서명(휴대폰)
            M=await open_as(K1,390,844,'my');await M.wait_for_selector('#hsMy [data-hsmy]',timeout=15000);t=await M.inner_text('#hsMy');chk('서명 필요' in t and '근로계약서' in t,'내 정보: 서명할 문서',t);await M.locator('#hsMy').scroll_into_view_if_needed();await shot(M,'my')
            await M.click('#hsMy [data-hsmy]');await M.wait_for_selector('.ctdoc');t=await M.inner_text('.ctdoc');chk('계약 금액' not in t and '직원' in t and '직인' in t,'직원 문서 상세: 필요한 정보만',t[:300]);await bad_layout(M,'직원 문서 휴대폰');chk(not await M.locator('#ctSide [data-v="send"]').count(),'직원에게는 보내기 메뉴가 없음')
            await M.locator('button.sgb-s').scroll_into_view_if_needed();await shot(M,'doc_m');await M.click('button.sgb-s');await sig(M);await M.wait_for_selector('#ctPw');await M.fill('#ctPw','New-pass-2026');await M.click('[data-ctd="go"]');await M.wait_for_timeout(1500);chk('체결 완료' in await M.inner_text('.ctdoc') and await M.locator('.sgb-s img').count()==2,'직원 서명 → 완료, 도장과 서명이 함께 보임')
            await M.click('[data-ct="print"]');await M.wait_for_selector('.ctcopy');t=await M.inner_text('.ctcopy');chk('직인(등록된 직인)' in t and '계약 금액' not in t and '직원' in t,'완료본: 확인 방법 표시',t[-500:])
            # 인사 카드
            await A.evaluate("go('hrm')");await A.wait_for_selector('.hmrow');await A.fill('#hmQ','윤새봄');await A.wait_for_timeout(500);await A.click('.hmrow');await A.wait_for_selector('[data-hsgo="stat"]');await A.click('[data-hsgo="stat"]');await A.wait_for_selector('[data-hs="uoff"]',timeout=8000);await A.wait_for_timeout(400);chk(await A.locator('.hsw .ctrb').count()==1 and '윤새봄' in await A.inner_text('.hsw'),'인사 카드 → 그 직원의 서명 문서')
            await A.click('.hsw .ctrb');await A.wait_for_selector('.ctdoc');await A.click('[data-ct="back"]');await A.wait_for_selector('.hskpi');chk(True,'문서에서 목록으로 → 현황으로 돌아옴')
            # 서식 편집
            await A.click('#ctSide [data-v="etpl"]');await A.wait_for_selector('[data-hs="tnew"]');await A.click('[data-hs="tnew"]');await A.wait_for_selector('#hsTn');await A.fill('#hsTn','장비 수령 확인서');await A.click('#ctMain .sedarea');await A.keyboard.type('{이름}은 {장비 이름}을 받았습니다.');await bad_layout(A,'서식 작성');await shot(A,'edit');await A.click('[data-hs="tsave"]');await A.wait_for_selector('.hsrows:has-text("장비 수령 확인서")');chk('채울 항목 2' in await A.inner_text('.hsrows > div:has-text("장비 수령 확인서")'),'서식 추가')
            # 거래처 → 계약 작성 → 동시 서명 · 서류
            await A.click('#ctSide [data-v="pt"]');await A.wait_for_selector('[data-hs="pnew"]');await A.click('[data-hs="pnew"]');await A.fill('[data-pk="nm"]','(가상) 한빛에어서비스');await A.fill('[data-pk="mgr"]','사토 미나');await A.fill('[data-pk="email"]','sato@example.com');await A.click('[data-ctd="go"]');await A.wait_for_selector('.ptl details');await A.click('.ptl summary');await bad_layout(A,'거래처');await shot(A,'pt')
            await A.click('[data-hs="pctr"]');await A.click('.ptpk:has-text("용역 계약서")');await A.wait_for_selector('.hsvd');chk(await A.input_value('.hsvd label:has-text("거래처") input')=='(가상) 한빛에어서비스','서식에 거래처 이름이 채워짐');await A.click('[data-ctd="go"]');await A.wait_for_selector('#ctEt');t=await A.inner_text('.ctform');chk('거래처 목록과 연결됨' in t and '용역의 내용' in t,'서식으로 계약 작성')
            await A.click('[data-ct="xadd"]');chk(await A.input_value('#ctXn')=='사토 미나','외부 서명자에 담당자가 채워짐');await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);await A.click('[data-ct="xadd"]');await A.fill('#ctXn','하야시 렌');await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);await A.check('#ctEpar');await A.click('[data-ct="upadd"]:has-text("사업자등록증")');await A.fill('[data-upn="0"]','사업자등록증');await bad_layout(A,'계약 작성');await A.screenshot(path=os.path.join(HERE,'shot249_ctr.png'),full_page=True)
            await A.click('[data-ct="esave"]');await A.wait_for_selector('.ctdoc',timeout=15000);await A.click('[data-ct="send"]');chk('채우지 않은 항목' in await A.inner_text('#cfm'),'채우지 않은 항목 안내');await A.click('#cfmOk');await A.wait_for_timeout(300);await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('.ctdoc');chk('순서 없이 동시에 서명' in t and await A.locator('.ctxb [data-ct="xlink"]').count()==2 and '제출 전' in t,'동시 서명: 외부 서명자마다 링크 발급',t[:300]);await shot(A,'par')
            await A.click('.ctxb [data-ct="xlink"] >> nth=1');await A.wait_for_selector('#ctXd');await A.click('[data-ctd="go"]');await A.wait_for_selector('#ctXu');u=await A.inner_text('#ctXu');cd=await A.inner_text('#ctXc');await A.evaluate("document.getElementById('mgDlg').hidden=true")
            P,CSP=await sign_page(u.split('#')[1],390,844);await P.fill('#sgCode',cd);await P.click('main button.pri');await P.wait_for_selector('#sgUp',timeout=8000);await P.click('#sgGo');chk('필수 서류' in await P.inner_text('#sgMsg'),'필수 서류를 내지 않으면 서명으로 넘어가지 않음')
            await P.set_input_files('#sgUp input[type=file]',[{'name':'메모.txt','mimeType':'text/plain','buffer':b'x'}]);await P.wait_for_timeout(200);chk('PDF' in await P.inner_text('#sgUm'),'다른 형식은 거절')
            await P.set_input_files('#sgUp input[type=file]',[{'name':'등록증.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4\n'+b'0'*1500000}]);await P.wait_for_selector('.upf',timeout=10000);chk('제출됨' in await P.inner_text('#sgUp'),'나눠 올리기 · 제출됨');await P.locator('#sgUp').scroll_into_view_if_needed();await P.screenshot(path=os.path.join(HERE,'shot249_up.png'))
            r=await P.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth})");chk(r['sw']<=r['iw'] and not CSP,'서명 화면 휴대폰: 가로 스크롤 없음 · CSP 위반 없음',[r,CSP]);await P.click('#sgGo');await sig(P);await P.wait_for_selector('#sgAg');await P.check('#sgAg');await P.click('#sgGo');await P.wait_for_selector('.dn',timeout=8000);chk('완료' in await P.inner_text('.dn'),'뒤 순서의 외부 서명자가 먼저 서명')
            await A.evaluate("__ct.ctDoc(__ct.CT.doc.doc.id)");await A.wait_for_timeout(1200);t=await A.inner_text('.ctdoc');chk('등록증.pdf' in t and await A.is_visible('.ctacts [data-ct="xlink"]'),'담당자 화면에 제출 서류 · 남은 한 명의 링크 단추',t[:200])
            await A.click('#ctSide [data-v="pt"]');await A.wait_for_selector('.ptl summary');chk('진행 중 1' in await A.inner_text('.ptl summary'),'거래처의 진행 중 계약')
            # 휴대폰 · 영어
            N=await open_as(cka,390,844,'ct');await N.wait_for_function("window.__hrLv>=3");
            for v in ('send','stat','etpl','otpl','slu','slr','pt'):
                await N.wait_for_timeout(300);await N.evaluate(f"__hs.hsGo('{v}')");await N.wait_for_timeout(700);await bad_layout(N,'휴대폰 '+v)
                if v in ('send','stat'):await shot(N,'m_'+v)
            G=await open_as(cka,1280,900,'ct','en');await G.wait_for_function("window.__hrLv>=3")
            for v in ('send','stat','etpl','otpl','slu','slr','pt'):await G.evaluate(f"__hs.hsGo('{v}')");await G.wait_for_timeout(700);await ko(G,'영어 '+v)
            await G.evaluate("__hs.hsGo('send')");await G.wait_for_selector('.hstpls button');await G.click('.hstpls button >> nth=2');await G.wait_for_selector('.hsp');await G.click('.hsp >> nth=0');await G.click('[data-hs="wn"]');await G.wait_for_selector('.hsvars');await ko(G,'영어 값 확인')
            chk(not E,'화면 오류 없음',E[:5]);await b.close()
    finally:
        srv.terminate()
    print(f'\n== shot249: {"OK" if not bad else str(len(bad))+" FAIL"}',bad);return 1 if bad else 0
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
