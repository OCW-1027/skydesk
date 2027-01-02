# 3.209.0 부분 재편성: 시각 변경 · 결항 · 추가편 · 휴가 변동을 한 번에 제안 → 적용. 저장 전에는 변경 없음 · 적용 후 페어링 · 배정 · 알림 상태 · 근무 겹침 0
import asyncio,json,os,re,shutil,sqlite3,subprocess,time
from playwright.async_api import async_playwright
PORT=8996;U=f'http://localhost:{PORT}/';DB='/tmp/s296.db';SH=os.environ.get('SHOT','/tmp');bad=[]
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
            KO="(()=>{const o=[],w=document.createTreeWalker(document.querySelector('#cwMain .cwprop'),4);let n;while(n=w.nextNode())if(n.parentElement.offsetParent&&/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());return o})()"
            H=3600000;D=86400000;t12=1799679600000  # 2027-01-12 00:00 KST
            def q1(q,*a):
                r=sql(q,*a);return r[0] if r else None
            # 시나리오 자료: ① 시각 변경(마지막 구간 40분 지연) ② 결항(하루짜리 로테이션 전체) ③ 추가편 ④ 휴가
            P1=q1("SELECT id,code,legs,s,e FROM cr_pairs WHERE st='open' AND kind='flt' AND s>=? AND s<? AND rot=code ORDER BY s LIMIT 1 OFFSET 1",t12+6*H,t12+D);L1=json.loads(P1[2]);k1=L1[-1]['k'].split('|')
            P2=q1("SELECT id,code,legs FROM cr_pairs WHERE st='open' AND kind='flt' AND s>=? AND s<? AND rot=code AND id<>? ORDER BY s LIMIT 1",t12+D+6*H,t12+2*D,P1[0]);L2=json.loads(P2[2])
            W=q1("SELECT w.uid,w.ref,w.pos,u.nm,w.note FROM wk_duties w JOIN users u ON u.id=w.uid JOIN cr_pairs p ON p.id=w.ref WHERE w.src='crew' AND w.st='pub' AND w.kind='flt' AND w.pos='CC' AND w.s>=? AND w.s<? AND p.rot=p.code AND p.base='SEL' ORDER BY w.s LIMIT 1",t12+3*D+6*H,t12+4*D)
            sql("INSERT INTO hr_moves(id,uid,d,kind,chg,note,by_uid,applied,t) VALUES('mvl1',?,'2027-01-15','leave','{}','','x',0,1),('mvl2',?,'2027-01-17','back','{}','','x',0,2)",W[0],W[0])
            X1=q1("SELECT w.uid,u.nm,w.pos FROM wk_duties w JOIN users u ON u.id=w.uid WHERE w.ref=? AND w.st='pub' AND w.pos='FO'",P1[0]);sql("INSERT INTO wk_duties(id,uid,kind,s,e,src,ref,st,ym,note,pos,legs,by_uid,t,u) VALUES('zz1',?,'gnd',?,?,'crew','','pub','2027-01','지상 근무','','[]','x',1,1)",X1[0],P1[4]+10*60000,P1[4]+3*H)   # 부기장 한 명은 근무 직후 지상 근무 → 40분 지연이면 겹침
            A=await lg();js="""(a)=>{const [k1,L2]=a,leg=(fn,d,from)=>{const x=dnum(d)*1440;return genLegs(x,x+1440).find(l=>l.fn===fn&&l.from===from&&!l.cnl);};const o=[];
              const l=leg(k1[0],k1[1],k1[2]);DB.inst[l.id]=Object.assign(DB.inst[l.id]||{},{dt:40});o.push(l.id);
              for(const g of L2){const q=g.k.split('|'),c=leg(q[0],q[1],q[2]);DB.inst[c.id]=Object.assign(DB.inst[c.id]||{},{c:1});o.push(c.id);}
              DB.pats.push({id:'PX1',sn:'*',fn:'VL9901',fr:'PUS',to:'CJU',dep:600,arr:660,dow:'1234567',ty:'B738',ef:'2027-01-14',et:'2027-01-14',src:'P',kind:'C'},{id:'PX2',sn:'*',fn:'VL9902',fr:'CJU',to:'PUS',dep:740,arr:800,dow:'1234567',ty:'B738',ef:'2027-01-14',et:'2027-01-14',src:'P',kind:'C'});if(typeof grpTouch==='function')grpTouch();return o;}"""
            await A.evaluate("a=>window.__prT=a",[k1,L2]);await A.ev("("+js+")(window.__prT)")
            async def cfm(P):await P.wait_for_selector('#cfm:not([hidden])',timeout=60000);t=await P.inner_text('#cfm');await P.click('#cfmOk');return t
            async def idle(P):await P.wait_for_timeout(500);await P.wait_for_function("__ev('CW.drawn===CW.seq&&!PRV.busy')",timeout=240000);await P.wait_for_timeout(400)
            await A.ev("(()=>{CW.view='al';cwLoad();return 1})()");await idle(A);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_selector('.cwal',timeout=90000);await idle(A);t=await A.inner_text('#cwMain')
            al=json.loads(await A.ev("JSON.stringify((CW.al||[]).map(a=>[a.kind,a.info.fn]))"));hc=json.loads(await A.ev("JSON.stringify((CW.hc||[]).map(c=>[c.nm,c.code]))"))
            ck('편성 필요: 시각 변경 · 결항 · 추가편 · 휴가 변동 감지, 「부분 재편성」 단추',{'time','cnl','add'}<=set(x[0] for x in al) and len(hc)>=1 and await A.locator('[data-cw="prrun"]').count()==1,[al,hc])
            n0=[q1("SELECT COUNT(*),SUM(u) FROM wk_duties")[0],q1("SELECT COUNT(*) FROM cr_pairs")[0]];await A.click('[data-cw="prrun"]');await A.wait_for_selector('.cwprop [data-cw="prapply"]',timeout=240000);t=await A.inner_text('.cwprop');O=json.loads(await A.ev("JSON.stringify({s:PRV.res.stat,skip:PRV.res.SKIP.map(x=>[x.a.kind,x.why]),rel:PRV.res.REL.map(r=>[r.nm,r.rot,r.pos,r.why,r.D.length]),asg:PRV.res.ASG.map(a=>[a.nm,a.rot,a.pos,a.sby,a.isNew]),open:PRV.res.OPEN,chg:PRV.res.CHG.map(x=>[x.P.code,x.bad.length,x.n]),cnl:PRV.res.CNL.map(x=>x.P.code),nw:PRV.res.NEW.map(n=>n.r0.code)})"));print('     ',json.dumps(O,ensure_ascii=False)[:1500])
            ck('제안: 시각 변경 페어링 · 결항 페어링 · 추가편 로테이션 · 휴가자 해제',P1[1] in [x[0] for x in O['chg']] and P2[1] in O['cnl'] and any('VL9901' in c for c in O['nw']) and any(r[0]==W[3] for r in O['rel']),[P1[1],P2[1],W[3]])
            ck('변경된 시각으로 유지할 수 없는 승무원(다음 근무와 겹치는 부기장 포함)만 해제하고 다른 승무원을 배정',[x[2] for x in O['chg'] if x[0]==P1[1]]==[6] and 1<=[x[1] for x in O['chg'] if x[0]==P1[1]][0]<=3 and any(r[0]==X1[1] and r[2]=='FO' for r in O['rel']) and any(a[1]==P1[1] and a[2]=='FO' and a[0]!=X1[1] for a in O['asg']),[O['chg'],O['rel']])
            ck('제안 화면: 네 묶음과 요약 · 저장 전 안내',all(x in t for x in ['부분 재편성 제안','운항편 변경 반영','결항','추가편','승무원 교체','제안 적용']) and '저장되지 않습니다' in t,t[:300])
            ck('휴가자의 자리에 다른 승무원을 배정(같은 직급 · 본인 제외)',any(a[1]==W[4] and a[2]=='CC' and a[0]!=W[3] for a in O['asg']) or any(o['rot']==W[4] for o in O['open']),[W[4],O['asg'][:6]])
            ck('추가편에 승무원 배정',sum(1 for a in O['asg'] if a[4])>=4 or any(o['isNew'] for o in O['open']),O['asg'][:8])
            ck('제안만으로는 저장되지 않음',n0==[q1("SELECT COUNT(*),SUM(u) FROM wk_duties")[0],q1("SELECT COUNT(*) FROM cr_pairs")[0]])
            o=await A.ev(OV);ck('PC 넘침 없음 · 단추 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/296_prop.png',full_page=True)
            await A.set_viewport_size({'width':390,'height':844});await A.wait_for_timeout(400);o=await A.ev(OV);ck('휴대폰 폭 넘침 없음',o[0]<=1 and o[1]==0,o);await A.locator('.cwprop').screenshot(path=f'{SH}/296_prop_m.png');await A.set_viewport_size({'width':1400,'height':950})
            # 제안을 만든 뒤 다른 담당자가 페어링을 수정한 경우: 아무것도 저장하지 않음
            sql("UPDATE cr_pairs SET rev=rev+1 WHERE id=?",P1[0]);await A.click('[data-cw="prapply"]');await cfm(A);await A.wait_for_function("__ev('!PRV.res&&!PRV.busy')",timeout=120000);await idle(A);nt=await A.evaluate("(document.getElementById('toastBox')||{}).innerText||''")
            ck('제안 후 페어링이 수정되었으면 적용하지 않고 다시 실행을 안내','다시 실행' in nt and n0==[q1("SELECT COUNT(*),SUM(u) FROM wk_duties")[0],q1("SELECT COUNT(*) FROM cr_pairs")[0]] and await A.locator('.cwprop').count()==0,nt[-200:])
            await A.click('[data-cw="prrun"]');await A.wait_for_selector('.cwprop [data-cw="prapply"]',timeout=240000)
            # 계산 도중 다른 화면으로 이동해도 「계산 중」 상태가 남지 않음
            await A.ev("(()=>{PRV.res=null;cwPrRun();setTimeout(()=>{CW.view='ck';cwLoad();},30);return 1})()");await A.wait_for_timeout(6000);ck('계산 도중 이동: 상태가 남지 않음',await A.ev("PRV.busy")=='' );await A.ev("(()=>{CW.view='al';cwLoad();return 1})()");await idle(A);await A.click('[data-cw="prrun"]');await A.wait_for_selector('.cwprop [data-cw="prapply"]',timeout=240000)
            # 적용
            await A.click('[data-cw="prapply"]');q=await cfm(A);ck('확인 창: 건수와 알림 대상','변경 반영' in q and '신규 배정' in q,q);await A.wait_for_function("__ev('!!PRV.done&&!PRV.busy')",timeout=300000);await idle(A);t=await A.inner_text('.cwprop');Dn=json.loads(await A.ev("JSON.stringify(PRV.done)"));print('     ',json.dumps(Dn,ensure_ascii=False)[:900])
            ck('적용 결과 표시 · 처리하지 못한 항목 없음','부분 재편성 적용 결과' in t and not Dn['err'],[t[:300],Dn['err'][:4]]);await A.screenshot(path=f'{SH}/296_done.png',full_page=True)
            g=json.loads(q1("SELECT legs FROM cr_pairs WHERE id=?",P1[0])[0]);ck('시각 변경 반영: 마지막 구간 +40분',g[-1]['dep']==L1[-1]['dep']+40*60000 and g[-1]['arr']==L1[-1]['arr']+40*60000,[g[-1]['dep']-L1[-1]['dep']])
            fo=sql("SELECT uid,st FROM wk_duties WHERE ref=? AND pos='FO' AND st IN ('plan','pub')",P1[0]);ck('해제한 부기장 대신 새 부기장(작성 중) · 해제한 사람의 배정은 취소',len(fo)==1 and fo[0][0]!=X1[0] and fo[0][1]=='plan' and q1("SELECT st FROM wk_duties WHERE ref=? AND uid=?",P1[0],X1[0])[0]=='cancel' and q1("SELECT COUNT(*) FROM wk_duties WHERE ref=? AND st='pub'",P1[0])[0]==6-[x[1] for x in O['chg'] if x[0]==P1[1]][0] and q1("SELECT COUNT(*) FROM wk_duties WHERE ref=? AND st IN ('plan','pub')",P1[0])[0]==6,fo)
            ck('결항: 페어링 취소 · 확정 배정은 취소로',q1("SELECT st FROM cr_pairs WHERE id=?",P2[0])[0]=='cancel' and q1("SELECT COUNT(*) FROM wk_duties WHERE ref=? AND st IN ('plan','pub')",P2[0])[0]==0)
            nw=sql("SELECT p.id,p.need,(SELECT COUNT(*) FROM wk_duties w WHERE w.ref=p.id AND w.st='plan') FROM cr_pairs p WHERE p.st='open' AND p.legs LIKE '%VL9901%'");ck('추가편: 페어링 생성 · 작성 중 배정 = 필요 인원',len(nw)==1 and nw[0][2]==sum(json.loads(nw[0][1]).values()),nw)
            ck('휴가자: 휴가 기간 근무 없음 · 그 자리는 다른 승무원(작성 중)',q1("SELECT COUNT(*) FROM wk_duties WHERE uid=? AND src='crew' AND st IN ('plan','pub') AND s>=? AND s<?",W[0],t12+3*D,t12+5*D)[0]==0 and q1("SELECT COUNT(*) FROM wk_duties WHERE ref=? AND pos='CC' AND st IN ('plan','pub')",W[1])[0]==json.loads(q1("SELECT need FROM cr_pairs WHERE id=?",W[1])[0])['CC'] and q1("SELECT COUNT(*) FROM wk_duties WHERE ref=? AND st='plan' AND uid<>?",W[1],W[0])[0]>=1)
            ck('근무 겹침 0',q1("SELECT COUNT(*) FROM wk_duties a JOIN wk_duties b ON a.uid=b.uid AND a.id<b.id AND a.s<b.e AND b.s<a.e WHERE a.src='crew' AND b.src='crew' AND a.st IN ('plan','pub') AND b.st IN ('plan','pub') AND a.s>?",t12-D)[0]==0)
            al2=json.loads(await A.ev("JSON.stringify([(CW.al||[]).map(a=>a.kind),(CW.hc||[]).length])"));ck('처리한 변경은 목록에서 사라짐',len(al2[0])==len(O['skip']) and al2[1]==0,[al2,O['skip']])
            ck('수정 이력에 기록',q1("SELECT COUNT(*) FROM audit WHERE act IN ('cr_unassign','cr_pair_put','cr_pair_del','cr_plan','cr_pair_new') AND t>?",int(time.time()*1000)-600000)[0]>=4)
            await A.click('[data-cw="prgo"]');await A.wait_for_selector('.cwboard',timeout=60000);ck('스케줄 계획 열기',await A.ev("CW.view")=='bd')
            # 변경이 없을 때
            await A.ev("(()=>{CW.view='al';cwLoad();return 1})()");await idle(A);await A.click('[data-cw="prrun"]');await A.wait_for_timeout(1500);ck('변경이 없으면 안내만',await A.locator('.cwprop').count()==0)
            # 영어 · 휴대폰: 추가편 하나
            M=await lg('en',(390,844));await M.ev("(()=>{DB.pats.push({id:'PY1',sn:'*',fn:'VL9911',fr:'PUS',to:'CJU',dep:600,arr:660,dow:'1234567',ty:'B738',ef:'2027-01-18',et:'2027-01-18',src:'P',kind:'C'},{id:'PY2',sn:'*',fn:'VL9912',fr:'CJU',to:'PUS',dep:740,arr:800,dow:'1234567',ty:'B738',ef:'2027-01-18',et:'2027-01-18',src:'P',kind:'C'});if(typeof grpTouch==='function')grpTouch();CW.view='al';cwLoad();return 1})()");await idle(M);await M.click('[data-cw="alscan"]');await cfm(M);await M.wait_for_selector('.cwal',timeout=90000);await idle(M)
            await M.click('[data-cw="prrun"]');await M.wait_for_selector('.cwprop [data-cw="prapply"]',timeout=240000);k=await M.evaluate(KO);o=await M.ev(OV);ck('영어 · 휴대폰 제안: 한국어 없음 · 넘침 없음',not k and o[0]<=1 and o[1]==0,[k[:6],o]);await M.locator('.cwprop').screenshot(path=f'{SH}/296_en_m.png');await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\n== shot296: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
