# 3.46.0 그룹웨어 · 계약 화면 — 처리할 계약 · 서명(비밀번호 · 이름) · 대장 · 만료 임박 · 지문 대조 · 수정 · 발송 · 등록
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8804;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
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
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'ct');await A.wait_for_selector('#ctMain .gwrows',timeout=20000)
            r=await A.evaluate("({side:[...document.querySelectorAll('#ctSide .gwnav button span')].map(x=>x.textContent),rows:[...document.querySelectorAll('#ctMain .ctrb')].map(x=>x.innerText.replace(/\\s+/g,' ')),tab:!!document.querySelector('#tabs [data-tab=ct]:not([hidden])')})")
            chk(r['tab'] and r['side'][:5]==['처리할 계약','내 계약','참여 계약','계약 대장','만료 임박'] and '거래처' in r['side'] and len(r['rows'])==1 and '광고 대행' in r['rows'][0] and '서명' in r['rows'][0],'처리할 계약: 내 서명 차례인 계약 1건 · 왼쪽 5개 함',r)
            await A.click('#ctMain .ctrb');await A.wait_for_selector('.ctdoc');t=await A.inner_text('#ctMain')
            chk('내용 지문' in t and '검토 완료' in t and '처리 중' in t and '서명' in t and '반려' in t and '3,500' in t,'상세: 계약 정보 · 처리 순서(검토 완료 → 내 서명 차례) · 지문 · 서명/반려 단추',t[:300])
            await A.click('button.sgb-s');await A.wait_for_selector('#sgpPad');pb=await (await A.query_selector('#sgpPad')).bounding_box();await A.mouse.move(pb['x']+80,pb['y']+90);await A.mouse.down()
            for k in range(20):await A.mouse.move(pb['x']+80+k*9,pb['y']+(70 if k%4<2 else 120))
            await A.mouse.up();await A.click('#sgpOk');await A.wait_for_selector('.ctsgpv img');await A.click('[data-ctd="go"]');await A.wait_for_timeout(200);chk('비밀번호' in await A.inner_text('#ctDm'),'서명: 비밀번호를 넣지 않으면 진행되지 않음');await A.fill('#ctPw','wrong-pass');await A.click('[data-ctd="go"]');await A.wait_for_timeout(800);m=await A.inner_text('#ctDm')
            chk('비밀번호' in m,'서명: 비밀번호가 틀리면 서명되지 않음',m)
            await A.fill('#ctPw','Garrula-2026')
            await A.click('[data-ctd="go"]');await A.wait_for_timeout(1500);chk(await A.locator('.ctpaper .sgb-s img').count()==1,'계약서 서명란에 서명이 보임')
            r=await A.evaluate("({dlg:!document.getElementById('mgDlg').hidden,ok:[...document.querySelectorAll('.ctsteps li.s-ok')].length,sig:document.querySelector('.ctsig')?document.querySelector('.ctsig').textContent:''})")
            chk(not r['dlg'] and r['ok']==2 and '오창우' in r['sig'],'서명 완료: 2단계 완료 · 서명 정보(이름 · 지문) 표시',r)
            await A.click('[data-ct="back"]');await A.wait_for_timeout(800);n=await A.evaluate("document.querySelectorAll('#ctMain .ctrb').length");chk(n==0,'서명 후 처리할 계약에서 빠짐',n)
            # 계약 대장 · 만료 임박 · 대조
            await A.click('#ctSide [data-v="all"]');await A.wait_for_timeout(900);n0=await A.evaluate("document.querySelectorAll('#ctMain .ctrb').length")
            await A.click('[data-ct="st"][data-v="done"]');await A.wait_for_timeout(900);r=await A.evaluate("[...document.querySelectorAll('#ctMain .ctrb')].map(x=>x.innerText.replace(/\\s+/g,' '))")
            chk(n0>=3 and len(r)==1 and '지상조업' in r[0],'계약 대장: 상태 칩(체결 완료)으로 걸러짐',[n0,r])
            await A.click('#ctSide [data-v="exp"]');await A.wait_for_timeout(900);r=await A.evaluate("[...document.querySelectorAll('#ctMain .ctrb')].map(x=>x.innerText.replace(/\\s+/g,' '))");chk(len(r)==1 and '지상조업' in r[0],'만료 임박: 종료일이 가까운 체결 계약',r)
            await A.click('#ctMain .ctrb');await A.wait_for_selector('[data-ct="verify"]');await A.click('[data-ct="verify"]');await A.wait_for_timeout(900);m=await A.inner_text('.cthash');chk('일치합니다' in m and await A.is_visible('[data-ct="print"]'),'지문 대조: 현재 내용과 일치 · 완료 확인서 인쇄 단추',m)
            # 내 계약: 작성 중 → 수정(참조 추가) → 발송
            await A.click('#ctSide [data-v="mine"]');await A.wait_for_timeout(900);await A.click('#ctMain .ctrb:has-text("라운지")');await A.wait_for_selector('[data-ct="edit"]')
            await A.click('[data-ct="edit"]');await A.wait_for_selector('#ctEt');await A.fill('#ctEp','(가상) 한국공항운영 주식회사');await A.click('[data-ct="pick"][data-v="cc"]');await A.wait_for_selector('.ctpick')
            await A.click('.ctpick .mgpp:has-text("류나래")');await A.click('.ctpick [data-ctd="go"]');await A.wait_for_timeout(200);await A.click('[data-ct="esave"]');await A.wait_for_selector('.ctdoc',timeout=15000);t=await A.inner_text('#ctMain')
            chk('주식회사' in t and '류나래' in t,'수정: 상대방 · 참조 반영 후 상세로',t[:200])
            await A.click('[data-ct="send"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('#ctMain');chk('진행 중' in t and 'CT-' in t and not await A.is_visible('[data-ct="edit"]'),'발송: 계약 번호 · 진행 중 · 수정 불가',t[:200])
            # 새 계약 등록
            await A.click('#ctSide [data-ct="new"]');await A.wait_for_selector('#ctEt');await A.click('[data-ct="esave"]');m=await A.inner_text('#ctEm');chk('계약명' in m,'필수 항목 없이 저장하면 안내',m)
            await A.fill('#ctEt','(가상) 기내식 공급 계약');await A.click('[data-cte="kind"] [data-v="sup"]');await A.fill('#ctEp','(가상) 하늘케이터링');await A.fill('#ctEa','120,000,000');await A.click('[data-cte="ccy"] [data-v="JPY"]')
            await A.click('[data-ct="pick"][data-v="step"]');await A.wait_for_selector('.ctpick');await A.click('.ctpick .mgpp:has-text("권태호")');await A.click('.ctpick .mgpp:has-text("한도윤")');await A.click('.ctpick [data-ctd="go"]');await A.wait_for_timeout(200)
            await A.click('.ctesteps li:first-child [data-v="rev"]');await A.click('#ctMain .sedarea');await A.keyboard.type('제1조(목적) 기내식 공급 조건을 정한다.');await A.mouse.click(8,450);await A.wait_for_timeout(200)
            g=await A.evaluate("!!document.getElementById('ctEt')");chk(g,'입력 중인 등록 화면은 바깥을 눌러도 그대로(창이 아닌 화면)',g)
            await layout(A,'계약 등록 PC','#pCt');await A.click('[data-ct="esave"]');await A.wait_for_selector('.ctdoc',timeout=15000);t=await A.inner_text('#ctMain')
            chk('기내식' in t and 'JPY' in t and '120,000,000' in t and '공급' in t and '제1조' in t and '권태호' in t and '검토' in t,'새 계약 등록: 종류 · 금액 · 통화 · 처리 순서 · 본문 저장',t[:400])
            await layout(A,'계약 상세 PC','#pCt');await A.screenshot(path=os.path.join(HERE,'shot148_pc.png'),full_page=True)
            M=await open_as(cka,390,844,'ct');await M.wait_for_selector('#ctMain',timeout=20000);await M.wait_for_timeout(800);await layout(M,'계약 휴대폰','#pCt');await M.click('#ctSide [data-v="all"]');await M.wait_for_timeout(900);await M.click('#ctMain .ctrb');await M.wait_for_selector('.ctdoc');await layout(M,'계약 상세 휴대폰','#pCt')
            chk(not E,'화면 오류 없음',E)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot148: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
