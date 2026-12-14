# 3.46.1 설문 — 홈 「설문 응답」 · 참여할 설문 · 응답(하나 · 여러 개 · 기타 · 점수 · 글) · 결과 막대 · 익명 마감 설문 · 새 설문 작성 · 시작 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8811;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("document.querySelector('#pTodo [data-hx]')",timeout=30000)
            await A.evaluate("(()=>{if(!document.querySelector('#pTodo [data-hx=\"svy\"]')){const b=document.querySelector('#pTodo [data-more=\"all\"]');if(b)b.click();}})()")   # 시간대에 따라 설문이 「나머지 n건」 안에 접혀 있을 수 있음
            await A.wait_for_function("document.querySelector('#pTodo [data-hx=\"svy\"]')",timeout=30000)
            await A.click('#pTodo [data-hx="svy"]');await A.wait_for_selector('#syMain .sydoc .syq',timeout=15000);t=await A.inner_text('#syMain')
            chk('송년회' in t and '응답 38 /' in t and '응답 제출' in t,'홈 「설문 응답」 → 진행 중 설문 응답 화면',t[:200])
            await layout(A,'설문 응답 PC','#pSy')
            await A.click('[data-sy="submit"]');await A.wait_for_timeout(700);m=await A.inner_text('#syM');chk('필수' in m,'필수 질문을 비우면 제출 안 됨',m)
            await A.click('.syop:has-text("12/22(월)") input');await A.click('.syop:has-text("12/26(금)") input');await A.click('.syop:has-text("기타") input');await A.wait_for_selector('.syetc');await A.fill('.syetc','호텔 연회장')
            await A.fill('.sytx','기대됩니다');await A.click('[data-sy="submit"]');await A.wait_for_selector('.sydone',timeout=10000)
            await A.click('[data-sy="res"]');await A.wait_for_selector('.syres .sybar');r=await A.evaluate("({sum:document.querySelector('.sysum').innerText,bars:document.querySelectorAll('.syres .sybar').length,etc:document.querySelector('.syres').innerText.includes('호텔 연회장')})")
            chk('39' in r['sum'] and r['bars']==7 and r['etc'],'결과: 응답 수 · 보기별 막대 · 기타 내용',r)
            await A.click('#sySide [data-v="all"]');await A.wait_for_timeout(900);await A.click('#syMain .gwrb:has-text("만족도")');await A.wait_for_selector('.sydoc');t=await A.inner_text('#syMain .sydoc')
            chk('마감' in t and '익명' in t and '결과 보기' in t and '응답 제출' not in t,'마감 익명 설문: 응답 불가 · 결과 공개',t[:200])
            await A.click('[data-sy="res"]');await A.wait_for_selector('.syavg');t=await A.inner_text('.syres');chk('평균' in t and '74명 응답' in t and '익명' in t,'익명 결과: 평균 점수 · 글 응답은 이름 없이',t[:150])
            await layout(A,'설문 결과 PC','#pSy');await A.screenshot(path=os.path.join(HERE,'shot154_pc.png'),full_page=True)
            # 새 설문
            await A.click('#sySide [data-sy="new"]');await A.wait_for_selector('#syEt');await A.fill('#syEt','(시험) 사내 교육 수요 조사');await A.fill('.syeq[data-i="0"] [data-eq]','듣고 싶은 교육')
            o=await A.query_selector_all('.syeq[data-i="0"] [data-eo]');await o[0].fill('엑셀');await o[1].fill('항공 영어');await A.click('.syeq[data-i="0"] [data-syc="qt"][data-v="multi"]')
            await A.click('[data-sy="qadd"]');await A.fill('.syeq[data-i="1"] [data-eq]','교육 만족도');await A.click('.syeq[data-i="1"] [data-syc="qt"][data-v="score"]')
            await A.click('[data-syc="aud"][data-v="sel"]');await A.click('[data-syc="dep"][data-v="영업기획팀"]');await layout(A,'새 설문 PC','#pSy')
            await A.click('[data-sy="estart"]');await A.wait_for_timeout(1500);await A.wait_for_selector('.sydoc',timeout=10000);t=await A.inner_text('#syMain .sydoc')
            chk('진행 중' in t and '영업기획팀' in t and '엑셀' in t and '응답 제출' in t,'새 설문: 대상 부서 · 여러 개 고르기 · 저장 후 시작',t[:200])
            M=await open_as(cka,390,844,'sv');await M.wait_for_selector('#syMain .gwrows',timeout=20000);await layout(M,'설문 목록 휴대폰','#pSy');await M.click('#syMain .gwrb');await M.wait_for_selector('.sydoc');await layout(M,'설문 휴대폰','#pSy');await M.screenshot(path=os.path.join(HERE,'shot154_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot154: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
