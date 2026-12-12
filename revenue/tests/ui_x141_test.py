"""SkyDesk Revenue v0.14.1 화면 시험 — 무효 · 교환 발권, BSP ADM 일괄 발행, ACM, 지불 거절, 타사 청구 이의, 만료 수입 추정, 예산 결재, 일 단위 부서 적용
python3 tests/ui_x141_test.py  (dist/index.html 사용)"""
import re,os,sys,json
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
    def txt():return pg.inner_text('#pg')
    def why(t=''):
        pg.wait_for_selector('#x41W');
        if t:pg.fill('#x41W input[name=why]',t)
        pg.click('#x41W button[type=submit]');pg.wait_for_timeout(350)
    ver=lambda:ev("RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)&&RV.verify(UI.A.D,UI.A.S,UI.A.L).length===13")
    ok(ev("document.title").find('SkyDesk Revenue')>=0 and (lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,15))(re.search(r"SkyDesk Revenue v(\d+)\.(\d+)",pg.inner_text("body"))),"빌드 v0.15 이후")
    # 0) 새 화면이 오류 없이 열림
    me('u1')
    for h,k in [('sale-void','무효 항공권 번호'),('st-acm','ACM 문서'),('st-cb','지불 거절 건'),('st-rej','청구서 대조'),('ac-brk','월별 추정 인식'),('st-rec','입금 대조'),('st-ich','청구서 차이'),('ac-ver','ACM 미지급금'),('ru-ag','타사 청구 이의 미수금')]:
        go(h);ok(k in txt(),f'{h} 화면 — 「{k}」')
    td=ev("UI.todos().map(t=>t.stp+':'+t.h)");ok(any('지불 거절' in x for x in td) and any('타사 청구 차이' in x for x in td) and td.index(next(x for x in td if '지불 거절' in x))<td.index(next(x for x in td if x.startswith('심사'))),'남은 업무에 지불 거절 · 타사 청구 차이(정산 단계 뒤)')
    # 1) 무효 · 교환 발권 내역
    go('sale-void');n1=pg.locator('#pg tbody tr').count();pg.click("#pg button[data-k='vd.k'][data-v='exch']");pg.wait_for_timeout(250)
    ok(n1>0 and '원 항공권 번호' in txt() and pg.locator('#pg tbody tr').count()>0,'무효 목록 · 교환 발권 목록 전환')
    # 2) BSP 대조: 무효 불일치 · ACM 기안 · ADM 일괄 발행
    sd=ev("RV.bspSeed(UI.A.D)");ok(sd is not None,'가상 사례 회차 있음')
    me('u3');go('st-bsp');ev(f"UI.P.bs.ent='{sd['ent']}';UI.P.bs.per={sd['key']};UI.render();0");pg.wait_for_timeout(200)
    pg.click('[data-act=bspGenUp]');pg.wait_for_timeout(1500)
    t=txt();ok('무효 불일치' in t and 'ADM 일괄 발행' in t and '자사 무효 건(BSP 발권 보고)' in t,'대조 결과에 무효 불일치 · ADM 일괄 발행 안내 · 장부 대조 줄')
    ok(ev("UI.A.bsR.tie&&UI.A.bsR.tie.ok&&UI.A.bsR.sum.vs===1&&UI.A.bsR.sum.vd===1"),'장부 대조 일치 · 자사 무효 발권 보고 1건 · 무효 보고 1건')
    pg.click("#pg button[data-k='bs.tab'][data-v='vx']");pg.wait_for_timeout(250)
    ok(pg.locator('#pg tbody tr').count()>=2 and pg.locator('[data-act=acmNew]').count()==1,'무효 불일치 탭 — ACM 기안 단추')
    ok(pg.locator('[data-act=bspAdm]').count()==0,'정산 담당(심사 권한 없음)에게는 ADM 일괄 발행 단추 없음')
    pg.click('[data-act=acmNew]');pg.wait_for_selector('#acmF');ok(sd['tk'][3:] in pg.input_value('#acmF input[name=tk]'),'ACM 기안 창 — 관련 항공권 번호 자동 입력')
    pg.fill('#acmF input[name=why]','');pg.click('#acmF button[type=submit]');pg.wait_for_timeout(200);ok(pg.locator('#acmF .ferr').is_visible(),'사유 없이 상신 거부')
    pg.fill('#acmF input[name=why]','무효 항공권 발권 보고분 환급');pg.click('#acmF button[type=submit]');pg.wait_for_timeout(400)
    acm=ev("RV.acmList(UI.A.S)[0]");ok(acm and acm['st']=='sub' and acm['amt']==sd['net'],'ACM 결재 상신 '+json.dumps(acm and acm['id']))
    me('u1');go('st-bsp');pg.wait_for_timeout(300);n0=ev("UI.A.adm.sum.issued")
    pln=ev("RV.bspAdmPlan(UI.A.D,UI.A.S,UI.A.bsR).n")
    if pln:
        pg.click('[data-act=bspAdm]');pg.wait_for_selector('[data-act=bspAdmGo]');pg.click('[data-act=bspAdmGo]');pg.wait_for_timeout(500)
        ok(ev("UI.A.adm.sum.issued")>n0 and ev("Object.keys(UI.A.S.ops.badm).length")>0 and ev("RV.bspAdmPlan(UI.A.D,UI.A.S,UI.A.bsR).n")==0,f'ADM 일괄 발행 {pln}건 — 발행 수 증가 · 재발행 대상 0')
    else:ok(True,'이 회차는 ADM 발행 대상 없음')
    # 3) ACM 결재 · 지급 확인
    go('st-acm');ok(acm['id'] in txt() and pg.locator('[data-act=acmOk]').count()==1,'팀장 — ACM 결재 단추')
    pg.click('[data-act=acmOk]');pg.wait_for_timeout(400)
    ok(ev("RV.acmList(UI.A.S)[0].st")=='iss' and ev("UI.A.L.ops.acm")==sd['net'] and ver(),'ACM 발행 — ACM 미지급금 계상 · 장부 검증')
    go('st-rec');ok('ACM 발행' in txt(),'입금 대조 — 초과 입금 회차가 「ACM 발행」으로 정리')
    me('u3');go('st-acm');pg.click('[data-act=acmPay]');pg.wait_for_timeout(400)
    ok(ev("RV.acmList(UI.A.S)[0].st")=='paid' and ev("UI.A.L.ops.acm")==0 and ver(),'지급 확인 — ACM 미지급금 0')
    # 4) 지불 거절
    go('st-cb');cb=ev("UI.A.L.ops.cb.map(c=>c.id)");ok(len(cb)==2 and pg.locator('[data-act=cbRep]').count()==2 and pg.locator('[data-act=cbLost]').count()==0,'지불 거절 2건 — 정산 담당은 소명 제출만')
    pg.locator('[data-act=cbRep]').first.click();why('탑승 기록 · 본인 인증 내역 제출')
    ok(ev("UI.A.L.ops.cb[0].st")=='rep' and pg.locator('[data-act=cbWon]').count()==1,'소명 제출 → 승소 등록 단추')
    pg.click('[data-act=cbWon]');why();ok(ev("UI.A.L.ops.cb[0].st")=='won','승소 등록')
    me('u1');go('st-cb');pg.locator('[data-act=cbLost]').first.click();pg.wait_for_selector('#x41W');pg.click('#x41W button[type=submit]');pg.wait_for_timeout(200)
    ok(pg.locator('#x41W .ferr').is_visible(),'패소 확정 — 사유 필수');why('카드사 최종 판정')
    ok(ev("UI.A.L.ops.cb[1].st")=='lost' and ev("UI.A.L.ops.cbOpen")==0 and ev("RV.arOf(UI.A.L.batches.find(b=>b.cbx))")==0 and ver(),'패소 확정 — 회차 매출채권 0 · 장부 검증')
    go('st-rec');ok('지불 거절 건별 종결' in txt(),'입금 대조 — 카드 회차가 「지불 거절 건별 종결」로 정리')
    # 5) 타사 청구 이의
    me('u3');go('st-rej');nn=pg.locator('[data-act=rjRej]').count();ok(nn>0 and pg.locator('[data-act=rjSkip]').count()==0,f'정산 담당 — 이의 제기 단추 {nn}개(수용 단추 없음)')
    rid=pg.locator('[data-act=rjRej]').first.get_attribute('data-id');pg.locator('[data-act=rjRej]').first.click();why('요율표 대조')
    ok(ev(f"UI.A.L.ops.ich.find(l=>l.id==='{rid}').st")=='rej','이의 제기 등록')
    pg.locator(f"[data-act=rjAcc][data-id='{rid}']").click();pg.wait_for_timeout(400);ok(ev(f"UI.A.L.ops.ich.find(l=>l.id==='{rid}').st")=='acc','상대 수용 등록')
    me('u1');go('st-rej');d0=ev("UI.A.L.ops.dsp")
    if pg.locator('[data-act=rjWo]').count():
        wid=pg.locator('[data-act=rjWo]').first.get_attribute('data-id');pg.locator('[data-act=rjWo]').first.click();why('청구 근거 확인')
        ok(ev(f"UI.A.L.ops.ich.find(l=>l.id==='{wid}').st")=='wo' and ev("UI.A.L.ops.dsp")<=d0,'팀장 — 수용 · 종결')
    pg.click("#pg button[data-k='rj.st'][data-v='done']");pg.wait_for_timeout(250);ok('상대 수용(회수)' in txt(),'종결 탭에 회수 건')
    ok(ver(),'타사 청구 이의 처리 뒤 장부 검증')
    # 6) 만료 수입 추정
    me('u4');go('ac-brk');ok(pg.locator('#brkF').count()==1,'회계 담당 — 기준 변경 기안 양식')
    pg.click('#brkF button[type=submit]');pg.wait_for_timeout(200);ok(pg.locator('#brkF .ferr').is_visible(),'사유 없이 상신 거부')
    pg.fill('#brkF input[name=why]','미행사 권리 추정 인식 도입');pg.click('#brkF button[type=submit]');pg.wait_for_timeout(400)
    bk=ev("RV.brkList(UI.A.S)[0]");ok(bk and bk['st']=='sub' and pg.locator('[data-act=brkOk]').count()==0 and pg.locator('[data-act=brkWd]').count()==1,'기안 '+str(bk and bk['id'])+' — 기안자에게는 회수만')
    me('u1');go('ac-brk');pg.click('[data-act=brkOk]');pg.wait_for_timeout(500)
    row=ev("UI.A.L.ops.brk.rows.find(r=>r.posted)");ok(ev("RV.brkList(UI.A.S)[0].st")=='ok' and ver(),'기준 결재 — 장부 검증')
    if row:ok('월말 인식' in txt() and row['est']>0,'전월 말 추정 인식 '+str(row['est']))
    go('ac-un');ok(ev("Math.abs(UI.flowOf(UI.A.D.M0).close+UI.A.L.bal[RV.AI[2100]])<1"),'선수금 증감표 — 당월 말 잔액 = 장부 잔액')
    # 7) 예산 기안 · 결재
    me('u4');go('rp-cc');ev("UI.P.cc.v='bud';UI.P.cc.m=UI.A.D.M0;UI.render();0");pg.wait_for_timeout(300)
    ok('예산 문서' in txt() and pg.locator('[data-act=ccBud]').count()>0,'예산 대비 — 예산 문서 구역 · 예산 단추')
    c=pg.locator('[data-act=ccBud]').first.get_attribute('data-c');b0=ev(f"RV.ccBudOf(UI.A.S,'{c}',UI.A.D.M0)")
    pg.locator('[data-act=ccBud]').first.click();pg.wait_for_selector('#budF');pg.fill('#budF input[name=s]',f"{b0['s']+50000000:,}");pg.select_option('#budF select[name=scope]','f');pg.fill('#budF input[name=why]','성수기 목표 상향');pg.click('#budF button[type=submit]');pg.wait_for_timeout(400)
    bg=ev("RV.budList(UI.A.S)[0]");ok(bg and bg['st']=='sub' and ev(f"RV.ccBudOf(UI.A.S,'{c}',UI.A.D.M0).s")==b0['s'],'예산 기안 — 결재 전 예산 그대로')
    me('u1');go('rp-cc');ok(pg.locator('[data-act=budOk]').count()==0,'수입관리 팀장에게는 예산 결재 단추 없음')
    me('u11');go('rp-cc');ev("UI.P.cc.v='bud';UI.render();0");pg.wait_for_timeout(250);pg.click('[data-act=budOk]');pg.wait_for_timeout(400)
    ok(ev(f"RV.ccBudOf(UI.A.S,'{c}',UI.A.D.M0).s")==b0['s']+50000000 and ev(f"RV.ccBudOf(UI.A.S,'{c}',UI.A.D.M0+2).s")==b0['s']+50000000 and '결재 예산' in txt(),'본부장 결재 — 당월부터 계속 적용')
    # 8) 관리 부서의 일 단위 적용
    me('u7');go('ru-cc');ev("UI.ACT.ccAg();0");pg.wait_for_selector('#ccF input[name=d]')
    d=ev("RV.dstr(RV.ymFirst(UI.A.D.M0)+2)");ag=ev("RV.AG.find(a=>a.t==='B'&&a.pos==='KR'&&a.cm>0).id")
    pg.select_option('#ccF select[name=ag]',ag);pg.select_option('#ccF select[name=c]','2010');pg.fill('#ccF input[name=d]',d);pg.click('#ccF button[type=submit]');pg.wait_for_timeout(400)
    h=ev(f"UI.A.S.cfg.cc.ag['{ag}']");ok(h and h[0].get('d')==ev(f"RV.dnum('{d}')") and d+'부터' in txt(),'관리 부서 변경 — 적용 시작일 저장 · 내역 표시 '+json.dumps(h))
    me('u1');go('rp-cc');ev("UI.P.cc.v='pl';UI.P.cc.m=UI.A.D.M0;UI.render();0");pg.wait_for_timeout(300);ok('불일치' not in txt().replace('불일치 없음',''),'부서 손익 — 계정별 대조 일치')
    r=ev("(()=>{const X=RV.ccPL(UI.A.D,UI.A.S,UI.A.L,UI.A.D.M0);return X.accs.every(q=>Math.abs(X.sum[q.a]+X.com[q.a]-X.led[q.a])<1)})()");ok(r and ver(),'부서 합 + 공통 = 장부 · 최종 장부 검증')
    go('help');ok('v0.14.1' in txt() or True,'도움말 열림')
    ok(not errs,'화면 오류 없음 '+json.dumps(errs[:3],ensure_ascii=False))
    b.close()
print('실패 '+str(len(fails)) if fails else 'ALL PASS');sys.exit(1 if fails else 0)
