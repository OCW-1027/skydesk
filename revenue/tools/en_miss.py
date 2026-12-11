# 영어 화면에 번역 안 된 한글이 남았는지 모으는 도구 — python3 tools/en_miss.py (dist 빌드 뒤). 결과: /tmp/miss15.json 의 miss
import json,re
from playwright.sync_api import sync_playwright
SRC=open('tests/ui_en_test.py',encoding='utf-8').read()
HAN=re.search(r'^HAN=("""[\s\S]*?""")',SRC,re.M).group(1);HAN=eval(HAN)
import os,pathlib;ROOT=pathlib.Path(__file__).resolve().parent.parent;os.chdir(ROOT)
U='file://'+str(ROOT/'dist'/'index.html')+'?asof=2026-12-05&lang=en'
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1440,'height':900})
  pg.goto(U+'#/dash');pg.wait_for_selector('#pg h1');pg.evaluate("localStorage.clear()");pg.goto(U+'#/dash');pg.wait_for_selector('#pg h1')
  ev=pg.evaluate
  def me(u):ev(f"UI.ACT.setMe({{id:'{u}'}});0");pg.wait_for_timeout(150)
  def go(h):ev(f"location.hash='#/{h}'");pg.wait_for_timeout(400)
  def setp(k,v):ev(f"UI.ACT.set({{k:'{k}',v:'{v}'}});0");pg.wait_for_timeout(300)
  left={}
  def grab(tag):
    pg.wait_for_timeout(150)
    for sel in ['#pg','#sheet','#toast','#nav','#sub']:
      try:
        for t in ev(HAN+f"('{sel}')") or []:left.setdefault(t,tag)
      except Exception:pass
  def why(t=''):
    pg.wait_for_selector('#x15W');grab('why')
    pg.click('#x15W button[type=submit]');pg.wait_for_timeout(200);grab('whyerr')
    pg.fill('#x15W input[name=why]',t or 'x');pg.click('#x15W button[type=submit]');pg.wait_for_timeout(350);grab('whydone')
  me('u1');go('dash');grab('dash');go('todo');grab('todo');go('cal');grab('cal')
  for h in ['ru-hol','st-pro','st-cgo','ac-mlg','ac-gv','sale-cg','ac-ver','ac-rev','ac-un','ac-gl','ru-ag','ru-oal','ru-cc','st-rec','st-ent','help','sale-void','au-new','rp-cc']:
    go(h);grab(h)
  go('rp-cc');setp('cc.v','pl');grab('ccpl');setp('cc.v','amt')
  go('sale-void');pg.click("#pg button[data-k='vd.k'][data-v='exch']");grab('exch')
  for c in ['JP','CN','TH','SG','AU','US','DE','FR','KR']:
    go('ru-hol');setp('hol.c',c);grab('hol'+c)
  me('u7');go('ru-hol');setp('hol.c','JP');grab('holadm')
  d1=ev("(()=>{let d=UI.A.D.T+3;while(RV.dowOf(d)===0||RV.dowOf(d)===6||!RV.holBiz('JP',d))d++;return RV.dstr(d);})()")
  pg.click('#holF button[type=submit]');grab('hole1');pg.fill('#holF input[name=d]',d1);pg.click('#holF button[type=submit]');grab('hole2');pg.fill('#holF input[name=nm]','Bank closure');pg.click('#holF button[type=submit]');grab('hole3')
  pg.fill('#holF input[name=why]','notice');pg.click('#holF button[type=submit]');pg.wait_for_timeout(400);grab('holadd')
  dn=ev(f'RV.dnum("{d1}")');pg.click(f"button[data-act=holOff][data-d='{dn}']");why('cancel')
  fut=ev("(()=>{const T=UI.A.D.T;return RV.HOLB.JP.map(q=>RV.dnum(q[0])).filter(d=>d>T&&RV.dowOf(d)%6!==0)[0]||0;})()")
  if fut:
    pg.click(f"button[data-act=holOff][data-d='{fut}']");why('open');grab('holoff');pg.click(f"button[data-act=holOn][data-d='{fut}']");why('undo');grab('holon')
  # sat error
  me('u1')
  doc=ev("(()=>{const {D,L}=UI.A;for(const b of L.batches){if(b.e!==RV.EI.CASH)continue;const cc=RV.AG[b.ag].pos;for(let d=b.end+1;d<b.due;d++)if(RV.holName(cc,d)&&RV.dowOf(d)%6!==0)return b.ag+'-'+b.end;}return '';})()")
  if doc:go('dsr/'+doc);grab('dsrdoc')
  go('dsr-stat');grab('dsrstat')
  for m in range(ev('UI.A.D.M0')-3,ev('UI.A.D.M0')+1):
    go('sale-cg');setp('rp.m',m);grab('cg')
  for q in ["(D.vio[i]&RV.VIO.adc)","D.adc[i]>0&&!(D.vio[i]&RV.VIO.adc)&&RV.cst(D,S,i,D.cgk[i]===1?0:RV.halfOf(D,i))==='F'","D.adc[i]>0&&RV.cst(D,S,i,D.cgk[i]===1?0:RV.halfOf(D,i))==='O'","D.it[i]===1","D.it[i]===2&&RV.PRT[RV.OSEG[D.x[i]].p].pro==='MPA'","D.it[i]===2&&RV.PRT[RV.OSEG[D.x[i]].p].pro==='SPA'","D.it[i]===3&&RV.PRT[D.oal[i]].pro==='MPA'","D.it[i]===3&&RV.PRT[D.oal[i]].pro==='SPA'","D.it[i]===2&&(D.vio[i]&RV.VIO.fare)","D.ent[i]===RV.EI.GV&&D.rf[i]","D.ent[i]===RV.EI.GV&&!D.rf[i]"]:
    i=ev("(()=>{const {D,S}=UI.A;for(let i=0;i<D.n;i++)if(!D.old[i]&&!RV.held(D,S,i)&&("+q+"))return i;return -1;})()")
    if i>=0:go('doc/'+str(i));grab('doc:'+q[:20]);pg.evaluate("document.querySelectorAll('details.jr').forEach(d=>d.open=true)");grab('docjr')
  go('st-pro');setp('pro.t','rate');grab('rate');setp('pro.t','sum')
  for bb in ['MPA','SPA','INT','']:
    setp('pro.b',bb);grab('pro'+bb)
  for m in range(ev('UI.A.D.M0')-3,ev('UI.A.D.M0')+1):
    go('st-cgo');setp('cgo.m',m);setp('cgo.t','bat');grab('cgb');setp('cgo.t','awb');grab('cga')
  setp('cgo.t','cca');grab('cca');pg.locator('button[data-act=ccaGo]').first.click();pg.wait_for_timeout(400);grab('ccaiss');go('dash');grab('dash2');go('todo');grab('todo2');go('st-cgo');pg.locator('button[data-act=ccaX]').first.click();pg.wait_for_timeout(400);grab('ccax')
  me('u4');go('st-cgo');grab('cgo4');setp('cgo.t','bat')
  go('ac-gv');pg.click('button[data-act=gvNew]');pg.wait_for_selector('#gvF');grab('gvF');pg.click('#gvF button[type=submit]');grab('gve1');pg.fill('#gvF input[name=buyer]','Gana Corp');pg.click('#gvF button[type=submit]');grab('gve2')
  pg.fill('#gvF input[name=amt]','30,000,000');pg.click('#gvF button[type=submit]');pg.wait_for_timeout(400);grab('gvok');pg.locator('button[data-act=gvX]').first.click();pg.wait_for_timeout(400);grab('gvx')
  me('u3');go('ac-gv');grab('gv3');go('ac-mlg');grab('ml3')
  me('u3');go('st-bsp');sd=ev("RV.bspSeed(UI.A.D)")
  # BSP: 운임 차액 미징수 건이 든 회차
  per=ev("(()=>{const D=UI.A.D;for(const e of RV.BSP.BSPS){for(const P of RV.bspPers(D,e,6)){const tx=RV.bspTx(D,RV.EI[e],P.from,P.to);if(tx.some(x=>x.ty==='EXCH'&&x.f.length))return [e,P.key];}}return null;})()")
  if per:
    ev(f"UI.P.bs.ent='{per[0]}';UI.P.bs.per={per[1]};UI.render();0");pg.click('[data-act=bspGenUp]');pg.wait_for_timeout(1500);grab('bsp1')
    for t in ['amt','ok','oo','bo','vx']:
      if pg.locator(f"#pg button[data-k='bs.tab'][data-v='{t}']").count():pg.click(f"#pg button[data-k='bs.tab'][data-v='{t}']");grab('bsp'+t)
  miss=ev("UI.i18nMiss?[...UI.i18nMiss]:[]")
  json.dump({'left':left,'miss':miss},open(os.environ.get('MISS_OUT','/tmp/miss15.json'),'w'),ensure_ascii=False,indent=0)
  print(len(left),len(miss));b.close()
