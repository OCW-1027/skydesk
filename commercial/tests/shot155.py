# 3.46.1 E-HR 내 정보 · 제증명 — 인사 카드 · 연락처 수정 · 발령 이력 · 신청 → 발급 → 증명서 · 진위 확인 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8812;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            st,me,_=call('GET','me',None,cka);st,j,_=call('POST','hr/emp',{'uid':me['me']['id'],'eno':'A0001','join_d':'2012-04-01','etype':'reg'},cka);chk(st==200,'관리자 인사 카드 입력',j)
            A=await open_as(cka,1440,900,'my');await A.wait_for_selector('#myMain .mycard',timeout=20000);t=await A.inner_text('#myMain')
            g=await A.evaluate("[...document.querySelectorAll('#grps button:not([hidden])')].map(x=>x.textContent)")
            chk('E-HR' in g and 'A0001' in t and '2012-04-01' in t and '근속' in t and '정규직' in t,'내 정보: 인사 묶음 · 사번 · 입사일 · 근속 · 고용 형태',[g,t[:200]])
            await layout(A,'내 정보 PC','#pMy')
            await A.fill('#myTel','02-1234-5678');await A.click('[data-my="save"]');await A.wait_for_timeout(1500);st,m2,_=call('GET','me',None,cka);chk(m2['me']['tel']=='02-1234-5678','연락처 저장',m2['me'].get('tel'))
            await A.screenshot(path=os.path.join(HERE,'shot155_my.png'),full_page=True)
            # 제증명
            await A.click('#myMain [data-my="cert"]');await A.wait_for_selector('#ceP',timeout=10000);await A.click('[data-ce="kind"][data-v="career"]');await A.fill('#ceP','비자 신청');await A.fill('#ceS','(시험) 대사관');await A.click('[data-ce="req"]');await A.wait_for_selector('#ceMain .gwrow',timeout=10000)
            r=await A.evaluate("({rows:[...document.querySelectorAll('#ceMain .gwrow')].map(x=>x.innerText.replace(/\\s+/g,' ')),side:[...document.querySelectorAll('#ceSide .gwnav button')].map(x=>x.innerText.replace(/\\s+/g,' '))})")
            chk(len(r['rows'])==1 and '처리 대기' in r['rows'][0] and '경력증명서' in r['rows'][0] and any('발급 처리 3' in x for x in r['side']),'신청 → 신청 내역 「처리 대기」 · 인사 담당은 발급 처리 3건',r)
            await A.click('#ceSide [data-v="todo"]');await A.wait_for_timeout(900);await A.click('#ceMain .gwrb:has-text("경력증명서")');await A.wait_for_selector('[data-ce="ok"]');await A.click('[data-ce="ok"]');await A.click('#cfmOk');await A.wait_for_selector('.cepaper',timeout=10000)
            t=await A.inner_text('.cepaper');chk('경 력 증 명 서' in t or '경력증명서' in t,'발급: 증명서 화면',t[:80]);t=t.replace(' ','')
            chk('오창우' in t and 'A0001' in t and '벨라에어' in t and 'CERT-' in t and '확인코드' in t,'증명서: 성명 · 사번 · 회사명 · 발급 번호 · 확인 코드',t[:300])
            no=await A.evaluate("document.querySelector('.ceno').textContent.match(/CERT-\\d{4}-\\d{4}/)[0]");code=await A.evaluate("document.querySelector('.ceno').textContent.match(/확인 코드 ([0-9a-f]{12})/)[1]")
            await layout(A,'증명서 PC','#pCert');await A.screenshot(path=os.path.join(HERE,'shot155_cert.png'),full_page=True)
            await A.click('#ceSide [data-v="verify"]');await A.wait_for_selector('#ceVn');await A.fill('#ceVn',no);await A.fill('#ceVh',code);await A.click('[data-ce="vgo"]');await A.wait_for_timeout(800);t=await A.inner_text('#ceVr');chk('유효합니다' in t or '유효한 증명서' in t,'진위 확인: 유효',t)
            await A.fill('#ceVh','000000000000');await A.click('[data-ce="vgo"]');await A.wait_for_timeout(800);t=await A.inner_text('#ceVr');chk('일치하는 증명서가 없습니다' in t,'진위 확인: 틀린 코드는 무효',t)
            await A.click('#ceSide [data-v="todo"]');await A.wait_for_timeout(900);await A.click('#ceMain .gwrb:has-text("재직증명서")');await A.wait_for_selector('[data-ce="rej"]');await A.click('[data-ce="rej"]');await A.fill('#ceRj','용도를 구체적으로 적어 주세요');await A.click('[data-ced="go"]');await A.wait_for_timeout(900);t=await A.inner_text('#ceMain');chk('반려 사유' in t,'반려: 사유 표시',t[:120])
            M=await open_as(cka,390,844,'my');await M.wait_for_selector('#myMain .mycard',timeout=20000);await layout(M,'내 정보 휴대폰','#pMy');await M.evaluate("go('cert')");await M.wait_for_timeout(1200);await M.click('#ceMain .gwrb');await M.wait_for_selector('.cepaper');await layout(M,'증명서 휴대폰','#pCert');await M.screenshot(path=os.path.join(HERE,'shot155_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot155: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
