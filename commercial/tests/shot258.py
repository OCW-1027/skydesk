# 3.163.0: 새 도움말(강좌) — 처음 화면 · 강 · 검색 · 즐겨찾기 · 순서 바꾸기 · 예전 도움말 · 휴대폰 · 계정 저장
import asyncio,os,sys
sys.path.insert(0,'/home/claude/barchart2/tools/guide')
from rec import Srv
from playwright.async_api import async_playwright
OUT=os.environ.get('SHOT','/tmp/k');BAD=[]
def ck(o,n,x=''):
    print('ok  ' if o else 'FAIL',n,'' if o else x)
    if not o:BAD.append(n)
async def main():
    sv=Srv()
    try:
        cv=sv.admin();sv.call('POST','admin/seed',{},cv);U=sv.user(cv,'e1','윤새봄','영업기획팀','대리')
        r=sv.call('POST','guide',{'v':{'fav':['mt','mt/roll','mt','../x','<b>',5],'sec':['ct','all','X!'],'it':{'all':['mt','rq'],'__proto__':['a'],'B':['mt']},'done':['mt/home','mt','a'*50+'/b'],'evil':1}},cv);ck(r[0]==200,'설정 저장',r)
        r=sv.call('GET','guide',None,cv)[1];ck(r['v']=={'fav':['mt','mt/roll'],'sec':['ct','all'],'it':{'all':['mt','rq']},'done':['mt/home']},'정해진 항목만 저장',r)
        ck(sv.call('GET','guide',None,U[1])[1].get('v') is None,'다른 사람에게는 보이지 않음')
        ck(sv.call('POST','guide',{'v':[]},cv)[0]==400 and sv.call('GET','guide',None,'')[0]==401,'이상한 값 · 로그인 전 거절')
        async with async_playwright() as p:
            b=await p.chromium.launch();n,_,v=cv.partition('=')
            for vw in (1440,390):
                cx=await b.new_context(viewport={'width':vw,'height':900},device_scale_factor=1.5,locale='ko-KR',has_touch=vw<500);await cx.add_cookies([{'name':n,'value':v.split(';')[0],'url':sv.url}])
                g=await cx.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));await g.add_init_script("try{localStorage.setItem('sdTour','1')}catch(e){}")
                await g.goto(sv.url+'#notour');await g.wait_for_timeout(3500);t=str(vw)
                await g.evaluate("go('mt')");await g.wait_for_timeout(800);await g.evaluate("document.getElementById('helpBtn').click()");await g.wait_for_selector('#guide .hgls');await g.wait_for_timeout(700)
                ck('회의' in await g.inner_text('#hgMain h1'),t+' 지금 화면의 강좌가 열림');ck('이어서' in await g.inner_text('#hgMain'),t+' 계정에 저장한 진도 반영');await g.screenshot(path=f'{OUT}/s258_{t}_cover.png')
                await g.click('.hgls button >> nth=1');await g.wait_for_timeout(900);await g.screenshot(path=f'{OUT}/s258_{t}_les.png')
                ok=await g.evaluate("[...document.querySelectorAll('#hgMain .hgfig img')].every(i=>i.src)");ck(ok,t+' 그림 주소')
                for i in range(await g.locator('.hgfig').count()): await g.locator('.hgfig').nth(i).scroll_into_view_if_needed();await g.wait_for_timeout(250)
                ck(await g.evaluate("[...document.querySelectorAll('#hgMain .hgfig img')].every(i=>i.naturalWidth>0)"),t+' 그림이 보임');ck(('_m.webp' in await g.evaluate("document.querySelector('.hgfig img').currentSrc"))==(vw<700),t+' 휴대폰은 휴대폰 그림')
                await g.screenshot(path=f'{OUT}/s258_{t}_les2.png');ck(await g.evaluate("![...document.querySelectorAll('#hgMain *')].some(e=>getComputedStyle(e).display!=='inline'&&e.getBoundingClientRect().right>innerWidth+1)"),t+' 가로 넘침 없음',await g.evaluate("[...document.querySelectorAll('#hgMain *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(e=>e.tagName+'.'+e.className+' '+e.textContent.slice(0,40))"))
                await g.click('[data-hg="at"]');await g.wait_for_timeout(900);ck(await g.evaluate("(v=>v&&v.currentTime>=5&&v.duration>60)(document.getElementById('hgVid'))"),t+' 영상이 그 강부터 재생')
                await g.click('[data-hg="nx"]');await g.wait_for_timeout(500);ck('3강' in await g.inner_text('.hglh h1'),t+' 다음 강으로')
                await g.fill('#hgQ','서명 지우기');await g.wait_for_timeout(500);ck(await g.locator('.hgres').count()>0 and '참석 서명' in await g.inner_text('.hgres >> nth=0'),t+' 검색');await g.screenshot(path=f'{OUT}/s258_{t}_find.png')
                await g.click('.hgres >> nth=0');await g.wait_for_timeout(500)
                if vw<500: await g.click('.hgnvb');await g.wait_for_timeout(200);await g.screenshot(path=f'{OUT}/s258_{t}_nav.png')
                await g.click('[data-hg="home"]');await g.wait_for_timeout(500);ck(await g.locator('.hgfv .hgcw').count()==2,t+' 즐겨찾기 2개');await g.screenshot(path=f'{OUT}/s258_{t}_home.png')
                await g.click('.hgfv .hgstar >> nth=1');await g.wait_for_timeout(200);ck(await g.locator('.hgfv .hgcw').count()==1,t+' 별표로 빼기')
                await g.click('.hgcs:last-child .hgcard');await g.wait_for_timeout(500);await g.click('.hgls button >> nth=5');await g.wait_for_timeout(400);await g.click('.hglh .hgstar');await g.wait_for_timeout(200)
                if vw<500: await g.click('.hgnvb')
                await g.click('[data-hg="home"]');await g.click('[data-hg="ed"]');await g.wait_for_timeout(300)
                L=lambda:g.evaluate("[...document.querySelectorAll('[data-ol=\"fav\"] li')].map(x=>x.dataset.k)");a=await L();h=await g.locator('[data-ol="fav"] .hghd >> nth=0').bounding_box();z=await g.locator('[data-ol="fav"] li >> nth=1').bounding_box()
                await g.mouse.move(h['x']+10,h['y']+10);await g.mouse.down();await g.mouse.move(h['x']+10,h['y']+30,steps=4);await g.mouse.move(h['x']+10,z['y']+z['height']-3,steps=6);await g.screenshot(path=f'{OUT}/s258_{t}_ord.png');await g.mouse.up();ck(await L()==a[::-1] and len(a)==2,t+' 끌어서 순서 바꾸기',(a,await L()))
                await g.keyboard.press('ArrowUp');ck(await L()==a,t+' 화살표로 되돌리기');await g.wait_for_timeout(1000);ck(sv.call('GET','guide',None,cv)[1]['v']['fav']==a,t+' 계정에 저장됨')
                await g.click('[data-hg="ed"]')
                if vw<500: await g.click('.hgnvb')
                await g.locator('#hgNav summary',has_text='기준 정보').first.click();await g.wait_for_timeout(200);await g.locator('#hgNav [data-hg="old"][data-id="sched"]').click();await g.wait_for_timeout(1500);ck(await g.is_visible('#helpBody') and not await g.is_visible('#guide'),t+' 예전 도움말 열림');await g.screenshot(path=f'{OUT}/s258_{t}_old.png')
                await g.click('[data-hg="new"]');await g.wait_for_timeout(500);ck(await g.is_visible('#guide'),t+' 새 도움말로 돌아옴');await g.click('#helpClose');ck(not await g.is_visible('#help'),t+' 닫기');ck(not E,t+' 오류 없음',E[:3]);await cx.close()
            await b.close()
    finally: sv.stop()
    print('실패',BAD);sys.exit(1 if BAD else 0)
asyncio.run(main())
