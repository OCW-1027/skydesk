# 3.146.0 E5 회사 밖 상대방 서명 — 등록(외부 서명자) · 발송 · 링크 발급 창 · 서명 화면(/sign/: 코드 · 내용 · 첨부 · 서명 · 확인서) · 완료 표시 · 재발급 · 거절 · 휴대폰 · 영어 · 일본어 · CSP
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64
from playwright.async_api import async_playwright
SIGP=re.search(r"'([^']+)'",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sig_png.mjs')).read())[1]
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8859;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:700]))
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
            async def open_as(ck,w,h,page,lang=None):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                if lang:await cx.add_init_script(f"localStorage.sdLang='{lang}'")
                await cx.grant_permissions(['clipboard-read','clipboard-write'],origin=f'http://localhost:{PORT}')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def sign_page(key,w=1100,h=900,locale='ko-KR'):
                cx=await b.new_context(viewport={'width':w,'height':h},locale=locale,accept_downloads=True);pg=await cx.new_page();CSP=[]
                pg.on('pageerror',lambda e:E.append('sign:'+str(e)));pg.on('console',lambda m:CSP.append(m.text) if 'Content Security Policy' in m.text or 'Refused' in m.text else None)
                await pg.goto(URL+'sign/#'+key);await pg.wait_for_selector('main h1');return pg,CSP
            A=await open_as(cka,1440,900,'ct');await A.wait_for_selector('#ctSide [data-ct="new"]',timeout=20000)
            # ── 등록: 외부 서명자 ──
            await A.click('#ctSide [data-ct="new"]');await A.wait_for_selector('#ctEt');await A.fill('#ctEt','공항 라운지 이용 계약');await A.fill('#ctEp','(가상) 스카이라운지 주식회사')
            await A.click('[data-ct="xadd"]');await A.wait_for_selector('#ctXn');await A.click('[data-ctd="go"]');await A.wait_for_timeout(300);m=await A.inner_text('#ctDm');chk('이름' in m,'외부 서명자: 이름이 없으면 추가되지 않음',m)
            await A.fill('#ctXn','사토 미나');await A.fill('#ctXo','(가상) 스카이라운지 대표이사');await A.fill('#ctXe','sato@example.com');await A.click('[data-ctd="go"]');await A.wait_for_timeout(400)
            r=await A.evaluate("({li:[...document.querySelectorAll('.ctesteps li')].map(x=>x.innerText.replace(/\\s+/g,' ')),dlg:!document.getElementById('mgDlg').hidden})")
            chk(not r['dlg'] and len(r['li'])==1 and '사토 미나' in r['li'][0] and '외부 서명' in r['li'][0] and '대표이사' in r['li'][0],'등록 화면: 처리 순서에 외부 서명자(이름 · 소속 · 「외부 서명」)',r)
            await A.click('#ctMain .sedarea');await A.keyboard.type('제1조(목적) 라운지 이용 조건을 정한다.');await A.mouse.click(8,450);await A.wait_for_timeout(200)
            await A.click('[data-ct="esave"]');await A.wait_for_selector('.ctdoc',timeout=15000);await A.click('[data-ct="send"]');await A.click('#cfmOk');await A.wait_for_timeout(1500)
            t=await A.inner_text('#ctMain');chk('외부 서명 차례입니다' in t and '링크 미발급' in t and await A.is_visible('[data-ct="xlink"]') and not await A.is_visible('[data-ct="xrevoke"]'),'발송 후: 외부 서명 차례 안내 · 「서명 링크 발급」 단추 · 링크 미발급',t[:300])
            # ── 링크 발급 창 ──
            await A.click('[data-ct="xlink"]');await A.wait_for_selector('#ctXd');await A.fill('#ctXd','5');await A.click('[data-ctd="go"]');await A.wait_for_selector('#ctXu',timeout=10000)
            url=await A.inner_text('#ctXu');code=await A.inner_text('#ctXc');t=await A.inner_text('.ctxdlg')
            chk(re.match(rf'^http://localhost:{PORT}/sign/#[A-Za-z0-9_]+\.1\.[A-Za-z0-9_-]{{43}}$',url) is not None and re.match(r'^\d{6}$',code) is not None and '서로 다른 경로' in t and '유효 기간' in t,'발급 창: 서명 링크 · 확인 코드 6자리 · 전달 안내 · 유효 기간',[url[:60],code,t[-120:]])
            await A.click('[data-ctx="ctXu"]');await A.wait_for_timeout(300);cp=await A.evaluate("navigator.clipboard.readText()");chk(cp==url and '복사되었습니다' in await A.inner_text('#ctXm'),'발급 창: 링크 복사',cp[:50])
            r=await A.evaluate("(()=>{const d=document.querySelector('#mgDlg .ctxdlg').getBoundingClientRect();return {w:d.width,ov:[...document.querySelectorAll('.ctxrow code')].some(c=>c.scrollWidth>c.clientWidth+1)}})()");chk(not r['ov'],'발급 창: 긴 링크가 칸 밖으로 넘치지 않음',r)
            # 3.150.5 상대방에게 보낼 안내문: 이름 · 계약명 · 링크 · 유효 기간은 있고 확인 코드는 없음, 세 언어, 복사
            V={}
            for l in ('ko','en','ja'):
                await A.click(f'#ctXl [data-v="{l}"]');V[l]=await A.input_value('#ctXt')
            await A.click('#ctXl [data-v="ko"]');await A.click('[data-ctx="ctXt"]');await A.wait_for_timeout(300);cp=await A.evaluate("navigator.clipboard.readText()")
            chk(all('사토 미나' in v and '공항 라운지 이용 계약' in v and url in v and re.search(r'\d{4}-\d\d-\d\d \d\d:\d\d \(UTC[+-]\d',v) for v in V.values()) and not any(re.search(r'(?<!\d)'+code+r'(?!\d)',v.replace(url,'')) for v in V.values()) and '전자서명을 부탁' in V['ko'] and 'electronic signature' in V['en'] and '電子署名' in V['ja'] and cp.replace('\r','')==V['ko'],'안내문: 한 · 영 · 일, 링크 · 유효 기간(시간대) 포함 · 확인 코드 없음 · 복사',[V['ko'],cp[:60]])
            r=await A.evaluate("(()=>{const b=[...document.querySelectorAll('.ctxdlg button')];return b.filter(x=>x.scrollWidth>x.clientWidth+1||x.offsetHeight>44).map(x=>x.textContent)})()");chk(not r,'발급 창: 단추 글자 줄바꿈 없음',r)
            if os.environ.get('SHOTS'):await A.screenshot(path=os.environ['SHOTS']+'/x_pc.png')
            await A.click('.ctxdlg [data-ctd="x"]');await A.wait_for_timeout(600);t=await A.inner_text('#ctMain')
            chk('링크 발급됨' in t and await A.is_visible('[data-ct="xrevoke"]') and '재발급' in await A.inner_text('[data-ct="xlink"]'),'발급 후 상세: 「링크 발급됨 · …까지」 · 재발급 · 회수 단추',t[:260])
            key=url.split('#')[1]
            # ── 서명 화면 ──
            async def ink(pg,app=True):
                await pg.wait_for_selector('#sgpPad');b=await (await pg.query_selector('#sgpPad')).bounding_box();x=b['x']+b['width']*.25;y=b['y']+b['height']*.5;await pg.mouse.move(x,y);await pg.mouse.down()
                for i in range(20):await pg.mouse.move(x+i*7,y+(18 if i%4<2 else -18))
                await pg.mouse.up()
                if app:await pg.click('#sgpOk');await pg.wait_for_selector('dialog.sgp',state='detached')
            S,CSP=await sign_page(key);t=await S.inner_text('body')
            chk('확인 코드 입력' in t and '라운지' not in t and '스카이' not in t,'서명 화면 첫 단계: 코드 입력만(계약 정보 없음)',t[:200])
            hd=await S.evaluate("fetch('/sign/').then(r=>({csp:r.headers.get('content-security-policy'),ref:r.headers.get('referrer-policy')}))");chk("script-src 'self'" in (hd['csp'] or '') and "default-src 'none'" in hd['csp'] and hd['ref']=='no-referrer','서명 화면: 엄격한 CSP · 참조 주소 안 보냄',hd)
            await S.fill('#sgCode','12');await S.click('button[type=submit]');await S.wait_for_timeout(300);chk('6자리' in await S.inner_text('#sgMsg'),'코드 형식 안내')
            wrong='000000' if code!='000000' else '111111';await S.fill('#sgCode',wrong);await S.click('button[type=submit]');await S.wait_for_timeout(700);m=await S.inner_text('#sgMsg');chk('일치하지 않습니다' in m and '4' in m,'틀린 코드: 안내 + 남은 횟수 4',m)
            await S.fill('#sgCode',code);await S.click('button[type=submit]');await S.wait_for_selector('#sgField',timeout=10000);t=await S.inner_text('body')
            chk('공항 라운지 이용 계약' in t and '(가상) 스카이라운지 주식회사' in t and '제1조(목적) 라운지 이용 조건을 정한다.' in t and '사토 미나' in t and '내용 지문' in t and re.search(r'CT-\d{4}-\d{4}',t) is not None,'내용 확인: 계약명 · 상대방 · 본문 · 서명자 · 지문 · 번호',t[:300])
            r=await S.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,cur:document.body.className,brand:document.getElementById('brand').textContent,cookie:document.cookie})")
            chk(r['sw']<=r['iw'] and r['cur']=='v-doc' and '벨라에어' in r['brand'],'내용 확인: 가로 스크롤 없음 · 아래 실행 줄 · 머리에 회사 이름',r)
            await S.click('#sgGo');await S.wait_for_selector('#sgpPad');await S.click('#sgpOk');chk('그려 주세요' in await S.inner_text('.sgp-msg'),'서명 입력 창: 비어 있으면 적용되지 않음')
            r=await S.evaluate("({f:document.activeElement.closest('dialog.sgp')!==null,t:[...document.querySelectorAll('.sgp-tabs button')].map(b=>b.textContent),ov:document.querySelector('.sgp').scrollWidth-document.querySelector('.sgp').clientWidth})");chk(r['f'] and r['t']==['그리기','이름 서명','도장','이미지'] and r['ov']<=0,'서명 입력 창: 그리기 · 이름 서명 · 도장 · 이미지',r)
            await ink(S,False);await S.keyboard.press('Escape');await S.wait_for_timeout(150);chk(await S.is_visible('#sgpPad'),'그린 뒤에는 Esc로 닫히지 않음');await S.click('#sgpClr');await S.click('#sgpOk');chk('그려 주세요' in await S.inner_text('.sgp-msg'),'지우기')
            for t,f in [('name','.sgp-op canvas'),('seal','.sgp-pv.seal canvas')]:
                await S.click(f'[data-t="{t}"]');await S.wait_for_selector(f,timeout=15000);n=await S.evaluate("f=>{const c=document.querySelector(f),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>99)n++;return n}",f);chk(n>1500,f'{t}: 글씨가 그려짐',n)
            await S.click('[data-t="file"]')
            from PIL import Image as _I,ImageDraw as _D
            import io as _io
            im=_I.new('RGB',(600,400),'white');_D.Draw(im).ellipse((200,100,400,300),outline=(200,30,30),width=14);bf=_io.BytesIO();im.save(bf,'JPEG');await S.set_input_files('#sgpF',files=[{'name':'stamp.jpg','mimeType':'image/jpeg','buffer':bf.getvalue()}]);await S.wait_for_selector('.sgp-pv canvas');a=await S.evaluate("(()=>{const c=document.querySelector('.sgp-pv canvas'),g=c.getContext('2d');return [g.getImageData(5,5,1,1).data[3],g.getImageData(207,200,1,1).data[3]]})()");chk(a[0]==0 and a[1]>200,'이미지: 흰 배경만 지움',a)
            await S.click('[data-t="seal"]');await S.wait_for_selector('.sgp-pv.seal canvas');await S.click('#sgpOk');await S.wait_for_selector('#sgField.set img');await S.click('#sgGo');await S.wait_for_timeout(200);chk('동의' in await S.inner_text('#sgMsg'),'서명: 동의 표시가 없으면 진행되지 않음')
            await S.check('#sgAg')
            # 언어 전환: 입력 유지
            await S.click('[data-lang="ja"]');await S.wait_for_timeout(200);t=await S.inner_text('body');r=await S.evaluate("({ag:document.getElementById('sgAg').checked,nm:!!document.querySelector('#sgField.set img'),lang:document.documentElement.lang})")
            chk('署名を完了' in t and '契約本文' in t and r['ag'] and r['nm'] and r['lang']=='ja' and not re.search(r'[가-힣]',re.sub(r'사토 미나|사토|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|벨라에어[^\n]*|용역|영업기획팀|오창우|한국어','',t)),'일본어 전환: 화면 문구 일본어 · 입력 유지 · 한국어 화면 문구 없음',[r,re.findall(r'[가-힣][^\n]{0,20}',re.sub(r'사토 미나|사토|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|벨라에어[^\n]*|용역|영업기획팀|오창우|한국어','',t))[:6]])
            await S.click('[data-lang="en"]');await S.wait_for_timeout(200);t=await S.inner_text('body');chk('Finish' in t and 'Contract text' in t and not re.search(r'[가-힣]',re.sub(r'사토 미나|사토|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|벨라에어[^\n]*|용역|한국어','',t)),'영어 전환: 화면 문구 영어 · 한국어 화면 문구 없음',re.findall(r'[가-힣][^\n]{0,20}',re.sub(r'사토 미나|사토|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|벨라에어[^\n]*|용역|한국어','',t))[:6])
            await S.click('[data-lang="ko"]');await S.click('#sgGo');await S.wait_for_selector('.dn',timeout=10000);t=await S.inner_text('body')
            chk('서명이 완료되었습니다' in t and '모든 서명 절차가 완료되었습니다' in t and '체결되었' not in t and '사토 미나' in t and '계약서 PDF 저장' in t and '제1조' in t and await S.locator('.sheet .sgb-s img').count()==1 and re.search(r'[0-9a-f]{64}',t) is not None,'서명 완료: 확인서(번호 · 서명자 · 일시 · 지문) · 체결 안내 · 인쇄 단추',t[:300])
            chk(await S.evaluate("document.activeElement===document.querySelector('main h1')"),'완료 제목으로 초점 이동')
            chk(not CSP,'서명 화면: CSP 위반 없음',CSP[:3])
            await S.evaluate("window.__p=0;window.print=()=>{dispatchEvent(new Event('beforeprint'));window.__p++;window.__t=document.title;window.__h=location.hash;dispatchEvent(new Event('afterprint'))};0");await S.click('#sgSave');r=await S.evaluate("({p:window.__p,t:window.__t,h:window.__h,h2:location.hash.length})");await S.emulate_media(media='print');c=await S.inner_text('main');vis=not await S.is_visible('.dn');await S.pdf(format='A4',path='/tmp/x_sign.pdf');await S.emulate_media(media='screen');chk(r['p']==1 and r['h']=='' and r['h2']>40 and re.match(r'계약서_CT-\d{4}-\d{4}_공항_라운지',r['t']) and vis and '제1조(목적)' in c and '서명 확인서' in c and '서명 전' not in c,'서명 직후: 계약서와 확인서를 함께 인쇄 · PDF 저장(파일 이름에 번호 · 계약명, 인쇄 중 주소에 비밀값 없음)',[r,c[:200]])
            # 같은 링크 다시: 확인서만
            S2,_=await sign_page(key);await S2.fill('#sgCode',code);await S2.click('button[type=submit]');await S2.wait_for_selector('.dn',timeout=10000);t=await S2.inner_text('body');chk('서명이 완료되었습니다' in t and '제1조' not in t and '계약 담당자에게 요청' in t and await S2.locator('.cert .sg img').count()==1 and not await S2.query_selector('#sgField'),'서명 뒤 같은 링크: 확인서만(본문 · 서명란 없음)',t[:200]);await S2.close()
            # ── 본 화면: 완료 표시 · 알림 · 확인서 ──
            await A.click('[data-ct="back"]');await A.wait_for_timeout(700);await A.click('#ctSide [data-v="mine"]');await A.wait_for_timeout(900);await A.click('#ctMain .ctrb:has-text("라운지 이용")');await A.wait_for_selector('.ctdoc');t=await A.inner_text('#ctMain')
            chk('체결 완료' in t and '외부 서명 완료' in t and '링크 · 확인 코드 확인' in t and not await A.is_visible('[data-ct="xlink"]'),'본 화면: 체결 완료 · 외부 서명 완료 · 서명 정보(링크 · 확인 코드 확인)',t[:300])
            await A.click('[data-ct="verify"]');await A.wait_for_timeout(900);chk('일치합니다' in await A.inner_text('.cthash'),'지문 대조: 일치')
            lg=await A.evaluate("(()=>{const d=document.querySelector('.ctlog');d.open=true;return d.innerText})()");chk('외부 서명 링크 발급' in lg and '외부 상대방 열람' in lg and '외부 서명 완료' in lg and '외부 확인 코드 오류' in lg and '사토 미나' in lg,'처리 기록: 발급 · 열람 · 코드 오류 · 서명 완료(외부 서명자 이름)',lg[:300])
            KO=re.compile('[가-힣]');await A.evaluate("window.__n=0;window.__ti=document.title;window.print=()=>{window.__n++;window.__pt=document.title;dispatchEvent(new Event('afterprint'))};0");await A.click('[data-ct="print"]');await A.wait_for_selector('.ctcopy',timeout=10000);pr=await A.inner_text('.ctcopy')
            chk('제1조(목적)' in pr and '서명 확인서' in pr and '서명 링크 · 확인 코드' in pr and '사토 미나' in pr and '일치(' in pr and '(UTC' in pr and '벨라에어' in pr and '스카이라운지' in pr,'서명 완료본: 계약서 본문 + 서명 확인서(확인 방법 · 시간대 · 지문 대조)',pr[:500])
            r=await A.evaluate("(()=>{const w=document.getElementById('wkPrn'),b=[...w.querySelectorAll('.wkpbar .btn,.wkpbar .wkpick')].filter(x=>x.getClientRects().length&&x.offsetHeight>44).map(x=>x.textContent);return {ov:w.scrollWidth-w.clientWidth,b}})()");chk(r['ov']<=1 and not r['b'],'서명 완료본 창: 가로 넘침 · 단추 줄바꿈 없음',r)
            await A.click('[data-prl="ja"]');t=await A.inner_text('.ctcopy');x=re.sub(r'사토 미나|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|라운지[^\n]*|스카이[^\n]*|벨라에어[^\n]*','',t);chk('署名確認書' in t and '業務委託' in t and '契約書' not in t[:3] and not KO.search(x),'일본어 완료본: 항목 이름 일본어',[l for l in x.split('\n') if KO.search(l)])
            await A.click('[data-prl="en"]');t=await A.inner_text('.ctcopy');x=re.sub(r'사토 미나|\(가상\)[^\n]*|공항 라운지 이용 계약|제1조[^\n]*|라운지[^\n]*|스카이[^\n]*|벨라에어[^\n]*','',t);chk('Signature record' in t and 'Services' in t and not KO.search(x),'영어 완료본: 항목 이름 영어',[l for l in x.split('\n') if KO.search(l)])
            await A.click('[data-prl="ko"]');await A.click('#ctPrGo');r=await A.evaluate("({n:window.__n,pt:window.__pt,t:document.title===window.__ti})");chk(r['n']==1 and re.match(r'계약서_CT-\d{4}-\d{4}_공항_라운지_이용_계약$',r['pt']) and r['t'],'파일 이름: 계약서_번호_계약명 · 인쇄 뒤 창 제목 원래대로',r)
            if os.environ.get('SHOTS'):await A.screenshot(path=os.environ['SHOTS']+'/x_copy.png');await A.pdf(path='/tmp/x_copy.pdf',prefer_css_page_size=True)
            await A.click('#ctPrX');chk(not await A.is_visible('#wkPrn') and not await A.evaluate("document.body.classList.contains('wkprinting')"),'닫기')
            await A.route('**/verify',lambda rt:rt.fulfill(status=200,content_type='application/json',body='{"ok":true,"same":0,"steps":[],"files":[],"extra":[]}'));await A.click('[data-ct="print"]');await A.wait_for_timeout(700);t=await A.inner_text('#ctMain');chk(not await A.is_visible('#wkPrn') and '일치하지 않습니다' in t,'지문이 맞지 않으면 완료본을 만들지 않음',t[:200]);await A.unroute('**/verify')
            # ── 완료본: 첨부 지문 · 내부 단계는 고를 때만 ──
            st,j,_=call('GET','me',None,cka);uid=j['me']['id'];st,j,_=call('POST','gw/files',{'nm':'별첨 1 요금표.txt','b64':base64.b64encode('요금표'.encode()).decode()},cka);fa=j['id'];st,j,_=call('POST','ctr/docs',{'ttl':'지상 조업 위탁 계약','kind':'용역','party':'(가상) 하늘조업','amt':'120000000','ccy':'JPY','sd':'2027-01-01','ed':'2027-12-31','auto':1,'notice':60,'body':{'b':[{'t':'h2','x':['제1조']},{'t':'p','x':['<b>글자</b> 그대로']}]+[{'t':'p','x':['조항 내용을 정한다. '*12]} for _ in range(30)]},'steps':[{'kind':'rev','uid':uid},{'kind':'ext','nm':'Aki Sora','org':'(가상) 하늘조업','email':''}],'cc':[]},cka);id3=j['id']
            call('POST',f'ctr/docs/{id3}/files',{'files':[fa]},cka);call('POST',f'ctr/docs/{id3}/send',{'rev':1},cka);st,j,_=call('GET',f'ctr/docs/{id3}',None,cka);hs=j['doc']['hash'];call('POST',f'ctr/docs/{id3}/act',{'act':'ok','hash':hs},cka);st,j,_=call('POST',f'ctr/docs/{id3}/ext',{'act':'link'},cka);k3=j['path'].split('#')[1];st,o,_=call('POST','xs/open',{'k':k3,'code':j['code']});st,o2,_=call('POST','xs/sign',{'k':k3,'vk':o.get('vk'),'img':SIGP,'agree':1,'hash':hs});chk(st==200 and o2.get('st')=='done','준비: 첨부 · 내부 검토가 있는 계약 완료',[o,o2])
            await A.click('[data-ct="back"]');await A.wait_for_timeout(900);await A.click('#ctMain .ctrb:has-text("지상 조업 위탁")');await A.wait_for_selector('[data-ct="print"]');await A.click('[data-ct="print"]');await A.wait_for_selector('.ctcopy');t=await A.inner_text('.ctcopy');n0=await A.locator('.ctcs tr').count();await A.check('#ctPrA');n1=await A.locator('.ctcs tr').count()
            chk('별첨 1 요금표.txt' in t and len(set(re.findall(r'[0-9a-f]{64}',t)))==2 and '<b>글자</b>' in t and '120,000,000 JPY' in t and '자동 연장 · 종료 60일 전 통보' in t and n0==2 and n1==3,'완료본: 첨부 파일 지문 · 본문 태그는 글자로만 · 내부 검토 단계는 선택할 때만',[n0,n1,t[-600:]])
            await A.set_viewport_size({'width':390,'height':844});await A.wait_for_timeout(200);r=await A.evaluate("(()=>{const w=document.getElementById('wkPrn');return {sw:document.documentElement.scrollWidth,ov:w.scrollWidth-w.clientWidth,w:[...w.querySelectorAll('.ctcopy *')].filter(x=>x.getBoundingClientRect().right>innerWidth).slice(0,5).map(x=>x.tagName+'.'+x.className+' '+x.textContent.slice(0,30)),b:[...w.querySelectorAll('.wkpbar .btn,.wkpbar .wkpick')].filter(x=>x.offsetHeight>44).length}})()");chk(r['ov']<=1 and r['b']==0,'휴대폰: 완료본 창 가로 넘침 · 단추 줄바꿈 없음',r)
            if os.environ.get('SHOTS'):await A.screenshot(path=os.environ['SHOTS']+'/x_copym.png');await A.pdf(path='/tmp/x_long.pdf',prefer_css_page_size=True)
            await A.set_viewport_size({'width':1440,'height':900});await A.click('#ctPrX')
            # ── 거절 흐름(휴대폰) + 첨부 ──
            st,j,_=call('POST','gw/files',{'nm':'계약서 초안.txt','b64':base64.b64encode(('첨부 시험 '*40).encode()).decode()},cka);fid=j['id']
            st,j,_=call('POST','ctr/docs',{'ttl':'기내 잡지 광고 계약','kind':'용역','party':'(가상) 미디어윙','amt':'5500000','ccy':'JPY','sd':'2027-01-01','ed':'2027-06-30','body':{'b':[{'t':'h2','x':['제1조']},{'t':'p','x':['광고 게재 조건을 정한다.',['<img src=x onerror=window.__xss=1>','b']]},{'t':'tbl','hd':1,'x':[['구분','금액'],['1면','5,500,000']]}]},'steps':[{'kind':'ext','nm':'John Carter','org':'(가상) MediaWing Sales Director','email':''}],'cc':[]},cka);id2=j['id']
            call('POST',f'ctr/docs/{id2}/files',{'files':[fid]},cka);call('POST',f'ctr/docs/{id2}/send',{'rev':1},cka);st,j,_=call('POST',f'ctr/docs/{id2}/ext',{'act':'link'},cka);k2=j['path'].split('#')[1];c2=j['code']
            M,CSP2=await sign_page(k2,390,800,'en-US');t=await M.inner_text('body');chk('Verification code' in t,'휴대폰 · 영어 기기: 처음부터 영어',t[:120])
            await M.fill('#sgCode',c2);await M.click('button[type=submit]');await M.wait_for_selector('#sgField',timeout=10000)
            r=await M.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,xss:window.__xss||0,img:document.querySelectorAll('.paper img').length,tbl:document.querySelectorAll('.paper table th').length,txt:document.querySelector('.paper').innerText})")
            chk(r['sw']<=r['iw'] and not r['xss'] and r['img']==0 and r['tbl']==2 and '<img src=x' in r['txt'],'휴대폰: 가로 스크롤 없음 · 본문의 태그는 글자로만(실행되지 않음) · 표',r)
            async with M.expect_download(timeout=15000) as dl:
                await M.click('.side .btn')
            d=await dl.value;pth=await d.path();chk(d.suggested_filename=='계약서 초안.txt' and open(pth,encoding='utf-8').read().startswith('첨부 시험'),'첨부 내려받기: 파일 이름 · 내용',d.suggested_filename)
            await M.click('#sgRej');await M.wait_for_selector('#sgMemo');await M.click('#sgRgo');await M.wait_for_timeout(200);chk('reason' in (await M.inner_text('#sgRm')).lower(),'거절: 사유가 없으면 진행되지 않음')
            await M.fill('#sgMemo','Price needs to be renegotiated.');await M.click('#sgRgo');await M.wait_for_selector('.dn .ic.no',timeout=10000);t=await M.inner_text('body');chk('You declined to sign' in t and 'PDF' not in t,'거절 완료 화면',t[:200])
            for lang,when,person in [('en','Declined at','Declined by'),('ko','거절 일시','거절한 사람'),('ja','拒否日時','拒否した方')]:
                await M.click('[data-lang="'+lang+'"]')
                labels=await M.locator('.meta th').all_text_contents()
                chk(when in labels and person in labels and await M.evaluate('document.documentElement.scrollWidth<=innerWidth'),lang+' 거절자 · 거절 일시 · 레이블 · 390px')
            chk(not CSP2,'휴대폰 서명 화면: CSP 위반 없음',CSP2[:3])
            await A.click('[data-ct="back"]');await A.wait_for_timeout(700);await A.click('#ctSide [data-v="mine"]');await A.wait_for_timeout(900);await A.click('#ctMain .ctrb:has-text("기내 잡지")');await A.wait_for_selector('.ctdoc');t=await A.inner_text('#ctMain')
            chk('반려' in t and '외부 서명 거절' in t and 'Price needs to be renegotiated.' in t and await A.is_visible('[data-ct="redo"]'),'본 화면: 반려 · 외부 서명 거절 · 사유 · 재작성 단추',t[:300])
            # ── 틀린 링크 ──
            X,_=await sign_page(key[:-1]+('A' if key[-1]!='A' else 'B'));await X.fill('#sgCode','123456');await X.click('button[type=submit]');await X.wait_for_timeout(800);t=await X.inner_text('body');chk('유효하지 않은 링크' in t and not await X.query_selector('#sgCode'),'틀린 링크: 안내만(입력란 없음)',t[:160])
            Y,_=await sign_page('abc');t=await Y.inner_text('body');chk('링크가 올바르지 않습니다' in t,'형식이 맞지 않는 주소: 안내',t[:160])
            # ── 본 화면 영어판 · 휴대폰 ──
            P=await open_as(cka,390,800,'ct','en');await P.click('#ctSide [data-ct="new"]');await P.wait_for_selector('[data-ct="xadd"]');await P.click('[data-ct="xadd"]');await P.wait_for_selector('#ctXn');await P.fill('#ctXn','Kim Lee');await P.click('[data-ctd="go"]');await P.wait_for_timeout(400)
            r=await P.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,li:document.querySelector('.ctesteps li').innerText.replace(/\\s+/g,' ')})");chk(r['sw']<=r['iw'] and 'Kim Lee' in r['li'] and 'External sign' in r['li'] and not re.search(r'[가-힣]',r['li']),'휴대폰 · 영어 등록 화면: 외부 서명자 줄(영어) · 가로 스크롤 없음',r)
            t=await P.inner_text('#ctMain');chk('Add external signer' in t,'영어 등록 화면: 「Add external signer」 단추',t[-200:])
            await P.fill('#ctEt','Lounge agreement');await P.fill('#ctEp','Sky Lounge Ltd.');await P.click('#ctMain .sedarea');await P.keyboard.type('Article 1. Purpose.');await P.click('[data-ct="esave"]');await P.wait_for_selector('.ctdoc',timeout=15000);await P.click('[data-ct="send"]');await P.click('#cfmOk');await P.wait_for_selector('[data-ct="xlink"]',timeout=10000)
            await P.click('[data-ct="xlink"]');await P.wait_for_selector('#ctXd');await P.click('[data-ctd="go"]');await P.wait_for_selector('#ctXt',timeout=10000);t=await P.inner_text('#mgDlg');v=await P.input_value('#ctXt');r=await P.evaluate("({sw:document.documentElement.scrollWidth,iw:innerWidth,ov:[...document.querySelectorAll('.ctxdlg *')].filter(x=>x.getBoundingClientRect().right>innerWidth+1).length})")
            chk(not re.search(r'[가-힣]',t+v) and v.startswith('Dear Kim Lee') and '"Lounge agreement"' in v and r['sw']<=r['iw'] and not r['ov'],'영어 · 휴대폰 발급 창: 안내문이 영어로 시작 · 한국어 없음 · 화면 밖으로 넘치지 않음',[re.findall(r'[가-힣]+',t+v)[:5],r])
            if os.environ.get('SHOTS'):await P.screenshot(path=os.environ['SHOTS']+'/x_en.png')
            chk(not E,'화면 오류 없음',E[:3]);await b.close()
    finally:
        srv.terminate()
    print(f'\n== shot239: {"OK" if not bad else str(len(bad))+" FAIL"}',bad);return 1 if bad else 0
if __name__=='__main__':raise SystemExit(asyncio.run(main()))
