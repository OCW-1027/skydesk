# 3.46.0 그룹웨어 홈 · 결재(문서함 · 목록 · 미리보기) — 가상 자료로 열어 보기(PC 넓은 화면 · 휴대폰), 미리보기에서 의견 · 승인, 가로 스크롤 · 단추 줄바꿈 · 오류 없음
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8797;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'gw');await A.wait_for_selector('#gwHome .gwkpi')
            h=await A.evaluate("({hi:document.querySelector('#gwHome h2').textContent,k:[...document.querySelectorAll('#gwHome .gwk')].map(x=>x.querySelector('.gwkn').textContent+' '+x.querySelector('.gwkl').textContent),c:[...document.querySelectorAll('#gwHome .gwcard h3')].map(x=>x.firstChild.textContent),f:[...document.querySelectorAll('#gwHome .gwform b')].map(x=>x.textContent),a:document.querySelector('#gwHome .gwcard .gwhr b')?.textContent})")
            chk(h['hi']=='안녕하세요, 오창우님' and h['k'][0]=='1 결재 대기' and len(h['c'])==4 and '품의서' in h['f'] and '단체' in (h['a'] or ''),'홈: 인사 · 숫자 타일 4개(결재할 문서 1) · 결재할 문서 · 내가 올린 문서 · 자주 쓰는 양식 · 확인할 사규',h)
            await layout(A,'홈 PC','#pGw');await A.screenshot(path=os.path.join(HERE,'shot144_home.png'))
            await A.click('#gwHome .gwk:has-text("결재 대기")');await A.wait_for_selector('#gwList .gwrow',timeout=20000)
            s=await A.evaluate("({ttl:document.getElementById('gwTtl').textContent,cur:document.querySelector('.gwnav [aria-current=true]').textContent,rows:[...document.querySelectorAll('#gwList .gwrow b')].map(x=>x.textContent),pv:!document.getElementById('gwPv').hidden})")
            chk(s['ttl']=='결재 대기' and s['rows'] and s['pv'],'타일 → 결재 화면의 「결재할 문서」 상자, 넓은 화면은 미리보기 판이 옆에',s)
            await A.click('#gwList .gwrb');await A.wait_for_selector('#gwPv .gwdoc',timeout=20000)
            d=await A.evaluate("({h:document.querySelector('#gwPv h2').textContent,steps:[...document.querySelectorAll('#gwPv .gwstep li')].map(x=>x.className+'|'+x.querySelector('.gwsw').textContent),act:!!document.querySelector('#gwPv .gwact'),fl:[...document.querySelectorAll('#gwPv .gwdl dt')].map(x=>x.textContent)})")
            chk(d['act'] and len(d['steps'])>=2 and any('cur' in x for x in d['steps']) and d['steps'][0].startswith('s-ok'),'미리보기: 제목 · 진행 단계(기안 → 지금 차례 표시) · 승인/반려 칸',d)
            await A.click('#gwPv [data-gw="act"][data-v="rej"]');m=await A.inner_text('#gwAm');chk('사유' in m,'반려는 사유 없이 안 됨',m)
            await A.fill('#gwCm','운임 조건 확인 부탁드립니다');await A.click('#gwPv [data-gw="cmt"]');await A.wait_for_function("document.querySelector('#gwPv .gwc')",timeout=15000)
            c=await A.inner_text('#gwPv .gwcm');chk('운임 조건 확인' in c,'의견 남기기 → 미리보기에 바로 보임',c[:200])
            await A.fill('#gwMemo','조건 확인했습니다');await A.click('#gwPv [data-gw="act"][data-v="ok"]');await A.wait_for_timeout(1500)
            d2=await A.evaluate("({act:!!document.querySelector('#gwPv .gwact'),s:[...document.querySelectorAll('#gwPv .gwstep li')].map(x=>x.className)})")
            chk(not d2['act'] and 's-ok' in d2['s'][1],'승인 → 미리보기가 바뀌고(내 단계 승인) 처리 칸이 사라짐',d2)
            await A.screenshot(path=os.path.join(HERE,'shot144_apv.png'))
            for bx in ['done','mine','circ','dept','tmp','reg']:
                await A.click(f'.gwnav [data-box="{bx}"]');await A.wait_for_timeout(900)
            r=await A.evaluate("({t:document.getElementById('gwTtl').textContent,e:document.getElementById('gwList').textContent.slice(0,200)})");chk(r['t']=='발신 대장' and '불러오는' not in r['e'],'문서함 바꾸기(결재한 · 기안한 · 회람 · 부서 · 임시 · 대장)',r)
            await A.click('.gwnav [data-box="done"]');await A.wait_for_timeout(900);await A.fill('#gwQ','없는제목xyz');await A.wait_for_timeout(200);e=await A.inner_text('#gwList');chk('해당 문서가 없습니다' in e,'찾기: 맞는 문서가 없으면 빈 안내',e[:80])
            await layout(A,'결재 PC','#pWk')
            M=await open_as(cka,390,844,'gw');await M.wait_for_selector('#gwHome .gwkpi');await layout(M,'홈 휴대폰','#pGw');await M.screenshot(path=os.path.join(HERE,'shot144_m_home.png'),full_page=True)
            await M.evaluate("go('wk')");await M.wait_for_timeout(800);await M.click('.gwnav [data-box="done"]');await M.wait_for_selector('#gwList .gwrow',timeout=20000);await layout(M,'결재 휴대폰','#pWk')
            pv=await M.evaluate("document.getElementById('gwPv').hidden");await M.click('#gwList .gwrb');await M.wait_for_timeout(1200);dl=await M.evaluate("!!document.querySelector('#mgDlg:not([hidden]) .gwdoc .gwstep')")
            chk(pv and dl,'휴대폰: 미리보기 판 없이 문서는 창으로 열림',[pv,dl]);await M.screenshot(path=os.path.join(HERE,'shot144_m_apv.png'))
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot144: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
asyncio.run(main())
