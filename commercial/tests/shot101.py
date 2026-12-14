# 3.37.4: GPT 29차(S29-01 관리자 초기화한 메이커 임시 비밀번호 전파, S29-02 옛 기록 끝의 로그인 ID 우선, S29-03 3.37.0 자동 계정 사용 시각이 팀 gp를 가리지 않음)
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
        # S29-01: 실제 사용자 관리 화면에서 메이커 비밀번호 초기화
        await pg.evaluate("__tw.f().openTeam('users')");await pg.wait_for_timeout(300)
        await pg.click('[data-up="MAKER"]');await pg.wait_for_selector('#cfm:not([hidden])');await pg.click('#cfmOk');await pg.wait_for_timeout(600)
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),M=D.adm.users.MAKER,o={after:{auto:M.auto,tmp:M.tmp,u1:M.u>1}};const sent=JSON.parse(JSON.stringify(M)),def=await F.pinHash('MAKER','1');
          D.adm.users.MAKER={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:1,auto:1};   // 다른 기기(자동 계정만)
          o.n=F.mergeAdm({on:1,u:5,users:{MAKER:sent}});o.recv={tmp:D.adm.users.MAKER.tmp,pin:D.adm.users.MAKER.pin===sent.pin};
          // 이미 저장된 auto + tmp(3.37.3에서 초기화한 기록)
          D.adm.users.MAKER={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:1,auto:1};
          F.mergeAdm({on:1,u:5,users:{MAKER:Object.assign({},sent,{auto:1})}});o.old=D.adm.users.MAKER.tmp;
          // 관리자가 「화면에서 로그인 기록 보기」를 끈 것(rev 0)도 실제 변경
          D.adm.users.MAKER={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:1,auto:1};
          F.mergeAdm({on:1,u:5,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:0,pin:def,u:Date.now()}}});o.rev=D.adm.users.MAKER.rev;
          return o;})()""")
        chk(r['after']['auto'] is None and r['after']['tmp']==1 and r['after']['u1'],'S29-01 관리자 초기화 → auto 해제 · 임시 · 시각 갱신',r)
        chk(r['n']>0 and r['recv']=={'tmp':1,'pin':True},'S29-01 자동 계정만 있는 기기에 임시 비밀번호 반영',r)
        chk(r['old']==1,'S29-01 이미 저장된 auto + 임시 기록도 반영',r)
        chk(r['rev']==0,'S29-01 기본 계정과 rev만 다른 실제 수정도 반영',r)
        await pg.evaluate("document.getElementById('team').hidden=true;document.body.classList.remove('modal')")
        # S29-03
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),def=await F.pinHash('MAKER','1'),chg=await F.pinHash('MAKER','changed99'),o={};
          const base=()=>({id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:200});
          D.adm={on:1,u:201,users:{MAKER:base()}};await F.lgMakerEnsure();o.mig=[D.adm.users.MAKER.u,D.adm.u];
          F.mergeAdm({on:1,u:100,gp:'chart,sched',users:{MAKER:Object.assign(base(),{pin:chg,u:100})}});o.recv=[D.adm.gp,D.adm.users.MAKER.pin===chg];
          // 직접 저장한 로컬 gp는 유지
          D.adm={on:1,u:201,gp:'ops',users:{MAKER:base()}};await F.lgMakerEnsure();o.keepU=D.adm.u;F.mergeAdm({on:1,u:100,gp:'chart,sched',users:{MAKER:Object.assign(base(),{pin:chg,u:100})}});o.keep=D.adm.gp;
          // 3.37.3 이후 기기(로컬 auto · 계정 사용 시각 큼 · gp 없음)도 받는 쪽에서 팀 gp 반영
          D.adm={on:1,u:300,users:{MAKER:Object.assign(base(),{u:1,auto:1})}};F.mergeAdm({on:1,u:100,gp:'chart',users:{}});o.recv2=D.adm.gp;
          D.adm={on:1,u:1,users:{MAKER:Object.assign(base(),{u:1,auto:1})}};D.ui.uid='MAKER';D.ui.me='메이커';D.ui.pin=def;return o;})()""")
        chk(r['mig']==[1,1],'S29-03 3.37.0 자동 계정 · 계정 사용 시각 모두 1로 이전',r)
        chk(r['recv']==['chart,sched',True],'S29-03 팀의 gp · 비밀번호 변경 함께 반영',r)
        chk(r['keepU']==201 and r['keep']=='ops','S29-03 직접 저장한 로컬 gp는 유지',r)
        chk(r['recv2']=='chart','S29-03 로컬이 기본 계정뿐 · gp 없음이면 받는 쪽에서도 팀 gp 반영',r)
        # S29-02
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),now=Date.now();
          D.adm.users.S1={id:'S1',lid:'SD9032',nm:'운항 현재',dept:'',role:'V',stn:'',pin:'x',u:now};D.adm.users.S2={id:'S2',lid:'SD9033',nm:'운항 이전 (SD9032)',dept:'',role:'V',stn:'',pin:'x',u:now};
          D.adm.users.S3={id:'S3',lid:'SD9034',nm:'김(영업)',dept:'',role:'V',stn:'',pin:'x',u:now};
          D.aud={};D.aud.Ao1={id:'Ao1',t:'login',who:'운항 이전 (SD9032)',at:now-5000};F.audLog('login',D.adm.users.S1,'로그인');D.aud.Ao5={id:'Ao5',t:'login',who:'김(영업)',at:now-1000};
          go('adm');await new Promise(r=>setTimeout(r,150));document.querySelector('#admTab button[data-v="us"]').click();await new Promise(r=>setTimeout(r,120));
          return [...document.querySelectorAll('#admBody table.admT tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.trim())).filter(x=>/^SD903[234]$/.test(x[0])).map(x=>[x[0],x[x.length-1]]);})()""")
        rows=dict(r)
        chk(rows.get('SD9032')=='2' and rows.get('SD9033')=='0','S29-02 옛 기록 끝의 로그인 ID 우선(SD9032 = 2, 이름이 그 표시와 같은 SD9033 = 0)',r)
        chk(rows.get('SD9034')=='1','S29-02 이름에 괄호가 있어도 ID가 아니면 이름 완전 일치로 셈',r)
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
