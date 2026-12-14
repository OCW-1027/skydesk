# 3.46.2 B7 사규 보강 — 보관함(확인 필요 · 작성 중 · 폐지 문서) · 요약 보기 · 분류 관리(등록 · 열람 · 작성 부서) · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8818;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'gd');await A.wait_for_selector('#gdList .gwrow',timeout=30000);await A.wait_for_timeout(800)
            s=await A.evaluate("[...document.querySelectorAll('#gdSide .gwnav button span')].map(x=>x.textContent)");chk(all(x in s for x in ['확인 필요','작성 중','폐지 문서','분류 관리']),'왼쪽: 보관함 3개 · 분류 관리(관리자)',s)
            await A.click('#gdList .gwrb');await A.wait_for_selector('#gdPv [data-gd="sum"]',timeout=15000);await A.click('#gdPv [data-gd="sum"]');await A.wait_for_selector('#gdPv .gdsum');n=await A.evaluate("document.querySelectorAll('#gdPv .gdsum li').length+document.querySelectorAll('#gdPv .gdsum p').length")
            chk(n>=2,'요약 보기: 조문 제목 · 첫 문장',n);await A.click('#gdPv [data-gd="sum"]');await A.wait_for_selector('#gdPv .gdbody')
            r=await A.evaluate("(()=>{const a=window.__gdSum({body:{b:[{t:'p',x:'제목 없이 시작하는 문단입니다. 둘째 문장은 빠져야 합니다.'}]}});const c=window.__gdSum({body:{b:[{t:'h2',x:'제1조 목적'},{x:[['굵은 글자',{b:1}],'로 시작. 다음 문장.']}]}});return {a,c,g:typeof window.cur}})()")
            chk('제목 없이 시작하는 문단입니다.' in r['a'] and '둘째' not in r['a'] and '제1조 목적' in r['c'] and '굵은 글자로 시작.' in r['c'] and '다음 문장' not in r['c'] and r['g']=='undefined','W472-12 요약 보기: 문단만 있는 문서 · 서식 글자 첫 문장(전역 변수 새지 않음)',r)
            for k,nm in [('ack','확인 필요'),('draft','작성 중'),('old','폐지 문서')]:
                await A.click(f'#gdSide [data-gd="box"][data-v="{k}"]');await A.wait_for_timeout(1000);t=await A.inner_text('#gdTtl');chk(t==nm,f'보관함 「{nm}」 열림',t)
            await A.click('#gdSide [data-gd="spadm"]');await A.wait_for_selector('.gdadm');n0=await A.evaluate("document.querySelectorAll('.gdadm .fmrow').length");await layout(A,'분류 관리 PC','#pGd')
            await A.click('[data-gd="spnew"]');await A.wait_for_selector('#gdSn');await A.fill('#gdSn','(시험) 객실 매뉴얼');await A.click('[data-gs="kind"][data-v="manual"]');await A.click('[data-gs="rall"][data-v="0"]');await A.click('[data-gs="rd"][data-v="객실승무1팀"]');await A.click('[data-gs="wd"][data-v="객실승무1팀"]')
            await A.mouse.click(5,5);await A.wait_for_timeout(200);g=await A.evaluate("!document.getElementById('mgDlg').hidden");chk(g,'분류 등록 창: 바깥을 눌러도 닫히지 않음',g)
            await A.click('[data-gs="go"]');await A.wait_for_timeout(2000);r=await A.evaluate("({n:document.querySelectorAll('.gdadm .fmrow').length,t:document.querySelector('.gdadm').innerText,side:[...document.querySelectorAll('#gdSide .gwnav button span')].map(x=>x.textContent)})")
            chk(r['n']==n0+1 and '객실승무1팀' in r['t'] and '(시험) 객실 매뉴얼' in r['side'],'분류 등록: 열람 · 작성 부서 · 왼쪽 목록에 추가',r)
            o0=await A.evaluate("[...document.querySelectorAll('.gdadm .fmnm b')].map(x=>x.textContent)");await A.locator('.gdadm [data-gd="spmv"][data-v="-1"]').last.click();await A.wait_for_timeout(2500);o1=await A.evaluate("[...document.querySelectorAll('.gdadm .fmnm b')].map(x=>x.textContent)")
            chk(len(o0)>=2 and o1[-2]==o0[-1] and o1[-1]==o0[-2],'W463-16 분류 순서: ▲로 마지막 분류를 한 칸 위로',[o0,o1])
            await A.screenshot(path=os.path.join(HERE,'shot161_pc.png'))
            M=await open_as(cka,390,844,'gd');await M.wait_for_selector('#gdList .gwrow',timeout=30000);await layout(M,'사규 휴대폰','#pGd')
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot161: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
