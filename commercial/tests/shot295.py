# 3.208.0 희망 휴무: 승무원 신청(달력 · 한도 · 저장) · 담당자 현황(날짜별 · 승무원별 · 대신 등록 · 기준) · 계획표와 후보 표시 · 자동 배정 반영 결과 · 확정 후 반영 표시
import asyncio,json,os,re,shutil,sqlite3,subprocess,time
from playwright.async_api import async_playwright
PORT=8995;U=f'http://localhost:{PORT}/';DB='/tmp/s295.db';SH=os.environ.get('SHOT','/tmp');bad=[]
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
            A=await lg();ym=await A.ev("cwIso(cwMonth(cwNow(),1)).slice(0,7)");sql("INSERT INTO settings(k,v,u) VALUES('crew_wish','{\"max\":3,\"close\":28}',1) ON CONFLICT(k) DO UPDATE SET v=excluded.v");sql("DELETE FROM cr_month WHERE ym=?",ym)
            await A.ev("document.querySelector('#cwSide [data-v=ws]').click()");await A.wait_for_selector('.wsg',timeout=30000);await A.wait_for_timeout(300)
            due=await A.ev("WSV.d.open")
            if not due:await A.click('[data-cw="wsmv"][data-v="1"]');await A.wait_for_function("__ev('WSV.d&&WSV.d.open&&CW.drawn===CW.seq')",timeout=30000)
            t=await A.inner_text('#cwMain');ck('승무원 신청 화면: 안내 · 달력','쉬고 싶은 날짜를 선택' in t and await A.locator('.wsg button').count()>=28,t[:300]);ck('저장 단추는 변경 전 비활성',await A.is_disabled('[data-cw="wssave"]'))
            for n in (4,9,14):await A.click(f'.wsg button >> nth={n}')
            await A.click('.wsg button >> nth=20');ck('한도 3일 · 넷째 날은 선택되지 않음',await A.locator('.wsg button[aria-pressed="true"]').count()==3)
            o=await A.ev(OV);ck('PC 넘침 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/295_my.png');await A.click('[data-cw="wssave"]');await A.wait_for_function("__ev('CW.drawn===CW.seq&&WSV.d&&WSV.d.days.length===3')",timeout=30000);ck('저장 · 다시 불러와도 3일',len(sql("SELECT d FROM cr_wish"))==3)
            # 담당자: 시연 승무원 신청 자료를 넣고 현황
            ym=await A.ev("wsYm()");sql("DELETE FROM cr_wish");sql("INSERT INTO cr_wish(uid,d,by_uid,t) SELECT uid, ?||'-'||substr('0'||(1+(rowid*7+x.n*9)%28),-2), uid, 1 FROM hr_emp, (SELECT 0 n UNION SELECT 1 UNION SELECT 2) x WHERE job IN ('fc','cc') AND rowid%3=0 ON CONFLICT DO NOTHING",ym);tot=sql("SELECT COUNT(*) FROM cr_wish")[0][0]
            await A.ev("document.querySelector('#cwSide [data-v=wm]').click()");await A.wait_for_selector('.wslist',timeout=30000);await A.wait_for_timeout(300);t=await A.inner_text('#cwMain');ck('담당자 현황: 신청 인원 · 일수 · 가장 많은 날',f'{tot:,}일' in t and '신청이 가장 많은 날' in t,[tot,t[:300]]);o=await A.ev(OV);ck('담당자 PC 넘침 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/295_mgr.png',full_page=True)
            await A.click('.wsg button >> nth=7');n=await A.locator('.wslist>div').count();ck('날짜를 누르면 그날 신청한 승무원만',1<=n<=60 and await A.locator('.wslist>div').first.locator('.cwk').count()>=1,n);await A.click('h4 [data-cw="wspick"]')
            await A.click('[data-cw="wsedit"] >> nth=0');await A.wait_for_selector('[data-cw="wsback"]');c0=await A.locator('.wsg button[aria-pressed="true"]').count();await A.click('.wsg button[aria-pressed="true"] >> nth=0');await A.click('[data-cw="wssave"]');await A.wait_for_selector('.wslist',timeout=30000);ck('대신 수정: 한 날 해제',sql("SELECT COUNT(*) FROM cr_wish")[0][0]==tot-1,[c0,tot])
            await A.fill('#wsMax','4');await A.click('[data-cw="wscfg"]');await A.wait_for_function("__ev('CW.drawn===CW.seq&&WSV.all&&WSV.all.max===4')",timeout=30000);ck('신청 기준 저장',True)
            # 자동 배정 반영
            await A.ev("(()=>{CW.view='mo';CW.moYm=WSV.ym;CW.moScope='PUS';CW.moGen=null;CW.moOut=null;cwLoad();return 1})()");await A.wait_for_selector('[data-cw="morun"]',timeout=60000);await A.click('[data-cw="morun"]');await A.wait_for_selector('.cwledsum',timeout=300000);t=await A.inner_text('.cwledsum');w=json.loads(await A.ev("JSON.stringify(CW.moOut.led)"));ck('자동 배정 결과에 희망 휴무 반영 일수','희망 휴무' in t and w['wT']>0 and w['wX']<=w['wT']*.2,[t,w]);print('     ',t,w)
            # 계획표 표시
            await A.ev("(()=>{CW.view='bd';CW.d0=WSV.ym;CW.days=14;cwLoad();return 1})()");await A.wait_for_selector('.cwboard .cwwish',timeout=60000);o=await A.ev(OV);ck('스케줄 계획에 희망 휴무 표시 · 넘침 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/295_bd.png')
            # 확정된 달: 반영 표시
            sql("INSERT INTO cr_wish(uid,d,by_uid,t) SELECT id, ?||'-05','x',1 FROM users WHERE lid='ocw' ON CONFLICT DO NOTHING",ym);sql("INSERT INTO cr_month(ym,st,pub_t,u) VALUES(?,'pub',5,5) ON CONFLICT(ym) DO UPDATE SET st='pub',pub_t=5",ym);await A.ev("(()=>{CW.view='ws';cwLoad();return 1})()");await A.wait_for_function("__ev('CW.drawn===CW.seq&&WSV.d&&WSV.d.pub')",timeout=30000);t=await A.inner_text('#cwMain');ck('확정 후: 반영 결과 표시 · 변경 불가','반영되었습니다' in t and await A.locator('[data-cw="wssave"]').count()==0,t[:200])
            sql("UPDATE cr_month SET st='draft',pub_t=0 WHERE ym=?",ym);M=await lg('en',(390,844));await M.ev(f"(()=>{{CW.view='ws';WSV.ym=cwMonth(cwNow(),{'1' if due else '2'});cwLoad();return 1}})()");await M.wait_for_selector('.wsg',timeout=30000);o=await M.ev(OV);k=await M.evaluate(KO);ck('영어 · 휴대폰 신청: 한국어 없음 · 넘침 없음',not k and o[0]<=1 and o[1]==0,[k,o]);await M.screenshot(path=f'{SH}/295_m1.png')
            await M.ev("(()=>{CW.view='wm';cwLoad();return 1})()");await M.wait_for_selector('.wslist',timeout=30000);o=await M.ev(OV);ck('영어 · 휴대폰 현황: 넘침 없음',o[0]<=1 and o[1]==0,o);await M.screenshot(path=f'{SH}/295_m2.png');await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\n== shot295: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
