"""도움말 제작 도구 ① 촬영 — 실제 화면을 순서대로 조작하며 그림(도움말)과 장면 기록(영상)을 함께 남김.
한 번 적은 순서(spec_*.py)로 그림 · 영상 · 언어판을 다시 찍을 수 있음. 자료는 시험 서버의 가상 자료만 사용."""
import asyncio, base64, datetime, json, os, re, shutil, subprocess, time, urllib.error, urllib.parse, urllib.request
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.environ.get('GUIDE_OUT', '/home/claude/guide')
VW, VH, DSF = 1440, 744, 2

class Srv:
    def __init__(s, port=8891):
        port = s.port = int(os.environ.get('GUIDE_PORT', port)); s.url = f'http://localhost:{port}/'
        s.p = subprocess.Popen(['node', ROOT + '/tests/gsrv.mjs'], env=dict(os.environ, PORT=str(port)), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
    def call(s, m, pth, body=None, ck=None):
        h = {'X-G': '1', 'Origin': f'http://localhost:{s.port}', 'Content-Type': 'application/json'}
        if ck: h['Cookie'] = ck
        rq = urllib.request.Request(s.url + 'api/g/' + urllib.parse.quote(pth, safe='/?=&%'), method=m, data=json.dumps(body).encode() if body is not None else None, headers=h)
        try:
            with urllib.request.urlopen(rq) as r: return r.status, json.loads(r.read()), r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}'), None
    def admin(s, nm='김하늘', dept='영업기획팀'):
        st, j, c = s.call('POST', 'setup', {'lid': 'admin', 'nm': nm, 'dept': dept, 'pw': 'Garrula-2026'}); return c.split(';')[0]
    def user(s, ck, lid, nm, dept, ttl=''):
        st, j, _ = s.call('POST', 'admin/users', {'lid': lid, 'nm': nm, 'dept': dept, 'ttl': ttl, 'role': 'E'}, ck); assert st == 200, j
        st, _, c = s.call('POST', 'login', {'lid': lid, 'pw': j['tmp']}); k = c.split(';')[0]; _, _, c2 = s.call('POST', 'pw', {'old': j['tmp'], 'pw': 'New-pass-2026'}, k); return j['id'], (c2 or c).split(';')[0]
    def stop(s): s.p.terminate()

class Rec:
    """장면(scene) = 말 한 묶음 + 그동안 화면에서 일어나는 일"""
    def __init__(s, gid, lang='ko'):
        s.gid, s.lang = gid, lang; s.dir = f'{OUT}/{gid}/{lang}'; shutil.rmtree(s.dir, ignore_errors=True); os.makedirs(s.dir + '/st'); os.makedirs(s.dir + '/fig')
        s.sc = []; s.n = 0; s.cur = [VW * .62, VH * .6]; s.err = []; s.figs = {}; s.z = 1; s.cr = [0, 0, VW, VH]; s.left = {}; s.seen = set()
    async def open(s, srv, ck, page, wait, real=False):
        s.pw = await async_playwright().start(); s.b = await s.pw.chromium.launch(args=['--lang=' + ('ko-KR' if s.lang == 'ko' else 'en-GB')], env=dict(os.environ, LANGUAGE='ko' if s.lang == 'ko' else 'en_GB', LANG='ko_KR.UTF-8' if s.lang == 'ko' else 'en_GB.UTF-8'))
        cx = await s.b.new_context(viewport={'width': VW, 'height': VH}, device_scale_factor=DSF, locale='ko-KR' if s.lang == 'ko' else 'en-US', timezone_id='Asia/Seoul'); s.cx = cx
        await cx.add_init_script(("" if real else "window.__SD_NOLOGIN__=true;") + "window.print=()=>{};localStorage.setItem('sdLang','%s')" % s.lang)
        if s.lang == 'en': h = os.path.dirname(os.path.abspath(__file__)); await cx.add_init_script('window.__DATA_EN=Object.assign(' + open(h + '/en/names.json').read() + ',' + open(h + '/en/data.json').read() + ');' + open(h + '/dtv.js').read())
        await cx.add_cookies([{'name': 'gs', 'value': ck.split('=', 1)[1], 'domain': 'localhost', 'path': '/api/g', 'httpOnly': True, 'secure': True}])
        s.pg = pg = await cx.new_page()
        if s.lang == 'en':   # 영어 화면의 빈 날짜 칸은 누를 때 날짜 칸으로 바뀜 → 먼저 누른 뒤 넣음
            f0 = pg.fill
            async def fill(q, v, **k):
                l = pg.locator(q).first; await l.wait_for(state='attached')
                if await l.evaluate("e=>!!e.dataset.dt&&e.type==='text'"): await l.focus(); await pg.wait_for_timeout(80)
                await f0(q, v, **k)
            pg.fill = fill
        pg.on('pageerror', lambda e: s.err.append(str(e)))
        await pg.route(re.compile(r'https://.*'), lambda r: r.abort()); await pg.goto(srv.url)
        await pg.wait_for_function("window.__g&&window.__g.GS.on", timeout=180000)
        await pg.add_style_tag(content='*{caret-color:transparent!important;scroll-behavior:auto!important}*,*::before,*::after{transition:none!important;animation:none!important}.toastbox,#gcToast{display:none!important}')
        await s.goto(page, wait); await pg.wait_for_timeout(900)
    async def goto(s, page, wait):
        """권한을 다 읽기 전에는 관리 화면으로 옮겨지지 않으므로 열릴 때까지 다시 옮김"""
        for i in range(20):
            await s.pg.evaluate(f"go('{page}')")
            try: await s.pg.wait_for_selector(wait, timeout=1500); return
            except Exception:
                if i == 19: raise
    async def login(s, srv, ck, page, wait):
        """찍는 도중 다른 사람으로 바꿔 들어감(직원 화면 → 담당자 화면)"""
        await s.cx.clear_cookies(); await s.cx.add_cookies([{'name': 'gs', 'value': ck.split('=', 1)[1], 'domain': 'localhost', 'path': '/api/g', 'httpOnly': True, 'secure': True}]); pg = s.pg; await pg.goto(srv.url + '?u=2'); await pg.wait_for_function("window.__g&&window.__g.GS.on", timeout=180000)
        await pg.add_style_tag(content='*{caret-color:transparent!important;scroll-behavior:auto!important}*,*::before,*::after{transition:none!important;animation:none!important}.toastbox,#gcToast{display:none!important}')
        await s.goto(page, wait); await pg.wait_for_timeout(900)
    async def shot(s, **k):
        """영어판은 찍기 직전에 입력 칸의 가상 자료도 영어로 보이고, 찍은 뒤 되돌림"""
        if s.lang == 'en': s.left |= await s.pg.evaluate('__dtv()'); s.seen |= set(await s.pg.evaluate('__seen()'))
        await s.pg.screenshot(**k)
        if s.lang == 'en': await s.pg.evaluate('__dtu()')
    def _ev(s, **k): s.sc[-1]['ev'].append(k)
    async def still(s, kind='cut'):
        f = f'{s.dir}/st/{s.n:04d}.png'; await s.shot(path=f); s.n += 1; s._ev(k='still', f=f, how=kind)
    async def scene(s, *say, still=True, to=None):
        s.sc.append({'say': list(say), 'ev': [], 'to': to})
        if still: await s.still('fade')
    async def box(s, sel, nth=0):
        l = s.pg.locator(sel).nth(nth) if isinstance(sel, str) else sel
        await l.scroll_into_view_if_needed(); b = await l.bounding_box(); assert b, sel; return l, b
    async def move(s, sel, nth=0, dx=.5, dy=.5):
        y0 = await s.pg.evaluate('scrollY'); l, b = await s.box(sel, nth)
        if await s.pg.evaluate('scrollY') != y0: await s.pg.wait_for_timeout(120); await s.still('fade'); l, b = await s.box(sel, nth)
        x, y = b['x'] + b['width'] * dx, b['y'] + b['height'] * dy; s.follow(b); s._ev(k='cur', x=x, y=y); return l
    def follow(s, b):
        """확대 중이면 누를 곳이 화면 가운데쯤 들어올 때만 따라감(자주 흔들리지 않게)"""
        w, h = VW / s.z, VH / s.z; x, y, cw, ch = s.cr; X, Y = b['x'] + min(b['width'], w * .8) / 2, b['y'] + b['height'] / 2
        if abs(cw - w) < 1 and x + w * .1 < X < x + w * .9 and y + h * .16 < Y < y + h * .84 and b['x'] >= x - 4: return
        s.cr = [min(max(0, min(X - w * .42, b['x'] - 120)), VW - w), min(max(0, Y - h * .45), VH - h), w, h]; s._ev(k='cam', r=list(s.cr), z=9, par=1)
    def zoom(s, z=1):
        s.z = z
        if z == 1 and s.cr[2] != VW: s.cr = [0, 0, VW, VH]; s._ev(k='cam', r=None, par=1)
    async def click(s, sel, nth=0, wait=350, until=None, dx=.5, dy=.5):
        l = await s.move(sel, nth, dx, dy); s._ev(k='click'); await l.click()
        if until: await s.pg.wait_for_selector(until, timeout=15000)
        await s.pg.mouse.move(2, 2); await s.pg.wait_for_timeout(wait); await s.still()
    async def type(s, sel, text, nth=0, step=2):
        l = await s.move(sel, nth, .3 if len(text) < 40 else .2, .5); s._ev(k='click'); await l.click()
        if s.lang == 'en' and re.search('[가-힣]', text): step = len(text)   # 찾는 이름은 한 번에 넣고 영어로 보임
        for i in range(step, len(text) + step, step):
            await l.fill(text[:i]); await s.still('type')
    async def hl(s, sel, nth=0, pad=6):
        l, b = await s.box(sel, nth); await s.still(); s._ev(k='hl', r=[b['x'] - pad, b['y'] - pad, b['width'] + 2 * pad, b['height'] + 2 * pad])
    async def cam(s, sel=None, nth=0, pad=40, maxz=1.7):
        if sel is None: s._ev(k='cam', r=None); return
        l, b = await s.box(sel, nth); s._ev(k='cam', r=[b['x'] - pad, b['y'] - pad, b['width'] + 2 * pad, b['height'] + 2 * pad], z=maxz)
    async def fig(s, name, clip, marks=(), nth=0, pad=14, maxh=620, mclip=None, mpre=None, mpost=None):
        """mpre · mpost = 휴대폰 크기에서 그림 앞 · 뒤에 할 일(창으로 다시 열기 등). 도움말 그림: clip 범위만 잘라 번호를 붙임. marks = 고를 곳 목록(차례가 번호). 휴대폰에서 볼 그림은 실제 휴대폰 화면으로 한 장 더"""
        y0 = await s.pg.evaluate('scrollY'); await s.pg.evaluate('document.activeElement&&document.activeElement.blur()'); await s._fig(name, clip, marks, nth, pad, maxh, VW, VH)
        await s.pg.set_viewport_size({'width': 430, 'height': 1000}); await s.pg.wait_for_timeout(350)
        if mpre: await s.pg.evaluate(mpre); await s.pg.wait_for_timeout(900)
        await s._fig(name + '_m', mclip or clip, marks, nth, min(pad, 10), 800, 430, 1000)
        if mpost: await s.pg.evaluate(mpost)
        await s.pg.set_viewport_size({'width': VW, 'height': VH}); await s.pg.wait_for_timeout(350); await s.pg.evaluate('y=>scrollTo(0,y)', y0)
    async def _fig(s, name, clip, marks, nth, pad, maxh, vw, vh):
        if s.lang == 'en': await s.pg.evaluate('__dtv();__dtu()'); await s.pg.wait_for_timeout(60)
        clip, _, end = clip.partition(' >>> ')   # 'A >>> B' = A부터 B까지
        l = s.pg.locator(clip).nth(nth); top = await s.pg.evaluate("Math.max(0,...[...document.querySelectorAll('header,nav,.topbar,.subnav')].filter(e=>/sticky|fixed/.test(getComputedStyle(e).position)&&e.getBoundingClientRect().top<=1).map(e=>e.getBoundingClientRect().bottom).filter(b=>b<200))")
        await l.evaluate("(e,p)=>{const t=e.getBoundingClientRect().top;if(!e.closest('#mtRoll,#wkPrn,dialog'))scrollTo(0,Math.max(0,scrollY+t-p))}", max(top, 100) + pad); await s.pg.wait_for_timeout(120); b = await l.bounding_box(); X = []
        if b['y'] + min(b['height'], 420) > vh: await l.evaluate("e=>e.scrollIntoView({block:'center'})"); await s.pg.wait_for_timeout(150); b = await l.bounding_box()   # 안쪽에서 따로 움직이는 칸
        await l.evaluate("(e,[t,p])=>{const o=e.closest('#dash,#entry,#pNet');if(!o||e===o)return;e.scrollTop=0;let a=e.parentElement;while(a&&!(/auto|scroll/.test(getComputedStyle(a).overflowY)&&a.scrollHeight>a.clientHeight+4))a=a.parentElement;if(!a||!o.contains(a))return;a.scrollTop+=e.getBoundingClientRect().top-Math.max(t,a.getBoundingClientRect().top)-p}", [top, pad]); await s.pg.wait_for_timeout(120); b = await l.bounding_box()   # 창 안에서 움직이는 화면(영업 대시보드 · 예약 입력)
        if b['y'] < max(top, 100) - 2 and vw > 700: await s.pg.evaluate('scrollTo(0,0)'); await s.pg.wait_for_timeout(150); b = await l.bounding_box()   # 따라 움직이는 옆 칸
        if end: q = await s.pg.locator(end).first.bounding_box(); x0 = min(b['x'], q['x']); b = {'x': x0, 'y': b['y'], 'width': max(b['x'] + b['width'], q['x'] + q['width']) - x0, 'height': q['y'] + q['height'] - b['y']}
        for i, m in enumerate(marks):
            sel, n = (m, 0) if isinstance(m, str) else m; q = l.locator(sel).filter(visible=True)   # 그림 안에서 먼저 찾음
            if await q.count() <= n: q = s.pg.locator(sel).filter(visible=True)
            q = (q if await q.count() > n else s.pg.locator(sel)).nth(n)
            bb = await q.evaluate("e=>{const R=[...e.children].filter(c=>c.offsetParent).map(c=>c.getBoundingClientRect()),b=e.getBoundingClientRect(),g=/wkchips|mtsgm/.test(e.className)&&R.length;const x=b.left,y=b.top,r=g?Math.max(...R.map(c=>c.right)):b.right,o=b.bottom;return [x,y,r-x,o-y]}")
            if bb[2] > 0 and bb[3] > 0: X.append([i + 1, *bb])
        await s.pg.evaluate("""([X,cx,cy])=>{const w=document.createElement('div');w.id='__mk';w.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:none';w.innerHTML=X.map(([n,x,y,a,b])=>`<div style="position:absolute;left:${x-4}px;top:${y-4}px;width:${a+8}px;height:${b+8}px;border:2px solid #e8590c;border-radius:9px"></div><div style="position:absolute;left:${Math.max(cx+3,x-19)}px;top:${Math.max(cy+2,y-10)}px;width:23px;height:23px;border-radius:50%;background:#e8590c;color:#fff;font:700 13px/23px 'IBM Plex Sans KR',sans-serif;text-align:center;box-shadow:0 0 0 2px #fff">${n}</div>`).join('');document.body.appendChild(w);w.popover='manual';w.style.cssText+=';display:block!important;visibility:visible!important;width:auto;height:auto;border:0;padding:0;margin:0;background:none;overflow:visible';w.showPopover()}""", [X, max(0, b["x"] - pad), max(0, b["y"] - pad)])
        x, y = max(0, b['x'] - pad), max(0, b['y'] - pad); w, h = min(vw - x, b['width'] + 2 * pad), min(vh - y, b['height'] + 2 * pad, maxh)
        await s.shot(path=f'{s.dir}/fig/{name}.png', clip={'x': x, 'y': y, 'width': w, 'height': h}); await s.pg.evaluate("document.getElementById('__mk').remove()"); s.figs[name] = [round(w), round(h)]
    async def tall(s, h, *a, **k):
        """긴 화면은 창 높이를 잠시 키워 그림을 찍음"""
        global VH
        v = VH; VH = h; await s.pg.set_viewport_size({'width': VW, 'height': h}); await s.pg.wait_for_timeout(600)
        try: await s.fig(*a, **k)
        finally: VH = v; await s.pg.set_viewport_size({'width': VW, 'height': v}); await s.pg.wait_for_timeout(500)
    async def sign(s, sel='#sgpPad'):
        """서명판에 획을 그으며 찍음"""
        await s.pg.wait_for_selector(sel); await s.still(); b = await s.pg.locator(sel).bounding_box(); import math
        P = [(b['x'] + b['width'] * (.22 + .5 * t), b['y'] + b['height'] * (.52 + .2 * math.sin(t * 17) * (1 - .45 * t))) for t in [i / 44 for i in range(45)]]
        await s.pg.mouse.move(*P[0]); await s.pg.mouse.down()
        for i, q in enumerate(P):
            await s.pg.mouse.move(*q)
            if i % 4 == 3: s._ev(k='jump', x=q[0], y=q[1]); await s.still('type')
        await s.pg.mouse.up(); await s.still('type')
    async def close(s):
        json.dump({'id': s.gid, 'lang': s.lang, 'vw': VW, 'vh': VH, 'dsf': DSF, 'scenes': s.sc, 'figs': s.figs}, open(s.dir + '/scenes.json', 'w'), ensure_ascii=False); json.dump(s.left, open(s.dir + '/left.json', 'w'), ensure_ascii=False, indent=0); json.dump(sorted(s.seen), open(s.dir + '/seen.json', 'w'), ensure_ascii=False, indent=0)
        await s.b.close(); await s.pw.stop(); assert not s.err, s.err[:3]
