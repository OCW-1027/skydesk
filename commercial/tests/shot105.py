# 3.37.8: GPT 33차 S33-01 — 폴더 A의 _관리.json 쓰기가 끝나기 전에 연결을 끊고 빈 폴더 B를 연결해도
# B에 최신 계정 파일이 한 번 생기고, 같은 내용이면 다시 쓰지 않으며, 새 기기가 B에서 계정을 받음
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
FAKE=r"""
window.__fs={A:{},B:{}};window.__w105={A:[],B:[]};window.__hold=null;
const mkFile=(k,name)=>({kind:'file',name,async getFile(){const f=window.__fs[k][name];return {lastModified:f.lm,size:f.txt.length,async text(){return f.txt}}},
  async createWritable(){let buf='';return {async write(t){buf+=t},async close(){if(k==='A'&&name==='_관리.json'&&window.__holdA)await window.__holdA;window.__fs[k][name]={txt:buf,lm:Date.now()}}}}});
const mkDir=k=>({name:'팀공유_'+k,kind:'directory',async *values(){for(const n of Object.keys(window.__fs[k]))yield mkFile(k,n)},
  async getFileHandle(n,o){if(o&&o.create)window.__w105[k].push(n);if(!window.__fs[k][n]){if(!(o&&o.create))throw new Error('nf');window.__fs[k][n]={txt:'',lm:Date.now()}}return mkFile(k,n)},
  async removeEntry(n){delete window.__fs[k][n]},async queryPermission(){return 'granted'},async requestPermission(){return 'granted'}});
window.__dirA=mkDir('A');window.__dirB=mkDir('B');window.__pick='A';
window.showDirectoryPicker=async()=>window.__pick==='A'?window.__dirA:window.__dirB;
"""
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
        await pg.evaluate("""(()=>{DB.adm={on:1,u:500,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'p0',u:1000,ed:1},U1:{id:'U1',lid:'SD0002',nm:'운항',dept:'운항',role:'E',stn:'',rev:0,pin:'p1',u:1000,ed:1}}};DB.ui.uid='MAKER';DB.ui.me='메이커';DB.ui.pin='p0';})()""")
        # 1) 폴더 A 연결
        await pg.evaluate("go('chart')");await pg.click('#teamBtn');await pg.wait_for_timeout(200);await pg.click('#hbPick');await pg.wait_for_timeout(2500)
        r=await pg.evaluate("(()=>({a:!!window.__fs.A['_관리.json'],wa:window.__w105.A.filter(n=>n==='_관리.json').length}))()")
        chk(r['a'] and r['wa']==1,'폴더 A에 계정 파일 생성',r)
        # 2) 계정 저장 → A 쓰기를 붙잡아 둠
        await pg.evaluate("""(()=>{let rel;window.__holdA=new Promise(r=>rel=r);window.__relA=()=>{window.__holdA=null;rel();};
          DB.adm.users.U1.dept='운항 폴더 전환';DB.adm.users.U1.u=3000;document.getElementById('hbNow').click();})()""")
        await pg.wait_for_timeout(800)
        busy=await pg.evaluate("window.__w105.A.filter(n=>n==='_관리.json').length")
        chk(busy==2,'A의 _관리.json 쓰기가 진행 중',busy)
        # 3) 실제 화면으로 연결 끊기 → 빈 폴더 B 선택
        await pg.click('#hbOff');await pg.wait_for_timeout(400)
        await pg.evaluate("window.__pick='B'");await pg.click('#hbPick');await pg.wait_for_timeout(1200)
        r=await pg.evaluate("(()=>({b:!!window.__fs.B['_관리.json']}))()")
        chk(not r['b'],'A 쓰기 진행 중에는 B에 아직 계정 파일 없음(첫 동기화 대기)',r)
        # 4) A 쓰기 완료 → B에서 자동으로 다시 동기화
        await pg.evaluate("window.__relA()");await pg.wait_for_timeout(2000)
        r=await pg.evaluate("""(()=>{const f=window.__fs.B['_관리.json'];return {b:f?JSON.parse(f.txt).adm.users.U1.dept:null,a:JSON.parse(window.__fs.A['_관리.json'].txt).adm.users.U1.dept,wb:window.__w105.B.filter(n=>n==='_관리.json').length,beat:Object.keys(window.__fs.B).filter(n=>n.indexOf('접속_')===0).length};})()""")
        chk(r['b']=='운항 폴더 전환' and r['wb']==1,'S33-01 A 쓰기 종료 후 B에 최신 계정 파일이 한 번 생성',r)
        chk(r['beat']==1,'B에 접속 기록 파일',r)
        # 5) B에서 「지금 동기화」 두 번 → 같은 내용이면 다시 쓰지 않음
        for i in range(2):
            await pg.evaluate("document.getElementById('hbNow').click()");await pg.wait_for_timeout(1800)
        wb=await pg.evaluate("window.__w105.B.filter(n=>n==='_관리.json').length")
        chk(wb==1,'S33-01 B 동기화 두 번 — 같은 내용은 다시 쓰지 않음',wb)
        st=await pg.evaluate("document.getElementById('hbSt')?document.getElementById('hbSt').textContent:(document.getElementById('team')||document.body).innerText.slice(0,300)")
        chk('실패' not in st,'연결 상태 문구에 오류 없음',st)
        # 6) B에서 계정 변경 후 동기화 → B만 갱신, A는 그대로
        await pg.evaluate("DB.adm.users.U1.dept='운항 B 이후';DB.adm.users.U1.u=4000;document.getElementById('hbNow').click()");await pg.wait_for_timeout(1800)
        r=await pg.evaluate("(()=>({b:JSON.parse(window.__fs.B['_관리.json'].txt).adm.users.U1.dept,a:JSON.parse(window.__fs.A['_관리.json'].txt).adm.users.U1.dept,wb:window.__w105.B.filter(n=>n==='_관리.json').length}))()")
        chk(r['b']=='운항 B 이후' and r['a']=='운항 폴더 전환' and r['wb']==2,'B 연결 뒤 변경은 B에만 씀',r)
        # 7) 새 기기 C: B 파일만 받음
        r=await pg.evaluate("""(()=>{const txt=window.__fs.B['_관리.json'].txt;DB.adm={on:1,u:1,users:{MAKER:{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'p0',u:1000,ed:1}}};__tw.f().mergeAdm(JSON.parse(txt).adm);return DB.adm.users.U1&&DB.adm.users.U1.dept;})()""")
        chk(r=='운항 B 이후','S33-01 새 기기가 B에서 최신 계정을 받음',r)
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
