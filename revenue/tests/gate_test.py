# 첫 로그인 화면(세 시스템 공통, Works의 login_common.js) → 시연 계정 선택 화면 시험 — 로컬 Cloudflare 실행(wrangler pages dev public --d1 GDB)에서. 새 DB여야 함. 실행: BASE=http://localhost:8799 python3 tests/gate_test.py [사진 폴더]
import os,sys,json,re
from playwright.sync_api import sync_playwright
B=os.environ.get('BASE','http://localhost:8799');OUT=sys.argv[1] if len(sys.argv)>1 else '';bad=[]
def ok(c,n,x=''):
    print('ok  ' if c else 'FAIL',n,'' if c else x)
    if not c:bad.append(n)
with sync_playwright() as p:
    b=p.chromium.launch();A=b.new_context(extra_http_headers={'Origin':B});H={'X-G':'1'}
    post=lambda c,u,d:c.request.post(B+u,data=d,headers=H)
    r=post(A,'/api/g/setup',{'lid':'boss','nm':'시험','dept':'경영','pw':'Gate-test-9x!'});ok(r.ok,'첫 관리자',r.text()[:200])
    new=lambda s:post(A,'/api/g/admin/gate/new',{'co':'가상항공','sys':s,'days':7}).json()['code']
    R,W=new('revenue'),new('works')
    t=b.new_context();q=t.request.get(B+'/revenue/',headers={'Sec-Fetch-Dest':'document','Accept':'text/html'});x=q.text()
    ok(q.status==401 and len(x)<60000 and 'class="lgwrap"' in x and 'Liberaura <span>Revenue</span>' in x,'입장 전 401 · 공통 로그인 화면',(q.status,len(x)))
    ok(not re.search('벨라에어|BSP|ADM|sdr-state|시연 계정',x),'입장 전 자료 · 기능 이름 없음')
    for u,s in(('/assets/login_bg.webp',200),('/revenue/login_bg.webp',401),('/revenue/vela_master.json',401),('/revenue/index.html',401),('/assets/help/ko_rv.mp4',401),('/assets/data_pub.js',401)):
        r=t.request.get(B+u,headers={'Accept':'image/*','Sec-Fetch-Dest':'image'});ok(r.status==s and(s!=200 or r.headers['content-type']=='image/webp'),f'입장 전 {u} {s}',r.status)
    # 공통 로그인 화면과 계정 선택 화면: 사진 · 이름 · 설명 · 로고 · 언어 단추 · 제목의 모양과 간격이 같은지
    JSG="""()=>{const P={side:['.lgside','.lg-l'],name:['.lgbn','.lg-l b'],accent:['.lgbn span','.lg-l i'],desc:['.lgbs','.lg-l p'],mark:['.lgmark','.lg-k'],t:['.lgt','.lg-h b'],sub:['.lgst','.lg-h small'],lang:['.lglang','.lg-g'],on:['.lglang [aria-pressed=true]','.lg-g .on'],h:['.lgbox h2','.lg-r h1']},o={};
      let top=null;for(const k in P){const e=document.querySelector(P[k][0])||document.querySelector(P[k][1]),c=getComputedStyle(e),q=e.getBoundingClientRect(),v=q.width>0,left=['side','name','accent','desc'].includes(k);if(!left&&v&&top===null)top=q.top;
        o[k]=v?[Math.round(q.left),Math.round(left?q.top:q.top-top),['name','accent','desc','t','sub','h'].includes(k)?0:Math.round(q.width),Math.round(q.height),c.color,c.fontSize,c.fontWeight,c.letterSpacing,k==='on'?c.backgroundColor+c.borderRadius:'',k==='lang'||k==='side'||k==='mark'?'':e.textContent.trim()]:'hidden';if(k==='h')o[k][9]='';if(k==='mark')o[k][9]=e.innerHTML.replace(/\\s+/g,' ');if(k==='mark'||k==='side'||k==='lang')o[k][4]=o[k][5]='';}
      return o;}"""
    for L in('ko','en'):
        for W1,H1 in((1280,800),(1024,768),(390,844),(360,640)):
            c=b.new_context(locale='en-US' if L=='en' else 'ko-KR',viewport={'width':W1,'height':H1});g=c.new_page();g.goto(B+'/revenue/',wait_until='networkidle');g.click(f'[data-l={L}]');g.wait_for_timeout(200);g.evaluate("document.activeElement.blur()");x1=g.evaluate(JSG);im1=g.screenshot(path=f'{OUT}/c1_{L}_{W1}.png' if OUT else None);side=g.evaluate("(()=>{const r=document.querySelector('.lgside').getBoundingClientRect();return [r.width,r.height]})()")
            g.fill('#c',R);g.click('#go');g.wait_for_selector('#lgGo:not([disabled])',timeout=90000);g.wait_for_load_state('networkidle');g.evaluate("document.activeElement.blur()");g.wait_for_timeout(300);x2=g.evaluate(JSG);im2=g.screenshot(path=f'{OUT}/c2_{L}_{W1}.png' if OUT else None)
            ok(x1==x2,f'{L} {W1}x{H1} 로그인 화면 = 계정 선택 화면(모양 · 간격 · 문구 · 고른 언어)',{k:(x1[k],x2[k]) for k in x1 if x1[k]!=x2[k]})
            import io;from PIL import Image,ImageChops
            z=(0,0,int(side[0]),int(side[1]));d=ImageChops.difference(*[Image.open(io.BytesIO(i)).convert('RGB').crop(z) for i in(im1,im2)]);e=max(a[1] for a in d.getextrema());ok(e<=40,f'{L} {W1}x{H1} 사진 쪽 겹쳐 비교(가장 큰 밝기 차이 {e})')
            c.close()
    c=b.new_context(locale='ko-KR',viewport={'width':1440,'height':900});g=c.new_page();g.goto(B+'/revenue/#/close',wait_until='networkidle');ok(g.is_visible('#id') and g.is_visible('#pw') and g.is_visible('#c'),'ID · 비밀번호 · 입장 코드 칸')
    g.fill('#c','AAAA-BBBB-CCCC');g.click('#go');g.locator('#m2',has_text='일치').wait_for();ok('일치하지' in g.inner_text('#m2'),'틀린 코드 안내')
    g.fill('#c',W);g.click('#go');g.wait_for_selector('#mx:visible');ok('다른 시스템' in g.inner_text('#m2'),'Works 코드 안내')
    if OUT:g.screenshot(path=f'{OUT}/g_bad.png')
    g.fill('#c',R.lower());g.press('#c','Enter');g.wait_for_selector('#lgGo:not([disabled])',timeout=60000);ok(g.is_visible('#login') and g.inner_text('#lgT')=='시연 계정 선택','코드 입력 뒤 시연 계정 선택')
    if OUT:g.screenshot(path=f'{OUT}/g_in.png')
    g.click('#lgGo');g.wait_for_selector('#pg h1');ok(not g.is_visible('#login') and 'close' in g.url,'바로 시작 · 처음 연 화면 주소 유지',g.url)
    g.reload();g.wait_for_selector('#pg h1');ok(not g.is_visible('#v_code') ,'새로 고침하면 코드를 다시 묻지 않음')
    m=b.new_context(locale='ko-KR');g=m.new_page();g.goto(B+'/revenue/');g.fill('#id','boss');g.fill('#pw','Gate-test-9x!');g.click('#li');g.wait_for_selector('#lgGo:not([disabled])',timeout=60000);ok(True,'직원 로그인으로 입장')
    b.close()
print('ALL PASS' if not bad else 'FAIL '+str(len(bad)));sys.exit(bool(bad))
