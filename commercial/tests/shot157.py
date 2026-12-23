# 3.46.1 E-HR 인사 관리 — 직원 목록 · 본부 칩 · 검색 · 인사 카드 저장 · 발령 등록(이동 즉시 반영 · 미래 예정 · 취소) · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8814;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("window.__gadm===true",timeout=60000);await A.evaluate("go('hrm')");await A.wait_for_selector('#hmRows .hmrow',timeout=20000)
            r=await A.evaluate("({n:document.querySelectorAll('#hmRows .hmrow').length,hq:[...document.querySelectorAll('#hmHq [data-hmo=hq]')].map(x=>x.dataset.v),tabs:[...document.querySelectorAll('#tabs button:not([hidden])')].map(x=>x.textContent)})")
            chk(r['n']>=120 and '정비본부' in r['hq'] and '인사 관리' in r['tabs'],'인사 관리: 직원 120명 이상 · 본부 칩 · 탭',r)
            await A.click('#hmHq [data-hmo="hq"][data-v="정비본부"]');n=await A.evaluate("document.querySelectorAll('#hmRows .hmrow').length");await A.click('#hmHq [data-hmo="ar"][data-v=""]');await A.fill('#hmQ','박지민');await A.wait_for_timeout(200);n2=await A.evaluate("document.querySelectorAll('#hmRows .hmrow').length")
            chk(0<n<40 and n2==1,'본부 칩 · 이름 검색',[n,n2])
            await A.click('#hmRows .hmrow');await A.wait_for_selector('#hmCard .hmcard');await layout(A,'인사 카드 PC','#pHrm')
            await A.fill('#hmEno','VD9999');await A.click('[data-hm="esave"]');await A.wait_for_timeout(1500);st,j,_=call('GET','hr/list',None,cka);P=next(x for x in j['rows'] if x['nm']=='박지민');chk(P['eno']=='VD9999','인사 카드 저장(사번)',P['eno'])
            await A.click('[data-hm="mk"][data-v="promo"]');await A.fill('#hmMttl','대리');await A.fill('#hmMdept','영업기');await A.wait_for_selector('#hmDp [data-hm="dp"]');await A.click('#hmDp [data-hm="dp"][data-v="영업기획팀"]');await A.click('[data-hm="mgo"]');await A.wait_for_timeout(1800)
            t=await A.inner_text('#hmCard');chk('대리' in t and '승진' in t,'승진 발령: 바로 반영 · 이력',t[:200])
            await A.click('[data-hm="mk"][data-v="out"]');await A.wait_for_timeout(200);chk(await A.locator('.hmsso').count()==0 and '퇴직일부터 로그인' in await A.inner_text('#hmCard'),'통합 로그인이 꺼진 사이트: 회사 계정 안내 없음')
            await A.click('[data-hm="mk"][data-v="move"]');import datetime;fd=(datetime.date.today()+datetime.timedelta(days=40)).isoformat();await A.fill('#hmMd',fd);await A.fill('#hmMdept','재무팀');await A.click('[data-hm="mgo"]');await A.wait_for_timeout(1800);t=await A.inner_text('#hmCard')
            chk('예정' in t and '재무팀' in t,'미래 효력일 발령: 예정으로 등록',t[:300])
            await A.click('[data-hm="mdel"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('#hmCard');chk(fd not in t,'예정 발령 취소',t[:200])
            await A.screenshot(path=os.path.join(HERE,'shot157_pc.png'),full_page=True)
            M=await open_as(cka,390,844,'todo');await M.wait_for_function("window.__gadm===true",timeout=60000);await M.evaluate("go('hrm')");await M.wait_for_selector('#hmRows .hmrow',timeout=20000);await M.click('#hmRows .hmrow');await M.wait_for_selector('#hmCard .hmcard');await layout(M,'인사 관리 휴대폰','#pHrm')
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot157: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
