"""SkyDesk Revenue v0.21 화면 시험 — 시각화 7 인터라인 상대사별 순액 · 8 부채 잔액 추이 · 9 예산 대비 실적
python3 tests/ui_x24_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
import os,sys,json,re
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_sync()
HERE=os.path.dirname(os.path.abspath(__file__))
ASOF=os.environ.get('ASOF','2026-12-05')
URL=_settle.url(HERE,ASOF)
fails=[]
def ok(c,m,*x):
    print(('ok  ' if c else 'FAIL'),m,json.dumps(x,ensure_ascii=False,default=str)[:500] if x and not c else '')
    if not c: fails.append(m)
# 그림의 값은 화면 모듈을 거치지 않고 장부(L.bal · L.ich) · 예산 집계에서 다시 계산해 비교
ICH="""k=>{const {D,L}=UI.A,X=L.ich.filter(x=>k==='un'?!x.paid:x.m===k),near=(a,b)=>Math.abs(a-b)<1,by={};
  for(const x of X){const r=by[x.p]=by[x.p]||{o:0,i:0};r.o+=x.out;r.i+=x.in;}
  const row=[...document.querySelectorAll('#ichChart .bfr:not(.bfh)')].map(e=>({nm:e.querySelector('.agn b').textContent,i:e.querySelector('.bfl i'),o:e.querySelector('.bfg i'),net:e.querySelector('.agv').innerText.trim()}));
  const nums=t=>+t.replace(/^.* /,'').replace(/[^\\d.−-]/g,''),bad=[];let mx=0,px=0;for(const p in by){mx=Math.max(mx,by[p].o,by[p].i);}
  for(const r of row){const p=RV.PRT.findIndex(q=>q&&q.nm===r.nm),b=by[p];if(!b){bad.push(r.nm);continue;}
    if(nums(r.o.dataset.tip)!==Math.round(b.o)||nums(r.i.dataset.tip)!==Math.round(b.i))bad.push([r.nm,r.o.dataset.tip,b.o]);
    const w=e=>e.getBoundingClientRect().width;px=Math.max(px,w(r.o),w(r.i));r.wo=w(r.o);r.wi=w(r.i);r.b=b;
    const n=b.o-b.i;if((n>=1&&!r.net.startsWith('순수취'))||(n<=-1&&!r.net.startsWith('순지급')))bad.push([r.nm,r.net,n]);}
  for(const r of row)if(r.b&&(Math.abs(r.wo-r.b.o/mx*px)>1.5||Math.abs(r.wi-r.b.i/mx*px)>1.5))bad.push([r.nm,'길이',r.wo,r.wi,r.b,px]);
  const nets=row.filter(r=>r.b).map(r=>r.b.o-r.b.i),x0=row.length?row[0].i.getBoundingClientRect().right:0;
  return {n:row.length,want:Object.keys(by).length,bad,ord:nets.every((v,i)=>!i||nets[i-1]>=v),ax:row.every(r=>Math.abs(r.i.getBoundingClientRect().right-x0)<1.5&&Math.abs(r.o.getBoundingClientRect().left-x0)<2.5),
    led:k!=='un'||(near(X.reduce((s,x)=>s+x.out,0),L.bal[RV.AI[1250]])&&near(X.reduce((s,x)=>s+x.in,0),-L.bal[RV.AI[2300]]))};}"""
LIA="""(()=>{const {D,L}=UI.A,Q=UI.X24.liabPlan(),z=Q.ms.length-1,near=(a,b)=>Math.abs(a-b)<1,bad=[];let tot=0;
  RV.ACC.forEach((a,i)=>{if(a[2]!=='부채')return;tot-=L.bal[i];const r=Q.rows.find(q=>q.code===a[0]);if(!r||!near(r.v[z],-L.bal[i]))bad.push(a[0]);});
  const f=UI.flowOf(D.M0-1),u=Q.rows.find(r=>r.code==='2100');
  const ps=[...document.querySelectorAll('#liabChart .lbm')],t=document.querySelector('#liabChart').innerText;
  // 전월 증감 = 전표 요약 표의 월중 순증감
  const m=D.M0-1,r=L.ma.get(m),dd=Q.rows.every(q=>near(q.v[z-1]-q.v[z-2],-r[RV.AI[q.code]]));
  const hs=ps.every((p,k)=>{const v=k?Q.on[k-1].v:Q.tot,h=[...p.querySelectorAll('.col i')].map(e=>e.getBoundingClientRect().height),j=v.indexOf(Math.max(...v));return h.length===4&&h.every((x,i)=>Math.abs(x-v[i]/v[j]*h[j])<2);});
  return {bad,tot:near(tot,Q.tot[z]),flow:near(f.close,u.v[z-1])&&near(f.open,u.v[z-2]),dd,hs,n:ps.length,on:Q.on.length,off:Q.off.every(q=>t.includes(q.nm)),shown:t.includes(UI.WK(tot))};})()"""
BUD="""(()=>{const {D,S,L}=UI.A,m=+UI.P.cc.m,B=RV.ccBudRep(D,S,L,m),[g1,g2]=document.querySelectorAll('#budChart>div'),rd=g=>[...g.querySelectorAll('.bur')].map(e=>({nm:e.querySelector('.agn').textContent,p:e.querySelector('.agv b').textContent,pill:(e.querySelector('.pill')||{}).textContent||'',w:e.querySelector('i').getBoundingClientRect().width,ln:e.querySelector('u').getBoundingClientRect().left+1-e.querySelector('.but').getBoundingClientRect().left,tr:e.querySelector('.but').getBoundingClientRect().width}));
  const a=rd(g1),b=rd(g2),low=r=>r.sr!=null&&r.sr<B.prog*.9,bad=[],pc=v=>(v*100).toFixed(1)+'%',by={};B.rows.forEach(r=>by[RV.ccNm(r.c)]=r);
  const ma=Math.max(1,...a.map(x=>by[x.nm].sr)),mb=Math.max(1,...b.map(x=>by[x.nm].dr));
  for(const x of a){const r=by[x.nm];if(x.p!==pc(r.sr)||(x.pill==='목표 미달')!==low(r)||Math.abs(x.w-r.sr/ma*x.tr)>3||Math.abs(x.ln-B.prog/ma*x.tr)>1.5)bad.push([x,r.sr]);}
  for(const x of b){const r=by[x.nm];if(x.p!==pc(r.dr)||x.pill!==['','주의','한도 초과'][r.st]||Math.abs(x.w-r.dr/mb*x.tr)>3||Math.abs(x.ln-1/mb*x.tr)>1.5)bad.push([x,r.dr]);}
  const nl=B.rows.filter(low).length,ns=B.rows.filter(r=>r.s>0).length,mo=(g1.innerText.match(/나머지 (\\d+)개/)||[0,0])[1];
  return {a:a.length,b:b.length,bad,low:a.filter(x=>x.pill==='목표 미달').length===nl,lim:b.length===B.rows.filter(r=>r.d>0).length,rest:a.length+(+mo)===ns,prog:B.prog,line:g1.innerText.includes(B.prog<1?'기간 진도율 '+pc(B.prog):'목표 100%')};})()"""
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());pg=cx.new_page();pg.set_default_timeout(60000);errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.evaluate("localStorage.clear()");pg.goto(URL+'#/st-ich');pg.reload();pg.wait_for_selector('#ichChart')
    ev=lambda js,*a:pg.evaluate(js,*a)
    def go(h):ev("h=>{location.hash='#/'+h}",h);pg.wait_for_timeout(350)
    M0=ev("UI.A.D.M0")
    # ── 7 ──
    r=ev(ICH,'un');ok(r['n']==r['want']>0 and r['bad']==[] and r['led'],'7-1 미정산 전체: 항공사별 청구 · 피청구 · 순액 · 막대 길이, 합계 = 장부 타사 정산 미수금 · 미지급금',r)
    ok(r['ord'] and r['ax'],'7-2 순액이 큰 순서 · 가운데 선에서 양쪽으로',r)
    for k in range(1,4):
        pg.click(f'#ichChart [data-k="ich.m"][data-v="{M0-k}"]');pg.wait_for_timeout(250);r=ev(ICH,M0-k)
        ok(r['n']==r['want'] and r['bad']==[] and r['ord'],f'7-3 {k}달 전 탑승분 = 표의 같은 달',r)
    t=ev("""()=>{const L=UI.A.L,u=L.ich.filter(x=>!x.paid),d=Math.min(...u.map(x=>x.day));UI.P.ich.m='un';UI.render();const s=document.querySelector('#ichChart').innerText,n=u.filter(x=>x.day===d).reduce((s,x)=>s+x.net,0);return [s.includes('다음 정산일 '+UI.md(d)),s.includes((n>=0?'순수취 ':'순지급 ')+UI.WK(Math.abs(n)))];}""")
    ok(all(t),'7-4 다음 정산일과 그날의 순액',t)
    ok(ev("document.querySelectorAll('#pg #ichChart').length")==1 and ev("(()=>{location.hash='#/st-rec';return 0;})()")==0,'7-5 타사 정산에 한 번만');pg.wait_for_timeout(300);ok(ev("!document.querySelector('#ichChart')"),'7-6 입금 대조 화면에는 없음')
    # 순지급인 항공사(가상 자료 흉내)도 순지급으로
    r=ev("""()=>{const L=UI.A.L,x=L.ich.filter(x=>!x.paid),o=x.map(q=>[q.out,q.net]);x.forEach(q=>{q.out=0;q.net=-q.in;});const h=UI.X24.ichChart();x.forEach((q,i)=>{[q.out,q.net]=o[i];});return [(h.match(/순지급/g)||[]).length,/순수취/.test(h)];}""")
    ok(r[0]>=4 and not r[1],'7-7 청구액보다 피청구액이 크면 순지급',r)
    # ── 8 ──
    go('ac-gl');r=ev(LIA);ok(r['bad']==[] and r['tot'] and r['shown'],'8-1 현재 막대 = 장부의 부채 계정 잔액 · 합계',r)
    ok(r['flow'] and r['dd'],'8-2 월말 잔액 = 선수금 현황의 월말 잔액, 증감 = 전표 요약의 월중 순증감',r)
    ok(r['hs'] and r['n']==r['on']+1 and r['off'],'8-3 칸마다 네 달 막대 · 잔액 없는 계정은 이름만',r)
    pg.click(f'#pg [data-k="cl.m"][data-v="{M0-2}"]');pg.wait_for_timeout(250);ok(ev(LIA)['tot'],'8-4 달을 바꿔도 그대로')
    # ── 9 ──
    go('rp-cc');ev("UI.P.cc.v='bud';UI.P.cc.m=UI.A.D.M0-1;UI.render();0");pg.wait_for_timeout(250)
    for k in range(0,4):
        pg.click(f'#pg [data-k="cc.m"][data-v="{M0-k}"]');pg.wait_for_timeout(250);r=ev(BUD)
        ok(r['bad']==[] and r['low'] and r['lim'] and r['rest'] and r['line'] and r['a']>0 and r['b']>0,f'9-1 {k}달 전: 달성률 · 사용률 · 세로선 · 미달/주의/초과 표시 = 집계',r)
    r=ev("""()=>{UI.P.cc.m=UI.A.D.M0-1;const B=RV.ccBudRep(UI.A.D,UI.A.S,UI.A.L,UI.A.D.M0-1),x=B.rows.find(r=>r.d>0);x.disc=x.d*4;x.dr=4;x.st=2;const h=UI.X24.budChart(B),e=document.createElement('div');e.innerHTML=h;const g=e.querySelectorAll('.g2>div')[1]||e.querySelectorAll('#budChart>div')[1];return [g.querySelector('.bur .pill').textContent,g.querySelector('.bur i').className,g.querySelector('.bur i').style.width,g.querySelector('.bur u').style.left];}""")
    ok(r[0]=='한도 초과' and r[1]=='ov' and r[2] in('100%','100.00%') and r[3].startswith('25'),'9-2 한도를 넘으면 막대가 100% 선을 지나감',r)
    ev("UI.P.cc.v='amt';UI.render();0");ok(ev("!document.querySelector('#budChart')"),'9-3 다른 보기에는 없음')
    ok(ev("RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)"),'장부 검증 일치(그리기만 함)')
    # ── 폭 · 영어 ──
    FIT="s=>{const e=document.querySelector(s),R=e.getBoundingClientRect(),bad=[];for(const x of e.querySelectorAll('*')){const r=x.getBoundingClientRect();if(r.width&&(r.right>R.right+1.5||r.left<R.left-1.5))bad.push(x.className||x.tagName);}const T=[...e.querySelectorAll('.agk b,.agk small,.bfr .agn,.bfr em,.bfr .agv,.lbm h4,.lbm p,.bur .agn,.bur .agv')].map(x=>[x.scrollWidth>x.clientWidth+1&&getComputedStyle(x).display!=='inline'&&x.clientWidth>0,x.textContent.slice(0,40)]).filter(x=>x[0]);return [document.documentElement.scrollWidth<=window.innerWidth+1,bad.slice(0,4),T.slice(0,4)];}"
    for lang in ('ko','en'):
        pg.goto(URL+f'&lang={lang}#/dash');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300);ev("UI.i18nMiss&&UI.i18nMiss.clear&&UI.i18nMiss.clear();0")
        for w in (1440,1024,900,390,360):
            pg.set_viewport_size({'width':w,'height':900});B=[]
            for h,s in (('st-ich','#ichChart'),('ac-gl','#liabChart'),('rp-cc','#budChart')):
                go(h)
                if h=='rp-cc':ev("UI.P.cc.v='bud';UI.P.cc.m=UI.A.D.M0-1;UI.render();0");pg.wait_for_timeout(200)
                f=ev(FIT,s)
                if not f[0] or f[1] or f[2]:B.append([h,f])
                if lang=='en' and ev("s=>/[가-힣\\uE000-\\uF8FF]/.test(document.querySelector(s).innerText+[...document.querySelectorAll(s+' [data-tip]')].map(e=>UI.tr(e.dataset.tip)).join())",s):B.append([h,'한국어'])
            ok(not B,f'{lang} {w}px 넘침 · 잘림'+(' · 한국어' if lang=='en' else '')+' 없음',B)
    ok(not errs,'페이지 오류 없음',errs[:2]);b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
