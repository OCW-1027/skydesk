# 3.185.0 출퇴근 — 근무시간 변경 신청(결재 → 자동 반영) · 출근 · 퇴근(위치) · 잔업 지시 · 사인 · 승인 · 부서 비교 표 · 설정 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8872;URL=f'http://localhost:{PORT}/';DB='/tmp/s272.db'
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
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());const ov=sw>iw?[...document.querySelectorAll(sel+' *')].filter(x=>x.getBoundingClientRect().right>iw+1&&!x.closest('.hstw')).slice(0,6).map(x=>x.tagName+'.'+x.className+Math.round(x.getBoundingClientRect().right)):[];return {sw,iw,wrap:bt,ov}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            async def sign(pg):
                await pg.wait_for_selector('#sgpPad',timeout=8000);bx=await pg.locator('#sgpPad').bounding_box();x,y=bx['x'],bx['y'];await pg.mouse.move(x+40,y+40);await pg.mouse.down()
                for i in range(8):await pg.mouse.move(x+40+i*18,y+40+(i%2)*40)
                await pg.mouse.up()
            # 1. 설정: 근무지 · 합의 날짜 없이 자율 출퇴근
            A=await open_as(cka,1440,900,'att',geo={'latitude':37.5587,'longitude':126.7945});await A.click('[data-at="tab"][data-v="cks"]');await A.wait_for_selector('.ckcfg');await A.click('[data-ck="tg"][data-k="flex"][data-v="1"]');await A.click('[data-ck="cfsave"]');await A.wait_for_timeout(700)
            chk('합의 날짜' in await A.inner_text('#toastBox'),'합의 날짜 없이 자율 출퇴근을 켜면 안내',await A.inner_text('#toastBox'));await A.click('[data-ck="tg"][data-k="flex"][data-v="0"]');await A.click('[data-ck="site"][data-id=""]');await A.fill('#ckNm','본사');await A.click('#ckHere');await A.wait_for_timeout(600);await A.click('[data-ctd="go"]');await A.wait_for_timeout(900)
            chk('본사' in await A.inner_text('.ckcfg'),'지금 있는 곳을 근무지로 등록');await layout(A,'설정 PC','#pAtt');await A.screenshot(path='/tmp/shot272_cfg.png',full_page=True)
            # 2. 직원: 근무시간 변경 신청
            M=await open_as(cke,390,844,'att',geo={'latitude':37.5589,'longitude':126.7946});await M.wait_for_selector('.ckbig');t=await M.inner_text('#ckBox');chk('출근' in t and '위치 확인' in t,'휴대폰: 출근 단추 · 위치 확인 안내',t);await layout(M,'출퇴근 휴대폰','#pAtt');await M.screenshot(path='/tmp/shot272_m1.png',full_page=True)
            await M.click('[data-ck="flex"]');await M.wait_for_selector('#rqDow',timeout=10000);chk(await M.evaluate("document.querySelector('[data-k=at]').closest('.rqfld').hidden")==True,'시차출근을 선택 전에는 시각 칸이 없음');await M.click('[data-sel="시차출근"]');await M.wait_for_timeout(200);n=await M.evaluate("[...document.querySelectorAll('[data-k=at] [data-sel]')].map(x=>x.textContent)");chk(n==['07:00','07:30','08:00','08:30','09:00','09:30','10:00','10:30','11:00'],'07:00 ~ 11:00 30분 간격',n);await M.click('[data-sel="10:30"]');await M.wait_for_timeout(200)
            await M.evaluate("[...document.querySelectorAll('#rqDow [data-w]')].filter(x=>x.getAttribute('aria-pressed')==='false').forEach(x=>document.querySelector('#rqDow [data-w=\"'+x.dataset.w+'\"]').click())")
            t=await M.inner_text('#rqFxM');chk('10:30 출근 · 19:30 퇴근' in t,'적용될 시간 안내',t);await layout(M,'신청서 휴대폰','#pRq');await M.fill('#rqT','시차출근 신청');await M.fill('textarea[data-k="why"]','자녀 등교');await M.screenshot(path='/tmp/shot272_rq.png',full_page=True);await M.click('[data-rq="go"]');await M.wait_for_timeout(1500)
            if await M.locator('#cfm').is_visible():await M.click('#cfmOk');await M.wait_for_timeout(1200)
            D=sql("SELECT id,st FROM apv_docs WHERE form='f_flex'");chk(len(D)==1 and D[0][1]=='run','상신됨',[D,await M.inner_text('#rqMain')])
            await M.evaluate("go('att')");await M.wait_for_timeout(1500);t=await M.inner_text('#ckBox');chk('결재 중' in t and '근무시간 변경 신청' not in t,'결재 중 표시 · 다시 신청하지 않음',t)
            st,j,_=call('POST',f'apv/docs/{D[0][0]}/act',{'act':'ok','memo':''},cka);chk(st==200,'부서장 승인',j);await M.evaluate("go('todo')");await M.wait_for_timeout(300);await M.evaluate("go('att')");await M.wait_for_timeout(1500);t=await M.inner_text('#ckBox')
            wk=datetime.date.fromisoformat(td).weekday();hol=sql("SELECT 1");chk('시차출근 10:30' in t and '결재 중' not in t,'승인되면 바로 시차출근 10:30',t)
            # 3. 출근(위치 동의) → 퇴근
            await M.click('[data-ck="agree"]');await M.wait_for_timeout(700);await M.click('#ckBox [data-ck="in"]');await M.wait_for_timeout(1500);t=await M.inner_text('#ckBox');chk('근무지 안 · 본사' in t and '퇴근' in t,'출근 → 근무지 안',t);r=sql('SELECT in_w,in_s,in_m FROM wk_clock');chk(r and r[0][0]=='in','서버 기록',r)
            await M.click('#ckBox [data-ck="out"]');await M.wait_for_timeout(1200);t=await M.inner_text('#ckBox');chk('퇴근 완료' in t and '퇴근 다시 입력' in t,'퇴근 완료',t);await M.screenshot(path='/tmp/shot272_m2.png',full_page=True)
            # 4. 어제 잔업(기록을 어제로 만듦): 지시 → 확인서 → 사인 → 승인
            y=(datetime.date.fromisoformat(td)-datetime.timedelta(days=1)).isoformat();z=int(datetime.datetime.fromisoformat(y+'T00:00:00+09:00').timestamp()*1000);hh=3600000
            if y[:7]!=td[:7]:print('note 달이 변경된 날')
            sql("INSERT INTO wk_clock(id,uid,d,in_t,out_t,pk,ps,pe,cty,u) VALUES('kt',?,?,?,?,'base',?,?,'KR',1)",(uid,y,z+9*hh,z+int(20.5*hh),z+9*hh,z+18*hh))
            await M.evaluate("go('todo')");await M.wait_for_timeout(1500);t=await M.inner_text('#hxCk');chk('근태' in t,'홈: 오늘 출퇴근 한 줄',t);await layout(M,'홈 휴대폰','#hxCk');await M.screenshot(path='/tmp/shot272_home.png');await M.evaluate("go('att')");await M.wait_for_timeout(1500)
            await M.click(f'[data-ck="stay"][data-v="ot"][data-d="{y}"]');await M.fill('#ckW','월간 보고서');await M.click('[data-ctd="go"]');await M.wait_for_selector('#ckS',timeout=8000);chk(await M.input_value('#ckS')=='18:00' and await M.input_value('#ckE')=='20:30','확인서에 18:00 ~ 20:30이 채워짐');await layout(M,'확인서 휴대폰','#mgDlg');await M.screenshot(path='/tmp/shot272_form.png');await M.fill('#ckE','20:00');await M.click('[data-ctd="go"]');await M.wait_for_timeout(200);chk('사유' in await M.inner_text('#ctDm'),'시각을 수정하면 사유 필요');await M.fill('#ckN','정리 시간 제외');await M.click('[data-ctd="go"]')
            await sign(M);await M.screenshot(path='/tmp/shot272_sig.png');await M.click('#sgpOk');await M.wait_for_timeout(1500);r=sql("SELECT st,mn FROM wk_ot");chk(r==[('sent',120)],'사인 → 승인 대기 120분',r)
            await A.click('[data-at="tab"][data-v="cko"]');await A.wait_for_selector('[data-ck="ok"]',timeout=10000);t=await A.inner_text('#adBox');chk('한지우' in t and '2시간' in t and '정리 시간 제외' in t and '이번 주' in t,'부서장: 확인서 · 메모 · 1주 한도',t);await A.screenshot(path='/tmp/shot272_ot.png',full_page=True);await A.click('[data-ck="img"]');await A.wait_for_timeout(600);chk(await A.evaluate("document.querySelector('.cksg').naturalWidth")>10,'사인 보기');await A.evaluate("document.getElementById('mgDlg').hidden=true");await A.click('[data-ck="ok"]');await A.wait_for_timeout(1200);r=sql("SELECT st FROM wk_ot");w=sql("SELECT ot FROM wk_duties WHERE src='clk' AND ref='ck:'||?",(y,));chk(r==[('ok',)] and w==[(120,)],'승인 → 근태 연장 120분',[r,w])
            # 5. 잔업 지시 화면
            await A.click('[data-ck="order"]');await A.wait_for_selector('input[name="mgpk"]',state='attached',timeout=8000);await A.evaluate("u=>{const x=document.querySelector('input[name=\"mgpk\"][value=\"'+u+'\"]');x.checked=true;x.dispatchEvent(new Event('change',{bubbles:true}))}",uid);await A.click('[data-ctd="go"]');await A.wait_for_selector('#ckD');t2=(datetime.date.fromisoformat(td)+datetime.timedelta(days=1)).isoformat();await A.fill('#ckD',t2);await A.fill('#ckS','20:00');await A.fill('#ckE','21:30');await A.fill('#ckW','행사 준비');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1200);t=await A.inner_text('#adBox');chk('행사 준비' in t and '지시됨' in t,'잔업 지시',t)
            # 6. 부서 출퇴근 · 정정 · CSV · 카드 자료
            await A.click('[data-at="tab"][data-v="ckd"]');await A.wait_for_selector('.adtbl',timeout=10000);
            if y[:7]!=td[:7]:await A.click('[data-ad="mv"][data-v="-1"]');await A.wait_for_timeout(1200)   # 월초: 어제는 지난달 화면에 있음
            await A.click(f'[data-ck="open"][data-u="{uid}"]');await A.wait_for_selector('.ckdet');t=await A.inner_text('.ckdet');chk('카드 출근' in t and '승인' in t,'날짜별 비교',t);await layout(A,'부서 출퇴근 PC','#pAtt');await A.screenshot(path='/tmp/shot272_rep.png',full_page=True)
            await A.click(f'[data-ck="fix"][data-d="{y}"]');await A.fill('#ckS','08:50');await A.click('[data-ctd="go"]');await A.wait_for_timeout(200);chk('사유' in await A.inner_text('#ctDm'),'정정 사유 필수');await A.fill('#ckW','본인 확인');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1000);chk(sql("SELECT in_t FROM wk_clock WHERE id='kt'")[0][0]==z+int(8*hh+50*60000),'정정됨')
            await A.click('[data-ck="imp"]');await A.fill('#ckT',f'사번,날짜,출근,퇴근\nA0002,{y},08:48,21:40');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1200);t=await A.inner_text('.ckdet');chk('08:48' in t and '카드 기록과 차이' in t,'카드 자료와 비교',t)
            async with A.expect_download() as dl:await A.click('[data-ck="csv"][data-v="det"]')
            f=await (await dl.value).path();s=open(f,encoding='utf-8-sig').read();chk('A0002' in s and '21:40' in s and '월간 보고서' in s,'날짜별 비교 CSV',s[:400])
            # 7. 영어 · 휴대폰의 부서장 화면
            for w,h in ((1440,900),(390,844)):
                N=await open_as(cka,w,h,'att','en')
                for v in ('my','ckm','ckd','cko','cks'):
                    await N.click(f'[data-at="tab"][data-v="{v}"]');await N.wait_for_timeout(1200);
                    if v=='ckd':await N.click(f'[data-ck="open"][data-u="{uid}"]');await N.wait_for_timeout(300)
                    ko=await N.evaluate("""()=>{const o=[],w=document.createTreeWalker(document.querySelector('#pAtt'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}""");chk(not ko,f'영어 {w} {v}: 한국어 없음',ko[:8]);await layout(N,f'영어 {w} {v}','#pAtt');await N.screenshot(path=f'/tmp/shot272_en_{w}_{v}.png',full_page=True)
                await N.close()
            K=await open_as(cke,390,844,'att','en');await K.click('[data-at="tab"][data-v="ckm"]');await K.wait_for_timeout(900);n=await K.evaluate("[...document.querySelectorAll('.attabs button')].map(x=>x.dataset.v)");chk(n==['my','ckm'],'일반 직원에게는 탭 둘',n);await K.screenshot(path='/tmp/shot272_en_my.png',full_page=True)
            pass
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot272: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
