# SkyDesk Revenue 영어 화면 검사(v0.10.0, CSV v0.10.4): ?lang=en 으로 단계별 번역 범위의 화면을 열어
#  ① 가로 넘침 · NaN · 잘린 글자 · 제목(ui_test.py와 같은 기준) ② 번역 범위 안에 한국어가 남지 않았는지 ③ 한국어 ↔ English 전환
import asyncio,os,re,sys,json
from playwright.async_api import async_playwright
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_async()   # 고정 대기 앞에 저장 확정을 기다림(R45-07)
HERE=os.path.dirname(os.path.abspath(__file__));ASOF=os.environ.get('ASOF','2026-12-05')
SRC=open(os.path.join(HERE,'ui_test.py'),encoding='utf-8').read()
CHK=re.search(r'^CHK=("""[\s\S]*?""")',SRC,re.M).group(1);CHK=eval(CHK)
BASE='file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))+'?asof='+ASOF
PAGES=os.environ.get('EN_PAGES','dash,todo,cal,ru-mst,dsr-apv,sale-void,st-acm,st-cb,st-rej,ac-brk,ru-hol,st-pro,st-cgo,ac-mlg,ac-gv,in-err,in-stat,in-up,in-feed,dsr-stat,dsr-chk,dsr-diff,dsr-bank,tx,sale-dsr,sale-chan,sale-rf,sale-cg,fl-day,fl-route,fl-ns,ru-areq,ru-auth,au-new,au-adm,au-int,au-end,au-wv,au-auth,au-fix,st-rec,st-bsp,st-ent,st-batch,st-age,st-ich,st-tax,ac-un,ac-rev,ac-gl,close,ac-ver,rp-chart,rp-region,rp-tax,rp-cc,ru-route,ru-fee,ru-fx,ru-oal,ru-ag,ru-cc,ad-user,ad-role,ad-menu,ad-chk,ad-log,sy-log,sy-if,doc/36,doc/8522,help').split(',')        # 1 · 2단계: 메뉴 · 대시보드 · 업무함 · 각 업무 화면 · 거래 상세(도움말은 3단계)
HAN="""(sel=>{const out=[];const w=document.createTreeWalker(document.querySelector(sel),NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){if(/[가-힣]/.test(x.nodeValue)&&!x.parentNode.closest('[data-noi18n],textarea'))out.push(x.nodeValue.trim().slice(0,60));}return out;})"""
async def main():
    bad=[];E=[]
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for name,vw in [('pc',{'width':1440,'height':900}),('mo',{'width':390,'height':844})]:
            cx=await b.new_context(viewport=vw,device_scale_factor=1 if name=='pc' else 2);pg=await cx.new_page();pg.on('pageerror',lambda e:E.append(str(e)))
            await pg.goto(BASE+'&lang=en');await pg.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=60000)
            if await pg.evaluate("document.documentElement.lang")!='en':bad.append(name+' lang 속성')
            for h in PAGES:
                await pg.evaluate(f"location.hash='#/{h}'");await pg.wait_for_timeout(500)
                r=await pg.evaluate(CHK)
                if r['sw']>r['cw']+1:bad.append(f"{name} {h} 가로 넘침 {r['sw']}>{r['cw']} {r['over']}")
                if r['nan']:bad.append(f'{name} {h} NaN/undefined')
                if r['cut']:bad.append(f"{name} {h} 잘린 글자 {r['cut']}")
                if not r['h1']:bad.append(f'{name} {h} 제목 없음')
                for sel in ['header.top','#mnav','#pg','footer.foot']:
                    left=await pg.evaluate(HAN+f"('{sel}')")
                    if left:bad.append(f'{name} {h} {sel} 한국어 남음 {left[:5]}')
            # 금액 줄임 표기(₩B · ₩M)의 끝자리 0 · 사용자 입력(첨부 파일명)은 원문 유지(v0.10.3)
            if name=='pc':
                cases={'1,000억 원':'₩100B','1,200억 원':'₩120B','2,000억 원':'₩200B','−1,000억 원':'−₩100B','12.3억 원':'₩1.23B','150억 원':'₩15B','4,850만 원':'₩48.5M','100만 원':'₩1M','1,000만 원':'₩10M'}
                for k,v in cases.items():
                    got=await pg.evaluate(f"UI.tr({json.dumps(k)})")
                    if got!=v:bad.append(f'금액 표기 {k} → {got} (기대 {v})')
                await pg.evaluate("document.querySelector('#pg').insertAdjacentHTML('beforeend','<p id=\"attT\">'+UI.attChips([{id:'x',nm:'수입관리팀.pdf',type:'application/pdf'}])+'</p>')");await pg.wait_for_timeout(200)
                t=await pg.evaluate("document.getElementById('attT').innerText")
                if '수입관리팀.pdf' not in t:bad.append('첨부 파일명 원문 유지 '+t)
                # 시연 경로(v0.11.0): 안내 상자에 한국어가 남지 않음
                await pg.evaluate("location.hash='#/dash'");await pg.wait_for_timeout(400)
                await pg.click('[data-act=tourStart]');await pg.wait_for_timeout(500)
                for ix in range(8):
                    left=await pg.evaluate(HAN+"('#tour')")
                    if left:bad.append(f'시연 {ix+1} 한국어 남음 {left[:3]}')
                    if ix<7:await pg.click('#tour [data-act=tourGo][data-d="1"]');await pg.wait_for_timeout(450)
                await pg.click('#tour .tour-b [data-act=tourEnd] >> nth=-1');await pg.wait_for_timeout(400)
                # v0.11.1: 다른 화면 안내 · 잠금 단계 안내 · 시작 계정 잠금 뒤 마침 알림도 영어
                K0=await pg.evaluate("localStorage.getItem('sdr-state-v5')")
                await pg.click('[data-act=tourStart]');await pg.wait_for_timeout(400)
                for _ in range(2):await pg.click('#tour [data-act=tourGo][data-d="1"]');await pg.wait_for_timeout(400)
                await pg.evaluate("location.hash='#/dash'");await pg.wait_for_timeout(400)
                left=await pg.evaluate(HAN+"('#tour')")
                if left or not await pg.evaluate("!!document.querySelector('#tour .tour-x')"):bad.append(f'시연 다른 화면 안내 {left[:3]}')
                await pg.evaluate("(()=>{const c=UI.A.S.cfg,id='m'+RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT');c.us[id]=Object.assign({},c.us[id]||{},{st:'lock'});c.us.u1=Object.assign({},c.us.u1||{},{st:'lock'});UI.syncUsers();UI.saveS();})()")
                await pg.click('#tour [data-act=tourGo][data-d="-1"]');await pg.wait_for_timeout(400)
                left=await pg.evaluate(HAN+"('#tour')")
                if left or not await pg.evaluate("!!document.querySelector('#tour .tour-x[role=alert]')"):bad.append(f'시연 잠금 단계 안내 {left[:3]}')
                await pg.evaluate("UI.ACT.tourEnd()");await pg.wait_for_timeout(400)
                left=await pg.evaluate(HAN+"('#toast')")
                if left:bad.append(f'시연 마침 알림 {left[:3]}')
                await pg.evaluate("async a=>{localStorage.setItem('sdr-state-v5',a);(UI.sdb&&await UI.sdb.put(a));sessionStorage.removeItem('sdr-tour');}",K0)
                await pg.reload();await pg.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=30000);await pg.wait_for_timeout(300)
                # v0.11.2: 판매 보고의 「저장하지 않은 작성 내용」 안내 · 충돌 알림도 영어
                r=await pg.evaluate("""(()=>{const ag=RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT'),o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.ag===ag&&x.st==='none'&&x.cashL>0)[0];if(!o)return null;
                  UI.A.dsrKeep[UI.kk(o.key,'w'+ag)]={cash:String(o.cashL/RV.MINU(o.cur)),dep:'',depDay:'2026-12-01',why:'',memo:'',att:[{k:'bank',nm:'a.pdf',id:'fx',type:'application/pdf'}]};UI.ACT.setMe({id:'w'+ag});location.hash='#/dsr/'+o.key.replace('|','-');return o.key;})()""")
                await pg.wait_for_timeout(600)
                if not r:bad.append('작성 내용 보관 시험 보고 없음')
                else:
                    left=await pg.evaluate(HAN+"('#dsrKeep')")
                    if left:bad.append(f'작성 내용 보관 안내 {left[:3]}')
                    await pg.evaluate("UI.A.dsrEdit&&(UI.A.dsrEdit.base='x')");await pg.fill('#dsrF input[name=memo]','note');await pg.click('#dsrF button[value=save]');await pg.wait_for_timeout(500)
                    left=await pg.evaluate(HAN+"('#toast')")
                    if left:bad.append(f'충돌 알림 {left[:3]}')
                    # v0.11.3: 보관한 의견 상자 · 없는 첨부 안내
                    await pg.evaluate(f"(()=>{{UI.A.dsrNote[UI.kk('{r}')]={{f:'V',act:'return',m:'note',why:'x',t:1,rs:UI.rg()||''}};UI.A.dsrKeep[UI.kk('{r}')]={{cash:'',dep:'',depDay:'2026-12-01',why:'',memo:'',att:[{{k:'bank',nm:'gone.pdf',id:'fGONE',type:'application/pdf'}}],t:1,rs:UI.rg()||''}};UI.render();}})()")
                    await pg.wait_for_timeout(400)
                    left=await pg.evaluate(HAN+"('#dsrNote')")
                    if left:bad.append(f'보관 의견 상자 {left[:3]}')
                    await pg.click('[data-act=dsrKeepUse]');await pg.wait_for_timeout(600)
                    left=await pg.evaluate(HAN+"('#dsrF')")+await pg.evaluate(HAN+"('#toast')")
                    if left:bad.append(f'없는 첨부 안내 {left[:3]}')
                # v0.11.3: 판매 부서 사용자(판매 담당 · 지점장)와 심사 담당으로 판매 보고 문서 · 목록 · 결재 화면 — 한국어 없음
                await pg.evaluate("UI.A.dsrKeep={};UI.A.dsrNote={};UI.A.dsrEdit=null")
                ag=await pg.evaluate("RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT')")
                ks=await pg.evaluate(f"(()=>{{const out=[],seen={{}};for(let d=UI.A.D.T-30;d<=UI.A.D.T;d++){{const o=UI.A.L.dsr({ag},d);if(o&&!seen[o.st]){{seen[o.st]=1;out.push(o.key);}}}}return out;}})()")
                for u,extra in [('w'+str(ag),'dsr-my'),('m'+str(ag),'dsr-apv'),('u2','dsr-chk')]:
                    await pg.evaluate(f"UI.ACT.setMe({{id:'{u}'}})");await pg.wait_for_timeout(300)
                    for h in [extra]+['dsr/'+k.replace('|','-') for k in ks]:
                        await pg.evaluate(f"location.hash='#/{h}'");await pg.wait_for_timeout(350)
                        left=await pg.evaluate(HAN+"('#pg')")
                        if left:bad.append(f'판매 보고 {u} {h} {left[:3]}')
                # v0.11.4(GPT 18차 R18-01): 판매 담당 · 지점장 · 심사 담당으로 목록과 7개 상태(미작성 · 작성 중 · 상신 · 접수 · 승인 · 반려 · 실적 없음) 문서 — 한국어 없음
                PREP=r"""(V=>{const ag=RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT'),D=UI.A.D;
 const L=()=>UI.A.L,od=d=>L().dsr(ag,d);const days=[];for(let d=D.T-60;d<=D.T;d++){const o=od(d);if(o)days.push(d);}
 const act=(d,a,o2)=>{const o=od(d);UI.act('t',S=>RV.dsrAct(D,S,L(),o.key,a,o2));};
 const sub=d=>{const o=od(d);act(d,'submit',{rep:{cash:o.cashL,dep:o.cashL,depDay:Math.min(D.T,o.due),why:'',memo:''},att:[{k:'bank',seed:1,nm:'s'}],u:'w'+ag,hm:'09:00'});};
 const by=st=>days.filter(d=>od(d).st===st);
 if(V===2){const n=by('none');if(n[0])act(n[0],'save',{rep:{cash:od(n[0]).cashL,dep:null,depDay:D.T,why:'',memo:''},att:[]});if(n[1]){sub(n[1]);act(n[1],'reject',{u:'m'+ag,hm:'10:00',m:'x'});}}
 else if(V===0){const sb=by('sub');if(sb[0])act(sb[0],'approve',{u:'m'+ag,hm:'10:00'});if(sb[1])act(sb[1],'reject',{u:'m'+ag,hm:'10:00',m:'x'});}
 else{const n=by('none');if(n[0])sub(n[0]);if(n[1]){sub(n[1]);act(n[1],'approve',{u:'m'+ag,hm:'10:00'});act(n[1],'return',{u:'u2',hm:'11:00',m:'x'});}
   const sb=by('sub').filter(d=>d!==n[0]);if(sb[0])act(sb[0],'approve',{u:'m'+ag,hm:'10:00'});}
 const out={};for(const d of days){const st=od(d).st;(out[st]=out[st]||[]).push(od(d).key);}
 for(const k in out)out[k]=out[k].slice(0,2);return {ag,out,n:0,st:''};})"""
                seen=set()
                for V in (2,1,0):
                    await pg.evaluate("async a=>{localStorage.setItem('sdr-state-v5',a);(UI.sdb&&await UI.sdb.put(a));sessionStorage.clear();location.hash='#/dash';}",K0);await pg.reload();await pg.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=30000)
                    r=await pg.evaluate(PREP+'('+str(V)+')');seen|=set(r['out'].keys());ks=[k for v in r['out'].values() for k in v];ag=r['ag']
                    for u,lst in [('w'+str(ag),['dsr-my']),('m'+str(ag),['dsr-apv','dsr-my']),('u2',['dsr-stat','dsr-chk','dsr-diff','dsr-bank','todo','dash'])]:
                        await pg.evaluate(f"UI.ACT.setMe({{id:'{u}'}})");await pg.wait_for_timeout(300)
                        for h in lst+['dsr/'+k.replace('|','-') for k in ks]:
                            if not h.startswith('dsr/') and not await pg.evaluate(f"UI.canSee('{h}')"):continue
                            await pg.evaluate(f"location.hash='#/{h}'");await pg.wait_for_timeout(300)
                            left=await pg.evaluate(HAN+"('#pg')")
                            if left:bad.append(f'판매 보고 V{V} {u} {h} {left[:3]}')
                if seen!={'none','draft','sub','rcv','ok','ret','nil'}:bad.append('판매 보고 7개 상태 미확보 '+','.join(sorted(seen)))
                await pg.evaluate("async a=>{localStorage.setItem('sdr-state-v5',a);(UI.sdb&&await UI.sdb.put(a));sessionStorage.clear();location.hash='#/dash';}",K0)
                await pg.reload();await pg.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=30000);await pg.wait_for_timeout(300)
                # CSV 내려받기(v0.10.4): 파일 이름 · 머리행 · 글자 칸이 영어, 숫자 칸은 그대로
                await pg.evaluate("""(()=>{window.__dl=[];const B=window.Blob;window.Blob=function(p,o){try{if(o&&/csv/.test(o.type||''))window.__dl.push(p.join(''));}catch(e){}return new B(p,o);};const c=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__dl.push('#NAME '+this.download);return;}return c.call(this);};})()""")
                for h,pre,btn in [('ac-gl',None,'glCsv'),('sale-rf',None,'gridCsv'),('in-stat',None,'sampleCsv'),('st-bsp','bspGenUp','gridCsv')]:
                    await pg.evaluate(f"location.hash='#/{h}'");await pg.wait_for_timeout(500)
                    if pre:await pg.click(f'[data-act={pre}]');await pg.wait_for_timeout(2500)
                    await pg.evaluate("window.__dl=[]");await pg.click(f'#pg [data-act={btn}]');await pg.wait_for_timeout(400)
                    d=await pg.evaluate("window.__dl");nm=[x for x in d if x.startswith('#NAME')];body=[x for x in d if not x.startswith('#NAME')]
                    if not nm or not body:bad.append(f'CSV {h} 내려받기 없음');continue
                    hl=[l for l in body[0].split('\n') if re.search('[가-힣]',l)]
                    if re.search('[가-힣]',nm[0]) or hl:bad.append(f'CSV {h} 한국어 남음 {nm[0]} {hl[:2]}')
                    if len(body[0].split('\n'))<3:bad.append(f'CSV {h} 행 부족')
                await pg.evaluate("location.hash='#/st-bsp'");await pg.wait_for_timeout(400)
                if await pg.evaluate("!!document.querySelector('[data-act=bspDel]')"):await pg.click('[data-act=bspDel]');await pg.wait_for_timeout(400)
            # 전환: English → 한국어 → English
            await pg.click('header.top .lang');await pg.wait_for_function("window.UI&&UI.A&&UI.A.D&&document.querySelector('#pg h1')",timeout=60000)
            if await pg.evaluate("document.documentElement.lang")!='ko' or not await pg.evaluate("/[가-힣]/.test(document.querySelector('#mnav').innerText)"):bad.append(name+' 한국어 전환')
            await pg.click('header.top .lang');await pg.wait_for_function("window.UI&&UI.A&&UI.A.D&&document.querySelector('#pg h1')",timeout=60000)
            if await pg.evaluate("document.documentElement.lang")!='en':bad.append(name+' English 전환')
            await cx.close()
        await b.close()
    print('errors',E);print('bad',json.dumps(bad,ensure_ascii=False,indent=1));print('PASS' if not bad and not E else 'FAIL')
asyncio.run(main())
