# 3.41.0: Garrula — 서버 없이: 내 글 수정(글 아래 「수정됨」) · 삭제 · 이모지 반응 · @ 고르기 / 서버: @언급 알림 · 언급 모아 보기 · @채널 · 채널 밖 사람 초대 묻기 · 회사 이모지 · 상태 · 고정 · 저장 · 알림 끄기 · 남의 글 고정 권한
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8796;URL=f'http://localhost:{PORT}/'
FILE='file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # ── 서버 없이(파일판)
        cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true');L=await cx.new_page();L.on('pageerror',lambda e:E.append(str(e)))
        await L.route(re.compile(r'https://.*'),lambda r:r.abort());await L.goto(FILE);await L.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await L.wait_for_timeout(800)
        await L.evaluate("DB.ui.me=DB.ui.me||'메이커';go('msg')");await L.wait_for_timeout(300);await L.click('.mgci[data-c="d:영업기획팀"]')
        await L.fill('#mgIn','@정');await L.wait_for_timeout(200)
        r=await L.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button b')].map(x=>x.textContent)");chk('정하늘' in r,'서버 없이: @정 → 사람 목록',r)
        await L.keyboard.press('Enter');chk((await L.input_value('#mgIn'))=='@정하늘 ','Enter → 「@정하늘 」 넣음',await L.input_value('#mgIn'))
        await L.type('#mgIn','회의자료 오탈자 있습니다');await L.press('#mgIn','Enter');await L.wait_for_timeout(300)
        r=await L.evaluate("(()=>{const p=[...document.querySelectorAll('#mgFeed .mgp')].pop();return {at:!!p.querySelector('.mgat'),edit:!!p.querySelector('.mgacts [data-act=\"edit\"]')};})()")
        chk(r['at'] and r['edit'],'@이름 강조 · 내 글에 「수정」',r)
        await L.hover('#mgFeed .mgp:last-child');await L.click('#mgFeed .mgp:last-child .mgacts [data-act="edit"]');await L.fill('#mgEd','@정하늘 회의자료 오탈자 2곳 있습니다');await L.press('#mgEd','Enter');await L.wait_for_timeout(300)
        r=await L.evaluate("(()=>{const p=[...document.querySelectorAll('#mgFeed .mgp')].pop();return {tx:p.querySelector('.mgtx').textContent,ed:(p.querySelector('.mged2')||{}).textContent,after:!!p.querySelector('.mgtx+.mged2')};})()")
        chk('2곳' in r['tx'] and r['ed']=='수정됨' and r['after'],'서버 없이: 수정 → 글 아래 「수정됨」',r)
        await L.hover('#mgFeed .mgp:last-child');await L.click('#mgFeed .mgp:last-child .mgacts [data-act="pick"]');await L.click('#mgPop [data-k="🔥"]');await L.wait_for_timeout(200)
        chk(await L.evaluate("!![...document.querySelectorAll('#mgFeed .mgp:last-child .mgchip')].find(x=>x.textContent.indexOf('🔥 1')>=0)"),'서버 없이: 😀＋ → 🔥 반응')
        n0=await L.evaluate("document.querySelectorAll('#mgFeed .mgp').length")
        await L.hover('#mgFeed .mgp:last-child');await L.click('#mgFeed .mgp:last-child .mgacts [data-act="more"]');await L.click('#mgPop [data-m="del"]');await L.click('#cfmOk');await L.wait_for_timeout(300)
        chk(await L.evaluate("document.querySelectorAll('#mgFeed .mgp').length")==n0-1,'서버 없이: ⋯ → 삭제')
        r=await L.evaluate("(()=>{const p=document.querySelector('#mgFeed .mgp:not(.cont)');return p.dataset.id&&!!p.querySelector('[data-act=\"edit\"]');})()");chk(not r,'남의 글에는 「수정」 없음')
        await cx.close()
        # ── 서버
        srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
        H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
        def call(m,pth,body=None,ck=None):
            rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
            try:
                with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
            except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
        try:
            st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
            st,j,_=call('POST','admin/users',{'lid':'sd0102','nm':'김지점','dept':'인천공항지점','stn':'ICN'},cka);tmp=j['tmp']
            st,j,c=call('POST','login',{'lid':'sd0102','pw':tmp});ckb=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Kim-branch-77'},ckb)
            st,j,_=call('GET','sync?ev=0',None,ckb);bid=j['me']['id']
            async def page(ck,w=1440,h=900,mob=False):
                cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__g.GS.chans.length",timeout=180000);await pg.evaluate("go('msg')");await pg.wait_for_timeout(500);return pg
            A=await page(cka);B=await page(ckb,390,844,True)
            # 채널 밖 사람 부르기 → 초대 묻기
            await A.click('.mgci[data-c="demo_c1"]');await A.fill('#mgIn','@김지');await A.wait_for_timeout(200)
            r=await A.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button')].map(x=>x.textContent)");chk(any('김지점' in x and '채널 밖' in x for x in r),'@ 목록: 채널 밖 사람 표시',r)
            await A.keyboard.press('Enter');await A.type('#mgIn','1월 단체 카운터 인원 확인 부탁드립니다');await A.press('#mgIn','Enter')
            await A.wait_for_selector('#cfm:not([hidden])',timeout=5000);chk('채널에 초대하시겠습니까' in await A.inner_text('#cfmMsg'),'채널 밖 사람을 부르면 초대할지 묻기')
            await A.click('#cfmOk');await A.wait_for_timeout(1200)
            st,j,_=call('GET','sync?ev=0',None,ckb);chk(any(c['id']=='demo_c1' and c['in'] for c in j['chans']),'「예」 → B가 채널에 초대됨')
            st,j,_=call('GET','mentions',None,ckb);chk(any('카운터 인원' in m['x'] for m in j['msgs']),'B: 「＠ 언급」에 모임(서버)',[m['x'] for m in j['msgs']])
            # B 화면: 언급 → 알림 · 모아 보기
            await A.fill('#mgIn','@김지점 오늘 15시까지 회신 부탁드립니다');await A.press('#mgIn','Enter')
            await B.wait_for_function("(()=>{const t=document.querySelector('#toastBox.on .nt');return t&&t.textContent.indexOf('15시까지')>=0;})()",timeout=15000);chk(True,'B: 나를 멘션한 글 → 화면 알림')
            await B.tap('#mgQuick [data-act="vment"]');await B.wait_for_timeout(1200)
            r=await B.evaluate("[...document.querySelectorAll('#mgFeed .mgsr .mgtx')].map(x=>x.textContent)");chk(len(r)>=2,'B: 「＠ 언급」 화면',r)
            chk(await B.evaluate("!!document.querySelector('#mgFeed .mgat.me')"),'B: 내 이름 강조')
            await B.tap('#mgFeed .mgsr .mgsrh');await B.wait_for_timeout(1500);chk(await B.evaluate("window.__g.cur()")=='demo_c1','언급 → 그 채널로 이동')
            # @채널
            st,j,_=call('POST','msgs',{'ch':'demo_c1','x':'@채널 내일 회의 10시입니다'},cka);st,j,_=call('GET','mentions',None,ckb);chk(any('@채널' in m['x'] for m in j['msgs']),'@채널 → 멤버 모두의 언급에')
            # 회사 이모지
            st,j,_=call('POST','emoji',{'nm':'정시출발','img':PNG},ckb);eid=j.get('id');chk(st==200,'회사 이모지 등록(일반 직원)',[st,j])
            st,j,_=call('POST','emoji',{'nm':'나쁜그림','img':'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='},ckb);chk(st==400,'SVG 그림 거부',st)
            st,j,_=call('POST','emoji',{'nm':'정시출발','img':PNG},cka);chk(st==400,'같은 이름 거부',st)
            mid=[m for m in call('GET','chans/demo_c1/msgs',None,cka)[1]['msgs'] if '15시까지' in m['x']][0]['id']
            st,j,_=call('POST',f'msgs/{mid}/react',{'k':'c:'+eid},ckb);chk(st==200,'회사 이모지로 반응',st)
            st,j,_=call('POST',f'msgs/{mid}/react',{'k':'c:e000000000000000000'},ckb);chk(st==400,'없는 이모지 반응 거부',st)
            await A.wait_for_function(f"!!document.querySelector('.mgp[data-id=\"{mid}\"] .mgchip img.gemj')",timeout=15000);chk(True,'A: 회사 이모지 반응이 그림으로 보임')
            await A.hover(f'.mgp[data-id="{mid}"]');await A.click(f'.mgp[data-id="{mid}"] .mgacts [data-act="pick"]');chk(await A.evaluate("!!document.querySelector('#mgPop .geg.cus img')"),'반응 고르기에 회사 이모지');await A.keyboard.press('Escape')
            # 상태
            st,j,_=call('POST','me/status',{'st':'meet','txt':'15시까지'},ckb);await A.wait_for_function(f"(window.__g.GS.users.find(u=>u.id==='{bid}')||{{}}).st==='meet'",timeout=15000)
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.fill('#gOq','김지점');chk(await A.evaluate("!!document.querySelector('.gp:not([hidden]) .gst')"),'B 상태(📅 회의 중)가 조직도에 보임');await A.click('#mgDx')
            # 고정(멤버) · 저장 · 알림 끄기
            await A.hover(f'.mgp[data-id="{mid}"]');await A.click(f'.mgp[data-id="{mid}"] .mgacts [data-act="more"]');await A.click('#mgPop [data-m="pin"]');await A.wait_for_timeout(1500)
            chk(await A.evaluate("!!document.querySelector('#mgHead [data-act=\"vpins\"]')"),'고정 → 채널 위 📌 단추')
            await A.click('#mgHead [data-act="vpins"]');await A.wait_for_timeout(800);chk(await A.evaluate("document.querySelectorAll('#mgFeed .mgsr').length")==1,'📌 고정 메시지 모아 보기')
            st,j,_=call('POST',f'msgs/{mid}/save',None,ckb);st,j,_=call('GET','saved',None,ckb);chk(any(m['id']==mid for m in j['msgs']),'저장 → 「🔖 저장」(나만)')
            st,j,_=call('GET','saved',None,cka);chk(not any(m['id']==mid for m in j['msgs']),'남의 저장은 안 보임')
            st,j,_=call('POST','chans/demo_c1/mute',{'on':True},ckb);st,j,_=call('GET','sync?ev=0',None,ckb);chk([c for c in j['chans'] if c['id']=='demo_c1'][0]['mute']==1,'채널 알림 끄기')
            # 권한: 멤버 아닌 채널 고정 · 저장 · 언급 조회 불가
            pm=call('GET','chans/demo_c3/msgs',None,cka)[1]['msgs'][0]['id']
            st,j,_=call('POST',f'msgs/{pm}/pin',None,ckb);chk(st==404,'B: 비공개 채널 글 고정 불가',st)
            st,j,_=call('POST',f'msgs/{pm}/save',None,ckb);chk(st==404,'B: 비공개 채널 글 저장 불가',st)
            st,j,_=call('GET','chans/demo_c3/pins',None,ckb);chk(st==404,'B: 비공개 채널 고정 목록 불가',st)
            # 서버: 남의 글 수정 불가 · 내 글 수정 → 수정됨
            st,j,_=call('PATCH',f'msgs/{mid}',{'x':'변조'},ckb);chk(st==403,'B: 남의 글 수정 불가',st)
            r=await B.evaluate("document.documentElement.scrollWidth-innerWidth");chk(r<=1,'B 휴대폰 가로 넘침 없음',r)
            chk(not E,'페이지 오류 없음',E[:3])
        finally: srv.terminate()
        await b.close()
    print('결과:', '통과' if not bad else '실패 %d건'%len(bad), bad)
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
