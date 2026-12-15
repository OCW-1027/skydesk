# 3.67.0 화면: 파트장 지정 단추 · 부서 국내/해외 칩 · 퇴직자 경력증명 대신 신청 (PC · 휴대폰)
#: 체크리스트를 눌러도 입력 유지 · 진행 중 품의 단추 · 휴대폰 발령 이력 카드 · 임시 보관에 발령 연결 · 근태 마감 단추(권한 4만) · 검색 결과 CSV (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8884;U=f'http://localhost:{PORT}/'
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];UU=[u for u in sy['users'] if u['id']!=me and u.get('nm') and u.get('dept')]
        from collections import Counter
        cnt=Counter((u['nm'],u['dept']) for u in sy['users']);UU=[u for u in UU if cnt[(u['nm'],u['dept'])]==1][:2]
        a,b2=UU[0],UU[1];ym='2027-03'
        csv='﻿이름,부서,사번,적용 시작 달,근무 국가,기본급,비행수당 단가,비행 보장 시간,공제대상 가족 수,자녀 수,원천징수 비율,국민연금 기준 금액,건강보험 기준 금액,수당1 이름,수당1 금액,수당1 비과세,通勤手当,標準報酬月額,住民税,配偶者,介護保険,雇用保険\n'
        csv+=f'{a["nm"]},{a["dept"]},,2027년 3월,한국,"3,210,000",,,3,1,100,,,식대,200000,식대,,,,,,\n'
        csv+=f'{b2["nm"]},{b2["dept"]},,2027-03,일본,300000,,,1,0,,,,,,,10000,300000,12000,예,아니오,예\n'
        csv+=f'없는 사람,영업기획팀,,2027-03,한국,1000,,,,,,,,,,,,,,,,\n'
        csv+=f'{a["nm"]},{a["dept"]},,2027-13,한국,-5,,,,,90,,,수당,abc,특수,,,,,,\n'
        fp='/tmp/pbk_test.csv';open(fp,'w',encoding='utf-8').write(csv)
        async with async_playwright() as p:
            br=await p.chromium.launch()
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await br.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);A.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide [data-v=base]',timeout=30000);await A.click('#pySide [data-v=base]');await A.wait_for_selector('[data-pbk=open]',timeout=20000)
                await A.click('[data-pbk=open]');await A.wait_for_selector('#pbkF',state='attached',timeout=10000);await A.set_input_files('#pbkF',fp);await A.wait_for_selector('.pbktbl',timeout=15000)
                r=await A.evaluate("({n:document.querySelectorAll('.pbktbl tbody tr').length,bad:document.querySelectorAll('.pbktbl tr.pbkbad').length,t:[...document.querySelectorAll('.pbktbl tr.pbkbad td[data-l=확인]')].map(e=>e.textContent),go:document.querySelector('[data-pbk=go]').textContent,base:document.querySelector('.pbktbl tbody tr td[data-l=기본급]').textContent})")
                t=' '.join(r['t'])
                chk(r['n']==4 and r['bad']==2 and '직원이 없습니다' in t and '적용 시작 달' in t and '기본급' in t and '원천징수' in t and '수당1' in t and r['go']=='맞는 2줄 등록' and r['base']=='3,210,000',f'{dv}: 미리 보기 — 4줄 · 틀린 줄 2(없는 직원 · 달 · 금액 · 비율 · 수당) · 쉼표 금액 · 2027년 3월',r)
                if dv=='폰':
                    m=await A.evaluate("({sw:document.documentElement.scrollWidth,mx:Math.max(...[...document.querySelectorAll('.pbktbl td,#pbCard button')].map(e=>e.getBoundingClientRect().right)),wrap:[...document.querySelectorAll('#pbCard .btn')].some(e=>e.getBoundingClientRect().height>44&&e.offsetParent)})")
                    chk(m['sw']<=390 and m['mx']<=392 and not m['wrap'],'폰: 일괄 등록 카드 — 넘침 · 단추 줄바꿈 없음',m);await A.screenshot(path=os.path.join(HERE,'shot182_ph.png'))
                    await cx.close();continue
                await A.click('[data-pbk=go]');await A.click('#cfmOk');await A.wait_for_function("!document.querySelector('[data-pbk=go]')||document.querySelector('.pbktbl tbody tr')&&document.querySelectorAll('.pbktbl tbody tr').length===2",timeout=30000);await A.wait_for_timeout(800)
                _,ea,_=call('GET','pay/emp?uid='+a['id'],None,ck);_,eb,_=call('GET','pay/emp?uid='+b2['id'],None,ck)
                ra=[x for x in ea['rows'] if x['ym']==ym];rb=[x for x in eb['rows'] if x['ym']==ym]
                da=ra[0]['data'] if ra else {};db=rb[0]['data'] if rb else {}
                chk(da.get('base')==3210000 and da.get('fam')==3 and da['allow'][0]['nontax']=='meal' and db.get('cty')=='JP' and db.get('stdRem')==300000 and db.get('spouse')==1 and not db.get('kaigo'),'PC: 맞는 2줄 등록 — 한국 기본급 · 가족 · 식대 비과세, 일본 標準報酬月額 · 配偶者 · 介護保険',[da,db])
                t=await A.inner_text('#pyAcl');await A.click('[data-py=acl]');await A.wait_for_function("document.querySelector('#acSide [data-ac=sys][data-v=pay][aria-current=true],#acSide [data-ac=sys][data-v=pay][aria-pressed=true]')",timeout=20000)
                chk('내 급여 담당 범위' in t and '전사' in t,'PC: 3.70.0 급여 화면의 내 급여 담당 범위 → 「급여 담당자 지정」 = 권한 관리(급여)',t)
                await A.screenshot(path=os.path.join(HERE,'shot182_pc.png'));await cx.close()
            await br.close()
    finally:
        srv.terminate()
    chk(not E,'화면 오류 없음',E[:3])
    print('\n== shot182:','모두 통과' if not bad else 'FAIL '+str(len(bad)),bad)
asyncio.run(main())
