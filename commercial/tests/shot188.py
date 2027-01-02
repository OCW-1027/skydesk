# 3.75.0 年末調整 작업 화면: 새 작업(年末調整) → 계산 → 직원 창(계산표 · 申告 입력 · 저장 후 다시 계산) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8889;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t) if t.tm_mon==12 else f'{t.tm_year-1}-12'   # 年末調整은 12월 작업만 만들 수 있음 — 12월이 아니면 지난해 12월로
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide',timeout=30000);await A.click('#pySide [data-v=new]');await A.wait_for_selector('[data-py=nk][data-v=bon]',timeout=15000)
                if dv=='PC':
                    await A.click('[data-py=nk][data-v=nen]');await A.fill('#pyNm',ym);await A.click('[data-py=mk]');await A.wait_for_selector('[data-py=ncalc]',timeout=15000)
                else:
                    await A.click('#pySide [data-v=list]');await A.wait_for_selector('[data-py=run]',timeout=15000);await A.click('[data-py=run]:has-text("年末調整")');await A.wait_for_selector('[data-py=ncalc]',timeout=15000)
                ttl=await A.evaluate("document.getElementById('pyTtl').textContent");await A.click('[data-py=ncalc]')
                # W543-06: 확인을 누르기 전에 계산 POST · 이어지는 작업 상세 GET 응답을 기다리도록 걸고, 두 응답이 성공하고 화면이 다시 그려진 뒤에 명세를 셈(기존 명세로 먼저 통과하지 않게)
                async with A.expect_response(lambda r:re.search(r'/api/g/pay/runs/[^/?]+/calc',r.url) and r.request.method=='POST',timeout=30000) as rc:
                    async with A.expect_response(lambda r:re.search(r'/api/g/pay/runs/[^/?]+$',r.url.split('?')[0]) and r.request.method=='GET',timeout=30000) as rg:
                        await A.evaluate("()=>{window.__py188=document.querySelector('#pyMain .pytbl');}");await A.click('#cfmOk')
                cr=await (await rc.value).json();gr=await (await rg.value).json()
                chk(cr.get('ok') and gr.get('ok') and (cr.get('n') or 0)>0,f'{dv}: 年末調整 계산 응답 · 작업 다시 불러오기 응답 성공(계산 {cr.get("n")}명)',[cr.get('ok'),gr.get('ok'),cr.get('n')])
                await A.wait_for_function("document.querySelector('#pyMain .pytbl')&&document.querySelector('#pyMain .pytbl')!==window.__py188&&document.querySelectorAll('.pytbl [data-py=slip]').length>0",timeout=20000)
                n=await A.evaluate("document.querySelectorAll('.pytbl [data-py=slip]').length")
                sl=gr.get('slips');rid=((gr.get('run') or {}).get('id'));pid=re.search(r'/pay/runs/([^/?]+)/calc',(await rc.value).url).group(1)
                chk(isinstance(sl,list) and len(sl)>0 and n==len(sl) and str(rid)==urllib.parse.unquote(pid),f'{dv}: 화면 명세 줄 수 = 다시 불러온 작업의 명세 수(배열 · 같은 작업 번호)',[n,type(sl).__name__,len(sl) if isinstance(sl,list) else None,rid,pid])   # W544-04
                chk('年末調整' in ttl and n>0,f'{dv}: 年末調整 작업 만들기 · 계산 → 일본 직원 명세',[ttl,n])
                await A.click('.pytbl [data-py=slip] >> nth=0');await A.wait_for_selector('.pynen',timeout=10000)
                t0=await A.evaluate("document.querySelector('.pynen').textContent")
                await A.click('[data-ncc=sp][data-v="1"]');await A.fill('[data-nc=spInc]','500,000');await A.fill('[data-nc="ins.lifeN"]','10만');await A.click('[data-ncx=save]');await A.wait_for_timeout(300);m1=await A.evaluate("document.getElementById('pyNm2').textContent")
                await A.fill('[data-nc="ins.lifeN"]','80000');await A.fill('[data-nc="dep.ippan"]','1')
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.pynenbox');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('input,button,td')].map(e=>e.getBoundingClientRect().right)),wrap:[...d.querySelectorAll('.wkpick')].some(e=>e.getBoundingClientRect().height>44)}})()")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['wrap'],'폰: 年末調整 직원 창 — 넘침 · 단추 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot188_ph.png'))
                await A.click('[data-ncx=save]');await A.wait_for_function("document.querySelector('.pynen')&&document.querySelector('.pynen').textContent.includes('配偶者')",timeout=20000)
                t1=await A.evaluate("document.querySelector('.pynen').textContent");v1=await A.evaluate("document.querySelector('[data-nc=spInc]').value")
                chk('基礎控除' in t0 and '年調年税額' in t0 and '엔 단위' in m1 and '配偶者(特別)控除' in t1 and '生命保険料控除' in t1 and '扶養控除' in t1 and v1=='500,000',f'{dv}: 계산표 · 「10만」 거절 · 申告 저장 → 配偶者 · 生命保険 · 扶養 공제 반영 · 값 유지',[t0[:120],m1,t1[:300],v1])
                await A.click('[data-ncx=x]');await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot188: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
    return 1 if bad else 0
import sys
sys.exit(asyncio.run(main()))   # W542-12: 실패가 있으면 종료 코드 1
