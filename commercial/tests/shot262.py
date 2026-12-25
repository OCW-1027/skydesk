# 3.177.0 홈 첫 화면 — 점선 장식 없음, 공항 사진, 글자 · 단추 겹침과 넘침 없음
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8967;URL=f'http://localhost:{PORT}/'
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
            async def m(p):
                return await p.evaluate("""()=>{const v=e=>e&&e.offsetParent!==null,B=document.querySelector('.appbar .brand b'),R=document.querySelector('.abrow'),r=e=>e.getBoundingClientRect(),cs=getComputedStyle(B);const kids=[...R.children].filter(v),bb=r(B.parentElement);
                  const over=kids.filter(k=>k!==B.parentElement&&r(k).left<bb.right-1&&r(k).right>bb.left+1&&r(k).top<bb.bottom-1&&r(k).bottom>bb.top+1).map(k=>k.className);
                  return {t:B.innerText.replace(/\s+/g,' '),lines:Math.round(r(B).height/parseFloat(cs.lineHeight)||1),cut:B.scrollWidth-B.clientWidth,pcut:r(B).right-bb.right,h:Math.round(r(R).height),over,doc:document.documentElement.scrollWidth-innerWidth,ver:document.title}}""")
            for lang in ('ko','en'):
                for w,hh in ((1920,1000),(1440,900),(1100,800),(820,1100),(390,844),(360,780)):
                    p=await open_as(cka,w,hh,'todo');await p.wait_for_function("window.__gadm===true",timeout=60000)
                    if lang=='en':
                        await p.evaluate("localStorage.setItem('sdLang','en')");await p.reload();await p.wait_for_function("window.__g&&window.__g.GS.on&&window.__gadm===true",timeout=180000);await p.evaluate("go('todo')")
                    await p.wait_for_function("()=>{const s=document.getElementById('hxSky');return s&&!s.hidden&&s.naturalWidth>0}",timeout=30000);await p.wait_for_timeout(700)
                    x=await p.evaluate("""()=>{const C=document.querySelector('.hxcov'),r=e=>e.getBoundingClientRect(),c=r(C),h=[...C.querySelectorAll('#hxHi,#hxNt,#tdDate')].filter(e=>e.offsetParent),k=[...C.querySelectorAll('.hxctl button,.hxctl select,.hxctl label')].filter(e=>e.offsetParent);
                      const hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
                      const hh=r(h[0]),lo=r(h[h.length-1]);return {gap:Math.round((Math.min(...h.map(e=>r(e).top))-c.top)-(c.bottom-Math.max(...h.map(e=>r(e).bottom)))),ht:Math.round(c.height),svg:C.querySelectorAll('svg').length,out:k.concat(h).filter(e=>r(e).right>c.right+1||r(e).left<c.left-1||r(e).bottom>c.bottom+1).length,hit:h.filter(a=>k.some(b=>hit(r(a),r(b)))).length,wrap:k.filter(e=>e.tagName==='BUTTON'&&r(e).height>44).length,doc:document.documentElement.scrollWidth-innerWidth,top:k.filter(e=>e.tagName==='BUTTON').every(e=>{const q=r(e),t=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return t===e||e.contains(t)})}}""")
                    chk((w<=1000 or(abs(x['gap'])<=8 and x['ht']<=150)) and x['svg']==0 and not x['out'] and not x['hit'] and not x['wrap'] and x['doc']<=0 and x['top'],f'{lang} {w} 첫 화면',x)
                    if w in(1440,1100,820,390):await p.screenshot(path=f'/tmp/sc/h_{lang}_{w}.png',clip={'x':0,'y':0,'width':w,'height':min(hh,520)})
                    if w==1440 and lang=='ko':
                        await p.click('#hmDeco');await p.click('[data-hmd="hero"][data-v="net"]');await p.wait_for_timeout(500)
                        chk(await p.evaluate("getComputedStyle(document.getElementById('hxSky')).display")=='none','다른 상단 디자인에서는 사진 숨김')
                        await p.click('[data-hmd="reset"]');await p.wait_for_timeout(2500)
                        chk(await p.evaluate("getComputedStyle(document.getElementById('hxSky')).display")!='none','처음 모양으로 → 사진')
                    await p.context.close()
            await b.close()
    finally:
        srv.kill()
    print('FAIL' if bad else 'ok   끝',bad)
    return bad
import sys;sys.exit(1 if asyncio.run(main()) else 0)
