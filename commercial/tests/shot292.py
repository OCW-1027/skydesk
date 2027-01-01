# 3.204.0 자동 편성 한 번에: 페어링이 일부만 있는 달도 「미편성 운항편」으로 보임 · 단추 하나로 생성 · 배정 · 저장 · 한도 이내내 · 미배정 사유와 해결 단추 · 바로 확정
import asyncio,json,os,re,shutil,sqlite3,subprocess,time
from playwright.async_api import async_playwright
PORT=8992;U=f'http://localhost:{PORT}/';DB='/tmp/s292.db';SH=os.environ.get('SHOT','/tmp');bad=[]
def ck(m,c,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False,default=str)[:700]))
    if not c:bad.append(m)
def sql(q,*a):
    c=sqlite3.connect(DB,timeout=20);r=c.execute(q,a).fetchall();c.commit();c.close();return r
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5);E=[]
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def lg(lang='',vp=(1400,950)):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                await A.route(re.compile(r'^'+re.escape(U)+r'(\?.*)?$'),inj);A.ev=lambda x:A.evaluate('s=>__ev(s)',x)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId','ocw');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500)
                await A.ev("go('crw')");await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.wait_for_timeout(400);return A
            OV="[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#pCrw button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]"
            C="(()=>{const C=cwHmCalc();return {nF:C.nF,un:C.un.length,gap:C.gap,seats:C.seats,asg:C.asg,pairs:C.pairs,plan:C.plan}})()"
            async def nxt(A):await A.click('[data-cw="hmmv"][data-v="1"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.wait_for_timeout(500)
            A=await lg();await nxt(A);c=await A.ev(C);t=await A.inner_text('#cwMain')
            ck('페어링이 일부만 있는 달: 미편성 운항편 수를 표시하고 1단계에 머무름',c['pairs']>0 and c['un']>2000 and '미편성 운항편' in t and '1 진행 중' in t and await A.locator('.cwhnext [data-cw="hmau"]').count()==1,c)
            await A.click('[data-cw="hmun"]');ck('운항편 조회: 40편까지 · 나머지 수',await A.locator('.cwhql .cwhqi').count()==40 and '외 ' in await A.inner_text('.cwhql'))
            o=await A.ev(OV);ck('PC 넘침 없음 · 단추 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            # 취소
            n0=sql("SELECT COUNT(*) FROM cr_pairs")[0][0];await A.click('.cwhnext [data-cw="hmau"]');await A.wait_for_selector('#cfm:not([hidden])',timeout=90000);t=await A.inner_text('#cfm')
            ck('확인 창: 운항편 · 생성할 페어링 · 배정할 인원 · 확정 전에는 승무원에게 보이지 않음','운항편 ' in t and '새로 생성할 페어링' in t and '배정할 인원' in t and '작성 중' in t,t);await A.click('#cfmNo');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000)
            ck('취소하면 저장 없이 첫 화면으로 · 결과 없음',sql("SELECT COUNT(*) FROM cr_pairs")[0][0]==n0 and await A.locator('.cwaur').count()==0)
            # 한도에서 취소 → 오늘 한도까지만 → 이어서
            await A.click('.cwhnext [data-cw="hmau"]');await A.wait_for_selector('#cfm:not([hidden])',timeout=90000);await A.click('#cfmOk');await A.wait_for_timeout(600);t=await A.inner_text('#cfm');ck('저장 한도를 넘으면 금액이 아닌 행 수와 요금제 안내로 한 번 더 확인','1일 저장 한도' in t and '무료 요금제' in t,t)
            await A.click('#cfmNo');await A.wait_for_timeout(700);t=await A.inner_text('#cwMain');ck('진행 화면: 네 단계',await A.locator('.cwaup li').count()==4 and '자동 편성 중입니다' in t,t[:200]);await A.ev("document.querySelector('#cwSide [data-v=bd]').click()");await A.wait_for_timeout(200);ck('진행 중에는 다른 메뉴로 이동하지 않음',await A.ev("CW.view")=='mo')
            await A.wait_for_selector('.cwaur',timeout=500000);c=await A.ev(C);t=await A.inner_text('.cwaur');ck('한도에서 멈추면 이유를 결과에 표시',bool(await A.locator('.cwaur .apwarn').count()) and '한도' in t,[t[:300],c])
            await A.screenshot(path=f'{SH}/292_stop.png',full_page=True);await A.click('.cwhnext [data-cw="hmau"], .cwhrow [data-cw="hmau"] >> nth=0');await A.wait_for_selector('#cfm:not([hidden])',timeout=90000);await A.click('#cfmOk');await A.wait_for_timeout(700)
            if await A.is_visible('#cfm'):await A.click('#cfmOk')
            await A.wait_for_function("document.querySelector('.cwaur')&&!document.querySelector('.cwaup')",timeout=500000);await A.wait_for_timeout(800);c=await A.ev(C);t=await A.inner_text('#cwMain')
            ck('한도를 올리고 이어서 진행: 미편성 0 · 미배정 0 · 확정 단계',c['un']==0 and c['gap']==0 and c['asg']==c['seats']>8000 and await A.locator('.cwhnext [data-cw="hmpub"]').count()==1,[c,t[:500]]);await A.screenshot(path=f'{SH}/292_done.png',full_page=True)
            r=sql("SELECT COUNT(*) FROM wk_duties a JOIN wk_duties b ON a.uid=b.uid AND a.id<b.id AND a.s<b.e AND b.s<a.e WHERE a.src='crew' AND b.src='crew' AND a.st<>'cancel' AND b.st<>'cancel'")[0][0];ck('근무 겹침 0',r==0,r)
            await A.click('[data-cw="hmpub"]');await A.wait_for_selector('#cfm:not([hidden])');ck('확정 확인 창',f"{c['plan']:,}건" in await A.inner_text('#cfm'),[c,await A.inner_text('#cfm')]);await A.click('#cfmOk');await A.wait_for_function("__ev(\"CW.hm&&CW.hm.I&&CW.hm.I.st==='pub'&&CW.drawn===CW.seq\")",timeout=120000);await A.wait_for_timeout(500);ck('첫 화면에서 바로 확정 · 4단계','3 완료' in await A.inner_text('#cwMain') and (await A.ev(C))['plan']==0,(await A.inner_text('#cwMain'))[:300])
            # 인원이 부족한 경우: 서울 기장 20명만 남김(다음 달)
            sql("UPDATE cr_crew SET rnk='FO' WHERE uid IN (SELECT c.uid FROM cr_crew c JOIN hr_emp e ON e.uid=c.uid WHERE c.rnk='CAP' AND e.base IN('ICN','GMP','SEL') LIMIT -1 OFFSET 20)");await A.ev("CW.people=null");await nxt(A);await A.click('.cwhnext [data-cw="hmau"]');await A.wait_for_selector('#cfm:not([hidden])',timeout=90000);q=await A.inner_text('#cfm');ck('확인 창에 부족한 승무원 수 안내','명 부족' in q,q);await A.click('#cfmOk');await A.wait_for_timeout(700)
            if await A.is_visible('#cfm'):await A.click('#cfmOk')
            await A.wait_for_function("document.querySelector('.cwaur')&&!document.querySelector('.cwaup')",timeout=500000);await A.wait_for_timeout(600);t=await A.inner_text('.cwaur');c=await A.ev(C);rs=await A.ev("JSON.stringify(AU.res.open,(k,v)=>k==='rot'?v.length:v)")
            ck('인원 부족: 미배정 수와 사유 · 해결 방법을 결과에 표시',c['gap']>0 and '미배정' in t and await A.locator('.cwaur .cwhrow').count()>=1,[c,t[:600],rs]);print('     사유',rs);await A.screenshot(path=f'{SH}/292_short.png',full_page=True)
            g=A.locator('.cwaur [data-cw="hmaug"]')
            if await g.count():await g.first.click();await A.wait_for_selector('.cwinfo',timeout=20000);ck('페어링 조회 → 그 사유의 첫 페어링',True);await A.click('#cwSide [data-v="hm"]');await A.wait_for_selector('#cwMain .cwhlist',timeout=60000)
            g=A.locator('.cwaur [data-cw="hmaun"]')
            if await g.count():await g.first.click();await A.wait_for_selector('#cwMain .cwmtbl',timeout=60000);ck('필요 인원 조회 → 필요 인원과 명부 비교표',True)
            # 휴대폰 · 영어
            M=await lg('en',(390,844));await nxt(M);o=await M.ev(OV);ko=await M.evaluate("(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#cwMain'),4);let n;while(n=w.nextNode())if(n.parentElement.offsetParent&&/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());return o})()")
            ck('영어 · 휴대폰: 한국어 없음 · 넘침 없음',not ko and o[0]<=1 and o[1]==0,[ko[:5],o]);await M.screenshot(path=f'{SH}/292_en_m.png',full_page=True);await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\n== shot292: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
