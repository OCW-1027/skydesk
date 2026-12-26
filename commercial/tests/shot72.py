# 3.29.6 사업계획 대비 실적: 용어 분리 · 월 마감 · 예산 없는 집행 · 조직 개편(통합 · 분할 · 폐지) · 현재/당시 조직 기준 · 삭제 막기
import asyncio,json
from playwright.async_api import async_playwright
import os
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))   # 시험 파일 위치 기준(어디에 풀어도 실행)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        pg=await b.new_page(viewport={'width':1500,'height':950});pg.on('pageerror',lambda e:E.append(str(e)))
        async def ok():
            await pg.wait_for_timeout(150)
            if await pg.is_visible('#cfmOk'):await pg.click('#cfmOk');await pg.wait_for_timeout(200)
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function('window.__tw&&document.body',timeout=60000);await pg.wait_for_timeout(1500)
        # 예시 조직: 지난달까지 마감으로 봄, 홈 알림 라벨
        r=await pg.evaluate("(()=>{const F=__tw.f(),c=__tw.day(0).slice(0,7);return [F.orgSmp(),F.mcl('2026-11'),F.mcl(c),F.mclLast()];})()");print('smp close',r)
        if r[:3]!=[True,True,False] or r[3]!='2026-11':bad.append('sample close '+json.dumps(r))
        # 조직 5개 만들기: A(본부) 밑 X · Y · Z, B
        o=await pg.evaluate("""(()=>{const F=__tw.f();const mk=(id,nm,par)=>F.stPut('org',id,{nm,kd:'',par,ord:0});mk('OA','본부A','');mk('OX','지점X','OA');mk('OY','지점Y','OA');mk('OZ','지점Z','OA');mk('OB','본부B','');F.dbBump();
          // X: 2026 1~6월 목표 · 실적, Y: 1~6월 비용 예산 0 · 집행 있음(예산 없는 집행)
          for(let i=0;i<6;i++){F.bdgPut('OX',2026,'b','pr',i,100);F.bdgPut('OX',2026,'a','pr',i,80);F.bdgPut('OY',2026,'a','lab',i,50);F.bdgPut('OX',2026,'b','lab',i+6,10);}
          // 목표 0인 매출 실적(Z)
          F.bdgPut('OZ',2026,'a','ar',0,30);
          const s0=F.bdgSum('OA',['2026-01'],null,'now');
          F.mclSet('2026-01',1);F.mclSet('2026-02',1);
          const s1=F.bdgSum('OA',['2026-01','2026-02','2026-03'],null,'now'),z=F.bdgSum('OZ',['2026-01']);
          return {s0:[s0.nc,s0.tot.r.bc,s0.tot.r.a,s0.tot.r.ap],s1:[s1.nc,s1.tot.r.bc,s1.tot.r.a,s1.tot.r.ap,s1.nb,s1.tot.c.bc],z:[z.tot.r.bc,z.tot.r.a],last:F.mclLast()};})()""");print('close',o)
        if o['s0']!=[0,0,0,110] or o['s1']!=[2,200,190,80,100,0] or o['z']!=[0,30]:bad.append('close sums '+json.dumps(o))
        al=await pg.evaluate("__tw.f().mgBudAlerts().map(x=>x.u.id+':'+x.k)");print('alerts',al)
        # 마지막 마감 달 = 2026-12? 아니면 최근 마감 2026-02 → X r 미달(-20%), Y 예산 없는 집행, Z 목표 없음 → 알림 없음
        if sorted(al)!=['OX:r','OY:nb']:bad.append('alerts '+json.dumps(al))
        # 화면: 용어 · 잠정 · 예산 없는 집행
        await pg.evaluate("go('bud')");await pg.wait_for_timeout(300);await pg.click('#bdV button[data-v="var"]')
        await pg.evaluate("(()=>{const d=document.getElementById('bdD');d.value='2026-03';d.dispatchEvent(new Event('change'));})()");await pg.click('#bdK button[data-v="Q"]');await pg.wait_for_timeout(300)
        t=await pg.inner_text('#bdDoc')
        for w in ['매출 달성률','비용 집행률','예산 없는 집행','마감 전(잠정)','매출 — 목표 · 실적 · 달성률','비용 — 예산 · 집행 · 집행률','80.0']:
            if w not in t:bad.append('screen word '+w)
        if '실적 대비' in await pg.inner_text('#bdV'):bad.append('old tab label')
        # 실적 입력: 마감 달 잠김, 마감 단추, 표로 붙여 넣기 건너뜀
        await pg.click('#bdV button[data-v="act"]');await pg.wait_for_timeout(300);await pg.select_option('#bdOrg','OX');await pg.wait_for_timeout(300)
        lk=await pg.evaluate("[...document.querySelectorAll('#bdTbl input[data-r=\"0\"]')].map(x=>x.disabled).slice(0,4)");print('locked',lk)
        if lk!=[True,True,False,False]:bad.append('lock closed '+json.dumps(lk))
        if not await pg.is_visible('#bdCl') or '1월 마감됨' not in await pg.inner_text('#bdCl'):bad.append('close row')
        await pg.evaluate("document.querySelector('.bdbulk').open=true")
        await pg.fill('#bdBulk','지점X\t여객매출\t1\t2\t3\n');await pg.click('#bdBulkGo');await pg.wait_for_timeout(300)
        m=await pg.inner_text('#bdMsg');v=await pg.evaluate("__tw.f().bdgGet('OX',2026,'a').pr.slice(0,3)");print('bulk',m,v)
        if '마감한 달 2칸' not in m or v!=[80,80,3000]:bad.append('bulk skip closed')
        # 마감 해제 단추(관리자)
        await pg.click('#bdCl [data-mcl="2026-02"]');await ok();await pg.wait_for_timeout(500)
        if await pg.evaluate("__tw.f().mcl('2026-02')"):bad.append('unclose')
        await pg.evaluate("__tw.f().mclSet('2026-02',1)")
        # 개편: X를 2026-07부터 B로 통합(하위 옮김 · 이후 목표 · 예산 옮김)
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(300)
        await pg.select_option('#orgReU','OX');await pg.select_option('#orgReK','m');await pg.fill('#orgReM','2026-07');await pg.dispatch_event('#orgReM','change');await pg.wait_for_timeout(200)
        await pg.select_option('.orgReS[data-i="0"]','OB');await pg.click('#orgReGo');await ok();await pg.wait_for_timeout(600)
        g=await pg.evaluate("""(()=>{const F=__tw.f(),T=F.orgTree(),x=T.by.OX;return {to:x.to,nx:x.nx,res:F.orgRes('OX',T),bx:(F.bdgGet('OX',2026,'b').lab||[]).slice(6,8),bb:(F.bdgGet('OB',2026,'b').lab||[]).slice(6,8),
          now:F.bdgSum('OB',['2026-01','2026-02'],T,'now').tot.r.a,then:F.bdgSum('OB',['2026-01','2026-02'],T,'then').tot.r.a,oaNow:F.bdgSum('OA',['2026-01','2026-02'],T,'now').tot.r.a,oaThen:F.bdgSum('OA',['2026-01','2026-02'],T,'then').tot.r.a,
          on:[F.orgOn(x,'2026-06'),F.orgOn(x,'2026-07')]};})()""");print('merge',g)
        if g['to']!='2026-06' or g['res']!=[['OB',1]] or g['bx'] not in ([],[None,None]) or g['bb']!=[10,10] or g['now']!=160 or g['then']!=0 or g['oaNow']!=30 or g['oaThen']!=190 or g['on']!=[True,False]:bad.append('merge '+json.dumps(g))
        # 입력 잠김: X 7월 이후 · 삭제 막기
        await pg.evaluate("go('bud')");await pg.wait_for_timeout(200);await pg.click('#bdV button[data-v="in"]');await pg.wait_for_timeout(200);await pg.select_option('#bdOrg','OX');await pg.wait_for_timeout(300)
        lk2=await pg.evaluate("[...document.querySelectorAll('#bdTbl input[data-r=\"0\"]')].map(x=>x.disabled)");print('lock end',lk2[5:8])
        if lk2[5:8]!=[False,True,True]:bad.append('lock ended org')
        await pg.evaluate("go('cfg')");await pg.wait_for_timeout(300);await pg.click('#cfgDept button[data-v="mgt"]');await pg.wait_for_timeout(300)
        await pg.click('#cfgOrg [data-odel="OX"]');await pg.wait_for_timeout(300)
        if '삭제할 수 없습니다' not in await pg.inner_text('#orgMsg') or not await pg.evaluate("!!__tw.DB().org.OX&&!__tw.DB().org.OX.del"):bad.append('delete block')
        await pg.click('#cfgOrg [data-odel="OB"]');await pg.wait_for_timeout(300)
        if '삭제할 수 없습니다' not in await pg.inner_text('#orgMsg'):bad.append('delete block successor')
        # 분할: Y를 2026-04부터 Z 60% · B 40%, 이후 실적 있으면 거부 먼저 확인
        await pg.evaluate("__tw.f().bdgPut('OY',2026,'a','lab',4,7)")
        await pg.select_option('#orgReU','OY');await pg.select_option('#orgReK','s');await pg.fill('#orgReM','2026-04');await pg.dispatch_event('#orgReM','change');await pg.wait_for_timeout(200)
        await pg.select_option('.orgReS[data-i="0"]','OZ');await pg.select_option('.orgReS[data-i="1"]','OB');await pg.fill('.orgReR[data-i="0"]','60');await pg.fill('.orgReR[data-i="1"]','40')
        await pg.click('#orgReGo');await pg.wait_for_timeout(400)
        if '실적' not in await pg.inner_text('#orgReMsg') or await pg.evaluate("!!__tw.f().orgTree().by.OY.to"):bad.append('split refuse actual')
        await pg.evaluate("(()=>{const F=__tw.f();for(let i=3;i<6;i++)F.bdgPut('OY',2026,'a','lab',i,null);})()")
        await pg.fill('.orgReR[data-i="0"]','60');await pg.fill('.orgReR[data-i="1"]','30');await pg.click('#orgReGo');await pg.wait_for_timeout(300)
        if '100%' not in await pg.inner_text('#orgReMsg'):bad.append('split ratio check')
        await pg.fill('.orgReR[data-i="1"]','40');await pg.click('#orgReGo');await ok();await pg.wait_for_timeout(600)
        sp=await pg.evaluate("""(()=>{const F=__tw.f(),T=F.orgTree();return {res:F.orgRes('OY',T).map(x=>[x[0],Math.round(x[1]*100)]),z:Math.round(F.bdgSum('OZ',['2026-01'],T,'now').tot.c.a),b:Math.round(F.bdgSum('OB',['2026-01'],T,'now').tot.c.a),all:Math.round(F.bdgSum('',['2026-01'],T,'now').tot.c.a),allT:F.bdgSum('',['2026-01'],T,'then').tot.c.a};})()""");print('split',sp)
        if sp['res']!=[['OZ',60],['OB',40]] or sp['z']!=30 or sp['b']!=20 or sp['all']!=50 or sp['allT']!=50:bad.append('split '+json.dumps(sp))
        # 개편 취소
        await pg.click('#cfgOrg [data-oundo="OY"]');await ok();await pg.wait_for_timeout(500)
        if await pg.evaluate("!!__tw.f().orgTree().by.OY.to"):bad.append('undo')
        # 이전 버전에서 삭제한 조직(금액 있음) → 복원 목록
        await pg.evaluate("(()=>{const D=__tw.DB(),F=__tw.f();F.stPut('org','OQ',{nm:'옛조직',kd:'',par:'',ord:0});F.bdgPut('OQ',2026,'b','pr',0,5);D.org.OQ={del:1,u:Date.now()};F.dbBump();F.cfgOrgRender();})()");await pg.wait_for_timeout(200)
        if not await pg.locator('#cfgOrg [data-orest="OQ"]').count():bad.append('deleted list')
        else:
            await pg.click('#cfgOrg [data-orest="OQ"]');await pg.wait_for_timeout(300)
            if await pg.evaluate("!__tw.f().orgTree().by.OQ"):bad.append('restore')
        # 홈 라벨
        await pg.evaluate("go('todo')");await pg.wait_for_timeout(900)
        h=await pg.evaluate("__tw.f().hmItems(__tw.f().todoCalc(''),[]).filter(x=>x.c==='bud').map(x=>x.t||x.h||'').join(' ')")
        print('home',h[:200])
        if E:bad.append('page errors '+'; '.join(E[:3]))
        print('BAD',bad) if bad else print('PASS shot72')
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
