# 3.46.2 B9 메신저 연결 — 「+ 기안」은 기안 화면 · 결재함 문서 「열기」는 결재 화면 · 「결재 화면」 단추
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8817;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'msg');await A.wait_for_selector('[data-act="apvnew"]',timeout=30000);t=await A.inner_text('[data-act="apvnew"]');chk('기안' in t,'메신저 단추 이름 「기안 작성」',t)
            await A.click('[data-act="apvnew"]');await A.wait_for_timeout(1500);g=await A.evaluate("!document.getElementById('pRq').hidden");chk(g,'「+ 기안」 → 기안 화면',g)
            await A.evaluate("go('msg')");await A.wait_for_timeout(800);await A.click('[data-act="vapv"]');await A.wait_for_selector('.aplist .aprow',timeout=15000);t0=await A.evaluate("document.querySelector('.aplist .aprow b').textContent")
            g=await A.evaluate("!!document.querySelector('.apgo [data-act=\"gowk\"]')");chk(g,'결재함에 「결재 화면」 단추',g)
            await A.click('.aplist .aprow');await A.wait_for_selector('.apdoc',timeout=15000);chk(True,'결재함 목록은 메신저 안에서 빠른 처리 창')
            await A.click('#apX');await A.wait_for_timeout(300);await A.click('.apgo [data-act="gowk"]');await A.wait_for_timeout(1500);g=await A.evaluate("!document.getElementById('pWk').hidden");chk(g,'「결재 화면에서 보기」 → 결재 화면',g)
            await A.evaluate("go('msg')");await A.wait_for_timeout(800);await A.click('#pgMsg .mgci[data-c^="a:"]');await A.wait_for_timeout(1500)
            n=await A.evaluate("document.querySelectorAll('.mgcard.k-apv [data-act=\"apvopen\"]').length")
            if n:
                d=await A.evaluate("document.querySelector('.mgcard.k-apv [data-act=\"apvopen\"]').dataset.doc");await A.click('.mgcard.k-apv [data-act="apvopen"]');await A.wait_for_selector('#gwPv .gwdoc h2,#gwPvM .gwdoc h2',timeout=15000);g=await A.evaluate("!document.getElementById('pWk').hidden");chk(g,'결재 알림 카드 「열기」 → 결재 화면에서 문서',[d,g])
            else: chk(False,'결재 알림 카드가 없음',n)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot160: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
