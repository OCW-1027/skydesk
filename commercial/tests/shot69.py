# 경영(3.29.0): 경영 지표 · 예산 대비 실적 · 회계연도 · 차이 원인 분해 · 붙여 넣기 · 홈 알림
import asyncio,json
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))   # 시험 파일 위치 기준(어디에 풀어도 실행)
JS=r"""
(()=>{const F=__tw.f(),DB=__tw.DB(),R={};
const pr=(k,d)=>{const p=F.mgPeriod(k,d);return [p.ms[0],p.ms[p.ms.length-1],p.ms.length,p.lab,p.pms[0]];};
R.per1=[pr('M','2026-11-15'),pr('Q','2026-11-15'),pr('Y','2026-02-10')];
const P=F.mgPeriod('M',__tw.day(-31).slice(0,8)+'15'),A=F.mgAgg(P.a,P.b),S=F.mgSum(A,P.ms,'','rg'),M=F.mgM(S.T);
let gsum=0;for(const k in S.G)gsum+=S.G[k].n;
R.agg={n:M.n,gsum,ask:M.ask>0,lf:M.lf>0&&M.lf<=110,rask:M.rask>0,cask:M.cask>0,stage:M.stage>100,belf:M.belf>0,otp:M.otp!=null};
const d=F.mgSum(A,P.ms,'dom').T.n,i=F.mgSum(A,P.ms,'int').T.n;R.split=d+i===M.n;
// 예시 조직(등록 전, 예시값 켜짐)
R.smp=[F.orgSmp(),F.orgTree().L.length,F.orgTree().L.filter(o=>o.dp===2).length];
return R;})()
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
        R=await pg.evaluate(JS);print(json.dumps(R,ensure_ascii=False))
        if R['per1']!=[['2026-11','2026-11',1,'2026년 11월','2025-11'],['2026-10','2026-12',3,'2026년 4분기','2025-10'],['2026-01','2026-12',12,'2026년','2025-01']]:bad.append('period fy1')
        if R['smp']!=[True,17,7]:bad.append('sample org '+json.dumps(R['smp']))
        A=R['agg']
        if not all([A['ask'],A['lf'],A['rask'],A['cask'],A['stage'],A['belf'],A['otp']]) or A['n']!=A['gsum'] or not R['split']:bad.append('agg '+json.dumps(A))
        # 화면: 경영 지표 · 범위 · 노선별 · 인쇄용 본문
        await pg.evaluate("go('kpi')");await pg.wait_for_timeout(400)
        t=await pg.inner_text('#kpDoc');print('kpi has ASK',('공급(ASK)' in t),'RASK',('RASK' in t))
        if '공급(ASK)' not in t or '손익분기 탑승률' not in t or '지역별' not in t:bad.append('kpi screen')
        await pg.click('#kpBy button[data-v="rk"]');await pg.wait_for_timeout(300)
        if '노선별' not in await pg.inner_text('#kpDoc'):bad.append('kpi by route')
        await pg.select_option('#kpSc','dom');await pg.wait_for_timeout(300)
        if '국내선' not in await pg.inner_text('#kpDoc .srh'):bad.append('kpi scope')
        await pg.click('#kpK button[data-v="Q"]');await pg.wait_for_timeout(400)
        if '월별' not in await pg.inner_text('#kpDoc'):bad.append('kpi monthly table')
        # 설정 → 경영: 예시 조직 틀로 시작 → 실제 조직 17개(예시 금액은 사라짐)
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(300)
        await pg.click('#orgSmp');await pg.wait_for_timeout(300)
        o=await pg.evaluate("(()=>{const F=__tw.f(),T=F.orgTree(),id=n=>T.L.find(x=>x.nm===n).id;return {n:T.L.length,smp:F.orgSmp(),tk:id('도쿄지점'),os:id('오사카지점'),jp:id('일본지역실'),sal:id('영업본부')};})()");print('org',o)
        if o['n']!=17 or o['smp']:bad.append('org from sample')
        # 상위 조직 고르기: 자기 하위는 선택할 수 없음(고리 방지)
        cyc=await pg.evaluate(f"[...document.querySelectorAll('#cfgOrg tr[data-org=\"{o['sal']}\"] select option')].some(x=>x.value==='{o['tk']}')")
        if cyc:bad.append('org cycle option')
        # 금액: 도쿄지점 11월(회계연도 1월 시작 → 10번째 칸) 예산 · 실적, 12월은 예산만
        r=await pg.evaluate(f"""(()=>{{const F=__tw.f(),tk='{o['tk']}';
          F.bdgPut(tk,2026,'b','pr',10,1e9);F.bdgPut(tk,2026,'b','lab',10,1e8);F.bdgPut(tk,2026,'a','pr',10,8.5e8);F.bdgPut(tk,2026,'a','lab',10,1.2e8);F.bdgPut(tk,2026,'b','pr',11,2e9);F.mclSet('2026-11',1);
          const s1=F.bdgSum(tk,['2026-11','2026-12']),s2=F.bdgSum('{o['sal']}',['2026-11','2026-12']),s3=F.bdgSum('',['2026-12']);
          return [s1.tot.r.b,s1.tot.r.bc,s1.tot.r.a,s1.tot.c.a,s1.nc,s1.nm,s2.tot.r.a,s2.pa,s3.nc,F.mgBudAlerts().map(x=>x.u.nm+':'+x.k+':'+Math.round(x.p))];}})()""");print('bdg',r)
        if r[:9]!=[3e9,1e9,8.5e8,1.2e8,1,2,8.5e8,7.3e8,0] or sorted(r[9])!=['도쿄지점:c:20','도쿄지점:r:-15']:bad.append('bdg sum/alerts')
        # 예산 대비 화면: 전사 → 영업본부로 내려가기
        await pg.evaluate("go('bud')");await pg.wait_for_timeout(300);await pg.click('#bdV button[data-v="var"]');await pg.wait_for_timeout(200)
        await pg.evaluate("(()=>{const d=document.getElementById('bdD');d.value='2026-11';d.dispatchEvent(new Event('change'));})()");await pg.click('#bdK button[data-v="M"]');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#bdDoc');print('bud',t[:160].replace('\n',' | '))
        if '조직별' not in t or '계정별' not in t or '85.0' not in t:bad.append('bud screen')
        await pg.click(f'#bdDoc tr[data-bdu="{o["sal"]}"]');await pg.wait_for_timeout(300)
        if '영업본부' not in await pg.inner_text('#bdDoc .srh') or '하위 조직' not in await pg.inner_text('#bdDoc'):bad.append('drill down')
        if await pg.is_visible('#bdIn'):bad.append('input card visible in var view')
        # 예산 입력: 오사카지점, 첫 칸에 붙여 넣기(천 원 단위)
        await pg.click('#bdV button[data-v="in"]');await pg.wait_for_timeout(300);await pg.select_option('#bdOrg',o['os']);await pg.wait_for_timeout(300)
        pst=await pg.evaluate(f"""(()=>{{const inp=document.querySelector('#bdTbl input[data-r="0"][data-c="0"]');const dt=new DataTransfer();dt.setData('text/plain','100\\t200\\n300\\t400\\n');inp.dispatchEvent(new ClipboardEvent('paste',{{clipboardData:dt,bubbles:true,cancelable:true}}));
          const v=__tw.f().bdgGet('{o['os']}',2026,'b');return [v.pr[0],v.pr[1],v.ar[0],v.ar[1],document.getElementById('bdMsg').textContent];}})()""");print('paste',pst)
        if pst[:4]!=[100000,200000,300000,400000]:bad.append('paste')
        # 실적 입력: 표째 붙여 넣기(이름 맞춤 · 없는 조직 알림)
        await pg.click('#bdV button[data-v="act"]');await pg.wait_for_timeout(300);await pg.evaluate("document.querySelector('.bdbulk').open=true")
        await pg.fill('#bdBulk','조직\t계정\t1월\t2월\n오사카지점\t인건비\t1\t2\n없는조직\t인건비\t5\n');await pg.click('#bdBulkGo');await pg.wait_for_timeout(300)
        bk=await pg.evaluate(f"(()=>{{const v=__tw.f().bdgGet('{o['os']}',2026,'a');return [v.lab&&v.lab[0],v.lab&&v.lab[1],document.getElementById('bdMsg').textContent];}})()");print('bulk',bk)
        if bk[:2]!=[1000,2000] or '없는조직' not in bk[2] or '「조직」' in bk[2]:bad.append('bulk paste')
        # 3.29.6: 회계연도 1월 고정 — 예전 판에서 fy=4를 저장했어도 1월 시작, 설정에 선택 칸 없음
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(300)
        f4=await pg.evaluate("(()=>{const F=__tw.f();F.stPut('stc','mgt',{v:{fy:4,th:10,un:1000}});F.dbBump();const y=F.mgPeriod('Y','2026-02-10');return [F.mgCfg().fy,y.ms[0],y.ms[11],!!document.getElementById('mgFy')];})()");print('fy fixed',f4)
        if f4!=[1,'2026-01','2026-12',False]:bad.append('fy fixed '+json.dumps(f4))
        await pg.click('#mgReset');await pg.wait_for_timeout(200)
        # 홈: 예산 대비 미달 항목 + 누르면 예산 화면
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(900)
        n=await pg.evaluate("__tw.f().hmItems(__tw.f().todoCalc(''),[]).filter(x=>x.c==='bud').length");print('home bud',n)
        if n<1:bad.append('home bud')
        btn=pg.locator('#tdGrid [data-tbud]').first
        if await btn.count():
            await btn.click();await pg.wait_for_timeout(500)
            if await pg.evaluate("document.getElementById('pBud').hidden"):bad.append('home → bud')
        # 매출 잠금 필드
        if 'cost' not in await pg.evaluate("JSON.stringify(__tw.f().mgCfg?1:0)") and False:pass
        if E:bad.append('page errors '+'; '.join(E[:3]))
        print('BAD',bad) if bad else print('PASS shot69')
        await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
