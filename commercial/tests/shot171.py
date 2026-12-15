# 3.56.0 기안 화면 수신 · 참조(부서 · 개인) · 큰 첨부 나눠 올리기/받기 · 양식 관리 「문서 설정」 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8875;U=f'http://localhost:{PORT}/'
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
    big='/tmp/shot171_big.pdf';open(big,'wb').write(bytes((i*13)&255 for i in range(2600000)))
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        s1,_,_=call('POST','gw/admin',{'file':{'mb':5,'n':12}},ck);chk(s1==200,'문서 설정: 첨부 5MB · 12개 저장',s1)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('rq')");await A.wait_for_selector('[data-rq=pick]',timeout=30000)
                await A.click("[data-rq=pick][data-id=f_gian]");await A.wait_for_selector('#rqMain .rqppl',timeout=10000)
                r=await A.evaluate("({lb:[...document.querySelectorAll('#rqMain .rqlb')].map(x=>x.firstChild.textContent.trim()),att:(document.querySelector('#rqMain .rqlb small')||{}).textContent})")
                chk(all(x in r['lb'] for x in ['수신 부서','수신인','참조 부서','참조인']),f'{dv}: 기안 화면에 수신 부서 · 수신인 · 참조 부서 · 참조인',r['lb'])
                await A.click("[data-rq=pickU][data-v=ccU]");await A.wait_for_selector('.ctpick .mgpp',timeout=5000);await A.fill('.ctpick .mgpq','재무');await A.wait_for_timeout(200)
                await A.click('.ctpick .mgpp:visible >> nth=0');await A.click('[data-rqp=go]');await A.wait_for_timeout(300)
                n=await A.evaluate("document.querySelectorAll('#rqMain .rqppl .appl').length");chk(n==1,f'{dv}: 참조인 고르기 → 1명 표시',n)
                t=await A.evaluate("[...document.querySelectorAll('#rqMain .rqlb')].map(x=>x.textContent).find(x=>x.startsWith('첨부'))||''");chk('12개' in t and '5.0MB' in t,f'{dv}: 첨부 안내에 회사 한도(12개 · 5MB)',t)
                if dv=='PC':
                    await A.set_input_files('#rqMain input[type=file]',big);await A.wait_for_selector('#rqMain [data-filex]',timeout=60000)
                    fid=await A.evaluate("document.querySelector('#rqMain [data-filex]').dataset.filex")
                    await A.evaluate("id=>{const a=document.createElement('a');a.href='/api/g/gw/files/'+id;a.id='dlx';a.textContent='x';document.body.appendChild(a);}",fid)
                    async with A.expect_download(timeout=60000) as dl:await A.click('#dlx')
                    d=await dl.value;pth=await d.path();chk(open(pth,'rb').read()==open(big,'rb').read(),'PC: 2.6MB 파일 나눠 올리기 → 나눠 받기 내용 그대로',os.path.getsize(pth))
                    await A.screenshot(path=os.path.join(HERE,'shot171_rq.png'),full_page=False)
                cl=await A.evaluate("(()=>{const W=document.documentElement.clientWidth;return document.documentElement.scrollWidth<=W})()");chk(cl,f'{dv}: 가로 스크롤 없음')
                await A.evaluate("go('fm')");await A.wait_for_timeout(1500);await A.click("#pFm [data-fm=set]");await A.wait_for_selector('#fmSMb',timeout=10000)
                v=await A.evaluate("[document.getElementById('fmSMb').value,document.getElementById('fmSN').value]");chk(v==['5.0','12'],f'{dv}: 양식 관리 「문서 설정」에 저장한 한도',v)
                if dv=='폰':await A.screenshot(path=os.path.join(HERE,'shot171_set_m.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot171:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
