"""SkyDesk Revenue v0.14.0 화면 시험 — 대결 · 전결 · 복수 계좌 입력 · 기준 정보 변경 · 승인 번호 2단계 결재선
python3 tests/ui_x14_test.py  (dist/index.html 사용)"""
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
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1')
    pg.evaluate("localStorage.clear()");pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1')
    ev=lambda js:pg.evaluate(js)
    def me(u):ev(f"UI.ACT.setMe({{id:'{u}'}});0");pg.wait_for_timeout(150)
    def go(h):ev(f"location.hash='#/{h}'");pg.wait_for_timeout(350)
    T=ev("UI.A.D.T");NRT=ev("RV.AG.findIndex(a=>a.id==='BR-NRT')")
    # 1) 대결 등록 → 대결자 결재
    sub=ev("(()=>{const {D,L}=UI.A;const o=RV.dsrOpen(D,L).find(x=>x.st==='sub'&&RV.dsrAccts(x.ag).length===1);return o?[o.ag,o.day]:null})()")
    ok(sub is not None,'결재 대기 보고 있음')
    ag,day=sub
    oth=ev(f"RV.AGS.BRL.find(a=>a!=={ag})")
    me(f'm{ag}');go('dsr-apv')
    ok(pg.locator('#dlF').count()==1,'부서장 결재함에 부재 · 대결 등록 양식')
    pg.select_option('#dlF select[name=to]',f'm{oth}');pg.click('#dlF button[type=submit]');pg.wait_for_timeout(300)
    ok(ev(f"UI.A.S.dl[{ag}]&&UI.A.S.dl[{ag}].to")==f'm{oth}','대결 등록 저장')
    me(f'm{oth}');go('dsr-apv')
    txt=pg.inner_text('#pg');ok('대결 결재 대기' in txt and '대결 지정' in txt,'대결자 결재함에 대결 결재 대기 · 알림')
    go(f'dsr/{ag}-{day}');ok(pg.locator('#dsrM').count()==1,'대결자가 다른 부서 결재 대기 보고 열람 · 결재 양식')
    pg.click('#dsrM button[value=approve]');pg.wait_for_timeout(400)
    st=ev(f"(()=>{{const o=UI.A.L.dsr({ag},{day});const s=o.steps.find(x=>x.a==='approve');return [o.st,s&&s.u,s&&s.dl]}})()")
    ok(st==['rcv',f'm{oth}',f'm{ag}'],'대결 결재 → 본사 접수 · 원 결재자 기록 '+json.dumps(st))
    go(f'dsr/{ag}-{day}');ok('다른 부서의 판매 보고는 조회할 수 없습니다' in pg.inner_text('#pg'),'결재 뒤에는 대결자 열람 불가(결재 대기 보고만)')
    # 2) 전결 기준
    me('u1');go('dsr-chk');ok(pg.locator('#dgF').count()==1,'수입관리 팀장 — 전결 기준 양식')
    pg.select_option('#dgF select[name=on]','1');pg.fill('#dgF input[name=lim]','5000000');pg.click('#dgF button[type=submit]');pg.wait_for_timeout(300)
    ok(ev("JSON.stringify(UI.A.S.cfg.dsrDg)")=='{"on":1,"lim":5000000}','전결 기준 저장')
    me('u2');go('dsr-chk');ok(pg.locator('#dgF').count()==0,'심사 담당은 전결 기준 변경 불가(조회만)')
    me('u1');go('dsr-chk');pg.select_option('#dgF select[name=on]','0');pg.click('#dgF button[type=submit]');pg.wait_for_timeout(300)
    # 3) 복수 계좌 입력(도쿄지점)
    o=ev(f"(()=>{{const {{D,L}}=UI.A;const o=RV.dsrOpen(D,L).find(x=>x.ag==={NRT}&&['none','draft','ret'].includes(x.st)&&x.cashL>0);return o?o.day:null}})()")
    if o:
        me(f'w{NRT}');go(f'dsr/{NRT}-{o}')
        ok(pg.locator('#dsrF input[name=dep2]').count()==1,'도쿄지점 작성 양식에 보조 계좌 입금액')
        pg.click('button[data-act=dsrFill]');v=pg.input_value('#dsrF input[name=dep2]');ok(v!='' ,'시스템 금액 입력이 계좌별 금액도 채움 '+v)
        pg.fill('#dsrF input[name=dep2]','99999999');pg.click('#dsrF button[value=save]');pg.wait_for_timeout(300)
        ok('입금액 이하로 입력' in pg.inner_text('#pg') and not ev(f"UI.A.S.dsr['{NRT}|{o}']"),'보조 계좌 금액이 입금액보다 크면 저장 거부')
        pg.click('button[data-act=dsrFill]');pg.click('#dsrF button[value=save]');pg.wait_for_timeout(300)
        r=ev(f"JSON.stringify((UI.A.S.dsr['{NRT}|{o}']||{{}}).rep||null)");ok('"deps"' in r,'임시 저장에 계좌별 금액 '+r[:80])
    else: ok(True,'도쿄지점 작성 대상 없음(건너뜀)')
    # 4) 기준 정보 변경
    me('u9');go('ru-mst');ok(pg.locator('#mstF').count()==1,'운임 담당 — 기준 운임 변경 기안 양식')
    nv=ev('Math.round(RV.ROUTES[0].base*1.1/100)*100');pg.fill('#mstF input[name=val]',str(nv));pg.fill('#mstF input[name=why]','시험 조정');pg.click('#mstF button[type=submit]');pg.wait_for_timeout(300)
    rq=ev("Object.keys(UI.A.S.mst.req)");ok(len(rq)==1,'변경 기안 상신 '+json.dumps(rq))
    if pg.locator('#mstF .ferr:not([hidden])').count():print('  err',pg.inner_text('#mstF .ferr'))
    me('u10');go('ru-mst');pg.click('button[data-act=mstOk]');pg.wait_for_timeout(300)
    ok(ev("Object.values(UI.A.S.mst.req)[0].st")=='ok','영업 팀장 결재')
    ok(f'{nv:,}원' in pg.inner_text('#pg'),'현재 값 표에 다음 변경 표시')
    # 5) 승인 번호 2단계
    me('u9')
    r=ev("""(()=>{const x={ty:'PR',nm:'시험2',cls:'Y',conts:'',rt:'',ag:'',agt:'',from:RV.dstr(UI.A.D.T),to:RV.dstr(UI.A.D.T+30),fb:'P',pct:'40',max:'',emb:'',cc:'',dept:'',by:'',day:''};let o;UI.act('t',S=>{o=RV.authSubmit(UI.A.D,S,x,'u9','시험',{over:0});});return o})()""")
    ok(r['line']==2,'할인 60% 기안 → 2단계 결재선')
    me('u10');go('ru-areq');card=pg.locator('.card2.rq',has_text=r['id']).first
    ok('결재선 2단계' in card.inner_text(),'카드에 결재선 표시')
    card.locator('button[data-act=anApv]').click();pg.wait_for_timeout(300)
    q=ev(f"RV.authReqs(UI.A.D,UI.A.S).find(x=>x.rid==='{r['rid']}')");ok(q['st']=='sub' and q['a1']['u']=='u10','영업 팀장 1단계 결재 → 본부장 대기')
    go('ru-areq');card=pg.locator('.card2.rq',has_text=r['id']).first;ok(card.locator('button[data-act=anApv]').count()==0,'1단계 결재자는 2단계 결재 단추 없음')
    me('u11');go('ru-areq');card=pg.locator('.card2.rq',has_text=r['id']).first;card.locator('button[data-act=anApv]').click();pg.wait_for_timeout(400)
    q=ev(f"RV.authReqs(UI.A.D,UI.A.S).find(x=>x.rid==='{r['rid']}')");ok(q['st']=='apv' and q['aby']=='u11','본부장 2단계 결재 → 등록')
    # 휴대폰 폭
    pg.set_viewport_size({'width':390,'height':844})
    for h in ['ru-mst','dsr-chk']:
        me('u1');go(h);ok(not ev("document.documentElement.scrollWidth>innerWidth"),f'휴대폰 {h} 가로 넘침 없음')
    ok(not errs,'스크립트 오류 없음 '+json.dumps(errs[:3],ensure_ascii=False))
    b.close()
print('PASS' if not fails else 'FAIL %d'%len(fails))
sys.exit(1 if fails else 0)
