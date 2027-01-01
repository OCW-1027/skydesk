# 3.48.0 월간 편성(바차트 → 페어링 → 가상 승무원 → 자동 배정 → 작성 중 저장 → 확정) · 편성 필요(바차트 시각 변경 · 부정기 추가 → 페어링 생성 · 자동 배정) · Cloudflare 저장 한도 표시 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8833;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),**({'SD_COMPANY':'local-test'} if os.environ.get('S163_LIVE') else {})),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        if os.environ.get('S163_LIVE'):   # 3.193.0 바차트 서버 저장을 켠 회사에서 같은 시험
            call('POST','admin/bc/on',{},cka);x=call('POST','admin/bc/live',{'on':True,'empty':True},cka);chk(x[0]==200 and x[1]['live'],'바차트 서버 저장 켬',x[:2])

        async def busy(pg,t=240000):
            await pg.wait_for_timeout(300);await pg.wait_for_function("!document.querySelector('#cwMain .cwbusy')",timeout=t)
        async def poWait(P,PO,n,ms=20000):   # W512-06: 자동 비교 요청이 나갈 때까지(최대 20초) 기다린 뒤 응답 · 화면 반영까지
            t=0
            while len(PO)<n and t<ms: await P.wait_for_timeout(250);t+=250
            await idle(P)
        async def idle(P):   # W490-10: 서버 요청이 모두 끝나고 화면이 그려질 때까지(고정 대기 대신)
            await P.wait_for_timeout(300);await P.wait_for_function("!(window.__gApiN>0) && !/불러오는 중|맞춰 보는 중|비교하는 중/.test((document.getElementById('cwMain')||{}).innerText||'')",timeout=60000);await P.wait_for_timeout(400)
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
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                if os.environ.get('S163_LIVE'):await pg.evaluate("()=>{const f=__cwT.cwAlScan;__cwT.cwAlScan=q=>f(q,1);const g=grpTouch;window.grpTouch=()=>{g();const e=window.__bcEditT;__tw.f().dirty();window.__bcEditT=e;};const h=__cwT.cwAlT;__cwT.cwAlT=v=>{if(v!=null)window.__bcl.BCL.cmpT=v;return h(v);};}")   # 켜진 회사: 비교는 일감을 만들어(다시 맞춰 보기) 실행
                await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick,'+sel+' .gwnav button')].filter(x=>x.offsetParent).filter(x=>{const w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let n,tops=[];while(n=w.nextNode()){if(!n.nodeValue.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const q of r.getClientRects())tops.push(q.top);}return tops.length&&Math.max(...tops)-Math.min(...tops)>6;}).map(x=>x.textContent.trim());return {sw,iw,wrap:bt}}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'crw');await A.wait_for_selector('#cwSide [data-v="mo"]',timeout=30000)
            r=await A.evaluate("[...document.querySelectorAll('#cwSide .gwnav button span')].map(x=>x.textContent)");chk(r[:6]==['월간 작업 현황','월간 편성','스케줄 계획','페어링','확정 스케줄','편성 필요'] and '시연 모드' not in r,'메뉴: 월간 작업 현황 → 계획 → 확정 · 변경 순서(3.203.0)',r)
            await A.click('#cwSide [data-v="mo"]');await A.wait_for_selector('.cwbudget',timeout=20000);await A.evaluate("(()=>{__CW.moYm=Date.UTC(2027,0,1)-9*3600000;__cwLoad()})()") if '2027년 1월' not in await A.inner_text('#cwMain .cwrange b') else None;await A.wait_for_timeout(1500);await A.wait_for_selector('.cwbudget')
            t=await A.inner_text('#cwMain');chk('2027년 1월' in t and '오늘 저장 사용량' in t and await A.evaluate("document.querySelector('[data-cw=mosc][data-v=KWJ]').getAttribute('aria-pressed')")=='true','월간 편성: 2027년 1월 · 저장 한도 표시 · 범위 기본 = 광주(가장 작은 기지)',t[:300])
            await layout(A,'월간 편성 PC','#pCrw');await A.click('[data-cw="mogen"]');await A.wait_for_selector('[data-cw="moput"]',timeout=120000)
            t=await A.inner_text('#cwMain');n=int(re.search(r'서버에 등록\(([\d,]+)줄\)',t).group(1).replace(',',''));chk('새로 등록할 로테이션' in t and n>50 and '예상 저장 약' in t and '오늘 남은 한도' in t,f'① 페어링 미리 보기: 광주 기지 {n}줄 · 예상 저장 행 · 남은 한도',t[t.find('①'):t.find('②')][:400])
            await A.screenshot(path=os.path.join(HERE,'shot163_gen.png'),full_page=True)
            await A.click('[data-cw="moput"]');q=await cfm(A);await busy(A);M=month();chk('예상 저장 약' in q and M['bc']>40 and M['budget']['used']>=n*3,f'등록: 확인 창에 예상 저장 행 · 서버 페어링 {M["bc"]}개 · 오늘 사용 {M["budget"]["used"]}행',[q[:120],M['bc'],M['budget']])
            await A.click('[data-cw="mogen"]');await A.wait_for_selector('.cwmtbl',timeout=120000);t=await A.inner_text('#cwMain');chk('새로 등록할 페어링이 없습니다' in t or '새로 등록할 로테이션 0개' in t,'다시 미리 보기: 이미 등록된 로테이션은 건너뜀',t[t.find('①'):t.find('②')][:300])
            # W480-06: 등록이 끊겨 로테이션 일부만 있으면 빠진 근무만 이어서 등록(광주는 당일 로테이션뿐이라 2일짜리 시험 로테이션을 끼워 넣음)
            zr=await A.evaluate("""()=>{const og=CREWA.pairGen;window.__pg0=og;CREWA.pairGen=function(L,c,o){const R=og.apply(this,arguments);if(!o||o.covered)return R;const r0=R.find(r=>r.base==='KWJ'&&r.duties.length===1);if(!r0)return R;
              const sh=(d,n)=>Object.assign({},d,{code:'ZZ-0120/'+n,s:d.s+n*864e5,e:d.e+n*864e5,legs:d.legs.map(l=>Object.assign({},l,{k:'ZZ'+n+l.k,fl:'ZZ'+n,dep:l.dep+n*864e5,arr:l.arr+n*864e5}))});
              const Z=Object.assign({},r0,{code:'ZZ-0120',duties:[sh(r0.duties[0],1),sh(r0.duties[0],2)]});window.__ZZ=Z;return R.concat([Z]);};return 1;}""")
            await A.evaluate("__CW.moGen=null;__cwDraw()");await A.click('[data-cw="mogen"]');await A.wait_for_selector('.cwmtbl',timeout=120000);rows=await A.evaluate("__cwT.cwRowsOf(window.__ZZ)")
            st,zp,_=call('POST','crew/pairs',{'rows':rows[:1]},cka);await A.evaluate("__CW.moGen=null;__cwDraw()");await A.click('[data-cw="mogen"]');await A.wait_for_selector('.cwmtbl',timeout=120000);t=await A.inner_text('#cwMain')
            chk(st==200 and '등록이 중간에 끊긴 로테이션 1개' in t and '빠진 근무 1개만' in t and '서버에 등록(1줄)' in t,'W480-06 다시 미리 보기: ZZ-0120/1만 있으면 /2만 이어서 등록(1줄)',[st,t[t.find('①'):t.find('②')][:400]])
            await A.click('[data-cw="moput"]');await cfm(A);await busy(A);st,zz,_=call('GET','crew/pairs?lite=1&from=%d&to=%d'%(1798729200000,1801407600000),None,cka);Z=[x for x in zz['rows'] if x.get('rot')=='ZZ-0120']
            chk(sorted(x['code'] for x in Z)==['ZZ-0120/1','ZZ-0120/2'],'빠진 /2 등록됨 · 같은 로테이션 번호',[x['code'] for x in Z])
            for x in Z: call('POST','crew/pairs/%s/del'%x['id'],{'all':1},cka)
            await A.evaluate("CREWA.pairGen=window.__pg0;__CW.moGen=null;__cwDraw()");await A.click('[data-cw="mogen"]');await A.wait_for_selector('.cwmtbl',timeout=120000)
            r=await A.evaluate("[...document.querySelectorAll('.cwmtbl tbody tr')].map(x=>x.innerText.replace(/\\s+/g,' '))");chk(len(r)>=4 and all(x.startswith('KWJ') for x in r),'② 필요 인원: 광주 기지 자리별',r)
            await A.click('[data-cw="mofill"]');await cfm(A);await busy(A);await A.wait_for_selector('.cwbudget');st,pl,_=call('GET','crew/pool',None,cka);npool=sum(x['n'] for x in pl['rows'] if x['pool'])
            chk(npool>20,f'가상 승무원 채우기: {npool}명',pl['rows'][:3])
            t=await A.inner_text('#cwMain');chk('필요' in t and '명부' in t and '부족 0명' in t and '가상' in t,'명부 맞추기 요약: 채운 뒤 부족 0명 · 묶음별 가상 인원 칸',t[t.find('②'):t.find('③')][:300])
            st,j,_=call('GET','sync?ev=0&cv=x',None,cka);chk(not any(u['id'].startswith('vc') for u in j.get('users',[])),'가상 승무원은 메신저 · 조직도 목록에 없음')
            await A.click('[data-cw="morun"]');await A.wait_for_selector('[data-cw="mosave"],[data-cw="morunx"]',timeout=240000);t=await A.inner_text('#cwMain');fill=float(re.search(r'충원율 ([\d.]+)%',t).group(1));nrow=int(re.search(r'작성 중으로 저장\(([\d,]+)줄\)',t).group(1).replace(',',''))
            chk(fill>=95 and nrow>100,f'③ 자동 배정 미리 보기: 충원율 {fill}% · {nrow}줄',t[t.find('③'):t.find('④')][:400]);await layout(A,'자동 배정 결과 PC','#pCrw');await A.evaluate("document.querySelector('.cwmtbl').scrollIntoView()");await A.screenshot(path=os.path.join(HERE,'shot163_run.png'))
            await A.click('[data-cw="mosave"]');await cfm(A);await busy(A);M=month();chk(M['plan']>=nrow*0.98,f'작성 중으로 저장: 서버 재점검 통과 {M["plan"]}줄',M)
            await A.click('[data-cw="mopub"]');q=await cfm(A);await A.wait_for_timeout(2500);M=month();chk('확정(발행)' in q and M['st']=='pub' and M['plan']==0 and M['pub']>=nrow*0.98,'④ 월간 확정: 작성 중 → 확정 · 달 상태 확정',[q[:80],M['st'],M['plan'],M['pub']])
            # 3.105.0 스케줄 계획 「미배정 자동 배정」 → 그 달 월간 편성 ③ 미리 보기 바로 실행 · 회사 기준 예외 선택
            await A.evaluate("__CW.view='bd';__CW.d0=Date.UTC(2027,0,10)-9*3600000;__CW.days=7;__cwLoad()");await A.wait_for_selector('[data-cw="bdauto"]',timeout=30000)
            await A.click('[data-cw="bdauto"]');await A.wait_for_selector('[data-cw="mosave"],[data-cw="morunx"]',timeout=240000);t=await A.inner_text('#cwMain')
            chk(await A.evaluate("__CW.moYm===Date.UTC(2027,0,1)-9*3600000&&__CW.view==='mo'&&__CW.moScope==='ALL'") and '가능한 승무원으로 채우기' in t and await A.evaluate("document.querySelector('[data-cw=morlx][data-v=\"1\"]').getAttribute('aria-pressed')")=='true','스케줄 계획 「미배정 자동 배정」: 그 달(2027-01) 월간 편성 자동 배정 미리 보기가 바로 열림 · 남는 자리는 가능한 승무원으로(기본)',t[t.find('③'):t.find('④')][:300])
            await A.click('[data-cw="morunx"]')
            await A.evaluate("__CW.view='bd';__CW.d0=Date.UTC(2027,0,10)-9*3600000;__CW.days=7;__cwLoad()");await A.wait_for_selector('[data-cw="bdmatch"]',timeout=30000)
            await A.click('[data-cw="bdmatch"]');await A.wait_for_selector('[data-cw="momatch"]',timeout=240000);t=await A.inner_text('#cwMain')
            chk(await A.evaluate("__CW.view==='mo'&&__CW.moScope==='ALL'&&!!__CW.moGen") and '명부 맞추기' in t and '필요' in t,'스케줄 계획 「명부 맞추기」: 월간 편성 ② 필요 인원 대 명부(전체 기지)와 단추가 바로 보임',t[t.find('②'):t.find('③')][:300])
            await A.evaluate("__CW.moScope='KWJ';__CW.moGen=null;__CW.moOut=null")
            # W542-01 · 04 · 05 · 10: 서버 응답을 가로채 가짜 자료로 확인(서버 자료는 변경하지 않음)
            HH=3600000
            def day(n): return int(time.mktime((2027,1,n,0,0,0,0,0,0))*0) + (__import__('calendar').timegm((2027,1,n,0,0,0))*1000) - 9*HH
            def pr(i,rot,n,fill):
                b=day(n);return {'id':i,'rot':rot,'code':i,'kind':'flt','s':b+6*HH,'e':b+12*HH,'base':'KWJ','need':{'CAP':1,'FO':1},'fill':fill,'acType':'B738','ft':2*HH,'rk':'KWJ-CJU','cat':'S','comp':'','restCls':0,'ccExtra':0,'legs':[{'dep':b+7*HH,'arr':b+8*HH,'from':'KWJ','to':'CJU','k':i+'a','fl':'Z1','dh':0},{'dep':b+9*HH,'arr':b+10*HH,'from':'CJU','to':'KWJ','k':i+'b','fl':'Z2','dh':0}]}
            CREW=[{'uid':u,'nm':u,'job':'fc','rank':r,'base':'KWJ','types':['B738'],'on':1,'cap':0,'away':[]} for u,r in [('zc1','CAP'),('zc2','CAP'),('zf1','FO'),('zf2','FO')]]
            FK={'pairs':[],'trim':[],'fail':0,'made':0}
            async def fake(route):
                u=urllib.parse.urlparse(route.request.url);pth=u.path.split('/api/g/',1)[-1];q=urllib.parse.parse_qs(u.query);m=route.request.method
                J=lambda o:route.fulfill(status=200,content_type='application/json',body=json.dumps(dict(ok=True,**o)))
                if pth=='crew/pairs' and 'lite' in q:
                    f=int(q['from'][0]);t=int(q['to'][0]);return await J({'rows':[] if q.get('after',[''])[0] else [x for x in FK['pairs'] if f<=x['s']<t],'next':''})
                if pth=='crew/people':return await J({'rows':CREW})
                if pth=='crew/hist':return await J({'rows':[]})
                if pth=='crew/duties':return await J({'rows':[],'next':''})
                if pth=='crew/pool/trim':
                    b=json.loads(route.request.post_data or '{}');FK['trim'].append([r['n'] for r in b['rows']])
                    if FK['fail']:return await route.fulfill(status=400,content_type='application/json',body=json.dumps({'ok':False,'err':'시험 실패'}))
                    n=min(400,sum(r['n'] for r in b['rows']));return await J({'n':n,'got':[n if k==0 else 0 for k in range(len(b['rows']))]})
                if pth=='crew/pool' and m=='POST':FK['made']+=1;return await J({'n':1})
                if pth=='crew/pool' and m=='GET' and FK.get('poolFail'):return await route.fulfill(status=500,content_type='application/json',body=json.dumps({'ok':False,'err':'조회 실패'}))
                return await route.continue_()
            await A.route(re.compile(r'.*/api/g/crew/.*'),fake)
            async def run1(pairs):
                FK['pairs']=pairs;return await A.evaluate(f"""async()=>{{__CW.view='mo';__CW.moYm={day(1)};__CW.moScope='KWJ';__CW.moRelax=1;__CW.moPrev=0;__CW.moOut=null;await __cwT.cwMoRun();const O=__CW.moOut||{{}};return {{n:(O.rows||[]).length,pairs:[...new Set((O.rows||[]).map(r=>r.pair))].join(",")}};}}""")
            ra=await run1([pr('ZP1','ZR',12,{'CAP':[1,0],'FO':[1,0]}),pr('ZP2','ZR',13,{})]);rb=await run1([pr('ZP1','ZR',12,{}),pr('ZP2','ZR',13,{'CAP':[1,0],'FO':[1,0]})])
            chk(ra=={'n':2,'pairs':'ZP2'} and rb=={'n':2,'pairs':'ZP1'},'W542-01 두 근무 로테이션: 앞 근무가 차 있으면 뒤 근무 2자리만, 뒤가 차 있으면 앞 근무 2자리만',[ra,rb])
            # W545-01 · 02: 광주 → 제주(앞 근무 찬 상태) · 제주 → 광주(빈) — 제주에서 사람을 변경하지 않고 「이동 확인 필요」, 충원율은 근무 × 자리 기준 50%
            def pr1(i,n,a,b,fill):
                x=pr(i,'ZM',n,fill);x['legs']=[dict(x['legs'][0],**{'from':a,'to':b})];x['e']=x['s']+4*HH;return x
            await run1([pr1('ZM1',14,'KWJ','CJU',{'CAP':[1,0],'FO':[1,0]}),pr1('ZM2',15,'CJU','KWJ',{})])
            r45=await A.evaluate("()=>({n:__CW.moOut.rows.length,t:document.querySelector('#cwMain').innerText})")
            pc=await A.evaluate("[__cwT.cwPct(2,17959),__cwT.cwPct(3,17959),__cwT.cwPct(0,10),__cwT.cwPct(1,2),__cwT.cwPct(8,10),__cwT.cwPct(9,10)]")
            # W547-01: 1월 31일 나리타행 + 2월 2일 복귀(한 로테이션, 자격자 없음) — 그 달 전체는 1월 근무만 0/2줄
            def prx(i,n,a,b2):
                x=pr(i,'ZX',n,{});x['acType']='A333';x['legs']=[dict(x['legs'][0],**{'from':a,'to':b2})];x['e']=x['s']+4*HH;return x
            await run1([prx('ZX1',31,'KWJ','NRT'),prx('ZX2',33,'NRT','KWJ')])
            tx=await A.inner_text('#cwMain');mt=await A.evaluate("[__CW.moOut.mTot,__CW.moOut.mFill]")
            chk(mt==[2,0] and '그 달 전체 0.0%(0 / 2줄)' in tx and '-' not in tx[tx.find('그 달 전체'):][:20],'W547-01 달을 넘는 로테이션(1/31 → 2/2) — 그 달 전체는 1월 근무 0/2줄 0.0%(음수 아님)',[mt,tx[tx.find('충원율'):][:200]])
            await run1([pr1('ZM1',14,'KWJ','CJU',{'CAP':[1,0],'FO':[1,0]}),pr1('ZM2',15,'CJU','KWJ',{})])
            chk(pc==['99.9%','99.9%','100%','50.0%','20.0%','10.0%'] and '그 달 전체' in r45['t'],'W546-03 · 04 빈 자리가 있으면 100.0%로 올리지 않음(17,957/17,959 → 99.9%) · 그 달 전체 충원율 함께',[pc,r45['t'][r45['t'].find('충원율'):][:160]])
            chk(r45['n']==0 and '이동 확인 필요 2자리' in r45['t'] and '충원율 50.0%' in r45['t'] and '-' not in r45['t'].split('충원율')[1][:8],'W545-01 · 02 제주 출발 근무만 비면 다른 사람에게 주지 않고 「이동 확인 필요 2자리」 · 충원율 50.0%(음수 아님)',[r45['n'],r45['t'][r45['t'].find('③'):][:300]])
            SET="__CW.moGen={sz:[{job:'cc',pos:'CC',base:'KWJ',fleet:'*',need:2}],rows:[],fresh:[],legs:[],resume:[],sel:[],skip:[],SB:[],part:0,ms:0,scope:'KWJ',lo:__CW.moYm,sig:''};__CW.moPool=[{job:'cc',rank:'CC',base:'KWJ',types:'[]',pool:1,n:403}];__CW.moOut={rows:[{pair:'x',pos:'CC',uid:'gone'}],asg:[],open:[]};"
            async def match():
                await A.evaluate("()=>{const t=document.querySelector('#toastBox .nt');if(t)t.textContent='';window.__pm=__cwT.cwMoMatch();}");await cfm(A);await A.evaluate("()=>window.__pm");await A.wait_for_timeout(300)
                return await A.evaluate("({clr:__CW.moOut===null,t:(document.querySelector('#toastBox .nt')||{}).textContent||''})")
            await A.evaluate(SET);m1=await match();t1=FK['trim'][:]
            FK['trim']=[];FK['fail']=1;await A.evaluate(SET);m2=await match();FK['fail']=0
            chk(t1==[[400],[1]] and m1['clr'] and '정리했습니다' in m1['t'],'W542-04 · 05 명부 맞추기: 남는 401명을 400 + 1로 나눠 정리 · 앞서 계산한 ③ 자동 배정 결과는 지움',[t1,m1])
            chk('멈췄습니다' in m2['t'] and '정리했습니다.' not in m2['t'],'W542-05 정리가 실패하면 완료 안내 없이 멈춘 곳을 알림',m2)
            FK['trim']=[];FK['made']=0
            r10=await A.evaluate("async()=>{__CW.moGen={sz:[{job:'cc',pos:'CC',base:'KWJ',fleet:'*',need:2}],rows:[],fresh:[],legs:[],resume:[],sel:[],skip:[],SB:[],part:0,ms:0,scope:'KWJ',lo:__CW.moYm,sig:''};__CW.moPool=null;__CW.moPoolErr='조회 실패';await __cwT.cwMoFill(1);const t1=(document.querySelector('#toastBox .nt')||{}).textContent||'';await __cwT.cwMoMatch();return t1;}")
            chk(FK['made']==0 and FK['trim']==[] and '불러오지 못해' in r10,'W542-10 명부 조회 실패는 0명으로 보지 않음 — 가상 승무원 추가 · 정리 막음',[FK['made'],FK['trim'],r10])
            r5=await A.evaluate("()=>{__CW.view='mo';__CW.moGen={sz:[{job:'cc',pos:'CC',base:'KWJ',fleet:'*',need:2}],rows:[],fresh:[],legs:[],resume:[],sel:[],skip:[],SB:[],part:0,ms:0,scope:'KWJ',lo:__CW.moYm,sig:''};__CW.moPool=null;__CW.moPoolErr='조회 실패';__cwDraw();const t=document.getElementById('cwMain').innerText;return {t:t.slice(t.indexOf('②'),t.indexOf('③')),btn:!!document.querySelector('[data-cw=momatch]'),fill:!!document.querySelector('[data-cw=mofill]'),re:!!document.querySelector('[data-cw=mopoolre]')};}")
            chk('확인 안 됨' in r5['t'] and '부족' not in r5['t'] and '명부 0명' not in r5['t'] and not r5['btn'] and not r5['fill'] and r5['re'],'W543-05 명부 조회 실패: 필요 인원만 · 명부 「확인 안 됨」 · 맞추기 · 채우기 단추 없음 · 다시 불러오기',r5)
            await A.unroute(re.compile(r'.*/api/g/crew/.*'));await A.evaluate("async()=>{__CW.moGen=null;__CW.moOut=null;__CW.moScope='KWJ';}")
            # 확정 스케줄: 수천 명 대비 — 60명씩 쪽 나눔 · 이름 검색 · 근무 있는 사람만
            await A.evaluate("__CW.view='pb';__CW.d0=Date.UTC(2027,0,10)-9*3600000;__CW.days=7;__CW.bdPg=0;__CW.bdQ='';__CW.bdOnly=false;__cwLoad()");await A.wait_for_selector('.cwboard',timeout=30000)
            r=await A.evaluate("({tot:+document.querySelector('.cwhd .cwnm').textContent.replace(/[^0-9]/g,''),rows:document.querySelectorAll('.cwboard .cwgr:not(.cwhd)').length,pg:!!document.querySelector('.cwpager'),cells:document.querySelectorAll('.cwboard .cwcell').length})")
            chk(r['rows']==min(60,r['tot']) and r['pg']==(r['tot']>60) and r['cells']>0,f'확정 스케줄: {r["tot"]}명 중 한 쪽 {r["rows"]}명 · 쪽 넘김 {"있음" if r["pg"] else "없음(60명 이하)"}',r)
            if r['pg']:
                await A.click('.cwpager [data-cw="bdpg"][data-v="1"]');t=await A.inner_text('.cwpager');chk('2 /' in t,'다음 쪽으로 넘김',t)
            await A.click('[data-cw="bdonly"]');r2=await A.evaluate("+document.querySelector('.cwhd .cwnm').textContent.replace(/[^0-9]/g,'')");chk(0<r2<=r['tot'],f'근무 있는 사람만: {r2}명',[r2,r['tot']])
            nm=await A.evaluate("document.querySelector('.cwboard .cwgr:not(.cwhd) .cwnm b').textContent");await A.fill('#cwBdQ',nm);await A.press('#cwBdQ','Enter');await A.wait_for_timeout(300)
            r3=await A.evaluate("[...document.querySelectorAll('.cwboard .cwgr:not(.cwhd) .cwnm b')].map(x=>x.textContent)");chk(r3 and all(nm in x for x in r3),f'이름 검색: {nm}',r3[:5])
            await layout(A,'확정 스케줄 PC','#pCrw');await A.click('[data-cw="bdqx"]');await A.click('[data-cw="bdonly"]')
            # 쪽 넘김 화면: 보기용 사람 130명을 화면 자료에만 더해 봄(서버 저장 없음)
            await A.evaluate("__CW.people=__CW.people.concat([...Array(130)].map((_,i)=>({uid:'zz'+i,nm:'시험'+String(i).padStart(3,'0'),job:'cc',base:'KWJ',rank:'CC',on:1})));__CW.bdPg=0;__cwDraw()")
            r=await A.evaluate("({rows:document.querySelectorAll('.cwboard .cwgr:not(.cwhd)').length,t:(document.querySelector('.cwpager')||{}).innerText||''})");chk(r['rows']==60 and '1 / 3쪽' in r['t'],'170명: 60명씩 3쪽',r)
            await A.click('.cwpager [data-cw="bdpg"][data-v="1"]');await A.click('.cwpager [data-cw="bdpg"][data-v="1"]');r=await A.evaluate("({rows:document.querySelectorAll('.cwboard .cwgr:not(.cwhd)').length,t:document.querySelector('.cwpager').innerText})");chk(r['rows']==52 and '3 / 3쪽' in r['t'] and '121–172' in r['t'],'마지막 쪽: 52명(3.51.0 시연 승무원 2명 추가)',r)
            await layout(A,'확정 스케줄 쪽 넘김 PC','#pCrw');await A.evaluate("__CW.people=null")
            # 바차트 변경: 광주 편 50분 지연 + 부정기 왕복 추가
            info=await A.evaluate("""()=>{const a=dnum('2027-01-10')*1440,L=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl);const l=L[0];DB.inst[l.id]=Object.assign(DB.inst[l.id]||{},{dt:50});
              DB.pats.push({id:'PX1',sn:'*',fn:'TW9901',fr:'KWJ',to:'CJU',dep:600,arr:655,dow:'1234567',ty:'NB',ef:'2027-01-12',et:'2027-01-12',src:'P',kind:'C'},{id:'PX2',sn:'*',fn:'TW9902',fr:'CJU',to:'KWJ',dep:735,arr:790,dow:'1234567',ty:'NB',ef:'2027-01-12',et:'2027-01-12',src:'P',kind:'C'});if(typeof grpTouch==='function')grpTouch();return l.id;}""")
            await A.click('#cwSide [data-v="al"]');await A.wait_for_timeout(2000);t0=await A.inner_text('#cwMain');chk('처리할 변경이 없습니다' in t0 or os.environ.get('S163_LIVE'),'편성 필요를 열기만 해서는 바차트와 맞춰 보지 않음(오래된 기기 자료로 알림이 바뀌지 않게)',t0[:200]);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_selector('.cwal',timeout=60000);t=await A.inner_text('#cwMain');side=await A.inner_text('#cwSide')
            chk('시각 변경' in t and '+50분' in t and 'TW9901' in t and '부정기' in t and '배정된 승무원' in t and 'TW9902' not in t,f'편성 필요: 바차트 지연({info}) +50분 · 부정기 추가 감지(광주 몫만 — TW9902는 대구 승무원 로테이션 몫이라 광주 편성에 안 들어옴)',t[:500])
            st,al,_=call('GET','crew/alerts',None,cka);chk(sorted(x['kind'] for x in al['rows'])==['add','time'],'서버 알림 2건(시각 변경 · 추가편)',[x['kind'] for x in al['rows']])
            await layout(A,'편성 필요 PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot163_al.png'),full_page=True)
            await A.click('[data-cw="aladd"]');await cfm(A);await A.wait_for_timeout(6000);await A.wait_for_selector('.cwal',timeout=30000)
            st,al2,_=call('GET','crew/alerts',None,cka);st,ps,_=call('GET','crew/pairs?from=%d&to=%d'%(1799587800000,1799760600000),None,cka);px=[x for x in ps['rows'] if 'TW9901' in x['code']]
            nt=await A.evaluate("(document.getElementById('notice')||document.body).innerText")
            chk(px and len(px[0]['crew'])>=2 and all(c['st']=='plan' for c in px[0]['crew']) and [l['fl'] for l in px[0]['legs']]==['TW9901','TW9902'] and (len(al2['rows'])==1 if len(px[0]['crew'])>=sum(px[0]['need'].values()) else any(x['kind']=='add' and 'TW9901' in x['k'] for x in al2['rows'])),'추가편 → 왕복 페어링 생성(TW9901 · TW9902) · 자동 배정(작성 중) · W490-02 빈 자리가 남으면 알림 유지(다 채우면 닫힘)',[len(al2['rows']),px and [px[0]['code'],len(px[0]['crew']),[l['fl'] for l in px[0]['legs']]]])
            # 시각 변경 반영: 확정된 페어링의 구간 시각을 변경하고 배정 승무원은 서버가 다시 점검
            t=await A.inner_text('#cwMain');chk('시각 반영' in t and '페어링 취소' not in t,'시각 변경 알림에 「시각 반영」 단추',t[:300])
            await A.click('[data-cw="alfix"]');await A.wait_for_timeout(2500);nt0=await A.evaluate("(document.getElementById('toastBox')||{}).innerText||''");chk('다음 구간' in nt0 and '겹칩니다' in nt0,'다음 편이 그대로면 겹친다고 알리고 변경하지 않음',nt0[-200:])
            # 같은 기재 다음 편도 50분 지연 → 다시 맞춰 보기 → 같은 페어링 시각 변경 2건을 한 번에 반영
            st,psx,_=call('GET','crew/pairs?from=%d&to=%d'%(1799418600000,1799591400000),None,cka);PX=[x for x in psx['rows'] if x['st']=='open' and any(l.get('k')==info for l in x['legs'])][0];ix=[l.get('k') for l in PX['legs']].index(info);NK=[l['k'] for l in PX['legs'][ix+1:] if l.get('k')];nk=','.join(NK)
            await A.evaluate("ks=>{for(const k of ks)DB.inst[k]=Object.assign(DB.inst[k]||{},{dt:50});if(typeof grpTouch==='function')grpTouch();}",NK)
            await A.click('[data-cw="alscan"]');await cfm(A);await idle(A);t=await A.inner_text('#cwMain');chk(t.count('시각 변경')>=2,f'같은 기재 뒤 편({nk}) 지연도 감지',t[:300])
            await A.click('[data-cw="alfix"]');q=await cfm(A);await A.wait_for_timeout(3000);st,al3,_=call('GET','crew/alerts',None,cka);nt=await A.evaluate("(document.getElementById('toastBox')||{}).innerText||''")
            st,ps,_=call('GET','crew/pairs?from=%d&to=%d'%(1799418600000,1799591400000),None,cka);hit=[l for x in ps['rows'] if x['st']=='open' for l in x['legs'] if l.get('k')==info]
            chk('규정' in q and q.count('→')==4 and not any(x['kind']=='time' for x in al3['rows']) and hit,'시각 반영: 확인 창에 4편 · 재점검 안내 · 같은 페어링 시각 알림 4건 모두 닫힘',[q[:200],[x['kind'] for x in al3['rows']],nt[-200:]])
            st,ps0,_=call('GET','crew/pairs?from=%d&to=%d'%(1799418600000,1799591400000),None,cka);T=[x for x in ps0['rows'] if x['st']=='open' and x['legs'] and x['legs'][0].get('k')==info]
            chk(T and abs(T[0]['legs'][0]['dep']-T[0]['s']-(2*3600000))<=60000,'시각 반영: 첫 구간이면 출근 시각도 같이 밀림(출발 2시간 전 유지)',T[:1] and [T[0]['s'],T[0]['legs'][0]['dep']])
            # 결항 반영: 광주 당일 왕복 근무(확정) 두 구간을 바차트에서 결항 → 다시 맞춰 보기 → 페어링 취소
            tgt=None
            for x in ps0['rows']:
                op=[l for l in x['legs'] if not l.get('dh')]
                if x['st']=='open' and x['kind']=='flt' and len(op)==2 and op[0]['from']==op[1]['to'] and all(l.get('k') for l in op) and x['legs'][0].get('k')!=info:tgt=x;break
            chk(tgt is not None,'결항 시험용 당일 왕복 근무 찾음',[x['code'] for x in ps0['rows']][:8])
            if tgt:
                ks=[l['k'] for l in tgt['legs'] if not l.get('dh')];await A.evaluate("ks=>{for(const k of ks)DB.inst[k]=Object.assign(DB.inst[k]||{},{c:1});if(typeof grpTouch==='function')grpTouch();}",ks)
                await A.click('[data-cw="alscan"]');await cfm(A);await idle(A);t=await A.inner_text('#cwMain');chk(t.count('결항')>=2 and '페어링 취소' in t,'결항 2건 감지 · 「페어링 취소」 단추',t[:400])
                await A.click('.cwal:has-text("결항") [data-cw="alfix"]');q=await cfm(A);await A.wait_for_timeout(3000)
                st,ps1,_=call('GET','crew/pairs?from=%d&to=%d'%(1799418600000,1799591400000),None,cka);g=[x for x in ps1['rows'] if x['id']==tgt['id']];st,al4,_=call('GET','crew/alerts',None,cka)
                chk('취소 알림' in q and g and g[0]['st']=='cancel' and not any(x['kind']=='cnl' for x in al4['rows']),'페어링 취소: 확정 승무원 취소 알림 안내 · 페어링 취소 · 왕복 두 알림 모두 닫힘',[q[:140],g and g[0]['st'],[x['kind'] for x in al4['rows']]])
            # 규정 점검: 80명이 넘으면 진행률(80명씩)
            st,j,_=call('POST','crew/pool',{'rows':[{'job':'cc','rank':'CC','base':'KWJ','types':[],'n':100}]},cka);chk(st==200,'가상 승무원 100명 추가(점검 인원 늘리기)',[st,j])
            await A.evaluate("__CW.view='ck';__CW.d0=Date.UTC(2027,0,10)-9*3600000;__CW.days=7;window.__ckP=[];const o=new MutationObserver(()=>{const b=document.querySelector('#cwMain .cwbusy b');if(b)window.__ckP.push(b.textContent)});o.observe(document.getElementById('cwMain'),{childList:true,subtree:true});__cwLoad()")
            await A.wait_for_selector('#cwMain .cwbusy',state='detached',timeout=120000);await A.wait_for_timeout(800);P=await A.evaluate("window.__ckP");t=await A.inner_text('#cwMain')
            tot=int(re.sub(r'[^0-9]','',P[0].split('/')[1])) if P else 0;chk(P and P[0].startswith('80 /') and tot>80 and '규정 점검 중' not in t and '위반' in t and '휴가 겹침' in t,f'규정 점검 진행률: {P[0] if P else ""} → 끝나면 결과 표',[P[:4],t[:200]])
            # W480-11: 이 기기에서 편 자료를 수정한 뒤 30초 조용하면 한 번 비교 · 보기 설정만 바뀐 것은 비교하지 않음
            PO=[];A.on('request',lambda r:PO.append(r.url) if r.method=='POST' and 'crew/alerts' in r.url and not re.search(r'alerts/.',r.url) else None)
            await A.evaluate("window.__bcSig0=__cwT.cwBcSig();window.__bcEditT=Date.now()-31000");await A.wait_for_timeout(7000);n0=len(PO)
            await A.evaluate("window.__bcEditT=Date.now()-5000");await A.wait_for_timeout(7000);n1=len(PO)
            await A.evaluate("()=>{const a=dnum('2027-01-11')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];DB.inst[l.id]=Object.assign(DB.inst[l.id]||{},{dt:25});grpTouch();window.__bcEditT=Date.now()-31000;}");await poWait(A,PO,1);n2=len(PO)
            chk(n0==0 and n1==0 and n2==1,'W480-11 편 자료 그대로면 비교 안 함 · 수정한 지 30초 전이면 기다림 · 30초 지나면 한 번 비교',[n0,n1,n2])
            # W482-04: 25분 → 26분처럼 한 글자만 바뀌어도 다시 비교(전체 대조)
            await A.evaluate("()=>{const a=dnum('2027-01-11')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];DB.inst[l.id].dt=26;grpTouch();window.__bcEditT=Date.now()-31000;}");await poWait(A,PO,2);n3=len(PO)
            await A.evaluate("window.__bcEditT=Date.now()-31000");await A.wait_for_timeout(7000);n4=len(PO)
            st,al5,_=call('GET','crew/alerts',None,cka);chk(n3==2 and n4==2 and any('+26' in json.dumps(x['info']) or (x['info'].get('dep',0)-x['info'].get('dep0',0))==26*60000 for x in al5['rows']),'W482-04 25분 → 26분(한 글자)도 감지해 다시 비교 · 같은 자료로는 다시 안 함',[n3,n4,[x['info'] for x in al5['rows'] if x['kind']=='time'][:2]])
            # W548-05: 달별 확정 기록을 하나라도 못 읽으면 비교 결과를 저장하지 않음(그 달 알림이 「바차트에서 되돌림」으로 닫히지 않게) · 안내
            nb=len([x for x in al5['rows']]);po0=len(PO);RX=re.compile(r'.*crew/month\?ym=2027-01.*')
            async def r503(route):await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
            await A.route(RX,r503);await A.evaluate("__CW.view='al';__cwLoad()");await idle(A);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_timeout(4000)
            nt5=await A.evaluate("(document.getElementById('toastBox')||{}).innerText||''");st,ala,_=call('GET','crew/alerts',None,cka);await A.unroute(RX)
            chk(len(PO)==po0 and len(ala['rows'])==nb and nb>0 and '저장하지 않았습니다' in nt5,'W548-05 1월 확정 기록 조회 실패(503) → 알림 저장 안 함 · 열린 알림 그대로 · 다시 맞춰 보기 안내',[len(PO)-po0,nb,len(ala['rows']),nt5[-160:]])
            await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_timeout(4000);st,alc,_=call('GET','crew/alerts',None,cka);chk(len(alc['rows'])==nb,'W548-05 조회가 돌아온 뒤 다시 맞춰 보면 같은 알림',[nb,len(alc['rows'])])
            # W551-01: 다른 메뉴(월간 편성)를 보고 있을 때 저장 뒤 옆 메뉴 「편성 필요」 건수 = 열린 변경 + 인사 · 휴가 변동 · W551-03: 500건 뒤로 미룬 로테이션은 dfr로
            r=await A.evaluate("(async()=>{const v0=__CW.view;__CW.view='mo';__CW.alN=999;await __cwT.cwAlCnt();const t=(document.getElementById('cwSide')||{}).innerText||'';const n=__CW.alN;__CW.view=v0;const c=__cwT.cwCabChk([{gk:'r:CJJ|R1',old:[],at:5,pairs:['p1']},{gk:'r:CJJ|R2',old:[],at:50,pairs:['p2']}],10);return {n,t,c}})()")
            st,a1,_=call('GET','crew/alerts',None,cka);st,h1,_=call('GET','crew/hrconf',None,cka);nn=len(a1['rows'])+len(h1['rows'])
            chk(r['n']==nn and '999' not in r['t'] and r['c']['ids']==['cab:r:CJJ|R1-0','cab:r:CJJ|R1-1'] and r['c']['pairs']==['p1'] and r['c']['dfr']==['cab:r:CJJ|R2-0','cab:r:CJJ|R2-1'] and r['c']['dfrp']==['p2'],'W551-01 다른 메뉴에서도 편성 필요 건수 다시 셈(서버와 같음) · W551-03 500건 뒤 로테이션은 미룸 목록으로',[r['n'],nn,r['c']])
            # W552-02: 인사 · 휴가 조회 실패면 마지막 정상 숫자 + 「?」 유지, 10초 뒤 다시 → 정상 숫자
            RH=re.compile(r'.*crew/hrconf.*')
            async def h503(route):await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
            await A.route(RH,h503);r2=await A.evaluate("(async()=>{__CW.alStale=0;await __cwT.cwAlCnt();return {n:__CW.alN,s:__CW.alStale,t:(document.getElementById('cwSide')||{}).innerText||''}})()");await A.unroute(RH)
            await A.wait_for_function("__CW.alStale===0",timeout=20000);r3=await A.evaluate("({n:__CW.alN,t:(document.getElementById('cwSide')||{}).innerText||''})")
            chk(r2['n']==nn and r2['s']==1 and f'{nn}?' in r2['t'] and r3['n']==nn and f'{nn}?' not in r3['t'],'W552-02 인사 · 휴가 조회 실패 → 마지막 숫자에 「?」 · 10초 뒤 다시 불러와 정상',[r2,r3,nn])
            # W552-01: 다른 화면(바차트)에 있을 때 저장이 끝났으면(alStale) 승무원 스케줄로 돌아올 때 다시 셈
            await A.evaluate("go('view')");await A.wait_for_timeout(300);await A.evaluate("__CW.alN=999;__CW.alStale=1;go('crw')");await A.wait_for_function("__CW.alStale===0",timeout=20000);r4=await A.evaluate("({n:__CW.alN,t:(document.getElementById('cwSide')||{}).innerText||''})")
            chk(r4['n']==nn and '999' not in r4['t'],'W552-01 바차트에서 돌아오면 편성 필요 건수 다시 셈',[r4,nn])
            # W552-03: 비교 · 저장은 한 번에 하나씩 — 두 번째 비교의 달별 조회는 첫 비교가 끝난 뒤
            EV=[];RM=re.compile(r'.*crew/month\?ym=.*')
            async def mslow(route):
                EV.append('s');await asyncio.sleep(1.2);await route.continue_();EV.append('e')
            await A.route(RM,mslow);await A.evaluate("Promise.all([__cwT.cwAlScan(1),__cwT.cwAlScan(1)])");await A.unroute(RM)
            k=EV.index('e') if 'e' in EV else -1;ns=EV.count('s')
            chk(ns>=2 and k>0 and k*2==ns,'W552-03 두 비교가 겹치지 않음(두 번째 달별 조회는 첫 비교가 끝난 뒤)',EV)
            # W553-01: 「처리할 것」을 연 채 인사 · 휴가 조회만 실패 → 복구 뒤 같은 화면 목록에도 카드가 나타남(옆 메뉴와 같음)
            def srvN():
                st,a,_=call('GET','crew/alerts',None,cka);st,h,_=call('GET','crew/hrconf',None,cka);return len(a['rows'])+len(h['rows']),len(h['rows'])
            mainT="(()=>({t:(document.getElementById('cwMain')||{}).innerText||'',n:document.querySelectorAll('#cwMain .cwal').length,s:(document.getElementById('cwSide')||{}).innerText||''}))()"
            await A.route(RH,h503);await A.evaluate("__CW.view='al';__CW.alSt='';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq&&__CW.view==='al'",timeout=30000);q1=await A.evaluate(mainT);await A.unroute(RH)
            await A.wait_for_function("__CW.alStale===0",timeout=20000);await A.wait_for_timeout(300);q2=await A.evaluate(mainT);n2,nh=srvN()
            chk('인사 · 휴가 변동 조회 실패' in q1['t'] and nh>0 and q2['n']==n2 and '조회 실패' not in q2['t'] and f'편성필요{n2}' in q2['s'].replace('\n','').replace(' ',''),'W553-01 인사 · 휴가 조회 실패 → 「다시 불러오는 중」 · 복구 뒤 열린 목록 카드 = 서버 = 옆 메뉴',[q1['n'],q2['n'],n2,nh,q1['t'][:120]])
            RA=re.compile(r'.*crew/alerts$')
            async def a503(route):
                if route.request.method=='GET':await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
                else:await route.continue_()
            await A.route(RA,a503);await A.evaluate("__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);q3=await A.evaluate(mainT);await A.unroute(RA)
            await A.wait_for_function("__CW.alStale===0",timeout=20000);await A.wait_for_timeout(300);q4=await A.evaluate(mainT)
            chk('바차트 변경 목록 조회 실패' in q3['t'] and q3['n']==n2 and q4['n']==n2 and '조회 실패' not in q4['t'],'W554-04 같은 「처리할 것」 다시 불러오기 중 바차트 변경 조회 실패 → 지난 카드 유지 · 상태 줄 · 복구 뒤 정상',[q3['t'][:80],q3['n'],q4['n'],n2])
            await A.route(RA,a503);await A.evaluate("__CW.al=null;__CW.alOf='';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);q3=await A.evaluate(mainT);await A.unroute(RA)
            await A.wait_for_function("__CW.alStale===0",timeout=20000);await A.wait_for_timeout(300);q4=await A.evaluate(mainT)
            chk('일시 장애' in q3['t'] and q3['n']==0 and q4['n']==n2 and '일시 장애' not in q4['t'],'W553-01 처음 열 때 바차트 변경 조회만 실패 → 오류 문구 · 복구 뒤 같은 화면에서 목록으로',[q3['t'][:80],q3['n'],q4['n'],n2])
            # W553-02: 수동 비교 저장 중 「월간 편성」으로 옮겨도 옆 메뉴 건수 갱신(화면은 월간 편성 유지)
            async def pslow(route):
                if route.request.method=='POST':await asyncio.sleep(2.5)
                await route.continue_()
            await A.route(RA,pslow);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_timeout(500);await A.evaluate("__CW.alN=999;__CW.view='mo';__cwLoad()")
            await A.wait_for_function("__CW.alN!==999",timeout=30000);await A.unroute(RA);await idle(A);q5=await A.evaluate("({v:__CW.view,n:__CW.alN,t:(document.getElementById('cwSide')||{}).innerText||''})");n5,_=srvN()
            chk(q5['v']=='mo' and q5['n']==n5 and '999' not in q5['t'],'W553-02 수동 비교 저장 중 월간 편성으로 이동 → 화면 유지 · 건수만 서버와 같게',[q5['v'],q5['n'],n5])
            # W553-03: 늦게 온 옛 건수 응답(바차트 변경 0건)이 최신 건수를 덮어쓰지 않음
            CN={'a':0,'h':0}
            async def aold(route):
                if route.request.method=='GET':
                    CN['a']+=1
                    if CN['a']==1:return await route.fulfill(status=200,content_type='application/json',body='{"ok":true,"rows":[]}')
                await route.continue_()
            async def hold(route):
                CN['h']+=1
                if CN['h']==1:await asyncio.sleep(3)
                await route.continue_()
            await A.route(RA,aold);await A.route(RH,hold)
            q6=await A.evaluate("(async()=>{const p1=__cwT.cwAlCnt();await new Promise(r=>setTimeout(r,400));await __cwT.cwAlCnt();const n1=__CW.alN;await p1;await new Promise(r=>setTimeout(r,200));return {n1,n2:__CW.alN,s:__CW.alStale,t:(document.getElementById('cwSide')||{}).innerText||''}})()")
            await A.unroute(RA);await A.unroute(RH);n6,_=srvN()
            chk(q6['n1']==n6 and q6['n2']==n6 and q6['s']==0,'W553-03 앞서 보낸 건수 조회가 늦게 와도(0건) 최신 건수 유지',[q6,n6,CN])
            # W554-02 · W553-04: 페어링 조회 실패 → 안내 · 열린 목록에 바로 재시도 상태 줄(다시 열지 않아도), 복구 뒤 저장할 것이 없어도 바로 사라짐
            RP=re.compile(r'.*crew/pairs\?lite=1.*')
            async def pr503(route):await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
            await A.evaluate("__CW.view='al';__CW.alSt='';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000)
            await A.route(RP,pr503);q11=await A.evaluate("(async()=>{const r=await __cwT.cwAlScan(1);return {r,f:__CW.alFail,t:(document.getElementById('cwMain')||{}).innerText||''}})()");await A.unroute(RP)
            q12=await A.evaluate("(async()=>{const r=await __cwT.cwAlScan(1);return {ok:!!r,p:r&&r.posted,f:__CW.alFail,t:(document.getElementById('cwMain')||{}).innerText||''}})()")
            chk(q11['r'] is None and '페어링' in q11['f'] and '페어링을 불러오지 못해' in q11['t'] and q12['ok'] and not q12['f'] and '자동으로 다시 시도' not in q12['t'],'W554-02 · W553-04 페어링 조회 실패 → 실패 상태 · 열린 목록에 바로 상태 줄, 복구 뒤(저장 생략이어도) 바로 사라짐',[q11['r'],q11['f'],q12['ok'],q12['p'],q11['t'][:100]])
            # W554-01: 「다시 맞춰 보기」 저장 중 월간 편성 → 0.45초 뒤 「처리할 것」으로 돌아오면 저장 뒤 새 카드가 바로 보임
            dt27="()=>{const a=dnum('2027-01-12')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];if(!('__dtB0' in window))window.__dtB0=JSON.stringify(DB.inst[l.id]||null);DB.inst[l.id]=Object.assign(DB.inst[l.id]||{},{dt:30});grpTouch();}"
            dt26="()=>{const a=dnum('2027-01-12')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];const o=JSON.parse(window.__dtB0||'null');if(o)DB.inst[l.id]=o;else delete DB.inst[l.id];grpTouch();}"   # 1/12 광주 첫 편을 30분 늦춤(새 시각 변경 카드) · 원래대로
            n0,_=srvN();await A.evaluate(dt27);await A.route(RA,pslow);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_timeout(400)
            await A.evaluate("__CW.view='mo';__cwLoad()");await A.wait_for_timeout(450);await A.evaluate("__CW.view='al';__CW.alSt='';__cwLoad()")
            await A.wait_for_timeout(4500);await A.unroute(RA);await idle(A);q13=await A.evaluate(mainT);n13,_=srvN()
            chk(n13>n0 and q13['n']==n13 and f'편성필요{n13}' in q13['s'].replace('\n','').replace(' ',''),'W554-01 저장 중 다른 메뉴에 갔다가 「처리할 것」으로 돌아옴 → 저장 뒤 새 카드 바로 표시(카드 = 옆 메뉴 = 서버)',[n0,n13,q13['n']])
            # W554-03: 저장 중 「처리한 것」으로 옮기면 완료 목록 유지 · 미처리 숫자는 갱신
            await A.evaluate(dt26);await A.route(RA,pslow);await A.click('[data-cw="alscan"]');await cfm(A);await A.wait_for_timeout(400);await A.click('[data-cw="alst"][data-v="done"]')
            await A.wait_for_timeout(4500);await A.unroute(RA);await idle(A);q14=await A.evaluate("({st:__CW.alSt,of:__CW.alOf,n:__CW.alN,s:(document.getElementById('cwSide')||{}).innerText||'',b:document.querySelectorAll('#cwMain [data-cw=\"aldone\"]').length})");n14,_=srvN()
            chk(q14['st']=='done' and q14['of']=='done' and q14['b']==0 and n14==n0 and q14['n']==n14,'W554-03 저장 중 「처리한 것」으로 이동 → 완료 목록 유지 · 미처리 건수는 서버와 같게',[q14,n14,n0])
            await A.click('[data-cw="alst"][data-v=""]');await idle(A)
            # W554-05: 비교가 진행 중이면 자동 재시도를 더 쌓지 않음 · 실패를 받은 때부터 다시 셈
            PN={'n':0}
            async def pslow503(route):
                if route.request.method=='POST':
                    PN['n']+=1
                    if PN['n']==1:await asyncio.sleep(12)
                    return await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
                await route.continue_()
            await A.evaluate(dt27);await A.route(RA,pslow503)
            await A.evaluate("(()=>{__cwT.cwAlFail(1,'시험 재시도');__cwT.cwAlT(Date.now()-31000);})()")
            await A.wait_for_function("__cwT.cwAlT()[1]>0",timeout=12000);await A.wait_for_timeout(500)
            for _ in range(3):
                await A.evaluate("__cwT.cwAlT(Date.now()-31000)");await A.wait_for_timeout(3000)
            await A.wait_for_function("__cwT.cwAlT()[1]===0",timeout=20000);await A.wait_for_timeout(5500);q15=await A.evaluate("({n:__cwT.cwAlT()[1],f:__CW.alFail,dt:Date.now()-__cwT.cwAlT()[0]})")
            await A.unroute(RA);await A.evaluate(dt26);await A.evaluate("__cwT.cwAlScan(1)")
            chk(PN['n']==1 and q15['f'] and q15['dt']<9000,'W554-05 느린 재시도 중 자동 재시도가 쌓이지 않음(POST 1회) · 다음 시도는 실패 응답 때부터',[PN,q15])
            # W553-04: 같은 편 자료 · 같은 오류로 저장이 계속 실패하면 안내는 한 번 · 목록 위에 재시도 상태 · 저장되면 풂
            await A.evaluate("()=>{const a=dnum('2027-01-11')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];DB.inst[l.id].dt=27;grpTouch();window.__NM=0;window.__NMo=new MutationObserver(R=>{if(R.some(x=>x.target.closest&&x.target.closest('#toastBox .nt')||x.target.parentElement&&x.target.parentElement.closest('#toastBox .nt')))window.__NM++;});window.__NMo.observe(document.body,{childList:true,characterData:true,subtree:true});}")
            async def p503(route):
                if route.request.method=='POST':await route.fulfill(status=503,content_type='application/json',body='{"ok":false,"err":"일시 장애"}')
                else:await route.continue_()
            await A.route(RA,p503);q7=await A.evaluate("(async()=>{const r1=await __cwT.cwAlScan(0),r2=await __cwT.cwAlScan(0),r3=await __cwT.cwAlScan(0);return {r:[r1,r2,r3],nm:window.__NM,f:__CW.alFail}})()")
            await A.evaluate("__CW.view='al';__CW.alSt='';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);q8=await A.evaluate(mainT);await A.unroute(RA)
            q9=await A.evaluate("(async()=>{const r=await __cwT.cwAlScan(0);return {ok:!!r,f:__CW.alFail,nm:window.__NM}})()");await A.evaluate("__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);q10=await A.evaluate(mainT)
            await A.evaluate("()=>{window.__NMo.disconnect();const a=dnum('2027-01-11')*1440,l=genLegs(a,a+1440).filter(l=>l.from==='KWJ'&&!l.cnl)[0];DB.inst[l.id].dt=26;grpTouch();}");await A.evaluate("__cwT.cwAlScan(1)")
            chk(q7['r']==[None,None,None] and q7['nm']==1 and q7['f'] and '자동으로 다시 시도' in q8['t'] and q9['ok'] and not q9['f'] and '자동으로 다시 시도' not in q10['t'],'W553-04 저장 503 세 번 → 안내 1회 · 목록 위 재시도 상태 · 저장되면 상태 줄 사라짐',[q7,q9,q8['t'][:120]])
            # W555-01: 「처리한 것」에서 확인한 「다시 맞춰 보기」는 그 자리에서 비교 · 저장(완료 목록 유지 · 미처리 건수만)
            n0,_=srvN();await A.evaluate("__CW.view='al';__CW.alSt='done';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);await A.evaluate(dt27)
            await A.click('[data-cw="alscan"]');await cfm(A);await idle(A);await A.wait_for_timeout(800);q16=await A.evaluate("({st:__CW.alSt,of:__CW.alOf,n:__CW.alN,sn:__CW.alScanNow})");n16,_=srvN()
            await A.evaluate(dt26);await A.evaluate("__cwT.cwAlScan(1)");n16b,_=srvN()
            chk(q16['st']=='done' and q16['of']=='done' and not q16['sn'] and n16>n0 and q16['n']==n16 and n16b==n0,'W555-01 「처리한 것」에서 확인한 비교 → 바로 저장 · 완료 목록 유지 · 미처리 건수 = 서버(탭 이동 때 실행 안 됨)',[q16,n0,n16,n16b])
            # W555-04: 완료 목록 조회가 실패해도 탭 · 다시 불러오기 유지
            RD=re.compile(r'.*crew/alerts\?st=done.*')
            await A.route(RD,pr503);await A.evaluate("__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000)
            q17=await A.evaluate("({t:document.querySelectorAll('#cwMain [data-cw=\"alst\"]').length,e:(document.getElementById('cwMain')||{}).innerText||''})");await A.unroute(RD)
            await A.click('#cwMain .gwempty [data-cw="alst"]');await A.wait_for_function("__CW.drawn===__CW.seq&&__CW.al",timeout=30000);q18=await A.evaluate("({g:document.querySelectorAll('#cwMain .gwempty').length,st:__CW.alSt,of:__CW.alOf})")
            chk(q17['t']==3 and '일시 장애' in q17['e'] and q18['g']==0 and q18['st']=='done' and q18['of']=='done','W555-04 완료 목록 조회 실패 → 탭 두 개 · 「다시 불러오기」 유지 · 누르면 완료 목록',[q17['t'],q17['e'][:60],q18])
            await A.click('[data-cw="alst"][data-v=""]');await idle(A)
            # W555-03: 비교할 달 · 기지가 없으면 정상 끝 — 실패 상태를 풂
            RM=re.compile(r'.*crew/month\?ym=.*')
            async def mEmpty(route):await route.fulfill(status=200,content_type='application/json',body='{"ok":true,"scope":[]}')
            async def pEmpty(route):await route.fulfill(status=200,content_type='application/json',body='{"ok":true,"rows":[],"next":""}')
            await A.route(RM,mEmpty);await A.route(RP,pEmpty)
            q19=await A.evaluate("(async()=>{__cwT.cwAlFail(1,'시험 실패');const r=await __cwT.cwAlScan(1);return {n:r&&r.items.length,f:__CW.alFail}})()");await A.unroute(RM);await A.unroute(RP)
            chk(q19['n']==0 and not q19['f'],'W555-03 비교할 범위가 없음 → 정상 끝(실패 안내 · 재시도 멈춤)',q19)
            # W555-02: 실패 뒤 새 변경이 있으면 수동 실패 재시도도 마지막 편집 뒤 30초까지 기다림
            q20=await A.evaluate("(async()=>{window.__bcE0=window.__bcEditT;__cwT.cwAlFail(1,'시험 실패');const t0=Date.now()-31000;__cwT.cwAlT(t0);window.__bcEditT=Date.now()-3000;await new Promise(r=>setTimeout(r,7000));const t1=__cwT.cwAlT()[0];window.__bcEditT=window.__bcE0;__cwT.cwAlT(Date.now()-31000);for(let i=0;i<40&&__cwT.cwAlT()[0]<Date.now()-20000;i++)await new Promise(r=>setTimeout(r,250));return {same:t1===t0,ran:__cwT.cwAlT()[0]>Date.now()-20000}})()")
            await idle(A);await A.evaluate("__cwT.cwAlScan(1)")
            chk(q20['same'] and q20['ran'],'W555-02 실패 뒤 3초 전 편집 → 7초 동안 재시도 안 함 · 편집이 없으면 재시도',q20)
            # W556-01: 달별 조회 중 바차트가 바뀌면 그 비교 결과는 저장하지 않음(기준값과 입력이 어긋난 결과 버림)
            n0,_=srvN()
            async def mslow(route):
                await asyncio.sleep(1.5);await route.continue_()
            await A.route(RM,mslow)
            q21=await A.evaluate("(async()=>{const p=__cwT.cwAlScan(1);await new Promise(r=>setTimeout(r,300));("+dt27+")();const r=await p;return {r:r===null}})()")
            await A.unroute(RM);n21,_=srvN();q22=await A.evaluate("(async()=>{const r=await __cwT.cwAlScan(1);return {p:!!(r&&r.posted)}})()");n22,_=srvN()
            await A.evaluate(dt26);await A.evaluate("__cwT.cwAlScan(1)")
            chk(q21['r'] and n21==n0 and q22['p'] and n22>n0,'W556-01 조회 중 바차트 변경 → 그 결과는 버림(서버 그대로) · 다음 비교는 최신 자료로 저장',[q21,q22,n0,n21,n22])
            # W556-02: 「처리한 것」을 연 채 자동 비교가 저장하면 완료 목록을 서버에서 다시 읽고 미처리 건수도 수정
            DN={'n':0}
            async def dcount(route):
                if route.request.method=='GET':DN['n']+=1
                await route.continue_()
            await A.evaluate("__CW.view='al';__CW.alSt='done';__cwLoad()");await A.wait_for_function("__CW.drawn===__CW.seq",timeout=30000);await A.route(RD,dcount)
            await A.evaluate("()=>{("+dt27+")();window.__bcEditT=Date.now()-31000;}");await A.wait_for_function("DN0=>1",arg=0,timeout=1000)
            for _ in range(40):
                await A.wait_for_timeout(500)
                if DN['n']>0:break
            await idle(A);await A.wait_for_timeout(500);q23=await A.evaluate("({st:__CW.alSt,of:__CW.alOf,n:__CW.alN})");await A.unroute(RD);n23,_=srvN()
            await A.evaluate(dt26);await A.evaluate("__cwT.cwAlScan(1)");await A.click('[data-cw="alst"][data-v=""]');await idle(A)
            chk(DN['n']>=1 and q23['st']=='done' and q23['of']=='done' and n23>n0 and q23['n']==n23,'W556-02 「처리한 것」을 연 채 자동 저장 → 완료 목록 다시 읽음 · 미처리 건수 = 서버',[DN,q23,n0,n23])
            st,mo,_=call('GET','crew/month?ym=2027-01',None,cka);chk('KWJ' in mo.get('scope',[]),'W482-02 등록을 마친 달 · 기지 기록(1월 · 광주)',mo.get('scope'))
            # W482-03: 추가편 페어링은 만들었는데 배정이 한도로 실패 → 다시 맞춰 봐도 알림 유지
            await A.evaluate("""()=>{DB.pats.push({id:'PX3',sn:'*',fn:'TW9903',fr:'KWJ',to:'CJU',dep:600,arr:655,dow:'1234567',ty:'NB',ef:'2027-01-14',et:'2027-01-14',src:'P',kind:'C'},{id:'PX4',sn:'*',fn:'TW9904',fr:'CJU',to:'KWJ',dep:735,arr:790,dow:'1234567',ty:'NB',ef:'2027-01-14',et:'2027-01-14',src:'P',kind:'C'});grpTouch();}""")
            await A.evaluate("__CW.view='al';__CW.alSt='';__cwLoad()");await A.wait_for_selector('[data-cw="alscan"]',timeout=30000);await A.click('[data-cw="alscan"]');await cfm(A);await idle(A)
            mo=month();u0=mo['budget']['used'];call('POST','crew/month',{'ym':'2027-01','wcap':u0+4},cka)
            await A.click('.cwal:has-text("TW9903") [data-cw="aladd"]');await cfm(A);await idle(A);nt=await A.evaluate("(document.getElementById('toastBox')||{}).innerText||''")
            await A.wait_for_selector('[data-cw="alscan"]',timeout=30000);await A.click('[data-cw="alscan"]');await cfm(A);await idle(A);st,al6,_=call('GET','crew/alerts',None,cka)
            call('POST','crew/month',{'ym':'2027-01','wcap':50000},cka)
            chk('배정을 저장하지 못했습니다' in nt and any(x['kind']=='add' and 'TW9903' in x['k'] for x in al6['rows']),'W482-03 추가편 배정 실패 → 다시 맞춰 봐도 추가편 알림 유지',[nt[-160:],[x['k'] for x in al6['rows']]])
            st,lg,_=call('GET','crew/log?act=bc',None,cka);chk(any(x['act']=='cr_alert' for x in lg['rows']),'수정 이력: 바차트 변경 기록')
            M2=await open_as(cka,390,844,'crw');await M2.evaluate("__CW.view='mo';__CW.moYm=null;__cwLoad()");await M2.wait_for_selector('.cwbudget',timeout=30000);await layout(M2,'월간 편성 휴대폰','#pCrw')
            await M2.evaluate("__CW.view='al';__CW.alSt='done';__cwLoad()");await M2.wait_for_selector('.cwal',timeout=60000);await layout(M2,'편성 필요 휴대폰','#pCrw');await M2.screenshot(path=os.path.join(HERE,'shot163_mal.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot163: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
