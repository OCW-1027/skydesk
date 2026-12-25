"""SkyDesk Revenue v0.22 화면 시험 — 기능 묶음 1: 항공권 상세 탭 · 회계 처리 · 교환 이력, 마감 일정표, 예외 현황
python3 tests/ui_x25_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
import os,sys,json
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_sync(tabs=False)
HERE=os.path.dirname(os.path.abspath(__file__));ASOF=os.environ.get('ASOF','2026-12-05');URL=_settle.url(HERE,ASOF);fails=[]
def ok(c,m,*x):
    print(('ok  ' if c else 'FAIL'),m,json.dumps(x,ensure_ascii=False,default=str)[:600] if x and not c else '')
    if not c: fails.append(m)
# 유형(여정 · 변경 · 환불 · 노쇼 · 판매처 · 쿠폰 수)마다 최대 6건
PICK="""(()=>{const D=UI.A.D,o=[],c={};for(let i=5;i<D.n;i+=3){const k=[D.it[i],!!D.cg[i],D.cgk[i],!!D.adc[i],RV.AG[D.ag[i]].t,!!D.rf[i],D.rfs[i],!!D.ns[i],D.nc[i],D.ow[i]].join();c[k]=(c[k]||0)+1;if(c[k]<=6)o.push(i);}return o;})()"""
# 엔진 전표와 표 · 교환 가치의 보존을 함께 확인(화면 모듈의 합계를 쓰지 않음)
DOC="""ix=>{const {D,S}=UI.A,bad=[],n={gl:0,ex:0,cg:0};for(const i of ix){const v=RV.docView(D,S,i),d=document.createElement('div');d.innerHTML=UI.X25.docGl(v);
  const ps=v.posts.filter(p=>p.day<=D.T),dr=ps.reduce((s,p)=>s+Math.max(0,p.amt),0),cr=ps.reduce((s,p)=>s-Math.min(0,p.amt),0),num=t=>+(t||'').replace(/[^\\d.]/g,'')||0;
  if(ps.length){n.gl++;const f=[...d.querySelectorAll('table')[0].querySelectorAll('tfoot td')].map(x=>x.textContent);if(Math.abs(dr-cr)>1||num(f[3])!==Math.round(dr)||num(f[4])!==Math.round(cr)||d.querySelectorAll('table')[0].querySelectorAll('tbody tr').length!==ps.length)bad.push([i,'전표',dr,cr,f]);
    const un=-ps.filter(p=>p.acc===RV.AI[2100]).reduce((s,p)=>s+p.amt,0);if(Math.abs(un-v.m.un)>1)bad.push([i,'선수금',un,v.m.un]);}
  else if(!v.hd&&D.it[i]!==3)bad.push([i,'전표 없음']);
  const x=UI.X25.exPlan(i,v),cg=D.it[i]!==3&&D.cg[i];if(!!x!==!!(cg||(x&&x.vd)))bad.push([i,'교환 유무']);if(x)n.ex++;
  if(cg){n.cg++;const all=v.cp.reduce((s,c)=>s+c.f+c.q+c.a,0),q=x.now;if(Math.abs(q.F+q.R+q.X+q.O-x.val)>1||Math.abs(x.used+x.left-all)>1||Math.abs(x.val-x.left-D.adc[i])>1||x.left<0)bad.push([i,'가치',x]);
    const unl=x.now.O;if(!v.hd&&Math.abs(unl+(v.m.cgU||0)-v.m.un)>1)bad.push([i,'미사용 ≠ 선수금',unl,v.m.cgU,v.m.un]);
    if((RV.AG[D.ag[i]].t==='B')!==!!x.nu)bad.push([i,'번호']);}}
  return {n,bad:bad.slice(0,6),nb:bad.length};}"""
CLO="""m=>{const {D,S,L}=UI.A,T=D.T,last=RV.ymLast(m),Q=UI.X25.closePlan(m),cc={};RV.closeCheck(D,S,L,m).forEach(x=>cc[x.nm]=x);const cl=RV.isClosed(D,S,m),bad=[],due={'탑승 자료':4,'판매 자료':10,'판매 보고(DSR)':10,'입금 대조':10,'심사':10,'장부 검증':11,'월 마감':11,'회계 시스템 전송':12};
  const rows=[...document.querySelectorAll('#clPlan tbody tr')].map(r=>[...r.children].map(c=>c.innerText.trim()));
  Q.R.forEach((r,k)=>{if(due[r.nm]&&r.due!==last+due[r.nm])bad.push([r.nm,'기한']);const t=rows[k];if(!t||t[0]!==r.nm||t[1]!==UI.mdw(r.due))bad.push([r.nm,'표',t]);
    const late=t&&t[3].includes('지연');if(late!==(r.st!=='ok'&&r.st!=='na'&&!(cc[r.nm]&&cc[r.nm].ok&&!cl)&&T>r.due))bad.push([r.nm,'지연',t]);if(cc[r.nm]&&!cl&&T>last&&(cc[r.nm].ok&&!cc[r.nm].warn)!==(r.st==='ok'))bad.push([r.nm,'상태',r.st]);if(cc[r.nm]&&!cl&&T>last&&cc[r.nm].ok&&cc[r.nm].warn&&(!t[3].includes('확인 필요 · 마감 가능')||t[3].includes('처리 기한')!==(T>r.due)))bad.push([r.nm,'확인 대상(R63-01)',t]);if(cl&&cc[r.nm]&&r.st!=='ok')bad.push([r.nm,'마감 월']);});
  const tx=L.remit.find(r=>r.m===m),t=Q.R.find(r=>r.nm==='세금 · 공항료 납부');if(!!tx!==!!t||(tx&&(t.due!==tx.day||(t.st==='ok')!==tx.paid)))bad.push('세금');
  return {bad,n:rows.length,want:Q.R.length,cards:document.querySelector('.cal').innerText.includes(UI.md(last+11))};}"""
EXC="""(()=>{const {D,S,L}=UI.A,T=D.T,Q=UI.X25.excPlan(),bad=[],tx=document.querySelector('#excK').innerText;
  let v=0,n=0;for(const b of L.batches)if(RV.ENT[b.e].id!=='CASH'&&T>b.due&&RV.arOf(b)>=1){v+=RV.arOf(b);n++;}const cg=(L.x15.cg.bat||[]).filter(b=>b.st==='late');cg.forEach(b=>{v+=b.amt;n++;});if(n!==Q.ar.length||Math.abs(v-Q.ar.reduce((s,x)=>s+x.v,0))>1)bad.push(['채권',n,v]);
  const op=UI.liveFs().filter(f=>f.liable==='ADM'&&['issued','disputed','upheld'].includes(UI.fst(f).st)),lg=op.filter(f=>T-f.day>90);if(lg.length!==Q.aN||Math.abs(lg.reduce((s,f)=>s+f.amt+f.fee,0)-Q.aV)>1||Q.aV>L.adm.ar+1||Q.ad.reduce((s,x)=>s+x.n,0)!==lg.length)bad.push(['ADM',lg.length,Q.aN]);
  const late=L.batches.filter(b=>RV.ENT[b.e].id==='CASH'&&b.st==='late'&&b.due<T).length;   /* 오늘이 기한인 건은 경과가 아님(대시보드와 같은 기준) */if(late!==Q.ds.filter(x=>x.v).length||Q.ds.some(x=>x.d<=0))bad.push(['판매 보고',late,Q.ds.length]);
  for(const x of Q.cl)if(RV.isClosed(D,S,x.m))bad.push(['마감 월',x.m]);if(Q.clO.some(x=>T<=RV.ymLast(x.m)+11))bad.push('마감 지연');
  const bd=[D.M0-1,D.M0].flatMap(m=>RV.ccBudRep(D,S,L,m).rows.filter(r=>r.d&&r.disc/r.d>=.8));if(bd.length!==Q.bd.length)bad.push(['한도',bd.length]);
  const c=[...document.querySelectorAll('#excK a')].map(a=>[a.querySelector('b').textContent,a.className]),w=[Q.ar.length,Q.aN,Q.ds.length,Q.clO.length,Q.bd.length];c.forEach((x,i)=>{if((w[i]?x[0].replace(/[^\\d]/g,'')!==String(w[i]):x[0]!=='없음')||(x[1]==='bad')!==!!w[i])bad.push(['칸',i,x]);});
  const cr=[...document.querySelectorAll('#excCl tbody tr')].map(r=>[...r.children].map(c=>c.innerText.trim()));Q.cl.forEach((x,k)=>{const e=RV.closeCheck(D,S,L,x.m).find(c=>c.nm===x.nm),t=cr[k];if(!t||(t[2]==='미충족')!==!e.ok||(t[2]==='확인 필요 · 마감 가능')!==!!(e.ok&&e.warn)||(t[4].includes('지연')&&e.ok))bad.push(['마감 판정(R63-01)',t]);});const rn=s=>document.querySelectorAll(s+' tbody tr').length;if(rn('#excAr')!==Math.min(8,w[0])||rn('#excDs')!==Math.min(8,w[2])||rn('#excCl')!==Q.cl.length||rn('#excBd')!==w[4])bad.push('행 수');return {bad,w};})()"""
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');ev=lambda js,*a:pg.evaluate(js,*a)
    def go(h):ev("h=>{location.hash='#/'+h}",h);pg.wait_for_timeout(350)
    ix=ev(PICK);r=ev(DOC,ix);print(len(ix),json.dumps(r['n']));ok(r['nb']==0 and r['n']['gl']>150 and r['n']['cg']>40,'1-1 회계 탭 전표 = 엔진 전표(차변 = 대변 · 선수금 잔액), 교환 가치 보존 · 미사용분 = 선수금',r)
    i=ev("ix=>{const D=UI.A.D;return ix.find(i=>D.it[i]!==3&&D.cg[i]&&D.adc[i]&&RV.AG[D.ag[i]].t==='B');}",ix);go(f'doc/{i}')
    tabs=lambda:ev("[...document.querySelectorAll('.dtabs button')].map(b=>[b.dataset.v,b.getAttribute('aria-pressed')])");vis=lambda:ev("[...document.querySelectorAll('.dpan')].filter(x=>x.getClientRects().length).map(x=>x.dataset.p)")
    t=tabs();ok([x[0] for x in t][:4]==['sum','his','gl','ex'] and t[0][1]=='true' and vis()==['sum'],'1-2 교환 거래의 탭 · 처음은 요약',t)
    seen=[]
    for k in [x[0] for x in t]:pg.click(f'.dtabs [data-v="{k}"]');pg.wait_for_timeout(120);seen.append(vis()==[k])
    ok(all(seen),'1-3 탭마다 그 칸만 표시',seen);pg.click('.dtabs [data-v="ex"]');pg.wait_for_timeout(120);no=ev("i=>[RV.docNo(UI.A.D,i),RV.exchNo(i)]",i);x=ev("document.querySelector('.exl').innerText");ok(no[0] in x and no[1] in x and x.index(no[0])<x.index(no[1]),'1-4 원 항공권 → 교환 발권 번호',x)
    j=ev("ix=>{const D=UI.A.D;return ix.find(i=>D.it[i]!==3&&!D.cg[i]&&!RV.voidList(D,D.iss[i],D.iss[i]).some(x=>x.i===i));}",ix);go(f'doc/{j}');ok(tabs()[0][1]=='true' and 'ex' not in [x[0] for x in tabs()],'1-5 다른 거래는 요약부터 · 교환 이력이 없으면 탭 없음',tabs())
    v=ev("(()=>{const D=UI.A.D,x=RV.voidList(D,D.T-90,D.T)[0];return x&&x.i;})()");go(f'doc/{v}');ok(ev("document.querySelector('.exl .off').innerText").find('무효')>=0,'1-6 무효 뒤 다시 발권한 항공권')
    pg.emulate_media(media='print');ok(len(vis())==len(tabs()) and ev("getComputedStyle(document.querySelector('.dtabs')).display")=='none','1-7 인쇄는 모든 칸');pg.emulate_media(media='screen')
    M0=ev("UI.A.D.M0");go('close')
    for k in range(4):
        pg.click(f'#pg [data-k="cl.m"][data-v="{M0-k}"]');pg.wait_for_timeout(200);r=ev(CLO,M0-k);ok(r['bad']==[] and r['n']==r['want']>=8 and r['cards'],f'2-1 {k}달 전 마감 일정표: 기한 · 상태 · 지연 = 점검 결과',r)
    r=ev("""()=>{const r=UI.X25.closePlan(UI.A.D.M0-1).R.find(x=>x.nm==='입금 대조'),want=UI.roles().filter(r=>UI.permOf(r).settle===2);return [document.querySelector('#clPlan').innerText.includes(want.join(' · ')),want.length>0];}""");ok(all(r),'2-2 담당 역할 = 역할 · 권한의 처리 역할',r)
    go('rp-exc');r=ev(EXC);print(json.dumps(r['w']));ok(r['bad']==[],'3-1 예외 현황 = 장부 · 심사 · 판매 보고 · 마감 점검 · 예산에서 다시 계산한 값',r)
    L=ev("[...new Set([...document.querySelectorAll('#pg section a, #excK a')].map(a=>a.getAttribute('href')))]");bad=[]
    for h in L:
        ev("h=>{location.hash=h}",h);pg.wait_for_timeout(120)
        if ev("document.title").startswith('대시보드') or not ev("!!document.querySelector('#pg h1')"):bad.append(h)
    ok(len(L)>=6 and not bad,'3-2 이어지는 화면 모두 열림',bad)
    ok(ev("(()=>{location.hash='#/rp-exc';return 1;})()")==1 and ev("RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)"),'장부 검증 일치')
    ev("UI.ACT.setMe({id:RV.AGS&&UI.A.D?'w5':'w5',stay:1});0");pg.wait_for_timeout(300);go('rp-exc');ok(ev("!document.querySelector('#excK')"),'3-3 지점 사용자는 볼 수 없음');ev("UI.ACT.setMe({id:'u1',stay:1});0");pg.wait_for_timeout(300)
    for lang in ('ko','en'):
        pg.goto(URL+f'&lang={lang}#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300)
        for w in (1440,1000,390,360):
            pg.set_viewport_size({'width':w,'height':900});B=[]
            for h in [f'doc/{i}',f'doc/{v}','close','rp-exc']:
                go(h)
                for t in ([x[0] for x in tabs()] if h[:3]=='doc' else ['']):
                    if t:pg.click(f'.dtabs [data-v="{t}"]');pg.wait_for_timeout(120)
                    f=ev("""()=>{const S=['.dtabs button','.exl li','.exl li *','.exk a','.exk a *','#clPlan td','#docGl td','#docEx td'].join(),bad=[...document.querySelectorAll('#pg '+S.split(',').join(',#pg '))].filter(x=>x.getClientRects().length&&x.scrollWidth>x.clientWidth+1&&getComputedStyle(x).display!=='inline').map(x=>x.textContent.slice(0,30)),tb=[...document.querySelectorAll('.dtabs button')],r=tb.map(x=>x.getBoundingClientRect());
                      return [document.documentElement.scrollWidth<=innerWidth+1,bad.slice(0,3),!tb.length||(new Set(r.map(x=>Math.round(x.top))).size===1&&r[r.length-1].right<=innerWidth+1)];}""")
                    if not f[0] or f[1] or not f[2]:B.append([h,t,f])
                    if lang=='en' and ev("/[가-힣\\uE000-\\uF8FF]/.test(document.querySelector('#pg').innerText)"):B.append([h,t,'한국어'])
            ok(not B,f'{lang} {w}px 넘침 · 탭 한 줄'+(' · 한국어 잔존' if lang=='en' else ''),B)
    ok(not errs,'페이지 오류 없음',errs[:2]);b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
