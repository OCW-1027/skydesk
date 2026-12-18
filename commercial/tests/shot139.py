# 3.45.2: 단추 반응 점검에서 찾은 것 — 도움말 위에 열려야 할 설정 창이 뒤에 열림 · 같은 이름 함수(histInit)로 죽어 있던 「변경 이력」 단추 · hidden 속성이 먹지 않던 빈 칸 · 「뒤로」 기록 이중 준비
# 실제 로그인(ID 1 · 비밀번호 1), PC 1400 + 휴대폰 390
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
PAGES=['chart','todo','sched','fleet','stn','srp','skp','rtk','sft','kpi','bud','cfg','itg','adm','msg','net','slot','mkt','sup','gpl','fare','live','dash','entry']
TOP="""(id)=>{const e=document.getElementById(id);if(!e||e.hidden)return false;const r=e.getBoundingClientRect(),x=Math.min(Math.max((r.left+r.right)/2,2),innerWidth-2),y=Math.min(Math.max((r.top+r.bottom)/2,2),innerHeight-2),h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h));}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[];n=[0]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if c:n[0]+=1
            else:bad.append(m)
        for (w,h,mob,nm) in [(1400,950,False,'PC'),(390,844,True,'휴대폰')]:
            cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)[:200]))
            await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
            await pg.goto(URL,wait_until='domcontentloaded')
            await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
            await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=30000);await pg.wait_for_timeout(800)
            top=lambda i:pg.evaluate(TOP,i)
            if mob:   # 3.100.2: 휴대폰은 연결 안 된 「팀 공유」 단추를 숨김 — 숨김을 확인한 뒤, 창 겹침 시험만 하려고 단추를 다시 보이게 함
                hid=await pg.evaluate("getComputedStyle(document.getElementById('teamBtn')).display==='none'");print(('ok   ' if hid else 'FAIL ')+f'{nm}: 연결 안 된 팀 공유 단추는 휴대폰에서 숨김')
                if not hid: raise SystemExit(1)
                await pg.add_style_tag(content='#teamBtn{display:inline-flex!important}')
            # 1. 도움말이 열린 채 「내 계정 · 비밀번호 변경」
            await pg.evaluate("go('chart')");await pg.click('#helpBtn');await pg.wait_for_timeout(400);chk(await top('help'),f'{nm}: 도움말 열림')
            await pg.click('#meBtn');await pg.wait_for_timeout(200);await pg.click('#meAcct');await pg.wait_for_timeout(600)
            r=await pg.evaluate("({help:!document.getElementById('help').hidden,acct:!document.getElementById('tmAcct').hidden,pw:!!document.getElementById('acP0')&&document.getElementById('acP0').getBoundingClientRect().width>0})")
            chk(await top('team') and not r['help'] and r['acct'] and r['pw'],f'{nm}: 도움말에서 「내 계정 · 비밀번호 변경」 → 설정 창(내 계정)이 맨 위에 보임 · 비밀번호 칸 보임',r)
            await pg.click('#tmClose');await pg.wait_for_timeout(300)
            # 2. 도움말이 열린 채 「팀 공유」, 다시 누르면 닫힘
            await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#teamBtn');await pg.wait_for_timeout(600)
            chk(await top('team') and await pg.evaluate("document.getElementById('help').hidden"),f'{nm}: 도움말에서 「팀 공유」 → 설정 창이 맨 위에 보임')
            await pg.click('#teamBtn');await pg.wait_for_timeout(400);chk(await pg.evaluate("document.getElementById('team').hidden"),f'{nm}: 「팀 공유」를 다시 누르면 닫힘')
            await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(400);chk(await pg.evaluate("document.getElementById('help').hidden"),f'{nm}: 「도움말」을 다시 누르면 닫힘')
            # 3. 설정 창 위에 도움말을 열었다 닫아도 설정 창은 그대로(「뒤로」 기록 준비가 두 번 돼 닫히던 것)
            await pg.click('#teamBtn');await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(400);ok1=await top('help');await pg.click('#helpClose');await pg.wait_for_timeout(600)
            chk(ok1 and await top('team'),f'{nm}: 설정 창 위에 도움말을 열었다 닫아도 설정 창이 남아 있음');await pg.click('#tmClose');await pg.wait_for_timeout(300)
            # 4. 도움말을 다시 열면 「맨 위로」 단추는 내려가기 전에는 보이지 않음
            await pg.click('#helpBtn');await pg.wait_for_timeout(300);await pg.evaluate("document.getElementById('helpBody').scrollTop=2000");await pg.wait_for_timeout(300);s1=await pg.evaluate("!document.getElementById('helpTop').hidden")
            await pg.click('#helpClose');await pg.wait_for_timeout(300);await pg.click('#helpBtn');await pg.wait_for_timeout(300)
            r=await pg.evaluate("({top:document.getElementById('helpBody').scrollTop,btn:!document.getElementById('helpTop').hidden})");chk(s1 and (r['btn']==(r['top']>=600)),f'{nm}: 도움말 「맨 위로」 단추가 지금 위치와 맞게 보임',r);await pg.click('#helpClose');await pg.wait_for_timeout(300)
            # 5. 인쇄 미리 보기가 열린 채 「팀 공유」
            await pg.evaluate("go('stn')");await pg.wait_for_timeout(400)
            pb=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#pStn button')].find(x=>/인쇄/.test(x.textContent)&&x.getBoundingClientRect().width>0);if(b){b.click();return true;}return false;})()");await pg.wait_for_timeout(500)
            if pb and await pg.evaluate("!document.getElementById('prn').hidden"):
                await pg.click('#teamBtn');await pg.wait_for_timeout(500);chk(await top('team'),f'{nm}: 인쇄 미리 보기에서 「팀 공유」 → 설정 창이 맨 위에 보임');await pg.click('#tmClose')
            else:chk(True,f'{nm}: (인쇄 미리 보기 단추 없음 — 건너뜀)')
            # 6. 예약 입력 「변경 이력」 단추
            await pg.evaluate("go('entry')");await pg.wait_for_timeout(700)
            if not await pg.evaluate("document.getElementById('enHist').getBoundingClientRect().width>0"):await pg.click('#enCond');await pg.wait_for_timeout(300)   # 휴대폰은 조건 줄이 접혀 있음
            await pg.evaluate("document.getElementById('enHist').scrollIntoView({block:'center'})");await pg.click('#enHist');await pg.wait_for_timeout(300)
            m0=await pg.inner_text('#enMsg');chk('먼저 선택' in m0 and await pg.evaluate("document.getElementById('histDlg').hidden"),f'{nm}: 예약 입력 「변경 이력」 — 칸을 고르지 않으면 안내 문구',m0)
            cell=await pg.evaluate("(()=>{const i=document.querySelector('#enTbl input[data-k]');if(!i)return false;i.scrollIntoView({block:'center'});i.focus();return true;})()");await pg.wait_for_timeout(200)
            if cell:
                await pg.evaluate("document.getElementById('enHist').scrollIntoView({block:'center'})");await pg.click('#enHist');await pg.wait_for_timeout(400)
                chk(await pg.evaluate("!document.getElementById('histDlg').hidden"),f'{nm}: 칸을 고른 뒤 「변경 이력」 → 이력 창이 열림')
                await pg.keyboard.press('Escape');await pg.wait_for_timeout(300);chk(await pg.evaluate("document.getElementById('histDlg').hidden"),f'{nm}: 이력 창은 Esc로 닫힘')
                await pg.click('#enHist');await pg.wait_for_timeout(300);await pg.mouse.click(5,h-5);await pg.wait_for_timeout(300);chk(await pg.evaluate("document.getElementById('histDlg').hidden"),f'{nm}: 이력 창은 바깥을 누르면 닫힘')
            else:chk(False,f'{nm}: 예약 입력 표에 입력 칸이 없음')
            # 7. hidden 속성인데 보이는 것이 없어야 함(빈 줄 · 빈 칸)
            leak={}
            for t in PAGES+['team']:
                if t=='team':await pg.evaluate("go('chart')");await pg.click('#meBtn');await pg.wait_for_timeout(150);await pg.click('#meAcct')
                else:await pg.evaluate("t=>go(t)",t)
                await pg.wait_for_timeout(300)
                L=await pg.evaluate("""()=>[...document.querySelectorAll('[hidden]')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.id||e.className||e.tagName)""")
                if L:leak[t]=L[:5]
            chk(not leak,f'{nm}: 전 화면에서 hidden 속성인 것이 보이지 않음(빈 알림 줄 · 빈 칸 · 서버 없는 곳의 Garrula 복구 칸)',leak)
            if await pg.evaluate("!document.getElementById('team').hidden"):await pg.click('#tmClose')
            # 8. 「뒤로」: 화면 이동 뒤 한 번 누르면 앞 화면으로(기록 준비가 한 번만)
            await pg.evaluate("go('chart')");await pg.wait_for_timeout(300);await pg.evaluate("go('fleet')");await pg.wait_for_timeout(300);await pg.go_back();await pg.wait_for_timeout(500)
            chk(await pg.evaluate("!document.getElementById('pgChart').hidden&&document.getElementById('pFleet').hidden"),f'{nm}: 브라우저 「뒤로」 한 번 → 앞 화면(바차트)')
            await cx.close()
        chk(not E,'콘솔 오류 없음',E[:3])
        print(f'\n== shot139: {n[0]} ok / {len(bad)} FAIL',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
