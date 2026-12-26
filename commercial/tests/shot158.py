# 3.46.2 E-HR 교육 관리대장 — 과정별 요약 · 과정 선택 · 상태 칩 · 여러 명 이수 등록 · 확인 대기 · 외부 교육 신고 · 과정 등록 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8815;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'trn');await A.wait_for_selector('#tnMain .tnsum',timeout=20000);r=await A.evaluate("({side:[...document.querySelectorAll('#tnSide .gwnav button span')].map(x=>x.textContent),tabs:[...document.querySelectorAll('#tabs button:not([hidden])')].map(x=>x.textContent)})")
            chk(r['side']==['내 교육','개인 교육대장','교육 관리대장','확인 대기','과정 관리'] and r['tabs']==['교육 관리대장','이러닝','교육 일정 · 만료','자격 관리'],'교육: 관리자 메뉴 5개 · 교육 묶음 탭',r)
            await A.click('#tnSide [data-v="lg"]');await A.wait_for_selector('.tntbl',timeout=20000);r=await A.evaluate("[...document.querySelectorAll('.tntbl tbody tr')].map(x=>x.innerText.replace(/\\s+/g,' '))")
            chk(len(r)==9 and any('정기 항공 보안 교육' in x for x in r),'대장: 과정 9개 요약',r[:3]);await layout(A,'교육 대장 PC','#pTrn')
            await A.click('.tnlink:has-text("정기 항공 보안 교육")');await A.wait_for_selector('#tnMain .tnrow');n0=await A.evaluate("document.querySelectorAll('#tnMain .tnrow').length")
            await A.click('[data-tn="st"][data-v="exp"]');await A.wait_for_timeout(200);n1=await A.evaluate("document.querySelectorAll('#tnMain .tnrow').length");st_=await A.evaluate("[...new Set([...document.querySelectorAll('#tnMain .tnrow .gwpill')].map(x=>x.textContent))]")
            chk(n0>=110 and 0<n1<n0 and st_==['만료'],'과정 선택 → 사람별 상태 · 「만료」 칩',[n0,n1,st_])
            await A.check('#tnAll');await A.wait_for_timeout(200);bt=await A.inner_text('[data-tn="bulk"]');await A.click('[data-tn="bulk"]');await A.click('#cfmOk');await A.wait_for_timeout(2500)
            await A.click('[data-tn="st"][data-v="exp"]');await A.wait_for_timeout(300);n2=await A.evaluate("document.querySelectorAll('#tnMain .tnrow').length");chk(f'{n1}명' in bt and n2==0,'만료자 전체 선택 → 이수 등록 → 만료 0명',[bt,n2])
            await A.screenshot(path=os.path.join(HERE,'shot158_pc.png'),full_page=True)
            await A.click('#tnSide [data-v="pend"]');await A.wait_for_selector('#tnMain [data-tn="pok"]',timeout=10000);await A.click('[data-tn="pok"]');await A.wait_for_timeout(1500);t=await A.inner_text('#tnMain');chk('확인할 신고가 없습니다' in t,'확인 대기: 확인 처리',t[:80])
            await A.click('#tnSide [data-tn="self"]');await A.wait_for_selector('#tnSn');await A.fill('#tnSn','(시험) 외부 온라인 교육');await A.click('[data-tn="sgo"]');await A.wait_for_selector('.tnsum',timeout=10000);t=await A.inner_text('#tnMain');chk('외부' in t or '이수 기록' in t,'외부 교육 신고(관리자는 바로 등록)',t[:100])
            await A.click('#tnSide [data-v="crs"]');await A.wait_for_selector('[data-tn="cnew"]');await A.click('[data-tn="cnew"]');await A.fill('#tnCn','(시험) 기내 화재 대응');await A.click('[data-tn="cjob"][data-v="cc"]');await A.fill('#tnCdq','정비');await A.wait_for_timeout(200);await A.click('#tnCdl [data-tn="cdept"]');await A.wait_for_timeout(300)
            dsel=await A.evaluate("[...document.querySelectorAll('[data-tn=\"cdept\"][aria-pressed=\"true\"]')].map(x=>x.textContent)");chk(len(dsel)==1 and '정비' in dsel[0],'W463-09 과정 등록: 대상 부서 칩 선택',dsel);await A.click('[data-tn="csave"]');await A.wait_for_timeout(1500)
            t=await A.inner_text('#tnMain');chk('(시험) 기내 화재 대응' in t and '객실승무' in t,'과정 등록: 대상 직군',t[:300]);await layout(A,'과정 관리 PC','#pTrn')
            # 3.46.3: 일반 직원도 대장 열람(조회만) · 공개 범위 칩
            st,j,_=call('POST','admin/users',{'lid':'t158u','nm':'시험 직원','dept':'영업기획팀','role':'E'},cka);pw=j.get('tmp') or ''
            st,j,cku=call('POST','login',{'lid':'t158u','pw':pw});cku=cku.split(';')[0] if cku else ''
            if cku:
                st,j,c2=call('POST','pw',{'old':pw,'pw':'New-pass-t158u-9'},cku);cku=c2.split(';')[0] if c2 else cku
            if cku:
                U=await open_as(cku,1440,900,'trn');await U.wait_for_selector('#tnSide [data-v="lg"]',timeout=20000);await U.click('#tnSide [data-v="lg"]');await U.wait_for_selector('.tntbl',timeout=20000)
                r=await U.evaluate("({rows:document.querySelectorAll('.tntbl tbody tr').length,side:[...document.querySelectorAll('#tnSide .gwnav button span')].map(x=>x.textContent)})")
                chk(r['rows']==10 and r['side']==['내 교육','개인 교육대장','교육 관리대장'],'일반 직원: 교육 관리대장 열람(감사 대비) · 관리 메뉴 없음',r)
                await U.click('#tnSide [data-tn="self"]');await U.wait_for_selector('#tnSd');await U.click('[data-tn="sc"][data-v=""]');await U.fill('#tnSt','(시험) 국토교통성 항공보안 인스트럭터');await U.fill('#tnSv','12');await U.click('[data-tn="dc"][data-g="a"][data-v="ovs"]');await U.fill('#tnsPl','파리 교육장');await U.click('[data-tn="sgo"]');await U.wait_for_timeout(1500)
                await U.click('#tnSide [data-tn="self"]');await U.wait_for_selector('#tnSd');r=await U.evaluate("({pl:(document.getElementById('tnsPl')||{}).value,ovs:(document.querySelector('[data-tn=dc][data-g=a][data-v=ovs]')||{}).getAttribute&&document.querySelector('[data-tn=dc][data-g=a][data-v=ovs]').getAttribute('aria-pressed')})");chk(r['pl']=='' and r['ovs']=='false','W472-11 신고 뒤 다시 열면 장소 · 해외가 비어 있음',r)
                await U.click('#tnSide [data-v="pc"]');await U.wait_for_selector('.tnpaper',timeout=15000);t=await U.inner_text('.tnpaper');chk('(시험) 국토교통성 항공보안 인스트럭터' in t and '확인 대기' in t and '기타' in t and '해외' in t,'개인이 목록에 없는 교육 추가 → 카드 「기타」에 확인 대기 · 해외',t[-600:])
                await U.click('#tnSide [data-v="lg"]');await U.wait_for_selector('.tntbl',timeout=20000)
                await U.click('.tnlink:has-text("정기 항공 보안 교육")');await U.wait_for_selector('#tnMain .tnrow');chk(await U.evaluate("!document.querySelector('[data-tn=\"bulk\"],#tnAll')"),'일반 직원: 이수 등록 단추 없음')
            else: chk(False,'시험 직원 로그인',j)
            await A.click('#tnSide [data-v="pend"]');await A.wait_for_timeout(1500);t=await A.inner_text('#tnMain');chk('(시험) 국토교통성 항공보안 인스트럭터' in t and '목록에 없는 교육' in t and '파리 교육장' in t and '해외' in t,'W472-05 확인 대기: 목록에 없는 교육도 이름 · 장소 · 해외 표시',t[:300])
            await A.click('#tnSide [data-v="crs"]');await A.wait_for_selector('[data-tn="open"]');chk(await A.evaluate("document.querySelector('[data-tn=\"open\"][data-v=\"1\"]').getAttribute('aria-pressed')")=='true','과정 관리: 공개 범위 기본 「전 직원 열람」')
            await A.click('[data-tn="open"][data-v="0"]');await A.wait_for_timeout(1200);st,j,_=call('GET','trn/my',None,cku) if cku else (0,{},None);chk(j.get('can',{}).get('ledger')==0,'「교육 담당만」으로 변경하면 일반 직원 대장 메뉴 없음',j.get('can'))
            await A.click('[data-tn="open"][data-v="1"]');await A.wait_for_timeout(800)
            # 3.47.0 개인 교육대장
            await A.click('#tnSide [data-v="lg"]');await A.wait_for_timeout(1200)
            if await A.query_selector('#tnBar [data-tn="course"][data-v=""]'):await A.click('#tnBar [data-tn="course"][data-v=""]')
            await A.wait_for_selector('#tnPq');await A.fill('#tnPq','탁');await A.wait_for_timeout(300);await A.click('.tnfind [data-tn="pc"]');await A.wait_for_selector('.tnpaper',timeout=15000)
            r=await A.evaluate("({t:document.querySelector('.tnpaper').innerText,code:document.querySelector('.tnpfoot b').textContent,bar:document.querySelector('#tnBar').innerText})")
            chk('개인 교육기록 카드' in r['t'] and 'Individual Training Record' in r['t'] and 'INITIAL' in r['t'] and '다음 보수교육' in r['t'] and '탁예나' in r['t'] and len(r['code'])==12 and '교육 관리대장' in r['bar'],'개인 교육대장: 이름 찾기 → 한/영 병기 · 확인 코드 · 대장으로 돌아가기',r['t'][:200]);await layout(A,'개인 교육대장 PC','#pTrn')
            await A.screenshot(path=os.path.join(HERE,'shot158_person.png'),full_page=True)
            await A.fill('#tnVc',r['code']);await A.click('[data-tn="pver"]');await A.wait_for_timeout(800);chk('같습니다' in await A.inner_text('#tnVm'),'출력본 확인: 같음')
            await A.click('[data-tn="pprint"]');await A.wait_for_selector('#wkPrn .tnpaper');await A.click('#tnPrX');chk(await A.evaluate("document.querySelector('#wkPrn').hidden"),'인쇄 미리보기 닫기')
            await A.click('#tnSide [data-v="pc"]');await A.wait_for_timeout(1500);chk('오창우' in await A.inner_text('.tnpaper'),'메뉴 「개인 교육대장」 → 내 것')
            n0=await A.evaluate("[...document.querySelectorAll('.tnpaper .tnrdel')].filter(x=>x.offsetParent).length");await A.click('.tnpaper .tnrdel');await A.click('#cfmOk');await A.wait_for_timeout(1800);n1=await A.evaluate("[...document.querySelectorAll('.tnpaper .tnrdel')].filter(x=>x.offsetParent).length");chk(n0>=1 and n1==n0-1,'W463-10 카드에서 이수 기록 등록 취소',[n0,n1])
            M=await open_as(cka,390,844,'trn');await M.wait_for_selector('#tnMain .tnsum',timeout=20000);await layout(M,'내 교육 휴대폰','#pTrn');await M.click('#tnSide [data-v="lg"]');await M.wait_for_selector('.tntbl',timeout=20000);await M.click('#tnSide [data-v="pc"]');await M.wait_for_selector('.tnpaper',timeout=15000);await layout(M,'개인 교육대장 휴대폰','#pTrn');r=await M.evaluate("(()=>{const p=document.querySelector('.tnpaper');const over=[...p.querySelectorAll('*')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflowX!=='visible').length;return {tbl:!!document.querySelector('.tnpaper .tnpcard').offsetParent,mob:!!document.querySelector('.tnpaper .tnmob').offsetParent,sw:p.scrollWidth,cw:p.clientWidth,over,crs:document.querySelectorAll('.tnmcrs').length}})()")
            chk(not r['tbl'] and r['mob'] and r['sw']<=r['cw']+1 and r['over']==0 and r['crs']>0,'W472-10 휴대폰 교육기록 카드: 넓은 표 대신 과정별 카드 · 안쪽 가로 스크롤 없음',r)
            await M.evaluate("document.querySelector('[data-tn=pprint]').click()");await M.wait_for_selector('#wkPrn .tnpaper');r=await M.evaluate("(()=>{const p=document.querySelector('#wkPrn .tnpaper');return {sw:p.scrollWidth,cw:p.clientWidth,iw:innerWidth,w:p.getBoundingClientRect().width}})()");chk(r['sw']<=r['cw']+1 and r['w']<=r['iw'],'W472-10 휴대폰 인쇄 미리보기: 화면 안에 맞음',r);await M.evaluate("document.getElementById('tnPrX').click()")
            await M.click('#tnSide [data-v="lg"]');await M.wait_for_selector('.tntbl',timeout=20000);await layout(M,'교육 대장 휴대폰','#pTrn');await M.screenshot(path=os.path.join(HERE,'shot158_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot158: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
