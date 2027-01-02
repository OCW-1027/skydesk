# 3.40.0: Garrula 2차 — 1차 표에서 2차로 변경됨 · 본부 · 부서 · 부서장 조직도 · 연락처 검색 · 휴대폰 공개 설정 · 조직도 CSV(미리 보기 → 적용 → 채널 인원 이동) · 미발급 ID 발급 · 자료 링크 카드 · 허용 주소 · 글자 안전
import asyncio,json,os,re,subprocess,time
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8798;URL=f'http://localhost:{PORT}/';DBF='/tmp/g108.sqlite'
SRV=os.environ.get('G_FN',os.path.join(HERE,'..','server','garrula_api.js'))
def start(fn):
    return subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),G_DB=DBF,G_FN=fn),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
async def main():
    for f in [DBF,DBF+'-wal',DBF+'-shm']:
        if os.path.exists(f):os.remove(f)
    old=os.environ.get('G_V1',os.path.join(HERE,'..','server','garrula_api_v1.js'))   # 1차 서버 파일(저장소 c008708). 없으면 1차 → 2차 변경됨 확인을 건너뜀
    if not os.path.exists(old):subprocess.run(f'cd /home/claude/skydesk 2>/dev/null && git show c008708:"functions/api/g/[[path]].js" > {old}',shell=True)
    if not os.path.exists(old) or not os.path.getsize(old):old=SRV;print('note 1차 서버 파일이 없어 같은 서버로 시작(변경됨 확인 생략)')
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    hdr={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    import urllib.request
    def call(m,p,body=None,ck=None):
        import urllib.parse;rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(p,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(hdr,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    # 1차 서버로 관리자 · 글 하나
    s1=start(old);time.sleep(1.5)
    st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0]
    call('POST','msgs',{'ch':'ops','x':'1차 때 쓴 글'},ck);s1.terminate();time.sleep(0.5)
    srv=start(SRV);time.sleep(1.5)
    try:
        st,j,_=call('GET','sync?ev=0',None,ck);chk(st==200 and 'depts' in j,'1차 표 → 2차 서버: 세션 유지 · 새 표(본부 · 부서) 사용',[st,list(j.keys())])
        st,j,_=call('GET','chans/ops/msgs',None,ck);chk(any(m['x']=='1차 때 쓴 글' for m in j.get('msgs',[])),'1차 글 그대로')
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(w,h,mob=False,cookie=None):
                cx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                if cookie:await cx.add_cookies([{'name':'gs','value':cookie.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True,'sameSite':'Lax'}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
                await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_function("window.__g&&window.__g.GS.cfg",timeout=20000);await pg.wait_for_timeout(600);return pg
            A=await page(1440,900,cookie=ck)
            await A.wait_for_function("window.__g.GS.on",timeout=15000)
            await A.evaluate("go('msg')");await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.evaluate("(async()=>{await __g.gApi('POST','admin/seed',{});await __g.sync();document.getElementById('mgDlg').hidden=true;})()");await A.wait_for_function("window.__g.GS.demo",timeout=15000);await A.wait_for_timeout(800)
            r=await A.evaluate("[...document.querySelectorAll('#mgSide .mgci')].map(x=>x.dataset.c)")
            chk('h:영업본부' in r,'시연 자료: 본부 채널(영업본부) 자동',r)
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gTree')
            r=await A.evaluate("(()=>({hq:[...document.querySelectorAll('.ghq>summary')].map(x=>x.firstChild.textContent.trim()),heads:document.querySelectorAll('.ghead').length}))()")
            chk('영업본부' in r['hq'] and '운항본부' in r['hq'] and r['heads']>=10,'조직도: 본부 → 부서 → 직원, 부서장 표시',r)
            await A.fill('#gOq','도쿄');await A.wait_for_timeout(200)
            r=await A.evaluate("[...document.querySelectorAll('.gp:not([hidden]) .gpn b')].map(x=>x.textContent)")
            chk(sorted(r)==['노준혁','사토 미유','임소율'],'연락처 검색 「도쿄」',r)
            # 내 휴대폰(비공개)
            await A.fill('#gMm','090-1111-2222');await A.click('#gMsv');await A.wait_for_timeout(500)
            # 사용자 B 발급
            await A.wait_for_selector('#gaL');await A.fill('#gaL','sd0102');await A.fill('#gaN','김지점');await A.fill('#gaD','인천공항지점');await A.fill('#gaS','ICN');await A.click('#gaGo');await A.wait_for_selector('#gaM b.mono');tmp=await A.inner_text('#gaM b.mono')
            await A.click('#mgDx')
            st,j,c=call('POST','login',{'lid':'sd0102','pw':tmp});ckb=c.split(';')[0];call('POST','pw',{'old':tmp,'pw':'Kim-branch-77'},ckb)
            st,j,_=call('GET','sync?ev=0',None,ckb);adm=[u for u in j['users'] if u['lid' if 'lid' in u else 'nm']=='오창우' or u['nm']=='오창우'][0]
            chk(adm['mob']=='' and 'lid' not in adm,'B: 관리자 휴대폰(비공개) · 로그인 ID 안 보임',adm)
            chk('h:공항서비스본부' in [c['id'] for c in j['chans']],'B: 부서(인천공항지점)의 본부 채널 자동',[c['id'] for c in j['chans']])
            # 공개로 변경하면 보임
            call('POST','me/profile',{'mob':'090-1111-2222','mob_open':True},ck)
            st,j,_=call('GET','sync?ev=0',None,ckb);adm=[u for u in j['users'] if u['nm']=='오창우'][0];chk(adm['mob']=='090-1111-2222','공개를 켜면 B에게 휴대폰 보임',adm)
            st,j,_=call('POST','admin/org',{'rows':[],'dry':1},ckb);chk(st==404,'B: 조직도 올리기 불가',st)
            st,j,_=call('POST','admin/settings',{'links':'x.com'},ckb);chk(st==404,'B: 허용 주소 설정 불가',st)
            # 조직도 CSV(실제 화면): B 이동 · 신규 1명(부서장)
            csv='﻿사번,이름,본부,부서,직책,공항,이메일,내선,부서장\nadmin,오창우,영업본부,영업기획팀,차장,,,,\nsd0102,김지점,공항서비스본부,김포공항지점,대리,GMP,kim@example.com,1234,\nsd0201,조운송,공항서비스본부,운송팀,팀장,ICN,,,Y\n,이름빈부서,,,,,,,\n'
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.set_input_files('#gOf',files=[{'name':'org.csv','mimeType':'text/csv','buffer':csv.encode('utf-8')}]);await A.wait_for_selector('.gpvw')
            pv=await A.inner_text('.gpvw')
            chk('이동 · 변경 2' in pv and '신규 1' in pv and '5행' in pv,'미리 보기: 이동 2 · 신규 1 · 빈 줄 행 번호',pv[:300])
            chk(await A.evaluate("document.getElementById('gOa').disabled"),'오류 행이 있으면 적용 단추 막힘')
            csv=csv.replace(',이름빈부서,,,,,,,\n','')
            await A.set_input_files('#gOf',files=[{'name':'org.csv','mimeType':'text/csv','buffer':csv.encode('utf-8')}]);await A.wait_for_timeout(800)
            pv=await A.inner_text('.gpvw');chk('운송팀 — 조운송' in pv,'미리 보기: 부서장(신규 포함)',pv[:400])
            await A.click('#gOa');await A.wait_for_timeout(1200)
            st,j,_=call('GET','sync?ev=0',None,ckb);ids=[c['id'] for c in j['chans']]
            chk('d:김포공항지점' in ids and 's:GMP' in ids and 'd:인천공항지점' not in ids and 's:ICN' not in ids,'적용 → B 채널이 김포 부서 · GMP 공항으로 이동',ids)
            st,j,_=call('GET','chans/'+'d:김포공항지점'.replace(':','%3A')+'/msgs',None,ckb);chk(any('합류' in m['x'] for m in j['msgs']),'새 부서 채널에 합류 안내',[m['x'] for m in j['msgs']][-2:])
            st,j,_=call('GET','chans/all/msgs',None,ckb);chk(any('조직도가 변경되었습니다' in m['x'] for m in j['msgs']),'전사 공지에 조직 변경 안내')
            # 미발급 신규 → ID 발급(화면)
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.wait_for_selector('#gAdm table');await A.fill('#gaQ','조운송');await A.click('tr:not([hidden]) [data-rs]');await A.wait_for_selector('#gaM b.mono');tmp2=await A.inner_text('#gaM b.mono')
            st,j,c=call('POST','login',{'lid':'sd0201','pw':tmp2});chk(st==200 and j['me']['must_change']==1,'미발급 신규 → ID 발급 → 임시 비밀번호로 로그인',[st,j.get('err')])
            st,j,_=call('GET','sync?ev=0',None,ckb);u=[x for x in j['users'] if x['nm']=='조운송'][0];chk(u['hq']=='공항서비스본부' and u['stn']=='ICN','신규 직원: 본부 · 공항 반영',u)
            await A.click('#mgDx')
            # 허용 주소 · 자료 카드 · 글자 안전
            await A.click('[data-act="org"]');await A.click('#gOrgW [data-x="acct"]');await A.fill('#gLk','https://drive.google.com/x, sharepoint.com');await A.click('#gLkS');await A.wait_for_timeout(800);await A.click('#mgDx')
            await A.wait_for_function("window.__g.GS.links==='drive.google.com,sharepoint.com'",timeout=10000)
            ch='d:영업기획팀';url='https://drive.google.com/file/d/abc123/view';name='1월 단체 명단'
            try:
                await A.click(f'.mgci[data-c="{ch}"]')
                await A.wait_for_function("c=>window.__g.cur()===c",arg=ch,timeout=8000)
                await A.click('#mgClip')
                await A.wait_for_function("document.activeElement.id==='gCu'",timeout=8000)
                await A.fill('#gCu',url);await A.fill('#gCn',name)
                await A.wait_for_function("([c,u,n])=>window.__g.cur()===c && document.querySelector('#gCu')?.value===u && document.querySelector('#gCn')?.value===n",arg=[ch,url,name],timeout=5000)
                await A.click('#gCo')
                await A.wait_for_function("([c,v])=>window.__g.cur()===c && document.querySelector('#mgIn')?.value.includes(v)",arg=[ch,'📎 '+name+' '+url],timeout=5000)
                chk(True,'📎 자료 공유 → 입력 항목에 링크')
                await A.press('#mgIn','Enter')
                await A.wait_for_function("u=>[...document.querySelectorAll('#mgFeed a.mgfile')].some(a=>a.href===u)",arg=url,timeout=10000)
            except Exception:
                state=None
                try:state=await A.evaluate("()=>({filled:['gCu','gCn','mgIn'].map(k=>!!document.getElementById(k)?.value),focus:document.activeElement?.id})")
                except Exception:pass
                print('STEP_FAIL link',state,flush=True)
                raise SystemExit(1) from None
            await A.fill('#mgIn','참고 https://docs.google.com/document/d/zz 와 <img src=x onerror="window.__x=1"> javascript:alert(1)');await A.press('#mgIn','Enter');await A.wait_for_timeout(1200)
            r=await A.evaluate("(()=>{const L=[...document.querySelectorAll('#mgFeed .mgp')].slice(-2);return {card:!!L[0].querySelector('a.mgfile[href^=\"https://drive.google.com\"]'),cardTxt:(L[0].querySelector('.mgfile')||{}).textContent,deny:L[1].textContent.indexOf('허용되지 않은 주소')>=0,img:!!L[1].querySelector('.mgtx img'),xss:!!window.__x,js:!!L[1].querySelector('a[href^=\"javascript\"]'),rel:(L[0].querySelector('.mgtx a')||{}).rel};})()")
            chk(r['card'] and 'Google 드라이브' in (r['cardTxt'] or '') and r['rel']=='noopener noreferrer','드라이브 링크 → 자료 카드(새 창 · noopener)',r)
            chk(r['deny'],'허용 주소 밖(docs.google.com) → 글자로만',r)
            chk(not r['img'] and not r['xss'] and not r['js'],'글 속 HTML · javascript: 실행 안 됨',r)
            chk(not E,'페이지 오류 없음',E[:3])
            await b.close()
    finally: srv.terminate()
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
