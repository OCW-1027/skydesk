"""A6 병행 비교 진입 기준. 일회용 로컬 gsrv, 가상 기기 2대와 각 2탭."""
from contextlib import closing
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import tempfile
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

PORT = 8858
URL = f'http://localhost:{PORT}/'
HERE = Path(__file__).resolve().parent


def check(ok, what):
    if not ok:
        raise AssertionError(what)
    print('ok  ', what)


def call(ctx, path, body=None, expected=200):
    h = {'Origin': URL[:-1], 'X-G': '1'}
    r = ctx.request.fetch(URL+'api/g/'+path, method='GET' if body is None else 'POST',
                          headers=h, data=body, max_redirects=0)
    if r.status != expected:
        raise AssertionError((path.split('?')[0], r.status, expected))
    return r.json()


def tab(ctx, maker):
    p = ctx.new_page()
    p.on('dialog', lambda d: d.accept())
    p.goto(URL)
    p.wait_for_function("window.__g?.GS?.me && typeof go==='function'")
    assert p.evaluate('!!__g.GS.me.mk') == maker
    if maker:
        p.evaluate("go('cfg')")
        p.locator('#bcsCmp').wait_for()
    return p


def click(p, button):
    p.locator(button).click()
    p.wait_for_function("!document.querySelector('#bcsBox[aria-busy]')")
    return p.inner_text('#bcsMsg')


def direct(db, restricted):
    rows = {('inst', k): (v, d) for k, v, d in db.execute('SELECT fid,rv,del FROM bc_inst')}
    rows.update({('block', k): (v, d) for k, v, d in db.execute('SELECT id,rv,del FROM bc_block')})
    for kind, k, sk, scope, v, d in db.execute('SELECT kind,k,sk,scope,rv,del FROM bc_rec'):
        if not restricted or scope != 'rev':
            rows['rec', kind, k, sk] = (v, d)
    return rows


def read(p, path, query=None, body=None):
    # 실제 탭에서 조회. 메이커가 아닌 사용자는 시험용 설정 패널을 열지 않는다.
    url = '/api/g/bc/'+path+('?' + urlencode(query) if query else '')
    return p.evaluate("""async ([url,b])=>{
      const r=await fetch(url,b?{method:'POST',headers:{'X-G':'1','Content-Type':'application/json'},
        body:JSON.stringify(b)}:{headers:{'X-G':'1'}});
      if(!r.ok)throw Error('read '+r.status);
      return r.json();
    }""", [url, body])


def collect(p, limited, old=None):
    state, pos = old if old else ({}, {})
    path = 'pull' if old else 'full'
    q = dict(pos, lim=1)
    seen = set()
    for _ in range(40):
        j = read(p, path, q)
        if limited:
            assert 'R4-HIDDEN' not in json.dumps(j)
            assert all('amt' not in r.get('d', {}) for r in j['rows'])
        if 'end' in q:
            assert j['end'] == q['end'] and j['acl'] == q['acl'] and j['gen'] == q['gen']
        for r in j['rows']:
            k = tuple(r['key'])
            if path == 'full':
                assert k not in state
            if r.get('gone'):
                state.pop(k, None)
            else:
                state[k] = r['rv'], r['del']
        if j['done']:
            assert j['seq'] == j['end']
            return state, {k:j[k] for k in ('gen','seq','ord','acl')}
        q.update({k:j[k] for k in ('gen','end','acl')})
        q.update({k:j[k] for k in (('seq','ord') if old else ('after',))})
        marker = json.dumps(q, sort_keys=True)
        assert marker not in seen
        seen.add(marker)
    raise AssertionError('pagination did not finish')


def scenario(browser, db):
    a, b = [browser.new_context(service_workers='block') for _ in range(2)]
    for device in (a, b):
        device.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
    call(a, 'setup', dict(lid='r4maker', pw=secrets.token_urlsafe(22)+'Aa1!', nm='가상관리', dept='가상팀'))
    user = call(a, 'admin/users', dict(lid='r4view', nm='가상조회', role='E'))
    call(b, 'login', dict(lid=user['lid'], pw=user['tmp']))
    call(b, 'pw', dict(old=user.pop('tmp'), pw=secrets.token_urlsafe(22)+'Ab2!'))
    with db:
        db.executemany("INSERT INTO acl(id,sys,lvl,wk,who,scope,depts) VALUES(?,?,2,'u',?,'all','')",
                       [('r4-'+s, s, user['id']) for s in ('ops', 'com')])
    assert call(a, 'cfg')['ver'] == 35
    call(a, 'bc/full', expected=404)
    call(a, 'admin/bc/on', {})
    p, q = tab(a, True), tab(b, False)
    k = lambda i: f'VL{7100+i}|2027-01-10|ICN'
    p.evaluate("""()=>{DB.inst={}; DB.blocks=[{id:'R4block',kind:'mx',tail:'VL01',s:100,e:200}];
      for(let i=0;i<4;i++)setI('VL'+(7100+i)+'|2027-01-10|ICN',{dt:5+i})}""")
    click(p, '#bcsUp')
    assert len(direct(db, False)) == 5

    def save(*rows):
        return call(a, 'bc/save', dict(rid=secrets.token_hex(12), rows=rows))['seq']

    def rec(key, scope, rv=0):
        return dict(tb='rec', kind='sales', k=key, rv=rv, scope=scope, amt='100', body={'pax':3})

    v = save(rec('R4-HIDDEN','rev'), rec('R4-public','com'), rec('R4-move','com'))
    before = collect(q, True)
    check(before[0] == direct(db, True) and len(before[0]) == 7, 'limited full: 7 of 8, no hidden key in after')
    x, y = tab(a, True), tab(b, False)
    for t in (p, q):
        t.locator('#tabLock').wait_for()
    check(not y.locator('#bcsBox').is_visible(), 'two devices, old tabs locked, maker panel only on A')
    x.evaluate("""()=>{DB.inst={};DB.blocks=[];
      for(let i=0;i<6;i++)setI('VL'+(7100+i)+'|2027-01-10|ICN',{dt:i<2?30+i:5+i})}""")
    click(x, '#bcsCmp')
    assert x.locator('[data-bcsk]:checked').count() == 4
    excluded = {k(1), k(5)}
    for key in excluded:
        x.locator(f'[data-bcsk="inst|{key}"]').uncheck()
    baseline = direct(db, False)
    click(x, '#bcsUpSel')
    saved = [json.loads(s)[1] for s, in db.execute('SELECT k FROM bc_log WHERE seq>?', (v,))]
    assert sorted(saved) == [k(0), k(4)]
    check(not excluded.intersection(saved) and all(
        baseline.get(('inst', z)) == direct(db, False).get(('inst', z)) for z in excluded),
        'excluded commits = 0, selected commits = 2')
    delete = {'tb':'inst', 'k':k(2), 'rv':baseline['inst', k(2)][0], 'del':1}
    seq = save(delete, rec('R4-move','rev',v), rec('R4-HIDDEN','rev',v))
    save({**delete, 'rv':seq, 'del':0, 'd1':'2027-01-10', 'stn':'ICN'})
    save(dict(delete, rv=seq+1), rec('R4-HIDDEN','rev',seq))
    state, pos = collect(y, True, before)
    assert pos['seq'] == seq+2 and pos['ord'] == 1
    assert state['inst',k(2)][1] == 1 and len(state) == 7
    check(state == direct(db, True) == collect(y, True)[0], 'restricted full + pull: rv/del differences = 0')
    allrows, fullpos = collect(x, False)
    check(allrows == direct(db, False) and len(allrows) == 9 and fullpos['acl'] != pos['acl'],
          'maker full: rv/del differences = 0 and ACLs differ')
    keys = [['rec','sales',s,''] for s in ('R4-HIDDEN','R4-public','R4-move')]
    j = read(y, 'rows', body={'keys':keys})
    assert len(j['rows']) == 1 and j['rows'][0]['key'] == keys[1]
    check('amt' not in j['rows'][0]['d'] and len(read(x,'rows',body={'keys':keys})['rows']) == 3,
          'full, pull and rows: hidden key returns = 0, amount omitted')
    click(x, '#bcsCmp')
    snap = x.evaluate("""()=>new Promise((ok,fail)=>{
      const q=indexedDB.open('sd-bcs-index',1);q.onerror=fail;q.onsuccess=()=>{
        const d=q.result,r=d.transaction('snap').objectStore('snap').getAll();r.onerror=fail;
        r.onsuccess=()=>{d.close();ok(r.result.map(s=>[s.seq,[...s.rows].map(([k,v])=>[k,v.rv,v.del])]))}
      }})""")
    assert len(snap) == 1 and snap[0][0] == pos['seq']
    check({i:(r,d) for i,r,d in snap[0][1]} ==
          {'|'.join(i):v for i,v in allrows.items() if i[0] != 'rec'}, 'device A cache: rv/del differences = 0')
    call(a, 'admin/bc/off', {})
    call(a, 'bc/full', expected=404)
    a.close()
    b.close()


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        file = str(Path(tmp)/'isolated.sqlite')
        env = {k:v for k,v in os.environ.items() if not k.startswith('G_')}
        server = subprocess.Popen(['node', str(HERE/'gsrv.mjs')], stdout=subprocess.PIPE,
                                  env=dict(env, PORT=str(PORT), SD_COMPANY='local-test', G_DB=file))
        try:
            assert server.stdout.readline()
            with closing(sqlite3.connect(file)) as db, sync_playwright() as pw:
                browser = pw.chromium.launch()
                scenario(browser, db)
                browser.close()
        finally:
            server.terminate()
            server.wait()
