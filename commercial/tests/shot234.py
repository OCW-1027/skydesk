# 3.143.0 D3 자사기 위치 — 서버 adsb(가상 ADS-B, 바깥 접속 없음) · 실시간 운항 화면 표 · 그림, PC · 휴대폰
import asyncio,json,os,re,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8853;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
bad=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:300]))
    if not c:bad.append(m)
async def main():
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_ADSB_FAKE='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        st,j,_=call('GET','adsb?c=KAL1',None,None);chk(st in (401,403),'로그인 안 하면 거절',[st,j])
        st,j,_=call('GET','adsb?q=HL8001',None,ck);chk(st==400,'등록부호만으로는 조회하지 않음(편명만)',[st,j])
        st,j,_=call('GET','adsb?c='+','.join(f'KAL{i}' for i in range(1,42)),None,ck);chk(st==400,'41편은 거절',[st,j])
        st,j,_=call('GET','adsb?c=KAL1,bad!!,HL8002,AAR102,kal1',None,ck);chk(st==200 and [a['q'] for a in j.get('ac',[])]==['KAL1','AAR102'] and j.get('src','').startswith('fake'),'편명 2건(틀린 값 · 등록부호 · 겹침은 버림) · 출처 표시',j)
        chk(all(('none' in a) or (a.get('cs')==a['q'] and a.get('r')) for a in j['ac']),'받은 위치는 편명이 맞고 실제 등록부호 포함',j)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h})
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on && typeof go==='function'",timeout=180000)
                # 로컬 로그인 뒤 위치 화면의 시계만 고정. 브라우저 타이머는 계속 실행.
                await A.clock.set_fixed_time(1797908400)  # 2026-12-22 03:00 UTC
                await A.evaluate("go('live')")
                with_response = lambda r: r.url.startswith(U+'api/g/adsb?')
                async with A.expect_response(with_response) as reply:
                    await A.click('#lvPosGo')
                assert (await reply.value).ok
                await A.wait_for_function("window.__ADS?.at && !__ADS.busy && document.querySelectorAll('#lvPosTbl tr').length>1",timeout=20000)
                t=await A.inner_text('#lvPosTbl');m=await A.inner_text('#lvPosMsg')
                chk(await A.evaluate("!!document.querySelector('#lvPosMap svg g[transform]')"),f'{dv}: 위치 그림(비행기)')
                chk('수신 중' in t and '편 수신' in m and '자료 fake' in m,f'{dv}: 표 · 수신 편수 · 자료원',(t[:200],m))
                await A.fill('#lvPosQ','KE001, ZZ9, OZ102');await A.press('#lvPosQ','Enter');await A.wait_for_function("document.getElementById('lvPosTbl').innerText.includes('KE001')",timeout=20000)
                t=await A.inner_text('#lvPosTbl');chk('직접 찾기' in t and 'ZZ9' in t and '찾을 값 없음' in t,f'{dv}: 편명으로 찾기(모르는 항공사 코드는 알림)',t[-300:])
                z0=await A.evaluate("__ADS.cur.L1-__ADS.cur.L0");await A.click('[data-adsz=in]');await A.wait_for_timeout(150);await A.click('[data-adsz=in]');await A.wait_for_timeout(150);z1=await A.evaluate("__ADS.cur.L1-__ADS.cur.L0")
                chk(z1<z0*0.5,f'{dv}: + 단추로 확대',[z0,z1])
                if dv=='PC':
                    bb=await A.evaluate("(()=>{const r=document.querySelector('#lvPosMap svg').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
                    await A.mouse.move(*bb);await A.mouse.wheel(0,-400);await A.wait_for_timeout(200);z2=await A.evaluate("__ADS.cur.L1-__ADS.cur.L0");chk(z2<z1,'PC: 휠 확대',[z1,z2]);await A.screenshot(path='/tmp/shot234z.png')
                    c0=await A.evaluate("__ADS.vb.cx");await A.mouse.down();await A.mouse.move(bb[0]+150,bb[1]);await A.mouse.up();await A.wait_for_timeout(150);c1=await A.evaluate("__ADS.vb.cx");chk(c1<c0,'PC: 끌어서 이동',[c0,c1])
                    await A.click('[data-adsv=w]');await A.wait_for_timeout(150);chk(await A.evaluate("!__ADS.vb && __ADS.cur.L1-__ADS.cur.L0>=359"),'PC: 세계 지도 단추로 처음 범위')
                    # 3.145.1: Flightradar24 402 → 원인 안내 · 자동 갱신만 10분 쉼
                    hits=[]
                    async def r402(route):
                        hits.append(1);await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"lim":1,"paid":1,"issues":["fr402"],"err":"x"}')
                    await A.route('**/api/g/adsb?*',r402)
                    await A.click('#lvPosGo');await A.wait_for_function("/402/.test(document.getElementById('lvPosMsg').textContent)",timeout=10000)
                    m2=await A.inner_text('#lvPosMsg');chk('Flightradar24 결제 상태' in m2 and '10분 뒤' in m2 and '무료 자료원의 사용 한도' not in m2,'PC: Flightradar24 402 → 결제 확인 안내(무료 한도 문구 아님) · 자동 갱신 10분 쉼 안내',m2)
                    n1=len(hits);await A.evaluate("__adsAuto()");await A.wait_for_timeout(400);chk(len(hits)==n1,'PC: 402 뒤 자동 갱신은 요청하지 않음',[n1,len(hits)])
                    await A.click('#lvPosGo');await A.wait_for_timeout(600);chk(len(hits)==n1+1,'PC: 직접 「위치 불러오기」는 그대로 요청',[n1,len(hits)])
                    await A.unroute('**/api/g/adsb?*');await A.click('#lvPosGo');await A.wait_for_function("/편 수신/.test(document.getElementById('lvPosMsg').textContent)",timeout=15000)
                    chk(await A.evaluate("!(__ADS.hold>Date.now())"),'PC: 정상 응답이 오면 자동 갱신 쉼 해제')
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv}: 가로 넘침 없음',sw)
                chk('속도 · 방향으로 계산' in await A.inner_text('#lvPosMap'),f'{dv}: 받는 사이 계산 위치 안내')
                if dv=='PC':   # 3.195.0 adsb.lol 키: 서버가 알려 준 간격 동안 자동 갱신 쉼, 직접 누르면 조회
                    h2=[]
                    async def rttl(r):h2.append(1);await r.fulfill(json={'ok':True,'src':'adsb.lol (ODbL)','ttl':300,'t':0,'ac':[]})
                    await A.route('**/api/g/adsb?*',rttl);await A.click('#lvPosGo');await A.wait_for_timeout(600);await A.evaluate('__adsAuto()');await A.wait_for_timeout(600)
                    chk(len(h2)==1,'PC: 간격 동안 자동 갱신 쉼',h2);await A.click('#lvPosGo');await A.wait_for_timeout(600);chk(len(h2)==2,'PC: 직접 불러오기는 조회',h2);await A.unroute('**/api/g/adsb?*')
                if dv=='PC':   # 3.199.1 실제 시각으로 고름: 지연되어 비행 중 · 아직 출발 전 · 이미 도착
                    v=await A.evaluate('''async()=>{const now=Math.floor(Date.now()/60000),LV=window.__tw.LV,{adsAir:__adsAir,genLegs:genLegsT,lvCfg}=window.__adsT,c0=lvCfg(),s0=[c0.src,c0.mode],lvModeT=x=>{if(x===1){c0.src=c0.src==='off'?'demo':c0.src;c0.mode=1;}else{[c0.src,c0.mode]=s0;}return 0;},L0=__adsAir(),L=L0.filter(l=>!l.ovr).slice(0,3),old=LV.recs,m0=lvModeT(1);
                      LV.recs={};const all=genLegsT(now-1440,now+60).filter(l=>!l.cnl&&l.kind!=='F'),late=all.filter(l=>l.arr0<now-200&&l.arr0>now-400)[0];
                      LV.recs[L[0].id]={id:L[0].id,std:L[0].pD,sta:L[0].pA,atd:null,etd:now+30,st:'DLY'};LV.recs[L[1].id]={id:L[1].id,std:L[1].pD,sta:L[1].pA,atd:L[1].pD,ata:now-2,st:'ARR'};
                      if(late)LV.recs[late.id]={id:late.id,std:late.dep0,sta:late.arr0,atd:late.dep0+300,eta:now+20,st:'DEP'};
                      const I=__adsAir().map(l=>l.id),r=[I.includes(L[0].id),I.includes(L[1].id),I.includes(L[2].id),!!late,late&&I.includes(late.id)];LV.recs=old;lvModeT(m0);
                      let mx=0;for(let t=0;t<1440;t+=10){const x=now+t;mx=Math.max(mx,genLegsT(x-1440,x+60).filter(l=>!l.cnl&&l.kind!=='F'&&l.dep<=x&&l.arr>=x).length);}return [r,mx,L0.length];}''')
                    chk(v[0]==[False,False,True,True,True],'PC: 출발 전 · 도착한 편은 빼고, 늦어져 비행 중인 편은 넣음',v);print('     하루 가운데 동시에 비행 중인 최대 편수',v[1])
                    o=[]
                    async def rovr(r):
                        q=re.search(r'c=([^&]+)',r.request.url).group(1).replace('%2C',',').split(',');o.append(q);await r.fulfill(json={'ok':True,'src':'adsb.lol (ODbL)','t':0,'ac':[{'q':x,'k':'c','none':1} if i%2 else {'q':x,'k':'c','cs':x,'r':'HL8000','lat':35,'lon':129,'alt':30000,'gnd':0,'gs':440,'trk':90,'seen':3} for i,x in enumerate(q)]})
                    await A.route('**/api/g/adsb?*',rovr);await A.click('#lvPosGo');await A.wait_for_timeout(700);m3=await A.inner_text('#lvPosMsg');t3=await A.inner_text('#lvPosTbl');n=await A.evaluate("__adsT.adsAir().length");await A.unroute('**/api/g/adsb?*')
                    chk(len(o)==1 and len(o[0])<=40 and '예상 위치로 표시' in m3 and '바다 위' in m3,'PC: 한 번에 조회 · 수신되지 않은 이유 안내',[len(o),n,m3])
                if dv=='PC':await A.evaluate("document.getElementById('lvPos').scrollIntoView()");await A.screenshot(path='/tmp/shot234.png')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot234:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
