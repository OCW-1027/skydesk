# 3.58.0 페어링 수정 화면: 번호 · 시각 수정해 저장 → 서버 반영(배정 유지), 휴대폰 잘림 없음
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8877;U=f'http://localhost:{PORT}/'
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
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('crw')");await A.wait_for_timeout(1500);await A.evaluate("()=>{const t=document.querySelector('#pCrw [data-cw=navtg]');if(t&&t.offsetParent&&!document.querySelector('#pCrw [data-cw=v][data-v=pl]').offsetParent)t.click();}");await A.wait_for_timeout(300);await A.click("#pCrw [data-cw=v][data-v=pl]");await A.wait_for_timeout(1500)
                await A.click("#cwMain .cwpr >> nth=-1");await A.wait_for_selector('[data-cw=pedit]',timeout=10000);await A.click('[data-cw=pedit]');await A.wait_for_selector('[data-pe=code]')
                code0=await A.evaluate("document.querySelector('[data-pe=code]').value")
                cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 페어링 수정 화면 가로 스크롤 없음')
                if dv=='PC':
                    await A.screenshot(path=os.path.join(HERE,'shot173_pe.png'),full_page=True)
                    await A.evaluate("""()=>{const sh=v=>{const d=new Date(v+'Z');d.setUTCMinutes(d.getUTCMinutes()+15);return d.toISOString().slice(0,16);};document.querySelectorAll('#cwMain input[type=datetime-local]').forEach(i=>i.value=sh(i.value));document.querySelector('[data-pe=code]').value='ZZ901';}""")
                    await A.click('[data-cw=pedsave]');await A.wait_for_timeout(2500)
                    m=await A.evaluate("(document.getElementById('cwPeM')||{}).textContent||''");t=await A.evaluate("document.getElementById('cwTtl').textContent")
                    chk(t=='페어링 ZZ901',f'PC: 번호 · 시각 15분 늦춰 저장 → 상세에 새 번호',[t,m,code0])
                    # 12/18 페리(정비 입고, 편도 ICN→XMN): 기장 · 부기장만 · 이동 확인 필요 → 뒤에 타사 편승 구간 추가 → 표시 사라짐
                    s0=(int(time.time()*1000)//3600000+50)*3600000
                    st2,j2,_=call('POST','crew/pairs',{'rows':[{'code':'FER01','kind':'flt','s':s0,'e':s0+5*3600000,'acType':'B738','base':'ICN','need':{'CAP':1,'FO':1},'posn':'out:gnd<XMN','legs':[{'fl':'TW901','dep':s0+3600000,'arr':s0+16200000,'from':'ICN','to':'XMN','fer':1,'fp':'mxi'}]}]},ck)
                    fid=(j2.get('ids') or [''])[0];await A.evaluate(f"__CW.d0={s0-86400000};__CW.view='pl'");await A.evaluate("()=>{const t=document.querySelector('#pCrw [data-cw=navtg]');if(t&&t.offsetParent&&!document.querySelector('#pCrw [data-cw=v][data-v=pl]').offsetParent)t.click();}");await A.wait_for_timeout(300);await A.click("#pCrw [data-cw=v][data-v=pl]");await A.wait_for_timeout(1500)
                    await A.click(f'#cwMain .cwpr[data-id="{fid}"]');await A.wait_for_selector('[data-cw=pedit]',timeout=10000);t1=await A.inner_text('#cwMain')
                    chk(st2==200 and '이동 확인 필요' in t1 and '페리 · 정비 입고' in t1 and '기장 · 부기장만' in t1,'페리(정비 입고) 페어링: 「페리 · 정비 입고」 「기장 · 부기장만」 · 이동 확인 필요 안내',[st2,t1[:300]])
                    await A.click('[data-cw=pedit]');await A.wait_for_selector('[data-pe=code]');await A.click('[data-cw=pedmv][data-v=end]');await A.wait_for_selector('[data-pe=fr1]')
                    pv=await A.evaluate("[document.querySelector('[data-pe=fr1]').value,document.querySelector('[data-pe=to1]').value,!!document.querySelector('[data-cw=pedpm][data-v=oal][aria-pressed=true]')]")
                    # W546-08: 나리타까지만 넣으면 계속 안내 → 인천으로 변경하면 사라짐
                    await A.fill('[data-pe=f1]','OZ999');await A.fill('[data-pe=to1]','NRT');await A.click('[data-cw=pedsave]');await A.wait_for_timeout(2500);t15=await A.inner_text('#cwMain')
                    chk('이동 확인 필요' in t15 and 'NRT에서 베이스' in t15,'W546-08 샤먼 → 나리타 타사 편승만 넣으면 「이동 확인 필요」(나리타에서 베이스로) 유지',[t15[:300]])
                    await A.click('[data-cw=pedit]');await A.wait_for_selector('[data-pe=to1]');await A.fill('[data-pe=to1]','ICN');await A.click('[data-cw=pedsave]');await A.wait_for_timeout(2500);t2=await A.inner_text('#cwMain')
                    chk(pv==['XMN','ICN',True] and '이동 확인 필요' not in t2 and 'OZ999' in t2 and '타사 편승' in t2,'종료 후 이동 구간 추가(XMN → ICN · 타사 편승 기본) · 저장 후 이동 확인 필요 사라짐',[pv,t2[:400]])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot173:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
