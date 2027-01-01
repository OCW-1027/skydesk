"""3.203.0 월간 작업 현황(승무원 스케줄 첫 화면) · 메뉴 5개 그룹 · 휴대폰 메뉴 접기 · 영어 · 권한. 자료는 shot268이 만든 DB 복사본"""
import asyncio,os,re,shutil,subprocess,time,datetime,sqlite3
from playwright.async_api import async_playwright
PORT=8990;U=f'http://localhost:{PORT}/';DB='/tmp/s290.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x)[:600] if x!='' and not c else ''));bad+=0 if c else 1
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    d=sqlite3.connect(DB);d.execute("INSERT OR REPLACE INTO trn_qs(id,nm,u) VALUES('qsE','ETOPS',1)");d.execute("INSERT OR REPLACE INTO trn_qs(id,nm,u) VALUES('qsL','저시정 운항',1)");d.commit();d.close();os.makedirs(SH,exist_ok=True)
    kst=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=9);FIX=datetime.datetime(kst.year,kst.month,kst.day,8,0,tzinfo=datetime.timezone(datetime.timedelta(hours=9)))
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',lang=''):
                cx=await b.new_context(viewport={'width':1400,'height':950});await cx.clock.set_fixed_time(FIX);A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();assert h.count('function floRefresh(){')==1;await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                await A.route(re.compile(r'^'+re.escape(U)+r'(\?.*)?$'),inj);E0=A.evaluate;A.ev=lambda x:E0('s=>__ev(s)',x)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            async def rq(A):
                await A.ev("go('crw')");await A.wait_for_timeout(1500);await A.click('#cwSide [data-v="rq"]');await A.wait_for_selector('#cwMain .rqcs',timeout=30000);await A.wait_for_timeout(300)
            OV="[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#pCrw button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]"
            async def home(A):
                await A.ev("go('crw')");await A.wait_for_selector('#cwMain .cwhtop',timeout=60000);await A.wait_for_timeout(300)
            A=await lg('ocw','Garrula-2026');await home(A)
            nm=await A.ev("(()=>{const d=new Date(cwNow()+cwTz());return [cwYm(cwMonth(cwNow(),1)),cwYm(cwMonth(cwNow(),0))]})()")
            t=await A.inner_text('#cwMain');ck('승무원 스케줄을 열면 첫 화면이 월간 작업 현황 · 다음 달',await A.inner_text('#cwTtl')=='월간 작업 현황' and nm[0] in t and await A.locator('.cwhsteps li').count()==5,t[:200])
            g=await A.ev("[...document.querySelectorAll('#cwSide .gwnav h4')].map(x=>x.textContent)");m=await A.ev("[...document.querySelectorAll('#cwSide .gwnav button')].map(x=>x.dataset.v)")
            ck('메뉴: 5개 그룹 · 맨 위 월간 작업 현황 · 시연 모드는 메뉴에 없음',g==['계획','확정 · 변경','당일 운영','기준 정보','기록 · 점검'] and m[0]=='hm' and 'dm' not in m and m==['hm','mo','bd','pl','pb','al','cg','sw','tm','oc','ap','rs','rq','cf','ck','lm','lg'],[g,m])
            # 이번 달(자료가 있는 달)
            await A.click('[data-cw="hmmv"][data-v="-1"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.wait_for_timeout(500);t=await A.inner_text('#cwMain')
            C=await A.ev("(()=>{const C=cwHmCalc(),I=CW.hm.I||{};return {gap:C.gap,seats:C.seats,asg:C.asg,pairs:C.pairs,fair:C.fair.length,st:I.st,al:I.alerts||0,pub:C.pub,plan:C.plan,Ipairs:I.pairs,Iseats:I.seats}})()")
            ck('이번 달: 페어링 · 자리 수가 서버 월 정보와 같음 · 배정 수 = 자리 − 미배정',nm[1] in t and C['pairs']>0 and C['pairs']==C['Ipairs'] and C['seats']==C['Iseats'] and C['asg']==C['seats']-C['gap'],C)
            st=await A.ev("[...document.querySelectorAll('.cwhsteps li')].map(x=>x.className+'|'+x.querySelector('small').textContent)")
            ck('단계 표시: 1 · 2단계 완료 · 확정된 달은 4단계 완료',st[0].startswith('done') and st[1].startswith('done') and (C['st']!='pub' or st[3].startswith('done')) and sum(1 for x in st if x.startswith('on'))==1,st)
            rows=await A.ev("[...document.querySelectorAll('.cwhrow')].map(x=>x.querySelector('.cwhn').textContent+'|'+x.querySelector(':scope>div>b').textContent)")
            ck('미해결 항목: 미배정 자리 · 인사 · 휴가 변동 · 규정 점검 · 바차트 변경(조건표가 없으면 자격 줄은 없음)',[r.split('|')[1] for r in rows]==['미배정 자리','인사 · 휴가 변동','규정 점검','바차트 변경'] and rows[0].split('|')[0]==f"{C['gap']:,}" and rows[1].split('|')[0]!='–' and rows[2].split('|')[0]=='–' and rows[3].split('|')[0]==f"{C['al']:,}",rows)
            ck('다음 작업 단추는 하나',await A.locator('.cwhnext .btn').count()==1 and await A.locator('.cwhnext .btn.pri').count()==1)
            f=await A.ev("[...document.querySelectorAll('.cwhfg')].map(x=>x.innerText.replace(/\\n/g,' '))")
            ck('배정 형평성: 기지 · 자리 그룹 2개 · 승무시간 · 근무일 · 주말 근무',C['fair']>=2 and len(f)==2 and all('승무시간' in x and '근무일' in x and '주말 근무' in x and '평균' in x for x in f),f[:1])
            await A.click('[data-cw="hmall"]');await A.wait_for_timeout(200);ck('전체 그룹 조회',await A.locator('.cwhfg').count()==C['fair'])
            await A.wait_for_function("!/불러오는 중/.test(document.getElementById('cwhToday').textContent)",timeout=60000);td=await A.inner_text('#cwhToday')
            oc=await A.ev("(()=>{const R=cwOcCalc(cwNow(),[]);return R.n})()");ck('오늘: 당일 통제와 같은 숫자',f"지연 편 {oc['fl']:,}" in td and f"영향 승무원 {oc['crew']:,}" in td and f"규정 초과 예상 {oc['v']:,}" in td,[td,oc])
            o=await A.ev(OV);ck('PC 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/290_pc.png',full_page=True)
            # 미배정 자리 → 페어링(미배정 있음) → 메뉴로 복귀
            if C['gap']:
                await A.click('[data-cw="hmgap"]');await A.wait_for_selector('#cwMain .cwpr',timeout=30000);ck('후보 조회 → 페어링 목록(미배정 있음)',await A.inner_text('#cwTtl')=='페어링' and await A.ev("CW.empty")==1 and await A.locator('.cwpr .cwseat.gap').count()>0)
                await A.click('#cwSide [data-v="hm"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000)
            ck('월간 작업 현황으로 돌아오면 보던 달 유지',nm[1] in await A.inner_text('#cwMain .cwhhead'))
            # 시연 모드는 월간 편성 화면의 단추
            await A.click('#cwSide [data-v="mo"]');await A.wait_for_selector('#cwBar [data-v="dm"]',timeout=60000);await A.click('#cwBar [data-v="dm"]');await A.wait_for_timeout(1500)
            ck('시연 모드: 월간 편성의 단추로 열고, 월간 편성으로 돌아가는 단추',await A.inner_text('#cwTtl')=='시연 모드' and await A.locator('#cwBar [data-v="mo"]').count()==1 and await A.get_attribute('#cwSide [data-v="mo"]','aria-current')=='true')
            # 자격 조건 미충족: 모든 편의 기장에게 아무도 없는 자격을 조건으로 등록
            r=await A.ev("(async()=>{const r=await gApi('POST','crew/cfg',{reqs:[{id:'t1',nm:'시험 조건',q:'qsE',pos:['CAP'],mode:'all',ap:[],rt:[],ty:[],on:1}]});CW.people=null;return r.ok})()")
            await A.click('#cwSide [data-v="hm"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.wait_for_timeout(400)
            q=await A.ev("(()=>{const C=cwHmCalc();return {n:C.qual.length,caps:((CW.hm.pairs||[]).filter(p=>p.st==='open'&&p.kind==='flt').reduce((s,p)=>s+(p.crew||[]).filter(c=>c.st!=='cancel'&&c.pos==='CAP').length,0))}})()")
            rows=await A.ev("[...document.querySelectorAll('.cwhrow')].map(x=>x.querySelector('.cwhn').textContent+'|'+x.querySelector(':scope>div>b').textContent+'|'+x.querySelector(':scope>div>span').textContent)")
            ck('자격 조건 미충족: 배정된 기장 수만큼 · 자격 이름과 「편 조건표 기준」',r and q['n']==q['caps']>0 and rows[1].startswith(f"{q['n']:,}|자격 조건 미충족|ETOPS {q['n']}") and '편 조건표 기준' in rows[1],[q,rows[1]])
            await A.click('[data-cw="hmqual"]');await A.wait_for_selector('.cwhqi');n=await A.locator('.cwhqi').count();t=await A.inner_text('.cwhqi >> nth=0')
            ck('근무 조회: 근무 목록(40건까지) · 승무원 · 자리 · 자격',n==min(40,q['n']) and '기장' in t and 'ETOPS' in t and '자격 없음 · 만료' in t,[n,t])
            await A.click('.cwhqi >> nth=0');await A.wait_for_selector('.cwinfo',timeout=20000);ck('근무를 누르면 페어링 상세 · 목록 단추는 월간 작업 현황으로',await A.inner_text('#cwTtl')!='' and await A.locator('#cwBar [data-cw="v"][data-v="hm"]').count()==1 and await A.get_attribute('#cwSide [data-v="hm"]','aria-current')=='true')
            await A.click('#cwBar [data-cw="v"][data-v="hm"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000)
            await A.ev("(async()=>{await gApi('POST','crew/cfg',{reqs:[]});CW.people=null})()")
            # 규정 점검: 실행 → 그 달 전체 → 돌아오면 건수
            await A.click('[data-cw="hmck"]');await A.wait_for_function("__ev(\"CW.view==='ck'&&!!CW.chk&&CW.drawn===CW.seq\")",timeout=240000);d=await A.ev("[CW.d0===CW.hmYm,CW.days,hmDim(CW.hmYm)]")
            await A.click('#cwSide [data-v="hm"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);rows=await A.ev("[...document.querySelectorAll('.cwhrow')].map(x=>x.querySelector('.cwhn').textContent+'|'+x.querySelector(':scope>div>b').textContent+'|'+(x.querySelector('.btn')||{}).textContent)")
            k=await A.ev("cwHmChk(CW.hmYm)");ck('규정 점검: 그 달 전체를 점검 · 돌아오면 위반 인원 수와 「결과 조회」',d[0] and d[1]==d[2] and k is not None and rows[2]==f"{k['v']:,}|규정 점검|결과 조회",[d,k,rows])
            # 휴대폰: 메뉴 접힘
            await A.set_viewport_size({'width':390,'height':844});await A.ev("cwSide()");await A.wait_for_timeout(300)
            v=await A.ev("[getComputedStyle(document.querySelector('#cwSide .cwnav')).display,document.querySelector('.cwnavtg').offsetParent!==null,document.querySelector('.cwnavtg b').textContent]")
            ck('휴대폰: 메뉴는 접혀 있고 지금 화면 이름과 「메뉴」 단추',v==['none',True,'월간 작업 현황'],v);o=await A.ev(OV);ck('휴대폰 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/290_m.png',full_page=True)
            await A.click('.cwnavtg');await A.wait_for_timeout(200);v=await A.ev("[getComputedStyle(document.querySelector('#cwSide .cwnav')).display,[...document.querySelectorAll('#cwSide .cwnav h4')].filter(x=>x.offsetParent).length]");o=await A.ev(OV)
            ck('휴대폰: 메뉴를 열면 그룹 이름과 함께 · 넘침 없음',v==['flex',5] and o[0]<=1 and o[1]==0,[v,o]);await A.screenshot(path=f'{SH}/290_m2.png',full_page=True)
            await A.click('#cwSide [data-v="rs"]');await A.wait_for_timeout(1500);v=await A.ev("[getComputedStyle(document.querySelector('#cwSide .cwnav')).display,document.querySelector('.cwnavtg b').textContent]");ck('휴대폰: 메뉴를 고르면 닫히고 이름이 바뀜',v==['none','승무원 명부'],v)
            # GPT PR 18: 휴대폰에서도 그 달 전체 점검 · 다른 화면으로 가면 원래 기간
            await A.ev("(()=>{CW.chk=null;CW.chkAt=null;CW.days=3;CW.view='hm';cwLoad()})()");await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.click('.cwhrow [data-cw="hmck"]');await A.wait_for_function("__ev(\"CW.view==='ck'&&!!CW.chk&&CW.drawn===CW.seq\")",timeout=240000)
            d=await A.ev("[CW.days,hmDim(CW.hmYm)]");await A.ev("(()=>{CW.view='hm';cwLoad()})()");await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);k=await A.ev("[cwHmChk(CW.hmYm)!==null,CW.days]");ck('휴대폰: 규정 점검은 그 달 전체 · 돌아오면 건수 표시 · 기간은 원래대로',d[0]==d[1] and k==[True,3],[d,k])
            await A.set_viewport_size({'width':1400,'height':950})
            # 영어
            G=await lg('ocw','Garrula-2026',lang='en');await home(G);await G.click('[data-cw="hmmv"][data-v="-1"]');await G.wait_for_selector('#cwMain .cwhlist',timeout=60000);await G.wait_for_function("!/Loading/.test(document.getElementById('cwhToday').textContent)",timeout=60000);await G.wait_for_timeout(600)
            t=await G.ev("document.getElementById('cwMain').innerText+' '+document.getElementById('cwTtl').innerText+' '+document.getElementById('cwSide').innerText")
            ck('영어 화면에 한국어 없음','Monthly work status' in t and 'Open items' in t and 'Assignment balance' in t and 'Day of operation' in t and not re.search('[가-힣]',t),re.findall('[^\n]*[가-힣][^\n]*',t)[:6])
            o=await G.ev(OV);ck('영어 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            # 권한
            B=await lg('captain');await B.ev("go('crw')");await B.wait_for_timeout(3000);ck('승무원 계정: 월간 작업 현황 없음 · 내 스케줄부터 · 그룹 이름 없음',await B.locator('#cwSide [data-v="hm"]').count()==0 and await B.inner_text('#cwTtl')=='내 스케줄' and await B.locator('#cwSide .gwnav h4').count()==0)
            await b.close()
        ck('화면 오류 없음',not errs,errs[:3])
    finally:srv.terminate()
    print(f'\n== shot290: {"모두 통과" if not bad else str(bad)+" FAIL"}');raise SystemExit(1 if bad else 0)
asyncio.run(main())
