# 3.46.0 그룹웨어 · 사규 · 매뉴얼(읽기 · 확인 · 수정 · 판 · 공개 · 찾기)과 조직도 — 가상 자료, PC · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8799;URL=f'http://localhost:{PORT}/'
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
            A=await open_as(cka,1440,900,'gd');await A.wait_for_selector('#gdList .gwrow',timeout=20000)
            s=await A.evaluate("({sp:[...document.querySelectorAll('#gdSide .gwnav button span')].map(x=>x.textContent),rows:[...document.querySelectorAll('#gdList .gwrow b')].map(x=>x.textContent),nw:!document.getElementById('gdNew').hidden,tabs:[...document.querySelectorAll('#tabs [data-g=\"wk\"]')].filter(x=>!x.hidden).map(x=>x.textContent.replace(/\\d+/g,''))})")
            chk(len(s['sp'])>=2 and s['rows'] and s['nw'] and s['tabs']==['결재','기안','사규 · 매뉴얼','게시판','설문','계약','회의','일지 · 브리핑','달력','수검 · 점검','자원 예약','조직도'],'사규 · 매뉴얼: 묶음 목록 · 쪽 목록 · 새 쪽 단추(관리자), 탭 5개',s)
            await A.click('#gdSide .gwnav button:has-text("사규")');await A.wait_for_selector('#gdList .gwrow',timeout=20000);await A.click('#gdList .gwrb:has-text("취업규칙")');await A.wait_for_selector('#gdPv .gdbody',timeout=20000)
            r=await A.evaluate("({h:document.querySelector('#gdPv h2').textContent,ack:!!document.querySelector('#gdPv [data-gd=ack]'),ed:!!document.querySelector('#gdPv [data-gd=edit]')})");chk('취업규칙' in r['h'] and r['ack'] and r['ed'],'쪽 열기: 공개된 판 · 읽고 확인 단추 · 수정(관리자)',r)
            await A.click('#gdPv [data-gd=ack]');await A.wait_for_timeout(1200);r=await A.evaluate("({ack:!!document.querySelector('#gdPv [data-gd=ack]'),t:document.querySelector('#gdPv .gwwho').textContent})");chk(not r['ack'] and '열람 확인 완료' in r['t'],'읽고 확인 → 확인함으로 변경됨',r)
            await A.click('#gdPv [data-gd=edit]');await A.wait_for_selector('#gdPv .sedarea');await A.click('#gdPv .sedarea');await A.keyboard.press('Control+End');await A.keyboard.press('Enter');await A.keyboard.type('제7조(시험) 새로 넣은 조항입니다.')
            await A.click('#gdPv [data-gd=save]');await A.wait_for_function("document.querySelector('#gdPv .gdbody')&&document.querySelector('#gdPv .gdbody').textContent.includes('새로 넣은 조항')",timeout=20000)
            r=await A.evaluate("({m:document.querySelector('#gdPv .gwdh .msg').textContent,pub:!!document.querySelector('#gdPv [data-gd=pub]')})");chk('2판' in r['m'] and r['pub'],'수정 → 저장: 2판(작업본)으로 쌓이고 공개 단추가 나옴',r)
            await A.click('#gdPv [data-gd=pub]');await A.fill('#gdNote','');await A.click('#gdGo');await A.wait_for_timeout(500);m=await A.inner_text('#gdNm');chk('사유' in m,'사규 공개: 개정 사유가 없으면 안 됨',m)
            await A.fill('#gdNote','제7조 신설');await A.click('#gdGo');await A.wait_for_timeout(1500);r=await A.evaluate("document.querySelector('#gdPv .gwwho').textContent");chk('개정' in r,'개정 사유와 함께 공개 → 개정판으로 공개',r)
            await A.click('#gdPv [data-gd=vers]');await A.wait_for_timeout(800);v=await A.evaluate("[...document.querySelectorAll('#gdX .gdv')].map(x=>x.textContent)");chk(len(v)>=2 and '현행' in v[0],'판 기록: 판마다 공개일 · 사유 · 되돌리기',v)
            await A.fill('#gdQ','조항');await A.wait_for_timeout(1200);h=await A.evaluate("[...document.querySelectorAll('#gdList .gwrow b')].map(x=>x.textContent)");chk(any('취업규칙' in x for x in h),'문서 찾기: 본문 글로 찾음',h)
            await layout(A,'사규 PC','#pGd');await A.screenshot(path=os.path.join(HERE,'shot145_doc.png'))
            await A.evaluate("go('og')");await A.wait_for_selector('#ogMain .ogstage',timeout=20000)
            r=await A.evaluate("""(()=>{const t=s=>[...document.querySelectorAll(s)].map(x=>x.innerText.replace(/\\s+/g,' ').trim());return {hz:document.querySelector('#ogMain .ogstage').classList.contains('hz'),ceo:t('.ogceoc .ogp b'),hq:t('.oghqt b'),hqh:t('.oghq > .ogp b'),teams:document.querySelectorAll('.ogt').length,tl:t('.ogtl .ogp b'),pl:t('.ogpart .ogp b'),nopl:document.querySelectorAll('.ognopl').length,mem:document.querySelectorAll('.ogmem .ogp').length,shown:t('#ogMain .ogp b')}})()""")
            chk(r['hz'] and r['ceo'][0]=='한도윤' and len(r['hq'])==6 and '권태호' in r['hqh'] and r['teams']>=28 and '정하늘' in r['tl'] and '이서준' in r['pl'] and '한유진' in r['pl'] and r['mem']==0,'조직도: 대표 → 본부 5개(가로, 3.51.0 객실본부 추가) → 팀 카드, 본부장 · 팀장 · 파트장은 이름 표시, 팀원은 접혀 있음',r)
            d=await A.evaluate("({n:document.querySelectorAll('.ogdirect .ogt').length,h:[...document.querySelectorAll('.ogdirect .ogtl .ogp b')].map(x=>x.textContent),staff:[...document.querySelectorAll('.ogceoc .ogstaff .ogp b')].map(x=>x.textContent)})")
            chk(d['n']==3 and '김도경' in d['h'] and '문지환' in d['h'] and '윤서아' in d['staff'],'대표 직속(경영전략실 · 안전보안실)은 대표와 본부 사이 줄기 양옆 · 비서는 대표 카드 안',d)
            chk('박지민' not in r['shown'] and '오태양' not in r['shown'] and '탁예나' not in r['shown'],'팀원(파트장 아닌 직원) 이름은 처음에는 보이지 않음',r['shown'])
            await A.click('#ogT-영업기획팀 .ogmore');await A.wait_for_timeout(300);m=await A.evaluate("[...document.querySelectorAll('#ogT-영업기획팀 .ogmem .ogp b')].map(x=>x.textContent)")
            chk('박지민' in m,'팀 카드를 누르면 펼쳐져 팀원(파트별)이 보임',m)
            await A.click('#ogT-영업기획팀 .ogmem .ogp');await A.wait_for_selector('#mgDlg:not([hidden]) .ogpf');pf=await A.inner_text('#mgDc')
            chk('영업기획팀' in pf and '조직도에서 위치 보기' in pf,'직원을 누르면 인물 카드(소속 경로 · 메시지 · 위치 보기)',pf)
            await A.click('#mgDx');await A.click('#ogSide .gwnav button:has-text("객실승무1팀")');await A.wait_for_timeout(500)
            r2=await A.evaluate("({sel:!!document.querySelector('#ogT-객실승무1팀.sel.open'),n:document.querySelectorAll('#ogT-객실승무1팀 .ogmem .ogp').length})")
            chk(r2['sel'] and r2['n']>=2,'왼쪽에서 팀을 누르면 그 팀 카드가 펼쳐지고 강조',r2)
            await A.click('[data-og="all"][data-v="1"]');await A.wait_for_timeout(300);na=await A.evaluate("document.querySelectorAll('.ogt.open').length");await A.click('[data-og="all"][data-v="0"]');await A.wait_for_timeout(300);nb=await A.evaluate("document.querySelectorAll('.ogt.open').length")
            chk(na>=28 and nb==0,'모두 펼치기 · 모두 접기',[na,nb])
            await A.fill('#ogQ','기장');await A.wait_for_timeout(200);n2=await A.evaluate("[...document.querySelectorAll('#ogMain .ogc small')].map(x=>x.textContent)")
            chk(len(n2)==7 and all('기장' in x for x in n2),'검색: 결과 카드(직책 · 부서 · 파트)',n2)
            await A.fill('#ogQ','');await A.wait_for_timeout(300)
            await layout(A,'조직도 PC','#pOg');await A.screenshot(path=os.path.join(HERE,'shot145_org.png'),full_page=True)
            M=await open_as(cka,390,844,'gd');await M.wait_for_selector('#gdList .gwrow',timeout=20000);await layout(M,'사규 휴대폰','#pGd');await M.click('#gdList .gwrb');await M.wait_for_timeout(1200);dl=await M.evaluate("!!document.querySelector('#mgDlg:not([hidden]) #gdPvM .gdbody')");chk(dl,'휴대폰: 쪽은 창으로 열림',dl)
            await M.screenshot(path=os.path.join(HERE,'shot145_m.png'));await M.click('#mgDx');await M.evaluate("go('og')");await M.wait_for_selector('#ogMain .ogstage.vt');await layout(M,'조직도 휴대폰','#pOg');await M.screenshot(path=os.path.join(HERE,'shot145_orgm.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot145: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
