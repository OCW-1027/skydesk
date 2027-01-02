# 3.144.0 A6 2단계 — 메이커 시험 화면: 상태 · 켜기 · 이 기기 바차트 업로드 · 서버 자료와 비교(이 기기 자료는 그대로), 담당 밖 거절은 gapi_bc2
import asyncio,json,os,re,subprocess,sys,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8855;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
bad=[];E=[]
def chk(c,m,x=None):
    print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:300]))
    if not c:bad.append(m)
async def main():
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT),SD_COMPANY='co-test'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0]
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1366,'height':900})
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on && typeof go==='function'",timeout=180000)
            await A.evaluate("go('cfg')");await A.wait_for_timeout(3500)
            chk(await A.evaluate("!document.getElementById('bcsBox').hidden"),'메이커에게 시험 칸이 보임')
            # 바차트에 편별 변경 2건 · 블록 1건 만들기
            n0=await A.evaluate("""()=>{const L=genLegs(Date.now()/60000,Date.now()/60000+2*1440).slice(0,2);L.forEach((l,i)=>setI(l.id,{dt:15*(i+1)}));DB.blocks.push({id:'BTEST1',tail:Object.keys(DB.tails)[0]||'HL8001',s:Math.floor(Date.now()/60000),e:Math.floor(Date.now()/60000)+120,kind:'MX',label:'점검'});return Object.keys(DB.inst).length+DB.blocks.length}""")
            snap=await A.evaluate("JSON.stringify([DB.inst,DB.blocks])")
            await A.click('#bcsSt');await A.wait_for_function("/꺼짐|Off/.test(document.getElementById('bcsMsg').textContent)",timeout=10000)
            await A.click('#bcsOn');await A.wait_for_function("/켜짐|On/.test(document.getElementById('bcsMsg').textContent)",timeout=10000)
            chk('co-test' in await A.inner_text('#bcsMsg'),'켜기 → 회사 ID co-test')
            await A.click('#bcsUp');await A.wait_for_function("/업로드 완료|Upload done/.test(document.getElementById('bcsMsg').textContent)",timeout=30000)
            m=await A.inner_text('#bcsMsg');chk(re.search(r'저장 (\d[\d,]*) · 실패 0',m) and int(re.search(r'저장 (\d[\d,]*)',m).group(1).replace(',',''))==n0,f'올리기 → {n0}행 저장 · 실패 0',m)
            await A.click('#bcsUp');await A.wait_for_function("/업로드 완료|Upload done/.test(document.getElementById('bcsMsg').textContent) && /변경된 0행/.test(document.getElementById('bcsMsg').textContent)",timeout=30000)
            chk(True,'다시 올리기 → 변경된 행 0(같은 내용은 보내지 않음)')
            await A.click('#bcsCmp');await A.wait_for_function("/비교 끝|Compared/.test(document.getElementById('bcsMsg').textContent)",timeout=30000)
            m=await A.inner_text('#bcsMsg');chk(f'같음 {n0:,}' in m and '다름 0' in m and '서버에만 0' in m and '이 기기에만 0' in m,'비교 → 모두 같음',m)
            chk(await A.evaluate("JSON.stringify([DB.inst,DB.blocks])")==snap,'올리기 · 비교 뒤에도 이 기기 바차트는 그대로')
            await A.evaluate("setI(Object.keys(DB.inst)[0],{c:1})");await A.click('#bcsCmp');await A.wait_for_function("/다름 1/.test(document.getElementById('bcsMsg').textContent)",timeout=30000)
            chk(True,'이 기기에서 한 편을 변경하면 비교 → 다름 1')
            q='lim=500';tot=0;pg=0
            while True:
                st,j,_=call('GET','bc/pull?'+q,None,ck);tot+=len(j.get('rows',[]));pg+=1
                if st!=200 or j.get('done') or pg>20:break
                q=f"gen={j['gen']}&seq={j['seq']}&ord={j['ord']}&end={j['end']}&acl={urllib.parse.quote(j['acl'])}&lim=500"
            chk(st==200 and tot==n0,f'서버 이어 받기({pg}쪽)에도 같은 행 수',[st,tot])
            chk(not E,'화면 오류 없음',E[:3])
            await b.close()
    finally:srv.terminate()
    print('\n== shot235:',('모두 통과' if not bad else 'FAIL'),bad);sys.exit(1 if bad else 0)
asyncio.run(main())
