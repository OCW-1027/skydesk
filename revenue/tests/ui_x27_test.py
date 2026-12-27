"""Liberaura Revenue v0.23.2 ~ v0.23.5 화면 시험 — 제품 이름 변경: 보이는 곳에 이전 이름 없음 · 이전 이름 파일도 그대로 읽음 · 머리글 폭
python3 tests/ui_x27_test.py  (ASOF 기본 2026-12-05)"""
import os,sys,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.environ.get('RAS_DIST') or os.path.abspath(os.path.join(HERE,'..','dist'));ASOF=os.environ.get('ASOF','2026-12-05');SHOT=os.environ.get('SHOT')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=DIST));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?asof={ASOF}';fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m,flush=True)
    if not c:fails.append(m)
# 화면 글자 · 창 제목 · 설명 글(title · placeholder · aria-label) · 화면 표 다운로드의 파일 이름과 내용
CHK=r"""(()=>{const o=[],R=/sky\s*_?desk|스카이데스크/i,t=document.body.innerText;if(R.test(t))o.push('글자 '+t.match(/.{0,20}sky\s*_?desk.{0,20}/i));if(R.test(document.title))o.push('제목 '+document.title);
 for(const e of document.querySelectorAll('[title],[placeholder],[aria-label],[alt],[download]'))for(const a of ['title','placeholder','aria-label','alt','download'])if(R.test(e.getAttribute(a)||''))o.push(a+' '+e.getAttribute(a));
 const g=UI.A.gridCsv;if(g&&R.test(JSON.stringify(g)))o.push('CSV '+g[0]);return [o,g?g[0]:''];})()"""
HD=r"""(()=>{const b=document.querySelector('.brand b'),r=document.createRange();r.selectNodeContents(b);const q=b.getBoundingClientRect(),h=document.querySelector('header')||b.closest('div');
 const tops=new Set([...r.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top)));let ov=[];const B=document.querySelector('.brand').getBoundingClientRect();
 for(const e of h.querySelectorAll('button,a:not(.brand),nav')){const x=e.getBoundingClientRect();if(!x.width||!x.height||e.closest('.brand'))continue;if(x.left<B.right-1&&x.right>B.left+1&&x.top<B.bottom-1&&x.bottom>B.top+1)ov.push((e.innerText||e.getAttribute('aria-label')||e.className).slice(0,20));}
 return {t:b.textContent,lines:tops.size,cut:b.scrollWidth-b.clientWidth,right:Math.round(q.right),vw:innerWidth,sx:document.documentElement.scrollWidth-innerWidth,ov};})()"""
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());cx.add_init_script(_settle.INIT);pg=cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    RDY="window.UI&&UI.A.D&&document.querySelector('#pg h1')"
    for lang in ('ko','en'):
        pg.set_viewport_size({'width':1440,'height':900});pg.goto(URL+f'&lang={lang}#/dash');pg.wait_for_function(RDY,timeout=60000)
        ids=[x for x in pg.evaluate("[...new Set(UI.MENU0.flatMap(m=>m.it.map(x=>x[0])))]") if x]+['doc/8522'];bad=[];names=set()
        for h in ids:
            pg.evaluate("h=>{UI.A.gridCsv=null;location.hash='#/'+h;}",h);pg.wait_for_timeout(200);r=pg.evaluate(CHK);bad+=[h+': '+x for x in r[0]]
            if r[1]:names.add(r[1])
        ok(len(ids)>=60 and not bad,f'1 {lang} 전 화면 {len(ids)}개에 이전 이름 없음(글자 · 창 제목 · 설명 글 · 표 다운로드) {bad[:4]}')
        ok(len(names)>=5 and all(x.startswith('Liberaura_Revenue_') or not x.lower().startswith('sky') for x in names),f'2 {lang} 다운로드하는 파일 이름 {len(names)}종 예: {sorted(names)[:2]}')
        ok('Liberaura Revenue' in pg.title() and 'Liberaura Revenue v0.' in pg.evaluate("document.body.innerText"),f'3 {lang} 창 제목 · 아래쪽 판 표기 {pg.title()!r}')
        for w in (1440,1280,1024,900,820,390,360):
            pg.set_viewport_size({'width':w,'height':900});pg.goto(URL+f'&lang={lang}#/dash');pg.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(450);r=pg.evaluate(HD)
            ok(r['t']=='Liberaura Revenue' and r['lines']==1 and r['cut']<=1 and r['right']<=r['vw'] and r['sx']<=0 and not r['ov'],f'4 {lang} {w}px 위쪽 이름 한 줄 · 넘침 · 겹침 없음 {r}')
            if SHOT and w in (1440,1024,390):pg.screenshot(path=f'{SHOT}/{lang}_{w}.png',clip={'x':0,'y':0,'width':w,'height':420})
    # 5) 이전 이름으로 다운로드해 둔 파일도 지금처럼 「가상 자료」로 읽음, 새 파일의 표시는 새 이름
    r=pg.evaluate(r"""(()=>{const A=UI.A,D=A.D,old=s=>s.replaceAll('Liberaura Revenue','SkyDesk Revenue'),non=s=>s.replaceAll('Liberaura Revenue 가상 자료','외부 자료'),o={};
      const au=RV.authExport(D).text,af=t=>{const B=RV.authParse(t,D,A.S);return [B.meta.virtual,B.rows.length];};
      const P=RV.bspPers(D,'BSPKR',1)[0],bs=RV.bspExport(D,'BSPKR',P.key).text,bf=t=>{const B=RV.bspParse(t);return [B.meta.virtual,B.rows.length];};
      let fd='';RV.feedExport(D,{from:D.T-3,to:D.T-1},s=>{fd+=s;});const ff=t=>{const q=RV.feedParser({T:D.T});q.push(t);const F=q.end();return [F.meta.virtual,F.n];};
      for(const [k,t,f] of [['auth',au,af],['bsp',bs,bf],['feed',fd,ff]])o[k]=[t.includes('Liberaura Revenue 가상 자료')&&!/skydesk/i.test(t),old(t)!==t,f(t),f(old(t)),f(non(t))];
      return o;})()""")
    for k,nm in (('auth','승인 번호 양식'),('bsp','BSP 보고'),('feed','판매 자료')):
        x=r[k];ok(x[0] and x[1] and x[2][0] is True and x[2][1]>0 and x[3]==x[2] and x[4][0] is False,f'5 {nm}: 새 파일은 새 이름 표시, 이전 이름 파일도 똑같이 가상 자료로 읽음, 표시 없는 파일은 외부 자료 {x}')
    # 6 머리글의 도움말 단추: 폭 · 언어 · 역할에 관계없이 보이고, 누르면 도움말 화면
    for lg in ('ko','en'):
        for w in (1440,1100,900,768,390,360):
            c6=b.new_context(viewport={'width':w,'height':800});g=c6.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(URL+'&lang='+lg);g.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=90000)
            z=g.evaluate("(()=>{const r=document.getElementById('helpBtn').getBoundingClientRect(),h=document.querySelector('header.top');return [r.left>=0&&r.right<=innerWidth&&r.width>0,document.documentElement.scrollWidth-innerWidth,h.offsetHeight];})()")
            g.click('#helpBtn');g.wait_for_timeout(300);n=g.locator('.hvc').count();cu=g.get_attribute('#helpBtn','aria-current')
            ok(z[0] and z[1]<=0 and z[2]<=(152 if w<861 else 72) and n==13 and cu=='page',f'6 {lg} {w} 도움말 단추 보임 · 줄 넘침 없음 · 누르면 도움말 {z} 영상 {n}')
            if w==1440 and lg=='ko':
                for u in ('u7','w5','m5'):
                    g.evaluate("u=>UI.ACT.setMe({id:u})",u);g.wait_for_timeout(300);g.click('#helpBtn');g.wait_for_timeout(300);ok(g.locator('.hvc').count()==13,f'6 사용자 {u} 도움말 열림')
            c6.close()
    # 7 v0.23.4 영어 화면: 소수점 금액 · 예약 · 권한 이름 · 앞말과 띄어쓰기 · −₩0 없음 · 낱말 가운데 줄 바꿈 없음 · 영어 영상 주소
    c7=b.new_context(viewport={'width':1536,'height':864});g=c7.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(URL+'&lang=en');g.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=90000)
    def at(h,js,u='u1'):
        g.evaluate("([u,h])=>{UI.ACT.setMe({id:u});location.hash='#/'+h}",[u,h]);g.wait_for_timeout(350);return g.evaluate(js)
    CUT="""(()=>{const o=[];for(const c of document.querySelectorAll('#pg table th,#pg table td')){if(!c.offsetParent)continue;const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())for(const m of n.nodeValue.matchAll(/[A-Za-z]{3,}/g)){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);if(new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size>1)o.push(m[0]);}}return o;})()"""
    x=at('fl-route',"document.querySelector('#pg').innerText");ok('.₩' not in x and '₩96.7' in x,'7 좌석 · km당 금액 소수점(₩96.7)')
    for h in ('fl-route','cal','sale-rf','st-cgo','ru-cc'):x=at(h,CUT);ok(not x,f'7 {h} 표의 낱말이 끊기지 않음 {x[:4]}')
    at('fl-day',"(()=>{const s=document.querySelector('#pg select'),T=UI.A.D.T;s.value=[...s.options].find(x=>+x.value===T+7).value;s.dispatchEvent(new Event('change',{bubbles:true}));})()");g.wait_for_timeout(400)
    x=g.evaluate("(document.querySelector('#pg').innerText.match(/[가-힣]+/g)||[])");ok(not x and 'Booked' in g.inner_text('#pg'),f'7 앞으로의 운항일 화면 영어 {x[:4]}')
    x=at('ad-role',"[...document.querySelector('select[data-perm]').options].map(o=>o.text)",'u7');ok(x==['None','View'] or x==['None','View','Process'],f'7 권한 이름 {x}')
    x=at('st-rec',"document.querySelector('#pg').innerText");ok('BSP Matching shows' in x,'7 이름 뒤 띄어쓰기')
    x=at('ac-ver',"document.querySelector('#pg').innerText");ok('−₩0' not in x,'7 0원에 빼기 표시 없음')
    at('help',"UI.ACT.hvPlay({n:3})");x=g.evaluate("[document.getElementById('hvV').getAttribute('src'),document.getElementById('sheetC').innerText,(document.getElementById('sheetC').innerText.match(/[가-힣]+/g)||[]).length,document.querySelector('#pg').innerText.includes('Korean')]")
    ok(x[0]=='/assets/help/en_rvdsr.mp4?v=243' and 'English narration' in x[1] and x[2]==0 and not x[3],f'7 영어 화면은 영어 영상 {x[0]}');c7.close()
    # 8 v0.23.5 첫 화면 위쪽 띠: 장식 그림 없음 · 위아래 여백 · 단추가 제목과 겹치지 않고 한 줄 · 넘침 없음
    for lg in ('ko','en'):
        for w in (1920,1440,1100,900,820,390,360):
            c8=b.new_context(viewport={'width':w,'height':844});g=c8.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.goto(URL+'&lang='+lg);g.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg .hero h1')",timeout=90000);g.wait_for_timeout(250)
            z=g.evaluate("""(()=>{const h=document.querySelector('.hero'),r=x=>x.getBoundingClientRect(),H=r(h),t=r(h.querySelector('.hero-h')),k=r(h.querySelector('.kps')),q=r(h.querySelector('h1').parentElement),B=[...h.querySelectorAll('.hbtn')].map(r);
              return [h.querySelectorAll('svg').length,Math.round(t.top-H.top),Math.round(H.bottom-k.bottom),B.every(b=>b.height<48&&b.right<=H.right&&!(b.left<q.right-1&&b.right>q.left+1&&b.top<q.bottom-1&&b.bottom>q.top+1)),new Set(B.map(b=>Math.round(b.top))).size,document.documentElement.scrollWidth-innerWidth];})()""")
            ok(z[0]==0 and abs(z[1]-z[2])<=8 and z[3] and z[4]==1 and z[5]<=0,f'8 {lg} {w} 첫 화면 띠 {z}');c8.close()
    ok(not errs,f'화면 오류 없음 {errs[:3]}');b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
