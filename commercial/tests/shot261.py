# 3.176.0 이름 변경(Liberaura) — 위쪽 이름 칸 · 로그인 화면 넘침, 옛 이름이 남은 화면이 없는지
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8961;URL=f'http://localhost:{PORT}/'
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
                for w,hh in ((1920,1000),(1440,900),(1280,800),(1100,800),(1024,768),(820,1100),(390,844),(360,780)):
                    p=await open_as(cka,w,hh,'todo');await p.wait_for_function("window.__gadm===true",timeout=60000)
                    if lang=='en':
                        await p.evaluate("localStorage.setItem('sdLang','en')");await p.reload();await p.wait_for_function("window.__g&&window.__g.GS.on&&window.__gadm===true",timeout=180000);await p.wait_for_timeout(1500)
                        chk(await p.evaluate("/Groupware|Home/.test(document.getElementById('grps').innerText)"),f'en {w} 영어 화면')
                    x=await m(p);chk('Liberaura' in x['t'] and x['over']==[] and x['doc']<=0 and x['pcut']<=1,f'{lang} {w} 위쪽 이름',x)
                    if w in(1440,1280,1100,390):await p.screenshot(path=f'/tmp/sc/n_{lang}_{w}.png',clip={'x':0,'y':0,'width':w,'height':min(hh,420)})
                    if w in(1440,390):
                        left=await p.evaluate("""async()=>{const O=[];for(const g of ['todo','msg','pay','hrm','bd','sis','live','cfg','adm','acl','mt','ct','help']){try{go(g);}catch(e){}await new Promise(r=>setTimeout(r,500));if(/SkyDesk/.test(document.body.innerText+[...document.querySelectorAll('[title],[placeholder],[aria-label]')].map(e=>[e.title,e.placeholder,e.getAttribute('aria-label')]).join()))O.push(g);}return O;}""");chk(not left,f'{lang} {w} 화면에 옛 이름 없음',left)
                    await p.close()
            for w,hh in ((1440,900),(390,844),(360,780)):
                c2=await b.new_context(viewport={'width':w,'height':hh});p=await c2.new_page();await p.goto(f'http://127.0.0.1:{PORT}/');await p.wait_for_selector('#lg_login:not([hidden])',timeout=30000);await p.wait_for_timeout(500)
                x=await p.evaluate("()=>({t:document.title,a:[...document.querySelectorAll('.lgbn,.lgt')].map(e=>[e.innerText,e.scrollWidth-e.clientWidth,e.getBoundingClientRect().height]),d:document.documentElement.scrollWidth-innerWidth,o:/SkyDesk/.test(document.body.innerText)})");chk(x['t'].startswith('Liberaura') and x['d']<=0 and not x['o'],f'로그인 화면 {w}',x);await p.screenshot(path=f'/tmp/sc/n_login_{w}.png');await c2.close()
            chk(not E,'화면 오류 없음',E);await b.close()
    finally:
        srv.kill()
    print('FAIL' if bad else 'ok   끝',bad)
    return bad
import sys;sys.exit(1 if asyncio.run(main()) else 0)
