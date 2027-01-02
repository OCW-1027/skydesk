/* ═════════ 수익 관리(빌드 3.19.0): 최종 탑승률 예측 · 노쇼 · 초과 예약 분석 · 단체 · 인센티브 진행 관리 ═════════
   ① 최종 탑승률 예측(가산형 픽업): 같은 방향 노선의 최근 91일 출발 편이 「출발 x일 전 → 출발일」에 늘어난 예약률의 평균(같은 요일 4편 이상이면 같은 요일만)
      + 작년 같은 편의 같은 구간 증가분(있으면 6 : 4로 섞음)을 지금 예약률에 더함. 최근 4주 출발 편으로 D-14 시점 예측을 되짚어 오차를 함께 표시.
   ② 노쇼 · 초과 예약: 출발한 편의 최종 예약(출발일 기록)과 탑승 실적으로 노쇼율. 편별 탑승률 분포를 섞은 이항 분포로
      「탑승 거절 확률 ≤ 허용치」 안에서 「운임 × 추가 탑승 − 거절 비용 × 거절 인원」이 가장 큰 판매가능석을 제시.
   ③ 단체 · 인센티브: 블록 · 인센티브 대장(DB.grp)에 진행 단계(문의 → 견적 → 확정 → 명단 → 발권 · 취소) · 기한 · 거래처 · 운임 · 인센티브 조건을 더해 한 화면에서 관리. */
const RMS={fcG:'route',fcTh:5,nsG:'route'};
const rmCfg=()=>{const c=u().rm=u().rm||{};if(c.risk==null)c.risk=5;if(c.cost==null)c.cost=300000;if(c.days==null)c.days=90;return c;};
const RM_FARE={dom:62000,reg:178000,mid:305000,lh:695000};
/* 기준 편 묶음: 최근 91일 출발 편(방향별) */
let _rmP=null;
function rmPool(){const d0=dnum(today()),key=d0+'|'+dbVer()+'|'+Object.keys(DB.sales).length+'|'+(DB.ui.sample?1:0)+'|'+DB.pats.length+'|'+DB.tails.length;
  if(_rmP&&_rmP.k===key&&Date.now()-_rmP.t<120e3)return _rmP.v;
  const a=d0-91,b=d0-1,P={};
  for(const l of genLegs((a-1)*1440,(b+2)*1440)){const x=dnum(l.date);if(x<a||x>b||l.cnl||l.kind==='F'||l.kind==='C')continue;const s=seatsOf(l);if(!s)continue;
    const h=salesHist(l),r=salesRec(l),fin=h?bAt(h,l.date,0):null,nb=fin!=null?fin:r&&r.b!=null?r.b:null;if(nb==null)continue;
    const sn=h?Object.keys(h).sort().filter(k=>h[k].b!=null).map(k=>[dnum(k),h[k].b]):[];
    (P[l.from+'|'+l.to]=P[l.from+'|'+l.to]||[]).push({l,s,h,sn,fin,nb,fl:r&&r.fl!=null?r.fl:null,gs:r&&r.gsh!=null?+r.gsh||0:0,fr:r&&r.fr!=null?r.fr:null,au:r&&r.au!=null?r.au:null,dw:isoDow(x),dd:x});}
  _rmP={k:key,t:Date.now(),v:P};_rmPu.clear();return P;}
const _rmPu=new Map();
/* 예약자 중 탑승 = 탑승 − 고쇼(예약 없이 공항에서 탑승), 0 ~ 최종 예약 범위(빌드 3.26.3: 지점 현황 「노쇼 = 예약 − (탑승 − 고쇼)」와 같은 식) */
const rmBd=o=>Math.max(0,Math.min(o.nb,o.fl-(o.gs||0)));
const rmBx=(o,x)=>{const lim=o.dd-x;let v=null;for(const p of o.sn){if(p[0]>lim)break;v=p[1];}return v;};
/* 출발 x일 전 → 출발일 평균 증가 예약률(0~1) */
function rmPickup(l,x,P,asOf){const dk=l.from+'|'+l.to,dw=isoDow(dnum(l.date)),mk=dk+'|'+dw+'|'+x+'|'+(asOf==null?'':asOf);if(_rmPu.has(mk))return _rmPu.get(mk);
  const A=(P[dk]||[]).filter(o=>o.fin!=null&&o.sn.length&&(asOf==null||o.dd<asOf));let r=null;
  if(A.length){const S=A.filter(o=>o.dw===dw),U=S.length>=4?S:A;let sum=0,n=0;for(const o of U){const bx=rmBx(o,x);if(bx==null)continue;sum+=(o.fin-bx)/o.s;n++;}if(n)r={pu:sum/n,n,dow:U===S};}
  _rmPu.set(mk,r);return r;}
/* 출발 x일 전 → 출발일 증가 예약률(0~1): 노선 최근 픽업 × 0.6 + 작년 같은 편 × 0.4(한쪽만 있으면 그것). asOf(일 번호)를 주면 그 전에 출발한 편만 참고 → 예측 · 되짚기 공통(빌드 3.26.3) */
function rmMix(l,x,P,asOf,s){const A=rmPickup(l,x,P,asOf),hl=lyHist(l);let ly=null;
  if(hl){const ld=dstr(dnum(l.date)-364),a=bAt(hl,ld,x),f=bAt(hl,ld,0);if(a!=null&&f!=null)ly=(f-a)/s;}
  return {A,ly,pu:A&&ly!=null?A.pu*.6+ly*.4:A?A.pu:ly};}
function rmFc(l,P){const r=salesRec(l);if(!r||r.b==null)return null;const s=seatsOf(l);if(!s)return null;
  const x=Math.max(0,dnum(l.date)-dnum(today())),lf=r.b/s*100,tg=r.tg!=null?r.tg:null;
  if(x===0)return {l,s,x,b:r.b,lf,fc:lf,tg,src:'출발일 기록',n:0};
  const {A,ly,pu}=rmMix(l,x,P,null,s);
  const src=[];if(A)src.push(`노선 최근 출발 ${A.n}편${A.dow?'(같은 요일)':''}`);if(ly!=null)src.push('작년 같은 편');
  if(pu==null)return {l,s,x,b:r.b,lf,fc:null,tg,src:'근거 자료 없음',n:0};
  return {l,s,x,b:r.b,lf,fc:Math.min(105,Math.max(lf,lf+pu*100)),tg,src:src.join(' · '),n:A?A.n:0};}
/* 예측 되짚기: 최근 28일 출발 편을 D-14 시점 자료만으로 예측했을 때의 오차 */
const RM_VER='최근 실적 6 : 작년 실적 4로 섞은 가산형 픽업';
/* 출발 x일 전 시점 예측 되짚기(최근 28일 출발 편): 평균 오차(MAE) · WAPE(오차 합 ÷ 실제 합) · 치우침 */
function rmBackX(P,keep,x){const d0=dnum(today());let e=0,bi=0,n=0,sa=0;
  for(const k in P)for(const o of P[k]){if(n>=900)break;if(o.dd<d0-28||!o.sn.length||o.fin==null||(keep&&!keep(o.l)))continue;const bx=rmBx(o,x);if(bx==null)continue;
    const M=rmMix(o.l,x,P,o.dd-x,o.s);if(M.pu==null)continue;const f=Math.min(105,Math.max(bx/o.s,bx/o.s+M.pu)*100),a=o.fin/o.s*100;e+=Math.abs(f-a);bi+=f-a;sa+=a;n++;}
  return n?{x,mae:e/n,bias:bi/n,wape:sa?e/sa*100:null,n}:{x,n:0};}
const RM_HX=[3,7,14,30],rmHx=x=>x<=3?3:x<=7?7:x<=14?14:30;
function rmAcc(P,keep){return RM_HX.map(x=>rmBackX(P,keep,x));}
function rmBack(P,keep){const d0=dnum(today());let e=0,bi=0,n=0;
  for(const k in P)for(const o of P[k]){if(n>=900)break;if(o.dd<d0-28||!o.sn.length||o.fin==null||(keep&&!keep(o.l)))continue;const bx=rmBx(o,14);if(bx==null)continue;
    const M=rmMix(o.l,14,P,o.dd-14,o.s);if(M.pu==null)continue;const f=Math.min(105,Math.max(bx/o.s,bx/o.s+M.pu)*100),a=o.fin/o.s*100;e+=Math.abs(f-a);bi+=f-a;n++;}
  return n?{mae:e/n,bias:bi/n,n}:null;}
/* 노쇼율(방향별 · 기간): 최종 예약 대비 미탑승 */
function rmNsOf(P,days){const d0=dnum(today()),M={};for(const k in P){let b=0,f=0,n=0;for(const o of P[k]){if(o.dd<d0-days||o.fl==null||!o.nb)continue;b+=o.nb;f+=rmBd(o);n++;}if(n)M[k]={ns:Math.max(0,1-f/b),n};}return M;}
const rmTgt=l=>{const t=tgtOf(l);return t!=null?t:DB.ui.sample&&!hasRec(DB.sales[l.id])?smpTg(l):null;};
const rmPct=v=>v==null?'–':Math.round(v)+'%',rmPp=v=>v==null?'–':(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%p';
/* 운임 위치: 운임 조사(주간 조사 · 개별 기록)에서 같은 구간 · 출발일 ±3일 · 조사 14일 이내의 자사 최저 ÷ 타사 최저 − 1 */
function rmFarePos(l){let R=[];try{R=(typeof svRecs==='function'?svRecs():[]).concat(typeof frRecs==='function'?frRecs():[]);}catch(e){}if(!R.length)return null;
  const own=typeof frOwn==='function'?frOwn():'',t=dnum(l.date),t0=dnum(today());let o=null,c=null,cr='';
  for(const x of R){if(x.fr!==l.from||x.to!==l.to||x.p==null||!x.d||Math.abs(dnum(x.d)-t)>3||x.tr==='R')continue;if(x.ck&&t0-dnum(x.ck)>14)continue;if(x.cr===own){if(o==null||x.p<o)o=x.p;}else if(c==null||x.p<c){c=x.p;cr=x.cr;}}
  return o!=null&&c!=null&&c>0?{v:(o/c-1)*100,cr}:null;}
/* 판매 조치 권고(규칙 기반 — 실제 운임 · 재고 변경은 담당자 판단) */
function rmAdv(f,th){const g=f.tg!=null?f.fc-f.tg:null,fp=f.fp?f.fp.v:null,A=[];
  if(g!=null&&g<-th){if(f.x>=21)A.push(['lo','판촉 · 하위 운임 열기 검토']);else if(f.x>=7)A.push(['lo','판촉 강화 · 여행사 · 단체 블록 활용']);else A.push(['lo','막판 판매(특가 · 여행사 긴급 판매) 검토']);
    if(fp!=null&&fp>10)A.push(['lo',`경쟁사보다 ${Math.round(fp)}% 높음 — 운임 조정 검토`]);}
  if(f.fc>=95){A.push(['hi',`하위 운임 닫기 · 초과 예약 점검${f.ns!=null?'(노쇼 '+(f.ns*100).toFixed(1)+'%)':''}`]);}
  else if(g!=null&&g>=5&&f.x>=7){A.push(['hi','목표 초과 예상 — 하위 운임 축소 · 운임 인상 여지'+(fp!=null&&fp<-10?`(경쟁사보다 ${Math.round(-fp)}% 낮음)`:'')]);}
  return A;}
/* ── ① 최종 탑승률 예측 화면 ── */
function renderFc(){const D=u().ds,[a,b]=dsRange(),d0=dnum(today()),a2=Math.max(a,d0),el=$('fcBody');
  if(a2>b){el.innerHTML='<p class="msg">출발 기간을 오늘 이후로 선택해 주세요(예: 앞으로 30일).</p>';$('dsState').textContent='';return;}
  const L=sxLegs(a2,b,D.stn,D.cat).filter(l=>l.kind!=='C'),P=rmPool(),NS=rmNsOf(P,90),th=+RMS.fcTh,R=[];let smp=0;
  for(const l of L){const f=rmFc(l,P);if(!f)continue;if(f.tg==null){const t=rmTgt(l);if(t!=null)f.tg=t;}const z=NS[l.from+'|'+l.to];f.ns=z?z.ns:null;f.bd=f.fc==null?null:Math.min(100,f.fc*(1-(f.ns||0)));f.fp=rmFarePos(l);if(!hasRec(DB.sales[l.id]))smp++;R.push(f);}
  const F=R.filter(f=>f.fc!=null),agg=(A)=>{let s=0,b0=0,fc=0,tg=0,ts=0,bd=0,lo=0;for(const f of A){s+=f.s;b0+=f.b;fc+=f.fc*f.s;bd+=f.bd*f.s;if(f.tg!=null){tg+=f.tg*f.s;ts+=f.s;if(f.fc<f.tg-th)lo++;}}return {n:A.length,s,lf:s?b0/s*100:null,fc:s?fc/s:null,bd:s?bd/s:null,tg:ts?tg/ts:null,lo};},T=agg(F);
  const keep=l=>(!D.stn||l.from===D.stn||l.to===D.stn),bk=rmBack(P,keep),AC=rmAcc(P,keep),acOf=x=>{const z=AC.find(a=>a.x===rmHx(x));return z&&z.n?z.mae:null;};for(const f of F){if(f.x>0)f.rg=acOf(f.x);}
  $('dsState').textContent=`출발 ${dstr(a2)} ~ ${dstr(b)} · ${L.length.toLocaleString()}편 중 예측 ${F.length.toLocaleString()}편`+(smp?` (예시값 ${smp.toLocaleString()}편 포함)`:'');
  const K=[['예측 대상',num(T.n)+'편',`예약 기록 있는 편 ${num(R.length)}`],['현재 예약률',rmPct(T.lf),'오늘 기준'],['예상 최종 예약률',rmPct(T.fc),T.lf!=null&&T.fc!=null?`추가 예약 ${rmPp(T.fc-T.lf)}`:''],['최종 목표',rmPct(T.tg),T.tg!=null&&T.fc!=null?`목표 대비 ${rmPp(T.fc-T.tg)}`:'목표 미입력'],['예상 탑승률',rmPct(T.bd),'노쇼율 반영'],['목표 미달 예상',num(T.lo)+'편',`목표보다 ${th}%p 이상 낮음`]];
  let h=`<div class="kpis rmk">${K.map(k=>`<div class="kpi"><span>${esc(k[2])}</span><b>${esc(k[1])}</b><span class="kl">${k[0]}</span></div>`).join('')}</div>`;
  h+=`<p class="msg">${bk?`예측 정확도 점검: 최근 4주 출발 ${bk.n.toLocaleString()}편을 출발 14일 전 자료만으로 예측한 결과 평균 오차 ±${bk.mae.toFixed(1)}%p(${bk.bias>=0?'높게':'낮게'} 예측한 평균 ${Math.abs(bk.bias).toFixed(1)}%p).`:'예측 정확도 점검: 최근 4주 출발 편의 기록이 부족해 아직 계산하지 않습니다.'} 방법: 같은 방향 노선의 최근 91일 출발 편이 같은 시점부터 출발일까지 늘어난 예약률 평균(같은 요일 4편 이상이면 같은 요일만)과 작년 같은 편의 증가분을 지금 예약률에 더함.</p>`;
  h+=`<details class="card"${RMS.accOpen?' open':''} id="fcAcc"><summary><b>예측 정확도 — 출발 전 일수별</b> <small class="msg">최근 4주 출발 편을 그 시점 자료만으로 다시 예측해 실제와 비교 · 계산 방식 ${RM_VER}</small></summary>
    <div class="tscroll"><table class="rmt"><tr><th>예측 시점</th><th>되짚은 편</th><th>평균 오차(MAE)</th><th>WAPE</th><th>치우침</th><th>읽는 법</th></tr>${AC.map(a=>`<tr><td class="c">출발 ${a.x}일 전</td><td>${a.n?num(a.n):'–'}</td><td>${a.n?'±'+a.mae.toFixed(1)+'%p':'–'}</td><td>${a.n&&a.wape!=null?a.wape.toFixed(1)+'%':'–'}</td><td>${a.n?(a.bias>=0?'높게 ':'낮게 ')+Math.abs(a.bias).toFixed(1)+'%p':'–'}</td><td class="l"><small>${!a.n?'기록 부족':a.mae<=5?'믿을 만함':a.mae<=10?'참고용(±10%p 안)':'오차 큼 — 근거 편 · 요일 확인'}</small></td></tr>`).join('')}</table></div>
    <p class="msg">편마다 「예상 최종」 옆 범위(±)는 그 편의 남은 일수에 맞는 평균 오차입니다. WAPE = 오차 합 ÷ 실제 예약률 합. 기록이 쌓일수록 정확해지며, 실제 운임 · 재고 변경은 담당자가 판단합니다.</p></details>`;
  // 출발 주별 그림
  const W={};for(const f of F){const d=dnum(f.l.date),k=dstr(d-(isoDow(d)-1));(W[k]=W[k]||[]).push(f);}const wk=Object.keys(W).sort().slice(0,13).map(k=>Object.assign({k},agg(W[k])));
  h+=`<div class="card"><h3>출발 주별 현재 예약률 → 예상 최종 예약률</h3><div class="cv" id="fcC"></div><div class="lgd"><span><i class="sw"></i>현재 예약률</span><span><i class="sw rmfc"></i>출발일까지 추가 예상</span><span><i class="sw tick"></i>최종 목표</span></div></div>`;
  // 묶음 표
  const kf=dsKeyFn(RMS.fcG,D.stn),G={};for(const f of F){const k=kf(f.l);(G[k]=G[k]||[]).push(f);}
  const rows=Object.keys(G).map(k=>Object.assign({k},agg(G[k]))).sort((x,y)=>((x.fc-(x.tg==null?x.fc:x.tg))-(y.fc-(y.tg==null?y.fc:y.tg))));
  const line=(o,c)=>`<tr${c?' class="tot"':''}><td class="l">${esc(o.k)}</td><td>${num(o.n)}</td><td>${num(o.s)}</td><td>${rmPct(o.lf)}</td><td><b>${rmPct(o.fc)}</b></td><td>${rmPct(o.tg)}</td><td class="${o.tg==null?'':o.fc<o.tg-th?'neg':o.fc>=o.tg?'pos':''}">${o.tg==null?'–':rmPp(o.fc-o.tg)}</td><td>${rmPct(o.bd)}</td><td>${o.lo?`<span class="st-nn">${o.lo}편</span>`:'–'}</td></tr>`;
  h+=`<div class="card"><h3>묶음별 예측</h3><div class="fields"><label class="fld"><span>집계 기준</span><select id="fcGrp">${[['route','노선별'],['stn','상대 공항별'],['fn','편별'],['dow','요일별'],['week','출발 주별'],['type','기종별']].map(o=>`<option value="${o[0]}"${o[0]===RMS.fcG?' selected':''}>${o[1]}</option>`).join('')}</select></label><label class="fld"><span>미달 경고 기준</span><select id="fcTh">${[3,5,10].map(v=>`<option value="${v}"${v===th?' selected':''}>목표보다 ${v}%p 이상 낮음</option>`).join('')}</select></label></div>
    <div class="tscroll"><table class="rmt"><tr><th>묶음</th><th>편수</th><th>좌석</th><th>현재 예약률</th><th>예상 최종</th><th>최종 목표</th><th>목표 대비</th><th>예상 탑승률<br><small>노쇼 반영</small></th><th>미달 예상</th></tr>${rows.length?line(Object.assign({k:'합계'},T),1)+rows.map(o=>line(o)).join(''):'<tr><td colspan="9" class="c">예측할 편이 없습니다.</td></tr>'}</table></div></div>`;
  // 미달 예상 편
  const lows=F.filter(f=>f.tg!=null&&f.fc<f.tg-th).sort((x,y)=>(x.fc-x.tg)-(y.fc-y.tg)).slice(0,60);
  h+=`<div class="card"><h3>목표 미달 예상 편 <span class="tcn">${num(F.filter(f=>f.tg!=null&&f.fc<f.tg-th).length)}</span></h3>${lows.length?`<div class="tscroll"><table class="rmt"><tr><th>출발일</th><th>편명</th><th>구간</th><th>남은 일수</th><th>현재 예약률</th><th>예상 최종</th><th>최종 목표</th><th>목표 대비</th><th>운임 위치</th><th>권고 조치</th><th>근거</th><th>조치</th></tr>${lows.map(f=>`<tr><td class="c mono">${f.l.date} ${DOWK[isoDow(dnum(f.l.date))]}</td><td class="c mono"><b>${esc(f.l.fn)}</b></td><td class="c mono">${f.l.from}–${f.l.to}</td><td>D-${f.x}</td><td>${rmPct(f.lf)}</td><td><b>${rmPct(f.fc)}</b>${f.rg!=null?`<small class="msg"> ±${Math.round(f.rg)}</small>`:''}</td><td>${rmPct(f.tg)}</td><td class="neg">${rmPp(f.fc-f.tg)}</td><td>${rmFpTxt(f)}</td><td class="l"><small>${rmAdv(f,th).map(x=>esc(x[1])).join(' · ')||'–'}</small></td><td class="l"><small>${esc(f.src)}</small></td><td class="c"><button class="btn sm" data-rme="${esc(f.l.id)}">예약 입력</button> ${rmActBtn(f)}</td></tr>`).join('')}</table></div>`:'<p class="msg">목표보다 크게 낮을 것으로 예상되는 편이 없습니다.</p>'}</div>`;
  {const hi=F.filter(f=>f.x>0&&rmAdv(f,th).some(x=>x[0]==='hi')).sort((x,y)=>x.x-y.x||y.fc-x.fc).slice(0,40);
   h+=`<div class="card"><h3>운임 · 재고 점검 권고(예약 강세) <span class="tcn">${num(F.filter(f=>f.x>0&&rmAdv(f,th).some(x=>x[0]==='hi')).length)}</span> <small class="msg">예상 최종 95% 이상 또는 목표보다 5%p 넘게 높을 것으로 보이는 편 — 하위 운임 · 초과 예약 점검</small></h3>${hi.length?`<div class="tscroll"><table class="rmt"><tr><th>출발일</th><th>편명</th><th>구간</th><th>남은 일수</th><th>현재 예약률</th><th>예상 최종</th><th>최종 목표</th><th>운임 위치</th><th>권고 조치</th><th>조치</th></tr>${hi.map(f=>`<tr><td class="c mono">${f.l.date} ${DOWK[isoDow(dnum(f.l.date))]}</td><td class="c mono"><b>${esc(f.l.fn)}</b></td><td class="c mono">${f.l.from}–${f.l.to}</td><td>D-${f.x}</td><td>${rmPct(f.lf)}</td><td><b>${rmPct(f.fc)}</b>${f.rg!=null?`<small class="msg"> ±${Math.round(f.rg)}</small>`:''}</td><td>${rmPct(f.tg)}</td><td>${rmFpTxt(f)}</td><td class="l"><small>${rmAdv(f,th).filter(x=>x[0]==='hi').map(x=>esc(x[1])).join(' · ')}</small></td><td class="c">${rmActBtn(f)}</td></tr>`).join('')}</table></div>`:'<p class="msg">해당 편이 없습니다.</p>'}<p class="msg">운임 위치 = 운임 조사(출발일 ±3일, 조사 14일 이내)의 자사 최저 ÷ 타사 최저 − 1. 「조치」를 누르면 홈 조치 기록에 남습니다.</p></div>`;}
  el.innerHTML=h;rmWeekChart($('fcC'),wk);{const ac=$('fcAcc');if(ac)ac.ontoggle=()=>{RMS.accOpen=ac.open;};}
  $('fcGrp').onchange=e=>{RMS.fcG=e.target.value;renderFc();};$('fcTh').onchange=e=>{RMS.fcTh=+e.target.value;renderFc();};}
const rmFpTxt=f=>f.fp?`<span class="${f.fp.v>10?'neg':f.fp.v<-10?'pos':''}" title="타사 최저 ${esc(f.fp.cr)} 대비">${f.fp.v>=0?'+':'−'}${Math.abs(Math.round(f.fp.v))}%</span>`:'<span class="msg">–</span>';
const rmActBtn=f=>{const k='fc|'+f.l.id,r=typeof actGet==='function'&&actGet(k);return `<button class="btn sm" data-hact="${esc(k)}" data-hacat="fc" data-hatxt="${esc(f.l.fn+' '+f.l.from+'–'+f.l.to+' '+f.l.date.slice(5)+' · 예상 최종 '+Math.round(f.fc)+'%'+(f.tg!=null?'(목표 '+Math.round(f.tg)+'%)':''))}">${r?(ACTST[r.st]||'조치'):'조치'}</button>`;};
function rmWeekChart(el,wk){if(!el)return;if(!wk.length){el.innerHTML='<p class="msg">예측할 편이 없습니다.</p>';return;}
  const W=Math.max(300,el.clientWidth||700),H=230,ml=40,mr=10,mt=14,mb=34,pw=W-ml-mr,ph=H-mt-mb,mx=Math.max(100,...wk.map(o=>Math.max(o.fc||0,o.tg||0))),ym=Math.ceil(mx/25)*25,Y=v=>mt+ph-v/ym*ph,bw=Math.min(46,pw/wk.length*.6);
  let g='';for(let v=0;v<=ym;v+=25)g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" class="gr${v===0?' ax':''}"/><text x="${ml-6}" y="${Y(v)+4}" class="yl">${v}%</text>`;
  wk.forEach((o,i)=>{const cx=ml+(i+.5)*pw/wk.length,x=cx-bw/2,lf=o.lf||0,fc=o.fc||0;
    g+=`<rect class="rmb0" x="${x}" y="${Y(lf)}" width="${bw}" height="${Math.max(0,Y(0)-Y(lf))}" rx="2"><title>${o.k} 주 현재 ${Math.round(lf)}%</title></rect>`;
    if(fc>lf)g+=`<rect class="rmb1" x="${x}" y="${Y(fc)}" width="${bw}" height="${Math.max(0,Y(lf)-Y(fc)-2)}" rx="2"><title>${o.k} 주 예상 최종 ${Math.round(fc)}%</title></rect>`;
    if(o.tg!=null)g+=`<line class="pctg" x1="${x-4}" x2="${x+bw+4}" y1="${Y(o.tg)}" y2="${Y(o.tg)}"/>`;
    g+=`<text x="${cx}" y="${Y(fc)-5}" class="xl">${Math.round(fc)}%</text><text x="${cx}" y="${H-14}" class="xl">${o.k.slice(5)}</text>`;});
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="출발 주별 현재 예약률과 예상 최종 예약률">${g}</svg>`;}
/* ── ② 노쇼 · 초과 예약 ── */
const _lf=[0];const lfact=n=>{for(let i=_lf.length;i<=n;i++)_lf[i]=_lf[i-1]+Math.log(i);return _lf[n];};
/* 판매 N석 · 좌석 C · 탑승 확률 p(편별 분포 ps를 섞음): 거절 확률, 기대 거절 인원, 기대 탑승 인원 */
function rmBin(N,C,ps){let pdb=0,edb=0,eb=0;for(const p of ps){let a=0,e=0;if(p>=1){a=N>C?1:0;e=Math.max(0,N-C);}else if(p>0){const lp=Math.log(p),lq=Math.log(1-p),lN=lfact(N);for(let k=C+1;k<=N;k++){const q=Math.exp(lN-lfact(k)-lfact(N-k)+k*lp+(N-k)*lq);a+=q;e+=q*(k-C);}}
    pdb+=a;edb+=e;eb+=N*p-e;}const n=ps.length;return {pdb:pdb/n,edb:edb/n,eb:eb/n};}
function rmOb(C,ps,fare,cost,risk){const base=rmBin(C,C,ps);let best={N:C,v:0,pdb:0,edb:0,eb:base.eb};
  for(let N=C+1;N<=C+Math.ceil(C*.15);N++){const m=rmBin(N,C,ps);if(m.pdb>risk)break;const v=fare*(m.eb-base.eb)-cost*m.edb;if(v>best.v)best={N,v,pdb:m.pdb,edb:m.edb,eb:m.eb};}
  best.add=best.eb-base.eb;return best;}
const rmQ=(a,q)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),i=(s.length-1)*q,lo=Math.floor(i);return s[lo]+(s[Math.min(s.length-1,lo+1)]-s[lo])*(i-lo);};
function renderNs(){const D=u().ds,c=rmCfg(),P=rmPool(),d0=dnum(today()),kf=dsKeyFn(RMS.nsG,D.stn),rv=canRev(),G={};let smp=0,tot={n:0,b:0,f:0};
  const ok=l=>(!D.stn||l.from===D.stn||l.to===D.stn)&&(!D.cat||(D.cat==='dom'?isDom(l):D.cat==='int'?!isDom(l):D.cat==='sch'?l.kind==='S':D.cat==='ns'?l.kind!=='S':catOf(l)==='lh'));
  for(const k in P)for(const o of P[k]){if(o.dd<d0-c.days||o.fl==null||!o.nb||!ok(o.l))continue;const g=kf(o.l),x=G[g]=G[g]||{k:g,A:[]};x.A.push(o);if(!hasRec(DB.sales[o.l.id]))smp++;tot.n++;tot.b+=o.nb;tot.f+=rmBd(o);}
  $('dsState').textContent=`출발 ${dstr(d0-c.days)} ~ ${dstr(d0-1)} · 탑승 실적이 있는 편 ${tot.n.toLocaleString()}편`+(smp?` (예시값 ${smp.toLocaleString()}편 포함)`:'');
  const rows=Object.values(G).map(x=>{const A=x.A,b=A.reduce((s,o)=>s+o.nb,0),f=A.reduce((s,o)=>s+rmBd(o),0),rt=A.map(o=>1-rmBd(o)/o.nb),dw={};
      A.forEach(o=>{const z=dw[o.dw]=dw[o.dw]||{b:0,f:0};z.b+=o.nb;z.f+=rmBd(o);});
      const sc={};A.forEach(o=>sc[o.s]=(sc[o.s]||0)+1);const C=+Object.keys(sc).sort((p,q)=>sc[q]-sc[p])[0];
      const fr=A.filter(o=>o.fr).map(o=>o.fr),fare=fr.length?fr.reduce((s,v)=>s+v,0)/fr.length:RM_FARE[catOf(A[0].l)],au=A.filter(o=>o.au).map(o=>o.au);
      const ps=[];for(let i=0;i<12;i++){const q=rmQ(A.map(o=>rmBd(o)/o.nb),(i+.5)/12);if(q!=null)ps.push(q);}
      const ns=b?Math.max(0,1-f/b):0,ob=ns>=.005&&A.length>=5?rmOb(C,ps,fare,c.cost,c.risk/100):null,days=Math.max(1,Math.min(c.days,d0-Math.min(...A.map(o=>o.dd))));
      return {k:x.k,n:A.length,b,f,ns,lo:rmQ(rt,.1),hi:rmQ(rt,.9),dw,C,fare,au:au.length?Math.round(au.reduce((s,v)=>s+v,0)/au.length):null,ob,perM:A.length/days*30};}).sort((x,y)=>y.ns-x.ns);
  const nsT=tot.b?Math.max(0,1-tot.f/tot.b):null,obs=rows.filter(r=>r.ob&&r.ob.N>r.C),gain=obs.reduce((s,r)=>s+r.ob.v*r.perM,0),addM=obs.reduce((s,r)=>s+r.ob.add*r.perM,0);
  const K=[['분석 편수',num(tot.n)+'편',`최근 ${c.days}일 출발`],['평균 노쇼율',nsT==null?'–':(nsT*100).toFixed(1)+'%',`최종 예약 ${num(tot.b)} · 예약자 탑승 ${num(tot.f)}`],['초과 예약 권장 묶음',num(obs.length)+'개',`전체 ${rows.length}개 중`],['월 추가 탑승(예상)',num(addM)+'명','권장 판매가능석 적용 시'],...(rv?[['월 수익 효과(예상)',eok(gain),`거절 비용 1인 ${num(c.cost)}원 차감`]]:[]),['탑승 거절 허용',c.risk+'%','편당 거절 발생 확률']];
  let h=`<div class="kpis rmk">${K.map(k=>`<div class="kpi"><span>${esc(k[2])}</span><b>${esc(k[1])}</b><span class="kl">${k[0]}</span></div>`).join('')}</div>
   <div class="card"><h3>계산 조건</h3><div class="fields"><label class="fld"><span>분석 기간</span><select id="nsDays">${[30,60,90].map(v=>`<option value="${v}"${v===c.days?' selected':''}>최근 ${v}일 출발</option>`).join('')}</select></label><label class="fld"><span>집계 기준</span><select id="nsGrp">${[['route','노선별'],['fn','편별'],['dow','요일별'],['stn','상대 공항별'],['type','기종별']].map(o=>`<option value="${o[0]}"${o[0]===RMS.nsG?' selected':''}>${o[1]}</option>`).join('')}</select></label><label class="fld"><span>탑승 거절 허용 확률(편당)</span><select id="nsRisk">${[1,2,5,10].map(v=>`<option value="${v}"${v===c.risk?' selected':''}>${v}% 이하</option>`).join('')}</select></label><label class="fld"><span>거절 1인 비용(원)</span><input type="text" id="nsCost" inputmode="numeric" value="${num(c.cost)}" style="width:110px"></label></div>
   <p class="msg">노쇼율 = (출발일 최종 예약 − 예약자 탑승) ÷ 최종 예약, 예약자 탑승 = 탑승 − 고쇼(0 ~ 최종 예약 범위). 탑승 · 고쇼는 「예약 입력 → 탑승 실적(명) · 고쇼」 또는 지점 현황 승객 입력 값이며, 고쇼를 입력하지 않은 편은 고쇼 0으로 봅니다. 권장 판매가능석은 편별 탑승률의 실제 분포를 섞은 이항 분포로 계산하며, 거절 확률이 허용치 안에서 「평균 운임 × 늘어나는 탑승 − 거절 비용 × 예상 거절 인원」이 가장 큰 값입니다. 5편 미만 · 노쇼율 0.5% 미만인 묶음은 권장하지 않습니다.</p></div>`;
  const dwc=r=>[1,2,3,4,5,6,7].map(w=>{const z=r.dw[w];if(!z||!z.b)return '<td class="c msg">–</td>';const v=Math.max(0,1-z.f/z.b)*100;return `<td class="c mono ${v>=r.ns*100+2?'warn':''}">${v.toFixed(1)}</td>`;}).join('');
  h+=`<div class="card"><h3>묶음별 노쇼율 · 권장 판매가능석</h3><div class="tscroll"><table class="rmt"><tr><th rowspan="2">묶음</th><th rowspan="2">편수</th><th rowspan="2">노쇼율</th><th rowspan="2">편별 범위<br><small>10~90%</small></th><th colspan="7">요일별 노쇼율(%)</th><th rowspan="2">좌석</th><th rowspan="2">현재 판매가능석<br><small>입력 평균</small></th><th rowspan="2">권장 판매가능석</th><th rowspan="2">거절 확률</th><th rowspan="2">거절 예상<br><small>명/편</small></th><th rowspan="2">추가 탑승<br><small>명/편</small></th>${rv?'<th rowspan="2">편당 효과</th><th rowspan="2">월 효과</th>':''}</tr><tr>${[1,2,3,4,5,6,7].map(w=>`<th>${DOWK[w]}</th>`).join('')}</tr>`+
    (rows.length?rows.map(r=>{const o=r.ob,has=o&&o.N>r.C;return `<tr><td class="l">${esc(r.k)}</td><td>${num(r.n)}</td><td><b>${(r.ns*100).toFixed(1)}%</b></td><td class="c mono">${r.lo==null?'–':(r.lo*100).toFixed(1)+' ~ '+(r.hi*100).toFixed(1)}</td>${dwc(r)}<td>${num(r.C)}</td><td>${r.au==null?'–':num(r.au)}</td><td class="c">${has?`<b>${num(o.N)}</b> <span class="pos">(+${o.N-r.C})</span>`:`<span class="msg">${o?'초과 예약 불필요':'자료 부족 · 노쇼 낮음'}</span>`}</td><td>${has?(o.pdb*100).toFixed(1)+'%':'–'}</td><td>${has?o.edb.toFixed(2):'–'}</td><td>${has?o.add.toFixed(1):'–'}</td>${rv?`<td>${has?num(o.v)+'원':'–'}</td><td>${has?eok(o.v*r.perM):'–'}</td>`:''}</tr>`;}).join(''):`<tr><td colspan="${rv?20:18}" class="c">이 기간 · 조건에 탑승 실적이 입력된 편이 없습니다. 출발한 편의 「탑승 실적(명)」을 입력하면 계산됩니다.</td></tr>`)+`</table></div><p class="msg">요일별 노쇼율이 묶음 평균보다 2%p 이상 높은 칸은 주황으로 표시합니다. 판매가능석은 「예약 입력 → 판매가능석(석)」 항목에 입력해 관리합니다.</p></div>`;
  $('nsBody').innerHTML=h;
  $('nsDays').onchange=e=>{rmCfg().days=+e.target.value;dirty();renderNs();};$('nsGrp').onchange=e=>{RMS.nsG=e.target.value;renderNs();};$('nsRisk').onchange=e=>{rmCfg().risk=+e.target.value;dirty();renderNs();};
  $('nsCost').onchange=e=>{const v=frNum(e.target.value);if(v!=null&&v>=0){rmCfg().cost=Math.round(v);dirty();}renderNs();};}
function rmDashWire(){$('dash').addEventListener('click',e=>{const b=e.target.closest('[data-rme]');if(!b)return;const l=todoLeg(b.dataset.rme);if(l){closeDash();todoEntry(l);}});}
/* 홈: 예상 최종 예약률이 목표보다 크게 낮은 편(30일 안 출발) */
let _rmH=null;
let _rmHq=null;
// 홈 첫 화면은 예측 없이 먼저 그리고, 예측(무거움)은 잠시 뒤 계산해 다시 그림(3.24.0)
function rmHomeFc(st){const k=today()+'|'+st+'|'+dbVer()+'|'+Object.keys(DB.sales).length+'|'+(DB.ui.sample?1:0);if(_rmH&&_rmH.k===k&&Date.now()-_rmH.t<120e3)return _rmH.v;
  if(!_rmH||_rmH.k!==k){if(_rmHq!==k){_rmHq=k;setTimeout(()=>{rmHomeFcCalc(st,k);_rmHq=null;try{if(!$('pTodo').hidden)renderTodo();else todoBadge();}catch(e){}},400);}return _rmH&&_rmH.v||[];}
  return rmHomeFcCalc(st,k);}
function rmHomeFcCalc(st,k){
  const d0=dnum(today()),P=rmPool(),out=[];
  for(const l of sxLegs(d0+3,d0+30,st,'')){if(l.kind==='C')continue;const f=rmFc(l,P);if(!f||f.fc==null)continue;if(f.tg==null)f.tg=rmTgt(l);if(f.tg!=null&&f.fc<f.tg-10)out.push(f);}
  out.sort((a,b)=>(a.fc-a.tg)-(b.fc-b.tg));_rmH={k,t:Date.now(),v:out.slice(0,20)};return _rmH.v;}

/* ── ③ 단체 · 인센티브 진행 관리 ── */
const GPST=[['inq','문의'],['quo','견적'],['cnf','확정'],['nam','명단'],['tkt','발권'],['cxl','취소']],GPN=Object.fromEntries(GPST);
const GPDL=[['dq','견적 회신',['inq','quo']],['dp','계약금 입금',['quo','cnf']],['dn','명단 마감',['inq','quo','cnf']],['dt','발권 기한',['inq','quo','cnf','nam']]];
const GP={st:'act',ty:'',q:'',stn:'',past:false,edit:null,sel:''};
function gpStage(g){const s=g.st||(g.ok?'nam':'cnf');return (s==='inq'||s==='quo'||s==='cnf')&&g.ok?'nam':s;}   // 대장에서 명단 OK로 변경하면 명단 단계로
const gpNnDays=()=>(DB.cfg&&DB.cfg.nn&&DB.cfg.nn.days)||14;
function gpDl(g){const st=gpStage(g),o=[];for(const [k,nm,on] of GPDL){if(!on.includes(st))continue;let d=g[k];if(k==='dn'&&!d&&g.f)d=dstr(dnum(g.f)-(g.tl!=null&&g.tl!==''?+g.tl:gpNnDays()));if(d)o.push({k,nm,d,dd:dnum(d)-dnum(today())});}return o.sort((a,b)=>a.dd-b.dd);}
const gpFare=g=>g.fare!=null?g.fare:null;
function gpInc(g){if(g.ty!=='I')return null;const tg=+g.itg||0,tk=g.tk!=null?+g.tk:null,rb=+g.irb||0,foc=+g.ifc||0,n=tk!=null?tk:(+g.s||0),free=foc?Math.floor(n/(foc+1)):0;return {tg,tk,rb,foc,free,hit:tg&&tk!=null?tk>=tg:null,amt:rb?Math.max(0,n-free)*rb:0};}
const gpW=v=>v>=1e8?eok(v):v>=1e4?num(Math.round(v/1e4))+'만원':num(v)+'원';   // 작은 금액이 0.0억으로 보이지 않게
const gpPay=g=>{const i=gpInc(g),n=i&&i.tk!=null?i.tk:(+g.s||0);return Math.max(0,n-(i?i.free:0));};   // 매출 · 지원금 대상 인원(무료 좌석 제외)
/* 오는 편: 가는 편 기록(부모)과 별도 대장 기록(자식, pid)으로 저장 → 바차트 · 예약 입력 · 지점 현황에 그대로 반영(3.25.5) */
const gpKid=g=>g?(g.smpR||(g.rt&&DB.grp[g.rt]&&!DB.grp[g.rt].del?DB.grp[g.rt]:null)):null;
const gpEnd=g=>{const k=gpKid(g);return k&&k.t>g.t?k.t:g.t;};
const gpShift=(dow,n)=>grpDowShift(dow,n);
const gpSync=g=>grpRt(g);   // 공통 경로는 core.js grpRt(빌드 3.26.3)
function gpStSet(g,st){g.st=st;g.ok=st==='nam'||st==='tkt'?1:0;for(const d in (g.ov||{}))delete g.ov[d].ok;grpSave(g);const k=gpKid(g);if(k&&!g.smp){k.st=st;k.ok=g.ok;for(const d in (k.ov||{}))delete k.ov[d].ok;grpSave(k);}}
/* 예시 진행 건(실제 등록이 하나도 없고 예시값 표시가 켜져 있을 때만, 저장하지 않음) */
let _gps=null;
function gpSample(){const k=today()+'|'+DB.pats.length;if(_gps&&_gps.k===k)return _gps.v;const d0=dnum(today()),fl={};
  const AP=allPats();for(const p of AP){if(!/^[A-Z]{3}$/.test(p.fr||'')||!/^[A-Z]{3}$/.test(p.to||'')||!isKR(p.fr)||isKR(p.to))continue;const kk=p.fn+'|'+p.fr;if(!fl[kk])fl[kk]=p;}
  const F=Object.values(fl).slice(0,40),N=[['I','A전자 우수 대리점 포상','가나투어',120,'cnf'],['I','B부품 해외 연수단','다라여행',86,'nam'],['G','OO고 수학여행','마바관광',210,'quo'],['I','C생활 판매 우수자 포상','사아트래블',64,'inq'],['G','OO대학교 동문회','자차여행',42,'tkt'],['B','연말 좌석 블록','가나투어',30,'cnf'],['I','D제약 학회 참가단','카타투어',48,'quo'],['G','골프 동호회','파하여행',24,'nam'],['I','E보험 우수 설계사 포상','가나투어',150,'inq'],['B','설 연휴 좌석 블록','다라여행',40,'quo'],['G','성지순례 단체','마바관광',36,'cnf'],['I','F자동차 판매 우수자 포상','사아트래블',72,'tkt']];
  const out=N.map((n,i)=>{const p=F[i%Math.max(1,F.length)]||{fn:'TW201',fr:'ICN',to:'NRT'},f=d0+18+i*9,st=n[4],h=x=>hash('gp'+i+x),fr=Math.round((150000+h('f')*250000)/1000)*1000;
    const g={id:'GS'+i,smp:1,ty:n[0],nm:n[1],ag:n[2],pic:['영업1팀','영업2팀','단체팀','인센티브팀'][i%4],fn:p.fn,fr:p.fr,to:p.to,f:dstr(f),t:dstr(f+(n[0]==='B'?28:0)),dow:'1234567',s:n[3],ok:st==='nam'||st==='tkt'?1:0,st,fare:fr,tl:null,memo:'',ov:{}};
    if(st==='inq')g.dq=dstr(d0+3+i%5);if(st==='quo'){g.dq=dstr(d0+2+i%4);g.dp=dstr(d0+9+i%6);}if(st==='cnf')g.dp=dstr(d0+4+i%7);if(st!=='tkt')g.dt=dstr(f-7);
    if(n[0]==='I'){g.itg=Math.round(n[3]*.9/10)*10;g.irb=[10000,15000,20000][i%3];g.ifc=[15,20][i%2];if(st==='tkt'||st==='nam')g.tk=st==='tkt'?n[3]:Math.round(n[3]*.7);}
    if(st==='tkt')g.tk=n[3];
    if(n[0]!=='B'){const q=AP.find(x=>x.fr===p.to&&x.to===p.fr);if(q){const r=f+3+i%3;Object.assign(g,{rfn:q.fn,rfr:q.fr,rto:q.to,r:dstr(r)});g.smpR={fn:q.fn,fr:q.fr,to:q.to,f:dstr(r),t:dstr(r)};}}return g;});
  _gps={k,v:out};return out;}
const gpReal=()=>Object.values(DB.grp).filter(g=>g&&!g.del&&!g.pid);
const gpIsSmp=()=>!gpReal().length&&!!DB.ui.sample;
const gpAll=()=>gpIsSmp()?gpSample():gpReal();
function gpFlList(){const fl={};DB.pats.forEach(p=>{const k=p.fn+'|'+p.fr;if(!fl[k])fl[k]={k,fn:p.fn,fr:p.fr,to:p.to,dep:p.dep};});return Object.values(fl);}
const gpOpt=(f,sel)=>`<option value="${f.k}"${f.k===sel?' selected':''}>${f.fn} ${f.fr}–${f.to} ${mmToClock(f.dep)}</option>`;
function gpRetOpts(outK,sel){const L=gpFlList(),o=L.find(f=>f.k===outK);let M=o?L.filter(f=>f.fr===o.to):L;if(!M.length)M=L;if(sel&&!M.some(f=>f.k===sel)){const x=L.find(f=>f.k===sel);if(x)M=[x,...M];}
  M.sort((a,b)=>(o?(b.to===o.fr)-(a.to===o.fr):0)||(a.to<b.to?-1:a.to>b.to?1:a.dep-b.dep));return '<option value="">없음(편도)</option>'+M.map(f=>gpOpt(f,sel)).join('');}
function gpFlOpts(sel){const fl={};gpFlList().forEach(f=>fl[f.k]=f);
  return Object.values(fl).sort((a,b)=>(a.fr+a.to)<(b.fr+b.to)?-1:(a.fr+a.to)>(b.fr+b.to)?1:a.dep-b.dep).map(f=>`<option value="${f.k}"${f.k===sel?' selected':''}>${f.fn} ${f.fr}–${f.to} ${mmToClock(f.dep)}</option>`).join('');}
function gplOpen(){const s=$('gpStn');if(s&&(!s.options.length||s.dataset.n!==String(Object.keys(DB.stn).length))){s.innerHTML='<option value="">전체 공항</option>'+$('enStn').innerHTML.replace(/<option value="">[^<]*<\/option>/,'');s.dataset.n=String(Object.keys(DB.stn).length);}renderGpl();}
/* 3.101.3 좌석 블록 대장 ↔ 단체 · 인센티브 오가기(같은 자료 DB.grp) */
function ledToGp(id){const g=DB.grp[id];if(!$('entry').hidden)$('enClose').click();go('gpl');if(g&&!g.del)setTimeout(()=>{try{gpOpen(g);}catch(_){}},60);}
function gpToLed(nm){openEntry('led');setTimeout(()=>{const q=$('lgQ');if(q&&nm!=null){q.value=nm;}try{renderLed();}catch(_){}},60);}
function renderGpl(){if($('pGpl').hidden)return;const t0=today(),A=gpAll(),smp=gpIsSmp(),rv=recRev('grp');
  $('gpStn').value=GP.stn;$('gpTy').value=GP.ty;$('gpQ').value=GP.q;$('gpPast').checked=GP.past;
  $('gpSt').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===GP.st)));
  const base=A.filter(g=>(!GP.stn||g.fr===GP.stn||g.to===GP.stn)&&(!GP.ty||g.ty===GP.ty)&&(GP.past||!g.t||gpEnd(g)>=t0)&&(!GP.q||(g.nm+' '+(g.ag||'')+' '+g.fn+' '+g.fr+' '+(g.to||'')+' '+(g.rfn||'')+' '+(g.pic||'')).toUpperCase().includes(GP.q.toUpperCase())));
  const act=base.filter(g=>gpStage(g)!=='cxl'),rows=base.filter(g=>GP.st==='all'||(GP.st==='act'?!['tkt','cxl'].includes(gpStage(g)):gpStage(g)===GP.st)).map(g=>({g,st:gpStage(g),dl:gpDl(g),inc:gpInc(g)})).sort((a,b)=>((a.dl[0]?a.dl[0].dd:999)-(b.dl[0]?b.dl[0].dd:999))||(a.g.f<b.g.f?-1:1));
  const seat=st=>act.filter(g=>gpStage(g)===st).reduce((s,g)=>s+(+g.s||0),0),cnt=st=>act.filter(g=>gpStage(g)===st).length,fin=act.filter(g=>['cnf','nam','tkt'].includes(gpStage(g)));
  const DL=act.map(g=>gpDl(g)).flat(),soon=DL.filter(d=>d.dd>=0&&d.dd<=7).length,over=DL.filter(d=>d.dd<0).length,rev=fin.reduce((s,g)=>s+gpPay(g)*(gpFare(g)||0),0),incA=act.map(gpInc).filter(Boolean);
  const K=[['진행 중',num(act.filter(g=>gpStage(g)!=='tkt').length)+'건',`좌석 ${num(act.filter(g=>gpStage(g)!=='tkt').reduce((s,g)=>s+(+g.s||0),0))}석`],['확정 이상',num(fin.length)+'건',`좌석 ${num(fin.reduce((s,g)=>s+(+g.s||0),0))}석`],...(rv?[['확정 이상 예상 매출',gpW(rev),'무료 좌석 제외 · 단체 운임']]:[]),['7일 안 기한',num(soon)+'건','견적 · 계약금 · 명단 · 발권'],['기한 경과',num(over)+'건',over?'즉시 확인':'없음'],['인센티브',num(incA.length)+'건',rv?`지원금 예상 ${gpW(incA.reduce((s,x)=>s+x.amt,0))}`:'']];
  $('gpKpi').innerHTML=K.map((k,i)=>`<div class="kpi${k[0]==='기한 경과'&&over?' rmw':''}"><span>${esc(k[2])}</span><b>${esc(k[1])}</b><span class="kl">${k[0]}</span></div>`).join('');
  const mx=Math.max(1,...GPST.slice(0,5).map(s=>seat(s[0])));
  $('gpFun').innerHTML=GPST.slice(0,5).map(s=>`<button class="gpfn${GP.st===s[0]?' on':''}" data-gpst="${s[0]}"><span>${s[1]}</span><i style="width:${Math.round(seat(s[0])/mx*100)}%"></i><b>${cnt(s[0])}건 · ${num(seat(s[0]))}석</b></button>`).join('');
  $('gpMsg0').textContent=smp?'예시 진행 건입니다(저장되지 않음). 「신규 등록」으로 실제 건을 등록하면 예시는 사라집니다.':`${rows.length}건 표시 · 전체 ${base.length}건`;
  const gpRoute=g=>{const k=gpKid(g);return `${esc(g.fn)} ${g.fr}–${g.to||''}`+(k?`<br>${esc(k.fn)} ${k.fr}–${k.to||''}`:'');};
  const gpDates=g=>{const k=gpKid(g),md=d=>(d||'').slice(5);if(g.f===g.t){if(!k)return `출발 ${md(g.f)}${g.ty==='B'?'':'<br><small>편도</small>'}`;const n=dnum(k.f)-dnum(g.f);return `출발 ${md(g.f)}<br>도착 ${md(k.f)} <small>${n?n+'박 '+(n+1)+'일':'당일'}</small>`;}
    const n=k?dnum(k.f)-dnum(g.f):0;return `출발 ${md(g.f)} ~ ${md(g.t)}${g.dow&&g.dow!=='1234567'?' <small>'+dowTxt(g.dow)+'</small>':''}${k?`<br>도착 출발 ${n}일 후`:''}`;};
  const dlTxt=dl=>dl.length?dl.slice(0,2).map(d=>`<div class="${d.dd<0?'neg':d.dd<=3?'stw':''}">${d.nm} ${d.d.slice(5)} <b>${d.dd<0?`${-d.dd}일 경과`:d.dd===0?'오늘':'D-'+d.dd}</b></div>`).join(''):'<span class="msg">–</span>';
  const incTxt=x=>!x?'<span class="msg">–</span>':`${x.tg?'목표 '+num(x.tg)+'명':'목표 미입력'} · ${x.tk==null?'발권 전':'발권 '+num(x.tk)+'명'}${x.hit==null?'':x.hit?' <b class="pos">달성</b>':' <b class="stw">미달</b>'}<br><small>${rv&&x.rb?`1인 ${num(x.rb)}원`:''}${x.foc?`${rv&&x.rb?' · ':''}${x.foc}명당 무료 1석(${x.free}석)`:''}${rv&&x.amt?` · 지원금 ${gpW(x.amt)}`:''}</small>`;
  $('gpTbl').innerHTML=`<tr><th>단계</th><th>종류</th><th>단체명 · 거래처</th><th>가는 편 · 오는 편</th><th>출발 · 도착</th><th>좌석</th>${rv?'<th>운임 · 매출</th>':''}<th>다음 기한</th><th>인센티브 조건</th><th>담당</th><th>관리</th></tr>`+(rows.length?rows.map(({g,st,dl,inc})=>`<tr class="${GP.sel===g.id?'on':''}" id="gpr_${esc(g.id)}"><td class="c gpcs"><select data-gps="${esc(g.id)}" class="gpst s${st}" aria-label="단계" ${!g.smp&&!(canEdit(g.fr,g.to)&&recCan('grp'))?'disabled title="담당 공항이 아니거나 조회 권한이어서 변경할 수 없습니다"':''}>${GPST.map(s=>`<option value="${s[0]}"${s[0]===st?' selected':''}>${s[1]}</option>`).join('')}</select></td><td class="c gpck">${GTY[g.ty]}</td><td class="l gpcn"><b>${esc(g.nm)}</b>${g.smp?' <span class="tag">예시</span>':''}<br><small class="msg">${esc(g.ag||'거래처 미입력')}</small></td><td class="c mono nw" data-l="${tL('가는 편 · 오는 편','Out · back')}">${gpRoute(g)}</td><td class="c gpdt" data-l="${tL('출발 · 도착','Depart · arrive')}">${gpDates(g)}</td><td data-l="${tL('좌석','Seats')}">${num(g.s)}</td>${rv?`<td data-l="${tL('운임 · 매출','Fare · revenue')}">${gpFare(g)!=null?tL(num(gpFare(g))+'원','KRW '+num(gpFare(g)))+'<br><small>'+gpW(gpPay(g)*gpFare(g))+'</small>':'–'}</td>`:''}<td class="l nw" data-l="${tL('다음 기한','Next deadline')}">${dlTxt(dl)}</td><td class="l${inc?'':' gpno'}" data-l="${tL('인센티브 조건','Incentive terms')}">${incTxt(inc)}</td><td class="c" data-l="${tL('담당','Owner')}">${esc(g.pic||'')}</td><td class="c nw gpcb"><button class="btn sm" data-gpe="${esc(g.id)}">${g.smp?'보기':'수정'}</button>${g.smp?'':` <button class="btn sm" data-gpled="${esc(g.id)}" title="좌석 블록 대장에서 편별 좌석 · 명단(노네임) 보기">좌석</button>`}${g.smp?'':` <button class="btn sm danger" data-gpd="${esc(g.id)}">삭제</button>`}</td></tr>`).join(''):`<tr><td colspan="${rv?11:10}" class="c">조건에 맞는 건이 없습니다.</td></tr>`);
  $('gpTbl').querySelectorAll('[data-gpd]').forEach(b=>arm(b,()=>{const g=DB.grp[b.dataset.gpd];if(g&&canEdit(g.fr,g.to)&&recCan('grp')){grpDel(g);dirty();}renderGpl();},()=>{const g=DB.grp[b.dataset.gpd];return g?`${GTY[g.ty]} 「${g.nm}」 — ${DELQ}`:DELQ;}));
  if(GP.sel){const r=$('gpr_'+GP.sel);if(r)setTimeout(()=>r.scrollIntoView({block:'center'}),60);GP.sel='';}}
function gpForm(g){GP.edit=g&&!g.smp?g.id:null;const ok=g?g.fn+'|'+g.fr:'';$('gpFn').innerHTML=gpFlOpts(ok);const v=(id,x)=>{$(id).value=x==null?'':x;};
  const k=g&&gpKid(g),rk=k?k.fn+'|'+k.fr:(g&&g.rfn?g.rfn+'|'+g.rfr:'');$('gpRFn').innerHTML=gpRetOpts($('gpFn').value,rk);$('gpRFn').value=rk;
  v('gpFTy',g?g.ty:'I');v('gpNm',g&&g.nm);v('gpAg',g&&g.ag);v('gpPic',g&&g.pic);v('gpFSt',g?gpStage(g):'inq');v('gpF',g?g.f:'');v('gpT',g?g.t:'');v('gpR',k?k.f:(g&&g.r));v('gpS',g&&g.s);v('gpFare',g&&g.fare!=null?num(g.fare):'');
  gpMoney();GP.tok=GP.edit?recTok('grp',GP.edit):'';
  $('gpSer').checked=!!(g&&g.f&&g.t&&g.f!==g.t);
  ['dq','dp','dt'].forEach(x=>v('gp_'+x,g&&g[x]));v('gp_dn',g&&(g.dn||(g.tl!=null&&g.tl!==''&&g.f?dstr(dnum(g.f)-(+g.tl)):'')));v('gpItg',g&&g.itg);v('gpIrb',g&&g.irb!=null?num(g.irb):'');v('gpIfc',g&&g.ifc);v('gpTk',g&&g.tk);v('gpMemo',g&&g.memo);
  $('gpDow').querySelectorAll('input').forEach(c=>c.checked=!g||String(g.dow||'1234567').includes(c.value));$('gpEditing').textContent=i18nMsgL(g?(g.smp?`— 예시 「${g.nm}」(저장하면 실제 건으로 등록)`:`— 「${g.nm}」 수정`):'— 신규 등록');$('gpFMsg').textContent='';gpIncVis();gpSerVis();}
/* 매출 권한이 없으면 금액 칸을 숨기고 값도 비움(창을 연 뒤 권한이 바뀐 때 포함) */
function gpMoney(){const w=recRevW('grp');$('gpFareW').hidden=!w;$('gpFareN').hidden=!w;$('gpIrbW').hidden=!w;if(!w){$('gpFare').value='';$('gpIrb').value='';}}
function gpOpen(g){gpForm(g);$('gpDlg').hidden=false;histPush('gp');setTimeout(()=>{try{$('gpNm').focus();}catch(e){}},30);}
function gpClose(){if($('gpDlg').hidden)return;$('gpDlg').hidden=true;histOvOff('gp');}
const gpIncVis=()=>{$('gpIncF').hidden=$('gpFTy').value!=='I';};
function gpSerVis(){const on=$('gpSer').checked;$('gpDlg').querySelector('.gpform').classList.toggle('ser',on);const f=$('gpF').value,r=$('gpR').value,n=f&&r?dnum(r)-dnum(f):null;
  $('gpStay').textContent=!$('gpRFn').value?'오는 편이 없으면 편도로 저장합니다.':n==null?'':n<0?'도착일이 출발일보다 빠릅니다.':(on?`출발마다 ${n}일 후 오는 편에 같은 좌석을 잡습니다.`:(n?`${n}박 ${n+1}일`:'당일 왕복'));}
const gpRun=(fn,fr,f,t,dow)=>grpStat({fn,fr,f,t,dow,ov:{}}).n;   // 기간 안 운항 편수
function gpSave(){const m=$('gpFMsg'),fk=$('gpFn').value,rk=$('gpRFn').value,nm=$('gpNm').value.trim(),ser=$('gpSer').checked,f=$('gpF').value,t=ser?($('gpT').value||f):f,r=$('gpR').value,s=Math.round(frNum($('gpS').value)||0),dow=ser?[...$('gpDow').querySelectorAll('input')].filter(c=>c.checked).map(c=>c.value).join(''):'1234567';
  const bad=x=>{m.textContent=x;return;};if(!recCan('grp'))return bad(recNo());if(recStale('grp',GP.edit,GP.tok))return bad(recStaleT());
  if(!nm)return bad('단체명을 입력해 주세요.');if(!fk)return bad('가는 편을 선택해 주세요.');if(!f)return bad('출발일을 입력해 주세요.');if(ser&&t<f)return bad('마지막 출발일이 출발일보다 빠릅니다.');if(s<=0)return bad('좌석 수를 입력해 주세요.');if(!dow)return bad('요일을 하나 이상 선택해 주세요.');
  if(rk&&!r)return bad('오는 편의 도착일(오는 편 탑승일)을 입력해 주세요.');if(r&&!rk)return bad('도착일을 입력한 경우 오는 편을 선택해 주세요. 편도면 도착일을 비웁니다.');if(r&&r<f)return bad('도착일이 출발일보다 빠릅니다.');
  const [fn,fr]=fk.split('|'),p=DB.pats.find(x=>x.fn===fn&&x.fr===fr),to=p?p.to:'';if(!canEdit(fr,to))return bad('담당 공항이 아니거나 조회 권한이어서 저장할 수 없습니다.');
  const [rfn,rfr]=rk?rk.split('|'):['',''],rp=rk?DB.pats.find(x=>x.fn===rfn&&x.fr===rfr):null,rto=rp?rp.to:'';
  if(!gpRun(fn,fr,f,t,dow))return bad(ser?`${fn}편은 ${f} ~ ${t} 사이 선택한 요일에 운항하지 않습니다.`:`${fn}편은 ${f}에 운항하지 않습니다. 출발일 · 편을 확인해 주세요.`);
  if(rk){const stay=dnum(r)-dnum(f);if(!gpRun(rfn,rfr,r,dstr(dnum(t)+stay),ser?gpShift(dow,stay):'1234567'))return bad(`${rfn}편은 ${r}${ser?' 이후 해당 날짜':''}에 운항하지 않습니다. 도착일 · 오는 편을 확인해 주세요.`);if(!canEdit(rfr,rto))return bad('오는 편이 담당 공항이 아니어서 저장할 수 없습니다.');}
  const st=$('gpFSt').value,n=id=>{const x=frNum($(id).value);return x==null?null:Math.round(x);},d=id=>$(id).value||null;
  for(const [id,lb] of [['gp_dq','견적 회신 기한'],['gp_dp','계약금 입금 기한'],['gp_dn','명단 마감'],['gp_dt','발권 기한']])if(d(id)&&d(id)>f)return bad(`${lb}(${d(id)})이 출발일(${f})보다 늦습니다.`);
  const old=GP.edit&&DB.grp[GP.edit],dn=d('gp_dn'),tl=dn?Math.max(0,dnum(f)-dnum(dn)):(old&&old.dn?null:(old?old.tl:null));
  const base={ty:$('gpFTy').value,nm,ag:$('gpAg').value.trim(),pic:$('gpPic').value.trim(),fn,fr,to,f,t,dow,s,st,ok:st==='nam'||st==='tkt'?1:0,tl,rfn,rfr,rto,r:rk?r:null,fare:n('gpFare'),dq:d('gp_dq'),dp:d('gp_dp'),dn,dt:d('gp_dt'),itg:n('gpItg'),irb:n('gpIrb'),ifc:n('gpIfc'),tk:n('gpTk'),memo:$('gpMemo').value.trim()};
  if(base.ty!=='I')Object.assign(base,{itg:null,irb:null,ifc:null,tk:null});if(!recRevW('grp')){delete base.fare;delete base.irb;}   // 금액을 볼 수 없으면 저장된 금액을 그대로 둠
  const g=old?Object.assign(old,base):grpNew(base);grpSave(g);gpSync(g);grpSave(g);dirty();GP.edit=g.id;GP.sel=g.id;renderGpl();gpClose();
  const nO=grpStat(g).n,k=gpKid(g),nR=k?grpStat(k).n:0;noticeMsg(`「${nm}」 저장됨 — ${GPN[st]} 단계 · 가는 편 ${nO}편${k?` · 오는 편 ${nR}편`:' · 편도'}`);}
function gplWire(){const P=$('pGpl');if(!P)return;
  $('gpSt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;GP.st=b.dataset.v;renderGpl();});
  $('gpFun').addEventListener('click',e=>{const b=e.target.closest('[data-gpst]');if(!b)return;GP.st=GP.st===b.dataset.gpst?'act':b.dataset.gpst;renderGpl();});
  $('gpStn').addEventListener('change',e=>{GP.stn=e.target.value;renderGpl();});$('gpTy').addEventListener('change',e=>{GP.ty=e.target.value;renderGpl();});
  $('gpQ').addEventListener('input',e=>{GP.q=e.target.value.trim();renderGpl();});$('gpPast').addEventListener('change',e=>{GP.past=e.target.checked;renderGpl();});
  $('gpReset').addEventListener('click',()=>{Object.assign(GP,{st:'act',ty:'',q:'',stn:'',past:false});renderGpl();});
  $('gpNew').addEventListener('click',()=>gpOpen(null));$('gpClose').addEventListener('click',gpClose);$('gpFClose').addEventListener('click',gpClose);
  $('gpDlg').addEventListener('click',e=>{if(e.target===$('gpDlg'))gpClose();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('gpDlg').hidden)gpClose();});
  $('gpFSave').addEventListener('click',gpSave);$('gpFClr').addEventListener('click',()=>gpForm(null));
  $('gpFTy').addEventListener('change',()=>{gpIncVis();if(!GP.edit&&!$('gpF').value){$('gpSer').checked=$('gpFTy').value==='B';gpSerVis();}});
  $('gpSer').addEventListener('change',()=>{if($('gpSer').checked&&(!$('gpT').value||$('gpT').value<$('gpF').value))$('gpT').value=$('gpF').value;gpSerVis();});
  $('gpFn').addEventListener('change',()=>{const cur=$('gpRFn').value;$('gpRFn').innerHTML=gpRetOpts($('gpFn').value,'');const L=[...$('gpRFn').options].map(o=>o.value);$('gpRFn').value=L.includes(cur)?cur:($('gpR').value&&L[1]?L[1]:'');gpSerVis();});
  $('gpR').addEventListener('change',()=>{if($('gpR').value&&!$('gpRFn').value){const o=$('gpRFn').options[1];if(o)$('gpRFn').value=o.value;}gpSerVis();});   // 도착일을 입력하면 돌아오는 편을 자동으로 고름
  $('gpRFn').addEventListener('change',gpSerVis);
  ['input','change'].forEach(ev=>$('gpDlg').addEventListener(ev,e=>{if(e.target.closest('.gpform')&&e.target.id!=='gpFSave')$('gpFMsg').textContent='';}));   // 수정한 뒤에는 지난 오류 문구를 지움
  $('gpF').addEventListener('change',()=>{if(!$('gpT').value||$('gpT').value<$('gpF').value)$('gpT').value=$('gpF').value;gpSerVis();});
  $('gpTbl').addEventListener('click',e=>{const b=e.target.closest('[data-gpled]');if(!b)return;const g=DB.grp[b.dataset.gpled];if(g)gpToLed(g.nm);});
  $('gpTbl').addEventListener('click',e=>{const b=e.target.closest('[data-gpe]');if(!b)return;const g=DB.grp[b.dataset.gpe]||gpAll().find(x=>x.id===b.dataset.gpe);if(!g)return;gpOpen(g);});
  $('gpTbl').addEventListener('change',e=>{const s=e.target.closest('[data-gps]');if(!s)return;const sg=!DB.grp[s.dataset.gps]&&gpAll().find(x=>x.id===s.dataset.gps&&x.smp);if(sg){sg.st=s.value;sg.ok=s.value==='nam'||s.value==='tkt'?1:0;renderGpl();noticeMsg('예시 건의 단계를 변경했습니다(저장되지 않음).');return;}const g=DB.grp[s.dataset.gps];if(!g||!canEdit(g.fr,g.to)||!recCan('grp'))return;gpStSet(g,s.value);if(GP.edit===g.id)$('gpFSt').value=s.value;dirty();renderGpl();});
  gpForm(null);}
/* 홈: 견적 회신 · 계약금 · 발권 기한이 3일 안이거나 지난 건(실제 등록 건만) */
function gpHome(st){const out=[];for(const g of gpReal()){if((st&&g.fr!==st&&g.to!==st)||['tkt','cxl'].includes(gpStage(g)))continue;for(const d of gpDl(g)){if(d.k==='dn')continue;if(d.dd<=3)out.push({g,d});}}return out.sort((a,b)=>a.d.dd-b.d.dd).slice(0,20);}
