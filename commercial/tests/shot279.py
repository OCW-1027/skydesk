# 3.191.0 외부 달력 표시 · 직원별 허용 지역 · 시연 자료 위치 · 홈의 달력 단추
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8879;URL=f'http://localhost:{PORT}/';DB='/tmp/s279.db'
KO=re.compile('[가-힣]')
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    for x in ('','-wal','-shm'):
        if os.path.exists(DB+x):os.remove(DB+x)
    MK='/tmp/s279_mock.mjs';open(MK,'w').write(r'''const F=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u);if(!/^https:\/\/calendar\.google\.com\//.test(u))return F(u,o);if(/bad/.test(u))return new Response('',{status:404});const d=new Date(Date.now()+9*36e5).toISOString().slice(0,10).replace(/-/g,'');return new Response(['BEGIN:VCALENDAR','X-WR-CALNAME:창우 구글','BEGIN:VEVENT','UID:a1','DTSTART;TZID=Asia/Tokyo:'+d+'T190000','DTEND;TZID=Asia/Tokyo:'+d+'T203000','SUMMARY:가족 저녁 식사','LOCATION:나리타','END:VEVENT','BEGIN:VEVENT','UID:a2','DTSTART;VALUE=DATE:'+d,'SUMMARY:<img src=x onerror=window.__x=1>','END:VEVENT','BEGIN:VEVENT','UID:me-1@liberaura-works','DTSTART;VALUE=DATE:'+d,'SUMMARY:되돌아온 일정','END:VEVENT','END:VCALENDAR'].join('\r\n'));};''')
    srv=subprocess.Popen(['node','--import',MK,os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=DB),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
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
            KOJS="""()=>{const o=[],w=document.createTreeWalker(document.querySelector('#pCal'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
            U='https://calendar.google.com/calendar/ical/a%40b.c/private-zz99/basic.ics'
            pg=await open_as(cka,1440,900,'todo');chk(await pg.evaluate("!!document.querySelector('[data-hx=\"cal\"]')"),'홈에 달력 단추');await pg.click('[data-hx="cal"]');await pg.wait_for_selector('#pCal .cagr');chk(True,'홈 → 달력')
            chk(not await pg.query_selector('[data-ca="f"][data-v="ext"]'),'연결한 달력이 없으면 구분을 표시하지 않음')
            await pg.click('[data-ca="link"]');await pg.wait_for_selector('[data-ca="xadd"]');await layout(pg,'연결 화면','#pCal');await pg.screenshot(path='/tmp/s279_link.png',full_page=True)
            await pg.click('[data-ca="xadd"]');await pg.fill('#caXu','https://calendar.google.com/calendar/embed?src=a');await pg.click('#mgDc .btn.pri');await pg.wait_for_timeout(500);t=await pg.inner_text('#mgDc');chk('사용할 수 없는 주소' in t,'다른 주소는 안내',t[-300:]);await pg.screenshot(path='/tmp/s279_add.png')
            await pg.fill('#caXu',U);await pg.click('#mgDc .btn.pri');await pg.wait_for_timeout(1200);t=await pg.inner_text('#pCal');chk('창우 구글' in t and '연결 해제' in t and 'zz99' not in t,'연결됨 · 주소는 표시하지 않음',t[:300])
            await pg.click('[data-ca="back"]');await pg.wait_for_function("document.querySelector('#pCal .cae.k-ext')");await pg.wait_for_timeout(300);t=await pg.inner_text('#pCal');chk('가족 저녁 식사' in t and '19:00' in t and '<img' in t and '되돌아온' not in t,'구글 일정이 달력에 표시(HTML은 글자로, 되돌아온 Works 일정은 제외)',t[:500]);chk(not await pg.evaluate('window.__x'),'제목의 HTML은 실행되지 않음')
            await pg.screenshot(path='/tmp/s279_cal.png');await pg.click('.caday .cae.k-ext >> text=가족 저녁 식사');await pg.wait_for_timeout(300);t=await pg.inner_text('#mgDc');chk('창우 구글' in t and '나리타' in t and '20:30' in t,'자세한 내용',t);await pg.keyboard.press('Escape');await pg.evaluate("document.getElementById('mgDlg').hidden=true")
            await pg.click('[data-ca="f"][data-v="ext"]');chk(not await pg.query_selector('#pCal .cae.k-ext'),'구분을 눌러 숨기기');await pg.click('[data-ca="f"][data-v="ext"]')
            await pg.click('[data-ca="mv"][data-v="1"]');await pg.wait_for_timeout(700);await pg.click('[data-ca="mv"][data-v="-1"]');await pg.wait_for_timeout(700);chk(await pg.query_selector('#pCal .cae.k-ext'),'달을 옮겨도 그대로 표시')
            await pg.evaluate("()=>{const X=__cal.CAL.X;for(const k in X.tx)X.tx[k].t-=7e5}");sql("UPDATE cal_ext SET enc=enc||'A'");await pg.evaluate("__cal.caXLoad()");await pg.wait_for_selector('.caxe');t=await pg.inner_text('#pCal');chk('읽은 일정을 표시하고 있습니다' in t and '가족 저녁 식사' in t,'새로 읽지 못하면 앞서 읽은 때와 함께 안내',t[:300])
            z=await pg.evaluate("async()=>{const C=__cal.CAL,X=C.X;C.url='https://x/secret';X.tx={};const p=__cal.caXLoad(1);__cal.caReset();await p;return [C.X===X,C.X.L,C.X.rows.length,C.D,C.url,document.querySelector('#caMain').innerHTML]}");chk(z==[False,None,0,None,'',''],'로그인이 바뀌면 앞 사람의 일정 · 주소를 비우고 늦은 응답도 버림',z);await pg.evaluate("go('todo')");await pg.evaluate("go('cal')");await pg.wait_for_selector('#pCal .cagr')
            # 읽지 못하는 달력
            sql("UPDATE cal_ext SET enc='x.y'");await pg.evaluate("__cal.CAL.X.tx={};__cal.caXLoad(1)");await pg.wait_for_selector('.caxe');t=await pg.inner_text('.caxe');chk('다시 등록' in t and '다시 읽기' in t,'읽지 못하면 이유를 표시하고 나머지 일정은 그대로',t)
            ph=await open_as(cka,390,844,'cal');await ph.wait_for_timeout(600);await layout(ph,'휴대폰 달력','#pCal');await ph.click('[data-ca="link"]');await ph.wait_for_selector('[data-ca="xdel"]');await layout(ph,'휴대폰 연결','#pCal');await ph.click('[data-ca="xadd"]');await ph.wait_for_timeout(300);await ph.screenshot(path='/tmp/s279_ph.png');await ph.evaluate("document.getElementById('mgDlg').hidden=true");await ph.close()
            en=await open_as(cka,1440,900,'cal','en');await en.click('[data-ca="link"]');await en.wait_for_selector('[data-ca="xadd"]');k=await en.evaluate(KOJS);chk(not k,'영어 연결 화면에 한국어 없음',k);await en.click('[data-ca="xadd"]');await en.fill('#caXu','abc');await en.click('#mgDc .btn.pri');await en.wait_for_timeout(500);t=await en.inner_text('#mgDc');chk(not KO.search(t),'영어 연결 창 · 오류에 한국어 없음',t);await en.evaluate("document.getElementById('mgDlg').hidden=true")
            
            async def slow(r):
                if r.request.method=='POST':await asyncio.sleep(1.2)
                await r.continue_()
            await en.route(re.compile(r'/api/g/cal/ext$'),slow);await en.click('[data-ca="xdel"]');await en.wait_for_selector('#cfmOk');await en.click('#cfmOk');await en.wait_for_timeout(200);await en.click('[data-ca="back"]');await en.wait_for_selector('.cagr');await en.wait_for_timeout(1500);chk(await en.query_selector('.cagr') and not await en.query_selector('[data-ca="xadd"]'),'해제 응답이 늦어도 달력 화면 유지');await en.wait_for_timeout(700);chk(sql('SELECT COUNT(*) FROM cal_ext')[0][0]==0,'연결 해제');await en.close()
            # 허용 지역
            await pg.evaluate("go('att')");await pg.wait_for_timeout(1500);await pg.click('#pAtt button:has-text("출퇴근 설정")');await pg.wait_for_selector('[data-ck="area"]')
            chk(await pg.query_selector('[data-ck="area"]'),'출퇴근 설정에 허용 지역')
            await pg.click('[data-ck="area"][data-id=""]');await pg.click('#ckArR [data-i="0"]');chk(await pg.input_value('#ckNm')=='관동 지역' and await pg.input_value('#ckRr')=='130','자주 쓰는 지역을 누르면 중심점과 반경 입력');await pg.click('#mgDc .btn.pri');await pg.wait_for_timeout(300);t=await pg.inner_text('#mgDc');chk('직원을 한 명 이상' in t,'직원을 선택해야 저장',t[-200:])
            await pg.click('#ckArP');await pg.wait_for_selector('input[name="mgpk"]');await pg.evaluate("(i)=>{const x=document.querySelector(`input[name=mgpk][value='${i}']`);x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))}",aid);await pg.click('#mgDc [data-ctd="go"]');await pg.wait_for_selector('#ckArU');await pg.wait_for_timeout(200);chk('오창우' in await pg.inner_text('#ckArU') and await pg.input_value('#ckNm')=='관동 지역','직원을 선택하고 돌아와도 입력한 값 유지');await pg.screenshot(path='/tmp/s279_area.png')
            await pg.click('#mgDc .btn.pri');await pg.wait_for_timeout(900);t=await pg.inner_text('#adBox');chk('관동 지역' in t and '130km' in t and '오창우' in t,'목록에 표시',t[-300:]);await pg.screenshot(path='/tmp/s279_set.png',full_page=True);chk(sql('SELECT r FROM wk_area')==[(130000,)],'저장 값')
            await pg.click('#adBox [data-ck="area"]:not([data-id=""])');await pg.fill('#ckRr','150');await pg.click('#mgDc .btn.pri');await pg.wait_for_timeout(700);chk(sql('SELECT r,rev FROM wk_area')==[(150000,2)],'변경')
            sql("INSERT OR IGNORE INTO wk_ckme(uid,loc_t) VALUES(?,1)",(aid,));sql("UPDATE wk_ckme SET loc_t=1")
            st,j,_=call('GET','wk/ck/cfg',None,cka);j['cfg'].update(on=1,loc=1);call('POST','wk/ck/cfg',j['cfg'],cka)
            q=await open_as(cka,390,844,'att','ko',{'latitude':35.772,'longitude':140.3929});await q.wait_for_selector('#ckBox .ckbig');t=await q.inner_text('#ckBox');chk('본인 허용 지역: 관동 지역' in t,'본인 화면에 허용 지역',t[:400]);await q.click('[data-ck="in"]');await q.wait_for_function("document.querySelector('#ckBox').innerText.includes('근무지 안')",timeout=15000);chk('관동 지역' in await q.inner_text('#ckBox'),'나리타에서 출근 → 근무지 안 · 관동 지역');await layout(q,'휴대폰 근태','#pAtt');await q.screenshot(path='/tmp/s279_in.png');await q.close()
            e2=await open_as(cka,1440,900,'att','en');await e2.click('#pAtt button:has-text("Clock settings")');await e2.click('[data-ck="area"][data-id=""]');await e2.wait_for_timeout(200);t=await e2.inner_text('#mgDc');chk(not KO.search(t),'영어 허용 지역 창에 한국어 없음',t);await e2.close()
            # 시연 자료
            await pg.close();cx=await b.new_context(viewport={'width':1440,'height':900},timezone_id='Asia/Tokyo');pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL);await pg.wait_for_selector('#lgId',timeout=60000);await pg.fill('#lgId','admin');await pg.fill('#lgPw','Garrula-2026');await pg.click('#lgGo');await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=60000);await pg.wait_for_timeout(1500);await pg.evaluate("go('adm')");await pg.wait_for_selector('#gSeedB',timeout=15000);chk('시연 자료 불러오기' in await pg.inner_text('#admBody'),'관리자 화면에 시연 자료');await pg.click('#gSeedB');await pg.wait_for_function("window.__g.GS.demo",timeout=60000);await pg.wait_for_selector('#gUnseed',timeout=15000);chk('다시 불러오기' in await pg.inner_text('#gSeedB'),'불러온 뒤 다시 불러오기 · 삭제');await pg.screenshot(path='/tmp/s279_adm.png')
            await pg.evaluate("go('msg')");await pg.click('[data-act="org"]');await pg.wait_for_timeout(500);chk(await pg.evaluate("!document.querySelector('#mgDc #gSeedB')"),'조직도 창에는 없음')
            # 같은 창에서 다른 사람이 로그인
            await pg.evaluate("window.__old=1;__g.GS.on&&0");await pg.evaluate("go('cal')");await pg.wait_for_selector('#pCal .cagr');await pg.evaluate("__cal.CAL.X.L=[{id:'z',nm:'앞 사람',src:'g'}];__cal.CAL.X.tx={z:{t:Date.now(),s:''}}")
            await pg.click('#meBtn');await pg.click('#meOut');await pg.wait_for_timeout(1200)
            sql("UPDATE users SET must_change=0 WHERE lid='emp01'");await pg.wait_for_selector('#lgId',state='visible',timeout=15000);await pg.fill('#lgId','emp01');await pg.fill('#lgPw','New-pass-emp-9');await pg.click('#lgGo');await pg.wait_for_function("!window.__old&&window.__g&&window.__g.GS.on&&window.__g.GS.me",timeout=60000);await pg.wait_for_timeout(1500);chk(await pg.evaluate("__g.GS.me.lid==='emp01'&&__cal.CAL.X.L===null&&document.querySelector('#login').hidden!==false"),'다른 사람이 로그인하면 새로 열고 로그인은 유지',await pg.evaluate("[__g.GS.me.lid,document.querySelector('#login').hidden]"))
            chk(not E,'화면 오류 없음',E);await b.close()
    finally:srv.kill()
    print('\n%d fail'%len(bad));[print(' -',x) for x in bad];raise SystemExit(1 if bad else 0)
asyncio.run(main())
