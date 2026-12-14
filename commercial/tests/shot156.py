# 3.46.1 E-HR 근태 — 연차(발생 · 사용 · 예정 · 잔여) · 달력 · 신청 단추 → 기안 양식 · 달 이동 · 휴대폰 목록
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8813;URL=f'http://localhost:{PORT}/'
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
            st,me,_=call('GET','me',None,cka);uid=me['me']['id'];call('POST','hr/emp',{'uid':uid,'eno':'A0001','join_d':'2012-04-01','etype':'reg'},cka)
            import datetime;now=datetime.datetime.now();d0=datetime.datetime(now.year,now.month,min(now.day,20),9,0);ms=lambda d:int(d.timestamp()*1000)
            st,j,_=call('POST','wk/duties',{'src':'shift','rows':[{'uid':uid,'kind':'sh','s':ms(d0),'e':ms(d0)+9*3600000}]},cka);chk(st==200,'근무 기록 입력(교대)',j)
            A=await open_as(cka,1440,900,'att');await A.wait_for_selector('#atMain .atnums',timeout=20000);r=await A.evaluate("({nums:[...document.querySelectorAll('.atlv .atnums b')].map(x=>x.textContent),cal:document.querySelectorAll('.atd:not(.x)').length,sh:document.querySelectorAll('.atd .atc.k-sh').length,tabs:[...document.querySelectorAll('#tabs button:not([hidden])')].map(x=>x.textContent)})")
            chk(r['nums'][0]=='21' and r['nums'][3]=='21' and r['cal']>=28 and r['sh']==1 and r['tabs'][:3]==['내 정보','근태','교육'] and '인사 관리' in r['tabs'],'근태: 연차 21일(근속 14년) · 달력에 교대 근무 · 인사 탭(관리자는 인사 관리까지)',r)
            await layout(A,'근태 PC','#pAtt');await A.screenshot(path=os.path.join(HERE,'shot156_pc.png'),full_page=True)
            t0=await A.inner_text('.atmh h4');await A.click('[data-at="mv"][data-v="-1"]');await A.wait_for_timeout(1200);t1=await A.inner_text('.atmh h4');chk(t0!=t1,'이전 달로 이동',[t0,t1]);await A.click('[data-at="now"]');await A.wait_for_timeout(1000)
            await A.click('[data-at="form"][data-id="f_leave"]');await A.wait_for_selector('#rqT',timeout=15000);t=await A.inner_text('#rqMain');chk('휴가' in t,'휴가 신청 → 기안 화면 휴가 신청 양식',t[:80])
            M=await open_as(cka,390,844,'att');await M.wait_for_selector('#atMain .atnums',timeout=20000);await layout(M,'근태 휴대폰','#pAtt');n=await M.evaluate("document.querySelectorAll('.atmob .atlist li').length");chk(n==1,'휴대폰: 달력 대신 목록',n);await M.screenshot(path=os.path.join(HERE,'shot156_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot156: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
