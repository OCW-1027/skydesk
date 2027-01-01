"""3.202.0 자격 요건 관리 화면 — 요건 추가 · 입력 확인 · 페어링 상세의 「필요 자격」 · 수정(사용 안 함) · 삭제 · 권한 · 영어 · 휴대폰. 자료는 shot268이 만든 DB 복사본"""
import asyncio,os,re,shutil,subprocess,time,datetime,sqlite3
from playwright.async_api import async_playwright
PORT=8989;U=f'http://localhost:{PORT}/';DB='/tmp/s289.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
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
            A=await lg('ocw','Garrula-2026');await rq(A)
            ck('메뉴에서 열림 · 처음에는 조건 없음 · 추가 단추',await A.inner_text('#cwTtl')=='자격 요건 관리' and await A.locator('.rqc').count()==0 and await A.locator('[data-cw="rqnew"]').count()==1)
            # 조건을 걸 페어링: 내일 이후 출근하는 2구간 이상 비행 근무의 첫 도착 공항
            P=await A.ev("(async()=>{const T=cwNow(),r=await gApi('GET',`crew/pairs?from=${T+cwDy}&to=${T+3*cwDy}`),p=r.rows.find(x=>x.kind==='flt'&&x.st==='open'&&x.legs.length>=2&&!x.legs[0].dh&&(x.crew||[]).some(c=>c.pos==='CAP'&&c.st!=='cancel'));return {id:p.id,code:p.code,ap:p.legs[0].to,s:p.s}})()")
            await A.click('[data-cw="rqnew"]');await A.wait_for_selector('.rqform');await A.fill('#rqNm','특수 공항 시험');await A.fill('#rqRt','ICNLAX');await A.click('[data-cw="rqsave"]');await A.wait_for_timeout(300)
            t=await A.inner_text('.rqform');ck('자격을 고르지 않으면 저장하지 않고 안내','자격을 선택하세요' in t and await A.ev("cwReqSet().length")==0,t[-200:])
            await A.click('.rqform [data-cw="rqtg"][data-v="q"][data-id="qsE"]');await A.click('[data-cw="rqsave"]');await A.wait_for_timeout(300);t=await A.inner_text('.rqform');ck('노선 모양이 다르면 안내 · 입력한 글은 그대로','ICN-LAX 형식으로' in t and await A.input_value('#rqNm')=='특수 공항 시험' and await A.input_value('#rqRt')=='ICNLAX',t[-200:])
            await A.fill('#rqRt','icn → lax, LAX-ICN');await A.fill('#rqAp',P['ap'].lower());await A.click('[data-cw="rqsave"]');await A.wait_for_selector('.rqc',timeout=8000);t=await A.inner_text('.rqc')
            ck('저장: 카드에 자격 · 자리 · 적용 대상(노선은 ICN-LAX 모양으로 정리)','특수 공항 시험' in t and 'ETOPS' in t and '기장 · 부기장' in t and '전원' in t and 'ICN-LAX, LAX-ICN' in t and P['ap'] in t and await A.locator('.rqform').count()==0,t)
            r=await A.ev("(async()=>{const c=await gApi('GET','crew/cfg');return c.set.reqs})()");ck('서버 저장값',len(r)==1 and r[0]['q']=='qsE' and r[0]['pos']==['CAP','FO'] and r[0]['mode']=='all' and r[0]['rt']==['ICN-LAX','LAX-ICN'] and r[0]['ap']==[P['ap']] and r[0]['on']==1,r)
            await A.screenshot(path=f'{SH}/289_pc.png',full_page=True)
            # 페어링 상세에 「필요 자격」 · 후보에는 자격 없는 사람이 없음(아무도 취득하지 않았으므로 후보 0)
            await A.ev(f"(()=>{{CW.d0=cwStart({P['s']});CW.back='rq';CW.sel='{P['id']}';CW.cand=null;CW.pos='';CW.view='pd';cwSide();cwLoad()}})()");await A.wait_for_selector('.cwinfo',timeout=20000);await A.wait_for_timeout(600);t=await A.inner_text('.cwinfo')
            ck('페어링 상세에 필요 자격 표시','필요 자격' in t and 'ETOPS' in t and '기장 · 부기장 전원' in t,t[:300])
            n=await A.ev(f"(async()=>{{const r=await gApi('GET','crew/cand?pair={P['id']}&pos=CAP');return (r.rows||[]).length}})()");ck('자격을 가진 사람이 없으면 그 편의 기장 후보는 0명',n==0,n)
            # 수정 → 사용 안 함 → 삭제
            await rq(A);await A.click('.rqc [data-cw="rqed"]');await A.wait_for_selector('.rqform');await A.click('.rqform [data-cw="rqtg"][data-v="on"][data-id="0"]');await A.click('.rqform [data-cw="rqtg"][data-v="mode"][data-id="one"]');await A.click('[data-cw="rqsave"]');await A.wait_for_timeout(1500)
            t=await A.inner_text('.rqc');ck('수정: 사용 안 함 · 한 명 이상','사용 안 함' in t and '그중 1명 이상' in t and await A.locator('.rqc.off').count()==1,t)
            n=await A.ev(f"(async()=>{{const r=await gApi('GET','crew/cand?pair={P['id']}&pos=CAP');return (r.rows||[]).length}})()");ck('사용 안 함이면 후보가 다시 나옴',n>0,n)
            o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('PC 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            await A.set_viewport_size({'width':390,'height':844});await A.click('.rqc [data-cw="rqed"]');await A.wait_for_selector('.rqform');await A.wait_for_timeout(300)
            o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('휴대폰 넘침 없음 · 단추 글자 줄바꿈 없음(수정 화면)',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/289_m.png',full_page=True);await A.click('[data-cw="rqcancel"]');await A.set_viewport_size({'width':1400,'height':950})
            # 영어
            G=await lg('ocw','Garrula-2026',lang='en');await rq(G);await G.click('.rqc [data-cw="rqed"]');await G.wait_for_selector('.rqform');t=await G.ev("document.getElementById('cwMain').innerText+' '+document.getElementById('cwTtl').innerText")
            t2=t.replace('특수 공항 시험','').replace('저시정 운항','');ck('영어 화면에 한국어 없음(입력한 이름 · 자격 이름 제외)','Flight requirements' in t and 'At least one of them' in t and not re.search('[가-힣]',t2),re.findall('[^\n]*[가-힣][^\n]*',t2)[:5])
            o=await G.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('영어 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            # 권한: 스케줄 담당(설정 권한 없음)은 보기만
            C=await lg('schedule');await rq(C);ck('설정 권한이 없으면 목록만(추가 · 수정 · 삭제 단추 없음)',await C.locator('.rqc').count()==1 and await C.locator('[data-cw="rqnew"],[data-cw="rqed"],[data-cw="rqdel"]').count()==0)
            B=await lg('captain');await B.ev("go('crw')");await B.wait_for_timeout(2500);ck('승무원 계정에는 메뉴 없음',await B.locator('#cwSide [data-v="rq"]').count()==0)
            # 필수 8 · GPT PR 17: 같은 자격 묶음 안의 기종 알림 — 같은 페어링의 알림을 한 번에 반영하고, 반영한 알림만 닫음(자격 묶음이 달라지는 알림은 그대로)
            q=await A.ev("""(async()=>{const T=cwNow(),r=await cwPairs(T+cwDy,T+8*cwDy),p=(r.rows||[]).find(x=>x.kind==='flt'&&x.st==='open'&&x.legs.filter(l=>!l.dh&&l.ty&&l.k).length>=2);if(!p)return {none:1,n:(r.rows||[]).length,ty:(r.rows||[]).filter(x=>(x.legs||[]).some(l=>l.ty)).length};
              const op=p.legs.filter(l=>!l.dh&&l.ty&&l.k),mk=(id,l,fl)=>({id,kind:'type',k:l.k,d:l.dep,info:{fn:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,ty:'ZZ9',ty0:l.ty,code:p.code,pair:p.id,fl,n:0}});
              CW.al=[mk('t1',op[0],0),mk('t2',op[1],0),Object.assign(mk('t3',op[0],1),{k:'other'})];const g0=gApi,a0=ask,R={closed:[],body:null};
              gApi=async(m,u,b)=>{if(m==='POST'&&u.indexOf('crew/alerts/')===0){R.closed.push(decodeURIComponent(u.slice(12)));return {ok:true};}if(m==='POST'&&u==='crew/pairs/'+p.id){R.body=b;return {ok:true};}return g0(m,u,b);};ask=async t=>{R.q=t;return true;};
              try{await cwAlFix('t1');}finally{gApi=g0;ask=a0;}
              return {closed:R.closed.sort().join(),q:R.q||'',ty:R.body?R.body.legs.filter(l=>!l.dh&&l.k).map(l=>l.ty).join():'',n:op.length,all:p.legs.filter(l=>!l.dh).length,ac:R.body&&R.body.acType,ac0:p.acType};})()""")
            ck('기종 알림: 같은 페어링의 구간 2개를 한 번에 반영 · 반영한 알림 2건만 닫음 · 확인 창에 두 편',q.get('closed')=='t1,t2' and q.get('ty','').split(',')[:2]==['ZZ9','ZZ9'] and q.get('q','').count('→')==2 and (q.get('ac')=='ZZ9')==(q.get('all')==2),q)
            # 삭제
            await A.click('.rqc [data-cw="rqdel"]');await A.wait_for_selector('#cfm:not([hidden])');await A.click('#cfmOk');await A.wait_for_timeout(1500);ck('삭제',await A.locator('.rqc').count()==0 and await A.ev("cwReqSet().length")==0)
            await b.close()
        ck('화면 오류 없음',not errs,errs[:3])
    finally:srv.terminate()
    print(f'\n== shot289: {"모두 통과" if not bad else str(bad)+" FAIL"}');raise SystemExit(1 if bad else 0)
asyncio.run(main())
