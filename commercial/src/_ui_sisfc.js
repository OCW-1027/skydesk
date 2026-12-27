/* ── D8 4단계 ⑤: 운임 등급(RBD) · 예약 시점(리드타임) 분석 ──
   판매 줄(소노선 · 월 · 채널)마다 가상 예약 분포를 만들어(같은 입력이면 같은 결과) 탑승객 · 운임을 등급 × 예약 시점 칸으로 나눔.
   판매 줄의 탑승객 · 운임 합계는 그대로(등급별 운임 배수로 나눠 담음). 실제 예약(PNR) 자료가 들어오면 이 분포 대신 그 자료로 변경하면 됨 */
const SFC_RBD=[['Y','정상',1.9,.04],['B','정상',1.6,.05],['M','정상',1.35,.08],['H','할인',1.15,.12],['K','할인',1,.15],['L','할인',.88,.16],['Q','특가',.75,.15],['T','특가',.65,.12],['X','프로모션',.5,.08],['G','단체',.7,.05]];
const SFC_LT=[['출발 7일 이내',3.5],['8 ~ 14일 전',11],['15 ~ 30일 전',22.5],['31 ~ 60일 전',45],['61 ~ 90일 전',75],['91일 이상 전',120]];
const SFC_LP={Y:[.35,.25,.2,.12,.05,.03],B:[.28,.24,.22,.15,.07,.04],M:[.2,.22,.25,.18,.09,.06],H:[.12,.17,.27,.25,.12,.07],K:[.08,.12,.25,.3,.15,.1],L:[.05,.09,.22,.32,.19,.13],Q:[.02,.05,.15,.33,.25,.2],T:[.01,.03,.1,.3,.3,.26],X:[0,.01,.06,.25,.33,.35],G:[.01,.02,.07,.2,.3,.4]};
const SFC_NR=SFC_RBD.length,SFC_NL=SFC_LT.length;
let SFC_C=new Map();
/* 판매 줄 i → [탑승객 60칸, 운임 60칸](등급 r × 시점 l = r*6+l) */
function sfcCell(i){let o=SFC_C.get(i);if(o)return o;const D=SIS.d,s=D.S[D.C.s[i]],ci=D.C.c[i],ch=SIS_CH[ci],m=D.C.m[i],y=sisYr(m),mo=sisMo(m),nm=ch[3],W=[];
  const fk=ch[5],cheap=Math.max(0,Math.min(1.6,(1.02-fk)*6+(/OTA|모바일|IBE|Meta|파트너/.test(nm)?.35:0))),corp=/BSP|GSA|콜센터/.test(nm)?.5:/공항/.test(nm)?1:0,grp=/PSA|전세/.test(nm)?2.5:.6,
    early=(s.haul==='장거리'?1.35:s.haul==='중거리'?1.15:s.dom?.8:1)*([1,7,8,12].includes(mo)?1.15:1)*(y===2020||y===2021?.7:1)*(1-.012*Math.max(0,y-2019))*(/공항/.test(nm)?.4:/콜센터/.test(nm)?.8:1)*(.92+.16*sisR('fc',s.k,y));
  SFC_RBD.forEach(([c,g],r)=>{const t=g==='정상'?1+corp:g==='할인'?1+.3*cheap:g==='특가'?1+cheap:g==='프로모션'?.6+1.4*cheap:grp,P=SFC_LP[c];
    P.forEach((p,l)=>W.push(SFC_RBD[r][3]*t*p*Math.pow(early,(l-2.5)/2.5)));});
  const pax=sisSplit(D.C.pax[i],W),mw=pax.map((n,k)=>n*SFC_RBD[Math.floor(k/SFC_NL)][2]*(1+.04*(2.5-k%SFC_NL)/2.5)),fare=sisSplit(D.C.fare[i]+D.C.yq[i],mw);   // 같은 등급이면 늦게 산 표가 조금 비쌈
  o=[pax,fare];if(SFC_C.size>300000)SFC_C.clear();SFC_C.set(i,o);return o;}
function sfcAgg(F,a,b){const D=SIS.d,P=new Float64Array(SFC_NR*SFC_NL),R=new Float64Array(SFC_NR*SFC_NL),ok=D.S.map(x=>sisSegOk(x,F)),ag=sisAgOn(F)?+F.ag:-1;if(a==null||b<0)return null;
  for(let i=D.CI[Math.max(0,a)];i<D.CI[Math.min(SIS_N,b+1)];i++){if(!ok[D.C.s[i]]||!sisChOk(D.C.c[i],F)||!D.C.pax[i])continue;let w=1;if(ag>=0){let n=0;for(const e of sisCell(i))if(e[1]===ag)n+=e[2];w=n/D.C.pax[i];if(!w)continue;}
    const [p,f]=sfcCell(i);for(let k=0;k<p.length;k++){P[k]+=p[k]*w;R[k]+=f[k]*w;}}
  const T=P.reduce((x,y)=>x+y,0);return T>0?{P,R,T,rev:R.reduce((x,y)=>x+y,0)}:null;}
const sfcCls=(A,r)=>{let p=0,f=0;for(let l=0;l<SFC_NL;l++){p+=A.P[r*SFC_NL+l];f+=A.R[r*SFC_NL+l];}return [p,f];},sfcLt=(A,l)=>{let p=0,f=0;for(let r=0;r<SFC_NR;r++){p+=A.P[r*SFC_NL+l];f+=A.R[r*SFC_NL+l];}return [p,f];};
const sfcGrp=(A,g)=>SFC_RBD.reduce((s,x,r)=>x[1]===g||(Array.isArray(g)&&g.includes(x[1]))?s+sfcCls(A,r)[0]:s,0)/A.T*100;
const sfcAvgLt=A=>SFC_LT.reduce((s,x,l)=>s+sfcLt(A,l)[0]*x[1],0)/A.T;
/* 예약 곡선: 출발 n일 전까지 예약을 마친 비율(누적) — 구간 안은 고르게 퍼졌다고 봄 */
function sfcCurve(A){const lo=[0,8,15,31,61,91],hi=[7,14,30,60,90,180],sh=SFC_LT.map((_,l)=>sfcLt(A,l)[0]/A.T),pts=[];
  for(const d of [120,90,75,60,45,30,21,14,7,3,0]){let done=0;sh.forEach((v,l)=>{if(lo[l]>d)done+=v;else if(hi[l]>=d)done+=v*Math.max(0,Math.min(1,(hi[l]-d)/(hi[l]-lo[l]+1)));});pts.push([d,done*100]);}return pts;}
function sfcCurveSvg(cur,cmp,nm){const W=560,H=220,L=40,Rr=12,T=12,B=30,x=d=>L+(120-d)/120*(W-L-Rr),y=v=>T+(100-v)/100*(H-T-B);let s=`<svg viewBox="0 0 ${W} ${H}" class="srsvg" role="img" aria-label="예약 곡선">`;
  [0,25,50,75,100].forEach(v=>{s+=`<line class="gr" x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}"/><text class="yl" x="${L-6}" y="${y(v)+4}">${v}%</text>`;});
  [120,90,60,30,14,0].forEach(d=>{s+=`<text class="xl"${d?d===120?' style="text-anchor:start"':'':' style="text-anchor:end"'} x="${x(d)}" y="${H-10}">${d?d+'일 전':'출발'}</text>`;});
  const path=(P,c,dash)=>`<polyline fill="none" stroke="${c}" stroke-width="2.2"${dash?' stroke-dasharray="5 4"':''} points="${P.map(([d,v])=>x(d).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/>`;
  if(cmp)s+=path(cmp,'#94a3b8',1);s+=path(cur,'#1d4ed8');return s+`</svg><div class="srlg"><span><i class="sdot" style="background:#1d4ed8"></i>이번 기간</span>${cmp?`<span><i class="sdot" style="background:#94a3b8"></i>${esc(nm)}</span>`:''}</div>`;}
function sfcData(F){const A=sfcAgg(F,F.from,F.to),r=sisCmpRange(F),C=r?sfcAgg(F,r[0],r[1]):null;return {A,C};}
function sisFc(){const F=SIS.f,v=$('sisV'),{A,C}=sfcData(F),nm=SISCMPN[F.cmp]||'';
  if(!A){v.innerHTML='<div class="scard"><p class="msg">선택한 조건에 판매 실적이 없습니다.</p></div>';return;}
  const pp=(x,c)=>C&&isFinite(c)?`<small class="${x-c>=0?'up':'dn'}">${x-c>=0?'+':''}${(x-c).toFixed(1)}%p</small>`:'',ar=A.rev/A.T,arC=C?C.rev/C.T:NaN;
  const spc=sfcGrp(A,['특가','프로모션']),nrm=sfcGrp(A,'정상'),late=(sfcLt(A,0)[0]+sfcLt(A,1)[0])/A.T*100,lt=sfcAvgLt(A);
  const spcC=C?sfcGrp(C,['특가','프로모션']):NaN,nrmC=C?sfcGrp(C,'정상'):NaN,lateC=C?(sfcLt(C,0)[0]+sfcLt(C,1)[0])/C.T*100:NaN,ltC=C?sfcAvgLt(C):NaN;
  const topL=SFC_LT.map((x,l)=>[x[0],sfcLt(A,l)[0]]).sort((a,b)=>b[1]-a[1])[0][0];
  const con=`평균 예약 시점은 출발 ${Math.round(lt)}일 전${C?`(${nm} ${Math.round(ltC)}일 전)`:''}, 구매가 가장 많은 시기는 「${topL}」입니다. 특가 · 프로모션 비중 ${spc.toFixed(1)}%${C?`(${spc-spcC>=0?'+':''}${(spc-spcC).toFixed(1)}%p)`:''}, 정상 운임 비중 ${nrm.toFixed(1)}%${C?`(${nrm-nrmC>=0?'+':''}${(nrm-nrmC).toFixed(1)}%p)`:''}, 출발 2주 이내 예약 ${late.toFixed(1)}%.${C&&isFinite(arC)?` 평균 운임 ${Math.round(ar).toLocaleString()}원(${ar>=arC?'+':''}${((ar/arC-1)*100).toFixed(1)}%)${spc-spcC>1&&ar<arC?' — 특가 비중이 늘어 평균 운임이 내려갔습니다':nrm-nrmC>1&&ar>arC?' — 정상 운임 비중이 늘어 평균 운임이 올랐습니다':''}.`:''}`;
  const kp=[['평균 예약 시점',`${Math.round(lt)}일 전`,C?`${nm} ${Math.round(ltC)}일 전`:'&nbsp;'],['특가 · 프로모션 비중',spc.toFixed(1)+'%',pp(spc,spcC)||'&nbsp;'],['정상 운임 비중',nrm.toFixed(1)+'%',pp(nrm,nrmC)||'&nbsp;'],['출발 2주 이내 예약',late.toFixed(1)+'%',pp(late,lateC)||'&nbsp;'],['평균 운임(원)',Math.round(ar).toLocaleString(),C?sisDlt('ar',ar,arC):'&nbsp;']];
  const mx=Math.max(...A.P)/A.T*100||1,heat=v2=>`background:rgba(29,78,216,${(Math.min(1,v2/mx)*.55).toFixed(3)});${v2/mx>.6?'color:#fff':''}`;
  v.innerHTML=`<div class="scard"><h4>운임 등급 · 예약 시점 <small>${esc(sisPerTxt(F))}${F.reg?' · '+esc(F.reg):''}${F.rts.length?' · '+esc(F.rts.join(', ')):''} · 판매 줄마다 만든 가상 예약 분포(합계는 실적과 같음)</small></h4>
   <p class="srmsg" id="sfcCon">${esc(con)}</p>
   <div class="siskp sfckp">${kp.map(([t,b,s])=>`<div class="sk"><span>${t}</span><b>${b}</b><small>${s}</small></div>`).join('')}</div>
   <div class="sfr"><button class="btn" data-sfca="csv">CSV 다운로드(등급 × 예약 시점)</button></div></div>
  <div class="sisg2"><div class="scard"><h4>예약 곡선 <small>출발 며칠 전까지 몇 %가 예약했나(누적)</small></h4>${sfcCurveSvg(sfcCurve(A),C?sfcCurve(C):null,nm)}</div>
   <div class="scard"><h4>예약 시점별</h4><div class="stw"><table class="stbl" id="sfcLt"><thead><tr><th>예약 시점</th><th>탑승객</th><th>비중</th>${C?`<th class="sc">${esc(nm)} 대비</th>`:''}<th>평균 운임(원)</th><th>많은 등급</th></tr></thead><tbody>
   ${SFC_LT.map((x,l)=>{const [p,f]=sfcLt(A,l),sh=p/A.T*100,c=C?sfcLt(C,l)[0]/C.T*100:NaN,tr=SFC_RBD.map((q,r)=>[q[0],A.P[r*SFC_NL+l]]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(q=>q[0]).join(' · ');
     return `<tr><td class="nm" data-l="예약 시점">${x[0]}</td><td data-l="탑승객">${Math.round(p).toLocaleString()}</td><td data-l="비중">${sh.toFixed(1)}%</td>${C?`<td class="sc" data-l="대비">${pp(sh,c)}</td>`:''}<td data-l="평균 운임">${p>0?Math.round(f/p).toLocaleString():'–'}</td><td data-l="많은 등급">${tr}</td></tr>`;}).join('')}</tbody></table></div></div></div>
  <div class="scard"><h4>운임 등급별</h4><div class="stw"><table class="stbl" id="sfcCls"><thead><tr><th>등급</th><th>구분</th><th>탑승객</th><th>비중</th>${C?`<th class="sc">${esc(nm)} 대비</th>`:''}<th>평균 운임(원)</th><th>매출 비중</th><th>평균 예약 시점</th></tr></thead><tbody>
   ${SFC_RBD.map((x,r)=>{const [p,f]=sfcCls(A,r),sh=p/A.T*100,c=C?sfcCls(C,r)[0]/C.T*100:NaN,al=p>0?SFC_LT.reduce((s,q,l)=>s+A.P[r*SFC_NL+l]*q[1],0)/p:NaN;
     return `<tr><td class="nm" data-l="등급"><b>${x[0]}</b></td><td data-l="구분">${x[1]}</td><td data-l="탑승객">${Math.round(p).toLocaleString()}</td><td data-l="비중">${sh.toFixed(1)}%</td>${C?`<td class="sc" data-l="대비">${pp(sh,c)}</td>`:''}<td data-l="평균 운임">${p>0?Math.round(f/p).toLocaleString():'–'}</td><td data-l="매출 비중">${(f/A.rev*100).toFixed(1)}%</td><td data-l="평균 예약 시점">${isFinite(al)?Math.round(al)+'일 전':'–'}</td></tr>`;}).join('')}</tbody></table></div></div>
  <div class="scard"><h4>등급 × 예약 시점 <small>전체 탑승객 중 비중(%) — 진할수록 많음</small></h4><div class="stw"><table class="stbl sfch" id="sfcHeat"><thead><tr><th>등급</th>${SFC_LT.map(x=>`<th>${x[0]}</th>`).join('')}</tr></thead><tbody>
   ${SFC_RBD.map((x,r)=>`<tr><td class="nm">${x[0]} <small>${x[1]}</small></td>${SFC_LT.map((_,l)=>{const s2=A.P[r*SFC_NL+l]/A.T*100;return `<td style="${heat(s2)}">${s2>=.05?s2.toFixed(1):'–'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="msg">시연용 가상 분포입니다. 장거리 · 성수기(1 · 7 · 8 · 12월)는 일찍, 국내선 · 공항 · 콜센터 판매는 늦게 구매하고, 온라인 · OTA는 특가, 여행사(BSP · GSA)는 정상 운임, PSA · 전세업체는 단체 운임이 많게 만들었습니다.</p></div>`;}
function sfcCsv(){const F=SIS.f,A=sfcAgg(F,F.from,F.to);if(!A)return noticeMsg('선택한 조건에 판매 실적이 없습니다.',1);const rows=[];
  SFC_RBD.forEach((x,r)=>SFC_LT.forEach((q,l)=>{const p=A.P[r*SFC_NL+l],f=A.R[r*SFC_NL+l];rows.push([x[0],x[1],q[0],Math.round(p),(p/A.T*100).toFixed(2),Math.round(f),p>0?Math.round(f/p):'']);}));
  admCSV(`운임등급_예약시점_${sisYm(F.from)}_${sisYm(F.to)}.csv`,['등급','구분','예약 시점','탑승객','비중(%)','매출(원)','평균 운임(원)'],rows);}
document.addEventListener('click',e=>{const b=e.target.closest('#pSis button');if(!b||!SIS.f)return;if(b.dataset.sfca==='csv')sfcCsv();});
