# 3.45.3 (GPT 62차 S62-03) · 3.45.4 (GPT 63차 S63-03): 겹친 창에서 브라우저 「뒤로」와 Esc — 지금 맨 위에 보이는 창 하나만 닫고, 그 아래 창과 화면은 그대로
# 실제 로그인(ID 1 · 비밀번호 1), PC 1440 + 휴대폰 390. 화면 안의 함수는 부르지 않고 단추 · 키 · 뒤로만 씀(go만 화면 이동용)
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
ST="""(()=>{const o={};['entry','dash','team','prn','help','vid','histDlg','gdlg','cfm'].forEach(i=>{if(!document.getElementById(i).hidden)o[i]=1;});
  o.pg=o.entry?'entry':o.dash?'dash':['pgChart','pStn','pFleet','pTodo'].find(i=>!document.getElementById(i).hidden)||'';
  const L=[...document.querySelectorAll('.help,.gdlg,.mgdlg,.hzbox')].filter(e=>!e.hidden&&e.id).map((e,i)=>({e,i,z:+getComputedStyle(e).zIndex||0})).sort((a,b)=>a.z-b.z||a.i-b.i);o.top=L.length?L[L.length-1].e.id:'';
  let h=document.elementFromPoint(innerWidth/2,innerHeight/2);while(h&&!(h.id&&/^(entry|dash|team|prn|help|vid|histDlg|gdlg|cfm)$/.test(h.id)))h=h.parentElement;o.hit=h?h.id:'';o.root=!!(history.state&&history.state.root);return o;})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();bad=[];n=[0];E=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if c:n[0]+=1
            else:bad.append(m)
        for (w,h,mob,nm) in [(1440,900,False,'PC'),(390,844,True,'휴대폰')]:
            cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)[:200]))
            await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
            await pg.goto(URL,wait_until='domcontentloaded')
            await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
            await pg.fill('#lgId','1');await pg.fill('#lgPw','1');await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=30000);await pg.wait_for_timeout(800)
            st=lambda:pg.evaluate(ST)
            if mob:   # 3.100.2: 휴대폰은 연결 안 된 「팀 공유」 단추를 숨김 — 숨김을 확인한 뒤, 창 겹침 시험만 하려고 단추를 다시 보이게 함
                hid=await pg.evaluate("getComputedStyle(document.getElementById('teamBtn')).display==='none'");print(('ok   ' if hid else 'FAIL ')+f'{nm}: 연결 안 된 팀 공유 단추는 휴대폰에서 숨김')
                if not hid: raise SystemExit(1)
                await pg.add_style_tag(content='#teamBtn{display:inline-flex!important}')
            async def back():
                await pg.go_back();await pg.wait_for_timeout(450)
            async def esc():
                await pg.keyboard.press('Escape');await pg.wait_for_timeout(350)
            async def reset():   # 열린 창을 모두 Esc로 닫고 바차트로
                for _ in range(8):
                    s=await st()
                    if not s['top']:break
                    await esc()
                await pg.evaluate("go('chart')");await pg.wait_for_timeout(500)
            async def hist():    # 예약 입력에서 칸을 고르고 「이 칸의 변경 이력」
                if not await pg.evaluate("document.getElementById('enHist').getBoundingClientRect().width>0"):await pg.click('#enCond');await pg.wait_for_timeout(300)
                await pg.evaluate("(()=>{const i=document.querySelector('#enTbl input[data-k]');i.scrollIntoView({block:'center'});i.focus();})()");await pg.wait_for_timeout(200)
                await pg.evaluate("document.getElementById('enHist').scrollIntoView({block:'center'})");await pg.click('#enHist');await pg.wait_for_timeout(400)
            # 1. 설정 위 도움말 → 뒤로: 도움말만
            await reset();await pg.click('#teamBtn');await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(400);s0=await st();await back();s1=await st()
            chk(s0.get('help') and s0.get('team') and s0['top']=='help' and not s1.get('help') and s1.get('team') and s1['hit']=='team' and s1['pg']=='pgChart',f'{nm}: 설정 위에 도움말 → 뒤로: 도움말만 닫히고 설정은 남음',[s0,s1])
            await back();s2=await st();chk(not s2.get('team') and s2['pg']=='pgChart' and not s2['root'],f'{nm}: 한 번 더 뒤로: 설정이 닫히고 화면은 그대로(사이트를 나가는 자리로 가지 않음)',s2)
            # 2. 설정 · 도움말 · 영상 → 뒤로 3번
            await reset();await pg.click('#teamBtn');await pg.wait_for_timeout(300);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#helpVid');await pg.wait_for_timeout(600)
            s0=await st();await back();s1=await st();await back();s2=await st();await back();s3=await st()
            chk(s0.get('vid') and s0['top']=='vid' and not s1.get('vid') and s1.get('help') and s1.get('team'),f'{nm}: 설정 · 도움말 · 영상 → 뒤로 1: 영상만 닫힘(도움말 · 설정 남음)',[s0,s1])
            chk(not s2.get('help') and s2.get('team'),f'{nm}: 뒤로 2: 도움말만 닫힘(설정 남음)',s2);chk(not s3.get('team') and s3['pg']=='pgChart' and not s3['root'],f'{nm}: 뒤로 3: 설정 닫힘 · 화면 그대로',s3)
            # 2-1. 같은 겹침에서 Esc 3번도 같은 순서
            await pg.click('#teamBtn');await pg.wait_for_timeout(300);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#helpVid');await pg.wait_for_timeout(600)
            await esc();s1=await st();await esc();s2=await st();await esc();s3=await st()
            chk(not s1.get('vid') and s1.get('help') and s1.get('team') and not s2.get('help') and s2.get('team') and not s3.get('team'),f'{nm}: 설정 · 도움말 · 영상 → Esc도 영상 → 도움말 → 설정 순서',[s1,s2,s3])
            # 3. 예약 입력 + 변경 이력 → 뒤로: 이력만
            await reset();await pg.evaluate("go('entry')");await pg.wait_for_timeout(700);await hist();s0=await st();await back();s1=await st()
            chk(s0.get('histDlg') and s0['pg']=='entry' and not s1.get('histDlg') and s1.get('entry') and s1['pg']=='entry',f'{nm}: 예약 입력의 변경 이력 → 뒤로: 이력만 닫히고 예약 입력은 그대로',[s0,s1])
            await back();s2=await st();chk(s2['pg']=='pgChart' and not s2.get('entry'),f'{nm}: 한 번 더 뒤로: 예약 입력에서 바차트로',s2)
            # 4. 변경 이력 위 도움말 → 도움말이 맨 위에 보이고, Esc는 도움말 → 이력 → 예약 입력
            await reset();await pg.evaluate("go('entry')");await pg.wait_for_timeout(700);await hist()
            try:await pg.click('#helpBtn',timeout=4000)
            except Exception as e:chk(False,f'{nm}: 이력 창이 열린 채 도움말 단추를 누를 수 없음')
            await pg.wait_for_timeout(400);s0=await st()
            chk(s0.get('help') and s0.get('histDlg') and s0['top']=='help' and s0['hit']=='help',f'{nm}: 이력 창이 열린 채 도움말을 열면 도움말이 맨 위에 보임(이력 창 뒤에 깔리지 않음)',s0)
            await esc();s1=await st();await esc();s2=await st();await esc();s3=await st()
            chk(not s1.get('help') and s1.get('histDlg') and s1.get('entry') and s1['hit']=='histDlg',f'{nm}: Esc 1: 도움말만 닫힘(이력 · 예약 입력 남음)',s1);chk(not s2.get('histDlg') and s2.get('entry'),f'{nm}: Esc 2: 이력만 닫힘(예약 입력 남음)',s2);chk(not s3.get('entry'),f'{nm}: Esc 3: 예약 입력 닫힘',s3)
            # 5. 변경 이력 위 도움말 → 뒤로도 같은 순서
            await reset();await pg.evaluate("go('entry')");await pg.wait_for_timeout(700);await hist();await pg.click('#helpBtn');await pg.wait_for_timeout(400);await back();s1=await st();await back();s2=await st()
            chk(not s1.get('help') and s1.get('histDlg') and s1['pg']=='entry' and not s2.get('histDlg') and s2['pg']=='entry',f'{nm}: 이력 위 도움말 → 뒤로 1: 도움말, 뒤로 2: 이력 — 예약 입력은 그대로',[s1,s2])
            # 6. 이력 창이 열린 채 설정 → 설정이 맨 위, Esc는 설정 → 이력
            await reset();await pg.evaluate("go('entry')");await pg.wait_for_timeout(700);await hist();await pg.click('#teamBtn');await pg.wait_for_timeout(400);s0=await st();await esc();s1=await st();await esc();s2=await st()
            chk(s0.get('team') and s0['top']=='team' and s0['hit']=='team' and not s1.get('team') and s1.get('histDlg') and not s2.get('histDlg') and s2.get('entry'),f'{nm}: 이력 창이 열린 채 설정 → 설정이 맨 위에 보임 · Esc는 설정 → 이력 순서',[s0,s1,s2])
            chk(await pg.evaluate("document.getElementById('team').style.zIndex")=='',f'{nm}: 설정 창을 닫으면 올렸던 높이를 되돌림')
            # 7. 설정이 도움말에 가려 있을 때 설정 단추 → 도움말이 걷히고 설정이 보임
            await reset();await pg.click('#teamBtn');await pg.wait_for_timeout(300);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#teamBtn');await pg.wait_for_timeout(500);s1=await st()
            chk(s1.get('team') and not s1.get('help') and s1['hit']=='team',f'{nm}: 설정이 도움말에 가려 있을 때 설정 단추 → 설정이 보임(가려진 채 닫히지 않음)',s1);await pg.click('#teamBtn');await pg.wait_for_timeout(300);chk(not (await st()).get('team'),f'{nm}: 설정 단추를 다시 누르면 닫힘')
            # 7-1. 설정 위 도움말 → 뒤로 → 앞으로: 도움말이 다시 열리고 설정은 그대로
            await reset();await pg.click('#teamBtn');await pg.wait_for_timeout(300);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await back();await pg.go_forward();await pg.wait_for_timeout(500);s1=await st()
            chk(s1.get('help') and s1.get('team') and s1['top']=='help',f'{nm}: 설정 위 도움말 → 뒤로 → 앞으로: 도움말이 다시 열리고 설정은 그대로',s1)
            # 7-2. 인쇄 미리 보기 위 도움말 → 뒤로: 도움말만, 한 번 더: 미리 보기만 닫히고 화면 그대로
            await reset();await pg.evaluate("go('stn')");await pg.wait_for_timeout(400)
            pb=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#pStn button')].find(x=>/인쇄/.test(x.textContent)&&x.getBoundingClientRect().width>0);if(b){b.click();return true;}return false;})()");await pg.wait_for_timeout(500)
            if pb and (await st()).get('prn'):
                await pg.click('#helpBtn');await pg.wait_for_timeout(400);await back();s1=await st();await back();s2=await st()
                chk(not s1.get('help') and s1.get('prn') and not s2.get('prn') and s2['pg']=='pStn',f'{nm}: 인쇄 미리 보기 위 도움말 → 뒤로 1: 도움말, 뒤로 2: 미리 보기 — 화면(지점 현황)은 그대로',[s1,s2])
            else:chk(True,f'{nm}: (인쇄 미리 보기 단추 없음 — 건너뜀)')
            # 7-3. (3.45.4 · S63-03) 화면 이동 → 도움말 → 영상 → 뒤로 → 앞으로 → 뒤로 → 뒤로 → 뒤로: 앞으로는 영상을 되살리고, 뒤로는 한 번에 하나씩 · 헛돌거나 다시 열리지 않음
            await reset();await pg.evaluate("go('stn')");await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await pg.click('#helpVid');await pg.wait_for_timeout(600)
            await back();a1=await st();await pg.go_forward();await pg.wait_for_timeout(600);a2=await st();await back();a3=await st();await back();a4=await st();await back();a5=await st()
            chk(not a1.get('vid') and a1.get('help') and a2.get('vid') and a2.get('help') and a2['top']=='vid',f'{nm}: 영상에서 뒤로(영상만 닫힘) → 앞으로: 영상이 도움말 위에 다시 열림',[a1,a2])
            chk(not a3.get('vid') and a3.get('help') and not a4.get('help') and a4['pg']=='pStn' and a5['pg']=='pgChart' and not a5.get('help'),f'{nm}: 이어서 뒤로 1: 영상만, 뒤로 2: 도움말만(지점 현황 그대로), 뒤로 3: 바차트 — 도움말이 다시 열리지 않음',[a3,a4,a5])
            # 7-4. 도움말 → 뒤로 → 앞으로(도움말 다시 열림) → 닫기 단추 → 뒤로: 바로 앞 화면
            await reset();await pg.evaluate("go('stn')");await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(400);await back();await pg.go_forward();await pg.wait_for_timeout(500);a1=await st();await pg.click('#helpClose');await pg.wait_for_timeout(500);await back();a2=await st()
            chk(a1.get('help') and a2['pg']=='pgChart' and not a2.get('help'),f'{nm}: 도움말 → 뒤로 → 앞으로(다시 열림) → 닫기 단추 → 뒤로: 바로 앞 화면으로',[a1,a2])
            # 8. 창 하나일 때는 예전대로
            await reset();await pg.click('#helpBtn');await pg.wait_for_timeout(300);await esc();a=await st();await pg.click('#helpBtn');await pg.wait_for_timeout(300);await back();b2=await st();await pg.click('#teamBtn');await pg.wait_for_timeout(300);await esc();c=await st()
            chk(not a.get('help') and not b2.get('help') and b2['pg']=='pgChart' and not b2['root'] and not c.get('team'),f'{nm}: 창 하나: 도움말 Esc · 도움말 뒤로 · 설정 Esc 모두 그 창만 닫힘',[a,b2,c])
            await reset();await pg.evaluate("go('stn')");await pg.wait_for_timeout(400);await pg.evaluate("go('fleet')");await pg.wait_for_timeout(400);await back();a=await st();await back();b2=await st()
            chk(a['pg']=='pStn' and b2['pg']=='pgChart',f'{nm}: 화면 이동은 뒤로로 한 화면씩',[a,b2])
            await pg.go_forward();await pg.wait_for_timeout(450);a=await st();chk(a['pg']=='pStn',f'{nm}: 앞으로는 다음 화면으로',a)
            # 9. 도움말을 닫기 단추로 닫은 뒤 뒤로 → 앞 화면으로(닫은 도움말의 기록이 남아 헛돌지 않음)
            await reset();await pg.evaluate("go('stn')");await pg.wait_for_timeout(400);await pg.click('#helpBtn');await pg.wait_for_timeout(300);await pg.click('#helpClose');await pg.wait_for_timeout(500);await back();a=await st()
            chk(a['pg']=='pgChart' and not a.get('help'),f'{nm}: 도움말을 닫기 단추로 닫은 뒤 뒤로 → 바로 앞 화면으로',a)
            # 10. 확인 창이 떠 있을 때 뒤로 → 확인 창만 닫힘(취소) · 아래 화면 그대로
            await reset();await pg.evaluate("go('fleet')");await pg.wait_for_timeout(500)
            ok=await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#pFleet button')].find(x=>/삭제/.test(x.textContent)&&x.getBoundingClientRect().width>0);if(b){b.scrollIntoView({block:'center'});b.click();return true;}return false;})()");await pg.wait_for_timeout(400)
            if ok and (await st()).get('cfm'):
                rows=await pg.evaluate("document.querySelectorAll('#pFleet tr').length");await back();s1=await st()
                chk(not s1.get('cfm') and s1['pg']=='pFleet' and await pg.evaluate("document.querySelectorAll('#pFleet tr').length")==rows,f'{nm}: 확인 창 → 뒤로: 확인 창만 닫힘(취소 — 지워지지 않음) · 화면 그대로',s1)
            else:chk(True,f'{nm}: (확인 창을 띄우는 단추 없음 — 건너뜀)')
            await cx.close()
        chk(not E,'화면 오류 없음',E[:5])
        print(f'\n{n[0]} ok / {len(bad)} FAIL');await b.close()
        if bad:raise SystemExit(1)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
