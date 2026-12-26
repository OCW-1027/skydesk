# 3.160.0 회의 2차: 공항 × 분야 표 · 거래처에서 고르기 · 지점 실적 가져오기 · 확정한 회의록 결재 올리기(영어 · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64
from playwright.async_api import async_playwright
SIGP=re.search(r"'([^']+)'",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sig_png.mjs')).read())[1]
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8873;URL=f'http://localhost:{PORT}/'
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
            async def bad_layout(pg,tag,sel='#pMt'):
                r=await pg.evaluate("""(sel)=>{const iw=innerWidth,w=[...document.querySelectorAll(sel+' button,'+sel+' .btn,#mgDlg .btn')].filter(x=>x.offsetParent&&!x.closest('.gwrb,.ctrb,.hstpls,.ptd,.ptpks,.hsprev,.mtgb,.mtrow,.mtcard,.mtact td')).filter(x=>{const t=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=new Set();while(n=t.nextNode()){if(!n.data.trim())continue;const g=document.createRange();g.selectNodeContents(n);for(const c of g.getClientRects())if(c.width>1)tops.add(Math.round(c.top/6));}return tops.size>1&&!x.closest('.hskpi,.hsp')&&!x.closest('.gwnew')&&!x.querySelector('.gwcnt');}).map(x=>x.textContent.trim().slice(0,30));return {sw:document.documentElement.scrollWidth,iw,w}}""",sel)
                chk(r['sw']<=r['iw'] and not r['w'],f'{tag}: 가로 스크롤 · 단추 줄바꿈 없음',r)
            async def ko(pg,tag,sel='#pMt'):
                r=await pg.evaluate("""(sel)=>{const o=[],w=document.createTreeWalker(document.querySelector(sel),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(/[가-힣]/.test(n.data)&&!n.parentElement.closest('[data-noi18n]')&&n.parentElement.offsetParent)o.push(n.data.trim().slice(0,50));}return o}""",sel);chk(not r,f'{tag}: 영어 화면에 한국어 없음',r[:12])
            async def shot(pg,n):await pg.screenshot(path=os.path.join(HERE,f'shot255_{n}.png'))
            async def sig(pg):
                await pg.wait_for_selector('#sgpPad');bb=await (await pg.query_selector('#sgpPad')).bounding_box();await pg.mouse.move(bb['x']+60,bb['y']+80);await pg.mouse.down()
                for k in range(20):await pg.mouse.move(bb['x']+60+k*8,bb['y']+(60 if k%4<2 else 110))
                await pg.mouse.up();await pg.click('#sgpOk')
            call('POST','cert/co',{'co_nm':'(시연) 벨라에어','co_ceo':'한가람','co_addr':'가상시 하늘로 1','co_tel':''},cka)
            def user(lid,nm,dept):
                st,j,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':'E'},cka);tmp=j['tmp'];uid=j['id'];st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];st,j,c2=call('POST','pw',{'old':tmp,'pw':'New-pass-2026'},ck);return uid,(c2 or c).split(';')[0]
            U1,K1=user('e1','윤새봄','영업기획팀');U3,K3=user('e3','한가람','인사팀');U2,K2=user('e2','차이든','영업기획팀')
            import datetime
            base=dict(cls='ho',cyc='m',rule=dict(by='nth',nth=2,wd=3),tm='14:00',dur=60,place='지점 회의실',mem=[],ext=[],ag=['정시 출발 실적과 지연 원인','수하물 사고','안전'],memo='')
            def mk(**k):st,j,_=call('POST','mt/body',dict(base,**k),cka);assert st==200,j;return j['id']
            B1=mk(nm='(가상) 하늘조업 월간 회의',co='(가상) 하늘조업',stn='NRT',area=['pax','ramp']);mk(nm='(가상) 바다화물 분기 회의',co='(가상) 바다화물',stn='NRT',area=['cargo'],cyc='q',rule=dict(by='dom',dom=10,m0=1));mk(nm='(가상) 하늘조업 간사이',co='(가상) 하늘조업',stn='KIX',area=['ops']);call('POST','ctr/co',{'nm':'(가상) 구름정비','mgr':'(가상) 모리'},cka)
            A=await open_as(cka,1440,900,'mt');await A.evaluate("__mt.mtGo('body')");await A.wait_for_selector('[data-mt="gv"][data-v="g"]');await A.click('[data-mt="gv"][data-v="g"]');await A.wait_for_selector('.mtgr');chk(await A.locator('.mtgw').count()==2 and await A.locator('.mtgw:has-text("NRT") .mtgb').count()==3 and await A.locator('.mtgw:has-text("NRT") .mtgp').count()==2 and '함께' in await A.inner_text('.mtgr'),'공항 × 분야 표: 빈 칸 · 함께');await bad_layout(A,'표');await shot(A,'grid')
            await A.locator('.mtgw:has-text("NRT") [data-mt="gnew"][data-a="mx"]').click();await A.wait_for_selector('.mted');chk(await A.input_value('[data-e="stn"]')=='NRT' and await A.locator('[data-k="area"][data-v="mx"][aria-pressed="true"]').count()==1,'빈 칸에서 공항 · 분야가 채워진 등록 화면')
            await A.click('[data-mt="eco"]');await A.wait_for_selector('.mtcob');await A.fill('.mgpq','구름');await A.wait_for_timeout(150);await shot(A,'co');await A.locator('.mtcob:visible').first.click();await A.wait_for_timeout(200);chk(await A.input_value('[data-e="co"]')=='(가상) 구름정비' and await A.input_value('.mtex input >> nth=0')=='(가상) 모리','거래처를 선택하면 이름 · 담당자가 들어감');await bad_layout(A,'등록');await A.fill('[data-e="nm"]','(가상) 구름정비 회의');await A.click('[data-mt="esave"]');await A.wait_for_selector('.mtbt')
            # 지점 실적
            tdy=await A.evaluate("__mt.MTG.B.td");st,j,_=call('POST','mt/new',{'body':B1,'d':tdy},cka);X=j['id'];await A.evaluate(f"__mt.mtMeet('{X}')");await A.wait_for_selector('[data-mt="stat"]');await A.fill('#mtAg .mtag >> nth=0 >> [data-ag="n"]','먼저 적은 내용');await A.click('[data-mt="stat"]');await A.wait_for_selector('.mtsv p');t=await A.inner_text('.mtsv');chk('정시율' in t and '출발' in t and '수하물 사고' in t,'지점 실적 미리 보기',t);await shot(A,'stat')
            a1=t
            await A.click('[data-pk="Q"]');await A.wait_for_timeout(500);chk((await A.inner_text('.mtsv'))!=a1,'기간을 변경하면 다시 집계');await A.click('[data-pk="M"]');await A.wait_for_timeout(400);await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);n0=await A.input_value('#mtAg .mtag >> nth=0 >> [data-ag="n"]');n1=await A.input_value('#mtAg .mtag >> nth=1 >> [data-ag="n"]');chk(n0.startswith('먼저 적은 내용') and '정시율' in n0 and '수하물' in n1,'적은 내용 뒤에 붙고 안건마다 나뉨',[n0[:80],n1]);await A.wait_for_timeout(300);await shot(A,'stat2')
            # 참석자 명단 화면(태블릿)
            async def sig(pg):
                await pg.wait_for_selector('#sgpPad');bb=await (await pg.query_selector('#sgpPad')).bounding_box();await pg.mouse.move(bb['x']+60,bb['y']+80);await pg.mouse.down()
                for k in range(20):await pg.mouse.move(bb['x']+60+k*8,bb['y']+(60 if k%4<2 else 110))
                await pg.mouse.up();await pg.click('#sgpOk')
            for q,o in (('(가상) 다나카 겐지','(가상) 하늘조업'),('(가상) 사토 유키','(가상) 하늘조업 화물부')):
                await A.click('[data-mt="attex"]');await A.fill('[data-f="nm"]',q);await A.fill('[data-f="org"]',o);await A.click('[data-ctd="go"]');await A.wait_for_function(f"document.querySelector('.mtatt').innerText.includes('{q}')")
            nt=await A.locator('.mtatt li').count();await A.set_viewport_size({'width':1024,'height':768});await A.click('[data-mt="roll"]');await A.wait_for_selector('#mtRoll .rlg');chk(await A.locator('#mtRoll [data-rl="s"]').count()==nt,'명단에 모든 참석자');chk(not await A.locator('#mtMain').is_visible(),'명단이 열리면 업무 화면이 보이지 않음')
            await A.locator('#mtRoll [data-rl="s"]').last.click();await A.wait_for_selector('dialog.sgp');chk(not await A.locator('dialog.sgp [role="tab"]').count(),'손 서명만(기기의 사진을 열지 않음)');await sig(A);await A.wait_for_selector('#mtRoll .rlsg img');chk(f'서명 1 / {nt}' in await A.inner_text('#mtRoll'),'명단에서 서명')
            await A.click('[data-rl="add"]');await A.click('[data-rl="ag"]');chk('소속을 입력' in await A.inner_text('.rlfb'),'빈칸 안내');await A.locator('#mtRoll [data-rl="o"]').first.click();await A.fill('#rlN','(가상) 스즈키');await A.fill('#rlT','반장');await shot(A,'roll_add');await A.click('[data-rl="ag"]');await sig(A);await A.wait_for_function("document.querySelectorAll('#mtRoll .rlsg img').length===2");chk(f'서명 2 / {nt+1}' in await A.inner_text('#mtRoll'),'명단에 없던 분: 적고 바로 서명');await A.wait_for_timeout(300);await A.evaluate("document.querySelector('#mtRoll').scrollTop=0");await shot(A,'roll')
            async def roll_ok(pg,m):
                r=await pg.evaluate("(()=>{const w=document.getElementById('mtRoll');return {x:w.scrollWidth-w.clientWidth,b:[...w.querySelectorAll('button')].filter(b=>b.offsetParent&&b.getClientRects().length&&!b.matches('.rladd')&&b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)}})()");chk(r['x']<=0 and not r['b'],m+': 가로 스크롤 · 단추 줄바꿈 없음',r)
            await roll_ok(A,'명단 태블릿');await A.set_viewport_size({'width':390,'height':844});await roll_ok(A,'명단 휴대폰');await shot(A,'roll_m')
            for l,wd in (('ja','出席者名簿'),('en','Sign-in Sheet')):
                await A.click(f'#mtRoll [data-rl="l"][data-v="{l}"]');t=await A.inner_text('#mtRoll');chk(wd in t,'명단 '+l);await roll_ok(A,'명단 '+l)
            await A.click('#mtRoll [data-v="ko"]');await A.set_viewport_size({'width':1280,'height':800});await A.click('[data-rl="x"]');chk('담당자만' in await A.inner_text('.rlq') and await A.locator('#mtRoll').count()==1,'닫기 전에 확인');await A.click('[data-rl="xy"]');await A.wait_for_function("!document.getElementById('mtRoll')");await A.wait_for_timeout(700);chk('정시율' in await A.input_value('#mtAg .mtag >> nth=0 >> [data-ag="n"]') and await A.locator('.mtsg img').count()==2,'닫으면 쓰던 회의록 그대로 · 서명 반영')
            await A.click('[data-mt="rprint"]');await A.wait_for_selector('.mtrs');chk('참석자 명단' in await A.inner_text('.mtpr') and await A.locator('.mtrs img').count()==2,'명단 인쇄');await A.click('[data-prl="ja"]');chk('出席者名簿' in await A.inner_text('.mtpr'),'명단 인쇄 일본어');await shot(A,'roster');await A.click('[data-prk="m"]');chk('議事録' in await A.inner_text('.rv'),'회의록 인쇄로 전환');await A.click('#mtPX')
            await A.set_input_files('#mtFile',[{'name':'11월 조업 실적.csv','mimeType':'text/csv','buffer':b'a,b\n1,2\n'},{'name':'사진.txt','mimeType':'text/plain','buffer':b'x'*3000}]);await A.wait_for_function("document.querySelectorAll('.mtfl li').length===2",timeout=15000);chk('정시율' in await A.input_value('#mtAg .mtag >> nth=0 >> [data-ag="n"]'),'자료를 붙여도 쓰던 내용이 남음');await A.locator('.mtfl li:has-text("사진") [data-mt="fdel"]').click();await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_function("document.querySelectorAll('.mtfl li').length===1",timeout=15000);chk(True,'자료 두 개 붙이고 하나 삭제');await bad_layout(A,'자료');await A.locator('.mtfl').scroll_into_view_if_needed();await shot(A,'files')
            # 3.161.0 안건 구분 · 원인과 대책 · 결론 · 설명한 사람 · 핵심 지표
            chk(await A.locator('#mtAg .mtag >> nth=0 >> .rvk').count()==1 and await A.locator('#mtAg .rvs').count()>=2,'실적을 가져오면 핵심 지표와 추이선');g0=A.locator('#mtAg .mtag >> nth=0');await g0.locator('[data-k="k"][data-v="q"]').click();await g0.locator('[data-ag="by"]').fill('(가상) 다나카 겐지');await g0.locator('[data-ag="h"]').fill('탑승 안내 방송이 늦음.\n탑승 마감 20분 전 방송으로 바꿈.');await g0.locator('[data-k="r"][data-v="ok"]').click();g1=A.locator('#mtAg .mtag >> nth=1');await g1.locator('[data-k="r"][data-v="next"]').click();await g1.locator('[data-ag="n"]').fill('수하물 카트 부족 — 다음 달 증차 뒤 다시 확인');await A.evaluate("scrollTo(0,0)");await bad_layout(A,'안건 새 칸');await shot(A,'ag2')
            await A.fill('#mtAg .mtag >> nth=0 >> [data-ag="c"]','탑승 시작을 5분 앞당김');await A.click('[data-mt="acadd"]');await A.fill('[data-ac="txt"]','안내 방송 문안 배포');await A.wait_for_timeout(200);chk(not await A.locator('[data-mt="apv"]').count(),'확정 전에는 결재 올리기 없음');await A.click('[data-mt="fin"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_selector('[data-mt="apv"]');await bad_layout(A,'확정한 회의')
            await A.click('[data-mt="print"]');await A.wait_for_selector('.rv');t=await A.inner_text('.rv');chk('결정 1건, 조치 1건' in t and '결정 필요' in t and '다음 회의로' in t and '목표' in t and 'MT-' in t,'회의록: 요약 · 지표 · 구분 · 결론 · 문서 번호',t[:900]);await A.locator('.wkprn').evaluate("e=>e.scrollTop=0");r=await A.evaluate("(()=>{const e=document.querySelector('.rv');return e.scrollWidth-e.clientWidth})()");chk(r<=0,'회의록 가로 넘침 없음',r);await A.locator('.rv').screenshot(path=os.path.join(HERE,'shot255_rv_ko.png'))
            for l in('ja','en'):
                await A.click(f'[data-prl="{l}"]');await A.wait_for_timeout(200);t=await A.evaluate("(()=>{const e=document.querySelector('.rv').cloneNode(true);e.querySelectorAll('.rva p,.rvd,.rvt td,.rvh h2,.rva h4,.rva small,.rvn').forEach(x=>x.remove());return e.textContent})()");chk(not re.search('[가-힣]',t.replace('오창우','').replace('지점 회의실','')),'회의록 틀 '+l+': 한국어 없음',re.findall('[가-힣][^\\n]{0,30}',t)[:5]);await A.locator('.rv').screenshot(path=os.path.join(HERE,f'shot255_rv_{l}.png'))
            await A.click('[data-prl="ko"]');await A.evaluate("rvPage&&rvPage('MT-TEST')") if False else None;await A.set_viewport_size({'width':390,'height':844});r=await A.evaluate("(()=>{const e=document.querySelector('.rv');return e.scrollWidth-e.clientWidth})()");chk(r<=0,'회의록 휴대폰: 가로 넘침 없음',r);await A.locator('.rv').screenshot(path=os.path.join(HERE,'shot255_rv_m.png'));await A.set_viewport_size({'width':1280,'height':800});await A.evaluate("window.print=()=>{}");await A.click('#mtPGo');await A.pdf(path='/tmp/m1/rv.pdf',prefer_css_page_size=True,print_background=True);await A.click('#mtPX')
            await A.click('[data-mt="apv"]');await A.wait_for_selector('#pRq:not([hidden])');await A.wait_for_timeout(1500);t=await A.inner_text('#pRq');v=await A.evaluate("[...document.querySelectorAll('#pRq input,#pRq textarea')].map(x=>x.value).join('|')");chk('[회의록] (가상) 하늘조업 월간 회의' in v and '지점 회의실' in v and '탑승 시작을 5분 앞당김' in t and '안내 방송 문안 배포' in t and 'op=mt' in t,'회의록 양식 기안에 내용이 채워짐',[v[:300],t[:300]]);await shot(A,'apv');await A.evaluate("document.querySelector('#pRq .sedbody,#pRq [contenteditable=true]')?.scrollIntoView()");await A.wait_for_timeout(200);await shot(A,'apv2')
            await A.click('#pRq [data-rq="go"]');await A.wait_for_timeout(2500);await A.evaluate(f"go('mt');__mt.mtMeet('{X}')");await A.wait_for_selector('.mtapv');t=await A.inner_text('.mtapv');chk('결재 진행 중' in t,'올린 결재의 진행 상태',t);await A.evaluate("scrollTo(0,0)");await A.wait_for_timeout(3500);await shot(A,'done');await A.click('[data-mt="apv"]');await A.wait_for_selector('#cfmOk');chk('이미 결재로' in await A.inner_text('#cfm'),'두 번 올리기 전에 확인');await A.click('#cfmNo') if await A.locator('#cfmNo').count() else await A.keyboard.press('Escape')
            st,j,_=call('POST','mt/new',{'body':B1,'d':tdy,'ttl':'(가상) 오후 회의','tm':'15:00'},cka);await A.evaluate("go('mt');__mt.mtMeet('"+j['id']+"')");await A.wait_for_selector('.mtcar');n0=await A.locator('#mtAg .mtag').count();chk(await A.locator('.mtcar li').count()==1,'지난 회의에서 넘긴 안건이 보임');await shot(A,'car');await A.click('[data-mt="car"]');v=await A.evaluate("[...document.querySelectorAll('#mtAg [data-ag=n]')].map(x=>x.value).join('|')");chk(await A.locator('#mtAg .mtag').count()==n0 and '다음 달 증차' in v and not await A.locator('.mtcar').count(),'같은 이름의 안건에 합쳐 들어가고 안내가 사라짐',v);await A.click('[data-mt="save"]');await A.wait_for_timeout(900);await A.reload();await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=60000);await A.evaluate("go('todo')");await A.wait_for_function("(document.querySelector('.hxcal')||{innerText:''}).innerText.includes('오후 회의')",timeout=20000);chk(True,'홈 일정에 회의가 보임');await shot(A,'home')
            # 휴대폰 · 영어
            M=await open_as(cka,390,844,'mt');await M.evaluate("__mt.mtGo('body')");await M.wait_for_selector('[data-v="g"]');await M.click('[data-mt="gv"][data-v="g"]');await M.wait_for_selector('.mtgr');await bad_layout(M,'표 휴대폰');await shot(M,'grid_m')
            G=await open_as(cka,1440,900,'mt','en');await G.evaluate("__mt.mtGo('body')");await G.wait_for_selector('[data-v="g"]');await G.click('[data-mt="gv"][data-v="g"]');await G.wait_for_selector('.mtgr');await ko(G,'영어 표','#pMt');await bad_layout(G,'영어 표');st,j,_=call('POST','mt/new',{'body':B1,'d':tdy},cka);await G.evaluate(f"__mt.mtMeet('{j['id']}')");await G.wait_for_selector('[data-mt="stat"]');await G.click('[data-mt="stat"]');await G.wait_for_selector('.mtsv p');t=await G.inner_text('#mgDlg');chk(not re.search('[가-힣]',t),'영어 지점 실적에 한국어 없음',t);await shot(G,'en')
            await b.close()
        chk(not E,'화면 오류 없음',E[:4])
    finally:srv.terminate()
    print('\n== shot255:','모두 통과' if not bad else 'FAIL',bad);raise SystemExit(int(bool(bad)))
asyncio.run(main())
