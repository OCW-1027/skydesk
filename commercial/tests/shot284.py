"""3.196.0 스케줄 · 기재 기준을 서버에서 함께 사용 — 등록 · 받기 · 합치기 · 선택 · 끊김 · 손상 · 권한 · 영어 · 휴대폰. 가상 자료 · 로컬 서버만."""
import json, os, re, secrets, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8884
U = f'http://localhost:{PORT}/'
H = {'Origin': U[:-1], 'X-G': '1'}
HERE = Path(__file__).resolve().parent
BAD = []

def check(v, txt, x=None):
    if v: print('ok  ', txt)
    else:
        BAD.append(txt); print('FAIL', txt, '' if x is None else str(x)[:500])

K = lambda i: f'VL{1000 + i}|2027-01-10|ICN'

def run(browser):
    A, B = [browser.new_context(service_workers='block', viewport={'width': 1366, 'height': 900}) for _ in range(2)]
    login = dict(lid='testmaker', pw=secrets.token_hex(15) + 'Aa1!')
    for context, action, data in [(A, 'setup', dict(login, nm='가상메이커', dept='가상지점')), (B, 'login', login)]:
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort())
        assert context.request.post(U + 'api/g/' + action, headers=H, data=data).ok
    def api(c, m, p, d=None):
        for i in range(3):   # 쉬던 연결이 끊긴 경우만 다시(시험용 서버)
            try: return c.request.post(U + 'api/g/' + p, headers=H, data=d or {}) if m == 'POST' else c.request.get(U + 'api/g/' + p)
            except Exception as e:
                if 'hang up' not in str(e) and 'ECONNRESET' not in str(e) or i == 2: raise
    assert api(A, 'POST', 'admin/bc/on').ok
    rows = [dict(tb='inst', k=K(i), rv=0, d1='2027-01-10', stn='ICN', t0='', body=dict(dt=i, fr='ICN', to='')) for i in range(3)]
    assert api(A, 'POST', 'bc/save', dict(rid='seed', rows=rows)).ok and api(A, 'POST', 'admin/bc/live', {'on': True}).ok
    ver = lambda: api(A, 'GET', 'admin/bc').json()['base_v']
    errs = []
    def new(context, tag, init=''):
        p = context.new_page(); p.on('dialog', lambda d: d.accept()); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e)))
        p.gets = []; p.on('request', lambda q: p.gets.append(q.url) if '/api/g/bc/base' in q.url else None)
        p.add_init_script("window.__bclHold=1;" + init); p.goto(U)
        p.wait_for_function("window.__g?.GS?.me?.mk && typeof go==='function' && window.__bs")
        p.evaluate("()=>{DB.ui.autoAsg=0;__tw.f().dirty();go('chart');}"); p.wait_for_timeout(900); return p
    def sync(p): p.evaluate("window.__g.sync()")
    def ready(p, t=30000):
        p.evaluate("window.__bclHold=0"); sync(p); p.wait_for_function("(()=>{const s=window.__bcl.bclStat(),B=window.__bs.BS;return s.ready&&!window.__bcl.BCL.busy&&!window.__bcl.BCL.needPull&&!B.need&&!B.busy&&!window.__tw.SAVING})()", timeout=t)
    dep = lambda p, i: p.evaluate("i=>{const x=DB.pats.find(x=>x.id===i);return x?x.dep:null}", i)
    seat = lambda p, i: p.evaluate("i=>DB.pats[i].id", i)
    def ch(p, i, d): p.evaluate("([i,d])=>{DB.pats.find(x=>x.id===i).dep=d;__tw.f().dirty();}", [i, d])
    chip = lambda p: p.inner_text('#bclChip')
    st = lambda p: p.evaluate("(()=>{const B=window.__bs.BS,e=window.__bs.bsEdits();return {sv:B.sv,av:B.av,conf:B.conf?1:0,n:e?e.n:null,err:B.err,clean:window.__bs.bsClean(),v:DB.bsv&&DB.bsv.v}})()")
    def dlg(p):
        p.click('#bclChip'); p.wait_for_selector('#bclDlgM h4')
    def close(p): p.keyboard.press('Escape'); p.wait_for_timeout(200)
    def press(p, k):
        p.click(f'#bclDlgM [data-bsb="{k}"]'); p.wait_for_selector('#cfm:not([hidden])', timeout=5000); m = p.inner_text('#cfmMsg'); p.click('#cfmOk'); return m
    sh = os.environ.get('SHOT', '/tmp/k')

    # 1) 등록된 기준이 없음 → 안내 · 이 기기의 기준 등록
    a = new(A, 'a'); ready(a); P = [seat(a, i) for i in range(6)]
    check(st(a)['sv'] == 0 and st(a)['clean'], '등록된 기준이 없으면 전처럼 이 기기의 기준을 사용', st(a))
    dlg(a); check('각자의 스케줄' in a.inner_text('#bclDlgM') and a.locator('[data-bsb="pub"]').count() == 1, '상태 창에 안내와 등록 단추', a.inner_text('#bclDlgM')[:200])
    m = press(a, 'pub'); a.wait_for_function("window.__bs.BS.sv===1&&!window.__bs.BS.busy", timeout=30000); a.wait_for_timeout(500)
    check(ver() == 1 and st(a)['clean'] and '전 직원' in m and '1판' in a.inner_text('#bclDlgM'), '이 기기의 기준을 1판으로 등록', [st(a), m]); a.screenshot(path=f'{sh}/284_a1.png'); close(a)

    # 2) 다른 기기: 처음에는 이 기기의 기준을 보관하고 서버 기준으로
    b = new(B, 'b'); d0 = dep(a, P[0]); ch(b, P[0], d0 + 7); b.wait_for_timeout(900); ready(b)
    check(dep(b, P[0]) == d0 and st(b)['v'] == 1 and len(b.evaluate("window.__bcl.bclKv('bbak')")) == 1, '다른 기기는 서버 기준으로 맞추고 이전 기준은 보관', [dep(b, P[0]), d0, st(b)])

    # 3) 변경은 등록하기 전까지 이 기기에만 · 등록하면 다른 기기에 반영
    ch(a, P[1], 601); a.wait_for_function("document.getElementById('bclChip').textContent==='기준 변경 미등록'", timeout=15000); sync(b); b.wait_for_timeout(800)
    check(dep(b, P[1]) != 601 and st(a)['n'] == 1 and not st(a)['clean'], '등록 전: 다른 기기에는 없음 · 상태 표시 「기준 변경 미등록」', [dep(b, P[1]), st(a)])
    v = a.evaluate("window.__bcl.BCL.sig&&window.__bcl.bclSettle()"); check(v is False, '등록하지 않은 기준 변경이 있으면 편성 비교를 맡지 않음', v)
    dlg(a); t = a.inner_text('#bclDlgM'); check('스케줄 변경 1' in t, '무엇이 변경되었는지 표시', t[:300]); m = press(a, 'pub'); a.wait_for_function("window.__bs.BS.sv===2&&!window.__bs.BS.busy", timeout=30000); close(a)
    sync(b); b.wait_for_function("DB.bsv.v===2&&!window.__bs.BS.need&&!window.__bcl.BCL.busy", timeout=20000); check(dep(b, P[1]) == 601 and st(b)['clean'] and '변경 1' in m, '등록하면 다른 기기에 자동 반영', [dep(b, P[1]), st(b), m])
    n = [x for x in api(A, 'GET', 'sync?ev=0&cv=').json()['bc'].items()]; check(dict(n)['base'] == 2 and dict(n)['cmp'] >= 1, '동기화 신호에 기준 판 · 편성 비교 일감', n)

    # 4) 겹치지 않는 변경은 합침
    ch(b, P[2], 702); b.wait_for_timeout(700); a.evaluate("()=>{DB.tails[0].seats=199;__tw.f().dirty();}"); ch(a, P[3], 703); a.wait_for_timeout(700)
    a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("window.__bs.BS.sv===3&&!window.__bs.BS.busy", timeout=30000)
    sync(b); b.wait_for_function("DB.bsv.v===3&&!window.__bs.BS.need&&!window.__bcl.BCL.busy", timeout=20000); b.wait_for_timeout(600)
    check(dep(b, P[3]) == 703 and dep(b, P[2]) == 702 and b.evaluate("DB.tails[0].seats") == 199 and st(b)['n'] == 1, '서로 다른 곳을 변경: 새 기준을 반영하고 내 변경도 유지', [dep(b, P[3]), dep(b, P[2]), st(b)])

    # 5) 같은 칸을 다르게 변경 → 선택 대기(반영하지 않음) · 편별 변경은 계속 저장
    ch(a, P[2], 712); a.wait_for_timeout(600); a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("window.__bs.BS.sv===4&&!window.__bs.BS.busy", timeout=30000)
    sync(b); b.wait_for_function("!!window.__bs.BS.conf", timeout=20000); b.wait_for_timeout(500)
    b.evaluate("k=>{begin();setI(k,{dt:77});end();__tw.f().dirty();}", K(1)); b.wait_for_timeout(2500)
    r = api(A, 'POST', 'bc/rows', dict(keys=[['inst', K(1)]])).json()['rows'][0]['d']['body']['dt']
    check(dep(b, P[2]) == 702 and st(b)['v'] == 3 and '확인 필요 1건' in chip(b) and r == 77, '같은 칸을 다르게 변경: 덮지 않고 선택 대기 · 편별 변경은 계속 저장', [dep(b, P[2]), st(b), chip(b), r])
    dlg(b); check('선택이 필요합니다' in b.inner_text('#bclDlgM'), '상태 창에 두 가지 선택', b.inner_text('#bclDlgM')[:200]); b.screenshot(path=f'{sh}/284_conf.png')
    b.click('[data-bsb="mine"]'); b.wait_for_function("DB.bsv.v===4&&!window.__bs.BS.busy", timeout=20000); check(dep(b, P[2]) == 702 and st(b)['n'] == 1 and not st(b)['conf'], '「내 변경 유지」: 등록하지 않은 변경으로 남음', [dep(b, P[2]), st(b)])
    b.wait_for_timeout(500); press(b, 'srv'); b.wait_for_function("window.__bs.bsClean()", timeout=20000); check(dep(b, P[2]) == 712, '「서버 기준 사용」: 서버 값으로', dep(b, P[2]))
    b.wait_for_timeout(300); n = b.locator('[data-bsb="put"]').count(); press(b, 'put'); b.wait_for_function("window.__bs.bsEdits().n===1", timeout=20000); check(n >= 2 and dep(b, P[2]) == 702, '보관한 기준을 불러오면 다시 등록하지 않은 변경으로', [n, dep(b, P[2])]); press(b, 'srv'); b.wait_for_function("window.__bs.bsClean()", timeout=20000); close(b)

    # 6) 두 기기가 같은 번호로 새 스케줄을 추가 → 둘 다 남음
    add = "([fn,d])=>{const s=DB.pats[0];DB.pats.push(Object.assign({},s,{id:'P999001',fn,dep:d}));__tw.f().dirty();}"
    b.evaluate(add, ['ZZ902', 640]); b.wait_for_timeout(600); a.evaluate(add, ['ZZ901', 630]); a.wait_for_timeout(600); a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("window.__bs.BS.sv===5&&!window.__bs.BS.busy", timeout=30000)
    sync(b); b.wait_for_function("DB.bsv.v===5&&!window.__bs.BS.need&&!window.__bcl.BCL.busy", timeout=20000); v = b.evaluate("DB.pats.filter(p=>/^ZZ90/.test(p.fn)).map(p=>[p.fn,p.id])")
    check(sorted(x[0] for x in v) == ['ZZ901', 'ZZ902'] and v[0][1] != v[1][1] and st(b)['n'] == 1, '새 스케줄 번호가 겹쳐도 둘 다 남고 번호를 나눔', v)

    # 7) 등록 응답이 끊김 → 다시 확인하면 등록된 판을 그대로 사용
    b.route('**/api/g/bc/pub/done', lambda r: (r.fetch(), r.abort())); b.evaluate("()=>{window.__bs.bsPublish();}"); b.wait_for_selector('#cfm:not([hidden])'); b.click('#cfmOk'); b.wait_for_function("!window.__bs.BS.busy&&window.__bs.BS.sv===6&&window.__bs.bsClean()", timeout=40000); b.unroute('**/api/g/bc/pub/done')
    check(ver() == 6 and st(b)['n'] == 0, '등록 완료 응답이 끊겨도 한 번만 등록', [ver(), st(b)]); sync(a); a.wait_for_function("DB.bsv.v===6&&!window.__bs.BS.need&&!window.__bcl.BCL.busy", timeout=20000)

    # 8) 최신 판을 모르고 등록 → 거절 · 받은 후 다시 확인
    a.evaluate("window.__bclHold=1"); ch(a, P[4], 804); ch(b, P[5], 805); b.wait_for_timeout(600); b.evaluate("()=>{window.__bs.bsPublish();}"); b.wait_for_selector('#cfm:not([hidden])'); b.click('#cfmOk'); b.wait_for_function("window.__bs.BS.sv===7&&!window.__bs.BS.busy", timeout=30000)
    a.evaluate("window.__bclHold=0"); a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("DB.bsv.v===7&&!window.__bs.BS.busy", timeout=40000); a.wait_for_timeout(500)
    check(ver() == 7 and dep(a, P[4]) == 804 and dep(a, P[5]) == 805 and st(a)['n'] == 1, '옛 판에서 등록하면 거절하고, 새 기준을 받아 합친 뒤 다시 확인', [ver(), dep(a, P[4]), dep(a, P[5]), st(a)])

    # 9) 자료가 손상되면 반영하지 않음 · 편별 변경은 계속 받음
    def brk(r):
        x = r.fetch(); j = x.json(); j['hash'] = '0' * 64 if 'body' in j else j['hash']; r.fulfill(response=x, body=json.dumps(j))
    b.route('**/api/g/bc/base?i=*', brk); a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("window.__bs.BS.sv===8&&!window.__bs.BS.busy", timeout=30000)
    a.evaluate("k=>{begin();setI(k,{dt:99});end();__tw.f().dirty();}", K(2)); a.wait_for_timeout(2500); sync(b); b.wait_for_function("DB.inst['%s'].dt===99" % K(2), timeout=20000)
    check(st(b)['err'] == 'bad' and st(b)['v'] == 7 and dep(b, P[4]) != 804, '손상된 기준은 반영하지 않고 편별 변경은 계속 받음', st(b)); dlg(b); check('읽지 못했습니다' in b.inner_text('#bclDlgM'), '손상 안내', b.inner_text('#bclDlgM')[:200]); close(b)
    b.unroute('**/api/g/bc/base?i=*'); b.evaluate("window.__bs.BS.holdT=0"); sync(b); b.wait_for_function("DB.bsv.v===8&&window.__bs.bsClean()", timeout=20000); check(dep(b, P[4]) == 804 and st(b)['clean'], '다시 받으면 반영', st(b))

    # 10) 다시 열어도 다시 받지 않음 · 등록하지 않은 변경 유지 · 신호가 같으면 요청 0
    ch(b, P[0], 900); b.wait_for_timeout(1200); b.close(); b = new(B, 'b2'); ready(b); b.wait_for_timeout(500)
    check(not b.gets and dep(b, P[0]) == 900 and st(b)['n'] == 1 and st(b)['v'] == 8, '다시 열어도 받지 않고 등록하지 않은 변경을 유지', [b.gets, st(b)]); sync(b); b.wait_for_timeout(600); check(not b.gets, '판이 같으면 요청 없음', b.gets)
    b.evaluate("window.__bcl.bclKv('base',null)"); b.close(); b = new(B, 'b3'); ready(b); check(st(b)['n'] == 1 and dep(b, P[0]) == 900 and st(b)['v'] == 8, '비교 기준점이 없어지면 서버에서 다시 받고 내 변경은 그대로', [st(b), dep(b, P[0])])

    # 11) 등록 권한이 없는 직원: 등록 단추 없음 · 상태 표시 그대로
    b.evaluate("()=>{window.__bs.BS.bw=0;}"); sync(b); b.wait_for_timeout(500); b.evaluate("window.__bcl.bclRun()"); b.wait_for_timeout(500); dlg(b); t = b.inner_text('#bclDlgM')
    check('서버 저장됨' in chip(b) and b.locator('[data-bsb="pub"]').count() == 0 and '운항 관리 권한' in t, '권한이 없으면 등록 단추 없이 안내', [chip(b), t[:200]]); close(b)
    # 11-1) 받는 사이(기기 저장을 기다리는 동안)에 편집해도 사라지지 않음(GPT P1)
    b.evaluate("window.__bs.bsPick('srv')"); b.wait_for_function("window.__bs.bsClean()", timeout=20000); s0 = b.evaluate("DB.tails[3].seats")
    b.evaluate("()=>{const p=IDBObjectStore.prototype,o=p.put;window.__hit=0;p.put=function(v,k){if(this.name==='kv'&&k==='base'&&!window.__hit){window.__hit=1;DB.tails[3].seats=77;__tw.f().dirty();}return o.apply(this,arguments);};window.__pt=()=>{p.put=o;};}")
    ch(a, P[1], 602); a.wait_for_timeout(600); a.evaluate("()=>{window.__bs.bsPublish();}"); a.wait_for_selector('#cfm:not([hidden])'); a.click('#cfmOk'); a.wait_for_function("window.__bs.BS.sv===9&&!window.__bs.BS.busy", timeout=30000)
    sync(b); b.wait_for_function("DB.bsv.v===9&&!window.__bs.BS.need", timeout=20000); b.evaluate("window.__pt()"); v = b.evaluate("[window.__hit,DB.tails[3].seats]")
    check(v == [1, 77] and s0 != 77 and dep(b, P[1]) == 602 and st(b)['n'] == 1, '새 기준을 반영하는 사이에 편집한 값도 남음', [v, s0, dep(b, P[1]), st(b)])
    # 11-2) 같은 기기에서 다른 계정으로 로그인: 앞 계정의 등록하지 않은 변경은 그 계정에 보관(GPT P1)
    pw2 = secrets.token_hex(12) + 'Bb2!'; t = api(A, 'POST', 'admin/users', dict(lid='tester2', nm='가상관리자', dept='가상지점', role='A')).json(); uid2 = t['user']['id'] if 'user' in t else t['id']; t = t['tmp']; r = api(A, 'POST', 'acl', dict(wk='u', who=uid2, sys='ops', lvl=4, scope='all', depts=[])); check(r.ok, '두 번째 계정에 운항 관리 권한', r.text()[:200]); b.wait_for_timeout(900); b.close()
    assert B.request.post(U + 'api/g/login', headers=H, data=dict(lid='tester2', pw=t)).ok and api(B, 'POST', 'pw', dict(old=t, pw=pw2)).ok
    def new2(tag):
        p = B.new_page(); p.on('dialog', lambda d: d.accept()); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e))); p.gets = []; p.add_init_script("window.__bclHold=1"); p.goto(U)
        p.wait_for_function("window.__g?.GS?.me && typeof go==='function' && window.__bs"); p.evaluate("()=>{DB.ui.autoAsg=0;go('chart');}"); p.wait_for_timeout(900); return p
    b = new2('b4'); ready(b); b.wait_for_timeout(600); v = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bbak');return [DB.tails[3].seats,a[a.length-1].data.tails[3].seats,a[a.length-1].uid!==window.__g.GS.me.id]})()")
    check(v == [s0, 77, True] and st(b)['clean'], '다른 계정으로 로그인: 서버 기준으로 맞추고 앞 계정의 변경은 그 계정에 보관', [v, st(b)]); dlg(b); check(b.locator('#bclDlgM [data-bsb="put"]').count() == 0, '앞 계정의 보관본은 다른 계정에 보이지 않음'); close(b); b.close()
    assert B.request.post(U + 'api/g/login', headers=H, data=login).ok; b = new(B, 'b5'); ready(b); dlg(b); n = b.locator('#bclDlgM [data-bsb="put"]').count(); press(b, 'put') if n == 1 else (b.locator('#bclDlgM [data-bsb="put"]').first.click(), b.wait_for_selector('#cfm:not([hidden])'), b.click('#cfmOk')); b.wait_for_function("window.__bs.bsEdits().n===1", timeout=20000)
    check(b.evaluate("DB.tails[3].seats") == 77, '본인 계정으로 돌아오면 보관한 변경을 불러올 수 있음', [n, b.evaluate("DB.tails[3].seats")]); close(b); b.evaluate("window.__bs.bsPick('srv')"); b.wait_for_function("window.__bs.bsClean()", timeout=20000)
    # 11-3) 편성 비교를 계산하는 사이 기재를 변경하면 그 결과는 저장하지 않음(GPT P2)
    sync(a); a.wait_for_function("window.__bs.bsClean()&&!window.__bcl.BCL.busy", timeout=20000); a.evaluate("(async()=>{__CW.cfg=await window.__g.gApi('GET','crew/cfg');await window.__g.gApi('POST','bc/cmp/need',{});})()"); a.wait_for_timeout(500); sync(a); a.wait_for_timeout(1500)
    cmpn = lambda: api(A, 'GET', 'sync?ev=0&cv=').json()['bc']['cmp']; done = []; a.on('request', lambda q: done.append(q.url) if q.url.endswith('/bc/cmp/done') or q.url.endswith('/crew/alerts') and q.method == 'POST' else None)
    a.evaluate("()=>{const f=window.fetch;window.__fx=()=>{window.fetch=f;};window.__md=0;window.fetch=function(u){if(String(u&&u.url||u).includes('crew/pairs')&&!window.__md){window.__md=1;DB.tails[4].seats=123;__tw.f().dirty();}return f.apply(this,arguments);};}")
    c0 = cmpn(); r1 = a.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return r?1:0})()"); v = a.evaluate("[window.__md,window.__bcl.bclBaseOk({base:window.__bs.BS.sv})]"); a.evaluate("window.__fx()")
    check(c0 >= 1 and v == [1, False] and r1 == 0 and not done, '계산하는 사이 기재를 변경하면 비교 결과를 저장하지 않음', [c0, v, r1, done])
    a.evaluate("()=>{window.__bs.bsPick('srv');}"); a.wait_for_function("window.__bs.bsClean()&&!window.__bcl.BCL.busy", timeout=20000)
    a.wait_for_timeout(800); r1 = a.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return r?1:0})()"); check(r1 == 1 and cmpn() == 0 and len(done) == 1, '기준을 되돌리면 다시 계산해 완료', [r1, cmpn(), done])
    # 12) 공유 폴더 기준은 사용하지 않음
    check(b.evaluate("document.getElementById('msPub').disabled&&/회사 서버/.test(document.getElementById('msMsg').textContent)"), '공유 폴더 기준 등록은 막고 안내', b.evaluate("document.getElementById('msMsg').textContent"))
    b.close()
    # 13) 영어 · 휴대폰
    C = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844}); C.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); assert C.request.post(U + 'api/g/login', headers=H, data=login).ok
    c = new(C, 'c', "localStorage.setItem('sdLang','en');"); ready(c); ch(c, P[0], 901); c.wait_for_timeout(1500); c.evaluate("window.__bcl.bclDlg()"); c.wait_for_selector('#bclDlgM h4'); t = c.inner_text('#bclDlgM')
    check(not re.search('[가-힣]', t.replace('가상메이커', '')) and 'Register changes' in t, '영어 화면에 한국어 없음', t[:300]); w = c.evaluate("[document.documentElement.scrollWidth,innerWidth]"); check(w[0] <= w[1], '휴대폰: 가로 넘침 없음', w); c.screenshot(path=f'{sh}/284_m.png')
    check(not errs, '화면 오류 없음', errs[:4])
    for x in (A, B, C): x.close()

if __name__ == '__main__':
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test'), stdout=subprocess.PIPE)
    try:
        server.stdout.readline()
        with sync_playwright() as pw:
            br = pw.chromium.launch(); run(br); br.close()
    finally:
        server.terminate()
    print('\n== shot284:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD)
    sys.exit(1 if BAD else 0)
