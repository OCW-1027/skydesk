# 3.193.0 공용 기기에서 출퇴근 · 근태 보고서 인쇄
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8882;URL=f'http://localhost:{PORT}/';DB='/tmp/s281.db'
KO=re.compile('[가-힣]')
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    for x in ('','-wal','-shm'):
        if os.path.exists(DB+x):os.remove(DB+x)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=DB),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    def sql(q,a=()):
        d=sqlite3.connect(DB,timeout=10);r=d.execute(q,a).fetchall();d.commit();d.close();return r
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0]
        st,r,_=call('POST','admin/users',{'lid':'emp01','nm':'한지우','dept':'영업기획팀','role':'E'},cka);chk(st==200,'직원 계정',r);_,_,c=call('POST','login',{'lid':'emp01','pw':r['tmp']});cke=c.split(';')[0];call('POST','pw',{'old':r['tmp'],'pw':'New-pass-emp-9'},cke);_,_,c=call('POST','login',{'lid':'emp01','pw':'New-pass-emp-9'});cke=c.split(';')[0]
        st,me,_=call('GET','me',None,cke);uid=me['me']['id'];st,ma,_=call('GET','me',None,cka);aid=ma['me']['id'];sql("UPDATE depts SET head=? WHERE nm='영업기획팀'",(aid,))
        if not sql("SELECT 1 FROM depts WHERE nm='영업기획팀'"):sql("INSERT INTO depts(nm,hq,head,ord,u) VALUES('영업기획팀','영업본부',?,0,0)",(aid,))
        call('POST','hr/emp',{'uid':uid,'eno':'A0002','join_d':'2020-04-01','etype':'reg'},cka)
        td=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).date().isoformat()
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page,lang='ko',geo=None):
                cx=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Tokyo',**({'geolocation':geo,'permissions':['geolocation']} if geo else {}));await cx.add_init_script("window.__SD_NOLOGIN__=true;try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate("l=>{if(typeof SDL!=='undefined'&&SDL.lang!==l&&typeof lgSet==='function')lgSet(l)}",lang);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1500);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' button:not(.cae)')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());const ov=sw>iw?[...document.querySelectorAll(sel+' *')].filter(x=>x.getBoundingClientRect().right>iw+1&&!x.closest('.hstw')).slice(0,6).map(x=>x.tagName+'.'+x.className+Math.round(x.getBoundingClientRect().right)):[];return {sw,iw,wrap:bt,ov}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            KOJS="""(s)=>{const o=[],w=document.createTreeWalker(document.querySelector(s),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
            call('POST','wk/ck/in',{},cke)
            pg=await open_as(cka,1440,900,'att');await pg.click('.attabs [data-v="ckv"]');await pg.wait_for_selector('[data-ck="kiosk"]');chk(True,'일별 현황에 「공용 기기에서 출퇴근」')
            await layout(pg,'일별 현황','#pAtt');sql("DELETE FROM wk_clock WHERE uid=?",(uid,));await pg.click('[data-ck="kiosk"]');await pg.wait_for_selector('#cfmOk',state='visible');t=await pg.inner_text('#cfmMsg');chk('로그아웃' in t,'전환 전에 종료하면 로그아웃된다고 안내',t);await pg.click('#cfmOk');await pg.wait_for_selector('#ckKi .kip')
            v=await pg.evaluate("[...document.body.children].filter(x=>x.id!=='ckKi'&&x.id!=='cfm'&&getComputedStyle(x).visibility!=='hidden'&&x.offsetParent).length");chk(v==0,'공용 화면에서는 다른 화면이 보이지 않음',v);await pg.screenshot(path='/tmp/s281_list.png')
            await pg.fill('#kiQ','A0002');n=await pg.locator('#ckKi .kip').count();chk(n==1,'사번으로 찾기',n);await pg.click('#ckKi .kip');await pg.wait_for_selector('#ckKi [data-ki="in"]');await pg.screenshot(path='/tmp/s281_one.png');chk(await pg.is_disabled('#ckKi [data-ki="out"]'),'출근 전에는 퇴근을 누를 수 없음')
            await pg.click('#ckKi [data-ki="in"]');await pg.wait_for_selector('#ckKi .kimsg');t=await pg.inner_text('#ckKi .kimsg');r=sql("SELECT in_w,in_t FROM wk_clock WHERE uid=?",(uid,));chk('한지우' in t and '출근' in t and r and r[0][0]=='tab','출근 기록 · 안내 · 목록으로 돌아감',[t,r])
            await pg.reload();await pg.wait_for_selector('#ckKi .kip',timeout=60000);chk(True,'새로 고쳐도 공용 화면 유지');await pg.wait_for_timeout(600);await pg.keyboard.press('Escape');chk(await pg.is_visible('#ckKi'),'Esc로 닫히지 않음')
            await pg.click('#ckKi [data-ki="x"]');await pg.click('#cfmOk');await pg.wait_for_function("!document.querySelector('#ckKi')&&!window.__g.GS.me",timeout=20000);st,_,_=call('GET','me',None,cka);chk(st==401 and not await pg.evaluate("localStorage.getItem('ckKiosk')"),'종료하면 로그아웃(서버 세션도 끝)',st);await pg.close()
            _,_,c=call('POST','login',{'lid':'admin','pw':'Garrula-2026'});cka=c.split(';')[0]
            e=await open_as(cke,1440,900,'att');chk(not await e.query_selector('[data-ck="kiosk"]') and not await e.query_selector('.attabs [data-v="ckv"]'),'일반 직원에게는 공용 기기 단추 없음');t=await e.inner_text('#ckBox');chk('공용 기기' in t,'본인 화면에 「공용 기기」로 표시',t[:200]);await e.close()
            ph=await open_as(cka,390,844,'att');await ph.evaluate("__ckT.ckKiosk()");await ph.wait_for_selector('#ckKi .kip');await layout(ph,'휴대폰 공용 화면','#ckKi .kihd');await ph.click('#ckKi .kip');await ph.wait_for_selector('#ckKi [data-ki="in"]');await layout(ph,'휴대폰 공용 화면(직원)','#ckKi');await ph.screenshot(path='/tmp/s281_ph.png');await ph.evaluate("__ckT.ckKiOff()")
            await ph.close()
            for lg,tag in (('ko','한국어'),('en','영어')):
                q=await open_as(cka,1440,900,'att',lg)
                if lg=='en':
                    await q.evaluate("__ckT.ckKiosk()");await q.wait_for_selector('#ckKi .kip');k=await q.evaluate(KOJS,'#ckKi');await q.click('#ckKi .kip');await q.wait_for_timeout(200);k+=await q.evaluate(KOJS,'#ckKi');chk(not k,'영어 공용 화면에 한국어 없음',k);await q.evaluate("__ckT.ckKiOff()")
                await q.click('.attabs [data-v="ckd"]');await q.wait_for_selector('[data-ck="rprn"]');await q.click('[data-ck="rprn"]');await q.wait_for_selector('#wkPrn .ckpt');t=await q.inner_text('#wkPrn');n=await q.locator('#wkPrn .ckpt').count();chk(n==3 and '한지우' in t,f'{tag} 부서 보고서: 표 3개',[n,t[:200]]);await q.screenshot(path=f'/tmp/s281_rp_{lg}.png')
                if lg=='en':k=await q.evaluate(KOJS,'#wkPrn');chk(not k,'영어 보고서에 한국어 없음',k)
                await q.click('#edPrX');await q.locator('#adBox [data-ck="open"]').first.click();await q.click('[data-ck="rprn"]');await q.wait_for_timeout(200);n=await q.locator('#wkPrn .ckpt').count();h1=await q.inner_text('#wkPrn h1');chk(n==3 and '·' in h1,f'{tag} 직원 한 명 보고서',[n,h1]);await q.click('#edPrX');await q.close()
            chk(not E,'화면 오류 없음',E[:3]);await b.close()
    finally:srv.terminate()
    print('\n== shot281:','모두 통과' if not bad else 'FAIL',bad);raise SystemExit(1 if bad else 0)
asyncio.run(main())
