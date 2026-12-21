/* ── 3.99.0 D8 v2 자동 보고서 — 월간 영업 실적 보고(IBCS 표기)
   설계: 설계_SkyDesk_Works_영업정보시스템_v2_2026-12-17.md 5절
   표기: 전년(PY) 회색 · 실적(AC) 진한 색 · 계획(PL) 테두리, 차이는 초록(좋음) · 빨강(나쁨), 맨 위 한 줄 결론, 칸 순서 PY · AC · PL · ΔPY · ΔPL
   결론 · 해설은 규칙으로 자동 작성(같은 숫자면 같은 문장). 코멘트는 보고서별로 저장 */
const SRPT={m:null,typ:'mon'};
const sarEok=v=>{const x=v/1e8;return (Math.abs(x)>=100?Math.round(x).toLocaleString():x.toFixed(1))+'억원';};
const sarSg=(v,f)=>{const t=f(Math.abs(v));return (/^0(\.0+)?(%|억원)?$/.test(t)?'±':v>0?'+':v<0?'−':'±')+t;};
const sarPct=(a,b)=>b?(a/b-1)*100:NaN;
const sarPf=v=>isFinite(v)?sarSg(v,x=>x.toFixed(1))+'%':'–';
const sarPp=v=>isFinite(v)?sarSg(v,x=>x.toFixed(1))+'%p':'–';
/* 받침 있는지 → 조사(이/가, 은/는, 으로/로) */
const sarJ=(w,a,b)=>{const c=String(w).trim().slice(-1).charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const j=(c-0xAC00)%28;if(a==='으로')return j&&j!==8?'으로':'로';return j?a:b;}return /[13678]$|[lmn]$/i.test(String(w))?a:b;};
const sarYm=m=>`${sisYr(m)}년 ${sisMo(m)}월`;
/* 지표(IBCS 표의 줄): 키 · 이름 · 단위 · 좋은 방향(1 = 클수록 좋음) */
const SRPK=[['pax','탑승객','명',1],['ask','공급 좌석 km(ASK)','백만',1],['rpk','유상 여객 km(RPK)','백만',1],['lf','탑승률(L/F)','%',1],['rev','여객매출','억원',1],['yld','Yield(원/RPK)','원',1],['rask','RASK(원/ASK)','원',1],['ar','평균 운임(A/R)','원',1]];
const sarV=(x,k)=>!x?NaN:k==='lf'?(x.ask>0?x.rpk/x.ask*100:NaN):k==='rev'?x.fare+x.yq:k==='yld'?(x.rpk>0?(x.fare+x.yq)/x.rpk:NaN):k==='rask'?(x.ask>0?(x.fare+x.yq)/x.ask:NaN):k==='ar'?(x.pax>0?(x.fare+x.yq)/x.pax:NaN):x[k];
const sarF=(k,v)=>!isFinite(v)?'–':k==='lf'?v.toFixed(1)+'%':k==='rev'?(v/1e8).toLocaleString(undefined,{maximumFractionDigits:1}):k==='ask'||k==='rpk'?(v/1e6).toLocaleString(undefined,{maximumFractionDigits:1}):k==='yld'||k==='rask'?v.toFixed(1):Math.round(v).toLocaleString();
/* 자료 모으기: 이 달 · 올해 누계, 전년 · 계획, 지역 · 노선 · 채널 · 여행사 · 12개월 */
function sarData(m){const D=SIS.d,F0=Object.assign({},SIS.f,{rts:[],dir:'',sale:'',grp:'',pos:'',ag:''}),T=()=>'T',y0=(sisYr(m)-SIS_Y0)*12;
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
function sarBridge(R){const AC=R.AC,PY=R.PY;if(!PY)return null;const rv=x=>x?x.fare+x.yq:0,yP=PY.rpk>0?rv(PY)/PY.rpk:0;
  let atPY=0;for(const r in R.rg){const a=R.rg[r],p=R.rgP[r],y=p&&p.rpk>0?rv(p)/p.rpk:(a.rpk>0?rv(a)/a.rpk:0);atPY+=a.rpk*y;}
  const vol=(AC.rpk-PY.rpk)*yP,mix=atPY-AC.rpk*yP,price=rv(AC)-atPY;return {py:rv(PY),vol,mix,price,ac:rv(AC)};}
/* 결론 · 해설 문장 */
function sarStory(R){const rv=x=>x?x.fare+x.yq:0,AC=R.AC,PY=R.PY,PL=R.PL,B=sarBridge(R),S=[],ym=sarYm(R.m);
  const d=PY?rv(AC)-rv(PY):NaN,dp=PY?sarPct(rv(AC),rv(PY)):NaN,pp=PL?sarPct(rv(AC),rv(PL)):NaN;
  let head=`${ym} 여객매출 ${sarEok(rv(AC))}`;if(PY)head+=`, 전년 대비 ${sarPf(dp)}(${sarSg(d,sarEok)})`;if(PL)head+=` · 계획 대비 ${sarPf(pp)}`;head+='.';
  if(B&&isFinite(d)&&Math.abs(d)>0){S.push(`${d>=0?'증가':'감소'}분 ${sarEok(Math.abs(d))} 가운데 물량 효과 ${sarSg(B.vol,sarEok)} · 운임 효과 ${sarSg(B.price,sarEok)} · 지역 구성 효과 ${sarSg(B.mix,sarEok)}.`);}
  if(PY){const L=Object.keys(R.rg).map(r=>({r,d:rv(R.rg[r])-rv(R.rgP[r]),a:R.rg[r],p:R.rgP[r]})).sort((x,y)=>y.d-x.d),up=L[0],dn=L[L.length-1];
    const why=x=>{if(!x.p||!x.p.pax)return '신규 운항';const py=sarPct(x.a.pax,x.p.pax),pr=sarPct(x.a.pax>0?rv(x.a)/x.a.pax:0,x.p.pax>0?rv(x.p)/x.p.pax:0);return Math.abs(pr)>Math.abs(py)?(pr>=0?'운임 상승':'운임 하락'):(py>=0?'탑승객 증가':'탑승객 감소');};
    if(up&&up.d>0&&dn&&dn.d<0)S.push(`${up.r}${sarJ(up.r,'이','가')} 증가를 이끌었고(${sarSg(up.d,sarEok)}, ${why(up)}) ${dn.r}${sarJ(dn.r,'은','는')} ${why(dn)}${sarJ(why(dn),'으로','로')} ${sarSg(dn.d,sarEok)}.`);
    else if(up&&up.d>0)S.push(`모든 지역이 늘었고 ${up.r}${sarJ(up.r,'이','가')} 가장 크게 늘었습니다(${sarSg(up.d,sarEok)}).`);
    else if(dn)S.push(`모든 지역이 줄었고 ${dn.r}${sarJ(dn.r,'이','가')} 가장 크게 줄었습니다(${sarSg(dn.d,sarEok)}).`);}
  const C=[],lf=sarV(AC,'lf');
  if(PY){C.push(`공급(ASK)은 전년 대비 ${sarPf(sarPct(AC.ask,PY.ask))}, 수요(RPK)는 ${sarPf(sarPct(AC.rpk,PY.rpk))}로 탑승률은 ${lf.toFixed(1)}%(${sarPp(lf-sarV(PY,'lf'))})입니다.`);
    C.push(`Yield는 ${sarV(AC,'yld').toFixed(1)}원으로 ${sarPf(sarPct(sarV(AC,'yld'),sarV(PY,'yld')))}, 평균 운임은 ${Math.round(sarV(AC,'ar')).toLocaleString()}원(${sarPf(sarPct(sarV(AC,'ar'),sarV(PY,'ar')))})입니다.`);
    const rt=Object.keys(R.rt).map(k=>({k,d:rv(R.rt[k])-rv(R.rtP[k])})).sort((x,y)=>y.d-x.d),u=rt.slice(0,2).filter(x=>x.d>0),w=rt.slice(-2).reverse().filter(x=>x.d<0);
    if(u.length||w.length)C.push(`${u.length?`매출 증가가 큰 노선은 ${u.map(x=>`${x.k}(${sarSg(x.d,sarEok)})`).join(' · ')}`:''}${u.length&&w.length?', ':''}${w.length?`감소가 큰 노선은 ${w.map(x=>`${x.k}(${sarSg(x.d,sarEok)})`).join(' · ')}`:''}입니다.`);
    const sh=(o,g)=>{const t=Object.values(o).reduce((s,x)=>s+rv(x),0)||1;return Object.keys(o).filter(k=>g(k)).reduce((s,k)=>s+rv(o[k]),0)/t*100;},dA=sh(R.ch,k=>k.startsWith('직판')),dP=sh(R.chP,k=>k.startsWith('직판')),oA=sh(R.ch,k=>k.endsWith('online')),oP=sh(R.chP,k=>k.endsWith('online'));
    C.push(`직판 비중 ${dA.toFixed(1)}%(${sarPp(dA-dP)}), 온라인 비중 ${oA.toFixed(1)}%(${sarPp(oA-oP)}).`);
    const ag=Object.keys(R.agA).sort((x,y)=>rv(R.agA[y])-rv(R.agA[x]))[0];if(ag!=null){const tA=Object.values(R.agA).reduce((s,x)=>s+rv(x),0)||1;C.push(`여행사 판매 1위는 ${SIS_AG[ag][0]}(간판 매출의 ${(rv(R.agA[ag])/tA*100).toFixed(1)}%, 전년 대비 ${sarPf(sarPct(rv(R.agA[ag]),rv(R.agP[ag])))})입니다.`);}}
  if(R.YPL){const ya=rv(R.YAC),yp=rv(R.YPL);C.push(`${sisYr(R.m)}년 누계 여객매출 ${sarEok(ya)}, 계획 달성률 ${(ya/yp*100).toFixed(1)}%${R.YPY?` · 전년 누계 대비 ${sarPf(sarPct(ya,rv(R.YPY)))}`:''}.`);}
  return {head,sub:S,com:C};}
/* IBCS 표 머리 표시: PY 회색 칸 · AC 검은 칸 · PL 테두리 칸 */
const sarMk=t=>`<i class="srmk ${t}"></i>`;
/* 차이 막대(칸 안): 비율 ±(lim)%를 칸 폭에 */
function sarDbar(v,lim,pp){if(!isFinite(v))return '<td class="srd">–</td>';const w=Math.min(50,Math.abs(v)/lim*50);return `<td class="srd"><span class="srdb"><i class="${v>=0?'up':'dn'}" style="${v>=0?'left:50%':'right:50%'};width:${w.toFixed(1)}%"></i></span><b class="${v>=0?'up':'dn'}">${pp?sarPp(v):sarPf(v)}</b></td>`;}
function sarKpiTbl(R,ytd){const AC=ytd?R.YAC:R.AC,PY=ytd?R.YPY:R.PY,PL=ytd?R.YPL:R.PL;
  return `<table class="srt"><thead><tr><th class="l">${ytd?`${sisYr(R.m)}년 누계(1 ~ ${sisMo(R.m)}월)`:sarYm(R.m)}</th><th>${sarMk('py')}PY<small>전년</small></th><th>${sarMk('ac')}AC<small>실적</small></th><th>${sarMk('pl')}PL<small>계획</small></th><th>ΔPY</th><th>ΔPL</th></tr></thead><tbody>
  ${SRPK.map(([k,n,u])=>{const a=sarV(AC,k),p=sarV(PY,k),l=sarV(PL,k),pp=k==='lf';return `<tr><td class="l">${n}<small>${u}</small></td><td class="py">${sarF(k,p)}</td><td class="ac">${sarF(k,a)}</td><td class="pl">${PL?sarF(k,l):'–'}</td>${sarDbar(pp?a-p:sarPct(a,p),pp?5:20,pp)}${PL?sarDbar(pp?a-l:sarPct(a,l),pp?5:20,pp):'<td class="srd">–</td>'}</tr>`;}).join('')}</tbody></table>`;}
/* 차트: 12개월 매출(AC 진한 막대 · PY 회색 막대 뒤 · PL 테두리) + ΔPY 막대 */
function sarTrendSvg(R){const rv=x=>x?x.fare+x.yq:0,T=R.tr,W=720,H=250,L=8,Rm=8,top=26,ih=130,dh=50,gap=26,bw=(W-L-Rm)/T.length,mx=Math.max(...T.map(t=>Math.max(rv(t.AC),rv(t.PY),rv(t.PL))))||1;
  const dl=T.map(t=>t.PY?sarPct(rv(t.AC),rv(t.PY)):NaN),dm=Math.max(10,...dl.filter(isFinite).map(Math.abs));let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="월별 여객매출 실적 · 전년 · 계획">`;
  const y0=top+ih;s+=`<line x1="${L}" x2="${W-Rm}" y1="${y0}" y2="${y0}" class="srax"/>`;
  T.forEach((t,i)=>{const x=L+i*bw,cw=bw*.5,h=v=>v/mx*ih;
    if(t.PY){const hp=h(rv(t.PY));s+=`<rect x="${x+bw*.18}" y="${y0-hp}" width="${cw}" height="${hp}" class="srpy"/>`;}
    const ha=h(rv(t.AC));s+=`<rect x="${x+bw*.3}" y="${y0-ha}" width="${cw}" height="${ha}" class="srac"/>`;
    if(t.PL){const hl=h(rv(t.PL));s+=`<line x1="${x+bw*.22}" x2="${x+bw*.88}" y1="${y0-hl}" y2="${y0-hl}" class="srplh"/>`;}
    s+=`<text x="${x+bw*.55}" y="${y0-ha-5}" class="srv">${(rv(t.AC)/1e8).toFixed(0)}</text><text x="${x+bw*.55}" y="${y0+15}" class="srx">${String(sisYr(t.m)).slice(2)}.${pad(sisMo(t.m))}</text>`;
    const d=dl[i],yb=y0+gap+dh/2;if(isFinite(d)){const hh=Math.abs(d)/dm*(dh/2);s+=`<rect x="${x+bw*.3}" y="${d>=0?yb-hh:yb}" width="${cw}" height="${Math.max(1,hh)}" class="${d>=0?'srup':'srdn'}"/><text x="${x+bw*.55}" y="${d>=0?yb-hh-3:yb+hh+11}" class="srv sm">${sarSg(d,x=>x.toFixed(0))}%</text>`;}});
  s+=`<line x1="${L}" x2="${W-Rm}" y1="${y0+gap+dh/2}" y2="${y0+gap+dh/2}" class="srax"/><text x="${L}" y="14" class="srlg">여객매출(억원) · ${sarMk2('ac')} AC ${sarMk2('py')} PY ${sarMk2('pl')} PL · 아래 ΔPY%</text></svg>`;return s;}
const sarMk2=t=>t==='ac'?'■':t==='py'?'■':'—';
/* 매출 차이 다리(워터폴) */
function sarBridgeSvg(B){if(!B)return '<p class="msg">전년 자료가 없어 차이 다리를 그릴 수 없습니다.</p>';const st=[['PY 전년',B.py,'t'],['물량',B.vol,'d'],['운임',B.price,'d'],['지역 구성',B.mix,'d'],['AC 실적',B.ac,'t']],W=720,H=250,L=8,top=46,ih=158,bw=(W-L*2)/st.length;
  let run=0;const pts=st.map(([n,v,t])=>{if(t==='t'){run=v;return {n,v,t,a:v,b:v};}const a=run;run+=v;return {n,v,t,a,b:run};});
  const hi=Math.max(...pts.map(p=>Math.max(p.a,p.b))),lo=Math.min(...pts.map(p=>Math.min(p.a,p.b))),span=Math.max(hi-lo,hi*.02),base=lo-span*1.2,sc=v=>top+ih-(v-base)/(hi-base||1)*ih,yB=top+ih;   /* 차이가 잘 보이게 아래를 잘라 냄(축 끊김 표시) */
  let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="여객매출 차이 다리: 전년에서 물량 · 운임 · 지역 구성 효과를 거쳐 실적">`;
  pts.forEach((p,i)=>{const x=L+i*bw+bw*.22,w=bw*.56;let y1,y2,cls;if(p.t==='t'){y1=sc(p.v);y2=yB;cls=i?'srac':'srpy';}else{y1=sc(Math.max(p.a,p.b));y2=sc(Math.min(p.a,p.b));cls=p.v>=0?'srup':'srdn';}
    s+=`<rect x="${x}" y="${y1}" width="${w}" height="${Math.max(1.5,y2-y1)}" class="${cls}"/>`;
    if(i<pts.length-1){const yn=sc(p.b);s+=`<line x1="${x+w}" x2="${x+bw}" y1="${yn}" y2="${yn}" class="srcn"/>`;}
    s+=`<text x="${x+w/2}" y="${y1-5}" class="srv">${p.t==='t'?(p.v/1e8).toLocaleString(undefined,{maximumFractionDigits:0}):sarSg(p.v,v=>(v/1e8).toFixed(1))}</text><text x="${x+w/2}" y="${yB+16}" class="srx">${p.n}</text>`;});
  s+=`<line x1="${L}" x2="${W-L}" y1="${yB}" y2="${yB}" class="srax"/><path d="M${L+bw*.18} ${yB-9}l8 -4M${L+bw*.18} ${yB-4}l8 -4" class="srbrk"/>`;
  return s+`<text x="${L}" y="14" class="srlg">여객매출 차이(억원) — 전년 → 실적 · 막대 아래쪽은 잘라 냄</text></svg>`;}
/* 지역 표 + ΔPY% 막대 */
function sarRegTbl(R){const rv=x=>x?x.fare+x.yq:0,K=Object.keys(R.rg).sort((a,b)=>rv(R.rg[b])-rv(R.rg[a])),tot=rv(R.AC)||1;
  return `<table class="srt"><thead><tr><th class="l">지역</th><th>${sarMk('py')}PY</th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>${sarMk('pl')}ΔPL</th><th>비중</th><th>L/F</th><th>ΔL/F</th><th>Yield Δ</th></tr></thead><tbody>
  ${K.map(r=>{const a=R.rg[r],p=R.rgP[r],l=R.rgPL[r];return `<tr><td class="l">${esc(r)}</td><td class="py">${sarF('rev',rv(p)||NaN)}</td><td class="ac">${sarF('rev',rv(a))}</td>${sarDbar(sarPct(rv(a),rv(p)),30)}${sarDbar(l?sarPct(rv(a),rv(l)):NaN,30)}<td>${(rv(a)/tot*100).toFixed(1)}%</td><td>${sarF('lf',sarV(a,'lf'))}</td>${sarDbar(sarV(a,'lf')-sarV(p,'lf'),8,1)}<td class="${sarV(a,'yld')>=sarV(p,'yld')?'up':'dn'}">${sarPf(sarPct(sarV(a,'yld'),sarV(p,'yld')))}</td></tr>`;}).join('')}</tbody></table>`;}
function sarRtTbl(R){const rv=x=>x?x.fare+x.yq:0,L=Object.keys(R.rt).filter(k=>R.rtP[k]).map(k=>({k,d:rv(R.rt[k])-rv(R.rtP[k]),a:R.rt[k],p:R.rtP[k]})).sort((x,y)=>y.d-x.d),row=x=>`<tr><td class="l">${esc(x.k)} <small>${esc(SIS.d.reg[x.k]||'')}</small></td><td class="ac">${sarF('rev',rv(x.a))}</td><td class="${x.d>=0?'up':'dn'}">${sarSg(x.d/1e8,v=>v.toFixed(1))}</td><td>${sarPf(sarPct(rv(x.a),rv(x.p)))}</td><td>${sarF('lf',sarV(x.a,'lf'))}</td></tr>`;
  const h=`<thead><tr><th class="l">노선</th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY<small>억원</small></th><th>ΔPY%</th><th>L/F</th></tr></thead>`;
  return `<div class="srg2"><div><h5>매출 증가 상위 5</h5><table class="srt">${h}<tbody>${L.slice(0,5).map(row).join('')}</tbody></table></div><div><h5>매출 감소 상위 5</h5><table class="srt">${h}<tbody>${L.slice(-5).reverse().map(row).join('')}</tbody></table></div></div>`;}
function sarAgTbl(R){const rv=x=>x?x.fare+x.yq:0,tA=Object.values(R.agA).reduce((s,x)=>s+rv(x),0)||1,K=Object.keys(R.agA).sort((x,y)=>rv(R.agA[y])-rv(R.agA[x])).slice(0,8);
  return `<table class="srt"><thead><tr><th class="l">여행사(가상)</th><th>유형</th><th>${sarMk('ac')}AC<small>억원</small></th><th>점유율</th><th>ΔPY</th></tr></thead><tbody>${K.map(j=>`<tr><td class="l">${esc(SIS_AG[j][0])}</td><td>${SIS_AGT[SIS_AG[j][1]]}</td><td class="ac">${sarF('rev',rv(R.agA[j]))}</td><td>${(rv(R.agA[j])/tA*100).toFixed(1)}%</td>${sarDbar(sarPct(rv(R.agA[j]),rv(R.agP[j])),30)}</tr>`).join('')}</tbody></table>`;}
/* 보고서 전체(화면 · 인쇄 같은 HTML) */
function sarHtml(R){const st=sarStory(R),F=SIS.f,sc=[F.reg,F.haul].filter(Boolean).join(' · ')||'전체 노선',note=((DB.sisNote||{})[sarNk()]||'').trim(),today=new Date().toISOString().slice(0,10);
  return `<article class="srep2" id="sarDoc">
  <header class="srh"><div><h3>월간 영업 실적 보고</h3><p>${sarYm(R.m)} · 범위 ${esc(sc)} · 운항월 기준 · 비교 전년(PY) · 계획(PL)</p></div><p class="srmeta">만든 날 ${today}<br>시연용 가상 자료</p></header>
  <section class="srmsg"><h4>${esc(st.head)}</h4>${st.sub.map(x=>`<p>${esc(x)}</p>`).join('')}</section>
  <div class="srg2"><section><h5>핵심 지표 — 이번 달</h5>${sarKpiTbl(R,0)}</section><section><h5>핵심 지표 — 올해 누계</h5>${sarKpiTbl(R,1)}</section></div>
  <div class="srg2"><section><h5>최근 12개월 여객매출</h5>${sarTrendSvg(R)}</section><section><h5>여객매출 차이 다리</h5>${sarBridgeSvg(sarBridge(R))}<p class="srfn">물량 = RPK 변화 × 전년 Yield · 지역 구성 = 지역 비중 변화 · 운임 = 지역 안 Yield 변화</p></section></div>
  <section><h5>지역별 실적</h5>${sarRegTbl(R)}</section>
  <section><h5>노선 — 전년 대비 매출 변화</h5>${sarRtTbl(R)}</section>
  <div class="srg2"><section><h5>판매 — 여행사 상위 8(간판)</h5>${sarAgTbl(R)}</section><section><h5>해설</h5><div class="srcom">${st.com.map(x=>`<p>${esc(x)}</p>`).join('')}${note?`<p class="srnote"><b>코멘트</b> ${esc(note).replace(/\n/g,'<br>')}</p>`:''}</div></section></div>
  <footer class="srf">표기: ${sarMk('py')}PY 전년 · ${sarMk('ac')}AC 실적 · ${sarMk('pl')}PL 계획 · 차이 막대 <span class="up">초록 좋음</span> · <span class="dn">빨강 나쁨</span>(IBCS 표기) · Yield · RASK는 여객매출(운임 + 유류할증료) 기준 · SkyDesk Works</footer></article>`;}
const SRP_CSS=`body{font-family:'IBM Plex Sans KR',sans-serif;color:#0f172a;margin:0}@page{size:A4 landscape;margin:10mm}`;
function sarPrint(){const nm=(SRP_T.find(x=>x[0]===SRPT.typ)||SRP_T[0])[1],d=$('sarDoc');if(!d)return;const w=window.open('','_blank');if(!w)return noticeMsg('새 창을 열 수 없습니다(팝업 차단을 풀어 주세요).',1);
  const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n').split('\n').filter(l=>/\.sr|srep2|srmk|srsvg/.test(l)).join('\n');
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${nm} ${SRPT.typ==='yr'?sisYr(SRPT.m):sisYm(SRPT.m)}</title><style>${SRP_CSS}${css}</style></head><body>${d.outerHTML}<script>setTimeout(()=>print(),300)<\/script></body></html>`);w.document.close();}
function sarCsv(){const R=sarData(SRPT.m),rows=[];[['이번 달',R.AC,R.PY,R.PL],['올해 누계',R.YAC,R.YPY,R.YPL]].forEach(([g,a,p,l])=>SRPK.forEach(([k,n,u])=>rows.push([g,n,u,sarF(k,sarV(p,k)),sarF(k,sarV(a,k)),l?sarF(k,sarV(l,k)):''])));
  admCSV(`월간영업실적_${sisYm(SRPT.m)}.csv`,['구분','지표','단위','PY(전년)','AC(실적)','PL(계획)'],rows,true);}
document.addEventListener('change',e=>{if(e.target.id==='sarMon'){const x=/^(\d{4})-(\d{2})$/.exec(e.target.value||'');if(!x)return;const m=(+x[1]-SIS_Y0)*12+ +x[2]-1;if(m>=12&&m<SIS_N){SRPT.m=m;sisRender();}}});
/* W541-07: 입력한 보고서(월 · 종류 · 지역 · 거리)의 키를 입력 순간에 잡아 둠 — 0.6초 안에 다른 보고서로 옮겨도 그 보고서에 저장, 옮기기 전 대기분은 바로 저장 */
let sarNt=0,sarNp=null;const sarNoteSave=()=>{clearTimeout(sarNt);const P=sarNp;sarNp=null;if(!P)return;const N=DB.sisNote||(DB.sisNote={});if(P.v.trim())N[P.k]=P.v;else delete N[P.k];dirty();if(P.k===sarNk()){const doc=$('sarDoc');if(doc&&SIS.d){const t=document.createElement('div');t.innerHTML=sarBody();doc.replaceWith(t.firstElementChild);}}};
document.addEventListener('input',e=>{if(e.target.id!=='sarNote')return;clearTimeout(sarNt);sarNp={k:e.target.dataset.nk||sarNk(),v:e.target.value};sarNt=setTimeout(sarNoteSave,600);});
/* ── 3.100.0 D8 v2 3단계: 보고서 5종 · 즐겨찾기 보고서 · Garrula 공유 ── */
const SRP_T=[['mon','월간 영업 실적 보고'],['rt','지역 · 노선 리뷰'],['ch','판매 채널 · 여행사 리뷰'],['pl','계획 대비 실적'],['yr','연간 리뷰']];
const sarRv=x=>x?x.fare+x.yq:0,sarSc=()=>{const F=SIS.f;return [F.reg,F.haul].filter(Boolean).join(' · ')||'전체 노선';};
const sarNk=()=>{const F=SIS.f,sc=[F.reg,F.haul].filter(Boolean).join('|');return SRPT.typ==='mon'&&!sc?sisYm(SRPT.m):[SRPT.typ,SRPT.typ==='yr'?sisYr(SRPT.m):sisYm(SRPT.m),sc].join('|');};
const sarF0=()=>Object.assign({},SIS.f,{rts:[],dir:'',sale:'',grp:'',pos:'',ag:''});
function sarHead(nm,per,cmp){return `<header class="srh"><div><h3>${nm}</h3><p>${per} · 범위 ${esc(sarSc())} · 운항월 기준 · ${cmp}</p></div><p class="srmeta">만든 날 ${new Date().toISOString().slice(0,10)}<br>시연용 가상 자료</p></header>`;}
function sarFoot(){return `<footer class="srf">표기: ${sarMk('py')}PY 전년 · ${sarMk('ac')}AC 실적 · ${sarMk('pl')}PL 계획 · 차이 막대 <span class="up">초록 좋음</span> · <span class="dn">빨강 나쁨</span>(IBCS 표기) · Yield · RASK는 여객매출(운임 + 유류할증료) 기준 · SkyDesk Works</footer>`;}
function sarNoteHtml(){const n=((DB.sisNote||{})[sarNk()]||'').trim();return n?`<p class="srnote"><b>코멘트</b> ${esc(n).replace(/\n/g,'<br>')}</p>`:'';}
/* 선 그래프(IBCS: AC 진한 실선 · PY 회색) — 점 값 표시 */
function sarLineSvg(xs,ser,o){o=o||{};const W=720,H=o.h||210,L=34,R=10,T=24,B=24,iw=W-L-R,ih=H-T-B,all=ser.flatMap(s=>s.v.filter(isFinite)),mn=o.min!=null?o.min:Math.min(...all),mx=o.max!=null?o.max:Math.max(...all),sp=(mx-mn)||1,x=i=>L+iw*(xs.length>1?i/(xs.length-1):.5),y=v=>T+ih-(v-mn)/sp*ih;
  let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.lbl||'추이')}"><line x1="${L}" x2="${W-R}" y1="${T+ih}" y2="${T+ih}" class="srax"/>`;
  ser.forEach(se=>{const P=se.v.map((v,i)=>isFinite(v)?`${x(i)},${y(v)}`:null).filter(Boolean);s+=`<polyline points="${P.join(' ')}" fill="none" stroke="${se.c}" stroke-width="${se.w||2}"${se.d?' stroke-dasharray="4 3"':''}/>`;
    se.v.forEach((v,i)=>{if(!isFinite(v))return;s+=`<circle cx="${x(i)}" cy="${y(v)}" r="${se.w>2?3:2.2}" fill="${se.c}"/>`;if(se.lab&&(i%Math.ceil(xs.length/12)===0||i===xs.length-1))s+=`<text x="${x(i)}" y="${y(v)-6}" class="srv sm">${se.f?se.f(v):v.toFixed(1)}</text>`;});});
  xs.forEach((t,i)=>{if(i%Math.ceil(xs.length/12)===0||i===xs.length-1)s+=`<text x="${x(i)}" y="${H-6}" class="srx">${esc(t)}</text>`;});
  return s+`<text x="4" y="14" class="srlg">${esc(o.lbl||'')}</text></svg>`;}
/* 노선 4분면: 가로 탑승률 · 세로 매출 전년 대비 · 원 크기 매출 */
function sarQuadSvg(L,lf0){const W=720,H=300,Lm=40,Rm=12,T=18,B=30,iw=W-Lm-Rm,ih=H-T-B,xs=L.map(x=>x.lf),ys=L.map(x=>x.g).filter(isFinite),x0=Math.min(...xs,lf0)-2,x1=Math.max(...xs,lf0)+2,ylim=Math.max(10,...ys.map(Math.abs))*1.1,mx=Math.max(...L.map(x=>x.rev))||1;
  const X=v=>Lm+(v-x0)/(x1-x0||1)*iw,Y=v=>T+ih/2-(v/ylim)*(ih/2);
  let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="노선 4분면: 탑승률과 매출 전년 대비"><rect x="${X(lf0)}" y="${T}" width="${Lm+iw-X(lf0)}" height="${ih/2}" class="srq1"/><rect x="${Lm}" y="${T+ih/2}" width="${X(lf0)-Lm}" height="${ih/2}" class="srq3"/>`;
  s+=`<line x1="${Lm}" x2="${Lm+iw}" y1="${Y(0)}" y2="${Y(0)}" class="srax"/><line x1="${X(lf0)}" x2="${X(lf0)}" y1="${T}" y2="${T+ih}" class="srax"/>`;
  s+=`<text x="${Lm+iw-4}" y="${T+12}" class="srql" text-anchor="end">탑승률 높음 · 매출 증가 — 증편 검토</text><text x="${Lm+4}" y="${T+12}" class="srql">탑승률 낮음 · 매출 증가</text><text x="${Lm+iw-4}" y="${T+ih-6}" class="srql" text-anchor="end">탑승률 높음 · 매출 감소 — 운임 점검</text><text x="${Lm+4}" y="${T+ih-6}" class="srql">탑승률 낮음 · 매출 감소 — 공급 조정 검토</text>`;
  const top=new Set(L.slice().sort((a,b)=>b.rev-a.rev).slice(0,10).map(x=>x.k));
  L.forEach(p=>{if(!isFinite(p.g))return;const r=4+Math.sqrt(p.rev/mx)*16;s+=`<circle cx="${X(p.lf)}" cy="${Y(Math.max(-ylim,Math.min(ylim,p.g)))}" r="${r}" class="${p.g>=0?'srqu':'srqd'}"><title>${esc(p.k)} · 탑승률 ${p.lf.toFixed(1)}% · 매출 ${sarPf(p.g)}</title></circle>`;if(top.has(p.k))s+=`<text x="${X(p.lf)+r+2}" y="${Y(Math.max(-ylim,Math.min(ylim,p.g)))+3}" class="srv sm" text-anchor="start">${esc(p.k.replace('ICN-','').replace('GMP-',''))}</text>`;});
  s+=`<text x="${Lm+iw/2}" y="${H-4}" class="srx">탑승률(%) — 세로선 = 범위 평균 ${lf0.toFixed(1)}%</text><text x="4" y="${T+ih/2-4}" class="srlg">매출 ΔPY</text>`;
  for(const v of [x0,x1])s+=`<text x="${X(v)}" y="${T+ih+12}" class="srx">${v.toFixed(0)}</text>`;
  return s+'</svg>';}
/* ① 지역 · 노선 리뷰 */
function sarRt(m){const R=sarData(m),rv=sarRv,AC=R.AC,PY=R.PY,lf0=sarV(AC,'lf');
  const L=Object.keys(R.rt).map(k=>{const a=R.rt[k],p=R.rtP[k];return {k,a,p,rev:rv(a),g:p?sarPct(rv(a),rv(p)):NaN,lf:sarV(a,'lf')};}).filter(x=>isFinite(x.lf)).sort((x,y)=>y.rev-x.rev);
  const q=[0,0,0,0];L.forEach(x=>{if(!isFinite(x.g))return;q[(x.lf>=lf0?0:1)+(x.g>=0?0:2)]++;});const up=L.filter(x=>x.g>=0).length,tot=rv(AC)||1;
  const head=`${sarSc()} ${sarYm(m)} 여객매출 ${sarEok(rv(AC))}${PY?`(전년 대비 ${sarPf(sarPct(rv(AC),rv(PY)))})`:''} · 탑승률 ${lf0.toFixed(1)}%${PY?`(${sarPp(lf0-sarV(PY,'lf'))})`:''}. 노선 ${L.length}개 중 ${up}개 매출 증가.`;
  const com=[`탑승률이 평균보다 높고 매출이 늘어난 노선 ${q[0]}개는 증편 · 대형기 투입을 검토할 만합니다.`,`탑승률이 높은데 매출이 줄어든 노선 ${q[2]}개는 운임(판매 등급 · 특가 비중)을 점검할 필요가 있습니다.`,`탑승률이 낮고 매출도 줄어든 노선 ${q[3]}개는 공급 조정(감편 · 소형기) 후보입니다.`];
  const best=L.filter(x=>isFinite(x.g)).sort((a,b)=>(rv(b.a)-rv(b.p))-(rv(a.a)-rv(a.p)));if(best.length)com.push(`매출 증가가 가장 큰 노선은 ${best[0].k}(${sarSg(rv(best[0].a)-rv(best[0].p),sarEok)}), 감소가 가장 큰 노선은 ${best[best.length-1].k}(${sarSg(rv(best[best.length-1].a)-rv(best[best.length-1].p),sarEok)})입니다.`);
  const row=x=>`<tr><td class="l">${esc(x.k)} <small>${esc(SIS.d.reg[x.k]||'')}</small></td><td class="py">${sarF('rev',rv(x.p)||NaN)}</td><td class="ac">${sarF('rev',x.rev)}</td>${sarDbar(x.g,30)}<td>${(x.rev/tot*100).toFixed(1)}%</td><td>${sarF('lf',x.lf)}</td>${sarDbar(x.p?x.lf-sarV(x.p,'lf'):NaN,8,1)}<td>${sarF('yld',sarV(x.a,'yld'))}</td><td class="${sarV(x.a,'yld')>=sarV(x.p,'yld')?'up':'dn'}">${x.p?sarPf(sarPct(sarV(x.a,'yld'),sarV(x.p,'yld'))):'–'}</td><td>${sarF('rask',sarV(x.a,'rask'))}</td><td>${sarF('ar',sarV(x.a,'ar'))}</td></tr>`;
  return `<article class="srep2" id="sarDoc">${sarHead('지역 · 노선 리뷰',sarYm(m),'비교 전년(PY)')}
  <section class="srmsg"><h4>${esc(head)}</h4></section>
  <div class="srg2"><section><h5>노선 4분면 — 탑승률 × 매출 전년 대비(원 크기 = 매출)</h5>${sarQuadSvg(L,lf0)}</section><section><h5>최근 12개월 여객매출</h5>${sarTrendSvg(R)}</section></div>
  <section><h5>노선별 실적</h5><table class="srt"><thead><tr><th class="l">노선</th><th>${sarMk('py')}PY<small>억원</small></th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>비중</th><th>L/F</th><th>ΔL/F</th><th>Yield<small>원/RPK</small></th><th>Yield Δ</th><th>RASK<small>원/ASK</small></th><th>평균 운임<small>원</small></th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></section>
  <section><h5>해설</h5><div class="srcom">${com.map(x=>`<p>${esc(x)}</p>`).join('')}${sarNoteHtml()}</div></section>${sarFoot()}</article>`;}
/* ② 판매 채널 · 여행사 리뷰 */
function sarCh(m){const D=SIS.d,F0=sarF0(),rv=sarRv,ag=(fn,a,b)=>sisAgg(F0,(t,i)=>fn(D.C.c[i]),a,b,true),G=ci=>SIS_CH[ci][2],C=ci=>SIS_CH[ci][1]+' · '+SIS_CH[ci][3];
  const gA=ag(G,m,m),gP=ag(G,m-12,m-12),cA=ag(C,m,m),cP=ag(C,m-12,m-12),agA=sisAgAgg(F0,m,m),agP=sisAgAgg(F0,m-12,m-12),sum=o=>Object.values(o).reduce((s,x)=>s+rv(x),0)||1;
  const sh=(o,f)=>Object.keys(o).filter(f).reduce((s,k)=>s+rv(o[k]),0)/sum(o)*100,dA=sh(gA,k=>k.startsWith('직판')),dP=sh(gP,k=>k.startsWith('직판')),oA=sh(gA,k=>k.endsWith('online')),oP=sh(gP,k=>k.endsWith('online'));
  const conc=o=>{const r=Object.values(o).map(rv).sort((a,b)=>b-a),t=r.reduce((s,x)=>s+x,0)||1;return {t5:r.slice(0,5).reduce((s,x)=>s+x,0)/t*100,hhi:r.reduce((s,x)=>s+Math.pow(x/t*100,2),0)};},cA5=conc(agA),cP5=conc(agP);
  const xs=[],dS=[],dSP=[],oS=[];for(let k=m-11;k<=m;k++){const a=ag(G,k,k),p=ag(G,k-12,k-12);xs.push(`${String(sisYr(k)).slice(2)}.${pad(sisMo(k))}`);dS.push(sh(a,x=>x.startsWith('직판')));dSP.push(sh(p,x=>x.startsWith('직판')));oS.push(sh(a,x=>x.endsWith('online')));}
  const head=`${sarYm(m)} 직판 비중 ${dA.toFixed(1)}%(${sarPp(dA-dP)}) · 온라인 비중 ${oA.toFixed(1)}%(${sarPp(oA-oP)}). 여행사 매출 ${sarEok(sum(agA))} 중 상위 5곳이 ${cA5.t5.toFixed(1)}%(${sarPp(cA5.t5-cP5.t5)}).`;
  const gK=['직판 online','직판 offline','간판 online','간판 offline'],tG=sum(gA),tGP=sum(gP);
  const gRow=k=>{const a=gA[k],p=gP[k];return `<tr><td class="l">${k.replace('직판 online','직판 온라인').replace('직판 offline','직판 오프라인').replace('간판 online','여행사 온라인').replace('간판 offline','여행사 오프라인')}</td><td class="py">${sarF('rev',rv(p))}</td><td class="ac">${sarF('rev',rv(a))}</td>${sarDbar(sarPct(rv(a),rv(p)),30)}<td>${(rv(a)/tG*100).toFixed(1)}%</td>${sarDbar(rv(a)/tG*100-rv(p)/tGP*100,5,1)}<td>${sarF('ar',sarV(a,'ar'))}</td></tr>`;};
  const cK=Object.keys(cA).sort((x,y)=>rv(cA[y])-rv(cA[x]));
  const aK=Object.keys(agA).sort((x,y)=>rv(agA[y])-rv(agA[x])).slice(0,20),tAg=sum(agA);
  const top=(rg)=>Object.entries(rg).sort((x,y)=>y[1]-x[1]).slice(0,2).map(([k])=>k).join(' · ');
  const gw=aK.map(j=>({j,d:rv(agA[j])-rv(agP[j])})).sort((x,y)=>y.d-x.d),com=[`직판 비중은 전년보다 ${sarPp(dA-dP)}, 온라인(직판 온라인 + 온라인 여행사) 비중은 ${sarPp(oA-oP)} 바뀌었습니다.`,`여행사 판매 집중도: 상위 5곳 ${cA5.t5.toFixed(1)}%, HHI ${Math.round(cA5.hhi).toLocaleString()}(전년 ${Math.round(cP5.hhi).toLocaleString()}).`];
  if(gw.length)com.push(`매출이 가장 많이 늘어난 여행사는 ${SIS_AG[gw[0].j][0]}(${sarSg(gw[0].d,sarEok)}), 가장 많이 줄어든 곳은 ${SIS_AG[gw[gw.length-1].j][0]}(${sarSg(gw[gw.length-1].d,sarEok)})입니다.`);
  const lo=cK.map(k=>({k,ar:sarV(cA[k],'ar')})).filter(x=>isFinite(x.ar)).sort((a,b)=>a.ar-b.ar)[0];if(lo)com.push(`평균 운임이 가장 낮은 채널은 ${lo.k}(${Math.round(lo.ar).toLocaleString()}원) — 판매 등급 · 수수료 조건을 점검할 만합니다.`);
  return `<article class="srep2" id="sarDoc">${sarHead('판매 채널 · 여행사 리뷰',sarYm(m),'비교 전년(PY)')}
  <section class="srmsg"><h4>${esc(head)}</h4></section>
  <div class="srg2"><section><h5>채널 그룹</h5><table class="srt"><thead><tr><th class="l">채널 그룹</th><th>${sarMk('py')}PY<small>억원</small></th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>비중</th><th>Δ비중</th><th>평균 운임<small>원</small></th></tr></thead><tbody>${gK.filter(k=>gA[k]||gP[k]).map(gRow).join('')}</tbody></table></section>
   <section><h5>최근 12개월 직판 · 온라인 비중(%)</h5>${sarLineSvg(xs,[{v:dSP,c:'#a3a3a3',w:1.6},{v:dS,c:'#1f2937',w:2.6,lab:1},{v:oS,c:'#2563eb',w:2,d:1,lab:1}],{lbl:'■ 직판 AC · ■ 직판 PY(회색) · ┅ 온라인 AC',min:0,max:100})}</section></div>
  <section><h5>판매 채널별</h5><table class="srt"><thead><tr><th class="l">채널</th><th>${sarMk('py')}PY<small>억원</small></th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>비중</th><th>평균 운임<small>원</small></th></tr></thead><tbody>${cK.map(k=>`<tr><td class="l">${esc(k)}</td><td class="py">${sarF('rev',rv(cP[k])||NaN)}</td><td class="ac">${sarF('rev',rv(cA[k]))}</td>${sarDbar(sarPct(rv(cA[k]),rv(cP[k])),30)}<td>${(rv(cA[k])/tG*100).toFixed(1)}%</td><td>${sarF('ar',sarV(cA[k],'ar'))}</td></tr>`).join('')}</tbody></table></section>
  <section><h5>여행사 상위 20(가상)</h5><table class="srt"><thead><tr><th class="l">여행사</th><th>유형</th><th>${sarMk('py')}PY<small>억원</small></th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>점유율</th><th>평균 운임<small>원</small></th><th class="l">주력 지역</th></tr></thead><tbody>${aK.map(j=>`<tr><td class="l">${esc(SIS_AG[j][0])} <small>${sisAgNo(+j)}</small></td><td>${SIS_AGT[SIS_AG[j][1]]}</td><td class="py">${sarF('rev',rv(agP[j])||NaN)}</td><td class="ac">${sarF('rev',rv(agA[j]))}</td>${sarDbar(sarPct(rv(agA[j]),rv(agP[j])),30)}<td>${(rv(agA[j])/tAg*100).toFixed(1)}%</td><td>${sarF('ar',agA[j].pax>0?rv(agA[j])/agA[j].pax:NaN)}</td><td class="l">${esc(top(agA[j].rg))}</td></tr>`).join('')}</tbody></table></section>
  <section><h5>해설</h5><div class="srcom">${com.map(x=>`<p>${esc(x)}</p>`).join('')}${sarNoteHtml()}</div></section>${sarFoot()}</article>`;}
/* ③ 계획 대비 실적 */
function sarPl(m){if(sisYr(m)<2024)return `<article class="srep2" id="sarDoc">${sarHead('계획 대비 실적',sarYm(m),'비교 계획(PL)')}<p class="msg">계획은 2024년부터 있습니다. 2024년 이후 달을 골라 주세요.</p></article>`;
  const D=SIS.d,F0=sarF0(),rv=sarRv,y0=(sisYr(m)-SIS_Y0)*12,T=()=>'T',RG=(t,i)=>SISBY.reg[1](t,i,D),RT=(t,i)=>SISBY.rt[1](t,i,D);
  const A=sisAgg(F0,T,y0,m).T||SISACC(),P=sisPlanK(F0,T,y0,m).T||SISACC(),FY=sisPlanK(F0,T,y0,y0+11).T||SISACC(),rA=sisAgg(F0,RG,y0,m),rP=sisPlanK(F0,RG,y0,m),tA=sisAgg(F0,RT,y0,m),tP=sisPlanK(F0,RT,y0,m);
  const mA=sisAgg(F0,T,m,m).T||SISACC(),mP=sisPlanK(F0,T,m,m).T||SISACC(),left=11-sisMo(m)+1,need=left>0?(rv(FY)-rv(A))/left:0,l3=(sisAgg(F0,T,m-2,m).T?rv(sisAgg(F0,T,m-2,m).T)/3:0);
  let atP=0;for(const r in rA){const a=rA[r],p=rP[r],y=p&&p.rpk>0?rv(p)/p.rpk:(a.rpk>0?rv(a)/a.rpk:0);atP+=a.rpk*y;}const yP=P.rpk>0?rv(P)/P.rpk:0,B={py:rv(P),vol:(A.rpk-P.rpk)*yP,mix:atP-A.rpk*yP,price:rv(A)-atP,ac:rv(A)};
  const ach=rv(A)/(rv(P)||1)*100,head=`${sisYr(m)}년 누계(1 ~ ${sisMo(m)}월) 여객매출 ${sarEok(rv(A))}, 계획 대비 ${sarPf(sarPct(rv(A),rv(P)))}(달성률 ${ach.toFixed(1)}%).`;
  const sub=[`계획과의 차이 ${sarSg(rv(A)-rv(P),sarEok)} 가운데 물량 ${sarSg(B.vol,sarEok)} · 운임 ${sarSg(B.price,sarEok)} · 지역 구성 ${sarSg(B.mix,sarEok)}.`];if(left>0)sub.push(`연간 계획 ${sarEok(rv(FY))} 달성에는 남은 ${left}개월 동안 월평균 ${sarEok(need)}이 필요합니다(최근 3개월 평균 ${sarEok(l3)}).`);
  const rK=Object.keys(rA).sort((x,y)=>(rv(rA[x])-rv(rP[x]))-(rv(rA[y])-rv(rP[y]))),gap=Object.keys(tA).filter(k=>tP[k]).map(k=>({k,d:rv(tA[k])-rv(tP[k]),a:tA[k],p:tP[k]})).sort((x,y)=>x.d-y.d);
  const com=[`이번 달(${sisMo(m)}월) 여객매출 ${sarEok(rv(mA))}, 계획 대비 ${sarPf(sarPct(rv(mA),rv(mP)))}.`];if(rK.length)com.push(`계획에 가장 못 미친 지역은 ${rK[0]}(${sarSg(rv(rA[rK[0]])-rv(rP[rK[0]]),sarEok)}), 가장 앞선 지역은 ${rK[rK.length-1]}(${sarSg(rv(rA[rK[rK.length-1]])-rv(rP[rK[rK.length-1]]),sarEok)})입니다.`);
  if(gap.length)com.push(`노선으로는 ${gap.slice(0,3).map(x=>`${x.k}(${sarSg(x.d,sarEok)})`).join(' · ')}가 계획과의 차이가 가장 큽니다.`);
  const row=(k,a,p)=>`<tr><td class="l">${esc(k)}</td><td class="pl">${sarF('rev',rv(p))}</td><td class="ac">${sarF('rev',rv(a))}</td><td class="${rv(a)>=rv(p)?'up':'dn'}">${sarSg((rv(a)-rv(p))/1e8,v=>v.toFixed(1))}</td>${sarDbar(sarPct(rv(a),rv(p)),15)}<td>${(rv(a)/(rv(p)||1)*100).toFixed(1)}%</td><td>${sarF('lf',sarV(a,'lf'))}</td><td>${sarF('lf',sarV(p,'lf'))}</td></tr>`;
  const th=`<thead><tr><th class="l">구분</th><th>${sarMk('pl')}PL<small>억원</small></th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPL<small>억원</small></th><th>ΔPL%</th><th>달성률</th><th>L/F AC</th><th>L/F PL</th></tr></thead>`;
  const xs=[],ac=[],pl=[];for(let k=y0;k<=y0+11;k++){xs.push(sisMo(k)+'월');const p=sisPlanK(F0,T,k,k).T;pl.push(p?rv(p)/1e8:NaN);ac.push(k<=m&&k<SIS_N?rv(sisAgg(F0,T,k,k).T)/1e8:NaN);}
  return `<article class="srep2" id="sarDoc">${sarHead('계획 대비 실적',`${sisYr(m)}년 1 ~ ${sisMo(m)}월`,'비교 계획(PL)')}
  <section class="srmsg"><h4>${esc(head)}</h4>${sub.map(x=>`<p>${esc(x)}</p>`).join('')}</section>
  <div class="srg2"><section><h5>월별 여객매출 — 실적과 계획(억원)</h5>${sarLineSvg(xs,[{v:pl,c:'#1f2937',w:1.4,d:1},{v:ac,c:'#1f2937',w:2.8,lab:1,f:v=>v.toFixed(0)}],{lbl:'━ AC 실적 · ┅ PL 계획'})}</section><section><h5>계획과의 차이 다리(누계)</h5>${sarBridgeSvg(B).replace('PY 전년','PL 계획').replace('전년 → 실적','계획 → 실적')}</section></div>
  <section><h5>지역별 누계</h5><table class="srt">${th}<tbody>${rK.map(r=>row(r,rA[r],rP[r]||SISACC())).join('')}${row('합계',A,P).replace('<tr>','<tr class="srtot">')}</tbody></table></section>
  <div class="srg2"><section><h5>계획에 가장 못 미친 노선 8</h5><table class="srt">${th.replace('구분','노선')}<tbody>${gap.slice(0,8).map(x=>row(x.k,x.a,x.p)).join('')}</tbody></table></section><section><h5>계획을 가장 앞선 노선 8</h5><table class="srt">${th.replace('구분','노선')}<tbody>${gap.slice(-8).reverse().map(x=>row(x.k,x.a,x.p)).join('')}</tbody></table></section></div>
  <section><h5>해설</h5><div class="srcom">${com.map(x=>`<p>${esc(x)}</p>`).join('')}<p class="srfn">계획은 시연용 가상(전년 실적 × 노선별 성장률)입니다.</p>${sarNoteHtml()}</div></section>${sarFoot()}</article>`;}
/* ④ 연간 리뷰 */
function sarYr(m){const D=SIS.d,F0=sarF0(),rv=sarRv,Y=sisYr(m),last=Math.min(SIS_N-1,(Y-SIS_Y0)*12+11),mo=sisMo(last),T=()=>'T',RG=(t,i)=>SISBY.reg[1](t,i,D),RT=(t,i)=>SISBY.rt[1](t,i,D),CH=(t,i)=>SIS_CH[D.C.c[i]][2];
  const yr=y=>{const a=(y-SIS_Y0)*12;return [a,a+mo-1];},[a,b]=yr(Y),[pa,pb]=Y>SIS_Y0?yr(Y-1):[-1,-1],[ka,kb]=yr(2019);
  const A=sisAgg(F0,T,a,b).T||SISACC(),P=pa>=0?sisAgg(F0,T,pa,pb).T:null,K=sisAgg(F0,T,ka,kb).T,part=mo<12?`(1 ~ ${mo}월)`:'';
  const yrs=[];for(let y=SIS_Y0;y<=Y;y++){const [x0,x1]=yr(y);yrs.push({y,A:sisAgg(F0,T,x0,x1).T||SISACC()});}
  const rA=sisAgg(F0,RG,a,b),rK=sisAgg(F0,RG,ka,kb),rP=pa>=0?sisAgg(F0,RG,pa,pb):{},tA=sisAgg(F0,RT,a,b),tP=pa>=0?sisAgg(F0,RT,pa,pb):{},cA=sisAgg(F0,CH,a,b,true),cK=sisAgg(F0,CH,ka,kb,true),cP=pa>=0?sisAgg(F0,CH,pa,pb,true):{};
  const sum=o=>Object.values(o).reduce((s,x)=>s+rv(x),0)||1,sh=(o,f)=>Object.keys(o).filter(f).reduce((s,k)=>s+rv(o[k]),0)/sum(o)*100;
  const head=`${Y}년${part} 여객매출 ${sarEok(rv(A))}${P?`, 전년 대비 ${sarPf(sarPct(rv(A),rv(P)))}`:''}${Y!==2019?` · 2019년 같은 기간의 ${(rv(A)/(rv(K)||1)*100).toFixed(0)}%`:''}. 탑승객 ${Math.round(A.pax/1e4).toLocaleString()}만 명 · 탑승률 ${sarV(A,'lf').toFixed(1)}%.`;
  const y0=(Y-SIS_Y0)*12,inY=v=>v!=null&&v>=y0&&v<y0+12,opened=D.S.filter(x=>x.st>0&&inY(x.st)).map(x=>x.rk),closed=D.S.filter(x=>x.end!=null&&inY(x.end-1)).map(x=>x.rk),susp=Y===2020?D.S.filter(x=>x.res===0).map(x=>x.rk):[],reop=D.S.filter(x=>x.res>0&&inY(x.res)).map(x=>x.rk);
  const ev=[...new Set(opened)].map(k=>`신규 취항 ${k}`).concat([...new Set(closed)].map(k=>`운항 종료 ${k}`)).concat([...new Set(susp)].map(k=>`운휴(재개 안 함) ${k}`)).concat([...new Set(reop)].map(k=>`운항 재개 ${k}`));if(Y===2019)ev.push('하반기 일본 노선 수요 감소');if(Y===2020)ev.push('3월부터 국제선 대부분 운휴(코로나)');if(Y===2022)ev.push('하반기 국제선 회복 · 운임 강세');
  const tl=Object.keys(tA).sort((x,y)=>rv(tA[y])-rv(tA[x])).slice(0,10),rKeys=Object.keys(rA).sort((x,y)=>rv(rA[y])-rv(rA[x]));
  const dA=sh(cA,k=>k.startsWith('직판')),d19=sh(cK,k=>k.startsWith('직판')),oA=sh(cA,k=>k.endsWith('online')),o19=sh(cK,k=>k.endsWith('online'));
  const com=[`직판 비중 ${dA.toFixed(1)}%(2019년 ${d19.toFixed(1)}%), 온라인 비중 ${oA.toFixed(1)}%(2019년 ${o19.toFixed(1)}%).`];
  const g=rKeys.map(r=>({r,d:rv(rA[r])/sum(rA)*100-rv(rK[r])/sum(rK)*100})).sort((x,y)=>y.d-x.d);if(g.length&&Y!==2019)com.push(`2019년보다 매출 비중이 가장 커진 지역은 ${g[0].r}(${sarPp(g[0].d)}), 가장 작아진 지역은 ${g[g.length-1].r}(${sarPp(g[g.length-1].d)})입니다.`);
  const bars=(()=>{const W=720,H=230,L=8,T0=26,ih=150,bw=(W-L*2)/yrs.length,mx=Math.max(...yrs.map(x=>rv(x.A)))||1;let s=`<svg class="srsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="연도별 여객매출">`;
    yrs.forEach((x,i)=>{const h=rv(x.A)/mx*ih,X=L+i*bw+bw*.2,w=bw*.6,lf=sarV(x.A,'lf');s+=`<rect x="${X}" y="${T0+ih-h}" width="${w}" height="${h}" class="${x.y===Y?'srac':'srpy'}"/><text x="${X+w/2}" y="${T0+ih-h-5}" class="srv sm">${Math.round(rv(x.A)/1e8).toLocaleString()}</text><text x="${X+w/2}" y="${T0+ih+14}" class="srx">${x.y}${x.y===Y&&part?'*':''}</text>${isFinite(lf)?`<text x="${X+w/2}" y="${T0+ih+28}" class="srx">${lf.toFixed(0)}%</text>`:''}`;});
    return s+`<line x1="${L}" x2="${W-L}" y1="${T0+ih}" y2="${T0+ih}" class="srax"/><text x="${L}" y="14" class="srlg">여객매출(억원) · 아래 숫자 탑승률${part?` · * ${Y}년은 1 ~ ${mo}월, 다른 해도 같은 기간`:''}</text></svg>`;})();
  return `<article class="srep2" id="sarDoc">${sarHead('연간 리뷰',`${Y}년${part}`,'비교 전년(PY) · 2019년(코로나 전)')}
  <section class="srmsg"><h4>${esc(head)}</h4></section>
  <div class="srg2"><section><h5>연도별 여객매출 · 탑승률(같은 기간)</h5>${bars}</section><section><h5>핵심 지표</h5><table class="srt"><thead><tr><th class="l">${Y}년${part}</th><th>2019</th><th>${sarMk('py')}PY</th><th>${sarMk('ac')}AC</th><th>ΔPY</th><th>2019 대비</th></tr></thead><tbody>${SRPK.map(([k,n,u])=>{const v=sarV(A,k),p=sarV(P,k),z=sarV(K,k),pp=k==='lf';return `<tr><td class="l">${n}<small>${u}</small></td><td class="py">${sarF(k,z)}</td><td class="py">${sarF(k,p)}</td><td class="ac">${sarF(k,v)}</td>${sarDbar(pp?v-p:sarPct(v,p),pp?5:30,pp)}<td>${pp?sarPp(v-z):isFinite(v/z)?(v/z*100).toFixed(0)+'%':'–'}</td></tr>`;}).join('')}</tbody></table></section></div>
  <div class="srg2"><section><h5>지역별 매출 · 구성 변화</h5><table class="srt"><thead><tr><th class="l">지역</th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>비중</th><th>2019 비중</th><th>Δ비중</th></tr></thead><tbody>${rKeys.map(r=>{const s1=rv(rA[r])/sum(rA)*100,s0=rv(rK[r])/sum(rK)*100;return `<tr><td class="l">${esc(r)}</td><td class="ac">${sarF('rev',rv(rA[r]))}</td>${sarDbar(sarPct(rv(rA[r]),rv(rP[r])),40)}<td>${s1.toFixed(1)}%</td><td class="py">${rK[r]?s0.toFixed(1)+'%':'–'}</td><td class="${s1>=s0?'up':'dn'}">${sarPp(s1-s0)}</td></tr>`;}).join('')}</tbody></table></section>
   <section><h5>매출 상위 10 노선</h5><table class="srt"><thead><tr><th class="l">노선</th><th>${sarMk('ac')}AC<small>억원</small></th><th>ΔPY</th><th>L/F</th><th>평균 운임<small>원</small></th></tr></thead><tbody>${tl.map(k=>`<tr><td class="l">${esc(k)} <small>${esc(D.reg[k]||'')}</small></td><td class="ac">${sarF('rev',rv(tA[k]))}</td>${sarDbar(sarPct(rv(tA[k]),rv(tP[k])),40)}<td>${sarF('lf',sarV(tA[k],'lf'))}</td><td>${sarF('ar',sarV(tA[k],'ar'))}</td></tr>`).join('')}</tbody></table></section></div>
  <div class="srg2"><section><h5>노선망 변화</h5><div class="srcom">${ev.length?ev.map(x=>`<p>${esc(x)}</p>`).join(''):'<p>이 해에 새로 열거나 닫은 노선이 없습니다.</p>'}</div></section><section><h5>해설</h5><div class="srcom">${com.map(x=>`<p>${esc(x)}</p>`).join('')}${sarNoteHtml()}</div></section></div>${sarFoot()}</article>`;}
/* 보고서 본문(종류별) */
/* W541-09: 고른 범위(지역 · 거리)에 그 기간 실적이 없으면 숫자 대신 안내 — NaN이 보고서 · 공유 · 인쇄에 나오지 않게 */
function sarEmpty(m,t){const F0=sarF0(),Y=sisYr(m),a=t==='yr'?(Y-SIS_Y0)*12:m,b=t==='yr'?Math.min(SIS_N-1,(Y-SIS_Y0)*12+11):m,T=sisAgg(F0,()=>'T',a,b).T;return !T||!(T.pax>0)||!(T.ask>0);}
function sarBody(){const m=SRPT.m,t=SRPT.typ;try{if(sarEmpty(m,t)){const F=SIS.f,sc=[F.reg,F.haul].filter(Boolean).join(' · ')||'전체 노선';return `<article class="srep2" id="sarDoc">${sarHead((SRP_T.find(x=>x[0]===t)||SRP_T[0])[1],t==='yr'?sisYr(m)+'년':sarYm(m),sc)}<p class="msg">고른 범위(${esc(sc)})에 ${t==='yr'?sisYr(m)+'년':sarYm(m)} 운항 실적이 없습니다. 지역 · 거리를 바꾸거나 다른 기간을 골라 주세요.</p></article>`;}return t==='rt'?sarRt(m):t==='ch'?sarCh(m):t==='pl'?sarPl(m):t==='yr'?sarYr(m):sarHtml(sarData(m));}catch(e){console.error(e);return `<article class="srep2" id="sarDoc"><p class="msg ngc">보고서를 만들지 못했습니다: ${esc(e.message||e)}</p></article>`;}}
/* 즐겨찾기 보고서 · 공유 */
const sarFavs=()=>(DB.sisFav||[]).filter(x=>x&&!x.del);
function sarLink(){const F=SIS.f,q=[SRPT.typ,SRPT.typ==='yr'?String(sisYr(SRPT.m)):sisYm(SRPT.m),F.reg||'',F.haul||''].join('~');return `${location.origin}${location.pathname}?op=sis&id=${encodeURIComponent(q)}`;}
function sarOpenLink(id){const [t,p,reg,haul]=String(id||'').split('~');go('sis');const w=()=>{if(!SIS.d||!SIS.f){setTimeout(w,300);return;}if(SRP_T.some(x=>x[0]===t))SRPT.typ=t;const mm=/^(\d{4})(?:-(\d{2}))?$/.exec(p||'');if(mm){let m=(+mm[1]-SIS_Y0)*12+(mm[2]?+mm[2]-1:11);SRPT.m=Math.max(12,Math.min(SIS_N-1,m));}SIS.f.reg=reg||'';SIS.f.haul=haul||'';SIS.v='rpt';sisRender();};setTimeout(w,400);}
function sarShare(){const st=($('sarDoc')&&$('sarDoc').querySelector('.srmsg h4'))?$('sarDoc').querySelector('.srmsg h4').textContent:'',nm=(SRP_T.find(x=>x[0]===SRPT.typ)||SRP_T[0])[1],url=sarLink(),txt=`📊 ${nm} — ${SRPT.typ==='yr'?sisYr(SRPT.m)+'년':sarYm(SRPT.m)}${sarSc()!=='전체 노선'?' · '+sarSc():''}\n${st}\n${url}`;
  const C=(typeof GS!=='undefined'&&GS.on&&GS.chans?GS.chans:[]).filter(c=>c.in&&!c.ro&&c.k!=='apv'&&c.k!=='dm').slice(0,30);
  msgDlg('보고서 공유',`<div class="srshare" data-keep="1"><p class="msg">보고서 링크와 한 줄 결론을 보냅니다. 받는 사람이 링크를 누르면 같은 보고서가 열립니다.</p><textarea id="sarShTx" rows="4">${esc(txt)}</textarea><div class="sfr"><button class="btn" data-srsh="copy">링크 · 내용 복사</button></div>${C.length?`<p class="lb">Garrula 채널에 보내기</p><div class="wkchips">${C.map(c=>`<button type="button" class="wkpick sm" data-srsh="ch" data-id="${esc(c.id)}">#${esc(c.nm)}</button>`).join('')}</div>`:'<p class="msg">Garrula(서버)에 로그인하면 채널로 바로 보낼 수 있습니다.</p>'}</div>`);}
function sisRpt(){if(sarNp)sarNoteSave();const v=$('sisV');if(SRPT.m==null)SRPT.m=SIS_N-1;if(SRPT.m<12)SRPT.m=12;const m=SRPT.m,t=SRPT.typ,yrT=t==='yr',L=[];
  if(yrT){for(let y=sisYr(SIS_N-1);y>=Math.max(SIS_Y0+1,sisYr(SIS_N-1)-7);y--)L.push([(y-SIS_Y0)*12+11>SIS_N-1?SIS_N-1:(y-SIS_Y0)*12+11,y+'년'+((y-SIS_Y0)*12+11>SIS_N-1?`(1 ~ ${sisMo(SIS_N-1)}월)`:'')]);}else for(let k=SIS_N-1;k>=SIS_N-6;k--)L.push([k,sarYm(k)]);
  const note=(DB.sisNote||{})[sarNk()]||'',fv=sarFavs();
  v.innerHTML=`<div class="scard srbar"><div class="sfr"><span class="lb">보고서</span>${SRP_T.map(([k,n])=>sisChip('srpt',k,n,t===k)).join('')}</div>
   ${fv.length?`<div class="sfr"><span class="lb">즐겨찾기</span>${fv.map(x=>`<span class="ssv"><button class="sch" data-srfv="${esc(x.id)}">★ ${esc(x.nm)}</button><button class="sch sx" data-srfd="${esc(x.id)}" title="즐겨찾기에서 빼기" aria-label="${esc(x.nm)} 즐겨찾기에서 빼기">✕</button></span>`).join('')}</div>`:''}
   <div class="sfr"><span class="lb">${yrT?'연도':'보고 월'}</span>${L.map(([k,n])=>`<button class="sch${(yrT?sisYr(k)===sisYr(m):k===m)?' on':''}" data-srpm="${k}" aria-pressed="${(yrT?sisYr(k)===sisYr(m):k===m)}">${esc(n)}</button>`).join('')}${yrT?'':`<input type="month" id="sarMon" min="${sisYm(12)}" max="${sisYm(SIS_N-1)}" value="${sisYm(m)}">`}</div>
   <div class="sfr"><button class="btn pri" data-srpa="prn">인쇄 · PDF 저장</button><button class="btn" data-srpa="share">공유</button><button class="btn" data-srpa="apv" title="업무 보고서 양식에 이 보고서를 붙여 결재를 올립니다">결재 올리기</button><button class="btn" data-srpa="fav">즐겨찾기에 추가</button>${t==='mon'?'<button class="btn" data-srpa="csv">핵심 지표 CSV</button>':''}<span class="msg">위 「지역 · 거리」를 고르면 그 범위의 보고서가 됩니다. 즐겨찾기는 다음 달에도 같은 조건으로 최신 달 보고서를 엽니다.</span></div></div>
  ${sarBody()}
  <div class="scard"><h4>코멘트 <small>(이 보고서에 함께 실림 · 보고서 · 기간 · 범위별로 저장)</small></h4><textarea id="sarNote" data-nk="${esc(sarNk())}" rows="3" placeholder="예: 유럽 하계 증편 효과, 일본 노선은 엔화 약세로 운임 경쟁 심화 — 12월 특가로 대응 예정">${esc(note)}</textarea></div>`;}
document.addEventListener('click',e=>{const b=e.target.closest('#pSis button,.srshare button');if(!b)return;const d=b.dataset,F=SIS.f;
  if(d.srpt){SRPT.typ=d.srpt;if(d.srpt==='pl'&&sisYr(SRPT.m)<2024)SRPT.m=SIS_N-1;return sisRender();}
  if(d.srpm!=null){SRPT.m=+d.srpm;return sisRender();}
  if(d.srpa==='prn')return sarPrint();if(d.srpa==='csv')return sarCsv();if(d.srpa==='share')return sarShare();
  if(d.srpa==='apv')return sarApv();
  if(d.srpa==='fav'){const nm=(SRP_T.find(x=>x[0]===SRPT.typ)||SRP_T[0])[1]+(sarSc()!=='전체 노선'?' · '+sarSc():'');const L=DB.sisFav||(DB.sisFav=[]);if(sarFavs().some(x=>x.typ===SRPT.typ&&x.reg===(F.reg||'')&&x.haul===(F.haul||'')))return noticeMsg('이미 즐겨찾기에 있습니다.');L.push({id:'f'+Date.now().toString(36),nm,typ:SRPT.typ,reg:F.reg||'',haul:F.haul||'',t:Date.now()});dirty();noticeMsg(`「${nm}」을 즐겨찾기에 추가했습니다.`);return sisRender();}
  if(d.srfv){const x=sarFavs().find(y=>y.id===d.srfv);if(x){SRPT.typ=x.typ;F.reg=x.reg;F.haul=x.haul;SRPT.m=SIS_N-1;}return sisRender();}
  if(d.srfd){const x=sarFavs().find(y=>y.id===d.srfd);if(x){x.del=1;dirty();}return sisRender();}
  if(d.srsh==='copy'){const t=$('sarShTx');try{navigator.clipboard.writeText(t.value).then(()=>noticeMsg('복사했습니다. 메일 · 메신저에 붙여 넣으세요.'),()=>{t.select();document.execCommand('copy');noticeMsg('복사했습니다.');});}catch(_){t.select();document.execCommand('copy');noticeMsg('복사했습니다.');}return;}
  if(d.srsh==='ch'){const t=$('sarShTx');b.disabled=true;gApi('POST','msgs',{ch:d.id,x:t.value.slice(0,3900),p:'',ment:[],mord:[]}).then(r=>{b.disabled=false;if(r&&r.ok){try{if(r.msg){GS.msgs[r.msg.id]=gMap(r.msg);GS.rd[d.id]=r.msg.t;}gSync();}catch(_){}msgDlgX();noticeMsg('채널에 보냈습니다. 채널을 엽니다.');try{psGoto(d.id);}catch(_){}}else noticeMsg((r&&r.err)||'보내지 못했습니다.',1);});/* 3.100.1 보낸 글을 메신저 목록에 바로 넣고 그 채널을 엶(일반 전송과 같게) */return;}});

try{window.__sar={SRPT,sarNk,sarBody};}catch(e){}

/* D8 4단계 ④(3.128.2 보강 — 사장님 12/21 「내용이 너무 단순」): 보고서를 결재 「업무 보고서」(f_report)로 — 보고 개요 · 결론 · 보고서의 모든 표(핵심 지표 · 지역 · 노선 · 여행사 …) · 해설 · 코멘트 ·
   검토 · 결정 요청 사항(부진 노선 · 적자 추정 노선 · 특가 비중 · 계획 미달을 규칙으로 뽑음)을 본문에, 보고서 표 전체를 CSV 첨부로. 기안 화면을 연 상태로 넘김(결재선 · 상신은 쓰는 사람이) */
function sarRange(){const m=SRPT.m;return SRPT.typ==='yr'?[Math.max(0,m-sisMo(m)+1),m]:[m,m];}
function sarAsk(){const D=SIS.d,[a,b]=sarRange(),F=Object.assign({},SIS.f,{from:a,to:b}),rk=(t,i)=>D.S[t==='c'?D.C.s[i]:D.F.s[i]].rk,L=[],per=SRPT.typ==='yr'?sisYr(b)+'년':sarYm(b);
  try{const A=sisAgg(F,rk,a,b),B=a>=12?sisAgg(F,rk,a-12,b-12):{},dl=Object.keys(A).map(k=>[k,(A[k].fare+A[k].yq)-((B[k]||{}).fare||0)-((B[k]||{}).yq||0),B[k]?((A[k].fare+A[k].yq)/((B[k].fare+B[k].yq)||1)-1)*100:NaN]).filter(x=>x[1]<0&&isFinite(x[2])).sort((x,y)=>x[1]-y[1]).slice(0,3);
    if(dl.length)L.push(`부진 노선 원인 점검 — 전년 대비 매출 감소가 큰 노선: ${dl.map(x=>`${x[0]}(${(x[1]/1e6).toLocaleString(undefined,{maximumFractionDigits:0})}백만원, ${x[2].toFixed(1)}%)`).join(', ')}. 판촉 · 운임 조정 · 공급 조정 중 대응 방안 검토를 요청드립니다.`);}catch(e){}
  try{const R=spfRoutes(F).filter(r=>r.pr<0).sort((x,y)=>x.pr-y.pr);if(R.length)L.push(`적자 추정 노선 ${R.length}개(비용 가정 기준) — ${R.slice(0,3).map(r=>`${r.rk}(${spfW(r.pr)}백만원, 탑승률 ${r.lf.toFixed(1)}% / 손익분기 ${isFinite(r.belf)?r.belf.toFixed(1)+'%':'–'})`).join(', ')}${R.length>3?' 외':''}. 운항 횟수 · 기재 · 운임 재검토 여부 결정을 요청드립니다.`);}catch(e){}
  try{const X=sfcAgg(F,a,b),Y=a>=12?sfcAgg(F,a-12,b-12):null;if(X&&Y){const d=sfcGrp(X,['특가','프로모션'])-sfcGrp(Y,['특가','프로모션']);if(Math.abs(d)>=1)L.push(`특가 · 프로모션 운임 비중이 전년 대비 ${d>0?'+':''}${d.toFixed(1)}%p ${d>0?'늘어 평균 운임을 낮추고 있습니다 — 특가 좌석 할당 축소 여부':'줄었습니다 — 판매 속도 점검 및 특가 추가 투입 여부'} 결정을 요청드립니다.`);}}catch(e){}
  try{if(a>=12){const P=sisPlanK(F,()=> 'T',a,b)['T'],A=sisAgg(F,()=> 'T',a,b)['T'];if(P&&A){const r=(A.fare+A.yq)/((P.fare+P.yq)||1)*100;const gap=(((P.fare+P.yq)-(A.fare+A.yq))/1e6).toLocaleString(undefined,{maximumFractionDigits:0});if(r<98)L.push(`계획 대비 여객매출 달성률 ${r.toFixed(1)}% — 미달분 ${gap}백만원에 대한 만회 계획 수립을 요청드립니다.`);else if(r<100)L.push(`계획 대비 여객매출 달성률 ${r.toFixed(1)}%(미달 ${gap}백만원) — 남은 기간 판매로 만회 가능한 수준입니다.`);else L.push(`계획 대비 여객매출 달성률 ${r.toFixed(1)}%로 계획을 달성했습니다.`);}}}catch(e){}
  return [`위와 같이 ${per} 영업 실적을 보고드립니다.`].concat(L);}
function sarTblRows(t){const R=[...t.querySelectorAll('tr')].map(tr=>[...tr.children].flatMap(c=>{const v=[...c.childNodes].map(n=>n.textContent.replace(/\s+/g,' ').trim()).filter(Boolean).join(' '),n=Math.max(1,Math.min(12,+c.colSpan||1));return [v].concat(Array(n-1).fill(''));})).filter(r=>r.some(Boolean)),w=Math.min(12,Math.max(0,...R.map(r=>r.length)));return R.map(r=>r.slice(0,w).concat(Array(Math.max(0,w-r.length)).fill('')));}   /* 서버 본문 규칙: 표는 줄마다 같은 칸 수 · 12칸 · 60줄까지 */
function sarApv(){if(typeof GS==='undefined'||!GS.on)return noticeMsg('결재를 올리려면 Garrula 계정으로 로그인해 주세요.',1);if(!($('pRq')&&canPage('rq')))return noticeMsg('기안 화면을 쓸 권한이 없습니다. 관리자에게 문의해 주세요.',1);
  const doc=$('sarDoc');if(!doc)return;const nm=(SRP_T.find(x=>x[0]===SRPT.typ)||SRP_T[0])[1],per=SRPT.typ==='yr'?sisYr(SRPT.m)+'년':sarYm(SRPT.m),sc=sarSc(),tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
  const P=x=>({t:'p',x:[x]}),Pb=(k,v)=>({t:'p',x:[[k,'b'],v]}),b=[],csv=[];
  b.push({t:'h2',x:['1. 보고 개요']},{t:'tbl',hd:1,x:[[['항목'],['내용']],[['보고서'],[nm]],[['기간'],[per]],[['범위'],[sc]],[['기준'],[tx(doc.querySelector('.srh p'))||'운항월 기준 · 비교 전년(PY) · 계획(PL)']],[['자료'],['SkyDesk Works 영업 실적 분석(시연용 가상 실적) · '+new Date().toISOString().slice(0,10)+' 작성']]]});
  const con=tx(doc.querySelector('.srmsg h4')),sub=[...doc.querySelectorAll('.srmsg p')].map(tx).filter(Boolean);
  b.push({t:'h2',x:['2. 결론']},{t:'p',x:[[con||'–','b']]});if(sub.length)b.push({t:'ul',x:sub.map(x=>[x])});
  let n=3;const secs=[...doc.querySelectorAll('section')].filter(x=>!x.classList.contains('srmsg'));
  secs.forEach(sec=>{const h=tx(sec.querySelector('h5'))||'표',T=sec.querySelectorAll('table'),com=sec.querySelector('.srcom');
    if(T.length){b.push({t:'h2',x:[`${n++}. ${h}`]});T.forEach(t=>{const R=sarTblRows(t).slice(0,40);if(!R.length)return;b.push({t:'tbl',hd:1,x:R.map(r=>r.map(c=>[c]))});csv.push([h],...R,[]);});}
    else if(com){const L=[...com.querySelectorAll('p:not(.srnote)')].map(tx).filter(Boolean);if(L.length)b.push({t:'h2',x:[`${n++}. ${h==='표'?'해설':h}`]},{t:'ul',x:L.map(x=>[x])});}
    else if(sec.querySelector('svg')){const f=tx(sec.querySelector('.srfn'));b.push({t:'p',x:[[`※ ${h}: 그래프는 아래 보고서 링크에서 볼 수 있습니다.${f?' ('+f+')':''}`,'i']]});}});
  const note=((DB.sisNote||{})[sarNk()]||'').trim();if(note)b.push({t:'h2',x:[`${n++}. 담당자 코멘트`]},...note.split('\n').filter(Boolean).map(P));
  for(const lim of [40,20,10]){const sz=JSON.stringify(b).length;if(sz<60000)break;b.forEach(k=>{if(k.t==='tbl'&&k.x.length>lim+1)k.x=k.x.slice(0,lim+1);});}   // 본문 글자 한도(4만 자) 안으로
  const ask=sarAsk();b.push({t:'h2',x:[`${n++}. 검토 · 결정 요청 사항`]},{t:'ol',x:ask.map(x=>[x])},Pb('담당자 의견: ','(필요하면 덧붙여 주세요)'));
  b.push({t:'hr'},Pb('보고서 바로 열기: ',sarLink()),{t:'p',x:[['※ 시연용 가상 실적으로 만든 보고서입니다. 비용 · 손익은 「수익성」 화면의 비용 가정 기준 추정입니다.','i']]});
  const fn=`${nm}_${per}${sc!=='전체 노선'?'_'+sc:''}`.replace(/[\\/:*?"<>|\s·]+/g,'_')+'.csv',q=v=>/[",\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v,file=csv.length?new File(['\ufeff'+csv.map(r=>r.map(q).join(',')).join('\r\n')],fn,{type:'text/csv'}):null;
  RQ.pend={form:'f_report',miss:'「업무 보고서」 양식이 없거나 숨겨져 있습니다. 양식 관리에서 확인해 주세요.',ttl:`[보고] ${nm} — ${per}${sc!=='전체 노선'?' · '+sc:''}`.slice(0,80),files:file?[file]:[],data:{body:{period:per,body:{b}}}};go('rq');}
