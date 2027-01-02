"""3.198.0 예약 기록을 서버에서 함께 사용 — 등록 · 달마다 받기 · 칸 단위 합치기 · 선택 · 금액 · 권한 · 정리 · 다시 열기 · 많은 자료 · 영어. 가상 자료 · 로컬 서버만."""
import json, os, re, secrets, sqlite3, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8886
U = f'http://localhost:{PORT}/'
H = {'Origin': U[:-1], 'X-G': '1'}
HERE = Path(__file__).resolve().parent
BAD = []
DBF = os.path.join(tempfile.mkdtemp(), 'g.db')

def check(v, txt, x=None):
    if v: print('ok  ', txt)
    else:
        BAD.append(txt); print('FAIL', txt, '' if x is None else str(x)[:800])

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
        for s, l in sys_: assert api(A, 'POST', 'acl', dict(wk='u', who=uid, sys=s, lvl=l, scope='all', depts=[])).ok
        assert api(ctx, 'POST', 'login', dict(lid=lid, pw=t['tmp'])).ok and api(ctx, 'POST', 'pw', dict(old=t['tmp'], pw=pw)).ok; return dict(lid=lid, pw=pw, uid=uid)
    assert api(A, 'POST', 'admin/bc/on').ok and api(A, 'POST', 'bc/save', dict(rid='seed', rows=[dict(tb='inst', k='VL1000|2027-01-10|ICN', rv=0, d1='2027-01-10', stn='ICN', t0='', body=dict(dt=1, fr='ICN', to=''))])).ok and api(A, 'POST', 'admin/bc/live', {'on': True}).ok
    errs = []
    def new(ctx, tag, init=''):
        p = ctx.new_page(); p.on('dialog', lambda d: d.accept()); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e))); p.bk = []; p.on('request', lambda q: p.bk.append(q.url) if '/bc/bk?' in q.url else None); p.add_init_script("window.__bclHold=1;" + init); p.goto(U)
        p.wait_for_function("window.__g?.GS?.me && typeof go==='function' && window.__bk"); p.evaluate("()=>{DB.ui.autoAsg=0;DB.ui.sample=0;__tw.f().dirty();go('chart');}"); p.wait_for_timeout(700); return p
    def sync(p): p.evaluate("window.__g.sync()")
    IDLE = "(()=>{const s=window.__bcl.bclStat(),B=window.__bcl.BCL;return s.ready&&!B.busy&&!B.needPull&&!B.needFull&&!B.rkQ&&!B.out&&!s.unsent&&!window.__bk.BKG.want.size&&!window.__tw.SAVING})()"
    def ready(p, t=60000): p.evaluate("window.__bclHold=0"); sync(p); p.wait_for_function(IDLE, timeout=t); p.wait_for_timeout(300)
    def push(p):
        p.wait_for_timeout(400)
        for _ in range(4):
            if p.evaluate("window.__bcl.bclSettle()"): break
        p.wait_for_function(IDLE, timeout=30000)
    def pull(p): sync(p); p.wait_for_timeout(400); p.wait_for_function("(()=>{const B=window.__bcl.BCL;return B.ready&&!B.busy&&!B.needPull&&!B.rkQ&&!window.__tw.SAVING})()", timeout=30000); p.wait_for_timeout(300)
    def put(p, i, sn, patch, d=None): p.evaluate("([i,sn,o])=>{const a=i.split('|');__tw.f().setBooked({id:i,fn:a[0],date:a[1],from:a[2],to:'NRT'},o,sn);__tw.f().dirty();}", [i, sn, patch])
    get = lambda p, i, sn: p.evaluate("([i,s])=>{const r=DB.sales[i]&&DB.sales[i][s];return r?Object.fromEntries(Object.entries(r).filter(([k])=>!['u','e','by','h','hx'].includes(k))):null}", [i, sn])
    def srv(k, sk):
        x = api(A, 'POST', 'bc/rows', dict(keys=[['rec', 'bkg', k, sk]])).json()['rows']; return x[0] if x else None
    def off(p): p.route('**/api/g/**', lambda r: r.abort())
    def on(p): p.wait_for_timeout(1500); p.unroute('**/api/g/**'); p.evaluate("window.__bcl.BCL.offN=0;window.__bcl.BCL.off=0;window.__bcl.BCL.needPull=1;window.__bcl.bclRun()")
    def dlg(p): p.evaluate("window.__bcl.bclDlg()"); p.wait_for_selector('#bclDlgS p'); p.wait_for_timeout(300)
    def close(p): p.keyboard.press('Escape'); p.wait_for_timeout(200)
    def ok(p): p.wait_for_selector('#cfm:not([hidden])', timeout=5000); m = p.inner_text('#cfmMsg'); p.click('#cfmOk'); return m
    sh = os.environ.get('SHOT', '/tmp/k'); a = new(A, 'a')
    T = a.evaluate("(()=>{const f=__tw.f(),t=new Date(Date.now()+9*36e5).toISOString().slice(0,10),add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),m1=add(t.slice(0,8)+'01',32).slice(0,7);return {t,y:add(t,-1),ym:m1,far:add(t.slice(0,8)+'15',330).slice(0,7)}})()")
    ym, t, y, far = T['ym'], T['t'], T['y'], T['far']; F = lambda d, fn='VL201', m=None: f'{fn}|{m or ym}-{d:02d}|ICN'; K = lambda fn='VL201', m=None: f'{m or ym}|{fn}|ICN'

    # 1) 등록 → 켜기
    for d in (3, 4, 5): put(a, F(d), t, dict(b=100 + d, tk=10, fr=200000, tg=80))
    put(a, F(9, m=far), t, dict(b=5)); ready(a); b = new(B, 'b'); put(b, F(3), t, dict(b=7, fr=1)); put(b, F(20, 'VL777'), t, dict(b=3)); ready(b)
    check(srv(K(), t) is None, '켜기 전에는 기기마다 저장'); dlg(a); s = a.inner_text('#bclDlgR'); check('예약 기록 · 기기마다 저장 · 이 기기 4건' in s, '상태 창에 예약 기록 건수', s)
    a.click('[data-rkb="mine"][data-k="bkg"]'); m = ok(a); a.wait_for_function("window.__bcl.BCL.rk.has('bkg')", timeout=60000); a.wait_for_timeout(500); x = srv(K(), t); check('예약 기록 4건' in m and sorted(x['d']['body']['d']) == [f'{ym}-{d:02d}' for d in (3, 4, 5)] and '200000' not in json.dumps(x['d']['body']) and json.loads(x['d']['amt'])[f'{ym}-03']['fr'] == 200000, '한 행에 그 달의 편을 함께 저장 · 금액은 금액 항목', [m, x]); close(a)

    # 1-1) 켜진 뒤 처음 받는 사이에 먼 달을 입력해도 보관(GPT P1)
    slow = []; b.route('**/api/g/bc/bk?*', lambda r: (slow.append(1), b.evaluate("([i,sn])=>{const a=i.split('|');__tw.f().setBooked({id:i,fn:a[0],date:a[1],from:a[2],to:'NRT'},{b:9},sn);__tw.f().dirty();}", [F(9, 'VL888', far), t]) if len(slow) == 1 else None, r.continue_()))
    # 2) 다른 기기: 보관 뒤 서버 자료 · 화면에서 보지 않은 먼 달은 받지 않음
    pull(b); b.wait_for_function("window.__bcl.BCL.rk.has('bkg')", timeout=30000); b.wait_for_function(IDLE, timeout=30000); b.unroute('**/api/g/bc/bk?*')
    v = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak'),x=a[a.length-1];return [x.why,x.rows.length,x.rows.map(r=>r[0].split('|')[3]).sort(),Object.keys(DB.sales).length]})()")
    check(v == ['kind', 3, ['VL201', 'VL777', 'VL888'], 4] and get(b, F(3), t) == dict(b=103, tk=10, fr=200000, tg=80), '다른 기기: 이 기기에만 있던 기록은 보관하고 서버 자료로', [v, get(b, F(3), t)])
    check(any(f'ym={far}' in u for u in b.bk), '받는 사이에 입력한 달도 받아 비교'); b.evaluate("async m=>{const K=window.__bk.BKG;K.M.delete(m);for(const k of Object.keys(DB.sales))if(k.includes('|'+m))delete DB.sales[k];__tw.f().salesFlag(true);__tw.f().dirty();}", far); b.wait_for_timeout(1500); b.bk.clear(); n0 = 0; sync(b); b.wait_for_timeout(500); check(not any(f'ym={far}' in u for u in b.bk), '화면에서 보지 않은 먼 달은 받지 않음', b.bk)
    b.evaluate("i=>{const a=i.split('|');__tw.f().salesRec({id:i,fn:a[0],date:a[1],from:a[2],to:'NRT',kind:'S',seats:189});}", F(9, m=far)); b.wait_for_function("i=>!!DB.sales[i]", arg=F(9, m=far), timeout=20000); check(sum(f'ym={far}' in u for u in b.bk) == 1, '볼 때 그 달을 한 번만 받음', b.bk[n0:]); b.wait_for_function(IDLE, timeout=20000)

    # 3) 변경 전달 · 새 기준일
    put(a, F(4), t, dict(b=120)); push(a); pull(b); check(get(b, F(4), t)['b'] == 120, '변경이 다른 기기에 반영'); r0 = srv(K(), t)['rv']; sync(a); a.wait_for_timeout(1500); check(srv(K(), t)['rv'] == r0, '같은 값은 다시 보내지 않음')

    # 4) 다른 날짜 · 다른 칸은 합침 → 같은 칸은 그 칸만 선택
    off(a); put(a, F(3), t, dict(tk=33)); put(a, F(6), t, dict(b=66)); put(b, F(3), t, dict(b=133)); put(b, F(7), t, dict(b=77)); push(b); on(a); push(a); pull(b)
    v = [[get(p, F(3), t), get(p, F(6), t), get(p, F(7), t)] for p in (a, b)]; check(v[0] == v[1] and v[0][0]['b'] == 133 and v[0][0]['tk'] == 33 and v[0][1]['b'] == 66 and v[0][2]['b'] == 77, '같은 행의 다른 날짜 · 다른 칸을 동시에 입력하면 합침', v)
    off(a); put(a, F(3), t, dict(b=140, wl=4)); put(a, F(5), t, dict(tg=70)); put(b, F(3), t, dict(b=150)); push(b); on(a); a.wait_for_function("window.__bcl.BCL.conf.size===1", timeout=20000); a.wait_for_timeout(400); dlg(a); s = a.inner_text('#bclDlgL')
    check('140' in s and '150' in s and '예약' in s and '70' not in s and '대기' not in s and srv(K(), t)['d']['body']['d'][f'{ym}-03']['b'] == 150, '같은 칸을 다르게 입력: 그 칸만 표시하고 선택 대기', s); a.screenshot(path=f'{sh}/286_conf.png')
    a.click('[data-bclr="theirs"]'); close(a); push(a); pull(b); v = [[get(p, F(3), t), get(p, F(5), t)] for p in (a, b)]; check(v[0] == v[1] and v[0][0]['b'] == 150 and v[0][0]['wl'] == 4 and v[0][1]['tg'] == 70, '서버 값을 선택해도 겹치지 않은 내 변경은 저장됨', v)
    off(a); put(a, F(3), t, dict(b=160)); put(b, F(3), t, dict(b=170)); push(b); on(a); a.wait_for_function("window.__bcl.BCL.conf.size===1", timeout=20000); a.wait_for_timeout(300); a.evaluate("k=>window.__bcl.bclResolve(k,'mine')", f'rec|bkg|{K()}|{t}'); push(a); pull(b); check(get(b, F(3), t)['b'] == 160, '내 변경을 선택하면 저장')
    # 4-1) 선택을 기다리는 사이 서버 값이 또 변경되면 최신 값으로 비교하고, 같아지면 선택할 것이 없어짐(GPT P2)
    put(a, F(3), t, dict(b=160)); push(a); pull(b); off(a); put(a, F(3), t, dict(b=240)); put(b, F(3), t, dict(b=250)); push(b); on(a); a.wait_for_function("window.__bcl.BCL.conf.size===1", timeout=20000); a.wait_for_timeout(400)
    put(b, F(3), t, dict(b=260)); push(b); pull(a); v1 = a.evaluate("[...window.__bk.BKG.cc.values()][0].map(x=>x.v)"); put(b, F(3), t, dict(b=240)); push(b); pull(a); v2 = a.evaluate("[window.__bcl.BCL.conf.size,window.__bk.BKG.cc.size]"); check(v1 == [260] and v2 == [0, 0] and get(a, F(3), t)['b'] == 240, '선택을 기다리는 사이 변경된 서버 값을 반영', [v1, v2]); put(a, F(3), t, dict(b=160)); push(a); pull(b)
    # 어제 값에서 이어진 새 기준일 기록: 서로 다른 칸이면 겹치지 않음
    put(a, F(12), y, dict(b=50, tk=20, tg=80)); push(a); pull(b); off(a); put(a, F(12), t, dict(b=60)); put(b, F(12), t, dict(tk=25)); push(b); on(a); push(a); pull(b); v = [get(p, F(12), t) for p in (a, b)]; check(v[0] == v[1] == dict(b=60, tk=25, tg=80), '두 직원이 같은 날 새 기준일을 각자 만들어도 합침', v)

    # 5) 매출 권한이 없는 직원
    w = user(C, 'worker1', [('ops', 3), ('com', 3)]); c = new(C, 'c'); ready(c); c.evaluate("()=>{go('entry')}"); c.wait_for_timeout(500)
    v = c.evaluate("[JSON.stringify(DB.sales).includes('200000'),[...document.querySelectorAll('#enItem option')].find(o=>o.value==='fr').disabled]"); check(get(c, F(3), t)['b'] == 160 and 'fr' not in get(c, F(3), t) and v == [False, True], '매출 권한이 없으면 운임을 받지 않고 입력 항목도 없음', [get(c, F(3), t), v])
    put(c, F(3), t, dict(b=161)); push(c); pull(a); check(get(a, F(3), t)['b'] == 161 and get(a, F(3), t)['fr'] == 200000, '예약 수만 수정하면 서버의 운임은 그대로', get(a, F(3), t))
    r = c.evaluate("t=>__tw.f().applyCSV('편명,출발일,예약,평균운임\\n%s,%s,88,999999',t)" % (c.evaluate("DB.pats[0].fn"), F(8).split('|')[1]), t) if c.evaluate("typeof __tw.f().applyCSV==='function'") else dict(ok=1); push(c); check(r['ok'] == 1 and '999999' not in json.dumps(api(A, 'GET', f'bc/bk?ym={ym}').json()), '붙여넣기의 운임도 저장되지 않음', r)
    # 5-1) 매출 권한을 주었다가 빼면 보관본의 금액 · 금액 이력도 지움(GPT P1)
    assert api(A, 'POST', 'acl', dict(wk='u', who=w['uid'], sys='rev', lvl=3, scope='all', depts=[])).ok; c.evaluate("window.__bcl.BCL.aclT=0"); sync(c); c.wait_for_function("i=>DB.sales[i]&&Object.values(DB.sales[i])[0].fr===200000", arg=F(3), timeout=30000); c.wait_for_function(IDLE, timeout=30000)
    off(c); put(c, F(3), t, dict(fr=654321)); put(c, F(3), t, dict(fr=654322, b=162)); c.wait_for_timeout(1500)
    for g in api(A, 'GET', 'acl').json()['rows']:
        if g.get('who') == w['uid'] and g.get('sys') == 'rev': assert api(A, 'POST', f"acl/{g['id']}/del").ok
    c.unroute('**/api/g/**'); c.evaluate("window.__bcl.BCL.aclT=0"); sync(c); c.evaluate("window.__bcl.BCL.off=0;window.__bcl.BCL.offN=0;window.__bcl.bclRun()"); c.wait_for_function("window.__bcl.BCL.pm.rr===0&&window.__bcl.BCL.ready&&!window.__bcl.BCL.busy&&window.__bcl.BCL.rk.has('bkg')", timeout=40000); c.wait_for_timeout(800)
    v = c.evaluate("(async()=>{const o={};for(const k of ['bak','state'])o[k]=JSON.stringify(await window.__bcl.bclKv(k),(a,x)=>x instanceof Map?[...x]:x)||'';return [Object.values(o).some(s=>/65432|200000/.test(s)),o.bak.includes('162'),/65432|200000/.test(JSON.stringify(DB.sales))]})()"); check(v == [False, True, False], '매출 권한이 없어지면 보관본 · 화면 · 확정본에 금액이 남지 않고 예약 수는 보관', v)
    for g in api(A, 'GET', 'acl').json()['rows']:
        if g.get('who') == w['uid'] and g.get('sys') == 'com': assert api(A, 'POST', f"acl/{g['id']}/del").ok
    c.evaluate("window.__bcl.BCL.aclT=0"); sync(c); c.wait_for_function("Object.keys(DB.sales).length===0&&window.__bcl.BCL.ready&&!window.__bcl.BCL.busy", timeout=30000); check(not c.evaluate("window.__rec.recCan('bkg')") and c.evaluate("__tw.f().shareData().sales") == {}, '영업 권한이 없어지면 예약 기록도 화면에서 없어짐'); c.close()

    # 6) 닫았다 열기: 달을 다시 받지 않음 · 보내지 않은 변경은 이어서 · 없어진 자료는 다시 받음
    off(b); put(b, F(4), t, dict(b=121)); b.wait_for_timeout(1800); b.close(); put(a, F(4), t, dict(tk=44)); push(a); b = new(B, 'b2'); ready(b); x = srv(K(), t)['d']['body']['d'][f'{ym}-04']; check(x['b'] == 121 and x['tk'] == 44 and b.evaluate("window.__bcl.BCL.conf.size") == 0 and not any('ym=' in u for u in b.bk), '연결이 끊긴 채 닫았다 열어도 합쳐서 이어 보내고, 받은 달은 다시 받지 않음', b.bk)
    b.evaluate("i=>{delete DB.sales[i];__tw.f().stouch&&0;__tw.f().salesFlag(true);__tw.f().dirty();}", F(4)); b.wait_for_timeout(1500); b.close(); b = new(B, 'b3'); ready(b); check((get(b, F(4), t) or {}).get('b') == 121 and not srv(K(), t)['del'], '표시 없이 없어진 기록은 삭제하지 않고 다시 받음', get(b, F(4), t))
    # 7) 저장 응답이 끊김 · 같은 요청 한 번만
    b.route('**/api/g/bc/save', lambda r: (r.fetch(), r.abort())); put(b, F(6), t, dict(b=67)); b.wait_for_timeout(2500); b.unroute('**/api/g/bc/save'); b.evaluate("window.__bcl.BCL.offN=0;window.__bcl.bclRun()"); push(b); pull(a); check(get(a, F(6), t)['b'] == 67 and a.evaluate("window.__bcl.BCL.conf.size") == 0, '응답이 끊겨도 한 번만 저장')

    # 8) 오래된 기준일 정리: 한 화면만
    old = a.evaluate("t=>[40,41,42].map(n=>new Date(Date.parse(t)-n*864e5).toISOString().slice(0,10))", t)
    for i, sn in enumerate(sorted(old)): put(a, F(15), sn, dict(b=10 + i))
    push(a); pull(b); check(all(get(b, F(15), sn) for sn in old), '정리 전: 지난 기준일 3건이 두 기기에')
    q = sqlite3.connect(DBF, timeout=10); q.execute("DELETE FROM bc_meta WHERE k='thin_day'"); q.commit(); q.close(); a.evaluate("window.__bk.BKG.thinD=''"); b.evaluate("window.__bk.BKG.thinD=''"); go = []; [p.on('response', lambda r: go.append(r.json().get('go')) if r.url.endswith('/bc/thin') else None) for p in (a, b)]
    a.evaluate("window.__bcl.bclRun()"); a.wait_for_timeout(1500); push(a); b.evaluate("window.__bcl.bclRun()"); b.wait_for_timeout(1500); pull(b); n = [sum(1 for sn in old if get(p, F(15), sn)) for p in (a, b)]; check(sorted(go) == [0, 1] and n[0] == n[1] and n[0] <= 2 and a.evaluate("window.__bcl.BCL.conf.size") == 0, '정리는 하루에 한 화면만 하고 다른 기기에도 같게 반영', [go, n])

    # 8-1) 정리한 후 보내지 못한 채 닫아도 지난 기준일이 되살아나지 않음(GPT P2)
    for i, sn in enumerate(sorted(old)): put(a, F(16), sn, dict(b=20 + i))
    push(a); pull(b); q = sqlite3.connect(DBF, timeout=10); q.execute("DELETE FROM bc_meta WHERE k='thin_day'"); q.commit(); q.close(); n1 = sum(1 for sn in old if get(b, F(16), sn))
    b.route('**/api/g/bc/save', lambda r: r.abort()); b.evaluate("window.__bk.BKG.thinD='';window.__bcl.bclRun()"); b.wait_for_timeout(3000); n2 = sum(1 for sn in old if get(b, F(16), sn)); b.close(); b = new(B, 'b4'); ready(b); pull(a); n3 = [sum(1 for sn in old if get(p, F(16), sn)) for p in (a, b)]; check(n1 == 3 and n2 < 3 and n3 == [n2, n2], '정리한 것을 보내기 전에 닫아도 다시 열어 이어서 정리', [n1, n2, n3])
    # 8-2) 보관에 실패하면 예약 자료를 지우지 않음(GPT P1)
    off(b); put(b, F(16), t, dict(b=555)); b.wait_for_timeout(1500); b.unroute('**/api/g/**'); b.evaluate("()=>{const p=IDBObjectStore.prototype,o=p.put;window.__pt=()=>{p.put=o;};p.put=function(v,k){if(this.name==='kv'&&k==='bak')throw new Error('full');return o.apply(this,arguments);};window.__bcl.BCL.ctx.acl='x';window.__bcl.BCL.ready=0;}")
    b.evaluate("(async()=>{const K=window.__bcl.bclKv,s=await K('state');s.acl='x';await K('state',s);window.__bcl.BCL.off=0;window.__bcl.BCL.offN=0;window.__bcl.bclRun();})()"); b.wait_for_timeout(4000); v1 = [(get(b, F(16), t) or {}).get('b'), b.evaluate("window.__bcl.bclStat().note")]
    b.evaluate("window.__pt();window.__bcl.BCL.off=0;window.__bcl.BCL.holdT=0;window.__bcl.BCL.wait=0;window.__bcl.bclRun()"); b.wait_for_function("window.__bcl.BCL.ready&&!window.__bcl.BCL.busy&&window.__bcl.BCL.rk.has('bkg')", timeout=60000); b.wait_for_timeout(500); v2 = b.evaluate("(async()=>{const a=await window.__bcl.bclKv('bak');return JSON.stringify(a[a.length-1].rows).includes('555')})()"); check(v1 == [555, 'dev'] and v2, '보관하지 못하면 자료를 그대로 두고, 다시 되면 보관한 후 맞춤', [v1, v2])

    # 9) 많은 자료: 90편 × 180일 붙여넣기
    a.evaluate("t=>{window.__n0=performance.now();for(let i=0;i<90;i++)for(let d=1;d<=180;d++){const dt=new Date(Date.parse(t)+d*864e5).toISOString().slice(0,10),fn='VB'+(100+i),id=fn+'|'+dt+'|ICN';__tw.f().setBooked({id,fn,date:dt,from:'ICN',to:'NRT'},{b:50+(i*d)%130,j:3,y:40,tk:20,tg:80,fr:150000+i},t);}__tw.f().dirty();}", t)
    t0 = time.time(); a.wait_for_function("window.__bk.BKG.dr.size===0&&window.__bcl.BCL.unsent===0&&!window.__bcl.BCL.busy", timeout=300000); el = time.time() - t0; q = sqlite3.connect(DBF, timeout=10); n = q.execute("SELECT COUNT(*) FROM bc_rec WHERE kind='bkg' AND del=0").fetchone()[0]; q.close(); check(n > 500, f'16,200건을 {n}행으로 저장({el:.0f}초)', n)
    t0 = time.time(); pull(b); b.wait_for_function("Object.keys(DB.sales).filter(k=>k.startsWith('VB')).length===16200", timeout=200000); b.wait_for_function(IDLE, timeout=60000); print(f'     다른 기기 받기 {time.time()-t0:.0f}초'); v = b.evaluate("(()=>{const f=(k)=>DB.sales[k]&&Object.values(DB.sales[k])[0].b;return Object.keys(DB.sales).filter(k=>k.startsWith('VB')).reduce((s,k)=>s+f(k),0)})()"); w1 = a.evaluate("Object.keys(DB.sales).filter(k=>k.startsWith('VB')).reduce((s,k)=>s+Object.values(DB.sales[k])[0].b,0)"); check(v == w1 and b.evaluate("window.__bk.BKG.dr.size") == 0, '모든 값이 두 기기에서 같음', [v, w1])

    # 10) 보관한 기록 불러오기 · 해제 · 영어
    dlg(b); b.locator('#bclDlgB [data-bclb="put"]').last.click(); b.wait_for_function("window.__bcl.BCL.conf.size>=2&&document.querySelector('[data-bclr]')", timeout=20000); s = b.inner_text('#bclDlgL'); check('VL777' in s and '161' in s, '보관한 예약 기록을 불러와 비교', s); b.evaluate("k=>window.__bcl.bclResolve(k,'mine')", f"rec|bkg|{K('VL777')}|{t}"); b.wait_for_timeout(300); b.evaluate("k=>window.__bcl.bclResolve(k,'theirs')", f'rec|bkg|{K()}|{t}'); close(b); push(b); check(srv(K('VL777'), t)['d']['body']['d'][f'{ym}-20']['b'] == 3 and get(b, F(3), t)['b'] == 161, '선택한 것만 저장', get(b, F(3), t))
    dlg(a); a.click('[data-rkb="off"][data-k="bkg"]'); ok(a); a.wait_for_function("!window.__bcl.BCL.rk.has('bkg')", timeout=20000); a.wait_for_timeout(500); n = srv(K(), t)['rv']; put(a, F(3), t, dict(b=1)); a.wait_for_timeout(1500); check(srv(K(), t)['rv'] == n and get(a, F(4), t)['b'] == 121, '해제하면 이 기기에만 저장 · 자료는 그대로'); close(a)
    b.close(); a.close(); D = browser.new_context(service_workers='block', viewport={'width': 390, 'height': 844}); D.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); assert api(D, 'POST', 'login', login).ok; assert api(A, 'POST', 'admin/bc/kind', dict(k='bkg', on=True)).ok
    d = new(D, 'd', "localStorage.setItem('sdLang','en');"); ready(d, 200000); d.evaluate("([i,t])=>{const k=window.__bk.BKG;}", [1, 2]); dlg(d); s = d.inner_text('.bclwrap'); check(not re.search('[가-힣]', s.replace('가상메이커', '')) and 'Bookings' in s, '영어 화면에 한국어 없음', s); wd = d.evaluate("[document.documentElement.scrollWidth,innerWidth]"); check(wd[0] <= wd[1], '휴대폰: 가로 넘침 없음', wd); d.screenshot(path=f'{sh}/286_en.png')
    check(not errs, '화면 오류 없음', errs[:4])
    for x in (A, B, C, D): x.close()

if __name__ == '__main__':
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test', G_DB=DBF), stdout=subprocess.PIPE)
    try:
        server.stdout.readline()
        with sync_playwright() as pw:
            br = pw.chromium.launch(); run(br); br.close()
    finally:
        server.terminate()
    print('\n== shot286:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD)
    sys.exit(1 if BAD else 0)
