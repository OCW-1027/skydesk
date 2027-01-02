"""3.193.0 바차트 서버 저장: 메이커 설정 화면 · 권한이 다른 계정 · 보관한 변경 복원 · 상태 창(영어 · 휴대폰). 가상 자료 · 로컬 서버만."""
import os, re, secrets, sqlite3, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
PORT = 8883; U = f'http://localhost:{PORT}/'; H = {'Origin': U[:-1], 'X-G': '1'}; HERE = Path(__file__).resolve().parent; DB = '/tmp/s282.db'; BAD = []
def check(v, txt, x=None):
    if v: print('ok  ', txt)
    else: BAD.append(txt); print('FAIL', txt, '' if x is None else str(x)[:500])
def sql(q, a=()):
    d = sqlite3.connect(DB, timeout=10); r = d.execute(q, a).fetchall(); d.commit(); d.close(); return r
K = lambda i, fr='ICN': f'VL{1000 + i}|2027-01-10|{fr}'
KO = """(s)=>{const o=[],w=document.createTreeWalker(document.querySelector(s),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||!p.offsetParent||p.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}"""
def run(browser):
    errs = []
    def ctx(vw=1366, vh=900):
        c = browser.new_context(service_workers='block', viewport={'width': vw, 'height': vh}); c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort()); return c
    post = lambda c, p, d=None: c.request.post(U + 'api/g/' + p, headers=H, data=d or {})
    mk = dict(lid='testmaker', pw=secrets.token_hex(15) + 'Aa1!'); A = ctx(); assert post(A, 'setup', dict(mk, nm='가상메이커', dept='가상지점')).ok
    def acct(lid, nm, lvl, stn=''):
        r = post(A, 'admin/users', dict(lid=lid, nm=nm, dept='가상지점', role='E')); assert r.ok, r.text()
        t = r.json()['tmp']; c = ctx(); pw = secrets.token_hex(12) + 'Aa1!'; assert post(c, 'login', dict(lid=lid, pw=t)).ok; assert post(c, 'pw', dict(old=t, pw=pw)).ok; post(c, 'login', dict(lid=lid, pw=pw))
        uid = sql('SELECT id FROM users WHERE lid=?', (lid,))[0][0]; sql("DELETE FROM acl WHERE who=? AND sys='ops'", (uid,))
        if lvl is not None: assert post(A, 'acl', dict(sys='ops', lvl=lvl, wk='u', who=uid, scope='all')).ok
        if stn: sql('UPDATE users SET stn=? WHERE id=?', (stn, uid))
        return c, uid
    def page(c, tag, lang='ko', auto=0, go='chart'):
        p = c.new_page(); p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e))); p.add_init_script(f"window.__bclHold=1;try{{localStorage.setItem('sdLang','{lang}')}}catch(e){{}}"); p.goto(U)
        p.wait_for_function("window.__g?.GS?.me?.id && typeof go==='function' && window.__bcl"); p.evaluate("(a)=>{DB.ui.autoAsg=a;__tw.f().dirty();}", auto); p.wait_for_timeout(900); p.evaluate("g=>{window.__bclHold=0;go(g)}", go); p.wait_for_timeout(300); return p
    edit = lambda p, k, v: p.evaluate("([k,v])=>{begin();setI(k,v);end();__tw.f().dirty();}", [k, v])
    st = lambda p: p.evaluate("window.__bcl.bclStat()")
    def ready(p): p.evaluate("window.__g.sync()"); p.wait_for_function("(()=>{const s=window.__bcl.bclStat();return s.ready&&!window.__bcl.BCL.busy&&!window.__bcl.BCL.needPull})()", timeout=30000)
    def settle(p): p.wait_for_function("(()=>{const B=window.__bcl.BCL;return B.ready&&!B.busy&&!B.out&&!B.unsent&&!B.off&&!B.needPull&&B.cleanV===dbVer()&&!window.__tw.SAVING})()", timeout=20000)
    srv = lambda k: (post(A, 'bc/rows', dict(keys=[['inst', k]])).json().get('rows') or [None])[0]
    cfm = lambda p: (p.locator('#cfmOk').wait_for(), p.click('#cfmOk'))

    # 1) 메이커 설정 화면
    a = page(A, 'a', go='cfg'); a.evaluate("()=>{begin();for(let i=0;i<12;i++)setI('VL'+(1000+i)+'|2027-01-10|ICN',{dt:i+1});end();__tw.f().dirty();}"); a.locator('#bcsOn').wait_for(); a.wait_for_function("/꺼짐/.test(document.getElementById('bcsMsg').textContent)")
    check(not a.locator('#bcsUp').is_visible() and not a.locator('#bcsLive').is_visible(), '준비 전: 올리기 · 적용 단추 없음')
    a.click('#bcsOn'); a.wait_for_function("/준비 켜짐/.test(document.getElementById('bcsMsg').textContent)")
    a.click('#bcsLive'); cfm(a); a.wait_for_function("/먼저 업로드/.test(document.getElementById('bcsMsg').textContent)"); check(True, '올린 자료가 없으면 적용하지 않고 안내')
    a.click('#bcsUp'); a.wait_for_function("/업로드 완료/.test(document.getElementById('bcsMsg').textContent)", timeout=30000); a.click('#bcsLive'); a.locator('#cfmOk').wait_for(); t = a.inner_text('#cfmMsg'); a.click('#cfmOk'); a.wait_for_function("/전 직원 적용 중/.test(document.getElementById('bcsMsg').textContent)", timeout=15000)
    check('보관' in t and a.locator('#bcsLvOff').is_visible() and not a.locator('#bcsUp').is_visible(), '적용: 확인 창에 보관 안내 · 적용 중에는 올리기 단추 없음', t); a.locator('#bcsBox').scroll_into_view_if_needed(); a.screenshot(path='/tmp/s282_cfg.png')
    ready(a); settle(a); a.evaluate("go('chart')")

    # 2) 권한이 다른 계정
    R, ru = acct('reader', '가상조회', 2); r = page(R, 'r'); ready(r); check(r.evaluate("DB.inst['%s'].dt" % K(3)) == 4 and st(r)['ro'], '조회 권한: 받기만 가능', st(r))
    edit(r, K(3), {'dt': 77}); r.wait_for_function("/저장 권한 없음/.test(document.getElementById('bclChip').textContent)", timeout=10000); check(srv(K(3))['d']['body']['dt'] == 4, '조회 권한: 변경해도 서버에 저장하지 않고 표시', r.inner_text('#bclChip'))
    N, nu = acct('noperm', '가상무권한', None); n = page(N, 'n'); n0 = n.evaluate("Object.keys(DB.inst).length"); n.evaluate("window.__g.sync()"); n.wait_for_timeout(2500); s = st(n)
    check(not s['on'] and s['why'] == 'perm' and n.evaluate("Object.keys(DB.inst).length") == n0, '바차트 권한 없음: 서버 자료를 받지 않음 · 화면 자료 그대로', s)
    S, su = acct('station', '가상지점원', 3, 'NRT'); s = page(S, 's'); ready(s)
    s.evaluate("()=>{begin();setI('ZG100|2027-01-10|NRT',{dt:5});setI('ZG101|2027-01-10|ICN',{dt:6});setI('ZG102|2027-01-10|NRT',{dt:7});end();__tw.f().dirty();}"); s.wait_for_function("window.__bcl.bclStat().held===1", timeout=20000); s.wait_for_timeout(800)
    check(srv('ZG100|2027-01-10|NRT') and srv('ZG102|2027-01-10|NRT') and not srv('ZG101|2027-01-10|ICN'), '담당 공항 계정: 담당 편은 저장 · 다른 공항 편 한 줄만 보류', st(s))
    s.click('#bclChip'); s.locator('#bclDlgL li').first.wait_for(); t = s.inner_text('#bclDlgL'); check('ZG101' in t and '담당 공항이 아닌' in t, '보류한 이유 표시', t[:200]); s.click('#bclDlgL [data-bclr="theirs"]'); s.wait_for_function("window.__bcl.bclStat().held===0"); check(s.evaluate("!DB.inst['ZG101|2027-01-10|ICN']"), '「서버 값 사용」 → 화면에서도 뺌')

    # 3) 권한이 변경됨 → 보관 → 불러와서 확인 → 선택한 것만 저장
    W, wu = acct('writer', '가상편집', 3); w = page(W, 'w'); ready(w); settle(w); w.route('**/api/g/bc/save', lambda q: q.abort())
    for i in range(5): edit(w, K(i), {'dt': 500 + i})
    w.wait_for_function("window.__bcl.BCL.off===1", timeout=15000); w.wait_for_timeout(1000); sql("UPDATE bc_meta SET v=CAST(v AS INTEGER)+1 WHERE k='acl_v'"); assert True
    w.unroute('**/api/g/bc/save'); w.evaluate("window.__bcl.bclRun()"); w.wait_for_function("DB.inst['%s'].dt===1&&window.__bcl.bclStat().ready" % K(0), timeout=20000); settle(w)
    check(srv(K(0))['d']['body']['dt'] == 1, '권한 표시가 바뀜: 보내지 않은 5건을 보내지 않고 화면은 서버 값')
    w.evaluate("document.getElementById('mgDlg').hidden=true"); w.click('#bclChip'); w.locator('[data-bclb="put"]').wait_for(); t = w.inner_text('#bclDlgB'); check('5건' in t and '권한이 변경될 때' in t, '상태 창에 보관한 변경 5건', t); w.screenshot(path='/tmp/s282_bak.png')
    w.click('[data-bclb="put"]'); w.wait_for_function("window.__bcl.bclStat().conf===5", timeout=10000); w.wait_for_timeout(1500); check(srv(K(1))['d']['body']['dt'] == 2 and w.evaluate("DB.inst['%s'].dt" % K(1)) == 501, '불러오면 화면에 표시 · 선택 전에는 서버에 저장하지 않음'); w.screenshot(path='/tmp/s282_conf.png')
    w.click('#bclDlgL [data-bclr="theirs"]'); w.wait_for_function("window.__bcl.bclStat().conf===4"); w.click('[data-bcla="mine"]'); cfm(w); w.wait_for_function("window.__bcl.bclStat().conf===0"); settle(w)
    v = [srv(K(i))['d']['body']['dt'] for i in range(5)]; check(sorted(v)[:1] == [1] and sum(1 for x in v if x >= 500) == 4 and not w.evaluate("window.__bcl.bclKv('bak').then(x=>x.length)"), '한 건은 서버 값 · 나머지 「모두 내 변경 저장」 · 보관 목록에서 빠짐', v)

    # 4) 다른 계정의 보관 자료는 보이지 않음 · 초기화는 확인 후에만
    w.evaluate("window.__bcl.bclKv('bak',[{t:1,uid:'someone',why:'ctx',rows:[]}])"); w.evaluate("document.getElementById('mgDlg').hidden=true"); w.click('#bclChip'); w.wait_for_timeout(500); check(not w.inner_text('#bclDlgB').strip(), '다른 계정이 보관한 자료는 표시하지 않음'); w.evaluate("document.getElementById('mgDlg').hidden=true")
    w.evaluate("()=>{window.__bcl.BCL.ask=1;begin();for(const k of Object.keys(DB.inst).slice(0,2)){TX.inst[k]=DB.inst[k];delete DB.inst[k];}end();__tw.f().dirty();}") if False else None
    c0 = sql("SELECT COUNT(*) FROM bc_inst WHERE del=0")[0][0]; a.evaluate("go('cfg')"); a.click('#rsOps'); a.wait_for_timeout(300)
    if a.locator('#cfmOk').is_visible(): a.click('#cfmOk')
    else: a.click('#rsOps')
    a.wait_for_function("window.__bcl.bclStat().mass>0", timeout=15000); a.wait_for_timeout(1000); check(sql("SELECT COUNT(*) FROM bc_inst WHERE del=0")[0][0] == c0, '「시각 · 기재 변경만 삭제」는 서버에서 삭제하기 전에 한 번 더 확인', st(a)); a.evaluate("window.__bcl.bclMass(false)"); settle(a)

    # GPT 3.193.0 P1: 백업 가져오기 — 이미 저장한 값을 옛 값으로 덮지 않음
    edit(w, K(6), {'dt': 10}); settle(w); bk = w.evaluate("(()=>{const d=JSON.parse(JSON.stringify(DB));return JSON.stringify(d)})()"); edit(w, K(6), {'dt': 20}); settle(w); w.evaluate("go('cfg')")
    w.set_input_files('#imFile', files=[{'name': 'b.json', 'mimeType': 'application/json', 'buffer': bk.encode()}]); w.click('#imBtn'); w.wait_for_function("window.__bcl.bclKv('bak').then(x=>!!x&&x.some(b=>b.why==='dev'))", timeout=20000); w.wait_for_function("DB.inst['%s']&&DB.inst['%s'].dt===20&&window.__bcl.bclStat().ready" % (K(6), K(6)), timeout=20000); settle(w)
    b = w.evaluate("window.__bcl.bclKv('bak')"); check(srv(K(6))['d']['body']['dt'] == 20 and b[-1]['why'] == 'dev' and b[-1]['inst'][K(6)]['dt'] == 10, '백업 가져오기: 서버 값 20 유지 · 가져온 10은 보관 목록에', [srv(K(6)), b[-1]['why']])
    # GPT 3.193.0 P1: 불러온 직후 화면을 닫아도 보관본 또는 화면 자료에 남음
    w.evaluate("go('chart')"); w.click('#bclChip'); w.locator('[data-bclb="put"]').first.wait_for(); w.click('[data-bclb="put"] >> nth=0'); w.wait_for_function("window.__bcl.bclStat().conf>=1", timeout=10000); w.close(); w = page(W, 'w2'); ready(w)
    n = w.evaluate("window.__bcl.bclKv('bak').then(x=>x.filter(b=>b.why==='dev').length)"); v = w.evaluate("[DB.inst['%s'].dt,window.__bcl.bclStat().conf]" % K(6)); check((v[0] == 10 and v[1] >= 1) or n == 1, '불러온 직후 닫아도 변경이 없어지지 않음', [v, n]); check(srv(K(6))['d']['body']['dt'] == 20, '선택하기 전에는 서버 값 그대로')
    if v[1]: w.evaluate("window.__bcl.bclResolve('inst|%s','theirs')" % K(6)); settle(w)

    # 5) 영어 · 휴대폰
    E = ctx(390, 844); assert post(E, 'login', mk).ok; e = page(E, 'e', 'en'); ready(e); settle(e); e.wait_for_timeout(500); vis = e.locator('#bclChip').is_visible(); e.evaluate("window.__bcl.bclDlg()"); e.wait_for_timeout(600)
    k = e.evaluate(KO, '#mgDlg'); ov = e.evaluate("document.documentElement.scrollWidth-innerWidth"); check(not k and ov <= 1, f'영어 휴대폰 상태 창: 한국어 없음 · 가로 넘침 없음(상태 표시 {vis})', [k, ov]); e.screenshot(path='/tmp/s282_en.png')
    e.evaluate("()=>{document.getElementById('mgDlg').hidden=true;go('cfg')}"); e.wait_for_timeout(1500); k = e.evaluate(KO, '#bcsBox'); check(not k, '영어 설정 칸에 한국어 없음', k)
    a.evaluate("go('cfg')"); a.click('#bcsLvOff'); cfm(a); a.wait_for_function("/준비 켜짐/.test(document.getElementById('bcsMsg').textContent)", timeout=10000); w.evaluate("window.__g.sync()"); w.wait_for_function("!window.__bcl.bclStat().on", timeout=10000); check(True, '적용 해제 → 다른 기기도 이 기기 저장으로')
    check(not errs, '화면 오류 없음', errs[:3])
if __name__ == '__main__':
    for x in ('', '-wal', '-shm'):
        if os.path.exists(DB + x): os.remove(DB + x)
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test', G_DB=DB), stdout=subprocess.PIPE)
    try:
        server.stdout.readline()
        with sync_playwright() as pw: br = pw.chromium.launch(); run(br); br.close()
    finally: server.terminate()
    print('\n== shot282:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD); sys.exit(1 if BAD else 0)
