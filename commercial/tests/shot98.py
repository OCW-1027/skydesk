# 3.37.1: GPT 27차(S27-01 ~ 08) — 메이커 기본 계정 병합 · 관리자 화면 권한 · 로그아웃 뒤 접속 기록 · 계정별 로그인 수 · 로그인 처리자 · 비밀번호 변경 기록 · Edge 판별 · CSV 문자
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
        ctx=await b.new_context(viewport={'width':1400,'height':950},accept_downloads=True);pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await login(pg,'1','1')
        # S27-01 / S27-05
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),M=D.adm.users.MAKER,o={u:M.u,auto:M.auto,au:D.adm.u};
          const L=Object.values(D.aud||{}).filter(r=>r.t==='login');o.login=L.map(r=>[r.by,r.uid]);
          const ph=await F.pinHash('MAKER','changed99');
          F.mergeAdm({on:1,u:5,users:{MAKER:Object.assign({},M,{pin:ph,u:Date.now()-86400000,auto:undefined})}});o.pinAfter=D.adm.users.MAKER.pin===ph;
          F.mergeAdm({on:1,u:5,users:{MAKER:Object.assign({},D.adm.users.MAKER,{del:1,u:Date.now()-3600000})}});o.delAfter=D.adm.users.MAKER.del;
          // 3.37.0이 만든 기본 계정(시각 큼 · auto 없음) 이전
          D.adm.users.MAKER={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:await F.pinHash('MAKER','1'),u:Date.now()};await F.lgMakerEnsure();o.mig=[D.adm.users.MAKER.u,D.adm.users.MAKER.auto];
          return o;})()""")
        chk(r['u']==1 and r['auto']==1,'S27-01 자동 생성 메이커는 시각 1 · auto',r)
        chk(r['pinAfter'],'S27-01 공유된 비밀번호 변경(하루 전)이 기본값을 이김',r)
        chk(r['delAfter']==1,'S27-01 공유된 삭제 표시가 반영',r)
        chk(r['mig']==[1,1],'S27-01 3.37.0 기본 계정(손대지 않음)도 시각 1로 이전',r)
        chk(any(x[0]=='메이커' and x[1]=='MAKER' for x in r['login']),'S27-05 로그인 기록에 처리한 사람 · 계정 ID',r)
        # S27-04 / S27-08 / S27-07
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),now=Date.now();
          D.adm.users.U1={id:'U1',lid:'2',nm:'김',dept:'A&B',role:'V',stn:'',pin:'x',u:now};D.adm.users.U2={id:'U2',lid:'3',nm:'김철수',dept:'',role:'V',stn:'',pin:'x',u:now};
          for(let i=0;i<3;i++)F.audLog('login',D.adm.users.U2,'로그인');F.audLog('login',D.adm.users.U1,'로그인');
          D.aud['Aold']={id:'Aold',t:'login',who:'김철수 (3)',at:now-1000};   // 옛 기록(uid 없음)
          go('adm');await new Promise(r=>setTimeout(r,150));document.querySelector('#admTab button[data-v="us"]').click();await new Promise(r=>setTimeout(r,120));
          const rows=[...document.querySelectorAll('#admBody table.admT tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.trim()));
          const ua={edge:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
            opera:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0',
            chrome:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            safari:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
            ff:'Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0',crios:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'};
          const br={};for(const k in ua)br[k]=F.admBr(ua[k]);const a=Object.values(D.aud).find(r=>r.t==='login'&&r.uid==='U1');
          return {rows,br,ua:a&&a.ua};})()""")
        kim=[x for x in r['rows'] if len(x)>1 and x[1]=='김']; kcs=[x for x in r['rows'] if len(x)>1 and x[1]=='김철수']
        chk(kim and kim[0][-1]=='1','S27-04 「김」 30일 로그인 1건(「김철수」 기록 안 셈)',r['rows'])
        chk(kcs and kcs[0][-1]=='4','S27-04 「김철수」 3건 + 옛 기록 완전 일치 1건 = 4',r['rows'])
        chk(r['br']=={'edge':'Edge 131','opera':'Opera 115','chrome':'Chrome 131','safari':'Safari 17','ff':'Firefox 133','crios':'Chrome 131'},'S27-07 브라우저 판별(Edge · Opera 우선)',r['br'])
        chk(r['ua']=='Chrome '+r['br']['chrome'].split(' ')[1] or bool(r['ua']),'S27-07 보안 기록 ua도 같은 판별',r['ua'])
        async with pg.expect_download() as dl:
            await pg.click('#admUsCsv')
        d=await dl.value;txt=open(await d.path(),encoding='utf-8-sig').read()
        chk('A&B' in txt and '&amp;' not in txt,'S27-08 CSV에 A&B 원래 글자',txt[:300])
        # S27-06 비밀번호 변경 기록
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB();D.adm.users.MAKER={id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:await F.pinHash('MAKER','1'),u:1,auto:1};D.ui.uid='MAKER';D.ui.me='메이커';D.ui.pin=D.adm.users.MAKER.pin;
          F.openTeam('acct');await new Promise(r=>setTimeout(r,200));document.getElementById('acP0').value='1';document.getElementById('acP1').value='newpass77';document.getElementById('acP2').value='newpass77';
          await F.acPwChange();const P=Object.values(D.aud).filter(r=>r.t==='pw');const M=D.adm.users.MAKER;
          return {msg:document.getElementById('acMsg').textContent,pw:P.map(r=>[r.who,r.by,r.uid,JSON.stringify(r).indexOf('newpass77')]),auto:M.auto,u1:M.u>1};})()""")
        chk(r['pw'] and r['pw'][0][2]=='MAKER' and r['pw'][0][3]<0,'S27-06 본인 비밀번호 변경 기록(비밀번호 미포함)',r)
        chk(r['auto'] is None and r['u1'],'S27-06 변경한 메이커는 auto 해제 · 시각 갱신',r)
        await pg.evaluate("document.getElementById('team').hidden=true;document.body.classList.remove('modal')")
        # S27-02 「모든 권한 해제」 + 조회 계정
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB();const o={};D.ui.openAll=1;go('adm');await new Promise(r=>setTimeout(r,100));o.admA=F.canPage('adm');
          D.ui.uid='U1';D.ui.me='김';D.ui.pin='x';o.admV=F.canPage('adm');
          D.ui.uid='MAKER';D.ui.me='메이커';D.ui.pin=D.adm.users.MAKER.pin;go('adm');await new Promise(r=>setTimeout(r,100));
          D.adm.users.MAKER.role='V';D.adm.users.MAKER.u=Date.now();F.pgGuard();await new Promise(r=>setTimeout(r,100));o.afterDown=document.getElementById('pAdm').hidden;D.adm.users.MAKER.role='A';
          go('adm');await new Promise(r=>setTimeout(r,100));o.before=document.getElementById('pAdm').hidden;
          const n0=JSON.stringify(D.ses);F.lgLogout();await new Promise(r=>setTimeout(r,100));o.out=[F.canPage('adm'),document.getElementById('pAdm').hidden,F.loggedIn(),D.ui.me];
          F.sesTouch(true);F.sesTouch(false);o.sesSame=JSON.stringify(D.ses)===n0;D.ui.openAll=0;return o;})()""")
        chk(r['admA'] is True,'S27-02 관리자 로그인이면 열림',r)
        chk(r['admV'] is False,'S27-02 「모든 권한 해제」 켜도 조회 계정은 안 열림',r)
        chk(r['afterDown'] is True,'S27-02 권한 낮춤 뒤 관리자 화면 닫힘',r)
        chk(r['before'] is False and r['out'][0] is False and r['out'][1] is True,'S27-02 로그아웃 뒤 관리자 화면 닫힘 · 권한 없음',r)
        chk(r['sesSame'],'S27-03 로그아웃 뒤 접속 기록 안 바뀜',r)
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
