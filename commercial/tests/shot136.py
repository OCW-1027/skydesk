# 3.44.19: GPT 57차 조치 — S57-01 비교에 진 사본 · 키 기다림 대기본의 암호문으로 지운 금액이 되살아나지 않음
#          S57-02 이름 없는 보기 자동 이름이 사용자 이름을 차지하지 않음 · S57-03 여러 칸을 변경한 편의 「변경 이력」
import asyncio,json,os,re,tempfile
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8801
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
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
        async def newctx():
            c=await b.new_context(viewport={'width':1440,'height':900});await c.add_init_script('window.__SD_NOLOGIN__=true');await c.route(re.compile(r'https://.*'),lambda r:r.abort());return c
        sn='2026-12-12';rk='ICN-KIX';ym='2026-12';tk=rk+'|'+ym
        # ── S57-01 ① 같은 입력 시각 · 다른 편집: 한 창은 금액 입력, 다른 창은 금액 지움(지운 쪽 편집 번호가 이김) — 두 저장 순서
        for order in ('입력먼저','지움먼저'):
            k=f"TZ57{'01' if order=='입력먼저' else '02'}|2026-12-25|ICN"
            ctx=await newctx()
            A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
            await A.evaluate("""async([k,sn,rk,ym])=>{await rvSetup('pw-57');await __tw.Store.set('rvk',null);setBooked({id:k},{b:20,fr:100000},sn);setTgt(rk,ym,{rev:100000,lf:70});await rvPass();await __tw.saveNow();return 1;}""",[k,sn,rk,ym])
            raw=await A.evaluate("Array.from(RVRAW)")
            B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
            await B.evaluate("async(raw)=>{await rvUse(new Uint8Array(raw));await rvPass();return 1;}",raw)
            T=await A.evaluate("Date.now()+5000")
            ED="""([k,sn,rk,ym,T,e,del])=>{const o=Date.now;Date.now=()=>T;try{if(del){setBooked({id:k},{fr:null,b:26},sn);setTgt(rk,ym,{rev:null,lf:76});}else{setBooked({id:k},{fr:200000},sn);setTgt(rk,ym,{rev:200000});}}finally{Date.now=o;}
                DB.sales[k][sn].u=T;DB.sales[k][sn].e=e;DB.tgt[rk+'|'+ym].u=T;DB.tgt[rk+'|'+ym].e=e;__tw.f().dirty();return 1;}"""
            await A.evaluate(ED,[k,sn,rk,ym,T,'e-aaa',False]);await B.evaluate(ED,[k,sn,rk,ym,T,'e-zzz',True])
            await A.evaluate("async()=>{await rvPass();return 1;}");await B.evaluate("async()=>{await rvPass();return 1;}")
            if order=='입력먼저':await A.evaluate(SAVE);await B.evaluate(SAVE)
            else:await B.evaluate(SAVE);await A.evaluate(SAVE)
            await A.wait_for_timeout(3000)
            A3=await ctx.new_page();await A3.goto(URL,wait_until='domcontentloaded');await ready(A3)
            v=await A3.evaluate("""async([raw,k,sn,tk])=>{await rvUse(new Uint8Array(raw));await rvPass();const r=DB.sales[k][sn],t=DB.tgt[tk];return {fr:r.fr==null?null:r.fr,b:r.b,e:r.e,trev:t.rev==null?null:t.rev,lf:t.lf,te:t.e};}""",[raw,k,sn,tk])
            ck(v['fr'] is None and v['b']==26 and v['trev'] is None and v['lf']==76 and v['e']=='e-zzz','S57-01 ('+order+') 같은 시각 다른 편집 — 지운 쪽이 이기면 금액은 빈 값 그대로(되살아나지 않음)',v)
            await ctx.close()
        # ── S57-01 ② 같은 편집의 대기본(지움 표시)을 최종본 뒤에 다시 받음
        ctx=await newctx()
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('A2:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        await A.evaluate("""async([rk,ym])=>{await rvSetup('pw-57b');await __tw.Store.set('rvk',null);setTgt(rk,ym,{rev:100000,lf:70});await rvPass();await __tw.saveNow();return 1;}""",[rk,ym])
        B=await ctx.new_page();B.on('pageerror',lambda e:E.append('B2:'+str(e)));await B.goto(URL+'?pop=chart',wait_until='domcontentloaded');await ready(B,True)
        pend=await B.evaluate("""async([rk,ym])=>{setTgt(rk,ym,{rev:null});await rvPass();__tw.f().dirty();const t=JSON.parse(JSON.stringify(rvOutData(DB,false).tgt[rk+'|'+ym]));await __tw.saveNow();return t;}""",[rk,ym])
        await A.wait_for_timeout(3500)
        a1=await A.evaluate("""async(tk)=>{await rvPass();await __tw.saveNow();const t=DB.tgt[tk];return {rev:t.rev==null?null:t.rev,x:!!t.x,xp:t.xp||null};}""",tk)
        a2=await A.evaluate("""async([tk,pend])=>{mergeShare({tgt:{[tk]:pend}});await rvPass();const t=DB.tgt[tk];return {rev:t.rev==null?null:t.rev,x:!!t.x};}""",[tk,pend])
        ck(pend.get('xp')==['rev'] and a1['rev'] is None and a2['rev'] is None,'S57-01 키 없이 지운 목표 매출 → 최종본(빈 값) 뒤 같은 편집 대기본을 다시 받아도 빈 값',{'pend_xp':pend.get('xp'),'final':a1,'after':a2})
        await ctx.close()
        # ── S57-02 자동 이름이 사용자 이름을 차지하지 않음(실제 「백업 불러오기」)
        ctx=await newctx()
        A=await ctx.new_page();A.on('pageerror',lambda e:E.append('vA:'+str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        js=await A.evaluate("JSON.stringify(Object.assign({},DB,{sales:{},views:[{days:3},{name:'이름 없는 보기 (1)',days:19},{name:'감사 보기',days:1},{name:'감사 보기',days:2},{name:'감사 보기 (3)',days:5},7]}))")
        fp=os.path.join(tempfile.mkdtemp(),'backup.json');open(fp,'w').write(js)
        await A.evaluate("go('cfg')");await A.set_input_files('#imFile',fp);await A.evaluate("document.getElementById('imBtn').click()");await A.wait_for_timeout(1500)
        vs=await A.evaluate("DB.views.map(v=>[v.name,v.days])")
        d={n:dd for n,dd in vs};names=[n for n,_ in vs]
        ck(d.get('이름 없는 보기 (1)')==19 and d.get('감사 보기')==1 and d.get('감사 보기 (3)')==5 and len(set(names))==len(names)==5 and sorted(x for _,x in vs)==[1,2,3,5,19],'S57-02 사용자가 붙인 이름은 그대로(19일 · 감사 보기 · 감사 보기 (3)), 자동 이름은 겹치지 않음',vs)
        await A.evaluate("go('chart')");await A.wait_for_timeout(300)
        sel=await A.evaluate("()=>{const s=document.getElementById('viewSel');s.value='이름 없는 보기 (1)';s.dispatchEvent(new Event('change'));return (DB.views.find(v=>v.name===s.value)||{}).days;}")
        ck(sel==19,'S57-02 「이름 없는 보기 (1)」을 선택하면 19일 보기',sel)
        await ctx.close()
        # ── S57-03 예약 · 운임을 변경한 편의 「변경 이력」
        ctx=await newctx()
        A=await ctx.new_page();errs=[];A.on('pageerror',lambda e:errs.append(str(e)));await A.goto(URL,wait_until='domcontentloaded');await ready(A)
        lid=await A.evaluate("(document.querySelector('[data-kind=\"leg\"]')||{dataset:{}}).dataset.id||null")
        ck(bool(lid),'S57-03 준비: 바차트에 편이 있음',lid)
        await A.evaluate("""(id)=>{const sn=Object.keys(DB.sales[id]||{}).sort().pop()||'2026-12-01';setBooked({id},{b:30,fr:150000},sn);setBooked({id},{b:35,fr:160000},sn);__tw.setSel({kind:'leg',id});}""",lid)
        await A.evaluate("document.querySelector('#detail [data-act=\"hist\"]').click()");await A.wait_for_timeout(500)
        h=await A.evaluate("({open:!document.getElementById('histDlg').hidden,rows:document.querySelectorAll('#histBox table tr').length,txt:(document.getElementById('histBox').textContent||'').slice(0,200)})")
        ck(h['open'] and h['rows']>=3 and not errs,'S57-03 「변경 이력」 창에 표와 항목이 나옴(오류 없음)',{'h':h,'err':errs[:2]})
        await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot136: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
