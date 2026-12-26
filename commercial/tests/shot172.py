# 3.57.0 양식 기안 기본값(본문 틀 · 기본 결재선 · 기본 수신인 · 참조인)이 기안 화면에 미리 들어가는지 + 양식 관리 화면 「기안 기본값」 저장
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8876;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:400]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('role')!='V' and u.get('nm')][:4]
        SP={'cat':'일반','edit':1,'fields':[{'k':'body','label':'내용','type':'rich','req':1}],'body0':{'b':[{'t':'h2','x':['1. 목적']},{'t':'p','x':['틀 문장입니다.']}]},'lineDef':[{'kind':'apv','uids':[P[0]['id']]},{'kind':'apv','uids':[P[1]['id']]}],'recvUDef':[P[2]['id']],'ccUDef':[P[3]['id'],me]}
        s1,jf,_=call('POST','admin/forms',{'nm':'시험 협조 요청','spec':SP},ck);chk(s1==200,'양식 등록(본문 틀 · 기본 결재선 · 수신인 · 참조인)',jf.get('err'));fid=jf.get('id')
        async with async_playwright() as p:
            b=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));A.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('rq')");await A.wait_for_selector(f'[data-rq=pick][data-id="{fid}"]',timeout=30000);await A.click(f'[data-rq=pick][data-id="{fid}"]');await A.wait_for_selector('#rqMain .rqppl',timeout=10000);await A.wait_for_timeout(500)
                r=await A.evaluate("({ed:(document.querySelector('#rqMain .sedarea')||{}).innerText||'',line:(document.getElementById('rqL')||{}).innerText||'',ppl:[...document.querySelectorAll('#rqMain .rqppl .appl')].map(x=>x.firstChild.textContent.trim())})")
                chk('1. 목적' in r['ed'] and '틀 문장' in r['ed'],f'{dv}: 본문 틀이 미리 들어감',r['ed'][:80])
                chk(P[0]['nm'] in r['line'] and P[1]['nm'] in r['line'],f'{dv}: 양식 기본 결재선',r['line'][:160])
                chk(r['ppl']==[P[2]['nm'],P[3]['nm']],f'{dv}: 기본 수신인 · 참조인(기안자 본인은 빠짐)',r['ppl'])
                if dv=='PC':await A.screenshot(path=os.path.join(HERE,'shot172_rq.png'))
                await A.evaluate("go('fm')");await A.wait_for_selector(f'#pFm [data-fm=edit][data-id="{fid}"]',timeout=20000);await A.click(f'#pFm [data-fm=edit][data-id="{fid}"]');await A.wait_for_selector('#fmMain .sedarea[data-k="__b0"]',timeout=10000)
                t=await A.evaluate("({h:[...document.querySelectorAll('#fmMain .fmsec h3')].map(x=>x.firstChild.textContent.trim()),ln:(document.querySelector('#fmMain .fmline')||{}).innerText||''})")
                chk('기안 기본값' in t['h'] and P[0]['nm'] in t['ln'],f'{dv}: 양식 관리 「기안 기본값」 · 기본 결재선 표시',t)
                if dv=='PC':
                    await A.click('#fmMain .sedarea[data-k="__b0"]');await A.keyboard.press('Control+End');await A.keyboard.type(' 추가 문장');await A.click('#pFm [data-fm=save]');await A.wait_for_timeout(1500)
                    _,fl,_=call('GET','admin/forms',None,ck);sp=[f for f in fl['forms'] if f['id']==fid][0]['spec'];txt=json.dumps(sp.get('body0'),ensure_ascii=False)
                    chk('추가 문장' in txt and len(sp.get('lineDef',[]))==2 and sp.get('recvUDef')==[P[2]['id']],'PC: 양식 관리에서 본문 틀 수정해 저장(결재선 · 수신인 그대로)',txt[:200])
                    await A.screenshot(path=os.path.join(HERE,'shot172_fm.png'),full_page=True)
                cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 가로 스크롤 없음')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot172:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
