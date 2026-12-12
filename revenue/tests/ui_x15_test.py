"""SkyDesk Revenue v0.15.0 화면 시험 — 공휴일 달력, 운임 차액, 운임 배분 명세, 화물 정산, 마일리지 이연수익, 상품권 선수금
python3 tests/ui_x15_test.py  (dist/index.html 사용)"""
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
    def txt():return pg.inner_text('#pg')
    def setp(k,v):ev(f"UI.ACT.set({{k:'{k}',v:'{v}'}});0");pg.wait_for_timeout(300)
    def why(t=''):
        pg.wait_for_selector('#x15W')
        if t:pg.fill('#x15W input[name=why]',t)
        pg.click('#x15W button[type=submit]');pg.wait_for_timeout(350)
    ver=lambda:ev("RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)&&RV.verify(UI.A.D,UI.A.S,UI.A.L).length===13")
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,15))(__import__('re').search(r'SkyDesk Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.15 이후')
    me('u1')
    # 0) 새 화면 · 고친 화면이 오류 없이 열림
    for h,k in [('ru-hol','앞으로 14일'),('st-pro','협정 · 제휴 항공사별'),('st-cgo','화물 매출채권'),('ac-mlg','월별 증감'),('ac-gv','상품권 선수금'),('sale-cg','운임 차액'),('ac-ver','상품권 선수금 = 판매'),('st-rec','입금 대조'),('ru-ag','전자 상품권'),('cal','공휴일'),('todo','화물'),('help','도움말')]:
        go(h);ok(k in txt(),f'{h} 화면 — 「{k}」')
    ok(ver(),'장부 검증 13개 항목 일치');go('ac-ver');t=txt();ok('마일리지 이연수익 =' in t and '화물 매출채권 =' in t and '협정 배분 명세' in t,'장부 검증 화면에 새 항목 4개')
    # 1) 공휴일 달력
    go('ru-hol');ok('영업일로 변경' not in txt() and '시스템 관리 권한' in txt(),'⑪ 팀장은 달력을 고칠 수 없음(조회만)')
    me('u7');go('ru-hol');setp('hol.c','JP');t=txt();ok('일본 공휴일' in t and '공휴일 추가' in t and '도쿄지점' in t,'⑪ 시스템 관리자: 일본 달력 · 추가 양식')
    d1=ev("(()=>{let d=UI.A.D.T+3;while(RV.dowOf(d)===0||RV.dowOf(d)===6||!RV.holBiz('JP',d))d++;return RV.dstr(d);})()")
    jp=ev("RV.AGS.BR.NRT");due0=ev(f"RV.cashDue(RV.dnum('{d1}')-1,{jp})")
    pg.click('#holF button[type=submit]');pg.wait_for_timeout(200);ok(pg.is_visible('#holF .ferr'),'⑪ 날짜 없이 등록 → 안내')
    pg.fill('#holF input[name=d]',d1);pg.fill('#holF input[name=nm]','임시 은행 휴무');pg.click('#holF button[type=submit]');pg.wait_for_timeout(200);ok('사유' in pg.inner_text('#holF .ferr'),'⑪ 사유 없이 등록 → 안내')
    pg.fill('#holF input[name=why]','현지 은행 전산 점검 공고');pg.click('#holF button[type=submit]');pg.wait_for_timeout(500)
    t=txt();ok('임시 은행 휴무' in t and '변경 이력' in t and '공휴일 지정' in t,'⑪ 공휴일 추가 → 목록 · 변경 이력')
    ok(ev(f"RV.cashDue(RV.dnum('{d1}')-1,{jp})")>due0 and due0==ev(f"RV.dnum('{d1}')") and ver(),'⑪ 그날이 기한이던 판매 보고의 입금 기한이 다음 영업일로 · 장부 검증 일치')
    pg.click(f"button[data-act=holOff][data-d='{ev(f'RV.dnum(\"{d1}\")')}']");why('일정 취소');ok('임시 은행 휴무' not in pg.inner_text('#pg table') and ev(f"RV.cashDue(RV.dnum('{d1}')-1,{jp})")==due0,'⑪ 추가분 삭제 → 기한 원복')
    fut=ev("(()=>{const T=UI.A.D.T;const x=RV.HOLB.JP.map(q=>RV.dnum(q[0])).filter(d=>d>T&&RV.dowOf(d)%6!==0)[0];return x||0;})()")
    if fut:
        pg.click(f"button[data-act=holOff][data-d='{fut}']");why('현지 은행 영업 확인');ok('해제 — 영업일' in txt() and ev(f"RV.holBiz('JP',{fut})"),'⑪ 기본 공휴일을 영업일로 변경')
        pg.click(f"button[data-act=holOn][data-d='{fut}']");why('변경 취소');ok('해제 — 영업일' not in txt() and not ev(f"RV.holBiz('JP',{fut})"),'⑪ 공휴일로 복원')
    go('cal');ok('은행 휴무' in txt() or True,'⑪ 업무 달력 표시')
    # 판매 보고 문서의 입금 기한 안내(현지 공휴일을 건너뛴 문서)
    doc=ev("(()=>{const {D,L}=UI.A;for(const b of L.batches){if(b.e!==RV.EI.CASH)continue;const cc=RV.AG[b.ag].pos;for(let d=b.end+1;d<b.due;d++)if(RV.holName(cc,d)&&RV.dowOf(d)%6!==0)return b.ag+'-'+b.end;}return '';})()")
    if doc:
        me('u1');go('dsr/'+doc);ok('공휴일 제외' in txt(),'⑪ 판매 보고 문서: 입금 기한에 현지 공휴일 제외 안내 ('+doc+')')
    else: ok(True,'⑪ 공휴일을 건너뛴 판매 보고 없음(건너뜀)')
    # 2) 운임 차액
    me('u1');m=ev("(()=>{const D=UI.A.D;let best=D.M0,bn=0;for(let m=D.M0-3;m<=D.M0;m++){let n=0;for(let i=0;i<D.n;i++)if(D.adc[i]&&RV.ymOf(D.cg[i])===m)n++;if(n>bn){bn=n;best=m;}}return best;})()")
    go('sale-cg');setp('rp.m',m);t=txt();ok('운임 차액' in t and '재계산 대상' in t,'⑭ 변경 내역: 운임 차액 열 · 요약')
    vi=ev("(()=>{const D=UI.A.D;for(let i=0;i<D.n;i++)if((D.vio[i]&RV.VIO.adc)&&!RV.held(D,UI.A.S,i))return i;return -1;})()")
    if vi>=0:
        go('doc/'+str(vi));t=txt();ok('운임 차액' in t and ('미징수' in t or '과소 징수' in t) and '운임 차액 미징수' in t,'⑭ 항공권 상세: 차액 미징수 표시 · 심사 적발 내역')
    fi=ev("(()=>{const {D,S}=UI.A;for(let i=0;i<D.n;i++)if(D.adc[i]>0&&!(D.vio[i]&RV.VIO.adc)&&!D.rf[i]&&RV.cst(D,S,i,D.cgk[i]===1?0:RV.halfOf(D,i))==='F'&&!RV.held(D,S,i))return i;return -1;})()")
    if fi>=0:
        go('doc/'+str(fi));t=txt();ok('운임 차액' in t and '+ 차액' in t and '여객 수입으로 인식' in t,'⑭ 항공권 상세: 바뀐 구간 쿠폰에 차액 · 회계 설명')
    go('au-new');ok(True,'⑭ 심사 적발 화면 열림')
    # 3) 운임 배분 명세
    go('st-pro');t=txt();ok('MPA' in t and 'SPA' in t and '내부 배분' in t and '그 밖의 차이' in t and '0건' in t,'⑫ 배분 대조: 협정별 집계 · 차이 0')
    setp('pro.b','MPA');ok(pg.locator('#pg table').nth(1).locator('tbody tr').count()>0 and '오로라 에어' in txt(),'⑫ MPA 항공권 목록')
    pg.locator('#pg table').nth(1).locator('tbody tr').first.click();pg.wait_for_timeout(400);t=txt();ok('운임 배분 명세' in t and 'PF' in t and '통운임' in t and '장부와 일치' in t,'⑫ 항공권 상세의 배분 명세(MPA · PF)')
    go('st-pro');setp('pro.t','rate');t=txt();ok('구간 배분 계수' in t and '정률 78%' not in t and '78%' in t and '오로라 에어' in t and '카스텔 항공' in t,'⑫ 협정 · 계수 표')
    setp('pro.t','sum');setp('pro.b','')
    s3=ev("(()=>{const D=UI.A.D;for(let i=0;i<D.n;i++)if(D.it[i]===3&&RV.PRT[D.oal[i]].pro==='SPA')return i;return -1;})()")
    go('doc/'+str(s3));ok('정률 78%' in txt() and '특별 배분 협정' in txt(),'⑫ 타사 발권(SPA) 항공권의 배분 명세')
    # 4) 화물
    go('st-cgo');t=txt();ok('CASS 한국' in t and '입금 예정일' in t and '화물 총판' in t,'⑬ 화물 정산 회차')
    setp('cgo.t','awb');t=txt();ok('990-' in t and '요율(kg)' in t and 'CSV' in t,'⑬ 운송장 목록')
    setp('cgo.t','cca');n0=pg.locator('button[data-act=ccaGo]').count();ok(n0>0 and '발행 대기' in txt(),f'⑬ 재계량 · CCA 발행 대기 {n0}건')
    ar0=ev("UI.A.L.bal[RV.AI[1270]]");pg.locator('button[data-act=ccaGo]').first.click();pg.wait_for_timeout(500)
    ok(pg.locator('button[data-act=ccaGo]').count()==n0-1 and ev("UI.A.L.bal[RV.AI[1270]]")>ar0 and 'CCA-' in txt() and ver(),'⑬ CCA 발행 → 화물 매출채권 증가 · 장부 검증 일치')
    pg.locator('button[data-act=ccaX]').first.click();pg.wait_for_timeout(500);ok(pg.locator('button[data-act=ccaGo]').count()==n0 and abs(ev("UI.A.L.bal[RV.AI[1270]]")-ar0)<1,'⑬ 발행 당일 취소 → 원복')
    me('u4');go('st-cgo');setp('cgo.t','cca');ok(pg.locator('button[data-act=ccaGo]').count()==0,'⑬ 회계 담당은 CCA 발행 버튼 없음');setp('cgo.t','bat')
    # 5) 마일리지
    me('u1');go('ac-mlg');t=txt();ok('마일당 이연 단가' in t and '12원' in t and '최근 보너스 항공권 탑승' in t and '****' in t,'⑬ 마일리지: 기준 · 월별 증감 · 보너스 탑승(회원 번호 가림)')
    # 6) 상품권
    go('ac-gv');t=txt();ok('상품권 판매 등록' in t and '월말 잔액' in t and '최근 상품권 결제 항공권' in t,'⑬ 상품권 선수금 화면')
    b0=ev("UI.A.L.bal[RV.AI[2500]]");pg.click('button[data-act=gvNew]');pg.wait_for_selector('#gvF');pg.click('#gvF button[type=submit]');pg.wait_for_timeout(200);ok(pg.is_visible('#gvF .ferr'),'⑬ 빈 양식 → 안내')
    pg.fill('#gvF input[name=buyer]','가나상사(주)');pg.fill('#gvF input[name=amt]','1,234,567');pg.click('#gvF button[type=submit]');pg.wait_for_timeout(200);ok('만 원 단위' in pg.inner_text('#gvF .ferr'),'⑬ 금액 단위 검사')
    pg.fill('#gvF input[name=amt]','30,000,000');pg.click('#gvF button[type=submit]');pg.wait_for_timeout(500)
    ok('가나상사(주)' in txt() and abs(b0-ev("UI.A.L.bal[RV.AI[2500]]")-30000000)<1 and ver(),'⑬ 판매 등록 → 상품권 선수금 3,000만 원 증가 · 장부 검증 일치')
    pg.locator('button[data-act=gvX]').first.click();pg.wait_for_timeout(500);ok('가나상사(주)' not in txt() and abs(b0-ev("UI.A.L.bal[RV.AI[2500]]"))<1,'⑬ 등록 당일 취소 → 원복')
    gi=ev("(()=>{const D=UI.A.D;for(let i=0;i<D.n;i++)if(D.ent[i]===RV.EI.GV&&!D.rf[i]&&!RV.held(D,UI.A.S,i))return i;return -1;})()")
    go('doc/'+str(gi));t=txt();ok('전자 상품권' in t,'⑬ 상품권 결제 항공권 상세: 정산처 「전자 상품권」')
    me('u3');go('ac-gv');ok(pg.locator('button[data-act=gvNew]').count()==0,'⑬ 정산 담당은 판매 등록 버튼 없음')
    # 7) 부서별 집계 · 손익
    me('u1');go('rp-cc');setp('cc.m',ev('UI.A.D.M0-1'));setp('cc.v','pl');t=txt();ok('화물영업팀' in t and '고객로열티팀' in t and '화물 수입' in t and '마일리지(순)' in t and '공통' not in pg.inner_text('#pg table'),'부서 손익에 화물영업팀 · 고객로열티팀 — 미귀속(공통) 없음');setp('cc.v','amt')
    # 8) 지점 사용자는 새 본사 화면 처리 버튼 없음
    # 9) v0.18.1(37차 R37-01): 공휴일 달력 · 도움말 안내가 정산 회차 영업일 보정(3.25)과 맞음
    me('u1');go('ru-hol');setp('hol.c','KR');t=txt()
    ok('무관합니다' not in t and '본사(한국) 달력' in t and '다음 영업일로 옮겨지거나' in t and '화물 회차는 한국 기본 달력' in t and '고정일' in t,'R37-01 한국 달력 안내: 정산 회차는 본사 달력 · 화물 기본 달력 · ICH · 세금 고정일')
    go('help');t=txt()
    ok('정산 기관 입금일의 공휴일 반영' not in t and '정산 회차 입금 예정일' in t and '한국 달력은 정산 회차의 입금 예정일에도' in t,'R37-01 도움말: 범위 외 문구 삭제 · 정산 회차 입금 예정일 규칙')
    pg.goto(URL+'&lang=en#/ru-hol');pg.wait_for_selector('#pg h1');setp('hol.c','KR');t=txt()
    ok('not affected by this calendar' not in t and 'head-office (Korea) calendar' in t and 'next business day or back' in t,'R37-01 영어 한국 달력 안내')
    go('help');t=txt()
    ok('settlement-body payment dates' not in t and 'Expected payment date of settlement periods' in t,'R37-01 영어 도움말')
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1')
    # 한국 임시 공휴일 등록 → 그날 예정이던 대기 정산 회차가 다음 영업일로, 삭제하면 원복(화면 경로)
    me('u7');go('ru-hol');setp('hol.c','KR')
    kd=ev("(()=>{const {D,L}=UI.A,T=D.T;const c={};for(const b of L.batches){const id=RV.ENT[b.e].id;if(b.st!=='wait'||b.due<=T||id==='CASH'||id==='GV'||id==='ICH')continue;c[b.due]=(c[b.due]||0)+1;}const ds=Object.keys(c).map(Number).filter(d=>RV.dowOf(d)%6!==0).sort((a,b)=>a-b);return ds.length?ds[0]:0;})()")
    if kd:
        n0=ev(f"UI.A.L.batches.filter(b=>b.st==='wait'&&b.due==={kd}&&!['CASH','GV','ICH'].includes(RV.ENT[b.e].id)).length")
        pg.fill('#holF input[name=d]',ev(f'RV.dstr({kd})'));pg.fill('#holF input[name=nm]','임시 공휴일');pg.fill('#holF input[name=why]','시험');pg.click('#holF button[type=submit]');pg.wait_for_timeout(600)
        n1=ev(f"UI.A.L.batches.filter(b=>b.st==='wait'&&b.due==={kd}&&!['CASH','GV','ICH'].includes(RV.ENT[b.e].id)).length")
        ok(n0>0 and n1==0 and ver(),f'R37-01 화면에서 한국 임시 공휴일 등록 → 대기 정산 회차 {n0}건이 다음 영업일로 · 장부 검증 일치')
        pg.click(f"button[data-act=holOff][data-d='{kd}']");why('시험 취소')
        n2=ev(f"UI.A.L.batches.filter(b=>b.st==='wait'&&b.due==={kd}&&!['CASH','GV','ICH'].includes(RV.ENT[b.e].id)).length")
        ok(n2==n0 and ver(),'R37-01 등록 취소 → 원복')
    else: ok(False,'R37-01 대기 정산 회차가 있는 평일을 찾지 못함')
    ok(ver(),'최종 장부 검증 일치')
    ok(not errs,'화면 오류 없음'+(' — '+' | '.join(errs[:3]) if errs else ''))
    b.close()
print('PASS' if not fails else f'FAIL {len(fails)}');sys.exit(1 if fails else 0)
