"""SkyDesk Revenue v0.20.22 — 저장된 기록을 읽지 못한 시작 · 남은 저장 거절 안내(GPT 59차 R59-01 · 03 · 04 · 05 · 13)
python3 tests/ui_x22_test.py  (RAS_DIST=<다른 빌드의 dist>로 비교판 대조)
시나리오마다 새 브라우저 프로필(문맥)을 씀 — 앞 시험의 탭 · 잠금 대기가 섞이지 않음"""
import os,sys,json,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.environ.get('RAS_DIST') or os.path.abspath(os.path.join(HERE,'..','dist'));ASOF=os.environ.get('ASOF','2026-12-05')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=DIST));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start()
ORG=f'http://127.0.0.1:{srv.server_address[1]}';URL=f'{ORG}/index.html?asof={ASOF}';KEY='sdr-state-v5'
fails=[];errs=[]
def ok(c,m,*d):
    print(('ok   ' if c else 'FAIL ')+m+(' '+json.dumps(d,ensure_ascii=False) if d else ''),flush=True)
    if not c:fails.append(m)
RDY="window.UI&&UI.A.D&&document.querySelector('#pg h1')"
# 안내 기록: 새 안내(내용 교체)마다 한 줄, 그 뒤 번역으로 글자가 바뀌면 같은 줄을 실제 표시된 글자로 갱신(v0.20.22 R60-05 — 이전: 번역 전 한국어를 적고, 안내 칸이 없는 페이지에서도 계속 기다렸음)
TREC="""(()=>{window.__tl=[];document.addEventListener('DOMContentLoaded',()=>{const e=document.querySelector('#toast');if(!e)return;
 new MutationObserver(rs=>{if(e.hidden||!e.textContent)return;if(rs.some(r=>r.type==='childList'&&r.target===e))window.__tl.push(e.innerText||e.textContent);else if(window.__tl.length&&rs.some(r=>r.type!=='attributes'))window.__tl[window.__tl.length-1]=e.innerText||e.textContent;})
  .observe(e,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['hidden']});});})()"""
# 저장소 첫 열기 n번 실패 / 확정 기록 첫 읽기 n번 중단 / 사본 쓰기 실패
OPF="(()=>{window.__op=0;window.__of=%d;const F=IDBFactory.prototype,O=F.open;F.open=function(nm,...a){if(nm==='sdr-state'){window.__op++;if(window.__of>0){window.__of--;throw new DOMException('x','UnknownError');}}return O.call(this,nm,...a);};})()"
RDF="(()=>{window.__rf=%d;const P=IDBObjectStore.prototype,G=P.get;P.get=function(k){if(this.name==='kv'&&k==='rec2'&&window.__rf>0){window.__rf--;const q=G.call(this,k);this.transaction.abort();return q;}return G.call(this,k);};})()"
LSF="(()=>{const P=Storage.prototype;if(!P.__s0)P.__s0=P.setItem;P.setItem=function(k,v){if(k==='sdr-state-v5'&&window.__lsf)throw new DOMException('q','QuotaExceededError');return P.__s0.call(this,k,v);};window.__lsf=1;})()"
# 쓰기 계측: 새 창이 공용 저장소에 쓰지 않는지
WRC="(()=>{window.__wr=[];const P=Storage.prototype,S=P.setItem,R=P.removeItem;P.setItem=function(k,v){if(this===localStorage)window.__wr.push('ls:'+k);return S.call(this,k,v);};P.removeItem=function(k){if(this===localStorage)window.__wr.push('rm:'+k);return R.call(this,k);};for(const m of ['put','add','delete','clear']){const I=IDBObjectStore.prototype,O=I[m];I[m]=function(...a){window.__wr.push('idb:'+m);return O.apply(this,a);};}const D=IDBDatabase.prototype,C=D.createObjectStore;D.createObjectStore=function(...a){window.__wr.push('idb:create');return C.apply(this,a);};})()"
REC="UI.sdb.get().then(g=>({n:g.n,me:g.S.me}))"
CPY=f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}')||'null');return o&&{{n:o.n,me:o.S.me}};}})()"
SUM="[Object.values((UI.A.S.ops||{}).gv||{}).reduce((s,x)=>s+x.amt,0),Math.round(UI.A.L.bal[RV.AI[1100]]||0),Math.round(UI.A.L.bal[RV.AI[2500]]||0),UI.A.S.me]"
GV="t=>UI.sdb.get().then(g=>Object.values((g.S.ops||{}).gv||{}).filter(x=>x.buyer===t).map(x=>[x.amt,x.by]))"
LOGU="t=>UI.sdb.get().then(g=>g.S.log.filter(x=>typeof x.m==='string'&&x.m.indexOf(t)>=0).map(x=>x.u))"
PN="Object.keys(localStorage).filter(k=>k.startsWith('sdr-pend-')).length"
TL=lambda q:q.evaluate("(window.__tl||[]).slice()")
def W(q,c,t=20000):
    try:q.wait_for_function(c,timeout=t);return True
    except Exception:return False
with sync_playwright() as p:
    b=p.chromium.launch()
    def ctx(*init):
        cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());cx.add_init_script(TREC)
        for s in init:cx.add_init_script(s)
        return cx
    def pg(cx,h='ac-gv',q='',init=()):
        x=cx.new_page();x.on('pageerror',lambda e:errs.append(str(e)))
        for s in init:x.add_init_script(s)
        x.goto(URL+q+'#/'+h);x.wait_for_function(RDY,timeout=60000);x.wait_for_timeout(300);return x
    def blank(cx):x=cx.new_page();x.goto(ORG+'/vela_master.json');return x
    def form(q,buyer,amt):
        q.evaluate("location.hash='#/ac-gv'");q.wait_for_timeout(300);q.evaluate("UI.ACT.gvNew()");q.wait_for_timeout(150);q.fill('#gvF input[name=buyer]',buyer);q.fill('#gvF input[name=amt]',str(amt))
    def sale(q,buyer,amt):form(q,buyer,amt);q.click('#gvF button[type=submit]');return q.evaluate("UI.saveWait()")
    def user(q,u):q.evaluate("u=>{UI.ACT.setMe({id:u});}",u);return q.evaluate("UI.saveWait()")
    def hold(cx):
        h=blank(cx);h.evaluate("()=>new Promise(ok=>{navigator.locks.request('sdr-state-v5-save',()=>new Promise(r=>{window.__rel=r;ok(1);setTimeout(r,60000);}));})");return h
    def nosync(q):   # 이 탭은 다른 탭의 저장 알림을 아직 받지 못함(불러오기 멈춤 — 저장 단계의 확정 기록 읽기는 그대로)
        q.evaluate("()=>{UI.__sync=UI.sync;UI.sync=()=>false;}")
    def resync(q):q.evaluate("()=>{if(UI.__sync){UI.sync=UI.__sync;UI.__sync=null;}}")
    # ── R59-13: 확정 기록(n=2 · u4)보다 뒤처진 이 버전 사본(n=1 · u1)이 있을 때 시연 ──
    def stale(cx,lang=''):
        a=pg(cx,q=lang);sale(a,'정상 110',110000);a.evaluate(LSF);user(a,'u4');r=[a.evaluate(REC),a.evaluate(CPY)];a.close();return r
    for nm,init in (('저장소 첫 열기 1회 실패',[OPF%1]),('저장소 열기 계속 실패 뒤 복구',[OPF%100000]),('확정 기록 첫 읽기 5회 실패',[RDF%5]),('정상 읽기(대조)',[]),('사본 없음 · 첫 열기 실패(대조)',[OPF%1])):
        cx=ctx();r0=stale(cx)
        if '사본 없음' in nm:z=blank(cx);z.evaluate(f"localStorage.removeItem('{KEY}')");z.close()
        e=pg(cx,'dash','&tour=dsr',init);mid=None
        if '계속' in nm:
            e.wait_for_timeout(2500);mid=e.evaluate("[!!document.querySelector('#tour'),sessionStorage.getItem('sdr-tour'),!!document.querySelector('#bootbar'),document.querySelector('#bootbar')?document.querySelector('#bootbar').innerText:'']")
            f=pg(cx,'dash');mid.append(f.evaluate(REC));f.close();e.evaluate("window.__of=0")
        W(e,"!!document.querySelector('#tour')");e.evaluate("UI.saveWait()");fr=e.evaluate("(JSON.parse(sessionStorage.getItem('sdr-tour')||'{}')).from||null");st=e.evaluate(REC)
        e.evaluate("UI.ACT.tourEnd()");e.evaluate("UI.saveWait()");e.wait_for_timeout(200);en=[e.evaluate(REC)['me'],e.evaluate("UI.A.S.me"),e.evaluate("!!document.querySelector('#bootbar')")];e.close()
        n=pg(cx);me=n.evaluate("UI.A.S.me");sale(n,'후속 330',330000);g=n.evaluate(GV,'후속 330');lu=n.evaluate(LOGU,'330,000원');cx.close()
        ok(r0==[{'n':2,'me':'u4'},{'n':1,'me':'u1'}] and fr=='u4' and st['me']=='w5' and en==['u4','u4',False] and me=='u4' and g==[[330000,'u4']] and lu==['u4'] and (mid is None or (mid[0] is False and mid[1] is None and mid[2] and '최신이 아닐 수' in mid[3] and mid[4]=={'n':2,'me':'u4'})),
           f'R59-13 {nm} — 확정 기록을 읽은 뒤 시연 시작(복귀 사용자 u4) · 종료 뒤 확정 기록 · 화면 · 새 탭 u4 · 후속 판매 등록자 · 처리 기록 u4',r0,mid,fr,st,en,me,g,lu)
    # 시연 도중 새로 고침(기존 시연 복원) + 첫 열기 계속 실패 → 복구 뒤 이어서, 복귀 사용자 그대로
    cx=ctx();stale(cx);e=pg(cx,'dash','&tour=dsr');W(e,"!!document.querySelector('#tour')");e.evaluate("UI.ACT.tourGo({d:1})");e.evaluate("UI.saveWait()");rb=e.evaluate(REC)
    e.add_init_script(OPF%100000);e.reload();e.wait_for_function(RDY,timeout=60000);e.wait_for_timeout(2300);m=e.evaluate("[!!document.querySelector('#tour'),!!document.querySelector('#bootbar')]");e.evaluate("window.__of=0");W(e,"!!document.querySelector('#tour')")
    v=e.evaluate("(()=>{const o=JSON.parse(sessionStorage.getItem('sdr-tour')||'{}');return [o.i,o.from];})()");e.evaluate("UI.ACT.tourEnd()");e.evaluate("UI.saveWait()");t=e.evaluate(REC)['me'];cx.close()
    ok(m==[False,True] and v==[1,'u4'] and t=='u4','R59-13 시연 복원(새로 고침) — 읽기 전에는 보류 · 복구 뒤 2단계부터 · 마치면 u4',rb,m,v,t)
    # 확인 중에는 처리 막음 · 저장 없음(직접 전환 · 판매 단추), 복구 뒤 처리
    cx=ctx();stale(cx);e=pg(cx,'ac-gv','',[OPF%100000]);e.wait_for_timeout(2300);b0=e.evaluate("[!!document.querySelector('#bootbar'),UI.A.S.me]")
    e.evaluate("document.querySelector('#pg [data-act=gvNew]').click()");e.wait_for_timeout(200);tl=' | '.join(TL(e));sh=e.evaluate("document.querySelector('#sheet').hidden");e.evaluate("UI.act('확인 중 처리',S=>{S.dl.x1=1;})");f=pg(cx,'dash');g=f.evaluate(REC);f.close()
    e.evaluate("window.__of=0");W(e,"!document.querySelector('#bootbar')");e.wait_for_timeout(200);a1=e.evaluate("[UI.A.S.me,UI.A.S.dl.x1||0]");r=sale(e,'복구 뒤 330',330000);g2=e.evaluate(GV,'복구 뒤 330');cx.close()
    ok(b0==[True,'u1'] and '다시 읽는 중' in tl and sh and g=={'n':2,'me':'u4'} and a1==['u4',0] and r is True and g2==[[330000,'u4']],'R59-13 확인 중 — 띠 표시 · 처리 단추 막음 · 저장 없음, 복구 뒤 u4 화면에서 처리',b0,tl[:60],g,a1,g2)
    # localStorage 전용(IndexedDB 없음) 프로필의 시연은 그대로
    cx=ctx("(()=>{try{Object.defineProperty(window,'indexedDB',{value:undefined,configurable:true});}catch(e){}})()");e=pg(cx,'dash');user(e,'u4');e.goto(URL+'&tour=dsr#/dash');e.wait_for_function(RDY,timeout=60000);k=W(e,"!!document.querySelector('#tour')",8000);fr=e.evaluate("(JSON.parse(sessionStorage.getItem('sdr-tour')||'{}')).from||null");e.evaluate("UI.ACT.tourEnd()");e.evaluate("UI.saveWait()");me=e.evaluate(CPY);bar=e.evaluate("!!document.querySelector('#bootbar')");cx.close()
    ok(k and fr=='u4' and me['me']=='u4' and not bar,'R59-13 localStorage 전용 프로필 — 시연 정상 · 복귀 u4 · 띠 없음',fr,me)
    # ── R59-01: 보기 전용 새 창 ──
    for nm,cp,n in (('뒤처진 이 버전 사본 · 첫 열기 1회 실패','n',1),('뒤처진 이 버전 사본 · 계속 실패 뒤 복구','n',100000),('이전 버전 형식 사본(n 없음) · 첫 열기 1회 실패','o',1),('사본 없음 · 첫 열기 1회 실패','x',1)):
        cx=ctx();a=pg(cx);sale(a,'정상 110',110000);a.evaluate(LSF);sale(a,'추가 330',330000)
        a.evaluate("location.hash='#/dash'");a.wait_for_timeout(300);a.evaluate("window.__lsf=0")
        if cp=='o':a.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));delete o.n;delete o.cp;delete o.f;o.rev='oldx';o.S.me='u4';localStorage.setItem('{KEY}',JSON.stringify(o));}})()")
        if cp=='x':a.evaluate(f"localStorage.removeItem('{KEY}')")
        cx.add_init_script("if(window.opener){"+WRC+";"+(OPF%n)+"}")
        with cx.expect_page() as pi:a.click('#popBtn')
        v=pi.value;v.wait_for_function(RDY,timeout=60000);v.wait_for_timeout(400);mid=None
        if n>1:v.wait_for_timeout(2300);mid=[v.evaluate("!!document.querySelector('#bootbar')"),v.evaluate("window.__op")];v.evaluate("window.__of=0")
        W(v,"!document.querySelector('#bootbar')&&UI.rev()!=null");v.wait_for_timeout(500)
        s=[a.evaluate(SUM),v.evaluate(SUM),v.evaluate("!!document.querySelector('#bootbar')"),v.evaluate("window.__op"),v.evaluate("window.__wr")];v.evaluate("UI.reloadS()");s2=v.evaluate(SUM);cx.close()
        ok(s[0][0]==440000 and s[0]==s[1]==s2 and s[2] is False and s[4]==[] and (mid is None or (mid[0] and mid[1]>=5)),f'R59-01 새 창 — {nm}: 다시 읽어 원래 창과 판매 · 현금 · 선수금 · 사용자 일치 · 공용 저장소 쓰기 0',s,mid)
    # ── R59-03: 모든 탭을 닫은 뒤 부팅 복구에서 버린 처리 안내 ──
    MSG={'ko':'이전 사용자의 처리는','en':'previous user'}
    for lang in ('ko','en'):
        q='&lang='+lang;cx=ctx();a=pg(cx,q=q);sale(a,'정상 110',110000);B=pg(cx,q=q);nosync(B);form(B,'이전 330',330000)
        a.evaluate(LSF);user(a,'u4');h=hold(cx);a.close();B.click('#gvF button[type=submit]');W(B,"UI.pend()>0");B.goto('about:blank');W(h,PN+">0");B.close();h.evaluate("window.__rel()");h.close()
        e=pg(cx,'dash',q);W(e,PN+"===0");e.wait_for_timeout(500);t1=[x for x in TL(e) if MSG[lang] in x];g=[e.evaluate(REC)['me'],e.evaluate(GV,'이전 330'),e.evaluate(GV,'정상 110'),e.evaluate(LOGU,'330,000원'),e.evaluate(PN)]
        e.reload();e.wait_for_function(RDY,timeout=60000);e.wait_for_timeout(700);t2=[x for x in TL(e) if MSG[lang] in x];cx.close()
        ok(len(t1)==1 and t2==[] and g==['u4',[],[[110000,'u1']],[],0],f'R59-03 모든 탭 종료 뒤 부팅 복구({lang}) — 이전 사용자 판매 없음 · 안내 1회 · 다시 열면 안내 없음',t1,t2,g)
    # 복구 확정이 실패하면(쓰기 중단) 버렸다고 안내하지 않고 남은 저장을 둠
    cx=ctx();a=pg(cx);sale(a,'정상 110',110000);B=pg(cx);nosync(B);form(B,'이전 330',330000);a.evaluate(LSF);user(a,'u4');h=hold(cx);a.close();B.click('#gvF button[type=submit]');W(B,"UI.pend()>0");B.goto('about:blank');W(h,PN+">0");B.close();h.evaluate("window.__rel()");h.close()
    e=pg(cx,'dash','',["(()=>{const I=IDBObjectStore.prototype,P=I.put;I.put=function(...a){const q=P.apply(this,a);if(this.name==='kv'){try{this.transaction.abort();}catch(e){}}return q;};})()"]);e.wait_for_timeout(500);t=[x for x in TL(e) if MSG['ko'] in x];n=e.evaluate(PN);cx.close()
    ok(t==[] and n==1,'R59-03 복구 확정 실패 — 안내하지 않고 남은 저장 유지',t,n)
    # ── R59-04: 이 탭의 정상 판매 완료(실행 취소) + 닫힌 탭의 이전 사용자 처리 거절 안내를 함께 ──
    cx=ctx();a=pg(cx);sale(a,'정상 110',110000);B=pg(cx);nosync(B);form(B,'이전 330',330000);user(a,'u4');h=hold(cx)
    form(a,'정상 440',440000);a.click('#gvF button[type=submit]');W(a,"UI.pend()>0");B.click('#gvF button[type=submit]');W(B,"UI.pend()>0");B.goto('about:blank');W(h,PN+">0");B.close()
    np=[len(cx.pages),h.evaluate("navigator.locks.query().then(s=>s.pending.filter(x=>x.name==='sdr-state-v5-save').length)")]
    a.evaluate("window.__tl=[]");h.evaluate("window.__rel()");W(a,"UI.pend()===0&&"+PN+"===0");a.wait_for_timeout(400);t=[x for x in TL(a) if MSG['ko'] in x];ud=a.evaluate("!!document.querySelector('#toast [data-act=undo]')&&!document.querySelector('#toast').hidden");g=[a.evaluate(GV,'정상 440'),a.evaluate(GV,'이전 330')]
    if ud:a.click('#toast [data-act=undo]')
    a.evaluate("UI.saveWait()");g2=[a.evaluate(GV,'정상 440'),a.evaluate(GV,'이전 330'),a.evaluate(REC)['me']];cx.close()
    ok(len(t)>=1 and '440,000원' in t[-1] and ud and g==[[[440000,'u4']],[]] and g2==[[],[],'u4'],'R59-04 정상 판매 완료 안내 · 실행 취소 단추와 거절 안내가 함께 · 취소 뒤에도 거절된 판매 없음',np,t,ud,g,g2)
    # ── R59-05: 첫 확정 알림이 늦은 탭(저장 세대 0)이 확정 기록을 확인한 뒤 — 사용자 · 초기화가 바뀌었으면 이전 양식을 닫음 / 같은 사용자면 입력 유지 ──
    # v0.20.22(R60-06): 정해진 시간 대신, 이 탭이 확정 기록(rev)을 실제로 받아들일 때까지 기다린 뒤 비교
    for nm,u in (('사용자 바뀜','u4'),('같은 사용자','u1'),('같은 사용자 · 데모 초기화','rst')):
        cx=ctx();a=pg(cx);B=pg(cx);nosync(B);form(B,'이전 330',330000)
        if u=='u4':user(a,u)
        elif u=='u1':sale(a,'정상 110',110000)
        else:a.evaluate("UI.ACT.reset()");a.evaluate("UI.saveWait()")
        a.wait_for_timeout(300);R=a.evaluate("UI.sdb.get().then(g=>({rev:g.rev,rg:g.rg||null,me:g.S.me}))");a.evaluate(f"(()=>{{const o=JSON.parse(localStorage.getItem('{KEY}'));delete o.n;delete o.cp;delete o.f;o.rev='oldy';localStorage.setItem('{KEY}',JSON.stringify(o));}})()")
        W(B,f"(JSON.parse(localStorage.getItem('{KEY}')||'{{}}')).rev==='oldy'");rv0=B.evaluate("UI.rev()")
        resync(B);B.evaluate("()=>{window.__tl=[];}");s0=B.evaluate("(()=>{const r=UI.sync();document.querySelector('#gvF button[type=submit]').click();return r;})()");c=' | '.join(TL(B))   # 확인이 끝나기 전(같은 순간)에 제출
        dn=W(B,f"UI.rev()==={json.dumps(R['rev'])}&&UI.pend()===0")   # 확인 완료 = 확정 기록의 세대를 받아들임
        s=B.evaluate("[UI.A.S.me,!document.querySelector('#sheet').hidden,(document.querySelector('#gvF input[name=amt]')||{}).value||null]");rv=B.evaluate("UI.rev()");R2=B.evaluate("UI.sdb.get().then(g=>({rev:g.rev,rg:g.rg||null,me:g.S.me}))");g=B.evaluate(GV,'이전 330');t=TL(B);cx.close()
        want={'u4':['u4',False],'u1':['u1',True],'rst':['u1',False]}[u]
        ok(s0 is False and dn and rv0!=R['rev'] and rv==R['rev'] and R2==R and R['me']==want[0] and (u!='rst' or R['rg']) and '확인하는 중' in c and s[:2]==want and (u!='u1' or s[2]=='330000') and g==[],f'R59-05 확정 기록을 받아들인 뒤({nm}) — '+('입력 중인 창 유지' if u=='u1' else '이전 입력 창 닫음')+' · 확인 중 제출 막음',s0,dn,[rv0,rv,R],c[:40],s,g,t[-1:])
    ok(not errs,'페이지 오류 없음',errs[:2])
    b.close()
srv.shutdown()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
