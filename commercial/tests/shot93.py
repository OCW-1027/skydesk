# 3.35.2: 24차 검수(S24-01 ~ 06) — 지연안 커퓨 결항 · 블록에서 연 비행 중 시작 · 기간 끝 잘림 안내 · 회전 묶음 투입 · 다운그레이드
# 표시 기간을 2026-12-09부터 3일로 고정(24차 재현값과 같은 자료)
import asyncio,json,os,re
from playwright.async_api import async_playwright
HERE=os.path.dirname(os.path.abspath(__file__))
URL=os.environ.get('SD_URL') or 'file://'+os.path.abspath(os.path.join(HERE,'..','dist','index.html'))
JS=r"""(async()=>{const F=__tw.f(),D=__tw.DB(),U=D.ui,o={};const sl=ms=>new Promise(r=>setTimeout(r,ms));
  U.start='2026-12-09';U.days=3;U.autoAsg=1;go('chart');F.refresh();await sl(300);
  const iss=(t,re)=>[...document.querySelectorAll('#issues li')].map(x=>x.textContent).filter(x=>x.includes(t)&&re.test(x));
  const T0=s=>Math.floor(Date.parse(s)/60000),undo=async()=>{document.getElementById('undo').click();await sl(120);};
  const apply=async(tid,s,e,k,blk)=>{F.openAog({tid,s,e,blk});await sl(60);const b=document.querySelector('#aogBox [data-aogap="'+k+'"]');if(!b){F.closeAog();return false;}b.click();await sl(160);return true;};
  /* S24-01 */
  {const s=T0('2026-12-10T06:00:00Z'),tid=D.tails.find(t=>F.aogTargets(t.id,s,s+480).xs.some(l=>l.fn==='TW206')).id,R=F.aogCalc(tid,s,s+480),d=R.P[1],r206=d.rows.find(x=>x.l.fn==='TW206');
   o.s1={cf:D.cfg.curfew.on,r206:r206?[r206.act,r206.why||'']:null,cc:d.sum.cc,c:d.sum.c,rec:R.P.findIndex(p=>p.rec)};
   const inst0=JSON.stringify(D.inst),b0=JSON.stringify(D.blocks),c0=iss(tid,/커퓨/).length;await apply(tid,s,s+480,'dly');
   o.s1.cfAfter=iss(tid,/커퓨/).length-c0;o.s1.cnlSet=d.rows.filter(x=>x.act==='cnl').every(x=>(D.inst[x.l.id]||{}).c===1);await undo();o.s1.undo=JSON.stringify(D.inst)===inst0&&JSON.stringify(D.blocks)===b0;}
  /* S24-01 전수: 기재 × 시작 3 × 8시간 — 지연안을 그린 뒤 그 기재의 커퓨 오류가 늘지 않음 */
  {let n=0,bad=[];for(const t of D.tails){for(const h of [6,14,22]){const s=T0('2026-12-09T00:00:00Z')+h*60,R=F.aogCalc(t.id,s,s+480);const p=R.P[1];if(!p.ok||!R.T.xs.length||!p.rows.length)continue;
      const c0=iss(t.id,/커퓨/).length;if(!(await apply(t.id,s,s+480,'dly')))continue;n++;const c1=iss(t.id,/커퓨/).length;if(c1>c0)bad.push([t.id,h,c1-c0]);await undo();}}
   o.s1all={n,bad:bad.slice(0,5),nb:bad.length};}
  /* S24-02 */
  {const day=T0('2026-12-09T00:00:00Z'),tid=D.tails.find(t=>F.aogTargets(t.id,day,day+1440).xs.some(l=>l.fn==='TW155')).id,A=F.aogTargets(tid,day,day+1440).xs.find(l=>l.fn==='TW155');o.s2={leg:!!A};
   if(A){const id='B'+(++D.seq);D.blocks.push({id,tail:tid,s:A.dep+30,e:A.dep+30+900,kind:'AOG',label:'AOG'});F.refresh();await sl(150);
     const R=F.aogCalc(tid,A.dep+30,A.dep+930);o.s2.fly=!!R.fly;const b0=JSON.stringify(D.blocks);await apply(tid,A.dep+30,A.dep+930,'cnl',id);
     const bb=D.blocks.find(b=>b.id===id);o.s2.bs=bb.s===A.arr;o.s2.ov=iss(tid,/AOG 블록/).length;await undo();o.s2.undo=JSON.stringify(D.blocks)===b0;
     D.blocks=D.blocks.filter(b=>b.id!==id);D.seq--;F.refresh();await sl(100);}}
  /* S24-03 */
  {const day=T0('2026-12-11T00:00:00Z'),tid=D.tails.find(t=>F.aogTargets(t.id,day,day+1440).xs.some(l=>l.fn==='TW532')).id,L=F.aogTargets(tid,day,day+1440).xs.find(l=>l.fn==='TW532');o.s3={leg:!!L};
   if(L){const R=F.aogCalc(tid,L.dep-10,L.dep+50);o.s3.cut=!!R.cut;F.openAog({tid:tid,s:L.dep-10,e:L.dep+50});await sl(60);o.s3.msg=document.getElementById('aogBox').innerText.includes('계산이 끊겼습니다');F.closeAog();}
   const s=T0('2026-12-09T06:00:00Z'),R2=F.aogCalc(tid,s,s+240);o.s3.normal=R2.cut;}
  /* S24-05 회전 묶음: 투입안에 회전 묶음이 있는 경우를 찾아 그려 보고, 받은 기재에 겹침 · 지점 불연속 · 지상시간 오류가 늘지 않음 */
  {let hit=null;for(const t of D.tails){for(let h=0;h<72&&!hit;h+=2){const s=T0('2026-12-09T00:00:00Z')+h*60,R=F.aogCalc(t.id,s,s+480),rr=R.P[0].rows.filter(x=>x.rot);if(rr.length)hit={tid:t.id,s,rr,R};}if(hit)break;}
   o.s5={found:!!hit};if(hit){const to=hit.rr[0].to,same=hit.rr.every(x=>x.to===to),ret=hit.rr[hit.rr.length-1].l.to===hit.rr[0].l.from,re=/겹침|불연속|지상/;const c0=iss(to,re).length;
     await apply(hit.tid,hit.s,hit.s+480,'swap');o.s5.ex=[hit.tid,to,hit.rr.map(x=>x.l.fn+' '+x.l.from+'-'+x.l.to)];o.s5.same=same;o.s5.ret=ret;o.s5.moved=hit.rr.every(x=>(D.inst[x.l.id]||{}).t===to);o.s5.err=iss(to,re).length-c0;await undo();}}
  /* S24-06 다운그레이드: 클래스 점검을 켜고 다운그레이드가 생기는 투입을 찾아, 표 값 = 그려 본 뒤 클래스 초과 점검 합 */
  {D.cfg.cabin.on=1;const sv=D.tails.filter(x=>x.type==='A332').map(x=>[x,x.cab.slice()]);sv.forEach(([x])=>{x.cab=[4,x.cab[1],x.cab[2]];});F.refresh();await sl(150);   // 모의 입력: A330-200 비즈니스 4석
   let hit=null;for(const t of D.tails){for(const h of [2,8,14,20]){const s=T0('2026-12-09T00:00:00Z')+h*60,R=F.aogCalc(t.id,s,s+480);if(R.P[0].ok&&R.P[0].sum.dg>0){hit={tid:t.id,s,R};break;}}if(hit)break;}
   o.s6={found:!!hit};if(hit){const P=hit.R.P[0];o.s6.dg=P.sum.dg;o.s6.pax=P.sum.pax===P.sum.cb+P.sum.db+P.sum.short+P.sum.dg;await apply(hit.tid,hit.s,hit.s+480,'swap');
     let ov=0;for(const x of P.rows.filter(x=>x.dg))for(const m of iss(x.to,/석 초과/))if(m.includes(x.l.fn)){const z=/(\d+)석 초과/.exec(m);if(z)ov+=+z[1];}o.s6.ov=ov;o.s6.ex=[hit.tid,P.rows.filter(x=>x.dg).map(x=>x.l.fn+'→'+x.to+' '+x.dg)];await undo();}
   sv.forEach(([x,c])=>{x.cab=c;});F.refresh();await sl(100);}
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
        s1=o['s1'];chk(s1['cf'] and s1['r206']==['cnl','curfew'] and s1['cc']>=1,'S24-01 지연안: TW206(FUK 23:00 출발)은 「결항(커퓨)」로 셈',s1)
        chk(s1['cfAfter']<=0,'S24-01 그려 본 뒤 해당 기재 커퓨 오류 없음',s1)
        chk(s1['cnlSet'] and s1['undo'],'S24-01 커퓨 결항 편은 결항으로 그려지고 되돌리기 한 번에 원래대로',s1)
        a=o['s1all'];chk(a['n']>20 and a['nb']==0,'S24-01 전수: 지연안을 그린 뒤 커퓨 오류가 늘지 않음',a)
        s2=o['s2'];chk(s2.get('leg') and s2.get('fly') and s2.get('bs') and s2.get('ov')==0 and s2.get('undo'),'S24-02 블록에서 연 비행 중 시작: 블록 시작 = 도착 시각, 겹침 오류 0, 되돌리기 복원',s2)
        s3=o['s3'];chk(s3.get('leg') and s3.get('cut') and s3.get('msg'),'S24-03 기간 끝에서 끊기면 안내',s3)
        chk(s3.get('normal') is False,'S24-03 끊기지 않으면 안내 없음',s3)
        s5=o['s5'];chk(s5.get('found') and s5.get('same') and s5.get('ret') and s5.get('moved') and s5.get('err',1)<=0,'S24-05 회전 묶음 투입: 한 기재에 왕복 · 받은 기재 오류 늘지 않음',s5)
        s6=o['s6'];chk(s6.get('found') and s6.get('pax') and s6.get('dg')==s6.get('ov'),'S24-06 다운그레이드(모의: A330-200 비즈니스 4석): 표 값 = 그려 본 뒤 클래스 초과 합 · 영향 승객에 포함',s6)
        chk(not E,'페이지 오류 없음',E[:3])
        print('PASS shot93' if not bad else 'FAIL',bad);await b.close()
# W461-11: 실패(FAIL 줄 · 예외)가 있으면 종료 코드 1
import builtins as _bi,sys as _sy
_FAILS=[];_P0=_bi.print
def _pr(*a,**k):
    if a and isinstance(a[0],str) and a[0].lstrip().startswith('FAIL'):_FAILS.append(a[0])
    _P0(*a,**k)
_bi.print=_pr
asyncio.run(main())
if _FAILS:_sy.exit(1)
