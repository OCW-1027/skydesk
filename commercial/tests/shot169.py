# 3.51.1 사람 고르기 다시 디자인(권한 개인 추가 · 계약 서명자 · 설문 대상 · 메시지 채널) — 줄바꿈 · 겹침 · 모양 점검, PC · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8848;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
CHK="""(sel)=>{const w=document.querySelector(sel);if(!w)return {none:1};const R=[...w.querySelectorAll('.mgpp')].filter(x=>x.offsetParent).slice(0,8).map(x=>{const i=x.querySelector('input').getBoundingClientRect(),a=x.querySelector('.mgav').getBoundingClientRect(),t=x.querySelector('.mgpt').getBoundingClientRect(),b=x.querySelector('.mgpt b'),r=x.getBoundingClientRect();
  return {iw:Math.round(i.width),iRight:Math.round(r.right-i.right),avLeft:Math.round(a.left-r.left),tAfterAv:t.left>a.right-1,nmH:Math.round(b.getBoundingClientRect().height),h:Math.round(r.height)};});
  return {rows:R,ovf:document.documentElement.scrollWidth>innerWidth+1};}"""
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(U+'api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(w,h,pg):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                P=await cx.new_page();P.on('pageerror',lambda e:E.append(str(e)));await P.route(re.compile(r'https://.*'),lambda r:r.abort());await P.goto(U)
                await P.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await P.evaluate(f"go('{pg}')");await P.wait_for_timeout(2500);return P
            def good(r,dv,nm):
                rows=r.get('rows') or []
                ok=rows and all(x['iw']<=24 and x['iRight']<=16 and x['avLeft']<=16 and x['tAfterAv'] and x['nmH']<=22 for x in rows) and not r.get('ovf')
                chk(bool(ok),f'{dv} {nm}: 아바타 왼쪽 · 이름 한 줄 · 고름 표시 오른쪽(늘어나지 않음)',r)
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                A=await page(w,h,'acl')
                await A.evaluate("(document.querySelector('[data-ac=sys][data-v=pay]')||{click(){}}).click()");await A.wait_for_timeout(800)
                await A.evaluate("document.querySelector('[data-ac=add][data-v=u]').click()");await A.wait_for_timeout(800)
                good(await A.evaluate(CHK,'.acdlg .mgpw'),dv,'권한 개인 추가')
                await A.evaluate("document.querySelectorAll('.acdlg .mgpp input')[1].click();document.querySelectorAll('.acdlg .mgpp input')[2].click()");await A.wait_for_timeout(200)
                r=await A.evaluate("({n:document.querySelector('.acdlg .mgpn b').textContent,c:document.querySelectorAll('.acdlg .mgpc').length,on:document.querySelectorAll('.acdlg .mgpp.on').length})")
                chk(r=={'n':'2','c':2,'on':2},dv+' 선택한 사람 칩 2개 · 선택한 줄 강조',r)
                await A.evaluate("document.querySelector('.acdlg .mgpc').click()");await A.wait_for_timeout(150)
                r=await A.evaluate("document.querySelector('.acdlg .mgpn b').textContent");chk(r=='1',dv+' 칩 × 로 빼기',r)
                await A.evaluate("document.querySelector('.acdlg .mgpall').click()");await A.wait_for_timeout(150)
                r=await A.evaluate("(()=>{const d=document.querySelector('.acdlg .mgpd');let n=d.nextElementSibling,a=[];while(n&&n.classList.contains('mgpp')){a.push(n.classList.contains('on'));n=n.nextElementSibling;}return {a,t:d.querySelector('.mgpall').textContent}})()")
                chk(all(r['a']) and r['t']=='모두 해제',dv+' 부서 「모두 선택」',r)
                await A.fill('.acdlg .mgpq','zzzz없음');await A.wait_for_timeout(150)
                r=await A.evaluate("!document.querySelector('.acdlg .mgpnone').hidden");chk(r,dv+' 검색 결과 없음 안내')
                await A.fill('.acdlg .mgpq','');await A.wait_for_timeout(150)
                await A.screenshot(path=f'/tmp/s169_acl_{dv}.png');await A.context.close()
                A=await page(w,h,'ct');await A.wait_for_timeout(800)
                await A.evaluate("document.querySelector('#pCt [data-ct=new]').click()");await A.wait_for_timeout(1200)
                await A.evaluate("(document.querySelector('#pCt [data-ct=pick][data-v=step]')||document.querySelector('#pCt [data-ct=pick]')).click()");await A.wait_for_timeout(800)
                good(await A.evaluate(CHK,'.ctpick .mgpw'),dv,'계약 서명자 고르기');await A.screenshot(path=f'/tmp/s169_ct_{dv}.png');await A.context.close()
                A=await page(w,h,'sv');await A.wait_for_timeout(800)
                await A.evaluate("document.querySelector('#pSy [data-sy=new]').click()");await A.wait_for_timeout(1200)
                await A.evaluate("document.querySelector('#pSy [data-v=sel]')?.click()");await A.wait_for_timeout(500);await A.evaluate("(document.querySelector('#pSy [data-sy=upick]')||{click(){}}).click()");await A.wait_for_timeout(800)
                good(await A.evaluate(CHK,'.ctpick .mgpw'),dv,'설문 대상자 추가');await A.screenshot(path=f'/tmp/s169_sv_{dv}.png');await A.context.close()
            await b.close()
        chk(not E,'페이지 오류 없음',E[:3])
    finally:srv.terminate()
    print('\n결과:',('통과' if not bad else f'실패 {len(bad)}건'));exit(1 if bad else 0)
asyncio.run(main())
