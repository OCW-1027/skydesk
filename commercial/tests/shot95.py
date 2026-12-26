# 3.35.4: GPT 25차(S25-01 ~ 03)
# S25-01(조정) 원래 계획도 커퓨인 편을 미뤄도 커퓨면 「원래 계획도 커퓨」 표시(결항으로 새로 세지 않음) · 원래 밖 → 미룬 시각 커퓨면 결항(커퓨) · 원래 커퓨 → 미룬 시각 밖이면 지연만
# S25-02 회전 묶음은 모든 편이 같은 기종 또는 각 편의 대체 기종일 때만(B77W · NB 혼합 왕복에 A332만 → 묶음 투입 0) · 실제 자료 투입안 전수에서 기종 조건 위반 0
# S25-03 UTC 06:75(분 범위 밖) → 칸 빨강 · 안내 · 그려 보기 막음 · 직전 결과 유지, 05:45로 수정하면 다시 계산
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
JS=r"""(async()=>{const F=__tw.f(),D=__tw.DB(),U=D.ui,o={};const sl=ms=>new Promise(r=>setTimeout(r,ms));
  U.start='2026-12-09';U.days=3;go('chart');F.refresh();await sl(200);
  const d0=Math.floor(Date.parse('2026-12-09T00:00:00Z')/60000),T8500=D.tails.find(t=>t.id==='HL8500');
  /* S25-01 — NRT 커퓨 현지 11:00 ~ 13:25(모의) */
  const cfg0=JSON.stringify(D.cfg.curfew);D.cfg.curfew.on=1;D.cfg.curfew.list.NRT=[660,805];
  const leg=(id,arrZ)=>({id,fn:id,from:'ICN',to:'NRT',dep:arrZ-140,arr:arrZ,dep0:arrZ-140,ty:'A333',date:'2026-12-09'});
  const run=(arrZ)=>{const l=leg('X'+arrZ,d0+arrZ);return F.aogDelay({t:T8500,st:'ICN',xs:[l],after:[]},l.dep-60,l.dep+60).out.map(x=>[x.act,x.why||'',x.d||0,x.cfPre||0]);};
  o.s1={pre:run(150),nw:run(90),out:run(240)};   // 02:30Z = 11:30 LT · 01:30Z = 10:30 LT · 04:00Z = 13:00 LT
  D.cfg.curfew=JSON.parse(cfg0);
  /* S25-02 — 모의 왕복 ICN–NRT(B77W) · NRT–ICN(NB) */
  {const A=D.tails.find(t=>t.type==='A332'),m=(id,f,t,dep,ty)=>({id,fn:id,from:f,to:t,dep,arr:dep+150,dep0:dep,ty,date:'2026-12-09'});
   const xs=[m('Y1','ICN','NRT',d0+2*1440+600,'B77W'),m('Y2','NRT','ICN',d0+2*1440+840,'NB')];
   o.s2={ok1:F.aogTyOk(A,xs[0]),ok2:F.aogTyOk(A,xs[1])};const out=F.aogSwap({t:T8500,st:'ICN',xs,after:[]},'HL8500',xs[0].dep-60,xs[1].arr);
   o.s2.rows=out.map(x=>[x.l.fn,x.act,x.to||'',x.to?(D.tails.find(t=>t.id===x.to)||{}).type:'']);o.s2.viol=out.filter(x=>x.act==='swap'&&!F.aogTyOk(D.tails.find(t=>t.id===x.to),x.l)).length;}
  /* S25-02 실제 자료 전수 — 투입된 모든 편이 기종 조건을 지킴, 같은 기종 회전 묶음은 그대로 */
  {let n=0,v=0,rot=0;for(const t of D.tails)for(const h of [3,10,17,30,44])for(const H of [4,8,16]){const s=d0+h*60,R=F.aogCalc(t.id,s,s+H*60);for(const x of R.P[0].rows){if(x.act!=='swap')continue;n++;if(x.rot)rot++;if(!F.aogTyOk(D.tails.find(z=>z.id===x.to),x.l))v++;}}
   const R=F.aogCalc('HL8770',d0,d0+1440);o.s2all={n,v,rot};}
  /* S25-03 */
  {const s=d0+6*60;const tid=D.tails.find(t=>[s,s-15].every(z=>F.aogTargets(t.id,z,z+480).xs.length)).id;
   F.openAog({tid,s,e:s+480});await sl(80);const A=F.AOGS(),s0=A.s,tm=document.getElementById('aogTm');
   tm.value='06:75';tm.dispatchEvent(new Event('change',{bubbles:true}));await sl(120);
   const er=document.getElementById('aogErr'),bt=[...document.querySelectorAll('#aogBox [data-aogap]')];
   o.s3={bad:tm.classList.contains('bad'),err:!!er&&!er.hidden&&/00:00/.test(er.textContent),dis:bt.length>0&&bt.every(b=>b.disabled),keep:A.s===s0,val:tm.value};
   const t2=document.getElementById('aogTm');t2.value='05:45';t2.dispatchEvent(new Event('change',{bubbles:true}));await sl(150);
   const er2=document.getElementById('aogErr'),bt2=[...document.querySelectorAll('#aogBox [data-aogap]')];o.s3.fix={s:A.s-s0,err:!er2||er2.hidden,en:bt2.length>0&&bt2.every(b=>!b.disabled),bad:document.getElementById('aogTm').classList.contains('bad')};
   const h=document.getElementById('aogHrs');h.value='0';h.dispatchEvent(new Event('change',{bubbles:true}));await sl(120);o.s3.hrs=document.getElementById('aogHrs').classList.contains('bad')&&!document.getElementById('aogErr').hidden;F.closeAog();}
  return o;})()"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();E=[];bad=[]
        def chk(c,m,x=None):
            print(('ok   ' if c else 'FAIL ')+m+('' if c or x is None else ' '+json.dumps(x,ensure_ascii=False)))
            if not c:bad.append(m)
        pg=await b.new_page(viewport={'width':1500,'height':1000});pg.on('pageerror',lambda e:E.append(str(e)))
        from _shot_fixture import freeze
        await freeze(pg)
        await pg.route(re.compile(r'https://fonts\.(googleapis|gstatic)\.com/.*'),lambda r:r.abort())
        await pg.add_init_script('window.__SD_NOLOGIN__=true');await pg.goto(URL,wait_until='domcontentloaded');await pg.wait_for_function("window.__tw&&typeof DB!=='undefined'&&!!DB&&Array.isArray(DB.tails)",timeout=180000)
        o=await pg.evaluate(JS);print(json.dumps(o,ensure_ascii=False)[:1200])
        s=o['s1'];chk(s['pre']==[['dly','',60,1]],'S25-01 원래 11:30 LT(커퓨) → 12:30(커퓨): 지연 · 「원래 계획도 커퓨」 표시',s)
        chk(s['nw']==[['cnl','curfew',0,0]],'S25-01 원래 10:30(밖) → 11:30(커퓨): 결항(커퓨)',s)
        chk(s['out']==[['dly','',60,0]],'S25-01 원래 13:00(커퓨) → 14:00(밖): 지연만',s)
        t=o['s2'];chk(t['ok1'] and not t['ok2'],'S25-02 시험 조건: A332는 B77W 대체 기종 · NB는 아님',t)
        chk(t['viol']==0 and not any(r[1]=='swap' and r[0]=='Y2' and r[3]=='A332' for r in t['rows']),'S25-02 혼합 왕복을 A332에 묶음 투입하지 않음',t)
        a=o['s2all'];chk(a['n']>100 and a['v']==0 and a['rot']>0,'S25-02 실제 자료 투입안 전수: 기종 조건 위반 0 · 회전 묶음 유지',a)
        r=o['s3'];chk(r['bad'] and r['err'] and r['dis'] and r['keep'],'S25-03 06:75 → 칸 빨강 · 안내 · 그려 보기 막음 · 직전 결과 유지',r)
        chk(r['fix']['s']==-15 and r['fix']['err'] and r['fix']['en'] and not r['fix']['bad'],'S25-03 05:45로 수정하면 다시 계산 · 안내 사라짐',r)
        chk(r['hrs'],'S25-03 복귀까지 0시간도 거부',r)
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot95' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
