# 3.72.0 인원 현황: 입퇴사 추이 그래프(재직 선 · 입사/퇴직 막대 · 표로 보기) · 인사 기록 전체 내려받기(.xlsx — 기본 + 인사기록카드 시트, 퇴직자 포함 칩) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request,zipfile,io
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8886;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[];st_n=0
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,tr,_=call('GET','hr/trend',None,ck);_,sj,_=call('GET','hr/stats',None,ck);st_n=sum(r['on']+r['leave'] for r in sj['rows']);chk(len(tr.get('months',[]))==24,'준비: 추이 24개월',len(tr.get('months',[])))
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('hrm')");await A.wait_for_selector('[data-hm=stat]',timeout=30000);await A.click('[data-hm=stat]');await A.wait_for_selector('.hstr',timeout=15000)
                r=await A.evaluate("(()=>{const s=document.querySelector('.hstr'),sec=s.closest('.mysec');return {bars:s.querySelectorAll('.hsbj,.hsbo').length,hit:s.querySelectorAll('.hshit').length,pts:s.querySelector('.hsln').getAttribute('points').split(' ').length,ttl:sec.querySelector('h4').textContent,lg:sec.querySelector('.hslg').textContent,tip:s.querySelector('.hshit title').textContent,sw:document.documentElement.scrollWidth,sr:s.getBoundingClientRect().right}})()")
                chk(r['hit']==24 and r['pts']==24 and r['bars']>0 and '입퇴사 추이' in r['ttl'] and '재직 인원' in r['lg'] and '입사' in r['tip'] and r['sw']<=w and r['sr']<=w+1,f'{dv}: 입퇴사 추이 — 24개월 선 · 막대 · 범례 · 칸마다 수치',r)
                await A.click('.hstd summary');n=await A.evaluate("document.querySelectorAll('.hstd tbody tr').length");chk(n==24,f'{dv}: 표로 보기 24줄',n)
                if dv=='폰':
                    m=await A.evaluate("(()=>({sw:document.documentElement.scrollWidth,wrap:[...document.querySelectorAll('.hsxl .btn,.hsxl .wkpick')].some(e=>e.getBoundingClientRect().height>44)}))()")
                    chk(m['sw']<=390 and not m['wrap'],'폰: 넘침 · 단추 줄바꿈 없음',m);await A.locator('.hstr').screenshot(path=os.path.join(HERE,'shot186_ph.png'))
                if dv=='PC':
                    async with A.expect_download(timeout=120000) as dl:await A.click('[data-hm=xlsx]')
                    d=await dl.value;pth='/tmp/shot186a.xlsx';await d.save_as(pth);z=zipfile.ZipFile(pth);names=z.namelist();wb=z.read('xl/workbook.xml').decode();s1=z.read('xl/worksheets/sheet1.xml').decode()
                    import openpyxl;W=openpyxl.load_workbook(pth);ws=W.worksheets[0];hd=[c.value for c in ws[1]];nr=ws.max_row
                    _,ex,_=call('GET','hr/export',None,ck)
                    chk(d.suggested_filename.endswith('.xlsx') and len(W.worksheets)==10 and hd[:2]==['사번','이름'] and nr==st_n+1 and W.worksheets[1].title=='가족사항' and ws.freeze_panes=='A2','PC: 엑셀 — 시트 10개(기본 + 인사기록카드 9) · 첫 줄 고정 · 전체 인원',[d.suggested_filename,[x.title for x in W.worksheets],hd[:3],nr,st_n,ws.freeze_panes])
                    await A.click('[data-hm=xout]');pr=await A.evaluate("document.querySelector('[data-hm=xout]').getAttribute('aria-pressed')")
                    async with A.expect_download(timeout=120000) as dl2:await A.click('[data-hm=xlsx]')
                    await (await dl2.value).save_as('/tmp/shot186b.xlsx');W2=openpyxl.load_workbook('/tmp/shot186b.xlsx');n2=W2.worksheets[0].max_row;sts=set(c.value for c in W2.worksheets[0]['L'][1:])
                    chk(pr=='true' and n2>=nr and '재직' in sts,'PC: 퇴직자 포함 칩 → 다시 내려받기',[pr,nr,n2,list(sts)[:5]])
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot186: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
