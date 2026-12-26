# 3.159.0 회의체 관리 화면: 등록(분야 함께 · 따로) · 자동 예정 · 비정기 · 안건 · 조치 · 서명 · 확정 · 인쇄 3개 언어 · 휴대폰 · 영어
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64
from playwright.async_api import async_playwright
SIGP=re.search(r"'([^']+)'",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sig_png.mjs')).read())[1]
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8872;URL=f'http://localhost:{PORT}/'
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
                r=await pg.evaluate("""(sel)=>{const iw=innerWidth,w=[...document.querySelectorAll(sel+' button,'+sel+' .btn,#mgDlg .btn')].filter(x=>x.offsetParent&&!x.closest('.gwrb,.ctrb,.hstpls,.ptd,.ptpks,.hsprev,.mtrow,.mtcard,.mtact td')).filter(x=>{const t=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=new Set();while(n=t.nextNode()){if(!n.data.trim())continue;const g=document.createRange();g.selectNodeContents(n);for(const c of g.getClientRects())if(c.width>1)tops.add(Math.round(c.top/6));}return tops.size>1&&!x.closest('.hskpi,.hsp')&&!x.closest('.gwnew')&&!x.querySelector('.gwcnt');}).map(x=>x.textContent.trim().slice(0,30));return {sw:document.documentElement.scrollWidth,iw,w}}""",sel)
                chk(r['sw']<=r['iw'] and not r['w'],f'{tag}: 가로 스크롤 · 단추 줄바꿈 없음',r)
            async def ko(pg,tag,sel='#pMt'):
                r=await pg.evaluate("""(sel)=>{const o=[],w=document.createTreeWalker(document.querySelector(sel),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(/[가-힣]/.test(n.data)&&!n.parentElement.closest('[data-noi18n]')&&n.parentElement.offsetParent)o.push(n.data.trim().slice(0,50));}return o}""",sel);chk(not r,f'{tag}: 영어 화면에 한국어 없음',r[:12])
            async def shot(pg,n):await pg.screenshot(path=os.path.join(HERE,f'shot254_{n}.png'))
            async def sig(pg):
                await pg.wait_for_selector('#sgpPad');bb=await (await pg.query_selector('#sgpPad')).bounding_box();await pg.mouse.move(bb['x']+60,bb['y']+80);await pg.mouse.down()
                for k in range(20):await pg.mouse.move(bb['x']+60+k*8,bb['y']+(60 if k%4<2 else 110))
                await pg.mouse.up();await pg.click('#sgpOk')
            call('POST','cert/co',{'co_nm':'(시연) 벨라에어','co_ceo':'한가람','co_addr':'가상시 하늘로 1','co_tel':''},cka)
            def user(lid,nm,dept):
                st,j,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':'E'},cka);tmp=j['tmp'];uid=j['id'];st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];st,j,c2=call('POST','pw',{'old':tmp,'pw':'New-pass-2026'},ck);return uid,(c2 or c).split(';')[0]
            U1,K1=user('e1','윤새봄','영업기획팀');U3,K3=user('e3','한가람','인사팀');U2,K2=user('e2','차이든','영업기획팀')
            bad0=bad_layout
            A=await open_as(cka,1440,900,'mt');await A.wait_for_selector('#mtSide [data-mt="bnew"]',timeout=20000);await A.wait_for_timeout(600);chk('등록하면' in await A.inner_text('#mtMain'),'처음 화면 안내');await A.click('#mtSide [data-mt="bnew"]');await A.wait_for_selector('.mted')
            await A.fill('[data-e="nm"]','(가상) 하늘조업 월간 회의');await A.fill('[data-e="stn"]','nrt');await A.fill('[data-e="co"]','(가상) 하늘조업');await A.fill('[data-e="place"]','지점 회의실')
            for k in ('pax','ramp','ops','cargo','mx'):await A.click(f'[data-k="area"][data-v="{k}"]')
            chk(await A.input_value('[data-e="nm"]')=='(가상) 하늘조업 월간 회의' and '분야마다 따로(5개)' in await A.inner_text('.mtsp'),'분야를 선택해도 입력이 남고 함께 · 따로를 고름')
            await A.click('[data-k="cyc"][data-v="q"]');await A.click('[data-k="m0"][data-v="2"]');await A.click('[data-k="nth"][data-v="5"]');await bad_layout(A,'등록 화면');await shot(A,'ed');await A.click('[data-k="cyc"][data-v="w"]')
            import datetime;tdy=await A.evaluate("MTG_TD=window.__mt.MTG.H.td");dd=datetime.date.fromisoformat(tdy)+datetime.timedelta(days=4);wd=(dd.weekday()+1)%7;await A.click(f'[data-k="wd"][data-v="{wd}"]')
            await A.click('[data-mt="exadd"]');await A.fill('.mtex input >> nth=0','(가상) 다나카');chk(await A.input_value('.mtex input >> nth=1')=='(가상) 하늘조업','외부 참석자 소속에 조업사 이름이 들어감');await A.click('[data-mt="emem"]');await A.wait_for_selector('.ctpick');await A.fill('.ctpick .mgpq','윤새봄');await A.wait_for_timeout(200);await A.locator('.ctpick .mgpp:visible').first.click();await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);chk('윤새봄' in await A.inner_text('.mted'),'고정 참석 직원')
            await A.click('[data-mt="esave"]');await A.wait_for_selector('.mtbt');await A.wait_for_timeout(500);t=await A.inner_text('#mtMain');chk('매주' in t and '여객 · 램프' in t and await A.locator('.mtrow').count()==2,'등록 → 회의체 화면 · 자동 예정 두 건',t[:500]);await shot(A,'body');await bad_layout(A,'회의체')
            # 비정기 회의
            await A.click('[data-mt="adhoc"]');await A.wait_for_selector('[data-f="d"]');await A.fill('[data-f="ttl"]','(가상) 하늘조업 긴급 회의');await A.click('[data-ctd="go"]');await A.wait_for_selector('.mtm');await A.wait_for_timeout(400);chk(await A.locator('#mtAg .mtag').count()==7 and await A.locator('.mtatt li').count()==3,'기본 안건 7개 · 참석자 3명')
            await A.fill('#mtAg .mtag >> nth=0 >> [data-ag="n"]','12월 정시율 82%. 지연 11건 중 탑승 지연이 6건.\n탑승 안내 방송이 늦은 편이 있었음.');await A.fill('#mtAg .mtag >> nth=0 >> [data-ag="c"]','탑승 시작을 5분 앞당김');await A.click('[data-mt="acadd"]');await A.fill('[data-ac="txt"]','탑승 안내 방송 문안 배포');await A.fill('[data-ac="due"]',(datetime.date.fromisoformat(tdy)+datetime.timedelta(days=7)).isoformat());await A.click('[data-mt="who"]');await A.wait_for_selector('.ctpick');await A.fill('.ctpick .mgpq','윤새봄');await A.wait_for_timeout(200);await A.locator('.ctpick .mgpp:visible').first.click();await A.click('[data-ctd="go"]');await A.wait_for_timeout(200)
            await A.click('[data-mt="acadd"]');await A.fill('[data-ac="txt"] >> nth=1','램프 정지선 표지 교체');await A.click('[data-mt="who"] >> nth=1');await A.fill('[data-xt]','(가상) 하늘조업 램프부');await A.click('[data-ctd="go"]');await A.wait_for_timeout(200)
            # 저장하지 않고 바로 참석 표시 · 서명 → 쓰던 내용이 남아야 함
            await A.click('.mtatt li >> nth=0 >> [data-v="yes"]');await A.wait_for_timeout(1300);chk(await A.input_value('#mtAg .mtag >> nth=0 >> [data-ag="c"]')=='탑승 시작을 5분 앞당김' and await A.locator('.mtaci').count()==2 and await A.input_value('[data-ac="txt"] >> nth=1')=='램프 정지선 표지 교체','참석을 표시해도 쓰던 내용이 남음(먼저 저장)')
            await A.locator('.mtatt li:has-text("다나카") [data-mt="sign"]').click();await sig(A);await A.wait_for_selector('.mtsg img');await A.wait_for_timeout(500);chk('서명 1 / 3' in await A.inner_text('#mtMain'),'외부 참석자 서명');await A.evaluate("scrollTo(0,0)");await A.wait_for_timeout(4200);await shot(A,'meet');await bad_layout(A,'회의');await A.locator('.mtatt').scroll_into_view_if_needed();await shot(A,'meet2')
            # 직원 본인(휴대폰)
            M=await open_as(K1,390,844,'mt');await M.wait_for_selector('.mtrow');t=await M.inner_text('#mtMain');chk('서명 필요' in t and '긴급 회의' in t,'직원 화면: 서명할 회의',t[:300]);await bad_layout(M,'목록 휴대폰');await shot(M,'list_m');await M.locator('.mtrow:has-text("긴급")').click();await M.wait_for_selector('.mtm');chk(not await M.locator('[data-mt="fin"]').count() and await M.locator('[data-mt="sign"]').count()==1,'직원에게는 본인 서명만');await bad_layout(M,'회의 휴대폰');await shot(M,'meet_m');await M.click('[data-mt="sign"]');await sig(M);await M.wait_for_timeout(1300);chk(await M.locator('.mtsg img').count()==2,'본인 계정에서 서명')
            await M.click('#mtSide [data-v="acts"]');await M.wait_for_selector('.mtact');await bad_layout(M,'조치 휴대폰');await shot(M,'acts_m');await M.locator('.mtact tr:has-text("방송") [data-mt="aok"]').click();await M.fill('[data-f="n"]','배포 완료');await M.click('[data-ctd="go"]');await M.wait_for_timeout(1000);chk('방송 문안' not in await M.inner_text('#mtMain'),'조치 완료')
            # 확정 · 인쇄
            await A.evaluate("__mt.mtMeet(__mt.MTG.M.meet.id)");await A.wait_for_timeout(900);chk('서명 2 / 3' in await A.inner_text('#mtMain') and '완료' in await A.inner_text('#mtAc'),'다른 사람의 서명 · 완료가 보임');await A.click('[data-mt="fin"]');await A.wait_for_selector('#cfmOk');chk('서명이 없습니다' in await A.inner_text('#cfm'),'서명하지 않은 참석자 수를 알림');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('#mtMain');chk('확정' in t and not await A.locator('#mtAg input').count() and '탑승 시작을 5분 앞당김' in t,'확정하면 읽기 화면',t[:300]);await A.wait_for_timeout(3500);await shot(A,'done');await bad_layout(A,'확정 뒤')
            await A.click('[data-mt="print"]');await A.wait_for_selector('.rv');await shot(A,'pr_ko')
            for l,w in (('ja','議事録'),('en','Meeting Minutes')):
                await A.click(f'[data-prl="{l}"]');await A.wait_for_timeout(200);chk(w in await A.inner_text('.rv'),'인쇄 '+l)
            await A.click('[data-prl="ja"]');await A.wait_for_timeout(200);await shot(A,'pr_ja');await A.click('#mtPX');await A.click('[data-mt="reopen"]');await A.fill('[data-f="why"]','숫자 정정');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1300);chk(await A.locator('#mtAg input').count()>0,'확정 해제')
            # 한 번만 참석한 다른 부서 직원: 그 회의만 보이고, 회의체 화면에는 명단이 나오지 않음(3.159.1)
            mid=await A.evaluate("__mt.MTG.M.meet.id");rv=await A.evaluate("__mt.MTG.M.meet.rev");st,mj,_=call('GET','mt/meet/'+mid,None,cka);st,j,_=call('POST',f'mt/meet/{mid}/att',{'rev':mj['meet']['rev'],'rows':[{k:a[k] for k in('no','uid','nm','org','ttl','st')} for a in mj['att']]+[{'uid':U3}]},cka);chk(st==200,'다른 부서 직원을 이 회의에만 추가',j)
            O=await open_as(K3,1200,850,'mt');await O.wait_for_selector('.mtrow');chk(await O.locator('.mtrow').count()==1,'한 번 참석한 직원에게는 그 회의만');await O.locator('.mtrow').first.click();await O.wait_for_selector('.mtm');await O.evaluate("__mt.mtBody?__mt.mtBody(__mt.MTG.M.body.id):document.querySelector('[data-mt=\"tob\"]').click()");await O.wait_for_selector('.mydl');t=await O.inner_text('#mtMain');chk('고정 참석자' not in t and '월간 회의' in t and await O.locator('.mtrow').count()==1,'회의체 화면에 명단 · 다른 회의가 없음',t[:300]);await bad_layout(O,'한 번 참석한 직원')
            # 다음 회의에 조치가 이어짐
            await A.click('#mtSide [data-v="up"]');await A.wait_for_selector('.mtrow');await A.wait_for_timeout(500);await shot(A,'up');await A.locator('.mtrow').last.click();await A.wait_for_selector('.mtm');await A.wait_for_timeout(500);t=await A.inner_text('#mtMain');chk('지난 회의 조치 확인' in t and '정지선' in t,'남은 조치가 다음 회의에 나옴',t[:400])
            # 저장하지 않고 이동
            await A.fill('#mtNote','메모');await A.click('#mtSide [data-v="body"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_selector('.mtcard');await shot(A,'bodies');await bad_layout(A,'회의체 목록')
            # 분야마다 따로
            await A.click('#mtSide [data-mt="bnew"]');await A.fill('[data-e="nm"]','(가상) 바다조업 회의');await A.fill('[data-e="co"]','(가상) 바다조업');await A.click('[data-k="area"][data-v="pax"]');await A.click('[data-k="area"][data-v="cargo"]');await A.click('[data-k="sp"][data-v="1"]');await A.click('[data-mt="esave"]');await A.wait_for_selector('.mtcard:has-text("바다조업 회의 · 화물")');chk(await A.locator('.mtcard:has-text("바다조업")').count()==2,'분야마다 따로 등록')
            # 영어
            G=await open_as(cka,1440,900,'mt','en');await G.wait_for_selector('.mtrow',timeout=20000)
            for v in ('up','body','acts'):
                await G.evaluate(f"__mt.mtGo('{v}')");await G.wait_for_timeout(900);await ko(G,'영어 '+v);await bad_layout(G,'영어 '+v)
            await G.evaluate("__mt.mtGo('up')");await G.wait_for_timeout(700);await G.locator('.mtrow').first.click();await G.wait_for_selector('.mtm');await G.wait_for_timeout(500);await ko(G,'영어 회의');await bad_layout(G,'영어 회의');await shot(G,'en');await G.click('#mtSide [data-mt="bnew"]');await G.wait_for_selector('.mted');await ko(G,'영어 등록');await bad_layout(G,'영어 등록')
            await M.evaluate("__mt.mtGo('body')");await M.wait_for_timeout(700);await bad_layout(M,'회의체 휴대폰');await M.click('#mtSide [data-mt="bnew"]');await M.wait_for_selector('.mted');await M.click('[data-mt="exadd"]');await bad_layout(M,'등록 휴대폰');await shot(M,'ed_m')
            # 3.162.0 지난 회의 기록 없음 → 사유를 적어 취소, 목록에 사유
            st,j,_=call('GET','mt/home',None,cka);bid=j['bodies'][0]['id'];yd=(datetime.date.fromisoformat(tdy)-datetime.timedelta(days=9)).isoformat()
            for z in (yd,(datetime.date.fromisoformat(yd)-datetime.timedelta(days=7)).isoformat()):st,j,_=call('POST','mt/new',{'body':bid,'d':z,'ttl':'(가상) 지난 회의'},cka);chk(st==200,'지난 회의 등록',j)
            await A.evaluate("__mt.mtGo('body')");await A.wait_for_timeout(900);chk('기록 없음 2' in await A.inner_text('#mtMain'),'회의체 카드에 기록 없음 건수')
            await A.evaluate(f"__mt.mtBody('{bid}')") if await A.evaluate("!!__mt.mtBody") else await A.click(f'[data-mt="body"][data-id="{bid}"]')
            await A.wait_for_selector('.mtnr');t=await A.inner_text('#mtMain');chk('지난 회의 2건' in t and await A.locator('[data-mt="skip"]').count()==2,'기록 없음 안내 · 취소 단추 2',t[:400]);await A.click('[data-mt="skip"] >> nth=0');await A.wait_for_selector('[data-f="why"]');await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);chk(await A.locator('[data-f="why"]').count()==1,'사유 없이는 취소되지 않음')
            await A.fill('[data-f="why"]','(가상) 조업사 일정으로 열지 않음');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1300);t=await A.inner_text('#mtMain');chk('사유 · (가상) 조업사 일정으로 열지 않음' in t and '지난 회의 1건' in t and await A.locator('[data-mt="skip"]').count()==1,'취소 사유가 목록에 보임',t[:500]);await bad_layout(A,'기록 없음');await shot(A,'none')
            for X,n in ((G,'영어'),(M,'휴대폰')):
                await X.evaluate("()=>{__mt.mtGo('body')}");await X.wait_for_timeout(800)
                if n=='휴대폰' and await X.locator('#cfmOk').count():await X.click('#cfmOk');await X.wait_for_timeout(800)
                if await X.locator(f'[data-mt="body"][data-id="{bid}"]').count():
                    await X.click(f'[data-mt="body"][data-id="{bid}"]');await X.wait_for_timeout(900);await bad_layout(X,n+' 기록 없음');await shot(X,'none_'+('en' if X is G else 'm'))
                    if X is G:await ko(X,'영어 기록 없음')
            await b.close()
        chk(not E,'화면 오류 없음',E[:4])
    finally:srv.terminate()
    print('\n== shot254:','모두 통과' if not bad else 'FAIL',bad);raise SystemExit(int(bool(bad)))
asyncio.run(main())
