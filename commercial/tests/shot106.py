# 3.38.0: 업무 연락(사내 메신저 1단계 시연) — 시연 자료 · 채널 · 글 · 스레드 · 확인 · 검색 · 채널 만들기 · 1:1 · 조직도 개편(자동 이동) · 결항 · 시각 변경 · AOG 카드 · 팀 공유 폴더 · 휴대폰 화면 · 메뉴 끄기
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
FAKE=open(os.path.join(HERE,'shot6.py'),encoding='utf-8').read().split('FAKE="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
            if not c:bad.append(m)
        cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script(FAKE);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page()
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
        await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(1000)
        await pg.evaluate("DB.ui.me=DB.ui.me||'메이커'")
        await pg.click('#grps button[data-g="msg"]');await pg.wait_for_timeout(500)
        r=await pg.evaluate("(()=>({vis:!document.getElementById('pgMsg').hidden,side:[...document.querySelectorAll('#mgSide .mgci')].map(x=>x.dataset.c),demo:!document.getElementById('mgDemo').hidden,badge:document.getElementById('msgN').textContent,head:document.querySelector('#mgHead b').textContent}))()")
        chk(r['vis'] and r['demo'],'메뉴 「업무 연락」 → 화면 · 시연 자료',r)
        chk(all(c in r['side'] for c in ['all','ops','d:영업기획팀','c1','c2','c3','dm:ME:P04']),'채널 목록: 공지 · 운항 · 내 부서 · 채널 · 1:1',r['side'])
        chk(r['head']=='# 운항 상황','처음 채널 = 운항 상황',r)
        # 글 보내기
        await pg.click('.mgci[data-c="d:영업기획팀"]');await pg.fill('#mgIn','내일 회의 10시로 옮깁니다');await pg.press('#mgIn','Enter');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>({last:[...document.querySelectorAll('#mgFeed .mgtx')].pop().textContent,inp:document.getElementById('mgIn').value}))()")
        chk(r['last']=='내일 회의 10시로 옮깁니다' and r['inp']=='','글 보내기(Enter) · 입력 칸 비움',r)
        # 확인 · 스레드
        await pg.hover('#mgFeed .mgp:last-child');await pg.click('#mgFeed .mgp:last-child .mgacts [data-act="ok"]');await pg.wait_for_timeout(200)
        chk(await pg.evaluate("!!document.querySelector('#mgFeed .mgp:last-child .mgchip.on')"),'확인 표시')
        await pg.hover('#mgFeed .mgp:last-child');await pg.click('#mgFeed .mgp:last-child .mgacts [data-act="th"]');await pg.wait_for_timeout(200)
        await pg.fill('#mgThIn','네 확인했습니다');await pg.click('#mgThSend');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>({th:!document.getElementById('mgTh').hidden,reps:document.querySelector('#mgFeed .mgp:last-child .mgrep')&&document.querySelector('#mgFeed .mgp:last-child .mgrep').textContent,thx:[...document.querySelectorAll('#mgThFeed .mgtx')].map(x=>x.textContent)}))()")
        chk(r['th'] and r['reps'] and r['reps'].startswith('답글 1개') and '네 확인했습니다' in r['thx'],'스레드 답글',r)
        # 전사 공지: 관리자 글쓰기 가능(시연 = 관리자)
        # 검색
        await pg.fill('#mgQ','후쿠오카');await pg.wait_for_timeout(500)
        r=await pg.evaluate("document.querySelectorAll('#mgFeed .mgsr').length");chk(r>=2,'검색 「후쿠오카」 결과',r)
        await pg.click('#mgFeed .mgsr');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>({q:document.getElementById('mgQ').value,hl:!!document.querySelector('.mgp.hl')}))()");chk(r['q']=='' and r['hl'],'검색 결과 → 그 글로 이동 · 강조',r)
        # 채널 만들기
        await pg.click('[data-act="new"]');await pg.fill('#mgNm','성수기-대응');await pg.click('#mgKd button[data-v="priv"]');await pg.fill('.mgpq','최민호');await pg.check('.mgpp:not([hidden]) input');await pg.click('#mgMk');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>{const c=__msg.chans().find(x=>x.nm==='성수기-대응');return c&&{k:c.k,n:c.mem.length,head:document.querySelector('#mgHead b').textContent};})()")
        chk(r and r['k']=='priv' and r['n']==2 and '성수기-대응' in r['head'],'비공개 채널 만들기(나 + 1명)',r)
        # 1:1
        await pg.click('[data-act="dm"]');await pg.fill('.mgpq','신다온');await pg.click('.mgpp:not([hidden]) input');await pg.wait_for_timeout(300)
        chk(await pg.evaluate("document.querySelector('#mgHead b').textContent")=='신다온','1:1 대화 열기')
        # 조직도 개편(시연)
        await pg.click('[data-act="org"]');await pg.click('#mgOd');await pg.wait_for_timeout(200)
        pv=await pg.evaluate("document.querySelector('.mgpv p').textContent");chk('이동 2' in pv and '신규 1' in pv and '제외 0' in pv,'조직 개편 미리 보기(이동 2 · 신규 1)',pv)
        await pg.click('#mgOa');await pg.wait_for_timeout(300)
        r=await pg.evaluate("""(()=>{const C=__msg.chans(),d=C.find(c=>c.id==='d:도쿄지점'),s=C.find(c=>c.id==='s:NRT'),k=C.find(c=>c.id==='d:영업기획팀'),x=C.find(c=>c.id==='d:오사카지점');
          const sys=Object.values(DB.msg.ps).filter(p=>p.by==='sys'&&/조직/.test(p.x)).map(p=>p.c);return {tk:d.mem.includes('P03'),nrt:s.mem.includes('P03'),sp:k.mem.includes('P15')&&!k.mem.includes('P03'),kix:x.mem.includes('P19'),sys};})()""")
        chk(r['tk'] and r['nrt'] and r['sp'] and r['kix'],'조직도 적용 → 부서 · 공항 채널 인원 자동 이동',r)
        chk('all' in r['sys'] and 'd:도쿄지점' in r['sys'] and 'd:영업기획팀' in r['sys'],'조직 변경 안내 글(전사 · 옛 부서 · 새 부서)',r['sys'])
        chk(await pg.evaluate("__msg.chans().find(c=>c.nm==='성수기-대응').mem.length")==2,'직접 만든 채널은 조직도와 무관하게 그대로')
        # 결항 · 시각 변경 카드(바차트 실제 단추)
        L=await pg.evaluate("__msg.legs().find(l=>l.from==='ICN'||l.to==='ICN')||__msg.legs()[0]")
        await pg.evaluate(f"__msg.sel({json.dumps(L['id'])})");await pg.wait_for_timeout(600)
        await pg.click('button[data-act="cnl"]');await pg.wait_for_timeout(300)
        await pg.evaluate(f"__msg.sel({json.dumps(L['id'])})");await pg.wait_for_timeout(400)
        r=await pg.evaluate(f"""(()=>{{const P=Object.values(DB.msg.ps).filter(p=>p.cd&&p.cd.key==='leg:'+{json.dumps(L['id'])});return {{n:P.length,ch:P.map(p=>p.c),k:P.map(p=>p.cd.k),go:P[0]&&P[0].cd.go,badge:document.getElementById('msgN').textContent}};}})()""")
        chk(r['n']>=1 and 'ops' in r['ch'] and r['k'][0]=='cnl','결항 → 「운항 상황」 카드',r)
        chk(any(c.startswith('s:') for c in r['ch']),'결항 카드가 관련 공항 채널에도',r)
        await pg.click('button[data-act="cnl"]');await pg.wait_for_timeout(300)   # 결항 취소 → 3분 안 같은 편 = 카드 고침
        r2=await pg.evaluate(f"""Object.values(DB.msg.ps).filter(p=>p.cd&&p.cd.key==='leg:'+{json.dumps(L['id'])}&&p.c==='ops').map(p=>p.cd.k)""")
        chk(r2==['ok'],'3분 안에 같은 편을 다시 바꾸면 카드를 고침(새 카드 없음)',r2)
        await pg.wait_for_timeout(4200)
        r=await pg.evaluate(f"""(()=>{{const p=Object.values(DB.msg.ps).find(p=>p.cd&&p.cd.key==='leg:'+{json.dumps(L['id'])}&&p.c==='ops');return Object.values(DB.msg.ps).filter(q=>q.p===p.id).map(q=>q.nm);}})()""")
        chk(len(r)>=1,'시연: 가상 직원이 카드에 답글',r)
        # AOG 카드
        r=await pg.evaluate("""(()=>{const l=__msg.legObj(__msg.legs()[3].id),t=l.tail;__msg.aog({tid:t,s:l.dep,e:l.dep+240,T:{st:l.from},P:[{k:'cnl',name:'결항',rows:[{l,act:'cnl'}]}]},'cnl',1);const p=Object.values(DB.msg.ps).filter(p=>p.cd&&p.cd.k==='aog');return p.map(x=>({c:x.c,ttl:x.cd.ttl}));})()""")
        chk(len(r)>=1 and r[0]['c']=='ops' and 'AOG' in r[0]['ttl'],'AOG 대응안 적용 → 카드',r)
        # 카드 → 바차트
        await pg.click('#grps button[data-g="msg"]');await pg.click('.mgci[data-c="ops"]');await pg.wait_for_timeout(300)
        await pg.click('#mgFeed .mgcard [data-act="go"]');await pg.wait_for_timeout(600)
        chk(await pg.evaluate("!document.getElementById('pgChart').hidden&&document.getElementById('pgMsg').hidden"),'카드 「바차트에서 보기」 → 바차트')
        # 팀 공유 폴더: 내가 쓴 것만(시연 자료 제외) 연락_ 파일 · 다른 사람 파일 합침
        await pg.evaluate("DB.ui.uid='';");await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.wait_for_timeout(200);await pg.click('#hbPick');await pg.wait_for_timeout(2500);await pg.click('#tmClose')
        r=await pg.evaluate("""(()=>{const nm=Object.keys(window.__files).find(n=>n.indexOf('연락_')===0);if(!nm)return null;const o=JSON.parse(window.__files[nm].txt);return {nm,ps:Object.values(o.ps).map(p=>p.x||p.cd&&p.cd.ttl),demo:Object.values(o.ps).some(p=>p.demo)||Object.values(o.ppl).some(p=>p.demo)};})()""")
        chk(r and any('내일 회의' in (x or '') for x in r['ps']) and not r['demo'],'공유 폴더 「연락_」 파일: 내가 쓴 글 · 시연 자료 제외',r)
        await pg.evaluate("""(()=>{const t=Date.now();window.__files['연락_다른사람_zz99.json']={txt:JSON.stringify({type:'tw-hub-msg',ver:1,by:'다른사람',ppl:{},ch:{},rx:{},ps:{x1:{id:'x1',c:'d:영업기획팀',by:'P02',nm:'이서준',t,x:'다른 기기에서 보낸 글',p:'',cd:null,u:t,w:'다른사람'}}}),lm:t};document.getElementById('hbNow').click();})()""")
        await pg.wait_for_timeout(2500)
        r=await pg.evaluate("(()=>({has:!!DB.msg.ps.x1,badge:document.getElementById('msgN').textContent}))()")
        chk(r['has'] and r['badge'] not in ('','0'),'다른 기기의 글을 합치고 안 읽음 표시',r)
        # 메뉴 끄기
        await pg.evaluate("DB.cfg.msgHide=1;go('todo')");await pg.wait_for_timeout(300)
        chk(await pg.evaluate("document.querySelector('#grps button[data-g=\"msg\"]').hidden"),'설정에서 끄면 메뉴 숨김')
        await pg.evaluate("DB.cfg.msgHide=0;go('msg')");await pg.wait_for_timeout(200)
        await cx.close()
        # 휴대폰 390
        cx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
        await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(1000)
        await pg.evaluate("DB.ui.me=DB.ui.me||'메이커';go('msg')");await pg.wait_for_timeout(400)
        r=await pg.evaluate("(()=>{const m=document.getElementById('mgBox');return {v:m.dataset.v,side:getComputedStyle(document.querySelector('.mgside')).display,main:getComputedStyle(document.querySelector('.mgmain')).display,ov:document.documentElement.scrollWidth-innerWidth};})()")
        chk(r['v']=='list' and r['side']!='none' and r['main']=='none' and r['ov']<=1,'휴대폰: 먼저 채널 목록 · 가로 넘침 없음',r)
        await pg.tap('.mgci[data-c="c1"]');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>({side:getComputedStyle(document.querySelector('.mgside')).display,main:getComputedStyle(document.querySelector('.mgmain')).display,cb:document.getElementById('mgComp').getBoundingClientRect().bottom<=innerHeight+1,ov:document.documentElement.scrollWidth-innerWidth}))()")
        chk(r['side']=='none' and r['main']!='none' and r['cb'] and r['ov']<=1,'휴대폰: 채널 → 대화 · 입력 칸이 화면 안',r)
        await pg.tap('#mgFeed .mgrep');await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>({th:getComputedStyle(document.getElementById('mgTh')).display,main:getComputedStyle(document.querySelector('.mgmain')).display}))()")
        chk(r['th']!='none' and r['main']=='none','휴대폰: 답글 → 스레드 화면',r)
        await pg.tap('#mgTh .mgback');await pg.wait_for_timeout(200);await pg.tap('#mgHead .mgback');await pg.wait_for_timeout(200)
        chk(await pg.evaluate("document.getElementById('mgBox').dataset.v")=='list','휴대폰: 뒤로 → 대화 → 목록')
        chk(not E,'페이지 오류 없음',E[:3])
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
