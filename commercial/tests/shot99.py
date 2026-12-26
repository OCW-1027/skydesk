# 3.37.2: GPT 28차(S28-01 늦게 도착한 3.37.0 기본 메이커가 실제 변경 · 삭제를 덮지 않음, S28-02 이름 변경한 계정의 옛 로그인 기록을 로그인 ID로 셈)
# 실제 로그인(ID 1 · 비밀번호 1)으로 실행 — 시험 우회 없음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def login(pg,i,p):
    await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
    await pg.fill('#lgId',i);await pg.fill('#lgPw',p);await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=30000);await pg.wait_for_timeout(500)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
            if not c:bad.append(m)
        ctx=await b.new_context(viewport={'width':1400,'height':950});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await login(pg,'1','1')
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),now=Date.now(),def=await F.pinHash('MAKER','1'),chg=await F.pinHash('MAKER','changed99');
          const old=()=>({id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:now+60000});   // 3.37.0 형식(auto 없음 · 생성 시각이 더 늦음)
          const base={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1};const o={};
          // 1) 변경한 비밀번호 + 계정 설정 gp
          D.adm.users.MAKER=Object.assign({},base,{pin:chg,u:now-1000});D.adm.u=now-1000;D.adm.gp='chart,sched';
          F.mergeAdm({on:1,u:now+60000,users:{MAKER:old()}});o.pw=[D.adm.users.MAKER.pin===chg,D.adm.gp];
          // 2) 삭제 표시
          D.adm.users.MAKER=Object.assign({},base,{pin:chg,del:1,u:now-1000});F.mergeAdm({on:1,u:now+60000,users:{MAKER:old()}});o.del=D.adm.users.MAKER.del;
          // 3) 실제 변경은 여전히 이김
          D.adm.users.MAKER=Object.assign({},base,{pin:def,u:1,auto:1});F.mergeAdm({on:1,u:now,users:{MAKER:Object.assign({},base,{pin:chg,u:now})}});o.real=D.adm.users.MAKER.pin===chg;
          // 4) 로컬에 없으면 받아 두되 시각 1
          delete D.adm.users.MAKER;F.mergeAdm({on:1,u:now,users:{MAKER:old()}});o.add=[D.adm.users.MAKER.u,D.adm.users.MAKER.auto];
          // 5) 관리자가 기본값으로 초기화(tmp)한 계정은 일반 비교
          D.adm.users.MAKER=Object.assign({},base,{pin:chg,u:now-1000});F.mergeAdm({on:1,u:now,users:{MAKER:Object.assign(old(),{tmp:1,u:now})}});o.tmp=D.adm.users.MAKER.pin===def;
          D.adm.users.MAKER=Object.assign({},base,{pin:def,u:1,auto:1});D.ui.uid='MAKER';D.ui.me='메이커';D.ui.pin=def;
          // S28-02
          D.adm.users.S1={id:'S1',lid:'SD9032',nm:'운항 현재',dept:'',role:'V',stn:'',pin:'x',u:now};D.adm.users.S2={id:'S2',lid:'SD9033',nm:'운항',dept:'',role:'V',stn:'',pin:'x',u:now};
          D.aud.Ao1={id:'Ao1',t:'login',who:'운항 이전 (SD9032)',at:now-5000};F.audLog('login',D.adm.users.S1,'로그인');
          D.aud.Ao2={id:'Ao2',t:'login',who:'운항 (SD9033)',at:now-4000};D.aud.Ao3={id:'Ao3',t:'login',who:'운항',at:now-3000};D.aud.Ao4={id:'Ao4',t:'login',who:'운항 현재 (SD9099)',at:now-2000};
          go('adm');await new Promise(r=>setTimeout(r,150));document.querySelector('#admTab button[data-v="us"]').click();await new Promise(r=>setTimeout(r,120));
          o.rows=[...document.querySelectorAll('#admBody table.admT tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.trim())).filter(x=>x[0]==='SD9032'||x[0]==='SD9033').map(x=>[x[0],x[1],x[x.length-1]]);
          return o;})()""")
        chk(r['pw']==[True,'chart,sched'],'S28-01 늦게 온 3.37.0 기본 메이커가 변경한 비밀번호 · 계정 설정을 덮지 않음',r)
        chk(r['del']==1,'S28-01 늦게 온 3.37.0 기본 메이커가 삭제 표시를 덮지 않음',r)
        chk(r['real'],'S28-01 실제 비밀번호 변경은 여전히 반영',r)
        chk(r['add']==[1,1],'S28-01 로컬에 없으면 시각 1 · auto로 받음',r)
        chk(r['tmp'],'S28-01 관리자 초기화(임시) 기록은 일반 비교',r)
        rows={x[0]:x[2] for x in r['rows']}
        chk(rows.get('SD9032')=='2','S28-02 이름 변경한 SD9032 = 옛 기록 1 + 새 기록 1 = 2(다른 ID · 같은 이름 다른 ID 제외)',r['rows'])
        chk(rows.get('SD9033')=='2','S28-02 SD9033 「운항」 = ID 기록 1 + 이름만 기록 1 = 2',r['rows'])
        chk(not E,'페이지 오류 없음',E[:3])
        await b.close()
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
