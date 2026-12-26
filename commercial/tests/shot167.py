# 3.51.0 조직 개편 · 가상 승무원 조직도 · 급여/인사 조직 범위(국내/해외 → 본부 → 부서) — PC · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8847;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(U+'api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,j,_=call('POST','crew/pool',{'rows':[{'job':'fc','rank':'CAP','base':'ICN','n':4,'types':['A330']},{'job':'fc','rank':'FO','base':'ICN','n':4,'types':['A321']},{'job':'cc','rank':'CC','base':'ICN','n':40,'types':[]}]},ck);chk(st==200 and j.get('n')==48,'가상 승무원 48명',j)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(w,h,pg):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                P=await cx.new_page();P.on('pageerror',lambda e:E.append(str(e)));await P.route(re.compile(r'https://.*'),lambda r:r.abort());await P.goto(U)
                await P.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await P.evaluate(f"go('{pg}')");await P.wait_for_timeout(2500);return P
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                # 조직도
                A=await page(w,h,'og');await A.wait_for_timeout(1500)
                r=await A.evaluate("({hq:[...document.querySelectorAll('.oghqt b')].map(x=>x.textContent),t:(document.querySelector('#ogT-객실승무1팀 .ogcnt')||{}).textContent,t2:(document.querySelector('#ogT-운항승무2팀 .ogcnt')||{}).textContent,side:(document.querySelector('#ogSide')||{}).innerText||''})")
                chk('객실본부' in r['hq'] and r['t'] and int(r['t'])>=13 and r['t2'] and int(r['t2'])==5,dv+' 조직도: 객실본부 · 팀 인원에 가상 승무원 포함(객실승무1팀 팀장+2명+10명, 운항승무2팀 1+4)',r)
                await A.evaluate("document.querySelector('#ogT-객실승무1팀 [data-og=tog]').click()");await A.wait_for_timeout(2000)
                r=await A.evaluate("(()=>{const T=document.querySelector('#ogT-객실승무1팀'),ids=new Set([...T.querySelectorAll('.ogp[data-id],[data-og=u][data-id]')].map(x=>x.dataset.id).filter(Boolean));return {n:ids.size,h:[...T.querySelectorAll('.ogmem h5')].map(x=>x.textContent)}})()")   # W532-20: 파트장 · 팀원 · 팀장을 겹치지 않게 셈(팀장 1 + 12)
                chk(r['n']>=13 and '1파트' in r['h'] and '2파트' in r['h'],dv+' 팀을 펼치면 가상 승무원이 파트별로(팀장 · 파트장 · 팀원 13명 이상)',r)
                await A.screenshot(path=f'/tmp/s167_og_{dv}.png')
                ids=await A.evaluate("[...document.querySelectorAll('#ogT-객실승무1팀 .ogmem .ogp')].map(x=>x.dataset.id).filter(x=>x&&!x.startsWith('b_'))");
                if ids:
                    await A.evaluate(f"document.querySelector('[data-og=u][data-id=\"{ids[0]}\"]').click()");await A.wait_for_timeout(600)
                    t=await A.evaluate("(document.querySelector('.ogpf')||{}).innerText||''");chk('가상 승무원' in t and '객실본부' in t and not await A.query_selector('#ogDm'),dv+' 가상 승무원 정보(조직 경로 · 메시지 단추 없음)',t[:200])
                await A.context.close()
                # 급여
                A=await page(w,h,'pay');await A.evaluate("document.querySelector('section.page:not([hidden]) [data-py=run]')?.click()");await A.wait_for_timeout(2500)
                if not await A.query_selector('.orgpick'):
                    await A.evaluate("(document.querySelector('#pPay .gwrow button, #pPay [data-id]')||{click(){}}).click()");await A.wait_for_timeout(2500)
                r=await A.evaluate("({pick:!!document.querySelector('#pPay .orgpick'),sub:[...document.querySelectorAll('#pPay .pysub tbody tr td:first-child')].map(x=>x.innerText),n:document.querySelectorAll('#pPay .pytbl tbody tr').length})")
                chk(r['pick'] and len(r['sub'])>=5 and r['n']>=100,dv+' 급여: 조직 고르기 · 본부별 소계',r)
                await A.click('#pPay [data-pyo="ar"][data-v="ovs"]');await A.wait_for_timeout(500)
                r=await A.evaluate("({rows:[...document.querySelectorAll('#pPay .pytbl tbody tr')].map(x=>x.innerText.split('\\n').slice(0,2).join(' ')),sum:(document.querySelector('#pPay .pysum2')||{}).innerText||''})")
                chk(len(r['rows'])>=3 and all(('도쿄' in x or '오사카' in x or '후쿠오카' in x) for x in r['rows']) and '선택한 조직 인원' in r['sum'],dv+' 급여: 해외만 → 해외 지점 직원 · 합계',r)
                await A.click('#pPay [data-pyo="ar"][data-v="dom"]');await A.wait_for_timeout(300);await A.click('#pPay [data-pyo="hq"][data-v="객실본부"]');await A.wait_for_timeout(300)
                r=await A.evaluate("({dp:[...document.querySelectorAll('#pPay [data-pyo=dp]')].map(x=>x.dataset.v),sub:[...document.querySelectorAll('#pPay .pysub tbody tr td:first-child')].map(x=>x.innerText)})")
                chk('객실승무1팀' in r['dp'] and '객실승무4팀' in r['dp'] and len(r['sub'])>=4,dv+' 급여: 국내 → 객실본부 → 부서 칩 · 부서별 소계',r)
                await A.screenshot(path=f'/tmp/s167_pay_{dv}.png',full_page=False)
                await A.context.close()
                # 인사 관리
                A=await page(w,h,'hrm');await A.wait_for_timeout(1500)
                t=await A.inner_text('#hmN');chk('가상 승무원 48명' in t,dv+' 인사 관리: 가상 승무원 수 안내',t)
                await A.click('#pHrm [data-hmo="hq"][data-v="객실본부"]');await A.wait_for_timeout(300);await A.click('#pHrm [data-hmo="dp"][data-v="객실승무2팀"]');await A.wait_for_timeout(2000)
                r=await A.evaluate("({n:document.querySelectorAll('#hmRows .hmrow').length,t:document.getElementById('hmN').textContent})")
                chk(r['n']>=11,dv+' 인사 관리: 부서를 선택하면 가상 승무원도 목록에',r)
                await A.screenshot(path=f'/tmp/s167_hrm_{dv}.png');await A.context.close()
                # 신규 입사 등록
                A=await page(w,h,'hrm');await A.wait_for_timeout(1200);await A.click('#pHrm [data-hm="join"]');await A.wait_for_selector('#hjNm')
                await A.fill('#hjNm',dv+' 신입');await A.fill('#hjDept','객실승무3');await A.wait_for_timeout(200);await A.click('#hjDp [data-v="객실승무3팀"]');await A.click('#pHrm [data-hm="jjob"][data-v="cc"]');await A.click('#pHrm [data-hm="jrk"][data-v="CC"]');await A.fill('#hjBase','ICN')
                await A.screenshot(path=f'/tmp/s167_join_{dv}.png');await A.click('#pHrm [data-hm="jgo"]');await A.wait_for_selector('#hmCard .usiss',timeout=15000);t=await A.inner_text('#hmCard .usiss')
                chk('입사 등록을 마쳤습니다' in t and re.search(r'SD\d{4}',t) and '사번' in t,dv+' 신규 입사 등록 → ID · 임시 비밀번호 · 사번',t[:200])
                # 발령: 휴직 종류 · 퇴직 사유 · 파견
                await A.click('#hmRows .hmrow');await A.wait_for_selector('#hmCard [data-hm="mk"]');await A.click('#hmCard [data-hm="mk"][data-v="leave"]');await A.wait_for_timeout(200)
                r=await A.evaluate("[...document.querySelectorAll('#hmCard [data-hm=lt]')].map(x=>x.textContent)");chk('육아휴직' in r and '질병휴직' in r,dv+' 휴직 종류 칩',r)
                await A.click('#hmCard [data-hm="mk"][data-v="out"]');await A.wait_for_timeout(200);r=await A.evaluate("[...document.querySelectorAll('#hmCard [data-hm=ot]')].map(x=>x.textContent)");chk('계약 만료' in r and '정년퇴직' in r,dv+' 퇴직 사유 칩',r)
                await A.click('#hmCard [data-hm="mk"][data-v="disp"]');await A.wait_for_timeout(200);chk(await A.query_selector('#hmMto') is not None,dv+' 파견: 기관 · 종료일')
                await A.context.close()
                # 기안: 휴가 신청 — 기본 수신 부서 · 경조 휴가 본인 전결
                A=await page(w,h,'rq');await A.wait_for_timeout(1500);await A.click('#pRq [data-rq="pick"][data-id="f_leave"]');await A.wait_for_timeout(1500)
                r=await A.evaluate("[...document.querySelectorAll('#rqMain [data-opt=recv] [aria-pressed=true]')].map(x=>x.dataset.v)");chk('인사팀' in r,dv+' 휴가 신청: 수신 부서 인사팀 미리 지정',r)
                await A.evaluate("[...document.querySelectorAll('#rqMain [data-sel]')].find(x=>x.dataset.sel==='경조 휴가').click()");await A.wait_for_timeout(1500)
                t=await A.evaluate("(document.getElementById('rqL')||{}).innerText||''");chk('본인 전결' in t and '참조' in t,dv+' 경조 휴가 → 본인 전결 · 참조',t[:200])
                await A.screenshot(path=f'/tmp/s167_rq_{dv}.png');await A.context.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally: srv.terminate()
    print(f'\n== shot167: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
