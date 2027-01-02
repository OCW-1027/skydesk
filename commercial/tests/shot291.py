"""3.203.0(필수 5) 편성 필요 — 도착지 변경 · 좌석 변경 · 기재 변경 반영: 객실 필요 인원 다시 계산 · 이어지는 편 확인 · 영어. 바차트 편만 바꿔 놓고 실제 서버에 저장. 자료는 shot268이 만든 DB 복사본"""
import asyncio,os,re,shutil,subprocess,time,datetime,sqlite3
from playwright.async_api import async_playwright
PORT=8991;U=f'http://localhost:{PORT}/';DB='/tmp/s291.db';SH=os.environ.get('SHOT','/tmp/k');bad=0
def ck(n,c,x=''):
    global bad;print(('ok  ' if c else 'FAIL')+' '+n+(' · '+str(x)[:600] if x!='' and not c else ''));bad+=0 if c else 1
async def main():
    for x in('','-wal','-shm'):
        if os.path.exists(DB+x):os.unlink(DB+x)
        if os.path.exists('/tmp/s268.db'+x):shutil.copy('/tmp/s268.db'+x,DB+x)
    d=sqlite3.connect(DB);d.execute("INSERT OR REPLACE INTO trn_qs(id,nm,u) VALUES('qsE','ETOPS',1)");d.execute("INSERT OR REPLACE INTO trn_qs(id,nm,u) VALUES('qsL','저시정 운항',1)");d.commit();d.close();os.makedirs(SH,exist_ok=True)
    kst=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=9);FIX=datetime.datetime(kst.year,kst.month,kst.day,8,0,tzinfo=datetime.timezone(datetime.timedelta(hours=9)))
    srv=subprocess.Popen(['node','tests/gsrv.mjs'],env=dict(os.environ,PORT=str(PORT),G_DB=DB,SD_COMPANY='vela'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1.5)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch();errs=[]
            async def lg(i,pw='Vela-Demo-77',lang=''):
                cx=await b.new_context(viewport={'width':1400,'height':950});await cx.clock.set_fixed_time(FIX);A=await cx.new_page();A.on('pageerror',lambda e:errs.append(i+': '+str(e)[:200]));await A.route(re.compile(r'https?://(?!localhost)'),lambda r:r.abort())
                async def inj(r):
                    q=await r.fetch();h=await q.text();assert h.count('function floRefresh(){')==1;await r.fulfill(response=q,body=h.replace('function floRefresh(){','window.__ev=s=>eval(s);function floRefresh(){'))
                await A.route(re.compile(r'^'+re.escape(U)+r'(\?.*)?$'),inj);E0=A.evaluate;A.ev=lambda x:E0('s=>__ev(s)',x)
                if lang:await A.add_init_script(f"localStorage.setItem('sdLang','{lang}')")
                await A.goto(U+'?co=vela');await A.wait_for_function("!document.getElementById('login').classList.contains('lgpre')",timeout=180000);await A.fill('#lgId',i);await A.fill('#lgPw',pw);await A.click('#lgGo');await A.wait_for_function("document.getElementById('login').hidden&&window.__g&&window.__g.GS.on",timeout=60000);await A.wait_for_timeout(2500);return A
            SET="""(async(f)=>{window.__ask=[];window.__nt=[];if(!window.__a0){window.__a0=ask;ask=async t=>{window.__ask.push(String(t));return true;};const n0=noticeMsg;noticeMsg=(t,e)=>{window.__nt.push(String(t));return n0(t,e);};window.__bl0=cwBcLegs;}})()"""
            A=await lg('ocw','Garrula-2026');await A.ev("go('crw')");await A.wait_for_timeout(2500);await A.ev(SET)
            # 왕복 2구간 · 객실이 타는 근무(앞으로 3일 후 ~) 세 개
            P=await A.ev("""(async()=>{const T=cwNow(),r=await cwPairs(T+3*cwDy,T+12*cwDy),N={};(r.rows||[]).forEach(p=>{if(p.rot)N[p.rot+p.base]=(N[p.rot+p.base]||0)+1;});const L=(r.rows||[]).filter(p=>!(p.rot&&/\\/\\d+$/.test(p.code))&&(!p.rot||N[p.rot+p.base]===1)&&p.kind==='flt'&&p.st==='open'&&(p.need.CC||0)>0&&p.legs.length===2&&p.legs.every(l=>!l.dh&&l.k)&&p.legs[0].to===p.legs[1].from&&p.acType&&!/^A33/.test(p.acType)&&(p.crew||[]).filter(c=>c.st!=='cancel').length);window.__P=L.slice(0,4);return L.slice(0,4).map(p=>({id:p.id,code:p.code,need:p.need,ty:p.acType,legs:p.legs,n:p.crew.filter(c=>c.st!=='cancel').length}))})()""")
            ck('시험에 쓸 왕복 근무 4개',len(P)==4,len(P));cc=lambda p:(p['need'].get('PUR',0)+p['need'].get('CC',0))
            async def run(p,kind,chg,info,kk=None):   # 바차트 편(cwBcLegs)을 그 페어링의 구간에서 만들고 chg를 덮어씀 → 알림 한 건 → 반영
                return await A.ev("(async()=>{const p=__P.find(x=>x.id==='%s'),C=%s;cwBcLegs=()=>{const o=[];p.legs.forEach((l,i)=>{const c=Object.assign({k:l.k,fn:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,ty:l.ty||p.acType,seats:0,kind:'S'},C[i]||{});o.push(c);});return o;};const l=p.legs[0];CW.al=[{id:'x1',kind:'%s',k:l.k,d:l.dep,info:Object.assign({fn:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,code:p.code,pair:p.id,n:1},%s)}];__ask.length=0;__nt.length=0;const g0=gApi;let body=null,res=null;const closed=[];gApi=async(m,u,b)=>{if(m==='POST'&&u.indexOf('crew/alerts/')===0){closed.push(decodeURIComponent(u.slice(12)));return {ok:true};}const r=await g0(m,u,b);if(m==='POST'&&u==='crew/pairs/'+p.id){body=b;res=r;}return r;};try{await cwAlFix('x1');}finally{gApi=g0;cwBcLegs=__bl0;}const q=(await cwPairs(l.dep-2*cwDy,l.dep+cwDy)).rows.find(x=>x.id===p.id);return {ask:__ask.slice(),nt:__nt.slice(),closed,res,sent:!!body,need:q.need,ty:q.acType,legs:q.legs,crew:q.crew.filter(c=>c.st!=='cancel').length}})()"%(p['id'],chg,kind,info))
            # 1) 좌석만 변경(저장된 좌석 기준이 없는 페어링): 계산값이 더 크면 늘림
            p=P[0];w=cc(p);seats=(w+2)*50-5;r=await run(p,'seat',"[{seats:%d},{seats:%d}]"%(seats,seats),"{st0:189,st:%d,m0:%d,m:%d}"%(seats,w,w+2))
            ck('좌석 반영: 객실 필요 인원이 늘고 좌석이 저장됨 · 배정된 승무원은 그대로',r['res'] and r['res'].get('ok') and r['need'].get('PUR',0)+r['need']['CC']==w+2 and all(l.get('seat')==seats for l in r['legs']) and r['crew']==p['n'] and r['closed']==['x1'] and '다시 확인' not in r['ask'][0],r)
            ck('확인 창에 증감 · 완료 안내에 빈 자리 수',f"객실 필요 인원 {w}명 → {w+2}명" in r['ask'][0] and any('미배정 상태입니다' in t for t in r['nt']),[r['ask'],r['nt']])
            # 2) 다시 줄어든 경우: 저장된 좌석과 비교해 증감만, 배정된 인원보다 적게는 줄이지 않음
            await A.ev("(async()=>{const l=__P[0].legs[0],q=(await cwPairs(l.dep-2*cwDy,l.dep+cwDy)).rows.find(x=>x.id===__P[0].id);__P[0]=q})()")
            r=await run(p,'seat',"[{seats:45},{seats:45}]","{st0:%d,st:45,m0:%d,m:1}"%(seats,w+2));asg=await A.ev("__P[0].crew.filter(c=>c.st!=='cancel'&&['PUR','CC'].includes(c.pos)).length")
            ck('좌석이 줄면 필요 인원을 줄이되 이미 배정된 인원까지만',r['res'] and r['res'].get('ok') and r['need'].get('PUR',0)+r['need']['CC']==max(1,asg,1+p['need'].get('PUR',0)*0) and (asg<=1 or '이미 배정된 인원보다 적게' in r['ask'][0]),[asg,r['need'],r['ask'],r['res']])
            # GPT PR 18: 여러 날 로테이션은 다른 근무의 필요 인원도 함께
            q=await A.ev("""(async()=>{const T=cwNow(),r=await cwPairs(T+2*cwDy,T+14*cwDy),G={};for(const p of r.rows||[])if(p.rot&&p.kind==='flt'&&p.st==='open'&&(p.need.CC||0)>0&&p.legs.every(l=>l.dh||l.k))(G[p.rot+'|'+p.base]=G[p.rot+'|'+p.base]||[]).push(p);const L=Object.values(G).find(a=>a.length>=2);if(!L)return null;const p=L[0];if(!__P.some(x=>x.id===p.id))__P.push(p);window.__RL=L;
              const w=p.need.PUR+p.need.CC,seats=(w+1)*50;const g=()=>L.flatMap(x=>x.legs.map(l=>({k:l.k,fn:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,ty:l.ty||x.acType,seats,kind:'S'})));cwBcLegs=g;const l=p.legs[0];CW.al=[{id:'x1',kind:'seat',k:l.k,d:l.dep,info:{fn:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,code:p.code,pair:p.id,n:1,st0:189,st:seats,m0:w,m:w+1}}];__ask.length=0;const g0=gApi;gApi=async(m,u,b)=>m==='POST'&&u.indexOf('crew/alerts/')===0?{ok:true}:g0(m,u,b);try{await cwAlFix('x1');}finally{gApi=g0;cwBcLegs=__bl0;}
              const r2=await cwPairs(T+cwDy,T+16*cwDy);return {w,n:L.length,ask:__ask.slice(),now:L.map(x=>{const y=r2.rows.find(z=>z.id===x.id);return (y.need.PUR||0)+y.need.CC;}),seat:L.every(x=>r2.rows.find(z=>z.id===x.id).legs.every(l=>l.dh||l.seat===seats))};})()""")
            ck('여러 근무 로테이션: 다른 근무의 객실 필요 인원 · 좌석도 함께 변경 · 확인 창에 안내',q and all(x==q['w']+1 for x in q['now']) and q['seat'] and f"다른 근무 {q['n']-1}개" in q['ask'][0],q)
            # 3) 도착지 변경: 돌아오는 편이 새 공항에서 출발하면 함께 반영
            p=P[1];l=p['legs'];nt='KIX' if l[0]['to']!='KIX' else 'FUK';nk='|'.join(l[1]['k'].split('|')[:2]+[nt])
            r=await run(p,'dest',"[{to:'%s'},{k:'%s',from:'%s'}]"%(nt,nk,nt),"{to0:'%s',to:'%s'}"%(l[0]['to'],nt))
            ck('도착지 반영: 가는 편 도착지와 돌아오는 편 출발지 · 번호표가 함께 변경됨',r['res'] and r['res'].get('ok') and r['legs'][0]['to']==nt and r['legs'][1]['from']==nt and r['legs'][1]['k']==nk and r['need']==p['need'] and r['closed']==['x1'],r)
            # 4) 돌아오는 편이 옛 공항 그대로면 반영하지 않고 안내
            p=P[2];l=p['legs'];nt='KIX' if l[0]['to']!='KIX' else 'FUK';r=await run(p,'dest',"[{to:'%s'}]"%nt,"{to0:'%s',to:'%s'}"%(l[0]['to'],nt))
            ck('이어지는 편이 없으면 저장하지 않고 안내',not r['sent'] and r['legs'][0]['to']==l[0]['to'] and any('자동으로 반영할 수 없습니다' in t for t in r['nt']) and r['closed']==[],r)
            # 5) 기종 묶음이 변경되면: 배정된 운항승무원 자격이 없으면 저장하지 않음 · 배정이 없으면 기재와 객실 필요 인원이 함께 변경됨
            p=P[3];w=cc(p);ty="[{ty:'A333',seats:300},{ty:'A333',seats:300}]";r=await run(p,'type',ty,"{ty0:'%s',ty:'A333',fl:1}"%p['ty'])
            ck('기재 변경: 자격이 없는 승무원이 배정되어 있으면 저장하지 않고 이름과 함께 안내',not (r['res'] or {}).get('ok') and r['ty']==p['ty'] and r['need']==p['need'] and any('배정을 유지할 수 없는' in t for t in r['nt']),r)
            await A.ev("(async()=>{const q=__P[3];for(const c of q.crew.filter(c=>c.st!=='cancel')){await gApi('POST','crew/unassign',{id:c.id});}const l=q.legs[0];window.__left=(await cwPairs(l.dep-2*cwDy,l.dep+cwDy)).rows.find(x=>x.id===q.id);if(window.__left)__P[3]=window.__left;})()")
            left=await A.ev("__P[3].crew.filter(c=>c.st!=='cancel').length")
            if left==0:
                r=await run(p,'type',ty,"{ty0:'%s',ty:'A333',fl:1}"%p['ty']);ck('기재 변경: 기재 · 좌석 · 객실 필요 인원(300석 → 6명)이 함께 변경됨',r['res'] and r['res'].get('ok') and r['ty']=='A333' and r['need'].get('PUR',0)+r['need']['CC']>=6 and all(x.get('seat')==300 for x in r['legs']) and f"객실 필요 인원 {w}명 → " in r['ask'][0],r)
            else:ck('배정 해제',False,left)
            # 목록 표시 · 영어
            async def cards(Q,ko):
                await Q.ev("""(()=>{const T=cwNow()+5*cwDy;CW.view='al';CW.alSt='';CW.alOf='todo';CW.hc=[{id:'h1',uid:'u',nm:'Kim',pair:'p',code:'VL1',pos:'CAP',s:T,e:T+cwH,st:'pub',q:1,why:'자격 없음 · 만료(ETOPS)'}];CW.al=[{id:'a1',kind:'dest',k:'x',d:T,info:{fn:'VL501',from:'ICN',to:'HND',to0:'NRT',dep:T,arr:T+2*cwH,code:'VL501-0106',pair:'p1',n:4}},{id:'a2',kind:'seat',k:'y',d:T,info:{fn:'VL502',from:'ICN',to:'NRT',dep:T,arr:T+2*cwH,code:'VL502-0106',pair:'p2',st0:189,st:201,m0:4,m:5,n:4}}];cwDraw();})()""");await Q.wait_for_timeout(300);return await Q.inner_text('#cwMain')
            t=await cards(A,1);ck('목록: 도착지 변경 · 좌석 변경 · 자격 미충족 카드와 단추','도착지 변경' in t and 'NRT → HND' in t and '도착지 반영' in t and '좌석 189석 → 201석 · 객실 최소 인원 4명 → 5명' in t and '필요 인원 반영' in t and '자격 미충족' in t,t[:700])
            o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o);await A.screenshot(path=f'{SH}/291_pc.png')
            await A.set_viewport_size({'width':390,'height':844});await A.wait_for_timeout(300);o=await A.ev("[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('#cwMain button')].filter(x=>x.offsetParent&&x.getClientRects().length>1).length]");ck('휴대폰 넘침 없음 · 단추 글자 줄바꿈 없음',o[0]<=1 and o[1]==0,o)
            G=await lg('ocw','Garrula-2026',lang='en');await G.ev("go('crw')");await G.wait_for_timeout(2500);t=await cards(G,0);ck('영어 화면에 한국어 없음','Destination changed' in t and 'Seats changed' in t and 'Apply crew need' in t and not re.search('[가-힣]',t),re.findall('[^\n]*[가-힣][^\n]*',t)[:5])
            await b.close()
        ck('화면 오류 없음',not errs,errs[:3])
    finally:srv.terminate()
    print(f'\n== shot291: {"모두 통과" if not bad else str(bad)+" FAIL"}');raise SystemExit(1 if bad else 0)
asyncio.run(main())
