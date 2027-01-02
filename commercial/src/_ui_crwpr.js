/* ═════════ 3.209.0 부분 재편성(제안 후 적용) — 「편성 필요」의 변경 전체를 한 번에 계산해 제안하고, 담당자가 승인하면 한 번에 적용
   대상: 바뀐 운항편(시각 · 도착지 · 기재 · 좌석 · 결항 · 추가편)과 인사 · 휴가 · 자격 변동의 영향을 받는 근무만. 그 밖의 배정은 변경하지 않음(승무원에게 가는 알림을 최소로)
   계산 ① 변경마다 페어링에 반영할 내용(cwAlPrep — 개별 단추와 같은 계산, 같은 페어링의 여러 변경은 이어서) ② 서버에 저장 없이 확인(dry) → 변경된 내용으로 유지할 수 없는 승무원
        ③ 그 승무원과 인사 · 휴가 변동 대상은 같은 로테이션의 남은 근무에서 해제(한 근무만 교체하면 승무원이 해외에 남으므로) ④ 결항 페어링의 승무원은 비는 것으로, 추가편은 새 로테이션으로
        ⑤ 빈 자리만 자동 배정 엔진으로(형평성 장부 · 희망 휴무 · 출발 48시간 안은 자택 대기 호출). 해제한 승무원은 같은 로테이션에 다시 넣지 않음
   적용 순서: 배정 해제 → 페어링 변경 → 결항 페어링 취소 → 추가편 페어링 등록 → 신규 배정(작성 중). 저장할 때마다 서버가 규정 · 자격 · 겹침을 다시 점검 */
const PRV={busy:'',res:null,done:null};
const prMerge=(P,b)=>Object.assign({},P,{s:b.s,e:b.e,legs:b.legs,acType:b.acType,need:b.need,restCls:b.restCls,ft:(b.legs||[]).filter(l=>!l.dh).reduce((s,l)=>s+l.arr-l.dep,0)});
const prFleet=f=>{for(const x in CREWA.DEF.fleets)if(CREWA.DEF.fleets[x].includes(f))return x;return 'NB';};
const prPos=k=>i18nMsgL(CW_POS[k]||k);
async function cwPrRun(){if(PRV.busy||!cwCan('plan'))return;try{await cwPrRun0();}finally{if(PRV.busy){PRV.busy='';if(CW.view==='al')cwDraw();}}}   /* GPT PR 22: 도중에 다른 화면으로 가거나 오류가 나도 「계산 중」이 남지 않게 */
async function cwPrRun0(){const AL0=(CW.al||[]).slice(),HC0=(CW.hc||[]).slice(),now=cwNow();
  if(!AL0.length&&!HC0.length){noticeMsg(tL('처리할 변경이 없습니다.','There are no changes to handle.'));return;}
  const k=CW.seq,say=async t=>{PRV.busy=t;cwDraw();await new Promise(r=>setTimeout(r,0));return k===CW.seq;},fail=m=>{PRV.busy='';noticeMsg(m,1);cwDraw();};
  PRV.res=null;PRV.done=null;await say(tL('변경 내용을 확인하는 중…','Checking the changes…'));await cwCfgSync();if(k!==CW.seq)return;
  /* 한 번에 45일까지 — 그 뒤의 변경은 다음 실행에서 */
  const t0=Math.min(...AL0.map(a=>a.info.dep),...HC0.map(c=>c.s)),lim=t0+45*cwDy,AL=AL0.filter(a=>a.info.dep<lim),HC=HC0.filter(c=>c.s<lim),later=AL0.length+HC0.length-AL.length-HC.length;
  const T=AL.map(a=>a.info.dep).concat(HC.map(c=>c.s)),lo=Math.min(...T)-3*cwDy,hi=Math.max(...T)+4*cwDy,from=cwMonth(Math.min(...T),0),to=cwMonth(from,1);
  const [PR,pp,du,mi,ld,wq]=await Promise.all([cwPairs(lo-13*cwDy,hi+13*cwDy),gApi('GET','crew/people'),cwDuW(lo-36*cwDy,hi+40*cwDy),gApi('GET',`crew/month?ym=${cwIso(from).slice(0,7)}`),cwLedGet(cwMonth(from,-2),from,0),cwWishGet(cwYmd(lo),cwYmd(hi))]);
  if(k!==CW.seq)return;if(!PR.ok||!pp.ok||du.err||!mi.ok||ld.err||wq.err)return fail(PR.err||pp.err||du.err||mi.err||ld.err||wq.err||tL('불러오지 못했습니다.','Could not load.'));
  const rows=PR.rows||[],byId=new Map(rows.map(p=>[p.id,p])),CL=new Set(mi.cl||[]),NM={};pp.rows.forEach(x=>NM[x.uid]=x.nm||x.uid);
  const rotOf=P=>P.rot?rows.filter(x=>x.st==='open'&&x.rot===P.rot&&x.base===P.base).sort((a,b)=>a.s-b.s):[P];
  /* ① 변경마다 반영할 내용 */
  const ORD={dest:0,time:1,type:2,seat:3},G=new Map(),SKIP=[],CNL=[],ADD=[],CHG=[],skip=(a,why)=>SKIP.push({a,why});
  for(const a of AL){const I=a.info;if(a.kind==='add'){ADD.push(a);continue;}if(a.kind==='cab'||!I.pair||ORD[a.kind]==null&&a.kind!=='cnl'){skip(a,tL('자동으로 반영할 수 없는 변경입니다. 「페어링 열기」에서 처리하세요.','This change cannot be applied automatically. Handle it in "Open pairing".'));continue;}(G.get(I.pair)||G.set(I.pair,[]).get(I.pair)).push(a);}
  for(const [pid,L] of G){const P0=byId.get(pid);if(!P0||P0.st!=='open'){L.forEach(a=>skip(a,tL('페어링을 찾을 수 없습니다. 이미 취소되었다면 「처리 완료」를 선택하세요.','The pairing was not found. If it is already cancelled, select "Mark as done".')));continue;}
    const c=L.find(a=>a.kind==='cnl');if(c){const X=await cwAlPrep(c,{rows,al:AL});if(X.err)L.forEach(a=>skip(a,X.err));else CNL.push(X);continue;}
    let P=P0,X=null;const ids=new Set(),hows=[],qs=[];
    for(const a of L.slice().sort((x,y)=>ORD[x.kind]-ORD[y.kind])){if(ids.has(a.id))continue;const Y=await cwAlPrep(a,{rows,al:AL,P});if(Y.err){skip(a,Y.err);continue;}Y.ids.forEach(i=>ids.add(i));hows.push(Y.how);qs.push(Y.q);X=X?Object.assign(Y,{SB:Y.SB.length?Y.SB:X.SB,RT:Y.RT||X.RT,cabX:Y.cabX||X.cabX}):Y;P=prMerge(P0,Y.b);}
    if(X)CHG.push(Object.assign(X,{P:P0,ids:[...ids],how:hows.join(' · '),q:qs.join('\n'),al:L.filter(a=>ids.has(a.id))}));}
  /* 같은 로테이션의 다른 근무에 함께 반영하는 객실 필요 인원(SB): 그 근무도 이번 제안에서 변경 · 취소하면 그쪽에 합치고, 여러 변경이 같은 근무를 가리키면 한 번만(GPT PR 22 — 한 페어링은 한 번만 저장) */
  {const inC=new Map(CHG.map(x=>[x.P.id,x])),inX=new Set(CNL.map(x=>x.P.id)),seen=new Set();
    for(const X of CHG)X.SB=(X.SB||[]).filter(y=>{const id=y.x.id;if(inX.has(id))return false;const Z=inC.get(id);
      if(Z){Z.b.need=y.c.need;Z.b.legs=(Z.b.legs||[]).map(l=>{const q=!l.dh&&l.k&&X.RT&&X.RT.C.get(l.k);return q&&!q.cnl&&q.seats?Object.assign({},l,{seat:q.seats}):l;});return false;}
      if(seen.has(id))return false;seen.add(id);return true;});}
  /* ② 저장 없이 확인 → 유지할 수 없는 승무원 */
  if(!await say(tL('배정된 승무원을 다시 점검하는 중…','Checking the assigned crew again…')))return;
  const REL=new Map(),release=(uid,P,pos,why)=>{const key=uid+'|'+(P.rot||P.id);if(REL.has(key))return;const D=[];let nm='',started=0;
    for(const x of rotOf(P)){const c=(x.crew||[]).find(c=>c.uid===uid&&(c.st==='plan'||c.st==='pub'));if(!c)continue;nm=c.nm;if(x.s<=now&&x.id!==P.id){started=1;continue;}D.push({id:c.id,pair:x.id,rev:x.rev,code:x.code,s:x.s,st:c.st,pos:c.pos});}
    if(D.length)REL.set(key,{uid,nm:nm||NM[uid]||'',pos,why,rot:P.rot||P.code,D,pub:D.some(d=>d.st==='pub')?1:0,started});};
  for(const X of CHG.slice()){const r=await gApi('POST',`crew/pairs/${X.P.id}`,Object.assign({},X.b,{dry:1}));
    if(r.ok){X.bad=[];continue;}if(r.bad&&r.bad.length){X.bad=r.bad;for(const b of r.bad){const c=(X.P.crew||[]).find(c=>c.uid===b.uid&&c.st!=='cancel'),f=(b.findings||[]).find(f=>f.sev==='v'&&f.msg);release(b.uid,X.P,c?c.pos:'',i18nMsgL(f?f.msg:b.why));}continue;}
    CHG.splice(CHG.indexOf(X),1);X.al.forEach(a=>skip(a,i18nMsgL(r.err||'반영하지 못했습니다.')));}
  for(const c of HC){const P=byId.get(c.pair);if(P&&P.st==='open')release(c.uid,P,c.pos,i18nMsgL(c.why));}
  const cnlPair=new Set(CNL.map(x=>x.P.id));for(const [key,r] of [...REL]){r.D=r.D.filter(d=>!cnlPair.has(d.pair));if(!r.D.length)REL.delete(key);}
  /* ④ 추가편 → 새 로테이션 */
  const cov=new Set(rows.filter(p=>p.st==='open').flatMap(p=>(p.legs||[]).filter(l=>l.k&&!l.dh).map(l=>l.k))),NEW=[];
  for(const a of ADD){const ex=NEW.find(n=>n.ks.has(a.k));if(ex){ex.ids.push(a.id);continue;}
    if(cov.has(a.k)){skip(a,tL('이미 페어링에 포함된 운항편입니다. 배정을 확인한 후 「처리 완료」를 선택하세요.','This flight is already in a pairing. Check the assignment, then select "Mark as done".'));continue;}
    const I=a.info,L=cwBcLegs(I.dep-2*cwDy,I.dep+3*cwDy),R=L?CREWA.pairGen(L,cwAuto(),{tz:cwBcTz(I.dep),covered:cov}).filter(r=>r.duties.some(d=>d.legs.some(l=>l.k===a.k))):[],r0=R[0];
    if(!r0||r0.bad||r0.chk){skip(a,r0?`${r0.code}: ${i18nMsgL(r0.bad||r0.chk)}`:tL('규정을 충족하는 페어링을 생성할 수 없습니다. 페어링 등록에서 직접 등록하세요.','No pairing within the rules can be created. Add it in New pairing.'));continue;}
    const ks=new Set(r0.duties.flatMap(d=>d.legs.filter(l=>!l.dh&&l.k).map(l=>l.k)));ks.forEach(x=>cov.add(x));NEW.push({r0,ks,ids:[a.id],rows:cwRowsOf(r0)});}
  /* ⑤ 빈 자리만 배정 */
  if(!await say(tL('미배정 인원을 배정하는 중…','Filling the open positions…')))return;
  const relDuty=new Set([...REL.values()].flatMap(r=>r.D.map(d=>d.id))),chgB=new Map(CHG.map(x=>[x.P.id,x])),busy={};
  for(const x of du.rows){if(relDuty.has(x[0])||cnlPair.has(x[6]))continue;const X=chgB.get(x[6]),d={id:x[0],kind:x[2],s:x[3],e:x[4],comp:x[8],restCls:x[9],ccExtra:x[10],acType:x[11],legs:x[12].map(l=>({dep:l[0],arr:l[1],from:l[2],to:l[3],dh:l[4]}))};
    if(X){d.s=X.b.s;d.e=X.b.e;d.acType=X.b.acType;d.legs=(X.b.legs||[]).map(l=>({dep:l.dep,arr:l.arr,from:l.from,to:l.to,dh:l.dh?1:0}));}(busy[x[1]]=busy[x[1]]||[]).push(d);}
  const TR=new Map(),touch=P=>{const key=P.rot?P.rot+'|'+P.base:P.id;if(!TR.has(key))TR.set(key,rotOf(P).filter(x=>!cnlPair.has(x.id)));};
  for(const r of REL.values()){const P=byId.get(r.D[0].pair);if(P)touch(P);}for(const X of CHG)touch(X.P);
  const rots=[],PID={},fixed={},ban={},newC=new Set();
  for(const L0 of TR.values()){const L=L0.map(x=>chgB.has(x.id)?prMerge(x,chgB.get(x.id).b):x);if(!L.length)continue;const f=L[0],key=f.rot||f.code,need={},left={},fix={};
    for(const pos of CW_PO){let nm=0,om=0;for(const x of L){const nd=(x.need||{})[pos]||0,as=(x.crew||[]).filter(c=>c.pos===pos&&c.st!=='cancel'&&!relDuty.has(c.id)).length,o=x.s<=now||CL.has(x.ym)?0:Math.max(0,nd-as);(left[x.code]=left[x.code]||{})[pos]=o;nm=Math.max(nm,nd);om=Math.max(om,o);}if(nm)need[pos]=nm;if(nm-om>0)fix[pos]=Array(nm-om).fill('');}
    if(!CW_PO.some(pos=>(need[pos]||0)>(fix[pos]||[]).length))continue;
    rots.push({code:key,kind:f.kind==='hsb'?'hsb':'flt',asb:f.kind==='asb'?1:0,base:cwBaseOf(f.base||''),fleet:f.kind==='hsb'?(f.code.slice(5,7)==='A3'?'A330':f.code.slice(5,7)==='B7'?'B777':'NB'):prFleet(f.acType),rk:f.rk||key,cat:f.cat,s:L[0].s,e:L[L.length-1].e,ft:L.reduce((s,x)=>s+(x.ft||0),0)/36e5,days:Math.floor((L[L.length-1].e-1+cwTz())/cwDy)-Math.floor((L[0].s+cwTz())/cwDy)+1,need,left,
      duties:L.map(x=>({code:x.code,need:x.need||undefined,kind:x.kind,s:x.s,e:x.e,ft:(x.ft||0)/36e5,comp:x.comp,restCls:x.restCls,ccExtra:x.ccExtra,acType:x.acType,legs:x.legs,ym:x.ym||''}))});
    L.forEach(x=>PID[x.code]=x.id);fixed[key]=fix;}
  for(const r of REL.values())(ban[r.rot]=ban[r.rot]||new Set()).add(r.uid);
  for(const n of NEW){rots.push(n.r0);newC.add(n.r0.code);}
  let ASG=[],OPEN=[];
  if(rots.length){const led={v:{},av:{},w:{},wish:cwWishMap(wq.rows),hol:new Set(ld.hol)};for(const [uid,ft,wk,ne,lay,av,wr,wm] of ld.rows){led.v[uid]=[ft,wk,ne,lay];led.av[uid]=av;led.w[uid]=[wr||0,wm||0];}
    const crew=pp.rows.filter(x=>x.on).map(x=>({uid:x.uid,job:x.job,rank:x.rank,base:x.base,types:x.types,on:1,cap:x.cap||0,away:x.away||[],q:x.q})),inp={rots,crew,busy,fixed,ban,led,from,to},S=CREWA.rosterInit(inp,cwAuto(),{tz:cwBcTz(lo),callout:0}),Q=CREWA.rosterPlan(inp,S);
    for(const R of Q){S.opt.callout=R.kind!=='hsb'&&R.s-now<48*cwH?1:0;CREWA.rosterOne(S,R);}S.opt.callout=0;
    if(S.out.open.length)CREWA.rosterRepair(S,Q,{ms:6000});if(CW.moRelax!==0&&S.out.open.length)CREWA.rosterRelax(S,Q);
    const RM={},LF={};rots.forEach(r=>{RM[r.code]=r;for(const c in r.left||{})LF[c]=Object.assign({},r.left[c]);});
    ASG=S.out.asg.map(a=>{const R=RM[a.rot],D=R.duties,ix=a.didx||D.map((_,i)=>i),isNew=newC.has(R.code),rws=ix.map((i,j)=>{const d=D[i];if(!isNew){const lf=LF[d.code];if(!lf||!(lf[a.pos]>0))return null;lf[a.pos]--;}return {code:d.code,pair:isNew?'':PID[d.code],s:d.s,pos:a.pos,uid:a.uid,sby:(a.sbys?a.sbys[j]:a.sby)||undefined};}).filter(Boolean);
      return {rot:a.rot,pos:a.pos,uid:a.uid,nm:NM[a.uid]||a.uid,sby:rws.some(x=>x.sby)?1:0,ex:a.ex||null,s:R.s,isNew,rws};}).filter(x=>x.rws.length).sort((a,b)=>a.s-b.s);
    OPEN=S.out.open.filter(o=>o.n>0).map(o=>({rot:o.rot,pos:o.pos,n:o.n,s:o.s,why:auWhy(o),isNew:newC.has(o.rot)})).sort((a,b)=>a.s-b.s);}
  const relL=[...REL.values()].sort((a,b)=>a.D[0].s-b.D[0].s),relPub=new Set(relL.filter(r=>r.pub).map(r=>r.uid)),keepPub=new Set();
  for(const X of CHG){const out=new Set((X.bad||[]).map(b=>b.uid));if(X.kind!=='seat'||X.al.some(a=>a.kind!=='seat'))(X.P.crew||[]).forEach(c=>{if(c.st==='pub'&&!out.has(c.uid))keepPub.add(c.uid);});}
  for(const X of CNL)(X.P.crew||[]).forEach(c=>{if(c.st==='pub')keepPub.add(c.uid);});
  PRV.busy='';PRV.res={CHG,CNL,NEW,REL:relL,ASG,OPEN,SKIP,later,sig:cwCfgSig(),d0:Math.min(...T),win:[lo-13*cwDy,hi+13*cwDy],tgt:[...TR.values()].flat().map(x=>[x.id,x.rev]),hc:HC.filter(c=>relDuty.has(c.id)).map(c=>c.id),
    stat:{al:CHG.reduce((s,x)=>s+x.ids.length,0)+CNL.reduce((s,x)=>s+x.ids.length,0)+NEW.reduce((s,n)=>s+n.ids.length,0)+HC.filter(c=>relDuty.has(c.id)).length,rel:relL.length,asg:ASG.length,call:ASG.filter(a=>a.sby).length,ex:ASG.filter(a=>a.ex).length,open:OPEN.reduce((s,o)=>s+o.n,0),note:new Set([...relPub,...keepPub]).size}};
  cwDraw();const t=document.querySelector('#cwMain .cwprop');if(t)t.scrollIntoView({block:'start'});}
function cwPrHtml(){if(PRV.busy)return `<p class="cwbusy">${esc(PRV.busy)}</p>`;const D=PRV.done;
  if(D)return `<section class="mysec cwprop"><h4>${tL('부분 재편성 적용 결과','Partial re-roster result')}</h4><p>${tL(`배정 해제 ${cwN(D.rel)}건 · 운항편 변경 반영 ${cwN(D.chg)}건 · 페어링 취소 ${cwN(D.cnl)}건 · 페어링 생성 ${cwN(D.add)}건 · 신규 배정 ${cwN(D.asg)}건(작성 중)`,`Released ${cwN(D.rel)} · flight changes applied ${cwN(D.chg)} · pairings cancelled ${cwN(D.cnl)} · pairings created ${cwN(D.add)} · new assignments ${cwN(D.asg)} (draft)`)}</p>
    ${D.err.length?`<p class="msg apwarn"><b>${tL(`처리하지 못한 항목 ${cwN(D.err.length)}건`,`${cwN(D.err.length)} items could not be handled`)}</b></p><ul class="cwul">${D.err.slice(0,12).map(e=>`<li>${esc(e)}</li>`).join('')}${D.err.length>12?`<li>${tL(`외 ${cwN(D.err.length-12)}건`,`and ${cwN(D.err.length-12)} more`)}</li>`:''}</ul>`:''}
    <p class="msg">${D.asg?tL('신규 배정은 「작성 중」 상태입니다. 스케줄 계획에서 확인한 후 확정하면 승무원에게 알림이 발송됩니다.','New assignments are drafts. Check them in Roster planning, then publish to notify the crew.'):tL('신규 배정이 없습니다.','There are no new assignments.')}</p>
    <div class="cwact">${D.asg?`<button class="btn pri" data-cw="prgo">${tL('스케줄 계획 열기','Open Roster planning')}</button>`:''}<button class="btn" data-cw="prx">${tL('닫기','Close')}</button></div></section>`;
  const O=PRV.res;if(!O)return '';const s=O.stat,kp=(l,v,sub)=>`<div class="cwkpi"><small>${l}</small><b>${v}</b>${sub?`<span>${sub}</span>`:''}</div>`,dt=t=>`<span class="tnd">${cwDay(t)} ${cwHm(t)}</span>`;
  const KN=k=>i18nMsgL((CW_ALK[k]||[k])[0]),chg=O.CHG.map(X=>{const out=(X.bad||[]).length,keep=X.n-out;return `<div class="cwpropr"><div><b>${esc(X.P.code)}</b> ${[...new Set(X.al.map(a=>a.kind))].map(k=>`<span class="cwk">${KN(k)}</span>`).join(' ')} ${dt(X.b.s)}<p class="msg">${(l=>l.length?l:[X.how])(X.q.split('\n').filter(t=>t&&!/[?？]$/.test(t))).map(t=>esc(i18nMsgL(t))).join('<br>')}</p></div><small>${tL(`배정 유지 ${keep}명${out?` · 해제 ${out}명`:''}`,`${keep} kept${out?` · ${out} released`:''}`)}</small></div>`;}).join('');
  const cnl=O.CNL.map(X=>`<div class="cwpropr"><div><b>${esc(X.P.code)}</b> <span class="cwk">${KN('cnl')}</span> ${dt(X.P.s)}<p class="msg">${esc(X.op.map(l=>l.fl).join(' · '))}</p></div><small>${tL(`페어링 취소 · 배정 ${X.n}명 해제`,`Pairing cancelled · ${X.n} released`)}</small></div>`).join('');
  const add=O.NEW.map(N=>{const a=O.ASG.filter(x=>x.rot===N.r0.code).length,o=O.OPEN.filter(x=>x.rot===N.r0.code).reduce((t,x)=>t+x.n,0);return `<div class="cwpropr"><div><b>${esc(N.r0.code)}</b> <span class="cwk">${KN('add')}</span> ${dt(N.r0.s)}<p class="msg">${esc(N.r0.duties.flatMap(d=>d.legs.filter(l=>!l.dh).map(l=>`${l.fl} ${l.from}→${l.to}`)).join(' · '))}</p></div><small>${tL(`페어링 생성 · 배정 ${a}명${o?` · 미배정 ${o}명`:''}`,`Pairing created · ${a} assigned${o?` · ${o} open`:''}`)}</small></div>`;}).join('');
  /* 승무원 교체: 로테이션 · 직급별로 해제 → 배정 */
  const K={},slot=(rot,pos,s)=>K[rot+'|'+pos]=K[rot+'|'+pos]||{rot,pos,s,out:[],in:[],open:0,why:''};O.REL.forEach(r=>slot(r.rot,r.pos||r.D[0].pos,r.D[0].s).out.push(r));O.ASG.filter(a=>!a.isNew).forEach(a=>slot(a.rot,a.pos,a.s).in.push(a));O.OPEN.filter(o=>!o.isNew).forEach(o=>{const x=slot(o.rot,o.pos,o.s);x.open+=o.n;x.why=o.why;});
  const sw=Object.values(K).sort((a,b)=>a.s-b.s).map(x=>`<div class="cwpropr"><div><b>${esc(x.rot)}</b> <span class="cwk">${prPos(x.pos)}</span> ${dt(x.s)}
      ${x.out.map(r=>`<p class="msg"><span class="gwpill cw-cancel">${tL('해제','Released')}</span> <b>${esc(r.nm)}</b>${r.pub?` <small>${tL('확정된 근무','published')}</small>`:''} — ${esc(r.why||'')}${r.D.length>1?tL(` · 같은 로테이션의 근무 ${r.D.length}건`,` · ${r.D.length} duties in this rotation`):''}${r.started?tL(' · 이미 시작한 근무는 유지',' · duties already started are kept'):''}</p>`).join('')}
      ${x.in.map(a=>`<p class="msg"><span class="gwpill cw-plan">${tL('신규 배정','Assigned')}</span> <b>${esc(a.nm)}</b>${a.sby?` <small>${tL('자택 대기 호출','called from home standby')}</small>`:''}${a.ex?` <small>${tL('회사 기준 예외','company-limit exception')}</small>`:''}</p>`).join('')}
      ${x.open?`<p class="msg apwarn"><span class="gwpill cw-un">${tL('미배정','Open')}</span> ${tL(`${x.open}명`,`${x.open}`)} — ${AU_WHY[x.why]?AU_WHY[x.why][0]():''}. ${AU_WHY[x.why]?AU_WHY[x.why][1]():''}</p>`:''}</div></div>`).join('');
  const sk=O.SKIP.map(x=>`<li><b>${esc(x.a.info.fn||'')}</b> ${KN(x.a.kind)} ${dt(x.a.info.dep)} — ${esc(x.why)}</li>`).join('');
  const sec=(h,b)=>b?`<h5>${h}</h5>${b}`:'',none=!O.CHG.length&&!O.CNL.length&&!O.NEW.length&&!O.REL.length&&!O.ASG.length;
  return `<section class="mysec cwprop"><h4>${tL('부분 재편성 제안','Partial re-roster proposal')}</h4><p class="msg">${tL('변경된 운항편과 인사 · 휴가 변동의 영향을 받는 근무만 다시 편성합니다. 다른 승무원의 스케줄은 변경하지 않습니다. 「제안 적용」을 누르기 전에는 저장되지 않습니다.','Only duties affected by flight changes and HR or leave changes are rostered again. Other crew schedules stay as they are. Nothing is saved until you select Apply proposal.')}</p>
    <div class="cwkpis">${kp(tL('반영할 변경','Changes to apply'),tL(`${cwN(s.al)}건`,cwN(s.al)),O.SKIP.length?tL(`제외 ${cwN(O.SKIP.length)}건`,`${cwN(O.SKIP.length)} left out`):'')}${kp(tL('배정 해제','Released'),tL(`${cwN(s.rel)}명`,cwN(s.rel)))}${kp(tL('신규 배정','New assignments'),tL(`${cwN(s.asg)}명`,cwN(s.asg)),s.call?tL(`자택 대기 호출 ${cwN(s.call)}명`,`${cwN(s.call)} from home standby`):'')}${kp(tL('미배정','Still open'),tL(`${cwN(s.open)}명`,cwN(s.open)),s.note?tL(`알림 대상 ${cwN(s.note)}명`,`${cwN(s.note)} crew notified`):'')}</div>
    ${none?`<p class="msg">${tL('자동으로 반영할 수 있는 변경이 없습니다.','No change can be applied automatically.')}</p>`:''}${sec(tL('운항편 변경 반영','Flight changes'),chg)}${sec(tL('결항','Cancellations'),cnl)}${sec(tL('추가편','Added flights'),add)}${sec(tL('승무원 교체','Crew replacements'),sw)}
    ${sk?`<h5>${tL('제외된 변경','Left out')}</h5><ul class="cwul">${sk}</ul>`:''}${O.later?`<p class="msg">${tL(`45일 이후의 변경 ${cwN(O.later)}건은 다음 실행에서 처리합니다.`,`${cwN(O.later)} changes more than 45 days ahead are handled in the next run.`)}</p>`:''}
    <p class="msg">${tL('확정된 근무에서 해제되거나 시각이 변경되는 승무원에게는 알림이 발송됩니다. 신규 배정은 「작성 중」으로 저장되며, 스케줄을 확정하면 알림이 발송됩니다.','Crew released from a published duty, or whose published duty changes, are notified. New assignments are saved as drafts and notified when you publish.')}</p>
    <div class="cwact"><button class="btn pri" data-cw="prapply"${none?' disabled':''}>${tL('제안 적용','Apply proposal')}</button><button class="btn" data-cw="prx">${tL('닫기','Close')}</button></div></section>`;}
/* 적용 직전 확인(GPT PR 22): 제안을 만든 뒤 페어링 · 배정 · 유지할 수 없는 승무원 · 인사 변동이 달라졌으면 아무것도 저장하지 않음 */
async function prStale(O){const ids=new Map();O.tgt.forEach(([id,rev])=>ids.set(id,rev));O.CHG.concat(O.CNL).forEach(X=>ids.set(X.P.id,X.P.rev));O.REL.forEach(r=>r.D.forEach(d=>ids.set(d.pair,d.rev)));
  const PR=await cwPairs(O.win[0],O.win[1]);if(!PR.ok)return PR.err||tL('불러오지 못했습니다.','Could not load.');const by=new Map(PR.rows.map(p=>[p.id,p])),ST=tL('제안을 만든 후 스케줄이 변경되었습니다. 부분 재편성을 다시 실행하세요.','The schedule changed after this proposal was made. Run partial re-roster again.');
  for(const [id,rev] of ids){const p=by.get(id);if(!p||p.st!=='open'||p.rev!==rev)return ST;}
  for(const r of O.REL)for(const d of r.D){const c=(by.get(d.pair).crew||[]).find(c=>c.id===d.id);if(!c||c.st!==d.st)return ST;}
  for(const X of O.CHG){const r=await gApi('POST',`crew/pairs/${X.P.id}`,Object.assign({},X.b,{dry:1})),key=L=>(L||[]).map(b=>b.uid).sort().join();if(!(r.ok||(r.bad&&r.bad.length))||key(r.bad)!==key(X.bad))return ST;}
  if(O.hc.length){const h=await gApi('GET','crew/hrconf');if(!h.ok)return h.err||ST;const S=new Set((h.rows||[]).map(x=>x.id));if(O.hc.some(id=>!S.has(id)))return ST;}
  return '';}
async function cwPrApply(){if(PRV.busy)return;try{await cwPrApply0();}finally{if(PRV.busy){PRV.busy='';cwDraw();}}}
async function cwPrApply0(){const O=PRV.res;if(!O)return;const s=O.stat;
  if(!await ask(tL(`부분 재편성 제안을 적용하시겠습니까?\n변경 반영 ${cwN(s.al)}건 · 배정 해제 ${cwN(s.rel)}명 · 신규 배정 ${cwN(s.asg)}명(작성 중)${s.open?` · 미배정 ${cwN(s.open)}명`:''}${s.note?`\n확정된 근무가 변경되는 승무원 ${cwN(s.note)}명에게 알림이 발송됩니다.`:''}`,`Apply the partial re-roster proposal?\n${cwN(s.al)} changes · ${cwN(s.rel)} released · ${cwN(s.asg)} new assignments (draft)${s.open?` · ${cwN(s.open)} still open`:''}${s.note?`\n${cwN(s.note)} crew with published duties are notified.`:''}`)))return;
  const say=async t=>{PRV.busy=t;cwDraw();await new Promise(r=>setTimeout(r,0));};
  if(await cwCfgSync()||O.sig!==cwCfgSig()){PRV.res=null;PRV.busy='';noticeMsg(tL('규정 값이 변경되었습니다. 부분 재편성을 다시 실행하세요.','The rule settings changed. Run partial re-roster again.'),1);cwDraw();return;}
  await say(tL('제안을 만든 후 변경된 내용이 있는지 확인하는 중…','Checking that nothing changed since the proposal…'));{const st=await prStale(O);if(st){PRV.res=null;PRV.busy='';noticeMsg(st,1);await cwLoad();return;}}
  const L={rel:0,chg:0,cnl:0,add:0,asg:0,err:[]},badP=new Set(),PIDN={},done=(how,id)=>gApi('POST',`crew/alerts/${encodeURIComponent(id)}`,{how});
  await say(tL('배정을 해제하는 중…','Releasing assignments…'));
  for(const r of O.REL)for(const d of r.D){const x=await gApi('POST','crew/unassign',{id:d.id,rev:d.rev});if(x.ok)L.rel++;else{L.err.push(`${r.nm} ${d.code}: ${i18nMsgL(x.err||'배정을 해제하지 못했습니다.')}`);badP.add(d.pair);}}
  await say(tL('운항편 변경을 반영하는 중…','Applying flight changes…'));
  for(const X of O.CHG){const r=await cwAlDo(X);if(r.ok){L.chg++;if(r.warn)L.err.push(i18nMsgL(r.msg));}else{L.err.push(`${X.P.code}: ${i18nMsgL(r.err)}`);badP.add(X.P.id);}}
  for(const X of O.CNL){const r=await cwAlDo(X);if(r.ok)L.cnl++;else L.err.push(`${X.P.code}: ${i18nMsgL(r.err)}`);}
  for(const N of O.NEW){const r=await gApi('POST','crew/pairs',{rows:N.rows});if(r.ok){L.add++;N.rows.forEach((x,i)=>PIDN[x.code]=r.ids[i]);}else{N.fail=1;L.err.push(`${N.r0.code}: ${i18nMsgL(r.err||'페어링을 생성하지 못했습니다.')}`);}}
  await say(tL('신규 배정을 저장하는 중…','Saving new assignments…'));
  const rows=O.ASG.flatMap(a=>a.rws.map(x=>({pair:x.pair||PIDN[x.code],pos:x.pos,uid:x.uid,sby:x.sby,_r:a.rot,_n:a.nm,_c:x.code}))).filter(x=>x.pair&&!badP.has(x.pair)).sort((a,b)=>a.uid<b.uid?-1:a.uid>b.uid?1:0),n=rows.length,badR=new Set();let i=0;
  while(i<n){const us=new Set();let e=i;while(e<n&&e-i<600){us.add(rows[e].uid);if(us.size>40)break;e++;}const part=rows.slice(i,e),r=await gApi('POST','crew/plan',{rows:part.map(x=>({pair:x.pair,pos:x.pos,uid:x.uid,sby:x.sby})),more:e<n?1:0,cfgSig:O.sig});
    if(!r.ok){L.err.push(i18nMsgL(r.err||'배정을 저장하지 못했습니다.'));rows.slice(i).forEach(x=>badR.add(x._r));break;}   /* 보내지 못한 뒤 묶음의 로테이션도 실패로(GPT PR 22) */L.asg+=r.n;(r.bad||[]).forEach(b=>{const x=part[b[0]];if(x){badR.add(x._r);L.err.push(`${x._n} ${x._c}: ${i18nMsgL(b[1])}`);}});i=e;}
  /* 추가편 알림은 모든 자리가 채워졌을 때만 종료 */
  for(const N of O.NEW){if(N.fail||badR.has(N.r0.code)||O.OPEN.some(o=>o.rot===N.r0.code))continue;const c=O.ASG.filter(a=>a.rot===N.r0.code).length;for(const id of N.ids)await done(`페어링 ${N.r0.code} 생성 · 자동 배정 ${c}명`,id);}
  PRV.busy='';PRV.res=null;PRV.done=Object.assign(L,{d0:O.d0});noticeMsg(L.err.length?tL(`부분 재편성을 적용했습니다. 처리하지 못한 항목이 ${cwN(L.err.length)}건 있습니다.`,`Partial re-roster applied. ${cwN(L.err.length)} items could not be handled.`):tL('부분 재편성을 적용했습니다.','Partial re-roster applied.'),L.err.length?1:0);CW.people=null;await cwLoad();}
async function cwPrAct(k){if(k==='prrun')return cwPrRun();if(k==='prapply')return cwPrApply();if(k==='prx'){PRV.res=null;PRV.done=null;return cwDraw();}
  if(k==='prgo'){const d=(PRV.done||{}).d0||cwNow();PRV.done=null;CW.d0=cwStart(d);if(!cwNarrow())CW.days=7;CW.view='bd';return cwLoad();}}
