/* ── 3.99.0 D8 v2 자동 보고서 — 월간 영업 실적 보고(IBCS 표기)
   설계: 설계_SkyDesk_Works_영업정보시스템_v2_2026-12-17.md 5절
   표기: 전년(PY) 회색 · 실적(AC) 진한 색 · 계획(PL) 테두리, 차이는 초록(좋음) · 빨강(나쁨), 맨 위 한 줄 결론, 칸 순서 PY · AC · PL · ΔPY · ΔPL
   결론 · 해설은 규칙으로 자동 작성(같은 숫자면 같은 문장). 담당자 해설은 달마다 저장 */
const SRPT={m:null,typ:'mon'};
const srpEok=v=>{const x=v/1e8;return (Math.abs(x)>=100?Math.round(x).toLocaleString():x.toFixed(1))+'억원';};
const srpSg=(v,f)=>{const t=f(Math.abs(v));return (/^0(\.0+)?(%|억원)?$/.test(t)?'±':v>0?'+':v<0?'−':'±')+t;};
const srpPct=(a,b)=>b?(a/b-1)*100:NaN;
const srpPf=v=>isFinite(v)?srpSg(v,x=>x.toFixed(1))+'%':'–';
const srpPp=v=>isFinite(v)?srpSg(v,x=>x.toFixed(1))+'%p':'–';
/* 받침 있는지 → 조사(이/가, 은/는, 으로/로) */
const srpJ=(w,a,b)=>{const c=String(w).trim().slice(-1).charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const j=(c-0xAC00)%28;if(a==='으로')return j&&j!==8?'으로':'로';return j?a:b;}return /[13678]$|[lmn]$/i.test(String(w))?a:b;};
const srpYm=m=>`${sisYr(m)}년 ${sisMo(m)}월`;
/* 지표(IBCS 표의 줄): 키 · 이름 · 단위 · 좋은 방향(1 = 클수록 좋음) */
const SRPK=[['pax','탑승객','명',1],['ask','공급 좌석 km(ASK)','백만',1],['rpk','유상 여객 km(RPK)','백만',1],['lf','탑승률(L/F)','%',1],['rev','여객매출','억원',1],['yld','Yield(원/RPK)','원',1],['rask','RASK(원/ASK)','원',1],['ar','평균 운임(A/R)','원',1]];
const srpV=(x,k)=>!x?NaN:k==='lf'?(x.ask>0?x.rpk/x.ask*100:NaN):k==='rev'?x.fare+x.yq:k==='yld'?(x.rpk>0?(x.fare+x.yq)/x.rpk:NaN):k==='rask'?(x.ask>0?(x.fare+x.yq)/x.ask:NaN):k==='ar'?(x.pax>0?(x.fare+x.yq)/x.pax:NaN):x[k];
const srpF=(k,v)=>!isFinite(v)?'–':k==='lf'?v.toFixed(1)+'%':k==='rev'?(v/1e8).toLocaleString(undefined,{maximumFractionDigits:1}):k==='ask'||k==='rpk'?(v/1e6).toLocaleString(undefined,{maximumFractionDigits:1}):k==='yld'||k==='rask'?v.toFixed(1):Math.round(v).toLocaleString();
/* 자료 모으기: 이 달 · 올해 누계, 전년 · 계획, 지역 · 노선 · 채널 · 여행사 · 12개월 */
function srpData(m){const D=SIS.d,F0=Object.assign({},SIS.f,{rts:[],dir:'',sale:'',grp:'',pos:'',ag:''}),T=()=>'T',y0=(sisYr(m)-SIS_Y0)*12;
  const ag=(a,b)=>sisAgg(F0,T,a,b).T||SISACC(),pl=(a,b)=>sisYr(a)>=2024?(sisPlanK(F0,T,a,b).T||null):null;
  const R={m,AC:ag(m,m),PY:m>=12?ag(m-12,m-12):null,PL:pl(m,m),YAC:ag(y0,m),YPY:m>=12?ag(y0-12,m-12):null,YPL:pl(y0,m)};
  const by=(fn,a,b)=>sisAgg(F0,(t,i)=>fn(t,i,D),a,b);
  R.rg=by(SISBY.reg[1],m,m);R.rgP=m>=12?by(SISBY.reg[1],m-12,m-12):{};R.rgPL=sisYr(m)>=2024?sisPlanK(F0,(t,i)=>SISBY.reg[1](t,i,D),m,m):{};
  R.rt=by(SISBY.rt[1],m,m);R.rtP=m>=12?by(SISBY.rt[1],m-12,m-12):{};
  R.tr=[];for(let k=m-11;k<=m;k++)R.tr.push({m:k,AC:ag(k,k),PY:k>=12?ag(k-12,k-12):null,PL:pl(k,k)});
  const sale=(a,b)=>sisAgg(F0,(t,i)=>SIS_CH[D.C.c[i]][2],a,b,true);R.ch=sale(m,m);R.chP=m>=12?sale(m-12,m-12):{};
  R.agA=sisAgAgg(F0,m,m);R.agP=m>=12?sisAgAgg(F0,m-12,m-12):{};
  return R;}
/* 매출 차이 다리: 물량(RPK) · 구성(지역 구성) · 운임(지역 안 Yield) */
function srpBridge(R){const AC=R.AC,PY=R.PY;if(!PY)return null;const rv=x=>x?x.fare+x.yq:0,yP=PY.rpk>0?rv(PY)/PY.rpk:0;
  let atPY=0;for(const r in R.rg){const a=R.rg[r],p=R.rgP[r],y=p&&p.rpk>0?rv(p)/p.rpk:(a.rpk>0?rv(a)/a.rpk:0);atPY+=a.rpk*y;}
  const vol=(AC.rpk-PY.rpk)*yP,mix=atPY-AC.rpk*yP,price=rv(AC)-atPY;return {py:rv(PY),vol,mix,price,ac:rv(AC)};}
/* 결론 · 해설 문장 */
function srpStory(R){const rv=x=>x?x.fare+x.yq:0,AC=R.AC,PY=R.PY,PL=R.PL,B=srpBridge(R),S=[],ym=srpYm(R.m);
  const d=PY?rv(AC)-rv(PY):NaN,dp=PY?srpPct(rv(AC),rv(PY)):NaN,pp=PL?srpPct(rv(AC),rv(PL)):NaN;
  let head=`${ym} 여객매출 ${srpEok(rv(AC))}`;if(PY)head+=`, 전년 대비 ${srpPf(dp)}(${srpSg(d,srpEok)})`;if(PL)head+=` · 계획 대비 ${srpPf(pp)}`;head+='.';
  if(B&&isFinite(d)&&Math.abs(d)>0){S.push(`${d>=0?'증가':'감소'}분 ${srpEok(Math.abs(d))} 가운데 물량 효과 ${srpSg(B.vol,srpEok)} · 운임 효과 ${srpSg(B.price,srpEok)} · 지역 구성 효과 ${srpSg(B.mix,srpEok)}.`);}
  if(PY){const L=Object.keys(R.rg).map(r=>({r,d:rv(R.rg[r])-rv(R.rgP[r]),a:R.rg[r],p:R.rgP[r]})).sort((x,y)=>y.d-x.d),up=L[0],dn=L[L.length-1];
    const why=x=>{if(!x.p||!x.p.pax)return '신규 운항';const py=srpPct(x.a.pax,x.p.pax),pr=srpPct(x.a.pax>0?rv(x.a)/x.a.pax:0,x.p.pax>0?rv(x.p)/x.p.pax:0);return Math.abs(pr)>Math.abs(py)?(pr>=0?'운임 상승':'운임 하락'):(py>=0?'탑승객 증가':'탑승객 감소');};
    if(up&&up.d>0&&dn&&dn.d<0)S.push(`${up.r}${srpJ(up.r,'이','가')} 증가를 이끌었고(${srpSg(up.d,srpEok)}, ${why(up)}) ${dn.r}${srpJ(dn.r,'은','는')} ${why(dn)}${srpJ(why(dn),'으로','로')} ${srpSg(dn.d,srpEok)}.`);
    else if(up&&up.d>0)S.push(`모든 지역이 늘었고 ${up.r}${srpJ(up.r,'이','가')} 가장 크게 늘었습니다(${srpSg(up.d,srpEok)}).`);
    else if(dn)S.push(`모든 지역이 줄었고 ${dn.r}${srpJ(dn.r,'이','가')} 가장 크게 줄었습니다(${srpSg(dn.d,srpEok)}).`);}
  const C=[],lf=srpV(AC,'lf');
  if(PY){C.push(`공급(ASK)은 전년 대비 ${srpPf(srpPct(AC.ask,PY.ask))}, 수요(RPK)는 ${srpPf(srpPct(AC.rpk,PY.rpk))}로 탑승률은 ${lf.toFixed(1)}%(${srpPp(lf-srpV(PY,'lf'))})입니다.`);
    C.push(`Yield는 ${srpV(AC,'yld').toFixed(1)}원으로 ${srpPf(srpPct(srpV(AC,'yld'),srpV(PY,'yld')))}, 평균 운임은 ${Math.round(srpV(AC,'ar')).toLocaleString()}원(${srpPf(srpPct(srpV(AC,'ar'),srpV(PY,'ar')))})입니다.`);
    const rt=Object.keys(R.rt).map(k=>({k,d:rv(R.rt[k])-rv(R.rtP[k])})).sort((x,y)=>y.d-x.d),u=rt.slice(0,2).filter(x=>x.d>0),w=rt.slice(-2).reverse().filter(x=>x.d<0);
    if(u.length||w.length)C.push(`${u.length?`매출 증가가 큰 노선은 ${u.map(x=>`${x.k}(${srpSg(x.d,srpEok)})`).join(' · ')}`:''}${u.length&&w.length?', ':''}${w.length?`감소가 큰 노선은 ${w.map(x=>`${x.k}(${srpSg(x.d,srpEok)})`).join(' · ')}`:''}입니다.`);
    const sh=(o,g)=>{const t=Object.values(o).reduce((s,x)=>s+rv(x),0)||1;return Object.keys(o).filter(k=>g(k)).reduce((s,k)=>s+rv(o[k]),0)/t*100;},dA=sh(R.ch,k=>k.startsWith('직판')),dP=sh(R.chP,k=>k.startsWith('직판')),oA=sh(R.ch,k=>k.endsWith('online')),oP=sh(R.chP,k=>k.endsWith('online'));
    C.push(`직판 비중 ${dA.toFixed(1)}%(${srpPp(dA-dP)}), 온라인 비중 ${oA.toFixed(1)}%(${srpPp(oA-oP)}).`);
    const ag=Object.keys(R.agA).sort((x,y)=>rv(R.agA[y])-rv(R.agA[x]))[0];if(ag!=null){const tA=Object.values(R.agA).reduce((s,x)=>s+rv(x),0)||1;C.push(`여행사 판매 1위는 ${SIS_AG[ag][0]}(간판 매출의 ${(rv(R.agA[ag])/tA*100).toFixed(1)}%, 전년 대비 ${srpPf(srpPct(rv(R.agA[ag]),rv(R.agP[ag])))})입니다.`);}}
  if(R.YPL){const ya=rv(R.YAC),yp=rv(R.YPL);C.push(`${sisYr(R.m)}년 누계 여객매출 ${srpEok(ya)}, 계획 달성률 ${(ya/yp*100).toFixed(1)}%${R.YPY?` · 전년 누계 대비 ${srpPf(srpPct(ya,rv(R.YPY)))}`:''}.`);}
  return {head,sub:S,com:C};}
/* IBCS 표 머리 표시: PY 회색 칸 · AC 검은 칸 · PL 테두리 칸 */
const srpMk=t=>`<i class="srmk ${t}"></i>`;
/* 차이 막대(칸 안): 비율 ±(lim)%를 칸 폭에 */
function srpDbar(v,lim,pp){if(!isFinite(v))return '<td class="srd">–</td>';const w=Math.min(50,Math.abs(v)/lim*50);return `<td class="srd"><span class="srdb"><i class="${v>=0?'up':'dn'}" style="${v>=0?'left:50%':'right:50%'};width:${w.toFixed(1)}%"></i></span><b class="${v>=0?'up':'dn'}">${pp?srpPp(v):srpPf(v)}</b></td>`;}
function srpKpiTbl(R,ytd){const AC=ytd?R.YAC:R.AC,PY=ytd?R.YPY:R.PY,PL=ytd?R.YPL:R.PL;
  return `<table class="srt"><thead><tr><th class="l">${ytd?`${sisYr(R.m)}년 누계(1 ~ ${sisMo(R.m)}월)`:srpYm(R.m)}</th><th>${srpMk('py')}PY<small>전년</small></th><th>${srpMk('ac')}AC<small>실적</small></th><th>${srpMk('pl')}PL<small>계획</small></th><th>ΔPY</th><th>ΔPL</th></tr></thead><tbody>
  ${SRPK.map(([k,n,u])=>{const a=srpV(AC,k),p=srpV(PY,k),l=srpV(PL,k),pp=k==='lf';return `<tr><td class="l">${n}<small>${u}</small></td><td class="py">${srpF(k,p)}</td><td class="ac">${srpF(k,a)}</td><td class="pl">${PL?srpF(k,l):'–'}</td>${srpDbar(pp?a-p:srpPct(a,p),pp?5:20,pp)}${PL?srpDbar(pp?a-l:srpPct(a,l),pp?5:20,pp):'<td class="srd">–</td>'}</tr>`;}).join('')}</tbody></table>`;}
/* 차트: 12개월 매출(AC 진한 막대 · PY 회색 막대 뒤 · PL 테두리) + ΔPY 막대 */
function srpTrendSvg(R){const rv=x=>x?x.fare+x.yq:0,T=R.tr,W=720,H=250,L=8,Rm=8,top=26,ih=130,dh=50,gap=26,bw=(W-L-Rm)/T.length,mx=Math.max(...T.map(t=>Math.max(rv(t.AC),rv(t.PY),rv(t.PL))))||1;
  const dl=T.map(t=>t.PY?srpPct(rv(t.AC),rv(t.PY)):NaN),dm=Math.max(10,...dl.filter(isFinite).map(Math.abs));let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="월별 여객매출 실적 · 전년 · 계획">`;
  const y0=top+ih;s+=`<line x1="${L}" x2="${W-Rm}" y1="${y0}" y2="${y0}" class="srax"/>`;
  T.forEach((t,i)=>{const x=L+i*bw,cw=bw*.5,h=v=>v/mx*ih;
    if(t.PY){const hp=h(rv(t.PY));s+=`<rect x="${x+bw*.18}" y="${y0-hp}" width="${cw}" height="${hp}" class="srpy"/>`;}
    const ha=h(rv(t.AC));s+=`<rect x="${x+bw*.3}" y="${y0-ha}" width="${cw}" height="${ha}" class="srac"/>`;
    if(t.PL){const hl=h(rv(t.PL));s+=`<line x1="${x+bw*.22}" x2="${x+bw*.88}" y1="${y0-hl}" y2="${y0-hl}" class="srplh"/>`;}
    s+=`<text x="${x+bw*.55}" y="${y0-ha-5}" class="srv">${(rv(t.AC)/1e8).toFixed(0)}</text><text x="${x+bw*.55}" y="${y0+15}" class="srx">${String(sisYr(t.m)).slice(2)}.${pad(sisMo(t.m))}</text>`;
    const d=dl[i],yb=y0+gap+dh/2;if(isFinite(d)){const hh=Math.abs(d)/dm*(dh/2);s+=`<rect x="${x+bw*.3}" y="${d>=0?yb-hh:yb}" width="${cw}" height="${Math.max(1,hh)}" class="${d>=0?'srup':'srdn'}"/><text x="${x+bw*.55}" y="${d>=0?yb-hh-3:yb+hh+11}" class="srv sm">${srpSg(d,x=>x.toFixed(0))}%</text>`;}});
  s+=`<line x1="${L}" x2="${W-Rm}" y1="${y0+gap+dh/2}" y2="${y0+gap+dh/2}" class="srax"/><text x="${L}" y="14" class="srlg">여객매출(억원) · ${srpMk2('ac')} AC ${srpMk2('py')} PY ${srpMk2('pl')} PL · 아래 ΔPY%</text></svg>`;return s;}
const srpMk2=t=>t==='ac'?'■':t==='py'?'■':'—';
/* 매출 차이 다리(워터폴) */
function srpBridgeSvg(B){if(!B)return '<p class="msg">전년 자료가 없어 차이 다리를 그릴 수 없습니다.</p>';const st=[['PY 전년',B.py,'t'],['물량',B.vol,'d'],['운임',B.price,'d'],['지역 구성',B.mix,'d'],['AC 실적',B.ac,'t']],W=720,H=250,L=8,top=26,ih=170,bw=(W-L*2)/st.length;
  let run=0;const pts=st.map(([n,v,t])=>{if(t==='t'){run=v;return {n,v,t,a:v,b:v};}const a=run;run+=v;return {n,v,t,a,b:run};});
  const hi=Math.max(...pts.map(p=>Math.max(p.a,p.b))),lo=Math.min(...pts.map(p=>Math.min(p.a,p.b))),span=Math.max(hi-lo,hi*.02),base=lo-span*1.2,sc=v=>top+ih-(v-base)/(hi-base||1)*ih,yB=top+ih;   /* 차이가 잘 보이게 아래를 잘라 냄(축 끊김 표시) */
  let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="여객매출 차이 다리: 전년에서 물량 · 운임 · 지역 구성 효과를 거쳐 실적">`;
  pts.forEach((p,i)=>{const x=L+i*bw+bw*.22,w=bw*.56;let y1,y2,cls;if(p.t==='t'){y1=sc(p.v);y2=yB;cls=i?'srac':'srpy';}else{y1=sc(Math.max(p.a,p.b));y2=sc(Math.min(p.a,p.b));cls=p.v>=0?'srup':'srdn';}
    s+=`<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(1.5,y2-y1)}" class="${cls}"/>`;
    if(i<pts.length-1){const yn=sc(p.b);s+=`<line x1="${x+w}" x2="${x+bw}" y1="${yn}" y2="${yn}" class="srcn"/>`;}
    s+=`<text x="${x+w/2}" y="${y1-5}" class="srv">${p.t==='t'?(p.v/1e8).toLocaleString(undefined,{maximumFractionDigits:0}):srpSg(p.v,v=>(v/1e8).toFixed(1))}</text><text x="${x+w/2}" y="${yB+16}" class="srx">${p.n}</text>`;});
  s+=`<line x1="${L}" x2="${W-L}" y1="${yB}" y2="${yB}" class="srax"/><path d="M${L+bw*.18} ${yB-9}l8 -4M${L+bw*.18} ${yB-4}l8 -4" class="srbrk"/>`;
  return s+`<text x="${L}" y="14" class="srlg">여객매출 차이(억원) — 전년 → 실적 · 막대 아래쪽은 잘라 냄</text></svg>`;}
/* 지역 표 + ΔPY% 막대 */
function srpRegTbl(R){const rv=x=>x?x.fare+x.yq:0,K=Object.keys(R.rg).sort((a,b)=>rv(R.rg[b])-rv(R.rg[a])),tot=rv(R.AC)||1;
  return `<table class="srt"><thead><tr><th class="l">지역</th><th>${srpMk('py')}PY</th><th>${srpMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>${srpMk('pl')}ΔPL</th><th>비중</th><th>L/F</th><th>ΔL/F</th><th>Yield Δ</th></tr></thead><tbody>
  ${K.map(r=>{const a=R.rg[r],p=R.rgP[r],l=R.rgPL[r];return `<tr><td class="l">${esc(r)}</td><td class="py">${srpF('rev',rv(p)||NaN)}</td><td class="ac">${srpF('rev',rv(a))}</td>${srpDbar(srpPct(rv(a),rv(p)),30)}${srpDbar(l?srpPct(rv(a),rv(l)):NaN,30)}<td>${(rv(a)/tot*100).toFixed(1)}%</td><td>${srpF('lf',srpV(a,'lf'))}</td>${srpDbar(srpV(a,'lf')-srpV(p,'lf'),8,1)}<td class="${srpV(a,'yld')>=srpV(p,'yld')?'up':'dn'}">${srpPf(srpPct(srpV(a,'yld'),srpV(p,'yld')))}</td></tr>`;}).join('')}</tbody></table>`;}
function srpRtTbl(R){const rv=x=>x?x.fare+x.yq:0,L=Object.keys(R.rt).filter(k=>R.rtP[k]).map(k=>({k,d:rv(R.rt[k])-rv(R.rtP[k]),a:R.rt[k],p:R.rtP[k]})).sort((x,y)=>y.d-x.d),row=x=>`<tr><td class="l">${esc(x.k)} <small>${esc(SIS.d.reg[x.k]||'')}</small></td><td class="ac">${srpF('rev',rv(x.a))}</td><td class="${x.d>=0?'up':'dn'}">${srpSg(x.d/1e8,v=>v.toFixed(1))}</td><td>${srpPf(srpPct(rv(x.a),rv(x.p)))}</td><td>${srpF('lf',srpV(x.a,'lf'))}</td></tr>`;
  const h=`<thead><tr><th class="l">노선</th><th>${srpMk('ac')}AC<small>억원</small></th><th>ΔPY<small>억원</small></th><th>ΔPY%</th><th>L/F</th></tr></thead>`;
  return `<div class="srg2"><div><h5>매출 증가 상위 5</h5><table class="srt">${h}<tbody>${L.slice(0,5).map(row).join('')}</tbody></table></div><div><h5>매출 감소 상위 5</h5><table class="srt">${h}<tbody>${L.slice(-5).reverse().map(row).join('')}</tbody></table></div></div>`;}
function srpAgTbl(R){const rv=x=>x?x.fare+x.yq:0,tA=Object.values(R.agA).reduce((s,x)=>s+rv(x),0)||1,K=Object.keys(R.agA).sort((x,y)=>rv(R.agA[y])-rv(R.agA[x])).slice(0,8);
  return `<table class="srt"><thead><tr><th class="l">여행사(가상)</th><th>유형</th><th>${srpMk('ac')}AC<small>억원</small></th><th>점유율</th><th>ΔPY</th></tr></thead><tbody>${K.map(j=>`<tr><td class="l">${esc(SIS_AG[j][0])}</td><td>${SIS_AGT[SIS_AG[j][1]]}</td><td class="ac">${srpF('rev',rv(R.agA[j]))}</td><td>${(rv(R.agA[j])/tA*100).toFixed(1)}%</td>${srpDbar(srpPct(rv(R.agA[j]),rv(R.agP[j])),30)}</tr>`).join('')}</tbody></table>`;}
/* 보고서 전체(화면 · 인쇄 같은 HTML) */
function srpHtml(R){const st=srpStory(R),F=SIS.f,sc=[F.reg,F.haul].filter(Boolean).join(' · ')||'전체 노선',note=((DB.sisNote||{})[sisYm(R.m)]||'').trim(),today=new Date().toISOString().slice(0,10);
  return `<article class="srep2" id="srpDoc">
  <header class="srh"><div><h3>월간 영업 실적 보고</h3><p>${srpYm(R.m)} · 범위 ${esc(sc)} · 운항월 기준 · 비교 전년(PY) · 계획(PL)</p></div><p class="srmeta">만든 날 ${today}<br>시연용 가상 자료</p></header>
  <section class="srmsg"><h4>${esc(st.head)}</h4>${st.sub.map(x=>`<p>${esc(x)}</p>`).join('')}</section>
  <div class="srg2"><section><h5>핵심 지표 — 이번 달</h5>${srpKpiTbl(R,0)}</section><section><h5>핵심 지표 — 올해 누계</h5>${srpKpiTbl(R,1)}</section></div>
  <div class="srg2"><section><h5>최근 12개월 여객매출</h5>${srpTrendSvg(R)}</section><section><h5>여객매출 차이 다리</h5>${srpBridgeSvg(srpBridge(R))}<p class="srfn">물량 = RPK 변화 × 전년 Yield · 지역 구성 = 지역 비중 변화 · 운임 = 지역 안 Yield 변화</p></section></div>
  <section><h5>지역별 실적</h5>${srpRegTbl(R)}</section>
  <section><h5>노선 — 전년 대비 매출 변화</h5>${srpRtTbl(R)}</section>
  <div class="srg2"><section><h5>판매 — 여행사 상위 8(간판)</h5>${srpAgTbl(R)}</section><section><h5>해설</h5><div class="srcom">${st.com.map(x=>`<p>${esc(x)}</p>`).join('')}${note?`<p class="srnote"><b>담당자 해설</b> ${esc(note).replace(/\n/g,'<br>')}</p>`:''}</div></section></div>
  <footer class="srf">표기: ${srpMk('py')}PY 전년 · ${srpMk('ac')}AC 실적 · ${srpMk('pl')}PL 계획 · 차이 막대 <span class="up">초록 좋음</span> · <span class="dn">빨강 나쁨</span>(IBCS 표기) · Yield · RASK는 여객매출(운임 + 유류할증료) 기준 · SkyDesk Works</footer></article>`;}
function sisRpt(){const v=$('sisV');if(SRPT.m==null)SRPT.m=SIS_N-1;const m=SRPT.m,L=[];for(let k=SIS_N-1;k>=SIS_N-6;k--)L.push(k);
  let R;try{R=srpData(m);}catch(e){v.innerHTML='<p class="msg ngc">보고서를 만들지 못했습니다: '+esc(e.message||e)+'</p>';console.error(e);return;}
  const note=(DB.sisNote||{})[sisYm(m)]||'';
  v.innerHTML=`<div class="scard srbar"><div class="sfr"><span class="lb">보고서</span>${sisChip('srpt','mon','월간 영업 실적 보고',true)}<span class="msg">지역 · 노선, 채널 · 여행사, 계획 대비, 연간 리뷰는 다음 판에 추가됩니다.</span></div>
   <div class="sfr"><span class="lb">보고 월</span>${L.map(k=>sisChip('srpm',k,srpYm(k),k===m)).join('')}<input type="month" id="srpMon" min="${sisYm(12)}" max="${sisYm(SIS_N-1)}" value="${sisYm(m)}"></div>
   <div class="sfr"><button class="btn pri" data-srpa="prn">인쇄 · PDF 저장</button><button class="btn" data-srpa="csv">핵심 지표 CSV</button><span class="msg">위 「지역 · 거리」 조건을 고르면 그 범위의 보고서가 됩니다. 달이 끝나 자료가 들어오면 그 달 보고서가 자동으로 생깁니다.</span></div></div>
  ${srpHtml(R)}
  <div class="scard"><h4>담당자 해설 <small>(이 달 보고서에 함께 실림 · 저장됨)</small></h4><textarea id="srpNote" rows="3" placeholder="예: 유럽 하계 증편 효과, 일본 노선은 엔화 약세로 운임 경쟁 심화 — 12월 특가로 대응 예정">${esc(note)}</textarea></div>`;}
const SRP_CSS=`body{font-family:'IBM Plex Sans KR',sans-serif;color:#0f172a;margin:0}@page{size:A4 landscape;margin:10mm}`;
function srpPrint(){const d=$('srpDoc');if(!d)return;const w=window.open('','_blank');if(!w)return noticeMsg('새 창을 열 수 없습니다(팝업 차단을 풀어 주세요).',1);
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n').split('\n').filter(l=>/\.sr|srep2|srmk|srsvg/.test(l)).join('\n');
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>월간 영업 실적 보고 ${sisYm(SRPT.m)}</title><style>${SRP_CSS}${css}</style></head><body>${d.outerHTML}<script>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();}
function srpCsv(){const R=srpData(SRPT.m),rows=[];[['이번 달',R.AC,R.PY,R.PL],['올해 누계',R.YAC,R.YPY,R.YPL]].forEach(([g,a,p,l])=>SRPK.forEach(([k,n,u])=>rows.push([g,n,u,srpF(k,srpV(p,k)),srpF(k,srpV(a,k)),l?srpF(k,srpV(l,k)):''])));
  admCSV(`월간영업실적_${sisYm(SRPT.m)}.csv`,['구분','지표','단위','PY(전년)','AC(실적)','PL(계획)'],rows,true);}
document.addEventListener('click',e=>{const b=e.target.closest('#pSis button');if(!b)return;const d=b.dataset;
  if(d.srpm!=null){SRPT.m=+d.srpm;sisRender();}else if(d.srpa==='prn')srpPrint();else if(d.srpa==='csv')srpCsv();});
document.addEventListener('change',e=>{if(e.target.id==='srpMon'){const x=/^(\d{4})-(\d{2})$/.exec(e.target.value||'');if(!x)return;const m=(+x[1]-SIS_Y0)*12+ +x[2]-1;if(m>=12&&m<SIS_N){SRPT.m=m;sisRender();}}});
let srpNt=0;document.addEventListener('input',e=>{if(e.target.id!=='srpNote')return;clearTimeout(srpNt);const v=e.target.value,ym=sisYm(SRPT.m);srpNt=setTimeout(()=>{const N=DB.sisNote||(DB.sisNote={});if(v.trim())N[ym]=v;else delete N[ym];dirty();const doc=$('srpDoc');if(doc&&SIS.d){const R=srpData(SRPT.m),t=document.createElement('div');t.innerHTML=srpHtml(R);doc.replaceWith(t.firstElementChild);}},600);});
