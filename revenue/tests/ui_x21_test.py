"""SkyDesk Revenue v0.20.22 — 화면 글자 검사: 메뉴 전 화면과 화면 안 탭 × 한국어 · 영어 × 390 · 900 · 1024 · 1440px
python3 tests/ui_x21_test.py  (GPT 59차 R59-02 · 09 · 10 · 11 · 12)
 1) 표 정렬: 머리글 · 라벨 가운데, 숫자 오른쪽(카드형 ::before 라벨 포함)
 2) 휴대폰 카드의 라벨(data-l — ::before로 실제 보이는 글자)과 화면 글자에 영어판 한국어 잔존 없음
 3) 상태 표시 · 단추 · 사용자 선택의 낱말이 중간에서 갈라지지 않음 · 표/단추 경계 밖으로 넘치지 않음"""
import os,sys,json,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle
HERE=os.path.dirname(os.path.abspath(__file__));DIST=os.environ.get('RAS_DIST') or os.path.abspath(os.path.join(HERE,'..','dist'));ASOF=os.environ.get('ASOF','2026-12-05')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=DIST));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html?asof={ASOF}'
fails=[]
def ok(c,m):
    print(('ok   ' if c else 'FAIL ')+m,flush=True)
    if not c:fails.append(m)
CHK=r"""(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;},al=(e,p)=>getComputedStyle(e,p).textAlign,en=document.documentElement.lang==='en',HAN=/[가-힣]/;
 const root=document.querySelector('#sheet').hidden?document.querySelector('#pg'):document.querySelector('#sheet'),o={th:[],lab:[],num:[],bef:[],han:[],brk:[],cut:[],n:0},t=e=>(e.innerText||'').trim().slice(0,30);
 for(const e of root.querySelectorAll('th,td'))if(vis(e)){o.n++;if(e.colSpan>1&&e.classList.contains('full'))continue;
  if(e.tagName==='TH'){if(al(e)!=='center')o.th.push(t(e));}
  else if(e.classList.contains('hd')||e.classList.contains('lab')){if(al(e)!=='center')o.lab.push(t(e));}
  else if(e.classList.contains('num')){if(al(e)!=='right')o.num.push(t(e));}
  const b=getComputedStyle(e,'::before');if(b.content&&b.content!=='none'&&b.content!=='normal'&&b.display!=='none'&&e.dataset.l){if(b.textAlign!=='center')o.bef.push(e.dataset.l);if(en&&HAN.test(b.content))o.han.push(b.content);}}
 if(en){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode())if(HAN.test(x.nodeValue)&&!x.parentNode.closest('[data-noi18n],textarea')&&vis(x.parentNode))o.han.push(x.nodeValue.trim().slice(0,40));}
 /* 낱말 중간 갈라짐: 상태 표시 · 단추 · 큰 금액 */
 for(const e of root.querySelectorAll('.pill,.stl,.btn,.ub i,.figs strong,.pipe b'))if(vis(e)){const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let x;while(x=w.nextNode()){const rx=/[^\s·]+/g;let m;while(m=rx.exec(x.nodeValue)){const r=document.createRange();r.setStart(x,m.index);r.setEnd(x,m.index+m[0].length);const ys=new Set([...r.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top)));if(ys.size>1&&(en||!HAN.test(m[0])||!e.matches('.pill,.stl')))o.brk.push(m[0]);}}}
 /* 경계 밖: 표 테두리(.tw) · 단추 */
 for(const e of root.querySelectorAll('.tw .pill,.tw .btn,.tw .stl,.tw td,.pipe b')){if(!vis(e))continue;const p=(e.closest('.tw')||e.parentNode).getBoundingClientRect(),r=document.createRange();r.selectNodeContents(e);const q=e.tagName==='TD'||e.tagName==='B'?r.getBoundingClientRect():e.getBoundingClientRect();if(q.width&&q.right>p.right+1)o.cut.push(t(e)+' +'+(q.right-p.right).toFixed(1));}
 for(const e of root.querySelectorAll('.btn,.ub'))if(vis(e)&&e.scrollWidth>e.clientWidth+1)o.cut.push(t(e)+' ['+e.scrollWidth+'>'+e.clientWidth+']');
 return o;})()"""
# v0.20.22(R60-04): 정해진 시간을 기다리지 않고 「화면을 바꾼 바로 그 첫 그리기 직전」(requestAnimationFrame)에 검사 — 번역 · 폭 맞춤이 그 전에 끝나 있어야 함
FIRST="a=>new Promise(z=>{const f=()=>requestAnimationFrame(()=>z(("+CHK+")));if(a.h!=null){const t='#/'+a.h;if(location.hash===t)return f();window.addEventListener('hashchange',f,{once:true});location.hash=t;}else{UI.ACT.set({k:a.k,v:a.v});f();}})"
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());cx.add_init_script(_settle.INIT);pg=cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    for lang in ('ko','en'):
        for w in [int(x) for x in os.environ.get("W","1440,1024,900,390").split(",")]:
            pg.set_viewport_size({'width':w,'height':900});pg.goto(URL+f'&lang={lang}#/dash');pg.wait_for_function("window.UI&&UI.A.D&&document.querySelector('#pg h1')",timeout=60000)
            pages=pg.evaluate("[...new Set(UI.MENU0.flatMap(m=>m.it.map(x=>x[0])))]")
            ids=[x for x in pages if x];tot={k:[] for k in ('th','lab','num','bef','han','brk','cut')};n=nv=0
            for h in ids+['doc/8522']:
                r=pg.evaluate(FIRST,{'h':h});n+=r['n']
                for k in tot:tot[k]+=[h+'(첫 화면): '+str(x) for x in r[k]]
                pg.wait_for_timeout(330);r=pg.evaluate(CHK)   # 늦은 맞춤(60 · 300ms)까지 끝난 뒤에도 같음
                for k in tot:tot[k]+=[h+': '+str(x) for x in r[k]]
                # 화면 안의 탭(항목 · 월 선택 등)도 차례로 — 같은 선택 묶음은 앞 6개까지, 본 뒤 원래 값으로
                for key,cur,vals in pg.evaluate("[...document.querySelectorAll('#pg .seg-sel')].map(s=>{const b=[...s.querySelectorAll('button[data-act=set]')],o=b.find(x=>x.classList.contains('on'));return b.length?[b[0].dataset.k,o?o.dataset.v:b[0].dataset.v,b.filter(x=>x!==o).slice(0,6).map(x=>x.dataset.v)]:null;}).filter(Boolean)"):
                    for val in vals:
                        r=pg.evaluate(FIRST,{'k':key,'v':val});n+=r['n'];nv+=1
                        for k in tot:tot[k]+=[f'{h}[{key}={val}]: '+str(x) for x in r[k]]
                    pg.evaluate("a=>{UI.ACT.set({k:a[0],v:a[1]});}",[key,cur])
            pg.evaluate("UI.ACT.who();0");pg.wait_for_timeout(200);r=pg.evaluate(CHK)
            for k in tot:tot[k]+=['사용자 전환: '+str(x) for x in r[k]]
            pg.evaluate("UI.sheetX()");tag=f'{lang} {w}px (화면 {len(ids)+1} · 탭 {nv} · 칸 {n})'
            ok(len(ids)>=60 and n>1000,tag+' 전 메뉴 순회')
            for k,nm in (('th','머리글 가운데'),('lab','라벨 칸 가운데'),('num','숫자 오른쪽'),('bef','카드 라벨 가운데'),('han','영어판 한국어 잔존 없음'),('brk','상태 · 단추 · 금액 낱말 안 갈라짐'),('cut','표 · 단추 경계 안')):
                if k=='han' and lang=='ko':continue
                ok(not tot[k],f'{tag} {nm}'+(f' — {len(tot[k])}건 '+json.dumps(tot[k][:12],ensure_ascii=False) if tot[k] else ''))
    ok(not errs,'페이지 오류 없음 '+str(errs[:2]))
    b.close()
srv.shutdown()
print('ALL PASS' if not fails else f'FAIL {len(fails)}')
sys.exit(1 if fails else 0)
