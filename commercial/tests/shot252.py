# 3.158.0 직인 대장 화면: 등록 · 날인 처리 · 직접 기재 · 취소 · 날인 안 함 · 인쇄 · CSV · 책임자 화면 · 휴대폰 · 영어
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64
from playwright.async_api import async_playwright
SIGP=re.search(r"'([^']+)'",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sig_png.mjs')).read())[1]
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8871;URL=f'http://localhost:{PORT}/'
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
            async def shot(pg,n):await pg.screenshot(path=os.path.join(HERE,f'shot252_{n}.png'))
            async def sig(pg):
                await pg.wait_for_selector('#sgpPad');bb=await (await pg.query_selector('#sgpPad')).bounding_box();await pg.mouse.move(bb['x']+60,bb['y']+80);await pg.mouse.down()
                for k in range(20):await pg.mouse.move(bb['x']+60+k*8,bb['y']+(60 if k%4<2 else 110))
                await pg.mouse.up();await pg.click('#sgpOk')
            call('POST','cert/co',{'co_nm':'(시연) 벨라에어','co_ceo':'한가람','co_addr':'가상시 하늘로 1','co_tel':''},cka)
            def user(lid,nm,dept):
                st,j,_=call('POST','admin/users',{'lid':lid,'nm':nm,'dept':dept,'role':'E'},cka);tmp=j['tmp'];uid=j['id'];st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];st,j,c2=call('POST','pw',{'old':tmp,'pw':'New-pass-2026'},ck);return uid,(c2 or c).split(';')[0]
            U1,K1=user('e1','윤새봄','영업기획팀');U2,K2=user('e2','차이든','영업기획팀')
            A=await open_as(cka,1440,900,'ct');await A.wait_for_function("window.__slLv===2",timeout=20000);await A.wait_for_selector('#ctSide [data-v="slr"]',timeout=20000)
            S=await A.inner_text('#ctSide');chk('직인 사용대장' in S and '직인 등록대장' in S,'왼쪽 메뉴에 직인 대장',S)
            await A.click('#ctSide [data-v="slr"]');await A.wait_for_selector('.sxauto');await A.click('[data-hs="slset"]');await sig(A);await A.wait_for_selector('.sxcard img');chk('전자 문서용' in await A.inner_text('.sxcard'),'전자 문서용 직인 등록')
            async def reg(nm,kind,who,loc):
                await A.click('[data-sx="snew"]');await A.wait_for_selector('.sxf');await A.fill('[data-f="nm"]',nm);await A.click(f'[data-kind="{kind}"]');await A.fill('[data-f="loc"]',loc);await A.fill('.sxkp .mgpq',who);await A.wait_for_timeout(200);await A.locator('.sxkp .mgpp:visible').first.click()
                if kind=='corp':await shot(A,'regdlg');await bad_layout(A,'등록 창')
                await A.click('[data-ctd="go"]');await A.wait_for_timeout(900)
            await reg('법인 인감','corp','윤새봄','총무팀 금고');await reg('사용 인감 1호','use','윤새봄','총무팀 금고');await A.wait_for_timeout(300)
            t=await A.inner_text('#ctMain');chk(await A.locator('.sxcard').count()==3 and '윤새봄' in t and '총무팀 금고' in t and '인영 없음' in t,'등록대장에 세 개',t);await A.locator('[data-sx="simg"]').first.click();await sig(A);await A.wait_for_timeout(900);chk(await A.locator('.sxcard img').count()==2,'인영을 나중에 등록');await shot(A,'reg');await bad_layout(A,'등록대장')
            # 신청 → 결재 → 날인
            def req(ck,ttl,doc,kind,n):
                st,j,_=call('POST','apv/docs',{'form':'f_seal','ttl':ttl,'body':{'kind':kind,'doc':doc,'n':n,'body':{'b':[{'t':'p','x':['거래처 제출']}]}},'line':[{'kind':'apv','uids':[AD]}]},ck)
                if st!=200:print('상신',st,j);return None
                for _ in range(6):
                    st,d,_x=call('GET','apv/docs/'+j['id'],None,cka)
                    if d.get('doc',d).get('st')=='done':break
                    st,a,_x=call('POST','apv/docs/'+j['id']+'/act',{'act':'ok','memo':''},cka)
                    if st!=200:print('결재',st,a);break
                return j['id']
            st,me,_=call('GET','me',None,cka);AD=me['me']['id']
            q1=req(K2,'인감 사용 신청','(가상) 항공기 리스 계약서','법인 인감',2);q2=req(K2,'인감 사용 신청','(가상) 견적서','사용 인감',1);q3=req(K2,'인감 사용 신청','(가상) 입찰 참가 신청서','법인 인감',1)
            st,w,_=call('GET','sl/wait',None,cka);chk(st==200 and len(w['rows'])==3,'결재가 끝난 신청 세 건이 대기',w)
            # 책임자(휴대폰)
            M=await open_as(K1,390,844,'ct');await M.wait_for_function("window.__slLv===1",timeout=20000);await M.evaluate("__hs.hsGo('slu')");await M.wait_for_selector('.sxreq');t=await M.inner_text('#ctMain');chk('리스 계약서' in t and '차이든' in t,'책임자에게 날인할 신청',t[:400]);await bad_layout(M,'사용대장 휴대폰');await shot(M,'wait_m')
            await M.locator('.sxreq:has-text("리스") [data-sx="stamp"]').click();await M.wait_for_selector('.sxf');chk(await M.get_attribute('[data-seal]','aria-pressed')=='true' and await M.input_value('[data-f="qty"]')=='2','신청한 종류의 직인 · 부수가 채워짐');await M.fill('[data-f="dest"]','(가상) 하늘리스');await shot(M,'stamp_m');await M.click('[data-ctd="go"]');await M.wait_for_timeout(1000)
            t=await M.inner_text('.sxtb');chk('-0001' in t and '하늘리스' in t and '법인 인감' in t and await M.locator('.sxreq').count()==2,'기재되고 대기에서 빠짐',t);await M.evaluate("document.querySelectorAll('#toastBox>*').forEach(x=>x.remove());document.querySelector('.sxtb').scrollIntoView({block:'center'})");await shot(M,'log_m');await bad_layout(M,'사용대장 휴대폰(기재 뒤)')
            await M.evaluate("__hs.hsGo('slr')");await M.wait_for_selector('.sxcard');chk(await M.locator('.sxcard').count()==2 and not await M.locator('[data-sx="soff"]').count(),'책임자: 맡은 직인만 · 고치는 단추 없음');await bad_layout(M,'등록대장 휴대폰');await shot(M,'reg_m')
            # 직원 서명 문서 → 자동 기재
            st,T,_=call('GET','hs/tpl/d_emp',None,cka);V={k:'값' for k in T['tpl']['vars']};st,j,_=call('POST','hs/send',{'bt':'batch0000001','tpl':'d_emp','rev':T['tpl']['rev'],'rows':[{'uid':U1,'v':V},{'uid':U2,'v':V}]},cka);chk(st==200 and j['n']==2,'근로계약서 두 명에게',j)
            await A.click('#ctSide [data-v="slu"]');await A.wait_for_selector('.sxtb');t=await A.inner_text('.sxtb');chk('근로계약서' in t and '전자 문서' in t and '윤새봄' not in t.split('근로계약서')[1][:60] and await A.locator('.sxtb tbody tr').count()==3,'전자 문서 두 줄 자동 기재',t)
            await A.locator('.sxreq:has-text("입찰") [data-sx="skip"]').click();await A.wait_for_selector('[data-f="why"]');await A.click('[data-ctd="go"]');await A.wait_for_timeout(200);chk('사유' in await A.inner_text('#ctDm'),'사유 없이 저장 안 됨');await A.fill('[data-f="why"]','입찰 취소');await A.click('[data-ctd="go"]');await A.wait_for_timeout(900);chk(await A.locator('.sxreq').count()==1,'날인 안 함으로 정리')
            await A.click('[data-sx="new"]');await A.wait_for_selector('.sxf');await A.fill('[data-f="ttl"]','(가상) 사업자등록증 사본');await A.click('[data-seal] >> nth=0');await A.fill('[data-f="dest"]','(가상) 공항 출입증 사무소');await A.fill('[data-f="memo"]','당일 현장 제출');await shot(A,'new');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1000)
            await A.locator('.sxtb tr:has-text("사업자등록증") [data-sx="void"]').click();await A.fill('[data-f="why"]','문서 교체');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1000);r=A.locator('.sxtb tr:has-text("사업자등록증")');t=await r.inner_text();chk('취소' in t and '문서 교체' in t and '-0004' in t,'취소해도 줄과 번호는 남음',t);await shot(A,'log');await bad_layout(A,'사용대장')
            for v,n in (('e',2),('p',2),('void',1),('skip',1),('',4)):
                await A.click(f'[data-sx="k"][data-v="{v}"]');await A.wait_for_timeout(600);c=await A.locator('.sxtb tbody tr').count();chk(c==n,f'구분 {v or "전체"}: {n}건',c)
            await A.fill('#sxQ','하늘리스');await A.wait_for_timeout(900);chk(await A.locator('.sxtb tbody tr').count()==1 and await A.evaluate("document.activeElement.id")=='sxQ','검색 · 입력 칸 유지');await A.fill('#sxQ','');await A.wait_for_timeout(900)
            async with A.expect_download() as dl:await A.click('[data-sx="csv"]')
            f=await (await dl.value).path();tx=open(f,encoding='utf-8-sig').read();chk('직인' in tx.split('\n')[0] and '하늘리스' in tx and '문서 교체' in tx and len(tx.strip().split('\n'))==5,'CSV',tx[:400])
            await A.click('[data-sx="print"]');await A.wait_for_selector('.sxpr');chk(await A.locator('.sxpr tbody tr').count()==4,'인쇄 미리 보기');await shot(A,'print');await A.click('#slPX, #sxPX');await A.wait_for_timeout(200)
            await A.locator('.sxtb [data-sx="open"]').first.click();await A.wait_for_selector('.ctdoc');await A.click('[data-ct="back"]');await A.wait_for_selector('.sxtb');chk(True,'문서를 열었다가 대장으로 돌아옴')
            await A.click('#ctSide [data-v="slr"]');await A.wait_for_selector('.sxcard');await A.locator('.sxcard:has-text("사용 인감 1호") [data-sx="soff"]').click();await A.fill('[data-f="why"]','훼손');await A.click('[data-ctd="go"]');await A.wait_for_selector('.sxoff');chk('훼손' in await A.inner_text('.sxoff'),'폐기 이력');await A.locator('.sxcard:has-text("전자 문서용") [data-hs="slset"]').click()
            await A.wait_for_selector('#sgpPad');bb=await (await A.query_selector('#sgpPad')).bounding_box();await A.mouse.move(bb['x']+40,bb['y']+40);await A.mouse.down();[await A.mouse.move(bb['x']+40+i*9,bb['y']+(40 if i%2 else 120)) for i in range(14)];await A.mouse.up();await A.click('#sgpOk');await A.wait_for_timeout(1100);t=await A.inner_text('.sxoff');chk('새 직인으로 교체' in t,'직인을 바꾸면 쓰던 것은 폐기로',t);await A.locator('.sxoff [data-sx="sview"]').first.click();await A.wait_for_selector('.sxv img');await A.evaluate("document.getElementById('mgDlg').hidden=true");await shot(A,'reg2')
            # 권한 없음 · 영어
            N=await open_as(K2,1440,900,'ct');await N.wait_for_timeout(2500);chk(not await N.locator('#ctSide [data-v="slu"]').count(),'일반 직원에게는 메뉴가 없음')
            G=await open_as(cka,1440,900,'ct','en');await G.wait_for_function("window.__slLv===2",timeout=20000)
            for v in ('slu','slr'):
                await G.evaluate(f"__hs.hsGo('{v}')");await G.wait_for_timeout(1000);await ko(G,'영어 '+v);await bad_layout(G,'영어 '+v);await shot(G,'en_'+v)
            await G.evaluate("__hs.hsGo('slu')");await G.wait_for_timeout(800);await G.click('[data-sx="new"]');await G.wait_for_selector('.sxf');await ko(G,'영어 기재 창','#mgDlg');await G.evaluate("document.getElementById('mgDlg').hidden=true")
            await b.close()
        chk(not E,'화면 오류 없음',E[:4])
    finally:srv.terminate()
    print('\n== shot252:','모두 통과' if not bad else 'FAIL',bad);raise SystemExit(int(bool(bad)))
asyncio.run(main())
