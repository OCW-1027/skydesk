"""3.173.0 영어 도움말 50개: 한국어 없음 · 그림 · 영상 · 가로 넘침 · 처음 안내 영어 · 바 읽는 법 단추 · 예전 도움말 없음"""
import asyncio,os,re,sys
NOV=set(open(__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/tools/guide/novideo.txt').read().split())
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tools','guide'))
from playwright.async_api import async_playwright
from rec import Srv
OUT=os.environ.get('SHOT','/tmp/k');BAD=[];K=re.compile('[가-힣]')
def ck(c,m,x=''):
    print(('ok   ' if c else 'FAIL ')+m,'' if c else x)
    if not c:BAD.append(m)
async def main():
    sv=Srv(8977)
    try:
        cv=sv.admin(dept='정보시스템팀')
        async with async_playwright() as p:
            b=await p.chromium.launch();n,_,v=cv.partition('=')
            for lg in ('en','ko'):
                for vw in (1440,390):
                    cx=await b.new_context(viewport={'width':vw,'height':900},locale='ko-KR',has_touch=vw<500);await cx.add_cookies([{'name':n,'value':v.split(';')[0],'url':sv.url}])
                    g=await cx.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));miss=[];g.on('response',lambda r:miss.append(r.url) if '/assets/guide/' in r.url and r.status>=400 else None)
                    await g.add_init_script(f"try{{localStorage.setItem('sdLang','{lg}')}}catch(e){{}}");await g.goto(sv.url+'#notour');await g.wait_for_timeout(3500);t=f'{lg} {vw}'
                    await g.evaluate("window.__gd.guideOpen('')");await g.wait_for_selector('#hgMain .hgcard')
                    ids=await g.evaluate("Object.keys(window.__gd.GDE.ix)");ck(len(ids)==50 and await g.evaluate("window.__gd.GDE.lang")==lg,t+' 도움말 50개',(len(ids),))
                    ck('예전' not in await g.inner_text('#help') and await g.locator('#helpBody,#vid,[data-hg="old"]').count()==0,t+' 예전 도움말 없음')
                    if lg=='en':ck(not K.search(await g.inner_text('#help')),t+' 첫 화면에 한국어 없음',K.findall(await g.inner_text('#help'))[:20])
                    ko=[];wide=[];nofig=[]
                    for i in ids:
                        await g.evaluate("i=>window.__gd.guideGo(i,'')",i)
                        for part in ('','all'):
                            if part:await g.evaluate("i=>window.__gd.guideGo(i,'all')",i);await g.wait_for_timeout(60)
                            s=await g.inner_text('#hgMain')
                            if lg=='en' and K.search(s):ko.append((i,part,[x for x in s.split('\n') if K.search(x)][:3]))
                            if await g.evaluate("[...document.querySelectorAll('#hgMain *')].some(e=>getComputedStyle(e).display!=='inline'&&e.getBoundingClientRect().right>innerWidth+1)"):wide.append(i+part)
                        F=await g.evaluate("async()=>{const o=[];for(const i of document.querySelectorAll('#hgMain .hgfig img,#hgMain .hgfig source')){const u=i.src||i.srcset;const r=await fetch(u,{method:'HEAD'});if(!r.ok)o.push(u);}const v=document.querySelector('#hgMain video');if(v){const r=await fetch(v.src,{headers:{Range:'bytes=0-99'}});if(r.status!==206)o.push(v.src+' '+r.status);const q=await fetch(v.poster,{method:'HEAD'});if(!q.ok)o.push(v.poster);}else o.push('영상 없음');return o;}")
                        if i in NOV and F==['영상 없음']:F=[]   # 새 영상을 아직 올리지 못한 화면
                        if F:nofig.append((i,F[:2]))
                    ck(not ko,t+' 글에 한국어 없음',ko[:6]);ck(not wide,t+' 가로 넘침 없음',wide);ck(not nofig and not miss,t+' 그림 · 영상 주소',(nofig[:3],miss[:3]))
                    await g.evaluate("i=>window.__gd.guideGo(i,'all')",'crw');await g.wait_for_timeout(700);await g.screenshot(path=f'{OUT}/s259_{lg}_{vw}.png');await g.click('#helpClose')
                    if vw>500:
                        await g.evaluate("go('chart')");await g.wait_for_timeout(1500);await g.click('#legend [data-hgo]');await g.wait_for_selector('#hgMain .hglh h1');h=await g.inner_text('#hgMain .hglh h1');ck(h.strip().startswith('2'),t+' 「바 읽는 법」 단추가 막대 읽기로',h);await g.click('#helpClose')
                    # 3.173.1 도움말을 닫거나 앞 화면으로 돌아가면 영상 소리가 멈춤, 「약 n분」 없음, 목차
                    await g.evaluate("HTMLMediaElement.prototype.play=function(){this.__p=1;return Promise.resolve()};const _p=HTMLMediaElement.prototype.pause;HTMLMediaElement.prototype.pause=function(){this.__p=0;return _p.call(this)};Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){return !this.__p}})")
                    R=[]
                    for how in ('home','close','menu'):
                        await g.evaluate("i=>window.__gd.guideOpen(i)",'crw');await g.wait_for_selector('#hgVid');await g.evaluate("window.__v=document.getElementById('hgVid');__v.play()")
                        if how=='home':await g.evaluate("window.__gd.guideGo('','')")
                        elif how=='close':await g.click('#helpClose')
                        else:await g.evaluate("go('todo')")
                        await g.wait_for_timeout(200);R.append(await g.evaluate("__v.paused"))
                    ck(all(R),t+' 나가면 영상이 멈춤',R)
                    await g.evaluate("i=>window.__gd.guideOpen(i)",'crw');await g.wait_for_selector('#hgVid');S=await g.inner_text('#hgMain');ck(not re.search(r'약 \d+분|차례\n|about \d+ min',S) and ('목차' if lg=='ko' else 'Contents') in S,t+' 목차 · 분 표시 없음',S[:200]);await g.screenshot(path=f'{OUT}/s259c_{lg}_{vw}.png');await g.click('#helpClose')
                    await g.evaluate("tourStart()");await g.wait_for_timeout(500);T=''
                    for _ in range(4):T+=await g.inner_text('#tourCard')+'\n';await g.click('#tourCard .btn.pri');await g.wait_for_timeout(500)
                    T+=await g.inner_text('#tourCard');ck('5 / 5' in T,t+' 처음 안내 5단계',T[-80:])
                    if lg=='en':ck(not K.search(T),t+' 처음 안내에 한국어 없음',[x for x in T.split('\n') if K.search(x)][:4])
                    ck(not E,t+' 화면 오류 없음',E[:3]);await cx.close()
            await b.close()
    finally:sv.stop()
    print('실패',BAD);sys.exit(1 if BAD else 0)
asyncio.run(main())
