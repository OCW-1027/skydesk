# 3.37.0: 관리자 페이지(개요 · 사용자 · 접속 현황 · 보안 기록 · 공지 · 시스템 · CSV · 권한 · 휴대폰) + GPT 26차(S26-01 복귀 1:05 유지 · S26-02 안내 문구)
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
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if not c:bad.append(m)
        ctx=await b.new_context(viewport={'width':1400,'height':950},accept_downloads=True);pg=await ctx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.goto(URL,wait_until='domcontentloaded');await login(pg,'1','1')
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),o={};go('adm');await new Promise(r=>setTimeout(r,200));o.tab=!document.getElementById('tabAdm').hidden;
          o.cards=document.querySelectorAll('#admBody .admc').length;o.acc=(document.querySelector('#admBody .admc b')||{}).textContent;o.ip=/IP 주소는 서버가 없어 모으지 않습니다/.test(document.getElementById('admBody').innerText);
          const S=Object.values(__tw.DB().ses||{});o.ses=S.map(r=>[r.uid,r.os,r.br,r.bld,r.n]);
          const A=Object.values(__tw.DB().aud||{}).filter(r=>r.t==='login');o.aud=A.map(r=>[r.who,!!r.os,!!r.br]);
          const tabs={};for(const v of ['us','ss','au','nt','sy','ov']){document.querySelector('#admTab button[data-v="'+v+'"]').click();await new Promise(r=>setTimeout(r,80));tabs[v]=[document.querySelectorAll('#admBody table.admT tbody tr').length,document.querySelector('#admTab button[data-v="'+v+'"]').getAttribute('aria-pressed')];}
          o.tabs=tabs;return o;})()""")
        chk(r['tab'] and r['cards']==8 and r['acc']=='1개' and r['ip'],'관리자 탭 표시 · 개요 카드 8개 · 계정 1개 · IP 미수집 안내',r)
        chk(len(r['ses'])==1 and r['ses'][0][0]=='MAKER' and re.match(r'3\.\d+\.\d+',r['ses'][0][3] or '') and r['ses'][0][4]==1 and r['ses'][0][1] and r['ses'][0][2],'접속 현황: 메이커 · OS · 브라우저 · 빌드 · 로그인 1회',r['ses'])
        chk(len(r['aud'])>=1 and all(a[1] and a[2] for a in r['aud']),'보안 기록 로그인에 OS · 브라우저',r['aud'])
        chk(all(v[1]=='true' and v[0]>=1 for k,v in r['tabs'].items() if k in ('us','ss','au')) ,'사용자 · 접속 현황 · 보안 기록 탭에 행',r['tabs'])
        # CSV
        await pg.evaluate("document.querySelector('#admTab button[data-v=\"ss\"]').click()")
        async with pg.expect_download() as dl:await pg.click('#admSsCsv')
        d=await dl.value;pth=await d.path();txt=open(pth,encoding='utf-8-sig').read();chk(d.suggested_filename.startswith('SkyDesk_접속현황_') and '메이커' in txt and '마지막 접속' in txt,'접속 현황 CSV 다운로드',[d.suggested_filename,txt[:80]])
        # 공지
        r=await pg.evaluate("""(async()=>{const o={};document.querySelector('#admTab button[data-v="nt"]').click();await new Promise(r=>setTimeout(r,80));
          document.getElementById('admNtT').value='12/15 팀 공유 폴더 점검';document.getElementById('admNtL').value='w';document.getElementById('admNtGo').click();await new Promise(r=>setTimeout(r,120));
          const bar=document.getElementById('ntcBar');o.bar=!bar.hidden&&/팀 공유 폴더 점검/.test(bar.innerText)&&!!bar.querySelector('.ntc.w');o.act=__tw.f().ntcActive().length;
          bar.querySelector('[data-nx]').click();await new Promise(r=>setTimeout(r,60));o.closed=bar.hidden;
          const id=Object.keys(__tw.DB().ntc)[0];document.querySelector('[data-nt="'+id+'"][data-a="tg"]').click();await new Promise(r=>setTimeout(r,60));o.off=__tw.f().ntcActive().length;
          document.querySelector('[data-nt="'+id+'"][data-a="del"]').click();await new Promise(r=>setTimeout(r,60));o.del=!!__tw.DB().ntc[id].del;
          document.getElementById('admNtT').value='';document.getElementById('admNtGo').click();o.empty=document.getElementById('admNtM').textContent;return o;})()""")
        chk(r['bar'] and r['act']==1 and r['closed'] and r['off']==0 and r['del'] and '내용' in r['empty'],'공지: 등록 → 맨 위 띠(주의) · 닫기 · 끄기 · 삭제 · 빈 내용 거부',r)
        # 오류 기록
        await pg.evaluate("setTimeout(()=>{throw new Error('shot97 시험 오류')},0)");await pg.wait_for_timeout(300);E[:]=[e for e in E if 'shot97 시험 오류' not in e]
        r=await pg.evaluate("""(async()=>{document.querySelector('#admTab button[data-v="sy"]').click();await new Promise(r=>setTimeout(r,80));return {n:__tw.f().errList().length,txt:/shot97 시험 오류/.test(document.getElementById('admBody').innerText),cnt:document.querySelectorAll('#admBody .admc').length};})()""")
        chk(r['n']>=1 and r['txt'] and r['cnt']>=10,'시스템: 오류 기록(이 기기) · 자료 건수',r)
        # S26-01 · S26-02
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB();D.ui.start='2026-12-09';D.ui.days=3;go('chart');F.refresh();await new Promise(r=>setTimeout(r,300));const d0=Math.floor(Date.parse('2026-12-09T00:00:00Z')/60000),s=d0+300,e=d0+365;
          F.openAog({tid:'HL8500',s,e});await new Promise(r=>setTimeout(r,80));const A=F.AOGS(),o={hrs:document.getElementById('aogHrs').value,e0:A.e,c0:A.res.P[2].rows.length};
          document.getElementById('aogRun').click();await new Promise(r=>setTimeout(r,120));o.e1=F.AOGS().e;o.c1=F.AOGS().res.P[2].rows.length;o.hrs1=document.getElementById('aogHrs').value;
          const h=document.getElementById('aogHrs');h.value='1:65';h.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,80));o.badMin=h.classList.contains('bad');
          h.value='2';h.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,80));o.num=F.AOGS().e-F.AOGS().s;
          o.note=/원래 계획 시각과 미룬 시각이 모두 커퓨인 편은 결항으로 처리하지 않고/.test(document.querySelector('#aogBox .aognote').textContent);F.closeAog();return o;})()""")
        chk(r['hrs']=='1:05' and r['e1']==r['e0'] and r['c0']==0 and r['c1']==0 and r['hrs1']=='1:05','S26-01 복귀 1:05 → 다시 계산해도 06:05Z · 결항안 0편 유지',r)
        chk(r['badMin'] and r['num']==120,'S26-01 1:65 거부 · 숫자만 쓰면 시간(2 → 120분)',r)
        chk(r['note'],'S26-02 하단 안내가 「원래 계획도 커퓨」 구분과 일치',r)
        # 관리자 아닌 사용자
        r=await pg.evaluate("""(async()=>{const F=__tw.f(),D=__tw.DB(),id='Utest';D.adm.users[id]={id,lid:'SD0002',nm:'김입력',dept:'영업부',role:'E',stn:'',rev:0,pin:await F.pinHash(id,'abc123'),u:Date.now()};F.saveNow();return 1;})()""")
        await pg.evaluate("document.getElementById('meBtn').click();document.getElementById('meAcct').click()");await pg.wait_for_timeout(200);await pg.click('#acOut');await login(pg,'SD0002','abc123')
        r=await pg.evaluate("""(()=>{go('itg');const tab=!document.getElementById('tabAdm').hidden;go('adm');return {tab,can:!document.getElementById('pAdm').hidden};})()""")
        chk(not r['can'] and not r['tab'],'입력 권한 사용자는 관리자 탭이 없고 페이지를 열 수 없음',r)
        await ctx.close()
        # 휴대폰
        m=await b.new_context(viewport={'width':390,'height':860});mp=await m.new_page();mp.on('pageerror',lambda e:E.append(str(e)))
        await mp.goto(URL,wait_until='domcontentloaded');await login(mp,'1','1')
        r=await mp.evaluate("""(async()=>{go('adm');const o={};for(const v of ['ov','us','ss','au','nt','sy']){document.querySelector('#admTab button[data-v="'+v+'"]').click();await new Promise(r=>setTimeout(r,80));o[v]=[document.documentElement.scrollWidth,innerWidth];}return o;})()""")
        chk(all(v[0]<=v[1] for v in r.values()),'390px 관리자 6개 탭 가로 스크롤 없음',r)
        await mp.screenshot(path='/tmp/adm390.png');await m.close()
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot97' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
