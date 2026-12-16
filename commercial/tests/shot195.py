# 3.82.0 B9: Garrula 알림 카드 「계약 열기」 · 「예약 열기」 → 그 건이 열림 (PC · 휴대폰)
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
            st,j,_=call('POST','admin/users',{'lid':'b9','nm':'기안자비','dept':'영업기획팀'},ck);tmp=j['tmp'];st,j,c=call('POST','login',{'lid':'b9','pw':tmp});cb=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'B9-pass-2026-x'},cb)
            me=call('GET','me',None,ck)[1]['me']['id']
            body={'ttl':'B9 시험 계약','kind':'용역','party':'(주)시험','amt':'1,000','ccy':'KRW','sd':'2027-01-01','ed':'2027-12-31','body':{'b':[{'t':'p','x':['본문']}]},'steps':[{'kind':'sign','uid':me}]}
            st,j,_=call('POST','ctr/docs',body,cb);CID=j['id'];st2,j2,_=call('POST',f'ctr/docs/{CID}/send',{'rev':1},cb)
            st,j,_=call('POST','res/items',{'nm':'B9 차량','kind':'car','appr':1,'mgr':[me]},ck);IT=j['id'];H=3600e3;T0=int((time.time()*1000+2*H)//H*H+H)
            st3,j3,_=call('POST','res/books',{'item':IT,'s':T0,'e':T0+H,'ttl':'B9 방문'},cb)
            chk(st2==200 and st3==200,'준비: 계약 보내기 · 승인 필요 예약',[st2,j2,st3,j3])
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000)
                async def toCard(kind):
                    await A.evaluate("go('msg')");await A.wait_for_timeout(800);await A.locator('#pgMsg .mgci[data-c^="a:"]').first.dispatch_event('click');await A.wait_for_selector(f'[data-act="op"][data-pg="{kind}"]',timeout=15000)
                await toCard('ct');n=await A.evaluate("document.querySelectorAll('[data-act=\"op\"]').length");lab=await A.inner_text('[data-act="op"][data-pg="ct"] >> nth=0')
                await A.click('[data-act="op"][data-pg="ct"] >> nth=0');await A.wait_for_function("!document.getElementById('pCt').hidden&&/B9 시험 계약/.test(document.getElementById('ctMain').innerText)",timeout=15000)
                chk(n>=2 and lab=='계약 열기',f'{dv}: 서명 요청 카드 「계약 열기」 → 계약 화면에서 그 계약이 열림',[n,lab])
                await toCard('rs');await A.locator('[data-act="op"][data-pg="rs"]').first.dispatch_event('click');await A.wait_for_function("!document.getElementById('pRs').hidden&&!document.getElementById('mgDlg').hidden&&/B9 방문/.test(document.getElementById('mgDc').innerText)",timeout=15000)
                chk(True,f'{dv}: 승인 요청 카드 「예약 열기」 → 자원 예약 화면에서 그 예약이 열림')
                await A.screenshot(path=os.path.join(HERE,f'shot195_{"pc" if dv=="PC" else "ph"}.png'))
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot195: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
