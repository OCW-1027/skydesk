# 3.146.3 영어판 — 숨은 글 전수(화면에 안 보이는 설정 · 창 포함, 한국어 글 0) · 시연 칩이 위 메뉴를 가리지 않음 · 시연 중 EN 전환 · 기간 단추 Month · 억 원 표기
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8869;URL=f'http://localhost:{PORT}'
srv=subprocess.Popen(['node',ROOT+'/tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
bad=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
    if not c:bad.append(m)
# 시연 자료(이름 · 문서 제목)와 도움말 본문은 제외 — 화면 문구만
scan="""()=>{const out=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.nodeValue.trim();if(!/[가-힣]/.test(s))continue;const e=n.parentElement;if(!e||e.closest('script,style,[data-noi18n],#help,#demoChip,#pTodo'))continue;out.push(s.slice(0,50));}return [...new Set(out)]}"""
chip="""()=>{const c=document.getElementById('demoChip'),nav=document.getElementById('grps'),abr=document.querySelector('.abr');const t=[...nav.querySelectorAll('button[data-g]')].filter(e=>e.offsetParent);const last=t[t.length-1].getBoundingClientRect(),r=c.getBoundingClientRect();
const ok=b=>{const u=b.getBoundingClientRect();return b.contains(document.elementFromPoint(u.x+u.width/2,u.y+u.height/2))};
const clear=r.bottom<=last.top||r.top>=last.bottom||r.left>=last.right;
return {clear:clear&&t.every(ok)&&ok(c.querySelector('button')),navR:last.right,chipL:r.left,cls:c.className,end:!!c.querySelector('button').offsetParent,sw:document.documentElement.scrollWidth,iw:innerWidth}}"""
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        def ctx(lang,w):
            c=b.new_context(viewport=dict(width=w,height=900),service_workers='block')
            if lang:c.add_init_script("if(!sessionStorage.getItem('t241')){sessionStorage.setItem('t241','1');localStorage.setItem('sdLang','%s')}"%lang)
            c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL+'/') else r.abort())
            p=c.new_page();p.goto(URL+'/?demo=vela');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(2500);return c,p
        c,p=ctx('en',1440)
        r=p.evaluate(scan);chk(not r,'영어 화면: 숨은 설정 · 창까지 한국어 화면 문구 0(시연 자료 · 도움말 제외)',r[:12])
        me=p.inner_text('#meNm');chk('Demo Admin' in me and 'Corporate Support Team' in me,'위 계정 표시: 이름 · 부서 모두 영어',me)
        for t,want in (('kpi','#kpK'),('skp','#skpK'),('bd','#bdK')):
            p.evaluate(f"go('{t}')");p.wait_for_timeout(700);x=p.evaluate(f"[...document.querySelectorAll('{want} button')].map(e=>e.textContent.trim())");chk(x and x[0]=='Month' and 'Mon' not in x,f'{t}: 기간 단추 Month',x)
        chk(p.evaluate("window.__i18n.i18nT('675.72억 원')")=='KRW 67,572m' and p.evaluate("window.__i18n.i18nT('탑승 마감')")=='Gate closed','억 원 → KRW 67,572m(천 단위 쉼표) · 탑승 마감 → Gate closed')
        p.evaluate("go('live')");p.wait_for_timeout(1200);m=p.inner_text('#lvMsg');chk(not any('가'<=ch<='힣' for ch in m),'실시간 운항 상태 줄 영어',m)
        for pg in ('chart','dash','stn','live','kpi'):
            p.evaluate(f"go('{pg}')");p.wait_for_timeout(900)
            for w in (1280,1440,1680,1920):
                p.set_viewport_size(dict(width=w,height=900));p.wait_for_timeout(350);r=p.evaluate(chip)
                if not(r['clear'] and r['end'] and r['sw']<=r['iw']+1):chk(False,f'영어 {pg} {w}px: 시연 칩 · 오른쪽 단추가 위 메뉴를 가리지 않음',r)
        chk(not [x for x in bad if '시연 칩' in x],'영어 5화면 × 4폭: 오른쪽 단추 묶음이 위 메뉴와 겹치지 않음 · 「시연 종료」 단추 유지')
        c.close()
        c,p=ctx(None,1440)
        for pg in ('chart','dash'):
            p.evaluate(f"go('{pg}')");p.wait_for_timeout(900)
            for w in (1280,1440,1920):
                p.set_viewport_size(dict(width=w,height=900));p.wait_for_timeout(350);r=p.evaluate(chip);chk(r['clear'] and r['end'],f'한국어 {pg} {w}px: 위 메뉴와 겹치지 않음',r)
        p.set_viewport_size(dict(width=2200,height=900));p.wait_for_timeout(500);chk(p.evaluate("document.getElementById('demoChip').className")=='demochip' and p.is_visible('#demoChip .dct'),'넓은 화면(2200px): 칩 설명 그대로')
        p.set_viewport_size(dict(width=1440,height=900));chk(p.inner_text('#langBtn')=='EN','한국어로 시작: 언어 단추 EN')
        p.evaluate('''document.querySelector('#segFz button[data-v="1.25"]').click()''')
        p.click('#langBtn');p.wait_for_load_state('load');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(1500)
        r=p.evaluate("({lang:document.documentElement.lang,demo:!!window.SD_DEMO,btn:document.getElementById('langBtn').textContent,real:Storage.prototype.getItem===undefined})");real=p.evaluate("sessionStorage.getItem('sdVelaK:sdLang')")
        chk(r['lang']=='en' and r['demo'] and r['btn']=='한' and real=='en','시연 중 EN 단추: 영어로 바뀌고 시연 유지(이 탭에만 기억)',[r,real])
        chk(p.evaluate("document.body.style.getPropertyValue('--fz')")=='1.25','English keeps demo font size')
        p.click('#langBtn');p.wait_for_load_state('load');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(1000)
        chk(p.evaluate("document.documentElement.lang")!='en' and p.inner_text('#langBtn')=='EN','다시 누르면 한국어로')
        chk(p.evaluate("document.body.style.getPropertyValue('--fz')")=='1.25','Korean keeps demo font size')
        c.close();b.close()
finally:srv.terminate()
print(f'\n== shot241: {"OK" if not bad else str(len(bad))+" FAIL"}',bad);sys.exit(1 if bad else 0)
