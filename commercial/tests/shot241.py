# 3.146.3 · 3.146.5(GPT B3.diff) · 3.146.6 영어판 — 숨은 글 전수(화면에 안 보이는 설정 · 창 포함, 한국어 글 0) · 시연 칩이 위 메뉴를 가리지 않음 · 시연 중 EN 전환 · 기간 단추 Month · 억 원 표기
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
let edge=true;for(const e of abr.children){if(!e.offsetParent)continue;const a=e.getBoundingClientRect();if(a.top<last.bottom&&last.top<a.bottom&&a.left<last.right)edge=false;}
return {clear:clear&&edge&&t.every(ok)&&ok(c.querySelector('button')),edge,navR:last.right,chipL:r.left,cls:c.className,end:!!c.querySelector('button').offsetParent,sw:document.documentElement.scrollWidth,iw:innerWidth}}"""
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
        me=p.text_content('#meNm');chk('Demo Admin' in me and 'Corporate Support Team' in me and not any('가'<=ch<='힣' for ch in me),'위 계정 표시: 이름 · 부서 모두 영어(좁으면 부서는 접힘)',me)
        for t,want in (('kpi','#kpK'),('skp','#skpK'),('bd','#bdK')):
            p.evaluate(f"go('{t}')");p.wait_for_timeout(700);x=p.evaluate(f"[...document.querySelectorAll('{want} button')].map(e=>e.textContent.trim())");chk(x and x[0]=='Month' and 'Mon' not in x,f'{t}: 기간 단추 Month',x)
        chk(p.evaluate("window.__i18n.i18nT('675.72억 원')")=='KRW 67,572m' and p.evaluate("window.__i18n.i18nT('탑승 마감')")=='Gate closed','억 원 → KRW 67,572m(천 단위 쉼표) · 탑승 마감 → Gate closed')
        p.evaluate("go('live')");p.wait_for_timeout(1200);m=p.inner_text('#lvMsg');chk(not any('가'<=ch<='힣' for ch in m),'실시간 운항 상태 줄 영어',m)
        # 3.146.6: 자료를 받은 뒤 붙는 안내(코드에서 조립) · 한국어로 저장된 안내 · 금액 단위 · 경영 지표 카드(콘텐츠제작 채팅 12/22 11시 지적)
        hang=lambda t:any('가'<=ch<='힣' for ch in t)
        m=p.evaluate("(async()=>{const {LV,lvCfg,lvRefresh}=window.__lv,c=lvCfg(),o=c.src;c.src='paste';LV.pasted=[];await lvRefresh(true);const m=LV.msg,l=document.getElementById('lvMsg').textContent;c.src=o;return [m,l]})()");chk(not hang(m[0]) and not hang(m[1]) and 'Pasted table · Rows received: 0 · Own flights matched: 0' in m[0],'실시간 운항: 자료를 받은 뒤 안내 영어(Pasted table · Rows received …)',m)
        m=p.evaluate("['GitHub 파일(수집 12:00) · 지난 편 실적 2일 · 받은 120행 중 자사 편 30건 연결 · 스케줄에 없는 자사 편 2건 (저장된 자료)','Liberaura 폴더 파일(수집 09:10) · 받은 5행 중 자사 편 1건 연결','받지 못했습니다: 응답 503','예시 자료'].map(x=>window.__lv.lvNoteL(x))");chk(not any(hang(x) for x in m) and 'GitHub file (collected 12:00) · Past-flight actuals: 2 day(s) · Rows received: 120 · Own flights matched: 30 · Own flights missing from schedule: 2 (saved data)'==m[0] and m[2]=='Could not load data (HTTP 503)','실시간 운항: 한국어로 저장된 안내도 영어 화면에서는 영어',m)
        m=p.evaluate("['−12.30억 원','1,234.56억 원','675.72억 원(+3.2%)','0.50억 원','0.001억 원'].map(x=>window.__i18n.i18nT(x))");chk(m==['KRW −1,230m','KRW 123,456m','KRW 67,572m (+3.2%)','KRW 50m','KRW 0.1m'],'억 원 → KRW …m 한 가지(음수 · 천 단위 · 증감률 · 작은 금액)',m)
        p.evaluate("go('kpi')");p.wait_for_timeout(1200);m=p.evaluate("[...document.querySelectorAll('.srk')].filter(e=>e.offsetParent).map(e=>e.innerText.replace(/\\s+/g,' ')).filter(t=>/Operating|KRW|100M/.test(t))");chk(len(m)>0 and all('100M' not in t for t in m) and any(__import__('re').search(r'KRW [−-]?[\d,]+m',t) for t in m),'경영 지표 카드: 「100M KRW」 없음 · 문장과 같은 단위(KRW …m)',m[:4])
        for pg in ('chart','dash','stn','live','kpi'):
            p.evaluate(f"go('{pg}')");p.wait_for_timeout(900)
            for w in (1280,1366,1440,1520,1600,1680,1760,1840,1920):
                p.set_viewport_size(dict(width=w,height=900));p.wait_for_timeout(350);r=p.evaluate(chip)
                if not(r['clear'] and r['end'] and r['sw']<=r['iw']+1):chk(False,f'영어 {pg} {w}px: 시연 칩 · 오른쪽 단추가 위 메뉴를 가리지 않음',r)
        chk(not [x for x in bad if '시연 칩' in x],'영어 5화면 × 9폭(1280 ~ 1920): 오른쪽 단추 묶음이 위 메뉴를 가리지 않음(끝 · 중앙) · 「시연 종료」 단추 유지')
        c.close()
        c,p=ctx(None,1440)
        for pg in ('chart','dash'):
            p.evaluate(f"go('{pg}')");p.wait_for_timeout(900)
            for w in (1280,1440,1600,1920):
                p.set_viewport_size(dict(width=w,height=900));p.wait_for_timeout(350);r=p.evaluate(chip);chk(r['clear'] and r['end'],f'한국어 {pg} {w}px: 위 메뉴와 겹치지 않음',r)
        p.set_viewport_size(dict(width=2200,height=900));p.wait_for_timeout(500);chk(p.evaluate("document.getElementById('demoChip').className")=='demochip' and p.is_visible('#demoChip .dct'),'넓은 화면(2200px): 칩 설명 그대로')
        p.set_viewport_size(dict(width=1440,height=900));chk(p.inner_text('#langBtn')=='EN','한국어로 시작: 언어 단추 EN')
        p.evaluate('''document.querySelector('#segFz button[data-v="1.25"]').click()''')
        p.click('#langBtn');p.wait_for_load_state('load');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(1500)
        r=p.evaluate("({lang:document.documentElement.lang,demo:!!window.SD_DEMO,btn:document.getElementById('langBtn').textContent,real:Storage.prototype.getItem===undefined})");real=p.evaluate("sessionStorage.getItem('sdVelaK:sdLang')")
        chk(r['lang']=='en' and r['demo'] and r['btn']=='KO' and real=='en','시연 중 EN 단추: 영어로 바뀌고 시연 유지(이 탭에만 기억)',[r,real])
        chk(p.evaluate("document.body.style.getPropertyValue('--fz')")=='1.25','English keeps demo font size')
        fzbad=[]
        for w in (1280,1440,1600,1760,1920):
            p.set_viewport_size(dict(width=w,height=900));p.wait_for_timeout(400);r=p.evaluate(chip)
            if not(r['clear'] and r['end'] and r['sw']<=r['iw']+1):fzbad.append([w,r])
        chk(not fzbad,'영어 · 글자 125%: 5폭에서 위 메뉴를 가리지 않음(필요하면 메뉴가 다음 줄로)',fzbad[:2]);p.set_viewport_size(dict(width=1440,height=900));p.wait_for_timeout(300)
        p.click('#langBtn');p.wait_for_load_state('load');p.wait_for_function("window.__g&&window.__g.GS.on",timeout=120000);p.wait_for_timeout(1000)
        chk(p.evaluate("document.documentElement.lang")!='en' and p.inner_text('#langBtn')=='EN','다시 누르면 한국어로')
        chk(p.evaluate("document.body.style.getPropertyValue('--fz')")=='1.25','Korean keeps demo font size')
        # 3.150.2 시연 저장소 가림막: 지우기 · 모두 지우기가 이 탭 사본도 정리, 새 창은 시연 그대로, 기기 저장소는 그대로
        W="window.__g&&window.__g.GS.on"
        r=p.evaluate("(()=>{localStorage.removeItem('sd-fz');return [sessionStorage.getItem('sdVelaK:sd-fz'),localStorage.getItem('sd-fz'),sessionStorage.getItem('sdVelaK:sdLang')]})()")
        chk(r[0] is None and r[1] is None and r[2] is not None,'시연: 글자 크기를 삭제하면 이 탭 사본도 지움(언어 사본은 그대로)',r)
        p.reload();p.wait_for_function(W,timeout=120000);p.wait_for_timeout(800)
        chk(p.evaluate("!!window.SD_DEMO") and p.evaluate("document.body.style.getPropertyValue('--fz')") in ('','1'),'삭제한 뒤 다시 읽으면 글자 크기는 기기의 원래 값 · 시연 유지',p.evaluate("document.body.style.getPropertyValue('--fz')"))
        p.evaluate('''document.querySelector('#segFz button[data-v="1.25"]').click()''');p.click('#langBtn');p.wait_for_load_state('load');p.wait_for_function(W,timeout=120000);p.wait_for_timeout(800)
        with c.expect_page() as np:p.evaluate("window.open(location.pathname)")
        q=np.value;q.wait_for_function(W,timeout=120000);q.wait_for_timeout(800)
        r=q.evaluate("({demo:!!window.SD_DEMO,lang:document.documentElement.lang,fz:document.body.style.getPropertyValue('--fz')})")
        chk(r['demo'] and r['lang']=='en' and r['fz']=='1.25','시연 중 연 새 창: 시연 · 언어 · 글자 크기 그대로',r);q.close()
        r=p.evaluate("(()=>{localStorage.clear();return [sessionStorage.getItem('sdVelaK:sd-fz'),sessionStorage.getItem('sdVelaK:sdLang'),localStorage.getItem('sdLang'),localStorage.getItem('sd-fz'),sessionStorage.getItem('sdVela')]})()")
        chk(r[:4]==[None,None,None,None] and r[4]=='1','시연: 모두 지우기 뒤 두 사본 없음 · 시연 표식은 유지',r)
        p.reload();p.wait_for_function(W,timeout=120000);p.wait_for_timeout(800)
        chk(p.evaluate("!!window.SD_DEMO") and p.evaluate("document.documentElement.lang")!='en' and p.evaluate("document.body.style.getPropertyValue('--fz')") in ('','1'),'모두 삭제한 뒤 다시 읽으면 기기의 원래 언어 · 글자 크기 · 시연 유지')
        n=c.new_page();n.goto(URL+'/');n.wait_for_load_state('load');r=n.evaluate("[!!window.SD_DEMO,localStorage.getItem('sdLang'),localStorage.getItem('sd-fz')]")
        chk(r[:2]==[False,None] and r[2] in (None,'1'),'시연 밖 새 탭: 기기 저장소에 언어 · 글자 크기가 남지 않음',r);n.close()
        c.close();b.close()
finally:srv.terminate()
print(f'\n== shot241: {"OK" if not bad else str(len(bad))+" FAIL"}',bad);sys.exit(1 if bad else 0)
