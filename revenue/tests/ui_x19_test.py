"""SkyDesk Revenue v0.19 화면 시험 — 화면 분리(새 창, 보기 전용) · 원래 창 연결 · 저장 세대 합치기
python3 tests/ui_x19_test.py  (dist/index.html을 이 시험이 띄운 로컬 HTTP로 제공, ASOF 기본 2026-12-05)
참고: Commercial tests/shot122 · 124 · 125 · 126 · 127(새 창 · 탭 · 늦은 저장)"""
import os,sys,threading,http.server,socketserver,functools,json
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.path.abspath(os.path.join(HERE,'..','dist'))
ASOF=os.environ.get('ASOF','2026-12-05')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=DIST));PORT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{PORT}/index.html?asof={ASOF}'
fails=[]
def ok(c,m):
    print(('ok  ' if c else 'FAIL'),m)
    if not c: fails.append(m)
RDY="window.UI&&UI.A.D&&document.querySelector('#pg h1')"
KEY='sdr-state-v5'
VER="RV.verify(UI.A.D,UI.A.S,UI.A.L).every(x=>x.ok)&&RV.verify(UI.A.D,UI.A.S,UI.A.L).length===13"
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900});errs=[]
    NOFONT=lambda c:(c.route('https://cdn.jsdelivr.net/**',lambda r:r.abort()),c)[1]   # v0.20.4(R42-06): 외부 글꼴 요청 차단
    NOFONT(cx)
    def page():
        q=cx.new_page();q.on('pageerror',lambda e:errs.append(str(e)));return q
    pg=page();pg.goto(URL+'#/dash');pg.wait_for_function(RDY,timeout=60000);pg.evaluate("localStorage.clear()");pg.goto(URL+'#/dash');pg.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(300)
    ev=lambda js,*a:pg.evaluate(js,*a)
    # v0.20.4(R42-06): 고정 대기 대신 잠금 획득 · 저장 확정을 직접 기다림
    # v0.20.5(R43-06): 잠금은 시간이 아니라 명시적으로 풂 — HOLD는 잠금을 실제로 잡은 뒤 돌아오고, WAITQ로 각 요청이 잠금 대기에 들어간 것을 확인한 뒤 RELEASE(또는 SETTLE)
    HELD=[]
    def HOLD(q,ms=None):
        q.evaluate("()=>new Promise(ok=>{window.__hold=navigator.locks.request('sdr-state-v5-save',()=>new Promise(r=>{window.__rel=r;ok(1);setTimeout(r,60000);}));})");HELD.append(q)
    def WAITQ(q,n):   # 잠금 대기 요청이 n개 이상
        q.wait_for_function("n=>navigator.locks.query().then(s=>s.pending.filter(x=>x.name==='sdr-state-v5-save').length>=n)",arg=n,timeout=20000)
    def RELEASE():
        for q in HELD:
            try:q.evaluate("()=>{if(window.__rel){window.__rel();window.__rel=null;}}")
            except Exception:pass
        HELD.clear()
    def SETTLE(*qs):   # 잡아 둔 잠금을 풀고 각 탭 저장(합치기 포함)이 끝날 때까지
        RELEASE()
        for q in qs:
            q.wait_for_function("UI.pend()===0",timeout=30000);q.evaluate("UI.saveWait()")
        qs[0].wait_for_timeout(200)
    def go(q,h):q.evaluate(f"location.hash='#/{h}'");q.wait_for_timeout(400)
    toast=lambda q:q.evaluate("document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent")
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,19))(__import__('re').search(r'SkyDesk Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.19 이후')
    # 0) Commercial 채널(skydesk-pop)에는 아무것도 보내지 않음 — 듣기 시작
    ev("window.__cm=[];window.__rv=[];const c=new BroadcastChannel('skydesk-pop');c.onmessage=e=>__cm.push(e.data);const r=new BroadcastChannel('skydesk-rv-pop');r.onmessage=e=>__rv.push(e.data);0")
    # 1) 「새 창」 단추 — PC 폭 · 입력 화면은 꺼짐 · 휴대폰 폭은 숨김
    ok(pg.is_visible('#popBtn') and not pg.is_disabled('#popBtn'),'1-1 대시보드에서 새 창 단추 표시 · 사용 가능')
    go(pg,'in-up');ok(pg.is_disabled('#popBtn'),'1-2 입력 화면(자료 업로드)에서는 새 창 단추 꺼짐')
    go(pg,'ad-user');ok(pg.is_disabled('#popBtn'),'1-3 설정 화면(계정 관리)에서도 꺼짐')
    ev("UI.ACT.popOpen()");pg.wait_for_timeout(300);ok('나누지 않습니다' in toast(pg) and len(cx.pages)==1,'1-4 입력 화면에서 직접 불러도 새 창을 열지 않고 안내')
    pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(200);ok(not pg.is_visible('#popBtn'),'1-5 휴대폰 폭에서는 단추 숨김');pg.set_viewport_size({'width':1440,'height':900})
    # 2) 새 창 열기 — 보기 전용 모양
    go(pg,'st-age')
    with cx.expect_page() as pi:pg.click('#popBtn')
    pp=pi.value;pp.on('pageerror',lambda e:errs.append(str(e)));pp.wait_for_function(RDY,timeout=60000);pp.wait_for_timeout(400)
    r=pp.evaluate("({pop:location.search.includes('pop=st-age'),h:location.hash,cls:document.body.classList.contains('popwin'),bar:!!document.querySelector('#popbar'),nm:document.querySelector('#popNm').textContent,t:document.title,mnav:getComputedStyle(document.querySelector('#mnav')).display,who:getComputedStyle(document.querySelector('#who')).display,find:getComputedStyle(document.querySelector('.find')).display,rs:getComputedStyle(document.querySelector('.foot [data-act=reset]')).display,h1:document.querySelector('#pg h1').textContent})")
    ok(r['pop'] and r['h']=='#/st-age' and r['cls'] and r['bar'] and r['nm']=='매출채권 연령 분석' and '새 창 · 보기 전용' in r['t'] and r['h1']=='매출채권 연령 분석','2-1 새 창: ?pop · 같은 화면 · 보기 전용 줄 · 창 제목 '+json.dumps(r,ensure_ascii=False))
    ok(r['mnav']=='none' and r['who']=='none' and r['find']=='none' and r['rs']=='none','2-2 새 창: 메뉴 · 사용자 전환 · 조회 · 초기화 숨김')
    ok(pp.evaluate("document.querySelector('#popAt').textContent.startsWith('반영')"),'2-3 반영 시각 표시')
    # 같은 화면을 다시 누르면 같은 창(새로 띄우지 않음)
    n0=len(cx.pages);pg.click('#popBtn');pg.wait_for_timeout(500);ok(len(cx.pages)==n0,'2-4 같은 화면 「새 창」 다시 누름 → 창을 새로 띄우지 않음')
    # 3) 새 창은 공용 저장소에 쓰지 않음
    K0=ev(f"localStorage.getItem('{KEY}')");I0=ev("localStorage.getItem('sdr-intro')")
    r=pp.evaluate("""async()=>{const n0=UI.A.S.log.length;UI.act('X19 새 창 처리',S=>{S.dl.x19=1});const t1=document.querySelector('#toast').textContent;
      const sv=UI.saveS();localStorage.setItem('sdr-intro','pop');const own=localStorage.getItem('sdr-intro');localStorage.removeItem('sdr-lang-x');
      UI.ACT.setMe({id:'u2'});UI.ACT.reset();UI.ACT.undo();const put=await UI.att.put('x19att','data:text/plain;base64,QQ==');
      return {n:UI.A.S.log.length===n0,dl:UI.A.S.dl.x19===undefined,t1,sv,own,me:UI.A.S.me,put};}""")
    ok(r['n'] and r['dl'] and '보기 전용 창' in r['t1'],'3-1 새 창에서 처리(U.act) 안 함 · 안내 '+json.dumps(r,ensure_ascii=False))
    ok(r['sv'] is False and r['own']=='pop' and r['me']=='u1' and r['put'] is False,'3-2 저장 false · 이 창 덮개에만 기록 · 사용자 전환 · 초기화 · 실행 취소 안 함 · 첨부 저장 false')
    pg.wait_for_timeout(300)
    ok(ev(f"localStorage.getItem('{KEY}')")==K0 and ev("localStorage.getItem('sdr-intro')")==I0,'3-3 원래 창의 저장본 · 안내 표지 그대로')
    ok(ev("UI.att.get('x19att').then(v=>v==null)"),'3-4 첨부 저장소(sdr-att)에 쓰지 않음')
    # 처리 창(시트) 열기도 막음
    pp.evaluate("UI.sheet('<h2 id=sheetT>x</h2><form><input name=a></form>')");pp.wait_for_timeout(150);ok(pp.evaluate("document.querySelector('#sheet').hidden"),'3-5 새 창에서 입력 창(시트)을 열지 않음')
    # 화면 안 처리가 이 창 상태를 직접 바꿔도 저장본으로 되돌림
    pp.evaluate("UI.ACT.x19mut=()=>{UI.A.S.dl.x19m=1;};document.querySelector('#pg').insertAdjacentHTML('beforeend','<button id=x19b data-act=x19mut>m</button>')")
    pp.click('#x19b');pp.wait_for_timeout(400)
    ok(pp.evaluate("UI.A.S.dl.x19m===undefined") and ev(f"localStorage.getItem('{KEY}')")==K0,'3-6 새 창의 처리 단추는 실행 전에 막음 · 상태 그대로(저장 안 함)')
    # 파일 고르기도 막음
    ok(pp.evaluate("(()=>{const i=document.createElement('input');i.type='file';document.querySelector('#pg').appendChild(i);let hit=0;i.addEventListener('change',()=>hit++);i.dispatchEvent(new Event('change',{bubbles:true}));return hit===0;})()"),'3-7 새 창에서 파일 선택 처리 안 함')
    # 4) 원래 창이 저장하면 새 창이 다시 읽음
    ev("UI.act('X19 원래 창 처리',S=>{S.dl.x19main=7})");SETTLE(pg);pp.wait_for_timeout(1200)
    r=pp.evaluate("({l:UI.A.S.log.some(x=>x.m==='X19 원래 창 처리'),d:UI.A.S.dl.x19main})")
    ok(r['l'] and r['d']==7,'4-1 원래 창 저장 → 새 창이 저장본을 다시 읽음 '+json.dumps(r))
    ok(ev("__rv.some(d=>d&&d.t==='saved')") and ev("__cm.length===0"),'4-2 저장 알림은 Revenue 채널(skydesk-rv-pop)로만 — Commercial 채널(skydesk-pop) 0건')
    # 사용자 전환 → 새 창도 바뀐 사용자로
    u2=ev("UI.HQU.find(i=>i!=='u1'&&UI.USERS[i].st==='on')")
    ev(f"UI.ACT.setMe({{id:'{u2}'}})");SETTLE(pg);pp.wait_for_timeout(1200)
    ok(pp.evaluate("UI.A.S.me")==u2,'4-3 원래 창 사용자 전환 → 새 창도 같은 사용자로 다시 그림')
    ev("UI.ACT.setMe({id:'u1'})");pp.wait_for_timeout(900)
    # 5) 원래 창에서 열기(답 확인)
    go(pg,'dash');go(pp,'au-new');pp.click('#popbar [data-act=popMain]');pp.wait_for_timeout(900)
    ok(ev("location.hash")=='#/au-new' and '원래 창에서 열었습니다' in toast(pp),'5-1 새 창 「원래 창에서 열기」 → 원래 창이 그 화면을 열고 답 → 「열었습니다」')
    go(pp,'in-up');ok('새 창에서는 보이지 않습니다' in pp.inner_text('#pg'),'5-2 새 창에서 입력 화면으로 가면 내용 대신 원래 창 안내')
    pp.click('#pg [data-act=popMain]');pp.wait_for_timeout(900);ok(ev("location.hash")=='#/in-up','5-3 입력 화면은 원래 창에서 열림')
    go(pg,'dash')
    T=ev("UI.A.D.T");N=ev("UI.A.D.n")
    bad=['zz-none','dash/1','doc/'+str(N+5),'dsr/0-'+str(T+1000),'dsr/9999-'+str(T-3),'doc/abc','../x','DASH','dsr/0-1.5']
    for q in bad:
        r=pp.evaluate("""(q)=>new Promise(res=>{const id='b'+Math.random();const f=e=>{if(e.data&&e.data.sdrpop==='ack'&&e.data.id===id){removeEventListener('message',f);res(e.data.ok);}};addEventListener('message',f);opener.postMessage({sdrpop:'open',p:q,id},location.origin);setTimeout(()=>res('none'),1500);})""",q)
        ok(r is False and ev("location.hash")=='#/dash','5-4 잘못된 화면 · 번호 무시 '+q+' → '+str(r))
    good=ev("(()=>{const {L}=UI.A;const b=L.batches.find(x=>RV.ENT[x.e].id==='CASH');return b?'dsr/'+b.ag+'-'+b.end:'';})()")
    if good:
        r=pp.evaluate("""(q)=>new Promise(res=>{const id='g'+Math.random();const f=e=>{if(e.data&&e.data.sdrpop==='ack'&&e.data.id===id){removeEventListener('message',f);res(e.data.ok);}};addEventListener('message',f);opener.postMessage({sdrpop:'open',p:q,id},location.origin);setTimeout(()=>res('none'),1500);})""",good)
        ok(r is True and ev("location.hash")=='#/'+good,'5-5 올바른 판매 보고 번호는 원래 창에서 열림 '+good)
    go(pg,'dash')
    # 다른 출처 흉내(출처 확인): 원래 창은 같은 출처만 받음 — 메시지 출처가 다르면 무시
    ok(ev("(()=>{const h=location.hash;window.dispatchEvent(new MessageEvent('message',{data:{sdrpop:'open',p:'au-adm',id:'x'},origin:'https://evil.example'}));return location.hash===h;})()"),'5-6 다른 출처 메시지 무시')
    # 원래 창이 없는 새 창(주소를 직접 연 창)
    pz=page();pz.goto(URL+'&pop=dash#/dash');pz.wait_for_function(RDY,timeout=60000);pz.click('#popbar [data-act=popMain]');pz.wait_for_timeout(300)
    ok('원래 창이 없습니다' in toast(pz),'5-7 원래 창 없음 안내');pz.close()
    # 원래 창이 답하지 않으면(빈 창이 연 새 창) 1.5초 뒤 「원래 창에서 열어 주십시오」
    pb=page();pb.goto(f'http://127.0.0.1:{PORT}/vela_master.json')
    with cx.expect_page() as pi2:pb.evaluate(f"window.open('{URL}&pop=cal#/cal','x19noack')")
    pn=pi2.value;pn.wait_for_function(RDY,timeout=60000);pn.click('#popbar [data-act=popMain]');pn.wait_for_timeout(300)
    t1=toast(pn);pn.wait_for_timeout(1500);t2=toast(pn)
    ok('열었습니다' not in t1 and '열어 주십시오' in t2,'5-8 답이 없으면 「열었습니다」를 쓰지 않고 1.5초 뒤 안내 '+json.dumps([t1,t2],ensure_ascii=False));pn.close();pb.close()
    # 6) 저장 세대 — 다른 탭이 먼저 저장했으면 기록 단위로 합침
    ev("UI.act('X19 기준',S=>{S.dl.del=1;S.dl.same='base';})");pg.wait_for_timeout(300)
    p2=page();p2.goto(URL+'#/dash');p2.wait_for_function(RDY,timeout=60000);p2.wait_for_timeout(300)
    s0=ev("UI.A.S.auth.seq")
    m0=ev("UI.mergeN()")
    # 다른 탭(B)이 이 탭(A)의 동기화보다 먼저 저장한 순간을 그대로 만듦 — 같은 동기 코드 안에서 B의 저장본을 쓰고(같은 탭에는 storage 알림이 오지 않음) A가 늦게 저장
    r=ev(f"""(async()=>{{const o0=JSON.parse(localStorage.getItem('{KEY}'));o0.S.dl.xb=1;delete o0.S.dl.del;o0.S.dl.same='b';o0.S.auth.seq={s0}+1;o0.S.log.push({{t:Date.now()-5,m:'X19 B 처리',u:'u1'}});o0.rev='otherTab';o0.n=(o0.n||0)+1;const j0=JSON.stringify(o0);localStorage.setItem('{KEY}',j0);(UI.sdb&&await UI.sdb.put(j0));   /* v0.20.5: 다른 탭 저장은 IndexedDB · 사본 모두에 씀 */
      const S=UI.A.S;S.dl.xa=2;S.dl.same='a';S.auth.seq={s0}+2;S.log.push({{t:Date.now(),m:'X19 A 처리',u:S.me}});S.v++;const ok=UI.saveS();await UI.saveWait();
      const o=JSON.parse(localStorage.getItem('{KEY}')).S;return {{ok,xa:o.dl.xa,xb:o.dl.xb,del:o.dl.del,same:o.dl.same,seq:o.auth.seq,la:o.log.some(x=>x.m==='X19 A 처리'),lb:o.log.some(x=>x.m==='X19 B 처리'),mem:S===UI.A.S?1:0,mxb:UI.A.S.dl.xb,n:UI.mergeN()}};}})()""")
    ok(r['ok'] and r['xa']==2 and r['xb']==1 and r['la'] and r['lb'] and r['mxb']==1 and r['n']==m0+1,'6-1 늦은 저장: 다른 탭이 먼저 저장한 기록을 지우지 않고 합침 '+json.dumps(r,ensure_ascii=False))
    ok(r['del'] is None and r['same']=='a' and r['seq']==s0+2,'6-2 삭제 표시 반영 · 같은 기록은 이 탭(나중 처리)이 이김 · 일련번호는 큰 값')
    pg.wait_for_timeout(300);ok('합쳐 저장' in toast(pg) and ev(VER),'6-3 합침 안내 · 합친 뒤 장부 검증 13개 일치')
    p2.wait_for_timeout(800);ok(p2.evaluate("UI.A.S.dl.xa===2&&UI.A.S.dl.xb===1"),'6-4 다른 탭도 합친 저장본을 불러옴')
    # 평소(처리 직전 동기화)에는 합치지 않음 — 기존 여러 탭 동시 사용 그대로
    m1=ev("UI.mergeN()");p2.evaluate("UI.act('X19 B 처리 2',S=>{S.dl.xb2=1})");pg.wait_for_timeout(300)
    pg.click('#popBtn');pg.wait_for_timeout(300)   # 단추 클릭(data-act) → 처리 직전 동기화
    ok(ev("UI.mergeN()")==m1 and ev("UI.A.S.dl.xb2")==1,'6-5 처리 직전 동기화 경로는 합치기 없이 최신본을 불러옴(기존 동작)')
    # 초기화는 합치지 않고 덮어씀
    p2.evaluate("UI.act('X19 B 처리 3',S=>{S.dl.xb3=1})");pg.wait_for_timeout(300)
    ev("UI.A.S.dl.zz=1");ev("UI.ACT.reset()");SETTLE(pg)
    ok(ev(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return !o.dl.xb3&&!o.dl.zz&&!o.log.length;}})()"),'6-6 데모 초기화는 합치지 않음(다른 탭 기록도 지움)')
    # ── GPT 39차 조치(v0.20.1) ──
    # R39-01: A의 저장이 잠금 안에서 멈춘 사이 B가 별개 ADM을 처리 → 두 처리 · 전표 모두 남음, 성공 안내는 저장 확정 뒤
    def adm2():
        return ev("(()=>{const fs=UI.liveFs().filter(f=>f.liable==='ADM'&&['issued','upheld'].includes(UI.fst(f).st));return [fs[0].id,fs[1].id];})()")
    ev("UI.ACT.setMe({id:'u1'});0");SETTLE(pg);p2.reload();p2.wait_for_function(RDY,timeout=60000);p2.wait_for_timeout(300)
    ia,ib=adm2()
    HOLD(pg,1500)
    ev(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ia}');UI.act('R39 A 소명',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()")
    t0=toast(pg)
    p2.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ib}');UI.act('R39 B 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()")
    WAITQ(pg,2);SETTLE(pg,p2);p2.wait_for_timeout(300)
    r=ev(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return {{a:(o.adm['{ia}']||{{}}).st,b:(o.adm['{ib}']||{{}}).st,la:o.log.some(x=>x.m==='R39 A 소명'),lb:o.log.some(x=>x.m==='R39 B 수금')}};}})()""")
    ok(r=={'a':'disputed','b':'done','la':True,'lb':True},'R39-01 잠금 중 두 탭 처리 → 저장본에 두 처리 · 기록 모두 '+json.dumps(r))
    ok('R39 A 소명' not in t0,'R39-01 저장 확정 전에는 성공 안내 없음 '+t0)
    r=[q.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{ia}')).st+'/'+UI.fst(UI.liveFs().find(x=>x.id==='{ib}')).st") for q in (pg,p2)]
    ok(r==['disputed/done','disputed/done'] and ev(VER) and p2.evaluate(VER),'R39-01 두 탭 모두 두 처리를 보고 장부 검증 일치 '+str(r))
    # R39-02: 합쳐진 처리의 실행 취소는 하지 않음(다른 탭 처리 보존)
    mb=p2.evaluate("UI.mergeN()")
    p2.evaluate("UI.ACT.undo()");SETTLE(p2,pg)
    r=ev(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return [(o.adm['{ia}']||{{}}).st,(o.adm['{ib}']||{{}}).st,o.log.some(x=>x.m==='R39 A 소명')];}})()""")
    ok(mb>=1 and r==['disputed','done',True],'R39-02 합친 뒤 실행 취소해도 다른 탭 처리 · 기록 유지 '+str(r))
    # R39-04: 처리 순서(clk) — 합친 뒤 큰 값 유지, 다음 처리 순서가 겹치지 않음
    c=ev("UI.A.S.clk||0");ok(p2.evaluate("UI.A.S.clk||0")==c and c>=1,'R39-04 두 탭 처리 순서 카운터 같음(합칠 때 큰 값 — 규칙은 merge_test) '+str(c))
    # R39-06: 원래 창에서 판매 담당으로 바꾸면 새 창도 실제 화면(작성 · 상신 → 분리 제외) 기준
    unit=ev("UI.HQU?Object.keys(UI.USERS).find(i=>UI.USERS[i].unit!=null&&UI.USERS[i].st==='on'&&UI.USERS[i].role!=='부서장'):''")
    go(pg,'st-ent')
    with cx.expect_page() as pi3:pg.click('#popBtn')
    pq=pi3.value;pq.wait_for_function(RDY,timeout=60000);pq.wait_for_timeout(400)
    ev(f"UI.ACT.setMe({{id:'{unit}'}})");SETTLE(pg);pq.wait_for_timeout(1500)
    r=pq.evaluate("({h:location.hash,t:document.querySelector('#pg').innerText,ti:document.title,nm:document.querySelector('#popNm').textContent})")
    ok(r['h']=='#/dsr-my' and '새 창에서는 보이지 않습니다' in r['t'] and r['ti'].startswith('작성 · 상신') and r['nm']=='작성 · 상신','R39-06 사용자 전환 뒤 실제 화면(작성 · 상신)에 분리 제외 · 제목 '+json.dumps(r,ensure_ascii=False))
    ev("UI.ACT.setMe({id:'u1'})");SETTLE(pg);pq.wait_for_timeout(1200);pq.close()
    # BSP 업로드 · 삭제는 상태를 바꾸기 전에 막음
    pb2=page();pb2.goto(URL+'&pop=st-bsp#/st-bsp');pb2.wait_for_function(RDY,timeout=60000);pb2.wait_for_timeout(400)
    r=pb2.evaluate("""(()=>{let n=0;for(const a of ['bspGenUp','bspDel','fdGenUp','anGenUp','admAll','holOn']){const b=document.createElement('button');b.dataset.act=a;document.querySelector('#pg').appendChild(b);b.click();n++;}return {bsp:UI.A.bsp==null,feed:UI.A.feed==null,n,t:document.querySelector('#toast').textContent};})()""")
    ok(r['bsp'] and r['feed'] and '보기 전용 창' in r['t'],'R39-06 새 창 BSP · 자료 가상 업로드 · 삭제 · 처리 단추는 실행 전에 막음 '+json.dumps(r,ensure_ascii=False))
    ok(pb2.evaluate("(()=>{UI.ACT.why({k:Object.keys(UI.WHY)[0]});return !document.querySelector('#sheet').hidden;})()"),'R39-06 읽기 창(설명)은 새 창에서도 열림')
    pb2.close()
    # 시연 주소로 와도 시작하지 않음(사용자 그대로)
    pt=page();pt.goto(URL+'&pop=dash&tour=dsr#/dash');pt.wait_for_function(RDY,timeout=60000);pt.wait_for_timeout(600)
    ok(pt.evaluate("UI.A.S.me==='u1'&&!document.querySelector('#tour')&&!location.search.includes('tour=')"),'R39-06 새 창 시연 주소 무시(사용자 · 시연 그대로)');pt.close()
    # R39-07: 첨부 저장소가 없는 새 프로필에서 새 창은 sdr-att를 만들지 않음 · 기존 첨부는 읽음
    cx2=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx2);pf=cx2.new_page();pf.goto(URL+'&pop=st-bsp#/st-bsp');pf.wait_for_function(RDY,timeout=60000);pf.wait_for_timeout(800)
    r=pf.evaluate("(async()=>{await UI.att.get('bsp');await UI.att.has('x');const l=await indexedDB.databases();return l.map(x=>x.name);})()")
    ok('sdr-att' not in r,'R39-07 새 프로필 새 창: sdr-att를 만들지 않음 '+str(r));cx2.close()
    ev("UI.att.put('x19read','data:text/plain;base64,QQ==')");pg.wait_for_timeout(300)
    pr=page();pr.goto(URL+'&pop=dash#/dash');pr.wait_for_function(RDY,timeout=60000)
    ok(pr.evaluate("UI.att.get('x19read').then(v=>v==='data:text/plain;base64,QQ==')") and pr.evaluate("(async()=>{const a=await UI.att.put('x19w','z');await UI.att.del('x19read');UI.att.clear();return a===false;})()"),'R39-07 기존 첨부는 읽고, 쓰기 · 지우기는 막음')
    pr.wait_for_timeout(300);ok(ev("UI.att.get('x19read').then(v=>v!=null)"),'R39-07 원래 창 첨부 그대로');pr.close()
    # R39-08: 새 창 입력 칸에 포커스가 있는 동안 미룬 화면을 포커스가 빠지면 다시 그림(반영 시각은 그린 때)
    go(pg,'tx')
    with cx.expect_page() as pi4:pg.click('#popBtn')
    pw=pi4.value;pw.wait_for_function(RDY,timeout=60000);pw.wait_for_timeout(600)
    pw.evaluate("document.querySelector('#pg').insertAdjacentHTML('afterbegin','<input id=r8in>');document.getElementById('r8in').focus();window.__r=0;const r0=UI.render;UI.render=(...a)=>{window.__r++;return r0(...a);};0")
    a0=pw.inner_text('#popAt');pw.wait_for_timeout(1100)
    ev("UI.act('R39-08 원래 창',S=>{S.dl.r8=1})");SETTLE(pg);pw.wait_for_timeout(1200)
    r1=pw.evaluate("({r:window.__r,at:document.querySelector('#popAt').textContent})")
    pw.evaluate("document.activeElement.blur()");pw.wait_for_timeout(800)
    r2=pw.evaluate("({r:window.__r,at:document.querySelector('#popAt').textContent,d:UI.A.S.dl.r8})")
    ok(r1['r']==0 and r1['at']==a0 and r2['r']>=1 and r2['at']!=a0 and r2['d']==1,'R39-08 포커스 동안 미룸 → 빠지면 다시 그리고 반영 시각 갱신 '+json.dumps([a0,r1,r2],ensure_ascii=False))
    # R39-09: 원래 창이 저장 알림보다 열기 요청을 먼저 받아도 최신 메뉴로 검증(ADM 관리 끔 → 실패 답)
    ev(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));o.S.cfg.menu.off=Object.assign({{}},o.S.cfg.menu.off,{{'au-adm':1}});o.rev='r39-09';o.n=(o.n||0)+1;const j=JSON.stringify(o);localStorage.setItem('{KEY}',j);return UI.sdb&&UI.sdb.put(j);}})()""")
    r=pw.evaluate("""()=>new Promise(res=>{const id='m'+Math.random();const f=e=>{if(e.data&&e.data.sdrpop==='ack'&&e.data.id===id){removeEventListener('message',f);res(e.data.ok);}};addEventListener('message',f);opener.postMessage({sdrpop:'open',p:'au-adm',id},location.origin);setTimeout(()=>res('none'),1500);})""")
    ok(r is False and ev("location.hash")=='#/tx','R39-09 꺼진 메뉴 화면 열기 요청 → 실패 답 · 원래 창 그대로 '+str(r))
    ev(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));o.S.cfg.menu.off={{}};o.rev='r39-09b';o.n=(o.n||0)+1;const j=JSON.stringify(o);localStorage.setItem('{KEY}',j);return UI.sdb&&UI.sdb.put(j);}})()""")
    r=pw.evaluate("""()=>new Promise(res=>{const id='m'+Math.random();const f=e=>{if(e.data&&e.data.sdrpop==='ack'&&e.data.id===id){removeEventListener('message',f);res(e.data.ok);}};addEventListener('message',f);opener.postMessage({sdrpop:'open',p:'au-adm',id},location.origin);setTimeout(()=>res('none'),1500);})""")
    ok(r is True and ev("location.hash")=='#/au-adm','R39-09 다시 켜면 열리고 성공 답')
    pw.close();go(pg,'dash')
    # ── GPT 40차 조치(v0.20.2) ──
    pg.reload();pg.wait_for_function(RDY,timeout=60000);p2.reload();p2.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(300)
    SV=lambda q,i:q.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return (o.adm['{i}']||{{}}).st||null;}})()")
    LOGH=lambda q,m:q.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return o.log.some(x=>x.m==='{m}');}})()")
    # R40-01: A가 잠금 안에서 저장하는 동안 B가 다른 ADM을 수금하고 다른 페이지로 이동 → 공유 저장본에 잠금 없이 쓰지 않고, 남긴 저장을 A가 잠금 안에서 합침
    ia,ib=adm2()
    HOLD(pg,1500)
    ev(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ia}');UI.act('R40-01 A 소명',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()")
    p2.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ib}');UI.act('R40-01 B 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()")
    pend=p2.evaluate("UI.pend()");WAITQ(pg,2)
    p2.goto('about:blank')      # v0.20.3(R41-07): 다른 문서로 실제 이동 → pagehide (해시만 바꾸면 같은 문서라 pagehide 없음)
    RELEASE();pg.wait_for_function("Object.keys(localStorage).filter(k=>k.startsWith('sdr-pend-')).length===0",timeout=20000);SETTLE(pg)
    r={'a':SV(pg,ia),'b':SV(pg,ib),'la':LOGH(pg,'R40-01 A 소명'),'lb':LOGH(pg,'R40-01 B 수금'),'jr':ev("Object.keys(localStorage).filter(k=>k.startsWith('sdr-pend-')).length"),'pend':pend}
    ok(r=={'a':'disputed','b':'done','la':True,'lb':True,'jr':0,'pend':1},'R40-01 이동(pagehide) 중 남은 저장도 잠금 안에서 합쳐 두 ADM · 기록 모두 '+json.dumps(r))
    p2.goto(URL+'#/help');p2.wait_for_function(RDY,timeout=60000);p2.wait_for_timeout(500);ok(ev(VER) and p2.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{ib}')).st")=='done' and p2.evaluate(VER),'R40-01 두 탭 모두 최신 · 장부 검증')
    # R40-03: 두 탭이 같은 기준에서 처리 → 저장 순서대로 합쳐도 처리 순서 번호가 겹치지 않음
    p2.goto(URL+'#/dash');p2.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(300)
    ia,ib=adm2()
    HOLD(pg,1200)
    ev(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ia}');UI.act('R40-03 A',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()")
    p2.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ib}');UI.act('R40-03 B',S=>RV.admSet(UI.A.D,S,f,'done'));}})()")
    WAITQ(pg,2);SETTLE(pg,p2)
    r=ev(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S,a=o.adm['{ia}'],b=o.adm['{ib}'],all=[];for(const k in o.adm){{const x=o.adm[k];if(x.ord)all.push(x.ord);}}return {{a:a.ord,b:b.ord,clk:o.clk,dup:all.length-new Set(all).size,iord:[a.iord||0,b.iord||0]}};}})()")
    ok(r['a']!=r['b'] and r['dup']==0 and r['clk']>=max(r['a'],r['b']),'R40-03 두 탭 처리 순서 번호가 다르고 중복 없음 · 카운터 최신 '+json.dumps(r))
    # R40-02: 저장 대기 중(이전 화면) 처리 단추는 실행하지 않음 — 다른 탭이 먼저 철회한 ADM은 철회 · 환입 유지
    p2.reload();p2.wait_for_function(RDY,timeout=60000);pg.reload();pg.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(300)
    ix=ev("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='disputed').id")
    iz=ev(f"UI.liveFs().find(f=>f.liable==='ADM'&&['issued','upheld'].includes(UI.fst(f).st)&&f.id!=='{ix}').id")
    ar0=ev("UI.A.L.adm.ar")
    HOLD(pg,1500)
    ev(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{iz}');UI.act('R40-02 A 다른 건',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()")
    p2.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{ix}');UI.act('R40-02 B 철회',S=>RV.admSet(UI.A.D,S,f,'withdrawn'));}})()")
    ev(f"(()=>{{const b=document.createElement('button');b.dataset.act='adm';b.dataset.id='{ix}';b.dataset.to='upheld';b.id='r402';document.body.appendChild(b);}})()")
    WAITQ(pg,2);pg.click('#r402');t=toast(pg)   # 잠금을 잡은 채로 클릭(대기 중) → 그 뒤에 풂
    SETTLE(pg,p2)
    r={'x':SV(pg,ix),'z':SV(pg,iz),'t':'저장 중' in t,'mx':ev(f"UI.fst(UI.liveFs().find(x=>x.id==='{ix}')).st")}
    ok(r=={'x':'withdrawn','z':'disputed','t':True,'mx':'withdrawn'} and ev(VER),'R40-02 저장 대기 중 이전 화면의 확정은 실행하지 않음 → 다른 탭 철회 유지 '+json.dumps(r,ensure_ascii=False))
    ok(ev("UI.A.L.adm.ar")<ar0,'R40-02 철회 환입이 미수금에 반영(미수금 감소)')
    # R40-06: 저장 대기 중 들어온 열기 요청은 저장(합치기)이 끝난 뒤 최신 메뉴로 검증
    go(pg,'tx')
    with cx.expect_page() as pi5:pg.click('#popBtn')
    pv=pi5.value;pv.wait_for_function(RDY,timeout=60000);pv.wait_for_timeout(400)
    # B가 저장 중(잠금)일 때 B가 메뉴를 끄고, A의 저장은 그 뒤에 대기 → A가 대기 중일 때 열기 요청
    HOLD(p2,900)
    p2.evaluate("(()=>{const c=UI.A.S.cfg;c.menu.off=Object.assign({},c.menu.off,{'au-adm':1});UI.act('R40-06 B 메뉴 끔',S=>{});})()")
    pg.wait_for_timeout(100);ev("UI.act('R40-06 A 대기',S=>{S.dl.r406=1;})")
    WAITQ(p2,2)
    pv.evaluate("""()=>{window.__r406=new Promise(res=>{const id='m'+Math.random();const f=e=>{if(e.data&&e.data.sdrpop==='ack'&&e.data.id===id){removeEventListener('message',f);res(e.data.ok);}};addEventListener('message',f);opener.postMessage({sdrpop:'open',p:'au-adm',id},location.origin);setTimeout(()=>res('none'),20000);});}""")
    pv.wait_for_timeout(300);SETTLE(pg,p2);r=pv.evaluate("window.__r406")
    ok(r is False and ev("location.hash")=='#/tx','R40-06 저장 대기 중 열기 요청도 최신 메뉴(끔)로 검증 → 실패 답 · 이동 안 함 '+str(r))
    p2.evaluate("(()=>{const c=UI.A.S.cfg;c.menu.off={};UI.act('R40-06 메뉴 켬',S=>{});})()");SETTLE(p2,pg);pv.close()
    # R40-05: 첨부 저장소가 없던 프로필 — 먼저 연 새 창도 원래 창이 첫 첨부를 저장한 뒤 다시 읽음
    cx3=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx3);m3=cx3.new_page();m3.goto(URL+'#/dash');m3.wait_for_function(RDY,timeout=60000)
    w3=cx3.new_page();w3.goto(URL+'&pop=dash#/dash');w3.wait_for_function(RDY,timeout=60000)
    r0=w3.evaluate("(async()=>{const v=await UI.att.get('first');const l=(await indexedDB.databases()).map(x=>x.name);return [v==null,l.includes('sdr-att')];})()")
    m3.evaluate("UI.att.put('first','data:text/plain;base64,QQ==')");m3.wait_for_timeout(400)
    r1=w3.evaluate("UI.att.get('first').then(v=>v)")
    r2=w3.evaluate("(async()=>[await UI.att.put('x','y'),await UI.att.has('x')])()")
    ok(r0==[True,False] and r1=='data:text/plain;base64,QQ==' and r2==[False,False],'R40-05 먼저 연 새 창: 저장소 없을 때 만들지 않고, 원래 창의 첫 첨부는 이후 읽음 · 새 창 쓰기 막음 '+json.dumps([r0,r1,r2]))
    # R40-07: 저장 공간 오류 — 잠금 없는 경로 · 잠금 경로 모두 성공 안내 · 실행 취소 없음, 화면도 저장본 상태
    for mode in ('nolock','lock'):
        m3.reload();m3.wait_for_function(RDY,timeout=60000);m3.wait_for_timeout(300)
        iy=m3.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&['issued','upheld','disputed'].includes(UI.fst(f).st)).id")
        st0=m3.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{iy}')).st")
        if mode=='nolock':m3.evaluate("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});0")
        m3.evaluate("(()=>{const P=Storage.prototype,o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return o.call(this,k,v);};})()")
        m3.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{iy}');UI.act('R40-07 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");m3.wait_for_timeout(500)
        r=m3.evaluate(f"({{t:document.querySelector('#toast').innerText,u:!!document.querySelector('#toast [data-act=undo]'),st:UI.fst(UI.liveFs().find(x=>x.id==='{iy}')).st,undo:UI.A.undo==null,sv:JSON.parse(localStorage.getItem('sdr-state-v5')||'{{\"S\":{{\"adm\":{{}}}}}}').S.adm['{iy}']}})")
        ok('저장하지 못했습니다' in r['t'] and not r['u'] and r['st']==st0 and r['undo'] and 'R40-07 수금' not in r['t'],f'R40-07 저장 공간 오류({mode}) — 실패 안내 유지 · 실행 취소 없음 · 화면은 저장본 상태 '+json.dumps({k:r[k] for k in ('t','u','st','undo')},ensure_ascii=False))
    # ── GPT 41차 조치(v0.20.3) ── 새 프로필(cx4)에서 두 탭
    cx4=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx4)
    def pg4(h='dash'):
        q=cx4.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.goto(URL+'#/'+h);q.wait_for_function(RDY,timeout=60000);q.wait_for_timeout(300);return q
    QF="(()=>{const P=Storage.prototype;if(!P.__o)P.__o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return P.__o.call(this,k,v);};})()"
    QR="(()=>{const P=Storage.prototype;if(P.__o)P.setItem=P.__o;})()"
    PN="Object.keys(localStorage).filter(k=>k.startsWith('sdr-pend-')).length"
    ST4=lambda q,i:q.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')||'null');return o?((o.S.adm['{i}']||{{}}).st||null):null;}})()")
    LGN=lambda q,m:q.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')||'null');return o?o.S.log.filter(x=>x.m==='{m}').length:-1;}})()")
    a4=pg4();b4=pg4()
    # R41-01: 남은 저장을 합치는 쓰기가 실패하면 남은 저장은 그대로 → 오류 없는 탭을 열면 합침 · 다시 넣어도 두 번 합치지 않음
    iq=a4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    HOLD(a4,1500)
    b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{iq}');UI.act('R41-01 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()")
    WAITQ(a4,1);b4.goto('about:blank');a4.evaluate(QF)
    a4.wait_for_function("UI.pend()>0",timeout=20000)   # a4가 남은 저장 알림을 받아 저장 대기에 들어감
    SETTLE(a4)
    pj=a4.evaluate("(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('sdr-pend-'));return k?[k,localStorage.getItem(k)]:null;})()")
    r1={'pend':a4.evaluate(PN),'st':ST4(a4,iq) in (None,'issued'),'t':'저장하지 못했습니다' in toast(a4)}
    a4.evaluate(QR)
    c4=pg4()
    r2={'pend':c4.evaluate(PN),'st':ST4(c4,iq),'n':LGN(c4,'R41-01 수금'),'scr':c4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{iq}')).st"),'ver':c4.evaluate(VER)}
    ok(r1=={'pend':1,'st':True,'t':True} and r2=={'pend':0,'st':'done','n':1,'scr':'done','ver':True},'R41-01 복구 쓰기 실패 → 남은 저장 유지 · 다음 열기에서 합침 '+json.dumps([r1,r2],ensure_ascii=False))
    if pj:
        c4.evaluate("([k,v])=>localStorage.setItem(k,v)",pj);d4=pg4()   # 이미 합친 남은 저장이 다시 보여도(지우기 전 중단 상황)
        ok(d4.evaluate(PN)==0 and LGN(d4,'R41-01 수금')==1,'R41-01 같은 남은 저장을 다시 만나도 두 번 합치지 않음(처리 표지) · 지움')
        d4.close()
    else:ok(False,'R41-01 남은 저장 없음')
    c4.close();b4.close()
    # R41-06: 다른 탭이 먼저 저장한 뒤 이 탭 저장이 실패 → 실패한 처리만 빠지고 다른 탭 수금은 보임
    b4=pg4();a4.reload();a4.wait_for_function(RDY,timeout=60000);a4.wait_for_timeout(300)
    i6=a4.evaluate("UI.liveFs().filter(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').map(f=>f.id).slice(0,2)")
    HOLD(b4,1200)
    b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i6[1]}');UI.act('R41-06 B 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()")
    a4.wait_for_timeout(100);a4.evaluate(QF)
    a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i6[0]}');UI.act('R41-06 A 소명',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()")
    WAITQ(b4,2);SETTLE(a4,b4);a4.evaluate(QR)
    arB=b4.evaluate("UI.A.L.adm.ar")
    r={'a':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i6[0]}')).st"),'b':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i6[1]}')).st"),'ar':a4.evaluate("UI.A.L.adm.ar")==arB,'undo':a4.evaluate("UI.A.undo==null"),'rev':a4.evaluate(f"UI.rev()===JSON.parse(localStorage.getItem('{KEY}')).rev"),'t':'저장하지 못했습니다' in toast(a4)}
    ok(r=={'a':'issued','b':'done','ar':True,'undo':True,'rev':True,'t':True} and a4.evaluate(VER),'R41-06 실패 뒤 화면은 지금 저장본(다른 탭 수금 포함) '+json.dumps(r,ensure_ascii=False))
    b4.close()
    # R41-03: 초기화 저장 실패 → 저장본 · 화면 · 첨부 · 초기화 표지 그대로, 실패만 안내(잠금 없음 · 잠금)
    for mode in ('nolock','lock'):
        a4.reload();a4.wait_for_function(RDY,timeout=60000);a4.wait_for_timeout(300)
        i3=a4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
        a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i3}');UI.act('R41-03 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");a4.evaluate("UI.saveWait()")
        a4.evaluate("UI.att.put('fR413','data:text/plain;base64,QQ==')");a4.wait_for_timeout(200)
        rs0=a4.evaluate("localStorage.getItem('sdr-reset')")
        if mode=='nolock':a4.evaluate("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});0")
        a4.evaluate(QF);a4.evaluate("UI.ACT.reset()");a4.wait_for_timeout(600)
        r={'sv':ST4(a4,i3),'scr':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i3}')).st"),'att':a4.evaluate("UI.att.get('fR413').then(v=>!!v)"),'rs':a4.evaluate("localStorage.getItem('sdr-reset')")==rs0,'t':toast(a4)}
        a4.evaluate(QR)
        ok(r['sv']=='done' and r['scr']=='done' and r['att'] and r['rs'] and '초기화하지 못했습니다' in r['t'] and '복원했습니다' not in r['t'],f'R41-03 초기화 저장 실패({mode}) — 자료 · 첨부 · 표지 그대로 · 실패 안내 '+json.dumps(r,ensure_ascii=False))
        a4.evaluate("UI.ACT.reset()");a4.evaluate("UI.saveWait()");a4.wait_for_timeout(500)
        r={'sv':ST4(a4,i3),'att':a4.evaluate("UI.att.get('fR413').then(v=>!!v)"),'rs':a4.evaluate("localStorage.getItem('sdr-reset')")!=rs0,'t':'복원했습니다' in toast(a4)}
        ok(r['sv'] in (None,'issued') and not r['att'] and r['rs'] and r['t'],f'R41-03 다시 초기화({mode}) — 저장 확정 뒤 첨부 삭제 · 표지 · 완료 안내 '+json.dumps(r,ensure_ascii=False))
    # R41-02: 첨부 확인을 기다리던 판매 보고 임시 저장 — 그 사이 이 탭 저장이 대기 중이면 실행하지 않음 → 다른 탭의 상신 유지 · 작성 내용 보존
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4=pg4()
    TW=a4.evaluate("'w'+RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT')")
    a4.evaluate(f"UI.ACT.setMe({{id:'{TW}'}})");a4.evaluate("UI.saveWait()");b4.evaluate("UI.sync()")
    K=a4.evaluate(f"(()=>{{const ag=+'{TW}'.slice(1);const o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.ag===ag&&x.st==='none'&&x.cashL>0).sort((a,b)=>b.day-a.day)[0];return o?o.key:null;}})()")
    if K:
        a4.evaluate(f"location.hash='#/dsr/{K.replace('|','-')}'");a4.wait_for_timeout(600)
        a4.evaluate("UI.att.put('fR412','data:text/plain;base64,QQ==').then(()=>{UI.A.dsrEdit.att=[{k:'etc',nm:'r412.pdf',id:'fR412',type:'application/pdf'}];UI.render();})");a4.wait_for_timeout(300)
        # v0.20.4(R42-06): 순서 고정 — A 첨부 확인 멈춤 → B 상신 확정 → A 다른 처리 저장 대기 → A 첨부 확인 재개
        a4.evaluate("(()=>{const h=UI.att.has;UI.att.has=async id=>{await new Promise(r=>{window.__go=r;});return h(id);};})()")
        a4.fill('#dsrF input[name=memo]','R41-02 A 작성')
        a4.click('#dsrF button[value=save]');a4.wait_for_function("typeof window.__go==='function'",timeout=10000)
        b4.evaluate(f"(()=>{{UI.sync();const q='{K}'.split('|').map(Number),o=UI.A.L.dsr(q[0],q[1]);UI.act('R41-02 B 상신',S=>RV.dsrAct(UI.A.D,S,UI.A.L,'{K}','submit',{{rep:{{cash:o.cashL,dep:o.cashL,depDay:Math.min(UI.A.D.T,o.due),why:'',memo:'B'}},att:[{{k:'bank',nm:'b.pdf',id:'fB412',type:'application/pdf'}}]}}));}})()")
        SETTLE(b4);a4.wait_for_timeout(300)
        HOLD(b4,2500)
        a4.evaluate("UI.act('R41-02 A 다른 처리',S=>{S.dl.r412=1;})");WAITQ(b4,1)
        a4.evaluate("window.__go()");a4.wait_for_timeout(400);t=toast(a4)
        SETTLE(a4,b4)
        sv=a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return [(o.dsr['{K}']||{{}}).st,o.dl.r412||0];}})()")
        kept=a4.evaluate(f"((UI.A.dsrEdit&&UI.A.dsrEdit.memo)||(UI.A.dsrKeep[UI.kk('{K}')]||{{}}).memo||'')")
        ok(sv[0] in ('sub','rcv') and sv[1]==1 and '저장 중' in t and kept=='R41-02 A 작성','R41-02 첨부 확인 뒤 저장 대기 중이면 실행 안 함 → B 상신 유지 · A 작성 내용 보존 '+json.dumps([sv,t,kept],ensure_ascii=False))
    else:ok(False,'R41-02 시험 보고 없음')
    # ── GPT 42차 조치(v0.20.4) ──
    # R42-01: 다른 탭 사용자 전환이 먼저 저장된 뒤 이 탭 저장이 실패(또는 합침) → 이전 사용자의 입력 창을 닫고 세대 증가 → 이전 양식으로 등록 불가
    for fail in (True,False):
        a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000)
        a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4);b4.evaluate("UI.sync()");c4=pg4()
        a4.evaluate("location.hash='#/ac-gv'");a4.wait_for_timeout(400)
        a4.evaluate("UI.ACT.gvNew()");a4.wait_for_timeout(200);a4.fill('#gvF input[name=buyer]','R43 시험 구매처');a4.fill('#gvF input[name=amt]','100000')   # R43-06: 유효한 양식
        g0=a4.evaluate("UI.meGen")
        HOLD(c4,1200)
        b4.evaluate("UI.ACT.setMe({id:'u4'})")
        a4.wait_for_timeout(100)
        if fail:a4.evaluate(QF)
        a4.evaluate("UI.act('R42-01 A 다른 처리',S=>{S.dl.r421=1;})")
        WAITQ(c4,2);SETTLE(a4,b4);a4.evaluate(QR)
        t=toast(a4)
        if a4.locator('#gvF').count():a4.evaluate("document.querySelector('#gvF').requestSubmit()");a4.wait_for_timeout(400)
        r={'me':a4.evaluate("UI.A.S.me"),'gen':a4.evaluate("UI.meGen")>g0,'sheet':a4.evaluate("document.querySelector('#sheet').hidden"),
           'gv':a4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.some(x=>/상품권 판매를 등록/.test(x.m))"),'t':'사용자' in t}
        ok(r=={'me':'u4','gen':True,'sheet':True,'gv':False,'t':True},f"R42-01 {'저장 실패' if fail else '합쳐 저장'} 뒤 다른 탭 사용자로 바뀌면 이전 사용자 입력 창 닫음 · 세대 증가 · 등록 안 됨 "+json.dumps(r,ensure_ascii=False))
        c4.close()
    # R42-02: 남은 저장 51건 복구 중 첫 열쇠 지우기만 실패 → 다시 열어도 51건(처리 표지를 열쇠가 남아 있는 동안 보존)
    b4.close();a4.reload();a4.wait_for_function(RDY,timeout=60000)   # 다른 탭이 남은 저장을 먼저 합치지 않게 a4만
    a4.evaluate(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')),base=JSON.stringify(o.S);for(let i=0;i<51;i++){{const S=JSON.parse(base);S.log.push({{t:Date.now()+i,m:'R42-02 남은 '+i,u:S.me}});S.dl['p'+i]=1;localStorage.setItem('sdr-pend-x'+String(i).padStart(2,'0'),JSON.stringify({{asof:o.asof,base,S,t:Date.now()+i,id:'x'+i,rg:o.rg||null}}));}}}})()""")
    # 지우기가 실패하는 열쇠 = 가장 먼저 합쳐지는 열쇠(저장소 열쇠 순서의 첫 남은 저장) — 처리 표지가 가장 오래된 항목
    d4=cx4.new_page();d4.add_init_script("(()=>{const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));const f=ks.find(k=>k&&k.startsWith('sdr-pend-'));window.__fk=f;const P=Storage.prototype,r=P.removeItem;P.removeItem=function(k){if(k===f)throw new Error('rm');return r.call(this,k);};})()")
    d4.goto(URL+'#/dash');d4.wait_for_function(RDY,timeout=60000);d4.wait_for_timeout(500)
    LG2=f"JSON.parse(localStorage.getItem('{KEY}')).S.log.filter(x=>/^R42-02 남은/.test(x.m)).length"
    fk=d4.evaluate("window.__fk");fid='x'+str(int(fk[-2:]))
    r1=[d4.evaluate(LG2),d4.evaluate(PN),d4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).pd.includes('{fid}')")]
    d4.close();e4=pg4();e4.wait_for_timeout(300)
    r2=[e4.evaluate(LG2),e4.evaluate(PN),e4.evaluate(f"JSON.parse(localStorage.getItem('sdr-state-v5')).S.log.filter(x=>x.m==='R42-02 남은 {int(fk[-2:])}').length")]
    ok(r1==[51,1,True] and r2==[51,0,1],'R42-02 51건 복구 · 첫 열쇠 지우기 실패 → 다시 열어도 51건 · 같은 기록 1건 · 열쇠 정리 '+json.dumps([r1,r2]))
    e4.close();b4=pg4()
    # R42-03: 공휴일 이력 200건(같은 추가 · 해제 100쌍)에서 A가 같은 쌍을 한 번 더, B는 다른 날 추가 → 맨 앞 A 해제 · A 추가 · B 추가
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    HL="const h=(S.ops=S.ops||{}).hol=S.ops.hol||{x:{},log:[]};h.log=h.log||[];"
    ADD="{cc:'KR',d:%d,on:1,nm:'임시',why:'시험',by:'u7',at:5}";REL="{cc:'KR',d:%d,on:0,nm:'임시',why:'시험',by:'u7',at:5}"
    a4.evaluate("UI.act('R42-03 준비',S=>{"+HL+"h.log.length=0;for(let i=0;i<100;i++)h.log.push("+(REL%8)+","+(ADD%8)+");})");SETTLE(a4);b4.evaluate("UI.sync()")
    HOLD(c4,1200)
    b4.evaluate("UI.act('R42-03 B',S=>{"+HL+"h.log.unshift("+(ADD%9)+");if(h.log.length>200)h.log.length=200;})")
    a4.wait_for_timeout(100)
    a4.evaluate("UI.act('R42-03 A',S=>{"+HL+"h.log.unshift("+(REL%8)+","+(ADD%8)+");if(h.log.length>200)h.log.length=200;})")
    WAITQ(c4,2);SETTLE(a4,b4)
    r=a4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.ops.hol.log.slice(0,3).map(x=>x.d+':'+x.on).concat([JSON.parse(localStorage.getItem('{KEY}')).S.ops.hol.log.length])")
    ok(r==['8:0','8:1','9:1',200],'R42-03 200건 이력에서 같은 추가 · 해제 반복 → 최신 두 건 · 다른 탭 새 이력 순서 유지 '+json.dumps(r))
    c4.close()
    # R42-05: 초기 상태 저장은 성공, 첨부 지우기만 중단 → 완료 안내 대신 첨부 정리 실패 안내 · 다시 초기화하면 정리
    a4.reload();a4.wait_for_function(RDY,timeout=60000)
    a4.evaluate("UI.att.put('fR425','data:text/plain;base64,QQ==')");a4.wait_for_timeout(200)
    a4.evaluate("(()=>{const P=IDBObjectStore.prototype;for(const m of ['clear','openCursor']){P['__'+m]=P[m];P[m]=function(...a){const q=P['__'+m].apply(this,a);if(this.name==='f')try{this.transaction.abort();}catch(e){}return q;};}})()")   # 지우기 중단(전체 · 시각 기준 모두)
    a4.evaluate("UI.ACT.reset()");SETTLE(a4);a4.wait_for_timeout(500);t=toast(a4)
    f4=pg4();has=f4.evaluate("UI.att.get('fR425').then(v=>!!v)");f4.close()
    ok('첨부 정리는 완료하지 못했습니다' in t and '복원했습니다.' not in t.replace('복원했지만','') and has,'R42-05 첨부 지우기 중단 → 정리 실패 안내 · 첨부 남음 '+t)
    a4.evaluate("(()=>{const P=IDBObjectStore.prototype;for(const m of ['clear','openCursor'])if(P['__'+m])P[m]=P['__'+m];})()")
    a4.evaluate("UI.ACT.reset()");SETTLE(a4);a4.wait_for_timeout(500);t=toast(a4)
    ok('데모를 초기 상태로 복원했습니다' in t and not a4.evaluate("UI.att.get('fR425').then(v=>!!v)"),'R42-05 다시 초기화 → 첨부 정리 · 완료 안내 '+t)
    # ── GPT 43차 조치(v0.20.5) ──
    # R43-01: 같은 버전에서 두 탭이 차례로 저장(잠금 대기 A → B) — 두 저장 모두 성공하면 별도 관찰 탭에서 두 기록 · 최신 버전이 보임(8회 반복)
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    bad=[]
    for k in range(8):
        a4.evaluate("UI.sync()");b4.evaluate("UI.sync()")
        HOLD(c4)
        a4.evaluate(f"UI.act('R43-01 A {k}',S=>{{S.dl.r431a={k};}})");WAITQ(c4,1)
        b4.evaluate(f"UI.act('R43-01 B {k}',S=>{{S.dl.r431b={k};}})");WAITQ(c4,2)
        RELEASE();ra=a4.evaluate("UI.saveWait()");rb=b4.evaluate("UI.saveWait()");SETTLE(a4,b4)
        try:c4.wait_for_function(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return o.log.some(x=>x.m==='R43-01 A {k}')&&o.log.some(x=>x.m==='R43-01 B {k}');}})()",timeout=5000)
        except Exception:bad.append(k)
        if not(ra and rb):bad.append(('ret',k))
    rv=[q.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).rev") for q in (a4,b4,c4)]
    ok(not bad and len(set(rv))==1,'R43-01 차례로 저장한 두 탭의 기록이 8회 모두 남고 세 탭의 저장 버전 일치 '+json.dumps([bad,rv]))
    c4.close()
    # R43-02: 사용자 선택 창을 연 채 다른 탭이 같은 ADM을 철회 → 창을 닫으면 화면을 다시 그려 확정 단추가 사라짐 / 남은 이전 단추를 눌러도 철회 · 환입 유지
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000)
    a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4);b4.evaluate("UI.sync()")
    i2=a4.evaluate("(()=>{const f=UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued');return [f.id,f.i];})()")
    a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i2[0]}');UI.act('R43-02 소명 접수',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()");SETTLE(a4);b4.evaluate("UI.sync()")
    a4.evaluate(f"location.hash='#/doc/{i2[1]}'");a4.wait_for_timeout(500)
    btn=f"[data-act=adm][data-id='{i2[0]}'][data-to=upheld]"
    n0=a4.locator(btn).count();BTN=btn+':not(#r432)'
    a4.evaluate(f"(()=>{{const b=document.querySelector(\"{btn}\").cloneNode(true);b.id='r432';document.body.appendChild(b);}})()")   # 남은 이전 단추(다시 그리지 않은 화면 흉내)
    a4.click('[data-act=who]');a4.wait_for_timeout(300)
    ar0=b4.evaluate("UI.A.L.adm.ar")
    b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i2[0]}');UI.act('R43-02 B 철회',S=>RV.admSet(UI.A.D,S,f,'withdrawn'));}})()");SETTLE(b4);a4.wait_for_timeout(600)
    n1=a4.locator(BTN).count()
    a4.click('#sheet [data-act=sheetX]');a4.wait_for_timeout(400)
    n2=a4.locator(BTN).count()
    a4.click('#r432');SETTLE(a4);t=toast(a4)
    st=a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return (o.adm['{i2[0]}']||{{}}).st;}})()")
    r={'n':[n0,n1,n2],'st':st,'scr':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i2[0]}')).st"),'ar':a4.evaluate("UI.A.L.adm.ar")<ar0,'t':'상태가 바뀌었습니다' in t}
    ok(r=={'n':[1,1,0],'st':'withdrawn','scr':'withdrawn','ar':True,'t':True} and a4.evaluate(VER),'R43-02 선택 창을 닫으면 다시 그림 · 이전 확정 단추는 처리 안 함 · 철회 환입 유지 '+json.dumps(r,ensure_ascii=False))
    a4.evaluate("document.getElementById('r432')&&document.getElementById('r432').remove()")
    # R43-03: 초기화 정리가 늦어져도(첨부 저장소 연결 지연) 초기화 뒤 다른 탭이 저장한 증빙은 남고 초기화 전 첨부만 지움
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000)
    old_id=a4.evaluate("'f'+(Date.now()-60000).toString(36)+'old'");a4.evaluate(f"UI.att.put('{old_id}','data:text/plain;base64,QQ==')");a4.wait_for_timeout(200)
    e4=cx4.new_page()   # 연결이 늦는 탭: 첨부 저장소 연결 완료를 __dgo()까지 미룸
    e4.add_init_script("(()=>{const P=new Promise(z=>{window.__dgo=z;});const o=indexedDB.open.bind(indexedDB);indexedDB.open=(...a)=>{const r=o(...a);if(a[0]==='sdr-att'){Object.defineProperty(r,'onsuccess',{set(f){r.addEventListener('success',e=>P.then(()=>f(e)));},configurable:true});}return r;};})()")
    e4.goto(URL+'#/dash');e4.wait_for_function(RDY,timeout=60000);e4.wait_for_timeout(300)
    e4.evaluate("UI.ACT.reset()");SETTLE(e4)
    b4.wait_for_function("!!localStorage.getItem('sdr-reset')",timeout=10000);b4.wait_for_timeout(300)
    new_id=b4.evaluate("'f'+Date.now().toString(36)+'new'");b4.evaluate(f"UI.att.put('{new_id}','data:application/pdf;base64,QQ==')");b4.wait_for_timeout(200)
    has_new0=b4.evaluate(f"UI.att.has('{new_id}')")   # has: 탭 메모리가 아니라 저장소에서 확인
    e4.evaluate("window.__dgo&&window.__dgo()");e4.wait_for_timeout(800);t=toast(e4)
    r={'new':b4.evaluate(f"UI.att.has('{new_id}')"),'new0':has_new0,'old':b4.evaluate(f"UI.att.has('{old_id}')"),'t':'복원했습니다' in t}
    ok(r=={'new':True,'new0':True,'old':False,'t':True},'R43-03 늦은 초기화 정리 — 초기화 전 첨부만 지우고 초기화 뒤 증빙은 남김 '+json.dumps(r))
    e4.close()
    # R43-05: 첨부 저장소를 열 수 없으면 완료 안내 대신 정리 미완료
    b4.evaluate("UI.att.put('fR435','data:text/plain;base64,QQ==')");b4.wait_for_timeout(200)
    g4=cx4.new_page();g4.add_init_script("(()=>{const o=indexedDB.open.bind(indexedDB);indexedDB.open=(...a)=>{if(a[0]==='sdr-att')throw new DOMException('no','UnknownError');return o(...a);};})()")
    g4.goto(URL+'#/dash');g4.wait_for_function(RDY,timeout=60000);g4.wait_for_timeout(300)
    g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t=toast(g4)
    ok('첨부 정리는 완료하지 못했습니다' in t and b4.evaluate("UI.att.has('fR435')"),'R43-05 첨부 저장소 열기 실패 → 정리 미완료 안내 · 첨부 남음 '+t)
    g4.close()
    # R43-04: 발생 표지 없는 이전 판 이력 200건 — A가 별개 처리 뒤 실행 취소 대기, B의 공휴일 추가 먼저 확정 → B 이력 · 날짜 모두 남음
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    a4.evaluate(f"""(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));const h=(o.S.ops=o.S.ops||{{}}).hol=o.S.ops.hol||{{x:{{}},log:[]}};h.log=[];for(let i=0;i<100;i++)h.log.push({{cc:'KR',d:8,on:0,nm:'임시',why:'시험',by:'u7',at:5}},{{cc:'KR',d:8,on:1,nm:'임시',why:'시험',by:'u7',at:5}});o.rev='legacy'+Date.now();o.n=(o.n||0)+5;const js=JSON.stringify(o);localStorage.setItem('{KEY}',js);return UI.sdb&&UI.sdb.put(js);}})()""")
    for q in (a4,b4,c4):q.reload();q.wait_for_function(RDY,timeout=60000)
    a4.evaluate("UI.act('R43-04 A 별개 처리',S=>{S.dl.r434=1;})");SETTLE(a4);b4.evaluate("UI.sync()")
    HOLD(c4)
    b4.evaluate("UI.act('R43-04 B 공휴일',S=>{const h=S.ops.hol;h.x['KR|9']={on:1,nm:'임시2',why:'시험',by:'u7',at:6};h.log.unshift({cc:'KR',d:9,on:1,nm:'임시2',why:'시험',by:'u7',at:6});if(h.log.length>200)h.log.length=200;})");WAITQ(c4,1)
    a4.evaluate("UI.ACT.undo()");WAITQ(c4,2)
    SETTLE(a4,b4)
    r=a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S,h=o.ops.hol;return {{b:h.log.filter(x=>x.d===9).length,first:h.log[0].d,x:!!h.x['KR|9'],len:h.log.length,a:o.dl.r434||0,stamped:h.log.filter(x=>x._n).length}};}})()")
    ok(r=={'b':1,'first':9,'x':True,'len':200,'a':0,'stamped':1},'R43-04 표지 없는 이전 이력에서 실행 취소 → A 처리만 취소 · B 공휴일 · 이력 유지 · 표지는 새 한 건만 '+json.dumps(r))
    c4.close()
    # ── GPT 44차 조치(v0.20.6) ──
    STALE=lambda q:q.evaluate(f"(()=>{{const P=Storage.prototype;if(!P.__g)P.__g=P.getItem;window.__oldv=P.__g.call(localStorage,'{KEY}');window.__stale=true;P.getItem=function(k){{if(k==='{KEY}'&&window.__stale)return window.__oldv;return P.__g.call(this,k);}};}})()")   # 이 탭에만 저장본이 늦게 보임
    UNSTALE=lambda q:q.evaluate("(()=>{window.__stale=false;const P=Storage.prototype;if(P.__g)P.getItem=P.__g;})()")
    # R44-01a: 확정 뒤 정리 전에 창을 떠난 경우(남은 저장에 이미 확정된 저장 번호) · 저장 번호 없는 같은 남은 저장 — 다시 열어도 수금 기록 한 건
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.close()
    i1=a4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    a4.evaluate(f"window.__b0=JSON.parse(localStorage.getItem('{KEY}')).S")
    a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i1}');UI.act('R44-01 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");a4.evaluate("UI.saveWait()")
    for tag,withSid in (('a',True),('b',False)):
        a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));localStorage.setItem('sdr-pend-r441{tag}',JSON.stringify({{asof:o.asof,base:JSON.stringify(window.__b0),S:UI.A.S,t:Date.now(),id:'r441{tag}',sid:{'(UI.lastSid?UI.lastSid():"x")' if withSid else 'null'},rg:o.rg||null}}));}})()")
        d4=pg4();d4.wait_for_timeout(300)
        r=[d4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.filter(x=>x.m==='R44-01 수금').length"),d4.evaluate(PN),d4.evaluate(VER)]
        ok(r==[1,0,True],f"R44-01a 이미 확정된 처리의 남은 저장({'저장 번호 있음' if withSid else '저장 번호 없음 → 발생 표지로 한 건'}) → 수금 기록 1건 · 열쇠 정리 "+json.dumps(r))
        d4.close()
    # R44-01b: 부팅 복구 중 확정(localStorage) 쓰기 실패 → 남은 저장 유지 · 다음 탭에서 화면 · 저장본 모두 수금
    b4=pg4();i2=b4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    HOLD(a4);b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i2}');UI.act('R44-01b 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");WAITQ(a4,1)
    a4.close();b4.goto('about:blank');b4.close()   # 남은 저장만 남김(잠금은 a4가 닫히며 풀림)
    d4=cx4.new_page();d4.add_init_script("(()=>{const P=Storage.prototype,o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return o.call(this,k,v);};})()")
    d4.goto(URL+'#/dash');d4.wait_for_function(RDY,timeout=60000);d4.wait_for_timeout(500)
    r1=[d4.evaluate(PN),ST4(d4,i2)];d4.close()
    e4=pg4();e4.wait_for_timeout(300)
    r2=[e4.evaluate(PN),ST4(e4,i2),e4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i2}')).st"),e4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.filter(x=>x.m==='R44-01b 수금').length")]
    ok(r1[0]==1 and r1[1]!='done' and r2==[0,'done','done',1],'R44-01b 부팅 복구 쓰기 실패 → 남은 저장 유지 → 다음 탭에서 화면 · 저장본 수금 1건 '+json.dumps([r1,r2]))
    # R44-01c: 확정 쓰기 실패로 안내한 처리는 다른 탭의 다음 저장에 섞이지 않음
    a4=e4;b4=pg4()
    i3=a4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    a4.evaluate(QF);a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i3}');UI.act('R44-01c A 실패',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");SETTLE(a4);a4.evaluate(QR);t=toast(a4)
    b4.evaluate("UI.sync()");b4.evaluate("UI.act('R44-01c B',S=>{S.dl.r441c=1;})");SETTLE(b4)
    r=[ST4(b4,i3),b4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.some(x=>x.m==='R44-01c A 실패')"),'저장하지 못했습니다' in t]
    ok(r[0]!='done' and r[1] is False and r[2],'R44-01c 실패 안내한 수금은 다른 탭의 다음 저장에 섞이지 않음 '+json.dumps(r,ensure_ascii=False))
    # R44-02: 이전 판(n 없음) 저장본을 두 탭이 읽고 A → B 저장, B에는 이전 판 값이 한 번 늦게 보임 → 두 기록 · 세대 증가
    a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));delete o.n;delete o.sd;o.rev='legacy420';localStorage.setItem('{KEY}',JSON.stringify(o));return UI.sdb.put('null');}})()")
    c4=pg4()
    for q in (a4,b4):q.reload();q.wait_for_function(RDY,timeout=60000)
    HOLD(c4)
    a4.evaluate("UI.act('R44-02 A',S=>{S.dl.r442a=1;})");WAITQ(c4,1)
    b4.evaluate(f"(()=>{{const P=Storage.prototype;if(!P.__g)P.__g=P.getItem;window.__oldv=P.__g.call(localStorage,'{KEY}');window.__once=1;P.getItem=function(k){{if(k==='{KEY}'&&window.__once>0&&UI.pend()>0){{window.__once--;return window.__oldv;}}return P.__g.call(this,k);}};}})()")
    b4.evaluate("UI.act('R44-02 B',S=>{S.dl.r442b=1;})");WAITQ(c4,2)
    SETTLE(a4,b4)
    r=c4.evaluate(f"(async()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));const t=await UI.sdb.get();return [!!o.S.dl.r442a,!!o.S.dl.r442b,o.n,t&&t.n,o.S.log.some(x=>x.m==='R44-02 A'),o.S.log.some(x=>x.m==='R44-02 B')];}})()")
    ok(r==[True,True,2,2,True,True],'R44-02 이전 판 저장본에서 첫 동시 저장 · 이전 값이 늦게 보여도 두 기록 · 세대 2 '+json.dumps(r))
    UNSTALE(b4);c4.close()
    # R44-03: 다른 탭의 철회가 확정됐지만 이 탭에는 아직 안 보임 → 실제 「소명 기각 · 확정」을 눌러도 저장 단계에서 최신 상태와 대조해 처리 안 함
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000)
    a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4);b4.evaluate("UI.sync()")
    i4=a4.evaluate("(()=>{const f=UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued');return [f.id,f.i];})()")
    a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i4[0]}');UI.act('R44-03 소명',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()");SETTLE(a4);b4.evaluate("UI.sync()")
    a4.evaluate(f"location.hash='#/doc/{i4[1]}'");a4.wait_for_timeout(500)
    STALE(a4);ar0=b4.evaluate("UI.A.L.adm.ar")
    b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i4[0]}');UI.act('R44-03 B 철회',S=>RV.admSet(UI.A.D,S,f,'withdrawn'));}})()");SETTLE(b4);a4.wait_for_timeout(500)
    btn=f"#pg [data-act=adm][data-id='{i4[0]}'][data-to=upheld]"
    nb=a4.locator(btn).count()
    a4.evaluate("setTimeout(()=>{window.__stale=false;},400)");a4.click(btn);SETTLE(a4);t=toast(a4);UNSTALE(a4)
    r={'btn':nb,'st':ST4(a4,i4[0]),'scr':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i4[0]}')).st"),'ar':a4.evaluate("UI.A.L.adm.ar")<ar0,'log':a4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.some(x=>x.m==='소명을 기각하고 ADM을 확정했습니다.')"),'t':'먼저 바뀌어' in t}
    ok(r=={'btn':1,'st':'withdrawn','scr':'withdrawn','ar':True,'log':False,'t':True} and a4.evaluate(VER),'R44-03 늦게 보인 철회 — 이전 확정 단추는 저장 단계에서 거절 · 철회 환입 유지 · 기록 없음 '+json.dumps(r,ensure_ascii=False))
    # R44-04: 초기화 대기 중 다른 탭의 판매 보고 임시 저장 → 이전 세대라 저장 안 함 / 초기화 뒤 새 보고 · 증빙은 보존
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    TW4=b4.evaluate("'w'+RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT')");b4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(b4)
    K4=b4.evaluate(f"(()=>{{const ag=+'{TW4}'.slice(1);const o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.ag===ag&&x.st==='none').sort((a,b)=>b.day-a.day)[0];return o?o.key:null;}})()")
    SAVE=lambda fid,memo:f"(()=>{{const q='{K4}'.split('|').map(Number),o=UI.A.L.dsr(q[0],q[1]);UI.act('R44-04 임시 저장',S=>RV.dsrAct(UI.A.D,S,UI.A.L,'{K4}','save',{{rep:{{cash:o.cashL,dep:null,depDay:null,why:'',memo:'{memo}'}},att:[{{k:'bank',nm:'r44.pdf',id:'{fid}',type:'application/pdf'}}]}}));}})()"
    fid0=b4.evaluate("'f'+Date.now().toString(36)+'r44o'");b4.evaluate(f"UI.att.put('{fid0}','data:application/pdf;base64,QQ==')")
    HOLD(c4);a4.evaluate("UI.ACT.reset()");WAITQ(c4,1)
    b4.evaluate(SAVE(fid0,'초기화 전'));WAITQ(c4,2)
    SETTLE(a4,b4);b4.wait_for_timeout(500);t=toast(b4)
    r1={'dsr':b4.evaluate(f"(JSON.parse(localStorage.getItem('{KEY}')).S.dsr['{K4}']||{{}}).st||null"),'t':'초기화' in t}
    b4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(b4)
    fid1=b4.evaluate("'f'+Date.now().toString(36)+'r44n'");b4.evaluate(f"UI.att.put('{fid1}','data:application/pdf;base64,QQ==')");b4.wait_for_timeout(200)
    b4.evaluate(SAVE(fid1,'초기화 뒤'));SETTLE(b4)
    r2={'dsr':b4.evaluate(f"(JSON.parse(localStorage.getItem('{KEY}')).S.dsr['{K4}']||{{}}).st||null"),'att':c4.evaluate(f"UI.att.has('{fid1}')")}
    ok(r1['dsr'] is None and r1['t'] and r2=={'dsr':'draft','att':True},'R44-04 초기화 전 시작한 임시 저장은 저장 안 함 · 초기화 뒤 새 보고와 증빙은 보존 '+json.dumps([r1,r2],ensure_ascii=False))
    c4.close()
    # R44-05: 첨부 저장소 열기가 한 번만 실패 → 같은 탭에서 다시 초기화하면 정리 완료
    b4.evaluate("UI.att.put('fR445','data:text/plain;base64,QQ==')");b4.wait_for_timeout(200)
    g4=cx4.new_page();g4.add_init_script("(()=>{let n=0;const o=indexedDB.open.bind(indexedDB);indexedDB.open=(...a)=>{if(a[0]==='sdr-att'&&n++===0)throw new DOMException('no','UnknownError');return o(...a);};})()")
    g4.goto(URL+'#/dash');g4.wait_for_function(RDY,timeout=60000);g4.wait_for_timeout(300)
    g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t1=toast(g4)
    g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t2=toast(g4)
    ok('완료하지 못했습니다' in t1 and '데모를 초기 상태로 복원했습니다' in t2 and not b4.evaluate("UI.att.has('fR445')"),'R44-05 일시적 열기 실패 뒤 같은 탭 다시 초기화 → 정리 완료 '+json.dumps([t1,t2],ensure_ascii=False))
    g4.close()
    b4.close();a4.close();cx4.close()
    # R41-05: 원래 창 저장이 1.5초를 넘어도 새 창 안내와 원래 창 이동이 맞음 / 새 창이 취소한 요청은 열지 않음
    pg.reload();pg.wait_for_function(RDY,timeout=60000);go(pg,'tx')
    with cx.expect_page() as pi6:pg.click('#popBtn')
    pv=pi6.value;pv.wait_for_function(RDY,timeout=60000);go(pv,'st-age');pv.wait_for_timeout(300)
    HOLD(pg,2500);ev("UI.act('R41-05 대기',S=>{S.dl.r415=1;})")
    WAITQ(pg,1);pv.click('#popbar [data-act=popMain]');pv.wait_for_timeout(1900);t1=toast(pv);h1=ev("location.hash")   # 1.5초를 넘겨도 잠금 유지
    SETTLE(pg);pv.wait_for_timeout(600);t2=toast(pv);h2=ev("location.hash")
    ok('저장하는 중' in t1 and h1=='#/tx' and '열었습니다' in t2 and h2=='#/st-age' and '응답하지' not in t1+t2,'R41-05 저장 대기 답 → 새 창은 기다림 안내, 저장 뒤 원래 창 이동 · 새 창 「열었습니다」 '+json.dumps([t1,h1,t2,h2],ensure_ascii=False))
    go(pg,'tx');HOLD(pg,1500);ev("UI.act('R41-05 대기2',S=>{S.dl.r415=2;})")
    WAITQ(pg,1);pv.evaluate("opener.postMessage({sdrpop:'open',p:'st-age',id:'c415'},location.origin);setTimeout(()=>opener.postMessage({sdrpop:'cancel',id:'c415'},location.origin),300);0")
    pv.wait_for_timeout(700);SETTLE(pg);pg.wait_for_timeout(300)
    ok(ev("location.hash")=='#/tx','R41-05 새 창이 취소한 요청은 저장이 끝나도 열지 않음')
    pv.close()
    # R42-04: 기다리던 요청 — 새 창을 닫으면 끝남 / 같은 새 창의 다음 요청으로 바뀌면 앞 요청은 끝남(다음 요청이 메뉴 꺼짐으로 실패해도 앞 화면으로 이동 안 함)
    pg.reload();pg.wait_for_function(RDY,timeout=60000);go(pg,'tx')
    with cx.expect_page() as pi7:pg.click('#popBtn')
    pv=pi7.value;pv.wait_for_function(RDY,timeout=60000);go(pv,'st-age');pv.wait_for_timeout(300)
    HOLD(pg,2000);ev("UI.act('R42-04 대기',S=>{S.dl.r424=1;})");WAITQ(pg,1)
    pv.click('#popbar [data-act=popMain]');pv.wait_for_timeout(400);tw=toast(pv);pv.close()
    SETTLE(pg);pg.wait_for_timeout(300)
    ok('저장하는 중' in tw and ev("location.hash")=='#/tx','R42-04 새 창을 닫으면 기다리던 요청은 끝남(원래 창 이동 안 함) '+tw)
    with cx.expect_page() as pi8:pg.click('#popBtn')
    pv=pi8.value;pv.wait_for_function(RDY,timeout=60000);go(pv,'st-age');pv.wait_for_timeout(300)
    HOLD(p2,2000)
    p2.evaluate("(()=>{const c=UI.A.S.cfg;c.menu.off=Object.assign({},c.menu.off,{'au-adm':1});UI.act('R42-04 B 메뉴 끔',S=>{});})()")
    pg.wait_for_timeout(100);ev("UI.act('R42-04 대기2',S=>{S.dl.r424=2;})");WAITQ(p2,2)
    pv.click('#popbar [data-act=popMain]');pv.wait_for_timeout(300)
    go(pv,'au-adm');pv.wait_for_timeout(200);pv.click('#popbar [data-act=popMain]')
    SETTLE(pg,p2);pg.wait_for_timeout(500);t=toast(pv)
    ok(ev("location.hash")=='#/tx' and '열 수 없는' in t,'R42-04 다음 요청으로 바뀐 앞 요청은 끝남 · 다음 요청(메뉴 꺼짐)은 실패 안내 · 원래 창 그대로 '+json.dumps([ev("location.hash"),t],ensure_ascii=False))
    p2.evaluate("(()=>{const c=UI.A.S.cfg;c.menu.off={};UI.act('R42-04 메뉴 켬',S=>{});})()");SETTLE(p2);pv.close()
    cx3.close()
    ev("window.__cm=window.__cm||[];if(!window.__cmL){window.__cmL=1;const c=new BroadcastChannel('skydesk-pop');c.onmessage=e=>__cm.push(e.data);}0")
    p2.close()
    # 7) 영어 화면
    pe=page();pe.goto(URL+'&lang=en&pop=dash#/dash');pe.wait_for_function(RDY,timeout=60000);pe.wait_for_timeout(600)
    t=pe.inner_text('#popbar');ok('View-only window' in t and 'Open in the main window' in t and 'Updated' in t and 'Dashboard' in t,'7-1 영어 새 창 줄 '+t.replace('\n',' / '))
    pe.evaluate("UI.act('x',S=>{})");pe.wait_for_timeout(200);t=pe.inner_text('#toast')
    pe.click('#popbar [data-act=popMain]');pe.wait_for_timeout(300);t2=pe.inner_text('#toast')
    go(pe,'in-up');t3=pe.inner_text('#pg');ti=pe.evaluate("document.title")
    ok('view-only window' in t and 'no main window' in t2 and 'not shown in a new window' in t3 and 'view only' in ti and not pe.evaluate("/[가-힣]/.test(document.querySelector('#popbar').innerText+document.querySelector('#toast').innerText)"),'7-2 영어 안내(처리 막음 · 원래 창 없음 · 입력 화면 · 창 제목) '+json.dumps([t,t2,ti],ensure_ascii=False))
    pe.close()
    ok(ev("__cm.length===0"),'7-3 끝까지 Commercial 채널 메시지 0건')
    ok(not errs,'페이지 오류 없음'+(' — '+str(errs[:3]) if errs else ''))
    b.close()
srv.shutdown()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
