"""3.197.0 메모 · 부정기편 · 단체 · 월 목표를 서버에서 함께 사용 — 시작 · 받기 · 합치기 · 선택 · 금액 · 권한 · 계정 · 다른 창 · 해제 · 영어 · 휴대폰. 가상 자료 · 로컬 서버만."""
import json, os, re, secrets, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8885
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
    def user(ctx, lid, sys_):
        t = api(A, 'POST', 'admin/users', dict(lid=lid, nm='가상' + lid, dept='가상영업', role='E', rev=1)).json(); uid = t['user']['id'] if 'user' in t else t['id']; pw = secrets.token_hex(12) + 'Bb2!'
        for s, l in sys_: r = api(A, 'POST', 'acl', dict(wk='u', who=uid, sys=s, lvl=l, scope='all', depts=[])); assert r.ok, r.text()
        assert api(ctx, 'POST', 'login', dict(lid=lid, pw=t['tmp'])).ok and api(ctx, 'POST', 'pw', dict(old=t['tmp'], pw=pw)).ok; return dict(lid=lid, pw=pw, uid=uid)
    assert api(A, 'POST', 'admin/bc/on').ok and api(A, 'POST', 'bc/save', dict(rid='seed', rows=[dict(tb='inst', k='VL1000|2027-01-10|ICN', rv=0, d1='2027-01-10', stn='ICN', t0='', body=dict(dt=1, fr='ICN', to=''))])).ok and api(A, 'POST', 'admin/bc/live', {'on': True}).ok
    errs = []
    def new(ctx, tag, init=''):
        p = ctx.new_page(); p.on('dialog', lambda d: d.accept()); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e))); p.add_init_script("window.__bclHold=1;" + init); p.goto(U)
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

    # 1) 시작 전: 기기마다 저장
    a = new(A, 'a'); put(a, dict(grp={'G1': G0(1, fare=300000), 'G2': G0(2, irb=5000, ty='I')}, chx={'X1': X0(1)}, memo={M1: dict(m='메모1', u=1000, by='가상메이커')}, tgt={T1: dict(lf=80, rev=9000000, u=1000)})); ready(a)
    b = new(B, 'b'); put(b, dict(grp={'G9': G0(9)}, memo={M1: dict(m='B의 메모', u=99999999999999, by='가상메이커')})); ready(b)
    check(get(b, 'grp', 'G1') is None and srv('grp', 'G1') is None, '켜기 전에는 기기마다 저장(서버로 보내지 않음)')
    dlg(a); t = a.inner_text('#bclDlgR'); check('기기마다 저장 · 이 기기 2건' in t and a.locator('[data-rkb="mine"]').count() == 13, '상태 창: 종류마다 건수와 시작 단추 · 모두 시작', t); a.screenshot(path=f'{sh}/285_start.png')
    a.evaluate("()=>{window.__rec.recStart(['memo','chx','grp','tgt','bkg'],'mine')}"); m = ok(a); a.wait_for_function("window.__bcl.BCL.rk.size===5&&document.querySelector('#bclDlgR').innerText.includes('사용하기 시작')", timeout=60000); t = a.inner_text('#bclDlgR')
    x = srv('grp', 'G1')['d']; check('단체 · 좌석 블록 2건' in m and t.count('서버에서 함께 사용 중') == 5 and x['amt'] == '{"fare":300000}' and 'fare' not in x['body'] and x['scope'] == 'com', '모두 시작: 이 기기 자료를 등록하고 켜짐 · 금액은 금액 항목에', [m, t, x]); close(a)

    # 2) 다른 기기: 이 기기에만 있던 기록은 보관하고 서버 자료로
    pull(b); v = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak');return [Object.keys(DB.grp).sort(),DB.grp.G1.fare,DB.chx.X1.camt,DB.memo['%s'].m,DB.tgt['%s'].rev,a[a.length-1].why,a[a.length-1].rows.map(r=>r[0]).sort()]})()" % (M1, T1))
    check(v[0] == ['G1', 'G2'] and v[1:6] == [300000, 3000000, '메모1', 9000000, 'kind'] and v[6] == ['rec|grp|G9', 'rec|memo|' + M1], '다른 기기: 서버 자료로 맞추고 이 기기에만 있던 2건은 보관', v)
    dlg(b); b.wait_for_selector('#bclDlgB [data-bclb="put"]'); check('영업 기록' in b.inner_text('#bclDlgB') and '2건' in b.inner_text('#bclDlgB'), '보관한 기록 안내', b.inner_text('#bclDlgB')); close(b)

    # 3) 변경 전달 · 지운 메모 · 삭제한 단체
    edit(a, 'grp', 'G1', dict(s=31)); edit(a, 'memo', M1, dict(m='')); a.evaluate("()=>{__tw.f().grpDel(DB.grp.G2);__tw.f().dirty();}"); push(a); pull(b)
    v = [get(b, 'grp', 'G1')['s'], get(b, 'memo', M1), get(b, 'grp', 'G2').get('del'), srv('memo', M1)]; check(v[0] == 31 and v[1]['m'] == '' and v[2] == 1 and v[3]['del'] == 1, '변경 · 메모 지우기 · 단체 삭제가 다른 기기에 반영', v)
    b.evaluate("()=>{__tw.f().restoreTrash('grp','G2');__tw.f().dirty();}"); push(b); pull(a); check(not get(a, 'grp', 'G2').get('del'), '휴지통에서 복원하면 함께 복원')

    # 4) 같은 기록을 두 기기에서 변경: 다른 칸은 합침 · 같은 칸은 선택
    a.evaluate("window.__bclHold=1"); edit(a, 'grp', 'G1', dict(ag='가상여행사', fare=310000)); edit(b, 'grp', 'G1', dict(s=35, ov={'2027-01-10': dict(s=33)})); push(b); a.evaluate("window.__bclHold=0"); sync(a); push(a); pull(b)
    v = [get(p, 'grp', 'G1') for p in (a, b)]; check(all(x['ag'] == '가상여행사' and x['s'] == 35 and x['fare'] == 310000 and x['ov'] for x in v) and a.evaluate("window.__bcl.BCL.conf.size") == 0, '서로 다른 칸은 합침(금액 포함)', v)
    a.evaluate("window.__bclHold=1"); edit(a, 'grp', 'G1', dict(s=40)); edit(a, 'chx', 'X1', dict(dep=620)); edit(b, 'grp', 'G1', dict(s=45)); edit(b, 'chx', 'X1', dict(arr=750)); push(b); a.evaluate("window.__bclHold=0"); sync(a); a.wait_for_function("window.__bcl.BCL.conf.size===2", timeout=20000); a.wait_for_timeout(400)
    check('확인 필요 2건' in chip(a) and get(a, 'grp', 'G1')['s'] == 40 and srv('grp', 'G1')['d']['body']['s'] == 45, '같은 칸 · 묶인 칸(출발과 도착 시각)을 다르게 변경하면 선택 대기', [chip(a), get(a, 'chx', 'X1')])
    dlg(a); t = a.inner_text('#bclDlgL'); check('가상단체1' in t and '좌석' in t and '도착 시각' in t and '{' not in t, '선택 창: 무엇이 다른지 표시', t); a.screenshot(path=f'{sh}/285_conf.png')
    a.click('[data-bclr="mine"][data-k="rec|grp|G1"]'); a.click('[data-bclr="theirs"][data-k="rec|chx|X1"]'); close(a); push(a); pull(b); check(get(b, 'grp', 'G1')['s'] == 40 and get(a, 'chx', 'X1')['arr'] == 750 and get(a, 'chx', 'X1')['dep'] == 600, '선택한 값으로 저장', [get(b, 'grp', 'G1'), get(a, 'chx', 'X1')])

    # 4-1) 왕복 단체: 한쪽만 겹쳐도 두 기록을 함께 보류하고 함께 선택(GPT P2)
    put(a, dict(grp={'R1': G0(21, id='R1', nm='왕복', rt='R1R', rfn='VL202', rfr='NRT', rto='ICN', r='2027-01-13', fare=500000), 'R1R': G0(22, id='R1R', nm='왕복', pid='R1', leg='R', fn='VL202', fr='NRT', to='ICN', f='2027-01-13', t='2027-01-13')})); push(a); pull(b)
    for how in ('theirs', 'mine'):
        n = {'theirs': 1, 'mine': 2}[how]; a.evaluate("window.__bclHold=1"); edit(a, 'grp', 'R1', dict(nm=f'이름{n}', fare=500000 + n)); edit(a, 'grp', 'R1R', dict(nm=f'이름{n}')); edit(b, 'grp', 'R1', dict(fare=600000 + n)); push(b); a.evaluate("window.__bclHold=0"); sync(a); a.wait_for_function("window.__bcl.BCL.conf.has('rec|grp|R1')", timeout=20000); a.wait_for_timeout(2500)
        held = srv('grp', 'R1R')['d']['body']['nm']; dlg(a); a.click(f'[data-bclr="{how}"][data-k="rec|grp|R1"]'); close(a); push(a); pull(b); v = [srv('grp', k)['d']['body']['nm'] for k in ('R1', 'R1R')] + [get(p, 'grp', k)['nm'] for p in (a, b) for k in ('R1', 'R1R')]
        check(held == '왕복' and set(v) == {'왕복' if how == 'theirs' else '이름2'}, f'왕복 단체: 가는 편이 겹치면 오는 편도 보류하고 함께 선택({how})', [held, v])

    # 5) 자료가 그냥 없어진 것은 삭제로 보지 않음 · 다른 창의 옛 값으로 되돌아가지 않음
    a.evaluate("()=>{delete DB.grp.G1;__tw.f().dirty();}"); a.wait_for_timeout(2500); push(a); check((get(a, 'grp', 'G1') or {}).get('s') == 40 and not srv('grp', 'G1')['del'], '화면 자료에서 없어진 기록은 서버 값으로 다시 채움', get(a, 'grp', 'G1'))
    v = a.evaluate("()=>{const o=JSON.parse(JSON.stringify(DB.grp.G1));o.s=1;o.u-=5;__tw.f().mergeShare({grp:{G1:o}},1);const own=DB.grp.G1.s;o.u+=1e9;__tw.f().mergeShare({grp:{G1:o}});return [own,DB.grp.G1.s,Object.keys(__tw.f().shareData().grp).length]}"); check(v == [40, 40, 0], '공유 폴더 · 공유 파일로는 보내지도 받지도 않음 · 다른 창의 옛 값은 지지 않음', v)

    # 6) 매출 권한이 없는 직원: 금액이 보이지 않고, 다른 칸을 수정해도 금액 유지
    w1 = user(C, 'worker1', [('ops', 3), ('com', 3)]); c = new(C, 'c'); put(c, dict(grp={'G8': G0(8, fare=777)})); ready(c)
    v = c.evaluate("[DB.grp.G1.fare??null,DB.chx.X1.camt??null,DB.tgt['%s'].rev??null,DB.tgt['%s'].lf,JSON.stringify([...window.__bcl.BCL.srv.values()]).includes('310000')]" % (T1, T1)); check(v == [None, None, None, 80, False], '매출 권한이 없으면 금액을 받지 않음', v)
    edit(c, 'grp', 'G1', dict(pic='가상담당')); c.evaluate("()=>{const t=DB.tgt['ICN–NRT|2027-01'];delete t.lf;t.u=Date.now();__tw.f().dirty();}"); push(c); pull(a); v = [get(a, 'grp', 'G1'), get(a, 'tgt', T1), chip(c)]
    check(v[0]['pic'] == '가상담당' and v[0]['fare'] == 310000 and v[1]['rev'] == 9000000 and 'lf' not in v[1] and '서버 저장됨' in v[2], '다른 칸만 수정: 서버의 금액은 그대로', v)
    c.evaluate("()=>{go('gpl');}"); c.wait_for_timeout(400); c.evaluate("()=>{document.querySelector('[data-gpe=\"G1\"]').click();}"); c.wait_for_timeout(300); v = c.evaluate("[document.getElementById('gpFareW').hidden,document.getElementById('gpIrbW').hidden,document.getElementById('gpTbl').innerText.includes('운임')]"); check(v == [True, True, False], '단체 화면: 운임 칸이 없음', v); c.screenshot(path=f'{sh}/285_nofare.png')
    # 수정 창을 연 뒤 다른 직원이 변경 → 저장하지 않고 안내
    edit(a, 'grp', 'G1', dict(s=52)); push(a); pull(c); c.fill('#gpMemo', '늦은 저장'); c.click('#gpFSave'); c.wait_for_timeout(300); check('다른 사용자가' in c.inner_text('#gpFMsg') and get(c, 'grp', 'G1')['s'] == 52, '수정하는 동안 변경된 기록은 덮어쓰지 않고 안내', [c.inner_text('#gpFMsg'), get(c, 'grp', 'G1')])
    c.keyboard.press('Escape'); c.wait_for_timeout(200)

    # 6-1) 매출 권한을 준 후 빼면(기록은 변경되지 않음) 받아 둔 금액과 열린 수정 창의 금액도 없어짐(GPT P1 · P2)
    assert api(A, 'POST', 'acl', dict(wk='u', who=w1['uid'], sys='rev', lvl=3, scope='all', depts=[])).ok; c.evaluate("window.__bcl.BCL.aclT=0"); sync(c); c.wait_for_function("DB.grp.G1.fare===310000", timeout=20000); c.wait_for_function(IDLE, timeout=20000)
    c.evaluate("()=>{go('gpl');document.querySelector('[data-gpe=\"G1\"]').click();}"); c.wait_for_timeout(300); v0 = c.input_value('#gpFare')
    for g in api(A, 'GET', 'acl').json()['rows']:
        if g.get('who') == w1['uid'] and g.get('sys') == 'rev': assert api(A, 'POST', f"acl/{g['id']}/del").ok
    c.evaluate("window.__bcl.BCL.aclT=0"); sync(c); c.wait_for_function("DB.grp.G1.fare==null&&window.__bcl.BCL.ready&&!window.__bcl.BCL.busy", timeout=20000)
    v = c.evaluate("[document.getElementById('gpFare').value,document.getElementById('gpFareW').hidden,DB.chx.X1.camt??null,DB.tgt['%s'].rev??null,JSON.stringify([...window.__bcl.BCL.srv.values()]).includes('310000')]" % T1); check(v0 == '310,000' and v == ['', True, None, None, False], '매출 권한을 빼면 기록이 변경되지 않아도 화면과 수정 창의 금액이 없어짐', [v0, v]); c.keyboard.press('Escape')

    # 7) 영업 권한이 없어지면 단체 · 목표가 화면에서 없어지고 저장도 막힘
    for g in api(A, 'GET', 'acl').json()['rows']:
        if g.get('who') == w1['uid'] and g.get('sys') == 'com': r = api(A, 'POST', f"acl/{g['id']}/del"); assert r.ok, r.text()
    c.evaluate("()=>{window.__bcl.BCL.needPull=1;window.__bcl.bclRun();}"); c.wait_for_function("window.__bcl.BCL.hid.size===2&&!window.__bcl.BCL.busy", timeout=20000); v = c.evaluate("[Object.keys(DB.grp).length,Object.keys(DB.tgt).length,Object.keys(DB.chx).length,window.__rec.recCan('grp'),window.__rec.recCan('chx')]"); check(v == [0, 0, 1, False, True], '영업 권한이 없으면 단체 · 목표는 화면에 남지 않음', v)
    c.close()

    # 8) 같은 기기에서 다른 계정: 앞 계정의 보내지 않은 변경은 그 계정에 보관
    assert api(A, 'POST', 'acl', dict(wk='u', who=w1['uid'], sys='com', lvl=3, scope='all', depts=[])).ok
    b.evaluate("window.__bclHold=1"); edit(b, 'grp', 'G1', dict(fare=999999)); b.wait_for_timeout(900); b.close(); assert api(B, 'POST', 'login', dict(lid=w1['lid'], pw=w1['pw'])).ok; b = new(B, 'b2'); ready(b)
    v = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak'),x=a[a.length-1];return [DB.grp.G1.fare??null,x.why,x.uid!==window.__g.GS.me.id,JSON.parse(x.rows.find(r=>r[0]==='rec|grp|G1')[1].amt).fare]})()"); check(v == [None, 'ctx', True, 999999], '다른 계정으로 로그인: 금액은 남지 않고 앞 계정의 변경은 그 계정에 보관', v)
    dlg(b); check('999' not in b.inner_text('#bclDlgB') and '계정 또는 권한' not in b.inner_text('#bclDlgB'), '앞 계정의 보관본은 보이지 않음', b.inner_text('#bclDlgB')); close(b); b.close(); assert api(B, 'POST', 'login', login).ok; b = new(B, 'b3'); ready(b); check(get(b, 'grp', 'G1')['fare'] == 310000, '돌아오면 서버의 금액', get(b, 'grp', 'G1'))
    dlg(b); b.wait_for_selector('#bclDlgB [data-bclb="put"]'); b.locator('#bclDlgB [data-bclb="put"]').first.click(); b.wait_for_function("window.__bcl.BCL.conf.size===1&&document.querySelector('[data-bclr]')", timeout=15000); t = b.inner_text('#bclDlgL'); check('999,999' in t and '단체 운임' in t, '보관한 변경을 불러와서 비교', t); b.click('[data-bclr="theirs"]'); close(b); push(b)

    # 9) 3.196.0의 기록(영업 기록이 없는 확정본)에서 이어서 열기 · 기기 종료 뒤 이어 보내기
    b.evaluate("window.__bclHold=1"); edit(b, 'grp', 'G1', dict(memo='끊긴 사이')); b.wait_for_timeout(900)
    b.evaluate("(async()=>{const K=window.__bcl.bclKv,s=await K('state');s.fmt=undefined;s.rk=undefined;for(const k of [...s.srv.keys()])if(k.startsWith('rec|'))s.srv.delete(k);await K('state',s);})()"); b.close(); b = new(B, 'b4'); ready(b)
    v = b.evaluate("(async()=>{const s=await window.__bcl.bclKv('state');return [s.fmt,s.rk.length,DB.grp.G1.memo,[...s.srv.keys()].filter(k=>k.startsWith('rec|')).length>=4]})()"); check(v == [3, 5, '', True], '이전 판의 기록에서 열면 전체를 한 번 받아 맞춤(이 기기의 다른 값은 보관)', v)
    b.evaluate("window.__bclHold=1"); edit(b, 'grp', 'G1', dict(memo='이어 보내기')); b.wait_for_timeout(1800); s9 = b.evaluate("[DB.grp.G1.memo,window.__tw.SAVING]"); b.close(); b = new(B, 'b5'); m9 = get(b, 'grp', 'G1')['memo']; ready(b); push(b); check(srv('grp', 'G1')['d']['body']['memo'] == '이어 보내기', '창을 닫았다 열어도 이어서 보냄', [s9, m9, get(b, 'grp', 'G1'), srv('grp', 'G1')])

    # 10) 부정기편의 공항이 없는 기기 · 편성 비교 기준
    pull(a); a.evaluate("()=>{DB.stn.ZZV={n:'가상공항',z:'Asia/Seoul',kr:1};}"); put(a, dict(chx={'X7': X0(7, to='ZZV', stn={'ZZV': {'n': '가상공항', 'z': 'Asia/Seoul', 'kr': 1}})})); push(a); pull(b); v = b.evaluate("[DB.stn.ZZV&&DB.stn.ZZV.tmp,!!window.__bs.bsLocal().stn.ZZV,DB.chx.X7.to]"); check(v == [1, False, 'ZZV'], '없는 공항은 표시용으로만 넣고 기준 변경으로 보지 않음', v)

    # 11) 해제: 각 기기 저장으로 · 서버 자료로 다시 시작
    dlg(a); a.click('[data-rkb="off"][data-k="memo"]'); ok(a); a.wait_for_function("!window.__bcl.BCL.rk.has('memo')", timeout=20000); a.wait_for_timeout(400); edit(a, 'memo', 'VL202|2027-01-11|ICN', dict(m='이 기기만')); a.wait_for_timeout(1500); check(srv('memo', 'VL202|2027-01-11|ICN') is None and '기기마다 저장' in a.inner_text('#bclDlgR'), '해제하면 이 기기에만 저장', a.inner_text('#bclDlgR'))
    a.evaluate("window.__bcl.BCL.rk.size"); edit(a, 'memo', M1, dict(m='다시')); pull(b); close(a); check(not b.evaluate("window.__bcl.BCL.rk.has('memo')"), '다른 기기도 해제'); edit(b, 'memo', M1, dict(m='B')); b.wait_for_timeout(800)
    dlg(a); a.locator('[data-rkb="mine"][data-k="memo"]').first.click(); ok(a); a.wait_for_function("window.__bcl.BCL.rk.has('memo')", timeout=30000); pull(b); check(get(b, 'memo', M1)['m'] == '다시' and srv('memo', 'VL202|2027-01-11|ICN')['d']['body']['m'] == '이 기기만', '다시 시작하면 등록한 자료로', get(b, 'memo', M1)); close(a)

    # 12) 영어 · 휴대폰
    b.close(); D = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844}); D.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); assert api(D, 'POST', 'login', login).ok
    d = new(D, 'd', "localStorage.setItem('sdLang','en');"); ready(d); d.evaluate("window.__bclHold=1"); edit(d, 'chx', 'X1', dict(dep=640, cst='Q')); edit(a, 'chx', 'X1', dict(dep=650)); push(a); d.evaluate("window.__bclHold=0"); sync(d); d.wait_for_function("window.__bcl.BCL.conf.size===1", timeout=20000); dlg(d); t = d.inner_text('.bclwrap')
    check(not re.search('[가-힣]', t.replace('가상메이커', '')) and 'Shared records' in t and 'Departure' in t, '영어 화면에 한국어 없음', t); w = d.evaluate("[document.documentElement.scrollWidth,innerWidth]"); check(w[0] <= w[1], '휴대폰: 가로 넘침 없음', w); d.screenshot(path=f'{sh}/285_en.png')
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
    print('\n== shot285:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD)
    sys.exit(1 if BAD else 0)
