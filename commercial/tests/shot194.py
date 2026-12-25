# 3.81.0 업무 감사 기록: 권한 관리 → 업무 감사 기록(구분 칩 · 기간 · 검색 · 더 보기 · CSV) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8888;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        t=time.gmtime(time.time()+9*3600);ym=time.strftime('%Y-%m',t)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for i in range(130):call('POST','admin/settings',{'links':f'ex{i}.com'},ck)
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__gadm",timeout=180000)
                await A.evaluate("go('acl')");await A.wait_for_selector('#acSide [data-ac=view][data-v=aud]',timeout=30000);await A.click('#acSide [data-ac=view][data-v=aud]');await A.wait_for_selector('.audtbl tbody tr',timeout=30000)
                r=await A.evaluate("({n:document.querySelectorAll('.audtbl tbody tr').length,more:!!document.querySelector('[data-aud=more]'),k:[...document.querySelectorAll('[data-aud=k]')].map(x=>x.dataset.v),ttl:document.getElementById('acTtl').textContent,act:[...document.querySelectorAll('.audact')].map(x=>x.textContent).slice(0,3)})")
                chk(r['n']==100 and r['more'] and 'pay' in r['k'] and '업무 감사 기록' in r['ttl'] and '설정 변경' in r['act'],f'{dv}: 업무 감사 기록 100건 · 더 보기 · 메이커는 급여 칩 · 동작 한국어',r)
                if dv=='PC':
                    await A.click('[data-aud=more]');await A.wait_for_function("document.querySelectorAll('.audtbl tbody tr').length>100",timeout=15000);n2=await A.evaluate("document.querySelectorAll('.audtbl tbody tr').length")
                    chk(n2>130,'PC: 더 보기 → 다음 기록 이어 붙임',n2)
                    await A.click('[data-aud=k][data-v=acct]');await A.wait_for_function("(()=>{const b=document.querySelector('[data-aud=k][data-v=acct]');return !!b&&b.getAttribute('aria-pressed')==='true'&&!!document.querySelector('.audtbl tbody tr')})()",timeout=15000)
                    a=await A.evaluate("[...new Set([...document.querySelectorAll('.audact')].map(x=>x.textContent))]")
                    chk(a and all(x in ('로그인','첫 관리자 등록','ID 발급','비밀번호 변경','로그인 실패') for x in a),'PC: 로그인 · 계정 칩 → 계정 기록만',a)
                    await A.click('[data-aud=k][data-v=all]');await A.wait_for_selector('.audtbl tbody tr',timeout=15000);await A.fill('#audQ','ex7.com');await A.press('#audQ','Enter');await A.wait_for_timeout(2500)
                    q=await A.evaluate("[...document.querySelectorAll('.audtg')].map(x=>x.textContent)")
                    chk(len(q)>=1 and all('ex7.com' in x for x in q),'PC: 검색(대상) · Enter로 조회',q[:5])
                    td=time.strftime('%Y-%m-%d',time.gmtime(time.time()+9*3600));await A.fill('#audFrom','2000-01-01');await A.fill('#audTo','2000-01-02');await A.click('[data-aud=go]');await A.wait_for_timeout(1200);em=await A.inner_text('#acMain')
                    chk('조건에 맞는 기록이 없습니다' in em,'PC: 기간에 기록이 없으면 안내',em[-60:])
                    await A.click('[data-aud=reset]');await A.wait_for_selector('.audtbl tbody tr',timeout=15000)
                    # W539-04: 입력만 하고 조회하지 않은 검색어는 CSV · 더 보기에 쓰지 않음
                    await A.fill('#audQ','ex7.com')
                    async with A.expect_download() as di:await A.click('[data-aud=csv]')
                    d0=await di.value;t0=open(await d0.path(),encoding='utf-8-sig').read();await A.click('[data-aud=more]');await A.wait_for_timeout(1500)
                    tg=await A.evaluate("[...document.querySelectorAll('.audtg')].map(x=>x.textContent)")
                    chk(t0.count('\n')>130 and len(tg)>100 and sum('ex7.com' in x for x in tg)<=1 and len(set(tg))>50,'W539-04 PC: 조회하지 않은 검색어는 CSV · 더 보기에 안 씀',[t0.count('\n'),len(tg)])
                    import re as _re
                    ln=t0.split('\n')[1]
                    chk(t0.startswith('기록 번호,일시(한국)') and _re.match(r'^\d+,\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},',ln),'W539-05 PC: CSV에 기록 번호 · 연도 · 초까지',ln[:60])
                    async def fk(rt):await rt.fulfill(status=200,content_type='application/json',body=json.dumps({'ok':True,'rows':[{'id':9,'t':1797408000000,'act':'apv_new','tgt':'가상 <본사> 신청','nm':'가','lid':'x','ip':'abcd1234','ua':''}],'more':False,'pay':1}))
                    await A.route(re.compile(r'.*/api/g/admin/audit\?.*dl=1.*'),fk)
                    async with A.expect_download() as di:await A.click('[data-aud=csv]')
                    d1=await di.value;t1=open(await d1.path(),encoding='utf-8-sig').read();await A.unroute(re.compile(r'.*/api/g/admin/audit\?.*dl=1.*'))
                    chk('가상 <본사> 신청' in t1,'W539-05 PC: 감사 CSV는 원문 그대로(태그 모양 글자 유지)',t1)
                    await A.fill('#audQ','');await A.click('[data-aud=go]');await A.wait_for_selector('.audtbl tbody tr',timeout=15000)
                    async with A.expect_download() as di:await A.click('[data-aud=csv]')
                    d=await di.value;pth=await d.path();txt=open(pth,encoding='utf-8-sig').read()
                    chk(d.suggested_filename.startswith('Liberaura_감사기록_all_') and txt.startswith('기록 번호,일시(한국),ID,이름,동작,동작 코드,대상,접속(가림)') and txt.count('\n')>130,'PC: CSV 다운로드(머리글 · 건수)',[d.suggested_filename,txt[:80],txt.count('\n')])
                    st2,j2,_=call('GET','admin/audit?k=dl&n=5',None,ck);chk(st2==200 and any(x['act']=='audit_export' for x in j2['rows']),'PC: CSV 다운로드는 감사 기록에 남음',j2['rows'][:2])
                    await A.screenshot(path=os.path.join(HERE,'shot194_pc.png'))
                else:
                    sw=await A.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,wrap:[...document.querySelectorAll('.audw button,#acBar button')].filter(x=>x.offsetParent&&x.getBoundingClientRect().height>40).map(x=>x.innerText),lab:getComputedStyle(document.querySelector('.audtbl td[data-l]'),'::before').content})")
                    chk(sw['sw']<=sw['iw'] and not sw['wrap'] and '일시' in sw['lab'],'폰: 가로 넘침 없음 · 단추 줄바꿈 없음 · 카드 라벨',sw)
                    await A.screenshot(path=os.path.join(HERE,'shot194_ph.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot194: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
