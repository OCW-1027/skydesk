/* ══════════ 운항 · 승무원 스케줄 3.48.0 — 월간 편성(바차트 → 페어링 → 승무원 → 자동 배정 → 확정) · 편성 필요(바차트 변경) ══════════
   계산은 브라우저(CREWA · CREWR), 저장은 서버가 다시 점검(crew/pairs · plan · month · alerts).
   Cloudflare D1 아끼기: 범위(기지) 칩 기본 = 가장 작은 기지, 저장 전마다 예상 저장 행 수 · 오늘 남은 한도를 보여 주고, 묶음은 마지막 묶음에서만 화면 갱신 신호(bump) */
/* W546-04: 충원율 표시 — 빈 자리가 있으면 100.0%로 올려 보이지 않게(소수 첫째 자리 내림 · 최대 99.9%) */
function cwPct(open,tot){if(!tot)return '—';if(!open)return '100%';return (Math.min(999,Math.floor(Math.max(0,tot-open)*1000/tot))/10).toFixed(1)+'%';}   /* W547-05: 정수로 계산(2/10 → 20.0%) */
const CW_BASES=['SEL','PUS','TAE','CJJ','KWJ'],CW_BNM={SEL:'서울(인천 · 김포)',PUS:'부산',TAE:'대구',CJJ:'청주',KWJ:'광주'},CW_FLT={NB:'B737',A330:'A330',B777:'B777'},CW_TY={NB:['B738','B38M'],A330:['A332','A333','A339'],B777:['B77W']};
const cwN=n=>Number(n||0).toLocaleString();
const cwRefT=p=>(p.legs&&p.legs[0]&&p.legs[0].dep)||p.s;   /* 근무의 기준 시각: 첫 구간 출발(구간 없으면 출근) — 서버 CR_REF와 같음 */
/* 바차트(PDC) 편 → 엔진 입력. genLegs는 분 단위 */
function cwBcLegs(lo,hi){if(typeof genLegs!=='function'||!DB||!DB.pats)return null;const L=genLegs(Math.floor(lo/6e4),Math.ceil(hi/6e4));
  return L.map(l=>{const t=l.tail&&l.tail!=='TRAY'&&tailById(l.tail);return {k:l.id,fn:l.fn,from:l.from,to:l.to,dep:l.dep*6e4,arr:l.arr*6e4,ty:t?t.type:l.ty,kind:l.kind||'S',fp:l.fp||'',fcc:l.fcc?1:0,cnl:l.cnl?1:0,seats:seatsOf(l),dom:isKR(l.from)&&isKR(l.to)?1:0};});}
function cwBcTz(at){const o={};for(const c in DB.stn)o[c]=sOff(c,Math.floor(at/6e4))/60;return o;}
async function cwPaged(path){const out=[];let after='';for(let i=0;i<60;i++){const r=await gApi('GET',`${path}${path.includes('?')?'&':'?'}after=${encodeURIComponent(after)}`);if(!r.ok)return {err:r.err||'불러오지 못했습니다.'};out.push(...r.rows);after=r.next;if(!after)break;}return {rows:out};}
const cwAuto=()=>(CW.cfg&&CW.cfg.set&&CW.cfg.set.auto)||{};   /* 3.52.1 회사 편성 규정(규정 값 설정) — 자동 편성 · 시연 · 편성 필요에 씀 */
const cwBaseOf=b=>{for(const k of CW_BASES)if(CREWA.DEF.bases[k].includes(b)||k===b)return k;return b;};
const cwMoRange=()=>{const lo=CW.moYm,hi=cwMonth(lo,1);return [lo,hi];};
const cwDmRange=()=>{const lo=CW.dmYm||(CW.dmYm=CW.moYm||cwMonth(cwNow(),1));return [lo,cwMonth(lo,1)];};   /* W522-01: 시연 달은 월간 편성 달과 따로 */
const cwCfgSig=()=>JSON.stringify(cwAuto());
/* W522-03: 계산 · 등록 전에 서버의 최신 규정 값을 다시 읽음 — 다른 탭 · 다른 사람이 바꿨으면 미리 보기를 버림 */
async function cwCfgSync(){const c=await gApi('GET','crew/cfg');if(!c.ok)return false;const a=cwCfgSig();CW.cfg=c;if(a!==cwCfgSig()){CW.moGen=null;CW.moOut=null;CW.dm=null;CW.cfE=null;return true;}return false;}
const cwWc=()=>(CW.moI&&CW.moI.wc)||{duty:5,pair:3,person:7,alert:3};
function cwBudgetTxt(rows){const B=(CW.moI||{}).budget;if(!B)return '';const left=B.cap-B.used,over=rows>left;return `<span class="cwbud${over?' over':''}">예상 저장 약 ${cwN(rows)}행 · 오늘 남은 한도 ${cwN(Math.max(0,left))}행${over?' — 한도를 넘습니다. 범위를 줄여 주세요.':''}</span>`;}

/* ── 불러오기 ── */
async function cwMoLoad(k){if(!CW.moYm)CW.moYm=cwMonth(cwNow(),1);if(!CW.moScope)CW.moScope='KWJ';const [lo]=cwMoRange();
  const [m,pl]=await Promise.all([gApi('GET',`crew/month?ym=${cwIso(lo).slice(0,7)}`),gApi('GET','crew/pool'),cwCfgSync()]);   /* W522-03: 화면을 열 때도 최신 규정 값 */if(k!==CW.seq)return;CW.moI=m.ok?m:null;CW.err=m.ok?null:m.err;CW.moPool=pl.ok?pl.rows:null;CW.moPoolErr=pl.ok?'':(pl.err||'명부를 불러오지 못했습니다.');}   /* W542-10: 명부 조회 실패는 0명이 아님 — null로 두고 추가 · 정리를 막음 */
/* ── ① 페어링 미리 보기: 바차트 한 달(앞뒤 여유 포함) 전체로 만든 뒤 범위로 거름. 이미 서버에 있는 구간이 하나라도 든 로테이션은 건너뜀(바뀐 것은 편성 필요에서) ── */
async function cwMoGen(){await cwCfgSync();const [lo,hi]=cwMoRange(),L=cwBcLegs(lo-9*cwDy,hi+8*cwDy);if(!L){noticeMsg('바차트 자료를 불러오지 못했습니다. 바차트 화면을 한 번 연 뒤 다시 눌러 주세요.',1);return;}
  CW.moBusy='바차트 편을 읽는 중…';cwDraw();const S=await cwPaged(`crew/pairs?lite=1&from=${lo-9*cwDy}&to=${hi+8*cwDy}`);if(S.err){CW.moBusy='';noticeMsg(S.err,1);cwDraw();return;}
  const cov=new Set(S.rows.flatMap(p=>(p.legs||[]).filter(l=>l.k&&!l.dh).map(l=>l.k)));CW.moBusy='페어링을 만드는 중…';cwDraw();await new Promise(r=>setTimeout(r,30));
  const t0=Date.now(),tz=cwBcTz(lo),R=CREWA.pairGen(L,cwAuto(),{from:lo,to:hi,tz}),inS=r=>CW.moScope==='ALL'||r.base===CW.moScope;
  /* W480-06: 로테이션 근무가 모두 있으면 건너뜀, 일부만 있으면(등록 중단) 빠진 근무만 이어서 등록, 다른 페어링이 그 편을 이미 가졌으면 건너뜀 */
  const have=new Set(S.rows.filter(p=>p.rot).map(p=>p.rot+'|'+p.code)),sel=R.filter(inS),fresh=[],resume=[];let part=0;
  const skip=[];for(const r of sel){if(r.bad||r.chk){skip.push(r);continue;}   /* W480-13 · 14: 규정을 넘거나 기지와 이어지지 않는 로테이션은 등록 · 필요 인원 · 자동 배정에서 뺌 */const H=r.duties.filter(d=>have.has(r.code+'|'+d.code));if(H.length===r.duties.length)continue;if(H.length){const miss=r.duties.filter(d=>!have.has(r.code+'|'+d.code));if(miss.some(d=>d.legs.some(l=>!l.dh&&cov.has(l.k)))){part++;continue;}resume.push(Object.assign({},r,{duties:miss}));continue;}if(r.duties.some(d=>d.legs.some(l=>!l.dh&&cov.has(l.k)))){part++;continue;}fresh.push(r);}
  const SB=CREWA.standbyGen(sel.filter(r=>!r.bad&&!r.chk),cwAuto(),{from:lo,to:hi}),   /* W482-07: 편성할 수 없는 로테이션 때문에 대기 근무를 만들지 않음 */sbIn=new Set(S.rows.filter(p=>p.kind==='hsb').map(p=>p.code));
  const sbF=SB.filter(r=>!sbIn.has(r.code)),rows=fresh.concat(resume,sbF).flatMap(cwRowsOf);
  CW.moGen={lo,scope:CW.moScope,sig:cwCfgSig(),R,sel,fresh,resume,part,skip,SB:sbF,rows,ms:Date.now()-t0,legs:L.filter(l=>l.dep>=lo&&l.dep<hi),sz:CREWA.sizing(sel.filter(r=>!r.bad&&!r.chk),cwAuto(),{from:lo,to:hi})};CW.moBusy='';cwDraw();}
const cwRowsOf=R=>R.duties.map(d=>({code:d.code,rot:R.code,kind:d.kind,s:d.s,e:d.e,legs:d.legs,comp:d.comp,restCls:d.restCls,ccExtra:d.ccExtra,acType:d.acType,base:R.base,need:R.need,rk:R.rk,cat:R.cat,src:'bc',posn:R.pos?(R.pos.kind+'>'+R.pos.to):R.posOut?('out:'+R.posOut.kind+'<'+R.posOut.from):''}));
async function cwMoPut(){const G=CW.moGen;if(!G||!G.rows.length)return;if(G.lo!==cwMoRange()[0]||G.scope!==CW.moScope){CW.moGen=null;noticeMsg('미리 보기의 달 · 기지가 지금 화면과 다릅니다. ① 미리 보기를 다시 해 주세요.',1);cwDraw();return;}   /* W522-01 */
  await cwCfgSync();if(G.sig!==cwCfgSig()){CW.moGen=null;noticeMsg('그 사이 규정 값이 바뀌었습니다. ① 미리 보기를 다시 해 주세요.',1);cwDraw();return;}   /* W522-03 */
 const n=G.rows.length,w=cwWc();if(!await ask(`페어링 ${cwN(n)}줄을 서버에 등록하시겠습니까?\n(예상 저장 약 ${cwN(n*w.pair)}행 — Cloudflare 무료 사용량에 포함됩니다)`))return;
  if(await cwCfgSync()||G.sig!==cwCfgSig()){CW.moGen=null;noticeMsg('확인하는 사이 규정 값이 바뀌었습니다. ① 미리 보기를 다시 해 주세요.',1);cwDraw();return;}   /* W524-03: 확인 창 뒤에도 다시 */
  /* W480-06: 한 로테이션의 근무는 한 요청에 같이(중간에 끊겨도 로테이션이 반쪽으로 남지 않게) */
  const B=[];let cur=[];for(let i=0;i<n;){let j=i;while(j<n&&G.rows[j].rot===G.rows[i].rot)j++;const g=G.rows.slice(i,j);if(cur.length&&cur.length+g.length>250){B.push(cur);cur=[];}cur=cur.concat(g);i=j;}if(cur.length)B.push(cur);
  let done=0;for(let bi=0;bi<B.length;bi++){CW.moBusy=`페어링 등록 중… ${cwN(done)} / ${cwN(n)}`;cwDraw();const part=B[bi],r=await gApi('POST','crew/pairs',{rows:part,more:bi<B.length-1?1:0,cfgSig:G.sig});
    if(!r.ok){CW.moBusy='';noticeMsg(`${cwN(done)}줄까지 등록했습니다. ${r.err||'나머지를 등록하지 못했습니다.'}${r.bad?' — '+r.bad.slice(0,2).map(x=>x[1]).join(' / '):''}`,1);break;}done+=part.length;}
  CW.moBusy='';CW.moGen=null;if(done===n){const ym=cwIso(G.lo).slice(0,7);for(const b of (G.scope==='ALL'?CW_BASES:[G.scope]))await gApi('POST','crew/month',{ym,scope:b});noticeMsg(`페어링 ${cwN(n)}줄을 등록했습니다.`);}cwLoad();}   /* W482-02: 등록을 마친 달 · 기지를 기록 — 편성 필요는 이 범위만 비교 */
/* ── ② 승무원: 필요 인원 대 명부(실제 + 가상) ── */
function cwMoNeed(){const G=CW.moGen;if(!G)return null;const have={},pool={};(CW.moPool||[]).forEach(x=>{const t=jpS(x.types),fl=x.job==='fc'?(Object.keys(CW_TY).find(f=>CW_TY[f].some(y=>t.includes(y)))||''):'*',k=cwBaseOf(x.base)+'|'+fl+'|'+x.rank;have[k]=(have[k]||0)+x.n;if(x.pool)pool[k]=(pool[k]||0)+x.n;});
  return G.sz.map(g=>{const k=g.base+'|'+g.fleet+'|'+g.pos,h=have[k]||0,pv=pool[k]||0;return Object.assign({},g,{have:h,pool:pv,trim:Math.max(0,Math.min(h-g.need,pv))});});}
/* 3.106.0 명부 맞추기(사장님 12/18): 필요 인원보다 남는 묶음의 가상 승무원(앞으로 근무 없는 사람)을 정리하고 모자란 묶음은 가상 승무원으로 채움 — 실제 직원은 건드리지 않음 */
const cwPoolOk=()=>{if(CW.moPool)return true;noticeMsg(`명부를 불러오지 못해 인원을 비교할 수 없습니다. ${CW.moPoolErr||''} 화면을 다시 열어 주세요.`,1);return false;};
async function cwMoMatch(){if(!cwPoolOk())return;const N=cwMoNeed();if(!N)return;const T=N.filter(g=>g.trim>0),tn=T.reduce((s,g)=>s+g.trim,0),fn=N.reduce((s,g)=>s+Math.max(0,g.need-g.have),0);if(!tn&&!fn){noticeMsg('명부가 필요 인원과 맞습니다.');return;}
  if(!await ask(`명부를 필요 인원에 맞추시겠습니까?\n· 남는 묶음의 가상 승무원 ${cwN(tn)}명 정리(앞으로 근무가 없는 사람만 · 실제 직원은 그대로)\n· 모자란 묶음에 가상 승무원 ${cwN(fn)}명 추가`))return;
  CW.moOut=null;   /* W542-04: 명부가 바뀌면 앞서 계산한 ③ 자동 배정 결과는 쓰지 않음(일부만 바뀌어도) */
  let done=0,fail='';if(tn){const Q=T.map(g=>({job:g.job,rank:g.pos,bases:g.base==='SEL'?['ICN','GMP','SEL']:[g.base],types:g.job==='fc'?CW_TY[g.fleet]||[]:[],n:g.trim}));for(let i=0;i<60;i++){const Q2=Q.filter(q=>q.n>0);if(!Q2.length)break;CW.moBusy=`남는 가상 승무원 정리 중… ${cwN(done)} / ${cwN(tn)}`;cwDraw();
      const r=await gApi('POST','crew/pool/trim',{rows:Q2.map(q=>Object.assign({},q,{n:Math.min(q.n,400)}))});   /* W542-05: 한 묶음 400명까지 — 넘으면 여러 번에 나눠 */
      if(!r.ok){fail=r.err||'정리하지 못했습니다.';break;}done+=r.n;if(!r.n)break;(r.got||[]).forEach((g,j)=>{Q2[j].n=Math.max(0,Q2[j].n-g);});}}
  CW.moBusy='';const pl=await gApi('GET','crew/pool');CW.moPool=pl.ok?pl.rows:null;CW.moPoolErr=pl.ok?'':(pl.err||'');CW.people=null;
  if(fail){noticeMsg(`가상 승무원 ${cwN(done)}명까지 정리하고 멈췄습니다. ${fail} 남은 인원은 ② 표에서 확인하고 다시 눌러 주세요.`,1);cwDraw();return;}
  if(fn&&CW.moPool){await cwMoFill(1);}else{noticeMsg(`남는 가상 승무원 ${cwN(done)}명을 정리했습니다. ③ 자동 배정을 다시 계산해 주세요.`);cwLoad();}}
const jpS=s=>{try{return typeof s==='string'?JSON.parse(s||'[]'):(s||[]);}catch(e){return [];}};
async function cwMoFill(noAsk){if(!cwPoolOk())return;const N=cwMoNeed();if(!N)return;const spec=N.filter(g=>g.need>g.have).map(g=>({job:g.job,rank:g.pos,base:g.base==='SEL'?'ICN':g.base,types:g.job==='fc'?CW_TY[g.fleet]:[],n:g.need-g.have}));const tot=spec.reduce((s,x)=>s+x.n,0);if(!tot){noticeMsg('모자란 인원이 없습니다.');return;}
  if(!noAsk&&!await ask(`가상 승무원 ${cwN(tot)}명을 만드시겠습니까?\n(로그인 없는 시연용 명부 · 예상 저장 약 ${cwN(tot*cwWc().person)}행)`))return;const Q=[];for(const x of spec)for(let n=x.n;n>0;n-=300)Q.push(Object.assign({},x,{n:Math.min(300,n)}));
  CW.moOut=null;let done=0;for(let i=0;i<Q.length;i++){CW.moBusy=`가상 승무원 만드는 중… ${cwN(done)} / ${cwN(tot)}`;cwDraw();const r=await gApi('POST','crew/pool',{rows:[Q[i]],more:i<Q.length-1?1:0});if(!r.ok){noticeMsg(`${cwN(done)}명까지 만들었습니다. ${r.err||''}`,1);break;}done+=r.n;}
  CW.moBusy='';CW.people=null;cwLoad();}
async function cwMoPoolDel(){if(!await ask('가상 승무원 명부를 모두 지우시겠습니까?\n그 사람들의 근무 · 배정도 함께 지워집니다(실제 직원은 그대로). 400명씩 지웁니다.'))return;let n=0;CW.moOut=null;
  for(let i=0;i<40;i++){CW.moBusy=`가상 승무원 지우는 중… ${cwN(n)}명`;cwDraw();const r=await gApi('POST','crew/pool/del',{});if(!r.ok){noticeMsg(r.err||'지우지 못했습니다.',1);break;}n+=r.n;if(!r.left)break;}CW.moBusy='';CW.people=null;noticeMsg(`가상 승무원 ${cwN(n)}명을 지웠습니다.`);cwLoad();}
/* ── ③ 자동 배정: 서버 페어링을 로테이션으로 묶어 빈 자리만 채움 ── */
async function cwMoRun(){await cwCfgSync();const [lo,hi]=cwMoRange(),k=CW.seq;CW.moBusy='페어링 · 승무원 · 근무를 불러오는 중…';CW.moOut=null;cwDraw();
  /* W490-01: 서버 확정과 같은 앞뒤 60일 — 조회는 100일까지라 두 번에 나눠 읽음(구간이 겹치지 않음: s>=from AND s<to) */
  const mid=lo+20*cwDy,[P1,P2,pp,du,hs]=await Promise.all([cwPaged(`crew/pairs?lite=1&from=${lo-60*cwDy}&to=${mid}`),cwPaged(`crew/pairs?lite=1&from=${mid}&to=${hi+60*cwDy}`),gApi('GET','crew/people'),cwDuW(lo-36*cwDy,hi+40*cwDy),gApi('GET',`crew/hist?from=${lo-92*cwDy}&to=${lo}`)]);
  const P=P1.err||P2.err?{err:P1.err||P2.err}:{rows:P1.rows.concat(P2.rows)};
  if(P.err||!pp.ok||du.err){CW.moBusy='';noticeMsg(P.err||pp.err||du.err||'불러오지 못했습니다.',1);cwDraw();return;}
  const G={};for(const p of P.rows){const key=p.rot||p.code;(G[key]=G[key]||[]).push(p);}const fleetOf=f=>{for(const x in CREWA.DEF.fleets)if(CREWA.DEF.fleets[x].includes(f))return x;return 'NB';};
  const rots=[],PID={};let prevN=0;for(const key of Object.keys(G)){const L=G[key].sort((a,b)=>a.s-b.s),f=L[0],inM=L.some(x=>{const r=cwRefT(x);return r>=lo&&r<hi;}),prv=!inM&&L.some(x=>x.e>lo&&x.s<hi);if(!inM&&!prv)continue;   /* W526-17: 전월에 시작해 이 달에 걸친 로테이션은 따로 셈(함께 배정을 고르면 포함) */   /* W482-01: 그 달에 시작하는 근무(첫 구간 출발 기준)가 있는 로테이션 — 확정과 같은 기준 */const base=cwBaseOf(f.base||'');if(CW.moScope!=='ALL'&&base!==CW.moScope)continue;
    /* W542-01: 근무마다 정원 · 이미 찬 자리를 따로 셈 — 로테이션의 빈 자리 = 근무별 빈 자리 중 가장 많은 수, 저장은 그 근무에 빈 자리가 있을 때만(cwMoLeft) */
    const needR={},fix={},left={};for(const pos of ['CAP','FO','PUR','CC']){let nm=0,om=0;for(const x of L){const nd=(x.need||{})[pos]||0,v=(x.fill||{})[pos],fl=v?v[0]+v[1]:0,o=Math.max(0,nd-fl);(left[x.code]=left[x.code]||{})[pos]=o;nm=Math.max(nm,nd);om=Math.max(om,o);}if(nm)needR[pos]=nm;if(nm-om>0)fix[pos]=Array(nm-om).fill('');}const open=['CAP','FO','PUR','CC'].some(pos=>(needR[pos]||0)>(fix[pos]||[]).length);if(!open)continue;if(prv&&!CW.moPrev){prevN++;continue;}
    const R={code:key,kind:f.kind==='hsb'?'hsb':'flt',asb:f.kind==='asb'?1:0,base,fleet:f.kind==='hsb'?(f.code.slice(5,7)==='A3'?'A330':f.code.slice(5,7)==='B7'?'B777':'NB'):fleetOf(f.acType),rk:f.rk||key,cat:f.cat,s:L[0].s,e:L[L.length-1].e,ft:L.reduce((s,x)=>s+(x.ft||0),0)/36e5,days:Math.floor((L[L.length-1].e-1+cwTz())/cwDy)-Math.floor((L[0].s+cwTz())/cwDy)+1,need:needR,left,
      duties:L.map(x=>({code:x.code,need:x.need||undefined,kind:x.kind,s:x.s,e:x.e,ft:(x.ft||0)/36e5,comp:x.comp,restCls:x.restCls,ccExtra:x.ccExtra,acType:x.acType,legs:x.legs,ym:x.ym||""}))};L.forEach(x=>PID[x.code]=x.id);rots.push(R);CW.moFix=CW.moFix||{};CW.moFix[key]=fix;}
  if(!rots.length){CW.moBusy='';CW.moOut={empty:1,prevN};cwDraw();return;}
  const busy={};for(const x of du.rows)(busy[x[1]]=busy[x[1]]||[]).push({id:x[0],kind:x[2],s:x[3],e:x[4],comp:x[8],restCls:x[9],ccExtra:x[10],acType:x[11],legs:x[12].map(l=>({dep:l[0],arr:l[1],from:l[2],to:l[3],dh:l[4]}))});
  const hist={};if(hs.ok)for(const [uid,rk,n,ft,,sby] of hs.rows){const h=hist[uid]=hist[uid]||{ft:0,rk:{},sby:0};h.ft+=ft/36e5/3;if(rk&&rk!=='SBY')h.rk[rk]=(h.rk[rk]||0)+n;h.sby+=sby;}
  const crew=pp.rows.filter(x=>x.on).map(x=>({uid:x.uid,job:x.job,rank:x.rank,base:x.base,types:x.types,on:1,cap:x.cap||0,away:x.away||[]})),fixed={};rots.forEach(r=>fixed[r.code]=CW.moFix[r.code]);
  const inp={rots,crew,busy,hist,fixed,from:lo,to:hi},S=CREWA.rosterInit(inp,cwAuto(),{tz:cwBcTz(lo)}),Q=CREWA.rosterPlan(inp,S);
  for(let i=0;i<Q.length;i+=40){if(k!==CW.seq){CW.moBusy='';return;}CW.moBusy=`자동 배정 중… 로테이션 ${cwN(i)} / ${cwN(Q.length)}`;cwDraw();await new Promise(r=>setTimeout(r,0));for(const R of Q.slice(i,i+40))CREWA.rosterOne(S,R);}
  if(CW.moRelax!==0&&S.out.open.length){if(k!==CW.seq){CW.moBusy='';return;}CW.moBusy='남은 빈 자리를 가능한 승무원으로 채우는 중…(회사 기준 예외 허용 · 법정 규정은 지킴)';cwDraw();await new Promise(r=>setTimeout(r,0));CREWA.rosterRelax(S,Q);}   /* 3.105.0 2차 배정 */
  const RM={};rots.forEach(r=>RM[r.code]=r);const LF={};rots.forEach(r=>{for(const c in r.left)LF[c]=Object.assign({},r.left[c]);});
  const rows=S.out.asg.flatMap(a=>{const D=RM[a.rot].duties,ix=a.didx||D.map((_,i)=>i);return ix.map((i,j)=>{const d=D[i],lf=LF[d.code];if(!lf||!(lf[a.pos]>0))return null;lf[a.pos]--;return {pair:PID[d.code],pos:a.pos,uid:a.uid,sby:(a.sbys?a.sbys[j]:a.sby)||undefined};});}).filter(x=>x&&x.pair).sort((a,b)=>a.uid<b.uid?-1:a.uid>b.uid?1:0);
  const NM={};pp.rows.forEach(x=>NM[x.uid]=x.nm||x.uid);const MP=new Set();let mTot=0,mFill=0;for(const p of P.rows){if(p.kind==='hsb'||p.kind==='asb')continue;const r=cwRefT(p);if(r<lo||r>=hi||(CW.moScope!=='ALL'&&cwBaseOf(p.base||'')!==CW.moScope))continue;MP.add(p.id);for(const pos in p.need||{}){const nd=+p.need[pos]||0,v=(p.fill||{})[pos];mTot+=nd;mFill+=Math.min(nd,v?v[0]+v[1]:0);}}mFill=Math.min(mTot,mFill+rows.filter(r=>MP.has(r.pair)).length);   /* W546-03 · W547-01: 그 달(범위) 전체 = 그 달 페어링(대기 제외)만의 정원 · 이미 찬 줄 · 새 제안 — 달을 넘는 로테이션의 다른 달 근무는 넣지 않음 */
  CW.moOut={mTot,mFill,sig:cwCfgSig(),asg:S.out.asg,open:S.out.open,stats:CREWA.rosterStats(S,Q),rows,nRot:rots.length,prevN,prev:CW.moPrev?1:0,ex:S.out.asg.filter(a=>a.ex).map(a=>({rot:a.rot,pos:a.pos,uid:a.uid,nm:NM[a.uid]||a.uid,ex:a.ex,s:RM[a.rot].s})).sort((a,b)=>a.s-b.s),relax:CW.moRelax!==0?1:0};CW.moBusy='';cwDraw();}
async function cwMoSave(){const O=CW.moOut;if(!O||!O.rows.length)return;const n=O.rows.length;if(!await ask(`자동 배정 ${cwN(n)}줄을 「작성 중」으로 저장하시겠습니까?\n서버가 규정을 다시 점검하고, 걸린 줄은 저장하지 않고 알려 드립니다. (예상 저장 약 ${cwN(n*cwWc().duty)}행)`))return;
  if(await cwCfgSync()||O.sig!==cwCfgSig()){CW.moOut=null;noticeMsg('계산한 뒤에 규정 값이 바뀌었습니다. ③ 자동 배정을 다시 해 주세요.',1);cwDraw();return;}   /* W524-03 */
  let i=0,ok=0;const bad=[];while(i<n){const us=new Set();let e=i;while(e<n&&e-i<600){us.add(O.rows[e].uid);if(us.size>40)break;e++;}CW.moBusy=`저장 중… ${cwN(i)} / ${cwN(n)}`;cwDraw();
    const r=await gApi('POST','crew/plan',{rows:O.rows.slice(i,e),more:e<n?1:0,cfgSig:O.sig});if(!r.ok){noticeMsg(`${cwN(ok)}줄까지 저장했습니다. ${r.err||''}`,1);break;}ok+=r.n;bad.push(...(r.bad||[]).map(x=>x[1]));i=e;}
  CW.moBusy='';CW.moOut=null;noticeMsg(`작성 중으로 ${cwN(ok)}줄을 저장했습니다.${bad.length?` 규정 재점검에서 ${cwN(bad.length)}줄은 저장하지 않았습니다(${bad[0]}).`:''}`,bad.length?1:0);cwLoad();}
/* ── 화면 ── */
function cwMo(el){const I=CW.moI,[lo,hi]=cwMoRange(),ym=cwYm(lo);$('cwTtl').textContent='월간 편성';$('cwBar').innerHTML='';
  const nav=`<div class="cwrange"><button class="btn sm" data-cw="momv" data-v="-1" aria-label="이전 달">◀</button><b>${ym}</b><button class="btn sm" data-cw="momv" data-v="1" aria-label="다음 달">▶</button></div>`;
  if(!I){el.innerHTML=`${nav}<div class="gwempty"><p>${esc(CW.err||'불러오지 못했습니다.')}</p></div>`;return;}
  const due=I.due,dd=Math.ceil((Date.parse(due+'T00:00:00Z')-(cwNow()+cwTz()))/cwDy),B=I.budget,bp=Math.min(100,Math.round(B.used/B.cap*100)),busy=CW.moBusy,dis=busy?' disabled':'',w=cwWc(),G=CW.moGen,O=CW.moOut,adm=cwCan('set');
  const sc=v=>`<button class="wkpick sm" data-cw="mosc" data-v="${v}" aria-pressed="${CW.moScope===v}">${v==='ALL'?'전체':esc(CW_BNM[v]||v)}</button>`;
  const head=`<div class="cwkpis"><div class="cwkpi"><small>상태</small><b>${I.st==='pub'?'확정(발행)':'작성 중'}</b>${I.pubT?`<span class="tnd">${cwDay(I.pubT)} ${cwHm(I.pubT)} · ${esc(I.pubBy)}</span>`:''}</div>
    <div class="cwkpi"><small>확정 기한</small><b class="tnd">${esc(due)}</b><span>${I.st==='pub'?'확정됨':dd>=0?`D-${dd}`:`${-dd}일 지남`}${I.dueDflt?' · 기본(전달 20일)':''}</span></div>
    <div class="cwkpi"><small>페어링 · 자리</small><b>${cwN(I.pairs)} · ${cwN(I.seats)}</b><span>바차트에서 만든 것 ${cwN(I.bc)}</span></div>
    <div class="cwkpi"><small>배정(작성 중 · 확정)</small><b>${cwN(I.plan)} · ${cwN(I.pub)}</b><span>${cwN(I.people)}명${I.alerts?` · 편성 필요 ${I.alerts}건`:''}</span></div></div>`;
  const bud=`<div class="cwbudget"><div><b>오늘 Cloudflare 저장 사용</b> <span class="tnd">${cwN(B.used)} / ${cwN(B.cap)}행</span><small>D1 무료 한도(하루 10만 행)를 지키려고 자동 편성 묶음 작업에만 한도를 둡니다. 한 달 전체(서울 포함)는 약 12만 행 — 기지별로 나눠 며칠에 걸쳐 하거나 한도를 올려(유료) 주세요.</small></div><div class="cwbbar"><i style="width:${bp}%"></i></div>${adm?`<div class="cwfr"><input id="cwWcap" type="number" min="1000" step="1000" value="${B.cap}" aria-label="하루 한도"><button class="btn sm" data-cw="mowcap">한도 저장</button></div>`:''}</div>`;
  const hr=(I.noQual&&I.noQual.length)||(I.offDuty&&I.offDuty.length)?`<section class="mysec cwhr"><h4>인사 연동 확인</h4>${I.noQual.length?`<p><b>자격 미지정 ${I.noQual.length}명</b> — 인사에서 승무원 직군으로 들어왔지만 ${'등급 · 기종'}이 없어 자동 배정에서 빠집니다: ${I.noQual.slice(0,12).map(x=>`<span class="cwk">${esc(x.nm)}${x.rank?' '+(CW_POS[x.rank]||x.rank):''}</span>`).join(' ')}${I.noQual.length>12?` 외 ${I.noQual.length-12}명`:''}</p>`:''}${I.offDuty.length?`<p class="apwarn"><b>휴직 · 퇴직인데 배정이 남은 사람 ${I.offDuty.length}명</b>: ${I.offDuty.map(x=>`<span class="cwk">${esc(x.nm)} ${x.n}건</span>`).join(' ')} — 배정 해제 후 다시 자동 배정해 주세요.</p>`:''}</section>`:'';
  /* ① */
  let s1=`<section class="mysec cwstep"><h4>① 바차트 편 → 페어링</h4><p class="msg">SkyDesk 바차트(PDC)의 정기 · 부정기 편으로 로테이션(기지 출발 → 기지 복귀)을 만듭니다. 운항 · 객실 규정(항공안전법 시행규칙 별표 18 · 19)을 모두 통과한 것만 만듭니다.</p>`;
  if(!G)s1+=`<button class="btn pri" data-cw="mogen"${dis}>페어링 미리 보기</button>`;
  else{const one=G.fresh.filter(r=>r.days===1).length,pos=G.fresh.filter(r=>r.pos||r.posOut).length;
    s1+=`<p>${ym} 바차트 편 <b>${cwN(G.legs.length)}</b>편 → 이 범위 로테이션 <b>${cwN(G.sel.length)}</b>개(${(G.ms/1000).toFixed(1)}초)</p>
    <ul class="cwul"><li>새로 등록할 로테이션 ${cwN(G.fresh.length)}개 — 당일 ${cwN(one)} · 체류 ${cwN(G.fresh.length-one)} · 편승/이동 필요 ${cwN(pos)}${(()=>{const f=G.fresh.filter(r=>r.fer);return f.length?` · 페리 포함 ${cwN(f.length)}(기장 · 부기장만 ${cwN(f.filter(r=>!r.need.PUR&&!r.need.CC).length)})`:'';})()}</li>${G.resume&&G.resume.length?`<li>등록이 중간에 끊긴 로테이션 ${cwN(G.resume.length)}개 — 빠진 근무 ${cwN(G.resume.reduce((a,r)=>a+r.duties.length,0))}개만 이어서 등록</li>`:''}<li>자택 대기 근무 ${cwN(G.SB.length)}개</li>${G.skip&&G.skip.length?`<li class="cwwarn">편성할 수 없어 뺀 로테이션 ${cwN(G.skip.length)}개 — ${G.skip.slice(0,5).map(r=>`${esc(r.code)}(${esc(r.bad||r.chk)})`).join(' · ')}${G.skip.length>5?` 외 ${cwN(G.skip.length-5)}개`:''}. 「편성 필요」 · 페어링 등록에서 직접 처리해 주세요.</li>`:''}${G.part?`<li>이미 등록된 편이 든 로테이션 ${cwN(G.part)}개는 건너뜀 — 바차트가 바뀐 것은 「편성 필요」에서 처리</li>`:''}</ul>
    ${G.rows.length?`<div class="cwact"><button class="btn pri" data-cw="moput"${dis}>서버에 등록(${cwN(G.rows.length)}줄)</button>${cwBudgetTxt(G.rows.length*w.pair)}<button class="btn" data-cw="mogenx"${dis}>닫기</button></div>`:'<p class="msg">새로 등록할 페어링이 없습니다.</p>'}`;}
  s1+=`</section>`;
  /* ② */
  const N=cwMoNeed();let s2=`<section class="mysec cwstep"><h4>② 승무원</h4>`;
  if(!CW.moPool)s2+=`<p class="msg apwarn">명부를 불러오지 못했습니다(${esc(CW.moPoolErr||'')}). 인원 비교 · 명부 맞추기 · 가상 승무원 추가는 화면을 다시 연 뒤에 할 수 있습니다.</p>`;   /* W542-10 */
  if(!N)s2+=`<p class="msg">바차트로 기지 · 기종 · 자리별 필요 인원(달 승무시간 · 근무일 기준, 예비 ${Math.round(((cwAuto().reserve!=null?cwAuto().reserve:CREWA.DEF.reserve))*1000)/10}%)을 계산해 명부와 비교합니다.</p><div class="cwact"><button class="btn pri" data-cw="mogen"${dis}>필요 인원 계산 · 명부 맞추기</button></div>`;   /* 3.106.1 단추를 바로 보이게 */
  else if(!CW.moPool){const need=N.reduce((s,g)=>s+g.need,0);   /* W543-05: 명부를 못 불러왔으면 필요 인원만 — 비교 · 모자람 · 맞추기 단추는 내지 않음(0명으로 보이지 않게) */
    s2+=`<table class="mytbl cwmtbl"><thead><tr><th>기지</th><th>기종</th><th>자리</th><th>필요</th><th>명부</th></tr></thead><tbody>${N.map(g=>`<tr><td>${esc(g.base)}</td><td>${g.fleet==='*'?'—':esc(CW_FLT[g.fleet]||g.fleet)}</td><td>${CW_POS[g.pos]}</td><td>${cwN(g.need)}</td><td>확인 안 됨</td></tr>`).join('')}</tbody></table><p class="msg cwmsum">필요 ${cwN(need)}명 · 명부 확인 안 됨</p><div class="cwact"><button class="btn" data-cw="mopoolre"${dis}>명부 다시 불러오기</button></div>`;}
  else{const short=N.reduce((s,g)=>s+Math.max(0,g.need-g.have),0);
    s2+=`<table class="mytbl cwmtbl"><thead><tr><th>기지</th><th>기종</th><th>자리</th><th>필요</th><th>명부</th><th>차이</th><th>가상</th></tr></thead><tbody>${N.map(g=>`<tr><td>${esc(g.base)}</td><td>${g.fleet==='*'?'—':esc(CW_FLT[g.fleet]||g.fleet)}</td><td>${CW_POS[g.pos]}</td><td>${cwN(g.need)}</td><td>${cwN(g.have)}</td><td class="${g.have<g.need?'cwneg':''}">${g.have-g.need>0?'+':''}${cwN(g.have-g.need)}</td><td>${cwN(g.pool)}</td></tr>`).join('')}</tbody></table>
    ${(()=>{const tr=N.reduce((s,g)=>s+g.trim,0),sur=N.reduce((s,g)=>s+Math.max(0,g.have-g.need),0),have=N.reduce((s,g)=>s+g.have,0),need=N.reduce((s,g)=>s+g.need,0);return `<p class="msg cwmsum">필요 ${cwN(need)}명 · 명부 ${cwN(have)}명 — 모자람 ${cwN(short)}명 · 남음 ${cwN(sur)}명${sur&&tr<sur?`(실제 직원 또는 앞으로 근무가 있는 사람 ${cwN(sur-tr)}명은 그대로 둠)`:''}. 묶음(기지 · 기종 · 자리)이 맞아야 자동 배정이 빈 자리 없이 채웁니다.</p>${adm?`<div class="cwact"><button class="btn pri" data-cw="momatch"${dis||(!(short||tr)?' disabled':'')}>명부 맞추기${short||tr?` — ${short?`모자란 ${cwN(short)}명 추가`:''}${short&&tr?' · ':''}${tr?`남는 가상 ${cwN(tr)}명 정리`:''}`:' — 이미 맞습니다'}</button>${short||tr?cwBudgetTxt((short+tr)*w.person):''}</div>`:'<p class="msg">명부 맞추기는 승무원 스케줄 관리 권한(4단계)이 필요합니다.</p>'}`;})()}
    <div class="cwact">${adm&&short?`<button class="btn" data-cw="mofill"${dis}>모자란 ${cwN(short)}명만 가상 승무원으로 채우기</button>`:short?`<span class="msg">모자란 ${cwN(short)}명 — 인사에서 승무원을 추가하거나 관리자가 가상 승무원을 채워 주세요.</span>`:'<span class="msg">인원이 충분합니다.</span>'}</div>`;}
  if(adm&&(CW.moPool||[]).some(x=>x.pool))s2+=`<p class="msg">가상 승무원 ${cwN((CW.moPool||[]).filter(x=>x.pool).reduce((s,x)=>s+x.n,0))}명(로그인 없음 · 메신저 · 조직도에 나오지 않음) <button class="btn sm warn" data-cw="mopooldel"${dis}>가상 승무원 삭제</button></p>`;
  s2+=`</section>`;
  /* ③ */
  const rlx=CW.moRelax!==0,EXN={ft:'달 비행시간 상한',off:'최소 휴무일',consec:'연속 근무일'};
  let s3=`<section class="mysec cwstep"><h4>③ 자동 배정</h4><p class="msg">규정 · 자격 · 기지 · 휴가 · 이미 정한 근무는 반드시 지키고, 이번 달 · 지난 3개월 비행시간 · 노선별 횟수 · 이른 출근 · 야간 · 주말 · 대기 횟수가 고르게 되도록 빈 자리만 채웁니다.</p><div class="wkchips cwrlx"><span class="msg">그래도 남는 빈 자리</span><button class="wkpick sm" data-cw="morlx" data-v="1" aria-pressed="${rlx}">가능한 승무원으로 채우기(회사 기준 예외 허용)</button><button class="wkpick sm" data-cw="morlx" data-v="0" aria-pressed="${!rlx}">비워 두기</button></div>${rlx?'<p class="msg">균형 · 회사 기준(달 비행시간 상한 · 최소 휴무일 · 연속 근무일)을 지킬 사람이 없으면, 법정 규정 · 휴식 · 자격 · 휴가는 지키면서 균형 점수가 가장 좋은 사람을 넣고 「예외 배정」으로 표시합니다.</p>':''}`;
  const pv=O&&O.prevN?`<div class="cwprev"><p><b>전월에 시작한 로테이션 ${cwN(O.prevN)}개</b>가 이 달 운항편에 걸쳐 있는데 비어 있습니다. 첫 출발이 전월이라 전월 편성 대상입니다(전월을 편성하지 않았다면 함께 배정하세요).</p><button class="btn sm" data-cw="moprev"${dis}>전월 시작분도 함께 배정</button></div>`:O&&O.prev?'<p class="msg">전월에 시작해 이 달에 걸친 로테이션도 함께 배정했습니다.</p>':'';   /* W526-17 */
  if(!O)s3+=`<div class="cwact"><button class="btn pri" data-cw="morun"${dis}>자동 배정 미리 보기</button><button class="btn" data-cw="moclr"${dis}>작성 중 배정 삭제</button></div>`;
  else if(O.empty)s3+=`<p class="msg">이 범위에 빈 자리가 있는 페어링이 없습니다.</p>${pv}<button class="btn" data-cw="morunx">닫기</button>`;
  else{const st=O.stats,why={},asbN=O.open.filter(o=>o.asb).reduce((t,o)=>t+(o.ln!=null?o.ln:o.n),0);O.open.filter(o=>!o.sby&&!o.asb).forEach(o=>{   /* W548-04: 미배정 사유도 비행 충원율과 같은 범위(자택 · 공항 대기 제외) */const t=Object.entries(o.why).sort((a,b)=>b[1]-a[1])[0];const k=t&&t[1]?{qual:'자격',busy:'근무 · 휴가',rest:'휴식',cap:'달 한도 · 휴무',rule:'규정',move:'이동 확인 필요'}[t[0]]:'인원 부족';why[k]=(why[k]||0)+(o.ln!=null?o.ln:o.n);});
    s3+=pv+`<p>로테이션 ${cwN(O.nRot)}개 · 배정 <b>${cwN(O.asg.length)}</b>건 · 충원율 <b>${cwPct(st.open,st.seats)}</b>(${cwN(st.seats-st.open)} / ${cwN(st.seats)}줄 — 빈 자리가 있던 로테이션 기준)${O.mTot?` · 그 달 전체 ${cwPct(O.mTot-O.mFill,O.mTot)}(${cwN(O.mFill)} / ${cwN(O.mTot)}줄)`:''}${st.open?` · 미배정 ${cwN(st.open)}자리(근무 기준 — ${Object.entries(why).map(([k,n])=>`${k} ${n}`).join(' · ')})`:''}${asbN?` · 공항 대기 공석 ${cwN(asbN)}자리(충원율에서 뺌)`:''}</p>${st.mv?`<p class="msg apwarn"><b>이동 확인 필요 ${cwN(st.mv)}자리</b> — 기지 밖에서 승무원이 바뀌어야 채울 수 있는 근무입니다. 그 공항까지 가는 편승 · 지상 이동과 휴식을 확인한 뒤 스케줄 계획에서 직접 배정해 주세요.</p>`:''}
    ${O.ex&&O.ex.length?`<div class="cwexb"><p class="msg apwarn"><b>예외 배정 ${cwN(O.ex.length)}건</b> — 회사 기준을 지킬 수 있는 사람이 없어 가능한 승무원으로 채웠습니다(${Object.entries(O.ex.reduce((m,x)=>{x.ex.forEach(k=>m[k]=(m[k]||0)+1);return m;},{})).map(([k,n])=>`${EXN[k]||k} ${n}`).join(' · ')}). 저장 뒤 스케줄 계획에서 바꿀 수 있습니다.</p><table class="mytbl cwmtbl cwextbl"><thead><tr><th>날짜</th><th>로테이션</th><th>자리</th><th>승무원</th><th>넘은 회사 기준</th></tr></thead><tbody>${O.ex.slice(0,40).map(x=>`<tr><td data-l="날짜" class="tnd">${cwDay(x.s)}</td><td data-l="로테이션">${esc(x.rot)}</td><td data-l="자리">${CW_POS[x.pos]||x.pos}</td><td data-l="승무원">${esc(x.nm)}</td><td data-l="넘은 기준">${x.ex.map(k=>EXN[k]||k).join(' · ')}</td></tr>`).join('')}</tbody></table>${O.ex.length>40?`<p class="msg">외 ${cwN(O.ex.length-40)}건</p>`:''}</div>`:O.relax?'':''}
    <table class="mytbl cwmtbl"><thead><tr><th>기지</th><th>자리</th><th>인원</th><th>배정된 사람</th><th>비행시간 최소 · 평균 · 최대</th><th>편차</th></tr></thead><tbody>${st.groups.filter(g=>g.used).map(g=>`<tr><td>${esc(g.base)}</td><td>${CW_POS[g.rank]||g.rank}</td><td>${cwN(g.n)}</td><td>${cwN(g.used)}</td><td class="cwnw">${cwHrs(g.ftMin)} · ${cwHrs(g.ftAvg)} · ${cwHrs(g.ftMax)}</td><td>${cwHrs(g.ftSd)}</td></tr>`).join('')}</tbody></table>
    <div class="cwact"><button class="btn pri" data-cw="mosave"${dis}>작성 중으로 저장(${cwN(O.rows.length)}줄)</button>${cwBudgetTxt(O.rows.length*w.duty)}<button class="btn" data-cw="morunx"${dis}>닫기</button></div>`;}
  s3+=`</section>`;
  /* ④ */
  const s4=`<section class="mysec cwstep"><h4>④ 월간 확정(발행)</h4><p class="msg">스케줄 계획에서 수정한 뒤 확정하면 승무원에게 알림이 가고 「스케줄 확인」을 받습니다. 확정 뒤 바차트 변경은 「편성 필요」로 이어집니다.</p><div class="cwact"><button class="btn pri" data-cw="mopub"${dis||(!I.plan?' disabled':'')}>${ym} 스케줄 확정(발행) — 작성 중 ${cwN(I.plan)}건</button><button class="btn sm" data-cw="v" data-v="bd">스케줄 계획 열기</button></div>${cwCan('plan')?`<div class="cwfr"><label class="fld"><span>확정 기한</span><input type="date" id="cwDue" value="${esc(due)}"></label><button class="btn sm" data-cw="modue">기한 저장</button></div>`:''}</section>`;
  el.innerHTML=`${nav}${busy?`<p class="cwbusy">${esc(busy)}</p>`:''}${head}${hr}<div class="wkchips cwscope"><span class="msg">범위</span>${sc('KWJ')}${sc('CJJ')}${sc('PUS')}${sc('TAE')}${sc('SEL')}${sc('ALL')}</div>${bud}${s1}${s2}${s3}${s4}`;}

/* ══ 편성 필요: 바차트 변경 감시 ══ */
let CW_AL_SIG='',CW_AL_T=0;
/* W552-03: 비교 · 저장은 한 번에 하나씩 — 앞선 저장이 오래 걸려도 끝난 뒤 마지막 편 자료로 다시 비교(앞선 요청보다 먼저 「같다」고 판단해 건너뛰지 않게) */
let CW_AL_Q=Promise.resolve();
let CW_AL_N=0;   /* W554-05: 진행 · 대기 중인 비교 수 — 자동 재시도는 이것이 0일 때만(같은 재시도가 쌓여 연달아 나가지 않게) */
async function cwAlScan(quiet){const p=CW_AL_Q;let fin;CW_AL_Q=new Promise(r=>fin=r);CW_AL_N++;try{await p;}catch(e){}try{return await cwAlScan0(quiet);}finally{CW_AL_N--;fin();}}
async function cwAlScan0(quiet){if(!cwCan('view')||typeof genLegs!=='function'||!DB||!DB.pats)return null;const bcS=cwBcSig();CW_AL_BCS=bcS;CW_AL_T=Date.now();   /* W551-02: 비교를 시작한 때의 편 자료 — 저장 중에 다시 고쳐도 그 변경은 다음 비교로 */await cwCfgSync();   /* W522-03: 편성 필요 자동 비교도 최신 규정 값으로 */const lo=cwStart(cwNow()),hi=Math.min(cwMonth(cwNow(),2),lo+60*cwDy);
  const S=await cwPaged(`crew/pairs?lite=1&from=${lo-10*cwDy}&to=${hi+10*cwDy}`);   /* W549-01: 비교 기간 앞뒤로 걸친 로테이션의 다른 근무도 받아 객실 동반을 로테이션 전체로 판정(다른 변경은 기간 안만 비교) */if(S.err)return cwAlFail(quiet,'승무원 페어링을 불러오지 못해');   /* W554-02: 입력 자료 조회 실패도 안내 · 재시도(저장 실패와 같은 간격) */const srv=[],act=new Set();
  const ymK=ms=>cwIso(ms).slice(0,7);const yms=[];for(let m=cwMonth(lo,-1);m<hi;m=cwMonth(m,1))yms.push(cwIso(m).slice(0,7));const MS=await Promise.all(yms.map(ym=>gApi('GET',`crew/month?ym=${ym}`)));if(MS.some(r=>!r.ok))return cwAlFail(quiet,'승무원 편성 기록(달별 확정 범위)을 불러오지 못해');   /* W548-05: 한 달이라도 못 읽으면 비교를 저장하지 않음(그 달 알림이 「바차트에서 되돌림」으로 닫히지 않게) */const cnt={},hasScope=new Set();
  const pub=new Set();MS.forEach((r,i)=>{if(r.ok&&r.scope&&r.scope.length){hasScope.add(yms[i]);r.scope.forEach(b=>{act.add(b+'|'+yms[i]);if(r.pubT>0)pub.add(b+'|'+yms[i]);});}});   /* W482-02: 등록을 마친 달 · 기지(서버 기록)만 비교 */
  for(const p of S.rows){if(p.src==='bc'){const k=cwBaseOf(p.base)+'|'+ymK(cwRefT(p));cnt[k]=(cnt[k]||0)+1;}}if(!hasScope.size)for(const k in cnt)if(cnt[k]>=20)act.add(k);   /* 기록이 하나도 없는 옛 자료(3.48 이전 등록)만: 그 달 · 기지에 페어링이 20개 이상일 때(달 경계 로테이션 몇 개로 한 달 전체를 켜지 않게) */
  for(const p of S.rows){   /* 바차트로 편성한 달 · 기지만 비교. W480-02: 달은 로테이션 첫 운항편의 출발로 정함(1월 1일 새벽 편의 쇼업이 12월 31일이어도 12월을 편성한 것으로 보지 않음) */
  const n=Object.values(p.fill||{}).reduce((s,v)=>s+v[0]+v[1],0),pk=cwBaseOf(p.base)+'|'+ymK(cwRefT(p)),pcab=pub.has(pk)?(((p.need||{}).PUR||0)+((p.need||{}).CC||0)>0?1:0):undefined;for(const l of p.legs||[])if(l.k&&!l.dh)srv.push({k:l.k,fl:l.fl,from:l.from,to:l.to,dep:l.dep,arr:l.arr,pair:p.id,code:p.code,rot:p.rot,base:p.base,acType:p.acType,n,fer:l.fer?1:0,fcc:l.fcc?1:0,pcab});}   /* W547-02: 객실 동반 비교(pcab)는 확정한 달 · 등록한 기지의 페어링만 */
  if(!act.size)return {items:[],lo,hi};
  /* 그 편을 어느 기지 승무원이 타는지는 지금 바차트로 그 달 로테이션을 만들어 봐야 앎 — 편성한 기지 몫인 편만 비교(다른 기지 몫은 그 기지를 편성할 때) */
  const own=new Map(),tz=cwBcTz(lo);for(const ym of new Set([...act].map(x=>x.split('|')[1]))){const m0=Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1,1)-cwTz(),m1=cwMonth(m0,1);for(const r of CREWA.pairGen(cwBcLegs(m0-9*cwDy,m1+8*cwDy),cwAuto(),{from:m0,to:m1,tz}))for(const d of r.duties)for(const l of d.legs)if(!l.dh&&!own.has(l.k))own.set(l.k,r.base);}
  const sk=new Set(srv.map(x=>x.k)),cur=cwBcLegs(lo-cwDy,hi+cwDy).filter(l=>sk.has(l.k)||act.has((own.get(l.k)||'')+'|'+ymK(l.dep))),D=CREWA.diffLegs(cur,srv,cwAuto(),{from:lo,to:hi,cf:lo-cwDy,ct:hi+cwDy});
  let all=D.map(x=>({id:x.kind==='cab'&&x.gk?('cab:'+x.gk.replace(/[^A-Za-z0-9|:\-_.]/g,'_')+'-'+x.cab).slice(0,90):(x.kind+':'+x.k+':'+Math.round(x.dep/6e4)+(x.kind==='time'?'-'+Math.round((x.arr||0)/6e4):x.kind==='type'?'-'+(x.ty||''):x.kind==='cab'?'-'+x.cab:'')).slice(0,90),   /* W480-08: 도착 시각 · 세부 기종이 달라져도 새 변경으로 */kind:x.kind,k:x.k,d:x.at!=null?x.at:x.dep,info:{fn:x.fn,from:x.from,to:x.to,dep:x.dep,arr:x.arr||0,dep0:x.dep0||0,arr0:x.arr0||0,ty:x.ty||'',ty0:x.ty0||'',code:x.code||'',pair:x.pair||'',fl:x.fleet||0,n:x.n||0,irr:x.irr||0,cab:x.cab==null?undefined:x.cab,np:x.np>1?x.np:undefined}}));
  /* W482-03: 추가편으로 만든 페어링이 아직 덜 채워졌으면(배정 실패 · 일부 배정) 그 추가편 알림은 열어 둠 — 담당자가 「처리 완료」를 누르거나 다 채워질 때까지 */
  { const OA=await gApi('GET','crew/alerts'),PB={};if(!OA.ok)return cwAlFail(quiet,'열려 있는 편성 필요 알림을 불러오지 못해');for(const p of S.rows)PB[p.id]=p;const has=new Set(all.map(x=>x.id)),L2=new Map(srv.map(x=>[x.k,x]));
    if(OA.ok)for(const a of OA.rows){if(a.kind!=='add'||has.has(a.id)||!a.d||a.d<lo||a.d>=hi)continue;const sl=L2.get(a.k),p=sl&&PB[sl.pair];if(!p)continue;const need=Object.values(p.need||{}).reduce((t,v)=>t+(+v||0),0),got=Object.values(p.fill||{}).reduce((t,v)=>t+v[0]+v[1],0);if(got<need)all.push({id:a.id,kind:'add',k:a.k,d:a.d,info:Object.assign({},a.info,{pair:p.id,code:p.code,n:got})});}
    all.sort((x,y)=>x.d-y.d);}
  /* W480-10: 500건이 넘으면 501번째 변경 앞까지만 보내고 그 시각까지만 비교(뒤쪽 열린 알림이 「되돌림」으로 잘못 닫히지 않게) */
  let to2=hi;if(all.length>500){to2=all[500].d;all=all.filter(x=>x.d<to2);}let posted=0;const items=all,ck=cwCabChk(D.cabChk,to2),sig=to2+'|'+cwHash(JSON.stringify([items,ck]));   /* W549-04: 번호뿐 아니라 시각 · 내용 · 비교한 로테이션이 같을 때만 저장 생략 */
  if(sig!==CW_AL_SIG){const r=await gApi('POST','crew/alerts',{from:lo,to:to2,items,chk:ck.ids,chkp:ck.pairs,dfr:ck.dfr,dfrp:ck.dfrp});if(!r.ok)return cwAlFail(quiet,`편성 필요 알림을 저장하지 못해(${r.err||'서버 오류'})`);   /* W548-01: 저장 실패 — 안내하고 비교 기준값은 그대로(다시 비교되게) */if(r.ok){CW_AL_SIG=sig;posted=1;CW_ALG++;   /* W553-03: 저장 앞서 보낸 건수 조회 응답은 버림(저장 뒤 다시 셈) */if(!quiet&&r.added)noticeMsg(`바차트 변경 ${r.added}건 — 승무원 편성이 필요합니다.`);if(!quiet&&to2<hi)noticeMsg(`바뀐 편이 500건이 넘어 ${cwDay(to2)} 앞까지만 올렸습니다. 처리한 뒤 다시 맞춰 보세요.`,1);}}   /* 바뀐 것이 없으면 서버에 쓰지 않음 */
  CW_AL_FW='';if(CW.alFail){CW.alFail='';cwAlShow();}   /* W553-04: 저장(또는 바뀐 것 없음)까지 됐으면 실패 안내 묶음을 풂 — 열린 목록의 상태 줄도 바로 지움 */
  try{window.__bcSig0=bcS;}catch(e){}   /* 방금 비교한 편 자료(시작 때)를 기준값으로 — 같은 자료로 다시 자동 비교하지 않게 */
  return {items,lo,hi,posted};}
/* W549-03 · 05: 이번에 비교한 로테이션의 객실 동반 알림 번호(동반 켬 · 끔 둘 다)와 3.116.0 페어링 단위 옛 번호 — 목록에 없으면 서버가 시각과 상관없이 닫음 */
function cwCabChk(C,to2){const o=[],pp=[],df=[],dp=[];for(const g of C||[]){if(g.at>=to2){const b='cab:'+g.gk.replace(/[^A-Za-z0-9|:\-_.]/g,'_');for(const c of [0,1])df.push((b+'-'+c).slice(0,90));dp.push(...(g.pairs||[]));continue;}pp.push(...(g.pairs||[]));const b='cab:'+g.gk.replace(/[^A-Za-z0-9|:\-_.]/g,'_');for(const c of [0,1]){o.push((b+'-'+c).slice(0,90));for(const x of g.old)if(x.dep<to2)o.push(('cab:'+x.k+':'+Math.round(x.dep/6e4)+'-'+c).slice(0,90));}}return {ids:[...new Set(o)].slice(0,4000),pairs:[...new Set(pp)].slice(0,4000),dfr:[...new Set(df)].slice(0,4000),dfrp:[...new Set(dp)].slice(0,4000)};}   /* W551-03: 500건 뒤로 미룬 로테이션(dfr · dfrp)은 서버가 닫지 않음 */   /* W550-06: 옛 알림은 페어링 번호(info.pair)로도 찾음 */
const cwHash=t=>{let h=0x811c9dc5,g=0;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);h=Math.imul(h^c,16777619);g=(g*31+c)|0;}return t.length+':'+(h>>>0).toString(36)+':'+(g>>>0).toString(36);};
/* W551-01: 다른 메뉴를 보고 있을 때 저장했으면 옆 메뉴 「편성 필요」 건수만 다시 셈(열린 변경 + 인사 · 휴가 변동) */
/* W552-02: 두 조회가 모두 되어야 합계 확정 — 하나라도 실패하면 마지막 정상 숫자에 「?」(alStale)를 붙이고 10초 뒤 다시 */
let cwAlRT=0;function cwAlRetry(){if(cwAlRT)return;cwAlRT=setTimeout(()=>{cwAlRT=0;if(GS&&GS.on&&cwCan('view'))cwAlCnt();},10e3);}
/* W553-03: 건수 조회는 순번(CW_ALG)을 함께 씀 — 새 저장 · 조회보다 먼저 보낸 응답은 성공 · 실패 모두 버림 · 최신 조회가 되면 다시 시도 예약을 취소 */
/* W553-01: 「처리할 것」 목록도 같은 응답으로 고침 — 조회가 복구되면 열린 목록과 옆 메뉴가 같은 결과(CW_ALA = 목록에 반영한 마지막 순번) */
let CW_ALG=0,CW_ALA=0;
function cwAlPut(g,r,h,fresh){const cur=g===CW_ALG;fresh=fresh&&CW.alOf!=='todo';   /* W554-04: 이미 「처리할 것」 목록이 있으면(같은 탭 다시 누름 등) 조회 실패에도 지난 목록 유지 — 처음 열 때 · 「처리한 것」 뒤에만 오류 화면 */
  if(cur){if(r.ok&&h.ok){CW.alN=r.rows.length+h.rows.length;CW.alStale=0;if(cwAlRT){clearTimeout(cwAlRT);cwAlRT=0;}}else{CW.alStale=1;cwAlRetry();}}
  if(CW.alSt==='done'||g<=CW_ALA||(!cur&&!fresh))return cur;CW_ALA=g;
  if(r.ok){CW.al=r.rows;CW.alOf='todo';CW.err=null;CW.alErr2=0;}else if(fresh||!Array.isArray(CW.al)||CW.alOf!=='todo'){CW.alOf='';CW.al=null;CW.err=r.err||'불러오지 못했습니다.';CW.alErr2=0;}else CW.alErr2=1;   /* 목록이 있으면 그대로 두고 「다시 불러오는 중」 */
  if(h.ok){CW.hc=h.rows;CW.hcErr=0;}else{if(fresh||!Array.isArray(CW.hc))CW.hc=[];CW.hcErr=1;}return cur;}
/* 「처리할 것」을 보고 있고 불러오는 중이 아니면 목록도 다시 그림(처리한 것 · 다른 메뉴면 화면 유지 · 옆 메뉴만) */
function cwAlShow(){const p=$('pCrw');if(!p||p.hidden)return;if(CW.view==='al'&&CW.alSt!=='done'&&CW.drawn===CW.seq)cwDraw();cwSide();}
async function cwAlCnt(){const g=++CW_ALG,[r,h]=await Promise.all([gApi('GET','crew/alerts'),gApi('GET','crew/hrconf')]);if(!cwAlPut(g,r,h,0))return;cwAlShow();}
/* W553-04: 같은 편 자료 · 같은 오류의 연속 실패는 한 번만 안내 — 이후는 「편성 필요」 목록 위 상태 줄(CW.alFail)로. 저장되거나 바차트를 새로 고치면 풂 */
let CW_AL_BCS='',CW_AL_FW='';
function cwAlFail(quiet,what){const was=CW.alFail;CW.alFail=what;CW_AL_T=Date.now();if(was!==what)cwAlShow();   /* W553-04: 열린 목록에 재시도 상태 줄을 바로 · W554-05: 다음 시도는 실패를 받은 때부터 셈 */const key=CW_AL_BCS+'|'+what;if(!quiet&&key!==CW_AL_FW){CW_AL_FW=key;noticeMsg(`${what} 바차트 비교 결과를 저장하지 않았습니다. 자동으로 다시 시도합니다(「편성 필요 → 바차트와 다시 맞춰 보기」로 바로 다시 맞출 수도 있습니다).`,1);}return null;}
/* W480-11: 이 기기에서 바차트를 직접 수정한 뒤 30초 동안 더 고치지 않으면 한 번 비교(스케줄 담당 · 로그인). 팀 공유로 받은 변경 · 보기 설정은 제외 — 편 자료(패턴 · 편별 변경)가 실제로 바뀐 때만 */
const cwBcSig=()=>{try{const t=JSON.stringify([DB.pats,DB.inst,(typeof chxList==='function'?chxList():[]).map(x=>[x.id,x.kind,x.fn,x.fr,x.to,x.dep,x.arr,x.ef,x.et,x.dow,x.ty,x.fp||'',x.fcc?1:0])]);   /* W546-06: 부정기 · 전세 · 페리(DB.chx)의 유효 편도 비교 기준에 */let h=0x811c9dc5,g=0;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);h=Math.imul(h^c,16777619);g=(g*31+c)|0;}return t.length+':'+(h>>>0).toString(36)+':'+(g>>>0).toString(36);}catch(e){return '';}};   /* W482-04: 전체 글자를 모두 대조(두 가지 해시) — 20분 → 30분 같은 한 글자 변경도 잡음 */
(()=>{let seen=0;setInterval(async()=>{try{if(!GS||!GS.on||typeof genLegs!=='function'||CW_AL_N)return;   /* W554-05: 비교가 진행 · 대기 중이면 다음 주기에 */const e=window.__bcEditT||0,now=Date.now();let r;
  if(e&&e>seen&&now-e>=30e3){if(CW.alFail&&now-CW_AL_T<10e3)return;   /* W553-04: 저장이 실패했으면 10초 간격으로 다시 */seen=e;
  const g=cwBcSig();if(!g||g===(window.__bcSig0||''))return;   /* 편 자료가 그대로면(보기 설정 등) 비교하지 않음 */
  if(!CW.cfg){const c=await gApi('GET','crew/cfg');if(!c.ok)return;CW.cfg=c;}if(!cwCan('plan'))return;const g0=window.__bcSig0;window.__bcSig0=g;CW_AL_T=Date.now();r=await cwAlScan(0);if(!r){window.__bcSig0=g0;seen=0;}}
  else if(CW.alFail&&now-CW_AL_T>=30e3&&CW.cfg&&cwCan('plan')){r=await cwAlScan(0);}   /* W553-04: 「다시 맞춰 보기」 저장이 실패했으면 30초 뒤 자동으로 다시 */
  else return;   /* W548-01 · 05: 비교 · 저장이 안 됐으면 다음 주기에 다시 */if(r&&r.posted&&(!$('pCrw')||$('pCrw').hidden))CW.alStale=1;   /* W552-01: 바차트 등 다른 화면에서 저장이 끝났으면 승무원 스케줄로 돌아올 때 다시 셈 */if(r&&$('pCrw')&&!$('pCrw').hidden){if(r.posted&&CW.view==='al'&&CW.alSt!=='done')cwLoad();else if(r.posted)cwAlCnt();else cwSide();}   /* W550-02: 저장했고 지금 「편성 필요」 목록을 보고 있으면 목록 · 건수를 다시 읽음(다른 화면으로 갔으면 그대로) */}catch(e){}},5e3);})();
(()=>{const s0=()=>{try{if(window.__bcSig0==null&&typeof DB!=='undefined'&&DB&&DB.pats)window.__bcSig0=cwBcSig();}catch(e){}};setTimeout(s0,3000);})();   /* 기준값 = 마지막으로 비교(또는 처음 연)한 때의 편 자료 */
async function cwAlLoad(k){const done=CW.alSt==='done';   /* W554-03: 탭은 시작할 때 기준 — 저장 중 「처리한 것」으로 옮겨도 저장 뒤에는 미처리 건수를 셈 */if(CW.alScanNow&&!done){CW.alScanNow=0;await cwAlScan(0);}
  if(done){const r=await gApi('GET','crew/alerts?st=done');if(k!==CW.seq)return;CW.al=r.ok?r.rows:null;CW.alOf='done';CW.hc=[];CW.hcErr=0;CW.alErr2=0;CW.err=r.ok?null:r.err;return;}
  const g=++CW_ALG,[r,h]=await Promise.all([gApi('GET','crew/alerts'),gApi('GET','crew/hrconf')]);cwAlPut(g,r,h,1);   /* W553-02: 저장 중 다른 메뉴로 옮겨도 건수는 반영(지금 「처리한 것」이면 완료 목록은 덮지 않음) */
  if(k!==CW.seq)cwAlShow();}   /* W554-01: 저장 중 다른 화면에 갔다가 「처리할 것」으로 돌아와 있으면 새 카드도 바로 그림 */
const CW_ALK={add:['추가편','plan'],cnl:['결항','cancel'],time:['시각 변경','pub'],type:['기재 변경','done'],cab:['객실 동반 변경','pub']};
function cwAl(el){$('cwTtl').textContent='편성 필요';$('cwBar').innerHTML=`<button class="btn sm" data-cw="alscan">바차트와 다시 맞춰 보기</button>`;const A=CW.al,ch=(v,l)=>`<button class="wkpick sm" data-cw="alst" data-v="${v}" aria-pressed="${(CW.alSt||'')===v}">${l}</button>`;
  const st=CW.alSt!=='done'?[CW.alFail?`${esc(CW.alFail)} 바차트 비교 결과를 저장하지 않았습니다 — 30초 안에 자동으로 다시 시도합니다.`:'',CW.alErr2?'바차트 변경 목록 조회 실패 — 마지막으로 불러온 목록이며 10초 뒤 다시 조회합니다.':'',CW.hcErr?'인사 · 휴가 변동 조회 실패 — 10초 뒤 다시 조회합니다.':''].filter(Boolean).map(t=>`<p class="cwbusy">${t}</p>`).join(''):'';   /* W553-01 · 04: 일부 조회 실패 · 저장 재시도 상태 */
  if(!A){el.innerHTML=`${st}<div class="gwempty"><p>${esc(CW.err||'불러오지 못했습니다.')}</p>${CW.alSt!=='done'&&CW.alStale?'<p class="msg">10초 뒤 다시 불러옵니다.</p>':''}</div>`;return;}
  const row=a=>{const I=a.info,[nm,cl]=CW_ALK[a.kind]||[a.kind,'plan'],when=`${cwDay(I.dep)} ${cwHm(I.dep)}`,soon=I.dep-cwNow()<48*cwH;
    const dm=v=>`${v>0?'+':''}${Math.round(v/6e4)}분`,what=a.kind==='time'?`출발 ${cwHm(I.dep0)} → <b>${cwHm(I.dep)}</b>${I.dep!==I.dep0?`(${dm(I.dep-I.dep0)})`:''} · 도착 ${cwHm(I.arr0)} → <b>${cwHm(I.arr)}</b>${I.arr!==I.arr0?`(${dm(I.arr-I.arr0)})`:''}`:a.kind==='type'?`${esc(I.ty0)} → <b>${esc(I.ty)}</b>${I.fl?' · 자격 묶음이 달라 운항승무원 자격 다시 확인':' · 같은 자격 묶음(좌석 · 객실 인원 확인)'}`:a.kind==='cab'?(I.cab?`${I.np?`같은 로테이션 페어링 ${I.np}개 · `:''}`+'페리에 객실승무원 동반이 켜짐 — 「페어링 열기 → 수정」에서 사무장 · 객실 자리를 늘린 뒤 배정해 주세요(기존 배정은 그대로).':`${I.np?`같은 로테이션 페어링 ${I.np}개 · `:''}`+'객실승무원 동반이 꺼짐(기장 · 부기장만) — 「페어링 열기 → 수정」에서 사무장 · 객실 자리를 줄이고 배정을 해제해 주세요(기존 배정은 그대로).'):a.kind==='add'?`${cwHm(I.dep)} ~ ${cwHm(I.arr)}${I.irr?' · 부정기':''}`:I.code?`페어링 ${esc(I.code)}`:'';
    const acts=CW.alSt==='done'?`<small class="msg">${esc(a.how||'')} · ${esc(a.doneBy||'')} <span class="tnd">${a.doneT?cwDay(a.doneT):''}</span></small>`:cwCan('plan')?(a.kind==='add'?`<button class="btn sm pri" data-cw="aladd" data-id="${esc(a.id)}">페어링 생성 · 자동 배정${soon?'(대기 호출)':''}</button>`:I.pair&&a.kind==='cab'?`<button class="btn sm pri" data-cw="alopen" data-v="${esc(I.pair)}">페어링 열기</button>`:I.pair?`<button class="btn sm pri" data-cw="alfix" data-id="${esc(a.id)}">${a.kind==='time'?'시각 반영':a.kind==='type'?'기재 반영':'페어링 취소'}</button><button class="btn sm" data-cw="alopen" data-v="${esc(I.pair)}">페어링 열기</button>`:'')+`<button class="btn sm" data-cw="aldone" data-id="${esc(a.id)}">처리 완료</button>`:'';
    return `<div class="cwal${soon&&CW.alSt!=='done'?' soon':''}"><div>${cwPill(cl,nm)} <b>${esc(I.fn)}</b> ${esc(I.from)} → ${esc(I.to)} <span class="tnd">${when}</span><p class="msg">${what}${I.n?` · 배정된 승무원 ${I.n}명`:''}${soon&&CW.alSt!=='done'?' · 48시간 안':''}</p></div><div class="cwda">${acts}</div></div>`;};
  el.innerHTML=`<div class="wkchips">${ch('','처리할 것')}${ch('done','처리한 것')}</div>${st}<p class="msg">바차트(통제 · 영업이 함께 쓰는 PDC)에서 확정된 달의 편이 추가 · 결항 · 시각 변경 · 기재 변경되면 여기에 쌓입니다. 바차트에서 되돌리면 저절로 닫힙니다.</p>${CW.alSt!=='done'&&(CW.hc||[]).length?`<h4 class="cwhcH">인사 · 휴가 변동으로 바꿔야 할 근무 ${cwN(CW.hc.length)}건 <small class="msg">입사 전 · 휴직 · 퇴직 · 정직 기간에 남아 있는 배정</small></h4>${CW.hc.map(c=>`<div class="cwal${c.s-cwNow()<48*cwH?' soon':''}"><div>${cwPill('cancel','인사 · 휴가 변동')} <b>${esc(c.nm)}</b> ${esc(c.code)} · ${CW_POS[c.pos]||esc(c.pos)} <span class="tnd">${cwDay(c.s)} ${cwHm(c.s)}</span><p class="msg">${esc(c.why)} · ${c.st==='pub'?'확정된 근무':'작성 중'}</p></div><div class="cwda">${cwCan('plan')?`<button class="btn sm pri" data-cw="hcfix" data-id="${esc(c.id)}">자동 교체</button><button class="btn sm" data-cw="hcopen" data-id="${esc(c.id)}">페어링 열기</button>`:''}</div></div>`).join('')}<h4 class="cwhcH">바차트 변경</h4>`:''}${A.map(row).join('')||'<p class="msg">처리할 변경이 없습니다.</p>'}`;}
/* 시각 변경 · 기재 변경 · 결항 → 그 페어링에 반영(배정된 승무원은 서버가 사람마다 규정 · 겹침 · 기종을 다시 점검 — 안 맞으면 바꾸지 않음) */
async function cwAlFix(id){const a=(CW.al||[]).find(x=>x.id===id);if(!a)return;const I=a.info;
  const g=await gApi('GET',`crew/pairs?from=${I.dep-2*cwDy}&to=${I.dep+cwDy}`);if(!g.ok){noticeMsg(g.err||'페어링을 불러오지 못했습니다.',1);return;}
  const P=(g.rows||[]).find(x=>x.id===I.pair&&x.st==='open');if(!P){noticeMsg('페어링을 찾지 못했습니다. 이미 취소되었으면 「처리 완료」를 눌러 주세요.',1);return;}
  const L=(P.legs||[]).map(l=>Object.assign({},l)),n=(P.crew||[]).filter(c=>c.st!=='cancel').length,pubN=(P.crew||[]).filter(c=>c.st==='pub').length,done=(how,x)=>gApi('POST',`crew/alerts/${encodeURIComponent(x||id)}`,{how});
  if(a.kind==='cnl'){const C=new Map((cwBcLegs(P.s-cwDy,P.e+cwDy)||[]).map(l=>[l.k,l])),op=L.filter(l=>!l.dh),left=op.filter(l=>l.k&&C.has(l.k)&&!C.get(l.k).cnl);
    if(left.length){noticeMsg(`${P.code}에 운항하는 구간(${left.map(l=>l.fl).join(' · ')})이 남아 있어 자동으로 반영할 수 없습니다. 「페어링 열기」에서 구간을 수정해 주세요.`,1);return;}
    if(!await ask(`${P.code} 페어링(${op.map(l=>l.fl).join(' · ')})을 취소하시겠습니까?${n?`\n배정된 승무원 ${n}명의 근무도 함께 취소됩니다.${pubN?` 확정된 ${pubN}명에게는 취소 알림이 갑니다.`:''}`:''}`))return;
    const r=await gApi('POST',`crew/pairs/${P.id}/del`,{all:1});if(!r.ok){noticeMsg(r.err||'취소하지 못했습니다.',1);return;}const how=`페어링 ${P.code} 취소 · 배정 ${r.n||0}명 취소`;for(const x of (CW.al||[]).filter(x=>x.info&&x.info.pair===P.id))await gApi('POST',`crew/alerts/${encodeURIComponent(x.id)}`,{how});   /* 같은 페어링의 다른 알림(왕복 반대편 결항 · 시각)도 함께 닫음 */noticeMsg(`${P.code} 페어링을 취소했습니다.`);cwLoad();return;}
  const b={rev:P.rev,code:P.code,rot:P.rot,kind:P.kind,s:P.s,e:P.e,legs:L,comp:P.comp,restCls:P.restCls,ccExtra:P.ccExtra,acType:P.acType,base:P.base,need:P.need,note:P.note};let q='';
  if(a.kind==='time'){const T=(CW.al||[]).filter(x=>x.kind==='time'&&x.info&&x.info.pair===P.id),s0=P.s,e0=P.e,f0=L[0]&&L[0].dep,l0=L.length&&L[L.length-1].arr;   /* 같은 페어링의 시각 변경(같은 기재의 다음 편 지연 등)은 한꺼번에 */
    for(const x of T){const i=L.findIndex(l=>l.k===x.k);if(i<0){noticeMsg(`페어링에서 ${x.info.fn}편을 찾지 못했습니다. 「페어링 열기」에서 확인해 주세요.`,1);return;}L[i].dep=x.info.dep;L[i].arr=x.info.arr;}
    b.s=s0+(L[0].dep-f0);b.e=e0+(L[L.length-1].arr-l0);   /* 출근(출발 전) · 퇴근(도착 뒤) 간격은 그대로 */
    if(L.some((l,j)=>!(l.arr>l.dep)||(j&&l.dep<L[j-1].arr))){const nx=L.findIndex((l,j)=>j&&l.dep<L[j-1].arr);noticeMsg(`바뀐 시각이 ${nx>0?`다음 구간 ${L[nx].fl}(${cwHm(L[nx].dep)} 출발)`:'앞뒤 구간'}과 겹칩니다. 바차트에서 그 편 시각도 수정한 뒤 다시 맞춰 보거나, 「페어링 열기」에서 고쳐 주세요.`,1);return;}
    q=`${P.code}의 시각을 바꾸시겠습니까?\n${T.map(x=>`${x.info.fn} ${cwHm(x.info.dep0)} → ${cwHm(x.info.dep)}(도착 ${cwHm(x.info.arr)})`).join('\n')}`;}
  else{const C=new Map((cwBcLegs(P.s-cwDy,P.e+cwDy)||[]).map(l=>[l.k,l])),tyO=l=>(CREWA.DEF.typeOf[l.ty]||l.ty),diff=L.filter(l=>!l.dh&&l.k&&C.has(l.k)&&tyO(C.get(l.k))!==I.ty);   /* W482-05: 페어링에 기종은 하나 — 운항 구간이 모두 같은 기종으로 바뀐 때만 */
    if(diff.length){noticeMsg(`${P.code}의 다른 구간(${diff.map(l=>`${l.fl} ${tyO(C.get(l.k))}`).join(' · ')})은 ${I.ty}가 아니라 자동으로 반영할 수 없습니다. 「페어링 열기」에서 기종이 다른 구간을 별도 페어링으로 나눠 주세요.`,1);return;}
    b.acType=I.ty;q=`${P.code}의 기재를 ${I.ty0} → ${I.ty}로 바꾸시겠습니까?`;}
  if(!await ask(q+(n?`\n배정된 승무원 ${n}명은 바뀐 내용으로 규정 · 기종 자격을 다시 점검합니다.${pubN?` 확정된 ${pubN}명은 다시 확인을 받아야 합니다.`:''}`:'')))return;
  const r=await gApi('POST',`crew/pairs/${P.id}`,b);
  if(!r.ok){const B=r.bad||[];noticeMsg(B.length?`바꾼 내용으로는 배정을 유지할 수 없는 사람이 있어 반영하지 않았습니다: ${B.slice(0,5).map(x=>`${x.nm}(${x.why})`).join(', ')}${B.length>5?` 외 ${B.length-5}명`:''}. 「페어링 열기」에서 사람을 바꾼 뒤 다시 반영해 주세요.`:(r.err||'반영하지 못했습니다.'),1);return;}
  const how=`페어링 ${P.code} ${a.kind==='time'?'시각':'기재'} 반영`;for(const x of (CW.al||[]).filter(x=>x.kind===a.kind&&x.info&&x.info.pair===P.id))await done.call(null,how,x.id);noticeMsg(`${P.code}에 반영했습니다.`);cwLoad();}
/* 추가편 → 페어링 생성 → 자동 배정(48시간 안이면 그 시간의 자택 대기 승무원을 먼저 호출) → 작성 중 저장 */
async function cwAlAdd(id){const a=(CW.al||[]).find(x=>x.id===id);if(!a)return;const I=a.info,lo=I.dep-2*cwDy,hi=I.dep+3*cwDy,L=cwBcLegs(lo,hi);if(!L)return;
  const S=await cwPaged(`crew/pairs?lite=1&from=${lo-2*cwDy}&to=${hi+2*cwDy}`);if(S.err){noticeMsg(S.err,1);return;}const cov=new Set(S.rows.flatMap(p=>(p.legs||[]).filter(l=>l.k&&!l.dh).map(l=>l.k)));const ex=S.rows.find(p=>(p.legs||[]).some(l=>l.k===a.k&&!l.dh));if(ex){noticeMsg(`이 편은 이미 페어링 ${ex.code}에 들어 있습니다. 페어링에서 배정을 확인한 뒤 「처리 완료」를 눌러 주세요.`,1);CW.d0=cwStart(a.info.dep);CW.sel=ex.id;CW.back='al';CW.cand=null;CW.pos='';CW.view='pd';cwLoad();return;}
  const R=CREWA.pairGen(L,cwAuto(),{tz:cwBcTz(I.dep),covered:cov}).filter(r=>r.duties.some(d=>d.legs.some(l=>l.k===a.k)));if(!R.length){noticeMsg('이 편으로 규정에 맞는 페어링을 만들지 못했습니다. 페어링 등록에서 직접 만들어 주세요.',1);return;}
  const r0=R[0];if(r0.bad||r0.chk){noticeMsg(`${r0.code}: ${r0.bad||r0.chk} 페어링 등록에서 직접 만들어 주세요.`,1);return;}const rows=cwRowsOf(r0);if(!await ask(`${r0.code} 페어링(${r0.duties.flatMap(d=>d.legs.filter(l=>!l.dh).map(l=>l.fl)).join(' · ')})을 만들고 자동 배정하시겠습니까?`))return;
  const pr=await gApi('POST','crew/pairs',{rows});if(!pr.ok){noticeMsg(pr.err||'페어링을 만들지 못했습니다.',1);return;}const PID={};rows.forEach((x,i)=>PID[x.code]=pr.ids[i]);
  const [pp,du]=await Promise.all([gApi('GET','crew/people'),cwDuW(r0.s-36*cwDy,r0.e+40*cwDy)]);const busy={};for(const x of du.rows||[])(busy[x[1]]=busy[x[1]]||[]).push({id:x[0],kind:x[2],s:x[3],e:x[4],comp:x[8],restCls:x[9],ccExtra:x[10],acType:x[11],legs:x[12].map(l=>({dep:l[0],arr:l[1],from:l[2],to:l[3],dh:l[4]}))});
  const o=CREWA.roster({rots:[r0],crew:(pp.rows||[]).filter(x=>x.on),busy,from:cwMonth(r0.s,0),to:cwMonth(r0.s,1)},cwAuto(),{tz:cwBcTz(r0.s),callout:I.dep-cwNow()<48*cwH?1:0});
  const ar=o.asg.flatMap(x=>r0.duties.map((d,j)=>({pair:PID[d.code],pos:x.pos,uid:x.uid,sby:(x.sbys?x.sbys[j]:x.sby)||undefined})));   /* W516-02: 대기 번호는 그 대기와 겹치는 근무에만 */let n=0;if(ar.length){const r=await gApi('POST','crew/plan',{rows:ar});if(!r.ok){noticeMsg(`페어링 ${r0.code}는 만들었지만 배정을 저장하지 못했습니다: ${r.err||'오류'}. 알림은 그대로 두었습니다 — 페어링에서 배정해 주세요.`,1);cwLoad();return;}n=r.n;}   /* W480-07: 배정 저장이 실패하면 알림을 닫지 않음 */
  /* W490-02: 모든 자리가 채워졌을 때만 알림을 닫음 — 빈 자리가 남으면 알림을 두고 페어링에서 수동 배정 뒤 「처리 완료」 */
  const gap=o.open.reduce((s,x)=>s+x.n,0),full=!gap&&n===ar.length;
  if(full)await gApi('POST',`crew/alerts/${encodeURIComponent(id)}`,{how:`페어링 ${r0.code} 생성 · 자동 배정 ${n}명`});
  noticeMsg(full?`페어링 ${r0.code}를 만들고 ${n}명을 배정했습니다(작성 중). 확정은 스케줄 계획에서 해 주세요.`:`페어링 ${r0.code}를 만들고 ${n}건을 배정했습니다(작성 중). 빈 자리${gap?` ${gap}자리`:''}가 남아 알림은 그대로 두었습니다 — 페어링에서 수동 배정한 뒤 「처리 완료」를 눌러 주세요.`,full?0:1);cwLoad();}
/* ── 3.49.0 승무원 명부: 등급 · 기종(운항) · 보직자 월 편성 한도 · 인사 변동으로 근무할 수 없는 기간(입사 전 · 휴직 · 퇴직 · 정직 — 인사 발령에서 옴) ── */
const CW_RK={fc:['CAP','FO'],cc:['PUR','CC']},CW_TYS=['B738','B38M','A332','A333','A339','B77W'];
function cwRs(el){$('cwTtl').textContent='승무원 명부';const P0=CW.rsP;if(!P0){el.innerHTML=`<div class="gwempty"><p>${esc(CW.err||'명부를 불러오지 못했습니다.')}</p></div>`;return;}
  const q=(CW.rsQ||'').trim(),F=cwPeople().filter(p=>(!q||(p.nm||'').includes(q))&&(!CW.rsF||(CW.rsF==='cap'?p.cap>0:CW.rsF==='away'?(p.away||[]).length:CW.rsF==='nq'?(p.job==='fc'&&!(p.types||[]).length):1))),PG=60,pgN=Math.max(1,Math.ceil(F.length/PG)),pg=Math.min(CW.rsPg||0,pgN-1),V=F.slice(pg*PG,pg*PG+PG);CW.rsPg=pg;
  const ch=(v,l)=>`<button class="wkpick sm" data-cw="rsf" data-v="${v}" aria-pressed="${(CW.rsF||'')===v}">${l}</button>`,ed=cwCan('plan');
  const pager=pgN>1?`<div class="cwpager"><button class="btn sm" data-cw="rspg" data-v="-1" aria-label="이전 쪽"${pg?'':' disabled'}>◀</button><span class="tnd">${pg+1} / ${pgN}쪽</span><button class="btn sm" data-cw="rspg" data-v="1" aria-label="다음 쪽"${pg<pgN-1?'':' disabled'}>▶</button><small class="msg">${cwN(F.length)}명</small></div>`:'';
  const aw=p=>(p.away||[]).map(a=>`<span class="gwpill cw-cancel">${esc(a[2])}</span>`).join(' ');
  const row=p=>{const E=CW.rsEd===p.uid;if(!E){const ty=p.job==='fc'?((p.types||[]).map(esc).join(' · ')||'<span class="cwwarn">자격 미지정</span>'):'',A=aw(p);   /* 3.51.5: 휴대폰은 카드(빈 칸은 숨김) — data-l = 칸 이름 */
    return `<tr><td><b>${esc(p.nm)}</b><small>${esc(p.dept||'')}${p.base?' · '+esc(p.base):''}</small></td><td data-l="등급">${CW_POS[p.rank]||p.rank||'—'}</td><td data-l="기종 자격"${ty?'':' class="cwz"'}>${ty||'—'}</td><td data-l="월 한도" class="cwnw${p.cap?'':' cwz'}">${p.cap?`<b>${p.cap}시간</b>`:'—'}</td><td data-l="근무할 수 없는 기간"${A?'':' class="cwz"'}>${A||'—'}</td><td>${ed?`<button class="btn sm" data-cw="rsed" data-v="${esc(p.uid)}">수정</button>`:''}</td></tr>`;}
    const X=CW.rsX;return `<tr class="cwrsed"><td><b>${esc(p.nm)}</b><small>${esc(p.dept||'')}</small></td><td colspan="5"><div class="wkchips">${CW_RK[p.job].map(r=>`<button class="wkpick sm" data-cw="rsrk" data-v="${r}" aria-pressed="${X.rank===r}">${CW_POS[r]}</button>`).join('')}</div>
      ${p.job==='fc'?`<div class="wkchips">${CW_TYS.map(t=>`<button class="wkpick sm" data-cw="rsty" data-v="${t}" aria-pressed="${X.types.includes(t)}">${t}</button>`).join('')}</div>`:''}
      <label class="rqfld cwcap"><span class="rqlb">보직자 월 편성 한도(시간, 0 = 없음)</span><input id="cwRsCap" type="number" min="0" max="200" step="1" value="${X.cap||0}"></label>
      <div class="ctacts"><button class="btn sm pri" data-cw="rssave">저장</button><button class="btn sm" data-cw="rsx">닫기</button></div></td></tr>`;};
  el.innerHTML=`${cwFilt()}<div class="wkchips">${ch('','전체')}${ch('cap','보직자(월 한도)')}${ch('away','근무할 수 없는 기간 있음')}${ch('nq','기종 자격 미지정')}</div>
    <div class="cwlgq cwbdq"><input id="cwRsQ" maxlength="20" placeholder="승무원 이름 검색" value="${esc(q)}">${q?'<button class="btn sm" data-cw="rsqx">삭제</button>':''}</div>
    <p class="msg">근무할 수 없는 기간은 인사 발령(입사 · 휴직 · 복직 · 퇴직 · 징계 정직)에서 자동으로 옵니다. 자동 배정 · 수동 배정 모두 이 기간은 빼고, 보직자는 월 한도까지만 배정합니다.</p>
    ${pager}<table class="mytbl cwrs"><thead><tr><th>승무원</th><th>등급</th><th>기종 자격</th><th>월 한도</th><th>근무할 수 없는 기간</th><th></th></tr></thead><tbody>${V.map(row).join('')||'<tr><td colspan="6">조건에 맞는 승무원이 없습니다.</td></tr>'}</tbody></table>${pager}`;}
/* W512-04: 근무는 앞 36일 ~ 다음 달 끝(+40일)까지 — 조회가 100일까지라 나눠 읽고 겹친 줄은 하나로(다음 달 기존 근무까지 월 한도 계산에 넣음) */
async function cwDuW(a,b){const R=[],seen=new Set();for(let f=a;f<b;f+=90*cwDy){const r=await cwPaged(`crew/duties?from=${f}&to=${Math.min(b,f+90*cwDy)}`);if(r.err)return r;for(const x of r.rows||[])if(!seen.has(x[0])){seen.add(x[0]);R.push(x);}}return {rows:R};}
async function cwRsSave(){const p=(CW.rsP||[]).find(x=>x.uid===CW.rsEd),X=CW.rsX;if(!p||!X)return;const cv=String(($('cwRsCap')||{}).value||'').trim(),keep=cv==='',cap=keep?(p.cap||0):Number(cv);if(!keep&&(!/^\d+$/.test(cv)||!(cap>=0&&cap<=200))){   /* W512-05: 비우면 기존 한도 유지 — 0은 직접 입력할 때만 */noticeMsg('월 편성 한도는 0 ~ 200 사이의 정수(시간)로 입력해 주세요.',1);return;}
  const r=await gApi('POST','crew/people',{rows:[Object.assign({uid:p.uid,rank:X.rank,types:X.types},keep?{}:{cap})]});if(!r.ok){noticeMsg((r.bad&&r.bad[0]&&r.bad[0][1])||r.err||'저장하지 못했습니다.',1);return;}Object.assign(p,{rank:X.rank,types:X.types,cap});CW.rsEd='';noticeMsg(`${p.nm}님 명부를 저장했습니다.`);cwDraw();}
/* 3.49.0 인사 · 휴가 변동으로 바꿔야 할 근무 → 자동 교체(배정 후보 1순위로) */
async function cwHcFix(id){const c=(CW.hc||[]).find(x=>x.id===id);if(!c)return;const cd=await gApi('GET',`crew/cand?pair=${encodeURIComponent(c.pair)}&pos=${c.pos}`);if(!cd.ok){noticeMsg(cd.err||'배정 후보를 불러오지 못했습니다.',1);return;}
  const b=(cd.rows||[]).find(x=>x.ok);if(!b){noticeMsg('규정에 맞는 교체 후보가 없습니다. 「페어링 열기」에서 직접 정해 주세요.',1);return;}
  if(!await ask(`${c.code} ${CW_POS[c.pos]||c.pos}: ${c.nm} → ${b.nm}(최근 28일 비행 ${cwHrs(b.ft28)})로 바꾸시겠습니까?${c.st==='pub'?`\n확정된 근무라 ${c.nm}님에게 취소 알림이 가고, ${b.nm}님의 새 배정은 작성 중으로 표시됩니다(스케줄 확정 때 알림).`:''}`))return;
  /* W490-04: 새 배정과 기존 배정 해제를 서버에서 한 번에(replace) — 새 배정이 안 되면 기존 배정과 이 카드는 그대로 */
  const a=await gApi('POST','crew/assign',{pair:c.pair,pos:c.pos,uid:b.uid,replace:c.id});
  noticeMsg(a.ok?`${c.code}: ${c.nm} → ${b.nm}로 바꿨습니다.`:`${b.nm}님으로 바꾸지 못했습니다(${a.err||'오류'}). ${c.nm}님 배정은 그대로 두었습니다 — 「페어링 열기」에서 직접 정해 주세요.`,!a.ok);cwLoad();}
window.__CW=CW;window.__cwLoad=()=>cwLoad();window.__cwDraw=()=>cwDraw();window.__cwT={cwAlT:v=>{if(v!=null)CW_AL_T=v;return [CW_AL_T,CW_AL_N];},cwAlCnt,cwAlFail,cwCabChk,cwAlScan,cwRowsOf,cwBcSig,cwMoRun,cwMoMatch,cwMoFill,cwPct,cwMvNeed};   // 시험용

/* ── 3.52.0 시연 모드(사장님 12/15 — 명부 1,735명은 그대로, 시연은 따로): 바차트 한 달 전체 기지로 페어링을 만들고 명부 승무원 + 모자란 인원은 화면 안에서만 만든 시연 승무원으로 자동 배정.
   서버에는 읽기만(명부 · 기존 근무) — 저장 0행, 새로 고침하면 사라짐 ── */
async function cwDmRun(){const k=CW.dmSeq=(CW.dmSeq||0)+1;await cwCfgSync();const [lo,hi]=cwDmRange(),L=cwBcLegs(lo-9*cwDy,hi+8*cwDy);
  if(!L){noticeMsg('바차트 자료를 불러오지 못했습니다. 바차트 화면을 한 번 연 뒤 다시 눌러 주세요.',1);return;}
  const st=m=>{CW.dmBusy=m;if(CW.view==='dm')cwDraw();return new Promise(r=>setTimeout(r,20));};const t0=Date.now();CW.dm=null;
  try{await st('페어링을 만드는 중…');const tz=cwBcTz(lo),R=CREWA.pairGen(L,cwAuto(),{from:lo,to:hi,tz}),inM=l=>!l.dh&&l.dep>=lo&&l.dep<hi,sel=R.filter(r=>!r.bad&&!r.chk&&r.duties.some(d=>d.legs.some(inM))),   /* W522-02: 이 달 운항 구간이 있는 로테이션 전부(전달에 시작한 것 포함) — 월간 편성과 같은 기준 */SB=CREWA.standbyGen(sel,cwAuto(),{from:lo,to:hi});
    const rots=sel.map(r=>Object.assign({},r,{kind:'flt'})).concat(SB);
    await st('명부 · 기존 근무를 읽는 중…');const [pp,du]=await Promise.all([gApi('GET','crew/people'),cwDuW(lo-36*cwDy,hi+40*cwDy)]);if(k!==CW.dmSeq)return;
    if(!pp.ok||du.err){CW.dmBusy='';noticeMsg(pp.err||du.err||'명부를 불러오지 못했습니다.',1);cwDraw();return;}
    const busy={};for(const x of du.rows||[])(busy[x[1]]=busy[x[1]]||[]).push({id:x[0],kind:x[2],s:x[3],e:x[4],comp:x[8],restCls:x[9],ccExtra:x[10],acType:x[11],legs:x[12].map(l=>({dep:l[0],arr:l[1],from:l[2],to:l[3],dh:l[4]}))});
    const NM={},real=pp.rows.filter(x=>x.on).map(x=>{NM[x.uid]=x.nm||'';return {uid:x.uid,job:x.job,rank:x.rank,base:x.base,types:x.types,on:1,cap:x.cap||0,away:x.away||[]};});
    const sz=CREWA.sizing(sel,cwAuto(),{from:lo,to:hi}),have={};real.forEach(c=>{const t=jpS(c.types),fl=c.job==='fc'?(Object.keys(CW_TY).find(f=>CW_TY[f].some(y=>t.includes(y)))||''):'*',kk=cwBaseOf(c.base)+'|'+fl+'|'+c.rank;have[kk]=(have[kk]||0)+1;});
    const add=[];let sq=0;for(const g of sz){const n=g.need-(have[g.base+'|'+g.fleet+'|'+g.pos]||0);for(let i=0;i<n;i++){const uid='demo'+(++sq);NM[uid]='시연 '+String(sq).padStart(4,'0');add.push({uid,job:g.job,rank:g.pos,base:g.base==='SEL'?'ICN':g.base,types:g.job==='fc'?CW_TY[g.fleet]:[],on:1,cap:0,away:[]});}}
    const inp={rots,crew:real.concat(add),busy,hist:{},fixed:{},from:lo,to:hi},S=CREWA.rosterInit(inp,cwAuto(),{tz}),Q=CREWA.rosterPlan(inp,S);
    for(let i=0;i<Q.length;i+=60){if(k!==CW.dmSeq)return;await st(`자동 배정 중… 로테이션 ${cwN(i)} / ${cwN(Q.length)}`);for(const r of Q.slice(i,i+60))CREWA.rosterOne(S,r);}
    const RM={};rots.forEach(r=>RM[r.code]=r);const P={};for(const a of S.out.asg){const r=RM[a.rot];(P[a.uid]=P[a.uid]||[]).push({s:r.s,e:r.e,rk:r.kind==='hsb'?'대기':r.rk,pos:a.pos,sb:r.kind==='hsb'});}
    const ppl=S.list.map(p=>({uid:p.uid,nm:NM[p.uid]||p.uid,demo:/^demo/.test(p.uid),job:p.job,rank:p.rank,base:p.base,ft:p.ft,days:p.inM,L:(P[p.uid]||[]).sort((a,b)=>a.s-b.s)})).sort((a,b)=>(a.base<b.base?-1:a.base>b.base?1:0)||(a.job<b.job?-1:a.job>b.job?1:0)||(a.nm<b.nm?-1:1));
    const ML=new Set(L.filter(l=>!l.dh&&l.dep>=lo&&l.dep<hi).map(l=>l.k)),CN=new Map();sel.forEach(r=>r.duties.forEach(d=>d.legs.filter(inM).forEach(l=>CN.set(l.k,(CN.get(l.k)||0)+1))));
    CW.dm={ym:cwYm(lo),legN:ML.size,legMiss:[...ML].filter(x=>!CN.has(x)).length,legDup:[...CN.values()].filter(n=>n>1).length,nRot:sel.length,nSb:SB.length,real:real.length,add:add.length,stats:CREWA.rosterStats(S,Q),asg:S.out.asg.length,ppl,ms:Date.now()-t0};CW.dmPg=0;
  }catch(e){console.error(e);noticeMsg('시연을 돌리지 못했습니다: '+(e.message||e),1);}
  if(k===CW.dmSeq){CW.dmBusy='';if(CW.view==='dm')cwDraw();}}
function cwDm(el){$('cwTtl').textContent='시연 모드';$('cwBar').innerHTML='';const [lo]=cwDmRange(),D=CW.dm&&CW.dm.ym===cwYm(lo)?CW.dm:null,busy=CW.dmBusy;
  const nav=`<div class="cwrange"><button class="btn sm" data-cw="dmmv" data-v="-1" aria-label="이전 달"${busy?' disabled':''}>◀</button><b>${cwYm(lo)}</b><button class="btn sm" data-cw="dmmv" data-v="1" aria-label="다음 달"${busy?' disabled':''}>▶</button></div>`;
  let h=`${nav}<p class="msg">바차트의 이 달 편 전체(모든 기지)로 페어링을 만들고, 명부 승무원에 모자란 인원은 화면 안에서만 만든 「시연」 승무원을 더해 자동 배정합니다. <b>서버에 저장하지 않습니다</b> — Cloudflare 저장량 0, 새로 고침하면 사라집니다. 실제 편성은 「월간 편성」에서 합니다.</p>
    <div class="ctacts dmtop"><button class="btn pri" data-cw="dmrun"${busy?' disabled':''}>${busy?esc(busy):D?'다시 돌리기':'시연 돌리기'}</button></div>`;
  if(D){const st=D.stats,pct=cwPct(st.open,st.seats).replace('%',''),J={fc:'운항',cc:'객실'},RK={CAP:'기장',FO:'부기장',PUR:'사무장',CC:'승무원'};
    const box=(l,v)=>`<div class="dmk"><small>${l}</small><b>${v}</b></div>`;
    h+=`<div class="dmks">${box('로테이션',cwN(D.nRot))}${box('필요 자리(근무별)',cwN(st.seats))}${box('배정률',pct+'%')}${box('빈 자리',cwN(st.open))}${box('명부 승무원',cwN(D.real)+'명')}${box('시연 추가',cwN(D.add)+'명')}</div>
      <p class="msg">대기 근무 ${cwN(D.nSb)}개 포함 · 배정 ${cwN(D.asg)}건 · 계산 ${Math.round(D.ms/100)/10}초</p>
      <p class="msg${D.legMiss||D.legDup?' apwarn':''}">이 달 운항편 ${cwN(D.legN)}편 중 ${cwN(D.legN-D.legMiss)}편 포함${D.legMiss?` · 빠진 편 ${cwN(D.legMiss)}편(규정을 넘거나 기지와 이어지지 않는 로테이션)`:''}${D.legDup?` · 두 번 들어간 편 ${cwN(D.legDup)}편`:''}</p>
      <div class="dmgrp"><b>기지 · 직군별 한 달 비행시간</b>${st.groups.map(g=>`<div><span>${esc(CW_BNM[g.base]||g.base)} · ${J[g.job]||g.job} ${RK[g.rank]||g.rank}</span><small>${cwN(g.n)}명(근무 ${cwN(g.used)}) · 평균 ${Math.round(g.ftAvg)}시간 · 최소 ${Math.round(g.ftMin)} ~ 최대 ${Math.round(g.ftMax)} · 편차 ${Math.round(g.ftSd*10)/10}</small></div>`).join('')}</div>`;
    const q=(CW.dmQ||'').trim(),F=D.ppl.filter(p=>(!CW.dmB||p.base===CW.dmB)&&(!CW.dmJ||p.job===CW.dmJ)&&(!q||p.nm.includes(q))),PG=60,pgN=Math.max(1,Math.ceil(F.length/PG)),pg=Math.min(CW.dmPg||0,pgN-1),V=F.slice(pg*PG,pg*PG+PG);CW.dmPg=pg;
    const ch=(k,v,l,cur)=>`<button class="wkpick sm" data-cw="${k}" data-v="${v}" aria-pressed="${(cur||'')===v}">${l}</button>`,bs=[...new Set(D.ppl.map(p=>p.base))];
    const pager=pgN>1?`<div class="cwpager"><button class="btn sm" data-cw="dmpg" data-v="-1" aria-label="이전 쪽"${pg?'':' disabled'}>◀</button><span class="tnd">${pg+1} / ${pgN}쪽</span><button class="btn sm" data-cw="dmpg" data-v="1" aria-label="다음 쪽"${pg<pgN-1?'':' disabled'}>▶</button><small class="msg">${cwN(F.length)}명</small></div>`:`<small class="msg">${cwN(F.length)}명</small>`;
    const dt=x=>{const d=new Date(x.s+cwTz());return `${d.getUTCMonth()+1}/${d.getUTCDate()}`;};
    h+=`<div class="wkchips">${ch('dmb','','전체 기지',CW.dmB)}${bs.map(b=>ch('dmb',b,esc(CW_BNM[b]||b),CW.dmB)).join('')}</div><div class="wkchips">${ch('dmj','','전체',CW.dmJ)}${ch('dmj','fc','운항',CW.dmJ)}${ch('dmj','cc','객실',CW.dmJ)}</div>
      <div class="cwlgq cwbdq"><input id="cwDmQ" maxlength="20" placeholder="승무원 이름 검색(Enter)" value="${esc(q)}">${q?'<button class="btn sm" data-cw="dmqx">삭제</button>':''}</div>${pager}
      <div class="dmppl">${V.map(p=>`<div class="dmrow"><div class="dmh"><b>${esc(p.nm)}</b>${p.demo?'<span class="gwpill">시연</span>':''}<small>${esc(CW_BNM[p.base]||p.base)} · ${RK[p.rank]||p.rank}</small><small class="dmn">근무 ${p.days}일 · 비행 ${Math.round(p.ft)}시간</small></div>
        <div class="dml">${p.L.length?p.L.map(x=>`<span class="dmc${x.sb?' sb':''}">${dt(x)} ${esc(String(x.rk).split('-').slice(0,3).join('-'))}</span>`).join(''):'<small class="msg">이 달 배정 없음</small>'}</div></div>`).join('')}</div>${pgN>1?pager:''}`;}
  else if(!busy)h+=`<div class="gwempty"><p>「시연 돌리기」를 누르면 이 달 전체를 계산합니다. 기지 · 승무원 수에 따라 수십 초 걸릴 수 있습니다.</p></div>`;
  el.innerHTML=h;}

/* ── 3.52.1 규정 값 설정(관리 권한): 회사 편성 규정 — 쇼업 · 휴무 · 연속 근무 · 승무시간 · 필요 인원 · 객실 편성 · 대기. 법정 한도(별표 18 · 19)는 시스템이 늘 점검 ── */
const CW_CF=[['출근 · 퇴근',[['showUp.dom','쇼업(국내선) — 첫 출발 몇 분 전','분'],['showUp.intl','쇼업(국제선) — 첫 출발 몇 분 전','분'],['debrief','근무 종료 — 마지막 도착 뒤','분']]],
  ['휴무 · 연속 근무',[['minOff','한 달 최소 휴무일','일'],['maxConsec','연속 근무일 상한','일']]],
  ['승무시간',[['ftCap.fc','운항승무원 한 달 승무시간 상한','시간'],['ftCap.cc','객실승무원 한 달 승무시간 상한','시간'],['target.fc','운항승무원 한 달 목표(균형 기준)','시간'],['target.cc','객실승무원 한 달 목표(균형 기준)','시간']]],
  ['필요 인원 계산',[['workDays','한 사람의 한 달 근무일','일'],['reserve','예비율(대기 · 병가 · 교육)','%']]],
  ['객실 편성',[['ccPer','좌석 몇 석당 객실승무원 1명','석'],['ccAdd.dom','회사 추가 인원 — 국내선','명'],['ccAdd.reg','회사 추가 인원 — 근거리 국제선','명'],['ccAdd.mid','회사 추가 인원 — 중거리','명'],['ccAdd.lh','회사 추가 인원 — 장거리','명']]],
  ['대기(스탠바이)',[['sby.per','그날 출발 로테이션 몇 개당 대기 1조','개']]]];
const cwCfGet=(o,k)=>k.split('.').reduce((a,x)=>a==null?a:a[x],o);
function cwCf(el){$('cwTtl').textContent='규정 값 설정';$('cwBar').innerHTML='';const A=cwAuto(),E=CW.cfE||(CW.cfE=JSON.parse(JSON.stringify(A))),D=CREWA.DEF;
  const val=k=>{let v=cwCfGet(E,k);if(v==null)return '';return k==='reserve'?Math.round(v*1000)/10:v;},def=k=>{const v=cwCfGet(D,k);return k==='reserve'?Math.round(v*1000)/10:v;};
  el.innerHTML=`<p class="msg">회사 편성 규정입니다. 월간 편성 · 시연 모드 · 편성 필요의 자동 계산에 씁니다. 비워 두면 괄호 안 기본값을 씁니다. 이미 배정된 근무는 바뀌지 않고, 다음 계산부터 적용됩니다.</p>
    <p class="msg">법정 한도(항공안전법 시행규칙 별표 18 · 19 — 비행근무시간 · 휴식 · 28일 승무시간 등)는 이 값과 관계없이 시스템이 늘 점검합니다.</p>
    ${CW_CF.map(([t,F])=>`<section class="mysec cfsec"><h4>${t}</h4><div class="cfgrid">${F.map(([k,l,u])=>`<label class="rqfld"><span class="rqlb">${l}</span><span class="cfin"><input type="number" data-cf="${k}" step="${k==='reserve'?'0.1':'1'}" value="${esc(String(val(k)))}" placeholder="${def(k)}"><small>${u} <span class="msg">(기본 ${def(k)})</span></small></span></label>`).join('')}</div></section>`).join('')}
    <p class="msg apwarn" id="cfM" role="status"></p><div class="ctacts"><button class="btn pri" data-cw="cfsave">저장</button><button class="btn" data-cw="cfdef">모두 기본값으로</button></div>`;}
async function cwCfSave(){const a={},m=$('cfM');let bad='';document.querySelectorAll('#cwMain [data-cf]').forEach(i=>{const k=i.dataset.cf,v=i.value.trim();if(v==='')return;let n=Number(v);if(!Number.isFinite(n)){bad=k;return;}if(k!=='reserve'&&!Number.isInteger(n)){bad='int';return;}if(k==='reserve')n=n/100;const [x,y]=k.split('.');if(y)(a[x]=a[x]||{})[y]=n;else a[x]=n;});
  if(bad){m.textContent=bad==='int'?'예비율 말고는 소수 없이 정수로 입력해 주세요.':'숫자로 입력해 주세요.';return;}const r=await gApi('POST','crew/cfg',{auto:a});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  const c=await gApi('GET','crew/cfg');if(c.ok)CW.cfg=c;CW.cfE=null;CW.moGen=null;CW.moOut=null;CW.dm=null;noticeMsg('규정 값을 저장했습니다. 다음 자동 계산부터 적용됩니다.');cwDraw();}
document.addEventListener('input',e=>{const i=e.target.closest&&e.target.closest('#cwMain [data-cf]');if(!i||!CW.cfE)return;const [x,y]=i.dataset.cf.split('.'),v=i.value.trim(),n=v===''?null:Number(v)/(i.dataset.cf==='reserve'?100:1);if(y){CW.cfE[x]=CW.cfE[x]||{};if(n==null)delete CW.cfE[x][y];else CW.cfE[x][y]=n;}else if(n==null)delete CW.cfE[x];else CW.cfE[x]=n;});   /* 입력 중 화면을 다시 그려도 값 유지 */
/* ── 3.53.0 바차트 ↔ 승무원: 편마다 편성 상태(● 완료 · ● 빈 자리)와 편 상세의 「승무원 편성」(자리 · 이름 · 추가 탑승자 · GD) ── */
const CRF={key:'',t:0,busy:0};
async function crFillTick(ws,we){if(typeof GS==='undefined'||!GS.on||CRF.busy)return;const lo=(ws-1440)*6e4,hi=(we+60)*6e4,key=Math.floor(lo/36e5)+'|'+Math.ceil(hi/36e5);if(key===CRF.key&&Date.now()-CRF.t<90e3)return;
  CRF.busy=1;CRF.key=key;CRF.t=Date.now();try{const r=await cwPaged(`crew/pairs?lite=1&from=${lo}&to=${Math.min(hi,lo+99*864e5)}`);if(r.err){window.__crFill=null;return;}const F={};
    for(const p of r.rows){const need=p.need||{},fill=p.fill||{};let n=0,f=0;for(const pos in need){const v=fill[pos]||[0,0];n+=need[pos]||0;f+=Math.min(need[pos]||0,(v[0]||0)+(v[1]||0));}const st=f>=n?'f':'o';for(const l of p.legs||[])if(l.k&&!l.dh&&F[l.k]!=='o')F[l.k]=st;}
    const ch=JSON.stringify(F)!==JSON.stringify(window.__crFill||{});window.__crFill=F;if(ch&&typeof render==='function'&&curPage()==='chart')render();}catch(e){}finally{CRF.busy=0;}}
const CRL={k:'',t:0,d:null,kind:'obs',busy:0},CR_EXN={obs:'옵저버',ojt:'OJT(교육)',dh:'데드헤드(편승)',mx:'탑승정비',ins:'점검관',oth:'기타'},CR_PN={CAP:'기장',FO:'부기장',PUR:'사무장',CC:'객실승무원'};
async function crLegLoad(l){const box=$('crLegBox');if(!box||typeof GS==='undefined'||!GS.on)return;CRL.l=l;if(CRL.k===l.id&&CRL.d&&Date.now()-CRL.t<30e3){crLegDraw();return;}
  if(CRL.busy===l.id)return;CRL.busy=l.id;const sq=CRL.sq=(CRL.sq||0)+1,r=await gApi('GET',`crew/leg?k=${encodeURIComponent(l.id)}`);if(CRL.busy===l.id)CRL.busy=0;
  if(sq!==CRL.sq||!CRL.l||CRL.l.id!==l.id)return;   /* W524-01: 늦게 온 다른 편의 응답은 버림(선택 순번 · 편 키가 모두 맞을 때만) */
  if(!r.ok){CRL.d=null;CRL.k='';const b=$('crLegBox');if(b)b.innerHTML='';return;}CRL.k=l.id;CRL.t=Date.now();CRL.d=r;crLegDraw();}
function crLegDraw(){const box=$('crLegBox'),D=CRL.d,l=CRL.l;if(!box||!D||!l||box.dataset.k!==l.id||CRL.k!==l.id)return;const can=D.can&&D.can.plan;
  const need={};D.pairs.forEach(p=>{for(const k in p.need)need[k]=(need[k]||0)+(p.need[k]||0);});const have={};D.crew.forEach(c=>have[c.pos]=(have[c.pos]||0)+1);const gap=Object.keys(need).reduce((s,k)=>s+Math.max(0,need[k]-(have[k]||0)),0);
  box.innerHTML=`<h5>승무원 편성 ${D.pairs.length?(gap?`<span class="gwpill cw-cancel">빈 자리 ${gap}</span>`:'<span class="gwpill">편성 완료</span>'):'<span class="msg">페어링 없음</span>'}</h5>
    ${D.pairs.length?`<div class="crlrows">${['CAP','FO','PUR','CC'].filter(k=>need[k]).map(k=>`<div><b>${CR_PN[k]}</b> ${D.crew.filter(c=>c.pos===k).map(c=>`${esc(c.nm)}${c.st==='plan'?'<small class="msg">(작성 중)</small>':''}`).join(' · ')||'—'}${(need[k]-(have[k]||0))>0?` <span class="cwwarn">빈 자리 ${need[k]-(have[k]||0)}</span>`:''}</div>`).join('')}<small class="msg">페어링 ${D.pairs.map(p=>esc(p.code)).join(' · ')}</small></div>`:'<p class="msg">이 편으로 만든 페어링이 아직 없습니다. 운항 → 승무원 스케줄 → 월간 편성에서 만듭니다.</p>'}
    <div class="crlex"><b>추가 탑승자</b> ${D.extra.length?D.extra.map(x=>`<span class="gwtag">${esc(CR_EXN[x.kind]||x.kind)} · ${esc(x.nm)}${x.note?' — '+esc(x.note):''}${can?` <button type="button" class="ctx" data-crl="del" data-v="${esc(x.id)}" aria-label="빼기">×</button>`:''}</span>`).join(' '):'<small class="msg">없음</small>'}</div>
    ${can?`<div class="crladd"><div class="wkchips">${Object.keys(CR_EXN).map(k=>`<button type="button" class="wkpick sm" data-crl="kind" data-v="${k}" aria-pressed="${CRL.kind===k}">${CR_EXN[k]}</button>`).join('')}</div>
      <div class="crlin"><input id="crlNm" maxlength="40" placeholder="이름"><input id="crlNote" maxlength="100" placeholder="소속 · 메모(선택)"><button class="btn sm" data-crl="add">추가</button></div></div>`:''}
    <div class="acts"><button class="btn sm" data-crl="gd">GD 보기 · 인쇄</button></div>`;}
function crGdHtml(l,D){const t=l.tail&&l.tail!=='TRAY'&&tailById(l.tail),d=l.date,rows=[];D.crew.slice().sort((a,b)=>['CAP','FO','PUR','CC'].indexOf(a.pos)-['CAP','FO','PUR','CC'].indexOf(b.pos)).forEach(c=>rows.push([CR_PN[c.pos]||c.pos,c.nm,c.st==='plan'?'작성 중':'']));D.extra.forEach(x=>rows.push([CR_EXN[x.kind]||x.kind,x.nm,x.note||'']));
  return `<div class="gdp"><h2>GENERAL DECLARATION <small>일반 신고서(시연용)</small></h2><table class="gdt"><tr><th>편명 Flight</th><td>${esc(l.fn)}</td><th>일자 Date</th><td>${esc(d)}</td></tr><tr><th>출발 From</th><td>${esc(l.from)} ${esc((DB.stn[l.from]||{}).n||'')}</td><th>도착 To</th><td>${esc(l.to)} ${esc((DB.stn[l.to]||{}).n||'')}</td></tr><tr><th>등록부호 Reg.</th><td>${esc(t?t.id:'미배정')}</td><th>기종 Type</th><td>${esc(t?(TYPES[t.type]||{}).name||t.type:'')}</td></tr></table>
    <h3>승무원 · 탑승자 Crew &amp; Others on board</h3><table class="gdt gdl"><tr><th>No.</th><th>구분 Duty</th><th>성명 Name</th><th>비고 Remark</th></tr>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')||'<tr><td colspan="4">배정된 승무원이 없습니다.</td></tr>'}</table>
    <p class="gdsig">기장 서명 Signature of Pilot in Command ______________________</p><p class="msg">SkyDesk Works · 시연용 양식 — 실제 제출 양식은 회사 · 국가 규정을 따릅니다.</p></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-crl]');if(!b||!b.closest('#crLegBox'))return;const k=b.dataset.crl,l=CRL.l,D=CRL.d;if(!l||!D||CRL.k!==l.id||b.closest('#crLegBox').dataset.k!==l.id)return;   // W524-01: 명단의 편 키 확인
  if(k==='kind'){CRL.kind=b.dataset.v;b.parentNode.querySelectorAll('[data-crl="kind"]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));return;}   // W524-08: 구분만 바꾸고 이름 · 메모는 그대로
  if(k==='add'){const nm=($('crlNm').value||'').trim(),note=($('crlNote').value||'').trim();if(!nm){noticeMsg('이름을 입력해 주세요.',1);return;}b.disabled=true;const r=await gApi('POST','crew/extra',{k:l.id,fn:l.fn,dep:l.dep*6e4,kind:CRL.kind,nm,note});b.disabled=false;if(!r.ok){noticeMsg(r.err||'넣지 못했습니다.',1);return;}CRL.t=0;crLegLoad(l);return;}
  if(k==='del'){if(!await ask('이 추가 탑승자를 빼시겠습니까?'))return;const r=await gApi('POST',`crew/extra/${encodeURIComponent(b.dataset.v)}/del`,{});if(!r.ok){noticeMsg(r.err||'빼지 못했습니다.',1);return;}CRL.t=0;crLegLoad(l);return;}
  if(k==='gd'){const w=$('wkPrn')||(()=>{const d=document.createElement('div');d.id='wkPrn';d.className='wkprn';document.body.appendChild(d);return d;})();
    w.innerHTML=`<div class="wkpbar"><b>GD 미리보기</b><span class="msg">인쇄 대상에서 「PDF로 저장」을 고르면 PDF로 저장됩니다.</span><button class="btn pri" id="gdPrGo">인쇄</button><button class="btn" id="gdPrX">닫기</button></div><div class="wkpaper">${crGdHtml(l,D)}</div>`;w.hidden=false;document.body.classList.add('wkprinting');
    const off=()=>{w.hidden=true;document.body.classList.remove('wkprinting');};$('gdPrX').onclick=off;$('gdPrGo').onclick=()=>window.print();return;}});
/* ── 3.54.0 확정 후 변경: 처음 월간 확정(발행)본과 비교 — 더해진 근무 · 취소 · 시각 변경 · 사람 교체, 확인 여부, 확인 요청 다시 보내기 ── */
const CW_CGK={add:['pub','추가'],cancel:['cancel','취소'],time:['un','시각 변경'],type:['un','기종 · 구간 변경'],who:['ap','인원 교체']};
function cwCg(el){$('cwTtl').textContent='확정 후 변경';const lo=CW.cgM,cur=cwMonth(cwNow(),0),D=CW.cg;
  const dt=ms=>`${cwIso(ms).slice(5,10).replace('-','/')} ${cwHm(ms)}`;
  const nav=`<div class="cwrange"><button class="btn sm" data-cw="cgmv" data-v="-1" aria-label="이전 달">◀</button><b>${cwYm(lo)}</b><button class="btn sm" data-cw="cgmv" data-v="1" aria-label="다음 달"${lo>=cwMonth(cur,3)?' disabled':''}>▶</button></div>`;
  if(!D){el.innerHTML=`${nav}<div class="gwempty"><p>${esc(CW.err||'불러오지 못했습니다.')}</p></div>`;return;}
  if(!D.pubT){el.innerHTML=`${nav}<div class="gwempty"><p>이 달은 아직 월간 확정(발행)하지 않았습니다.</p><p class="msg">월간 편성에서 확정한 뒤에 바뀐 근무가 여기에 모입니다.</p></div>`;return;}
  const A=D.rows,cnt=k=>A.filter(r=>r.k.includes(k)).length,un=A.filter(r=>!r.ack&&!r.demo&&(r.st==='pub'||r.st==='cancel')),unP=new Set(un.map(r=>r.uid)).size;
  const tile=(k,n)=>`<button class="cgt${(CW.cgF||'')===k?' on':''}" data-cw="cgf" data-v="${(CW.cgF||'')===k?'':k}"><b>${n.toLocaleString()}</b><small>${CW_CGK[k][1]}</small></button>`;
  const head=`<div class="cgsum"><p class="msg">처음 확정 ${dt(D.pubT)}${D.pubBy?` · ${esc(D.pubBy)}`:''} 기준으로 바뀐 근무입니다.</p>
    <div class="cgtiles">${tile('add',cnt('add'))}${tile('cancel',cnt('cancel'))}${tile('time',cnt('time'))}${tile('type',cnt('type'))}${tile('who',cnt('who'))}<button class="cgt warn${CW.cgF==='un'?' on':''}" data-cw="cgf" data-v="${CW.cgF==='un'?'':'un'}"><b>${unP.toLocaleString()}</b><small>미확인(명)</small></button></div>
    ${cwCan('plan')&&unP?`<button class="btn sm" data-cw="cgrm" data-v="${unP}">미확인 ${unP.toLocaleString()}명에게 확인 요청</button>`:''}</div>`;
  const F=CW.cgF||'',R=A.filter(r=>!F?1:F==='un'?(!r.ack&&!r.demo&&(r.st==='pub'||r.st==='cancel')):r.k.includes(F)),G=CW.cgG||'d',N=CW.cgN||200;
  const gc=(v,l)=>`<button class="wkpick sm" data-cw="cgg" data-v="${v}" aria-pressed="${G===v}">${l}</button>`;
  const det=r=>[r.k.includes('time')?`<span class="cgdx">원래 <span class="nw">${dt(r.os)} ~ ${cwHm(r.oe)}</span> → <span class="nw">${dt(r.s)} ~ ${cwHm(r.e)}</span></span>`:'',r.k.includes('who')?`<span class="cgdx">원래 ${esc(r.onm||'(알 수 없음)')} → ${esc(r.nm)}</span>`:'',r.k.includes('type')?`<span class="cgdx">${r.oac!==r.ac?`기종 ${esc(r.oac||'—')} → ${esc(r.ac||'—')}`:''}${r.lgc?`${r.oac!==r.ac?' · ':''}구간 변경`:''}</span>`:''].join('');
  const row=(r,showNm)=>`<div class="cgr"><span class="cgw"><b>${dt(r.s)}</b><small>~ ${cwHm(r.e)}</small></span><span class="cgb"><span class="cgl"><b>${esc(r.code||'')}</b>${r.k.map(k=>cwPill(CW_CGK[k][0],CW_CGK[k][1])).join('')}${r.demo?'':r.ack?'<span class="gwpill cw-ok">확인</span>':'<span class="gwpill cw-un">미확인</span>'}</span>${showNm?`<span class="cgp">${esc(r.nm)} <small>${esc(CW_POS[r.pos]||r.pos||'')}${r.dept?' · '+esc(r.dept):''}</small></span>`:`<span class="cgp"><small>${esc(CW_POS[r.pos]||r.pos||'')}</small></span>`}${det(r)}</span></div>`;
  let body='';
  if(G==='p'){const M=new Map();R.forEach(r=>{if(!M.has(r.uid))M.set(r.uid,[]);M.get(r.uid).push(r);});const P=[...M].sort((a,b)=>b[1].length-a[1].length||a[1][0].nm.localeCompare(b[1][0].nm));let used=0;
    body=P.filter(([,L])=>(used+=L.length)-L.length<N).map(([,L])=>`<h5 class="cwdh">${esc(L[0].nm)} <small>${esc(L[0].dept||'')} · ${L.length}건</small></h5>${L.map(r=>row(r,0)).join('')}`).join('');}
  else{let last='';body=R.slice(0,N).map(r=>{const d=cwYmd(r.s),hd=d!==last?`<h5 class="cwdh">${cwDay(r.s)}</h5>`:'';last=d;return hd+row(r,1);}).join('');}
  el.innerHTML=`${nav}${head}<div class="wkchips">${gc('d','날짜순')}${gc('p','승무원별')}</div><p class="msg">${R.length.toLocaleString()}건${D.more?' · 3,000건까지만 보여 줍니다':''}</p>${body||'<p class="msg">바뀐 근무가 없습니다.</p>'}${R.length>N?`<p class="msg"><button class="btn sm" data-cw="cgmore">더 보기</button></p>`:''}`;}
/* ── 3.55.0 실적 시각: 출근 · 구간별 블록 아웃 · 블록 인 · 퇴근 → 실제 비행 · 근무시간(배정자 모두 「운항 완료」) ── */
const cwDtl=ms=>cwIso(ms).slice(0,16),cwDtp=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(v||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])-cwTz():NaN;};
const cwDiff=(a,p)=>{const d=Math.round((a-p)/6e4);return d?`<small class="${d>0?'cwlate':'cwearly'}">${d>0?'+':''}${d}분</small>`:'';};
function cwActHtml(p){if(p.kind!=='flt'||p.st!=='open'||!(p.crew||[]).some(c=>c.st==='pub'||c.st==='done'))return '';
  const A=CW.act&&CW.act.pid===p.id?CW.act:null,L=p.legs||[],can=cwCan('plan')&&CW.back!=='pb',early=p.s>cwNow()+6*3600e3;
  let h=`<section class="mysec cwacts"><h4>실적 시각 ${A&&A.n?`<small class="cwok">입력됨 · 운항 완료 ${A.n}/${A.m}명</small>`:'<small class="msg">블록 아웃 · 블록 인</small>'}</h4>`;
  if(!A)return h+`<button class="btn sm" data-cw="actopen">${can?'실적 보기 · 입력':'실적 보기'}</button></section>`;
  if(A.n){const aft=L.reduce((s,l,i)=>s+(l.dh?0:(A.legs[i]&&A.legs[i].aarr-A.legs[i].adep)||0),0);
    h+=`<table class="mytbl cwat"><thead><tr><th>편</th><th>블록 아웃</th><th>블록 인</th><th>비행</th></tr></thead><tbody>${L.map((l,i)=>{const x=A.legs[i]||{};return `<tr><td>${esc(l.fl||'')} <small>${esc(l.from)}→${esc(l.to)}</small></td><td>${x.adep?cwHm(x.adep)+cwDiff(x.adep,l.dep):'—'}</td><td>${x.aarr?cwHm(x.aarr)+cwDiff(x.aarr,l.arr):'—'}</td><td>${x.adep&&x.aarr?cwDur(x.aarr-x.adep):'—'}</td></tr>`;}).join('')}</tbody></table>
      <p class="msg">출근 ${cwHm(A.as)}${cwDiff(A.as,p.s)} · 퇴근 ${cwHm(A.ae)}${cwDiff(A.ae,p.e)} · 실제 비행 ${cwDur(aft)} (계획 ${cwDur(p.ft)}) · 근무 ${cwDur(A.ae-A.as)}</p>`;}
  else h+=`<p class="msg">아직 실적이 없습니다.</p>`;
  if(can&&early)h+=`<p class="msg">출근 6시간 전부터 입력할 수 있습니다.</p>`;
  else if(can){const v=(i,k,pl)=>A.n&&A.legs[i]&&A.legs[i][k]?A.legs[i][k]:pl;
    h+=`<div class="cwagw"><p class="msg">회사 시각으로 입력합니다. 다음 날로 넘어가면 날짜도 바꿔 주세요.</p><div class="cwag"><label class="rqfld"><span class="rqlb">출근(쇼업)</span><input type="datetime-local" data-at="as" value="${cwDtl(A.n?A.as:p.s)}"></label></div>
      ${L.map((l,i)=>`<div class="cwag"><span class="cwagl"><b>${esc(l.fl||'')}</b> ${esc(l.from)} → ${esc(l.to)}${l.dh?' (편승)':''}</span><label class="rqfld"><span class="rqlb">블록 아웃</span><input type="datetime-local" data-at="o${i}" value="${cwDtl(v(i,'adep',l.dep))}"></label><label class="rqfld"><span class="rqlb">블록 인</span><input type="datetime-local" data-at="i${i}" value="${cwDtl(v(i,'aarr',l.arr))}"></label></div>`).join('')}
      <div class="cwag"><label class="rqfld"><span class="rqlb">퇴근</span><input type="datetime-local" data-at="ae" value="${cwDtl(A.n?A.ae:p.e)}"></label></div>
      <div class="ctacts"><button class="btn pri" data-cw="actsave">${A.n?'실적 수정':'실적 저장'}</button><button class="btn" data-cw="actplan">계획 시각으로 채우기</button></div><p class="msg apwarn" id="cwAm" role="status"></p></div>`;}
  return h+'</section>';}
async function cwActLoad(pid){const r=await gApi('GET',`crew/pairs/${encodeURIComponent(pid)}/actual`);if(!r.ok){noticeMsg(r.err||'실적을 불러오지 못했습니다.',1);return;}CW.act=Object.assign({pid},r);if(CW.view==='pd')cwDraw();}
async function cwActSave(){const p=(CW.pairs||[]).find(x=>x.id===CW.sel),m=$('cwAm');if(!p)return;const g=k=>cwDtp((document.querySelector(`#cwMain [data-at="${k}"]`)||{}).value),as=g('as'),ae=g('ae'),L=p.legs||[];
  const legs=L.map((l,i)=>({adep:g('o'+i),aarr:g('i'+i)}));let bad='';
  if(![as,ae].concat(legs.flatMap(x=>[x.adep,x.aarr])).every(Number.isFinite))bad='모든 시각을 입력해 주세요.';else if(ae<=as)bad='퇴근은 출근보다 뒤여야 합니다.';else if(legs.some(x=>x.aarr<=x.adep))bad='블록 인은 블록 아웃보다 뒤여야 합니다.';else if(legs.some((x,i)=>i&&x.adep<legs[i-1].aarr))bad='다음 구간 블록 아웃이 앞 구간 블록 인보다 빠릅니다.';else if(legs.length&&(legs[0].adep<as||legs[legs.length-1].aarr>ae))bad='블록 시각은 출근과 퇴근 사이여야 합니다.';else if(ae>cwNow())bad='퇴근 시각이 지금보다 뒤입니다. 운항이 끝난 뒤 입력해 주세요.';
  if(bad){m.textContent=bad;return;}const r=await gApi('POST',`crew/pairs/${encodeURIComponent(p.id)}/actual`,{as,ae,legs});if(!r.ok){m.textContent=r.err||'저장하지 못했습니다.';return;}
  noticeMsg(`실적을 저장했습니다 — ${r.n}명 운항 완료`);await cwActLoad(p.id);cwLoad();}
/* ── 12/18 페리 · 이동 구간(사장님 — 「항공기와 운항승무원만 이동하는 편」): 페리 구간은 기장 · 부기장만, 기지로 돌아오는 자사 편이 없으면 「이동 확인 필요」 → 페어링 수정에서 타사 편승 · 지상 이동 구간을 넣음 ── */
const CW_PM={own:'자사 편승',oal:'타사 편승',gnd:'지상 이동'};
const cwLegNm=l=>l.dh?(CW_PM[l.pm]||'편승'):l.fer?'페리 · '+((typeof FERP!=='undefined'&&FERP[l.fp])||'일반 페리'):'';
function cwFerTag(p){const F=(p.legs||[]).filter(l=>l.fer&&!l.dh);if(!F.length)return '';const fp=[...new Set(F.map(l=>(typeof FERP!=='undefined'&&FERP[l.fp])||'일반 페리'))].join(' · '),cab=['PUR','CC'].some(k=>(p.need||{})[k]);return `<span class="cwk">페리 · ${esc(fp)}</span>${cab?'':'<span class="cwk">기장 · 부기장만</span>'}`;}
/* 이 근무가 기지 밖에서 시작하거나 끝나는데 그 앞 · 뒤로 이어지는 자사 편이 없던 로테이션(pairGen pos · posOut gnd) — 이동 구간을 넣어 기지에서 시작 · 끝나면 사라짐 */
function cwMvNeed(p){const L=p.legs||[],ps=p.posn||'',B=cwBaseOf(p.base||'');if(!L.length||!B)return '';const own=l=>!l.dh||l.k,nm=CW_BNM[B]||B;
  /* W546-08: 기지에서 끝나야 하는 근무(자사 편으로 끝 공항 X에 남는 근무)는 마지막 도착지가 그 기지(서울은 인천 · 김포)인지로 — 중간 공항까지만 이동을 넣으면 계속 안내 */
  let m=/^out:gnd<([A-Z]{3,4})/.exec(ps);if(m&&L.some(l=>own(l)&&l.to===m[1])&&cwBaseOf(L[L.length-1].to)!==B)return `${L[L.length-1].to}에서 기지(${nm})로 돌아오는 편이 없습니다.`;
  m=/^gnd>([A-Z]{3,4})/.exec(ps);if(m&&L.some(l=>own(l)&&l.from===m[1])&&cwBaseOf(L[0].from)!==B)return `기지(${nm})에서 ${L[0].from}까지 가는 편이 없습니다.`;return '';}
function cwMvHtml(p){const t=cwMvNeed(p);return t?`<p class="msg apwarn"><b>이동 확인 필요</b> — ${esc(t)} 타사 편승 · 지상 이동 편과 시각을 「페어링 수정 → 이동 구간 추가」로 넣으면 규정(근무 · 휴식) 계산에 들어갑니다.</p>`:'';}
/* ── 3.58.0 페어링 수정: 번호 · 기종 · 출근 · 퇴근 · 구간 편명/시각 · 자리 수. 배정된 사람은 서버가 바뀐 시각으로 규정 · 겹침 · 자격을 다시 점검(넘기면 관리 권한 + 사유) ── */
function cwPedW(p){const W=CW.ped;if(!W.w)W.w={code:p.code,ac:p.acType||'',s:p.s,e:p.e,need:Object.assign({},p.need),L:(p.legs||[]).map(l=>Object.assign({},l))};return W.w;}
/* 다시 그리기 전에 입력한 값을 작업본에 옮김(이동 구간 추가 · 삭제로 다시 그려도 입력이 남게) */
function cwPedGrab(){const W=CW.ped&&CW.ped.w;if(!W)return;const g=k=>{const x=document.querySelector(`#cwMain [data-pe="${k}"]`);return x?x.value:null;},t=k=>{const v=g(k);return v==null?null:cwDtp(v);};
  if(g('code')!=null)W.code=g('code');if(g('ac')!=null)W.ac=g('ac');const s=t('s'),e=t('e');if(Number.isFinite(s))W.s=s;if(Number.isFinite(e))W.e=e;CW_PO.forEach(k=>{const v=g('n'+k);if(v!=null)W.need[k]=Number(v)||0;});
  W.L.forEach((l,i)=>{if(g('f'+i)!=null)l.fl=g('f'+i);const d=t('d'+i),a=t('a'+i);if(Number.isFinite(d))l.dep=d;if(Number.isFinite(a))l.arr=a;if(l.dh&&!l.k){if(g('fr'+i)!=null)l.from=g('fr'+i).trim().toUpperCase();if(g('to'+i)!=null)l.to=g('to'+i).trim().toUpperCase();}});}
function cwPedMv(where){const p=(CW.pairs||[]).find(x=>x.id===CW.sel);if(!p||!CW.ped)return;cwPedGrab();const W=cwPedW(p),B=cwBaseOf(p.base||''),home=(CREWA.DEF.bases[B]||[B])[0];
  if(where==='end'){const z=W.L[W.L.length-1],dep=(z?z.arr:W.e)+2*36e5,arr=dep+3*36e5;W.L.push({fl:'',from:z?z.to:'',to:home,dep,arr,dh:1,pm:'oal'});W.e=Math.max(W.e,arr+30*6e4);}
  else{const a=W.L[0],arr=(a?a.dep:W.s)-2*36e5,dep=arr-3*36e5;W.L.unshift({fl:'',from:home,to:a?a.from:'',dep,arr,dh:1,pm:'oal'});W.s=Math.min(W.s,dep-60*6e4);}cwDraw();}
function cwPed(el,p){$('cwTtl').textContent=`페어링 ${p.code} 수정`;$('cwBar').innerHTML=`<button class="btn sm" data-cw="pedx">수정 취소</button>`;const B=CW.ped.bad,W=cwPedW(p),L=W.L;
  const dt=(k,ms,lb)=>`<label class="rqfld"><span class="rqlb">${lb}</span><input type="datetime-local" data-pe="${k}" value="${cwDtl(ms)}"></label>`;
  const mv=(l,i)=>`<div class="cwag cwmv"><span class="cwagl"><b>이동 구간</b><span class="wkchips">${Object.keys(CW_PM).map(k=>`<button type="button" class="wkpick sm" data-cw="pedpm" data-i="${i}" data-v="${k}" aria-pressed="${l.pm===k}">${CW_PM[k]}</button>`).join('')}</span></span><label class="rqfld"><span class="rqlb">${l.pm==='gnd'?'수단(KTX · 버스 등)':'편명'}</span><input data-pe="f${i}" maxlength="8" value="${esc(l.fl||'')}"></label><label class="rqfld"><span class="rqlb">출발지</span><input data-pe="fr${i}" maxlength="4" value="${esc(l.from||'')}"></label><label class="rqfld"><span class="rqlb">도착지</span><input data-pe="to${i}" maxlength="4" value="${esc(l.to||'')}"></label>${dt('d'+i,l.dep,'출발')}${dt('a'+i,l.arr,'도착')}<button class="btn sm danger" data-cw="pedmvdel" data-i="${i}">구간 삭제</button></div>`;
  el.innerHTML=`<section class="mysec cwacts">${cwMvHtml(Object.assign({},p,{legs:L}))}<div class="cwag"><label class="rqfld"><span class="rqlb">페어링 번호</span><input data-pe="code" maxlength="16" value="${esc(W.code)}"></label><label class="rqfld"><span class="rqlb">기종</span><input data-pe="ac" maxlength="8" value="${esc(W.ac)}"></label></div>
    <div class="cwag">${dt('s',W.s,'출근(쇼업)')}${dt('e',W.e,'퇴근')}</div>
    ${L.map((l,i)=>l.dh&&!l.k?mv(l,i):`<div class="cwag"><span class="cwagl"><b>${esc(l.from)} → ${esc(l.to)}</b>${l.dh||l.fer?` (${esc(cwLegNm(l))})`:''}</span><label class="rqfld"><span class="rqlb">편명</span><input data-pe="f${i}" maxlength="8" value="${esc(l.fl||'')}"></label>${dt('d'+i,l.dep,'출발')}${dt('a'+i,l.arr,'도착')}</div>`).join('')}
    ${p.kind==='flt'?`<div class="cwact"><button class="btn sm" data-cw="pedmv" data-v="start">앞에 이동 구간 추가</button><button class="btn sm" data-cw="pedmv" data-v="end">뒤에 이동 구간 추가</button><small class="msg">기지 밖에서 시작 · 끝나는 근무(정비 입고 · 출고 페리 등)에 타사 편승 · 지상 이동을 넣습니다. 이동 구간은 비행시간에는 들어가지 않고 근무 시간에는 들어갑니다.</small></div>`:''}
    <div class="cwag">${CW_PO.map(k=>`<label class="rqfld"><span class="rqlb">${CW_POS[k]} 자리</span><input type="number" min="0" max="20" step="1" data-pe="n${k}" value="${W.need[k]||0}"></label>`).join('')}</div>
    <p class="msg">배정된 사람이 있으면 바뀐 시각으로 규정 · 겹침 · 기종 자격을 다시 점검합니다. 확정된 사람에게는 변경 알림이 가고 다시 확인을 받습니다. 배정된 인원보다 자리를 줄일 수는 없습니다.</p>
    ${B&&B.length?`<div class="cwbad"><h5>바뀐 내용으로는 배정을 유지할 수 없는 사람</h5><ul>${B.map(x=>`<li><b>${esc(x.nm)}</b> ${esc(x.why||'')}${(x.findings||[]).filter(f=>f.sev==='v').slice(0,2).map(f=>` · ${esc(f.msg||f.code)}`).join('')}${x.hard?' <small class="msg">(먼저 사람을 바꿔야 함)</small>':''}</li>`).join('')}</ul>${cwCan('force')&&!B.some(x=>x.hard)?`<label class="rqfld rqw"><span class="rqlb">규정을 넘겨 저장하는 사유(관리 권한)</span><input id="cwPeWhy" maxlength="120"></label><button class="btn warn" data-cw="pedforce">규정 넘겨 저장</button>`:''}</div>`:''}
    <p class="msg apwarn" id="cwPeM" role="status"></p><div class="ctacts"><button class="btn" data-cw="pedx">취소</button><button class="btn pri" data-cw="pedsave">저장</button></div></section>`;}
async function cwPedSave(force){const p=(CW.pairs||[]).find(x=>x.id===CW.sel),m=$('cwPeM');if(!p)return;const g=k=>(document.querySelector(`#cwMain [data-pe="${k}"]`)||{}).value,t=k=>cwDtp(g(k));
  cwPedGrab();const W0=cwPedW(p),L=W0.L.map((l,i)=>Object.assign({},l,{fl:(g('f'+i)||'').trim().toUpperCase(),dep:t('d'+i),arr:t('a'+i)},l.dh&&!l.k?{from:(g('fr'+i)||'').trim().toUpperCase(),to:(g('to'+i)||'').trim().toUpperCase()}:{})),s=t('s'),e=t('e'),need={};CW_PO.forEach(k=>{const n=Number(g('n'+k));if(n)need[k]=n;});let bad='';
  if(![s,e].concat(L.flatMap(l=>[l.dep,l.arr])).every(Number.isFinite))bad='모든 시각을 입력해 주세요.';else if(e<=s)bad='퇴근은 출근보다 뒤여야 합니다.';else if(L.some(l=>l.arr<=l.dep))bad='도착은 출발보다 뒤여야 합니다.';else if(L.some(l=>l.dh&&!l.k&&(!/^[A-Z]{3,4}$/.test(l.from)||!/^[A-Z]{3,4}$/.test(l.to))))bad='이동 구간의 출발지 · 도착지는 공항 부호(3 ~ 4자)로 입력해 주세요.';else if(L.some((l,i)=>i&&l.from!==L[i-1].to))bad='구간이 이어지지 않습니다(앞 구간 도착지 = 다음 구간 출발지).';else if(L.some((l,i)=>i&&l.dep<L[i-1].arr))bad='다음 구간 출발이 앞 구간 도착보다 빠릅니다.';else if(L.length&&(L[0].dep<s||L[L.length-1].arr>e))bad='구간 시각은 출근과 퇴근 사이여야 합니다.';else if(CW_PO.some(k=>!Number.isInteger(Number(g('n'+k)))||Number(g('n'+k))<0))bad='자리 수는 0 이상 정수로 입력해 주세요.';
  if(bad){m.textContent=bad;return;}const why=force?(($('cwPeWhy')||{}).value||'').trim():'';if(force&&why.length<2){m.textContent='사유를 입력해 주세요.';return;}
  const cc=(need.CAP||0)!==(p.need.CAP||0)||(need.FO||0)!==(p.need.FO||0);
  const r=await gApi('POST',`crew/pairs/${encodeURIComponent(p.id)}`,Object.assign({code:(g('code')||'').trim().toUpperCase(),kind:p.kind,s,e,legs:L,comp:cc?'':p.comp,restCls:p.restCls,ccExtra:p.ccExtra,acType:(g('ac')||'').trim().toUpperCase(),base:p.base,need,rot:p.rot,note:p.note,rev:p.rev},force?{force:1,why}:{}));
  if(!r.ok){if(r.bad){CW.ped.bad=r.bad;cwDraw();const m2=$('cwPeM');if(m2)m2.textContent=r.err||'';return;}m.textContent=r.err||'저장하지 못했습니다.';return;}
  CW.ped=null;noticeMsg('페어링을 수정했습니다.');cwLoad();}
