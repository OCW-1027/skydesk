# 3.46.1 양식 관리(새 방식) — 목록 · 분류 · 새 양식(편집기 · 표 · 전결 단계표) 수정 · 숨김 · 순서 · 복제 · 등록 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8810;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("window.__gadm===true",timeout=60000);await A.evaluate("go('fm')");await A.wait_for_selector('#fmMain .fmrow',timeout=20000)
            r=await A.evaluate("({n:document.querySelectorAll('#fmMain .fmrow').length,side:[...document.querySelectorAll('#fmSide .gwnav button span')].map(x=>x.textContent),tab:!!document.querySelector('#tabs [data-tab=fm]:not([hidden])')})")
            chk(r['n']>=45 and '전체 양식' in r['side'] and '지출' in r['side'] and r['tab'],'양식 관리: 기준 정보 묶음에 탭 · 양식 45종 이상 · 분류별 왼쪽 목록',r)
            await layout(A,'양식 목록 PC','#pFm')
            await A.click('#fmMain .fmrow:has-text("품의서") [data-fm="edit"]');await A.wait_for_selector('#fmN');r=await A.evaluate("({cols:document.querySelectorAll('#fmMain .fmc').length,tiers:document.querySelectorAll('#fmMain .fmt').length,tpl:document.querySelector('[data-fmc=tpl][aria-pressed=true]').textContent,jk:document.querySelector('[data-fmc=jk][aria-pressed=true]').textContent})")
            chk(r['cols']==4 and r['tiers']==3 and r['tpl']=='품의서' and '합계' in r['jk'],'새 양식(품의서) 수정 화면: 표 열 4개 · 전결 3구간 · 문서 틀 · 기준 칸',r)
            await layout(A,'양식 수정 PC','#pFm')
            await A.click('[data-fm="fadd"]');n=await A.evaluate("document.querySelectorAll('#fmMain .fmf').length");await A.fill(f'#fmMain .fmf[data-i="{n-1}"] [data-fl]','비고');await A.click(f'#fmMain .fmf[data-i="{n-1}"] [data-fmc="ft"][data-v="area"]')
            await A.fill('#fmMain .fmt[data-i="0"] [data-tm]','2,000,000');await A.click('[data-fm="save"]');await A.wait_for_selector('#fmMain .fmrow',timeout=15000)
            st,j,_=call('GET','admin/forms',None,cka);P=next(f for f in j['forms'] if f['id']=='f_pum');chk(any(f['label']=='비고' and f['type']=='area' for f in P['spec']['fields']) and P['spec']['jeon']['tiers'][0]['max']=='2000000' and P['spec']['tpl']=='pum','저장: 항목 추가 · 전결 금액 변경, 문서 틀 유지',P['spec'].get('jeon'))
            # 숨김 → 기안 목록에서 빠짐
            await A.click('#fmMain .fmrow:has-text("기안문") [data-fm="hide"]');await A.wait_for_timeout(1200);h=await A.evaluate("[...document.querySelectorAll('#fmMain .fmrow.hid b')].map(x=>x.textContent)");st,j,_=call('GET','gw/forms',None,cka)
            chk('기안문' in h and not any(f['id']=='f_gian' for f in j['forms']),'숨김: 목록에 「숨김」 · 기안 양식 목록에서 빠짐',h)
            await A.click('#fmMain .fmrow.hid:has-text("기안문") [data-fm="hide"]');await A.wait_for_timeout(1000)
            # 순서
            f0=await A.evaluate("document.querySelector('#fmMain .fmrow .fmnm b').textContent");await A.click('#fmMain .fmrow [data-fm="dn"]');await A.wait_for_timeout(1000);st,j,_=call('GET','gw/forms',None,cka);chk(j['forms'][1]['nm']==f0,'▼ 순서 변경이 기안 목록 순서에 반영',[f0,j['forms'][1]['nm']])
            # 새 양식: 표 + 전결
            await A.click('#fmSide [data-fm="new"]');await A.wait_for_selector('#fmN');await A.fill('#fmN','(시험) 출장비 정산');await A.fill('#fmCn','출장')
            await A.click('[data-fm="fadd"]');await A.fill('#fmMain .fmf[data-i="1"] [data-fl]','정산 내역');await A.click('#fmMain .fmf[data-i="1"] [data-fmc="ft"][data-v="table"]');await A.wait_for_selector('#fmMain .fmc')
            await A.click('[data-fmc="jk"]:has-text("합계")');await A.wait_for_selector('#fmMain .fmt');await A.fill('#fmMain .fmt[data-i="0"] [data-tm]','500000');await A.click('[data-fmc="agr"][data-v="재무팀"]')
            await layout(A,'새 양식 PC','#pFm');await A.screenshot(path=os.path.join(HERE,'shot153_pc.png'),full_page=True)
            await A.click('[data-fm="save"]');await A.wait_for_selector('#fmMain .fmrow',timeout=15000);st,j,_=call('GET','admin/forms',None,cka);N=[f for f in j['forms'] if f['nm']=='(시험) 출장비 정산']
            ok=bool(N) and N[0]['spec']['cat']=='출장' and N[0]['spec']['fields'][1]['type']=='table' and N[0]['spec']['jeon']['k']=='f1.c2' and '재무팀' in N[0]['spec']['agr']
            chk(ok,'새 양식 등록: 새 분류 · 표 · 전결 단계표 · 합의 부서',N[0]['spec'] if N else j.get('err'))
            await A.click('#fmMain .fmrow:has-text("(시험) 출장비 정산") [data-fm="copy"]');await A.wait_for_selector('#fmN');v=await A.input_value('#fmN');await A.click('[data-fm="save"]');await A.wait_for_selector('#fmMain .fmrow',timeout=15000)
            st,j,_=call('GET','gw/forms',None,cka);chk(v.endswith('(복사본)') and any(f['nm']==v for f in j['forms']),'복제: 「(복사본)」으로 새 양식',v)
            M=await open_as(cka,390,844,'todo');await M.wait_for_function("window.__gadm===true",timeout=60000);await M.evaluate("go('fm')");await M.wait_for_selector('#fmMain .fmrow',timeout=20000);await layout(M,'양식 목록 휴대폰','#pFm')
            await M.click('#fmMain .fmrow:has-text("품의서") [data-fm="edit"]');await M.wait_for_selector('#fmN');await layout(M,'양식 수정 휴대폰','#pFm');await M.screenshot(path=os.path.join(HERE,'shot153_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot153: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
