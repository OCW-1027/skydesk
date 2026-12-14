# 3.37.5: GPT 30차(S30-01 사람이 저장한 메이커 기록은 기본값과 같아도 실제 변경 — 부서 입력 → 삭제 왕복, S30-02 기본 메이커만 든 파일의 명시적 gp 반영)
# 실제 로그인(ID 1 · 비밀번호 1)으로 실행 — 시험 우회 없음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
async def login(pg,i,p):
    await pg.wait_for_function("document.getElementById('login')&&!document.getElementById('lg_login').hidden",timeout=180000)
    await pg.fill('#lgId',i);await pg.fill('#lgPw',p);await pg.click('#lgGo');await pg.wait_for_function("document.getElementById('login').hidden",timeout=30000);await pg.wait_for_timeout(500)
async def save_dept(pg,v):
    await pg.click('[data-ue="MAKER"]');await pg.wait_for_timeout(150);await pg.fill('#usDept',v);await pg.click('#usSave');await pg.wait_for_timeout(400)
    return await pg.evaluate("JSON.parse(JSON.stringify(__tw.DB().adm.users.MAKER))")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
            if not c:bad.append(m)
        ctx=await b.new_context(viewport={'width':1400,'height':950});pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await login(pg,'1','1')
        await pg.evaluate("__tw.f().openTeam('users')");await pg.wait_for_timeout(300)
        a=await save_dept(pg,'검수부');await pg.wait_for_timeout(20);bb=await save_dept(pg,'')
        chk(a.get('dept')=='검수부' and a.get('ed')==1 and a.get('auto') is None,'S30-01 사용자 관리 저장 → 변경 표식(ed) · auto 없음',a)
        chk(bb.get('dept')=='' and bb.get('ed')==1 and bb['u']>=a['u'],'S30-01 부서를 지운 두 번째 저장도 ed · 더 늦은 시각',bb)
        r=await pg.evaluate("""(async(A,B)=>{const F=__tw.f(),D=__tw.DB(),def=await F.pinHash('MAKER','1'),o={};
          const auto=()=>({id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:1,auto:1});
          D.adm={on:1,u:1,users:{MAKER:auto()}};F.mergeAdm({on:1,u:5,users:{MAKER:A}});o.a=D.adm.users.MAKER.dept;F.mergeAdm({on:1,u:5,users:{MAKER:B}});o.b=[D.adm.users.MAKER.dept,D.adm.users.MAKER.u===B.u];
          await F.lgMakerEnsure();o.keep=D.adm.users.MAKER.u===B.u;   // 시작 이관이 ed 기록을 낮추지 않음
          // 옛 3.37.0 기본 계정은 여전히 실제 변경 · 삭제를 덮지 않음
          const chg=await F.pinHash('MAKER','changed99');D.adm.users.MAKER=Object.assign(auto(),{pin:chg,u:Date.now()-1000,ed:1});delete D.adm.users.MAKER.auto;
          F.mergeAdm({on:1,u:Date.now()+60000,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:Date.now()+60000}}});o.old=D.adm.users.MAKER.pin===chg;
          D.adm.users.MAKER=Object.assign(auto(),{del:1,u:Date.now()-1000});delete D.adm.users.MAKER.auto;
          F.mergeAdm({on:1,u:Date.now()+60000,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:def,u:Date.now()+60000}}});o.del=D.adm.users.MAKER.del;
          // 3.37.3 형식 auto + tmp 호환
          D.adm.users.MAKER=auto();F.mergeAdm({on:1,u:5,users:{MAKER:Object.assign(auto(),{pin:chg,tmp:1,u:Date.now()})}});o.tmp=D.adm.users.MAKER.tmp;
          // S30-02
          D.adm={on:1,u:1,users:{MAKER:auto()}};F.mergeAdm({on:1,u:200,gp:'chart,sched',users:{MAKER:auto()}});o.gp=[D.adm.gp,D.adm.u,D.adm.users.MAKER.auto];
          D.adm={on:1,u:300,gp:'cfg',users:{MAKER:auto()}};F.mergeAdm({on:1,u:200,gp:'chart,sched',users:{MAKER:auto()}});o.newer=D.adm.gp;   // 더 오래된 명시 설정은 최신 로컬을 안 덮음
          D.adm={on:1,u:300,gp:'cfg',users:{MAKER:auto()}};F.mergeAdm({on:1,u:900,users:{MAKER:auto()}});o.nogp=D.adm.gp;   // gp 없는 자동 자료는 직접 저장한 로컬 gp를 안 덮음
          D.adm={on:1,u:1,users:{MAKER:auto()}};D.ui.uid='MAKER';D.ui.me='메이커';D.ui.pin=def;return o;})""" + "(" + json.dumps(a,ensure_ascii=False) + "," + json.dumps(bb,ensure_ascii=False) + ")")
        chk(r['a']=='검수부' and r['b']==['',True],'S30-01 받는 기기: 부서 입력 → 삭제 순서대로 받으면 빈칸',r)
        chk(r['keep'],'S30-01 시작 이관이 사람이 저장한 기록 시각을 낮추지 않음',r)
        chk(r['old'] and r['del']==1,'S30-01 옛 3.37.0 기본 계정은 여전히 비밀번호 변경 · 삭제를 덮지 않음',r)
        chk(r['tmp']==1,'S30-01 3.37.3 형식 auto + 임시 호환',r)
        chk(r['gp']==['chart,sched',200,1],'S30-02 기본 메이커만 든 파일의 명시적 gp · 설정 시각 반영(계정은 자동 유지)',r)
        chk(r['newer']=='cfg','S30-02 더 오래된 명시 gp는 최신 로컬 gp를 안 덮음',r)
        chk(r['nogp']=='cfg','S30-02 gp 없는 자동 자료는 직접 저장한 로컬 gp를 안 덮음',r)
        r=await pg.evaluate("(async()=>{go('itg');await new Promise(r=>setTimeout(r,300));return document.getElementById('pItg').innerText})()")
        chk('1970' not in r,'3.37.6 연계 현황: 자동 계정 시각(1)을 1970년 수신으로 표시하지 않음',r[-400:])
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
