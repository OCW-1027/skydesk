# 3.44.20: GPT 58차 조치 — S58-01 팀 공유에서 받은 같은 편집 사본으로 빠진 암호문만 채운 것도 「받은 변경」으로 세어 저장
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8802
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
async def main():
    import http.server,threading,functools
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    H=functools.partial(Q,directory=os.path.abspath(os.path.join(HERE,'..','dist')))
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html'
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        async def ready(pg):
            await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB",timeout=90000);await pg.wait_for_timeout(2000)
        async def newctx():
            c=await b.new_context(viewport={'width':1440,'height':900});await c.add_init_script('window.__SD_NOLOGIN__=true');await c.route(re.compile(r'https://.*'),lambda r:r.abort());return c
        k="TZ5801|2026-12-26|ICN";sn='2026-12-12';tk='ICN-FUK|2026-12';cid='ZC58'
        # 보내는 쪽(열쇠 있음): 세 기록을 잠가 공유 사본을 만듦
        cs=await newctx();S=await cs.new_page();S.on('pageerror',lambda e:E.append('S:'+str(e)));await S.goto(URL,wait_until='domcontentloaded');await ready(S)
        pack=await S.evaluate("""async([k,sn,tk,cid])=>{await rvSetup('pw-58');DB.ui.me='보낸이';setBooked({id:k},{b:21,fr:111000},sn);const [rk,ym]=[tk.split('|')[0],tk.split('|')[1]];setTgt(rk,ym,{rev:222000,lf:71});
            chxSave({id:cid,fr:'ICN',to:'FUK',camt:333000,seats:26});await rvPass();const o=rvOutData(DB,true);
            return {raw:Array.from(RVRAW),rv:JSON.parse(JSON.stringify(DB.adm.rv)),s:JSON.parse(JSON.stringify(o.sales[k][sn])),t:JSON.parse(JSON.stringify(o.tgt[tk])),c:JSON.parse(JSON.stringify(o.chx[cid]))};}""",[k,sn,tk,cid])
        ck(pack['s'].get('x') and pack['t'].get('x') and pack['c'].get('x') and 'fr' not in pack['s'],'준비: 공유 사본 세 기록에 암호문 · 평문 없음')
        await cs.close()
        # 받는 쪽(같은 잠금 설정, 열쇠 없음): 같은 편집인데 암호문이 빠진 기록을 먼저 저장해 둠
        cr=await newctx();R=await cr.new_page();R.on('pageerror',lambda e:E.append('R:'+str(e)));await R.goto(URL,wait_until='domcontentloaded');await ready(R)
        g0=await R.evaluate("""async([k,sn,tk,cid,P])=>{DB.adm.rv=P.rv;const strip=o=>{const c=Object.assign({},o);delete c.x;return c;};(DB.sales[k]=DB.sales[k]||{})[sn]=strip(P.s);stouch(k,sn,false);DB.tgt[tk]=strip(P.t);DB.chx[cid]=strip(P.c);await __tw.saveNow();return __tw.TABGEN;}""",[k,sn,tk,cid,pack])
        # 다른 편집 · 지움 표시 사본은 채우지 않음(0건)
        n0=await R.evaluate("""([k,sn,tk,cid,P])=>{const alt=o=>Object.assign({},o,{e:''});const xp=o=>Object.assign({},o,{xp:['fr','rev','camt']});return mergeShare({sales:{[k]:{[sn]:alt(P.s)}},tgt:{[tk]:xp(P.t)},chx:{[cid]:alt(P.c)}});}""",[k,sn,tk,cid,pack])
        ck(n0==0,'S58-01 비교에 지는 다른 편집 · 지움 표시가 있는 사본은 채우지 않음(받은 변경 0건)',n0)
        # 같은 편집 사본 → 채움 3건 → 받은 변경으로 세어 저장(팀 공유 동기화와 같은 순서: n이 있으면 저장)
        n=await R.evaluate("""async([k,sn,tk,cid,P])=>{const n=mergeShare({sales:{[k]:{[sn]:P.s}},tgt:{[tk]:P.t},chx:{[cid]:P.c}});if(n)await __tw.saveNow();return n;}""",[k,sn,tk,cid,pack])
        g1=await R.evaluate("__tw.TABGEN")
        ck(n==3 and g1>g0,'S58-01 같은 편집 사본으로 암호문만 채운 세 기록 → 받은 변경 3건 · 저장 세대 올라감',{'n':n,'gen':[g0,g1]})
        R2=await cr.new_page();await R2.goto(URL,wait_until='domcontentloaded');await ready(R2)
        v=await R2.evaluate("""async([k,sn,tk,cid,raw])=>{await rvUse(new Uint8Array(raw));await rvPass();return {fr:(DB.sales[k][sn]||{}).fr,rev:(DB.tgt[tk]||{}).rev,camt:(DB.chx[cid]||{}).camt};}""",[k,sn,tk,cid,pack['raw']])
        ck(v['fr']==111000 and v['rev']==222000 and v['camt']==333000,'S58-01 새로 열어 열쇠를 넣으면 111,000 · 222,000 · 333,000',v)
        await cr.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot137: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
