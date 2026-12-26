# 3.45.0: Garrula 3차 결재 — 결재함 · 새 문서(자동 결재선 · 전결 · 결재선 고치기) · 승인 · 반려 · 다시 올리기 · 회수 · 부재 위임 · 알림 카드 · 관리자 양식 · 휴대폰 · 권한
# 시험 서버: node tests/gsrv.mjs (D1 대신 Node 내장 SQLite). 서버 API 시험은 node tests/gapi_apv.mjs
import asyncio,json,os,re,sqlite3,subprocess,time
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8838;URL=f'http://localhost:{PORT}/'
async def main():
    GDBF=f'/tmp/shot138_{os.getpid()}.db'
    for x in (GDBF,GDBF+'-journal',GDBF+'-wal',GDBF+'-shm'):
        if os.path.exists(x):os.remove(x)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=GDBF),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    off=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT+1),G_OFF='1'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
      async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if not c:bad.append(m)
        async def page(w,h,mob=False,url=URL):
            cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page()
            pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
            await pg.goto(url);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(800)
            if url==URL:await pg.wait_for_function("window.__g&&window.__g.GS.cfg",timeout=20000)
            else:await pg.wait_for_timeout(1500)
            return pg
        api="""async([m,p,body])=>{const o={method:m,credentials:'same-origin',headers:{'X-G':'1'}};if(m!=='GET'){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body||{});}const r=await fetch('/api/g/'+p,o);let j={};try{j=await r.json();}catch(e){}return [r.status,j];}"""
        sync="window.__g.GS.cv='';await window.__g.sync()"
        A=await page(1440,900)
        await A.click('#grps button[data-g="msg"]');await A.wait_for_timeout(300)
        await A.fill('#gLid','admin');await A.fill('#gNm','오창우');await A.fill('#gPw','Garrula-2026');await A.fill('#gPw2','Garrula-2026');await A.click('#gGo')
        await A.wait_for_function("window.__g.GS.on&&window.__g.GS.demo",timeout=20000);await A.wait_for_timeout(600)
        r=await A.evaluate("(()=>({gapv:!!document.querySelector('#mgSide .gapv'),n:(document.querySelector('#mgSide .gapv .mgur')||{}).textContent||'',ch:[...document.querySelectorAll('#mgSide .mgci')].filter(x=>(x.dataset.c||'').startsWith('a:')).map(x=>x.textContent.trim()),todo:window.__g.GS.apv&&window.__g.GS.apv.todo}))()")
        chk(r['gapv'] and r['n']=='1' and r['todo']==1 and len(r['ch'])==1 and '결재 알림' in r['ch'][0],'옆 목록에 「결재」 묶음: 결재함(처리할 문서 1) · 결재 알림 채널',r)
        # 결재함
        await A.click('#mgSide [data-act="vapv"]');await A.wait_for_selector('.aprow')
        r=await A.evaluate("(()=>({tabs:[...document.querySelectorAll('.aptabs button')].map(x=>x.textContent.trim()),sel:document.querySelector('.aptabs [aria-selected=\"true\"]').dataset.v,rows:[...document.querySelectorAll('.aprow')].map(x=>x.innerText.replace(/\\s+/g,' ')),comp:getComputedStyle(document.getElementById('mgComp')).display,top:document.getElementById('mgFeed').scrollTop}))()")
        chk(len(r['tabs'])==4 and r['sel']=='todo' and len(r['rows'])==1 and '1월 오사카 단체 45명 특가' in r['rows'][0] and '2/3단계' in r['rows'][0] and r['comp']=='none' and r['top']==0,'결재함: 탭 4개 · 결재할 문서 1건 · 글쓰기 칸 없음',r)
        await A.click('.aprow');await A.wait_for_selector('.apdoc')
        r=await A.evaluate("(()=>({st:document.querySelector('.apdh .apst').textContent,flds:[...document.querySelectorAll('.apfld tr')].map(x=>x.innerText.replace(/\\s+/g,' ')),steps:[...document.querySelectorAll('.apline .apstp')].map(x=>x.innerText.replace(/\\s+/g,' ')),cur:document.querySelector('.apstp.cur .apsh b').textContent,ok:document.getElementById('apOk').textContent,rej:document.getElementById('apRej').textContent,wd:!!document.getElementById('apWd'),thAlign:getComputedStyle(document.querySelector('.apfld th')).textAlign}))()")
        chk(r['st']=='진행 중' and len(r['flds'])==5 and any('168,000' in x for x in r['flds']) and len(r['steps'])==3 and r['cur']=='2' and '지금 차례' in r['steps'][1] and r['ok']=='승인' and r['rej']=='반려' and not r['wd'] and r['thAlign']=='center','문서 보기: 입력값 · 결재선 3단계 · 지금 차례 표시 · 합의 단추(동의 · 반대) · 표 라벨 가운데',r)
        await A.click('#apRej');await A.wait_for_timeout(200);chk('사유' in await A.inner_text('#apMsg'),'사유 없이 반려 → 안내 · 처리 안 함')
        await A.fill('#apMemo','좌석 여유 확인했습니다.');await A.click('#apOk');await A.wait_for_function("!document.getElementById('apOk')",timeout=10000);await A.wait_for_timeout(600)
        r=await A.evaluate("(()=>({cur:(document.querySelector('.apstp.cur .apsh b')||{}).textContent,me:[...document.querySelectorAll('.apline .apstp')][1].innerText.replace(/\\s+/g,' '),todo:window.__g.GS.apv.todo,badge:!!document.querySelector('#mgSide .gapv .mgur')}))()")
        chk(r['cur']=='3' and '좌석 여유 확인했습니다.' in r['me'] and r['todo']==0 and not r['badge'],'합의 승인 → 3단계로 넘어감 · 내 의견 기록 · 숫자 표시 사라짐',r)
        await A.click('#apX');await A.wait_for_timeout(5200);await A.evaluate(f"(async()=>{{{sync}}})()");await A.click('.aptabs [data-v="done"]');await A.wait_for_selector('.aprow')
        chk('승인 완료' in await A.inner_text('.aprow'),'시연: 본부장(가상 직원)이 몇 초 뒤 승인 → 처리한 문서에 「승인 완료」')
        # 새 문서: 휴가(결재선 고정)
        await A.evaluate('__w.apvNewDlg()');await A.wait_for_selector('#anGo');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length>0",timeout=8000)
        r=await A.evaluate("(()=>({forms:[...document.querySelectorAll('#anF option')].map(x=>x.textContent),flds:document.querySelectorAll('#anB [data-k]').length,line:document.querySelector('#anL').innerText.replace(/\\s+/g,' '),ed:!!document.getElementById('anEd')}))()")
        chk(len(r['forms'])==4 and r['flds']==4 and '정하늘' in r['line'] and not r['ed'],'새 문서(휴가 신청): 양식 4종 · 입력 칸 · 결재선 자동(부서장) · 고칠 수 없는 양식',r)
        await A.click('#anGo');await A.wait_for_timeout(200);chk('제목' in await A.inner_text('#anM'),'제목 없이 올리기 → 안내')
        await A.fill('#anT','연차(1/5)');await A.click('#anGo');await A.wait_for_timeout(500);chk('휴가 종류' in await A.inner_text('#anM'),'필수 칸이 비면 서버 안내를 그대로 보여 줌',await A.inner_text('#anM'))
        await A.select_option('[data-k="kind"]','연차');await A.fill('[data-k="from"]','2027-01-05');await A.fill('[data-k="to"]','2027-01-05');await A.click('#anGo')
        await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(600)
        r=await A.evaluate("(()=>({sel:document.querySelector('.aptabs [aria-selected=\"true\"]').dataset.v,first:document.querySelector('.aprow').innerText.replace(/\\s+/g,' ')}))()")
        chk(r['sel']=='mine' and '연차(1/5)' in r['first'] and '진행 중' in r['first'],'올린 뒤 「내 기안 문서」에 진행 중으로 표시',r)
        await A.wait_for_timeout(4500);await A.evaluate(f"(async()=>{{{sync}}})()");await A.wait_for_timeout(500)
        chk('승인 완료' in await A.inner_text('.aprow'),'가상 부서장이 승인 → 목록이 자동으로 「승인 완료」로')
        # 지출 품의: 전결 · 결재선 고치기(참조 추가)
        await A.evaluate('__w.apvNewDlg()');await A.wait_for_selector('#anGo');await A.select_option('#anF','f_exp');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        await A.fill('[data-k="amt"]','300000');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==1",timeout=8000)
        chk('전결' in await A.inner_text('#anL'),'지출 품의 30만 원: 전결 → 결재 1단계로 줄고 안내 표시')
        await A.fill('[data-k="amt"]','2000000');await A.dispatch_event('[data-k="amt"]','change');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        chk(await A.input_value('[data-k="amt"]')=='2,000,000','숫자 칸: 자리 쉼표')
        await A.fill('#anT','노트북 구입');await A.fill('[data-k="use"]','업무용');await A.click('#anEd');await A.click('#anAdd');await A.wait_for_selector('[data-sk="2"]');await A.select_option('[data-sk="2"]','ref')
        opt=await A.evaluate("[...document.querySelectorAll('#anDl option')].map(o=>o.value).find(v=>v.startsWith('류나래'))")
        await A.fill('[data-pa="2"]',opt);await A.dispatch_event('[data-pa="2"]','change');await A.wait_for_timeout(200)
        r=await A.evaluate("(()=>({steps:[...document.querySelectorAll('#anL .apstp')].map(x=>x.querySelector('select').value+':'+[...x.querySelectorAll('.appl')].map(y=>y.innerText.replace(/\\s+/g,' ').replace('✕','').trim()).join('|')),dl:[...document.querySelectorAll('#anDl option')].some(o=>o.value.startsWith('류나래')||o.value.startsWith('오창우'))}))()")
        chk(len(r['steps'])==3 and r['steps'][2].startswith('ref:류나래') and not r['dl'],'결재선 고치기: 참조 단계 추가 · 넣은 사람과 나는 목록에서 빠짐',r)
        await A.click('#anGo');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(400)
        await A.click('.aprow');await A.wait_for_selector('.apdoc');chk(await A.evaluate("document.querySelectorAll('.apline .apstp').length==3&&!!document.getElementById('apWd')"),'올린 문서 보기: 3단계 · 처리 전이라 「회수」 가능')
        await A.click('#apWd');await A.click('#cfmOk');await A.wait_for_function("document.querySelector('.apdh .apst').textContent==='회수'",timeout=10000)
        chk(await A.evaluate("!!document.getElementById('apRedo')&&!document.getElementById('apWd')"),'회수 → 「재기안」');await A.click('#apX')
        # 3.45.2(S61-01): 금액 칸에서 다른 칸으로 옮겨도 소수 넷째 자리가 남고, 전결 경계 바로 위(500,000.0004)에서 마지막 결재가 남음
        await A.evaluate('__w.apvNewDlg()');await A.wait_for_selector('#anGo');await A.select_option('#anF','f_exp');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        await A.click('[data-k="amt"]');await A.keyboard.type('500000');await A.click('#anT');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==1",timeout=8000);v0=await A.input_value('[data-k="amt"]')
        await A.click('[data-k="amt"]');await A.keyboard.press('End');await A.keyboard.type('.0004');await A.click('#anT');await A.keyboard.type('경계 금액');await A.fill('[data-k="use"]','시험');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        v1=await A.input_value('[data-k="amt"]');n1=await A.evaluate("document.querySelectorAll('#anL .apstp').length")
        chk(v0=='500,000' and v1=='500,000.0004' and n1==2,'S61-01 금액 500,000 → 전결(1단계), 500,000.0004로 고치고 다른 칸으로 옮겨도 값이 그대로 · 결재선 2단계',[v0,v1,n1])
        await A.click('#anGo');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(400)
        st,j=await A.evaluate(api,['GET','apv/docs?box=mine']);d=[x for x in j['docs'] if x['ttl']=='경계 금액'][0];st,j=await A.evaluate(api,['GET','apv/docs/'+d['id']])
        await A.click('.aprow');await A.wait_for_selector('.apdoc');shown=await A.evaluate("[...document.querySelectorAll('.apfld tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('금액'))||''");await A.click('#apX')
        chk(j['doc']['body']['amt']=='500000.0004' and len(j['doc']['steps'])==2 and '500,000.0004' in shown,'S61-01 저장된 문서: 금액 500,000.0004 · 마지막 결재(본부장) 남음 · 문서 보기에도 넷째 자리까지 표시',[j['doc']['body'],len(j['doc']['steps']),shown])
        # 두 번째 실제 사용자(휴대폰): ID 발급 → 로그인
        st,j=await A.evaluate(api,['POST','admin/users',{'lid':'sd0102','nm':'김지점','dept':'영업기획팀','role':'E'}]);tmp=j.get('tmp');kid=j.get('id');chk(st==200 and bool(tmp),'ID 발급',[st,j])
        B=await page(390,844,True);await B.evaluate("go('msg')");await B.wait_for_timeout(300)
        await B.fill('#gLid','sd0102');await B.fill('#gPw',tmp);await B.click('#gGo');await B.wait_for_selector('#gOld',timeout=15000);await B.fill('#gOld',tmp);await B.fill('#gPw','Kim-pass-2026');await B.fill('#gPw2','Kim-pass-2026');await B.click('#gGo')
        await B.wait_for_function("window.__g.GS.on&&window.__g.GS.chans.length",timeout=20000);await B.wait_for_timeout(500)
        aid=await A.evaluate("window.__g.GS.me.id")
        # B가 관리자를 결재자로 지출 품의(결재선 직접) → A 화면에 알림
        st,j=await B.evaluate(api,['POST','apv/docs',{'form':'f_exp','ttl':'출장비 정산','body':{'amt':880000,'use':'도쿄 출장'},'line':[{'kind':'apv','uids':[aid]}]}]);D1=j.get('id');chk(st==200,'B: 관리자를 결재자로 문서 올림',[st,j.get('err')])
        await A.evaluate("(async()=>{await window.__g.sync()})()");await A.wait_for_timeout(500)
        r=await A.evaluate("(()=>({n:(document.querySelector('#mgSide .gapv .mgur')||{}).textContent||'',toast:(document.getElementById('toastBox')||{}).innerText||'',un:window.__g.GS.un['a:'+window.__g.GS.me.id]||0}))()")
        chk(r['n']=='1' and '출장비 정산' in r['toast'] and r['un']>=1,'A: 결재 요청 알림(숫자 표시 · 화면 알림 · 결재 알림 채널 안 읽음)',r)
        await A.click('#mgSide .mgci[data-c^="a:"]');await A.wait_for_selector('.mgcard.k-apv.s-todo')
        r=await A.evaluate("(()=>{const c=[...document.querySelectorAll('.mgcard.k-apv.s-todo')].pop();return {t:c.innerText.replace(/\\s+/g,' '),btn:[...c.querySelectorAll('button')].map(x=>x.textContent),comp:getComputedStyle(document.getElementById('mgComp')).display};})()")
        chk('[결재 요청] 지출 품의 — 출장비 정산' in r['t'] and r['btn']==['문서 열기','반려','승인'] and r['comp']=='none','결재 알림 채널: 요청 카드 · 단추(문서 열기 · 반려 · 승인) · 글쓰기 칸 없음',r)
        await A.evaluate("[...document.querySelectorAll('.mgcard.k-apv.s-todo [data-act=\"apvrejq\"]')].pop().click()");await A.wait_for_selector('#apMemo');await A.fill('#apMemo','영수증을 첨부해 주세요.');await A.click('#apRej')
        await A.wait_for_function("document.querySelector('.apdh .apst').textContent==='반려'",timeout=10000);await A.click('#apX');await A.wait_for_timeout(400)
        chk(await A.evaluate("document.querySelectorAll('.mgcard.k-apv.s-todo').length===0"),'반려 뒤 요청 카드의 단추가 사라짐')
        # B(휴대폰): 반려 카드 → 문서 → 재기안
        await B.evaluate("(async()=>{await window.__g.sync()})()");await B.wait_for_timeout(400)
        await B.click('#mgSide [data-act="vapv"]');await B.wait_for_selector('.aptabs');await B.click('.aptabs [data-v="mine"]');await B.wait_for_selector('.aprow')
        r=await B.evaluate("(()=>({row:document.querySelector('.aprow').innerText.replace(/\\s+/g,' '),ov:document.documentElement.scrollWidth-innerWidth,tabs:document.querySelector('.aptabs').getBoundingClientRect().right<=innerWidth+1,nb:document.querySelector('#mgHead [data-act=\"apvnew\"]').getBoundingClientRect().right<=innerWidth}))()")
        chk('반려' in r['row'] and r['ov']<=0 and r['nb'],'휴대폰(390): 결재함 목록 · 가로 넘침 없음 · 「새 문서」 단추가 화면 안',r)
        await B.click('.aprow');await B.wait_for_selector('.apdoc')
        r=await B.evaluate("(()=>{const d=document.querySelector('#mgDlg .mgdb').getBoundingClientRect(),t=document.querySelector('.apfld').getBoundingClientRect();return {memo:document.querySelector('.apline').innerText.includes('영수증을 첨부해 주세요.'),redo:!!document.getElementById('apRedo'),dlg:d.left>=0&&d.right<=innerWidth+1,tbl:t.right<=d.right+1,sc:document.getElementById('mgDc').scrollWidth-document.getElementById('mgDc').clientWidth};})()")
        chk(r['memo'] and r['redo'] and r['dlg'] and r['tbl'] and r['sc']<=0,'휴대폰: 문서 보기 — 반려 사유 · 「재기안」 · 표가 창 안에 들어감',r)
        await B.click('#apRedo');await B.wait_for_selector('#anGo');await B.wait_for_timeout(600)
        r=await B.evaluate("(()=>({f:document.getElementById('anF').value,t:document.getElementById('anT').value,amt:document.querySelector('[data-k=\"amt\"]').value,use:document.querySelector('[data-k=\"use\"]').value,sc:document.getElementById('mgDc').scrollWidth-document.getElementById('mgDc').clientWidth}))()")
        chk(r['f']=='f_exp' and r['t']=='출장비 정산' and r['amt']=='880,000' and r['use']=='도쿄 출장' and r['sc']<=0,'다시 올리기: 앞 문서 내용이 채워져 있음 · 휴대폰에서 넘침 없음',r)
        await B.click('#anEd');await B.wait_for_selector('[data-pa="0"]')
        opt=await B.evaluate("[...document.querySelectorAll('#anDl option')].map(o=>o.value).find(v=>v.startsWith('오창우'))")
        n=await B.evaluate("document.querySelectorAll('#anL .apstp').length")
        for i in range(n-1):await B.click('[data-sx="1"]')
        await B.evaluate("document.querySelectorAll('#anL .appl button').forEach(x=>x.click())");await B.wait_for_timeout(100)
        while await B.evaluate("document.querySelectorAll('#anL .appl').length"):await B.click('#anL .appl button')
        opt=await B.evaluate("[...document.querySelectorAll('#anDl option')].map(o=>o.value).find(v=>v.startsWith('오창우'))")
        await B.fill('[data-pa="0"]',opt);await B.dispatch_event('[data-pa="0"]','change');await B.fill('[data-k="detail"]','영수증 3장 첨부');await B.click('#anGo')
        await B.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await B.wait_for_timeout(500)
        st,j=await B.evaluate(api,['GET','apv/docs?box=mine']);D2=j['docs'][0]['id'];st,j=await B.evaluate(api,['GET','apv/docs/'+D2]);chk(j['doc']['prev']==D1 and j['doc']['steps'][0]['acts'][0]['uid']==aid,'다시 올린 문서는 앞 문서와 이어짐 · 결재자 = 관리자',j.get('doc',{}).get('prev'))
        # A: 카드의 「승인」 단추(확인 창) → 완료, B에게 완료 카드
        await A.evaluate("(async()=>{await window.__g.sync()})()");await A.wait_for_selector('.mgcard.k-apv.s-todo [data-act="apvokq"]');await A.click('.mgcard.k-apv.s-todo [data-act="apvokq"]');await A.wait_for_selector('#cfm:not([hidden])');await A.click('#cfmOk');await A.wait_for_timeout(900)
        st,j=await B.evaluate(api,['GET','apv/docs/'+D2]);chk(j['doc']['st']=='done','A: 카드의 「승인」 → 확인 뒤 처리 · 문서 완료',j['doc']['st'])
        await B.evaluate("(async()=>{await window.__g.sync()})()");await B.wait_for_timeout(300);await B.click('[data-act="back"]');await B.wait_for_timeout(200);await B.click('#mgSide .mgci[data-c^="a:"]');await B.wait_for_selector('.mgcard.k-apv.s-done')
        chk(await B.evaluate("document.querySelector('.mgcard.k-apv.s-done').getBoundingClientRect().right<=innerWidth"),'B(휴대폰): 결재 알림 채널에 완료 카드 · 화면 안')
        # 3.45.1(S60-03): 병렬 「모두 처리」 — 내 카드에서 승인하면 내 카드의 단추만 사라지고 문서는 남은 사람을 기다림
        st,j=await A.evaluate(api,['POST','admin/users',{'lid':'sd0103','nm':'박동료','dept':'영업기획팀','role':'E'}]);cid=j.get('id')
        st,j=await B.evaluate(api,['POST','apv/docs',{'form':'f_exp','ttl':'병렬 결재 시험','body':{'amt':900000,'use':'행사'},'line':[{'kind':'apv','rule':'all','uids':[aid,cid]}]}]);D3=j.get('id');chk(st==200,'B: 관리자 · 박동료 두 명 모두 처리하는 문서 올림',[st,j.get('err')])
        await A.evaluate("(async()=>{await window.__g.sync()})()");sel=f'.mgcard.k-apv.s-todo [data-act="apvokq"][data-doc="{D3}"]';await A.wait_for_selector(sel);await A.click(sel);await A.wait_for_selector('#cfm:not([hidden])');await A.click('#cfmOk');await A.wait_for_timeout(1200)
        r=await A.evaluate("(d)=>{const b=document.querySelector('.mgcard.k-apv [data-act=\"apvopen\"][data-doc=\"'+d+'\"]'),c=b&&b.closest('.mgcard');return c?{cls:c.className,btn:[...c.querySelectorAll('button')].map(x=>x.textContent)}:null;}",D3)
        st,j=await B.evaluate(api,['GET','apv/docs/'+D3])
        chk(r and 's-ok' in r['cls'] and r['btn']==['문서 열기'] and j['doc']['st']=='run' and j['doc']['cur']==1,'S60-03 병렬 전원 결재: 내 카드에서 승인 → 내 카드의 승인 · 반려 단추가 사라지고 문서는 진행 중(남은 한 명 대기)',[r,j['doc']['st']])
        # 3.45.1(S60-02): 위임 → 해제 → 같은 사람에게 다시 위임하면 요청 카드가 단추와 함께 돌아옴(박동료가 B에게 위임, 기안은 관리자)
        st,j=await A.evaluate(api,['POST','admin/users',{'lid':'sd0104','nm':'최대리','dept':'영업기획팀','role':'E'}]);tmp4=j.get('tmp');did=j.get('id')
        RQ=await p.request.new_context(base_url=URL,extra_http_headers={'X-G':'1','Origin':URL.rstrip('/'),'Content-Type':'application/json'})
        async def rq(path,body):
            r=await RQ.post('api/g/'+path,data=json.dumps(body));return r.status
        await rq('login',{'lid':'sd0104','pw':tmp4});await rq('pw',{'old':tmp4,'pw':'Choi-pass-2026'})
        st,j=await A.evaluate(api,['POST','apv/docs',{'form':'f_exp','ttl':'다시 위임 시험','body':{'amt':700000,'use':'교육'},'line':[{'kind':'apv','uids':[did]}]}]);D4=j.get('id');chk(st==200,'관리자: 최대리를 결재자로 문서 올림',[st,j.get('err')])
        until=await A.evaluate("Date.now()+3*864e5")
        card="(d)=>[...document.querySelectorAll('.mgcard.k-apv [data-act=\"apvopen\"][data-doc=\"'+d+'\"]')].map(b=>b.closest('.mgcard')).map(c=>({cls:c.className,btn:[...c.querySelectorAll('button')].map(x=>x.textContent)}))"
        bsync="(async()=>{window.__g.GS.cv='';await window.__g.sync();await window.__g.sync()})()"
        s1=await rq('apv/deleg',{'to':kid,'until':until});await B.evaluate(bsync);await B.wait_for_timeout(400);r1=await B.evaluate(card,D4)
        s2=await rq('apv/deleg',{'to':''});await B.evaluate(bsync);await B.wait_for_timeout(400);r2=await B.evaluate(card,D4)
        s3=await rq('apv/deleg',{'to':kid,'until':until});await B.evaluate(bsync);await B.wait_for_timeout(400);r3=await B.evaluate(card,D4)
        full=['문서 열기','반려','승인']
        chk(s1==200 and s2==200 and s3==200 and len(r1)==1 and r1[0]['btn']==full and len(r2)==1 and r2[0]['btn']==['문서 열기'] and len(r3)==1 and r3[0]['btn']==full,'S60-02 위임 → 해제 → 같은 사람에게 다시 위임: B의 카드에 단추가 생김 → 사라짐 → 다시 한 장으로 돌아옴',[r1,r2,r3])
        await B.click(f'.mgcard.k-apv.s-todo [data-act="apvokq"][data-doc="{D4}"]');await B.wait_for_selector('#cfm:not([hidden])');await B.click('#cfmOk');await B.wait_for_timeout(1000)
        st,j=await A.evaluate(api,['GET','apv/docs/'+D4]);a0=j['doc']['steps'][0]['acts'][0]
        chk(j['doc']['st']=='done' and a0['uid']==did and a0['by']==kid,'B가 돌아온 카드에서 대신 승인 → 완료(최대리 대신 김지점 기록)',[j['doc']['st'],a0]);await rq('apv/deleg',{'to':''});await RQ.dispose()
        # 권한(다른 사람 문서 · 남의 알림 채널)
        st,j=await A.evaluate(api,['GET','apv/docs?box=mine']);mineA=[d for d in j['docs'] if d['ttl']=='연차(1/5)'][0]['id']
        st1,_=await B.evaluate(api,['GET','apv/docs/'+mineA]);st2,_=await B.evaluate(api,['POST','apv/docs/'+mineA+'/act',{'act':'ok'}]);st3,_=await B.evaluate(api,['GET','chans/'+('a:'+aid).replace(':','%3A')+'/msgs']);st4,_=await B.evaluate(api,['GET','admin/forms'])
        chk(st1==404 and st2==404 and st3==404 and st4==404,'B: 결재선에 없는 문서 읽기 · 처리, 남의 결재 알림 채널, 양식 관리 → 모두 404',[st1,st2,st3,st4])
        # 부재 위임
        await A.click('#mgSide [data-act="vapv"]');await A.wait_for_selector('.aptabs');await A.click('#mgHead [data-act="apvdeleg"]');await A.wait_for_selector('#adGo')
        opt=await A.evaluate("[...document.querySelectorAll('#adDl option')].map(o=>o.value)");chk(any(v.startswith('김지점') for v in opt) and not any(v.startswith('정하늘') for v in opt),'부재 위임: 선택할 수 있는 사람은 실제 직원(가상 직원 · 조회 전용 제외)',opt[:5])
        await A.fill('#adTo',[v for v in opt if v.startswith('김지점')][0]);await A.fill('#adU','2027-01-05' if False else await A.evaluate("(()=>{const d=new Date(Date.now()+5*864e5),z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());})()"));await A.click('#adGo');await A.wait_for_selector('#adOff',timeout=8000)
        chk('김지점' in await A.inner_text('.apdg'),'부재 위임 저장 → 「지금 설정」에 표시')
        st,j=await B.evaluate(api,['GET','apv/deleg']);chk(len(j.get('tome',[]))==1 and j['tome'][0]['uid']==aid,'B: 내가 대신 처리하는 결재 목록',j)
        await A.click('#adOff');await A.wait_for_function("!document.getElementById('adOff')",timeout=8000);chk(True,'부재 위임 해제');await A.click('#mgDx')
        # 관리자: 양식
        await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gApF table');r=await A.evaluate("[...document.querySelectorAll('#gApF tr')].map(x=>x.innerText.replace(/\\s+/g,' '))");chk(len(r)==46 and any('품의서' in x and '금액 구간 3개' in x and '새 양식' in x for x in r) and await A.evaluate("document.querySelectorAll('#gApF [data-fe]').length===4"),'관리자: 결재 양식 표(45종 — 새 양식 4종은 「새 양식」으로 표시되고 예전 편집기의 고치기 단추가 없음)',r)
        await A.click('#apfNew');await A.wait_for_selector('#afS');await A.fill('#afN','출장 신청');await A.fill('#afF [data-l]','출장지');await A.click('#afAdd');await A.wait_for_timeout(100)
        await A.evaluate("(()=>{const r=[...document.querySelectorAll('#afF .apfr')].pop();r.querySelector('[data-l]').value='예상 비용';const s=r.querySelector('[data-t]');s.value='num';s.dispatchEvent(new Event('change',{bubbles:true}));})()");await A.wait_for_timeout(150)
        await A.select_option('#afJk',index=1);await A.fill('#afJm','200000');await A.select_option('#afD','2');await A.click('#afS');await A.wait_for_selector('#gApF table',timeout=10000);await A.wait_for_timeout(300)
        r=await A.evaluate("[...document.querySelectorAll('#gApF tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('출장 신청')&&x.includes('2개'))||''")
        chk('2개' in r and '2단계' in r and '200,000 이하' in r,'새 양식 저장 → 표에 표시(칸 2개 · 2단계 · 전결 20만 원)',r);await A.click('#mgDx')
        st,j=await B.evaluate(api,['GET','apv/forms']);chk(any(f['nm']=='출장 신청' for f in j['forms']),'B: 새 양식을 바로 사용할 수 있음')
        # 꾸미기(어두운 화면)에서도 보임
        await A.click('#mgSide [data-act="vapv"]');await A.wait_for_selector('.aptabs');await A.screenshot(path='/tmp/shot138_box.jpg',type='jpeg',quality=80)
        # 3.45.3(S62-01): 전결 기준이 9,999,999,999,999원인 양식 — 화면에서 9,999,999,999,999.0001을 넣으면 미리 보기 · 저장 · 문서 보기 · 다시 올리기 모두 소수 넷째 자리와 마지막 결재가 남음
        await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gApF table');await A.click('#apfNew');await A.wait_for_selector('#afS');await A.fill('#afN','큰 금액 품의');await A.fill('#afF [data-l]','금액')
        await A.evaluate("(()=>{const s=document.querySelector('#afF .apfr [data-t]');s.value='num';s.dispatchEvent(new Event('change',{bubbles:true}));})()");await A.wait_for_timeout(150)
        await A.select_option('#afJk',index=1);await A.fill('#afJm','9,999,999,999,999');await A.select_option('#afD','2');await A.click('#afS');await A.wait_for_selector('#gApF table',timeout=10000);await A.wait_for_timeout(300)
        r=await A.evaluate("[...document.querySelectorAll('#gApF tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('큰 금액 품의'))||''");st,j=await A.evaluate(api,['GET','admin/forms']);fj=[f for f in j['forms'] if f['nm']=='큰 금액 품의'];K=fj[0]['spec']['fields'][0]['k'] if fj else 'amt'
        chk('9,999,999,999,999 이하' in r and len(fj)==1 and fj[0]['spec']['jeon']['max']=='9999999999999','S62-01 양식의 전결 기준 9,999,999,999,999 저장 → 표에 그대로 · 서버에는 소수 글로',[r,fj and fj[0]['spec'].get('jeon')])
        await A.evaluate("[...document.querySelectorAll('#gApF [data-fe]')].find(b=>b.closest('tr').innerText.includes('큰 금액 품의')).click()");await A.wait_for_selector('#afS');v=await A.input_value('#afJm');chk(v=='9,999,999,999,999','S62-01 양식 고치기 창에도 기준 금액이 그대로',v);await A.click('#mgDx')
        await A.evaluate('__w.apvNewDlg()');await A.wait_for_selector('#anGo');await A.select_option('#anF',label='큰 금액 품의');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        await A.click(f'[data-k="{K}"]');await A.keyboard.type('9999999999999');await A.click('#anT');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==1",timeout=8000);v0=await A.input_value(f'[data-k="{K}"]')
        await A.click(f'[data-k="{K}"]');await A.keyboard.press('End');await A.keyboard.type('.0001');await A.click('#anT');await A.keyboard.type('상한 근처 금액');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        v1=await A.input_value(f'[data-k="{K}"]');n1=await A.evaluate("document.querySelectorAll('#anL .apstp').length")
        chk(v0=='9,999,999,999,999' and v1=='9,999,999,999,999.0001' and n1==2,'S62-01 금액 9,999,999,999,999 → 전결(1단계), .0001을 더하고 다른 칸으로 옮겨도 값이 그대로 · 미리 보기 2단계',[v0,v1,n1])
        await A.click('#anGo');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(400)
        st,j=await A.evaluate(api,['GET','apv/docs?box=mine']);d=[x for x in j['docs'] if x['ttl']=='상한 근처 금액'][0];st,j=await A.evaluate(api,['GET','apv/docs/'+d['id']])
        await A.click('.aprow');await A.wait_for_selector('.apdoc');shown=await A.evaluate("[...document.querySelectorAll('.apfld tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('금액'))||''")
        chk(j['doc']['body'][K]=='9999999999999.0001' and len(j['doc']['steps'])==2 and '9,999,999,999,999.0001' in shown,'S62-01 저장된 문서: 금액 9,999,999,999,999.0001 · 두 단계 · 문서 보기에도 넷째 자리까지',[j['doc']['body'],len(j['doc']['steps']),shown])
        await A.click('#apWd');await A.click('#cfmOk');await A.wait_for_function("document.querySelector('.apdh .apst').textContent==='회수'",timeout=10000);await A.click('#apRedo');await A.wait_for_selector('#anGo');await A.wait_for_function("document.querySelectorAll('#anL .apstp').length==2",timeout=8000)
        v2=await A.input_value(f'[data-k="{K}"]');await A.click('#anGo');await A.wait_for_function("document.getElementById('mgDlg').hidden",timeout=10000);await A.wait_for_timeout(400)
        st,j=await A.evaluate(api,['GET','apv/docs?box=mine']);ds=[x for x in j['docs'] if x['ttl']=='상한 근처 금액' and x['st']=='run'];st,j=await A.evaluate(api,['GET','apv/docs/'+ds[0]['id']]) if ds else (0,{})
        chk(v2=='9,999,999,999,999.0001' and len(ds)==1 and j['doc']['body'][K]=='9999999999999.0001' and len(j['doc']['steps'])==2 and j['doc']['prev']==d['id'],'S62-01 회수 → 재기안: 금액 칸에 그대로 · 다시 올린 문서도 같은 금액 · 두 단계',[v2,len(ds),j.get('doc',{}).get('body')])
        if ds:await A.evaluate(api,['POST','apv/docs/'+ds[0]['id']+'/withdraw',{}])
        # 3.45.5(S64-02): 예전(3.45.2)에 숫자로 저장된 전결 기준 1.234567 — 양식 표 · 고치기 창에 1.2345로 보이고, 이름만 변경해 저장할 수 있음
        if fj:
            cx=sqlite3.connect(GDBF,timeout=10);sp=json.loads(cx.execute("SELECT spec FROM apv_forms WHERE id=?",(fj[0]['id'],)).fetchone()[0]);sp['jeon']['max']=1.234567;cx.execute("UPDATE apv_forms SET spec=? WHERE id=?",(json.dumps(sp,ensure_ascii=False),fj[0]['id']));cx.commit();cx.close()
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gApF table');r=await A.evaluate("[...document.querySelectorAll('#gApF tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('큰 금액 품의'))||''")
            await A.evaluate("[...document.querySelectorAll('#gApF [data-fe]')].find(b=>b.closest('tr').innerText.includes('큰 금액 품의')).click()");await A.wait_for_selector('#afS');v=await A.input_value('#afJm')
            await A.fill('#afN','큰 금액 품의 고침');await A.click('#afS');await A.wait_for_timeout(1500)
            if await A.evaluate("!!document.getElementById('afS')"):await A.click('#afX')   # 저장이 거절돼 고치기 창에 남아 있으면 취소(3.45.4 서버와 견줄 때)
            await A.wait_for_selector('#gApF table',timeout=10000);await A.wait_for_timeout(300)
            r2=await A.evaluate("[...document.querySelectorAll('#gApF tr')].map(x=>x.innerText.replace(/\\s+/g,' ')).find(x=>x.includes('큰 금액 품의 고침'))||''");st,j=await A.evaluate(api,['GET','admin/forms']);f2=[f for f in j['forms'] if f['id']==fj[0]['id']]
            cx=sqlite3.connect(GDBF,timeout=10);raw=json.loads(cx.execute("SELECT spec FROM apv_forms WHERE id=?",(fj[0]['id'],)).fetchone()[0])['jeon']['max'];cx.close()
            chk('1.2345 이하' in r and v=='1.2345' and '1.2345 이하' in r2 and len(f2)==1 and f2[0]['nm']=='큰 금액 품의 고침' and raw=='1.2345','S64-02 예전 숫자 기준 1.234567 양식: 표 · 고치기 창에 1.2345 → 이름만 변경해 저장됨 · 저장된 기준은 소수 글 1.2345',[r,v,r2,raw]);await A.click('#mgDx')
        # 서버가 꺼진 곳(시연판): 결재 묶음 없음
        C=await page(1280,800,False,f'http://localhost:{PORT+1}/');await C.evaluate("go('msg')");await C.wait_for_timeout(800)
        chk(await C.evaluate("!document.querySelector('#mgSide .gapv')&&!!document.querySelector('#mgSide .mgci')"),'서버 없는 시연판: 결재 묶음이 나오지 않고 기존 화면 그대로')
        chk(not E,'콘솔 오류 없음',E[:3])
        print(f'\n== shot138: {len(bad)} FAIL',bad)
    finally:
        srv.terminate();off.terminate()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
