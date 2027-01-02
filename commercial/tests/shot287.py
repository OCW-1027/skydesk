"""3.199.0 기획 · 운임 조사 · 판매 분석 · 시장 분석 설정 · 운송 · 경영 기록과 설정값을 서버에서 함께 사용 — 묶음 시작 · 받기 · 칸 단위 합치기 · 선택 · 지점 직원 · 권한 · 다시 그리기 · 영어 · 휴대폰. 가상 자료 · 로컬 서버만."""
import json, os, re, secrets, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8887
U = f'http://localhost:{PORT}/'
H = {'Origin': U[:-1], 'X-G': '1'}
HERE = Path(__file__).resolve().parent
BAD = []

def check(v, txt, x=None):
    if v: print('ok  ', txt)
    else:
        BAD.append(txt); print('FAIL', txt, '' if x is None else str(x)[:700])

G0 = lambda i, **o: dict(dict(id=f'G{i}', ty='G', nm=f'가상단체{i}', fn='VL201', fr='ICN', to='NRT', f='2027-01-10', t='2027-01-10', dow='1234567', s=20, ok=0, st='cnf', tl=None, memo='', ov={}, u=1000 + i, by='가상메이커'), **o)
X0 = lambda i, **o: dict(dict(id=f'X{i}', sn='*', kind='C', fn=f'VL90{i}', fr='ICN', to='NRT', dep=600, arr=720, dow='1234567', ty='B738', ef='2027-01-12', et='2027-01-12', src='U', cn='가상여행', cs=180, camt=3000000, cst='F', memo='', fp='', fcc=0, stn={}, u=1000 + i, by='가상메이커'), **o)
M1, T1 = 'VL201|2027-01-10|ICN', 'ICN–NRT|2027-01'

def run(browser):
    A, B, C = [browser.new_context(service_workers='block', viewport={'width': 1366, 'height': 900}) for _ in range(3)]
    login = dict(lid='testmaker', pw=secrets.token_hex(15) + 'Aa1!')
    for c in (A, B, C): c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort())
    def api(c, m, p, d=None):
        for i in range(3):
            try: return c.request.post(U + 'api/g/' + p, headers=H, data=d or {}) if m == 'POST' else c.request.get(U + 'api/g/' + p)
            except Exception as e:
                if 'hang up' not in str(e) and 'ECONNRESET' not in str(e) or i == 2: raise
    assert api(A, 'POST', 'setup', dict(login, nm='가상메이커', dept='가상지점')).ok and api(B, 'POST', 'login', login).ok
    def user(ctx, lid, sys_, stn=''):
        t = api(A, 'POST', 'admin/users', dict(lid=lid, nm='가상' + lid, dept='가상영업', role='E', rev=1, stn=stn)).json(); uid = t['user']['id'] if 'user' in t else t['id']; pw = secrets.token_hex(12) + 'Bb2!'
        for s, l in sys_: r = api(A, 'POST', 'acl', dict(wk='u', who=uid, sys=s, lvl=l, scope='all', depts=[])); assert r.ok, r.text()
        assert api(ctx, 'POST', 'login', dict(lid=lid, pw=t['tmp'])).ok and api(ctx, 'POST', 'pw', dict(old=t['tmp'], pw=pw)).ok; return dict(lid=lid, pw=pw, uid=uid)
    assert api(A, 'POST', 'admin/bc/on').ok and api(A, 'POST', 'bc/save', dict(rid='seed', rows=[dict(tb='inst', k='VL1000|2027-01-10|ICN', rv=0, d1='2027-01-10', stn='ICN', t0='', body=dict(dt=1, fr='ICN', to=''))])).ok and api(A, 'POST', 'admin/bc/live', {'on': True}).ok
    errs = []
    def new(ctx, tag, init=''):
        p = ctx.new_page(); p.on('dialog', lambda d: d.accept()); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e))); p.on('console', lambda m: errs.append(tag + ' ' + m.text) if 'recPage' in m.text else None); p.add_init_script("window.__bclHold=1;" + init); p.goto(U)
        p.wait_for_function("window.__g?.GS?.me && typeof go==='function' && window.__rec"); p.evaluate("()=>{DB.ui.autoAsg=0;__tw.f().dirty();go('chart');}"); p.wait_for_timeout(700); return p
    def sync(p): p.evaluate("window.__g.sync()")
    IDLE = "(()=>{const s=window.__bcl.bclStat(),B=window.__bcl.BCL;return s.ready&&!B.busy&&!B.needPull&&!B.needFull&&!B.rkQ&&!B.out&&!s.unsent&&!window.__tw.SAVING})()"
    def ready(p): p.evaluate("window.__bclHold=0"); sync(p); p.wait_for_function(IDLE, timeout=40000); p.wait_for_timeout(300)
    def push(p):
        p.wait_for_timeout(400)
        for _ in range(4):
            if p.evaluate("window.__bcl.bclSettle()"): break
        p.wait_for_function(IDLE, timeout=20000)
    def pull(p): sync(p); p.wait_for_timeout(400); p.wait_for_function("(()=>{const B=window.__bcl.BCL;return B.ready&&!B.busy&&!B.needPull&&!B.rkQ&&!window.__tw.SAVING})()", timeout=20000); p.wait_for_timeout(300)
    def put(p, o): p.evaluate("o=>{for(const k in o)for(const i in o[k])DB[k][i]=o[k][i];__tw.f().dirty();}", o)
    def edit(p, kind, i, o): p.evaluate("([k,i,o])=>{const v=Object.assign({},DB[k][i],o);v.u=Math.max(Date.now(),(v.u||0)+1);DB[k][i]=v;__tw.f().dirty();}", [kind, i, o])
    get = lambda p, kind, i: p.evaluate("([k,i])=>DB[k][i]||null", [kind, i])
    chip = lambda p: p.inner_text('#bclChip')
    srv = lambda kind, k: (api(A, 'POST', 'bc/rows', dict(keys=[['rec', kind, k, '']])).json()['rows'] or [None])[0]
    def dlg(p): p.evaluate("window.__bcl.bclDlg()"); p.wait_for_selector('#bclDlgS p'); p.wait_for_timeout(200)
    def close(p): p.keyboard.press('Escape'); p.wait_for_timeout(200)
    def ok(p): p.wait_for_selector('#cfm:not([hidden])', timeout=5000); m = p.inner_text('#cfmMsg'); p.click('#cfmOk'); return m
    sh = os.environ.get('SHOT', '/tmp/k')

    PL = "([c,k,r])=>{__tw.f().planSave(c,k,r);__tw.f().dirty();}"
    def ps(p, c, k, r): p.evaluate(PL, [c, k, r])
    Y12 = [100] * 12
    # 1) 묶음으로 시작
    a = new(A, 'a'); a.evaluate("()=>{DB.stn.NRT=DB.stn.NRT||{n:'나리타',z:'Asia/Tokyo'};}")
    ps(a, 'slt', 'S1', dict(id='S1', sn='W26', ap='NRT', ad='A', fn='VL201', od='ICN', tm=680, ot=None, dow='1234567', ef='', et='', ty='B738', st='P', h=0, rq='', jx='', memo='처음')); ps(a, 'slt', '_iata', dict(upd='2020-01-01', seasons=['NW26'], rows='NRT\t3'))
    ps(a, 'apx', 'NRT', dict(f=dict(hours=dict(v='06-23', u=1, by='가'), hdl=dict(v='가상조업', u=1, by='가')), src='AIP', chk='2027-01-01')); ps(a, 'rng', 'B738', dict(r=[dict(nm='만석 기준', km=4000)])); ps(a, 'far', 'F1', dict(id='F1', fr='ICN', to='NRT', d='2027-02-01', cr='XA', fn='', tm=None, p=150000, cur='KRW', bag='', tr='O', src='가상', ck='2027-01-01', memo=''))
    ps(a, 'agy', 'A1', dict(id='A1', ym='2027-01', ag='가상 & 여행', cd='', rt='ICN–NRT', pax=40, rev=9200000, memo='')); ps(a, 'cst', 'ICN–NRT|2027-01', dict(id='x', v=777123)); ps(a, 'dsr', 'NRT|2027-01-10', dict(v=dict(i1=[3, 45000]), cur='JPY', rm='')); ps(a, 'rtk', 'T1', dict(id='T1', nm='주간 보고', cat='운송', cyc='W', dow=1, stn='NRT')); ps(a, 'rtk', 'T3', dict(id='T3', nm='후쿠오카 업무', cat='운송', cyc='W', dow=1, stn='FUK'))
    ps(a, 'org', 'O1', dict(nm='가상본부', kd='본부', par='', ord=0)); ps(a, 'bdg', 'O1|2027|b', dict(v=dict(pr=Y12))); ps(a, 'stc', 'mcl|2027-01', dict(c=1, at=5)); ps(a, 'stc', 'skp', dict(v=dict(ot=20, dc=15))); a.evaluate("()=>{DB.mkCfg={al:{XA:{s:189,t:'가상',u:5}},rt:{},pubAdd:{}};__tw.f().dirty();}")
    ps(a, 'sft', 'emp|1', dict(id='1', nm='가상직원', wage=1)); ready(a)
    b = new(B, 'b'); ps(b, 'slt', 'S9', dict(id='S9', sn='W26', ap='NRT', ad='A', fn='VL999', tm=1, dow='1', st='P')); ps(b, 'slt', '_iata', dict(upd='2020-01-02', seasons=['NW26'], rows='HND\t3')); ready(b)
    dlg(a); t = a.inner_text('#bclDlgR'); check(t.count('기기마다 저장') == 12 and '조직 · 목표 · 예산' in t, '상태 창: 묶음 12개', t); a.screenshot(path=f'{sh}/287_start.png')
    a.click('[data-rkb="mine"][data-k^="apx,"]'); m = ok(a); a.wait_for_function("['apx','rts','rng','slt'].every(k=>window.__bcl.BCL.rk.has(k))&&!document.querySelector('#bclDlgR button[disabled]')", timeout=60000)
    check('3건' in m and srv('slt', 'S1')['d']['body']['memo'] == '처음' and srv('slt', '_iata') is None and srv('far', 'F1') is None, '묶음 하나 시작: 네 종류가 함께 켜지고 슬롯 등급 목록은 이 기기에만', m)
    pull(b); v = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak');return [Object.keys(DB.slt).sort(),DB.slt._iata.upd,DB.apx.NRT.f.hours.v,a[a.length-1].rows.map(r=>r[0])]})()"); check(v[0] == ['S1', '_iata'] and v[1:3] == ['2020-01-02', '06-23'] and v[3] == ['rec|slt|S9'], '다른 기기: 서버 자료로 맞추고 이 기기 기록은 보관 · 슬롯 등급 목록은 그대로', v)
    t0 = a.evaluate("Date.now()"); a.locator('#bclDlgR [data-rkb="mine"]').first.click(); m = ok(a); a.wait_for_function("window.__bcl.BCL.rk.size===29&&!document.querySelector('#bclDlgR button[disabled]')", timeout=180000); t = a.inner_text('#bclDlgR'); print('     모두 시작', a.evaluate("Date.now()") - t0, 'ms')
    check(t.count('서버에서 함께 사용 중') == 12 and '사용하기 시작' in t and srv('agy', 'A1')['d']['amt'] == '{"rev":9200000}' and 'rev' not in srv('agy', 'A1')['d']['body'] and srv('mka', 'XA')['d']['body']['s'] == 189 and srv('stc', 'mcl|2027-01')['d']['scope'] == 'rev', '모두 시작: 12묶음 · 매출은 금액 항목에 · 월 마감은 수입관리 범위', t); a.screenshot(path=f'{sh}/287_on.png'); close(a)
    full = json.dumps(api(A, 'GET', 'bc/full').json(), ensure_ascii=False); check('emp|1' not in full and '가상직원' not in full, '근무표는 서버로 보내지 않음')
    pull(b); v = b.evaluate("[DB.far.F1.p,DB.agy.A1.rev,DB.cst['ICN–NRT|2027-01'].v,DB.dsr['NRT|2027-01-10'].v.i1[1],DB.org.O1.nm,DB.bdg['O1|2027|b'].v.pr[11],DB.stc.skp.v.ot,DB.mkCfg.al.XA.s,DB.rtk.T1.nm,Object.keys(__tw.f().shareData().far).length+Object.keys(__tw.f().shareData().mkc).length]")
    check(v == [150000, 9200000, 777123, 45000, '가상본부', 100, 20, 189, '주간 보고', 0], '다른 기기가 모두 받음 · 공유 폴더로는 보내지 않음', v)

    # 2) 칸 단위 합치기 · 같은 칸은 선택
    a.evaluate("window.__bclHold=1"); pr = [100] * 12; pr[0] = 111; qr = [100] * 12; qr[5] = 666
    ps(a, 'bdg', 'O1|2027|b', dict(v=dict(pr=pr))); ps(b, 'bdg', 'O1|2027|b', dict(v=dict(pr=qr, lab=[7] * 12))); ps(a, 'dsr', 'NRT|2027-01-10', dict(v=dict(i1=[4, 45000]), cur='JPY', rm='')); ps(b, 'dsr', 'NRT|2027-01-10', dict(v=dict(i1=[3, 46000], i2=[1, 2]), cur='JPY', rm='비고'))
    ps(a, 'apx', 'NRT', dict(f=dict(hours=dict(v='05-23', u=9, by='가'), hdl=dict(v='가상조업', u=1, by='가')), src='AIP', chk='2027-01-01')); ps(b, 'apx', 'NRT', dict(f=dict(hours=dict(v='06-23', u=1, by='가'), hdl=dict(v='나 조업', u=9, by='나')), src='AIP', chk='2027-01-02'))
    S1 = get(a, 'slt', 'S1'); ps(a, 'slt', 'S1', dict(S1, st='K')); ps(b, 'slt', 'S1', dict(S1, memo='회신 대기')); ps(a, 'rng', 'B738', dict(r=[dict(nm='만석 기준', km=4100)])); ps(b, 'rng', 'B738', dict(r=[dict(nm='만석 기준', km=4200)])); ps(a, 'far', 'F1', dict(get(a, 'far', 'F1'), p=160000)); ps(b, 'far', 'F1', dict(get(b, 'far', 'F1'), cur='JPY', p=15000))
    push(b); a.evaluate("window.__bclHold=0"); sync(a); a.wait_for_function("window.__bcl.BCL.conf.size===2", timeout=20000); a.wait_for_timeout(1500); pull(b)
    v = b.evaluate("[DB.bdg['O1|2027|b'].v.pr[0],DB.bdg['O1|2027|b'].v.pr[5],DB.bdg['O1|2027|b'].v.lab[0],DB.dsr['NRT|2027-01-10'].v.i1,DB.dsr['NRT|2027-01-10'].v.i2,DB.dsr['NRT|2027-01-10'].rm,DB.apx.NRT.f.hours.v,DB.apx.NRT.f.hdl.v,DB.apx.NRT.chk,DB.slt.S1.st,DB.slt.S1.memo]")
    check(v == [111, 666, 7, [4, 46000], [1, 2], '비고', '05-23', '나 조업', '2027-01-02', 'K', '회신 대기'], '예산의 달 · 판매 보고의 건수와 금액 · 공항 정보의 칸 · 슬롯의 상태와 메모를 칸 단위로 합침', v)
    dlg(a); t = a.inner_text('#bclDlgL'); check('운임 기록' in t and '항속거리' in t and '160,000' in t and '통화' in t and '4100' in t and '{' not in t, '선택 창: 무엇이 다른지 표시', t); a.screenshot(path=f'{sh}/287_conf.png')
    a.click('[data-bclr="mine"][data-k="rec|far|F1"]'); a.click('[data-bclr="theirs"][data-k="rec|rng|B738"]'); close(a); push(a); pull(b); v = [get(b, 'far', 'F1')['p'], get(b, 'far', 'F1')['cur'], get(a, 'rng', 'B738')['r'][0]['km']]; check(v == [160000, 'KRW', 4200], '선택한 값으로 저장', v)

    # 3) 삭제 · 자료에서 없어진 것은 다시 채움 · 시장 분석 설정
    ps(a, 'far', 'F1', dict(get(a, 'far', 'F1'), **{'del': 1})); a.evaluate("()=>{delete DB.org.O1;DB.mkCfg.al.XA={del:1,u:Date.now()};DB.mkCfg.rt['XA|ICN-NRT']={s:200,u:Date.now()};__tw.f().dirty();}"); a.wait_for_timeout(2000); push(a); pull(b)
    v = [get(b, 'far', 'F1').get('del'), srv('far', 'F1')['del'], (get(a, 'org', 'O1') or {}).get('nm'), b.evaluate("[DB.mkCfg.al.XA.del,DB.mkCfg.rt['XA|ICN-NRT'].s]")]; check(v == [1, 1, '가상본부', [1, 200]], '삭제가 전달되고, 그냥 없어진 기록은 서버 값으로 다시 채움', v)

    # 4) 화면이 다시 그려짐 · 수정하는 동안 변경된 기록
    b.evaluate("()=>{go('slot');}"); b.wait_for_timeout(400); b.evaluate("()=>{const s=document.getElementById('slSn');s.value='W26';s.dispatchEvent(new Event('change'));}"); b.wait_for_timeout(300); b.click('[data-se="S1"]'); b.fill('#slfMemo', '늦은 저장'); b.evaluate("document.activeElement.blur()"); ps(a, 'slt', 'S1', dict(get(a, 'slt', 'S1'), fn='VL203')); push(a); pull(b); t = b.inner_text('#slTbl'); b.click('#slfSave'); b.wait_for_timeout(300)
    check('VL203' in t and '다른 사용자가' in b.inner_text('#slfMsg') and get(b, 'slt', 'S1')['fn'] == 'VL203' and b.input_value('#slfMemo') == '늦은 저장', '슬롯 화면이 다시 그려지고, 수정하는 동안 변경된 기록은 덮어쓰지 않음', [t[:200], b.inner_text('#slfMsg')])
    # 입력 중인 칸은 다른 직원의 변경을 받아도 지워지지 않음(GPT P2) — 칸을 벗어나면 저장되고 화면이 새로 그려짐
    d1 = b.evaluate("__tw.day(0)"); ps(b, 'fsv', '_cfg', dict(id='_cfg', dow=1, pts=[7, 30], cur='KRW', rts=[dict(fr='ICN', to='NRT', cr=['XA', 'XB'])], seat=1)); push(b); pull(a); b.evaluate("()=>{go('fare');}"); b.wait_for_timeout(400)
    b.evaluate("()=>{const x=document.querySelector('.svin');for(let e=x;e;e=e.parentElement){e.hidden=false;}x.scrollIntoView();x.focus();}"); b.keyboard.type('123'); ps(a, 'fst', 'x|ICN|NRT|2027-01-01|XA', dict(id='x', ls=3)); push(a); pull(b); b.wait_for_timeout(300); v1 = b.evaluate("[document.activeElement.className.includes('svin'),document.activeElement.value,!!DB.fst['x|ICN|NRT|2027-01-01|XA']]"); b.keyboard.type('4'); b.evaluate("document.activeElement.blur()"); b.wait_for_timeout(500); v2 = b.evaluate("[Object.values(DB.far).filter(x=>!x.del&&x.p===1234).length,document.querySelector('.svin').value,!!window.__bcl.BCL.pgW]")
    check(v1 == [True, '123', True] and v2 == [1, '1,234', False], '운임 조사 칸에 입력하는 중에 변경을 받아도 입력한 숫자가 남음', [v1, v2])
    # 지연 코드 창을 연 사이 실제 출발 시각만 변경된 때도 덮어쓰지 않음(GPT P2)
    b.evaluate("()=>{go('stn');}"); b.wait_for_timeout(600); n = b.locator('[data-stdc]').count()
    if n: 
        b.locator('[data-stdc]').first.click(); b.wait_for_selector('#stDcS'); i = b.locator('[data-stdc]').first.get_attribute('data-stdc'); ps(a, 'opx', i, dict(atd=29000000, md=1)); push(a); pull(b); b.fill('#stDr', '비고만 입력'); b.click('#stDcS'); b.wait_for_timeout(300); v = [b.inner_text('#toastBox'), get(b, 'opx', i)['atd'], get(b, 'sop', i)]
        check('다른 사용자가' in v[0] and v[1] == 29000000 and v[2] is None, '지연 코드 창: 작업 중 변경된 실제 출발 시각을 덮어쓰지 않음', v); b.evaluate("()=>{const x=document.getElementById('stDcC');x&&x.click();}"); ps(a, 'opx', i, {'del': 1}); push(a); pull(b)
    else: check(False, '지점 현황에 편이 없음')
    for pg in ('net', 'fare', 'stn', 'srp', 'skp', 'rtk', 'kpi', 'bud', 'todo', 'sup', 'mkt', 'cfg', 'dash'):
        b.evaluate("p=>go(p)", pg); b.wait_for_timeout(500); b.evaluate("()=>{const C=window.__bcl.BCL.recCh;for(const k of ['apx','rts','rng','slt','far','fst','fsv','agy','rpm','cst','rsc','mka','mkr','mkp','sop','opx','dsr','irr','srp','rtk','rtd','org','bdg','stc'])C.add(k);window.__bcl.bclPaint&&window.__bcl.bclPaint();}"); b.wait_for_timeout(300)
    check(not errs, '화면 13곳을 다시 그려도 오류 없음', errs[:4]); b.evaluate("go('chart')")

    # 5) 지점 직원: 운항 읽기만 + 담당 공항 → 그 지점의 운송 기록만 저장. 경영 자료는 없음
    user(C, 'station1', [('ops', 2)], 'NRT'); c = new(C, 'c'); c.evaluate("()=>{DB.stn.NRT=DB.stn.NRT||{n:'나리타',z:'Asia/Tokyo'};DB.bdg['L|2027|b']={v:{pr:Array(12).fill(1)},u:5};DB.stc['mcl|2026-01']={c:1,u:5};DB.far.L1={id:'L1',fr:'ICN',to:'NRT',d:'2027-02-01',cr:'XA',p:5,u:5};}"); ready(c)
    v = c.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak');return a.map(b=>[!!b.loc,(b.rows||b.rows2).map(r=>r[0]).filter(k=>k.startsWith('rec|')).sort()]).filter(x=>x[1].length)})()"); check([True, ['rec|bdg|L|2027|b', 'rec|stc|mcl|2026-01']] in v and any(not x[0] and x[1] == ['rec|far|L1'] for x in v), '읽을 수 없는 종류의 이 기기 기록도 보관한 후 비움', v)
    v = c.evaluate("[window.__bcl.BCL.pm.sw,window.__bcl.BCL.ro,Object.keys(DB.bdg).length,Object.keys(DB.org).length,Object.keys(DB.cst).length,Object.keys(DB.far).length,Object.keys(DB.stc).sort(),!!DB.dsr['NRT|2027-01-10'],!!DB.slt.S1]"); check(v == [1, 1, 0, 0, 0, 0, ['skp'], True, True], '지점 직원: 운송 · 기획 자료는 보이고 예산 · 비용 · 운임 조사 · 월 마감은 없음', v)
    ps(c, 'dsr', 'NRT|2027-01-11', dict(v=dict(i1=[1, 100]), cur='JPY', rm='')); ps(c, 'rtd', 'T1|2027-01-11', dict(id='T1', d='2027-01-11', at=5)); push(c); pull(a); check(bool(get(a, 'dsr', 'NRT|2027-01-11')) and bool(get(a, 'rtd', 'T1|2027-01-11')), '담당 공항의 판매 보고 · 정기 업무 완료가 저장되어 전달됨', c.inner_text('#bclChip'))
    v = c.evaluate("()=>{const o=[];for(const [k,i] of [['slt','S1'],['stc','skp'],['bdg','X|2027|b']])try{__tw.f().planSave(k,i,{id:i});o.push('saved');}catch(e){o.push(e.message);}return [o,DB.slt.S1.fn,document.getElementById('toastBox').innerText]}"); check(v[0] == ['sd-denied'] * 3 and v[1] == 'VL203' and '권한이 없습니다' in v[2], '저장 권한이 없는 기록은 화면에서 막고 안내', v)
    ps(c, 'dsr', 'FUK|2027-01-11', dict(v={}, cur='JPY', rm='')); c.wait_for_timeout(3500); v = c.evaluate("[window.__bcl.BCL.held.size,document.getElementById('bclChip').innerText]"); check(v[0] == 1 and srv('dsr', 'FUK|2027-01-11') is None, '다른 지점 기록은 서버가 받지 않고 보류로 표시', v); c.close()

    # 6) 해제 · 이전 판에서 열기
    dlg(a); a.click('[data-rkb="off"][data-k^="far,"]'); ok(a); a.wait_for_function("!window.__bcl.BCL.rk.has('far')&&!window.__bcl.BCL.rk.has('fsv')", timeout=20000); a.wait_for_timeout(500); t = a.inner_text('#bclDlgR'); check(t.count('기기마다 저장') == 1, '묶음 해제', t); close(a); pull(b); check(not b.evaluate("window.__bcl.BCL.rk.has('far')"), '다른 기기도 해제')
    b.evaluate("(async()=>{const K=window.__bcl.bclKv,s=await K('state');s.fmt=2;for(const k of [...s.srv.keys()])if(k.startsWith('rec|org|')||k.startsWith('rec|agy|'))s.srv.delete(k);await K('state',s);})()"); b.close(); b = new(B, 'b2'); ready(b); v = b.evaluate("[DB.org.O1&&DB.org.O1.nm,DB.agy.A1&&DB.agy.A1.rev,window.__bcl.BCL.conf.size]"); check(v == ['가상본부', 9200000, 0], '이전 판(3.198.0)의 기록에서 열면 전체를 한 번 받아 맞춤', v)

    # 6-1) 수입관리 권한이 있던 직원의 보내지 않은 예산 변경 → 권한을 빼면 화면과 보관본 모두에서 없어지고 다른 변경은 보관
    E = browser.new_context(service_workers='block', viewport={'width': 1366, 'height': 900}); E.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); w = user(E, 'worker5', [('ops', 3), ('com', 3), ('rev', 3)]); e = new(E, 'e'); ready(e); v0 = e.evaluate("DB.bdg['O1|2027|b'].v.pr[0]")
    e.evaluate("window.__bclHold=1"); ps(e, 'bdg', 'O1|2027|b', dict(v=dict(pr=[987654] * 12))); ps(e, 'stc', 'mcl|2027-03', dict(c=1, at=987654)); ps(e, 'cst', 'ICN–NRT|2027-01', dict(id='x', v=987654)); ps(e, 'slt', 'S1', dict(get(e, 'slt', 'S1'), memo='보관할 메모')); e.wait_for_timeout(1500); e.evaluate('__tw.saveNow()'); e.wait_for_function('!window.__tw.SAVING', timeout=10000)
    for g in api(A, 'GET', 'acl').json()['rows']:
        if g.get('who') == w['uid'] and g.get('sys') == 'rev': assert api(A, 'POST', f"acl/{g['id']}/del").ok
    e.close(); e = new(E, 'e2'); ready(e); v = e.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak'),s=JSON.stringify([a,DB.bdg,DB.stc,DB.cst,[...window.__bcl.BCL.srv.values()]]);return [s.includes('987654'),s.includes('보관할 메모'),Object.keys(DB.bdg).length,Object.keys(DB.cst).length,Object.keys(DB.stc)]})()"); check(v0 == 111 and v == [False, True, 0, 0, ['skp']], '권한을 빼면 예산 · 비용 · 월 마감은 보관본에도 남지 않고, 다른 변경은 보관', [v0, v]); E.close()

    # 7) 많은 기록에서도 가볍게
    ms = a.evaluate("()=>{const F=__tw.f();for(let i=0;i<8000;i++)DB.rtd['Z'+i+'|2027-01-01']={id:'Z'+i,at:5,u:5};const t=performance.now();window.__rec.recLocal(new Map());const x=performance.now();window.__rec.recLocal(new Map());const y=performance.now();for(let i=0;i<8000;i++)delete DB.rtd['Z'+i+'|2027-01-01'];return [Math.round(x-t),Math.round(y-x)]}"); print('     8,000건 비교', ms); check(ms[1] < 120, '변경되지 않은 기록은 다시 만들지 않음', ms)

    # 8) 영어 · 휴대폰
    b.close(); D = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844}); D.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); assert api(D, 'POST', 'login', login).ok
    d = new(D, 'd', "localStorage.setItem('sdLang','en');"); ready(d); d.evaluate("window.__bclHold=1"); ps(d, 'bdg', 'O1|2027|b', dict(v=dict(pr=[5] * 12))); ps(a, 'bdg', 'O1|2027|b', dict(v=dict(pr=[6] * 12))); push(a); d.evaluate("window.__bclHold=0"); sync(d); d.wait_for_function("window.__bcl.BCL.conf.size===1", timeout=20000); dlg(d); t = d.inner_text('.bclwrap')
    k = re.sub('가상메이커|가상본부', '', t); check(not re.search('[가-힣]', k) and 'Station records' in t and 'month 1' in t, '영어 화면에 한국어 없음', t); x = d.evaluate("[document.documentElement.scrollWidth,innerWidth,[...document.querySelectorAll('.bclwrap *')].filter(e=>e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline').length]"); check(x[0] <= x[1], '휴대폰: 가로 넘침 없음', x); d.screenshot(path=f'{sh}/287_en.png')
    v = d.evaluate("()=>window.__rec.recNames()"); check(not [x for x in v if re.search('[가-힣]', x)], '영어: 칸 이름 · 기본 계정 · 판매 보고 항목 · 공항 정보에 한국어 없음', [x for x in v if re.search('[가-힣]', x)])
    check(not errs, '화면 오류 없음', errs[:4])
    for x in (A, B, C, D): x.close()

if __name__ == '__main__':
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test'), stdout=subprocess.PIPE)
    try:
        server.stdout.readline()
        with sync_playwright() as pw:
            br = pw.chromium.launch(); run(br); br.close()
    finally:
        server.terminate()
    print('\n== shot287:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD)
    sys.exit(1 if BAD else 0)
