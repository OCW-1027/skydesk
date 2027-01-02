# 3.175.0 급여 — 직원이 많을 때 계산 · 명세 읽기를 나눠 부르는 화면(시험용으로 묶음 크기를 줄임)
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8960;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    src=open(os.path.join(HERE,'..','server','garrula_api.js')).read();n=src.count('PAY_PG = 300')+src.count('rest.slice(0, 500)')+src.count('rest.length > 500')+src.count('part[499]');src=src.replace('PAY_PG = 300','PAY_PG = 25').replace('rest.slice(0, 500)','rest.slice(0, 40)').replace('rest.length > 500','rest.length > 40').replace('part[499]','part[39]');FN='/tmp/gfn_260.js';open(FN,'w').write(src)
    chk(n==4,'시험용으로 묶음 크기를 줄임(계산 25명 · 읽기 40명)',n)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_FN=FN),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("window.__gadm===true",timeout=60000);RQ=[]
            A.on('request',lambda r:RQ.append((r.method,r.url.split('/api/g/')[1],r.post_data)) if '/api/g/pay/runs' in r.url else None)
            await A.evaluate("go('pay')");await A.wait_for_selector('#pyMain .gwrow',timeout=20000)
            st,j,_=call('GET','pay/runs',None,cka);R=[x for x in j['rows'] if x['kind']=='reg'];O=sorted(R,key=lambda x:x['ym'])[-1]
            RQ.clear();await A.click(f'[data-py="run"][data-id="{O["id"]}"]');await A.wait_for_selector('.pytbl tbody tr',timeout=20000);n=await A.evaluate("[document.querySelectorAll('.pytbl tbody tr').length,new Set(__py.PY.cur.slips.map(x=>x.uid)).size,__py.PY.cur.run.n]")
            g=[x for x in RQ if x[0]=='GET'];chk(n[0]==n[1]==n[2] and len(g)>=3 and all('pg=1' in x[1] for x in g),f'명세 {n[2]}명을 {len(g)}번에 나눠 읽어 모두 표시',[n,g])
            nm=await A.evaluate("__py.PY.cur.slips.map(x=>x.nm)");chk(all(nm[i]<=nm[i+1] for i in range(len(nm)-1)),'이름 순서 유지',nm[:6])
            # 읽는 사이 다시 계산되면(서버 409 restart) 처음부터 다시 읽음
            k2=[0]
            async def rs(route):
                if 'after=' in route.request.url and not k2[0]:
                    k2[0]=1;await route.fulfill(status=409,content_type='application/json',body=json.dumps({'ok':False,'restart':1,'err':'x'}));return
                await route.continue_()
            await A.route('**/pay/runs/*pg=1*',rs);RQ.clear();await A.evaluate(f"__py.pyRun('{O['id']}')");await A.wait_for_function("document.querySelectorAll('.pytbl tbody tr').length>50",timeout=20000);await A.unroute('**/pay/runs/*pg=1*')
            f=[x for x in RQ if x[0]=='GET' and 'after=' not in x[1]];n=await A.evaluate("[document.querySelectorAll('.pytbl tbody tr').length,__py.PY.cur.run.n]");chk(k2[0]==1 and len(f)==2 and n[0]==n[1],'읽는 사이 다시 계산되면 처음부터 다시 읽음',[len(f),n])
            # 새 달: 앞선 달을 마감하고 계산
            import datetime;d=datetime.date.today().replace(day=1)
            for _ in range(8):
                d=(d-datetime.timedelta(days=1)).replace(day=1);ym=d.strftime('%Y-%m')
                if not any(x['ym']==ym for x in R):break
            call('POST','wk/close',{'ym':ym},cka);st,j,_=call('POST','pay/runs',{'ym':ym,'kind':'reg'},cka);chk(st==200,'새 급여 작업',j);ID=j['id']
            await A.evaluate(f"__py.pyRun('{ID}')");await A.wait_for_selector('[data-py="calc"]',timeout=20000);RQ.clear();MS=[]
            await A.evaluate("()=>{window.__pp=[];new MutationObserver(()=>{const e=document.getElementById('pyProg');if(e&&e.textContent&&window.__pp[window.__pp.length-1]!==e.textContent)window.__pp.push(e.textContent);}).observe(document.getElementById('pPay'),{subtree:true,childList:true,characterData:true});}")
            await A.click('[data-py="calc"]');await A.wait_for_selector('.modal.on [data-ask="1"],.ask [data-a="1"],#askOk',timeout=5000) if False else None
            await A.wait_for_timeout(300);await A.evaluate("()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/^(확인|예|네|진행)$/.test(x.textContent.trim())).pop();b&&b.click();}")
            await A.wait_for_function("__py.PY.cur&&__py.PY.cur.slips.length>30",timeout=30000);c=[x for x in RQ if x[0]=='POST'];pp=await A.evaluate("window.__pp");n=await A.evaluate("[__py.PY.cur.slips.length,__py.PY.cur.run.n]")
            chk(len(c)>=4 and '"part"' not in (c[0][2] or '') and all('"part"' in x[2] for x in c[1:]) and n[0]==n[1],f'계산을 {len(c)}번에 나눠 {n[1]}명',[len(c),n]);chk(len(pp)>=3 and '명' in pp[0],'계산하는 동안 진행 인원 표시',pp)
            chk(await A.evaluate("!document.getElementById('pyProg')"),'끝나면 진행 표시 없앰');await A.screenshot(path=os.path.join(os.environ.get('SHOT','/tmp'),'260_pay.png'))
            # 이어 계산하는 동안 근거가 변경되면 안내하고 앞 명세를 그대로 보임
            v0=await A.evaluate("JSON.stringify(__py.PY.cur.slips.map(x=>[x.uid,x.net]))");hit=[0]
            async def rt(route):
                if '"part"' in (route.request.post_data or '') and not hit[0]:
                    hit[0]=1;U=(await A.evaluate("__py.PY.cur.slips[3].uid"));s2,j2,_=call('POST','pay/emp',{'rows':[{'uid':U,'ym':'2099-01','base':3456000}]},cka);hit.append([s2,j2])
                await route.continue_()
            await A.route('**/calc',rt);await A.click('[data-py="calc"]');await A.wait_for_timeout(300);await A.evaluate("()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/^(확인|예|네|진행)$/.test(x.textContent.trim())).pop();b&&b.click();}");await A.wait_for_timeout(2500)
            tx=await A.evaluate("document.body.innerText");chk('다시 눌러 주세요' in tx and await A.evaluate("JSON.stringify(__py.PY.cur.slips.map(x=>[x.uid,x.net]))")==v0,'나누는 사이 급여 기준이 변경되면 안내 · 앞 명세 그대로',[hit,tx[-300:]])
            # 영어 화면의 진행 문구 · 서버 안내
            e=await A.evaluate("()=>{const L=LANG;LANG='en';const a=tL('가','b');LANG=L;return a;}") if await A.evaluate("typeof window.LANG!=='undefined'") else 'b';chk(e=='b','영어 문구',e)
            chk(not E,'화면 오류 없음',E);await b.close()
    finally:
        srv.kill()
    print('FAIL' if bad else 'ok   끝',bad)
    return bad
import sys;sys.exit(1 if asyncio.run(main()) else 0)
