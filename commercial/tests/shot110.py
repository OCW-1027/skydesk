# 3.42.0: Garrula — 접속 표시(초록 · 노랑) · 시연판 상태 · @본부/부서/파트 · 나에게 보내기 · 할 일 체크(수정됨 안 붙음) · 꾸미기(이 기기 저장) · 파트 채널 · 시연판 → 로그인으로 돌아가기 · 설정 「Garrula」
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse,base64,struct,zlib
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8795;URL=f'http://localhost:{PORT}/'
FILE='file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
def png(w,h,rgb):
    raw=b''.join(b'\x00'+bytes(rgb)*w for _ in range(h));ck=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ck(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ck(b'IDAT',zlib.compress(raw))+ck(b'IEND',b'')
PHOTO='/tmp/g342_photo.png';open(PHOTO,'wb').write(png(320,200,(120,170,210)))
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
        await L.evaluate("DB.ui.me=DB.ui.me||'메이커';go('msg')");await L.wait_for_timeout(300)
        r=await L.evaluate("({me:!!document.querySelector('#mgMe .gmec'),st:!document.querySelector('#mgQuick [data-act=\"status\"]').hidden&&!document.getElementById('mgQuick').hidden,look:!!document.querySelector('#mgQuick [data-act=\"look\"]'),srv:[...document.querySelectorAll('#mgQuick .gsrv')].every(x=>x.hidden)})")
        chk(r['me'] and r['st'] and r['look'] and r['srv'],'시연판: 내 이름 메뉴 · 상태 · 꾸미기 단추(언급 · 저장은 서버판만)',r)
        await L.click('.mgci[data-c="d:영업기획팀"]');await L.wait_for_timeout(200)
        r=await L.evaluate("({dots:document.querySelectorAll('#mgFeed .gpd').length,me:!!document.querySelector('#mgMe .gpd.p1')})");chk(r['dots']>0 and r['me'],'시연판: 접속 점(가상 직원 · 나)',r)
        await L.click('#mgQuick [data-act="status"]');await L.fill('#gStT','15시까지');await L.click('#mgDc [data-st="meet"]');await L.wait_for_timeout(200)
        r=await L.evaluate("({chip:document.querySelector('#mgMe small').textContent,saved:JSON.stringify(DB.ui)})");chk('회의' in r['chip'] and 'meet' in r['saved'],'시연판: 내 상태 바꾸기 → 내 메뉴에 📅 회의 중',r)
        await L.fill('#mgIn','@영업');await L.wait_for_timeout(200)
        r=await L.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button')].map(x=>x.textContent)");chk(any('영업기획팀' in x and '전원에게 알림' in x for x in r) and any('영업본부' in x for x in r)==False,'@영업 → 부서 「영업기획팀 · n명 전원에게 알림」(시연판에는 본부 없음)',r)
        await L.evaluate("(()=>{const i=[...document.querySelectorAll('.mgatl:not([hidden]) button')].findIndex(x=>x.textContent.indexOf('전원에게')>=0);document.querySelectorAll('.mgatl:not([hidden]) button')[i].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));})()")
        chk((await L.input_value('#mgIn'))=='@영업기획팀 ','선택하면 「@영업기획팀 」',await L.input_value('#mgIn'))
        await L.type('#mgIn','주간 회의 자료 올렸습니다');await L.press('#mgIn','Enter');await L.wait_for_timeout(300)
        r=await L.evaluate("(()=>{const p=[...document.querySelectorAll('#mgFeed .mgp')].pop();return {grp:!!p.querySelector('.mgat.grp.me'),own:p.classList.contains('own'),st:!!p.querySelector('.mgph .gst')};})()");chk(r['grp'] and r['own'] and r['st'],'@부서 강조(내 부서) · 내 글 · 이름 옆 상태',r)
        # 내 이름 → 나에게 보내기
        await L.click('#mgFeed .mgp.own:not(.cont) .mgph b[data-act="prof"]');await L.wait_for_timeout(300)
        r=await L.evaluate("({c:__g.cur(),h:document.querySelector('#mgHead .mgtt b').textContent,ph:document.getElementById('mgIn').placeholder,fb:!!document.querySelector('#mgFeed .gsfb')})");chk(r['c']=='dm:ME' and '내 메모' in r['h'] and '[ ]' in r['ph'] and r['fb'],'내 이름 누르면 「📝 나에게 보내기」',r)
        await L.click('.gsfb [data-act="addtodo"]');chk((await L.input_value('#mgIn'))=='[ ] ','「＋ 할 일 칸」 → 「[ ] 」')
        await L.fill('#mgIn','[ ] 동계 보고서 제출\n[ ] 노선 회의 준비\n메모: https://drive.google.com/x');await L.click('#mgSend');await L.wait_for_timeout(300)
        r=await L.evaluate("(()=>{const p=[...document.querySelectorAll('#mgFeed .mgp')].pop();return {n:p.querySelectorAll('button.gckb').length,link:!!p.querySelector('.mgfile'),left:(document.querySelector('.gsfb [data-v=\"todo\"] b')||{}).textContent};})()");chk(r['n']==2 and r['link'] and r['left']=='2','할 일 체크 칸 2개 · 자료 카드 · 「할 일 2」',r)
        await L.click('#mgFeed .mgp:last-child button.gckb[data-ln="0"]');await L.wait_for_timeout(300)
        r=await L.evaluate("(()=>{const p=[...document.querySelectorAll('#mgFeed .mgp')].pop();return {on:p.querySelectorAll('.gck.on').length,ed:!!p.querySelector('.mged2'),left:(document.querySelector('.gsfb [data-v=\"todo\"] b')||{}).textContent};})()");chk(r['on']==1 and not r['ed'] and r['left']=='1','체크 → 줄 긋기 · 「수정됨」 안 붙음 · 남은 할 일 1',r)
        await L.click('.gsfb [data-v="link"]');r=await L.evaluate("document.querySelectorAll('#mgFeed .mgp').length");chk(r==1,'「🔗 링크」만 보기',r)
        r=await L.evaluate("!!document.querySelector('.mgci.gself.on')");chk(r,'왼쪽 「📝 나에게 보내기」 선택 표시')
        # 꾸미기
        await L.click('#mgQuick [data-act="look"]');await L.wait_for_timeout(200);chk(await L.evaluate("document.querySelectorAll('#mgDc .glks').length")==12,'꾸미기: 하늘 · 밝은 회색 · 내 사진 · 직접 만들기 + 색 8개')
        await L.click('#mgDc [data-th="night"]');await L.wait_for_timeout(200)
        r=await L.evaluate("({c:document.getElementById('pgMsg').className,ls:localStorage.getItem('garrula.look.local')})");chk('gdk' in r['c'] and 'gnight' in r['c'] and 'night' in (r['ls'] or ''),'밤하늘 → 어두운 테마 · 이 기기 저장',r)
        await L.click('.gltab [data-t="co"]');await L.click('[data-fn="jua"]');await L.click('[data-g="fz"] [data-v="l"]');await L.wait_for_timeout(200)
        r=await L.evaluate("({c:document.getElementById('pgMsg').className,f:getComputedStyle(document.querySelector('#mgFeed .mgtx')).fontSize})");chk('gfont' in r['c'] and r['f']=='17.5px','글꼴 · 글자 크기(크게 17.5px)',r)
        await L.set_input_files('#gLkF',PHOTO);await L.wait_for_function("document.getElementById('pgMsg').classList.contains('gph1')&&document.getElementById('pgMsg').style.getPropertyValue('--gphoto').indexOf('blob:')>=0",timeout=8000)
        r=await L.evaluate("({ph:document.getElementById('pgMsg').style.getPropertyValue('--gphoto'),ls:JSON.parse(localStorage.getItem('garrula.look.local')).photo})");chk(r['ph'].startswith('url("blob:') and r['ls']==1,'배경 사진 → 이 기기(IndexedDB) · blob 주소로 표시',r)
        await L.evaluate("(()=>{const i=document.querySelector('[data-r=dim]');i.value=70;i.dispatchEvent(new Event('input'));})()");r=await L.evaluate("document.getElementById('pgMsg').style.getPropertyValue('--gdim')");chk(r=='0.7','덮기 조절',r)
        await L.evaluate("(()=>{const i=document.querySelector('#gLkAc');i.value='#ff6699';i.dispatchEvent(new Event('input'));})()");r=await L.evaluate("({ls:JSON.parse(localStorage.getItem('garrula.look.local')),v:document.getElementById('pgMsg').style.getPropertyValue('--gac')})");chk(r['ls']['acc']=='#ff6699' and r['ls']['th']=='photo' and r['v']=='#ff6699','내가 선택한 강조색',r)
        await L.click('#mgDx');await L.screenshot(path=os.path.join(HERE,'shot110_local_look.png'))
        # 다시 열어도 유지(이 기기)
        await L.reload();await L.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await L.evaluate("go('msg')");await L.wait_for_timeout(600)
        r=await L.evaluate("({c:document.getElementById('pgMsg').className,ph:document.getElementById('pgMsg').style.getPropertyValue('--gphoto')})");chk('gph1' in r['c'] and r['ph'].startswith('url("blob:'),'새로 고침 뒤에도 꾸미기 · 사진 유지',r)
        await L.click('#mgQuick [data-act="look"]');await L.click('#gLkR');await L.click('#cfmOk');await L.wait_for_timeout(300)
        r=await L.evaluate("({c:document.getElementById('pgMsg').className,ls:localStorage.getItem('garrula.look.local')})");chk('gph1' not in r['c'] and not r['ls'],'처음대로 → 꾸미기 · 사진 지움',r);await L.click('#mgDx')
        await L.evaluate("go('cfg')");await L.wait_for_timeout(300)
        r=await L.evaluate("({h:[...document.querySelectorAll('#pData h3')].map(x=>x.textContent).find(t=>t.indexOf('Garrula')>=0),i:document.getElementById('cfGInfo').textContent})");chk(r['h']=='Garrula(사내 메신저)' and '서버 없음' in r['i'],'설정 → 공통 → 「Garrula(사내 메신저)」 · 지금 상태',r)
        await cx.close()
        # ── 서버
        srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
        H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
        def call(m,pth,body=None,ck=None):
            rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
            try:
                with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
            except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
        def user(lid,nm,dept,**kw):
            st,j,_=call('POST','admin/users',dict({'lid':lid,'nm':nm,'dept':dept},**kw),cka);tmp=j['tmp']
            st,j,c=call('POST','login',{'lid':lid,'pw':tmp});ck=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Pw-'+lid+'-2026'},ck);return ck
        try:
            st,j,c=call('GET','cfg');chk(j.get('ver',0)>=4,'서버 구조 4 이상(파트 · 접속 표시)',j)
            st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
            ckb=user('sd0102','김지점','인천공항지점',stn='ICN',part='여객서비스파트');ckc=user('sd0201','류인사','인사팀');ckv=user('sd0301','조회만','인천공항지점',role='V')
            bid=call('GET','sync?ev=0',None,ckb)[1]['me']['id'];cid=call('GET','sync?ev=0',None,ckc)[1]['me']['id']
            # 파트 · 파트 채널
            st,j,_=call('GET','sync?ev=0',None,ckb);chk(j['me']['part']=='여객서비스파트' and any(c['id']=='p:인천공항지점›여객서비스파트' and c['k']=='part' and c['nm']=='여객서비스파트' for c in j['chans']),'B: 파트 · 파트 채널 자동',[c['id'] for c in j['chans']])
            st,j,_=call('GET','chans/'+urllib.parse.quote('p:인천공항지점›여객서비스파트')+'/msgs',None,cka);chk(st==404,'파트 밖(관리자 포함) 파트 채널 못 봄',st)
            # 접속 표시
            st,j,_=call('GET','sync?ev=0',None,cka);on=j['on'];chk(on.get(bid)==1 and on.get(cid)==1,'접속 표시: 방금 확인한 사람 = 1',on)
            chk(any(v==2 for k,v in on.items() if k.startswith('b_')) and any(v==1 for k,v in on.items() if k.startswith('b_')),'시연 직원: 접속 · 자리 비움 섞임',on)
            call('GET','sync?ev=0&idle=1',None,ckb);st,j,_=call('GET','sync?ev=0',None,cka);chk(j['on'].get(bid)==2,'B 움직임 없음(idle=1) → 2(자리 비움)',j['on'].get(bid))
            call('POST','logout',{},ckc);st,j,_=call('GET','sync?ev=0',None,cka);chk(cid not in j['on'],'C 로그아웃 → 접속 표시 꺼짐',j['on'].get(cid))
            st,j,c=call('POST','login',{'lid':'sd0201','pw':'Pw-sd0201-2026'});ckc=c.split(';')[0]
            # @부서 · @파트 · @본부
            st,j,_=call('POST','msgs',{'ch':'all','x':'@인천공항지점 동계 근무표 확인 바랍니다','ment':['d:인천공항지점']},cka);chk(j['msg']['ment']=='d:인천공항지점','@부서 → d:표시 저장',j.get('msg',{}).get('ment'))
            st,j,_=call('POST','msgs',{'ch':'all','x':'@여객서비스파트 안내 문구 변경해 주세요','ment':['p:인천공항지점›여객서비스파트','d:없는부서','h:공항서비스본부']},cka);chk(j['msg']['ment']=='p:인천공항지점›여객서비스파트','@파트만 저장(글에 없는 이름 · 없는 조직은 버림)',j.get('msg',{}).get('ment'))
            st,j,_=call('POST','msgs',{'ch':'all','x':'@공항서비스본부 연말 인사','ment':['h:공항서비스본부']},cka);chk(j['msg']['ment']=='h:공항서비스본부','@본부 저장',j.get('msg',{}).get('ment'))
            st,j,_=call('GET','mentions',None,ckb);xs=[m['x'] for m in j['msgs']];chk(any('근무표' in x for x in xs) and any('안내 문구' in x for x in xs),'B: @부서 · @파트 글이 「＠ 언급」에',xs)
            st,j,_=call('GET','mentions',None,ckc);xs=[m['x'] for m in j['msgs']];chk(not any('근무표' in x or '안내 문구' in x for x in xs),'C(다른 부서): 받지 않음',xs)
            st,j,_=call('POST','msgs',{'ch':'demo_c3','x':'@인천공항지점 비공개 회의 메모','ment':['d:인천공항지점']},cka)
            st,j,_=call('GET','mentions',None,ckb);chk(not any('비공개 회의' in m['x'] for m in j['msgs']),'B: 못 보는 비공개 채널의 @부서 글은 안 옴')
            st,j,_=call('POST','msgs',{'ch':'d:인천공항지점','x':'@인천공항지점 조회 권한 시험','ment':['d:인천공항지점']},ckv);chk(st==403,'조회 권한은 글 못 씀(@부서도)',st)
            # 나에게 보내기
            st,j,_=call('POST','dm',{'self':True},cka);sid=j['id'];st,j2,_=call('POST','dm',{'self':True},cka);chk(st==200 and j2['id']==sid,'나에게 보내기: 한 개만',[sid,j2.get('id')])
            st,j,_=call('POST','dm',{},cka);chk(st==400,'self 없이 빈 DM은 거절',st);st,j,_=call('POST','dm',{'self':'true'},cka);chk(st==400,'self는 true만',st)
            st,j,_=call('GET','sync?ev=0',None,cka);c0=[c for c in j['chans'] if c['id']==sid][0];chk(c0['k']=='dm' and c0['mem']==[call('GET','me',None,cka)[1]['me']['id']],'나만 멤버',c0)
            st,j,_=call('GET',f'chans/{sid}/msgs',None,ckb);chk(st==404,'다른 사람은 내 「나에게」 못 봄',st)
            st,j,_=call('POST','msgs',{'ch':sid,'x':'[ ] 동계 보고서\n[ ] 회의 준비'},cka);mid=j['msg']['id']
            call('PATCH',f'msgs/{mid}',{'x':'[x] 동계 보고서\n[ ] 회의 준비'},cka);st,j,_=call('GET',f'chans/{sid}/msgs',None,cka);m=[x for x in j['msgs'] if x['id']==mid][0];chk(m['ed']==0 and m['x'].startswith('[x]'),'체크만 변경하면 「수정됨」 없음',m)
            call('PATCH',f'msgs/{mid}',{'x':'[x] 동계 보고서 제출\n[ ] 회의 준비'},cka);st,j,_=call('GET',f'chans/{sid}/msgs',None,cka);m=[x for x in j['msgs'] if x['id']==mid][0];chk(m['ed']==1,'글자를 수정하면 「수정됨」',m)
            # 조직도 CSV 파트 열
            st,j,_=call('POST','admin/org',{'dry':1,'rows':[{'lid':'sd0102','nm':'김지점','hq':'공항서비스본부','dept':'인천공항지점','part':'수하물파트','stn':'ICN'}]},cka);chk(any('수하물파트' in x['to'] for x in j['move']),'조직도 CSV 「파트」 열 → 이동 미리 보기',j.get('move'))
            # ── 화면(서버)
            async def page(ck,w=1440,h=900,mob=False):
                cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__g.GS.chans.length",timeout=180000);await pg.evaluate("go('msg')");await pg.wait_for_timeout(500);return pg
            A=await page(cka);B=await page(ckb,390,844,True)
            r=await A.evaluate("({srv:[...document.querySelectorAll('#mgQuick .gsrv')].every(x=>!x.hidden),me:document.querySelector('#mgMe b').textContent})");chk(r['srv'] and r['me']=='오창우','서버판: 언급 · 저장 단추 · 내 이름 메뉴',r)
            await A.click('.mgci[data-c="all"]');await A.fill('#mgIn','@여객');await A.wait_for_timeout(200)
            r=await A.evaluate("[...document.querySelectorAll('.mgatl:not([hidden]) button')].map(x=>x.textContent)");chk(any('여객서비스파트' in x and '파트' in x and '전원에게' in x for x in r),'서버판 @여객 → 파트 선택',r)
            await A.keyboard.press('Escape');await A.fill('#mgIn','')
            await B.wait_for_timeout(3500)
            await B.evaluate("go('msg')");await B.click('.mgci[data-c="all"]') if await B.is_visible('.mgci[data-c="all"]') else None;await B.wait_for_timeout(600)
            r=await B.evaluate("({ment:[...document.querySelectorAll('#mgFeed .mgp.ment')].length,me:[...document.querySelectorAll('#mgFeed .mgat.grp.me')].map(x=>x.textContent)})");chk(r['ment']>=2 and '@여객서비스파트' in r['me'] and '@인천공항지점' in r['me'],'B 화면: 내 부서 · 파트 부른 글 강조',r)
            r=await A.evaluate("(()=>{const P=__g.GS.pres||{};return Object.keys(P).length})()");chk(r>=3,'A 화면: 접속 표시 받음',r)
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_timeout(300);r=await A.evaluate("[...document.querySelectorAll('#gTree .gp')].filter(x=>x.textContent.indexOf('김지점')>=0).map(x=>({dot:!!x.querySelector('.gpd'),t:x.textContent}))[0]");chk(r and r['dot'] and '여객서비스파트' in r['t'],'조직도: 접속 점 · 파트 표시',r);await A.click('#mgDx')
            await A.click('#mgMe .gmec');await A.click('#mgPop [data-m="self"]');await A.wait_for_timeout(800)
            r=await A.evaluate("({c:__g.cur(),h:document.querySelector('#mgHead .mgtt b').textContent,n:document.querySelectorAll('#mgFeed button.gckb').length})");chk(r['c']==sid and '내 메모' in r['h'] and r['n']==2,'내 메뉴 → 나에게 보내기(서버 · 체크 칸)',r)
            await A.click('#mgFeed button.gckb[data-ln="1"]');await A.wait_for_timeout(1200);st,j,_=call('GET',f'chans/{sid}/msgs',None,cka);m=[x for x in j['msgs'] if x['id']==mid][0];chk('[x] 회의 준비' in m['x'],'화면에서 체크 → 서버 반영',m['x'])
            await A.click('#mgQuick [data-act="look"]');await A.click('#mgDc [data-th="sakura"]');await A.wait_for_timeout(200)
            r=await A.evaluate("Object.keys(localStorage).filter(k=>k.indexOf('garrula.look.')===0)");chk(any(k!='garrula.look.local' for k in r),'서버판 꾸미기는 사용자별 이 기기 저장',r);await A.click('#mgDx')
            # 휴대폰: 나에게 · 꾸미기
            await B.evaluate("go('msg')");await (B.click('#mgHead .mgback') if await B.is_visible('#mgHead .mgback') else B.wait_for_timeout(10));await B.wait_for_timeout(200);await B.click('[data-act="self"]');await B.wait_for_timeout(900);await B.fill('#mgIn','[ ] 수하물 안내판 교체');await B.click('#mgSend');await B.wait_for_timeout(900)
            await B.click('#mgHead .mgback');await B.wait_for_timeout(200);await B.click('#mgQuick [data-act="look"]')
            await B.click('#mgDc [data-th="mint"]');await B.wait_for_timeout(200);await B.screenshot(path=os.path.join(HERE,'shot110_mobile_look.png'));await B.click('#mgDx');await B.wait_for_timeout(200);await B.click('[data-act="self"]');await B.wait_for_timeout(500);await B.screenshot(path=os.path.join(HERE,'shot110_mobile_self.png'))
            r=await B.evaluate("document.documentElement.scrollWidth-innerWidth");chk(r<=1,'B 휴대폰 가로 넘침 없음',r)
            await A.click('.mgci[data-c="d:영업기획팀"]');await A.wait_for_timeout(400);await A.screenshot(path=os.path.join(HERE,'shot110_pc_server.png'))
            # 시연판 → 서버판으로 돌아가기
            cx2=await b.new_context(viewport={'width':1280,'height':800});await cx2.add_init_script('window.__SD_NOLOGIN__=true');G=await cx2.new_page();G.on('pageerror',lambda e:E.append(str(e)));await G.route(re.compile(r'https://.*'),lambda r:r.abort());await G.goto(URL)
            await G.wait_for_function("window.__g&&window.__g.GS.cfg",timeout=180000);await G.evaluate("go('msg')");await G.wait_for_timeout(300);await G.click('#gLocal');await G.wait_for_timeout(400)
            chk(await G.is_visible('#mgBack'),'시연판: 「Garrula 로그인으로」 보임')
            await G.click('#mgBack [data-act="srvback"]');await G.wait_for_timeout(300);chk(await G.is_visible('#mgGate') and not await G.is_visible('#mgBox'),'→ 로그인 화면으로 돌아감')
            await G.click('#gLocal');await G.evaluate("go('cfg')");await G.wait_for_timeout(200);chk(await G.is_visible('#cfGBack'),'설정에도 「시연판 → Garrula 로그인으로」');await G.click('#cfGBack');await G.wait_for_timeout(300);chk(await G.is_visible('#mgGate'),'설정에서 돌아가기 → 로그인 화면')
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
