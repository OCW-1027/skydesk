# 3.100.0 D8 보고서 5종 · 즐겨찾기 · 공유(원본 shot200 머리글 재사용): 가상 실적(2015-01 ~ 2026-11) · 요약 · 노선별 · 판매채널 · 판매지역 · 편별 · 타사 비교 · 보고서 만들기(CSV) · 원자료(추출 형식) · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8894;U=f'http://localhost:{PORT}/'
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
                await A.wait_for_selector('#sisV .siskp',timeout=60000);await A.click('[data-sv="rpt"]');await A.wait_for_selector('#sarDoc')
                for t,key,must in (('rt','지역 · 노선 리뷰',['노선 4분면','증편']),('ch','판매 채널 · 여행사 리뷰',['직판 비중','여행사 상위 20','HHI']),('pl','계획 대비 실적',['달성률','남은','계획 대비 미달이 가장 큰 노선']),('yr','연간 리뷰',['2019년 같은 기간','노선망 변화','매출 상위 10 노선'])):
                    await A.click(f'[data-srpt="{t}"]');await A.wait_for_function(f"document.querySelector('#sarDoc h3').textContent==='{key}'")
                    tx=await A.inner_text('#sarDoc');ng=await A.evaluate("document.querySelectorAll('#sarDoc svg').length")
                    chk(all(x in tx for x in must) and ng>=1 and '생성하지 못했습니다' not in tx,f'{dv}: {key} — 결론 · 표 · 그래프',[x for x in must if x not in tx]+[ng,tx[:160]])
                    if dv=='폰':
                        m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,f'폰: {key} 가로 넘침 없음',m)
                    elif t=='yr':
                        await A.click('[data-srpm]:nth-of-type(4)');tx=await A.inner_text('#sarDoc .srmsg');chk(re.search(r'20\d\d년',tx) is not None,'연간: 다른 해 선택',tx[:80])
                        await A.click('[data-srpm="'+str(2020*12-2015*12+11)+'"]');tx=await A.inner_text('#sarDoc');chk('운휴' in tx or '코로나' in tx,'2020년: 노선망 변화(운휴 · 코로나)',tx[-400:])
                if dv=='PC':
                    await A.click('[data-srpt="rt"]');await A.click('[data-sreg="유럽"]');await A.wait_for_function("document.querySelector('#sarDoc .srh p').textContent.includes('유럽')")
                    await A.click('[data-srpa="fav"]');fv=await A.evaluate("[...document.querySelectorAll('[data-srfv]')].map(b=>b.textContent)");chk(any('지역 · 노선 리뷰 · 유럽' in x for x in fv),'즐겨찾기 추가(종류 · 범위)',fv)
                    await A.click('[data-sreg=""]');await A.click('[data-srpt="mon"]');await A.click('[data-srfv]');await A.wait_for_function("document.querySelector('#sarDoc h3').textContent==='지역 · 노선 리뷰'&&document.querySelector('#sarDoc .srh p').textContent.includes('유럽')")
                    chk(True,'즐겨찾기를 누르면 같은 종류 · 범위로 최신 달')
                    await A.click('[data-sv="raw"]');await A.wait_for_selector('.sraw table');hh=await A.evaluate("[...document.querySelectorAll('.sraw th')].map(x=>x.textContent)");ag=await A.evaluate("[...document.querySelectorAll('.sraw tbody tr')].filter(r=>r.children[8].textContent.trim()).length")
                    chk('여행사' in hh and ag>0,'원자료: 여행사 · 대리점 번호 칸',[hh[6:11],ag])
                    await A.click('[data-sv="rpt"]');await A.wait_for_selector('#sarDoc')
                    await A.click('[data-srpa="share"]');await A.wait_for_selector('#sarShTx');sh=await A.input_value('#sarShTx');chk('?op=sis&id=' in sh and '지역 · 노선 리뷰' in sh,'공유: 링크 · 한 줄 결론',sh[:200])
                    link=re.search(r'(http\S+)',sh).group(1)
                    chs=await A.evaluate("[...document.querySelectorAll('[data-srsh=ch]')].map(b=>b.textContent)")
                    if chs:
                        await A.click('[data-srsh=ch]');await A.wait_for_function("!document.getElementById('pgMsg').hidden",timeout=20000);await A.wait_for_timeout(1500)
                        mt=await A.inner_text('#pgMsg');chk('지역 · 노선 리뷰' in mt and '?op=sis' in mt,'Garrula 채널로 보내면 그 채널에 새 글로 보임',[chs[:3],mt[-300:]])
                    else:
                        chk(False,'보낼 채널 없음',chs);await A.click('#mgDx')
                    B2=await cx.new_page();B2.on('pageerror',lambda e:E.append(str(e)));await B2.route(re.compile(r'https://.*'),lambda r:r.abort());await B2.goto(link);await B2.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                    if not await B2.evaluate("document.getElementById('login').hidden"):
                        await B2.fill('#lgId','admin');await B2.fill('#lgPw','Garrula-2026');await B2.click('#lgGo')
                    await B2.wait_for_function("(()=>{const d=document.querySelector('#sarDoc h3');return !!d&&d.textContent==='지역 · 노선 리뷰'})()",timeout=120000);t2=await B2.inner_text('#sarDoc .srh');chk('유럽' in t2,'공유 링크를 열면 같은 보고서',t2[:120]);await B2.close()
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot209: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
