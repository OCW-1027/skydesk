# 3.91.0 E8-② 2단계 인증: 설정(비밀번호 확인 · 키 · 코드) · 로그인 두 단계 · 코드 재사용 막기 · 복구 코드 한 번 · 관리자가 끄기 · 본인 끄기 · 화면(내 계정 · 로그인)
import asyncio,json,os,re,subprocess,time,urllib.request,hmac,hashlib,base64,struct
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8896;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
def totp(sec,d=0):
    k=base64.b32decode(sec+'='*((8-len(sec)%8)%8));st=int(time.time()//30)+d;h=hmac.new(k,struct.pack('>Q',st),hashlib.sha1).digest();o=h[19]&15
    return '%06d'%((struct.unpack('>I',h[o:o+4])[0]&0x7fffffff)%1000000)
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        PW='Garrula-2026';st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':PW});ck=c.split(';')[0]
        st,r,_=call('POST','admin/users',{'lid':'e1','nm':'직원','dept':'영업기획팀','role':'E'},ck);eid=r['id'];_,_,c1=call('POST','login',{'lid':'e1','pw':r['tmp']});e1=c1.split(';')[0];call('POST','pw',{'old':r['tmp'],'pw':'New-pass-e1-9'},e1);_,_,c1=call('POST','login',{'lid':'e1','pw':'New-pass-e1-9'});e1=c1.split(';')[0]
        _,g,_=call('GET','tfa',None,ck);_,g2,_=call('GET','tfa',None,e1);chk(g['on']==0 and g['need']==1 and g2['need']==0,'처음엔 꺼짐 · 관리자는 「권함」',[g,g2])
        st,_,_=call('POST','tfa/setup',{'pw':'wrong'},ck);chk(st==400,'설정 시작은 비밀번호 확인',st)
        _,s,_=call('POST','tfa/setup',{'pw':PW},ck);sec=s['sec'];chk(len(sec)==32 and s['uri'].startswith('otpauth://totp/') and 'secret='+sec in s['uri'],'키(32자) · 인증 앱 주소',s['uri'][:60])
        st,_,_=call('POST','tfa/on',{'code':'000000' if totp(sec)!='000000' else '111111'},ck);chk(st==400,'틀린 코드로는 켜지지 않음',st)
        st,o,_=call('POST','tfa/on',{'code':totp(sec)},ck);rc=o.get('rc',[]);chk(st==200 and len(rc)==8 and re.match(r'^[A-Z2-9]{5}-[A-Z2-9]{5}$',rc[0]),'맞는 코드로 켜기 → 복구 코드 8개',o)
        st,j,_=call('POST','login',{'lid':'admin','pw':PW});chk(st==401 and j.get('need2fa')==1 and 'set-cookie' not in json.dumps(j),'비밀번호만으로는 로그인 안 됨(코드 요청)',j)
        st,j,_=call('POST','login',{'lid':'admin','pw':PW,'code':totp(sec)});chk(st==401,'켤 때 쓴 같은 코드는 다시 못 씀',[st,j])
        st,j,c2=call('POST','login',{'lid':'admin','pw':PW,'code':totp(sec,1)});chk(st==200 and c2,'다음 코드로 로그인',[st,j]);ck=c2.split(';')[0]
        st,j,c3=call('POST','login',{'lid':'admin','pw':PW,'code':rc[0]});st2,_,_=call('POST','login',{'lid':'admin','pw':PW,'code':rc[0]});chk(st==200 and st2==401,'복구 코드는 한 번만',[st,st2]);ck=c3.split(';')[0]
        _,g,_=call('GET','tfa',None,ck);chk(g['on']==1 and g['rc']==7,'남은 복구 코드 7개',g)
        _,us,_=call('GET','admin/users',None,ck);chk(next(x for x in us['users'] if x['lid']=='admin')['tf']==1,'관리자 사용자 목록에 2단계 표시')
        _,s2,_=call('POST','tfa/setup',{'pw':'New-pass-e1-9'},e1);call('POST','tfa/on',{'code':totp(s2['sec'])},e1)
        st,j,_=call('POST','login',{'lid':'e1','pw':'New-pass-e1-9'});chk(st==401 and j.get('need2fa'),'직원도 켜면 코드 필요',j)
        st,_,_=call('POST',f'admin/users/{eid}/tfoff',{},e1);st2,_,_=call('POST',f'admin/users/{eid}/tfoff',{},ck);st3,j3,_=call('POST','login',{'lid':'e1','pw':'New-pass-e1-9'})
        chk(st in (403,404) and st2==200 and st3==200,'휴대폰을 잃었을 때 관리자가 끄기(직원은 못 함) → 비밀번호만으로 로그인',[st,st2,st3])
        _,au,_=call('GET','admin/audit?k=all&n=80',None,ck);acts=[x.get('act') for x in au.get('rows',[])];chk(all(a in acts for a in ['tf_on','tf_rc_use','tf_reset','tf_fail']),'감사 기록(켜기 · 복구 코드 · 관리자 끄기 · 실패)',acts[:12])
        st,j,_=call('POST','tfa/off',{'pw':PW,'code':'123'},ck);st2,_,_=call('POST','tfa/off',{'pw':PW,'code':totp(sec,-1) if False else rc[1]},ck);chk(st==400 and st2==200,'본인 끄기는 비밀번호 + 코드(복구 코드도 됨)',[st,st2])
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1440,'height':900});await cx.grant_permissions(['clipboard-read','clipboard-write']);A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort())
            await A.goto(U);await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')||document.getElementById('login').hidden",timeout=180000)
            await A.fill('#lgId','admin');await A.fill('#lgPw',PW);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000)
            await A.click('#meBtn');await A.click('#meAcct');await A.wait_for_selector('#tfBox [data-tf="setup"]',timeout=20000)
            await A.fill('#tfPw',PW);await A.click('#tfBox [data-tf="setup"]');await A.wait_for_selector('#tfBox .tfkey',timeout=10000);key=(await A.inner_text('#tfBox .tfkey')).replace(' ','')
            await A.fill('#tfCode',totp(key));await A.click('#tfBox [data-tf="on"]');await A.wait_for_selector('#tfBox .tfcodes',timeout=10000);n=await A.evaluate("document.querySelectorAll('#tfBox .tfcodes span').length")
            chk(n==8,'화면: 내 계정 → 설정 시작 → 키 → 코드 → 켜기 → 복구 코드 8개',n);await A.screenshot(path=os.path.join(HERE,'shot204_pc.png'))
            await A.click('#tfBox [data-tf="rcok"]');await A.wait_for_timeout(300);t=await A.inner_text('#tfBox');chk('켜져 있음' in t,'화면: 켜져 있음',t[:80])
            await A.locator('#acOut').dispatch_event('click')
            await A.wait_for_function("!document.getElementById('login').hidden",timeout=30000)
            await A.fill('#lgId','admin');await A.fill('#lgPw',PW);await A.click('#lgGo');await A.wait_for_selector('#lgTfW:not([hidden])',timeout=20000)
            await A.fill('#lgTf',totp(key,1));await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden",timeout=30000)
            chk(True,'화면: 로그인 — 비밀번호 다음 인증 코드 칸 → 들어감')
            await cx.close();await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.terminate()
    print(f'\n== shot204: {"모두 통과" if not bad else str(len(bad))+" FAIL"} {bad}')
asyncio.run(main())
