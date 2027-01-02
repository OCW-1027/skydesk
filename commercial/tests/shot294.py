# 3.207.0 배정 형평성: 3개월 누적 그룹 비교 · 승무원별 지수 · 정렬 · 검색 · 내 스케줄의 내 값과 그룹 평균 · 월간 편성 결과의 지수 요약
import asyncio,json,os,re,shutil,sqlite3,subprocess,time
from playwright.async_api import async_playwright
PORT=8994;U=f'http://localhost:{PORT}/';DB='/tmp/s294.db';SH=os.environ.get('SHOT','/tmp');bad=[]
def ck(m,c,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False,default=str)[:700]))
    if not c:bad.append(m)
def sql(q,*a):
    c=sqlite3.connect(DB,timeout=20);r=c.execute(q,a).fetchall();c.commit();c.close();return r
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    sql("INSERT INTO hr_emp(uid,job,base,st,u) SELECT id,'cc','ICN','on',1 FROM users WHERE lid='ocw' ON CONFLICT(uid) DO UPDATE SET job='cc',base='ICN'");sql("INSERT OR REPLACE INTO cr_crew(uid,rnk,types,u) SELECT id,'CC','[]',1 FROM users WHERE lid='ocw'")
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
                await A.ev("go('crw')");await A.wait_for_timeout(1500);await A.ev("CW.view='hm';cwLoad()");await A.wait_for_selector('#cwMain .cwhlist',timeout=60000);await A.wait_for_timeout(400);return A
            OV="[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#pCrw button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]"
            KO="(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#cwMain'),4);let n;while(n=w.nextNode())if(n.parentElement.offsetParent&&/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());return o})()"
            A=await lg();await A.click('.cwhfair [data-cw="hmgo"][data-v="eq"]');await A.wait_for_selector('#cwMain .cwledg',timeout=60000);t=await A.inner_text('#cwMain')
            ck('첫 화면의 단추로 이동 · 3개월 범위 · 그룹 비교표','2026년 12월 ~ 2027년 2월' in t and await A.locator('.cwledg tbody tr').count()>=8 and '비교 대상' in t,t[:500]);o=await A.ev(OV);ck('PC 넘침 없음 · 단추 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/294_group.png',full_page=True)
            g=A.locator('.cwledg tr:has-text("객실") [data-cw="ledg"]');await g.first.click();await A.wait_for_selector('.cwledp');n=await A.locator('.cwledp tbody tr').count();ix=await A.evaluate("[...document.querySelectorAll('.cwledp .cwledi b')].map(x=>+x.textContent)");ck('승무원별: 지수 높은 순',n>=5 and ix==sorted(ix,reverse=True),[n,ix[:8]])
            await A.click('[data-cw="leds"][data-v="1"]');w=await A.evaluate("[...document.querySelectorAll('.cwledp tbody tr td:nth-child(4)')].map(x=>parseFloat(x.textContent))");ck('주말 · 공휴일 근무 순으로 정렬',len(w)>=5 and w[0]>=w[min(9,len(w)-1)],w[:10]);await A.screenshot(path=f'{SH}/294_crew.png',full_page=True)
            nm=await A.inner_text('.cwledp tbody tr:nth-child(2) b');await A.fill('#cwLedQ',nm);await A.press('#cwLedQ','Enter');await A.wait_for_timeout(200);ck('이름 검색',1<=await A.locator('.cwledp tbody tr').count()<=3 and nm in await A.inner_text('.cwledp'))
            await A.click('.cwledh [data-cw="ledg"]');ck('전체 그룹으로 복귀',await A.locator('.cwledg').count()==1);await A.click('[data-cw="ledmv"][data-v="1"]');await A.wait_for_function("document.querySelector('.cwrange b')&&document.querySelector('.cwrange b').textContent.includes('2027년 3월')",timeout=60000);ck('다음 달로 이동',True)
            # 월간 편성 미리 보기: 지수 요약
            await A.ev("(()=>{CW.view='mo';CW.moYm=cwMonth(cwNow(),1);CW.moScope='ALL';CW.moGen=null;CW.moOut=null;return 1})()");await A.ev("cwLoad()");await A.wait_for_selector('[data-cw="morun"]',timeout=60000);await A.click('[data-cw="morun"]');await A.wait_for_selector('.cwledsum',timeout=300000);t=await A.inner_text('.cwledsum');ck('자동 배정 결과: 형평성 지수 요약','형평성 지수' in t and '최대' in t,t);print('     ',t)
            x=await A.ev("JSON.stringify({open:CW.moOut.stats.open,n:CW.moOut.rows.length,f:CW.moOut.fixN,s:CW.moOut.swN})");print('     ',x);await A.screenshot(path=f'{SH}/294_mo.png',full_page=True)
            # 내 스케줄
            await A.ev("(()=>{CW.view='my';CW.my=null;cwLoad();return 1})()");await A.wait_for_selector('.cwledmy',timeout=20000);t=await A.inner_text('.cwledmy');ck('내 스케줄: 내 값과 같은 그룹 평균',await A.locator('.cwledr').count()==4 and '평균' in t and '형평성 지수' in t,t);await A.screenshot(path=f'{SH}/294_my.png',full_page=True)
            # 휴대폰 · 영어
            M=await lg('en',(390,844));await M.ev("(()=>{CW.view='eq';CW.ledYm=cwMonth(cwNow(),0);cwLoad();return 1})()");await M.wait_for_selector('.cwledg',timeout=60000);o=await M.ev(OV);k=await M.evaluate(KO);ck('영어 · 휴대폰 그룹: 한국어 없음 · 넘침 없음',not k and o[0]<=1 and o[1]==0,[k[:6],o]);await M.screenshot(path=f'{SH}/294_m1.png',full_page=True)
            await M.click('.cwledg [data-cw="ledg"] >> nth=0');await M.wait_for_selector('.cwledp');o=await M.ev(OV);ck('영어 · 휴대폰 승무원별: 넘침 없음',o[0]<=1 and o[1]==0,o);await M.screenshot(path=f'{SH}/294_m2.png')
            await M.ev("(()=>{CW.view='my';CW.my=null;cwLoad();return 1})()");await M.wait_for_selector('.cwledmy',timeout=60000);k=[x for x in await M.evaluate(KO.replace("#cwMain'","#cwMain .cwledmy'"))];o=await M.ev(OV);ck('영어 · 휴대폰 내 현황: 한국어 없음 · 넘침 없음',not k and o[0]<=1,[k,o]);await M.locator('.cwledmy').screenshot(path=f'{SH}/294_m3.png');await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\n== shot294: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
