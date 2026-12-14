# 3.46.1 그룹웨어 · 게시판 화면 — 게시판 목록 · 필독 고정 · 상세 · 열람 현황 · 댓글 · 글쓰기 · 수정 · 게시판 관리 · 홈 필독/공지 연결 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8807;URL=f'http://localhost:{PORT}/'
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
            # 홈: 안 읽은 필독 → 처리할 일 · 커버 · 공지 상자
            A=await open_as(cka,1440,900,'todo');await A.wait_for_function("document.querySelector('#pTodo [data-hx=\"bd\"]')",timeout=20000)
            r=await A.evaluate("({nt:document.getElementById('hxNt').innerText,must:[...document.querySelectorAll('#pTodo button[data-hx=\"bd\"]')].map(x=>x.closest('.hmr,.tdrow,li,div').innerText.replace(/\\s+/g,' ')),box:[...document.querySelectorAll('.hmbox h4')].map(x=>x.textContent)})")
            chk('필독' in r['nt'] and '정보보안' in r['nt'] and any('정보보안' in x for x in r['must']) and any(x.startswith('공지') for x in r['box']),'홈: 커버에 필독 한 줄 · 처리할 일에 필독 공지 · 오른쪽 공지 상자',r)
            await A.click('#hxNt [data-hx="bd"]');await A.wait_for_selector('.bdpost',timeout=15000);t=await A.inner_text('#bdMain')
            chk('점검 기간' in t and '필독' in t and '열람 현황' in t and not await A.evaluate("document.getElementById('pBd').hidden"),'커버 필독을 누르면 게시판 상세로 이동 · 열람 현황 단추(담당자)',t[:200])
            await A.click('[data-bd="reads"]');await A.wait_for_selector('.bdrd');r=await A.evaluate("({h:[...document.querySelectorAll('.bdrd h4')].map(x=>x.textContent),n:document.querySelectorAll('.bdrd li').length})")
            chk(len(r['h'])==2 and '읽음' in r['h'][0] and r['n']>=100,'열람 현황: 읽은 사람 · 안 읽은 사람 목록',r)
            await A.click('[data-bdd="x"]');await A.click('[data-bd="back"]');await A.wait_for_selector('#bdMain .bdrows');await A.wait_for_timeout(400)
            r=await A.evaluate("({side:[...document.querySelectorAll('#bdSide .gwnav button span')].map(x=>x.textContent),rows:[...document.querySelectorAll('#bdMain .bdrow')].map(x=>x.innerText.replace(/\\s+/g,' ')),pin:document.querySelectorAll('#bdMain .bdrow.pin').length})")
            chk(r['side']==['전사 공지','안전 · 보안 공지','부서 게시판','경조사','자유 게시판','게시판 관리'] and len(r['rows'])==3 and r['pin']==1 and '필독' in r['rows'][0],'목록: 게시판 5개 + 관리 · 필독 글 맨 위 고정',r)
            await layout(A,'게시판 목록 PC','#pBd')
            # 자유 게시판 · 댓글
            await A.click('#bdSide [data-id="b_free"]');await A.wait_for_timeout(800);await A.click('#bdMain .bdrow:has-text("송년회") .gwrb');await A.wait_for_selector('.bdcmts')
            n0=await A.evaluate("document.querySelectorAll('.bdcmts li').length");await A.fill('#bdC','저도 참석하겠습니다.');await A.click('[data-bd="cadd"]');await A.wait_for_timeout(1000)
            r=await A.evaluate("({n:document.querySelectorAll('.bdcmts li').length,t:document.querySelector('.bdcmts').innerText})");chk(n0==2 and r['n']==3 and '참석' in r['t'],'댓글: 기존 2건 + 등록',[n0,r['n']])
            # 글쓰기
            await A.click('[data-bd="like"]');await A.wait_for_timeout(700);r=await A.evaluate("({p:document.querySelector('[data-bd=\"like\"]').getAttribute('aria-pressed'),n:document.querySelector('[data-bd=\"like\"] b').textContent})");chk(r['p']=='true' and r['n']=='1','좋아요: 누르면 켜지고 수 1',r)
            await A.click('[data-bd="back"]');await A.wait_for_timeout(600);await A.click('#bdSide [data-bd="new"]');await A.wait_for_selector('#bdEt')
            r=await A.evaluate("[...document.querySelectorAll('[data-bd=\"eb\"]')].map(x=>x.textContent+(x.getAttribute('aria-pressed')==='true'?'*':''))");chk('자유 게시판*' in r and '전사 공지' in r,'글쓰기: 게시판 칩(현재 게시판 선택) · 관리자는 공지 가능',r)
            await A.click('[data-bd="eb"]:has-text("전사 공지")');await A.wait_for_selector('#bdEp');await A.fill('#bdEt','(시험) 사무실 이전 안내');await A.check('#bdEp');await A.fill('#bdEu','2099-12-31')
            await A.click('#bdMain .sedarea');await A.keyboard.type('다음 달부터 본사 8층으로 이전합니다.');await layout(A,'글쓰기 PC','#pBd')
            await A.mouse.click(5,890);await A.wait_for_timeout(300);g=await A.evaluate("!!document.getElementById('bdEt')");chk(g,'입력 중 화면 바깥을 눌러도 그대로',g)
            await A.click('[data-bd="esave"]');await A.wait_for_selector('.bdpost',timeout=15000);t=await A.inner_text('#bdMain')
            chk('사무실 이전' in t and '8층' in t and '필독' in t and '2099-12-31' in t,'등록: 공지 · 필독 기한 · 본문 저장 후 상세',t[:300])
            await A.click('[data-bd="edit"]');await A.wait_for_selector('#bdEt');await A.fill('#bdEt','(시험) 사무실 이전 안내(수정)');await A.click('[data-bd="esave"]');await A.wait_for_selector('.bdpost');t=await A.inner_text('#bdMain .bdhd')
            chk('(수정)' in t,'수정 저장',t)
            await A.click('[data-bd="back"]');await A.wait_for_timeout(700);r=await A.evaluate("[...document.querySelectorAll('#bdMain .bdrow.pin')].map(x=>x.innerText.replace(/\\s+/g,' '))");chk(len(r)==2 and '사무실 이전' in r[0],'새 필독도 맨 위 고정',r)
            # 게시판 관리
            await A.click('#bdSide [data-bd="adm"]');await A.wait_for_selector('.bdadm');n0=await A.evaluate("document.querySelectorAll('.bdadm tbody tr').length")
            await A.click('[data-bd="badd"]');await A.wait_for_selector('#bdBn');await A.fill('#bdBn','사내 동호회');await A.mouse.click(5,5);await A.wait_for_timeout(300);g=await A.evaluate("!document.getElementById('mgDlg').hidden");chk(g,'게시판 등록 창: 바깥을 눌러도 닫히지 않음',g)
            await A.click('[data-bdd="go"]');await A.wait_for_timeout(1000);r=await A.evaluate("({n:document.querySelectorAll('.bdadm tbody tr').length,side:[...document.querySelectorAll('#bdSide .gwnav button span')].map(x=>x.textContent)})")
            chk(n0==5 and r['n']==6 and '사내 동호회' in r['side'],'게시판 관리: 등록 → 표와 왼쪽 목록에 추가',[n0,r])
            await layout(A,'게시판 관리 PC','#pBd')
            # 팝업 공지: 다른 직원이 홈을 열면 창으로 표시 · 오늘 하루 보지 않기
            st,j,_=call('POST','brd/posts',{'board':'b_notice','ttl':'(시험) 팝업 공지 — 설 연휴 운영','body':{'b':[{'t':'p','x':['연휴 기간 운영 안내']}]},'pop':1},cka);chk(st==200,'팝업 공지 등록',j)
            st,u,_=call('POST','admin/users',{'lid':'emp1','nm':'직원 하나','dept':'재무팀','role':'E'},cka);st,j,c=call('POST','login',{'lid':'emp1','pw':u.get('tmp')});ck1=c.split(';')[0];call('POST','pw',{'old':u.get('tmp'),'pw':'Emp-pass-2026x'},ck1)
            U=await open_as(ck1,1440,900,'todo');await U.wait_for_selector('.bdpop',timeout=20000);t=await U.inner_text('.bdpop');chk('설 연휴' in t,'팝업 공지: 홈을 열면 창으로 표시',t)
            await U.click('[data-bdp="open"]');await U.wait_for_selector('.bdpost',timeout=15000);t=await U.inner_text('#bdMain .bdhd');chk('팝업 공지' in t and '설 연휴' in t,'팝업 「자세히 보기」 → 게시글 상세',t)
            await U.evaluate("go('todo')");await U.wait_for_timeout(2500);g=await U.evaluate("!!document.querySelector('.bdpop')&&!document.getElementById('mgDlg').hidden");chk(not g,'읽은 팝업 공지는 다시 뜨지 않음',g);await A.screenshot(path=os.path.join(HERE,'shot151_pc.png'),full_page=True)
            M=await open_as(cka,390,844,'bd');await M.wait_for_selector('#bdMain .bdrows',timeout=20000);await layout(M,'게시판 휴대폰','#pBd');await M.click('#bdMain .bdrow .gwrb');await M.wait_for_selector('.bdpost');await layout(M,'게시글 휴대폰','#pBd')
            await M.screenshot(path=os.path.join(HERE,'shot151_m.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot151: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
