/* ═════════ A3 수요 지표(빌드 3.18.0): JNTO 방일 외래객(국적별 · 월별) · 원/엔 환율 → 시장 분석 「수요 지표」 칸 · 홈 · 브리핑 ═════════
   내장 자료(DEM, 2013-01 ~ 2026-10) + 수집기가 하루 한 번 받는 dem/jnto.json · dem/fx.json(있으면 최신으로 바꿈) */
const DEMJP={'総数':'ALL','アジア計':'ASIA','韓国':'KR','中国':'CN','台湾':'TW','香港':'HK','タイ':'TH','シンガポール':'SG','マレーシア':'MY','インドネシア':'ID','フィリピン':'PH','ベトナム':'VN','インド':'IN','マカオ':'MO','モンゴル':'MN','中東地域':'ME','ヨーロッパ計':'EU','英国':'GB','フランス':'FR','ドイツ':'DE','イタリア':'IT','スペイン':'ES','ロシア':'RU','北欧地域':'NORD','オランダ':'NL','スイス':'CH','北アメリカ計':'NA','米国':'US','カナダ':'CA','メキシコ':'MX','南アメリカ計':'SA','ブラジル':'BR','オセアニア計':'OC','豪州':'AU','ニュージーランド':'NZ','アフリカ計':'AF'};
const DM={at:0,busy:null,live:0,cty:'KR',dst:'JP'};
async function demLoad(){if(DM.busy)return DM.busy;if(Date.now()-DM.at<3600e3)return false;
  DM.busy=(async()=>{let ch=false;try{const j=await rawJson('dem/jnto.json');if(j&&j.c&&String(j.upd||'')>String(DEM.upd||'').replace(/-/g,'')){for(const jp in j.c){const code=DEMJP[jp];if(!code||!DEM.c[code])continue;const o=j.c[jp],n=Math.max(...Object.keys(o).map(Number))+1,arr=[];for(let i=0;i<n;i++)arr.push(o[i]!=null?o[i]:-1);DEM.c[code][1]=arr;}DEM.upd=String(j.upd);DEM.est=[];ch=true;}}catch(e){}
    try{const f=await rawJson('dem/fx.json');if(f&&Array.isArray(f.krw100jpy)&&f.krw100jpy.length>=DEM.fx.krw100jpy.length){DEM.fx.krw100jpy=f.krw100jpy;DEM.fx.jpyusd=f.jpyusd||DEM.fx.jpyusd;DEM.fx.upd=f.upd;ch=true;}}catch(e){}
    try{const g=await rawJson('dem/sg.json');if(g&&g.c&&typeof DEMSG!=='undefined'&&String(g.upd||'')>String(DEMSG.upd||'')){for(const k in g.c){if(Array.isArray(g.c[k])&&g.c[k][1])DEMSG.c[k]=g.c[k];}DEMSG.upd=g.upd;ch=true;}}catch(e){}
    try{const f=await rawJson('dem/fx.json');if(f&&f.krw&&typeof DEMFX!=='undefined'){for(const k in f.krw)if(Array.isArray(f.krw[k])&&f.krw[k].length>=(DEMFX.krw[k]||[]).length)DEMFX.krw[k]=f.krw[k];DEMFX.upd=f.upd||DEMFX.upd;ch=true;}}catch(e){}
    DM.at=Date.now();DM.busy=null;return ch;})();return DM.busy;}
const demV=(code,i)=>{const c=DEM.c[code];if(!c)return null;const v=c[1][i];return v!=null&&v>=0?v:null;};
const demLast=code=>{const c=DEM.c[code];if(!c)return -1;for(let i=c[1].length-1;i>=0;i--)if(c[1][i]>=0)return i;return -1;};
const demFx=i=>{const v=DEM.fx.krw100jpy[i];return v!=null&&v>0?v:null;};
const demFxLast=()=>{const a=DEM.fx.krw100jpy;for(let i=a.length-1;i>=0;i--)if(a[i]>0)return i;return -1;};
const demYm=i=>`${2013+Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`;
const demPct=(a,b)=>a!=null&&b?(a/b-1)*100:null,demSg=v=>v==null?'–':(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%';
function demSummary(){const i=demLast('KR');if(i<0)return null;const v=demV('KR',i),p=demPct(v,demV('KR',i-12)),fi=demFxLast(),fx=fi>=0?demFx(fi):null;
  return `방일 한국인 ${demYm(i)} ${v.toLocaleString()}명(전년 ${demSg(p)})${(DEM.est||[]).includes(i)?' 추계':''}${fx?` · 100엔 ${Math.round(fx).toLocaleString()}원`:''}`;}
/* 시장 분석 자료에서 한국 ↔ 그 나라 노선 월별 탑승객(국제선, 한국 공항 기준 출발+도착) */
function demRoutePax(cty){const D=MK.d,out={};if(!D)return out;for(let i=0;i<D.n;i++){if(!D.use[i]||D.p[i]<0)continue;const di=D.dInf[D.d[i]];if(di.cty!==cty)continue;out[D.ym[i]]=(out[D.ym[i]]||0)+D.p[i];}return out;}
/* 목적지(나라)별 방문객 통계(빌드 3.20.0): 일본 = JNTO, 싱가포르 = SingStat. 같은 화면 구조로 국적 · 환율 · 한국 ↔ 그 나라 노선 탑승객 비교 */
const DMDST={JP:{nm:'일본',who:'방일객',src:()=>DEM.src+(DEM.est&&DEM.est.length?' · 최근 2개월은 추계치':''),C:()=>DEM.c,est:()=>DEM.est||[],fx:'JPY',fxu:'원/100엔',fxn:'엔화'},
  SG:{nm:'싱가포르',who:'싱가포르 방문객',src:()=>DEMSG.src,C:()=>DEMSG.c,est:()=>[],fx:'SGD',fxu:'원/싱가포르달러',fxn:'싱가포르달러'}};
const dmD=()=>DMDST[DM.dst]||DMDST.JP;
const dmV=(code,i)=>{const c=dmD().C()[code];if(!c)return null;const v=c[1][i];return v!=null&&v>=0?v:null;};
const dmLast=code=>{const c=dmD().C()[code];if(!c)return -1;for(let i=c[1].length-1;i>=0;i--)if(c[1][i]>=0)return i;return -1;};
const dmFx=i=>{if(DM.dst==='JP')return demFx(i);const a=(typeof DEMFX!=='undefined'&&DEMFX.krw[dmD().fx])||[];const v=a[i];return v!=null&&v>0?v:null;};
const dmFxLast=()=>{if(DM.dst==='JP')return demFxLast();const a=(typeof DEMFX!=='undefined'&&DEMFX.krw[dmD().fx])||[];for(let i=a.length-1;i>=0;i--)if(a[i]>0)return i;return -1;};
function demCard(F){if(typeof DEM==='undefined')return '';if(!DM.dst)DM.dst='JP';const C=dmD().C();if(!C[DM.cty])DM.cty='KR';
  const dsel=Object.entries(DMDST).map(([k,v])=>`<option value="${k}" ${k===DM.dst?'selected':''}>${v.nm}</option>`).join(''),opts=Object.entries(C).map(([k,v])=>`<option value="${k}" ${k===DM.cty?'selected':''}>${esc(v[0])}</option>`).join('');
  return `<div class="card mkwide" id="mkDem"><h3>수요 지표 — 나라별 방문객 · 환율 · 한국 노선 탑승객 <small>방문국 공식 통계(국적별 · 월별) · 원화 환율(유럽중앙은행 기준환율 월평균) · 시장 분석의 한국 ↔ 그 나라 노선 탑승객</small><span class="mkfill"></span><label class="fld"><span>방문국</span><select id="dmDst">${dsel}</select></label><label class="fld"><span>국적</span><select id="dmCty">${opts}</select></label></h3><div id="dmBody"></div></div>`;}
function demDraw(){const el=$('dmBody');if(!el||!MK.d)return;const D=dmD(),code=DM.cty,last=dmLast(code),est=D.est();if(last<0){el.innerHTML='<p class="msg">자료가 없습니다.</p>';return;}
  const nmC=D.C()[code][0],y1=last,y0=Math.max(0,y1-35),hasR=code==='KR',rp=hasR?demRoutePax(DM.dst):{},dn=D.nm;
  const v12=a=>{let s=0,n=0;for(let i=a;i>a-12;i--){const v=dmV(code,i);if(v!=null){s+=v;n++;}}return n===12?s:null;},r12=a=>{let s=0,n=0;for(let i=a;i>a-12;i--){if(rp[i]){s+=rp[i];n++;}}return n===12?s:null;};
  const rLast=Object.keys(rp).map(Number).filter(i=>i<=y1).sort((a,b)=>b-a)[0],fi=Math.min(dmFxLast(),y1);
  const vY=demPct(v12(y1),v12(y1-12)),rY=rLast!=null?demPct(r12(rLast),r12(rLast-12)):null,fxY=demPct(dmFx(fi),dmFx(fi-12));
  const K=[[`${esc(nmC)} ${D.who} ${demYm(y1)}`,dmV(code,y1).toLocaleString()+'명',`전년 같은 달 ${demSg(demPct(dmV(code,y1),dmV(code,y1-12)))}${est.includes(y1)?' · 추계치':''}`],
    [`최근 12개월 ${D.who}`,v12(y1)!=null?(v12(y1)/1e6).toFixed(2)+'백만 명':'–',`전년 대비 ${demSg(vY)}`]];
  if(hasR)K.push([`한국 ↔ ${dn} 노선 탑승객 12개월<span class="nwr">(출발+도착)</span>`,rLast!=null&&r12(rLast)?(r12(rLast)/1e6).toFixed(2)+'백만 명':'–',rLast!=null?`${demYm(rLast)}까지 · 전년 대비 ${demSg(rY)}`:'']);
  K.push([D.fxu,dmFx(fi)?(dmFx(fi)>=100?Math.round(dmFx(fi)).toLocaleString():dmFx(fi).toFixed(1))+'원':'–',`${demYm(fi)} 월평균 · 전년 대비 ${demSg(fxY)}(${D.fxn} 가치)`]);
  let msg='';const dnE=(typeof i18nT==='function'&&i18nT(dn))||dn,fxE=(typeof i18nT==='function'&&i18nT(D.fxn))||D.fxn,wk=tL(`${dn} 방문 한국인`,`Korean visitors to ${dnE}`);if(hasR&&vY!=null&&rY!=null){const g=vY-rY;msg=Math.abs(g)<5?tL(`${wk} 증가율(${demSg(vY)})과 한국 ↔ ${dn} 노선 탑승객 증가율(${demSg(rY)})이 비슷합니다.`,`Growth in ${wk} (${demSg(vY)}) and in Korea–${dnE} route passengers (${demSg(rY)}) is similar.`):g>0?tL(`${wk} 증가율(${demSg(vY)})이 노선 탑승객 증가율(${demSg(rY)})보다 ${g.toFixed(1)}%p 높습니다 — 경유 · 타국 출발 수요 등 점검 필요.`,`Growth in ${wk} (${demSg(vY)}) exceeds route passenger growth (${demSg(rY)}) by ${g.toFixed(1)}pp — check connecting and third-country demand.`):tL(`노선 탑승객 증가율(${demSg(rY)})이 ${wk} 증가율(${demSg(vY)})보다 ${(-g).toFixed(1)}%p 높습니다 — 환승 · 외국인 수요 등 점검 필요.`,`Route passenger growth (${demSg(rY)}) exceeds growth in ${wk} (${demSg(vY)}) by ${(-g).toFixed(1)}pp — check transfer and foreign demand.`);}
  if(fxY!=null&&Math.abs(fxY)>=5)msg+=tL(` ${D.fxn} 가치는 전년 대비 ${demSg(fxY)}${fxY<0?`(${D.fxn} 약세 — 방문 수요에 유리)`:`(${D.fxn} 강세 — 방문 수요에 부담)`}입니다.`,` The ${fxE} is ${demSg(fxY)} YoY (${fxY<0?'weaker — supports visitor demand':'stronger — weighs on visitor demand'}).`);
  const xs=[],A=[],B=[],C=[],b0={a:dmV(code,y0),b:rp[y0]||null,c:dmFx(y0)};for(let i=y0;i<=y1;i++){xs.push(demYm(i).slice(2).replace('-','.'));const v=dmV(code,i),r=rp[i]||null,fx=dmFx(i);A.push(v!=null&&b0.a?v/b0.a*100:NaN);B.push(r&&b0.b?r/b0.b*100:NaN);C.push(fx&&b0.c?fx/b0.c*100:NaN);}
  const rows=[];for(let i=y1;i>y1-12&&i>=0;i--){const v=dmV(code,i);rows.push(`<tr><td class="c mono">${demYm(i)}${est.includes(i)?' <small>추계</small>':''}</td><td>${v!=null?v.toLocaleString():'–'}</td><td>${demSg(demPct(v,dmV(code,i-12)))}</td>${hasR?`<td>${rp[i]?rp[i].toLocaleString():'–'}</td><td>${demSg(demPct(rp[i],rp[i-12]))}</td>`:''}<td>${dmFx(i)?dmFx(i).toFixed(dmFx(i)>=100?1:2):'–'}</td></tr>`);}
  el.innerHTML=`<div class="kpis mkk">${K.map(k=>`<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b><small>${k[2]}</small></div>`).join('')}</div>${msg?`<p class="mkest dmmsg"><b>해석</b> ${esc(msg)}</p>`:''}
    <div class="cv" id="dmCv"></div><div class="dmlg"><span><i style="background:#257de0"></i>${esc(D.who)}(${esc(nmC)})</span>${hasR?`<span><i style="background:#f47230"></i>한국 ↔ ${dn} 노선 탑승객</span>`:''}<span><i style="background:#8a94a6"></i>${D.fxu}</span></div><div class="msg">${hasR?'세 선':'두 선'} 모두 ${demYm(y0)} = 100 으로 맞춘 지수입니다(단위가 달라 한 축에 그리지 않음). 환율 선이 오르면 ${D.fxn} 가치 상승.</div>
    <div class="tscroll"><table><tr><th>월</th><th>${D.who}</th><th>전년 대비</th>${hasR?`<th>한국 ↔ ${dn} 노선 탑승객 <small class="nwr">출발+도착</small></th><th>전년 대비</th>`:''}<th>${D.fxu}</th></tr>${rows.join('')}</table></div>
    <div class="msg">출처: ${esc(D.src())} · ${esc(DEM.fx.src)} · 노선 탑승객은 시장 분석 자료(2024-09 이후 항공포털 실적). 방문국: 일본(JNTO) · 싱가포르(SingStat) — 공식 통계를 자동으로 받을 수 있는 나라부터 추가합니다.</div>`;
  mkSvgLine($('dmCv'),xs,[{n:`${D.who}(${nmC})`,v:A,c:'#257de0',w:2}].concat(hasR?[{n:`한국 ↔ ${dn} 노선 탑승객`,v:B,c:'#f47230',w:2}]:[]).concat([{n:D.fxu,v:C,c:'#8a94a6'}]),{h:200});}
function demWire(){const s=$('dmCty');if(!s)return;s.onchange=()=>{DM.cty=s.value;demDraw();};const t=$('dmDst');if(t)t.onchange=()=>{DM.dst=t.value;const C=dmD().C();s.innerHTML=Object.entries(C).map(([k,v])=>`<option value="${k}">${esc(v[0])}</option>`).join('');DM.cty=C.KR?'KR':Object.keys(C)[0];s.value=DM.cty;demDraw();};demDraw();if(MK.demOpen){MK.demOpen=0;const c=$('mkDem');if(c)c.scrollIntoView({block:'start'});}
  demLoad().then(ch=>{if(ch)demDraw();});}

/* ═════════ A4 노선 검토서(빌드 3.18.0): 시장 규모 · 성장 · 경쟁 · 탑승률 · 계절성 · 수요 지표 · 운임 · 수익성 · 슬롯 → 개조식 보고서 ═════════ */
const RR={k:null,in:null};
function rrGeo(c){const l=(GEO.apt||'').split('\n').find(x=>x.startsWith(c+'\t'));if(!l)return null;const f=l.split('\t');return {lat:+f[5],lon:+f[6],cty:f[4],nm:f[3]||f[2]};}
function rrKm(a,b){const A=rrGeo(a),B=rrGeo(b);if(!A||!B||!isFinite(A.lat)||!isFinite(B.lat))return null;const r=Math.PI/180,dl=(B.lat-A.lat)*r,dn=(B.lon-A.lon)*r,h=Math.sin(dl/2)**2+Math.cos(A.lat*r)*Math.cos(B.lat*r)*Math.sin(dn/2)**2;return Math.round(12742*Math.asin(Math.sqrt(h)));}
function rrData(k){const D=MK.d,y1=D.paxMx||D.mx,y0=y1-11,by={},al={},alP={},yr={};
  for(let i=0;i<D.n;i++){if(!D.use[i]||mkRk(i)!==k)continue;const y=D.ym[i];mkAdd(by[y]||(by[y]=mkAcc()),i);const a=D.A[D.a[i]];if(y>=y0&&y<=y1)mkAdd(al[a]||(al[a]=mkAcc()),i);if(y>=y0-12&&y<=y1-12)mkAdd(alP[a]||(alP[a]=mkAcc()),i);const Y=Math.floor(y/12);mkAdd(yr[Y]||(yr[Y]=mkAcc()),i);}
  const sum=(a,b)=>{const x=mkAcc();for(let y=a;y<=b;y++)if(by[y]){const z=by[y];x.f+=z.f;x.s+=z.s;x.p+=z.p;x.sp+=z.sp;x.ls+=z.ls||0;x.es=(x.es||0)+(z.es||0);}return x;};
  return {y0,y1,by,al,alP,yr,cur:sum(y0,y1),prev:sum(y0-12,y1-12),c19:sum(72,83)};}
function rrIn(k){const [a,b]=k.split('-'),km=rrKm(a,b);const def={wk:7,seat:189,lf:null,fare:null,ty:'B738'};const o=Object.assign(def,(RR.in&&RR.in.k===k)?RR.in:{});o.k=k;o.km=km;return o;}
function rrFares(a,b){const t=dnum(today()),R=frRecs().filter(x=>((x.fr===a&&x.to===b)||(x.fr===b&&x.to===a))&&x.p>0&&(x.cur||'KRW')==='KRW'&&Math.abs(dnum(x.sv||x.d||today())-t)<=90),by={};R.forEach(x=>{(by[x.cr]=by[x.cr]||[]).push(x.p);});
  return Object.entries(by).map(([c,v])=>({c,n:v.length,avg:Math.round(v.reduce((s,x)=>s+x,0)/v.length/100)*100,min:Math.min(...v)})).sort((x,y)=>x.avg-y.avg);}
function rrBuild(k){const R=rrData(k),D=MK.d,[a,b]=k.split('-'),dd=mkDI(b),cur=R.cur,prev=R.prev,lf=mkLf(cur),lfP=mkLf(prev),px=mkPx(cur),pxP=mkPx(prev),g=demPct(px,pxP),f=v=>Math.round(v).toLocaleString();
  const dom=dd.reg==='국내',ym0=mkYm(R.y0),ym1=mkYm(R.y1),est=D.estFrom!=null&&R.y1>=D.estFrom,S=[];
  S.push(['검토 개요',[`노선: ${k}(${dd.nm} · ${dd.ctyN}${dd.reg&&dd.reg!==dd.ctyN&&!dom?' · '+dd.reg:''})${dom?' · 국내선':''}`,`기준 기간: ${ym0} ~ ${ym1}(최근 12개월) · 비교: 전년 같은 기간`,`자료: 시장 분석(2024-08까지 항공사 실적, 2024-09 이후 항공포털 실적${est?' · 공급석 추정':''})`]]);
  const yrs=Object.keys(R.yr).map(Number).sort((x,y)=>x-y).filter(Y=>Y>=Math.floor(R.y1/12)-4),pYr=yrs.map(Y=>`${2013+Y}년 ${f(R.yr[Y].p/1000)}천 명${Y===Math.floor(R.y1/12)?`(1~${R.y1%12+1}월)`:''}`);
  S.push(['시장 규모 · 성장',[`최근 12개월 탑승객 ${isFinite(px)?f(px):'–'}명(전년 대비 ${demSg(g)}) · 운항 ${f(cur.f)}편 · 공급석 ${f(cur.s)}석${est?'(추정)':''}`,`탑승률 ${isFinite(lf)?(lf*100).toFixed(1)+'%':'–'}(전년 ${isFinite(lfP)?(lfP*100).toFixed(1)+'%':'–'}, ${isFinite(lf)&&isFinite(lfP)?((lf-lfP)*100>=0?'+':'−')+Math.abs((lf-lfP)*100).toFixed(1)+'%p':'–'})`,`연간 추이: ${pYr.join(' → ')}`].concat(R.c19.p>0&&R.y1>=84?[`2019년 같은 기간 대비 탑승객 ${Math.round(px/R.c19.p*100)}%`]:[])]);
  const als=Object.keys(R.al).sort((x,y)=>R.al[y].p-R.al[x].p),tp=als.reduce((s,x)=>s+R.al[x].p,0),hhi=tp?Math.round(als.reduce((s,x)=>s+(R.al[x].p/tp*100)**2,0)):null;
  const own=als.find(x=>mkOwn(x)),ownS=own&&tp?R.al[own].p/tp*100:null;
  S.push(['경쟁 구조',als.slice(0,6).map(x=>{const z=R.al[x],zp=R.alP[x];return `${x} ${alNm(x)}${mkOwn(x)?'(자사)':''}: 점유 ${(z.p/tp*100).toFixed(1)}% · 탑승률 ${isFinite(mkLf(z))?(mkLf(z)*100).toFixed(0)+'%':'–'} · 탑승객 전년 대비 ${zp&&zp.p?demSg(demPct(z.p,zp.p)):'신규'}`;}).concat([`운항 항공사 ${als.length}곳 · 집중도(HHI) ${hhi!=null?hhi.toLocaleString():'–'}(${hhi==null?'–':hhi>=5000?'독과점':hhi>=2500?'집중 높음':hhi>=1500?'보통':'경쟁'})${own?` · 자사 점유 ${ownS.toFixed(1)}%`:' · 자사 미운항'}`])]);
  const mo=[];for(let m=0;m<12;m++){let s=0,n=0;for(let y=R.y1-35;y<=R.y1;y++){if(((y%12)+12)%12!==m||!R.by[y]||!isFinite(mkPx(R.by[y])))continue;s+=R.by[y].p;n++;}mo.push(n?s/n:null);}
  const av=mo.filter(x=>x!=null),avg=av.length?av.reduce((s,x)=>s+x,0)/av.length:0,idx=mo.map(x=>x!=null&&avg?Math.round(x/avg*100):null),pk=idx.map((v,i)=>[v,i]).filter(x=>x[0]!=null).sort((x,y)=>y[0]-x[0]);
  if(pk.length)S.push(['계절성',[`성수기: ${pk.slice(0,3).map(x=>(x[1]+1)+'월('+x[0]+')').join(' · ')} · 비수기: ${pk.slice(-3).reverse().map(x=>(x[1]+1)+'월('+x[0]+')').join(' · ')}(월평균 = 100, 최근 3년)`]]);
  if(DMDST[dd.cty]){const o=DM.dst;DM.dst=dd.cty;const i=dmLast('KR'),D=dmD();if(i>=0){const v=dmV('KR',i),fi=dmFxLast(),fx=fi>=0?dmFx(fi):null;S.push(['수요 지표',[`${D.nm} 방문 한국인 ${demYm(i)} ${v.toLocaleString()}명(전년 같은 달 ${demSg(demPct(v,dmV('KR',i-12)))}) · 출처 ${D.src()}`,fx?`${D.fxu} ${fx>=100?Math.round(fx).toLocaleString():fx.toFixed(1)}원(${demYm(fi)} 월평균, 전년 대비 ${demSg(demPct(fx,dmFx(fi-12)))})`:'',`시장 분석 「수요 지표」에서 방문국 「${D.nm}」을 고르면 노선 탑승객과 비교`].filter(Boolean)]);}DM.dst=o;}
  {const w=typeof WX!=='undefined'&&WX.d?[a,b].map(c=>{const r=wxAp(c);return r?`${c} ${WXLV[r.lv]}${r.now.why.length?'('+r.now.why.join(', ')+')':''}`:null;}).filter(Boolean):[];if(w.length)S.push(['공항 기상(현재)',[w.join(' · ')+' — METAR · TAF 자동 판정, 참고용']]);}
  const fa=rrFares(a,b);S.push(['운임',fa.length?fa.slice(0,5).map(x=>`${x.c}: 평균 ${x.avg.toLocaleString()}원 · 최저 ${x.min.toLocaleString()}원(${x.n}건, 최근 90일 운임 조사)`):['최근 90일 운임 조사 자료 없음 — 아래 수익성은 입력 운임 기준']]);
  const I=rrIn(k),bt=I.km?Math.round(I.km/780*60+35):null,lfE=I.lf!=null?I.lf:isFinite(lf)?Math.max(50,Math.round(lf*100-5)):75,fare=I.fare!=null?I.fare:fa.length?fa[Math.floor(fa.length/2)].avg:(I.km?Math.round((40000+I.km*75)/1000)*1000:130000);
  const ct=typeof cstT==='function'?cstT(I.ty):null,cat=dom?'dom':!I.km||I.km<2500?'reg':I.km<5000?'mid':'lh',cr=typeof cstV==='function'&&cstV('R|'+a+'–'+b)!=null?cstV('R|'+a+'–'+b):(typeof CST_R!=='undefined'?CST_R[cat]:null);
  const legs=I.wk*2*52,pax=Math.round(I.seat*lfE/100),rev=pax*fare*(1+(dom?0.04:0.08)),cost=ct!=null&&bt!=null&&cr!=null?ct*bt/60+cr:null,prof=cost!=null?rev-cost:null;
  S.push(['수익성 추정(가정)',[`가정: 주 ${I.wk}회 왕복 · ${I.seat}석(${TYPES[I.ty]?TYPES[I.ty].name:I.ty}) · 예상 탑승률 ${lfE}% · 편도 평균 운임 ${fare.toLocaleString()}원 · 부가 수익 ${dom?4:8}% · 거리 ${I.km?I.km.toLocaleString()+'km':'–'} · 블록시간 약 ${bt?Math.floor(bt/60)+'시간 '+bt%60+'분':'–'}`,
    cost!=null?`편당 매출 ${f(rev/1e4)}만 원 · 편당 비용 ${f(cost/1e4)}만 원(블록시간당 운항비 ${f(ct/1e4)}만 원 + 공항 · 조업 · 판매 ${f(cr/1e4)}만 원) · 편당 손익 ${prof>=0?'+':'−'}${f(Math.abs(prof)/1e4)}만 원`:'비용 기준이 없어 손익을 계산하지 않음(「영업 대시보드 → 노선 수익성」에서 비용 입력)',
    cost!=null?`연간(${legs.toLocaleString()}편) 매출 ${(rev*legs/1e8).toFixed(1)}억 원 · 손익 ${prof>=0?'+':'−'}${(Math.abs(prof)*legs/1e8).toFixed(1)}억 원 · 손익분기 탑승률 약 ${Math.round(cost/(I.seat*fare*(1+(dom?0.04:0.08)))*100)}%`:''].filter(Boolean)]);
  const CL=(DB.cfg&&DB.cfg.curfew&&DB.cfg.curfew.list)||{},hh=m=>String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0'),cf=[a,b].filter(c=>CL[c]).map(c=>`${c} ${hh(CL[c][0])}-${hh(CL[c][1])}`);
  S.push(['슬롯 · 공항',[`${a} · ${b} 커퓨: ${cf.length?cf.join(', '):'등록된 커퓨 없음(「설정 → 커퓨 목록」)'}`,'슬롯 등급 · 조정 일정은 「슬롯 관리 → 공항 등급 · 조정 일정」에서 확인']]);
  const pos=[],neg=[];if(g!=null){if(g>=10)pos.push(`시장 성장 ${demSg(g)}`);else if(g<0)neg.push(`시장 축소 ${demSg(g)}`);}if(isFinite(lf)){if(lf>=0.85)pos.push(`높은 탑승률 ${(lf*100).toFixed(0)}%`);else if(lf<0.7)neg.push(`낮은 탑승률 ${(lf*100).toFixed(0)}%`);}
  if(hhi!=null){if(hhi>=5000)neg.push('독과점(기존 사업자 대응 위험)');else if(hhi<2500)pos.push('경쟁 분산(진입 여지)');}if(prof!=null){if(prof>0)pos.push('가정 기준 흑자');else neg.push('가정 기준 적자');}
  const sc=pos.length-neg.length;S.push(['종합(자동 판정 · 참고)',[`판정: ${sc>=2?'진입 · 증편 검토 가치 높음':sc>=0?'조건부 검토(운임 · 기재 · 슬롯 확인 후)':'신중 검토(수요 · 경쟁 · 수익성 재확인)'}`,`긍정 요인: ${pos.join(', ')||'–'}`,`부담 요인: ${neg.join(', ')||'–'}`,'본 판정은 공개 통계와 입력 가정에 의한 자동 산출이며, 의사 결정 전 영업 · 운항 · 재무 검토가 필요합니다.']]);
  return {S,I,lfE,fare};}
function rrRender(){const k=RR.k,B=rrBuild(k),t0=today(),ttl=`노선 검토서 — ${k}`;
  RR.txt=`${ttl}\n작성 ${t0} · SkyDesk\n\n`+B.S.map((s,i)=>`${i+1}. ${s[0]}\n`+s[1].map(x=>'  - '+x).join('\n')).join('\n')+'\n';
  $('rrBody').innerHTML=`<h1>${esc(ttl)}</h1><div class="s">작성 ${t0} · SkyDesk 자동 작성</div>`+B.S.map((s,i)=>`<h2>${i+1}. ${esc(s[0])}</h2><ul>${s[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('');
  const I=B.I;$('rrWk').value=I.wk;$('rrSeat').value=I.seat;$('rrLf').value=B.lfE;$('rrFare').value=B.fare;$('rrTy').innerHTML=Object.keys(TYPES).map(t=>`<option value="${t}" ${t===I.ty?'selected':''}>${esc(TYPES[t].name)}</option>`).join('');}
function rrRtFill(k){const v=(MK.view&&MK.view.length?MK.view:[]).slice().sort((a,b)=>(b.p||0)-(a.p||0)).slice(0,400);if(!v.some(r=>r.k===k)&&MK.d)v.unshift({k,nm:''});$('rrRt').innerHTML=v.map(r=>`<option value="${esc(r.k)}"${r.k===k?' selected':''}>${esc(r.k)}${r.nm?' '+esc(r.nm):''}</option>`).join('');}
function rrOpen(k){if(!MK.d){noticeMsg('시장 분석 자료를 먼저 불러옵니다. 잠시 후 다시 눌러 주세요.',1);return;}RR.k=k;if(!RR.in||RR.in.k!==k)RR.in=null;rrRtFill(k);rrRender();$('rrMsg').textContent='';$('rrDlg').hidden=false;histPush('rr');}
function rrClose(){$('rrDlg').hidden=true;histOvOff('rr');}
function rrWire(){if(!$('rrDlg'))return;$('rrClose').onclick=rrClose;
  document.addEventListener('click',e=>{const b=e.target.closest('#mkRrBtn');if(b&&MK.route){rrOpen(MK.route);return;}const r=e.target.closest('[data-rrk]');if(r){rrOpen(r.dataset.rrk);return;}
    if(e.target.closest('#mkRrPick')){const v=(MK.view||[]);const k=MK.route||(v[0]&&v[0].k);if(k)rrOpen(k);else noticeMsg('조건에 맞는 노선이 없습니다.',1);}});
  $('rrRt').addEventListener('change',e=>{if(e.target.value)rrOpen(e.target.value);});
  $('rrCalc').onclick=()=>{const n=id=>{const v=+$(id).value;return isFinite(v)&&v>0?v:null;};RR.in={k:RR.k,wk:n('rrWk')||7,seat:n('rrSeat')||189,lf:n('rrLf'),fare:n('rrFare'),ty:$('rrTy').value};rrRender();$('rrMsg').textContent='가정을 바꿔 다시 계산했습니다.';};
  $('rrCopy').onclick=async()=>{const ok=await clip(RR.txt);$('rrMsg').textContent=ok===false?'이 화면에서는 복사할 수 없습니다.':'복사했습니다. 메일 · 메신저에 붙여 넣으세요.';};
  $('rrPrint').onclick=()=>{const w=window.open('','_blank');if(!w){$('rrMsg').textContent='팝업이 막혀 인쇄 창을 열지 못했습니다.';return;}w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${tL('노선 검토서','Route review')} ${esc(RR.k)}</title><style>body{font-family:'IBM Plex Sans KR',sans-serif;margin:16mm;font-size:11.5pt;line-height:1.7;color:#111}h1{font-size:16pt;margin:0 0 4px}.s{color:#555;font-size:10pt;margin-bottom:10px}h2{font-size:12pt;margin:12px 0 2px;border-bottom:1px solid #ccc}ul{margin:2px 0 0 18px;padding:0}footer{margin-top:14px;font-size:9pt;color:#666}</style></head><body>${$('rrBody').innerHTML}<footer>SkyDesk · ${tL('공개 통계 · 입력 가정 기준 자동 작성','Generated from public statistics and entered assumptions')} · © ac-note.com</footer></body></html>`);w.document.close();w.focus();setTimeout(()=>w.print(),300);};}
