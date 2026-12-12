"""SkyDesk Revenue v0.17 화면 시험 — 선수금 증감 폭포(선수금과 수익) · 매출채권 연령 막대(매출채권 연령 분석)
python3 tests/ui_x17_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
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
HAN="""(sel)=>[...document.querySelectorAll(sel)].flatMap(r=>[r,...r.querySelectorAll('*')]).map(e=>[...e.childNodes].filter(n=>n.nodeType===3&&/[가-힣]/.test(n.textContent)).map(n=>n.textContent)).flat().concat([...document.querySelectorAll(sel)].flatMap(r=>[...r.querySelectorAll('[data-tip],[aria-label]')]).map(e=>(e.dataset.tip||'')+(e.getAttribute('aria-label')||'')).filter(x=>/[가-힣]/.test(x)))"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.evaluate("localStorage.clear()");pg.goto(URL+'#/ac-un');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
    ev=lambda js,*a:pg.evaluate(js,*a)
    def go(h):ev(f"location.hash='#/{h}'");pg.wait_for_timeout(350)
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,17))(__import__('re').search(r'SkyDesk Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.17 이후')
    # 1) 선수금 증감 폭포 — 네 달 모두
    ms=ev("(()=>{const m0=UI.A.D.M0;return [m0-3,m0-2,m0-1,m0];})()")
    for m in ms:
        ev(f"UI.P.flowM={m};UI.render();0");pg.wait_for_timeout(250)
        r=ev("""(()=>{const m=UI.P.flowM,f=UI.flowOf(m),{st}=UI.X17.fallSteps(m),bars=[...document.querySelectorAll('.wf .wfb')],H=document.querySelector('.wfp').getBoundingClientRect();
          const run=f.open+f.sold-f.fl-f.oal-f.rf-f.ex,tips=bars.map(b=>b.dataset.tip);
          const tr=[...document.querySelectorAll('section')].find(s=>/월별 선수금 증감|Monthly unearned/.test(s.innerText)),row=[...tr.querySelectorAll('tbody tr')].find(x=>new RegExp('^'+UI.ymK(m)).test(x.querySelector('td').innerText.trim()));      // 「2월」이 「12월」에 걸리지 않게
          const cells=row?[...row.querySelectorAll('td')].map(td=>td.innerText.replace(/\u2212/g,'-').replace(/[^0-9-]/g,'')):[];
          const want=[f.open,f.sold,f.fl,f.oal,f.rf,f.ex,f.close].map(v=>String(Math.round(v)));
          const top=b=>H.bottom-b.getBoundingClientRect().top,bot=b=>H.bottom-b.getBoundingClientRect().bottom;
          const lastOk=Math.abs(top(bars[6])-top(bars[0])*(f.close/f.open))<2,firstBot=Math.abs(bot(bars[0]))<1.5&&Math.abs(bot(bars[6]))<1.5;
          return {n:bars.length,eq:Math.abs(run-f.close)<1,tbl:JSON.stringify(cells.slice(1))===JSON.stringify(want),cells:cells.slice(1),want,lastOk,firstBot,lab:st[6][0]};})()""")
        ok(r['n']==7 and r['eq'],f"{m} 폭포 7단계 · 월초 + 판매 − 탑승 − 타사 − 환불 − 만료 = 월말")
        ok(r['tbl'],f"{m} 폭포 값 = 표의 같은 달 줄"+('' if r['tbl'] else f" {r['cells']} vs {r['want']}"))
        ok(r['firstBot'] and r['lastOk'],f"{m} 잔액 막대는 0부터, 높이 비례")
        ok(r['lab']==('현재 잔액' if m==ms[-1] else '월말 잔액'),f"{m} 마지막 막대 이름 {r['lab']}")
    # 2) 매출채권 연령
    go('st-age')
    r=ev("""(()=>{const {D,L}=UI.A,T0=D.T,t=[0,0,0,0],by={};for(const b of L.batches){const v=RV.arOf(b);if(!v)continue;const d=T0-b.due,k=d<=0?0:d<=7?1:d<=30?2:3;t[k]+=v;/* R35-01: 구간 = 기준일 − 입금 예정일 */by[b.e]=by[b.e]||[0,0,0,0];by[b.e][k]+=v;}
      const P=UI.X17.agePlan(),rows=[...document.querySelectorAll('.agg .agr')],tb=[...document.querySelectorAll('#pg table')].pop(),cells=[...tb.querySelectorAll('tbody td')].map(td=>+td.innerText.replace(/\u2212/g,'-').replace(/[^0-9-]/g,''));      // 표의 음수는 − (U+2212)
      const sorted=P.list.every((x,i)=>i===0||P.list[i-1].od>x.od||(P.list[i-1].od===x.od&&P.list[i-1].sum>=x.sum));
      const rowOk=P.list.every(x=>x.by.every((v,k)=>Math.abs(v-by[x.e][k])<1));
      const names=rows.map(x=>x.querySelector('.agn').textContent),nmOk=P.list.every((x,i)=>names[i]===RV.ENT[x.e].nm);
      const k=document.querySelector('.agk').innerText;
      return {t,pt:P.tot,cells,sorted,rowOk,nmOk,nr:rows.length,np:P.list.length,od:P.od,sum:P.sum,k};})()""")
    ok(all(abs(a-b)<1 for a,b in zip(r['t'],r['pt'])),'구간별 합계 = 장부 회차에서 따로 더한 값')
    ok(all(abs(round(a)-c)<=1 for a,c in zip(r['pt']+[sum(r['pt'])],r['cells'])),'구간별 합계 = 아래 표')
    ok(r['rowOk'] and r['nmOk'] and r['nr']==r['np'],f"정산처 {r['np']}곳 줄별 금액 · 이름")
    ok(r['sorted'],'입금 예정일 경과 금액이 큰 순서')
    ok(abs(r['od']-(r['t'][1]+r['t'][2]+r['t'][3]))<1,'요약 「입금 예정일 경과」 = 경과 구간 합')
    ok(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")==0,'1440px 가로 이동줄 없음')
    for w in [1024,900,390]:
        pg.set_viewport_size({'width':w,'height':900})
        for h in ['ac-un','st-age']:
            go(h);ok(ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=0,f'{w}px {h} 가로 이동줄 없음')
    pg.set_viewport_size({'width':1440,'height':900})
    # 3) 영어
    for h,sel in [('ac-un','.wf'),('st-age','.agk, .agg, .agl')]:
        for m in ms:
            pg.goto(URL+'&lang=en#/'+h);pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300)
            if h=='ac-un':ev(f"UI.P.flowM={m};UI.render();0");pg.wait_for_timeout(300)
            han=pg.evaluate(HAN,sel)
            ok(not han,f'영어 {h}{" "+str(m) if h=="ac-un" else ""} 한국어 없음'+(' — '+str(han[:3]) if han else ''))
            if h!='ac-un':break
    # 4) 35차 반영(v0.17.1)
    pg.set_viewport_size({'width':1440,'height':900});pg.goto(URL+'#/st-age');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300)
    for kind,sgn in [('short',-1),('over',1)]:
        r=ev("""(k)=>{const {D,L}=UI.A,T0=D.T,b=L.batches.find(x=>x.st==='wait'&&x.due>T0&&x.amt>1e5&&!x.res);if(!b)return null;
          const o={st:b.st,diff:b.diff,dep:b.dep},x=Math.round(b.amt*0.01);b.st=k[0];b.diff=k[1]*x;b.dep=b.amt+b.diff;const v=RV.arOf(b),P=UI.X17.agePlan();UI.render();
          const tb=[...document.querySelectorAll('#pg table')].pop(),c0=+[...tb.querySelectorAll('tbody td')][0].innerText.replace(/−/g,'-').replace(/[^0-9-]/g,'');
          Object.assign(b,o);const P2=UI.X17.agePlan();UI.render();return {v,d:b.due-T0,t0:P.tot[0],base0:P2.tot[0],t1:P.tot[1],base1:P2.tot[1],c0};}""",[kind,sgn])
        if not r:ok(True,f'R35-01 {kind} 대상 회차 없음');continue
        ok(abs(r['t1']-r['base1'])<1 and abs(round(r['t0'])-r['c0'])<=1,f"R35-01 예정일 {r['d']}일 전 {'부족' if kind=='short' else '초과'} 입금(매출채권 {r['v']:,.0f}) — 미도래에 남고 표와 같음, 7일 이내 변화 없음")
    for lang in ['ko','en']:
        for asof in [ASOF]:
            pg.set_viewport_size({'width':390,'height':900});pg.goto(URL+'&lang='+lang+'#/ac-un');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300)
            for m in ms:
                ev(f"UI.P.flowM={m};UI.render();0");pg.wait_for_timeout(250)
                r=ev("""(()=>{const W=document.querySelector('.wf').getBoundingClientRect(),vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
                  const li=[...document.querySelectorAll('.wfli li')].filter(vis),out=[...document.querySelectorAll('.wf *')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.left<W.left-1||r.right>W.right+1;}).length;
                  const clip=li.filter(e=>[...e.children].some(c=>c.scrollWidth>c.clientWidth+1)).length;
                  const ov=(a)=>{let n=0;for(let i=1;i<a.length;i++){const p=a[i-1].getBoundingClientRect(),q=a[i].getBoundingClientRect();if(q.left<p.right-0.5&&q.top<p.bottom-0.5&&q.bottom>p.top+0.5)n++;}return n;};
                  const lv=li.map(e=>e.getBoundingClientRect()),lov=lv.filter((r,i)=>i&&r.top<lv[i-1].bottom-0.5).length;
                  return {n:li.length,out,clip,ov:ov([...document.querySelectorAll('.wfx .wfn')].filter(vis))+lov,amts:[...document.querySelectorAll('.wfc b')].filter(vis).length};})()""")
                ok(r['n']==7 and r['out']==0 and r['clip']==0 and r['ov']==0 and r['amts']==0,f"R35-02 390px {lang} {m}월 폭포 금액 목록 7줄 · 잘림 · 겹침 · 넘침 없음 {r}")
    for w in [861,1024]:
        pg.set_viewport_size({'width':w,'height':900});pg.goto(URL+'&lang=en#/ac-un');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(300)
        for m in ms:
            ev(f"UI.P.flowM={m};UI.render();0");pg.wait_for_timeout(200)
            n=ev("""(()=>{const a=[...document.querySelectorAll('.wfc b')];let n=0;for(let i=1;i<a.length;i++){const p=a[i-1].getBoundingClientRect(),q=a[i].getBoundingClientRect();if(q.left<p.right-0.5&&q.top<p.bottom&&q.bottom>p.top)n++;}const x=[...document.querySelectorAll('.wfx .wfnm')];for(let i=1;i<x.length;i++){const p=x[i-1].getBoundingClientRect(),q=x[i].getBoundingClientRect();if(q.left<p.right-0.5&&q.top<p.bottom&&q.bottom>p.top)n++;}return n;})()""")
            ok(n==0,f'{w}px 영어 {m}월 막대 위 금액 · 이름 겹침 없음')
    pg.set_viewport_size({'width':1440,'height':900})
    ok(not errs,'페이지 오류 없음'+(' — '+str(errs[:2]) if errs else ''))
    b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
