# 3.63.0 인사 기록(가족 · 학력 · 경력 · 자격 · 어학 · 병역 · 포상 · 주소) — 인사 카드 · 내 정보 · 자격 만료 → 인원 현황 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8881;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('nm')][0]
        d=time.strftime('%Y-%m-%d',time.gmtime(time.time()+9*3600+20*86400))
        s1,_,_=call('POST','hr/prof',{'uid':P['id'],'sec':'edu','data':[{'lv':'ba','sch':'한국항공대학교','maj':'항공운항학과','d1':'2008-03','d2':'2012-02','st':'grad'}]},ck);chk(s1==200,'학력 저장(API)',s1)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('hrm')");await A.wait_for_selector('#hmQ',timeout=30000);await A.fill('#hmQ',P['nm']);await A.wait_for_timeout(300)
                await A.click(f'.hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('#rcBox_hm .rctabs',timeout=10000)
                tabs=await A.evaluate("[...document.querySelectorAll('#rcBox_hm .rctabs .wkpick')].map(x=>x.textContent.trim())")
                chk(len(tabs)==9 and tabs[0].startswith('가족') and any(t.startswith('학력') and t.endswith('1') for t in tabs),f'{dv}: 인사 기록 칸 9개 · 학력 1건 표시',tabs)
                await A.click('#rcBox_hm [data-rc=tab][data-v=edu]');t=await A.inner_text('#rcBox_hm .rclist');chk('한국항공대학교' in t and '2008-03 ~ 2012-02' in t and '졸업' in t,f'{dv}: 학력 줄(학교 · 기간 · 상태)',t)
                if dv=='PC':
                    await A.click('#rcBox_hm [data-rc=tab][data-v=fam]');await A.click('#rcBox_hm [data-rc=ed][data-i="-1"]');await A.wait_for_selector('.rced',timeout=5000)
                    await A.click('.rced [data-rcd=go]');m=await A.inner_text('#rcDm');chk('이름' in m,'PC: 필수 칸(이름) 비면 안내',m)
                    await A.click('.rced [data-rcc=rel] [data-v=sp]');await A.fill('.rced [data-rcf=nm]','김하늘');await A.fill('.rced [data-rcf=birth]','1988-04-01');await A.check('.rced [data-rcf=dep]')
                    await A.screenshot(path=os.path.join(HERE,'shot176_dlg.png'))
                    await A.click('.rced [data-rcd=go]');await A.wait_for_selector('#rcBox_hm .rcrow',timeout=5000);t=await A.inner_text('#rcBox_hm .rclist')
                    chk('배우자 · 김하늘' in t and '1988-04-01' in t and '부양' in t,'PC: 가족 넣기 → 목록에 관계 · 이름 · 생년월일 · 부양',t)
                    await A.click('#rcBox_hm [data-rc=tab][data-v=lic]');await A.click('#rcBox_hm [data-rc=ed][data-i="-1"]');await A.wait_for_selector('.rced',timeout=5000)
                    await A.fill('.rced [data-rcf=nm]','항공무선통신사');await A.fill('.rced [data-rcf=d2]',d);await A.click('.rced [data-rcd=go]');await A.wait_for_selector('#rcBox_hm .rcrow',timeout=5000)
                    await A.click('#rcBox_hm [data-rc=tab][data-v=mil]');await A.click('#rcBox_hm [data-rc=ed][data-i="-1"]');await A.wait_for_selector('.rced',timeout=5000)
                    await A.click('.rced [data-rcc=st] [data-v=done]');await A.click('.rced [data-rcc=br] [data-v=af]');await A.fill('.rced [data-rcf=rk]','병장');await A.click('.rced [data-rcd=go]');await A.wait_for_timeout(800)
                    t=await A.inner_text('#rcBox_hm .rcdl');chk('군필' in t and '공군' in t and '병장' in t,'PC: 병역(한 묶음) 고치기',t)
                    await A.click('#rcBox_hm [data-rc=tab][data-v=ev]');await A.click('#rcBox_hm [data-rc=ed][data-i="-1"]');await A.wait_for_selector('.rced',timeout=5000)   # 3.70.0 평가사항
                    await A.click('.rced [data-rcc=per] [data-v=yr]');await A.click('.rced [data-rcc=kind] [data-v=perf]');await A.click('.rced [data-rcc=g] [data-v=A]');await A.fill('.rced [data-rcf=y]','2025');await A.fill('.rced [data-rcf=sc]','88');await A.fill('.rced [data-rcf=by]','팀장');await A.click('.rced [data-rcd=go]');await A.wait_for_selector('#rcBox_hm .rcrow',timeout=5000)
                    t=await A.inner_text('#rcBox_hm .rclist');chk('2025' in t and '연간' in t and '업적 평가' in t and 'A' in t,'PC: 3.70.0 평가사항 추가(연도 · 기간 · 종류 · 등급 · 점수 · 평가자)',t)
                    await A.click('#rcBox_hm [data-rc=tab][data-v=fam]');await A.screenshot(path=os.path.join(HERE,'shot176_card.png'))
                    await A.click('[data-hm=stat]');await A.wait_for_selector('.hstiles',timeout=10000);t=await A.evaluate("[...document.querySelectorAll('.mysec')].map(s=>s.innerText).find(x=>x.includes('자격 · 어학 · 교육 만료'))||''")
                    chk(P['nm'] in t and '항공무선통신사' in t and d in t,'PC: 인원 현황 → 자격 · 어학 만료 예정',t[:200])
                else:
                    await A.click('#rcBox_hm [data-rc=tab][data-v=fam]');n=await A.evaluate("document.querySelectorAll('#rcBox_hm .rcrow').length");chk(n==1,f'{dv}: PC에서 넣은 가족 1건',n)
                    await A.click('#rcBox_hm [data-rc=ed][data-i="0"]');await A.wait_for_selector('.rced',timeout=5000)
                    o=await A.evaluate("(()=>{const d=document.querySelector('.rced');const r=d.getBoundingClientRect();return {w:r.width,vw:innerWidth,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}})()")
                    chk(o['w']<=o['vw'] and o['sw']<=o['cw'],f'{dv}: 고치기 창이 화면 안',o);await A.screenshot(path=os.path.join(HERE,'shot176_phdlg.png'));await A.click('.rced [data-rcd=x]')
                    await A.click('#rcBox_hm [data-rc=tab][data-v=lic]')
                    wr=await A.evaluate("[...document.querySelectorAll('#rcBox_hm .nw')].filter(e=>e.getClientRects().length>1).length");chk(wr==0,f'{dv}: 날짜 줄바꿈 없음',wr)
                    cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 가로 스크롤 없음');await A.screenshot(path=os.path.join(HERE,'shot176_ph.png'),full_page=False)
                await A.evaluate("go('my')");await A.wait_for_selector('#rcBox_my .rctabs',timeout=15000);n=await A.evaluate("document.querySelectorAll('#rcBox_my .rctabs .wkpick').length");chk(n==9,f'{dv}: 내 정보에도 인사 기록',n)
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot176:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
