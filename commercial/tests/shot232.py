# 3.141.0 G4 사용자 추가 언어 — 관리자 → 언어: 추가 · 문구 입력 · 문구 추가(과정명) · 저장 · CSV, 언어 단추 메뉴 → 그 언어 화면(비운 문구는 한국어), 한국어로 되돌리기
import asyncio,json,os,re,subprocess,sys,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8851;U=f'http://localhost:{PORT}/'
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
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0]
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h})
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.accept()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on && typeof go==='function'",timeout=180000);await A.wait_for_timeout(800)
                if dv=='PC':
                    await A.evaluate("go('adm')");await A.wait_for_timeout(600);await A.click('#admTab [data-v="lg"]');await A.wait_for_selector('#lgxCode',timeout=15000)
                    await A.fill('#lgxCode','ja');await A.fill('#lgxNm','日本語');await A.click('#lgxAdd');await A.wait_for_selector('.lgxT',timeout=15000)
                    t=await A.inner_text('#admBody');chk('日本語' in t and '기본 문구(한국어)' in t and '/ ' in t,f'{dv}: 언어 추가 → 문구표',t[:200])
                    await A.fill('#lgxQ','그룹웨어');await A.press('#lgxQ','Enter');await A.wait_for_timeout(500)
                    n=await A.evaluate("[...document.querySelectorAll('.lgxIn')].filter(i=>i.dataset.k==='그룹웨어').length");chk(n==1,f'{dv}: 검색으로 「그룹웨어」 찾기',n)
                    await A.fill('.lgxIn[data-k="그룹웨어"]','グループウェア');await A.press('.lgxIn[data-k="그룹웨어"]','Tab')
                    await A.fill('#lgxNewK','안전관리시스템(SMS) 교육');await A.fill('#lgxNewV','安全管理システム(SMS)教育');await A.click('[data-lgx="addk"]');await A.wait_for_timeout(300)
                    async with A.expect_download() as d:await A.click('[data-lgx="csv"]')
                    dl=await d.value;csv=open(await dl.path(),encoding='utf-8-sig').read();chk(csv.startswith('ko,en,ja') and 'グループウェア' in csv and '安全管理システム' in csv,f'{dv}: CSV 내려받기(ko,en,ja)',csv[:120])
                    await A.click('[data-lgx="save"]');await A.wait_for_timeout(1200);t=await A.inner_text('#admBody');chk('저장했습니다(2개)' in t,f'{dv}: 저장',t[:300])
                    st,lj,_=call('GET','lang/ja',None,ck);chk(lj.get('dict',{}).get('그룹웨어')=='グループウェア',f'{dv}: 서버에 저장됨',lj)
                await A.click('#langBtn');await A.wait_for_selector('#langMenu',timeout=10000);m=await A.inner_text('#langMenu');chk('한국어' in m and 'English' in m and '日本語' in m,f'{dv}: 언어 단추 → 언어 고르기(한국어 · English · 日本語)',m)
                await A.click('#langMenu [data-lpick="ja"]');await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on",timeout=180000);await A.wait_for_timeout(2500)
                lang=await A.evaluate("document.documentElement.lang");chk(lang=='ja',f'{dv}: 일본어 화면(html lang ja)',lang)
                body=await A.evaluate("document.body.innerText");chk('グループウェア' in body and '그룹웨어' not in body,f'{dv}: 넣은 문구는 일본어',body[:200])
                chk('홈' in body or '처리할 일' in body,f'{dv}: 비운 문구는 한국어 그대로')
                bt=await A.inner_text('#langBtn');chk(bt.strip()=='JA',f'{dv}: 언어 단추에 JA',bt)
                sw=await A.evaluate("document.documentElement.scrollWidth");chk(sw<=w+1,f'{dv}: 가로 넘침 없음',sw)
                if dv=='PC':await A.screenshot(path='/tmp/shot232_ja.png')
                await A.click('#langBtn');await A.wait_for_selector('#langMenu');await A.click('#langMenu [data-lpick="ko"]');await A.wait_for_function("document.getElementById('login').hidden && window.__g?.GS?.on",timeout=180000);await A.wait_for_timeout(1500)
                body=await A.evaluate("document.body.innerText");chk('グループウェア' not in body and await A.evaluate("localStorage.getItem('sdLangX')") is None,f'{dv}: 한국어로 되돌리기')
                await cx.close()
            await b.close()
        st,j,_=call('POST','admin/lang/ja/del',{},ck);chk(st==200,'삭제')
        chk(not E,'화면 오류 없음',E[:3])
    finally:
        srv.terminate()
    print('\n== shot232:','모두 통과 []' if not bad else bad);sys.exit(int(bool(bad)))
asyncio.run(main())
