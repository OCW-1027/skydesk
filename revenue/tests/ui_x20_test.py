"""SkyDesk Revenue v0.20 화면 시험 — 시각화 6: ADM 회수 흐름(심사 › ADM 관리)
python3 tests/ui_x20_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
import os,sys,json
from playwright.sync_api import sync_playwright
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_sync()   # 고정 대기 앞에 저장 확정을 기다림(R45-07)
HERE=os.path.dirname(os.path.abspath(__file__))
ASOF=os.environ.get('ASOF','2026-12-05')
URL='file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))+'?asof='+ASOF
fails=[]
def ok(c,m):
    print(('ok  ' if c else 'FAIL'),m)
    if not c: fails.append(m)
VERI="RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)"
CHK="""(()=>{const P=UI.X20.admPlan(),t=P.tot,fs=UI.liveFs().filter(f=>f.liable==='ADM'),sum=k=>fs.filter(f=>k.includes(UI.fst(f).st)).reduce((s,f)=>s+f.amt+f.fee,0);
  const near=(a,b)=>Math.abs(a-b)<1,ar=UI.A.L.adm.ar;
  const parts=['done','open','wd','new','hold','skip'].reduce((s,k)=>s+t[k].a,0);
  const mon=P.ms.map(m=>P.mon.get(m)),inM=fs.filter(f=>P.ms.includes(RV.ymOf(f.day))).reduce((s,f)=>s+f.amt+f.fee,0),monS=mon.reduce((s,r)=>s+r.done+r.open+r.wd+r.new+r.hold+r.skip,0);
  const sec=document.querySelector('#admFlow'),txt=sec?sec.innerText:'';
  return {sec:!!sec,all:near(t.all.a,parts),iss:near(t.iss.a,sum(['issued','disputed','upheld','done','withdrawn'])),keep:near(t.keep.a,t.iss.a-t.wd.a),done:near(t.done.a,sum(['done'])),
    ar:near(t.open.a,ar),mon:near(monS,inM),rate:t.keep.a>0?t.done.a/t.keep.a:0,shown:txt.includes((t.keep.a>0?(t.done.a/t.keep.a*100).toFixed(1):'—')+'%'),n:fs.length,
    bars:sec?sec.querySelectorAll('.agb i').length:0,ord:t.all.a>=t.iss.a&&t.iss.a>=t.keep.a&&t.keep.a>=t.done.a};})()"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');pg.evaluate("localStorage.clear()");pg.goto(URL+'#/au-adm');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(400)
    ev=lambda js,*a:pg.evaluate(js,*a)
    def go(h):ev(f"location.hash='#/{h}'");pg.wait_for_timeout(350)
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,20))(__import__('re').search(r'SkyDesk Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.20 이후')
    r=ev(CHK);print(json.dumps(r))
    ok(r['sec'] and r['n']>0 and r['bars']>=4,'1-1 ADM 관리에 회수 흐름(깔때기 · 월별 막대)')
    ok(r['all'] and r['iss'] and r['keep'] and r['done'] and r['ord'],'1-2 단계 금액이 상태별 합계와 같고 깔때기 순서(적발 ≥ 발행 ≥ 유지 ≥ 수금)')
    ok(r['ar'],'1-3 미회수 ADM = 장부 ADM 미수금')
    ok(r['mon'],'1-4 월별 막대 합계 = 최근 네 달 적발 금액')
    ok(r['shown'],'1-5 회수율 표시 = 수금 완료 ÷ 청구 유지')
    go('au-new');ok(not ev("!!document.querySelector('#admFlow')"),'1-6 다른 심사 탭(처리 대기)에는 표시하지 않음')
    # R39-10: 처리 대기 → 보류로 바꾸면 월별 막대의 두 구간 사이로 금액이 옮겨감
    r=ev("""(()=>{const fs=UI.liveFs().filter(f=>f.liable==='ADM'&&UI.fst(f).st==='new'&&UI.X20.admPlan().ms.includes(RV.ymOf(f.day)));const f=fs[0];if(!f)return null;const m=RV.ymOf(f.day),v=f.amt+f.fee,b=UI.X20.admPlan().mon.get(m);
      UI.act('R39-10 보류',S=>RV.admSet(UI.A.D,S,f,'hold'));const a=UI.X20.admPlan().mon.get(m);return {v,dn:b.new-a.new,dh:a.hold-b.hold,leg:document.querySelector('#admFlow')?1:0};})()""")
    go('au-adm');t=ev("document.querySelector('#admFlow .lgd').innerText")
    ok(r and abs(r['dn']-r['v'])<1 and abs(r['dh']-r['v'])<1 and '처리 대기' in t and '보류' in t,'R39-10 처리 대기 → 보류 전환 시 월별 두 구간 사이로 금액 이동 · 범례 따로 '+json.dumps(r))
    ok(ev(CHK)['ar'] and ev(VERI),'R39-10 전환 뒤에도 장부와 같음')
    # 2) 처리하면 따라 바뀜 — 처리 대기 ADM 일괄 발행 → 발행 증가, 수금은 그대로, 장부와 계속 같음
    a0=ev("UI.X20.admPlan().tot.iss.a");d0=ev("UI.X20.admPlan().tot.done.a")
    ev("UI.ACT.setMe({id:UI.pick('audit').id});0");pg.wait_for_timeout(200);go('au-new')
    n=ev("document.querySelectorAll('[data-act=admAll]').length")
    if n:
        pg.click('[data-act=admAll]');pg.wait_for_timeout(800)
    go('au-adm');r2=ev(CHK)
    ok(n>0 and ev("UI.X20.admPlan().tot.iss.a")>a0 and abs(ev("UI.X20.admPlan().tot.done.a")-d0)<1 and r2['ar'] and r2['iss'],'2-1 일괄 발행 뒤에도 장부와 같음(발행 ≥ 이전 · 수금 그대로)')
    ok(ev("RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)"),'2-2 장부 검증 일치')
    # 3) 휴대폰 폭 · 영어
    pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(300)
    ok(ev("(()=>{const s=document.querySelector('#admFlow');return s&&s.scrollWidth<=s.clientWidth+1&&document.documentElement.scrollWidth<=window.innerWidth+1;})()"),'3-1 390px 가로 넘침 없음')
    pg.set_viewport_size({'width':1440,'height':900})
    pg.goto(URL+'&lang=en#/au-adm');pg.wait_for_selector('#pg h1');pg.wait_for_timeout(600)
    t=ev("document.querySelector('#admFlow').innerText")
    ok('ADM recovery flow' in t and 'Recovery rate' in t and not ev("/[가-힣]/.test(document.querySelector('#admFlow').innerText)"),'3-2 영어 '+t[:120].replace('\n',' / '))
    ok(not errs,'페이지 오류 없음'+(' — '+str(errs[:2]) if errs else ''))
    b.close()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
