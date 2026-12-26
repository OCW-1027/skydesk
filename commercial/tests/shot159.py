# 3.46.2 E-HR 급여 작업 — 근태 마감 · 새 작업 · 계산 · 명세 조정 · 확정 요청 · 2인 확정(관리자) · 공개 · 공개된 지난달 작업 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8816;URL=f'http://localhost:{PORT}/'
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
            import datetime;d=datetime.date.today().replace(day=1)-datetime.timedelta(days=1);ym1=d.strftime('%Y-%m');d2=d.replace(day=1)-datetime.timedelta(days=1);ym2=d2.strftime('%Y-%m')
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("window.__gadm===true",timeout=60000);await A.evaluate("go('pay')");await A.wait_for_selector('#pyMain .gwrow',timeout=20000)
            r=await A.evaluate("({rows:[...document.querySelectorAll('#pyMain .gwrow')].map(x=>x.innerText.replace(/\\s+/g,' ')),tabs:[...document.querySelectorAll('#tabs button:not([hidden])')].map(x=>x.textContent)})")
            chk(len(r['rows'])>=1 and '공개' in r['rows'][0] and '급여' in r['tabs'],'급여 작업 목록: 시연 공개 작업 · 탭',r)
            await layout(A,'급여 목록 PC','#pPay')
            await A.click('#pyMain .gwrb');await A.wait_for_selector('.pytbl tbody tr');n=await A.evaluate("document.querySelectorAll('.pytbl tbody tr').length");chk(n>=100,'공개된 작업: 명세 100명 이상',n)
            await A.click('.pytbl [data-py="slip"]');await A.wait_for_selector('.myslip');t=await A.inner_text('.myslip');chk('국민연금' in t and '실지급' in t,'명세 상세',t[:100]);await A.click('[data-pyx="x"]')
            # 근태 마감 → 새 작업
            await A.click('#pySide [data-v="close"]');await A.wait_for_selector('#pyCm');await A.fill('#pyCm',ym2);await A.click('[data-py="close"]');await A.click('#cfmOk');await A.wait_for_timeout(2000)
            t=await A.inner_text('#pyMain');chk(ym2 in t and '마감' in t,'근태 마감',t[:200])
            await A.click('#pySide [data-v="new"]');await A.wait_for_selector('#pyNm');await A.fill('#pyNm',ym2);await A.click('[data-py="mk"]');await A.wait_for_selector('.pysteps',timeout=15000)
            await A.click('[data-py="calc"]');await A.click('#cfmOk');await A.wait_for_selector('.pytbl [data-py="slip"]',timeout=30000);n=await A.evaluate("document.querySelectorAll('.pytbl tbody tr').length");chk(n>=100,'계산: 명세 생성',n)
            await layout(A,'급여 작업 PC','#pPay')
            await A.click('.pytbl [data-py="slip"]');await A.wait_for_selector('.myslip [data-pyx="add"]');await A.click('.pyadj[data-k="extra"] [data-pyx="add"]');await A.fill('.pyadj[data-k="extra"] .pyl [data-n]','특별 상여');await A.fill('.pyadj[data-k="extra"] .pyl [data-a]','100000')
            await A.fill('.pyadj[data-k="extra"] .pyl [data-a]','10만원');await A.click('[data-pyx="save"]');await A.wait_for_timeout(800);t=await A.inner_text('#pySm');chk('숫자로 입력' in t,'W463-03 「10만원」은 저장하지 않고 안내',t)
            await A.fill('.pyadj[data-k="extra"] .pyl [data-a]','100,000')
            await A.click('[data-pyx="save"]');await A.wait_for_timeout(2500);t=await A.inner_text('.pytbl');chk('조정' in t,'명세 조정: 추가 지급 저장',t[:200])
            await A.click('[data-py="req"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('.pysteps li.cur');chk(t=='확정 요청','확정 요청',t)
            await A.click('[data-py="ok"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);await A.click('[data-py="open"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('.pysteps li.cur');chk(t=='공개','확정(제작사 계정) → 공개',t)
            await A.screenshot(path=os.path.join(HERE,'shot159_pc.png'),full_page=True)
            # W463-13 · 02: 새 작업 구분을 변경해도 달 · 비고 유지 → 정정 작업 → 대상자 추가 → 정정 저장
            await A.click('#pySide [data-v="new"]');await A.wait_for_selector('#pyNm');await A.fill('#pyNm',ym2);await A.fill('#pyNn','(시험) 정정');await A.click('[data-py="nk"][data-v="fix"]');await A.wait_for_timeout(200)
            r=await A.evaluate("[document.querySelector('#pyNm').value,document.querySelector('#pyNn').value]");chk(r==[ym2,'(시험) 정정'],'W463-13 구분을 변경해도 대상 달 · 비고 유지',r)
            await A.click('[data-py="mk"]');await A.wait_for_selector('[data-py="fadd"]',timeout=15000);await A.click('[data-py="fadd"]');await A.wait_for_selector('[data-py="fpick"]',timeout=15000);await A.click('[data-py="fpick"]')
            await A.wait_for_selector('.myslip [data-pyx="add"]');await A.click('.pyadj[data-k="extra"] [data-pyx="add"]');await A.fill('.pyadj[data-k="extra"] .pyl [data-n]','누락 수당');await A.fill('.pyadj[data-k="extra"] .pyl [data-a]','50,000');await A.fill('#pySn','(시험) 수당 누락 정정')
            await A.click('[data-pyx="save"]');await A.wait_for_timeout(2500);n=await A.evaluate("document.querySelectorAll('.pytbl [data-py=\"slip\"]').length");t=await A.inner_text('.pytbl');chk(n==1 and '50,000' in t,'W463-02 정정 작업: 대상자 추가 → 정정 줄 · 사유 저장 → 명세 1건',[n,t[:200]])
            M=await open_as(cka,390,844,'todo');await M.wait_for_function("window.__gadm===true",timeout=60000);await M.evaluate("go('pay')");await M.wait_for_selector('#pyMain .gwrow',timeout=20000);await layout(M,'급여 휴대폰','#pPay');await M.click('#pyMain .gwrb');await M.wait_for_selector('.pytbl');await layout(M,'급여 작업 휴대폰','#pPay')
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot159: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
