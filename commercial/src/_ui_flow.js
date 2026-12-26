/* ═════════ 3.184.0 시연 회사의 운항 실적 — 날짜와 시각에 맞춰 흐름(사장님 12/25 「실제처럼 돌아가는 시연」) ═════════
   · 가상 항공사 사이트(SD_CO)에서만. 편마다 늘 같은 값이 나오도록 편 번호 · 날짜로 계산하고 어디에도 저장하지 않음
   · 직접 입력한 실제 시각(opx)이 먼저. 그 값으로 같은 기재의 다음 편까지 다시 계산(앞 편이 늦으면 다음 편도 늦음)
   · 결항 · 회항은 만들지 않음(시연하는 사람이 바차트에서 직접). 지금 시각 이후의 일은 예상으로만 보임 */
const FLO_ON=typeof SD_CO!=='undefined'&&!!SD_CO&&!window.SD_DEMO,FLO={v:-1,b:{},k:'',r:{}};
const floTurn=l=>{const C=DB.cfg.turn||{},t=l.tail&&tailById(l.tail);return Math.round((t&&isWide(t.type)?(C.w||60):isDom(l)?(C.nd||30):(C.ni||45)));};
/* 편 하나의 자체 지연(분)과 IATA 원인 코드 — 약 85%는 정시 안쪽, 가끔 길게 */
function floOwn(l){const h=k=>trH(k+'flo'+l.id),r=h('a'),pick=(a,k)=>a[Math.min(a.length-1,Math.floor(h(k)*a.length))],hr=Math.floor(l.dep/240),wx=trH('wx'+l.from+hr);
  if(wx<.012)return {d:Math.round(18+h('w')*40),c:['SDJ','HKD','PRG','SEA'].includes(l.from)&&/-(12|01|02)-/.test(l.date)?'75':'71'};
  if(r<.84)return {d:Math.round(-5+h('b')*9),c:''};if(r<.925)return {d:Math.round(5+h('b')*9),c:pick(['15','32','35','81'],'d')};
  if(r<.982)return {d:Math.round(15+h('b')*22),c:pick(['81','81','89','15','33','18','34','72'],'d')};
  return {d:Math.round(42+h('b')*65),c:pick(['41','41','46','72','81'],'d')};}
/* 7일 묶음: 사흘 전부터 기재별로 이어 계산해 그 주 편만 남김 */
function floBlk(k){if(FLO.v!==dbVer()){FLO.v=dbVer();FLO.b={};}if(FLO.b[k])return FLO.b[k];const a=k*7,out={},by={},G=genLegs((a-3)*1440,(a+9)*1440);
  G.forEach(l=>{l.rt=l.tail||'';});dryInst(()=>autoAssign(G));   /* 바차트에서 아직 열지 않은 날은 기재가 비어 있음 → 여기서만 임시로 배정해 이어 계산(저장하지 않음) */
  for(const l of G){const m=opxRec(l.id),t=l.tail&&l.tail!=='TRAY'?l.tail:'',n=dnum(l.date),keep=n>=a&&n<a+7;
    if(l.cnl||(m&&m.st==='CNL')){if(keep&&!l.cnl)out[l.id]={l,st:'C'};continue;}
    const w=floOwn(l),pv=t&&by[t],need=pv&&pv.to===l.from?pv.ata+floTurn(l):-1e9;let dep=l.dep+w.d,c=w.d>=5?[[w.c,w.d]]:[];
    if(need>dep){dep=need;const d=dep-l.dep;c=d>=5?[['93',d]]:[];}
    if(m&&m.atd!=null){dep=m.atd;c=[];}
    const dl=dep-l.dep,h=trH('blk'+l.id);let ata=dep+(l.arr-l.dep)+Math.round((h-.55)*(l.arr-l.dep>300?22:11))-(dl>20?Math.min(8,Math.round((l.arr-l.dep)*.04)):0);
    if(m&&m.ata!=null&&m.ata>dep)ata=m.ata;if(t)by[t]={to:l.to,ata};if(keep)out[l.id]={l,atd:dep,ata,c};}
  return FLO.b[k]=out;}
const floOf=l=>floBlk(Math.floor(dnum(l.date)/7))[l.id]||null,floNow=()=>Math.floor(Date.now()/60000);
/* 지금까지 일어난 일만(지난 편 실적 자리 — 정시율 · 지점 보고 · 경영 화면이 함께 씀) */
function floAuto(l){const x=floOf(l),now=floNow();if(!x)return null;if(x.st)return null;if(x.atd>now)return null;return {atd:x.atd,ata:x.ata<=now?x.ata:null,st:''};}
/* 지연 원인: 떠난 지 3시간이 지난 편은 이미 입력된 것으로 보임(그 안의 편은 「미입력」이라 직접 넣어 볼 수 있음) */
const sopOf=l=>{const r=stRec('sop',l.id);if(r||!FLO_ON||(DB.sop[l.id]&&DB.sop[l.id].del))return r;const x=floOf(l);return x&&x.c&&x.c.length&&x.atd<floNow()-180?{dc:x.c,rm:'',flo:1}:null;};
/* 바차트 · 지점 현황 · 홈이 읽는 실시간 기록 */
function floRecs(){if(lvCfg().src==='off')return {};const now=floNow(),t=dnum(today()),U=u(),s=dnum(U.start),k=[dbVer(),now,s,U.days].join('|');if(FLO.k===k)return FLO.r;
  const D=new Set([t-2,t-1,t,t+1]);for(let d=Math.max(s-1,t-60);d<=Math.min(s+U.days,t+1);d++)D.add(d);const R={},K=new Set([...D].map(d=>Math.floor(d/7)));
  for(const b of K){const B=floBlk(b);for(const id in B){const x=B[id],l=x.l;if(!D.has(dnum(l.date)))continue;const o={id,src:tL('시연 실적','Demo actuals'),std:l.dep0,sta:l.arr0,atd:null,etd:null,ata:null,eta:null,acD:0,acA:0,reg:l.rt&&l.rt!=='TRAY'?l.rt:'',gate:String(l.from==='ICN'?101+Math.floor(trH('gt'+l.id)*32):1+Math.floor(trH('gt'+l.id)*12)),st:'',stD:'',stA:''};
    if(x.st){o.st=o.stD='CNL';R[id]=o;continue;}if(now<l.dep-180)continue;const dl=x.atd-l.dep;
    if(x.atd<=now){o.atd=x.atd;o.stD=o.st='DEP';if(x.ata<=now){o.ata=x.ata;o.stA=o.st='ARR';}else o.eta=x.ata;}
    else{if(dl>=5){o.etd=x.atd;o.eta=x.ata;}o.stD=o.st=x.atd-now<=10?'GCL':x.atd-now<=35?'BRD':dl>=otpMin()?'DLY':'';}
    R[id]=o;}}
  FLO.k=k;return FLO.r=R;}
if(FLO_ON)Object.defineProperty(LV,'recs',{get:floRecs,set(){},enumerable:true,configurable:true});
function floRefresh(){LV.raw=[];LV.rows=[];LV.upd=Date.now();LV.msg=tL('가상 항공사의 시연용 실적입니다. 스케줄과 지금 시각으로 계산하며 저장하지 않습니다. 직접 입력한 시각이 있으면 그 값을 먼저 사용합니다','Demo actuals for a fictional airline, calculated from the schedule and the current time. Nothing is stored. Times you enter yourself come first');
  lvStatus();try{refresh();}catch(e){}if(curTab==='live')lvRender();if(!$('pTodo').hidden)renderTodo();else todoSoon();}
