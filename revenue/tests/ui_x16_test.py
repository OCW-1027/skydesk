"""SkyDesk Revenue v0.16 화면 시험 — 대시보드 시각화(앞으로 14일 입금 예정 · 판매 보고 제출 현황 · 월 마감 진행), 32차 반영(번호 충돌 교환 발권 · 현재 메뉴 위치)
python3 tests/ui_x16_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
import os,sys
from playwright.sync_api import sync_playwright
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_sync()   # 고정 대기 앞에 저장 확정을 기다림(R45-07)
HERE=os.path.dirname(os.path.abspath(__file__))
ASOF=os.environ.get('ASOF','2026-12-05')
URL='file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))+'?asof='+ASOF
fails=[]
def ok(c,m):
    print(('ok  ' if c else 'FAIL'),m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.evaluate("localStorage.clear()");pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
    ev=lambda js:pg.evaluate(js)
    def go(h):ev(f"location.hash='#/{h}'");pg.wait_for_timeout(350)
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,16))(__import__('re').search(r'SkyDesk Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.16 이후')
    ok(ev("!!document.querySelector('.dg.x16 .cpcard')&&!!document.querySelector('.dg.x16 .hmcard')"),'대시보드에 입금 예정 · 판매 보고 제출 현황 카드')
    # 1) 입금 예정: 장부 회차와 독립 대조
    r=ev("""(()=>{const {D,L}=UI.A,T0=D.T,T1=T0+14,P=UI.X16.cashPlan();let tot=0,late=0,n=0;
      for(const b of L.batches.concat(L.x15.cg.bat)){if((b.e!=null&&RV.ENT[b.e].grp==='상품권')||!(b.amt>0))continue;if((b.st==='wait'||b.st==='late')&&b.due>=T0&&b.due<=T1)tot+=b.amt;if(b.st==='late'&&b.due<T0){late+=b.amt;n++;}}      // R33-01: 경과 = 예정일 < 기준일
      const colOk=P.days.every(x=>Math.abs(x.by.reduce((s,v)=>s+v,0)-x.tot)<1),grpOk=Math.abs(P.gt.reduce((s,v)=>s+v,0)-P.tot)<1,lateOk=Math.abs(P.late.by.reduce((s,v)=>s+v,0)-P.late.amt)<1;
      return {a:P.tot,b:tot,la:P.late.amt,lb:late,ln:P.late.n,n,days:P.days.length,colOk,grpOk,lateOk,cols:document.querySelectorAll('.cpc').length,hasLate:!!document.querySelector('.cpc.late')};})()""")
    ok(abs(r['a']-r['b'])<1 and r['a']>0,f"입금 예정 합계 = 장부의 대기 회차(화물 포함) {r['a']:,.0f}")
    ok(abs(r['la']-r['lb'])<1 and r['ln']==r['n'],f"입금 예정일 경과 = 예정일이 기준일보다 앞선 미입금 회차 {r['ln']}개 {r['la']:,.0f}(R33-01)")
    ok(r['days']==15 and r['colOk'] and r['grpOk'] and r['lateOk'],'날짜별 합 = 정산처별 합 = 전체(오늘 + 앞으로 14일, 업무 일정과 같은 기간)')
    ok(r['cols']==15+(1 if r['la']>0 else 0) and r['hasLate']==(r['la']>0),'막대 칸 수(경과 칸 포함)')
    # 업무 일정 화면의 「정산 입금」 · 「화물 정산」 줄 날짜와 같은 날짜에 막대가 있음
    r=ev("""(()=>{location.hash='#/cal';return 1;})()""");pg.wait_for_timeout(400)
    cal=ev("""(()=>{const g=UI.A.gridCsv[1].slice(1).filter(r=>r[1]==='정산 입금'||r[1]==='화물 정산').map(r=>r[0]);return [...new Set(g)];})()""")
    days=ev("""(()=>UI.X16.cashPlan().days.filter(x=>x.tot>0).map(x=>RV.dstr(x.d)))()""")
    ok(sorted(cal)==sorted(days),f'업무 일정의 입금 날짜 {len(cal)}일 = 대시보드 막대 날짜')
    go('dash')
    # 2) 판매 보고 제출 현황
    r=ev("""(()=>{const {D,L}=UI.A,T0=D.T,BRL=RV.AGS.BRL;let bad=0,late=0,ok=0;
      const rows=[...document.querySelectorAll('.hmcard .hmr:not(.hmh)')];
      rows.forEach((row,i)=>{[...row.querySelectorAll('.hm')].forEach((c,k)=>{const o=L.dsr(BRL[i],T0-7+k),lt=o.over>0&&(o.st==='none'||o.st==='draft');
        const want=o.st==='nil'?'nil':lt?'late':(o.st==='none'||o.st==='draft')?'wr':o.st;if(!c.classList.contains(want))bad++;if(want==='late')late++;if(want==='ok')ok++;});});
      const t=document.querySelector('.hmk').innerText;return {rows:rows.length,cells:document.querySelectorAll('.hmcard .hmr:not(.hmh) .hm').length,n:BRL.length,bad,late,ok,t};})()""")
    ok(r['rows']==r['n'] and r['cells']==r['n']*7 and r['bad']==0,f"판매 부서 {r['n']}곳 × 7일 칸 색 = 판매 보고 상태")
    ok(f"미제출 {r['late']}" in r['t'] and f"승인 {r['ok']}" in r['t'],'요약 건수 = 칸 수')
    href=ev("(document.querySelector('.hmcard a.hm')||{}).getAttribute&&document.querySelector('.hmcard a.hm').getAttribute('href')")
    ok(bool(href) and href.startswith('#/dsr/'),'칸을 누르면 그 판매 보고 문서로')
    if href:
        pg.click('.hmcard a.hm');pg.wait_for_timeout(400);ok(ev("location.hash").startswith('#/dsr/'),'판매 보고 문서 열림');go('dash')
    # 3) 월 마감 진행
    r=ev("""(()=>{const {D,S,L}=UI.A,pm=D.M0-1,cc=RV.closeCheck(D,S,L,pm),li=[...document.querySelectorAll('.cst li')];
      const due=RV.ymLast(pm)+11,left=due-D.T,txt=document.querySelector('.ctd b').innerText;
      const icon=li.every((e,k)=>e.classList.contains(cc[k].ok?(cc[k].warn?'amb':'ok'):'red'));
      return {n:li.length,m:cc.length,icon,txt,want:left>0?'D-'+left:left===0?'D-day':'D+'+(-left),closed:RV.isClosed(D,S,pm)};})()""")
    ok(r['closed'] or (r['n']==r['m'] and r['icon']),f"마감 점검 {r['m']}개 단계 · 표시 = 점검 결과")
    ok(r['closed'] or r['txt']==r['want'],f"마감 예정일까지 {r['txt']}")
    r=ev("""(()=>{const {D,S}=UI.A,pm=D.M0-1,had=S.closed[pm];S.closed[pm]=had||{t:1};const h=UI.X16.closeBody();if(!had)delete S.closed[pm];return h;})()""")
    ok('마감 완료' in r,'마감한 달은 「마감 완료」')
    links=ev("[...document.querySelectorAll('.cst a')].map(a=>a.getAttribute('href'))")
    ok(all(l in ('#/in-err','#/dsr-chk','#/st-rec','#/au-new') or l.startswith('#/close?cl=') for l in links),'단계 이름을 누르면 해당 업무 화면')
    ok(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")==0,'1440px 가로 이동줄 없음')
    for w in [1024,900,390]:
        pg.set_viewport_size({'width':w,'height':900});pg.wait_for_timeout(300)
        ok(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=0,f'{w}px 가로 이동줄 없음')
    pg.set_viewport_size({'width':1440,'height':900})
    # 4) 영어 화면
    pg.goto(URL+'&lang=en#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(500)
    han=ev("""[...document.querySelectorAll('.dg.x16 *, .cst *, .ctl *')].map(e=>[...e.childNodes].filter(n=>n.nodeType===3&&/[가-힣]/.test(n.textContent)).map(n=>n.textContent)).flat().concat([...document.querySelectorAll('.dg.x16 [data-tip], .ctb')].map(e=>e.dataset.tip).filter(x=>/[가-힣]/.test(x||'')))""")
    ok(not han,'영어 화면에 한국어 없음'+(' — '+str(han[:3]) if han else ''))
    # 5) 32차 반영(v0.16.1)
    NAV="""(()=>{const r=[];for(const s of ['#mnav .mods','#mnav .subs']){const el=document.querySelector(s),on=el&&el.querySelector('a.on');if(!on)continue;const a=el.getBoundingClientRect(),b=on.getBoundingClientRect();r.push(Math.round(b.width)-Math.round(Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))));}return Math.max(0,...r);})()"""
    for lang in ['en','ko']:
        for w in [861,900]:
            pg.set_viewport_size({'width':w,'height':900});pg.goto(URL+'&lang='+lang+'#/st-rec');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
            ev("document.querySelector('#mnav .subs').scrollLeft=9999");pg.click("#mnav .subs a[href='#/st-cgo']");pg.wait_for_timeout(600)
            ok(ev(NAV)<=1,f'R32-03 {lang} {w}px 화물 정산 진입 뒤 현재 메뉴가 보임')
    pg.set_viewport_size({'width':1024,'height':900});pg.goto(URL+'&lang=en#/ac-ver');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(500)
    pg.set_viewport_size({'width':900,'height':900});pg.wait_for_timeout(500);ok(ev(NAV)<=1,'R32-03 영어 장부 검증 1024 → 900px 줄인 뒤 현재 메뉴가 보임')
    pg.set_viewport_size({'width':1440,'height':900})
    for lang in ['ko','en']:
        pg.goto(URL+'&lang='+lang+'#/dash');pg.wait_for_selector('#pg h1');ev("UI.ACT.setMe({id:'u3'});0");pg.wait_for_timeout(200);go('st-bsp')
        sw=ev("""(()=>{const D=UI.A.D;for(const P of RV.bspPers(D,'BSPKR',6)){const x=RV.bspExport(D,'BSPKR',P.key),ls=x.text.split('\\r\\n'),hi=ls.findIndex(l=>l.startsWith('AgentCode')),ex=ls.map((l,q)=>q>hi&&/,EXCH,/.test(l)?q:-1).filter(q=>q>=0);if(ex.length<2)continue;
          const a=ex[0],b=ex[1],ta=ls[a].split(',')[3],tb=ls[b].split(',')[3],fa=ls[a].split(','),fb=ls[b].split(','),v=ls.slice();v[a]=ls[a].replace(','+ta+',',','+tb+',');v[b]=ls[b].replace(','+tb+',',','+ta+',');return {t:v.join('\\r\\n'),ta,tb,ra:fa[fa.length-1],rb:fb[fb.length-1]};}return null;})()""")
        if not sw:ok(True,'R32-02 대상 회차 없음');continue
        pg.set_input_files('#bsFile',files=[{'name':'bsp_swap.csv','mimeType':'text/csv','buffer':sw['t'].encode('utf-8')}]);pg.wait_for_timeout(900)
        f=lambda x:x[:3]+'-'+x[3:];t=ev(f"(()=>{{const tr=[...document.querySelectorAll('#pg tr')].find(r=>r.innerText.includes('{f(sw['tb'])}')&&/EXCH|Exch|교환/.test(r.innerText));return tr?tr.innerText:'';}})()")
        ok(f(sw['ra']) in t and f(sw['rb']) in t,f"R32-02 {lang} 번호 충돌 사유에 파일 원 번호 {f(sw['ra'])} · {f(sw['rb'])} 표시")
        if lang=='en':
            han=ev("[...document.querySelectorAll('#pg td')].map(e=>e.innerText).filter(x=>/[가-힣]/.test(x)).slice(0,3)")
            ok(not han,'R32-02 영어 화면 대조 표에 한국어 없음'+(' — '+str(han) if han else ''))
        ev("UI.ACT.bspDel&&UI.ACT.bspDel();0");pg.wait_for_timeout(300)
    # 6) 33차 반영(v0.16.2)
    pg.set_viewport_size({'width':1440,'height':900});pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
    r=ev("""(()=>{const c=document.querySelector('.cpc.now');return {off:c.classList.contains('off'),bg:getComputedStyle(c).backgroundImage};})()""")
    ok((not r['off']) or r['bg']!='none','R33-02 오늘이 휴무일이면 빗금 표시'+(' (오늘 휴무)' if r['off'] else ' (오늘 영업일 — 해당 없음)'))
    ev("UI.P.cl.m=UI.A.D.M0;0");go('close');go('dash')
    pg.click(".cst a[href^='#/close']");pg.wait_for_timeout(500)
    ok(ev("location.hash==='#/close'&&UI.P.cl.m===UI.A.D.M0-1"),'R33-03 다른 달을 골라 둔 뒤 마감 단계 링크 → 카드의 전월로')
    go('dash');ev("UI.P.cl.m=UI.A.D.M0;0");pg.click(".dg.b header a[href^='#/close?cl=']");pg.wait_for_timeout(500)
    ok(ev("UI.P.cl.m===UI.A.D.M0-1"),'R33-03 카드 머리의 「월 마감」 링크도 전월')
    pg.goto(URL+'&lang=en#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
    ev("(()=>{const {D,S}=UI.A,pm=D.M0-1;window._had=!!S.closed[pm];if(!_had)S.closed[pm]={t:1};UI.render();})()");pg.wait_for_timeout(300)
    t=ev("(document.querySelector('.dg.b .done')||{}).innerText||''");ev("(()=>{const {D,S}=UI.A;if(!window._had)delete S.closed[D.M0-1];UI.render();})()");pg.wait_for_timeout(200)
    ok(t.endswith('closed') and not any('가'<=ch<='힣' for ch in t),'영어 마감 완료 문구 — '+t)
    lo=ev("(document.querySelector('.hmcard .pill.red')||{}).innerText||''")
    ok((not lo) or ('before the last 7 days' in lo),'영어 「7일 이전 미제출」 기간 · 건수 순서'+(' — '+lo if lo else ''))
    ok(not errs,'페이지 오류 없음'+(' — '+str(errs[:2]) if errs else ''))
    b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
