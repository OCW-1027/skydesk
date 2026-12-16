# 3.72.0 퍼듐 2단계 화면: 선지급 · 차액(사람 창) · 확정 뒤 다시 계산 → 다음 달 차액 · 이의 신청(본인) → 급여 담당 목록 · 답변 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8885;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,me,_=call('GET','me',None,ck);uid=(me.get('me') or me).get('id')
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t);nx=f"{t.tm_year+1 if t.tm_mon==12 else t.tm_year}-{1 if t.tm_mon==12 else t.tm_mon+1:02d}"
        s1,k1,_=call('POST','pd/calc',{'ym':ym},ck);_,mj,_=call('GET','pd/month?ym='+ym,None,ck);cu=mj['rows'][0]['uid'];cn=mj['rows'][0]['nm']
        si,_,_=call('POST','pd/item',{'ym':ym,'uid':uid,'kind':'adv','amt':10},ck)
        cur=set();[cur.update(r['tot'].keys()) for r in mj['rows']];fx={'USD':{'KRW':1450,'JPY':155}}
        for c2 in cur-{'USD','KRW','JPY'}:fx[c2]={'USD':0.001,'KRW':1.45,'JPY':0.155}
        s2,j2,_=call('POST','pd/close',{'ym':ym,'g':mj.get('g',0),'fx':fx},ck);s3,_,_=call('POST','pd/item',{'ym':nx,'uid':cu,'kind':'adv','amt':100,'memo':'현지 선지급'},ck)
        chk(s1==200 and si==200 and s2==200 and s3==200,'준비: 이번 달 계산 · 확정, 다음 달 선지급 USD 100',[s1,si,s2,j2,s3])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                if dv=='PC':   # 본인 이의 신청(내 정보 퍼듐 칸을 붙여 확인)
                    await A.evaluate("document.body.insertAdjacentHTML('beforeend','<section class=\"mysec\" id=\"myPdSec\"></section>');window.__pd.myPdLoad()");await A.wait_for_selector('[data-myobj]',timeout=15000)
                    tx0=await A.evaluate("document.getElementById('myPdSec').textContent");await A.click(f'[data-myobj="{ym}"]');await A.wait_for_selector('#pdOq',timeout=10000)
                    await A.click('[data-po=send]');await A.wait_for_timeout(300);m0=await A.evaluate("document.getElementById('pdOm').textContent")
                    await A.fill('#pdOq','11/12 방콕 체재가 빠졌습니다.');await A.click('[data-po=send]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(1200)
                    tx1=await A.evaluate("document.getElementById('myPdSec').textContent");await A.evaluate("document.getElementById('myPdSec').remove()")
                    chk('선지급 −USD 10.00' in tx0 and '입력' in m0 and '처리 전' in tx1 and '방콕' in tx1,'PC: 내 퍼듐 — 선지급 표시 · 빈 이의 거절 · 신청 뒤 「처리 전」',[tx0[:200],m0,tx1[-120:]])
                await A.evaluate(f"window.__pd.PD.ym='{ym}';go('pay')");await A.wait_for_selector('#pySide [data-v=pd]',timeout=30000);await A.click('#pySide [data-v=pd]');await A.wait_for_selector('.pdsum',timeout=20000)
                if dv=='PC':
                    r=await A.evaluate("({ob:document.querySelectorAll('.pdobj').length,sum:document.querySelector('.pdsum').textContent,th:[...document.querySelectorAll('.pdtbl th')].map(e=>e.textContent).join(',')})")
                    chk(r['ob']==1 and '이의 신청' in r['sum'] and '선지급 공제' in r['sum'] and '선지급 · 차액' in r['th'],'PC: 월 내역 — 처리할 이의 신청 1건 · 선지급 합계 · 선지급 · 차액 칸',r)
                    await A.click('.pdobj');await A.wait_for_selector('[data-oa]',timeout=10000);await A.fill('[data-oa]','다음 달에 차액을 넣었습니다.');await A.click('[data-pdx=oans]');await A.wait_for_timeout(1800)
                    r=await A.evaluate("({ob:document.querySelectorAll('.pdobj').length,dlg:document.querySelector('.pdper')?document.querySelector('.pdper').textContent:''})")
                    chk(r['ob']==0 and '처리 완료' in r['dlg'],'PC: 이의 답변 저장 → 처리 완료 · 목록에서 빠짐',[r['ob'],r['dlg'][-160:]])
                    await A.click("[data-pdx=x]");await A.wait_for_timeout(200)
                # 확정된 달: 다시 계산해 보기 → 다음 달에 넣기
                await A.click(f'tr[data-pd=row][data-u="{cu}"]');await A.wait_for_selector('[data-pdx=peek]',timeout=10000)
                ed=await A.evaluate("!!document.querySelector('#pdIa')");await A.click('[data-pdx=peek]');await A.wait_for_function("document.getElementById('pdPk').textContent.includes('지금 계산')",timeout=15000)
                pk=await A.evaluate("document.getElementById('pdPk').textContent")
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.pdper');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('button,input,p')].map(e=>e.getBoundingClientRect().right))}})()")
                    chk(m['sw']<=390 and m['mx']<=392,'폰: 확정 달 사람 창 — 넘침 없음',m);await A.screenshot(path=os.path.join(HERE,'shot185_phpeek.png'))
                chk(not ed and '확정 금액' in pk,f'{dv}: 확정된 달은 선지급 입력 없음 · 다시 계산해 보기 결과',[ed,pk[:200]])
                await A.click("[data-pdx=x]");await A.wait_for_timeout(200)
                # 다음 달: 선지급 줄 · 차액 추가(칩) · 삭제
                await A.evaluate(f"(()=>{{const i=document.getElementById('pdYm');i.value='{nx}';i.dispatchEvent(new Event('change',{{bubbles:true}}));}})()");await A.wait_for_selector(f'tr[data-pd=row][data-u="{cu}"]',timeout=15000)
                cell=await A.evaluate(f"document.querySelector('tr[data-pd=row][data-u=\"{cu}\"] td[data-l=\"선지급 · 차액\"]').textContent")
                await A.click(f'tr[data-pd=row][data-u="{cu}"]');await A.wait_for_selector('#pdIa',timeout=10000)
                await A.click('.pdper [data-k=ik][data-v=diff]');await A.fill('#pdIa','-12.5');await A.fill('#pdIm','시험 차액');await A.click('[data-pdx=iadd]');await A.wait_for_selector('.pditems li:nth-child(2)',timeout=15000)
                li=await A.evaluate("[...document.querySelectorAll('.pditems li')].map(e=>e.textContent)")
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.pdper');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('button,input,li')].map(e=>e.getBoundingClientRect().right)),wrap:[...d.querySelectorAll('.wkpick')].some(e=>e.getBoundingClientRect().height>40)}})()")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['wrap'],'폰: 선지급 · 차액 입력 — 넘침 · 단추 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot185_phitem.png'))
                await A.click('.pditems li:nth-child(2) [data-pdx=idel]');await A.click('#cfmOk');await A.wait_for_function("document.querySelectorAll('.pditems li').length===1",timeout=15000)
                chk('선지급 −100.00' in cell and any('차액' in x and '−12.50' in x for x in li) and len(li)==2,f'{dv}: 다음 달 — 목록 선지급 표시 · 차액 추가 · 삭제',[cell,li])
                await A.click("[data-pdx=x]");await A.wait_for_timeout(200);await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot185: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
