# 3.77.0 年末調整 직원 본인 申告(내 정보) → 급여 담당 화면 「본인 申告」 · 「申告 변경됨」 · 源泉徴収票 출력 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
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
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t);yr=int(ym[:4])
        me=call('GET','me',None,ck)[1]['me']['id']
        s1,j1,_=call('POST','pay/emp',{'rows':[{'uid':me,'ym':ym,'cty':'JP','base':400000,'allow':[]}]},ck)
        chk(s1==200,'관리자에게 일본 급여 기준(이번 달)',j1)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('my')");await A.wait_for_selector('#myNcSec',timeout=30000)
                s0=await A.evaluate("document.getElementById('myNcSec').textContent")
                await A.click('[data-my=nc]');await A.wait_for_selector('.pynenbox [data-ncx=save]',timeout=10000)
                if dv=='PC':
                    await A.fill('[data-nc=spInc]','300,000');await A.click('[data-ncx=save]');await A.wait_for_timeout(300);m1=await A.evaluate("document.getElementById('myNcM').textContent")
                    await A.click('[data-ncc=sp][data-v="1"]');await A.fill('[data-nc="dep.ippan"]','1');await A.fill('[data-nc="dep.u16"]','2');await A.fill('[data-nc="ins.lifeN"]','80000')
                    await A.click('[data-ncx=save]');await A.wait_for_function("document.getElementById('myNcSec')&&document.getElementById('myNcSec').textContent.includes('제출함')",timeout=15000)
                    chk('아직 제출하지 않음' in s0 and '「있음」' in m1,'PC: 내 정보 年末調整 申告 — 처음 「아직 제출하지 않음」 · 배우자 없이 소득만 넣으면 안내 · 제출하면 「제출함」',[s0[:80],m1])
                    await A.evaluate("go('pay')");await A.wait_for_selector('#pySide',timeout=30000);await A.click('#pySide [data-v=new]');await A.wait_for_selector('[data-py=nk][data-v=nen]',timeout=15000)
                    await A.click('[data-py=nk][data-v=nen]');await A.fill('#pyNm',f'{yr}-12');await A.click('[data-py=mk]');await A.wait_for_selector('[data-py=ncalc]',timeout=15000)
                    await A.click('[data-py=ncalc]');await A.click('#cfmOk');await A.wait_for_selector(f'.pytbl [data-py=slip][data-uid="{me}"]',timeout=20000)
                    row=await A.evaluate(f"document.querySelector('.pytbl [data-py=slip][data-uid=\"{me}\"]').closest('tr').textContent")
                    await A.click(f'.pytbl [data-py=slip][data-uid="{me}"]');await A.wait_for_selector('.pynen',timeout=10000)
                    t1=await A.evaluate("document.querySelector('.pynenbox').textContent");v1=await A.evaluate("document.querySelector('[data-nc=\"dep.u16\"]').value")
                    chk('본인 申告' in row and '본인 제출' in t1 and '配偶者(特別)控除' in t1 and '扶養控除' in t1 and v1=='2',f'PC: 급여 담당 화면 — 「본인 申告」 · 직원 창에 본인 제출 · 申告 반영',[row[-40:],v1])
                    async with cx.expect_page() as pi:await A.click('[data-ncx=gs]')
                    G=await pi.value;await G.wait_for_load_state();g=await G.evaluate("document.body.innerText")
                    chk('給与所得の源泉徴収票' in g and '오창우' in g and '支払金額' in g and '確定前' in g and '個人番号' in g and '有' in g,'PC: 源泉徴収票 출력(지급 · 控除 · 확정 전 표시 · 個人番号 없음 안내)',g[:300])
                    await G.set_viewport_size({'width':900,'height':1100});await G.screenshot(path=os.path.join(HERE,'shot190_gs.png'),full_page=True);await G.close()
                    await A.click('[data-ncx=x]')
                    async with cx.expect_page() as pi:await A.click('[data-py=hk]')
                    G=await pi.value;await G.wait_for_load_state();await G.wait_for_timeout(300);g=await G.evaluate("document.body.innerText");npb=await G.evaluate("document.querySelectorAll('.pb').length")
                    chk('給与支払報告書（総括表）' in g and '給与支払報告書（個人別明細書）' in g and '提出先 市区町村' in g and '報告人員' in g and '오창우' in g and npb>=1,'PC: 3.93.0 給与支払報告書 사내 출력(総括表 + 個人別明細書, 쪽 나눔)',g[:300])
                    await G.set_viewport_size({'width':900,'height':1100});await G.screenshot(path=os.path.join(HERE,'shot190_hk.png'),full_page=True);await G.close()
                    st2,j2,_=call('POST','pay/nc/my',{'year':yr,'decl':{'sp':1,'dep':{'ippan':2}}},ck)
                    await A.evaluate("go('my')");await A.evaluate("go('pay')");await A.wait_for_selector('#pySide [data-v=list]',timeout=15000);await A.click('#pySide [data-v=list]');await A.click('[data-py=run]:has-text("年末調整")');await A.wait_for_selector(f'.pytbl [data-py=slip][data-uid="{me}"]',timeout=20000)
                    row2=await A.evaluate(f"document.querySelector('.pytbl [data-py=slip][data-uid=\"{me}\"]').closest('tr').textContent")
                    chk(st2==200 and j2.get('draft')==1 and '申告 변경됨' in row2,'PC: 계산 후 다시 제출하면 작업 화면에 「申告 변경됨」',[st2,j2,row2[-40:]])
                else:
                    m=await A.evaluate("(()=>{const d=document.querySelector('.pynenbox');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('input,button')].map(e=>e.getBoundingClientRect().right)),wrap:[...d.querySelectorAll('button')].filter(x=>x.offsetHeight&&x.getClientRects().length>1).length}})()")
                    await A.screenshot(path=os.path.join(HERE,'shot190_ph.png'));await A.click('[data-ncx=x]')
                    s2=await A.evaluate("(()=>{const s=document.getElementById('myNcSec');return {t:s.textContent,r:Math.max(...[...s.querySelectorAll('button,span')].map(e=>e.getBoundingClientRect().right)),sw:document.documentElement.scrollWidth}})()")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['wrap'] and '제출함' in s2['t'] and s2['r']<=392 and s2['sw']<=390,'폰: 내 정보 申告 칸 · 입력 창 — 넘침 · 단추 줄바꿈 없음',[m,s2['r'],s2['sw']])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot190: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
