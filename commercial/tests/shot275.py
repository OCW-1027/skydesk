# 3.187.0 출퇴근 정정 신청 · 인사팀 승인 · 시스템 오류 일괄 처리 · 일별 현황 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8875;URL=f'http://localhost:{PORT}/';DB='/tmp/s275.db'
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
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' button:not(.csmb)')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());const ov=sw>iw?[...document.querySelectorAll(sel+' *')].filter(x=>x.getBoundingClientRect().right>iw+1&&!x.closest('.hstw')).slice(0,6).map(x=>x.tagName+'.'+x.className+Math.round(x.getBoundingClientRect().right)):[];return {sw,iw,wrap:bt,ov}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            D=datetime.date.fromisoformat(td)-datetime.timedelta(days=1)
            while D.weekday()>4 or D.isoformat()[5:] in ('12-25','01-01'):D-=datetime.timedelta(days=1)
            y=D.isoformat();z=int(datetime.datetime.fromisoformat(y+'T00:00:00+09:00').timestamp()*1000);hh=3600000
            st,r2,_=call('POST','admin/users',{'lid':'emp02','nm':'정민재','dept':'영업기획팀','role':'E'},cka);u2=[u for u in [r2] ][0];u2=sql("SELECT id FROM users WHERE lid='emp02'")[0][0]
            sql("INSERT INTO wk_clock(id,uid,d,in_t,out_t,pk,ps,pe,cty,u) VALUES('kt',?,?,?,?,'base',?,?,'KR',1)",(uid,y,z+int(9.7*hh),z+18*hh,z+9*hh,z+18*hh))
            # 1. 직원: 신청(휴대폰)
            M=await open_as(cke,390,844,'att');await M.click('[data-at="tab"][data-v="ckm"]');await M.wait_for_timeout(1000)
            if y[:7]!=td[:7]:await M.click('[data-ck="mv"][data-v="-1"]');await M.wait_for_timeout(900)
            await layout(M,'출퇴근 기록 휴대폰','#pAtt');await M.click(f'[data-ck="rq"][data-d="{y}"]');await M.wait_for_selector('#ckS');chk(await M.input_value('#ckS')=='09:42','지금 기록이 채워짐',await M.input_value('#ckS'));await layout(M,'신청 창 휴대폰','#mgDlg')
            await M.click('[data-ctd="go"]');await M.wait_for_timeout(150);chk('실제 시각' in await M.inner_text('#ctDm'),'시각을 바꾸지 않으면 안내');await M.fill('#ckS','08:55');await M.click('[data-ctd="go"]');await M.wait_for_timeout(150);chk('사유 구분' in await M.inner_text('#ctDm'),'사유 구분 필수');await M.click('#ckK [data-v="miss"]');await M.click('[data-ctd="go"]');await M.wait_for_timeout(150);chk('5자' in await M.inner_text('#ctDm'),'소명 필수');await M.fill('#ckW','회의가 바로 시작되어 누르지 못했습니다');await M.screenshot(path='/tmp/shot275_rq.png');await M.click('[data-ctd="go"]');await M.wait_for_timeout(1200)
            t=await M.inner_text('#adBox');chk('정정 확인 중' in t and '신청 취소' in t,'신청 후 표시',t);chk(sql("SELECT in_t FROM wk_clock WHERE id='kt'")[0][0]==z+int(9.7*hh),'기록은 그대로');await M.screenshot(path='/tmp/shot275_my.png',full_page=True)
            # 2. 인사팀: 승인
            A=await open_as(cka,1440,900,'att');await A.wait_for_timeout(600);chk('정정 신청 1' in await A.inner_text('.attabs'),'탭에 남은 건수',await A.inner_text('.attabs'));await A.click('[data-at="tab"][data-v="ckq"]');await A.wait_for_selector('[data-ck="qok"]');t=await A.inner_text('#adBox');chk('한지우' in t and '09:42' in t and '08:55' in t and '기록 누락' in t,'신청 내용',t);await layout(A,'정정 신청 PC','#pAtt');await A.screenshot(path='/tmp/shot275_q.png',full_page=True);await A.click('[data-ck="qok"]');await A.wait_for_timeout(1500);chk(sql("SELECT in_t FROM wk_clock WHERE id='kt'")[0][0]==z+int(round((8+55/60)*3600))*1000,'승인 → 반영');t=await A.inner_text('#adBox');chk('처리할 신청이 없습니다' in t and '승인' in t,'처리 결과로 이동',t);chk((await A.inner_text('.attabs [data-v="ckq"]')).strip()=='정정 신청','탭 건수 사라짐')
            # 3. 직원 다시 신청 → 반려
            st,j,_=call('POST','wk/ck/rq',{'d':y,'out':'17:30','kind':'etc','why':'일찍 나간 날입니다'},cke);chk(st==200,'다시 신청',j);await A.click('[data-at="tab"][data-v="ckq"]');await A.wait_for_selector('[data-ck="qrej"]');await A.click('[data-ck="qrej"]');await A.click('[data-ctd="go"]');await A.wait_for_timeout(150);chk('반려 사유' in await A.inner_text('#ctDm'),'반려 사유 필수');await A.fill('#ckW','출입 기록과 다릅니다');await A.click('[data-ctd="go"]');await A.wait_for_timeout(900);await M.click('[data-at="tab"][data-v="ckm"]');await M.wait_for_timeout(900)
            if f"{y[:4]}년 {int(y[5:7])}월" not in await M.inner_text('#adBox'):await M.click('[data-ck="mv"][data-v="-1"]');await M.wait_for_timeout(900)   # 1번에서 이미 지난달로 옮겨 둔 화면이면 그대로
            t=await M.inner_text('#adBox');chk('정정 반려' in t and '출입 기록과 다릅니다' in t,'직원에게 반려 사유',t)
            # 4. 시스템 오류
            await A.click('[data-ck="qv"][data-v="sys"]');await A.wait_for_selector('#csF');await A.fill('#csD',y);await A.fill('#csF','08:30');await A.fill('#csT','09:30');await A.click('.ckdd summary');await A.click('[data-ck="csd"][data-v="영업기획팀"]');chk(await A.input_value('#csF')=='08:30','부서를 선택해도 입력한 시간이 남음');await A.click('[data-ck="cspre"]');await A.wait_for_selector('.csl');t=await A.inner_text('#adBox');chk('정민재' in t and '대상 직원 3명 · 선택 2명' in t,'대상 직원(본인은 선택 안 됨)',t)
            await A.uncheck(f'[data-ckc2="{uid}|{y}"]');await A.wait_for_timeout(200);chk('선택 1명' in await A.inner_text('#adBox'),'직원 하나 빼기');await A.click('[data-ck="csm"][data-v="time"]');await A.wait_for_selector('#csI');await layout(A,'시스템 오류 PC','#pAtt');await A.screenshot(path='/tmp/shot275_sys.png',full_page=True);await A.click('[data-ck="csm"][data-v="plan"]');await A.fill('#csW','출퇴근 서버 점검');await A.click('[data-ck="csrun"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(1500);r=sql("SELECT in_t,out_t FROM wk_clock WHERE uid=? AND d=?",(u2,y));chk(r==[(z+9*hh,0)],'근무표 시각 적용',r);t=await A.inner_text('#adBox');chk('출퇴근 서버 점검' in t and '1명' in t,'처리 기록',t)
            await A.click('[data-ck="csundo"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(1500);chk(sql("SELECT in_t FROM wk_clock WHERE uid=? AND d=?",(u2,y))[0][0]==0 and '되돌림' in await A.inner_text('#adBox'),'되돌리기')
            # 5. 일별 현황
            await A.click('[data-at="tab"][data-v="ckv"]');await A.wait_for_selector('#ckDd');await A.fill('#ckDd',y);await A.dispatch_event('#ckDd','change');await A.wait_for_timeout(1200);t=await A.inner_text('#adBox');chk('한지우' in t and '08:55' in t and '미입력' in t,'일별 현황',t);await layout(A,'일별 현황 PC','#pAtt');await A.screenshot(path='/tmp/shot275_day.png',full_page=True);await A.click('[data-ck="dfl"][data-v="no"]');t=await A.inner_text('.adtbl tbody');chk('정민재' in t and '한지우' not in t,'미입력만 보기',t)
            await A.click(f'[data-ck="fix"][data-u="{u2}"]');await A.fill('#ckS','08:58');await A.fill('#ckE','18:02');await A.fill('#ckW','소명서 접수');await A.click('[data-ctd="go"]');await A.wait_for_timeout(1200);await A.click('[data-ck="dfl"][data-v="all"]');t=await A.inner_text('.adtbl');chk('08:58' in t and '18:02' in t,'인사팀 직접 정정',t)
            async with A.expect_download() as dl:await A.click('[data-ck="dcsv"]')
            s=open(await (await dl.value).path(),encoding='utf-8-sig').read();chk('정민재' in s and '08:58' in s,'CSV',s[:300])
            # 6. 영어 · 휴대폰
            call('POST','wk/ck/rq',{'d':y,'out':'17:30','kind':'etc','why':'again please'},cke)
            for w,h in ((1440,900),(390,844)):
                for lg in ('en','ko'):
                    N=await open_as(cka,w,h,'att',lg)
                    for v in ('ckv','ckq','sys'):
                        await N.click('[data-ck="qv"][data-v="sys"]' if v=='sys' else f'[data-at="tab"][data-v="{v}"]');await N.wait_for_timeout(1000)
                        if v=='sys':await N.fill('#csD',y);await N.fill('#csF','08:30');await N.fill('#csT','09:30');await N.click('[data-ck="cspre"]');await N.wait_for_timeout(900)
                        if lg=='en':
                            ko=await N.evaluate("""()=>{const o=[],w=document.createTreeWalker(document.querySelector('#pAtt'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}""");chk(not ko,f'영어 {w} {v}: 한국어 없음',ko[:8])
                        await layout(N,f'{lg} {w} {v}','#pAtt');await N.screenshot(path=f'/tmp/shot275_{lg}_{w}_{v}.png',full_page=True)
                    await N.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot275: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
