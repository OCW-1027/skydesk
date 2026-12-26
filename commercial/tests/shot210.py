# 3.101.0 업계 동향 보관함(연도 · 월 · 일자) — 홍보 · 마케팅 — 자료가 없을 때 「가상 자료 넣기」 · 「마케팅 브리핑」 이름 (원본 shot205 머리글 재사용) — · 캠페인(목록 · 성과 · 새 캠페인) · 콘텐츠 일정(결재 요청 → 승인) · 휴대폰 넘침 · 권한 없는 직원 메뉴 숨김
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8897;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
import datetime as _dt
_T=_dt.datetime.utcnow()
NEWS=json.dumps({'ver':1,'u':_T.strftime('%Y-%m-%dT%H:%MZ'),'n':5,'items':[{'id':'n%d'%i,'t':(_T-_dt.timedelta(hours=5*i)).strftime('%Y-%m-%dT%H:%MZ'),'ttl':t,'link':'https://example.com/n%d'%i,'src':'시험일보','lang':l,'kind':k,'al':al,'q':'x'} for i,(t,l,k,al) in enumerate([('(시험) 가상항공 겨울 특가 시작','ko','promo',['제주항공']),('(시험) 가상항공 신규 취항','ko','route',['티웨이항공']),('(시험) 業界ニュース','ja','ind',[]),('(시험) 또 다른 특가','ko','promo',['제주항공','진에어']),('(시험) Airline news','en','ind',[])])]},ensure_ascii=False)
OVF="(()=>{const W=innerWidth;return {sw:document.documentElement.scrollWidth,mx:Math.max(0,...[...document.querySelectorAll('#prmBody *,#mgDlg:not([hidden]) *')].filter(e=>e.offsetParent!==null).map(e=>Math.round(e.getBoundingClientRect().right))),wrap:[...document.querySelectorAll('#prmBody button:not(.prmitem),#mgDlg:not([hidden]) button:not(.prmitem)')].filter(b=>b.offsetParent!==null&&b.getBoundingClientRect().height>44).map(b=>b.textContent.trim()).slice(0,5)}})()"
ARC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"fx_news")
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    def fx(r):
        u=r.request.url.split('/news-data/news/')[1].split('?')[0];f=os.path.join(ARC,u)
        return r.fulfill(status=200,content_type='application/json',body=open(f,encoding='utf-8').read()) if os.path.exists(f) else r.fulfill(status=404,body='')
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());KK=[];await A.route('https://skydesk.kumamongmong.workers.dev/kick-news',lambda r:(KK.append(r.request.method),r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true,"started":1}'))[1]);await A.route(re.compile(r'https://raw\.githubusercontent\.com/OCW-1027/skydesk/news-data/.*'),fx);await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('prm')");await A.wait_for_selector('.prmsum',timeout=30000);await A.click('[data-pm=tab][data-v=news]');await A.wait_for_selector('[data-pm=nyr]',timeout=20000)
                r0=await A.evaluate("({m:document.querySelectorAll('[data-pm=nym][data-v^=\"20\"]').length,d:document.querySelectorAll('.prmnday [data-pm=nday]').length,note:/보관은 \\d{4}년 \\d+월부터/.test(document.querySelector('.prmnnav').textContent)})")
                chk(r0['m']>=1 and r0['d']>=2 and r0['note'],f'{dv} 3.126.11: 처음 화면(최근 60일)에서도 월 · 일자 줄이 보이고 보관 시작 달 안내',r0)
                await A.click('[data-pm=nyr]');await A.wait_for_selector('[data-pm=nday]',timeout=20000)
                if dv=='PC':
                    await A.click('[data-pm=nkick]');await A.wait_for_function("document.querySelector('[data-pm=nkick]').disabled&&document.querySelector('[data-pm=nkick]').textContent.includes('수집 중')",timeout=10000);t=await A.inner_text('[data-pm=nkick]')
                    chk(KK==['POST'] and '수집 중' in t,'「지금 수집」(메이커 · 마케팅 책임자): 수집 요청 → 단추 잠금',[KK,t])
                t=await A.inner_text('#prmBody');n=await A.evaluate("document.querySelectorAll('[data-pm=nday]').length")
                chk('2026년 12월' in t and n>=2 and '영구 보관' in t,f'{dv}: 연도 → 월(자동) → 일자 칩',[n,t[:200]])
                await A.click('[data-pm=nday]:nth-of-type(2)');await A.wait_for_function("document.querySelector('[data-pm=nday]:nth-of-type(2)').getAttribute('aria-pressed')==='true'",timeout=10000);d=await A.evaluate("document.querySelectorAll('.prmday').length");chk(d==1,f'{dv}: 일자를 선택하면 그날 기사만',d)
                await A.click('[data-pm=nym][data-v=""]');t=await A.inner_text('#prmBody');chk('최근 60일' in t,f'{dv}: 최근 60일로 돌아가기')
                if dv=='폰':
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 가로 넘침 없음',m)
                else:
                    await A.click('[data-pm=nyr]');await A.wait_for_selector('[data-pm=nday]');await A.screenshot(path='/tmp/news_arc.png')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot210: {'FAIL '+str(len(bad)) if bad else '모두 통과'} {bad}")
    if bad:raise SystemExit(1)
asyncio.run(main())
