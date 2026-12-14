# 3.44.15: GPT 53차 조치 — S53-01 새 번호를 받은 블록의 선택 · 상세 · S53-02 사용자가 입력한 기재 등록부호는 새 번호 안 줌
#          S53-03 열쇠 없이 고친 매출 칸 보존(새 값 · 지운 값) · S53-04 대체 저장 보기 전용 창의 입력은 막고 되돌림
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8797
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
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
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A);await A.evaluate(SAVE)
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        await A.wait_for_timeout(2500)
        # ── S53-01 같은 번호(B…)로 두 창이 블록을 만듦 → B 창 블록이 새 번호를 받은 뒤 상세의 「1시간 늘리기」는 B 창 블록만
        bid=await A.evaluate("'B'+(Math.max(DB.seq,SEQSEEN)+1)")
        mk="([id,lab])=>{const t=DB.tails[0].id,s=Math.floor(Date.now()/60000)+60*24*20;DB.blocks.push({id,tail:t,s,e:s+480,kind:'MX',label:lab});return id;}"
        await A.evaluate(mk,[bid,'블록A']);await B.evaluate(mk,[bid,'블록B'])
        await B.evaluate("(id)=>__tw.setSel({kind:'blk',id})",bid)
        await A.evaluate(SAVE);await B.evaluate(SAVE);await B.wait_for_timeout(800)
        d=await B.evaluate("async()=>{const d=await ("+IDBDB+")();return d.blocks.filter(b=>/^블록[AB]$/.test(b.label)).map(b=>[b.id,b.label,b.e-b.s]);}")
        nb=[x for x in d if x[1]=='블록B'];na=[x for x in d if x[1]=='블록A']
        ck(len(d)==2 and na and na[0][0]==bid and nb and nb[0][0]!=bid,'S53-01 준비: 저장본에 A 블록(원래 번호) · B 블록(새 번호)',d)
        det=await B.evaluate("(document.getElementById('detail')||{}).textContent||''")
        btn=await B.evaluate("!!document.querySelector('#detail [data-act=\"b60\"]')")
        ck(btn,'S53-01 B 창 상세에 블록 단추가 남아 있음(선택이 새 번호로 옮겨짐)',det[:80])
        await B.evaluate("document.querySelector('#detail [data-act=\"b60\"]').click()");await B.evaluate(SAVE);await A.wait_for_timeout(800)
        d=await B.evaluate("async()=>{const d=await ("+IDBDB+")();return d.blocks.filter(b=>/^블록[AB]$/.test(b.label)).map(b=>[b.id,b.label,b.e-b.s]);}")
        la={x[1]:x[2] for x in d}
        ck(la.get('블록A')==480 and la.get('블록B')==540,'S53-01 「1시간 늘리기」 → B 창 블록만 9시간 · A 창 블록은 8시간 그대로',d)
        # ── S53-02 두 창이 같은 기재 등록부호(HL9952)를 좌석만 다르게 추가 → 입력하지 않은 부호가 생기지 않음
        await A.wait_for_timeout(2000)
        n0=await A.evaluate("DB.tails.length")
        add="(seats)=>{const t=Object.assign({},DB.tails[0],{id:'HL9952',seats,user:1});delete t.known;DB.tails.push(t);return DB.tails.length;}"
        await A.evaluate(add,180);await B.evaluate(add,189)
        await A.evaluate(SAVE);await B.evaluate(SAVE);await A.wait_for_timeout(2500)
        t=await A.evaluate("async()=>{const d=await ("+IDBDB+")();return {n:d.tails.length,hl:d.tails.filter(t=>t.id==='HL9952').map(t=>t.seats),odd:d.tails.filter(t=>/^HL\\d{3}$/.test(t.id)).map(t=>t.id)};}")
        ck(t['n']==n0+1 and len(t['hl'])==1 and not t['odd'],'S53-02 같은 등록부호 → 기재 한 대(충돌은 칸 단위) · 입력하지 않은 부호 없음',t)
        tb=await B.evaluate("(document.getElementById('toastBox')||{}).textContent||''")
        ck('같은 칸' in tb,'S53-02 같은 칸 충돌 알림',tb[-60:])
        await ctx.close()
        # ── S53-03 열쇠 없는 분리 창에서 기존 암호문이 있는 매출을 고침 → 새 값 · 지운 값이 원래 창에서 유지
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('rvA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        key="TZ5301|2026-12-21|ICN";key2="TZ5302|2026-12-21|ICN";sn='2026-12-12'
        await A.evaluate("""async([k,k2,sn])=>{await rvSetup('pw-x');await __tw.Store.set('rvk',null);setBooked({id:k},{b:20,fr:2345600},sn);setBooked({id:k2},{b:30,fr:1111100},sn);await rvPass();await __tw.saveNow();return 1;}""",[key,key2,sn])
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('rvB:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        kb=await B.evaluate("[!!RVK,rvOn(),(DB.sales[arguments[0]]||{})]".replace('arguments[0]',json.dumps(key)))
        ck((not kb[0]) and kb[1],'S53-03 준비: 분리 창은 열쇠 없음 · 잠금 켜짐',kb[:2])
        await B.evaluate("""([k,k2,sn])=>{setBooked({id:k},{b:25,fr:3456700},sn);setBooked({id:k2},{fr:null},sn);__tw.f().dirty();}""",[key,key2,sn])
        await B.evaluate(SAVE);await A.wait_for_timeout(3500)
        v=await A.evaluate("""async([k,k2,sn])=>{await rvPass();const r=(DB.sales[k]||{})[sn]||{},r2=(DB.sales[k2]||{})[sn]||{};return {b:r.b,fr:r.fr,xp:r.xp||null,fr2:r2.fr==null?null:r2.fr,b2:r2.b};}""",[key,key2,sn])
        ck(v['b']==25 and v['fr']==3456700 and v['xp'] is None,'S53-03 원래 창이 받아 다시 잠근 뒤 새 매출 3,456,700 · 예약 25명',v)
        ck(v['fr2'] is None and v['b2']==30,'S53-03 열쇠 없이 지운 매출 칸은 지운 그대로',v)
        await A.evaluate(SAVE)
        # 원래 창을 새로 열어(같은 열쇠를 메모리에서 넘겨) 저장본에서 다시 풂
        raw=await A.evaluate("Array.from(RVRAW)")
        A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
        v3=await A3.evaluate("""async([raw,k,k2,sn])=>{await rvUse(new Uint8Array(raw));await rvPass();const r=(DB.sales[k]||{})[sn]||{},r2=(DB.sales[k2]||{})[sn]||{};return {fr:r.fr,b:r.b,fr2:r2.fr==null?null:r2.fr};}""",[raw,key,key2,sn])
        ck(v3['fr']==3456700 and v3['b']==25 and v3['fr2'] is None,'S53-03 저장본을 새로 열어 풀어도 새 값 · 지운 값 유지',v3)
        await ctx.close()
        # ── S53-04 대체 저장: 보기 전용 분리 창에서 입력 화면은 원래 창으로, 바뀐 자료는 되돌림
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true;'+NOIDB);await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('lsA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A);await A.evaluate(SAVE)
        await A.evaluate("go('sched')");await A.wait_for_timeout(400)
        ck(await A.evaluate("document.getElementById('popBtn').disabled"),'S53-04 대체 저장 원래 창: 스케줄 화면은 「새 창」 단추 꺼짐')
        await A.evaluate("go('chart')")
        P=await ctx.new_page();P.on('pageerror',lambda e:E.append('lsP:'+str(e)));await P.goto(URL+'?pop=sched',wait_until='domcontentloaded');await ready(P,True)
        ps=await P.evaluate("({sched:!document.getElementById('pSched').hidden,bar:(document.querySelector('.popbar')||{}).textContent||''})")
        ck((not ps['sched']) and '보기 전용' in ps['bar'],'S53-04 ?pop=sched(보기 전용 창) → 스케줄 입력 화면을 열지 않음',ps)
        await P.evaluate("go('sched')");await P.wait_for_timeout(1800)
        q=await P.evaluate("({sched:!document.getElementById('pSched').hidden,t:(document.getElementById('toastBox')||{}).textContent||''})")
        ck((not q['sched']) and '원래 창' in q['t'],'S53-04 보기 전용 창에서 스케줄로 가면 원래 창에서 열기',q)
        n0=await P.evaluate("DB.pats.length")
        await P.evaluate("DB.pats.push(Object.assign({},DB.pats[0],{id:'P99999',fn:'TZ5304'}));__tw.f().dirty();")
        await P.wait_for_timeout(600)
        r=await P.evaluate("({n:DB.pats.length,has:DB.pats.some(p=>p.fn==='TZ5304'),t:(document.getElementById('toastBox')||{}).textContent||''})")
        ls=await A.evaluate("JSON.parse(localStorage.getItem('tw-barchart-db')).pats.some(p=>p.fn==='TZ5304')")
        ck(r['n']==n0 and not r['has'] and '보기 전용' in r['t'] and not ls,'S53-04 보기 전용 창에서 바뀐 자료는 되돌리고 안내 · 저장본에도 없음',{'r':r,'stored':ls})
        await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot132: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
