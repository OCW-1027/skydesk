# 3.50.1 + 단추 글자 줄바꿈 · 위 칸에 붙은 단추(간격 6px 미만) · 가로 넘침 점검(사장님 12/14 「인사 카드 저장이 너무 붙어 있음」)
# 3.47.1 날짜 · 기간 · 시각 범위 줄바꿈 점검 — 그룹웨어 · 인사 · 교육 · 승무원 · 결재 문서 · 교육대장 인쇄(PC · 휴대폰). 줄바꿈된 날짜가 있으면 종료 코드 1
# 3.47.0 운항 · 승무원 스케줄 — 스케줄 보드 · 빈 자리 · 추천 · 배정 · 공지 · 점검표 · 묶음 등록 · 승무원 본인(내 스케줄 · 수령 확인 · 교대 요청) · 휴대폰
import asyncio,json,os,re,subprocess,time,urllib.request,urllib.parse
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__));PORT=8829;URL=f'http://localhost:{PORT}/'
async def main():
    bad=[];E=[];ERRS=[]
    def err(*a):
        m=' '.join(str(x) for x in a);print('ERR',m);ERRS.append(m)   # W472-13: 못 연 화면은 실패로 셈
    def chk(c,m,x=None):
        print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)[:600]))
        if not c:bad.append(m)
    srv=subprocess.Popen(['node',os.path.join(HERE,'gsrv.mjs')],env=dict(os.environ,PORT=str(PORT)),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    H={'X-G':'1','Origin':f'http://localhost:{PORT}','Content-Type':'application/json'}
    def call(m,pth,body=None,ck=None):
        rq=urllib.request.Request(f'http://localhost:{PORT}/api/g/'+urllib.parse.quote(pth,safe='/?=&%'),method=m,data=json.dumps(body).encode() if body is not None else None,headers=dict(H,**({'Cookie':ck} if ck else {})))
        try:
            with urllib.request.urlopen(rq) as r:return r.status,json.loads(r.read()),r.headers.get('Set-Cookie')
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}'),None
    try:
        st,j,c=call('POST','setup',{'lid':'admin','nm':'오창우','dept':'영업기획팀','pw':'Garrula-2026'});cka=c.split(';')[0];call('POST','admin/seed',{},cka)
        JS="""(tag)=>{const re=/\\d{4}년\\s*\\d{1,2}월\\s*\\d{1,2}일|\\d{4}[-.]\\d{1,2}[-.]\\d{1,2}(?:\\s*~\\s*\\d{1,2}[-.]\\d{1,2})?|\\d{1,2}\\/\\d{1,2}(?:\\s*\\([월화수목금토일]\\))?|\\d{1,2}:\\d{2}\\s*[~–-]\\s*\\d{1,2}:\\d{2}/g,out=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
          while((n=w.nextNode())){const el=n.parentElement;if(!el||!el.offsetParent&&getComputedStyle(el).position!=='fixed')continue;const s=n.nodeValue;let m;re.lastIndex=0;while((m=re.exec(s))){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const R=[...r.getClientRects()].filter(x=>x.width>0);const tops=[...new Set(R.map(x=>Math.round(x.top)))];if(tops.length>1){let p=el,cl=[];for(let i=0;i<4&&p;i++,p=p.parentElement)cl.push((p.tagName.toLowerCase())+(p.className&&typeof p.className==='string'?'.'+p.className.split(' ')[0]:''));out.push({t:m[0],at:cl.join('<')});}}}
          return out;}"""
        LJS="""()=>{const out=[],vis=e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&e.closest('[hidden]')===null;};
          const nm=e=>(e.innerText||e.value||'').trim().replace(/\\s+/g,' ').slice(0,24),where=e=>{const s=e.closest('section,.page,.gwmain,dialog,.modal,[role=dialog]');return (s&&(s.id||s.className||'').toString().slice(0,24))||''};
          for(const b of document.querySelectorAll('button,.btn,a.btn')){if(!vis(b))continue;const t=nm(b);if(!t)continue;
            const blk=[...b.querySelectorAll('*')].some(c=>{const d=getComputedStyle(c).display;return d==='block'||d==='flex'||d==='grid'||d==='table'||d==='list-item';});   /* 카드형 단추(목록 줄)는 여러 줄이 정상 */
            if(!blk){const h0=b.getBoundingClientRect().height,ws=b.style.whiteSpace;b.style.whiteSpace='nowrap';const h1=b.getBoundingClientRect().height;b.style.whiteSpace=ws;if(h0-h1>4)out.push({k:'단추 줄바꿈',t,at:where(b)});}
            if(!b.matches('.btn.pri,.btn.danger,.btn:not(.sm):not(.chip)'))continue;
            let prev=b.previousElementSibling,host=b;while(!prev&&host.parentElement&&getComputedStyle(host.parentElement).display.includes('flex')&&host.parentElement.children.length<=6){host=host.parentElement;prev=host.previousElementSibling;}
            while(prev&&!vis(prev))prev=prev.previousElementSibling;if(!prev||prev.parentElement===b.parentElement&&getComputedStyle(b.parentElement).display.includes('flex'))continue;
            const a=prev.getBoundingClientRect(),r=b.getBoundingClientRect();if(a.right<r.left||a.left>r.right)continue;const g=r.top-a.bottom;
            if(g>=0&&g<6&&!['P','SPAN','LABEL','SMALL'].includes(prev.tagName))out.push({k:'붙은 단추('+Math.round(g)+'px)',t,at:where(b)+' ← '+(prev.className||prev.tagName).toString().slice(0,20)});}
          if(document.documentElement.scrollWidth>innerWidth+1)out.push({k:'가로 넘침',t:document.documentElement.scrollWidth+'>'+innerWidth,at:''});
          /* 3.51.5(사장님 12/15 승무원 명부 「수정」 단추가 오른쪽에서 잘림): 화면 밖으로 나가 잘린 요소 — 부모는 화면 안인데 자기는 오른쪽으로 넘침 */
          const W=innerWidth;let k=0;for(const e of document.querySelectorAll('section.page:not([hidden]) *, dialog[open] *, .mgdlg:not([hidden]) *')){if(k>=6)break;const r=e.getBoundingClientRect();if(r.width<4||r.height<4||r.left>=W)continue;const pr=e.parentElement&&e.parentElement.getBoundingClientRect();
            const scr=x=>{for(let a=x.parentElement;a&&a!==document.body;a=a.parentElement){const ox=getComputedStyle(a).overflowX;if(ox==='auto'||ox==='scroll')return true;}return false;};   /* 가로 이동 상자 안(의도된 가로 이동)은 제외 */
            if(r.right>W+2&&pr&&pr.right<=W+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('.gantt,.bc,canvas,svg')&&!scr(e)){k++;out.push({k:'잘림',t:(e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' '+nm(e)).slice(0,40),at:where(e)+' '+Math.round(r.right)+'>'+W});}}
          return out;}"""
        RES={};LAY={}
        async def scan(pg,tag):
            r=await pg.evaluate(JS,tag);u={}
            for x in r:u.setdefault(x['at'],x['t'])
            RES[tag]=u;l=await pg.evaluate(LJS);lu={}
            for x in l:lu.setdefault(x['k']+' '+x['t'],x['at'])
            LAY[tag]=lu
            if lu:print('## 배치',tag,json.dumps(lu,ensure_ascii=False)[:900])
            print('##',tag,await pg.evaluate("document.body.innerText.match(/\\d{4}-\\d{2}-\\d{2}/g)?.length||0"),len(r),json.dumps(u,ensure_ascii=False)[:900])
        async with async_playwright() as p:
            b=await p.chromium.launch()
            async def jc(pg,sel,i=0):
                ok=await pg.evaluate('([s,i])=>{const e=document.querySelectorAll(s)[i];if(!e)return 0;e.click();return 1}',[sel,i])
                if not ok: raise Exception('없음 '+sel)
            async def open_as(ck,w,h,page):
                cx=await b.new_context(viewport={'width':w,'height':h});await cx.add_init_script('window.__SD_NOLOGIN__=true')
                await cx.add_cookies([{'name':'gs','value':ck.split('=',1)[1],'domain':'localhost','path':'/api/g','httpOnly':True,'secure':True}])
                pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)));pg.on('dialog',lambda d:asyncio.ensure_future(d.dismiss()));await pg.route(re.compile(r'https://.*'),lambda r:r.abort());await pg.goto(URL)
                await pg.wait_for_function("window.__g&&window.__g.GS.on&&window.__aclK",timeout=180000);await pg.evaluate(f"go('{page}')");await pg.wait_for_timeout(1200);return pg
            for w,h,dv in ((1440,900,'PC'),(390,844,'폰')):
                A=await open_as(cka,w,h,'todo');await A.wait_for_timeout(2500);await scan(A,dv+' 홈')
                for pgk,sel,clk in [('my',None,None),('att',None,None),('trn',None,None),('cert',None,None),('hrm',None,None),('pay',None,None),('wk','.gwrow',None),('bd',None,None),('sv',None,None),('ct',None,None),('rs',None,None),('crw',None,None),('gd',None,None)]:
                    try:
                        await A.evaluate(f"go('{pgk}')");await A.wait_for_timeout(2500);await scan(A,dv+' '+pgk)
                    except Exception as e: err(pgk,str(e)[:100])
                # 개인 교육대장 · 교육 대장 과정 · 승무원 근무 묶음 상세 · 결재 문서
                try:
                    await A.evaluate("go('trn')");await A.wait_for_timeout(1500);await jc(A,'#tnSide [data-v="pc"]');await A.wait_for_selector('.tnpaper',timeout=15000);await scan(A,dv+' 개인 교육대장')
                    await jc(A,'#tnSide [data-v="lg"]');await A.wait_for_selector('.tnlink',timeout=15000);await A.click('.tnlink');await A.wait_for_timeout(1500);await scan(A,dv+' 대장 과정')
                except Exception as e: err('trn',str(e)[:100])
                try:
                    await A.evaluate("go('trn')");await A.wait_for_timeout(1500);await jc(A,'#tnSide [data-v="lg"]');await A.wait_for_timeout(1500)
                    if await A.query_selector('#tnBar [data-tn="course"][data-v=""]'):await A.click('#tnBar [data-tn="course"][data-v=""]')
                    await A.wait_for_selector('#tnPq');await A.fill('#tnPq','탁');await A.wait_for_timeout(300);await A.click('.tnfind [data-tn="pc"]');await A.wait_for_selector('.tnpaper',timeout=15000);await scan(A,dv+' 개인 교육대장(가상 직원)')
                    await A.click('[data-tn="pprint"]');await A.wait_for_timeout(800);await scan(A,dv+' 교육대장 인쇄 미리보기');await A.click('#tnPrX')
                except Exception as e: err('trn2',str(e)[:100])
                try:
                    await A.evaluate("go('crw')");await A.wait_for_timeout(2000);await jc(A,'#cwSide [data-v="mo"]');await A.wait_for_selector('.cwbudget',timeout=15000);await scan(A,dv+' 월간 편성');await jc(A,'#cwSide [data-v="lm"]');await A.wait_for_selector('.cwlm',timeout=15000);await scan(A,dv+' 지난달 스케줄');await jc(A,'#cwSide [data-v="lg"]');await A.wait_for_timeout(2000);await scan(A,dv+' 수정 이력');await jc(A,'#cwSide [data-v="pb"]');await A.wait_for_selector('.cwboard',timeout=15000);await scan(A,dv+' 확정 스케줄');await jc(A,'#cwSide [data-v="pl"]');await A.wait_for_selector('.cwpr',timeout=15000);await scan(A,dv+' 근무 묶음');await A.click('.cwpr');await A.wait_for_selector('.cwposs');await scan(A,dv+' 묶음 상세')
                except Exception as e: err('crw',str(e)[:100])
                try:   # 3.51.5: 승무원 스케줄 모든 하위 메뉴(명부 · 페어링 · 규정 점검 …)
                    await A.evaluate("go('crw')");await A.wait_for_timeout(2000)
                    for v in await A.evaluate("[...document.querySelectorAll('#cwSide [data-v]')].map(e=>e.dataset.v)"):
                        await jc(A,f'#cwSide [data-v="{v}"]');await A.wait_for_timeout(2200);await scan(A,dv+' 승무원 '+v)
                except Exception as e: err('crw all',str(e)[:100])
                try:   # W515-01 ~ 05: 권한 관리 시스템별(추가 권한 표의 수정 · 삭제 단추)
                    await A.evaluate("go('acl')");await A.wait_for_timeout(2500)
                    for v in await A.evaluate("[...new Set([...document.querySelectorAll('[data-ac=\"sys\"]')].map(e=>e.dataset.v))]"):
                        await jc(A,f'[data-ac="sys"][data-v="{v}"]');await A.wait_for_timeout(1500);await scan(A,dv+' 권한 '+v)
                except Exception as e: err('acl',str(e)[:100])
                try:   # W515-06: 메신저 조직도 → 내 계정 · 연락처
                    await A.evaluate("go('msg')");await A.wait_for_timeout(2500);await jc(A,'#mgBox [data-act="org"]');await A.wait_for_selector('#gMo',state='attached',timeout=15000);await A.wait_for_timeout(800);await scan(A,dv+' 메신저 조직도');await A.keyboard.press('Escape');await A.wait_for_timeout(500);await A.evaluate("(()=>{const d=document.getElementById('mgDlg');if(d&&!d.hidden){const x=d.querySelector('[data-x],.mgx,[aria-label=\"닫기\"]');x&&x.click();}})()")   # W516-04: 실제 조직도 단추 · 연락처 칸이 열려야 검사
                except Exception as e: err('msg',str(e)[:100])
                try:
                    for bx in ('reg','done','mine','apv'):
                        await A.evaluate("go('wk')");await A.wait_for_timeout(1500);await jc(A,f'#gwSide [data-box="{bx}"]');await A.wait_for_timeout(2000);rows=await A.query_selector_all('section.page:not([hidden]) [data-gw="doc"]')
                        print('box',bx,len(rows))
                        if bx=='apv' and not rows: err('wk: 결재 문서가 하나도 없음')
                        if rows: await rows[0].click();await A.wait_for_timeout(2500);await scan(A,dv+' 결재 문서 '+bx);break
                except Exception as e: err('wk',str(e)[:100])
                try:
                    await A.evaluate("go('ct')");await A.wait_for_timeout(2000);o=await A.query_selector('section.page:not([hidden]) .gwrow [data-ct], section.page:not([hidden]) .gwrow button')
                    if o: await o.evaluate('e=>e.click()');await A.wait_for_timeout(2000);await scan(A,dv+' 계약 상세')
                    else: err('ct: 열 계약 없음')
                except Exception as e: err('ct',str(e)[:100])
                try:   # 제증명: 가상 신청 발급 → 증명서 열기 → 인쇄 미리보기
                    call('POST','cert/co',{'co_nm':'벨라에어 주식회사','co_ceo':'대표','co_addr':'서울특별시 강서구 하늘길 1','co_tel':'02-000-0000'},cka)
                    me=call('GET','me',None,cka)[1];uid=(me.get('me') or me).get('id');print('emp',call('POST','hr/emp',{'uid':uid,'eno':'V0001','join_d':'2015-04-01'},cka)[:2])
                    st,j,_=call('POST','cert',{'kind':'emp','purpose':'은행 제출용 줄바꿈 점검','sub':'은행'},cka);print('cert req',st,j)
                    st,j,_=call('GET','cert/todo',None,cka)
                    for x in (j.get('rows') or j.get('todo') or [])[:2]: print('cert ok',call('POST',f"cert/{x['id']}/ok",{},cka)[:2])
                    await A.evaluate("go('cert')");await A.wait_for_timeout(1500);found=False
                    nbx=len(await A.query_selector_all('section.page:not([hidden]) [data-ce="box"]'))
                    for bi in range(nbx):
                        await jc(A,'section.page:not([hidden]) [data-ce="box"]',bi);await A.wait_for_timeout(1200);o=await A.query_selector('section.page:not([hidden]) [data-ce="open"]')
                        if o: await jc(A,'section.page:not([hidden]) [data-ce="open"]');await A.wait_for_timeout(1500);found=True;break
                    if found:
                        await scan(A,dv+' 증명서');pr=await A.query_selector('[data-ce="print"]')
                        if not pr: err('cert: 인쇄 단추 없음')
                        if pr:   # W473-11: 인쇄 창을 닫지 않게 한 후 인쇄 영역 안에서 측정 · 날짜 수 확인
                            await A.evaluate("window.print=()=>{};window.__st=window.setTimeout;window.setTimeout=(f,t)=>t===1500?0:window.__st(f,t)");await pr.evaluate('e=>e.click()');await A.wait_for_timeout(500);await A.emulate_media(media='print')
                            nd=await A.evaluate("(()=>{const w=document.getElementById('wkPrn');return w&&!w.hidden&&w.offsetParent!==null?(w.innerText.match(/\\d{4}년\\s*\\d{1,2}월\\s*\\d{1,2}일/g)||[]).length:-1})()")
                            if nd<2: err('cert: 인쇄 영역의 날짜 '+str(nd)+'개')
                            await scan(A,dv+' 증명서 인쇄');await A.emulate_media(media='screen');await A.evaluate("window.setTimeout=window.__st");await A.evaluate("document.body.classList.remove('wkprinting');const w=document.getElementById('wkPrn');if(w)w.hidden=true")
                    else: err('cert: 열 증명서 없음')
                except Exception as e: err('cert',str(e)[:100])
                try:   # 인사 관리 → 직원 인사 카드
                    await A.evaluate("go('hrm')");await A.wait_for_timeout(2000);await jc(A,'section.page:not([hidden]) [data-hm="sel"]');await A.wait_for_timeout(1800);await scan(A,dv+' 인사 카드')
                except Exception as e: err('hrm card',str(e)[:100])
                for pgk in ('wk','bd','sv','ct','rs','trn','cert','crw','pay'):   # 3.50.1: 등록 · 신청 · 기안 화면(입력 항목 · 저장 단추 간격) — 화면마다 새 창에서
                    try:
                        N=await open_as(cka,w,h,pgk);await N.wait_for_timeout(2000)
                        if await N.evaluate("(()=>{const b=document.querySelector('section.page:not([hidden]) .gwnew, section.page:not([hidden]) [data-v=\"new\"]');if(!b||!b.offsetParent)return 0;b.click();return 1})()"):
                            await N.wait_for_timeout(2000);await scan(N,dv+' '+pgk+' 새로')
                        await N.context.close()
                    except Exception as e: err(pgk+' 새로',str(e)[:100])
                try:
                    await A.evaluate("go('my')");await A.wait_for_timeout(2000);await scan(A,dv+' 내 정보')
                except Exception as e: err('my',str(e)[:100])
            await b.close()
        bad=[k for k,v in RES.items() if v]+['배치 '+k for k,v in LAY.items() if v]+['ERR '+x for x in ERRS];print('\n== scan_datewrap:', '모두 통과' if not bad else 'FAIL '+str(bad))
        if bad: import sys;sys.exit(1)
    finally:
        srv.terminate()
asyncio.run(main())
