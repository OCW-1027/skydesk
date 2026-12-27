"""SkyDesk Revenue v0.19 화면 시험 — 화면 분리(새 창, 보기 전용) · 원래 창 연결 · 저장 세대 합치기
python3 tests/ui_x19_test.py  (dist/index.html을 이 시험이 띄운 로컬 HTTP로 제공, ASOF 기본 2026-12-05)
참고: Commercial tests/shot122 · 124 · 125 · 126 · 127(새 창 · 탭 · 늦은 저장)"""
import os,sys,threading,http.server,socketserver,functools,json,subprocess
from playwright.sync_api import sync_playwright
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.environ.get('RAS_DIST') or os.path.abspath(os.path.join(HERE,'..','dist'))   # RAS_DIST: 다른 빌드(예: 비교판)의 dist 폴더로 같은 시험을 실행
ASOF=os.environ.get('ASOF','2026-12-05')
# v0.20.8(R46-03): 실제 이전 버전(v0.20.6 = 커밋 5408456의 배포 사본)을 같은 출처의 /_v0206.html로 제공 — 저장소 이력에서 꺼낼 수 없으면 None(그때는 같은 형식을 손으로 만들어 시험)
OLD206=None
try:
    _o=subprocess.run(['git','show','5408456:revenue/index.html'],cwd=HERE,capture_output=True,timeout=60).stdout
    if b'SkyDesk Revenue v0.20.6' in _o:OLD206=_o
except Exception:pass
OLD204=None   # v0.20.10(R48-01 · 06): 실제 v0.20.4(커밋 421e48c — 저장 세대 n을 쓰지 않는 이전 버전)
try:
    _o=subprocess.run(['git','show','421e48c:revenue/index.html'],cwd=HERE,capture_output=True,timeout=60).stdout
    if b'SkyDesk Revenue v0.20.4' in _o:OLD204=_o
except Exception:pass
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        if self.path.startswith('/_v0204.html') and OLD204:
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(OLD204)));self.end_headers();self.wfile.write(OLD204);return
        if self.path.startswith('/_v0206.html') and OLD206:
            self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(OLD206)));self.end_headers();self.wfile.write(OLD206);return
        return super().do_GET()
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
    NOFONT=lambda c:(c.route('https://fonts.googleapis.com/**',lambda r:r.abort()),c.add_init_script(_settle.INIT),c)[2]   # v0.20.4(R42-06): 외부 글꼴 요청 차단
    NOFONT(cx)
    def page():
        q=cx.new_page();q.on('pageerror',lambda e:errs.append(str(e)));return q
    pg=page();pg.goto(URL+'#/dash');pg.wait_for_function(RDY,timeout=60000);pg.evaluate("localStorage.clear()");pg.goto(URL+'#/dash');pg.wait_for_function(RDY,timeout=60000);pg.wait_for_timeout(300)
    ev=lambda js,*a:pg.evaluate(js,*a)
    # v0.20.4(R42-06): 고정 대기 대신 잠금 획득 · 저장 확정을 직접 기다림
    # v0.20.5(R43-06): 잠금은 시간이 아니라 명시적으로 풂 — HOLD는 잠금을 실제로 잡은 뒤 돌아오고, WAITQ로 각 요청이 잠금 대기에 들어간 것을 확인한 뒤 RELEASE(또는 SETTLE)
    HELD=[]
    def HOLD(q,ms=None):
        for x in q.context.pages:TC(x)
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
    # v0.20.7: 저장 실패 주입 = 확정 장소 쓰기 실패 — IndexedDB 기록(sdr-state · kv) 쓰기 트랜잭션 중단 + (IndexedDB · 잠금이 없는 경로의 확정 장소인) localStorage 저장본 쓰기 오류
    QF="(()=>{const P=Storage.prototype;if(!P.__o)P.__o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return P.__o.call(this,k,v);};const I=IDBObjectStore.prototype;if(!I.__p)I.__p=I.put;I.put=function(...a){const q=I.__p.apply(this,a);if(this.name==='kv'){try{this.transaction.abort();}catch(e){}}return q;};})()"
    QR="(()=>{const P=Storage.prototype;if(P.__o)P.setItem=P.__o;const I=IDBObjectStore.prototype;if(I.__p)I.put=I.__p;})()"
    QFINIT=QF   # 새 탭을 열 때부터 주입(add_init_script)
    # 「이 탭은 다른 탭의 저장을 아직 못 봄」: 사본(localStorage) 읽기가 mode대로 돌아오고(old 이전 값 · null 빈 값), 알림으로 불러오기도 하지 않음 — 저장 단계(잠금 안, 확정 기록 읽기)는 그대로
    # 늦은 재관찰 시험: 화면 불러오기를 멈춘 채 원래 불러오기(UI.__sync)로 그 사본만 읽힘 — 멈춰 둔 사이 온 알림이 풀리는 순간 먼저 반영되는 경쟁을 없앰
    def STALE(q,mode='old',val=None):   # val: 돌려줄 값을 직접 지정(예: 훨씬 이전의 n 없는 값)
        q.evaluate("a=>{const m=a[0],P=Storage.prototype;if(!P.__g)P.__g=P.getItem;const old=a[1]!=null?a[1]:P.__g.call(localStorage,'sdr-state-v5');P.getItem=function(k){if(k==='sdr-state-v5'&&this===localStorage)return m==='sync'?P.__g.call(this,k):m==='null'?null:old;return P.__g.call(this,k);};if(!UI.__sync)UI.__sync=UI.sync;UI.sync=()=>false;}",[mode,val])
    def UNSTALE(q):
        q.evaluate("()=>{const P=Storage.prototype;if(P.__g)P.getItem=P.__g;if(UI.__sync){UI.sync=UI.__sync;UI.__sync=null;}}")
    REC="UI.sdb.get().then(g=>g&&g.S)"   # 확정 기록(IndexedDB)의 상태
    RAWHAS="id=>new Promise(r=>{const q=indexedDB.open('sdr-att');q.onsuccess=()=>{try{const g=q.result.transaction('f').objectStore('f').get(id);g.onsuccess=()=>r(g.result!=null);g.onerror=()=>r(false);}catch(e){r(false);}};q.onerror=()=>r(false);})"   # 첨부 저장소를 직접 확인
    def go(q,h):q.evaluate(f"location.hash='#/{h}'");q.wait_for_timeout(400)
    # v0.20.8(R46-05): 안내는 뜬 순간에 기록 — 표시 시간(3.5초)이 지나 숨겨진 뒤에 읽어도 검증할 수 있게. TC 기록 비움 · TL 그 뒤로 뜬 안내 전부(' | '로 이음). HOLD는 그 환경의 모든 탭 기록을 비움
    TREC="(()=>{window.__tl=[];const go=()=>{const e=document.querySelector('#toast');if(!e){setTimeout(go,30);return;}new MutationObserver(()=>{if(!e.hidden&&e.textContent)window.__tl.push(e.textContent);}).observe(e,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})()"
    cx.add_init_script(TREC)
    def TC(q):
        try:q.evaluate("window.__tl=[]")
        except Exception:pass
    TL=lambda q:q.evaluate("(window.__tl||[]).join(' | ')")
    toast=lambda q:q.evaluate("document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent")
    ok((lambda m:bool(m) and (int(m.group(1)),int(m.group(2)))>=(0,19))(__import__('re').search(r'Liberaura Revenue v(\d+)\.(\d+)',pg.inner_text('body'))),'빌드 v0.19 이후')
    # 0) Commercial 채널(skydesk-pop)에는 아무것도 보내지 않음 — 듣기 시작
    ev("window.__cm=[];window.__rv=[];const c=new BroadcastChannel('skydesk-pop');c.onmessage=e=>__cm.push(e.data);const r=new BroadcastChannel('skydesk-rv-pop');r.onmessage=e=>__rv.push(e.data);0")
    # 1) 「새 창」 단추 — PC 폭 · 입력 화면은 꺼짐 · 휴대폰 폭은 숨김
    ok(pg.is_visible('#popBtn') and not pg.is_disabled('#popBtn'),'1-1 대시보드에서 새 창 단추 표시 · 사용 가능')
    go(pg,'in-up');ok(pg.is_disabled('#popBtn'),'1-2 입력 화면(자료 업로드)에서는 새 창 단추 꺼짐')
    go(pg,'ad-user');ok(pg.is_disabled('#popBtn'),'1-3 설정 화면(계정 관리)에서도 꺼짐')
    ev("UI.ACT.popOpen()");pg.wait_for_timeout(300);ok('새 창으로 열 수 없습니다' in toast(pg) and len(cx.pages)==1,'1-4 입력 화면에서 직접 불러도 새 창을 열지 않고 안내')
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
    go(pp,'in-up');ok('새 창에서는 표시되지 않습니다' in pp.inner_text('#pg'),'5-2 새 창에서 입력 화면으로 가면 내용 대신 원래 창 안내')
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
    r=ev(f"""(async()=>{{const o0=JSON.parse(localStorage.getItem('{KEY}'));o0.S.dl.xb=1;delete o0.S.dl.del;o0.S.auth.seq={s0}+1;o0.S.log.push({{t:Date.now()-5,m:'X19 B 처리',u:'u1'}});o0.rev='otherTab';await UI.sdb.put(JSON.stringify(o0));   /* 다른 탭의 확정: 기록 + 사본(UI.sdb.put) */
      const S=UI.A.S;S.dl.xa=2;S.auth.seq={s0}+2;S.log.push({{t:Date.now(),m:'X19 A 처리',u:S.me}});S.v++;const ok=UI.saveS();await UI.saveWait();
      const o=JSON.parse(localStorage.getItem('{KEY}')).S;return {{ok,xa:o.dl.xa,xb:o.dl.xb,del:o.dl.del,same:o.dl.same,seq:o.auth.seq,la:o.log.some(x=>x.m==='X19 A 처리'),lb:o.log.some(x=>x.m==='X19 B 처리'),mem:S===UI.A.S?1:0,mxb:UI.A.S.dl.xb,n:UI.mergeN()}};}})()""")
    ok(r['ok'] and r['xa']==2 and r['xb']==1 and r['la'] and r['lb'] and r['mxb']==1 and r['n']==m0+1,'6-1 늦은 저장: 다른 탭이 먼저 저장한 기록을 지우지 않고 합침 '+json.dumps(r,ensure_ascii=False))
    ok(r['del'] is None and r['same']=='base' and r['seq']==s0+3,'6-2 삭제 표시 반영 · 일련번호는 양쪽이 올린 수의 합(v0.20.8 — 양쪽이 새 번호를 냈으면 겹치지 않게 뒤로) '+str(r['seq']-s0))
    pg.wait_for_timeout(300);ok('합쳐 저장' in toast(pg) and ev(VER),'6-3 합침 안내 · 합친 뒤 장부 검증 13개 일치')
    p2.wait_for_timeout(800);ok(p2.evaluate("UI.A.S.dl.xa===2&&UI.A.S.dl.xb===1"),'6-4 다른 탭도 합친 저장본을 불러옴')
    # 6-5(v0.20.7): 같은 기록을 다른 탭이 먼저 다르게 바꿨으면 이 탭의 처리는 거절 — 다른 탭 값 유지 · 이 탭 처리 · 기록 없음 · 최신 화면
    r=ev(f"""(async()=>{{const o0=JSON.parse(localStorage.getItem('{KEY}'));o0.S.dl.same='b';o0.S.log.push({{t:Date.now()-5,m:'X19 B 같은 건',u:'u1'}});o0.rev='otherTab2';await UI.sdb.put(JSON.stringify(o0));
      UI.act('X19 A 같은 건',S=>{{S.dl.same='a';S.dl.xc=3;}});const ok=await UI.saveWait();const g=await UI.sdb.get(),o=g.S;
      return {{ok,same:o.dl.same,xc:o.dl.xc||null,la:o.log.some(x=>x.m==='X19 A 같은 건'),lb:o.log.some(x=>x.m==='X19 B 같은 건'),mem:UI.A.S.dl.same,undo:UI.A.undo==null,rev:g.rev===UI.rev()}};}})()""")
    ok(r=={'ok':False,'same':'b','xc':None,'la':False,'lb':True,'mem':'b','undo':True,'rev':True} and '먼저 처리해' in toast(pg) and ev(VER),'6-5 같은 기록을 다른 탭이 먼저 바꿈 → 이 탭 처리 거절 · 다른 탭 값 유지 · 최신 화면 '+json.dumps(r,ensure_ascii=False))
    p2.wait_for_timeout(500)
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
    ok(r['h']=='#/dsr-my' and '새 창에서는 표시되지 않습니다' in r['t'] and r['ti'].startswith('작성 · 상신') and r['nm']=='작성 · 상신','R39-06 사용자 전환 뒤 실제 화면(작성 · 상신)에 분리 제외 · 제목 '+json.dumps(r,ensure_ascii=False))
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
    # v0.20.9(R47-01): 잠금 없는 경로는 「처음부터 잠금을 쓸 수 없는 브라우저」(별도 환경 — 확정 이력 없음, 사본이 확정 장소)에서 시험. IndexedDB를 쓰던 프로필에서 잠금만 없어진 탭은 저장을 거절(R47-01 시험)
    cxn0=b.new_context(viewport={'width':1440,'height':900});NOFONT(cxn0);cxn0.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});");cxn0.add_init_script(TREC)
    n3=cxn0.new_page();n3.on('pageerror',lambda e:errs.append(str(e)));n3.goto(URL+'#/dash');n3.wait_for_function(RDY,timeout=60000);n3.wait_for_timeout(300)
    for mode in ('nolock','lock'):
        q=n3 if mode=='nolock' else m3
        q.reload();q.wait_for_function(RDY,timeout=60000);q.wait_for_timeout(300)
        iy=q.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&['issued','upheld','disputed'].includes(UI.fst(f).st)).id")
        st0=q.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{iy}')).st")
        q.evaluate(QF)
        q.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{iy}');UI.act('R40-07 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");q.evaluate("UI.saveWait()");q.wait_for_timeout(300)
        r=q.evaluate(f"({{t:document.querySelector('#toast').innerText,u:!!document.querySelector('#toast [data-act=undo]'),st:UI.fst(UI.liveFs().find(x=>x.id==='{iy}')).st,undo:UI.A.undo==null,sv:JSON.parse(localStorage.getItem('sdr-state-v5')||'{{\"S\":{{\"adm\":{{}}}}}}').S.adm['{iy}']}})")
        ok('저장하지 못했습니다' in r['t'] and not r['u'] and r['st']==st0 and r['undo'] and 'R40-07 수금' not in r['t'],f'R40-07 저장 공간 오류({mode}) — 실패 안내 유지 · 실행 취소 없음 · 화면은 저장본 상태 '+json.dumps({k:r[k] for k in ('t','u','st','undo')},ensure_ascii=False))
    # ── GPT 41차 조치(v0.20.3) ── 새 프로필(cx4)에서 두 탭
    cx4=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx4);cx4.add_init_script(TREC)
    def pg4(h='dash'):
        q=cx4.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.goto(URL+'#/'+h);q.wait_for_function(RDY,timeout=60000);q.wait_for_timeout(300);return q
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
    STQ=lambda q,i:q.evaluate("i=>UI.sdb.get().then(g=>{const o=g&&typeof g==='object'?g:JSON.parse(localStorage.getItem('sdr-state-v5')||'null');return o&&o.S.adm[i]?o.S.adm[i].st:null;})",i)
    for mode in ('nolock','lock'):
        q=n3 if mode=='nolock' else a4
        q.reload();q.wait_for_function(RDY,timeout=60000);q.wait_for_timeout(300)
        i3=q.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
        q.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i3}');UI.act('R41-03 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");q.evaluate("UI.saveWait()")
        q.evaluate("UI.att.put('fR413','data:text/plain;base64,QQ==')");q.wait_for_timeout(200)
        rs0=q.evaluate("localStorage.getItem('sdr-reset')")
        q.evaluate(QF);q.evaluate("UI.ACT.reset()");q.evaluate("UI.saveWait()");q.wait_for_timeout(300)
        r={'sv':STQ(q,i3),'scr':q.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i3}')).st"),'att':q.evaluate("UI.att.get('fR413').then(v=>!!v)"),'rs':q.evaluate("localStorage.getItem('sdr-reset')")==rs0,'t':toast(q)}
        q.evaluate(QR)
        ok(r['sv']=='done' and r['scr']=='done' and r['att'] and r['rs'] and '초기화하지 못했습니다' in r['t'] and '복원했습니다' not in r['t'],f'R41-03 초기화 저장 실패({mode}) — 자료 · 첨부 · 표지 그대로 · 실패 안내 '+json.dumps(r,ensure_ascii=False))
        q.evaluate("UI.ACT.reset()");q.evaluate("UI.saveWait()");q.wait_for_timeout(500)
        r={'sv':STQ(q,i3),'att':q.evaluate("UI.att.get('fR413').then(v=>!!v)"),'rs':q.evaluate("localStorage.getItem('sdr-reset')")!=rs0,'t':'복원했습니다' in toast(q)}
        ok(r['sv'] in (None,'issued') and not r['att'] and r['rs'] and r['t'],f'R41-03 다시 초기화({mode}) — 저장 확정 뒤 첨부 삭제 · 표지 · 완료 안내 '+json.dumps(r,ensure_ascii=False))
    cxn0.close()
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
    # R42-05 · R45-06: 초기 상태 저장은 성공, 첨부 지우기만 중단 → 이 탭은 정리 미완료 안내 · 첨부는 아직 남음 → 다음에 여는 탭이 이어서 정리
    b4.close();a4.reload();a4.wait_for_function(RDY,timeout=60000)   # 이 탭만 — 다른 탭이 먼저 정리하지 않게
    a4.evaluate("UI.att.put('fR425','data:text/plain;base64,QQ==')");a4.wait_for_timeout(200)
    a4.evaluate("(()=>{const P=IDBObjectStore.prototype;for(const m of ['clear','openCursor']){P['__'+m]=P[m];P[m]=function(...a){const q=P['__'+m].apply(this,a);if(this.name==='f')try{this.transaction.abort();}catch(e){}return q;};}})()")   # 지우기 중단(전체 · 시각 기준 모두)
    TC(a4);a4.evaluate("UI.ACT.reset()");SETTLE(a4);a4.wait_for_timeout(500);t=TL(a4)
    ok('첨부 정리는 완료하지 못했습니다' in t and '복원했습니다.' not in t.replace('복원했지만','') and a4.evaluate(RAWHAS,'fR425'),'R42-05 첨부 지우기 중단 → 정리 미완료 안내 · 첨부 남음 '+t)
    f4=pg4();f4.wait_for_function("UI.att.has('fR425').then(v=>!v)",timeout=10000)
    ok(not f4.evaluate(RAWHAS,'fR425'),'R45-06 초기화한 탭이 마치지 못한 첨부 정리를 다음에 연 탭이 이어서 끝냄');f4.close()
    a4.evaluate("(()=>{const P=IDBObjectStore.prototype;for(const m of ['clear','openCursor'])if(P['__'+m])P[m]=P['__'+m];})()")
    a4.evaluate("UI.att.put('fR425b','data:text/plain;base64,QQ==')");a4.wait_for_timeout(200)
    TC(a4);a4.evaluate("UI.ACT.reset()");SETTLE(a4);a4.wait_for_timeout(500);t=TL(a4)
    ok('데모를 초기 상태로 복원했습니다' in t and not a4.evaluate(RAWHAS,'fR425b'),'R42-05 다시 초기화 → 첨부 정리 · 완료 안내 '+t)
    b4=pg4()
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
    TC(g4);g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t=TL(g4)
    b4.wait_for_function("UI.att.has('fR435').then(v=>!v)",timeout=10000)
    ok('첨부 정리는 완료하지 못했습니다' in t and not b4.evaluate(RAWHAS,'fR435'),'R43-05 첨부 저장소 열기 실패 → 이 탭은 정리 미완료 안내 · 초기화를 본 다른 탭이 이어서 정리(R45-06) '+t)
    g4.close()
    # R43-04: 발생 표지 없는 이전 버전 이력 200건 — A가 별개 처리 뒤 실행 취소 대기, B의 공휴일 추가 먼저 확정 → B 이력 · 날짜 모두 남음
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
    # R44-01b: 부팅 복구 중 확정 쓰기 실패 → 남은 저장 유지 · 다음 탭에서 화면 · 저장본 모두 수금
    b4=pg4();i2=b4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    HOLD(a4);b4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i2}');UI.act('R44-01b 수금',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");WAITQ(a4,1)
    a4.close();b4.goto('about:blank');b4.close()   # 남은 저장만 남김(잠금은 a4가 닫히며 풀림)
    d4=cx4.new_page();d4.add_init_script(QFINIT)   # 부팅 복구의 확정 쓰기 실패
    d4.goto(URL+'#/dash');d4.wait_for_function(RDY,timeout=60000);d4.wait_for_timeout(500)
    r1=[d4.evaluate(PN),d4.evaluate(f"UI.sdb.get().then(g=>g&&g.S.adm['{i2}']?g.S.adm['{i2}'].st:null)")];d4.close()
    e4=pg4();e4.wait_for_timeout(300)
    r2=[e4.evaluate(PN),ST4(e4,i2),e4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i2}')).st"),e4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.filter(x=>x.m==='R44-01b 수금').length")]
    ok(r1[0]==1 and r1[1]!='done' and r2==[0,'done','done',1],'R44-01b 부팅 복구 쓰기 실패 → 남은 저장 유지 → 다음 탭에서 화면 · 저장본 수금 1건 '+json.dumps([r1,r2]))
    # R44-01c: 확정 쓰기 실패로 안내한 처리는 다른 탭의 다음 저장에 섞이지 않음
    a4=e4;b4=pg4()
    i3=a4.evaluate("UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued').id")
    TC(a4);a4.evaluate(QF);a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i3}');UI.act('R44-01c A 실패',S=>RV.admSet(UI.A.D,S,f,'done'));}})()");SETTLE(a4);a4.evaluate(QR);t=TL(a4)
    b4.evaluate("UI.sync()");b4.evaluate("UI.act('R44-01c B',S=>{S.dl.r441c=1;})");SETTLE(b4)
    r=[ST4(b4,i3),b4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.log.some(x=>x.m==='R44-01c A 실패')"),'저장하지 못했습니다' in t]
    ok(r[0]!='done' and r[1] is False and r[2],'R44-01c 실패 안내한 수금은 다른 탭의 다음 저장에 섞이지 않음 '+json.dumps(r,ensure_ascii=False))
    # R44-02: 이전 버전(n 없음) 저장본을 두 탭이 읽고 A → B 저장, B에는 이전 버전 값이 한 번 늦게 보임 → 두 기록 · 세대 증가
    a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));delete o.n;delete o.sd;delete o.f;delete o.leg;delete o.rg;delete o.rt;o.rev='legacy420';localStorage.setItem('{KEY}',JSON.stringify(o));return UI.sdb.put('null');   /* 사본 = 이전 버전 형식, 확정 기록 없음 */}})()")
    c4=pg4()
    for q in (a4,b4):q.reload();q.wait_for_function(RDY,timeout=60000)
    HOLD(c4)
    a4.evaluate("UI.act('R44-02 A',S=>{S.dl.r442a=1;})");WAITQ(c4,1)
    b4.evaluate(f"(()=>{{const P=Storage.prototype;if(!P.__g)P.__g=P.getItem;window.__oldv=P.__g.call(localStorage,'{KEY}');window.__once=1;P.getItem=function(k){{if(k==='{KEY}'&&window.__once>0&&UI.pend()>0){{window.__once--;return window.__oldv;}}return P.__g.call(this,k);}};}})()")
    b4.evaluate("UI.act('R44-02 B',S=>{S.dl.r442b=1;})");WAITQ(c4,2)
    SETTLE(a4,b4)
    r=c4.evaluate(f"(async()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));const t=await UI.sdb.get();return [!!o.S.dl.r442a,!!o.S.dl.r442b,o.n,t&&t.n,o.S.log.some(x=>x.m==='R44-02 A'),o.S.log.some(x=>x.m==='R44-02 B')];}})()")
    ok(r==[True,True,2,2,True,True],'R44-02 이전 버전 저장본에서 첫 동시 저장 · 이전 값이 늦게 보여도 두 기록 · 세대 2 '+json.dumps(r))
    b4.evaluate("(()=>{const P=Storage.prototype;if(P.__g)P.getItem=P.__g;})()");c4.close()
    # R44-03 · R45-07: 같은 ADM — B의 철회(실제 단추)가 먼저, A의 이전 화면 「소명 기각 · 확정」(실제 단추)이 다음 순서로 잠금 대기 → A는 저장 단계에서 거절
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4);b4.evaluate("UI.sync()")
    def DISP(tag):   # 소명 접수 상태의 ADM 하나를 만들고 두 탭이 그 거래 상세를 엶
        i=a4.evaluate("(()=>{const f=UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued'&&!f.rj&&!f.unk);return [f.id,f.i];})()")
        a4.evaluate(f"(()=>{{const f=UI.liveFs().find(x=>x.id==='{i[0]}');UI.act('{tag} 소명',S=>RV.admSet(UI.A.D,S,f,'disputed'));}})()");SETTLE(a4);b4.evaluate("UI.sync()")
        for q in (a4,b4):q.evaluate(f"location.hash='#/doc/{i[1]}'");q.wait_for_timeout(500)
        return i
    BTN=lambda i,to:f"#pg [data-act=adm][data-id='{i}'][data-to={to}]"
    UPL="JSON.parse(localStorage.getItem('sdr-state-v5')).S.log.filter(x=>x.m==='소명을 기각하고 ADM을 확정했습니다.').length"
    i4=DISP('R44-03');ar0=b4.evaluate("UI.A.L.adm.ar");up0=a4.evaluate(UPL)
    HOLD(c4)
    b4.click(BTN(i4[0],'withdrawn'));WAITQ(c4,1)
    a4.click(BTN(i4[0],'upheld'));WAITQ(c4,2)
    SETTLE(b4,a4);t=TL(a4)
    r={'st':ST4(a4,i4[0]),'rec':a4.evaluate(f"UI.sdb.get().then(g=>g.S.adm['{i4[0]}'].st)"),'scr':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i4[0]}')).st"),'ar':a4.evaluate("UI.A.L.adm.ar")<ar0,'log':a4.evaluate(UPL)-up0,'t':'먼저 처리해' in t}
    ok(r=={'st':'withdrawn','rec':'withdrawn','scr':'withdrawn','ar':True,'log':0,'t':True} and a4.evaluate(VER),'R44-03 철회 뒤 이전 화면의 확정(실제 단추) → 저장 단계에서 거절 · 철회 환입 유지 · 확정 기록 없음 '+json.dumps(r,ensure_ascii=False))
    # R45-03: 같은 순서에서 A가 잠금 대기 중 실제로 다른 문서로 떠남 → 남은 저장은 다른 탭 · 새 탭 부팅 어느 쪽이 처리해도 철회를 뒤집지 않음
    i5=DISP('R45-03');ar0=b4.evaluate("UI.A.L.adm.ar");up0=a4.evaluate(UPL)
    HOLD(c4)
    b4.click(BTN(i5[0],'withdrawn'));WAITQ(c4,1)
    a4.click(BTN(i5[0],'upheld'));WAITQ(c4,2)
    a4.goto('about:blank')   # 실제 문서 이탈 → 남은 저장
    c4.wait_for_function(PN+">0",timeout=20000)
    left=c4.evaluate("(()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('sdr-pend-'));return k?localStorage.getItem(k):null;})()")
    SETTLE(b4);b4.wait_for_function(PN+"===0",timeout=20000);SETTLE(b4)
    r={'left':bool(left),'st':ST4(b4,i5[0]),'ar':b4.evaluate("UI.A.L.adm.ar")<ar0,'log':b4.evaluate(UPL)-up0,'pend':b4.evaluate(PN)}
    ok(r=={'left':True,'st':'withdrawn','ar':True,'log':0,'pend':0} and b4.evaluate(VER),'R45-03 떠난 탭의 남은 확정 처리(다른 탭이 처리) → 철회 · 환입 유지 · 확정 기록 없음 '+json.dumps(r))
    # R45-03(검수 재현 순서): B의 철회가 확정된 뒤, 아직 잠금을 얻지 못한 A가 떠남 → 남은 저장을 B가 처리해도 철회 유지
    a4=pg4();i6=DISP('R45-03b');ar0=b4.evaluate("UI.A.L.adm.ar");up0=b4.evaluate(UPL)
    HOLD(c4)
    b4.click(BTN(i6[0],'withdrawn'));WAITQ(c4,1)
    c4.evaluate("()=>{window.__hold2=navigator.locks.request('sdr-state-v5-save',()=>new Promise(r=>{window.__rel2=r;setTimeout(r,60000);}));}");WAITQ(c4,2)   # B 다음 순서로 잠금을 한 번 더 잡아 A를 기다리게 함
    a4.click(BTN(i6[0],'upheld'));WAITQ(c4,3)
    RELEASE();b4.wait_for_function(f"UI.sdb.get().then(g=>g.S.adm['{i6[0]}'].st==='withdrawn')",timeout=20000)   # B 철회 확정
    a4.goto('about:blank');c4.wait_for_function(PN+">0",timeout=20000)   # A는 잠금을 얻기 전에 떠남
    c4.evaluate("()=>{window.__rel2&&window.__rel2();}");b4.wait_for_function(PN+"===0",timeout=20000);SETTLE(b4)
    r={'rec':b4.evaluate(f"UI.sdb.get().then(g=>g.S.adm['{i6[0]}'].st)"),'scr':b4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i6[0]}')).st"),'ar':b4.evaluate("UI.A.L.adm.ar")<ar0,'log':b4.evaluate(UPL)-up0,'pend':b4.evaluate(PN)}
    ok(r=={'rec':'withdrawn','scr':'withdrawn','ar':True,'log':0,'pend':0} and b4.evaluate(VER),'R45-03 B 철회 확정 뒤 잠금 대기 중이던 A가 떠남 → 남은 확정 처리는 버림 · 철회 환입 유지 '+json.dumps(r))
    if left:   # 같은 남은 저장을 새 번호로 다시 두고 새 탭 부팅이 처리(부팅 복구 경로)
        b4.close();c4.evaluate("js=>{const j=JSON.parse(js);j.id='r453boot';j.sid=null;localStorage.setItem('sdr-pend-r453boot',JSON.stringify(j));}",left);c4.close()
        d4=pg4();d4.wait_for_timeout(300)
        r={'st':ST4(d4,i5[0]),'rec':d4.evaluate(f"UI.sdb.get().then(g=>g.S.adm['{i5[0]}'].st)"),'scr':d4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{i5[0]}')).st"),'log':d4.evaluate(UPL)-up0,'pend':d4.evaluate(PN)}
        ok(r=={'st':'withdrawn','rec':'withdrawn','scr':'withdrawn','log':0,'pend':0} and d4.evaluate(VER),'R45-03 새 탭 부팅 복구 → 철회 유지 · 확정 기록 없음 · 열쇠 정리 '+json.dumps(r))
        d4.close()
    a4=pg4();b4=pg4()
    # R44-04: 초기화 대기 중 다른 탭의 판매 보고 임시 저장 → 이전 세대라 저장 안 함 / 초기화 뒤 새 보고 · 증빙은 보존
    a4.reload();a4.wait_for_function(RDY,timeout=60000);b4.reload();b4.wait_for_function(RDY,timeout=60000);c4=pg4()
    TW4=b4.evaluate("'w'+RV.AGS.BRL.find(a=>RV.AG[a].id==='BR-NRT')");b4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(b4)
    K4=b4.evaluate(f"(()=>{{const ag=+'{TW4}'.slice(1);const o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.ag===ag&&x.st==='none').sort((a,b)=>b.day-a.day)[0];return o?o.key:null;}})()")
    SAVE=lambda fid,memo:f"(()=>{{const q='{K4}'.split('|').map(Number),o=UI.A.L.dsr(q[0],q[1]);UI.act('R44-04 임시 저장',S=>RV.dsrAct(UI.A.D,S,UI.A.L,'{K4}','save',{{rep:{{cash:o.cashL,dep:null,depDay:null,why:'',memo:'{memo}'}},att:[{{k:'bank',nm:'r44.pdf',id:'{fid}',type:'application/pdf'}}]}}));}})()"
    fid0=b4.evaluate("'f'+Date.now().toString(36)+'r44o'");b4.evaluate(f"UI.att.put('{fid0}','data:application/pdf;base64,QQ==')")
    HOLD(c4);a4.evaluate("UI.ACT.reset()");WAITQ(c4,1)
    b4.evaluate(SAVE(fid0,'초기화 전'));WAITQ(c4,2)
    SETTLE(a4,b4);b4.wait_for_timeout(500);t=TL(b4)
    r1={'dsr':b4.evaluate(f"(JSON.parse(localStorage.getItem('{KEY}')).S.dsr['{K4}']||{{}}).st||null"),'t':'초기화' in t}
    b4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(b4)
    fid1=b4.evaluate("'f'+Date.now().toString(36)+'r44n'");b4.evaluate(f"UI.att.put('{fid1}','data:application/pdf;base64,QQ==')");b4.wait_for_timeout(200)
    b4.evaluate(SAVE(fid1,'초기화 뒤'));SETTLE(b4)
    r2={'dsr':b4.evaluate(f"(JSON.parse(localStorage.getItem('{KEY}')).S.dsr['{K4}']||{{}}).st||null"),'att':c4.evaluate(f"UI.att.has('{fid1}')")}
    ok(r1['dsr'] is None and r1['t'] and r2=={'dsr':'draft','att':True},'R44-04 초기화 전 시작한 임시 저장은 저장 안 함 · 초기화 뒤 새 보고와 증빙은 보존 '+json.dumps([r1,r2],ensure_ascii=False))
    c4.close()
    # R44-05: 첨부 저장소 열기가 한 번만 실패 → 같은 탭에서 다시 초기화하면 정리 완료
    b4.evaluate("UI.att.put('fR445','data:text/plain;base64,QQ==')");b4.wait_for_timeout(200)
    g4=cx4.new_page();g4.add_init_script("(()=>{window.__fa=1;const o=indexedDB.open.bind(indexedDB);indexedDB.open=(...a)=>{if(a[0]==='sdr-att'&&window.__fa)throw new DOMException('no','UnknownError');return o(...a);};})()")   # __fa를 끌 때까지 첨부 저장소 열기 실패
    g4.goto(URL+'#/dash');g4.wait_for_function(RDY,timeout=60000);g4.wait_for_timeout(300)
    TC(g4);g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t1=TL(g4)
    g4.evaluate("window.__fa=0");b4.evaluate("UI.att.put('fR445b','data:text/plain;base64,QQ==')");b4.wait_for_timeout(200)
    TC(g4);g4.evaluate("UI.ACT.reset()");SETTLE(g4);g4.wait_for_timeout(500);t2=TL(g4)
    ok('완료하지 못했습니다' in t1 and '데모를 초기 상태로 복원했습니다' in t2 and not b4.evaluate(RAWHAS,'fR445') and not b4.evaluate(RAWHAS,'fR445b'),'R44-05 일시적 열기 실패 뒤 같은 탭 다시 초기화 → 정리 완료 '+json.dumps([t1,t2],ensure_ascii=False))
    g4.close()
    # ── GPT 45차 조치(v0.20.7) ──
    def BOTH():
        for q in (a4,b4):q.reload();q.wait_for_function(RDY,timeout=60000)
        a4.wait_for_timeout(300)
    # R45-01 · 02: 확정 장소는 IndexedDB 기록 — B의 사본 읽기가 이전 값 / 빈 값이어도 A가 먼저 확정한 처리 · 기록을 지우지 않음
    for mode in ('old','null'):
        BOTH();c4=pg4()
        HOLD(c4)
        a4.evaluate(f"UI.act('R45-02 A {mode}',S=>{{S.dl.r45a{mode}=1;}})");WAITQ(c4,1)
        STALE(b4,mode)
        b4.evaluate(f"UI.act('R45-02 B {mode}',S=>{{S.dl.r45b{mode}=1;}})");WAITQ(c4,2)
        SETTLE(a4,b4);UNSTALE(b4)
        r=c4.evaluate(f"UI.sdb.get().then(g=>[g.S.log.filter(x=>x.m==='R45-02 A {mode}').length,g.S.log.filter(x=>x.m==='R45-02 B {mode}').length,!!g.S.dl.r45a{mode},!!g.S.dl.r45b{mode}])")
        try:c4.wait_for_function(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return !!o.dl.r45a{mode}&&!!o.dl.r45b{mode};}})()",timeout=5000);ls=[True,True]   # 사본도 최신(다른 탭에는 조금 늦게 보일 수 있음)
        except Exception:ls=[False,False]
        ok(r==[1,1,True,True] and ls==[True,True],f"R45-01 · 02 B에 사본이 {'이전 값으로' if mode=='old' else '빈 값으로'} 보여도 A · B 처리와 기록 모두 확정 "+json.dumps([r,ls]))
        c4.close()
    # 사본(localStorage)만 쓰지 못하는 경우: 저장은 성공(확정은 기록) — 다른 탭은 알림을 받고 확정 기록에서 불러오고, 새로 여는 탭도 확정본으로 시작
    BOTH()
    a4.evaluate("(()=>{const P=Storage.prototype;if(!P.__o)P.__o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return P.__o.call(this,k,v);};})()")
    TC(a4);a4.evaluate("UI.act('R45 사본 실패',S=>{S.dl.r45c=1;})");ra=a4.evaluate("UI.saveWait()");a4.wait_for_timeout(300);t=TL(a4)
    b4.wait_for_function("UI.A.S.dl.r45c===1",timeout=10000)
    c4=pg4();rc=[c4.evaluate("UI.A.S.dl.r45c===1"),c4.evaluate(f"!JSON.parse(localStorage.getItem('{KEY}')).S.dl.r45c")]
    a4.evaluate(QR)
    ok(ra is True and 'R45 사본 실패' in t and rc==[True,True],'R45 사본 쓰기 실패 — 저장 성공 · 다른 탭은 확정 기록에서 불러옴 · 새 탭도 확정본으로 시작(사본은 이전 값) '+json.dumps([ra,t,rc],ensure_ascii=False))
    b4.evaluate("UI.act('R45 사본 회복',S=>{S.dl.r45d=1;})");SETTLE(b4)
    try:c4.wait_for_function(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')).S;return o.dl.r45c===1&&o.dl.r45d===1;}})()",timeout=5000);lsok=True
    except Exception:lsok=False
    ok(lsok,'R45 다음 저장에서 사본도 최신으로')
    c4.close()
    # v0.20.9(R47-01): IndexedDB를 쓰던 프로필에서 잠금(Web Locks)만 없는 탭은 사본에 확정하지 않고 거절(이전: 사본에 저장하고 다음 탭이 받아들임 — 확정 기록과 갈라질 수 있었음)
    BOTH()
    a4.evaluate("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});0")
    cp0=a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));return [o.n,o.rev];}})()")
    TC(a4);a4.evaluate("UI.act('R45 잠금 없는 탭',S=>{S.dl.r45n=1;})");a4.wait_for_timeout(300);t=TL(a4)
    b4.evaluate("UI.act('R45 잠금 있는 탭',S=>{S.dl.r45m=1;})");SETTLE(b4)
    r=b4.evaluate("UI.sdb.get().then(g=>[g.S.dl.r45n||0,g.S.dl.r45m||0,g.S.log.filter(x=>x.m==='R45 잠금 없는 탭').length,g.S.log.filter(x=>x.m==='R45 잠금 있는 탭').length])")
    ok(r==[0,1,0,1] and '저장소를 읽지 못해' in t and 'R45 잠금 없는 탭' not in t and a4.evaluate("UI.A.S.dl.r45n||0")==0,'R47-01 IndexedDB 프로필의 잠금 없는 탭 — 저장 거절(성공 안내 없음 · 화면 복원), 다른 탭 저장은 정상 '+json.dumps([r,t],ensure_ascii=False))
    # 사본의 저장 세대가 기록보다 큰 값(이전 버전 중 n을 쓰던 탭이 사본에만 저장)은 여전히 받아들임
    BOTH();STALE(b4,'sync')
    a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));o.n=o.n+1;o.rev='foreign47';delete o.cp;o.S.dl.r45f=1;o.S.log.push({{t:Date.now(),m:'R45 사본에만 저장',u:o.S.me}});localStorage.setItem('{KEY}',JSON.stringify(o));}})()")
    b4.evaluate("UI.act('R45 그 뒤 저장',S=>{S.dl.r45g=1;})");SETTLE(b4);UNSTALE(b4)
    r=b4.evaluate("UI.sdb.get().then(g=>[g.S.dl.r45f||0,g.S.dl.r45g||0,g.S.log.filter(x=>x.m==='R45 사본에만 저장').length,g.S.log.filter(x=>x.m==='R45 그 뒤 저장').length])")
    ok(r==[1,1,1,1],'R45 저장 세대가 더 큰 사본(사본에만 확정한 값)은 기록이 받아들여 두 처리 모두 남음 '+json.dumps(r))
    # IndexedDB · 잠금을 처음부터 쓸 수 없는 브라우저(확정 이력 없음)는 이전처럼 사본이 확정 장소
    cxn=b.new_context(viewport={'width':1440,'height':900});NOFONT(cxn);cxn.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});")
    n4=cxn.new_page();n4.on('pageerror',lambda e:errs.append(str(e)));n4.goto(URL+'#/dash');n4.wait_for_function(RDY,timeout=60000);n4.wait_for_timeout(300)
    n4.evaluate("UI.act('R47-01 잠금 없는 브라우저',S=>{S.dl.r47l=1;})");n4.wait_for_timeout(300)
    n4.reload();n4.wait_for_function(RDY,timeout=60000);n4.wait_for_timeout(300)
    r=n4.evaluate(f"[UI.A.S.dl.r47l||0,localStorage.getItem('sdr-cp'),JSON.parse(localStorage.getItem('{KEY}')).cp]")
    ok(r==[1,None,0],'R47-01 잠금을 처음부터 쓸 수 없는 브라우저 — 사본에 저장 · 다시 열어도 유지(확정 이력 표지 없음) '+json.dumps(r))
    cxn.close()
    # R45-04: 이전 버전 저장본(n 없음 · 확정 기록 없음)에서 첫 확정이 새 탭의 부팅 복구 → 그 뒤 이전 값만 보이는 탭이 저장해도 복구한 기록이 남음
    a4.reload();a4.wait_for_function(RDY,timeout=60000)
    a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));for(const k of ['n','sd','f','leg','rg','rt','pd','cp'])delete o[k];delete o.S._g;o.rev='legacy454';localStorage.setItem('{KEY}',JSON.stringify(o));return UI.sdb.put('null');}})()")   # 세대 표시(_g)도 없는 값 — v0.20.8 이전의 저장본(표시가 있으면 v0.20.10부터 열려 있는 다른 탭이 곧바로 확정함)
    a4.close();b4.reload();b4.wait_for_function(RDY,timeout=60000);STALE(b4,'old')
    b4.evaluate(f"(()=>{{const o=JSON.parse(Storage.prototype.__g.call(localStorage,'{KEY}'));const S=JSON.parse(JSON.stringify(o.S));S.log.push({{t:Date.now(),m:'R45-04 복구분',u:S.me}});S.dl.r454c=1;localStorage.setItem('sdr-pend-r454',JSON.stringify({{asof:o.asof,base:JSON.stringify(o.S),S,t:Date.now(),id:'r454',sid:null,rg:null}}));}})()")
    c4=pg4();r0=c4.evaluate("UI.sdb.get().then(g=>[g.n,g.leg,g.S.dl.r454c||0])")
    b4.evaluate("UI.act('R45-04 B',S=>{S.dl.r454b=1;})");SETTLE(b4);UNSTALE(b4)
    r=c4.evaluate("UI.sdb.get().then(g=>[g.n,g.S.dl.r454c||0,g.S.dl.r454b||0,g.S.log.filter(x=>x.m==='R45-04 복구분').length,g.S.log.filter(x=>x.m==='R45-04 B').length])")
    ok(r0==[1,['legacy454'],1] and r==[2,1,1,1,1],'R45-04 이전 버전에서 첫 확정이 부팅 복구 — 넘어선 이전 값을 기록에 적고, 이전 값만 보이는 탭의 저장 뒤에도 복구 기록 유지 '+json.dumps([r0,r]))
    c4.close()
    # R45-05: 이전 버전(v0.20.5)이 IndexedDB에 남긴 미확정 상태(열쇠 sdr-state-v5 · 세대가 더 큼)는 읽지 않음 — 사본의 확정 상태에서 이어서 정상 저장, 실패했던 처리는 살아나지 않음
    b4.evaluate(f"""(async()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));for(const k of ['f','leg','rg','rt'])delete o[k];
      const bad=JSON.parse(JSON.stringify(o));bad.n=(o.n||0)+1;bad.rev='v0205bad';bad.S.dl.r455bad=1;bad.S.log.push({{t:Date.now(),m:'R45-05 실패했던 처리',u:'u1'}});
      await new Promise((res,rej)=>{{const q=indexedDB.open('sdr-state',1);q.onsuccess=()=>{{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').put(JSON.stringify(bad),'sdr-state-v5');t.oncomplete=()=>{{q.result.close();res();}};t.onerror=rej;}};q.onerror=rej;}});
      localStorage.setItem('{KEY}',JSON.stringify(o));window.__n0=o.n||0;return UI.sdb.put('null');}})()""")
    n0=b4.evaluate("window.__n0");b4.reload();b4.wait_for_function(RDY,timeout=60000)
    b4.evaluate("UI.act('R45-05 저장 1',S=>{S.dl.r455a=1;})");r1=b4.evaluate("UI.saveWait()");b4.evaluate("UI.act('R45-05 저장 2',S=>{S.dl.r455b=1;})");r2=b4.evaluate("UI.saveWait()")
    r=b4.evaluate("UI.sdb.get().then(g=>[g.n,g.S.dl.r455a||0,g.S.dl.r455b||0,g.S.dl.r455bad||0,g.S.log.filter(x=>x.m==='R45-05 실패했던 처리').length])")
    ok(r1 is True and r2 is True and r==[n0+2,1,1,0,0],'R45-05 이전 버전의 미확정 IndexedDB 값이 있어도 정상 저장 두 번 · 실패했던 처리는 없음 '+json.dumps([r1,r2,r,n0]))
    # R45-06: 같은 사용자 — B의 상품권 양식(100,000원)이 열린 채, A가 초기화를 확정하고 뒤처리(표지 · 첨부 정리)를 하지 못한 채 떠남.
    #   B가 아직 못 본 채 제출(submit) / 알림을 받음(event) 두 경우 모두: 이전 양식은 등록되지 않고 닫힘 · 초기화 전 첨부는 B가 이어서 정리 · 초기화 뒤 새 보고와 PDF는 보존
    for mode in ('submit','event'):
        a4=pg4();a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4);b4.evaluate("UI.sync()")
        b4.evaluate(f"UI.att.put('fR456{mode}','data:text/plain;base64,QQ==')");b4.wait_for_timeout(200)
        b4.evaluate("location.hash='#/ac-gv'");b4.wait_for_timeout(400);b4.evaluate("UI.ACT.gvNew()");b4.wait_for_timeout(200)
        b4.fill('#gvF input[name=buyer]','R45 구매처');b4.fill('#gvF input[name=amt]','100000');g0=b4.evaluate("UI.meGen")
        if mode=='submit':STALE(b4,'old')
        a4.evaluate("(()=>{UI.attSweep=()=>new Promise(()=>{});const P=Storage.prototype,o=P.setItem;P.setItem=function(k,v){if(k==='sdr-reset')return;return o.call(this,k,v);};})()")   # 뒤처리를 못 하고 떠남
        TC(b4);a4.evaluate("UI.ACT.reset()");a4.evaluate("UI.saveWait()");a4.goto('about:blank');a4.close()
        if mode=='submit':
            b4.evaluate("document.querySelector('#gvF').requestSubmit()");SETTLE(b4);t=TL(b4);UNSTALE(b4)
        else:
            b4.wait_for_function("document.querySelector('#sheet').hidden",timeout=10000);t=TL(b4)
        b4.wait_for_function(f"UI.att.has('fR456{mode}').then(v=>!v)",timeout=10000)
        r={'gv':b4.evaluate("UI.sdb.get().then(g=>g.S.log.some(x=>/상품권 판매를 등록/.test(x.m)))"),'sheet':b4.evaluate("document.querySelector('#sheet').hidden"),'gen':b4.evaluate("UI.meGen")>g0,'att':b4.evaluate(RAWHAS,f'fR456{mode}'),'t':'초기화' in t}
        ok(r=={'gv':False,'sheet':True,'gen':True,'att':False,'t':True},f"R45-06 초기화 확정 직후 떠난 탭({'B가 못 본 채 제출' if mode=='submit' else 'B가 알림을 받음'}) — 이전 양식 등록 안 됨 · 닫힘 · 초기화 전 첨부 정리 "+json.dumps(r,ensure_ascii=False)+' '+t)
        b4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(b4)
        fid2=b4.evaluate("'f'+Date.now().toString(36)+'r45n'");b4.evaluate(f"UI.att.put('{fid2}','data:application/pdf;base64,QQ==')");b4.wait_for_timeout(200)
        b4.evaluate(SAVE(fid2,'초기화 뒤'));rs=b4.evaluate("UI.saveWait()")
        c4=pg4();r=[rs,c4.evaluate(f"UI.sdb.get().then(g=>(g.S.dsr['{K4}']||{{}}).st||null)"),c4.evaluate(RAWHAS,fid2)];c4.close()
        ok(r==[True,'draft',True],'R45-06 초기화 뒤 새 판매 보고 · PDF는 보존(새 탭을 열어도 남음) '+json.dumps(r))
        b4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(b4)
    a4=pg4()
    # 판매 보고(같은 기록 충돌 거절 + 작성 내용 보관): 다른 탭의 상신이 먼저 확정 → 이 탭의 임시 저장(실제 양식 단추)은 거절되고 작성하던 내용은 보관분으로
    c4=pg4();a4.evaluate(f"UI.ACT.setMe({{id:'{TW4}'}})");SETTLE(a4);b4.evaluate("UI.sync()")
    a4.evaluate(f"location.hash='#/dsr/{K4.replace('|','-')}'");a4.wait_for_timeout(600)
    a4.fill('#dsrF input[name=memo]','R45 A 작성')
    HOLD(c4)
    SUBM=lambda memo:f"(()=>{{const q='{K4}'.split('|').map(Number),o=UI.A.L.dsr(q[0],q[1]);UI.act('R45 B 상신',S=>RV.dsrAct(UI.A.D,S,UI.A.L,'{K4}','submit',{{rep:{{cash:o.cashL,dep:o.cashL,depDay:Math.min(UI.A.D.T,o.due),why:'',memo:'{memo}'}},att:[{{k:'bank',nm:'b.pdf',id:'fB45',type:'application/pdf'}}],u:S.me,hm:'10:00'}}));window.__rs=0;UI.saveWait().then(r=>{{window.__rs=[r];}});}})()"
    # v0.20.9(R47-07): 잠금 대기 요청 수(전체)가 아니라 「그 탭 자신의 저장이 대기에 들어갔는지」를 확인 — 다른 탭의 요청이 둘이면 수만 맞고 A의 저장은 아직 양식 단계(첨부 확인)일 수 있었음. 반환값 · 안내 원문 · 순서를 기록
    b4.evaluate(SUBM('B'));b4.wait_for_function("UI.pend()>0",timeout=20000);WAITQ(c4,1)
    a4.evaluate("window.__rs=0");a4.click('#dsrF button[value=save]');a4.wait_for_function("UI.pend()>0",timeout=20000);a4.evaluate("(()=>{UI.saveWait().then(r=>{window.__rs=[r];});})()");qn=c4.evaluate("navigator.locks.query().then(s=>s.pending.filter(x=>x.name==='sdr-state-v5-save').length)")
    SETTLE(b4,a4);ta=TL(a4);tb=TL(b4)
    r={'st':a4.evaluate(f"UI.sdb.get().then(g=>(g.S.dsr['{K4}']||{{}}).st)"),'keep':a4.evaluate(f"(UI.A.dsrKeep[UI.kk('{K4}')]||{{}}).memo||''"),'rb':b4.evaluate("window.__rs"),'ra':a4.evaluate("window.__rs"),'queued':qn,
       'log':a4.evaluate("UI.sdb.get().then(g=>g.S.log.filter(x=>/R45 B 상신|임시 저장했습니다/.test(x.m)).map(x=>x.m.slice(-12)))")}
    ok(r['st'] in ('sub','rcv') and r['keep']=='R45 A 작성' and r['rb']==[True] and r['ra']==[False] and '먼저 처리해' in ta and '임시 저장했습니다' not in ta and r['queued']>=2 and len(r['log'])==1,
       'R45 · R47-07 판매 보고(확정 단계 거절) — 다른 탭 상신 확정 뒤 이 탭의 임시 저장은 거절(반환값 false · 거절 안내) · 상신 유지 · 작성 내용은 보관분으로 '+json.dumps([r,ta,tb],ensure_ascii=False))
    # 양식 단계 거절: 다른 탭의 처리가 이미 확정된 것을 저장 단추를 누르는 순간 알게 되는 경우(화면 자동 불러오기가 늦은 탭) — 저장을 시작하지 않고 안내 · 작성 내용 보관
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()")
    K5U=a4.evaluate(f"(()=>{{const o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.st==='none'&&x.key!=='{K4}'&&RV.AGS.BRL.includes(x.ag)).sort((a,b)=>b.day-a.day)[0];return o?[o.key,'w'+o.ag]:null;}})()")
    K5=K5U[0] if K5U else None
    if K5:a4.evaluate(f"UI.ACT.setMe({{id:'{K5U[1]}'}})");SETTLE(a4);b4.evaluate("UI.sync()")
    if K5:
        a4.evaluate(f"location.hash='#/dsr/{{}}'".format(K5.replace('|','-')));a4.wait_for_timeout(600)
        a4.fill('#dsrF input[name=memo]','R47 A 작성');STALE(a4,'sync')
        b4.evaluate(SUBM('B2').replace(K4,K5));SETTLE(b4);rb=b4.evaluate("window.__rs")
        UNSTALE(a4);TC(a4);n0=a4.evaluate("UI.lastSid()");a4.click('#dsrF button[value=save]');a4.wait_for_timeout(600);SETTLE(a4);ta=TL(a4)
        r={'st':a4.evaluate(f"UI.sdb.get().then(g=>(g.S.dsr['{K5}']||{{}}).st)"),'keep':a4.evaluate(f"(UI.A.dsrKeep[UI.kk('{K5}')]||{{}}).memo||''"),'rb':rb,'nosave':a4.evaluate("UI.lastSid()")==n0}
        ok(r['st'] in ('sub','rcv') and r['keep']=='R47 A 작성' and r['rb']==[True] and r['nosave'] and '이 보고를 먼저 저장했습니다' in ta and '먼저 처리해' not in ta,
           'R47-07 판매 보고(양식 단계 거절) — 저장을 시작하지 않고 안내 · 상신 유지 · 작성 내용 보관 '+json.dumps([r,ta],ensure_ascii=False))
    else:ok(False,'R47-07 양식 단계 시험에 쓸 미작성 보고가 없음')
    c4.close();a4.evaluate("UI.ACT.setMe({id:'u1'})");SETTLE(a4)
    # ── GPT 46차 조치(v0.20.8) ──
    for q in (a4,b4):q.close()
    a4=pg4();b4=pg4()
    def GVF(q,buyer,amt):   # 상품권 판매 양식을 실제로 열어 채움(등록은 실제 단추)
        q.evaluate("location.hash='#/ac-gv'");q.wait_for_timeout(400);q.evaluate("UI.ACT.gvNew()");q.wait_for_timeout(200)
        q.fill('#gvF input[name=buyer]',buyer);q.fill('#gvF input[name=amt]',str(amt))
    GVS="#gvF button[type=submit]"
    GVQ="t=>UI.sdb.get().then(g=>{const q=(g.S.ops&&g.S.ops.gv)||{},ks=Object.keys(q).filter(k=>q[k].buyer.indexOf(t)===0);return {ids:ks.sort(),amt:ks.map(k=>q[k].amt).sort((a,b)=>a-b),seq:((g.S.ops||{}).seq||{}).GVS||0,n:g.n};})"
    # R46-04: 같은 저장본을 읽은 두 탭이 서로 다른 구매처에 상품권을 판매(실제 등록 단추, 잠금 대기) → 번호가 겹치지 않게 다시 매겨 두 건 모두 저장
    c4=pg4();g0=c4.evaluate(GVQ,'');lg0=c4.evaluate("UI.sdb.get().then(g=>g.S.log.filter(x=>/상품권 판매를 등록/.test(x.m)).length)")
    GVF(a4,'R46-04 가 상사',100000);GVF(b4,'R46-04 나 상사',200000)
    HOLD(c4);a4.click(GVS);WAITQ(c4,1);b4.click(GVS);WAITQ(c4,2)
    SETTLE(a4,b4);t=TL(b4)
    r=c4.evaluate(GVQ,'R46-04');lg=c4.evaluate("UI.sdb.get().then(g=>g.S.log.filter(x=>/상품권 판매를 등록/.test(x.m)).length)")
    c4.evaluate("UI.sync()");c4.evaluate("location.hash='#/ac-gv'");c4.wait_for_timeout(500);scr=c4.evaluate("(()=>{const t=document.querySelector('#pg').innerText;return [t.includes('R46-04 가 상사'),t.includes('R46-04 나 상사')];})()")
    ok(len(r['ids'])==2 and r['amt']==[100000,200000] and r['seq']==g0['seq']+2 and lg==lg0+2 and scr==[True,True] and '다음 번호로' in t and r['ids'][1] in t and c4.evaluate(VER) and b4.evaluate("document.querySelector('#sheet').hidden"),
       'R46-04 두 탭의 별개 신규 상품권 — 서로 다른 번호로 두 판매 모두 저장 · 카운터 +2 · 처리 기록 2건 · 장부 검증 일치 · 번호 변경 안내 '+json.dumps([r,lg-lg0,scr,t],ensure_ascii=False))
    # 기존 같은 기록을 양쪽이 다르게 바꾸는 경우는 여전히 거절: 방금 판매한 같은 상품권을 A가 취소, B가 그 기록을 다르게 바꿈
    gid=r['ids'][0] if r['ids'] else ''
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");HOLD(c4)
    a4.evaluate(f"UI.act('R46-04 A 취소',S=>RV.gvCancel(UI.A.D,S,'{gid}',S.me))");WAITQ(c4,1)
    b4.evaluate(f"UI.act('R46-04 B 메모',S=>{{S.ops.gv['{gid}'].memo='B가 바꿈';}})");WAITQ(c4,2)
    SETTLE(a4,b4);t=TL(b4)
    r2=c4.evaluate(f"UI.sdb.get().then(g=>[!g.S.ops.gv['{gid}'],g.S.log.filter(x=>x.m==='R46-04 B 메모').length])")
    ok(r2==[True,0] and '먼저 처리해' in t,'R46-04 기존 같은 기록 충돌(취소 ↔ 수정)은 여전히 나중 저장 거절 '+json.dumps([r2,t],ensure_ascii=False))
    # 닫힌 탭의 남은 저장도 같은 경로: A가 새 상품권을 등록하고 잠금을 얻기 전에 떠남 → B의 새 상품권 저장이 A의 남은 저장을 합칠 때 번호를 다시 매겨 두 건 모두 남음
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");g1=c4.evaluate(GVQ,'')
    GVF(a4,'R46-04 떠난 탭',300000);GVF(b4,'R46-04 남은 탭',400000)
    HOLD(c4);a4.click(GVS);WAITQ(c4,1);b4.click(GVS);WAITQ(c4,2)
    a4.goto('about:blank');c4.wait_for_function(PN+">0",timeout=20000)
    SETTLE(b4);b4.wait_for_function(PN+"===0",timeout=20000);SETTLE(b4)
    r=c4.evaluate(GVQ,'R46-04 ');r3=[len([x for x in r['ids']]),r['amt'],r['seq']-g1['seq'],c4.evaluate("UI.sdb.get().then(g=>g.S.log.filter(x=>/상품권 판매를 등록했습니다 — (300,000|400,000)원/.test(x.m)).length)")]
    ok(r3[1][-2:]==[300000,400000] and r3[2]==2 and r3[3]==2 and len(set(r['ids']))==len(r['ids']),'R46-04 떠난 탭의 남은 저장(새 상품권)도 번호를 다시 매겨 두 건 모두 저장 '+json.dumps([r,r3],ensure_ascii=False))
    a4.close();a4=pg4()
    # 설정 목록: 두 탭이 각자 사용자를 추가(계정 관리 화면이 하는 것과 같은 변경) → 서로 다른 번호로 둘 다 남고 역할 추가도 둘 다 남음
    b4.evaluate("UI.sync()");HOLD(c4);q0=c4.evaluate("UI.sdb.get().then(g=>[g.S.cfg.seq,g.S.cfg.add.length,g.S.cfg.roles.length])")
    ADDU="t=>UI.act('R46 사용자 추가 '+t,S=>{const c=S.cfg,n=++c.seq;c.add.push({id:'x'+n,uid:'rv-n'+String(n).padStart(2,'0'),nm:'R46 '+t,dept:'수입관리팀',title:'담당',role:'팀장'});c.roles.push('R46역할'+t);})"
    a4.evaluate(ADDU,'가');WAITQ(c4,1);b4.evaluate(ADDU,'나');WAITQ(c4,2)
    SETTLE(a4,b4)
    r=c4.evaluate("UI.sdb.get().then(g=>{const a=g.S.cfg.add.filter(u=>/^R46 /.test(u.nm));return {seq:g.S.cfg.seq,n:g.S.cfg.add.length,ids:a.map(u=>u.id+'/'+u.uid+'/'+u.nm).sort(),roles:g.S.cfg.roles.filter(r=>/^R46역할/.test(r)).sort()};})")
    a4.evaluate("UI.sync()");us=a4.evaluate("Object.values(UI.USERS).filter(u=>/^R46 /.test(u.nm)).length")
    ok(r['seq']==q0[0]+2 and r['n']==q0[1]+2 and len(r['ids'])==2 and len(set(x.split('/')[0] for x in r['ids']))==2 and len(set(x.split('/')[1] for x in r['ids']))==2 and r['roles']==['R46역할가','R46역할나'] and us==2,
       'R46 설정 목록 — 두 탭이 각자 추가한 사용자 · 역할이 서로 다른 번호로 모두 남음 '+json.dumps([q0,r,us],ensure_ascii=False))
    # ── GPT 47차 조치(v0.20.9) ── R47-04: 수기 승인 번호 — 두 탭이 같은 번호로 동시에 상신하면 번호를 바꾸지 않고 나중 상신을 거절. 자동 부여 번호는 다음 번호로 둘 다 저장
    AUTHX="a=>{const T=UI.A.D.T,x={ty:'PR',nm:'R47 '+a[2],cls:'Y',conts:'',rt:'',ag:'',agt:'',from:RV.dstr(T),to:RV.dstr(T+30),fb:'P',pct:String(a[1]),max:'',emb:'',cc:'',dept:'',by:'',day:''};if(a[0])x.id=a[0];let o;UI.act('R47 기안 '+a[2],S=>{o=RV.authSubmit(UI.A.D,S,x,'u9','R47 시험',{over:0});});return o;}"
    AQ="UI.sdb.get().then(g=>Object.keys(g.S.auth.req).filter(k=>g.S.auth.req[k].st==='sub'&&g.S.auth.req[k].why==='R47 시험').map(k=>{const q=g.S.auth.req[k];return [k,q.rec.id,+q.rec.pct,q.aid||0];}).sort())"
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");HOLD(c4)
    oa=a4.evaluate(AUTHX,['PR-TEST7',60,'가']);a4.wait_for_function("UI.pend()>0",timeout=20000);ob=b4.evaluate(AUTHX,['PR-TEST7',70,'나']);b4.wait_for_function("UI.pend()>0",timeout=20000)
    SETTLE(a4,b4);t=TL(b4);r=c4.evaluate(AQ)
    ok(bool(oa.get('rid')) and bool(ob.get('rid')) and len(r)==1 and r[0][1:]==['PR-TEST7',60,0] and '같은 대상의 문서를 먼저 상신' in t and 'R47 기안 나' not in t,
       'R47-04 수기 승인 번호 동시 상신 — 번호를 바꾸지 않고 나중 상신 거절(먼저 상신한 조건 유지) '+json.dumps([oa,ob,r,t],ensure_ascii=False))
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");HOLD(c4)
    oa=a4.evaluate(AUTHX,['',60,'다']);a4.wait_for_function("UI.pend()>0",timeout=20000);ob=b4.evaluate(AUTHX,['',70,'라']);b4.wait_for_function("UI.pend()>0",timeout=20000)
    SETTLE(a4,b4);t=TL(b4);r=[x for x in c4.evaluate(AQ) if x[3]==1]
    ok(oa.get('id')==ob.get('id') and len(r)==2 and r[0][1]!=r[1][1] and r[0][0]!=r[1][0] and sorted(x[2] for x in r)==[60,70] and '다음 번호로' in t,
       'R47-04 자동 부여 승인 번호 동시 상신 — 기안 번호 · 승인 번호 모두 다음 번호로 둘 다 저장(자동 부여 표시 aid) '+json.dumps([oa,ob,r,t],ensure_ascii=False))
    # 결재 시점 재검증: 같은 번호의 기안이 둘 남아 있는 상태(이전 버전에서 생긴 저장본 등)에서 하나를 결재하면 다른 하나는 결재되지 않고 등록 조건을 덮지 않음
    c4.evaluate("UI.sync()")
    r=c4.evaluate("""(()=>{const S=JSON.parse(JSON.stringify(UI.A.S)),D=UI.A.D,k=Object.keys(S.auth.req).find(k=>S.auth.req[k].st==='sub'&&S.auth.req[k].rec.id==='PR-TEST7');
      S.auth.req['AR-9999-998']=Object.assign(JSON.parse(JSON.stringify(S.auth.req[k])),{rec:Object.assign({},S.auth.req[k].rec,{pct:70})});
      const a=RV.authDecide(D,S,k,'u3',1,''),b=RV.authDecide(D,S,'AR-9999-998','u3',1,'');return [a.id||a.err,b.err||b.id,+S.auth.rec['PR-TEST7'].pct,S.auth.req['AR-9999-998'].st,RV.authRegd?RV.authRegd(D,S,'PR-TEST7'):null,RV.authRegd?RV.authRegd(D,S,'PR-NONE9'):null];})()""")
    ok(r==['PR-TEST7','DUP',60,'sub',True,False],'R47-04 결재 시점 재검증 — 이미 등록된 번호의 새 기안은 결재되지 않고 등록 조건을 덮지 않음 '+json.dumps(r))
    # R47-05: 같은 대상(같은 노선의 기준 운임)을 두 탭이 각자 기안 → 번호는 달라도 나중 상신 거절. 대상이 다르면 둘 다 저장
    MSTX="a=>{const T=UI.A.D.T;let o;UI.act('R47 기준 정보 '+a[0]+' '+a[1],S=>{const old=RV.mstAt(S,'fare',a[0],T+4);o=RV.mstReq(UI.A.D,S,{k:'fare',key:a[0],val:old+a[1],from:T+5,why:'R47 시험'},'u9');});return o;}"
    MQ="UI.sdb.get().then(g=>Object.keys(g.S.mst.req).filter(k=>g.S.mst.req[k].st==='sub'&&g.S.mst.req[k].why==='R47 시험').map(k=>[k,g.S.mst.req[k].key,g.S.mst.req[k].val-g.S.mst.req[k].old,g.S.mst.req[k].n]).sort())"
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");q0=c4.evaluate("UI.sdb.get().then(g=>g.S.mst.seq||0)");HOLD(c4)
    oa=a4.evaluate(MSTX,[0,10000]);a4.wait_for_function("UI.pend()>0",timeout=20000);ob=b4.evaluate(MSTX,[0,20000]);b4.wait_for_function("UI.pend()>0",timeout=20000)
    SETTLE(a4,b4);t=TL(b4);r=c4.evaluate(MQ)
    ok(bool(oa.get('id')) and bool(ob.get('id')) and len(r)==1 and r[0][1:3]==[0,10000] and '같은 대상의 문서를 먼저 상신' in t,'R47-05 같은 노선의 기준 정보 변경을 두 탭이 각자 기안 — 나중 상신 거절(진행 중 문서는 하나) '+json.dumps([oa,ob,r,t],ensure_ascii=False))
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");HOLD(c4)
    oa=a4.evaluate(MSTX,[1,10000]);a4.wait_for_function("UI.pend()>0",timeout=20000);ob=b4.evaluate(MSTX,[2,10000]);b4.wait_for_function("UI.pend()>0",timeout=20000)
    SETTLE(a4,b4);t=TL(b4);r=c4.evaluate(MQ);sq=c4.evaluate("UI.sdb.get().then(g=>g.S.mst.seq||0)")
    ok(len(r)==3 and sorted(x[1] for x in r)==[0,1,2] and len(set(x[0] for x in r))==3 and all(int(x[0][-3:])==x[3] for x in r) and sq==q0+3 and '다음 번호로' in t,'R47-05 대상이 다른 기준 정보 변경 두 건은 서로 다른 번호로 둘 다 저장(번호 필드 n 포함) '+json.dumps([r,sq-q0,t],ensure_ascii=False))
    c4.close()
    # R46-01: A는 사본 쓰기만 실패(저장은 확정) → 그 뒤 IndexedDB를 열지 못하는 탭 B는 사본으로 바꿔 확정하지 않고 저장을 거절(성공 안내 없음) — A의 판매가 새 탭 · 뒤이은 저장 뒤에도 남음
    IDBX="(()=>{const F=IDBFactory.prototype;if(!F.__o)F.__o=F.open;F.open=function(n,...a){if(n==='sdr-state'){const r={};setTimeout(()=>{try{r.onerror&&r.onerror({preventDefault(){}});}catch(e){}},0);return r;}return F.__o.call(this,n,...a);};})()"
    for var in ('표지 있음','표지 지움','잠금 없음'):   # 잠금 없음(v0.20.9 R47-01): IndexedDB 대신 Web Locks를 쓸 수 없는 탭
        BOTH();tag='R46-01'+{'표지 있음':'a','표지 지움':'b','잠금 없음':'c'}[var]
        a4.evaluate("(()=>{const P=Storage.prototype;if(!P.__o)P.__o=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5')throw new DOMException('full','QuotaExceededError');return P.__o.call(this,k,v);};})()")
        GVF(a4,tag+' 가',100000);a4.click(GVS);ra=a4.evaluate("UI.saveWait()")
        n1=a4.evaluate("UI.sdb.get().then(g=>g.n)");cp0=a4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));return [o.n,o.rev];}})()")
        if var=='표지 지움':a4.evaluate("localStorage.removeItem('sdr-cp')")
        d4=cx4.new_page();d4.on('pageerror',lambda e:errs.append(str(e)));d4.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});" if var=='잠금 없음' else IDBX);d4.goto(URL+'#/dash');d4.wait_for_function(RDY,timeout=60000);d4.wait_for_timeout(300)
        GVF(d4,tag+' 나',200000);TC(d4);d4.click(GVS);rb=d4.evaluate("UI.saveWait()");t=TL(d4);bar=d4.evaluate("[!!document.querySelector('#bootbar'),UI.pend(),UI.A.S.log.some(x=>x.m.indexOf('200,000원')>=0&&x.t>Date.now()-15000)]")   # v0.20.21: 저장소를 열지 못하는 탭은 「확인 중」으로 처리 자체를 막음(저장을 시작하지 않음) · 잠금 없는 탭은 이전처럼 저장 단계에서 거절
        cp1=d4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));return [o.n,o.rev];}})()")
        e4=pg4();re=e4.evaluate(GVQ,tag);e4.evaluate("location.hash='#/ac-gv'");e4.wait_for_timeout(400);scr=e4.evaluate(f"(()=>{{const t=document.querySelector('#pg').innerText;return [t.includes('{tag} 가'),t.includes('{tag} 나')];}})()")
        a4.evaluate(QR)
        e4.evaluate(f"UI.act('{tag} 뒤이은 저장',S=>{{S.dl.r461{tag[-1]}=1;}})");rc=e4.evaluate("UI.saveWait()");re2=e4.evaluate(GVQ,tag)
        ok(ra is True and '저장소를 읽지 못해' in t and (rb is False if var=='잠금 없음' else bar==[True,0,False]) and '등록했습니다' not in t and cp1==cp0 and re['amt']==[100000] and re['n']==n1 and scr==[True,False] and rc is True and re2['amt']==[100000] and re2['n']==n1+1,
           f'R46-01 · R47-01({var}) 사본 쓰기 실패 뒤 확정 기록을 읽을 수 없는 탭 — 저장 거절(성공 안내 없음 · 사본 그대로) · A의 판매는 새 탭과 뒤이은 저장 뒤에도 유지 '+json.dumps([ra,rb,bar,t,cp0,cp1,re,scr,rc,re2],ensure_ascii=False))
        d4.close();e4.close()
    # R46-02: ADM 수금(실제 단추) 뒤 초기화의 확정 기록 읽기만 한 번 실패 → 화면 · 기록 그대로, 다음 정상 저장 뒤에도 수금 · 처리 기록 · 미수금 유지
    BOTH()
    fi=a4.evaluate("(()=>{const f=UI.liveFs().find(f=>f.liable==='ADM'&&UI.fst(f).st==='issued'&&!f.rj&&!f.unk);return [f.id,f.i];})()")
    a4.evaluate(f"location.hash='#/doc/{fi[1]}'");a4.wait_for_timeout(500);ar0=a4.evaluate("UI.A.L.adm.ar");lg0=a4.evaluate("UI.A.S.log.length")
    a4.click(BTN(fi[0],'done'));SETTLE(a4)
    ar1=a4.evaluate("UI.A.L.adm.ar");lg1=a4.evaluate("UI.sdb.get().then(g=>g.S.log.length)")
    a4.evaluate("(()=>{const I=IDBObjectStore.prototype,g=I.get;let n=1;I.get=function(k){const q=g.call(this,k);if(n>0&&this.name==='kv'&&k==='rec2'){n--;try{this.transaction.abort();}catch(e){}}return q;};})()")
    TC(a4);a4.evaluate("UI.ACT.reset()");rr=a4.evaluate("UI.saveWait()");t=TL(a4)
    r1={'rr':rr,'t':'초기화하지 못했습니다' in t,'scr':a4.evaluate(f"UI.fst(UI.liveFs().find(x=>x.id==='{fi[0]}')).st"),'ar':a4.evaluate("UI.A.L.adm.ar")==ar1,'rec':a4.evaluate(f"UI.sdb.get().then(g=>(g.S.adm['{fi[0]}']||{{}}).st)"),'log':a4.evaluate("UI.A.S.log.length")==lg1}
    GVF(a4,'R46-02 구매처',100000);a4.click(GVS);rs=a4.evaluate("UI.saveWait()")
    e4=pg4();r2={'rs':rs,'rec':e4.evaluate(f"UI.sdb.get().then(g=>(g.S.adm['{fi[0]}']||{{}}).st)"),'log':e4.evaluate("UI.sdb.get().then(g=>g.S.log.length)")==lg1+1,'gv':e4.evaluate(GVQ,'R46-02')['amt'],'ar':e4.evaluate("UI.A.L.adm.ar")==ar1,'ver':e4.evaluate(VER)}
    ok(ar1<ar0 and lg1==lg0+1 and r1=={'rr':False,'t':True,'scr':'done','ar':True,'rec':'done','log':True} and r2=={'rs':True,'rec':'done','log':True,'gv':[100000],'ar':True,'ver':True},
       'R46-02 초기화의 확정 기록 읽기 실패 — 화면 · 기록의 ADM 수금 유지, 다음 정상 저장 뒤에도 수금 · 처리 기록 · 미수금 그대로 '+json.dumps([ar0-ar1,r1,r2],ensure_ascii=False))
    e4.close()
    # R46-03: n 없는 저장본 → 실제 v0.20.6(커밋 5408456)에서 저장 → 이 버전으로 이관. ① 이관 전에 「처음의 n 없는 값」만 보이는 탭의 저장은 거절(v0.20.6 확정 표지보다 뒤처진 사본)
    #   ② 이관 · 새 처리 확정 뒤 다른 탭이 그 값을 다시 읽고 저장해도 v0.20.6 · 이 버전에서 확정한 기록이 모두 남음
    for q in list(cx4.pages):q.close()
    z=pg4()
    LEG0=z.evaluate(f"""(async()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));for(const k of ['n','sd','f','leg','rg','rt','pd','cp'])delete o[k];delete o.S._g;o.rev='legacy463';const js=JSON.stringify(o);
      await UI.sdb.put('null');await new Promise((res,rej)=>{{const q=indexedDB.open('sdr-state',1);q.onsuccess=()=>{{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').delete('sdr-state-v5');t.oncomplete=()=>{{q.result.close();res();}};t.onerror=rej;}};q.onerror=rej;}});
      localStorage.setItem('{KEY}',js);return js;}})()""")
    z.goto('about:blank')
    MK="new Promise(r=>{const q=indexedDB.open('sdr-state',1);q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('sdr-state-v5');g.onsuccess=()=>{q.result.close();r(g.result==null?null:(typeof g.result==='string'?JSON.parse(g.result):g.result));};g.onerror=()=>r(null);};q.onerror=()=>r(null);})"
    if OLD206:
        o6=cx4.new_page();o6.goto(f'http://127.0.0.1:{PORT}/_v0206.html?asof={ASOF}#/dash');o6.wait_for_function(RDY,timeout=60000);o6.wait_for_timeout(300)
        v6=o6.evaluate("document.body.innerText.match(/SkyDesk Revenue v[0-9.]+/)[0]")
        o6.evaluate("UI.act('R46-03 v0.20.6 A',S=>{S.dl.r463a=1;})");o6.evaluate("UI.saveWait()");o6.wait_for_timeout(300);mk=o6.evaluate(MK);o6.goto('about:blank');o6.close()
    else:
        v6='v0.20.6 형식(손으로 만듦 — 저장소 이력 없음)'
        z.goto(URL+'#/dash');z.wait_for_function(RDY,timeout=60000)
        mk=z.evaluate(f"""(async()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));o.S.dl.r463a=1;o.S.log.push({{t:Date.now(),m:'R46-03 v0.20.6 A',u:o.S.me}});o.rev='v6r1';o.n=1;localStorage.setItem('{KEY}',JSON.stringify(o));const m={{rev:'v6r1',n:1,legacy:['legacy463']}};
          await new Promise((res,rej)=>{{const q=indexedDB.open('sdr-state',1);q.onsuccess=()=>{{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').put(m,'sdr-state-v5');t.oncomplete=()=>{{q.result.close();res();}};t.onerror=rej;}};q.onerror=rej;}});await UI.sdb.put('null');return m;}})()""")
        z.goto('about:blank')
    z.close()
    b4=pg4();bs=b4.evaluate("[UI.A.S.dl.r463a||0,UI.A.S.log.filter(x=>x.m==='R46-03 v0.20.6 A').length]")
    STALE(b4,'old',LEG0);TC(b4);b4.evaluate("UI.act('R46-03 이관 전 B',S=>{S.dl.r463x=1;})");rx=b4.evaluate("UI.saveWait()");t=TL(b4);UNSTALE(b4)
    r0=[rx,'저장소를 읽지 못해' in t,b4.evaluate("UI.sdb.get()") is None,b4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.dl.r463a||0")]
    # v0.20.9(R47-02): 표지가 있는데 사본이 빈 값으로 읽히는 탭 — 확정 기록을 만들지 않고 거절. 정상으로 읽히면 이전 버전의 확정 기록 그대로 이관
    STALE(b4,'null');TC(b4);b4.evaluate("UI.act('R47-02 빈 사본',S=>{S.dl.r472x=1;})");ry=b4.evaluate("UI.saveWait()");t2=TL(b4);UNSTALE(b4)
    r02=[ry,'저장소를 읽지 못해' in t2,b4.evaluate("UI.sdb.get()") is None,b4.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).S.dl.r463a||0")]
    ok(r02==[False,True,True,1],'R47-02 v0.20.6 표지 아래 사본이 빈 값 — 저장 거절 · 확정 기록을 만들지 않음 · 이전 버전 저장본 그대로 '+json.dumps([r02,t2],ensure_ascii=False))
    a4=pg4();a4.evaluate("UI.act('R46-03 새 판',S=>{S.dl.r463n=1;})");ra=a4.evaluate("UI.saveWait()");g1=a4.evaluate("UI.sdb.get().then(g=>[g.n,g.leg])")
    STALE(b4,'old',LEG0);b4.evaluate("UI.act('R46-03 B',S=>{S.dl.r463b=1;})");rb=b4.evaluate("UI.saveWait()");UNSTALE(b4)
    r=a4.evaluate("UI.sdb.get().then(g=>[g.n,g.S.dl.r463a||0,g.S.dl.r463n||0,g.S.dl.r463b||0,g.S.dl.r463x||0,['R46-03 v0.20.6 A','R46-03 새 판','R46-03 B'].map(m=>g.S.log.filter(x=>x.m===m).length)])")
    ok(bool(mk) and mk.get('legacy')==['legacy463'] and bs==[1,1] and r0==[False,True,True,1] and ra is True and 'legacy463' in g1[1] and rb is True and r==[g1[0]+1,1,1,1,0,[1,1,1]],
       f'R46-03 {v6}에서 이관 — 표지의 넘어선 목록 이어받음 · 이관 전 뒤처진 사본으로는 저장 거절 · 이관 뒤 그 값을 다시 읽은 탭이 저장해도 두 판의 확정 기록 유지 '+json.dumps([mk,bs,r0,ra,g1,rb,r],ensure_ascii=False))
    # v0.20.18(GPT 56차 — 이전 버전 탭과 동시 사용 제외): 확정 기록이 있으면 이전 버전 탭(n 없이 저장)이 지금 확정본에서 이어 쓴 값도 합치지 않음 — 안내만, 이 탭의 저장 · 이전 확정 기록은 그대로
    a4.evaluate("UI.sync()");STALE(a4,'sync');TC(a4)
    b4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));for(const k of ['n','sd','f','leg','rg','rt','pd','cp'])delete o[k];o.rev='oldtab463';o.S.dl.r463o=1;o.S.log.push({{t:Date.now(),m:'R46-03 이전 버전 탭',u:o.S.me}});Storage.prototype.setItem.call(localStorage,'{KEY}',JSON.stringify(o));}})()")
    a4.evaluate("UI.act('R46-03 새 판 2',S=>{S.dl.r463m=1;})");rm=a4.evaluate("UI.saveWait()");UNSTALE(a4);t=TL(a4)
    r=a4.evaluate("UI.sdb.get().then(g=>[g.S.dl.r463o||0,g.S.dl.r463m||0,g.S.dl.r463a||0,g.S.dl.r463b||0])")
    ok(rm is True and r==[0,1,1,1] and '이전 버전 Liberaura Revenue 탭' in t,'R46-03(v0.20.18) 이전 버전 탭이 지금 확정본에서 이어 쓴 n 없는 값도 합치지 않음 — 이 탭의 저장 · 이관 · 이전 확정 기록 유지, 안내 표시 '+json.dumps([rm,r,t],ensure_ascii=False))
    # R47-06 → v0.20.18: 이전 형식 사본(n 없음)은 세대 표시가 확정 세대와 같은 값이든 더 오래된 값이든 화면 · 부팅 · 저장 어디에서도 받아들이지 않음
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");gn=a4.evaluate("UI.sdb.get().then(g=>g.n)")
    b4.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));for(const k of ['n','sd','f','leg','rg','rt','pd','cp'])delete o[k];window.__o0=JSON.parse(JSON.stringify(o));o.rev='nl476a';o.S.dl.r476=1;localStorage.setItem('{KEY}',JSON.stringify(o));}})()")
    a4.wait_for_timeout(800)
    b4.evaluate(f"(()=>{{const o=window.__o0;o.rev='nl476b';delete o.S._g;delete o.S.dl.r463a;delete o.S.dl.r463n;localStorage.setItem('{KEY}',JSON.stringify(o));}})()")
    a4.wait_for_timeout(600);r=a4.evaluate("[UI.A.S.dl.r476||0,UI.A.S.dl.r463a||0,UI.A.S.dl.r463n||0,UI.sync()]")
    e4=pg4();r2=e4.evaluate("[UI.A.S.dl.r476||0,UI.A.S.dl.r463a||0,UI.A.S.dl.r463n||0]");e4.close()
    a4.evaluate("UI.act('R47-06 뒤 저장',S=>{S.dl.r476z=1;})");rz=a4.evaluate("UI.saveWait()");r3=a4.evaluate("UI.sdb.get().then(g=>[g.n,g.S.dl.r463a||0,g.S.dl.r463n||0,g.S.dl.r476z||0,g.S.dl.r476||0])")
    ok(r==[0,1,1,False] and r2==[0,1,1] and rz is True and r3==[gn+1,1,1,1,0],'R47-06(v0.20.18) 이전 형식 사본은 세대 표시와 관계없이 화면 · 부팅 · 저장 어디에서도 받아들이지 않음 '+json.dumps([r,r2,rz,r3]))
    # R46-06: 뒤 저장이 먼저 끝나고 앞 저장이 아직 남은 순간에도 UI.saveWait가 화면을 멈추지 않음(잠금 요청이 한 번 거절되는 경우)
    c4=pg4();HOLD(c4);a4.evaluate("UI.act('R46-06 앞 저장',S=>{S.dl.r466=1;})");WAITQ(c4,1)
    # 주입은 타이머로(평가 호출이 바로 돌아오게) — 화면이 멈추는 판에서는 아래 조건 대기가 시간 초과로 실패
    a4.evaluate("(()=>{window.__sw=0;window.__al=0;setTimeout(()=>{const L=navigator.locks,o=L.request;L.request=function(){L.request=o;return Promise.reject(new DOMException('x','AbortError'));};UI.saveS();UI.saveWait().then(r=>{window.__sw=[r,UI.pend()];});setTimeout(()=>{window.__al=[UI.pend(),window.__sw];},300);},30);})()")
    try:
        a4.wait_for_function("window.__al!==0",timeout=8000);alive=a4.evaluate("window.__al")
        SETTLE(a4);a4.wait_for_function("window.__sw!==0",timeout=10000);sw=a4.evaluate("window.__sw")
        ok(alive==[1,0] and sw[1]==0 and a4.evaluate("UI.sdb.get().then(g=>g.S.dl.r466)")==1,'R46-06 앞 저장이 남은 채 뒤 저장이 끝나도 저장 대기가 화면을 멈추지 않고, 앞 저장이 끝난 뒤에 돌아옴 '+json.dumps([alive,sw]))
    except Exception as e:
        ok(False,'R46-06 저장 대기 중 화면이 멈춤 '+type(e).__name__);RELEASE()
    try:c4.close()
    except Exception:pass
    # R47-02: 표지는 있는데 사본이 계속 없는 프로필(사본을 지운 경우) — 일반 저장은 거절, 데모 초기화로만 새로 시작(그 뒤는 정상 저장)
    for q in list(cx4.pages):q.close()
    z=pg4()
    z.evaluate(f"""(async()=>{{await UI.sdb.put('null');await new Promise((res,rej)=>{{const q=indexedDB.open('sdr-state',1);q.onsuccess=()=>{{const t=q.result.transaction('kv','readwrite');t.objectStore('kv').put({{rev:'gone472',n:5,legacy:[]}},'sdr-state-v5');t.oncomplete=()=>{{q.result.close();res();}};t.onerror=rej;}};q.onerror=rej;}});localStorage.removeItem('{KEY}');}})()""")
    z.goto('about:blank');z.close()
    a4=pg4();TC(a4);a4.evaluate("UI.act('R47-02 사본 없음',S=>{S.dl.r472n=1;})");r1=a4.evaluate("UI.saveWait()");t1=TL(a4);g0=a4.evaluate("UI.sdb.get()")
    TC(a4);a4.evaluate("UI.ACT.reset()");r2=a4.evaluate("UI.saveWait()");a4.wait_for_timeout(500);t2=TL(a4)
    a4.evaluate("UI.act('R47-02 초기화 뒤',S=>{S.dl.r472m=1;})");r3=a4.evaluate("UI.saveWait()");g=a4.evaluate("UI.sdb.get().then(g=>g&&[g.n,g.S.dl.r472n||0,g.S.dl.r472m||0])")
    ok(r1 is False and '저장소를 읽지 못해' in t1 and g0 is None and r2 is True and '복원했습니다' in t2 and r3 is True and g==[7,0,1],'R47-02 표지만 있고 사본이 없는 프로필 — 일반 저장 거절(확정 기록 없음), 데모 초기화는 새로 시작하고 그 뒤 정상 저장 '+json.dumps([r1,t1,r2,t2,r3,g],ensure_ascii=False))
    # ── GPT 48차 조치(v0.20.10) ──
    def WAITOK(q,cond,t=20000):   # 비교판에서는 조건이 오지 않을 수 있음 — 시험 전체를 멈추지 않고 뒤 항목에서 실패로 남김
        try:q.wait_for_function(cond,timeout=t);return True
        except Exception:return False
    for q in list(cx4.pages):q.close()
    a4=pg4();b4=pg4();c4=pg4()
    GVA="t=>UI.sdb.get().then(g=>{const q=(g&&g.S.ops&&g.S.ops.gv)||{};return Object.keys(q).filter(k=>q[k].buyer.indexOf(t)===0).map(k=>q[k].amt).sort((a,b)=>a-b);})"
    def OLDSELL(buyer,amt):   # 이전 버전 탭(v0.20.4)이 지금 사본에서 이어 상품권을 판매 — 실제 그 판의 화면으로(저장소 이력이 없으면 같은 형식의 사본을 직접 씀)
        if OLD204:
            o=cx4.new_page();o.goto(f'http://127.0.0.1:{PORT}/_v0204.html?asof={ASOF}#/ac-gv');o.wait_for_function(RDY,timeout=60000);o.wait_for_timeout(400)
            o.evaluate("UI.ACT.gvNew()");o.wait_for_timeout(200);o.fill('#gvF input[name=buyer]',buyer);o.fill('#gvF input[name=amt]',str(amt));o.click('#gvF button[type=submit]');o.evaluate("UI.saveWait()");o.wait_for_timeout(300)
            v=o.evaluate("document.body.innerText.match(/SkyDesk Revenue v[0-9.]+/)[0]");o.goto('about:blank');o.close();return v
        c4.evaluate(f"""a=>{{const o=JSON.parse(localStorage.getItem('{KEY}')),S=o.S;S.ops=S.ops||{{}};RV.gvSell(UI.A.D,S,{{buyer:a[0],amt:a[1],memo:''}},S.me);S.v=(S.v||0)+1;S.log.push({{t:Date.now(),m:'상품권 판매를 등록했습니다 — '+a[1].toLocaleString()+'원',u:S.me}});
          Storage.prototype.setItem.call(localStorage,'{KEY}',JSON.stringify({{asof:o.asof,rev:'old'+Date.now().toString(36),S,pd:o.pd||[]}}));}}""",[buyer,amt]);return 'v0.20.4 형식(직접 씀 — 저장소 이력 없음)'
    # R48-01 → v0.20.18(이전 버전 탭과 동시 사용 제외): 이전 버전 탭이 이어 쓴 판매는 화면 · 다음 저장 · 새 탭 어디에도 들어오지 않음 — 안내만
    GVF(a4,'R48-01 새 판 110',110000);a4.click(GVS);SETTLE(a4);b0=a4.evaluate("UI.A.L.bal[RV.AI[2500]]")-0
    TC(a4);v4=OLDSELL('R48-01 구판 220',220000);a4.wait_for_timeout(800);sy=a4.evaluate("UI.sync()");scr=a4.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='R48-01 구판 220')")
    GVF(a4,'R48-01 새 판 330',330000);a4.click(GVS);rs=a4.evaluate("UI.saveWait()");t=TL(a4)
    e4=pg4();r3=e4.evaluate(GVA,'R48-01');b1=e4.evaluate("UI.A.L.bal[RV.AI[2500]]")-0;vr=e4.evaluate(VER);e4.close()
    ok(sy is False and not scr and rs is True and '이전 버전 Liberaura Revenue 탭' in t and r3==[110000,330000] and abs(abs(b1-b0)-330000)<1 and vr,
       f'R48-01(v0.20.18) {v4} 탭이 이어 쓴 판매 — 화면에 넣지 않고 안내, 이 버전의 판매만 확정 · 전표 '+json.dumps([sy,scr,rs,t,r3,b1-b0],ensure_ascii=False))
    # R48-06: 초기화 뒤 이전 버전 탭의 사본을 받아도 초기화 세대 · 시각을 잃지 않음 — 초기화 전에 열어 둔 양식이 남긴 저장은 버려지고 초기화 뒤 판매만 남음
    BOTH();GVF(b4,'R48-06 초기화 전 400',400000);STALE(b4,'sync')
    a4.evaluate("UI.ACT.reset()");SETTLE(a4);a4.wait_for_timeout(400);rg1=a4.evaluate("UI.sdb.get().then(g=>[g.rg,g.rt>0])")
    STALE(a4,'sync');STALE(c4,'sync');OLDSELL('R48-06 구판 150',150000);UNSTALE(a4);a4.evaluate("UI.sync()");SETTLE(a4);UNSTALE(c4)
    GVF(a4,'R48-06 새 판 160',160000);a4.click(GVS);SETTLE(a4);rg2=a4.evaluate("UI.sdb.get().then(g=>[g.rg,g.rt>0])")
    HOLD(c4);b4.click(GVS);WAITOK(b4,"UI.pend()>0");b4.goto('about:blank');c4.wait_for_function(PN+">0",timeout=20000);RELEASE()
    e4=pg4();e4.wait_for_function(PN+"===0",timeout=20000);SETTLE(e4);r=e4.evaluate(GVA,'R48-06');rg3=e4.evaluate("UI.sdb.get().then(g=>[g.rg,g.rt>0])")
    e4.evaluate("location.hash='#/ac-gv'");e4.wait_for_timeout(400);scr=e4.evaluate("(()=>{const t=document.querySelector('#pg').innerText;return [t.includes('R48-06 구판 150'),t.includes('R48-06 새 판 160'),t.includes('R48-06 초기화 전 400')];})()")
    ok(bool(rg1[0]) and rg1[1] and rg2==rg1 and rg3==rg1 and r==[160000] and scr==[False,True,False] and e4.evaluate(VER),
       'R48-06 초기화 뒤 이전 버전 사본을 받아도 초기화 세대 · 시각 유지 — 초기화 전 양식이 남긴 저장(400,000원)은 버려지고 초기화 뒤 이 버전 판매만 남음(v0.20.18: 이전 버전 판매 150,000은 반영하지 않음) '+json.dumps([rg1,rg2,rg3,r,scr]))
    e4.close();b4.close();b4=pg4()
    # R48-03: 다른 탭이 먼저 파일로 등록한 번호와 겹친 자동 부여 기안 — 등록 번호는 그대로, 기안은 다음 번호로(일반 저장 · 떠난 탭의 남은 저장)
    REGX="id=>{const T=UI.A.D.T,r=RV.authNorm({id,ty:'PR',nm:'R48 파일 등록',cls:'Y',conts:'',rt:'',ag:'',agt:'',from:RV.dstr(T),to:RV.dstr(T+30),fb:'P',pct:'80',max:'',emb:'',cc:'',dept:'',by:'',day:''}).rec;let n=0;UI.act('R48-03 파일 등록 '+id,S=>{n=RV.authRegFile(UI.A.D,S,[r],S.me);});return n;}"
    AQ8="UI.sdb.get().then(g=>({req:Object.keys(g.S.auth.req).filter(k=>g.S.auth.req[k].st==='sub'&&g.S.auth.req[k].why==='R47 시험').map(k=>[g.S.auth.req[k].rec.id,g.S.auth.req[k].aid||0]).sort(),rec:Object.keys(g.S.auth.rec).filter(k=>g.S.auth.rec[k].nm==='R48 파일 등록').map(k=>[k,+g.S.auth.rec[k].pct]).sort(),log:g.S.log.filter(x=>/^R47 기안/.test(x.m)).length}))"
    for mode in ('일반 저장','떠난 탭'):
        a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");nx=a4.evaluate("RV.authNextId(UI.A.D,UI.A.S,RV.authNorm({ty:'PR'}).rec.ty||'PR')");q0=c4.evaluate(AQ8)
        HOLD(c4);na=a4.evaluate(REGX,nx);WAITOK(a4,"UI.pend()>0");ob=b4.evaluate(AUTHX,['',70,'바 '+mode]);WAITOK(b4,"UI.pend()>0")
        if mode=='떠난 탭':b4.goto('about:blank');c4.wait_for_function(PN+">0",timeout=20000)
        SETTLE(a4) if mode=='떠난 탭' else SETTLE(a4,b4)
        if mode=='떠난 탭':b4.close();b4=pg4();b4.wait_for_function(PN+"===0",timeout=20000);SETTLE(b4)
        q1=c4.evaluate(AQ8);nw=[x for x in q1['req'] if x not in q0['req']]
        ok(na==1 and ob.get('id')==nx and [nx,80] in q1['rec'] and len(nw)==1 and nw[0][1]==1 and nw[0][0]!=nx and int(nw[0][0].rsplit('-',1)[1])==int(nx.rsplit('-',1)[1])+1 and q1['log']==q0['log']+1,
           f'R48-03({mode}) 먼저 파일로 등록된 번호와 겹친 자동 부여 기안 — 등록 번호 유지 · 기안은 다음 번호로 저장 '+json.dumps([nx,na,ob,nw,q1['rec'][-2:]],ensure_ascii=False))
    # R48-05: 이전 버전에서 생긴 같은 대상의 기안 두 건이 있는 확정본에 같은 대상의 세 번째 기안은 거절, 무관한 대상은 저장
    a4.evaluate("UI.sync()");b4.evaluate("UI.sync()");STALE(a4,'sync');STALE(b4,'sync')
    c4.evaluate("""(async()=>{const g=await UI.sdb.get(),S=g.S,T=UI.A.D.T,old=RV.mstAt(S,'fare',5,T+4),ym=RV.dstr(T).slice(2,4)+RV.dstr(T).slice(5,7);S.mst=S.mst||{seq:0,req:{}};
      for(const v of [30000,40000]){S.mst.seq++;S.mst.req['BM-'+ym+'-'+String(S.mst.seq).padStart(3,'0')]={k:'fare',key:5,val:old+v,old,from:T+5,why:'R48-05 기존',by:'u9',day:T,st:'sub',n:S.mst.seq};}
      g.rev='inj485';await UI.sdb.put(JSON.stringify(g));})()""")
    TC(a4);oa=a4.evaluate(MSTX,[5,10000]);ra=a4.evaluate("UI.saveWait()");ta=TL(a4);ob=b4.evaluate(MSTX,[6,10000]);rb=b4.evaluate("UI.saveWait()");UNSTALE(a4);UNSTALE(b4)
    r=c4.evaluate("UI.sdb.get().then(g=>[Object.values(g.S.mst.req).filter(x=>x.st==='sub'&&x.key===5).length,Object.values(g.S.mst.req).filter(x=>x.st==='sub'&&x.key===6&&x.why==='R47 시험').length])")
    ok(bool(oa.get('id')) and ra is False and '같은 대상의 문서를 먼저 상신' in ta and rb is True and r==[2,1],'R48-05 같은 대상의 기안이 이미 둘인 확정본 — 세 번째는 거절, 다른 대상의 기안은 저장 '+json.dumps([oa,ra,ta,ob,rb,r],ensure_ascii=False))
    # R48-02: 잠금 없는 탭(IndexedDB 프로필)에서 승인 번호 파일 등록 — 저장 거절 안내가 유지되고 「등록」 완료 안내가 그것을 덮지 않음
    d4=cx4.new_page();d4.on('pageerror',lambda e:errs.append(str(e)));d4.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});");d4.goto(URL+'#/dash');d4.wait_for_function(RDY,timeout=60000);d4.wait_for_timeout(400)
    TC(d4);d4.evaluate("""(()=>{const T=UI.A.D.T,r=RV.authNorm({id:'PR-TESTC',ty:'PR',nm:'R48-02',cls:'Y',conts:'',rt:'',ag:'',agt:'',from:RV.dstr(T),to:RV.dstr(T+30),fb:'P',pct:'80',max:'',emb:'',cc:'',dept:'',by:'',day:''}).rec;UI.A.anUp={B:{rows:[r]}};UI.ACT.anReg();})()""")
    d4.wait_for_timeout(300);t=TL(d4);r=[d4.evaluate("UI.saveWait()"),d4.evaluate("!!UI.A.S.auth.rec['PR-TESTC']"),d4.evaluate("document.querySelector('#toast').innerText")]
    ok(r[0] is False and r[1] is False and '저장소를 읽지 못해' in r[2] and '등록 —' not in t and '등록했습니다' not in t,'R48-02 잠금 없는 탭의 파일 등록 — 저장 거절 안내 유지(등록 완료 안내가 덮지 않음) · 등록되지 않음 '+json.dumps([r,t],ensure_ascii=False))
    d4.close()
    # ── GPT 49차 조치(v0.20.11) ──
    BAL="UI.A.L.bal[RV.AI[2500]]"
    def SYNC3():   # 세 탭 모두 저장이 끝난 뒤 확정 기록과 같은 화면이 될 때까지(늦게 끝난 저장 · 알림이 시험 사이에 끼지 않게)
        for _ in range(3):
            for q in (a4,b4,c4):q.wait_for_function("UI.pend()===0",timeout=30000);q.evaluate("UI.saveWait()")
            a4.wait_for_timeout(300)
            for q in (a4,b4,c4):q.evaluate("UI.sync()")
            a4.wait_for_timeout(300);g=c4.evaluate("UI.sdb.get().then(g=>g.rev)")
            if all(q.evaluate("UI.rev()")==g for q in (a4,b4,c4)):return
        a4.wait_for_timeout(300)
    def OLDCANCEL(buyer):   # 이전 버전 탭(v0.20.4)에서 판매 등록 취소(실제 그 판의 동작)
        if OLD204:
            o=cx4.new_page();o.goto(f'http://127.0.0.1:{PORT}/_v0204.html?asof={ASOF}#/ac-gv');o.wait_for_function(RDY,timeout=60000);o.wait_for_timeout(400)
            o.evaluate("b=>{const q=UI.A.S.ops.gv,id=Object.keys(q).find(k=>q[k].buyer===b);UI.ACT.gvX({id});}",buyer);o.evaluate("UI.saveWait()");o.wait_for_timeout(300);o.goto('about:blank');o.close();return
        c4.evaluate(f"""b=>{{const o=JSON.parse(localStorage.getItem('{KEY}')),S=o.S,q=S.ops.gv,id=Object.keys(q).find(k=>q[k].buyer===b);delete q[id];S.v=(S.v||0)+1;
          Storage.prototype.setItem.call(localStorage,'{KEY}',JSON.stringify({{asof:o.asof,rev:'old'+Date.now().toString(36),S,pd:o.pd||[]}}));}}""",buyer)
    GVB="t=>UI.sdb.get().then(g=>{const q=(g&&g.S.ops&&g.S.ops.gv)||{};const ks=Object.keys(q).filter(k=>q[k].buyer.indexOf(t)===0);return {ids:ks.sort(),amt:ks.map(k=>q[k].amt).sort((a,b)=>a-b),seq:((g.S.ops||{}).seq||{}).GVS||0,n:g.n,log:g.S.log.filter(x=>x.m.indexOf('상품권 판매를 등록했습니다')===0).length};})"
    QA="t=>UI.sdb.get().then(g=>{const q=(g&&g.S.ops&&g.S.ops.gv)||{};const ks=Object.keys(q).filter(k=>q[k].buyer.indexOf(t)===0);return {amt:ks.map(k=>q[k].amt).sort((a,b)=>a-b),n:g.n,leg:(g.leg||[]).length,lgd:g.lgd||0,lg:g.leg||[],logs:g.S.log.filter(x=>x.m.indexOf('상품권 판매를 등록했습니다')===0).length};})"
    # ── GPT 53차 조치(v0.20.15) ── 새 프로필(앞 시험의 많은 기록 없이 — 비교판에서도 같은 조건이 그대로 재현되게)
    for q in list(cx4.pages):q.close()
    cx4.close();cx4=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx4);cx4.add_init_script(TREC)
    a4=pg4();a4.evaluate("UI.act('R53 시작',S=>{})");a4.evaluate("UI.saveWait()");b4=pg4();c4=pg4()
    def U1():
        a4.evaluate("UI.ACT.setMe({id:'u1',stay:1})");a4.evaluate("UI.saveWait()")
    # ── GPT 56차 조치(v0.20.18) — 사장님 결정: 이전 버전 탭(저장 세대 n 없는 사본)과 동시 사용 제외 ──
    #   확정 기록이 있으면 이전 버전 탭이 쓴 사본은 받아들이지도 합치지도 않고 안내만 함. 이 버전 탭끼리의 저장 · 남은 저장 복구는 그대로
    OLDK='이전 버전 Liberaura Revenue 탭'
    GLOG="t=>UI.sdb.get().then(g=>g.S.log.filter(x=>typeof x.m==='string'&&x.m.indexOf(t)>=0).length)"
    NOLD="UI.sdb.get().then(g=>{const lo=JSON.parse(localStorage.getItem('sdr-state-v5')||'null');return [g.n,lo&&lo.n!=null,lo&&lo.rev===g.rev];})"
    def CNT(q):return q.evaluate("k=>(window.__tl||[]).filter(x=>x.indexOf(k)>=0).length",OLDK)
    # P1(R56-01 계열): 이전 버전 탭의 판매(F1) → 그 판매 취소(F2). 열린 탭(알림) · 아직 보지 못한 탭(잠금 안 저장) · 새 탭(부팅) 어디에서도 반영하지 않음
    U1();SYNC3();e0=pg4('ac-gv');bal0=e0.evaluate(BAL)-0;e0.close()
    TC(a4);TC(b4);STALE(a4,'sync')
    v4=OLDSELL('P1 구판 220',220000);OLDCANCEL('P1 구판 220');b4.wait_for_timeout(800)
    nb=CNT(b4);sb=b4.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='P1 구판 220')")
    a4.evaluate("UI.act('P1 이 버전 처리',S=>{S.dl.p1=1;})");ra=a4.evaluate("UI.saveWait()");UNSTALE(a4);na=CNT(a4)
    e4=pg4('ac-gv');TC(e4);ne=e4.evaluate("k=>(window.__tl||[]).length",OLDK);q=e4.evaluate(QA,'P1 구판');bal1=e4.evaluate(BAL)-0;g=e4.evaluate(NOLD);dl=e4.evaluate("UI.sdb.get().then(g=>g.S.dl.p1||0)");lg=e4.evaluate(GLOG,'220,000원');pn=e4.evaluate(PN);vr=e4.evaluate(VER);e4.close()
    ok(nb>=1 and not sb and ra is True and na>=1 and q['amt']==[] and abs(bal1-bal0)<1 and dl==1 and g[1] and g[2] and pn==0 and vr,
       f'P1 {v4} 탭의 판매 · 취소 사본 — 열린 탭은 안내 한 번 · 화면에 넣지 않음, 보지 못한 탭의 저장은 이 버전 처리만 확정(안내), 확정본 · 사본은 이 버전 값 · 전표 변동 0 '+json.dumps([nb,sb,ra,na,q['amt'],bal1-bal0,dl,g,lg,pn],ensure_ascii=False))
    # P1-부팅: 확정 기록에 없는 이전 버전 사본이 남은 채 새 탭이 열림 → 부팅 때 안내, 화면 · 확정 기록은 그대로, 남은 저장 없음
    SYNC3();STALE(a4,'sync');STALE(b4,'sync');STALE(c4,'sync');OLDSELL('P1 부팅 구판 150',150000);n0=c4.evaluate("UI.sdb.get().then(g=>g.n)")
    e4=pg4('ac-gv');e4.wait_for_timeout(600);nt=CNT(e4);sc=e4.evaluate("document.querySelector('#pg').innerText.includes('P1 부팅 구판 150')");q=e4.evaluate(QA,'P1 부팅');n1=e4.evaluate("UI.sdb.get().then(g=>g.n)");pn=e4.evaluate(PN)
    e4.evaluate("UI.act('P1 부팅 뒤 처리',S=>{S.dl.p1b=1;})");rb=e4.evaluate("UI.saveWait()");g=e4.evaluate(NOLD);q2=e4.evaluate(QA,'P1 부팅');e4.close();UNSTALE(a4);UNSTALE(b4);UNSTALE(c4)
    ok(nt==1 and not sc and q['amt']==[] and n1==n0 and pn==0 and rb is True and g[0]==n0+1 and g[1] and q2['amt']==[],'P1 부팅 경로 — 이전 버전 사본은 화면 · 확정 기록에 넣지 않고 안내 한 번, 그 뒤 이 버전 처리는 정상 확정 '+json.dumps([nt,sc,q['amt'],n0,n1,pn,rb,g,q2['amt']],ensure_ascii=False))
    # P2(R56-02 계열): 이 버전에서 판매 → 이 버전에서 취소. 취소 전 값을 가진 이전 버전 탭이 그 위에 440,000 판매를 저장해도 취소는 유지 · 이전 버전 판매도 들어오지 않음
    U1();SYNC3();e0=pg4('ac-gv');bal0=e0.evaluate(BAL)-0;e0.close()
    GVF(a4,'P2 이 버전 220',220000);a4.click(GVS);SETTLE(a4);L1=a4.evaluate(f"localStorage.getItem('{KEY}')")
    a4.evaluate("b=>{const q=UI.A.S.ops.gv,id=Object.keys(q).find(k=>q[k].buyer===b);UI.ACT.gvX({id});}",'P2 이 버전 220');SETTLE(a4);SYNC3()
    TC(b4);c4.evaluate(f"j=>Storage.prototype.setItem.call(localStorage,'{KEY}',j)",L1)   # 이전 버전 탭이 취소 전 값을 읽어 둔 상태
    OLDSELL('P2 구판 440',440000);b4.wait_for_timeout(800);nb=CNT(b4)
    b4.evaluate("UI.act('P2 이 버전 처리',S=>{S.dl.p2=1;})");rb=b4.evaluate("UI.saveWait()")
    e4=pg4('ac-gv');q=e4.evaluate(QA,'P2');bal1=e4.evaluate(BAL)-0;cxl=e4.evaluate(GLOG,'취소');dl=e4.evaluate("UI.sdb.get().then(g=>g.S.dl.p2||0)");pn=e4.evaluate(PN);vr=e4.evaluate(VER);e4.close()
    ok(nb>=1 and rb is True and q['amt']==[] and abs(bal1-bal0)<1 and cxl>=1 and dl==1 and pn==0 and vr,
       'P2 이 버전에서 취소한 판매 — 취소 전 값에서 이어 쓴 이전 버전 사본(440,000 판매)을 합치지 않아 취소 유지 · 이전 버전 판매 없음 · 전표 변동 0 · 이 버전 처리 확정 '+json.dumps([nb,rb,q['amt'],bal1-bal0,cxl,dl,pn],ensure_ascii=False))
    # P3(R56-03 계열): 이전 버전 탭의 기준 운임 기안 · 판매가 담긴 사본이 있는 동안 이 버전 탭이 다른 노선 기안 · 판매를 처리 — 거절 · 누락 없이 확정
    U1();SYNC3();e0=pg4('ac-gv');bal0=e0.evaluate(BAL)-0;e0.close()
    c4.evaluate(f"""()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')),S=o.S,T=UI.A.D.T;RV.mstReq(UI.A.D,S,{{k:'fare',key:5,val:RV.mstAt(S,'fare',5,T+4)+10000,from:T+5,why:'P3 구판'}},'u9');S.log.push({{t:Date.now(),m:'P3 구판 기준 운임 상신',u:'u9'}});
      Storage.prototype.setItem.call(localStorage,'{KEY}',JSON.stringify({{asof:o.asof,rev:'oldp3'+Date.now().toString(36),S,pd:o.pd||[]}}));}}""")
    OLDSELL('P3 구판 440',440000);b4.wait_for_timeout(600)
    TC(a4);oa=a4.evaluate(MSTX,[6,10000]);ra=a4.evaluate("UI.saveWait()");ta=TL(a4)
    GVF(a4,'P3 이 버전 330',330000);a4.click(GVS);rs=a4.evaluate("UI.saveWait()")
    e4=pg4('ac-gv');m=e4.evaluate("UI.sdb.get().then(g=>[Object.values(g.S.mst.req).filter(x=>x.why==='P3 구판').length,Object.values(g.S.mst.req).filter(x=>x.st==='sub'&&x.key===6&&x.why==='R47 시험').length])")
    q=e4.evaluate(QA,'P3');bal1=e4.evaluate(BAL)-0;pn=e4.evaluate(PN);vr=e4.evaluate(VER);e4.close()
    ok(bool(oa.get('id')) and ra is True and '같은 대상의 문서를 먼저 상신' not in ta and rs is True and m==[0,1] and q['amt']==[330000] and abs(abs(bal1-bal0)-330000)<1 and pn==0 and vr,
       'P3 이전 버전 사본(기준 운임 기안 · 판매)이 있는 동안 이 버전의 다른 노선 기안 · 판매 — 거절 없이 확정, 이전 버전 기안 · 판매는 들어오지 않음 · 전표 330,000 '+json.dumps([oa,ra,ta,rs,m,q['amt'],bal1-bal0,pn],ensure_ascii=False))
    # P4: 이 버전 탭이 저장 중 떠남(남은 저장) + 그사이 이전 버전 사본 — 새 탭의 부팅 복구는 남은 저장만 확정
    U1();SYNC3();e0=pg4('ac-gv');bal0=e0.evaluate(BAL)-0;e0.close()
    STALE(a4,'sync');STALE(c4,'sync');OLDSELL('P4 구판 260',260000)   # 이전 버전 화면은 부팅 때 같은 잠금을 쓰므로 잠금을 잡기 전에
    h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
    GVF(b4,'P4 이 버전 120',120000);b4.click(GVS);WAITOK(b4,"UI.pend()>0");b4.goto('about:blank');h4.wait_for_function(PN+">0",timeout=20000);RELEASE()
    e4=pg4('ac-gv');WAITOK(e4,PN+"===0");e4.wait_for_timeout(500);q=e4.evaluate(QA,'P4');bal1=e4.evaluate(BAL)-0;pn=e4.evaluate(PN);vr=e4.evaluate(VER);g=e4.evaluate(NOLD);n4=CNT(e4)+CNT(a4)+CNT(c4);e4.close();UNSTALE(a4);UNSTALE(c4)   # 남은 저장을 복구한 탭(열린 탭 a4 · c4 또는 새 탭 e4)에 안내
    for x in list(cx4.pages):x.close()
    a4=pg4();b4=pg4();c4=pg4()
    ok(q['amt']==[120000] and abs(abs(bal1-bal0)-120000)<1 and pn==0 and vr and g[1] and n4>=1,'P4 떠난 탭의 남은 저장은 부팅 복구로 확정 · 그사이 이전 버전 사본(260,000)은 반영하지 않음 · 남은 저장을 복구한 탭에 안내(v0.20.19 R57-04 — 이 버전 탭이 모두 떠난 경우는 R57-04 시험) '+json.dumps([q['amt'],bal1-bal0,pn,g,n4],ensure_ascii=False))
    # P5: 같은 이전 버전 사본은 몇 번 다시 보아도 안내 한 번 · 화면 불러오기는 false
    SYNC3();TC(b4);STALE(a4,'sync');STALE(c4,'sync');OLDSELL('P5 구판 100',100000);b4.wait_for_timeout(600)
    n5a=CNT(b4);sy=[b4.evaluate("UI.sync()") for _ in range(3)];b4.wait_for_timeout(300);n5=CNT(b4);UNSTALE(a4);UNSTALE(c4)
    a4.evaluate("UI.act('P5 정리',S=>{S.dl.p5=1;})");a4.evaluate("UI.saveWait()");SYNC3()
    ok(sy==[False,False,False] and n5a>=1 and n5==n5a,'P5 같은 이전 버전 사본 — 다시 불러와도 받아들이지 않고 안내도 되풀이하지 않음 '+json.dumps([sy,n5a,n5]))
    # ── GPT 57차 조치(v0.20.19) ── 이전 버전 사본이 「확정 기록을 아직 모르는」 경로로 들어오지 않게 · 안내가 저장 결과 안내와 함께 남게
    OLDE='older Liberaura Revenue tab'
    def OLDW(q,tag,me='u4'):   # 이전 버전 탭이 쓴 것과 같은 형식(n 없음)의 사본 — 판매 1건과 사용자 전환이 담긴 값(정책상 반영되지 않으므로 형식만 같으면 됨)
        return q.evaluate(f"""a=>{{const o=JSON.parse(localStorage.getItem('{KEY}')),S=o.S,rv='oldw'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),T=(window.UI&&UI.A&&UI.A.D)?UI.A.D.T:0;S.ops=S.ops||{{}};S.ops.gv=S.ops.gv||{{}};S.ops.seq=S.ops.seq||{{}};S.ops.seq.GVS=(S.ops.seq.GVS||0)+1;
          S.ops.gv['GV-OLD-'+Date.now().toString(36)]={{day:T,buyer:a[0],amt:260000,by:a[1],memo:''}};S.me=a[1];S.log.push({{t:Date.now(),m:'상품권 판매를 등록했습니다 — 260,000원',u:a[1]}});
          Storage.prototype.setItem.call(localStorage,'{KEY}',JSON.stringify({{asof:o.asof,rev:rv,S,pd:o.pd||[]}}));return rv;}}""",[tag,me])
    SALE="t=>UI.sdb.get().then(g=>{const q=g.S.ops.gv||{};const ks=Object.keys(q).filter(k=>q[k].buyer.indexOf(t)===0);return {me:g.S.me,s:ks.map(k=>[q[k].amt,q[k].by]).sort(),u:g.S.log.filter(x=>typeof x.m==='string'&&/상품권 판매를 등록했습니다 — 330,000원/.test(x.m)).map(x=>x.u).slice(-1)};})"
    IDBF="(()=>{window.__idbf=window.__idbf==null?%d:window.__idbf;const P=IDBObjectStore.prototype,G=P.get;P.get=function(k){if(this.name==='kv'&&k==='rec2'&&window.__idbf>0){window.__idbf--;throw new DOMException('x','AbortError');}return G.call(this,k);};})()"
    # R57-01: 부팅 때 확정 기록 첫 읽기만 실패 — 다시 읽어 확정 기록으로 시작(u4 · 이전 버전 판매가 화면에 들어오지 않음), 새 판매는 u1
    U1();SYNC3();a4.close();b4.close();c4.close()
    z=pg4('ac-gv');OLDW(z,'Q1 구판 260');z.close()
    e4=cx4.new_page();e4.on('pageerror',lambda e:errs.append(str(e)));e4.add_init_script(IDBF%1);e4.goto(URL+'#/ac-gv');e4.wait_for_function(RDY,timeout=60000);e4.wait_for_timeout(600)
    s0=e4.evaluate("[UI.A.S.me,Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='Q1 구판 260'),window.__idbf]");n1=CNT(e4)
    GVF(e4,'Q1 이 버전 330',330000);e4.click(GVS);r1=e4.evaluate("UI.saveWait()");q1=e4.evaluate(SALE,'Q1');e4.close()
    ok(s0==['u1',False,0] and n1==1 and r1 is True and q1['me']=='u1' and q1['s']==[[330000,'u1']] and q1['u']==['u1'],'R57-01 부팅 때 확정 기록 첫 읽기 실패 — 다시 읽어 확정 기록(u1)으로 시작 · 이전 버전 판매 · u4 들어오지 않음 · 안내 1회 · 새 판매 등록자 · 처리 기록 u1 '+json.dumps([s0,n1,r1,q1],ensure_ascii=False))
    # R57-01(계속 실패): 처리를 막은 채 다시 읽음 — 막힌 동안 저장 없음, 읽기가 돌아오면 확정 기록으로 다시 만들고 그 뒤 처리는 u1
    z=pg4('ac-gv');OLDW(z,'Q1b 구판 260');g0=z.evaluate("UI.sdb.get().then(g=>g.n)");z.close()
    e4=cx4.new_page();e4.on('pageerror',lambda e:errs.append(str(e)));e4.add_init_script(IDBF%100000);e4.goto(URL+'#/ac-gv');e4.wait_for_function(RDY,timeout=60000);e4.wait_for_timeout(600)
    s0=e4.evaluate("[UI.A.S.me,Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='Q1b 구판 260')]")
    TC(e4);GVF(e4,'Q1b 이 버전 330',330000);e4.click(GVS);e4.wait_for_timeout(400);tb=TL(e4);pb=e4.evaluate("UI.pend()")
    e4.evaluate("window.__idbf=0");e4.wait_for_function("UI.A.S.ops&&Object.keys(UI.A.S.ops.gv||{}).length>0&&UI.rev()!=null",timeout=20000);e4.wait_for_timeout(300)
    s1=e4.evaluate("[UI.A.S.me,Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='Q1b 구판 260')]");g1=e4.evaluate("UI.sdb.get().then(g=>g.n)")
    GVF(e4,'Q1b 이 버전 330',330000);e4.click(GVS);r1=e4.evaluate("UI.saveWait()");q1=e4.evaluate(SALE,'Q1b');e4.close()
    ok(s0[1] is False and '저장소를 읽지 못해' in tb and pb==0 and g1==g0 and s1==['u1',False] and r1 is True and q1['s']==[[330000,'u1']] and q1['u']==['u1'],'R57-01 확정 기록 읽기가 계속 실패 — 이전 버전 사본으로 시작하지 않고 처리 막음(저장 없음) · 읽기가 돌아오면 확정 기록으로 다시 만든 뒤 처리는 u1 '+json.dumps([s0,tb,pb,g0,g1,s1,r1,q1],ensure_ascii=False))
    a4=pg4();b4=pg4();c4=pg4()
    # R57-03: 보기 전용 새 창 — 이전 버전 사본이 있어도 확정 기록으로 열림(원래 창과 같은 판매 · 전표) · 안내 · 공용 저장소에 쓰지 않음
    U1();SYNC3();TC(a4);a4.evaluate("location.hash='#/dash'");a4.wait_for_timeout(300);OLDW(c4,'Q3 구판 260');a4.wait_for_timeout(800)
    lsb=a4.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,k.startsWith('sdr-state')?0:localStorage.getItem(k)]))")
    with cx4.expect_page() as pi:a4.click('#popBtn')
    pv=pi.value;pv.wait_for_function(RDY,timeout=60000);pv.wait_for_timeout(900)
    v=[pv.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='Q3 구판 260')"),pv.evaluate(BAL)-0,a4.evaluate(BAL)-0,pv.evaluate("k=>(window.__tl||[]).filter(x=>x.indexOf(k)>=0).length",OLDK),
       pv.evaluate("document.querySelector('#pg').innerText.includes('Q3 구판 260')")]
    pv.evaluate("UI.reloadS()");v2=pv.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='Q3 구판 260')")
    lsa=a4.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,k.startsWith('sdr-state')?0:localStorage.getItem(k)]))");pv.close()
    ok(v[0] is False and abs(v[1]-v[2])<1 and v[3]==1 and v[4] is False and v2 is False and lsa==lsb,'R57-03 보기 전용 새 창 — 확정 기록으로 열려 원래 창과 판매 · 전표 같음, 이전 버전 판매 없음 · 안내 1회 · 되돌리기도 확정 값 · 공용 저장소 쓰기 없음 '+json.dumps(v+[v2,lsa==lsb],ensure_ascii=False))
    a4.evaluate("UI.act('Q3 정리',S=>{S.dl.q3=1;})");a4.evaluate("UI.saveWait()")
    # R57-04: 남은 저장 부팅 복구 — 그사이 이전 버전 사본(이 버전 탭이 모두 떠난 뒤)에 대한 안내가 한국어 · 영어 모두 한 번
    for lang in ('ko','en'):
        U1();SYNC3();tg=f'Q4 {lang}'
        h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
        GVF(b4,tg+' 이 버전 120',120000);b4.click(GVS);WAITOK(b4,"UI.pend()>0");b4.goto('about:blank');h4.wait_for_function(PN+">0",timeout=20000)
        a4.close();c4.close();b4.close()
        h4.evaluate(f"""()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));delete o.n;delete o.cp;delete o.f;o.rev='oldq4'+Date.now().toString(36);o.S.me='u4';o.S.dl.q4old=1;localStorage.setItem('{KEY}',JSON.stringify(o));}}""");RELEASE()
        e4=cx4.new_page();e4.on('pageerror',lambda e:errs.append(str(e)));e4.goto(URL+('&lang=en' if lang=='en' else '')+'#/ac-gv');e4.wait_for_function(RDY,timeout=60000);WAITOK(e4,PN+"===0");e4.wait_for_timeout(900)
        k=OLDE if lang=='en' else OLDK;n4=e4.evaluate("k=>(window.__tl||[]).filter(x=>x.indexOf(k)>=0).length",k);q=e4.evaluate(QA,tg);pn=e4.evaluate(PN);ol=e4.evaluate("UI.sdb.get().then(g=>[g.S.dl.q4old||0,g.S.me])")
        for x in list(cx4.pages):x.close()
        a4=pg4();b4=pg4();c4=pg4()
        ok(n4==1 and q['amt']==[120000] and pn==0 and ol==[0,'u1'],f'R57-04({lang}) 남은 저장 부팅 복구 — 이 버전 판매 복구 · 이전 버전 사본 반영 안 함 · 안내 1회 '+json.dumps([n4,q['amt'],pn,ol],ensure_ascii=False))
    for x in list(cx4.pages):x.close()
    z=cx4.new_page();z.goto(URL+'&lang=ko#/dash');z.wait_for_function(RDY,timeout=60000);z.close()   # 영어 화면 시험이 남긴 언어 설정을 한국어로
    a4=pg4();b4=pg4();c4=pg4()
    # R57-05: 잠금 안에서 처음 본 이전 버전 사본 — 안내가 저장 결과 안내와 함께 남음(단독 저장: 실행 취소 단추 유지 · 합쳐 저장 · 쓰기 실패)
    ENT="k=>(window.__tl||[]).filter(x=>x.indexOf(k)>=0)"
    U1();SYNC3();TC(a4);h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
    GVF(a4,'Q5a 이 버전 330',330000);a4.click(GVS);WAITOK(a4,"UI.pend()>0");STALE(b4,'sync');STALE(c4,'sync');OLDW(c4,'Q5a 구판 260');a4.wait_for_function("(()=>{const o=JSON.parse(localStorage.getItem('sdr-state-v5')||'null');return !!o&&o.n==null;})()",timeout=10000);RELEASE();WAITOK(a4,"UI.pend()===0");a4.wait_for_timeout(200)
    ea=a4.evaluate(ENT,OLDK);ud=a4.evaluate("!!document.querySelector('#toast [data-act=undo]')&&!document.querySelector('#toast').hidden");qa=a4.evaluate(QA,'Q5a');UNSTALE(b4);UNSTALE(c4);h4.close()
    ok(len(ea)==1 and '상품권 판매를 등록했습니다' in ea[0] and ud and qa['amt']==[330000],'R57-05 단독 저장 — 판매 등록 안내와 이전 버전 안내가 함께 · 실행 취소 단추 유지 '+json.dumps([ea,ud,qa['amt']],ensure_ascii=False))
    U1();SYNC3();STALE(b4,'sync');GVF(a4,'Q5b A 140',140000);a4.click(GVS);SETTLE(a4)
    TC(b4);h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
    GVF(b4,'Q5b B 330',330000);b4.click(GVS);WAITOK(b4,"UI.pend()>0");STALE(a4,'sync');STALE(c4,'sync');OLDW(c4,'Q5b 구판 260');b4.wait_for_function("(()=>{const o=JSON.parse(localStorage.getItem('sdr-state-v5')||'null');return !!o&&o.n==null;})()",timeout=10000);RELEASE();WAITOK(b4,"UI.pend()===0");b4.wait_for_timeout(200)
    eb=b4.evaluate(ENT,OLDK);qb=b4.evaluate(QA,'Q5b');UNSTALE(a4);UNSTALE(b4);UNSTALE(c4);h4.close()
    ok(len(eb)==1 and '합쳐 저장' in eb[0] and qb['amt']==[140000,330000],'R57-05 두 탭 합쳐 저장 — 합쳐 저장 안내와 이전 버전 안내가 함께 '+json.dumps([eb,qb['amt']],ensure_ascii=False))
    U1();SYNC3();TC(a4);h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
    GVF(a4,'Q5c 이 버전 330',330000);a4.click(GVS);WAITOK(a4,"UI.pend()>0");STALE(b4,'sync');STALE(c4,'sync');OLDW(c4,'Q5c 구판 260');a4.wait_for_function("(()=>{const o=JSON.parse(localStorage.getItem('sdr-state-v5')||'null');return !!o&&o.n==null;})()",timeout=10000);a4.evaluate(QF);RELEASE();WAITOK(a4,"UI.pend()===0");a4.wait_for_timeout(200);a4.evaluate(QR)
    ec=a4.evaluate(ENT,OLDK);qc=a4.evaluate(QA,'Q5c');sy=[a4.evaluate("UI.sync()") for _ in range(3)];a4.wait_for_timeout(300);ec2=a4.evaluate(ENT,OLDK);UNSTALE(b4);UNSTALE(c4);h4.close()
    ok(len(ec)==1 and '저장하지 못했습니다' in ec[0] and qc['amt']==[] and sy==[False,False,False] and len(ec2)==1,'R57-05 쓰기 실패 — 실패 안내와 이전 버전 안내가 함께 · 같은 사본은 다시 안내하지 않음 '+json.dumps([ec,qc['amt'],sy,len(ec2)],ensure_ascii=False))
    a4.evaluate("UI.act('Q5 정리',S=>{S.dl.q5=1;})");a4.evaluate("UI.saveWait()");SYNC3()
    # R57-02: 확정 기록이 없는 프로필에서 연 두 탭 — B는 A의 첫 확정 알림을 아직 못 받음. 이전 버전 사본(u4 · 판매)을 B가 불러와도 받아들이지 않고 확정 기록을 읽어 u1로
    cx5=b.new_context(viewport={'width':1440,'height':900});NOFONT(cx5);cx5.add_init_script(TREC)
    def pg5(h='ac-gv'):
        q=cx5.new_page();q.on('pageerror',lambda e:errs.append(str(e)));q.goto(URL+'#/'+h);q.wait_for_function(RDY,timeout=60000);q.wait_for_timeout(300);return q
    a5=pg5();b5=pg5();n0=b5.evaluate("UI.sdb.get()")
    STALE(b5,'sync');GVF(a5,'Q2 A 110',110000);a5.click(GVS);a5.evaluate("UI.saveWait()");a5.wait_for_timeout(300)
    rv5=OLDW(a5,'Q2 구판 260');TC(b5)
    got=WAITOK(b5,"(()=>{const o=JSON.parse(Storage.prototype.__g?Storage.prototype.__g.call(localStorage,'sdr-state-v5'):localStorage.getItem('sdr-state-v5'));return !!o&&o.rev==='"+rv5+"'&&o.n==null&&o.S.me==='u4';})()")   # v0.20.21(R59-07): B가 그 사본(rev)을 실제로 볼 때까지 — 전파 전이면 직전 이 버전 사본을 읽어 true가 됨
    ok(got,'R57-02 전제 — 이전 버전 사본이 B 탭에 도착')
    sy=b5.evaluate("UI.__sync()");me1=b5.evaluate("UI.A.S.me");b5.wait_for_timeout(800);UNSTALE(b5);b5.evaluate("UI.sync()");b5.wait_for_timeout(800)   # 알림이 늦게 와 다시 불러올 때도 확정 기록을 읽어 그 값으로
    s2=b5.evaluate("[UI.A.S.me,Object.values(UI.A.S.ops.gv||{}).some(x=>x.buyer==='Q2 구판 260'),Object.values(UI.A.S.ops.gv||{}).some(x=>x.buyer==='Q2 A 110')]");n2=CNT(b5)
    GVF(b5,'Q2 B 330',330000);b5.click(GVS);r2=b5.evaluate("UI.saveWait()");q2=b5.evaluate(SALE,'Q2')
    cx5.close()
    ok(n0 is None and sy is False and me1=='u1' and s2==['u1',False,True] and n2==1 and r2 is True and q2['me']=='u1' and q2['s']==[[110000,'u1'],[330000,'u1']] and q2['u']==['u1'],
       'R57-02 첫 확정 알림이 늦은 탭 — 이전 버전 사본을 받아들이지 않고(false) 확정 기록을 읽어 u1 · A의 판매로, 안내 1회 · 새 판매 등록자 · 처리 기록 u1 '+json.dumps([n0,sy,me1,s2,n2,r2,q2],ensure_ascii=False))
    # ── GPT 58차 조치(v0.20.20) ──
    LSF="(()=>{const P=Storage.prototype;if(!P.__s0)P.__s0=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5'&&window.__lsf)throw new DOMException('q','QuotaExceededError');return P.__s0.call(this,k,v);};window.__lsf=1;})()"
    GSALE="t=>UI.sdb.get().then(g=>{const q=(g.S.ops||{}).gv||{};return {me:g.S.me,s:Object.values(q).filter(x=>x.buyer.indexOf(t)===0).map(x=>[x.amt,x.by]).sort()};})"
    for q in list(cx4.pages):q.close()   # v0.20.21(R59-06): 앞 시험의 탭이 남아 있으면 그 탭이 남은 저장을 먼저 처리해 안내가 그쪽에 뜸 — 이 묶음은 새 탭 셋만으로
    a4=pg4();b4=pg4();c4=pg4()
    # R58-01 일반 저장: B가 u1로 판매 양식 작성 중, A가 사본 쓰기만 실패한 채 u4로 전환을 확정(B는 알림을 못 받음) → B 제출은 거절 · 판매 없음 · B 화면 u4
    U1();SYNC3();STALE(b4,'sync');GVF(b4,'R58a B 330',330000)
    a4.evaluate(LSF);a4.evaluate("UI.ACT.setMe({id:'u4'})");a4.evaluate("UI.saveWait()");a4.evaluate("window.__lsf=0");g1=a4.evaluate(GSALE,'R58a')
    LGQ="UI.sdb.get().then(g=>g.S.log.filter(x=>typeof x.m==='string'&&x.m.indexOf('330,000원')>=0&&x.u==='u1').length)";lg0=a4.evaluate(LGQ)
    TC(b4);b4.click(GVS);rb=b4.evaluate("UI.saveWait()");b4.wait_for_timeout(400);tb=TL(b4);mb=b4.evaluate("[UI.A.S.me,!document.querySelector('#sheet').hidden]");UNSTALE(b4)
    g2=a4.evaluate(GSALE,'R58a');lg=a4.evaluate(LGQ)-lg0
    ok(g1['me']=='u4' and '사용자를 변경해' in tb and mb==['u4',False] and g2['s']==[] and g2['me']=='u4' and lg==0,'R58-01 일반 저장 — 다른 탭이 사용자를 변경해 먼저 확정하면 이전 사용자 양식의 판매는 거절(판매 · 처리 기록 없음) · 화면 u4 · 입력 창 닫음 '+json.dumps([g1,rb,tb,mb,g2,lg],ensure_ascii=False))
    # R58-01 남은 저장: A가 u4로 전환을 확정한 뒤, 그걸 못 본 B가 u1로 제출(잠금 대기)하고 떠남 → 남은 저장을 처리할 때 이전 사용자 처리는 버리고 안내
    U1();SYNC3();STALE(b4,'sync');a4.evaluate("UI.ACT.setMe({id:'u4'})");a4.evaluate("UI.saveWait()")
    h4=cx4.new_page();h4.goto(f'http://127.0.0.1:{PORT}/vela_master.json');HOLD(h4)
    GVF(b4,'R58b B 330',330000);b4.click(GVS);WAITOK(b4,"UI.pend()>0");b4.goto('about:blank');h4.wait_for_function(PN+">0",timeout=20000)
    lkn=[len(cx4.pages),h4.evaluate("navigator.locks.query().then(s=>s.pending.filter(x=>x.name==='sdr-state-v5-save').length)")]   # 업무 탭 A · C + 떠난 B + 잠금 탭 = 4 · 잠금 대기는 A · C 몫뿐
    TC(a4);TC(c4);RELEASE();WAITOK(a4,PN+"===0");a4.wait_for_timeout(1500);ta=TL(a4)+' | '+TL(c4)   # 남은 저장은 열린 탭 중 먼저 저장하는 탭이 처리(그 탭에 안내)
    a4.evaluate("UI.act('R58b 정리',S=>{S.dl.r58b=1;})");a4.evaluate("UI.saveWait()")
    g3=a4.evaluate(GSALE,'R58b');pn=a4.evaluate(PN);h4.close();b4.close();b4=pg4()
    ok(lkn[0]==4 and lkn[1]<=2 and g3['s']==[] and g3['me']=='u4' and pn==0 and '이전 사용자의 처리는' in ta,'R58-01 남은 저장 — 사용자를 바꾼 뒤의 이전 사용자 처리는 저장하지 않고 안내 · 남은 저장 0 '+json.dumps([lkn,g3,pn,ta],ensure_ascii=False))
    # R58-01 대조: 같은 사용자끼리의 별개 판매는 그대로 합쳐 모두 확정
    U1();SYNC3();STALE(b4,'sync');GVF(a4,'R58c A 110',110000);a4.click(GVS);a4.evaluate("UI.saveWait()");GVF(b4,'R58c B 220',220000);b4.click(GVS);rc=b4.evaluate("UI.saveWait()");UNSTALE(b4);g4=a4.evaluate(GSALE,'R58c')
    ok(rc is True and g4['s']==[[110000,'u1'],[220000,'u1']],'R58-01 대조 — 같은 사용자끼리의 별개 판매는 합쳐 모두 확정 '+json.dumps([rc,g4],ensure_ascii=False))
    # R58-02: 확정 사용자 u4 · 사본 없음 · 확정 기록 읽기 계속 실패 중 ?tour=dsr — 읽기 전에는 시연을 시작하지 않고, 읽은 뒤 시작해 마치면 u4
    SYNC3();a4.evaluate("UI.ACT.setMe({id:'u4'})");a4.evaluate("UI.saveWait()");SYNC3();a4.close();b4.close();c4.close()
    z=cx4.new_page();z.goto(f'http://127.0.0.1:{PORT}/vela_master.json');z.evaluate(f"localStorage.removeItem('{KEY}')");z.close()
    e4=cx4.new_page();e4.on('pageerror',lambda e:errs.append(str(e)));e4.add_init_script(IDBF%100000);e4.goto(URL+'&tour=dsr#/dash');e4.wait_for_function(RDY,timeout=60000);e4.wait_for_timeout(900)
    t0=e4.evaluate("[!!document.querySelector('#tour'),sessionStorage.getItem('sdr-tour')]")
    e4.evaluate("window.__idbf=0");WAITOK(e4,"!!document.querySelector('#tour')");e4.wait_for_timeout(400)
    t1=e4.evaluate("(JSON.parse(sessionStorage.getItem('sdr-tour')||'{}')).from||null")
    e4.evaluate("UI.ACT.tourEnd()");e4.evaluate("UI.saveWait()");e4.wait_for_timeout(300);t2=e4.evaluate("UI.sdb.get().then(g=>g.S.me)");e4.close()
    ok(t0==[False,None] and t1=='u4' and t2=='u4','R58-02 확정 기록 읽기 실패 중 시연 주소 — 읽기 전에는 시작하지 않음 · 읽은 뒤 시작(복귀 사용자 u4) · 마치면 u4 '+json.dumps([t0,t1,t2],ensure_ascii=False))
    a4=pg4();b4=pg4();c4=pg4();U1();SYNC3()
    # R58-03: 보기 전용 새 창 — 저장소(IndexedDB) 첫 열기만 실패해도 이전 버전 사본으로 열지 않고 다시 읽어 원래 창과 같은 값
    cx4.add_init_script("(()=>{const F=IDBFactory.prototype,O=F.open;F.open=function(nm,...a){if(nm==='sdr-state'&&window.opener&&localStorage.getItem('__r58op')){localStorage.removeItem('__r58op');throw new DOMException('x','UnknownError');}return O.call(this,nm,...a);};})()")
    a4.evaluate("location.hash='#/dash'");a4.wait_for_timeout(300);OLDW(c4,'R58d 구판 260');a4.wait_for_timeout(800);a4.evaluate("localStorage.setItem('__r58op','1')")
    with cx4.expect_page() as pi:a4.click('#popBtn')
    pv=pi.value;pv.wait_for_function(RDY,timeout=60000);WAITOK(pv,"UI.rev()!=null&&!!UI.A.S.ops");pv.wait_for_timeout(600)
    v=[pv.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).some(x=>x.buyer==='R58d 구판 260')"),pv.evaluate(BAL)-0,a4.evaluate(BAL)-0,pv.evaluate("localStorage.getItem('__r58op')"),pv.evaluate("document.querySelector('#pg').innerText.includes('R58d 구판 260')")]
    pv.close()
    ok(v[0] is False and abs(v[1]-v[2])<1 and v[3] is None and v[4] is False,'R58-03 보기 전용 새 창 — 저장소 첫 열기 실패 뒤 다시 읽어 확정 값(이전 버전 판매 없음 · 전표 원래 창과 같음) '+json.dumps(v,ensure_ascii=False))
    a4.evaluate("UI.act('R58d 정리',S=>{S.dl.r58d=1;})");a4.evaluate("UI.saveWait()");SYNC3()
    # R58-04: 원래 창의 사본 쓰기가 계속 실패하는 동안 저장하면, 새 창은 저장 알림 뒤 확정 기록을 직접 읽어 갱신
    a4.evaluate(LSF);GVF(a4,'R58e A 330',330000);a4.click(GVS);a4.evaluate("UI.saveWait()");a4.evaluate("location.hash='#/ac-gv'");a4.wait_for_timeout(300)
    with cx4.expect_page() as pi:a4.click('#popBtn')
    pv=pi.value;pv.wait_for_function(RDY,timeout=60000);pv.wait_for_timeout(800);w0=pv.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).filter(x=>x.buyer.indexOf('R58e')===0).map(x=>x.amt).sort()")
    GVF(a4,'R58e A 440',440000);a4.click(GVS);a4.evaluate("UI.saveWait()");pv.wait_for_timeout(2500)
    w=[w0,pv.evaluate("Object.values((UI.A.S.ops||{}).gv||{}).filter(x=>x.buyer.indexOf('R58e')===0).map(x=>x.amt).sort((a,b)=>a-b)"),pv.evaluate("document.querySelector('#pg').innerText.includes('R58e A 440')"),pv.evaluate(BAL)-0,a4.evaluate(BAL)-0]
    a4.evaluate("window.__lsf=0");pv.close()
    ok(w[1]==[330000,440000] and w[2] and abs(w[3]-w[4])<1,'R58-04 사본 쓰기 실패 중 원래 창 저장 — 새 창이 확정 기록을 읽어 최신 판매 · 전표로 갱신 '+json.dumps(w,ensure_ascii=False))
    a4.evaluate("UI.act('R58e 정리',S=>{S.dl.r58e=1;})");a4.evaluate("UI.saveWait()");SYNC3()
    # R58-07: 확정 기록 읽기 실패로 막혔다가 읽기가 돌아온 뒤에도 첨부 정리(고아 첨부 삭제)가 실행됨
    a4.close();b4.close();c4.close()
    z=cx4.new_page();z.goto(f'http://127.0.0.1:{PORT}/vela_master.json');z.evaluate(f"localStorage.removeItem('{KEY}')");z.close()   # 사본이 없어야 읽기 실패 때 처리를 막고 시작함
    e4=cx4.new_page();e4.on('pageerror',lambda e:errs.append(str(e)));e4.add_init_script(IDBF%100000);e4.add_init_script("(()=>{window.__sw=0;const t=setInterval(()=>{if(window.UI&&UI.attSweep&&!UI.__swp){const o=UI.attSweep;UI.attSweep=(...a)=>{window.__sw++;return o(...a);};UI.__swp=1;clearInterval(t);}},5);})()")
    e4.goto(URL+'#/dash');e4.wait_for_function(RDY,timeout=60000);e4.wait_for_timeout(900);s0=e4.evaluate("window.__sw")
    e4.evaluate("window.__idbf=0");WAITOK(e4,"UI.rev()!=null");e4.wait_for_timeout(900);s1=e4.evaluate("window.__sw");bt=e4.evaluate("UI.rev()!=null");e4.close()
    ok(bt and s1>s0,'R58-07 확정 기록 읽기가 돌아온 뒤 첨부 정리 실행 '+json.dumps([s0,s1,bt]))
    for q in list(cx4.pages):q.close()
    cx4.close()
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
    SETTLE(pg,p2);pg.wait_for_timeout(500);t=TL(pv)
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
