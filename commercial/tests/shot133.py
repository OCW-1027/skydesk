# 3.44.16: GPT 54차 조치 — S54-01 열쇠 없는 창의 일괄 입력(직접 고친 기록)도 열쇠 기다림 표시
#          S54-02 열쇠를 기다린 기록을 다시 잠그면 저장 시각을 올려 팀 공유 수신자가 최종본을 받음 · S54-03 마이 바차트 보기는 이름 단위로 합침
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8798
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
IDBDB="""async()=>await new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null);};q.onerror=()=>r(null);})"""
SAVE="async()=>{await __tw.saveNow();return 1;}"
async def main():
    import http.server,threading,functools
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a):pass
    H=functools.partial(Q,directory=os.path.abspath(os.path.join(HERE,'..','dist')))
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{PORT}/index.html'
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        async def ready(pg,pop=False):
            await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB"+("&&document.body.classList.contains('popwin')" if pop else ''),timeout=90000);await pg.wait_for_timeout(2000)
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        sn='2026-12-12';k1="TZ5401|2026-12-22|ICN";k2="TZ5402|2026-12-22|ICN"
        await A.evaluate("""async([k1,k2,sn])=>{await rvSetup('pw-54');await __tw.Store.set('rvk',null);setBooked({id:k1},{b:20,fr:1234500},sn);setBooked({id:k2},{b:10,fr:100000,anc:5000},sn);await rvPass();await __tw.saveNow();return 1;}""",[k1,k2,sn])
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        ck(await B.evaluate("!RVK&&rvOn()"),'준비: 분리 창은 열쇠 없음 · 잠금 켜짐')
        # ── S54-01 일괄 입력처럼 기록을 직접 바꿈(setBooked를 거치지 않음)
        await B.evaluate("""([k,sn])=>{const h=DB.sales[k],pv=h[sn];h[sn]=Object.assign({},pv,{b:25,fr:2345600,u:Date.now()});stouch(k,sn,true);__tw.f().dirty();}""",[k1,sn])
        # ── S54-02 준비: 운임 300,000으로 고치고 부가매출 지움(setBooked)
        await B.evaluate("""([k,sn])=>{setBooked({id:k},{fr:300000,anc:null},sn);__tw.f().dirty();}""",[k2,sn])
        await B.evaluate("async()=>{await rvPass();return 1;}")
        pend=await B.evaluate("""([k,sn])=>JSON.parse(JSON.stringify(rvOutData(DB,true).sales[k][sn]))""",[k2,sn])
        await B.evaluate(SAVE);await A.wait_for_timeout(3500)
        v=await A.evaluate("""async([k1,k2,sn])=>{await rvPass();const r=DB.sales[k1][sn],r2=DB.sales[k2][sn];return {b:r.b,fr:r.fr,xp:r.xp||null,fr2:r2.fr,anc2:r2.anc==null?null:r2.anc,u2:r2.u};}""",[k1,k2,sn])
        ck(v['b']==25 and v['fr']==2345600 and v['xp'] is None,'S54-01 직접 고친 기록(일괄 입력 경로)의 새 운임 2,345,600 · 예약 25명이 원래 창에서 유지',v)
        await A.evaluate(SAVE)
        raw=await A.evaluate("Array.from(RVRAW)");rvc=await A.evaluate("JSON.parse(JSON.stringify(DB.adm.rv))")
        A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
        v3=await A3.evaluate("""async([raw,k1,k2,sn])=>{await rvUse(new Uint8Array(raw));await rvPass();const r=DB.sales[k1][sn],r2=DB.sales[k2][sn];return {fr:r.fr,b:r.b,fr2:r2.fr,anc2:r2.anc==null?null:r2.anc};}""",[raw,k1,k2,sn])
        ck(v3['fr']==2345600 and v3['b']==25 and v3['fr2']==300000 and v3['anc2'] is None,'S54-01 저장본을 새로 열어 풀어도 새 운임 · 지운 칸 유지',v3)
        fin=await A.evaluate("""([k,sn])=>JSON.parse(JSON.stringify(rvOutData(DB,true).sales[k][sn]))""",[k2,sn])
        ck('fr' not in pend and pend.get('xp')==['anc'] and 'fr' not in fin and not fin.get('xp') and fin.get('u',0)==pend.get('u',0) and fin.get('xv',0)>0,'S54-02 · 3.44.17: 공유 사본: 대기본은 평문 없음 · 지운 칸 표시만, 최종본은 입력 시각 그대로 · 다시 잠금 순번(xv) 있음',{'pend':{k:pend.get(k) for k in ('u','xp','xv')},'fin':{k:fin.get(k) for k in ('u','xp','xv')}})
        await ctx.close()
        # 수신자(다른 사용자 PC): 대기본 → 최종본 순서로 받음
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        R=await ctx.new_page();R.on('pageerror',lambda e:E.append('R:'+str(e)));await R.goto(URL,wait_until='domcontentloaded');await ready(R)
        rv=await R.evaluate("""async([raw,rvc,k,sn,pend,fin])=>{DB.adm.rv=rvc;await rvUse(new Uint8Array(raw));const old=JSON.parse(JSON.stringify(fin));
            mergeShare({sales:{[k]:{[sn]:pend}}});await rvPass();const a=Object.assign({},DB.sales[k][sn]);
            mergeShare({sales:{[k]:{[sn]:fin}}});await rvPass();const r=DB.sales[k][sn];return {fr1:a.fr==null?null:a.fr,fr:r.fr,anc:r.anc==null?null:r.anc,b:r.b};}""",[raw,rvc,k2,sn,pend,fin])
        ck(rv['fr']==300000 and rv['anc'] is None,'S54-02 수신자가 대기본 뒤 최종본을 받으면 새 운임 300,000 · 부가매출 지움',rv)
        await ctx.close()
        # ── S54-03 마이 바차트 보기: 서로 다른 이름 두 건 · 같은 보기의 서로 다른 칸
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('vA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        await A.evaluate("async()=>{DB.views=(DB.views||[]).filter(v=>!/^ZV/.test(v.name));DB.views.push({name:'ZV-공통',days:7,dim:0});await __tw.saveNow();return 1;}")
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('vB:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        await A.evaluate("()=>{DB.views.push({name:'ZV-A',days:3,dim:0});DB.views.find(v=>v.name==='ZV-공통').days=14;}")
        await B.evaluate("()=>{DB.views.push({name:'ZV-B',days:5,dim:1});DB.views.find(v=>v.name==='ZV-공통').dim=1;}")
        await A.evaluate(SAVE);await B.evaluate(SAVE);await A.wait_for_timeout(2500)
        vw=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return {names:d.views.filter(v=>/^ZV/.test(v.name)).map(v=>v.name).sort(),c:d.views.find(v=>v.name==='ZV-공통')};}")
        ck(vw['names']==['ZV-A','ZV-B','ZV-공통'],'S54-03 두 창에서 저장한 다른 이름의 보기 두 건이 모두 남음',vw['names'])
        ck(vw['c'] and vw['c'].get('days')==14 and vw['c'].get('dim')==1,'S54-03 같은 보기에서 한 창은 기간 14일 · 다른 창은 흐리기 → 둘 다 남음',vw['c'])
        mv=await A.evaluate("DB.views.filter(v=>/^ZV/.test(v.name)).map(v=>v.name).sort()")
        ck(mv==['ZV-A','ZV-B','ZV-공통'],'S54-03 원래 창 화면 자료에도 세 보기',mv)
        await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot133: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
