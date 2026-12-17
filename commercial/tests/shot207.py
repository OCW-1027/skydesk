# 3.98.0 D8 v2(원본 shot200 머리글 재사용): 가상 실적(2015-01 ~ 2026-11) · 요약 · 노선별 · 판매채널 · 판매지역 · 편별 · 타사 비교 · 보고서 만들기(CSV) · 원자료(추출 형식) · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8892;U=f'http://localhost:{PORT}/'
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
                rg=await A.evaluate("[...document.querySelectorAll('[data-sreg]')].map(b=>b.textContent)")
                chk(all(x in rg for x in ['유럽','미주','대양주','CIS·중앙아','서남아']) and '장거리' not in rg,f'{dv}: 지역 칩 — 유럽 · 미주 · 대양주 · 중앙아 · 서남아(장거리로 묶지 않음)',rg)
                if dv=='PC':
                    await A.click('[data-sper="c"]');await A.fill('#sisFrom','2015-01');await A.fill('#sisTo','2015-12');await A.dispatch_event('#sisTo','change')
                    await A.click('[data-shaul="장거리"]');await A.click('[data-sv="rt"]');await A.click('[data-sby="reg"]');await A.wait_for_selector('#sisV tbody tr')
                    t=await A.inner_text('#sisV table');chk('유럽' in t and '미주' in t and '대양주' not in t,'2015년 장거리: 유럽 · 미주(대양주 장거리 시드니는 2016-11부터)',t[:400])
                    await A.click('[data-sby="rt"]');await A.wait_for_selector('#sisV tbody tr');t=await A.inner_text('#sisV table');chk('ICN-FRA' in t and 'ICN-LAX' in t and 'ICN-CDG' in t and 'ICN-YVR' not in t,'2015년 장거리 노선: 프랑크푸르트 · LA · 파리(밴쿠버는 2017년부터)',t[:500])
                    cur=await A.evaluate("(()=>{const tr=document.querySelector('#sisV tr[data-srt] td');tr.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));return getComputedStyle(tr.closest('tr')).cursor})()")
                    bc=await A.evaluate("getComputedStyle(document.querySelector('[data-sv]')).cursor");ic=await A.evaluate("getComputedStyle(document.getElementById('sisQ')).cursor")
                    chk(cur=='pointer' and bc=='pointer' and ic!='pointer','손가락 커서: 누를 수 있는 줄 · 단추(입력칸은 그대로)',[cur,bc,ic])
                    await A.click('[data-sper="l12"]');await A.click('[data-shaul=""]');await A.click('[data-sv="ag"]');await A.wait_for_selector('#sisV tr[data-sagr]')
                    n=await A.evaluate("document.querySelectorAll('#sisV tr[data-sagr]').length");k=await A.inner_text('#sisV .siskp')
                    chk(n>=25 and '상위 5곳' in k and '온라인 여행사' in k,'여행사: 순위 표 · 집중도 · OTA 비중',[n,k[:200]])
                    await A.click('[data-sagt="spc"]');t=await A.inner_text('#sisV table');chk('사쿠라트래블코리아' in t and '한빛투어' not in t,'여행사 유형 칩(지역 전문)',t[:200])
                    await A.click('#sisV tr[data-sagr]');await A.wait_for_selector('[data-sagx]');t=await A.inner_text('#sisV')
                    chk('노선별 실적' in t and '지역별' in t,'여행사를 누르면 그 여행사의 지역 · 노선 실적',t[:300])
                    await A.click('[data-sv="sum"]');k2=await A.inner_text('#sisV .siskp');chk('여행사' in await A.inner_text('.sisf'),'다른 탭에서도 여행사 조건 유지(칩)')
                    await A.screenshot(path='/tmp/s207_pc.png',full_page=False)
                else:
                    await A.click('[data-sv="ag"]');await A.wait_for_selector('#sisV tr[data-sagr]')
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth})");chk(m['sw']<=w+1,'폰: 여행사 화면 가로 넘침 없음',m)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot207: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
