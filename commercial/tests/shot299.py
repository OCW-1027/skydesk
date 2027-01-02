# 3.212.0 근무표 운항관리사 근무 기준: 직원 자격 · 점검 표시 · 규정 설정 · 자동 작성이 기준을 지킴 · 영어 · 휴대폰
import asyncio,json,os,re,subprocess,time
from playwright.async_api import async_playwright
PORT=8999;U=f'http://localhost:{PORT}/';SH=os.environ.get('SHOT','/tmp');bad=[]
def ck(m,c,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False,default=str)[:800]))
    if not c:bad.append(m)
OV="[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#pSft button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]"
async def main():
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5);E=[]
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def op(lang,vp):
                cx=await b.new_context(viewport={'width':vp[0],'height':vp[1]});await cx.add_init_script("window.__SD_NOLOGIN__=true;try{localStorage.setItem('sdLang','%s')}catch(e){}"%lang);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)[:300]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort());await A.goto(U);await A.wait_for_function("window.__sf&&window.__g",timeout=180000);await A.wait_for_timeout(1500)
                await A.evaluate("go('sft')");await A.wait_for_timeout(600)
                if not await A.evaluate("(document.getElementById('sfYm')||{}).value||''"):await A.click('#grps button[data-g="tra"]');await A.click('#tabSft')
                await A.wait_for_selector('#sfSample',timeout=20000);await A.click('#sfSample');await A.wait_for_timeout(900);return A
            A=await op('ko',(1440,900));B="const F=window.__sf,ym=document.getElementById('sfYm').value,stn=document.getElementById('sfStn').value,S=F.sfSetOf(stn),P=F.sfPats(),H=F.sfHolSet(S);"
            n0=await A.evaluate("(()=>{"+B+"return F.sfEmps(stn,'').reduce((t,e)=>t+F.sfEval(e,ym,S,P,H).v.filter(v=>v.k==='dsp').length,0)})()");ck('자격이 없는 직원에게는 적용하지 않음',n0==0,n0)
            r=await A.evaluate("(()=>{"+B+"""const L=F.sfEmps(stn,'').filter(e=>e.dept==='카운터').slice(0,3);L.forEach(e=>F.sfPut('emp|'+e.id,Object.assign({},e,{sk:[...(e.sk||[]),'운항관리사']})));
              const e=F.sfEmps(stn,'').find(x=>x.id===L[0].id),R=JSON.parse(JSON.stringify(F.sfRos(ym,stn)));R.a[e.id]={};for(let d=1;d<=31;d++)R.a[e.id][d]='휴';R.a[e.id][3]='L1';R.a[e.id][4]='E2';for(let d=10;d<=17;d++)R.a[e.id][d]='D1';F.sfPut('ros|'+ym+'|'+stn,R);return {id:e.id,ids:L.map(x=>x.id),v:F.sfEval(e,ym,S,P,H).v.filter(v=>v.k==='dsp').map(v=>[v.d,v.lv,v.msg])}})()""")
            ck('13 ~ 22시 다음 날 06시: 24시간 중 10시간 초과 · 7일 연속의 7일째부터 24시간 휴식 없음',any(x[0]==4 and x[1]=='B' and '연속 24시간 중 근무 17시간' in x[2] or x[0]==4 and '연속 24시간 중' in x[2] for x in r['v']) and all(any(x[0]==d and '24시간 휴식이 없음' in x[2] for x in r['v']) for d in (16,17)) and not any(10<=x[0]<=15 for x in r['v']),r['v'])
            await A.click('#sfTab button[data-v="ros"]');await A.wait_for_timeout(500);t=await A.inner_text('#sfChk');ck('점검 목록에 표시','운항관리사' in t,t[:400]);o=await A.evaluate(OV);ck('근무표 넘침 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/299_ros.png',full_page=True)
            await A.click('#sfTab button[data-v="emp"]');await A.wait_for_timeout(400);ck('직원 탭: 자격 운항관리사 · 부서 운항통제',await A.locator('input[data-sk="운항관리사"]').count()>=3 and await A.locator('select[data-f="dept"] option',has_text='운항통제').count()>=1);await A.screenshot(path=f'{SH}/299_emp.png')
            # 자동 작성: 세 사람의 달 전체를 새로 작성해도 기준 위반 0
            q=await A.evaluate("(()=>{"+B+"""const ids=%s,R=JSON.parse(JSON.stringify(F.sfRos(ym,stn)));for(const id of ids){R.a[id]={};if(R.lk)delete R.lk[id];}F.sfPut('ros|'+ym+'|'+stn,R);return 1})()"""%json.dumps(r['ids']))
            await A.click('#sfTab button[data-v="ros"]');await A.wait_for_timeout(300);await A.click('#sfAuto');await A.wait_for_timeout(500);print('자동 초안 설명:',(await A.inner_text('#sfaPre') if await A.locator('#sfaPre').count() else '')[:200]);ck('초안 만들기 사용 가능',await A.is_enabled('#sfaRun'));await A.click('#sfaRun')
            await A.wait_for_function("(()=>{"+B+"const R=F.sfRos(ym,stn);return %s.every(id=>Object.keys(R.a[id]||{}).length>=28)})()"%json.dumps(r['ids']),timeout=90000);await A.wait_for_timeout(800)
            v=await A.evaluate("(()=>{"+B+"return F.sfEmps(stn,'').filter(e=>%s.includes(e.id)).map(e=>{const x=F.sfEval(e,ym,S,P,H);return [e.nm,x.tot.wd,x.v.filter(v=>v.k==='dsp').map(v=>[v.d,v.msg])]})})()"%json.dumps(r['ids']));ck('자동 작성: 운항관리사 3명 모두 근무가 있고 기준 위반 0',all(x[1]>=10 and not x[2] for x in v),v)
            M=await op('en',(390,844));x=await M.evaluate("(()=>{"+B+"""const e=F.sfEmps(stn,'')[0];F.sfPut('emp|'+e.id,Object.assign({},e,{sk:['운항관리사']}));const R=JSON.parse(JSON.stringify(F.sfRos(ym,stn)));R.a[e.id]={2:'휴',3:'L1',4:'E2'};F.sfPut('ros|'+ym+'|'+stn,R);return F.sfEval(F.sfEmps(stn,'').find(q=>q.id===e.id),ym,S,P,H).v.filter(v=>v.k==='dsp').map(v=>v.msg)})()""");ck('영어 문구',x and not re.search('[가-힣]',' '.join(x)),x)
            await M.click('#sfTab button[data-v="rule"]');await M.wait_for_timeout(700);l=await M.evaluate("(()=>{const r=document.querySelector('tr[data-rk=dsp]');return r?r.innerText:''})()");ck('영어 · 휴대폰 규정 설정 줄',l and not re.search('[가-힣]',l) and '128-2' in l,l);o=await M.evaluate(OV);ck('휴대폰 넘침 없음',o[0]<=1 and o[1]==0,o);await b.close()
        ck('화면 오류 없음',not E,E[:4])
    finally:srv.terminate()
    print(f'\\n== shot299: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
    if bad:raise SystemExit(1)
asyncio.run(main())
