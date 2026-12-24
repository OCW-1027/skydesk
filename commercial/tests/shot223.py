# EN inventory, virtual data only. One JSON record per view.
import os,sys,json,secrets,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
# --table < scan.jsonl: classify each occurrence on stdout, counts on stderr.
if sys.argv[1:]==['--table']:
 import re,collections
 views=[json.loads(l) for l in sys.stdin]
 names={s for _,_,rows,_,_ in views for s,p in rows if p.startswith(('B/hmrm/','B/cwnm/','B/ogpt/','B/SPAN/acup','B/mgph/'))}
 def kind(k,s,p):
  t=k.split('.')[0]
  if s in ('한국어','가상담당') or p.startswith(('#meNm/','#langBtn/','#hxHi/','gwav/')) or s.lstrip('· ') in names:return 'b'
  if s in ('여행가자닷컴','고객센터') or t=='kpi' and s.endswith(('실','팀','본부','지점')):return 'b'
  if t in ('og','rs') or '/#gpr_' in p and p.startswith(('B/l/','msg/l/','c/')) or s.startswith('(가상)'):return 'b'
  if t=='todo':
   if p.startswith(('hxntb/','B/hmt/','SMALL/hxntb','SMALL/hmr')):return 'b'
   if p.startswith('hmr/') and not s.startswith(('방일','경쟁사')):return 'b'
   if p.startswith('hmt/') and s!='· 기안문':return 'c'
  if t=='msg':
   if p.startswith(('mgav/','mgcn/','mgtx/','mgttl/','B/apr1/','B/mgph/')) or s.startswith('# ' ) and not p.startswith('#mgIn'):return 'b'
   if p.startswith('apr2/') or p.startswith('#mgIn/') and '에 메시지' in s:return 'c'
  if t in ('gd','sv','ct','bd','wk','trn') and p.startswith(('B/gwrm/','B/wkm/','gwrw/')):return 'b'
  if t in ('bd','wk','ct','sv') and p.startswith('SMALL/'):return 'c'
  if t=='trn' and p.startswith(('B/tnlink','B/fmnm','B/tnpcrs')):return 'b'
  if k=='trn.1' or t=='cert' and ' · ' in s:return 'c'
  if t=='prm' and s.startswith(('오션뷰','푸른하늘')):return 'b'
  if t=='sis' and (p.startswith(('l/TR/','P/srcom')) or re.fullmatch(r'.+(투어|트립|트래블|여행|여행사|여행몰|여행가자닷컴|콘솔|허브|트래블코리아|플러스|링크|지점|파트)',s) and p.startswith('nm/') and not s.startswith('기타')):return 'b'
  if t=='dash':
   if s in '한빛투어 누리여행 푸른하늘여행사 트래블링크 별빛투어 바다건너투어 사쿠라트래블코리아 대륙여행사 여행가자닷컴 하늘길콘솔'.split():return 'b'
   if s=='e.g. OO투어':return 'b'
  if t in ('prm','srp') and (p.startswith(('SMALL/prmtx','B/prmitem')) or re.match(r'TW\d+ 승객',s)):return 'b'
  if t in ('hrm','pay','att','crw','my','acl','team','trn','adm','wk'):
   if p.startswith(('SMALL/hmrm','SMALL/SPAN/acup','acbn/','sub/modt','hrod/','B/hrohq','adlink/','B/adcell','DD/myf')):return 'b'
   if re.fullmatch(r'\(?[가-힣0-9]+(?:팀|실|본부|지점|파트)\)?(?: · [A-Z]+)?',s) and s not in ('전체 본부','본부 전체'):return 'b'
   if s.startswith('Request 1:1 with ') or t=='hrm' and p.startswith('msg/TD/') and len(s)<=6:return 'b'
  if '가상담당' in s or ' · 합의 ' in s or 'Concurrence: ' in s or t=='crw' and re.search(r'팀 \d+$',s):return 'c'
  return 'a'
 cnt=collections.defaultdict(collections.Counter)
 for w,k,rows,bad,over in views:
  c=cnt[k.split('.')[0]];c['views']+=1
  for s,p in rows:
   v=kind(k,s,p);c[v]+=1
   print(json.dumps([w,k,v,p,s],ensure_ascii=False))
 print(json.dumps(cnt),file=sys.stderr)
 sys.exit()
here=Path(__file__).resolve().parent
port=os.getenv('SCAN_PORT','8941')
url='http://localhost:'+port
srv=subprocess.Popen(['node',str(here/'gsrv.mjs')],env=dict(os.environ,PORT=port,G_DB=':memory:',G_PUSH_KEY='',G_FN=''),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
scan=r"""root=>{
 const out=[],bad=new Set(),q=document.querySelector(root),w=document.createTreeWalker(q,4);
 const vis=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!e.closest('script,style,option,[hidden]');
 const add=(e,t)=>out.push([t.trim(),[e,e.parentElement,e.parentElement?.parentElement].filter(Boolean).map(x=>x.id?'#'+x.id:x.classList[0]||x.tagName).join('/')]);
 for(let n;n=w.nextNode();){
  const e=n.parentElement;if(!/[가-힣]/.test(n.data)||!e||!vis(e))continue;
  const r=new Range();r.selectNodeContents(n);if(r.getClientRects().length)add(e,n.data);
 }
 for(const e of q.querySelectorAll('input[placeholder],textarea[placeholder]'))
  if(!e.value&&vis(e)&&/[가-힣]/.test(e.placeholder))add(e,e.placeholder);
 for(const e of q.querySelectorAll('button')){
  if(!vis(e)||e.children.length>1||e.clientWidth<5)continue;
  const s=e.innerText.trim();if(!s||s.length>60)continue;
  const r=new Range();r.selectNodeContents(e);
  if(e.scrollWidth>e.clientWidth+2||new Set([...r.getClientRects()].filter(x=>x.width).map(x=>Math.round(x.y))).size>1)bad.add(s);
 }
 return [out,[...bad],document.documentElement.scrollWidth-innerWidth]}"""
tabs={'todo':'#hmRole button','msg':'#mgQuick [data-act^=v],#mgSide [data-act=vapv],#mgSide [data-act=self]',
 'dash':'#dsTab button','entry':'#enTab button','sis':'.sisv button','prm':'.prmtabs button',
 'fare':'#frTab button','gpl':'#gpSt button','net':'#ntTab button,#ntMode button','slot':'#slTab button',
 'mkt':'#mkSc button,#mkDim button,#mkSrcMode button','sup':'#spSc button,#spDays button','chart':'#segView button,#dwTab button',
 'stn':'#stView button','srp':'#srpK button','skp':'#skpK button','rtk':'#rtkV button','sft':'#sfTab button,#sfMode button',
 'kpi':'#kpK button,#kpBy button','bud':'#bdV button,#bdK button','live':'#lvFlt button','cfg':'#cfgDept button',
 'adm':'#admTab button','team':'#tmTab button','my':'[data-rc=tab]','att':'[data-at=tab]',
 'hrm':'.hmtool :is([data-hm=stat],[data-hro=open],[data-okr=team],[data-ss=chg])'}
for k in 'wk gd bd sv ct rs trn cert pay acl fm crw'.split():tabs[k]='section:not([hidden]) .gwnav button[aria-current]'
err=[]
try:
 assert srv.stdout.readline()
 with sync_playwright() as pw:
  b=pw.chromium.launch()
  def context(width):
   c=b.new_context(viewport=dict(width=width,height=844),service_workers='block')
   c.add_init_script("localStorage.sdLang='en'")
   c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
   return c
  c=context(1366)
  def api(path,data):
   r=c.request.post(url+'/api/g/'+path,data=data,headers={'X-G':'1','Origin':url})
   assert r.ok and r.json()['ok'],(path,r.status)
  api('setup',dict(lid='sample01',nm='가상담당',dept='영업기획팀',pw=secrets.token_urlsafe(18)))
  api('admin/seed',{})
  def snap(tag,root='body'):
   p.wait_for_timeout(120)
   p.wait_for_function('!window.__gApiN',timeout=15000)
   p.wait_for_timeout(50)
   print(json.dumps([width,tag,*p.evaluate(scan,root)],ensure_ascii=False),flush=True)
  for width in map(int,sys.argv[1:] or [1366,390]):
   l=context(width);p=l.new_page();p.goto(url);p.wait_for_selector('#lg_login:not([hidden])');snap('login','#login');l.close()
   p=c.new_page();p.set_viewport_size(dict(width=width,height=844))
   p.on('pageerror',lambda e:err.append([t,e.name]))
   t='boot';p.goto(url);p.wait_for_function('window.__g?.GS?.me?.mk && window.__aclK && typeof go=="function"')
   p.wait_for_timeout(800)
   for t in p.eval_on_selector_all('#tabs [data-tab]','es=>es.map(e=>e.dataset.tab)')+['team']:
    if t=='team':p.eval_on_selector('#teamBtn','e=>e.click()')
    else:p.evaluate('t=>go(t)',t)
    root='#'+t if t in ('dash','entry','team') else 'body'
    snap(t,root)
    if t!='team' and p.eval_on_selector('#tabs [aria-selected=true]','e=>e.dataset.tab')!=t:err.append([t,'route'])
    if t not in tabs:continue
    sel=tabs[t]
    count=p.locator(sel).count()
    for i in range(count):
     if t=='hrm':p.evaluate('go("hrm")');p.wait_for_timeout(300)
     ok=p.evaluate('''([s,i])=>{let e=document.querySelectorAll(s)[i];if(!e||e.disabled)return false;e.click();return true}''',[sel,i])
     if not ok:err.append([t,i]);continue
     snap(t+'.'+str(i),root)
     if t=='pay':
      pp=p.locator('.pdtabs button:visible,[data-st=mode]:visible')
      for j in range(pp.count()):
       pp.nth(j).evaluate('e=>e.click()');snap(f'pay.{i}.{j}')
     if t=='sis' and p.locator('[data-srpt]:visible').count():
      p.eval_on_selector('[data-srlang=en]','e=>e.click()')
      for k in ['mon','rt','ch','pl','yr']:
       p.eval_on_selector('[data-srpt='+k+']','e=>e.click()');snap('sis.'+k)
    if t=='hrm':p.keyboard.press('Escape')
   p.close()
  b.close()
finally:
 srv.terminate();srv.wait()
print('errors',err,file=sys.stderr)
sys.exit(int(bool(err)))
