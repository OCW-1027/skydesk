# 3.188.0 통합 달력 — 등록 · 수정 · 삭제 · 구분 · 목록 · 구독 주소 · 파일 · 가져오기 · 홈 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8876;URL=f'http://localhost:{PORT}/';DB='/tmp/s276.db'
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
            KOJS="""()=>{const o=[],w=document.createTreeWalker(document.querySelector('#pCal'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
            y,mo=td[:7].split('-');nx=(datetime.date(int(y),int(mo),28)+datetime.timedelta(days=7)).isoformat()[:7]
            A=await open_as(cka,1440,900,'todo');await A.click('#grps [data-g="wk"]');await A.click('#tabCal');await A.wait_for_selector('.cagr');chk(await A.locator('.cacl').count() in (28,35,42),'달력 칸');await A.click('.cabt [data-ca="new"]');await A.click('[data-ctd="go"]');await A.wait_for_timeout(150);chk('제목' in await A.inner_text('#ctDm'),'제목 필수');chk(await A.locator('#caSc [data-v]').count()==3,'공개 범위 셋(관리자)')
            await A.fill('#caTt','경영 회의');await A.fill('#caD',td);await A.fill('#caS','14:00');await A.fill('#caE','15:30');await A.fill('#caP','대회의실');await A.fill('#caM','자료 지참');await A.screenshot(path='/tmp/shot276_new.png');await layout(A,'등록 창 PC','#mgDlg');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1000);t=await A.inner_text('.caday');chk('경영 회의' in t and '14:00 ~ 15:30' in t and '대회의실' in t,'등록 → 그날 일정',t)
            await A.click('.caday [data-ca="new"]');await A.click('#caSc [data-v="dept"]');chk('영업기획팀' in await A.inner_text('#caScN'),'부서 안내');await A.fill('#caTt','부서 워크숍');await A.check('#caAd');chk(await A.locator('#caTs').is_hidden(),'종일이면 시각 칸 숨김');e2=(datetime.date.fromisoformat(td)+datetime.timedelta(days=2)).isoformat();await A.fill('#caD2',e2);await A.click('[data-ctd="go"]');await A.wait_for_timeout(1000)
            call('POST','cal/save',{'sc':'co','ttl':'창립 기념일','d':td},cka);sql("INSERT INTO mt_meet(id,body,d,tm,dur,place,st,ttl,wr,by_uid,t,u) VALUES('mmt','b0',?,'10:00',60,'회의실','plan','노선 회의',?,?,1,1)",(td,aid,aid));sql("INSERT INTO mt_act(id,body,meet,txt,uid,due,st,t,u) VALUES('ma1','b0','mmt','자료 정리',?,?,'open',1,1)",(uid,td))
            await A.click('[data-ca="now"]');await A.wait_for_timeout(900);t=await A.inner_text('.caday');chk(all(x in t for x in ('노선 회의','창립 기념일','부서 워크숍')),'회의 · 전사 · 부서가 함께',t);await layout(A,'달력 PC','#pCal');await A.screenshot(path='/tmp/shot276_m.png',full_page=True)
            await A.click('[data-ca="f"][data-v="mt"]');await A.wait_for_timeout(200);chk('노선 회의' not in await A.inner_text('.cabd'),'구분 숨기기');await A.reload();await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await A.evaluate("go('cal')");await A.wait_for_selector('.cagr');chk(await A.get_attribute('[data-ca="f"][data-v="mt"]','aria-pressed')=='false','구분 선택은 이 기기에 남음');await A.click('[data-ca="f"][data-v="mt"]')
            await A.click('.caday .cae.k-mt');await A.wait_for_selector('[data-ca="go"]');chk('회의실' in await A.inner_text('#mgDc'),'회의 상세');await A.keyboard.press('Escape');await A.wait_for_timeout(300)
            await A.click('.caday .cae.k-me');await A.wait_for_selector('#caTt');await A.fill('#caTt','경영 회의 변경');await A.click('[data-ctd="go"]');await A.wait_for_timeout(900);chk('경영 회의 변경' in await A.inner_text('.caday'),'수정')
            await A.click('[data-ca="v"][data-v="l"]');t=await A.inner_text('.calist');chk('부서 워크숍' in t,'목록',t[:300]);await layout(A,'목록 PC','#pCal');await A.screenshot(path='/tmp/shot276_l.png',full_page=True)
            await A.click('[data-ca="v"][data-v="m"]');await A.click('[data-ca="mv"][data-v="1"]');await A.wait_for_timeout(900);chk(f'{int(nx[5:])}월' in await A.inner_text('.cahd h4'),'다음 달')
            # 연결
            await A.click('[data-ca="link"]');await A.wait_for_selector('[data-ca="on"]');await A.click('[data-ca="on"]');await A.wait_for_selector('#caUrl');u1=await A.input_value('#caUrl');chk('/api/g/ical/' in u1,'구독 주소',u1);await layout(A,'연결 PC','#pCal');await A.evaluate("document.querySelector('.casec details').open=true");await A.screenshot(path='/tmp/shot276_link.png',full_page=True)
            x=urllib.request.urlopen(u1).read().decode();chk('경영 회의 변경' in x and '자료 지참' not in x,'구독 내용 · 메모 제외',x[:300])
            async with A.expect_download() as dl:await A.click('[data-ca="file"]')
            fp=await (await dl.value).path();chk('BEGIN:VCALENDAR' in open(fp,encoding='utf-8').read(),'파일 저장')
            ics=f"BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:g1\r\nDTSTART;TZID=Asia/Tokyo:{td.replace('-','')}T080000\r\nDTEND;TZID=Asia/Tokyo:{td.replace('-','')}T084500\r\nSUMMARY:구글 조찬\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n";open('/tmp/s276.ics','w',newline='').write(ics)
            await A.set_input_files('#caF','/tmp/s276.ics');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(900);chk(sql("SELECT s,e FROM cal_ev WHERE ttl='구글 조찬'")==[('08:00','08:45')],'가져오기: 시각',sql("SELECT s,e FROM cal_ev"))
            open('/tmp/s276b.ics','w',newline='').write(ics.replace('SUMMARY','STATUS:CANCELLED\r\nSUMMARY'));await A.set_input_files('#caF','/tmp/s276b.ics');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(900);chk(sql("SELECT COUNT(*) FROM cal_ev WHERE ttl='구글 조찬'")==[(0,)],'취소된 일정만 있는 파일: 전에 가져온 일정 삭제')
            await A.click('[data-ca="off"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(700)
            try:urllib.request.urlopen(u1);z=200
            except urllib.error.HTTPError as e:z=e.code
            chk(z==404,'닫으면 열리지 않음',z);await A.click('[data-ca="back"]');await A.click('[data-ca="now"]');await A.wait_for_timeout(700)
            # 직원 휴대폰 · 홈
            M=await open_as(cke,390,844,'todo');await M.wait_for_timeout(1500);t=await M.inner_text('#pTodo');chk('부서 워크숍' in t and '경영 회의' not in t,'홈 일정: 부서 일정은 보이고 남의 개인 일정은 안 보임',t[:600]);await M.evaluate("go('cal')");await M.wait_for_selector('.cagr');t=await M.inner_text('.caday');chk('부서 워크숍' in t and '자료 정리' in t and '경영 회의' not in t,'직원 달력',t);await layout(M,'달력 휴대폰','#pCal');await M.screenshot(path='/tmp/shot276_mob.png',full_page=True);await M.click('.caday .cae.k-dept');await M.wait_for_timeout(300);chk(await M.locator('#caTt').count()==0 and '오창우' in await M.inner_text('#mgDc'),'남의 부서 일정은 보기만');await M.keyboard.press('Escape');await M.click('.cabt [data-ca="new"]');chk(await M.locator('#caSc [data-v]').count()==2,'직원은 개인 · 부서만');await layout(M,'등록 휴대폰','#mgDlg');await M.screenshot(path='/tmp/shot276_mnew.png');await M.keyboard.press('Escape');await M.click('[data-ca="link"]');await M.wait_for_timeout(600);await layout(M,'연결 휴대폰','#pCal');await M.screenshot(path='/tmp/shot276_mlink.png',full_page=True)
            for w,h in ((1440,900),(390,844)):
                N=await open_as(cka,w,h,'cal','en');await N.wait_for_selector('.cagr')
                for v in ('m','l','link'):
                    await N.click('[data-ca="link"]' if v=='link' else f'[data-ca="v"][data-v="{v}"]');await N.wait_for_timeout(600);ko=await N.evaluate(KOJS);chk(not ko,f'영어 {w} {v}: 한국어 없음',ko[:8]);await layout(N,f'영어 {w} {v}','#pCal')
                await N.screenshot(path=f'/tmp/shot276_en_{w}.png',full_page=True);await N.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot276: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
