# 3.99.0 D8 자동 보고서(원본 shot200 머리글 재사용): 가상 실적(2015-01 ~ 2026-11) · 요약 · 노선별 · 판매채널 · 판매지역 · 편별 · 타사 비교 · 보고서 만들기(CSV) · 원자료(추출 형식) · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8893;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'})
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=60000)
                await A.click('#grps [data-g="sal"]');await A.locator('#tabSis').dispatch_event('click')
                await A.wait_for_selector('#sisV .siskp',timeout=60000)
                tabs=await A.evaluate("[...document.querySelectorAll('[data-sv]')].map(b=>b.textContent)");chk('보고서' in tabs and '직접 분석' in tabs,f'{dv}: 탭 「보고서」 · 「직접 분석」',tabs)
                await A.click('[data-sv="rpt"]');await A.wait_for_selector('#srpDoc')
                r=await A.evaluate("({h:document.querySelector('.srmsg h4').textContent,sub:document.querySelector('.srmsg').innerText,t:document.querySelectorAll('#srpDoc table.srt').length,svg:document.querySelectorAll('#srpDoc svg').length,com:document.querySelector('.srcom').innerText})")
                chk(re.search(r'2026년 11월 여객매출 [\d,.]+억원, 전년 대비 [+−]',r['h']) and '계획 대비' in r['h'],f'{dv}: 한 줄 결론(전년 · 계획 대비)',r['h'])
                chk('물량 효과' in r['sub'] and '운임 효과' in r['sub'],f'{dv}: 차이 원인(물량 · 운임 · 구성)',r['sub'][:300])
                chk(r['t']>=6 and r['svg']==2 and 'Yield' in r['com'] and '여행사 판매 1위' in r['com'] and '누계' in r['com'],f'{dv}: 표 · 그래프 2개 · 해설(Yield · 여행사 · 누계)',r)
                if dv=='PC':
                    await A.click('[data-srpm="%d"]'%(142-1));await A.wait_for_function("document.querySelector('.srmsg h4').textContent.includes('10월')")
                    chk(True,'다른 달(10월) 보고서')
                    await A.fill('#srpNote','유럽 하계 증편 효과(시험)');await A.wait_for_timeout(900);n=await A.inner_text('#srpDoc .srcom');chk('담당자 해설' in n and '유럽 하계' in n,'담당자 해설이 보고서에 실림',n[-120:])
                    async with A.expect_popup() as pp:await A.click('[data-srpa="prn"]')
                    pw=await pp.value;await pw.wait_for_load_state();ph=await pw.evaluate("({n:document.querySelectorAll('table.srt').length,c:getComputedStyle(document.querySelector('.srmk.ac')).backgroundColor})");chk(ph['n']>=6 and ph['c']!='rgba(0, 0, 0, 0)','인쇄 창: 같은 보고서 · 표기 색 유지',ph);await pw.close()
                    await A.screenshot(path='/tmp/s208_pc.png',full_page=True)
                else:
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth})");chk(m['sw']<=w+1,'폰: 보고서 가로 넘침 없음',m);await A.screenshot(path='/tmp/s208_ph.png',full_page=True)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot208: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
