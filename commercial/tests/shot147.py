# 3.46.0 입력 창 보호(바깥 눌러도 안 닫힘) — 자원 예약 등록 창 기준 — 시간표 · 빈 칸 예약 · 겹침 안내 · 상세 · 취소 · 내 예약 · 승인 대기 · 자원 관리 · 휴대폰 목록
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8803;URL=f'http://localhost:{PORT}/'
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
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'rs');await A.wait_for_selector('#rsMain .rsgr',timeout=20000)
            vis="!document.getElementById('mgDlg').hidden"
            # 1) 예약 등록 창: 입력 후 바깥 누름 → 닫히지 않고 안내 · 흔들림
            await A.locator('#rsMain .rsgr').first.locator('.rsslot').nth(9).click();await A.wait_for_selector('#rsT');await A.fill('#rsT','작성 중 회의')
            await A.mouse.click(8,450);await A.wait_for_timeout(250)
            r=await A.evaluate("({open:"+vis+",t:document.getElementById('rsT')&&document.getElementById('rsT').value,h:(document.querySelector('.dlghint')||{}).textContent||''})")
            chk(r['open'] and r['t']=='작성 중 회의' and '닫히지 않습니다' in r['h'],'자원 예약 등록 창: 바깥 영역을 눌러도 닫히지 않고 입력 내용 유지 · 안내 표시',r)
            await A.keyboard.press('Escape');await A.wait_for_timeout(200);r=await A.evaluate(vis);chk(r,'입력한 내용이 있으면 Esc로도 닫히지 않음',r)
            await A.click('#mgDx');await A.wait_for_timeout(200);r=await A.evaluate(vis);chk(not r,'닫기(×) 단추로는 닫힘',r)
            # 2) 입력 전이라도 입력 항목이 있는 창은 바깥으로 닫히지 않음, Esc는 입력 전이면 닫힘
            await A.locator('#rsMain .rsgr').nth(1).locator('.rsslot').nth(20).click();await A.wait_for_selector('#rsT');await A.mouse.click(8,450);await A.wait_for_timeout(200)
            r=await A.evaluate(vis);chk(r,'입력 전이라도 입력 항목이 있는 창은 바깥을 눌러도 유지',r)
            await A.keyboard.press('Escape');await A.wait_for_timeout(200);r=await A.evaluate(vis);chk(not r,'입력 전에는 Esc로 닫을 수 있음(다시 열면 입력 상태 초기화)',r)
            # 3) 입력 항목이 없는 안내 창은 종전대로 바깥을 누르면 닫힘
            await A.evaluate("(()=>{document.getElementById('mgDt').textContent='안내';document.getElementById('mgDc').innerHTML='<p>읽기 전용 안내입니다.</p>';document.getElementById('mgDlg').hidden=false;})()");await A.wait_for_timeout(150);await A.mouse.click(8,450);await A.wait_for_timeout(200)
            r=await A.evaluate(vis);chk(not r,'입력 항목이 없는 안내 창은 바깥을 누르면 닫힘',r)
            await A.screenshot(path=os.path.join(HERE,'shot147_pc.png'))
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot147: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
