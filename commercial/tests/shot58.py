import asyncio,re
import os
if os.getenv('SD_EXTERNAL') != '1':
    print('SKIP: 외부 자료 필요 — 건너뜀')
    raise SystemExit(0)
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))   # 시험 파일 위치 기준(어디에 풀어도 실행)
SPW="(()=>{const S=__tw.f().MSUP();return !!S.idx&&!S.busy&&!S.loadingW&&!document.getElementById('spBody').innerText.includes('받는 중');})()"
async def ready(pg):   # 3.30.4: 정해진 초만 기다리지 않고 자료를 다 받을 때까지(느린 환경 · 1년 조회)
    await pg.wait_for_timeout(300);await pg.wait_for_function(SPW,timeout=300000);await pg.wait_for_timeout(700)
async def jclick(pg,q):   # 3.30.8: 화면이 바쁠 때 Playwright 클릭 대기(동작 가능 판정)에 묶이지 않도록 요소를 직접 누름
    await pg.wait_for_selector(q,state='attached',timeout=60000);await pg.evaluate('q=>document.querySelector(q).click()',q)
async def sel(pg,i,v):
    await pg.evaluate(f"(()=>{{const e=document.getElementById('{i}');e.value='{v}';e.dispatchEvent(new Event('change',{{bubbles:true}}));}})()")
async def kp(pg): return (await pg.inner_text('#spBody .kpis')).replace('\n',' | ')[:300]
BAD=[]
# 3.30.7: 화면 캡처는 결과 판정과 따로 기록 — 캡처가 시간 안에 끝나지 않아도(글꼴 대기 등) 시험 판정에는 영향 없음(GPT 9차 시험 메모)
async def shot(pg,path,**kw):
    try:
        await pg.screenshot(path=path,timeout=15000,**kw);print('캡처 완료:',path)
    except Exception as e:
        print('캡처 생략:',path,'—',str(e).split(chr(10))[0][:80])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[]
        pg=await b.new_page(viewport={'width':1440,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true')
        # 3.30.8: 외부 글꼴은 판정과 무관 — 받지 않음(느린 환경에서 화면 준비 · 캡처 · 클릭 대기가 글꼴에 묶이지 않게, GPT 10차 시험 메모)
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(2000)
        await pg.evaluate("go('sup')");await ready(pg)
        print('src:',await pg.inner_text('#spSrc'))
        print('7d:',await kp(pg))
        print('note:',(await pg.inner_text('#spBody .mknote'))[:200])
        print('cmp:',(await pg.inner_text('#spCmpBox'))[:900] if await pg.query_selector('#spCmpBox') else 'NO CMP')
        await shot(pg,'s3.png',full_page=True)
        await jclick(pg,'#spDays button[data-v="365"]');await ready(pg)
        print('1y:',await kp(pg))
        await sel(pg,'spCmp','yoy');await ready(pg)
        print('1y yoy:',await kp(pg))
        # 3.30.5(S7-05): 1년 + 전년 같은 기간 — 두 기간이 겹치는 날이 비교 합계에도 들어가는지 실제 자료로 따로 계산해 대조
        v=await pg.evaluate("""(()=>{const F=__tw.f(),S=F.MSUP(),W=F.msupWin(),cur=new Set(W.cur.filter(d=>F.msupGet(d))),pre=new Set(W.pre.filter(d=>F.msupGet(d))),ov=[...cur].filter(d=>pre.has(d)),R=F.msupRecs();
          const x=S.rows.slice().sort((a,b)=>b.f-a.f)[0],k=x.k,C=F.msupAcc(),P=F.msupAcc();let fo=0;for(const r of R){if(r.key!==k||!F.msupPass(r,'route'))continue;if(cur.has(r.d))F.msupAdd(C,r);if(pre.has(r.d)){F.msupAdd(P,r);if(ov.includes(r.d))fo+=r.f;}}
          return {k,nC:cur.size,nP:pre.size,ov,fo,lf:[x.lf,F.msupLf(C)],dlf:[x.dlf,F.msupLf(C)-F.msupLf(P)],card:(S.lfR.find(z=>z.k===k)||{}).dlf};})()""")
        print('1y yoy 대조:',v)
        okv=len(v['ov'])>=1 and v['fo']>0 and abs(v['lf'][0]-v['lf'][1])<1e-9 and abs(v['dlf'][0]-v['dlf'][1])<1e-9 and abs(v['card']-v['dlf'][1])<1e-9
        print('ok   1년 전년: 겹치는 날 포함, 노선표 · 카드 = 따로 계산한 값' if okv else 'FAIL 1년 전년 대조');BAD.append('1y yoy') if not okv else None
        await shot(pg,'s4.png')
        await sel(pg,'spSm','live');await pg.wait_for_timeout(2000)
        print('live:',await kp(pg), (await pg.inner_text('#spBody .mknote'))[:120])
        await sel(pg,'spSm','ap');await pg.wait_for_timeout(3000)
        print('ap:',await kp(pg))
        await jclick(pg,'#spReset');await pg.wait_for_timeout(1500)
        await jclick(pg,'#spDays button[data-v="c"]');await pg.wait_for_timeout(500)
        # 3.30.6: 시작일만 먼저 변경한 중간 상태(2011 ~ 오늘)는 받지 않고 「조회 기간 확인」만 표시 → 끝 날까지 넣으면 두 달만 받음
        await pg.fill('#spFrom','2011-05-01');await pg.dispatch_event('#spFrom','change');await pg.wait_for_timeout(600)
        big=await pg.evaluate("(()=>{const S=__tw.f().MSUP();return {card:!!document.getElementById('spBig'),loading:!!S.loadingW,months:Object.keys(S.A.m).length};})()")
        print('조회 기간 확인:',big);okb=big['card'] and not big['loading'] and big['months']<40
        print('ok   시작일만 변경한 중간 범위는 받지 않음' if okb else 'FAIL 중간 범위 확인');BAD.append('big range') if not okb else None
        await pg.fill('#spTo','2011-06-30');await pg.dispatch_event('#spTo','change');await ready(pg)
        y=await pg.evaluate("(()=>{const F=__tw.f(),W=F.msupWin();return {from:W.cur[0],to:W.cur[W.cur.length-1],n:W.cur.length,card:!!document.getElementById('spBig')};})()")
        print('Y2011 기간:',y);oky=y['from']=='2011-05-01' and y['to']=='2011-06-30' and y['n']==61 and not y['card']
        print('ok   2011년 직접 조회 61일' if oky else 'FAIL 2011년 직접 조회');BAD.append('y2011') if not oky else None
        print('Y2011:',await kp(pg))
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(2500)
        m=await pg.query_selector('#tdGrid [data-more="all"]')
        if m: await m.click();await pg.wait_for_timeout(800)
        t=await pg.inner_text('#tdGrid');print('home:',[l for l in t.split(chr(10)) if '대조' in l or '공급 자료' in l][:4])
        okh='공급 자료' in t or '대조' in t
        print('ok   홈 공급 자료 알림 확인' if okh else 'FAIL 홈 공급 자료 알림');BAD.append('home') if not okh else None
        print('errs',E);print('BAD',BAD);print('PASS shot58' if not E and not BAD else 'FAIL shot58')
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
