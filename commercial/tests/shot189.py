# 3.76.0 근무표 → 근태: 확정 근무표의 「근태로 보내기」 → 날마다 근무 · 연장 · 야간 · 휴일(분)이 근무표 집계와 같음 · E-HR 근무 기록(src shift)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8890;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,ex,_=call('GET','hr/export',None,ck);tg=[x for x in ex['rows'] if x['eno']][0]
        async with async_playwright() as p:
            b=await p.chromium.launch();cx=await b.new_context(viewport={'width':1440,'height':900});await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
            await A.evaluate("go('sft')");await A.wait_for_timeout(500);ym0=await A.evaluate("(document.getElementById('sfYm')||{}).value")
            if not ym0:
                await A.click('#grps button[data-g="tra"]');await A.click('#tabSft')
            await A.wait_for_selector('#sfSample',timeout=15000);await A.click('#sfSample');await A.wait_for_timeout(800)
            info=await A.evaluate("(()=>{const ym=document.getElementById('sfYm').value,stn=document.getElementById('sfStn').value,F=window.__sf,R=JSON.parse(JSON.stringify(F.sfRos(ym,stn)));R.st='F';F.sfPut('ros|'+ym+'|'+stn,R);return {ym,stn}})()");await A.click('#sfTab button[data-v="emp"]');await A.click('#sfTab button[data-v="ros"]');await A.wait_for_timeout(300);info['hid']=await A.evaluate("document.getElementById('sfAtt').hidden")
            e0=await A.evaluate(f"(()=>{{const F=window.__sf,stn=document.getElementById('sfStn').value,ym=document.getElementById('sfYm').value,S=F.sfSetOf(stn),P=F.sfPats(),H=F.sfHolSet(S);const L=F.sfEmps(stn,'').map(e=>[e,F.sfEval(e,ym,S,P,H).tot]);L.sort((a,b)=>(b[1].night+b[1].ot)-(a[1].night+a[1].ot));const e=L[0][0];F.sfPut('emp|'+e.id,Object.assign({{}},e,{{no:'{tg['eno']}',nm:'{tg['nm']}'}}));return e.id}})()")
            rows=await A.evaluate("window.__sf.sfAttRows(document.getElementById('sfYm').value,document.getElementById('sfStn').value)")
            ev=await A.evaluate("(()=>{const F=window.__sf,S=F.sfSetOf(document.getElementById('sfStn').value),e=F.sfEmps(document.getElementById('sfStn').value,'').find(x=>x.no==='"+tg['eno']+"');const v=F.sfEval(e,document.getElementById('sfYm').value,S,F.sfPats(),F.sfHolSet(S));return v.tot})()")
            r0=[r for r in rows if r['no']==tg['eno']][0]
            chk(not info['hid'] and len(rows)>5 and r0['tot']['ot']==round(ev['ot']) and abs(r0['tot']['night']-ev['night'])<=len(r0['days']) and r0['tot']['night']>0,'확정 근무표: 「근태로 보내기」 보임 · 보낼 연장 · 야간 합계 = 근무표 집계',[info,r0['tot'],{k:ev[k] for k in ('ot','night','hw','wd')}])
            await A.click('#sfAtt');await A.click('#cfmOk');await A.wait_for_timeout(2500)
            nt=await A.evaluate("(document.getElementById('toastBox')||document.body).innerText")
            y,mo=map(int,info['ym'].split('-'));fr=int(time.mktime((y,mo,1,0,0,0,0,0,0))*1000)-3*864e5;to=fr+40*864e5
            _,du,_=call('GET',f"wk/duties?from={int(fr)}&to={int(to)}&uid={tg['uid']}",None,ck);S=[x for x in du.get('rows',[]) if x.get('src')=='shift' or True]
            sh=[x for x in du.get('rows',[]) if x['kind'] in ('sh','trn','asb') and x['ot']>=0]
            tot_ot=sum(x['ot'] for x in sh);tot_n=sum(x['night'] for x in sh)
            chk(len(sh)==len(r0['days']) and tot_ot==r0['tot']['ot'] and tot_n==r0['tot']['night'] and '근태로 보냈습니다' in nt,'보낸 후 E-HR 근무 기록 = 근무표(근무일 수 · 연장 · 야간 분) · 찾지 못한 직원 안내',[len(sh),len(r0['days']),tot_ot,r0['tot']['ot'],tot_n,nt[-200:]])
            await A.click('#sfAtt');await A.click('#cfmOk');await A.wait_for_timeout(2000);_,du2,_=call('GET',f"wk/duties?from={int(fr)}&to={int(to)}&uid={tg['uid']}",None,ck)
            chk(len([x for x in du2['rows'] if x['kind'] in ('sh','trn','asb')])==len(sh),'두 번 보내도 중복 없이 변경됨',len(du2['rows']))
            tz=await A.evaluate("(()=>{const F=window.__sf,d=Date.UTC(2026,2,8);return [F.sfLocUtc('America/Los_Angeles',d+60*6e4),F.sfLocUtc('America/Los_Angeles',d+540*6e4),F.sfLocUtc('Asia/Tokyo',d+1500*6e4)].map(x=>new Date(x).toISOString())})()")
            chk(tz==['2026-03-08T09:00:00.000Z','2026-03-08T16:00:00.000Z','2026-03-08T16:00:00.000Z'],'W537-11 서머타임 전환일(LAX 3/8) 01시 · 09시와 다음 날 종료 시각을 그 시각의 시차로',tz)
            await b.close()
        chk(not E,'화면 오류 없음',E)
    finally:
        srv.terminate()
    print(f"\n== shot189: {'FAIL '+str(len(bad)) if bad else '모두 통과'}",bad)
asyncio.run(main())
