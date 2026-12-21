# 3.132.0 G2 셀프 서비스 — 내 정보 요약 칸(연차 · 결재 · 교육 · 자격 만료 · 제증명) · 자주 쓰는 신청(명함 → 이름 채움) · 칸 눌러 이동, 인사 관리 「직원이 고친 인사 기록」 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8899;U=f'http://localhost:{PORT}/'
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
        me=call('GET','me',None,ck)[1]['me']['id']
        soon=time.strftime('%Y-%m-%d',time.localtime(time.time()+40*86400))
        st,j,_=call('POST','hr/prof',{'uid':me,'sec':'lic','data':[{'nm':'가상 무선 자격','d2':soon}],'t0':0},ck);chk(j.get('ok'),'본인 자격 저장(만료 40일 뒤)',j)
        st,j,_=call('POST','cert',{'kind':'emp','purpose':'가상 제출용'},ck);chk(j.get('ok'),'제증명 신청 1건',j)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('my')");await A.wait_for_selector('#ssMy .sstile',timeout=30000)
                n=await A.locator('#ssMy .sstile').count();t=await A.inner_text('#ssMy')
                chk(n>=5 and '남은 연차' in t and '결재 진행 중인 내 신청' in t and '받아야 할 교육' in t and '처리 대기 제증명' in t,f'요약 칸 {n}개',t[:300])
                tx=await A.inner_text('#ssMy [data-ss=ex]');chk('1건' in tx and '가상 무선 자격' in tx,'90일 안 끝나는 자격 1건',tx)
                tc=await A.inner_text('#ssMy [data-ss=cert]');chk('1건' in tc,'처리 대기 제증명 1건',tc)
                chk(await A.locator('#ssMy [data-ss=rq]').count()==10,'자주 쓰는 신청 단추 10개')
                if dv=='PC':
                    await A.click('#ssMy [data-ss=rq][data-f=f_bcard]');await A.wait_for_function("[...document.querySelectorAll('#rqMain input')].some(i=>i.value==='오창우')",timeout=30000)
                    v=await A.evaluate("[...document.querySelectorAll('#rqMain input')].map(i=>i.value)");chk('오창우' in v and '100' in v,'명함 신청: 이름 · 수량 채움',v[:12])
                    await A.evaluate("go('my')");await A.wait_for_selector('#ssMy [data-ss=cert]',timeout=30000);await A.click('#ssMy [data-ss=cert]');await A.wait_for_timeout(800)
                    chk(await A.evaluate("!document.getElementById('pCert').hidden"),'제증명 칸 → 제증명 화면')
                    await A.evaluate("go('my')");await A.wait_for_selector('#ssMy [data-ss=ex]',timeout=30000);await A.click('#ssMy [data-ss=ex]');await A.wait_for_timeout(600)
                    pr=await A.evaluate("(document.querySelector('#rcBox_my [data-rc=tab][aria-pressed=true]')||{}).textContent||''");chk('자격' in pr,'자격 칸 → 인사 기록 「자격 · 면허」 탭',pr)
                    await A.evaluate("go('my')");await A.wait_for_selector('#ssMy [data-ss=apv]',timeout=30000);await A.click('#ssMy [data-ss=apv]');await A.wait_for_timeout(800)
                    tt=await A.evaluate("[!document.getElementById('pWk').hidden,(document.getElementById('gwTtl')||{}).textContent]");chk(tt[0] and '기안 문서' in (tt[1] or ''),'결재 칸 → 기안 문서(내가 올린 문서)',tt)
                    await A.evaluate("go('hrm')");await A.wait_for_selector('[data-ss=chg]',timeout=30000);await A.click('[data-ss=chg]');await A.wait_for_selector('#ssCt',timeout=30000)
                    t=await A.inner_text('#ssChg');chk('오창우' in t and '자격 · 면허' in t and '90일 안 만료 1건' in t,'직원이 고친 인사 기록: 본인 자격 저장이 보임',t[:400])
                    await A.click('[data-ssd="30"]');await A.wait_for_function("(()=>{const x=document.querySelector('[data-ssd=\"30\"]');return !!x&&x.getAttribute('aria-pressed')==='true'})()",timeout=15000);chk('오창우' in await A.inner_text('#ssCt'),'기간 칩 30일 → 다시 읽음')
                    await A.click('#ssCt [data-hm=sel] >> nth=0');await A.wait_for_timeout(1200);chk(await A.locator('#hmCard #ssChg').count()==0,'인사 카드 단추 → 인사 카드로')
                else:
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 내 정보 가로 넘침 없음',m)
                    await A.evaluate("go('hrm')");await A.wait_for_selector('[data-ss=chg]',timeout=30000);await A.click('[data-ss=chg]');await A.wait_for_selector('#ssCt',timeout=30000)
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 직원이 고친 인사 기록 가로 넘침 없음',m)
                    await A.screenshot(path='/tmp/shot219_phone.png')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot219:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
