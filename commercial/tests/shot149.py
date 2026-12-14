# 3.46.0 권한 관리 — 전사원 기본 + 본부 · 부서 · 개인 추가 · 미리 보기 · 사람별 실제 권한
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8806;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'acl');await A.wait_for_function("window.__gadm===true",timeout=30000);await A.evaluate("go('acl')");await A.wait_for_function("document.querySelector('#acMain .acbase')",timeout=30000)
            r=await A.evaluate("({tab:!!document.querySelector('#tabs [data-tab=acl]:not([hidden])'),side:[...document.querySelectorAll('#acSide .gwnav button span')].map(x=>x.textContent),bars:document.querySelectorAll('.acbar').length})")
            chk(r['tab'] and '그룹웨어' in r['side'] and '사람별 실제 권한' in r['side'] and r['bars']>=4,'권한 관리: 관리자에게만 탭 · 시스템 12개 · 사람별 보기 · 미리 보기(본부별 막대)',r)
            await A.click('#acSide [data-v="doc"]');await A.wait_for_timeout(300);await A.click('#acBl [data-v="2"]');await A.click('#acBs [data-v="all"]');await A.click('[data-ac="base"]');await A.click('#cfmOk');await A.wait_for_timeout(1500)
            p=await A.evaluate("[...document.querySelectorAll('.acbt i')].map(x=>x.title)");chk(any(t.startswith('조회') for t in p),'전사원 기본 「조회(전사)」 저장 → 미리 보기에 조회 인원 표시',p[:6])
            await A.click('[data-ac="add"][data-v="h"]');await A.wait_for_selector('#acTg');await A.click('#acTg [data-v="운항본부"]');await A.click('#acLv [data-v="3"]');await A.click('#acSc [data-v="hq"]');await A.click('[data-acd="go"]');await A.wait_for_timeout(1500)
            t=await A.inner_text('.actbl');chk('운항본부' in t and '편집' in t and '소속 본부' in t,'본부 추가: 운항본부 편집(소속 본부) → 추가 권한 표',t[:200])
            await A.fill('#acPq','배수연');await A.wait_for_timeout(300);w=await A.inner_text('.acwho');chk('편집' in w and '본부' in w and '전사원' in w,'사람 검색: 실제 권한(편집)과 근거(본부 · 전사원)',w)
            await A.click('[data-ac="add"][data-v="u"]');await A.wait_for_selector('.ctpick');await A.click('[data-acd="go"]');m=await A.inner_text('#acDm');chk('대상' in m,'대상 없이 추가하면 안내',m);await A.click('[data-acd="x"]')
            await A.click('#acSide [data-v="user"]');await A.wait_for_selector('#acQ');await A.fill('#acQ','배수연');await A.wait_for_timeout(200);await A.click('.acup');await A.wait_for_timeout(300);u=await A.inner_text('.acur')
            chk('사규 · 매뉴얼' in u and '편집' in u,'사람별 보기: 시스템별 실제 권한 · 근거',u[:300])
            await layout(A,'권한 관리 PC','#pAcl');await A.screenshot(path=os.path.join(HERE,'shot149_pc.png'),full_page=True)
            r=await A.evaluate("document.querySelector('.actbl tbody tr [data-ac=del]')?1:0")
            await A.click('#acSide [data-v="doc"]');await A.wait_for_timeout(300);await A.click('.actbl [data-ac="del"]');await A.click('#cfmOk');await A.wait_for_timeout(1500);t=await A.inner_text('.actbl');chk('운항본부' not in t and '류나래' in t,'추가 권한 삭제(운항본부 줄) · 다른 줄은 그대로',t[-200:])
            M=await open_as(cka,390,844,'acl');await M.wait_for_function("window.__gadm===true",timeout=30000);await M.evaluate("go('acl')");await M.wait_for_function("document.querySelector('#acMain .acbase')",timeout=30000);await layout(M,'권한 관리 휴대폰','#pAcl')
            st,j,_=call('POST','admin/users',{'lid':'emp1','nm':'일반 직원','dept':'영업기획팀','role':'E'},cka)
            chk(not E,'화면 오류 없음',E)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot149: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
