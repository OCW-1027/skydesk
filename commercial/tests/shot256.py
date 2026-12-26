# 3.160.0 Garrula: 항공 아이콘(채널에 맞는 기본 · 직접 고르기) · 글꼴 31종 분류 · 글자 크기가 왼쪽 목록까지 · 영어 · 휴대폰
import json,os,re,subprocess,sys,time
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8877;URL=f'http://localhost:{PORT}/';F=[];E=[];KO=re.compile('[가-힣]');OUT=os.environ.get('SHOT','/tmp');FS='/tmp/fs/node_modules/@fontsource/'
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+str(x)[:700].replace('\n',' / ')),flush=True)
    if not c:F.append(m)
srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
READY="document.getElementById('login').hidden && window.__g?.GS?.on && !!window.__g.GS.me?.id && !window.__gApiN";RQ=[]
def net(r):
    u=r.request.url
    if 'fonts.googleapis.com/css2' in u:
        RQ.append(u);css=''
        for fam in re.findall(r'family=([^&:]+)',u):
            d=FS+fam.replace('+','-').lower()
            for w in ('400','500','700'):
                p=f'{d}/{w}.css'
                if os.path.exists(p) and (w!='500' or 'sunflower' in d):css+=re.sub(r'url\(\./files/([^)]+)\)',lambda m:f'url(https://fonts.gstatic.com/{os.path.basename(d)}/{m[1]})',open(p).read())
        return r.fulfill(status=200,content_type='text/css',body=css,headers={'Access-Control-Allow-Origin':'*'})
    if 'fonts.gstatic.com' in u:
        p=FS+u.split('gstatic.com/')[1].replace('/','/files/',1)
        if os.path.exists(p):return r.fulfill(status=200,body=open(p,'rb').read(),content_type='font/woff2',headers={'Access-Control-Allow-Origin':'*'})
    return r.abort()
LAY="()=>{const R=document.getElementById('pgMsg');return {x:document.documentElement.scrollWidth-innerWidth,b:[...R.querySelectorAll('button')].filter(b=>b.offsetParent&&b.children.length===0&&b.getClientRects().length&&b.scrollHeight>b.clientHeight+4).map(b=>b.innerText),c:[...document.querySelectorAll('#mgSide .gnl')].filter(b=>b.offsetParent&&b.querySelector('.mgcn').getBoundingClientRect().height>b.getBoundingClientRect().height).length}}"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch()
    def ctx(st=None,w=1440,h=900,lang=None,touch=False):
        c=b.new_context(viewport={'width':w,'height':h},storage_state=st,has_touch=touch,is_mobile=touch)
        if lang:c.add_init_script("localStorage.setItem('sdLang','%s')"%lang)
        c.route(re.compile(r'https://.*'),net);p=c.new_page();p.on('pageerror',lambda e:E.append(str(e)[:300]));p.goto(URL,wait_until='domcontentloaded');p.wait_for_function("!document.getElementById('login').classList.contains('wait')",timeout=60000) if not st else p.wait_for_function(READY,timeout=120000);return c,p
    api=lambda p,m,pth,body=None:p.evaluate("([m,p,b])=>window.__g.gApi(m,p,b)",[m,pth,body])
    def lay(p,t):r=p.evaluate(LAY);chk(r['x']<=0 and not r['b'] and not r['c'],t+': 가로 스크롤 · 줄바꿈 없음',r)
    c,p=ctx();p.wait_for_timeout(1500);chk(api(p,'POST','setup',{'lid':'maker','nm':'관리자 오','pw':'Maker-pass-01','dept':'경영지원팀'})['ok'],'준비');api(p,'POST','admin/seed',{});ID={}
    for n in ('장비 고장 · 대체','제방빙 상황','고객사 수검 준비','수하물 문의','기내식 협의','위험물 신고','정비 협조','잡담'):ID[n]=api(p,'POST','chans',{'nm':n,'kind':'pub','mem':[]})['id']
    st=c.storage_state();c.close();c,p=ctx(st);p.evaluate("go('msg')");p.wait_for_selector('#mgSide .gnl .gai');p.wait_for_timeout(1200)
    k=p.evaluate("n=>gxaFor('pub',n)",'x') if p.evaluate("typeof gxaFor==='function'") else None
    ic=p.evaluate("()=>Object.fromEntries([...document.querySelectorAll('#mgSide .gnl')].map(x=>[x.querySelector('.mgcn').textContent.trim(),x.querySelector('.gai')?x.querySelector('.gai').getAttribute('style')+x.querySelector('path').getAttribute('d').slice(0,24):'없음']))");chk(all(v!='없음' for v in ic.values()),'왼쪽 목록이 모두 같은 모양의 아이콘',ic);chk(len({ic[n] for n in ID if n in ic})==len([n for n in ID if n in ic])>=6,'채널 이름에 맞게 서로 다른 아이콘',ic)
    p.screenshot(path=OUT+'/k_side.png')
    p.click(f'.mgci[data-c="{ID["잡담"]}"]');p.wait_for_timeout(500);p.click('[data-act="chic"]');p.wait_for_selector('.gair');n=p.locator('.gair .gab').count();chk(n>=95,'항공 아이콘 고르기',n);p.screenshot(path=OUT+'/k_pick.png');p.fill('.gepq','급유');p.wait_for_timeout(150);v=p.locator('.gair .gab:visible').all_inner_texts();chk(v==['급유'],'아이콘 찾기',v);p.click('.gair .gab:visible');p.wait_for_timeout(900);z=[x for x in api(p,'GET','sync?ev=0&cv=')['chans'] if x['id']==ID['잡담']][0];chk(z['ic']=='a:fuel' and p.locator('#mgHead .gce .gai').count()==1,'선택한 아이콘이 저장되고 머리글에도 나옴',z['ic'])
    p.click('[data-act="chic"]');p.wait_for_selector('.gair');chk(p.locator('.gab[aria-pressed="true"]').count()==1 and p.locator('.gepc').inner_text()=='기본 아이콘으로','지금 아이콘 표시 · 되돌리기');p.keyboard.press('Escape')
    # 글자 크기
    Z="()=>{const g=s=>{const e=document.querySelector(s);return e?parseFloat(getComputedStyle(e).fontSize):0};return {l:g('#mgSide .gnl'),h:g('#mgSide .gh4>b'),q:g('#mgQ'),d:g('#mgSide .gdm .mgcn'),t:g('#mgHead .mgtt b'),m:g('#mgFeed .mgtx'),nav:g('.topnav button, nav button, header button'),w:document.querySelector('#mgSide').getBoundingClientRect().width}}"
    p.click('.mgci[data-c="all"]');p.wait_for_timeout(700);z0=p.evaluate(Z);p.click('[data-act="look"]');p.click('.gltab [data-t="co"]');p.wait_for_timeout(1500);chk(any('text=' in u for u in RQ),'글꼴 이름만 작은 파일로 미리 받음');p.screenshot(path=OUT+'/k_font.png')
    R={}
    for v in ('s','l','xl'):p.click(f'[data-g="fz"] [data-v="{v}"]');p.wait_for_timeout(200);R[v]=p.evaluate(Z);lay(p,'글자 크기 '+v)
    for k in ('l','h','q','d','t','m'):chk(R['s'][k]<z0[k]<R['l'][k]<R['xl'][k],f'글자 크기: {k}도 함께 바뀜',[R['s'][k],z0[k],R['l'][k],R['xl'][k]])
    p.click('[data-g="fz"] [data-v="xl"]');chk('v1.0' in p.inner_text('header') if p.locator('header').count() else True,'맨 위 버전 표시 그대로');chk(R['xl']['nav']==z0['nav'],'맨 위 메뉴는 그대로');chk(R['xl']['w']>z0['w'],'왼쪽 칸도 넓어짐',[z0['w'],R['xl']['w']]);p.screenshot(path=OUT+'/k_xl.png');p.click('[data-g="fz"] [data-v="m"]');p.wait_for_timeout(150);chk(p.evaluate(Z)==z0,'보통으로 돌아옴',[p.evaluate(Z),z0])
    n=p.locator('.glft [data-fn]').count();chk('Orbit' in p.evaluate("getComputedStyle(document.querySelector('[data-fn=orbit]')).fontFamily"),'글꼴 이름이 그 글꼴로 보임');chk(n==31 and p.locator('.glfg section').count()==5,'글꼴 31종 · 분류 다섯',n)
    for k in ('orbit','hahm','zenm','dongle'):p.click(f'[data-fn="{k}"]');p.wait_for_timeout(700);p.screenshot(path=OUT+f'/k_f_{k}.png')
    chk('Dongle' in p.evaluate("getComputedStyle(document.querySelector('#mgSide .gnl')).fontFamily"),'글꼴이 목록에도 적용');lay(p,'동글 글꼴');p.click('[data-fn=""]');p.click('#mgDx');st=c.storage_state();c.close()
    c,p=ctx(st,lang='en');p.evaluate("go('msg')");p.wait_for_selector('#mgSide .gai');p.wait_for_timeout(900);p.click(f'.mgci[data-c="{ID["잡담"]}"]');p.wait_for_timeout(500);p.click('[data-act="chic"]');p.wait_for_selector('.gair');t=p.inner_text('.gep')+p.get_attribute('.gepq','placeholder');chk(not KO.search(t),'영어: 아이콘 창',[x for x in t.split('\n') if KO.search(x)]);p.keyboard.press('Escape');p.click('[data-act="look"]');p.click('.gltab [data-t="co"]');t=p.inner_text('.glkd');chk(not KO.search(t),'영어: 글꼴',[x for x in t.split('\n') if KO.search(x)]);c.close()
    c,p=ctx(st,390,844,touch=True);p.evaluate("go('msg')");p.wait_for_selector('#mgSide .gai');p.wait_for_timeout(900);p.screenshot(path=OUT+'/k_m.png');p.tap(f'.mgci[data-c="{ID["잡담"]}"]');p.wait_for_timeout(600);p.tap('[data-act="chic"]');p.wait_for_selector('.gair');p.wait_for_timeout(300);r=p.evaluate("(()=>{const e=document.getElementById('mgPop').getBoundingClientRect();return [e.left>=0,e.right<=innerWidth,e.bottom<=innerHeight+1]})()");chk(all(r),'휴대폰: 아이콘 창이 화면 안',r);p.screenshot(path=OUT+'/k_m2.png');c.close()
  chk(not E,'화면 오류 없음',E[:5])
finally:srv.terminate()
print(f'\n== shot256: {"FAIL "+str(len(F)) if F else "모두 통과"}',F);sys.exit(1 if F else 0)
