# 3.46.0 그룹웨어 · 자원 예약 화면 — 시간표 · 빈 칸 예약 · 겹침 안내 · 상세 · 취소 · 내 예약 · 승인 대기 · 자원 관리 · 휴대폰 목록
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8802;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h},timezone_id='Asia/Seoul');await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'rs');await A.wait_for_selector('#rsMain .rsgr',timeout=20000)
            r=await A.evaluate("({rows:[...document.querySelectorAll('#rsMain .rsgn')].map(x=>x.firstChild.textContent),side:[...document.querySelectorAll('#rsSide .gwnav button span')].map(x=>x.textContent),tabs:[...document.querySelectorAll('#tabs [data-g=\"wk\"]')].filter(x=>!x.hidden).map(x=>x.textContent.replace(/\\d+/g,''))})")
            chk(len(r['rows'])==6 and '내 예약' in r['side'] and '자원 관리' in r['side'] and '자원 예약' in r['tabs'],'시간표: 자원 6개 줄 · 내 예약 · 승인 대기 · 자원 관리(관리자) · 탭',r)
            await A.click('#rsBar [data-rs="nav"][data-v="1"]');await A.wait_for_timeout(900);nb=await A.evaluate("document.querySelectorAll('#rsMain .rsb').length");chk(nb>=3,'다음 날로 넘기면 그날 예약이 시간표에 보임',nb)
            # 대회의실 11:00 빈 칸 → 예약
            await A.locator('#rsMain .rsgr').first.locator('.rsslot').nth(8).click();await A.wait_for_selector('#rsT');s0=await A.input_value('#rsS');await A.fill('#rsT','고객사 미팅');await A.click('#rsGo');await A.wait_for_timeout(1200)
            mine=await A.evaluate("[...document.querySelectorAll('#rsMain .rsb.me span')].map(x=>x.textContent)");chk(s0=='11:00' and '고객사 미팅' in mine,'빈 칸을 누르면 그 시각으로 예약 창이 열리고, 저장하면 내 예약(진한 색)으로 보임',[s0,mine])
            # 같은 시간 다시 → 겹침 안내
            await A.locator('#rsMain .rsgr').first.locator('.rsslot').nth(7).click();await A.wait_for_selector('#rsT');await A.fill('#rsS','10:30');await A.fill('#rsE','11:30');await A.fill('#rsT','겹치는 회의');await A.click('#rsGo');await A.wait_for_timeout(900);m=await A.inner_text('#rsMsg')
            chk('겹' in m and '오창우' in m,'겹치는 시간은 저장되지 않고 누구 예약과 겹치는지 안내',m);await A.click('#mgDx')
            # 3.126.10: 매일 3회 반복 중 첫날만 겹침 → 겹친 날 빼고 예약할지 묻고, 「확인」이면 나머지 2회 저장
            await A.locator('#rsMain .rsgr').first.locator('.rsslot').nth(7).click();await A.wait_for_selector('#rsT');await A.fill('#rsS','10:30');await A.fill('#rsE','11:30');await A.fill('#rsT','반복 회의');await A.click('#rsR [data-v="d"]');await A.fill('#rsN','3')
            async with A.expect_response(lambda r:r.url.endswith('/api/g/res/books') and r.request.method=='POST' and '"skip":1' in (r.request.post_data or ''),timeout=15000) as ev:
                await A.click('#rsGo');await A.wait_for_selector('#cfm:not([hidden])',timeout=10000);q=await A.inner_text('#cfmMsg');await A.click('#cfmOk')
            j=await (await ev.value).json()
            nb2,nm2=len(j.get('books',[])),len(j.get('miss',[]))
            chk('겹치는 날을 제외하고' in q and f'{nb2}회' in q and j.get('ok') and nm2>=1 and nb2+nm2==3,'반복 예약 일부 겹침 → 겹친 날 빼고 예약할지 확인 → 나머지만 저장',[q[:80],j.get('ok'),len(j.get('books',[]))])
            # 상세 → 시간 변경 버튼 · 취소
            await A.click('#rsMain .rsb.me');await A.wait_for_selector('#rsC');t=await A.inner_text('#mgDc');await A.click('#rsC');await A.click('#cfmOk');await A.wait_for_timeout(1200)
            left=await A.evaluate("[...document.querySelectorAll('#rsMain .rsb.me span')].map(x=>x.textContent)");chk('시간 변경' in t and '고객사 미팅' not in left,'예약 상세(시간 변경 · 예약 취소) → 취소하면 시간표에서 빠짐',[t[:120],left])
            await A.screenshot(path=os.path.join(HERE,'shot146_pc.png'))
            # 내 예약 · 승인 대기 · 자원 관리
            await A.click('#rsSide [data-v="my"]');await A.wait_for_timeout(900);my=await A.inner_text('#rsMain')
            await A.click('#rsSide [data-v="adm"]');await A.wait_for_timeout(500);adm=await A.inner_text('#rsMain')
            chk('고객사 미팅' in my and '업무 차량 1' in adm and '승인 필요' in adm,'내 예약 목록 · 자원 관리 목록(승인 필요 · 담당자)',[my[:120],adm[:200]])
            await A.click('#rsBar [data-rs="item"]');await A.wait_for_selector('#riN');await A.fill('#riN','소회의실 B(4명)');await A.fill('#riNote','본사 8층');await A.click('#riGo');await A.wait_for_timeout(1200)
            adm2=await A.inner_text('#rsMain');chk('소회의실 B' in adm2,'자원 등록',adm2[:300])
            await layout(A,'자원 예약 PC','#pRs')
            M=await open_as(cka,390,844,'rs');await M.wait_for_selector('#rsMain .rsl',timeout=20000);await layout(M,'자원 예약 휴대폰','#pRs');ml=await M.evaluate("document.querySelectorAll('#rsMain .rsl').length");chk(ml>=6,'휴대폰: 시간표 대신 자원별 목록',ml)
            await M.screenshot(path=os.path.join(HERE,'shot146_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot146: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
