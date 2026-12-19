# 3.46.0: 업무 · 요청 — 품의서(서식 본문 · 내역 표 합계 · 금액에 따른 전결선) · 문서 정보(보안 · 수신 부서 · 첨부) · 임시 저장 → 이어 쓰기 · 미리보기 인쇄(결재란) · 올리기 · 올라간 문서 인쇄 · 휴대폰 화면
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8796;URL=f'http://localhost:{PORT}/'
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
        open('/tmp/견적서.pdf','wb').write(b'%PDF-1.4 test quote')
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__g.GS.depts.length",timeout=180000);await pg.evaluate("go('rq')");await pg.wait_for_selector('#rqMain .rqcard',timeout=30000);return pg
            async def layout(pg,tag):
                r=await pg.evaluate("""()=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll('#pRq .btn, #pRq .wkpick, #pRq .rqcard b')].filter(x=>x.offsetParent&&x.matches('.btn,.wkpick')).map(x=>{const cs=getComputedStyle(x),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3;return [x.textContent.trim(),Math.round(x.getBoundingClientRect().height),Math.round(lh+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom)+4)]}).filter(a=>a[1]>a[2]);return {sw,iw,wrap:bt}}""")
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900);cards=await A.evaluate("[...document.querySelectorAll('#rqMain .rqcard b')].map(x=>x.textContent)");heads=await A.evaluate("[...document.querySelectorAll('#rqMain h4')].map(x=>x.textContent)")
            chk(len(cards)>=8 and '품의서' in cards and '기안문' in cards and '휴가 취소' in cards and '지출' in heads and '일반' in heads,'양식 고르기: 분류별 카드(품의서 · 기안문 · 시행문 · 휴가 · 휴가 취소 …)',[cards,heads])
            await A.fill('#rqQ','품의');await A.wait_for_timeout(200);c2=await A.evaluate("[...document.querySelectorAll('#rqMain .rqcard b')].map(x=>x.textContent)");chk({'품의서','지출 품의','계약 체결 품의'}<=set(c2) and all('품의' in x for x in c2),'찾기: 「품의」 → 이름에 품의가 든 양식만(품의서 · 지출 품의 · 계약 체결 품의 …)',c2)
            await A.click('#rqMain .rqcard:has-text("품의서")');await A.wait_for_selector('#rqT');await A.fill('#rqT','1월 일본 노선 판촉물 제작')
            ed='#rqMain .rqed';hd=await A.evaluate("[...document.querySelectorAll('#rqMain .rqed h2')].map(x=>x.textContent)");chk(hd[:2]==['1. 품의 목적','2. 추진 내용'],'품의서 본문: 기본 틀이 미리 들어 있음',hd);await A.click(ed);await A.keyboard.press('Control+A');await A.keyboard.press('Delete');await A.click('#rqMain [data-ec="p"]');await A.keyboard.type('판매 촉진을 위해 ');await A.click('#rqMain [data-ec="bold"]');await A.keyboard.type('공항 배너');await A.click('#rqMain [data-ec="bold"]');await A.keyboard.type('를 제작합니다.');await A.keyboard.press('Enter');await A.click('#rqMain [data-ec="ul"]');await A.keyboard.type('제작 기간: 12월');await A.keyboard.press('Enter');await A.keyboard.type('설치: 인천공항')
            await A.click('#rqMain [data-sel="광고선전비"]')
            await A.fill('#rqMain table [data-r="0"][data-c="nm"]','공항 배너');await A.fill('#rqMain table [data-r="0"][data-c="amt"]','510000');await A.click('#rqMain [data-addrow="items"]');await A.fill('#rqMain table [data-r="1"][data-c="nm"]','안내 카드');await A.fill('#rqMain table [data-r="1"][data-c="amt"]','360000');await A.wait_for_timeout(900)
            sm=await A.inner_text('#rqMain [data-sum="amt"]');ln=await A.evaluate("[...document.querySelectorAll('#rqL .rqline li')].length");lt=await A.inner_text('#rqL')
            chk(sm=='870,000' and ln==1 and '전결' in lt and '정하늘' in lt,'내역 표 합계 870,000 → 결재선은 팀장 한 단계(전결)',[sm,ln,lt])
            await A.fill('#rqMain table [data-r="1"][data-c="amt"]','49,490,000');await A.wait_for_timeout(1000);ln2=await A.evaluate("[...document.querySelectorAll('#rqL .rqline li')].length");lt2=await A.inner_text('#rqL')
            chk(await A.inner_text('#rqMain [data-sum="amt"]')=='50,000,000' and ln2==4 and '한도윤' in lt2 and '합의' in lt2,'합계 5,000만 원 → 팀장 · 본부장 · 재무팀 합의 · 대표이사로 결재선이 바로 바뀜',[ln2,lt2])
            await A.screenshot(path=os.path.join(HERE,'shot142_pc.png'),full_page=True)
            await A.click('#rqMain [data-opt="sec"] [data-v="open"]');await A.evaluate("(()=>{const d=document.querySelector('#rqMain [data-opt=recv]').closest('details');if(d&&!d.open)d.querySelector('summary').click();})()");await A.click('#rqMain [data-opt="recv"] [data-v="인사팀"]');await A.set_input_files('#rqFile','/tmp/견적서.pdf');await A.wait_for_selector('#rqMain .rqrel .appl:has-text("견적서.pdf")',timeout=10000)
            blk=await A.evaluate("JSON.stringify(__w.rqBlocks(document.querySelector('#rqMain .rqed')))");chk('"b"' in blk and '["공항 배너","b"]' in blk and '"t":"ul"' in blk,'서식 본문 → 정해진 덩어리(굵게 · 목록)',blk)
            x=await A.evaluate("(()=>{const d=document.createElement('div');d.innerHTML='<p>가<img src=x onerror=\"window.__x=1\"><script>몰래</script><b>나</b></p><table><tr><th>머리</th></tr><tr><td>칸</td></tr></table>';return JSON.stringify(__w.rqBlocks(d))})()");chk('몰래' not in x and 'img' not in x and '"t":"tbl"' in x and '"hd":1' in x,'붙여 넣은 그림 · 스크립트는 버리고 글 · 표만',x)
            # 임시 저장 → 다시 열기
            await A.click('#rqMain [data-rq="save"]');await A.wait_for_timeout(700);st,j,_=call('GET','gw/tmp',None,cka);chk(st==200 and len(j['rows'])==1 and j['rows'][0]['ttl']=='1월 일본 노선 판촉물 제작' and j['rows'][0]['data']['recv']==['인사팀'],'임시 저장(본문 · 표 · 수신 부서 · 첨부까지)',j.get('rows'))
            for _i in range(3):   # W550 참고: 화면 전환이 끝나 기안 화면의 「불러오기」가 보일 때까지(간헐 시간 초과 — 홈이 남아 있던 경우)
                await A.evaluate("__w.rqPick()")
                try:await A.wait_for_selector('#rqMain [data-rq="tmp"]',state='visible',timeout=5000);break
                except Exception:await A.wait_for_timeout(500)
            await A.click('#rqMain [data-rq="tmp"]');await A.wait_for_selector('#rqT');await A.wait_for_timeout(800)
            r=await A.evaluate("({t:document.getElementById('rqT').value,ed:document.querySelector('#rqMain .rqed').innerText,n2:document.querySelector('#rqMain table [data-r=\"1\"][data-c=\"amt\"]').value,sec:document.querySelector('#rqMain [data-opt=\"sec\"] [aria-pressed=\"true\"]').dataset.v,f:document.querySelectorAll('#rqMain .rqrel .appl').length})")
            chk(r['t']=='1월 일본 노선 판촉물 제작' and '공항 배너' in r['ed'] and r['n2']=='49,490,000' and r['sec']=='open' and r['f']==1,'이어 쓰기: 제목 · 본문 · 표 · 보안 등급 · 첨부가 그대로',r)
            # 미리보기 인쇄
            await A.click('#rqMain [data-rq="print"]');await A.wait_for_selector('#wkPrn:not([hidden]) .wkpaper');pt=await A.inner_text('#wkPrn .wkpaper')
            chk('품 의 서' in pt and '미리보기' in pt and '50,000,000' in pt and '합 계' in pt and '인사팀' in pt and '부서 공개' in pt and '견적서.pdf' in pt and await A.evaluate("document.querySelectorAll('#wkPrn .wkpstamp tr:first-child td').length")==5,'미리보기: 품의서 틀 · 결재란(기안 + 4칸) · 내역 표 합계 · 문서 정보',pt[:500])
            await A.screenshot(path=os.path.join(HERE,'shot142_print.png'),full_page=False);await A.click('#wkPrX')
            # 올리기
            await A.click('#rqMain [data-rq="go"]');await A.wait_for_selector('#rqMain .rqcard',timeout=10000)
            st,j,_=call('GET','apv/docs?box=mine',None,cka);d=[x for x in j['docs'] if x['ttl']=='1월 일본 노선 판촉물 제작'];st,dj,_=call('GET','apv/docs/'+d[0]['id'],None,cka);st,gj,_=call('GET','gw/docs/'+d[0]['id'],None,cka);st,tj,_=call('GET','gw/tmp',None,cka)
            chk(dj['doc']['body']['items']['sum']['amt']=='50000000' and len(dj['doc']['steps'])==4 and dj['doc']['sec']=='open' and gj['recvTo']==['인사팀'] and len(gj['files'])==1 and len(tj['rows'])==0 and dj['doc']['no'].startswith('영기-'),'올리기: 합계 · 결재선 4단계 · 부서 공개 · 수신 부서 · 첨부 · 부서 약호 번호, 임시 저장은 지워짐',[dj['doc'].get('no'),len(dj['doc']['steps']),gj.get('recvTo'),len(tj['rows'])])
            # 올라간 문서: 창에서 서식 본문 · 표가 보이고 인쇄
            await A.evaluate(f"__w.apvDocDlg('{d[0]['id']}')");await A.wait_for_selector('#mgDlg:not([hidden]) #apPrn');dt=await A.inner_text('#mgDc');chk('공항 배너' in dt and '50,000,000' in dt and '{' not in dt,'결재 문서 창: 서식 본문 · 내역 표가 글로 보임(날것의 자료 아님)',dt[:300])
            await A.click('#apPrn');await A.wait_for_selector('#wkPrn:not([hidden]) .wkpaper');pt2=await A.inner_text('#wkPrn .wkpaper');chk(d[0]['no'] in pt2 and '정하늘' in pt2 and '미리보기' not in pt2,'올라간 문서 인쇄: 문서 번호 · 결재자 이름',pt2[:300])
            await A.screenshot(path=os.path.join(HERE,'shot142_print2.png'));await A.click('#wkPrX');await A.click('#mgDx')
            await A.evaluate("go('rq')");await A.wait_for_selector('#rqMain .rqcard');await layout(A,'PC')
            M=await open_as(cka,390,844);await M.click('#rqMain .rqcard:has-text("기안문")');await M.wait_for_selector('#rqT');await M.wait_for_timeout(800);await M.screenshot(path=os.path.join(HERE,'shot142_m.png'),full_page=True);await layout(M,'휴대폰(기안문 쓰기)')
            await M.evaluate("__w.rqPick()");await M.click('#rqMain .rqcard:has-text("품의서")');await M.wait_for_selector('#rqT');await M.wait_for_timeout(500);await layout(M,'휴대폰(품의서 쓰기)')
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot142: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
