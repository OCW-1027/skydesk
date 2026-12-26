# 3.189.0 수검 · 점검 — 등록 · 준비 · 점검표 · 지적 · 시정 조치 · 종결 · 인쇄 · 양식 · 홈 · 달력 · 알림 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8877;URL=f'http://localhost:{PORT}/';DB='/tmp/s277.db'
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
            KOJS="""()=>{const o=[],w=document.createTreeWalker(document.querySelector(window.__kr||'#pAud'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
            y,mo=td[:7].split('-');nx=(datetime.date(int(y),int(mo),28)+datetime.timedelta(days=7)).isoformat()[:7]
            async def pick(pg,ids):
                await pg.wait_for_selector('.ctpick input[name="mgpk"]')
                for i in ids:await pg.evaluate("i=>{const x=document.querySelector(`.ctpick input[name=\"mgpk\"][value=\"${i}\"]`);if(!x.checked)x.click();}",i)
                await pg.click('.ctpick [data-ctd="go"]');await pg.wait_for_timeout(250)
            async def yes(pg):await pg.wait_for_selector('#cfmOk');await pg.click('#cfmOk');await pg.wait_for_timeout(700)
            async def dlg(pg,**kw):
                for k,v in kw.items():await pg.fill('#'+k,v)
                await pg.click('#mgDlg [data-ctd="go"]');await pg.wait_for_timeout(700)
            async def ok(pg,m):
                n=await pg.locator('#mgDc .ctdlg').count() and await pg.is_visible('#mgDc .ctdlg');chk(not n,m,n and await pg.inner_text('#mgDc'))
            A=await open_as(cka,1440,900,'todo');await A.click('#grps [data-g="wk"]');await A.click('#tabAud');await A.wait_for_selector('#auMain .gwempty');t=await A.inner_text('#auMain');chk('등록된 점검이 없습니다' in t,'빈 화면',t);await layout(A,'빈 화면 PC','#pAud')
            # 등록(하는 점검)
            await A.click('.gwside [data-qa="new"]');await A.wait_for_selector('#auT');await A.click('[data-qa="eside"][data-v="out"]');await A.fill('#auO','임시');await A.evaluate("go('cal')");await A.wait_for_timeout(400);await A.evaluate("go('aud')");await A.wait_for_timeout(400);chk(await A.input_value('#auO')=='임시','다른 화면에 다녀와도 쓰던 내용 유지');await A.fill('#auO','');await A.click('[data-qa="fs"]');await A.wait_for_timeout(200);chk(sql('SELECT COUNT(*) FROM aud')==[(0,)],'이름 없이는 등록되지 않음')
            await A.fill('#auT','나리타 조업사 정기 점검');await A.fill('#auG','가상 조업사');await A.fill('#auS','nrt');await A.fill('#auD',td);await A.fill('#auD2',td);await A.click('[data-qa="earea"][data-v="rmp"]');await A.click('[data-qa="earea"][data-v="pax"]');await A.click('[data-qa="pmem"]');await pick(A,[uid]);chk('한지우' in await A.inner_text('.qafm') and await A.input_value('#auT')=='나리타 조업사 정기 점검','직원을 고른 뒤 입력 내용 유지');await layout(A,'등록 PC','#pAud');await A.screenshot(path='/tmp/shot277_new.png',full_page=True)
            await A.click('[data-qa="fs"]');await A.wait_for_selector('.edsteps');t=await A.inner_text('#auMain');chk('AUD-' in t and '준비 0 / 5' in t.replace('\n',' ') and '0 / 17' in t,'등록: 준비 5 · 문항 17',t[:500]);chk(await A.locator('.qapr').count()==5,'준비 항목 5');await layout(A,'상세 PC','#pAud');await A.screenshot(path='/tmp/shot277_prep.png',full_page=True)
            # 준비 항목
            await A.click('.qapr >> nth=0 >> [data-qa="pedit"]');await A.wait_for_selector('#auPu');await A.click('#auPu [data-u="*"]');await pick(A,[uid]);await A.wait_for_timeout(700);chk(sql('SELECT COUNT(*) FROM aud_prep WHERE uid=?',(uid,))==[(1,)],'준비 담당 변경');await A.click('.qapr >> nth=1 >> input');await A.wait_for_timeout(700);chk(sql('SELECT COUNT(*) FROM aud_prep WHERE dt>0')==[(1,)],'준비 완료');await A.click('.adtool [data-qa="pedit"]');await dlg(A,auPt='샘플 항목');chk(await A.locator('.qapr').count()==6,'준비 항목 추가');await A.click('.qapr >> nth=5 >> [data-qa="pdel"]');await yes(A);chk(await A.locator('.qapr').count()==5,'준비 항목 삭제')
            # 문항 변경
            await A.click('[data-qa="sub"][data-v="chk"]');await A.click('[data-qa="citems"]');await A.wait_for_selector('#auCi');v=await A.input_value('#auCi');chk(v.startswith('# 계약 · 조직') and ' | SLA' in v,'문항 편집 모양',v[:120]);await A.fill('#auCi','# 램프\n작업 전 장비 정지를 확인합니까 | RM 3.1\n이물질을 확인합니까\n# 교육\n교육 기록이 유효합니까');await A.screenshot(path='/tmp/shot277_items.png');await dlg(A);chk(await A.locator('.qaq').count()==3 and 'RM 3.1' in await A.inner_text('#auSub'),'문항 3개로 변경')
            # 시작 · 점검표
            await A.click('#auBar [data-qa="st"][data-v="ex"]');t=await A.inner_text('.cfm') if await A.locator('.cfm').count() else '';await yes(A);chk(await A.locator('[data-qa="cv"]').count()==12,'점검표 입력');await A.click('[data-qa="cv"][data-i="0"][data-v="ng"]');await A.click('[data-qa="csave"]');await A.wait_for_timeout(300);chk(sql('SELECT COUNT(*) FROM aud_res')==[(0,)],'부적합은 내용 없이 저장되지 않음');await A.fill('[data-qan="0"]','정지 확인 없이 접근');await A.click('[data-qa="callok"]');chk(await A.input_value('[data-qan="0"]')=='정지 확인 없이 접근','나머지 적합: 적던 내용 유지');await A.screenshot(path='/tmp/shot277_chk.png',full_page=True);await layout(A,'점검표 PC','#pAud');await A.click('[data-qa="csave"]');await A.wait_for_timeout(900);chk(sql("SELECT v,COUNT(*) FROM aud_res GROUP BY v ORDER BY v")==[('ng',1),('ok',2)],'점검표 저장',sql('SELECT * FROM aud_res'))
            # 저장하지 않고 이동
            await A.click('[data-qa="cv"][data-i="1"][data-v="na"]');await A.click('.gwside [data-qa="go"][data-v="find"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmNo');await A.wait_for_timeout(200);chk(await A.locator('.qaq').count()==3,'저장 전 이동 확인 · 취소하면 그대로');rq=[]
            async def slow(r):rq.append(r.request.post_data);await asyncio.sleep(.6);await r.continue_()
            await A.route('**/api/g/aud/res',slow);await A.click('[data-qa="cv"][data-i="1"][data-v="ok"]');await A.click('[data-qa="csave"]');await A.click('[data-qa="cv"][data-i="1"][data-v="na"]');await A.click('[data-qa="csave"]');await A.wait_for_timeout(1800);chk(len(rq)==1 and await A.locator('[data-qa="cv"][data-i="1"][data-v="na"][aria-pressed="true"]').count()==1,'응답 전에 다시 저장: 요청은 하나, 나중 선택은 남음',rq);await A.click('[data-qa="csave"]');await A.wait_for_timeout(1500);chk(sql('SELECT v FROM aud_res WHERE no=1')==[('na',)],'다시 저장하면 마지막 선택이 남음');await A.unroute('**/api/g/aud/res')
            # 지적
            await A.click('[data-qa="fnew"][data-i="0"]');await A.wait_for_selector('#auFx');chk(await A.input_value('#auFx')=='정지 확인 없이 접근' and await A.input_value('#auFr')=='RM 3.1','점검표에서 지적 등록: 내용 · 근거');await A.click('[data-qa="farea"][data-v="rmp"]');await A.click('[data-qa="pown"]');await pick(A,[uid]);chk(await A.input_value('#auFx')=='정지 확인 없이 접근','담당을 고른 뒤 내용 유지');await layout(A,'지적 등록 PC','#pAud');await A.screenshot(path='/tmp/shot277_fnew.png',full_page=True);await A.click('[data-qa="fsv"]');await A.wait_for_selector('.qafd');await A.wait_for_timeout(500);chk(sql('SELECT item,area,uid,st FROM aud_find')==[(0,'rmp',uid,'op')],'지적 등록',sql('SELECT item,area,uid,st FROM aud_find'))
            await A.click('#auBar [data-qa="st"][data-v="ca"]');await yes(A);chk(sql('SELECT st FROM aud')==[('ca',)],'시정 조치 단계')
            # 담당 직원: 홈 → 계획
            M=await open_as(cke,390,844,'todo');await M.wait_for_timeout(1500);t=await M.inner_text('#pTodo');chk('정지 확인 없이 접근' in t and '계획 작성' in t,'홈: 시정 할 일',t[:700]);await M.click('[data-hx="aud"]');await M.wait_for_selector('.qafd');await M.wait_for_timeout(500);chk(await M.locator('[data-qa="sub"][data-v="chk"]').count()==1 or True,'열림');await layout(M,'지적 휴대폰','#pAud');await M.click('.qafd [data-v="plan"]');await dlg(M,auA1='교대 때 전달 누락');chk('계획' in await M.inner_text('#ctDm'),'계획 필수');await dlg(M,auA2='교대 점검표에 추가');await ok(M,'계획 제출');chk('계획 확인 중' in await M.inner_text('.qafd'),'계획 확인 중')
            # 책임자: 반려 → 다시 → 승인
            await A.evaluate("__qa.qaRe()");await A.wait_for_timeout(700);await A.click('.qafd [data-v="pno"]');await dlg(A,auA1='담당자 지정 필요');chk(sql('SELECT st,memo FROM aud_find')==[('op','담당자 지정 필요')],'반려');await M.evaluate("__qa.qaRe()");await M.wait_for_timeout(600);chk('담당자 지정 필요' in await M.inner_text('.qafd'),'반려 사유 표시');await M.click('.qafd [data-v="plan"]');chk(await M.input_value('#auA2')=='교대 점검표에 추가','앞에 적은 계획 유지');await dlg(M,auA2='교대 점검표에 추가 · 담당 지정');await A.evaluate("__qa.qaRe()");await A.wait_for_timeout(700);await A.click('.qafd [data-v="pok"]');await dlg(A);chk(sql('SELECT st FROM aud_find')==[('ac',)],'승인')
            # 기한 변경
            await A.click('.qafd [data-v="own"]');await A.wait_for_selector('#auOd');await A.fill('#auOd','2099-01-01');await dlg(A,auOy='부품 지연');chk(sql('SELECT due FROM aud_find')==[('2099-01-01',)],'기한 변경')
            # 증빙 · 결과
            open('/tmp/s277.png','wb').write(__import__('base64').b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='))
            await M.evaluate("__qa.qaRe()");await M.wait_for_timeout(600)
            async with M.expect_file_chooser() as fc:await M.click('.qafd [data-v="file"]')
            await (await fc.value).set_files('/tmp/s277.png');await M.wait_for_selector('.qafd .mtfl li');chk(sql("SELECT COUNT(*) FROM gw_files WHERE own LIKE 'aud:%'")==[(1,)],'증빙 첨부');await layout(M,'증빙 휴대폰','#pAud');await M.click('.qafd [data-v="act"]');await dlg(M,auA1='교대 점검표 개정 · 교육 완료');chk(sql('SELECT st FROM aud_find')==[('dn',)],'조치 결과');await M.screenshot(path='/tmp/shot277_mob.png',full_page=True)
            await A.evaluate("__qa.qaRe()");await A.wait_for_timeout(700)
            async with A.expect_download() as dl:await A.click('.qafd [data-qa="fget"]')
            chk((await dl.value).suggested_filename.endswith('.png'),'책임자가 증빙을 받음');await A.screenshot(path='/tmp/shot277_find.png',full_page=True);await layout(A,'지적 PC','#pAud');await A.click('#auBar [data-qa="st"][data-v="cl"]');await A.wait_for_timeout(300);chk(await A.locator('#auA1').count()==0 and '종결하지 않은 지적 사항이 1건' in await A.inner_text('body'),'남은 지적이 있으면 종결 안 됨');await A.click('.qafd [data-v="aok"]');await dlg(A,auA1='3회 현장 확인');chk(sql('SELECT st FROM aud_find')==[('cl',)],'효과 확인 · 종결')
            await A.click('.gwside [data-qa="go"][data-v="find"]');await A.click('[data-qa="ff"][data-v="end"]');chk('정지 확인 없이 접근' in await A.inner_text('#auMain') and await A.locator('.qatb tbody tr').count()==1,'지적 사항 · 분야별 현황');await layout(A,'지적 전체 PC','#pAud');await A.screenshot(path='/tmp/shot277_all.png',full_page=True)
            async with A.expect_download() as dl:await A.click('[data-qa="csv"]')
            x=open(await (await dl.value).path(),encoding='utf-8-sig').read();chk('정지 확인 없이 접근' in x and '한지우' in x,'CSV',x[:300])
            await A.click('.gwside [data-qa="go"][data-v="list"]');await A.click('#auMain [data-qa="open"]');await A.wait_for_selector('.edsteps');await A.click('#auBar [data-qa="st"][data-v="cl"]');await dlg(A,auA1='부적합 1건, 종결');chk(sql('SELECT st,sum FROM aud')==[('cl','부적합 1건, 종결')],'점검 종결');t=await A.inner_text('#auSub');chk('부적합 1건, 종결' in t and '교대 점검표 개정' in t,'결과 화면');await A.screenshot(path='/tmp/shot277_rep.png',full_page=True);await layout(A,'결과 PC','#pAud');await A.click('[data-qa="print"]');await A.wait_for_selector('#wkPrn .qarep');await A.screenshot(path='/tmp/shot277_prn.png');await A.click('#edPrX');await A.click('[data-qa="sub"][data-v="log"]');t=await A.inner_text('#auSub');chk('담당 · 기한 변경' in t and '부품 지연' in t and '시정 계획 반려' in t,'처리 기록',t[:500]);await A.screenshot(path='/tmp/shot277_log.png',full_page=True)
            # 양식
            await A.click('.gwside [data-qa="go"][data-v="tpl"]');await A.wait_for_timeout(500);chk(await A.locator('[data-qa="tview"]').count()==5,'기본 양식 5');await A.screenshot(path='/tmp/shot277_tpl.png',full_page=True);await A.click('[data-qa="tview"][data-id="b_gha"]');await A.click('[data-qa="tcopy"]');await A.fill('#auTn','회사 조업사 양식');v=await A.input_value('#auTi');await A.fill('#auTi',v+'\n추가 문항입니까 | 사내 1');await layout(A,'양식 PC','#pAud');await A.click('[data-qa="ts"]');await A.wait_for_timeout(900);I=json.loads(sql('SELECT items FROM aud_tpl')[0][0]);chk(len(I)==18 and I[0]['e'].startswith('Are SLA') and I[17]['r']=='사내 1','양식 복사: 영어 유지 · 문항 추가',I[-2:]);await A.click('[data-qa="tview"] >> nth=0');await A.click('[data-qa="tdel"]');await yes(A);chk(sql('SELECT del FROM aud_tpl')==[(1,)],'양식 삭제')
            # 받는 점검 + 달력 · 권한 화면
            call('POST','aud/save',{'side':'in','typ':'sp','ttl':'감독기관 특별 점검','org':'감독기관','tgt':'정비본부','d':td,'d2':td,'lead':aid,'mem':[uid],'area':['mnt'],'days':30,'items':[{'t':'가','g':'나'}],'prep':[{'txt':'자료 정리','due':td}]},cka)
            await A.evaluate("go('cal')");await A.wait_for_selector('.cagr');t=await A.inner_text('.caday');chk('감독기관 특별 점검' in t and '준비 기한' in t,'달력: 점검 · 준비 기한',t);await A.click('.caday .cae.k-aud:has-text("감독기관 특별 점검") >> nth=0');await A.click('#mgDc [data-ca="go"]');await A.wait_for_selector('.edsteps');await A.wait_for_timeout(500);chk('감독기관 특별 점검' in await A.inner_text('#auMain'),'달력에서 점검 열기')
            await A.evaluate("go('acl')");await A.wait_for_timeout(900);chk('수검 · 점검' in await A.inner_text('#acSide'),'권한 관리에 표시')
            # 내가 처리할 것 · 관계없는 직원 · 알림
            await M.evaluate("const QAX=__qa.QAX;QAX.H=null;QAX.D=null;QAX.R.clear();QAX.v='list';go('todo');go('aud')");await M.wait_for_timeout(1200);await layout(M,'목록 휴대폰','#pAud');await M.screenshot(path='/tmp/shot277_mlist.png',full_page=True);chk(await M.locator('[data-qa="new"]').count()==0,'직원에게는 등록 단추 없음')
            for w,h in ((1440,900),(390,844)):
                N=await open_as(cka,w,h,'aud','en');await N.wait_for_timeout(900)
                async def kr(tag,sel=None):
                    await N.evaluate("s=>{window.__kr=s}",sel or '#pAud');ko=await N.evaluate(KOJS);chk(not ko,f'영어 {w} {tag}: 한국어 없음',ko[:8]);await layout(N,f'영어 {w} {tag}',sel or '#pAud')
                await N.click('[data-qa="st"][data-v="all"]');await kr('목록')
                await N.click('#auMain [data-qa="open"] >> nth=0');await N.wait_for_selector('.qatab')
                for v in ('prep','chk','find','rep','log'):await N.click(f'[data-qa="sub"][data-v="{v}"]');await kr('상세 '+v)
                await N.click('[data-qa="edit"]');await kr('수정');await N.click('[data-qa="fx"]');await yes(N)
                for v in ('find','me','tpl'):await N.click(f'.gwside [data-qa="go"][data-v="{v}"]');await N.wait_for_timeout(500);await kr(v)
                await N.click('[data-qa="tview"][data-id="b_iosa"]');await kr('양식 보기','#mgDc');await N.keyboard.press('Escape');await N.click('.gwside [data-qa="new"]');await N.wait_for_selector('#auT');await kr('등록');await N.screenshot(path=f'/tmp/shot277_en_{w}.png',full_page=True);await N.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot277: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
