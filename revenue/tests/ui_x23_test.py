"""SkyDesk Revenue v0.20.23 — 확인 중 데모 초기화 · 머리글 폭 · 영어 처리/상태 낱말 · 단수/복수 · 값 순서 · 거래 상세(GPT 60차 R60-01 ~ 03 · 61차 R61-01 ~ 02 · 62차)
python3 tests/ui_x23_test.py  (RAS_DIST=<다른 빌드의 dist>로 비교판 대조)"""
import os,re,sys,json,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle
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
        cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());cx.add_init_script(TREC);cx.add_init_script(_settle.INIT)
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
                a.set_viewport_size({'width':w,'height':900});r=a.evaluate("(()=>{const h=document.querySelector('header.top'),L=h.querySelector('.lang').getBoundingClientRect(),f=document.querySelector('#mnav .find'),W=document.documentElement.clientWidth,hb=h.getBoundingClientRect();return [document.documentElement.scrollWidth-W,h.scrollWidth-h.clientWidth,Math.round(Math.min(W,hb.right)-L.right),f.offsetWidth,[...h.children].every((x,i,q)=>!i||!x.offsetWidth||!q[i-1].offsetWidth||x.getBoundingClientRect().left>=q[i-1].getBoundingClientRect().right-1)];})()")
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
    # ── R61-01: 영어 심사 화면 — 처리 단추(하는 일) → 처리 뒤 상태(된 일). 보류 · 시정 · 소명 · 종결을 실제로 처리 ──
    cx=ctx();a=pg(cx,'au-new','&lang=en');user(a,'u1');ST2="id=>{const f=UI.A.fs.find(x=>x.id===id);const d=document.createElement('div');d.className='x61';d.innerHTML=UI.fdCard(f);document.querySelector('#pg').appendChild(d);return new Promise(z=>requestAnimationFrame(()=>{const r=[d.querySelector('header .pill').textContent.trim(),[...d.querySelectorAll('button[data-act=adm]')].map(b=>[b.dataset.to,b.textContent.trim()])];d.remove();z(r);}));}"
    WANT={'ADM:new':('Pending',{'issued':'Issue ADM','skip':'Close as no issue','hold':'Put on hold'}),'INT:new':('Pending',{'asked':'Request correction','skip':'Close as no issue','hold':'Put on hold'}),'hold':('On hold',{'new':'Review again'}),'skip':('No issue',{'new':'Review again'}),'issued':('ADM issued',{'done':'Confirm collection','disputed':'Record dispute'}),'disputed':('Disputed',{'upheld':'Reject dispute · confirm','withdrawn':'Accept dispute · withdraw'}),'upheld':('Confirmed (awaiting collection)',{'done':'Confirm collection'}),'done':('Collected',{}),'withdrawn':('Withdrawn',{}),'asked':('Correction requested',{'fixed':'Mark as corrected'}),'fixed':('Corrected',{})}
    for kind,path in (('ADM',['hold','new','issued','disputed','upheld','done']),('ADM',['issued','disputed','withdrawn']),('ADM',['skip','new']),('INT',['hold','new','asked','fixed']),('INT',['skip'])):
        i=a.evaluate("k=>{window.__u=window.__u||[];const f=UI.A.fs.find(x=>x.liable===k&&UI.fst(x).st==='new'&&!window.__u.includes(x.id));window.__u.push(f.id);return f.id;}",kind);bad=[];st='new'
        for to in path+[None]:
            v=a.evaluate(ST2,i);w=WANT.get(kind+':'+st) or WANT[st]
            if v[0]!=w[0] or dict(map(tuple,v[1]))!=w[1] or any(x[1]==v[0] for x in v[1]):bad.append([st,v])
            if to is None:break
            a.evaluate("([i,t,s])=>{UI.ACT.adm({id:i,to:t,from:s});}",[i,to,st]);a.evaluate("UI.saveWait()");st=to
        ok(bad==[],f'R61-01 {kind} {i} — '+' → '.join(['new']+path)+': 단추와 상태의 영어가 구분됨',bad)
    # ── R61-02: 영어 단수 · 복수 — 값이 정확히 1일 때만 단수 ──
    r=a.evaluate("['0일','1일','2일','3일','11일','21일','101일','1일 경과','2일 경과','11일 경과','1일 남음','21일 남음','결재 대기 1일','1건 보류','미승인 1건','탑승 자료 미수신 1편','탑승 자료 미수신 21편'].map(UI.tr)")
    ok(r[13:]==['1 on hold','1 not accepted','Flown data not received: 1 flight','Flown data not received: 21 flights'] and r[:13]==['0 days','1 day','2 days','3 days','11 days','21 days','101 days','1 day overdue','2 days overdue','11 days overdue','1 day left','21 days left','Awaiting approval 1 day'],'R61-02 영어 기간의 단수 · 복수(0 · 1 · 2 · 11 · 21 · 101)',r)
    RX=r"/(?<![\\d,.\\-–−~:\\/])1 (?:[a-z-]+ ){0,2}(?:days|tickets|sales|flights|months|items|cases|numbers|reports|coupons|records)(?![\\w-])/g".replace('\\\\','\\')
    bad=[];one=0
    for h in ('dash','todo','cal','fl-ns','dsr-chk','dsr-diff','dsr-apv','dsr-stat','st-ent','ru-areq','ru-ag','sy-if','ad-chk'):
        a.evaluate("h=>{location.hash='#/'+h}",h);a.wait_for_timeout(120);v=a.evaluate("()=>{const t=document.querySelector('#pg').innerText;return [t.match("+RX+")||[],(t.match(/(?<![\\d,.])1 day(?!s)/g)||[]).length];}");one+=v[1];bad+=[h+': '+x for x in v[0]]
    ok(bad==[] and one>0,f'R61-02 화면 13곳 — 「1 days」 같은 표기 없음(「1 day」 {one}곳)',bad[:6])
    # ── R62: 영어 사전 전체 — 자리마다 다른 값을 넣어 빠지거나 겹치는 값이 없고, 모두 1이어도 안쪽 표시 문자가 남지 않음 ──
    r=a.evaluate(r"""()=>{const EN=window.RV_EN,bad=[];let n=0;for(const k of Object.keys(EN)){if(/^(btn|st):/.test(k)||k.indexOf('@')>=0||k.indexOf('#')<0||k.indexOf('(#행 #건)')>=0)continue;n++;let i=0;const vs=[],s=k.replace(/#/g,()=>{const v=String(40+(++i)*3);vs.push(v);return v;});
      const x=UI.tr(s),y=UI.tr(k.replace(/#/g,'1'));if(/[\ue000-\uf8ff]/.test(x+y))bad.push(['문자',y.slice(0,90)]);if(/[가-힣]/.test(x))continue;const g=x.replace(/(\d),(?=\d)/g,'$1').match(/\d+/g)||[];if(vs.some(v=>g.filter(q=>q===v).length!==1))bad.push(['값',x.slice(0,90)]);}return [n,bad];}""")
    ok(r[0]>400 and r[1]==[],f'R62 영어 사전 {r[0]}개 — 값 빠짐 · 겹침 · 안쪽 문자 없음',r[1][:5])
    # 한국어와 어순이 다른 문장: 값이 제자리에
    OR=[('294,942건 중 최근 발권 40건 표시','Showing the 40 most recently issued of 294,942'),('미등록 번호 3개로 발권된 항공권 25건은 대조하지 못했습니다.','25 tickets issued with 3 unregistered numbers could not be matched.'),('검증 대기 2일 이상 5건','5 awaiting verification for 2 days or more'),('양식을 읽었습니다 — 12행 중 9건을 등록할 수 있습니다.','Form read — 9 of 12 rows can be registered.'),('파일을 읽었습니다 — 자료 500행 중 480행을 분석에 반영했습니다.','File read — 480 of 500 data rows used in the analysis.'),
        ('적용 시작일은 최근 13개월의 1일부터 익월 말일까지 선택할 수 있습니다.','The effective date can be from day 1 of the month 13 months back to the end of next month.'),('BSP 한국에 318,600원 청구. 운임 · 유류할증료는 선수금, 세금 · 공항료는 예수금으로 계상합니다.','₩318,600 billed to BSP Korea. Fare and fuel surcharge go to unearned revenue; taxes and airport charges to taxes payable.'),('BSP 한국에 318,600원 청구(판매 수수료 3,680원 공제).','Billed ₩318,600 to BSP Korea (net of sales commission ₩3,680).'),
        ('12-01 ~ 12-05 중 40% 경과','40% of 12-01 ~ 12-05 elapsed'),('2026-12-01 ~ 2026-12-05 중 40% 경과','40% of 2026-12-01 ~ 2026-12-05 elapsed'),('점검 9개 항목 중 7개 충족','7 of 9 checks met'),('1일 이전 미제출 1건','1 not submitted before the last 1 day'),('ADM 1건 일괄 발행',None),('ACM 결재 대기 1건','1 ACM awaiting approval'),('예산 · 만료 수입 추정 기준 결재 대기 1건','1 budget / breakage-policy document awaiting approval'),('0 ~ 1일','0 ~ 1 days'),('경과 0 ~ 1일','0–1 days overdue'),('양식을 읽었습니다 — 1행 중 1건을 등록할 수 있습니다.','Form read — 1 of 1 row can be registered.')]
    v=a.evaluate("a=>a.map(UI.tr)",[x[0] for x in OR]);bad=[(o[0],o[1],q) for o,q in zip(OR,v) if (o[1] is not None and q!=o[1]) or '1 ADMs' in q];ok(bad==[],'R62 어순이 다른 영어 문장 — 값의 순서',bad[:4])
    # 업무 자료와 대조: 예산 한도 · 사용액, 조회 건수, 편명(Flight 303) ↔ 편수(18 flights)
    v=a.evaluate("""async()=>{const D=UI.A.D,o={},go=async h=>{location.hash='#/'+h;await new Promise(r=>setTimeout(r,200));return document.querySelector('#pg').innerText;};
      const tx=await go('tx');o.tx=(tx.match(/Showing the [\\d,]+ most recently issued of [\\d,]+/)||[''])[0];o.n=D.n.toLocaleString('en-US');o.rows=document.querySelectorAll('#pg tbody tr').length;
      const bad=[],seen={ow:0,rt:0};for(let i=11;i<D.n&&(seen.ow<25||seen.rt<25);i+=997){const w=D.ow[i]?'ow':'rt';if(seen[w]>=25)continue;seen[w]++;const t=await (async()=>{location.hash='#/doc/'+i;await new Promise(r=>setTimeout(r,15));await new Promise(r=>requestAnimationFrame(r));return [...document.querySelectorAll('.cp h3')].map(h=>h.firstChild.nodeValue);})();if(t.some(x=>/\\d flights?$/.test(x)||!/[Ff]light \\d+/.test(x)))bad.push([i,t]);const b=(document.querySelector('#pg').innerText.match(/(\\S+) billed to (\\S+)|Billed (\\S+) to (\\S+)/)||[]);if(b[0]&&!/^₩/.test(b[1]||b[3]))bad.push([i,b[0]]);}
      o.bad=bad;o.seen=seen;const fd=await go('fl-day');o.day=[...document.querySelectorAll('#pg td.hd b')].slice(0,3).map(b=>b.textContent);o.cnt=(fd.match(/\\d+ flights?/)||[''])[0];await go('fl-route');o.rt=[...document.querySelectorAll('#pg [data-flt]')].slice(0,2).map(b=>b.textContent);return o;}""".replace('\\\\','\\'))
    ok(v['tx']==f"Showing the 40 most recently issued of {v['n']}" and v['bad']==[] and all(re.fullmatch(r'Flight \d+',x) for x in v['day']) and len(v['day'])==3 and v['cnt'] and all(re.fullmatch(r'Flights \d+ · \d+',x) for x in v['rt']) and len(v['rt'])==2,'R62 영어 조회 건수 · 청구처와 금액 · 편명과 편수(편도 '+str(v['seen']['ow'])+' · 왕복 '+str(v['seen']['rt'])+'건)',v)
    a.evaluate("UI.ACT.setMe({id:'u9',stay:1})");a.evaluate("UI.saveWait()");a.evaluate("location.hash='#/ru-areq'");a.wait_for_timeout(300);a.evaluate("document.querySelector('#pg [data-act=anNew]').click()");a.wait_for_timeout(300)
    bd=a.evaluate("()=>{const e=document.querySelector('#anBud');const s=document.querySelector('#sheet select[name=cc],#pg select[name=cc],select[name=cc]');const o=[];for(const c of ['1020','4030']){s.value=c;s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}));o.push([c,document.querySelector('#anBud').textContent]);}return o;}");a.wait_for_timeout(200)
    bt=a.evaluate("document.querySelector('#anBud').innerText");wk=a.evaluate("(()=>{const r=RV.ccBudRep(UI.A.D,UI.A.S,UI.A.L,UI.A.D.M0),x=(r.rows||r).find(q=>(q.c||q.cc)==='4030');return x?JSON.stringify(x).slice(0,300):null;})()")
    m=re.search(r"₩([\d.,]+)([MB]?) of this month's ₩([\d.,]+)([MB]?) discount / free-fare limit used \(([\d.]+)%\)",bt);q=lambda x,u:float(x.replace(',',''))*{'':1,'M':1e6,'B':1e9}[u]
    ok(bool(m) and abs(q(m[1],m[2])/q(m[3],m[4])*100-float(m[5]))<0.2,'R62-01 예산 안내 — 사용액 ÷ 한도 = 사용률',bt[:160],wk)
    # ── 해가 바뀌면 지난해 날짜가 연도까지 보임(2026-12-31) — 영어 전 메뉴 · 거래 상세에 한국어가 남지 않음(기준일 2027-01-01) ──
    HN="(()=>{const w=document.createTreeWalker(document.querySelector('#pg'),NodeFilter.SHOW_TEXT),o=[];let x;while(x=w.nextNode())if(/[가-힣\\uE000-\\uF8FF]/.test(x.nodeValue)&&!x.parentNode.closest('[data-noi18n],textarea')&&x.parentNode.getClientRects().length)o.push(x.nodeValue.trim().slice(0,80));return o;})()"
    c2=ctx();y=c2.new_page();y.on('pageerror',lambda e:errs.append(str(e)));y.goto(f'{ORG}/index.html?asof=2027-01-01&lang=en#/dash');y.wait_for_function(RDY,timeout=60000);L={}
    ms=y.evaluate("[...new Set(UI.MENU0.flatMap(m=>m.it.map(x=>x[0])))]")
    for u in ('u1','u7','w5'):
        y.evaluate("u=>{UI.ACT.setMe({id:u,stay:1});}",u);y.evaluate("UI.saveWait()")
        for h in ms+(['doc/%d'%q for q in range(5000,290000,9500)] if u=='u1' else []):
            y.evaluate("h=>{location.hash='#/'+h}",h);y.wait_for_timeout(70)
            for q in y.evaluate(HN):L.setdefault(q,u+' '+h)
    y=c2.new_page();y.goto(f'{ORG}/index.html?asof=2026-12-31&lang=en#/dash');y.wait_for_function(RDY,timeout=60000)
    ad=y.evaluate("(()=>{const o=[],x=UI.A.D.adc;for(let i=0;i<x.length;i++)if(x[i])o.push(i);return o;})()")
    for i in ad:
        y.evaluate("i=>{location.hash='#/doc/'+i}",i);y.wait_for_timeout(12);y.evaluate("()=>new Promise(r=>requestAnimationFrame(r))")
        for q in y.evaluate(HN):L.setdefault(q,'12-31 doc/%d'%i)
    c2.close();ok(L=={} and len(ms)>=60,f'영어 해 바뀜(2027-01-01) — 메뉴 {len(ms)}개 × 사용자 3명 · 거래 상세 30건 · 2026-12-31 운임 차액 거래 '+str(len(ad))+'건에 한국어 · 안쪽 표시 문자 없음',len(L),list(L.items())[:5])
    # ── 영어 거래 상세: 발권 · 변경 · 환불 · 노쇼 · 만료 · 예약 · 보류 등 여러 거래의 처리 이력에 한국어가 남지 않음 ──
    n=a.evaluate("UI.A.D.ag.length");ids=[(k*7919+13)%n for k in range(700)]+a.evaluate("[...new Set(UI.A.fs.map(f=>f.i))].slice(0,150)")
    k=a.evaluate("""async a=>{const o={};for(const i of a){location.hash='#/doc/'+i;await new Promise(r=>setTimeout(r,8));await new Promise(r=>requestAnimationFrame(r));const w=document.createTreeWalker(document.querySelector('#pg'),NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode())if(/[가-힣]/.test(x.nodeValue)&&!x.parentNode.closest('[data-noi18n]'))o[x.nodeValue.trim().slice(0,80)]=i;}return o;}""",ids)
    ok(k=={},f'영어 거래 상세 {len(ids)}건 — 한국어 잔존 없음',len(k),list(k.items())[:5])
    cx.close()
    ok(not errs,'페이지 오류 없음',errs[:2])
    b.close()
srv.shutdown()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
