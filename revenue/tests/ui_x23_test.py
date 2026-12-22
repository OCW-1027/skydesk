"""SkyDesk Revenue v0.20.22 — 확인 중 데모 초기화 · 머리글 폭 · 처리/상태 낱말(GPT 60차 R60-01 · 02 · 03)
python3 tests/ui_x23_test.py  (RAS_DIST=<다른 빌드의 dist>로 비교판 대조)"""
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
        cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://cdn.jsdelivr.net/**',lambda r:r.abort());cx.add_init_script(TREC)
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
    PDF={'name':'r60.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4\n%R60\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'}
    # 확정 기록 · 첨부 저장소를 그대로 읽어 비교(이 탭 화면과 무관)
    ST="(async()=>{const g=await UI.sdb.get(),ks=await new Promise(z=>{const r=indexedDB.open('sdr-att',1);r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains('f')){d.close();return z([]);}const q=d.transaction('f').objectStore('f').getAllKeys();q.onsuccess=()=>{d.close();z(q.result);};};r.onerror=()=>z(null);}),at=[];(function f(o){if(o&&typeof o==='object'){if(o.nm==='r60.pdf'&&o.id)at.push(o.id);Object.values(o).forEach(f);}})(g.S);return {n:g.n,rev:g.rev,me:g.S.me,rg:g.rg||null,gv:Object.values((g.S.ops||{}).gv||{}).map(x=>x.amt),doc:at,file:at.filter(k=>ks.includes(k)).length,files:ks.length,rst:localStorage.getItem('sdr-reset'),sw:localStorage.getItem('sdr-att-rg')};})()"
    DONE='데모를 초기 상태로 복원했습니다'
    # ── R60-01: 확인 중(뒤처진 사본 표시)에는 데모 초기화도 시작하지 않음 ──
    #    저장 잠금 대기 있음/없음 × 사본과 확정 기록의 사용자 다름/같음 × 화면 단추/직접 호출 — 확정 기록 · 판매 보고 초안 · 첨부 파일이 그대로여야 함
    for lk in (True,False):
        for u in ('u4','u1'):
            for how in ('click','call'):
                cx=ctx();a=pg(cx);sale(a,'정상 110',110000);TW=a.evaluate("'w'+RV.AGS.BRL.find(x=>RV.AG[x].id==='BR-NRT')");user(a,TW)
                K=a.evaluate(f"(()=>{{const ag=+'{TW}'.slice(1);const o=RV.dsrOpen(UI.A.D,UI.A.L).filter(x=>x.ag===ag&&x.st==='none'&&x.cashL>0).sort((p,q)=>q.day-p.day)[0];return o?o.key:null;}})()")
                a.evaluate(f"location.hash='#/dsr/{K.replace('|','-')}'");a.wait_for_selector('#dsrF input[data-att=bank]',state='attached');a.set_input_files('#dsrF input[data-att=bank]',PDF);W(a,"UI.A.dsrEdit&&UI.A.dsrEdit.att.length===1")
                a.click('#dsrF button[value=save]');W(a,"UI.sdb.get().then(g=>JSON.stringify(g.S).indexOf('r60.pdf')>=0)");a.evaluate("UI.saveWait()");user(a,'u1');a.evaluate(LSF)
                if u=='u4':user(a,'u4')
                else:sale(a,'추가 330',330000)
                r0=a.evaluate(ST);cp=a.evaluate(CPY);a.close()
                e=pg(cx,'dash','',[RDF%100000]);bar=e.evaluate("!!document.querySelector('#bootbar')");h=hold(cx) if lk else None;e.evaluate("()=>{window.__tl=[];}")
                e.evaluate("document.querySelector('[data-act=reset]').click()" if how=='click' else "UI.ACT.reset()")
                e.wait_for_timeout(300);t0=' | '.join(TL(e));pn=e.evaluate("UI.pend()");e.evaluate("window.__rf=0");W(e,"!document.querySelector('#bootbar')");e.wait_for_timeout(300)
                if h:h.evaluate("window.__rel()")
                e.evaluate("UI.saveWait()");e.wait_for_timeout(500);r1=e.evaluate(ST);t=' | '.join(TL(e));sc=e.evaluate("[UI.A.S.me,Object.values((UI.A.S.ops||{}).gv||{}).map(x=>x.amt)]")
                ok(bar and cp['n']==r0['n']-1 and len(r0['doc'])==1 and r0['file']==1 and r1==r0 and pn==0 and '다시 읽는 중' in t0 and DONE not in t and sc==[r0['me'],r0['gv']],
                   f"R60-01 확인 중 데모 초기화 — 시작하지 않음(잠금 대기 {'있음' if lk else '없음'} · 사용자 {'다름' if u=='u4' else '같음'} · {'단추' if how=='click' else '직접 호출'}): 확정 기록 · 판매 · 보고 초안 · 첨부 그대로, 완료 안내 없음",bar,cp,r0,r1,pn,t0[:30],t[-60:],sc)
                # 확인이 끝난 뒤의 초기화는 정상(R47-02 · 첨부 정리까지)
                if how=='click':
                    e.evaluate("()=>{window.__tl=[];}");e.evaluate("document.querySelector('[data-act=reset]').click()");e.evaluate("UI.saveWait()");k=W(e,"(window.__tl||[]).some(x=>x.indexOf('"+DONE+"')>=0)");r2=e.evaluate(ST)
                    ok(k and r2['n']==r0['n']+1 and r2['me']=='u1' and r2['gv']==[] and r2['doc']==[] and r2['files']==0 and r2['rg'] and r2['rg']!=r0['rg'] and r2['sw']==r2['rg'] and r2['rst'],'R60-01 확인이 끝난 뒤 초기화 — 초기 상태 확정 · 첨부 정리 · 완료 안내',r2)
                cx.close()
    # 초기화 저장이 잠금을 기다리는 동안 화면 상태가 통째로 바뀌어도, 확정하는 것은 누를 때 만든 초기 상태
    cx=ctx();a=pg(cx);sale(a,'정상 110',110000);h=hold(cx);a.evaluate("(()=>{const o=UI.A.S;UI.ACT.reset();UI.A.S=JSON.parse(JSON.stringify(o));})()");h.evaluate("window.__rel()");a.evaluate("UI.saveWait()");a.wait_for_timeout(400);r=a.evaluate(ST);s=a.evaluate(SUM);cx.close()
    ok(r['gv']==[] and r['rg'] and s[0]==0 and s[3]=='u1','R60-01 초기화 저장 대기 중 상태 교체 — 초기 상태로 확정 · 화면도 초기 상태',r,s)
    # 초기화 직후(저장 전) 사용자 전환은 그대로 이어짐
    cx=ctx();a=pg(cx);sale(a,'정상 110',110000);a.evaluate("UI.ACT.reset();UI.ACT.setMe({id:'u4'})");a.evaluate("UI.saveWait()");r=a.evaluate(ST);cx.close()
    ok(r['gv']==[] and r['me']=='u4' and r['rg'],'R60-01 초기화 직후 사용자 전환 — 초기 상태 + 바꾼 사용자로 확정',r)
    # ── R60-02: 머리글이 창보다 넓어지지 않음 — 모든 사용자 × 한국어 · 영어 × 861 ~ 1440px ──
    for lang in ('ko','en'):
        cx=ctx();a=pg(cx,'dash','&lang='+lang);us=a.evaluate("Object.keys(UI.USERS)");bad=[];mn=999
        for u in us:
            user(a,u);a.wait_for_timeout(60)
            for w in (861,900,1024,1100,1101,1140,1180,1181,1190,1200,1240,1241,1300,1440):
                a.set_viewport_size({'width':w,'height':900});r=a.evaluate("(()=>{const h=document.querySelector('header.top'),L=h.querySelector('.lang').getBoundingClientRect(),f=h.querySelector('.find'),W=document.documentElement.clientWidth,hb=h.getBoundingClientRect();return [document.documentElement.scrollWidth-W,h.scrollWidth-h.clientWidth,Math.round(Math.min(W,hb.right)-L.right),f.offsetWidth,[...h.children].every((x,i,q)=>!i||!x.offsetWidth||!q[i-1].offsetWidth||x.getBoundingClientRect().left>=q[i-1].getBoundingClientRect().right-1)];})()")
                if r[3]:mn=min(mn,r[3])
                if r[0]>0 or r[1]>1 or r[2]<0 or not r[4]:bad.append([u,w,r])
        cx.close();ok(bad==[] and mn>=140 and len(us)>=9,f'R60-02 머리글 폭({lang}) — 사용자 {len(us)}명 × 14개 폭: 가로 넘침 · 겹침 없음, 언어 단추가 화면 안, 조회 칸 최소 {mn}px',len(bad),bad[:4])
    # ── R60-03: 영어 — 처리 단추(하는 일)와 상태(된 일)의 낱말이 다름 ──
    cx=ctx();a=pg(cx,'st-rej','&lang=en');a.evaluate("UI.ACT.set({k:'rj.st',v:'all'})");a.wait_for_timeout(200)
    BT="k=>{const b=document.querySelector('#pg button[data-act='+k+']');return b?b.textContent.trim():null;}"
    PL="id=>{const r=[...document.querySelectorAll('#pg tr')].find(x=>x.querySelector('td b')&&x.querySelector('td b').textContent.trim()===id);return r&&r.querySelector('.pill')?r.querySelector('.pill').textContent.trim():null;}"
    ID="k=>{const b=document.querySelector('#pg button[data-act='+k+']');return b?b.dataset.id:null;}"
    def act(k,lab,sub,after,w=''):
        for u in ('u1','u2','u3','u5','u6','u7'):
            a.evaluate("u=>{UI.ACT.setMe({id:u,stay:1});}",u);a.evaluate("UI.saveWait()");a.wait_for_timeout(150);i=a.evaluate(ID,k)
            if i:break
        l=a.evaluate(BT,k)
        if not i:ok(False,'R60-03 처리할 건 없음 '+k);return
        a.evaluate("k=>{document.querySelector('#pg button[data-act='+k+']').click();}",k);a.wait_for_timeout(150);s=None
        if sub:
            s=a.evaluate("document.querySelector('#x41W button[type=submit]').textContent.trim()")
            a.fill('#x41W input[name=why]',w or 'memo');a.click('#x41W button[type=submit]')
        a.evaluate("UI.saveWait()");a.wait_for_timeout(200);v=a.evaluate(PL,i)
        ok(l==lab and s==sub and v==after,f'R60-03 {i} — 단추 「{lab}」'+(f' · 등록 「{sub}」' if sub else '')+f' → 상태 「{after}」',l,s,v)
    act('rjRej','Reject','Reject','Rejected');act('rjSkip','Accept as billed','Accept','Accepted as billed');act('rjDen','Record re-rejection','Record re-rejection','Re-rejected by partner');act('rjWo','Accept · close','Accept · close','Accepted · closed');act('rjRej','Reject','Reject','Rejected');act('rjAcc','Record acceptance',None,'Accepted by partner (recovered)')
    cx.close()
    ok(not errs,'페이지 오류 없음',errs[:2])
    b.close()
srv.shutdown()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
