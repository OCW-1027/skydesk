"""A6 3단계 준비(3.145.0): 전체 받기 · 행별 선택 · 차이 보기 · 낡은 캐시 정리. 가상 자료 · 로컬 서버만."""
import os, re, secrets, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = 8857
U = f'http://localhost:{PORT}/'
H = {'Origin': U[:-1], 'X-G': '1'}
HERE = Path(__file__).resolve().parent
BAD = []

def check(v, txt, x=None):
    if v: print('ok  ', txt)
    else:
        BAD.append(txt); print('FAIL', txt, '' if x is None else str(x)[:400])

def run(browser):
    A, B = [browser.new_context(service_workers='block', viewport={'width': 1366, 'height': 900}) for _ in range(2)]
    login = dict(lid='testmaker', pw=secrets.token_hex(15) + 'Aa1!')
    for context, action, data in [(A, 'setup', dict(login, nm='가상메이커', dept='가상지점')), (B, 'login', login)]:
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(U) else r.abort())
        reply = context.request.post(U + 'api/g/' + action, headers=H, data=data)
        assert reply.ok, (action, reply.status)
    assert A.request.post(U + 'api/g/admin/bc/on', headers=H, data={}).ok
    errs = []
    def new(context, lang=None):
        p = context.new_page()
        p.on('dialog', lambda d: d.accept())
        p.on('pageerror', lambda e: errs.append(str(e)))
        if lang: p.add_init_script(f"try{{localStorage.setItem('sdLang','{lang}')}}catch(e){{}}")
        p.goto(U)
        p.wait_for_function("window.__g?.GS?.me?.mk && typeof go==='function'")
        p.evaluate("go('cfg')")
        p.locator('#bcsUp').wait_for()
        return p
    def fill(p, n, dt=5, extra=0):
        p.evaluate("""([n,dt,extra])=>{DB.inst={};DB.blocks=[];
          for(let i=0;i<n;i++)setI('VL'+(1000+i)+'|2027-01-10|ICN',{dt:i<3?dt+i:i});
          for(let i=0;i<extra;i++)setI('VL'+(2000+i)+'|2027-01-11|ICN',{dt:7});}""", [n, dt, extra])
    def busy(p):
        p.wait_for_function('!document.querySelector("#bcsBox[aria-busy]")', timeout=60000)
        return p.inner_text('#bcsMsg')
    def act(p, sel):
        p.locator(sel).click(); p.wait_for_timeout(60); return busy(p)
    def seq():
        return A.request.get(U + 'api/g/admin/bc').json()['seq']
    keys = lambda p: p.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('sd-bcs-index',1);q.onupgradeneeded=()=>q.result.createObjectStore('snap');
      q.onsuccess=()=>{const d=q.result,k=d.transaction('snap').objectStore('snap').getAllKeys();k.onsuccess=()=>{d.close();r(k.result.length)};k.onerror=()=>{d.close();r(-1)}};q.onerror=()=>r(-1)})""")

    a = new(A); fill(a, 30); act(a, '#bcsUp')
    check(seq() == 3, '기기 A가 30행 올림(순번 3)', seq())

    # 1) 캐시 없는 새 기기는 전체 받기로 시작
    b = new(B); reqs = []
    b.on('request', lambda r: reqs.append(r.url.split('/api/g/')[1]) if '/api/g/bc/' in r.url else None)
    fill(b, 30); msg = act(b, '#bcsCmp')
    full = [x for x in reqs if x.startswith('bc/full')]; pulls = [x for x in reqs if x.startswith('bc/pull')]
    check(len(full) == 1 and len(pulls) == 1 and 'seq=3' in pulls[0] and ('같음 30' in msg), '새 기기: 전체 받기 1회 + 끝 순번(3)부터 이어 받기 1회 → 같음 30', [full, pulls, msg])
    reqs.clear(); msg = act(b, '#bcsCmp')
    check(not [x for x in reqs if x.startswith('bc/full')] and '같음 30' in msg, '두 번째 비교는 캐시에서 이어 받기만(전체 받기 없음)', reqs)

    # 2) 행별 선택 화면
    fill(b, 30, 50, 2); msg = act(b, '#bcsCmp')
    check('다름 3' in msg and '이 기기에만 2' in msg, '기기 B에서 3편 수정 · 2편 추가 → 다름 3 · 이 기기에만 2', msg)
    n_chk = b.locator('#bcsOut [data-bcsk]:checked').count()
    check(b.locator('#bcsOut [data-bcsk]').count() == 5 and n_chk == 5 and '변경 3행 · 추가 2행' in b.inner_text('#bcsSel'), '목록 5행 · 기본은 모두 선택 · 선택 요약', b.inner_text('#bcsOut')[:300])
    b.locator('#bcsOut [data-bcsdf]').first.click(); b.locator('#bcsOut .bcsdf').wait_for()
    df = b.inner_text('#bcsOut .bcsdf')
    check('시각 이동(분)' in df and '50' in df and '5' in df and '이 기기' in df and '서버' in df, '차이 보기: 칸 이름 · 이 기기 값 50 · 서버 값 5', df)
    b.screenshot(path='/tmp/shot237.png', full_page=False)
    b.locator('#bcsOut [data-bcsdf]').first.click(); b.wait_for_timeout(100)
    check(b.locator('#bcsOut .bcsdf').count() == 0, '차이 닫기')
    b.locator('#bcsOut [data-bcsk="inst|VL1001|2027-01-10|ICN"]').uncheck(); b.locator('#bcsOut [data-bcsk="inst|VL2001|2027-01-11|ICN"]').uncheck()
    check('변경 2행 · 추가 1행' in b.inner_text('#bcsSel'), '두 행 선택 해제 → 변경 2 · 추가 1', b.inner_text('#bcsSel'))
    s0 = seq(); msg = act(b, '#bcsUpSel')
    check(seq() == s0 + 1 and '저장 3' in msg and '그대로 둔 2행' in msg, '선택한 행 업로드 → 3행 저장 · 선택하지 않은 2행은 그대로', msg)
    msg = act(b, '#bcsCmp')
    check('같음 32' not in msg and '다름 1' in msg and '이 기기에만 1' in msg, '다시 비교 → 남긴 2행만 다름 1 · 이 기기에만 1', msg)
    b.locator('#bcsOut [data-bcsnone="D"]').click(); b.locator('#bcsOut [data-bcsnone="lo"]').click()
    check(b.locator('#bcsUpSel').is_disabled(), '모두 해제하면 올리기 단추가 꺼짐')
    b.locator('#bcsOut [data-bcsall="D"]').click()
    check(b.locator('#bcsOut [data-bcsk]:checked').count() == 1 and not b.locator('#bcsUpSel').is_disabled(), '「모두 선택」(다름)')

    # 3) 비교 뒤 기기 자료가 변경되면 「선택한 행 업로드」는 멈춤
    b.evaluate("setI('VL1005|2027-01-10|ICN',{dt:99});dbBump()"); s0 = seq(); b.locator('#bcsUpSel').click(); b.wait_for_timeout(300); msg = busy(b)
    check(seq() == s0 and '다시 비교' in msg and b.locator('#bcsOut [data-bcsk]').count() == 0, '비교 뒤 기기 자료가 변경되면 올리지 않고 다시 비교 안내', msg)

    # 4) 비교 뒤 서버가 변경된 행의 차이 보기 · 서버에서 삭제된 행
    msg = act(b, '#bcsCmp')
    a.evaluate("setI('VL1001|2027-01-10|ICN',{dt:77})"); act(a, '#bcsCmp'); act(a, '#bcsUp')
    b.locator('#bcsOut [data-bcsdf="inst|VL1001|2027-01-10|ICN"]').click(); b.wait_for_function("/다시 비교/.test(document.querySelector('#bcsOut .bcsdr')?.textContent||'')")
    check(True, '비교 뒤 서버 값이 변경된 행 → 「다시 비교」 안내(옛 값으로 비교하지 않음)')
    rv = [w for w in A.request.post(U + 'api/g/bc/rows', headers=H, data={'keys': [['inst', 'VL1002|2027-01-10|ICN']]}).json()['rows']][0]['rv']
    assert A.request.post(U + 'api/g/bc/save', headers=H, data={'rid': secrets.token_hex(8), 'rows': [{'tb': 'inst', 'k': 'VL1002|2027-01-10|ICN', 'rv': rv, 'del': 1}]}).ok
    msg = act(b, '#bcsCmp'); row = b.locator('#bcsOut tr', has=b.locator('[data-bcsk="inst|VL1002|2027-01-10|ICN"]'))
    check('서버에서 삭제됨' in row.inner_text(), '서버에서 지운 행은 상태 「서버에서 삭제됨」', row.inner_text())
    b.locator('#bcsOut [data-bcsdf="inst|VL1002|2027-01-10|ICN"]').click(); b.wait_for_function("/복원/.test(document.querySelector('#bcsOut .bcsdr')?.textContent||'')")
    check(True, '삭제된 행의 차이 보기 → 올리면 복원 안내')

    # 5) 캐시 위치의 변경 기록이 정리된 것처럼(409 resync) → 전체 받기로 한 번 다시
    hit = []
    def resync(route):
        q = dict(x.split('=', 1) for x in route.request.url.split('?', 1)[1].split('&'))
        if not hit and 'seq' in q:
            hit.append(1); from urllib.parse import unquote
            route.fulfill(status=409, content_type='application/json', body='{"ok":false,"resync":true,"gen":%s,"end":0,"acl":"%s","err":"x"}' % (q['gen'], unquote(q['acl'])))
        else: route.continue_()
    b.route('**/bc/pull?*', resync); reqs.clear(); msg = act(b, '#bcsCmp'); b.unroute('**/bc/pull?*')
    check(hit and len([x for x in reqs if x.startswith('bc/full')]) == 1 and '비교 끝' in msg, '이어 받기가 「처음부터」(409)면 전체 받기로 한 번 다시 받아 비교 완료', [reqs, msg])

    # 6) 낡은 캐시 정리: 다른 키 · 로그아웃
    b.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('sd-bcs-index',1);q.onsuccess=()=>{const d=q.result,t=d.transaction('snap','readwrite');t.objectStore('snap').put({seq:1,ord:0,rows:new Map()},'old-company-key');t.oncomplete=()=>{d.close();r()}}})""")
    n0 = keys(b); b.reload(); b.wait_for_function("window.__g?.GS?.me?.mk && typeof go==='function'"); b.evaluate("go('cfg')"); b.locator('#bcsCmp').wait_for(); act(b, '#bcsCmp'); n1 = keys(b)
    check(n0 == 2 and n1 == 1, '회사 · 권한이 다른 옛 캐시는 다음 비교 때 지움(2 → 1)', [n0, n1])
    b.evaluate("window.__g.logout()"); b.wait_for_function("!window.__g?.GS?.me", timeout=15000); b.wait_for_timeout(4000); n2 = keys(b)
    check(n2 == 0 and b.evaluate("localStorage.getItem('sdBcsC')") is None, '로그아웃하면 이 기기의 비교 캐시를 모두 지움(표시도 지움)', n2)

    # 7) 영어 · 휴대폰
    e = new(A, 'en'); e.set_viewport_size({'width': 390, 'height': 800}); fill(e, 30, 60, 1); act(e, '#bcsCmp')
    e.locator('#bcsOut [data-bcsdf]').first.click(); e.locator('#bcsOut .bcsdf').wait_for()
    ko = e.evaluate("""()=>{const w=document.createTreeWalker(document.getElementById('bcsOut'),NodeFilter.SHOW_TEXT),o=[];for(let n;n=w.nextNode();){if(n.parentElement.closest('[data-noi18n]'))continue;if(/[가-힣]/.test(n.nodeValue))o.push(n.nodeValue.trim());}return o}""")
    check(not ko and 'Time shift (min)' in e.inner_text('#bcsOut .bcsdf') and 'Upload selected rows' in e.inner_text('#bcsOut'), '영어 화면: 목록 · 차이 보기에 한국어 없음', ko)
    ov = e.evaluate("(()=>{const b=document.getElementById('bcsBox');return [b.scrollWidth-b.clientWidth,document.documentElement.scrollWidth-innerWidth]})()")
    check(ov[0] <= 1 and ov[1] <= 1, '휴대폰(390px) 가로 넘침 없음', ov)
    vis = e.evaluate("(()=>{const t=document.querySelector('#bcsOut .bcsdf'),r=t.getBoundingClientRect(),c=[...t.rows[1].cells].map(x=>x.getBoundingClientRect());return [c.length,c.every(x=>x.width>20&&x.right<=innerWidth+1),Math.round(r.right)]})()")
    check(vis[0] == 3 and vis[1], '휴대폰: 차이 표의 세 칸(항목 · 이 기기 · 서버)이 모두 화면 안', vis)
    e.locator('#bcsOut .bcsdf').scroll_into_view_if_needed()
    e.screenshot(path='/tmp/shot237m.png', full_page=False)
    check(not errs, '화면 오류 없음', errs[:3])
    A.close(); B.close()

if __name__ == '__main__':
    env = {k: v for k, v in os.environ.items() if not k.startswith('G_')}
    server = subprocess.Popen(['node', str(HERE / 'gsrv.mjs')], env=dict(env, PORT=str(PORT), SD_COMPANY='local-test'), stdout=subprocess.PIPE)
    try:
        assert server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(); run(browser); browser.close()
    finally:
        server.terminate(); server.wait()
    print('\n== shot237:', '모두 통과' if not BAD else 'FAIL', BAD); sys.exit(1 if BAD else 0)
