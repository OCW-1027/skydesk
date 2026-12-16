# W528(3.66.1) 화면: 체크리스트를 눌러도 입력 유지 · 진행 중 품의 단추 · 휴대폰 발령 이력 카드 · 임시 보관에 발령 연결 · 근태 마감 단추(권한 4만) · 검색 결과 CSV (PC · 휴대폰)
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('nm') and u.get('dept')=='영업기획팀'][0]
        td=time.strftime('%Y-%m-%d',time.gmtime(time.time()+9*3600))
        s1,mv,_=call('POST','hr/moves',{'uid':P['id'],'kind':'promo','d':td,'chg':{'ttl':'차장'},'apv':1},ck)
        _,ej,_=call('GET','hr/emp?uid='+P['id'],None,ck);eno=(ej.get('emp') or {}).get('eno') or '';body={'who':P['nm']+(f' ({eno})' if eno else ''),'kind':'승진','day':td,'body':{'b':[{'t':'p','x':['사유']}]}};s2,dj,_=call('POST','apv/docs',{'form':'f_move','ttl':'발령 품의','body':body,'hrmv':mv['id']},ck)
        chk(s1==200 and s2==200,'준비: 결재 대기 발령 + 진행 중 품의',[s1,s2])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('hrm')");await A.wait_for_selector('#hmQ',timeout=30000);await A.fill('#hmQ',P['nm']);await A.wait_for_timeout(300)
                await A.click(f'#hmRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('.hmcki',timeout=15000)
                await A.fill('#hmEd','2030-03-31');await A.fill('#hmMn','비고 유지 확인');await A.click('[data-hm=mk][data-v=promo]');await A.fill('#hmMttl','과장')
                await A.click('.hmcki >> nth=0');await A.wait_for_timeout(1200);await A.click('[data-hm=cktab][data-v=out]');await A.wait_for_timeout(300)
                r=await A.evaluate("({ed:document.getElementById('hmEd').value,mn:document.getElementById('hmMn').value,tt:(document.getElementById('hmMttl')||{}).value})")
                chk(r=={'ed':'2030-03-31','mn':'비고 유지 확인','tt':'과장'},f'{dv}: 체크리스트 완료 · 구분 전환 뒤에도 계약 만료일 · 발령 입력 유지(W528-19)',r)
                pass   # 시연 결재자(가상 직원)가 품의를 자동 처리하면 휴대폰 차례에는 진행 중 품의가 없을 수 있음(GPT 3.66.2 · 3.66.3 간헐 TypeError 원인)
                r=await A.evaluate("(()=>{const t=document.querySelector('.hmmvtbl');const tr=[...t.querySelectorAll('tbody tr')].find(x=>x.textContent.includes('결재 진행 중'));if(!tr)return null;return {re:!!tr.querySelector('[data-hm=mapv]'),del:!!tr.querySelector('[data-hm=mdel]'),run:true,doc:!!tr.querySelector('[data-hm=mdoc]')};})()")
                if r is None and dv=='폰':print('ok   폰: 진행 중 품의가 시연 결재자에게 이미 처리됨 — 이 확인은 PC에서만')
                else:chk(r=={'re':False,'del':False,'run':True,'doc':True},f'{dv}: 진행 중인 품의 — 재품의 · 취소 단추 없음, 「결재 진행 중」 · 결재 문서(W528-08 · 09)',r)
                if dv=='폰':
                    await A.evaluate("document.querySelector('.hmmvtbl').scrollIntoView()");await A.wait_for_timeout(300)
                    r=await A.evaluate("({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,mx:Math.max(...[...document.querySelectorAll('.hmmvtbl td, .hmmvtbl .btn')].map(e=>e.getBoundingClientRect().right))})")
                    chk(r['sw']<=r['cw'] and r['mx']<=390,'폰: 발령 이력 카드 — 오른쪽 넘침 없음(W528-17)',r);await A.screenshot(path=os.path.join(HERE,'shot179_phmv.png'))
                else:
                    async def slow(rt):
                        await asyncio.sleep(1.8);await rt.continue_()
                    await A.route(re.compile(r'.*/api/g/hr/emp\?uid=.*'),slow);await A.click(f'#hmRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_timeout(160);await A.click('[data-hm=bulk]');await A.wait_for_timeout(2600)
                    r=await A.evaluate("({f:document.querySelectorAll('#hbF').length,eno:!!document.getElementById('hmEno')})");chk(r=={'f':1,'eno':False},'PC: 인사 카드 응답이 늦게 와도 일괄 등록 화면 유지(W530-05)',r)
                    await A.unroute(re.compile(r'.*/api/g/hr/emp\?uid=.*'));await A.click(f'#hmRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('#hmMapv',timeout=15000);await A.click('[data-hm=mk][data-v=promo]');await A.fill('#hmMttl','과장')
                    await A.check('#hmMapv');await A.click('[data-hm=mgo]');await A.wait_for_function("window.__rq&&window.__rq.RQ.st&&window.__rq.RQ.st.hrmv",timeout=20000)
                    h0=await A.evaluate("window.__rq.RQ.st.hrmv");await A.click('#rqMain [data-rq=save]');await A.wait_for_timeout(1500)
                    r=await A.evaluate("(()=>{const {RQ,rqStart}=window.__rq,x=RQ.tmps[0];RQ.st=null;rqStart(x.form,x);return {h:RQ.st.hrmv,d:x.data.hrmv};})()")
                    chk(h0 and r['h']==h0 and r['d']==h0,'PC: 임시 보관 → 이어 쓰기에도 발령 연결 유지(W528-07)',[h0,r])
                    await A.evaluate("window.__at.AT.view='close';go('att')");await A.wait_for_selector('#adBox .adok',timeout=30000)
                    a=await A.evaluate("!!document.querySelector('[data-ad=close],[data-ad=reopen]')")
                    await A.evaluate("window.__attLv=3;window.__at.AD.seq++;document.querySelector('[data-ad=now]').click()");await A.wait_for_timeout(1500);r=await A.evaluate("({b:!!document.querySelector('[data-ad=close],[data-ad=reopen]'),t:document.querySelector('#adBox .adok').innerText})")
                    chk(a and not r['b'] and '권한 4' in r['t'],'PC: 근태 마감 · 해제 단추는 근태 권한 4만, 3은 점검만(W528-16)',[a,r])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot179:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
