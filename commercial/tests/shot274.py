# 3.186.0 교육 — 메뉴(교육 묶음) · 이러닝(기본 강좌 · 읽음 · 시험 · 수료증) · 교육 일정 · 만료 · 자격 관리 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,sqlite3,datetime
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8874;URL=f'http://localhost:{PORT}/';DB='/tmp/s274.db'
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
        for x in ({'nm':'개인정보 보호 교육','cat':'law','valid_m':12,'hours':1,'tgt':{'all':1}},{'nm':'위험물 교육','cat':'law','valid_m':24,'hours':8,'tgt':{'all':1}}):
            st,r,_=call('POST','trn/courses',x,cka);chk(st==200,'과정 등록 '+x['nm'],r)
        td=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).date().isoformat()
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page,lang='ko',geo=None):
                cx=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Tokyo',**({'geolocation':geo,'permissions':['geolocation']} if geo else {}));await cx.add_init_script("window.__SD_NOLOGIN__=true;try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang)
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate("l=>{if(typeof SDL!=='undefined'&&SDL.lang!==l&&typeof lgSet==='function')lgSet(l)}",lang);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1500);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' button')].filter(x=>x.offsetParent&&!x.matches('.tnrow,.tnlink,.edst')).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());const ov=sw>iw?[...document.querySelectorAll(sel+' *')].filter(x=>x.getBoundingClientRect().right>iw+1&&!x.closest('.hstw')).slice(0,6).map(x=>x.tagName+'.'+x.className+Math.round(x.getBoundingClientRect().right)):[];return {sw,iw,wrap:bt,ov}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            async def shot(pg,n):await pg.screenshot(path=f'/tmp/k/s274_{n}.png')
            txt=lambda pg,q:pg.evaluate("q=>{const x=document.querySelector(q);return x?x.innerText:''}",q)
            async def ed(pg,k,v=None,n=0):
                q=f'[data-ed="{k}"]'+(f'[data-v="{v}"]' if v is not None else '');await pg.locator(q+':visible').nth(n).click();await pg.wait_for_timeout(450)
            pa=await open_as(cka,1440,900,'eln')
            g=await pa.evaluate("[...document.querySelectorAll('#gwSub button,[data-go]')].filter(x=>x.offsetParent).map(x=>x.textContent.trim())");m=await pa.evaluate("document.body.innerText")
            chk(all(x in m for x in ('교육 관리대장','이러닝','교육 일정 · 만료','자격 관리')),'교육 묶음: 네 화면이 메뉴에 나옴',g[:40])
            await ed(pa,'ellib');chk('기본 강좌 6개' in await txt(pa,'#cfmMsg'),'기본 강좌 추가 확인 창');await pa.click('#cfmOk');await pa.wait_for_timeout(2500)
            n=await pa.locator('#elMain [data-ed="eldoc"]').count();chk(n==6,'기본 강좌 6개 등록',n);await shot(pa,'el_list');await layout(pa,'이러닝 목록','#pEln')
            r=sql("SELECT c.nm,e.rec FROM trn_els e LEFT JOIN trn_courses c ON c.id=e.course ORDER BY e.nm");chk(len(r)==6,'관리대장 과정과 연결',r)
            await pa.locator('#elMain [data-ed="eldoc"]').first.click();await pa.wait_for_timeout(700);await ed(pa,'eledit');await shot(pa,'el_edit');await layout(pa,'강좌 수정','#pEln');await ed(pa,'elcancel');await ed(pa,'elback')
            await pa.locator('[data-ed="elwho"]').first.click();await pa.wait_for_timeout(900);await pa.locator('[data-ed="elst2"][data-v=""]').click();await pa.wait_for_timeout(300);await shot(pa,'el_who');await layout(pa,'수강 현황','#pEln')
            # 직원: 읽고 시험
            pe=await open_as(cke,1440,900,'eln');chk(await pe.locator('[data-ed="ellib"],[data-ed="elnew"],[data-ed="elwho"]').count()==0,'직원 화면에는 등록 · 현황 단추 없음')
            eid=sql("SELECT id FROM trn_els ORDER BY nm LIMIT 1")[0][0];await pe.locator(f'#elMain [data-id="{eid}"]').first.click();await pe.wait_for_timeout(700);await shot(pe,'el_doc');await layout(pe,'강좌 내용','#pEln')
            while await pe.locator('[data-ed="elseen"]').count():await ed(pe,'elseen')
            await shot(pe,'el_ready');await ed(pe,'elgo');q=await pe.locator('.edqz fieldset').count();chk(q>=3 and await pe.locator('[data-ed="elsend"]').is_disabled(),'시험 시작 · 모두 답하기 전에는 제출 불가',q)
            import json as _j
            qz=_j.loads(sql("SELECT qz FROM trn_elv WHERE eid=?",(eid,))[0][0]);AN={x['q']:x['o'][x['a']] for x in qz}
            await pe.evaluate("""A=>{document.querySelectorAll('.edqz fieldset').forEach(f=>{const q=f.querySelector('legend').innerText.replace(/^\\d+\\. /,'').trim(),l=[...f.querySelectorAll('label')].find(l=>l.innerText.trim()===A[q]);if(l)l.querySelector('input').click();});}""",AN);await pe.wait_for_timeout(400);await shot(pe,'el_test')
            await ed(pe,'elsend');await pe.wait_for_timeout(700);t=await txt(pe,'#elMain .edres');chk('합격' in t and '100' in t,'채점 · 합격',t);await shot(pe,'el_result')
            rec=sql("SELECT COUNT(*) FROM trn_recs WHERE uid=?",(uid,))[0][0];lk=sql("SELECT course,rec FROM trn_els WHERE id=?",(eid,))[0];chk(rec==(1 if lk[0] and lk[1] else 0),'이수 기록 자동 등록',[rec,lk])
            if rec:
                await ed(pe,'cert');await pe.wait_for_timeout(500);t=await txt(pe,'#wkPrn');chk('수료증' in t and '한지우' in t and '확인 코드' in t,'수료증 인쇄 미리보기',t[:200]);await shot(pe,'cert');await pe.click('#edPrX')
            # 교육 일정
            await pa.evaluate("go('tsc')");await pa.wait_for_timeout(1200);await shot(pa,'ts');await layout(pa,'교육 일정','#pTsc');await ed(pa,'tsnew');await shot(pa,'ts_new');await layout(pa,'일정 등록','#pTsc')
            await pa.evaluate("__ed.ED.ts.v='ses';__ed.ED.ts.E=null;__ed.tsOpen()");await pa.wait_for_timeout(900);await ed(pa,'tsv','due');await shot(pa,'ts_due');await layout(pa,'미이수 · 만료','#pTsc')
            crs=sql("SELECT id FROM trn_courses LIMIT 1")[0][0];d2=(datetime.date.fromisoformat(td)+datetime.timedelta(days=7)).isoformat()
            st,r,_=call('POST','trn/ts',{'course':crs,'ttl':'1월 집합 교육','d':d2,'d2':'','s':'09:00','e':'12:00','place':'본사 3층 교육장','instr':'김강사','cap':20,'hours':3,'note':'','uids':[uid]},cka);chk(st==200,'일정 등록(서버)',r)
            await pa.evaluate("__ed.ED.ts.v='ses';__ed.ED.ts.L=null;__ed.tsOpen()");await pa.wait_for_timeout(900);chk('본사 3층 교육장' in await txt(pa,'#tsMain'),'일정 표시');await shot(pa,'ts_list')
            await pe.evaluate("go('tsc')");await pe.wait_for_timeout(1000);chk('참석 예정' in await txt(pe,'#tsMain') and await pe.locator('[data-ed="tsnew"]').count()==0,'직원: 참석 예정 표시 · 등록 단추 없음');await shot(pe,'ts_me')
            # 자격
            st,r,_=call('POST','trn/ql/def',{'nm':'푸시백 유도','nm2':'Pushback marshalling','grp':'램프','valid_m':24,'course':'','ojt':2,'ev':1,'tgt':{'all':1}},cka);chk(st==200,'자격 종류 등록',r);qid=sql("SELECT id FROM trn_qs")[0][0]
            st,r,_=call('POST','trn/ql/start',{'qid':qid,'uids':[uid],'d':td},cka);chk(st==200,'교육 시작',r)
            await pa.evaluate("go('qlf')");await pa.wait_for_timeout(1000);await ed(pa,'qfv','all');await shot(pa,'qf_all');await layout(pa,'자격 전체 현황','#pQlf');await ed(pa,'qfv','defs');await shot(pa,'qf_defs');await ed(pa,'qfv','all');await ed(pa,'qfq');await shot(pa,'qf_people');await pa.locator('#qfMain [data-ed="qfone"]').first.click();await pa.wait_for_timeout(800);await ed(pa,'qfact','ojt');await shot(pa,'qf_one');await layout(pa,'자격 상세','#pQlf')
            await pa.fill('#qaN','박교관');await ed(pa,'qfgo');await pa.wait_for_timeout(700);chk('박교관' in await txt(pa,'#qfMain') and '1/2' in await txt(pa,'#qfMain'),'실습 기록',(await txt(pa,'#qfMain'))[:200])
            await pe.evaluate("go('qlf')");await pe.wait_for_timeout(900);chk('푸시백 유도' in await txt(pe,'#qfMain') and await pe.locator('[data-ed="qfact"]').count()==0,'직원: 내 자격만');await shot(pe,'qf_me')
            # 대장 → 수료증 단추
            await pa.evaluate("go('trn')");await pa.wait_for_timeout(1200);await shot(pa,'trn');await layout(pa,'교육 관리대장','#pTrn')
            # 영어 · 휴대폰
            for pgn,tag,sel in (('eln','el','#pEln'),('tsc','ts','#pTsc'),('qlf','qf','#pQlf')):
                pg=await open_as(cka,1440,900,pgn,'en');t=await txt(pg,sel);nm=['개인정보 보호 교육','위험물 교육','한지우','오창우','영업기획팀','본사 3층 교육장','김강사','1월 집합 교육','푸시백 유도','램프'];u=[x for x in t.split('\n') if KO.search(x) and not any(w in x for w in nm)];chk(not u,f'영어 화면({pgn})에 한국어 없음',u[:12]);await shot(pg,tag+'_en');await pg.context.close()
                pm=await open_as(cka,390,844,pgn);await shot(pm,tag+'_m');await layout(pm,f'휴대폰 {pgn}',sel);await pm.context.close()
            pm=await open_as(cke,390,844,'eln');await pm.locator(f'#elMain [data-id="{eid}"]').first.click();await pm.wait_for_timeout(700);await shot(pm,'el_doc_m');await layout(pm,'휴대폰 강좌 내용','#pEln')
            chk(not E,'화면 오류 0',E[:5]);await b.close()
    finally:srv.kill()
    print('\n== shot274:',f'{len(bad)} FAIL {bad}' if bad else 'OK');return 1 if bad else 0
raise SystemExit(asyncio.run(main()))
