# 3.129.1 G2 조직 개편 미리 보기 — 부서 신설 · 이름 변경 · 본부 이동 · 통합 · 사람 이동 · 부서장 · 확인할 점 · 저장 · CSV · 기안문(임시 보관까지) · 실제 조직은 그대로 (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8898;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,sy0,_=call('GET','sync',None,ck);D0=json.dumps(sorted([(d['nm'],d.get('hq',''),d.get('head','')) for d in sy0.get('depts',[])]),ensure_ascii=False)
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('hrm')");await A.wait_for_selector('[data-hro=open]',timeout=30000);await A.wait_for_selector('#hmRows .hmrow',timeout=30000)
                await A.click('[data-hro=open]');await A.wait_for_selector('.hrotree .hrod')
                n0=await A.evaluate("document.querySelectorAll('.hrod').length");chk(n0>=5,f'{dv}: 개편판 — 지금 조직 {n0}개 부서',n0)
                # 부서 고르기 → 구성원 2명 → 새 부서로 이동
                src=await A.evaluate("[...document.querySelectorAll('.hrod')].map(b=>[b.dataset.v,parseInt(b.querySelector('small').textContent.split('→')[1])]).filter(x=>x[1]>=3)[0][0]")
                await A.click(f'.hrod[data-v="{src}"]');await A.fill('#hroNew','디지털혁신팀');await A.click('[data-hro=add]');await A.wait_for_selector('.hrod[data-v="디지털혁신팀"].on')
                await A.click(f'.hrod[data-v="{src}"]');await A.wait_for_selector('[data-hroc]');ids=await A.evaluate("[...document.querySelectorAll('[data-hroc]')].slice(0,2).map(x=>x.dataset.hroc)")
                for i in ids:await A.check(f'[data-hroc="{i}"]')
                await A.click('[data-hro=mv][data-v="디지털혁신팀"]');await A.wait_for_selector('#hroMv tbody tr')
                mv=await A.evaluate("document.querySelectorAll('#hroMv tbody tr').length");chk(mv==2,f'{dv}: 2명 새 부서로 이동 → 변경 명단 2명',mv)
                iss=await A.inner_text('.hro');chk('디지털혁신팀: 부서장 없음' in iss,f'{dv}: 확인할 점 — 새 부서 부서장 없음',iss[-400:])
                await A.click('.hrod[data-v="디지털혁신팀"]');await A.click(f'[data-hro=head][data-v="{ids[0]}"]');iss=await A.inner_text('.hro');chk('디지털혁신팀: 부서장 없음' not in iss,f'{dv}: 부서장 지정하면 사라짐')
                await A.fill('#hroRen','DX추진팀');await A.click('[data-hro=ren]');await A.wait_for_selector('.hrod[data-v="DX추진팀"]')
                await A.fill('#hroHq','경영지원본부');await A.click('[data-hro=hqn]');cmp=await A.inner_text('#hroCmp');chk('DX추진팀' in cmp and '경영지원본부' in cmp,f'{dv}: 이름 바꾸기 · 본부 옮기기 → 비교표',cmp[:200])
                # 통합: 다른 작은 부서를 src로 합치기
                tgt=await A.evaluate(f"[...document.querySelectorAll('.hrod')].map(b=>b.dataset.v).filter(v=>v!=='{src}'&&v!=='DX추진팀')[0]")
                await A.click(f'.hrod[data-v="{tgt}"]');await A.click(f'[data-hro=merge][data-v="{src}"]');await A.click('#cfmOk');await A.wait_for_selector(f'.hrod[data-v="{src}"].on')
                gone=await A.evaluate(f"!document.querySelector('.hrod[data-v=\"{tgt}\"]')");cmp=await A.inner_text('#hroCmp');chk(gone and '없어짐' in cmp,f'{dv}: 「{tgt}」 통합 → 비교표에 없어짐',cmp[-200:])
                if dv=='PC':
                    await A.fill('#hroTtl','2027 조직 개편 시험안');await A.fill('#hroDay','2027-01-01');await A.click('[data-hro=save]');await A.wait_for_selector('.hro [data-hro=load]')
                    sv=await A.inner_text('.hro .ctacts');chk('2027 조직 개편 시험안' in sv,'개편안 저장',sv[:120])
                    async with A.expect_download() as dl:await A.click('[data-hro=csv]')
                    t=open(await (await dl.value).path(),encoding='utf-8-sig').read();chk(t.startswith('사번,이름') and 'DX추진팀' in t and '부서 폐지' in t and '2027-01-01' in t,'변경 명단 CSV',t[:300])
                    await A.click('[data-hro=reset]');await A.click('#cfmOk');await A.wait_for_timeout(300);n1=await A.evaluate("document.querySelectorAll('.hrod').length");chk(n1==n0,'지금 조직으로 다시',[n0,n1])
                    await A.click('.hro [data-hro=load]');await A.wait_for_selector('.hrod[data-v="DX추진팀"]');chk(True,'저장한 안 불러오기')
                    await A.click('[data-hro=apv]');await A.wait_for_selector('#rqT',timeout=30000);await A.wait_for_function("document.getElementById('rqMain').innerText.includes('.csv')",timeout=30000)
                    ttl=await A.input_value('#rqT');body=await A.inner_text('#rqMain')
                    chk('[품의] 2027 조직 개편 시험안 — 2027-01-01 시행'==ttl and all(x in body for x in ('개편 요약','부서별 인원','인원 이동 명단','DX추진팀','검토 사항')),'기안문으로 결재 올리기 — 제목 · 요약 · 인원표 · 이동 명단 · CSV 첨부',[ttl,body[:400]])
                    await A.click('[data-rq="save"]');await A.wait_for_timeout(1500);s2,tm,_=call('GET','gw/tmp',None,ck);chk(s2==200 and any('조직 개편 시험안' in (x.get('ttl') or '') for x in tm.get('rows',[])),'서버가 기안 본문을 받아 임시 보관',[s2,str(tm)[:200]])
                else:
                    m=await A.evaluate("document.documentElement.scrollWidth");chk(m<=w+1,'폰: 가로 넘침 없음',m)
                await cx.close()
            await b.close()
        _,sy1,_=call('GET','sync',None,ck);D1=json.dumps(sorted([(d['nm'],d.get('hq',''),d.get('head','')) for d in sy1.get('depts',[])]),ensure_ascii=False)
        chk(D0==D1,'실제 조직도는 그대로(연습판만 바뀜)')
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print('\n== shot212:',('FAIL '+str(len(bad))) if bad else '모두 통과',bad)
    if bad:raise SystemExit(1)
asyncio.run(main())
