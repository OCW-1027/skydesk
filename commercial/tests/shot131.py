# 3.44.14: GPT 52차 조치 — S52-01 새 번호 겹침 · S52-02 세 번째 창이 다시 저장 직전에 저장 · S52-03 대체 저장 분리 창 보기 전용
#          S52-04 매출 잠금 열쇠 바뀜 · S52-05 저장 뒤 늦게 온 읽기
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8796
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
IDBDB="""async()=>await new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null);};q.onerror=()=>r(null);})"""
MEMOS="async()=>{const d=await ("+IDBDB+")();return Object.keys((d&&d.memo)||{}).filter(k=>/^ZQ/.test(k)).sort();}"
SAVE="async()=>{await __tw.saveNow();return (document.getElementById('saveState')||{}).textContent||''}"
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
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A);await A.evaluate(SAVE)
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=sched',wait_until='domcontentloaded');await ready(B,True)
        C=await ctx.new_page();C.on('pageerror',lambda e:E.append('C:'+str(e)));await C.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(C,True)
        await A.wait_for_timeout(2500)
        # ── S52-01 ① 번호를 주면 다른 창에 알림 → 다음 창은 그 다음 번호
        ia=await A.evaluate("seqNext()");ib=await B.evaluate("seqNext()");ic=await C.evaluate("seqNext()")
        ck(ia<ib<ic,'S52-01 세 창이 차례로 새 번호를 받으면 서로 다름(다른 창이 쓴 번호 다음부터)',[ia,ib,ic])
        # ── S52-01 ② 거의 같은 순간에 같은 번호로 서로 다른 새 편을 만든 경우 → 합칠 때 둘 다 남고 한쪽에 새 번호
        await A.evaluate(SAVE);await A.wait_for_timeout(2500)
        nid=await A.evaluate("'P'+(Math.max(DB.seq,SEQSEEN)+1)")   # 두 창이 같은 순간에 같은 다음 번호를 받은 상황
        mk="(fn)=>{const p=Object.assign({},DB.pats[0],{id:'%s',fn});DB.pats.push(p);return DB.pats.length;}"%nid
        await A.evaluate(mk,'TZ5211');await B.evaluate(mk,'TZ5222')
        await A.evaluate(SAVE);await B.evaluate(SAVE);await A.wait_for_timeout(2500)
        d=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return d.pats.filter(p=>/^TZ52/.test(p.fn)).map(p=>[p.id,p.fn]);}")
        ids=[x[0] for x in d];fns=sorted(x[1] for x in d)
        ck(fns==['TZ5211','TZ5222'] and len(set(ids))==2 and nid in ids,'S52-01 같은 번호로 만든 두 새 편이 모두 저장 · 한쪽은 새 번호',d)
        ma=await A.evaluate("DB.pats.filter(p=>/^TZ52/.test(p.fn)).map(p=>p.id).sort()")
        ck(sorted(ids)==ma,'S52-01 원래 창 화면 자료도 두 편(같은 번호)',ma)
        sq=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return [d.seq,DB.seq];}")
        ck(sq[0]>=int(max(ids,key=lambda x:int(x[1:]))[1:]),'S52-01 저장된 seq가 준 번호 이상',sq)
        # ── S52-02 세 번째 창(C)이 B의 다시 저장 직전에 저장
        await A.wait_for_timeout(1500)
        await B.evaluate("""(()=>{const S=__tw.Store,o=S.setMany.bind(S);let n=0;window.__hit=0;S.setMany=async(...a)=>{n++;if(n===2){window.__hit=1;await new Promise(r=>window.__goB=r);}return o(...a);};})()""")
        await A.evaluate("DB.memo['ZQA']={t:'A',u:Date.now()}");await B.evaluate("DB.memo['ZQB']={t:'B',u:Date.now()}");await C.evaluate("DB.memo['ZQC']={t:'C',u:Date.now()}")
        await A.evaluate(SAVE)
        await B.evaluate("()=>{window.__bdone=0;__tw.saveNow().then(()=>{window.__bdone=1;});}")
        await B.wait_for_function("window.__hit===1",timeout=20000)
        await C.evaluate(SAVE)
        await B.evaluate("window.__goB()");await B.wait_for_function("window.__bdone===1",timeout=30000)
        await A.wait_for_timeout(500)
        mm=await A.evaluate(MEMOS);st=await B.evaluate("document.getElementById('toastBox')?document.getElementById('toastBox').textContent:''")
        ck(mm==['ZQA','ZQB','ZQC'],'S52-02 세 창 메모 모두 저장(B는 다시 읽어 합친 뒤 또 저장)',{'stored':mm,'toast':st[-60:]})
        ck('새로 고쳐' not in st,'S52-02 B에 「새로 고쳐 주세요」 없음',st[-60:])
        # 동시 세 창 저장
        await A.wait_for_timeout(2000)
        await A.evaluate("DB.memo['ZQA2']={t:'A2',u:Date.now()}");await B.evaluate("DB.memo['ZQB2']={t:'B2',u:Date.now()}");await C.evaluate("DB.memo['ZQC2']={t:'C2',u:Date.now()}")
        await asyncio.gather(A.evaluate(SAVE),B.evaluate(SAVE),C.evaluate(SAVE));await A.wait_for_timeout(500)
        mm=await A.evaluate(MEMOS)
        ck(all(k in mm for k in ['ZQA2','ZQB2','ZQC2']),'S52-02 세 창 동시 저장 → 세 메모 모두',mm)
        # ── S52-05 저장이 끝난 뒤 늦게 온 읽기는 버림
        await A.wait_for_timeout(2000)
        await C.evaluate("""(()=>{const S=__tw.Store,o=S.snap.bind(S);window.__hold=0;S.snap=async(...a)=>{const r=await o(...a);if(window.__arm){window.__arm=0;window.__hold=1;await new Promise(z=>window.__rel=z);}return r;};window.__arm=1;})()""")
        await A.evaluate("DB.memo['ZQA3']={t:'A3',u:Date.now()};__tw.f().dirty()");await A.evaluate(SAVE)
        await C.wait_for_function("window.__hold===1",timeout=20000)
        g0=await C.evaluate("__tw.TABGEN")
        await C.evaluate("DB.stn.ZQD={n:'D',z:'UTC',kr:0}");await C.evaluate(SAVE)
        g1=await C.evaluate("__tw.TABGEN")
        await C.evaluate("window.__rel()");await C.wait_for_timeout(2500)
        g2=await C.evaluate("__tw.TABGEN");has=await C.evaluate("!!DB.stn.ZQD")
        ck(g1>g0 and g2>=g1 and has,'S52-05 늦게 온 읽기 → C의 세대 · 화면 자료가 되돌아가지 않음',{'g0':g0,'g1':g1,'g2':g2,'ZQD':has})
        await C.wait_for_timeout(2500);ha3=await C.evaluate("!!DB.memo['ZQA3']")
        ck(ha3,'S52-05 버린 읽기 뒤 다시 읽어 A 저장분도 반영',ha3)
        # ── S52-04 매출 잠금 열쇠가 원래 창에서 바뀐 뒤 분리 창에서 매출 저장
        await A.wait_for_timeout(1500)
        r=await A.evaluate("""async()=>{const raw=await rvSetup('pw-one');await __tw.Store.set('rvk',raw);__tw.f().dirty();await __tw.saveNow();return rvOn();}""")
        await B.wait_for_timeout(3000)
        kb=await B.evaluate("!!RVK")
        ck(r and kb,'S52-04 준비: 잠금 켬 → 분리 창도 기억된 열쇠로 엶',{'on':r,'popKey':kb})
        await A.evaluate("""async()=>{await rvPass();rvOff();rvForget();const raw=await rvSetup('pw-two');await __tw.Store.set('rvk',null);rvReset();__tw.f().dirty();await __tw.saveNow();return true;}""")
        await B.wait_for_timeout(3500)
        kb2=await B.evaluate("!!RVK")
        ck(not kb2,'S52-04 원래 창이 새 열쇠로 바꾸면 분리 창은 예전 열쇠를 버림(새 열쇠는 이 기기에 기억 안 함)',kb2)
        key="TZ5299|2026-12-20|ICN"
        await B.evaluate("""(k)=>{const t=Date.now();DB.sales[k]={'2026-12-12':{b:11,fr:54321,u:t,by:DB.ui.me||''}};stouch(k,'2026-12-12',true);__tw.f().dirty();}""",key)
        await B.evaluate(SAVE);await A.wait_for_timeout(3500)
        v=await A.evaluate("""async(k)=>{await rvPass();const r=(DB.sales[k]||{})['2026-12-12']||{};return {b:r.b,fr:r.fr,st:RVS.get(r)||null};}""",key)
        ck(v.get('b')==11 and v.get('fr')==54321 and v.get('st')!='!','S52-04 분리 창 매출 입력이 원래 창 새 열쇠로 읽히고(예전 열쇠 암호문 아님) 값 보존',v)
        await A.evaluate(SAVE);sv=await A.evaluate("""async(k)=>{const d=await ("""+IDBDB+""")();return null;}""",key)
        await ctx.close()
        # ── S52-03 대체 저장: 따로 연 분리 창은 보기 전용
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true;'+NOIDB);await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('lsA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A);await A.evaluate(SAVE)
        P1=await ctx.new_page();await P1.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(P1,True)
        P2=await ctx.new_page();await P2.goto(URL+'?pop=sched',wait_until='domcontentloaded');await ready(P2,True)
        LSM="()=>{const d=JSON.parse(localStorage.getItem('tw-barchart-db')||'{}');return Object.keys(d.memo||{}).filter(k=>/^ZQ/.test(k)).sort();}"
        await A.evaluate("DB.memo['ZQL0']={t:'a',u:Date.now()}");await P1.evaluate("DB.memo['ZQL1']={t:'1',u:Date.now()};__tw.f().dirty()");await P2.evaluate("DB.memo['ZQL2']={t:'2',u:Date.now()};__tw.f().dirty()")
        await asyncio.gather(A.evaluate(SAVE),P1.evaluate(SAVE),P2.evaluate(SAVE));await A.wait_for_timeout(1500)
        m=await A.evaluate(LSM);bar=await P1.evaluate("(document.querySelector('.popbar')||{}).textContent||''")
        ck(m==['ZQL0'] and '보기 전용' in bar,'S52-03 대체 저장: 분리 창 둘은 저장하지 않음(원래 창만) · 보기 전용 안내',{'stored':m,'bar':bar[:60]})
        await P1.wait_for_timeout(2500);r1=await P1.evaluate("!!DB.memo['ZQL0']")
        ck(r1,'S52-03 원래 창 저장은 분리 창에 반영',r1)
        await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot131: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
