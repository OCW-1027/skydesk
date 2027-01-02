# 3.67.0 화면: 파트장 지정 단추 · 부서 국내/해외 칩 · 퇴직자 경력증명 대신 신청 (PC · 휴대폰)
#: 체크리스트를 눌러도 입력 유지 · 진행 중 품의 단추 · 휴대폰 발령 이력 카드 · 임시 보관에 발령 연결 · 근태 마감 단추(권한 4만) · 검색 결과 CSV (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8883;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,cf,_=call('GET','pd/cfg',None,ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t);s1,k1,_=call('POST','pd/calc',{'ym':ym},ck)   # 지난달은 시연 급여가 이미 공개되어 확정이 막힘(아래에서 확인)
        pm=f"{t.tm_year-1 if t.tm_mon==1 else t.tm_year}-{12 if t.tm_mon==1 else t.tm_mon-1:02d}";call('POST','pd/calc',{'ym':pm},ck);_,mj,_=call('GET','pd/month?ym='+pm,None,ck);s0,j0,_=call('POST','pd/close',{'ym':pm,'g':mj.get('g',0),'fx':{'USD':{'KRW':1450,'JPY':155}}},ck)
        chk(s0==409 and '급여' in j0.get('err',''),'지난달: 급여가 이미 확정 · 공개된 달은 퍼듐 확정 막음(급여에 안 들어가는 일 방지)',[s0,j0])
        chk(len(cf.get('rates',[]))==5 and s1==200 and k1.get('n',0)>0,'준비: 시연 기준표 5개 도시 · 시연 스케줄로 계산',[len(cf.get('rates',[])),s1,k1,ym])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate(f"window.__pd.PD.ym='{ym}';go('pay')");await A.wait_for_selector('#pySide [data-v=pd]',timeout=30000);await A.click('#pySide [data-v=pd]');await A.wait_for_selector('.pdsum',timeout=20000)
                r=await A.evaluate("({ttl:document.getElementById('pyTtl').textContent,n:document.querySelectorAll('tr[data-pd=row]').length,sum:document.querySelector('.pdsum').textContent,calc:!!document.querySelector('[data-pd=calc]'),sel:document.querySelectorAll('#pyMain select').length})")
                chk(r['ttl']=='퍼듐(해외 체재비)' and r['n']>0 and 'USD' in r['sum'] and r['calc'] and r['sel']==0,f'{dv}: 급여 → 퍼듐 월 내역 — 직원별 줄 · 합계 · 계산 단추 · 드롭다운 없음',r)
                await A.click('tr[data-pd=row] >> nth=0');await A.wait_for_selector('.pdper',timeout=15000)
                r=await A.evaluate("({rows:document.querySelectorAll('.pddet tbody tr').length,t:document.querySelector('.pddet').textContent})")
                chk(r['rows']>0 and 'h' in r['t'],f'{dv}: 직원 명세 — 체재별 도시 · 도착 · 출발 · 시간 · 금액',r)
                if dv=='폰':
                    m=await A.evaluate("(()=>{const d=document.querySelector('.pdper');return {sw:document.documentElement.scrollWidth,mx:Math.max(...[...d.querySelectorAll('td,button,input')].map(e=>e.getBoundingClientRect().right)),dw:[...d.querySelectorAll('td.nw')].some(e=>e.getBoundingClientRect().height>40)}})()")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['dw'],'폰: 명세 카드 — 넘침 · 날짜 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot181_phdet.png'))
                await A.fill('#pdAa','12.345');await A.click('[data-pdx=adj]');await A.wait_for_timeout(300);m1=await A.evaluate("document.getElementById('pdAm').textContent")
                await A.fill('#pdAa','12.50');await A.fill('#pdAw','시험 조정');await A.click('[data-pdx=adj]');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=15000);await A.wait_for_timeout(1200)
                r=await A.evaluate("[...document.querySelectorAll('tr[data-pd=row] td[data-l=조정]')].map(e=>e.textContent).filter(Boolean)")
                chk('소수 둘째' in m1 and '12.50' in r,f'{dv}: 조정 — 소수 셋째 자리 거절 · 저장 후 목록 반영',[m1,r])
                if dv=='PC':   # W532-05: 명세 응답이 늦는 사이 달을 변경하면 그 응답은 버림
                    async def slow(rt):
                        await asyncio.sleep(1.8);await rt.continue_()
                    await A.route(re.compile(r'.*/api/g/pd/person.*'),slow);await A.click('tr[data-pd=row] >> nth=0');await A.wait_for_timeout(200)
                    await A.evaluate("(()=>{const i=document.getElementById('pdYm');i.value='2027-03';i.dispatchEvent(new Event('change',{bubbles:true}));})()");await A.wait_for_timeout(2600)
                    hid=await A.evaluate("!document.querySelector('.pdper')||document.getElementById('mgDlg').hidden");await A.unroute(re.compile(r'.*/api/g/pd/person.*'))
                    chk(hid,'PC: W532-05 늦게 온 명세 응답(달 변경된 후)은 창을 열지 않음',hid)
                    await A.evaluate(f"(()=>{{const i=document.getElementById('pdYm');i.value='{ym}';i.dispatchEvent(new Event('change',{{bubbles:true}}));}})()");await A.wait_for_selector('tr[data-pd=row]',timeout=15000)
                    await A.click('[data-pd=chip][data-k=tab][data-v=rates]');await A.wait_for_selector('.pdrate',timeout=10000);n0=await A.evaluate("document.querySelectorAll('.pdrate').length")
                    await A.click('[data-pd=radd]');L='.pdrate >> nth=-1'
                    for f,v in (('area','태국'),('nm','방콕'),('iata','bkk'),('fc','5'),('cc','4')):await A.fill(f'{L} >> [data-f={f}]',v)
                    await A.fill(f'{L} >> [data-f=d0]','2026-01-01');await A.click('[data-pd=rsave]');await A.wait_for_timeout(1500)
                    _,cf2,_=call('GET','pd/cfg',None,ck);bk=[x for x in cf2['rates'] if x['iata']=='BKK']
                    chk(n0==5 and len(cf2['rates'])==6 and bk and bk[0]['cc']==4,'PC: 기준표 도시 추가 → 저장(공항 코드 대문자)',[n0,len(cf2['rates']),bk])
                    await A.click('[data-pd=chip][data-k=tab][data-v=cfg]');await A.wait_for_selector('#pdPv',timeout=10000);p0=await A.evaluate("document.getElementById('pdPv').textContent")
                    await A.click('[data-pd=chip][data-k=how][data-v=day]');await A.wait_for_timeout(300);p1=await A.evaluate("document.getElementById('pdPv').textContent")
                    await A.click('[data-pd=csave]');await A.wait_for_timeout(1500);_,cf3,_=call('GET','pd/cfg',None,ck)
                    chk('시간 ×' in p0 and '나머지' in p1 and cf3['cfg']['how']=='day','PC: 계산 규칙 — 방식 칩 · 예시 바로 계산 · 저장',[p0[-60:],p1[-60:],cf3['cfg']['how']])
                    await A.click('[data-pd=chip][data-k=landOn][data-v="1"]');await A.wait_for_selector('[data-c=landCC]',timeout=5000);await A.fill('[data-c=landCC]','15,000');await A.click('[data-pd=chip][data-k=fxd][data-v=first]');await A.click('[data-pd=csave]');await A.wait_for_timeout(1500);_,cf4,_=call('GET','pd/cfg',None,ck)
                    chk(cf4['cfg']['land']['on']==1 and cf4['cfg']['land']['CC']==15000 and cf4['cfg']['fxd']=='first','PC: 3.69.0 이착륙 수당 지급 · 직급별 금액 · 환율 기준일 매월 1일 저장',cf4['cfg'].get('land'))
                    await A.click('[data-pd=chip][data-k=othOn][data-v="1"]');await A.wait_for_selector('[data-c=otKRasb1]',timeout=5000);await A.fill('[data-c=otKRasb1]','45,000');await A.fill('[data-c=otJPngt0]','2500');await A.click('[data-pd=chip][data-k=othAbr][data-v=full]');await A.click('[data-pd=chip][data-k=othLaw][data-v="0"]')
                    await A.locator('.pdoth').scroll_into_view_if_needed();await A.screenshot(path=os.path.join(HERE,'shot181_oth.png'));await A.click('[data-pd=csave]');await A.wait_for_timeout(1500);_,cf6,_=call('GET','pd/cfg',None,ck);o6=cf6['cfg']['oth']
                    chk(o6['on']==1 and o6['KR']['asb']==[30000,45000] and o6['JP']['ngt'][0]==2500 and o6['abr']=='full' and o6['law']==0 and cf6['cfg']['land']['CC']==15000,'PC: 3.94.0 기타 승무 수당 — 지급 · 한국 객실 공항 대기 45,000원 · 일본 운항 야간 2,500엔 · 국외근로 전액 · 법정 야간 끄기 저장(이착륙 그대로)',o6)
                    call('POST','pd/cfg',{'cfg':{'qtI':15,'oth':{'on':1}}},ck)
                    await A.click('[data-pd=chip][data-k=tab][data-v=rates]');await A.wait_for_selector('.pdrate',timeout=10000)
                    await A.fill('.pdrate >> nth=0 >> [data-r=CC]','3.9');await A.click('.pdrate >> nth=0 >> [data-pd=meal][data-m="1"]');await A.fill('.pdrate >> nth=0 >> [data-f=memo]','점심 단품 가격대 메모');await A.click('[data-pd=rsave]');await A.wait_for_timeout(1500)
                    _,cf5,_=call('GET','pd/cfg',None,ck);r0=cf5['rates'][0]
                    chk(r0.get('r',{}).get('CC')==3.9 and r0['mp'][1]==1 and r0.get('memo')=='점심 단품 가격대 메모','PC: 3.69.0 기준표 승무원 단가 · 호텔 중식 제공 · 물가 메모 저장',r0)
                    call('POST','pd/cfg',{'cfg':{'qtI':15,'qtD':8,'land':{'on':1,'cur':'KRW','CAP':30000,'FO':25000,'PUR':20000,'CC':15000}}},ck);call('POST','pd/calc',{'ym':ym},ck)
                    await A.evaluate("window.__pd.PD.tab='month';window.__pd.pdOpen()");await A.wait_for_selector('.pdsum',timeout=15000)
                    r=await A.evaluate("({s:document.querySelector('.pdsum').textContent,l:[...document.querySelectorAll('td[data-l=이착륙]')].map(e=>e.textContent).filter(Boolean).length})")
                    chk('이착륙 수당' in r['s'] and 'KRW' in r['s'] and r['l']>0,'PC: 3.69.0 월 내역 이착륙 수당 합계 · 직원별 칸',r)
                    r2=await A.evaluate("[...document.querySelectorAll('td[data-l=\"기타 승무수당\"]')].map(e=>e.textContent).filter(Boolean)")
                    chk(len(r2)>0 and all('국제선 블록시간' in x for x in r2[:3]),'PC: 3.94.0 월 내역 기타 수당 칸(근무표 건수 · 국제선 블록 비율)',r2[:3])
                    await A.click('[data-pd=chip][data-k=tab][data-v=month]');await A.wait_for_selector('[data-pd=fxon]',timeout=10000);await A.click('[data-pd=fxon]')
                    await A.click('[data-pd=close]');await A.wait_for_timeout(300);m2=await A.evaluate("document.getElementById('pdM').textContent")
                    await A.fill('[data-fx=USD][data-to=KRW]','1,450.5');await A.fill('[data-fx=USD][data-to=JPY]','155.2');await A.click('[data-pd=close]');await A.click('#cfmOk');await A.wait_for_selector('[data-pd=reopen]',timeout=15000)
                    _,mo,_=call('GET','pd/month?ym='+ym,None,ck)
                    chk('환율' in m2 and mo['st']=='closed' and mo['fx']['USD']['KRW']==1450.5 and abs(mo['fx']['KRW']['JPY']-155.2/1450.5)<1e-5,'PC: 확정 — 환율 없으면 안내 · 쉼표 환율 · 확정 후 「확정 취소」',[m2,mo['st'],mo.get('fx')])
                    await A.screenshot(path=os.path.join(HERE,'shot181_pc.png'),full_page=False)
                    call('POST','pd/reopen',{'ym':ym},ck)
                else:
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth,wrap:[...document.querySelectorAll('#pyMain button')].some(e=>e.getBoundingClientRect().height>44&&e.offsetParent)})")
                    chk(m['sw']<=390 and not m['wrap'],'폰: 월 내역 — 가로 넘침 · 단추 줄바꿈 없음',m)
                    await A.click('[data-pd=chip][data-k=tab][data-v=rates]');await A.wait_for_selector('.pdrate',timeout=10000)
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth,mx:Math.max(...[...document.querySelectorAll('.pdrate input,.pdrate button')].map(e=>e.getBoundingClientRect().right))})")
                    chk(m['sw']<=390 and m['mx']<=390,'폰: 기준표 카드 — 넘침 없음',m);await A.screenshot(path=os.path.join(HERE,'shot181_phrate.png'))
                    await A.click('[data-pd=chip][data-k=tab][data-v=cfg]');await A.wait_for_selector('#pdPv',timeout=10000)
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth,wrap:[...document.querySelectorAll('#pyMain .wkpick')].some(e=>e.getBoundingClientRect().height>40),mx:Math.max(...[...document.querySelectorAll('#pyMain .wkpick')].map(e=>e.getBoundingClientRect().right))})")
                    chk(m['sw']<=390 and not m['wrap'] and m['mx']<=390,'폰: 계산 규칙 칩 — 넘침 · 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot181_phcfg.png'))
                await cx.close()
            await b.close()
    finally:
        srv.terminate()
    chk(not E,'화면 오류 없음',E[:3])
    print('\n== shot181:','모두 통과' if not bad else 'FAIL '+str(len(bad)),bad)
asyncio.run(main())
