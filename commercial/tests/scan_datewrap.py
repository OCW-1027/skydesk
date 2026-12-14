# 3.47.1 날짜 · 기간 · 시각 범위 줄바꿈 점검 — 그룹웨어 · 인사 · 교육 · 승무원 · 결재 문서 · 교육대장 인쇄(PC · 휴대폰). 줄바꿈된 날짜가 있으면 종료 코드 1
# 3.47.0 운항 · 승무원 스케줄 — 스케줄 보드 · 빈 자리 · 추천 · 배정 · 공지 · 점검표 · 묶음 등록 · 승무원 본인(내 스케줄 · 수령 확인 · 교대 요청) · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8829;URL=f'http://localhost:{PORT}/'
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
        JS="""(tag)=>{const re=/\\d{4}[-.]\\d{1,2}[-.]\\d{1,2}(?:\\s*~\\s*\\d{1,2}[-.]\\d{1,2})?|\\d{1,2}\\/\\d{1,2}(?:\\s*\\([월화수목금토일]\\))?|\\d{1,2}:\\d{2}\\s*[~–-]\\s*\\d{1,2}:\\d{2}/g,out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
          while((n=w.nextNode())){const el=n.parentElement;if(!el||!el.offsetParent&&getComputedStyle(el).position!=='fixed')continue;const s=n.nodeValue;let m;re.lastIndex=0;while((m=re.exec(s))){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const R=[...r.getClientRects()].filter(x=>x.width>0);const tops=[...new Set(R.map(x=>Math.round(x.top)))];if(tops.length>1){let p=el,cl=[];for(let i=0;i<4&&p;i++,p=p.parentElement)cl.push((p.tagName.toLowerCase())+(p.className&&typeof p.className==='string'?'.'+p.className.split(' ')[0]:''));out.push({t:m[0],at:cl.join('<')});}}}
          return out;}"""
        RES={}
        async def scan(pg,tag):
            r=await pg.evaluate(JS,tag);u={}
            for x in r:u.setdefault(x['at'],x['t'])
            RES[tag]=u;print('##',tag,await pg.evaluate("document.body.innerText.match(/\\d{4}-\\d{2}-\\d{2}/g)?.length||0"),len(r),json.dumps(u,ensure_ascii=False)[:900])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                A=await open_as(cka,w,h,'todo');await A.wait_for_timeout(2500);await scan(A,dv+' 홈')
                for pgk,sel,clk in [('my',None,None),('att',None,None),('trn',None,None),('cert',None,None),('hrm',None,None),('pay',None,None),('wk','.gwrow',None),('bd',None,None),('sv',None,None),('ct',None,None),('rs',None,None),('crw',None,None),('gd',None,None)]:
                    try:
                        await A.evaluate(f"go('{pgk}')");await A.wait_for_timeout(2500);await scan(A,dv+' '+pgk)
                    except Exception as e: print('ERR',pgk,str(e)[:100])
                # 개인 교육대장 · 교육 대장 과정 · 승무원 근무 묶음 상세 · 결재 문서
                try:
                    await A.evaluate("go('trn')");await A.wait_for_timeout(1500);await A.click('#tnSide [data-v="pc"]');await A.wait_for_selector('.tnpaper',timeout=15000);await scan(A,dv+' 개인 교육대장')
                    await A.click('#tnSide [data-v="lg"]');await A.wait_for_selector('.tnlink',timeout=15000);await A.click('.tnlink');await A.wait_for_timeout(1500);await scan(A,dv+' 대장 과정')
                except Exception as e: print('ERR trn',str(e)[:100])
                try:
                    await A.evaluate("go('trn')");await A.wait_for_timeout(1500);await A.click('#tnSide [data-v="lg"]');await A.wait_for_timeout(1500)
                    if await A.query_selector('#tnBar [data-tn="course"][data-v=""]'):await A.click('#tnBar [data-tn="course"][data-v=""]')
                    await A.wait_for_selector('#tnPq');await A.fill('#tnPq','탁');await A.wait_for_timeout(300);await A.click('.tnfind [data-tn="pc"]');await A.wait_for_selector('.tnpaper',timeout=15000);await scan(A,dv+' 개인 교육대장(가상 직원)')
                    await A.click('[data-tn="pprint"]');await A.wait_for_timeout(800);await scan(A,dv+' 교육대장 인쇄 미리보기');await A.click('#tnPrX')
                except Exception as e: print('ERR trn2',str(e)[:100])
                try:
                    await A.evaluate("go('crw')");await A.wait_for_timeout(2000);await A.click('#cwSide [data-v="pl"]');await A.wait_for_selector('.cwpr',timeout=15000);await scan(A,dv+' 근무 묶음');await A.click('.cwpr');await A.wait_for_selector('.cwposs');await scan(A,dv+' 묶음 상세')
                except Exception as e: print('ERR crw',str(e)[:100])
                try:
                    for bx in ('reg','done','mine','apv'):
                        await A.evaluate("go('wk')");await A.wait_for_timeout(1500);await A.click(f'#gwSide [data-box="{bx}"]');await A.wait_for_timeout(2000);rows=await A.query_selector_all('section.page:not([hidden]) [data-gw="doc"]')
                        print('box',bx,len(rows))
                        if rows: await rows[0].click();await A.wait_for_timeout(2500);await scan(A,dv+' 결재 문서 '+bx);break
                except Exception as e: print('ERR wk',str(e)[:100])
                try:
                    await A.evaluate("go('ct')");await A.wait_for_timeout(2000);o=await A.query_selector('section.page:not([hidden]) .gwrow [data-ct], section.page:not([hidden]) .gwrow button')
                    if o: await o.click();await A.wait_for_timeout(2000);await scan(A,dv+' 계약 상세')
                except Exception as e: print('ERR ct',str(e)[:100])
                try:   # 제증명: 가상 신청 발급 → 증명서 열기 → 인쇄 미리보기
                    st,j,_=call('GET','cert/todo',None,cka)
                    for x in (j.get('rows') or j.get('todo') or [])[:2]: call('POST',f"cert/{x['id']}/ok",{},cka)
                    await A.evaluate("go('cert')");await A.wait_for_timeout(1500);found=False
                    nbx=len(await A.query_selector_all('section.page:not([hidden]) [data-ce="box"]'))
                    for bi in range(nbx):
                        await A.locator('section.page:not([hidden]) [data-ce="box"]').nth(bi).click();await A.wait_for_timeout(1200);o=await A.query_selector('section.page:not([hidden]) [data-ce="open"]')
                        if o: await o.click();await A.wait_for_timeout(1500);found=True;break
                    if found:
                        await scan(A,dv+' 증명서');pr=await A.query_selector('[data-ce="print"]')
                        if pr: await pr.click();await A.wait_for_timeout(1000);await scan(A,dv+' 증명서 인쇄');await A.evaluate("document.body.classList.remove('wkprinting');const w=document.getElementById('wkPrn');if(w)w.hidden=true")
                    else: print('ERR cert: 열 증명서 없음')
                except Exception as e: print('ERR cert',str(e)[:100])
                try:
                    await A.evaluate("go('my')");await A.wait_for_timeout(2000);await scan(A,dv+' 내 정보')
                except Exception as e: print('ERR my',str(e)[:100])
            await b.close()
        bad=[k for k,v in RES.items() if v];print('\n== scan_datewrap:', '모두 통과' if not bad else 'FAIL '+str(bad))
        if bad: import sys;sys.exit(1)
    finally:
        srv.terminate()
asyncio.run(main())
