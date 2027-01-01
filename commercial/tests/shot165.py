# 3.49.0 인사 변동 · 보직자 월 한도 화면: 승무원 명부(등급 · 기종 · 월 한도 · 근무할 수 없는 기간) · 편성 필요의 「인사 변동」 자동 교체 · 인사 관리 징계(정직) 발령 · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8835;URL=f'http://localhost:{PORT}/'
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
        st,pp,_=call('GET','crew/people',None,cka);cc=[x for x in pp['rows'] if x['job']=='cc' and x['on']]
        chk(len(cc)>=3,'시연 객실승무원 3명 이상',len(cc))
        now=int(time.time()*1000);D=86400000;Hh=3600000;d0=(now//D+20)*D;dstr=lambda ms:time.strftime('%Y-%m-%d',time.gmtime((ms+9*Hh)/1000))
        mk=lambda c,s:{'code':c,'kind':'flt','s':s,'e':s+7*Hh,'acType':'B738','base':cc[0]['base'] or 'ICN','need':{'CC':1},'legs':[{'fl':'TW3','dep':s+2*Hh,'arr':s+6*Hh,'from':'ICN','to':'CJU'}]}
        st,pr,_=call('POST','crew/pairs',{'rows':[mk('HR1',d0)]},cka);X=cc[0];st,a1,_=call('POST','crew/assign',{'pair':pr['ids'][0],'pos':'CC','uid':X['uid']},cka)
        st,mv,_=call('POST','hr/moves',{'uid':X['uid'],'d':dstr(d0-D),'kind':'leave','chg':{'ltype':'child'},'note':'휴직'},cka);st,hc,_=call('GET','crew/hrconf',None,cka)
        chk(a1.get('ok') and mv.get('ok') and any(r['uid']==X['uid'] for r in hc['rows']),'준비: 배정 뒤 예정 휴직 발령 → 인사 변동 1건',[a1,mv,hc['rows'][:1]])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            async def cfm(pg):
                await pg.wait_for_selector('#cfm:not([hidden])',timeout=15000);q=await pg.inner_text('#cfmMsg');await pg.click('#cfmOk');return q
            async def layout(pg,tag,sel):
                r=await pg.evaluate("""(sel)=>{const sw=document.documentElement.scrollWidth,iw=innerWidth,bt=[...document.querySelectorAll(sel+' .btn,'+sel+' .wkpick')].filter(x=>x.offsetParent).filter(x=>{const r=x.getBoundingClientRect();return r.height>40;}).map(x=>x.innerText);return {sw,iw,wrap:bt.slice(0,5)};}""",sel)
                chk(r['sw']<=r['iw'] and not r['wrap'],f'{tag}: 가로 스크롤 없음 · 단추 글자 줄바꿈 없음',r)
            A=await open_as(cka,1440,900,'crw');await A.wait_for_selector('#cwSide [data-v="rs"]',timeout=30000)
            t=await A.inner_text('#cwSide');chk('승무원 명부' in t,'메뉴: 승무원 명부',t[:200])
            # 편성 필요: 인사 변동 → 자동 교체
            await A.click('#cwSide [data-v="al"]');await A.wait_for_selector('.cwhcH',timeout=30000);t=await A.inner_text('#cwMain')
            chk('인사 · 휴가 · 자격으로 변경해야 할 근무 2건' in t and X['nm'] in t and '휴직' in t and '휴가(연차)' in t,'편성 필요: 인사 · 휴가 변동 카드(휴직 + 시연 자료의 승인된 연차와 겹친 근무 = 2건)',t[:300])
            await layout(A,'편성 필요(인사 변동) PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot165_hc.png'),full_page=True)
            await A.evaluate("(n=>[...document.querySelectorAll('.cwhc, .cwal, article')].find(c=>c.innerText.includes(n)&&c.querySelector('[data-cw=hcfix]')).querySelector('[data-cw=hcfix]').click())("+json.dumps(X['nm'])+")");q=await cfm(A);await A.wait_for_timeout(2500);st,hc2,_=call('GET','crew/hrconf',None,cka);st,ps,_=call('GET','crew/pairs?from=%d&to=%d'%(d0-D,d0+D),None,cka);P=[x for x in ps['rows'] if x['id']==pr['ids'][0]][0]
            cr=[c for c in P['crew'] if c['st']!='cancel']
            chk(X['nm'] in q and '→' in q and not any(r['uid']==X['uid'] for r in hc2['rows']) and len(cr)==1 and cr[0]['uid']!=X['uid'],'자동 교체: 확인 창(A → B) · 휴직자 해제 · 다른 사람 배정 · 인사 변동 0건',[q[:120],cr])
            # 승무원 명부: 근무할 수 없는 기간 · 월 한도 저장
            await A.click('#cwSide [data-v="rs"]');await A.wait_for_selector('.cwrs',timeout=30000);await A.click('[data-cw="rsf"][data-v="away"]');await A.wait_for_timeout(300);t=await A.inner_text('#cwMain')
            chk(X['nm'] in t and '휴직' in t,'명부: 「근무할 수 없는 기간 있음」 칩에 휴직자 · 기간 표시',t[t.find('승무원'):][:300])
            await A.click('[data-cw="rsf"][data-v=""]');await A.fill('#cwRsQ',cc[1]['nm']);await A.press('#cwRsQ','Enter');await A.wait_for_timeout(300)
            await A.click(f'[data-cw="rsed"][data-v="{cc[1]["uid"]}"]');await A.wait_for_selector('#cwRsCap');await A.fill('#cwRsCap','40');await A.click('[data-cw="rssave"]');await A.wait_for_timeout(1500)
            st,pp2,_=call('GET','crew/people',None,cka);y=[x for x in pp2['rows'] if x['uid']==cc[1]['uid']][0];t=await A.inner_text('#cwMain')
            chk(y['cap']==40 and '40시간' in t,'명부: 보직자 월 한도 40시간 저장 · 표시',[y['cap'],t[-200:]])
            await layout(A,'승무원 명부 PC','#pCrw');await A.screenshot(path=os.path.join(HERE,'shot165_rs.png'),full_page=True)
            # 인사 관리: 징계(정직) 발령
            H2=await open_as(cka,1440,900,'hrm');await H2.wait_for_selector('#hmRows .hmrow',timeout=30000);Z=cc[2]
            await H2.click(f'#hmRows [data-id="{Z["uid"]}"]');await H2.wait_for_selector('[data-hm="mk"][data-v="disc"]',timeout=20000);await H2.click('[data-hm="mk"][data-v="disc"]');await H2.click('[data-hm="dt"][data-v="susp"]')
            await H2.fill('#hmMd',dstr(d0+2*D));await H2.fill('#hmMd2',dstr(d0+4*D));await H2.click('[data-hm="mgo"]');await H2.wait_for_timeout(2000);t=await H2.inner_text('#hmCard')
            st,pp3,_=call('GET','crew/people',None,cka);z=[x for x in pp3['rows'] if x['uid']==Z['uid']][0]
            chk('징계' in t and '정직' in t and z.get('away') and any('정직' in a[2] for a in z['away']),'인사 관리: 징계(정직) 발령 → 이력 표시 · 명부에 정직 기간',[t[t.find('발령 이력'):][:200],z.get('away')])
            await layout(H2,'인사 관리 징계 PC','#pHrm')
            M=await open_as(cka,390,844,'crw');await M.evaluate("__CW.view='rs';__cwLoad()");await M.wait_for_selector('.cwrs',timeout=30000);await layout(M,'승무원 명부 휴대폰','#pCrw');await M.screenshot(path=os.path.join(HERE,'shot165_mrs.png'),full_page=True)
            await b.close()
        chk(not E,'화면 오류 없음',E[:5])
    finally:
        srv.terminate()
    print(f'\n== shot165: {"FAIL "+str(len(bad)) if bad else "모두 통과"}',bad)
    if bad: import sys;sys.exit(1)
asyncio.run(main())
