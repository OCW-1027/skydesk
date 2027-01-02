# 3.44.1: 메이커(MAKER)는 Garrula 로그인 화면 없이 바로(이 기기 시연판) · 「Garrula 로그인으로」 뒤에는 로그인 화면 · 다른 계정은 로그인 화면 그대로
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8790;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    try:
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/setup',method='POST',data=json.dumps({'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'}).encode(),headers=H);urllib.request.urlopen(rq).read()
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def page(uid):
                cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.cfg&&window.__g.GS.cfg.on",timeout=180000)
                await pg.evaluate(f"""(()=>{{const A=DB.adm;A.on=1;if(!A.users.MAKER)A.users.MAKER={{id:'MAKER',lid:'1',nm:'메이커',dept:'',role:'A',stn:'',rev:1,pin:'',u:1,auto:1}};if(!A.users['U2'])A.users['U2']={{id:'U2',lid:'u2',nm:'직원',dept:'',role:'U',stn:'',rev:1,pin:'',u:Date.now()}};DB.ui.uid='{uid}';}})()""")
                await pg.evaluate("go('msg')");await pg.wait_for_timeout(700);return pg
            M=await page('MAKER')
            v=await M.evaluate("({gate:document.getElementById('mgGate').hidden,box:document.getElementById('mgBox').hidden,local:window.__g.GS.local,me:meUser()&&meUser().id,note:document.body.innerText.includes('메이커 계정은 Garrula에 바로')})")
            chk(v['me']=='MAKER' and v['gate'] and not v['box'] and v['local']==1,'메이커: 로그인 화면 없이 Garrula 바로(이 기기 시연판)',v)
            chk(v['note'],'메이커: 처음 한 번 안내')
            await M.evaluate("window.__g.back()")
            await M.wait_for_timeout(500)
            w=await M.evaluate("({gate:document.getElementById('mgGate').hidden,local:window.__g.GS.local,has:typeof window.__g.back})")
            chk(w['has']=='function' and not w['gate'] and not w['local'],'메이커가 「Garrula 로그인으로」를 누르면 그 뒤에는 로그인 화면',w)
            # 같은 창에서 다른 계정으로 변경되면 자동 시연판이 풀림
            M2=await page('MAKER');await M2.evaluate("DB.ui.uid='U2';go('todo');go('msg')");await M2.wait_for_timeout(500)
            z=await M2.evaluate("({gate:document.getElementById('mgGate').hidden,local:window.__g.GS.local})")
            chk(not z['gate'] and not z['local'],'메이커에서 다른 계정으로 변경되면 자동 시연판이 풀리고 로그인 화면',z)
            # 3.44.2: 메이커에 Garrula ID 연결 → 시연판으로 돌리지 않고 로그인 화면(ID 채움) · 같은 비밀번호면 자동 로그인
            G=await page('MAKER')
            await G.evaluate("(()=>{go('cfg');})()");await G.wait_for_timeout(300)
            await G.evaluate("(()=>{const x=meUser();x.glid='';})()")
            await G.evaluate("(()=>{document.getElementById('acGlid').value='admin';document.getElementById('acGSave').click();})()")
            gl=await G.evaluate("({g:meUser().glid,m:document.getElementById('acGMsg').textContent})")
            chk(gl['g']=='admin' and '저장했습니다' in gl['m'],'내 계정 → Garrula 연결에 ID 저장',gl)
            await G.evaluate("(()=>{window.__g.GS.local=0;window.__g.GS.mkAuto=0;window.__g.GS.mkBack=0;go('msg');})()");await G.wait_for_timeout(600)
            g2=await G.evaluate("({gate:document.getElementById('mgGate').hidden,local:window.__g.GS.local,lid:(document.getElementById('gLid')||{}).value})")
            chk(not g2['gate'] and not g2['local'] and g2['lid']=='admin','Garrula ID를 연결한 메이커: 시연판 대신 로그인 화면 · ID 칸에 연결 ID',g2)
            await G.evaluate("window.__g.auto(meUser().glid,'Garrula-2026')");await G.wait_for_timeout(1500)
            g3=await G.evaluate("({on:window.__g.GS.on,me:window.__g.GS.me&&window.__g.GS.me.lid})")
            chk(g3['on'] and g3['me']=='admin','연결 ID + 같은 비밀번호 → Garrula 서버에 자동 로그인(Liberaura 로그인 때와 같은 경로)',g3)
            U=await page('U2')
            u=await U.evaluate("({gate:document.getElementById('mgGate').hidden,local:window.__g.GS.local})")
            chk(not u['gate'] and not u['local'],'다른 계정: Garrula 로그인 화면 그대로',u)
            await b.close()
    finally:
        srv.terminate()
    chk(not E,'페이지 오류 없음 '+str(E[:3]))
    print(f"\n== shot120: {'PASS' if not bad else 'FAIL'} {bad}")
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
