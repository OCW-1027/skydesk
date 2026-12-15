# 3.65.0 급여 기준(직원별 기본급 · 수당 · 원천징수) · 급여 설정(회사 수당 규칙) + 3.66.0 일본 급여(엔) (PC · 휴대폰)
import asyncio,json,os,re,subprocess,time,urllib.request
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8887;U=f'http://localhost:{PORT}/'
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
        _,sy,_=call('GET','sync',None,ck);me=sy['me']['id'];P=[u for u in sy['users'] if u['id']!=me and u.get('nm')][0]
        async with async_playwright() as p:
            b=await p.chromium.launch();ym=time.strftime('%Y-%m',time.gmtime(time.time()+9*3600+40*86400))
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                A=await cx.new_page();A.on('pageerror',lambda e:E.append(str(e)));await A.route(re.compile(r'https://.*'),lambda r:r.abort());await A.goto(U)
                await A.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000)
                await A.evaluate("go('pay')");await A.wait_for_selector('#pySide [data-v=base]',timeout=30000);await A.click('#pySide [data-v=base]');await A.wait_for_selector('#pbRows .hmrow',timeout=15000)
                await A.fill('#pbQ',P['nm']);await A.wait_for_timeout(300);await A.click(f'#pbRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('#pbBase',timeout=15000)
                r=await A.evaluate("({base:document.getElementById('pbBase').value,net:(document.querySelector('.pbpv .net b')||{}).textContent||'',hist:document.querySelectorAll('#pbCard tbody tr').length})")
                chk(r['net'].endswith('원') and r['hist']>=1,f'{dv}: 급여 기준 화면 · 예상 실수령 · 변경 이력',r)
                await A.fill('#pbQ','노준혁');await A.wait_for_timeout(300);await A.click('#pbRows .hmrow');await A.wait_for_selector('#pbCm',timeout=15000)
                j=await A.evaluate("({jp:!!document.querySelector('[data-pyb=cty][data-v=JP][aria-pressed=true]'),net:(document.querySelector('.pbpv .net b')||{}).textContent||'',cm:document.getElementById('pbCm').value})")
                chk(j['jp'] and j['net'].endswith('엔') and j['cm'],f'{dv}: 일본 지점 직원 — 근무 국가 일본 · 통근수당 · 예상 실수령(엔)',j)
                if dv=='폰':await A.screenshot(path=os.path.join(HERE,'shot178_phjp.png'),full_page=True)
                if dv=='PC':   # W527-01 · 06 · 11
                    jid=await A.evaluate("window.__pb.PB.sel");await A.fill('#pbYm',ym);await A.fill('#pbCm','12345');await A.click('[data-pyb=save]');await A.wait_for_selector('#cfmOk',timeout=5000);await A.click('#cfmOk');await A.wait_for_timeout(1500)
                    _,jj,_=call('GET','pay/emp?uid='+jid,None,ck);top=(jj.get('rows') or [{}])[0];chk(top.get('ym')==ym and top['data'].get('cty')=='JP' and top['data'].get('commute')==12345,'PC: 일본 직원 급여 기준 저장(통근수당 12,345엔 · W527-01)',top)
                    await A.click('[data-pyb=cty][data-v=""]');await A.wait_for_selector('#pbFam',timeout=5000);await A.click('.pbqa [data-v="식대"]');await A.click('[data-pyb=cty][data-v=JP]');await A.wait_for_selector('#cfmOk',timeout=5000);await A.click('#cfmOk');await A.wait_for_selector('#pbCm',timeout=5000)
                    r2=await A.evaluate("(()=>{const E=window.__pb.PB.ed,m=E.allow.find(a=>a.nm==='식대');return {cm:document.getElementById('pbCm').value,meal:!!m,nt:m?m.nontax||'':'x',cty:E.cty};})()")
                    chk(r2=={'cm':'12345','meal':True,'nt':'','cty':'JP'},'PC: 한국 ↔ 일본 전환 — 오류 없이 전환 · 통근수당 유지 · 식대 줄은 남고 과세로(확인 후 · W527-01 · 11)',r2)
                    for bad_v in ('-70000','10만',',,,','1,0,0'):
                        await A.fill('#pbBase',bad_v);await A.click('[data-pyb=save]');await A.wait_for_timeout(200);dm=await A.inner_text('#pbM');pv=await A.inner_text('#pbPrev')
                        chk('숫자를 확인' in dm and '기본급' in dm and '숫자를 확인' in pv and not (await A.query_selector('#cfmOk') and await A.is_visible('#cfmOk')),f'PC: 기본급 「{bad_v}」 저장 막음(W527-06)',[dm,pv])
                    await A.fill('#pbBase','250,000');n0=await A.evaluate("window.__pb.PB.ed.allow.length");await A.click('[data-pyb=aadd]');await A.fill(f'#pbAn{n0}','수당가');await A.fill(f'#pbAv{n0}','1000')
                    await A.click('[data-pyb=aadd]');await A.fill(f'#pbAn{n0+1}','수당나');await A.fill(f'#pbAv{n0+1}','10만원');await A.click(f'[data-pyb=adel][data-i="{n0}"]');await A.wait_for_timeout(200)
                    v=await A.evaluate(f"document.getElementById('pbAv{n0}').value");await A.click('[data-pyb=save]');dm=await A.inner_text('#pbM')
                    chk(v=='10만원' and '수당나' in dm,'PC: 틀린 수당 입력은 앞 줄을 지워도 그 줄에 남고 저장 막음(W529-07)',[v,dm])
                await A.fill('#pbQ',P['nm']);await A.wait_for_timeout(300);await A.click(f'#pbRows .hmrow[data-id="{P["id"]}"]');await A.wait_for_selector('#pbBase',timeout=15000);await A.wait_for_timeout(500)
                if dv=='PC':
                    n0=r['hist'];await A.fill('#pbBase','3500000');await A.wait_for_timeout(200);net1=await A.inner_text('.pbpv .net b')
                    await A.click('[data-pyb=aadd]');await A.fill('#pbAn'+str(await A.evaluate("window.__pb.PB.ed.allow.length-1")),'중복수당');await A.click('[data-pyb=aadd]');await A.fill('#pbAn'+str(await A.evaluate("window.__pb.PB.ed.allow.length-1")),'중복수당')
                    await A.click('[data-pyb=save]');dm=await A.inner_text('#pbM');chk('같은 이름' in dm,'PC: 같은 이름 수당 두 번은 막음',dm)
                    for _ in range(2):await A.click('[data-pyb=adel][data-i="'+str(await A.evaluate("window.__pb.PB.ed.allow.length-1"))+'"]')
                    await A.click('.pbqa [data-v="직책수당"]')
                    await A.fill('#pbYm',ym);await A.screenshot(path=os.path.join(HERE,'shot178_base.png'),full_page=True)
                    await A.click('[data-pyb=save]');await A.wait_for_selector('#cfmOk',timeout=5000);await A.click('#cfmOk');await A.wait_for_timeout(1500)
                    _,j,_=call('GET','pay/emp?uid='+P['id'],None,ck);top=(j.get('rows') or [{}])[0]
                    chk(top.get('ym')==ym and top['data']['base']==3500000 and any(a['nm']=='직책수당' and a.get('ord')==1 for a in top['data']['allow']),'PC: 기본급 · 직책수당(통상임금) 저장 → 서버 이력 맨 위',top)
                    await A.click('#pySide [data-v=cfg]');await A.wait_for_selector('#pc_wage_ot',timeout=15000);await A.fill('#pc_wage_ot','1.4');await A.click('[data-pyb=csave]');m=await A.inner_text('#pcM')
                    chk('법정 최소' in m,'PC: 급여 설정 — 연장 배율 1.4는 화면에서 막음',m)
                    await A.fill('#pc_wage_ot','1.6');await A.click('[data-pyb=csave]');await A.wait_for_selector('#cfmOk',timeout=5000);await A.click('#cfmOk');await A.wait_for_timeout(1500)
                    _,g,_=call('GET','pay/cfg',None,ck);chk(g['wage']['ot']==1.6,'PC: 급여 설정 저장(연장 1.6)',g['wage']);await A.screenshot(path=os.path.join(HERE,'shot178_cfg.png'),full_page=True)
                    await A.fill('#pcj_wage_ot','1.2');await A.click('[data-pyb=cjsave]');m=await A.inner_text('#pcjM');chk('법정 최소' in m,'PC: 일본 설정 — 시간외 1.2는 막음',m);await A.fill('#pcj_wage_ot','1.25')
                    t=await A.inner_text('#pyMain');chk('후생연금(厚生年金)' in t and '아이 · 육아 지원금' in t,'PC: 일본 급여 규칙 · 요율 표',t[-300:])
                    await A.click('[data-pyb=cdef]');await A.click('[data-pyb=csave]');await A.wait_for_selector('#cfmOk',timeout=5000);await A.click('#cfmOk');await A.wait_for_timeout(1200);_,g,_=call('GET','pay/cfg',None,ck);chk(g['wage']['ot']==1.5 and not g['set'],'PC: 기본값으로 되돌림',g['set'])
                    await A.click('#pySide [data-v=list]');await A.wait_for_selector('#pyMain .gwrow',timeout=15000);t=await A.inner_text('#pyMain .gwrow');chk('엔' in t,'PC: 급여 작업 목록 — 원화 · 엔화 합계 따로',t)
                    await A.click('#pyMain .gwrb');await A.wait_for_selector('.pytbl',timeout=15000);t=await A.inner_text('.pysub') if await A.query_selector('.pysub') else '';chk('엔' in t and '원' in t,'PC: 본부별 소계 — 원 · 엔 따로(W527-02)',t[:200]);await A.fill('#pyQ','노준혁');await A.wait_for_timeout(400);await A.click('.pytbl [data-py=slip]');await A.wait_for_selector('.myslip',timeout=5000);t=await A.inner_text('.myslip')
                    chk('후생연금(厚生年金)' in t and '원천소득세(源泉所得税)' in t and '엔' in t and '국민연금' not in t,'PC: 일본 직원 명세 — 일본 공제 항목 · 엔',t[:300]);await A.screenshot(path=os.path.join(HERE,'shot178_jpslip.png'));await A.click('.myslip [data-pyx=x]')
                    await A.evaluate("(()=>{const P=window.__py.PY;P.cur.can.edit=1;window.__py.pySlip(P.cur.slips.find(s=>s.res&&s.res.cur==='JPY').uid);})()");await A.wait_for_selector('.myslip [data-pyx=add]',timeout=5000);await A.click('.pyadj[data-k=extra] [data-pyx=add]')
                    ph=await A.evaluate("[...document.querySelectorAll('.pyadj[data-k=extra] [data-a]')].pop().placeholder");await A.evaluate("(()=>{const r=[...document.querySelectorAll('.pyadj[data-k=extra] .pyl')].pop();r.querySelector('[data-n]').value='보정';r.querySelector('[data-a]').value='500원';})()")
                    await A.click('.myslip [data-pyx=save]');await A.wait_for_timeout(300);sm0=await A.inner_text('#pySm');await A.evaluate("(()=>{const r=[...document.querySelectorAll('.pyadj[data-k=extra] .pyl')].pop();r.querySelector('[data-a]').value='1,0,0엔';})()")
                    await A.click('.myslip [data-pyx=save]');await A.wait_for_timeout(300);sm1=await A.inner_text('#pySm');chk('세 자리마다' in sm1,'PC: 명세 금액 「1,0,0엔」은 거절(W530-02)',sm1);await A.evaluate("(()=>{const r=[...document.querySelectorAll('.pyadj[data-k=extra] .pyl')].pop();r.querySelector('[data-a]').value='500원';})()")
                    await A.click('.myslip [data-pyx=save]');await A.wait_for_timeout(300);sm=await A.inner_text('#pySm');chk(ph=='금액(엔)' and '엔 단위' in sm,'PC: 일본 명세 줄 추가 — 「금액(엔)」 · 「500원」은 거절(W529-06)',[ph,sm]);await A.click('.myslip [data-pyx=x]')
                else:
                    cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 급여 기준 가로 스크롤 없음')
                    wr=await A.evaluate("[...document.querySelectorAll('#pbCard button, #pbCard .nw, .pbpv b')].filter(e=>e.getClientRects().length>1).length");chk(wr==0,f'{dv}: 단추 · 금액 · 날짜 줄바꿈 없음',wr)
                    await A.screenshot(path=os.path.join(HERE,'shot178_ph.png'),full_page=True)
                    await A.click('#pySide [data-v=cfg]');await A.wait_for_selector('#pc_wage_ot',timeout=15000);cl=await A.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth");chk(cl,f'{dv}: 급여 설정 가로 스크롤 없음')
                await cx.close()
            await b.close()
        chk(not E,'화면 오류 없음',E[:3])
    finally:srv.kill()
    print('\n== shot178:',('모두 통과' if not bad else f'FAIL {bad}'))
asyncio.run(main())
