# 3.44.13: 화면 분리 2단계 — 분리 창도 입력 · 저장, 창 사이 3방향 합치기(syncMerge)
# IndexedDB 경로(STALE → tabResync)와 localStorage 대체 경로(잠금 안 합치기) 모두
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
PORT=8794
BAD=[];OK=[]
def ck(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]));(OK if c else BAD).append(m)
NOIDB="""(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(n,...a){if(n==='tw-barchart')throw new Error('시험: IndexedDB 막음');return o.call(this,n,...a);};})()"""
# 저장된 db(IndexedDB 또는 localStorage)를 읽어 요약
STORED="""async()=>{let d=null;if(__tw.storeMode&&__tw.storeMode()==='ls'||!window.indexedDB){d=JSON.parse(localStorage.getItem('tw-barchart-db')||'null');}
  else d=await new Promise(r=>{const q=indexedDB.open('tw-barchart',1);q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').get('db');t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null);};q.onerror=()=>r(null);});
  d=d||{};const stn=d.stn||{},tails=d.tails||[];return {zza:stn.ZZA||null,zzb:stn.ZZB||null,zzc:stn.ZZC||null,t1:(tails.find(t=>t.id==='ZZ-T1')||null),t2:(tails.find(t=>t.id==='ZZ-T2')||null),
   seat0:(tails[0]||{}).seats,id0:(tails[0]||{}).id,memo:Object.keys(d.memo||{}).filter(k=>/^ZZ/.test(k)).sort(),days:(d.ui||{}).days,ls:!!localStorage.getItem('tw-barchart-db')};}"""
MEM="""()=>({zza:DB.stn.ZZA||null,zzb:DB.stn.ZZB||null,zzc:DB.stn.ZZC||null,t1:!!DB.tails.find(t=>t.id==='ZZ-T1'),t2:!!DB.tails.find(t=>t.id==='ZZ-T2'),seat0:DB.tails[0].seats,memo:Object.keys(DB.memo).filter(k=>/^ZZ/.test(k)).sort(),
  toast:((document.querySelector('#toastBox .nt')||{}).textContent||''),gen:__tw.TABGEN})"""
SAVE="async()=>{await __tw.f().saveNow();return (document.getElementById('saveState')||{}).textContent||''}"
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
        for mode in ('idb','ls'):
            ctx=await b.new_context(viewport={'width':1440,'height':900})
            await ctx.add_init_script('window.__SD_NOLOGIN__=true;'+(NOIDB if mode=='ls' else ''))
            await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
            pg=await ctx.new_page();pg.on('pageerror',lambda e,m=mode:E.append(m+' main:'+str(e)))
            await pg.goto(URL,wait_until='domcontentloaded');await ready(pg)
            await pg.evaluate("go('chart')");await pg.evaluate(SAVE)
            sm=await pg.evaluate("__tw.storeMode?__tw.storeMode():''")
            ck(sm==mode,f'[{mode}] 저장 방식 확인',sm)
            async with ctx.expect_page() as pi: await pg.click('#popBtn')
            pp=await pi.value;pp.on('pageerror',lambda e,m=mode:E.append(m+' pop:'+str(e)));await ready(pp,True)
            bar=await pp.evaluate("(document.querySelector('.popbar')||{}).textContent||''")
            if mode=='ls':   # 3.44.14(S52-03): 대체 저장에서는 분리 창 보기 전용
                ck('보기 전용' in bar,'[ls] 대체 저장: 새 창은 보기 전용 안내',bar)
                await pp.evaluate("DB.memo['ZZP1']={t:'새 창',u:Date.now()};__tw.f().dirty()");await pp.evaluate(SAVE)
                await pg.evaluate("DB.memo['ZZM1']={t:'원래 창',u:Date.now()};__tw.f().dirty()");await pg.evaluate(SAVE);await pp.wait_for_timeout(2500)
                s=await pg.evaluate(STORED);m=await pp.evaluate(MEM)
                ck('ZZP1' not in s['memo'] and 'ZZM1' in s['memo'] and 'ZZM1' in m['memo'],'[ls] 새 창 입력은 저장 안 됨 · 원래 창 저장은 새 창에 반영',{'s':s['memo'],'pop':m['memo']})
                await ctx.close();continue
            ck('저장' in bar and '보기 전용' not in bar,f'[{mode}] 새 창 줄: 입력 · 저장 안내(보기 전용 문구 없음)',bar)
            # 1) 새 창에서 수정한 내용이 저장되고 원래 창에 반영
            await pp.evaluate("DB.memo['ZZP1']={t:'새 창 메모',u:Date.now()};__tw.f().dirty()")
            await pp.wait_for_timeout(3500)
            s=await pg.evaluate(STORED);m=await pg.evaluate(MEM)
            ck('ZZP1' in s['memo'] and 'ZZP1' in m['memo'],f'[{mode}] 새 창 입력 → 저장 · 원래 창에 1 ~ 2초 안에 반영',{'s':s['memo'],'m':m['memo']})
            # 2) 거의 동시에: 원래 창은 공항 ZZA 추가 + 기재 0번 좌석 변경, 새 창은 공항 ZZB · 기재 ZZ-T1 추가 — 원래 창 저장 직후(새 창이 아직 다시 읽기 전) 새 창 저장
            seat=await pg.evaluate("(()=>{DB.stn.ZZA={n:'원래 창',z:'Asia/Seoul',kr:0};DB.tails[0].seats=(DB.tails[0].seats||0)+7;return DB.tails[0].seats;})()")
            await pp.evaluate("(()=>{DB.stn.ZZB={n:'새 창',z:'Asia/Tokyo',kr:0};DB.tails.push(Object.assign({},DB.tails[DB.tails.length-1],{id:'ZZ-T1'}));})()")
            await pg.evaluate(SAVE);st2=await pp.evaluate(SAVE)
            await pg.wait_for_timeout(2500)
            s=await pg.evaluate(STORED);mm=await pg.evaluate(MEM);mp=await pp.evaluate(MEM)
            ck(s['zza'] and s['zzb'] and s['t1'] and s['seat0']==seat,f'[{mode}] 서로 다른 자료(공항 · 기재 추가 · 좌석 변경)를 두 창이 동시에 저장 → 저장본에 모두 남음',s)
            ck(mm['zzb'] and mm['t1'] and mp['zza'] and mp['seat0']==seat,f'[{mode}] 두 창 화면 자료에도 서로의 변경이 들어옴',{'main':mm,'pop':mp})
            ck('다른 창' in mp['toast'] or '자동 저장' in st2,f'[{mode}] 새 창: 다른 창 자료를 합쳐 저장(안내)',{'toast':mp['toast'],'st':st2})
            # 3) 같은 공항 기록 안 서로 다른 칸: 원래 창은 ZZA.n, 새 창은 ZZA.kr → 둘 다
            await pp.wait_for_timeout(1600)
            await pg.evaluate("DB.stn.ZZA.n='원래 창 이름 변경'");await pp.evaluate("DB.stn.ZZA.kr=1")
            await pg.evaluate(SAVE);await pp.evaluate(SAVE);await pg.wait_for_timeout(2500)
            s=await pg.evaluate(STORED)
            ck(s['zza'] and s['zza'].get('n')=='원래 창 이름 변경' and s['zza'].get('kr')==1,f'[{mode}] 같은 기록 안의 다른 칸은 한 칸씩 합침',s['zza'])
            # 4) 같은 칸을 두 창이 수정 → 나중에 저장한 창 것 + 안내
            await pp.wait_for_timeout(1600)
            await pg.evaluate("DB.stn.ZZB.n='원래 창 값'");await pp.evaluate("DB.stn.ZZB.n='새 창 값'")
            await pg.evaluate(SAVE);await pp.evaluate(SAVE);await pg.wait_for_timeout(2500)
            s=await pg.evaluate(STORED);mp=await pp.evaluate(MEM);mm=await pg.evaluate(MEM)
            ck(s['zzb'] and s['zzb'].get('n')=='새 창 값' and mm['zzb'] and mm['zzb'].get('n')=='새 창 값',f'[{mode}] 같은 칸: 나중에 저장한 창 값 · 원래 창도 그 값으로',{'s':s['zzb'],'main':mm['zzb']})
            ck('같은 칸' in mp['toast'],f'[{mode}] 같은 칸을 두 창이 수정하면 알림',mp['toast'])
            # 5) 지우기도 합쳐짐: 원래 창은 ZZ-T1 삭제, 새 창은 ZZC 추가
            await pp.wait_for_timeout(1600)
            await pg.evaluate("DB.tails=DB.tails.filter(t=>t.id!=='ZZ-T1')");await pp.evaluate("DB.stn.ZZC={n:'C',z:'UTC',kr:0}")
            await pg.evaluate(SAVE);await pp.evaluate(SAVE);await pg.wait_for_timeout(2500)
            s=await pg.evaluate(STORED)
            ck((not s['t1']) and s['zzc'],f'[{mode}] 한 창의 삭제와 다른 창의 추가가 함께 남음',s)
            # 6) 새 창의 화면 설정(ui)은 저장본 화면 설정을 덮지 않음
            d0=await pg.evaluate("DB.ui.days");await pp.evaluate("DB.ui.days="+str(17)+";DB.memo['ZZP2']={t:'x',u:Date.now()}")
            await pp.evaluate(SAVE);s=await pg.evaluate(STORED)
            ck(s['days']==d0 and 'ZZP2' in s['memo'],f'[{mode}] 새 창 저장은 원래 창 화면 설정(기간)을 덮지 않음',{'stored':s['days'],'main':d0})
            await ctx.close()
        # 7) 예약 입력 · 스케줄도 새 창으로 · 설정은 원래 창에서
        ctx=await b.new_context(viewport={'width':1440,'height':900});await ctx.add_init_script('window.__SD_NOLOGIN__=true');await ctx.route(re.compile(r'https://.*'),lambda r:r.abort())
        pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append('ui main:'+str(e)));await pg.goto(URL,wait_until='domcontentloaded');await ready(pg)
        await pg.evaluate("go('entry')");await pg.wait_for_timeout(500)
        ck(not await pg.evaluate("document.getElementById('popBtn').disabled"),'예약 입력 화면에서도 「새 창」 단추 켜짐')
        p3=await ctx.new_page();await p3.goto(URL+'?pop=entry',wait_until='domcontentloaded');await ready(p3,True)
        ck(await p3.evaluate("!document.getElementById('entry').hidden&&document.title.startsWith('예약 입력')"),'?pop=entry: 새 창에 예약 입력이 열림')
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(400)
        ck(await pg.evaluate("document.getElementById('popBtn').disabled"),'설정 화면은 「새 창」 단추 꺼짐')
        p4=await ctx.new_page();await p4.goto(URL+'?pop=sched',wait_until='domcontentloaded');await ready(p4,True)
        ck(await p4.evaluate("location.search==='?pop=sched'&&!!document.querySelector('.popbar')"),'?pop=sched: 스케줄 새 창')
        await ctx.close()
        ck(not E,'페이지 오류 없음 '+str(E[:3]))
        await b.close()
    srv.shutdown()
    print(f'\n== shot130: {len(OK)} ok / {len(BAD)} FAIL',BAD)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
