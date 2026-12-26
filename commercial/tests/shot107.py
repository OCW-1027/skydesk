# 3.39.0: Garrula 서버 1차 — 첫 관리자 · 시연 자료 · ID 발급 · 임시 비밀번호 변경 · 두 기기 DM 실시간 · 채널 · 업무 카드 · 권한(비공개 · 남의 글 · 전사 공지 · 위조 요청) · 휴대폰
# 시험 서버: node tests/gsrv.mjs (D1 대신 Node 내장 SQLite)
import asyncio,json,os,re,subprocess,time
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8797;URL=f'http://localhost:{PORT}/'
async def main():
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
      async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
            if not c:bad.append(m)
        async def page(w,h,mob=False):
            cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page()
            pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
            await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(800)
            await pg.wait_for_function("window.__g&&window.__g.GS.cfg",timeout=20000);return pg
        api="""async([m,p,body,hdr])=>{const o={method:m,credentials:'same-origin',headers:Object.assign({},hdr===false?{}:{'X-G':'1'})};if(m!=='GET'&&m!=='DELETE'){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body||{});}const r=await fetch('/api/g/'+p,o);let j={};try{j=await r.json();}catch(e){}return [r.status,j];}"""
        A=await page(1440,900)
        await A.click('#grps button[data-g="msg"]');await A.wait_for_timeout(300)
        chk(await A.evaluate("!document.getElementById('mgGate').hidden&&document.getElementById('mgBox').hidden&&!!document.getElementById('gDept')"),'서버가 켜져 있고 계정 없음 → 첫 관리자 만들기 화면')
        await A.fill('#gLid','admin');await A.fill('#gNm','오창우');await A.fill('#gPw','Garrula-2026');await A.fill('#gPw2','Garrula-2026');await A.click('#gGo')
        await A.wait_for_function("window.__g.GS.on&&window.__g.GS.demo",timeout=20000);await A.wait_for_timeout(500)
        r=await A.evaluate("(()=>({gate:document.getElementById('mgGate').hidden,side:[...document.querySelectorAll('#mgSide .mgci')].map(x=>x.dataset.c),head:document.querySelector('#mgHead b')&&document.querySelector('#mgHead b').textContent}))()")
        chk(r['gate'] and 'all' in r['side'] and 'ops' in r['side'] and 'd:영업기획팀' in r['side'] and 'demo_c1' in r['side'] and 'demo_dm1' in r['side'],'관리자 생성 + 시연 자료 → 서버 채널 목록',r)
        st,j=await A.evaluate(api,['POST','setup',{'lid':'x','nm':'x','pw':'Another-pass-1'}]);chk(st==409,'관리자가 생긴 뒤 setup 다시 불가',[st,j])
        st,j=await A.evaluate(api,['POST','msgs',{'ch':'ops','x':'위조'},False]);chk(st==403,'X-G 머리글 없는 변경 요청 거부',[st,j])
        # ID 발급(실제 화면)
        await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gaL');await A.fill('#gaL','sd0102');await A.fill('#gaN','김지점');await A.fill('#gaD','인천공항지점');await A.fill('#gaS','ICN');await A.click('#gaGo')
        await A.wait_for_selector('#gaM b.mono');tmp=await A.inner_text('#gaM b.mono');chk(len(tmp)==10,'ID 발급 → 임시 비밀번호(10자)',tmp)
        await A.click('#mgDx')
        # 기기 B: 휴대폰 390
        B=await page(390,844,True)
        await B.evaluate("go('msg')");await B.wait_for_timeout(300)
        chk(await B.evaluate("!!document.getElementById('gLid')&&!document.getElementById('gDept')"),'B: 로그인 화면')
        await B.fill('#gLid','sd0102');await B.fill('#gPw','wrong-pass-00');await B.click('#gGo');await B.wait_for_timeout(600)
        chk('일치하지 않습니다' in await B.inner_text('#gMsg'),'틀린 비밀번호 → 한 가지 문구')
        await B.fill('#gLid','sd0102');await B.fill('#gPw',tmp);await B.click('#gGo');await B.wait_for_selector('#gOld',timeout=15000)
        chk(True,'임시 비밀번호 → 비밀번호 정하기 화면')
        await B.fill('#gOld',tmp);await B.fill('#gPw','Kim-branch-77');await B.fill('#gPw2','Kim-branch-77');await B.click('#gGo')
        await B.wait_for_function("window.__g.GS.on",timeout=15000);await B.wait_for_timeout(400)
        r=await B.evaluate("(()=>({v:document.getElementById('mgBox').dataset.v,side:[...document.querySelectorAll('#mgSide .mgci')].map(x=>x.dataset.c)}))()")
        chk('s:ICN' in r['side'] and 'd:인천공항지점' in r['side'] and 'demo_c3' not in r['side'] and 'd:영업기획팀' not in r['side'],'B 채널: 내 부서 · 공항만, 남의 비공개 · 다른 부서 없음',r)
        # 권한: B가 A의 비공개 채널 · 다른 부서 · 전사 공지
        st,j=await B.evaluate(api,['GET','chans/demo_c3/msgs']);chk(st==404,'B: 비공개 채널 글 읽기 불가(404)',st)
        st,j=await B.evaluate(api,['GET','chans/'+'d:영업기획팀'.replace(':','%3A')+'/msgs']);chk(st==404,'B: 다른 부서 채널 읽기 불가',st)
        st,j=await B.evaluate(api,['POST','msgs',{'ch':'demo_c3','x':'침입'}]);chk(st==404,'B: 비공개 채널 쓰기 불가',st)
        st,j=await B.evaluate(api,['POST','msgs',{'ch':'all','x':'공지'}]);chk(st==403,'B: 전사 공지 쓰기 불가(관리자만)',st)
        st,j=await B.evaluate(api,['GET','admin/users']);chk(st==404,'B: 관리자 기능 불가',st)
        st,j=await B.evaluate(api,['POST','chans/demo_c3/join']);chk(st==404,'B: 비공개 채널 참여 불가',st)
        # A → B DM(실제 화면: 조직도 → 메시지)
        await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.fill('#gOq','김지점');await A.click('.gp:not([hidden]) [data-dm]');await A.wait_for_timeout(800)
        chk(await A.evaluate("document.querySelector('#mgHead b').textContent")=='김지점','A: 조직도에서 「메시지」 → 김지점 DM')
        await A.fill('#mgIn','김지점님, 오늘 ICN 오후 탑승구 변경 건 확인 부탁드립니다.');await A.press('#mgIn','Enter');await A.wait_for_timeout(800)
        t0=time.time()
        await B.wait_for_function("(()=>{const n=document.getElementById('msgN');return n&&!n.hidden&&+n.textContent>=1;})()",timeout=20000)
        chk(True,f'B: 다른 기기의 DM 도착 → 안 읽음 표시({time.time()-t0:.1f}초)')
        dmid=await A.evaluate("window.__g.cur()")
        await B.tap(f'.mgci[data-c="{dmid}"]');await B.wait_for_timeout(1500)
        r=await B.evaluate("[...document.querySelectorAll('#mgFeed .mgtx')].map(x=>x.textContent)")
        chk(any('탑승구 변경' in x for x in r),'B: DM 내용',r)
        await B.fill('#mgIn','네, 확인해서 바로 회신드리겠습니다.');await B.tap('#mgSend');await B.wait_for_timeout(500)
        await A.wait_for_function("[...document.querySelectorAll('#mgFeed .mgtx')].some(x=>x.textContent.indexOf('바로 회신')>=0)",timeout=15000)
        chk(True,'A: B의 답장이 열린 대화에 바로 보임')
        chk(await A.evaluate("!document.getElementById('msgN')||document.getElementById('msgN').hidden||!document.querySelector('.mgci.on .mgur')"),'A: 보고 있는 대화는 안 읽음으로 세지 않음')
        # 남의 글 수정 · 삭제 불가 / 내 글 수정
        mid=await A.evaluate(f"Object.values(window.__g.GS.msgs).find(p=>p.c==={json.dumps(dmid)}&&p.x.indexOf('탑승구')>=0).id")
        st,j=await B.evaluate(api,['PATCH','msgs/'+mid,{'x':'변조'}]);chk(st==403,'B: 남의 글 수정 불가',st)
        st=await B.evaluate("async id=>{const r=await fetch('/api/g/msgs/'+id,{method:'DELETE',headers:{'X-G':'1'}});return r.status}",mid);chk(st==403,'B: 남의 글 삭제 불가',st)
        await A.hover(f'.mgp[data-id="{mid}"]');await A.click(f'.mgp[data-id="{mid}"] .mgacts [data-act="edit"]');await A.fill('#mgEd','김지점님, 오늘 ICN 오후 탑승구 변경 2건 확인 부탁드립니다.');await A.click('[data-act="edsave"]');await A.wait_for_timeout(500)
        await B.wait_for_function("[...document.querySelectorAll('#mgFeed .mgp')].some(x=>{const t=x.querySelector('.mgtx'),e=x.querySelector('.mged2');return t&&t.textContent.indexOf('변경 2건')>=0&&e&&e.textContent==='수정됨';})",timeout=15000)
        chk(True,'A가 수정한 글이 B 화면에서도 바뀜(글 아래 「수정됨」)')
        # 반응
        await B.evaluate(f"window.__g.react({json.dumps(mid)},'👍')");await A.wait_for_function(f"(window.__g.GS.msgs[{json.dumps(mid)}].re['👍']||[]).length===1",timeout=15000)
        chk(True,'B의 👍 반응이 A에 보임')
        # 공개 채널: B가 참여 → 글
        st,j=await B.evaluate(api,['POST','chans/demo_c1/join']);chk(st==200,'B: 공개 채널 참여',st)
        # 업무 카드: A가 바차트에서 ICN 편 결항 → B(ICN 지점) 공항 채널 · 운항 상황
        L=await A.evaluate("__msg.legs().find(l=>l.from==='ICN'||l.to==='ICN')")
        await A.evaluate(f"__msg.sel({json.dumps(L['id'])})");await A.wait_for_timeout(500);await A.click('button[data-act="cnl"]');await A.wait_for_timeout(800)
        await B.wait_for_function("Object.values(window.__g.GS.msgs).some(p=>p.cd&&p.cd.k==='cnl'&&p.c==='s:ICN')",timeout=15000)
        r=await B.evaluate("Object.values(window.__g.GS.msgs).filter(p=>p.cd&&p.cd.k==='cnl').map(p=>({c:p.c,ln:p.cd.ln}))")
        chk(any(x['c']=='ops' for x in r) and any(x['c']=='s:ICN' for x in r) and r[0]['ln'][-1]=='처리 오창우','결항 카드 → 운항 상황 + ICN 채널, 처리한 사람은 서버가 넣음',r)
        await A.wait_for_function("Object.values(window.__g.GS.msgs).some(p=>p.c==='ops'&&p.p&&/결항 확인/.test(p.x))",timeout=15000)
        chk(True,'시연: 가상 직원이 카드에 답글')
        # 가상 직원 DM 자동 답장
        await A.evaluate("go('msg')");await A.evaluate("window.__g.dm(['b_P05'])");await A.wait_for_timeout(800);await A.fill('#mgIn','내일 오전 기상 브리핑 가능하시겠습니까?');await A.press('#mgIn','Enter')
        await A.wait_for_function("[...document.querySelectorAll('#mgFeed .mgtx')].some(x=>/가능합니다/.test(x.textContent))",timeout=15000);chk(True,'시연: 가상 직원 DM 자동 답장')
        # 휴대폰 화면 넘침
        r=await B.evaluate("document.documentElement.scrollWidth-innerWidth");chk(r<=1,'B 휴대폰 가로 넘침 없음',r)
        # 로그아웃 → 다시 로그인 화면, 세션 무효
        await B.evaluate("window.__g.logout()");await B.wait_for_timeout(500)
        chk(await B.evaluate("!document.getElementById('mgGate').hidden&&!!document.getElementById('gLid')"),'B: Garrula 로그아웃 → 로그인 화면')
        st,j=await B.evaluate(api,['GET','sync?ev=0']);chk(st==401,'로그아웃 뒤 서버 요청 거부',st)
        # 비밀번호 5회 틀림 → 잠금
        for i in range(5): st,j=await B.evaluate(api,['POST','login',{'lid':'sd0102','pw':'nope-nope-'+str(i)}])
        st,j=await B.evaluate(api,['POST','login',{'lid':'sd0102','pw':'Kim-branch-77'}]);chk(st==429,'5회 틀리면 맞는 비밀번호도 잠시 거부',[st,j])
        # 서버가 없을 때(파일판과 같음) → 서버 없이 동작
        chk(not E,'페이지 오류 없음',E[:3])
        await b.close()
        print('결과:', '통과' if not bad else '실패 %d건'%len(bad), bad)
    finally: srv.terminate()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
