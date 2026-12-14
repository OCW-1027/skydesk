# 3.46.1 결재 보강 — 일괄 승인 · 결재 문서 새 창 · 담당 수신함 · 결재선 지정 창(조직도 나무 + 결재 · 합의 · 참조)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8808;URL=f'http://localhost:{PORT}/'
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
            # 결재선 지정 창
            A=await open_as(cka,1440,900,'rq');await A.wait_for_function("window.__g.GS.depts.length");await A.wait_for_selector('#rqMain .rqcard',timeout=30000)
            await A.click('#rqMain .rqcard:has-text("기안문")');await A.wait_for_selector('#rqT');await A.fill('#rqT','(시험) 결재선 직접 지정');await A.click('#rqMain .rqed');await A.keyboard.type('결재선 지정 창 시험 본문입니다.');await A.wait_for_timeout(800)
            await A.click('[data-rq="lineEd"]');await A.wait_for_selector('.aldlg');r=await A.evaluate("({hq:[...document.querySelectorAll('.alnode.hq>.altg')].map(x=>x.innerText.trim()),open:document.querySelectorAll('.alnode.hq>.altg[aria-expanded=true]').length,line:document.querySelectorAll('.alline li').length})")
            chk(len(r['hq'])>=6 and r['open']==1 and r['line']>=1,'결재선 지정 창: 본부별 조직도 나무(내 본부 펼침) · 현재 결재선이 오른쪽에',r)
            await layout(A,'결재선 지정 창 PC','#mgDlg')
            await A.fill('#alQ','조민재');await A.wait_for_timeout(300);await A.click('.altree [data-al="add"][data-k="apv"]');await A.fill('#alQ','배수연');await A.wait_for_timeout(300);await A.click('.altree [data-al="add"][data-k="agr"]')
            await A.fill('#alQ','류나래');await A.wait_for_timeout(300);await A.click('.altree [data-al="add"][data-k="ref"]');await A.fill('#alQ','');await A.wait_for_timeout(200)
            r=await A.evaluate("[...document.querySelectorAll('.alline li')].map(x=>x.querySelector('.aln').textContent+' '+x.querySelector('.alpt b').textContent)");chk(r[-1]=='참조 류나래' and any('조민재' in x for x in r) and any('배수연' in x for x in r),'사람 추가: 결재 · 합의는 순번, 참조는 맨 뒤',r)
            i=r.index(next(x for x in r if '배수연' in x));await A.click(f'.alline [data-al="up"][data-i="{i}"]');await A.wait_for_timeout(150);r2=await A.evaluate("[...document.querySelectorAll('.alline li .alpt b')].map(x=>x.textContent)");chk(r2.index('배수연')==i-1,'▲ 순서 바꾸기',r2)
            await A.mouse.click(5,5);await A.wait_for_timeout(200);g=await A.evaluate("!document.getElementById('mgDlg').hidden");chk(g,'결재선 지정 창: 바깥을 눌러도 닫히지 않음',g)
            await A.click('[data-al="ok"]');await A.wait_for_timeout(300);t=await A.inner_text('#rqL');chk('직접 지정' in t and '조민재' in t and '배수연' in t and '류나래' in t,'적용: 기안 화면 결재선이 「직접 지정」으로',t)
            await A.click('#rqMain [data-rq="go"]');await A.wait_for_timeout(1500);st,j,_=call('GET','apv/docs?box=mine',None,cka);D=[d for d in j.get('docs',[]) if d['ttl']=='(시험) 결재선 직접 지정']
            ok=False
            if D:
                st,dd,_=call('GET','apv/docs/'+D[0]['id'],None,cka);S=dd['doc']['steps'];ks=[(s['kind'],[a['uid'] for a in s['acts']]) for s in S];ok=ks[-1][0]=='ref' and len(S)>=3
            chk(ok,'상신: 지정한 결재선 그대로 저장(참조 단계 맨 뒤)',ks if D else j)
            # 일괄 승인 · 새 창 · 담당 수신함
            await A.evaluate("go('wk')");await A.wait_for_timeout(1500);await A.click('#gwSide [data-box="apv"]');await A.wait_for_selector('#gwList .gwrow.ck',timeout=15000)
            n0=await A.evaluate("document.querySelectorAll('#gwList .gwrow.ck').length");side=await A.evaluate("[...document.querySelectorAll('#gwSide .gwnav button span')].map(x=>x.textContent)")
            chk(n0>=1 and '담당 수신함' in side,'결재 대기: 고르기 칸 · 왼쪽에 담당 수신함',[n0,side])
            await A.click('#gwList .gwrow.ck .gwrb');await A.wait_for_selector('#gwPv [data-gw="win"]',timeout=10000)
            async with A.context.expect_page() as pi:await A.click('#gwPv [data-gw="win"]')
            W=await pi.value;await W.wait_for_function("window.__g&&window.__g.GS&&window.__g.GS.on",timeout=120000);await W.wait_for_selector('.gwdoc h2',timeout=30000);t=await W.inner_text('.gwdoc h2');t0=await A.inner_text('#gwPv .gwdoc h2')
            chk(t==t0,'새 창: 같은 결재 문서가 새 창에 열림',[t,t0]);await W.close()
            await A.check('#gwChkAll');await A.wait_for_timeout(200);bt=await A.inner_text('[data-gw="bulk"]');chk(f'{n0}건' in bt,'전체 선택 → 일괄 승인 단추에 건수',bt)
            await A.click('[data-gw="bulk"]');await A.wait_for_selector('#cfm:not([hidden])');await A.click('#cfmOk');await A.wait_for_timeout(n0*900+2500)
            n1=await A.evaluate("document.querySelectorAll('#gwList .gwrow.ck').length");chk(n1<n0,'일괄 승인 후 결재 대기에서 빠짐',[n0,n1])
            await A.click('#gwSide [data-box="recvm"]');await A.wait_for_timeout(1200);t=await A.inner_text('#gwTtl');chk(t=='담당 수신함','담당 수신함 열림',t)
            await A.screenshot(path=os.path.join(HERE,'shot152_pc.png'))
            M=await open_as(cka,390,844,'rq');await M.wait_for_function("window.__g.GS.depts.length");await M.wait_for_selector('#rqMain .rqcard',timeout=30000);await M.click('#rqMain .rqcard:has-text("기안문")');await M.wait_for_selector('#rqT');await M.wait_for_timeout(800)
            await M.click('[data-rq="lineEd"]');await M.wait_for_selector('.aldlg');await layout(M,'결재선 지정 창 휴대폰','#mgDlg');await M.screenshot(path=os.path.join(HERE,'shot152_m.png'))
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot152: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
