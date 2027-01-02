# D8 4단계(3.128.0): 직접 분석 여행사 줄/칸 · 수익성(노선 · 지점 · 비용 가정) · 계획 입력(양식 다운로드 · CSV 업로드 → 비교 「계획」 반영)
import asyncio,json,os,re,subprocess,time,urllib.request,csv,io
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8896;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
CK={}
def call2(m,pth):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,headers=dict(H,Cookie=CK.get('c','')))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read())
    except urllib.error.HTTPError as e:return e.code,{}
def call(m,pth,body=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=H)
    try:
        with urllib.request.urlopen(rq) as r:return r.status
    except urllib.error.HTTPError as e:return e.code
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'})
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
                await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
                await A.fill('#lgId','admin');await A.fill('#lgPw','Garrula-2026');await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=60000)
                ck=[c for c in await cx.cookies() if c['name']=='gs'];CK['c']=('gs='+ck[0]['value']) if ck else ''
                await A.click('#grps [data-g="sal"]');await A.locator('#tabSis').dispatch_event('click');await A.wait_for_selector('#sisV .siskp',timeout=60000)
                # ② 직접 분석: 여행사 줄 · 여행사 유형 칸
                await A.click('[data-sv="rep"]');await A.wait_for_selector('#sisRepOut');await A.click('[data-srr="ag"]');await A.wait_for_function("document.querySelector('#sisRepOut table')")
                rows=await A.evaluate("[...document.querySelectorAll('#sisRepOut tbody td.nm')].map(x=>x.textContent)")
                chk(len(rows)>=10 and '직판(여행사 없음)' in rows,f'{dv}: 직접 분석 — 여행사 줄(직판 포함 {len(rows)}행)',rows[:6])
                await A.click('[data-src="agt"]');cols=await A.evaluate("[...document.querySelectorAll('#sisRepOut thead th')].map(x=>x.textContent)")
                chk(any('패키지' in c for c in cols) and '합계' in cols,f'{dv}: 여행사 유형 칸',cols)
                tot=await A.evaluate("(()=>{const t=document.querySelector('#sisRepOut tfoot td:last-child');return t?t.textContent:''})()")
                await A.click('[data-srr="rt"]');await A.click('[data-src=""]');tot2=await A.evaluate("(()=>{const t=document.querySelector('#sisRepOut tfoot td:last-child');return t?t.textContent:''})()")
                chk(tot==tot2 and tot!='',f'{dv}: 여행사로 나눠도 탑승객 합계가 노선별 합계와 같음',[tot,tot2])
                await A.click('[data-srr="ag"]');await A.click('[data-srk="lf"]');er=await A.inner_text('#sisRepOut');chk('계산하지 않습니다' in er,f'{dv}: 여행사 + 탑승률은 안내',er[:80]);await A.click('[data-srk="pax"]')
                # ⑤ 운임 등급 · 예약 시점
                await A.click('[data-sv="fc"]');await A.wait_for_selector('#sfcCls tbody tr',timeout=60000)
                con=await A.inner_text('#sfcCon');nc=await A.evaluate("document.querySelectorAll('#sfcCls tbody tr').length");nl=await A.evaluate("document.querySelectorAll('#sfcLt tbody tr').length")
                shs=await A.evaluate("[...document.querySelectorAll('#sfcCls tbody td[data-l=\"비중\"]')].map(x=>parseFloat(x.textContent))")
                chk(nc==10 and nl==6 and '평균 예약 시점' in con and abs(sum(shs)-100)<0.6,f'{dv}: 운임 등급 · 예약 시점 — 등급 10 · 시점 6 · 비중 합 {sum(shs):.1f}%',[con[:120],shs])
                pax=await A.evaluate("[...document.querySelectorAll('#sfcCls tbody td[data-l=\"탑승객\"]')].reduce((a,x)=>a+parseInt(x.textContent.replace(/,/g,'')),0)")
                await A.click('[data-sv="sum"]');await A.wait_for_selector('#sisV .siskp');p0=await A.evaluate("parseInt(document.querySelector('#sisV .siskp .sk b').textContent.replace(/,/g,''))")
                chk(abs(pax-p0)<=1,f'{dv}: 등급별 탑승객 합 = 요약 탑승객',[pax,p0])
                await A.click('[data-sv="fc"]');await A.wait_for_selector('#sfcCls');await A.click('[data-shaul="장거리"]');await A.wait_for_selector('#sfcCon');c2=await A.inner_text('#sfcCon')
                lt=lambda s:int(re.search(r'출발 (\d+)일 전',s).group(1));chk(lt(c2)>lt(con),f'{dv}: 장거리는 더 일찍 예약',[lt(con),lt(c2)]);await A.click('[data-shaul=""]')
                if dv=='PC':
                    async with A.expect_download() as dl:await A.click('[data-sfca="csv"]')
                    d=await dl.value;t=open(await d.path(),encoding='utf-8-sig').read();chk(t.startswith('등급,구분,예약 시점') and t.count('\n')>=60,'운임 등급 CSV(60칸)',t[:60])
                else:
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 운임 · 예약 시점 가로 넘침 없음',m)
                # ⑥ 수익성
                await A.click('[data-sv="pf"]');await A.wait_for_selector('#spfRt tbody tr');n=await A.evaluate("document.querySelectorAll('#spfRt tbody tr').length");nb=await A.evaluate("document.querySelectorAll('#spfBr tbody tr').length")
                tx=await A.inner_text('#sisV');chk(n>=10 and nb>=3 and '추정 영업이익' in tx and '손익분기' in tx,f'{dv}: 수익성 — 노선 {n} · 지점 {nb} · 한 줄 결론',tx[:200])
                if dv=='PC':
                    pr0=await A.inner_text('#spfRt tfoot td:nth-child(8)')
                    await A.fill('[data-spfc="단거리"]','120');await A.click('[data-spfa="save"]');await A.wait_for_selector('#spfRt');pr1=await A.inner_text('#spfRt tfoot td:nth-child(8)')
                    f=lambda s:float(s.replace(',',''))
                    chk(f(pr1)<f(pr0),'비용 가정(단거리 CASK 120) 저장 → 이익 줄어듦',[pr0,pr1])
                    v=await A.input_value('[data-spfc="단거리"]');chk(v=='120','저장한 가정이 남음',v)
                    await A.click('[data-spfa="reset"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_timeout(500);await A.wait_for_selector('#spfRt');pr2=await A.inner_text('#spfRt tfoot td:nth-child(8)');chk(pr2==pr0,'기본값으로 되돌리기',[pr0,pr2])
                    async with A.expect_download() as dl:await A.click('[data-spfa="csv"]')
                    d=await dl.value;t=open(await d.path(),encoding='utf-8-sig').read();chk(t.startswith('노선,거리') and t.count('\n')>=n,'수익성 CSV',t[:80])
                    await A.click('[data-spfs="mg"]');mg=await A.evaluate("[...document.querySelectorAll('#spfRt tbody tr td:nth-child(9)')].slice(0,5).map(x=>parseFloat(x.textContent))")
                    chk(all(mg[i]>=mg[i+1] for i in range(len(mg)-1)),'이익률 순 정렬',mg)
                if dv=='PC':   # ④ 보고서 → 결재 「업무 보고서」
                    await A.click('[data-sv="rpt"]');await A.wait_for_selector('#sarDoc');con=await A.inner_text('#sarDoc .srmsg h4')
                    await A.click('[data-srpa="apv"]');await A.wait_for_selector('#rqT',timeout=30000);await A.wait_for_timeout(500)
                    ttl=await A.input_value('#rqT');body=await A.inner_text('#rqMain')
                    await A.wait_for_function("document.getElementById('rqMain').innerText.includes('.csv')",timeout=30000);body=await A.inner_text('#rqMain')
                    nt=await A.evaluate("document.querySelectorAll('#rqMain table').length")
                    chk('[보고] 월간 영업 실적 보고' in ttl and con[:15] in body and all(x in body for x in ('1. 보고 개요','2. 결론','핵심 지표','지역별 실적','검토 · 결정 요청 사항','보고드립니다')) and nt>=4,f'보고서 「결재 상신」 → 개요 · 결론 · 표 {nt}개 · 해설 · 결정 요청 사항',[ttl,body[:400]])
                    chk('.csv' in body,'보고서 표 CSV가 첨부됨',body[-300:])
                    await A.click('[data-rq="save"]');await A.wait_for_function("(document.getElementById('rqM')||{}).textContent!==undefined",timeout=5000);await A.wait_for_timeout(1500)
                    st,tm=call2('GET','gw/tmp');ok=st==200 and any('월간 영업 실적 보고' in (x.get('ttl') or '') for x in tm.get('rows',[]))
                    chk(ok,'서버가 본문(표 포함)을 받아 임시 보관됨',[st,str(tm)[:300]])
                    await A.click('#grps [data-g="sal"]');await A.locator('#tabSis').dispatch_event('click');await A.wait_for_selector('#sisV')
                # ⑦ 계획 입력
                await A.click('[data-sv="pl"]');await A.wait_for_selector('#splTbl')
                if dv=='PC':
                    async with A.expect_download() as dl:await A.click('[data-spla="tpl"]')
                    d=await dl.value;t=open(await d.path(),encoding='utf-8-sig').read();R=list(csv.reader(io.StringIO(t)))
                    chk(R[0]==['노선','월','탑승객','여객매출(백만원)'] and len(R)>100,f'계획 양식 다운로드({len(R)-1}행)',R[:2])
                    rk=R[1][0];yms=[r[1] for r in R[1:] if r[0]==rk];out=[R[0]]+[[r[0],r[1],str(int(float(r[2])*2)),str(round(float(r[3])*2,1))] for r in R[1:] if r[0]==rk]+[['ZZZ-QQQ',yms[0],'1','1']]
                    pth='/tmp/plan211.csv';open(pth,'w',encoding='utf-8-sig',newline='').write('\r\n'.join(','.join(x) for x in out))
                    await A.set_input_files('#splFile',pth);await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_function("document.getElementById('splMsg').textContent.includes('반영했습니다')",timeout=20000)
                    msg=await A.inner_text('#splMsg');c1=await A.evaluate("document.querySelectorAll('#splTbl td.spl1').length")
                    chk(c1==len(yms) and '1행은' in msg,f'CSV 업로드 → {c1}칸 반영 · 오류 행 1개는 뺌',[c1,len(yms),msg])
                    # 요약의 계획 비교가 변경되는지(그 노선만 고름, 최근 12개월이 올린 연도와 겹침)
                    await A.click('[data-sv="sum"]');await A.click('[data-scmp="plan"]');await A.fill('#sisQ',rk.split('-')[1]);await A.press('#sisQ','Enter');await A.wait_for_selector('#sisV .siskp')
                    k1=await A.inner_text('#sisV .siskp .sk:first-child small')
                    await A.click('[data-sv="pl"]');await A.click('[data-spla="clr"]');await A.wait_for_selector('#cfmOk');await A.click('#cfmOk');await A.wait_for_function("document.querySelectorAll('#splTbl td.spl1').length===0")
                    await A.click('[data-sv="sum"]');await A.wait_for_selector('#sisV .siskp');k2=await A.inner_text('#sisV .siskp .sk:first-child small')
                    chk(k1!=k2,'업로드한 계획이 요약의 「계획 대비」에 반영 · 삭제하면 추정으로 돌아감',[k1,k2])
                    bad_t='/tmp/plan211b.csv';open(bad_t,'w',encoding='utf-8').write('a,b\n1,2');await A.click('[data-sv="pl"]');await A.set_input_files('#splFile',bad_t);await A.wait_for_function("document.getElementById('splMsg').textContent.includes('업로드할 수 있는 행이 없습니다')",timeout=10000)
                    chk(True,'제목이 틀린 CSV → 안내')
                else:
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 계획 입력 가로 넘침 없음',m)
                    await A.click('[data-sv="pf"]');await A.wait_for_selector('#spfRt');m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 수익성 가로 넘침 없음',m)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot211:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
