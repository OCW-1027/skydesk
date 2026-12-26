# 3.71.0 화면: 급여 기준 일괄 등록 GPT W533-11 ~ 14 · 17 · 18 · 19 (PC)
#  11 양식 예시 칸 수 = 제목 칸 수, 받은 양식 그대로 올리면 일본 예시가 칸이 밀리지 않음
#  12 파일을 변경하면 마지막 파일만(앞 파일 응답이 늦어도 덮어쓰지 않음) · 읽는 동안 등록 단추 없음
#  13 금액 3,2,1 · 1원2 · 2027-02-31 거절   14 사번이 다르면 오류 · 같은 직원 같은 달 둘 다 보류
#  17 등록 중 닫기 막음 · 오류 없음   18 301번째 이후 오류 줄 목록   19 급여 화면에 다시 들어오면 담당 범위를 새로 읽음
import asyncio,json,os,re,subprocess,time,urllib.request,csv,io
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8886;U=f'http://localhost:{PORT}/'
H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
def call(m,pth,body=None,ck=None):
    rq=urllib.request.Request(U+'api/g/'+pth,method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
    try:
        with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
HEAD='이름,부서,사번,적용 시작 달,근무 국가,기본급,비행수당 단가,비행 보장 시간,공제대상 가족 수,자녀 수,원천징수 비율\n'
async def main():
    bad=[];E=[]
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:500]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});ck=c.split(';')[0];call('POST','admin/seed',{},ck)
        _,who,_=call('GET','pay/who',None,ck);from collections import Counter
        cnt=Counter((u['nm'],u['dept']) for u in who['rows']);UU=[u for u in who['rows'] if cnt[(u['nm'],u['dept'])]==1 and u['eno']][:2];a,b2=UU[0],UU[1]
        def f(name,body):
            p='/tmp/'+name;open(p,'w',encoding='utf-8').write('﻿'+HEAD+body);return p
        fA=f('pbk_a.csv',f'{a["nm"]},{a["dept"]},,2027-04,한국,1000000,,,1,0,100\n')
        fB=f('pbk_b.csv',f'{b2["nm"]},{b2["dept"]},,2027-04,한국,4500000,,,1,0,100\n')
        fC=f('pbk_c.csv',f'{a["nm"]},{a["dept"]},,2027-04,한국,"3,2,1",,,1,0,100\n{b2["nm"]},{b2["dept"]},,2027-04,한국,1원2,,,1,0,100\n{b2["nm"]},{b2["dept"]},,2027-02-31,한국,1000,,,1,0,100\n{a["nm"]},{a["dept"]},X999,2027-05,한국,1000,,,1,0,100\n{b2["nm"]},{b2["dept"]},{b2["eno"]},2027-06,한국,3000000,,,1,0,100\n{b2["nm"]},{b2["dept"]},,2027-06,한국,3100000,,,1,0,100\n{b2["nm"]},{b2["dept"]},,2027-07,한국,3000000,10000,"1,5",1,0,100\n')
        big=''.join(f'{a["nm"]},{a["dept"]},,{2030+i//12}-{i%12+1:02d},한국,1000,,,1,0,100\n' for i in range(301))+f'{a["nm"]},{a["dept"]},,2060-13,한국,1000,,,1,0,100\n'
        fD=f('pbk_d.csv',big)
        async with async_playwright() as p:
            br=await p.chromium.launch();cx=await br.new_context(viewport={'width':1440,'height':900},accept_downloads=True);await cx.add_init_script('window.__SD_NOLOGIN__=true')
            await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
            A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
            await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);A.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
            await A.evaluate("go('pay')");await A.wait_for_selector('#pySide [data-v=base]',timeout=30000);await A.click('#pySide [data-v=base]');await A.wait_for_selector('[data-pbk=open]',timeout=20000)
            await A.click('[data-pbk=open]');await A.wait_for_selector('#pbkF',state='attached',timeout=10000)
            # 11 양식
            async with A.expect_download() as dl:await A.click('[data-pbk=tpl]')
            d=await dl.value;tp='/tmp/pbk_tpl.csv';await d.save_as(tp);rows=list(csv.reader(io.StringIO(open(tp,encoding='utf-8-sig').read())))
            chk(len(rows)==4 and all(len(r)==len(rows[0]) for r in rows),'W533-11 양식: 예시 3줄의 칸 수가 제목 칸 수와 같음',[len(r) for r in rows])
            await A.set_input_files('#pbkF',tp);await A.wait_for_selector('.pbktbl',timeout=15000)
            t=await A.evaluate("[...document.querySelectorAll('.pbktbl tbody tr td[data-l=확인]')].map(e=>e.textContent)")
            chk(len(t)==3 and not any(re.search('비과세|친족|예 · 아니오|정수',x) for x in t),'W533-11 받은 양식을 그대로 올려도 칸이 밀리지 않음(없는 직원 오류만)',t)
            # 12 파일 바꾸기
            n0=[0]
            async def slowWho(rt):
                n0[0]+=1
                if n0[0]==1:await asyncio.sleep(2.3)
                await rt.continue_()
            await A.route(re.compile(r'.*/api/g/pay/who$'),slowWho);await A.click('[data-pbk=x]');await A.click('[data-pbk=open]');await A.wait_for_selector('#pbkF',state='attached')
            await A.set_input_files('#pbkF',fA);await A.wait_for_timeout(250);g1=await A.evaluate("!!document.querySelector('[data-pbk=go]:not([disabled])')")
            await A.set_input_files('#pbkF',fB);await A.wait_for_timeout(3200);await A.unroute(re.compile(r'.*/api/g/pay/who$'))
            r=await A.evaluate("({fn:(document.querySelector('#pbCard .msg b')||{}).textContent,nm:[...document.querySelectorAll('.pbktbl tbody td[data-l=이름]')].map(e=>e.textContent),base:[...document.querySelectorAll('.pbktbl tbody td[data-l=기본급]')].map(e=>e.textContent)})")
            chk(not g1 and r['fn']=='pbk_b.csv' and r['nm']==[b2['nm']] and r['base']==['4,500,000'],'W533-12 앞 파일 응답이 늦어도 마지막 파일(B)만 · 읽는 동안 등록 단추 없음',[g1,r])
            # 13 · 14
            await A.set_input_files('#pbkF',fC);await A.wait_for_timeout(1500)
            t=await A.evaluate("[...document.querySelectorAll('.pbktbl tbody tr td[data-l=확인]')].map(e=>e.textContent)")
            chk(len(t)==7 and '비행 보장' in t[6] and '기본급' in t[0] and '기본급' in t[1] and '적용 시작 달' in t[2] and '사번' in t[3] and '두 번' in t[4] and '두 번' in t[5],'W533-13 · 14 3,2,1 · 1원2 · 2027-02-31 거절, 사번 다르면 오류, 같은 직원 같은 달 둘 다 보류, 비행 보장 시간 1,5 거절(W534-07)',t)
            # 18
            await A.set_input_files('#pbkF',fD);await A.wait_for_selector('.pbkerr',timeout=15000)
            t=await A.inner_text('.pbkerr');chk('303줄' in t and '적용 시작 달' in t,'W533-18 301번째 이후 오류 줄을 목록으로(줄 · 이유)',t[:200])
            # 17 등록 중 닫기
            await A.set_input_files('#pbkF',fB);await A.wait_for_selector('[data-pbk=go]:not([disabled])',timeout=10000)
            async def slowEmp(rt):
                if rt.request.method=='POST':await asyncio.sleep(2)
                await rt.continue_()
            await A.route(re.compile(r'.*/api/g/pay/emp$'),slowEmp);n1=len(E);await A.click('[data-pbk=go]');await A.click('#cfmOk');await A.wait_for_timeout(300);await A.click('[data-pbk=x]');await A.wait_for_timeout(300)
            still=await A.evaluate("!!document.querySelector('#pbCard .pbktbl')");toast=await A.evaluate("(document.getElementById('toastBox')||{}).textContent||''");await A.wait_for_timeout(3000);await A.unroute(re.compile(r'.*/api/g/pay/emp$'))
            res=await A.evaluate("(document.querySelector('#pbCard')||{}).textContent||''")
            chk(still and '닫을 수 없습니다' in toast and '등록 1줄' in res and len(E)==n1,'W533-17 등록 중 닫기를 막음 · 끝난 뒤 결과 표시 · 화면 오류 없음',[still,toast[:80],res[:120],E[n1:]])
            # 19 담당 범위 새로 읽기
            async def aclMe(rt):
                r0=await rt.fetch();j0=await r0.json();j0.setdefault('acl',{})['pay']={'lvl':3,'scope':'dept'};await rt.fulfill(response=r0,json=j0)
            t0=await A.inner_text('#pyAcl');await A.route(re.compile(r'.*/api/g/acl/me$'),aclMe);await A.evaluate("go('my')");await A.wait_for_timeout(800);await A.evaluate("go('pay')");await A.wait_for_timeout(1500)
            t1=await A.inner_text('#pyAcl');await A.unroute(re.compile(r'.*/api/g/acl/me$'))
            chk('전사' in t0 and '소속 부서' in t1,'W533-19 급여 화면에 다시 들어오면 담당 범위를 새로 읽음(전사 → 소속 부서)',[t0,t1])
            # W533-01 · 02 화면 「계산」 = 나눠서 계산(start · part · fin)
            ym=time.strftime('%Y-%m',time.gmtime(time.time()+9*3600));steps=[]
            A.on('request',lambda q:steps.append(json.loads(q.post_data or '{}').get('step','')) if q.url.endswith('/api/g/pd/calc') else None)
            await A.evaluate(f"window.__pd.PD.ym='{ym}';window.__pd.PD.tab='month';go('pay')");await A.wait_for_selector('#pySide [data-v=pd]',timeout=30000);await A.click('#pySide [data-v=pd]');await A.wait_for_selector('[data-pd=calc]',timeout=20000)
            await A.click('[data-pd=calc]');await A.wait_for_function("!document.querySelector('[data-pd=calc][disabled]')&&/계산/.test((document.getElementById('toastBox')||{}).textContent||'')",timeout=60000)
            _,mo,_=call('GET','pd/month?ym='+ym,None,ck)
            chk(steps[0]=='start' and 'part' in steps and steps[-1]=='fin' and mo.get('total',0)>0 and mo.get('g',0)>0,'W533-01 · 02 화면 「계산」은 시작 · 100명씩 · 마무리로 나눠 보냄 → 월 내역 · 세대 기록',[steps[:3],steps[-1:],len(steps),mo.get('total'),mo.get('g')])
            await A.screenshot(path=os.path.join(HERE,'shot184.png'));await cx.close();await br.close()
    finally:srv.terminate()
    chk(not E,'화면 오류 없음',E[:3])
    print('\n== shot184:','모두 통과' if not bad else 'FAIL '+str(len(bad)),bad)
asyncio.run(main())
