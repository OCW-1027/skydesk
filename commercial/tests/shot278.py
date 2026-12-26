# 3.190.0 업무 일지 · 브리핑 — 작성 · 확인 · 후속 조치 · 첨부 · 검색 · 브리핑 · 양식 · 홈 · 퇴직 인계 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8878;URL=f'http://localhost:{PORT}/';DB='/tmp/s278.db'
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
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' button:not(.cae):not(.mtrow)')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());const ov=sw>iw?[...document.querySelectorAll(sel+' *')].filter(x=>x.getBoundingClientRect().right>iw+1&&!x.closest('.hstw')).slice(0,6).map(x=>x.tagName+'.'+x.className+Math.round(x.getBoundingClientRect().right)):[];return {sw,iw,wrap:bt,ov}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            KOJS="""()=>{const o=[],w=document.createTreeWalker(document.querySelector(window.__kr||'#pWl'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]')||(p.tagName==='TEXTAREA'&&p.id!=='wlTt'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
            y,mo=td[:7].split('-');nx=(datetime.date(int(y),int(mo),28)+datetime.timedelta(days=7)).isoformat()[:7]
            async def pick(pg,ids):
                await pg.wait_for_selector('.ctpick input[name="mgpk"]')
                for i in ids:await pg.evaluate("i=>{const x=document.querySelector(`.ctpick input[name=\"mgpk\"][value=\"${i}\"]`);if(!x.checked)x.click();}",i)
                await pg.click('.ctpick [data-ctd="go"]');await pg.wait_for_timeout(250)
            async def yes(pg):await pg.wait_for_selector('#cfmOk');await pg.click('#cfmOk');await pg.wait_for_timeout(800)
            A=await open_as(cka,1440,900,'todo');await A.click('#grps [data-g="wk"]');await A.click('#tabWl');await A.wait_for_selector('#wlMain .gwempty');await layout(A,'빈 화면 PC','#pWl')
            await A.click('#wlSide [data-wj="new"]');await A.wait_for_selector('#wlT');await A.click('[data-wj="fs"]');await A.wait_for_timeout(300);chk(sql('SELECT COUNT(*) FROM wl_note')==[(0,)],'제목 없이는 등록되지 않음')
            await A.click('[data-wj="ek"][data-v="hov"]');await A.fill('#wlT','오전 → 오후 인수인계');await A.click('[data-wj="hovt"]');chk('다음 근무자가 확인할 것' in await A.input_value('#wlB'),'인수인계 항목');await A.fill('#wlN','여행사 회신 확인');await A.fill('#wlU',td);await A.click('[data-wj="pf"]');await pick(A,[uid]);await A.click('[data-wj="paall"]');chk('한지우' in await A.inner_text('.qafm') and await A.input_value('#wlT')=='오전 → 오후 인수인계','부서 전원 지정 · 입력 유지');await A.check('#wlI');await layout(A,'작성 PC','#pWl');await A.screenshot(path='/tmp/shot278_new.png',full_page=True);await A.click('[data-wj="fs"]');await A.wait_for_selector('.wjbd');t=await A.inner_text('#wlMain');chk('확인 전' in t and '중요' in t,'등록 · 확인 전 표시',t[:400])
            async with A.expect_file_chooser() as fc:await A.click('[data-wj="fadd"]')
            open('/tmp/s278.txt','w').write('memo');await (await fc.value).set_files('/tmp/s278.txt');await A.wait_for_selector('#wlMain .mtfl li');await layout(A,'일지 PC','#pWl')
            M=await open_as(cke,390,844,'todo');await M.wait_for_timeout(1500);t=await M.inner_text('#pTodo');chk('오전 → 오후 인수인계' in t,'홈: 확인할 것',t[-600:]);await M.click('[data-hx="wl"]');await M.wait_for_selector('.wjcf');await M.wait_for_timeout(500);await layout(M,'일지 휴대폰','#pWl');await M.screenshot(path='/tmp/shot278_mob.png',full_page=True);chk(await M.locator('[data-wj="edit"]').count()==0,'남의 글은 수정 단추 없음');await M.click('.wjcf [data-wj="ack"]');await M.wait_for_timeout(900);chk(sql('SELECT COUNT(*) FROM wl_ack WHERE t>0')==[(1,)] and await M.locator('.wjcf').count()==0,'확인');await M.click('#wlMain [data-wjf]');await M.wait_for_timeout(800);chk(sql('SELECT fby FROM wl_note')==[(uid,)],'후속 조치 완료')
            await A.evaluate("__wj.wjRe()");await A.wait_for_timeout(700);chk('✓' in await A.inner_text('.wjak'),'작성자 화면에 확인 표시');await A.screenshot(path='/tmp/shot278_doc.png',full_page=True);await A.click('[data-wj="edit"]');await A.fill('#wlB','내용 변경');await A.check('#wlA');await A.click('[data-wj="fs"]');await A.wait_for_selector('.wjbd');await A.wait_for_timeout(400);chk(sql('SELECT COUNT(*) FROM wl_ack WHERE t>0')==[(0,)],'다시 확인 요청');await A.click('[data-wj="nag"]');await A.wait_for_timeout(600);chk(sql('SELECT nag>0 FROM wl_note')==[(1,)],'다시 알림');await A.click('[data-wj="print"]');await A.wait_for_selector('#wkPrn .qarep');await A.click('#edPrX')
            await A.click('[data-wj="edit"]');await A.fill('#wlT','바꾸는 중');await A.evaluate("go('cal')");await A.wait_for_timeout(400);await A.evaluate("go('wl')");await A.wait_for_timeout(400);chk(await A.input_value('#wlT')=='바꾸는 중','다른 화면에 다녀와도 쓰던 글 유지');await A.click('#wlSide [data-v="brf"]');await A.wait_for_selector('#cfmNo');await A.click('#cfmNo');chk(await A.input_value('#wlT')=='바꾸는 중','저장 전 이동 확인');await A.click('#wlSide [data-v="log"]');await yes(A);await A.wait_for_selector('#wlQ');await A.fill('#wlQ','변경');await A.press('#wlQ','Enter');await A.wait_for_timeout(800);chk(await A.locator('#wlMain .mtrow').count()==1,'검색');await A.fill('#wlQ','없는말');await A.press('#wlQ','Enter');await A.wait_for_timeout(800);chk('검색 결과가 없습니다' in await A.inner_text('#wlMain'),'검색 결과 없음');await A.click('[data-wj="now"]');await A.wait_for_timeout(700);await layout(A,'목록 PC','#pWl');await A.screenshot(path='/tmp/shot278_list.png',full_page=True)
            # 양식 · 브리핑
            await A.click('#wlSide [data-v="tpl"]');await A.wait_for_selector('#wlTt');v=await A.input_value('#wlTt');chk('# 오늘 업무' in v and '[여러 줄]' in v and '[체크]' in v,'기본 양식(사무)',v);await A.click('[data-wj="tload"][data-v="stn"]');await A.fill('#wlTt',(await A.input_value('#wlTt'))+'\n자유 항목');await A.click('[data-wj="tsave"]');await A.wait_for_timeout(900);I=json.loads(sql('SELECT items FROM wl_tpl')[0][0]);chk(len(I)==8 and I[0]['ty']=='n' and I[0]['le']=='Expected passengers' and I[7]=={'g':'확인','ge':'Checks','l':'자유 항목','le':'','ty':'tx'},'부서 양식 저장: 영어 유지',I[-2:]);await layout(A,'양식 PC','#pWl')
            await A.click('#wlSide [data-v="brf"]');await A.wait_for_timeout(600);await A.click('#wlBar [data-wj="bnew"]');await A.click('#wlBc [data-s="야간"]');await A.click('#mgDlg [data-ctd="go"]');await A.wait_for_selector('[data-wjv="0"]');await A.fill('[data-wjv="0"]','182');await A.fill('[data-wjv="1"]','단체 2건');await A.check('[data-wjv="4"]');await A.click('[data-wj="bsave"]');await A.wait_for_timeout(700);chk(json.loads(sql('SELECT vals FROM wl_brf')[0][0])[:2]==[182,'단체 2건'],'임시 저장');
            async def slow(r):await asyncio.sleep(.7);await r.continue_()
            await A.route('**/api/g/wl/brf',slow);await A.click('[data-wj="bsave"]');await A.fill('[data-wjv="1"]','단체 4건');await A.wait_for_timeout(1500);await A.unroute('**/api/g/wl/brf');chk(await A.evaluate('__wj.WJ.dirty')==1,'저장 중에 고친 내용은 저장 전 상태로 남음');await A.fill('[data-wjv="1"]','단체 3건');await A.click('[data-wj="pb"]');await pick(A,[uid]);chk(await A.input_value('[data-wjv="1"]')=='단체 3건','참석자 선택 뒤 입력 유지');await layout(A,'브리핑 PC','#pWl');await A.screenshot(path='/tmp/shot278_brf.png',full_page=True);await A.click('[data-wj="bok"]');t=await A.inner_text('body');chk('체크하지 않은 항목이 2개' in t,'빈 체크 안내');await yes(A);chk(sql('SELECT st FROM wl_brf')==[('ok',)] and await A.locator('[data-wjv]:not([disabled])').count()==0,'완료하면 잠김');await A.click('[data-wj="print"]');await A.wait_for_selector('#wkPrn .qarep');await A.screenshot(path='/tmp/shot278_prn.png');await A.click('#edPrX')
            await M.evaluate("go('todo');go('wl')");await M.wait_for_timeout(800);await M.click('#wlSide [data-v="me"]');await M.wait_for_timeout(700);await layout(M,'확인할 것 휴대폰','#pWl');chk(await M.locator('#wlMain .mtrow').count()==2,'확인할 것 2건');await M.click('#wlMain .mtrow:has-text("야간")');await M.wait_for_selector('.wjcf');await layout(M,'브리핑 휴대폰','#pWl');await M.screenshot(path='/tmp/shot278_mbrf.png',full_page=True);await M.click('.wjcf [data-wj="ack"]');await M.wait_for_timeout(800);await M.click('#wlSide [data-v="log"]');await M.wait_for_timeout(700);await layout(M,'목록 휴대폰','#pWl');await M.screenshot(path='/tmp/shot278_mlist.png',full_page=True);await M.click('#wlSide [data-wj="new"]');await M.wait_for_selector('#wlT');await layout(M,'작성 휴대폰','#pWl')
            await A.evaluate("__wj.wjRe()");await A.wait_for_timeout(700);await A.click('[data-wj="bopen"]');await yes(A);chk(sql('SELECT st FROM wl_brf')==[('dr',)],'다시 열기')
            # 퇴직 인계
            call('POST','aud/save',{'side':'out','typ':'rg','ttl':'가','d':td,'lead':uid,'mem':[],'days':30,'items':[]},cka);sql("INSERT INTO hr_moves(id,uid,d,kind,chg,note,by_uid,applied,t) VALUES('mvz',?,'2099-01-31','out','{}','',?,0,1)",(uid,aid));call('POST','admin/users',{'lid':'emp02','nm':'박후임','dept':'영업기획팀','role':'E'},cka);await A.reload();await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await A.wait_for_timeout(1200);await A.evaluate("i=>{const b=document.createElement('button');b.dataset.ob='hd';b.dataset.id=i;document.querySelector('#pTodo').appendChild(b);b.click();}",uid)
            await A.wait_for_selector('#hdBox');t=await A.inner_text('#hdBox');chk('점검 업무' in t,'퇴직 인계: 점검 업무',t[:500]);await layout(A,'퇴직 인계 PC','#mgDlg');await A.screenshot(path='/tmp/shot278_hand.png');await A.click('#hdC [data-hd="to"]:has-text("박후임")');await A.click('#hdBox [data-hd="w"][data-v="apv"]');await A.click('#hdBox [data-hd="go"]');await yes(A);chk(sql("SELECT w.nm FROM aud a JOIN users w ON w.id=a.lead")==[('박후임',)],'퇴직 인계: 점검 책임자 변경')
            for w,h in ((1440,900),(390,844)):
                N=await open_as(cka,w,h,'wl','en');await N.wait_for_timeout(900)
                async def kr(tag,sel=None):
                    await N.evaluate("s=>{window.__kr=s}",sel or '#pWl');ko=await N.evaluate(KOJS);chk(not ko,f'영어 {w} {tag}: 한국어 없음',ko[:8]);await layout(N,f'영어 {w} {tag}',sel or '#pWl')
                await kr('목록');await N.click('#wlMain .mtrow >> nth=0');await N.wait_for_selector('.wjbd');await kr('일지');await N.click('[data-wj="edit"]');await kr('수정');await N.click('[data-wj="fx"]');await yes(N)
                for v in ('brf','me','tpl'):
                    await N.click(f'#wlSide [data-v="{v}"]');await N.wait_for_timeout(700);await N.evaluate("document.querySelector('#wlTt')&&(document.querySelector('#wlTt').textContent=document.querySelector('#wlTt').value.replace('자유 항목',''))");await kr(v)
                    if v=='brf':await N.click('#wlMain .mtrow >> nth=0');await N.wait_for_selector('[data-wjv]');await N.wait_for_timeout(300);await N.screenshot(path=f'/tmp/shot278_en_{w}.png',full_page=True);await kr('브리핑');
                await N.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot278: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
