# 3.60.0 · 3.61.0 인사 관리 「인원 현황」 · 체크리스트 · 계약 만료 예정 · 명단 받기(CSV) · 인사 카드 계약 만료일 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8879;U=f'http://localhost:{PORT}/'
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('nm')][0]
        d=time.strftime('%Y-%m-%d',time.gmtime(time.time()+9*3600+20*86400));s1,_,_=call('POST','hr/emp',{'uid':P['id'],'etype':'con','end_d':d},ck);chk(s1==200,'계약 만료일 저장',s1)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('hrm')");await A.wait_for_selector('[data-hm=stat]',timeout=30000);await A.click('[data-hm=stat]');await A.wait_for_selector('.hstiles',timeout=10000)
                r=await A.evaluate("(()=>{const S=[...document.querySelectorAll('#hmCard .mysec')],a=S[0],ex=S.find(x=>x.querySelector('h4')&&x.querySelector('h4').textContent.startsWith('계약 만료 예정'));return {t:[...a.querySelectorAll('.hstile small')].map(x=>x.textContent),rows:a.querySelectorAll('.hstbl tbody tr').length,exp:ex&&ex.querySelector('.hsexp')?ex.querySelector('.hsexp').innerText:'',dash:!!document.getElementById('hmDash'),dt:document.querySelectorAll('#hmDash .hstile').length}})()")
                chk(r['dash'] and r['dt']==5,f'{dv}: 인사 지표(이직률 · 근속 · 연차 소진율 · 촉진 대상) 표시',r)
                chk(len(r['t'])==6 and r['rows']>3 and P['nm'] in r['exp'] and d in r['exp'],f'{dv}: 인원 현황 · 부서 표 · 계약 만료 예정에 {P["nm"]}',r)
                cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 가로 스크롤 없음(표는 칸 안에서만)')
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot175_st.png'))
                    async with A.expect_download() as dl:await A.click('[data-hm=csv]')
                    t=open(await (await dl.value).path(),encoding='utf-8-sig').read();chk(t.startswith('사번,이름') and P['nm'] in t and d in t,'PC: 명단 받기 CSV(계약 만료일 칸 포함)',t[:120])
                await A.locator('#hmCard .mysec',has_text='계약 만료 예정').locator('.hsexp .hmrow').first.click();await A.wait_for_selector('#hmEd',timeout=10000);v=await A.evaluate("document.getElementById('hmEd').value");chk(v==d,f'{dv}: 만료 예정을 누르면 인사 카드 · 계약 만료일',v)
                await A.wait_for_selector('.hmcki',timeout=10000);n0=await A.evaluate("document.querySelectorAll('.hmcki.on').length");await A.click('.hmcki:not(.on) >> nth=0');await A.wait_for_timeout(1200)
                n1=await A.evaluate("document.querySelectorAll('.hmcki.on').length");chk(n1==n0+1,f'{dv}: 인사 카드 체크리스트 항목 완료 표시',[n0,n1])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot175:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
