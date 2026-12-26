# 3.88.0 D8 영업 실적 분석: 가상 실적(2015-01 ~ 2026-11) · 요약 · 노선별 · 판매채널 · 판매지역 · 편별 · 타사 비교 · 보고서 만들기(CSV) · 원자료(추출 형식) · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8891;U=f'http://localhost:{PORT}/'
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
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=60000)
                await A.click('#grps [data-g="sal"]');await A.locator('#tabSis').dispatch_event('click')
                await A.wait_for_selector('#sisV .siskp',timeout=60000);t0=time.time()
                k=await A.inner_text('#sisV .siskp');chk(re.search(r'탑승객\s*[\d,]{6,}',k) and '전년' in k and '%' in k,f'{dv}: 요약 — 지표 카드(최근 12개월 · 전년 대비)',k[:300])
                rows=await A.evaluate("document.querySelectorAll('#sisV tbody tr').length");chk(rows==10,f'{dv}: 요약 — 노선 상위 10',rows)
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot200_sum.png'),full_page=False)
                    for v in ['rt','ch','pos','fl','mk','rep','raw']:
                        await A.click(f'#pSis [data-sv="{v}"]');await A.wait_for_timeout(400)
                    await A.click('#pSis [data-sv="rt"]');await A.wait_for_timeout(300);n=await A.evaluate("document.querySelectorAll('#sisV tbody tr').length")
                    chk(n>=40,'노선별: 노선 40개 넘게(지금 운항 노선, 12월 신규 제외)',n)
                    await A.click('#pSis [data-sreg="일본"]');await A.wait_for_timeout(300);jp=await A.evaluate("[...document.querySelectorAll('#sisV tbody td.nm')].map(x=>x.innerText)")
                    chk(len(jp)>=8 and all(re.search(r'NRT|KIX|FUK|CTS|OKA|NGO|KMJ|HSG|UKB',x) for x in jp),'지역 「일본」 → 일본 노선만',jp)
                    await A.click('#pSis [data-sreg=""]');await A.wait_for_timeout(200)
                    await A.click('#sisV tr[data-srt="ICN-NRT"]');await A.wait_for_timeout(500);fl=await A.evaluate("({v:[...document.querySelectorAll('#pSis [data-sv]')].find(b=>b.getAttribute('aria-pressed')==='true').dataset.sv,n:document.querySelectorAll('#sisV tbody tr').length,h:document.querySelector('#sisV h4').innerText})")
                    chk(fl['v']=='fl' and fl['n']>=8 and 'ICN-NRT' in fl['h'],'노선 표에서 ICN-NRT 누르면 편별 실적(가는 · 오는 편)',fl)
                    await A.click('#pSis [data-sper="y19"]');await A.wait_for_timeout(300);await A.click('#pSis [data-sv="sum"]');await A.wait_for_timeout(300);k19=await A.inner_text('#sisV .siskp')
                    await A.click('#pSis [data-sper="c"]');await A.fill('#sisFrom','2020-06');await A.dispatch_event('#sisFrom','change');await A.fill('#sisTo','2020-08');await A.dispatch_event('#sisTo','change');await A.wait_for_timeout(300);kc=await A.inner_text('#sisV .siskp')
                    num=lambda t:int((re.search(r'탑승객\s*([\d,]+)',t) or re.search('(0)','0')).group(1).replace(',',''));p19=num(k19);pc=num(kc)
                    chk(pc<p19/4,'코로나(2020-06 ~ 08, ICN-NRT): 2019년보다 크게 줄어듦',[p19,pc])
                    await A.click('#pSis [data-sper="l12"]');await A.click('#pSis [data-sv="mk"]');await A.wait_for_selector('#sisV .stbl tr.me',timeout=120000)
                    mk=await A.evaluate("({n:document.querySelectorAll('#sisV .stbl tbody tr').length,svg:!!document.querySelector('#sisC1 svg'),t:document.querySelector('#sisV .stbl tbody').innerText.slice(0,400)})")
                    chk(mk['n']>=3 and mk['svg'],'타사 비교(ICN-NRT): 우리 회사 + 타사 항공사별 탑승률 · 점유율, 월별 탑승률 그래프',mk)
                    await A.screenshot(path=os.path.join(HERE,'shot200_mk.png'))
                    await A.click('#pSis [data-rtc="1"]');await A.click('#pSis [data-sv="ch"]');await A.wait_for_timeout(400);ch=await A.evaluate("[...document.querySelectorAll('#sisV .scard')[1].querySelectorAll('tbody td.nm')].map(x=>x.innerText)")
                    chk(any('모바일(앱)' in x for x in ch) and any('BSP' in x for x in ch) and any('해외' in x for x in ch),'판매채널: 한국 · 해외 직판 · 간판 채널별',ch[:8])
                    await A.screenshot(path=os.path.join(HERE,'shot200_ch.png'))
                    await A.click('#pSis [data-sv="rep"]');await A.click('#pSis [data-srr="reg"]');await A.click('#pSis [data-src="y"]');await A.click('#pSis [data-sper="c"]');await A.fill('#sisFrom','2019-01');await A.dispatch_event('#sisFrom','change');await A.wait_for_timeout(500)
                    rp=await A.evaluate("({h:[...document.querySelectorAll('#sisRepOut thead th')].map(x=>x.innerText),n:document.querySelectorAll('#sisRepOut tbody tr').length,svg:!!document.querySelector('#sisRepOut svg')})")
                    chk('2019' in rp['h'] and '2026' in rp['h'] and '합계' in rp['h'] and rp['n']>=6 and rp['svg'],'보고서 만들기: 줄 지역 × 칸 연도(2019 ~ 2026) 표 · 그래프',rp)
                    async with A.expect_download() as dl:await A.click('#pSis [data-sra="csv"]')
                    d=await dl.value;txt=open(await d.path(),encoding='utf-8-sig').read();chk(txt.startswith('지역 / 탑승객') and '국내' in txt,'보고서 CSV 내려받기',txt[:120])
                    await A.fill('#sisRT','지역별 연도 탑승객');await A.click('#pSis [data-sra="save"]');await A.wait_for_timeout(300);sv=await A.evaluate("[...document.querySelectorAll('#pSis [data-srl]')].map(x=>x.innerText)")
                    chk('지역별 연도 탑승객' in sv,'보고서 저장 → 「저장한 보고서」',sv)
                    await A.click('#pSis [data-srr="ch"]');await A.click('#pSis [data-srk="lf"]');await A.wait_for_timeout(200);er=await A.inner_text('#sisRepOut');chk('계산하지 않습니다' in er,'판매채널로 나누고 탑승률을 선택하면 안내(공급이 없는 줄)',er[:80])
                    await A.click('#pSis [data-srk="pax"]')
                    await A.click('#pSis [data-sper="l3m"]');await A.click('#pSis [data-sv="raw"]');await A.wait_for_timeout(400)
                    rw=await A.evaluate("({h:[...document.querySelectorAll('#sisV thead th')].map(x=>x.innerText),n:document.querySelectorAll('#sisV tbody tr').length,r:document.querySelector('#sisV tbody tr').innerText})")
                    chk(rw['h'][:4]==['소노선','운항년도','운항월','운항편'] and len(rw['h'])==27 and rw['n']==300,'원자료: 추출 자료 25칸 + 여행사 · 대리점 번호 · 300줄',rw)
                    async with A.expect_download() as dl:await A.click('#pSis [data-sraw="csv"]')
                    d=await dl.value;L=open(await d.path(),encoding='utf-8-sig').read().splitlines();chk(len(L)>3000 and L[0].startswith('소노선,운항년도'),'원자료 CSV(최근 3개월 전체)',len(L))
                    # 원자료 합계 = 요약 합계(최근 3개월)
                    import csv
                    R=list(csv.reader(L));ci=R[0].index('탑승객');px=sum(int(r[ci]) for r in R[1:]);await A.click('#pSis [data-sv="sum"]');await A.wait_for_timeout(300);ks=await A.inner_text('#sisV .siskp');ps=int(re.search(r'탑승객\s*([\d,]+)',ks).group(1).replace(',',''))
                    chk(abs(px-ps)/ps<0.01,'원자료 탑승객 합계 ≈ 요약 탑승객(1% 안)',[px,ps])
                    # 같은 원본이면 같은 숫자
                    await A.reload();await A.wait_for_function("document.getElementById('login').hidden",timeout=120000);await A.click('#grps [data-g="sal"]');await A.locator('#tabSis').dispatch_event('click');await A.wait_for_selector('#sisV .siskp',timeout=60000)
                    k2=await A.inner_text('#sisV .siskp');chk(k2.split('\n')[:3]==k.split('\n')[:3],'다시 열어도 같은 숫자(난수 씨앗 고정)',[k[:60],k2[:60]])
                else:
                    g=await A.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,wrap:[...document.querySelectorAll('#pSis .sch, #pSis .sisv button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>40).map(x=>x.innerText)})")
                    chk(g['sw']<=g['iw'] and not g['wrap'],'폰: 가로 넘침 · 칩 줄바꿈 없음',g)
                    await A.screenshot(path=os.path.join(HERE,'shot200_ph.png'),full_page=True)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot200: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
