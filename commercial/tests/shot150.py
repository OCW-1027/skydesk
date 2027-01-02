# 3.46.0 새 창 — 그룹웨어 화면을 새 창으로 열면 그 화면 · 보던 문서가 그대로(첫 화면으로 가지 않음)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8807;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'ct');await A.wait_for_selector('#ctMain .ctrb',timeout=20000)
            await A.click('#ctSide [data-v="all"]');await A.wait_for_timeout(900);await A.click('#ctMain .ctrb:has-text("지상조업")');await A.wait_for_selector('.ctdoc')
            async with A.context.expect_page() as pi:
                await A.click('#popBtn')
            P=await pi.value;P.on('pageerror',lambda e:E.append('pop:'+str(e)));await P.wait_for_selector('#pCt:not([hidden]) .ctdoc',timeout=30000)
            r=await P.evaluate("({t:document.title,h:document.querySelector('.ctdoc h3').textContent,bar:document.querySelector('.popbar b').textContent,todo:!document.getElementById('pTodo').hidden})")
            chk('계약' in r['t'] and '지상조업' in r['h'] and r['bar']=='계약' and not r['todo'],'계약 상세를 보다가 새 창 → 새 창에 같은 계약 상세(첫 화면이 아님)',r)
            # 원래 창에서 다른 계약을 보다가 다시 새 창 → 이미 열린 새 창이 그 계약으로 변경됨
            await A.click('[data-ct="back"]');await A.wait_for_timeout(800);await A.click('#ctMain .ctrb:has-text("광고 대행")');await A.wait_for_selector('.ctdoc');await A.click('#popBtn');await P.wait_for_function("document.querySelector('.ctdoc h3')&&document.querySelector('.ctdoc h3').textContent.includes('광고 대행')",timeout=15000)
            chk(True,'이미 열린 새 창은 지금 보고 있는 계약으로 변경됨')
            # 결재: 결재 완료함을 보다가 새 창
            await A.evaluate("go('wk')");await A.wait_for_timeout(800);await A.click('.gwnav [data-box="done"]');await A.wait_for_timeout(1000)
            async with A.context.expect_page() as pi2:
                await A.click('#popBtn')
            Q=await pi2.value;await Q.wait_for_function("document.getElementById('gwTtl')&&!document.getElementById('pWk').hidden&&document.querySelector('.gwnav [aria-current=true]')",timeout=30000);await Q.wait_for_timeout(800)
            q=await Q.evaluate("({ttl:document.getElementById('gwTtl').textContent,cur:document.querySelector('.gwnav [aria-current=true]').textContent})")
            chk('결재 완료' in q['ttl'],'결재 화면(결재 완료함)을 보다가 새 창 → 같은 문서함',q)
            # 조직도 · 사규도 첫 화면으로 가지 않음
            await A.evaluate("go('og')");await A.wait_for_timeout(1200)
            async with A.context.expect_page() as pi3:
                await A.click('#popBtn')
            O=await pi3.value;await O.wait_for_selector('#pOg:not([hidden]) .ogstage',timeout=30000);chk(True,'조직도 → 새 창에 조직도')
            chk(not E,'화면 오류 없음',E)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot150: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
