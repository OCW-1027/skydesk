"""SkyDesk Revenue v0.23 화면 시험 — 기능 묶음 2: BSP 차이 관리 · 회계 전송 대조 · 업무 인수인계 · 마감 자료
python3 tests/ui_x26_test.py  (dist/index.html 사용, ASOF 기본 2026-12-05)"""
import os,sys,json
from playwright.sync_api import sync_playwright
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import _settle;_settle.patch_sync(tabs=False)
HERE=os.path.dirname(os.path.abspath(__file__));ASOF=os.environ.get('ASOF','2026-12-05');URL=_settle.url(HERE,ASOF);SHOT=os.environ.get('SHOT');fails=[]
def ok(c,m,*x):
    print(('ok  ' if c else 'FAIL'),m,json.dumps(x,ensure_ascii=False,default=str)[:700] if x and not c else '')
    if not c: fails.append(m)
# 장부 지문: 계정 잔액 · 월별 증감 전체. 묶음 2의 처리는 이 값을 바꾸지 않아야 함
LED="""(()=>{const L=RV.build(UI.A.D,UI.A.S);return JSON.stringify([Array.from(L.bal,Math.round),[...L.ma].map(([m,r])=>[m,Array.from(r,Math.round)])]);})()"""
# BSP 차이: 대조 결과 줄에서 차이를 다시 계산하고, ADM · ACM 상태와 처리 결과로 남은 금액을 다시 셈
BD="""()=>{const {D,S,L}=UI.A,R=UI.A.bsR,X=RV.X26,ls=X.bdList(D,S),by={},bad=[];for(const w of ls)by[w.id]=w;let n=0;const fs=new Map(RV.admAll(D,S).map(f=>[f.id,f]));
  for(const r of R.rows){if(r.k==='ok')continue;n++;const w=by[[R.ent,R.from,r.k,r.tk+r.ty].join('|')];if(!w){bad.push(['없음',r.tk]);continue;}const amt=r.k==='bo'?-r.b:(r.x-r.b);if(Math.abs(w.x.amt-amt)>.006)bad.push(['차이',r.tk,w.x.amt,amt]);
    let doc=0;if(r.k==='amt'&&r.f.length&&!r.nt){const all=r.f.reduce((s,f)=>s+f.amt,0),on=r.f.filter(f=>['issued','disputed','upheld','done'].includes(RV.admState(D,S,fs.get(f.id)).st)).reduce((s,f)=>s+f.amt,0);doc=on?r.fd*on/all:0;}
    if(r.k==='vs'&&R.bt){const q=RV.acmOf(S,R.bt.id);if(q&&q.st!=='sub')doc=amt;}
    const s=w.x.stl.reduce((a,y)=>a+y.amt,0);if(Math.abs(w.doc-doc)>.01||Math.abs(w.left-(amt-doc-s))>.011||((w.st==='done')!==(Math.abs(amt-doc-s)<.01&&(w.x.stl.length>0||doc!==0))))bad.push(['남은 금액',r.tk,w.doc,doc,w.left,w.st]);}
  return {n,reg:ls.length,open:ls.filter(w=>w.st!=='done').length,bad:bad.slice(0,5),nb:bad.length};}"""
with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900});cx.route('https://fonts.googleapis.com/**',lambda r:r.abort());pg=cx.new_page();pg.set_default_timeout(60000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)+' '+(e.stack or '')[:300]))
    pg.goto(URL+'#/dash');pg.wait_for_selector('#pg h1');ev=lambda js,*a:pg.evaluate(js,*a)
    def go(h):ev("h=>{location.hash='#/'+h}",h);pg.wait_for_timeout(350)
    def shot(n):
        if SHOT:pg.screenshot(path=f'{SHOT}/{n}.png',full_page='sheet' not in n)
    def lang():
        with pg.expect_navigation():ev("UI.ACT.lang({v:document.documentElement.classList.contains('en')?'ko':'en'})")
        pg.wait_for_function('window.UI&&UI.A&&UI.A.S&&document.querySelector("#pg h1")')
    def me(u):ev("u=>{UI.ACT.sheetX();UI.A.S.me=u;UI.meGen++;UI.saveS();UI.render();}",u);pg.wait_for_timeout(300)
    def rad(f,n,v):pg.locator(f'{f} [name={n}][value="{v}"]').check(force=True)
    def sub(f):pg.click(f'{f} [type=submit]');pg.wait_for_timeout(450)
    ferr=lambda f:ev("f=>{const e=document.querySelector(f+' .ferr');return e&&!e.hidden?e.textContent:'';}",f)
    M0=ev("UI.A.D.M0");T=ev("UI.A.D.T");led0=ev(LED)
    # ── 1 BSP 차이 ──
    go('st-bsx');ok('등록한 BSP 차이가 없습니다' in pg.inner_text('#pg'),'1-1 처음에는 빈 화면 · BSP 대조로 안내');go('st-bsp');pg.click('[data-act=bspGenUp]');pg.wait_for_selector('#bdNote')
    pg.click('[data-act=bdNew]');pg.fill('#bdRegF [name=due]','2020-01-01');sub('#bdRegF');ok('90일' in ferr('#bdRegF') and not ev("!!(UI.A.S.ops&&UI.A.S.ops.bdc)"),'1-2 지난 날짜의 회신 기한은 거절');shot('bd_sheet')
    pg.fill('#bdRegF [name=due]',ev("RV.dstr(UI.A.D.T+7)"));rad('#bdRegF','ow','u3');sub('#bdRegF');r=ev(BD);print(json.dumps(r,ensure_ascii=False));ok(r['nb']==0 and r['n']==r['reg']>15,'1-3 확인 필요 건 모두 등록 · 차이와 남은 금액 = 대조 결과 · ADM/ACM 상태',r)
    ok(ev("(()=>{const l=RV.X26.bdList(UI.A.D,UI.A.S),R=UI.A.bsR;return l.every(w=>w.x.ow==='u3'&&w.x.due===UI.A.D.T+7)&&!document.querySelector('[data-act=bdNew]')&&document.querySelectorAll('#pg td .sm.mut').length>5;})()"),'1-4 담당 · 기한 지정, 다시 등록할 건 없음')
    ok(ev("(()=>{const c=JSON.parse(JSON.stringify(UI.A.S));return RV.X26.bdReg(UI.A.D,c,UI.A.bsR,UI.A.bsR.rows,{ow:'u3',due:UI.A.D.T+7,why:'auto'},'u3').err;})()")=='NONE','1-5 같은 차이를 두 번 등록하지 않음')
    go('st-bsx');shot('bd');w=ev("RV.X26.bdList(UI.A.D,UI.A.S).filter(w=>w.st!=='done'&&w.left>1000).map(w=>[w.id,w.left])[0]");op=lambda:pg.click(f'[data-act=bdOpen][data-id="{w[0]}"]')
    op();shot('bd_open_sheet');pg.click('#sheetC [data-act=bdStl]');pg.fill('#bdStlF [name=amt]',str(int(w[1])+1000));pg.fill('#bdStlF [name=memo]','x');sub('#bdStlF');ok('남은 금액 이하' in ferr('#bdStlF'),'1-6 남은 금액보다 큰 처리 금액 거절')
    pg.fill('#bdStlF [name=amt]','1000');pg.fill('#bdStlF [name=memo]','');sub('#bdStlF');ok(ferr('#bdStlF')!='','1-7 내용 없이 처리 결과를 등록할 수 없음');pg.fill('#bdStlF [name=memo]','일부 정정');sub('#bdStlF')
    one="id=>{const w=RV.X26.bdList(UI.A.D,UI.A.S).find(w=>w.id===id);return [w.left,w.st,w.x.hist.length,w.x.ow,w.over];}";q=ev(one,w[0]);ok(q[:3]==[w[1]-1000,'open',2],'1-8 일부 처리 → 나머지가 남은 금액',q)
    op();pg.click('#sheetC [data-act=bdAns]');pg.fill('#bdAnsF [name=memo]','다음 회차 정정 예정');sub('#bdAnsF');q=ev(one,w[0]);ok(q[1]=='ans','1-9 회신 등록',q)
    op();pg.click('#sheetC [data-act=bdEd]');pg.fill('#bdEdF [name=due]',ev("RV.dstr(UI.A.D.T+20)"));sub('#bdEdF');q=ev(one,w[0]);ok(q[1]=='open','1-10 기한을 바꾸면 다시 회신 대기',q)
    op();pg.click('#sheetC [data-act=bdStl]');rad('#bdStlF','how','acc');pg.fill('#bdStlF [name=memo]','차이 인정');sub('#bdStlF');q=ev(one,w[0]);ok(q[0]==0 and q[1]=='done','1-11 나머지 전액 처리 → 종결',q)
    pg.click('[data-k="bd.f"][data-v="done"]');pg.wait_for_timeout(200);op();ok(pg.locator('#sheetC [data-act=bdStl]').count()==0,'1-12 종결한 건에는 처리 결과 등록 없음');pg.click('#sheetC [data-act=bdUn]');pg.fill('#bdUnF [name=memo]','잘못 등록');sub('#bdUnF');q=ev(one,w[0]);ok(q[0]==w[1]-1000,'1-13 마지막 처리만 취소',q)
    r=ev("""()=>{const D=UI.A.D,S=JSON.parse(JSON.stringify(UI.A.S)),X=RV.X26,all=new Map(RV.admAll(D,S).map(f=>[f.id,f])),w=X.bdList(D,S).find(w=>w.st!=='done'&&w.x.f.length&&w.x.fd&&w.x.f.every(i=>all.get(i).liable==='ADM'&&RV.admState(D,S,all.get(i)).st==='new')&&!w.x.stl.length);if(!w)return null;const l=()=>X.bdList(D,S).find(x=>x.id===w.id),a=l().left;w.x.f.forEach(i=>RV.admSet(D,S,all.get(i),'issued'));const b=l();w.x.f.forEach(i=>RV.admSet(D,S,all.get(i),'withdrawn'));const c=l();return [a,b.left,b.ref,b.st,c.left,c.st,w.x.amt-w.x.fd];}""")
    ok(r and abs(r[1]-r[6])<.01 and r[2]=='ADM' and r[4]==r[0] and r[5]=='open','1-14 ADM 발행 → 문서로 처리, 철회 → 다시 남은 금액',r)
    # GPT 64차: 통화마다 ADM 발행 → 소명 → 확정 → 수금 완료는 남은 금액 0, 철회만 되살아남(R64-01) · 일부 처리 뒤 전액 발행은 초과 처리로 방향을 바꿔 표시(R64-02)
    r=ev("""()=>{const D=UI.A.D,X=RV.X26,o={},bad=[];for(const ent of RV.BSP.BSPS){for(const per of RV.bspPers(D,ent,5)){if(o[ent])break;const S=JSON.parse(JSON.stringify(UI.A.S));if(S.ops)delete S.ops.bdc;const R=RV.bspRecon(D,S,UI.A.L,RV.bspParse(RV.bspExport(D,ent,per.key).text));if(R.err)continue;const all=new Map(RV.admAll(D,S).map(f=>[f.id,f]));
      const w=R.rows.find(r=>r.k==='amt'&&!r.nt&&r.f.length&&Math.abs(r.fd-r.d)<.011&&r.d>2&&r.f.every(f=>all.get(f.id)&&all.get(f.id).liable==='ADM'&&RV.admState(D,S,all.get(f.id)).st==='new'));if(!w)continue;X.bdReg(D,S,R,[w],{ow:'u3',due:D.T+7,why:'auto'},'u3');const id=X.bdKey(R,w),v=()=>X.bdList(D,S).find(x=>x.id===id),set=st=>w.f.forEach(f=>RV.admSet(D,S,all.get(f.id),st)),q=[v().left];
      for(const st of ['issued','disputed','upheld','done']){set(st);const z=v();if(z.left!==0||z.st!=='done')bad.push([ent,st,z.left,z.st]);}set('withdrawn');if(v().left!==q[0]||v().st==='done')bad.push([ent,'철회',v().left]);
      X.bdAct(D,S,id,'stl',{how:'dep',amt:1,memo:'a'},'u3');set('issued');const e=v();if(Math.abs(e.left+1)>.011||!e.ex||e.st==='done')bad.push([ent,'초과',e.left,e.ex]);set('withdrawn');X.bdAct(D,S,id,'undo',{memo:'b'},'u3');if(v().left!==q[0]||v().ex)bad.push([ent,'취소',v().left]);o[ent]=[R.cur,q[0]];}}return [o,bad];}""");print(json.dumps(r[0]));ok(len(r[0])>=3 and any(v[0]!='KRW' for v in r[0].values()) and not r[1],'1-14b 통화별 ADM 발행 ~ 수금 완료 = 남은 금액 0, 철회 · 초과 처리 · 취소',r)
    r=ev("()=>{const S=JSON.parse(JSON.stringify(UI.A.S)),X=RV.X26,id=X.bdList(UI.A.D,S).find(w=>w.st!=='done').id;return [['u2','u4','u6','m'+RV.AGS.BRL[0]].map(u=>X.bdAct(UI.A.D,S,id,'ans',{memo:'x'},u).err),X.bdAct(UI.A.D,S,id,'own',{ow:'u8',due:UI.A.D.T+3,why:'chk'},'u3').err];}");ok(r==[['PERM']*4,'OWN'],'1-15 정산 처리 권한이 없거나 잠긴 사용자는 처리 · 담당 불가',r)
    ok(ev("UI.todos().some(t=>t.go==='st-bsx')"),'1-16 업무함에 처리 중 건 표시');go('cal');ok('BSP 차이 회신 기한' in pg.inner_text('#pg'),'1-17 업무 일정에 회신 기한 표시')
    ok(ev(LED)==led0,'1-18 장부 잔액 · 월별 전표 변화 없음')
    # ── 2 마감 자료 ──
    m=M0-1;before=ev("m=>{const L=UI.A.L,b=new Float64Array(RV.ACC.length);for(const [k,r] of L.ma)if(k<=m)r.forEach((v,i)=>b[i]+=v);return {tr:RV.ACC.map((a,i)=>[a[0],Math.round((L.ma.get(m)||[])[i]||0)]).filter(x=>x[1]),bal:RV.ACC.map((a,i)=>[a[0],Math.round(b[i]),a[2]]).filter(x=>x[1]&&(x[2]==='자산'||x[2]==='부채')).map(x=>x.slice(0,2)),mm:UI.mism().length,sum:b.reduce((s,v)=>s+v,0)};}",m)
    go('ac-pack');ok('마감 자료가 없습니다' in pg.inner_text('#pg'),'2-1 처음에는 보관 자료 없음');ev("m=>UI.ACT.close({m})",m);pg.wait_for_timeout(500);pk=ev("m=>RV.X26.cpList(UI.A.S,m)[0]",m)
    ok(pk['tr']==before['tr'] and pk['bal']==before['bal'] and pk['open'][0][1]==before['mm'] and pk['v']==1 and len(pk['chk'])>=6 and all(x[3] for x in pk['ver']),'2-2 마감 때의 전표 · 월말 잔액 · 미결 항목 = 장부에서 다시 계산한 값',pk['open'],before['mm'])
    ev("m=>{UI.P.cp.m=m}",m);go('dash');go('ac-pack');shot('cp');t=pg.inner_text('#pg');foot=ev("[...document.querySelectorAll('#cpT tfoot td')].map(x=>x.textContent)");num=lambda s:int(''.join(c for c in s if c.isdigit()) or 0)
    ok(num(foot[1])==sum(max(0,x[1]) for x in pk['tr']) and abs(num(foot[1])-num(foot[2]))<=len(pk['tr']) and '일치' in t and pg.locator('#cpD').count()==0,'2-3 전표 합계 차변 = 대변, 지금 장부와 일치',foot)
    with pg.expect_download() as dl:pg.click('[data-act=cpCsv]')
    c=open(dl.value.path(),encoding='utf-8-sig').read();ok(c.count('\n전표 요약,')==len(pk['tr']) and c.count('\n월말 잔액,')==len(pk['bal']) and c.count('\n장부 검증,')==len(pk['ver']),'2-4 내려받기에 모든 항목',c[:200])
    d=ev("m=>{const S=JSON.parse(JSON.stringify(UI.A.S)),p=RV.X26.cpList(S,m)[0],q=JSON.parse(JSON.stringify(p));q.tr[0][1]+=5000;q.bal[1][1]-=700;const r=RV.X26.cpDiff(UI.A.L,q);return [r.tr.length,r.bal.length,r.tr[0][3]-r.tr[0][2],r.bal[0][3]-r.bal[0][2]];}",m);ok(d==[1,1,-5000,700],'2-5 달라진 계정만 차이로 표시',d)
    d=ev("m=>{const p=RV.X26.cpList(UI.A.S,m)[0];return [0,1,-1,2].map(v=>{const q=JSON.parse(JSON.stringify(p));q.tr[0][1]+=v;q.tr[1][1]-=v;q.bal[0][1]+=v;const r=RV.X26.cpDiff(UI.A.L,q);return [r.tr.length,r.bal.length];});}",m);ok(d==[[0,0],[2,1],[2,1],[2,1]],'2-6 1원 차이도 표시(R64-03)',d)
    # ── 3 회계 전송 ──
    go('ac-snd');ev("m=>{UI.P.gs.m=m;UI.render()}",m);t=pg.inner_text('#gsN');ok('전송 대기' in t,'3-1 마감한 월은 전송 대기',t);pg.click('#gsN [data-act=glSend]');pg.wait_for_timeout(400);ok('회신 대기' in pg.inner_text('#gsN'),'3-2 전송 뒤 회신 대기')
    pg.click('#gsN [data-kind=part]');pg.wait_for_timeout(400);shot('gs');r=ev("m=>{const G=RV.ccGl(UI.A.D,UI.A.S,UI.A.L,m),q=G.sent,a=UI.A.S.ops.glr[q.no],cc=new Set(a.rj.map(l=>l.cc)),x=G.lines.filter(l=>cc.has(l.cc)),s=(a,k)=>a.reduce((t,l)=>t+l[k],0),mn=Math.min(...[...new Set(G.lines.map(l=>l.cc).filter(Boolean))].map(c=>G.lines.filter(l=>l.cc===c).length));return [cc.size,x.length===a.rj.length,a.n+x.length===G.n,a.dr+s(x,'dr')===G.dr,a.cr+s(x,'cr')===G.cr,x.length===mn];}",m)
    ok(r==[1]+[True]*5 and '일부 반려' in pg.inner_text('#gsN') and all('0' in x for x in ev("[...document.querySelectorAll('#gsC tfoot td')].slice(1).map(x=>x.textContent)")),'3-3 일부 반려: 전송 = 접수 + 반려(건수 · 차변 · 대변), 차이 0',r)
    ok(ev("UI.todos().some(t=>t.go==='ac-snd')"),'3-4 업무함에 반려 표시');go('close');ev("m=>{UI.P.cl.m=m;UI.render()}",m);ok('일부 반려' in pg.inner_text('#clPlan') and pg.locator('#pg .done a[href="#/ac-pack"]').count()==1,'3-5 마감 일정표에 반려 · 마감 자료 연결')
    ok(ev("m=>RV.X26.glReply(UI.A.D,JSON.parse(JSON.stringify(UI.A.S)),UI.A.L,m,'ok','u4').err",m)=='DONE' and ev("m=>{const S=JSON.parse(JSON.stringify(UI.A.S));delete S.ops.glr;return RV.X26.glReply(UI.A.D,S,UI.A.L,m,'ok','u3').err;}",m)=='PERM','3-6 같은 전송의 회신은 한 번 · 회계 처리 권한 확인')
    go('ac-snd');pg.click('#gsN [data-act=glSend]');pg.wait_for_timeout(400);pg.click('#gsN [data-kind=ok]');pg.wait_for_timeout(400);h=ev("m=>RV.X26.glHist(UI.A.S,m).map(r=>[r.no,r.cx||'',r.nx||'',r.ok,r.rn])",m);n1,n2=h[1][0],h[0][0]
    ok(len(h)==2 and h[1][1]==n1.replace('VLGL','VLGC') and h[1][2]==n2 and h[0][1]=='' and h[0][3] and h[1][3] and '접수 완료' in pg.inner_text('#gsN') and not ev("UI.todos().some(t=>t.go==='ac-snd')"),'3-7 재전송 → 이전 번호는 취소 전표로 연결, 전체 접수',h);shot('gs2')
    ev("m=>UI.ACT.reopen({m})",m);pg.wait_for_timeout(400);ok('마감 취소' in pg.inner_text('#gsN') and ev("m=>RV.X26.cpList(UI.A.S,m).length",m)==1,'3-8 마감을 취소해도 전송 이력 · 마감 자료 보존');ev("m=>UI.ACT.close({m})",m);pg.wait_for_timeout(400);go('ac-pack');ok(ev("m=>RV.X26.cpList(UI.A.S,m).map(x=>x.v)",m)==[2,1] and pg.locator('[data-k="cp.v"]').count()==2,'3-9 다시 마감하면 2회차로 따로 보관')
    # ── 4 인수인계 ──
    me('u3');go('hand');pg.click('[data-act=hnNew]');pg.wait_for_timeout(200);sub('#hnF');ok('인수자' in ferr('#hnF'),'4-1 인수자 필수');rad('#hnF','to','u4');sub('#hnF');ok('정산 처리 권한' in ferr('#hnF'),'4-2 권한이 없는 인수자에게 BSP 차이를 넘길 수 없음');shot('hn_sheet')
    rad('#hnF','to','u1');rad('#hnF','why','move');pg.fill('#hnF [name=memo]','11월 4회차 <b>확인</b> 필요');n=pg.locator('#hnF [name=it]').count();sub('#hnF');h=ev("RV.X26.hnList(UI.A.S)[0]");k=len(h['bs']);ok(h['st']=='sent' and len(h['items'])==n and k==r0 if (r0:=ev("RV.X26.bdList(UI.A.D,UI.A.S).filter(w=>w.st!=='done'&&w.x.ow==='u3').length")) else False,'4-3 인계서: 고른 업무 · 내 담당 BSP 차이',h['id'],k)
    ok(ev("(()=>{const S=JSON.parse(JSON.stringify(UI.A.S));return RV.X26.hnAct(UI.A.D,S,RV.X26.hnList(S)[0].id,'ack','','u3').err;})()")=='PERM' and ev("UI.A.S.ops.bdc[RV.X26.hnList(UI.A.S)[0].bs[0]].ow")=='u3','4-4 인계자 본인은 수령 확인 불가 · 수령 전에는 담당자 그대로')
    me('u1');ok(ev("UI.todos().some(t=>t.go==='hand')"),'4-5 인수자 업무함에 수령 대기');go('hand');pg.locator('#hnT [data-act=hnOpen]').first.click();pg.wait_for_timeout(200);ok(ev("document.querySelector('#sheetC').textContent.includes('<b>확인</b>')"),'4-6 의견은 글자 그대로 표시');shot('hn_open_sheet')
    pg.click('#sheetC [data-act=hnAck]');pg.wait_for_timeout(400);r=ev("()=>{const h=RV.X26.hnList(UI.A.S)[0];return [h.st,h.moved,h.bs.every(k=>{const x=UI.A.S.ops.bdc[k];return x.ow==='u1'&&x.hist.at(-1).t==='hnd'&&x.hist.at(-1).id===h.id;}),UI.todos().some(t=>t.go==='hand')];}");ok(r==['ack',k,True,False],'4-7 수령 확인 → 담당자 변경 · 이력 · 업무함에서 빠짐',r);shot('hn')
    r=ev("()=>{const D=UI.A.D,S=JSON.parse(JSON.stringify(UI.A.S)),X=RV.X26,v={to:'u2',why:'leave',items:[],bs:[],memo:'a'},a=X.hnReq(D,S,v,'u1'),b=X.hnReq(D,S,v,'u1').err,c=X.hnReq(D,S,{...v,to:'u8'},'u1').err,d=X.hnReq(D,S,{...v,to:'u4',memo:''},'u1').err,e=X.hnAct(D,S,a.id,'ret','','u2').err,f=X.hnAct(D,S,a.id,'ret','사유','u2').ok,g=X.hnAct(D,S,a.id,'ack','','u2').err;return [b,c,d,e,f,g];}");ok(r==['DUP','TO','NONE','WHYT',1,'ST'],'4-8 중복 · 잠긴 사용자 · 빈 인계서 거절, 되돌림은 사유 필수',r)
    r=ev("()=>{const D=UI.A.D,S=JSON.parse(JSON.stringify(UI.A.S)),X=RV.X26,l=X.bdList(D,S).filter(w=>w.st!=='done'&&w.x.ow==='u1'&&w.left).slice(0,2).map(w=>w.id),h=X.hnReq(D,S,{to:'u3',why:'move',items:[],bs:l,memo:''},'u1');const w=X.bdList(D,S).find(w=>w.id===l[0]);X.bdAct(D,S,l[0],'stl',{how:'acc',amt:Math.abs(w.left),memo:'끝'},'u1');const a=X.hnAct(D,S,h.id,'ack','','u3');return [a.n,S.ops.bdc[l[0]].ow,S.ops.bdc[l[1]].ow];}");ok(r==[1,'u1','u3'],'4-8b 수령 전에 종결한 건은 담당자를 바꾸지 않음(R64-04)',r)
    ok(ev(LED)==led0,'4-9 네 기능을 모두 처리해도 장부 변화 없음')
    # ── 5 저장 · 합치기 · 권한 · 초기화 ──
    pg.reload();pg.wait_for_selector('#pg h1');r=ev("m=>[Object.keys(UI.A.S.ops.bdc).length,RV.X26.cpList(UI.A.S,m).length,RV.X26.hnList(UI.A.S).length,Object.keys(UI.A.S.ops.glr).length]",m);ok(r[0]>15 and r[1:]==[2,1,2],'5-1 새로고침 뒤에도 보존',r)
    r=ev("""()=>{const D=UI.A.D,B=JSON.parse(JSON.stringify(UI.A.S)),X=RV.X26,c=()=>JSON.parse(JSON.stringify(B)),o=c(),t=c(),ks=Object.keys(B.ops.bdc).filter(k=>X.bdList(D,B).find(w=>w.id===k).st!=='done');X.bdAct(D,o,ks[0],'ans',{memo:'이 탭'},'u1');X.bdAct(D,t,ks[1],'ans',{memo:'다른 탭'},'u1');const a=X.hnReq(D,o,{to:'u2',why:'leave',memo:'이 탭',items:[],bs:[]},'u1').id,b=X.hnReq(D,t,{to:'u4',why:'leave',memo:'다른 탭',items:[],bs:[]},'u3').id;
      RVPOP.reseq(B,o,t);const g=RVPOP.merge3(B,o,t),h=X.hnList(g);return [a===b,g.ops.bdc[ks[0]].ans.m,g.ops.bdc[ks[1]].ans.m,h.length,new Set(h.map(x=>x.id)).size,h.map(x=>x.memo).includes('이 탭')&&h.map(x=>x.memo).includes('다른 탭')];}""");ok(r==[True,'이 탭','다른 탭',3,3,True],'5-2 두 탭의 처리: 건별로 합치고 같은 문서 번호는 다시 매김',r)
    me('u6');go('st-bsx');pg.click('[data-k="bd.f"][data-v="all"]');pg.wait_for_timeout(200);pg.locator('[data-act=bdOpen]').first.click();pg.wait_for_timeout(200);ok(pg.locator('#sheetC [data-act=bdStl],#sheetC [data-act=bdAns],#sheetC [data-act=bdEd]').count()==0,'5-3 조회 역할은 내역만');pg.click('#sheet .x');go('ac-snd');ok(pg.locator('#gsN button').count()==0,'5-4 조회 역할은 전송 · 회신 단추 없음')
    me('w'+str(ev("RV.AGS.BRL[0]")));ok(not ev("UI.canSee('hand')||UI.canSee('st-bsx')||UI.canSee('ac-pack')"),'5-5 판매 부서 사용자에게는 메뉴 없음');me('u1')
    bad=[]
    for wd in (1440,1024,768,390):
        pg.set_viewport_size({'width':wd,'height':900})
        for lg in ('ko','en'):
            if ev("document.documentElement.classList.contains('en')")!=(lg=='en'):lang()
            for h in ('st-bsx','ac-snd','ac-pack','hand','st-bsp'):
                go(h);o=ev("document.documentElement.scrollWidth-innerWidth");x=ev("[...document.querySelectorAll('#pg button,#pg .pill')].filter(e=>e.getClientRects().length&&e.offsetHeight>58).map(e=>e.textContent).slice(0,3)")
                if o>0 or x:bad.append([wd,lg,h,o,x])
                if lg=='en':
                    han=ev("[...document.querySelectorAll('#pg *')].filter(e=>!e.closest('[data-noi18n]')&&[...e.childNodes].some(n=>n.nodeType===3&&/[가-힣]/.test(n.textContent))).map(e=>e.textContent.trim().slice(0,60)).slice(0,4)")
                    if han:bad.append([wd,h,'한국어',han])
                if SHOT and wd in(1440,390):pg.screenshot(path=f'{SHOT}/w{wd}_{lg}_{h}.png',full_page=True)
    ok(not bad,'5-6 폭 4개 · 두 언어: 넘침 · 단추 줄바꿈 · 번역 누락 없음',bad[:6])
    if ev("document.documentElement.classList.contains('en')"):lang()
    ev("UI.ACT.reset()");pg.wait_for_timeout(1200);ok(ev("!(UI.A.S.ops&&UI.A.S.ops.bdc)&&!Object.keys(UI.A.S.glx||{}).length"),'5-7 데모 초기화로 기록 삭제')
    ok(not errs,'화면 오류 없음',errs[:3]);b.close()
print('ALL PASS' if not fails else 'FAIL '+str(len(fails)));sys.exit(1 if fails else 0)
