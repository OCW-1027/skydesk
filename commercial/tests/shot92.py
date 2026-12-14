# 3.35.0: 바 아래 시각 줄 · 결항 줄 · AOG 대응안(3안 계산 · 추천 · 그려 보기 · 되돌리기 · 비행 중 시작 · 블록 겹침 없음 · 휴대폰)
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
PREP="""window.__sleep=ms=>new Promise(r=>setTimeout(r,ms));"""
JS=r"""(async()=>{const F=__tw.f(),D=__tw.DB(),o={};go('chart');
  const set=(id,v)=>{const x=document.getElementById(id);x.checked=v;x.dispatchEvent(new Event('change'));};
  /* 1. 시각 줄 */
  set('tline',false);o.tl0=document.querySelectorAll('.tl').length;set('tline',true);o.tl1=document.querySelectorAll('.tl').length;
  let ov=0,first=0,rows=0;document.querySelectorAll('.row[data-tail]').forEach(r=>{const xs=[...r.querySelectorAll('.tl')];if(!xs.length)return;rows++;if(xs.some(e=>/\/\d{2}$/.test(e.textContent)))first++;
    const bx=xs.map(e=>{const a=e.getBoundingClientRect(),rg=document.createRange();rg.selectNodeContents(e);const t=rg.getBoundingClientRect();return [t.left,t.right];}).sort((a,b)=>a[0]-b[0]);for(let i=1;i<bx.length;i++)if(bx[i][0]<bx[i-1][1]-0.5)ov++;});
  o.tlRows=rows;o.tlFirst=first;o.tlOverlap=ov;o.rh=getComputedStyle(document.querySelector('.row[data-tail]')).height;
  /* 2. 결항 줄 */
  set('cnlRow',true);o.cr0=document.querySelectorAll('.row.cnlrow').length;
  const b0=document.querySelector('.row[data-tail] .bar[data-id]'),id=b0.dataset.id,tail=b0.closest('.row').dataset.tail;D.inst[id]=Object.assign(D.inst[id]||{},{c:1});F.refresh();
  o.cr1=document.querySelectorAll('.row.cnlrow').length;o.inCnl=[...document.querySelectorAll('.row.cnlrow .bar[data-id]')].some(e=>e.dataset.id===id);
  o.inTail=[...document.querySelectorAll('.row[data-tail="'+tail+'"] .bar[data-id]')].some(e=>e.dataset.id===id);
  set('cnlRow',false);o.offInTail=[...document.querySelectorAll('.row[data-tail="'+tail+'"] .bar[data-id]')].some(e=>e.dataset.id===id);
  D.inst[id].c=0;F.refresh();set('tline',false);
  /* 3. AOG — 투입이 되는 경우와 안 되는 경우를 찾음 */
  const day0=Math.floor(Date.now()/60000/1440)+1;let good=null,none=null;
  for(const t of D.tails){for(const h of [1,4,8,12]){const s=day0*1440+h*60,R=F.aogCalc(t.id,s,s+8*60);if(!R.T.xs.length)continue;const sw=R.P[0];
      if(!good&&sw.sum.sw>0)good={tid:t.id,s,R};if(!none&&sw.sum.sw===0)none={tid:t.id,s,R};}if(good&&none)break;}
  o.found=[!!good,!!none];
  if(good){const R=good.R;o.g={n:R.T.xs.length,st:R.T.st,ok:R.P.map(p=>p.ok),rec:R.P.findIndex(p=>p.rec),sum:R.P.map(p=>p.sum)};
    // 결항안 = 대상 편 전부 결항 · 결항 승객 = 예약 합
    o.g.cnlAll=R.P[2].rows.every(x=>x.act==='cnl')&&R.P[2].rows.length===R.T.xs.length;
    // 투입안: 투입 기재는 AOG 기재가 아니고 같은 기종 또는 대체 기종
    o.g.swapTo=R.P[0].rows.filter(x=>x.act==='swap').map(x=>[x.l.ty,D.tails.find(t=>t.id===x.to).type,x.to!==good.tid]);
    // 지연안: 첫 대상 편 출발 >= 복귀 시각
    const d0=R.P[1].rows[0];o.g.dly0=d0?(d0.l.dep+d0.d)>=good.s+8*60:null;
    // 추천은 성립하는 안 중 결항 승객이 가장 적은 안
    const okP=R.P.filter(p=>p.ok&&!p.over);o.g.recMin=R.P.find(p=>p.rec)?R.P.find(p=>p.rec).sum.cb===Math.min(...okP.map(p=>p.sum.cb)):okP.length===0;
    // 그려 보기 → 되돌리기
    const inst0=JSON.stringify(D.inst),blk0=D.blocks.length;F.openAog({tid:good.tid,s:good.s,e:good.s+8*60});await __sleep(200);
    const btn=document.querySelector('#aogBox [data-aogap="swap"]');o.g.btn=!!btn;btn.click();await __sleep(300);
    o.g.closed=document.getElementById('aogDlg').hidden;o.g.blk=D.blocks.length-blk0;o.g.aogBlk=D.blocks.some(b=>b.tail===good.tid&&b.kind==='AOG'&&b.s===good.s);
    const sw1=R.P[0].rows.filter(x=>x.act==='swap');o.g.moved=sw1.every(x=>(D.inst[x.l.id]||{}).t===x.to);const cn1=R.P[0].rows.filter(x=>x.act==='cnl');o.g.cnl=cn1.every(x=>(D.inst[x.l.id]||{}).c===1);
    document.getElementById('undo').click();await __sleep(300);o.g.undo=JSON.stringify(D.inst)===inst0&&D.blocks.length===blk0;}
  if(none){const p=none.R.P[0];o.n={ok:p.ok,rec:!!p.rec};F.openAog({tid:none.tid,s:none.s,e:none.s+8*60});await __sleep(200);o.n.btn=!!document.querySelector('#aogBox [data-aogap="swap"]');o.n.txt=document.querySelector('#aogBox .aogT tbody tr').innerText.includes('투입 가능한 기재 없음');F.closeAog();}
  /* 비행 중 시작 → 도착부터, 그려 본 뒤 AOG 블록 겹침 오류 없음(3안 모두) */
  {const lg=D.tails.map(t=>t.id);let hit=null;for(const tid of lg){for(let h=0;h<48&&!hit;h++){const s=day0*1440+h*60,R=F.aogCalc(tid,s,s+480);if(R.fly&&R.T.xs.length&&R.P.some(p=>p.ok))hit={tid,s,R};}if(hit)break;}
   o.fly=hit?{s0:hit.R.s0,s:hit.R.s,arr:hit.R.fly.arr,ok:hit.R.s===hit.R.fly.arr}:null;
   if(hit){const ks=hit.R.P.filter(p=>p.ok).map(p=>p.k);o.flyIss=[];for(const k of ks){F.openAog({tid:hit.tid,s:hit.s,e:hit.s+480});await __sleep(80);document.querySelector('#aogBox [data-aogap="'+k+'"]').click();await __sleep(150);
      o.flyIss.push([k,[...document.querySelectorAll('#issues li')].map(x=>x.textContent).filter(x=>x.includes(hit.tid)&&x.includes('AOG 블록')).length,D.blocks.some(b=>b.tail===hit.tid&&b.kind==='AOG'&&b.s===hit.R.s)]);document.getElementById('undo').click();await __sleep(150);}}}
  /* 지연 한도 */
  if(good){const R1=F.aogCalc(good.tid,good.s,good.s+8*60);o.lim=R1.P[1].sum.mx;}
  return o;})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        pg=await b.new_page(viewport={'width':1500,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.add_init_script(PREP);await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        o=await pg.evaluate(JS);print(json.dumps(o,ensure_ascii=False)[:900])
        chk(o['tl0']==0 and o['tl1']>0,'바 아래 시각: 끄면 없음 · 켜면 표시',[o['tl0'],o['tl1']])
        chk(o['tlFirst']==o['tlRows'] and o['tlRows']>0,'줄마다 날짜(/일) 표시(첫 시각에 자리가 없으면 다음 시각)',[o['tlFirst'],o['tlRows']])
        chk(o['tlOverlap']==0,'시각 글자가 서로 겹치지 않음',o['tlOverlap'])
        chk(o['rh']=='50px','시각 줄을 켜면 줄 높이 50px',o['rh'])
        chk(o['cr0']==0,'결항 편이 없으면 결항 줄 없음',o['cr0'])
        chk(o['cr1']>=1 and o['inCnl'] and not o['inTail'],'결항 편은 기종 묶음 끝 결항 줄로 이동',o)
        chk(o['offInTail'],'끄면 결항 편이 기재 줄 제자리',o['offInTail'])
        chk(o['found']==[True,True],'AOG 시험용 기재(투입 가능 · 불가) 찾음',o['found'])
        g=o.get('g') or {}
        chk(g.get('cnlAll'),'결항안 = 대상 편 전부 결항',g)
        chk(all(x[2] for x in g.get('swapTo',[])) and len(g.get('swapTo',[]))>0,'투입안: 다른 기재로 투입',g.get('swapTo'))
        chk(g.get('dly0') in (True,None),'지연안: 첫 편은 복귀 뒤 출발',g.get('dly0'))
        chk(g.get('recMin'),'추천 = 성립하는 안 중 결항 승객 최소',g)
        chk(g.get('btn') and g.get('closed'),'「바차트에 그려 보기」 누르면 창 닫힘',g)
        chk(g.get('blk')==1 and g.get('aogBlk'),'AOG 블록 함께 추가',g)
        chk(g.get('moved') and g.get('cnl'),'투입 편 기재 변경 · 투입 못 한 편 결항',g)
        chk(g.get('undo'),'되돌리기 한 번으로 모두 원래대로(블록 포함)',g)
        chk(o.get('fly') and o['fly']['ok'],'비행 중에 시작하면 그 편 도착부터 운항 불가',o.get('fly'))
        chk(o.get('flyIss') and all(x[1]==0 and x[2] for x in o['flyIss']),'그려 본 뒤 AOG 블록 겹침 오류 없음(성립하는 안 모두) · 블록은 도착부터',o.get('flyIss'))
        n=o.get('n') or {}
        chk(n.get('ok') is False and not n.get('rec') and not n.get('btn') and n.get('txt'),'투입 기재 없음 → 「투입 가능한 기재 없음」 · 추천 · 단추 없음',n)
        # 휴대폰
        m=await b.new_page(viewport={'width':390,'height':900});m.on('pageerror',lambda e:E.append(str(e)))
        await m.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await m.add_init_script('window.__SD_NOLOGIN__=true');await m.goto(URL,wait_until='domcontentloaded');await m.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        r=await m.evaluate("""(()=>{go('chart');const F=__tw.f(),D=__tw.DB(),s=(Math.floor(Date.now()/60000/1440)+1)*1440+60;let t=D.tails.find(x=>F.aogCalc(x.id,s,s+480).T.xs.length);F.openAog({tid:t.id,s,e:s+480});const bx=document.getElementById('aogBox');return {sw:bx.scrollWidth,cw:bx.clientWidth,dw:document.documentElement.scrollWidth,iw:innerWidth};})()""")
        chk(r['sw']<=r['cw']+1 and r['dw']<=r['iw'],'휴대폰 390px: AOG 대응안 가로 스크롤 없음',r)
        await m.screenshot(path='/tmp/aog92m.png')
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot92' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
