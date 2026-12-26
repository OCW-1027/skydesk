# 3.37.6: GPT 31차 S31-01 — 서로 다른 계정을 두 기기에서 수정한 뒤 순서대로 공유 폴더에 연결하면 _관리.json에 두 변경이 모두 들어가고, 새 기기 C도 둘 다 받음. 같은 내용이면 다시 쓰지 않음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
FAKE=open(os.path.join(HERE,'shot6.py'),encoding='utf-8').read().split('FAKE="""')[1].split('"""')[0]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
            if not c:bad.append(m)
        cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script(FAKE);await cx.add_init_script('window.__SD_NOLOGIN__=true');pg=await cx.new_page()
        pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://.*'),lambda r:r.abort())
        await pg.goto(URL);await pg.wait_for_function("typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000);await pg.wait_for_timeout(800)
        # 기기 A: 같은 계정 목록에서 운항 계정 부서를 「운항 A」로(시각 2000). 기기 B가 올린 파일: 영업 계정 부서 「영업 B」(시각 2000) — 계정 수 · 최대 시각이 같음
        await pg.evaluate("""(()=>{const base=()=>({MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'p0',u:1000,ed:1},U1:{id:'U1',lid:'SD0002',nm:'운항',dept:'',role:'E',stn:'',rev:0,pin:'p1',u:1000,ed:1},U2:{id:'U2',lid:'SD0003',nm:'영업',dept:'',role:'E',stn:'',rev:0,pin:'p2',u:1000,ed:1}});
          const A=base();A.U1.dept='운항 A';A.U1.u=2000;A.U1.pg=undefined;DB.adm={on:1,u:500,users:A};DB.ui.uid='MAKER';DB.ui.me='메이커';DB.ui.pin='p0';
          const B=base();B.U2.dept='영업 B';B.U2.u=2000;window.__files['_관리.json']={txt:JSON.stringify({type:'tw-hub-adm',ver:1,adm:{on:1,u:500,users:B}}),lm:Date.now()};
          window.__w=[];const o=window.__dir.getFileHandle;window.__dir.getFileHandle=async(n,x)=>{if(x&&x.create)window.__w.push(n);return o.call(window.__dir,n,x);};})()""")
        await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.wait_for_timeout(200);await pg.click('#hbPick');await pg.wait_for_timeout(2500);await pg.click('#tmClose')
        r=await pg.evaluate("""(()=>{const f=JSON.parse(window.__files['_관리.json'].txt).adm.users;return {local:[DB.adm.users.U1.dept,DB.adm.users.U2.dept],file:[f.U1.dept,f.U2.dept],w:window.__w.filter(n=>n==='_관리.json').length};})()""")
        chk(r['local']==['운항 A','영업 B'],'S31-01 기기 A 로컬: 두 변경 모두',r)
        chk(r['file']==['운항 A','영업 B'] and r['w']>=1,'S31-01 공유 파일(_관리.json)에 두 변경 모두 다시 씀',r)
        w0=r['w']
        await pg.evaluate("document.getElementById('hbNow')&&document.getElementById('hbNow').click()");await pg.wait_for_timeout(2500)
        w1=await pg.evaluate("window.__w.filter(n=>n==='_관리.json').length")
        chk(w1==w0,'S31-01 같은 내용이면 다시 쓰지 않음',[w0,w1])
        # 3.37.7 S32-01: 공유 파일을 쓰는 도중 같은 계정을 다시 저장
        await pg.evaluate("""(()=>{const o=window.__dir.getFileHandle;window.__dir.getFileHandle=async(n,x)=>{if(n==='_관리.json'&&x&&x.create&&window.__slow)await new Promise(r=>setTimeout(r,1500));return o.call(window.__dir,n,x);};
          DB.adm.users.U1.dept='운항 대기';DB.adm.users.U1.u=3000;window.__slow=1;document.getElementById('hbNow').click();
          setTimeout(()=>{DB.adm.users.U1.dept='운항 최종';DB.adm.users.U1.u=4000;},400);})()""")
        await pg.wait_for_timeout(3000)
        r=await pg.evaluate("(()=>({file:JSON.parse(window.__files['_관리.json'].txt).adm.users.U1.dept,local:DB.adm.users.U1.dept,w:window.__w.filter(n=>n==='_관리.json').length}))()")
        chk(r['local']=='운항 최종','S32-01 쓰는 도중 저장한 값은 기기에 남음',r)
        await pg.evaluate("window.__slow=0;document.getElementById('hbNow').click()");await pg.wait_for_timeout(2500)
        r2=await pg.evaluate("(()=>({file:JSON.parse(window.__files['_관리.json'].txt).adm.users.U1.dept,w:window.__w.filter(n=>n==='_관리.json').length}))()")
        chk(r2['file']=='운항 최종' and r2['w']>r['w'],'S32-01 다음 동기화에서 최신 값을 공유 파일에 씀',[r,r2])
        await pg.evaluate("document.getElementById('hbNow').click()");await pg.wait_for_timeout(2500)
        w3=await pg.evaluate("window.__w.filter(n=>n==='_관리.json').length")
        chk(w3==r2['w'],'S32-01 그 다음에는 같은 파일을 다시 쓰지 않음',[r2['w'],w3])
        # 새 기기 C: 공유 파일만 받음
        r=await pg.evaluate("""(()=>{const txt=window.__files['_관리.json'].txt;DB.adm={on:1,u:1,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'p0',u:1000,ed:1}}};__tw.f().mergeAdm(JSON.parse(txt).adm);return [DB.adm.users.U1&&DB.adm.users.U1.dept,DB.adm.users.U2&&DB.adm.users.U2.dept];})()""")
        chk(r==['운항 최종','영업 B'],'S31-01 · S32-01 새 기기 C가 두 계정의 최신 변경을 모두 받음',r)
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
