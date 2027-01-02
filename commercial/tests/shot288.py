"""3.200.0 당일 통제 — 지연 · 결항 가정 → 뒤따르는 편 · 영향받는 승무원 · 한도 초과 예상 → 대안(출근 시각 · 대기 호출 · 교환 후보 · 기재 대응안), 대기 호출 저장, 권한, 영어, 휴대폰.
자료는 shot268이 만든 DB를 복사해 씀. 화면 시각은 오늘 08:00(회사 시각)으로 고정 — 그 뒤의 편에는 아직 실제 시각이 없어 가정을 추가할 수 있음"""
import asyncio,os,re,shutil,subprocess,time,datetime,sqlite3,json
from playwright.async_api import async_playwright
PORT=8988;U=f'http://localhost:{PORT}/';DB='/tmp/s288.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x)[:600] if x!='' and not c else ''));bad+=0 if c else 1
def sql(q,a=()):
    d=sqlite3.connect(DB,timeout=10);r=d.execute(q,a).fetchall();d.close();return r
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    os.makedirs(SH,exist_ok=True)
    kst=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=9);FIX=datetime.datetime(kst.year,kst.month,kst.day,8,0,tzinfo=datetime.timezone(datetime.timedelta(hours=9)))
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',vp=(1400,950),lang=''):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});await cx.clock.set_fixed_time(FIX);A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();assert h.count('function floRefresh(){')==1;await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                await A.route(re.compile(r'^'+re.escape(U)+r'(\?.*)?$'),inj);E0=A.evaluate;A.ev=lambda x:E0('s=>__ev(s)',x)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            async def oc(A):
                await A.ev("go('crw')");await A.wait_for_timeout(1500);await A.click('#cwSide [data-v="oc"]');await A.wait_for_selector('#cwMain .ocin',timeout=30000);await A.wait_for_timeout(400)
            A=await lg('ocw','Garrula-2026');await oc(A)
            r=await A.ev("""(()=>{const T=cwNow(),R=cwOcCalc(T,[]),st={};R.rows.forEach(x=>st[x.st]=(st[x.st]||0)+1);const w=R.PR.filter(q=>q.p.kind==='flt'&&q.crew.length&&q.p.s>T-12*cwH&&q.p.s<T+24*cwH),nm=w.filter(q=>q.G.some(z=>!z.g.dh&&!z.x)).length;
              const base=R.rows.filter(x=>x.F.some(v=>v.f.some(f=>!['FC_FDP','FC_FDP24','FC_FT24','FC_REST','FC_RESTFAC','CC_FDP','CC_REST'].includes(f.code)))).length;return {now:cwIso(T),n:R.n,st,w:w.length,nm,base,fut:Object.values(R.X).filter(x=>x.fixD&&x.l.dep0*6e4>T+6e4).length};})()""")
            print('    ',r);ck('오늘 근무의 구간이 모두 바차트 편과 이어짐 · 앞날 편에는 실제 시각 없음',r['w']>=30 and r['nm']==0 and r['fut']==0,r);ck('누적 한도 종류는 표시하지 않음',r['base']==0,r)
            # 가정에 쓸 근무: 2시간 후 ~ 9시간 후 출근, 2구간 이상, 승무원 4명 이상, 베이스에 대기 승무원이 있는 것
            c=await A.ev("""(()=>{const T=cwNow(),R=cwOcCalc(T,[]),L=R.PR.filter(q=>q.p.kind==='flt'&&q.crew.length>=4&&q.G.length>=2&&q.G.every(z=>z.x&&!z.x.fixD&&!z.x.cnl)&&q.p.s>T+2*cwH&&q.p.s<T+9*cwH&&cwBaseOf(q.p.base)==='SEL');
              for(const q of L)for(const m of [240,300,360,420,480]){const S=[{id:q.G[0].x.l.id,fn:q.G[0].g.fl,kind:'dl',min:m}],R2=cwOcCalc(T,S),x=R2.rows.find(y=>y.q.p.id===q.p.id);if(!x||x.st!=='v'||!x.F.some(v=>v.f.some(f=>f.duty===q.p.id)))continue;const a=cwOcAlt(R2,x);if(a.sby.some(s=>s.cands.length)&&a.rep&&a.rep.ok)return {pid:q.p.id,code:q.p.code,fn:q.G[0].g.fl,fn2:q.G[1].g.fl,min:m,n:L.length};}return {n:L.length};})()""")
            print('    ',c);ck('가정에 쓸 근무 찾음',bool(c.get('pid')),c)
            if not c.get('pid'):raise SystemExit(1)
            # 잘못된 입력
            await A.fill('#ocFn','ZZ999');await A.click('[data-cw="ocadd"][data-v="dl"]');await A.wait_for_timeout(300);await A.fill('#ocFn',c['fn']);await A.fill('#ocMn','3');await A.click('[data-cw="ocadd"][data-v="dl"]');await A.wait_for_timeout(300)
            ck('없는 편 · 5분보다 짧은 지연은 넣지 않음',await A.ev("OC.S.length")==0)
            await A.fill('#ocFn',c['fn'].lower());await A.fill('#ocMn',str(c['min']));await A.click('[data-cw="ocadd"][data-v="dl"]');await A.wait_for_selector(f'.occ[data-pair="{c["pid"]}"]',timeout=8000)
            card=A.locator(f'.occ[data-pair="{c["pid"]}"]');t=await card.inner_text();chip=await A.locator('.occhip').inner_text()
            ck('가정을 넣으면 표시 · 그 근무가 「한도 초과 예상」',c['fn'] in chip and f'{c["min"]}분 지연' in chip and '한도 초과 예상' in t and '비행근무시간' in t and '지연 가정' in t,t[:400])
            ck('뒤따르는 편도 늦어짐(같은 기재 또는 승무원 연결)',('같은 기재' in t or '승무원 연결' in t) and c['fn2'] in t,t[:400])
            k=await A.ev("(()=>{const R=CW.ocR;return {n:R.n,fl:R.fl.some(f=>f.x.why&&f.x.why.k==='sc')}})()");ck('요약 숫자: 초과 예상 인원 · 지연 편에 가정한 편',k['n']['v']>=2 and k['fl'],k)
            await card.locator('[data-cw="ocalt"]').click();await A.wait_for_selector('.ocalts',timeout=5000);t=await A.locator('.ocalts').inner_text()
            ck('대안: 출근 시각 조정 · 대기 승무원 호출 · 기재 대응안','출근 시각 조정' in t and '대기 승무원 호출' in t and '기재 대응안' in t and await A.locator('[data-cw="occall"]').count()>=1,t[:500])
            await A.screenshot(path=f'{SH}/288_pc.png',full_page=True)
            o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('PC 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            # 대기 호출
            w=await A.ev(f"(()=>{{const a=OC.alt['{c['pid']}'],s=a.sby.find(x=>x.cands.length);return {{old:s.c.id,ouid:s.c.uid,nuid:s.cands[0].y.uid,sb:s.cands[0].y.id,rs:a.rs,n:CW.ocR.rows.find(x=>x.q.p.id==='{c['pid']}').F.length}}}})()")
            await A.locator(f'[data-cw="occall"][data-v="{w["old"]}"]').click();await A.wait_for_selector('#cfm:not([hidden])');q=await A.inner_text('#cfm');ck('확인 창에 출근 시각과 알림 안내','알림을 발송하시겠습니까' in q and '출근 시각은' in q and '알림' in q,q[:200]);await A.click('#cfmOk');await A.wait_for_timeout(4000)
            n=sql("SELECT st,s FROM wk_duties WHERE ref=? AND uid=? AND st<>'cancel'",(c['pid'],w['nuid']));ps=sql("SELECT s FROM cr_pairs WHERE id=?",(c['pid'],))[0][0]
            ck('서버: 새 승무원은 공지됨 · 출근 시각은 늦춘 값, 원래 배정과 대기 근무는 취소',len(n)==1 and n[0][0]=='pub' and n[0][1]==w['rs'] and w['rs']>ps and sql("SELECT st FROM wk_duties WHERE id=?",(w['old'],))[0][0]=='cancel' and sql("SELECT st FROM wk_duties WHERE id=?",(w['sb'],))[0][0]=='cancel',[n,w,ps])
            nt=sql("SELECT COUNT(*) FROM msgs WHERE ch IN (?,?) AND card LIKE '%\"k\":\"crew\"%'",('a:'+w['ouid'],'a:'+w['nuid']))[0][0];dm=[x[0] for x in sql("SELECT COALESCE(demo,0) FROM users WHERE id IN (?,?)",(w['ouid'],w['nuid']))];ck('알림 발송(가상 명부 승무원에게는 보내지 않음)',nt>=sum(1 for x in dm if x!=2),[nt,dm])
            await A.wait_for_selector(f'.occ[data-pair="{c["pid"]}"]',timeout=10000);r2=await A.ev(f"(()=>{{const x=CW.ocR.rows.find(x=>x.q.p.id==='{c['pid']}');return {{n:x.F.length,has:x.F.some(v=>v.c.uid==='{w['nuid']}'),rs:(x.q.crew.find(c=>c.uid==='{w['nuid']}')||{{}}).rs}}}})()")
            ck('다시 계산: 호출한 승무원은 초과 대상에서 빠짐',r2['n']==w['n']-1 and not r2['has'] and r2['rs']==w['rs'],r2)
            # 결항 가정 · 해제
            await A.fill('#ocFn',c['fn']);await A.click('[data-cw="ocadd"][data-v="cx"]');await A.wait_for_timeout(600);t=await A.locator(f'.occ[data-pair="{c["pid"]}"]').inner_text();ck('결항 가정: 같은 편의 지연 가정을 바꾸고 「결항」 표시',await A.ev("OC.S.length")==1 and '결항' in t and '결항 가정' in t,t[:300])
            await A.click('[data-cw="occlr"]');await A.wait_for_timeout(500);ck('가정 해제',await A.ev("OC.S.length")==0 and await A.locator('.occhip').count()==0)
            # 기재 대응안 창
            await A.fill('#ocFn',c['fn']);await A.fill('#ocMn',str(c['min']));await A.click('[data-cw="ocadd"][data-v="dl"]');await A.wait_for_timeout(600);cd=A.locator(f'.occ[data-pair="{c["pid"]}"]')
            if await cd.locator('.ocalts').count()==0:
                await cd.locator('[data-cw="ocalt"]').click();await A.wait_for_timeout(500)
            await cd.locator('[data-cw="ocaog"]').first.click();await A.wait_for_timeout(1500);ck('기재 대응안 창이 열림',await A.ev("!document.getElementById('aogDlg').hidden&&curPage()==='chart'"));await A.ev("closeAog()")
            await A.ev("go('crw')");await A.wait_for_timeout(1200)
            await cd.locator('[data-cw="ocpair"]').first.click();await A.wait_for_timeout(1200);ck('페어링 열기 → 목록 단추로 당일 통제에 돌아옴',c['code'] in await A.inner_text('#cwTtl') and await A.locator('#cwBar [data-v="oc"]').count()==1);await A.click('#cwBar [data-v="oc"]');await A.wait_for_selector('#cwMain .ocin')
            # 휴대폰
            await A.set_viewport_size({'width':390,'height':844});await A.wait_for_timeout(600);await A.ev("(()=>{CW.ocR.rows.filter(r=>r.st==='v').slice(0,2).forEach(r=>OC.open.add(r.q.p.id));cwDraw()})()");await A.wait_for_timeout(400)
            o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length,[...document.querySelectorAll('#cwMain .occ,#cwMain .ocfl')].filter(x=>x.scrollWidth>x.clientWidth+1).length]");ck('휴대폰 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0 and o[2]==0,o);await A.screenshot(path=f'{SH}/288_m.png',full_page=True)
            # 영어
            await A.set_viewport_size({'width':1400,'height':950});G=await lg('ocw','Garrula-2026',lang='en');await oc(G);await G.fill('#ocFn',c['fn']);await G.fill('#ocMn',str(c['min']));await G.click('[data-cw="ocadd"][data-v="dl"]');await G.wait_for_timeout(600)
            await G.ev("(()=>{const R=cwOcCalc(cwNow(),[]),x=Object.values(R.X).find(x=>!x.fixD&&!x.cnl&&!OC.S.some(s=>s.id===x.l.id)&&x.l.dep0*6e4>cwNow()+3*cwH);OC.S.push({id:x.l.id,fn:x.l.fn,kind:'cx',min:0});cwDraw();CW.ocR.rows.filter(r=>r.st==='v'||r.st==='w').forEach(r=>OC.open.add(r.q.p.id));cwDraw()})()");await G.wait_for_timeout(500)
            t=await G.ev("(()=>{let t=document.getElementById('cwMain').innerText+' '+document.getElementById('cwTtl').innerText+' '+document.getElementById('cwSide').innerText;const N=[...new Set((CW.people||[]).map(p=>p.nm))].sort((a,b)=>b.length-a.length);for(const n of N)t=t.split(n).join('');return t})()")
            ck('영어 화면에 한국어 없음(이름 제외)','Day-of control' in t and 'Limit exceeded' in t and 'Call standby crew' in t and not re.search('[가-힣]',t),re.findall('[^\n]*[가-힣][^\n]*',t)[:6]);await G.screenshot(path=f'{SH}/288_en.png',full_page=True)
            o=await G.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('영어 PC 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            await G.set_viewport_size({'width':390,'height':844});await G.wait_for_timeout(600);o=await G.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('영어 휴대폰 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await G.screenshot(path=f'{SH}/288_en_m.png',full_page=True)
            # 권한: 승무원 계정에는 메뉴가 없고, 스케줄 담당에게는 있음
            B=await lg('captain');await B.ev("go('crw')");await B.wait_for_timeout(2500);ck('승무원 계정에는 당일 통제가 없음',await B.locator('#cwSide [data-v="oc"]').count()==0 and await B.locator('#cwSide [data-v="my"]').count()==1)
            C=await lg('schedule');await oc(C);ck('스케줄 담당 계정에서 열림',await C.locator('#cwMain .ocin').count()==1)
            await b.close()
        ck('화면 오류 없음',not errs,errs[:3])
    finally:srv.terminate()
    print(f'\n== shot288: {"모두 통과" if not bad else str(bad)+" FAIL"}');raise SystemExit(1 if bad else 0)
asyncio.run(main())
