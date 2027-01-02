"""A6 3단계(3.193.0): 바차트 「서버에만 저장」 엔진 — 두 기기. 가상 자료 · 로컬 서버만.
받기(전체 → 이어 받기) · 보내기(요청 번호 재시도) · 받기만으로 다시 올리지 않음 · 되돌리기 보호 · 충돌 선택 · 연결 끊김 · 기기 종료 뒤 재개 ·
블록 번호 · 대량 삭제 확인 · 기기 자료 교체 · 끄기/켜기 · 계정 바뀜."""
import json, os, secrets, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8880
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
        reply = context.request.post(U + 'api/g/' + action, headers=H, data=data)
        assert reply.ok, (action, reply.status)
    api = lambda c, m, p, d=None: (c.request.post(U + 'api/g/' + p, headers=H, data=d or {}) if m == 'POST' else c.request.get(U + 'api/g/' + p))
    assert api(A, 'POST', 'admin/bc/on').ok
    r = api(A, 'POST', 'admin/bc/live', {'on': True})
    check(r.status == 409 and r.json().get('empty'), '서버에 올린 자료가 없으면 켜지 않음(409 · empty)', [r.status, r.text()[:200]])
    for a in range(3):
        rows = [dict(tb='inst', k=K(i), rv=0, d1='2027-01-10', stn='ICN', t0='', body=dict(dt=i, fr='ICN', to='')) for i in range(a * 10, a * 10 + 10)]
        assert api(A, 'POST', 'bc/save', dict(rid=f'seed{a}', rows=rows)).ok
    assert api(A, 'POST', 'bc/save', dict(rid='seedb', rows=[dict(tb='block', k='B1', rv=0, kind='MX', tail='HL7001', s=1000, e=2000, body=dict(label='seed'))])).ok
    r = api(A, 'POST', 'admin/bc/live', {'on': True})
    check(r.ok and r.json().get('live') is True, '자료를 올린 뒤 켜짐', r.text()[:200])
    seq = lambda: api(A, 'GET', 'admin/bc').json()['seq']
    srow = lambda k: (api(A, 'POST', 'bc/rows', dict(keys=[['inst', k]])).json().get('rows') or [None])[0]
    errs = []
    def new(context, tag):
        p = context.new_page()
        p.on('dialog', lambda d: d.accept())
        p.on('pageerror', lambda e: errs.append(tag + ' ' + str(e)))
        p.saves = []; p.on('request', lambda q: p.saves.append(q.post_data) if q.url.endswith('/api/g/bc/save') else None)
        p.add_init_script("window.__bclHold=1")   # 자동 배정을 끈 뒤에 엔진 시작(엔진 동작만 따로 확인 — 자동 배정은 12번에서)
        p.goto(U)
        p.wait_for_function("window.__g?.GS?.me?.mk && typeof go==='function' && window.__bcl")
        p.evaluate("()=>{DB.ui.autoAsg=0;__tw.f().dirty();go('chart');}"); p.wait_for_timeout(900); p.evaluate("window.__bclHold=0")
        return p
    def sync(p): p.evaluate("window.__g.sync()")
    def ready(p, t=30000):
        sync(p); p.wait_for_function("(()=>{const s=window.__bcl.bclStat();return s.ready&&!window.__bcl.BCL.busy&&!window.__bcl.BCL.needPull})()", timeout=t)
    def settle(p, t=20000):
        p.wait_for_function("(()=>{const B=window.__bcl.BCL;return B.ready&&!B.busy&&!B.out&&!B.unsent&&!B.off&&!B.needPull&&B.cleanV===dbVer()&&!window.__tw.SAVING})()", timeout=t)
    def edit(p, k, patch):
        p.evaluate("([k,v])=>{begin();setI(k,v);end();__tw.f().dirty();}", [k, patch])
    dt = lambda p, k: p.evaluate("k=>DB.inst[k]?DB.inst[k].dt:null", k)
    stat = lambda p: p.evaluate("window.__bcl.bclStat()")
    chip = lambda p: p.inner_text('#bclChip') if p.locator('#bclChip').is_visible() else ''

    # 1) 처음 켠 기기: 이 기기 자료를 서버 자료로 맞춤(전체 받기 → 이어 받기), 올리지 않음
    a = new(A, 'a'); a.evaluate("()=>{begin();setI('ZZ9999|2027-01-09|ICN',{dt:3});end();__tw.f().dirty();}"); a.wait_for_timeout(900)
    ready(a)
    n = a.evaluate("[Object.keys(DB.inst).length, DB.blocks.length, DB.inst['VL1005|2027-01-10|ICN'].dt, !!DB.inst['ZZ9999|2027-01-09|ICN'], DB.bcl&&DB.bcl.n]")
    check(n[0] == 30 and n[1] == 1 and n[2] == 5 and not n[3] and n[4] >= 1, '처음 켠 기기 A: 서버 30편 · 블록 1개로 맞춤(이 기기에만 있던 편은 화면에서 빠짐)', n)
    bak = a.evaluate("window.__bcl.bclKv('bak')")
    check(bak and bak[-1]['why'] == 'first' and 'ZZ9999|2027-01-09|ICN' in bak[-1]['inst'], '이 기기에만 있던 자료는 보관(bak)', str(bak)[:200])
    a.wait_for_timeout(1500)
    check(not a.saves and seq() == 4, '처음 맞출 때 서버로 올린 것 없음(순번 그대로 4)', [len(a.saves), seq()])
    check('서버 저장됨' in chip(a), '상태 표시 「서버 저장됨」', chip(a))
    b = new(B, 'b'); ready(b)
    check(b.evaluate("Object.keys(DB.inst).length") == 30, '기기 B도 30편', None)

    # 2) A가 변경 → 서버 → B가 받음. B는 받기만으로 다시 올리지 않음
    edit(a, K(0), {'dt': 99}); settle(a)
    check(seq() == 5 and srow(K(0))['d']['body']['dt'] == 99, 'A의 변경이 서버에 저장(순번 5 · dt 99)', [seq(), srow(K(0))])
    sync(b); b.wait_for_function("k=>DB.inst[k]&&DB.inst[k].dt===99", arg=K(0), timeout=15000); settle(b); b.wait_for_timeout(1500)
    check(not b.saves and seq() == 5, 'B 화면에 반영 · B는 다시 올리지 않음(저장 요청 0 · 순번 5)', [len(b.saves), seq()])
    sync(a); a.wait_for_timeout(1200); settle(a)
    check(len(a.saves) == 1 and seq() == 5, 'A가 자기 저장을 다시 받아도 다시 올리지 않음', [len(a.saves), seq()])
    saved = b.evaluate("(async()=>{const S=await __tw.Store.snap();return S.db.inst['%s']&&S.db.inst['%s'].dt})()" % (K(0), K(0)))
    check(saved == 99, 'B의 이 기기 저장에도 반영', saved)

    # 3) 되돌리기 보호: B가 예전에 수정한 편 · 블록 목록이 받은 값으로 덮이지 않음
    edit(b, K(1), {'dt': 7}); settle(b)
    b.evaluate("()=>{begin();DB.blocks.push({id:'B'+seqNext(),tail:'HL7002',s:3000,e:4000,kind:'MX',label:'b-blk'});end();__tw.f().dirty();}"); settle(b)
    bid = b.evaluate("DB.blocks.find(x=>x.label==='b-blk').id")
    check(bid.startswith('B') and 'x' in bid, '새 블록 번호를 올리기 전에 겹치지 않는 번호로 변경', bid)
    sync(a); a.wait_for_function("DB.blocks.some(x=>x.label==='b-blk')&&DB.inst['%s'].dt===7" % K(1), timeout=15000)
    edit(a, K(1), {'dt': 50}); a.evaluate("()=>{begin();DB.blocks.push({id:'B'+seqNext(),tail:'HL7003',s:5000,e:6000,kind:'MX',label:'a-blk'});end();__tw.f().dirty();}"); settle(a)
    sync(b); b.wait_for_function("DB.inst['%s'].dt===50&&DB.blocks.some(x=>x.label==='a-blk')" % K(1), timeout=15000); settle(b)
    s0 = seq(); b.click('#undo'); b.wait_for_timeout(300)   # B의 마지막 변경 = b-blk 추가를 되돌림
    v = b.evaluate("[DB.blocks.some(x=>x.label==='a-blk'), DB.blocks.some(x=>x.label==='b-blk'), DB.inst['%s'].dt]" % K(1))
    check(v[0] and not v[1] and v[2] == 50, '되돌리기: 내 블록 추가만 취소 — 받은 블록(a-blk)과 받은 편(dt 50)은 그대로', v)
    b.click('#undo'); b.wait_for_timeout(300)   # 그 앞 변경 = VL1001 dt 7(이미 다른 사람이 50으로 변경)
    check(dt(b, K(1)) == 50, '되돌리기: 다른 사람이 변경한 편은 옛 값으로 덮지 않음(50 유지)', dt(b, K(1)))
    settle(b); sync(a); a.wait_for_function("!DB.blocks.some(x=>x.label==='b-blk')", timeout=15000)
    check(a.evaluate("DB.blocks.some(x=>x.label==='a-blk')"), 'B의 블록 삭제가 A에 반영 · A의 블록은 남음', None)

    # 4) 충돌: B가 보내지 못한 변경이 있는 행을 A가 먼저 변경
    b.route('**/api/g/bc/save', lambda r: r.abort())
    edit(b, K(2), {'dt': 11}); b.wait_for_function("window.__bcl.BCL.off===1", timeout=15000)
    check('연결 끊김' in chip(b) and '대기 1' in chip(b), '연결 끊김 표시 · 대기 1건', chip(b))
    edit(a, K(2), {'dt': 22}); settle(a)
    b.unroute('**/api/g/bc/save'); n0 = len(b.saves); sync(b); b.wait_for_function("window.__bcl.bclStat().conf===1", timeout=15000); b.wait_for_timeout(2500)
    check(dt(b, K(2)) == 11 and srow(K(2))['d']['body']['dt'] == 22 and len(b.saves) - n0 <= 1, '충돌: 화면은 내 변경(11) 유지 · 서버 값(22)을 자동으로 덮지 않음(보내던 묶음은 옛 판이라 서버가 거절)', [dt(b, K(2)), len(b.saves) - n0])
    check('확인 필요 1건' in chip(b), '「확인 필요 1건」 표시', chip(b))
    b.click('#bclChip'); b.locator('#bclDlgL [data-bclr="mine"]').wait_for(); t = b.inner_text('#bclDlgL')
    check('VL1002' in t and '11' in t and '22' in t and '내 변경' in t and '서버 값' in t, '선택 창: 편 · 내 변경 11 · 서버 값 22', t[:300])
    b.screenshot(path='/tmp/shot280.png')
    b.click('#bclDlgL [data-bclr="mine"]'); b.wait_for_function("window.__bcl.bclStat().conf===0", timeout=10000); settle(b)
    check(srow(K(2))['d']['body']['dt'] == 11, '「내 변경 저장」 → 서버 11', srow(K(2)))
    b.evaluate("document.getElementById('mgDlg').hidden=true")
    sync(a); a.wait_for_function("DB.inst['%s'].dt===11" % K(2), timeout=15000)
    b.route('**/api/g/bc/save', lambda r: r.abort()); edit(b, K(3), {'dt': 33}); b.wait_for_function("window.__bcl.BCL.off===1", timeout=15000)
    edit(a, K(3), {'dt': 44}); settle(a); b.unroute('**/api/g/bc/save'); sync(b); b.wait_for_function("window.__bcl.bclStat().conf===1", timeout=15000)
    b.click('#bclChip'); b.locator('#bclDlgL [data-bclr="theirs"]').click(); b.wait_for_function("window.__bcl.bclStat().conf===0", timeout=10000); settle(b)
    check(dt(b, K(3)) == 44 and srow(K(3))['d']['body']['dt'] == 44, '「서버 값 사용」 → 화면 · 서버 모두 44', [dt(b, K(3)), srow(K(3))])
    b.evaluate("document.getElementById('mgDlg').hidden=true")
    # 같은 내용으로 겹친 변경은 묻지 않음
    b.route('**/api/g/bc/save', lambda r: r.abort()); edit(b, K(4), {'dt': 77}); b.wait_for_function("window.__bcl.BCL.off===1", timeout=15000)
    edit(a, K(4), {'dt': 77}); settle(a); b.unroute('**/api/g/bc/save'); sync(b); settle(b)
    check(stat(b)['conf'] == 0 and dt(b, K(4)) == 77, '두 직원이 같은 값으로 변경하면 충돌로 묻지 않음', stat(b))

    # 5) 응답 유실: 서버에는 반영됐지만 응답이 끊김 → 같은 요청 번호로 다시, 한 번만 반영
    def lose(route):
        route.fetch(); route.abort()
    s0 = seq(); n0 = len(a.saves); a.route('**/api/g/bc/save', lose)
    edit(a, K(5), {'dt': 55}); a.wait_for_function("window.__bcl.BCL.off===1", timeout=15000)
    check(seq() == s0 + 1 and a.evaluate("!!window.__bcl.BCL.out"), '응답이 끊김: 서버 순번 +1 · 화면은 묶음을 그대로 가짐', [seq(), s0])
    a.unroute('**/api/g/bc/save'); a.evaluate("window.__bcl.bclRun()"); settle(a)
    rids = [json.loads(x)['rid'] for x in a.saves[n0:]]
    check(len(rids) == 2 and rids[0] == rids[1] and seq() == s0 + 1 and srow(K(5))['d']['body']['dt'] == 55, '같은 요청 번호로 다시 보냄 → 한 번만 반영(순번 그대로)', [rids, seq(), s0])

    # 5-1) 보내는 중에 편집: 새 값은 이 기기 저장이 끝난 후에만 보냄(GPT 3.193.0 재확인 P1)
    a.evaluate("()=>{window.__sv=[];const f=window.fetch;window.fetch=async(u,o)=>{if(!/bc\\/save/.test(u))return f(u,o);const sn=await __tw.Store.snap(),b=JSON.parse(o.body);window.__sv.push([b.rows.map(r=>r.body&&r.body.dt),sn.db.inst['%s']&&sn.db.inst['%s'].dt]);const r=await f(u,o);if(window.__sv.length===1){begin();setI('%s',{dt:62});end();__tw.f().dirty();}return r;};}" % (K(5), K(5), K(5)))
    edit(a, K(5), {'dt': 61}); a.wait_for_function("window.__sv.length>=2", timeout=15000); settle(a); v = a.evaluate("window.__sv")
    check(v[0] == [[61], 61] and v[1] == [[62], 62] and srow(K(5))['d']['body']['dt'] == 62, '보내는 중의 편집은 이 기기에 저장된 후 보냄', v)

    # 5-2) 「서버 값 사용」을 선택하고 이 기기 저장이 끝나기 전에 닫음 → 다시 열어도 버린 값이 서버를 덮지 않음(GPT 3차 P1)
    HOLD = "()=>{window.__sm=__tw.Store.setMany;__tw.Store.setMany=()=>new Promise(()=>{});}"
    a.route('**/api/g/bc/save', lambda r: r.abort()); edit(a, K(7), {'dt': 71}); a.wait_for_function("window.__bcl.BCL.off===1", timeout=15000)
    edit(b, K(7), {'dt': 72}); settle(b); a.unroute('**/api/g/bc/save'); sync(a); a.wait_for_function("window.__bcl.bclStat().conf===1", timeout=15000); a.wait_for_timeout(900)
    a.evaluate(HOLD); a.evaluate("()=>{window.__bcl.bclResolve('inst|%s','theirs');}" % K(7)); a.wait_for_timeout(1500)
    check(dt(a, K(7)) == 72, '「서버 값 사용」: 화면은 바로 72', dt(a, K(7)))
    a.close(); a = new(A, 'a1'); ready(a); a.wait_for_timeout(2500); v = [stat(a)['conf'], dt(a, K(7)), srow(K(7))['d']['body']['dt']]
    check(v == [1, 71, 72], '저장 전에 닫고 다시 열면 확인 항목이 그대로 남음 · 서버 값 72 유지', v)
    a.evaluate("()=>window.__bcl.bclResolve('inst|%s','theirs')" % K(7)); settle(a); a.close(); a = new(A, 'a1b'); ready(a); settle(a); v = [stat(a)['conf'], dt(a, K(7)), srow(K(7))['d']['body']['dt']]
    check(v == [0, 72, 72], '저장이 끝나면 확인 항목 해제 · 화면과 서버 모두 72', v)

    # 5-3) 이 기기 저장이 실패(용량 초과 등)하면 보내지 않고 기다림 → 저장되면 이어서 보냄(GPT 3차 P2)
    a.evaluate("()=>{window.__sm=__tw.Store.setMany;__tw.Store.setMany=()=>Promise.reject(new Error('quota'));}"); n0 = len(a.saves)
    edit(a, K(8), {'dt': 81}); a.wait_for_function("window.__bcl.BCL.note==='dev'", timeout=15000); a.wait_for_timeout(1500)
    check(len(a.saves) == n0 and '이 기기에 저장하지 못함' in chip(a) and '대기 1' in chip(a), '이 기기 저장 실패: 서버로 보내지 않음 · 상태 표시', [len(a.saves) - n0, chip(a)])
    edit(b, K(20), {'dt': 91}); settle(b)
    a.evaluate("()=>{__tw.Store.setMany=window.__sm;window.__bcl.bclRun();}"); a.wait_for_function("window.__bcl.BCL.note===''&&!window.__bcl.BCL.off", timeout=30000); settle(a); sync(a); a.wait_for_function("DB.inst['%s'].dt===91" % K(20), timeout=15000); settle(a)
    check(srow(K(8))['d']['body']['dt'] == 81 and dt(a, K(20)) == 91, '저장이 되면 이어서 보내고 다른 사람의 변경도 받음', [srow(K(8)), dt(a, K(20))])

    # 6) 기기 종료 뒤 재개: 보내지 못한 채 화면을 닫았다 열어도 이어서 보냄(처음 맞춤 아님)
    a.route('**/api/g/bc/save', lambda r: r.abort()); edit(a, K(6), {'dt': 66}); a.wait_for_function("window.__bcl.BCL.off===1&&!!window.__bcl.BCL.out", timeout=15000)
    a.wait_for_timeout(900); nb = len(a.evaluate("window.__bcl.bclKv('bak')")); a.close()
    a = new(A, 'a2'); ready(a); settle(a)
    check(srow(K(6))['d']['body']['dt'] == 66 and dt(a, K(6)) == 66 and len(a.evaluate("window.__bcl.bclKv('bak')")) == nb, '다시 연 뒤 보내지 못한 변경을 이어서 보냄(보관 건수 그대로)', [srow(K(6)), dt(a, K(6))])

    # 7) 대량 삭제는 확인을 받은 후에만
    for part in range(3):   # 서버 행을 60개 넘게
        rows = [dict(tb='inst', k=f'VM{2000 + i}|2027-01-12|ICN', rv=0, d1='2027-01-12', stn='ICN', t0='', body=dict(dt=1, fr='ICN', to='')) for i in range(part * 10, part * 10 + 10)]
        assert api(B, 'POST', 'bc/save', dict(rid=f'more{part}', rows=rows)).ok
    for part in range(3):
        rows = [dict(tb='inst', k=f'VN{3000 + i}|2027-01-13|ICN', rv=0, d1='2027-01-13', stn='ICN', t0='', body=dict(dt=1, fr='ICN', to='')) for i in range(part * 10, part * 10 + 10)]
        assert api(B, 'POST', 'bc/save', dict(rid=f'more2{part}', rows=rows)).ok
    sync(a); a.wait_for_function("Object.keys(DB.inst).length===90", timeout=15000); settle(a)
    s0 = seq(); a.evaluate("()=>{begin();for(const k in DB.inst){TX.inst[k]=DB.inst[k];delete DB.inst[k];}end();__tw.f().dirty();}")
    a.wait_for_function("window.__bcl.bclStat().mass===90", timeout=15000); a.wait_for_timeout(1500)
    check(seq() == s0 and '확인 필요' in chip(a), '90편을 한꺼번에 삭제 → 보내지 않고 확인 대기', [seq(), s0, chip(a)])
    a.evaluate("window.__bcl.bclMass(false)"); a.wait_for_function("Object.keys(DB.inst).length===90", timeout=10000); settle(a)
    check(seq() == s0 and stat(a)['mass'] == 0, '「서버 값으로 복원」 → 화면 90편 · 서버 변경 없음', [seq(), s0])

    # 8) 이 기기 자료가 통째로 바뀜(백업 가져오기 · 전체 초기화) → 지우지 않고 서버 자료로 다시 맞춤
    a.evaluate("()=>{DB.inst={};DB.blocks=[];delete DB.bcl;__tw.f().dirty();}"); a.wait_for_function("Object.keys(DB.inst).length===90&&window.__bcl.bclStat().ready", timeout=20000); settle(a)
    check(seq() == s0, '기기 자료 교체 뒤에도 서버 행을 지우지 않음', [seq(), s0])

    # 9) 끄기 → 이 기기 저장으로 계속 · 켜면 이어서
    assert api(A, 'POST', 'admin/bc/live', {'on': False}).ok
    sync(a); a.wait_for_function("!window.__bcl.bclStat().on", timeout=10000)
    edit(a, K(7), {'dt': 70}); a.wait_for_timeout(1500)
    check(seq() == s0 and not a.locator('#bclChip').is_visible() and dt(a, K(7)) == 70, '끈 뒤의 변경은 이 기기에만(서버 순번 그대로 · 표시 숨김)', [seq(), s0])
    r = api(A, 'POST', 'bc/save', dict(rid='offx', live=1, gen=1, acl='x', rows=[dict(tb='inst', k=K(8), rv=1, d1='2027-01-10', stn='ICN', body={})]))
    check(r.status == 409 and r.json().get('off'), '꺼진 동안 화면 엔진의 저장은 서버가 받지 않음(409 off)', [r.status, r.text()[:120]])
    assert api(A, 'POST', 'admin/bc/live', {'on': True}).ok
    ready(a); settle(a)
    check(srow(K(7))['d']['body']['dt'] == 70, '다시 켜면 그동안의 변경을 이어서 보냄', srow(K(7)))

    # 10) 계정 · 권한이 변경됨 → 보내지 않은 변경은 보내지 않고 보관, 서버 자료로 맞춤
    a.route('**/api/g/bc/save', lambda r: r.abort()); edit(a, K(9), {'dt': 123}); a.wait_for_function("window.__bcl.BCL.off===1", timeout=15000); a.wait_for_timeout(900)
    a.evaluate("(async()=>{const s=await window.__bcl.bclKv('state');s.acl='0:r.r.r';s.out=null;await window.__bcl.bclKv('state',s);})()")
    s0 = seq(); a.close(); a = new(A, 'a3'); ready(a); settle(a); a.wait_for_timeout(1200)
    bak = a.evaluate("window.__bcl.bclKv('bak')")
    check(seq() == s0 and dt(a, K(9)) == 9 and bak[-1]['why'] == 'ctx' and any(x[0] == 'inst|' + K(9) for x in bak[-1]['rows']), '권한 표시가 바뀜: 보내지 않은 변경은 보내지 않고 보관 · 화면은 서버 값(9)', [seq(), s0, dt(a, K(9)), str(bak[-1])[:200]])

    # 10-1) 보관(bak)을 저장하지 못하면 이 기기 자료를 서버 자료로 바꾸지 않고 멈춤(GPT 4차 P1)
    a.route('**/api/g/bc/save', lambda r: r.abort()); edit(a, K(10), {'dt': 124}); a.wait_for_function("window.__bcl.BCL.off===1", timeout=15000); a.wait_for_timeout(900)
    a.evaluate("(async()=>{const s=await window.__bcl.bclKv('state');s.acl='0:r.r.r';s.out=null;await window.__bcl.bclKv('state',s);})()"); a.unroute('**/api/g/bc/save')
    s0 = seq(); a.evaluate("()=>{const p=IDBObjectStore.prototype,o=p.put;window.__pt=()=>{p.put=o;};p.put=function(v,k){if(this.name==='kv'&&k==='bak')throw new Error('quota');return o.apply(this,arguments);};window.__bcl.BCL.ready=0;window.__bcl.BCL.offN=0;window.__bcl.bclRun();}")
    a.wait_for_function("window.__bcl.BCL.note==='dev'", timeout=20000); a.wait_for_timeout(1500); v = [dt(a, K(10)), seq() - s0, chip(a), stat(a)['ready']]
    check(v[0] == 124 and v[1] == 0 and '이 기기에 저장하지 못함' in v[2] and not v[3], '보관하지 못하면 이 기기의 변경(124)을 그대로 두고 멈춤', v)
    a.evaluate("()=>{window.__pt();window.__bcl.BCL.holdT=0;window.__bcl.bclRun();}"); a.wait_for_function("window.__bcl.bclStat().ready&&!window.__bcl.BCL.off", timeout=20000); settle(a); bak = a.evaluate("window.__bcl.bclKv('bak')")
    check(seq() == s0 and dt(a, K(10)) == 10 and any(x[0] == 'inst|' + K(10) for x in bak[-1]['rows']), '보관할 수 있게 되면 보관한 후 서버 자료로 맞춤', [seq(), s0, dt(a, K(10))])

    # 10-2) 저장 권한이 없던 화면: 권한을 받으면 새로 고침 없이 다시 확인(GPT 4차 P2)
    a.evaluate("()=>{const B=window.__bcl.BCL;B.ro=1;B.ctx=Object.assign({},B.ctx,{acl:'0:r.r.r'});}"); assert api(A, 'POST', 'me/status', dict(st='', txt='x')).ok
    sync(a); a.wait_for_function("window.__bcl.BCL.ro===0&&window.__bcl.bclStat().ready", timeout=20000); settle(a); edit(a, K(11), {'dt': 111}); settle(a)
    check(srow(K(11))['d']['body']['dt'] == 111, '회사 설정이 변경된 후 권한을 다시 확인하고 저장', srow(K(11)))

    # 11) 신호가 같으면 요청을 만들지 않음
    reqs = []; a.on('request', lambda q: reqs.append(q.url) if '/api/g/bc/' in q.url else None)
    sync(a); a.wait_for_timeout(800); sync(a); a.wait_for_timeout(800)
    check(not reqs, '변경이 없으면 동기화마다 바차트 요청 0', reqs[:3])

    # 12) 자동 배정뿐인 편(기재 = 원래 기재)은 직원의 변경으로 보지 않음 — 서버에 다른 값이 먼저 있으면 묻지 않고 서버 값
    ready(b); settle(b)
    b.evaluate("window.__bclHold=1"); sync(b); b.wait_for_function("!window.__bcl.bclStat().on")
    b.evaluate("()=>{begin();setI('VA0001|2027-01-20|ICN',{t:'HL1',t0:'HL1'});setI('VA0003|2027-01-20|ICN',{t:'HL1',t0:'HL9'});end();__tw.f().dirty();}"); b.wait_for_timeout(900)
    auto = lambda k, t, t0=None: dict(tb='inst', k=k, rv=0, d1='2027-01-20', stn='ICN', t0=t0 or t, body=dict(t=t, t0=t0 or t, fr='ICN', to=''))
    assert api(A, 'POST', 'bc/save', dict(rid='au1', rows=[auto('VA0001|2027-01-20|ICN', 'HL2'), auto('VA0003|2027-01-20|ICN', 'HL2')])).ok
    n0 = len(b.saves); b.evaluate("window.__bclHold=0"); sync(b); b.wait_for_function("window.__bcl.bclStat().ready&&window.__bcl.bclStat().conf===1", timeout=20000); b.wait_for_timeout(1200)
    v = b.evaluate("[DB.inst['VA0001|2027-01-20|ICN'].t, DB.inst['VA0003|2027-01-20|ICN'].t, window.__bcl.BCL.conf.has('inst|VA0003|2027-01-20|ICN')]")
    check(v == ['HL2', 'HL1', True] and len(b.saves) == n0, '받을 때: 자동 배정뿐인 편은 서버 값으로(묻지 않음) · 직원이 기재를 변경한 편은 선택 대기', [v, len(b.saves) - n0])
    b.evaluate("window.__bcl.bclResolve('inst|VA0003|2027-01-20|ICN','theirs')"); settle(b)
    b.route('**/api/g/bc/save', lambda r: r.abort()); b.evaluate("()=>{begin();setI('VA0002|2027-01-20|ICN',{t:'HL1',t0:'HL1'});end();__tw.f().dirty();}"); b.wait_for_function("window.__bcl.BCL.off===1&&!!window.__bcl.BCL.out", timeout=15000)
    assert api(A, 'POST', 'bc/save', dict(rid='au2', rows=[auto('VA0002|2027-01-20|ICN', 'HL3')])).ok
    b.unroute('**/api/g/bc/save'); b.evaluate("window.__bcl.bclRun()"); settle(b)
    check(b.evaluate("DB.inst['VA0002|2027-01-20|ICN'].t") == 'HL3' and stat(b)['conf'] == 0 and srow('VA0002|2027-01-20|ICN')['d']['body']['t'] == 'HL3', '보낼 때(409): 자동 배정뿐인 편은 서버 값으로 · 충돌 0', stat(b))

    # 13) 편성 비교: 서버 일감을 임대한 화면만 · 계산 중 편이 변경되면 완료하지 않음
    cmpn = lambda p: p.evaluate("(async()=>(await window.__g.gApi('GET','sync?ev=0&cv=')).bc.cmp)()")
    ready(a); settle(a); sync(a)
    check(cmpn(a) >= 1, '편 저장 후 기다리는 편성 비교가 있음', cmpn(a))
    a.evaluate("(async()=>{__CW.cfg=await window.__g.gApi('GET','crew/cfg');})()")
    def mid(route):   # 계산하는 사이 다른 기기가 편을 변경
        api(B, 'POST', 'bc/save', dict(rid='mid1', rows=[dict(tb='inst', k='VB0001|2027-01-21|ICN', rv=0, d1='2027-01-21', stn='ICN', t0='', body=dict(dt=3, fr='ICN', to=''))]))
        route.continue_()
    a.route('**/api/g/crew/pairs*', mid); r1 = a.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return r?1:0})()"); a.unroute('**/api/g/crew/pairs*')
    check(r1 == 0 and cmpn(a) >= 1, '계산하는 사이 편이 변경되면 이번 비교는 버림(일감은 다시 대기)', [r1, cmpn(a)])
    posts = []; a.on('request', lambda q: posts.append(q.url.split('/api/g/')[1]) if '/api/g/' in q.url and q.method == 'POST' else None)
    sync(a); a.wait_for_function("window.__bcl.BCL.cur.seq===window.__bcl.BCL.sig.seq&&!window.__bcl.BCL.busy", timeout=15000); settle(a)
    r2 = a.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return r?1:0})()")
    check(r2 == 1 and cmpn(a) == 0 and 'bc/cmp/lease' in posts and 'bc/cmp/done' in posts, '최신 자료를 받은 후 임대 → 비교 → 일감 완료(기다리는 비교 0)', [r2, cmpn(a), posts])
    r3 = a.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return r?1:0})()")
    check(r3 == 0, '기다리는 일감이 없으면 자동 비교는 하지 않음', r3)
    # 14) 패턴을 변경한 후 비교 요청이 실패하면 다시 요청(GPT 5차 P2)
    q = []; a.on('request', lambda r: q.append(r.url) if r.url.endswith('/bc/cmp/need') else None); a.route('**/api/g/bc/cmp/need', lambda r: r.abort())
    v = a.evaluate("(async()=>{const B=window.__bcl.BCL;B.rest='x';B.restT=0;await window.__bcl.bclCmpTick(true);const x=[B.restQ,B.rest];await window.__bcl.bclCmpTick(false);return x.concat(B.restQ);})()"); n0 = len(q); a.unroute('**/api/g/bc/cmp/need')
    w = a.evaluate("(async()=>{const B=window.__bcl.BCL;B.restT=0;await window.__bcl.bclCmpTick(false);return [B.restQ,B.rest!=='x'];})()")
    check(v == [1, 'x', 1] and n0 == 1 and w == [0, True] and len(q) == 2, '비교 요청이 실패하면 30초 뒤 다시 요청 · 성공하면 멈춤', [v, n0, w, len(q)])
    check(not errs, '화면 오류 없음', errs[:3])
    A.close(); B.close()

if __name__ == '__main__':
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test'), stdout=subprocess.PIPE)
    try:
        server.stdout.readline()
        with sync_playwright() as pw:
            br = pw.chromium.launch(); run(br); br.close()
    finally:
        server.terminate()
    print('\n== shot280:', '모두 통과' if not BAD else f'FAIL {len(BAD)}', BAD)
    sys.exit(1 if BAD else 0)
