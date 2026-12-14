# 3.48.0 월간 편성(바차트 → 페어링 → 가상 승무원 → 자동 배정 → 작성 중 저장 → 확정) · 편성 필요(바차트 시각 변경 · 부정기 추가 → 페어링 생성 · 자동 배정) · Cloudflare 저장 한도 표시 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8833;URL=f'http://localhost:{PORT}/'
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

        async def busy(pg,t=240000):
            await pg.wait_for_timeout(300);await pg.wait_for_function("!document.querySelector('#cwMain .cwbusy')",timeout=t)
        async def cfm(pg):
            await pg.wait_for_selector('#cfm:not([hidden])',timeout=15000);q=await pg.inner_text('#cfmMsg');await pg.click('#cfmOk');return q
        def month():
            st,j,_=call('GET','crew/month?ym=2027-01',None,cka);return j
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'crw');await A.wait_for_selector('#cwSide [data-v="mo"]',timeout=30000)
            r=await A.evaluate("[...document.querySelectorAll('#cwSide .gwnav button span')].map(x=>x.textContent)");chk(r[:3]==['월간 편성','편성 필요','확정 스케줄'],'메뉴: 월간 편성 · 편성 필요가 맨 위',r)
            await A.click('#cwSide [data-v="mo"]');await A.wait_for_selector('.cwbudget',timeout=20000);await A.click('[data-cw="momv"][data-v="1"]') if '2027년 1월' not in await A.inner_text('#cwMain .cwrange b') else None;await A.wait_for_selector('.cwbudget')
            t=await A.inner_text('#cwMain');chk('2027년 1월' in t and '오늘 Cloudflare 저장 사용' in t and await A.evaluate("document.querySelector('[data-cw=mosc][data-v=KWJ]').getAttribute('aria-pressed')")=='true','월간 편성: 2027년 1월 · 저장 한도 표시 · 범위 기본 = 광주(가장 작은 기지)',t[:300])
            await layout(A,'월간 편성 PC','#pCrw');await A.click('[data-cw="mogen"]');await A.wait_for_selector('[data-cw="moput"]',timeout=120000)
            t=await A.inner_text('#cwMain');n=int(re.search(r'서버에 등록\(([\d,]+)줄\)',t).group(1).replace(',',''));chk('새로 등록할 로테이션' in t and n>50 and '예상 저장 약' in t and '오늘 남은 한도' in t,f'① 페어링 미리 보기: 광주 기지 {n}줄 · 예상 저장 행 · 남은 한도',t[t.find('①'):t.find('②')][:400])
            await A.screenshot(path=os.path.join(HERE,'shot163_gen.png'),full_page=True)
            await A.click('[data-cw="moput"]');q=await cfm(A);await busy(A);M=month();chk('예상 저장 약' in q and M['bc']>40 and M['budget']['used']>=n*3,f'등록: 확인 창에 예상 저장 행 · 서버 페어링 {M["bc"]}개 · 오늘 사용 {M["budget"]["used"]}행',[q[:120],M['bc'],M['budget']])
            await A.click('[data-cw="mogen"]');await A.wait_for_selector('.cwmtbl',timeout=120000);t=await A.inner_text('#cwMain');chk('새로 등록할 페어링이 없습니다' in t or '새로 등록할 로테이션 0개' in t,'다시 미리 보기: 이미 등록된 로테이션은 건너뜀',t[t.find('①'):t.find('②')][:300])
            r=await A.evaluate("[...document.querySelectorAll('.cwmtbl tbody tr')].map(x=>x.innerText.replace(/\\s+/g,' '))");chk(len(r)>=4 and all(x.startswith('KWJ') for x in r),'② 필요 인원: 광주 기지 자리별',r)
            await A.click('[data-cw="mofill"]');await cfm(A);await busy(A);await A.wait_for_selector('.cwbudget');st,pl,_=call('GET','crew/pool',None,cka);npool=sum(x['n'] for x in pl['rows'] if x['pool'])
            chk(npool>20,f'가상 승무원 채우기: {npool}명',pl['rows'][:3])
            st,j,_=call('GET','sync?ev=0&cv=x',None,cka);chk(not any(u['id'].startswith('vc') for u in j.get('users',[])),'가상 승무원은 메신저 · 조직도 목록에 없음')
            await A.click('[data-cw="morun"]');await A.wait_for_selector('[data-cw="mosave"],[data-cw="morunx"]',timeout=240000);t=await A.inner_text('#cwMain');fill=float(re.search(r'충원율 ([\d.]+)%',t).group(1));nrow=int(re.search(r'작성 중으로 저장\(([\d,]+)줄\)',t).group(1).replace(',',''))
            chk(fill>=95 and nrow>100,f'③ 자동 배정 미리 보기: 충원율 {fill}% · {nrow}줄',t[t.find('③'):t.find('④')][:400]);await layout(A,'자동 배정 결과 PC','#pCrw');await A.evaluate("document.querySelector('.cwmtbl').scrollIntoView()");await A.screenshot(path=os.path.join(HERE,'shot163_run.png'))
            await A.click('[data-cw="mosave"]');await cfm(A);await busy(A);M=month();chk(M['plan']>=nrow*0.98,f'작성 중으로 저장: 서버 재점검 통과 {M["plan"]}줄',M)
            await A.click('[data-cw="mopub"]');q=await cfm(A);await A.wait_for_timeout(2500);M=month();chk('확정(발행)' in q and M['st']=='pub' and M['plan']==0 and M['pub']>=nrow*0.98,'④ 월간 확정: 작성 중 → 확정 · 달 상태 확정',[q[:80],M['st'],M['plan'],M['pub']])
            # 바차트 변경: 광주 편 50분 지연 + 부정기 왕복 추가
            info=await A.evaluate("""()=>{const a=dnum('2027-01-10')*1440,L=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl);const l=L[0];DB.inst[l.id]=Object.assign(DB.inst[l.id]||{},{dt:50});
              DB.pats.push({id:'PX1',sn:'*',fn:'TW9901',fr:'KWJ',to:'CJU',dep:600,arr:655,dow:'1234567',ty:'NB',ef:'2027-01-12',et:'2027-01-12',src:'P',kind:'C'},{id:'PX2',sn:'*',fn:'TW9902',fr:'CJU',to:'KWJ',dep:735,arr:790,dow:'1234567',ty:'NB',ef:'2027-01-12',et:'2027-01-12',src:'P',kind:'C'});if(typeof grpTouch==='function')grpTouch();return l.id;}""")
            await A.click('#cwSide [data-v="al"]');await A.wait_for_timeout(2000);t0=await A.inner_text('#cwMain');chk('처리할 변경이 없습니다' in t0,'편성 필요를 열기만 해서는 바차트와 맞춰 보지 않음(오래된 기기 자료로 알림이 바뀌지 않게)',t0[:200]);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_selector('.cwal',timeout=60000);t=await A.inner_text('#cwMain');side=await A.inner_text('#cwSide')
            chk('시각 변경' in t and '+50분' in t and 'TW9901' in t and '부정기' in t and '배정된 승무원' in t and 'TW9902' not in t,f'편성 필요: 바차트 지연({info}) +50분 · 부정기 추가 감지(광주 몫만 — TW9902는 대구 승무원 로테이션 몫이라 광주 편성에 안 들어옴)',t[:500])
            st,al,_=call('GET','crew/alerts',None,cka);chk(sorted(x['kind'] for x in al['rows'])==['add','time'],'서버 알림 2건(시각 변경 · 추가편)',[x['kind'] for x in al['rows']])
            await layout(A,'편성 필요 PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot163_al.png'),full_page=True)
            await A.click('[data-cw="aladd"]');await cfm(A);await A.wait_for_timeout(6000);await A.wait_for_selector('.cwal',timeout=30000)
            st,al2,_=call('GET','crew/alerts',None,cka);st,ps,_=call('GET','crew/pairs?from=%d&to=%d'%(1799587800000,1799760600000),None,cka);px=[x for x in ps['rows'] if 'TW9901' in x['code']]
            nt=await A.evaluate("(document.getElementById('notice')||document.body).innerText")
            chk(len(al2['rows'])==1 and px and len(px[0]['crew'])>=2 and all(c['st']=='plan' for c in px[0]['crew']) and [l['fl'] for l in px[0]['legs']]==['TW9901','TW9902'],'추가편 → 왕복 페어링 생성(TW9901 · TW9902) · 자동 배정(작성 중) · 알림 처리',[len(al2['rows']),px and [px[0]['code'],len(px[0]['crew']),[l['fl'] for l in px[0]['legs']]]])
            st,lg,_=call('GET','crew/log?act=bc',None,cka);chk(any(x['act']=='cr_alert' for x in lg['rows']),'수정 이력: 바차트 변경 기록')
            M2=await open_as(cka,390,844,'crw');await M2.evaluate("__CW.view='mo';__CW.moYm=null;__cwLoad()");await M2.wait_for_selector('.cwbudget',timeout=30000);await layout(M2,'월간 편성 휴대폰','#pCrw')
            await M2.evaluate("__CW.view='al';__cwLoad()");await M2.wait_for_selector('.cwal',timeout=60000);await layout(M2,'편성 필요 휴대폰','#pCrw');await M2.screenshot(path=os.path.join(HERE,'shot163_mal.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot163: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
