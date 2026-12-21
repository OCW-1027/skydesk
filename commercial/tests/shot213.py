# 3.131.0 G2 목표(OKR) · 1:1 면담 — 내 정보에서 목표 추가 · 고치기 · 진행률, 인사 관리 「팀 목표 · 1:1」 → 1:1 잡기 · 면담자 메모 · 할 일 · 완료, 내 정보 1:1 목록 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8899;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('my')");await A.wait_for_selector('#okrMy [data-okr=new]',timeout=30000)
                if dv=='PC':
                    await A.click('#okrMy [data-okr=new]');await A.fill('#okObj','일본 노선 단체 판매를 키운다')
                    await A.fill('[data-okk="0"][data-f="t"]','단체 매출');await A.fill('[data-okk="0"][data-f="cur"]','120');await A.fill('[data-okk="0"][data-f="tgt"]','480');await A.fill('[data-okk="0"][data-f="unit"]','백만원')
                    await A.fill('[data-okk="1"][data-f="t"]','신규 여행사');await A.fill('[data-okk="1"][data-f="cur"]','3');await A.fill('[data-okk="1"][data-f="tgt"]','3')
                    await A.click('[data-okr=save]');await A.wait_for_selector('#okrMy .okcard');t=await A.inner_text('#okrMy');chk('일본 노선 단체 판매' in t and '63%' in t,'목표 추가 → 카드 · 진행률 (25% + 100%) ÷ 2 ≈ 63%',t[:300])
                    await A.click('#okrMy [data-okr=ed]');await A.fill('[data-okk="0"][data-f="cur"]','480');await A.click('[data-okst="done"]');await A.click('[data-okr=save]');await A.wait_for_function("document.getElementById('okrMy').innerText.includes('달성')",timeout=15000)
                    t=await A.inner_text('#okrMy');chk('달성' in t and '100%' in t,'고치기 → 100% · 달성',t[:300])
                    bad0=await A.evaluate("(async()=>{document.querySelector('#okrMy [data-okr=new]').click();await new Promise(r=>setTimeout(r,200));document.getElementById('okObj').value='x';document.querySelector('[data-okk=\"0\"][data-f=\"t\"]').value='k';document.querySelector('[data-okk=\"0\"][data-f=\"tgt\"]').value='0';document.querySelector('[data-okr=save]').click();await new Promise(r=>setTimeout(r,300));return document.getElementById('okMsg').textContent})()")
                    chk('0보다 큰' in bad0,'목표값 0 → 안내',bad0);await A.click('[data-okr=x]')
                    # 인사 관리 → 팀 목표 · 1:1 → 1:1 잡기
                    await A.evaluate("go('hrm')");await A.wait_for_selector('[data-okr=team]',timeout=30000);await A.click('[data-okr=team]');await A.wait_for_selector('#okTt tbody tr [data-one=with]',timeout=30000)
                    nm=await A.evaluate("document.querySelector('#okTt tbody tr td').textContent.split(' ')[0]");await A.click('#okTt tbody tr [data-one=with] >> nth=0')
                    await A.wait_for_selector('#o1A');await A.fill('#o1D','2027-01-20');await A.fill('#o1A','상반기 목표 점검');await A.fill('#o1P','면담자만 보는 메모');await A.fill('[data-o1k="0"][data-f="t"]','여행사 3곳 방문 계획')
                    await A.click('[data-one=save]');await A.wait_for_timeout(1500);em=await A.evaluate("(document.getElementById('o1Msg')||{}).textContent||''");chk(not em,'1:1 저장 오류 없음',em);await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=15000)
                    t=await A.inner_text('#okTt');chk('2027-01-20' in t,f'1:1 잡기({nm}) → 팀 표 「다음 1:1」',t[:300])
                    await A.click(f'#okTt tbody tr:has-text("{nm}") [data-okr=view]');await A.wait_for_selector('#mgDc .okl');chk(True,'목표 보기 창');await A.click('[data-okr=x]')
                    await A.evaluate("go('my')");await A.wait_for_selector('#okrMy [data-one=open]',timeout=30000);t=await A.inner_text('#okrMy');chk(nm in t and '예정' in t and '할 일 0/1' in t,'내 정보 1:1 목록(예정 · 할 일)',t[-300:])
                    await A.click('#okrMy [data-one=open]');await A.wait_for_selector('#o1P');pv=await A.input_value('#o1P');chk(pv=='면담자만 보는 메모','면담자는 자기 메모를 봄',pv)
                    await A.fill('#o1N','합의: 2월까지 3곳');await A.check('[data-o1k="0"][data-f="done"]');await A.click('[data-o1st="done"]');await A.click('[data-one=save]');await A.wait_for_function("document.getElementById('okrMy').innerText.includes('완료')",timeout=15000)
                    t=await A.inner_text('#okrMy');chk('완료' in t and '할 일 1/1' in t,'1:1 완료 · 할 일 1/1',t[-300:])
                else:
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 내 정보 가로 넘침 없음',m)
                    await A.evaluate("go('hrm')");await A.wait_for_selector('[data-okr=team]',timeout=30000);await A.click('[data-okr=team]');await A.wait_for_selector('#okTt',timeout=30000)
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 팀 목표 · 1:1 가로 넘침 없음',m)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot213:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
