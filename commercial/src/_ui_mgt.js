/* ═════════ 경영(빌드 3.29.0): 경영 지표 · 사업계획 대비 실적 — 관리 회계용 추정(공식 결산 아님) ═════════
   자료: 스케줄(편 · 좌석 · 블록시간) · 공항 좌표(대권거리) · 예약 입력(승객 · 여객매출 · 부가매출) · 비용 기준(노선 수익성) · 운항 실적(정시율)
   예산(3.29.1): 조직(본부 · 실 · 지점 · 부서 — 단계 자유) × 계정(매출 · 비용) × 월. 실적은 회계 · 재무에서 집계한 월 합계를 붙여넣음 */
const MG={k:'M',d:'',sc:'',by:'rg',bv:'var',bk:'M',bd:'',bu:'',bb:'now'};
/* 설정 → 경영(재무): 회계연도 시작 월 · 예산 미달 알림 기준(%) */
function mgCfg(){const v=dbVer(),c=mgCfg.c;if(c&&c.v===v)return c;let fy=1,th=10,un=1000;try{const r=stRec('stc','mgt'),x=r&&r.v;if(x){/* 회계연도 1월 시작 고정(한국 기준) — 예전 판에 저장한 fy는 무시 */if(x.th!=null&&isFinite(+x.th))th=Math.max(0,+x.th);if([1,1000,1e6].includes(+x.un))un=+x.un;}}catch(e){}return mgCfg.c={v,fy,th,un};}
const mgYm=(y,m)=>{while(m>12){m-=12;y++;}while(m<1){m+=12;y--;}return y+'-'+pad(m);};
/* 기간: M 월 · Q 회계 분기 · Y 회계연도. 회계연도 이름 = 시작하는 해(1월 시작이면 그해) */
function mgPeriod(k,d){const fs=mgCfg().fy,y=+d.slice(0,4),m=+d.slice(5,7);let y0=y,m0=m,len=1;
  if(k!=='M'){const fyY=m>=fs?y:y-1,idx=(m-fs+12)%12;len=k==='Q'?3:12;y0=fyY;m0=fs+(k==='Q'?Math.floor(idx/3)*3:0);}
  const ms=[];for(let i=0;i<len;i++)ms.push(mgYm(y0,m0+i));const nx=ym=>mgYm(+ym.slice(0,4),+ym.slice(5,7)+1);
  const a=dnum(ms[0]+'-01'),b=dnum(nx(ms[len-1])+'-01')-1,pms=ms.map(x=>mgYm(+x.slice(0,4)-1,+x.slice(5,7)));
  const fyY=k==='M'?y:y0,qn=Math.floor(((m0-fs+12)%12)/3)+1,fyN=fs===1?fyY+'년':'FY'+fyY;
  const lab=k==='M'?`${y}년 ${m}월`:k==='Q'?`${fyN} ${qn}분기`:fs===1?`${fyY}년`:`FY${fyY}`;
  return {k,ms,a,b,pms,pa:dnum(pms[0]+'-01'),pb:dnum(nx(pms[len-1])+'-01')-1,lab,sub:len===1?ms[0]:`${ms[0]} ~ ${ms[len-1]}`,pd:mgYm(y0,m0-len)+'-15',nd:mgYm(y0,m0+len)+'-15',nm:k==='M'?'월간':k==='Q'?'분기':'연간',pv:k==='M'?'지난달':k==='Q'?'지난 분기':'지난해'};}

/* ── 집계: 노선 × 월 묶음(RM['A–B|YYYY-MM']) — 범위(전체 · 국내 · 국제 · 지역 · 노선)는 묶음을 합쳐서 냄 ── */
/* 대권거리(km, 공항 좌표) — 노선망 화면의 같은 이름 함수(벡터용)와 겹치지 않게 따로 둠 */
let MGK={},MGKv=-1;function mgKm(a,b){const v=dbVer();if(v!==MGKv){MGK={};MGKv=v;}const k=a<b?a+b:b+a;if(MGK[k]!=null)return MGK[k];const P=aptLL(a),Q=aptLL(b);let d=0;if(P&&Q){const r=Math.PI/180,h=Math.sin((Q[0]-P[0])*r/2)**2+Math.cos(P[0]*r)*Math.cos(Q[0]*r)*Math.sin((Q[1]-P[1])*r/2)**2;d=2*6371.0088*Math.asin(Math.min(1,Math.sqrt(h)));}return MGK[k]=d;}
const mgNew=()=>({n:0,km:0,s:0,ask:0,askP:0,pax:0,rpk:0,rev:0,anc:0,revN:0,askR:0,rpkR:0,cost:0,costN:0,askC:0,bh:0,known:0,on:0,smp:0,smpO:0});
const MGF=Object.keys(mgNew());
function mgAdd(T,x){for(const f of MGF)T[f]+=x[f]||0;return T;}
const MGC=new Map();
function mgAgg(a,b){const key=a+'|'+b+'|'+dbVer()+'|'+(DB.ui.sample?1:0)+'|'+(typeof LV!=='undefined'?LV.upd||0:0)+'|'+otpMin();const c0=MGC.get(key);if(c0&&Date.now()/60000<c0.exp)return c0;
  const L0=sxLegs(a,b,'',''),now=Date.now()/60000,lvR=typeof LV!=='undefined'&&lvCfg().src!=='demo'?LV.recs:{},OT=otpMin(),RM={},past=[];let exp=Infinity,cx=0;
  /* 3.29.5(S5-01): 결항은 실시간 · 자동 누적 · 직접 입력을 지점 보고와 같은 공통 선택(opxPick)으로 판정해 모든 지표(편수 · ASK · 승객 · 매출 · 비용 · 정시율)에서 뺌 */
  const L=[],OP=new Map();for(const l of L0){const o=opxPick(l,lvR[l.id]);if(o&&o.st==='CNL'){cx++;continue;}OP.set(l,o);L.push(l);}
  for(const l of L){const rk=rkOf(l.from,l.to),k=rk+'|'+l.date.slice(0,7),B=RM[k]=RM[k]||mgNew(),km=mgKm(l.from,l.to),s=seatsOf(l),r=salesRec(l),c=legCost(l);
    B.n++;B.km+=km;B.s+=s;B.ask+=s*km;B.bh+=blk(l)/60;
    if(r&&r.b!=null){const p=r.fl!=null?r.fl:r.b;B.pax+=p;B.rpk+=p*km;B.askP+=s*km;if(r.smp)B.smp++;if(r.rev!=null){B.rev+=r.rev;B.anc+=r.anc||0;B.revN++;B.askR+=s*km;B.rpkR+=p*km;}}
    if(c!=null){B.cost+=c;B.costN++;B.askC+=s*km;}
    if(l.dep<=now)past.push([l,B]);else if(l.dep<exp)exp=l.dep;}
  // 정시율: 지점 보고와 같은 실적 선택(opxPick · 날짜 확인 제외). 실제 기록이 하나도 없고 예시값이 켜져 있으면 예시 실적
  let real=0;for(const [l,B] of past){const o=OP.get(l);if(o&&o.atd!=null&&!o.qD){B.known++;real++;if(Math.round(o.atd-l.dep)<OT)B.on++;}}
  if(!real&&DB.ui.sample)for(const [l,B] of past){const x=opxSmp(l);if(x&&x.atd!=null){B.known++;B.smpO=1;if(Math.round(x.atd-l.dep)<OT)B.on++;}}
  /* 3.29.5(S5-06): 집계가 지금 시각(출발한 편만 정시율)을 쓰므로 다음 계획 출발 시각에 캐시 만료 */
  const R={RM,n:L.length,cx,exp};if(MGC.size>16)MGC.delete(MGC.keys().next().value);MGC.set(key,R);return R;}
const mgRk=rk=>{const p=rk.split('–');return {from:p[0],to:p[1]};};
function mgIn(rk,sc){if(!sc)return true;const p=mgRk(rk);if(sc==='dom')return isKR(p.from)&&isKR(p.to);if(sc==='int')return !(isKR(p.from)&&isKR(p.to));
  if(sc.startsWith('rg:'))return rgOf(p)===sc.slice(3);if(sc.startsWith('rk:'))return rk===sc.slice(3);if(sc.startsWith('st:'))return p.from===sc.slice(3)||p.to===sc.slice(3);return true;}
/* 묶음 합치기: g = 나눌 기준(rg 지역 · rk 노선 · ym 월) */
function mgSum(R,ms,sc,g){const set=new Set(ms),T=mgNew(),G={};for(const k in R.RM){const i=k.lastIndexOf('|'),rk=k.slice(0,i),ym=k.slice(i+1);if(!set.has(ym)||!mgIn(rk,sc))continue;mgAdd(T,R.RM[k]);
    if(g){const gk=g==='rg'?rgOf(mgRk(rk)):g==='rk'?rk:ym;mgAdd(G[gk]=G[gk]||mgNew(),R.RM[k]);}}return {T,G};}
/* 지표 */
function mgM(B){const tot=B.rev+B.anc,yld=B.rpkR?B.rev/B.rpkR:null,rk=B.askR?tot/B.askR:null,ck=B.askC?B.cost/B.askC:null,rr=B.rpkR?tot/B.rpkR:null;
  return {n:B.n,ask:B.ask,rpk:B.rpk,pax:B.pax,lf:B.askP?B.rpk/B.askP*100:null,yld,rask:rk,cask:ck,belf:ck!=null&&rr?ck/rr*100:null,stage:B.n?B.km/B.n:null,bh:B.bh,otp:B.known?B.on/B.known*100:null,known:B.known,
    tot,cost:B.cost,prof:B.n&&B.revN===B.n&&B.costN===B.n?tot-B.cost:null,revCov:B.n?B.revN/B.n:0,costCov:B.n?B.costN/B.n:0,smp:B.smp,smpO:B.smpO};}
/* ── 서식 ── */
const mgN=(v,d)=>v==null||!isFinite(v)?'–':(+v).toLocaleString(undefined,{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const mgMil=v=>v==null||!isFinite(v)?'–':(v<0?'−':'')+(Math.abs(v)/1e6).toLocaleString(undefined,{minimumFractionDigits:1,maximumFractionDigits:1});
const mgEok=v=>v==null||!isFinite(v)?'–':(v<0?'−':'')+(Math.abs(v)/1e8).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
/* 증감 한 줄: v 실적, v0 비교값, pp = %p로 표시, low = 낮을수록 좋음 */
function mgDif(v,v0,lab,pp,low,d){if(v==null||v0==null||!isFinite(v)||!isFinite(v0)||(!pp&&!v0))return '';const x=pp?v-v0:(v/v0-1)*100,good=low?x<=0:x>=0;
  return `<span class="${good?'up':'dn'}">${x>0?'▲':x<0?'▼':''} ${Math.abs(x).toFixed(d==null?1:d)}${pp?'%p':'%'}</span> ${lab}`;}

/* ═════════ 경영 지표 화면 ═════════ */
function mgScopes(){const rs=[...new Set(DB.pats.map(p=>rkOf(p.fr,p.to)))].sort(),rg=[...new Set(rs.map(rk=>rgOf(mgRk(rk))))].sort((a,b)=>rgIdx(a)-rgIdx(b));
  return `<option value="">전체 노선</option><option value="dom">국내선</option><option value="int">국제선</option><optgroup label="지역">${rg.map(r=>`<option value="rg:${esc(r)}">${esc(r)}</option>`).join('')}</optgroup><optgroup label="노선">${rs.map(r=>`<option value="rk:${r}">${r}</option>`).join('')}</optgroup>`;}
function mgScLab(sc){return !sc?'전체 노선':sc==='dom'?'국내선':sc==='int'?'국제선':sc.slice(3);}
function kpiOpen(){if(!MG.d)MG.d=dstr(dnum(today().slice(0,8)+'01')-1);const s=$('kpSc'),v=MG.sc;s.innerHTML=mgScopes();s.value=v;if(s.value!==v){MG.sc='';s.value='';}kpiRender();}
function kpiData(){const P=mgPeriod(MG.k,MG.d),R=mgAgg(P.a,P.b),S=mgSum(R,P.ms,MG.sc,MG.by),M=mgM(S.T),R0=mgAgg(P.pa,P.pb),S0=mgSum(R0,P.pms,MG.sc,MG.by),M0=S0.T.n?mgM(S0.T):null;
  const byM=P.ms.length>1?mgSum(R,P.ms,MG.sc,'ym').G:null;return {P,S,M,S0,M0,byM};}
function kpiRender(){if($('pKpi').hidden)return;hcLoad().then(ch=>{if(ch&&!$('pKpi').hidden)kpiRender();});document.querySelectorAll('#kpK button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MG.k)));document.querySelectorAll('#kpBy button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MG.by)));
  $('kpD').value=MG.d.slice(0,7);const D=kpiData();$('kpLab').textContent=`${D.P.lab} · ${D.P.sub}`;$('kpDoc').innerHTML=kpiHtml(D);}
function kpiHtml(D){const {P,S,M,M0}=D,rv=canRev();
  const k=(t,v,u,d,ds)=>`<div class="srk"><div class="t">${t}</div><div class="v">${v}${u?`<small>${u}</small>`:''}</div><div class="d">${[d,ds].filter(Boolean).join('<br>')||'&nbsp;'}</div></div>`;
  const yo=(v,v0,pp,low,dd,sf)=>{if(!M0)return '';const t=mgDif(v,v0,'전년',pp,low,dd);return t&&sf?t+' <span class="srsmp">(전년 예시)</span>':t;},s0=!!(M0&&M0.smp),o0=!!(M0&&M0.smpO);
  const smp=[M.smp?`예약 ${num(M.smp)}편`:'',M.smpO?'정시율':'',rv&&cstSmp()?'비용':''].filter(Boolean),smp0=M0?[M0.smp?`예약 ${num(M0.smp)}편`:'',M0.smpO?'정시율':''].filter(Boolean):[];
  let h=`<main class="srp srs"><header class="srh"><div><div class="kick">경영 지표 · ${P.nm}</div><h1>${P.lab}<small>${P.sub} · ${esc(mgScLab(MG.sc))} · 운항 ${num(M.n)}편</small></h1></div><div class="meta"><b>${today().slice(5)} 기준</b>관리 회계용 추정 — 공식 결산 아님${smp.length?`<br><span class="srsmp">예시값 포함: ${smp.join(' · ')}</span>`:''}${smp0.length?`<br><span class="srsmp">전년 비교 기준에 예시값 포함: ${smp0.join(' · ')} — 해당 지표의 전년 대비는 참고용</span>`:''}</div></header>`;
  if(!M.n)return h+'<p class="lead">이 기간 · 범위에 운항 편이 없습니다.</p></main>';
  const ld=[`공급 <b>${mgN(M.ask/1e6,1)}백만 좌석km</b>${M0?`(전년 ${trSgn((M.ask/M0.ask-1)*100,1)}%)`:''}, 탑승률 <b>${trPct(M.lf)}%</b>`];
  if(rv&&M.rask!=null)ld.push(`좌석km당 매출(RASK) <b>${mgN(M.rask,1)}원</b>${M.cask!=null?` · 비용(CASK) <b>${mgN(M.cask,1)}원</b>`:''}`);
  if(rv&&M.prof!=null)ld.push(`영업손익(추정) <b class="${M.prof<0?'neg':''}">${mgEok(M.prof)}억 원</b>`);
  else if(rv&&M.costCov<1&&M.costCov>0)ld.push('비용 기준이 일부 노선 · 기종에 없어 손익은 계산하지 않았습니다');
  h+=`<p class="lead">${ld.join('. ')}.</p>`;
  h+=`<h2>핵심 지표</h2><div class="srks four">`+
    k('공급(ASK)',mgN(M.ask/1e6,1),'백만 좌석km',yo(M.ask,M0&&M0.ask))+
    k('수송(RPK)',mgN(M.rpk/1e6,1),'백만 인km',yo(M.rpk,M0&&M0.rpk,0,0,0,s0))+
    k('탑승률',trPct(M.lf),'%',yo(M.lf,M0&&M0.lf,1,0,0,s0))+
    k('승객',num(M.pax),'명',yo(M.pax,M0&&M0.pax,0,0,0,s0))+
    (rv?k('Yield <small>여객매출 ÷ RPK</small>',mgN(M.yld,1),'원',yo(M.yld,M0&&M0.yld,0,0,0,s0))+
      k('RASK <small>총매출 ÷ ASK</small>',mgN(M.rask,1),'원',yo(M.rask,M0&&M0.rask,0,0,0,s0))+
      k('CASK <small>비용 ÷ ASK</small>',mgN(M.cask,1),'원',yo(M.cask,M0&&M0.cask,0,1))+
      k('손익분기 탑승률',trPct(M.belf),'%',M.belf!=null&&M.lf!=null?`실제 탑승률과 ${trSgn(M.lf-M.belf,1)}%p`:'',yo(M.belf,M0&&M0.belf,1,1)):'')+
    k('평균 구간거리',mgN(M.stage),'km',yo(M.stage,M0&&M0.stage))+
    k('블록시간',mgN(M.bh),'시간',yo(M.bh,M0&&M0.bh))+
    k(`출발 정시율(${otL()})`,trPct(M.otp),'%',M.known?`출발 ${num(M.known)}편 기준`:'실제 출발 기록 없음',yo(M.otp,M0&&M0.otp,1,0,0,o0))+
    (rv?k('영업손익(추정)',...(tL('k','e')==='e'&&M.prof!=null&&isFinite(M.prof)?[i18nEok(mgEok(M.prof)),'']:[mgEok(M.prof),'억 원']),M.prof!=null&&M.tot?`이익률 ${trSgn(M.prof/M.tot*100,1)}%`:M.costCov<1?'비용 기준 일부 없음':''):'')+`</div>`;
  if(!rv)h+='<p class="srnote">매출 · 비용 지표(Yield · RASK · CASK · 손익)는 매출 보기 권한이 있는 사용자에게만 보입니다.</p>';
  // 나눠 보기
  const G=D.S.G,keys=Object.keys(G).sort(MG.by==='rg'?(a,b)=>rgIdx(a)-rgIdx(b):(a,b)=>G[b].ask-G[a].ask);
  const cols=['구분','편수','ASK(백만)','RPK(백만)','탑승률(%)'].concat(rv?['Yield(원)','RASK(원)','CASK(원)','손익분기(%)','손익(백만 원)']:[]).concat(['정시율(%)']);
  const row=(lab,B,isT)=>{const x=mgM(B);return `<tr${isT?' class="tot"':''}><td class="l">${isT?'<b>합계</b>':esc(lab)}</td><td>${num(x.n)}</td><td>${mgN(x.ask/1e6,1)}</td><td>${mgN(x.rpk/1e6,1)}</td><td>${trPct(x.lf)}</td>${rv?`<td>${mgN(x.yld,1)}</td><td>${mgN(x.rask,1)}</td><td>${mgN(x.cask,1)}</td><td class="${x.belf!=null&&x.lf!=null&&x.lf<x.belf?'neg':''}">${trPct(x.belf)}</td><td class="${x.prof!=null&&x.prof<0?'neg':''}">${x.prof==null?'–':mgMil(x.prof)}</td>`:''}<td>${trPct(x.otp)}</td></tr>`;};
  h+=`<h2>${MG.by==='rg'?'지역별':'노선별'}</h2><div class="srscr"><table class="srt pay"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${row('',S.T,1)}${keys.map(gk=>row(gk,G[gk])).join('')}</tbody></table></div>`;
  if(D.byM){const ms=P.ms.filter(m=>D.byM[m]);if(ms.length>1){
    h+=`<h2>월별</h2><div class="srscr"><table class="srt pay"><thead><tr><th>월</th><th>편수</th><th>ASK(백만)</th><th>RPK(백만)</th><th>탑승률(%)</th>${rv?'<th>RASK(원)</th><th>CASK(원)</th><th>손익(백만 원)</th>':''}<th>정시율(%)</th></tr></thead><tbody>${ms.map(m=>{const x=mgM(D.byM[m]);return `<tr><td class="l">${m}</td><td>${num(x.n)}</td><td>${mgN(x.ask/1e6,1)}</td><td>${mgN(x.rpk/1e6,1)}</td><td>${trPct(x.lf)}</td>${rv?`<td>${mgN(x.rask,1)}</td><td>${mgN(x.cask,1)}</td><td class="${x.prof!=null&&x.prof<0?'neg':''}">${x.prof==null?'–':mgMil(x.prof)}</td>`:''}<td>${trPct(x.otp)}</td></tr>`;}).join('')}</tbody></table></div>`;}}
  const cv=[];if(M.revCov<1)cv.push(`매출 자료 ${num(Math.round(M.revCov*M.n))}/${num(M.n)}편`);if(rv&&M.costCov<1)cv.push(`비용 기준 ${num(Math.round(M.costCov*M.n))}/${num(M.n)}편`);
  h+=`<p class="srnote">계산 기준: 결항(계획 결항 · 실시간 결항 · 지점 현황에 넣은 결항) · 페리 제외. ASK = 좌석 × 대권거리(공항 좌표), RPK = 승객 × 거리(승객은 탑승 입력, 없으면 예약 — 앞으로 출발할 편은 현재 예약). Yield = 여객매출 ÷ RPK, RASK = 총매출(여객 + 부가) ÷ ASK, CASK = 운항 비용(영업 대시보드 「노선 수익성」의 비용 기준) ÷ ASK, 손익분기 탑승률 = CASK ÷ (총매출 ÷ RPK). 매출 · 비용 지표는 자료가 있는 편끼리 계산합니다${cv.length?`(${cv.join(' · ')})`:''}. 정시율은 지점 보고와 같은 기준(${otL()}, 「날짜 확인」 시각 제외). 전년 = 같은 달 1년 전${M0?'':'(전년 운항 자료 없음)'}. 조직별 예산 비교는 「경영 → 예산 대비 실적」.</p>`;
  h+=hcKpiSec(M);h+=`<footer class="srf"><span>Liberaura · 경영 지표 · 관리 회계용 추정치입니다.</span><span>© ac-note.com</span></footer></main>`;return h;}
function kpiWire(){$('kpK').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MG.k=b.dataset.v;kpiRender();});
  $('kpBy').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MG.by=b.dataset.v;kpiRender();});
  $('kpD').addEventListener('change',e=>{if(e.target.value){MG.d=e.target.value+'-15';kpiRender();}});$('kpSc').addEventListener('change',e=>{MG.sc=e.target.value;kpiRender();});
  $('kpPv').onclick=()=>{MG.d=mgPeriod(MG.k,MG.d).pd;kpiRender();};$('kpNx').onclick=()=>{MG.d=mgPeriod(MG.k,MG.d).nd;kpiRender();};
  $('kpPrint').onclick=()=>trPrint('경영 지표 '+$('kpLab').textContent,$('kpDoc').innerHTML,1);}

/* ═════════ 사업계획 대비 실적(3.29.1 → 3.29.6): 조직 × 계정 × 월 ═════════
   조직 DB.org[id] = {nm 이름, kd 종류(자유), par 상위 조직 id, ord 순서, fr 시작 월, to 마지막 달(개편), nx [{id, r}] 승계 조직 · 비율}
   계정 stc|acct = {v:[{id, nm, k:'r' 매출 | 'c' 비용, cd 코드}]} (없으면 기본 계정)
   금액 DB.bdg['조직id|연도|b 계획(매출 목표 · 비용 예산) · a 실적(매출 실적 · 비용 집행)'] = {v:{계정id:[1 ~ 12월 금액(원) 또는 null]}}
   월 마감 stc|mcl|YYYY-MM = {c:1} — 마감한 달만 계획과 비교(전사 공통, 관리자). 회계연도는 1월 시작 고정 */
const ACC0=[['pr','여객매출','r'],['ar','부가수익','r'],['cr','화물매출','r'],['or','기타수익','r'],['lab','인건비','c'],['fuel','연료비','c'],['aph','공항 · 조업비','c'],['mro','정비비','c'],['lse','항공기 리스 · 감가상각','c'],['sel','판매수수료 · 판매비','c'],['adv','광고 · 판촉비','c'],['rent','임차료','c'],['it','통신 · IT비','c'],['trv','출장 · 교통비','c'],['sup','소모품비','c'],['ent','접대비','c'],['etc','기타경비','c']].map(x=>({id:x[0],nm:x[1],k:x[2]}));
function accList(){const r=stRec('stc','acct');return r&&Array.isArray(r.v)&&r.v.length?r.v.filter(a=>a&&a.id&&a.nm):ACC0;}
const ORGK=['본부','실','지점','부서','팀','센터'];
/* 예시 조직(조직을 하나도 등록하지 않았고 예시값이 켜져 있을 때만 — 저장하지 않음) */
const ORG_SMP=[['S1','경영지원본부','본부',''],['S11','재무실','실','S1'],['S111','재무팀','부서','S11'],['S112','총무팀','부서','S11'],['S2','영업본부','본부',''],['S21','국내영업실','실','S2'],['S211','서울지점','지점','S21'],['S212','부산지점','지점','S21'],['S22','일본지역실','실','S2'],['S221','도쿄지점','지점','S22'],['S222','오사카지점','지점','S22'],['S3','운항본부','본부',''],['S31','운항실','실','S3'],['S32','정비실','실','S3'],['S4','여객서비스본부','본부',''],['S41','공항서비스실','실','S4'],['S411','인천공항지점','지점','S41']];
const ORG_SMPA={S111:{lse:4200,lab:90,it:40,etc:25},S112:{lab:70,rent:180,sup:15,etc:20},S211:{pr:9800,ar:420,lab:110,rent:45,sel:520,adv:90,trv:12,ent:8,it:6,sup:3},S212:{pr:5200,ar:230,lab:70,rent:25,sel:280,adv:45,trv:8,ent:5,it:4,sup:2},S221:{pr:7400,ar:310,cr:260,lab:95,rent:60,sel:410,adv:120,trv:14,ent:10,it:7,sup:3},S222:{pr:4600,ar:190,lab:65,rent:38,sel:250,adv:70,trv:9,ent:6,it:5,sup:2},S31:{fuel:9500,lab:1200,trv:120,etc:40},S32:{mro:3200,lab:700,sup:85},S411:{ar:260,aph:2600,lab:260,sup:30,it:18}};   // 월 예산(백만 원)
/* 3.29.6 용어: 매출 = 목표 · 실적 · 달성률(미달) / 비용 = 예산 · 집행 · 집행률(초과). 두 쪽을 섞어 부르지 않음 */
const MGL={r:{pl:'목표',ac:'실적',rt:'달성률',pn:'매출 목표',an:'매출 실적'},c:{pl:'예산',ac:'집행',rt:'집행률',pn:'비용 예산',an:'비용 집행'}};
function orgReal(){plnInit();return Object.keys(DB.org).filter(k=>DB.org[k]&&!DB.org[k].del).map(k=>Object.assign({},DB.org[k],{id:k}));}
const orgSmp=()=>!orgReal().length&&!!DB.ui.sample;
function orgAll(){const R=orgReal();if(R.length)return R;return DB.ui.sample?ORG_SMP.map((x,i)=>({id:x[0],nm:x[1],kd:x[2],par:x[3],ord:i,smp:1})):[];}
/* 운영 기간: fr(시작 월) ~ to(마지막 달). 개편(통합 · 분할 · 폐지)하면 to가 생기고, nx = 승계 조직 [{id, r 비율}] */
const orgOn=(o,ym)=>!!o&&(!o.fr||o.fr<=ym)&&(!o.to||ym<=o.to);
const orgOnAny=(o,ms)=>ms.some(m=>orgOn(o,m));
/* 나무 순서(깊이 포함) — 상위가 없거나 고리가 생긴 조직은 맨 위로. 개편으로 끝난 조직도 들어 있음(기록 보존) */
function orgTree(){const L=orgAll(),by={},ch={};L.forEach(o=>by[o.id]=o);const top=[],root=o=>{const seen=new Set([o.id]);let p=o.par;while(p&&by[p]){if(seen.has(p))return true;seen.add(p);p=by[p].par;}return !o.par||!by[o.par];};
  L.forEach(o=>{if(root(o))top.push(o);else(ch[o.par]=ch[o.par]||[]).push(o);});const srt=a=>a.sort((x,y)=>(+x.ord||0)-(+y.ord||0)||String(x.nm).localeCompare(String(y.nm)));
  const out=[],walk=(o,d)=>{out.push(Object.assign(o,{dp:d}));srt(ch[o.id]||[]).forEach(c=>walk(c,d+1));};srt(top).forEach(o=>walk(o,0));return {L:out,by,ch};}
function orgDesc(id,T){T=T||orgTree();const o=[id],st=[id];while(st.length){const x=st.pop();(T.ch[x]||[]).forEach(c=>{o.push(c.id);st.push(c.id);});}return o;}
const orgNm=(id,T)=>{T=T||orgTree();const o=T.by[id];return o?o.nm:'전사';};
/* 이어받기: 개편으로 끝난 조직의 금액이 지금 어느 조직(들)로 가는지 [[id, 비율]] — 통합 · 분할이 여러 번 이어져도 따라감(고리 방지) */
function orgRes(id,T,seen){T=T||orgTree();const o=T.by[id];if(!o||!o.to||!Array.isArray(o.nx)||!o.nx.length)return [[id,1]];seen=seen||new Set();if(seen.has(id))return [[id,1]];seen.add(id);
  const out=[];for(const x of o.nx){const r=+x.r||0;if(!(r>0)||!T.by[x.id])continue;for(const [d,q] of orgRes(x.id,T,new Set(seen)))out.push([d,q*r]);}
  if(!out.length)return [[id,1]];const s=out.reduce((a,b)=>a+b[1],0);return Math.abs(s-1)<1e-9?out:out.map(([d,q])=>[d,q/s]);}
const orgStat=(o,T)=>{if(!o.to)return o.fr?`${o.fr}부터`:'운영 중';const nx=(o.nx||[]).filter(x=>T.by[x.id]);return `${o.to}까지 → `+(!nx.length?'폐지':nx.length===1?'통합: '+esc(T.by[nx[0].id].nm):'분할: '+nx.map(x=>esc(T.by[x.id].nm)+' '+Math.round(x.r*100)+'%').join(' · '));};
/* 회계연도는 1월 시작(한국 기준) 고정 */
const bdgFy=ym=>[+ym.slice(0,4),+ym.slice(5,7)-1];
/* 예시 금액: 목표 · 예산은 월 표 × 계절 변동, 실적은 지난달까지만(목표 · 예산 × 0.85 ~ 1.15) */
function bdgSmp(uid,fy,t){const A=ORG_SMPA[uid];if(!A)return {};const cur=today().slice(0,7),o={};
  for(const k in A){o[k]=[];for(let i=0;i<12;i++){const ym=mgYm(fy,1+i),sea=1+.12*Math.sin((+ym.slice(5,7)-3)/12*2*Math.PI),b=Math.round(A[k]*sea*1e6/1e5)*1e5;
    o[k][i]=t==='b'?b:ym<cur?Math.round(b*(.85+trH(uid+k+ym)*.3)/1e5)*1e5:null;}}return o;}
function bdgGet(uid,fy,t){if(orgSmp())return bdgSmp(uid,fy,t);plnInit();const r=DB.bdg[uid+'|'+fy+'|'+t];return r&&!r.del&&r.v?r.v:{};}
function bdgPut(uid,fy,t,acc,i,val){const k=uid+'|'+fy+'|'+t,r=DB.bdg[k],v=JSON.parse(JSON.stringify(r&&!r.del&&r.v?r.v:{}));const a=v[acc]=v[acc]||new Array(12).fill(null);a[i]=val==null||!isFinite(val)?null:Math.round(val);if(a.every(x=>x==null))delete v[acc];stPut('bdg',k,{v});}
/* 조직의 금액 기록이 있는지(삭제 막기 · 삭제된 조직 목록) */
function bdgHas(uid,from){plnInit();for(const k in DB.bdg){if(!k.startsWith(uid+'|'))continue;const r=DB.bdg[k];if(!r||r.del||!r.v)continue;const fy=+k.split('|')[1];for(const a in r.v)if((r.v[a]||[]).some((x,i)=>x!=null&&(!from||mgYm(fy,1+i)>=from)))return true;}return false;}
/* ── 월 마감(전사): 재무가 마감한 달만 목표 · 예산과 비교하고, 마감한 달의 실적은 잠금 ── */
const mclKey=ym=>'mcl|'+ym;
function mcl(ym){if(orgSmp())return ym<today().slice(0,7);const r=stRec('stc',mclKey(ym));return !!(r&&r.c);}
function mclSet(ym,on){stPut('stc',mclKey(ym),{c:on?1:0,at:Date.now()});}
function mclLast(){const cur=today().slice(0,7);for(let i=0;i<=24;i++){const ym=mgYm(+cur.slice(0,4),+cur.slice(5,7)-i);if(ym<=cur&&mcl(ym))return ym;}return '';}
/* 합계: 조직(하위 포함) × 달 목록.
   b 목표 · 예산(전체 달) · bc 목표 · 예산(마감한 달) · a 실적 · 집행(마감한 달) · ap 실적 · 집행(마감 전 달 = 잠정)
   bs 'now' 현재 조직 기준(개편으로 끝난 조직의 금액을 승계 조직에 비율대로 합침, 기본) · 'then' 당시 조직 기준(기록 그대로) */
function bdgSum(uid,ms,T,bs){T=T||orgTree();bs=bs||MG.bb||'now';const want=new Set(uid?orgDesc(uid,T):T.L.map(o=>o.id)),AC=accList(),kOf={};AC.forEach(a=>kOf[a.id]=a.k);
  const z=()=>({b:0,bc:0,a:0,ap:0}),acc={},tot={r:z(),c:z()},cl={};ms.forEach(m=>cl[m]=mcl(m));let any=0;
  const src=bs==='now'?T.L:T.L.filter(o=>want.has(o.id));
  for(const o of src){const D=bs==='now'?orgRes(o.id,T).filter(([d])=>want.has(d)):[[o.id,1]];if(!D.length)continue;const w=D.reduce((s,x)=>s+x[1],0);
    for(const ym of ms){const [fy,i]=bdgFy(ym),B=bdgGet(o.id,fy,'b'),A=bdgGet(o.id,fy,'a');
      for(const k of new Set([...Object.keys(B),...Object.keys(A)])){const kd=kOf[k];if(!kd)continue;const hb=B[k]&&B[k][i]!=null,ha=A[k]&&A[k][i]!=null;if(!hb&&!ha)continue;any=1;
        const b=(hb?+B[k][i]:0)*w,a=(ha?+A[k][i]:0)*w,x=acc[k]=acc[k]||z();x.b+=b;tot[kd].b+=b;if(cl[ym]){x.bc+=b;x.a+=a;tot[kd].bc+=b;tot[kd].a+=a;}else{x.ap+=a;tot[kd].ap+=a;}}}}
  let nb=0;const nbA=[];for(const k in acc)if(kOf[k]==='c'&&acc[k].bc===0&&acc[k].a>0){nb+=acc[k].a;nbA.push(k);}
  return {acc,tot,cl,any,nc:ms.filter(m=>cl[m]).length,nm:ms.length,nb,nbA,pb:tot.r.b-tot.c.b,pbc:tot.r.bc-tot.c.bc,pa:tot.r.a-tot.c.a,pap:tot.r.ap-tot.c.ap};}
const bdgRate=(a,b)=>b?a/b*100:null;
function budPeriod(){const k=MG.bk,P=k==='YTD'?mgPeriod('Y',MG.bd):mgPeriod(k,MG.bd);if(k==='YTD'){const cur=MG.bd.slice(0,7),i=P.ms.indexOf(cur);P.ms=P.ms.slice(0,i<0?12:i+1);P.lab+=' 누계';P.sub=P.ms[0]+' ~ '+P.ms[P.ms.length-1];P.nm='누계';}return P;}
function budOrgOpts(sel,withAll,ms){const T=orgTree();return (withAll?`<option value="">전사(모든 조직)</option>`:'')+T.L.map(o=>`<option value="${esc(o.id)}"${o.id===sel?' selected':''}>${'　'.repeat(o.dp)}${esc(o.nm)}${o.kd?' · '+esc(o.kd):''}${o.to?` (~${o.to})`:o.fr&&ms&&!orgOnAny(o,ms)?` (${o.fr}~)`:''}</option>`).join('');}
function budRender(){if($('pBud').hidden)return;document.querySelectorAll('#bdV button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MG.bv)));document.querySelectorAll('#bdK button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===MG.bk)));
  const T=orgTree();if(MG.bu&&!T.by[MG.bu])MG.bu='';const inp=MG.bv!=='var';if(inp&&!MG.bu&&T.L.length)MG.bu=(T.L.find(o=>!o.to)||T.L[0]).id;
  $('bdOrg').innerHTML=budOrgOpts(MG.bu,!inp,mgPeriod('Y',MG.bd).ms);$('bdD').value=MG.bd.slice(0,7);$('bdKg').hidden=inp;$('bdBg').hidden=inp;$('bdB').value=MG.bb||'now';$('bdIn').hidden=!inp;$('bdDoc').hidden=inp;$('bdPrint').hidden=inp;
  if(!canRev()){$('bdDoc').hidden=false;$('bdIn').hidden=true;$('bdDoc').innerHTML=`<main class="srp srs"><p class="lead">사업계획 대비 실적은 매출 보기 권한이 있는 사용자만 볼 수 있습니다. ${esc(profWhy())}</p></main>`;$('bdLab').textContent='';return;}
  if(!T.L.length){$('bdDoc').hidden=false;$('bdIn').hidden=true;$('bdLab').textContent='';$('bdDoc').innerHTML=`<main class="srp srs"><p class="lead">아직 조직이 없습니다. 「설정 → 경영 → 조직」에서 본부 · 실 · 지점 · 부서를 등록하면(단계는 자유) 조직별로 매출 목표 · 비용 예산을 입력하고 실적과 비교할 수 있습니다. 「예시 조직으로 시작」을 누르면 예시 조직 틀을 바로 만들 수 있습니다.</p><p><button class="btn pri" data-cfgo2="1">설정 → 경영 열기</button></p></main>`;return;}
  if(inp){const P=mgPeriod('Y',MG.bd);$('bdLab').textContent=`${P.lab} · ${P.sub}`;budInRender(P,T);return;}
  const P=budPeriod();$('bdLab').textContent=`${P.lab} · ${P.sub}`;$('bdDoc').innerHTML=budHtml(P,T);}
function budHtml(P,T){const uid=MG.bu,bs=MG.bb||'now',S=bdgSum(uid,P.ms,T,bs),th=mgCfg().th,smp=orgSmp(),AC=accList(),R=S.tot.r,C=S.tot.c,u=uid?T.by[uid]:null;
  const vis=o=>bs==='then'?(orgOnAny(o,P.ms)||bdgSum(o.id,P.ms,T,'then').any):orgOnAny(o,P.ms);
  const kids=(uid?(T.ch[uid]||[]):T.L.filter(o=>o.dp===0)).filter(vis),rr=bdgRate(R.a,R.bc),cr=bdgRate(C.a,C.bc),rL=v=>v==null?'목표 없음':trPct(v),cL=v=>v==null?'예산 없음':trPct(v);
  const ncl=P.ms.filter(m=>!S.cl[m]),bsL=bs==='now'?'현재 조직 기준(개편 전 금액을 승계 조직에 합침)':'당시 조직 기준(기록 그대로)';
  let h=`<main class="srp srs"><header class="srh"><div><div class="kick">사업계획 대비 실적 · ${P.nm}</div><h1>${u&&!smp?`<span data-noi18n>${esc(u.nm)}</span>`:esc(u?u.nm:'전사')}<small>${P.lab} · ${P.sub}${u&&u.kd?' · '+esc(u.kd):''}${u&&u.to?' · '+orgStat(u,T):''}</small></h1>${uid?`<div class="msg"><a href="#" data-bdup="${esc(u.par&&T.by[u.par]?u.par:'')}">↑ ${esc(u.par&&T.by[u.par]?T.by[u.par].nm:'전사')}로</a></div>`:''}</div><div class="meta"><b>${today().slice(5)} 기준</b>관리 회계 — 단위 백만 원<br>${bsL}${smp?'<br><span class="srsmp">예시 조직 · 예시 금액(지난달까지 마감으로 봄)</span>':''}</div></header>`;
  if(!S.any)return h+'<p class="lead">이 기간에 이 조직(하위 포함)의 목표 · 예산 · 실적이 없습니다. 「목표 · 예산 입력」 · 「실적 입력」에서 입력하거나, 회계 자료를 표로 붙여넣으세요.</p></main>';
  if(!S.nc)h+=`<p class="lead">이 기간에 마감한 달이 없어 비교하지 않았습니다. 계획은 매출 목표 <b>${mgMil(R.b)}</b> · 비용 예산 <b>${mgMil(C.b)}</b>(백만 원)입니다.${R.ap||C.ap?` 마감 전(잠정) 실적: 매출 ${mgMil(R.ap)} · 비용 집행 ${mgMil(C.ap)}.`:''} 재무에서 「실적 입력」 화면의 「월 마감」을 하면 그 달부터 비교합니다.</p>`;
  else{const bad=[];if(rr!=null&&rr<=100-th)bad.push(`매출이 목표보다 ${trPct(100-rr,1)}% 적고`);if(cr!=null&&cr>=100+th)bad.push(`비용 집행이 예산보다 ${trPct(cr-100,1)}% 많습니다`);if(S.nb>0)bad.push(`예산 없이 집행한 비용이 ${mgMil(S.nb)}백만 원 있습니다`);
    h+=`<p class="lead">${tL(`마감한 ${S.nc}개월 기준으로 매출 실적 <b>${mgMil(R.a)}</b> / 목표 ${mgMil(R.bc)}(달성률 <b>${rL(rr)}${rr==null?'':'%'}</b>), 비용 집행 <b>${mgMil(C.a)}</b> / 예산 ${mgMil(C.bc)}(집행률 <b>${cL(cr)}${cr==null?'':'%'}</b>), 손익 <b class="${S.pa<0?'neg':''}">${mgMil(S.pa)}</b>(계획 ${mgMil(S.pbc)}, 차이 ${S.pa-S.pbc>=0?'+':''}${mgMil(S.pa-S.pbc)}) — 단위 백만 원.${bad.length?' '+bad.join(', ')+'.':''}${ncl.length&&(R.ap||C.ap)?` 마감 전 ${ncl.length}개월(잠정) 실적은 매출 ${mgMil(R.ap)} · 비용 ${mgMil(C.ap)}로 비교에서 뺐습니다.`:''}`,`For the ${S.nc} closed month${S.nc===1?'':'s'}, revenue <b>${mgMil(R.a)}</b> / target ${mgMil(R.bc)} (achievement <b>${rL(rr)}${rr==null?'':'%'}</b>), expenses <b>${mgMil(C.a)}</b> / budget ${mgMil(C.bc)} (spend rate <b>${cL(cr)}${cr==null?'':'%'}</b>), profit <b class="${S.pa<0?'neg':''}">${mgMil(S.pa)}</b> (plan ${mgMil(S.pbc)}, variance ${S.pa-S.pbc>=0?'+':''}${mgMil(S.pa-S.pbc)}) — KRW millions.${bad.length?' '+bad.map(x=>(typeof i18nT==='function'&&i18nT(x))||x).join(', ')+'.':''}${ncl.length&&(R.ap||C.ap)?` Provisional results for ${ncl.length} month${ncl.length===1?'':'s'} not yet closed (revenue ${mgMil(R.ap)} · expenses ${mgMil(C.ap)}) are excluded.`:''}`)}</p>`;}
  const k=(t,v,un,d)=>`<div class="srk"><div class="t">${t}</div><div class="v">${v}${un?`<small>${un}</small>`:''}</div><div class="d">${d||'&nbsp;'}</div></div>`;
  h+=`<div class="srks four">${k('매출 달성률',rL(rr),rr==null?'':'%',R.bc?`실적 ${mgMil(R.a)} · 목표 ${mgMil(R.bc)}`:'마감한 달 매출 목표 없음')}${k('비용 집행률',cL(cr),cr==null?'':'%',C.bc?`집행 ${mgMil(C.a)} · 예산 ${mgMil(C.bc)}`:'마감한 달 비용 예산 없음')}${k('손익(매출 − 비용)',mgMil(S.pa),'백만 원',`계획 ${mgMil(S.pbc)}`)}${k('마감',S.nc+' / '+S.nm,'개월',`기간 계획 전체 — 매출 목표 ${mgMil(R.b)} · 비용 예산 ${mgMil(C.b)}`)}</div>`;
  if(kids.length){const row=o=>{const x=bdgSum(o.id,P.ms,T,bs),r=bdgRate(x.tot.r.a,x.tot.r.bc),c=bdgRate(x.tot.c.a,x.tot.c.bc),bad=(r!=null&&r<=100-th)||(c!=null&&c>=100+th)||x.nb>0;
      return `<tr data-bdu="${esc(o.id)}" class="${bad?'mgbad':''}${o.to?' mgend':''}"><td class="l"><b${smp?'':' data-noi18n'}>${esc(o.nm)}</b>${o.kd?` <small class="msg">${esc(o.kd)}</small>`:''}${o.to?` <small class="msg">${orgStat(o,T)}</small>`:''}${(T.ch[o.id]||[]).length?' ›':''}</td><td>${mgMil(x.tot.r.bc)}</td><td>${mgMil(x.tot.r.a)}</td><td class="${r!=null&&r<=100-th?'neg':''}">${rL(r)}</td><td>${mgMil(x.tot.c.bc)}</td><td>${mgMil(x.tot.c.a)}</td><td class="${c!=null&&c>=100+th?'neg':''}">${cL(c)}</td><td class="${x.nb>0?'neg':''}">${x.nb>0?mgMil(x.nb):'–'}</td><td>${mgMil(x.pbc)}</td><td class="${x.pa<0?'neg':''}">${x.nc?mgMil(x.pa):'–'}</td></tr>`;};
    h+=`<h2>${uid?'하위 조직':'조직별'} <small class="msg">마감한 달 기준 · 줄을 누르면 그 조직으로 · 단위 백만 원</small></h2><div class="srscr"><table class="srt pay rank"><thead><tr><th>조직</th><th>매출 목표</th><th>매출 실적</th><th>달성률(%)</th><th>비용 예산</th><th>비용 집행</th><th>집행률(%)</th><th>예산 없는 집행</th><th>계획 손익</th><th>실적 손익</th></tr></thead><tbody>${kids.map(row).join('')}</tbody></table></div>`;}
  const ar=k2=>AC.filter(a=>a.k===k2&&S.acc[a.id]&&(S.acc[a.id].b||S.acc[a.id].a||S.acc[a.id].ap)).map(a=>{const x=S.acc[a.id],d=x.a-x.bc,p=bdgRate(x.a,x.bc),nb=k2==='c'&&!x.bc&&x.a>0,bad=k2==='r'?p!=null&&p<=100-th:(p!=null&&p>=100+th)||nb;
    return `<tr class="${bad?'mgbad':''}"><td class="l">${AC===ACC0?esc(a.nm):`<span data-noi18n>${esc(a.nm)}</span>`}${nb?' <small class="neg">예산 없는 집행</small>':''}</td><td>${mgMil(x.bc)}</td><td>${mgMil(x.a)}</td><td class="${(k2==='r'?d<0:d>0)&&d?'neg':d?'pos':''}">${d>0?'+':''}${mgMil(d)}</td><td class="${bad?'neg':''}">${k2==='r'?rL(p):cL(p)}</td><td>${mgMil(x.b)}</td><td>${x.ap?mgMil(x.ap):'–'}</td></tr>`;}).join('');
  const sub=(k2,x)=>`<tr class="tot"><td class="l">${k2==='r'?'매출 합계':'비용 합계'}</td><td>${mgMil(x.bc)}</td><td>${mgMil(x.a)}</td><td>${x.a-x.bc>0?'+':''}${mgMil(x.a-x.bc)}</td><td>${k2==='r'?rL(bdgRate(x.a,x.bc)):cL(bdgRate(x.a,x.bc))}</td><td>${mgMil(x.b)}</td><td>${x.ap?mgMil(x.ap):'–'}</td></tr>`;
  const hd=k2=>`<tr class="sec"><td class="l" colspan="7">${k2==='r'?'매출 — 목표 · 실적 · 달성률':'비용 — 예산 · 집행 · 집행률'}</td></tr>`;
  h+=`<h2>계정별 <small class="msg">비교 = 마감한 달 · 단위 백만 원</small></h2><div class="srscr"><table class="srt pay mgvt"><thead><tr><th>계정</th><th>목표 · 예산(마감 달)</th><th>실적 · 집행</th><th>차이</th><th>달성률 · 집행률(%)</th><th>기간 계획 전체</th><th>마감 전(잠정)</th></tr></thead><tbody>${hd('r')}${ar('r')}${sub('r',R)}${hd('c')}${ar('c')}${sub('c',C)}</tbody></table></div>`;
  if(P.ms.length>1){h+=`<h2>월별 <small class="msg">단위 백만 원</small></h2><div class="srscr"><table class="srt pay"><thead><tr><th>월</th><th>매출 목표</th><th>매출 실적</th><th>비용 예산</th><th>비용 집행</th><th>계획 손익</th><th>실적 손익</th></tr></thead><tbody>${P.ms.map(m=>{const x=bdgSum(uid,[m],T,bs),cl=x.nc>0,ra=cl?x.tot.r.a:x.tot.r.ap,ca=cl?x.tot.c.a:x.tot.c.ap,pa=cl?x.pa:x.pap,any=ra||ca;
    return `<tr><td class="l">${m}${cl?' <small class="msg">마감</small>':any?' <small class="msg">마감 전 · 잠정</small>':''}</td><td>${mgMil(x.tot.r.b)}</td><td class="${cl?'':'msg'}">${any||cl?mgMil(ra):'–'}</td><td>${mgMil(x.tot.c.b)}</td><td class="${cl?'':'msg'}">${any||cl?mgMil(ca):'–'}</td><td>${mgMil(x.pb)}</td><td class="${cl&&pa<0?'neg':cl?'':'msg'}">${any||cl?mgMil(pa):'–'}</td></tr>`;}).join('')}</tbody></table></div>`;}
  h+=`<p class="srnote">${tL(`매출은 <b>목표 · 실적 · 달성률</b>, 비용은 <b>예산 · 집행 · 집행률</b>로 부릅니다. 금액은 조직 자신과 모든 하위 조직의 합계이고, 재무가 <b>월 마감</b>한 달만 목표 · 예산과 비교합니다(마감 전 달 실적은 「잠정」으로 따로). ${bsL}. 매출이 목표보다 ${th}% 이상 적거나, 비용 집행이 예산보다 ${th}% 이상 많거나, 예산이 없는 계정에서 집행이 있으면 빨갛게 표시하고, 가장 최근 마감 달의 그런 조직은 홈 「확인 필요」에 표시됩니다(설정 → 경영).`,`Revenue uses <b>target · actual · achievement</b> and costs use <b>budget · spend · spend rate</b>. Amounts include the unit and all units below it, and only months <b>closed</b> by finance are compared with targets and budgets (results for open months are shown as provisional). ${(typeof i18nT==='function'&&i18nT(bsL))||bsL}. Red marks revenue ${th}% or more below target, spending ${th}% or more over budget, or spending on accounts without a budget; such units in the latest closed month appear on Home under Needs attention (Settings → Management).`)}</p>`;
  return h+`<footer class="srf"><span>Liberaura · 사업계획 대비 실적 · 관리 회계용 자료입니다.</span><span>© ac-note.com</span></footer></main>`;}
/* 목표 · 예산 · 실적 입력: 조직 하나 × 계정 × 1 ~ 12월. 조직이 없는 달(개편 전 · 후) · 마감한 달의 실적은 잠김 */
const budEd=()=>canRev()&&['A','E'].includes(myRole())&&!orgSmp();
const budLock=(o,ym,t)=>!orgOn(o,ym)?'조직 없음':t==='a'&&mcl(ym)?'마감':'';
function budInRender(P,T){const t=MG.bv==='act'?'a':'b',uid=MG.bu,o=T.by[uid],[fy]=bdgFy(P.ms[0]),V=bdgGet(uid,fy,t),AC=accList(),un=mgCfg().un,ed=budEd(),unN=un===1?'원':un===1000?'천 원':'백만 원';
  const cv=v=>v==null?'':+(v/un).toFixed(un===1e6?2:un===1000?1:0),sumC=new Array(12).fill(0),lk=P.ms.map(m=>budLock(o,m,t));let ri=0,cnt=0;
  const rows=k2=>AC.filter(a=>a.k===k2).map(a=>{const arr=V[a.id]||[],r=ri++;let rt=0;return `<tr><td class="l"${AC===ACC0?'':' data-noi18n'}>${esc(a.nm)}</td>${P.ms.map((m,ci)=>{const v=arr[ci]!=null?cv(arr[ci]):'';if(v!==''){cnt++;rt+=+v;sumC[ci]+=(k2==='r'?1:-1)*+v;}return `<td class="c${lk[ci]?' lck':''}"><input type="number" step="any" data-acc="${a.id}" data-r="${r}" data-c="${ci}" value="${v}" class="${v===''?'':'has'}" ${ed&&!lk[ci]?'':'disabled'} aria-label="${esc(a.nm)} ${m}"${lk[ci]?` title="${lk[ci]}"`:''}></td>`;}).join('')}<td class="c mono">${rt?mgN(rt,un===1e6?1:0):'–'}</td></tr>`;}).join('');
  const L=t==='a'?{r:'매출 실적',c:'비용 집행'}:{r:'매출 목표',c:'비용 예산'};
  $('bdTbl').innerHTML=`<tr><th>계정</th>${P.ms.map((m,ci)=>`<th>${m}${lk[ci]?`<br><small class="lckt">${lk[ci]}</small>`:''}</th>`).join('')}<th>합계</th></tr><tr class="sec"><td class="l" colspan="14">${L.r}</td></tr>${rows('r')}<tr class="sec"><td class="l" colspan="14">${L.c}</td></tr>${rows('c')}<tr class="tot"><td class="l">손익(매출 − 비용)</td>${sumC.map(v=>`<td class="c mono">${v?mgN(v,un===1e6?1:0):'–'}</td>`).join('')}<td class="c mono">${mgN(sumC.reduce((a,b)=>a+b,0),un===1e6?1:0)}</td></tr>`;
  const heading=$('bdInT'),title=document.createElement('span');
  title.textContent=orgNm(uid,T);if(!orgSmp())title.setAttribute('data-noi18n','');
  const unit={1:'KRW',1000:'KRW thousand',1000000:'KRW million'}[un]||'KRW million';
  heading.replaceChildren(title,(o&&(o.to||o.fr)?' ('+(o.fr||'')+'~'+(o.to||'')+')':'')+' · '+
    tL(`${P.lab} ${t==='a'?'실적(매출 실적 · 비용 집행)':'계획(매출 목표 · 비용 예산)'} · 단위 ${unN}`,
       `${P.lab.replace(/년$/,'')} ${t==='a'?'Actual revenue and expenses':'Revenue target and expense budget'} · ${unit}`));
  $('bdMsg').textContent=orgSmp()?'예시 조직입니다. 「설정 → 경영 → 조직」에서 조직을 등록하면 입력할 수 있습니다.':!ed?'입력은 매출 보기 권한이 있는 관리자 · 입력 사용자만 할 수 있습니다.':`입력 칸 ${cnt}개 · 단위 ${unN}(설정 → 경영에서 변경)${lk.some(x=>x)?' · 잠긴 달: '+P.ms.filter((m,i)=>lk[i]).map((m,i)=>m.slice(5)+'월').join(', '):''}`;
  $('bdBulk').disabled=!ed;$('bdBulkGo').disabled=!ed;
  const adm=myRole()==='A'&&canRev()&&!orgSmp();$('bdCl').hidden=t!=='a';
  $('bdCl').innerHTML=`<b>월 마감</b> <small class="msg">재무(관리자)가 그 달 실적 입력이 끝나면 마감 — 마감한 달만 목표 · 예산과 비교하고 실적은 잠김(전 조직 공통)</small><div class="mclrow">${P.ms.map(m=>{const c=mcl(m),fut=m>today().slice(0,7);return `<button class="btn sm${c?' on':''}" data-mcl="${m}" ${adm&&!fut?'':'disabled'} title="${c?'마감됨 — 누르면 마감 해제':fut?'아직 오지 않은 달':'누르면 마감'}">${tL(`${+m.slice(5)}월 ${c?'마감됨':'마감'}`,`${c?'Closed':'Close'} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m.slice(5)-1]}`)}</button>`;}).join('')}</div>${adm?'':'<small class="msg">마감 · 해제는 관리자만 할 수 있습니다.</small>'}`;}
function budBulk(){const txt=$('bdBulk').value;if(!txt.trim())return;const P=mgPeriod('Y',MG.bd),[fy]=bdgFy(P.ms[0]),t=MG.bv==='act'?'a':'b',un=mgCfg().un,T=orgTree(),AC=accList();
  /* 이름 → 후보 목록. 후보가 하나일 때만 저장, 이름이 같은 조직 · 계정은 「상위>이름」 경로나 id · 코드로 구별(모호한 줄은 저장하지 않고 알림) */
  const oBy={},aBy={},put=(M,k,v)=>{k=String(k).replace(/\s/g,'');if(!k)return;const A=M[k]=M[k]||[];if(!A.includes(v))A.push(v);},path=o=>{const P=[];let x=o,g=0;while(x&&g++<50){P.unshift(String(x.nm).trim());x=x.par&&T.by[x.par];}return P;};
  T.L.forEach(o=>{put(oBy,o.nm,o.id);put(oBy,o.id,o.id);const P=path(o);for(let i=0;i<P.length-1;i++){put(oBy,P.slice(i).join('>'),o.id);put(oBy,P.slice(i).join('/'),o.id);}});
  AC.forEach(a=>{put(aBy,a.nm,a.id);put(aBy,a.id,a.id);if(a.cd)put(aBy,a.cd,a.id);});
  const one=(M,k)=>{const A=M[String(k).replace(/\s/g,'').replace(/[＞›»]/g,'>')]||[];return A.length===1?A[0]:A.length?null:undefined;};
  let n=0,skO=0,skC=0;const miss=new Set(),amb=new Set();txt.replace(/\r/g,'').split('\n').forEach(ln=>{const f=ln.split('\t');if(f.length<3)return;const uo=one(oBy,f[0]),ac=one(aBy,f[1]);const nums=f.slice(2,14),nn=nums.map(x=>x.replace(/[,\s원]/g,'')).filter(x=>x!=='');if(!nn.length||nn.some(x=>!isFinite(+x)))return;   // 머리글 · 빈 줄은 건너뜀
    if(uo===null){amb.add('조직 「'+f[0].trim()+'」');return;}if(ac===null){amb.add('계정 「'+f[1].trim()+'」');return;}
    if(!uo){miss.add('조직 「'+f[0].trim()+'」');return;}if(!ac){miss.add('계정 「'+f[1].trim()+'」');return;}
    nums.forEach((x,i)=>{const s=x.replace(/[,\s원]/g,'');if(s==='')return;const v=+s;if(!isFinite(v))return;const lk=budLock(T.by[uo],P.ms[i],t);if(lk){lk==='마감'?skC++:skO++;return;}bdgPut(uo,fy,t,ac,i,v*un);n++;});});
  budRender();$('bdMsg').textContent=`표 붙여넣기: ${n}칸 저장${skC?` · 마감한 달 ${skC}칸은 건너뜀(마감 해제 뒤 다시)`:''}${skO?` · 조직이 없는 달(개편 전 · 후) ${skO}칸은 건너뜀`:''}${miss.size?` · 찾지 못한 이름 ${miss.size}개: ${[...miss].slice(0,6).join(', ')}${miss.size>6?' 외':''}`:''}${amb.size?` · 이름이 같은 곳이 여럿이라 저장하지 않음 ${amb.size}개: ${[...amb].slice(0,6).join(', ')} — 「상위 조직>이름」(예: 영업본부>서울지점)이나 조직 id · 계정 코드로 입력해 주세요`:''}.`;if(n)$('bdBulk').value='';}
function budWire(){$('bdV').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MG.bv=b.dataset.v;budRender();});
  $('bdK').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;MG.bk=b.dataset.v;budRender();});
  $('bdB').addEventListener('change',e=>{MG.bb=e.target.value;budRender();});
  $('bdD').addEventListener('change',e=>{if(e.target.value){MG.bd=e.target.value+'-15';budRender();}});
  const step=dir=>{const k=MG.bv!=='var'?'Y':MG.bk==='YTD'?'M':MG.bk,P=mgPeriod(k,MG.bd);MG.bd=dir<0?P.pd:P.nd;budRender();};$('bdPv').onclick=()=>step(-1);$('bdNx').onclick=()=>step(1);
  $('bdOrg').addEventListener('change',e=>{MG.bu=e.target.value;budRender();});
  $('bdPrint').onclick=()=>trPrint('사업계획 대비 실적 '+$('bdLab').textContent,$('bdDoc').innerHTML,1);
  $('bdDoc').addEventListener('click',e=>{const r=e.target.closest('[data-bdu]');if(r){MG.bu=r.dataset.bdu;budRender();return;}const up=e.target.closest('[data-bdup]');if(up){e.preventDefault();MG.bu=up.dataset.bdup;budRender();return;}if(e.target.closest('[data-cfgo2]'))cfgOpen('mgt','cfgOrgBox');});
  $('bdTbl').addEventListener('change',e=>{const x=e.target;if(!x.dataset.acc||!budEd()||x.disabled)return;const P=mgPeriod('Y',MG.bd),[fy]=bdgFy(P.ms[0]),un=mgCfg().un;
    bdgPut(MG.bu,fy,MG.bv==='act'?'a':'b',x.dataset.acc,+x.dataset.c,x.value===''?null:+x.value*un);x.classList.toggle('has',x.value!=='');$('bdMsg').textContent='저장했습니다.';});
  $('bdTbl').addEventListener('paste',e=>{const x=e.target;if(x.tagName!=='INPUT'||x.dataset.r==null||!budEd())return;const txt=(e.clipboardData||window.clipboardData).getData('text');if(!/[\t\n]/.test(txt.trim()))return;e.preventDefault();
    const P=mgPeriod('Y',MG.bd),[fy]=bdgFy(P.ms[0]),un=mgCfg().un,t=MG.bv==='act'?'a':'b',G=txt.replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(r=>r.split('\t')),r0=+x.dataset.r,c0=+x.dataset.c;let n=0,sk=0,lk=0;
    G.forEach((row,i)=>row.forEach((cel,j)=>{const inp=$('bdTbl').querySelector(`input[data-r="${r0+i}"][data-c="${c0+j}"]`);if(!inp)return;const s=cel.replace(/[,\s원]/g,'');if(s==='')return;if(inp.disabled){lk++;return;}const v=+s;if(!isFinite(v)){sk++;return;}bdgPut(MG.bu,fy,t,inp.dataset.acc,+inp.dataset.c,v*un);n++;}));
    budRender();$('bdMsg').textContent=`붙여넣기: ${n}칸 저장${lk?` · 잠긴 달(마감 · 조직 없음) ${lk}칸은 건너뜀`:''}${sk?` · 숫자가 아닌 ${sk}칸은 건너뜀`:''}.`;});
  $('bdCl').addEventListener('click',e=>{const b=e.target.closest('[data-mcl]');if(!b||b.disabled||myRole()!=='A')return;const ym=b.dataset.mcl,c=mcl(ym);
    ask(c?`${ym} 마감을 해제합니다. 해제하면 그 달 실적을 다시 수정할 수 있고, 다시 마감할 때까지 목표 · 예산과 비교하지 않습니다.`:`${ym}을 마감합니다. 모든 조직의 그 달 실적이 잠기고, 목표 · 예산과 비교를 시작합니다(홈 알림 포함).`).then(ok=>{if(!ok)return;mclSet(ym,!c);budRender();$('bdMsg').textContent=`${ym} ${c?'마감 해제':'마감'}했습니다. 팀에 공유됩니다.`;});});
  $('bdBulkGo').onclick=budBulk;}
function budOpen(){if(!MG.bd)MG.bd=dstr(dnum(today().slice(0,8)+'01')-1).slice(0,8)+'15';budRender();}

/* ── 홈 「확인 필요」: 가장 최근 마감 달에 매출 목표 미달 · 비용 예산 초과 · 예산 없는 집행이 있는 조직(그달 운영 중인 맨 아래 조직, 현재 조직 기준) ── */
function mgBudAlerts(){if(!canRev()||!canPage('bud'))return [];const T=orgTree();if(!T.L.length)return [];const th=mgCfg().th,last=mclLast();if(!last)return [];
  const o=[];for(const u of T.L){if(!orgOn(u,last))continue;if((T.ch[u.id]||[]).some(c=>orgOn(c,last)))continue;const x=bdgSum(u.id,[last],T,'now');if(!x.any)continue;const r=bdgRate(x.tot.r.a,x.tot.r.bc),c=bdgRate(x.tot.c.a,x.tot.c.bc);
    if(r!=null&&r<=100-th)o.push({u,ym:last,k:'r',p:r-100,d:x.tot.r.a-x.tot.r.bc});if(c!=null&&c>=100+th)o.push({u,ym:last,k:'c',p:c-100,d:x.tot.c.a-x.tot.c.bc});if(x.nb>0)o.push({u,ym:last,k:'nb',p:null,d:x.nb,ac:x.nbA});}
  return o.sort((a,b)=>(b.k==='nb')-(a.k==='nb')||Math.abs(b.p||0)-Math.abs(a.p||0));}
const mgHasBud=()=>orgTree().L.length>0;
/* ── 설정 → 경영(재무): 알림 · 입력 단위 / 조직(개편) / 계정 ── */
function cfgMgtRender(){const el=$('cfgMgt');if(!el)return;const C=mgCfg();
  el.innerHTML=`<div class="fields"><label class="fld"><span>회계연도</span><input type="text" value="1월 ~ 12월(한국 기준)" disabled></label>
    <label class="fld fnum"><span>알림 기준(%) — 매출이 목표보다 · 비용 집행이 예산보다 이만큼 벗어나면</span><input type="number" id="mgTh" min="0" max="100" step="any" value="${C.th}"></label>
    <label class="fld"><span>목표 · 예산 · 실적 입력 단위</span><select id="mgUn">${[[1,'원'],[1000,'천 원'],[1e6,'백만 원']].map(x=>`<option value="${x[0]}"${x[0]===C.un?' selected':''}>${x[1]}</option>`).join('')}</select></label><label class="fld"><span>기준 통화</span><input type="text" value="원(KRW)" disabled></label></div>
    <div class="fields"><button class="btn pri" id="mgSave">저장</button><button class="btn" id="mgReset">기본값</button><span class="msg" id="mgMsg">경영 지표의 분기 · 연간과 사업계획 입력 12개월은 1월 ~ 12월입니다. 알림은 홈 「확인 필요 → 사업계획 미달 · 초과」(기획 항목) — 가장 최근 마감 달 기준.</span></div>`;
  cfgOrgRender();cfgAccRender();}
function cfgMgtClick(e){const id=e.target.id;if(id!=='mgSave'&&id!=='mgReset')return;if(!cfgAdm()){$('mgMsg').textContent='관리자만 저장할 수 있습니다.';return;}
  if(id==='mgReset'){stPut('stc','mgt',{v:{fy:1,th:10,un:1000}});cfgMgtRender();$('mgMsg').textContent='기본값(10% · 천 원)으로 되돌렸습니다.';return;}
  const th=+$('mgTh').value,un=+$('mgUn').value;if(!isFinite(th)||th<0||th>100){$('mgMsg').textContent='알림 기준은 0 ~ 100 사이 숫자로 입력해 주세요.';return;}
  stPut('stc','mgt',{v:{fy:1,th,un:[1,1000,1e6].includes(un)?un:1000}});$('mgMsg').textContent='저장했습니다. 팀에 공유됩니다.';}
/* 조직: 이름 · 종류 · 상위 · 순서 · 시작 월 — 변경하면 바로 저장. 없어지는 조직은 지우지 않고 「개편」(통합 · 분할 · 폐지)으로 끝냄 */
function cfgOrgRender(){const el=$('cfgOrg');if(!el)return;const real=orgReal().length>0,T=real?orgTree():{L:[],by:{},ch:{}},adm=cfgAdm(),dis=adm?'':'disabled';
  const opt=(o)=>{const bad=new Set(orgDesc(o.id,T));return `<option value="">(맨 위)</option>`+T.L.filter(x=>!bad.has(x.id)&&!x.to).map(x=>`<option value="${esc(x.id)}"${x.id===o.par?' selected':''}>${'　'.repeat(x.dp)}${esc(x.nm)}</option>`).join('')+(o.par&&T.by[o.par]&&T.by[o.par].to?`<option value="${esc(o.par)}" selected>${esc(T.by[o.par].nm)} (끝난 조직)</option>`:'');};
  const live=T.L.filter(o=>!o.to),cur=today().slice(0,7);
  const dl=Object.keys(DB.org||{}).filter(k=>DB.org[k]&&DB.org[k].del&&bdgHas(k));
  el.innerHTML=(real?`<div class="tscroll"><table class="slt cfgorg"><tr><th>조직 이름</th><th>종류</th><th>상위 조직</th><th>순서</th><th>시작 월</th><th>상태</th><th></th></tr>${T.L.map(o=>`<tr data-org="${esc(o.id)}" class="${o.to?'mgend':''}"><td class="l" style="padding-left:${6+o.dp*16}px"><input type="text" data-of="nm" value="${esc(o.nm)}" aria-label="조직 이름" ${dis}></td><td><input type="text" data-of="kd" list="orgKd" value="${esc(o.kd||'')}" aria-label="종류" ${dis}></td><td><select data-of="par" aria-label="상위 조직" ${dis}>${opt(o)}</select></td><td><input type="number" data-of="ord" value="${+o.ord||0}" aria-label="순서" ${dis}></td><td><input type="month" data-of="fr" value="${esc(o.fr||'')}" aria-label="시작 월(비우면 처음부터)" ${dis}></td><td class="l"><small>${orgStat(o,T)}</small></td><td>${o.to?`<button class="btn sm" data-oundo="${esc(o.id)}" ${dis}>개편 취소</button>`:`<button class="btn sm" data-ore="${esc(o.id)}" ${dis}>개편</button>`} <button class="btn sm" data-odel="${esc(o.id)}" ${dis}>삭제</button></td></tr>`).join('')}</table></div>`:'<p class="msg">등록한 조직이 없습니다. 지금 사업계획 화면에는 예시 조직이 보입니다(예시값 표시가 켜져 있을 때).</p>')
    +`<datalist id="orgKd">${ORGK.map(k=>`<option value="${k}">`).join('')}</datalist><div class="fields"><button class="btn pri" id="orgAdd" ${dis}>조직 추가</button>${real?'':`<button class="btn" id="orgSmp" ${dis}>예시 조직으로 시작</button>`}<span class="msg" id="orgMsg">단계는 자유입니다(본부 → 실 → 지점 · 부서처럼 「상위 조직」으로 연결). 종류는 보기용 이름이고 계산에는 사용하지 않습니다. 상위 조직의 금액은 자기 것 + 모든 하위 조직의 합계입니다. 조직 이름을 변경해도 기록은 그대로 이어집니다.</span></div>`
    +(real&&live.length?`<div class="form orgre" id="orgRe"><h4>조직 개편 <small class="msg">통합 · 분할 · 폐지 — 없어지는 조직은 지우지 않고 이것으로 끝냄(기록 보존)</small></h4>
      <div class="fields"><label class="fld"><span>대상 조직</span><select id="orgReU">${live.map(o=>`<option value="${esc(o.id)}">${'　'.repeat(o.dp)}${esc(o.nm)}</option>`).join('')}</select></label>
      <label class="fld"><span>방식</span><select id="orgReK"><option value="m">통합 — 다른 조직으로 합침</option><option value="s">분할 — 여러 조직으로 나눔(비율)</option><option value="x">폐지 — 승계 조직 없음</option></select></label>
      <label class="fld"><span>적용 시작 월(이 달부터 대상 조직이 없음)</span><input type="month" id="orgReM" value="${esc(mgYm(+cur.slice(0,4),+cur.slice(5,7)+1))}"></label></div>
      <div class="fields" id="orgReT"></div>
      <div class="orgrec"><label class="chk"><input type="checkbox" id="orgReC" checked><span>하위 조직도 옮기기(통합: 승계 조직 밑으로 · 분할 · 폐지: 한 단계 위로)</span></label><label class="chk"><input type="checkbox" id="orgReB" checked><span>적용 시작 월 이후 대상 조직에 넣어 둔 목표 · 예산을 <b id="orgReBl">승계 조직으로 옮겨 더하기</b></span></label></div>
      <div class="fields"><button class="btn pri" id="orgReGo" ${dis}>개편 적용</button><span class="msg" id="orgReMsg">적용 시작 월 전 달까지의 목표 · 예산 · 실적은 그 조직에 그대로 남습니다. 「사업계획 대비 실적」의 「현재 조직 기준」(기본)에서는 승계 조직 금액에 합쳐(분할은 비율대로) 전년 · 누계를 같은 조직으로 비교하고, 「당시 조직 기준」에서는 기록 그대로 봅니다. 잘못 처리했으면 표의 「개편 취소」.</span></div></div>`:'')
    +(dl.length?`<div class="form"><h4>삭제된 조직(금액 기록 있음)</h4><p class="msg">이전 버전에서 삭제한 조직이라도 금액 기록은 남아 있습니다. 복원한 뒤 「개편」으로 통합 · 폐지하면 금액이 이어집니다.</p>${dl.map(k=>`<div class="fields"><span>${esc(DB.org[k].nm||'(이름 없음)')} <small class="msg mono">${esc(k)}</small></span><button class="btn sm" data-orest="${esc(k)}" ${dis}>복원</button></div>`).join('')}</div>`:'');
  if($('orgReK'))orgReForm();}
function orgReForm(){const k=$('orgReK').value,T=orgTree(),u=$('orgReU').value,bad=new Set(orgDesc(u,T)),M=$('orgReM').value||'0000-00',cand=T.L.filter(o=>!bad.has(o.id)&&orgOn(o,M));
  const sel=(i,v)=>`<select class="orgReS" data-i="${i}"><option value="">(선택)</option>${cand.map(o=>`<option value="${esc(o.id)}"${o.id===v?' selected':''}>${'　'.repeat(o.dp)}${esc(o.nm)}</option>`).join('')}</select>`;
  $('orgReT').innerHTML=k==='x'?'<span class="msg">폐지: 승계 조직이 없습니다. 끝난 뒤에도 그 조직의 지난 금액은 「현재 조직 기준」에서 그 조직 줄(끝난 조직)로 남습니다.</span>':k==='m'?`<label class="fld"><span>승계 조직</span>${sel(0,'')}</label>`:[0,1,2,3].map(i=>`<div class="orgrep"><label class="fld"><span>승계 조직 ${i+1}</span>${sel(i,'')}</label><label class="fld fnum"><span>비율(%)</span><input type="number" class="orgReR" data-i="${i}" min="0" max="100" step="any" value="${i<2?50:''}"></label></div>`).join('')+'<span class="msg">비율 합계 100%. 지난 금액 · 옮기는 목표 · 예산을 이 비율로 나눕니다.</span>';
  $('orgReBl').textContent=k==='x'?'삭제':'승계 조직으로 옮겨 더하기(분할은 비율대로)';}
/* 3.30.4(S6-01) · 3.30.5(S7-01): 금액 x를 비율 rs로 나눈 원 단위 몫 — 합계가 반드시 x와 같게.
   비율은 합으로 나눠 정규화(합이 100%에서 허용 오차만큼 벗어나도 원금이 늘거나 줄지 않음) → 0 쪽으로 버림 → 남은 원을 소수 부분이 큰 순서(같으면 앞 순서)로 1원씩 */
function orgSplitAmt(x,rs){const tot=Math.round(+x||0),sg=tot<0?-1:1,ab=Math.abs(tot),sum=rs.reduce((a,b)=>a+(+b||0),0);if(!(sum>0))return rs.map(()=>0);
  const raw=rs.map(r=>ab*(+r||0)/sum),out=raw.map(v=>Math.floor(v+1e-9));let rem=ab-out.reduce((a,b)=>a+b,0);
  const ord=raw.map((v,j)=>[v-out[j],j]).sort((p,q)=>q[0]-p[0]||p[1]-q[1]);for(let j=0;rem>0&&ord.length;j=(j+1)%ord.length){out[ord[j][1]]++;rem--;}
  for(let j=ord.length-1;rem<0&&j>=0;j--)if(out[ord[j][1]]>0){out[ord[j][1]]--;rem++;}return out.map(v=>sg*v);}
function orgReApply(){if(!cfgAdm())return;const T=orgTree(),u=$('orgReU').value,o=T.by[u],k=$('orgReK').value,M=$('orgReM').value,msg=t=>{$('orgReMsg').textContent=t;};if(!o||!M){msg('대상 조직과 적용 시작 월을 선택하세요.');return;}
  if(o.fr&&M<=o.fr){msg('적용 시작 월은 대상 조직의 시작 월보다 뒤여야 합니다.');return;}const to=mgYm(+M.slice(0,4),+M.slice(5,7)-1);
  let nx=[];if(k==='m'){const v=document.querySelector('.orgReS[data-i="0"]').value;if(!v){msg('업무를 승계할 조직을 선택하세요.');return;}nx=[{id:v,r:1}];}
  if(k==='s'){const R=[...document.querySelectorAll('.orgReS')].map(s=>({id:s.value,r:+(document.querySelector(`.orgReR[data-i="${s.dataset.i}"]`).value||0)})).filter(x=>x.id&&x.r>0);
    if(R.length<2){msg('분할은 승계 조직을 둘 이상 선택하고 비율을 입력하세요.');return;}if(new Set(R.map(x=>x.id)).size!==R.length){msg('같은 조직을 두 번 선택했습니다.');return;}const s=R.reduce((a,b)=>a+b.r,0);if(Math.abs(s-100)>0.01+1e-9){msg(`비율 합계가 ${+s.toFixed(4)}%입니다. 100%가 되도록 맞춰 주세요.`);return;}nx=R.map(x=>({id:x.id,r:x.r/s}));}   // 3.30.5(S7-01): 허용 ±0.01%p(경계 포함) 안이면 합으로 나눠 저장 — 이어받기 비율의 합은 항상 1
  const bad=new Set(orgDesc(u,T));if(nx.some(x=>bad.has(x.id)||!orgOn(T.by[x.id],M))){msg('승계 조직은 대상 조직의 하위가 아니고, 적용 시작 월에 운영 중이어야 합니다.');return;}
  /* 적용 시작 월 이후 실적이 있으면 개편하지 않음(실적은 그달 조직에 있어야 함) */
  const after=fyAll(u).filter(fy=>fy>=+M.slice(0,4));for(const fy of after){const A=bdgGet(u,fy,'a');for(const a in A)if((A[a]||[]).some((x,i)=>x!=null&&mgYm(fy,1+i)>=M)){msg(`${M} 이후 이 조직에 실적(매출 실적 · 비용 집행)이 있습니다. 그 실적을 승계할 조직으로 옮기거나 삭제한 뒤 개편하세요.`);return;}}
  const kids=(T.ch[u]||[]).filter(c=>!c.to),mv=$('orgReC').checked,mb=$('orgReB').checked;
  ask(`「${o.nm}」을 ${M}부터 ${k==='m'?'「'+T.by[nx[0].id].nm+'」에 통합':k==='s'?nx.map(x=>T.by[x.id].nm+' '+Math.round(x.r*100)+'%').join(' · ')+'로 분할':'폐지'}합니다.${kids.length&&mv?` 하위 조직 ${kids.length}개를 ${k==='m'?'「'+T.by[nx[0].id].nm+'」 밑으로':'한 단계 위로'} 옮깁니다.`:''}${mb?(k==='x'?' 적용 시작 월 이후의 목표 · 예산은 삭제합니다.':' 적용 시작 월 이후의 목표 · 예산은 승계 조직으로 옮겨 더합니다.'):''}`).then(ok=>{if(!ok)return;
    if(mb)for(const fy of after){const B=bdgGet(u,fy,'b');for(const a in B)(B[a]||[]).forEach((x,i)=>{if(x==null||mgYm(fy,1+i)<M)return;if(k!=='x'){const sh=orgSplitAmt(x,nx.map(t=>t.r));nx.forEach((t,j)=>{const cur=bdgGet(t.id,fy,'b'),c0=cur[a]&&cur[a][i]!=null?+cur[a][i]:0;bdgPut(t.id,fy,'b',a,i,c0+sh[j]);});}bdgPut(u,fy,'b',a,i,null);});}
    if(mv)kids.forEach(c=>stPut('org',c.id,{par:k==='m'?nx[0].id:(o.par||'')}));
    stPut('org',u,{to,nx});cfgOrgRender();$('orgMsg').textContent=`「${o.nm}」 개편을 적용했습니다(${to}까지 운영).`;});}
const fyAll=uid=>{plnInit();const s=new Set();for(const k in DB.bdg){const p=k.split('|');if(p[0]===uid&&DB.bdg[k]&&!DB.bdg[k].del)s.add(+p[1]);}return [...s].sort();};
function cfgOrgClick(e){if(!cfgAdm())return;const t=e.target;
  if(t.id==='orgAdd'){const id='O'+Date.now().toString(36);stPut('org',id,{nm:'새 조직',kd:'',par:'',ord:orgReal().length});cfgOrgRender();setTimeout(()=>{const x=document.querySelector(`#cfgOrg tr[data-org="${id}"] input`);if(x){x.focus();x.select();}},30);return;}
  if(t.id==='orgSmp'){const map={};ORG_SMP.forEach((x,i)=>{map[x[0]]='O'+Date.now().toString(36)+i;});ORG_SMP.forEach((x,i)=>stPut('org',map[x[0]],{nm:x[1],kd:x[2],par:x[3]?map[x[3]]:'',ord:i}));cfgOrgRender();$('orgMsg').textContent='예시 조직 틀을 만들었습니다(금액은 없음). 이름 · 단계를 회사에 맞게 수정하세요.';return;}
  if(t.id==='orgReGo'){orgReApply();return;}
  const re=t.closest('[data-ore]');if(re){$('orgReU').value=re.dataset.ore;orgReForm();$('orgRe').scrollIntoView({block:'center'});return;}
  const un=t.closest('[data-oundo]');if(un){const id=un.dataset.oundo,T=orgTree();ask(`「${orgNm(id,T)}」의 개편(${orgStat(T.by[id],T).replace(/<[^>]+>/g,'')})을 취소하고 다시 운영 중으로 둡니다. 개편 때 옮긴 하위 조직 · 목표 · 예산은 자동으로 되돌리지 않습니다.`).then(ok=>{if(!ok)return;stPut('org',id,{to:'',nx:[]});cfgOrgRender();});return;}
  const rs=t.closest('[data-orest]');if(rs){const id=rs.dataset.orest,r=DB.org[id]||{},T=orgTree();stPut('org',id,{nm:r.nm||'복원한 조직 '+id,kd:r.kd||'',par:r.par&&T.by[r.par]?r.par:'',ord:+r.ord||0});cfgOrgRender();$('orgMsg').textContent='조직을 복원했습니다. 없어진 조직이면 「개편」으로 통합 · 폐지하세요.';return;}
  const d=t.closest('[data-odel]');if(d){const id=d.dataset.odel,T=orgTree(),o=T.by[id];
    if(bdgHas(id)){$('orgMsg').textContent=`「${o.nm}」에는 목표 · 예산 · 실적 기록이 있어 삭제할 수 없습니다. 없어진 조직이면 「개편」에서 통합 · 분할 · 폐지로 끝내 주세요(기록이 이어집니다).`;return;}
    if(T.L.some(x=>(x.nx||[]).some(n=>n.id===id))){$('orgMsg').textContent=`「${o.nm}」은 다른 조직이 개편될 때 승계한 조직이라 삭제할 수 없습니다.`;return;}
    const k=(T.ch[id]||[]).length;ask(`「${o.nm}」 조직을 삭제합니다(금액 기록 없음).${k?` 하위 조직 ${k}개는 한 단계 위로 옮겨집니다.`:''}`).then(ok=>{if(!ok)return;(T.ch[id]||[]).forEach(c=>stPut('org',c.id,{par:o.par&&T.by[o.par]?o.par:''}));
      srvNeed('org',id);DB.org[id]=Object.assign({},DB.org[id],{del:1,u:Date.now(),by:DB.ui.me||undefined});dirty();cfgOrgRender();});}}
function cfgOrgChange(e){if(!cfgAdm())return;const t=e.target;if(t.id==='orgReK'||t.id==='orgReU'||t.id==='orgReM'){orgReForm();return;}const tr=t.closest('[data-org]');if(!tr||!t.dataset.of)return;const f=t.dataset.of;let v=t.value;if(f==='nm'){v=v.trim();if(!v){$('orgMsg').textContent='이름을 비울 수 없습니다.';cfgOrgRender();return;}}if(f==='ord')v=+v||0;
  if(f==='fr'&&v&&bdgHas(tr.dataset.org)&&(()=>{const id=tr.dataset.org;return fyAll(id).some(fy=>{const o=[bdgGet(id,fy,'b'),bdgGet(id,fy,'a')];return o.some(A=>Object.keys(A).some(a=>(A[a]||[]).some((x,i)=>x!=null&&mgYm(fy,1+i)<v)));});})()){$('orgMsg').textContent='시작 월 앞에 금액 기록이 있어 그 시작 월로 변경할 수 없습니다.';cfgOrgRender();return;}
  stPut('org',tr.dataset.org,{[f]:v});if(f==='par'||f==='ord'||f==='fr')cfgOrgRender();$('orgMsg').textContent='저장했습니다.';}
/* 계정: 구분(매출 · 비용) · 이름 · 코드 */
function cfgAccRender(){const el=$('cfgAcc');if(!el)return;const A=accList(),adm=cfgAdm();
  el.innerHTML=`<div class="tscroll"><table class="slt cfgacc"><tr><th>구분</th><th>계정 이름</th><th>코드(회계 계정 번호 등)</th><th></th></tr>${A.map((a,i)=>`<tr data-acc="${i}"><td><select data-af="k" aria-label="구분" ${adm?'':'disabled'}><option value="r"${a.k==='r'?' selected':''}>매출</option><option value="c"${a.k==='c'?' selected':''}>비용</option></select></td><td class="l"><input type="text" data-af="nm" value="${esc(a.nm)}" aria-label="계정 이름" ${adm?'':'disabled'}></td><td><input type="text" data-af="cd" value="${esc(a.cd||'')}" aria-label="코드" ${adm?'':'disabled'}></td><td><button class="btn sm" data-adel="${i}" ${adm?'':'disabled'}>삭제</button></td></tr>`).join('')}</table></div>
    <div class="fields"><button class="btn" id="accAdd" ${adm?'':'disabled'}>계정 추가</button><button class="btn" id="accReset" ${adm?'':'disabled'}>기본 계정으로</button><span class="msg" id="accMsg">계정 이름이나 코드가 회계 자료와 같으면 「표 붙여넣기」로 바로 채워집니다. 계정을 지워도 입력한 금액은 남지만 화면에서는 제외됩니다.</span></div>`;}
function accSave(A){stPut('stc','acct',{v:A});cfgAccRender();}
function cfgAccClick(e){if(!cfgAdm())return;const t=e.target,A=JSON.parse(JSON.stringify(accList()));
  if(t.id==='accAdd'){A.push({id:'A'+Date.now().toString(36),nm:'새 계정',k:'c'});accSave(A);return;}
  if(t.id==='accReset'){ask('계정 목록을 기본 계정으로 되돌립니다. 기본에 없는 계정의 금액은 화면에서 제외됩니다.').then(ok=>{if(ok){stPut('stc','acct',{v:ACC0});cfgAccRender();}});return;}
  const d=t.closest('[data-adel]');if(d){A.splice(+d.dataset.adel,1);if(!A.length){$('accMsg').textContent='계정이 하나는 있어야 합니다.';return;}accSave(A);}}
function cfgAccChange(e){if(!cfgAdm())return;const t=e.target,tr=t.closest('[data-acc]');if(!tr||!t.dataset.af)return;const A=JSON.parse(JSON.stringify(accList())),i=+tr.dataset.acc,f=t.dataset.af;let v=f==='k'?t.value:t.value.trim();if(f==='nm'&&!v){cfgAccRender();return;}A[i][f]=v;if(f==='cd'&&!v)delete A[i].cd;accSave(A);$('accMsg').textContent='저장했습니다.';}
function mgtWire(){kpiWire();budWire();$('cfgMgt').addEventListener('click',cfgMgtClick);$('cfgOrg').addEventListener('click',cfgOrgClick);$('cfgOrg').addEventListener('change',cfgOrgChange);$('cfgAcc').addEventListener('click',cfgAccClick);$('cfgAcc').addEventListener('change',cfgAccChange);}

/* ── 3.83.0 D4 인원 요약(홈 · 경영 지표) — 서버 hr/hc(인사 조회 2 이상 · 볼 수 있는 범위). 1분 동안 다시 묻지 않음, 권한이 없으면 표시하지 않음 ── */
const HC={d:null,at:0,busy:null,no:0,who:'',errAt:0};
/* W540-18: 사용자가 바뀌면 비움 · 권한 없음(403 · 404)만 조회 끔 · 일시 오류는 1분 뒤 다시 · 오류 때 지난 숫자는 「기준 시각」과 함께 */
function hcLoad(){const me=(GS&&GS.me&&GS.me.id)||'';if(HC.who!==me){HC.d=null;HC.at=0;HC.no=0;HC.errAt=0;HC.who=me;}
  if(HC.no||!(typeof lgSrv==='function'&&lgSrv()))return Promise.resolve(false);if(HC.d&&Date.now()-HC.at<60e3)return Promise.resolve(false);if(HC.errAt&&Date.now()-HC.errAt<60e3)return Promise.resolve(false);if(HC.busy)return HC.busy;
  HC.busy=gApi('GET','hr/hc').then(r=>{if(r&&r.ok){const ch=JSON.stringify(r.rows)!==JSON.stringify(HC.d&&HC.d.rows)||!!HC.errAt;HC.d=r;HC.at=Date.now();HC.errAt=0;return ch;}if(r&&(r.status===403||r.status===404)){HC.no=1;HC.d=null;return true;}HC.errAt=Date.now();return false;}).catch(()=>{HC.errAt=Date.now();return false;}).finally(()=>{HC.busy=null;});return HC.busy;}
function hcTot(){const R=(HC.d&&HC.d.rows)||[],T={on:0,leave:0,pre:0,reg:0,con:0,fc:0,cc:0,pool:0,jy:0,oy:0,ex:0};R.forEach(r=>{for(const k in T)T[k]+=r[k]||0;});return T;}
function hcRate(T){const base=T.on+T.leave+T.oy;return base?T.oy/base*100:null;}   // 올해 퇴직 ÷ (지금 재직 · 휴직 + 올해 퇴직)
function hcKpiSec(M){if(!HC.d)return '';const R=HC.d.rows||[],T=hcTot(),rt=hcRate(T),n=T.on+T.leave,ask=M&&M.ask&&n?M.ask/n:null;
  const k=(t,v,u,d)=>`<div class="srk"><div class="t">${t}</div><div class="v">${v}${u?`<small>${u}</small>`:''}</div><div class="d">${d||'&nbsp;'}</div></div>`;
  return `<section class="hcsec"><h2>인원 요약 <small>${esc(HC.d.today)} 기준 · ${new Date(HC.at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})} 집계 · 볼 수 있는 조직만${HC.errAt?' · <span class="apwarn">최신 집계를 불러오지 못해 지난 숫자입니다</span>':''}</small></h2>
    <div class="srks">${k('재직',num(T.on),'명',`휴직 ${num(T.leave)} · 입사 예정 ${num(T.pre)}`)}${k('정규 · 계약',`${num(T.reg)} · ${num(T.con)}`,'명',T.pool?`시연 승무원 ${num(T.pool)}명 포함`:'')}${k('운항 · 객실 승무원',`${num(T.fc)} · ${num(T.cc)}`,'명','')}${k('올해 입사 · 퇴직',`${num(T.jy)} · ${num(T.oy)}`,'명',rt!=null?`퇴직률 ${rt.toFixed(1)}%`:'')}${k('계약 만료 90일',num(T.ex),'명','만료된 항목 포함')}${ask!=null?k('1인당 ASK',mgN(ask/1e3,1),'천 석·km',`이 기간 ASK ÷ 재직 · 휴직 ${num(n)}명`):''}</div>
    <div class="srscr"><table class="srt pay hctbl"><thead><tr><th>본부</th><th>재직</th><th>휴직</th><th>입사 예정</th><th>정규</th><th>계약</th><th>운항</th><th>객실</th><th>올해 입사</th><th>올해 퇴직</th></tr></thead><tbody>${R.map(r=>`<tr><td class="l">${esc(r.hq||'(본부 없음)')}</td><td>${num(r.on)}</td><td>${num(r.leave)}</td><td>${num(r.pre)}</td><td>${num(r.reg)}</td><td>${num(r.con)}</td><td>${num(r.fc)}</td><td>${num(r.cc)}</td><td>${num(r.jy)}</td><td>${num(r.oy)}</td></tr>`).join('')}<tr class="tot"><td class="l"><b>합계</b></td><td>${num(T.on)}</td><td>${num(T.leave)}</td><td>${num(T.pre)}</td><td>${num(T.reg)}</td><td>${num(T.con)}</td><td>${num(T.fc)}</td><td>${num(T.cc)}</td><td>${num(T.jy)}</td><td>${num(T.oy)}</td></tr></tbody></table></div>
    <p class="msg">퇴직률 = 올해 퇴직 ÷ (지금 재직 · 휴직 + 올해 퇴직). 부서별 상세 · 입퇴사 추이는 E-HR → 인사 관리 → 인원 현황.</p></section>`;}
