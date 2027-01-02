# 3.47.0 운항 · 승무원 스케줄 — 스케줄 보드 · 빈 자리 · 추천 · 배정 · 공지 · 점검표 · 묶음 등록 · 승무원 본인(내 스케줄 · 수령 확인 · 교대 요청) · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8822;URL=f'http://localhost:{PORT}/'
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
        # 시험 승무원(객실): 계정 → 직군 정정 발령(cc) → 등급 CC
        st,j,_=call('POST','admin/users',{'lid':'t162c','nm':'시험 승무원','dept':'객실승무1팀','role':'E'},cka);uid=j.get('id');pw=j.get('tmp') or ''
        st,j,ckc=call('POST','login',{'lid':'t162c','pw':pw});ckc=ckc.split(';')[0];st,j,c2=call('POST','pw',{'old':pw,'pw':'New-pass-t162c-9'},ckc);ckc=c2.split(';')[0] if c2 else ckc
        import datetime;td=(datetime.datetime.utcnow()+datetime.timedelta(hours=9)).strftime('%Y-%m-%d')
        st,j,_=call('POST','hr/moves',{'uid':uid,'d':td,'kind':'fix','chg':{'job':'cc'}},cka);chk(st==200,'시험 승무원 직군 정정(객실)',j)
        st,j,_=call('POST','crew/people',{'rows':[{'uid':uid,'rank':'CC','types':[]}]},cka);chk(st==200,'시험 승무원 등급 CC',j)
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
            A=await open_as(cka,1440,900,'crw');await A.wait_for_selector('#cwMain .cwhtop',timeout=60000);await A.click('#cwSide [data-v="bd"]');await A.wait_for_selector('#cwMain .cwboard',timeout=30000)   # 3.203.0 첫 화면은 월간 작업 현황
            r=await A.evaluate("({side:[...document.querySelectorAll('#cwSide .gwnav button span')].map(x=>x.textContent),rows:document.querySelectorAll('.cwboard .cwgr:not(.cwhd)').length,cells:document.querySelectorAll('.cwcell').length,gap:document.querySelectorAll('.cwgap').length,tab:!!document.querySelector('#tabCrw:not([hidden])')})")
            chk([x for x in r['side'] if x not in ('규정 값 설정','팀 스케줄')]==['월간 작업 현황','월간 편성','스케줄 계획','페어링','희망 휴무 현황','배정 형평성','확정 스케줄','편성 필요','확정 후 변경','근무 교환','당일 통제','공항별 현황','승무원 명부','자격 요건 관리','규정 점검','지난달 스케줄','수정 이력'],'메뉴: 편성 권한 기준(규정 값 설정은 관리 권한일 때만, W522-09)',r['side'])
            chk(r['tab'] and r['rows']>=16 and r['cells']>20 and r['gap']>0,'보드: 운항 탭 · 메뉴 · 승무원 행 · 근무 칸 · 빈 자리',r);await layout(A,'스케줄 보드 PC','#pCrw')
            await A.screenshot(path=os.path.join(HERE,'shot162_board.png'),full_page=True)
            await A.click('[data-cw="job"][data-v="fc"]');await A.wait_for_timeout(200);n=await A.evaluate("document.querySelectorAll('.cwboard .cwgr:not(.cwhd)').length");chk(n==7,'직군 칩 「운항」 → 7명(3.51.0 운항승무2팀장 추가)',n);await A.click('[data-cw="job"][data-v=""]')
            await A.click('.cwgap');await A.wait_for_selector('.cwpr',timeout=10000);r=await A.evaluate("({n:document.querySelectorAll('.cwpr').length,gap:document.querySelectorAll('.cwpr .cwseat.gap').length,ttl:document.querySelector('#cwTtl').textContent})")
            chk(r['ttl']=='페어링' and r['n']>0 and r['gap']>=r['n'],'빈 자리 → 그날 빈 자리 있는 묶음만',r)
            await A.click('.cwpr');await A.wait_for_selector('.cwposs');await A.click('[data-cw="cand"]');await A.wait_for_selector('.cwcand',timeout=15000)
            r=await A.evaluate("({rows:document.querySelectorAll('.cwct tbody tr').length,ok:document.querySelectorAll('.cwct [data-cw=asg].pri').length})");chk(r['rows']>0 and r['ok']>0,'추천: 후보 · 「가능」 배정 단추',r)
            e0=await A.evaluate("document.querySelectorAll('.cwas.empty').length");await A.click('.cwct [data-cw=asg].pri');await A.wait_for_timeout(2500);e1=await A.evaluate("document.querySelectorAll('.cwas.empty').length")
            chk(e1==e0-1,'배정 → 빈 자리 1 줄어듦 · 「짜는 중」',[e0,e1]);await layout(A,'묶음 상세 PC','#pCrw')
            await A.click('#cwBar [data-cw="v"]');await A.wait_for_selector('.cwpr');await A.click('#cwBar [data-cw="pub"]');await A.wait_for_selector('#cfm:not([hidden])');q=await A.inner_text('#cfmMsg');await A.click('#cfmOk');await A.wait_for_timeout(2500)
            st,j,_=call('GET','crew/pairs?from=%d&to=%d'%(int(time.time()*1000)-86400000*30,int(time.time()*1000)+86400000*30),None,cka);plan=sum(1 for x in j.get('rows',[]) for c in x['crew'] if c['st']=='plan' and x['s']<int(time.time()*1000)+86400000*14)
            chk('확정하시겠습니까' in q and plan==0,'공지: 확인 창 → 기간 안 짜는 중 0건',[q[:80],plan])
            await A.click('#cwSide [data-v="pb"]');await A.wait_for_selector('.cwboard',timeout=15000);r=await A.evaluate("({ttl:document.querySelector('#cwTtl').textContent,plan:document.querySelectorAll('.cwboard .cwcell.cw-plan').length,cells:document.querySelectorAll('.cwboard .cwcell').length,pub:!!document.querySelector('#cwBar [data-cw=pub]'),gapb:document.querySelectorAll('.cwboard .cwgap').length})")
            chk(r['ttl']=='확정 스케줄' and r['plan']==0 and r['cells']>0 and not r['pub'] and r['gapb']==0,'확정 스케줄: 확정된 배정만 · 확정 단추 · 미배정 단추 없음(보기 전용)',r);await layout(A,'확정 스케줄 PC','#pCrw')
            await A.click('#cwSide [data-v="lm"]');await A.wait_for_selector('.cwlm',timeout=15000);r=await A.evaluate("({ttl:document.querySelector('#cwTtl').textContent,rows:document.querySelectorAll('.cwlm tbody tr').length,kpi:document.querySelectorAll('.cwkpi').length,nxt:document.querySelector('[data-cw=lmmv][data-v=\"1\"]').disabled,h:[...document.querySelectorAll('.cwlm th')].map(x=>x.textContent)})")
            chk(r['ttl']=='지난달 스케줄' and r['rows']>=16 and r['kpi']==4 and r['nxt'] and '비행시간(Block)' in r['h'] and '근무시간(Duty)' in r['h'],'지난달 스케줄: 직원별 근무 · 비행시간 · 근무시간 · 노선별 횟수 · 이번 달 넘어 ▶ 막힘',r);await layout(A,'지난달 스케줄 PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot162_lm.png'))
            await A.click('[data-cw="lmmv"][data-v="-1"]');await A.wait_for_selector('.cwlm');t=await A.inner_text('.cwrange b');chk('년' in t and '월' in t,'지난달 스케줄 ◀: 그 전 달',t)
            await A.click('#cwSide [data-v="lg"]');await A.wait_for_selector('.cwlg',timeout=15000);r=await A.evaluate("[...document.querySelectorAll('.cwlg .gwpill')].map(x=>x.textContent)")
            chk('배정' in r and '스케줄 확정' in r,'수정 이력: 배정 · 스케줄 확정 기록',r[:12]);await layout(A,'수정 이력 PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot162_lg.png'))
            await A.click('[data-cw="lgA"][data-v="asg"]');await A.wait_for_timeout(1500);r=await A.evaluate("[...new Set([...document.querySelectorAll('.cwlg .gwpill')].map(x=>x.textContent))]");chk(r and all(x in ('배정','배정 해제') for x in r),'수정 이력 구분 「배정 · 해제」',r)
            await A.click('[data-cw="lgA"][data-v=""]');await A.wait_for_timeout(1200);await A.fill('#cwLgQ','없는번호XYZ');await A.press('#cwLgQ','Enter');await A.wait_for_timeout(1500);t=await A.inner_text('#cwMain');chk('변경된 내용이 없습니다' in t,'수정 이력 검색: 없는 번호 → 없음');await A.click('[data-cw="lgx"]');await A.wait_for_timeout(1000)
            await A.click('#cwSide [data-v="ck"]');await A.wait_for_selector('.cwck',timeout=15000);r=await A.evaluate("document.querySelectorAll('.cwck tr.cwckr').length");chk(r>=16,'점검표: 직원별 행',r);await layout(A,'점검표 PC','#pCrw')
            await A.click('#cwSide [data-cw="new"]');await A.wait_for_selector('#cwNc');r=await A.evaluate("[...document.querySelectorAll('#cwBar button')].map(x=>x.textContent)");chk(not r,'W472-06 묶음 등록: 이전 화면(점검표)의 위쪽 단추가 남지 않음',r)
            for _ in range(12):
                await A.evaluate("document.querySelector('[data-cw=ladd]')&&document.querySelector('[data-cw=ladd]').click()");await A.wait_for_timeout(60)
            r=await A.evaluate("({n:document.querySelectorAll('[id^=cwLfl]').length,m:(document.getElementById('cwNm')||{}).textContent||''})");chk(r['n']==12 and '12개' in r['m'],'W472-02 구간 추가는 12개까지',r)
            await A.click('#cwSide [data-cw="new"]');await A.wait_for_selector('#cwNc');await A.fill('#cwNc','T162-TEST');await A.fill('#cwLto0','HND');await A.fill('#cwLfrom1','HND');await A.fill('#cwLfl0','VL901');await A.fill('#cwLfl1','VL902')
            await A.click('[data-cw="nd"][data-k="CC"][data-v="1"]');await layout(A,'묶음 등록 PC','#pCrw');await A.click('[data-cw="nsave"]');await A.wait_for_selector('.cwposs',timeout=15000)
            r=await A.evaluate("({t:document.querySelector('#cwTtl').textContent,cc:[...document.querySelectorAll('.cwpos h5')].map(x=>x.textContent)})");chk('T162-TEST' in r['t'] and any('객실 0/3' in x for x in r['cc']),'묶음 등록 → 상세 · 객실 3자리',r)
            # 시험 승무원을 새 묶음 객실 자리에 배정 → 공지(API) → 본인 화면
            st,j,_=call('GET','crew/pairs?from=%d&to=%d'%(int(time.time()*1000)-86400000,int(time.time()*1000)+86400000*3),None,cka);pid=[x['id'] for x in j['rows'] if x['code']=='T162-TEST'][0];ps=[x['s'] for x in j['rows'] if x['code']=='T162-TEST'][0]
            st,j,_=call('POST','crew/assign',{'pair':pid,'pos':'CC','uid':uid},cka);chk(st==200,'시험 승무원 배정',j);st,j,_=call('POST','crew/publish',{'from':ps-3600000,'to':ps+3600000},cka);chk(st==200 and j.get('n',0)>=1,'공지',j)
            C=await open_as(ckc,1440,900,'crw');await A.wait_for_timeout(300);await C.wait_for_selector('.cwduty',timeout=30000)
            r=await C.evaluate("({side:[...document.querySelectorAll('#cwSide .gwnav button span')].map(x=>x.textContent),duty:[...document.querySelectorAll('.cwduty')].map(x=>x.innerText.replace(/\\s+/g,' ')),ack:!!document.querySelector('#cwBar [data-cw=ackall]')})")
            chk(r['side']==['내 스케줄','희망 휴무','근무 교환'] and any('T162-TEST' in x and '미확인' in x for x in r['duty']) and r['ack'],'승무원: 내 스케줄 · 공지된 근무 · 수령 확인 대기',r);await layout(C,'내 스케줄 PC','#pCrw')
            await C.click('#cwBar [data-cw=ackall]');await C.wait_for_timeout(1500);t=await C.inner_text('#cwMain');chk('미확인' not in t,'수령 확인 → 표시 없어짐')
            # 날짜에 따라 시연 근무가 그 시간에 겹칠 수 있음 — 받을 사람(탁예나)의 겹치는 근무를 비워 둠(시험 전제)
            st,pp,_=call('GET','crew/people',None,cka);tk=[x['uid'] for x in pp['rows'] if x['nm']=='탁예나']
            if tk:
                st,dd,_=call('GET','crew/duties?from=%d&to=%d'%(ps-86400000*2,ps+86400000*2),None,cka)
                for x in (dd.get('rows') or []):
                    if x[1]==tk[0] and x[4]>ps-86400000 and x[3]<ps+86400000: call('POST','crew/unassign',{'id':x[0]},cka)
            await C.click('[data-cw="give"]');await C.wait_for_selector('#cwGq');await C.fill('#cwGq','탁');await C.wait_for_timeout(200);await C.click('[data-cw="gto"]');await C.fill('#cwGw','(시험) 가족 행사');await C.click('[data-cw="gsend"]');await C.wait_for_timeout(2000)
            t=await C.inner_text('#cwMain');chk('탁예나' in t and '상대 수락 대기' in t,'교대 요청: 넘겨주기 → 보낸 요청에 「상대 수락 대기」',t[:300]);await layout(C,'교대 요청 PC','#pCrw')
            M=await open_as(ckc,390,844,'crw');await M.wait_for_selector('.cwduty',timeout=30000);await layout(M,'내 스케줄 휴대폰','#pCrw')
            M2=await open_as(cka,390,844,'crw');await M2.wait_for_selector('#cwMain .cwhtop',timeout=60000);await M2.click('.cwnavtg');await M2.click('#cwSide [data-v="bd"]');await M2.wait_for_selector('.cwboard',timeout=30000);r=await M2.evaluate("document.querySelectorAll('.cwhd>div').length");chk(r==4,'휴대폰 보드: 3일',r);r=await M2.evaluate("({ch:document.querySelectorAll('#cwBar [data-cw=days]').length,sw:document.querySelector('#cwMain').scrollWidth,cw:document.querySelector('#cwMain').clientWidth})");chk(r['ch']==0 and r['sw']<=r['cw']+1,'W472-09 휴대폰: 7 · 14일 칩 없음 · 가로 넘침 없음',r)
            # W480-17: 화면 글자가 아니라 실제 달력 날짜(보드 시작 시각)로 차이를 셈 — 월말에도 정확히 3일
            q0=await M2.evaluate("__CW.d0");await M2.click('#cwMain .cwrange [data-cw=mv][data-v="1"]');await M2.wait_for_timeout(1500);q1=await M2.evaluate("__CW.d0");r=await M2.evaluate("document.querySelectorAll('.cwhd>div').length")
            chk(r==4 and q1-q0==3*86400000,'W473-12 휴대폰 실제 ▶ 단추: 정확히 3일 이동 · 3일 유지',[q0,q1,r])
            # W473-08: PC 14일 → 390px로 줄이면 바로 3일, ▶는 3일씩
            W=await open_as(cka,1440,900,'crw');await W.wait_for_selector('#cwMain .cwhtop',timeout=60000);await W.click('#cwSide [data-v="bd"]');await W.wait_for_selector('.cwboard',timeout=30000);await W.click('[data-cw="days"][data-v="14"]');await W.wait_for_timeout(1500);await W.set_viewport_size({'width':390,'height':844});await W.wait_for_timeout(2500)
            r=await W.evaluate("({n:document.querySelectorAll('.cwhd>div').length,ch:document.querySelectorAll('[data-cw=days]').length})");e0=await W.evaluate("__CW.d0");await W.click('#cwMain .cwrange [data-cw=mv][data-v="1"]');await W.wait_for_timeout(1500);e1=await W.evaluate("__CW.d0")
            chk(r['n']==4 and r['ch']==0 and e1-e0==3*86400000,'W473-08 PC 14일 → 휴대폰 너비: 바로 3일 · 칩 없음 · ▶ 정확히 3일 이동',[r,e0,e1])
            t=await M.inner_text('#cwMain');chk('오늘까지' in t,'W472-01 내 스케줄: 최근 28일은 오늘까지 기준',t[:200]);await layout(M2,'스케줄 보드 휴대폰','#pCrw')
            await M2.evaluate("document.querySelector('#cwSide [data-v=lm]').click()");await M2.wait_for_selector('.cwlm',timeout=15000);await layout(M2,'지난달 스케줄 휴대폰','#pCrw')
            await M2.evaluate("document.querySelector('#cwSide [data-v=lg]').click()");await M2.wait_for_selector('.cwlg',timeout=15000);await layout(M2,'수정 이력 휴대폰','#pCrw');await M2.screenshot(path=os.path.join(HERE,'shot162_mlg.png'))
            await M2.screenshot(path=os.path.join(HERE,'shot162_mobile.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    import sys as _s
    print(f'\n== shot162: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: _s.exit(1)
asyncio.run(main())
