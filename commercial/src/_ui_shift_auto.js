/* ═════════ 근무표 자동 초안 — 3.26.0 ═════════
   조건(규칙 세트 · 필수 요청 · 가능 근무조)을 지키면서 필요 인원을 채우고, 야간 · 이른 · 주말 근무를 고르게 나누고, 희망 요청을 되도록 반영.
   방식: ① 날짜순 배치(휴무일 → 근무조) ② 비용을 줄이는 방향으로 변경해 보기(담금질 탐색) ③ 마무리 다듬기.
   지키는 조건(규칙이 켜져 있을 때): 근무 겹침 · 근무 간격 · 야간 다음 날 · 연속 근무 · 이른/야간 연속 · 주 1회 휴일 · 주 최대 근로 · 자격 · 야간/이른 가능 여부 · 필수 휴무/연차.
   줄이는 것: 필요 인원 부족 > 감독자 공백 > 계약시간 차이 · 월 휴무일 > 희망 요청 > 공평(야간 · 이른 · 주말) > 근무 흐름. */
const SFA={opt:{mode:'fill',fN:1,fE:1,fW:1,pO:1,pS:1,pri:'need',lvl:1},seed:1,busy:0,last:null};
const SFA_OFF=-1,SFA_LV=-2,SFA_NW=-3,SFA_BL=-4,SFA_IX=6;
function sfaRng(seed){let a=(seed>>>0)||1;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

/* ── 모델 ── */
function sfaPT(P,S){const eH=sfRv(S,'eH')*60,on=k=>sfRule(S,k).m!=='O',dMax=on('dMax')?sfRule(S,'dMax').v*60:0,brk=on('brk'),PT=[];
  for(const c of Object.keys(P).sort()){const p=P[c];if(!SF_WORK(p.k))continue;const x=sfPatCalc(p,S);if(x.s==null)continue;const st=[],nx=[];
    for(let i=0;i<48;i++){const m=i*30;if(sfAt(x,m))st.push(i);if(sfAt(x,m+1440))nx.push(i);}   // 휴게 중 칸은 인원에서 뺌(sfCover와 같은 식, 3.26.3)
    const bad=(dMax&&x.w>dMax)||(brk&&(x.b||0)<sfBrkNeed(x.span-(x.b||0),S));
    PT.push({c,kd:p.k,s:x.s,e:x.e,w:x.w,b:x.b||0,bq:x.bq,early:x.s<eH,nt:!!(x.x||x.night>=120),auto:p.k==='W'&&!bad,sk:p.sk||'',dept:p.dept||'',st,nx});}
  return PT;}
// 직원이 배정 가능한 근무조: 직원 정보의 「자동 배치 근무조」가 있으면 그것, 없으면 부서 · 공통 · 가진 자격이 필요한 근무조
function sfaAllow(e,PT,S){const on=k=>sfRule(S,k).m!=='O',skOn=on('skill'),stOn=on('staff'),sk=e.sk||[];
  const ok=p=>p.auto&&(!p.sk||!skOn||sk.includes(p.sk))&&(!p.nt||!stOn||e.night!==0)&&(!p.early||!stOn||e.early!==0);
  const pc=String(e.pc||'').split(/[\s,·]+/).filter(Boolean),ix=f=>PT.map((p,i)=>f(p)?i:-1).filter(i=>i>=0);
  if(pc.length)return ix(p=>pc.includes(p.c)&&ok(p));
  let L=ix(p=>ok(p)&&(p.dept===(e.dept||'')||!p.dept||(p.sk&&sk.includes(p.sk))));
  if(!L.length)L=ix(p=>ok(p)&&!p.sk&&p.s>=420&&p.s<=600);   // 부서에 맞는 근무조가 없으면 자격이 필요 없는 주간(07–10시 시작) 근무조
  return L;}
function sfaModel(ym,stn,dept,opt){const S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),N=sfDays(ym),n0=dnum(ym+'-01'),R=sfRos(ym,stn),PT=sfaPT(P,S),ci={},IX=SFA_IX;PT.forEach((p,i)=>ci[p.c]=i);
  const on=k=>sfRule(S,k).m!=='O',rv=k=>+sfRule(S,k).v||0,PV=Object.values(P),offs=PV.filter(p=>p.k==='O');
  const offC=(offs.find(p=>p.c==='휴')||offs[0]||{}).c||'',holC=(PV.find(p=>p.k==='H')||{}).c||offC,lvC=(PV.find(p=>p.k==='L')||{}).c||'';
  const RU={dsp:on('dsp')?(rv('dsp')||10)*60:0,intv:on('intv')?rv('intv')*60:0,nNext:on('nNext')?1:0,consec:on('consec')?rv('consec'):0,eCon:on('eCon')?rv('eCon'):0,nCon:on('nCon')?rv('nCon'):0,rest:on('rest')?(rv('rest')||1):0,wkS:rv('wkS')||1,wk52:on('wk52')&&!(rv('small')&&S.base!=='JP')?rv('wk52')*60:0,wkCo:on('wkCo')?rv('wkCo')*60:0,offM:on('offM')?rv('offM'):0,wkndM:on('wkndM')?rv('wkndM'):0,ctr:on('ctr')?rv('ctr')*60:480,dstd:rv('dstd')*60,sup:on('sup')?1:0,skill:on('skill')?1:0,staff:on('staff')?1:0,skx:on('skx')?1:0};
  const dow=[0],hd=[0],wk=[0],need=[null],nd=sfNeed(stn);
  for(let d=1;d<=N;d++){const n=n0+d-1,w=isoDow(n),h=hol.has(dstr(n));dow.push(w);hd.push(h?1:0);wk.push(w>=6||h?1:0);const H=nd[h?8:w];let a=null;if(H&&H.some(v=>+v>0)){a=new Float32Array(48);for(let i=0;i<48;i++)a[i]=+H[i>>1]||0;}need.push(a);}
  const val=c=>{if(!c)return SFA_BL;const p=P[c];if(!p)return SFA_NW;if(p.k==='O'||p.k==='H')return SFA_OFF;if(p.k==='L')return SFA_LV;return SF_WORK(p.k)&&ci[c]!=null?ci[c]:SFA_NW;};
  const E=[],noPat=[];
  for(const e of sfEmps(stn,'')){const inS=!dept||e.dept===dept,a=(R.a&&R.a[e.id])||{},lk=(R.lk&&R.lk[e.id])||{},rq=sfReq(ym,e.id),A=new Int16Array(N+14).fill(SFA_BL),FX=new Uint8Array(N+14).fill(1),OUT=new Uint8Array(N+14),RQ={},sk=e.sk||[];
    for(let d=-6;d<=0;d++)A[d+IX]=val(sfCode(e,n0+d-1));for(let d=N+1;d<=N+7;d++)A[d+IX]=val(sfCode(e,n0+d-1));
    let allow=sfaAllow(e,PT,S);
    for(const dk in rq){const r=rq[dk],d=+dk;if(d<1||d>N)continue;const pi=r.t==='S'&&ci[r.c]!=null?ci[r.c]:-1;RQ[d]={t:r.t,must:r.must?1:0,p:pi,c:r.c||''};
      if(pi>=0&&!allow.includes(pi)){const p=PT[pi];if(p.auto&&(!p.sk||!RU.skill||sk.includes(p.sk))&&(!p.nt||!RU.staff||e.night!==0)&&(!p.early||!RU.staff||e.early!==0))allow=allow.concat(pi);}}   // 희망 근무조는 자격 · 가능 여부가 맞으면 후보에 넣음
    const dsp=RU.dsp&&sk.includes(SF_DSP)?1:0;if(dsp)allow=allow.filter(x=>PT[x].w<=RU.dsp);   // 3.212.0 운항관리사: 24시간 중 10시간을 넘는 근무조는 처음부터 뺌
    const none=inS&&!allow.length;if(none)noPat.push(e.nm);
    for(let d=1;d<=N;d++){const c=a[d]||'',p=P[c],r=RQ[d];
      const fixed=!inS||none||lk[d]||(c&&(opt.mode!=='redo'||!(p&&(p.k==='O'||p.k==='H'||p.k==='W'))));   // 다시 만들기: 잠근 칸 · 연차 · 결근 · 교육 · 대기 칸은 남김
      if(fixed){A[d+IX]=val(c);continue;}
      FX[d+IX]=0;OUT[d+IX]=1;if(r&&r.t==='O'&&r.must){A[d+IX]=SFA_OFF;FX[d+IX]=1;}else if(r&&r.t==='L'&&lvC){A[d+IX]=SFA_LV;FX[d+IX]=1;}}
    let xd=null;if(RU.skx&&((e.sx&&Object.keys(e.sx).length)||e.ps)){const lim=ds=>dnum(ds)-n0+1;PT.forEach((p,pi)=>{let L=1e9;if(p.sk&&sk.includes(p.sk)&&e.sx&&e.sx[p.sk])L=lim(e.sx[p.sk]);if(e.ps&&p.kd==='W')L=Math.min(L,lim(e.ps));if(L<N){xd=xd||{};xd[pi]=L;}});}   // 만료일 뒤에는 넣지 않음(3.27.0)
    const as={};for(const x of allow)as[x]=1;const spec=allow.filter(x=>PT[x].sk&&sk.includes(PT[x].sk)),ss={};for(const x of spec)ss[x]=1;
    E.push({id:e.id,nm:e.nm,dept:e.dept||'',sup:sk.includes('감독')?1:0,dsp,inS,allow,as,xd,spec:spec.length&&spec.length<allow.length?ss:null,A,FX,OUT,RQ,paidT:(e.wh>0?e.wh:40)*60*N/7,wh:e.wh>0?e.wh:40,lk});}
  return {ym,stn,dept,N,n0,PT,E,need,dow,hd,wk,RU,offC,holC,lvC,noPat,wk0:1-((dow[1]-RU.wkS+7)%7),S,P};}
function sfaCov(M){const {N,PT,E}=M,cov=[],sp=[];for(let d=0;d<=N+1;d++){cov.push(new Int16Array(48));sp.push(new Int16Array(48));}
  const add=(i,d,v,k)=>{if(v<0)return;const p=PT[v],s=E[i].sup;if(d>=1&&d<=N){const c=cov[d],q=sp[d];for(const x of p.st){c[x]+=k;if(s)q[x]+=k;}}
    if(d+1>=1&&d+1<=N&&p.nx.length){const c=cov[d+1],q=sp[d+1];for(const x of p.nx){c[x]+=k;if(s)q[x]+=k;}}};
  for(let i=0;i<E.length;i++)for(let d=0;d<=N;d++)add(i,d,E[i].A[d+SFA_IX],1);return {cov,sp,add};}
/* 운항관리사 근무 기준: 날 x의 근무가 기준에 맞지 않으면 그 내용(at = 날 → 근무조 번호 또는 상태) */
function sfaDsp(M,x,at){const PT=M.PT,g=n=>{if(n<-6||n>M.N+7)return undefined;const v=at(n);return v>=0?{s:n*1440+PT[v].s,e:n*1440+PT[v].e,b:PT[v].b,q:PT[v].bq!=null?n*1440+PT[v].bq:null}:v===SFA_BL||v===SFA_NW?undefined:null;};return sfDspBad(g,x,M.RU.dsp);}
// 그 칸에 근무조 p를 입력하면 어기는 조건(없으면 ''). 앞뒤 칸은 지금 값 기준
function sfaCheck(M,i,d,pi){const {N,PT,RU}=M,e=M.E[i],A=e.A,IX=SFA_IX,p=PT[pi],at=x=>x===d?pi:A[x+IX];
  if(e.xd&&e.xd[pi]!=null&&d>e.xd[pi])return '자격 · 출입증 만료일 뒤';
  for(let k=1;k<=2;k++){const z=A[d-k+IX];if(z>=0){const q=PT[z],gap=k*1440+p.s-q.e;if(gap<0)return `앞 근무(${q.c})와 시간이 겹침`;if(RU.intv&&gap<RU.intv)return `앞 근무(${q.c})와 간격 ${sfH(gap)}시간(기준 ${RU.intv/60}시간)`;if(RU.nNext&&q.nt&&k===1&&p.s<720)return `전날 야간(${q.c}) 다음 날 오전 근무`;break;}if(z!==SFA_BL)break;}
  for(let k=1;k<=2;k++){const z=A[d+k+IX];if(z>=0){const q=PT[z],gap=k*1440+q.s-p.e;if(gap<0)return `다음 근무(${q.c})와 시간이 겹침`;if(RU.intv&&gap<RU.intv)return `다음 근무(${q.c})와 간격 ${sfH(gap)}시간(기준 ${RU.intv/60}시간)`;if(RU.nNext&&p.nt&&k===1&&q.s<720)return `야간 다음 날(${q.c}) 오전 근무`;break;}if(z!==SFA_BL)break;}
  if(e.dsp)for(let x=d;x<=Math.min(N,d+7);x++){const b=sfaDsp(M,x,at);if(b.length)return sfDspMsg(b[0],RU.dsp);}
  const run=(lim,f,lab)=>{if(!lim)return '';let c=1;for(let x=d-1;x>=-6;x--){const z=A[x+IX];if(z>=0&&f(PT[z]))c++;else break;}for(let x=d+1;x<=N+7;x++){const z=A[x+IX];if(z>=0&&f(PT[z]))c++;else break;}return c>lim?`${lab} ${c}일 연속(기준 ${lim}일)`:'';};
  let m=run(RU.consec,()=>true,'근무');if(m)return m;if(p.early){m=run(RU.eCon,q=>q.early,'이른 근무');if(m)return m;}if(p.nt){m=run(RU.nCon,q=>q.nt,'야간 근무');if(m)return m;}
  const a=d-((M.dow[d]-RU.wkS+7)%7);let off=0,bl=0,all=0;for(let x=a;x<a+7;x++){const z=at(x);if(z===SFA_OFF)off++;else if(z===SFA_BL)bl++;else if(z>=0)all+=PT[z].w;}
  if(RU.rest&&off+bl<RU.rest)return `그 주에 휴일이 ${off}일(기준 ${RU.rest}일 이상)`;if(RU.wk52&&all>RU.wk52)return `그 주 근무 ${sfH(all)}시간(기준 ${RU.wk52/60}시간)`;if(RU.wkCo&&all>RU.wkCo)return `그 주 근무 ${sfH(all)}시간(회사 기준 ${RU.wkCo/60}시간)`;return '';}

/* ── 풀이 ── */
function sfaSolver(M,opt,seed){const {N,PT,E,need,RU}=M,IX=SFA_IX,rnd=sfaRng(seed),nE=E.length,ri=n=>Math.floor(rnd()*n);
  const W={need:30,need2:4,over:.3,sup:30,even:.05,hard:20000,po:opt.pO?(opt.pri==='req'?900:25):0,ps:opt.pS?(opt.pri==='req'?600:15):0,fN:opt.fN?6:0,fE:opt.fE?4:0,fW:opt.fW?6:0,ctrIn:.6,ctrOut:60,offM:80,spec:1.5,back:2,iso:3,one:1.5,longOff:2};
  if(opt.pri==='fair'){W.fN*=5;W.fE*=5;W.fW*=5;}
  const CV=sfaCov(M),cov=CV.cov,sp=CV.sp,addCov=CV.add;
  const xN=new Float64Array(nE),xE=new Float64Array(nE),xW=new Float64Array(nE),eC=new Float64Array(nE),eH=new Int32Array(nE),dC=new Float64Array(N+2);
  function dayCost(d){const H=need[d],c=cov[d],q=sp[d];let v=0;for(let s=0;s<48;s++){const n=c[s];if(H){const nd=H[s];if(n<nd){const k=nd-n;v+=k*W.need+k*k*W.need2;}else if(n>nd)v+=(n-nd)*W.over;}else v+=n*n*W.even;if(RU.sup&&n>0&&q[s]===0)v+=W.sup;}return v;}
  function empEval(i){const e=E[i],A=e.A;let hard=0,soft=0,nn=0,ne=0,nw=0,paid=0,off=0,wkOff=0;
    for(let d=1;d<=N+1;d++){const v=A[d+IX];
      if(d<=N){if(v>=0){const p=PT[v];if(e.xd&&e.xd[v]!=null&&d>e.xd[v]&&!e.FX[d+IX])hard++;paid+=p.w;if(p.nt)nn++;if(p.early)ne++;if(M.wk[d])nw++;if(e.spec&&!e.spec[v])soft+=W.spec;}else if(v===SFA_OFF){off++;if(M.dow[d]>=6)wkOff++;}else if(v===SFA_LV)paid+=RU.dstd;
        const r=e.RQ[d];if(r&&v!==SFA_BL){if(r.t==='O'&&!r.must&&v>=0)soft+=W.po;else if(r.t==='S'&&r.p>=0&&v!==r.p)soft+=W.ps;}
        // 근무 흐름: 하루만 근무 · 하루만 휴무 · 긴 휴무
        const a=A[d-1+IX],b=A[d+1+IX];if(v>=0){if(a<0&&a!==SFA_BL&&b<0&&b!==SFA_BL)soft+=W.iso;}else if(v===SFA_OFF){if(a>=0&&b>=0)soft+=W.one;else if(a===SFA_OFF&&A[d-2+IX]===SFA_OFF&&A[d-3+IX]===SFA_OFF)soft+=W.longOff;}}
      if(v<0)continue;const p=PT[v];
      for(let k=1;k<=2;k++){const z=A[d-k+IX];if(z>=0){const q=PT[z],gap=k*1440+p.s-q.e;if(gap<0)hard+=2;else if(RU.intv&&gap<RU.intv)hard++;if(RU.nNext&&q.nt&&k===1&&p.s<720)hard++;if(d<=N&&k===1&&q.s-p.s>180)soft+=W.back;break;}if(z!==SFA_BL)break;}}
    const run=(lim,f)=>{if(!lim)return;let c=0;for(let d=-6;d<=N;d++){const v=A[d+IX];if(v>=0&&f(PT[v]))c++;else c=0;if(d>=1&&c>lim){const z=A[d+1+IX];if(d===N||!(z>=0&&f(PT[z])))hard+=c-lim;}}};
    run(RU.consec,()=>true);run(RU.eCon,p=>p.early);run(RU.nCon,p=>p.nt);
    if(e.dsp)for(let d=1;d<=N;d++)hard+=sfaDsp(M,d,x=>A[x+IX]).length;
    for(let a=M.wk0;a<=N;a+=7){let o=0,known=1,all=0;for(let d=a;d<a+7;d++){const v=A[d+IX];if(v===SFA_OFF)o++;else if(v===SFA_BL)known=0;else if(v>=0)all+=PT[v].w;}if(RU.rest&&known&&o<RU.rest)hard++;if(RU.wk52&&all>RU.wk52)hard++;if(RU.wkCo&&all>RU.wkCo)hard++;}
    if(e.inS&&e.nFree){const ad=Math.abs(paid-e.paidT)/60,tol=RU.ctr/60;soft+=ad>tol?W.ctrIn*tol*tol+W.ctrOut*(ad-tol):W.ctrIn*ad*ad;
      if(RU.offM&&off<RU.offM)soft+=W.offM*(RU.offM-off);if(RU.wkndM&&wkOff<RU.wkndM)soft+=W.offM*.5*(RU.wkndM-wkOff);}
    xN[i]=nn;xE[i]=ne;xW[i]=nw;eH[i]=hard;return hard*W.hard+soft;}
  // 채울 칸 · 목표 근무일
  const free=[],act=[];let cells=0;
  for(let i=0;i<nE;i++){const e=E[i],f=[];let fp=0,fw=0,fo=0;for(let d=1;d<=N;d++){const v=e.A[d+IX];if(!e.FX[d+IX])f.push(d);else if(v>=0){fp+=PT[v].w;fw++;}else if(v===SFA_OFF)fo++;else if(v===SFA_LV)fp+=RU.dstd;}
    free.push(f);e.nFree=f.length;cells+=f.length;let wn=0;if(f.length){act.push(i);const aw=e.allow.reduce((s,x)=>s+PT[x].w,0)/e.allow.length;wn=Math.max(0,Math.min(f.length-Math.max(0,RU.offM-fo),Math.round((e.paidT-fp)/aw)));}
    e.wn=wn;e.wd=fw+wn;}
  // 공평 묶음: 부서별, 그 근무에 배정 가능한 직원끼리. 몫은 근무일 수에 비례
  const G=[],gOf=[new Int16Array(nE).fill(-1),new Int16Array(nE).fill(-1),new Int16Array(nE).fill(-1)],XS=[xN,xE,xW],WF=[W.fN,W.fE,W.fW];
  for(let m=0;m<3;m++){if(!WF[m])continue;const by={};for(let i=0;i<nE;i++){const e=E[i];if(!e.wd)continue;if(m===0&&!e.allow.some(x=>PT[x].nt))continue;if(m===1&&!e.allow.some(x=>PT[x].early))continue;(by[e.dept]=by[e.dept]||[]).push(i);}
    for(const k in by){const ix=by[k];if(ix.length<2)continue;const tw=ix.reduce((s,i)=>s+E[i].wd,0);G.push({m,ix,r:ix.map(i=>E[i].wd/tw),w:WF[m]});for(const i of ix)gOf[m][i]=G.length-1;}}
  const gC=new Float64Array(G.length);
  function grpCost(g){const q=G[g],X=XS[q.m];let T=0;for(const i of q.ix)T+=X[i];let c=0;for(let k=0;k<q.ix.length;k++){const dv=X[q.ix[k]]-q.r[k]*T;c+=dv*dv;}return c*q.w;}
  /* ① 날짜순 배치 */
  const set=(i,d,v)=>{const A=E[i].A;addCov(i,d,A[d+IX],-1);A[d+IX]=v;addCov(i,d,v,1);};
  (function build(){if(!cells)return;const dem=[0];let ds=0;for(let d=1;d<=N;d++){let s=0;if(need[d])for(let k=0;k<48;k++)s+=need[d][k];else s=1;dem.push(s);ds+=s;}
    if(!need.some(Boolean)){for(let d=1;d<=N;d++)dem[d]=1;ds=N;}else{const mn=ds/N*.3;ds=0;for(let d=1;d<=N;d++){if(!need[d])dem[d]=mn;ds+=dem[d];}}
    const tw=act.reduce((s,i)=>s+E[i].wn,0),done=new Int32Array(nE),wkd=new Int32Array(nE),cN=new Int32Array(nE),cE=new Int32Array(nE);let carry=0;
    for(let d=1;d<=N;d++){const cand=[];
      for(const i of act){const e=E[i],A=e.A;if(e.FX[d+IX])continue;let wr=0,or=0;for(let x=d-1;x>=-6&&A[x+IX]>=0;x--)wr++;for(let x=d-1;x>=-6&&A[x+IX]===SFA_OFF;x--)or++;
        let fl=0;for(const x of free[i])if(x>=d)fl++;const ql=e.wn-done[i];let mo=RU.consec&&wr>=RU.consec;
        if(RU.rest&&!mo){const a=d-((M.dow[d]-RU.wkS+7)%7);let off=0,later=0;for(let x=a;x<a+7;x++){const z=A[x+IX];if(z===SFA_OFF)off++;else if(x>d&&(z===SFA_BL||(x<=N&&!e.FX[x+IX])))later++;}if(off<RU.rest&&!later)mo=1;}
        const r=e.RQ[d];let sc=(fl?ql/fl:0)*10+rnd()*1.5;if(r&&r.t==='O')sc-=W.po?8:0;if(or===1)sc-=3;else if(or>=2)sc+=3;if(wr>=5)sc-=4;if(M.wk[d])sc-=(wkd[i]-d/7*.9)*2;if(ql<=0)sc-=20;
        cand.push({i,sc,mo,mw:!mo&&ql>=fl&&ql>0});}
      const want=tw*dem[d]/ds+carry;let nW=Math.max(0,Math.min(cand.length,Math.round(want)));cand.sort((a,b)=>(b.mw-a.mw)||(a.mo-b.mo)||(b.sc-a.sc));
      const work=[];for(const c of cand){if(!c.mo&&(c.mw||work.length<nW))work.push(c.i);else set(c.i,d,SFA_OFF);}
      work.sort((a,b)=>(E[b].sup-E[a].sup)||(E[a].allow.length-E[b].allow.length)||(rnd()-.5));let did=0;
      for(const i of work){const e=E[i];let best=-1,bv=1e18;const base=dayCost(d)+(d<N?dayCost(d+1):0);
        for(const pi of e.allow){if(sfaCheck(M,i,d,pi))continue;const p=PT[pi];set(i,d,pi);let v=dayCost(d)+(d<N?dayCost(d+1):0)-base;set(i,d,SFA_BL);
          if(p.nt)v+=cN[i]*3*(W.fN?1:0);if(p.early)v+=cE[i]*2*(W.fE?1:0);const r=e.RQ[d];if(r&&r.t==='S'&&r.p>=0&&r.p!==pi)v+=W.ps;if(e.spec&&!e.spec[pi])v+=W.spec;v+=rnd()*.5;if(v<bv){bv=v;best=pi;}}
        if(best<0){set(i,d,SFA_OFF);continue;}set(i,d,best);done[i]++;did++;if(PT[best].nt)cN[i]++;if(PT[best].early)cE[i]++;if(M.wk[d])wkd[i]++;}
      carry=want-did;}})();
  let cost=0;for(let d=1;d<=N;d++){dC[d]=dayCost(d);cost+=dC[d];}for(let i=0;i<nE;i++){eC[i]=empEval(i);cost+=eC[i];}for(let g=0;g<G.length;g++){gC[g]=grpCost(g);cost+=gC[g];}
  const cost0=cost;
  /* ② 변경해 보기 */
  const dayFree=[[]];for(let d=1;d<=N;d++){const L=[];for(const i of act)if(!E[i].FX[d+IX])L.push(i);dayFree.push(L);}
  const es=[],dsT=[],gs=[],sv=[];
  function tryMove(ch,T){es.length=0;dsT.length=0;gs.length=0;sv.length=0;
    for(const [i,d,v] of ch){const o=E[i].A[d+IX];if(es.indexOf(i)<0)es.push(i);
      for(const z of [o,v]){if(z<0)continue;if(dsT.indexOf(d)<0)dsT.push(d);if(d<N&&PT[z].nx.length&&dsT.indexOf(d+1)<0)dsT.push(d+1);}}
    for(const i of es)for(let m=0;m<3;m++){const g=gOf[m][i];if(g>=0&&gs.indexOf(g)<0)gs.push(g);}
    let before=0;for(const d of dsT)before+=dC[d];for(const i of es)before+=eC[i];for(const g of gs)before+=gC[g];
    for(const i of es)sv.push(eC[i],xN[i],xE[i],xW[i],eH[i]);const sd=dsT.map(d=>dC[d]),sg=gs.map(g=>gC[g]),so=ch.map(([i,d])=>E[i].A[d+IX]);
    for(const [i,d,v] of ch)set(i,d,v);
    let after=0;for(const i of es){eC[i]=empEval(i);after+=eC[i];}for(const d of dsT){dC[d]=dayCost(d);after+=dC[d];}for(const g of gs){gC[g]=grpCost(g);after+=gC[g];}
    const dl=after-before;if(dl<=0||(T>0&&rnd()<Math.exp(-dl/T))){cost+=dl;return true;}
    for(let k=ch.length-1;k>=0;k--)set(ch[k][0],ch[k][1],so[k]);
    es.forEach((i,k)=>{eC[i]=sv[k*5];xN[i]=sv[k*5+1];xE[i]=sv[k*5+2];xW[i]=sv[k*5+3];eH[i]=sv[k*5+4];});dsT.forEach((d,k)=>{dC[d]=sd[k];});gs.forEach((g,k)=>{gC[g]=sg[k];});return false;}
  const total=cells?Math.min(6000000,Math.round(cells*[300,1200,4000][opt.lvl==null?1:opt.lvl])):0,T0=12,T1=.15;let it=0,acc=0,best=Infinity,snap=null,snapAt=0;
  const take=()=>{snap=act.map(i=>E[i].A.slice());best=cost;snapAt=it;};
  function randMove(T){const i=act[ri(act.length)],e=E[i],f=free[i],A=e.A,u=rnd();
    if(u<.33){const d=f[ri(f.length)],v=A[d+IX];if(v<0||e.allow.length<2)return 0;let nv=e.allow[ri(e.allow.length)];if(nv===v)return 0;return tryMove([[i,d,nv]],T);}
    if(u<.62){const d1=f[ri(f.length)],d2=f[ri(f.length)],a=A[d1+IX],b=A[d2+IX];if(d1===d2||(a>=0)===(b>=0))return 0;const [dw,dof,p]=a>=0?[d1,d2,a]:[d2,d1,b];return tryMove([[i,dw,SFA_OFF],[i,dof,rnd()<.6?p:e.allow[ri(e.allow.length)]]],T);}
    if(u<.9){const d=f[ri(f.length)],L=dayFree[d];if(L.length<2)return 0;const j=L[ri(L.length)];if(j===i)return 0;const a=A[d+IX],b=E[j].A[d+IX];if(a===b||(b>=0&&!e.as[b])||(a>=0&&!E[j].as[a]))return 0;return tryMove([[i,d,b],[j,d,a]],T);}
    const d=f[ri(f.length)],v=A[d+IX];return tryMove([[i,d,v>=0?SFA_OFF:e.allow[ri(e.allow.length)]]],T);}
  /* ③ 다듬기: 한 칸씩 더 나은 값이 있으면 바꿈 */
  function polish(){for(let pass=0;pass<3;pass++){let ch=0;for(const i of act){const e=E[i];for(const d of free[i]){const v=e.A[d+IX];for(const nv of e.allow.concat(SFA_OFF)){if(nv===v)continue;const c0=cost;if(tryMove([[i,d,nv]],0)&&cost<c0-1e-9){ch++;break;}}}}
      for(let d=1;d<=N;d++){const L=dayFree[d];if(L.length>70)continue;for(let x=0;x<L.length;x++)for(let y=x+1;y<L.length;y++){const i=L[x],j=L[y],a=E[i].A[d+IX],b=E[j].A[d+IX];if(a===b||(b>=0&&!E[i].as[b])||(a>=0&&!E[j].as[a]))continue;const c0=cost;if(tryMove([[i,d,b],[j,d,a]],0)&&cost<c0-1e-9)ch++;}}
      if(!ch)break;}}
  let fin=0;
  return {total,cells,cost0,get it(){return it;},get cost(){return cost;},get done(){return fin;},
    step(n){if(fin)return;const end=Math.min(total,it+n);for(;it<end;it++){const T=T0*Math.pow(T1/T0,it/total);if(randMove(T))acc++;if(cost<best-1e-9&&(it-snapAt>1500||it>total*.9))take();}
      if(it>=total){if(snap&&best<cost-1e-9){act.forEach((i,k)=>{for(const d of free[i])set(i,d,snap[k][d+IX]);});cost=0;for(let d=1;d<=N;d++){dC[d]=dayCost(d);cost+=dC[d];}for(let i=0;i<nE;i++){eC[i]=empEval(i);cost+=eC[i];}for(let g=0;g<G.length;g++){gC[g]=grpCost(g);cost+=gC[g];}}
        polish();fin=1;}},
    result(){const out={},hard=act.reduce((s,i)=>s+eH[i],0);let n=0,nw=0;for(let i=0;i<nE;i++){const e=E[i];if(!e.inS)continue;const o=out[e.id]={};for(let d=1;d<=N;d++){if(!e.OUT[d+IX])continue;const v=e.A[d+IX];o[d]=v>=0?PT[v].c:v===SFA_LV?M.lvC:v===SFA_OFF?(M.hd[d]?M.holC:M.offC):'';if(o[d])n++;if(v>=0)nw++;}}
      return {out,n,nw,hard,cost,cost0,it,acc};}};}

/* ── 현황: 요약 · 공평 지표 · 반영되지 않은 요청(이유) ── 지금 근무표 기준, 자동 초안과 관계없이 볼 수 있음 */
function sfaStat(ym,stn){const S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),E=sfEmps(stn,''),o={B:0,W:0,short:0,sup:0,blank:0,pT:0,pM:0,mT:0,mM:0};const N=sfDays(ym),R=sfRos(ym,stn);
  for(const e of E){for(const v of sfEval(e,ym,S,P,hol).v)o[v.lv==='B'?'B':'W']++;const a=(R.a&&R.a[e.id])||{},rq=sfReq(ym,e.id);for(let d=1;d<=N;d++)if(!a[d])o.blank++;
    for(const dk in rq){const r=rq[dk],c=a[dk],p=P[c];if(!c)continue;const wk=p&&SF_WORK(p.k);if(r.must||r.t==='L'){o.mT++;if(!wk)o.mM++;}else if(r.t==='O'){o.pT++;if(!wk)o.pM++;}else if(r.t==='S'){o.pT++;if(c===r.c)o.pM++;}}}
  for(const v of sfCover(E,ym,S,P,hol,stn).v)o[v.lv==='B'?'B':'W']++;
  const M=sfaModel(ym,stn,'',{mode:'fill'}),C=sfaCov(M);for(let d=1;d<=N;d++)for(let s=0;s<48;s++){const n=C.cov[d][s];if(M.need[d]&&n<M.need[d][s])o.short+=(M.need[d][s]-n)/2;if(M.RU.sup&&n>0&&!C.sp[d][s])o.sup+=.5;}
  return o;}
function sfaFair(ym,stn,dept){const S=sfSetOf(stn),P=sfPats(),hol=sfHolSet(S),N=sfDays(ym),n0=dnum(ym+'-01'),R=sfRos(ym,stn),rows=[];
  for(const e of sfEmps(stn,dept)){const t=sfEval(e,ym,S,P,hol).tot,a=(R.a&&R.a[e.id])||{};let ww=0;for(let d=1;d<=N;d++){const p=P[a[d]];if(p&&SF_WORK(p.k)&&(isoDow(n0+d-1)>=6||hol.has(dstr(n0+d-1))))ww++;}
    rows.push({e,wd:t.wd,off:t.off,lv:t.leave,wo:t.wknd,nn:t.nightN,ne:t.early,ww,w:t.w+t.leave*sfRv(S,'dstd')*60,tg:(e.wh>0?e.wh:40)*60*N/7});}
  return rows;}
function sfaUnmet(ym,stn,dept){const M=sfaModel(ym,stn,'',{mode:'fill'}),C=sfaCov(M),{N,PT,RU}=M,IX=SFA_IX,out=[];
  const rng=(d,sl)=>sl.length?sfRng(sl.slice().sort((a,b)=>a-b)):'';
  M.E.forEach((e,i)=>{if(dept&&e.dept!==dept)return;for(const dk in e.RQ){const d=+dk,r=e.RQ[d],v=e.A[d+IX];if(v===SFA_BL)continue;const lab=r.t==='O'?(r.must?'필수 휴무':'희망 휴무'):r.t==='L'?(r.must?'필수 연차':'연차'):'희망 '+r.c;
      const cur=v>=0?PT[v].c:v===SFA_OFF?'휴무':v===SFA_LV?'연차':'기타',lk=e.lk&&e.lk[d];let why='';
      if(r.t==='O'||r.t==='L'){if(v<0)continue;const p=PT[v];
        if(lk)why='잠근 칸';else if(r.must||r.t==='L')why='직접 입력한 근무가 남아 있음(「다시 만들기」로 반영)';
        else{const sh=[],su=[];for(const s of p.st){if(M.need[d]&&C.cov[d][s]-1<M.need[d][s])sh.push(s);if(RU.sup&&e.sup&&C.sp[d][s]===1&&C.cov[d][s]>1)su.push(s);}
          let paid=0;for(let x=1;x<=N;x++){const z=e.A[x+IX];if(z>=0)paid+=PT[z].w;else if(z===SFA_LV)paid+=RU.dstd;}
          why=sh.length?`쉬면 ${rng(d,sh)} 필요 인원이 부족`:su.length?`쉬면 ${rng(d,su)} 감독자가 없음`:paid-p.w<e.paidT-RU.ctr?`쉬면 계약 근무시간에 부족(${sfH(paid-p.w)} / ${sfH(e.paidT)}시간)`:'다른 날과 교환 가능(형평성 · 근무 흐름 기준 배치)';}}
      else{if(r.p<0){if(v>=0&&PT[v].c===r.c)continue;why='등록되지 않았거나 근무가 아닌 코드';}else{if(v===r.p)continue;const p=PT[r.p];
          if(lk)why='잠근 칸';else if(!e.as[r.p])why=p.sk&&RU.skill&&!(sfRec('emp|'+e.id).sk||[]).includes(p.sk)?`「${p.sk}」 자격 필요`:p.nt&&RU.staff?'야간 근무 불가 직원':p.early&&RU.staff?'이른 출근 불가 직원':'자동 배치할 수 없는 근무조(교육 · 대기 · 휴게 부족 등)';
          else if(v===SFA_LV)why='그날 연차';else{const old=e.A[d+IX];e.A[d+IX]=SFA_BL;const bad=sfaCheck(M,i,d,r.p);e.A[d+IX]=old;
            if(bad)why=bad;else if(v===SFA_OFF)why='그날 휴무(주 휴일 · 월 휴무일 배치)';else{const q=PT[v],sh=[];for(const s of q.st)if(p.st.indexOf(s)<0&&M.need[d]&&C.cov[d][s]-1<M.need[d][s])sh.push(s);why=sh.length?`변경하면 ${rng(d,sh)} 필요 인원이 부족`:'변경 가능(필요 인원 · 형평성 기준 배치)';}}}}
      out.push({eid:e.id,nm:e.nm,dept:e.dept,d,lab,cur,why,must:r.must||r.t==='L'?1:0});}});
  return out.sort((a,b)=>(b.must-a.must)||a.d-b.d||a.nm.localeCompare(b.nm));}

/* ── 화면 ── */
function sfaOptRead(){const o=SFA.opt;o.fN=$('sfaFN').checked?1:0;o.fE=$('sfaFE').checked?1:0;o.fW=$('sfaFW').checked?1:0;o.pO=$('sfaPO').checked?1:0;o.pS=$('sfaPS').checked?1:0;o.pri=$('sfaPri').value;o.lvl=+$('sfaLvl').value;return o;}
function sfaView(v){$('sfaOpt').hidden=v!=='opt';$('sfaProg').hidden=v!=='run';$('sfaRes').hidden=v!=='res';}
function sfaOpen(){const R=sfRos(SF.ym,SF.stn);if(R.st==='F'){sfFlash('sfMsg','확정된 근무표입니다. 「확정 해제」 후 자동 초안을 만드세요.');return;}if(!sfCan(SF.stn)){sfFlash('sfMsg','이 지점의 입력 권한이 없습니다.');return;}
  const o=SFA.opt;$('sfaFN').checked=!!o.fN;$('sfaFE').checked=!!o.fE;$('sfaFW').checked=!!o.fW;$('sfaPO').checked=!!o.pO;$('sfaPS').checked=!!o.pS;$('sfaPri').value=o.pri;$('sfaLvl').value=o.lvl;
  $('sfaTitle').textContent='자동 초안';sfaPre();sfaView('opt');$('sfaDlg').hidden=false;$('sfaDlg').scrollTop=0;histPush('sfa');}
function sfaClose(){if($('sfaDlg').hidden||SFA.busy)return;$('sfaDlg').hidden=true;histOvOff('sfa');}
function sfaPre(){const o=SFA.opt;document.querySelectorAll('#sfaMode button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===o.mode)));
  const M=sfaModel(SF.ym,SF.stn,SF.dept,o),inS=M.E.filter(e=>e.inS),N=M.N,IX=SFA_IX;let cells=0,keep=0,mu=0,po=0,ps=0;
  for(const e of inS){for(let d=1;d<=N;d++){if(e.OUT[d+IX])cells++;else if(e.A[d+IX]!==SFA_BL)keep++;}for(const d in e.RQ){const r=e.RQ[d];if(r.must||r.t==='L')mu++;else if(r.t==='O')po++;else ps++;}}
  $('sfaWho').textContent=`${SF.stn} · ${SF.ym}${SF.dept?' · '+SF.dept:''} · 직원 ${inS.length}명`;
  $('sfaModeMsg').textContent=o.mode==='fill'?'입력한 칸과 잠근 칸은 그대로 두고 빈칸만 입력합니다.':'잠근 칸과 연차 · 결근 · 교육 · 대기 칸만 남기고, 근무 · 휴무 칸은 새로 만듭니다.';
  const warn=[];if(!M.offC)warn.push('「근무 패턴」에 종류가 「휴무」인 패턴이 없어 휴무를 입력할 수 없습니다. 휴무 패턴을 먼저 추가하세요.');
  if(!M.PT.some(p=>p.auto))warn.push('자동 배치할 수 있는 근무 패턴(종류 「근무」)이 없습니다.');
  if(M.noPat.length)warn.push(`배정 가능한 근무조가 없어 제외되는 직원: ${M.noPat.join(', ')} — 「직원」 탭의 「자동 배치 근무조」에 코드를 입력하세요.`);
  if(!M.need.some(Boolean))warn.push('「필요 인원」 표가 비어 있습니다. 필요 인원 없이 날짜 · 시간대에 균등하게 배분합니다.');
  if(!M.lvC&&inS.some(e=>Object.values(e.RQ).some(r=>r.t==='L')))warn.push('종류가 「연차」인 패턴이 없어 연차 요청은 휴무로 입력하지 않고 비워 둡니다.');
  SFA.ok=!!M.offC&&M.PT.some(p=>p.auto)&&cells>0;
  $('sfaPre').innerHTML=`<div class="sfakp"><div><b>${cells}</b><span>채울 칸</span></div><div><b>${keep}</b><span>그대로 두는 칸</span></div><div><b>${mu}</b><span>필수 요청</span></div><div><b>${po}</b><span>희망 휴무</span></div><div><b>${ps}</b><span>희망 근무조</span></div></div>`+
    (warn.length?`<ul class="sfawarn">${warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:'')+(cells?'':'<p class="msg">채울 빈칸이 없습니다. 「다시 만들기」를 선택하거나 「이달 비우기」 뒤에 실행하세요.</p>')+
    `<details class="sfadt"><summary>직원별 배정 가능 근무조 · 이번 달 기준 근무시간</summary><div class="sfscr"><table class="slt"><tr><th>직원</th><th>부서</th><th>배정 가능 근무조</th><th>계약 기준(시간)</th><th>채울 칸</th></tr>${inS.map(e=>`<tr><td class="l"><b>${esc(e.nm)}</b></td><td class="l">${esc(e.dept)}</td><td class="l mono">${esc(e.allow.map(x=>M.PT[x].c).join(' · ')||'없음')}</td><td class="c">${sfH(e.paidT)}</td><td class="c">${e.OUT.reduce((s,x)=>s+x,0)}</td></tr>`).join('')}</table></div></details>`;
  $('sfaRun').disabled=!SFA.ok;}
function sfaRun(next){if(SFA.busy||!SFA.ok)return;const o=sfaOptRead(),ym=SF.ym,stn=SF.stn,dept=SF.dept;if(next)SFA.seed++;
  const before=sfaStat(ym,stn),M=sfaModel(ym,stn,dept,o),sol=sfaSolver(M,o,SFA.seed*7919+N31(ym));SFA.busy=1;sfaView('run');const t0=Date.now();
  const tick=()=>{const t=Date.now();while(!sol.done&&Date.now()-t<40)sol.step(4000);const pr=sol.total?sol.it/sol.total:1;$('sfaBar').style.width=Math.round(pr*100)+'%';$('sfaPt').textContent=sol.done?'마무리 중…':`교환 검토 중 ${Math.round(pr*100)}% · ${num(sol.it)}번`;
    if(!sol.done){setTimeout(tick,0);return;}
    const r=sol.result(),n=sfaApply(r);
    SFA.busy=0;SFA.last={ym,stn,dept,before,n,ms:Date.now()-t0,it:r.it,seed:SFA.seed,noPat:M.noPat.slice(),undo:SF.undo.length};try{audLog('근무표 자동 초안',`${stn} ${ym}${dept?' '+dept:''} ${n}칸`);}catch(e){}
    sfaResult(true);};
  setTimeout(tick,30);}
const N31=ym=>+ym.replace('-','');
function sfaApply(r){let n=0;sfEditRos(R=>{for(const id in r.out){const a=R.a[id]=R.a[id]||{};for(const d in r.out[id]){if(r.out[id][d]){a[d]=r.out[id][d];n++;}}}},'');return n;}
// 점검용: 한 번에 풀고 넣음
function sfaRunSync(o,seed){const ym=SF.ym,stn=SF.stn,dept=SF.dept,before=sfaStat(ym,stn),M=sfaModel(ym,stn,dept,o),t=Date.now(),sol=sfaSolver(M,o,seed||1);while(!sol.done)sol.step(50000);const r=sol.result(),n=sfaApply(r);return {before,after:sfaStat(ym,stn),n,hard:r.hard,it:r.it,ms:Date.now()-t,noPat:M.noPat,cost:Math.round(r.cost),cost0:Math.round(r.cost0)};}
function sfaResult(fresh){const ym=SF.ym,stn=SF.stn,dept=SF.dept,st=sfaStat(ym,stn),L=fresh?SFA.last:null,um=sfaUnmet(ym,stn,dept),F=sfaFair(ym,stn,dept);
  const ch=(a,b,u)=>L?`<small>${a}${u} → </small><b class="${b<a?'pos':b>a?'neg':''}">${b}${u}</b>`:`<b>${b}${u}</b>`,r1=x=>Math.round(x*10)/10;
  let h=fresh?`<p class="sfadone"><b>${L.n}칸을 근무표에 반영했습니다.</b> <span class="msg">${num(L.it)}회 비교 · ${(L.ms/1000).toFixed(1)}초. 결과를 취소하려면 「되돌리기」, 다른 배치를 비교하려면 「다른 안 만들기」를 누르세요. 적용한 후에도 직접 수정할 수 있습니다.</span></p>`:'';
  h+=`<div class="sfakp"><div>${ch(L&&L.before.B,st.B,'')}<span>차단</span></div><div>${ch(L&&L.before.W,st.W,'')}<span>경고</span></div><div>${ch(L&&r1(L.before.short),r1(st.short),'')}<span>필요 인원 부족(인 · 시간)</span></div><div>${ch(L&&r1(L.before.sup),r1(st.sup),'')}<span>감독자 없는 시간</span></div><div><b>${st.mM} / ${st.mT}</b><span>필수 요청 반영</span></div><div><b>${st.pM} / ${st.pT}</b><span>희망 요청 반영</span></div><div><b>${st.blank}</b><span>빈칸(지점 전체)</span></div></div>`;
  if(L&&L.noPat.length)h+=`<ul class="sfawarn"><li>배정 가능 근무조가 없어 제외한 직원: ${esc(L.noPat.join(', '))}</li></ul>`;
  h+=`<h4>반영되지 않은 요청 <small>${um.length}건 · 지금 근무표 기준</small></h4>`+(um.length?`<div class="sfscr"><table class="slt sfaum"><tr><th>날짜</th><th>직원</th><th>요청</th><th>배치</th><th>이유</th></tr>${um.map(u=>`<tr data-ge="${u.eid}" data-gd="${u.d}" class="${u.must?'must':''}"><td class="c mono">${u.d}일</td><td class="l"><b>${esc(u.nm)}</b></td><td class="l">${esc(u.lab)}</td><td class="c mono">${esc(u.cur)}</td><td class="l">${esc(u.why)}</td></tr>`).join('')}</table></div><p class="msg">행을 누르면 근무표에서 해당 칸으로 이동합니다.</p>`:'<p class="msg">모든 요청이 반영되어 있습니다(빈칸의 요청은 집계하지 않습니다).</p>');
  // 공평 지표: 부서 평균과 2 넘게 차이 나면 표시
  const by={};for(const r of F)(by[r.e.dept||'']=by[r.e.dept||'']||[]).push(r);const avg=(a,k)=>a.reduce((s,r)=>s+r[k],0)/(a.length||1),mk=(r,k,m)=>{const dv=r[k]-m;return `<td class="c${Math.abs(dv)>=2?(dv>0?' hi':' lo'):''}">${r[k]}</td>`;};
  h+=`<h4>형평성 지표 <small>부서 평균보다 2 넘게 많으면 주황, 적으면 파랑</small></h4><div class="sfscr"><table class="slt sfafr"><tr><th>직원</th><th>근무일</th><th>휴무</th><th>주말 휴무</th><th>야간</th><th>이른 근무</th><th>주말 · 공휴일 근무</th><th>근무 + 연차(시간)</th><th>계약 기준</th></tr>`;
  for(const dp of Object.keys(by).sort((a,b)=>SF_DEPT.indexOf(a)-SF_DEPT.indexOf(b))){const a=by[dp],m={};for(const k of ['wd','off','wo','nn','ne','ww'])m[k]=avg(a,k);const mm=k=>{const v=a.map(r=>r[k]);return `${r1(m[k])} <small>(${Math.min(...v)}~${Math.max(...v)})</small>`;};
    h+=`<tr class="sfadp"><td class="l">${esc(dp||'부서 없음')} 평균 <small>(최소~최대)</small></td><td class="c">${mm('wd')}</td><td class="c">${mm('off')}</td><td class="c">${mm('wo')}</td><td class="c">${mm('nn')}</td><td class="c">${mm('ne')}</td><td class="c">${mm('ww')}</td><td></td><td></td></tr>`;
    for(const r of a)h+=`<tr><td class="l"><b>${esc(r.e.nm)}</b>${r.lv?` <small>연차 ${r.lv}</small>`:''}</td>${mk(r,'wd',m.wd)}${mk(r,'off',m.off)}${mk(r,'wo',m.wo)}${mk(r,'nn',m.nn)}${mk(r,'ne',m.ne)}${mk(r,'ww',m.ww)}<td class="c">${sfH(r.w)}</td><td class="c">${sfH(r.tg)}</td></tr>`;}
  h+='</table></div><p class="msg">야간 = 다음 날로 넘어가거나 야간 시간대가 2시간 이상인 근무, 이른 근무 = 규칙의 「이른 근무 기준」보다 일찍 시작하는 근무. 자동 초안은 같은 부서에서 그 근무에 배정 가능한 직원끼리 근무일 수에 비례해 나눕니다.</p>';
  h+=`<div class="fields">${fresh?'<button class="btn" id="sfaUndo">되돌리기</button><button class="btn" id="sfaAgain">다른 안 만들기</button><button class="btn" id="sfaBack">옵션 변경</button>':''}<button class="btn pri" id="sfaOk">근무표 보기</button></div>`;
  $('sfaRes').innerHTML=h;sfaView('res');}
function sfaInsight(){if(!sfEmps(SF.stn,SF.dept).length){sfFlash('sfMsg','직원이 없습니다.');return;}$('sfaTitle').textContent='형평성 · 요청 현황';$('sfaWho').textContent=`${SF.stn} · ${SF.ym}${SF.dept?' · '+SF.dept:''}`;sfaResult(false);$('sfaDlg').hidden=false;$('sfaDlg').scrollTop=0;histPush('sfa');}
function sfaUndo(){const L=SFA.last;if(L&&SF.undo.length===L.undo&&L.ym===SF.ym&&L.stn===SF.stn){const u=SF.undo.pop();sfPut(u.k,JSON.parse(u.prev));sfRenderRos();SFA.last=null;return true;}return false;}
function sfaWire(){if(!$('sfaDlg'))return;
  $('sfAuto').addEventListener('click',sfaOpen);$('sfInsight').addEventListener('click',sfaInsight);$('sfaClose').addEventListener('click',sfaClose);
  $('sfaDlg').addEventListener('click',e=>{if(e.target===$('sfaDlg')){sfaClose();return;}const b=e.target.closest('button'),tr=e.target.closest('tr[data-gd]');
    if(tr){const eid=tr.dataset.ge,d=+tr.dataset.gd;sfaClose();const td=document.querySelector(`#sfTbl tr[data-eid="${eid}"] td[data-d="${d}"]`);if(td){td.scrollIntoView({block:'center',inline:'center'});SF.sel=[[eid,d]];SF.anchor=[eid,d];sfSelPaint();td.classList.add('flash');setTimeout(()=>td.classList.remove('flash'),1200);}return;}
    if(!b)return;if(b.closest('#sfaMode')){SFA.opt.mode=b.dataset.v;sfaPre();}else if(b.id==='sfaRun')sfaRun(false);else if(b.id==='sfaOk')sfaClose();
    else if(b.id==='sfaUndo'){if(sfaUndo()){sfaClose();sfFlash('sfMsg','자동 초안을 되돌렸습니다.');}else sfFlash('sfaMsg','이미 다른 수정이 있어 여기서는 되돌릴 수 없습니다. 근무표의 「되돌리기」를 사용하세요.');}
    else if(b.id==='sfaAgain'){if(sfaUndo()){sfaPre();sfaRun(true);}else{sfaPre();sfaView('opt');sfFlash('sfaMsg','이미 다른 수정이 있어 다시 만들 수 없습니다. 옵션을 확인하고 「초안 만들기」를 누르세요.');}}
    else if(b.id==='sfaBack'){if(sfaUndo()){sfaPre();sfaView('opt');sfFlash('sfaMsg','적용한 초안을 되돌렸습니다. 옵션을 변경해 다시 만드세요.');}else{sfaPre();sfaView('opt');}}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sfaDlg').hidden)sfaClose();});}
window.sfaDbg={x:{SF,sfRos,sfEditRos,sfRowIds,sfEmps,sfRec,sfPut,sfAddYm,sfSample,sfReq},run:sfaRunSync,model:sfaModel,solver:sfaSolver,stat:sfaStat,unmet:sfaUnmet,fair:sfaFair,S:SFA};
