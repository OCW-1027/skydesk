import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1600,'height':900});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto('file:///home/claude/barchart2/dist/index.html');await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/rw/n0.png')
        await pg.click('#grps button[data-g="pln"]');await pg.wait_for_timeout(1200);await pg.screenshot(path='/tmp/rw/n1.png')
        print('1 legend:',(await pg.inner_text('#ntLeg'))[:90].replace('\n',' '))
        # 검색 → 공항 정보
        await pg.fill('#ntQ','후쿠');await pg.wait_for_timeout(200);print('2 search:',(await pg.inner_text('#ntRes'))[:80].replace('\n',' | '))
        await pg.fill('#ntQ','CDG');await pg.wait_for_timeout(200);await pg.click('#ntRes button');await pg.wait_for_timeout(900)
        print('3 apt:',(await pg.inner_text('#nt-apt'))[:160].replace('\n',' '));await pg.screenshot(path='/tmp/rw/n2.png')
        # 운영 정보 입력
        await pg.click('#nt-apt [data-na="edit"]');await pg.select_option('#nt-apt [data-af="slot"]','3');await pg.fill('#nt-apt [data-af="gha"]','OO 핸들링');await pg.fill('#afSrc','AIP France');await pg.click('#nt-apt [data-na="save"]');await pg.wait_for_timeout(300)
        print('4 apx:',await pg.evaluate("JSON.stringify(DB.apx.CDG.f.slot.v+'/'+DB.apx.CDG.f.gha.v+'/'+DB.apx.CDG.src)"))
        # 항속거리 → 도달 범위
        await pg.click('#ntTab button[data-v="rg"]');await pg.wait_for_timeout(200)
        await pg.fill('.ntty[data-ty="A333"] [data-rk="0"]','9500');await pg.locator('.ntty[data-ty="A333"] [data-rk="0"]').blur();await pg.wait_for_timeout(200)
        await pg.fill('.ntty[data-ty="A333"] [data-rk="1"]','11300');await pg.locator('.ntty[data-ty="A333"] [data-rk="1"]').blur();await pg.wait_for_timeout(200)
        await pg.click('.ntty[data-ty="A333"] button[data-rg]');await pg.wait_for_timeout(300);await pg.click('#ntFit');await pg.wait_for_timeout(900)
        print('5 rng:',await pg.evaluate("JSON.stringify(DB.rng.A333.r)"),'| mode',await pg.evaluate("document.querySelector('#ntMode [aria-pressed=true]').dataset.v"));await pg.screenshot(path='/tmp/rw/n3.png')
        # 노선 검토
        await pg.click('#ntTab button[data-v="rt"]');await pg.fill('#rtFr','ICN');await pg.locator('#rtFr').blur();await pg.fill('#rtTo','SEA');await pg.locator('#rtTo').blur();await pg.wait_for_timeout(900)
        print('6 rt:',(await pg.inner_text('#nt-rt .ntkm')).replace('\n',' '));await pg.fill('#rtMemo','주 3회 검토');await pg.click('#nt-rt [data-nr="save"]');await pg.wait_for_timeout(300)
        print('  saved:',await pg.evaluate("Object.values(DB.rts).map(x=>x.fr+'-'+x.to+':'+x.st+':'+x.memo).join()"));await pg.screenshot(path='/tmp/rw/n4.png')
        # 슬롯 등급 보기
        await pg.click('#ntMode button[data-v="sl"]');await pg.wait_for_timeout(300);print('7 slot legend:',(await pg.inner_text('#ntLeg'))[:40])
        # 화면 권한
        await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.click('#tmTab button[data-v="users"]');await pg.wait_for_timeout(200)
        await pg.fill('#usNm','관리');await pg.click('#usSave');await pg.wait_for_timeout(300)
        await pg.fill('#usNm','일반');await pg.select_option('#usRole','E')
        for k in ['dash','net','sched','fleet','cfg']:await pg.uncheck(f'#usPg [data-pg="{k}"]')
        await pg.click('#usSave');await pg.wait_for_timeout(300);print('8 users:',(await pg.inner_text('#usTbl')).replace('\n',' ').replace('\t',' ')[:200]);await pg.screenshot(path='/tmp/rw/n5.png')
        vis="(()=>[...document.querySelectorAll('#grps button')].filter(b=>!b.hidden).map(b=>b.textContent).join('/')+' | '+['chart','stn','todo','dash','entry','net','sched','fleet','cfg'].filter(canPage).join(','))()"
        print('9 admin sees:',await pg.evaluate(vis))
        await pg.evaluate("(nm=>{const x=Object.values(DB.adm.users).find(x=>x.nm===nm&&!x.del);DB.ui.uid=x?x.id:'';DB.ui.me=nm;DB.ui.pin=x?x.pin:'';})('일반')");await pg.evaluate("document.getElementById('tmClose').click()");await pg.wait_for_timeout(300);print('  일반 sees:',await pg.evaluate(vis))
        await pg.evaluate("go('net')");await pg.wait_for_timeout(200);print('  go(net) →',await pg.evaluate("[...document.querySelectorAll('#tabs button[aria-selected=true]')].map(b=>b.dataset.tab).join()"),'| pNet hidden',await pg.evaluate("document.getElementById('pNet').hidden"))
        await pg.evaluate("go('dash')");await pg.wait_for_timeout(200);print('  dash open?',await pg.evaluate("!document.getElementById('dash').hidden"))
        # 휴대폰
        m=await b.new_page(viewport={'width':390,'height':800});await m.add_init_script('window.__SD_NOLOGIN__=true');await m.goto('file:///home/claude/barchart2/dist/index.html');await m.wait_for_timeout(1200);await m.evaluate("go('net')");await m.wait_for_timeout(1000);await m.screenshot(path='/tmp/rw/n6.png')
        print('errs',errs);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
