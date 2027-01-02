# 3.210.0 회사 운항규정 한도: 입력 · 법정보다 완화 거절 · 해제 · 초기화 · 영어 휴대폰
import asyncio,json,os,re,shutil,sqlite3,subprocess,time
from playwright.async_api import async_playwright
PORT=8997;U=f'http://localhost:{PORT}/';DB='/tmp/s297.db';SH=os.environ.get('SHOT','/tmp');bad=[]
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
            A=await lg();await A.ev("(()=>{CW.view='cf';cwLoad();return 1})()");await A.wait_for_selector('[data-cr="cc.month"]',timeout=30000);await A.wait_for_timeout(300)
            t=await A.inner_text('#cwMain');ck('회사 운항규정 한도 8항목 · 안내','회사 운항규정 한도' in t and await A.locator('[data-cr]').count()==8 and '제128조제1항' in t,t[-900:])
            o=await A.ev(OV);ck('PC 넘침 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/297_pc.png',full_page=True)
            async def put(k,v):await A.fill(f'[data-cr="{k}"]',v)
            await put('cc.year','1300');await A.click('[data-cw="cfsave"]');await A.wait_for_timeout(300);ck('연간 1300: 법정보다 완화라 저장하지 않음','완화할 수 없습니다' in await A.inner_text('#cfM') and not json.loads((sql("SELECT v FROM settings WHERE k='crew_cfg'") or [['{}']])[0][0]).get('rules',{}).get('cc'),await A.inner_text('#cfM'))
            await put('cc.year','');await put('fc.weekly.rest','24');await A.click('[data-cw="cfsave"]');await A.wait_for_timeout(300);ck('운항 주간 휴식 24: 거절','30시간 이상' in await A.inner_text('#cfM'),await A.inner_text('#cfM'))
            await put('fc.weekly.rest','36');await put('cc.month','90');await put('cc.q3','250');await A.ev('cwDraw()');ck('다시 그려도 입력값 유지',await A.input_value('[data-cr="cc.q3"]')=='250' and await A.input_value('[data-cr="fc.weekly.rest"]')=='36')
            await A.click('[data-cw="cfsave"]');await A.wait_for_function("__ev('CW.cfR&&CW.cfg.set.rules.cc&&CW.cfg.set.rules.cc.month===90')",timeout=30000);r=json.loads(sql("SELECT v FROM settings WHERE k='crew_cfg'")[0][0])['rules'];ck('저장: 입력한 항목만',r=={'cc':{'month':90,'q3':250},'fc':{'weekly':{'rest':36}}},r)
            await put('cc.q3','');await A.click('[data-cw="cfsave"]');await A.wait_for_function("__ev('CW.cfg.set.rules.cc.q3===undefined')",timeout=30000);r=json.loads(sql("SELECT v FROM settings WHERE k='crew_cfg'")[0][0])['rules'];ck('비우면 그 항목만 해제',r=={'cc':{'month':90},'fc':{'weekly':{'rest':36}}},r)
            await A.click('[data-cw="cfdef"]');await A.wait_for_timeout(200);ck('기본값으로 초기화: 회사 한도도 비움',await A.input_value('[data-cr="cc.month"]')=='');await A.click('[data-cw="cfsave"]');await A.wait_for_function("__ev('!((CW.cfg.set.rules.cc||{}).month)')",timeout=30000)
            M=await lg('en',(390,844));await M.ev("(()=>{CW.view='cf';cwLoad();return 1})()");await M.wait_for_selector('[data-cr="cc.month"]',timeout=30000);await M.wait_for_timeout(500);o=await M.ev(OV);k=await M.evaluate(KO);ck('영어 · 휴대폰: 한국어 없음 · 넘침 없음',not k and o[0]<=1 and o[1]==0,[k,o]);ck('영어 단위: 일수는 days',await M.evaluate("[...document.querySelectorAll('#cwMain .cfin small')].filter(x=>/days/.test(x.textContent)).length")==3 and 'Sun' not in await M.inner_text('#cwMain'));await M.screenshot(path=f'{SH}/297_m.png',full_page=True);await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\n== shot297: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
